/* Fast, word-order-independent local healthcare & profile intent resolver. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MrDocLocalResolver = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const NON_ASCII_INDIC = /[\u0900-\u097F\u0C00-\u0C7F\u0B80-\u0BFF]/;
  function getKnowledgePack() {
    if (typeof globalThis !== "undefined" && globalThis.MrDocKnowledgePack) return globalThis.MrDocKnowledgePack;
    if (typeof require === "function") {
      try { return require("./health-knowledge-pack.js"); } catch (_) { return null; }
    }
    return null;
  }
  const CLINICAL_OR_ACTION_BLOCKERS = /\b(why|explain|meaning|means|mean|cause|causes|symptom|symptoms|pain|fever|headache|cough|cold|dizzy|nausea|vomit|rash|bleed|safe|interact|interaction|interactions|duplicate|duplicates|clash|combine|together|same\s+medicine|two\s+tablets|both|problem|problems|side\s*effect|side\s*effects|diet|food|eat|drink|should\s+i|can\s+i|could\s+i|what\s+to\s+do|help\s+with|compare|trend|vs|versus|loss|gain|lose|reduce|increase|normal|high|low|change|edit|update|set|modify|add|book|schedule|reschedule|cancel|delete|remove|create|make|draft|remind\s+me|send|email|where|how\s+(?:do|can|to)|show\s+me\s+how|open|go\s+to|upload|scan|print|download|export|import|demo|example|simulate)\b/i;
  const OTHER_PERSON_WORDS = /\b(mother|mom|father|dad|son|daughter|wife|husband|brother|sister|parent|kid|child|friend|someone|patient)\b/i;

  function normalizeTokens(text) {
    const cleaned = String(text || "")
      .toLowerCase()
      .replace(/['’]s\b/g, " is")
      .replace(/\bi['’]m\b/g, "i am")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned) return { cleaned: "", tokens: new Set(), list: [] };
    const list = cleaned.split(" ");
    return { cleaned, tokens: new Set(list), list };
  }

  function hasAny(tokens, candidates) {
    for (const word of candidates) {
      if (tokens.has(word)) return true;
    }
    return false;
  }

  function hasSelfReference(cleaned, tokens) {
    if (hasAny(tokens, ["my", "me", "i", "am", "im", "mine", "myself", "profile", "saved", "account", "logged", "signed"])) {
      return true;
    }
    // Allow short direct fact nouns only when explicitly unambiguous (e.g. "blood group", "allergies", "bmi", "abha", "reminders", "appointments")
    return tokens.size <= 3 && (
      hasAny(tokens, ["name", "age", "allergies", "allergy", "bmi", "abha", "reminders", "appointments"]) ||
      /\bblood\s+(?:group|type)\b/.test(cleaned)
    );
  }

  function safeDateLabel(dateStr, formatDate) {
    if (!dateStr) return "";
    if (typeof formatDate === "function") return formatDate(dateStr, { includeWeekday: true });
    return dateStr;
  }

  function safeTimeLabel(timeStr, formatTime) {
    if (!timeStr) return "";
    if (typeof formatTime === "function") return formatTime(timeStr);
    return timeStr;
  }

  function personalRecords(workspace) {
    return (Array.isArray(workspace?.records) ? workspace.records : []).filter(
      (r) => r && !r.isDemo && !String(r.id || "").startsWith("DEMO-") && !r.analysisUnavailable
    );
  }

  function localTodayIso() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  function matchCasualOrIdentity(raw, cleaned, workspace) {
    const lang = workspace?.voiceLang || workspace?.lang || "en";
    if (lang !== "en") return null;
    if (/^(?:hi+|hello+|hey+|hai|namaste|good\s+(?:morning|afternoon|evening)|yo|hlo)(?:\s+(?:mr\.?\s*doc|doc|doctor|there))?$/i.test(cleaned)) {
      const firstName = String(workspace?.profile?.name || "").trim().split(/\s+/)[0];
      return {
        matched: true,
        intent: "casual_greeting",
        previewLabel: "Quick reply",
        previewValue: "Greeting",
        reply: `${firstName ? `Hi ${firstName}!` : "Hi!"} How can I help you today? Ask about symptoms, medicines, reports, or your saved profile.`,
      };
    }
    if (/\b(?:what\s+is\s+your\s+name|whats\s+your\s+name|your\s+name\s+is\s+what|who\s+are\s+you|who\s+made\s+you|who\s+created\s+you|what\s+are\s+you|introduce\s+yourself)\b/i.test(cleaned) || /^your\s+name$/i.test(cleaned)) {
      return {
        matched: true,
        intent: "assistant_identity",
        previewLabel: "About Mr.Doc",
        previewValue: "Your AI health copilot",
        reply: "I’m **Mr.Doc**, your personal AI health companion. I help explain prescriptions and lab reports in plain language, check medicine safety, organize family records, and set reminders.",
      };
    }
    if (/^(?:how\s+are\s+(?:you|u)(?:\s+doing)?|how\s+r\s+u|how\s+is\s+it\s+going|hows\s+it\s+going)$/i.test(cleaned)) {
      return {
        matched: true,
        intent: "casual_status",
        previewLabel: "Quick reply",
        previewValue: "Ready to help",
        reply: "I’m doing well and ready to help! What would you like to check today — a report, a medicine, or a health question?",
      };
    }
    if (/^(?:thank\s*you|thanks|thx|ty|many\s+thanks|thank\s+u)(?:\s+(?:mr\.?\s*doc|so\s+much|a\s+lot))?$/i.test(cleaned)) {
      return {
        matched: true,
        intent: "casual_thanks",
        previewLabel: "Quick reply",
        previewValue: "You’re welcome",
        reply: "You’re very welcome! Ask anytime if you need help with another report, medicine, or appointment.",
      };
    }
    if (/^(?:ok|okay|k|kk|got\s+it|alright|cool|great|nice|fine|sounds\s+good)$/i.test(cleaned)) {
      return {
        matched: true,
        intent: "casual_ack",
        previewLabel: "Quick reply",
        previewValue: "Ready when you are",
        reply: "Got it — let me know whenever you want to check something else.",
      };
    }
    if (/^(?:bye|goodbye|good\s+night|see\s+you|take\s+care)$/i.test(cleaned)) {
      return {
        matched: true,
        intent: "casual_bye",
        previewLabel: "Quick reply",
        previewValue: "Take care",
        reply: "Take care! Your reminders and saved records stay right here whenever you come back.",
      };
    }
    if (/^(?:what\s+can\s+you\s+do|how\s+does\s+(?:this|mr\.?\s*doc|the\s+app)\s+work|help|help\s+me)$/i.test(cleaned)) {
      return {
        matched: true,
        intent: "app_capabilities",
        previewLabel: "What Mr.Doc can do",
        previewValue: "Reports, medicines, profile & reminders",
        reply: "I can explain prescriptions and lab reports, check for duplicate or interacting medicines, look up your saved profile, manage family health records, track appointments, and set medicine reminders. Tap `+` below to upload a report or ask any question here.",
        targetPage: "records",
        actionLabel: "Open Records",
      };
    }
    return null;
  }

  function resolve(text, workspace, options = {}) {
    const raw = String(text || "").trim();
    if (!raw || raw.length > 500) return null;
    const pack = getKnowledgePack();
    const emergencyHit = pack?.matchEmergency?.(raw);
    if (emergencyHit) return emergencyHit;
    const refusalHit = pack?.matchSafetyRefusal?.(raw);
    if (refusalHit) return refusalHit;
    if (NON_ASCII_INDIC.test(raw)) return null;
    const brandHit = pack?.matchBrandOrShorthand?.(raw);
    if (brandHit) return brandHit;

    const { cleaned, tokens } = normalizeTokens(raw);
    const casualHit = matchCasualOrIdentity(raw, cleaned, workspace);
    if (casualHit) return casualHit;
    const canCheckPersonal =
      raw.length <= 140 &&
      !CLINICAL_OR_ACTION_BLOCKERS.test(raw) &&
      Boolean(cleaned) &&
      tokens.size <= 12 &&
      hasSelfReference(cleaned, tokens);
    if (!canCheckPersonal) {
      return pack?.matchBrandOrShorthand?.(raw) || pack?.matchFaq?.(raw, workspace) || null;
    }

    const profile = workspace?.profile || {};
    const formatDate = options.formatDate;
    const formatTime = options.formatTime;
    const formatFreq = options.formatFreq;
    const otherPerson = OTHER_PERSON_WORDS.test(cleaned);

    // 1. Family member list (allowed with family words)
    if (hasAny(tokens, ["family", "members", "member", "relatives"]) && !hasAny(tokens, ["history"])) {
      const members = Array.isArray(workspace?.familyMembers) ? workspace.familyMembers : [];
      if (!members.length) {
        return {
          matched: true,
          intent: "family_list",
          previewLabel: "My family",
          previewValue: "No family profiles saved yet",
          reply: "You haven’t added any family member profiles yet. You can add them in My Family.",
          targetPage: "family",
          actionLabel: "Open My Family",
        };
      }
      const summaryList = members
        .map((m) => `${m.name || m.relation || "Family member"} (${m.relation || "member"}${m.age ? `, age ${m.age}` : ""})`)
        .join(", ");
      return {
        matched: true,
        intent: "family_list",
        previewLabel: "Family profiles",
        previewValue: `${members.length} saved`,
        reply: `Your saved family profiles (${members.length}): **${summaryList}**.`,
        targetPage: "family-records",
        actionLabel: "Open Family Records",
      };
    }

    if (otherPerson) return pack?.matchBrandOrShorthand?.(raw) || pack?.matchFaq?.(raw, workspace) || null;

    // 2. Profile name / identity ("what is my name", "my name is what", "who am i", "name")
    const isNameQuery =
      !tokens.has("your") &&
      !/\byour\s+name\b/.test(cleaned) &&
      (hasAny(tokens, ["name", "called", "fullname", "username"]) ||
      /\bwho\s+am\s+i\b|\bi\s+am\s+who\b|\bwho\s+is\s+logged\b|\bwho\s+signed\b/.test(cleaned));
    if (isNameQuery && !hasAny(tokens, ["emergency", "doctor", "hospital", "clinic", "medicine", "medications", "medicines"])) {
      const name = String(profile.name || options.accountName || "").trim();
      return {
        matched: true,
        intent: "profile_name",
        previewLabel: "Your name",
        previewValue: name || "Not added yet",
        reply: name
          ? `Your saved name is **${name}**.`
          : "You haven’t saved your name in My Profile yet.",
        targetPage: "me",
        ...(name ? {} : { focusField: "name" }),
        actionLabel: name ? "Open My Profile" : "Add name in My Profile",
      };
    }

    // 3. Age (never hijack "old records" / "old reports")
    if ((tokens.has("age") || /\bhow\s+old\b/.test(cleaned)) && !hasAny(tokens, ["record", "records", "report", "reports"])) {
      const age = String(profile.age || "").trim();
      return {
        matched: true,
        intent: "profile_age",
        previewLabel: "Age",
        previewValue: age ? `${age} years` : "Not added yet",
        reply: age
          ? `Your saved age is **${age}** years.`
          : "Your age isn’t saved in My Profile yet.",
        targetPage: "me",
        ...(age ? {} : { focusField: "age" }),
        actionLabel: age ? "Open My Profile" : "Add age in My Profile",
      };
    }

    // 4. Blood group
    if (hasAny(tokens, ["blood", "abo", "rh"]) && !hasAny(tokens, ["pressure", "sugar", "glucose", "test", "report", "count", "cbc", "bp"])) {
      const blood = String(profile.blood || "").trim();
      return {
        matched: true,
        intent: "profile_blood",
        previewLabel: "Blood group",
        previewValue: blood || "Not added yet",
        reply: blood
          ? `Your saved blood group is **${blood}**.`
          : "Your blood group isn’t saved in My Profile yet.",
        targetPage: "me",
        ...(blood ? {} : { focusField: "blood" }),
        actionLabel: blood ? "Open My Profile" : "Add blood group in My Profile",
      };
    }

    // 5. Allergies
    if (hasAny(tokens, ["allergy", "allergies", "allergic"])) {
      const allergies = String(profile.allergies || "").trim();
      return {
        matched: true,
        intent: "profile_allergies",
        previewLabel: "Allergies",
        previewValue: allergies || "None saved",
        reply: allergies
          ? `Your saved allergies: **${allergies}**.`
          : "No allergies are saved in My Profile yet. If you have any medicine or food allergies, please add them there.",
        targetPage: "me",
        ...(allergies ? {} : { focusField: "allergies" }),
        actionLabel: allergies ? "Open My Profile" : "Add allergies in My Profile",
      };
    }

    // 6. Height / Weight / BMI
    if (hasAny(tokens, ["height", "weight", "tall", "bmi", "kg", "cm"])) {
      const h = String(profile.height || "").trim();
      const w = String(profile.weight || "").trim();
      const hNum = parseFloat(h);
      const wNum = parseFloat(w);
      let bmiNote = "";
      if (Number.isFinite(hNum) && hNum > 50 && Number.isFinite(wNum) && wNum > 5) {
        const bmi = wNum / ((hNum / 100) ** 2);
        bmiNote = ` (approx. BMI **${bmi.toFixed(1)}**)`;
      }
      const parts = [h ? `Height: **${h}**` : "", w ? `Weight: **${w}**` : ""].filter(Boolean);
      return {
        matched: true,
        intent: "profile_metrics",
        previewLabel: "Body stats",
        previewValue: parts.length ? `${h || "—"} · ${w || "—"}` : "Not added yet",
        reply: parts.length
          ? `${parts.join(" · ")}${bmiNote}.`
          : "Height and weight aren’t saved yet. My Profile doesn’t have separate height/weight fields, though you can note them under Personal Health Notes or upload a report that lists them.",
        targetPage: "me",
        ...(parts.length ? {} : { focusField: "notes" }),
        actionLabel: parts.length ? "Open My Profile" : "Add in Health Notes",
      };
    }

    // 7. City / Location / Phone / Emergency contact / Care team / ABHA
    if (hasAny(tokens, ["city", "location", "live", "address", "town"]) && !hasAny(tokens, ["abha"])) {
      const city = String(profile.city || "").trim();
      return {
        matched: true,
        intent: "profile_city",
        previewLabel: "City",
        previewValue: city || "Not added yet",
        reply: city
          ? `Your saved city is **${city}**.`
          : "Your city isn’t saved. My Profile doesn’t have a separate city field yet, though you can add it under Personal Health Notes if needed.",
        targetPage: "me",
        ...(city ? {} : { focusField: "notes" }),
        actionLabel: "Open My Profile",
      };
    }
    if (hasAny(tokens, ["emergency"])) {
      const em = [profile.emergencyName, profile.emergencyRelation, profile.emergencyPhone].filter(Boolean).join(" · ");
      return {
        matched: true,
        intent: "profile_emergency",
        previewLabel: "Emergency contact",
        previewValue: em || "Not added yet",
        reply: em
          ? `Your saved emergency contact: **${em}**.`
          : "No emergency contact is saved. There isn’t a dedicated emergency contact field in My Profile yet, so you can note one under Personal Health Notes.",
        targetPage: "me",
        ...(em ? {} : { focusField: "notes" }),
        actionLabel: em ? "Open My Profile" : "Add in Health Notes",
      };
    }
    if (hasAny(tokens, ["abha"])) {
      const abha = String(profile.abhaNumber || "").trim();
      const addr = String(profile.abhaAddress || "").trim();
      return {
        matched: true,
        intent: "profile_abha",
        previewLabel: "ABHA",
        previewValue: abha || "Not saved yet",
        reply: abha
          ? `Your locally saved ABHA number is **${abha}**${addr ? ` (${addr})` : ""}.`
          : "No ABHA card number is saved on your profile yet. You can add or scan it in My Profile.",
        targetPage: "me",
        focusField: "abha",
        actionLabel: abha ? "Open My Profile" : "Add ABHA in My Profile",
      };
    }

    // 8. Saved medical conditions / surgeries
    if (hasAny(tokens, ["condition", "conditions", "diagnosis", "diagnoses", "illness", "illnesses"])) {
      const profCond = String(profile.conditions || "").trim();
      const recConds = [...new Set(personalRecords(workspace).flatMap((r) => r.diagnoses || []).filter(Boolean))];
      const combined = [...new Set([...(profCond ? [profCond] : []), ...recConds])];
      return {
        matched: true,
        intent: "conditions_list",
        previewLabel: "Conditions",
        previewValue: combined.length ? `${combined.length} noted` : "None recorded",
        reply: combined.length
          ? `Conditions noted in your profile and uploaded records: **${combined.join(", ")}**.`
          : "No saved medical conditions are listed in your profile or uploaded records yet.",
        targetPage: "details",
        actionLabel: "Open Health Details",
      };
    }

    // 9. Active / confirmed medicines ("what medicines am i taking", "my tablets", "current pills")
    if (hasAny(tokens, ["medicine", "medicines", "medication", "medications", "med", "meds", "pill", "pills", "tablet", "tablets", "prescription", "prescriptions"]) && !hasAny(tokens, ["reminder", "reminders"])) {
      const confirmedMeds = [];
      let unverifiedCount = 0;
      for (const r of personalRecords(workspace)) {
        for (const m of r.medicines || []) {
          if (r.medicinesConfirmed && m?.userVerified && !m.needsReview && m.name && m.name.toLowerCase() !== "illegible") {
            const detail = [m.strength || m.dosage, typeof formatFreq === "function" ? formatFreq(m.frequency) : m.frequency, m.timing].filter(Boolean).join(" · ");
            confirmedMeds.push(`**${m.name}**${detail ? ` (${detail})` : ""}`);
          } else if (m?.name) {
            unverifiedCount += 1;
          }
        }
      }
      const profileMeds = String(profile.meds || "").trim();
      if (!confirmedMeds.length && !profileMeds) {
        return {
          matched: true,
          intent: "active_medicines",
          previewLabel: "Medicines",
          previewValue: unverifiedCount ? `${unverifiedCount} pending review` : "None listed",
          reply: unverifiedCount
            ? `You have **${unverifiedCount}** medicine entr${unverifiedCount === 1 ? "y" : "ies"} in uploaded prescriptions still awaiting your confirmation in Records.`
            : "No confirmed medicines are saved in your profile or verified records yet.",
          targetPage: "records",
          actionLabel: "Open Records",
        };
      }
      const lines = [];
      if (confirmedMeds.length) lines.push(`Verified prescription medicines: ${confirmedMeds.slice(0, 8).join(", ")}.`);
      if (profileMeds) lines.push(`Listed in your profile: **${profileMeds}**.`);
      if (unverifiedCount) lines.push(`(${unverifiedCount} unconfirmed item${unverifiedCount === 1 ? "" : "s"} still need your review in Records.)`);
      return {
        matched: true,
        intent: "active_medicines",
        previewLabel: "Your medicines",
        previewValue: `${confirmedMeds.length || 1} listed`,
        reply: lines.join("\n\n"),
        targetPage: "records",
        actionLabel: "Open Records",
      };
    }

    // 10. Upcoming appointments / visits
    if (hasAny(tokens, ["appointment", "appointments", "visit", "visits", "checkup", "schedule"])) {
      const today = localTodayIso();
      const upcoming = (Array.isArray(workspace?.appointments) ? workspace.appointments : [])
        .filter((a) => !a.date || a.date >= today)
        .sort((a, b) => `${a.date || ""} ${a.time || ""}`.localeCompare(`${b.date || ""} ${b.time || ""}`));
      if (!upcoming.length) {
        return {
          matched: true,
          intent: "appointments_list",
          previewLabel: "Appointments",
          previewValue: "No upcoming visits",
          reply: "You have no upcoming appointments saved right now.",
          targetPage: "appointments",
          actionLabel: "Open Appointments",
        };
      }
      const next = upcoming[0];
      const nextSummary = [
        next.date ? safeDateLabel(next.date, formatDate) : "Date not set",
        next.time ? safeTimeLabel(next.time, formatTime) : "",
        next.clinician || "Appointment",
        next.facility || "",
      ].filter(Boolean).join(" · ");
      return {
        matched: true,
        intent: "appointments_list",
        previewLabel: "Next visit",
        previewValue: nextSummary,
        reply: `Your next saved appointment (${upcoming.length} upcoming): **${nextSummary}**.`,
        targetPage: "appointments",
        actionLabel: "Open Appointments",
      };
    }

    // 11. Reminders
    if (hasAny(tokens, ["reminder", "reminders", "alert", "alerts", "alarm"])) {
      const rems = Array.isArray(workspace?.reminders) ? workspace.reminders : [];
      if (!rems.length) {
        return {
          matched: true,
          intent: "reminders_list",
          previewLabel: "Reminders",
          previewValue: "None saved",
          reply: "You don’t have any medicine or care reminders saved right now.",
          actionKind: "open_reminders",
          targetPage: "reminders",
          actionLabel: "Open Reminders",
        };
      }
      const labels = rems.slice(0, 6).map((r) => {
        const rec = personalRecords(workspace).find((recItem) => recItem.id === r.recordId);
        const name = r.type === "care" ? r.message : (rec?.medicines?.[r.medicineIndex]?.name || "Medicine");
        return `**${name}** at ${r.time ? safeTimeLabel(r.time, formatTime) : "scheduled time"}`;
      });
      return {
        matched: true,
        intent: "reminders_list",
        previewLabel: "Reminders",
        previewValue: `${rems.length} active`,
        reply: `You have **${rems.length}** saved reminder${rems.length === 1 ? "" : "s"}: ${labels.join(", ")}.`,
        actionKind: "open_reminders",
        targetPage: "reminders",
        actionLabel: "Open Reminders",
      };
    }

    // 12. Uploaded records count / summary ("how many records", "my reports")
    if (hasAny(tokens, ["record", "records", "report", "reports", "document", "documents", "upload", "uploads"])) {
      const recs = personalRecords(workspace);
      if (!recs.length) {
        return {
          matched: true,
          intent: "records_summary",
          previewLabel: "Records",
          previewValue: "No records yet",
          reply: "You haven’t uploaded any personal medical records yet. Tap `+` to upload a prescription or lab report.",
          targetPage: "records",
          actionLabel: "Open Records",
        };
      }
      const latest = recs[0];
      return {
        matched: true,
        intent: "records_summary",
        previewLabel: "Medical records",
        previewValue: `${recs.length} saved`,
        reply: `You have **${recs.length}** saved personal medical record${recs.length === 1 ? "" : "s"}. Most recent: **${latest.title || latest.recordType || "Medical record"}**${latest.date ? ` (${safeDateLabel(latest.date, formatDate)})` : ""}.`,
        targetPage: "records",
        actionLabel: "Open Records",
      };
    }

    return pack?.matchBrandOrShorthand?.(raw) || pack?.matchFaq?.(raw, workspace, options) || null;
  }

  function resolveOfflineFallback(text, workspace, options = {}) {
    const raw = String(text || "").trim();
    if (!raw) return null;
    const direct = resolve(raw, workspace, { ...options, allowMultilingual: true });
    if (direct && direct.matched) return { ...direct, offlineFallback: true };

    const pack = getKnowledgePack();
    const prebuilt = pack?.resolvePrebuilt?.(raw, workspace, { allowMultilingual: true });
    if (prebuilt && prebuilt.matched) return { ...prebuilt, offlineFallback: true };

    // Local keyword search over the user's saved records/medicines/labs on this device
    const qTokens = normalizeTokens(raw).list.filter((w) => w.length >= 3);
    const recs = personalRecords(workspace);
    if (qTokens.length && recs.length) {
      let bestRec = null;
      let bestHits = 0;
      for (const rec of recs) {
        const hay = [
          rec.title,
          rec.recordType,
          rec.facility,
          rec.summary,
          ...(rec.diagnoses || []),
          ...(rec.medicines || []).map((m) => `${m?.name || ""} ${m?.strength || ""} ${m?.frequency || ""}`),
          ...(rec.labTests || []).map((t) => `${t?.test || ""} ${t?.value || ""} ${t?.unit || ""}`),
        ].join(" ").toLowerCase();
        const hits = qTokens.filter((tok) => hay.includes(tok)).length;
        if (hits > bestHits) {
          bestHits = hits;
          bestRec = rec;
        }
      }
      if (bestRec && bestHits >= 1) {
        const label = bestRec.title || bestRec.recordType || "Saved medical record";
        return {
          matched: true,
          offlineFallback: true,
          intent: "offline_record_match",
          previewLabel: "Saved on device (offline)",
          previewValue: label,
          reply: `You're offline right now, so I searched your saved records on this device.\n\n**${label}**${bestRec.date ? ` (${safeDateLabel(bestRec.date, options.formatDate)})` : ""}\n${bestRec.summary ? `\n${bestRec.summary}` : ""}\n\nOpen **Records** to read the full saved details.`,
          targetPage: "records",
          actionLabel: "Open Records",
        };
      }
    }

    const citation = pack?.PACK_SOURCE_CITATION || "Source: Mr.Doc Health Pack";
    const offlineMsg =
      "You're currently offline, and this question isn't covered in the on-device health pack or your saved records.\n\n" +
      "While offline, I can still help with **emergency 112 signs**, **Indian brand & shorthand lookups** (e.g., Dolo 650, Pan 40, OD/BD/SOS), **saved Records**, **Reminders**, and **Appointments**.\n\n" +
      "If you have urgent symptoms, please call **112** or ask a doctor directly.";
    return {
      matched: true,
      offlineFallback: true,
      intent: "offline_not_covered",
      previewLabel: "Offline mode",
      previewValue: "Saved data & safety pack only",
      reply: offlineMsg,
      safetyCard: pack?.buildSafetyCard?.("Offline safety & coverage", offlineMsg, "caution") || {
        type: "safety_notice",
        severity: "caution",
        title: "Offline safety & coverage",
        exactText: offlineMsg,
        citation,
      },
    };
  }

  return { resolve, resolveOfflineFallback };
});
