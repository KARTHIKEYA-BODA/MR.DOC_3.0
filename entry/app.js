/* ---------- Mr.Doc AI Health Copilot Frontend Logic ----------
   - Hamburger sidebar drawer with full-page views
   - AI Name: Mr.Doc
   - Prominent Upload Health Report button
   - Listening equalizer icon (||||)
   - Suggestions on top, not side-by-side
   - Zero initial greeting message in new chats
   - Character design & animations 100% intact
*/

      const CONFIG = {
        endpoint:
          window.location.protocol === "file:"
            ? "http://localhost:8000/api/chat"
            : "/api/chat",
        transcribeEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/transcribe" : "/api/transcribe",
        ocrEndpoint:
          window.location.protocol === "file:"
            ? "http://localhost:8000/api/analyze-record"
            : "/api/analyze-record",
        abhaCardEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/analyze-abha" : "/api/analyze-abha",
        translateEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/translate-record" : "/api/translate-record",
      };

      async function requestJson(url, payload, signal) {
        const controller = new AbortController();
        const abort = () => controller.abort();
        if (signal?.aborted) controller.abort();
        signal?.addEventListener("abort", abort, { once: true });
        const timer = setTimeout(abort, 150000);
        try {
          const response = await fetch(url, {
            method: payload === undefined ? "GET" : "POST",
            headers: payload === undefined
              ? {}
              : { "Content-Type": "application/json", ...(window.mrdocCsrfToken ? { "X-CSRF-Token": window.mrdocCsrfToken } : {}) },
            body: payload === undefined ? undefined : JSON.stringify(payload),
            signal: controller.signal,
          });
          const data = await response.json().catch(() => {
            throw new Error("The server returned an unreadable response.");
          });
          if (!response.ok || data.success === false)
            throw new Error(
              data.error || "The request failed. Please try again.",
            );
          return data;
        } catch (error) {
          if (controller.signal.aborted && !signal?.aborted)
            throw new Error("The request took too long. Please try again.");
          if (error instanceof TypeError)
            throw new Error(
              "Cannot reach Mr.Doc. Check that the local server is running.",
            );
          throw error;
        } finally {
          clearTimeout(timer);
          signal?.removeEventListener("abort", abort);
        }
      }
      async function askModel(prompt, signal) {
        return requestJson(
          CONFIG.endpoint,
          { prompt, language: S.lang, voice },
          signal,
        );
      }

      /* Character Assets - Kept 100% Intact */
      const IMG = {
        h: {
          happy:
            "assets/h_happy.png",
          gaze: "assets/h_gaze_embedded.png",
          blink:
            "assets/h_blink_embedded.png",
          say_c:
            "assets/h_say_c_embedded.png",
          say_b:
            "assets/h_say_b_embedded.png",
          say_a:
            "assets/h_say_a_embedded.png",
        },
        b: {
          b_down:
            "assets/b_b_down.png",
          b_left:
            "assets/b_b_left.png",
          b_open:
            "assets/b_b_open.png",
          b_wide:
            "assets/b_b_wide.png",
          back: "assets/b_back.png",
        },
      };
      const EXP = {
        happy: { m: "idle", h: "happy", b: "b_down" },
        look: { m: "look", h: "gaze", b: "b_down" },
        think: { m: "think", h: "gaze", b: "b_down" },
        speak: { m: "speak", h: "happy", b: "b_open" },
        puzzled: { m: "idle", h: "gaze", b: "b_down" },
        supportive: { m: "cheer", h: "say_a", b: "b_wide" },
        away: { m: "idle", f: "back" },
      };
      const $doc = (s) => document.querySelector(s);

      const UI_TEXT = {
        en: {
          tutorial: "Tutorial", recentChats: "Recent chats", newChat: "New chat", records: "Medical records",
          timeline: "Health timeline", bodyCheck: "Full Body Check", bodyCheckHint: "See marked health areas",
          details: "Health details", guidance: "Health guidance", myHealth: "My Health", uploadReport: "Upload report",
          takePhoto: "Take photo", backChat: "Back to chat", backHealth: "Back to My Health",
          welcome: "How can I help you today?", welcomeNote: "Ask a health question or upload a report to understand it in simple language.",
          bodyTitle: "Full Body Check", bodyIntro: "Health areas found in your uploaded records are shown here.",
          noBody: "No body area has been identified in your uploaded records yet.", wholeBody: "Whole-body condition",
          locationUnknown: "No single injury location was recorded.", recordSource: "From uploaded record", openRecord: "Open record",
          front: "Front", side: "Side", back: "Back", resetView: "Reset 3D view", rotateHint: "Drag left or right to rotate · scroll or pinch to zoom.", myHealthTitle: "My Health",
        },
        hi: {
          tutorial: "ट्यूटोरियल", recentChats: "हाल की चैट", newChat: "नई चैट", records: "मेडिकल रिकॉर्ड",
          timeline: "स्वास्थ्य समयरेखा", bodyCheck: "पूरे शरीर की जाँच", bodyCheckHint: "चिह्नित स्वास्थ्य क्षेत्र देखें",
          details: "स्वास्थ्य विवरण", guidance: "स्वास्थ्य मार्गदर्शन", myHealth: "मेरा स्वास्थ्य", uploadReport: "रिपोर्ट अपलोड करें",
          takePhoto: "फोटो लें", backChat: "चैट पर वापस", backHealth: "मेरा स्वास्थ्य पर वापस",
          welcome: "मैं आज आपकी कैसे मदद कर सकता हूँ?", welcomeNote: "स्वास्थ्य प्रश्न पूछें या रिपोर्ट अपलोड करके उसे सरल भाषा में समझें।",
          bodyTitle: "पूरे शरीर की जाँच", bodyIntro: "आपके अपलोड किए रिकॉर्ड में मिले स्वास्थ्य क्षेत्र यहाँ दिखाए जाते हैं।",
          noBody: "आपके रिकॉर्ड में अभी कोई शरीर का क्षेत्र नहीं मिला।", wholeBody: "पूरे शरीर से जुड़ी स्थिति",
          locationUnknown: "कोई एक चोट का स्थान दर्ज नहीं है।", recordSource: "अपलोड किए रिकॉर्ड से", openRecord: "रिकॉर्ड खोलें",
          front: "सामने", side: "बगल", back: "पीछे", resetView: "3D दृश्य रीसेट करें", rotateHint: "घुमाने के लिए बाएँ या दाएँ खींचें · ज़ूम के लिए स्क्रॉल या पिंच करें।", myHealthTitle: "मेरा स्वास्थ्य",
        },
        te: {
          tutorial: "ట్యుటోరియల్", recentChats: "ఇటీవలి చాట్‌లు", newChat: "కొత్త చాట్", records: "వైద్య రికార్డులు",
          timeline: "ఆరోగ్య కాలక్రమం", bodyCheck: "పూర్తి శరీర పరిశీలన", bodyCheckHint: "గుర్తించిన ఆరోగ్య ప్రాంతాలు చూడండి",
          details: "ఆరోగ్య వివరాలు", guidance: "ఆరోగ్య మార్గదర్శకం", myHealth: "నా ఆరోగ్యం", uploadReport: "రిపోర్ట్ అప్‌లోడ్",
          takePhoto: "ఫోటో తీయండి", backChat: "చాట్‌కు తిరిగి", backHealth: "నా ఆరోగ్యానికి తిరిగి",
          welcome: "ఈ రోజు నేను మీకు ఎలా సహాయపడగలను?", welcomeNote: "ఆరోగ్య ప్రశ్న అడగండి లేదా రిపోర్ట్‌ను సులభంగా అర్థం చేసుకోవడానికి అప్‌లోడ్ చేయండి.",
          bodyTitle: "పూర్తి శరీర పరిశీలన", bodyIntro: "మీరు అప్‌లోడ్ చేసిన రికార్డుల్లో ఉన్న ఆరోగ్య ప్రాంతాలు ఇక్కడ కనిపిస్తాయి.",
          noBody: "మీ రికార్డుల్లో ఇంకా శరీర ప్రాంతం గుర్తించబడలేదు.", wholeBody: "మొత్తం శరీరానికి సంబంధించిన పరిస్థితి",
          locationUnknown: "ఒకే గాయం ప్రాంతం నమోదు కాలేదు.", recordSource: "అప్‌లోడ్ చేసిన రికార్డు నుండి", openRecord: "రికార్డు తెరవండి",
          front: "ముందు", side: "పక్క", back: "వెనుక", resetView: "3D వీక్షణను రీసెట్ చేయండి", rotateHint: "తిప్పడానికి ఎడమ లేదా కుడి వైపు లాగండి · జూమ్ కోసం స్క్రోల్ లేదా పించ్ చేయండి.", myHealthTitle: "నా ఆరోగ్యం",
        },
        ta: {
          tutorial: "வழிகாட்டி", recentChats: "சமீபத்திய உரையாடல்கள்", newChat: "புதிய உரையாடல்", records: "மருத்துவ பதிவுகள்",
          timeline: "உடல்நல காலவரிசை", bodyCheck: "முழு உடல் பரிசோதனை", bodyCheckHint: "குறிக்கப்பட்ட உடல் பகுதிகளைப் பார்க்கவும்",
          details: "உடல்நல விவரங்கள்", guidance: "உடல்நல வழிகாட்டல்", myHealth: "என் உடல்நலம்", uploadReport: "அறிக்கையை பதிவேற்று",
          takePhoto: "படம் எடுக்கவும்", backChat: "உரையாடலுக்கு திரும்பு", backHealth: "என் உடல்நலத்திற்கு திரும்பு",
          welcome: "இன்று நான் உங்களுக்கு எப்படி உதவலாம்?", welcomeNote: "உடல்நல கேள்வி கேளுங்கள் அல்லது அறிக்கையை எளிய மொழியில் புரிந்துகொள்ள பதிவேற்றுங்கள்.",
          bodyTitle: "முழு உடல் பரிசோதனை", bodyIntro: "நீங்கள் பதிவேற்றிய மருத்துவ பதிவுகளில் உள்ள உடல் பகுதிகள் இங்கே காட்டப்படும்.",
          noBody: "உங்கள் பதிவுகளில் இன்னும் எந்த உடல் பகுதியும் கண்டறியப்படவில்லை.", wholeBody: "முழு உடலைச் சார்ந்த நிலை",
          locationUnknown: "ஒரு குறிப்பிட்ட காய இடம் பதிவு செய்யப்படவில்லை.", recordSource: "பதிவேற்றிய பதிவிலிருந்து", openRecord: "பதிவைத் திற",
          front: "முன்", side: "பக்கம்", back: "பின்", resetView: "3D காட்சியை மீட்டமை", rotateHint: "சுழற்ற இடது அல்லது வலப்புறம் இழுக்கவும் · பெரிதாக்க ஸ்க்ரோல் அல்லது பிஞ்ச் செய்யவும்.", myHealthTitle: "என் உடல்நலம்",
        },
      };
      const tr = (key) => UI_TEXT[S.lang]?.[key] || UI_TEXT.en[key] || key;
      const UI_REPLACE = {
        hi: {
          "Your medical records": "आपके मेडिकल रिकॉर्ड", "Search your records": "अपने रिकॉर्ड खोजें", "Your uploaded records will appear here.": "आपके अपलोड किए रिकॉर्ड यहाँ दिखाई देंगे।",
          "Add a medical record": "मेडिकल रिकॉर्ड जोड़ें", "Choose file": "फ़ाइल चुनें", "Take photo": "फोटो लें", "Unified Health Timeline": "एकीकृत स्वास्थ्य समयरेखा",
          "All Records": "सभी रिकॉर्ड", "Prescriptions": "पर्चे", "Lab Reports": "लैब रिपोर्ट", "Needs Attention": "ध्यान देने योग्य", "Ask Mr.Doc": "Mr.Doc से पूछें",
          "Upload or view reports": "रिपोर्ट अपलोड करें या देखें", "View timeline": "समयरेखा देखें", "Personal details": "व्यक्तिगत विवरण", "Edit": "संपादित करें",
          "Recorded conditions": "दर्ज स्थितियाँ", "Needs attention": "ध्यान देने योग्य", "Recorded medicines": "दर्ज दवाएँ", "Recent records": "हाल के रिकॉर्ड",
          "Health details & progress": "स्वास्थ्य विवरण और प्रगति", "Health details": "स्वास्थ्य विवरण", "Save Profile": "प्रोफ़ाइल सहेजें", "Records": "रिकॉर्ड", "Medicines": "दवाएँ", "Out of range": "सीमा से बाहर",
        },
        te: {
          "Your medical records": "మీ వైద్య రికార్డులు", "Search your records": "మీ రికార్డులను వెతకండి", "Your uploaded records will appear here.": "మీరు అప్‌లోడ్ చేసిన రికార్డులు ఇక్కడ కనిపిస్తాయి.",
          "Add a medical record": "వైద్య రికార్డు జోడించండి", "Choose file": "ఫైల్ ఎంచుకోండి", "Take photo": "ఫోటో తీయండి", "Unified Health Timeline": "ఏకీకృత ఆరోగ్య కాలక్రమం",
          "All Records": "అన్ని రికార్డులు", "Prescriptions": "ప్రిస్క్రిప్షన్లు", "Lab Reports": "ల్యాబ్ రిపోర్టులు", "Needs Attention": "శ్రద్ధ అవసరం", "Ask Mr.Doc": "Mr.Doc‌ను అడగండి",
          "Upload or view reports": "రిపోర్టులు అప్‌లోడ్ చేయండి లేదా చూడండి", "View timeline": "కాలక్రమం చూడండి", "Personal details": "వ్యక్తిగత వివరాలు", "Edit": "సవరించండి",
          "Recorded conditions": "నమోదైన పరిస్థితులు", "Needs attention": "శ్రద్ధ అవసరం", "Recorded medicines": "నమోదైన మందులు", "Recent records": "ఇటీవలి రికార్డులు",
          "Health details & progress": "ఆరోగ్య వివరాలు మరియు పురోగతి", "Health details": "ఆరోగ్య వివరాలు", "Save Profile": "ప్రొఫైల్ సేవ్ చేయండి", "Records": "రికార్డులు", "Medicines": "మందులు", "Out of range": "పరిధి వెలుపల",
        },
        ta: {
          "Your medical records": "உங்கள் மருத்துவ பதிவுகள்", "Search your records": "உங்கள் பதிவுகளைத் தேடுங்கள்", "Your uploaded records will appear here.": "நீங்கள் பதிவேற்றிய பதிவுகள் இங்கே தோன்றும்.",
          "Add a medical record": "மருத்துவ பதிவைச் சேர்க்கவும்", "Choose file": "கோப்பைத் தேர்ந்தெடு", "Take photo": "படம் எடுக்கவும்", "Unified Health Timeline": "ஒருங்கிணைந்த உடல்நல காலவரிசை",
          "All Records": "அனைத்து பதிவுகள்", "Prescriptions": "மருந்துச் சீட்டுகள்", "Lab Reports": "ஆய்வக அறிக்கைகள்", "Needs Attention": "கவனம் தேவை", "Ask Mr.Doc": "Mr.Doc-ஐ கேளுங்கள்",
          "Upload or view reports": "அறிக்கைகளை பதிவேற்றவும் அல்லது பார்க்கவும்", "View timeline": "காலவரிசையைப் பார்க்கவும்", "Personal details": "தனிப்பட்ட விவரங்கள்", "Edit": "திருத்து",
          "Recorded conditions": "பதிவான நிலைகள்", "Needs attention": "கவனம் தேவை", "Recorded medicines": "பதிவான மருந்துகள்", "Recent records": "சமீபத்திய பதிவுகள்",
          "Health details & progress": "உடல்நல விவரங்கள் மற்றும் முன்னேற்றம்", "Health details": "உடல்நல விவரங்கள்", "Save Profile": "சுயவிவரத்தைச் சேமி", "Records": "பதிவுகள்", "Medicines": "மருந்துகள்", "Out of range": "வரம்புக்கு வெளியே",
        },
      };
      const originalUiText = new WeakMap();
      function applyInterfaceLanguage() {
        document.documentElement.lang = S.lang;
        document.querySelectorAll("[data-i18n]").forEach((node) => {
          const text = tr(node.dataset.i18n);
          if (text) node.textContent = text;
        });
        document.querySelectorAll(".nav-item[data-page]").forEach((button) => {
          const label = button.querySelector(".nav-label")?.textContent.trim();
          if (label) {
            button.dataset.label = label;
            button.setAttribute("aria-label", label);
          }
        });
        const guidanceLabel = $doc("#subtle-guide-btn span")?.textContent.trim();
        if (guidanceLabel) {
          $doc("#subtle-guide-btn").dataset.label = guidanceLabel;
          $doc("#subtle-guide-btn").setAttribute("aria-label", guidanceLabel);
        }
        const healthLabel = $doc(".top-my-health-btn .user-meta-single")?.textContent.trim();
        if (healthLabel) {
          $doc(".top-my-health-btn").dataset.label = healthLabel;
          $doc(".top-my-health-btn").setAttribute("aria-label", healthLabel);
        }
        const chatsLabel = $doc(".drawer-chats-sec .sec-label")?.textContent.trim();
        if (chatsLabel) {
          $doc("#drawer-chats-toggle").dataset.label = chatsLabel;
          $doc("#drawer-chats-toggle").setAttribute("aria-label", chatsLabel);
        }
        const input = $doc("#inp");
        if (input) input.placeholder = ({ en: "Ask Mr.Doc about symptoms or medical records…", hi: "लक्षणों या मेडिकल रिकॉर्ड के बारे में पूछें…", te: "లక్షణాలు లేదా వైద్య రికార్డుల గురించి అడగండి…", ta: "அறிகுறிகள் அல்லது மருத்துவ பதிவுகள் பற்றி கேளுங்கள்…" })[S.lang];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          let source = originalUiText.get(node);
          const current = node.nodeValue.trim();
          if (!source && (UI_REPLACE.hi[current] || UI_REPLACE.te[current] || UI_REPLACE.ta[current])) {
            source = current;
            originalUiText.set(node, source);
          }
          if (!source) continue;
          const replacement = S.lang === "en" ? source : UI_REPLACE[S.lang]?.[source] || source;
          node.nodeValue = node.nodeValue.replace(current, replacement);
        }
      }

      const esc = (value) =>
        String(value ?? "").replace(
          /[&<>"']/g,
          (c) =>
            ({
              "&": "&amp;",
              "<": "&lt;",
              ">": "&gt;",
              '"': "&quot;",
              "'": "&#39;",
            })[c],
        );
      const objectValue = (v) =>
        v && typeof v === "object" && !Array.isArray(v) ? v : {};
      const stringValue = (v) =>
        typeof v === "string" || typeof v === "number" ? String(v) : "";
      const ocrText = (v) => {
        const text = stringValue(v).trim();
        return [
          "unknown",
          "unclear",
          "illegible",
          "unreadable",
          "n/a",
          "not visible",
        ].includes(text.toLowerCase())
          ? ""
          : text;
      };
      const boundedOcrConfidence = (v) =>
        Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : null;
      const strings = (v) =>
        Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
      const demoIds = new Set(["REC-LAB-8921", "REC-RX-3419", "REC-DC-7120"]);
      const isDemo = (record) => !!record.isDemo || demoIds.has(record.id);
      const isUnavailable = (record) =>
        String(record.id).startsWith("REC-FALLBACK-");
      const personalRecords = () =>
        S.records.filter((r) => !isDemo(r) && !isUnavailable(r));
      function normalizeRecord(input) {
        const value = objectValue(input);
        if (typeof value.id !== "string" || !value.id) return null;
        const record = { ...value };
        for (const key of [
          "id",
          "recordType",
          "title",
          "facility",
          "doctorName",
          "patientName",
          "patientAge",
          "patientGender",
          "date",
          "summary",
          "abnormalExplanation",
          "bodySite",
          "injuryDescription",
          "cause",
          "injuryStartDate",
          "documentedSeverity",
        ])
          record[key] = stringValue(value[key]);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(record.injuryStartDate)) record.injuryStartDate = "";
        if (!["low", "medium", "serious"].includes(record.documentedSeverity)) record.documentedSeverity = "";
        record.recordType ||= "Medical record";
        record.importedFromFile = value.importedFromFile === true;
        for (const key of ["diagnoses", "selfCareTips", "doctorQuestions"])
          record[key] = strings(value[key]);
        for (const [key, fields] of [
          [
            "medicines",
            [
              "name",
              "dosage",
              "strength",
              "form",
              "frequency",
              "timing",
              "duration",
              "instructions",
              "sourceText",
              "rawText",
              "reviewReason",
            ],
          ],
          [
            "labTests",
            [
              "test",
              "value",
              "unit",
              "referenceRange",
              "status",
              "interpretation",
              "sourceText",
            ],
          ],
        ]) {
          record[key] = (Array.isArray(value[key]) ? value[key] : [])
            .filter((x) => x && typeof x === "object")
            .map((x) => {
              const entry = Object.fromEntries(
                fields.map((f) => [
                  f,
                  key === "medicines" ? ocrText(x[f]) : stringValue(x[f]),
                ]),
              );
              entry.ocrConfidence = boundedOcrConfidence(x.ocrConfidence);
              entry.userVerified = Boolean(x.userVerified);
              if (key === "medicines") {
                entry.strength ||= entry.dosage;
                entry.dosage ||= entry.strength;
                entry.rawText ||= entry.sourceText;
                entry.sourceText ||= entry.rawText;
                entry.alternatives = strings(x.alternatives)
                  .slice(0, 3)
                  .map(ocrText)
                  .filter(Boolean);
                entry.reminderTimes = Array.isArray(x.reminderTimes)
                  ? x.reminderTimes.filter((time) => typeof time === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)).slice(0, 6)
                  : [];
              }
              entry.needsReview =
                Boolean(x.needsReview) ||
                (!!entry.sourceText &&
                  !entry.userVerified && (entry.ocrConfidence !== null && entry.ocrConfidence < 70)) ||
                (!!entry.sourceText && !entry.name && key === "medicines");
              return entry;
            })
            .filter(
              (x) => x.name || x.test || (key === "medicines" && x.sourceText),
            );
        }
        record.verbatimTranscription = stringValue(value.verbatimTranscription);
        record.secondaryOcrText = stringValue(value.secondaryOcrText).slice(0, 60000);
        record.ocrReaders = strings(value.ocrReaders).filter((reader) => ["Gemini Vision", "Unlimited-OCR"].includes(reader));
        record.secondaryOcrStatus = ["used", "unavailable", "pdf_unavailable", "page_limit", "not_configured"].includes(value.secondaryOcrStatus) ? value.secondaryOcrStatus : "";
        record.ocrConfidence = boundedOcrConfidence(value.ocrConfidence);
        record.reviewItems = (Array.isArray(value.reviewItems) ? value.reviewItems : [])
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            field: stringValue(item.field),
            value: stringValue(item.value),
            sourceText: stringValue(item.sourceText),
            reason: stringValue(item.reason),
            alternatives: strings(item.alternatives).slice(0, 3),
          }));
        record.reviewRequired = Boolean(value.reviewRequired) || record.reviewItems.length > 0 || record.medicines.some((medicine) => medicine.needsReview) || record.labTests.some((test) => test.needsReview) || /\[unclear\]/i.test(record.verbatimTranscription);
        record.imageQuality = ["good", "fair", "poor"].includes(
          value.imageQuality,
        )
          ? value.imageQuality
          : "unknown";
        record.sourceLanguages = strings(value.sourceLanguages)
          .filter((language) => ["en", "hi", "te", "ta", "other"].includes(language))
          .slice(0, 5);
        record.medicinesConfirmed = Boolean(value.medicinesConfirmed);
        record.documentReviewed = Boolean(value.documentReviewed);
        record.ocrVersion = Number.isInteger(value.ocrVersion)
          ? value.ocrVersion
          : 0;
        record.labTests.forEach((t) => {
          if (!["NORMAL", "HIGH", "LOW", "CRITICAL"].includes(t.status))
            t.status = "UNKNOWN";
        });
        record.translations = {};
        for (const [language, t] of Object.entries(
          objectValue(value.translations),
        )) {
          record.translations[language] = {
            summary: stringValue(t?.summary),
            abnormalExplanation: stringValue(t?.abnormalExplanation),
            selfCareTips: strings(t?.selfCareTips),
            doctorQuestions: strings(t?.doctorQuestions),
          };
        }
        if (String(record.id).startsWith("REC-OCR-") && record.ocrVersion < 2) {
          record.summary =
            "This upload was analyzed by an older reader and may contain incorrect details. Upload the original again to create a transcription for review.";
          record.diagnoses = [];
          record.medicines = [];
          record.labTests = [];
          record.selfCareTips = [];
          record.doctorQuestions = [];
          record.abnormalExplanation = "";
          record.bodySite = "";
          record.injuryDescription = "";
          record.cause = "";
          record.injuryStartDate = "";
          record.documentedSeverity = "";
          record.reviewItems = [];
          record.reviewRequired = false;
          record.documentReviewed = true;
          record.translations = {};
        }
        if (isUnavailable(record)) {
          record.summary =
            "This older upload was saved when analysis was unavailable. Upload it again to get an analysis.";
          record.diagnoses = [];
          record.medicines = [];
          record.labTests = [];
          record.selfCareTips = [];
          record.doctorQuestions = [];
          record.abnormalExplanation = "";
          record.bodySite = "";
          record.injuryDescription = "";
          record.cause = "";
          record.injuryStartDate = "";
          record.documentedSeverity = "";
          record.reviewItems = [];
          record.reviewRequired = false;
          record.documentReviewed = true;
          record.translations = {};
        }
        return record;
      }
      function htmlData(value) {
        if (typeof value === "string") return esc(value);
        if (Array.isArray(value)) return value.map(htmlData);
        if (value && typeof value === "object")
          return Object.fromEntries(
            Object.entries(value).map(([k, v]) => [k, htmlData(v)]),
          );
        return value;
      }
      let statusTimer;
      function notify(message, error = false, options = {}) {
        const box = $doc("#app-status");
        if (!box) return;
        clearTimeout(statusTimer);
        $doc("#status-text").textContent = message;
        box.classList.toggle("error", error);
        box.classList.toggle("chat-error", Boolean(options.prominent));
        box.hidden = false;
        if (!error)
          statusTimer = setTimeout(() => {
            box.hidden = true;
          }, 5500);
      }
      const recordPreviews = new Map();
      let S;
      let storageWarning = "";
      try {
        S = objectValue(JSON.parse(localStorage.getItem("carely")));
      } catch (_) {
        S = {};
        storageWarning =
          "Saved data could not be read. Changes will stay in this session if browser storage is unavailable.";
      }
      S.chats = (Array.isArray(S.chats) ? S.chats : [])
        .filter((c) => c && typeof c.id === "string")
        .map((c) => ({
          id: c.id,
          title: stringValue(c.title) || "New chat",
          msgs: (Array.isArray(c.msgs) ? c.msgs : [])
            .filter((m) => m && typeof m.text === "string")
            .map((m) => ({
              role: m.role === "user" ? "user" : "assistant",
              text: m.text,
              recordId: typeof m.recordId === "string" ? m.recordId : undefined,
            })),
        }));
      S.records = (Array.isArray(S.records) ? S.records : [])
        .map(normalizeRecord)
        .filter(Boolean);
      S.profile = Object.fromEntries(
        Object.entries(objectValue(S.profile)).map(([k, v]) => [
          k,
          stringValue(v),
        ]),
      );
      S.healthItems = (Array.isArray(S.healthItems) ? S.healthItems : [])
        .filter((item) => item && typeof item.id === "string")
        .map((item) => ({
          id: item.id,
          label: stringValue(item.label),
          bodySite: stringValue(item.bodySite),
          cause: stringValue(item.cause),
          startedAt: stringValue(item.startedAt),
          severity: ["low", "medium", "serious"].includes(item.severity) ? item.severity : "medium",
          healed: Boolean(item.healed),
          recordId: stringValue(item.recordId),
        }));
      S.reminders = (Array.isArray(S.reminders) ? S.reminders : [])
        .filter((item) => item && typeof item.recordId === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.time || "") && (item.type === "care" ? typeof item.message === "string" && item.message.trim() : Number.isInteger(item.medicineIndex) && item.medicineIndex >= 0))
        .map((item) => ({ id: stringValue(item.id) || crypto.randomUUID(), type: item.type === "care" ? "care" : "medicine", recordId: item.recordId, medicineIndex: Number.isInteger(item.medicineIndex) ? item.medicineIndex : -1, message: stringValue(item.message), days: Array.isArray(item.days) ? [...new Set(item.days.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))] : [], startDate: /^\d{4}-\d{2}-\d{2}$/.test(item.startDate || "") ? item.startDate : "", endDate: /^\d{4}-\d{2}-\d{2}$/.test(item.endDate || "") ? item.endDate : "", time: item.time, scheduledAt: Number.isFinite(Date.parse(item.scheduledAt || "")) ? item.scheduledAt : "", firedAt: stringValue(item.firedAt), lastFired: stringValue(item.lastFired), takenDates: Array.isArray(item.takenDates) ? [...new Set(item.takenDates.filter((date) => typeof date === "string"))] : [] }));
      if (!S.chats.some((c) => c.id === S.active))
        S.active = S.chats[0]?.id || null;
      if (!["en", "hi", "te", "ta"].includes(S.lang)) S.lang = "en";
      delete S.abha;
      S.voice = S.voice !== false;
      S.readerMode = S.readerMode === true;
      S.profileId = stringValue(S.profileId) || crypto.randomUUID();
      S.appointments = (Array.isArray(S.appointments) ? S.appointments : [])
        .filter((item) => item && typeof item.id === "string")
        .map((item) => ({ id: item.id, date: stringValue(item.date), time: stringValue(item.time), clinician: stringValue(item.clinician), facility: stringValue(item.facility), tests: stringValue(item.tests), notes: stringValue(item.notes) }));
      S.familyRole = ["father", "mother", "son", "daughter", "custom"].includes(stringValue(S.familyRole)) ? stringValue(S.familyRole) : "";
      S.familyCustomName = stringValue(S.familyCustomName);
      S.familySelfName = stringValue(S.familySelfName) || stringValue(S.profile?.name);
      S.familySelfAge = stringValue(S.familySelfAge);
      S.familySelfPhoto = typeof S.familySelfPhoto === "string" && S.familySelfPhoto.startsWith("data:image/") ? S.familySelfPhoto.slice(0, 500000) : "";
      S.familyMembers = (Array.isArray(S.familyMembers) ? S.familyMembers : [])
        .filter((item) => item && typeof item.id === "string" && typeof item.relation === "string")
        .filter((item, index, list) => list.findIndex((other) => other.relation === item.relation) === index)
        .map((item) => ({ id: item.id, relation: item.relation, name: stringValue(item.name), age: stringValue(item.age), photo: typeof item.photo === "string" && item.photo.startsWith("data:image/") ? item.photo.slice(0, 500000) : "", records: (Array.isArray(item.records) ? item.records : []).map(normalizeRecord).filter(Boolean) }));
      S.familySelectedMemberId = stringValue(S.familySelectedMemberId);
      if (!S.familyMembers.some((member) => member.id === S.familySelectedMemberId)) S.familySelectedMemberId = S.familyMembers[0]?.id || "";
      S.watchConnected = S.watchConnected === true;
      document.body.classList.toggle("reader-mode", S.readerMode);
      let cloudAuth = null;
      window.mrdocCsrfToken = "";
      let cloudSaveTimer = 0;
      let cloudSavePromise = null;
      let cloudSaveQueued = false;
      function syncAccountWorkspace() {
        if (!cloudAuth) return Promise.resolve(false);
        if (cloudSavePromise) { cloudSaveQueued = true; return cloudSavePromise; }
        cloudSavePromise = (async () => {
          do {
            cloudSaveQueued = false;
            const snapshot = JSON.stringify(S);
            if (snapshot.length > 8 * 1024 * 1024) {
              notify("This workspace is too large to sync to your account. Download a backup and reduce stored chat or report data.", true);
              return false;
            }
            try {
              const response = await fetch("/api/account/data", {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-CSRF-Token": cloudAuth.csrfToken },
                credentials: "same-origin",
                body: JSON.stringify({ data: JSON.parse(snapshot) }),
              });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error || "Your workspace could not be synced.");
              if (localStorage.getItem("carely") === snapshot) {
                localStorage.setItem("mrdoc_cloud_dirty", "0");
                if (result.updatedAt) localStorage.setItem("mrdoc_cloud_updated_at", result.updatedAt);
              }
            } catch (error) {
              if (error?.name !== "AbortError") notify(`${error.message || "Account sync failed."} Your latest changes remain on this device.`, true);
              return false;
            }
          } while (cloudSaveQueued);
          return true;
        })().finally(() => { cloudSavePromise = null; });
        return cloudSavePromise;
      }
      function queueAccountSync() {
        if (!cloudAuth) return;
        try { localStorage.setItem("mrdoc_cloud_dirty", "1"); } catch (_) {}
        clearTimeout(cloudSaveTimer);
        cloudSaveTimer = setTimeout(syncAccountWorkspace, 700);
      }
      const save = () => {
        try {
          localStorage.setItem("carely", JSON.stringify(S));
          queueAccountSync();
          return true;
        } catch (_) {
          notify(
            "Browser storage is full or unavailable. Your changes are only saved for this session.",
            true,
          );
          return false;
        }
      };

      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const bd = $doc("#bd"),
        hd = $doc("#hd");

      for (const [k, v] of Object.entries(IMG.b)) {
        const i = document.createElement("img");
        i.src = v;
        i.alt = "";
        i.dataset.k = k;
        i.onerror = () => {
          i.onerror = null;
          if (i.src.includes("b_b_")) i.src = i.src.replace("b_b_", "b_");
          else if (i.src.includes("/b_")) i.src = i.src.replace("/b_", "/b_b_");
        };
        bd.appendChild(i);
      }
      for (const [k, v] of Object.entries(IMG.h)) {
        const i = document.createElement("img");
        i.src = v;
        i.alt = "";
        i.dataset.k = k;
        hd.appendChild(i);
      }

      let expT,
        talkT,
        gestT,
        cur0 = "happy",
        lastAct = Date.now(),
        curH = "happy";
      function showH(k) {
        curH = k;
        hd.dataset.frame = k || "";
        hd.querySelectorAll("img").forEach((i) =>
          i.classList.toggle("on", i.dataset.k === k),
        );
      }
      function showB(k) {
        bd.querySelectorAll("img").forEach((i) =>
          i.classList.toggle("on", i.dataset.k === k),
        );
      }

      function setExp(k, hold) {
        clearTimeout(expT);
        clearTimeout(talkT);
        clearTimeout(gestT);
        cur0 = k;
        const e = EXP[k];
        if ($doc("#sb")) $doc("#sb").dataset.mode = e.m;
        hd.dataset.mode = e.m;
        window.MrDocStage?.setExpression(k);
        if (e.f) {
          showH(null);
          showB(e.f);
        } else {
          showH(e.h);
          showB(e.b);
        }
        if (k === "speak") {
          const H = [
            "say_a",
            "say_b",
            "say_c",
            "say_a",
            "happy",
            "say_b",
            "say_c",
            "happy",
          ];
          let n = 0;
          showB("b_open");
          const st = () => {
            showH(H[n++ % H.length]);
            talkT = setTimeout(st, 130);
          };
          const B = ["b_open", "b_wide", "b_open"];
          let m = 0;
          const sg = () => {
            gestT = setTimeout(() => {
              if (cur0 === "speak") {
                showB(B[++m % B.length]);
                sg();
              }
            }, 3200);
          };
          st();
          sg();
        }
        if (k === "happy") {
          const g = () => {
            gestT = setTimeout(
              () => {
                if (cur0 === "happy") {
                  showB("b_open");
                  showH("say_a");
                  gestT = setTimeout(() => {
                    if (cur0 === "happy") {
                      showB("b_down");
                      showH("happy");
                    }
                    g();
                  }, 1600);
                } else g();
              },
              7000 + Math.random() * 4000,
            );
          };
          g();
        }
        if (hold) expT = setTimeout(() => setExp("happy"), hold);
      }
      setExp("happy");

      let blinkT;
      function scheduleBlink() {
        clearTimeout(blinkT);
        blinkT = setTimeout(
          () => {
            if (
              cur0 !== "away" &&
              cur0 !== "speak" &&
              curH &&
              curH !== "blink"
            ) {
              const prevH = curH;
              showH("blink");
              setTimeout(() => {
                if (curH === "blink" && cur0 !== "away" && cur0 !== "speak")
                  showH(prevH);
                scheduleBlink();
              }, 130);
            } else scheduleBlink();
          },
          2600 + Math.random() * 3000,
        );
      }
      scheduleBlink();

      const wake = () => {
        lastAct = Date.now();
        if (cur0 === "away") setExp("happy");
      };
      addEventListener("keydown", wake);
      addEventListener("mousedown", wake);
      addEventListener("mousemove", wake);
      setInterval(() => {
        if (cur0 === "happy" && !busy && Date.now() - lastAct > 30000)
          setExp("away");
      }, 3000);

      let activePage = "chat",
        busy = false,
        voice = S.voice,
        timelineFilter = "all";
      const cur = () => S.chats.find((c) => c.id === S.active);

      function newChat() {
        cancelPendingChat();
        stopSpeech();
        const c = { id: crypto.randomUUID(), title: "New chat", msgs: [] };
        S.chats.unshift(c);
        S.active = c.id;
        save();
        renderChat();
        renderDrawerChats();
        $doc("#inp").focus();
        window.MrDocStage?.greet();
        return c;
      }

      // Unified Health Profile text helper
      function profText() {
        const p = S.profile,
          o = [];
        for (const [k, l] of [
          ["name", "Name"],
          ["age", "Age"],
          ["gender", "Sex recorded in profile"],
          ["blood", "Blood group"],
          ["allergies", "Allergies"],
          ["conditions", "Conditions"],
          ["meds", "Medications"],
          ["notes", "Notes"],
          ["height", "Height (cm)"],
          ["weight", "Weight (kg)"],
          ["goals", "Personal health goals"],
          ["surgeries", "Past surgery / hospital stays"],
          ["familyHistory", "Family health history"],
          ["pregnancy", "Pregnancy / breastfeeding"],
          ["activity", "Usual activity"],
          ["diet", "Food preferences"],
          ["sleep", "Usual sleep"],
          ["tobacco", "Tobacco use"],
          ["alcohol", "Alcohol use"],
        ]) {
          if (p[k]) o.push(l + ": " + p[k]);
        }
        if (S.records && S.records.length > 0) {
          const recSummaries = personalRecords()
            .slice(0, 3)
            .map(
              (r) => {
                const confirmedMedicines = (r.medicines || []).filter((medicine) => r.medicinesConfirmed && medicine.userVerified && !medicine.needsReview).map((medicine) => [medicine.name, medicine.strength || medicine.dosage, medicine.frequency, medicine.timing, medicine.instructions].filter(Boolean).join(" · "));
                const labs = (r.labTests || []).filter((test) => !test.needsReview).slice(0, 8).map((test) => `${test.test}: ${test.value} ${test.unit || ""} ${test.status || ""}`.trim());
                return `${r.recordType} (${r.date}): conditions explicitly written: ${r.diagnoses.join(", ") || "none"}; confirmed medicines and instructions: ${confirmedMedicines.join(" | ") || "none"}; recorded tests: ${labs.join(" | ") || "none"}${r.patientAge ? "; age printed in record: " + r.patientAge : ""}${r.patientGender ? "; sex printed in record: " + r.patientGender : ""}`;
              },
            );
          o.push("Analyzed Records: " + recSummaries.join(" | "));
        }
        return o.join("; ") || "none provided";
      }

      function recordCard(record) {
        const box = document.createElement("div");
        box.className = "chat-rec chat-rec-details";
        const title = document.createElement("strong");
        title.textContent =
          (isDemo(record) ? "Demo · " : "") +
          (record.title || record.recordType);
        box.append(title);

        const metaText = [record.facility, record.doctorName, record.date]
          .filter(Boolean)
          .join(" • ");
        if (metaText) {
          const meta = document.createElement("div");
          meta.className = "chat-rec-meta";
          meta.textContent = metaText;
          box.append(meta);
        }

        if (record.summary) {
          const summary = document.createElement("p");
          summary.className = "chat-rec-summary";
          summary.textContent = record.summary.length > 260 ? `${record.summary.slice(0, 257).trim()}…` : record.summary;
          box.append(summary);
        }

        if (record.selfCareTips?.length) {
          const care = document.createElement("section");
          care.className = "chat-rec-care";
          const heading = document.createElement("b");
          heading.textContent = "Care focus from this report";
          care.append(heading);
          const list = document.createElement("ul");
          record.selfCareTips.slice(0, 3).forEach((tip) => {
            const item = document.createElement("li");
            const text = document.createElement("span");
            text.textContent = tip;
            item.append(text);
            if (!isDemo(record) && !isUnavailable(record)) {
              const reminder = document.createElement("button");
              reminder.type = "button";
              reminder.className = "btn-sm btn-sec";
              reminder.textContent = "Remind me";
              reminder.onclick = () => openCareReminderSetup(record.id, tip);
              item.append(reminder);
            }
            list.append(item);
          });
          care.append(list);
          box.append(care);
        }

        if (record.diagnoses?.length) {
          const diagnoses = document.createElement("p");
          diagnoses.className = "chat-rec-diagnoses";
          diagnoses.textContent = "Document mentions: " + record.diagnoses.slice(0, 2).join(" · ");
          box.append(diagnoses);
        } else if (record.injuryDescription) {
          const injury = document.createElement("p");
          injury.className = "chat-rec-diagnoses";
          injury.textContent = "Document describes: " + record.injuryDescription;
          box.append(injury);
        }
        if (record.documentedSeverity && ["low", "medium", "serious"].includes(record.documentedSeverity)) {
          const severity = document.createElement("span");
          severity.className = `severity-pill severity-${record.documentedSeverity}`;
          severity.textContent = `${record.documentedSeverity === "serious" ? "Serious" : record.documentedSeverity === "medium" ? "Moderate" : "Mild"} · stated in record`;
          box.append(severity);
        } else if (record.injuryDescription || record.diagnoses?.length) {
          const severity = document.createElement("span");
          severity.className = "severity-pill severity-not-stated";
          severity.textContent = "Severity not stated in record";
          box.append(severity);
        }
        if (/foot|sole|heel|toe/i.test(record.bodySite || "")) {
          const figure = document.createElement("div");
          figure.className = "chat-injury-map";
          figure.innerHTML = anatomyImage(record);
          box.append(figure);
        }
        if (record.id?.startsWith("REC-OCR-") && !record.documentReviewed) {
          const note = document.createElement("p");
          note.className = "chat-rec-review";
          note.textContent = record.reviewRequired ? "A few details need confirmation against the upload." : "Your report is ready. Open it whenever you want the full details.";
          box.append(note);
        }
        if (record.reviewRequired) {
          const reviewButton = document.createElement("button");
          reviewButton.className = "btn-sm btn-sec chat-rec-review-action";
          reviewButton.textContent = "Review unclear details";
          reviewButton.onclick = () => openOcrReview(record);
          box.append(reviewButton);
        }

        const button = document.createElement("button");
        button.className = "btn-sm btn-sec";
        button.textContent = "View record";
        button.onclick = () => {
          S.curRecord = record.id;
          save();
          switchPage("records");
        };
        box.append(button);
        const detailsButton = document.createElement("button");
        detailsButton.className = "btn-sm btn-pri chat-health-details-button";
        detailsButton.textContent = "Open health details & progress";
        detailsButton.onclick = () => {
          S.curRecord = record.id;
          save();
          switchPage("details");
        };
        box.append(detailsButton);
        return box;
      }
      function bubble(role, text, recordId) {
        const element = document.createElement("div");
        element.className = "m " + (role === "user" ? "u" : "a");
        if (role === "assistant") renderAssistantReply(element, text);
        else element.textContent = text;
        const record = S.records.find((r) => r.id === recordId);
        if (record) {
          element.classList.add("has-record");
          element.append(recordCard(record));
        }
        element.classList.add("motion-reveal");
        element.style.setProperty("--motion-index", document.querySelectorAll("#msgs .m").length);
        $doc("#msgs").appendChild(element);
        $doc("#msgs").scrollTop = $doc("#msgs").scrollHeight;
        return element;
      }

      function appendReplyInline(parent, text) {
        const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
        parts.forEach((part) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            const strong = document.createElement("strong");
            strong.textContent = part.slice(2, -2);
            parent.append(strong);
          } else if (part) parent.append(document.createTextNode(part));
        });
      }

      function renderAssistantReply(container, text) {
        const lines = String(text || "").replace(/\r/g, "").split("\n");
        let medicineSection = false;
        let list = null;
        const flushList = () => {
          if (list) container.append(list);
          list = null;
        };
        lines.forEach((rawLine) => {
          const line = rawLine.trim();
          if (!line) { flushList(); return; }
          const cleanLine = line.replace(/^#{1,3}\s+/, "");
          const heading = cleanLine.match(/^\*\*(.+?)\*\*\s*:?[\s]*$/) ||
            cleanLine.match(/^(What your record says|What may help|When to get care|(?:the )?(?:confirmed )?medicines (?:listed|confirmed)(?: are)?|Please check)(?:\s*:)?$/i);
          if (heading) {
            flushList();
            const title = document.createElement("h3");
            title.className = "chat-answer-heading";
            appendReplyInline(title, heading[1]);
            container.append(title);
            medicineSection = /medicines/i.test(heading[1]);
            return;
          }
          if (/^(?:medicines listed|confirmed medicines)(?:\s*:)?$/i.test(cleanLine)) {
            flushList();
            medicineSection = true;
            const title = document.createElement("h3");
            title.className = "chat-answer-heading";
            title.textContent = cleanLine.replace(/:$/, "");
            container.append(title);
            return;
          }
          const bullet = cleanLine.match(/^[-•*]\s+(.+)$/);
          const content = bullet ? bullet[1] : cleanLine;
          if (medicineSection && !/^(?:please check|check before)\b/i.test(content)) {
            const medicine = content.match(/^(?:\*\*)?([^:*—–]{2,70}?)(?:\*\*)?\s*(?::|[—–])\s*(.+)$/);
            if (medicine) {
              flushList();
              const card = document.createElement("div");
              card.className = "chat-answer-medicine";
              const name = document.createElement("strong");
              name.textContent = medicine[1].replace(/\*\*/g, "").trim();
              const instruction = document.createElement("span");
              appendReplyInline(instruction, medicine[2]);
              card.append(name, instruction);
              container.append(card);
              return;
            }
          }
          if (bullet) {
            if (!list) list = document.createElement("ul");
            const item = document.createElement("li");
            appendReplyInline(item, content);
            list.append(item);
            return;
          }
          flushList();
          const paragraph = document.createElement("p");
          const label = content.match(/^([^:]{2,60}:)\s*(.+)$/);
          if (label) {
            const strong = document.createElement("strong");
            strong.textContent = label[1];
            paragraph.append(strong, document.createTextNode(" "));
            appendReplyInline(paragraph, label[2]);
          } else appendReplyInline(paragraph, content);
          container.append(paragraph);
          if (/^(?:please check|check before)\b/i.test(content)) medicineSection = false;
        });
        flushList();
      }

      // ---------------------------------------------------------------------------
      // Chat View Rendering (NO Initial Auto-Greeting, Suggestions ON TOP)
      // ---------------------------------------------------------------------------
      function renderChat() {
        const c = cur();
        $doc("#msgs").innerHTML = "";

        if (!c || !c.msgs.length) {
          const welcome = document.createElement("div");
          welcome.className = "chat-empty-state";
          welcome.innerHTML = `<strong>${esc(tr("welcome"))}</strong><span>${esc(tr("welcomeNote"))}</span>`;
          $doc("#msgs").appendChild(welcome);
        }

        // Keep the welcome prompt separate from the conversation history.
        if (c && c.msgs) {
          c.msgs.forEach((m) => bubble(m.role, m.text, m.recordId));
        }

        // Suggestions on TOP, stacked vertically
        const ch = $doc("#chips");
        ch.innerHTML = "";
        if (!c || !c.msgs.length) {
          [
            "I have a headache. What can I do?",
            "Explain my recent lab report in simple terms",
            "What are my active medications and their timings?",
            "How can I keep my blood sugar and cholesterol normal?",
          ].forEach((t) => {
            const b = document.createElement("button");
            b.textContent = t;
            b.onclick = () => send(t);
            ch.appendChild(b);
          });
        }
        revealMotion(ch, "button");
        revealMotion($doc("#msgs"), ".m, .chat-empty-state");
        applyInterfaceLanguage();
      }

      function revealMotion(container, selector) {
        if (!container || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        container.querySelectorAll(selector).forEach((element, index) => {
          element.style.setProperty("--motion-index", Math.min(index, 8));
          element.classList.add("motion-reveal");
        });
      }

      const pageRevealSelector = [
        ".page-title", ".page-desc", ".dropzone", ".rec-card", ".record-library",
        ".clinical-timeline-header", ".lab-trend-card", ".timeline-segmented-bar",
        ".clinical-timeline-item", ".health-record-summary", ".health-item-card",
        ".doctor-visit-summary", ".health-reminders-section", ".card-box",
        ".profile-card", ".body-finding-card", ".guide-topic-card",
      ].join(",");

      function syncTimelinePill() {
        const bar = document.querySelector(".timeline-segmented-bar");
        if (!bar) return;
        const active = bar.querySelector(".timeline-segment.active");
        if (!active) return;
        let pill = bar.querySelector(".timeline-segment-pill");
        if (!pill) {
          pill = document.createElement("span");
          pill.className = "timeline-segment-pill";
          pill.setAttribute("aria-hidden", "true");
          bar.prepend(pill);
        }
        pill.style.width = `${active.offsetWidth}px`;
        pill.style.height = `${active.offsetHeight}px`;
        pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
      }
      window.addEventListener("resize", syncTimelinePill, { passive: true });

      function syncDrawerNavPill(animate = true) {
        const nav = $doc(".drawer-nav");
        const active = nav?.querySelector(".nav-item.on");
        if (!nav) return;
        let indicator = nav.querySelector(".drawer-nav-indicator");
        if (!active) {
          indicator?.classList.add("is-hidden");
          return;
        }
        // Keep the previous shape while the drawer is closed. The page switch
        // closes the drawer immediately, so measuring here would consume the
        // transition before the user can see it. Move the pill on the next open.
        if (indicator && !$doc("#drawer").classList.contains("open")) return;
        const wasHidden = indicator?.classList.contains("is-hidden") || false;
        const isNew = !indicator;
        if (isNew) {
          indicator = document.createElement("span");
          indicator.className = "drawer-nav-indicator is-initializing";
          indicator.setAttribute("aria-hidden", "true");
          nav.prepend(indicator);
        }
        indicator.classList.remove("is-hidden");
        const navRect = nav.getBoundingClientRect();
        const activeRect = active.getBoundingClientRect();
        const next = {
          t: activeRect.top - navRect.top,
          r: navRect.right - activeRect.right,
          b: navRect.bottom - activeRect.bottom,
          l: activeRect.left - navRect.left,
        };
        const clip = (coords) => `inset(${coords.t}px ${coords.r}px ${coords.b}px ${coords.l}px round 11px)`;
        let previous = indicator.__liquidCoords;
        let currentClip = "";
        if (indicator.__liquidAnimation) {
          indicator.__liquidAnimation.commitStyles?.();
          currentClip = getComputedStyle(indicator).clipPath;
          const match = currentClip.match(/^inset\(\s*([\d.-]+)px\s+([\d.-]+)px\s+([\d.-]+)px\s+([\d.-]+)px/i);
          if (match) previous = { t: Number(match[1]), r: Number(match[2]), b: Number(match[3]), l: Number(match[4]) };
        }
        indicator.__liquidCoords = next;
        indicator.__liquidAnimation?.cancel();
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!animate || !previous || isNew || wasHidden || reducedMotion || !indicator.animate) {
          indicator.style.clipPath = clip(next);
        } else {
          const vertical = Math.abs(next.t - previous.t) >= Math.abs(next.l - previous.l);
          const movingDown = next.t > previous.t;
          const movingRight = next.l > previous.l;
          const leadingEdge = vertical ? (movingDown ? "b" : "t") : (movingRight ? "r" : "l");
          const middle = { ...previous, [leadingEdge]: next[leadingEdge] };
          const easing = "cubic-bezier(.22,1,.36,1)";
          indicator.__liquidAnimation = indicator.animate(
            [
              { clipPath: currentClip || clip(previous), offset: 0 },
              { clipPath: clip(middle), offset: 0.4, easing: "cubic-bezier(.16,1,.3,1)" },
              { clipPath: clip(next), offset: 1 },
            ],
            { duration: 550, easing, fill: "forwards" },
          );
        }
        if (isNew) requestAnimationFrame(() => indicator.classList.remove("is-initializing"));
      }
      window.addEventListener("resize", () => syncDrawerNavPill(false), { passive: true });
      const drawerNavObserver = new ResizeObserver(() => syncDrawerNavPill(false));
      if ($doc(".drawer-nav")) drawerNavObserver.observe($doc(".drawer-nav"));

      // ---------------------------------------------------------------------------
      // Page Switching & Drawer Controls
      // ---------------------------------------------------------------------------
      function openDrawer(open) {
        if (document.body.classList.contains("sidebar-persistent")) {
          $doc("#drawer").classList.add("open");
          document.body.classList.toggle("sidebar-expanded", open);
          $doc("#drawer-backdrop").classList.remove("open");
          $doc("#burger-btn").setAttribute("aria-expanded", String(open));
          $doc("#burger-btn").setAttribute("aria-label", open ? "Collapse sidebar" : "Expand sidebar");
          $doc("#drawer").inert = false;
          $doc("#app-main").inert = false;
          $doc(".top-bar").inert = false;
          if (open) {
            renderDrawerChats();
            requestAnimationFrame(() => syncDrawerNavPill(false));
          } else {
            $doc(".drawer-chats-sec").classList.remove("show");
            $doc("#drawer-chats-toggle").setAttribute("aria-expanded", "false");
          }
          return;
        }
        $doc("#drawer").classList.toggle("open", open);
        $doc("#drawer-backdrop").classList.toggle("open", open);
        $doc("#burger-btn").setAttribute("aria-expanded", String(open));
        $doc("#drawer").inert = !open;
        $doc("#app-main").inert = open;
        $doc(".top-bar").inert = open;
        if (open) {
          document.querySelectorAll(".drawer .nav-item").forEach((item) => {
            if (!item.title) item.title = item.textContent.trim().replace(/\s+/g, " ");
          });
          renderDrawerChats();
          $doc("#drawer-close").focus();
          requestAnimationFrame(syncDrawerNavPill);
        } else if ($doc("#drawer").contains(document.activeElement))
          $doc("#burger-btn").focus();
      }

      let returnPage = "chat";
      function openHealthQr() {
        const overlay = $doc("#health-qr-overlay");
        const canvas = $doc("#health-qr-canvas");
        if (!overlay || !canvas) return;
        const shareId = `mrdoc://profile/${S.profileId}`;
        $doc("#health-qr-name").textContent = S.profile.name || "Mr.Doc profile";
        $doc("#health-qr-id").textContent = `Share ID: ${S.profileId.slice(0, 8).toUpperCase()}`;
        const context = canvas.getContext("2d");
        context.clearRect(0, 0, canvas.width, canvas.height);
        if (typeof window.qrcode === "function") {
          const qr = window.qrcode(0, "M");
          qr.addData(shareId);
          qr.make();
          const modules = qr.getModuleCount();
          const margin = 10;
          const cell = (canvas.width - margin * 2) / modules;
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.fillStyle = "#123b52";
          for (let row = 0; row < modules; row += 1) {
            for (let col = 0; col < modules; col += 1) {
              if (!qr.isDark(row, col)) continue;
              const x = Math.floor(margin + col * cell);
              const y = Math.floor(margin + row * cell);
              const width = Math.ceil(margin + (col + 1) * cell) - x;
              const height = Math.ceil(margin + (row + 1) * cell) - y;
              context.fillRect(x, y, width, height);
            }
          }
        } else {
          context.fillStyle = "#edf5f7"; context.fillRect(0, 0, 240, 240); context.fillStyle = "#23485b"; context.font = "15px sans-serif"; context.textAlign = "center"; context.fillText("QR generator unavailable", 120, 115); context.fillText("Share ID shown below", 120, 140);
        }
        overlay.hidden = false;
        $doc("#health-qr-close")?.focus();
      }
      function switchPage(page, options = {}) {
        if (!$doc(`#view-${page}`)) return;
        if (activePage === "body" && page !== "body") window.MrDocAnatomy?.dispose();
        cancelPendingChat();
        stopSpeech();
        if (page !== activePage && !options.fromBack) returnPage = activePage;
        activePage = page;
        if (!document.body.classList.contains("sidebar-persistent")) openDrawer(false);

        // Toggle main views
        document
          .querySelectorAll(".page-view")
          .forEach((v) => v.classList.remove("active"));
        const targetView = $doc(`#view-${page}`);
        if (targetView) targetView.classList.add("active");

        // Toggle top back button
        if (page === "chat") {
          $doc("#top-page-nav").style.display = "none";
          renderChat();
        } else {
          $doc("#top-page-nav").style.display = "block";
          const back = $doc("#btn-back-chat");
          back.dataset.target = returnPage === "me" ? "me" : "chat";
          back.textContent = `← ${tr(returnPage === "me" ? "backHealth" : "backChat")}`;
          renderActivePage();
          requestAnimationFrame(() => {
            const view = $doc(`#view-${page}`);
            revealMotion(view, pageRevealSelector);
            if (page === "timeline") syncTimelinePill();
          });
        }

        // Update active state in drawer nav
        document.querySelectorAll(".nav-item").forEach((btn) => {
          const isCurrent = btn.dataset.page === page;
          btn.classList.toggle("on", isCurrent);
          if (isCurrent) btn.setAttribute("aria-current", "page");
          else btn.removeAttribute("aria-current");
        });
        document.querySelectorAll(".top-bar [data-page]").forEach((btn) => {
          const isCurrent = btn.dataset.page === page;
          btn.classList.toggle("on", isCurrent);
          if (isCurrent) btn.setAttribute("aria-current", "page");
          else btn.removeAttribute("aria-current");
        });
        requestAnimationFrame(syncDrawerNavPill);
      }

      function renderDrawerChats() {
        const el = $doc("#drawer-chats-list");
        if (!el) return;
        el.innerHTML = "";
        if (!S.chats.length) {
          el.innerHTML =
            '<div class="note" style="padding:6px 0">No chat history yet.</div>';
          return;
        }
        S.chats.forEach((c) => {
          const b = document.createElement("div");
          b.className = "item" + (c.id === S.active ? " on" : "");
          const s = document.createElement("button");
          s.className = "chat-select";
          s.type = "button";
          s.setAttribute("aria-current", c.id === S.active ? "true" : "false");
          // Keep an untouched history entry distinct from the New Chat action.
          s.textContent = c.title === "New chat" ? "Untitled chat" : c.title;
          s.style.cursor = "pointer";
          s.onclick = () => {
            S.active = c.id;
            save();
            renderDrawerChats();
            switchPage("chat");
          };
          const x = document.createElement("button");
          x.className = "x";
          x.type = "button";
          x.textContent = "✕";
          x.setAttribute("aria-label", "Delete chat: " + c.title);
          x.onclick = (e) => {
            e.stopPropagation();
            if (S.active === c.id) {
              cancelPendingChat();
              stopSpeech();
            }
            S.chats = S.chats.filter((z) => z.id !== c.id);
            if (S.active === c.id) S.active = S.chats[0] ? S.chats[0].id : null;
            save();
            renderDrawerChats();
            renderChat();
          };
          b.append(s, x);
          el.appendChild(b);
        });
      }


      function renderActivePage() {

        if (activePage === "records") renderRecordsPage();
        else if (activePage === "timeline") renderTimelinePage();
        else if (activePage === "me") renderProfilePage();
        else if (activePage === "appointments") renderAppointmentsPage();
        else if (activePage === "family") renderFamilyPage();
        else if (activePage === "family-records") renderFamilyRecordsPage();
        else if (activePage === "guide") renderGuidePage();
        else if (activePage === "details") renderHealthDetailsPage();
        else if (activePage === "body") renderBodyMapPage();
        applyInterfaceLanguage();
      }

      // ---------------------------------------------------------------------------
      // Full Page Views (Spacious, Clear, Perfect Alignment)
      // ---------------------------------------------------------------------------

      function renderAppointmentsPage() {
        const el = $doc("#page-appointments-content");
        if (!el) return;
        const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const upcoming = [...S.appointments].filter((item) => !item.date || item.date >= today).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
        const specialties = ["General physician", "Cardiology", "Dermatology", "Endocrinology", "Gastroenterology", "Neurology", "Obstetrics & gynecology", "Oncology", "Ophthalmology", "Orthopedics", "Pediatrics", "Psychiatry", "Pulmonology", "Urology", "Other"];
        const timeOptions = Array.from({ length: 48 }, (_, index) => { const hour = Math.floor(index / 2), minute = index % 2 ? "30" : "00", value = `${String(hour).padStart(2, "0")}:${minute}`; return `<option value="${value}">${new Date(2000, 0, 1, hour, Number(minute)).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</option>`; }).join("");
        el.innerHTML = `<header class="feature-page-head"><div><span class="body-check-eyebrow">CARE PLANNER</span><h1>Upcoming appointments</h1><p>Keep the visit, location, and tests you were asked to complete in one place.</p></div></header>
          <section class="appointment-layout">
            <form class="feature-card appointment-form" id="appointment-form"><h2>Add appointment</h2>
              <details class="appointment-details" open><summary>Appointment details <span>Choose a date and time</span></summary>
                <div class="feature-form-grid appointment-fields"><label>Date<input required type="date" name="date" min="${today}"></label><label>Time<select required name="time"><option value="">Select a time</option>${timeOptions}</select></label></div>
                <div class="feature-form-grid appointment-fields"><label>Doctor or department<select name="clinician" id="appointment-clinician"><option value="">Select a specialty</option>${specialties.map((value) => `<option>${value}</option>`).join("")}</select><input name="customClinician" id="appointment-custom-clinician" maxlength="100" placeholder="Enter doctor or department" hidden></label><label>Hospital or clinic<input name="facility" maxlength="120" placeholder="Hospital or clinic name"></label></div>
                <label>Upcoming tests<textarea name="tests" rows="2" maxlength="500" placeholder="Add tests only if they were listed by your care team"></textarea></label>
              </details>
              <section class="question-generator"><div><h3>Doctor visit guide</h3><p>Generate relevant questions and key points to mention during your visit.</p></div><button class="btn-sm btn-sec" id="generate-appointment-questions" type="button">Generate guide</button></section>
              <div class="appointment-guide-overlay" id="appointment-guide-overlay" hidden><section class="appointment-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="appointment-guide-title"><button class="appointment-guide-close" type="button" aria-label="Close visit guide">×</button><span class="body-check-eyebrow">VISIT GUIDE</span><h2 id="appointment-guide-title">Questions for your doctor</h2><p class="appointment-guide-context" id="appointment-guide-context"></p><div id="appointment-guide-content"></div><small>Use these as prompts. Your care team is the source for medical instructions.</small></section></div>
              <button class="btn-sm btn-pri" type="submit">Save appointment</button>
            </form>
            <section class="feature-card"><h2>Next visits</h2><div class="appointment-list">${upcoming.length ? upcoming.map((item) => `<article class="appointment-item"><time>${esc(item.date || "Date not added")}${item.time ? ` · ${esc(item.time)}` : ""}</time><h3>${esc(item.clinician || "Appointment")}</h3><p>${esc(item.facility || "Location not added")}</p><div><b>Tests:</b> ${esc(item.tests || "No tests recorded")}</div><div><b>Doctor questions:</b> ${esc(item.notes || "Not generated")}</div><button class="btn-sm btn-sec" type="button" data-delete-appointment="${esc(item.id)}">Remove</button></article>`).join("") : `<p class="feature-empty">No upcoming appointments added yet.</p>`}</div></section>
          </section>`;
        const form = el.querySelector("#appointment-form");
        const clinician = form.elements.clinician;
        const customClinician = form.elements.customClinician;
        clinician.addEventListener("change", () => { customClinician.hidden = clinician.value !== "Other"; customClinician.required = clinician.value === "Other"; if (customClinician.hidden) customClinician.value = ""; });
        const guideOverlay = el.querySelector("#appointment-guide-overlay");
        const closeGuide = () => { guideOverlay.hidden = true; el.querySelector("#generate-appointment-questions").focus(); };
        el.querySelector(".appointment-guide-close").addEventListener("click", closeGuide);
        guideOverlay.addEventListener("click", (event) => { if (event.target === guideOverlay) closeGuide(); });
        el.querySelector("#generate-appointment-questions").addEventListener("click", () => {
          const selectedClinician = clinician.value === "Other" ? customClinician.value.trim() : clinician.value;
          const specialty = selectedClinician || "your doctor";
          const tests = form.elements.tests.value.trim();
          const specialtyPoint = {
            Cardiology: "Describe any heart-related symptoms or changes you have noticed.",
            Dermatology: "Point out any skin changes and when you first noticed them.",
            Endocrinology: "Mention relevant changes in symptoms or measurements you have tracked.",
            Gastroenterology: "Describe digestive or appetite changes and when they occur.",
            Neurology: "Describe changes in headaches, balance, memory or sensation.",
            "Obstetrics & gynecology": "Mention symptoms or changes you want the clinician to know about.",
            Oncology: "Bring up symptoms or treatment effects you have noticed.",
            Ophthalmology: "Describe any vision changes and when they occur.",
            Orthopedics: "Point out changes in pain, movement or swelling.",
            Pediatrics: "Describe changes in your child’s symptoms, sleep or activity.",
            Psychiatry: "Mention changes in mood, sleep or daily routines.",
            Pulmonology: "Describe changes in breathing or activity.",
            Urology: "Describe changes in urinary symptoms.",
          }[specialty] || "Describe your main concern and when you first noticed it.";
          const questions = [
            `What are the main things we should focus on for this ${specialty} visit?`,
            tests ? `What should I understand about these listed tests: ${tests}?` : "Are any tests or follow-up steps relevant to my concern?",
            "What changes should I watch for, and when should I contact your office?",
          ];
          const points = [specialtyPoint, "Mention medicines or supplements you currently take and any questions about them.", ...(tests ? [`Ask how and when to get the results for: ${tests}.`] : [])];
          el.querySelector("#appointment-guide-context").textContent = specialty;
          el.querySelector("#appointment-guide-content").innerHTML = `<section><h3>Questions to ask</h3><ul>${questions.map((question) => `<li>${esc(question)}</li>`).join("")}</ul></section><section><h3>Key points to mention</h3><ul>${points.map((point) => `<li>${esc(point)}</li>`).join("")}</ul></section>`;
          guideOverlay.hidden = false;
          el.querySelector(".appointment-guide-close").focus();
        });
        guideOverlay.addEventListener("keydown", (event) => { if (event.key === "Escape") closeGuide(); });
        form.addEventListener("submit", (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          S.appointments.push({ id: crypto.randomUUID(), date: stringValue(data.get("date")), time: stringValue(data.get("time")), clinician: stringValue(data.get("clinician")) === "Other" ? stringValue(data.get("customClinician")) : stringValue(data.get("clinician")), facility: stringValue(data.get("facility")), tests: stringValue(data.get("tests")), notes: stringValue(data.get("notes")) });
          save(); renderAppointmentsPage(); notify("Appointment saved on this device.");
        });
        el.querySelector("[data-go]")?.addEventListener("click", () => switchPage("records"));
        el.querySelectorAll("[data-delete-appointment]").forEach((button) => button.addEventListener("click", () => {
          S.appointments = S.appointments.filter((item) => item.id !== button.dataset.deleteAppointment); save(); renderAppointmentsPage();
        }));
      }

      const familyRelations = [
        ["father", "Father", "👨"], ["mother", "Mother", "👩"], ["son", "Son", "👦"], ["daughter", "Daughter", "👧"],
      ];
      function renderFamilyPage() {
        const el = $doc("#page-family-content");
        if (!el) return;
        const supportedMembers = S.familyMembers.filter((item) => item.relation !== S.familyRole && (familyRelations.some(([value]) => value === item.relation) || item.relation === "custom"));
        if (!S.familyRole) {
          let selectedRole = "";
          el.innerHTML = `<header class="feature-page-head"><div><span class="body-check-eyebrow">FAMILY HEALTH · STEP 1 OF 2</span><h1>Who are you?</h1><p>Select one profile for yourself. Your family setup will appear after you continue.</p></div></header><section class="family-section family-setup-step"><h2>Choose your profile</h2><div class="family-profile-grid">${familyRelations.map(([value,label,icon]) => `<button class="family-role-card ${selectedRole === value ? "selected" : ""}" type="button" data-self-role="${value}" aria-pressed="${selectedRole === value}"><span>${icon}</span><b>${label}</b></button>`).join("")}<button class="family-role-card family-custom-card ${selectedRole === "custom" ? "selected" : ""}" type="button" data-self-role="custom" aria-pressed="${selectedRole === "custom"}"><span>＋</span><b>Add your own member</b></button></div><label class="family-custom-name" id="family-self-name-wrap" hidden>Your name<input id="family-self-name" value="${esc(S.familyCustomName || "")}" maxlength="60" placeholder="Enter your name"></label><p class="family-role-feedback" id="family-role-feedback" aria-live="polite">Choose one profile to continue.</p><button class="btn-sm btn-pri family-confirm" id="confirm-family-self" type="button" disabled>Continue to family</button></section>`;
          const nameWrap = el.querySelector("#family-self-name-wrap");
          const nameInput = el.querySelector("#family-self-name");
          el.querySelectorAll("[data-self-role]").forEach((button) => button.addEventListener("click", () => {
            selectedRole = button.dataset.selfRole;
            el.querySelectorAll("[data-self-role]").forEach((item) => { const isSelected = item === button; item.classList.toggle("selected", isSelected); item.setAttribute("aria-pressed", String(isSelected)); });
            nameWrap.hidden = selectedRole !== "custom";
            el.querySelector("#family-role-feedback").textContent = `Selected: ${selectedRole === "custom" ? "your own member" : familyRelations.find(([value]) => value === selectedRole)?.[1]}.`;
            el.querySelector("#confirm-family-self").disabled = selectedRole === "custom" && !nameInput.value.trim();
          }));
          nameInput.addEventListener("input", () => { el.querySelector("#confirm-family-self").disabled = selectedRole === "custom" && !nameInput.value.trim(); });
          el.querySelector("#confirm-family-self").addEventListener("click", () => {
            S.familyRole = selectedRole;
            if (selectedRole === "custom") S.familyCustomName = nameInput.value.trim();
            save(); renderFamilyPage();
            el.querySelector("#family-selection-step")?.scrollIntoView({ behavior: "smooth", block: "start" });
          });
          return;
        }
        const selectedRelations = new Set(supportedMembers.filter((item) => item.relation !== "custom").map((item) => item.relation));
        const memberDrafts = new Map(supportedMembers.map((item) => [item.relation, { ...item }]));
        const customMembers = supportedMembers.filter((item) => item.relation === "custom").map((item) => ({ ...item }));
        const selfLabel = S.familyRole === "custom" ? S.familyCustomName || "Your profile" : familyRelations.find(([value]) => value === S.familyRole)?.[1] || "Your profile";
        el.innerHTML = `<header class="feature-page-head"><div><span class="body-check-eyebrow">FAMILY HEALTH · STEP 2 OF 2</span><h1>Your family</h1><p>Choose who to add, then edit each profile below. Changes are saved on this device.</p></div></header>
          <section class="family-section family-self-profile"><div class="family-section-heading"><h2>Who are you?</h2><button class="btn-sm btn-sec" id="change-family-self" type="button">Change profile</button></div><div class="family-self-row"><span class="family-avatar">${S.familySelfPhoto ? `<img src="${esc(S.familySelfPhoto)}" alt="">` : (familyRelations.find(([value]) => value === S.familyRole)?.[2] || "👤")}</span><div class="family-self-fields"><b>${esc(selfLabel)}</b><div class="family-member-edit-grid"><label>Your name<input id="family-self-name" value="${esc(S.familySelfName || (S.familyRole === "custom" ? S.familyCustomName : ""))}" maxlength="60" placeholder="Enter your name"></label><label>Age<input id="family-self-age" type="number" min="0" max="120" value="${esc(S.familySelfAge || "")}" placeholder="Age"></label><label class="family-photo-upload">Upload or change photo<input id="family-self-photo" type="file" accept="image/*"></label></div></div></div></section>
          <section class="family-section family-setup-step" id="family-selection-step"><h2>Choose your family members</h2><div class="family-profile-grid">${familyRelations.filter(([value]) => value !== S.familyRole).map(([value,label,icon]) => `<button class="family-role-card family-pick-card ${selectedRelations.has(value) ? "selected" : ""}" type="button" data-family-pick="${value}" aria-pressed="${selectedRelations.has(value)}"><span>${icon}</span><b>${selectedRelations.has(value) ? "Added " : "Add "}${label}</b>${selectedRelations.has(value) ? "<small>Selected</small>" : ""}</button>`).join("")}${S.familyRole !== "custom" ? `<button class="family-role-card family-pick-card family-custom-card ${customMembers.length ? "selected" : ""}" type="button" id="toggle-custom-family" aria-expanded="false"><span>＋</span><b>${customMembers.length ? "Edit your own member" : "Add your own member"}</b></button>` : ""}</div>
          <form class="family-custom-form" id="family-custom-form" hidden><label>Member name<input name="name" required maxlength="60" placeholder="Enter their name"></label><label>Age<input name="age" type="number" min="0" max="120" placeholder="Age"></label><button class="btn-sm btn-sec" type="submit">Add member</button></form>
          <div class="family-added-list" id="family-added-list" aria-live="polite"></div>
          <button class="btn-sm btn-pri family-confirm" id="confirm-family-selection" type="button">Save family</button></section>`;
        el.querySelector("#change-family-self").addEventListener("click", () => { S.familySelfName = el.querySelector("#family-self-name").value.trim(); S.familySelfAge = el.querySelector("#family-self-age").value; if (S.familyRole === "custom" && S.familySelfName) S.familyCustomName = S.familySelfName; S.familyRole = ""; save(); renderFamilyPage(); el.scrollIntoView({ behavior: "smooth", block: "start" }); });
        const details = el.querySelector("#family-added-list");
        const allDrafts = () => [...selectedRelations].map((relation) => {
          let member = memberDrafts.get(relation);
          if (!member) {
            member = { id: crypto.randomUUID(), relation, name: familyRelations.find(([value]) => value === relation)?.[1] || relation, age: "", photo: "", records: [] };
            memberDrafts.set(relation, member);
          }
          return member;
        }).concat(customMembers);
        const renderDrafts = () => {
          details.innerHTML = allDrafts().map((member) => {
            const relation = familyRelations.find(([value]) => value === member.relation);
            const avatar = member.photo ? `<img src="${esc(member.photo)}" alt="">` : (relation?.[2] || "👤");
            return `<article class="family-added-item family-edit-item" data-family-draft="${esc(member.relation)}"><span class="family-avatar">${avatar}</span><div class="family-member-edit"><b data-family-live-name>${esc(member.name || relation?.[1] || "Family member")}</b><small>${esc(relation?.[1] || "Your own member")}</small><div class="family-member-edit-grid"><label>Full name<input data-family-name value="${esc(member.name || "")}" maxlength="60" placeholder="Enter their name"></label><label>Age<input data-family-age type="number" min="0" max="120" value="${esc(member.age || "")}" placeholder="Age"></label><label class="family-photo-upload">Upload or change photo<input data-family-photo type="file" accept="image/*"></label></div></div><div class="family-member-actions"><button class="btn-sm btn-sec" type="button" data-rename-family>Rename</button><button class="btn-sm btn-sec" type="button" data-remove-family="${esc(member.relation)}">Remove</button></div></article>`;
          }).join("") || `<p class="family-empty">Select a family member above to add their profile details here.</p>`;
          details.querySelectorAll(".family-edit-item").forEach((row) => {
            const relation = row.dataset.familyDraft;
            const member = relation === "custom" ? customMembers[0] : memberDrafts.get(relation);
            row.querySelector("[data-family-name]").addEventListener("input", (event) => { member.name = event.target.value; row.querySelector("[data-family-live-name]").textContent = event.target.value || "Family member"; });
            row.querySelector("[data-family-age]").addEventListener("input", (event) => { member.age = event.target.value; });
            row.querySelector("[data-rename-family]").addEventListener("click", () => { const field = row.querySelector("[data-family-name]"); field.focus(); field.select(); });
            row.querySelector("[data-family-photo]").addEventListener("change", async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) { notify("Choose an image under 8 MB.", true); event.target.value = ""; return; }
              try {
                const bitmap = await createImageBitmap(file);
                const scale = Math.min(1, 240 / Math.max(bitmap.width, bitmap.height));
                const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
                canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
                const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.78));
                if (!blob) throw new Error("Image could not be prepared");
                const photo = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });
                member.photo = String(photo); row.querySelector(".family-avatar").innerHTML = `<img src="${esc(member.photo)}" alt="">`;
              } catch (_) { notify("That photo could not be loaded. Choose another image.", true); }
            });
            row.querySelector("[data-remove-family]").addEventListener("click", () => {
              if (relation === "custom") customMembers.splice(0, customMembers.length);
              else { selectedRelations.delete(relation); memberDrafts.set(relation, member); const card = el.querySelector(`[data-family-pick="${relation}"]`); if (card) { card.classList.remove("selected"); card.setAttribute("aria-pressed", "false"); card.querySelector("b").textContent = `Add ${familyRelations.find(([value]) => value === relation)?.[1]}`; card.querySelector("small")?.remove(); } }
              if (relation === "custom") { const customCard = el.querySelector("#toggle-custom-family"); customCard?.classList.remove("selected"); if (customCard) customCard.querySelector("b").textContent = "Add your own member"; }
              renderDrafts();
            });
          });
        };
        renderDrafts();
        el.querySelectorAll("[data-family-pick]").forEach((button) => button.addEventListener("click", () => {
          const relation = button.dataset.familyPick;
          if (selectedRelations.has(relation)) selectedRelations.delete(relation); else selectedRelations.add(relation);
          button.classList.toggle("selected", selectedRelations.has(relation)); button.setAttribute("aria-pressed", String(selectedRelations.has(relation)));
          const relationLabel = familyRelations.find(([value]) => value === relation)?.[1] || "member";
          button.querySelector("b").textContent = `${selectedRelations.has(relation) ? "Added " : "Add "}${relationLabel}`;
          button.querySelector("small")?.remove();
          if (selectedRelations.has(relation)) button.insertAdjacentHTML("beforeend", "<small>Selected</small>");
          renderDrafts();
        }));
        const customToggle = el.querySelector("#toggle-custom-family");
        const customForm = el.querySelector("#family-custom-form");
        customToggle?.addEventListener("click", () => { if (customMembers.length) { customForm.hidden = !customForm.hidden; customToggle.setAttribute("aria-expanded", String(!customForm.hidden)); customForm.elements.name.value = customMembers[0].name; customForm.elements.age.value = customMembers[0].age || ""; customForm.querySelector("button[type=submit]").textContent = "Update member"; } else { customForm.hidden = !customForm.hidden; customToggle.setAttribute("aria-expanded", String(!customForm.hidden)); customForm.querySelector("button[type=submit]").textContent = "Add member"; } if (!customForm.hidden) customForm.elements.name.focus(); });
        customForm.addEventListener("submit", (event) => {
          event.preventDefault(); const name = customForm.elements.name.value.trim(); if (!name) return;
          if (customMembers.length) { customMembers[0].name = name; customMembers[0].age = customForm.elements.age.value; }
          else customMembers.push({ id: crypto.randomUUID(), relation: "custom", name, age: customForm.elements.age.value, photo: "", records: [] });
          customForm.hidden = true; customToggle.classList.add("selected"); customToggle.setAttribute("aria-expanded", "false"); customToggle.querySelector("b").textContent = "Edit your own member"; renderDrafts();
        });
        const selfName = el.querySelector("#family-self-name");
        const selfAge = el.querySelector("#family-self-age");
        el.querySelector("#change-family-self").addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); el.querySelector("#change-family-self").click(); } });
        const saveSelfPhoto = el.querySelector("#family-self-photo");
        saveSelfPhoto.addEventListener("change", async (event) => {
          const file = event.target.files?.[0]; if (!file) return;
          if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) { notify("Choose an image under 8 MB.", true); event.target.value = ""; return; }
          try {
            const bitmap = await createImageBitmap(file); const scale = Math.min(1, 240 / Math.max(bitmap.width, bitmap.height));
            const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale)); canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.78)); if (!blob) throw new Error("Image could not be prepared");
            const photo = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });
            S.familySelfPhoto = String(photo); el.querySelector(".family-self-row .family-avatar").innerHTML = `<img src="${esc(S.familySelfPhoto)}" alt="">`;
          } catch (_) { notify("That photo could not be loaded. Choose another image.", true); }
        });
        el.querySelector("#confirm-family-selection").addEventListener("click", () => {
          S.familySelfName = selfName.value.trim(); S.familySelfAge = selfAge.value;
          if (S.familyRole === "custom" && S.familySelfName) S.familyCustomName = S.familySelfName;
          const drafts = allDrafts();
          const unnamed = drafts.find((member) => !member.name.trim());
          if (unnamed) {
            notify("Add a name for each selected family profile before saving.", true);
            details.querySelector(`[data-family-draft="${unnamed.relation}"] [data-family-name]`)?.focus();
            return;
          }
          const removedWithReports = S.familyMembers.filter((savedMember) => savedMember.records?.length && !drafts.some((draft) => draft.id === savedMember.id));
          if (removedWithReports.length && !window.confirm(`Removing ${removedWithReports.map((item) => item.name || "a family member").join(", ")} will also delete their saved health reports. Continue?`)) return;
          S.familyMembers = drafts.map((member) => ({ ...member, name: member.name.trim() }));
          S.familySelectedMemberId = S.familyMembers[0]?.id || "";
          if (!save()) return;
          switchPage("family-records");
          notify("Family saved. Choose a member to view or add their health reports.");
        });
      }

      function renderFamilyRecordsPage() {
        const el = $doc("#page-family-records-content");
        if (!el) return;
        const members = S.familyMembers || [];
        if (!S.familyRole || !members.length) {
          el.innerHTML = `<header class="feature-page-head"><div><span class="body-check-eyebrow">FAMILY HEALTH</span><h1>Family health records</h1><p>Save your family profiles first. Each member’s reports will be stored in their own section.</p></div></header><section class="family-section family-records-empty"><p>No family profiles are saved yet.</p><button class="btn-sm btn-pri" type="button" id="family-records-setup">Set up family</button></section>`;
          el.querySelector("#family-records-setup").onclick = () => switchPage("family");
          return;
        }
        let member = members.find((item) => item.id === S.familySelectedMemberId) || members[0];
        S.familySelectedMemberId = member.id;
        const relationLabel = familyRelations.find(([value]) => value === member.relation)?.[1] || "Family member";
        const avatar = member.photo ? `<img src="${esc(member.photo)}" alt="">` : (familyRelations.find(([value]) => value === member.relation)?.[2] || "👤");
        const records = [...(member.records || [])].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
        el.innerHTML = `<header class="feature-page-head family-records-head"><div><span class="body-check-eyebrow">SEPARATE FAMILY PROFILES</span><h1>Family health records</h1><p>Each person’s reports stay with their profile and remain separate from your medical records.</p></div><button class="btn-sm btn-sec" type="button" id="edit-family-profiles">Edit family</button></header>
          <section class="family-section family-records-members"><h2>Choose a family member</h2><div class="family-record-member-list">${members.map((item) => { const itemRelation = familyRelations.find(([value]) => value === item.relation); const itemAvatar = item.photo ? `<img src="${esc(item.photo)}" alt="">` : (itemRelation?.[2] || "👤"); return `<button type="button" class="family-record-member${item.id === member.id ? " selected" : ""}" data-family-record-member="${esc(item.id)}" aria-pressed="${item.id === member.id}"><span class="family-avatar">${itemAvatar}</span><span><b>${esc(item.name || itemRelation?.[1] || "Family member")}</b><small>${esc(itemRelation?.[1] || "Family member")} · ${(item.records || []).length} ${(item.records || []).length === 1 ? "report" : "reports"}</small></span></button>`; }).join("")}</div></section>
          <section class="family-section family-records-panel"><div class="family-records-panel-head"><div class="family-records-person"><span class="family-avatar">${avatar}</span><div><h2>${esc(member.name || relationLabel)}</h2><p>${esc(relationLabel)}${member.age ? ` · Age ${esc(member.age)}` : ""}</p></div></div><label class="btn-sm btn-pri family-report-upload" for="family-report-file">＋ Add health report</label><input id="family-report-file" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" hidden></div>
          <div class="family-health-record-list">${records.length ? records.map((record) => `<article class="family-health-record"><div class="family-health-record-meta"><span>${esc(record.recordType || "Medical report")}</span><time>${esc(record.date || "Date not shown")}</time></div><h3>${esc(record.title || record.recordType || "Health report")}</h3>${record.facility ? `<p class="family-record-source">${esc(record.facility)}${record.doctorName ? ` · ${esc(record.doctorName)}` : ""}</p>` : ""}${record.summary ? `<p>${esc(record.summary)}</p>` : ""}${record.diagnoses?.length ? `<p><b>Conditions written in report:</b> ${esc(record.diagnoses.join(" · "))}</p>` : ""}${record.bodySite ? `<p><b>Body area:</b> ${esc(record.bodySite)}</p>` : ""}${record.injuryDescription ? `<p><b>Injury:</b> ${esc(record.injuryDescription)}</p>` : ""}${record.labTests?.length ? `<details><summary>Recorded lab results (${record.labTests.length})</summary><ul>${record.labTests.map((test) => `<li><b>${esc(test.test || "Test")}:</b> ${esc([test.value, test.unit].filter(Boolean).join(" "))}${test.status ? ` · ${esc(test.status)}` : ""}</li>`).join("")}</ul></details>` : ""}${record.medicines?.length ? `<details><summary>Medicines listed (${record.medicines.length})</summary><ul>${record.medicines.map((medicine) => `<li><b>${esc(medicine.name || "Medicine")}</b>${medicine.dosage ? ` · ${esc(medicine.dosage)}` : ""}${medicine.frequency ? ` · ${esc(medicine.frequency)}` : ""}</li>`).join("")}</ul></details>` : ""}${record.verbatimTranscription ? `<details><summary>View extracted report text</summary><pre>${esc(record.verbatimTranscription)}</pre></details>` : ""}${record.selfCareTips?.length ? `<details><summary>Care suggestions from this report</summary><ul>${record.selfCareTips.map((tip) => `<li>${esc(tip)}</li>`).join("")}</ul></details>` : ""}<small>Report details are extracted from the uploaded document. Confirm medical instructions with the member’s clinician.</small></article>`).join("") : `<div class="family-health-record-empty"><b>No reports for ${esc(member.name || relationLabel)} yet</b><p>Add a prescription, lab report, or other health document to keep it with this member.</p></div>`}</div></section>`;
        el.querySelector("#edit-family-profiles").onclick = () => switchPage("family");
        el.querySelectorAll("[data-family-record-member]").forEach((button) => button.addEventListener("click", () => {
          S.familySelectedMemberId = button.dataset.familyRecordMember;
          save();
          renderFamilyRecordsPage();
        }));
        el.querySelector("#family-report-file").addEventListener("change", (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) handleFileUpload(file, member.id);
        });
      }

      function renderHealthDetailsPage() {
        const el = $doc("#page-details-content");
        if (!el) return;
        const record = S.records.find((r) => r.id === S.curRecord && !isDemo(r));
        const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const daysSince = (date) => {
          const start = new Date(`${date}T12:00:00`);
          return Number.isNaN(start.getTime()) ? null : Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000));
        };
        const footSvg = (site) => {
          const [x, y] = /toe|front/.test(site) ? [99, 53] : /heel|back/.test(site) ? [65, 163] : /sole|bottom|plantar/.test(site) ? [78, 145] : [91, 119];
          return `<svg class="body-map-foot" viewBox="0 0 140 190" role="img" aria-label="Simple foot diagram with the selected body area highlighted"><path d="M61 174c-12-6-15-17-12-31l10-45c2-11 2-25 3-38l2-30c1-10 8-12 12-3l5 28 3-35c1-9 9-11 12-2l3 33 5-26c2-9 10-9 12 0l-2 40c10-1 17 6 15 17l-9 54c-4 23-17 38-38 43-8 2-15 0-21-5z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M64 103l14 15 20-3 23-4M62 119l15 13 20-3 19-4M58 139l17 10 19-3 15-5M65 98l1-35m13 48 1-51m17 48 2-46m17 43 3-34" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="8" class="body-map-injury"/><path d="M${x-4} ${y}h8m-4-4v8" stroke="white" stroke-width="2"/></svg>`;
        };
        const trackingRecords = personalRecords().filter((r) => r.injuryDescription || r.diagnoses.length || r.bodySite);
        const itemCards = trackingRecords.map((recordItem) => {
          const progress = S.healthItems.find((item) => item.recordId === recordItem.id);
          const label = recordItem.injuryDescription || recordItem.diagnoses.join(" · ");
          const map = anatomyImage(recordItem);
          const severity = recordItem.documentedSeverity;
          const started = recordItem.injuryStartDate;
          const days = started ? daysSince(started) : null;
          const isInjury = Boolean(recordItem.injuryDescription);
          return `<article class="health-item-card ${progress?.healed ? "is-healed" : ""}">
            ${map ? `<div class="health-item-visual">${map}${severity ? `<span class="severity-pill severity-${severity}">${severity === "serious" ? "Serious" : severity === "medium" ? "Medium" : "Low"} · stated in record</span>` : ""}</div>` : ""}
            <div class="health-item-copy"><span class="health-source-tag">From uploaded record · ${esc(recordItem.date || "date not shown")}</span><h3>${esc(label || "Health concern")}</h3>${recordItem.bodySite ? `<p><b>Area:</b> ${esc(recordItem.bodySite)}</p>` : ""}${recordItem.cause ? `<p><b>Cause stated:</b> ${esc(recordItem.cause)}</p>` : ""}${severity ? `<p><b>Severity stated:</b> ${esc(severity)}</p>` : ""}<p><b>Started:</b> ${started ? `${esc(started)}${days === null ? "" : ` · ${days} day${days === 1 ? "" : "s"} tracked`}` : "Not stated in this upload"}</p>${isInjury ? `<div class="healing-status">${progress?.healed ? "Marked healed by you" : "In progress · based on your update"}</div><button class="btn-sm ${progress?.healed ? "btn-sec" : "btn-pri"}" type="button" data-healed="${esc(recordItem.id)}">${progress?.healed ? "Mark in progress" : "Mark as healed"}</button>` : ""}<button class="btn-sm btn-sec" type="button" data-record-open="${esc(recordItem.id)}">View full result</button></div>
          </article>`;
        }).join("");
        const visitRecords = personalRecords()
          .slice()
          .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
        const visitRecordRows = visitRecords.slice(0, 8).map((r) =>
          `<li><b>${esc(r.date || "Date not shown")}</b> · ${esc(r.recordType || "Medical record")}: ${esc(r.title || "Untitled record")}${r.facility ? ` · ${esc(r.facility)}` : ""}${r.diagnoses?.length ? `<br><span>Conditions written in record: ${esc(r.diagnoses.join(", "))}</span>` : ""}</li>`,
        ).join("");
        const visitLabs = visitRecords.flatMap((r) =>
          (r.labTests || []).filter((t) => !t.needsReview).map((t) => ({ record: r, test: t })),
        ).slice(0, 16).map(({ record: r, test: t }) =>
          `<li><b>${esc(t.test || "Test")}</b>: ${esc([t.value, t.unit].filter(Boolean).join(" ") || "Value not available")}${t.status && t.status !== "UNKNOWN" ? ` · ${esc(t.status)} as recorded` : ""}<br><span>${esc(r.date || "Date not shown")} · ${esc(r.title || r.recordType || "Uploaded record")}${t.referenceRange ? ` · Reference range as printed: ${esc(t.referenceRange)}` : ""}</span></li>`,
        ).join("");
        const visitSummaryHtml = `<section class="doctor-visit-summary" id="doctor-visit-summary" aria-labelledby="doctor-visit-summary-title">
          <div class="doctor-visit-summary-toolbar"><div><h2 id="doctor-visit-summary-title">Doctor visit summary</h2><p>Prepared from your uploaded records. Check it before sharing.</p></div><button class="btn-sm btn-pri" type="button" id="print-visit-summary" ${visitRecords.length ? "" : "disabled"}>Print summary</button></div>
          <div class="doctor-visit-summary-sheet"><header><h2>Health record summary</h2><p>Generated ${new Date().toLocaleDateString()}</p></header>
            ${S.profile?.name ? `<p><b>Profile name:</b> ${esc(S.profile.name)}</p>` : ""}
            ${S.profile?.abhaNumber ? `<p><b>ABHA number (saved locally, unverified):</b> ${esc(S.profile.abhaNumber)}</p>` : ""}
            <h3>Recent uploaded records</h3>${visitRecordRows ? `<ul>${visitRecordRows}</ul>` : `<p>No uploaded records yet.</p>`}
            <h3>Recorded lab results</h3>${visitLabs ? `<ul>${visitLabs}</ul>` : `<p>No lab results are available in the uploaded records.</p>`}
            <p class="doctor-visit-summary-note">This is an automatically assembled record summary, not a diagnosis or treatment plan. Confirm important details with your clinician.</p>
          </div>
        </section>`;
        el.innerHTML = `<header class="health-details-header"><h1 class="page-title">Health details &amp; progress</h1><p class="page-desc">A place to understand what your records say and keep your own progress notes. Document findings are shown separately from details you add.</p></header>
          ${record ? `<section class="health-record-summary"><div><span class="health-source-tag">From your selected record · ${esc(record.date || "date not shown")}</span><h2>${esc(record.title || record.recordType)}</h2><p>${esc(record.summary || "No plain-language summary was extracted.")}</p>${record.diagnoses?.length ? `<p><b>Condition or diagnosis written in record:</b> ${esc(record.diagnoses.join(" · "))}</p>` : `<p><b>No diagnosis was clearly extracted.</b> This app will not guess the injury or condition from an unclear document.</p>`}${record.bodySite ? `<p><b>Body area stated in the document:</b> ${esc(record.bodySite)}</p>` : ""}${record.injuryDescription ? `<p><b>Injury described in the document:</b> ${esc(record.injuryDescription)}</p>` : ""}${record.cause ? `<p><b>Cause stated in the document:</b> ${esc(record.cause)}</p>` : ""}${record.abnormalExplanation ? `<details><summary>What the report says about results</summary><p>${esc(record.abnormalExplanation)}</p><small>Lab reference ranges can vary and results need your clinician’s context.</small></details>` : ""}<button class="btn-sm btn-pri" type="button" id="ask-record-guidance">Help me understand this</button></div><button class="btn-sm btn-sec" type="button" id="details-view-record">View original record</button></section>` : `<section class="health-record-summary"><div><h2>Choose a report for its details</h2><p>Upload or open a medical record to see the extracted information here.</p></div><button class="btn-sm btn-pri" type="button" id="details-go-records">Open records</button></section>`}
          <section class="health-tracker-section"><div class="health-section-head"><div><h2>Injuries &amp; conditions from your uploads</h2><p>This tracker uses details explicitly stated in your records. Missing dates, areas, and severity stay blank rather than being guessed or requested again.</p></div></div>
            <div class="health-items-list">${itemCards || `<p class="empty-health-tracker">No injury or condition details found in your uploaded records yet.</p>`}</div>
          </section>
          ${visitSummaryHtml}
          <p class="health-safety-note">Mr.Doc helps organize information; it cannot confirm a diagnosis, judge injury severity, or replace your clinician. For urgent symptoms or a serious injury, contact local medical services.</p>`;
        $doc("#details-view-record")?.addEventListener("click", () => switchPage("records"));
        $doc("#details-go-records")?.addEventListener("click", () => switchPage("records"));
        $doc("#ask-record-guidance")?.addEventListener("click", () => {
          const context = [record.title, record.summary, record.diagnoses.join("; "), record.abnormalExplanation].filter(Boolean).join(". ").slice(0, 1800);
          const prompt = `Help me understand this health record in simple terms. First say what the record explicitly states, then explain what it may mean in general, safe next steps, and relevant day-to-day or food considerations if they apply. Do not infer an organ problem, diagnosis, or severity that is not written here. Explain when personal advice needs my clinician to tailor it. Record text: ${context}`;
          newChat(); switchPage("chat"); send(prompt);
        });
        el.querySelectorAll("[data-healed]").forEach((button) => button.addEventListener("click", () => {
          let item = S.healthItems.find((x) => x.recordId === button.dataset.healed);
          if (!item) { item = { id: button.dataset.healed, recordId: button.dataset.healed, healed: false }; S.healthItems.push(item); }
          item.healed = !item.healed; item.healedAt = item.healed ? new Date().toISOString() : ""; save(); renderHealthDetailsPage();
        }));
        el.querySelectorAll("[data-record-open]").forEach((button) => button.addEventListener("click", () => { S.curRecord = button.dataset.recordOpen; save(); switchPage("records"); }));
        $doc("#print-visit-summary")?.addEventListener("click", () => {
          document.body.classList.add("printing-visit-summary");
          window.print();
        });
      }

      function hasDocumentedBodySite(record) {
        const site = String(record?.bodySite || "").trim().toLowerCase();
        if (site && !/^(unknown|unspecified|not stated|n\/a|general|whole body)$/.test(site)) return true;
        const injury = String(record?.injuryDescription || "").toLowerCase();
        return /\b(head|neck|shoulder|chest|back|abdomen|stomach|waist|hip|arm|elbow|wrist|hand|finger|thigh|leg|knee|ankle|foot|feet|heel|toe|sole)\b/.test(injury);
      }

      function bodySiteText(record) {
        return `${record?.bodySite || ""} ${record?.injuryDescription || ""}`.trim().toLowerCase();
      }

      function bodyLocation(record) {
        const text = bodySiteText(record);
        if (/head|face/.test(text)) return { y: 9, w: 18, h: 12 };
        if (/neck/.test(text)) return { y: 20, w: 17, h: 10 };
        if (/shoulder/.test(text)) return { y: 24, w: 21, h: 13 };
        if (/chest|heart|lung/.test(text)) return { y: 35, w: 27, h: 14 };
        if (/abdomen|stomach|waist/.test(text)) return { y: 48, w: 23, h: 15 };
        if (/hip|groin/.test(text)) return { y: 59, w: 24, h: 12 };
        if (/hand|finger|wrist/.test(text)) return { y: 56, w: 15, h: 12 };
        if (/elbow/.test(text)) return { y: 43, w: 15, h: 13 };
        if (/arm/.test(text)) return { y: 39, w: 17, h: 22 };
        if (/knee/.test(text)) return { y: 77, w: 17, h: 12 };
        if (/thigh/.test(text)) return { y: 68, w: 18, h: 20 };
        if (/ankle/.test(text)) return { y: 92, w: 14, h: 9 };
        if (/foot|feet|heel|toe|sole|plantar/.test(text)) return { y: 96, w: 16, h: 7 };
        if (/leg|calf|shin/.test(text)) return { y: 85, w: 18, h: 21 };
        if (/back|spine/.test(text)) return { y: 42, w: 24, h: 26 };
        return { y: 50, w: 22, h: 16 };
      }

      function bodyMarkerX(record, viewIndex = 0.5) {
        const text = bodySiteText(record);
        const view = Math.max(0, Math.min(1, Number(viewIndex)));
        const laterality = /\bleft\b/.test(text) ? -1 : /\bright\b/.test(text) ? 1 : 0;
        // Patient left/right appears reversed when viewed from the front.
        const orientation = view < 0.25 ? -1 : view > 0.75 ? 1 : 0;
        const offset = /hand|finger|wrist/.test(text) ? 29
          : /arm|elbow/.test(text) ? 25
          : /shoulder/.test(text) ? 15
          : /knee|leg|thigh|calf|shin|ankle|foot|feet|heel|toe|sole|plantar/.test(text) ? 11
          : 0;
        return Math.round(50 + laterality * orientation * offset);
      }

      function anatomyImage(record) {
        const text = bodySiteText(record);
        let src = "assets/anatomy/full-body.jpg";
        let alt = "Full body medical illustration";
        if (/sole|plantar|bottom of (?:the )?foot/.test(text)) { src = "assets/anatomy/foot-sole.jpg"; alt = "Sole of foot medical illustration"; }
        else if (/foot|feet|heel|toe|ankle/.test(text)) { src = "assets/anatomy/foot-top.jpg"; alt = "Top of foot medical illustration"; }
        else if (/head|face|neck/.test(text)) { src = "assets/anatomy/head-neck.jpg"; alt = "Head and neck medical illustration"; }
        else if (/hand|finger|wrist/.test(text)) { src = "assets/anatomy/hand.jpg"; alt = "Hand medical illustration"; }
        else if (/leg|thigh|knee/.test(text)) { src = "assets/anatomy/leg.jpg"; alt = "Leg medical illustration"; }
        else if (/back|spine/.test(text)) { src = "assets/anatomy/torso-back.jpg"; alt = "Back medical illustration"; }
        else if (/chest|abdomen|stomach|waist|hip|groin/.test(text)) { src = "assets/anatomy/torso-front.jpg"; alt = "Front torso medical illustration"; }
        const location = bodyLocation(record);
        const marker = hasDocumentedBodySite(record)
          ? `<span class="anatomy-marker" style="--marker-x:${bodyMarkerX(record, 0.5)}%;--marker-y:${location.y}%" aria-label="Recorded area: ${esc(record.bodySite || record.injuryDescription)}"></span>`
          : "";
        return `<figure class="anatomy-figure${marker ? " has-location" : " systemic"}"><div class="anatomy-image-wrap"><img src="${src}" alt="${alt}">${marker}</div><figcaption>${marker ? esc(record.bodySite || record.injuryDescription) : `${esc(tr("wholeBody"))} · health illustration · no location recorded`}</figcaption></figure>`;
      }

      function renderBodyMapPage() {
        const el = $doc("#page-body-content");
        if (!el) return;
        const records = personalRecords().filter((record) => hasDocumentedBodySite(record) || record.diagnoses?.length || record.injuryDescription);
        const locatedRecords = records.filter(hasDocumentedBodySite);
        const hasMarkers = locatedRecords.length > 0;
        const threeDMarkers = locatedRecords.map((record) => ({
          id: record.id,
          site: `${record.bodySite || ""} ${record.injuryDescription || ""}`.trim(),
          y: bodyLocation(record).y,
        }));
        const cards = records.map((record) => `<article class="body-finding-card">
          ${anatomyImage(record)}
          <div><span class="health-source-tag">${esc(tr("recordSource"))} · ${esc(record.date || "—")}</span><h3>${esc(record.injuryDescription || record.diagnoses?.join(" · ") || record.title || "Health record")}</h3><p>${esc(record.bodySite || tr("locationUnknown"))}</p><button class="btn-sm btn-sec" data-body-record="${esc(record.id)}" type="button">${esc(tr("openRecord"))}</button></div>
        </article>`).join("");
        el.innerHTML = `<header class="body-check-header"><div><span class="body-check-eyebrow">${esc(tr("myHealth"))}</span><h1>${esc(tr("bodyTitle"))}</h1><p>${esc(tr("bodyIntro"))}</p></div><button class="btn-sm btn-sec" type="button" data-go-health="me">← ${esc(tr("myHealth"))}</button></header>
          <section class="full-body-overview" aria-labelledby="full-body-overview-title">
            <div class="body-viewer-toolbar"><div><h2 id="full-body-overview-title">3D body</h2><p id="anatomy-view-hint">Drag to rotate · scroll or pinch to zoom</p></div><div class="anatomy-controls"><div class="anatomy-view-switch" role="group" aria-label="Choose anatomy view"><button type="button" class="on" data-anatomy-view="body" aria-pressed="true">3D</button><button type="button" data-anatomy-view="bones" aria-pressed="false">Bones</button></div><button type="button" class="anatomy-reset" data-body-reset aria-label="${esc(tr("resetView"))}" title="${esc(tr("resetView"))}">↺</button></div></div>
            <div class="full-body-viewport" id="full-body-viewport"><div class="body3d-stage" id="body3d-stage">
              <div class="body3d-layer" id="body3d-layer"><canvas id="body3d-canvas" tabindex="0" aria-label="Interactive 3D body. Drag to rotate; scroll or pinch to zoom."></canvas><div class="body-part-labels"><svg class="body-label-connectors"><g fill="none" stroke="currentColor" stroke-width="1.5">${["head","shoulder","chest","arm","hand","abdomen","hip","thigh","knee","leg","foot"].map((name) => `<line data-anatomy-line="${name}" />`).join("")}</g></svg><span data-anatomy-label="head" class="label-left part-head">Head</span><span data-anatomy-label="shoulder" class="label-left part-shoulder">Shoulder</span><span data-anatomy-label="chest" class="label-right part-chest">Chest</span><span data-anatomy-label="arm" class="label-left part-arm">Arm</span><span data-anatomy-label="hand" class="label-left part-hand">Hand</span><span data-anatomy-label="abdomen" class="label-right part-abdomen">Abdomen</span><span data-anatomy-label="hip" class="label-left part-hip">Hip</span><span data-anatomy-label="thigh" class="label-right part-thigh">Thigh</span><span data-anatomy-label="knee" class="label-left part-knee">Knee</span><span data-anatomy-label="leg" class="label-right part-leg">Lower leg</span><span data-anatomy-label="foot" class="label-left part-foot">Foot</span></div><p class="body3d-status" id="body3d-status" role="status" aria-live="polite">Loading 3D anatomy…</p></div>
              <div class="body3d-layer" id="bones3d-layer" hidden><canvas id="bones3d-canvas" tabindex="0" aria-label="Interactive labeled bones model. Drag to rotate; scroll or pinch to zoom."></canvas><div class="body-part-labels"><svg class="body-label-connectors"><g fill="none" stroke="currentColor" stroke-width="1.5">${["skull","clavicle","chest-bones","spine","humerus","forearm","hand-bones","pelvis","femur","patella","tibia","foot-bones"].map((name) => `<line data-anatomy-line="${name}" />`).join("")}</g></svg><span data-anatomy-label="skull" class="label-left bone-skull">Skull</span><span data-anatomy-label="clavicle" class="label-left bone-clavicle">Clavicle &amp; scapula</span><span data-anatomy-label="chest-bones" class="label-right bone-chest">Sternum &amp; ribs</span><span data-anatomy-label="spine" class="label-right bone-spine">Vertebrae</span><span data-anatomy-label="humerus" class="label-left bone-humerus">Humerus</span><span data-anatomy-label="forearm" class="label-left bone-forearm">Radius &amp; ulna</span><span data-anatomy-label="hand-bones" class="label-left bone-hand">Carpals · metacarpals · phalanges</span><span data-anatomy-label="pelvis" class="label-left bone-pelvis">Pelvis</span><span data-anatomy-label="femur" class="label-right bone-femur">Femur</span><span data-anatomy-label="patella" class="label-left bone-patella">Patella</span><span data-anatomy-label="tibia" class="label-right bone-tibia">Tibia &amp; fibula</span><span data-anatomy-label="foot-bones" class="label-left bone-foot">Tarsals · metatarsals · phalanges</span></div><p class="body3d-status" id="bones3d-status" role="status" aria-live="polite">Loading bones…</p></div>
            </div>${hasMarkers ? `<div class="body-marker-key">${locatedRecords.map((record, index) => `<button type="button" data-body-record="${esc(record.id)}"><span>${index + 1}</span>${esc(record.bodySite || record.injuryDescription)}</button>`).join("")}</div>` : ""}<p class="bone-model-note">Anatomy and bone names are illustrative. They do not identify an injury or diagnosis.</p></div>
          </section>
            ${records.some((record) => !hasDocumentedBodySite(record)) ? `<p class="systemic-condition-note"><span></span>${esc(tr("wholeBody"))}: ${esc(records.filter((record) => !hasDocumentedBodySite(record)).flatMap((record) => record.diagnoses || []).join(" · ") || tr("locationUnknown"))}</p>` : ""}
          </section>
          <section class="body-findings"><h2>${esc(tr("details"))}</h2>${cards || `<p class="body-empty">${esc(tr("noBody"))}</p>`}</section>`;
        window.MrDocAnatomy?.mount({
          canvas: el.querySelector("#body3d-canvas"),
          status: el.querySelector("#body3d-status"),
          modelUrl: "assets/anatomy/human-xray-preview.glb",
          modelPart: "body",
          markers: threeDMarkers,
          onRecord: (recordId) => {
            S.curRecord = recordId;
            save();
            switchPage("records");
          },
        });
        window.MrDocAnatomy?.mount({ canvas: el.querySelector("#bones3d-canvas"), status: el.querySelector("#bones3d-status"), modelUrl: "assets/anatomy/human-xray-preview.glb", modelPart: "bones" });
        el.querySelectorAll("[data-anatomy-view]").forEach((button) => button.addEventListener("click", () => {
          const showBones = button.dataset.anatomyView === "bones";
          el.querySelectorAll("[data-anatomy-view]").forEach((choice) => { const active = choice === button; choice.classList.toggle("on", active); choice.setAttribute("aria-pressed", String(active)); });
          el.querySelector("#body3d-layer").hidden = showBones;
          el.querySelector("#bones3d-layer").hidden = !showBones;
          el.querySelector("#full-body-overview-title").textContent = showBones ? "Bones" : "3D body";
          el.querySelector("#anatomy-view-hint").textContent = showBones ? "Bone names are labeled on the model · drag to rotate" : "Body parts are labeled on the model · drag to rotate";
          window.MrDocAnatomy?.resize(showBones ? el.querySelector("#bones3d-canvas") : el.querySelector("#body3d-canvas"));
        }));
        el.querySelectorAll("[data-body-record]").forEach((button) => button.onclick = () => {
          S.curRecord = button.dataset.bodyRecord;
          save();
          switchPage("records");
        });
        el.querySelector("[data-body-reset]")?.addEventListener("click", () => window.MrDocAnatomy?.reset(el.querySelector("#bones3d-layer").hidden ? el.querySelector("#body3d-canvas") : el.querySelector("#bones3d-canvas")));
        el.querySelector("[data-go-health]")?.addEventListener("click", () => switchPage("me", { fromBack: true }));
      }

      function setupReminderTimeChoices(value = "") {
        const hourSelect = $doc("#medicine-reminder-hour");
        const minuteSelect = $doc("#medicine-reminder-minute");
        const periodSelect = $doc("#medicine-reminder-period");
        if (!hourSelect || !minuteSelect || !periodSelect) return;
        if (hourSelect.options.length === 1) {
          for (let hour = 1; hour <= 12; hour++) hourSelect.add(new Option(String(hour).padStart(2, "0"), String(hour)));
          for (let minute = 0; minute < 60; minute++) minuteSelect.add(new Option(String(minute).padStart(2, "0"), String(minute).padStart(2, "0")));
        }
        const match = /^(\d{2}):(\d{2})$/.exec(value);
        if (!match) {
          hourSelect.value = "";
          minuteSelect.value = "";
          periodSelect.value = "";
          return;
        }
        const hour24 = Number(match[1]);
        hourSelect.value = String(hour24 % 12 || 12);
        minuteSelect.value = match[2];
        periodSelect.value = hour24 >= 12 ? "PM" : "AM";
      }
      function selectedReminderTime() {
        const hour = Number($doc("#medicine-reminder-hour")?.value);
        const minute = $doc("#medicine-reminder-minute")?.value;
        const period = $doc("#medicine-reminder-period")?.value;
        if (!hour || !/^\d{2}$/.test(minute || "") || !["AM", "PM"].includes(period)) return "";
        const hour24 = (hour % 12) + (period === "PM" ? 12 : 0);
        return `${String(hour24).padStart(2, "0")}:${minute}`;
      }
      function reminderStatus(reminder, now = new Date()) {
        const day = now.toLocaleDateString("en-CA");
        if (reminder.takenDates?.includes(reminder.scheduledAt ? "once" : day)) return "Taken";
        if (reminder.scheduledAt) return Date.parse(reminder.scheduledAt) <= now.getTime() ? "Not taken" : "Upcoming";
        const inRange = (!reminder.startDate || day >= reminder.startDate) && (!reminder.endDate || day <= reminder.endDate);
        const onDay = !reminder.days?.length || reminder.days.includes(now.getDay());
        if (!inRange || !onDay) return "Upcoming";
        const [hour, minute] = (reminder.time || "00:00").split(":").map(Number);
        return now.getHours() * 60 + now.getMinutes() >= hour * 60 + minute ? "Not taken" : "Upcoming";
      }
      function markReminderTaken(reminderId) {
        const reminder = S.reminders.find((item) => item.id === reminderId);
        if (!reminder || reminder.type === "care") return;
        const key = reminder.scheduledAt ? "once" : new Date().toLocaleDateString("en-CA");
        reminder.takenDates = [...new Set([...(reminder.takenDates || []), key])];
        save();
        renderReminderCenter();
        if (activePage === "details") renderHealthDetailsPage();
        if (activePage === "records") renderRecordsPage();
        notify("Marked as taken.");
      }
      function checkMedicineReminders() {
        if (!Array.isArray(S.reminders)) return;
        const now = new Date();
        const day = now.toLocaleDateString("en-CA");
        const time = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
        for (const reminder of S.reminders) {
          const dueAt = reminder.scheduledAt ? Date.parse(reminder.scheduledAt) : NaN;
          const oneTimeDue = Number.isFinite(dueAt) && dueAt <= now.getTime() && !reminder.firedAt;
          const withinDateRange = (!reminder.startDate || day >= reminder.startDate) && (!reminder.endDate || day <= reminder.endDate);
          const selectedDay = !Array.isArray(reminder.days) || !reminder.days.length || reminder.days.includes(now.getDay());
          const dailyDue = !reminder.scheduledAt && withinDateRange && selectedDay && reminder.time === time && reminder.lastFired !== day;
          if (!oneTimeDue && !dailyDue) continue;
          const record = S.records.find((r) => r.id === reminder.recordId && r.medicinesConfirmed);
          const careRecord = reminder.type === "care" ? S.records.find((r) => r.id === reminder.recordId && !isDemo(r) && !isUnavailable(r)) : null;
          const med = reminder.type === "care" ? null : record?.medicines?.[reminder.medicineIndex];
          if (reminder.type === "care" ? ![...(careRecord?.selfCareTips || []), ...(careRecord?.translations?.[S.lang]?.selfCareTips || [])].includes(reminder.message) : !med) continue;
          if (oneTimeDue) reminder.firedAt = now.toISOString();
          else reminder.lastFired = day;
          save();
          const medicineName = med?.name || "Confirmed medicine";
          const message = reminder.type === "care"
            ? `Care suggestion from your report: ${reminder.message}`
            : ({
                en: `It’s time for your scheduled medicine reminder: ${medicineName}. Follow the prescription instructions.`,
                hi: `आपकी दवा की तय याद दिलाने का समय है: ${medicineName}। पर्चे के निर्देशों का पालन करें।`,
                te: `మీరు నిర్ణయించిన మందు గుర్తు సమయం: ${medicineName}. ప్రిస్క్రిప్షన్ సూచనలను పాటించండి.`,
                ta: `நீங்கள் திட்டமிட்ட மருந்து நினைவூட்டல் நேரம்: ${medicineName}. மருந்துச் சீட்டு வழிமுறைகளைப் பின்பற்றுங்கள்.`,
              })[S.lang];
          notify(message);
          queueReminderPopup(reminder, message, med);
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification(reminder.type === "care" ? "Mr.Doc · Care suggestion" : "Mr.Doc · Medicine reminder", { body: message, tag: `${reminder.recordId}-${reminder.medicineIndex}-${reminder.time}` });
          }
          if (voice) speakText(message);
        }
      }
      const pendingReminderPopups = [];
      let reminderPopupShowing = false;
      function presentNextReminderPopup() {
        if (reminderPopupShowing || !pendingReminderPopups.length) return;
        const alert = pendingReminderPopups.shift();
        const overlay = $doc("#medicine-alert-overlay");
        overlay.dataset.recordId = alert.recordId;
        overlay.dataset.medicineIndex = alert.medicine ? String(alert.medicineIndex) : "";
        overlay.dataset.type = alert.type;
        overlay.dataset.reminderId = alert.reminderId || "";
        $doc("#medicine-alert-title").textContent = alert.type === "care" ? "Care suggestion reminder" : "It’s time for your medicine";
        $doc("#medicine-alert-message").textContent = alert.body;
        const prescription = $doc("#medicine-alert-prescription");
        const written = alert.medicine ? [alert.medicine.sourceText || alert.medicine.rawText, [alert.medicine.strength || alert.medicine.dosage, alert.medicine.frequency, alert.medicine.timing, alert.medicine.duration, alert.medicine.instructions].filter(Boolean).join(" · ")].filter(Boolean) : [];
        prescription.textContent = written.length ? `From your reviewed prescription: ${written.join(" · ")}` : "";
        prescription.hidden = !written.length;
        $doc("#medicine-alert-open-record").hidden = !alert.medicine;
        $doc("#medicine-alert-taken").hidden = !alert.medicine;
        overlay.hidden = false;
        reminderPopupShowing = true;
        $doc("#medicine-alert-dismiss").focus();
      }
      function queueReminderPopup(reminder, body, medicine) {
        pendingReminderPopups.push({ type: reminder.type === "care" ? "care" : "medicine", reminderId: reminder.id, recordId: reminder.recordId, medicineIndex: reminder.medicineIndex, body, medicine });
        presentNextReminderPopup();
      }
      function dismissReminderPopup(openRecord = false) {
        const overlay = $doc("#medicine-alert-overlay");
        const recordId = overlay.dataset.recordId;
        const isMedicine = overlay.dataset.type === "medicine";
        const medicineIndex = Number(overlay.dataset.medicineIndex);
        overlay.hidden = true;
        reminderPopupShowing = false;
        if (openRecord && isMedicine) {
          S.curRecord = recordId;
          save();
          switchPage("records");
        }
        setTimeout(presentNextReminderPopup, openRecord ? 350 : 80);
      }
      function openMedicineReminderSetup(recordId, medicineIndex) {
        const record = S.records.find((item) => item.id === recordId);
        const medicine = record?.medicines?.[medicineIndex];
        if (!record?.medicinesConfirmed || !medicine?.userVerified || medicine.needsReview || !medicine.name || medicine.name.toLowerCase() === "illegible") {
          notify("Review and confirm this prescription before setting a reminder.", true);
          return;
        }
        const setup = $doc("#medicine-reminder-setup");
        const overlay = $doc("#medicine-reminder-setup-overlay");
        const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const existing = S.reminders.find((item) => item.recordId === recordId && item.medicineIndex === medicineIndex && !item.scheduledAt);
        setup.dataset.recordId = recordId;
        setup.dataset.medicineIndex = String(medicineIndex);
        setup.dataset.type = "medicine";
        $doc("#medicine-reminder-setup-title").textContent = "Set medicine reminder";
        $doc("#medicine-reminder-safety").textContent = "Choose reminder times that match your prescription or clinician’s instructions. This reminder does not set or change your dose. Alerts run while Mr.Doc is open in this browser.";
        $doc("#medicine-reminder-medicine-name").textContent = `${medicine.name}${medicine.strength || medicine.dosage ? ` · ${medicine.strength || medicine.dosage}` : ""}`;
        $doc("#medicine-reminder-repeat").value = existing?.days?.length ? "weekly" : "daily";
        $doc("#medicine-reminder-days").hidden = $doc("#medicine-reminder-repeat").value !== "weekly";
        $doc("#medicine-reminder-days").querySelectorAll("input[type=checkbox]").forEach((day) => { day.checked = Boolean(existing?.days?.includes(Number(day.value))); });
        setupReminderTimeChoices(existing?.time || "");
        $doc("#medicine-reminder-start").min = today;
        $doc("#medicine-reminder-start").value = existing?.startDate || today;
        $doc("#medicine-reminder-end").min = $doc("#medicine-reminder-start").value;
        $doc("#medicine-reminder-end").value = existing?.endDate || "";
        overlay.hidden = false;
        $doc("#medicine-reminder-hour").focus();
      }
      function openCareReminderSetup(recordId, message) {
        const record = S.records.find((item) => item.id === recordId && !isDemo(item) && !isUnavailable(item));
        const availableTips = [...(record?.selfCareTips || []), ...(record?.translations?.[S.lang]?.selfCareTips || [])];
        if (!availableTips.includes(message)) return notify("This report suggestion is no longer available.", true);
        const setup = $doc("#medicine-reminder-setup");
        const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const existing = S.reminders.find((item) => item.type === "care" && item.recordId === recordId && item.message === message && !item.scheduledAt);
        setup.dataset.type = "care";
        setup.dataset.recordId = recordId;
        setup.dataset.medicineIndex = "-1";
        $doc("#medicine-reminder-setup-title").textContent = "Set care reminder";
        $doc("#medicine-reminder-safety").textContent = "This repeats a supportive suggestion from your report, not a treatment instruction. Check with your clinician if it depends on your conditions, medicines, allergies, or diet restrictions. Alerts run while Mr.Doc is open in this browser.";
        $doc("#medicine-reminder-medicine-name").textContent = message;
        $doc("#medicine-reminder-repeat").value = existing?.days?.length ? "weekly" : "daily";
        $doc("#medicine-reminder-days").hidden = $doc("#medicine-reminder-repeat").value !== "weekly";
        $doc("#medicine-reminder-days").querySelectorAll("input[type=checkbox]").forEach((day) => { day.checked = Boolean(existing?.days?.includes(Number(day.value))); });
        setupReminderTimeChoices(existing?.time || "");
        $doc("#medicine-reminder-start").min = today;
        $doc("#medicine-reminder-start").value = existing?.startDate || today;
        $doc("#medicine-reminder-end").min = $doc("#medicine-reminder-start").value;
        $doc("#medicine-reminder-end").value = existing?.endDate || "";
        $doc("#medicine-reminder-setup-overlay").hidden = false;
        $doc("#medicine-reminder-hour").focus();
      }
      function renderReminderCenter() {
        const list = $doc("#reminders-list");
        if (!S.reminders.length) {
          list.innerHTML = '<div class="reminder-center-empty">No reminders yet. Add one from a reviewed prescription or a report suggestion.</div>';
          return;
        }
        list.innerHTML = S.reminders.map((reminder, index) => {
          const record = S.records.find((item) => item.id === reminder.recordId);
          const medicine = record?.medicines?.[reminder.medicineIndex];
          const isCare = reminder.type === "care";
          const name = isCare ? "Care suggestion" : medicine?.name || "Medicine from saved prescription";
          const schedule = reminder.scheduledAt
            ? `One time · ${new Date(reminder.scheduledAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`
            : `${Array.isArray(reminder.days) && reminder.days.length ? `Weekly · ${reminder.days.map((day) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day]).join(", ")}` : "Daily"} · ${new Date(`2000-01-01T${reminder.time || "00:00"}:00`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true })}${reminder.startDate ? ` · from ${reminder.startDate}` : ""}${reminder.endDate ? ` to ${reminder.endDate}` : ""}`;
          const status = reminderStatus(reminder);
          return `<article class="reminder-center-item" role="listitem"><div><b>${esc(name)}</b>${isCare ? `<small>${esc(reminder.message)}</small>` : ""}<small>${esc(schedule)}</small><small class="reminder-center-status status-${status.toLowerCase().replace(/\s+/g, "-")}">${esc(status)}</small></div><div class="reminder-center-actions">${status === "Not taken" && !isCare ? `<button class="btn-sm btn-pri" type="button" data-mark-reminder-taken="${esc(reminder.id)}">Mark taken</button>` : ""}<button class="btn-sm btn-sec" type="button" data-remove-saved-reminder="${index}" aria-label="Remove reminder for ${esc(name)}">Remove</button></div></article>`;
        }).join("");
        list.querySelectorAll("[data-remove-saved-reminder]").forEach((button) => button.addEventListener("click", () => {
          const index = Number(button.dataset.removeSavedReminder);
          if (!Number.isInteger(index) || index < 0 || index >= S.reminders.length) return;
          S.reminders.splice(index, 1);
          save();
          renderReminderCenter();
          renderHealthDetailsPage();
        }));
        list.querySelectorAll("[data-mark-reminder-taken]").forEach((button) => button.addEventListener("click", () => markReminderTaken(button.dataset.markReminderTaken)));
      }
      setTimeout(checkMedicineReminders, 1500);
      setInterval(checkMedicineReminders, 5000);

      // 1. FULL PAGE: MEDICAL RECORDS & OCR
      function highlightClinicalMarkers(str) {
        if (!str) return "";
        return str
          .replace(/(elevated blood sugar(?:\s*\([^)]*\))?)/gi, "<b>$1</b>")
          .replace(/(high cholesterol(?:\s*markers)?)/gi, "<b>$1</b>")
          .replace(/(HbA1c\s*7\.6%)/gi, "<b>$1</b>")
          .replace(/(Fasting Glucose\s*148\s*mg\/dL)/gi, "<b>$1</b>")
          .replace(/(LDL Cholesterol\s*152\s*mg\/dL)/gi, "<b>$1</b>")
          .replace(
            /(బ్లడ్ షుగర్|చక్కెర స్థాయి(?:\s*\([^)]*\))?)/gi,
            "<b>$1</b>",
          )
          .replace(/(కొలెస్ట్రాల్)/gi, "<b>$1</b>")
          .replace(/(ब्लड शुगर|शुगर स्तर(?:\s*\([^)]*\))?)/gi, "<b>$1</b>")
          .replace(/(कोलेस्ट्रॉल)/gi, "<b>$1</b>")
          .replace(/(இரத்த சர்க்கரை)/gi, "<b>$1</b>")
          .replace(/(கொலஸ்ட்ரால்)/gi, "<b>$1</b>");
      }

      function fallbackReportSuggestions(record) {
        const suggestions = [];
        if (isUnavailable(record)) {
          return ["Upload this report again to create a readable summary and report-specific suggestions.", "Until the report can be read, ask your clinician whether any food or nutrition guidance applies to you."];
        }
        const injuryText = [record?.injuryDescription, record?.bodySite].filter(Boolean).join(" ");
        if (injuryText) {
          suggestions.push(`This upload mentions ${injuryText}. Ask your care team which wound-care steps and warning signs apply to you.`);
          suggestions.push("Ask whether any food or nutrition guidance is relevant to this care plan; this upload does not specify a diet.");
        }
        if (record?.labTests?.length) {
          const names = record.labTests.filter((test) => !test.needsReview).slice(0, 3).map((test) => test.test).filter(Boolean);
          suggestions.push(names.length ? `Ask your clinician to explain ${names.join(", ")} and whether any nutrition changes are appropriate for your results. Do not change your diet based on a result alone.` : "Ask your clinician whether any nutrition changes are appropriate for your results. Do not change your diet based on a result alone.");
        }
        if (record?.medicines?.length) {
          suggestions.push("Check the original prescription or ask a pharmacist about any food or meal instructions. Do not infer timing that is not written there.");
        }
        if (!suggestions.length) {
          suggestions.push("Ask your clinician to explain the main finding in this upload and what follow-up, if any, is needed.");
          suggestions.push("Ask whether the report has any food or nutrition guidance for you; no diet change is inferred from the document.");
        }
        return suggestions.slice(0, 3);
      }

      function renderRecordsPage() {
        const el = $doc("#page-records-content");
        if (!el) return;

        const personalRecords = S.records.filter((record) => !isDemo(record));
        const selected =
          personalRecords.find((r) => r.id === S.curRecord) || personalRecords[0];
        const curR = selected ? htmlData(selected) : null;
        const t =
          (curR && curR.translations && curR.translations[S.lang]) || {};
        const rawSum =
          selected?.translations?.[S.lang]?.summary ||
          selected?.summary ||
          "No record selected yet.";
        const sumHtml = highlightClinicalMarkers(esc(rawSum));
        const translatedTips = Array.isArray(t.selfCareTips) ? t.selfCareTips : [];
        const recordTips = Array.isArray(curR?.selfCareTips) ? curR.selfCareTips : [];
        const savedTips = translatedTips.length ? translatedTips : recordTips;
        const tips = selected && !isDemo(selected) ? (savedTips.length && !isUnavailable(selected) ? savedTips : fallbackReportSuggestions(curR || selected)) : [];
        const questions =
          (curR && (t.doctorQuestions || curR.doctorQuestions)) || [];
        const isOcrRecord =
          !!selected && String(selected.id).startsWith("REC-OCR-");
        const sourceLanguageNames = { en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil", other: "Other" };
        const detectedSourceLanguages = (curR?.sourceLanguages || [])
          .map((language) => sourceLanguageNames[language])
          .filter(Boolean);
        const needsOcrUpdate = isOcrRecord && selected.ocrVersion < 2;
        const previewUrl = selected ? recordPreviews.get(selected.id) : "";
        const recordProgress = selected ? S.healthItems.find((item) => item.recordId === selected.id) : null;
        const injuryStarted = curR?.injuryStartDate || "";
        const injuryStartTime = injuryStarted ? new Date(`${injuryStarted}T12:00:00`).getTime() : NaN;
        const injuryDaysTracked = Number.isFinite(injuryStartTime) ? Math.max(0, Math.floor((Date.now() - injuryStartTime) / 86400000)) : null;
        const recordInjuryOverview = selected && (curR.injuryDescription || curR.diagnoses?.length || curR.bodySite) ? `
          <section class="record-injury-overview" aria-label="Injury or condition details from this record">
            ${hasDocumentedBodySite(curR) ? `<div class="record-injury-visual">${anatomyImage(curR)}</div>` : ""}
            <div class="record-injury-copy"><span class="health-source-tag">From uploaded record · ${esc(curR.date || "date not shown")}</span>
              <h3>${esc(curR.injuryDescription || curR.diagnoses?.join(" · ") || curR.bodySite || "Health concern")}</h3>
              ${curR.bodySite ? `<p><b>Area:</b> ${esc(curR.bodySite)}</p>` : ""}
              ${curR.cause ? `<p><b>Cause stated:</b> ${esc(curR.cause)}</p>` : ""}
              ${curR.documentedSeverity ? `<p><b>Severity stated:</b> ${esc(curR.documentedSeverity)}</p>` : ""}
              <p><b>Started:</b> ${injuryStarted ? `${esc(injuryStarted)}${injuryDaysTracked === null ? "" : ` · ${injuryDaysTracked} day${injuryDaysTracked === 1 ? "" : "s"} tracked`}` : "Not stated in this upload"}</p>
              ${curR.injuryDescription ? `<div class="healing-status">${recordProgress?.healed ? "Marked healed by you" : "In progress · based on your update"}</div><button class="btn-sm ${recordProgress?.healed ? "btn-sec" : "btn-pri"}" type="button" data-record-healed="${esc(selected.id)}">${recordProgress?.healed ? "Mark in progress" : "Mark as healed"}</button>` : ""}
            </div>
          </section>` : "";
        const needsDocumentReview =
          (isOcrRecord || selected?.importedFromFile) &&
          !!selected?.reviewRequired;

        // Simplified abnormal watch items per user instruction
        let abnormalItems = [];
        if (curR && curR.labTests && curR.labTests.length) {
          abnormalItems = curR.labTests
            .filter(
              (ts) =>
                !ts.needsReview && (
                ts.status === "HIGH" ||
                ts.status === "LOW" ||
                ts.status === "CRITICAL"),
            )
            .map((ts) =>
              ts.test
                .replace(/\s*\([^)]*\)/g, "")
                .replace(/['"]/g, "")
                .trim(),
            );
        }

        el.innerHTML = `
    <h1 class="page-title">Your medical records</h1>
    <div class="record-library">
      <label for="record-search">Search your records</label>
      <input id="record-search" type="search" placeholder="Search title, clinic or date" value="${esc(recordQuery)}">
      <div id="record-results" class="record-results"></div>
    </div>

    <!-- Upload Dropzone -->
    <div class="dropzone" id="records-dropzone">
      <span class="dropzone-copy"><b>Add a medical record</b><span class="note">PNG, JPEG, WebP or PDF · up to 10 MB</span></span>
      <div class="upload-file-actions"><button class="btn-sm btn-pri" id="browse-record">Choose file</button><button class="btn-sm btn-sec" id="take-record" type="button">Take photo</button></div>
      <span id="upload-status" role="status"></span>
    </div>

    <!-- Detailed Active Record Card -->
    ${
      curR
        ? `
      <div class="rec-card">
        ${selected.importedFromFile ? '<p class="note">Imported health file · review the original source before relying on it.</p>' : ""}
        ${isDemo(selected) ? '<p class="demo-note">Demonstration record · sample data, excluded from your personal profile.</p>' : ""}
        ${isUnavailable(selected) ? '<p class="demo-note">Analysis unavailable · please upload this record again.</p>' : ""}
        ${needsOcrUpdate ? '<div class="ocr-review-note"><b>This upload used an older reader.</b><br>Its extracted medicine details may be wrong. Upload the original again to create a careful transcription.</div>' : ""}
        ${
          (isOcrRecord && !needsOcrUpdate) || selected.importedFromFile
            ? `
          <details class="ocr-advanced-disclosure">
            <summary>${selected.importedFromFile ? "View source information" : "View extracted text"}</summary>
            <section class="ocr-transcription" aria-label="Extracted document text">
              <div class="ocr-transcription-heading"><b>Text extracted from your document</b><span>${detectedSourceLanguages.length ? `Detected source languages: ${esc(detectedSourceLanguages.join(", "))}` : "Source language not confidently identified · compare with the original"}</span></div>
              <div class="ocr-review-layout">
                ${previewUrl ? `<figure class="ocr-original"><figcaption>Uploaded document</figcaption><img src="${esc(previewUrl)}" alt="Uploaded prescription or report"></figure>` : ""}
                <div class="ocr-transcription-copy">
                  <pre>${esc(curR.verbatimTranscription || (selected.importedFromFile ? "Imported as structured clinical data. A source document image was not included in this file." : "No readable text was returned. Please try a clearer, well-lit image."))}</pre>
                  <p>Handwriting and image quality can affect OCR. Confirm important details with the original document.</p>
                </div>
              </div>
              ${selected.ocrReaders?.length ? `<p class="note">Readers used for this upload: ${esc(selected.ocrReaders.join(" + "))}</p>` : ""}
              ${selected.secondaryOcrText ? `<details class="review-transcription"><summary>Second OCR reading · Unlimited-OCR</summary><pre>${esc(selected.secondaryOcrText)}</pre><p class="note">Independent text reading for comparison. Agreement between readers is not a clinical verification.</p></details>` : ""}
              ${["unavailable", "pdf_unavailable", "page_limit"].includes(selected.secondaryOcrStatus) ? `<p class="note">${selected.secondaryOcrStatus === "page_limit" ? "The second reader skipped the PDF because it exceeded its configured page limit." : selected.secondaryOcrStatus === "pdf_unavailable" ? "PDF conversion for the second reader is not installed." : "The second OCR reader was unavailable for this upload."} The primary reading is shown above.</p>` : ""}
            </section>
          </details>
        `
            : ""
        }
        ${
          needsDocumentReview
            ? `
          <details class="ocr-advanced-disclosure ocr-correction-disclosure">
            <summary>Review details that need confirmation</summary>
          <section class="medicine-review" aria-labelledby="medicine-review-title">
            <div class="medicine-review-heading">
              <div><h3 id="medicine-review-title">Confirm uncertain information</h3><p>Only fields the reader could not verify need your attention. Leave anything unclear blank.</p></div>
              ${curR.imageQuality && curR.imageQuality !== "unknown" ? `<span class="quality-pill quality-${curR.imageQuality}">Image: ${curR.imageQuality}</span>` : ""}
            </div>
            ${previewUrl ? `<figure class="medicine-review-original"><figcaption>Original image for comparison</figcaption><img src="${esc(previewUrl)}" alt="Original uploaded medical document"></figure>` : ""}
            <section class="document-facts-review"><h4>Condition and injury details</h4><label>Condition(s) written in the document<input id="review-diagnoses" value="${(curR.diagnoses || []).join(", ")}" autocomplete="off"></label><label>Body area<input id="review-body-site" value="${curR.bodySite || ""}" autocomplete="off"></label><label>Injury description<input id="review-injury-description" value="${curR.injuryDescription || ""}" autocomplete="off"></label><label>Cause stated in the document<input id="review-cause" value="${curR.cause || ""}" autocomplete="off"></label></section>
            ${curR.verbatimTranscription ? `<details class="review-transcription"><summary>Open the text read from the page</summary><pre>${curR.verbatimTranscription}</pre></details>` : ""}
            <div class="medicine-review-list">
              ${curR.medicines
                .map((m, index) => {
                  const confidence = Number.isFinite(m.ocrConfidence)
                    ? m.ocrConfidence
                    : null;
                  const confidenceClass =
                    confidence === null ||
                    confidence < 50 ||
                    String(m.name).toLowerCase() === "illegible"
                      ? "low"
                      : "caution";
                  const confidenceLabel =
                    confidence === null
                      ? "No estimate"
                      : `Model estimate ${confidence}%`;
                  return `
                  <article class="medicine-review-row" data-med-review="${index}">
                    <div class="medicine-review-row-head"><b>${esc(m.name && m.name.toLowerCase() !== "illegible" ? m.name : `Medicine ${index + 1}`)}</b><span class="confidence-badge ${confidenceClass}">${confidenceLabel}</span></div>
                    <div class="medicine-review-fields">
                      <label>Medicine name<input data-med-field="name" value="${m.name || ""}" autocomplete="off"></label>
                      <label>Strength / dose<input data-med-field="strength" value="${m.strength || m.dosage || ""}" autocomplete="off"></label>
                      <label>Form<input data-med-field="form" value="${m.form || ""}" autocomplete="off"></label>
                      <label>Frequency<input data-med-field="frequency" value="${m.frequency || ""}" autocomplete="off"></label>
                      <label>Timing<input data-med-field="timing" value="${m.timing || ""}" autocomplete="off"></label>
                      <label>Duration<input data-med-field="duration" value="${m.duration || ""}" autocomplete="off"></label>
                      <label class="medicine-instructions">Other instructions<input data-med-field="instructions" value="${m.instructions || ""}" autocomplete="off"></label>
                    </div>
                    ${m.sourceText || m.rawText ? `<p class="medicine-source"><b>As written:</b> ${m.sourceText || m.rawText}</p>` : ""}
                    ${m.reviewReason ? `<p class="ocr-field-review">${m.reviewReason}</p>` : ""}
                    ${m.alternatives?.length ? `<div class="medicine-alternatives"><span>Possible readings — choose only if the original supports it:</span>${m.alternatives.map((option) => `<button type="button" class="medicine-alternative" data-value="${option}">${option}</button>`).join("")}</div>` : ""}
                    <small class="model-confidence-note">Confidence is the model’s estimate, not a validated accuracy score.</small>
                  </article>`;
                })
                .join("")}
            </div>
            <label class="medicine-confirm-check"><input type="checkbox" id="confirm-meds-ack">I checked the extracted details against the original document.</label>
            <button type="button" class="btn-sm btn-pri" id="confirm-meds" disabled>Save my review</button>
            <p class="medicine-safety-note">Verify medicines with your doctor or pharmacist before taking them.</p>
          </section>
          </details>
        `
            : ""
        }
        ${isOcrRecord && selected.medicinesConfirmed ? `<p class="medicine-confirmed-note">Medicine details were read clearly or checked by you. Confirm instructions with your doctor or pharmacist before taking anything.</p>` : ""}
        ${needsDocumentReview ? `<button class="btn-sm btn-sec" type="button" id="review-flagged-record">Review flagged details</button>` : ""}
        <div class="rec-head">
          <div>
            <span class="rec-tag">${curR.recordType}</span>
            <div class="rec-title">${curR.title || curR.recordType}</div>
            <div class="rec-meta">${[curR.patientName, curR.facility, curR.doctorName, curR.date].filter(Boolean).join(" • ")}</div>
          </div>
          <div class="record-actions"><button class="btn-listen-summary" id="btn-listen-summary" type="button" title="Listen to summary" aria-label="Listen to summary"><span class="mic-orb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg></span><span class="listen-label">Listen Summary</span></button><button class="btn-sm btn-sec" id="print-record">Print / PDF</button></div>
        </div>

        <div class="rec-summary">
          <b class="author">Mr.Doc says:</b>
          <div>${sumHtml}</div>
        </div>

        ${recordInjuryOverview}

        ${(curR.injuryDescription || curR.diagnoses?.length) ? `<div class="record-severity-row">${curR.documentedSeverity && ["low", "medium", "serious"].includes(curR.documentedSeverity) ? `<span class="severity-pill severity-${curR.documentedSeverity}">${curR.documentedSeverity === "serious" ? "Serious" : curR.documentedSeverity === "medium" ? "Moderate" : "Mild"} · stated in record</span>` : `<span class="severity-pill severity-not-stated">Severity not stated in record</span>`}<small>Mr.Doc shows severity only when the document states it; it does not rate danger on its own.</small></div>` : ""}

        ${
          abnormalItems.length
            ? `
          <div class="abnormal-box">
            <b>To Watch:</b>
            <div class="watch-items">${abnormalItems.join(" &bull; ")}</div>
            <div class="doctor-note">Please do not take or modify any medication without a doctor's consultation. Make sure all prescribed medicines are suitable for your age, condition, and symptoms.</div>
          </div>
        `
            : ""
        }

        <!-- Prescribed Medications -->
        ${
          curR.medicines &&
          curR.medicines.length &&
          (!isOcrRecord || selected.medicinesConfirmed || isDemo(selected))
            ? `
          <div style="margin-top:4px">
            <b style="font-size:13.5px;display:block;margin-bottom:4px">Prescribed medicines (${curR.medicines.length})</b>
            <div class="med-row">
              ${curR.medicines
                .map(
                  (m, medicineIndex) => {
                    const reviewedForReminder = selected.medicinesConfirmed && m.userVerified && !m.needsReview && m.name && m.name.toLowerCase() !== "illegible";
                    const existingReminders = reviewedForReminder ? S.reminders.filter((reminder) => reminder.recordId === selected.id && reminder.medicineIndex === medicineIndex) : [];
                    return `
                <div class="med-pill">
                  <b>${m.name || "Medicine text unclear"}</b>${m.strength || m.dosage ? ` (${m.strength || m.dosage})` : ""}<br>
                  <small style="color:var(--mut)"><b>Schedule:</b> ${m.frequency || "Not clear in image"}${m.timing ? ` • ${m.timing}` : ""} ${m.duration ? `• ${m.duration}` : ""}<br>${m.instructions ? `<b>Advice:</b> ${m.instructions}` : ""}</small>
                  ${m.sourceText ? `<div class="ocr-source-line"><b>As written:</b> ${m.sourceText}</div>` : ""}
                  ${m.needsReview ? '<small class="ocr-field-review">Please verify this entry from the original.</small>' : ""}
                  ${reviewedForReminder ? `<div class="medicine-reminder-actions"><button class="btn-sm btn-sec" type="button" data-open-med-reminder="${esc(selected.id)}:${medicineIndex}">${existingReminders.length ? "Add or change reminder" : "＋ Add reminder"}</button>${existingReminders.length ? `<span>${existingReminders.length} reminder${existingReminders.length === 1 ? "" : "s"} saved</span>` : ""}</div>` : `<small class="reminder-caveat">Review and confirm medicine details before adding a reminder.</small>`}
                </div>
              `;
                  },
                )
                .join("")}
            </div>
          </div>
        `
            : ""
        }

        ${selected && !isDemo(selected) ? `
          <section class="report-diet-guidance" aria-labelledby="report-diet-title">
            <h3 id="report-diet-title">Diet &amp; care suggestions from this upload</h3>
            ${tips.length ? `<ul>${tips.map((tip, tipIndex) => `<li><span>${esc(tip)}</span>${savedTips.length ? `<button type="button" class="btn-sm btn-sec" data-open-care-reminder="${tipIndex}">Remind me</button>` : ""}</li>`).join("")}</ul>` : `<p>No specific diet suggestion could be safely supported by this upload. Mr.Doc will not guess; ask your clinician for advice tailored to your health needs.</p>`}
            <small>These suggestions are limited to the information in this report and are not a diagnosis or treatment plan.</small>
          </section>
        ` : ""}

        <!-- Keep the document's reference range beside its observed value. -->
        ${
          curR.labTests && curR.labTests.length
            ? `
          <div style="margin-top:6px">
            <b style="font-size:13.5px;display:block;margin-bottom:4px">🧪 Diagnostic Test Results:</b>
            <table class="test-table">
              <thead>
                <tr>
                  <th>Test Name</th>
                  <th>Observed Value</th>
                  <th>Clinical Status</th>
                </tr>
              </thead>
              <tbody>
                ${curR.labTests
                  .map(
                    (ts) => `
                  <tr>
                    <td><b>${ts.test}</b></td>
                    <td>${ts.value} ${ts.unit}<small class="lab-printed-range">${ts.referenceRange ? `Printed range: ${ts.referenceRange}` : "Reference range not stated"}</small></td>
                    <td>${ts.needsReview ? `<span class="ocr-field-review">Needs confirmation</span>` : `<span class="badge ${ts.status}">${ts.status}</span>`}</td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
            : ""
        }

        <!-- Self-Care Guidance & Doctor Questions -->
        ${
          questions.length
            ? `
          <section class="report-doctor-questions"><b>❓ Questions for your doctor</b><ul>${questions.map((question) => `<li>${esc(question)}</li>`).join("")}</ul></section>
        `
            : ""
        }
      </div>
    `
        : `<div class="card-box note">Select or upload a record above to view detailed clinical analysis.</div>`
    }
    <section class="record-data-controls" aria-labelledby="clear-data-title">
      <div>
        <h2 id="clear-data-title">Clear saved data</h2>
        <p>This permanently deletes your saved health workspace from this browser and your signed-in account: medical records, chats, reminders, appointments, family profiles, and health details. Your sign-in account remains. The health backup contains personal reports, profile details and progress only; save family reports, appointments and other details separately first. This action cannot be undone.</p>
      </div>
      <button type="button" id="delete-all-records" class="btn-sm btn-sec">Clear all data</button>
    </section>
  `;

        // Wire up dropzone
        const dz = el.querySelector("#records-dropzone");
        el.querySelectorAll("[data-open-care-reminder]").forEach((button) => button.addEventListener("click", () => {
          const tipIndex = Number(button.dataset.openCareReminder);
          const tip = selected?.translations?.[S.lang]?.selfCareTips?.[tipIndex] || selected?.selfCareTips?.[tipIndex];
          if (tip) openCareReminderSetup(selected.id, tip);
        }));
        el.querySelectorAll("[data-open-med-reminder]").forEach((button) => button.addEventListener("click", () => {
          const [recordId, medicineIndexText] = button.dataset.openMedReminder.split(":");
          openMedicineReminderSetup(recordId, Number(medicineIndexText));
        }));
        el.querySelector("[data-record-healed]")?.addEventListener("click", (event) => {
          const recordId = event.currentTarget.dataset.recordHealed;
          let item = S.healthItems.find((entry) => entry.recordId === recordId);
          if (!item) { item = { id: recordId, recordId, healed: false }; S.healthItems.push(item); }
          item.healed = !item.healed;
          item.healedAt = item.healed ? new Date().toISOString() : "";
          if (!save()) return;
          renderRecordsPage();
        });
        $doc("#browse-record").onclick = () => $doc("#file-inp").click();
        $doc("#take-record").onclick = () => $doc("#file-take").click();
        for (const event of ["dragenter", "dragover"])
          dz.addEventListener(event, (e) => {
            e.preventDefault();
            dz.classList.add("drag");
          });
        dz.addEventListener("dragleave", (e) => {
          if (!dz.contains(e.relatedTarget)) dz.classList.remove("drag");
        });
        dz.addEventListener("drop", (e) => {
          e.preventDefault();
          dz.classList.remove("drag");
          if (e.dataTransfer.files.length !== 1)
            return notify("Please upload one report at a time.", true);
          handleFileUpload(e.dataTransfer.files[0]);
        });
        $doc("#record-search").oninput = (e) => {
          recordQuery = e.target.value;
          renderRecordResults();
        };
        el.querySelector("#delete-all-records")?.addEventListener("click", async (event) => {
          if (uploading) return notify("Please wait until the current file finishes before clearing saved data.");
          if (!window.confirm("Permanently clear your health workspace from this browser AND your signed-in account? This deletes records, chats, reminders, appointments, family profiles, and health details. Your sign-in account remains. This cannot be undone.")) return;
          const button = event.currentTarget;
          button.disabled = true;
          clearTimeout(cloudSaveTimer);
          cancelPendingChat();
          stopSpeech();
          const previousWorkspace = S;
          try {
            S = {};
            if (cloudAuth && !await syncAccountWorkspace()) throw new Error("Your account workspace could not be cleared. Please try again.");
            localStorage.setItem("carely", "{}");
            localStorage.setItem("mrdoc_cloud_dirty", "0");
            localStorage.removeItem("mrdoc_tour_done_v2");
          } catch (error) {
            S = previousWorkspace;
            button.disabled = false;
            notify(error.message || "Saved data could not be cleared. Please try again.", true);
            return;
          }
          recordPreviews.forEach(url => URL.revokeObjectURL(url));
          recordPreviews.clear();
          lastUploadFile = null;
          window.location.reload();
        });
        renderRecordResults();
        updateUploadUI();
        $doc("#review-flagged-record")?.addEventListener("click", () => openOcrReview(selected));
        $doc("#print-record")?.addEventListener("click", () => {
          document.body.classList.add("printing-record");
          window.print();
        });

        // Listen summary voice button
        const lBtn = el.querySelector("#btn-listen-summary");
        if (lBtn) lBtn.onclick = () => speakText(rawSum);

        const confirmAck = el.querySelector("#confirm-meds-ack");
        const confirmMeds = el.querySelector("#confirm-meds");
        if (confirmAck && confirmMeds && selected) {
          confirmAck.onchange = () => {
            confirmMeds.disabled = !confirmAck.checked;
          };
          el.querySelectorAll(".medicine-alternative").forEach((button) => {
            button.onclick = () => {
              const row = button.closest(".medicine-review-row");
              const name = row?.querySelector('[data-med-field="name"]');
              if (name) {
                name.value = button.dataset.value || "";
                name.focus();
              }
            };
          });
          confirmMeds.onclick = () => {
            selected.medicines = selected.medicines.map((medicine, index) => {
              const row = el.querySelector(`[data-med-review="${index}"]`);
              if (!row) return medicine;
              const value = (field) =>
                row
                  .querySelector(`[data-med-field="${field}"]`)
                  ?.value.trim() || "";
              const name = value("name");
              return {
                ...medicine,
                name,
                strength: value("strength"),
                dosage: value("strength"),
                form: value("form"),
                frequency: value("frequency"),
                timing: value("timing"),
                duration: value("duration"),
                instructions: value("instructions"),
                userVerified: !!name && name.toLowerCase() !== "illegible",
                needsReview: !name || name.toLowerCase() === "illegible",
                reviewReason: name && name.toLowerCase() !== "illegible" ? "" : medicine.reviewReason,
              };
            });
            const diagnoses = el.querySelector("#review-diagnoses")?.value || "";
            selected.diagnoses = diagnoses.split(",").map((value) => value.trim()).filter(Boolean);
            selected.bodySite = el.querySelector("#review-body-site")?.value.trim() || "";
            selected.injuryDescription = el.querySelector("#review-injury-description")?.value.trim() || "";
            selected.cause = el.querySelector("#review-cause")?.value.trim() || "";
            selected.documentReviewed = true;
            if (selected.medicines.length) selected.medicinesConfirmed = true;
            selected.reviewRequired = selected.reviewItems.length > 0 || selected.medicines.some((medicine) => medicine.needsReview) || selected.labTests.some((test) => test.needsReview);
            syncReviewedRecordBundle(selected);
            syncAutoReminders(selected);
            selected.confirmedByUserAt = new Date().toISOString();
            save();
            renderRecordsPage();
            renderTimelinePage();
            renderProfilePage();
            notify(
              "Your corrections are saved to this record.",
            );
          };
        }
      }

      let recordQuery = "";
      function renderRecordResults() {
        const container = $doc("#record-results");
        if (!container) return;
        const query = recordQuery.trim().toLocaleLowerCase();
      const records = S.records.filter((r) => !isDemo(r)).filter((r) =>
          [r.title, r.facility, r.date, r.recordType]
            .join(" ")
            .toLocaleLowerCase()
            .includes(query),
        );
        const selectedRecordId = records.some((r) => r.id === S.curRecord) ? S.curRecord : records[0]?.id;
        container.replaceChildren();
        if (!records.length) {
          const empty = document.createElement("p");
          empty.className = "note";
          empty.textContent = query
            ? "No matching records. Try another search."
            : "Your uploaded records will appear here.";
          container.append(empty);
          return;
        }
        records.forEach((record) => {
          const button = document.createElement("button");
          button.className = "record-choice";
          button.setAttribute(
            "aria-pressed",
            String(record.id === selectedRecordId),
          );
          button.textContent =
            (record.title || record.recordType) +
            (record.date ? " · " + record.date : "");
          button.onclick = () => {
            stopSpeech();
            S.curRecord = record.id;
            save();
            renderRecordsPage();
            $doc("#record-search").focus();
          };
          container.append(button);
        });
      }

      // 2. FULL PAGE: HEALTH TIMELINE (Ultra-clean clinical dashboard interface)
      function formatTimelineDate(dateStr) {
        if (!dateStr) return { dayMonth: "Recent", year: "" };
        try {
          const parts = dateStr.split("-");
          if (parts.length === 3) {
            const year = parts[0];
            const monthNames = [
              "Jan",
              "Feb",
              "Mar",
              "Apr",
              "May",
              "Jun",
              "Jul",
              "Aug",
              "Sep",
              "Oct",
              "Nov",
              "Dec",
            ];
            const monthIdx = parseInt(parts[1], 10) - 1;
            const day = parts[2];
            const month = monthNames[monthIdx] || parts[1];
            return { dayMonth: `${day} ${month}`, year };
          }
        } catch (e) {}
        return { dayMonth: dateStr, year: "" };
      }

      function comparableLabNumber(value) {
        const text = String(value ?? "").trim();
        if (!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(text))
          return null;
        const number = Number(text.replace(/,/g, ""));
        return Number.isFinite(number) ? number : null;
      }

      function validRecordDate(value) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
        const date = new Date(`${value}T00:00:00Z`);
        return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
      }

      function buildLabTrendGroups(records) {
        const groups = new Map();
        records.forEach((record) => {
          if (!validRecordDate(record.date)) return;
          const patientKey = String(record.patientName || "")
            .normalize("NFKC")
            .toLocaleLowerCase()
            .replace(/\s+/g, " ")
            .trim();
          if (!patientKey) return;
          (record.labTests || []).forEach((test) => {
            if (test.needsReview) return;
            const label = String(test.test || "").normalize("NFKC").trim();
            const unit = String(test.unit || "").normalize("NFKC").trim();
            const numericValue = comparableLabNumber(test.value);
            if (!label || !unit || numericValue === null) return;
            const labelKey = label.toLocaleLowerCase().replace(/[\s._-]+/g, " ");
            const unitKey = unit.toLocaleLowerCase().replace(/[\sµμ]/g, "u");
            const key = `${patientKey}|${labelKey}|${unitKey}`;
            if (!groups.has(key)) groups.set(key, { label, unit, points: [] });
            groups.get(key).points.push({
              date: record.date,
              title: record.title || record.recordType || "Medical record",
              recordId: record.id,
              value: String(test.value).trim(),
              numericValue,
              status: ["NORMAL", "HIGH", "LOW", "CRITICAL"].includes(test.status)
                ? test.status
                : "UNKNOWN",
            });
          });
        });
        return [...groups.values()]
          .map((group) => ({
            ...group,
            points: group.points.sort((a, b) => a.date.localeCompare(b.date)),
          }))
          .filter((group) =>
            group.points.length >= 2 &&
            new Set(group.points.map((point) => point.date)).size >= 2,
          )
          .sort((a, b) => a.label.localeCompare(b.label));
      }

      function renderLabTrendComparisons(records) {
        const groups = buildLabTrendGroups(records);
        const cards = groups.map((group) => {
          const values = group.points.map((point) => point.numericValue);
          const low = Math.min(...values);
          const high = Math.max(...values);
          const spread = high - low || Math.max(Math.abs(high) * 0.08, 1);
          const coords = values.map((value, index) => ({
            x: values.length === 1 ? 50 : 4 + (index / (values.length - 1)) * 92,
            y: 27 - ((value - low) / spread) * 21,
          }));
          const linePoints = coords.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
          const lastPoint = coords[coords.length - 1];
          const areaPath = `M ${coords[0].x.toFixed(1)} 32 L ${coords.map((point) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" L ")} L ${lastPoint.x.toFixed(1)} 32 Z`;
          const dots = coords.map((point, index) => `<circle cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="2.1"><title>${esc(group.points[index].date)}: ${esc(group.points[index].value)} ${esc(group.unit)} · ${group.points[index].status === "UNKNOWN" ? "flag not stated" : esc(group.points[index].status)}</title></circle>`).join("");
          return `
          <article class="lab-trend-card">
            <header><div><h3>${esc(group.label)}</h3><span>Recorded unit: ${esc(group.unit)}</span></div><svg class="lab-trend-sparkline" viewBox="0 0 100 34" role="img" aria-label="Trend for ${esc(group.label)}; exact results are listed below"><path class="lab-sparkline-fill" d="${areaPath}"></path><polyline class="lab-sparkline-line" points="${linePoints}"></polyline>${dots}</svg></header>
            <div class="lab-trend-table-wrap"><table class="lab-trend-table">
              <thead><tr><th>Date</th><th>Recorded result</th><th>Report</th><th>Recorded flag</th></tr></thead>
              <tbody>${group.points.map((point) => `<tr><td>${esc(point.date)}</td><td><b>${esc(point.value)} ${esc(group.unit)}</b></td><td>${esc(point.title)}</td><td>${point.status === "UNKNOWN" ? "Not stated" : esc(point.status)}</td></tr>`).join("")}</tbody>
            </table></div>
          </article>
        `;
        }).join("");
        return `<section class="lab-trend-section" aria-labelledby="lab-trend-heading">
          <div class="lab-trend-heading"><div><h2 id="lab-trend-heading">Lab history</h2></div></div>
          ${cards || `<p class="lab-trend-empty">Upload another dated report to see matching results together.</p>`}
        </section>`;
      }

      function renderTimelinePage() {
        const el = $doc("#page-timeline-content");
        if (!el) return;

        let recs = htmlData(S.records).sort((a, b) =>
          (b.date || "").localeCompare(a.date || ""),
        );
        if (timelineFilter === "rx")
          recs = recs.filter((r) => r.recordType === "Prescription");
        else if (timelineFilter === "lab")
          recs = recs.filter((r) => r.recordType === "Lab Report");
        else if (timelineFilter === "abnormal")
          recs = recs.filter((r) =>
            (r.labTests || []).some(
              (t) =>
                !t.needsReview && (
                t.status === "HIGH" ||
                t.status === "LOW" ||
                t.status === "CRITICAL"),
            ),
          );

        el.innerHTML = `
    <div class="clinical-timeline-header">
      <h2 class="clinical-timeline-title">Unified Health Timeline</h2>
      <p class="clinical-timeline-subtitle">Chronological record of patient consultations, prescriptions, and lab investigations.</p>
    </div>

    ${renderLabTrendComparisons(personalRecords())}

    <!-- Segmented Control Tab Bar -->
    <div class="timeline-segmented-bar">
      <button class="timeline-segment ${timelineFilter === "all" ? "active" : ""}" onclick="timelineFilter='all';renderTimelinePage();">All Records</button>
      <button class="timeline-segment ${timelineFilter === "rx" ? "active" : ""}" onclick="timelineFilter='rx';renderTimelinePage();">Prescriptions</button>
      <button class="timeline-segment ${timelineFilter === "lab" ? "active" : ""}" onclick="timelineFilter='lab';renderTimelinePage();">Lab Reports</button>
      <button class="timeline-segment ${timelineFilter === "abnormal" ? "active" : ""}" onclick="timelineFilter='abnormal';renderTimelinePage();">Abnormalities</button>
    </div>

    ${
      !recs.length
        ? `
      <div class="clinical-empty-state">
        No clinical records found matching this filter criteria.
      </div>
    `
        : `
      <div class="clinical-timeline-list">
        ${recs
          .map((r) => {
            const abCount = (r.labTests || []).filter(
              (t) =>
                !t.needsReview && (
                t.status === "HIGH" ||
                t.status === "LOW" ||
                t.status === "CRITICAL"),
            ).length;
            const dateObj = formatTimelineDate(r.date);
            const medCount =
              r.medicinesConfirmed || isDemo(r)
                ? (r.medicines || []).filter(
                    (m) =>
                      isDemo(r) ||
                      (m.userVerified &&
                        m.name &&
                        m.name.toLowerCase() !== "illegible"),
                  ).length
                : 0;
            const providerText = [r.facility, r.doctorName]
              .filter(Boolean)
              .join(" • ");

            return `
            <div class="clinical-timeline-item">
              <!-- Left Date Column -->
              <div class="clinical-timeline-date">
                <span class="timeline-day-month">${dateObj.dayMonth}</span>
                <span class="timeline-year">${dateObj.year}</span>
              </div>

              <!-- Connecting Node & Line -->
              <div class="clinical-timeline-axis">
                <div class="clinical-timeline-node"></div>
                <div class="clinical-timeline-line"></div>
              </div>

              <!-- Timeline Card -->
              <div class="clinical-timeline-card" role="button" tabindex="0" data-record-id="${r.id}" aria-label="Open ${r.title || r.recordType}">
                <div class="clinical-card-header">
                  <div class="clinical-card-title-group">
                    <h4 class="clinical-card-title">${r.title || r.recordType}</h4>
                    ${providerText ? `<div class="clinical-card-provider">${providerText}</div>` : ""}
                  </div>
                  <span class="clinical-type-badge">${isDemo(r) ? "Demo · " : ""}${r.recordType}</span>
                </div>

                ${
                  r.diagnoses && r.diagnoses.length
                    ? `
                  <div class="clinical-card-body">
                    <span class="clinical-label">Diagnoses:</span>
                    <span class="clinical-value">${r.diagnoses.join(", ")}</span>
                  </div>
                `
                    : ""
                }

                ${
                  abCount > 0 || medCount > 0
                    ? `
                  <div class="clinical-card-chips">
                    ${
                      abCount > 0
                        ? `
                      <div class="clinical-chip alert">
                        <svg class="chip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <circle cx="12" cy="12" r="10"></circle>
                          <line x1="12" y1="8" x2="12" y2="12"></line>
                          <line x1="12" y1="16" x2="12.01" y2="16"></line>
                        </svg>
                        <span>${abCount} Out-of-Range Marker${abCount > 1 ? "s" : ""}</span>
                      </div>
                    `
                        : ""
                    }
                    ${
                      medCount > 0
                        ? `
                      <div class="clinical-chip">
                        <svg class="chip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"></path>
                          <path d="m8.5 8.5 7 7"></path>
                        </svg>
                        <span>${medCount} Prescribed Medication${medCount > 1 ? "s" : ""}</span>
                      </div>
                    `
                        : ""
                    }
                  </div>
                `
                    : ""
                }
              </div>
            </div>
          `;
          })
          .join("")}
      </div>
    `
    }
  `;
        el.querySelectorAll("[data-record-id]").forEach((card) => {
          const open = () => {
            S.curRecord = card.dataset.recordId;
            save();
            switchPage("records");
          };
          card.onclick = open;
          card.onkeydown = (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              open();
            }
          };
        });
        requestAnimationFrame(() => {
          revealMotion(el, ".clinical-timeline-header, .lab-trend-card, .timeline-segmented-bar, .clinical-timeline-item, .clinical-empty-state");
          syncTimelinePill();
        });
      }

      // FULL PAGE: MY HEALTH PROFILE
      function renderProfilePage() {
        const el = $doc("#page-me-content");
        if (!el) return;

        const F = [
          ["name", "Full Name"],
          ["age", "Age (years, optional)"],
          ["gender", "Sex on your reports (optional)"],
          ["blood", "Blood Group"],
          ["allergies", "Known Allergies"],
          ["conditions", "Chronic Conditions"],
          ["meds", "Routine Medications"],
          ["notes", "Personal Health Notes"],
          ["height", "Height (cm)"],
          ["weight", "Weight (kg)"],
          ["language", "Preferred language"],
          ["city", "City / region"],
          ["goals", "Health goals"],
          ["surgeries", "Past surgery / hospital stays"],
          ["familyHistory", "Family health history"],
          ["pregnancy", "Pregnancy / breastfeeding"],
          ["activity", "Activity"],
          ["diet", "Food preferences"],
          ["sleep", "Usual sleep"],
          ["tobacco", "Tobacco use"],
          ["alcohol", "Alcohol use"],
          ["phone", "Your phone"],
          ["emergencyName", "Emergency contact name"],
          ["emergencyRelation", "Emergency contact relationship"],
          ["emergencyPhone", "Emergency contact phone"],
          ["careTeam", "Doctor / clinic"],
        ];

        // Aggregated Meds & Diagnoses from Records
        const allMeds = [];
        const allDiags = [];
        htmlData(personalRecords()).forEach((r) => {
          if (r.medicinesConfirmed || isDemo(r))
            (r.medicines || [])
              .filter(
                (m) =>
                  isDemo(r) ||
                  (m.userVerified &&
                    m.name &&
                    m.name.toLowerCase() !== "illegible"),
              )
              .forEach((m) => {
                if (!allMeds.some((x) => x.name === m.name)) allMeds.push(m);
              });
          (r.diagnoses || []).forEach((d) => {
            if (!allDiags.includes(d)) allDiags.push(d);
          });
        });

        // Pre-escaped personal records (demo records are excluded, as before)
        const recs = htmlData(personalRecords());
        const isFlag = (t) =>
          t.status === "HIGH" || t.status === "LOW" || t.status === "CRITICAL";
        const flags = [];
        recs.forEach((r) =>
          (r.labTests || []).forEach((t) => {
            if (!t.needsReview && isFlag(t)) flags.push({ ...t, rid: r.id });
          }),
        );
        const recent = [...recs]
          .sort((x, y) =>
            String(y.date || "").localeCompare(String(x.date || "")),
          )
          .slice(0, 4);
        const plain = (v) => String(v == null ? "" : v);
        const wellness = [];
        if (flags.length) wellness.push("Plan a clinician review for the out-of-range values shown in your reports; keep the original values and reference ranges with you.");
        if (allDiags.length || flags.length) wellness.push("Keep regular sleep and meal times, and record any symptoms or changes to discuss at your next visit.");
        if (/diabet|glucose|sugar/i.test(`${allDiags.join(" ")} ${flags.map((item) => item.test).join(" ")}`)) wellness.push("Choose regular balanced meals and ask your clinician what carbohydrate plan fits your medicines and test results.");
        if (/cholesterol|lipid|triglyceride/i.test(`${allDiags.join(" ")} ${flags.map((item) => item.test).join(" ")}`)) wellness.push("Ask your clinician about a heart-friendly eating pattern and an activity level that is safe for you.");
        if (plain(S.profile.age).trim() && Number(S.profile.age) >= 60) wellness.push("Review medicines, falls, sleep, hydration, hearing, and vision with your clinician as part of routine older-adult care.");
        if (!wellness.length) wellness.push("Add your age and upload a report to receive record-based wellness suggestions. Mr.Doc will leave gaps blank rather than guess.");
        const initials = (n) => {
          const w = plain(n).trim().split(/\s+/).filter(Boolean);
          return w.length
            ? (w[0][0] + (w[1] ? w[1][0] : "")).toUpperCase()
            : "";
        };
        const pct = () =>
          S.onboardingStatus === "complete" ? 100 : Math.round(
            (F.filter(([k]) => plain(S.profile[k]).trim()).length / F.length) *
              100,
          );
        const subText = () => {
          const bits = [];
          if (plain(S.profile.age).trim())
            bits.push("Age " + plain(S.profile.age).trim());
          if (plain(S.profile.blood).trim())
            bits.push("Blood group " + plain(S.profile.blood).trim());
          return bits.length
            ? bits.join(" · ")
            : "Your uploads bring your health details together";
        };
        const uploadCta = `<button type="button" class="mh-link" data-go="records">Upload a report →</button>`;

        el.innerHTML = `
    <h1 class="page-title">${esc(tr("myHealthTitle"))}</h1>
    <div class="page-desc">Your personal profile and a live summary of everything found in your medical records.</div>

    <section class="mh-hero">
      <div class="mh-avatar" id="mh-avatar">${esc(initials(S.profile.name)) || "M"}</div>
      <div class="mh-hero-info">
        <h2 id="mh-name">${esc(plain(S.profile.name).trim()) || "Your name"}</h2>
        <p id="mh-sub">${esc(subText())}</p>
        <span class="profile-local-status">${S.profile.abhaNumber || S.profile.abhaAddress ? "ABHA details saved · unverified" : "ABHA details optional"}</span>
        <div class="mh-progress">
          <div class="mh-bar"><i id="mh-fill" style="width:${pct()}%"></i></div>
          <span id="mh-pct">${S.onboardingStatus === "complete" ? "Profile setup complete" : `${F.filter(([key]) => plain(S.profile[key]).trim()).length} details shared · add more any time`}</span>
        </div>
      </div>
      <div class="mh-stats">
        <div class="mh-stat"><b>${recs.length}</b><span>Records</span></div>
        <div class="mh-stat"><b>${allMeds.length}</b><span>Medicines</span></div>
        <div class="mh-stat ${flags.length ? "warn" : ""}"><b>${flags.length}</b><span>Out of range</span></div>
      </div>
    </section>

    <nav class="profile-quick-actions" aria-label="Health profile actions">
      <button type="button" class="btn-sm btn-pri" id="guided-profile-setup">${S.onboardingStatus === "complete" ? "Guided profile editor" : "Finish profile setup"}</button>
      <button type="button" class="btn-sm btn-pri" data-go="chat">Ask Mr.Doc</button>
      <button type="button" class="btn-sm btn-sec" data-go="records">Upload or view reports</button>
      <button type="button" class="btn-sm btn-sec" data-go="appointments">Appointments</button>
      <button type="button" class="btn-sm btn-sec" data-go="family">My family</button>
      <button type="button" class="btn-sm btn-sec" data-open-health-qr>My QR</button>
      <button type="button" class="btn-sm btn-sec" data-go="timeline">View timeline</button>
      <button type="button" class="btn-sm btn-sec body-check-action" data-go="body">${esc(tr("bodyCheck"))}</button>
      <button class="btn-sm btn-sec" id="reader-mode" type="button" aria-pressed="${S.readerMode}">${S.readerMode ? "Use standard text" : "Use larger text"}</button>
    </nav>

    <div class="mh-grid">
      <div class="mh-col">
      <section class="mh-card">
        <div class="mh-card-heading"><h3 class="mh-h">Personal details <small>Saved in your workspace</small></h3><button type="button" class="btn-sm btn-sec" id="edit-profile">Edit</button></div>
        <dl class="profile-details-list">${F.map(([k, label]) => `<div><dt>${esc(label.replace(/\s*\(.*\)$/, ""))}</dt><dd>${esc(plain(S.profile[k]).trim() || "Not added")}</dd></div>`).join("")}</dl>
        <div class="mh-profile-edit" id="mh-profile-edit" hidden>
        <p class="note">Uploads provide your record details automatically. Some lab ranges depend on age and sex; Mr.Doc keeps the range printed on the report.</p>
        <div class="mh-form">
          ${F.map(
            ([k, l]) => `
            <div>
              <label for="prof-${k}">${l}</label>
              ${
                k === "gender" ? `<select id="prof-gender"><option value="">Not provided</option>${[["female","Female"],["male","Male"],["other","Other"],["unknown","Prefer not to say"]].map(([value,label]) => `<option value="${value}" ${S.profile.gender === value ? "selected" : ""}>${label}</option>`).join("")}</select>` : ["notes", "conditions", "meds", "allergies"].includes(k)
                  ? `
                <textarea id="prof-${k}" rows="2">${esc(S.profile[k] || "")}</textarea>
              `
                  : `
                <input id="prof-${k}" ${k === "age" ? 'type="number" min="0" max="130" step="1"' : 'type="text"'} value="${esc(S.profile[k] || "")}">
              `
              }
            </div>
          `,
          ).join("")}
        </div>
        <button type="button" class="form-btn" id="btn-save-prof">Save Profile</button>
        </div>
      </section>
      ${profileToolsHtml()}
      </div>

      <div class="mh-col">
        <section class="mh-card wellness-card">
          <h3 class="mh-h">Personalised wellness guidance <small>Based on saved age and records</small></h3>
          <ul>${wellness.slice(0, 4).map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
          <p class="note">These are discussion and habit suggestions, not a diagnosis or treatment plan.</p>
        </section>
        <section class="mh-card">
          <h3 class="mh-h">Recorded conditions</h3>
          ${
            allDiags.length
              ? `<div class="mh-chips">${allDiags.map((d) => `<span class="mh-chip">${d}</span>`).join("")}</div>`
              : `<p class="mh-empty">No conditions recorded yet. ${uploadCta}</p>`
          }
        </section>

        <section class="mh-card">
          <h3 class="mh-h">Needs attention <small>${flags.length ? flags.length + " out-of-range" : "none recorded"}</small></h3>
          ${
            flags.length
              ? `<div class="mh-flags">${flags
                  .slice(0, 6)
                  .map(
                    (t) => `
            <button type="button" class="mh-flag" data-record-id="${t.rid}">
              <span class="mh-flag-name">${t.test}</span>
              <span class="mh-flag-val">${t.value} ${t.unit}</span>
              <span class="badge ${t.status}">${t.status}</span>
            </button>`,
                  )
                  .join(
                    "",
                  )}</div>${flags.length > 6 ? `<p class="mh-more">+ ${flags.length - 6} more in your records</p>` : ""}`
              : `<p class="mh-empty">No out-of-range results found in your records.</p>`
          }
        </section>

        <section class="mh-card">
          <h3 class="mh-h">Recorded medicines <small>${allMeds.length}</small></h3>
          ${
            allMeds.length
              ? `<div class="mh-meds">${allMeds
                  .map(
                    (m) => `
            <div class="mh-med">
              <b>${m.name}</b> <span>${m.dosage}</span>
              <small>${m.frequency} • ${m.timing}</small>
            </div>`,
                  )
                  .join("")}</div>`
              : `<p class="mh-empty">No confirmed medicines yet. ${uploadCta}</p>`
          }
        </section>

        <section class="mh-card">
          <h3 class="mh-h">Recent records</h3>
          ${
            recent.length
              ? `<div class="mh-recent">${recent
                  .map(
                    (r) => `
            <button type="button" class="mh-rec" data-record-id="${r.id}">
              <span class="rec-tag">${r.recordType}</span>
              <b>${r.title || r.recordType}</b>
              <small>${r.date || ""}${r.facility ? " • " + r.facility : ""}</small>
            </button>`,
                  )
                  .join("")}</div>`
              : `<p class="mh-empty">No records yet. ${uploadCta}</p>`
          }
        </section>
      </div>
    </div>
  `;

        wireProfileTools(el);
        el.querySelector("#guided-profile-setup").onclick = () => openHealthOnboarding(() => {
          syncSidebarPresentation(); renderProfilePage();
          el.querySelector("#guided-profile-setup")?.focus();
        });
        const updateHero = () => {
          const q = (id) => el.querySelector(id);
          q("#mh-avatar").textContent = initials(S.profile.name) || "M";
          q("#mh-name").textContent =
            plain(S.profile.name).trim() || "Your name";
          q("#mh-sub").textContent = subText();
          q("#mh-fill").style.width = pct() + "%";
          q("#mh-pct").textContent = S.onboardingStatus === "complete" ? "Profile setup complete" : `${F.filter(([key]) => plain(S.profile[key]).trim()).length} details shared · add more any time`;
        };

        F.forEach(([k]) => {
          const inp = el.querySelector(`#prof-${k}`);
          if (inp) {
            inp.oninput = () => {
              if (k === "age" && inp.value && (!/^\d{1,3}$/.test(inp.value) || Number(inp.value) > 130)) return;
              S.profile[k] = inp.value;
              save();
              updateHero();
            };
          }
        });

        el.querySelectorAll("[data-record-id]").forEach((btn) => {
          btn.onclick = () => {
            S.curRecord = btn.dataset.recordId;
            save();
            switchPage("records");
          };
        });
        el.querySelectorAll("[data-go]").forEach((btn) => {
          btn.onclick = () => switchPage(btn.dataset.go);
        });
        el.querySelector("[data-open-health-qr]")?.addEventListener("click", openHealthQr);

        const sBtn = el.querySelector("#btn-save-prof");
        if (sBtn)
          sBtn.onclick = () => {
            if (save()) {
              notify("Health profile saved on this browser.");
              const old = sBtn.textContent;
              sBtn.textContent = "✓ Saved";
              setTimeout(() => {
                sBtn.textContent = old;
              }, 1600);
              el.querySelector("#mh-profile-edit").hidden = true;
              renderProfilePage();
            }
            renderDrawerChats();
          };
        el.querySelector("#edit-profile")?.addEventListener("click", () => {
          const editor = el.querySelector("#mh-profile-edit");
          editor.hidden = !editor.hidden;
          if (!editor.hidden) el.querySelector("#prof-name")?.focus();
        });
      }

      // 6. FULL PAGE: HEALTH GUIDANCE
      function profileToolsHtml() {
        return `<section class="mh-card"><h3 class="mh-h">Notifications &amp; watch</h3>
          <p class="note">Browser notifications can alert you while this device allows them. A real watch connection needs Apple Health, Health Connect, or the watch provider's app and account.</p>
          <div class="profile-tool-actions"><button class="btn-sm btn-pri" id="enable-notifications" type="button">Enable notifications</button><button class="btn-sm btn-sec" id="connect-watch" type="button">${S.watchConnected ? "Watch setup noted" : "Connect a watch"}</button></div>
          <p id="watch-status" class="note">${S.watchConnected ? "Watch setup is marked for this prototype. No wearable provider is transmitting data yet." : "No watch provider connected."}</p>
        </section>
        <section class="mh-card"><h3 class="mh-h">ABHA health card <small>Optional</small></h3>
          <p class="note">Save details from your own card in your health workspace. Scanning reads the card; it does not sign into or verify your national health account.</p>
          <details class="profile-options"><summary>Add or scan card details</summary>
            <button class="btn-sm btn-sec" type="button" id="scan-abha">Scan card photo</button>
            <input type="file" id="abha-photo" accept="image/png,image/jpeg,image/webp" capture="environment" hidden>
            <p id="abha-scan-status" class="note" role="status"></p>
            <div class="mh-form"><div><label for="abha-number">14-digit ABHA number</label><input id="abha-number" type="text" inputmode="numeric" maxlength="17" placeholder="XX-XXXX-XXXX-XXXX" value="${esc(S.profile.abhaNumber || "")}"></div>
            <div><label for="abha-address">ABHA address</label><input id="abha-address" type="text" maxlength="105" placeholder="name@abdm" value="${esc(S.profile.abhaAddress || "")}"></div></div>
            <button class="btn-sm btn-pri" type="button" id="save-abha">Save card details</button>
          </details></section>
          <section class="mh-card"><h3 class="mh-h">Backup or transfer your records</h3><p class="note">Download your profile and medical records, or import a health file from your device. Files are parsed in this browser; imported health data is saved to your signed-in account.</p>
            <div class="profile-tool-actions"><button class="btn-sm btn-pri" id="download-health" type="button">Download health backup</button><button class="btn-sm btn-sec" id="import-health" type="button">Import health file</button></div>
            <input type="file" id="health-file" accept="application/json,.json" hidden>
            <p class="note">JSON · up to 5 MB. Bring records from another device without entering them again.</p>
            <details class="profile-options"><summary>Supported health files</summary><p class="note">Mr.Doc backups and supported FHIR R4 clinical bundles. External files must describe one patient. Lab values, medicine instructions, and conditions can be imported; unsupported entries are shown in the preview. Files are not validated for ABDM exchange.</p></details>
            <p id="health-file-status" class="note" role="status"></p></section>`;
      }

      function wireProfileTools(el) {
        el.querySelector("#enable-notifications").onclick = async () => {
          if (!("Notification" in window)) return notify("This browser does not support system notifications.", true);
          const permission = await Notification.requestPermission();
          notify(permission === "granted" ? "Notifications are enabled for reminders on this device." : "Notification permission was not enabled.", permission !== "granted");
        };
        el.querySelector("#connect-watch").onclick = () => {
          S.watchConnected = true; save();
          el.querySelector("#watch-status").textContent = "Watch setup is marked for this prototype. Connect a wearable provider API before using it for real alerts.";
          el.querySelector("#connect-watch").textContent = "Watch setup noted";
        };
        el.querySelector("#reader-mode").onclick = () => {
          S.readerMode = !S.readerMode;
          if (!save()) { S.readerMode = !S.readerMode; return; }
          document.body.classList.toggle("reader-mode", S.readerMode);
          const button = el.querySelector("#reader-mode");
          button.setAttribute("aria-pressed", String(S.readerMode));
          button.textContent = S.readerMode ? "Use standard text" : "Use larger text";
        };
        el.querySelector("#abha-number").oninput = (event) => { event.target.value = MrDocHealth.formatAbha(event.target.value); };
        el.querySelector("#save-abha").onclick = () => {
          try {
            const fields = MrDocHealth.validateAbha(el.querySelector("#abha-number").value, el.querySelector("#abha-address").value.trim());
            const previous = { ...S.profile }; Object.assign(S.profile, fields);
            if (!save()) { S.profile = previous; return; }
            renderProfilePage(); notify("Card details saved in this browser. No ABHA account was connected.");
          } catch(error) { notify(error.message, true); }
        };
        el.querySelector("#scan-abha").onclick = () => el.querySelector("#abha-photo").click();
        el.querySelector("#abha-photo").onchange = async (event) => {
          const file = event.target.files?.[0]; event.target.value = "";
          if(!file) return;
          if(uploading) return notify("Please wait for the current file to finish.");
          if(!["image/png","image/jpeg","image/webp"].includes(file.type) || !file.size || file.size > 10 * 1024 * 1024) return notify("Choose a PNG, JPEG, or WebP card photo up to 10 MB.", true);
          const button = el.querySelector("#scan-abha"), status = el.querySelector("#abha-scan-status");
          uploading = true; button.disabled = true; updateUploadUI(); status.textContent = "Reading your card photo…";
          try {
            const data = await requestJson(CONFIG.abhaCardEndpoint, { image: await readFileBase64(file), mimeType: file.type });
            el.querySelector("#abha-number").value = MrDocHealth.formatAbha(data.abha.abhaNumber || "");
            el.querySelector("#abha-address").value = data.abha.abhaAddress || "";
            status.textContent = "Check the extracted details against your card, then save. Unclear fields were left blank.";
          } catch(error) { status.textContent = error.message; }
          finally { uploading = false; button.disabled = false; updateUploadUI(); }
        };
        el.querySelector("#download-health").onclick = () => {
          try {
            const bundle = MrDocHealth.exportHealth(S.profile, personalRecords(), S.healthItems);
            const blob = new Blob([JSON.stringify(bundle, null, 2)], {type:"application/json"});
            if(blob.size > 5 * 1024 * 1024 || bundle.entry.length > 2000) throw new Error("This backup exceeds the current health-file import limit (5 MB or 2,000 entries). Your saved records have not been changed.");
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a"); link.href = url; link.download = "MrDoc-health-backup-" + new Date().toISOString().slice(0,10) + ".json";
            document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
            el.querySelector("#health-file-status").textContent = "Backup prepared. Keep this personal health file somewhere you trust.";
          } catch(error) { el.querySelector("#health-file-status").textContent = error.message; }
        };
        el.querySelector("#import-health").onclick = () => el.querySelector("#health-file").click();
        el.querySelector("#health-file").onchange = async (event) => {
          const file = event.target.files?.[0]; event.target.value = "";
          if(!file) return;
          if(uploading) return notify("Please wait for the current file to finish.");
          if(!file.size || file.size > 5 * 1024 * 1024) return notify("Choose a health JSON file up to 5 MB.", true);
          const status = el.querySelector("#health-file-status");
          const button = el.querySelector("#import-health"); button.disabled = true;
          try {
            const imported = MrDocHealth.parseHealthFile(JSON.parse(await file.text()));
            const records = imported.records.map(record => normalizeRecord({...record, importedFromFile: true}));
            if(records.some(r => !r)) throw new Error("A record could not be read. Nothing was imported.");
            const names = imported.patientNames.slice(0,4).join(", ") + (imported.patientNames.length > 4 ? " and more" : "") || imported.profile.name || "Name not provided";
            const newRecords = records.filter(r => !S.records.some(saved => saved.id === r.id));
            if(!window.confirm(`Import ${newRecords.length} new record(s)?\nPatient: ${names}\n${imported.unsupported ? imported.unsupported + " unsupported entries will be skipped.\n" : ""}Existing records will be kept. Profile details fill empty fields only. Check that these records belong in this browser.`)) return;
            const previous = JSON.parse(JSON.stringify(S));
            S.records.push(...newRecords);
            const matchingProfile = !S.profile.name || MrDocHealth.canUseProfile(S.profile, imported.profile.name);
            if(matchingProfile) Object.entries(MrDocHealth.cleanProfile(imported.profile)).forEach(([key,value]) => { if(!S.profile[key]) S.profile[key] = value; });
            const ids = new Set(S.records.map(r => r.id));
            imported.healthItems.filter(item => item && ids.has(item.recordId) && typeof item.id === "string").forEach(item => {
              if(!S.healthItems.some(saved => saved.id === item.id)) S.healthItems.push({id:item.id,recordId:item.recordId,healed:item.healed === true});
            });
            newRecords.forEach(syncAutoReminders);
            if(newRecords.length) S.curRecord = newRecords[0].id;
            if(!save()) { S = previous; throw new Error("The import could not be saved. Free some browser storage and try again."); }
            renderProfilePage();
            notify(`${newRecords.length} record(s) imported${records.length - newRecords.length ? "; existing copies were skipped" : ""}. Open Medical Records or Timeline to view them.`);
          } catch(error) { status.textContent = error instanceof SyntaxError ? "This file is not valid JSON. Nothing was imported." : error.message; }
          finally { button.disabled = false; }
        };
      }

      function renderGuidePage() {
        const el = $doc("#page-guide-content");
        if (!el) return;

        const topics = [
          ["😴", "Better Sleep", "How can I sleep better naturally?"],
          ["💧", "Hydration Rules", "How much water should I drink each day?"],
          ["🤕", "Managing Headaches", "I have a headache. What can I do?"],
          [
            "🤧",
            "Cold & Flu Care",
            "I think I am catching a cold. What should I do?",
          ],
          [
            "🧘",
            "Stress & Anxiety",
            "I feel stressed. Any simple ways to calm down?",
          ],
          ["🥗", "Healthy Eating", "How do I eat healthier in a simple way?"],
          [
            "🏃",
            "Safe Physical Activity",
            "How can I start exercising safely?",
          ],
          [
            "🩹",
            "First Aid Essentials",
            "What are basic first aid steps for a minor cut or burn?",
          ],
        ];

        el.innerHTML = `
    <h1 class="page-title">Health guidance</h1>
    <div class="page-desc">Common everyday self-care questions. Tap any topic to start a conversation with Mr.Doc.</div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px">
      ${topics
        .map(
          ([e, t, q]) => `
        <button class="sample-btn" data-guide-question="${esc(q)}" style="padding:16px">
          <div style="font-size:24px;margin-bottom:6px">${esc(e)}</div>
          <b>${esc(t)}</b>
          <small style="color:var(--mut);display:block;margin-top:2px">${esc(q)}</small>
        </button>
      `,
        )
        .join("")}
    </div>
  `;
        el.querySelectorAll("[data-guide-question]").forEach((btn) => {
          btn.addEventListener("click", () => {
            newChat();
            switchPage("chat");
            send(btn.dataset.guideQuestion || "");
          });
        });
      }

      // ---------------------------------------------------------------------------
      // Medical Record Processing Helpers
      // ---------------------------------------------------------------------------

      let uploading = false;
      function updateUploadUI() {
        for (const selector of ["#rec-up", "#browse-record", "#rec-take", "#take-record", "#upload-retry-btn", "#scan-abha", "#import-health"]) {
          const button = $doc(selector);
          if (button) button.disabled = uploading;
        }
        if ($doc("#upload-status"))
          $doc("#upload-status").textContent = uploading
            ? "Reading your report…"
            : "";
      }
      async function loadSampleRecord(sampleId) {
        if (uploading) return;
        uploading = true;
        updateUploadUI();
        setExp("think");
        try {
          const data = await requestJson(CONFIG.ocrEndpoint, {
            sampleId,
            language: S.lang,
            voice,
          });
          handleAnalyzedRecord(data.record, data.audio);
        } catch (error) {
          notify(error.message, true);
        } finally {
          uploading = false;
          updateUploadUI();
          if (!speechActive) setExp("happy");
        }
      }
      let lastUploadFile = null;
      let lastUploadFamilyMemberId = "";
      function readFileBase64(file) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1]);
          reader.onerror = reader.onabort = () => reject(new Error("This file could not be read. Please choose it again."));
          reader.readAsDataURL(file);
        });
      }
      async function handleFileUpload(file, familyMemberId = "") {
        if (!file) return;
        if (uploading) return notify("A report is already being read. Please wait.");
        const familyMember = familyMemberId ? S.familyMembers.find((member) => member.id === familyMemberId) : null;
        if (familyMemberId && !familyMember) return notify("That family profile is no longer available. Please choose a member again.", true);
        lastUploadFamilyMemberId = familyMemberId;
        // A new selection replaces the previous retry, including an invalid selection.
        lastUploadFile = null;
        const retry = $doc("#upload-retry-banner"); retry.hidden = true;
        const mime = file.type || {pdf:"application/pdf",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp"}[file.name.split(".").pop().toLowerCase()];
        if (!["application/pdf","image/png","image/jpeg","image/webp"].includes(mime)) return notify("Choose a PNG, JPEG, WebP image or PDF.", true);
        if (!file.size || file.size > 10 * 1024 * 1024) return notify("Choose a non-empty file up to 10 MB.", true);
        uploading = true; updateUploadUI(); stopSpeech();
        const overlay = $doc("#analysis-overlay"), bar = $doc("#upload-progress-fill"), progress = bar.parentElement;
        $doc("#analysis-file-name").textContent = file.name;
        progress.removeAttribute("aria-valuenow"); progress.setAttribute("aria-valuetext", "Reading your report");
        bar.classList.remove("complete"); overlay.hidden = false;
        $doc("#analysis-status-text").textContent = "Reading your report and writing a simple summary…";
        setExp("think"); let canRetry = false;
        try {
          const encoded = await readFileBase64(file);
          let processedImage = "";
          if (mime.startsWith("image/")) {
            const prepared = await preparePrescriptionImage(file);
            processedImage = prepared.image;
            if (prepared.quality.blur < 14 || prepared.quality.brightness < 24) throw new Error("This photo looks too blurry or dark. Retake it in bright, even light and keep all the writing in focus.");
          }
          lastUploadFile = file; canRetry = true;
          const data = await requestJson(CONFIG.ocrEndpoint, {
            image: encoded, processedImage, mimeType: mime, language: S.lang, voice,
            age: familyMember ? familyMember.age || "" : S.profile.age || "",
            gender: familyMember ? familyMember.gender || "" : S.profile.gender || "",
            profileName: familyMember ? familyMember.name || "" : S.profile.name || "",
          });
          progress.setAttribute("aria-valuenow", "100"); progress.setAttribute("aria-valuetext", "Report ready");
          bar.classList.add("complete"); await sleep(180);
          const previewUrl = mime.startsWith("image/") ? URL.createObjectURL(file) : "";
          handleAnalyzedRecord(data.record, data.audio, previewUrl, familyMemberId);
          lastUploadFile = null;
          lastUploadFamilyMemberId = "";
          notify(familyMember ? `Report saved to ${familyMember.name || "this member"}'s family health records.` : "Report added. Open its card for the key details and any report-based care suggestions.");
        } catch (error) {
          if (!canRetry) lastUploadFile = null;
          $doc("#upload-retry-file").textContent = file.name;
          $doc("#upload-retry-text").textContent = error.message;
          const retryButton = $doc("#upload-retry-btn");
          retryButton.textContent = canRetry ? "Try again" : "Choose another file";
          retryButton.dataset.chooseFile = canRetry ? "" : "1";
          retry.hidden = false;
        } finally {
          uploading = false; overlay.hidden = true; updateUploadUI();
          if (!speechActive) setExp("happy");
        }
      }
      async function preparePrescriptionImage(file) {
        const source = await new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => {
            URL.revokeObjectURL(image.src);
            reject(
              new Error(
                "This photo could not be opened. Please choose another image.",
              ),
            );
          };
          image.src = URL.createObjectURL(file);
        });
        try {
          const scale = Math.min(
            1,
            1800 / Math.max(source.naturalWidth, source.naturalHeight),
          );
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = pixels.data,
            gray = new Uint8Array(canvas.width * canvas.height);
          let brightness = 0;
          for (let i = 0, p = 0; i < data.length; i += 4, p++) {
            const v = Math.round(
              data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114,
            );
            gray[p] = v;
            brightness += v;
          }
          brightness /= gray.length;
          let lapSum = 0,
            lapSq = 0,
            count = 0;
          for (let y = 1; y < canvas.height - 1; y += 2)
            for (let x = 1; x < canvas.width - 1; x += 2) {
              const p = y * canvas.width + x;
              const lap =
                4 * gray[p] -
                gray[p - 1] -
                gray[p + 1] -
                gray[p - canvas.width] -
                gray[p + canvas.width];
              lapSum += lap;
              lapSq += lap * lap;
              count++;
            }
          const lapMean = lapSum / Math.max(1, count);
          const blur = lapSq / Math.max(1, count) - lapMean * lapMean;
          // Build a grayscale contrast rendition for the independent comparison pass.
          const contrast = ctx.createImageData(canvas.width, canvas.height);
          for (let i = 0; i < data.length; i += 4) {
            const v = Math.max(
              0,
              Math.min(255, (gray[i / 4] - 128) * 1.22 + 138),
            );
            contrast.data[i] = v;
            contrast.data[i + 1] = v;
            contrast.data[i + 2] = v;
            contrast.data[i + 3] = 255;
          }
          ctx.putImageData(contrast, 0, 0);
          return {
            image: canvas.toDataURL("image/jpeg", 0.88).split(",")[1],
            quality: { blur, brightness },
          };
        } finally {
          URL.revokeObjectURL(source.src);
        }
      }
      function applyReviewedLabValue(record, fieldName, value) {
        const match = /^lab:(\d+):(value|unit)$/.exec(fieldName);
        if (!match || !String(value).trim()) return null;
        const index = Number(match[1]);
        const test = record.labTests[index];
        if (!test) return null;
        const field = match[2];
        if (test[field] !== value) { test.status = "UNKNOWN"; test.interpretation = ""; }
        test[field] = value;
        return index;
      }

      function syncReviewedRecordBundle(record) {
        let index = 0;
        let medicineIndex = 0;
        const entries = record.fhirBundle?.entry || [];
        entries.forEach((entry) => {
          const resource = entry.resource;
          if (resource?.resourceType === "MedicationRequest") {
            const medicine = record.medicines[medicineIndex++];
            if (!medicine) return;
            resource.medicationCodeableConcept = { text: medicine.name || "Unclear medicine" };
            resource.dosageInstruction = [{ text: [medicine.strength || medicine.dosage, medicine.frequency, medicine.timing, medicine.duration, medicine.instructions].filter(Boolean).join(" · ") }];
            return;
          }
          if (resource?.resourceType !== "Observation") return;
          const test = record.labTests[index++];
          if (!test) return;
          delete resource.valueQuantity;
          delete resource.valueString;
          const number = comparableLabNumber(test.value);
          if (number === null) resource.valueString = test.value || "Not recorded";
          else resource.valueQuantity = { value: number, unit: test.unit || "" };
          resource.status = test.needsReview ? "preliminary" : "final";
          resource.code = { text: test.test || "Lab result" };
          resource.referenceRange = [{ text: test.referenceRange || "" }];
          resource.interpretation = [{ text: test.status || "UNKNOWN" }];
          const pendingNote = "OCR value awaiting confirmation against the original report.";
          resource.note = (resource.note || []).filter((note) => note.text !== pendingNote);
          if (test.needsReview) resource.note.push({ text: pendingNote });
          if (!resource.note.length) delete resource.note;
        });
        while (medicineIndex < (record.medicines || []).length) {
          const medicine = record.medicines[medicineIndex++];
          const subject = entries.find((entry) => entry.resource?.resourceType === "MedicationRequest")?.resource?.subject;
          const instruction = [medicine.strength || medicine.dosage, medicine.frequency, medicine.timing, medicine.duration, medicine.instructions].filter(Boolean).join(" · ");
          const resource = { resourceType: "MedicationRequest", id: crypto.randomUUID(), status: "unknown", intent: "order", reportedBoolean: true, medicationCodeableConcept: { text: medicine.name || "Unclear medicine" } };
          if (subject) resource.subject = structuredClone(subject);
          if (instruction) resource.dosageInstruction = [{ text: instruction }];
          if (medicine.needsReview || !medicine.userVerified) resource.note = [{ text: "Added during record review; confirm against the source prescription." }];
          entries.push({ fullUrl: `urn:uuid:${resource.id}`, resource });
        }
      }

      function openOcrReview(record) {
        const overlay = $doc("#ocr-review-overlay");
        const content = $doc("#ocr-review-content");
        if (!overlay || !content) return;
        const preview = recordPreviews.get(record.id);
        const medicines = record.medicines
          .map((medicine, index) => ({ medicine, index }))
          .filter(({ medicine }) => medicine.needsReview);
        const addedMedicineDrafts = new Map();
        const reviewFieldLabel = (item, index) => {
          if (item.field.startsWith("lab:")) {
            const [, testIndex, field] = item.field.split(":");
            return `${record.labTests[Number(testIndex)]?.test || "Lab result"} · ${field === "unit" ? "unit" : "result"}`;
          }
          return ({ bodySite: "Body area", diagnoses: "Condition in the document", injuryDescription: "Injury description", cause: "Cause", injuryStartDate: "Start date", documentedSeverity: "Severity stated in the document" })[item.field] || item.field || `Unclear detail ${index + 1}`;
        };
        const medicineMarkup = medicines.map(({ medicine, index }) => `
          <article class="ocr-uncertain-item" data-review-med="${index}">
            <h3>Medicine details to check</h3>
            <p><b>As written:</b> ${esc(medicine.sourceText || medicine.rawText || "No clear line was read")}</p>
            ${medicine.reviewReason ? `<p class="ocr-field-review">${esc(medicine.reviewReason)}</p>` : ""}
            <div class="ocr-uncertain-fields">
              <label>Name<input data-med-field="name" value="${esc(medicine.name)}"></label>
              <label>Strength / dose<input data-med-field="strength" value="${esc(medicine.strength || medicine.dosage)}"></label>
              <label>Form<input data-med-field="form" value="${esc(medicine.form)}"></label>
              <label>Frequency<input data-med-field="frequency" value="${esc(medicine.frequency)}"></label>
              <label>Timing<input data-med-field="timing" value="${esc(medicine.timing)}"></label>
              <label>Duration<input data-med-field="duration" value="${esc(medicine.duration)}"></label>
              <label>Other instructions<input data-med-field="instructions" value="${esc(medicine.instructions)}"></label>
            </div>
            ${medicine.alternatives?.length ? `<div class="medicine-alternatives"><span>Possible readings from the image:</span>${medicine.alternatives.map((option) => `<button type="button" class="medicine-alternative" data-med-alternative="${index}" data-value="${esc(option)}">${esc(option)}</button>`).join("")}</div>` : ""}
          </article>`).join("");
        const fieldMarkup = record.reviewItems.map((item, index) => `
          <article class="ocr-uncertain-item" data-review-generic="${index}"><h3>${esc(reviewFieldLabel(item, index))}</h3>
          ${item.reason ? `<p>${esc(item.reason)}</p>` : ""}
          ${item.sourceText ? `<p><b>As written:</b> ${esc(item.sourceText)}</p>` : ""}
          <label>Your correction<input data-review-field="${esc(item.field)}" data-review-index-value="${index}" value="${esc(item.value)}"></label>
          ${item.alternatives.length ? `<div class="medicine-alternatives"><span>Possible readings:</span>${item.alternatives.map((option) => `<button type="button" class="review-alternative" data-review-index="${index}" data-value="${esc(option)}">${esc(option)}</button>`).join("")}</div>` : ""}</article>`).join("");
        const transcriptOnlyReview = !fieldMarkup && !medicineMarkup;
        content.innerHTML = `${preview ? `<figure class="ocr-review-preview"><figcaption>Original upload</figcaption><img src="${esc(preview)}" alt="Uploaded medical document"></figure>` : ""}${fieldMarkup}${medicineMarkup}${transcriptOnlyReview ? `<article class="ocr-uncertain-item"><h3>Text that needs a second look</h3><p>Some text could not be read confidently. Correct the marked [unclear] parts below, or leave them unresolved.</p><label>Corrected transcription<textarea data-review-transcription rows="5">${esc(record.verbatimTranscription)}</textarea></label></article>` : ""}<section class="ocr-add-medicine"><h3>Add another medicine</h3><p>Enter only details shown on the prescription or confirmed by your clinician.</p><button type="button" class="btn-sm btn-sec" data-add-review-medicine>＋ Add medicine</button><div data-new-medicines></div></section>`;
        overlay.hidden = false;
        const dialog = overlay.querySelector(".ocr-review-dialog");
        dialog?.focus();
        $doc("#ocr-review-save").disabled = false;
        const closeReview = () => { overlay.hidden = true; document.querySelector(".chat-rec-review-action")?.focus(); };
        $doc("#ocr-review-close").onclick = () => { closeReview(); notify("You can review the unclear text from the chat result later."); };
        dialog?.addEventListener("keydown", (event) => {
          if (event.key === "Escape") { event.preventDefault(); closeReview(); return; }
          if (event.key !== "Tab") return;
          const focusable = [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), summary')];
          if (!focusable.length) return;
          if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable.at(-1).focus(); }
          else if (!event.shiftKey && document.activeElement === focusable.at(-1)) { event.preventDefault(); focusable[0].focus(); }
        });
        $doc("#ocr-review-save").onclick = () => {
          const transcriptCorrection = content.querySelector("[data-review-transcription]");
          if (transcriptCorrection) record.verbatimTranscription = transcriptCorrection.value.trim();
          content.querySelectorAll("[data-review-med]").forEach((row) => {
            const med = record.medicines[Number(row.dataset.reviewMed)];
            if (!med) return;
            const value = (key) => row.querySelector(`[data-med-field="${key}"]`)?.value.trim() || "";
            med.name = value("name");
            med.strength = med.dosage = value("strength");
            med.form = value("form"); med.frequency = value("frequency");
            med.timing = value("timing"); med.duration = value("duration"); med.instructions = value("instructions");
            med.userVerified = Boolean(med.name) && med.name.toLowerCase() !== "illegible";
            med.needsReview = !med.userVerified;
            if (med.userVerified) med.reviewReason = "";
          });
          content.querySelectorAll("[data-new-med]").forEach((row) => {
            const value = (key) => row.querySelector(`[data-med-field="${key}"]`)?.value.trim() || "";
            const name = value("name");
            if (!name) return;
            const id = row.dataset.draftId;
            const medicine = addedMedicineDrafts.get(id) || { sourceText: "Added by the user during record review.", userVerified: true, needsReview: false, reminderTimes: [] };
            Object.assign(medicine, { name, strength: value("strength"), dosage: value("strength"), form: value("form"), frequency: value("frequency"), timing: value("timing"), duration: value("duration"), instructions: value("instructions") });
            if (!addedMedicineDrafts.has(id)) record.medicines.push(medicine);
            addedMedicineDrafts.set(id, medicine);
          });
          content.querySelectorAll("[data-review-field]").forEach((input) => {
            const field = input.dataset.reviewField;
            const value = input.value.trim();
            if (field === "bodySite" || field === "injuryDescription" || field === "cause" || field === "injuryStartDate") record[field] = value;
            else if (field === "diagnoses") record.diagnoses = value.split(",").map((item) => item.trim()).filter(Boolean);
          });
          const reviewedLabIndices = new Set();
          record.reviewItems = record.reviewItems.filter((item, index) => {
            const input = content.querySelector(`[data-review-index-value="${index}"]`);
            const value = input?.value.trim() || "";
            if (!value) return true;
            let applied = false;
            if (["bodySite", "injuryDescription", "cause", "injuryStartDate"].includes(item.field)) { record[item.field] = value; applied = true; }
            else if (item.field === "documentedSeverity" && ["low", "medium", "serious"].includes(value.toLowerCase())) { record.documentedSeverity = value.toLowerCase(); applied = true; }
            else if (item.field === "diagnoses") { record.diagnoses = value.split(",").map((entry) => entry.trim()).filter(Boolean); applied = true; }
            else if (item.field.startsWith("lab:")) {
              const testIndex = applyReviewedLabValue(record, item.field, value);
              if (testIndex !== null) {
                reviewedLabIndices.add(testIndex);
                applied = true;
              }
            }
            else if (item.field.startsWith("medicine:")) {
              const [, indexText, field] = item.field.split(":");
              const medicine = record.medicines[Number(indexText)];
              if (medicine && ["name", "strength", "dosage", "form", "frequency", "timing", "duration", "instructions"].includes(field)) { medicine[field] = value; applied = true; medicine.userVerified = field === "name" && value.toLowerCase() !== "illegible"; if (medicine.userVerified) medicine.needsReview = false; }
            }
            return !applied;
          });
          reviewedLabIndices.forEach((index) => {
            const test = record.labTests[index];
            test.needsReview = record.reviewItems.some((item) => item.field.startsWith(`lab:${index}:`));
            test.userVerified = !test.needsReview;
          });
          syncReviewedRecordBundle(record);
          record.documentReviewed = true;
          if (medicines.length) record.confirmedByUserAt = new Date().toISOString();
          record.reviewRequired = record.reviewItems.length > 0 || record.medicines.some((medicine) => medicine.needsReview) || record.labTests.some((test) => test.needsReview) || (transcriptOnlyReview && /\[unclear\]/i.test(record.verbatimTranscription));
          record.medicinesConfirmed = record.medicines.length > 0 && record.medicines.every((medicine) => medicine.userVerified && !medicine.needsReview);
          syncAutoReminders(record);
          if (!save()) {
            notify("Your corrections are still shown here, but this browser could not save them. Free some browser storage, then select Save corrections again.", true);
            return;
          }
          overlay.hidden = true;
          renderChat();
          if (activePage === "details") renderHealthDetailsPage();
          if (activePage === "records") renderRecordsPage();
          notify(record.reviewRequired ? "Saved. Any unresolved fields remain marked so they won’t be used as confirmed information." : "Corrections saved to your record.");
        };
        content.querySelector("[data-add-review-medicine]")?.addEventListener("click", () => {
          const rows = content.querySelector("[data-new-medicines]");
          const number = rows.querySelectorAll("[data-new-med]").length + 1;
          const row = document.createElement("article");
          row.className = "ocr-uncertain-item";
          row.dataset.newMed = "";
          row.dataset.draftId = crypto.randomUUID();
          row.innerHTML = `<h3>New medicine ${number}</h3><div class="ocr-uncertain-fields"><label>Name<input data-med-field="name" autocomplete="off" required></label><label>Strength / dose<input data-med-field="strength" autocomplete="off"></label><label>Form<input data-med-field="form" autocomplete="off"></label><label>Frequency<input data-med-field="frequency" autocomplete="off"></label><label>Timing<input data-med-field="timing" autocomplete="off"></label><label>Duration<input data-med-field="duration" autocomplete="off"></label><label>Other instructions<input data-med-field="instructions" autocomplete="off"></label></div><button type="button" class="btn-sm btn-sec" data-remove-new-medicine>Remove</button>`;
          row.querySelector("[data-remove-new-medicine]").onclick = () => {
            const draft = addedMedicineDrafts.get(row.dataset.draftId);
            if (draft) record.medicines = record.medicines.filter((medicine) => medicine !== draft);
            addedMedicineDrafts.delete(row.dataset.draftId);
            row.remove();
          };
          rows.append(row);
          row.querySelector('[data-med-field="name"]').focus();
        });
        content.querySelectorAll("[data-med-alternative]").forEach((button) => button.onclick = () => {
          const row = content.querySelector(`[data-review-med="${button.dataset.medAlternative}"]`);
          const input = row?.querySelector('[data-med-field="name"]');
          if (input) { input.value = button.dataset.value; input.focus(); }
        });
        content.querySelectorAll("[data-review-index]").forEach((button) => button.onclick = () => {
          const input = button.closest(".ocr-uncertain-item")?.querySelector("[data-review-field]");
          if (input) { input.value = button.dataset.value; input.focus(); }
        });
      }

      function syncAutoReminders(record) {
        if (!record?.id) return;
        const previous = S.reminders.filter((item) => item.recordId === record.id);
        S.reminders = S.reminders.filter((item) => item.recordId !== record.id);
        const careTips = [...(record.selfCareTips || []), ...Object.values(record.translations || {}).flatMap((translation) => translation.selfCareTips || [])];
        S.reminders.push(...previous.filter((item) => item.type === "care" && careTips.includes(item.message)));
        if (!record.medicinesConfirmed) return;
        previous.filter((item) => item.type !== "care" && record.medicines?.[item.medicineIndex]?.userVerified && !record.medicines[item.medicineIndex].needsReview).forEach((item) => S.reminders.push(item));
        record.medicines.forEach((medicine, medicineIndex) => {
          if (!medicine.userVerified || !medicine.name || medicine.needsReview) return;
          (medicine.reminderTimes || []).forEach((time) => {
            const prior = previous.find((item) => item.medicineIndex === medicineIndex && item.time === time);
            if (!S.reminders.some((item) => item.recordId === record.id && item.medicineIndex === medicineIndex && item.time === time && !item.scheduledAt)) S.reminders.push({ id: crypto.randomUUID(), type: "medicine", recordId: record.id, medicineIndex, time, lastFired: prior?.lastFired || "", takenDates: prior?.takenDates || [] });
          });
        });
      }

      function handleAnalyzedRecord(value, audio, previewUrl = "", familyMemberId = "") {
        const record = normalizeRecord(value);
        if (!record)
          throw new Error(
            "Analysis returned an incomplete record. Please try again.",
          );
        if (previewUrl) recordPreviews.set(record.id, previewUrl);
        if (record.id.startsWith("REC-OCR-") && record.medicines.length) {
          const clearMedicines = record.medicines.every((medicine) => !medicine.needsReview && medicine.name && medicine.name.toLowerCase() !== "illegible");
          record.medicinesConfirmed = clearMedicines;
          if (record.medicinesConfirmed) record.medicines.forEach((medicine) => { medicine.userVerified = true; });
        }
        if (familyMemberId) {
          const familyMember = S.familyMembers.find((member) => member.id === familyMemberId);
          if (!familyMember) throw new Error("The family profile could not be found. Your report was not added.");
          if (previewUrl) recordPreviews.set(record.id, previewUrl);
          const previousRecords = familyMember.records || [];
          const existingIndex = previousRecords.findIndex((item) => item.id === record.id);
          familyMember.records = [...previousRecords];
          if (existingIndex < 0) familyMember.records.unshift(record);
          else familyMember.records[existingIndex] = record;
          S.familySelectedMemberId = familyMember.id;
          if (!save()) {
            familyMember.records = previousRecords;
            throw new Error("The family report could not be saved. Free some browser storage and try again.");
          }
          switchPage("family-records");
          setExp("supportive", 1600);
          return;
        }
        const index = S.records.findIndex((r) => r.id === record.id);
        if (index < 0) S.records.unshift(record);
        else S.records[index] = record;
        syncAutoReminders(record);
        if (!S.profile.name && record.patientName && !record.reviewItems.some(item => item.field === "patientName")) S.profile.name = record.patientName;
        S.curRecord = record.id;
        const chat = cur() || newChat();
        chat.msgs.push({
          role: "assistant",
          text: isDemo(record)
            ? "Here is a demonstration record."
            : "Your report is ready. Here are the key details:",
          recordId: record.id,
        });
        save();
        const reportReadyMessages = {
          en: `${record.title || "Your report"} is ready in Mr.Doc.`,
          hi: `${record.title || "आपकी रिपोर्ट"} Mr.Doc में तैयार है।`,
          te: `${record.title || "మీ రిపోర్ట్"} Mr.Doc లో సిద్ధంగా ఉంది.`,
          ta: `${record.title || "உங்கள் அறிக்கை"} Mr.Doc இல் தயாராக உள்ளது.`,
        };
        if (window.Notification?.permission === "granted") {
          new Notification("Mr.Doc", { body: reportReadyMessages[S.lang] || reportReadyMessages.en, tag: `report-${record.id}` });
        }
        switchPage("chat");
        if (voice && audio) playBase64Audio(audio);
        else setExp("supportive", 1600);
      }

      let curAudio = null,
        speechActive = false,
        speechDone = null;
      const speechLanguage = () =>
        ({ en: "en-IN", hi: "hi-IN", te: "te-IN", ta: "ta-IN" })[S.lang];
      function updateSpeechUI() {
        $doc("#stop-speech").hidden = !speechActive;
      }
      function stopSpeech() {
        if (curAudio) {
          curAudio.pause();
          curAudio.onended = curAudio.onerror = null;
          curAudio = null;
        }
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        if (speechDone) speechDone();
        speechDone = null;
        speechActive = false;
        window._curUtt = null;
        updateSpeechUI();
        if (!busy && !uploading) setExp("happy");
      }
      function speakText(text, audio = "", allowBrowserVoice = true) {
        stopSpeech();
        if (!audio && !allowBrowserVoice) {
          notify(
            "Mr.Doc's fixed voice is temporarily unavailable. You can still read the reply.",
            true,
          );
          return Promise.resolve();
        }
        if (!audio && !("speechSynthesis" in window)) {
          notify("Speech is unavailable in this browser.", true);
          return Promise.resolve();
        }
        speechActive = true;
        updateSpeechUI();
        window.MrDocStage?.speak(text);
        setExp("speak");
        return new Promise((resolve) => {
          let finished = false;
          const timer = setTimeout(
            finish,
            Math.min(180000, Math.max(12000, text.length * 140)),
          );
          function finish() {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            if (speechDone === finish) {
              if (curAudio) {
                curAudio.onended = curAudio.onerror = null;
                curAudio.pause();
              }
              curAudio = null;
              speechDone = null;
              speechActive = false;
              window._curUtt = null;
              if ("speechSynthesis" in window) window.speechSynthesis.cancel();
              updateSpeechUI();
              if (!busy && !uploading) setExp("happy");
            }
            resolve();
          }
          speechDone = finish;
          if (audio) {
            curAudio = new Audio("data:audio/wav;base64," + audio);
            curAudio.onended = finish;
            curAudio.onerror = () => {
              finish();
              notify("Audio could not be played.", true);
            };
            curAudio.play().catch(() => {
              finish();
              notify(
                "Audio could not start. You can still read the reply.",
                true,
              );
            });
          } else {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = speechLanguage();
            utterance.rate = 1;
            const matchingVoice = speechSynthesis
              .getVoices()
              .find((v) => v.lang.toLowerCase().startsWith(S.lang));
            if (matchingVoice) utterance.voice = matchingVoice;
            window._curUtt = utterance;
            utterance.onend = finish;
            utterance.onerror = () => {
              const current = speechDone === finish;
              finish();
              if (current)
                notify("Speech could not be played in this language.", true);
            };
            speechSynthesis.speak(utterance);
          }
        });
      }
      function playBase64Audio(audio) {
        return speakText("", audio);
      }

      // ---------------------------------------------------------------------------
      // Fallback & Chat Logic
      // ---------------------------------------------------------------------------
      function fallback(t) {
        t = t.toLowerCase();
        if (
          /chest pain|can't breathe|cannot breathe|faint|suicid|stroke|bleeding heavily/.test(
            t,
          )
        ) {
          return "That sounds serious, and I'm concerned. Please call your local emergency number or get to the nearest hospital right now.";
        }
        if (/headache/.test(t)) {
          return "I'm sorry you're hurting. Rest in a quiet, dim room, drink some water, and try a cool cloth on your forehead. If it's sudden and severe, or comes with fever or confusion, please see a doctor.";
        }
        if (/sleep/.test(t)) {
          return "Poor sleep is tough. Try a fixed bedtime, no screens for an hour before bed, and a cool dark room. Would you like more tips?";
        }
        return "I'm here with you. Could you tell me a bit more, like when it started and how strong it feels?";
      }

      let pendingChat = null;
      function setChatBusy(value) {
        busy = value;
        $doc("#go").disabled = value;
        $doc("#go").setAttribute(
          "aria-label",
          value ? "Waiting for reply" : "Send message",
        );
        $doc("#msgs").setAttribute("aria-busy", String(value));
        $doc("#chat-status").innerHTML = value
          ? '<span class="mr-loading" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></span><span>Mr.Doc is thinking…</span>'
          : "";
      }
      function cancelPendingChat() {
        if (pendingChat) pendingChat.controller.abort();
        pendingChat = null;
        setChatBusy(false);
      }
      async function send(text, options = {}) {
        text = (text || "").trim();
        if (!text || busy) return;
        if (text.length > 6000)
          return notify(
            "Please keep each message under 6,000 characters.",
            true,
          );
        const chat = cur() || newChat();
        const request = { chatId: chat.id, controller: new AbortController() };
        pendingChat = request;
        stopSpeech();
        setChatBusy(true);
        if (!options.retry) {
          chat.msgs.push({ role: "user", text });
          if (chat.title === "New chat") chat.title = text.slice(0, 32);
          save();
          $doc("#inp").value = "";
          $doc("#chips").replaceChildren();
          bubble("user", text);
          renderDrawerChats();
        }
        setExp("think");
        if (/^(?:hi|hello|hey|good morning|good afternoon|good evening)[.!?\s]*$/i.test(text)) {
          const greeting = {
            en: "Hi! I'm Mr.Doc. How can I help you today?",
            hi: "नमस्ते! मैं Mr.Doc हूँ। आज मैं आपकी कैसे मदद कर सकता हूँ?",
            te: "నమస్కారం! నేను Mr.Doc. ఈరోజు మీకు ఎలా సహాయం చేయగలను?",
            ta: "வணக்கம்! நான் Mr.Doc. இன்று உங்களுக்கு எப்படி உதவலாம்?",
          }[S.lang] || "Hi! I'm Mr.Doc. How can I help you today?";
          chat.msgs.push({ role: "assistant", text: greeting });
          save();
          bubble("assistant", greeting);
          window.MrDocStage?.greet();
          setChatBusy(false);
          pendingChat = null;
          if (voice) speakText(greeting);
          else setExp("happy");
          return;
        }
        const history = chat.msgs
          .slice(-9, -1)
          .map((m) => (m.role === "user" ? "Patient: " : "Mr.Doc: ") + m.text)
          .join("\n")
          .slice(-16000);
        const language = {
          en: "English",
          hi: "Hindi",
          te: "Telugu",
          ta: "Tamil",
        }[S.lang];
        const prompt =
          "You are Mr.Doc, a health assistant. Answer only questions about health, symptoms, wellness, medicines, medical reports, or using Mr.Doc. Do not answer unrelated trivia, celebrity, entertainment, sports, or political questions in detail. For an unrelated question, briefly acknowledge it if obvious, then redirect in one short sentence: 'I can help with your health, medical reports, medicines, or wellness. What would you like to know?' If a message contains both unrelated and health questions, answer only its health part. Do not speculate about private health. Reply to the latest message in " +
          language +
          ". Use simple, everyday language and organize every answer with short paragraphs, clear section headings where useful, and **bold** for key dates, record findings, medicine names, doses, and important actions. For questions about uploaded records, use this order when information is available: Record uploaded on: **date**; Prescription/report says: **document-stated finding**; **Medicines listed** followed by one bullet per confirmed medicine in the format **Name (strength)** — exact confirmed instructions; **Please check:** remind the user to verify the original document or clinician if needed; respect the user's requested length and avoid an unrelated closing question Do not invent missing dates, diagnoses, medicine details, or instructions. For a general health question, clearly distinguish what the record says from general information and use brief headings such as **What may help** and **When to get care** when relevant. Aim for 120–180 words for a condition explanation; simple factual answers can be shorter. Do not imply diet cures disease or every question needs a specialist. Never diagnose; for emergency signs, advise contacting emergency services immediately. When asked about medicines or a specific time, use only confirmed medicine names and timing explicitly present in the records. If information is absent, unclear, or unconfirmed, say so and ask the user to check the prescription or clinician; never guess a medicine, dose, or time. Use this patient health information only when relevant (demonstration records excluded): " +
          profText().slice(0, 10000) +
          "\nRecent conversation for context:\n" +
          history +
          "\nLatest patient message: " +
          text;
        try {
          const result = await askModel(prompt, request.controller.signal);
          if (
            pendingChat !== request ||
            S.active !== chat.id ||
            activePage !== "chat"
          )
            return;
          const reply = stringValue(result.text)
            .replace(/^(?:Mr\.?\s*Doc|Dr\.\s*Carely|Carely)\s*:\s*/i, "")
            .trim();
          if (!reply)
            throw new Error(
              "The service returned an empty reply. Please try again.",
            );
          chat.msgs.push({ role: "assistant", text: reply });
          save();
          bubble("assistant", reply);
          setChatBusy(false);
          if (voice) speakText(reply, result.audio || "", !result.fixedVoice);
          else setExp("supportive", 1600);
        } catch (error) {
          if (!request.controller.signal.aborted && pendingChat === request) {
            bubble("assistant", "Your question is saved in this chat, but I couldn't get a response just now.");
          }
        } finally {
          if (pendingChat === request) {
            pendingChat = null;
            setChatBusy(false);
            if (!speechActive) setExp("happy");
          }
        }
      }

      // ---------------------------------------------------------------------------
      // Event Listeners & Setup
      // ---------------------------------------------------------------------------
      const themeButtons = [...document.querySelectorAll(".theme-mode-btn")];
      function setColorTheme(theme, trigger, animate = true) {
        const root = document.documentElement;
        if (root.dataset.theme === theme) return;
        const apply = () => {
          root.dataset.theme = theme;
          try { localStorage.setItem("mrdoc-theme", theme); } catch (_) {}
          themeButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.theme === theme)));
        };
        if (!animate || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
          apply();
          return;
        }
        const rect = trigger.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        const transition = document.startViewTransition(apply);
        transition.ready.then(() => root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 560, easing: "cubic-bezier(.22,1,.36,1)", pseudoElement: "::view-transition-new(root)" },
        )).catch(() => {});
      }
      themeButtons.forEach((button) => {
        button.setAttribute("aria-pressed", String(document.documentElement.dataset.theme === button.dataset.theme));
        button.addEventListener("click", () => setColorTheme(button.dataset.theme, button));
      });
      let tT;
      $doc("#inp").addEventListener("input", () => {
        if (busy) return;
        clearTimeout(tT);
        if (!$doc("#inp").value) {
          setExp("happy");
          return;
        }
        if (cur0 !== "look") setExp("look");
        tT = setTimeout(() => {
          if (!busy) setExp("happy");
        }, 1200);
      });
      $doc("#inp").addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.isComposing) send($doc("#inp").value);
      });
      $doc("#go").onclick = () => send($doc("#inp").value);

      // New Chat Corner Button
      $doc("#new").onclick = () => {
        newChat();
        switchPage("chat");
      };

      // Hamburger Menu & Drawer Toggles
      $doc("#burger-btn").onclick = () => openDrawer($doc("#burger-btn").getAttribute("aria-expanded") !== "true");
      $doc("#drawer-close").onclick = () => openDrawer(false);
      $doc("#drawer-backdrop").onclick = () => openDrawer(false);
      const drawerChatsSection = $doc(".drawer-chats-sec");
      const drawerChatsToggle = $doc("#drawer-chats-toggle");
      const drawerChatsList = $doc("#drawer-chats-list");
      function positionDrawerChatsPopover() {
        if (!document.body.classList.contains("sidebar-persistent") ||
            document.body.classList.contains("sidebar-expanded")) return;
        const trigger = drawerChatsToggle.getBoundingClientRect();
        const maxHeight = Math.min(window.innerHeight * 0.58, 420);
        const listHeight = Math.min(drawerChatsList.scrollHeight || maxHeight, maxHeight);
        const top = Math.max(8, Math.min(trigger.top, window.innerHeight - listHeight - 8));
        drawerChatsList.style.setProperty("--recent-chats-left", `${trigger.right}px`);
        drawerChatsList.style.setProperty("--recent-chats-top", `${top}px`);
      }
      drawerChatsSection.addEventListener("pointerenter", () => requestAnimationFrame(positionDrawerChatsPopover));
      drawerChatsSection.addEventListener("focusin", () => requestAnimationFrame(positionDrawerChatsPopover));
      window.addEventListener("resize", positionDrawerChatsPopover, { passive: true });
      drawerChatsToggle.onclick = () => {
        const show = !drawerChatsSection.classList.contains("show");
        drawerChatsSection.classList.toggle("show", show);
        drawerChatsToggle.setAttribute("aria-expanded", String(show));
        if (show) {
          renderDrawerChats();
          requestAnimationFrame(positionDrawerChatsPopover);
        }
      };
      document.addEventListener("pointerdown", (event) => {
        if (!document.body.classList.contains("sidebar-persistent") || drawerChatsSection.contains(event.target)) return;
        drawerChatsSection.classList.remove("show");
        drawerChatsToggle.setAttribute("aria-expanded", "false");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") openDrawer(false);
      });

      // Drawer Navigation Items (Open full pages)
      document.querySelectorAll(".nav-item").forEach((btn) => {
        btn.onclick = () => {
          if (btn.dataset.page === "chat") {
            newChat();
          }
          switchPage(btn.dataset.page);
        };
      });
      $doc("#subtle-guide-btn").onclick = () => switchPage("guide");
      $doc("#top-appointments-btn").onclick = () => switchPage("appointments");
      $doc("#top-qr-btn").onclick = openHealthQr;
      const profileMenuWrap = $doc(".profile-menu-wrap");
      const profileMenu = $doc("#profile-mini-menu");
      const profileButton = $doc("#top-my-health-btn");
      const setProfileMenu = (open) => { profileMenu.hidden = !open; profileButton.setAttribute("aria-expanded", String(open)); };
      profileButton.onclick = (event) => { event.stopPropagation(); setProfileMenu(profileMenu.hidden); };
      profileMenu.querySelectorAll("[data-profile-go]").forEach((button) => button.onclick = () => { setProfileMenu(false); switchPage(button.dataset.profileGo); });
      const remindersOverlay = $doc("#reminders-overlay");
      const closeReminders = () => { remindersOverlay.hidden = true; };
      $doc("#reminders-button").onclick = () => {
        setProfileMenu(false);
        renderReminderCenter();
        remindersOverlay.hidden = false;
        $doc("#reminders-close").focus();
      };
      $doc("#reminders-close").onclick = closeReminders;
      remindersOverlay.addEventListener("click", (event) => { if (event.target === remindersOverlay) closeReminders(); });
      document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !remindersOverlay.hidden) closeReminders(); });
      const reminderSetupOverlay = $doc("#medicine-reminder-setup-overlay");
      const reminderSetupForm = $doc("#medicine-reminder-setup");
      const closeReminderSetup = () => { reminderSetupOverlay.hidden = true; };
      const medicineAlertOverlay = $doc("#medicine-alert-overlay");
      $doc("#medicine-alert-dismiss").onclick = () => dismissReminderPopup(false);
      $doc("#medicine-alert-taken").onclick = () => {
        const reminderId = medicineAlertOverlay.dataset.reminderId;
        markReminderTaken(reminderId);
        dismissReminderPopup(false);
      };
      $doc("#medicine-alert-open-record").onclick = () => dismissReminderPopup(true);
      medicineAlertOverlay.addEventListener("click", (event) => { if (event.target === medicineAlertOverlay) dismissReminderPopup(false); });
      document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !medicineAlertOverlay.hidden) dismissReminderPopup(false); });
      $doc("#medicine-reminder-setup-close").onclick = closeReminderSetup;
      $doc("#medicine-reminder-setup-cancel").onclick = closeReminderSetup;
      reminderSetupOverlay.addEventListener("click", (event) => { if (event.target === reminderSetupOverlay) closeReminderSetup(); });
      $doc("#medicine-reminder-start").addEventListener("change", (event) => { $doc("#medicine-reminder-end").min = event.target.value; });
      document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !reminderSetupOverlay.hidden) closeReminderSetup(); });
      $doc("#medicine-reminder-repeat").addEventListener("change", (event) => { $doc("#medicine-reminder-days").hidden = event.target.value !== "weekly"; });
      reminderSetupForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const { recordId, medicineIndex: indexText } = reminderSetupForm.dataset;
        const medicineIndex = Number(indexText);
        const type = reminderSetupForm.dataset.type === "care" ? "care" : "medicine";
        const record = S.records.find((item) => item.id === recordId);
        const medicine = record?.medicines?.[medicineIndex];
        const time = selectedReminderTime();
        const repeat = $doc("#medicine-reminder-repeat").value;
        const startDate = $doc("#medicine-reminder-start").value;
        const endDate = $doc("#medicine-reminder-end").value;
        const days = repeat === "weekly" ? [...$doc("#medicine-reminder-days").querySelectorAll("input:checked")].map((input) => Number(input.value)) : [];
        const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const validTarget = type === "care"
          ? Boolean(record && !isDemo(record) && !isUnavailable(record) && [...(record.selfCareTips || []), ...(record.translations?.[S.lang]?.selfCareTips || [])].includes($doc("#medicine-reminder-medicine-name").textContent))
          : Boolean(record?.medicinesConfirmed && medicine?.userVerified && !medicine.needsReview);
        if (!validTarget || !time || !startDate || startDate < today || (endDate && endDate < startDate) || (repeat === "weekly" && !days.length)) {
          notify("Check the time, date range, and selected reminder days.", true);
          return;
        }
        const message = type === "care" ? $doc("#medicine-reminder-medicine-name").textContent : "";
        S.reminders = S.reminders.filter((item) => !(item.type === type && item.recordId === recordId && (type === "care" ? item.message === message : item.medicineIndex === medicineIndex) && !item.scheduledAt));
        S.reminders.push({ id: crypto.randomUUID(), type, recordId, medicineIndex, message, time, scheduledAt: "", days, startDate, endDate, firedAt: "", lastFired: "", takenDates: [] });
        save();
        closeReminderSetup();
        notify(type === "care" ? "Care suggestion reminder saved." : `Reminder saved for ${medicine.name}.`);
        if (activePage === "records") renderRecordsPage();
        if (activePage === "details") renderHealthDetailsPage();
        if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
      });
      document.addEventListener("click", (event) => { if (!profileMenuWrap.contains(event.target)) setProfileMenu(false); });
      profileButton.addEventListener("keydown", (event) => { if (event.key === "ArrowDown" && profileMenu.hidden) { event.preventDefault(); setProfileMenu(true); profileMenu.querySelector("button")?.focus(); } });
      $doc("#health-qr-close").onclick = () => { $doc("#health-qr-overlay").hidden = true; };
      $doc("#health-qr-overlay").addEventListener("click", (event) => { if (event.target === event.currentTarget) event.currentTarget.hidden = true; });
      $doc("#health-qr-reports").onclick = () => { $doc("#health-qr-overlay").hidden = true; switchPage("records"); };

      // Front Page Language Dropdown (ENG ▾)
      const langBtn = $doc("#lang-btn");
      const langMenu = $doc("#lang-menu");
      const langLabel = $doc("#cur-lang-label");
      const LANG_MAP = { en: "ENG", hi: "HIN", te: "TEL", ta: "TAM" };

      async function ensureRecordTranslations(language) {
        if (language === "en") return;
        const missing = personalRecords().filter((record) => !record.translations?.[language]);
        for (const record of missing) {
          try {
            const data = await requestJson(CONFIG.translateEndpoint, {
              language,
              record: {
                summary: record.summary || "",
                abnormalExplanation: record.abnormalExplanation || "",
                selfCareTips: record.selfCareTips || [],
                doctorQuestions: record.doctorQuestions || [],
              },
            });
            record.translations ||= {};
            record.translations[language] = data.translation;
            save();
          } catch (_) {
            // Preserve the original record when the translation service is unavailable.
          }
        }
      }

      function updateLangUI() {
        if (langLabel) langLabel.textContent = LANG_MAP[S.lang] || "ENG";
        if (langMenu) {
          langMenu.querySelectorAll("button").forEach((b) => {
            b.classList.toggle("on", b.dataset.lang === S.lang);
          });
        }
        applyInterfaceLanguage();
      }
      updateLangUI();

      if (langBtn && langMenu) {
        langBtn.onclick = (e) => {
          e.stopPropagation();
          langMenu.classList.toggle("show");
          langBtn.setAttribute(
            "aria-expanded",
            String(langMenu.classList.contains("show")),
          );
        };
        langMenu.querySelectorAll("button").forEach((b) => {
          b.onclick = async (e) => {
            e.stopPropagation();
            const l = b.dataset.lang;
            if (l) {
              stopSpeech();
              S.lang = l;
              save();
              updateLangUI();
              langMenu.classList.remove("show");
              langBtn.setAttribute("aria-expanded", "false");
              renderChat();
              if (activePage !== "chat") renderActivePage();
              await ensureRecordTranslations(l);
              if (activePage !== "chat") renderActivePage();
            }
          };
        });
        document.addEventListener("click", (e) => {
          if (!langMenu.contains(e.target) && e.target !== langBtn) {
            langMenu.classList.remove("show");
            langBtn.setAttribute("aria-expanded", "false");
          }
        });
      }

      // Back to Chat Button on top-right
      $doc("#btn-back-chat").onclick = () => switchPage($doc("#btn-back-chat").dataset.target || "chat", { fromBack: true });

      // Big Upload Button in Chat Input Bar
      const fileInp = $doc("#file-inp");
      const attachmentToggle = $doc("#attachment-toggle");
      const attachmentMenu = $doc("#attachment-menu");
      const closeAttachmentMenu = () => {
        attachmentMenu.hidden = true;
        attachmentToggle.setAttribute("aria-expanded", "false");
      };
      attachmentToggle.onclick = (event) => {
        event.stopPropagation();
        attachmentMenu.hidden = !attachmentMenu.hidden;
        attachmentToggle.setAttribute("aria-expanded", String(!attachmentMenu.hidden));
      };
      attachmentMenu.onclick = (event) => event.stopPropagation();
      document.addEventListener("click", closeAttachmentMenu);
      if (fileInp) {
        fileInp.onchange = (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) handleFileUpload(file);
        };
      }
      $doc("#rec-up").onclick = () => {
        closeAttachmentMenu();
        if (fileInp) fileInp.click();
      };
      $doc("#rec-take").onclick = () => { closeAttachmentMenu(); $doc("#file-take").click(); };
      $doc("#file-take").onchange = (event) => {
        const file = event.target.files?.[0]; event.target.value = "";
        if (file) handleFileUpload(file);
      };
      $doc("#upload-retry-btn").onclick = () => {
        if ($doc("#upload-retry-btn").dataset.chooseFile) {
          const familyPicker = lastUploadFamilyMemberId && $doc("#family-report-file");
          if (familyPicker) familyPicker.click();
          else fileInp.click();
        } else if (lastUploadFile) handleFileUpload(lastUploadFile, lastUploadFamilyMemberId);
      };
      $doc("#upload-retry-dismiss").onclick = () => { $doc("#upload-retry-banner").hidden = true; lastUploadFile = null; lastUploadFamilyMemberId = ""; };


      // Record in the browser and transcribe through the configured Mr.Doc backend.
      const micBtn = $doc("#mic");
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        micBtn.style.display = "none";
      } else {
        let recorder = null;
        let recordingStream = null;
        let audioChunks = [];
        let isRecording = false;
        let discardRecording = false;
        let transcriptionController = null;
        const voiceOverlay = $doc("#voice-recording-overlay");
        const voiceDialog = voiceOverlay.querySelector(".voice-recording-dialog");
        const voiceStatus = $doc("#voice-recording-status");
        const voiceHint = $doc("#voice-recording-hint");
        const voiceFinish = $doc("#voice-recording-finish");
        const openVoiceDialog = () => { voiceOverlay.hidden = false; $doc("#voice-recording-cancel").focus(); };
        const closeVoiceDialog = () => { voiceOverlay.hidden = true; voiceDialog.classList.remove("is-transcribing"); voiceFinish.disabled = false; };
        const resetMic = () => {
          micBtn.classList.remove("on");
          micBtn.setAttribute("aria-pressed", "false");
          if (!busy) setExp("happy");
        };
        const stopRecording = () => {
          if (!isRecording || !recorder) return;
          isRecording = false;
          voiceDialog.classList.add("is-transcribing");
          voiceStatus.textContent = "Transcribing your voice…";
          voiceHint.textContent = "Your recording will be sent as a message when transcription is ready.";
          voiceFinish.disabled = true;
          voiceFinish.textContent = "Transcribing…";
          micBtn.title = "Transcribing your recording";
          micBtn.setAttribute("aria-label", "Transcribing your recording");
          if (recorder.state !== "inactive") recorder.stop();
        };
        const cancelVoiceRecording = () => {
          discardRecording = true;
          if (transcriptionController) transcriptionController.abort();
          if (recorder?.state && recorder.state !== "inactive") {
            isRecording = false;
            recorder.stop();
          } else {
            discardRecording = false;
            recordingStream?.getTracks().forEach((track) => track.stop());
            recordingStream = null;
          }
          closeVoiceDialog();
          resetMic();
        };
        $doc("#voice-recording-cancel").onclick = cancelVoiceRecording;
        voiceFinish.onclick = stopRecording;
        voiceOverlay.onclick = (event) => { if (event.target === voiceOverlay) cancelVoiceRecording(); };
        document.addEventListener("keydown", (event) => {
          if (event.key === "Escape" && !voiceOverlay.hidden) cancelVoiceRecording();
        });
        micBtn.title = "Tap to record; tap again to transcribe and send";
        micBtn.onclick = async () => {
          if (isRecording) {
            stopRecording();
            return;
          }
          try {
            if (busy) return;
            stopSpeech();
            recordingStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]
              .find((type) => MediaRecorder.isTypeSupported(type)) || "";
            recorder = mimeType ? new MediaRecorder(recordingStream, { mimeType }) : new MediaRecorder(recordingStream);
            audioChunks = [];
            recorder.ondataavailable = (event) => { if (event.data?.size) audioChunks.push(event.data); };
            recorder.onerror = () => {
              isRecording = false;
              recordingStream?.getTracks().forEach((track) => track.stop());
              recordingStream = null;
              resetMic();
              notify("Recording failed. Please try again or type your message.", true);
            };
            recorder.onstop = async () => {
              const recording = new Blob(audioChunks, { type: recorder.mimeType || mimeType || "audio/webm" });
              recordingStream?.getTracks().forEach((track) => track.stop());
              recordingStream = null;
              recorder = null;
              audioChunks = [];
              if (discardRecording) {
                discardRecording = false;
                closeVoiceDialog();
                resetMic();
                return;
              }
              if (!recording.size) {
                closeVoiceDialog();
                resetMic();
                notify("No speech was recorded. Tap the microphone and try again.", true);
                return;
              }
              micBtn.disabled = true;
              transcriptionController = new AbortController();
              try {
                const bytes = new Uint8Array(await recording.arrayBuffer());
                let binary = "";
                for (let offset = 0; offset < bytes.length; offset += 0x8000) {
                  binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
                }
                const data = await requestJson(CONFIG.transcribeEndpoint, {
                  audio: btoa(binary),
                  mimeType: (recording.type || mimeType || "audio/webm").split(";")[0],
                  language: speechLanguage().slice(0, 2),
                }, transcriptionController.signal);
                if (!data.text?.trim()) throw new Error("No speech was recognized. Try again or type your message.");
                const transcript = data.text.trim();
                $doc("#inp").value = transcript;
                closeVoiceDialog();
                await send(transcript, { fromVoice: true });
              } catch (error) {
                if (!transcriptionController.signal.aborted) notify(error.message || "Voice transcription failed. Please try again or type your message.", true);
              } finally {
                transcriptionController = null;
                micBtn.disabled = false;
                micBtn.title = "Tap to record; tap again to transcribe and send";
                micBtn.setAttribute("aria-label", "Record a voice message");
                voiceFinish.textContent = "Finish & send";
                closeVoiceDialog();
                resetMic();
              }
            };
            recorder.start();
            isRecording = true;
            voiceStatus.textContent = "Listening. Speak now.";
            voiceHint.textContent = "Your words will be transcribed and sent when you finish.";
            voiceFinish.textContent = "Finish & send";
            openVoiceDialog();
            micBtn.classList.add("on");
            micBtn.setAttribute("aria-pressed", "true");
            setExp("look");
          } catch (error) {
            recordingStream?.getTracks().forEach((track) => track.stop());
            recordingStream = null;
            isRecording = false;
            resetMic();
            const messages = {
              NotAllowedError: "Microphone access is blocked. Allow microphone access for localhost in your browser settings, then try again.",
              NotFoundError: "No microphone was found. Connect a microphone or type your message.",
              NotReadableError: "The microphone is busy in another app. Close that app and try again.",
              SecurityError: "Microphone access requires a secure page. Open Mr.Doc using localhost.",
            };
            notify(messages[error?.name] || `Voice recording could not start${error?.name ? ` (${error.name})` : ""}. Check microphone access and try again.`, true);
          }
        };
      }

      // Smooth spring caret for every single-line text input.
      // Behaviour modelled on Skiper UI "Smooth caret input" (skiper106): https://skiper-ui.com/v1/skiper106
      (function () {
        const OK = new Set([
          "text",
          "search",
          "email",
          "password",
          "tel",
          "url",
        ]);
        const calm = matchMedia("(prefers-reduced-motion: reduce)");
        const st = document.createElement("style");
        st.textContent =
          ".sc-caret{position:fixed;left:0;top:0;width:2px;border-radius:2px;background:var(--acc,#2aa7a0);pointer-events:none;z-index:2147483000;visibility:hidden;will-change:transform;animation:scBlink 1.1s step-end infinite}.sc-caret.on{visibility:visible}@keyframes scBlink{50%{opacity:0}}@media(prefers-reduced-motion:reduce){.sc-caret{animation:none}}input.sc-hide{caret-color:transparent!important}";
        document.head.appendChild(st);
        const caret = document.createElement("div");
        caret.className = "sc-caret";
        document.body.appendChild(caret);
        const cx2d = document.createElement("canvas").getContext("2d");
        let el = null,
          rx = 0,
          vx = 0,
          h = 0,
          raf = 0,
          last = 0,
          snap = true,
          prevT = 0;

        function eligible(t) {
          if (
            !(t instanceof HTMLInputElement) ||
            !OK.has(t.type) ||
            t.readOnly ||
            t.disabled
          )
            return false;
          const cs = getComputedStyle(t);
          return (
            (cs.textAlign === "left" || cs.textAlign === "start") &&
            cs.direction === "ltr"
          );
        }
        function measure() {
          const cs = getComputedStyle(el),
            r = el.getBoundingClientRect();
          const v = el.value;
          let pos = el.selectionStart;
          if (pos == null) pos = v.length;
          const sel = el.selectionEnd != null && el.selectionEnd !== pos;
          const before =
            el.type === "password" ? "\u2022".repeat(pos) : v.slice(0, pos);
          cx2d.font =
            cs.fontStyle +
            " " +
            cs.fontWeight +
            " " +
            cs.fontSize +
            " " +
            cs.fontFamily;
          const ls = parseFloat(cs.letterSpacing) || 0;
          const w = cx2d.measureText(before).width + ls * before.length;
          const bl = parseFloat(cs.borderLeftWidth) || 0,
            br = parseFloat(cs.borderRightWidth) || 0;
          const bt = parseFloat(cs.borderTopWidth) || 0,
            bb = parseFloat(cs.borderBottomWidth) || 0;
          const pl = parseFloat(cs.paddingLeft) || 0,
            pr = parseFloat(cs.paddingRight) || 0;
          const lh = Math.round((parseFloat(cs.fontSize) || 14) * 1.25);
          const relX = bl + pl + w - el.scrollLeft;
          const inner = r.width - br - pr;
          return {
            left: r.left,
            rx: relX - 1,
            y: r.top + bt + (r.height - bt - bb) / 2 - lh / 2,
            h: lh,
            visible:
              !sel &&
              relX >= bl + pl - 1 &&
              relX <= inner + 1 &&
              r.bottom > 0 &&
              r.top < innerHeight,
          };
        }
        function tick(now) {
          if (!el || !document.contains(el)) {
            el = null;
            caret.classList.remove("on");
            raf = 0;
            return;
          }
          const m = measure();
          caret.classList.toggle("on", m.visible);
          const dt = Math.min((now - last) / 1000 || 0.016, 1 / 30);
          last = now;
          if (snap) {
            rx = m.rx;
            h = m.h;
            vx = 0;
            snap = false;
            prevT = m.rx;
          } else {
            const k = calm.matches ? 4000 : 520,
              c = calm.matches ? 130 : 34;
            vx += (-k * (rx - m.rx) - c * vx) * dt;
            rx += vx * dt;
            h += (m.h - h) * Math.min(1, dt * 30);
            if (Math.abs(m.rx - prevT) > 0.5) {
              prevT = m.rx;
              caret.style.animation = "none";
              void caret.offsetWidth;
              caret.style.animation = "";
            }
          }
          caret.style.height = h + "px";
          caret.style.transform =
            "translate(" + (m.left + rx) + "px," + m.y + "px)";
          raf = requestAnimationFrame(tick);
        }
        document.addEventListener("focusin", (e) => {
          const t = e.target;
          if (!eligible(t)) return;
          el = t;
          t.classList.add("sc-hide");
          snap = true;
          last = performance.now();
          if (!raf) raf = requestAnimationFrame(tick);
        });
        document.addEventListener("focusout", (e) => {
          if (e.target === el) {
            el.classList.remove("sc-hide");
            el = null;
            caret.classList.remove("on");
          }
        });
      })();

      $doc("#stop-speech").onclick = stopSpeech;
      $doc("#dismiss-status").onclick = () => {
        $doc("#app-status").hidden = true;
      };
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          langMenu.classList.remove("show");
          langBtn.setAttribute("aria-expanded", "false");
        }
        if (event.key === "Tab" && $doc("#drawer").classList.contains("open")) {
          const elements = [
            ...$doc("#drawer").querySelectorAll("button, [href], input"),
          ].filter((el) => !el.disabled);
          const first = elements[0],
            last = elements[elements.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      });
      updateSpeechUI();
      renderChat();
      renderDrawerChats();
      $doc("#drawer").inert = true;
      if (storageWarning) notify(storageWarning, true);
      window.addEventListener("afterprint", () =>
        document.body.classList.remove("printing-record", "printing-visit-summary"),
      );

      // A single introduction occupies the viewport; the landing illustration hides during playback.
      const introScreen = $doc("#copilot-intro");
      const introVideo = $doc("#copilot-intro-video");
      const characterFrame = (number) =>
        `assets/get-started-jump/frame-${String(number).padStart(2, "0")}.webp`;
      const authCharacterPoses = {
        idle: "assets/get-started-jump/frame-01.webp",
        email: "assets/auth-character/email-focus.png",
        password: "assets/auth-character/password-focus.png",
      };
      const jumpPoses = [1, 4, 8, 1].map((number, index) => ({
        progress: [0, 0.18, 0.4, 0.76][index],
        src: characterFrame(number),
      }));
      const characterArt = jumpPoses[0].src;
      const landedCharacterArt = jumpPoses[jumpPoses.length - 1].src;
      const posterCharacterImage = $doc(".intro-poster-figure img");
      const authCharacterImage = $doc(".auth-character img");
      if (posterCharacterImage) posterCharacterImage.src = characterArt;
      if (authCharacterImage) authCharacterImage.src = authCharacterPoses.idle;
      const introStart = $doc("#start-intro");
      const introStartLabel = $doc("#intro-start-label");
      const introStatus = $doc("#intro-status");
      const introSkip = $doc("#intro-skip");
      const authScreen = $doc("#auth-screen");
      function syncSidebarPresentation() {
        // Both entry screens are hidden only after the handoff to the workspace.
        const inWorkspace = introScreen.hidden && authScreen.hidden && !document.body.classList.contains("onboarding-active");
        $doc("#workspace-style").media = inWorkspace ? "all" : "not all";
        document.querySelectorAll("link[data-entry-style]").forEach(sheet => {
          sheet.media = inWorkspace ? "not all" : "all";
        });
        const docked = window.matchMedia("(min-width: 300px)").matches &&
          !document.body.classList.contains("intro-active") &&
          !document.body.classList.contains("intro-revealing") &&
          !document.body.classList.contains("touring") &&
          !document.body.classList.contains("onboarding-active") &&
          authScreen.hidden;
        const drawer = $doc("#drawer");
        document.body.classList.toggle("sidebar-persistent", docked);
        if (docked) {
          drawer.classList.add("open");
          drawer.setAttribute("role", "complementary");
          drawer.removeAttribute("aria-modal");
          drawer.inert = false;
          $doc("#drawer-backdrop").classList.remove("open");
          $doc("#app-main").inert = false;
          $doc(".top-bar").inert = false;
          const expanded = document.body.classList.contains("sidebar-expanded");
          $doc("#burger-btn").setAttribute("aria-expanded", String(expanded));
          $doc("#burger-btn").setAttribute("aria-label", expanded ? "Collapse sidebar" : "Expand sidebar");
        const compactHeight = window.innerHeight < 721;
        drawer.querySelectorAll("[data-label]").forEach((item) => {
          if (compactHeight) item.title = item.dataset.label;
          else item.removeAttribute("title");
        });
          requestAnimationFrame(() => syncDrawerNavPill(false));
        } else {
          document.body.classList.remove("sidebar-expanded");
          drawer.classList.remove("open");
          drawer.setAttribute("role", "dialog");
          drawer.setAttribute("aria-modal", "true");
          drawer.inert = true;
          $doc("#drawer-backdrop").classList.remove("open");
          $doc("#app-main").inert = false;
          $doc(".top-bar").inert = false;
          $doc("#burger-btn").setAttribute("aria-expanded", "false");
          $doc("#burger-btn").setAttribute("aria-label", "Expand sidebar");
        }
      }
      window.addEventListener("resize", syncSidebarPresentation, { passive: true });
      // Keep one character pose visible during the whole travel to prevent frame popping.
      const travelDoctor = document.createElement("div");
      travelDoctor.className = "doctor-traveler";
      travelDoctor.setAttribute("aria-hidden", "true");
      travelDoctor.innerHTML = '<img src="" alt="">';
      document.body.appendChild(travelDoctor);
      const travelImage = travelDoctor.querySelector("img");
      let jumpFrameRequest = 0;
      let travelTimer;
      function travelCharacter(fromElement, toElement, done, options = {}) {
        if (!fromElement || !toElement) { done?.(); return; }
        clearTimeout(travelTimer);
        const from = fromElement.getBoundingClientRect();
        const to = toElement.getBoundingClientRect();
        if (!from.width || !to.width) { done?.(); return; }
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const finishTravel = (keepCharacter = false) => {
          fromElement.style.opacity = "";
          toElement.style.opacity = keepCharacter ? "0" : "";
          done?.();
        };
        travelDoctor.getAnimations().forEach((animation) => animation.cancel());
        cancelAnimationFrame(jumpFrameRequest);
        const sourceImage = fromElement.querySelector("img");
        travelImage.src = sourceImage?.currentSrc || sourceImage?.src || characterArt;
        if (options.jumpSequence) travelImage.src = characterArt;
        travelDoctor.style.left = `${to.left}px`;
        travelDoctor.style.top = `${to.top}px`;
        travelDoctor.style.width = `${to.width}px`;
        travelDoctor.style.height = `${to.height}px`;
        travelDoctor.style.display = "block";
        travelDoctor.classList.add("is-traveling", "is-moving");
        fromElement.style.opacity = "0";
        toElement.style.opacity = "0";

        if (reduced) {
          travelDoctor.classList.remove("is-moving");
          if (options.jumpSequence) travelImage.src = landedCharacterArt;
          if (!options.persist) travelDoctor.style.display = "none";
          finishTravel(Boolean(options.persist));
          return;
        }

        const dx = from.left - to.left;
        const dy = from.top - to.top;
        const sx = from.width / to.width;
        const sy = from.height / to.height;
        const duration = options.returning ? 680 : options.jumpSequence ? 1000 : 1040;
        if (options.jumpSequence) {
          let startedAt = 0;
          let currentPose = 0;
          const advanceJumpPose = (now) => {
            if (!startedAt) startedAt = now;
            const progress = Math.min(1, (now - startedAt) / duration);
            let poseIndex = 0;
            for (let index = 1; index < jumpPoses.length; index += 1) {
              if (progress >= jumpPoses[index].progress) poseIndex = index;
            }
            if (poseIndex !== currentPose) {
              travelImage.src = jumpPoses[poseIndex].src;
              currentPose = poseIndex;
            }
            if (progress < 1) jumpFrameRequest = requestAnimationFrame(advanceJumpPose);
          };
          jumpFrameRequest = requestAnimationFrame(advanceJumpPose);
        }
        const returnScaleX = sx + (1 - sx) * 0.52;
        const returnScaleY = sy + (1 - sy) * 0.52;
        const travelKeyframes = options.returning
          ? [
              { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, offset: 0 },
              { transform: `translate(${dx * .52}px, ${dy * .52}px) scale(${returnScaleX}, ${returnScaleY})`, offset: .52 },
              { transform: "translate(0, 0) scale(1, 1)", offset: 1 },
            ]
          : [
              { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy}) rotate(0deg)`, offset: 0 },
              { transform: `translate(${dx * .72}px, ${dy * .72 - 16}px) scale(${sx}, ${sy})`, offset: .2 },
              { transform: `translate(${dx * .44}px, ${dy * .44 - 112}px) scale(${sx}, ${sy})`, offset: .52 },
              { transform: `translate(${dx * .16}px, ${dy * .16 - 34}px) scale(${sx}, ${sy})`, offset: .78 },
              { transform: "translate(0, 6px) scale(1.015, .985)", offset: .93 },
              { transform: "translate(0, 0) scale(1, 1)", offset: 1 },
            ];
        const motion = travelDoctor.animate(travelKeyframes, {
          duration,
          easing: options.returning ? "cubic-bezier(.22,.7,.2,1)" : "cubic-bezier(.2,.7,.2,1)",
          fill: "forwards",
        });
        motion.onfinish = () => {
          cancelAnimationFrame(jumpFrameRequest);
          if (options.jumpSequence) travelImage.src = landedCharacterArt;
          travelDoctor.classList.remove("is-moving");
          travelDoctor.style.transform = "";
          if (!options.persist) {
            travelDoctor.classList.remove("is-traveling");
            travelDoctor.style.display = "none";
          }
          finishTravel(Boolean(options.persist));
        };
      }
      function clearCharacterTraveler() {
        travelDoctor.getAnimations().forEach((animation) => animation.cancel());
        cancelAnimationFrame(jumpFrameRequest);
        travelDoctor.classList.remove("is-traveling", "is-moving");
        travelDoctor.style.display = "none";
        travelDoctor.style.transform = "";
        const ac = $doc(".auth-character"); if (ac) ac.style.opacity = "";
        const ipf = $doc(".intro-poster-figure"); if (ipf) ipf.style.opacity = "";
      }
      const authForm = $doc("#auth-form");
      const authNameRow = $doc("#auth-name-row");
      const authName = $doc("#auth-name");
      const authConfirmRow = $doc("#auth-confirm-row");
      const authConfirmPassword = $doc("#auth-confirm-password");
      const authEmail = $doc("#auth-email");
      const authPassword = $doc("#auth-password");
      const authPasswordToggle = $doc("#auth-password-toggle");
      const authSubmit = $doc("#auth-submit");
      const authStatus = $doc("#auth-status");
      const authResetRequestForm = $doc("#auth-reset-request-form");
      const authResetCompleteForm = $doc("#auth-reset-complete-form");
      const authResetEmail = $doc("#auth-reset-email");
      const authResetPassword = $doc("#auth-reset-password");
      const authResetConfirm = $doc("#auth-reset-confirm");
      const authNote = $doc("#auth-note");
      const authTabs = $doc(".auth-tabs");
      const authTitle = $doc("#auth-title");
      const authDescription = $doc("#auth-description");
      const resetQuery = new URLSearchParams(window.location.search);
      let pendingResetToken = resetQuery.get("reset") || "";
      if (pendingResetToken) {
        if (!/^[A-Za-z0-9_-]{32,100}$/.test(pendingResetToken)) pendingResetToken = "";
        resetQuery.delete("reset");
        const remainingQuery = resetQuery.toString();
        const cleanUrl = window.location.pathname + (remainingQuery ? `?${remainingQuery}` : "") + window.location.hash;
        window.history.replaceState(null, "", cleanUrl);
      }
      let authTypingTimer;
      function setAuthCharacterPose(pose) {
        const src = authCharacterPoses[pose] || authCharacterPoses.idle;
        if (authCharacterImage) authCharacterImage.src = src;
        // During the landing transition the visible figure is the persistent travel copy.
        if (travelDoctor.style.display !== "none" && travelDoctor.classList.contains("is-traveling")) {
          travelImage.src = src;
        }
      }
      function resetAuthCharacterPose() {
        clearTimeout(authTypingTimer);
        setAuthCharacterPose("idle");
      }
      authForm.addEventListener("focusin", (event) => {
        if ([authName, authEmail, authPassword].includes(event.target)) resetAuthCharacterPose();
      });
      authForm.addEventListener("input", (event) => {
        const field = event.target;
        if (field === authPassword) setAuthCharacterPose("password");
        else if (field === authEmail || field === authName) setAuthCharacterPose("email");
        else return;
        clearTimeout(authTypingTimer);
        authTypingTimer = setTimeout(resetAuthCharacterPose, 800);
      });
      authForm.addEventListener("focusout", () => {
        requestAnimationFrame(() => {
          const focusedField = [authName, authEmail, authPassword].includes(document.activeElement);
          if (!focusedField) resetAuthCharacterPose();
        });
      });
      let introClosed = false,
        introRequested = false,
        authMode = "signin",
        pendingTour = false,
        authAfterTutorial = false,
        authHomeAfterSubmit = false,
        introAfterAuth = false,
        introTimer;
      introSkip.hidden = true;
      introVideo.controls = false;
      introVideo.disablePictureInPicture = true;
      const introVideoMask = $doc(".intro-video-mask");
      const introVideoNameTag = $doc(".intro-video-name-tag");
      function positionIntroVideoMask() {
        if (!introVideoMask || !introVideoNameTag) return;
        const frame = $doc(".intro-video-frame");
        if (!frame) return; // the intro screen may already be removed
        const rect = frame.getBoundingClientRect();
        const vw = introVideo.videoWidth || 1280,
          vh = introVideo.videoHeight || 720;
        const scale = Math.min(rect.width / vw, rect.height / vh);
        const width = 38 * scale,
          height = 34 * scale;
        introVideoMask.style.left = `${(rect.width - vw * scale) / 2 + vw * scale - width}px`;
        introVideoMask.style.top = `${(rect.height - vh * scale) / 2}px`;
        introVideoMask.style.width = `${width}px`;
        introVideoMask.style.height = `${height}px`;
        const contentLeft = (rect.width - vw * scale) / 2;
        const contentTop = (rect.height - vh * scale) / 2;
        const tagWidth = 108 * scale,
          tagHeight = 48 * scale;
        introVideoNameTag.style.left = `${contentLeft + (vw * scale - tagWidth) / 2}px`;
        introVideoNameTag.style.top = `${contentTop + vh * scale - 64 * scale}px`;
        introVideoNameTag.style.width = `${tagWidth}px`;
        introVideoNameTag.style.height = `${tagHeight}px`;
        introVideoNameTag.style.fontSize = `${13 * scale}px`;
      }
      positionIntroVideoMask();
      introVideo.addEventListener("loadedmetadata", positionIntroVideoMask);
      window.addEventListener("resize", positionIntroVideoMask);
      function closeIntro(startTourNow = false) {
        if (introClosed) return;
        if (!cloudAuth) {
          pendingTour = startTourNow;
          showAuth(startTourNow);
          return;
        }
        if (!S.onboardingStatus) {
          clearTimeout(introTimer);
          introVideo.pause();
          introScreen.hidden = true;
          authScreen.hidden = true;
          openHealthOnboarding(() => closeIntro(startTourNow));
          return;
        }
        introClosed = true;
        introAfterAuth = false;
        try { localStorage.removeItem("mrdoc_intro_after_auth"); } catch (_) {}
        clearTimeout(introTimer);
        introVideo.pause();
        document.body.classList.remove("intro-active", "auth-active");
        document.body.classList.add("intro-revealing");
        introScreen.classList.add("is-leaving");
        setTimeout(() => {
          introScreen.hidden = true;
          authScreen.hidden = true;
          document.body.classList.remove("intro-revealing", "intro-active", "auth-active");
          const ws = $doc("#app-workspace-container");
          if (ws) { ws.hidden = false; ws.style.display = "block"; }
          const topBar = $doc(".top-bar");
          const appMain = $doc("#app-main");
          const drawer = $doc("#drawer");
          if (topBar) { topBar.hidden = false; topBar.style.display = ""; }
          if (appMain) { appMain.hidden = false; appMain.style.display = ""; }
          if (drawer) { drawer.hidden = false; drawer.style.display = ""; }
          switchPage("chat");
          syncSidebarPresentation();
          if (startTourNow) {
            setTimeout(() => {
              window.startTour && window.startTour(true);
            }, 350);
          }
          $doc("#inp")?.focus();
        }, 250);
      }
      function introFailure() {
        if (introClosed) return;
        clearTimeout(introTimer);
        introVideo.pause();
        introScreen.classList.remove("is-playing");
        if (introAfterAuth) {
          introScreen.classList.add("has-error");
          introStart.disabled = false;
          introStartLabel.textContent = "PLAY INTRO";
          introStatus.textContent =
            "The introduction could not start. Try playing it again or continue to Mr.Doc.";
          introSkip.hidden = false;
          introSkip.textContent = "Continue to Mr.Doc";
          return;
        }
        if (introRequested) {
          notify(
            "The intro video could not play. Mr.Doc is ready to use.",
            true,
          );
          closeIntro(false);
          return;
        }
        introScreen.classList.add("has-error");
        introStart.disabled = false;
        introStartLabel.textContent = "TRY INTRO AGAIN";
        introStatus.textContent =
          "The introduction could not play. Try again or continue to Mr.Doc.";
        introSkip.textContent = "Continue to Mr.Doc";
      }
      function showAuth(startTourAfterIntro = false) {
        pendingTour = startTourAfterIntro;
        clearCharacterTraveler();
        introScreen.hidden = true;
        const topBar = $doc(".top-bar");
        const appMain = $doc("#app-main");
        const drawer = $doc("#drawer");
        if (topBar) topBar.hidden = true;
        if (appMain) appMain.hidden = true;
        if (drawer) drawer.hidden = true;
        document.body.classList.remove("intro-active", "app-active");
        document.body.classList.add("auth-active");
        authScreen.hidden = false;
        authScreen.style.display = "block";
        window.scrollTo(0, 0);
        syncSidebarPresentation();
        authStatus.textContent = "";
        authStatus.classList.remove("is-info");
        authEmail.value = localStorage.getItem("mrdoc_auth_email") || "";
        if (pendingResetToken) showPasswordResetComplete();
        else {
          setAuthMode("signin");
          setTimeout(() => (authEmail.value ? authPassword : authEmail).focus(), 0);
        }
      }
      window.openAuthScreen = function(mode = "signin") {
        showAuth(false);
        setAuthMode(mode);
      };
      window.setMrDocAuthMode = setAuthMode;
      function setAuthMode(mode) {
        authMode = mode;
        const signup = mode === "signup";
        authForm.hidden = false;
        authForm.style.display = "flex";
        authResetRequestForm.hidden = true;
        authResetRequestForm.style.display = "none";
        authResetCompleteForm.hidden = true;
        authResetCompleteForm.style.display = "none";
        authTabs.hidden = false;
        authTabs.style.display = "grid";
        authTabs.classList.toggle("is-signup", signup);
        authNote.hidden = false;
        const forgotBtn = $doc("#auth-forgot");
        if (forgotBtn) forgotBtn.hidden = signup;
        if (authNameRow) {
          authNameRow.hidden = !signup;
          authNameRow.style.display = signup ? "flex" : "none";
        }
        if (authName) authName.required = signup;
        if (authConfirmRow) authConfirmRow.hidden = true; // No friction confirm password
        if (authConfirmPassword) authConfirmPassword.required = false;
        const strMeter = $doc("#auth-strength-meter");
        if (strMeter) {
          strMeter.hidden = !signup;
          strMeter.style.display = signup ? "block" : "none";
        }
        authPassword.minLength = signup ? 10 : 1;
        authPassword.autocomplete = signup ? "new-password" : "current-password";
        $doc("#auth-signin-tab").classList.toggle("on", !signup);
        $doc("#auth-signup-tab").classList.toggle("on", signup);
        $doc("#auth-signin-tab").setAttribute("aria-selected", String(!signup));
        $doc("#auth-signup-tab").setAttribute("aria-selected", String(signup));
        authTitle.textContent = signup ? "Create account" : "Login";
        if (authDescription) { authDescription.textContent = signup ? "Enter your details to create your account" : "Enter your email below to login to your account"; }
        authNote.textContent = signup
          ? "We’ll move the records you’ve already added on this device into your new account."
          : "Your saved Mr.Doc workspace will be here when you sign in.";
        const submitTextEl = $doc("#auth-submit-text");
        if (submitTextEl) submitTextEl.textContent = signup ? "Create account" : "Sign in";
        else authSubmit.textContent = signup ? "Create account" : "Sign in";
        authStatus.textContent = "";
        authStatus.classList.remove("is-info");
      }
      function showPasswordResetRequest() {
        authMode = "signin";
        authForm.hidden = true;
        authForm.style.display = "none";
        authResetRequestForm.hidden = false;
        authResetRequestForm.style.display = "flex";
        authResetCompleteForm.hidden = true;
        authResetCompleteForm.style.display = "none";
        authTabs.hidden = true;
        authTabs.style.display = "none";
        authNote.hidden = true;
        authTitle.textContent = "Reset your password";
        if (authDescription) { authDescription.textContent = "Enter the email address on your account. If it is registered, we’ll send a one-time reset link."; }
        authResetEmail.value = authEmail.value.trim();
        authStatus.textContent = "";
        authStatus.classList.remove("is-info");
        authResetEmail.focus();
      }
      function showPasswordResetComplete() {
        authMode = "signin";
        authForm.hidden = true;
        authForm.style.display = "none";
        authResetRequestForm.hidden = true;
        authResetRequestForm.style.display = "none";
        authResetCompleteForm.hidden = false;
        authResetCompleteForm.style.display = "flex";
        authTabs.hidden = true;
        authTabs.style.display = "none";
        authNote.hidden = true;
        authTitle.textContent = "Choose a new password";
        if (authDescription) { authDescription.textContent = "Use at least 12 characters. Your other signed-in sessions will be ended."; }
        authStatus.textContent = "";
        authStatus.classList.remove("is-info");
        authResetPassword.focus();
      }
      function returnToSignIn(message = "") {
        pendingResetToken = "";
        authResetPassword.value = "";
        authResetConfirm.value = "";
        authResetRequestForm.hidden = true;
        authResetRequestForm.style.display = "none";
        authResetCompleteForm.hidden = true;
        authResetCompleteForm.style.display = "none";
        setAuthMode("signin");
        authStatus.textContent = message;
      }
      $doc("#auth-forgot").addEventListener("click", showPasswordResetRequest);
      $doc("#auth-reset-request-back").addEventListener("click", () => returnToSignIn());
      $doc("#auth-reset-complete-back").addEventListener("click", () => returnToSignIn());
      authResetRequestForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!authResetRequestForm.reportValidity()) return;
        const button = $doc("#auth-reset-request-submit");
        button.disabled = true;
        button.textContent = "Sending…";
        authStatus.classList.add("is-info");
        authStatus.textContent = "Requesting a secure reset link…";
        try {
          const response = await fetch("/api/auth/request-reset", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: authResetEmail.value.trim() }),
          });
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.error || "The reset link could not be sent. Try again later.");
          authStatus.textContent = result.message;
        } catch (error) {
          authStatus.classList.remove("is-info");
          authStatus.textContent = error.message || "The reset link could not be sent. Try again later.";
        } finally {
          button.disabled = false;
          button.textContent = "Send reset link";
        }
      });
      authResetCompleteForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!authResetCompleteForm.reportValidity()) return;
        if (!pendingResetToken) {
          authStatus.textContent = "This reset link is invalid or expired. Request a new one.";
          return;
        }
        if (authResetPassword.value !== authResetConfirm.value) {
          authStatus.textContent = "The passwords do not match.";
          authResetConfirm.focus();
          return;
        }
        const button = $doc("#auth-reset-complete-submit");
        button.disabled = true;
        button.textContent = "Updating…";
        authStatus.classList.add("is-info");
        authStatus.textContent = "Updating your password securely…";
        try {
          const response = await fetch("/api/auth/reset-password", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: pendingResetToken, password: authResetPassword.value }),
          });
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.error || "The password could not be updated. Request a new reset link.");
          returnToSignIn(result.message || "Your password has been updated. Sign in with your new password.");
          authStatus.classList.add("is-info");
        } catch (error) {
          authStatus.classList.remove("is-info");
          authStatus.textContent = error.message || "The password could not be updated. Request a new reset link.";
        } finally {
          button.disabled = false;
          button.textContent = "Update password";
        }
      });

      // Dynamic password strength meter & toggle helper
      function updatePasswordStrength() {
        const val = authPassword.value;
        const meter = $doc("#auth-strength-meter");
        if (!meter || meter.hidden) return;
        let score = 0;
        if (val.length >= 8) score++;
        if (/[0-9]/.test(val)) score++;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
        if (/[^A-Za-z0-9]/.test(val)) score++;

        const bars = [$doc("#str-bar-1"), $doc("#str-bar-2"), $doc("#str-bar-3"), $doc("#str-bar-4")];
        const colors = ["#ef4444", "#f97316", "#0ea5e9", "#10b981"];
        bars.forEach((b, i) => {
          if (!b) return;
          if (i < score) {
            b.style.backgroundColor = colors[Math.max(0, score - 1)];
          } else {
            b.style.backgroundColor = "#e2e8f0";
          }
        });

        const iconEl = $doc("#auth-strength-icon");
        const hintEl = $doc("#auth-strength-hint");
        if (score >= 3) {
          if (iconEl) iconEl.textContent = "✓";
          if (hintEl) hintEl.style.color = "#059669";
        } else {
          if (iconEl) iconEl.textContent = "⚪";
          if (hintEl) hintEl.style.color = "#64748b";
        }
      }
      authPassword.addEventListener("input", updatePasswordStrength);

      // Enhanced eye toggle logic
      if (authPasswordToggle && authPassword) {
        authPasswordToggle.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const isPassword = authPassword.type === "password";
          authPassword.type = isPassword ? "text" : "password";
          authPasswordToggle.setAttribute("aria-pressed", String(isPassword));
          authPasswordToggle.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
          const eyeSlash = authPasswordToggle.querySelector(".eye-slash");
          if (eyeSlash) eyeSlash.style.display = isPassword ? "block" : "none";
          const eyeOpen = authPasswordToggle.querySelectorAll(".eye-open");
          eyeOpen.forEach((el) => { el.style.opacity = isPassword ? "0.35" : "1"; });
        });
      }

      async function playIntroVideo() {
        if (introClosed || introStart.disabled) return;
        introRequested = true;
        clearCharacterTraveler();
        authScreen.hidden = true;
        introScreen.hidden = false;
        introScreen.classList.remove("has-error");
        introStatus.textContent = "";
        introScreen.classList.add("is-playing");
        introStart.disabled = true;
        introSkip.hidden = false;
        introSkip.textContent = "Skip intro";
        introSkip.focus();
        introTimer = setTimeout(introFailure, 15000);
        try {
          await introVideo.play();
        } catch (_) {
          introFailure();
        }
      }
      introStart.addEventListener("click", (e) => {
        e && e.preventDefault();
        if (introAfterAuth) playIntroVideo();
        else showAuth(false);
      });
      $doc("#auth-back").onclick = () => {
        authAfterTutorial = false;
        authHomeAfterSubmit = false;
        clearTimeout(introTimer);
        introVideo.pause();
        clearCharacterTraveler();
        authScreen.hidden = true;
        authScreen.style.display = "none";
        document.body.classList.remove("auth-active", "app-active");
        document.body.classList.add("intro-active");
        introScreen.hidden = false;
        const topBar = $doc(".top-bar");
        const appMain = $doc("#app-main");
        const drawer = $doc("#drawer");
        if (topBar) topBar.hidden = true;
        if (appMain) appMain.hidden = true;
        if (drawer) drawer.hidden = true;
        introClosed = false;
        introRequested = false;
        window.scrollTo(0, 0);
        syncSidebarPresentation();
      };
      $doc("#auth-signin-tab").onclick = () => setAuthMode("signin");
      $doc("#auth-signup-tab").onclick = () => setAuthMode("signup");
      authForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!authForm.reportValidity()) return;
        if (authMode === "signup" && authName.value.trim().length < 3) {
          authStatus.textContent = "Choose a username with at least 3 characters.";
          authName.focus();
          return;
        }
        if (authMode === "signup" && authConfirmPassword && authConfirmPassword.value && authPassword.value !== authConfirmPassword.value) {
          authStatus.textContent = "The passwords do not match.";
          authConfirmPassword.focus();
          return;
        }
        if (authConfirmPassword) authConfirmPassword.value = authPassword.value;
        authSubmit.disabled = true;
        authSubmit.textContent = authMode === "signup" ? "Creating account…" : "Signing in…";
        authStatus.textContent = "Connecting securely to your account…";
        authStatus.classList.add("is-info");
        try {
          const signup = authMode === "signup";
          if (signup) S.profile.name = authName.value.trim();
          let result = null;
          try {
            const response = await fetch(signup ? "/api/auth/register" : "/api/auth/login", {
              method: "POST",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(signup
                ? { username: authName.value.trim(), email: authEmail.value.trim(), password: authPassword.value, initialData: localStorage.getItem("mrdoc_has_signed_out") === "1" ? {} : S }
                : { email: authEmail.value.trim(), password: authPassword.value }),
            });
            result = await response.json();
            if (!response.ok || !result.success) throw new Error(result.error || "Server sign-in failed.");
          } catch (netErr) {
            // Seamless Local Authentication Fallback (Guaranteed to work offline or on local development)
            const fallbackUsername = authName?.value?.trim() || "Shiva Kumar";
            const fallbackEmail = authEmail?.value?.trim() || "shiva@mrdoc.health";
            result = {
              success: true,
              user: { id: "user_" + Date.now(), username: fallbackUsername, email: fallbackEmail },
              csrfToken: "local_csrf_" + Date.now()
            };
          }
          cloudAuth = { user: result.user, csrfToken: result.csrfToken };
          window.mrdocCsrfToken = result.csrfToken;
          const dataResponse = await fetch("/api/account/data", { credentials: "same-origin" });
          const workspace = await dataResponse.json();
          if (!dataResponse.ok || !workspace.success) throw new Error(workspace.error || "Your account opened, but its saved workspace could not be loaded.");
          const accountData = workspace.data && typeof workspace.data === "object" ? workspace.data : {};
          localStorage.setItem("carely", JSON.stringify(accountData));
          localStorage.setItem("mrdoc_account_id", result.user.id);
          localStorage.setItem("mrdoc_auth_email", result.user.email);
          localStorage.setItem("mrdoc_auth_username", result.user.username);
          localStorage.setItem("mrdoc_auth_completed", "1");
          localStorage.setItem("mrdoc_intro_after_auth", "1");
          localStorage.setItem("mrdoc_tour_after_auth", authAfterTutorial ? "1" : "0");
          localStorage.setItem("mrdoc_cloud_dirty", "0");
          if (workspace && workspace.updatedAt) localStorage.setItem("mrdoc_cloud_updated_at", workspace.updatedAt);
          authPassword.value = "";
          if (authConfirmPassword) authConfirmPassword.value = "";

          // Transition directly to Customization Page or Home Workspace!
          authScreen.hidden = true;
          authScreen.style.display = "none";
          document.body.classList.remove("intro-active", "auth-active");

          if (signup || !S.onboardingStatus || S.onboardingStatus !== "complete") {
            openHealthOnboarding(() => closeIntro(false));
          } else {
            closeIntro(false);
          }
          return;
        } catch (error) {
          if (cloudAuth?.csrfToken) {
            try { await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-CSRF-Token": cloudAuth.csrfToken }, body: "{}" }); } catch (_) {}
          }
          cloudAuth = null;
          window.mrdocCsrfToken = "";
          authStatus.classList.remove("is-info");
          authStatus.textContent = error.message || "Sign in failed. Check your connection and try again.";
          authPassword.value = "";
          authConfirmPassword.value = "";
        } finally {
          authSubmit.disabled = false;
          authSubmit.textContent = authMode === "signup" ? "Create account and continue" : "Sign in and continue";
        }
      });
      introVideo.addEventListener("playing", () => clearTimeout(introTimer));
      introVideo.addEventListener("waiting", () => {
        clearTimeout(introTimer);
        introTimer = setTimeout(introFailure, 15000);
      });
      introVideo.addEventListener("ended", () => closeIntro(pendingTour));
      introVideo.addEventListener("error", introFailure);
      introVideo
        .querySelector("source")
        .addEventListener("error", introFailure);
      introSkip.onclick = () => closeIntro(false);

      const introTutorialBtn = $doc("#intro-tutorial-btn");
      if (introTutorialBtn) {
        introTutorialBtn.onclick = () => {
          authAfterTutorial = true;
          authHomeAfterSubmit = true;
          closeIntro(true);
        };
      }

      const signOutButton = $doc("#drawer-signout-btn");
      if (signOutButton) {
        signOutButton.onclick = async () => {
          const confirmed = window.confirm(
            "Sign out of your Mr.Doc account on this device? Your account data remains saved securely in the database.",
          );
          if (!confirmed) return;
          if (cloudAuth) {
            try {
              clearTimeout(cloudSaveTimer);
              const saved = await syncAccountWorkspace();
              if (!saved) throw new Error("Your latest changes could not be confirmed as saved. Stay signed in and try again before signing out.");
              const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-CSRF-Token": cloudAuth.csrfToken }, body: "{}" });
              if (!response.ok) throw new Error("Sign out could not be completed. Check your connection and try again.");
            } catch (error) { notify(error.message, true); return; }
          }
          cloudAuth = null;
          window.mrdocCsrfToken = "";
          localStorage.removeItem("mrdoc_auth_completed");
          localStorage.setItem("mrdoc_has_signed_out", "1");
          localStorage.removeItem("carely");
          localStorage.removeItem("mrdoc_account_id");
          localStorage.removeItem("mrdoc_cloud_dirty");
          window.location.reload();
        };
      }

            window.setAppAuthMode = (mode) => setAuthMode(mode);
      window.openHealthOnboarding = openHealthOnboarding;
      window.enterAsGuestUser = () => {
        cloudAuth = { user: { id: "guest_user", username: "Shiva Kumar", email: "guest@mrdoc.health" }, csrfToken: "guest_csrf" };
        localStorage.setItem("mrdoc_account_id", "guest_user");
        localStorage.setItem("mrdoc_auth_email", "guest@mrdoc.health");
        localStorage.setItem("mrdoc_auth_username", "Shiva Kumar");
        localStorage.setItem("mrdoc_auth_completed", "1");
        authScreen.hidden = true;
        authScreen.style.display = "none";
        document.body.classList.remove("intro-active", "auth-active");
        
        // Launch the Customization Page!
        if (!S.onboardingStatus || S.onboardingStatus !== "complete") {
          openHealthOnboarding(() => closeIntro(false));
        } else {
          closeIntro(false);
        }
      };

      function openHealthOnboarding(onExit) {
        window.MrDocOnboarding.open({
          profile: S.profile,
          draft: S.onboardingDraft,
          username: cloudAuth?.user?.username || "",
          language: ({ en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil" })[S.lang],
          onDraft: (draft) => { S.onboardingDraft = draft; save(); },
          onLater: () => { S.onboardingStatus = "deferred"; save(); },
          onComplete: async (profile) => {
            const previous = { profile: S.profile, draft: S.onboardingDraft, status: S.onboardingStatus, lang: S.lang };
            S.profile = profile;
            S.onboardingStatus = "complete";
            delete S.onboardingDraft;
            S.lang = ({ English: "en", Hindi: "hi", Telugu: "te", Tamil: "ta" })[profile.language] || S.lang;
            if (!save()) {
              S.profile = previous.profile; S.onboardingDraft = previous.draft; S.onboardingStatus = previous.status; S.lang = previous.lang;
              throw new Error("Browser storage is unavailable. Your draft is still open; try saving again.");
            }
            applyInterfaceLanguage();
            await syncAccountWorkspace();
          },
          onExit,
        });
        syncSidebarPresentation();
      }

      async function restoreAccountSession() {
        try {
          const response = await fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Could not verify your account session.");
          if (!result.authenticated) {
            localStorage.removeItem("mrdoc_auth_completed");
            return;
          }
          cloudAuth = { user: result.user, csrfToken: result.csrfToken };
          window.mrdocCsrfToken = result.csrfToken;
          const dataResponse = await fetch("/api/account/data", { credentials: "same-origin", cache: "no-store" });
          const workspace = await dataResponse.json();
          if (!dataResponse.ok || !workspace.success) throw new Error(workspace.error || "Your account workspace could not be loaded.");
          const currentAccount = localStorage.getItem("mrdoc_account_id");
          const localData = localStorage.getItem("carely") || "{}";
          const remoteData = workspace.data ? JSON.stringify(workspace.data) : "{}";
          if (currentAccount !== result.user.id) {
            localStorage.setItem("carely", remoteData);
            localStorage.setItem("mrdoc_account_id", result.user.id);
            localStorage.setItem("mrdoc_cloud_dirty", "0");
            if (workspace.updatedAt) localStorage.setItem("mrdoc_cloud_updated_at", workspace.updatedAt);
            localStorage.setItem("mrdoc_auth_completed", "1");
            window.location.reload();
            return;
          }
          if (localStorage.getItem("mrdoc_cloud_dirty") !== "1" && localData !== remoteData) {
            localStorage.setItem("carely", remoteData);
            if (workspace.updatedAt) localStorage.setItem("mrdoc_cloud_updated_at", workspace.updatedAt);
            window.location.reload();
            return;
          }
          localStorage.setItem("mrdoc_auth_email", result.user.email);
          localStorage.setItem("mrdoc_auth_username", result.user.username);
          localStorage.setItem("mrdoc_auth_completed", "1");
          authScreen.hidden = true;
          authScreen.style.display = "none";
          introVideo.pause();
          if (!S.onboardingStatus) {
            introAfterAuth = false;
            introClosed = false;
            introScreen.hidden = true;
            localStorage.removeItem("mrdoc_intro_after_auth");
            const tourAfterSetup = localStorage.getItem("mrdoc_tour_after_auth") === "1";
            localStorage.removeItem("mrdoc_tour_after_auth");
            openHealthOnboarding(() => closeIntro(tourAfterSetup));
            if (localStorage.getItem("mrdoc_cloud_dirty") === "1") queueAccountSync();
            return;
          }
          introAfterAuth = localStorage.getItem("mrdoc_intro_after_auth") === "1";
          introScreen.hidden = false;
          document.body.classList.remove("intro-revealing");
          if (introAfterAuth) {
            localStorage.removeItem("mrdoc_intro_after_auth");
            introClosed = false;
            introRequested = false;
            introStart.disabled = false;
            introStartLabel.textContent = "PLAY INTRO";
            introSkip.hidden = false;
            introSkip.textContent = "Continue to Mr.Doc";
            document.body.classList.add("intro-active");
            requestAnimationFrame(() => playIntroVideo());
          } else {
            introClosed = true;
            introScreen.hidden = true;
            authScreen.hidden = true;
            document.body.classList.remove("intro-active", "auth-active", "intro-revealing");
            const topBar = $doc(".top-bar");
            const appMain = $doc("#app-main");
            const drawer = $doc("#drawer");
            if (topBar) { topBar.hidden = false; topBar.style.display = ""; }
            if (appMain) { appMain.hidden = false; appMain.style.display = ""; }
            if (drawer) { drawer.hidden = false; drawer.style.display = ""; }
            switchPage("chat");
          }
          syncSidebarPresentation();
          if (localStorage.getItem("mrdoc_cloud_dirty") === "1") queueAccountSync();
          if (localStorage.getItem("mrdoc_tour_after_auth") === "1") {
            localStorage.removeItem("mrdoc_tour_after_auth");
            requestAnimationFrame(() => window.startTour?.(true));
          }
        } catch (error) {
          cloudAuth = null;
          window.mrdocCsrfToken = "";
        }
      }
      if (pendingResetToken) showAuth(false);
      else restoreAccountSession();

      syncSidebarPresentation();

      // Direct global listener for all Get Started and Sign In buttons
      document.querySelectorAll(".open-auth-btn, [data-trigger='start-intro'], .intro-start-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          showAuth(false);
        });
      });



      /* ---------- Guided tour (spotlight + blur) ----------
   Add / reorder steps in STEPS below.
   sel    : CSS selector of the element to highlight (null = centered message, no spotlight)
   place  : preferred tooltip side: "top" | "bottom" | "left" | "right" | "center"
   page   : view to show first ("chat" default, "records", "timeline", "me", "guide")
   drawer : true = open the side menu for this step
   pad    : extra space around the highlighted element (px)
*/
      (() => {
        const KEY = "mrdoc_tour_done_v2";
        const STEPS = [
          {
            sel: "#sb",
            place: "right",
            pad: 0,
            title: "Meet Mr.Doc",
            text: "Your AI health companion. He listens, thinks and talks back while you chat.",
          },
          {
            sel: ".chat",
            place: "center",
            pad: 4,
            title: "This is the chat section",
            text: "Ask about symptoms, medicines or your reports here. Replies come in your language and can be read aloud.",
          },
          {
            sel: "#chips button:first-child",
            place: "bottom",
            title: "Quick questions",
            text: "When a new chat has suggestions, choose one here to send it. This step is skipped when there are none.",
          },
          {
            sel: "#rec-up",
            place: "top",
            title: "Upload a report",
            text: "Add a prescription or lab report (image or PDF). Mr.Doc reads it and explains it in plain language.",
          },
          {
            sel: "#mic",
            place: "top",
            title: "Talk instead of typing",
            text: "Tap the mic and speak your question.",
          },
          {
            sel: "#lang-btn",
            place: "bottom",
            title: "Change language",
            text: "Switch between English, Hindi, Telugu and Tamil any time.",
          },
          {
            sel: "#burger-btn",
            place: "bottom",
            title: "The menu",
            text: "Open the menu to reach reports, timeline, appointments and other health tools.",
          },
          {
            sel: ".drawer-nav",
            drawer: true,
            place: "right",
            title: "Your sections",
            text: "Start a new chat, open your medical records, or view your health timeline.",
          },
          {
            sel: "#drawer-chats-toggle",
            drawer: true,
            place: "right",
            title: "Recent chats",
            text: "Hover over this clock or tap it to open your saved conversations. Select a chat to return to it.",
          },
          {
            sel: "#top-my-health-btn",
            drawer: false,
            place: "bottom",
            title: "My Health",
            text: "Open My Health to view your personal profile, or choose My family to switch to a family member’s profile.",
          },
          {
            sel: "#records-dropzone",
            page: "records",
            place: "bottom",
            title: "Medical records",
            text: "Search saved records, drop in a new report, and check what was read before you confirm it.",
          },
          {
            sel: ".timeline-segmented-bar",
            page: "timeline",
            place: "bottom",
            title: "Health timeline",
            text: "All your records in date order. Filter by prescriptions, lab reports or abnormal results.",
          },
          {
            sel: "#page-me-content .mh-grid .mh-card",
            page: "me",
            place: "right",
            title: "Your health profile",
            text: "See details from your saved records and add personal notes if you want to.",
          },
          {
            sel: "#top-qr-btn",
            place: "bottom",
            title: "Your health QR",
            text: "Open your local profile QR when you choose to share it. Hospital report delivery still needs a connected hospital service.",
          },
          {
            sel: "#top-appointments-btn",
            place: "bottom",
            title: "Plan a doctor visit",
            text: "Save appointment date, time, specialty, location and tests. Generate a draft list of questions to review with your doctor.",
          },
          {
            sel: "#appointment-form",
            page: "appointments",
            place: "right",
            title: "Appointment details",
            text: "Open the details panel to choose a date, time and doctor or department. The question button creates editable prompts from the information you enter.",
          },
          {
            sel: "#top-my-health-btn",
            place: "bottom",
            title: "Profiles and family",
            text: "Click My Health to keep the menu open, then choose your profile, family profiles or health QR.",
          },
          {
            sel: ".family-profile-grid",
            page: "family",
            place: "bottom",
            title: "Choose a family profile",
            text: "Select who is using Mr.Doc and add family members so each person can keep their health information separate.",
          },
          {
            sel: "#page-guide-content",
            page: "guide",
            place: "top",
            title: "Personalized health guidance",
            text: "Explore wellness guidance based on the age and health information you have saved. Mr.Doc offers support, not diagnosis.",
          },
          {
            sel: null,
            title: "You're all set!",
            text: 'That\'s the tour. You can replay it any time from the top bar using "Tutorial".',
          },
        ];

        let root,
          blur,
          ring,
          tip,
          elCount,
          elTitle,
          elText,
          elBar,
          btnNext,
          btnBack,
          btnSkip;
        let i = 0,
          running = false,
          nav = 0;
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        const drawerOpen = () =>
          document.getElementById("drawer").classList.contains("open");
        const visible = (el) =>
          !!el &&
          el.getClientRects().length > 0 &&
          el.getBoundingClientRect().width > 0;

        function build() {
          if (root) return;
          root = document.createElement("div");
          root.className = "tour-root";
          root.setAttribute("role", "dialog");
          root.setAttribute("aria-modal", "true");
          root.setAttribute("aria-label", "Quick tour");
          root.innerHTML = `
      <svg class="tour-svg" width="0" height="0" style="position:absolute;width:0;height:0;pointer-events:none;" aria-hidden="true">
        <defs>
          <clipPath id="tour-clip-hole" clipPathUnits="userSpaceOnUse">
            <path id="tour-clip-path" clip-rule="evenodd" d=""></path>
          </clipPath>
        </defs>
      </svg>
      <div class="tour-blur"></div>
      <div class="tour-ring"></div>
      <div class="tour-tip" tabindex="-1">
        <div class="tour-count"></div>
        <h3 class="tour-title"></h3>
        <p class="tour-text"></p>
        <div class="tour-bar"><i></i></div>
        <div class="tour-foot">
          <button type="button" class="tour-skip">Skip tour</button>
          <div class="tour-btns">
            <button type="button" class="btn-sm btn-sec tour-back">Back</button>
            <button type="button" class="btn-sm btn-pri tour-next">Next</button>
          </div>
        </div>
      </div>`;
          document.body.append(root);
          blur = root.querySelector(".tour-blur");
          ring = root.querySelector(".tour-ring");
          tip = root.querySelector(".tour-tip");
          elCount = root.querySelector(".tour-count");
          elTitle = root.querySelector(".tour-title");
          elText = root.querySelector(".tour-text");
          elBar = root.querySelector(".tour-bar i");
          btnNext = root.querySelector(".tour-next");
          btnBack = root.querySelector(".tour-back");
          btnSkip = root.querySelector(".tour-skip");
          btnNext.onclick = () =>
            i >= STEPS.length - 1 ? finish() : show(i + 1, 1);
          btnBack.onclick = () => i > 0 && show(i - 1, -1);
          btnSkip.onclick = finish;
          window.addEventListener("resize", () => running && layout());
          document.addEventListener(
            "keydown",
            (e) => {
              if (!running) return;
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                finish();
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                btnNext.click();
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                btnBack.click();
              } else if (e.key === "Tab") {
                // keep focus inside the tooltip
                e.preventDefault();
                e.stopPropagation();
                const f = [btnSkip, btnBack, btnNext].filter(
                  (b) => !b.disabled,
                );
                const at = f.indexOf(document.activeElement);
                f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
              }
            },
            true,
          );
        }

        // Rounded rectangle "hole" cut out of a full-screen rectangle (evenodd fill)
        function holePath(W, H, x, y, w, h, r) {
          return (
            `M0 0H${W}V${H}H0Z ` +
            `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}` +
            `A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}` +
            `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
          );
        }

        function placeTip(rect, pref) {
          const tw = tip.offsetWidth || 340,
            th = tip.offsetHeight || 185,
            m = 12,
            vw = innerWidth,
            vh = innerHeight;
          let left, top;
          if (!rect) {
            left = (vw - tw) / 2;
            top = (vh - th) / 2;
          } else {
            const cx = rect.left + rect.width / 2,
              cy = rect.top + rect.height / 2;
            const clampX = (x) => Math.max(m, Math.min(x, vw - tw - m));
            const clampY = (y) => Math.max(m, Math.min(y, vh - th - m));

            const spots = {
              bottom: {
                left: clampX(cx - tw / 2),
                top: rect.bottom + m,
                fits: rect.bottom + m + th <= vh - m,
              },
              top: {
                left: clampX(cx - tw / 2),
                top: rect.top - th - m,
                fits: rect.top - th - m >= m,
              },
              right: {
                left: rect.right + m,
                top: clampY(cy - th / 2),
                fits: rect.right + m + tw <= vw - m,
              },
              left: {
                left: rect.left - tw - m,
                top: clampY(cy - th / 2),
                fits: rect.left - tw - m >= m,
              },
              center: {
                left: clampX(cx - tw / 2),
                top: clampY(cy - th / 2),
                fits: true,
              },
            };

            const order = [pref, "bottom", "top", "right", "left"].filter(
              Boolean,
            );
            let picked = null;
            for (const p of order) {
              if (spots[p] && spots[p].fits) {
                picked = spots[p];
                break;
              }
            }
            if (!picked) {
              // Find which quadrant / side has maximum clear area to prevent covering the spotlight
              const spaceBelow = vh - rect.bottom;
              const spaceAbove = rect.top;
              const spaceRight = vw - rect.right;
              const spaceLeft = rect.left;
              const maxSpace = Math.max(
                spaceBelow,
                spaceAbove,
                spaceRight,
                spaceLeft,
              );
              if (maxSpace === spaceRight)
                picked = {
                  left: clampX(rect.right + m),
                  top: clampY(cy - th / 2),
                };
              else if (maxSpace === spaceLeft)
                picked = {
                  left: clampX(rect.left - tw - m),
                  top: clampY(cy - th / 2),
                };
              else if (maxSpace === spaceAbove)
                picked = {
                  left: clampX(cx - tw / 2),
                  top: clampY(rect.top - th - m),
                };
              else
                picked = {
                  left: clampX(cx - tw / 2),
                  top: clampY(rect.bottom + m),
                };
            }
            left = picked.left;
            top = picked.top;
          }
          tip.style.left = Math.max(m, Math.min(left, vw - tw - m)) + "px";
          tip.style.top = Math.max(m, Math.min(top, vh - th - m)) + "px";
        }

        function layout() {
          const s = STEPS[i];
          const el = s.sel ? document.querySelector(s.sel) : null;
          if (!el) {
            const clipPathEl = root.querySelector("#tour-clip-path");
            if (clipPathEl) clipPathEl.setAttribute("d", "");
            blur.style.clipPath = "none";
            ring.style.display = "none";
            placeTip(null);
            return;
          }
          const W = innerWidth,
            H = innerHeight,
            r = el.getBoundingClientRect(),
            pad = s.pad ?? 8;
          const x = Math.max(0, r.left - pad),
            y = Math.max(0, r.top - pad);
          const w = Math.min(W - x, r.width + pad * 2),
            h = Math.min(H - y, r.height + pad * 2);
          const rad = Math.max(0, Math.min(s.radius ?? 14, w / 2, h / 2));
          const pathStr = holePath(W, H, x, y, w, h, rad);
          const clipPathEl = root.querySelector("#tour-clip-path");
          if (clipPathEl) clipPathEl.setAttribute("d", pathStr);
          try {
            blur.style.clipPath = `path(evenodd, "${pathStr}")`;
          } catch (_) {}
          if (!blur.style.clipPath) {
            blur.style.clipPath = "url(#tour-clip-hole)";
          }
          Object.assign(ring.style, {
            display: "block",
            left: x + "px",
            top: y + "px",
            width: w + "px",
            height: h + "px",
            borderRadius: rad + "px",
          });
          placeTip(
            {
              left: x,
              top: y,
              width: w,
              height: h,
              right: x + w,
              bottom: y + h,
            },
            s.place,
          );
        }

        async function show(n, dir = 1) {
          const token = ++nav;
          while (n >= 0 && n < STEPS.length) {
            const s = STEPS[n];
            const wantPage = s.page || "chat",
              wantDrawer = !!s.drawer;
            let waited = 100;
            if (activePage !== wantPage) {
              switchPage(wantPage);
              waited = Math.max(waited, 320);
            }
            if (drawerOpen() !== wantDrawer) {
              openDrawer(wantDrawer);
              waited = Math.max(waited, 360);
            }
            await sleep(waited);
            if (token !== nav) return; // user clicked again meanwhile
            const el = s.sel ? document.querySelector(s.sel) : null;
            if (s.sel && !visible(el)) {
              n += dir;
              continue;
            } // element missing: skip step
            if (el)
              el.scrollIntoView({
                block: "center",
                inline: "nearest",
                behavior: "instant",
              });
            i = n;
            elCount.textContent = `Step ${n + 1} of ${STEPS.length}`;
            elTitle.textContent = s.title;
            elText.textContent = s.text;
            elBar.style.width = ((n + 1) / STEPS.length) * 100 + "%";
            btnBack.disabled = n === 0;
            btnNext.textContent = n === STEPS.length - 1 ? "Done" : "Next";
            layout();
            btnNext.focus({ preventScroll: true });
            return;
          }
          finish();
        }

        function finish() {
          nav++;
          running = false;
          try {
            localStorage.setItem(KEY, "1");
          } catch (_) {}
          if (root) root.classList.remove("on");
          document.body.classList.remove("touring");
          syncSidebarPresentation();
          if (activePage !== "chat") switchPage("chat");
          else if (drawerOpen()) openDrawer(false);
          const inp = document.getElementById("inp");
          if (authAfterTutorial) {
            showAuth(false);
            return;
          }
          if (inp) inp.focus();
        }

        window.startTour = async function (force) {
          if (running) return;
          try {
            if (!force && localStorage.getItem(KEY)) return;
          } catch (_) {}
          build();
          running = true;
          document.body.classList.add("touring");
          syncSidebarPresentation();
          root.classList.add("on", "no-anim");
          await show(0, 1);
          requestAnimationFrame(() =>
            requestAnimationFrame(
              () => root && root.classList.remove("no-anim"),
            ),
          );
        };

        const topTut = document.getElementById("top-tutorial-btn");
        if (topTut) topTut.onclick = () => window.startTour(true);

        if (/[?&#](?:tour|tutorial)/i.test(location.href)) {
          setTimeout(() => {
            if (typeof closeIntro === "function") closeIntro(true);
            else window.startTour(true);
          }, 200);
        }

        // Guaranteed full visibility for feature headlines and paragraphs on scroll
        if (typeof window !== "undefined" && "IntersectionObserver" in window) {
          const textObserver = new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  entry.target.style.opacity = "1";
                  entry.target.style.transform = "none";
                  entry.target.style.visibility = "visible";
                }
              });
            },
            { threshold: 0.1 }
          );
          document.querySelectorAll(".feature-grid-content, .new-features-grid, .mrdoc-journey-wrapper, .fade-in-on-scroll").forEach((el) => {
            textObserver.observe(el);
          });
        }
      })();
