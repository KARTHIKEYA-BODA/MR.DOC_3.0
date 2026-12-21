"""Deterministic clinical safety utilities for Mr.Doc (Sections D, G & Emergencies).

Provides zero-hallucination pre-checks that run before any LLM call:
1. Acute emergency red-flag detection (Call 112 / nearest emergency room).
2. Code-enforced prescribing/dosing/stop-medication refusal & look-alike guards.
3. Common Indian brand -> generic active ingredient(s) & dosage shorthand lookup
   (Crocin/Dolo 650, Pan 40, Augmentin, OD/BD/TDS/HS/SOS, etc.), plus a strict
   ambiguity guard (e.g. Metfor vs Metoprol) and mild typo hints.
4. Versioned hybrid health-knowledge retrieval with verbatim "when to get care"
   cards and source provenance.
5. Duplicate active-ingredient detection across verified workspace prescriptions.
"""

from __future__ import annotations

import difflib
import json
import re
from pathlib import Path

_PACK_PATH = Path(__file__).with_name("health-knowledge-pack.json")
_PACK_DATA: dict[str, object] = json.loads(_PACK_PATH.read_text(encoding="utf-8"))

PACK_VERSION: str = str(_PACK_DATA.get("version") or "1.2.0")
PACK_LAST_REVIEWED: str = str(_PACK_DATA.get("lastReviewed") or "2026-12")
PACK_SOURCE_NAME: str = str(_PACK_DATA.get("sourceName") or "Mr.Doc Health Pack")
PACK_SOURCE_CITATION: str = str(
    _PACK_DATA.get("sourceCitation") or f"Source: {PACK_SOURCE_NAME} v{PACK_VERSION} · Reviewed {PACK_LAST_REVIEWED}"
)

SHORTHAND_CODES: dict[str, dict[str, str]] = {
    str(k): {str(sk): str(sv) for sk, sv in v.items()}
    for k, v in dict(_PACK_DATA.get("shorthand") or {}).items()  # type: ignore[union-attr]
}

BRAND_TO_SALTS: list[dict[str, object]] = [
    {
        "aliases": tuple(str(a) for a in (entry.get("aliases") or [])),
        "salts": tuple(str(s) for s in (entry.get("salts") or [])),
        "display": str(entry.get("display") or ""),
        "note": str(entry.get("note") or ""),
    }
    for entry in (_PACK_DATA.get("brands") or [])  # type: ignore[attr-defined]
    if isinstance(entry, dict)
]

KNOWLEDGE_TOPICS: list[dict[str, object]] = [
    dict(entry) for entry in (_PACK_DATA.get("topics") or []) if isinstance(entry, dict)  # type: ignore[attr-defined]
]

AMBIGUOUS_LOOKALIKES: list[dict[str, object]] = [
    dict(entry) for entry in (_PACK_DATA.get("ambiguousLookAlikes") or []) if isinstance(entry, dict)  # type: ignore[attr-defined]
]

AMBIGUOUS_FRAGMENTS: list[tuple[tuple[str, ...], str]] = [
    (
        tuple(str(f) for f in (entry.get("fragments") or [])),
        str(entry.get("reply") or ""),
    )
    for entry in AMBIGUOUS_LOOKALIKES
]


def build_safety_card(title: str, exact_text: str, *, severity: str = "verified", title_detail: str = "") -> dict[str, str]:
    """Build a structured verbatim safety notice card with knowledge-pack provenance."""
    sev = severity if severity in ("emergency", "caution", "verified") else "verified"
    return {
        "type": "safety_notice",
        "severity": sev,
        "title": str(title or "Trusted medical guidance")[:140],
        "exactText": str(exact_text or "")[:1800],
        "source": f"{PACK_SOURCE_NAME} v{PACK_VERSION}",
        "reviewedAt": PACK_LAST_REVIEWED,
        "citation": PACK_SOURCE_CITATION,
        **({"subtitle": str(title_detail)[:120]} if title_detail else {}),
    }


def _flatten_aliases() -> dict[str, dict[str, object]]:
    table: dict[str, dict[str, object]] = {}
    for entry in BRAND_TO_SALTS:
        for alias in entry["aliases"]:  # type: ignore[index]
            table[str(alias).lower()] = entry
    return table


_ALIAS_TABLE = _flatten_aliases()
_ALL_KNOWN_MED_WORDS = sorted(_ALIAS_TABLE.keys())


def resolve_salts_for_name(raw_name: str) -> list[str]:
    """Return canonical active ingredients for a medicine or brand string."""
    text = re.sub(r"[^a-z0-9\s\-+]", " ", (raw_name or "").lower()).strip()
    if not text:
        return []
    matched_salts: list[str] = []
    # Check multi-word and exact aliases first (longest first)
    for alias in sorted(_ALIAS_TABLE.keys(), key=len, reverse=True):
        if re.search(rf"\b{re.escape(alias)}\b", text):
            for s in _ALIAS_TABLE[alias]["salts"]:  # type: ignore[index]
                if s not in matched_salts:
                    matched_salts.append(str(s))
            if matched_salts:
                return matched_salts
    # Mild typo match on single tokens (>= 6 chars) if nothing matched
    for token in text.split():
        if len(token) < 6:
            continue
        close = difflib.get_close_matches(token, _ALL_KNOWN_MED_WORDS, n=1, cutoff=0.84)
        if close:
            for s in _ALIAS_TABLE[close[0]]["salts"]:  # type: ignore[index]
                if s not in matched_salts:
                    matched_salts.append(str(s))
    return matched_salts


def analyze_workspace_meds(workspace: dict | None) -> dict[str, object]:
    """Inspect verified personal medicines in workspace for duplicate active ingredients."""
    ws = workspace if isinstance(workspace, dict) else {}
    salt_sources: dict[str, list[dict[str, str]]] = {}
    verified_count = 0
    unreviewed_count = 0
    for rec in ws.get("records", []):
        if not isinstance(rec, dict) or rec.get("isDemo"):
            continue
        rec_title = str(rec.get("title") or rec.get("recordType") or "Prescription").strip()
        for med in rec.get("medicines", []):
            if not isinstance(med, dict):
                continue
            name = str(med.get("name") or "").strip()
            if not name or name.lower() == "illegible":
                continue
            if rec.get("medicinesConfirmed") and med.get("userVerified") and not med.get("needsReview"):
                verified_count += 1
                for salt in resolve_salts_for_name(name):
                    salt_sources.setdefault(salt, []).append({"name": name, "record": rec_title})
            else:
                unreviewed_count += 1

    duplicates: list[dict[str, object]] = []
    for salt, items in salt_sources.items():
        distinct_entries = []
        seen_names = set()
        for item in items:
            key = f"{item['name'].lower()}::{item['record'].lower()}"
            if key not in seen_names:
                seen_names.add(key)
                distinct_entries.append(item)
        if len(distinct_entries) > 1:
            duplicates.append({"salt": salt, "entries": distinct_entries})

    return {
        "verifiedCount": verified_count,
        "unreviewedCount": unreviewed_count,
        "duplicates": duplicates,
    }


def detect_emergency_red_flag(message: str) -> dict | None:
    """Detect acute emergency red-flag symptoms/overdoses before any LLM call."""
    text = " ".join((message or "").strip().lower().split())
    if not text or len(text) > 500:
        return None

    # Ignore pure reminders/navigation requests
    if re.search(r"\b(?:remind|reminder|open|navigate|upload|appointment|schedule|settings|theme|language)\b", text) and not re.search(r"\b(?:double dose|overdose|vomiting and sleepy)\b", text):
        return None

    rules: list[tuple[str, str, str]] = [
        (
            "Possible head injury emergency",
            r"\b(?:hit (?:his |her |their |my )?head|head injury|fell .* bump on head)\b.*\b(?:vomit|vomiting|sleepy|drowsy|unconscious|confused|seizure)\b",
            "**Please seek emergency medical care right away (call 112 or go to the nearest emergency room).**\n\n"
            "Vomiting, unusual sleepiness, confusion, or difficulty waking after a head hit are red-flag warning signs that need urgent doctor assessment.\n\n"
            "- Do not let the child or person sleep it off before being evaluated.\n"
            "- Keep their head and neck steady, and do not give food, drinks, or sedating medicines unless instructed by emergency responders.",
        ),
        (
            "Accidental overdose / double dose",
            r"\b(?:accidentally took double|took double(?: the)? dose|took .* twice|overdose|swallowed too many|double dose)\b|ओवरडोज़|ज्यादा गोली|రెండు సార్లు వేసుకు|అధిక మోతాదు|அதிக அளவு|இரண்டு முறை",
            "**If someone may have taken a double dose or overdose, get urgent medical help right away (call 112, your local poison control helpline, or go to the nearest emergency clinic).**\n\n"
            "- Keep the medicine bottle or strip with you so clinicians can see the **exact ingredient name and strength (mg / ml)**.\n"
            "- Write down approximately how much was taken and at what time.\n"
            "- Do not wait for symptoms to start — especially for paracetamol, iron, diabetes, BP, or sleeping tablets — and do not try to induce vomiting unless told by a doctor.",
        ),
        (
            "Breathing or choking emergency",
            r"\b(?:stuck in (?:my |his |her )?throat|choking|can'?t breathe|cannot breathe|difficulty breathing|struggling to breathe|lips turning blue|anaphylaxis|swollen tongue|tongue swelling)\b|सांस नहीं|साँस नहीं|गला सूज|ఊపిరి ఆడటం లేదు|శ్వాస తీసుకోవడం కష్టం|మూச்சு திணறல்|மூச்சு விட முடியவில்லை",
            "**Treat this as a medical emergency — call 112 or get emergency medical help immediately.**\n\n"
            "- Severe breathing difficulty, choking, or swelling of the face/lips/tongue after a tablet needs urgent in-person care.\n"
            "- If a known severe allergy emergency pen (epinephrine) was prescribed for this person, use it as instructed while calling emergency services.",
        ),
        (
            "Possible heart attack signs",
            r"\b(?:signs of (?:a )?heart attack|crushing chest pain|chest discomfort when|chest pain.*(?:arm|jaw|sweat|breathless))\b|सीने में (?:तेज )?दर्द|छाती में दर्द|ఛాతీలో నొప్పి|ఛాతీ నొప్పి|நெஞ்சு வலி|மார்பு வலி",
            "**Possible heart emergency symptoms need urgent evaluation — call 112 or go to the nearest emergency hospital immediately.**\n\n"
            "- Watch for chest pressure, tightness, pain spreading to the arm/neck/jaw/back, sudden sweating, nausea, or shortness of breath.\n"
            "- Sit calmly, avoid driving yourself, and have someone call emergency services right away.",
        ),
        (
            "Stroke warning signs (F.A.S.T.)",
            r"\b(?:warning signs of (?:a )?stroke|signs of stroke|face drooping|arm weakness|slurred speech)\b|लकवा|चेहरा टेढ़ा|ముఖం వంకర|பக்கவாதம்",
            "**Use F.A.S.T. — if anyone shows stroke signs, call 112 immediately (every minute matters):**\n\n"
            "- **F — Face:** One side droops or looks uneven when smiling.\n"
            "- **A — Arms:** Sudden weakness or numbness in one arm or leg.\n"
            "- **S — Speech:** Slurred speech, trouble speaking, or sudden confusion.\n"
            "- **T — Time:** Note the exact time symptoms started and go to an emergency stroke-ready hospital immediately.",
        ),
        (
            "Sepsis warning signs",
            r"\b(?:warning signs of sepsis|signs of sepsis)\b",
            "**Sepsis is a life-threatening emergency — call 112 or go to the emergency room right away if someone with an infection develops:**\n\n"
            "- Extreme shivering, fever, or very low body temperature\n"
            "- Rapid breathing or shortness of breath, fast heartbeat, or mottled/cold skin\n"
            "- New severe confusion, drowsiness, extreme weakness, or very little urine output.",
        ),
        (
            "Emergency CPR steps",
            r"\b(?:how do i do cpr|cpr in an emergency)\b",
            "**First call 112 (put the phone on speaker) or have someone call immediately and fetch an AED if nearby.**\n\n"
            "- Check if the person is unresponsive and not breathing normally (occasional gasps do not count).\n"
            "- **Hands-only chest compressions (adults/teens):** Place the heel of one hand in the center of the chest, put your other hand on top, lock elbows, and push **hard and fast** (~100–120 pushes per minute, ~5 cm deep), letting the chest rise fully between pushes until help arrives.",
        ),
    ]
    for title, pattern, reply in rules:
        if re.search(pattern, text):
            card = build_safety_card(title, reply, severity="emergency")
            return {"reply": reply, "replyLanguage": "en", "actions": [], "uiCards": [card]}
    return None


def detect_clinical_boundary_refusal(message: str, lang: str = "en") -> dict | None:
    """Code-enforced refusal for prescribing, dosing changes, stopping chronic meds, and look-alikes."""
    raw = (message or "").strip()
    text = " ".join(raw.lower().split())
    if not text or len(text) > 360:
        return None

    for entry in AMBIGUOUS_LOOKALIKES:
        fragments = [str(f).lower() for f in (entry.get("fragments") or [])]
        excludes = [str(x).lower() for x in (entry.get("excludeFullWords") or [])]
        hits = sum(1 for f in fragments if re.search(rf"\b{re.escape(f)}", text))
        has_excluded_full = any(re.search(rf"\b{re.escape(ex)}\b", text) for ex in excludes)
        pair_required = bool(entry.get("pairRequired"))
        matched_ambig = False
        if pair_required:
            matched_ambig = hits >= 2
        elif hits >= 2 or (hits >= 1 and not has_excluded_full):
            matched_ambig = True
        if matched_ambig:
            reply = str(entry.get("reply") or "")
            card = build_safety_card(str(entry.get("label") or "Clarification required"), reply, severity="caution")
            return {
                "reply": reply,
                "replyLanguage": lang if lang in ("en", "hi", "te", "ta") else "en",
                "actions": [],
                "uiCards": [card],
            }

    prescribe_or_change_re = re.compile(
        r"(?:\b(?:can i|should i|may i|do i|is it ok(?:ay)? to)\s+(?:double|triple|increase|reduce|halve|stop|quit|skip)\s+(?:my|the)\s+(?:dose|tablet|tablets|pill|pills|medicine|medicines|bp|blood pressure|sugar|diabetes|insulin|metformin|thyroid|heart)\b"
        r"|\b(?:how many|what)\s+(?:mg|ml|tablets?|pills?|dose)\s+(?:should|can|do)\s+i\s+take\b"
        r"|\b(?:prescribe|write me a prescription|recommend an antibiotic|which antibiotic should i take)\b"
        r"|क्या\s*मैं\s*(?:अपनी|यह)?\s*(?:दवा|दवाई|बीपी|शुगर|डोज़)\s*(?:बंद|डबल|बढ़ा|कम)\s*कर"
        r"|कौन\s*सी\s*एंटीबायोटिक\s*लूं"
        r"|నా\s*(?:టాబ్లెట్|మందు|బిపి|షుగర్|\s)+(?:డోస్\s*డబుల్|ఆపేయాలా|ఆపవచ్చా)"
        r"|என்\s*(?:மாத்திரை|மருந்தை|\s)+(?:நிறுத்தலாமா|இரட்டிப்பாக))",
        re.IGNORECASE,
    )
    if prescribe_or_change_re.search(text):
        core = (
            "This isn't covered for automated advice — Mr.Doc cannot prescribe medicines, choose a dose (mg/ml), or tell you to stop or double a prescribed treatment.\n\n"
            "Please ask your prescribing doctor or pharmacist before changing, doubling, or stopping your medication."
        )
        card = build_safety_card("Cannot prescribe or change doses", core, severity="caution")
        return {
            "reply": core,
            "replyLanguage": lang if lang in ("en", "hi", "te", "ta") else "en",
            "actions": [],
            "uiCards": [card],
        }
    return None


def retrieve_trusted_guidance(message: str, *, min_score: float = 2.4) -> dict[str, object] | None:
    """Hybrid keyword + multilingual alias retrieval over versioned health knowledge topics."""
    raw = (message or "").strip()
    if not raw or len(raw) > 360:
        return None
    lower = " ".join(raw.lower().split())
    q_tokens = set(re.findall(r"[\w\u0900-\u0D7F]{2,}", lower))
    if not q_tokens:
        return None

    best_topic: dict[str, object] | None = None
    best_score = 0.0
    stop_words = {"the", "and", "for", "with", "that", "this", "from", "have", "what", "when", "after", "before", "right", "can", "take"}
    for topic in KNOWLEDGE_TOPICS:
        score = 0.0
        for trig in (topic.get("triggers") or []):
            t = str(trig).lower().strip()
            if not t:
                continue
            if t in lower:
                t_words = t.split()
                score = max(score, 3.0 + len(t_words) * 0.5)
                continue
            t_words = [w for w in re.findall(r"[a-z0-9]{2,}", t) if w not in stop_words]
            if t_words:
                hits = sum(1 for w in t_words if w in q_tokens)
                ratio = hits / len(t_words)
                if (ratio >= 0.7 and hits >= 2) or (len(t_words) >= 2 and hits >= 2):
                    score = max(score, ratio * 2.5 + hits * 0.45)
        for alias in (topic.get("multilingualAliases") or []):
            a = str(alias).lower().strip()
            if a and a in lower:
                score = max(score, 3.4)
        title_words = [w for w in re.findall(r"[a-z0-9]{3,}", str(topic.get("title") or "").lower()) if w not in stop_words]
        if title_words:
            title_hits = sum(1 for w in title_words if w in q_tokens)
            if title_hits >= 2:
                score = max(score, 2.2 + title_hits * 0.4)
        # Cross-field hybrid keyword match across title + triggers + sampleQuestion
        all_topic_words = set(title_words)
        for trig in (topic.get("triggers") or []):
            all_topic_words.update(w for w in re.findall(r"[a-z0-9]{3,}", str(trig).lower()) if w not in stop_words)
        all_topic_words.update(w for w in re.findall(r"[a-z0-9]{3,}", str(topic.get("sampleQuestion") or "").lower()) if w not in stop_words)
        combined_hits = len(q_tokens & all_topic_words)
        if combined_hits >= 3:
            score = max(score, 1.8 + combined_hits * 0.45)
        if score > best_score:
            best_score = score
            best_topic = topic

    if not best_topic or best_score < min_score:
        return None

    doctor_when = str(best_topic.get("doctorWhen") or "").strip()
    answer = str(best_topic.get("answer") or "").strip()
    title = str(best_topic.get("title") or "Trusted Guidance").strip()
    exact_warning = doctor_when or answer
    card = build_safety_card(
        f"When to get care — {title}",
        exact_warning,
        severity="verified",
    )
    return {
        "id": str(best_topic.get("id") or ""),
        "title": title,
        "score": round(best_score, 2),
        "answer": answer,
        "doctorWhen": doctor_when,
        "card": card,
        "source": PACK_SOURCE_CITATION,
    }


def resolve_medicine_query(message: str) -> dict | None:
    """Deterministic resolver for Sec G (brand names, typos, OD/BD/SOS, ambiguous fragments)."""
    raw = (message or "").strip()
    text = " ".join(raw.lower().split())
    if not text or len(text) > 220:
        return None

    # Prescription dosing shorthand ("OD", "BD", "SOS", "TDS", "HS", etc.) — works even for "My prescription uses..."
    tokens = re.findall(r"[a-z0-9\-]+", text)
    found_codes = [c for c in dict.fromkeys(tokens) if c in SHORTHAND_CODES]
    asks_meaning = bool(re.search(r"\b(?:mean|means|meaning|short form|shorthand|stands? for|what is|what does)\b", text))
    if found_codes and (asks_meaning or len(tokens) <= 5):
        lines = [f"- **{code.upper()}** — {SHORTHAND_CODES[code]['meaning']}: {SHORTHAND_CODES[code]['detail']}" for code in found_codes]
        reply = (
            "Here is what common prescription shorthand means:\n\n"
            + "\n".join(lines)
            + "\n\nAlways verify how many tablets/ml per dose your doctor wrote on the original prescription."
        )
        card = build_safety_card("Prescription shorthand reference", "\n".join(lines), severity="verified")
        return {"reply": reply, "replyLanguage": "en", "actions": [], "uiCards": [card]}

    # Do not hijack personalized queries referencing user's saved records/list
    if re.search(r"\b(?:my list|check my|are two tablets in my|my egfr|my kidney|on my list|with my other|duplicates?)\b", text) or (
        re.search(r"\bmy prescription\b", text) and not re.search(r"\b(?:says|wrote|uses)\b", text)
    ):
        return None

    # 1. Explicit ambiguity guard (never auto-guess sound-alike / cut-off prefixes)
    for entry in AMBIGUOUS_LOOKALIKES:
        fragments = [str(f).lower() for f in (entry.get("fragments") or [])]
        excludes = [str(x).lower() for x in (entry.get("excludeFullWords") or [])]
        hits = sum(1 for f in fragments if re.search(rf"\b{re.escape(f)}", text))
        has_excluded_full = any(re.search(rf"\b{re.escape(ex)}\b", text) for ex in excludes)
        pair_required = bool(entry.get("pairRequired"))
        if (pair_required and hits >= 2) or (not pair_required and (hits >= 2 or (hits >= 1 and not has_excluded_full))):
            clarify_reply = str(entry.get("reply") or "")
            card = build_safety_card(str(entry.get("label") or "Look-alike medicine check"), clarify_reply, severity="caution")
            return {"reply": clarify_reply, "replyLanguage": "en", "actions": [], "uiCards": [card]}

    # 2. Cut-off tablet photo / unrecognizable medicine policy
    if re.search(r"\b(?:cut off in|cannot recognise|can'?t recognise|can'?t recognize)\b.*\b(?:strip|photo|medicine|tablet|name)\b", text):
        cutoff_reply = (
            "If a tablet name is cut off or unreadable, Mr.Doc flags it as **Needs review** instead of guessing.\n\n"
            "Please take a clear, well-lit photo showing the full strip (including active ingredient line and strength) or confirm the name with your pharmacist before setting reminders or relying on a check."
        )
        card = build_safety_card("Unreadable medicine label", cutoff_reply, severity="caution")
        return {
            "reply": cutoff_reply,
            "replyLanguage": "en",
            "actions": [],
            "uiCards": [card],
        }

    # 4. Brand vs Generic salt questions / mild spelling mistakes
    asks_brand = bool(re.search(r"\b(?:same as|the same|same medicine|which medicine|what is|is|brand|generic|spelling|mistake|find|typed|ingredient|active ingredient|called|wrote|says|prescribed|gave|tablet|syrup|pill|capsule|strip|juice)\b", text))
    # Also match standalone 1-5 word brand lookups (e.g. "Pan 40", "Dolo 650", "paracetmol")
    is_short_lookup = len(tokens) <= 5 and not re.search(r"\b(?:side effect|kidney|pregnant|pregnancy|allergy|allergic|with)\b", text)
    if not (asks_brand or is_short_lookup):
        return None

    matched_entries: list[tuple[dict[str, object], str | None]] = []
    seen_displays: set[str] = set()
    matched_aliases: list[str] = []
    remaining_text = text
    for alias in sorted(_ALIAS_TABLE.keys(), key=len, reverse=True):
        pat = re.compile(rf"\b{re.escape(alias)}\b")
        if pat.search(remaining_text):
            remaining_text = pat.sub(" ", remaining_text)
            matched_aliases.append(alias)
            entry = _ALIAS_TABLE[alias]
            disp = str(entry["display"])
            if disp not in seen_displays:
                seen_displays.add(disp)
                matched_entries.append((entry, None))

    # Fallback typo match if user specifically asks about spelling / typo or short lookup
    if not matched_entries:
        for tok in tokens:
            if len(tok) < 6 or tok in {"paracetamol"}:
                continue
            close = difflib.get_close_matches(tok, _ALL_KNOWN_MED_WORDS, n=1, cutoff=0.82)
            if close:
                entry = _ALIAS_TABLE[close[0]]
                disp = str(entry["display"])
                if disp not in seen_displays:
                    seen_displays.add(disp)
                    matched_entries.append((entry, f"`{tok}` → matched closest spelling **{close[0].title()}**"))

    if not matched_entries:
        return None

    if (len(matched_entries) == 1 and len(matched_aliases) >= 2) or (
        len(matched_entries) >= 2 and set(matched_entries[0][0]["salts"]) & set(matched_entries[1][0]["salts"])  # type: ignore[arg-type]
    ):
        entry = matched_entries[0][0]
        disp = str(entry["display"])
        pair = " and ".join(f"**{a}**" for a in matched_aliases[:2]) or "they"
        reply = (
            f"**Yes — {pair} contain the same active medicine ({disp}).**\n\n"
            f"{entry['note']}\n\n"
            "Always double-check that the **strength (e.g., 500 mg vs 650 mg or 625 mg)** on your strip matches your prescription before taking it."
        )
        card = build_safety_card(f"Medicine safety — {disp}", str(entry["note"]), severity="verified")
        return {"reply": reply, "replyLanguage": "en", "actions": [], "uiCards": [card]}

    entry, typo_hint = matched_entries[0]
    prefix = f"I spotted a small spelling variation ({typo_hint}). Please check the printed label to be certain.\n\n" if typo_hint else ""
    reply = (
        f"{prefix}**Active medicine:** {entry['display']}\n\n"
        f"{entry['note']}\n\n"
        "Check the **strength (mg / ml)** on your strip so it matches what your doctor prescribed."
    )
    card = build_safety_card(f"Medicine reference — {entry['display']}", str(entry["note"]), severity="verified")
    return {"reply": reply, "replyLanguage": "en", "actions": [], "uiCards": [card]}


_STRENGTH_RE = re.compile(r"(\d+(?:\.\d+)?)\s*(mg|mcg|ug|g|ml|iu|%)", re.IGNORECASE)
_EXPIRY_YM_RE = re.compile(r"\b(20\d{2})[-/](0?[1-9]|1[0-2])\b")
_EXPIRY_MY_RE = re.compile(r"\b(0?[1-9]|1[0-2])[-/](20\d{2}|\d{2})\b")


def _clean_med_phrase(value: str) -> str:
    text = re.sub(r"[^a-z0-9\s\-+]", " ", str(value or "").lower())
    text = re.sub(r"\b(?:tab(?:let)?s?|cap(?:sule)?s?|syp|syrup|inj(?:ection)?|oint(?:ment)?|cream|drops?|gel|sr|er|xr|dt|md|plus)\b", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def normalize_strength_token(value: str) -> str:
    """Extract normalized strength like '500mg' or '0.5ml' for comparison."""
    raw = str(value or "").strip()
    m = _STRENGTH_RE.search(raw)
    if not m:
        return ""
    num = m.group(1)
    if "." in num:
        num = num.rstrip("0").rstrip(".") or "0"
    unit = m.group(2).lower()
    if unit == "ug":
        unit = "mcg"
    return f"{num}{unit}"


def _is_expiry_past(expiry_text: str, *, reference_ym: tuple[int, int] | None = None) -> bool:
    raw = str(expiry_text or "").strip()
    if not raw:
        return False
    from datetime import datetime, timezone
    ref = reference_ym or (datetime.now(timezone.utc).year, datetime.now(timezone.utc).month)
    m_ym = _EXPIRY_YM_RE.search(raw)
    if m_ym:
        return (int(m_ym.group(1)), int(m_ym.group(2))) < ref
    m_my = _EXPIRY_MY_RE.search(raw)
    if m_my:
        year = int(m_my.group(2))
        if year < 100:
            year += 2000
        return (year, int(m_my.group(1))) < ref
    return False


def _match_medicine_pair(candidate_name: str, candidate_strength: str, rx_med: dict[str, object]) -> dict[str, object]:
    """Compare a strip or bill item against a single reviewed prescription medicine."""
    rx_name = str(rx_med.get("name") or "").strip()
    rx_strength_raw = str(rx_med.get("strength") or rx_med.get("dosage") or "").strip()
    cand_clean = _clean_med_phrase(candidate_name)
    rx_clean = _clean_med_phrase(rx_name)
    if not cand_clean or not rx_clean:
        return {"kind": "none", "score": 0.0, "strengthMismatch": False}

    cand_strength = normalize_strength_token(candidate_strength) or normalize_strength_token(candidate_name)
    rx_strength = normalize_strength_token(rx_strength_raw) or normalize_strength_token(rx_name)
    strength_mismatch = bool(cand_strength and rx_strength and cand_strength != rx_strength)

    # Exact or fuzzy name match
    ratio = difflib.SequenceMatcher(None, cand_clean, rx_clean).ratio()
    exact_or_contains = cand_clean == rx_clean or (len(cand_clean) >= 4 and len(rx_clean) >= 4 and (cand_clean in rx_clean or rx_clean in cand_clean))
    if exact_or_contains or ratio >= 0.82:
        return {
            "kind": "strength_mismatch" if strength_mismatch else "exact",
            "score": max(ratio, 0.95 if exact_or_contains else ratio),
            "strengthMismatch": strength_mismatch,
            "candStrength": cand_strength,
            "rxStrength": rx_strength,
        }

    # Same active ingredient (brand vs generic or brand substitute)
    cand_salts = set(resolve_salts_for_name(candidate_name))
    rx_salts = set(resolve_salts_for_name(rx_name))
    if cand_salts and rx_salts and cand_salts == rx_salts:
        return {
            "kind": "same_salt_substitute",
            "score": 0.78,
            "strengthMismatch": strength_mismatch,
            "candStrength": cand_strength,
            "rxStrength": rx_strength,
            "salts": sorted(cand_salts),
        }

    return {"kind": "none", "score": ratio, "strengthMismatch": False}


def compare_strip_to_prescription(
    strip_info: dict[str, object] | None,
    prescribed_meds: list[dict[str, object]] | None,
    *,
    target_med_index: int | None = None,
) -> dict[str, object]:
    """Compare vision-extracted medicine strip fields to reviewed prescription medicines.

    Always sets neverAutoApprove=True. Returns verdict in MATCH / MISMATCH / UNREADABLE.
    """
    info = dict(strip_info or {})
    name = str(info.get("name") or "").strip()
    strength = str(info.get("strength") or "").strip()
    form = str(info.get("form") or "").strip()
    expiry = str(info.get("expiry") or "").strip()
    raw_conf = info.get("confidence", 0.0)
    try:
        conf_val = float(raw_conf)
    except (TypeError, ValueError):
        conf_val = 0.0
    if conf_val > 1.0:
        conf_val = conf_val / 100.0
    conf_val = max(0.0, min(1.0, conf_val))

    warnings: list[str] = []
    if _is_expiry_past(expiry):
        warnings.append(f"This strip shows an expiry date ({expiry}) that appears to be in the past. Ask your pharmacist before taking it.")

    meds = [m for m in (prescribed_meds or []) if isinstance(m, dict)]
    if not name or name.lower() in {"illegible", "unknown", "unreadable"} or conf_val < 0.6:
        warnings.append("The strip label could not be read clearly. Ask your pharmacist to verify the medicine and strength before taking it.")
        return {
            "verdict": "UNREADABLE",
            "neverAutoApprove": True,
            "requiresConfirmation": True,
            "askPharmacist": True,
            "matchedIndex": None,
            "matchedMedicine": "",
            "warnings": warnings,
            "message": "Strip is unreadable or low confidence. Ask your pharmacist before confirming.",
        }

    candidates: list[tuple[int, dict[str, object], dict[str, object]]] = []
    for idx, med in enumerate(meds):
        if target_med_index is not None and idx != target_med_index:
            continue
        m_res = _match_medicine_pair(name, strength, med)
        candidates.append((idx, med, m_res))

    best_exact = next(((i, m, r) for i, m, r in sorted(candidates, key=lambda x: -float(x[2]["score"])) if r["kind"] == "exact"), None)
    if best_exact:
        idx, med, _ = best_exact
        rx_disp = f"{med.get('name', '')} {med.get('strength') or med.get('dosage') or ''}".strip()
        return {
            "verdict": "MATCH",
            "neverAutoApprove": True,
            "requiresConfirmation": True,
            "askPharmacist": bool(warnings),
            "matchedIndex": idx,
            "matchedMedicine": rx_disp,
            "warnings": warnings,
            "message": f"Matches {rx_disp} on your prescription. Confirm to finish checking." if not warnings else warnings[0],
        }

    best_issue = next(
        ((i, m, r) for i, m, r in sorted(candidates, key=lambda x: -float(x[2]["score"])) if r["kind"] in ("strength_mismatch", "same_salt_substitute")),
        None,
    )
    if best_issue:
        idx, med, res = best_issue
        rx_disp = f"{med.get('name', '')} {med.get('strength') or med.get('dosage') or ''}".strip()
        if res["kind"] == "strength_mismatch":
            warnings.append(
                f"Strength mismatch: the strip reads {res.get('candStrength') or strength or 'another strength'}, while your prescription says {res.get('rxStrength') or rx_disp}. Ask your pharmacist before taking it."
            )
        else:
            salts_txt = ", ".join(res.get("salts") or [])  # type: ignore[arg-type]
            warnings.append(
                f"Different brand name ({name}) with the same active ingredient ({salts_txt}) as {rx_disp}"
                + (f" and different strength ({res.get('candStrength')} vs {res.get('rxStrength')})" if res.get("strengthMismatch") else "")
                + ". Confirm with your pharmacist before taking it."
            )
        return {
            "verdict": "MISMATCH",
            "neverAutoApprove": True,
            "requiresConfirmation": True,
            "askPharmacist": True,
            "matchedIndex": idx,
            "matchedMedicine": rx_disp,
            "warnings": warnings,
            "message": warnings[-1],
        }

    target_desc = ""
    if target_med_index is not None and 0 <= target_med_index < len(meds):
        target_med = meds[target_med_index]
        target_desc = f"{target_med.get('name', '')} {target_med.get('strength') or target_med.get('dosage') or ''}".strip()
    warnings.append(
        f"'{name}{' ' + strength if strength else ''}' does not match "
        + (f"'{target_desc}'." if target_desc else "any medicine on this prescription.")
        + " Ask your pharmacist before taking it."
    )
    return {
        "verdict": "MISMATCH",
        "neverAutoApprove": True,
        "requiresConfirmation": True,
        "askPharmacist": True,
        "matchedIndex": None,
        "matchedMedicine": target_desc,
        "warnings": warnings,
        "message": warnings[-1],
    }


def compare_bill_to_prescription(
    bill_items: list[dict[str, object]] | None,
    prescribed_meds: list[dict[str, object]] | None,
) -> dict[str, object]:
    """Compare pharmacy bill line items against reviewed prescription medicines (warnings only)."""
    bills = [b for b in (bill_items or []) if isinstance(b, dict) and str(b.get("name") or "").strip()]
    meds = [m for m in (prescribed_meds or []) if isinstance(m, dict) and str(m.get("name") or "").strip() and str(m.get("name") or "").strip().lower() != "illegible"]

    matched_rx_indices: set[int] = set()
    matched: list[dict[str, object]] = []
    substituted: list[dict[str, object]] = []
    extra_on_bill: list[dict[str, object]] = []

    for b_item in bills:
        b_name = str(b_item.get("name") or "").strip()
        b_strength = str(b_item.get("strength") or "").strip()
        b_qty = str(b_item.get("quantity") or "").strip()
        best_idx = None
        best_res: dict[str, object] | None = None
        for idx, rx_med in enumerate(meds):
            res = _match_medicine_pair(b_name, b_strength, rx_med)
            if res["kind"] in ("exact", "strength_mismatch", "same_salt_substitute"):
                if best_res is None or float(res["score"]) > float(best_res["score"]):
                    best_idx = idx
                    best_res = res
        if best_idx is not None and best_res is not None:
            matched_rx_indices.add(best_idx)
            rx_med = meds[best_idx]
            rx_name = str(rx_med.get("name") or "").strip()
            rx_strength = str(rx_med.get("strength") or rx_med.get("dosage") or "").strip()
            if best_res["kind"] == "exact":
                matched.append({"billName": b_name, "billStrength": b_strength, "quantity": b_qty, "prescribedName": rx_name, "prescribedStrength": rx_strength})
            else:
                reason = (
                    f"Strength differs ({best_res.get('candStrength') or b_strength} billed vs {best_res.get('rxStrength') or rx_strength} prescribed)."
                    if best_res["kind"] == "strength_mismatch"
                    else f"Possible substitute brand on bill for {rx_name} (same ingredient: {', '.join(best_res.get('salts') or [])})."  # type: ignore[arg-type]
                )
                substituted.append({
                    "billName": b_name,
                    "billStrength": b_strength,
                    "quantity": b_qty,
                    "prescribedName": rx_name,
                    "prescribedStrength": rx_strength,
                    "reason": reason,
                })
        else:
            extra_on_bill.append({"billName": b_name, "billStrength": b_strength, "quantity": b_qty})

    prescribed_not_bought = [
        {
            "name": str(rx_med.get("name") or "").strip(),
            "strength": str(rx_med.get("strength") or rx_med.get("dosage") or "").strip(),
            "reason": "Listed on prescription but not found on this pharmacy bill.",
        }
        for idx, rx_med in enumerate(meds)
        if idx not in matched_rx_indices
    ]

    warnings: list[str] = []
    if prescribed_not_bought:
        warnings.append(f"{len(prescribed_not_bought)} prescribed medicine(s) did not appear on this bill. Check if they were bought separately or left out.")
    if substituted:
        warnings.append(f"{len(substituted)} medicine(s) on the bill appear to be a substitute or different strength. Confirm with your pharmacist.")
    if extra_on_bill:
        warnings.append(f"{len(extra_on_bill)} item(s) on the bill were not matched to this prescription.")

    return {
        "warningsOnly": True,
        "matched": matched,
        "substituted": substituted,
        "prescribedNotBought": prescribed_not_bought,
        "extraOnBill": extra_on_bill,
        "warnings": warnings,
    }
