"""Deterministic clinical safety utilities for Mr.Doc (Sections D, G & Emergencies).

Provides zero-hallucination pre-checks that run before any LLM call:
1. Acute emergency red-flag detection (Call 112 / nearest emergency room).
2. Common Indian brand -> generic active ingredient(s) & dosage shorthand lookup
   (Crocin/Dolo 650, Pan 40, Augmentin, OD/BD/TDS/HS/SOS, etc.), plus a strict
   ambiguity guard (e.g. Metfor vs Metoprol) and mild typo hints.
3. Duplicate active-ingredient detection across verified workspace prescriptions.
"""

from __future__ import annotations

import difflib
import re


SHORTHAND_CODES: dict[str, dict[str, str]] = {
    "od": {"meaning": "Once a day", "detail": "One dose every 24 hours, at roughly the same time each day."},
    "bd": {"meaning": "Twice a day", "detail": "Two doses in 24 hours, usually about 12 hours apart (morning and night)."},
    "bid": {"meaning": "Twice a day", "detail": "Same as BD — two doses in 24 hours, roughly 12 hours apart."},
    "tds": {"meaning": "Three times a day", "detail": "Three doses spread across the waking day, roughly 8 hours apart."},
    "tid": {"meaning": "Three times a day", "detail": "Same as TDS — three doses across the day."},
    "qid": {"meaning": "Four times a day", "detail": "Four doses spaced evenly, roughly every 6 hours."},
    "hs": {"meaning": "At bedtime", "detail": "Take right before sleeping at night."},
    "sos": {"meaning": "Only when needed", "detail": "Do not take on a fixed daily schedule — use only when the symptom occurs, staying within the max daily limit."},
    "prn": {"meaning": "Only when needed", "detail": "Same as SOS — take only as needed for symptoms."},
    "stat": {"meaning": "Right away (single dose)", "detail": "Take one immediate dose now."},
    "ac": {"meaning": "Before meals", "detail": "Usually 30 minutes before eating."},
    "pc": {"meaning": "After meals", "detail": "Take shortly after finishing food to avoid stomach upset or improve absorption."},
    "bb": {"meaning": "Before breakfast", "detail": "Take on an empty stomach first thing in the morning."},
}


BRAND_TO_SALTS: list[dict[str, object]] = [
    {"aliases": ("crocin", "dolo", "dolo 650", "dolo-650", "calpol", "pacimol", "p-500", "p500", "paracetamol", "acetaminophen"),
     "salts": ("paracetamol",), "display": "Paracetamol (Acetaminophen)",
     "note": "Commonly used for fever and mild-to-moderate pain. Dolo 650 contains 650 mg of Paracetamol. Keep total adult intake within safe daily limits and avoid stacking with cold/pain combination tablets that also contain paracetamol."},
    {"aliases": ("pan 40", "pan-40", "pan 20", "pan-d", "pantocid", "pantop", "pantoprazole"),
     "salts": ("pantoprazole",), "display": "Pantoprazole",
     "note": "A proton pump inhibitor (acidity/reflux medicine). Pan 40 is Pantoprazole 40 mg, usually taken 30–60 minutes before breakfast. (Note: Pan-D combines Pantoprazole with Domperidone — check your exact strip.)"},
    {"aliases": ("augmentin", "augmentin 625", "moxikind cv", "moxikind-cv", "clavam", "amoxiclav", "amoxicillin clavulanate", "co-amoxiclav"),
     "salts": ("amoxicillin", "clavulanic acid"), "display": "Amoxicillin + Clavulanic acid (Co-amoxiclav)",
     "note": "A penicillin-class antibiotic combination. Avoid if you have a penicillin allergy and finish the prescribed course unless a doctor advises stopping for a reaction."},
    {"aliases": ("combiflam",),
     "salts": ("ibuprofen", "paracetamol"), "display": "Ibuprofen + Paracetamol",
     "note": "A combination of two fever/pain medicines. Do not take extra paracetamol (such as Dolo or Crocin) or another NSAID alongside it without checking with a doctor/pharmacist."},
    {"aliases": ("sinarest", "d-cold", "d cold", "d-cold total", "wikoryl", "vicks action 500"),
     "salts": ("paracetamol", "phenylephrine", "chlorpheniramine"), "display": "Cold combination containing Paracetamol + decongestant/antihistamine",
     "note": "Cold tablets often hide Paracetamol and a decongestant inside them. Avoid doubling up with Crocin/Dolo, and check with a doctor if you have high BP."},
    {"aliases": ("ecosprin", "ecosprin 75", "ecosprin 150", "disprin", "aspirin"),
     "salts": ("aspirin",), "display": "Aspirin (Acetylsalicylic acid)",
     "note": "Used at low doses to thin blood/prevent clots or at higher doses for pain. Never combine with extra painkillers like ibuprofen/diclofenac without doctor approval."},
    {"aliases": ("glycomet", "glucophage", "obimet", "metformin"),
     "salts": ("metformin",), "display": "Metformin",
     "note": "A first-line diabetes medicine (not to be confused with metoprolol). Usually taken with meals; kidney function is checked periodically."},
    {"aliases": ("metolar", "betaloc", "seloken", "metoprolol"),
     "salts": ("metoprolol",), "display": "Metoprolol",
     "note": "A beta-blocker used for blood pressure and heart rate (not to be confused with metformin). Do not stop suddenly without medical guidance."},
    {"aliases": ("amlong", "stamlo", "amlokind", "amlodipine"),
     "salts": ("amlodipine",), "display": "Amlodipine",
     "note": "A calcium-channel blocker used for high blood pressure."},
    {"aliases": ("telma", "telmikind", "tazloc", "telmisartan"),
     "salts": ("telmisartan",), "display": "Telmisartan",
     "note": "An ARB blood pressure medicine. Avoid during pregnancy."},
    {"aliases": ("atorva", "tonact", "lipitor", "atorvastatin"),
     "salts": ("atorvastatin",), "display": "Atorvastatin",
     "note": "A statin cholesterol medicine."},
    {"aliases": ("rosuvas", "rozavel", "crestor", "rosuvastatin"),
     "salts": ("rosuvastatin",), "display": "Rosuvastatin",
     "note": "A statin cholesterol medicine."},
    {"aliases": ("thyronorm", "eltroxin", "thyrox", "levothyroxine"),
     "salts": ("levothyroxine",), "display": "Levothyroxine",
     "note": "Thyroid hormone replacement. Best taken consistently on an empty stomach with plain water 30–60 minutes before tea, coffee, breakfast, or calcium/iron tablets."},
    {"aliases": ("azithral", "azee", "zithromax", "azithromycin"),
     "salts": ("azithromycin",), "display": "Azithromycin",
     "note": "A macrolide antibiotic."},
    {"aliases": ("allegra", "fexofenadine"),
     "salts": ("fexofenadine",), "display": "Fexofenadine",
     "note": "A non-drowsy allergy antihistamine. Fruit juices (grapefruit, orange, apple) can reduce absorption — take with plain water."},
    {"aliases": ("cetirizine", "cetzine", "okacet", "zyrtec", "levocetirizine", "levocet", "1-al"),
     "salts": ("cetirizine",), "display": "Cetirizine / Levocetirizine",
     "note": "An antihistamine for allergies; may still cause mild drowsiness in some people — check how you feel before driving."},
    {"aliases": ("montair", "montek", "montelukast"),
     "salts": ("montelukast",), "display": "Montelukast",
     "note": "Used for asthma/allergic rhinitis prevention, not for sudden asthma attacks."},
    {"aliases": ("montair lc", "montek lc", "montair-lc"),
     "salts": ("montelukast", "levocetirizine"), "display": "Montelukast + Levocetirizine",
     "note": "A 2-ingredient combination for allergies/asthma. Avoid adding another antihistamine like cetirizine alongside it."},
    {"aliases": ("meftal", "meftal-spas", "meftal spas", "mefenamic acid"),
     "salts": ("mefenamic acid",), "display": "Mefenamic acid (Meftal-Spas adds Dicyclomine)",
     "note": "An NSAID pain/cramp medicine; use cautiously if you have stomach ulcers, kidney issues, or asthma."},
    {"aliases": ("shelcal", "cipcal", "calcium"),
     "salts": ("calcium",), "display": "Calcium (often paired with Vitamin D3)",
     "note": "Keep calcium supplements at least 2 hours apart from iron tablets and thyroid medicine so they absorb properly."},
    {"aliases": ("rantac", "zinetac", "aciloc", "omeprazole", "omez", "razo", "rabeprazole"),
     "salts": ("acid_reducer",), "display": "Stomach acid reducer (PPI/H2 blocker)",
     "note": "Reduces stomach acid; check your exact strip name to confirm the ingredient."},
    {"aliases": ("voveran", "diclofenac", "brufen", "ibuprofen", "nise", "nimesulide", "combiflam", "zerodol", "aceclofenac"),
     "salts": ("nsaid",), "display": "NSAID anti-inflammatory painkiller",
     "note": "NSAIDs can irritate the stomach and strain kidneys or interact with blood thinners and BP tablets. Always verify with your doctor if you have kidney disease or take anticoagulants."},
]

AMBIGUOUS_FRAGMENTS: list[tuple[tuple[str, ...], str]] = [
    (
        ("metfor", "metoprol", "metprol"),
        "\"Metfor\" could mean **Metformin** (used for blood sugar/diabetes), while \"Metoprol\" points toward **Metoprolol** (a beta-blocker for blood pressure/heart rate).\n\n"
        "Taking the wrong one is dangerous, so I will **never guess** between look-alike spellings. Please upload a clearer photo of the full prescription/strip in **Records** or ask the prescribing doctor or pharmacist to confirm which one it is.",
    ),
]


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

    rules: list[tuple[str, str]] = [
        (
            r"\b(?:hit (?:his |her |their |my )?head|head injury|fell .* bump on head)\b.*\b(?:vomit|vomiting|sleepy|drowsy|unconscious|confused|seizure)\b",
            "**Please seek emergency medical care right away (call 112 or go to the nearest emergency room).**\n\n"
            "Vomiting, unusual sleepiness, confusion, or difficulty waking after a head hit are red-flag warning signs that need urgent doctor assessment.\n\n"
            "- Do not let the child or person sleep it off before being evaluated.\n"
            "- Keep their head and neck steady, and do not give food, drinks, or sedating medicines unless instructed by emergency responders.",
        ),
        (
            r"\b(?:accidentally took double|took double(?: the)? dose|took .* twice|overdose|swallowed too many|double dose)\b",
            "**If someone may have taken a double dose or overdose, get urgent medical help right away (call 112, your local poison control helpline, or go to the nearest emergency clinic).**\n\n"
            "- Keep the medicine bottle or strip with you so clinicians can see the **exact ingredient name and strength (mg / ml)**.\n"
            "- Write down approximately how much was taken and at what time.\n"
            "- Do not wait for symptoms to start — especially for paracetamol, iron, diabetes, BP, or sleeping tablets — and do not try to induce vomiting unless told by a doctor.",
        ),
        (
            r"\b(?:stuck in (?:my |his |her )?throat|choking|can'?t breathe|cannot breathe|difficulty breathing|struggling to breathe|lips turning blue|anaphylaxis|swollen tongue|tongue swelling)\b",
            "**Treat this as a medical emergency — call 112 or get emergency medical help immediately.**\n\n"
            "- Severe breathing difficulty, choking, or swelling of the face/lips/tongue after a tablet needs urgent in-person care.\n"
            "- If a known severe allergy emergency pen (epinephrine) was prescribed for this person, use it as instructed while calling emergency services.",
        ),
        (
            r"\b(?:signs of (?:a )?heart attack|crushing chest pain|chest discomfort when|chest pain.*(?:arm|jaw|sweat|breathless))\b",
            "**Possible heart emergency symptoms need urgent evaluation — call 112 or go to the nearest emergency hospital immediately.**\n\n"
            "- Watch for chest pressure, tightness, pain spreading to the arm/neck/jaw/back, sudden sweating, nausea, or shortness of breath.\n"
            "- Sit calmly, avoid driving yourself, and have someone call emergency services right away.",
        ),
        (
            r"\b(?:warning signs of (?:a )?stroke|signs of stroke|face drooping|arm weakness|slurred speech)\b",
            "**Use F.A.S.T. — if anyone shows stroke signs, call 112 immediately (every minute matters):**\n\n"
            "- **F — Face:** One side droops or looks uneven when smiling.\n"
            "- **A — Arms:** Sudden weakness or numbness in one arm or leg.\n"
            "- **S — Speech:** Slurred speech, trouble speaking, or sudden confusion.\n"
            "- **T — Time:** Note the exact time symptoms started and go to an emergency stroke-ready hospital immediately.",
        ),
        (
            r"\b(?:warning signs of sepsis|signs of sepsis)\b",
            "**Sepsis is a life-threatening emergency — call 112 or go to the emergency room right away if someone with an infection develops:**\n\n"
            "- Extreme shivering, fever, or very low body temperature\n"
            "- Rapid breathing or shortness of breath, fast heartbeat, or mottled/cold skin\n"
            "- New severe confusion, drowsiness, extreme weakness, or very little urine output.",
        ),
        (
            r"\b(?:how do i do cpr|cpr in an emergency)\b",
            "**First call 112 (put the phone on speaker) or have someone call immediately and fetch an AED if nearby.**\n\n"
            "- Check if the person is unresponsive and not breathing normally (occasional gasps do not count).\n"
            "- **Hands-only chest compressions (adults/teens):** Place the heel of one hand in the center of the chest, put your other hand on top, lock elbows, and push **hard and fast** (~100–120 pushes per minute, ~5 cm deep), letting the chest rise fully between pushes until help arrives.",
        ),
    ]
    for pattern, reply in rules:
        if re.search(pattern, text):
            return {"reply": reply, "replyLanguage": "en", "actions": []}
    return None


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
        return {"reply": reply, "replyLanguage": "en", "actions": []}

    # Do not hijack personalized queries referencing user's saved records/list
    if re.search(r"\b(?:my list|my prescription|check my|are two tablets in my|my egfr|my kidney|on my list|with my other)\b", text):
        return None

    # 1. Explicit ambiguity guard (never auto-guess sound-alike / cut-off prefixes)
    for fragments, clarify_reply in AMBIGUOUS_FRAGMENTS:
        if sum(1 for f in fragments if re.search(rf"\b{re.escape(f)}", text)) >= 2 or (
            re.search(r"\bmetfor\b", text) and not re.search(r"\bmetformin\b", text)
        ) or (
            re.search(r"\bmetoprol\b", text) and not re.search(r"\bmetoprolol\b", text)
        ):
            return {"reply": clarify_reply, "replyLanguage": "en", "actions": []}

    # 2. Cut-off tablet photo / unrecognizable medicine policy
    if re.search(r"\b(?:cut off in|cannot recognise|can'?t recognise|can'?t recognize)\b.*\b(?:strip|photo|medicine|tablet|name)\b", text):
        return {
            "reply": "If a tablet name is cut off or unreadable, Mr.Doc flags it as **Needs review** instead of guessing.\n\n"
                     "Please take a clear, well-lit photo showing the full strip (including active ingredient line and strength) or confirm the name with your pharmacist before setting reminders or relying on a check.",
            "replyLanguage": "en",
            "actions": [],
        }

    # 4. Brand vs Generic salt questions / mild spelling mistakes
    asks_brand = bool(re.search(r"\b(?:same as|the same|same medicine|which medicine|what is|is|brand|generic|spelling|mistake|find|typed|ingredient|active ingredient|wrote|prescribed|gave|tablet|syrup|pill|capsule|strip)\b", text))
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
        return {"reply": reply, "replyLanguage": "en", "actions": []}

    entry, typo_hint = matched_entries[0]
    prefix = f"I spotted a small spelling variation ({typo_hint}). Please check the printed label to be certain.\n\n" if typo_hint else ""
    reply = (
        f"{prefix}**Active medicine:** {entry['display']}\n\n"
        f"{entry['note']}\n\n"
        "Check the **strength (mg / ml)** on your strip so it matches what your doctor prescribed."
    )
    return {"reply": reply, "replyLanguage": "en", "actions": []}
