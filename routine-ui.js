(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.MrDocRoutineUI = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MISSED_GRACE_MINUTES = 120;
  const FAMILY_POLL_INTERVAL_MS = 30000;
  const SAFETY_NOTICE = "Mr.Doc is not a substitute for your doctor or pharmacist.";

  const ROUTINE_I18N = {
    en: {
      pageTitle: "Medicine Routine",
      pageDesc: "Clear daily tablet schedule, verbatim notes from your visit, and gentle dose tracking.",
      safetyNotice: "Mr.Doc is not a substitute for your doctor or pharmacist.",
      makeRoutine: "＋ Make a routine",
      addRx: "＋ Add prescription",
      makeFromRecord: "＋ Make a routine from record",
      openRecords: "Open Medical Records",
      today: "Today",
      yesterday: "Yesterday",
      tomorrow: "Tomorrow",
      prev: "‹ Previous",
      next: "Next ›",
      morning: "Morning",
      afternoon: "Afternoon",
      evening: "Evening",
      night: "Night",
      sos: "Only when needed",
      due: "Due",
      taken: "Taken",
      snoozed: "Snoozed",
      missed: "Missed",
      noDoses: "No doses",
      doneWord: "done",
      missedWord: "missed",
      doseWord: "dose",
      dosesWord: "doses",
      allDoneBadge: "✓ All done today",
      allDoneTitle: "Every medicine for today is marked taken",
      allDoneSub: "Great job sticking to your schedule.",
      nextDoseBadge: "• Next dose due",
      snoozedBadge: "⏰ Snoozed reminder",
      listen: "🔊 Listen",
      hear: "🔊 Hear",
      markTaken: "✓ Mark taken",
      takenBtn: "✓ Taken",
      snooze15: "⏰ Snooze 15m",
      snoozeBtn: "⏰ Snooze",
      markedTaken: "Marked taken",
      takenAt: "Taken at",
      noDosesLeft: "No doses left for today",
      startRoutine: "Start your medicine routine",
      noDosesLeftDesc: "Check upcoming days below or review your adherence chart.",
      startRoutineDesc: "Turn any prescription in Medical Records into a clear daily routine with spoken reminders and notes.",
      noDosesForDay: "No doses scheduled for",
      doctorSaidLabel: "Your note · Doctor said:",
      pharmacistSaidLabel: "Your note · Pharmacist said:",
      adherenceTitle: "7-day adherence",
      adherenceLegendTaken: "Taken",
      adherenceLegendMissed: "Missed",
      offlineBanner: "Offline mode · today's schedule cached on device",
      pendingSyncWord: "waiting to sync",
      reactionEmptyTitle: "No medicine routine set up yet",
      reactionEmptyBadge: "Ready when you are",
      reactionEmptyMsg: "Open any uploaded prescription in Medical Records and tap Make this a routine to track doses here.",
      reactionMissedBadge: "Stay calm",
      reactionMissedMsg: "That's completely okay — busy days happen. Focus on your next upcoming dose, and check with your doctor or pharmacist before taking a late or missed tablet.",
      reminderSay: (name, food) => `It’s time for your scheduled medicine: ${name}.${food ? ` ${food}.` : ""} Follow your prescription instructions.`,
    },
    hi: {
      pageTitle: "दवाओं का रूटीन",
      pageDesc: "दैनिक दवा समय, आपकी विज़िट के शब्दशः नोट्स और आसान डोज़ ट्रैकिंग।",
      safetyNotice: "Mr.Doc आपके डॉक्टर या फार्मासिस्ट का विकल्प नहीं है।",
      makeRoutine: "＋ नया रूटीन बनाएँ",
      addRx: "＋ पर्चा जोड़ें",
      makeFromRecord: "＋ पर्चे से रूटीन बनाएँ",
      openRecords: "मेडिकल रिकॉर्ड खोलें",
      today: "आज",
      yesterday: "कल (बीता)",
      tomorrow: "कल",
      prev: "‹ पिछला",
      next: "अगला ›",
      morning: "सुबह",
      afternoon: "दोपहर",
      evening: "शाम",
      night: "रात",
      sos: "जरूरत पड़ने पर",
      due: "बाकी",
      taken: "ली गई",
      snoozed: "टाली गई",
      missed: "छूट गई",
      noDoses: "कोई दवा नहीं",
      doneWord: "पूरी",
      missedWord: "छूटी",
      doseWord: "खुराक",
      dosesWord: "खुराकें",
      allDoneBadge: "✓ आज की सभी दवाएँ हो गईं",
      allDoneTitle: "आज की सभी दवाएँ ली जा चुकी हैं",
      allDoneSub: "समय पर दवा लेने के लिए शाबाश।",
      nextDoseBadge: "• अगली दवा का समय",
      snoozedBadge: "⏰ टाला गया रिमाइंडर",
      listen: "🔊 सुनें",
      hear: "🔊 सुनें",
      markTaken: "✓ ली गई लिखें",
      takenBtn: "✓ ले ली",
      snooze15: "⏰ 15 मिनट बाद",
      snoozeBtn: "⏰ टालें",
      markedTaken: "ली गई दर्ज",
      takenAt: "ली गई:",
      noDosesLeft: "आज के लिए कोई और दवा बाकी नहीं",
      startRoutine: "अपना दवा रूटीन शुरू करें",
      noDosesLeftDesc: "नीचे आने वाले दिन देखें या 7 दिन का चार्ट जाँचें।",
      startRoutineDesc: "मेडिकल रिकॉर्ड से किसी भी पर्चे को बोलने वाले रिमाइंडर और नोट्स के साथ रूटीन में बदलें।",
      noDosesForDay: "इस दिन कोई दवा तय नहीं है:",
      doctorSaidLabel: "आपका नोट · डॉक्टर ने कहा:",
      pharmacistSaidLabel: "आपका नोट · फार्मासिस्ट ने कहा:",
      adherenceTitle: "7 दिन का पालन",
      adherenceLegendTaken: "ली गई",
      adherenceLegendMissed: "छूटी",
      offlineBanner: "ऑफ़लाइन मोड · आज की समय-सारणी फ़ोन में सेव है",
      pendingSyncWord: "सिंक बाकी",
      reactionEmptyTitle: "अभी कोई दवा रूटीन नहीं बना है",
      reactionEmptyBadge: "तैयार",
      reactionEmptyMsg: "मेडिकल रिकॉर्ड में कोई पर्चा खोलकर 'नया रूटीन बनाएँ' दबाएँ।",
      reactionMissedBadge: "चिंता न करें",
      reactionMissedMsg: "कोई बात नहीं — कभी-कभी देरी हो जाती है। अगली खुराक पर ध्यान दें, और छूटी दवा के लिए डॉक्टर या फार्मासिस्ट से पूछें।",
      reminderSay: (name, food) => `आपकी तय दवा लेने का समय हो गया है: ${name}।${food ? ` ${food}।` : ""} पर्चे के निर्देशों का पालन करें।`,
    },
    te: {
      pageTitle: "మందుల దినచర్య",
      pageDesc: "రోజువారీ మందుల సమయం, డాక్టర్ మాటల నోట్స్ మరియు సులభ డోస్ ట్రాకింగ్.",
      safetyNotice: "Mr.Doc మీ డాక్టర్ లేదా ఫార్మసిస్ట్‌కు ప్రత్యామ్నాయం కాదు.",
      makeRoutine: "＋ దినచర్య చేయండి",
      addRx: "＋ ప్రిస్క్రిప్షన్ జోడించండి",
      makeFromRecord: "＋ రికార్డు నుండి దినచర్య",
      openRecords: "వైద్య రికార్డులు తెరవండి",
      today: "ఈ రోజు",
      yesterday: "నిన్న",
      tomorrow: "రేపు",
      prev: "‹ ముందు",
      next: "తరువాత ›",
      morning: "ఉదయం",
      afternoon: "మధ్యాహ్నం",
      evening: "సాయంత్రం",
      night: "రాత్రి",
      sos: "అవసరమైనప్పుడు",
      due: "తీసుకోవాలి",
      taken: "తీసుకున్నారు",
      snoozed: "వాయిదా",
      missed: "తప్పింది",
      noDoses: "మందులు లేవు",
      doneWord: "పూర్తి",
      missedWord: "తప్పాయి",
      doseWord: "డోస్",
      dosesWord: "డోసులు",
      allDoneBadge: "✓ ఈ రోజు అన్నీ పూర్తి",
      allDoneTitle: "ఈ రోజు మందులన్నీ తీసుకున్నారు",
      allDoneSub: "సమయానికి పాటించినందుకు అభినందనలు.",
      nextDoseBadge: "• తదుపరి మందు సమయం",
      snoozedBadge: "⏰ వాయిదా వేసిన రిమైండర్",
      listen: "🔊 వినండి",
      hear: "🔊 వినండి",
      markTaken: "✓ తీసుకున్నాను",
      takenBtn: "✓ తీసుకున్నాను",
      snooze15: "⏰ 15 ని. వాయిదా",
      snoozeBtn: "⏰ వాయిదా",
      markedTaken: "తీసుకున్నట్లు గుర్తించబడింది",
      takenAt: "తీసుకున్న సమయం:",
      noDosesLeft: "ఈ రోజుకు ఇంకా మందులు లేవు",
      startRoutine: "మీ మందుల దినచర్య ప్రారంభించండి",
      noDosesLeftDesc: "కింద రాబోయే రోజులు లేదా 7 రోజుల చార్ట్ చూడండి.",
      startRoutineDesc: "వైద్య రికార్డుల నుండి ప్రిస్క్రిప్షన్‌ను వాయిస్ రిమైండర్లు మరియు నోట్స్‌గా మార్చండి.",
      noDosesForDay: "ఈ రోజుకు మందులు లేవు:",
      doctorSaidLabel: "మీ నోట్ · డాక్టర్ చెప్పింది:",
      pharmacistSaidLabel: "మీ నోట్ · ఫార్మసిస్ట్ చెప్పింది:",
      adherenceTitle: "7 రోజుల వివరాలు",
      adherenceLegendTaken: "తీసుకున్నవి",
      adherenceLegendMissed: "తప్పినవి",
      offlineBanner: "ఆఫ్‌లైన్ మోడ్ · ఈ రోజు షెడ్యూల్ ఫోన్‌లో సేవ్ అయింది",
      pendingSyncWord: "సింక్ వేచి ఉంది",
      reactionEmptyTitle: "ఇంకా మందుల దినచర్య సెట్ చేయలేదు",
      reactionEmptyBadge: "సిద్ధంగా ఉంది",
      reactionEmptyMsg: "వైద్య రికార్డులలో ప్రిస్క్రిప్షన్ తెరిచి దినచర్యను ప్రారంభించండి.",
      reactionMissedBadge: "ఆందోళన వద్దు",
      reactionMissedMsg: "పర్వాలేదు — బిజీ రోజుల్లో ఇలా జరుగుతుంది. తదుపరి డోస్‌పై దృష్టి పెట్టండి, తప్పిన మందు గురించి డాక్టర్ లేదా ఫార్మసిస్ట్‌ను అడగండి.",
      reminderSay: (name, food) => `మీ మందు వేసుకునే సమయం అయింది: ${name}.${food ? ` ${food}.` : ""} ప్రిస్క్రిప్షన్ సూచనలను పాటించండి.`,
    },
    ta: {
      pageTitle: "மருந்து அட்டவணை",
      pageDesc: "தினசரி மாத்திரை நேரம், மருத்துவர் குறிப்புகள் மற்றும் எளிய டோஸ் கண்காணிப்பு.",
      safetyNotice: "Mr.Doc உங்கள் மருத்துவர் அல்லது மருந்தாளருக்கு மாற்றாகாது.",
      makeRoutine: "＋ அட்டவணை உருவாக்கு",
      addRx: "＋ மருந்துச் சீட்டு சேர்",
      makeFromRecord: "＋ பதிவிலிருந்து அட்டவணை",
      openRecords: "மருத்துவ பதிவுகளைத் திற",
      today: "இன்று",
      yesterday: "நேற்று",
      tomorrow: "நாளை",
      prev: "‹ முந்தைய",
      next: "அடுத்த ›",
      morning: "காலை",
      afternoon: "மதியம்",
      evening: "மாலை",
      night: "இரவு",
      sos: "தேவைப்படும்போது",
      due: "எடுக்க வேண்டும்",
      taken: "எடுத்தாச்சு",
      snoozed: "ஒத்திவைக்கப்பட்டது",
      missed: "தவறியது",
      noDoses: "மருந்து இல்லை",
      doneWord: "முடிந்தது",
      missedWord: "தவறியது",
      doseWord: "டோஸ்",
      dosesWord: "டோஸ்கள்",
      allDoneBadge: "✓ இன்று அனைத்தும் முடிந்தது",
      allDoneTitle: "இன்றைய அனைத்து மருந்துகளும் எடுக்கப்பட்டன",
      allDoneSub: "நேரத்திற்கு எடுத்ததற்கு வாழ்த்துகள்.",
      nextDoseBadge: "• அடுத்த மருந்து நேரம்",
      snoozedBadge: "⏰ ஒத்திவைக்கப்பட்ட நினைவூட்டல்",
      listen: "🔊 கேட்கவும்",
      hear: "🔊 கேள்",
      markTaken: "✓ எடுத்தேன்",
      takenBtn: "✓ எடுத்தேன்",
      snooze15: "⏰ 15 நிமி. தள்ளிப்போடு",
      snoozeBtn: "⏰ தள்ளிப்போடு",
      markedTaken: "எடுத்ததாக பதிவு",
      takenAt: "எடுத்த நேரம்:",
      noDosesLeft: "இன்று மீதி மருந்துகள் இல்லை",
      startRoutine: "உங்கள் மருந்து அட்டவணையைத் தொடங்குங்கள்",
      noDosesLeftDesc: "கீழே வரும் நாட்களையும் 7 நாள் வரைபடத்தையும் பாருங்கள்.",
      startRoutineDesc: "மருத்துவ பதிவுகளில் இருந்து குரல் நினைவூட்டல்கள் மற்றும் குறிப்புகளுடன் அட்டவணையை உருவாக்குங்கள்.",
      noDosesForDay: "இந்த நாளுக்கு மருந்து இல்லை:",
      doctorSaidLabel: "உங்கள் குறிப்பு · மருத்துவர் சொன்னது:",
      pharmacistSaidLabel: "உங்கள் குறிப்பு · மருந்தாளர் சொன்னது:",
      adherenceTitle: "7 நாள் பின்பற்றல்",
      adherenceLegendTaken: "எடுத்தது",
      adherenceLegendMissed: "தவறியது",
      offlineBanner: "ஆஃப்லைன் நிலை · இன்றைய அட்டவணை சேமிக்கப்பட்டது",
      pendingSyncWord: "ஒத்திசைக்க காத்திருக்கிறது",
      reactionEmptyTitle: "இன்னும் மருந்து அட்டவணை இல்லை",
      reactionEmptyBadge: "தயார்",
      reactionEmptyMsg: "மருத்துவ பதிவுகளில் ஒரு மருந்துச் சீட்டைத் திறந்து அட்டவணையை உருவாக்குங்கள்.",
      reactionMissedBadge: "பதற்றம் வேண்டாம்",
      reactionMissedMsg: "பரவாயில்லை — பரபரப்பான நாட்களில் இது சகஜம். அடுத்த வேளை மருந்தில் கவனம் செலுத்துங்கள்; தவறிய மருந்து பற்றி மருத்துவர் அல்லது மருந்தாளரிடம் கேளுங்கள்.",
      reminderSay: (name, food) => `உங்கள் மருந்து எடுக்கும் நேரம் வந்துவிட்டது: ${name}.${food ? ` ${food}.` : ""} மருந்துச் சீட்டு வழிமுறைகளைப் பின்பற்றவும்.`,
    },
  };

  function getRoutineStrings(lang) {
    const code = String(lang || "en").slice(0, 2).toLowerCase();
    return ROUTINE_I18N[code] || ROUTINE_I18N.en;
  }

  function buildDoseSpeechText(dose, rec, lang = "en") {
    const s = getRoutineStrings(lang);
    const name = `${dose?.medicineName || ""}${dose?.strength ? ` ${dose.strength}` : ""}`.trim();
    const parts = [
      s.reminderSay(name, dose?.foodRule || ""),
      rec?.doctorSaid ? `${s.doctorSaidLabel} ${rec.doctorSaid}.` : "",
      rec?.pharmacistSaid ? `${s.pharmacistSaidLabel} ${rec.pharmacistSaid}.` : "",
    ].filter(Boolean);
    return parts.join(" ");
  }

  const SLOT_ORDER = ["morning", "afternoon", "evening", "night", "sos"];
  const SLOT_META = {
    morning: {
      label: "Morning",
      icon: '<svg class="routine-theme-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v4"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m8 6 4-4 4 4"/><path d="M16 18a4 4 0 0 0-8 0"/></svg>',
      time: "08:00",
      displayTime: "8:00 AM",
    },
    afternoon: {
      label: "Afternoon",
      icon: '<svg class="routine-theme-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
      time: "13:30",
      displayTime: "1:30 PM",
    },
    evening: {
      label: "Evening",
      icon: '<svg class="routine-theme-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 10V2"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m16 6-4 4-4-4"/><path d="M16 18a4 4 0 0 0-8 0"/></svg>',
      time: "18:30",
      displayTime: "6:30 PM",
    },
    night: {
      label: "Night",
      icon: '<svg class="routine-theme-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
      time: "21:30",
      displayTime: "9:30 PM",
    },
    sos: {
      label: "Only when needed",
      icon: '<svg class="routine-theme-svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>',
      time: "",
      displayTime: "SOS",
    },
  };

  const FOOD_RULES = [
    "Before food",
    "After food",
    "Empty stomach",
    "Any time",
  ];

  const DURATION_CHOICES = [5, 7, 15, 30, null];

  const STATUS_META = {
    due: { label: "Due", icon: "•", cls: "is-due" },
    taken: { label: "Taken", icon: "✓", cls: "is-taken" },
    snoozed: { label: "Snoozed", icon: "⏰", cls: "is-snoozed" },
    missed: { label: "Missed", icon: "!", cls: "is-missed" },
  };

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function localDateKey(input, fallbackMs) {
    const d = input instanceof Date
      ? input
      : new Date(input || (Number.isFinite(fallbackMs) ? fallbackMs : Date.now()));
    if (Number.isNaN(d.getTime())) {
      const fb = new Date(Number.isFinite(fallbackMs) ? fallbackMs : Date.now());
      return localDateKey(fb);
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDaysToDateKey(dateKey, offsetDays) {
    const [y, m, d] = String(dateKey || "").split("-").map(Number);
    if (!y || !m || !d) return localDateKey(Date.now() + offsetDays * 86400000);
    const dt = new Date(y, m - 1, d + offsetDays, 12, 0, 0, 0);
    return localDateKey(dt);
  }

  function formatTimeShort(isoOrSlot, slotLabel) {
    const d = new Date(isoOrSlot || "");
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    }
    return SLOT_META[slotLabel]?.displayTime || "";
  }

  function formatDayHeading(dateKey, todayKey) {
    if (dateKey === todayKey) return "Today";
    if (dateKey === addDaysToDateKey(todayKey, -1)) return "Yesterday";
    if (dateKey === addDaysToDateKey(todayKey, 1)) return "Tomorrow";
    const [y, m, d] = String(dateKey || "").split("-").map(Number);
    if (!y || !m || !d) return String(dateKey || "");
    const dt = new Date(y, m - 1, d, 12, 0, 0, 0);
    return dt.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
  }

  function computeEffectiveDoseStatus(ev, nowMs = Date.now(), graceMinutes = MISSED_GRACE_MINUTES) {
    const raw = String(ev?.status || "due").toLowerCase();
    if (raw === "taken") return "taken";
    if (raw === "missed") return "missed";
    const graceMs = Math.max(5, Number(graceMinutes) || MISSED_GRACE_MINUTES) * 60 * 1000;
    const schedMs = Date.parse(ev?.scheduledAt || ev?.scheduled_at || "");
    if (raw === "snoozed") {
      const snoozeMs = Date.parse(ev?.snoozedUntil || ev?.snoozed_until || "");
      const deadline = Number.isFinite(snoozeMs)
        ? snoozeMs + graceMs
        : Number.isFinite(schedMs)
          ? schedMs + graceMs
          : NaN;
      if (Number.isFinite(deadline) && nowMs > deadline) return "missed";
      return "snoozed";
    }
    if (Number.isFinite(schedMs) && nowMs > schedMs + graceMs) return "missed";
    return "due";
  }

  function normalizeDoseEvent(ev, nowMs = Date.now(), graceMinutes = MISSED_GRACE_MINUTES) {
    if (!ev || typeof ev !== "object" || !ev.id) return null;
    const scheduledAt = String(ev.scheduledAt || ev.scheduled_at || "");
    const dateKey = localDateKey(scheduledAt, nowMs);
    const slotLabel = SLOT_META[String(ev.slotLabel || ev.slot_label || "morning").toLowerCase()]
      ? String(ev.slotLabel || ev.slot_label || "morning").toLowerCase()
      : "morning";
    const effectiveStatus = computeEffectiveDoseStatus(ev, nowMs, graceMinutes);
    return {
      id: String(ev.id),
      recordId: String(ev.recordId || ev.record_id || ""),
      reminderId: String(ev.reminderId || ev.reminder_id || ""),
      familyMemberId: String(ev.familyMemberId || ev.family_member_id || ""),
      medicineName: String(ev.medicineName || ev.medicine_name || "Medicine"),
      strength: String(ev.strength || ""),
      foodRule: String(ev.foodRule || ev.food_rule || ""),
      slotLabel,
      scheduledAt,
      dateKey,
      status: effectiveStatus,
      rawStatus: String(ev.status || "due"),
      markedAt: String(ev.markedAt || ev.marked_at || ""),
      snoozedUntil: String(ev.snoozedUntil || ev.snoozed_until || ""),
    };
  }

  function buildAdherenceSeries(doseEvents, days = 7, nowMs = Date.now(), graceMinutes = MISSED_GRACE_MINUTES) {
    const safeDays = Math.max(1, Math.min(30, Number(days) || 7));
    const todayKey = localDateKey(nowMs);
    const normalized = (Array.isArray(doseEvents) ? doseEvents : [])
      .map((ev) => normalizeDoseEvent(ev, nowMs, graceMinutes))
      .filter(Boolean);
    const buckets = new Map();
    for (let i = safeDays - 1; i >= 0; i -= 1) {
      const date = addDaysToDateKey(todayKey, -i);
      const [y, m, d] = date.split("-").map(Number);
      const dt = new Date(y, m - 1, d, 12, 0, 0, 0);
      buckets.set(date, {
        date,
        shortDay: dt.toLocaleDateString([], { weekday: "short" }),
        label: i === 0 ? "Today" : dt.toLocaleDateString([], { weekday: "short", day: "numeric" }),
        taken: 0,
        missed: 0,
        due: 0,
        snoozed: 0,
        total: 0,
      });
    }
    for (const ev of normalized) {
      const bucket = buckets.get(ev.dateKey);
      if (!bucket) continue;
      bucket[ev.status] = (bucket[ev.status] || 0) + 1;
      bucket.total += 1;
    }
    return [...buckets.values()];
  }

  function computeStreakDays(doseEvents, nowMs = Date.now(), graceMinutes = MISSED_GRACE_MINUTES) {
    const series = buildAdherenceSeries(doseEvents, 14, nowMs, graceMinutes);
    let streak = 0;
    for (let i = series.length - 1; i >= 0; i -= 1) {
      const day = series[i];
      if (i === series.length - 1 && day.total > 0 && day.missed === 0 && day.taken === 0) {
        continue;
      }
      if (day.taken > 0 && day.missed === 0 && day.due === 0 && day.snoozed === 0) {
        streak += 1;
      } else if (i === series.length - 1 && day.taken > 0 && day.missed === 0) {
        streak += 1;
      } else if (day.total === 0) {
        break;
      } else {
        break;
      }
    }
    return streak;
  }

  function mrDocReactionForDoses(doseEvents, nowMs = Date.now(), graceMinutes = MISSED_GRACE_MINUTES, lang = "en") {
    const s = getRoutineStrings(lang);
    const todayKey = localDateKey(nowMs);
    const all = (Array.isArray(doseEvents) ? doseEvents : [])
      .map((ev) => normalizeDoseEvent(ev, nowMs, graceMinutes))
      .filter(Boolean);
    const today = all.filter((ev) => ev.dateKey === todayKey);
    const streak = computeStreakDays(all, nowMs, graceMinutes);
    const taken = today.filter((e) => e.status === "taken").length;
    const missed = today.filter((e) => e.status === "missed").length;
    const pending = today.filter((e) => e.status === "due" || e.status === "snoozed").length;

    if (!all.length) {
      return {
        mood: "idle",
        image: "assets/h_gaze_embedded.png",
        badge: s.reactionEmptyBadge,
        title: s.reactionEmptyTitle,
        message: s.reactionEmptyMsg,
        streak: 0,
      };
    }
    if (today.length > 0 && pending === 0 && missed === 0 && taken === today.length) {
      return {
        mood: "happy",
        image: "assets/h_happy.png",
        badge: streak >= 2 ? `${streak}d` : s.allDoneBadge,
        title: streak >= 2 ? `${s.allDoneTitle} (${streak}d)` : s.allDoneTitle,
        message: s.allDoneSub,
        streak,
      };
    }
    if (missed > 0) {
      return {
        mood: "gentle",
        image: "assets/h_gaze_embedded.png",
        badge: s.reactionMissedBadge,
        title: `${missed} ${s.missedWord}`,
        message: s.reactionMissedMsg,
        streak,
      };
    }
    if (streak >= 2) {
      return {
        mood: "happy",
        image: "assets/h_happy.png",
        badge: `${streak}d`,
        title: s.allDoneTitle,
        message: pending > 0 ? `${taken} ${s.taken}, ${pending} ${s.due}` : s.allDoneSub,
        streak,
      };
    }
    return {
      mood: "calm",
      image: "assets/h_gaze_embedded.png",
      badge: pending > 0 ? `${pending} ${s.due}` : s.taken,
      title: s.pageTitle,
      message: pending > 0 ? `${pending} ${pending === 1 ? s.doseWord : s.dosesWord}` : s.noDosesLeft,
      streak,
    };
  }

  function renderRoutineDashboardHtml({
    doseEvents = [],
    records = [],
    profileName = "",
    selectedDate = "",
    nowMs = Date.now(),
    graceMinutes = MISSED_GRACE_MINUTES,
    canCreateFromRecord = false,
    lang = "en",
    isOffline = false,
    pendingSyncCount = 0,
  } = {}) {
    const s = getRoutineStrings(lang);
    const todayKey = localDateKey(nowMs);
    const activeDate = /^\d{4}-\d{2}-\d{2}$/.test(selectedDate || "") ? selectedDate : todayKey;
    const normalized = (Array.isArray(doseEvents) ? doseEvents : [])
      .map((ev) => normalizeDoseEvent(ev, nowMs, graceMinutes))
      .filter(Boolean)
      .sort((a, b) => (a.scheduledAt || "").localeCompare(b.scheduledAt || ""));
    const recordMap = new Map((Array.isArray(records) ? records : []).filter(Boolean).map((r) => [r.id, r]));

    const dayHeadingLocalized = (dk) => {
      if (dk === todayKey) return s.today;
      if (dk === addDaysToDateKey(todayKey, -1)) return s.yesterday;
      if (dk === addDaysToDateKey(todayKey, 1)) return s.tomorrow;
      return formatDayHeading(dk, todayKey);
    };

    const todayDoses = normalized.filter((e) => e.dateKey === todayKey);
    const dayDoses = normalized.filter((e) => e.dateKey === activeDate);
    const nextDue = todayDoses.find((e) => e.status === "due" || e.status === "snoozed");
    const todayAllDone = todayDoses.length > 0 && todayDoses.every((e) => e.status === "taken");
    const reaction = mrDocReactionForDoses(normalized, nowMs, graceMinutes, lang);
    const series = buildAdherenceSeries(normalized, 7, nowMs, graceMinutes);
    const maxDayTotal = Math.max(1, ...series.map((d) => d.taken + d.missed));
    const weekTaken = series.reduce((sum, d) => sum + d.taken, 0);
    const weekMissed = series.reduce((sum, d) => sum + d.missed, 0);

    const slotTilesHtml = ["morning", "afternoon", "evening", "night"].map((slotKey) => {
      const meta = SLOT_META[slotKey];
      const slotLabel = s[slotKey] || meta.label;
      const items = dayDoses.filter((d) => d.slotLabel === slotKey);
      const done = items.length > 0 && items.every((d) => d.status === "taken");
      const hasMissed = items.some((d) => d.status === "missed");
      const tileState = !items.length ? "is-empty" : done ? "is-done" : hasMissed ? "is-missed" : "is-due";
      const stateText = !items.length
        ? s.noDoses
        : done
          ? `✓ ${items.length} ${s.doneWord}`
          : hasMissed
            ? `! ${items.filter((d) => d.status === "missed").length} ${s.missedWord}`
            : `${items.length} ${items.length === 1 ? s.doseWord : s.dosesWord}`;
      return `<div class="routine-slot-tile ${tileState}">
        <span class="routine-slot-icon" aria-hidden="true">${meta.icon}</span>
        <strong class="routine-slot-label">${esc(slotLabel)}</strong>
        <span class="routine-slot-status">${esc(stateText)}</span>
      </div>`;
    }).join("");

    const heroHtml = todayAllDone
      ? `<section class="routine-hero is-done" aria-label="${esc(s.allDoneTitle)}">
          <div class="routine-hero-badge">${esc(s.allDoneBadge)}</div>
          <h2>${esc(s.allDoneTitle)}</h2>
          <p>${esc(reaction.streak >= 2 ? `${s.allDoneSub} (${reaction.streak}d)` : s.allDoneSub)}</p>
        </section>`
      : nextDue
        ? `<section class="routine-hero is-due" aria-label="${esc(s.nextDoseBadge)}">
            <div class="routine-hero-top">
              <div>
                <span class="routine-hero-badge">${esc(nextDue.status === "snoozed" ? s.snoozedBadge : s.nextDoseBadge)}</span>
                <h2>${esc(nextDue.medicineName)}${nextDue.strength ? ` <span>${esc(nextDue.strength)}</span>` : ""}</h2>
                <p class="routine-hero-meta">${esc([s[nextDue.slotLabel] || SLOT_META[nextDue.slotLabel]?.label, formatTimeShort(nextDue.scheduledAt, nextDue.slotLabel), nextDue.foodRule].filter(Boolean).join(" · "))}</p>
              </div>
              <button type="button" class="btn-sm btn-sec routine-listen-btn" data-dose-listen="${esc(nextDue.id)}" aria-label="${esc(s.listen)}">${esc(s.listen)}</button>
            </div>
            <div class="routine-hero-actions">
              <button type="button" class="btn-sm btn-pri routine-take-btn" data-dose-action="taken" data-dose-id="${esc(nextDue.id)}">${esc(s.markTaken)}</button>
              <button type="button" class="btn-sm btn-sec routine-snooze-btn" data-dose-action="snooze" data-dose-id="${esc(nextDue.id)}">${esc(s.snooze15)}</button>
            </div>
          </section>`
        : `<section class="routine-hero is-empty" aria-label="${esc(s.pageTitle)}">
            <h2>${esc(normalized.length ? s.noDosesLeft : s.startRoutine)}</h2>
            <p>${esc(normalized.length ? s.noDosesLeftDesc : s.startRoutineDesc)}</p>
            <button type="button" class="btn-sm btn-pri" id="routine-start-from-records">${esc(canCreateFromRecord ? s.makeFromRecord : s.openRecords)}</button>
          </section>`;

    const doseRowsHtml = dayDoses.length
      ? dayDoses.map((dose) => {
          const st = STATUS_META[dose.status] || STATUS_META.due;
          const stLabel = s[dose.status] || st.label;
          const slot = SLOT_META[dose.slotLabel] || SLOT_META.morning;
          const slotLabel = s[dose.slotLabel] || slot.label;
          const rec = recordMap.get(dose.recordId);
          const notesBlock = (rec?.doctorSaid || rec?.pharmacistSaid)
            ? `<div class="routine-verbatim-notes">
                ${rec.doctorSaid ? `<p><b>${esc(s.doctorSaidLabel)}</b> “${esc(rec.doctorSaid)}”</p>` : ""}
                ${rec.pharmacistSaid ? `<p><b>${esc(s.pharmacistSaidLabel)}</b> “${esc(rec.pharmacistSaid)}”</p>` : ""}
              </div>`
            : "";
          return `<article class="routine-dose-card ${st.cls}" data-dose-card="${esc(dose.id)}">
            <div class="routine-dose-main">
              <div class="routine-dose-head">
                <span class="routine-slot-chip"><span aria-hidden="true">${slot.icon}</span> ${esc(slotLabel)} · ${esc(formatTimeShort(dose.scheduledAt, dose.slotLabel))}</span>
                <span class="routine-status-pill ${st.cls}" role="status"><span aria-hidden="true">${st.icon}</span> ${esc(stLabel)}</span>
              </div>
              <h3>${esc(dose.medicineName)}${dose.strength ? ` <span>${esc(dose.strength)}</span>` : ""}</h3>
              ${dose.foodRule ? `<p class="routine-dose-food">${esc(dose.foodRule)}</p>` : ""}
              ${notesBlock}
            </div>
            <div class="routine-dose-actions">
              <button type="button" class="btn-sm btn-sec" data-dose-listen="${esc(dose.id)}" aria-label="${esc(s.hear)} ${esc(dose.medicineName)}">${esc(s.hear)}</button>
              ${dose.status !== "taken"
                ? `<button type="button" class="btn-sm btn-pri" data-dose-action="taken" data-dose-id="${esc(dose.id)}">${esc(s.takenBtn)}</button>
                   <button type="button" class="btn-sm btn-sec" data-dose-action="snooze" data-dose-id="${esc(dose.id)}">${esc(s.snoozeBtn)}</button>`
                : `<span class="routine-marked-at">${dose.markedAt ? `${esc(s.takenAt)} ${esc(formatTimeShort(dose.markedAt, dose.slotLabel))}` : esc(s.markedTaken)}</span>`}
            </div>
          </article>`;
        }).join("")
      : `<div class="routine-day-empty"><p>${esc(s.noDosesForDay)} ${esc(dayHeadingLocalized(activeDate))}.</p></div>`;

    const graphHtml = `<section class="routine-adherence-card" aria-labelledby="routine-adherence-title">
      <div class="routine-adherence-head">
        <div>
          <h2 id="routine-adherence-title">${esc(s.adherenceTitle)}</h2>
          <p>${weekTaken} ${esc(s.adherenceLegendTaken)} · ${weekMissed} ${esc(s.adherenceLegendMissed)}</p>
        </div>
        <div class="routine-legend" aria-hidden="true">
          <span><i class="dot-taken"></i> ${esc(s.adherenceLegendTaken)}</span>
          <span><i class="dot-missed"></i> ${esc(s.adherenceLegendMissed)}</span>
        </div>
      </div>
      <div class="routine-bars" role="img" aria-label="${esc(s.adherenceTitle)}: ${weekTaken} ${esc(s.adherenceLegendTaken)}, ${weekMissed} ${esc(s.adherenceLegendMissed)}">
        ${series.map((day) => {
          const takenH = Math.round((day.taken / maxDayTotal) * 100);
          const missedH = Math.round((day.missed / maxDayTotal) * 100);
          return `<div class="routine-bar-col">
            <div class="routine-bar-tracks">
              <span class="routine-bar-taken" data-bar-pct="${day.taken ? Math.max(10, takenH) : 0}" title="${esc(day.label)}: ${day.taken}"></span>
              <span class="routine-bar-missed" data-bar-pct="${day.missed ? Math.max(10, missedH) : 0}" title="${esc(day.label)}: ${day.missed}"></span>
            </div>
            <span class="routine-bar-counts">${day.taken}/${day.taken + day.missed}</span>
            <span class="routine-bar-day">${esc(day.shortDay)}</span>
          </div>`;
        }).join("")}
      </div>
    </section>`;

    return `
      <header class="routine-page-head">
        <div>
          <h1 class="page-title">${profileName ? `${esc(profileName)} · ${esc(s.pageTitle)}` : esc(s.pageTitle)}</h1>
          <p class="page-desc">${esc(s.pageDesc)}</p>
        </div>
        <div class="routine-head-actions">
          <button type="button" class="btn-sm btn-pri" id="routine-new-btn">${esc(canCreateFromRecord ? s.makeRoutine : s.addRx)}</button>
        </div>
      </header>

      ${(isOffline || pendingSyncCount > 0) ? `<p class="routine-offline-banner" role="status">${esc(s.offlineBanner)}${pendingSyncCount > 0 ? ` · ${pendingSyncCount} ${esc(s.pendingSyncWord)}` : ""}</p>` : ""}

      <section class="routine-reaction-card mood-${esc(reaction.mood)}" aria-label="${esc(s.pageTitle)}">
        <div class="routine-reaction-copy">
          <span class="routine-reaction-badge">${esc(reaction.badge)}</span>
          <h2>${esc(reaction.title)}</h2>
          <p>${esc(reaction.message)}</p>
        </div>
      </section>

      ${heroHtml}

      <section class="routine-slots-grid" aria-label="${esc(s.pageTitle)}">${slotTilesHtml}</section>

      <section class="routine-schedule-section" aria-label="${esc(s.pageTitle)}">
        <div class="routine-day-nav">
          <button type="button" class="btn-sm btn-sec" id="routine-prev-day" data-routine-date="${esc(addDaysToDateKey(activeDate, -1))}" aria-label="${esc(s.prev)}">${esc(s.prev)}</button>
          <button type="button" class="btn-sm btn-sec routine-today-pill ${activeDate === todayKey ? "is-active" : ""}" id="routine-today-day" data-routine-date="${esc(todayKey)}">${esc(dayHeadingLocalized(activeDate))}</button>
          <button type="button" class="btn-sm btn-sec" id="routine-next-day" data-routine-date="${esc(addDaysToDateKey(activeDate, 1))}" aria-label="${esc(s.next)}">${esc(s.next)}</button>
        </div>
        <div class="routine-dose-list">${doseRowsHtml}</div>
      </section>

      ${graphHtml}
    `;
  }

  function normalizeWizardStep(step) {
    const n = Number(step);
    return Number.isInteger(n) && n >= 1 && n <= 5 ? n : 1;
  }

  function medicineNeedsReview(med, isLowConfidenceFn) {
    if (!med || typeof med !== "object") return true;
    const lowFn = typeof isLowConfidenceFn === "function"
      ? isLowConfidenceFn
      : (m) => Number.isFinite(m?.ocrConfidence) && m.ocrConfidence < 65;
    if (med.needsReview || !med.userVerified || lowFn(med)) return true;
    const name = String(med.name || "").trim().toLowerCase();
    return !name || name === "illegible";
  }

  function step1HasBlockedMedicines(record, isLowConfidenceFn) {
    const meds = Array.isArray(record?.medicines) ? record.medicines : [];
    if (!meds.length) return true;
    return meds.some((med) => medicineNeedsReview(med, isLowConfidenceFn));
  }

  function defaultSlotsFromFrequency(freqText) {
    const s = String(freqText || "").toLowerCase();
    const out = [];
    if (/\bmorning\b|\b1-0|\b1-1|\bod\b|\bbd\b|\btid\b|\btwice\b|\bthree\b/.test(s)) out.push("morning");
    if (/\bafternoon\b|-1-|\btid\b|\bthree\b/.test(s)) out.push("afternoon");
    if (/\bevening\b/.test(s)) out.push("evening");
    if (/\bnight\b|\bbedtime\b|-1$|\bbd\b|\btwice\b|\bthree\b|\bhs\b/.test(s)) out.push("night");
    if (/\bsos\b|when needed|as needed/.test(s)) out.push("sos");
    return out.length ? [...new Set(out)] : ["morning"];
  }

  function buildRoutinePayload(wizardState) {
    const meds = Array.isArray(wizardState?.planMeds) ? wizardState.planMeds : [];
    const confirmedMeds = meds.filter((m) => m.included !== false && m.confirmed === true && m.userVerified === true && !m.needsReview);
    return {
      recordId: String(wizardState?.recordId || ""),
      billFileId: String(wizardState?.billFileId || ""),
      doctorSaid: String(wizardState?.doctorSaid || "").trim(),
      pharmacistSaid: String(wizardState?.pharmacistSaid || "").trim(),
      tzOffsetMinutes: -new Date().getTimezoneOffset(),
      medicines: confirmedMeds.map((m) => ({
        medicineIndex: Number.isInteger(m.medicineIndex) ? m.medicineIndex : 0,
        name: String(m.name || "").trim(),
        strength: String(m.strength || "").trim(),
        foodRule: String(m.foodRule || "After food"),
        slots: Array.isArray(m.slots) && m.slots.length ? m.slots : ["morning"],
        durationDays: Number.isInteger(m.durationDays) ? m.durationDays : null,
        confirmed: true,
        userVerified: true,
        needsReview: false,
      })),
    };
  }

  function stripBlocksReminder(stripCheck) {
    if (!stripCheck || typeof stripCheck !== "object") return false;
    return stripCheck.userConfirmed !== true;
  }

  function canConfirmMedicineWithStrip(med, stripCheck) {
    if (stripBlocksReminder(stripCheck)) {
      const v = String(stripCheck?.verdict || "").toUpperCase();
      return {
        allowed: false,
        reason: v === "MATCH"
          ? "Confirm the checked strip below before creating a reminder."
          : "Ask your pharmacist and explicitly confirm this strip check before creating a reminder.",
      };
    }
    return { allowed: true, reason: "" };
  }

  function renderStripCheckCardHtml(stripCheck, medIdx) {
    if (!stripCheck || typeof stripCheck !== "object") return "";
    const verdict = ["MATCH", "MISMATCH", "UNREADABLE"].includes(String(stripCheck.verdict || "").toUpperCase())
      ? String(stripCheck.verdict).toUpperCase()
      : "UNREADABLE";
    const vMeta = ({
      MATCH: { icon: "✓", label: "MATCH", cls: "is-match" },
      MISMATCH: { icon: "!", label: "MISMATCH", cls: "is-mismatch" },
      UNREADABLE: { icon: "?", label: "UNREADABLE", cls: "is-unreadable" },
    })[verdict];
    const strip = stripCheck.strip || {};
    const confPct = Number.isFinite(strip.confidence) ? `${Math.round(Number(strip.confidence) * 100)}%` : "—";
    const warnings = Array.isArray(stripCheck.warnings) ? stripCheck.warnings : [];
    const confirmed = stripCheck.userConfirmed === true;
    const parts = [
      strip.name ? `<b>Read from strip:</b> ${esc(strip.name)}` : "<b>Read from strip:</b> Unreadable",
      strip.strength ? esc(strip.strength) : "",
      strip.form ? esc(strip.form) : "",
      strip.expiry ? `Exp: ${esc(strip.expiry)}` : "",
      `Confidence: ${esc(confPct)}`,
    ].filter(Boolean);
    return `<div class="strip-check-result ${vMeta.cls}" data-strip-verdict="${esc(verdict)}">
      <div class="strip-check-head">
        <span class="strip-verdict-pill ${vMeta.cls}"><span aria-hidden="true">${vMeta.icon}</span> ${vMeta.label}</span>
        ${stripCheck.matchedMedicine ? `<small>Compared with: ${esc(stripCheck.matchedMedicine)}</small>` : ""}
      </div>
      <p class="strip-check-facts">${parts.join(" · ")}</p>
      ${warnings.length ? `<div class="strip-warning-box" role="alert">${warnings.map((w) => `<p>${esc(w)}</p>`).join("")}</div>` : ""}
      ${verdict !== "MATCH" ? `<p class="strip-pharmacist-note"><strong>Ask your pharmacist</strong> before taking this tablet or creating a reminder.</p>` : ""}
      <label class="strip-confirm-check">
        <input type="checkbox" data-strip-confirm-idx="${esc(medIdx)}" ${confirmed ? "checked" : ""}>
        <span>${verdict === "MATCH" ? "I checked this strip and confirm it matches my medicine" : "I asked my pharmacist / double-checked this strip and confirm adding a reminder"}</span>
      </label>
    </div>`;
  }

  function renderBillComparisonCardHtml(billResult) {
    if (!billResult || typeof billResult !== "object") return "";
    const notBought = Array.isArray(billResult.prescribedNotBought) ? billResult.prescribedNotBought : [];
    const substituted = Array.isArray(billResult.substituted) ? billResult.substituted : [];
    const matched = Array.isArray(billResult.matched) ? billResult.matched : [];
    const warnings = Array.isArray(billResult.warnings) ? billResult.warnings : [];
    return `<section class="bill-compare-card" aria-label="Pharmacy bill comparison warnings">
      <div class="bill-compare-head">
        <b>Pharmacy bill comparison</b>
        <span class="bill-warnings-only-badge">Warnings only · prescription unchanged</span>
      </div>
      ${warnings.length ? `<ul class="bill-warnings-list">${warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : `<p class="bill-all-clear">✓ All prescribed medicines appear matched on this pharmacy bill.</p>`}
      ${notBought.length ? `<div class="bill-group is-missing"><b>Prescribed but not bought (${notBought.length})</b><ul>${notBought.map((item) => `<li>${esc(item.name)}${item.strength ? ` (${esc(item.strength)})` : ""} — <small>${esc(item.reason || "")}</small></li>`).join("")}</ul></div>` : ""}
      ${substituted.length ? `<div class="bill-group is-sub"><b>Possible substitutions / different strength (${substituted.length})</b><ul>${substituted.map((item) => `<li><b>${esc(item.billName)}</b>${item.billStrength ? ` (${esc(item.billStrength)})` : ""} instead of <b>${esc(item.prescribedName)}</b> — <small>${esc(item.reason || "")}</small></li>`).join("")}</ul></div>` : ""}
      ${matched.length ? `<p class="bill-matched-line">✓ Matched on bill: ${matched.map((m) => esc(m.billName)).join(", ")}</p>` : ""}
    </section>`;
  }

  function buildAppointmentRoutinePrep(records, doseEvents, nowMs = Date.now(), graceMinutes = MISSED_GRACE_MINUTES) {
    const clinical = (Array.isArray(records) ? records : [])
      .filter((r) => r && typeof r === "object" && !r.isDemo)
      .sort((a, b) => {
        const aHasMed = Array.isArray(a.medicines) && a.medicines.length ? 1 : 0;
        const bHasMed = Array.isArray(b.medicines) && b.medicines.length ? 1 : 0;
        if (aHasMed !== bHasMed) return bHasMed - aHasMed;
        return String(b.date || "").localeCompare(String(a.date || ""));
      });
    const latest = clinical[0] || null;
    const series = buildAdherenceSeries(doseEvents, 7, nowMs, graceMinutes);
    const taken = series.reduce((s, d) => s + d.taken, 0);
    const missed = series.reduce((s, d) => s + d.missed, 0);
    const due = series.reduce((s, d) => s + d.due + d.snoozed, 0);
    const completedTotal = taken + missed;
    const ratePercent = completedTotal > 0 ? Math.round((taken / completedTotal) * 100) : null;
    return {
      hasRecord: Boolean(latest),
      recordTitle: String(latest?.title || latest?.recordType || "Recent prescription"),
      recordDate: String(latest?.date || ""),
      medicines: (Array.isArray(latest?.medicines) ? latest.medicines : []).map((m) => ({
        name: String(m?.name || ""),
        strength: String(m?.strength || m?.dosage || ""),
        schedule: [m?.frequency, m?.timing, m?.duration].filter(Boolean).join(" · "),
      })).filter((m) => m.name && m.name.toLowerCase() !== "illegible"),
      doctorSaid: String(latest?.doctorSaid || "").trim(),
      pharmacistSaid: String(latest?.pharmacistSaid || "").trim(),
      adherence7d: {
        taken,
        missed,
        due,
        total: taken + missed + due,
        ratePercent,
        summaryText: completedTotal > 0
          ? `${taken} taken, ${missed} missed over the last 7 days (${ratePercent}% on time).`
          : (due > 0 ? `${due} scheduled dose${due === 1 ? "" : "s"} coming up in the next 7 days.` : "No scheduled doses tracked in the last 7 days yet."),
      },
    };
  }

  function renderAppointmentRoutinePrepHtml(prep) {
    if (!prep || typeof prep !== "object") return "";
    const medsList = prep.medicines?.length
      ? `<ul>${prep.medicines.map((m) => `<li><b>${esc(m.name)}</b>${m.strength ? ` (${esc(m.strength)})` : ""}${m.schedule ? ` — ${esc(m.schedule)}` : ""}</li>`).join("")}</ul>`
      : `<p class="visit-prep-muted">No medicines listed on your latest record yet.</p>`;
    const notesList = (prep.doctorSaid || prep.pharmacistSaid)
      ? `<div class="visit-prep-notes">
          ${prep.doctorSaid ? `<p><b>Your note · Doctor said:</b> “${esc(prep.doctorSaid)}”</p>` : ""}
          ${prep.pharmacistSaid ? `<p><b>Your note · Pharmacist said:</b> “${esc(prep.pharmacistSaid)}”</p>` : ""}
        </div>`
      : `<p class="visit-prep-muted">No saved doctor or pharmacist notes yet.</p>`;
    return `<section class="visit-prep-card" aria-label="Last prescription, notes, and 7-day adherence">
      <h3>Last prescription &amp; visit prep</h3>
      ${prep.hasRecord ? `<p class="visit-prep-rx-head"><b>${esc(prep.recordTitle)}</b>${prep.recordDate ? ` · ${esc(prep.recordDate)}` : ""}</p>${medsList}` : `<p class="visit-prep-muted">No prescription uploaded yet.</p>`}
      <h4>Your saved notes</h4>
      ${notesList}
      <h4>7-day medicine adherence</h4>
      <p class="visit-prep-adherence"><b>${esc(prep.adherence7d?.summaryText || "")}</b></p>
    </section>`;
  }

  function renderMissedDoseAlertsHtml(alerts) {
    const list = Array.isArray(alerts) ? alerts : [];
    if (!list.length) return "";
    return `<section class="family-missed-alert-banner" role="status" aria-live="polite">
      <div class="family-missed-alert-title">Gentle check-in · Missed doses</div>
      <ul>${list.slice(0, 4).map((a) => `<li><b>${esc(a.displayName || "Family member")}</b> missed <b>${esc(a.medicineName || "medicine")}</b>${a.scheduledAt ? ` (${esc(formatTimeShort(a.scheduledAt))})` : ""}. Check in calmly if needed.</li>`).join("")}</ul>
    </section>`;
  }

  function renderFamilyCirclePanelHtml({ overview = null, latestInvite = null, signedIn = false, inviteBusy = false, inviteError = "" } = {}) {
    const group = overview?.group || null;
    const members = Array.isArray(overview?.members) ? overview.members : [];
    const sharedDoses = Array.isArray(overview?.sharedDoses) ? overview.sharedDoses : [];
    const alerts = Array.isArray(overview?.alerts) ? overview.alerts : [];
    const code = latestInvite?.inviteCode ? String(latestInvite.inviteCode) : "";
    return `<section class="family-section family-circle-card" id="family-circle-section" aria-labelledby="family-circle-title">
      <div class="family-circle-head">
        <div>
          <h2 id="family-circle-title">Family circle · QR &amp; dose sharing</h2>
          <p class="family-circle-privacy">Members see <strong>only</strong> medicine name, scheduled time, and Taken/Missed status — never your records, photos, chats, or notes.</p>
        </div>
        ${group ? `<span class="family-circle-badge">${esc(group.name || "My Family")}</span>` : ""}
      </div>
      ${renderMissedDoseAlertsHtml(alerts)}
      <div class="family-connect-grid">
        <div class="family-connect-card">
          <h3>Invite by QR or code</h3>
          ${!signedIn
            ? `<p class="family-connect-note">Sign in with your account to generate your live 24-hour QR and 8-character invite code so family members can connect across phones.</p>
               <div class="family-circle-actions">
                 <button type="button" class="btn-sm btn-pri" id="btn-family-signin-prompt">Sign in to get QR &amp; code</button>
               </div>`
            : code
              ? `<div class="family-invite-qr-row">
                  <div class="family-qr-wrap">
                    <canvas id="family-invite-qr" width="168" height="168" role="img" aria-label="Family invite QR code"></canvas>
                  </div>
                  <div class="family-invite-meta">
                    <span class="family-invite-label">Single-use 8-character code · expires in 24 hours</span>
                    <strong class="family-invite-code" id="family-invite-code-val">${esc(code)}</strong>
                    <div class="family-circle-actions">
                      <button type="button" class="btn-sm btn-pri" id="btn-copy-family-invite">Copy code</button>
                      <button type="button" class="btn-sm btn-sec" id="btn-create-family-invite">Refresh QR &amp; code</button>
                    </div>
                  </div>
                </div>`
              : `<div class="family-invite-pending">
                  <p class="family-connect-note">${inviteBusy ? "Generating your 24-hour QR &amp; invite code…" : "Generate a single-use 24-hour QR &amp; 8-character code to invite a family member."}</p>
                  ${inviteError ? `<span class="field-inline-error" role="alert">${esc(inviteError)}</span>` : ""}
                  <div class="family-circle-actions">
                    <button type="button" class="btn-sm btn-pri" id="btn-create-family-invite" ${inviteBusy ? "disabled" : ""}>${inviteBusy ? "Generating…" : "Generate QR & code"}</button>
                  </div>
                </div>`
          }
        </div>
        <div class="family-connect-card">
          <h3>Join a family circle</h3>
          <form class="family-join-form" id="family-join-form" novalidate>
            <label for="family-join-code">8-character invite code
              <input type="text" id="family-join-code" maxlength="12" placeholder="e.g. A7K9M2PQ" autocomplete="off">
              <span class="field-inline-error" id="family-join-code-error" role="alert" hidden></span>
            </label>
            <label for="family-join-name">Your name in circle
              <input type="text" id="family-join-name" maxlength="60" placeholder="e.g. Dad or Ananya">
            </label>
            <span class="field-inline-error" id="family-join-form-error" role="alert" hidden></span>
            <button type="submit" class="btn-sm btn-sec" id="btn-join-family-submit">Join with code</button>
          </form>
        </div>
      </div>
      ${signedIn ? `
        <div class="family-circle-columns">
          <div>
            <h3>Members (${members.length})</h3>
            ${members.length ? `<ul class="family-circle-list">${members.map((m) => `<li><span><b>${esc(m.displayName || "Member")}</b> · ${esc(m.role)}</span>${group?.isOwner && !m.isSelf ? `<button type="button" class="btn-sm btn-danger-ghost" data-family-revoke="${esc(m.userId)}">Revoke access</button>` : ""}</li>`).join("")}</ul>` : `<p class="family-empty">No members yet. Share the QR or code above to connect a family member.</p>`}
          </div>
          <div>
            <h3>Shared dose status (${sharedDoses.length})</h3>
            ${sharedDoses.length ? `<ul class="family-circle-list">${sharedDoses.slice(0, 12).map((d) => {
              const st = STATUS_META[d.status] || STATUS_META.due;
              return `<li><span><b>${esc(d.displayName)}</b> · ${esc(d.medicineName)} (${esc(formatTimeShort(d.scheduledAt, d.slotLabel))})</span><span class="routine-status-pill ${st.cls}">${st.icon} ${esc(st.label)}</span></li>`;
            }).join("")}</ul>` : `<p class="family-empty">No shared scheduled doses yet.</p>`}
          </div>
        </div>
      ` : ""}
    </section>`;
  }

  // Offline IndexedDB support: caches today's schedule and queues ONLY { id, status, timestamp }
  // (no medicine text) with idempotent earliest-taken conflict resolution.
  function mergeTakenTimestamp(existingIso, incomingIso) {
    const a = Date.parse(existingIso || "");
    const b = Date.parse(incomingIso || "");
    if (!Number.isFinite(a) && !Number.isFinite(b)) return new Date().toISOString();
    if (!Number.isFinite(a)) return new Date(b).toISOString();
    if (!Number.isFinite(b)) return new Date(a).toISOString();
    return a <= b ? new Date(a).toISOString() : new Date(b).toISOString();
  }

  function buildOfflineMarkRecord(eventId, timestampIso) {
    const id = String(eventId || "").trim();
    if (!id) throw new Error("eventId is required");
    const ts = Number.isFinite(Date.parse(timestampIso || ""))
      ? new Date(Date.parse(timestampIso)).toISOString()
      : new Date().toISOString();
    // Strictly ONLY event id, status, and timestamp — NO medicine text or PHI
    return { id, status: "taken", timestamp: ts };
  }

  function createOfflineStore(idbFactory) {
    const DB_NAME = "mrdoc-routine-offline";
    const DB_VERSION = 1;
    const factory = idbFactory || (typeof globalThis !== "undefined" ? globalThis.indexedDB : null);

    function openDb() {
      if (!factory || typeof factory.open !== "function") {
        return Promise.resolve(null);
      }
      return new Promise((resolve, reject) => {
        const req = factory.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("schedule")) {
            db.createObjectStore("schedule", { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains("pendingMarks")) {
            db.createObjectStore("pendingMarks", { keyPath: "id" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("IndexedDB unavailable"));
      });
    }

    async function cacheTodaySchedule(events, nowMs = Date.now()) {
      const db = await openDb().catch(() => null);
      if (!db) return 0;
      const todayKey = localDateKey(nowMs);
      const todayItems = (Array.isArray(events) ? events : [])
        .map((ev) => normalizeDoseEvent(ev, nowMs))
        .filter((ev) => ev && ev.dateKey === todayKey);
      return new Promise((resolve) => {
        const tx = db.transaction("schedule", "readwrite");
        const store = tx.objectStore("schedule");
        store.clear();
        for (const item of todayItems) {
          store.put(item);
        }
        tx.oncomplete = () => resolve(todayItems.length);
        tx.onerror = () => resolve(0);
      });
    }

    async function readTodaySchedule() {
      const db = await openDb().catch(() => null);
      if (!db) return [];
      return new Promise((resolve) => {
        const tx = db.transaction("schedule", "readonly");
        const req = tx.objectStore("schedule").getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      });
    }

    async function queueTakenMark(eventId, timestampIso) {
      const rec = buildOfflineMarkRecord(eventId, timestampIso);
      const db = await openDb().catch(() => null);
      if (!db) return rec;
      return new Promise((resolve) => {
        const tx = db.transaction("pendingMarks", "readwrite");
        const store = tx.objectStore("pendingMarks");
        const getReq = store.get(rec.id);
        getReq.onsuccess = () => {
          const existing = getReq.result;
          const mergedTs = existing ? mergeTakenTimestamp(existing.timestamp, rec.timestamp) : rec.timestamp;
          const next = { id: rec.id, status: "taken", timestamp: mergedTs };
          store.put(next);
          tx.oncomplete = () => resolve(next);
        };
        getReq.onerror = () => {
          store.put(rec);
          tx.oncomplete = () => resolve(rec);
        };
        tx.onerror = () => resolve(rec);
      });
    }

    async function listPendingTakenMarks() {
      const db = await openDb().catch(() => null);
      if (!db) return [];
      return new Promise((resolve) => {
        const tx = db.transaction("pendingMarks", "readonly");
        const req = tx.objectStore("pendingMarks").getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      });
    }

    async function removePendingMark(eventId) {
      const db = await openDb().catch(() => null);
      if (!db) return;
      return new Promise((resolve) => {
        const tx = db.transaction("pendingMarks", "readwrite");
        tx.objectStore("pendingMarks").delete(String(eventId));
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }

    async function flushPendingTakenMarks(postFn) {
      if (typeof postFn !== "function") return { synced: 0, remaining: 0 };
      const pending = await listPendingTakenMarks();
      let synced = 0;
      for (const item of pending) {
        try {
          await postFn(item);
          await removePendingMark(item.id);
          synced += 1;
        } catch (_) {
          // Stop on first network failure and retry when back online.
          break;
        }
      }
      const left = await listPendingTakenMarks();
      return { synced, remaining: left.length };
    }

    return {
      cacheTodaySchedule,
      readTodaySchedule,
      queueTakenMark,
      listPendingTakenMarks,
      removePendingMark,
      flushPendingTakenMarks,
    };
  }

  return {
    MISSED_GRACE_MINUTES,
    FAMILY_POLL_INTERVAL_MS,
    SAFETY_NOTICE,
    ROUTINE_I18N,
    SLOT_ORDER,
    SLOT_META,
    FOOD_RULES,
    DURATION_CHOICES,
    STATUS_META,
    esc,
    getRoutineStrings,
    buildDoseSpeechText,
    localDateKey,
    addDaysToDateKey,
    computeEffectiveDoseStatus,
    normalizeDoseEvent,
    buildAdherenceSeries,
    computeStreakDays,
    mrDocReactionForDoses,
    renderRoutineDashboardHtml,
    normalizeWizardStep,
    medicineNeedsReview,
    step1HasBlockedMedicines,
    defaultSlotsFromFrequency,
    buildRoutinePayload,
    stripBlocksReminder,
    canConfirmMedicineWithStrip,
    renderStripCheckCardHtml,
    renderBillComparisonCardHtml,
    buildAppointmentRoutinePrep,
    renderAppointmentRoutinePrepHtml,
    renderMissedDoseAlertsHtml,
    renderFamilyCirclePanelHtml,
    mergeTakenTimestamp,
    buildOfflineMarkRecord,
    createOfflineStore,
  };
});
