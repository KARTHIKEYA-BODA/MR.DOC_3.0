/* ---------- Mr.Doc AI Health Copilot Frontend Logic ----------
   - Hamburger sidebar drawer with full-page views
   - AI Name: Mr.Doc
   - Prominent Upload Health Report button
   - Listening equalizer icon (||||)
   - Suggestions on top, not side-by-side
   - Zero initial greeting message in new chats
   - Character design & animations 100% intact
*/

      const apiUrl = (path) => (window.MrDocAccount?.apiUrl ? window.MrDocAccount.apiUrl(path) : path);
      if (window.Capacitor?.isNativePlatform?.() || window.MRDOC_NATIVE_APP) {
        document.documentElement.classList.add("mrdoc-native-app");
        document.querySelector(".back-to-start")?.setAttribute("hidden", "");
        document.querySelector('a[href="/entry/index.html"]')?.closest(".settings-row")?.setAttribute("hidden", "");
      }
      const CONFIG = {
        assistantEndpoint: apiUrl("/api/assistant"),
        assistantStreamEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/assistant/stream" : apiUrl("/api/assistant/stream"),
        endpoint:
          window.location.protocol === "file:"
            ? "http://localhost:8000/api/chat"
            : apiUrl("/api/chat"),
        transcribeEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/transcribe" : apiUrl("/api/transcribe"),
        ttsEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/tts" : apiUrl("/api/tts"),
        ttsStreamEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/tts/stream" : apiUrl("/api/tts/stream"),
        authConfigEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/auth/config" : apiUrl("/api/auth/config"),
        ocrEndpoint:
          window.location.protocol === "file:"
            ? "http://localhost:8000/api/analyze-record"
            : apiUrl("/api/analyze-record"),
        abhaCardEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/analyze-abha" : apiUrl("/api/analyze-abha"),
        translateEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/translate-record" : apiUrl("/api/translate-record"),
        sendAppointmentEmailEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/appointments/send-email" : apiUrl("/api/appointments/send-email"),
        checkAppointmentRepliesEndpoint: window.location.protocol === "file:" ? "http://localhost:8000/api/appointments/check-email-replies" : apiUrl("/api/appointments/check-email-replies"),
      };

      async function requestJson(url, payload, signal, timeoutMs = 150000) {
        const controller = new AbortController();
        const abort = () => controller.abort();
        if (signal?.aborted) controller.abort();
        signal?.addEventListener("abort", abort, { once: true });
        const timer = setTimeout(abort, timeoutMs);
        try {
          const response = await (window.MrDocAccount?.fetch || fetch)(url, {
            method: payload === undefined ? "GET" : "POST",
            credentials: "same-origin",
            headers: payload === undefined
              ? {}
              : {
                  "Content-Type": "application/json",
                  ...(window.mrdocCsrfToken ? { "X-CSRF-Token": window.mrdocCsrfToken } : {}),
                },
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
          { prompt, language: S.lang, voice, allowGuide: false },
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
        listen: { m: "look", h: "happy", b: "b_left" },
        puzzled: { m: "idle", h: "gaze", b: "b_down" },
        supportive: { m: "cheer", h: "say_a", b: "b_wide" },
        away: { m: "idle", f: "back" },
      };
      const $ = (s) => document.querySelector(s);

      const UI_TEXT = {
        en: {
          tutorial: "Tutorial", recentChats: "Recent chats", newChat: "New chat", records: "Medical records",
          timeline: "Health timeline", bodyCheck: "Full Body Check", bodyCheckHint: "See marked health areas",
          details: "Routine", guidance: "Health guidance", myHealth: "My Health", uploadReport: "Upload report", routine: "Routine",
          takePhoto: "Take photo", backChat: "Back to chat", backChatArrow: "← Back to Chat", backHealth: "Back to My Profile",
          welcome: "How can I help you today?", welcomeNote: "Ask a health question or upload a report to understand it in simple language.",
          bodyTitle: "Full Body Check", bodyIntro: "Health areas found in your uploaded records are shown here.",
          noBody: "No body area has been identified in your uploaded records yet.", wholeBody: "Whole-body condition",
          locationUnknown: "No body area recorded.", recordSource: "From uploaded record", openRecord: "Open record",
          front: "Front", side: "Side", back: "Back", resetView: "Reset 3D view", rotateHint: "Drag left or right to rotate · scroll or pinch to zoom.", myHealthTitle: "My Profile",
          home: "Home", recordsShort: "Records", timelineShort: "Timeline", detailsShort: "Routine", routineShort: "Routine", watchNav: "Watch",
          yourHealth: "YOUR HEALTH", familyRecords: "Family health records", more: "More", moreSections: "More sections",
          quickTools: "QUICK TOOLS", guidanceShort: "Guidance", visits: "Visits", myQr: "My QR",
          appointments: "Appointments", myProfile: "My profile", myFamily: "My family", settings: "Settings",
          light: "Light", dark: "Dark", signOut: "Sign out", preferences: "Preferences",
          settingsIntro: "Customize Mr.Doc's voice, appearance, language, and alerts.",
          voiceSpeech: "Voice & Speech", voiceSpeechSub: "Tune how Mr.Doc sounds and responds aloud.",
          voiceStyle: "Voice style", voiceEnergy: "Voice energy", speakingSpeed: "Speaking speed",
          testVoice: "Test voice", stopPreview: "Stop preview", appearanceReading: "Appearance & Reading",
          theme: "Theme", language: "Language", largerText: "Larger reading text",
          largerTextSub: "Increases text size across pages and chat", alertsProfile: "Alerts & Profile",
          browserNotifications: "Browser notifications", enable: "Enable",
          healthProfileBackups: "Health profile, ABHA & backups", healthProfileBackupsSub: "Manage personal details and export data",
          openMyHealth: "Open My Health", welcomeIntroOverview: "Welcome intro & overview",
          welcomeIntroOverviewSub: "Revisit the Mr.Doc welcome screen", replayIntro: "Replay intro",
          dataPrivacy: "Data & privacy", clearSavedData: "Clear saved data",
          clearSavedDataSub: "Permanently deletes your medical records, chat history, reminders, health progress, and profile details saved in this browser. This action cannot be undone.",
          clearAllData: "Clear all data",
        },
        hi: {
          tutorial: "ट्यूटोरियल", recentChats: "पुरानी चैट", newChat: "नई चैट", records: "मेडिकल रिकॉर्ड",
          timeline: "सेहत टाइमलाइन", bodyCheck: "पूरा बॉडी चेक", bodyCheckHint: "दर्ज शरीर के हिस्से देखें",
          details: "रूटीन", guidance: "स्वास्थ्य गाइड", myHealth: "मेरी सेहत", uploadReport: "रिपोर्ट अपलोड करें", routine: "रूटीन",
          takePhoto: "फोटो लें", backChat: "चैट पर वापस", backChatArrow: "← चैट पर वापस", backHealth: "मेरी प्रोफ़ाइल पर वापस",
          welcome: "आज मैं आपकी क्या मदद कर सकता हूँ?", welcomeNote: "सेहत से जुड़ा कोई सवाल पूछें या रिपोर्ट डालकर आसान भाषा में समझें।",
          bodyTitle: "पूरा बॉडी चेक", bodyIntro: "आपकी अपलोड की गई रिपोर्ट में मिले शरीर के हिस्से यहाँ दिखाए जाते हैं।",
          noBody: "आपकी रिपोर्ट में अभी शरीर का कोई हिस्सा दर्ज नहीं मिला।", wholeBody: "पूरे शरीर से जुड़ी स्थिति",
          locationUnknown: "शरीर की कोई खास जगह दर्ज नहीं है।", recordSource: "अपलोड की गई रिपोर्ट से", openRecord: "रिपोर्ट खोलें",
          front: "सामने", side: "बगल", back: "पीछे", resetView: "3D व्यू रीसेट करें", rotateHint: "घुमाने के लिए बाएँ-दाएँ खींचें · ज़ूम करने के लिए स्क्रॉल या पिंच करें।", myHealthTitle: "मेरी प्रोफ़ाइल",
          home: "होम", recordsShort: "रिकॉर्ड", timelineShort: "टाइमलाइन", detailsShort: "रूटीन", routineShort: "रूटीन", watchNav: "वॉच",
          yourHealth: "आपकी सेहत", familyRecords: "परिवार के रिकॉर्ड", more: "और", moreSections: "और विकल्प",
          quickTools: "जल्दी खोलें", guidanceShort: "गाइड", visits: "विज़िट", myQr: "मेरा QR",
          appointments: "अपॉइंटमेंट", myProfile: "मेरी प्रोफ़ाइल", myFamily: "मेरा परिवार", settings: "सेटिंग्स",
          light: "लाइट", dark: "डार्क", signOut: "साइन आउट", preferences: "पसंद और सेटिंग्स",
          settingsIntro: "मिस्टर डॉक की आवाज़, थीम, भाषा और अलर्ट अपने हिसाब से चुनें।",
          voiceSpeech: "आवाज़ सेटिंग्स", voiceSpeechSub: "चुनें कि मिस्टर डॉक कैसे और किस रफ़्तार से बोले।",
          voiceStyle: "आवाज़ का स्टाइल", voiceEnergy: "आवाज़ का अंदाज़", speakingSpeed: "बोलने की रफ़्तार",
          testVoice: "आवाज़ सुनें", stopPreview: "रोकें", appearanceReading: "दिखावट और पढ़ाई",
          theme: "थीम", language: "भाषा", largerText: "बड़े अक्षर",
          largerTextSub: "हर पेज और चैट के अक्षर बड़े दिखाता है", alertsProfile: "अलर्ट और प्रोफ़ाइल",
          browserNotifications: "ब्राउज़र अलर्ट", enable: "चालू करें",
          healthProfileBackups: "सेहत प्रोफ़ाइल, आभा और बैकअप", healthProfileBackupsSub: "अपनी जानकारी संभालें और डेटा डाउनलोड करें",
          openMyHealth: "मेरी सेहत खोलें", welcomeIntroOverview: "स्वागत परिचय",
          welcomeIntroOverviewSub: "मिस्टर डॉक की शुरुआती स्क्रीन फिर से देखें", replayIntro: "परिचय फिर देखें",
          dataPrivacy: "डेटा और प्राइवेसी", clearSavedData: "सेव किया डेटा हटाएँ",
          clearSavedDataSub: "इस ब्राउज़र में सेव आपके मेडिकल रिकॉर्ड, चैट, रिमाइंडर, सेहत जानकारी और प्रोफ़ाइल हमेशा के लिए हट जाएँगे। इसे वापस नहीं लाया जा सकता।",
          clearAllData: "सारा डेटा हटाएँ",
        },
        te: {
          tutorial: "ట్యుటోరియల్", recentChats: "ఇటీవలి చాట్‌లు", newChat: "కొత్త చాట్", records: "వైద్య రికార్డులు",
          timeline: "ఆరోగ్య కాలక్రమం", bodyCheck: "పూర్తి శరీర పరిశీలన", bodyCheckHint: "గుర్తించిన ఆరోగ్య ప్రాంతాలు చూడండి",
          details: "దినచర్య", guidance: "ఆరోగ్య మార్గదర్శకం", myHealth: "నా ఆరోగ్యం", uploadReport: "రిపోర్ట్ అప్‌లోడ్", routine: "దినచర్య",
          takePhoto: "ఫోటో తీయండి", backChat: "చాట్‌కు తిరిగి", backChatArrow: "← చాట్‌కు తిరిగి", backHealth: "నా ఆరోగ్యానికి తిరిగి",
          welcome: "ఈ రోజు నేను మీకు ఎలా సహాయపడగలను?", welcomeNote: "ఆరోగ్య ప్రశ్న అడగండి లేదా రిపోర్ట్‌ను సులభంగా అర్థం చేసుకోవడానికి అప్‌లోడ్ చేయండి.",
          bodyTitle: "పూర్తి శరీర పరిశీలన", bodyIntro: "మీరు అప్‌లోడ్ చేసిన రికార్డుల్లో ఉన్న ఆరోగ్య ప్రాంతాలు ఇక్కడ కనిపిస్తాయి.",
          noBody: "మీ రికార్డుల్లో ఇంకా శరీర ప్రాంతం గుర్తించబడలేదు.", wholeBody: "మొత్తం శరీరానికి సంబంధించిన పరిస్థితి",
          locationUnknown: "ఒకే గాయం ప్రాంతం నమోదు కాలేదు.", recordSource: "అప్‌లోడ్ చేసిన రికార్డు నుండి", openRecord: "రికార్డు తెరవండి",
          front: "ముందు", side: "పక్క", back: "వెనుక", resetView: "3D వీక్షణను రీసెట్ చేయండి", rotateHint: "తిప్పడానికి ఎడమ లేదా కుడి వైపు లాగండి · జూమ్ కోసం స్క్రోల్ లేదా పించ్ చేయండి.", myHealthTitle: "నా ఆరోగ్యం",
          home: "హోమ్", recordsShort: "రికార్డులు", timelineShort: "కాలక్రమం", detailsShort: "దినచర్య", routineShort: "దినచర్య", watchNav: "వాచ్",
          yourHealth: "మీ ఆరోగ్యం", familyRecords: "కుటుంబ ఆరోగ్య రికార్డులు", more: "మరిన్ని", moreSections: "మరిన్ని విభాగాలు",
          quickTools: "త్వరిత సాధనాలు", guidanceShort: "మార్గదర్శకం", visits: "సందర్శనలు", myQr: "నా QR",
          appointments: "అపాయింట్‌మెంట్లు", myProfile: "నా ప్రొఫైల్", myFamily: "నా కుటుంబం", settings: "సెట్టింగులు",
          light: "లైట్", dark: "డార్క్", signOut: "సైన్ అవుట్", preferences: "ప్రాధాన్యతలు",
          settingsIntro: "Mr.Doc వాయిస్, థీమ్, భాష మరియు అలర్ట్‌లను మీకు అనుగుణంగా మార్చుకోండి.",
          voiceSpeech: "వాయిస్ మరియు మాట", voiceSpeechSub: "Mr.Doc ఎలా మాట్లాడాలో ఎంచుకోండి.",
          voiceStyle: "వాయిస్ శైలి", voiceEnergy: "వాయిస్ శక్తి", speakingSpeed: "మాట్లాడే వేగం",
          testVoice: "వాయిస్ పరీక్షించండి", stopPreview: "ఆపండి", appearanceReading: "రూపం మరియు చదువుట",
          theme: "థీమ్", language: "భాష", largerText: "పెద్ద అక్షరాలు",
          largerTextSub: "పేజీలు మరియు చాట్‌లో అక్షరాల పరిమాణాన్ని పెంచుతుంది", alertsProfile: "అలర్ట్‌లు మరియు ప్రొఫైల్",
          browserNotifications: "బ్రౌజర్ నోటిఫికేషన్లు", enable: "ప్రారంభించు",
          healthProfileBackups: "ఆరోగ్య ప్రొఫైల్, ABHA & బ్యాకప్‌లు", healthProfileBackupsSub: "వ్యక్తిగత వివరాలను నిర్వహించండి మరియు డేటా ఎగుమతి చేయండి",
          openMyHealth: "నా ఆరోగ్యం తెరవండి", welcomeIntroOverview: "స్వాగత పరిచయం",
          welcomeIntroOverviewSub: "Mr.Doc స్వాగత స్క్రీన్‌ను మళ్లీ చూడండి", replayIntro: "పరిచయాన్ని చూడండి",
          dataPrivacy: "డేటా మరియు గోప్యత", clearSavedData: "సేవ్ చేసిన డేటాను క్లియర్ చేయండి",
          clearSavedDataSub: "ఈ బ్రౌజర్‌లో సేవ్ చేసిన మీ వైద్య రికార్డులు, చాట్ చరిత్ర, రిమైండర్లు, ఆరోగ్య పురోగతి మరియు ప్రొఫైల్ వివరాలు శాశ్వతంగా తొలగించబడతాయి. దీనిని వెనక్కి తీసుకోలేరు.",
          clearAllData: "మొత్తం డేటా తొలగించు",
        },
        ta: {
          tutorial: "வழிகாட்டி", recentChats: "சமீபத்திய உரையாடல்கள்", newChat: "புதிய உரையாடல்", records: "மருத்துவ பதிவுகள்",
          timeline: "உடல்நல காலவரிசை", bodyCheck: "முழு உடல் பரிசோதனை", bodyCheckHint: "குறிக்கப்பட்ட உடல் பகுதிகளைப் பார்க்கவும்",
          details: "மருந்து அட்டவணை", guidance: "உடல்நல வழிகாட்டல்", myHealth: "என் உடல்நலம்", uploadReport: "அறிக்கையை பதிவேற்று", routine: "மருந்து அட்டவணை",
          takePhoto: "படம் எடுக்கவும்", backChat: "உரையாடலுக்கு திரும்பு", backChatArrow: "← உரையாடலுக்கு திரும்பு", backHealth: "என் உடல்நலத்திற்கு திரும்பு",
          welcome: "இன்று நான் உங்களுக்கு எப்படி உதவலாம்?", welcomeNote: "உடல்நல கேள்வி கேளுங்கள் அல்லது அறிக்கையை எளிய மொழியில் புரிந்துகொள்ள பதிவேற்றுங்கள்.",
          bodyTitle: "முழு உடல் பரிசோதனை", bodyIntro: "நீங்கள் பதிவேற்றிய மருத்துவ பதிவுகளில் உள்ள உடல் பகுதிகள் இங்கே காட்டப்படும்.",
          noBody: "உங்கள் பதிவுகளில் இன்னும் எந்த உடல் பகுதியும் கண்டறியப்படவில்லை.", wholeBody: "முழு உடலைச் சார்ந்த நிலை",
          locationUnknown: "ஒரு குறிப்பிட்ட காய இடம் பதிவு செய்யப்படவில்லை.", recordSource: "பதிவேற்றிய பதிவிலிருந்து", openRecord: "பதிவைத் திற",
          front: "முன்", side: "பக்கம்", back: "பின்", resetView: "3D காட்சியை மீட்டமை", rotateHint: "சுழற்ற இடது அல்லது வலப்புறம் இழுக்கவும் · பெரிதாக்க ஸ்க்ரோல் அல்லது பிஞ்ச் செய்யவும்.", myHealthTitle: "என் உடல்நலம்",
          home: "முகப்பு", recordsShort: "பதிவுகள்", timelineShort: "காலவரிசை", detailsShort: "அட்டவணை", routineShort: "அட்டவணை", watchNav: "வாட்ச்",
          yourHealth: "உங்கள் உடல்நலம்", familyRecords: "குடும்ப மருத்துவ பதிவுகள்", more: "மேலும்", moreSections: "மேலும் பகுதிகள்",
          quickTools: "விரைவு கருவிகள்", guidanceShort: "வழிகாட்டி", visits: "சந்திப்புகள்", myQr: "என் QR",
          appointments: "சந்திப்புகள்", myProfile: "என் சுயவிவரம்", myFamily: "என் குடும்பம்", settings: "அமைப்புகள்",
          light: "ஒளி", dark: "இருள்", signOut: "வெளியேறு", preferences: "விருப்பங்கள்",
          settingsIntro: "Mr.Doc குரல், தோற்றம், மொழி மற்றும் அறிவிப்புகளை அமைக்கவும்.",
          voiceSpeech: "குரல் & பேச்சு", voiceSpeechSub: "Mr.Doc எப்படிப் பேச வேண்டும் என்பதை அமைக்கவும்.",
          voiceStyle: "குரல் பாணி", voiceEnergy: "குரல் ஆற்றல்", speakingSpeed: "பேசும் வேகம்",
          testVoice: "குரலை சோதி", stopPreview: "நிறுத்து", appearanceReading: "தோற்றம் & வாசிப்பு",
          theme: "தீம்", language: "மொழி", largerText: "பெரிய எழுத்து",
          largerTextSub: "பக்கங்கள் மற்றும் உரையாடலில் எழுத்து அளவை அதிகரிக்கும்", alertsProfile: "அறிவிப்புகள் & சுயவிவரம்",
          browserNotifications: "உலாவி அறிவிப்புகள்", enable: "இயக்கு",
          healthProfileBackups: "உடல்நல சுயவிவரம், ABHA & காப்புப்பிரதிகள்", healthProfileBackupsSub: "தனிப்பட்ட விவரங்களை நிர்வகித்து தரவை ஏற்றுமதி செய்யவும்",
          openMyHealth: "என் உடல்நலத்தைத் திற", welcomeIntroOverview: "வரவேற்பு அறிமுகம்",
          welcomeIntroOverviewSub: "Mr.Doc வரவேற்பு திரையை மீண்டும் பார்க்கவும்", replayIntro: "அறிமுகத்தைக் காட்டு",
          dataPrivacy: "தரவு & தனியுரிமை", clearSavedData: "சேமித்த தரவை அழி",
          clearSavedDataSub: "இந்த உலாவியில் சேமிக்கப்பட்ட உங்கள் மருத்துவ பதிவுகள், உரையாடல் வரலாறு, நினைவூட்டல்கள், உடல்நல முன்னேற்றம் மற்றும் சுயவிவர விவரங்கள் நிரந்தரமாக அழிக்கப்படும். இதைத் திரும்பப் பெற முடியாது.",
          clearAllData: "அனைத்து தரவையும் அழி",
        },
      };
      const CHAT_CHIPS_BY_LANG = {
        en: [
          "I have a headache. What can I do?",
          "Explain my recent lab report in simple terms",
          "What are my active medications and their timings?",
          "How can I keep my blood sugar and cholesterol normal?",
        ],
        hi: [
          "मुझे सिरदर्द है। मैं क्या कर सकता हूँ?",
          "मेरी हालिया लैब रिपोर्ट सरल भाषा में समझाएँ",
          "मेरी चालू दवाएँ और उनके समय क्या हैं?",
          "मैं अपना ब्लड शुगर और कोलेस्ट्रॉल सामान्य कैसे रख सकता हूँ?",
        ],
        te: [
          "నాకు తలనొప్పిగా ఉంది. నేను ఏమి చేయగలను?",
          "నా తాజా ల్యాబ్ రిపోర్ట్‌ను సులభమైన భాషలో వివరించండి",
          "ప్రస్తుతం నేను వాడుతున్న మందులు మరియు వాటి సమయాలు ఏమిటి?",
          "నా బ్లడ్ షుగర్ మరియు కొలెస్ట్రాల్‌ను సాధారణంగా ఎలా ఉంచుకోవాలి?",
        ],
        ta: [
          "எனக்கு தலைவலி உள்ளது. நான் என்ன செய்யலாம்?",
          "எனது சமீபத்திய ஆய்வக அறிக்கையை எளிய தமிழில் விளக்குங்கள்",
          "தற்போது நான் எடுத்துக்கொள்ளும் மருந்துகள் மற்றும் நேரங்கள் என்ன?",
          "என் இரத்த சர்க்கரை மற்றும் கொலஸ்ட்ராலை எப்படி சாதாரணமாக வைத்திருக்கலாம்?",
        ],
      };
      const tr = (key) => UI_TEXT[S.lang]?.[key] || UI_TEXT.en[key] || key;
      const UI_REPLACE = {
        hi: {
          "Medical records": "मेडिकल रिकॉर्ड",
          "Prescriptions, lab reports, and uploaded documents stay organized here.": "आपके पर्चे, लैब रिपोर्ट और मेडिकल कागज़ यहाँ सहेजे रहते हैं।",
          "＋ Add record": "＋ रिकॉर्ड जोड़ें",
          "Add your first prescription or lab report": "अपना पहला पर्चा या लैब रिपोर्ट जोड़ें",
          "Upload a clear photo or PDF to extract medicines, schedules, lab results, and plain-language notes.": "साफ़ फोटो या PDF अपलोड करें — मिस्टर डॉक दवाएँ, समय, जाँच नतीजे और आसान भाषा में सलाह निकाल देगा।",
          "Try a sample prescription": "सैंपल पर्चा आज़माएँ",
          "Your medical records": "आपके मेडिकल रिकॉर्ड", "Search your records": "अपने रिकॉर्ड खोजें", "Your uploaded records will appear here.": "आपके अपलोड किए रिकॉर्ड यहाँ दिखेंगे।",
          "Add a medical record": "मेडिकल रिकॉर्ड जोड़ें", "Choose file": "फ़ाइल चुनें", "Take photo": "फोटो लें", "Unified Health Timeline": "सेहत की पूरी टाइमलाइन",
          "All Records": "सभी रिकॉर्ड", "All records": "सभी रिकॉर्ड", "Prescriptions": "पर्चे", "Lab Reports": "लैब रिपोर्ट", "Needs Attention": "ध्यान देने योग्य", "Ask Mr.Doc": "मिस्टर डॉक से पूछें",
          "Upload or view reports": "रिपोर्ट अपलोड करें या देखें", "View timeline": "टाइमलाइन देखें", "Personal details": "मेरी जानकारी", "Edit": "बदलें",
          "Recorded conditions": "दर्ज बीमारियाँ", "Needs attention": "ध्यान देने योग्य", "Recorded medicines": "दर्ज दवाएँ", "Recent records": "ताज़ा रिकॉर्ड",
          "Health details & progress": "सेहत की जानकारी और सुधार", "Health details": "सेहत की जानकारी", "Save Profile": "प्रोफ़ाइल सेव करें", "Records": "रिकॉर्ड", "Medicines": "दवाएँ", "Out of range": "सीमा से बाहर",
          "Appointments": "अपॉइंटमेंट", "Reminders": "रिमाइंडर", "My Profile": "मेरी प्रोफ़ाइल", "Family Profile": "परिवार प्रोफ़ाइल", "Family health records": "परिवार के रिकॉर्ड", "Cancel": "रद्द करें", "Save": "सेव करें", "New chat": "नई चैट",
          "Listen Summary": "सारांश सुनें", "Guided view": "स्टेप-बाय-स्टेप देखें", "Download original": "असली फ़ाइल डाउनलोड करें", "Print / PDF": "प्रिंट / PDF",
          "Quick summary": "छोटा सारांश", "Full details": "पूरी जानकारी", "Ask a question": "सवाल पूछें", "Done": "हो गया", "Back to chat": "चैट पर वापस",
          "Tap to speak": "बोलने के लिए टैप करें", "Health guidance": "स्वास्थ्य गाइड", "Allow alerts for saved reminders": "सेव किए रिमाइंडर के लिए अलर्ट चालू करें",
          "Spark": "स्पार्क", "My Clone": "मेरी आवाज़", "Calm": "शांत", "Soft": "कोमल", "Balanced": "संतुलित", "Energetic": "ऊर्जावान",
          "Slow": "धीमा", "Fast": "तेज़", "Notifications enabled on this device": "इस डिवाइस पर अलर्ट चालू हैं",
          "Blocked in browser site settings": "ब्राउज़र सेटिंग्स में बंद है", "Enabled": "चालू है", "Blocked": "बंद है",
        },
        te: {
          "Medical records": "వైద్య రికార్డులు",
          "Prescriptions, lab reports, and uploaded documents stay organized here.": "మీ ప్రిస్క్రిప్షన్లు, ల్యాబ్ రిపోర్టులు మరియు పత్రాలు ఇక్కడ భద్రంగా ఉంటాయి.",
          "＋ Add record": "＋ రికార్డు జోడించు",
          "Add your first prescription or lab report": "మీ మొదటి ప్రిస్క్రిప్షన్ లేదా ల్యాబ్ రిపోర్ట్ జోడించండి",
          "Upload a clear photo or PDF to extract medicines, schedules, lab results, and plain-language notes.": "మందులు, సమయాలు, ల్యాబ్ ఫలితాలు మరియు సులభమైన వివరణ పొందడానికి స్పష్టమైన ఫోటో లేదా PDF అప్‌లోడ్ చేయండి.",
          "Try a sample prescription": "నమూనా ప్రిస్క్రిప్షన్ చూడండి",
          "Your medical records": "మీ వైద్య రికార్డులు", "Search your records": "మీ రికార్డులను వెతకండి", "Your uploaded records will appear here.": "మీరు అప్‌లోడ్ చేసిన రికార్డులు ఇక్కడ కనిపిస్తాయి.",
          "Add a medical record": "వైద్య రికార్డు జోడించండి", "Choose file": "ఫైల్ ఎంచుకోండి", "Take photo": "ఫోటో తీయండి", "Unified Health Timeline": "ఏకీకృత ఆరోగ్య కాలక్రమం",
          "All Records": "అన్ని రికార్డులు", "All records": "అన్ని రికార్డులు", "Prescriptions": "ప్రిస్క్రిప్షన్లు", "Lab Reports": "ల్యాబ్ రిపోర్టులు", "Needs Attention": "శ్రద్ధ అవసరం", "Ask Mr.Doc": "Mr.Doc‌ను అడగండి",
          "Upload or view reports": "రిపోర్టులు అప్‌లోడ్ చేయండి లేదా చూడండి", "View timeline": "కాలక్రమం చూడండి", "Personal details": "వ్యక్తిగత వివరాలు", "Edit": "సవరించండి",
          "Recorded conditions": "నమోదైన పరిస్థితులు", "Needs attention": "శ్రద్ధ అవసరం", "Recorded medicines": "నమోదైన మందులు", "Recent records": "ఇటీవలి రికార్డులు",
          "Health details & progress": "ఆరోగ్య వివరాలు మరియు పురోగతి", "Health details": "ఆరోగ్య వివరాలు", "Save Profile": "ప్రొఫైల్ సేవ్ చేయండి", "Records": "రికార్డులు", "Medicines": "మందులు", "Out of range": "పరిధి వెలుపల",
          "Appointments": "అపాయింట్‌మెంట్లు", "Reminders": "రిమైండర్లు", "My Profile": "నా ప్రొఫైల్", "Family Profile": "కుటుంబ ప్రొఫైల్", "Family health records": "కుటుంబ ఆరోగ్య రికార్డులు", "Cancel": "రద్దు", "Save": "సేవ్", "New chat": "కొత్త చాట్",
          "Listen Summary": "సారాంశం వినండి", "Quick summary": "సంక్షిప్త సారాంశం", "Full details": "పూర్తి వివరాలు", "Full walkthrough": "పూర్తి వివరణ", "Continue to chat": "చాట్‌కు కొనసాగండి",
          "Spark": "స్పార్క్", "My Clone": "నా క్లోన్", "Calm": "శాంతం", "Soft": "మృదువు", "Balanced": "సమతుల్యం", "Energetic": "ఉత్సాహం",
          "Slow": "నెమ్మది", "Fast": "వేగం", "Notifications enabled on this device": "ఈ పరికరంలో నోటిఫికేషన్లు ఆన్‌లో ఉన్నాయి",
          "Blocked in browser site settings": "బ్రౌజర్ సెట్టింగ్స్‌లో నిలిపివేయబడింది", "Enabled": "ఆన్‌లో ఉంది", "Blocked": "నిలిపివేయబడింది", "Allow alerts for saved reminders": "సేవ్ చేసిన రిమైండర్లకు అలర్ట్‌లను అనుమతించండి",
        },
        ta: {
          "Medical records": "மருத்துவ பதிவுகள்",
          "Prescriptions, lab reports, and uploaded documents stay organized here.": "உங்கள் மருந்துச் சீட்டுகள், ஆய்வக அறிக்கைகள் மற்றும் ஆவணங்கள் இங்கே பாதுகாப்பாக இருக்கும்.",
          "＋ Add record": "＋ பதிவைச் சேர்",
          "Add your first prescription or lab report": "உங்கள் முதல் மருந்துச் சீட்டு அல்லது ஆய்வக அறிக்கையைச் சேர்க்கவும்",
          "Upload a clear photo or PDF to extract medicines, schedules, lab results, and plain-language notes.": "மருந்துகள், நேரங்கள், பரிசோதனை முடிவுகள் மற்றும் எளிய விளக்கத்தைப் பெற தெளிவான புகைப்படம் அல்லது PDF ஐ பதிவேற்றவும்.",
          "Try a sample prescription": "மாதிரி மருந்துச் சீட்டைப் பார்",
          "Your medical records": "உங்கள் மருத்துவ பதிவுகள்", "Search your records": "உங்கள் பதிவுகளைத் தேடுங்கள்", "Your uploaded records will appear here.": "நீங்கள் பதிவேற்றிய பதிவுகள் இங்கே தோன்றும்.",
          "Add a medical record": "மருத்துவ பதிவைச் சேர்க்கவும்", "Choose file": "கோப்பைத் தேர்ந்தெடு", "Take photo": "படம் எடுக்கவும்", "Unified Health Timeline": "ஒருங்கிணைந்த உடல்நல காலவரிசை",
          "All Records": "அனைத்து பதிவுகள்", "All records": "அனைத்து பதிவுகள்", "Prescriptions": "மருந்துச் சீட்டுகள்", "Lab Reports": "ஆய்வக அறிக்கைகள்", "Needs Attention": "கவனம் தேவை", "Ask Mr.Doc": "Mr.Doc-ஐ கேளுங்கள்",
          "Upload or view reports": "அறிக்கைகளை பதிவேற்றவும் அல்லது பார்க்கவும்", "View timeline": "காலவரிசையைப் பார்க்கவும்", "Personal details": "தனிப்பட்ட விவரங்கள்", "Edit": "திருத்து",
          "Recorded conditions": "பதிவான நிலைகள்", "Needs attention": "கவனம் தேவை", "Recorded medicines": "பதிவான மருந்துகள்", "Recent records": "சமீபத்திய பதிவுகள்",
          "Health details & progress": "உடல்நல விவரங்கள் மற்றும் முன்னேற்றம்", "Health details": "உடல்நல விவரங்கள்", "Save Profile": "சுயவிவரத்தைச் சேமி", "Records": "பதிவுகள்", "Medicines": "மருந்துகள்", "Out of range": "வரம்புக்கு வெளியே",
          "Appointments": "சந்திப்புகள்", "Reminders": "நினைவூட்டல்கள்", "My Profile": "என் சுயவிவரம்", "Family Profile": "குடும்ப சுயவிவரம்", "Family health records": "குடும்ப மருத்துவ பதிவுகள்", "Cancel": "ரத்து", "Save": "சேமி", "New chat": "புதிய உரையாடல்",
          "Listen Summary": "சுருக்கத்தைக் கேள்", "Quick summary": "சுருக்கம்", "Full details": "முழு விவரங்கள்", "Full walkthrough": "முழு விளக்கம்", "Continue to chat": "உரையாடலுக்குத் தொடரவும்",
          "Spark": "ஸ்பார்க்", "My Clone": "என் குரல்", "Calm": "அமைதி", "Soft": "மென்மை", "Balanced": "சமநிலை", "Energetic": "உற்சாகம்",
          "Slow": "மெதுவாக", "Fast": "வேகமாக", "Notifications enabled on this device": "இந்தச் சாதனத்தில் அறிவிப்புகள் இயக்கப்பட்டுள்ளன",
          "Blocked in browser site settings": "உலாவி அமைப்புகளில் தடுக்கப்பட்டுள்ளது", "Enabled": "இயக்கப்பட்டது", "Blocked": "தடுக்கப்பட்டது", "Allow alerts for saved reminders": "சேமித்த நினைவூட்டல்களுக்கு அறிவிப்புகளை அனுமதிக்கவும்",
        },
      };
      const originalUiText = new WeakMap();
      function applyInterfaceLanguage() {
        document.documentElement.lang = S.lang;
        window.MrDocAssistant?.setLanguage?.(S.lang);
        document.querySelectorAll("[data-i18n]").forEach((node) => {
          const text = tr(node.dataset.i18n);
          if (text) node.textContent = text;
        });
        const dockKeys = { chat: "home", records: "recordsShort", timeline: "timelineShort", routine: "routineShort", watch: "watchNav" };
        document.querySelectorAll("#mobile-bottom-dock .mobile-dock-item").forEach((btn) => {
          const key = dockKeys[btn.dataset.dockPage];
          const labelEl = btn.querySelector(".mobile-dock-label");
          const label = key ? tr(key) : "";
          if (labelEl && label) {
            labelEl.textContent = label;
            btn.setAttribute("aria-label", label);
          }
        });
        document.querySelectorAll(".nav-item[data-page]").forEach((button) => {
          const label = button.querySelector(".nav-label")?.textContent.trim();
          if (label) {
            button.dataset.label = label;
            button.setAttribute("aria-label", label);
          }
        });
        const guidanceLabel = $("#subtle-guide-btn span")?.textContent.trim();
        if (guidanceLabel) {
          $("#subtle-guide-btn").dataset.label = guidanceLabel;
          $("#subtle-guide-btn").setAttribute("aria-label", guidanceLabel);
        }
        const healthLabel = $(".top-my-health-btn .user-meta-single")?.textContent.trim();
        if (healthLabel) {
          $(".top-my-health-btn").dataset.label = healthLabel;
          $(".top-my-health-btn").setAttribute("aria-label", healthLabel);
        }
        const chatsLabel = $(".drawer-chats-sec .sec-label")?.textContent.trim();
        if (chatsLabel) {
          $("#drawer-chats-toggle").dataset.label = chatsLabel;
          $("#drawer-chats-toggle").setAttribute("aria-label", chatsLabel);
        }
        const input = $("#inp");
        const isMobileViewport = window.matchMedia && window.matchMedia("(max-width: 767px)").matches;
        if (input) input.placeholder = isMobileViewport
          ? ({ en: "Ask Mr.Doc…", hi: "मिस्टर डॉक से पूछें…", te: "Mr.Doc ను అడగండి…", ta: "Mr.Doc-இடம் கேளுங்கள்…" })[S.lang] || "Ask Mr.Doc…"
          : ({ en: "Ask Mr.Doc about symptoms or medical records…", hi: "लक्षणों, दवाओं या मेडिकल रिपोर्ट के बारे में पूछें…", te: "లక్షణాలు లేదా వైద్య రికార్డుల గురించి అడగండి…", ta: "அறிகுறிகள் அல்லது மருத்துவ பதிவுகள் பற்றி கேளுங்கள்…" })[S.lang];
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
      const objectValue = (v) => {
        if (!v || typeof v !== "object" || Array.isArray(v)) return {};
        const clean = {};
        for (const [k, val] of Object.entries(v)) {
          if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
          clean[k] = val;
        }
        return clean;
      };
      const stringValue = (v) =>
        typeof v === "string" || typeof v === "number" ? String(v) : "";
      const isSafeRasterDataUrl = (value) =>
        typeof value === "string" &&
        /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(value);
      const isSafeFileDownloadUrl = (value) =>
        typeof value === "string" &&
        /^\/api\/files\/download\?(?:fileId|path)=[A-Za-z0-9._~%-]+$/.test(value);
      const isStoredPhotoUrl = (value) =>
        isSafeRasterDataUrl(value) || isSafeFileDownloadUrl(value);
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
      const keyFindingItems = (v) =>
        (Array.isArray(v) ? v : [])
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            term: stringValue(item.term).slice(0, 160),
            meaning: stringValue(item.meaning).slice(0, 600),
          }))
          .filter((item) => item.term || item.meaning)
          .slice(0, 12);
      function normalizeRecordTranslation(value) {
        return {
          sourceKey: stringValue(value?.sourceKey),
          title: stringValue(value?.title),
          diagnoses: strings(value?.diagnoses),
          followUp: stringValue(value?.followUp),
          summary: stringValue(value?.summary),
          abnormalExplanation: stringValue(value?.abnormalExplanation),
          selfCareTips: strings(value?.selfCareTips),
          doctorQuestions: strings(value?.doctorQuestions),
          keyFindings: keyFindingItems(value?.keyFindings),
          careGiven: strings(value?.careGiven).slice(0, 12),
          medicineSchedules: Array.isArray(value?.medicineSchedules)
            ? Array.from(value.medicineSchedules, stringValue)
            : [],
        };
      }

      function recordTranslationSource(record) {
        return {
          title: record.title || "",
          diagnoses: record.diagnoses || [],
          followUp: record.followUp || "",
          summary: record.summary || "",
          abnormalExplanation: record.abnormalExplanation || "",
          selfCareTips: record.selfCareTips || [],
          doctorQuestions: record.doctorQuestions || [],
          keyFindings: keyFindingItems(record.keyFindings),
          careGiven: strings(record.careGiven).slice(0, 12),
          medicines: (record.medicines || []).slice(0, 20).map((medicine) => ({
            name: medicine.name || "",
            strength: medicine.strength || "",
            dosage: medicine.dosage || "",
            frequency: medicine.frequency || "",
            timing: medicine.timing || "",
            duration: medicine.duration || "",
            instructions: medicine.instructions || "",
          })),
        };
      }

      function currentRecordTranslation(record, language) {
        const translation = record?.translations?.[language];
        if (!translation) return undefined;
        if (isDemo(record) || translation.sourceKey === JSON.stringify(recordTranslationSource(record))) return translation;
        return undefined;
      }
      const demoIds = new Set(["REC-LAB-8921", "REC-RX-3419", "REC-DC-7120"]);
      const isDemo = (record) => !!record.isDemo || demoIds.has(record.id);
      const isUnavailable = (record) =>
        String(record.id).startsWith("REC-FALLBACK-");
      const personalRecords = () =>
        S.records.filter((r) => !isDemo(r) && !isUnavailable(r));
      const medicineReviewFields = {
        name: "Medicine name", strength: "Strength", dosage: "Dose",
        form: "Form", frequency: "Frequency", timing: "Timing",
        duration: "Duration", instructions: "Other instructions",
      };
      function reviewText(english, telugu) {
        return S.lang === "te" ? telugu : english;
      }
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
          "patientWeight",
          "vitalsOrMetrics",
          "followUp",
          "followUpSpeech",
          "date",
          "summary",
          "abnormalExplanation",
          "bodySite",
          "injuryDescription",
          "cause",
          "injuryStartDate",
          "documentedSeverity",
          "doctorSaid",
          "pharmacistSaid",
          "billFileId",
          "routineCreatedAt",
        ])
          record[key] = stringValue(value[key]);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(record.injuryStartDate)) record.injuryStartDate = "";
        if (!["low", "medium", "serious"].includes(record.documentedSeverity)) record.documentedSeverity = "";
        record.recordType ||= "Medical record";
        record.fileUrl = isSafeFileDownloadUrl(value.fileUrl) ? String(value.fileUrl) : "";
        for (const key of ["diagnoses", "selfCareTips", "doctorQuestions", "careGiven"])
          record[key] = strings(value[key]).slice(0, 12);
        record.keyFindings = keyFindingItems(value.keyFindings);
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
              "spokenSchedule",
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
                entry.requiredReviewFields = strings(x.requiredReviewFields).filter((field) => Object.hasOwn(medicineReviewFields, field));
                entry.checkedFields = x.checkedFields && typeof x.checkedFields === "object"
                  ? Object.fromEntries(Object.keys(medicineReviewFields).filter((field) => typeof x.checkedFields[field] === "string").map((field) => [field, x.checkedFields[field]]))
                  : undefined;
                entry.ocrDifferences = Object.fromEntries(Object.keys(medicineReviewFields)
                  .filter((field) => x.ocrDifferences?.[field])
                  .map((field) => [field, {
                    first: stringValue(x.ocrDifferences[field].first),
                    second: stringValue(x.ocrDifferences[field].second),
                  }]));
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
          record.translations[language] = normalizeRecordTranslation(t);
        }
        if (String(record.id).startsWith("REC-OCR-") && record.ocrVersion < 2) {
          record.summary =
            "This upload was analyzed by an older reader and may contain incorrect details. Upload the original again to create a transcription for review.";
          record.diagnoses = [];
          record.keyFindings = [];
          record.careGiven = [];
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
          record.keyFindings = [];
          record.careGiven = [];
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
        const box = $("#app-status");
        if (!box) return;
        clearTimeout(statusTimer);
        $("#status-text").textContent = message;
        const actionBtn = $("#status-action");
        if (actionBtn) {
          if (options.actionLabel && typeof options.onAction === "function") {
            actionBtn.textContent = options.actionLabel;
            actionBtn.hidden = false;
            actionBtn.onclick = () => {
              clearTimeout(statusTimer);
              box.hidden = true;
              actionBtn.hidden = true;
              options.onAction();
            };
          } else {
            actionBtn.hidden = true;
            actionBtn.onclick = null;
          }
        }
        box.classList.toggle("error", error);
        box.classList.toggle("chat-error", Boolean(options.prominent));
        box.hidden = false;
        if (!error)
          statusTimer = setTimeout(() => {
            box.hidden = true;
            if (actionBtn) actionBtn.hidden = true;
          }, options.duration || (options.actionLabel ? 8000 : 5500));
      }
      const recordPreviews = new Map();
      let S;
      let storageWarning = "";
      try {
        const rawCarely = localStorage.getItem("carely");
        const rawGuest = localStorage.getItem("mrdoc_guest_mode") === "1" ? localStorage.getItem("mrdoc_guest_workspace") : null;
        S = objectValue(JSON.parse(rawCarely || rawGuest || "null"));
        if (!rawCarely && rawGuest) localStorage.setItem("carely", rawGuest);
      } catch (_) {
        S = {};
        storageWarning =
          "Saved data could not be read. Changes will stay in this session if browser storage is unavailable.";
      }
      const resolveStoredFileUrl = (value) => {
        const raw = typeof value === "string" ? value.trim() : "";
        if (!isSafeFileDownloadUrl(raw)) return "";
        return apiUrl(raw);
      };

      const DISPLAY_DATE_FMT = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
      const DISPLAY_WEEKDAY_DATE_FMT = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
      function formatDisplayDate(value, { includeWeekday = false } = {}) {
        const text = stringValue(value).trim();
        if (!text) return "";
        const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
        const parsed = isoMatch ? new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 12) : new Date(text);
        if (Number.isNaN(parsed.getTime())) return text;
        return (includeWeekday ? DISPLAY_WEEKDAY_DATE_FMT : DISPLAY_DATE_FMT).format(parsed);
      }
      function formatDisplayTime(value) {
        const text = stringValue(value).trim();
        const m = /^(\d{1,2}):(\d{2})$/.exec(text);
        if (!m) return text;
        const h = Number(m[1]), min = Number(m[2]);
        if (h < 0 || h > 23 || min < 0 || min > 59) return text;
        return new Date(2000, 0, 1, h, min).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
      }
      function formatScheduleFreq(value) {
        const raw = stringValue(value).trim();
        if (!raw) return "";
        const normalized = raw.replace(/[–—]/g, "-").replace(/\s+/g, "");
        const map = {
          "1-0-0": "Once daily · Morning",
          "0-1-0": "Once daily · Afternoon",
          "0-0-1": "Once daily · Night",
          "1-0-1": "Twice daily · Morning & Night",
          "1-1-0": "Twice daily · Morning & Afternoon",
          "0-1-1": "Twice daily · Afternoon & Night",
          "1-1-1": "Three times daily",
          "od": "Once daily",
          "bd": "Twice daily",
          "bid": "Twice daily",
          "tds": "Three times daily",
          "tid": "Three times daily",
          "qid": "Four times daily",
          "hs": "Once daily · Bedtime",
          "sos": "As needed (SOS)",
        };
        return map[normalized.toLowerCase()] || raw;
      }
      const CONDITION_INFO = {
        htn: { label: "Hypertension", full: "Hypertension (high blood pressure)" },
        hypertension: { label: "Hypertension", full: "Hypertension (high blood pressure)" },
        t2dm: { label: "Type 2 Diabetes", full: "Type 2 Diabetes Mellitus" },
        "type 2 diabetes": { label: "Type 2 Diabetes", full: "Type 2 Diabetes Mellitus" },
        "type ii diabetes": { label: "Type 2 Diabetes", full: "Type 2 Diabetes Mellitus" },
        dm: { label: "Diabetes", full: "Diabetes Mellitus" },
        af: { label: "AF", full: "Atrial Fibrillation (irregular heart rhythm)" },
        afib: { label: "AF", full: "Atrial Fibrillation (irregular heart rhythm)" },
        "ckd-4": { label: "CKD-4", full: "Chronic Kidney Disease · Stage 4" },
        "ckd 4": { label: "CKD-4", full: "Chronic Kidney Disease · Stage 4" },
        "ckd stage 4": { label: "CKD-4", full: "Chronic Kidney Disease · Stage 4" },
        gerd: { label: "GERD", full: "Gastroesophageal Reflux Disease (acid reflux)" },
        cad: { label: "CAD", full: "Coronary Artery Disease" },
        copd: { label: "COPD", full: "Chronic Obstructive Pulmonary Disease" },
        uti: { label: "UTI", full: "Urinary Tract Infection" },
        hypothyroidism: { label: "Hypothyroidism", full: "Underactive thyroid gland" },
      };
      function canonicalConditionName(raw) {
        const clean = stringValue(raw).trim();
        if (!clean) return "";
        return CONDITION_INFO[clean.toLowerCase()]?.label || clean;
      }
      function conditionFullName(raw) {
        const clean = stringValue(raw).trim();
        if (!clean) return "";
        return CONDITION_INFO[clean.toLowerCase()]?.full || "";
      }
      function dedupeConditions(list) {
        const seen = new Set();
        const out = [];
        for (const item of Array.isArray(list) ? list : []) {
          const canon = canonicalConditionName(item);
          const key = canon.toLowerCase();
          if (canon && !seen.has(key)) { seen.add(key); out.push(canon); }
        }
        return out;
      }
      function isMedicineLowConfidence(med) {
        if (!med || typeof med !== "object") return false;
        if (med.needsReview) return true;
        if (Number.isFinite(med.ocrConfidence) && med.ocrConfidence < 80) return true;
        return med.userVerified === false && Boolean(stringValue(med.name).trim());
      }
      function recordDuplicateSignature(record) {
        if (!record || typeof record !== "object") return "";
        const facility = stringValue(record.facility).trim().toLowerCase();
        const date = stringValue(record.date).trim().toLowerCase();
        const diags = dedupeConditions(record.diagnoses).map((d) => d.toLowerCase()).sort().join("|");
        const meds = [...new Set((Array.isArray(record.medicines) ? record.medicines : []).map((m) => stringValue(m?.name).trim().toLowerCase()).filter(Boolean))].sort().join("|");
        const title = stringValue(record.title || record.recordType).trim().toLowerCase();
        if (!date && !facility && !diags && !meds) return "";
        return `${facility}::${date}::${diags || title}::${meds}`;
      }
      function findDuplicateRecord(candidate, list = []) {
        if (!candidate || isDemo(candidate)) return null;
        const sig = recordDuplicateSignature(candidate);
        const fileName = stringValue(candidate.fileName).trim().toLowerCase();
        const date = stringValue(candidate.date).trim().toLowerCase();
        for (const existing of Array.isArray(list) ? list : []) {
          if (!existing || isDemo(existing) || existing.id === candidate.id) continue;
          if (sig && recordDuplicateSignature(existing) === sig) return existing;
          if (fileName && date && stringValue(existing.fileName).trim().toLowerCase() === fileName && stringValue(existing.date).trim().toLowerCase() === date) return existing;
        }
        return null;
      }
      function confirmAction({ title = "Confirm action", message = "", confirmLabel = "Remove", cancelLabel = "Cancel" } = {}) {
        return new Promise((resolve) => {
          document.getElementById("action-confirm-overlay")?.remove();
          const overlay = document.createElement("div");
          overlay.id = "action-confirm-overlay";
          overlay.className = "signout-confirm-overlay action-confirm-overlay";
          overlay.innerHTML = `<div class="signout-confirm-card" role="dialog" aria-modal="true" aria-labelledby="action-confirm-title"><h3 id="action-confirm-title">${esc(title)}</h3>${message ? `<p>${esc(message)}</p>` : ""}<div class="signout-confirm-actions"><button type="button" class="signout-cancel-btn">${esc(cancelLabel)}</button><button type="button" class="signout-proceed-btn">${esc(confirmLabel)}</button></div></div>`;
          const cleanup = (accepted) => {
            document.removeEventListener("keydown", onKey);
            overlay.remove();
            resolve(accepted);
          };
          const onKey = (event) => {
            if (event.key === "Escape") { event.preventDefault(); cleanup(false); }
          };
          overlay.querySelector(".signout-cancel-btn").onclick = () => cleanup(false);
          overlay.querySelector(".signout-proceed-btn").onclick = () => cleanup(true);
          overlay.addEventListener("click", (event) => { if (event.target === overlay) cleanup(false); });
          document.addEventListener("keydown", onKey);
          document.body.appendChild(overlay);
          overlay.querySelector(".signout-cancel-btn").focus();
        });
      }

      function hydrateWorkspaceState(raw) {
        const next = objectValue(raw);
        next.chats = (Array.isArray(next.chats) ? next.chats : [])
          .filter((c) => c && typeof c.id === "string")
          .map((c) => ({
            id: c.id,
            title: stringValue(c.title) || "New chat",
            assistantState: window.MrDocAssistantController.normalizeState(c.assistantState),
            msgs: (Array.isArray(c.msgs) ? c.msgs : [])
              .filter((m) => m && typeof m.text === "string")
              .map((m) => ({
                role: m.role === "user" ? "user" : "assistant",
                text: m.text,
                recordId: typeof m.recordId === "string" ? m.recordId : undefined,
                ...(Array.isArray(m.uiCards) && m.uiCards.length ? { uiCards: m.uiCards } : {}),
                ...(Array.isArray(m.attachments) && m.attachments.length
                  ? {
                      attachments: m.attachments
                        .filter((att) => att && typeof att.previewUrl === "string" && isSafeRasterDataUrl(att.previewUrl))
                        .slice(0, 4)
                        .map((att) => ({
                          name: stringValue(att.name) || "photo",
                          mimeType: stringValue(att.mimeType) || "image/jpeg",
                          previewUrl: att.previewUrl,
                        })),
                    }
                  : {}),
              })),
          }));
        next.records = (Array.isArray(next.records) ? next.records : [])
          .map(normalizeRecord)
          .filter(Boolean);
        next.profile = Object.fromEntries(
          Object.entries(objectValue(next.profile)).map(([k, v]) => [
            k,
            stringValue(v),
          ]),
        );
        next.healthItems = (Array.isArray(next.healthItems) ? next.healthItems : [])
          .filter((item) => item && typeof item.id === "string")
          .map((item) => ({
            id: item.id,
            label: stringValue(item.label),
            bodySite: stringValue(item.bodySite),
            cause: stringValue(item.cause),
            startedAt: stringValue(item.startedAt),
            severity: ["low", "medium", "serious"].includes(item.severity) ? item.severity : "medium",
            healed: Boolean(item.healed),
            healedAt: stringValue(item.healedAt),
            recordId: stringValue(item.recordId),
          }));
        next.reminders = (Array.isArray(next.reminders) ? next.reminders : [])
          .filter((item) => item && typeof item.recordId === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(item.time || "") && (item.type === "care" ? typeof item.message === "string" && item.message.trim() : Number.isInteger(item.medicineIndex) && item.medicineIndex >= 0))
          .map((item) => ({ id: stringValue(item.id) || crypto.randomUUID(), type: item.type === "care" ? "care" : "medicine", recordId: item.recordId, medicineIndex: Number.isInteger(item.medicineIndex) ? item.medicineIndex : -1, message: stringValue(item.message), days: Array.isArray(item.days) ? [...new Set(item.days.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))] : [], startDate: /^\d{4}-\d{2}-\d{2}$/.test(item.startDate || "") ? item.startDate : "", endDate: /^\d{4}-\d{2}-\d{2}$/.test(item.endDate || "") ? item.endDate : "", time: item.time, scheduledAt: Number.isFinite(Date.parse(item.scheduledAt || "")) ? item.scheduledAt : "", firedAt: stringValue(item.firedAt), lastFired: stringValue(item.lastFired), takenDates: Array.isArray(item.takenDates) ? [...new Set(item.takenDates.filter((date) => typeof date === "string"))] : [] }));
        next.doseEvents = (Array.isArray(next.doseEvents) ? next.doseEvents : [])
          .filter((ev) => ev && typeof ev === "object" && typeof ev.id === "string" && ev.id)
          .map((ev) => ({
            id: stringValue(ev.id),
            recordId: stringValue(ev.recordId || ev.record_id),
            reminderId: stringValue(ev.reminderId || ev.reminder_id),
            familyMemberId: stringValue(ev.familyMemberId || ev.family_member_id),
            medicineName: stringValue(ev.medicineName || ev.medicine_name) || "Medicine",
            strength: stringValue(ev.strength),
            foodRule: stringValue(ev.foodRule || ev.food_rule),
            slotLabel: ["morning", "afternoon", "evening", "night", "sos"].includes(String(ev.slotLabel || ev.slot_label || "").toLowerCase()) ? String(ev.slotLabel || ev.slot_label).toLowerCase() : "morning",
            scheduledAt: stringValue(ev.scheduledAt || ev.scheduled_at),
            status: ["due", "taken", "snoozed", "missed"].includes(String(ev.status || "").toLowerCase()) ? String(ev.status).toLowerCase() : "due",
            markedAt: stringValue(ev.markedAt || ev.marked_at),
            snoozedUntil: stringValue(ev.snoozedUntil || ev.snoozed_until),
          }));
        if (!next.chats.some((c) => c.id === next.active))
          next.active = next.chats[0]?.id || null;
        if (!["en", "hi", "te", "ta"].includes(next.lang)) next.lang = "en";
        if (!["en", "hi", "te", "ta"].includes(next.voiceLang)) next.voiceLang = ["en", "hi", "te", "ta"].includes(next.lang) ? next.lang : "en";
        delete next.abha;
        next.voice = next.voice !== false;
        next.voiceStyle = ["spark", "clone", "calm"].includes(next.voiceStyle) ? next.voiceStyle : "spark";
        next.voiceEnergy = ["soft", "balanced", "energetic"].includes(next.voiceEnergy) ? next.voiceEnergy : "energetic";
        const parsedPace = Number(next.voicePace);
        next.voicePace = Number.isFinite(parsedPace) && parsedPace >= 0.75 && parsedPace <= 1.35
          ? Math.round(parsedPace * 100) / 100
          : (next.voiceStyle === "calm" ? 0.98 : 1.08);
        next.readerMode = next.readerMode === true;
        next.profileId = stringValue(next.profileId) || crypto.randomUUID();
        next.appointments = (Array.isArray(next.appointments) ? next.appointments : [])
          .filter((item) => item && typeof item.id === "string")
          .map((item) => ({ id: item.id, date: stringValue(item.date), time: stringValue(item.time), clinician: stringValue(item.clinician), facility: stringValue(item.facility), clinicEmail: stringValue(item.clinicEmail), tests: stringValue(item.tests), notes: stringValue(item.notes), emailStatus: stringValue(item.emailStatus), emailSubjectTag: stringValue(item.emailSubjectTag), emailSentAt: stringValue(item.emailSentAt), confirmationNote: stringValue(item.confirmationNote), reminderMinutes: [0,60,120].includes(item.reminderMinutes) ? item.reminderMinutes : 0, reminderFiredAt: stringValue(item.reminderFiredAt) }));
        next.familyRole = ["father", "mother", "son", "daughter", "custom"].includes(stringValue(next.familyRole)) ? stringValue(next.familyRole) : "";
        next.familyCustomName = stringValue(next.familyCustomName);
        next.familySelfName = stringValue(next.familySelfName) || stringValue(next.profile?.name);
        next.familySelfAge = stringValue(next.familySelfAge);
        next.familySelfPhoto = isStoredPhotoUrl(next.familySelfPhoto) ? next.familySelfPhoto.slice(0, 500000) : "";
        next.familyMembers = (Array.isArray(next.familyMembers) ? next.familyMembers : [])
          .filter((item) => item && typeof item.id === "string" && typeof item.relation === "string")
          .filter((item, index, list) => list.findIndex((other) => other.relation === item.relation) === index)
          .map((item) => ({ id: item.id, relation: item.relation, name: stringValue(item.name), age: stringValue(item.age), photo: isStoredPhotoUrl(item.photo) ? item.photo.slice(0, 500000) : "", records: (Array.isArray(item.records) ? item.records : []).map(normalizeRecord).filter(Boolean) }));
        next.familySelectedMemberId = stringValue(next.familySelectedMemberId);
        if (!next.familyMembers.some((member) => member.id === next.familySelectedMemberId)) next.familySelectedMemberId = next.familyMembers[0]?.id || "";
        next.watchConnected = next.watchConnected === true;
        next.watchData = window.MrDocHealthConnect?.normalizeWatchData
          ? window.MrDocHealthConnect.normalizeWatchData(next.watchData)
          : (next.watchData && typeof next.watchData === "object" ? next.watchData : null);
        next.operationReceipts = Array.isArray(next.operationReceipts) ? next.operationReceipts.filter(id => typeof id === "string").slice(-100) : [];
        return next;
      }

      S = hydrateWorkspaceState(S);
      document.body.classList.toggle("reader-mode", S.readerMode);
      let cloudAuth = null;
      window.mrdocCsrfToken = "";
      let cloudSaveTimer = 0;
      let cloudSavePromise = null;
      let cloudSaveQueued = false;
      let accountReady = Promise.resolve();
      let workspaceSyncStatus = "local";
      let accountConflict = false;
      const ACCOUNT_CONFLICT_MSG = "The signed-in account changed in another tab. Reload before saving; your on-device changes have been preserved.";
      function flagAccountConflict(message = ACCOUNT_CONFLICT_MSG) {
        if (accountConflict) return;
        accountConflict = true;
        clearTimeout(cloudSaveTimer);
        setWorkspaceSyncStatus("error");
        notify(message, true);
      }
      function checkCrossTabAccountState() {
        if (!cloudAuth) return false;
        const storedAccount = localStorage.getItem("mrdoc_account_id");
        const signedOut = localStorage.getItem("mrdoc_has_signed_out") === "1";
        if (signedOut || (storedAccount && storedAccount !== cloudAuth.user.id)) {
          flagAccountConflict();
          return true;
        }
        return false;
      }
      window.addEventListener("mrdoc:account-session", event => {
        const session = event.detail;
        if (session && (!cloudAuth || cloudAuth.user.id === session.user.id)) cloudAuth = session;
        window.mrdocCsrfToken = cloudAuth?.csrfToken || "";
      });
      window.addEventListener("mrdoc:account-conflict", () => flagAccountConflict());
      window.addEventListener("storage", event => {
        if (!cloudAuth) return;
        if (event.key === "mrdoc_has_signed_out" && event.newValue === "1") flagAccountConflict();
        if (event.key === "mrdoc_account_id" && event.newValue && event.newValue !== cloudAuth.user.id) flagAccountConflict();
      });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") checkCrossTabAccountState();
      });
      function setWorkspaceSyncStatus(status) {
        if (status === workspaceSyncStatus) return;
        workspaceSyncStatus = status;
        window.dispatchEvent(new CustomEvent("mrdoc:sync-status", { detail: status }));
        window.MrDocAssistant?.render();
      }

      function normalizeCloudTimestamp(value) {
        const raw = String(value || "").trim();
        if (!raw) return "";
        return raw
          .replace(/Z$/i, "+00:00")
          .replace(/([+-]\d{2}):?(\d{2})$/, "$1:$2")
          .replace(/(\.\d*?[1-9])0+([+-]\d{2}:\d{2})$/, "$1$2")
          .replace(/\.0+([+-]\d{2}:\d{2})$/, "$1");
      }
      function sameCloudTimestamp(a, b) {
        const na = normalizeCloudTimestamp(a);
        const nb = normalizeCloudTimestamp(b);
        return Boolean(na && nb && na === nb);
      }
      function canonicalJsonValue(value) {
        if (Array.isArray(value)) return value.map(canonicalJsonValue);
        if (value && typeof value === "object") {
          return Object.keys(value)
            .sort()
            .reduce((acc, key) => {
              if (value[key] !== undefined) acc[key] = canonicalJsonValue(value[key]);
              return acc;
            }, {});
        }
        return value;
      }
      function canonicalWorkspaceEqual(a, b) {
        if (!a || !b) return false;
        try {
          return JSON.stringify(canonicalJsonValue(a)) === JSON.stringify(canonicalJsonValue(b));
        } catch (_) {
          return false;
        }
      }
      function meaningfulWorkspaceSnapshot(state) {
        if (!state || typeof state !== "object") return null;
        const copy = canonicalJsonValue(state);
        delete copy.profileId;
        delete copy.active;
        delete copy.curRecord;
        delete copy.firstVisitWelcome;
        delete copy.operationReceipts;
        if (copy.profile && typeof copy.profile === "object") {
          delete copy.profile.name;
        }
        delete copy.familySelfName;
        if (Array.isArray(copy.chats)) {
          copy.chats = copy.chats.filter((chat) =>
            (Array.isArray(chat?.msgs) && chat.msgs.length > 0) ||
            (Array.isArray(chat?.assistantState?.drafts) && chat.assistantState.drafts.length > 0)
          );
        }
        return canonicalJsonValue(copy);
      }
      function workspaceMeaningfullyEqual(a, b) {
        if (!a || !b) return false;
        if (canonicalWorkspaceEqual(a, b)) return true;
        try {
          return JSON.stringify(meaningfulWorkspaceSnapshot(a)) === JSON.stringify(meaningfulWorkspaceSnapshot(b));
        } catch (_) {
          return false;
        }
      }
      function reloadLatestCloudWorkspace() {
        try {
          localStorage.setItem("mrdoc_cloud_dirty", "0");
          localStorage.removeItem("mrdoc_cloud_updated_at");
        } catch (_) {}
        window.location.reload();
      }
      function syncAccountWorkspace(options = {}) {
        if (!cloudAuth) return Promise.resolve(false);
        if (checkCrossTabAccountState()) return Promise.resolve(false);
        if (cloudSavePromise) { cloudSaveQueued = true; return cloudSavePromise; }
        cloudSavePromise = (async () => {
          setWorkspaceSyncStatus("syncing");
          do {
            cloudSaveQueued = false;
            const snapshot = JSON.stringify(S);
            if (snapshot.length > 8 * 1024 * 1024) {
              notify("This workspace is too large to sync to your account. Download a backup and reduce stored chat or report data.", true);
              return false;
            }
            try {
              const postWorkspace = async (expectedUpdatedAt, force = false) => {
                const response = await window.MrDocAccount.fetch("/api/account/data", {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "X-CSRF-Token": cloudAuth.csrfToken },
                  credentials: "same-origin",
                  body: JSON.stringify({ data: JSON.parse(snapshot), ...(expectedUpdatedAt ? { expectedUpdatedAt } : {}), ...(force ? { force: true } : {}) }),
                });
                const result = await response.json();
                return { response, result };
              };
              const initialExpected = options.force ? "" : (localStorage.getItem("mrdoc_cloud_updated_at") || "");
              let { response, result } = await postWorkspace(initialExpected, Boolean(options.force));
              if (response.status === 409 && !options.force) {
                const latestResp = await window.MrDocAccount.fetch("/api/account/data", { credentials: "same-origin", cache: "no-store" });
                const latestJson = await latestResp.json().catch(() => null);
                const latestRemote = latestJson?.success && latestJson?.data && typeof latestJson.data === "object"
                  ? hydrateWorkspaceState(latestJson.data)
                  : null;
                if (latestRemote && workspaceMeaningfullyEqual(latestRemote, S)) {
                  const latestTs = latestJson.updatedAt || "";
                  if (latestTs) localStorage.setItem("mrdoc_cloud_updated_at", latestTs);
                  else localStorage.removeItem("mrdoc_cloud_updated_at");
                  if (canonicalWorkspaceEqual(latestRemote, S)) {
                    if (localStorage.getItem("carely") === snapshot) localStorage.setItem("mrdoc_cloud_dirty", "0");
                    continue;
                  }
                  ({ response, result } = await postWorkspace(latestTs, false));
                }
              }
              if (response.status === 409) {
                const err = new Error(result.error || "Newer changes were saved in another tab or device. Reload before syncing so newer records are not lost.");
                err.isConflict = true;
                throw err;
              }
              if (!response.ok || !result.success) throw new Error(result.error || "Your workspace could not be synced.");
              if (localStorage.getItem("carely") === snapshot) {
                localStorage.setItem("mrdoc_cloud_dirty", "0");
                if (result.updatedAt) localStorage.setItem("mrdoc_cloud_updated_at", result.updatedAt);
              }
            } catch (error) {
              setWorkspaceSyncStatus("error");
              if (error?.name !== "AbortError") {
                notify(
                  `${error.message || "Account sync failed."} Your latest changes remain on this device.`,
                  true,
                  error?.isConflict ? { actionLabel: "Reload", onAction: reloadLatestCloudWorkspace } : {},
                );
              }
              return false;
            }
          } while (cloudSaveQueued);
          setWorkspaceSyncStatus("synced");
          return true;
        })().finally(() => { cloudSavePromise = null; });
        return cloudSavePromise;
      }

      function queueAccountSync() {
        if (!cloudAuth) return;
        if (checkCrossTabAccountState()) return;
        setWorkspaceSyncStatus("syncing");
        try { localStorage.setItem("mrdoc_cloud_dirty", "1"); } catch (_) {}
        clearTimeout(cloudSaveTimer);
        cloudSaveTimer = setTimeout(syncAccountWorkspace, 700);
      }

      async function uploadAvatarToStorage(blob, purpose, familyMemberId = "") {
        if (!cloudAuth) return "";
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        const resp = await requestJson("/api/files/upload", {
          fileName: `${purpose}-${Date.now()}.jpg`,
          mimeType: "image/jpeg",
          data: base64,
          bucketId: "profile-avatars",
          purpose,
          familyMemberId,
        });
        return resp?.file?.download_url || "";
      }

      const save = () => {
        try {
          const serialized = JSON.stringify(S);
          localStorage.setItem("carely", serialized);
          if (!cloudAuth && localStorage.getItem("mrdoc_guest_mode") === "1") {
            localStorage.setItem("mrdoc_guest_workspace", serialized);
          }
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

      const appActions = window.MrDocAppActions.create({
        getState: () => S,
        replaceState: previous => { Object.keys(S).forEach(key => delete S[key]); Object.assign(S, previous); },
        persist: save,
      });
      const workspaceRecord = id => window.MrDocAppActions.records(S).find(record => record.id === id);

      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const bd = $("#bd"),
        hd = $("#hd");

      for (const [k, v] of Object.entries(IMG.b)) {
        if (bd.querySelector(`img[data-k="${k}"]`)) continue;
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
        if (hd.querySelector(`img[data-k="${k}"]`)) continue;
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
        if ($("#sb")) $("#sb").dataset.mode = e.m;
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
            if (!voiceMeterActive) showH(H[n++ % H.length]);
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
        if (k === "listen") {
          const gl = () => {
            gestT = setTimeout(() => {
              if (cur0 === "listen") {
                showB("b_open");
                gestT = setTimeout(() => {
                  if (cur0 === "listen") showB("b_left");
                  gl();
                }, 1400);
              } else gl();
            }, 4500 + Math.random() * 2500);
          };
          gl();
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
        resetAssistantTransientUi();
        const c = { id: crypto.randomUUID(), title: "New chat", msgs: [] };
        S.chats.unshift(c);
        S.active = c.id;
        save();
        renderChat();
        renderDrawerChats();
        $("#inp").focus();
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
        ]) {
          if (p[k]) o.push(l + ": " + p[k]);
        }
        if (S.records && S.records.length > 0) {
          const recSummaries = personalRecords()
            .slice(0, 3)
            .map(
              (r) => {
                const confirmedMedicines = (r.medicines || []).filter((medicine) => r.medicinesConfirmed && medicine.userVerified && !medicine.needsReview).map((medicine) => [medicine.name, medicineInstruction(medicine)].filter(Boolean).join(" · "));
                const labs = (r.labTests || []).filter((test) => !test.needsReview).slice(0, 8).map((test) => `${test.test}: ${test.value} ${test.unit || ""} ${test.status || ""}`.trim());
                return `${r.recordType} (${r.date}): conditions explicitly written: ${r.diagnoses.join(", ") || "none"}; confirmed medicines and instructions: ${confirmedMedicines.join(" | ") || "none"}; recorded tests: ${labs.join(" | ") || "none"}${r.patientAge ? "; age printed in record: " + r.patientAge : ""}${r.patientGender ? "; sex printed in record: " + r.patientGender : ""}`;
              },
            );
          o.push("Analyzed Records: " + recSummaries.join(" | "));
        }
        return o.join("; ") || "none provided";
      }

      const RECORD_CARD_I18N = {
        en: {
          demoPrefix: "Demo · ",
          summaryHeading: "What this document says",
          findingsHeading: "Key terms & findings explained",
          careGivenHeading: "Treatment & care already noted",
          medicinesHeading: "Medicines & schedule",
          labsHeading: "Test results",
          followUpHeading: "Follow-up",
          careFocusHeading: "Next steps & guidance",
          questionsHeading: "Questions for your doctor",
          openFullBtn: "Open full explanation",
          viewRecordsBtn: "View in Records",
          healthDetailsBtn: "Health progress",
          listenBtn: "Listen",
          remindMeBtn: "Remind me",
          needsReviewBtn: "Review unclear details",
          needsReviewBadge: "Needs review",
          needsConfirmBadge: "Needs confirmation",
          severitySerious: "Serious · stated in record",
          severityModerate: "Moderate · stated in record",
          severityMild: "Mild · stated in record",
          severityNotStated: "Severity not stated in record",
          reviewConfirmNote: "A few details need confirmation against the original upload.",
          patientLabel: "Patient",
          vitalsLabel: "Recorded details",
          scheduleMissing: "Schedule unclear in image",
          translatingHint: "Updating this explanation into your selected language…",
        },
        hi: {
          demoPrefix: "डेमो · ",
          summaryHeading: "इस रिपोर्ट में क्या लिखा है",
          findingsHeading: "मुख्य बातें और सरल मतलब",
          careGivenHeading: "पहले से दिया गया या जारी इलाज",
          medicinesHeading: "दवाएँ और लेने का समय",
          labsHeading: "जाँच के नतीजे",
          followUpHeading: "अगली जाँच",
          careFocusHeading: "आगे के ज़रूरी कदम",
          questionsHeading: "डॉक्टर से पूछने के सवाल",
          openFullBtn: "पूरा विवरण देखें",
          viewRecordsBtn: "रिकॉर्ड में देखें",
          healthDetailsBtn: "सेहत की प्रगति",
          listenBtn: "सुनें",
          remindMeBtn: "याद दिलाएँ",
          needsReviewBtn: "अस्पष्ट विवरण जाँचें",
          needsReviewBadge: "जाँच ज़रूरी",
          needsConfirmBadge: "पुष्टि ज़रूरी",
          severitySerious: "गंभीर · रिपोर्ट में लिखा है",
          severityModerate: "मध्यम · रिपोर्ट में लिखा है",
          severityMild: "हल्का · रिपोर्ट में लिखा है",
          severityNotStated: "रिपोर्ट में गंभीरता नहीं लिखी है",
          reviewConfirmNote: "कुछ विवरणों को मूल दस्तावेज़ से मिलाकर जाँचना ज़रूरी है।",
          patientLabel: "मरीज़",
          vitalsLabel: "दर्ज विवरण",
          scheduleMissing: "समय साफ़ नहीं दिख रहा",
          translatingHint: "आपकी चुनी भाषा में विवरण तैयार हो रहा है…",
        },
        te: {
          demoPrefix: "నమూనా · ",
          summaryHeading: "ఈ రిపోర్టులో ఏముంది",
          findingsHeading: "ముఖ్య అంశాలు & సులభమైన అర్థం",
          careGivenHeading: "ఇప్పటికే చేసిన చికిత్స / సంరక్షణ",
          medicinesHeading: "మందులు & వేసుకునే సమయం",
          labsHeading: "పరీక్ష ఫలితాలు",
          followUpHeading: "తదుపరి సందర్శన",
          careFocusHeading: "తదుపరి సూచనలు & జాగ్రత్తలు",
          questionsHeading: "డాక్టర్‌ను అడగవలసిన ప్రశ్నలు",
          openFullBtn: "పూర్తి వివరణ చూడండి",
          viewRecordsBtn: "రికార్డులలో చూడండి",
          healthDetailsBtn: "ఆరోగ్య పురోగతి",
          listenBtn: "వినండి",
          remindMeBtn: "జ్ఞాపిక పెట్టండి",
          needsReviewBtn: "అస్పష్ట వివరాలను సరిచూడండి",
          needsReviewBadge: "సరిచూడాలి",
          needsConfirmBadge: "నిర్ధారణ అవసరం",
          severitySerious: "తీవ్రమైనది · రికార్డులో పేర్కొన్నారు",
          severityModerate: "మధ్యస్థం · రికార్డులో పేర్కొన్నారు",
          severityMild: "తేలికపాటి · రికార్డులో పేర్కొన్నారు",
          severityNotStated: "తీవ్రత రికార్డులో రాయలేదు",
          reviewConfirmNote: "కొన్ని వివరాలను అసలు పత్రంతో సరిచూడాలి.",
          patientLabel: "రోగి",
          vitalsLabel: "నమోదు చేసిన వివరాలు",
          scheduleMissing: "సమయం స్పష్టంగా లేదు",
          translatingHint: "మీరు ఎంచుకున్న భాషలో వివరణ సిద్ధమవుతోంది…",
        },
        ta: {
          demoPrefix: "மாதிரி · ",
          summaryHeading: "இந்த அறிக்கையில் உள்ளவை",
          findingsHeading: "முக்கிய விவரங்கள் & எளிய விளக்கம்",
          careGivenHeading: "ஏற்கனவே அளிக்கப்பட்ட சிகிச்சை",
          medicinesHeading: "மருந்துகள் & நேரம்",
          labsHeading: "பரிசோதனை முடிவுகள்",
          followUpHeading: "மறுபரிசோதனை",
          careFocusHeading: "அடுத்த படிகள் & ஆலோசனைகள்",
          questionsHeading: "மருத்துவரிடம் கேட்க வேண்டிய கேள்விகள்",
          openFullBtn: "முழு விளக்கத்தைப் பார்க்கவும்",
          viewRecordsBtn: "பதிவுகளில் பார்க்கவும்",
          healthDetailsBtn: "உடல்நல முன்னேற்றம்",
          listenBtn: "கேள்",
          remindMeBtn: "நினைவூட்டு",
          needsReviewBtn: "தெளிவற்ற விவரங்களைச் சரிபார்க்கவும்",
          needsReviewBadge: "சரிபார்க்கவும்",
          needsConfirmBadge: "உறுதிப்படுத்தல் தேவை",
          severitySerious: "தீவிரமானது · பதிவில் உள்ளது",
          severityModerate: "மிதமானது · பதிவில் உள்ளது",
          severityMild: "லேசானது · பதிவில் உள்ளது",
          severityNotStated: "தீவிரத்தன்மை பதிவில் குறிப்பிடப்படவில்லை",
          reviewConfirmNote: "சில விவரங்களை அசல் ஆவணத்துடன் சரிபார்க்க வேண்டும்.",
          patientLabel: "நோயாளி",
          vitalsLabel: "பதிவான விவரங்கள்",
          scheduleMissing: "நேரம் தெளிவாக இல்லை",
          translatingHint: "நீங்கள் தேர்ந்தெடுத்த மொழியில் விளக்கம் தயாராகிறது…",
        },
      };

      const CLINICAL_GLOSSARY_I18N = [
        {
          match: /\bmod[s]?\b|multiple organ dysfunction/i,
          en: "Multi-Organ Dysfunction Syndrome — means more than one vital organ is under heavy stress and needs close hospital or ICU support.",
          hi: "मल्टी-ऑर्गन डिसफंक्शन सिंड्रोम — इसका मतलब है कि एक से ज़्यादा ज़रूरी अंगों पर दबाव है और उन्हें आईसीयू में नज़दीकी देखभाल की ज़रूरत है।",
          te: "మల్టీ-ఆర్గాన్ డిస్ఫంక్షన్ సిండ్రోమ్ — ఒకటి కంటే ఎక్కువ ముఖ్య అవయవాలకు ఐసీయూలో దగ్గరి పర్యవేక్షణ మరియు సహాయం అవసరం అని అర్థం.",
          ta: "பல உறுப்பு செயலிழப்பு நிலை — ஒன்றுக்கும் மேற்பட்ட முக்கிய உறுப்புகளுக்கு தீவிர சிகிச்சைப் பிரிவில் நெருக்கமான கண்காணிப்பு தேவை என்பதைக் குறிக்கிறது.",
        },
        {
          match: /\bsepsis\b|septic shock/i,
          en: "A serious body-wide reaction to an infection that requires urgent hospital monitoring and treatment.",
          hi: "संक्रमण के कारण शरीर में होने वाली एक गंभीर प्रतिक्रिया, जिसके लिए अस्पताल में तुरंत इलाज और निगरानी की ज़रूरत होती है।",
          te: "ఇన్ఫెక్షన్ వల్ల శరీరం మొత్తం స్పందించే తీవ్రమైన పరిస్థితి; దీనికి ఆసుపత్రిలో తక్షణ చికిత్స మరియు పర్యవేక్షణ అవసరం.",
          ta: "தொற்றுநோயால் உடலில் ஏற்படும் தீவிர எதிர்வினை; இதற்கு மருத்துவமனையில் உடனடி சிகிச்சையும் கண்காணிப்பும் தேவை.",
        },
        {
          match: /\bliver abscess\b/i,
          en: "A pocket of infection or pus inside the liver that doctors treat with antibiotics or drainage.",
          hi: "लिवर के अंदर संक्रमण या मवाद की थैली, जिसका इलाज डॉक्टर दवाओं या निकासी से करते हैं।",
          te: "కాలేయంలో చీము లేదా ఇన్ఫెక్షన్ గడ్డ చేరడం; దీనికి వైద్యులు యాంటీబయాటిక్స్ లేదా డ్రైనేజ్ ద్వారా చికిత్స చేస్తారు.",
          ta: "கல்லீரலில் ஏற்படும் தொற்று அல்லது சீழ் கட்டி; இதற்கு மருத்துவர்கள் மருந்துகள் அல்லது வடிகால் மூலம் சிகிச்சை அளிக்கிறார்கள்.",
        },
        {
          match: /\bhba1c\b|glycated hemoglobin/i,
          en: "Shows your average blood sugar level over roughly the past 2–3 months.",
          hi: "पिछले लगभग 2–3 महीनों के औसत ब्लड शुगर स्तर को दिखाता है।",
          te: "గత 2–3 నెలల సగటు రక్తపు చక్కెర స్థాయిని చూపిస్తుంది.",
          ta: "கடந்த 2–3 மாதங்களின் சராசரி இரத்த சர்க்கரை அளவைக் காட்டுகிறது.",
        },
        {
          match: /\begfr\b|creatinine/i,
          en: "Indicates how well your kidneys are filtering waste from the blood.",
          hi: "दिखाता है कि आपकी किडनी खून से गंदगी को कितनी अच्छी तरह छान रही है।",
          te: "మీ మూత్రపిండాలు రక్తాన్ని ఎంత బాగా శుభ్రం చేస్తున్నాయో తెలుపుతుంది.",
          ta: "உங்கள் சிறுநீரகங்கள் இரத்தத்தை எவ்வளவு நன்றாக வடிகட்டுகின்றன என்பதைக் காட்டுகிறது.",
        },
        {
          match: /\b(?:tsh|thyroid)\b/i,
          en: "Measures thyroid hormone balance, which helps regulate energy and metabolism.",
          hi: "थायरॉयड हार्मोन के संतुलन को मापता है, जो शरीर की ऊर्जा को नियंत्रित करता है।",
          te: "శరీర శక్తి మరియు జీవక్రియలను నియంత్రించే థైరాయిడ్ హార్మోన్ స్థాయిని చూపిస్తుంది.",
          ta: "உடலின் ஆற்றலையும் வளர்சிதை மாற்றத்தையும் கட்டுப்படுத்தும் தைராய்டு ஹார்மோன் அளவைக் காட்டுகிறது.",
        },
        {
          match: /\bpleural effusion\b/i,
          en: "Extra fluid collected in the space around the lungs.",
          hi: "फेफड़ों के चारों ओर की जगह में अतिरिक्त तरल जमा होना।",
          te: "ఊపిరితిత్తుల చుట్టూ అదనపు నీరు చేరడం.",
          ta: "நுரையீரலைச் சுற்றியுள்ள பகுதியில் அதிகப்படியான திரவம் சேருதல்.",
        },
      ];

      function explainClinicalTermFallback(term, lang = "en") {
        const clean = String(term || "").trim();
        if (!clean) return "";
        const entry = CLINICAL_GLOSSARY_I18N.find((item) => item.match.test(clean));
        if (!entry) return "";
        return entry[lang] || entry.en;
      }

      function isAcuteInpatientReport(record) {
        const hay = [
          record?.recordType,
          record?.title,
          record?.summary,
          record?.vitalsOrMetrics,
          ...(record?.careGiven || []),
        ].filter(Boolean).join(" ");
        return /\b(?:icu|intensive care|inpatient|admitted|admission note|medical certificate|currently admitted|ip\s*(?:no|number))\b/i.test(hay);
      }

      function buildDisplayKeyFindings(record, translation, lang) {
        const trFindings = Array.isArray(translation?.keyFindings) && translation.keyFindings.length
          ? translation.keyFindings
          : [];
        const baseFindings = trFindings.length
          ? trFindings
          : (Array.isArray(record?.keyFindings) ? record.keyFindings : []);
        if (baseFindings.length) return baseFindings;
        const diagList = dedupeConditions(
          Array.isArray(translation?.diagnoses) && translation.diagnoses.length
            ? translation.diagnoses
            : (record?.diagnoses || []),
        );
        return diagList.map((term) => ({
          term,
          meaning: explainClinicalTermFallback(term, lang),
        }));
      }

      function buildRecordSpeechText(record, lang) {
        if (!record) return "";
        const tr = currentRecordTranslation(record, lang) || {};
        const t = htmlData(tr);
        const ui = RECORD_CARD_I18N[lang] || RECORD_CARD_I18N.en;
        const titleText = tr.title || record.title || record.recordType || "";
        const summaryText = tr.summary || record.summary || "";
        const abnormalText = tr.abnormalExplanation || record.abnormalExplanation || "";
        const findings = buildDisplayKeyFindings(record, tr, lang)
          .map((item) => (item.meaning ? `${item.term}: ${item.meaning}` : item.term))
          .filter(Boolean);
        const careList = (Array.isArray(tr.careGiven) && tr.careGiven.length ? tr.careGiven : (record.careGiven || [])).filter(Boolean);
        const followUpText = tr.followUp || record.followUp || "";
        const parts = [
          titleText,
          summaryText,
          abnormalText,
          findings.length ? `${ui.findingsHeading}: ${findings.join(". ")}` : "",
          careList.length ? `${ui.careGivenHeading}: ${careList.join(". ")}` : "",
          followUpText ? `${ui.followUpHeading}: ${followUpText}` : "",
        ].filter(Boolean);
        return parts.join(". ");
      }

      function recordCard(record) {
        const lang = typeof activeVoiceLang === "function" ? activeVoiceLang() : (S.lang || "en");
        const ui = RECORD_CARD_I18N[lang] || RECORD_CARD_I18N.en;
        const tr = currentRecordTranslation(record, lang) || {};
        const box = document.createElement("div");
        box.className = "chat-rec chat-rec-details";

        if (record.recordType) {
          const typeTag = document.createElement("span");
          typeTag.className = "chat-rec-type";
          typeTag.textContent = record.recordType;
          box.append(typeTag);
        }

        const title = document.createElement("strong");
        title.className = "chat-rec-title";
        title.textContent =
          (isDemo(record) ? ui.demoPrefix : "") +
          (tr.title || record.title || record.recordType || "Medical report");
        box.append(title);

        const patientTag = [
          record.patientName ? `${ui.patientLabel}: ${record.patientName}` : "",
          [record.patientAge, record.patientGender].filter(Boolean).join(" / "),
        ].filter(Boolean).join(" · ");
        const metaText = [record.facility, record.doctorName, formatDisplayDate(record.date), patientTag]
          .filter(Boolean)
          .join(" • ");
        if (metaText) {
          const meta = document.createElement("div");
          meta.className = "chat-rec-meta";
          meta.textContent = metaText;
          box.append(meta);
        }

        if (record.vitalsOrMetrics) {
          const vitalsEl = document.createElement("div");
          vitalsEl.className = "chat-rec-vitals";
          vitalsEl.textContent = `${ui.vitalsLabel}: ${record.vitalsOrMetrics}`;
          box.append(vitalsEl);
        }

        const fullSummary = (tr.summary || record.summary || "").trim();
        const abnormalText = (tr.abnormalExplanation || record.abnormalExplanation || "").trim();
        if (fullSummary || abnormalText) {
          const sumWrap = document.createElement("section");
          sumWrap.className = "chat-rec-section chat-rec-summary-wrap";
          const sumHeading = document.createElement("b");
          sumHeading.textContent = ui.summaryHeading;
          sumWrap.append(sumHeading);
          if (fullSummary) {
            const summary = document.createElement("p");
            summary.className = "chat-rec-summary";
            summary.textContent = fullSummary;
            sumWrap.append(summary);
          }
          if (abnormalText && abnormalText !== fullSummary) {
            const abn = document.createElement("p");
            abn.className = "chat-rec-summary";
            abn.textContent = abnormalText;
            sumWrap.append(abn);
          }
          box.append(sumWrap);
        }

        const findings = buildDisplayKeyFindings(record, tr, lang);
        if (findings.length) {
          const findingsWrap = document.createElement("section");
          findingsWrap.className = "chat-rec-section chat-rec-findings";
          const heading = document.createElement("b");
          heading.textContent = ui.findingsHeading;
          findingsWrap.append(heading);
          const list = document.createElement("div");
          list.className = "chat-rec-findings-list";
          findings.forEach((item) => {
            const row = document.createElement("div");
            row.className = "chat-rec-finding-item";
            const termEl = document.createElement("strong");
            termEl.textContent = item.term || "";
            row.append(termEl);
            if (item.meaning) {
              const meaningEl = document.createElement("span");
              meaningEl.textContent = item.meaning;
              row.append(meaningEl);
            }
            list.append(row);
          });
          findingsWrap.append(list);
          box.append(findingsWrap);
        } else if (record.injuryDescription) {
          const injury = document.createElement("p");
          injury.className = "chat-rec-diagnoses";
          injury.textContent = record.injuryDescription;
          box.append(injury);
        }

        if (record.documentedSeverity && ["low", "medium", "serious"].includes(record.documentedSeverity)) {
          const severity = document.createElement("span");
          severity.className = `severity-pill severity-${record.documentedSeverity}`;
          severity.textContent = record.documentedSeverity === "serious"
            ? ui.severitySerious
            : (record.documentedSeverity === "medium" ? ui.severityModerate : ui.severityMild);
          box.append(severity);
        } else if (record.injuryDescription || record.diagnoses?.length || findings.length) {
          const severity = document.createElement("span");
          severity.className = "severity-pill severity-not-stated";
          severity.textContent = ui.severityNotStated;
          box.append(severity);
        }

        const careGivenList = (Array.isArray(tr.careGiven) && tr.careGiven.length ? tr.careGiven : (record.careGiven || [])).filter(Boolean);
        if (careGivenList.length) {
          const careDone = document.createElement("section");
          careDone.className = "chat-rec-section chat-rec-care-given";
          const heading = document.createElement("b");
          heading.textContent = ui.careGivenHeading;
          careDone.append(heading);
          const ul = document.createElement("ul");
          careGivenList.forEach((itemText) => {
            const li = document.createElement("li");
            li.textContent = itemText;
            ul.append(li);
          });
          careDone.append(ul);
          box.append(careDone);
        }

        if (Array.isArray(record.medicines) && record.medicines.length) {
          const medsWrap = document.createElement("section");
          medsWrap.className = "chat-rec-section";
          const heading = document.createElement("b");
          heading.textContent = `${ui.medicinesHeading} (${record.medicines.length})`;
          medsWrap.append(heading);
          const grid = document.createElement("div");
          grid.className = "chat-rec-medicines";
          const medSchedules = Array.isArray(tr.medicineSchedules) ? tr.medicineSchedules : [];
          record.medicines.forEach((m, idx) => {
            const card = document.createElement("div");
            card.className = "chat-rec-medicine";
            const head = document.createElement("strong");
            head.textContent = [m.name || "Medicine", m.strength || m.dosage].filter(Boolean).join(" · ");
            card.append(head);
            const rawSched = [m.frequency, m.timing, m.duration, m.instructions].filter(Boolean).join(" · ");
            const translatedSched = typeof cleanMedicineSchedule === "function" ? cleanMedicineSchedule(medSchedules[idx], m) : "";
            const schedText = (lang !== "en" && translatedSched) ? translatedSched : (m.spokenSchedule || rawSched || ui.scheduleMissing);
            const schedEl = document.createElement("div");
            schedEl.textContent = schedText;
            card.append(schedEl);
            if (m.needsReview) {
              const rev = document.createElement("div");
              rev.className = "chat-rec-review";
              rev.textContent = ui.needsReviewBadge;
              card.append(rev);
            }
            grid.append(card);
          });
          medsWrap.append(grid);
          box.append(medsWrap);
        }

        if (Array.isArray(record.labTests) && record.labTests.length) {
          const labsWrap = document.createElement("section");
          labsWrap.className = "chat-rec-section";
          const heading = document.createElement("b");
          heading.textContent = `${ui.labsHeading} (${record.labTests.length})`;
          labsWrap.append(heading);
          const list = document.createElement("div");
          list.className = "chat-rec-tests";
          record.labTests.forEach((ts) => {
            const row = document.createElement("div");
            row.className = "chat-rec-test-row";
            const valPart = [ts.value, ts.unit].filter(Boolean).join(" ");
            const statusPart = ts.needsReview
              ? ui.needsConfirmBadge
              : (ts.status && ts.status !== "UNKNOWN" ? ts.status : "");
            row.textContent = [ts.test, valPart, statusPart].filter(Boolean).join(" — ");
            list.append(row);
          });
          labsWrap.append(list);
          box.append(labsWrap);
        }

        const followUpText = (tr.followUp || record.followUp || "").trim();
        if (followUpText) {
          const fu = document.createElement("p");
          fu.className = "chat-rec-followup";
          fu.innerHTML = `<b>${esc(ui.followUpHeading)}:</b> ${esc(followUpText)}`;
          box.append(fu);
        }

        const rawTips = (Array.isArray(tr.selfCareTips) && tr.selfCareTips.length ? tr.selfCareTips : (record.selfCareTips || [])).filter(Boolean);
        const allowRemindMe = !isDemo(record) && !isUnavailable(record) && !isAcuteInpatientReport(record);
        const filteredTips = isAcuteInpatientReport(record)
          ? rawTips.filter((tip) => !/dietary needs during and after your hospital stay|nutrition/i.test(tip))
          : rawTips;
        if (filteredTips.length) {
          const care = document.createElement("section");
          care.className = "chat-rec-care";
          const heading = document.createElement("b");
          heading.textContent = ui.careFocusHeading;
          care.append(heading);
          const list = document.createElement("ul");
          filteredTips.slice(0, 3).forEach((tip) => {
            const item = document.createElement("li");
            const text = document.createElement("span");
            text.textContent = tip;
            item.append(text);
            if (allowRemindMe) {
              const reminder = document.createElement("button");
              reminder.type = "button";
              reminder.className = "btn-sm btn-sec";
              reminder.textContent = ui.remindMeBtn;
              reminder.onclick = () => openCareReminderSetup(record.id, tip);
              item.append(reminder);
            }
            list.append(item);
          });
          care.append(list);
          box.append(care);
        }

        const questions = [...new Set((Array.isArray(tr.doctorQuestions) && tr.doctorQuestions.length ? tr.doctorQuestions : (record.doctorQuestions || [])).filter(Boolean))];
        if (questions.length) {
          const qWrap = document.createElement("section");
          qWrap.className = "chat-rec-care chat-rec-questions";
          const heading = document.createElement("b");
          heading.textContent = ui.questionsHeading;
          qWrap.append(heading);
          const list = document.createElement("ul");
          questions.slice(0, 3).forEach((q) => {
            const li = document.createElement("li");
            const span = document.createElement("span");
            span.textContent = q;
            li.append(span);
            list.append(li);
          });
          qWrap.append(list);
          box.append(qWrap);
        }

        if (/foot|sole|heel|toe/i.test(record.bodySite || "")) {
          const figure = document.createElement("div");
          figure.className = "chat-injury-map";
          figure.innerHTML = anatomyImage(record);
          box.append(figure);
        }

        if (record.reviewRequired) {
          const note = document.createElement("p");
          note.className = "chat-rec-review-note";
          note.textContent = ui.reviewConfirmNote;
          box.append(note);
        }

        const actions = document.createElement("div");
        actions.className = "chat-rec-actions";

        const fullBtn = document.createElement("button");
        fullBtn.type = "button";
        fullBtn.className = "btn-sm btn-pri";
        fullBtn.textContent = ui.openFullBtn;
        fullBtn.onclick = () => openUploadedPrescriptionView(record);
        actions.append(fullBtn);

        const listenBtn = document.createElement("button");
        listenBtn.type = "button";
        listenBtn.className = "btn-sm btn-sec";
        listenBtn.textContent = ui.listenBtn;
        listenBtn.onclick = () => {
          const speech = buildRecordSpeechText(record, lang);
          if (speech) void speakText(speech);
        };
        actions.append(listenBtn);

        if (record.reviewRequired) {
          const reviewButton = document.createElement("button");
          reviewButton.type = "button";
          reviewButton.className = "btn-sm btn-sec chat-rec-review-action";
          reviewButton.textContent = ui.needsReviewBtn;
          reviewButton.onclick = () => openOcrReview(record);
          actions.append(reviewButton);
        }

        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn-sm btn-sec";
        button.textContent = ui.viewRecordsBtn;
        button.onclick = () => {
          S.curRecord = record.id;
          save();
          switchPage("records");
        };
        actions.append(button);

        const detailsButton = document.createElement("button");
        detailsButton.type = "button";
        detailsButton.className = "btn-sm btn-sec chat-health-details-button";
        detailsButton.textContent = "Open Routine";
        detailsButton.onclick = () => {
          S.curRecord = record.id;
          save();
          switchPage("routine");
        };
        actions.append(detailsButton);

        box.append(actions);
        return box;
      }
      function isMsgsNearBottom() {
        const msgsEl = $("#msgs");
        if (!msgsEl) return true;
        return msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 96;
      }

      function scrollMsgsToBottom(smooth = true) {
        const msgsEl = $("#msgs");
        if (!msgsEl) return;
        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        if (smooth && !reduced && typeof msgsEl.scrollTo === "function") {
          msgsEl.scrollTo({ top: msgsEl.scrollHeight, behavior: "smooth" });
        } else {
          msgsEl.scrollTop = msgsEl.scrollHeight;
        }
      }

      function syncBubbleVoiceStates() {
        document.querySelectorAll("#msgs .m.a").forEach((node) => {
          node.classList.toggle("is-speaking", node === activeSpeechBubble && (speechActive || ttsPending));
        });
      }

      function openUiCardRecord(recordId) {
        if (!recordId) return;
        if (recordId === "prescription-demo" && prescriptionDemo) {
          openPrescriptionDemo();
          return;
        }
        const record = workspaceRecord(recordId);
        if (!record) { switchPage("records", { assistant: true }); return; }
        const member = S.familyMembers.find((m) => Array.isArray(m.records) && m.records.some((r) => r.id === record.id));
        if (member) { S.familySelectedMemberId = member.id; switchPage("family-records", { assistant: true }); }
        else { S.curRecord = record.id; switchPage("records", { assistant: true }); }
      }

      function collectUiControlCatalog() {
        const seen = new Set();
        const catalog = [];
        const roots = [
          { el: $("#settings-overlay"), container: "settings", page: "" },
          { el: $("#reminders-overlay"), container: "reminders", page: "" },
          { el: $("#health-qr-overlay"), container: "qr", page: "" },
          { el: $("#drawer"), container: "", page: "" },
          { el: $(".top-bar"), container: "", page: "" },
          ...document.querySelectorAll(".page-view"),
        ];
        for (const item of roots) {
          const rootEl = item instanceof Element ? item : item.el;
          if (!rootEl) continue;
          const container = item instanceof Element ? "" : item.container;
          const page = item instanceof Element ? String(rootEl.id || "").replace(/^view-/, "") : item.page;
          rootEl.querySelectorAll("[data-guide-id], button[id], a.btn-sm[id], select[id]").forEach((node) => {
            if (catalog.length >= 75) return;
            const cid = String(node.dataset?.guideId || node.id || "").trim();
            if (!cid || seen.has(cid)) return;
            if (node.closest("[hidden]") && !["settings", "reminders", "qr"].includes(container) && !node.closest(".page-view")) return;
            const rowTitle = node.closest(".settings-row")?.querySelector(".settings-label")?.textContent?.trim() || "";
            const rawText = node.getAttribute("aria-label") || node.textContent || node.getAttribute("title") || "";
            const cleanText = rawText.replace(/\s+/g, " ").trim();
            const label = [cleanText, rowTitle && rowTitle !== cleanText ? rowTitle : ""].filter(Boolean).join(" · ").slice(0, 120);
            if (!label) return;
            seen.add(cid);
            const destructive = Boolean(
              node.classList?.contains("btn-danger") ||
              /\b(?:delete|clear all|erase|wipe|sign out|log out|remove)\b/i.test(`${cid} ${label}`),
            );
            catalog.push({ id: cid, label, container, page, destructive });
          });
        }
        return catalog;
      }

      function executeQuickAction(qa) {
        if (!qa || typeof qa !== "object") return;
        if (qa.kind === "send" && qa.value) send(qa.value);
        else if (qa.kind === "guide" && qa.target) {
          if (window.MrDocGuides?.GUIDES?.[qa.target]) {
            guideEngine?.startGuide(qa.target);
          } else {
            const match = collectUiControlCatalog().find((c) => c.id === qa.target);
            if (match) guideEngine?.startGuide({ dynamic: true, targetId: match.id, container: match.container, page: match.page, destructive: match.destructive, label: match.label });
          }
        }
        else if ((qa.kind === "navigate" || qa.kind === "page") && qa.target) {
          if (qa.target === "settings") {
            if ($("#settings-overlay")?.hidden) $("#drawer-settings-btn")?.click();
            return;
          }
          if (qa.target === "reminders") {
            renderReminderCenter();
            $("#reminders-overlay").hidden = false;
            return;
          }
          if (qa.target === "qr") {
            openHealthQr();
            return;
          }
          switchPage(qa.target, { assistant: true });
          if (qa.target === "me" && qa.focusField) {
            requestAnimationFrame(() => {
              const pageEl = $("#page-me-content");
              if (!pageEl) return;
              if (qa.focusField === "abha") {
                const abhaInput = pageEl.querySelector("#abha-number");
                const detailsEl = abhaInput?.closest("details");
                if (detailsEl) detailsEl.open = true;
                abhaInput?.scrollIntoView({ behavior: "smooth", block: "center" });
                abhaInput?.focus();
                return;
              }
              const editor = pageEl.querySelector("#mh-profile-edit");
              if (editor) editor.hidden = false;
              const field = pageEl.querySelector(`#prof-${qa.focusField}`);
              field?.scrollIntoView({ behavior: "smooth", block: "center" });
              field?.focus();
            });
          }
        }
        else if (qa.kind === "open_record") openUiCardRecord(qa.target || qa.value || S.curRecord);
        else if (qa.kind === "open_reminders") { renderReminderCenter(); $("#reminders-overlay").hidden = false; }
      }
      function renderUiCards(container, uiCards) {
        if (!container || !Array.isArray(uiCards) || !uiCards.length) return;
        const existing = container.querySelector(".chat-a2ui-stack");
        if (existing) existing.remove();
        const stack = document.createElement("div");
        stack.className = "chat-a2ui-stack";
        const makeEl = (tag, className, text) => {
          const el = document.createElement(tag);
          if (className) el.className = className;
          if (text != null) el.textContent = String(text);
          return el;
        };

        for (const card of uiCards) {
          if (!card || typeof card !== "object") continue;
          if (card.type === "medicines" && Array.isArray(card.items) && card.items.length) {
            const box = makeEl("div", "a2ui-card a2ui-card-medicines");
            const head = makeEl("div", "a2ui-card-head");
            head.append(makeEl("strong", "a2ui-card-title", card.title || "Today's medicines"));
            if (card.subtitle) head.append(makeEl("span", "a2ui-card-sub", card.subtitle));
            box.append(head);

            const list = makeEl("div", "a2ui-med-list");
            for (const item of card.items) {
              const row = makeEl("div", "a2ui-med-row");
              const top = makeEl("div", "a2ui-med-top");
              const titleText = [item.name, item.strength].filter(Boolean).join(" ");
              top.append(makeEl("strong", "a2ui-med-name", titleText));
              const pillText = item.schedule || item.timing || "";
              if (pillText) top.append(makeEl("span", "a2ui-pill a2ui-pill-info", pillText));
              row.append(top);
              const metaParts = [item.timing && item.timing !== pillText ? item.timing : "", item.duration, item.note].filter(Boolean);
              if (metaParts.length) row.append(makeEl("div", "a2ui-med-meta", metaParts.join(" · ")));
              if (item.needsReview) row.append(makeEl("span", "a2ui-pill a2ui-pill-warn", "Confirm with doctor/pharmacist"));
              list.append(row);
            }
            box.append(list);

            if (card.recordId) {
              const foot = makeEl("div", "a2ui-card-actions");
              const openBtn = makeEl("button", "a2ui-btn a2ui-btn-secondary", "Open prescription");
              openBtn.type = "button";
              openBtn.onclick = () => openUiCardRecord(card.recordId);
              foot.append(openBtn);
              box.append(foot);
            }
            stack.append(box);
          } else if (card.type === "appointment") {
            const box = makeEl("div", "a2ui-card a2ui-card-appointment");
            const head = makeEl("div", "a2ui-card-head");
            head.append(makeEl("strong", "a2ui-card-title", card.title || "Appointment details"));
            const savedMatch = card.draftId ? !currentAssistantState().drafts.some((d) => d.id === card.draftId) && lastSavedAppointmentId : false;
            const statusPill = makeEl("span", `a2ui-pill ${savedMatch ? "a2ui-pill-normal" : "a2ui-pill-info"}`, savedMatch ? "Saved" : "Draft");
            head.append(statusPill);
            box.append(head);

            const grid = makeEl("div", "a2ui-kv-grid");
            const fields = [
              ["Date", card.date || "Not set"],
              ["Time", card.time || "Not set"],
              ["Hospital / Clinic", card.facility || "—"],
              ["Doctor / Specialty", card.clinician || "—"],
              ["Reason / Tests", card.tests || "—"],
            ];
            for (const [k, v] of fields) {
              const cell = makeEl("div", "a2ui-kv-cell");
              cell.append(makeEl("span", "a2ui-kv-label", k), makeEl("span", "a2ui-kv-val", v));
              grid.append(cell);
            }
            box.append(grid);

            const emailRow = makeEl("label", null, "a2ui-email-row");
            emailRow.append(makeEl("span", "a2ui-kv-label", "Clinic / Hospital email (for automated booking request)"));
            const emailInput = document.createElement("input");
            emailInput.type = "email";
            emailInput.className = "a2ui-email-input";
            emailInput.placeholder = "e.g. appointments@apollohospitals.com";
            emailInput.value = card.clinicEmail || "";
            emailRow.append(emailInput);
            box.append(emailRow);

            const foot = makeEl("div", "a2ui-card-actions");
            const saveAppointmentValues = (extra = {}) => {
              const draft = (card.draftId && currentAssistantState().drafts.find((d) => d.id === card.draftId))
                || currentAssistantState().drafts.find((d) => d.type === "appointment");
              const vals = {
                ...(draft?.values || { date: card.date || "", time: card.time || "", clinician: card.clinician || "", facility: card.facility || "", tests: card.tests || "" }),
                clinicEmail: emailInput.value.trim(),
                reminderMinutes: draft?.values?.reminderMinutes || 60,
                ...extra,
              };
              const res = draft ? appActions.commit("appointment", vals, { operationId: draft.id }) : appActions.commit("appointment", vals);
              if (res?.ok && draft) finishAssistantDraft(draft.id, res);
              return res;
            };
            const confirmBtn = makeEl("button", "a2ui-btn a2ui-btn-primary", savedMatch ? "Saved" : "Confirm & Save");
            confirmBtn.type = "button";
            confirmBtn.disabled = Boolean(savedMatch);
            confirmBtn.onclick = () => {
              const res = saveAppointmentValues();
              if (res?.ok) {
                lastSavedAppointmentId = res.id;
                statusPill.textContent = "Saved";
                statusPill.className = "a2ui-pill a2ui-pill-normal";
                confirmBtn.textContent = "Saved";
                confirmBtn.disabled = true;
                if (activePage !== "chat") renderActivePage();
                notify(res.message);
              } else if (res?.message) {
                notify(res.message, true);
              }
            };
            const sendEmailBtn = makeEl("button", "a2ui-btn a2ui-btn-secondary", "Send request email");
            sendEmailBtn.type = "button";
            sendEmailBtn.onclick = async () => {
              const targetEmail = emailInput.value.trim();
              if (!targetEmail || !targetEmail.includes("@")) {
                emailInput.focus();
                notify("Please enter the clinic or hospital email address first.", true);
                return;
              }
              if ("Notification" in window && Notification.permission === "default") {
                try { await Notification.requestPermission(); } catch (_) {}
              }
              sendEmailBtn.disabled = true;
              sendEmailBtn.textContent = "Sending…";
              try {
                const apptId = lastSavedAppointmentId || card.draftId || crypto.randomUUID();
                const res = await requestJson(CONFIG.sendAppointmentEmailEndpoint, {
                  appointmentId: apptId,
                  clinicEmail: targetEmail,
                  date: card.date || "",
                  time: card.time || "",
                  facility: card.facility || "",
                  clinician: card.clinician || "",
                  tests: card.tests || "",
                  patientName: S.profile?.name || "Patient",
                }, null, 20000);
                const savedRes = saveAppointmentValues({
                  clinicEmail: targetEmail,
                  emailStatus: res.mode === "smtp" ? "sent" : "mailto_opened",
                  emailSubjectTag: res.subjectTag || "",
                  emailSentAt: res.sentAt || new Date().toISOString(),
                });
                if (savedRes?.ok) {
                  lastSavedAppointmentId = savedRes.id;
                  confirmBtn.textContent = "Saved";
                  confirmBtn.disabled = true;
                }
                if (res.mode === "smtp") {
                  statusPill.textContent = "Request emailed";
                  statusPill.className = "a2ui-pill a2ui-pill-normal";
                  sendEmailBtn.textContent = "Emailed ✓";
                  notify(`Appointment request emailed to ${targetEmail}. I will notify you when a confirmation reply arrives.`);
                } else {
                  statusPill.textContent = "Draft opened";
                  sendEmailBtn.textContent = "Send request email";
                  sendEmailBtn.disabled = false;
                  if (res.mailtoUrl) window.open(res.mailtoUrl, "_blank", "noopener");
                  notify("SMTP isn't configured in .env yet, so I opened your email app with the pre-filled request and saved your reminder.");
                }
              } catch (err) {
                sendEmailBtn.disabled = false;
                sendEmailBtn.textContent = "Send request email";
                notify(err.message || "Could not send the appointment email.", true);
              }
            };
            const editBtn = makeEl("button", "a2ui-btn a2ui-btn-secondary", "Edit details");
            editBtn.type = "button";
            editBtn.onclick = () => {
              const draft = (card.draftId && currentAssistantState().drafts.find((d) => d.id === card.draftId))
                || currentAssistantState().drafts.find((d) => d.type === "appointment");
              if (draft) previewAssistantDraft(draft, true);
              else switchPage("appointments", { assistant: true });
            };
            foot.append(confirmBtn, sendEmailBtn, editBtn);
            box.append(foot);
            stack.append(box);
          } else if (card.type === "record_snapshot" && Array.isArray(card.rows) && card.rows.length) {
            const box = makeEl("div", "a2ui-card a2ui-card-snapshot");
            const head = makeEl("div", "a2ui-card-head");
            head.append(makeEl("strong", "a2ui-card-title", card.title || "Report snapshot"));
            if (card.date) head.append(makeEl("span", "a2ui-card-sub", card.date));
            box.append(head);

            const rowsEl = makeEl("div", "a2ui-snap-rows");
            for (const row of card.rows) {
              const rEl = makeEl("div", "a2ui-snap-row");
              rEl.append(makeEl("span", "a2ui-snap-label", row.label));
              const right = makeEl("div", "a2ui-snap-right");
              right.append(makeEl("span", "a2ui-snap-val", row.value));
              if (row.badge) {
                const tone = ["normal", "high", "low", "warn", "info"].includes(row.tone) ? row.tone : "info";
                right.append(makeEl("span", `a2ui-pill a2ui-pill-${tone}`, row.badge));
              }
              rEl.append(right);
              rowsEl.append(rEl);
            }
            box.append(rowsEl);

            if (card.recordId) {
              const foot = makeEl("div", "a2ui-card-actions");
              const openBtn = makeEl("button", "a2ui-btn a2ui-btn-secondary", "Open full report");
              openBtn.type = "button";
              openBtn.onclick = () => openUiCardRecord(card.recordId);
              foot.append(openBtn);
              box.append(foot);
            }
            stack.append(box);
          } else if (card.type === "safety_notice" && card.exactText) {
            const sev = ["emergency", "caution", "verified"].includes(card.severity) ? card.severity : "verified";
            const box = makeEl("div", `a2ui-card a2ui-card-safety a2ui-card-safety--${sev}`);
            const head = makeEl("div", "a2ui-card-head");
            head.append(makeEl("strong", "a2ui-card-title", card.title || "Trusted safety wording"));
            const badgeText = sev === "emergency" ? "Emergency · 112" : sev === "caution" ? "Safety boundary" : "Reviewed source";
            const pillTone = sev === "emergency" ? "high" : sev === "caution" ? "warn" : "normal";
            head.append(makeEl("span", `a2ui-pill a2ui-pill-${pillTone}`, badgeText));
            box.append(head);
            const body = makeEl("div", "a2ui-safety-verbatim");
            body.textContent = String(card.exactText).replace(/\*\*/g, "");
            box.append(body);
            const citationText = card.citation || [card.source, card.reviewedAt ? `Reviewed ${card.reviewedAt}` : ""].filter(Boolean).join(" · ");
            if (citationText) {
              const foot = makeEl("div", "a2ui-safety-source");
              foot.textContent = citationText;
              box.append(foot);
            }
            stack.append(box);
          } else if (card.type === "quick_actions" && Array.isArray(card.actions) && card.actions.length) {
            const row = makeEl("div", "a2ui-quick-row");
            for (const qa of card.actions.slice(0, 3)) {
              const chip = makeEl("button", "a2ui-quick-chip", qa.label);
              chip.type = "button";
              chip.onclick = () => executeQuickAction(qa);
              row.append(chip);
            }
            if (row.children.length) stack.append(row);
          }
        }
        if (stack.children.length) container.append(stack);
      }

      function appendChatMarker(text, variant = "separator", options = {}) {
        const msgsEl = $("#msgs");
        if (!msgsEl) return null;
        const marker = document.createElement("div");
        marker.className = `chat-marker chat-marker--${variant}`;
        if (variant === "status") {
          marker.setAttribute("role", "status");
          marker.setAttribute("aria-live", "polite");
          marker.innerHTML = `<span class="chat-marker-spinner" aria-hidden="true"></span><span>${esc(text)}</span>`;
        } else {
          marker.textContent = text;
        }
        if (options.id) marker.id = options.id;
        msgsEl.appendChild(marker);
        return marker;
      }

      const COPY_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
      const CHECK_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
      const LISTEN_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';

      function attachAssistantExtras(element, text, options = {}) {
        if (!element || element.dataset.extrasAttached === "1") return;
        const cleanText = String(text || "").trim();
        if (!cleanText) return;
        element.dataset.extrasAttached = "1";

        const isErrorOrShortGreeting =
          /unreadable response|unavailable|could not connect|please try again/i.test(cleanText) ||
          (cleanText.length < 140 && !/(medicine|dose|tablet|prescription|lab|report|sugar|cholesterol|bp|record|symptom|care)/i.test(cleanText));

        const steps = [];
        if (!isErrorOrShortGreeting) {
          if (S.records && personalRecords().length) {
            steps.push(`Checked ${personalRecords().length} saved personal record${personalRecords().length > 1 ? "s" : ""}`);
          }
          if (Array.isArray(options.uiCards) && options.uiCards.length) {
            steps.push(`Prepared ${options.uiCards.length} action card${options.uiCards.length > 1 ? "s" : ""}`);
          }
          if (/(medicine|dose|tablet|prescription|lab|reference range|mg\/dl|mmol\/l|when to get care)/i.test(cleanText)) {
            steps.push("Verified safety boundaries and plain-language summary");
          }
        }
        if (steps.length) {
          const trace = document.createElement("details");
          trace.className = "chat-trace";
          const label = S.records && personalRecords().length ? "Checked health context" : "Context & safety checks";
          trace.innerHTML = `<summary><span>${esc(label)}</span><svg class="chat-trace-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><ul class="chat-trace-list">${steps.map((s) => `<li class="chat-trace-step"><span class="chat-trace-dot" aria-hidden="true"></span><span>${esc(s)}</span></li>`).join("")}</ul>`;
          element.prepend(trace);
        }

        element.classList.add("has-actions");
        const actions = document.createElement("div");
        actions.className = "m-actions";

        const listenBtn = document.createElement("button");
        listenBtn.type = "button";
        listenBtn.className = "m-action-btn m-action-listen";
        listenBtn.innerHTML = LISTEN_ICON_SVG;
        listenBtn.setAttribute("aria-label", "Listen to reply");
        listenBtn.setAttribute("data-tooltip", "Listen");
        listenBtn.onclick = () => {
          if (element.classList.contains("is-speaking")) {
            stopSpeech();
            return;
          }
          speakText(cleanText, "", true, { bubbleEl: element });
        };

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "m-action-btn m-action-copy";
        copyBtn.innerHTML = COPY_ICON_SVG;
        copyBtn.setAttribute("aria-label", "Copy reply");
        copyBtn.setAttribute("data-tooltip", "Copy");
        copyBtn.onclick = async () => {
          try {
            await navigator.clipboard?.writeText(cleanText);
            copyBtn.innerHTML = CHECK_ICON_SVG;
            copyBtn.classList.add("is-active");
            copyBtn.setAttribute("data-tooltip", "Copied");
            setTimeout(() => {
              copyBtn.innerHTML = COPY_ICON_SVG;
              copyBtn.classList.remove("is-active");
              copyBtn.setAttribute("data-tooltip", "Copy");
            }, 1500);
          } catch (_) {
            notify("Copy is unavailable in this browser.");
          }
        };
        actions.append(copyBtn, listenBtn);
        element.append(actions);
      }

      function renderEmptyStateHtml({ title, description, iconSvg = "", actionId = "", actionLabel = "" }) {
        const icon = iconSvg || `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M14 3H7a2.5 2.5 0 0 0-2.5 2.5v13A2.5 2.5 0 0 0 7 21h10a2.5 2.5 0 0 0 2.5-2.5V8.5Z"/><path d="M14 3v5.5h5.5"/></svg>`;
        return `<div class="ui-empty"><div class="ui-empty-media">${icon}</div><h3 class="ui-empty-title">${esc(title)}</h3><p class="ui-empty-desc">${esc(description)}</p>${actionId && actionLabel ? `<div class="ui-empty-actions"><button type="button" class="btn-sm btn-pri" id="${esc(actionId)}">${esc(actionLabel)}</button></div>` : ""}</div>`;
      }

      function bubble(role, text, recordId, options = {}) {
        const msgsEl = $("#msgs");
        const prevMsg = msgsEl?.lastElementChild;
        const element = document.createElement("div");
        const roleClass = role === "user" ? "u" : "a";
        element.className = "m " + roleClass;
        if (prevMsg && prevMsg.classList?.contains("m") && prevMsg.classList.contains(roleClass)) {
          element.classList.add("m-group-cont");
        }
        if (role === "assistant") {
          renderAssistantReply(element, text);
          if (Array.isArray(options.uiCards) && options.uiCards.length) {
            renderUiCards(element, options.uiCards);
          }
          attachAssistantExtras(element, text, options);
        } else if (Array.isArray(options.attachments) && options.attachments.length) {
          const mediaWrap = document.createElement("div");
          mediaWrap.className = "chat-msg-attachments";
          options.attachments.forEach((att) => {
            if (!att?.previewUrl) return;
            const img = document.createElement("img");
            img.className = "chat-msg-thumb";
            img.src = att.previewUrl;
            img.alt = att.name || "Attached photo";
            mediaWrap.appendChild(img);
          });
          element.appendChild(mediaWrap);
          const textNode = document.createElement("div");
          textNode.className = "chat-msg-text";
          textNode.textContent = text;
          element.appendChild(textNode);
        } else {
          element.textContent = text;
        }
        const record = S.records.find((r) => r.id === recordId);
        if (record) {
          element.classList.add("has-record");
          element.append(recordCard(record));
        }
        if (options.live) {
          element.classList.add("msg-enter");
        } else {
          element.classList.add("motion-reveal");
          element.style.setProperty("--motion-index", Math.min(document.querySelectorAll("#msgs .m").length, 8));
        }
        msgsEl.appendChild(element);
        if (options.live) scrollMsgsToBottom(true);
        else msgsEl.scrollTop = msgsEl.scrollHeight;
        return element;
      }

      function removeEmptyAndChipsForLiveChat() {
        $("#msgs")?.querySelector(".chat-empty-state")?.remove();
        if ($("#msgs") && !$("#msgs").querySelector(".chat-marker--separator")) {
          appendChatMarker("Conversation", "separator");
        }
        const ch = $("#chips");
        if (ch && ch.children.length) ch.innerHTML = "";
        document.body.classList.add("chat-has-messages");
      }

      let thinkingPhaseTimer = 0;
      function stopThinkingPhaseTimer() {
        if (thinkingPhaseTimer) {
          clearInterval(thinkingPhaseTimer);
          thinkingPhaseTimer = 0;
        }
      }

      function showThinkingBubble() {
        const msgsEl = $("#msgs");
        if (!msgsEl) return null;
        removeThinkingBubble();
        const phases = personalRecords().length
          ? ["Checking your health context…", "Reviewing saved records…", "Preparing clear guidance…"]
          : ["Checking context…", "Preparing clear guidance…"];
        const el = document.createElement("div");
        el.id = "mrdoc-thinking-bubble";
        el.className = "m a is-thinking msg-enter";
        el.innerHTML = `<div class="thinking-pill"><span class="thinking-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="thinking-phase-label">${esc(phases[0])}</span></div>`;
        let phaseIndex = 0;
        thinkingPhaseTimer = setInterval(() => {
          const label = el.querySelector(".thinking-phase-label");
          if (!label || !el.isConnected) { stopThinkingPhaseTimer(); return; }
          phaseIndex = Math.min(phaseIndex + 1, phases.length - 1);
          label.textContent = phases[phaseIndex];
          if (phaseIndex >= phases.length - 1) stopThinkingPhaseTimer();
        }, 900);
        msgsEl.appendChild(el);
        scrollMsgsToBottom(true);
        return el;
      }

      function removeThinkingBubble() {
        stopThinkingPhaseTimer();
        $("#mrdoc-thinking-bubble")?.remove();
      }

      let activeTextStream = null;
      function finishActiveTextStream() {
        if (activeTextStream) {
          activeTextStream.finishImmediately();
          activeTextStream = null;
        }
      }

      function streamAssistantReplyToBubble(bubbleEl, text, uiCards = []) {
        stopThinkingPhaseTimer();
        finishActiveTextStream();
        if (!bubbleEl) return null;
        bubbleEl.removeAttribute("id");
        bubbleEl.classList.remove("is-thinking");
        bubbleEl.classList.add("m", "a");

        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        const raw = String(text || "");
        if (reduced || !raw.trim()) {
          bubbleEl.innerHTML = "";
          renderAssistantReply(bubbleEl, raw);
          if (Array.isArray(uiCards) && uiCards.length) renderUiCards(bubbleEl, uiCards);
          attachAssistantExtras(bubbleEl, raw, { uiCards });
          scrollMsgsToBottom(true);
          return null;
        }

        const temp = document.createElement("div");
        renderAssistantReply(temp, raw);
        const blocks = [...temp.querySelectorAll("h3, p, li, .chat-answer-medicine")];
        blocks.forEach((b) => b.classList.add("stream-block-pending"));

        const walker = document.createTreeWalker(temp, NodeFilter.SHOW_TEXT);
        const entries = [];
        let node;
        while ((node = walker.nextNode())) {
          if (node.nodeValue && node.nodeValue.length > 0) {
            const full = node.nodeValue;
            const block = node.parentElement?.closest("h3, p, li, .chat-answer-medicine") || null;
            node.nodeValue = "";
            entries.push({ node, full, block, shown: 0 });
          }
        }
        if (!entries.length) {
          bubbleEl.innerHTML = "";
          renderAssistantReply(bubbleEl, raw);
          if (Array.isArray(uiCards) && uiCards.length) renderUiCards(bubbleEl, uiCards);
          attachAssistantExtras(bubbleEl, raw, { uiCards });
          scrollMsgsToBottom(true);
          return null;
        }

        const cursor = document.createElement("span");
        cursor.className = "stream-cursor";
        cursor.setAttribute("aria-hidden", "true");

        bubbleEl.innerHTML = "";
        while (temp.firstChild) bubbleEl.appendChild(temp.firstChild);
        bubbleEl.appendChild(cursor);

        const totalChars = entries.reduce((sum, e) => sum + e.full.length, 0);
        const targetDurationMs = Math.min(2200, Math.max(420, totalChars * 8.5));
        const charsPerMs = Math.max(0.06, totalChars / targetDurationMs);

        let entryIdx = 0;
        let rafId = 0;
        let lastTime = performance.now();
        let carry = 0;
        let done = false;

        const revealBlock = (block) => {
          if (block && block.classList.contains("stream-block-pending")) {
            block.classList.remove("stream-block-pending");
            block.classList.add("stream-block-live");
          }
        };

        const complete = () => {
          if (done) return;
          done = true;
          cancelAnimationFrame(rafId);
          for (const e of entries) {
            e.node.nodeValue = e.full;
            revealBlock(e.block);
          }
          blocks.forEach(revealBlock);
          cursor.remove();
          if (Array.isArray(uiCards) && uiCards.length) renderUiCards(bubbleEl, uiCards);
          attachAssistantExtras(bubbleEl, raw, { uiCards });
          syncBubbleVoiceStates();
          if (isMsgsNearBottom()) scrollMsgsToBottom(true);
          if (activeTextStream === controller) activeTextStream = null;
        };

        const tick = (now) => {
          if (done) return;
          const dt = Math.min(50, Math.max(8, now - lastTime));
          lastTime = now;
          carry += dt * charsPerMs;
          let budget = Math.floor(carry);
          if (budget >= 1) {
            carry -= budget;
            while (budget > 0 && entryIdx < entries.length) {
              const curEntry = entries[entryIdx];
              revealBlock(curEntry.block);
              const rem = curEntry.full.length - curEntry.shown;
              if (rem <= budget) {
                curEntry.shown = curEntry.full.length;
                curEntry.node.nodeValue = curEntry.full;
                budget -= rem;
                entryIdx += 1;
              } else {
                // Snap forward to the end of the word so text never jitters mid-word.
                let nextPos = curEntry.shown + budget;
                const nextSpace = curEntry.full.indexOf(" ", nextPos);
                if (nextSpace !== -1 && nextSpace - nextPos <= 10) nextPos = nextSpace + 1;
                curEntry.shown = Math.min(curEntry.full.length, nextPos);
                curEntry.node.nodeValue = curEntry.full.slice(0, curEntry.shown);
                budget = 0;
              }
            }
            const activeEntry = entries[Math.min(entryIdx, entries.length - 1)];
            if (activeEntry?.node.parentNode) {
              activeEntry.node.parentNode.insertBefore(cursor, activeEntry.node.nextSibling);
            }
            if (isMsgsNearBottom()) {
              const msgsEl = $("#msgs");
              if (msgsEl) msgsEl.scrollTop = msgsEl.scrollHeight;
            }
          }
          if (entryIdx >= entries.length) {
            complete();
            return;
          }
          rafId = requestAnimationFrame(tick);
        };

        const controller = { finishImmediately: complete };
        activeTextStream = controller;
        rafId = requestAnimationFrame(tick);
        return controller;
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
          const label = content.match(/^(?:\*\*)?([^:*]{2,60}:)(?:\*\*)?\s*(.+)$/);
          if (label) {
            const strong = document.createElement("strong");
            strong.textContent = label[1].replace(/\*\*/g, "").trim();
            paragraph.append(strong, document.createTextNode(" "));
            appendReplyInline(paragraph, label[2].replace(/^\*\*\s*/, ""));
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
        finishActiveTextStream();
        window.MrDocAssistant?.render();
        window.dispatchEvent(new Event("mrdoc:conversation-updated"));
        const isTouring = document.body.classList.contains("touring");
        const c = isTouring ? null : cur();
        document.body.classList.toggle("chat-has-messages", Boolean(c && c.msgs && c.msgs.length));
        $("#msgs").innerHTML = "";

        if (!c || !c.msgs.length) {
          const welcome = document.createElement("div");
          welcome.className = "chat-empty-state";
          welcome.innerHTML = `<strong>${esc(tr("welcome"))}</strong><span>${esc(tr("welcomeNote"))}</span>`;
          $("#msgs").appendChild(welcome);
        }

        // Keep the welcome prompt separate from the conversation history.
        if (c && c.msgs && c.msgs.length) {
          appendChatMarker("Conversation", "separator");
          c.msgs.forEach((m) => bubble(m.role, m.text, m.recordId, { uiCards: m.uiCards, attachments: m.attachments }));
        }
        if (!isTouring) renderPrescriptionDemoMessage();

        // Suggestions on TOP, stacked vertically
        const ch = $("#chips");
        ch.innerHTML = "";
        if (!c || !c.msgs.length) {
          (CHAT_CHIPS_BY_LANG[S.lang] || CHAT_CHIPS_BY_LANG.en).forEach((t) => {
            const b = document.createElement("button");
            b.textContent = t;
            b.onclick = () => send(t);
            ch.appendChild(b);
          });
        }
        revealMotion(ch, "button");
        revealMotion($("#msgs"), ".m, .chat-empty-state");
        applyInterfaceLanguage();
        if (typeof syncSettingsUI === "function") syncSettingsUI();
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
        const nav = $(".drawer-nav");
        const active = nav?.querySelector(":scope > .nav-item.on");
        if (!nav) return;
        let indicator = nav.querySelector(".drawer-nav-indicator");
        if (!active) {
          indicator?.classList.add("is-hidden");
          return;
        }
        // Keep the previous shape while the drawer is closed. The page switch
        // closes the drawer immediately, so measuring here would consume the
        // transition before the user can see it. Move the pill on the next open.
        if (indicator && !$("#drawer").classList.contains("open")) return;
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
          try {
            indicator.__liquidAnimation.commitStyles?.();
          } catch (_) {}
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
      if ($(".drawer-nav")) drawerNavObserver.observe($(".drawer-nav"));

      // ---------------------------------------------------------------------------
      // Page Switching & Drawer Controls
      // ---------------------------------------------------------------------------
      function openDrawer(open) {
        if (document.body.classList.contains("sidebar-persistent")) {
          $("#drawer").classList.add("open");
          document.body.classList.toggle("sidebar-expanded", open);
          $("#drawer-backdrop").classList.remove("open");
          $("#burger-btn").setAttribute("aria-expanded", String(open));
          $("#burger-btn").setAttribute("aria-label", open ? "Collapse sidebar" : "Expand sidebar");
          const railToggle = $("#drawer-rail-toggle");
          if (railToggle) {
            railToggle.setAttribute("aria-expanded", String(open));
            railToggle.setAttribute("aria-label", open ? "Collapse sidebar" : "Expand sidebar");
            railToggle.dataset.label = open ? "Collapse sidebar" : "Expand sidebar";
          }
          $("#drawer").inert = false;
          $("#app-main").inert = false;
          $(".top-bar").inert = false;
          if (open) {
            renderDrawerChats();
            layoutSidebarNavigation();
          } else {
            $(".drawer-chats-sec")?.classList.remove("show");
            $("#drawer-chats-toggle")?.setAttribute("aria-expanded", "false");
            $(".drawer-more-sec")?.classList.remove("show");
            $("#drawer-more-toggle")?.setAttribute("aria-expanded", "false");
            layoutSidebarNavigation();
          }
          return;
        }
        $("#drawer").classList.toggle("open", open);
        $("#drawer-backdrop").classList.toggle("open", open);
        $("#burger-btn").setAttribute("aria-expanded", String(open));
        $("#drawer").inert = !open;
        $("#app-main").inert = open;
        $(".top-bar").inert = open;
        if (open) {
          document.querySelectorAll(".drawer .nav-item").forEach((item) => {
            if (!item.title) item.title = item.textContent.trim().replace(/\s+/g, " ");
          });
          renderDrawerChats();
          const firstFocusTarget = $("#drawer-close")?.offsetParent ? $("#drawer-close") : $(".drawer .drawer-new-chat");
          firstFocusTarget?.focus();
          requestAnimationFrame(syncDrawerNavPill);
        } else if ($("#drawer").contains(document.activeElement))
          $("#burger-btn").focus();
      }

      let returnPage = "chat";
      const pageHistoryStack = ["chat"];
      function getHashPage() {
        const match = /^#page=([a-z0-9-]+)$/i.exec(location.hash || "");
        let candidate = match ? decodeURIComponent(match[1]) : "";
        if (!candidate && new URLSearchParams(location.search || "").get("join")) {
          candidate = "family-records";
        }
        if (candidate === "family") candidate = "family-records";
        if (!candidate || candidate === "prescription-demo") return "";
        return $(`#view-${candidate}`) ? candidate : "";
      }
      let familyInlineEditorOpen = false;
      function renderQrToCanvas(canvas, text) {
        if (!canvas || !text) return;
        const context = canvas.getContext("2d");
        if (!context) return;
        context.clearRect(0, 0, canvas.width, canvas.height);
        if (typeof window.qrcode === "function") {
          const qr = window.qrcode(0, "M");
          qr.addData(String(text));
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
          context.fillStyle = "#edf5f7";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.fillStyle = "#23485b";
          context.font = "14px sans-serif";
          context.textAlign = "center";
          context.fillText("QR unavailable", canvas.width / 2, canvas.height / 2 - 8);
          context.fillText("Use code instead", canvas.width / 2, canvas.height / 2 + 16);
        }
      }
      function openHealthQr() {
        const overlay = $("#health-qr-overlay");
        const canvas = $("#health-qr-canvas");
        if (!overlay || !canvas) return;
        const shareId = `mrdoc://profile/${S.profileId}`;
        $("#health-qr-name").textContent = S.profile.name || "Mr.Doc profile";
        $("#health-qr-id").textContent = `Share ID: ${S.profileId.slice(0, 8).toUpperCase()}`;
        renderQrToCanvas(canvas, shareId);
        overlay.hidden = false;
        $("#health-qr-close")?.focus();
      }
      const PAGE_TRANSITION_ORDER = ["chat", "records", "timeline", "routine", "watch", "family-records", "appointments", "guide", "me", "family", "prescription-demo"];
      function syncReminderBadge() {
        const bell = $("#reminders-button");
        if (bell) bell.classList.toggle("has-reminders", Boolean((S.reminders || []).length));
      }
      function switchPage(page, options = {}) {
        if (page === "family") {
          familyInlineEditorOpen = true;
          page = "family-records";
        }
        if (!$(`#view-${page}`)) return;
        const prevPage = activePage;
        if (activePage === "prescription-demo" && page !== activePage) {
          stopPrescriptionNarration();
        }
        if (activePage === "watch" && page !== "watch") {
          window.MrDocHealthConnect?.stopLivePolling?.();
        }
        if (!options.assistant) cancelPendingChat();
        stopSpeech();
        if (page !== activePage && !options.fromBack) returnPage = activePage;
        activePage = page;
        if (page !== prevPage) {
          if (options.fromBack) {
            if (pageHistoryStack.length > 1 && pageHistoryStack[pageHistoryStack.length - 1] === prevPage) {
              pageHistoryStack.pop();
            }
            if (pageHistoryStack[pageHistoryStack.length - 1] !== page) {
              pageHistoryStack.push(page);
            }
          } else if (pageHistoryStack[pageHistoryStack.length - 1] !== page) {
            pageHistoryStack.push(page);
          }
          returnPage = pageHistoryStack.length > 1
            ? pageHistoryStack[pageHistoryStack.length - 2]
            : (page === "chat" ? "chat" : "chat");
        }
        if (page !== prevPage && !options.fromPopstate && window.history?.pushState) {
          try {
            window.history.pushState(
              {
                mrdocPage: page,
                prescriptionRecordId: page === "prescription-demo" ? prescriptionDemo?.recordId || null : null,
                curRecord: S.curRecord || null,
                familySelectedMemberId: S.familySelectedMemberId || "",
              },
              "",
              `#page=${encodeURIComponent(page)}`,
            );
          } catch (_) {}
        }
        if (!document.body.classList.contains("sidebar-persistent")) openDrawer(false);

        const prevIdx = PAGE_TRANSITION_ORDER.indexOf(prevPage);
        const nextIdx = PAGE_TRANSITION_ORDER.indexOf(page);
        const transitionDir = prevPage === page ? "" : (prevIdx >= 0 && nextIdx >= 0 ? (nextIdx > prevIdx ? "forward" : "back") : "");
        if (page === "records" && prevPage !== "records") recordsMobileDetailOpen = false;
        if (page === "family-records" && prevPage !== "family-records") familyMobileDetailOpen = false;

        // Subtle origin-aware offset anchored near tapped trigger, bounded cleanly
        const originEl = options.originEl instanceof HTMLElement ? options.originEl : (document.activeElement instanceof HTMLElement ? document.activeElement : null);
        let originShiftX = 0;
        let originShiftY = 10;
        if (originEl && typeof originEl.getBoundingClientRect === "function") {
          const rect = originEl.getBoundingClientRect();
          if (rect.width > 0 || rect.height > 0) {
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            originShiftX = Math.max(-16, Math.min(16, Math.round((cx - window.innerWidth / 2) * 0.03)));
            originShiftY = Math.max(-10, Math.min(14, Math.round((cy - window.innerHeight / 2) * 0.025 + 6)));
          }
        }

        // Toggle main views with smooth enter transition
        document
          .querySelectorAll(".page-view")
          .forEach((v) => {
            v.classList.remove("active", "page-view-entering");
            delete v.dataset.dir;
          });
        const targetView = $(`#view-${page}`);
        if (targetView) {
          targetView.style.setProperty("--enter-x", `${transitionDir === "forward" ? 12 : transitionDir === "back" ? -12 : originShiftX}px`);
          targetView.style.setProperty("--enter-y", `${originShiftY}px`);
          targetView.classList.add("active");
          if (transitionDir) targetView.dataset.dir = transitionDir;
          void targetView.offsetWidth;
          targetView.classList.add("page-view-entering");
        }
        syncReminderBadge();

        // Update mobile bottom dock active tab
        const dockPage = page === "prescription-demo" ? "records" : page;
        document.querySelectorAll("#mobile-bottom-dock .mobile-dock-item").forEach((btn) => {
          const isCurrent = btn.dataset.dockPage === dockPage;
          btn.classList.toggle("on", isCurrent);
          if (isCurrent) btn.setAttribute("aria-current", "page");
          else btn.removeAttribute("aria-current");
        });

        // Toggle top back button (reserve slot so top-bar actions never shift)
        const topNav = $("#top-page-nav");
        const back = $("#btn-back-chat");
        if (page === "chat") {
          if (topNav) {
            topNav.style.visibility = "hidden";
            topNav.style.pointerEvents = "none";
            topNav.setAttribute("aria-hidden", "true");
          }
          if (back) back.tabIndex = -1;
          renderChat();
        } else {
          if (topNav) {
            topNav.style.visibility = "visible";
            topNav.style.pointerEvents = "auto";
            topNav.removeAttribute("aria-hidden");
          }
          if (back) {
            back.tabIndex = 0;
            back.dataset.target = returnPage === "me" ? "me" : "chat";
            back.textContent = `← ${tr(returnPage === "me" ? "backHealth" : "backChat")}`;
          }
          renderActivePage({ skipPrescriptionDom: Boolean(options.skipPrescriptionDom) });
          requestAnimationFrame(() => {
            const view = $(`#view-${page}`);
            revealMotion(view, pageRevealSelector);
            if (page === "timeline") syncTimelinePill();
          });
        }

        // Update active state in drawer nav & More (...) menu
        const navPage = page === "prescription-demo" ? "records" : page;
        document.querySelectorAll(".nav-item").forEach((btn) => {
          const isCurrent = btn.classList.contains("drawer-new-chat") ? false : btn.dataset.page === navPage;
          btn.classList.toggle("on", isCurrent);
          if (isCurrent) btn.setAttribute("aria-current", "page");
          else btn.removeAttribute("aria-current");
        });
        const drawerMoreSec = $("#drawer-more-sec");
        const drawerMoreToggle = $("#drawer-more-toggle");
        if (drawerMoreSec && drawerMoreToggle) {
          const moreActive = Boolean(drawerMoreSec.querySelector("#drawer-more-menu .nav-item.on"));
          drawerMoreSec.classList.toggle("has-active", moreActive);
          drawerMoreToggle.classList.toggle("on", moreActive);
          drawerMoreSec.classList.remove("show");
          drawerMoreToggle.setAttribute("aria-expanded", "false");
        }
        document.querySelectorAll(".top-bar [data-page]").forEach((btn) => {
          const isCurrent = btn.dataset.page === page;
          btn.classList.toggle("on", isCurrent);
          if (isCurrent) btn.setAttribute("aria-current", "page");
          else btn.removeAttribute("aria-current");
        });
        requestAnimationFrame(() => {
          syncDrawerNavPill();
          window.MrDocAssistant?.previewPage(page);
          const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
          if (!targetView || prefersReduced) {
            guideEngine?.recalculate();
            return;
          }
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            targetView.classList.remove("page-view-entering");
            guideEngine?.recalculate();
          };
          targetView.addEventListener("animationend", finish, { once: true });
          setTimeout(finish, 280);
        });
      }

      function renderDrawerChats() {
        const el = $("#drawer-chats-list");
        if (!el) return;
        el.innerHTML = "";
        if (!S.chats.length) {
          el.innerHTML =
            '<div class="note drawer-chats-empty">No chat history yet.</div>';
          return;
        }
        S.chats.forEach((c) => {
          const b = document.createElement("div");
          b.className = "item" + (c.id === S.active ? " on" : "");
          const s = document.createElement("button");
          s.className = "chat-select";
          s.type = "button";
          s.setAttribute("aria-current", c.id === S.active ? "true" : "false");
          const firstUserText = (c.msgs || []).find((m) => m.role === "user" && m.text)?.text?.trim();
          const autoTitle = firstUserText ? `${firstUserText.slice(0, 40)}${firstUserText.length > 40 ? "…" : ""}` : "New chat";
          s.textContent = !c.title || c.title === "New chat" ? autoTitle : c.title;
          s.style.cursor = "pointer";
          s.onclick = () => {
            if (S.active !== c.id) {
              cancelPendingChat();
              stopSpeech();
              resetAssistantTransientUi();
            }
            S.active = c.id;
            save();
            renderDrawerChats();
            switchPage("chat");
            if (currentAssistantState().drafts.length) assistantUi?.revealPending(currentAssistantState().drafts[0].id);
          };
          const x = document.createElement("button");
          x.className = "x";
          x.type = "button";
          x.textContent = "✕";
          x.setAttribute("aria-label", "Delete chat: " + s.textContent);
          x.onclick = (e) => {
            e.stopPropagation();
            const deletedChat = c;
            const deletedIndex = S.chats.findIndex((z) => z.id === c.id);
            const wasActive = S.active === c.id;
            if (wasActive) {
              cancelPendingChat();
              stopSpeech();
              resetAssistantTransientUi();
            }
            S.chats = S.chats.filter((z) => z.id !== c.id);
            if (wasActive) S.active = S.chats[0] ? S.chats[0].id : null;
            save();
            renderDrawerChats();
            renderChat();
            notify("Chat deleted.", false, {
              actionLabel: "Undo",
              duration: 7000,
              onAction: () => {
                if (S.chats.some((z) => z.id === deletedChat.id)) return;
                const insertAt = deletedIndex >= 0 && deletedIndex <= S.chats.length ? deletedIndex : 0;
                S.chats.splice(insertAt, 0, deletedChat);
                if (wasActive || !S.active) S.active = deletedChat.id;
                save();
                renderDrawerChats();
                renderChat();
                notify("Chat restored.");
              },
            });
          };
          b.append(s, x);
          el.appendChild(b);
        });
      }

      function renderActivePage(options = {}) {
        if (activePage === "records") renderRecordsPage();
        else if (activePage === "timeline") renderTimelinePage();
        else if (activePage === "me") renderProfilePage();
        else if (activePage === "appointments") renderAppointmentsPage();
        else if (activePage === "family") renderFamilyPage();
        else if (activePage === "family-records") renderFamilyRecordsPage();
        else if (activePage === "guide") renderGuidePage();
        else if (activePage === "routine") renderRoutinePage();
        else if (activePage === "watch") renderWatchPage();
        else if (activePage === "prescription-demo" && prescriptionDemo && !options.skipPrescriptionDom) populatePrescriptionCardDom(prescriptionDemo);
        applyInterfaceLanguage();
        if (typeof syncSettingsUI === "function") syncSettingsUI();
      }

      // ---------------------------------------------------------------------------
      // Full Page Views (Spacious, Clear, Perfect Alignment)
      // ---------------------------------------------------------------------------

      function buildTailoredVisitGuide(item) {
        const specialty = stringValue(item.clinician) || "your doctor";
        const facility = stringValue(item.facility);
        const tests = stringValue(item.tests);
        const dateStr = stringValue(item.date);
        const timeStr = stringValue(item.time);
        const tLower = tests.toLowerCase();

        const questions = [];
        const prep = [];

        if (/sugar|glucose|hba1c|diabet|fasting|ppbs|rbs/.test(tLower)) {
          questions.push(`Should I fast before my ${tests || "blood sugar test"}${timeStr ? ` at ${timeStr}` : ""}, or eat normally?`);
          questions.push("Should I take my regular diabetes medicines before the test, or hold them until after the sample is taken?");
          questions.push("What target blood sugar range should we aim for based on my current medicines and age?");
          prep.push("Note down your recent home sugar readings and meal times if you track them.");
        } else if (/bp|pressure|ecg|echo|heart|cardio|lipid|cholesterol/.test(tLower)) {
          questions.push(`Do I need any fasting or special preparation before ${tests}?`);
          questions.push("How are my blood pressure or cholesterol targets looking with my current medicines?");
          prep.push("Bring your recent blood pressure readings and current medicine strip list.");
        } else if (/kidney|renal|egfr|creatinine|urine/.test(tLower)) {
          questions.push(`Based on my ${tests}, are all my current medicines and doses safe for my kidneys?`);
          questions.push("Should I drink water normally before this test?");
        } else if (tests) {
          questions.push(`Do I need to fast or follow any special preparation before ${tests}?`);
          questions.push(`When will the results for ${tests} be ready, and what changes should I watch for?`);
        }

        const specialtyQuestion = {
          Cardiology: "Are any of my symptoms (chest discomfort, breathlessness, or swelling) linked to my heart or current medicines?",
          Endocrinology: "Do my hormone or blood sugar medicine doses need any adjustment right now?",
          Orthopedics: "Which pain-relief options are safest for my stomach and kidneys?",
          Neurology: "Are there specific warning signs in headaches, balance, or memory I should watch for?",
        }[specialty];
        if (specialtyQuestion) questions.push(specialtyQuestion);

        if (!questions.length) {
          questions.push(`What are the main priorities for this ${specialty} visit?`);
          questions.push("Are any of my current medicines causing side effects or needing a dose review?");
          questions.push("When should I schedule my next follow-up?");
        }

        if (facility) prep.push(`Arrive 10–15 minutes early at ${facility}${dateStr ? ` on ${formatDisplayDate(dateStr, { includeWeekday: true })}` : ""} for check-in.`);
        prep.push("Carry your latest prescriptions, previous lab reports, and a list of all medicines you currently take.");

        const contextParts = [dateStr ? formatDisplayDate(dateStr, { includeWeekday: true }) : "", timeStr ? formatDisplayTime(timeStr) : "", facility, specialty !== "your doctor" ? specialty : ""].filter(Boolean);
        return { context: contextParts.join(" · ") || "Saved appointment", questions, prep };
      }

      let lastSavedAppointmentId = "";
      function renderAppointmentsPage() {
        const el = $("#page-appointments-content");
        if (!el) return;
        const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const upcoming = [...S.appointments].filter((item) => !item.date || item.date >= today).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
        const specialties = ["General physician", "Cardiology", "Dermatology", "Endocrinology", "Gastroenterology", "Neurology", "Obstetrics & gynecology", "Oncology", "Ophthalmology", "Orthopedics", "Pediatrics", "Psychiatry", "Pulmonology", "Urology", "Other"];
        const appointmentDayBadge = (dateStr) => {
          if (!dateStr) return "";
          const target = new Date(`${dateStr}T12:00:00`);
          const nowDay = new Date(`${today}T12:00:00`);
          if (Number.isNaN(target.getTime()) || Number.isNaN(nowDay.getTime())) return "";
          const diffDays = Math.round((target.getTime() - nowDay.getTime()) / 86400000);
          if (diffDays === 0) return '<span class="health-source-tag">Today</span>';
          if (diffDays === 1) return '<span class="health-source-tag">Tomorrow</span>';
          if (diffDays > 1) return `<span class="health-source-tag">In ${diffDays} days</span>`;
          return "";
        };
        const localDateOffset = (daysOffset) => {
          const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000 + daysOffset * 86400000);
          return d.toISOString().slice(0, 10);
        };
        const presetDates = [
          { label: "Today", value: today },
          { label: "Tomorrow", value: localDateOffset(1) },
          { label: "In 3 days", value: localDateOffset(3) },
          { label: "Next week", value: localDateOffset(7) },
        ];
        el.innerHTML = `<header class="feature-page-head"><div><span class="body-check-eyebrow">CARE PLANNER</span><h1>Upcoming appointments</h1><p>Add your visit details and generate a tailored visit guide for any saved appointment.</p></div>${upcoming.some((u) => u.emailStatus === "sent" || u.clinicEmail) ? '<button class="btn-sm btn-sec" type="button" id="btn-check-clinic-replies">Check clinic replies</button>' : ""}</header>
          <section class="appointment-layout">
            <form class="feature-card appointment-form" id="appointment-form"><h2>Add appointment</h2>
              <div class="ui-date-presets" role="group" aria-label="Quick appointment dates">${presetDates.map((p) => `<button type="button" class="ui-date-chip" data-date-preset="${p.value}">${p.label}</button>`).join("")}</div>
              <div class="feature-form-grid appointment-fields"><label class="ui-field">Date<input required type="date" name="date" min="${today}"></label><label class="ui-field" id="appointment-time-field">Time<input required type="time" name="time"><span class="ui-field-error" id="appointment-time-error" hidden></span></label></div>
              <div class="feature-form-grid appointment-fields"><label class="ui-field">Doctor or department<select name="clinician" id="appointment-clinician"><option value="">Select a specialty</option>${specialties.map((value) => `<option>${value}</option>`).join("")}</select><input name="customClinician" id="appointment-custom-clinician" maxlength="100" placeholder="Enter doctor or department" hidden></label><label class="ui-field">Hospital or clinic<input name="facility" maxlength="120" placeholder="Hospital or clinic name"></label></div>
              <label class="ui-field">Upcoming tests<textarea name="tests" rows="1" maxlength="500" placeholder="e.g. Blood sugar test, ECG, CBC"></textarea></label>
              <label class="ui-field">Appointment reminder<select name="reminderMinutes"><option value="0">No reminder</option><option value="60">1 hour before</option><option value="120">2 hours before</option></select><small class="ui-field-desc">Alerts run while Mr.Doc is open.</small></label>
              <button class="btn-sm btn-pri" id="btn-save-appointment" data-guide-id="btn-save-appointment" type="submit">Save appointment</button>
            </form>
            <section class="feature-card"><h2>Next visits</h2><div class="appointment-list">${upcoming.length ? upcoming.map((item, idx) => `<article class="appointment-item${item.id === lastSavedAppointmentId ? " appointment-item-saved" : ""}" data-appointment-id="${esc(item.id)}" tabindex="-1">${item.id === lastSavedAppointmentId ? '<strong class="appointment-saved-label">Saved to your planner</strong>' : ""}${item.emailStatus === "confirmed" ? `<strong class="appointment-saved-label">Confirmed by clinic</strong>` : item.emailStatus === "sent" ? `<strong class="appointment-saved-label">Request emailed (${esc(item.clinicEmail || "")})</strong>` : ""}<div class="appointment-card-top"><time>${esc(item.date ? formatDisplayDate(item.date, { includeWeekday: true }) : "Date not added")}${item.time ? ` · ${esc(formatDisplayTime(item.time))}` : ""}</time>${appointmentDayBadge(item.date)}</div><h3>${esc(item.clinician || "Appointment")}</h3><p>${esc(item.facility || "Location not added")}</p>${stringValue(item.tests).trim() ? `<div><b>Visit reason:</b> ${esc(item.tests)}</div>` : ""}${item.confirmationNote ? `<div><b>Clinic reply:</b> ${esc(item.confirmationNote)}</div>` : ""}<div><b>Reminder:</b> ${item.reminderMinutes ? `${item.reminderMinutes / 60} hour${item.reminderMinutes === 120 ? "s" : ""} before · while Mr.Doc is open` : "None"}</div><div class="appointment-item-actions"><button class="btn-sm btn-pri" type="button" data-visit-guide="${esc(item.id)}"${idx === 0 ? ' data-guide-id="btn-visit-questions"' : ""}>Generate guide</button><button class="btn-sm btn-sec" type="button" data-delete-appointment="${esc(item.id)}">Remove</button></div></article>`).join("") : renderEmptyStateHtml({ title: "No upcoming appointments", description: "Add a date above or pick Today / Tomorrow to prepare a visit guide.", iconSvg: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' })}</div></section>
          </section>`;
        el.querySelector("#btn-check-clinic-replies")?.addEventListener("click", async () => {
          const count = await checkAppointmentEmailReplies(true);
          if (!count) notify("No new clinic confirmation replies found yet.");
        });
        const form = el.querySelector("#appointment-form");
        const clinician = form.elements.clinician;
        const customClinician = form.elements.customClinician;
        const timeField = el.querySelector("#appointment-time-field");
        const timeError = el.querySelector("#appointment-time-error");
        const syncDatePresetChips = () => {
          const curVal = form.elements.date.value;
          el.querySelectorAll("[data-date-preset]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.datePreset === curVal);
          });
        };
        el.querySelectorAll("[data-date-preset]").forEach((btn) => {
          btn.addEventListener("click", () => {
            form.elements.date.value = btn.dataset.datePreset;
            syncDatePresetChips();
            validateAppointmentTime();
          });
        });
        const validateAppointmentTime = () => {
          const day = form.elements.date.value, time = form.elements.time.value;
          const when = day && time ? new Date(`${day}T${time}:00`).getTime() : NaN;
          const isPast = Number.isFinite(when) && when <= Date.now();
          const msg = isPast ? "Choose a future appointment time." : "";
          form.elements.time.setCustomValidity(msg);
          if (timeField) timeField.dataset.invalid = isPast ? "true" : "false";
          if (timeError) {
            timeError.textContent = msg;
            timeError.hidden = !isPast;
          }
          syncDatePresetChips();
        };
        form.elements.date.addEventListener("change", validateAppointmentTime);
        form.elements.time.addEventListener("change", validateAppointmentTime);
        clinician.addEventListener("change", () => { customClinician.hidden = clinician.value !== "Other"; customClinician.required = clinician.value === "Other"; if (customClinician.hidden) customClinician.value = ""; });

        // Mount Visit Guide modal on document.body so backdrop-filter blurs the entire screen including topbar and sidebar
        document.getElementById("appointment-guide-overlay")?.remove();
        const guideOverlay = document.createElement("div");
        guideOverlay.className = "appointment-guide-overlay";
        guideOverlay.id = "appointment-guide-overlay";
        guideOverlay.hidden = true;
        guideOverlay.innerHTML = `<section class="appointment-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="appointment-guide-title"><button class="appointment-guide-close" type="button" aria-label="Close visit guide">×</button><span class="body-check-eyebrow">VISIT GUIDE</span><h2 id="appointment-guide-title">Your tailored visit guide</h2><p class="appointment-guide-context" id="appointment-guide-context"></p><div class="guide-pages-viewport" id="appointment-guide-viewport"></div><div class="guide-pager"><div class="guide-pager-nav"><button class="btn-sm btn-sec" type="button" id="guide-prev-page" disabled>← Previous</button><span id="guide-page-indicator">Page 1 of 1</span><button class="btn-sm btn-sec" type="button" id="guide-next-page" disabled>Next →</button></div><button class="btn-sm btn-pri" type="button" id="guide-more-btn">Generate more questions ✨</button></div><small>Tailored from your saved appointment details. Your care team makes final medical instructions.</small></section>`;
        document.body.appendChild(guideOverlay);

        const viewport = guideOverlay.querySelector("#appointment-guide-viewport");
        const prevBtn = guideOverlay.querySelector("#guide-prev-page");
        const nextBtn = guideOverlay.querySelector("#guide-next-page");
        const pageIndicator = guideOverlay.querySelector("#guide-page-indicator");
        const moreBtn = guideOverlay.querySelector("#guide-more-btn");
        let activeGuideItem = null;
        let guidePages = [];
        let guidePageIndex = 0;

        const syncGuidePager = () => {
          pageIndicator.textContent = `Page ${guidePageIndex + 1} of ${guidePages.length}`;
          prevBtn.disabled = guidePageIndex <= 0;
          nextBtn.disabled = guidePageIndex >= guidePages.length - 1;
        };

        const scrollToGuidePage = (idx) => {
          guidePageIndex = Math.max(0, Math.min(guidePages.length - 1, idx));
          viewport.scrollTo({ left: guidePageIndex * viewport.clientWidth, behavior: "smooth" });
          syncGuidePager();
        };

        const appendGuidePage = (pageData) => {
          guidePages.push(pageData);
          const slide = document.createElement("div");
          slide.className = "guide-page-slide";
          const prep = window.MrDocRoutineUI?.buildAppointmentRoutinePrep?.(personalRecords(), S.doseEvents || []);
          const prepHtml = prep ? window.MrDocRoutineUI.renderAppointmentRoutinePrepHtml(prep) : "";
          slide.innerHTML = `<section><h3>${esc(pageData.title || "Questions for this visit")}</h3><ul>${pageData.questions.map((q) => `<li>${esc(q)}</li>`).join("")}</ul></section>${pageData.prep?.length ? `<section><h3>Before you go</h3><ul>${pageData.prep.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></section>` : ""}${idx === 0 || guidePages.length === 1 ? prepHtml : ""}`;
          viewport.appendChild(slide);
          syncGuidePager();
        };

        prevBtn.addEventListener("click", () => scrollToGuidePage(guidePageIndex - 1));
        nextBtn.addEventListener("click", () => scrollToGuidePage(guidePageIndex + 1));

        moreBtn.addEventListener("click", async () => {
          if (!activeGuideItem || moreBtn.disabled) return;
          moreBtn.disabled = true;
          moreBtn.textContent = "Generating…";
          const already = guidePages.flatMap((p) => p.questions).join(" | ");
          const details = `Date: ${activeGuideItem.date || "unspecified"}, Time: ${activeGuideItem.time || "unspecified"}, Clinic: ${activeGuideItem.facility || "unspecified"}, Specialty: ${activeGuideItem.clinician || "unspecified"}, Tests: ${activeGuideItem.tests || "none"}`;
          try {
            const res = await requestJson(CONFIG.endpoint, {
              prompt: `Generate 4 short, practical, patient-friendly questions specifically for this appointment (${details}). Return ONLY the 4 questions, one per line, starting with '- '. Do NOT repeat any of these: ${already}`,
              language: S.lang,
              voice: false,
              allowGuide: false,
            });
            const seen = new Set(guidePages.flatMap(p => p.questions).map(q => q.toLowerCase().replace(/[^a-z0-9]/g,"")));
            const lines = String(res.text || "")
              .split(/\r?\n/)
              .map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim())
              .filter((l) => { const key = l.toLowerCase().replace(/[^a-z0-9]/g, ""); if (l.length <= 10 || seen.has(key)) return false; seen.add(key); return true; })
              .slice(0, 5);
            if (!lines.length) throw new Error("empty");
            appendGuidePage({ title: `More questions (Set ${guidePages.length + 1})`, questions: lines, prep: [] });
          } catch (_) {
            notify("I could not generate a new set of questions. Your previous questions are still available. Please try again.", true);
          } finally {
            moreBtn.disabled = false;
            moreBtn.textContent = "Generate more questions ✨";
            requestAnimationFrame(() => scrollToGuidePage(guidePages.length - 1));
          }
        });

        const closeGuide = () => { guideOverlay.hidden = true; };
        guideOverlay.querySelector(".appointment-guide-close").addEventListener("click", closeGuide);
        guideOverlay.addEventListener("click", (event) => { if (event.target === guideOverlay) closeGuide(); });
        guideOverlay.addEventListener("keydown", (event) => { if (event.key === "Escape") closeGuide(); });

        el.querySelectorAll("[data-visit-guide]").forEach((button) => {
          button.addEventListener("click", () => {
            const item = S.appointments.find((a) => a.id === button.dataset.visitGuide);
            if (!item) return;
            activeGuideItem = item;
            guidePages = [];
            guidePageIndex = 0;
            viewport.innerHTML = "";
            const guide = buildTailoredVisitGuide(item);
            guideOverlay.querySelector("#appointment-guide-context").textContent = guide.context;
            const prep = window.MrDocRoutineUI?.buildAppointmentRoutinePrep?.(personalRecords(), S.doseEvents || []);
            appendGuidePage({ title: "Questions for this visit", questions: guide.questions, prep: guide.prep, routinePrep: prep });
            guideOverlay.hidden = false;
            viewport.scrollLeft = 0;
            guideOverlay.querySelector(".appointment-guide-close").focus();
          });
        });

        form.addEventListener("submit", (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const date = stringValue(data.get("date")), time = stringValue(data.get("time"));
          const when = new Date(`${date}T${time}:00`).getTime();
          if (!Number.isFinite(when) || when <= Date.now()) { notify("Choose an appointment time in the future.", true); return; }
          const values = { date, time, clinician: stringValue(data.get("clinician")) === "Other" ? stringValue(data.get("customClinician")) : stringValue(data.get("clinician")), facility: stringValue(data.get("facility")), tests: stringValue(data.get("tests")), notes: stringValue(data.get("notes")), reminderMinutes: [60,120].includes(Number(data.get("reminderMinutes"))) ? Number(data.get("reminderMinutes")) : 0 };
          const assistantDraft = currentAssistantState().drafts.find(draft => draft.id === visibleAssistantDraftId && draft.type === "appointment");
          if (assistantDraft?.values.id) values.id = assistantDraft.values.id;
          const saved = appActions.commit("appointment", values, { operationId: assistantDraft?.id });
          if (!saved.ok) { notify(saved.message, true); return; }
          const item = saved.item;
          voiceTasks?.reset(); lastSavedAppointmentId = item.id;
          document.dispatchEvent(new CustomEvent("mrdoc:appointment-saved", {detail:{id:item.id}}));
          renderAppointmentsPage();
          const message = "Saved in your appointment planner. Your saved appointment is highlighted. This does not book a hospital appointment.";
          notify(message);
          setTimeout(() => { const card = document.querySelector(`[data-appointment-id="${item.id}"]`); card?.scrollIntoView({behavior:"smooth", block:"center"}); card?.focus({preventScroll:true}); if (voice) speakText(message); }, 350);
        });
        el.querySelector("[data-go]")?.addEventListener("click", () => switchPage("records"));
        el.querySelectorAll("[data-delete-appointment]").forEach((button) => button.addEventListener("click", async () => {
          if (!await confirmAction({ title: "Remove appointment?", message: "Remove this saved appointment from your planner?", confirmLabel: "Remove" })) return;
          S.appointments = S.appointments.filter((item) => item.id !== button.dataset.deleteAppointment); save(); renderAppointmentsPage();
          notify("Appointment removed.");
        }));
      }

      function applyAppointmentDraft(draft, options = {}) {
        if (!draft || typeof draft !== "object") return;
        if (!options.stay) switchPage("appointments", { assistant: Boolean(options.assistant) });
        requestAnimationFrame(() => {
          const form = document.querySelector("#appointment-form");
          if (!form) return;
          const highlight = (el) => {
            if (!el) return;
            el.classList.add("vo-prefilled");
            setTimeout(() => el.classList.remove("vo-prefilled"), 4000);
          };
          if (draft.date && form.elements.date) {
            form.elements.date.value = draft.date;
            highlight(form.elements.date);
          }
          if (draft.time && form.elements.time && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(draft.time)) {
            form.elements.time.value = draft.time;
            highlight(form.elements.time);
          }
          if (draft.clinician && form.elements.clinician) {
            const opt = [...form.elements.clinician.options].find(
              (o) => o.value.toLowerCase() === draft.clinician.toLowerCase(),
            );
            if (opt) {
              form.elements.clinician.value = opt.value;
              highlight(form.elements.clinician);
            } else {
              form.elements.clinician.value = "Other";
              if (form.elements.customClinician) {
                form.elements.customClinician.hidden = false;
                form.elements.customClinician.value = draft.clinician;
                highlight(form.elements.customClinician);
              }
            }
          }
          if (draft.facility && form.elements.facility) {
            form.elements.facility.value = draft.facility === "Not specified" ? "" : draft.facility;
            highlight(form.elements.facility);
          }
          if (draft.tests && form.elements.tests) {
            form.elements.tests.value = draft.tests;
            highlight(form.elements.tests);
          }
          if (draft.reminderMinutes !== undefined && form.elements.reminderMinutes) form.elements.reminderMinutes.value = String(draft.reminderMinutes);
          form.elements.time.dispatchEvent(new Event("change"));
          form.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
          if (!options.voiceTask && !options.assistant && guideEngine && form.querySelector("#btn-save-appointment")) {
            setTimeout(() => guideEngine.startGuide("saveAppointment"), 260);
          }
        });
      }

      const familyRelations = [
        ["father", "Father", "👨"], ["mother", "Mother", "👩"], ["son", "Son", "👦"], ["daughter", "Daughter", "👧"],
      ];
      let familyRecordQuery = "";
      let familySelectedRecordId = "";
      let familyMobileDetailOpen = false;
      let familyJustSavedBanner = "";

      function memberInitials(name, fallback = "M") {
        const clean = String(name || "").trim();
        if (!clean) return String(fallback || "M").slice(0, 2).toUpperCase();
        const words = clean.split(/\s+/).filter(Boolean);
        if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
        return clean.slice(0, 2).toUpperCase();
      }

      function renderMemberAvatarHtml(photo, name, fallbackLabel = "M") {
        if (photo) return `<img src="${esc(resolveStoredFileUrl(photo))}" alt="">`;
        return `<span class="family-avatar-initials" aria-hidden="true">${esc(memberInitials(name, fallbackLabel))}</span>`;
      }

      function renderFamilyStepsHtml(step) {
        return `<nav class="family-steps-bar" aria-label="Family setup steps">
          <span class="family-step-pill ${step === 1 ? "is-active" : "is-done"}"><b>1</b><span>Your profile</span></span>
          <span class="family-step-sep" aria-hidden="true"></span>
          <span class="family-step-pill ${step === 2 ? "is-active" : ""}"><b>2</b><span>Your family</span></span>
        </nav>`;
      }

      function renderFamilyMemberEditorContent(el, options = {}) {
        if (!el) return;
        const onSaved = typeof options.onSaved === "function" ? options.onSaved : () => { familyInlineEditorOpen = false; renderFamilyRecordsPage(); };
        const onCancel = typeof options.onCancel === "function" ? options.onCancel : () => { familyInlineEditorOpen = false; renderFamilyRecordsPage(); };
        if (!S.familyRole) {
          S.familyRole = "custom";
          if (!S.familyCustomName && S.profile?.name) S.familyCustomName = S.profile.name;
        }
        const supportedMembers = S.familyMembers.filter((item) => item.relation !== S.familyRole && (familyRelations.some(([value]) => value === item.relation) || item.relation === "custom"));
        const selectedRelations = new Set(supportedMembers.filter((item) => item.relation !== "custom").map((item) => item.relation));
        const memberDrafts = new Map(supportedMembers.map((item) => [item.relation, { ...item }]));
        const customMembers = supportedMembers.filter((item) => item.relation === "custom").map((item) => ({ ...item }));
        const selfRoleName = familyRelations.find(([value]) => value === S.familyRole)?.[1] || "Custom";
        const selfDisplayName = S.familySelfName || (S.familyRole === "custom" ? S.familyCustomName : "") || selfRoleName;
        el.innerHTML = `<section class="family-section family-self-summary">
            <div class="family-self-summary-top">
              <div class="family-self-summary-id">
                <span class="family-avatar family-avatar-sm">${renderMemberAvatarHtml(S.familySelfPhoto, selfDisplayName, selfRoleName)}</span>
                <div>
                  <span class="family-self-summary-eyebrow">Your profile</span>
                  <div class="family-self-summary-line"><b id="family-self-summary-name">${esc(selfDisplayName)}</b><small>${esc(selfRoleName)}${S.familySelfAge ? ` · Age ${esc(S.familySelfAge)}` : ""}</small></div>
                </div>
              </div>
              <div class="family-self-summary-actions">
                <button class="btn-sm btn-sec" id="toggle-self-details" type="button" aria-expanded="false">Edit</button>
              </div>
            </div>
            <div class="family-self-edit-drawer" id="family-self-edit-drawer" hidden>
              <div class="family-member-edit-grid">
                <label>Your name<input id="family-self-name" value="${esc(S.familySelfName || (S.familyRole === "custom" ? S.familyCustomName : ""))}" maxlength="60" placeholder="Enter your name"></label>
                <label>Age<input id="family-self-age" type="number" min="0" max="120" value="${esc(S.familySelfAge || "")}" placeholder="Age"></label>
                <div class="family-photo-upload"><span class="family-photo-label">Photo (optional)</span><label class="btn-sm btn-sec family-photo-btn">Upload photo<input id="family-self-photo" type="file" accept="image/*" hidden></label></div>
              </div>
            </div>
          </section>
          <section class="family-section family-setup-step" id="family-selection-step">
            <div class="family-step-row-head">
              <h2>Add or edit family members</h2>
              <div class="family-pick-chips">${familyRelations.filter(([value]) => value !== S.familyRole).map(([value, label]) => `<button class="family-role-chip family-pick-chip ${selectedRelations.has(value) ? "selected" : ""}" type="button" data-family-pick="${value}" aria-pressed="${selectedRelations.has(value)}"><b>${selectedRelations.has(value) ? `✓ ${label}` : `＋ ${label}`}</b></button>`).join("")}${S.familyRole !== "custom" || true ? `<button class="family-role-chip family-pick-chip family-custom-card ${customMembers.length ? "selected" : ""}" type="button" id="toggle-custom-family" aria-expanded="false"><b>${customMembers.length ? "Edit custom" : "＋ Custom"}</b></button>` : ""}</div>
            </div>
            <form class="family-custom-form" id="family-custom-form" novalidate hidden>
              <label>Member name
                <input name="name" maxlength="60" placeholder="Enter their name">
                <span class="field-inline-error" id="family-custom-name-error" role="alert" hidden></span>
              </label>
              <label>Age<input name="age" type="number" min="0" max="120" placeholder="Age"></label>
              <button class="btn-sm btn-sec" type="submit">Add member</button>
            </form>
            <div class="family-added-list" id="family-added-list" aria-live="polite"></div>
            <div class="family-setup-footer">
              <button class="btn-sm btn-sec" id="family-step-back" type="button">Close</button>
              <div class="family-footer-save-group">
                <span class="field-inline-error" id="family-save-error" role="alert" hidden></span>
                <span class="family-save-status" id="family-save-status" aria-live="polite"></span>
                <button class="btn-sm btn-pri family-confirm" id="confirm-family-selection" type="button">Save family</button>
              </div>
            </div>
          </section>`;
        const selfEditDrawer = el.querySelector("#family-self-edit-drawer");
        const toggleSelfBtn = el.querySelector("#toggle-self-details");
        toggleSelfBtn?.addEventListener("click", () => {
          const open = selfEditDrawer.hidden;
          selfEditDrawer.hidden = !open;
          toggleSelfBtn.setAttribute("aria-expanded", String(open));
          toggleSelfBtn.textContent = open ? "Done" : "Edit";
          if (open) el.querySelector("#family-self-name")?.focus();
        });
        el.querySelector("#family-step-back")?.addEventListener("click", onCancel);
        const details = el.querySelector("#family-added-list");
        const saveErrorEl = el.querySelector("#family-save-error");
        const clearGlobalSaveError = () => {
          if (saveErrorEl) {
            saveErrorEl.textContent = "";
            saveErrorEl.hidden = true;
          }
        };
        const allDrafts = () => [...selectedRelations].map((relation) => {
          let member = memberDrafts.get(relation);
          if (!member) {
            member = { id: crypto.randomUUID(), relation, name: "", age: "", photo: "", records: [] };
            memberDrafts.set(relation, member);
          }
          return member;
        }).concat(customMembers);
        const renderDrafts = () => {
          const draftsList = allDrafts();
          clearGlobalSaveError();
          details.innerHTML = draftsList.map((member, idx) => {
            const relation = familyRelations.find(([value]) => value === member.relation);
            const relationLabel = relation?.[1] || "Custom";
            const relationWord = relationLabel.toLowerCase();
            const display = member.name?.trim() || `New ${relationWord}`;
            const startOpen = !member.name?.trim() || idx === draftsList.length - 1;
            return `<details class="family-member-accordion family-edit-item" data-family-draft="${esc(member.relation)}" ${startOpen ? "open" : ""}>
              <summary class="family-member-summary">
                <span class="family-avatar family-avatar-sm">${renderMemberAvatarHtml(member.photo, member.name, relationLabel)}</span>
                <span class="family-member-summary-copy"><b data-family-live-name>${esc(display)}</b><small data-family-live-meta>${esc(relationLabel)}${member.age ? ` · Age ${esc(member.age)}` : ""}</small></span>
                <span class="family-member-expand-hint">Edit</span>
              </summary>
              <div class="family-member-body">
                <div class="family-member-edit-grid">
                  <label>Full name
                    <input data-family-name value="${esc(member.name || "")}" maxlength="60" placeholder="Enter ${esc(relationWord)}'s name">
                    <span class="field-inline-error" data-family-name-error role="alert" hidden></span>
                  </label>
                  <label>Age<input data-family-age type="number" min="0" max="120" value="${esc(member.age || "")}" placeholder="Age"></label>
                  <div class="family-photo-upload"><span class="family-photo-label">Photo (optional)</span><label class="btn-sm btn-sec family-photo-btn">Upload photo<input data-family-photo type="file" accept="image/*" hidden></label></div>
                </div>
                <div class="family-member-actions">
                  <button class="btn-sm btn-sec" type="button" data-rename-family>Rename</button>
                  <button class="btn-sm btn-danger-ghost" type="button" data-remove-family="${esc(member.relation)}">Remove</button>
                </div>
              </div>
            </details>`;
          }).join("") || `<p class="family-empty">Select a role above to add a family member.</p>`;
          details.querySelectorAll(".family-edit-item").forEach((row) => {
            const relation = row.dataset.familyDraft;
            const member = relation === "custom" ? customMembers[0] : memberDrafts.get(relation);
            const relationLabel = familyRelations.find(([value]) => value === relation)?.[1] || "Custom";
            const nameField = row.querySelector("[data-family-name]");
            const nameErr = row.querySelector("[data-family-name-error]");
            nameField.addEventListener("input", (event) => {
              member.name = event.target.value;
              row.querySelector("[data-family-live-name]").textContent = event.target.value.trim() || `New ${relationLabel.toLowerCase()}`;
              if (event.target.value.trim()) {
                nameField.classList.remove("is-invalid");
                nameField.removeAttribute("aria-invalid");
                if (nameErr) { nameErr.textContent = ""; nameErr.hidden = true; }
                clearGlobalSaveError();
              }
            });
            row.querySelector("[data-family-age]").addEventListener("input", (event) => {
              member.age = event.target.value;
              row.querySelector("[data-family-live-meta]").textContent = `${relationLabel}${member.age ? ` · Age ${member.age}` : ""}`;
            });
            row.querySelector("[data-rename-family]").addEventListener("click", () => {
              row.open = true;
              nameField.focus();
              nameField.select();
            });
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
                let photo = "";
                if (cloudAuth) {
                  try { photo = await uploadAvatarToStorage(blob, "family_photo", member.id); } catch (_) {}
                }
                if (!photo) {
                  photo = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });
                }
                member.photo = String(photo);
                row.querySelector(".family-avatar").innerHTML = renderMemberAvatarHtml(member.photo, member.name, relationLabel);
              } catch (_) { notify("That photo could not be loaded. Choose another image.", true); }
            });
            row.querySelector("[data-remove-family]").addEventListener("click", () => {
              if (relation === "custom") customMembers.splice(0, customMembers.length);
              else {
                selectedRelations.delete(relation);
                memberDrafts.set(relation, member);
                const card = el.querySelector(`[data-family-pick="${relation}"]`);
                if (card) {
                  card.classList.remove("selected");
                  card.setAttribute("aria-pressed", "false");
                  const relLabel = familyRelations.find(([value]) => value === relation)?.[1] || "member";
                  card.querySelector("b").textContent = `＋ ${relLabel}`;
                }
              }
              if (relation === "custom") {
                const customCard = el.querySelector("#toggle-custom-family");
                customCard?.classList.remove("selected");
                if (customCard) customCard.querySelector("b").textContent = "＋ Custom";
              }
              renderDrafts();
            });
          });
        };
        renderDrafts();
        el.querySelectorAll("[data-family-pick]").forEach((button) => button.addEventListener("click", () => {
          const relation = button.dataset.familyPick;
          if (selectedRelations.has(relation)) selectedRelations.delete(relation); else selectedRelations.add(relation);
          button.classList.toggle("selected", selectedRelations.has(relation));
          button.setAttribute("aria-pressed", String(selectedRelations.has(relation)));
          const relationLabel = familyRelations.find(([value]) => value === relation)?.[1] || "member";
          button.querySelector("b").textContent = selectedRelations.has(relation) ? `✓ ${relationLabel}` : `＋ ${relationLabel}`;
          renderDrafts();
        }));
        const customToggle = el.querySelector("#toggle-custom-family");
        const customForm = el.querySelector("#family-custom-form");
        const customErr = el.querySelector("#family-custom-name-error");
        customToggle?.addEventListener("click", () => {
          customForm.hidden = !customForm.hidden;
          customToggle.setAttribute("aria-expanded", String(!customForm.hidden));
          customForm.querySelector("button[type=submit]").textContent = customMembers.length ? "Update member" : "Add member";
          if (customMembers.length) {
            customForm.elements.name.value = customMembers[0].name;
            customForm.elements.age.value = customMembers[0].age || "";
          }
          if (!customForm.hidden) customForm.elements.name.focus();
        });
        customForm.elements.name?.addEventListener("input", () => {
          if (customForm.elements.name.value.trim()) {
            customForm.elements.name.classList.remove("is-invalid");
            if (customErr) { customErr.textContent = ""; customErr.hidden = true; }
          }
        });
        customForm.addEventListener("submit", (event) => {
          event.preventDefault();
          const name = customForm.elements.name.value.trim();
          if (!name) {
            customForm.elements.name.classList.add("is-invalid");
            if (customErr) { customErr.textContent = "Enter the family member's name."; customErr.hidden = false; }
            customForm.elements.name.focus();
            return;
          }
          if (customMembers.length) { customMembers[0].name = name; customMembers[0].age = customForm.elements.age.value; }
          else customMembers.push({ id: crypto.randomUUID(), relation: "custom", name, age: customForm.elements.age.value, photo: "", records: [] });
          customForm.hidden = true;
          customToggle.classList.add("selected");
          customToggle.setAttribute("aria-expanded", "false");
          customToggle.querySelector("b").textContent = "Edit custom";
          renderDrafts();
        });
        const selfName = el.querySelector("#family-self-name");
        const selfAge = el.querySelector("#family-self-age");
        selfName?.addEventListener("input", () => {
          const val = selfName.value.trim() || selfRoleName;
          const summaryName = el.querySelector("#family-self-summary-name");
          if (summaryName) summaryName.textContent = val;
        });
        const saveSelfPhoto = el.querySelector("#family-self-photo");
        saveSelfPhoto.addEventListener("change", async (event) => {
          const file = event.target.files?.[0]; if (!file) return;
          if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) { notify("Choose an image under 8 MB.", true); event.target.value = ""; return; }
          try {
            const bitmap = await createImageBitmap(file); const scale = Math.min(1, 240 / Math.max(bitmap.width, bitmap.height));
            const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale)); canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.78)); if (!blob) throw new Error("Image could not be prepared");
            let photo = "";
            if (cloudAuth) {
              try { photo = await uploadAvatarToStorage(blob, "self_photo"); } catch (_) {}
            }
            if (!photo) {
              photo = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });
            }
            S.familySelfPhoto = String(photo);
            el.querySelector(".family-self-summary-id .family-avatar").innerHTML = renderMemberAvatarHtml(S.familySelfPhoto, selfName?.value || selfDisplayName, selfRoleName);
          } catch (_) { notify("That photo could not be loaded. Choose another image.", true); }
        });
        el.querySelector("#confirm-family-selection").addEventListener("click", () => {
          const previousFamily = { members: S.familyMembers, selected: S.familySelectedMemberId, name: S.familySelfName, age: S.familySelfAge, custom: S.familyCustomName };
          S.familySelfName = selfName.value.trim(); S.familySelfAge = selfAge.value;
          if (S.familyRole === "custom" && S.familySelfName) S.familyCustomName = S.familySelfName;
          const drafts = allDrafts();
          const unnamedMembers = drafts.filter((member) => !member.name.trim());
          if (unnamedMembers.length) {
            unnamedMembers.forEach((member) => {
              const row = details.querySelector(`[data-family-draft="${member.relation}"]`);
              if (!row) return;
              row.open = true;
              const field = row.querySelector("[data-family-name]");
              const errEl = row.querySelector("[data-family-name-error]");
              const relLabel = familyRelations.find(([value]) => value === member.relation)?.[1] || "member";
              if (field) {
                field.classList.add("is-invalid");
                field.setAttribute("aria-invalid", "true");
              }
              if (errEl) {
                errEl.textContent = `Enter ${relLabel.toLowerCase()}'s name before saving.`;
                errEl.hidden = false;
              }
            });
            const firstUnnamed = details.querySelector(`[data-family-draft="${unnamedMembers[0].relation}"] [data-family-name]`);
            if (saveErrorEl) {
              saveErrorEl.textContent = "Fill in the highlighted name field above to save.";
              saveErrorEl.hidden = false;
            }
            firstUnnamed?.scrollIntoView({ behavior: "smooth", block: "center" });
            firstUnnamed?.focus();
            return;
          }
          const removedWithReports = S.familyMembers.filter((savedMember) => savedMember.records?.length && !drafts.some((draft) => draft.id === savedMember.id));
          if (removedWithReports.length && !window.confirm(`Removing ${removedWithReports.map((item) => item.name || "a family member").join(", ")} will also delete their saved health reports. Continue?`)) return;
          const saved = appActions.commit("family", { members: drafts.map((member) => ({ ...member, name: member.name.trim() })), familySelfName: S.familySelfName, familySelfAge: S.familySelfAge, familyCustomName: S.familyCustomName });
          if (!saved.ok) {
            S.familySelfName = previousFamily.name; S.familySelfAge = previousFamily.age; S.familyCustomName = previousFamily.custom;
            if (saveErrorEl) { saveErrorEl.textContent = saved.message || "Could not save family."; saveErrorEl.hidden = false; }
            return;
          }
          clearGlobalSaveError();
          const saveStatus = el.querySelector("#family-save-status");
          if (saveStatus) saveStatus.textContent = "Saved";
          familyJustSavedBanner = drafts.length
            ? `Family saved (${drafts.length} member${drafts.length === 1 ? "" : "s"}).`
            : "Your profile is saved.";
          document.dispatchEvent(new Event("mrdoc:family-saved"));
          onSaved();
          notify("Family saved.");
        });
      }

      function renderFamilyPage() {
        familyInlineEditorOpen = true;
        renderFamilyRecordsPage();
      }

      let familyCircleOverview = null;
      let familyLatestInvite = null;
      let familyPollTimer = null;
      let familyInviteBusy = false;
      let familyInviteError = "";
      let familyInviteAutoRequested = false;
      const seenMissedAlertIds = new Set();

      async function createFamilyInviteCode(showToast = false) {
        if (!cloudAuth?.user?.id || familyInviteBusy) return;
        familyInviteBusy = true;
        familyInviteError = "";
        const slot = $("#family-circle-slot") || $("#page-family-records-content");
        if (slot && activePage === "family-records") mountFamilyCircleSection(slot);
        try {
          const res = await requestJson("/api/family/invite", {
            displayName: S.familySelfName || S.profile?.name || cloudAuth?.user?.username || "Owner",
          }, undefined, 15000);
          familyLatestInvite = res;
          await fetchFamilyCircleOverview(true);
          if (showToast) notify("24-hour single-use QR & invite code ready.");
        } catch (err) {
          familyInviteError = err?.message || "Could not create invite code.";
          if (showToast) notify(familyInviteError, true);
        } finally {
          familyInviteBusy = false;
          const refreshedSlot = $("#family-circle-slot") || $("#page-family-records-content");
          if (refreshedSlot && activePage === "family-records") mountFamilyCircleSection(refreshedSlot);
        }
      }

      async function fetchFamilyCircleOverview(forceRender = false) {
        if (!cloudAuth?.user?.id) return;
        try {
          const res = await requestJson("/api/family/circle", undefined, undefined, 15000);
          if (res?.success) {
            familyCircleOverview = res;
            for (const al of (res.alerts || [])) {
              if (al?.id && !seenMissedAlertIds.has(al.id)) {
                seenMissedAlertIds.add(al.id);
                notify(al.message || `${al.displayName} missed a scheduled medicine.`);
              }
            }
            if (forceRender || activePage === "family-records") {
              const slot = $("#family-circle-slot") || $("#page-family-records-content");
              if (slot) mountFamilyCircleSection(slot);
            }
            if (activePage === "routine") renderRoutinePage();
          }
        } catch (_) {}
      }

      function ensureFamilyCirclePolling() {
        if (familyPollTimer) return;
        const interval = window.MrDocRoutineUI?.FAMILY_POLL_INTERVAL_MS || 30000;
        familyPollTimer = setInterval(() => {
          if (cloudAuth?.user?.id && document.visibilityState !== "hidden") {
            void fetchFamilyCircleOverview(false);
          }
        }, interval);
      }

      function mountFamilyCircleSection(container) {
        const ui = window.MrDocRoutineUI;
        if (!container || !ui?.renderFamilyCirclePanelHtml) return;
        const slot = container.id === "family-circle-slot"
          ? container
          : (container.querySelector("#family-circle-slot") || container);
        slot.querySelector("#family-circle-section")?.remove();
        const wrap = document.createElement("div");
        wrap.innerHTML = ui.renderFamilyCirclePanelHtml({
          overview: familyCircleOverview,
          latestInvite: familyLatestInvite,
          signedIn: Boolean(cloudAuth?.user?.id),
          inviteBusy: familyInviteBusy,
          inviteError: familyInviteError,
        });
        const card = wrap.firstElementChild;
        if (!card) return;
        slot.appendChild(card);

        if (familyLatestInvite?.inviteCode) {
          const qrCanvas = card.querySelector("#family-invite-qr");
          const joinUrl = `${window.location.origin}${window.location.pathname}?join=${encodeURIComponent(familyLatestInvite.inviteCode)}#page=family-records`;
          if (qrCanvas) renderQrToCanvas(qrCanvas, joinUrl);
        }

        const joinCodeInput = card.querySelector("#family-join-code");
        const joinCodeError = card.querySelector("#family-join-code-error");
        const joinFormError = card.querySelector("#family-join-form-error");
        const urlJoinCode = new URLSearchParams(window.location.search).get("join")?.trim().toUpperCase();
        if (urlJoinCode && joinCodeInput && !joinCodeInput.value) {
          joinCodeInput.value = urlJoinCode;
        }
        joinCodeInput?.addEventListener("input", () => {
          if (joinCodeInput.value.trim()) {
            joinCodeInput.classList.remove("is-invalid");
            if (joinCodeError) { joinCodeError.textContent = ""; joinCodeError.hidden = true; }
            if (joinFormError) { joinFormError.textContent = ""; joinFormError.hidden = true; }
          }
        });

        card.querySelector("#btn-family-signin-prompt")?.addEventListener("click", () => {
          window.location.href = "/entry/index.html";
        });
        card.querySelector("#btn-create-family-invite")?.addEventListener("click", () => {
          void createFamilyInviteCode(true);
        });
        card.querySelector("#btn-copy-family-invite")?.addEventListener("click", async () => {
          const code = familyLatestInvite?.inviteCode || "";
          if (!code) return;
          try { await navigator.clipboard.writeText(code); notify("Invite code copied."); } catch (_) { notify(`Code: ${code}`); }
        });
        card.querySelector("#family-join-form")?.addEventListener("submit", async (ev) => {
          ev.preventDefault();
          const code = joinCodeInput?.value.trim().toUpperCase() || "";
          const name = card.querySelector("#family-join-name")?.value.trim() || S.profile?.name || "Member";
          if (!cloudAuth?.user?.id) {
            if (joinFormError) { joinFormError.textContent = "Sign in with your account first to join a family circle."; joinFormError.hidden = false; }
            return;
          }
          if (!code) {
            joinCodeInput?.classList.add("is-invalid");
            if (joinCodeError) { joinCodeError.textContent = "Enter the 8-character invite code."; joinCodeError.hidden = false; }
            joinCodeInput?.focus();
            return;
          }
          try {
            await requestJson("/api/family/join", { code, displayName: name }, undefined, 15000);
            familyLatestInvite = null;
            familyInviteAutoRequested = false;
            await fetchFamilyCircleOverview(true);
            notify("Joined family circle.");
          } catch (err) {
            const msg = err?.message || "Could not join family circle.";
            if (joinFormError) { joinFormError.textContent = msg; joinFormError.hidden = false; }
          }
        });
        card.querySelectorAll("[data-family-revoke]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const memberUserId = btn.dataset.familyRevoke;
            if (!memberUserId) return;
            try {
              await requestJson("/api/family/revoke", { memberUserId }, undefined, 15000);
              await fetchFamilyCircleOverview(true);
              notify("Member access revoked immediately.");
            } catch (err) {
              notify(err?.message || "Could not revoke access.", true);
            }
          });
        });
        if (cloudAuth?.user?.id) {
          ensureFamilyCirclePolling();
          if (!familyCircleOverview) void fetchFamilyCircleOverview(true);
          if (!familyLatestInvite?.inviteCode && !familyInviteAutoRequested && !familyInviteBusy) {
            familyInviteAutoRequested = true;
            void createFamilyInviteCode(false);
          }
        }
      }

      function renderFamilyRecordsPage() {
        const el = $("#page-family-records-content");
        if (!el) return;
        const members = S.familyMembers || [];
        let member = members.find((item) => item.id === S.familySelectedMemberId) || members[0] || null;
        if (member) S.familySelectedMemberId = member.id;
        const relationLabel = member ? (familyRelations.find(([value]) => value === member.relation)?.[1] || "Family member") : "";
        const memberName = member ? (member.name || relationLabel) : "";
        const allRecords = member ? [...(member.records || [])].sort((a, b) => (b.date || "").localeCompare(a.date || "")) : [];
        const query = familyRecordQuery.trim().toLocaleLowerCase();
        const filteredRecords = query
          ? allRecords.filter((r) => [r.title, r.facility, r.date, r.recordType].join(" ").toLocaleLowerCase().includes(query))
          : allRecords;
        const selectedRecord = filteredRecords.find((r) => r.id === familySelectedRecordId) || filteredRecords[0] || null;
        if (selectedRecord) familySelectedRecordId = selectedRecord.id;
        const savedNoticeHtml = familyJustSavedBanner
          ? `<div class="family-saved-banner" role="status"><span>✓ ${esc(familyJustSavedBanner)}</span><button type="button" class="family-saved-dismiss" aria-label="Dismiss saved confirmation">×</button></div>`
          : "";
        const foldersSectionHtml = members.length
          ? `<nav class="family-switcher" aria-label="Switch family member">${members.map((item) => {
              const itemRelation = familyRelations.find(([value]) => value === item.relation)?.[1] || "Member";
              const itemName = item.name || itemRelation;
              const count = (item.records || []).length;
              return `<button type="button" class="family-switcher-pill${item.id === member.id ? " selected" : ""}" data-family-record-member="${esc(item.id)}" aria-pressed="${item.id === member.id}"><span class="family-avatar family-avatar-sm">${renderMemberAvatarHtml(item.photo, itemName, itemRelation)}</span><span class="family-switcher-copy"><b>${esc(itemName)}</b><small>${count} report${count === 1 ? "" : "s"}</small></span></button>`;
            }).join("")}</nav>
            <section class="family-section family-records-panel">
              <div class="family-records-panel-head">
                <div class="family-records-person">
                  <span class="family-avatar">${renderMemberAvatarHtml(member.photo, memberName, relationLabel)}</span>
                  <div>
                    <h2>${esc(memberName)}’s records</h2>
                    <p>${esc(relationLabel)}${member.age ? ` · Age ${esc(member.age)}` : ""}</p>
                  </div>
                </div>
                <label class="btn-sm btn-pri family-report-upload" for="family-report-file">＋ Add report for ${esc(memberName)}</label>
                <input id="family-report-file" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" hidden>
              </div>
              ${allRecords.length === 0 ? `
                <div class="family-health-record-empty">
                  <b>No reports for ${esc(memberName)} yet</b>
                  <p>Add a prescription, lab report, or health document to keep it under ${esc(memberName)}’s profile.</p>
                </div>
              ` : `
                <div class="records-workspace family-records-workspace" data-mobile-detail="${familyMobileDetailOpen ? "true" : "false"}">
                  <div class="records-list-pane">
                    <div class="record-library">
                      <label class="sr-only" for="family-record-search">Search ${esc(memberName)}’s records</label>
                      <input id="family-record-search" type="search" placeholder="Search ${esc(memberName)}’s reports" value="${esc(familyRecordQuery)}">
                      <div class="record-results" id="family-record-results">
                        ${filteredRecords.length ? filteredRecords.map((record) => {
                          const needsReview = Boolean(record.reviewRequired || (record.medicines || []).some((m) => isMedicineLowConfidence(m)));
                          const metaText = [record.facility, record.date ? formatDisplayDate(record.date) : ""].filter(Boolean).join(" · ") || record.recordType || "Health report";
                          return `<button type="button" class="record-choice" data-family-record-id="${esc(record.id)}" aria-pressed="${selectedRecord?.id === record.id}"><span class="record-choice-title">${esc(record.title || record.recordType || "Health report")}</span><span class="record-choice-meta">${esc(metaText)}</span>${needsReview ? `<span class="needs-review-pill record-choice-status">Needs review</span>` : ""}</button>`;
                        }).join("") : `<p class="note">No matching reports for ${esc(memberName)}.</p>`}
                      </div>
                    </div>
                  </div>
                  <div class="records-detail-pane">
                    <button class="btn-sm btn-sec records-mobile-back" id="family-mobile-back" type="button">← ${esc(memberName)}’s reports</button>
                    ${selectedRecord ? `<article class="family-health-record rec-card">
                      <div class="family-health-record-meta"><span>${esc(selectedRecord.recordType || "Medical report")}</span><time>${esc(selectedRecord.date ? formatDisplayDate(selectedRecord.date) : "Date not shown")}</time></div>
                      <h3>${esc(selectedRecord.title || selectedRecord.recordType || "Health report")}</h3>
                      ${selectedRecord.facility ? `<p class="family-record-source">${esc(selectedRecord.facility)}${selectedRecord.doctorName ? ` · ${esc(selectedRecord.doctorName)}` : ""}</p>` : ""}
                      ${selectedRecord.summary ? `<p>${esc(selectedRecord.summary)}</p>` : ""}
                      ${selectedRecord.diagnoses?.length ? `<p><b>Conditions written in report:</b> ${esc(dedupeConditions(selectedRecord.diagnoses).join(" · "))}</p>` : ""}
                      ${selectedRecord.bodySite ? `<p><b>Body area:</b> ${esc(selectedRecord.bodySite)}</p>` : ""}
                      ${selectedRecord.injuryDescription ? `<p><b>Injury:</b> ${esc(selectedRecord.injuryDescription)}</p>` : ""}
                      ${selectedRecord.labTests?.length ? `<details open><summary>Recorded lab results (${selectedRecord.labTests.length})</summary><ul>${selectedRecord.labTests.map((test) => `<li><b>${esc(test.test || "Test")}:</b> ${esc([test.value, test.unit].filter(Boolean).join(" "))}${test.status ? ` · ${esc(test.status)}` : ""}</li>`).join("")}</ul></details>` : ""}
                      ${selectedRecord.medicines?.length ? `<details open><summary>Medicines listed (${selectedRecord.medicines.length})</summary><ul>${selectedRecord.medicines.map((medicine) => `<li><b>${esc(medicine.name || "Medicine")}</b>${medicine.dosage ? ` · ${esc(medicine.dosage)}` : ""}${medicine.frequency ? ` · ${esc(formatScheduleFreq(medicine.frequency))}` : ""}</li>`).join("")}</ul></details>` : ""}
                      ${selectedRecord.verbatimTranscription ? `<details><summary>View extracted report text</summary><pre>${esc(selectedRecord.verbatimTranscription)}</pre></details>` : ""}
                      ${selectedRecord.selfCareTips?.length ? `<details><summary>Care suggestions from this report</summary><ul>${[...new Set(selectedRecord.selfCareTips)].map((tip) => `<li>${esc(tip)}</li>`).join("")}</ul></details>` : ""}
                      ${isSafeFileDownloadUrl(selectedRecord.fileUrl) ? `<p><a class="btn-sm btn-sec" href="${esc(resolveStoredFileUrl(selectedRecord.fileUrl))}&download=1" download="${esc(selectedRecord.fileName || "family-record")}">Download original file</a></p>` : ""}
                      <small>Report details are extracted from the uploaded document. Confirm medical instructions with ${esc(memberName)}’s clinician.</small>
                    </article>` : ""}
                  </div>
                </div>
              `}
            </section>`
          : `<section class="family-section family-records-panel family-records-quiet">
              <div class="family-records-quiet-row">
                <div>
                  <h2>Separate family reports (on this device)</h2>
                  <p>Keep another family member’s prescriptions and lab reports organized separately from yours.</p>
                </div>
                <button class="btn-sm btn-sec" type="button" id="family-records-add-btn">＋ Add family member</button>
              </div>
            </section>`;

        el.innerHTML = `<header class="feature-page-head family-records-head">
            <div>
              <h1>Family</h1>
              <p>Connect by QR or code for dose-status alerts, and keep separate family health reports below.</p>
            </div>
            <button class="btn-sm btn-sec" type="button" id="edit-family-profiles" aria-expanded="${familyInlineEditorOpen ? "true" : "false"}">${familyInlineEditorOpen ? "Hide member editor" : "Manage members"}</button>
          </header>
          ${savedNoticeHtml}
          <div id="family-circle-slot"></div>
          <div class="family-inline-editor-wrap" id="family-inline-editor" ${familyInlineEditorOpen ? "" : "hidden"}></div>
          ${foldersSectionHtml}`;

        familyJustSavedBanner = "";
        mountFamilyCircleSection(el);

        const editorHost = el.querySelector("#family-inline-editor");
        if (familyInlineEditorOpen && editorHost) {
          renderFamilyMemberEditorContent(editorHost, {
            onSaved: () => {
              familyInlineEditorOpen = false;
              renderFamilyRecordsPage();
            },
            onCancel: () => {
              familyInlineEditorOpen = false;
              renderFamilyRecordsPage();
            },
          });
        }

        el.querySelector(".family-saved-dismiss")?.addEventListener("click", () => {
          el.querySelector(".family-saved-banner")?.remove();
        });
        const toggleEditor = () => {
          familyInlineEditorOpen = !familyInlineEditorOpen;
          renderFamilyRecordsPage();
          if (familyInlineEditorOpen) {
            el.querySelector("#family-inline-editor")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
        };
        el.querySelector("#edit-family-profiles")?.addEventListener("click", toggleEditor);
        el.querySelector("#family-records-add-btn")?.addEventListener("click", () => {
          familyInlineEditorOpen = true;
          renderFamilyRecordsPage();
          el.querySelector("#family-inline-editor")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
        el.querySelectorAll("[data-family-record-member]").forEach((button) => button.addEventListener("click", () => {
          S.familySelectedMemberId = button.dataset.familyRecordMember;
          familyRecordQuery = "";
          familySelectedRecordId = "";
          familyMobileDetailOpen = false;
          save();
          renderFamilyRecordsPage();
        }));
        el.querySelector("#family-record-search")?.addEventListener("input", (event) => {
          familyRecordQuery = event.target.value;
          familyMobileDetailOpen = false;
          renderFamilyRecordsPage();
          const input = el.querySelector("#family-record-search");
          if (input) {
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
          }
        });
        el.querySelectorAll("[data-family-record-id]").forEach((button) => button.addEventListener("click", () => {
          familySelectedRecordId = button.dataset.familyRecordId;
          familyMobileDetailOpen = true;
          renderFamilyRecordsPage();
        }));
        el.querySelector("#family-mobile-back")?.addEventListener("click", () => {
          familyMobileDetailOpen = false;
          renderFamilyRecordsPage();
        });
        el.querySelector("#family-report-file")?.addEventListener("change", (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file && member) confirmUploadFile(file, member.id, () => el.querySelector("#family-report-file")?.click());
        });
        const famView = $("#view-family-records");
        if (famView && !famView.dataset.dropBound) {
          famView.dataset.dropBound = "1";
          for (const evt of ["dragenter", "dragover"]) {
            famView.addEventListener(evt, (e) => {
              if (![...(e.dataTransfer?.types || [])].includes("Files")) return;
              e.preventDefault();
              famView.classList.add("drag-over");
            });
          }
          famView.addEventListener("dragleave", (e) => {
            if (!famView.contains(e.relatedTarget)) famView.classList.remove("drag-over");
          });
          famView.addEventListener("drop", (e) => {
            if (!e.dataTransfer?.files?.length) return;
            e.preventDefault();
            famView.classList.remove("drag-over");
            if (e.dataTransfer.files.length !== 1) return notify("Please upload one report at a time.", true);
            const targetId = S.familySelectedMemberId || S.familyMembers[0]?.id || "";
            if (targetId) confirmUploadFile(e.dataTransfer.files[0], targetId, () => $("#family-report-file")?.click());
          });
        }
      }

      const WATCH_UI_I18N = {
        en: {
          pageTitle: "Your health today",
          watchBadge: "Health Connect",
          syncWaiting: "Awaiting sync",
          wellbeing: "Wellbeing",
          noDataShort: "Not synced",
          heartRate: "Heart rate",
          sleep: "Sleep",
          steps: "Steps",
          spo2: "Blood oxygen",
          heartTitle: "Heart Health",
          sleepTitle: "Sleep Health",
          stepsTitle: "Steps & Activity",
          spo2Title: "Blood Oxygen",
          current: "Current",
          day: "Day",
          week: "Week",
          month: "Month",
          withinRangePending: "Not synced yet",
          dailyRange: "Daily range",
          resting: "Resting",
          average: "Average",
          dailyGoal: "Daily goal",
          reminderRowTitle: "Daily medication",
          reminderRowEmpty: "No reminder scheduled today",
          checkupRowTitle: "Next check-up",
          checkupRowEmpty: "No upcoming visit scheduled",
          connectTitle: "Watch & Health Connect",
          connectBtn: "Connect",
          setupTitle: "Connect smartwatch",
          setupCopy: "Health Connect sync will pull live metrics here automatically once connected. All metrics show '-' until data arrives.",
          setupChannels: ["Heart rate & resting BPM", "Sleep stages & duration", "Daily steps & activity", "Blood oxygen (SpO₂)"],
          closeSetup: "Done",
          backOverview: "Back to overview",
          dayTicks: ["12AM", "6AM", "12PM", "6PM", "12AM"],
          weekTicks: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
          monthTicks: ["W1", "W2", "W3", "W4"],
        },
        hi: {
          pageTitle: "आज की सेहत",
          watchBadge: "हेल्थ कनेक्ट",
          syncWaiting: "सिंक की प्रतीक्षा",
          wellbeing: "वेलबीइंग",
          noDataShort: "सिंक नहीं",
          heartRate: "दिल की धड़कन",
          sleep: "नींद",
          steps: "कदम",
          spo2: "ऑक्सीजन स्तर",
          heartTitle: "हार्ट हेल्थ",
          sleepTitle: "नींद की जानकारी",
          stepsTitle: "कदम और गतिविधि",
          spo2Title: "ब्लड ऑक्सीजन",
          current: "मौजूदा",
          day: "दिन",
          week: "सप्ताह",
          month: "महीना",
          withinRangePending: "अभी सिंक नहीं हुआ",
          dailyRange: "दैनिक रेंज",
          resting: "रेस्टिंग",
          average: "औसत",
          dailyGoal: "दैनिक लक्ष्य",
          reminderRowTitle: "रोज़ की दवा",
          reminderRowEmpty: "आज कोई रिमाइंडर तय नहीं है",
          checkupRowTitle: "अगली जाँच",
          checkupRowEmpty: "कोई आगामी विज़िट तय नहीं है",
          connectTitle: "वॉच और हेल्थ कनेक्ट",
          connectBtn: "कनेक्ट करें",
          setupTitle: "स्मार्टवॉच कनेक्ट करें",
          setupCopy: "Health Connect जुड़ते ही लाइव डेटा यहाँ दिखेगा। डेटा आने तक सभी मान '-' रहेंगे।",
          setupChannels: ["दिल की धड़कन व रेस्टिंग बीपीएम", "नींद का समय और चरण", "रोज़ाना कदम और गतिविधि", "ब्लड ऑक्सीजन (SpO₂)"],
          closeSetup: "ठीक है",
          backOverview: "ओवरव्यू पर वापस",
          dayTicks: ["12AM", "6AM", "12PM", "6PM", "12AM"],
          weekTicks: ["सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि", "रवि"],
          monthTicks: ["स1", "स2", "स3", "स4"],
        },
        te: {
          pageTitle: "ఈ రోజు మీ ఆరోగ్యం",
          watchBadge: "హెల్త్ కనెక్ట్",
          syncWaiting: "సింక్ కోసం వేచి ఉంది",
          wellbeing: "వెల్‌బీయింగ్",
          noDataShort: "సింక్ కాలేదు",
          heartRate: "హృదయ స్పందన",
          sleep: "నిద్ర",
          steps: "అడుగులు",
          spo2: "ఆక్సిజన్ స్థాయి",
          heartTitle: "హార్ట్ హెల్త్",
          sleepTitle: "నిద్ర వివరాలు",
          stepsTitle: "అడుగులు & చురుకుదనం",
          spo2Title: "బ్లడ్ ఆక్సిజన్",
          current: "ప్రస్తుతం",
          day: "రోజు",
          week: "వారం",
          month: "నెల",
          withinRangePending: "ఇంకా సింక్ కాలేదు",
          dailyRange: "రోజువారీ పరిధి",
          resting: "విశ్రాంతి",
          average: "సగటు",
          dailyGoal: "రోజువారీ లక్ష్యం",
          reminderRowTitle: "రోజువారీ మందులు",
          reminderRowEmpty: "ఈ రోజు రిమైండర్ ఏదీ లేదు",
          checkupRowTitle: "తదుపరి తనిఖీ",
          checkupRowEmpty: "రాబోయే అపాయింట్‌మెంట్ లేదు",
          connectTitle: "వాచ్ & హెల్త్ కనెక్ట్",
          connectBtn: "కనెక్ట్",
          setupTitle: "స్మార్ట్‌వాచ్ కనెక్ట్ చేయండి",
          setupCopy: "Health Connect కనెక్ట్ అయిన తర్వాత లైవ్ వివరాలు ఇక్కడ కనిపిస్తాయి. అప్పటివరకు '-' చూపుతుంది.",
          setupChannels: ["హృదయ స్పందన & రెస్టింగ్", "నిద్ర సమయం", "రోజువారీ అడుగులు", "బ్లడ్ ఆక్సిజన్ (SpO₂)"],
          closeSetup: "సరే",
          backOverview: "తిరిగి వెళ్ళండి",
          dayTicks: ["12AM", "6AM", "12PM", "6PM", "12AM"],
          weekTicks: ["సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని", "రవి"],
          monthTicks: ["వా1", "వా2", "వా3", "వా4"],
        },
        ta: {
          pageTitle: "இன்றைய உங்கள் நலம்",
          watchBadge: "ஹெல்த் கனெக்ட்",
          syncWaiting: "இணைப்பிற்காக காத்திருக்கிறது",
          wellbeing: "நல்வாழ்வு",
          noDataShort: "இணைக்கப்படவில்லை",
          heartRate: "இதயத் துடிப்பு",
          sleep: "தூக்கம்",
          steps: "அடிகள்",
          spo2: "ஆக்ஸிஜன் அளவு",
          heartTitle: "இதய நலம்",
          sleepTitle: "தூக்க விவரம்",
          stepsTitle: "அடிகள் & செயல்பாடு",
          spo2Title: "இரத்த ஆக்ஸிஜன்",
          current: "தற்போது",
          day: "நாள்",
          week: "வாரம்",
          month: "மாதம்",
          withinRangePending: "இன்னும் இணைக்கப்படவில்லை",
          dailyRange: "தினசரி வரம்பு",
          resting: "ஓய்வு நிலை",
          average: "சராசரி",
          dailyGoal: "தினசரி இலக்கு",
          reminderRowTitle: "தினசரி மருந்து",
          reminderRowEmpty: "இன்று நினைவூட்டல் எதுவும் இல்லை",
          checkupRowTitle: "அடுத்த பரிசோதனை",
          checkupRowEmpty: "வரவிருக்கும் சந்திப்பு இல்லை",
          connectTitle: "வாட்ச் & ஹெல்த் கனெக்ட்",
          connectBtn: "இணைக்கவும்",
          setupTitle: "ஸ்மார்ட்வாட்சை இணைக்கவும்",
          setupCopy: "Health Connect இணைக்கப்பட்டவுடன் நேரடி தரவு இங்கே தோன்றும். அதுவரை '-' காட்டப்படும்.",
          setupChannels: ["இதயத் துடிப்பு & ஓய்வு", "தூக்க நேரம்", "தினசரி அடிகள்", "இரத்த ஆக்ஸிஜன் (SpO₂)"],
          closeSetup: "சரி",
          backOverview: "முகப்பிற்குத் திரும்பு",
          dayTicks: ["12AM", "6AM", "12PM", "6PM", "12AM"],
          weekTicks: ["திங்", "செவ்", "புத", "வியா", "வெள்", "சனி", "ஞாயி"],
          monthTicks: ["வா1", "வா2", "வா3", "வா4"],
        },
      };

      const watchUiState = {
        activeMetric: "heart",
        range: "day",
        mobileDetailOpen: false,
        infoOpen: false,
      };

      function formatWatchDuration(minutes) {
        if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes < 0) return "";
        const m = Math.round(minutes);
        const h = Math.floor(m / 60);
        const r = m % 60;
        return h > 0 ? `${h}h ${r}m` : `${r}m`;
      }

      function formatWatchRelTime(iso) {
        if (!iso) return "";
        const ts = new Date(iso).getTime();
        if (!Number.isFinite(ts)) return "";
        const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
        if (diffSec < 15) return "Just now";
        if (diffSec < 60) return `${diffSec}s ago`;
        const diffMin = Math.round(diffSec / 60);
        if (diffMin < 60) return `${diffMin}m ago`;
        const diffHr = Math.round(diffMin / 60);
        if (diffHr < 24) return `${diffHr}h ago`;
        return "";
      }

      function renderWatchMarkup(options = {}) {
        const lang = WATCH_UI_I18N[options.lang] ? options.lang : "en";
        const w = WATCH_UI_I18N[lang];
        const activeMetric = ["heart", "sleep", "steps", "spo2"].includes(options.activeMetric) ? options.activeMetric : "heart";
        const range = ["day", "week", "month"].includes(options.range) ? options.range : "day";
        const mobileDetailOpen = Boolean(options.mobileDetailOpen);
        const infoOpen = Boolean(options.infoOpen);
        const reminderRow = options.reminderItem && typeof options.reminderItem === "object"
          ? options.reminderItem
          : null;
        const nextAppointment = options.nextAppointment && typeof options.nextAppointment === "object"
          ? options.nextAppointment
          : null;

        const watchConnected = Boolean(options.watchConnected);
        const rawWatch = watchConnected && options.watchData && typeof options.watchData === "object"
          ? options.watchData
          : null;
        const hr = rawWatch?.heartRate || null;
        const rhr = rawWatch?.restingHeartRate || null;
        const stp = rawWatch?.steps || null;
        const spo2 = rawWatch?.spo2 || null;
        const slp = rawWatch?.sleep || null;
        const cal = rawWatch?.calories || null;
        const dist = rawWatch?.distance || null;
        const bp = rawWatch?.bloodPressure || null;
        const dailySteps = Array.isArray(rawWatch?.dailySteps) ? rawWatch.dailySteps : [];
        const sources = Array.isArray(rawWatch?.sources) ? rawWatch.sources.filter(Boolean) : [];
        const syncedRel = formatWatchRelTime(rawWatch?.syncedAt);
        const hasNativeBridge = Boolean(options.hasNativeBridge);
        const hcGranted = Boolean(options.hcGranted);
        const hcSyncing = Boolean(options.syncing);
        const watchError = typeof options.watchError === "string" ? options.watchError : "";

        const hasSyncedData = Boolean(
          hr?.bpm != null || rhr?.bpm != null || stp?.count != null || spo2?.percent != null
          || slp?.minutes != null || cal?.activeKcal != null || cal?.totalKcal != null
          || dist?.km != null || (bp?.systolic != null && bp?.diastolic != null),
        );

        const hrText = hr?.bpm != null ? `${hr.bpm} bpm` : "-";
        const sleepText = slp?.minutes != null ? formatWatchDuration(slp.minutes) : "-";
        const stepsText = stp?.count != null ? Number(stp.count).toLocaleString("en-IN") : "-";
        const spo2Text = spo2?.percent != null ? `${spo2.percent}%` : "-";
        const calNum = cal ? (cal.activeKcal ?? cal.totalKcal) : null;

        const heroPrimaryText = stp?.count != null
          ? stepsText
          : (hr?.bpm != null ? `${hr.bpm}` : (slp?.minutes != null ? sleepText : "-"));
        const heroPrimarySub = stp?.count != null
          ? [w.steps, calNum != null ? `${calNum} kcal` : "", dist?.km != null ? `${dist.km} km` : ""].filter(Boolean).join(" · ")
          : (hr?.bpm != null ? w.heartRate : (slp?.minutes != null ? w.sleep : w.syncWaiting));

        const sparkValText = calNum != null
          ? `${calNum} kcal`
          : (dist?.km != null ? `${dist.km} km` : (hr?.bpm != null ? hrText : "-"));
        const sparkSubText = calNum != null && dist?.km != null
          ? `${dist.km} km`
          : (hasSyncedData ? (sources[0] || "Live") : w.noDataShort);

        let miniSparkSvg = `
                    <line x1="8" y1="22" x2="104" y2="22" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4" opacity="0.4"/>
                    <circle cx="104" cy="22" r="2.8" fill="currentColor" opacity="0.55"/>`;
        if (dailySteps.some((d) => (d.count || 0) > 0)) {
          const slice = dailySteps.slice(-7);
          const maxC = Math.max(1000, ...slice.map((d) => Number(d.count) || 0));
          const pts = slice.map((d, idx) => {
            const x = slice.length === 1 ? 56 : Math.round(8 + (idx / (slice.length - 1)) * 96);
            const y = Math.round(32 - ((Number(d.count) || 0) / maxC) * 24);
            return `${x},${y}`;
          });
          const lastPt = pts[pts.length - 1].split(",");
          miniSparkSvg = `
                    <polyline points="${pts.join(" ")}" stroke="#176eac" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
                    <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="3" fill="#2aa7a0"/>`;
        }

        const devicePillText = hcSyncing
          ? `${w.watchBadge} · Syncing…`
          : (hasSyncedData
              ? `${w.watchBadge} · ${sources[0] || "Connected"}${syncedRel ? ` · ${syncedRel}` : ""}`
              : `${w.watchBadge} · ${w.noDataShort}`);

        const metricMetaMap = {
          heart: {
            title: w.heartTitle,
            secondLabel: w.resting,
            icon: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 20.4 4.8 13.7A4.9 4.9 0 0 1 11.7 6.8l.3.3.3-.3a4.9 4.9 0 0 1 6.9 6.9Z"/></svg>',
          },
          sleep: {
            title: w.sleepTitle,
            secondLabel: w.average,
            icon: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z"/></svg>',
          },
          steps: {
            title: w.stepsTitle,
            secondLabel: w.dailyGoal,
            icon: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 4v4l2.5 2.5L14 14l-3-2-3 4"/><circle cx="13" cy="4" r="1.5" fill="currentColor"/><path d="M6 20h12"/></svg>',
          },
          spo2: {
            title: w.spo2Title,
            secondLabel: w.average,
            icon: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5c3.5 4.4 5.5 7.3 5.5 10a5.5 5.5 0 1 1-11 0c0-2.7 2-5.6 5.5-10Z"/></svg>',
          },
        };
        const currentMetricMeta = metricMetaMap[activeMetric] || metricMetaMap.heart;
        let axisTicks = range === "week" ? w.weekTicks : (range === "month" ? w.monthTicks : w.dayTicks);
        if (activeMetric === "steps" && range !== "month" && dailySteps.length >= 2) {
          axisTicks = dailySteps.slice(-7).map((d) => {
            const dt = new Date(`${d.date}T12:00:00`);
            return Number.isFinite(dt.getTime()) ? dt.toLocaleDateString("en-IN", { weekday: "short" }) : d.date.slice(-2);
          });
        }

        const placeholderSvg = `
                  <line x1="8" y1="22" x2="352" y2="22" stroke="currentColor" stroke-width="1" stroke-dasharray="3 5" opacity="0.18"/>
                  <line x1="8" y1="48" x2="352" y2="48" stroke="currentColor" stroke-width="1.6" stroke-dasharray="5 5" opacity="0.34"/>
                  <line x1="8" y1="74" x2="352" y2="74" stroke="currentColor" stroke-width="1" opacity="0.16"/>
                  <circle cx="180" cy="48" r="4.2" fill="currentColor" opacity="0.5"/>`;

        let detailReading = "-";
        let detailStatus = w.withinRangePending;
        let splitFirst = "-";
        let splitSecond = "-";
        let chartSvgContent = placeholderSvg;

        if (activeMetric === "heart") {
          detailReading = hrText;
          if (hr?.bpm != null) {
            detailStatus = [
              hr.source,
              formatWatchRelTime(hr.timestamp) || syncedRel,
              bp?.systolic != null && bp?.diastolic != null ? `BP ${bp.systolic}/${bp.diastolic} mmHg` : "",
            ].filter(Boolean).join(" · ") || "Synced";
          } else if (bp?.systolic != null && bp?.diastolic != null) {
            detailStatus = `BP ${bp.systolic}/${bp.diastolic} mmHg`;
          }
          if (hr?.minBpm != null && hr?.maxBpm != null) splitFirst = `${hr.minBpm}–${hr.maxBpm} bpm`;
          else if (bp?.systolic != null && bp?.diastolic != null) splitFirst = `${bp.systolic}/${bp.diastolic}`;
          if (rhr?.bpm != null) splitSecond = `${rhr.bpm} bpm`;

          if (hr?.bpm != null || rhr?.bpm != null) {
            const low = hr?.minBpm ?? Math.max(45, (hr?.bpm ?? rhr?.bpm ?? 70) - 10);
            const high = hr?.maxBpm ?? Math.min(180, (hr?.bpm ?? rhr?.bpm ?? 70) + 12);
            const span = Math.max(15, high - low);
            const mapY = (bpmVal) => Math.round(72 - ((bpmVal - low) / span) * 52);
            const yRest = mapY(rhr?.bpm ?? low);
            const yAvg = mapY(hr?.avgBpm ?? hr?.bpm ?? low);
            const yCur = mapY(hr?.bpm ?? hr?.avgBpm ?? rhr?.bpm ?? 70);
            chartSvgContent = `
                  <line x1="8" y1="20" x2="352" y2="20" stroke="currentColor" stroke-width="1" stroke-dasharray="3 5" opacity="0.14"/>
                  <line x1="8" y1="74" x2="352" y2="74" stroke="currentColor" stroke-width="1" opacity="0.14"/>
                  <path d="M 18 ${yRest} Q 120 ${yAvg} 210 ${Math.max(16, yAvg - 8)} T 342 ${yCur}" stroke="#176eac" stroke-width="2.8" stroke-linecap="round"/>
                  <circle cx="342" cy="${yCur}" r="5" fill="#2aa7a0"/>`;
          }
        } else if (activeMetric === "sleep") {
          detailReading = sleepText;
          if (slp?.minutes != null) {
            const st = slp.stages || {};
            const stageParts = [
              st.deep ? `Deep ${formatWatchDuration(st.deep)}` : "",
              st.rem ? `REM ${formatWatchDuration(st.rem)}` : "",
              st.light ? `Light ${formatWatchDuration(st.light)}` : "",
            ].filter(Boolean);
            detailStatus = [stageParts.join(" · "), slp.source, formatWatchRelTime(slp.endTime) || syncedRel]
              .filter(Boolean).join(" · ") || "Last session";
            splitFirst = stageParts.slice(0, 2).join(" · ") || sleepText;
            splitSecond = st.light ? formatWatchDuration(st.light) : sleepText;

            const deepM = Number(st.deep) || 0;
            const remM = Number(st.rem) || 0;
            const lightM = Number(st.light) || 0;
            const sumM = deepM + remM + lightM;
            if (sumM > 0) {
              const totalW = 336;
              const deepW = Math.round((deepM / sumM) * totalW);
              const remW = Math.round((remM / sumM) * totalW);
              const lightW = Math.max(0, totalW - deepW - remW);
              chartSvgContent = `
                  <rect x="12" y="34" width="${deepW}" height="18" rx="4" fill="#176eac"/>
                  <rect x="${12 + deepW + 2}" y="34" width="${Math.max(0, remW - 2)}" height="18" rx="4" fill="#2aa7a0"/>
                  <rect x="${12 + deepW + remW + 2}" y="34" width="${Math.max(0, lightW - 2)}" height="18" rx="4" fill="#7ec8c2"/>`;
            } else {
              const barW = Math.min(336, Math.max(40, Math.round((slp.minutes / 480) * 336)));
              chartSvgContent = `
                  <rect x="12" y="36" width="336" height="16" rx="8" fill="currentColor" opacity="0.12"/>
                  <rect x="12" y="36" width="${barW}" height="16" rx="8" fill="#176eac"/>`;
            }
          }
        } else if (activeMetric === "steps") {
          detailReading = stepsText;
          if (stp?.count != null) {
            detailStatus = [
              calNum != null ? `${calNum} kcal` : "",
              dist?.km != null ? `${dist.km} km` : "",
              stp.source,
              formatWatchRelTime(stp.timestamp) || syncedRel,
            ].filter(Boolean).join(" · ") || "Today total";
            splitFirst = [calNum != null ? `${calNum} kcal` : "", dist?.km != null ? `${dist.km} km` : ""]
              .filter(Boolean).join(" · ") || "-";
            splitSecond = `${Math.min(100, Math.round((stp.count / 8000) * 100))}%`;
          }
          if (dailySteps.some((d) => (d.count || 0) > 0)) {
            const slice = dailySteps.slice(-7);
            const maxC = Math.max(1000, ...slice.map((d) => Number(d.count) || 0));
            const slotW = 336 / slice.length;
            const barW = Math.min(28, Math.max(14, Math.round(slotW * 0.55)));
            chartSvgContent = slice.map((d, idx) => {
              const c = Math.max(0, Number(d.count) || 0);
              const h = c > 0 ? Math.max(8, Math.round((c / maxC) * 58)) : 4;
              const x = Math.round(12 + idx * slotW + (slotW - barW) / 2);
              const y = 74 - h;
              const isToday = idx === slice.length - 1;
              return `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="5" fill="${isToday ? "#176eac" : "#2aa7a0"}" opacity="${c > 0 ? (isToday ? "1" : "0.7") : "0.25"}"/>`;
            }).join("");
          }
        } else if (activeMetric === "spo2") {
          detailReading = spo2Text;
          if (spo2?.percent != null) {
            detailStatus = [
              spo2.source,
              formatWatchRelTime(spo2.timestamp) || syncedRel,
              bp?.systolic != null && bp?.diastolic != null ? `BP ${bp.systolic}/${bp.diastolic} mmHg` : "",
            ].filter(Boolean).join(" · ") || "Synced";
            splitFirst = bp?.systolic != null && bp?.diastolic != null ? `${bp.systolic}/${bp.diastolic} mmHg` : spo2Text;
            splitSecond = spo2Text;
            const clamped = Math.max(85, Math.min(100, spo2.percent));
            const y = Math.round(70 - ((clamped - 85) / 15) * 48);
            chartSvgContent = `
                  <rect x="8" y="20" width="344" height="24" rx="6" fill="#2aa7a0" opacity="0.14"/>
                  <line x1="8" y1="${y}" x2="352" y2="${y}" stroke="#176eac" stroke-width="2.2" stroke-linecap="round"/>
                  <circle cx="318" cy="${y}" r="5.5" fill="#2aa7a0"/>`;
          } else if (bp?.systolic != null && bp?.diastolic != null) {
            splitFirst = `${bp.systolic}/${bp.diastolic} mmHg`;
          }
        }

        const spo2RowSub = spo2?.percent != null
          ? ([spo2.source, formatWatchRelTime(spo2.timestamp) || syncedRel].filter(Boolean).join(" · ") || "Normal range")
          : w.withinRangePending;

        const connectMetaSub = watchError
          ? watchError
          : (hcSyncing
              ? "Syncing live readings…"
              : (hasNativeBridge && hcGranted
                  ? `Live every 15s${sources.length ? ` · ${sources.join(", ")}` : ""}${syncedRel ? ` · ${syncedRel}` : ""}`
                  : (hasSyncedData
                      ? `${sources.join(", ") || "Synced"}${syncedRel ? ` · ${syncedRel}` : ""}`
                      : w.withinRangePending)));

        const modalChannelValues = [hrText, sleepText, stepsText, spo2Text];

        const metricTiles = [
          { id: "heart", label: w.heartRate, val: hrText, icon: metricMetaMap.heart.icon },
          { id: "sleep", label: w.sleep, val: sleepText, icon: metricMetaMap.sleep.icon },
          { id: "steps", label: w.steps, val: stepsText, icon: metricMetaMap.steps.icon },
        ];

        const connectBtnLabel = hasNativeBridge && hcGranted ? "Manage" : w.connectBtn;

        return `
        <div class="watch-hub-shell" data-mobile-detail="${mobileDetailOpen ? "true" : "false"}">
          <section class="watch-pane watch-overview-pane" aria-label="${esc(w.pageTitle)}">
            <header class="watch-overview-head">
              <div>
                <h1 class="watch-main-title">${esc(w.pageTitle)}</h1>
                <span class="watch-device-pill">${esc(devicePillText)}</span>
              </div>
              <button type="button" class="btn-sm btn-pri watch-connect-btn watch-connect-btn--mobile" data-watch-action="toggle-info">${esc(connectBtnLabel)}</button>
            </header>

            <article class="watch-wellbeing-card">
              <div class="watch-card-head">
                <span class="watch-card-eyebrow"><i class="watch-status-dot${hasSyncedData ? " is-live" : ""}" aria-hidden="true"></i>${esc(w.wellbeing)}</span>
              </div>

              <div class="watch-wellbeing-hero-row">
                <div class="watch-score-block">
                  <div class="watch-big-dash" aria-label="${esc(heroPrimarySub)}">${esc(heroPrimaryText)}</div>
                  <div class="watch-score-sub">${esc(heroPrimarySub)}</div>
                </div>
                <div class="watch-mini-trend-card" aria-hidden="true">
                  <svg viewBox="0 0 112 38" class="watch-sparkline-svg" fill="none">${miniSparkSvg}
                  </svg>
                  <div class="watch-spark-foot">
                    <strong>${esc(sparkValText)}</strong>
                    <span>${esc(sparkSubText)}</span>
                  </div>
                </div>
              </div>

              <div class="watch-submetric-grid" role="group" aria-label="${esc(w.watchBadge)}">
                ${metricTiles.map((tile) => `
                  <button type="button" class="watch-submetric-tile ${activeMetric === tile.id ? "is-selected" : ""}" data-watch-metric="${tile.id}" aria-pressed="${activeMetric === tile.id ? "true" : "false"}">
                    <span class="watch-submetric-icon">${tile.icon}</span>
                    <strong class="watch-submetric-val">${esc(tile.val)}</strong>
                    <span class="watch-submetric-label">${esc(tile.label)}</span>
                  </button>
                `).join("")}
              </div>
            </article>

            <div class="watch-quick-stack">
              <button type="button" class="watch-quick-row watch-quick-row--reminder" data-watch-action="open-reminders">
                <span class="watch-quick-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>
                </span>
                <span class="watch-quick-copy">
                  <strong>${esc(reminderRow ? reminderRow.title : w.reminderRowTitle)}</strong>
                  <small>${esc(reminderRow ? reminderRow.subtitle : w.reminderRowEmpty)}</small>
                </span>
                <span class="watch-quick-pill">${esc(reminderRow ? reminderRow.status : "-")}</span>
                <span class="watch-quick-arrow" aria-hidden="true">›</span>
              </button>

              <button type="button" class="watch-quick-row watch-quick-row--visit" data-watch-action="open-appointments">
                <span class="watch-quick-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                </span>
                <span class="watch-quick-copy">
                  <strong>${esc(nextAppointment ? nextAppointment.title : w.checkupRowTitle)}</strong>
                  <small>${esc(nextAppointment ? nextAppointment.subtitle : w.checkupRowEmpty)}</small>
                </span>
                <span class="watch-quick-pill">${esc(nextAppointment ? nextAppointment.status : "-")}</span>
                <span class="watch-quick-arrow" aria-hidden="true">›</span>
              </button>

              <button type="button" class="watch-quick-row watch-quick-row--spo2 ${activeMetric === "spo2" ? "is-selected" : ""}" data-watch-metric="spo2">
                <span class="watch-quick-icon" aria-hidden="true">${metricMetaMap.spo2.icon}</span>
                <span class="watch-quick-copy">
                  <strong>${esc(w.spo2)}</strong>
                  <small>${esc(spo2RowSub)}</small>
                </span>
                <span class="watch-quick-pill">${esc(spo2Text)}</span>
                <span class="watch-quick-arrow" aria-hidden="true">›</span>
              </button>
            </div>
          </section>

          <section class="watch-pane watch-detail-pane" aria-label="${esc(currentMetricMeta.title)}">
            <div class="watch-detail-heading-row">
              <div class="watch-detail-title-wrap">
                <button type="button" class="watch-icon-circle watch-back-btn" data-watch-action="back-overview" aria-label="${esc(w.backOverview)}">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                <h2 class="watch-detail-title">${esc(currentMetricMeta.title)}</h2>
              </div>
              <div class="watch-range-tabs" role="tablist" aria-label="Time range">
                ${["day", "week", "month"].map((rKey) => `
                  <button type="button" role="tab" class="watch-range-tab ${range === rKey ? "on" : ""}" data-watch-range="${rKey}" aria-selected="${range === rKey ? "true" : "false"}">${esc(w[rKey])}</button>
                `).join("")}
              </div>
            </div>

            <article class="watch-detail-hero">
              <div class="watch-card-head">
                <span class="watch-card-eyebrow"><i class="watch-status-dot watch-status-dot--blue" aria-hidden="true"></i>${esc(w.current)}</span>
                <span class="watch-detail-badge-circle" aria-hidden="true">${currentMetricMeta.icon}</span>
              </div>
              <div class="watch-detail-reading">${esc(detailReading)}</div>
              <div class="watch-detail-status">${esc(detailStatus)}</div>

              <div class="watch-chart-box" aria-hidden="true">
                <svg viewBox="0 0 360 88" class="watch-chart-svg" fill="none">${chartSvgContent}
                </svg>
                <div class="watch-chart-ticks">
                  ${axisTicks.map((tick) => `<span>${esc(tick)}</span>`).join("")}
                </div>
              </div>
            </article>

            <div class="watch-split-grid">
              <article class="watch-split-card watch-split-card--range">
                <div class="watch-split-head">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="19" x2="6" y2="11"/><line x1="12" y1="19" x2="12" y2="6"/><line x1="18" y1="19" x2="18" y2="14"/></svg>
                  <span>${esc(w.dailyRange)}</span>
                </div>
                <strong class="watch-split-val">${esc(splitFirst)}</strong>
              </article>

              <article class="watch-split-card watch-split-card--resting">
                <div class="watch-split-head">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z"/></svg>
                  <span>${esc(currentMetricMeta.secondLabel)}</span>
                </div>
                <strong class="watch-split-val">${esc(splitSecond)}</strong>
              </article>
            </div>

            <div class="watch-connect-bar">
              <div class="watch-connect-meta">
                <strong>${esc(w.connectTitle)}</strong>
                <span>${esc(connectMetaSub)}</span>
              </div>
              <div class="watch-connect-actions">
                ${hasSyncedData ? `<button type="button" class="btn-sm btn-sec watch-ask-btn" data-watch-action="ask-mrdoc">Ask Mr.Doc</button>` : ""}
                ${hasNativeBridge && hcGranted
                  ? `<button type="button" class="btn-sm btn-pri watch-connect-btn" data-watch-action="hc-sync" ${hcSyncing ? "disabled" : ""}>${hcSyncing ? "Syncing…" : "Sync"}</button>`
                  : `<button type="button" class="btn-sm btn-pri watch-connect-btn" data-watch-action="toggle-info">${esc(w.connectBtn)}</button>`}
              </div>
            </div>
          </section>
        </div>
        ${infoOpen ? `
          <div class="signout-confirm-overlay watch-connect-modal-overlay" data-watch-backdrop="1" role="dialog" aria-modal="true" aria-labelledby="watch-connect-modal-title">
            <section class="signout-confirm-card watch-connect-modal">
              <h2 id="watch-connect-modal-title">${esc(w.setupTitle)}</h2>
              <p>${esc(w.setupCopy)}</p>
              ${watchError ? `<p class="watch-error-note" role="alert">${esc(watchError)}</p>` : ""}
              <ul class="watch-setup-list">
                ${w.setupChannels.map((ch, idx) => `<li><span>${esc(ch)}</span><strong>${esc(modalChannelValues[idx] || "-")}</strong></li>`).join("")}
              </ul>
              <div class="signout-confirm-actions watch-modal-actions">
                ${hasNativeBridge
                  ? (hcGranted
                      ? `<button type="button" class="btn-sm btn-sec" data-watch-action="hc-sync" ${hcSyncing ? "disabled" : ""}>${hcSyncing ? "Syncing…" : "Sync now"}</button>
                         <button type="button" class="btn-sm btn-sec" data-watch-action="hc-settings">Permissions</button>`
                      : `<button type="button" class="btn-sm btn-pri" data-watch-action="hc-connect">Connect Health Connect</button>`)
                  : ""}
                <button type="button" class="btn-sm ${hasNativeBridge && !hcGranted ? "btn-sec" : "btn-pri"}" data-watch-action="toggle-info">${esc(w.closeSetup)}</button>
              </div>
            </section>
          </div>
        ` : ""}
        `;
      }

      const watchHcRuntime = { available: false, status: "unknown", granted: false, syncing: false, error: "" };
      let watchHcRefreshPromise = null;

      function applyWatchSyncedSnapshot(data) {
        if (!data) return false;
        S.watchConnected = true;
        S.watchData = data;
        save();
        return true;
      }

      async function triggerWatchHealthConnectSync() {
        const hc = window.MrDocHealthConnect;
        if (!hc?.isAvailable?.() || watchHcRuntime.syncing) return;
        watchHcRuntime.syncing = true;
        watchHcRuntime.error = "";
        if (activePage === "watch") renderWatchPageDom();
        try {
          const synced = await hc.syncNow();
          if (synced) applyWatchSyncedSnapshot(synced);
        } catch (err) {
          watchHcRuntime.error = err?.message || "Could not sync Health Connect.";
        } finally {
          watchHcRuntime.syncing = false;
          if (activePage === "watch") renderWatchPageDom();
        }
      }

      async function triggerWatchHealthConnectConnect() {
        const hc = window.MrDocHealthConnect;
        if (!hc?.isAvailable?.()) {
          watchUiState.infoOpen = true;
          renderWatchPageDom();
          return;
        }
        watchHcRuntime.syncing = true;
        watchHcRuntime.error = "";
        renderWatchPageDom();
        try {
          const perm = await hc.requestAccess();
          watchHcRuntime.available = true;
          watchHcRuntime.status = perm.status || (perm.granted ? "connected" : "permission_required");
          watchHcRuntime.granted = Boolean(perm.granted);
          if (perm.granted) {
            const synced = await hc.syncNow();
            if (synced) applyWatchSyncedSnapshot(synced);
            watchUiState.infoOpen = false;
            hc.startLivePolling((updated) => {
              if (applyWatchSyncedSnapshot(updated) && activePage === "watch") renderWatchPageDom();
            }, 15000);
          } else {
            watchHcRuntime.error = perm.status === "provider_update_required"
              ? "Please install or update Health Connect from Google Play."
              : "Allow Health Connect permissions to fill your watch dashboard.";
            watchUiState.infoOpen = true;
          }
        } catch (err) {
          watchHcRuntime.error = err?.message || "Health Connect permission request failed.";
          watchUiState.infoOpen = true;
        } finally {
          watchHcRuntime.syncing = false;
          if (activePage === "watch") renderWatchPageDom();
        }
      }

      async function refreshWatchHealthConnectState() {
        const hc = window.MrDocHealthConnect;
        if (!hc?.isAvailable?.()) return;
        if (watchHcRefreshPromise) return watchHcRefreshPromise;
        watchHcRefreshPromise = (async () => {
          watchHcRuntime.syncing = true;
          watchHcRuntime.error = "";
          if (activePage === "watch") renderWatchPageDom();
          try {
            const st = await hc.checkStatus();
            watchHcRuntime.available = Boolean(st.available);
            watchHcRuntime.status = st.status || "unavailable";
            watchHcRuntime.granted = Boolean(st.granted);
            if (st.granted) {
              const synced = await hc.syncNow();
              if (synced) applyWatchSyncedSnapshot(synced);
              if (activePage === "watch") {
                hc.startLivePolling((updated) => {
                  if (applyWatchSyncedSnapshot(updated) && activePage === "watch") renderWatchPageDom();
                }, 15000);
              }
            } else {
              hc.stopLivePolling();
            }
          } catch (err) {
            watchHcRuntime.error = err?.message || "Unable to read Health Connect.";
          } finally {
            watchHcRuntime.syncing = false;
            watchHcRefreshPromise = null;
            if (activePage === "watch") renderWatchPageDom();
          }
        })();
        return watchHcRefreshPromise;
      }

      function renderWatchPageDom() {
        const el = $("#page-watch-content");
        if (!el) return;
        const lang = typeof activeVoiceLang === "function" ? activeVoiceLang() : (S.lang || "en");
        const activeReminders = Array.isArray(S.reminders) ? S.reminders : [];
        const firstReminder = activeReminders[0];
        let reminderItem = null;
        if (firstReminder) {
          const rec = (S.records || []).find((r) => r.id === firstReminder.recordId);
          const med = rec?.medicines?.[firstReminder.medicineIndex];
          reminderItem = {
            title: med?.name || firstReminder.message || "Saved reminder",
            subtitle: [firstReminder.time ? formatDisplayTime(firstReminder.time) : "", firstReminder.type === "medicine" ? "Daily" : ""].filter(Boolean).join(" · ") || "Reminder active",
            status: "Active",
          };
        }
        const upcomingAppt = (Array.isArray(S.appointments) ? S.appointments : [])
          .filter((a) => a && a.date)
          .slice()
          .sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
        const nextAppointment = upcomingAppt ? {
          title: upcomingAppt.clinician || upcomingAppt.facility || "Upcoming appointment",
          subtitle: [formatDisplayDate(upcomingAppt.date), upcomingAppt.time ? formatDisplayTime(upcomingAppt.time) : ""].filter(Boolean).join(" · "),
          status: upcomingAppt.facility || "Saved",
        } : null;

        const hc = window.MrDocHealthConnect;
        el.innerHTML = renderWatchMarkup({
          lang,
          activeMetric: watchUiState.activeMetric,
          range: watchUiState.range,
          mobileDetailOpen: watchUiState.mobileDetailOpen,
          infoOpen: watchUiState.infoOpen,
          reminderItem,
          nextAppointment,
          watchConnected: S.watchConnected,
          watchData: S.watchData,
          hasNativeBridge: Boolean(hc?.isAvailable?.()),
          hcGranted: watchHcRuntime.granted,
          syncing: watchHcRuntime.syncing,
          watchError: watchHcRuntime.error,
        });

        el.querySelectorAll("[data-watch-metric]").forEach((btn) => {
          btn.onclick = () => {
            watchUiState.activeMetric = btn.dataset.watchMetric || "heart";
            watchUiState.mobileDetailOpen = true;
            renderWatchPageDom();
          };
        });
        el.querySelectorAll("[data-watch-range]").forEach((btn) => {
          btn.onclick = () => {
            watchUiState.range = btn.dataset.watchRange || "day";
            renderWatchPageDom();
          };
        });
        el.querySelector("[data-watch-backdrop]")?.addEventListener("click", (event) => {
          if (event.target === event.currentTarget) {
            watchUiState.infoOpen = false;
            renderWatchPageDom();
          }
        });
        el.querySelectorAll("[data-watch-action]").forEach((btn) => {
          btn.onclick = () => {
            const act = btn.dataset.watchAction;
            if (act === "back-overview") {
              watchUiState.mobileDetailOpen = false;
              renderWatchPageDom();
            } else if (act === "toggle-info") {
              if (hc?.isAvailable?.() && !watchHcRuntime.granted && !watchUiState.infoOpen) {
                triggerWatchHealthConnectConnect();
              } else {
                watchUiState.infoOpen = !watchUiState.infoOpen;
                renderWatchPageDom();
              }
            } else if (act === "hc-connect") {
              triggerWatchHealthConnectConnect();
            } else if (act === "hc-sync") {
              triggerWatchHealthConnectSync();
            } else if (act === "hc-settings") {
              hc?.openSettings?.();
            } else if (act === "ask-mrdoc") {
              watchUiState.infoOpen = false;
              newChat();
              switchPage("chat");
              send("Review my latest synced watch health data and summarize anything worth noting.");
            } else if (act === "open-reminders") {
              $("#reminders-button")?.click();
            } else if (act === "open-appointments") {
              switchPage("appointments");
            }
          };
        });
      }

      function renderWatchPage() {
        renderWatchPageDom();
        refreshWatchHealthConnectState();
      }

      let routineSelectedDate = "";
      let routineServerSynced = false;
      let routinePendingSyncCount = 0;
      const routineOfflineStore = window.MrDocRoutineUI?.createOfflineStore?.() || null;

      async function cacheRoutineScheduleOffline() {
        if (!routineOfflineStore) return;
        await routineOfflineStore.cacheTodaySchedule(S.doseEvents || [], Date.now());
      }

      async function flushOfflineTakenQueue() {
        if (!routineOfflineStore || !cloudAuth?.user?.id || navigator.onLine === false) return;
        const result = await routineOfflineStore.flushPendingTakenMarks(async (item) => {
          const res = await requestJson("/api/routine/dose", {
            eventId: item.id,
            action: "taken",
            markedAt: item.timestamp,
          }, undefined, 15000);
          if (res?.doseEvent?.id) {
            const target = (S.doseEvents || []).find((e) => e.id === item.id);
            if (target) Object.assign(target, res.doseEvent);
          }
        });
        routinePendingSyncCount = result.remaining;
        if (result.synced > 0) {
          save();
          if (activePage === "routine") renderRoutinePage();
        }
      }

      window.addEventListener("online", () => {
        void flushOfflineTakenQueue().then(() => syncRoutineDosesFromServer(true));
      });
      window.addEventListener("offline", () => {
        if (activePage === "routine") renderRoutinePage();
      });

      async function syncRoutineDosesFromServer(force = false) {
        if (!cloudAuth?.user?.id) {
          if (routineOfflineStore && !(S.doseEvents || []).length) {
            const cached = await routineOfflineStore.readTodaySchedule();
            if (cached.length) {
              S.doseEvents = cached;
              save();
              if (activePage === "routine") renderRoutinePage();
            }
          }
          return;
        }
        if (routineServerSynced && !force) return;
        routineServerSynced = true;
        await flushOfflineTakenQueue();
        try {
          const res = await requestJson("/api/routine/doses", undefined, undefined, 15000);
          if (Array.isArray(res?.doseEvents)) {
            const byId = new Map((S.doseEvents || []).map((e) => [e.id, e]));
            for (const ev of res.doseEvents) {
              if (!ev || !ev.id) continue;
              const prev = byId.get(ev.id);
              if (prev && prev.status === "taken" && ev.status === "taken" && window.MrDocRoutineUI?.mergeTakenTimestamp) {
                ev.markedAt = window.MrDocRoutineUI.mergeTakenTimestamp(prev.markedAt, ev.markedAt);
              }
              byId.set(ev.id, ev);
            }
            S.doseEvents = [...byId.values()];
            save();
            await cacheRoutineScheduleOffline();
            if (activePage === "routine") renderRoutinePage();
          }
        } catch (_) {
          if (routineOfflineStore && !(S.doseEvents || []).length) {
            const cached = await routineOfflineStore.readTodaySchedule();
            if (cached.length) {
              S.doseEvents = cached;
              save();
              if (activePage === "routine") renderRoutinePage();
            }
          }
        }
      }

      async function markRoutineDoseEvent(eventId, action) {
        const target = (S.doseEvents || []).find((ev) => ev.id === eventId);
        if (!target) return;
        const nowIso = new Date().toISOString();
        const rStrings = window.MrDocRoutineUI?.getRoutineStrings?.(S.lang) || {};
        if (action === "taken") {
          target.status = "taken";
          target.markedAt = window.MrDocRoutineUI?.mergeTakenTimestamp
            ? window.MrDocRoutineUI.mergeTakenTimestamp(target.markedAt, nowIso)
            : (target.markedAt || nowIso);
          target.snoozedUntil = "";
          const rem = (S.reminders || []).find((r) => r.id === target.reminderId);
          if (rem) {
            const dateKey = window.MrDocRoutineUI?.localDateKey?.(target.scheduledAt) || new Date().toLocaleDateString("en-CA");
            rem.takenDates = [...new Set([...(rem.takenDates || []), dateKey])];
          }
          notify(`${target.medicineName}: ${rStrings.markedTaken || "Marked taken"}`);
        } else if (action === "snooze") {
          target.status = "snoozed";
          target.snoozedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
          notify(`${target.medicineName}: ${rStrings.snoozed || "Snoozed"}`);
        }
        save();
        await cacheRoutineScheduleOffline();
        syncReminderBadge();
        if (activePage === "routine") renderRoutinePage();
        if (cloudAuth?.user?.id) {
          const isOfflineNow = navigator.onLine === false;
          if (isOfflineNow && action === "taken" && routineOfflineStore) {
            await routineOfflineStore.queueTakenMark(eventId, target.markedAt);
            const q = await routineOfflineStore.listPendingTakenMarks();
            routinePendingSyncCount = q.length;
            if (activePage === "routine") renderRoutinePage();
            return;
          }
          try {
            const res = await requestJson("/api/routine/dose", {
              eventId,
              action,
              snoozeMinutes: 15,
              ...(action === "taken" ? { markedAt: target.markedAt } : {}),
            }, undefined, 15000);
            if (res?.doseEvent?.id) {
              Object.assign(target, res.doseEvent);
              save();
              await cacheRoutineScheduleOffline();
              if (activePage === "routine") renderRoutinePage();
            }
          } catch (_) {
            if (action === "taken" && routineOfflineStore) {
              await routineOfflineStore.queueTakenMark(eventId, target.markedAt);
              const q = await routineOfflineStore.listPendingTakenMarks();
              routinePendingSyncCount = q.length;
              if (activePage === "routine") renderRoutinePage();
            }
          }
        }
      }

      function renderRoutinePage() {
        const el = $("#page-routine-content");
        if (!el || !window.MrDocRoutineUI) return;
        const recs = personalRecords();
        const uiLang = activeVoiceLang?.() || S.lang || "en";
        el.innerHTML = (window.MrDocRoutineUI.renderMissedDoseAlertsHtml?.(familyCircleOverview?.alerts) || "") + window.MrDocRoutineUI.renderRoutineDashboardHtml({
          doseEvents: S.doseEvents || [],
          records: recs,
          profileName: S.profile?.name || "",
          selectedDate: routineSelectedDate,
          nowMs: Date.now(),
          canCreateFromRecord: recs.length > 0,
          lang: S.lang || "en",
          isOffline: typeof navigator !== "undefined" && navigator.onLine === false,
          pendingSyncCount: routinePendingSyncCount,
        });
        ensureFamilyCirclePolling();
        el.querySelectorAll("[data-bar-pct]").forEach((bar) => {
          bar.style.height = `${bar.dataset.barPct || 0}%`;
        });
        void cacheRoutineScheduleOffline();
        el.querySelectorAll("[data-routine-date]").forEach((btn) => {
          btn.addEventListener("click", () => {
            routineSelectedDate = btn.dataset.routineDate || "";
            renderRoutinePage();
          });
        });
        el.querySelectorAll("[data-dose-action]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.doseId;
            const action = btn.dataset.doseAction;
            if (id && action) void markRoutineDoseEvent(id, action);
          });
        });
        el.querySelectorAll("[data-dose-listen]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const dose = (S.doseEvents || []).find((e) => e.id === btn.dataset.doseListen);
            if (!dose) return;
            const rec = recs.find((r) => r.id === dose.recordId);
            const speechStr = window.MrDocRoutineUI.buildDoseSpeechText
              ? window.MrDocRoutineUI.buildDoseSpeechText(dose, rec, uiLang)
              : `${dose.medicineName}`;
            speakText(speechStr, "", true);
          });
        });
        const openStart = () => {
          const picked = recs.find((r) => r.id === S.curRecord) || recs[0];
          if (picked) openRoutineWizard(picked);
          else switchPage("records");
        };
        el.querySelector("#routine-new-btn")?.addEventListener("click", openStart);
        el.querySelector("#routine-start-from-records")?.addEventListener("click", openStart);
        if (cloudAuth?.user?.id && !routineServerSynced) {
          void syncRoutineDosesFromServer(false);
        }
      }

      async function captureSpokenNote(onTranscript, statusEl) {
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SR) {
            notify("Microphone recording is not available in this browser.", true);
            return;
          }
          const rec = new SR();
          rec.lang = speechLanguage();
          rec.interimResults = false;
          if (statusEl) statusEl.textContent = "Listening… speak clearly";
          rec.onresult = (e) => {
            const txt = e.results?.[0]?.[0]?.transcript?.trim() || "";
            if (txt) onTranscript(txt);
            if (statusEl) statusEl.textContent = txt ? "Voice note captured." : "No speech detected.";
          };
          rec.onerror = () => {
            if (statusEl) statusEl.textContent = "Could not capture voice note.";
          };
          rec.start();
          return;
        }
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (_) {
          notify("Please allow microphone permission to record what was said.", true);
          return;
        }
        const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t)) || "";
        const chunks = [];
        const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
        if (statusEl) statusEl.textContent = "Recording up to 10s… speak now";
        recorder.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
        const stopAll = () => {
          stream.getTracks().forEach((tr) => tr.stop());
        };
        const donePromise = new Promise((resolve) => {
          recorder.onstop = async () => {
            stopAll();
            const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
            if (!blob.size) {
              if (statusEl) statusEl.textContent = "No audio recorded.";
              resolve();
              return;
            }
            if (statusEl) statusEl.textContent = "Transcribing your voice note…";
            try {
              const bytes = new Uint8Array(await blob.arrayBuffer());
              let binary = "";
              for (let offset = 0; offset < bytes.length; offset += 0x8000) {
                binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
              }
              const res = await requestJson(CONFIG.transcribeEndpoint, {
                audio: btoa(binary),
                mimeType: (blob.type || mimeType || "audio/webm").split(";")[0],
                language: speechLanguage().slice(0, 2),
              }, undefined, 25000);
              const txt = String(res?.text || "").trim();
              if (txt) {
                onTranscript(txt);
                if (statusEl) statusEl.textContent = "Saved verbatim as your note.";
              } else {
                if (statusEl) statusEl.textContent = "Could not hear clear words. Try typing or speaking closer.";
              }
            } catch (err) {
              if (statusEl) statusEl.textContent = err?.message || "Transcription unavailable; please type your note.";
            }
            resolve();
          };
        });
        recorder.start(200);
        setTimeout(() => {
          if (recorder.state !== "inactive") recorder.stop();
        }, 8000);
        return donePromise;
      }

      function openRoutineWizard(record) {
        const ui = window.MrDocRoutineUI;
        if (!record || !ui) return;
        let overlay = document.getElementById("routine-wizard-overlay");
        if (!overlay) {
          overlay = document.createElement("div");
          overlay.id = "routine-wizard-overlay";
          overlay.className = "modal-backdrop routine-wizard-backdrop";
          overlay.hidden = true;
          overlay.setAttribute("role", "dialog");
          overlay.setAttribute("aria-modal", "true");
          overlay.setAttribute("aria-labelledby", "routine-wizard-title");
          document.body.appendChild(overlay);
        }
        const planMeds = (record.medicines || []).map((m, idx) => ({
          medicineIndex: idx,
          name: m.name || "",
          strength: m.strength || m.dosage || "",
          foodRule: /empty/i.test(m.timing || "") ? "Empty stomach" : /before/i.test(m.timing || "") ? "Before food" : "After food",
          slots: ui.defaultSlotsFromFrequency(m.frequency || m.timing || ""),
          durationDays: (() => { const d = String(m.duration || "").match(/(\d+)/); const n = d ? Number(d[1]) : null; return n && n <= 365 ? n : 7; })(),
          confirmed: Boolean(m.userVerified && !m.needsReview && !isMedicineLowConfidence(m)),
          included: true,
          get userVerified() { return Boolean(record.medicines?.[idx]?.userVerified); },
          get needsReview() { return Boolean(record.medicines?.[idx]?.needsReview || isMedicineLowConfidence(record.medicines?.[idx])); },
        }));
        const wiz = {
          step: 1,
          recordId: record.id,
          billName: "",
          billFileId: record.billFileId || "",
          doctorSaid: record.doctorSaid || "",
          pharmacistSaid: record.pharmacistSaid || "",
          planMeds,
          saving: false,
        };
        const overlayClose = () => {
          overlay.hidden = true;
          overlay.innerHTML = "";
        };
        const closeWizard = overlayClose;
        overlay.onclick = (e) => { if (e.target === overlay) closeWizard(); };

        async function readFileAsBase64Upload(file) {
          const buf = await file.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let binary = "";
          for (let offset = 0; offset < bytes.length; offset += 0x8000) {
            binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
          }
          return btoa(binary);
        }

        async function runWizardBillCheck(file) {
          if (!file || !cloudAuth?.user?.id) return;
          wiz.billChecking = true;
          renderWiz();
          try {
            const b64 = await readFileAsBase64Upload(file);
            const res = await requestJson("/api/bill-check", {
              image: b64,
              mimeType: file.type || "image/jpeg",
              medicines: record.medicines || [],
            }, undefined, 30000);
            record.billComparison = res;
            wiz.billComparison = res;
            save();
          } catch (err) {
            notify(err?.message || "Could not compare bill right now.", true);
          } finally {
            wiz.billChecking = false;
            renderWiz();
          }
        }

        async function runWizardStripCheck(medIdx, file) {
          if (!file) return;
          if (!cloudAuth?.user?.id) {
            notify("Sign in to run medicine strip verification.", true);
            return;
          }
          wiz.stripBusyIdx = medIdx;
          renderWiz();
          try {
            const b64 = await readFileAsBase64Upload(file);
            const res = await requestJson("/api/strip-check", {
              image: b64,
              mimeType: file.type || "image/jpeg",
              targetMedIndex: medIdx,
              medicines: record.medicines || [],
            }, undefined, 30000);
            const med = record.medicines?.[medIdx];
            if (med) {
              med.stripCheck = { ...res, userConfirmed: false, checkedAt: new Date().toISOString() };
            }
            if (wiz.planMeds[medIdx]) {
              wiz.planMeds[medIdx].confirmed = false;
            }
            save();
          } catch (err) {
            notify(err?.message || "Strip verification failed. Try a clearer photo.", true);
          } finally {
            wiz.stripBusyIdx = -1;
            renderWiz();
          }
        }

        const renderWiz = () => {
          const stepNames = [
            "Prescription & bill",
            "What the doctor said",
            "What the pharmacist said",
            "Review the plan",
            "Save routine",
          ];
          const blockedStep1 = ui.step1HasBlockedMedicines(record, isMedicineLowConfidence);
          const hasConfirmedMed = wiz.planMeds.some((m, idx) => m.included && m.confirmed && !m.needsReview && m.userVerified && !ui.stripBlocksReminder(record.medicines?.[idx]?.stripCheck));
          let bodyHtml = "";
          if (wiz.step === 1) {
            const medRows = (record.medicines || []).map((m, idx) => {
              const needsFix = ui.medicineNeedsReview(m, isMedicineLowConfidence);
              return `<div class="rw-med-check ${needsFix ? "is-flagged" : "is-ready"}" data-rw-med-idx="${idx}">
                <div class="rw-med-check-head">
                  <b>${esc(m.name && m.name.toLowerCase() !== "illegible" ? m.name : `Medicine ${idx + 1}`)}</b>
                  <span class="rw-med-flag">${needsFix ? "! Needs fix & confirm" : "✓ Verified"}</span>
                </div>
                ${needsFix ? `<div class="rw-fix-grid">
                  <label>Medicine name<input type="text" data-rw-fix-name="${idx}" value="${esc(m.name === "illegible" ? "" : (m.name || ""))}"></label>
                  <label>Strength<input type="text" data-rw-fix-strength="${idx}" value="${esc(m.strength || m.dosage || "")}" placeholder="e.g. 500 mg"></label>
                  <button type="button" class="btn-sm btn-pri" data-rw-verify-med="${idx}">✓ Confirm medicine</button>
                </div>` : `<p class="rw-med-sub">${esc([m.strength || m.dosage, m.frequency, m.timing].filter(Boolean).join(" · ") || "Ready")}</p>`}
              </div>`;
            }).join("");
            bodyHtml = `
              <div class="rw-card">
                <h3>Prescription selected</h3>
                <p><b>${esc(record.title || record.recordType || "Uploaded prescription")}</b>${record.date ? ` · ${esc(formatDisplayDate(record.date))}` : ""}</p>
                <div class="rw-inline-actions">
                  <button type="button" class="btn-sm btn-sec" id="rw-upload-new-rx">Upload new prescription</button>
                  <label class="btn-sm btn-sec rw-bill-btn">＋ Optional pharmacy bill<input type="file" id="rw-bill-input" accept="image/*,.pdf" hidden></label>
                </div>
                ${wiz.billName || wiz.billFileId ? `<p class="rw-bill-tag">✓ Pharmacy bill attached: ${esc(wiz.billName || wiz.billFileId)}</p>` : `<p class="rw-hint">Adding the pharmacy bill is optional — you can attach it now or skip.</p>`}
                ${wiz.billChecking ? `<p class="rw-hint">Comparing pharmacy bill to prescription…</p>` : ""}
                ${wiz.billComparison || record.billComparison ? ui.renderBillComparisonCardHtml(wiz.billComparison || record.billComparison) : ""}
              </div>
              <div class="rw-card">
                <h3>Check medicines (${(record.medicines || []).length})</h3>
                ${(record.medicines || []).length ? medRows : `<p class="rw-blocked-note">No medicines were found on this record yet. Upload a clearer prescription photo first.</p>`}
                ${blockedStep1 ? `<p class="rw-blocked-note" role="alert">Please fix and confirm every flagged medicine above before moving to the next step.</p>` : ""}
              </div>`;
          } else if (wiz.step === 2) {
            bodyHtml = `
              <div class="rw-card">
                <h3>What the doctor said</h3>
                <p class="rw-verbatim-notice">Saved verbatim as <strong>your own note</strong>. Mr.Doc will never rewrite it into instructions.</p>
                <div class="rw-voice-row">
                  <button type="button" class="btn-sm btn-pri" id="rw-speak-doctor">🎤 Speak what the doctor said</button>
                  <span id="rw-doctor-voice-status" class="rw-voice-status" role="status"></span>
                </div>
                <label class="rw-textarea-label" for="rw-doctor-said">Doctor said (your note)</label>
                <textarea id="rw-doctor-said" class="rw-textarea" rows="4" placeholder="Example: Take the night tablet after dinner and drink warm water">${esc(wiz.doctorSaid)}</textarea>
              </div>`;
          } else if (wiz.step === 3) {
            bodyHtml = `
              <div class="rw-card">
                <h3>What the pharmacist said</h3>
                <p class="rw-verbatim-notice">Saved verbatim as <strong>your own note</strong>. Mr.Doc will never rewrite it into instructions.</p>
                <div class="rw-voice-row">
                  <button type="button" class="btn-sm btn-pri" id="rw-speak-pharmacist">🎤 Speak what the pharmacist said</button>
                  <span id="rw-pharmacist-voice-status" class="rw-voice-status" role="status"></span>
                </div>
                <label class="rw-textarea-label" for="rw-pharmacist-said">Pharmacist said (your note)</label>
                <textarea id="rw-pharmacist-said" class="rw-textarea" rows="4" placeholder="Example: Keep strips in a cool, dry place away from sunlight">${esc(wiz.pharmacistSaid)}</textarea>
              </div>`;
          } else if (wiz.step === 4) {
            bodyHtml = `
              <p class="routine-safety-banner" role="note">${esc(ui.SAFETY_NOTICE)}</p>
              <div class="rw-plan-list">
                ${wiz.planMeds.map((pm, i) => {
                  const slotChips = ui.SLOT_ORDER.map((sKey) => {
                    const sm = ui.SLOT_META[sKey];
                    const active = pm.slots.includes(sKey);
                    return `<button type="button" class="rw-chip ${active ? "is-selected" : ""}" data-rw-slot="${i}:${sKey}" aria-pressed="${active ? "true" : "false"}">${sm.icon} ${esc(sm.label)}</button>`;
                  }).join("");
                  const foodChips = ui.FOOD_RULES.map((fr) => {
                    const active = pm.foodRule === fr;
                    return `<button type="button" class="rw-chip ${active ? "is-selected" : ""}" data-rw-food="${i}:${esc(fr)}" aria-pressed="${active ? "true" : "false"}">${esc(fr)}</button>`;
                  }).join("");
                  const durChips = ui.DURATION_CHOICES.map((d) => {
                    const active = pm.durationDays === d;
                    return `<button type="button" class="rw-chip ${active ? "is-selected" : ""}" data-rw-dur="${i}:${d === null ? "ongoing" : d}" aria-pressed="${active ? "true" : "false"}">${d === null ? "Ongoing" : `${d} days`}</button>`;
                  }).join("");
                  const slotSummary = pm.slots.map((s) => ui.SLOT_META[s]?.label || s).join(", ");
                  const stripCheck = record.medicines?.[pm.medicineIndex]?.stripCheck;
                  const stripGuard = ui.canConfirmMedicineWithStrip(pm, stripCheck);
                  return `<article class="rw-card rw-plan-card ${pm.confirmed ? "is-confirmed" : ""}">
                    <div class="rw-plan-head">
                      <h3>${esc(pm.name)}${pm.strength ? ` <span>${esc(pm.strength)}</span>` : ""}</h3>
                      <span class="rw-readback">Will remind: ${esc(slotSummary)} · ${esc(pm.foodRule)} · ${pm.durationDays ? `${pm.durationDays} days` : "Ongoing"}</span>
                    </div>
                    <div class="rw-chip-group"><span>When?</span><div class="rw-chip-row">${slotChips}</div></div>
                    <div class="rw-chip-group"><span>With food?</span><div class="rw-chip-row">${foodChips}</div></div>
                    <div class="rw-chip-group"><span>For how long?</span><div class="rw-chip-row">${durChips}</div></div>
                    <div class="rw-strip-row">
                      <label class="btn-sm btn-sec rw-bill-btn">${wiz.stripBusyIdx === pm.medicineIndex ? "Checking strip…" : "📷 Check strip / box"}<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-rw-strip-file="${pm.medicineIndex}"></label>
                    </div>
                    ${stripCheck ? ui.renderStripCheckCardHtml(stripCheck, pm.medicineIndex) : ""}
                    <div class="rw-plan-confirm-row">
                      <button type="button" class="btn-sm ${pm.confirmed ? "btn-pri" : "btn-sec"}" data-rw-confirm="${i}" aria-pressed="${pm.confirmed ? "true" : "false"}" ${!stripGuard.allowed ? "disabled" : ""}>${pm.confirmed ? "✓ Confirmed" : "Confirm this medicine"}</button>
                      <button type="button" class="btn-sm btn-sec" data-rw-skip="${i}">${pm.included ? "Leave out" : "Include again"}</button>
                    </div>
                    ${!stripGuard.allowed ? `<p class="rw-blocked-note">${esc(stripGuard.reason)}</p>` : ""}
                  </article>`;
                }).join("")}
              </div>
              ${!hasConfirmedMed ? `<p class="rw-blocked-note">Please confirm at least one medicine above before saving your routine.</p>` : ""}`;
          } else {
            const payload = ui.buildRoutinePayload(wiz);
            bodyHtml = `
              <p class="routine-safety-banner" role="note">${esc(ui.SAFETY_NOTICE)}</p>
              <div class="rw-card">
                <h3>Ready to save your routine</h3>
                <ul class="rw-summary-list">
                  ${payload.medicines.map((m) => `<li><b>${esc(m.name)}${m.strength ? ` (${esc(m.strength)})` : ""}</b> — ${esc(m.slots.map((s) => ui.SLOT_META[s]?.label || s).join(", "))} · ${esc(m.foodRule)} · ${m.durationDays ? `${m.durationDays} days` : "Ongoing"}</li>`).join("")}
                </ul>
                ${wiz.doctorSaid ? `<p class="rw-note-preview"><b>Your note · Doctor said:</b> “${esc(wiz.doctorSaid)}”</p>` : ""}
                ${wiz.pharmacistSaid ? `<p class="rw-note-preview"><b>Your note · Pharmacist said:</b> “${esc(wiz.pharmacistSaid)}”</p>` : ""}
              </div>`;
          }

          const nextDisabled = (wiz.step === 1 && blockedStep1) || (wiz.step === 4 && !hasConfirmedMed) || wiz.saving;
          overlay.innerHTML = `<div class="modal-card routine-wizard-card">
            <header class="rw-header">
              <div>
                <span class="rw-step-kicker">Step ${wiz.step} of 5 · ${esc(stepNames[wiz.step - 1])}</span>
                <h2 id="routine-wizard-title">Make this a routine</h2>
              </div>
              <button type="button" class="btn-sm btn-sec" id="rw-close" aria-label="Close routine guide">✕</button>
            </header>
            <div class="rw-progress" aria-hidden="true">
              ${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= wiz.step ? "is-active" : ""}"></span>`).join("")}
            </div>
            <div class="rw-body">${bodyHtml}</div>
            <footer class="rw-footer">
              ${wiz.step > 1 ? `<button type="button" class="btn-sm btn-sec" id="rw-back">← Back</button>` : `<span></span>`}
              ${wiz.step < 5
                ? `<button type="button" class="btn-sm btn-pri" id="rw-next" ${nextDisabled ? "disabled" : ""}>Next: ${esc(stepNames[wiz.step])} →</button>`
                : `<button type="button" class="btn-sm btn-pri" id="rw-save" ${wiz.saving ? "disabled" : ""}>${wiz.saving ? "Saving…" : "Save medicine routine"}</button>`}
            </footer>
          </div>`;

          overlay.querySelector("#rw-close")?.addEventListener("click", closeWizard);
          overlay.querySelector("#rw-back")?.addEventListener("click", () => {
            if (wiz.step === 2) wiz.doctorSaid = overlay.querySelector("#rw-doctor-said")?.value || "";
            if (wiz.step === 3) wiz.pharmacistSaid = overlay.querySelector("#rw-pharmacist-said")?.value || "";
            wiz.step = ui.normalizeWizardStep(wiz.step - 1);
            renderWiz();
          });
          overlay.querySelector("#rw-next")?.addEventListener("click", () => {
            if (wiz.step === 2) wiz.doctorSaid = (overlay.querySelector("#rw-doctor-said")?.value || "").trim();
            if (wiz.step === 3) wiz.pharmacistSaid = (overlay.querySelector("#rw-pharmacist-said")?.value || "").trim();
            wiz.step = ui.normalizeWizardStep(wiz.step + 1);
            renderWiz();
          });
          overlay.querySelector("#rw-upload-new-rx")?.addEventListener("click", () => { closeWizard(); $("#file-inp")?.click(); });
          overlay.querySelector("#rw-bill-input")?.addEventListener("change", (ev) => {
            const f = ev.target?.files?.[0];
            if (!f) return;
            wiz.billName = f.name;
            wiz.billFileId = `bill-${Date.now()}-${f.name.slice(0, 40)}`;
            renderWiz();
            void runWizardBillCheck(f);
          });
          overlay.querySelectorAll("[data-rw-strip-file]").forEach((inp) => {
            inp.addEventListener("change", (ev) => {
              const f = ev.target?.files?.[0];
              const medIdx = Number(inp.dataset.rwStripFile);
              if (f && Number.isInteger(medIdx)) void runWizardStripCheck(medIdx, f);
            });
          });
          overlay.querySelectorAll("[data-strip-confirm-idx]").forEach((chk) => {
            chk.addEventListener("change", () => {
              const medIdx = Number(chk.dataset.stripConfirmIdx);
              const med = record.medicines?.[medIdx];
              if (med?.stripCheck) {
                med.stripCheck.userConfirmed = chk.checked;
                save();
                renderWiz();
              }
            });
          });
          overlay.querySelectorAll("[data-rw-verify-med]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const idx = Number(btn.dataset.rwVerifyMed);
              const target = record.medicines?.[idx];
              if (!target) return;
              const nameVal = (overlay.querySelector(`[data-rw-fix-name="${idx}"]`)?.value || "").trim();
              const strengthVal = (overlay.querySelector(`[data-rw-fix-strength="${idx}"]`)?.value || "").trim();
              if (!nameVal || nameVal.toLowerCase() === "illegible") {
                notify("Please enter a clear medicine name first.", true);
                return;
              }
              target.name = nameVal;
              if (strengthVal) target.strength = strengthVal;
              target.needsReview = false;
              target.userVerified = true;
              if (wiz.planMeds[idx]) {
                wiz.planMeds[idx].name = nameVal;
                wiz.planMeds[idx].strength = strengthVal || wiz.planMeds[idx].strength;
              }
              record.reviewRequired = record.medicines.some((mm) => ui.medicineNeedsReview(mm, isMedicineLowConfidence));
              if (!record.reviewRequired) record.medicinesConfirmed = true;
              save();
              renderWiz();
            });
          });
          overlay.querySelector("#rw-speak-doctor")?.addEventListener("click", () => {
            const area = overlay.querySelector("#rw-doctor-said");
            const st = overlay.querySelector("#rw-doctor-voice-status");
            void captureSpokenNote((txt) => {
              wiz.doctorSaid = area?.value ? `${area.value.trim()} ${txt}`.trim() : txt;
              if (area) area.value = wiz.doctorSaid;
            }, st);
          });
          overlay.querySelector("#rw-doctor-said")?.addEventListener("input", (e) => { wiz.doctorSaid = e.target.value; });
          overlay.querySelector("#rw-speak-pharmacist")?.addEventListener("click", () => {
            const area = overlay.querySelector("#rw-pharmacist-said");
            const st = overlay.querySelector("#rw-pharmacist-voice-status");
            void captureSpokenNote((txt) => {
              wiz.pharmacistSaid = area?.value ? `${area.value.trim()} ${txt}`.trim() : txt;
              if (area) area.value = wiz.pharmacistSaid;
            }, st);
          });
          overlay.querySelector("#rw-pharmacist-said")?.addEventListener("input", (e) => { wiz.pharmacistSaid = e.target.value; });
          overlay.querySelectorAll("[data-rw-slot]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const [idxStr, slotKey] = btn.dataset.rwSlot.split(":");
              const pm = wiz.planMeds[Number(idxStr)];
              if (!pm) return;
              if (slotKey === "sos") {
                pm.slots = ["sos"];
              } else {
                const rest = pm.slots.filter((s) => s !== "sos");
                pm.slots = rest.includes(slotKey) ? (rest.length > 1 ? rest.filter((s) => s !== slotKey) : rest) : [...rest, slotKey];
              }
              renderWiz();
            });
          });
          overlay.querySelectorAll("[data-rw-food]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const [idxStr, rule] = btn.dataset.rwFood.split(":");
              const pm = wiz.planMeds[Number(idxStr)];
              if (pm) { pm.foodRule = rule; renderWiz(); }
            });
          });
          overlay.querySelectorAll("[data-rw-dur]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const [idxStr, val] = btn.dataset.rwDur.split(":");
              const pm = wiz.planMeds[Number(idxStr)];
              if (pm) { pm.durationDays = val === "ongoing" ? null : Number(val); renderWiz(); }
            });
          });
          overlay.querySelectorAll("[data-rw-confirm]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const pm = wiz.planMeds[Number(btn.dataset.rwConfirm)];
              if (pm) { pm.included = true; pm.confirmed = !pm.confirmed; renderWiz(); }
            });
          });
          overlay.querySelectorAll("[data-rw-skip]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const pm = wiz.planMeds[Number(btn.dataset.rwSkip)];
              if (pm) { pm.included = !pm.included; if (!pm.included) pm.confirmed = false; renderWiz(); }
            });
          });
          overlay.querySelector("#rw-save")?.addEventListener("click", async () => {
            const payload = ui.buildRoutinePayload(wiz);
            if (!payload.medicines.length) {
              notify("Confirm at least one medicine before saving.", true);
              return;
            }
            wiz.saving = true;
            renderWiz();
            record.doctorSaid = payload.doctorSaid;
            record.pharmacistSaid = payload.pharmacistSaid;
            record.billFileId = payload.billFileId;
            record.routineCreatedAt = new Date().toISOString();
            record.medicinesConfirmed = true;
            let savedFromServer = false;
            if (cloudAuth?.user?.id) {
              try {
                const res = await requestJson("/api/routine/create", payload, undefined, 20000);
                if (Array.isArray(res?.reminders)) {
                  S.reminders = [...(S.reminders || []), ...res.reminders];
                }
                if (Array.isArray(res?.doseEvents)) {
                  const byId = new Map((S.doseEvents || []).map((e) => [e.id, e]));
                  res.doseEvents.forEach((ev) => byId.set(ev.id, ev));
                  S.doseEvents = [...byId.values()];
                }
                savedFromServer = true;
              } catch (err) {
                notify(err?.message || "Saved locally. Cloud routine sync failed.", true);
              }
            }
            if (!savedFromServer) {
              const todayKey = ui.localDateKey(Date.now());
              const newReminders = [];
              const newEvents = [];
              for (const med of payload.medicines) {
                const schedDays = Math.min(med.durationDays || 7, 14);
                const startDate = todayKey;
                const endDate = med.durationDays ? ui.addDaysToDateKey(todayKey, med.durationDays - 1) : "";
                for (const slot of med.slots) {
                  if (slot === "sos") continue;
                  const hhmm = ui.SLOT_META[slot]?.time || "08:00";
                  const remId = `rem-${crypto.randomUUID().slice(0, 12)}`;
                  newReminders.push({
                    id: remId,
                    type: "medicine",
                    recordId: record.id,
                    medicineIndex: med.medicineIndex,
                    days: [0, 1, 2, 3, 4, 5, 6],
                    startDate,
                    endDate,
                    time: hhmm,
                    takenDates: [],
                  });
                  for (let offset = 0; offset < schedDays; offset += 1) {
                    const dKey = ui.addDaysToDateKey(todayKey, offset);
                    const [hh, mm] = hhmm.split(":").map(Number);
                    const [yy, mo, dd] = dKey.split("-").map(Number);
                    const schedIso = new Date(yy, mo - 1, dd, hh, mm, 0, 0).toISOString();
                    newEvents.push({
                      id: `dose-${crypto.randomUUID().slice(0, 12)}`,
                      recordId: record.id,
                      reminderId: remId,
                      familyMemberId: "",
                      medicineName: med.name,
                      strength: med.strength,
                      foodRule: med.foodRule,
                      slotLabel: slot,
                      scheduledAt: schedIso,
                      status: "due",
                      markedAt: "",
                      snoozedUntil: "",
                    });
                  }
                }
              }
              S.reminders = [...(S.reminders || []), ...newReminders];
              S.doseEvents = [...(S.doseEvents || []), ...newEvents];
            }
            save();
            syncReminderBadge();
            closeWizard();
            notify("Medicine routine saved!");
            switchPage("routine");
          });
        };
        overlay.hidden = false;
        renderWiz();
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

      function setupReminderTimeChoices(value = "") {
        const hourSelect = $("#medicine-reminder-hour");
        const minuteSelect = $("#medicine-reminder-minute");
        const periodSelect = $("#medicine-reminder-period");
        if (!hourSelect || !minuteSelect || !periodSelect) return;
        if (hourSelect.options.length === 1) {
          for (let hour = 1; hour <= 12; hour++) hourSelect.add(new Option(String(hour).padStart(2, "0"), String(hour)));
          for (let minute = 0; minute < 60; minute++) minuteSelect.add(new Option(String(minute).padStart(2, "0"), String(minute).padStart(2, "0")));
        }
        const syncPresets = (timeVal) => {
          document.querySelectorAll("[data-reminder-preset]").forEach((btn) => {
            const on = btn.dataset.reminderPreset === timeVal;
            btn.classList.toggle("on", on);
            btn.setAttribute("aria-pressed", String(on));
          });
        };
        const match = /^(\d{2}):(\d{2})$/.exec(value);
        if (!match) {
          hourSelect.value = "";
          minuteSelect.value = "";
          periodSelect.value = "";
          syncPresets("");
          return;
        }
        const hour24 = Number(match[1]);
        hourSelect.value = String(hour24 % 12 || 12);
        minuteSelect.value = match[2];
        periodSelect.value = hour24 >= 12 ? "PM" : "AM";
        syncPresets(value);
      }
      function selectedReminderTime() {
        const hour = Number($("#medicine-reminder-hour")?.value);
        const minute = $("#medicine-reminder-minute")?.value;
        const period = $("#medicine-reminder-period")?.value;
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
        if (activePage === "routine") renderRoutinePage();
        if (activePage === "records") renderRecordsPage();
        notify("Marked as taken.");
      }
      function claimReminderLock(lockKey) {
        try {
          if (localStorage.getItem(lockKey) === "1") return false;
          localStorage.setItem(lockKey, "1");
          return true;
        } catch (_) {
          return true;
        }
      }
      function checkMedicineReminders() {
        if (!Array.isArray(S.reminders)) return;
        const now = new Date();
        const day = now.toLocaleDateString("en-CA");
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        for (const reminder of S.reminders) {
          const dueAt = reminder.scheduledAt ? Date.parse(reminder.scheduledAt) : NaN;
          const oneTimeDue = Number.isFinite(dueAt) && dueAt <= now.getTime() && !reminder.firedAt;
          const withinDateRange = (!reminder.startDate || day >= reminder.startDate) && (!reminder.endDate || day <= reminder.endDate);
          const selectedDay = !Array.isArray(reminder.days) || !reminder.days.length || reminder.days.includes(now.getDay());
          const [remHour, remMin] = String(reminder.time || "").split(":").map(Number);
          const scheduledMinutes = Number.isFinite(remHour) && Number.isFinite(remMin) ? remHour * 60 + remMin : -1;
          const inCatchUpWindow = scheduledMinutes >= 0 && nowMinutes >= scheduledMinutes && nowMinutes <= scheduledMinutes + 30;
          const alreadyTakenToday = Array.isArray(reminder.takenDates) && reminder.takenDates.includes(day);
          const dailyDue = !reminder.scheduledAt && withinDateRange && selectedDay && inCatchUpWindow && reminder.lastFired !== day && !alreadyTakenToday;
          if (!oneTimeDue && !dailyDue) continue;
          const lockKey = `mrdoc_rem_${reminder.id}_${oneTimeDue ? "once" : day}`;
          if (!claimReminderLock(lockKey)) continue;
          const record = workspaceRecord(reminder.recordId);
          const careRecord = reminder.type === "care" && record && !isDemo(record) && !isUnavailable(record) ? record : null;
          const med = reminder.type === "care" ? null : record?.medicines?.[reminder.medicineIndex];
          if (reminder.type === "care" ? ![...(careRecord?.selfCareTips || []), ...(currentRecordTranslation(careRecord, S.lang)?.selfCareTips || [])].includes(reminder.message) : !record?.medicinesConfirmed || !med?.userVerified || med.needsReview) continue;
          if (oneTimeDue) reminder.firedAt = now.toISOString();
          else reminder.lastFired = day;
          save();
          const medicineName = med?.name || "Confirmed medicine";
          const reminderLang = activeVoiceLang?.() || S.lang || "en";
          const message = reminder.type === "care"
            ? `Care suggestion from your report: ${reminder.message}`
            : (window.MrDocRoutineUI?.getRoutineStrings?.(reminderLang)?.reminderSay?.(medicineName, med?.timing || "") ||
              ({
                en: `It’s time for your scheduled medicine reminder: ${medicineName}. Follow the prescription instructions.`,
                hi: `आपकी दवा की तय याद दिलाने का समय है: ${medicineName}। पर्चे के निर्देशों का पालन करें।`,
                te: `మీరు నిర్ణయించిన మందు గుర్తు సమయం: ${medicineName}. ప్రిస్క్రిప్షన్ సూచనలను పాటించండి.`,
                ta: `நீங்கள் திட்டமிட்ட மருந்து நினைவூட்டல் நேரம்: ${medicineName}. மருந்துச் சீட்டு வழிமுறைகளைப் பின்பற்றுங்கள்.`,
              })[reminderLang] || `It’s time for your scheduled medicine reminder: ${medicineName}. Follow the prescription instructions.`);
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
        if (reminderPopupShowing || !pendingReminderPopups.length || document.body.classList.contains("voice-active")) return;
        const alert = pendingReminderPopups.shift();
        const overlay = $("#medicine-alert-overlay");
        overlay.dataset.recordId = alert.recordId;
        overlay.dataset.medicineIndex = alert.medicine ? String(alert.medicineIndex) : "";
        overlay.dataset.type = alert.type;
        overlay.dataset.reminderId = alert.reminderId || "";
        const rStrings = window.MrDocRoutineUI?.getRoutineStrings?.(S.lang || "en");
        const medPopupTitle = rStrings?.nextDoseBadge?.replace(/^•\s*/, "") || "It’s time for your medicine";
        $("#medicine-alert-title").textContent = alert.type === "appointment" ? "Appointment reminder" : alert.type === "care" ? "Care suggestion reminder" : medPopupTitle;
        $(".medicine-alert-safety").hidden = alert.type === "appointment";
        if (rStrings?.safetyNotice) $(".medicine-alert-safety").textContent = rStrings.safetyNotice;
        if (rStrings?.takenBtn) $("#medicine-alert-taken").textContent = rStrings.takenBtn;
        $("#medicine-alert-message").textContent = alert.body;
        const prescription = $("#medicine-alert-prescription");
        const written = alert.medicine ? [alert.medicine.sourceText || alert.medicine.rawText, medicineInstruction(alert.medicine)].filter(Boolean) : [];
        prescription.textContent = written.length ? `From your reviewed prescription: ${written.join(" · ")}` : "";
        prescription.hidden = !written.length;
        $("#medicine-alert-open-record").hidden = !alert.medicine;
        $("#medicine-alert-taken").hidden = !alert.medicine;
        overlay.hidden = false;
        reminderPopupShowing = true;
        $("#medicine-alert-dismiss").focus();
      }
      function queueReminderPopup(reminder, body, medicine) {
        pendingReminderPopups.push({ type: reminder.type === "appointment" ? "appointment" : reminder.type === "care" ? "care" : "medicine", reminderId: reminder.id, recordId: reminder.recordId, medicineIndex: reminder.medicineIndex, body, medicine });
        presentNextReminderPopup();
      }
      function dismissReminderPopup(openRecord = false) {
        const overlay = $("#medicine-alert-overlay");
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
        const record = workspaceRecord(recordId);
        const medicine = record?.medicines?.[medicineIndex];
        if (!record?.medicinesConfirmed || !medicine?.userVerified || medicine.needsReview || !medicine.name || medicine.name.toLowerCase() === "illegible") {
          notify("Review and confirm this prescription before setting a reminder.", true);
          return;
        }
        if (window.MrDocRoutineUI?.stripBlocksReminder?.(medicine.stripCheck)) {
          notify("Ask your pharmacist and confirm the strip check result before creating a reminder.", true);
          return;
        }
        const setup = $("#medicine-reminder-setup");
        const overlay = $("#medicine-reminder-setup-overlay");
        const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const existing = S.reminders.find((item) => item.recordId === recordId && item.medicineIndex === medicineIndex && !item.scheduledAt);
        setup.dataset.recordId = recordId;
        setup.dataset.medicineIndex = String(medicineIndex);
        setup.dataset.type = "medicine";
        $("#medicine-reminder-setup-title").textContent = "Set medicine reminder";
        $("#medicine-reminder-safety").textContent = "Choose reminder times that match your prescription or clinician’s instructions. This reminder does not set or change your dose. Alerts run while Mr.Doc is open in this browser.";
        $("#medicine-reminder-medicine-name").textContent = `${medicine.name}${medicine.strength || medicine.dosage ? ` · ${medicine.strength || medicine.dosage}` : ""}`;
        $("#medicine-reminder-repeat").value = existing?.days?.length ? "weekly" : "daily";
        $("#medicine-reminder-days").hidden = $("#medicine-reminder-repeat").value !== "weekly";
        $("#medicine-reminder-days").querySelectorAll("input[type=checkbox]").forEach((day) => { day.checked = Boolean(existing?.days?.includes(Number(day.value))); });
        setupReminderTimeChoices(existing?.time || "");
        $("#medicine-reminder-start").min = today;
        $("#medicine-reminder-start").value = existing?.startDate || today;
        $("#medicine-reminder-end").min = $("#medicine-reminder-start").value;
        $("#medicine-reminder-end").value = existing?.endDate || "";
        overlay.hidden = false;
        $("#medicine-reminder-hour").focus();
      }
      function openCareReminderSetup(recordId, message) {
        const candidate = workspaceRecord(recordId);
        const record = candidate && !isDemo(candidate) && !isUnavailable(candidate) ? candidate : null;
        const availableTips = [...(record?.selfCareTips || []), ...(currentRecordTranslation(record, S.lang)?.selfCareTips || [])];
        if (!availableTips.includes(message)) return notify("This report suggestion is no longer available.", true);
        const setup = $("#medicine-reminder-setup");
        const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const existing = S.reminders.find((item) => item.type === "care" && item.recordId === recordId && item.message === message && !item.scheduledAt);
        setup.dataset.type = "care";
        setup.dataset.recordId = recordId;
        setup.dataset.medicineIndex = "-1";
        $("#medicine-reminder-setup-title").textContent = "Set care reminder";
        $("#medicine-reminder-safety").textContent = "This repeats a supportive suggestion from your report, not a treatment instruction. Check with your clinician if it depends on your conditions, medicines, allergies, or diet restrictions. Alerts run while Mr.Doc is open in this browser.";
        $("#medicine-reminder-medicine-name").textContent = message;
        $("#medicine-reminder-repeat").value = existing?.days?.length ? "weekly" : "daily";
        $("#medicine-reminder-days").hidden = $("#medicine-reminder-repeat").value !== "weekly";
        $("#medicine-reminder-days").querySelectorAll("input[type=checkbox]").forEach((day) => { day.checked = Boolean(existing?.days?.includes(Number(day.value))); });
        setupReminderTimeChoices(existing?.time || "");
        $("#medicine-reminder-start").min = today;
        $("#medicine-reminder-start").value = existing?.startDate || today;
        $("#medicine-reminder-end").min = $("#medicine-reminder-start").value;
        $("#medicine-reminder-end").value = existing?.endDate || "";
        $("#medicine-reminder-setup-overlay").hidden = false;
        $("#medicine-reminder-hour").focus();
      }
      function renderReminderCenter() {
        const list = $("#reminders-list");
        const appointments = S.appointments.filter(item => item.reminderMinutes && item.date && item.time);
        if (!S.reminders.length && !appointments.length) {
          list.innerHTML = '<div class="reminder-center-empty">No reminders yet. Add one from a reviewed prescription or tap "+ Add reminder" above.</div>';
          return;
        }
        const trashSvg = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;
        const groupedMap = new Map();
        S.reminders.forEach((reminder, index) => {
          const record = workspaceRecord(reminder.recordId);
          const medicine = record?.medicines?.[reminder.medicineIndex];
          const isCare = reminder.type === "care";
          const name = isCare ? "Care suggestion" : medicine?.name || "Medicine from saved prescription";
          const groupKey = isCare
            ? `care::${reminder.recordId}::${reminder.message || index}`
            : `med::${reminder.recordId}::${String(reminder.medicineIndex)}::${name.toLowerCase()}`;
          if (!groupedMap.has(groupKey)) groupedMap.set(groupKey, { isCare, name, items: [] });
          groupedMap.get(groupKey).items.push({ reminder, index });
        });
        list.innerHTML = [...groupedMap.values()].map((group) => {
          const times = group.items.map(({ reminder }) =>
            reminder.scheduledAt
              ? `${formatDisplayDate(reminder.scheduledAt)} ${new Date(reminder.scheduledAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase()}`
              : formatDisplayTime(reminder.time || "00:00"),
          );
          const first = group.items[0].reminder;
          const repeatText = first.scheduledAt
            ? "One time"
            : Array.isArray(first.days) && first.days.length
              ? `Weekly · ${first.days.map((day) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day]).join(", ")}`
              : "Daily";
          const dateSpan = `${first.startDate ? `from ${formatDisplayDate(first.startDate)}` : ""}${first.endDate ? ` to ${formatDisplayDate(first.endDate)}` : ""}`.trim();
          const statuses = group.items.map(({ reminder }) => reminderStatus(reminder));
          const notTakenItem = group.items.find(({ reminder }) => reminderStatus(reminder) === "Not taken" && !group.isCare);
          const groupStatus = notTakenItem ? "Not taken" : statuses.includes("Upcoming") ? "Upcoming" : statuses[0] || "Upcoming";
          const indicesAttr = group.items.map(({ index }) => index).join(",");
          const headingLine = group.isCare ? group.name : `${group.name} · ${[...new Set(times)].join(", ")}`;
          return `<article class="reminder-center-item" role="listitem"><div><b>${esc(headingLine)}</b>${group.isCare ? `<small>${esc(first.message)}</small>` : ""}<small>${esc([repeatText, dateSpan].filter(Boolean).join(" · "))}</small><small class="reminder-center-status status-${groupStatus.toLowerCase().replace(/\s+/g, "-")}">${esc(groupStatus)}</small></div><div class="reminder-center-actions">${notTakenItem ? `<button class="btn-sm btn-pri" type="button" data-mark-reminder-taken="${esc(notTakenItem.reminder.id)}">Mark taken</button>` : ""}<button class="btn-sm btn-sec reminder-trash-btn" type="button" data-remove-reminder-group="${esc(indicesAttr)}" data-reminder-name="${esc(group.name)}" aria-label="Remove reminder for ${esc(group.name)}" title="Remove reminder">${trashSvg}</button></div></article>`;
        }).join("");
        list.insertAdjacentHTML("beforeend", appointments.map(item => {
          const at = new Date(`${item.date}T${item.time}:00`), alertAt = new Date(at.getTime() - item.reminderMinutes * 60000);
          const status = item.reminderFiredAt ? "Alert shown" : at.getTime() <= Date.now() ? "Appointment time passed" : "Upcoming";
          const alertDateStr = `${alertAt.getFullYear()}-${String(alertAt.getMonth() + 1).padStart(2, "0")}-${String(alertAt.getDate()).padStart(2, "0")}`;
          const alertTimeStr = `${String(alertAt.getHours()).padStart(2, "0")}:${String(alertAt.getMinutes()).padStart(2, "0")}`;
          const alertLabel = `${formatDisplayDate(alertDateStr)} · ${formatDisplayTime(alertTimeStr)}`;
          const apptLabel = `Appointment${item.facility ? ` · ${item.facility}` : ""}`;
          return `<article class="reminder-center-item" role="listitem"><div><b>${esc(apptLabel)}</b><small>Alert: ${esc(alertLabel)}</small><small>${esc(status)} · while Mr.Doc is open</small></div><button class="btn-sm btn-sec reminder-trash-btn" type="button" data-remove-appointment-reminder="${esc(item.id)}" data-reminder-name="${esc(apptLabel)}" aria-label="Remove reminder for ${esc(apptLabel)}" title="Remove reminder">${trashSvg}</button></article>`;
        }).join(""));
        list.querySelectorAll("[data-remove-appointment-reminder]").forEach(button => button.addEventListener("click", async () => {
          const item = S.appointments.find(a => a.id === button.dataset.removeAppointmentReminder);
          if (!item) return;
          if (!await confirmAction({ title: "Remove appointment reminder?", message: `Remove the alert for ${button.dataset.reminderName || "this appointment"}?`, confirmLabel: "Remove" })) return;
          item.reminderMinutes = 0; save(); renderReminderCenter();
          if (activePage === "appointments") renderAppointmentsPage();
          notify("Appointment reminder removed.");
        }));
        list.querySelectorAll("[data-remove-reminder-group]").forEach((button) => button.addEventListener("click", async () => {
          const name = button.dataset.reminderName || "this reminder";
          if (!await confirmAction({ title: "Remove reminder?", message: `Remove all saved reminder times for ${name}?`, confirmLabel: "Remove" })) return;
          const indices = String(button.dataset.removeReminderGroup || "").split(",").map(Number).filter(Number.isInteger).sort((a, b) => b - a);
          indices.forEach((index) => { if (index >= 0 && index < S.reminders.length) S.reminders.splice(index, 1); });
          save();
          renderReminderCenter();
          if (activePage === "routine") renderRoutinePage();
          if (activePage === "me") renderProfilePage();
          notify(`Reminder removed for ${name}.`);
        }));
        list.querySelectorAll("[data-mark-reminder-taken]").forEach((button) => button.addEventListener("click", () => markReminderTaken(button.dataset.markReminderTaken)));
      }
      function checkAppointmentReminders() {
        const now = Date.now();
        for (const item of S.appointments) {
          if (!window.MrDocVoiceTasks?.reminderDue(item, now)) continue;
          item.reminderFiredAt = new Date().toISOString(); save();
          const message = `Your appointment${item.facility ? ` at ${item.facility}` : ""} is at ${formatDisplayTime(item.time)} on ${formatDisplayDate(item.date, { includeWeekday: true })}.`;
          notify(message);
          queueReminderPopup({type:"appointment", id:item.id, recordId:""}, message, null);
          if ("Notification" in window && Notification.permission === "granted") new Notification("Mr.Doc · Appointment reminder", {body:message, tag:`appointment-${item.id}`});
          if (voice && !document.body.classList.contains("voice-active")) speakText(message);
        }
      }
      let checkingReplies = false;
      async function checkAppointmentEmailReplies(manual = false) {
        if (checkingReplies) return 0;
        const awaiting = S.appointments.filter((a) => a.emailStatus === "sent" && (a.clinicEmail || a.emailSubjectTag));
        if (!awaiting.length) return 0;
        checkingReplies = true;
        try {
          const data = await requestJson(CONFIG.checkAppointmentRepliesEndpoint, {}, null, 15000);
          if (!data?.configured) {
            if (manual) notify("IMAP reply checking is not configured on the server yet. Add SMTP/IMAP settings in .env.");
            return 0;
          }
          const matches = Array.isArray(data.matches) ? data.matches : [];
          for (const match of matches) {
            const appt = S.appointments.find((a) => a.id === match.appointmentId);
            if (!appt) continue;
            appt.emailStatus = match.status || "confirmed";
            if (match.date) appt.date = match.date;
            if (match.time) appt.time = match.time;
            appt.reminderMinutes = appt.reminderMinutes || 60;
            const summary = `Appointment confirmed${appt.facility ? ` at ${appt.facility}` : ""}${appt.date ? ` on ${formatDisplayDate(appt.date, { includeWeekday: true })}` : ""}${appt.time ? ` at ${formatDisplayTime(appt.time)}` : ""}!`;
            notify(summary);
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("Mr.Doc · Appointment Confirmed!", { body: summary, tag: `appt-confirmed-${appt.id}` });
            }
            if (voice && !document.body.classList.contains("voice-active")) speakText(summary);
          }
          if (matches.length) {
            save();
            if (activePage === "appointments") renderAppointmentsPage();
          }
          return matches.length;
        } catch (error) {
          if (manual) notify(error?.message || "Could not check clinic replies right now.", true);
          return 0;
        } finally {
          checkingReplies = false;
        }
      }
      setTimeout(() => checkAppointmentEmailReplies(false), 5000);
      setInterval(() => checkAppointmentEmailReplies(false), 45000);
      setTimeout(checkAppointmentReminders, 1500);
      setInterval(checkAppointmentReminders, 5000);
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

      async function clearAllSavedHealthData() {
        if (uploading) return notify("Please wait until the current file finishes before clearing saved data.");
        const confirmed = await confirmAction({
          title: "Clear all saved health data?",
          message: "This permanently deletes your medical records, chat history, reminders, health progress, and profile details saved in your account and browser. This cannot be undone.",
          confirmLabel: "Clear all data",
          cancelLabel: "Keep data",
        });
        if (!confirmed) return;
        const resetSeed = { lang: S.lang, voice: S.voice, readerMode: S.readerMode, firstVisitWelcome: true, onboardingStatus: "" };
        setActionLoadingOverlay(true, "Clearing data…");
        if (cloudAuth) {
          const priorState = S;
          try {
            const filesRes = await window.MrDocAccount.fetch("/api/files/list", { credentials: "same-origin" });
            if (filesRes.ok) {
              const filesPayload = await filesRes.json();
              for (const f of (filesPayload.files || [])) {
                if (!f?.id) continue;
                await window.MrDocAccount.fetch("/api/files/delete", {
                  method: "POST",
                  headers: { "Content-Type": "application/json", "X-CSRF-Token": cloudAuth.csrfToken },
                  credentials: "same-origin",
                  body: JSON.stringify({ fileId: f.id }),
                });
              }
            }
          } catch (_) {
            setActionLoadingOverlay(false);
            notify("Uploaded cloud files could not be deleted right now. Please try again while connected.", true);
            return;
          }
          S = hydrateWorkspaceState(resetSeed);
          const cleared = await syncAccountWorkspace({ force: true });
          if (!cleared) {
            S = priorState;
            setActionLoadingOverlay(false);
            notify("Cloud data could not be cleared. Your records are still kept so nothing gets out of sync.", true);
            return;
          }
        } else {
          S = hydrateWorkspaceState(resetSeed);
        }
        try {
          const clearedJson = JSON.stringify(S);
          localStorage.setItem("carely", clearedJson);
          if (localStorage.getItem("mrdoc_guest_mode") === "1") {
            localStorage.setItem("mrdoc_guest_workspace", clearedJson);
          }
          localStorage.removeItem("mrdoc_cloud_updated_at");
          localStorage.setItem("mrdoc_cloud_dirty", "0");
        } catch (_) {
          setActionLoadingOverlay(false);
          notify("Browser storage could not be cleared. Please try again.", true);
          return;
        }
        recordPreviews.forEach((url) => { if (String(url).startsWith("blob:")) URL.revokeObjectURL(url); });
        recordPreviews.clear();
        lastUploadFile = null;
        cancelPendingChat();
        stopSpeech();
        window.location.reload();
      }

      function renderRecordsPage() {
        const el = $("#page-records-content");
        if (!el) return;

        const userRecords = personalRecords();
        const selected =
          userRecords.find((r) => r.id === S.curRecord) || userRecords[0];
        const curR = selected;
        const translation = currentRecordTranslation(selected, S.lang);
        const t = translation || {};
        const rawSum =
          translation?.summary ||
          selected?.summary ||
          "No record selected yet.";
        const sumHtml = highlightClinicalMarkers(esc(rawSum));
        const translatedTips = Array.isArray(t.selfCareTips) ? t.selfCareTips : [];
        const recordTips = Array.isArray(curR?.selfCareTips) ? curR.selfCareTips : [];
        const savedTips = translatedTips.length ? translatedTips : recordTips;
        const tips = selected && !isDemo(selected) ? [...new Set(savedTips.length && !isUnavailable(selected) ? savedTips : fallbackReportSuggestions(curR || selected))] : [];
        const questions = [...new Set((curR && (t.doctorQuestions || curR.doctorQuestions)) || [])];
        const isOcrRecord =
          !!selected && String(selected.id).startsWith("REC-OCR-");
        const hasDuplicatePeer = selected ? Boolean(findDuplicateRecord(selected, personalRecords())) : false;
        const sourceLanguageNames = { en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil", other: "Other" };
        const detectedSourceLanguages = (curR?.sourceLanguages || [])
          .map((language) => sourceLanguageNames[language])
          .filter(Boolean);
        const needsOcrUpdate = isOcrRecord && selected.ocrVersion < 2;
        const previewUrl = selected
          ? (recordPreviews.get(selected.id) || (selected.fileUrl && !/pdf$/i.test(selected.fileMimeType || "") ? resolveStoredFileUrl(selected.fileUrl) : ""))
          : "";
        const storedFileUrl = resolveStoredFileUrl(selected?.fileUrl || "");
        const recordProgress = selected ? S.healthItems.find((item) => item.recordId === selected.id) : null;
        const injuryStarted = curR?.injuryStartDate || "";
        const injuryStartTime = injuryStarted ? new Date(`${injuryStarted}T12:00:00`).getTime() : NaN;
        const injuryDaysTracked = Number.isFinite(injuryStartTime) ? Math.max(0, Math.floor((Date.now() - injuryStartTime) / 86400000)) : null;
        const recordInjuryOverview = selected && (curR.injuryDescription || curR.diagnoses?.length || curR.bodySite) ? `
          <section class="record-injury-overview" aria-label="Injury or condition details from this record">
            <div class="record-injury-copy"><span class="health-source-tag">From uploaded record · ${esc(curR.date ? formatDisplayDate(curR.date) : "date not shown")}</span>
              <h3>${esc(curR.injuryDescription || dedupeConditions(curR.diagnoses).join(" · ") || curR.bodySite || "Health concern")}</h3>
              ${curR.bodySite ? `<p><b>Area:</b> ${esc(curR.bodySite)}</p>` : ""}
              ${curR.cause ? `<p><b>Cause stated:</b> ${esc(curR.cause)}</p>` : ""}
              ${curR.documentedSeverity ? `<p><b>Severity stated:</b> ${esc(curR.documentedSeverity)}</p>` : ""}
              <p><b>Started:</b> ${injuryStarted ? `${esc(formatDisplayDate(injuryStarted))}${injuryDaysTracked === null ? "" : ` · ${injuryDaysTracked} day${injuryDaysTracked === 1 ? "" : "s"} tracked`}` : "Not stated in this upload"}</p>
              ${curR.injuryDescription ? `<div class="healing-status">${recordProgress?.healed ? "Marked healed by you" : "In progress · based on your update"}</div><button class="btn-sm ${recordProgress?.healed ? "btn-sec" : "btn-pri"}" type="button" data-record-healed="${esc(selected.id)}">${recordProgress?.healed ? "Mark in progress" : "Mark as healed"}</button>` : ""}
            </div>
          </section>` : "";
        const needsDocumentReview =
          (isOcrRecord || selected?.importedFromFile) &&
          (Boolean(selected?.reviewRequired) || selected.medicines.some((medicine) => !medicine.userVerified));

        // Simplified abnormal watch items per user instruction
        let abnormalItems = [];
        if (curR && curR.labTests && curR.labTests.length) {
          abnormalItems = [...new Set(
            curR.labTests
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
              )
              .filter(Boolean),
          )];
        }

        el.innerHTML = !userRecords.length
          ? `
    <header class="records-page-head">
      <div>
        <h1 class="page-title">Medical records</h1>
        <p class="records-page-sub">Prescriptions, lab reports, and uploaded documents stay organized here.</p>
      </div>
    </header>
    <section class="records-empty-library">
      <div class="records-empty-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M14 3H7a2.5 2.5 0 0 0-2.5 2.5v13A2.5 2.5 0 0 0 7 21h10a2.5 2.5 0 0 0 2.5-2.5V8.5Z"/><path d="M14 3v5.5h5.5"/><path d="M8.5 13h7"/><path d="M8.5 17h4.5"/></svg>
      </div>
      <h2>Add your first prescription or lab report</h2>
      <p class="records-empty-copy">Upload a clear photo or PDF to extract medicines, schedules, lab results, and plain-language notes.</p>
      <div class="dropzone records-dropzone-empty" id="records-dropzone">
        <div class="upload-file-actions">
          <button class="btn-sm btn-pri" id="browse-record" data-guide-id="btn-upload-record" type="button">Choose file</button>
          <button class="btn-sm btn-sec" id="take-record" data-guide-id="btn-take-record" type="button">Take photo</button>
        </div>
        <span class="note">PNG, JPEG, WebP or PDF · drag &amp; drop or paste · up to 10 MB</span>
        <span id="upload-status" role="status"></span>
      </div>
      <button class="records-sample-link" id="open-records-prescription-demo" type="button">Try a sample prescription</button>
    </section>`
          : `
    <header class="records-page-head">
      <div>
        <h1 class="page-title">Medical records</h1>
        <p class="records-page-sub">${userRecords.length} saved document${userRecords.length === 1 ? "" : "s"} in your library.</p>
      </div>
      <div class="records-head-actions">
        <div class="dropzone records-upload-strip" id="records-dropzone">
          <div class="upload-file-actions">
            <button class="btn-sm btn-sec" id="browse-record" data-guide-id="btn-upload-record" type="button">Choose file</button>
            <button class="btn-sm btn-sec" id="take-record" data-guide-id="btn-take-record" type="button">Take photo</button>
          </div>
          <span class="note">PNG, JPEG, WebP or PDF · drag &amp; drop or paste · up to 10 MB</span>
          <span id="upload-status" role="status"></span>
        </div>
      </div>
    </header>
    <div class="records-workspace" data-mobile-detail="${recordsMobileDetailOpen ? "true" : "false"}">
      <aside class="records-list-pane" aria-label="Saved records">
        <div class="record-library">
          <label class="sr-only" for="record-search">Search your records</label>
          <input id="record-search" type="search" placeholder="Search title, clinic or date" value="${esc(recordQuery)}">
          <div id="record-results" class="record-results"></div>
          <button class="records-sample-link records-sample-link-inline" id="open-records-prescription-demo" type="button">Try a sample prescription</button>
        </div>
      </aside>
      <section class="records-detail-pane" aria-label="Selected report details">
        <button class="btn-sm btn-sec records-mobile-back" id="records-mobile-back" type="button">← All records</button>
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
            <summary>${reviewText("Review details that need confirmation", "నిర్ధారించాల్సిన వివరాలను చూడండి")}</summary>
          <section class="medicine-review" aria-labelledby="medicine-review-title">
            <div class="medicine-review-heading">
              <div><h3 id="medicine-review-title">${reviewText("Check details against the prescription", "అసలు చీటీతో వివరాలను పోల్చండి")}</h3><p>${reviewText("Check each field you verified. Leave unclear fields unchecked. A checked blank means that detail was not written.", "మీరు చూసిన ప్రతి వివరానికి టిక్ పెట్టండి. స్పష్టంగా లేనివాటికి టిక్ పెట్టవద్దు. ఖాళీకి టిక్ పెడితే ఆ వివరాన్ని చీటీలో రాయలేదని అర్థం.")}</p></div>
              ${curR.imageQuality && curR.imageQuality !== "unknown" ? `<span class="quality-pill quality-${esc(curR.imageQuality)}">Image: ${esc(curR.imageQuality)}</span>` : ""}
            </div>
            ${previewUrl ? `<figure class="medicine-review-original"><figcaption>${reviewText("Original image for comparison", "పోల్చడానికి అసలు చిత్రం")}</figcaption><img src="${esc(previewUrl)}" alt="Original uploaded medical document"></figure>` : ""}
            <section class="document-facts-review"><h4>${reviewText("Condition and injury details", "పరిస్థితి, గాయం వివరాలు")}</h4><label>${reviewText("Condition(s) written in the document", "చీటీలో రాసిన పరిస్థితులు")}<input id="review-diagnoses" value="${(curR.diagnoses || []).join(", ")}" autocomplete="off"></label><label>${reviewText("Body area", "శరీర భాగం")}<input id="review-body-site" value="${curR.bodySite || ""}" autocomplete="off"></label><label>${reviewText("Injury description", "గాయం వివరాలు")}<input id="review-injury-description" value="${curR.injuryDescription || ""}" autocomplete="off"></label><label>${reviewText("Cause stated in the document", "చీటీలో రాసిన కారణం")}<input id="review-cause" value="${curR.cause || ""}" autocomplete="off"></label></section>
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
                    <div class="medicine-review-row-head"><b>${esc(m.name && m.name.toLowerCase() !== "illegible" ? m.name : `Medicine ${index + 1}`)}</b>${isMedicineLowConfidence(m) ? `<span class="needs-review-pill">Needs review</span>` : ""}<span class="confidence-badge ${confidenceClass}">${confidenceLabel}</span></div>
                    <div class="medicine-review-fields">${renderMedicineReviewFields(selected.medicines[index])}</div>
                    ${m.sourceText || m.rawText ? `<p class="medicine-source"><b>As written:</b> ${esc(m.sourceText || m.rawText)}</p>` : ""}
                    ${m.reviewReason ? `<p class="ocr-field-review">${esc(m.reviewReason)}</p>` : ""}
                    ${m.alternatives?.length ? `<div class="medicine-alternatives"><span>Possible readings — choose only if the original supports it:</span>${m.alternatives.map((option) => `<button type="button" class="medicine-alternative" data-value="${esc(option)}">${esc(option)}</button>`).join("")}</div>` : ""}
                    <small class="model-confidence-note">Confidence is the model’s estimate, not a validated accuracy score.</small>
                  </article>`;
                })
                .join("")}
            </div>
            <label class="medicine-confirm-check"><input type="checkbox" id="confirm-meds-ack">${reviewText("I checked the extracted details against the original document.", "చదివిన వివరాలను అసలు చీటీతో పోల్చి చూశాను.")}</label>
            <button type="button" class="btn-sm btn-pri" id="confirm-meds" disabled>${reviewText("Save my review", "పరిశీలనను సేవ్ చేయండి")}</button>
            <p class="medicine-safety-note">Verify medicines with your doctor or pharmacist before taking them.</p>
          </section>
          </details>
        `
            : ""
        }
        ${isOcrRecord && selected.medicinesConfirmed ? `<p class="medicine-confirmed-note">Medicine review saved. Confirm instructions with your doctor or pharmacist before taking anything.</p>` : ""}
        ${needsDocumentReview ? `<button class="btn-sm btn-sec" type="button" id="review-flagged-record">${reviewText("Review flagged details", "గుర్తించిన వివరాలను పరిశీలించండి")}</button>` : ""}
        <div class="rec-head">
          <div>
            <span class="rec-tag">${esc(curR.recordType)}</span>${hasDuplicatePeer ? ` <span class="dup-pill">Possible duplicate</span>` : ""}
            <div class="rec-title">${esc(curR.title || curR.recordType)}</div>
            <div class="rec-meta">${esc([curR.facility, curR.doctorName, curR.date ? formatDisplayDate(curR.date) : "", [curR.patientName, curR.patientAge, curR.patientGender].filter(Boolean).join(" · ")].filter(Boolean).join(" • "))}</div>
            ${curR.vitalsOrMetrics ? `<div class="rec-meta rec-vitals-line"><b>Recorded details:</b> ${esc(curR.vitalsOrMetrics)}</div>` : ""}
            ${(t.followUp || curR.followUp) ? `<div class="rec-meta rec-followup-line"><b>Follow-up:</b> ${esc(t.followUp || curR.followUp)}</div>` : ""}
          </div>
          <div class="record-actions">${selected && !isDemo(selected) ? `<button class="btn-sm btn-pri" id="open-uploaded-prescription-view" type="button">Guided view</button><button class="btn-sm btn-sec" id="make-routine-from-record" type="button">Make this a routine</button>` : ""}<button class="btn-listen-summary" id="btn-listen-summary" type="button" title="Listen to summary" aria-label="Listen to summary"><span class="mic-orb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg></span><span class="listen-label">Listen Summary</span></button>${storedFileUrl ? `<a class="btn-sm btn-sec" href="${esc(storedFileUrl)}&download=1" download="${esc(selected.fileName || "medical-record")}">Download original</a>` : ""}<button class="btn-sm btn-sec" id="print-record" data-guide-id="btn-download-record">Print / PDF</button></div>
        </div>

        <div class="rec-summary">
          <b class="author">Mr.Doc says:</b>
          <div>${sumHtml}</div>
          ${(t.abnormalExplanation || curR.abnormalExplanation) && (t.abnormalExplanation || curR.abnormalExplanation) !== rawSum ? `<p class="rec-abnormal-note">${esc(t.abnormalExplanation || curR.abnormalExplanation)}</p>` : ""}
        </div>

        ${(() => {
          const recFindings = buildDisplayKeyFindings(selected, translation, activeVoiceLang());
          return recFindings.length
            ? `<section class="rec-findings-box" aria-label="Key terms and findings explained"><b>Key terms &amp; findings explained</b><ul>${recFindings.map((item) => `<li><strong>${esc(item.term || "")}</strong>${item.meaning ? `<span>${esc(item.meaning)}</span>` : ""}</li>`).join("")}</ul></section>`
            : "";
        })()}

        ${(() => {
          const recCareGiven = ((Array.isArray(translation?.careGiven) && translation.careGiven.length ? translation.careGiven : selected?.careGiven) || []).filter(Boolean);
          return recCareGiven.length
            ? `<section class="rec-care-given-box" aria-label="Treatment and care already noted"><b>Treatment &amp; care already noted</b><ul>${recCareGiven.map((item) => `<li>${esc(item)}</li>`).join("")}</ul></section>`
            : "";
        })()}

        ${recordInjuryOverview}

        ${(curR.injuryDescription || curR.diagnoses?.length) ? `<div class="record-severity-row">${curR.documentedSeverity && ["low", "medium", "serious"].includes(curR.documentedSeverity) ? `<span class="severity-pill severity-${curR.documentedSeverity}">${curR.documentedSeverity === "serious" ? "Serious" : curR.documentedSeverity === "medium" ? "Moderate" : "Mild"} · stated in record</span>` : `<span class="severity-pill severity-not-stated">Severity not stated in record</span>`}<small>Mr.Doc shows severity only when the document states it; it does not rate danger on its own.</small></div>` : ""}

        ${
          abnormalItems.length
            ? `
          <div class="abnormal-box">
            <b>To Watch:</b>
            <div class="watch-items">${abnormalItems.map((item) => esc(item)).join(" &bull; ")}</div>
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
            <div class="med-section-head-row">
              <b style="font-size:13.5px;display:block;margin-bottom:4px">Prescribed medicines (${curR.medicines.length})</b>
              ${selected && !isDemo(selected) ? `<label class="btn-sm btn-sec rw-bill-btn">🧾 Compare pharmacy bill<input type="file" accept="image/png,image/jpeg,image/webp,.pdf" hidden id="record-bill-check-input"></label>` : ""}
            </div>
            ${curR.billComparison && window.MrDocRoutineUI?.renderBillComparisonCardHtml ? window.MrDocRoutineUI.renderBillComparisonCardHtml(curR.billComparison) : ""}
            <div class="med-row">
              ${curR.medicines
                .map(
                  (m, medicineIndex) => {
                    const reviewedForReminder = selected.medicinesConfirmed && m.userVerified && !m.needsReview && m.name && m.name.toLowerCase() !== "illegible";
                    const existingReminders = reviewedForReminder ? S.reminders.filter((reminder) => reminder.recordId === selected.id && reminder.medicineIndex === medicineIndex) : [];
                    const stripBlocked = Boolean(window.MrDocRoutineUI?.stripBlocksReminder?.(m.stripCheck));
                    return `
                <div class="med-pill">
                  <div class="mh-med-title"><b>${esc(m.name || "Medicine text unclear")}</b>${m.strength || m.dosage ? `<span>(${esc(m.strength || m.dosage)})</span>` : ""}${isMedicineLowConfidence(m) ? `<span class="needs-review-pill">Needs review</span>` : ""}</div>
                  <div class="med-detail-list">
                    <div class="med-detail-row"><span class="med-detail-label">Schedule</span><span class="med-detail-val">${esc([formatScheduleFreq(m.frequency) || "Not clear in image", m.timing, m.duration].filter(Boolean).join(" · "))}</span></div>
                    ${m.instructions ? `<div class="med-detail-row"><span class="med-detail-label">Advice</span><span class="med-detail-val">${esc(m.instructions)}</span></div>` : ""}
                  </div>
                  ${m.sourceText ? `<div class="ocr-source-line"><b>As written:</b> ${esc(m.sourceText)}</div>` : ""}
                  ${m.needsReview ? '<small class="ocr-field-review">Please verify this entry from the original.</small>' : ""}
                  ${m.stripCheck && window.MrDocRoutineUI?.renderStripCheckCardHtml ? window.MrDocRoutineUI.renderStripCheckCardHtml(m.stripCheck, medicineIndex) : ""}
                  ${reviewedForReminder ? `<div class="medicine-reminder-actions"><button class="btn-sm btn-sec" type="button" data-open-med-reminder="${esc(selected.id)}:${medicineIndex}" ${stripBlocked ? "disabled" : ""}>${existingReminders.length ? "Add or change reminder" : "＋ Add reminder"}</button><label class="btn-sm btn-sec rw-bill-btn">📷 Check strip<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-record-strip-file="${esc(selected.id)}:${medicineIndex}"></label>${existingReminders.length ? `<span>${existingReminders.length} reminder${existingReminders.length === 1 ? "" : "s"} saved</span>` : ""}</div>${stripBlocked ? `<small class="reminder-caveat">Confirm the strip check result above before creating a reminder.</small>` : ""}` : `<small class="reminder-caveat">Review and confirm medicine details before adding a reminder.</small>`}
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

        ${(() => {
          if (!selected || isDemo(selected)) return "";
          const acuteInpatient = isAcuteInpatientReport(selected);
          const displayTips = acuteInpatient
            ? tips.filter((tip) => !/dietary needs during and after your hospital stay|nutrition/i.test(tip))
            : tips;
          const headingText = acuteInpatient ? "Care &amp; communication notes from this upload" : "Care &amp; follow-up suggestions from this upload";
          return `
          <section class="report-diet-guidance" aria-labelledby="report-diet-title">
            <h3 id="report-diet-title">${headingText}</h3>
            ${displayTips.length ? `<ul>${displayTips.map((tip, tipIndex) => `<li><span>${esc(tip)}</span>${savedTips.length && !acuteInpatient ? `<button type="button" class="btn-sm btn-sec" data-open-care-reminder="${tipIndex}">Remind me</button>` : ""}</li>`).join("")}</ul>` : `<p>No extra home-care instructions were specified in this upload. Follow the treating care team’s guidance.</p>`}
            <small>These notes are limited to what is written in this report and are not a diagnosis or treatment plan.</small>
          </section>`;
        })()}

        <!-- Diagnostic Test Results (NO reference range column) -->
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
                    <td><b>${esc(ts.test)}</b></td>
                    <td>${esc(ts.value)} ${esc(ts.unit)}</td>
                    <td>${ts.needsReview ? `<span class="ocr-field-review">Needs confirmation</span>` : `<span class="badge ${esc(ts.status)}">${esc(ts.status)}</span>`}</td>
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

        ${(curR.doctorSaid || curR.pharmacistSaid) ? `<section class="record-spoken-notes" aria-label="Your saved spoken and typed notes">
          ${curR.doctorSaid ? `<div class="record-spoken-note"><b>Your note · Doctor said</b><p>“${esc(curR.doctorSaid)}”</p></div>` : ""}
          ${curR.pharmacistSaid ? `<div class="record-spoken-note"><b>Your note · Pharmacist said</b><p>“${esc(curR.pharmacistSaid)}”</p></div>` : ""}
        </section>` : ""}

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
            : ""
        }
      </section>
    </div>
  `;

        // Wire up dropzone & library controls
        const dz = el.querySelector("#records-dropzone");
        el.querySelectorAll("[data-open-care-reminder]").forEach((button) => button.addEventListener("click", () => {
          const tipIndex = Number(button.dataset.openCareReminder);
          const tip = translation?.selfCareTips?.[tipIndex] || selected?.selfCareTips?.[tipIndex];
          if (tip) openCareReminderSetup(selected.id, tip);
        }));
        el.querySelectorAll("[data-open-med-reminder]").forEach((button) => button.addEventListener("click", () => {
          const [recordId, medicineIndexText] = button.dataset.openMedReminder.split(":");
          openMedicineReminderSetup(recordId, Number(medicineIndexText));
        }));
        el.querySelectorAll("[data-record-strip-file]").forEach((inp) => inp.addEventListener("change", async () => {
          const file = inp.files?.[0];
          if (!file || !selected) return;
          if (!cloudAuth?.user?.id) {
            notify("Sign in to verify a medicine strip photo.", true);
            return;
          }
          const [, idxText] = inp.dataset.recordStripFile.split(":");
          const medIdx = Number(idxText);
          try {
            const bytes = new Uint8Array(await file.arrayBuffer());
            let binary = "";
            for (let offset = 0; offset < bytes.length; offset += 0x8000) {
              binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
            }
            const res = await requestJson("/api/strip-check", {
              image: btoa(binary),
              mimeType: file.type || "image/jpeg",
              targetMedIndex: medIdx,
              medicines: selected.medicines || [],
            }, undefined, 30000);
            if (selected.medicines?.[medIdx]) {
              selected.medicines[medIdx].stripCheck = { ...res, userConfirmed: false, checkedAt: new Date().toISOString() };
              save();
              renderRecordsPage();
            }
          } catch (err) {
            notify(err?.message || "Could not verify strip photo.", true);
          }
        }));
        el.querySelectorAll("[data-strip-confirm-idx]").forEach((chk) => chk.addEventListener("change", () => {
          const medIdx = Number(chk.dataset.stripConfirmIdx);
          if (selected?.medicines?.[medIdx]?.stripCheck) {
            selected.medicines[medIdx].stripCheck.userConfirmed = chk.checked;
            save();
            renderRecordsPage();
          }
        }));
        el.querySelector("#record-bill-check-input")?.addEventListener("change", async (ev) => {
          const file = ev.target?.files?.[0];
          if (!file || !selected) return;
          if (!cloudAuth?.user?.id) {
            notify("Sign in to compare a pharmacy bill.", true);
            return;
          }
          try {
            const bytes = new Uint8Array(await file.arrayBuffer());
            let binary = "";
            for (let offset = 0; offset < bytes.length; offset += 0x8000) {
              binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
            }
            const res = await requestJson("/api/bill-check", {
              image: btoa(binary),
              mimeType: file.type || "image/jpeg",
              medicines: selected.medicines || [],
            }, undefined, 30000);
            selected.billComparison = res;
            save();
            renderRecordsPage();
          } catch (err) {
            notify(err?.message || "Could not compare pharmacy bill.", true);
          }
        });
        el.querySelector("[data-record-healed]")?.addEventListener("click", (event) => {
          const recordId = event.currentTarget.dataset.recordHealed;
          let item = S.healthItems.find((entry) => entry.recordId === recordId);
          if (!item) { item = { id: recordId, recordId, healed: false }; S.healthItems.push(item); }
          item.healed = !item.healed;
          item.healedAt = item.healed ? new Date().toISOString() : "";
          if (!save()) return;
          renderRecordsPage();
        });
        $("#browse-record")?.addEventListener("click", () => $("#file-inp")?.click());
        $("#take-record")?.addEventListener("click", () => $("#file-take")?.click());
        $("#records-mobile-back")?.addEventListener("click", () => {
          recordsMobileDetailOpen = false;
          renderRecordsPage();
        });
        const recView = $("#view-records");
        const emptyLib = el.querySelector(".records-empty-library");
        const recDropTarget = recView || dz;
        if (recDropTarget && !recDropTarget.dataset.dropBound) {
          recDropTarget.dataset.dropBound = "1";
          for (const event of ["dragenter", "dragover"]) {
            recDropTarget.addEventListener(event, (e) => {
              if (![...(e.dataTransfer?.types || [])].includes("Files")) return;
              e.preventDefault();
              recView?.classList.add("drag-over");
              el.querySelector("#records-dropzone")?.classList.add("drag");
              el.querySelector(".records-empty-library")?.classList.add("drag");
            });
          }
          recDropTarget.addEventListener("dragleave", (e) => {
            if (!recDropTarget.contains(e.relatedTarget)) {
              recView?.classList.remove("drag-over");
              el.querySelector("#records-dropzone")?.classList.remove("drag");
              el.querySelector(".records-empty-library")?.classList.remove("drag");
            }
          });
          recDropTarget.addEventListener("drop", (e) => {
            if (!e.dataTransfer?.files?.length) return;
            e.preventDefault();
            recView?.classList.remove("drag-over");
            el.querySelector("#records-dropzone")?.classList.remove("drag");
            el.querySelector(".records-empty-library")?.classList.remove("drag");
            if (e.dataTransfer.files.length !== 1)
              return notify("Please upload one report at a time.", true);
            confirmUploadFile(e.dataTransfer.files[0], "", () => $("#file-inp")?.click());
          });
        }
        if (emptyLib && !recView) {
          for (const event of ["dragenter", "dragover"])
            emptyLib.addEventListener(event, (e) => { e.preventDefault(); emptyLib.classList.add("drag"); });
        }
        const searchInput = $("#record-search");
        if (searchInput) {
          searchInput.oninput = (e) => {
            recordQuery = e.target.value;
            renderRecordResults();
          };
        }
        renderRecordResults();
        $("#open-records-prescription-demo")?.addEventListener("click", () => {
          prescriptionDemo = window.MrDocPrescriptionDemo?.build(accountDisplayName());
          if (prescriptionDemo) openPrescriptionDemo();
        });
        $("#open-uploaded-prescription-view")?.addEventListener("click", () => {
          if (selected) openUploadedPrescriptionView(selected);
        });
        $("#make-routine-from-record")?.addEventListener("click", () => {
          if (selected) openRoutineWizard(selected);
        });
        updateUploadUI();
        $("#review-flagged-record")?.addEventListener("click", () => openOcrReview(selected));
        $("#print-record")?.addEventListener("click", () => {
          document.body.classList.add("printing-record");
          window.print();
        });

        // Listen summary voice button
        const lBtn = el.querySelector("#btn-listen-summary");
        if (lBtn) lBtn.onclick = () => speakText(buildRecordSpeechText(selected, activeVoiceLang()) || rawSum);

        const confirmAck = el.querySelector("#confirm-meds-ack");
        const confirmMeds = el.querySelector("#confirm-meds");
        if (confirmAck && confirmMeds && selected) {
          el.querySelectorAll(".medicine-review-list").forEach((list) => list.addEventListener("input", clearEditedMedicineCheck));
          confirmAck.onchange = () => {
            confirmMeds.disabled = !confirmAck.checked;
          };
          el.querySelectorAll(".medicine-alternative").forEach((button) => {
            button.onclick = () => {
              const row = button.closest(".medicine-review-row");
              const name = row?.querySelector('[data-med-field="name"]');
              if (name) {
                name.value = button.dataset.value || "";
                name.dispatchEvent(new Event("input", { bubbles: true }));
                name.focus();
              }
            };
          });
          confirmMeds.onclick = () => {
            if (!confirmAck.checked) {
              notify("Please confirm you checked the details against the original document first.", true);
              return;
            }
            const priorSnapshot = JSON.parse(JSON.stringify(selected));
            selected.medicines = selected.medicines.map((medicine, index) => {
              const row = el.querySelector(`[data-med-review="${index}"]`);
              if (!row) return medicine;
              return readMedicineReview(row, medicine);
            });
            const diagnoses = el.querySelector("#review-diagnoses")?.value || "";
            selected.diagnoses = diagnoses.split(",").map((value) => value.trim()).filter(Boolean);
            selected.bodySite = el.querySelector("#review-body-site")?.value.trim() || "";
            selected.injuryDescription = el.querySelector("#review-injury-description")?.value.trim() || "";
            selected.cause = el.querySelector("#review-cause")?.value.trim() || "";
            selected.documentReviewed = true;
            selected.medicinesConfirmed = selected.medicines.length > 0 && selected.medicines.every((medicine) => medicine.userVerified && !medicine.needsReview);
            selected.reviewRequired = selected.reviewItems.length > 0 || selected.medicines.some((medicine) => medicine.needsReview) || selected.labTests.some((test) => test.needsReview);
            syncReviewedRecordBundle(selected);
            syncAutoReminders(selected);
            selected.confirmedByUserAt = new Date().toISOString();
            if (!save()) {
              Object.assign(selected, priorSnapshot);
              syncAutoReminders(selected);
              notify("Your browser storage is full, so these corrections could not be saved yet.", true);
              return;
            }
            renderRecordsPage();
            renderTimelinePage();
            renderProfilePage();
            notify(
              selected.reviewRequired
                ? "Saved. Any remaining unverified items stay marked for review."
                : "Your corrections are saved to this record.",
            );
          };
        }
      }

      let recordQuery = "";
      let recordsMobileDetailOpen = false;
      function renderRecordResults() {
        const container = $("#record-results");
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
          button.type = "button";
          button.className = "record-choice";
          button.setAttribute("aria-pressed", String(record.id === selectedRecordId));

          const titleEl = document.createElement("span");
          titleEl.className = "record-choice-title";
          titleEl.textContent = record.title || record.recordType || "Medical record";

          const metaParts = [record.facility, record.date ? formatDisplayDate(record.date) : ""].filter(Boolean);
          const metaEl = document.createElement("span");
          metaEl.className = "record-choice-meta";
          metaEl.textContent = metaParts.join(" · ") || record.recordType || "Uploaded document";

          button.append(titleEl, metaEl);
          const needsReview = Boolean(
            record.reviewRequired || (record.medicines || []).some((m) => isMedicineLowConfidence(m)),
          );
          if (needsReview) {
            const statusEl = document.createElement("span");
            statusEl.className = "needs-review-pill record-choice-status";
            statusEl.textContent = "Needs review";
            button.append(statusEl);
          }

          button.onclick = () => {
            stopSpeech();
            S.curRecord = record.id;
            recordsMobileDetailOpen = true;
            save();
            renderRecordsPage();
            $("#record-search")?.focus({ preventScroll: true });
          };
          container.append(button);
        });
      }

      // 2. FULL PAGE: HEALTH TIMELINE (Ultra-clean clinical dashboard interface)
      function formatTimelineDate(dateStr) {
        if (!dateStr) return { dayMonth: "Recent", year: "" };
        const formatted = formatDisplayDate(dateStr);
        const match = /^(.+?)\s+(\d{4})$/.exec(formatted);
        if (match) return { dayMonth: match[1], year: match[2] };
        return { dayMonth: formatted || dateStr, year: "" };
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
              <tbody>${group.points.map((point) => `<tr><td>${esc(formatDisplayDate(point.date))}</td><td><b>${esc(point.value)} ${esc(group.unit)}</b></td><td>${esc(point.title)}</td><td>${point.status === "UNKNOWN" ? "Not stated" : esc(point.status)}</td></tr>`).join("")}</tbody>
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
        const el = $("#page-timeline-content");
        if (!el) return;

        let recs = [...S.records].sort((a, b) =>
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
      <button type="button" class="timeline-segment ${timelineFilter === "all" ? "active" : ""}" data-timeline-filter="all">All Records</button>
      <button type="button" class="timeline-segment ${timelineFilter === "rx" ? "active" : ""}" data-timeline-filter="rx">Prescriptions</button>
      <button type="button" class="timeline-segment ${timelineFilter === "lab" ? "active" : ""}" data-timeline-filter="lab">Lab Reports</button>
      <button type="button" class="timeline-segment ${timelineFilter === "abnormal" ? "active" : ""}" data-timeline-filter="abnormal">Abnormalities</button>
    </div>

    ${
      !recs.length
        ? renderEmptyStateHtml({
            title: "No clinical records match this filter",
            description: "Switch filters above or upload a prescription or lab report to build your timeline.",
            iconSvg: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12h4l2.5-6 4 12 2.8-6H21"/></svg>',
          })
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
                <span class="timeline-day-month">${esc(dateObj.dayMonth)}</span>
                <span class="timeline-year">${esc(dateObj.year)}</span>
              </div>

              <!-- Connecting Node & Line -->
              <div class="clinical-timeline-axis">
                <div class="clinical-timeline-node"></div>
                <div class="clinical-timeline-line"></div>
              </div>

              <!-- Timeline Card -->
              <div class="clinical-timeline-card" role="button" tabindex="0" data-record-id="${esc(r.id)}" aria-label="Open ${esc(r.title || r.recordType)}">
                <div class="clinical-card-header">
                  <div class="clinical-card-title-group">
                    <h4 class="clinical-card-title">${esc(r.title || r.recordType)}</h4>
                    ${providerText ? `<div class="clinical-card-provider">${esc(providerText)}</div>` : ""}
                  </div>
                  <span class="clinical-type-badge">${isDemo(r) ? "Demo · " : ""}${esc(r.recordType)}</span>
                </div>

                ${
                  r.diagnoses && r.diagnoses.length
                    ? `
                  <div class="clinical-card-body">
                    <span class="clinical-label">Diagnoses:</span>
                    <span class="clinical-value">${esc(dedupeConditions(r.diagnoses).join(", "))}</span>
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
        el.querySelectorAll("[data-timeline-filter]").forEach((btn) => {
          btn.addEventListener("click", () => {
            timelineFilter = btn.dataset.timelineFilter || "all";
            renderTimelinePage();
          });
        });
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
        const el = $("#page-me-content");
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
        ];

        // Pre-escaped personal records sorted newest first
        const recs = [...personalRecords()].sort((x, y) =>
          String(y.date || "").localeCompare(String(x.date || "")),
        );
        const medRecords = recs.filter((r) => (r.medicinesConfirmed || isDemo(r)) && (r.medicines || []).length);
        const latestRxDate = medRecords[0]?.date || "";
        const medEntries = [];
        const distinctMedNames = new Set();
        const rawDiags = [];
        const todayIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        recs.forEach((r) => {
          const seenInRecord = new Set();
          if (r.medicinesConfirmed || isDemo(r)) {
            (r.medicines || []).forEach((m, medicineIndex) => {
              if (!isDemo(r) && (!m.userVerified || !m.name || m.name.toLowerCase() === "illegible")) return;
              const medKey = `${stringValue(m.name).trim().toLowerCase()}::${stringValue(m.strength || m.dosage).trim().toLowerCase()}`;
              if (!m.name || seenInRecord.has(medKey)) return;
              seenInRecord.add(medKey);
              distinctMedNames.add(stringValue(m.name).trim().toLowerCase());
              const hasReminder = S.reminders.some((rem) => rem.recordId === r.id && rem.medicineIndex === medicineIndex);
              let activeWithinDuration = false;
              const durMatch = /\b(\d+)\s*(day|week|month)/i.exec(stringValue(m.duration));
              if (durMatch && r.date && /^\d{4}-\d{2}-\d{2}/.test(r.date)) {
                const mult = /^week/i.test(durMatch[2]) ? 7 : /^month/i.test(durMatch[2]) ? 30 : 1;
                const endMs = new Date(`${r.date.slice(0, 10)}T12:00:00`).getTime() + Number(durMatch[1]) * mult * 86400000;
                activeWithinDuration = Number.isFinite(endMs) && endMs >= new Date(`${todayIso}T12:00:00`).getTime();
              }
              const isCurrent = hasReminder || activeWithinDuration || (r.date && latestRxDate && r.date === latestRxDate) || (!r.date && medRecords[0]?.id === r.id);
              medEntries.push({
                ...m,
                _recordId: r.id,
                _sourceTitle: r.title || r.recordType || "Prescription",
                _sourceDate: r.date || "",
                _isCurrent: Boolean(isCurrent),
              });
            });
          }
          (r.diagnoses || []).forEach((d) => rawDiags.push(d));
        });
        const allDiags = dedupeConditions(rawDiags);
        const visibleMedLimit = 6;
        const hiddenMedCount = Math.max(0, medEntries.length - visibleMedLimit);
        const renderMedGroups = (entries, extraHidden = false) => {
          const groups = new Map();
          entries.forEach((m) => {
            const key = `${m._sourceDate}::${m._recordId}`;
            if (!groups.has(key)) groups.set(key, { date: m._sourceDate, title: m._sourceTitle, items: [] });
            groups.get(key).items.push(m);
          });
          return [...groups.values()].map((g) => {
            const groupHead = `<div class="mh-med-group-head">${esc(g.date ? formatDisplayDate(g.date) : "Date not shown")} · ${esc(g.title)}</div>`;
            const itemsHtml = g.items.map((m) => {
              const medDetails = [formatScheduleFreq(m.frequency), m.timing, m.duration].filter(Boolean).join(" · ");
              const dose = m.strength || m.dosage || "";
              return `<div class="mh-med">
                <div class="mh-med-title"><b>${esc(m.name)}</b>${dose ? `<span>${esc(dose)}</span>` : ""}<span class="${m._isCurrent ? "mh-tag-current" : "mh-tag-past"}">${m._isCurrent ? "Current" : "Past"}</span>${isMedicineLowConfidence(m) ? `<span class="needs-review-pill">Needs review</span>` : ""}</div>
                ${medDetails ? `<small>${esc(medDetails)}</small>` : ""}
              </div>`;
            }).join("");
            return `<div class="mh-med-group${extraHidden ? " mh-med-extra" : ""}"${extraHidden ? " hidden" : ""}>${groupHead}${itemsHtml}</div>`;
          }).join("");
        };

        const isFlag = (t) =>
          t.status === "HIGH" || t.status === "LOW" || t.status === "CRITICAL";
        const flags = [];
        const seenFlags = new Set();
        recs.forEach((r) =>
          (r.labTests || []).forEach((t) => {
            const fKey = `${stringValue(t.test).toLowerCase()}::${t.value}::${r.date}`;
            if (!t.needsReview && isFlag(t) && !seenFlags.has(fKey)) {
              seenFlags.add(fKey);
              flags.push({ ...t, rid: r.id });
            }
          }),
        );
        const recent = recs.slice(0, 3);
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
          Math.round(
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
        const missingField = F.find(([k]) => !plain(S.profile[k]).trim());
        const nextStepHtml = missingField
          ? `<button type="button" class="mh-link mh-next-step" data-focus-profile="${esc(missingField[0])}">Next step: Add ${esc(missingField[1].replace(/\s*\(.*\)$/, "").toLowerCase())} →</button>`
          : `<button type="button" class="mh-link mh-next-step" data-focus-profile="name">Profile complete · Review or update details →</button>`;
        const userEnteredConditions = dedupeConditions(
          plain(S.profile.conditions).split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean),
        );
        const renderConditionChips = (list) => list.map((d) => {
          const full = conditionFullName(d);
          return full
            ? `<button type="button" class="mh-chip mh-chip-btn" data-condition-name="${esc(d)}" data-condition-full="${esc(full)}" title="${esc(full)}" aria-expanded="false">${esc(d)}</button>`
            : `<span class="mh-chip">${esc(d)}</span>`;
        }).join("");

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
          <span id="mh-pct">${pct()}% profile complete</span>
        </div>
        ${nextStepHtml}
      </div>
      <div class="mh-stats">
        <div class="mh-stat"><b>${recs.length}</b><span>Records</span></div>
        <div class="mh-stat"><b>${distinctMedNames.size}</b><span>Medicines</span></div>
        <div class="mh-stat ${flags.length ? "warn" : ""}"><b>${flags.length}</b><span>Out of range</span></div>
      </div>
    </section>

    <nav class="profile-quick-actions" aria-label="Health profile actions">
      <button type="button" class="btn-sm btn-pri" data-go="chat">Ask Mr.Doc</button>
      <button type="button" class="btn-sm btn-sec" data-go="records">Upload reports</button>
      <button type="button" class="btn-sm btn-sec" data-go="timeline">View timeline</button>
    </nav>

    <div class="mh-grid">
      <div class="mh-col">
      <section class="mh-card">
        <div class="mh-card-heading"><h3 class="mh-h">Personal details <small>Saved on this browser</small></h3><button type="button" class="btn-sm btn-sec" id="edit-profile" data-guide-id="btn-edit-profile">Edit</button></div>
        <dl class="profile-details-list">${F.map(([k, label]) => `<div><dt>${esc(label.replace(/\s*\(.*\)$/, ""))}</dt><dd>${esc(plain(S.profile[k]).trim() || "Not added")}</dd></div>`).join("")}</dl>
        <div class="mh-profile-edit" id="mh-profile-edit" hidden>
        <div class="mh-profile-savebar"><span>Review your changes, then save.</span><button type="button" class="form-btn" id="btn-save-prof" data-guide-id="btn-save-profile">Save Profile</button></div>
        <p class="note">Uploads provide your record details automatically. Some lab ranges depend on age and sex; Mr.Doc keeps the range printed on the report.</p>
        <div class="mh-form">
          ${F.map(
            ([k, l]) => `
            <div>
              <label for="prof-${k}">${l}</label>
              ${
                k === "gender" ? `<select id="prof-gender" data-guide-id="profile-field-gender"><option value="">Not provided</option>${[["female","Female"],["male","Male"],["other","Other"],["unknown","Prefer not to say"]].map(([value,label]) => `<option value="${value}" ${S.profile.gender === value ? "selected" : ""}>${label}</option>`).join("")}</select>` : ["notes", "conditions", "meds", "allergies"].includes(k)
                  ? `
                <textarea id="prof-${k}" data-guide-id="profile-field-${k}" rows="2">${esc(S.profile[k] || "")}</textarea>
              `
                  : `
                <input id="prof-${k}" data-guide-id="profile-field-${k}" ${k === "age" ? 'type="number" min="0" max="130" step="1"' : 'type="text"'} value="${esc(S.profile[k] || "")}">
              `
              }
            </div>
          `,
          ).join("")}
        </div>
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
            allDiags.length || userEnteredConditions.length
              ? `${userEnteredConditions.length ? `<div class="mh-condition-group"><span class="mh-condition-source-label">You entered</span><div class="mh-chips">${renderConditionChips(userEnteredConditions)}</div></div>` : ""}${allDiags.length ? `<div class="mh-condition-group"><span class="mh-condition-source-label">From your records</span><div class="mh-chips">${renderConditionChips(allDiags)}</div></div>` : ""}<div class="mh-condition-detail" id="mh-condition-detail" hidden></div>`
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
            <button type="button" class="mh-flag" data-record-id="${esc(t.rid)}">
              <span class="mh-flag-name">${esc(t.test)}</span>
              <span class="mh-flag-val">${esc(t.value)} ${esc(t.unit)}</span>
              <span class="badge ${esc(t.status)}">${esc(t.status)}</span>
            </button>`,
                  )
                  .join(
                    "",
                  )}</div>${flags.length > 6 ? `<p class="mh-more">+ ${flags.length - 6} more in your records</p>` : ""}`
              : `<p class="mh-empty">No out-of-range results found in your records.</p>`
          }
        </section>

        <section class="mh-card">
          <h3 class="mh-h">Recorded medicines <small>${distinctMedNames.size}</small></h3>
          ${
            medEntries.length
              ? `<div class="mh-meds">${renderMedGroups(medEntries.slice(0, visibleMedLimit), false)}${hiddenMedCount > 0 ? `${renderMedGroups(medEntries.slice(visibleMedLimit), true)}<button type="button" class="btn-sm btn-sec mh-show-all-btn" id="toggle-all-meds" aria-expanded="false">Show all (${medEntries.length})</button>` : ""}</div>`
              : `<p class="mh-empty">No confirmed medicines yet. ${uploadCta}</p>`
          }
        </section>

        <section class="mh-card">
          <div class="mh-card-heading"><h3 class="mh-h">Recent records</h3>${recs.length > 3 ? `<button type="button" class="btn-sm btn-sec" data-go="records">View all</button>` : ""}</div>
          ${
            recent.length
              ? `<div class="mh-recent">${recent
                  .map(
                    (r) => `
            <button type="button" class="mh-rec" data-record-id="${esc(r.id)}">
              <span class="rec-tag">${esc(r.recordType)}</span>
              <b>${esc(r.title || r.recordType)}</b>
              <small>${esc([r.date ? formatDisplayDate(r.date) : "", r.facility].filter(Boolean).join(" · "))}</small>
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
        const updateHero = () => {
          const q = (id) => el.querySelector(id);
          q("#mh-avatar").textContent = initials(S.profile.name) || "M";
          q("#mh-name").textContent =
            plain(S.profile.name).trim() || "Your name";
          q("#mh-sub").textContent = subText();
          q("#mh-fill").style.width = pct() + "%";
          q("#mh-pct").textContent = pct() + "% profile complete";
        };

        F.forEach(([k]) => {
          const inp = el.querySelector(`#prof-${k}`);
          if (inp) {
            inp.oninput = () => {
              if (k === "age" && inp.value && (!/^\d{1,3}$/.test(inp.value) || Number(inp.value) > 130)) return;
              inp.setAttribute("aria-invalid", String(k === "age" && inp.value && (!/^\d{1,3}$/.test(inp.value) || Number(inp.value) > 130)));
              // Keep edits in the visible form until the user presses Save Profile.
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
        const conditionDetail = el.querySelector("#mh-condition-detail");
        el.querySelectorAll(".mh-chip-btn").forEach((chip) => {
          chip.addEventListener("click", () => {
            const wasExpanded = chip.getAttribute("aria-expanded") === "true";
            el.querySelectorAll(".mh-chip-btn").forEach((c) => c.setAttribute("aria-expanded", "false"));
            if (!conditionDetail) return;
            if (wasExpanded) {
              conditionDetail.hidden = true;
              conditionDetail.textContent = "";
              return;
            }
            chip.setAttribute("aria-expanded", "true");
            conditionDetail.textContent = `${chip.dataset.conditionName}: ${chip.dataset.conditionFull}`;
            conditionDetail.hidden = false;
          });
        });
        const toggleMedsBtn = el.querySelector("#toggle-all-meds");
        if (toggleMedsBtn) {
          toggleMedsBtn.addEventListener("click", () => {
            const expanded = toggleMedsBtn.getAttribute("aria-expanded") === "true";
            el.querySelectorAll(".mh-med-extra").forEach((node) => { node.hidden = expanded; });
            toggleMedsBtn.setAttribute("aria-expanded", String(!expanded));
            toggleMedsBtn.textContent = expanded ? `Show all (${medEntries.length})` : "Show less";
          });
        }

        const sBtn = el.querySelector("#btn-save-prof");
        if (sBtn)
          sBtn.onclick = () => {
            const age = el.querySelector("#prof-age").value;
            if (age && (!/^\d{1,3}$/.test(age) || Number(age) > 130)) { notify("Please enter an age between zero and 130.", true); return; }
            const changes = Object.fromEntries(F.map(([key]) => [key, el.querySelector(`#prof-${key}`).value]));
            const saved = appActions.commit("profile", { changes });
            if (saved.ok) {
              document.dispatchEvent(new Event("mrdoc:profile-saved"));
              notify("Health profile saved on this browser.");
              const old = sBtn.textContent;
              sBtn.textContent = "✓ Saved";
              setTimeout(() => {
                sBtn.textContent = old;
              }, 1600);
              el.querySelector("#mh-profile-edit").hidden = true;
              renderProfilePage();
            } else { notify(saved.message, true); }
            renderDrawerChats();
          };
        el.querySelector("#edit-profile")?.addEventListener("click", () => {
          const editor = el.querySelector("#mh-profile-edit");
          editor.hidden = !editor.hidden;
          if (!editor.hidden) el.querySelector("#prof-name")?.focus();
        });
        el.querySelectorAll("[data-focus-profile]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const editor = el.querySelector("#mh-profile-edit");
            if (editor) editor.hidden = false;
            const field = el.querySelector(`#prof-${btn.dataset.focusProfile}`);
            field?.scrollIntoView({ behavior: "smooth", block: "center" });
            field?.focus();
          });
        });
      }

      // 6. FULL PAGE: HEALTH GUIDANCE
      function profileToolsHtml() {
        const sourcesText = (S.watchConnected && Array.isArray(S.watchData?.sources) && S.watchData.sources.length)
          ? `Connected: ${S.watchData.sources.join(", ")}`
          : (S.watchConnected && S.watchData ? "Watch data synced via Health Connect." : "Sync heart rate, sleep, steps, and SpO₂ via Android Health Connect.");
        return `<section class="mh-card"><h3 class="mh-h">Notifications &amp; watch</h3>
          <p class="note">Browser notifications alert you on this device, and Watch Health Hub syncs wearable vitals read-only from Android Health Connect.</p>
          <div class="profile-tool-actions"><button class="btn-sm btn-pri" id="enable-notifications" type="button">Enable notifications</button><button class="btn-sm btn-sec" id="connect-watch" type="button">${S.watchConnected ? "Open Watch Hub" : "Connect Watch Hub"}</button></div>
          <p id="watch-status" class="note">${esc(sourcesText)}</p>
        </section>
        <section class="mh-card"><h3 class="mh-h">ABHA health card <small>Optional</small></h3>
          <p class="note">Save details from your own card in this browser. Scanning reads the card; it does not sign into or verify your national health account.</p>
          <details class="profile-options"><summary>Add or scan card details</summary>
            <button class="btn-sm btn-sec" type="button" id="scan-abha" data-guide-id="btn-scan-abha">Scan card photo</button>
            <input type="file" id="abha-photo" accept="image/png,image/jpeg,image/webp" capture="environment" hidden>
            <p id="abha-scan-status" class="note" role="status"></p>
            <div class="mh-form"><div><label for="abha-number">14-digit ABHA number</label><input id="abha-number" type="text" inputmode="numeric" maxlength="17" placeholder="XX-XXXX-XXXX-XXXX" value="${esc(S.profile.abhaNumber || "")}"></div>
            <div><label for="abha-address">ABHA address</label><input id="abha-address" type="text" maxlength="105" placeholder="name@abdm" value="${esc(S.profile.abhaAddress || "")}"></div></div>
            <button class="btn-sm btn-pri" type="button" id="save-abha">Save card details</button>
          </details></section>
          <section class="mh-card"><h3 class="mh-h">Backup or transfer your records</h3><p class="note">Download your profile and medical records, or import a health file from your device. Files stay in this browser during import.</p>
            <div class="profile-tool-actions"><button class="btn-sm btn-pri" id="download-health" data-guide-id="btn-download-health" type="button">Download health backup</button><button class="btn-sm btn-sec" id="import-health" data-guide-id="btn-import-health" type="button">Import health file</button></div>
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
        const connectWatchBtn = el.querySelector("#connect-watch");
        if (connectWatchBtn) {
          connectWatchBtn.onclick = () => {
            switchPage("watch", { originEl: connectWatchBtn });
          };
        }
        const readerModeBtn = el.querySelector("#reader-mode");
        if (readerModeBtn) {
          readerModeBtn.onclick = () => {
            S.readerMode = !S.readerMode;
            if (!save()) { S.readerMode = !S.readerMode; return; }
            document.body.classList.toggle("reader-mode", S.readerMode);
            readerModeBtn.setAttribute("aria-pressed", String(S.readerMode));
            readerModeBtn.textContent = S.readerMode ? "Use standard text" : "Use larger text";
            syncSettingsUI();
          };
        }
        el.querySelector("#abha-number").oninput = (event) => { event.target.value = MrDocHealth.formatAbha(event.target.value); };
        el.querySelector("#save-abha").onclick = () => {
          try {
            const fields = MrDocHealth.validateAbha(el.querySelector("#abha-number").value, el.querySelector("#abha-address").value.trim());
            const saved = appActions.commit("abha", fields);
            if (!saved.ok) { notify(saved.message, true); return; }
            document.dispatchEvent(new Event("mrdoc:abha-saved"));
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

      let guideSelectedTopicId = "";
      function renderGuidePage() {
        const el = $("#page-guide-content");
        if (!el) return;

        const iconSvg = (paths) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
        const chevronSvg = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>`;
        const topics = [
          {
            id: "sleep",
            icon: iconSvg('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'),
            title: "Better Sleep",
            question: "How can I sleep better naturally?",
            summary: "Keep a consistent sleep and wake time every day, dim screens 45–60 minutes before bed, keep your bedroom cool and dark, and avoid caffeine or heavy meals late in the evening.",
            whenDoctor: "See a doctor if poor sleep lasts several weeks, causes daytime exhaustion, or comes with loud snoring or breathing pauses.",
          },
          {
            id: "hydration",
            icon: iconSvg('<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>'),
            title: "Hydration Rules",
            question: "How much water should I drink each day?",
            summary: "Most adults do well sipping fluids steadily through the day until urine is pale straw-yellow. Increase fluids in hot weather, exercise, or fever/diarrhea (use ORS if losing fluids).",
            whenDoctor: "Ask your doctor for exact fluid limits if you have kidney disease or heart failure, or get urgent care if dizzy and unable to keep fluids down.",
          },
          {
            id: "headaches",
            icon: iconSvg('<circle cx="12" cy="12" r="9"/><path d="M12 8v4"/><path d="M12 16h.01"/>'),
            title: "Managing Headaches",
            question: "I have a headache. What can I do?",
            summary: "Common everyday triggers include dehydration, skipped meals, eyestrain, poor sleep, and stress. Rest in a quiet dim room, drink water, and avoid stacking extra painkillers.",
            whenDoctor: "Seek urgent care for a sudden severe 'thunderclap' headache, fever with stiff neck, vision loss, numbness, confusion, or headaches after a head injury.",
          },
          {
            id: "cold-flu",
            icon: iconSvg('<path d="M12 3v18"/><path d="M5 12h14"/><path d="M8.5 8.5 15.5 15.5"/><path d="M15.5 8.5 8.5 15.5"/>'),
            title: "Cold & Flu Care",
            question: "I think I am catching a cold. What should I do?",
            summary: "Rest, warm fluids, saline nasal sprays, and honey-warm water (never honey for babies under 1 year) ease mild cold symptoms. Antibiotics do not treat viral colds or flu.",
            whenDoctor: "See a doctor if high fever lasts more than 3 days, or with shortness of breath, chest pain, severe ear/sinus pain, or symptoms that worsen after improving.",
          },
          {
            id: "stress",
            icon: iconSvg('<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01"/><path d="M15 9h.01"/>'),
            title: "Stress & Anxiety",
            question: "I feel stressed. Any simple ways to calm down?",
            summary: "Try slow box breathing (inhale 4s, hold 4s, exhale 6s), step away from screens for a short walk, cut back on excess caffeine, and keep regular sleep.",
            whenDoctor: "Reach out to a clinician or trusted counselor if anxiety, sadness, or panic disrupts sleep, work, or daily life.",
          },
          {
            id: "eating",
            icon: iconSvg('<path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.5"/>'),
            title: "Healthy Eating",
            question: "How do I eat healthier in a simple way?",
            summary: "Fill half your plate with vegetables and whole produce, include steady protein (dal, eggs, fish, yogurt, nuts) at each meal, favour whole grains over refined snacks, and keep added sugar and salt modest.",
            whenDoctor: "If you manage diabetes, kidney disease, or high blood pressure, ask your doctor or dietitian for tailored targets.",
          },
          {
            id: "activity",
            icon: iconSvg('<path d="M3 12h4l2.5-6 4 12 2.8-6H21"/>'),
            title: "Safe Physical Activity",
            question: "How can I start exercising safely?",
            summary: "Start gently with 15–20 minutes of brisk walking most days and gradually build toward ~150 minutes a week plus light strength work twice a week.",
            whenDoctor: "Stop and get medical clearance if exercise brings chest discomfort, dizziness, fainting, or unusual shortness of breath.",
          },
          {
            id: "first-aid",
            icon: iconSvg('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M12 9v6"/><path d="M9 12h6"/>'),
            title: "First Aid Essentials",
            question: "What are basic first aid steps for a minor cut or burn?",
            summary: "For minor burns, run cool (not ice-cold) water for 20 minutes — never butter, oil, or toothpaste. For small cuts, rinse under clean water, apply gentle pressure until bleeding stops, and cover cleanly.",
            whenDoctor: "Seek urgent care for deep/large burns, bleeding that won’t stop, animal bites, or signs of wound infection (spreading redness, warmth, pus, fever).",
          },
        ];

        const packMetaText = window.MrDocKnowledgePack?.PACK_SOURCE_CITATION || "Source: Mr.Doc Health Pack v1.2.0 · Reviewed Dec 2026";
        el.innerHTML = `
    <h1 class="page-title">Health guidance</h1>
    <div class="page-desc">Simple everyday health tips, not a diagnosis. Tap a card to read quickly or ask Mr.Doc. <span class="guide-pack-source">${esc(packMetaText)}</span></div>
    <section id="guide-answer-panel" class="guide-answer-panel" hidden></section>
    <div class="sample-grid">
      ${topics.map((t) => `
        <button type="button" class="sample-btn${guideSelectedTopicId === t.id ? " on" : ""}" data-guide-topic-id="${esc(t.id)}">
          <div class="guide-topic-head"><span>${t.icon}</span>${chevronSvg}</div>
          <b>${esc(t.title)}</b>
          <small>${esc(t.question)}</small>
        </button>
      `).join("")}
    </div>
  `;

        const panelEl = el.querySelector("#guide-answer-panel");
        const showTopic = (topic) => {
          if (!topic || !panelEl) return;
          guideSelectedTopicId = topic.id;
          panelEl.innerHTML = `
            <div class="guide-answer-head">
              <div>
                <h2 class="guide-answer-title">${esc(topic.title)}</h2>
                <p class="guide-answer-q">${esc(topic.question)}</p>
              </div>
              <button type="button" class="guide-answer-close" id="guide-answer-close" aria-label="Close">×</button>
            </div>
            <div class="guide-answer-body m a"></div>
            <div class="guide-answer-actions">
              <button type="button" class="btn-sm btn-pri" id="guide-ask-personal">Ask Mr.Doc</button>
            </div>
          `;
          renderAssistantReply(
            panelEl.querySelector(".guide-answer-body"),
            `${topic.summary}\n\n**When to see a doctor**\n${topic.whenDoctor}`,
          );
          panelEl.hidden = false;
          el.querySelectorAll("[data-guide-topic-id]").forEach((btn) => btn.classList.toggle("on", btn.dataset.guideTopicId === topic.id));
          panelEl.querySelector("#guide-answer-close")?.addEventListener("click", () => {
            guideSelectedTopicId = "";
            panelEl.hidden = true;
            el.querySelectorAll("[data-guide-topic-id]").forEach((btn) => btn.classList.remove("on"));
          });
          panelEl.querySelector("#guide-ask-personal")?.addEventListener("click", () => {
            newChat();
            switchPage("chat");
            send(topic.question);
          });
        };

        el.querySelectorAll("[data-guide-topic-id]").forEach((btn) => {
          btn.onclick = () => {
            const topic = topics.find((t) => t.id === btn.dataset.guideTopicId);
            showTopic(topic);
            panelEl?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          };
        });
        const selected = topics.find((t) => t.id === guideSelectedTopicId);
        if (selected) showTopic(selected);
      }

      // ---------------------------------------------------------------------------
      // Medical Record Processing Helpers
      // ---------------------------------------------------------------------------

      let uploading = false;
      let prescriptionDemo = null;
      let prescriptionDemoChatId = null;
      let prescriptionNarration = null;
      let firstVisitTourStarted = false;

      function accountDisplayName() {
        return [cloudAuth?.user?.username, S.profile.name]
          .find((name) => typeof name === "string" && name.trim() && !name.includes("@")) || "";
      }

      function inviteHealthChat() {
        if (activePage !== "chat") return;
        if (!guideEngine?.startGuide("firstVisitChat")) $("#inp").focus();
      }

      function renderPrescriptionDemoMessage() {
        if (!prescriptionDemo || prescriptionDemoChatId !== S.active) return;
        const ui = pUiLang();
        const message = document.createElement("div");
        message.className = "m a prescription-demo-message";
        message.id = "prescription-demo-message";
        const title = document.createElement("strong");
        title.textContent = S.lang !== "en" && ui.sampleTitle && prescriptionDemo.patient
          ? ui.sampleTitle(prescriptionDemo.patient)
          : prescriptionDemo.title;
        const summary = document.createElement("p");
        summary.id = "prescription-demo-summary";
        summary.textContent = S.lang !== "en" && ui.sampleSummary
          ? ui.sampleSummary
          : prescriptionDemo.summary;
        const button = document.createElement("button");
        button.className = "btn-sm btn-pri";
        button.id = "open-prescription-demo";
        button.dataset.guideId = "nav-prescription-full";
        button.type = "button";
        button.textContent = ui.viewFullRecord || "View full record";
        button.onclick = openPrescriptionDemo;
        message.append(title, summary, button);
        $("#prescription-demo-message")?.remove();
        $("#msgs").append(message);
        scrollMsgsToBottom(false);
        return message;
      }

      function leavePrescriptionDemo() {
        guideEngine?.cancel();
        if (activePage === "prescription-demo") switchPage("chat");
        inviteHealthChat();
      }

      const SAMPLE_PRESCRIPTION_PREVIEW_URI = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200"><rect width="320" height="200" rx="14" fill="#f7fbfd" stroke="#cde2ec" stroke-width="2"/><rect x="20" y="18" width="120" height="10" rx="5" fill="#1b7ca8"/><rect x="20" y="34" width="180" height="7" rx="3.5" fill="#7aa0b3"/><line x1="20" y1="52" x2="300" y2="52" stroke="#dce9f0" stroke-width="1.5"/><text x="20" y="76" font-family="system-ui,sans-serif" font-size="16" font-weight="700" fill="#17384b">Rx</text><rect x="50" y="66" width="190" height="8" rx="4" fill="#2c5368"/><rect x="50" y="84" width="150" height="7" rx="3.5" fill="#6f90a2"/><rect x="50" y="102" width="175" height="7" rx="3.5" fill="#6f90a2"/><rect x="50" y="120" width="140" height="7" rx="3.5" fill="#6f90a2"/><rect x="20" y="148" width="210" height="7" rx="3.5" fill="#92b0c0"/><rect x="210" y="166" width="88" height="18" rx="9" fill="#e1f2f9"/><text x="254" y="179" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#156084">SAMPLE Rx</text></svg>`
      );

      async function runPrescriptionDemo() {
        guideEngine?.cancel();
        stopSpeech();
        const chatId = S.active;
        let cancelled = false;
        let cancelResolve = null;
        uploading = true;
        updateUploadUI();
        const overlay = $("#analysis-overlay");
        const bar = $("#upload-progress-fill");
        const progress = bar.parentElement;
        const previewWrap = $("#analysis-preview-wrap");
        const previewImg = $("#analysis-preview-img");
        const previewDoc = $("#analysis-preview-doc");
        const cancelBtn = $("#analysis-cancel-btn");
        if (previewWrap && previewImg && previewDoc) {
          previewImg.src = SAMPLE_PRESCRIPTION_PREVIEW_URI;
          previewImg.hidden = false;
          previewDoc.hidden = true;
          previewWrap.hidden = false;
        }
        $("#analysis-file-name").textContent = "Sample_Prescription_Practice.png";
        const setStage = (pct, statusText) => {
          $("#analysis-status-text").textContent = statusText;
          progress.setAttribute("aria-valuenow", String(pct));
          progress.setAttribute("aria-valuetext", statusText);
          if (bar?.style) bar.style.width = `${pct}%`;
        };
        bar.classList.remove("complete");
        setStage(18, "Uploading sample prescription…");
        overlay.hidden = false;
        setExp("think");
        const waitOrCancel = (ms) => new Promise((resolve) => {
          const timer = setTimeout(() => { cancelResolve = null; resolve(); }, ms);
          cancelResolve = () => { clearTimeout(timer); cancelResolve = null; resolve(); };
        });
        if (cancelBtn) {
          cancelBtn.hidden = false;
          cancelBtn.textContent = "Stop demo upload";
          cancelBtn.onclick = () => {
            cancelled = true;
            cancelResolve?.();
          };
        }
        try {
          await waitOrCancel(580);
          if (cancelled) { notify("Sample upload stopped."); return; }
          setStage(54, "Reading handwritten prescription notes…");
          await waitOrCancel(680);
          if (cancelled) { notify("Sample upload stopped."); return; }
          setStage(86, "Preparing concise plain-language summary…");
          prescriptionDemo = window.MrDocPrescriptionDemo.build(accountDisplayName());
          prescriptionDemoChatId = chatId;
          await waitOrCancel(520);
          if (cancelled) { notify("Sample upload stopped."); return; }
          setStage(100, "Sample prescription ready");
          bar.classList.add("complete");
          await waitOrCancel(260);
        } finally {
          uploading = false;
          if (bar?.style) bar.style.width = "";
          if (previewWrap) previewWrap.hidden = true;
          if (previewImg) { previewImg.hidden = true; previewImg.removeAttribute("src"); }
          if (cancelBtn) cancelBtn.onclick = null;
          overlay.hidden = true;
          updateUploadUI();
          setExp("happy");
        }
        if (cancelled || activePage !== "chat" || S.active !== chatId) return;
        const message = renderPrescriptionDemoMessage();
        if (voice) {
          await speakText(prescriptionDemo.summary, "", true, { bubbleEl: message });
        } else {
          await sleep(900);
        }
        if (activePage !== "chat" || S.active !== chatId) return;
        guideEngine?.startGuide("viewPrescriptionDemo");
      }

      let prescriptionBeatLineTimer = 0;

      function clearPrescriptionHighlight() {
        clearInterval(prescriptionBeatLineTimer);
        prescriptionBeatLineTimer = 0;
        const container = $("#prescription-demo-details");
        container?.classList.remove("has-active-beat");
        container?.querySelectorAll(".is-speaking-card, .is-speaking-line, .is-spoken-word").forEach((node) => {
          node.classList.remove("is-speaking-card", "is-speaking-line", "is-spoken-word");
        });
      }

      function setActiveDemoWord(words, ratio) {
        if (!words.length) return;
        const clamped = Math.max(0, Math.min(0.9999, Number(ratio) || 0));
        const wordIdx = Math.min(words.length - 1, Math.floor(clamped * words.length));
        words.forEach((span, idx) => span.classList.toggle("is-spoken-word", idx === wordIdx));
      }

      function highlightPrescriptionBeat(index, speechText) {
        clearInterval(prescriptionBeatLineTimer);
        prescriptionBeatLineTimer = 0;
        const container = $("#prescription-demo-details");
        if (!container) return { card: null, words: [], startFallback: () => {} };
        const cards = [...container.querySelectorAll(".demo-beat-card")];
        const card = cards[index] || null;
        cards.forEach((c, idx) => c.classList.toggle("is-speaking-card", idx === index));
        container.classList.toggle("has-active-beat", Boolean(card));
        container.querySelectorAll(".is-spoken-word").forEach((w) => w.classList.remove("is-spoken-word"));
        if (!card) return { card: null, words: [], startFallback: () => {} };
        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        card.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
        window.MrDocAssistant?.flowToTarget?.(card);
        const words = [...card.querySelectorAll(".demo-word")];
        if (!words.length) return { card, words: [], startFallback: () => {} };
        let gotLiveProgress = false;
        let wordIdx = 0;
        setActiveDemoWord(words, 0);
        const startFallback = () => {
          clearInterval(prescriptionBeatLineTimer);
          const totalWords = Math.max(10, String(speechText || "").trim().split(/\s+/).length);
          const estMs = Math.max(1800, (totalWords / 2.7) * 1000);
          const stepMs = Math.max(95, Math.round(estMs / words.length));
          prescriptionBeatLineTimer = setInterval(() => {
            if (gotLiveProgress) { clearInterval(prescriptionBeatLineTimer); prescriptionBeatLineTimer = 0; return; }
            if (wordIdx + 1 >= words.length) {
              clearInterval(prescriptionBeatLineTimer);
              prescriptionBeatLineTimer = 0;
              return;
            }
            wordIdx++;
            setActiveDemoWord(words, wordIdx / words.length);
          }, stepMs);
        };
        return {
          card,
          words,
          startFallback,
          onLiveProgress(ratio) {
            gotLiveProgress = true;
            setActiveDemoWord(words, ratio);
          },
        };
      }

      const PRESCRIPTION_UI_I18N = {
        en: {
          tagSample: "Medical Records · Practice sample",
          tagUploaded: "Medical Records · Uploaded prescription",
          tagUploadedReport: "Medical Records · Uploaded report",
          subSample: "Sample layout showing how Mr.Doc organizes a prescription. Follow instructions from your own doctor.",
          subUploaded: "Organized view of your uploaded prescription. Always follow instructions from your own doctor.",
          subUploadedReport: "Organized plain-language explanation of everything in your uploaded medical report.",
          choicePrompt: "Would you like a quick summary, the full explanation, or to ask a question?",
          quickSummary: "Quick summary",
          fullWalkthrough: "Full walkthrough",
          listen: "Listen",
          stopVoice: "Stop voice",
          continueChat: "Continue to chat",
          practiceLabel: "Practice sample",
          choosePrompt: "Choose Summary or Full walkthrough",
          clickHear: "Click to hear:",
          tapToHear: "Tap to hear",
          needsReviewBadge: "Needs review",
          needsConfirmBadge: "Needs confirmation",
          clinicDoneBadge: "Already done at clinic · Do not repeat",
          careGivenBadge: "Noted in record · Ongoing / completed care",
          doubtTitle: "Have a doubt about this prescription?",
          doubtTitleReport: "Have a doubt about this report?",
          doubtSub: "Tap below to speak your question aloud to Mr.Doc.",
          doubtBtn: "Speak your doubt",
          viewFullRecord: "View full record",
          translatingBanner: "Translating your record…",
          overviewTitle: "What this document says",
          findingsTitle: "Key terms & findings explained",
          careGivenTitle: "Treatment & care already noted",
          medicinesTitle: (n) => `Medicines (${n})`,
          labsTitle: (n) => `Test results (${n})`,
          careTitle: "Care notes & follow-up",
          questionsTitle: "Questions for your doctor",
          verifyLine: "Verify every medicine name and dose against the paper prescription with your doctor or pharmacist.",
          reportVerifyLine: "Always confirm any diagnosis, test value, or care plan with your treating doctor.",
          sourceLabels: {
            "Hospital / Clinic": "Hospital / Clinic",
            "Doctor": "Doctor",
            "Patient": "Patient",
            "Weight": "Weight",
            "Clinical markers": "Clinical markers",
            "Date": "Date",
            "Diagnosis": "Diagnosis",
            "Follow-up": "Follow-up",
            "Visit date": "Visit date",
            "Diagnosis as written": "Diagnosis as written",
          },
        },
        hi: {
          tagSample: "मेडिकल रिकॉर्ड · सैंपल पर्चा",
          tagUploaded: "मेडिकल रिकॉर्ड · अपलोड किया गया पर्चा",
          tagUploadedReport: "मेडिकल रिकॉर्ड · अपलोड की गई रिपोर्ट",
          subSample: "यह सैंपल दिखाता है कि मिस्टर डॉक पर्चे को आसान भाषा में कैसे सजाता है। हमेशा अपने डॉक्टर की सलाह मानें।",
          subUploaded: "आपके अपलोड किए गए पर्चे का आसान विवरण। हमेशा अपने डॉक्टर की सलाह मानें।",
          subUploadedReport: "आपकी अपलोड की गई मेडिकल रिपोर्ट का पूरा और आसान विवरण।",
          choicePrompt: "क्या आप छोटा सारांश सुनना चाहेंगे, पूरी जानकारी, या कोई सवाल पूछना है?",
          quickSummary: "छोटा सारांश",
          fullWalkthrough: "पूरी जानकारी सुनें",
          listen: "सुनें",
          stopVoice: "आवाज़ रोकें",
          continueChat: "चैट पर जाएँ",
          practiceLabel: "सैंपल पर्चा",
          choosePrompt: "सारांश या पूरी जानकारी चुनें",
          clickHear: "सुनने के लिए क्लिक करें:",
          tapToHear: "सुनने के लिए टैप करें",
          needsReviewBadge: "जाँच ज़रूरी",
          needsConfirmBadge: "पुष्टि ज़रूरी",
          clinicDoneBadge: "क्लिनिक में हो चुका · घर पर न दोहराएँ",
          careGivenBadge: "रिपोर्ट में दर्ज · पहले से दिया या जारी इलाज",
          doubtTitle: "इस पर्चे के बारे में कोई सवाल है?",
          doubtTitleReport: "इस रिपोर्ट के बारे में कोई सवाल है?",
          doubtSub: "बोलकर पूछने के लिए नीचे माइक बटन दबाएँ।",
          doubtBtn: "बोलकर सवाल पूछें",
          viewFullRecord: "पूरा रिकॉर्ड देखें",
          translatingBanner: "आपके रिकॉर्ड का अनुवाद हो रहा है…",
          overviewTitle: "इस रिपोर्ट में क्या लिखा है",
          findingsTitle: "मुख्य बातें और सरल मतलब",
          careGivenTitle: "पहले से दिया गया या जारी इलाज",
          medicinesTitle: (n) => `दवाएँ (${n})`,
          labsTitle: (n) => `जाँच के नतीजे (${n})`,
          careTitle: "देखभाल और अगली जाँच",
          questionsTitle: "डॉक्टर से पूछने के सवाल",
          verifyLine: "असली पर्चे से हर दवा का नाम और मात्रा अपने डॉक्टर या फ़ार्मासिस्ट से ज़रूर जाँच लें।",
          reportVerifyLine: "किसी भी जाँच या इलाज की जानकारी अपने इलाज करने वाले डॉक्टर से ज़रूर पक्की करें।",
          sampleSummary: "यह सैंपल दाएँ पैर के तलवे पर लगे हल्के कट के बारे में है। क्लिनिक में घाव साफ करके पट्टी की गई और टिटनेस का इंजेक्शन पहले ही लग चुका है। पर्चे में तीन गोलियाँ, एक मलहम, पट्टी की देखभाल और दो दिन बाद फिर दिखाने की सलाह लिखी है।",
          sourceLabels: {
            "Hospital / Clinic": "अस्पताल / क्लिनिक",
            "Doctor": "डॉक्टर",
            "Patient": "मरीज़",
            "Weight": "वज़न",
            "Clinical markers": "जाँच के आंकड़े",
            "Date": "तारीख़",
            "Diagnosis": "बीमारी / जाँच",
            "Follow-up": "अगली जाँच",
            "Visit date": "विज़िट की तारीख़",
            "Diagnosis as written": "पर्चे में लिखा विवरण",
          },
          sampleTitle: (p) => `${p} के लिए सैंपल पर्चा`,
          sampleValues: {
            "14 October 2026, 6:45 PM": "14 अक्टूबर 2026, शाम 6:45 बजे",
            "Incised wound / laceration of the right foot sole": "दाएँ पैर के तलवे पर तेज़ कटाव / हल्का कट",
          },
          sampleBeats: {
            visit: {
              title: "यह सैंपल विज़िट क्यों हुई",
              items: [
                ["पूरी बात", "14 अक्टूबर 2026, शाम 6:45 बजे · शाम करीब 6:00 बजे नंगे पैर तेज़ ब्लेड पर पैर पड़ गया।"],
                ["जाँच में क्या मिला", "दाएँ पैर के तलवे पर लगभग 2.5 सेंटीमीटर हल्का कट; हल्का खून, अंदर कुछ फँसा नहीं था।"],
                ["निदान", "दाएँ पैर के तलवे पर तेज़ कट / चीरा।"],
              ],
            },
            clinic: {
              title: "क्लिनिक में पहले से किया गया इलाज",
              items: [
                ["घाव की सफाई", "घाव को अच्छी तरह साफ़ करके नई पट्टी कर दी गई।"],
                ["टिटनेस", "टिटनेस का टीका (TT 0.5 mL IM) क्लिनिक में ही लग चुका है — घर पर दोहराना नहीं है।"],
              ],
            },
            medicines: {
              title: "दवाएँ और रोज़ का समय",
              items: [
                ["Amoxiclav 625 mg", "दिन में दो बार (सुबह और रात, 1-0-1) खाने के बाद · 5 दिन।"],
                ["Zerodol-P", "दिन में दो बार (सुबह और रात, 1-0-1) खाने के बाद · 3 दिन (ताकत पर्चे में खाली)।"],
                ["Pantocid 40 mg", "दिन में एक बार (सुबह, 1-0-0) नाश्ते से पहले · 5 दिन।"],
                ["Mupirocin मलहम", "रोज़ घाव पर लगाएँ (कितने दिन लगाना है, पर्चे में खाली)।"],
              ],
            },
            care: {
              title: "घर पर देखभाल और 2 दिन बाद जाँच",
              items: [
                ["आराम और चाल", "पैर को थोड़ा ऊँचा रखें और उस पर वज़न न डालें।"],
                ["पट्टी", "पट्टी को सूखा रखें।"],
                ["अगली जाँच", "2 दिन बाद फिर दिखाने आएँ।"],
              ],
            },
            check: {
              title: "जाने से पहले क्या पूछें",
              items: [
                ["खाली जगह पक्की करें", "डॉक्टर या फ़ार्मासिस्ट से Zerodol-P की ताकत और मलहम कितने दिन लगाना है, यह पूछ लें।"],
                ["अगला कदम", "पूछें कि पट्टी कौन बदलेगा और 2 दिन बाद जाँच के लिए कब आना है।"],
              ],
            },
          },
        },
        te: {
          tagSample: "వైద్య రికార్డులు · నమూనా చీటీ",
          tagUploaded: "వైద్య రికార్డులు · అప్‌లోడ్ చేసిన చీటీ",
          tagUploadedReport: "వైద్య రికార్డులు · అప్‌లోడ్ చేసిన రిపోర్ట్",
          subSample: "Mr.Doc ప్రిస్క్రిప్షన్‌ను సులభంగా ఎలా చూపిస్తుందో తెలిపే నమూనా. ఎల్లప్పుడూ మీ డాక్టర్ సూచనలనే పాటించండి.",
          subUploaded: "మీరు అప్‌లోడ్ చేసిన ప్రిస్క్రిప్షన్ వివరణ. ఎల్లప్పుడూ మీ డాక్టర్ సూచనలనే పాటించండి.",
          subUploadedReport: "మీరు అప్‌లోడ్ చేసిన వైద్య నివేదికలోని పూర్తి వివరాల సులభమైన వివరణ.",
          choicePrompt: "చిన్న సారాంశం వింటారా, పూర్తి వివరాలు వింటారా, లేదా సందేహం అడుగుతారా?",
          quickSummary: "సంక్షిప్త సారాంశం",
          fullWalkthrough: "పూర్తి వివరణ",
          listen: "వినండి",
          stopVoice: "వాయిస్ ఆపు",
          continueChat: "చాట్‌కు కొనసాగండి",
          practiceLabel: "నమూనా చీటీ",
          choosePrompt: "సారాంశం లేదా పూర్తి వివరణ ఎంచుకోండి",
          clickHear: "వినడానికి క్లిక్ చేయండి:",
          tapToHear: "వినడానికి నొక్కండి",
          needsReviewBadge: "సరిచూడాలి",
          needsConfirmBadge: "నిర్ధారణ అవసరం",
          clinicDoneBadge: "క్లినిక్‌లో ఇచ్చారు · ఇంట్లో మళ్ళీ వేయకండి",
          careGivenBadge: "రికార్డులో ఉన్నది · ఇప్పటికే చేసిన లేదా కొనసాగుతున్న చికిత్స",
          doubtTitle: "ఈ మందుల చీటీపై ఏదైనా సందేహం ఉందా?",
          doubtTitleReport: "ఈ రిపోర్ట్‌పై ఏదైనా సందేహం ఉందా?",
          doubtSub: "మీ ప్రశ్నను మాట్లాడి అడగడానికి క్రింది మైక్ నొక్కండి.",
          doubtBtn: "మాట్లాడి సందేహం అడగండి",
          viewFullRecord: "పూర్తి రికార్డు చూడండి",
          translatingBanner: "మీ రిపోర్ట్ అనువాదం అవుతోంది…",
          overviewTitle: "ఈ రిపోర్టులో ఏముంది",
          findingsTitle: "ముఖ్య అంశాలు & సులభమైన అర్థం",
          careGivenTitle: "ఇప్పటికే చేసిన చికిత్స / సంరక్షణ",
          medicinesTitle: (n) => `మందులు (${n})`,
          labsTitle: (n) => `పరీక్ష ఫలితాలు (${n})`,
          careTitle: "జాగ్రత్తలు & తదుపరి సందర్శన",
          questionsTitle: "డాక్టర్‌ను అడగవలసిన ప్రశ్నలు",
          verifyLine: "అసలు చీటీలోని ప్రతి మందు పేరు మరియు మోతాదును మీ డాక్టర్ లేదా ఫార్మసిస్ట్‌తో సరిచూసుకోండి.",
          reportVerifyLine: "ఏదైనా నిర్ధారణ లేదా చికిత్స వివరాలను మీ చికిత్స చేస్తున్న డాక్టర్‌తో తప్పకుండా ధృవీకరించుకోండి.",
          sampleSummary: "ఈ నమూనా కుడి అరికాలిపై ఏర్పడిన చిన్న కోత గాయం గురించి వివరిస్తుంది. క్లినిక్‌లో గాయాన్ని శుభ్రం చేసి కట్టు కట్టారు, అలాగే టిటనస్ ఇంజెక్షన్ కూడా ఇచ్చారు. చీటీలో మూడు మాత్రలు, ఒక ఆయింట్‌మెంట్, కట్టు జాగ్రత్తలు మరియు రెండు రోజుల తర్వాత మళ్లీ చూపించాలని సూచించారు.",
          sourceLabels: {
            "Hospital / Clinic": "ఆసుపత్రి / క్లినిక్",
            "Doctor": "డాక్టర్",
            "Patient": "రోగి",
            "Weight": "బరువు",
            "Clinical markers": "క్లినికల్ వివరాలు",
            "Date": "తేదీ",
            "Diagnosis": "వ్యాధి నిర్ధారణ",
            "Follow-up": "తదుపరి సందర్శన",
            "Visit date": "సందర్శన తేదీ",
            "Diagnosis as written": "చీటీలో రాసిన నిర్ధారణ",
          },
          sampleTitle: (p) => `${p} కోసం నమూనా మందుల చీటీ`,
          sampleValues: {
            "14 October 2026, 6:45 PM": "14 అక్టోబర్ 2026, సాయంత్రం 6:45",
            "Incised wound / laceration of the right foot sole": "కుడి అరికాలిపై కోత గాయం",
          },
          sampleBeats: {
            visit: {
              title: "ఈ సందర్శన ఎందుకు జరిగింది",
              items: [
                ["వివరం", "14 అక్టోబర్ 2026, సాయంత్రం 6:45 · సాయంత్రం 6:00 గంటలకు చెప్పులు లేకుండా పదునైన బ్లేడుపై అడుగు పడింది."],
                ["పరిశీలన", "కుడి అరికాలిపై సుమారు 2.5 సెం.మీ లోతు లేని కోత; స్వల్ప రక్తస్రావం, లోపల ఏమీ ఇరుక్కోలేదు."],
                ["నిర్ధారణ", "కుడి అరికాలిపై కోత గాయం."],
              ],
            },
            clinic: {
              title: "క్లినిక్‌లో ఇప్పటికే చేసిన చికిత్స",
              items: [
                ["గాయం శుభ్రత", "గాయాన్ని శుభ్రం చేసి కొత్త కట్టు కట్టారు."],
                ["టిటనస్", "టిటనస్ ఇంజెక్షన్ (TT 0.5 mL IM) క్లినిక్‌లోనే వేశారు — ఇంట్లో మళ్ళీ వేసుకోనవసరం లేదు."],
              ],
            },
            medicines: {
              title: "మందులు & రోజువారీ సమయం",
              items: [
                ["Amoxiclav 625 mg", "రోజుకు రెండుసార్లు (ఉదయం మరియు రాత్రి, 1-0-1) భోజనం తర్వాత · 5 రోజులు."],
                ["Zerodol-P", "రోజుకు రెండుసార్లు (ఉదయం మరియు రాత్రి, 1-0-1) భోజనం తర్వాత · 3 రోజులు (బలం ఖాళీగా ఉంది)."],
                ["Pantocid 40 mg", "రోజుకు ఒకసారి (ఉదయం, 1-0-0) టిఫిన్ ముందు · 5 రోజులు."],
                ["Mupirocin ఆయింట్‌మెంట్", "రోజువారీ గాయంపై రాయండి (రోజుల సంఖ్య ఖాళీగా ఉంది)."],
              ],
            },
            care: {
              title: "ఇంట్లో జాగ్రత్తలు & 2 రోజుల రివ్యూ",
              items: [
                ["కదలిక", "కాలిని కాస్త ఎత్తులో ఉంచి, బరువు పెట్టకండి."],
                ["కట్టు", "కట్టు తడవకుండా పొడిగా ఉంచండి."],
                ["తదుపరి సందర్శన", "2 రోజుల తర్వాత మళ్ళీ చూపించండి."],
              ],
            },
            check: {
              title: "వెళ్ళే ముందు అడగవలసినవి",
              items: [
                ["ఖాళీ వివరాలు", "Zerodol-P బలం మరియు ఆయింట్‌మెంట్ ఎన్ని రోజులు వాడాలో డాక్టర్ లేదా ఫార్మసిస్ట్‌ను అడిగి తెలుసుకోండి."],
                ["తదుపరి దశ", "కట్టు ఎవరు మారుస్తారు మరియు 2 రోజుల చెక్ ఎప్పుడు ఉంటుందో అడగండి."],
              ],
            },
          },
        },
        ta: {
          tagSample: "மருத்துவ பதிவுகள் · மாதிரி சீட்டு",
          tagUploaded: "மருத்துவ பதிவுகள் · பதிவேற்றிய சீட்டு",
          tagUploadedReport: "மருத்துவ பதிவுகள் · பதிவேற்றிய அறிக்கை",
          subSample: "Mr.Doc மருந்துச் சீட்டை எவ்வாறு எளிமையாக ஒழுங்குபடுத்துகிறது என்பதற்கான மாதிரி. எப்போதும் உங்கள் மருத்துவரின் அறிவுரையைப் பின்பற்றவும்.",
          subUploaded: "நீங்கள் பதிவேற்றிய மருந்துச் சீட்டின் எளிய விளக்கம். எப்போதும் உங்கள் மருத்துவரின் அறிவுரையைப் பின்பற்றவும்.",
          subUploadedReport: "நீங்கள் பதிவேற்றிய மருத்துவ அறிக்கையின் தெளிவான எளிய விளக்கம்.",
          choicePrompt: "சுருக்கத்தைக் கேட்க விரும்புகிறீர்களா, முழு விளக்கமா, அல்லது கேள்வி கேட்க வேண்டுமா?",
          quickSummary: "சுருக்கம்",
          fullWalkthrough: "முழு விளக்கம்",
          listen: "கேள்",
          stopVoice: "நிறுத்து",
          continueChat: "உரையாடலுக்குத் தொடரவும்",
          practiceLabel: "மாதிரி சீட்டு",
          choosePrompt: "சுருக்கம் அல்லது முழு விளக்கத்தைத் தேர்ந்தெடுக்கவும்",
          clickHear: "கேட்க கிளிக் செய்யவும்:",
          tapToHear: "கேட்க தட்டவும்",
          needsReviewBadge: "சரிபார்க்கவும்",
          needsConfirmBadge: "உறுதிப்படுத்தல் தேவை",
          clinicDoneBadge: "கிளினிக்கில் வழங்கப்பட்டது · வீட்டில் மீண்டும் போடாதீர்கள்",
          careGivenBadge: "பதிவில் உள்ளது · ஏற்கனவே அளிக்கப்பட்ட சிகிச்சை",
          doubtTitle: "இந்த மருந்துச் சீட்டைப் பற்றி சந்தேகம் உள்ளதா?",
          doubtTitleReport: "இந்த அறிக்கையைப் பற்றி சந்தேகம் உள்ளதா?",
          doubtSub: "பேசிக் கேட்க கீழே உள்ள மைக் பொத்தானை அழுத்தவும்.",
          doubtBtn: "பேசிக் கேளுங்கள்",
          viewFullRecord: "முழு பதிவைப் பார்க்கவும்",
          translatingBanner: "உங்கள் பதிவு மொழிபெயர்க்கப்படுகிறது…",
          overviewTitle: "இந்த அறிக்கையில் உள்ளவை",
          findingsTitle: "முக்கிய விவரங்கள் & எளிய விளக்கம்",
          careGivenTitle: "ஏற்கனவே அளிக்கப்பட்ட சிகிச்சை",
          medicinesTitle: (n) => `மருந்துகள் (${n})`,
          labsTitle: (n) => `பரிசோதனை முடிவுகள் (${n})`,
          careTitle: "பராமரிப்பு & மறுபரிசோதனை",
          questionsTitle: "மருத்துவரிடம் கேட்க வேண்டிய கேள்விகள்",
          verifyLine: "ஒவ்வொரு மருந்தின் பெயர் மற்றும் அளவையும் அசல் சீட்டுடன் உங்கள் மருத்துவர் அல்லது மருந்தாளரிடம் சரிபார்க்கவும்.",
          reportVerifyLine: "அனைத்து மருத்துவ முடிவுகளையும் உங்கள் மருத்துவரிடம் உறுதிப்படுத்திக் கொள்ளவும்.",
          sampleSummary: "இந்த மாதிரி வலது உள்ளங்காலில் ஏற்பட்ட ஆழமற்ற வெட்டுக் காயத்தைப் பற்றியது. கிளினிக்கில் காயம் சுத்தம் செய்யப்பட்டு கட்டு போடப்பட்டது, டெட்டனஸ் ஊசியும் போடப்பட்டுவிட்டது. சீட்டில் மூன்று மாத்திரைகள், ஒரு களிம்பு, கட்டு பராமரிப்பு மற்றும் இரண்டு நாட்களுக்குப் பிறகு மறுபரிசோதனை ஆகியவை உள்ளன.",
          sourceLabels: {
            "Hospital / Clinic": "மருத்துவமனை / கிளினிக்",
            "Doctor": "மருத்துவர்",
            "Patient": "நோயாளி",
            "Weight": "எடை",
            "Clinical markers": "மருத்துவ அளவுகள்",
            "Date": "தேதி",
            "Diagnosis": "நோய் கண்டறிதல்",
            "Follow-up": "மறுபரிசோதனை",
            "Visit date": "வருகை தேதி",
            "Diagnosis as written": "சீட்டில் எழுதியுள்ள தகவல்",
          },
          sampleTitle: (p) => `${p} என்பவருக்கான மாதிரி மருந்துச் சீட்டு`,
          sampleValues: {
            "14 October 2026, 6:45 PM": "14 அக்டோபர் 2026, மாலை 6:45",
            "Incised wound / laceration of the right foot sole": "வலது உள்ளங்காலில் வெட்டுக் காயம்",
          },
          sampleBeats: {
            visit: {
              title: "இந்த வருகை ஏன் நடந்தது",
              items: [
                ["வரலாறு", "14 அக்டோபர் 2026, மாலை 6:45 · மாலை 6:00 மணிக்கு செருப்பில்லாமல் கூர்மையான பிளேடில் மிதித்ததால் காயம்."],
                ["கண்டறிதல்", "வலது உள்ளங்காலில் சுமார் 2.5 செ.மீ ஆழமற்ற வெட்டு; லேசான இரத்தப்போக்கு, உள்ளே எதுவும் சிக்கவில்லை."],
                ["நோய் கண்டறிதல்", "வலது உள்ளங்காலில் வெட்டுக் காயம்."],
              ],
            },
            clinic: {
              title: "கிளினிக்கில் ஏற்கனவே செய்யப்பட்ட சிகிச்சை",
              items: [
                ["காயப் பராமரிப்பு", "காயம் சுத்தம் செய்யப்பட்டு புதிய கட்டு போடப்பட்டது."],
                ["டெட்டனஸ்", "டெட்டனஸ் ஊசி (TT 0.5 mL IM) கிளினிக்கிலேயே போடப்பட்டுவிட்டது — வீட்டில் மீண்டும் போடத் தேவையில்லை."],
              ],
            },
            medicines: {
              title: "மருந்துகள் & தினசரி நேரம்",
              items: [
                ["Amoxiclav 625 mg", "தினமும் இருமுறை (காலை மற்றும் இரவு, 1-0-1) உணவுக்குப் பின் · 5 நாட்கள்."],
                ["Zerodol-P", "தினமும் இருமுறை (காலை மற்றும் இரவு, 1-0-1) உணவுக்குப் பின் · 3 நாட்கள் (அளவு குறிப்பிடப்படவில்லை)."],
                ["Pantocid 40 mg", "தினமும் ஒருமுறை (காலை, 1-0-0) காலை உணவுக்கு முன் · 5 நாட்கள்."],
                ["Mupirocin களிம்பு", "தினமும் காயத்தின் மீது தடவவும் (நாட்கள் குறிப்பிடப்படவில்லை)."],
              ],
            },
            care: {
              title: "வீட்டு பராமரிப்பு & 2 நாள் மறுபரிசோதனை",
              items: [
                ["இயக்கம்", "காலை சற்று உயர்த்தி வைத்து, அதன் மீது எடை வைக்காதீர்கள்."],
                ["கட்டு", "கட்டை ஈரமாகாமல் உலர வைக்கவும்."],
                ["மறுபரிசோதனை", "2 நாட்களுக்குப் பிறகு மீண்டும் வரவும்."],
              ],
            },
            check: {
              title: "செல்லும் முன் கேட்க வேண்டியவை",
              items: [
                ["விடுபட்ட தகவல்கள்", "Zerodol-P அளவு மற்றும் களிம்பு எத்தனை நாட்கள் போட வேண்டும் என்பதை மருத்துவர் அல்லது மருந்தாளரிடம் கேட்டு உறுதிப்படுத்தவும்."],
                ["அடுத்த படி", "கட்டை யார் மாற்றுவார்கள், 2 நாள் பரிசோதனை எப்போது என்பதைக் கேளுங்கள்."],
              ],
            },
          },
        },
      };
      function pUiLang() {
        return PRESCRIPTION_UI_I18N[S.lang] || PRESCRIPTION_UI_I18N.en;
      }
      function localizePrescriptionViewData(viewData) {
        const ui = pUiLang();
        if (!viewData || S.lang === "en") return viewData;
        const localized = {
          ...viewData,
          title: viewData.isSample !== false && ui.sampleTitle && viewData.patient
            ? ui.sampleTitle(viewData.patient)
            : viewData.title,
          sourceDetails: (viewData.sourceDetails || []).map(([label, value]) => [
            ui.sourceLabels?.[label] || label,
            (viewData.isSample !== false && ui.sampleValues?.[value]) || value,
          ]),
          beats: (viewData.beats || []).map((beat) => {
            if (viewData.isSample !== false && ui.sampleBeats?.[beat.id]) {
              const bCopy = ui.sampleBeats[beat.id];
              return {
                ...beat,
                title: bCopy.title || beat.title,
                items: Array.isArray(bCopy.items)
                  ? bCopy.items.map(([label, text]) => ({ label, text }))
                  : beat.items,
              };
            }
            return beat;
          }),
        };
        return localized;
      }

      function setPrescriptionSpeakerUi(active, statusText = "") {
        const ui = pUiLang();
        const btn = $("#listen-prescription-demo");
        if (btn) {
          btn.textContent = active ? ui.stopVoice : ui.listen;
          btn.classList.toggle("is-stop", active);
          btn.setAttribute("aria-pressed", String(active));
        }
        window.MrDocAssistant?.setVoiceState?.({
          speaking: active,
          label: statusText || ui.practiceLabel,
          onStop: stopPrescriptionNarration,
        });
      }

      function stopPrescriptionNarration() {
        const wasRunning = Boolean(prescriptionNarration);
        prescriptionNarration = null;
        clearPrescriptionHighlight();
        setPrescriptionSpeakerUi(false);
        window.MrDocAssistant?.flowHome?.();
        if (wasRunning) stopSpeech();
      }

      async function narratePrescriptionDemo(startIndex = 0) {
        if (!prescriptionDemo) return;
        stopSpeech();
        const run = {};
        prescriptionNarration = run;
        const beats = Array.isArray(prescriptionDemo.beats) && prescriptionDemo.beats.length
          ? prescriptionDemo.beats
          : prescriptionDemo.sections.map(([heading, body], idx) => ({
              id: `sec-${idx}`,
              title: heading,
              lines: [body],
              speech: `${heading}. ${body}`,
            }));
        let completedAll = false;
        try {
          for (let idx = Math.max(0, startIndex); idx < beats.length; idx++) {
            if (prescriptionNarration !== run || activePage !== "prescription-demo") return;
            const beat = beats[idx];
            setPrescriptionSpeakerUi(true, beat.title);
            const tracker = highlightPrescriptionBeat(idx, beat.speech);
            await speakText(beat.speech, "", true, {
              onStart: () => { if (prescriptionNarration === run) tracker.startFallback(); },
              onProgress: (ratio) => { if (prescriptionNarration === run) tracker.onLiveProgress?.(ratio); },
            });
          }
          completedAll = prescriptionNarration === run && activePage === "prescription-demo";
        } finally {
          if (prescriptionNarration === run) stopPrescriptionNarration();
        }
        if (completedAll && activePage === "prescription-demo") {
          guideEngine?.startGuide("askReportDoubt");
        }
      }

      function clinicalToTeluguSpeech(raw) {
        let out = String(raw || "").trim();
        if (!out) return "";
        const replacements = [
          [/\bVisit again after\s+(\d+)\s*days?\s*(?:for review)?\.?/gi, "$1 రోజుల తర్వాత తిరిగి డాక్టర్‌ను కలవండి."],
          [/\bReview after\s+(\d+)\s*days?\.?/gi, "$1 రోజుల తర్వాత తిరిగి చూపించుకోండి."],
          [/\bReview after\s+(\d+)\s*weeks?\.?/gi, "$1 వారాల తర్వాత తిరిగి చూపించుకోండి."],
          [/\bFollow[-\s]?up:?\s*/gi, "తదుపరి సందర్శన: "],
          [/\bMorning and Night\b/gi, "ఉదయం మరియు రాత్రి"],
          [/\bAfternoon and Night\b/gi, "మధ్యాహ్నం మరియు రాత్రి"],
          [/\bMorning,\s*Afternoon\s*(?:and|,)\s*Night\b/gi, "ఉదయం, మధ్యాహ్నం, రాత్రి"],
          [/\b1-0-1\b/g, "ఉదయం మరియు రాత్రి ఒక్కొక్కటి"],
          [/\b1-0-0\b/g, "ఉదయం ఒక్కటి"],
          [/\b0-1-0\b/g, "మధ్యాహ్నం ఒక్కటి"],
          [/\b0-0-1\b/g, "రాత్రి ఒక్కటి"],
          [/\b1-1-1\b/g, "ఉదయం, మధ్యాహ్నం, రాత్రి ఒక్కొక్కటి"],
          [/\bOD\b/g, "రోజుకు ఒకసారి"],
          [/\bBD\b/g, "రోజుకు రెండుసార్లు"],
          [/\bTDS\b/g, "రోజుకు మూడుసార్లు"],
          [/\bSOS\b/gi, "అవసరమైనప్పుడు మాత్రమే"],
          [/\bEmpty stomach\b/gi, "పరగడుపున"],
          [/\(\s*(\d+)\s*min(?:utes?)?\s*before breakfast\s*\)/gi, "(టిఫిన్ తినడానికి $1 నిమిషాల ముందు)"],
          [/\bbefore breakfast\b/gi, "టిఫిన్ తినడానికి ముందు"],
          [/\bBefore food\b/gi, "భోజనానికి ముందు"],
          [/\bAfter food\b/gi, "భోజనం తర్వాత"],
          [/\bafter meals\b/gi, "భోజనం తర్వాత"],
          [/\bEvery\s+(\d+)\s*hours?\b/gi, "ప్రతి $1 గంటలకు ఒకసారి"],
          [/\(\s*max\s+(\d+)\s*per day\s*\)/gi, "(రోజుకు గరిష్టంగా $1 సార్లు మాత్రమే)"],
          [/\bonly if fever or pain\b/gi, "జ్వరం లేదా నొప్పి ఉన్నప్పుడు మాత్రమే"],
          [/\bDo not skip\b/gi, "మందు ఆపకుండా క్రమం తప్పకుండా వేసుకోండి"],
          [/take it only after meals/gi, "భోజనం తర్వాత మాత్రమే వేసుకోండి"],
          [/\bDo not take\s+([^.]+?)\s+with alcohol\b/gi, "$1 ను మద్యంతో కలిపి తీసుకోకండి"],
          [/\bwith alcohol\b/gi, "మద్యంతో కలిపి"],
          [/\bMorning\b/gi, "ఉదయం"],
          [/\bAfternoon\b/gi, "మధ్యాహ్నం"],
          [/\bEvening\b/gi, "సాయంత్రం"],
          [/\bNight\b/gi, "రాత్రి"],
          [/(\d+)\s*tablets?\b/gi, "$1 మాత్రలు"],
          [/\b1 tablet\b/gi, "ఒక మాత్ర"],
          [/(\d+)\s*tsp\b/gi, "$1 చెంచాలు"],
          [/(\d+)\s*days?\b/gi, "$1 రోజుల పాటు"],
          [/(\d+)\s*weeks?\b/gi, "$1 వారాల పాటు"],
          [/\bmg\b/gi, "ఎంజీ"],
          [/\bml\b/gi, "ఎంఎల్"],
          [/As written on prescription/gi, "చీటీలో రాసిన ప్రకారం వేసుకోండి"],
          [/[·•]/g, ","],
        ];
        for (const [re, target] of replacements) out = out.replace(re, target);
        return out.replace(/\s+/g, " ").trim();
      }

      function clinicalToHindiSpeech(raw) {
        let out = String(raw || "").trim();
        if (!out) return "";
        const replacements = [
          [/\bVisit again after\s+(\d+)\s*days?\s*(?:for review)?\.?/gi, "$1 दिन बाद फिर डॉक्टर को दिखाएँ।"],
          [/\bReview after\s+(\d+)\s*days?\.?/gi, "$1 दिन बाद दोबारा जाँच कराएँ।"],
          [/\bReview after\s+(\d+)\s*weeks?\.?/gi, "$1 हफ़्ते बाद दोबारा जाँच कराएँ।"],
          [/\bFollow[-\s]?up:?\s*/gi, "अगली जाँच: "],
          [/\bTwice daily\s*·\s*Morning\s*&\s*Night\b/gi, "दिन में दो बार, सुबह और रात"],
          [/\bOnce daily\s*·\s*Morning\b/gi, "दिन में एक बार, सुबह"],
          [/\bOnce daily\s*·\s*Night\b/gi, "दिन में एक बार, रात को"],
          [/\bOnce daily\s*·\s*Afternoon\b/gi, "दिन में एक बार, दोपहर को"],
          [/\bThree times daily\b/gi, "दिन में तीन बार"],
          [/\bTwice daily\b/gi, "दिन में दो बार"],
          [/\bOnce daily\b/gi, "दिन में एक बार"],
          [/\bFour times daily\b/gi, "दिन में चार बार"],
          [/\bMorning and Night\b/gi, "सुबह और रात"],
          [/\bAfternoon and Night\b/gi, "दोपहर और रात"],
          [/\bMorning,\s*Afternoon\s*(?:and|,)\s*Night\b/gi, "सुबह, दोपहर और रात"],
          [/\b1-0-1\b/g, "सुबह और रात एक-एक गोली"],
          [/\b1-0-0\b/g, "सुबह एक गोली"],
          [/\b0-1-0\b/g, "दोपहर को एक गोली"],
          [/\b0-0-1\b/g, "रात को एक गोली"],
          [/\b1-1-1\b/g, "सुबह, दोपहर और रात एक-एक गोली"],
          [/\bOD\b/g, "दिन में एक बार"],
          [/\bBID\b|\bBD\b/g, "दिन में दो बार"],
          [/\bTID\b|\bTDS\b/g, "दिन में तीन बार"],
          [/\bSOS\b/gi, "ज़रूरत पड़ने पर"],
          [/\bEmpty stomach\b/gi, "खाली पेट"],
          [/\(\s*(\d+)\s*min(?:utes?)?\s*before breakfast\s*\)/gi, "(नाश्ते से $1 मिनट पहले)"],
          [/\bbefore breakfast\b/gi, "नाश्ते से पहले"],
          [/\bBefore food\b/gi, "खाने से पहले"],
          [/\bAfter food\b/gi, "खाने के बाद"],
          [/\bafter meals\b/gi, "खाने के बाद"],
          [/\bEvery\s+(\d+)\s*hours?\b/gi, "हर $1 घंटे में"],
          [/\(\s*max\s+(\d+)\s*per day\s*\)/gi, "(दिन में अधिकतम $1 बार)"],
          [/\bonly if fever or pain\b/gi, "सिर्फ़ बुखार या दर्द होने पर"],
          [/\bDo not skip\b/gi, "दवा समय पर लेते रहें, बीच में न छोड़ें"],
          [/take it only after meals/gi, "इसे केवल खाने के बाद ही लें"],
          [/\bDo not take\s+([^.]+?)\s+with alcohol\b/gi, "$1 को शराब के साथ बिल्कुल न लें"],
          [/\bwith alcohol\b/gi, "शराब के साथ"],
          [/\bMorning\b/gi, "सुबह"],
          [/\bAfternoon\b/gi, "दोपहर"],
          [/\bEvening\b/gi, "शाम"],
          [/\bNight\b/gi, "रात"],
          [/(\d+)\s*tablets?\b/gi, "$1 गोलियाँ"],
          [/\b1 tablet\b/gi, "एक गोली"],
          [/(\d+)\s*tsp\b/gi, "$1 चम्मच"],
          [/(\d+)\s*days?\b/gi, "$1 दिन तक"],
          [/(\d+)\s*weeks?\b/gi, "$1 हफ़्ते तक"],
          [/\bmg\b/gi, "मिलीग्राम"],
          [/\bmL\b|\bml\b/gi, "मिलीलीटर"],
          [/As written on prescription/gi, "पर्चे में लिखे अनुसार लें"],
          [/[·•]/g, ","],
        ];
        for (const [re, target] of replacements) out = out.replace(re, target);
        return out.replace(/\s+/g, " ").trim();
      }

      function isRecordFullyTranslated(record, language) {
        if (!record || !language || language === "en") return true;
        const trEntry = currentRecordTranslation(record, language);
        if (!trEntry || typeof trEntry !== "object" || !String(trEntry.summary || "").trim()) return false;
        const medsCount = Math.min(record.medicines?.length || 0, 20);
        if (medsCount > 0 && (!Array.isArray(trEntry.medicineSchedules) || trEntry.medicineSchedules.length < medsCount)) {
          return false;
        }
        return true;
      }

      function buildRealPrescriptionData(record) {
        if (!record) return null;
        const lang = activeVoiceLang();
        const ui = PRESCRIPTION_UI_I18N[lang] || pUiLang();
        const t = currentRecordTranslation(record, lang) || {};
        const displayDiagnoses = Array.isArray(t.diagnoses) && t.diagnoses.length ? t.diagnoses : (record.diagnoses || []);
        const displayFollowUp = t.followUp || record.followUp || "";
        const meds = Array.isArray(record.medicines) ? record.medicines : [];
        const labs = Array.isArray(record.labTests) ? record.labTests : [];
        const isPrescriptionReport = Boolean(/prescription/i.test(record.recordType || "") || meds.length);
        const patientParts = [
          record.patientName || accountDisplayName() || "Patient",
          [record.patientAge, record.patientGender].filter(Boolean).join(" / "),
        ].filter(Boolean);
        const sourceDetails = [];
        if (record.facility) sourceDetails.push(["Hospital / Clinic", record.facility]);
        if (record.doctorName) sourceDetails.push(["Doctor", record.doctorName]);
        sourceDetails.push(["Patient", patientParts.join(" · ")]);
        if (record.patientWeight) sourceDetails.push(["Weight", record.patientWeight]);
        if (record.vitalsOrMetrics) sourceDetails.push(["Clinical markers", record.vitalsOrMetrics]);
        if (record.date) sourceDetails.push(["Date", record.date]);
        if (displayDiagnoses.length) sourceDetails.push(["Diagnosis", displayDiagnoses.join(", ")]);
        if (displayFollowUp) sourceDetails.push(["Follow-up", displayFollowUp]);

        const medSchedules = Array.isArray(t.medicineSchedules) ? t.medicineSchedules : [];
        const medItems = meds.map((m, idx) => {
          const head = [m.name || "Medicine", m.strength, m.dosage !== m.strength ? m.dosage : ""].filter(Boolean).join(" · ");
          const translatedSched = cleanMedicineSchedule(medSchedules[idx], m);
          const rawSched = [
            m.frequency || "",
            m.timing || "",
            m.duration || "",
            m.instructions || "",
          ].filter(Boolean).join(" · ");
          const sched = lang !== "en" && translatedSched ? translatedSched : (m.spokenSchedule || rawSched);
          const teSched = translatedSched && /[\u0C00-\u0C7F]/.test(translatedSched)
            ? translatedSched
            : clinicalToTeluguSpeech(rawSched);
          const teHead = clinicalToTeluguSpeech(head);
          const hiSched = translatedSched && /[\u0900-\u097F]/.test(translatedSched)
            ? translatedSched
            : clinicalToHindiSpeech(rawSched);
          const hiHead = clinicalToHindiSpeech(head);
          return { label: head, text: sched, needsReview: Boolean(m.needsReview), teSpeech: `${teHead} — ${teSched}.`, hiSpeech: `${hiHead} — ${hiSched}.`, taSpeech: `${head} — ${sched}.` };
        });

        const summaryText = t.summary || record.summary || "Your report has been organized clearly.";
        const abnormalText = (t.abnormalExplanation || record.abnormalExplanation || "").trim();
        const teFollowUp = record.followUpSpeech && /[\u0C00-\u0C7F]/.test(record.followUpSpeech)
          ? record.followUpSpeech
          : (displayFollowUp ? (/[\u0C00-\u0C7F]/.test(displayFollowUp) ? displayFollowUp : clinicalToTeluguSpeech(`Follow-up: ${displayFollowUp}`)) : "");
        const hiFollowUp = record.followUpSpeech && /[\u0900-\u097F]/.test(record.followUpSpeech)
          ? record.followUpSpeech
          : (displayFollowUp ? (/[\u0900-\u097F]/.test(displayFollowUp) ? displayFollowUp : clinicalToHindiSpeech(`Follow-up: ${displayFollowUp}`)) : "");
        const beats = [];
        const overviewLines = [summaryText];
        if (abnormalText && abnormalText !== summaryText) overviewLines.push(abnormalText);
        if (record.vitalsOrMetrics) overviewLines.push(`${ui.sourceLabels?.["Clinical markers"] || "Clinical markers"}: ${record.vitalsOrMetrics}`);
        if (displayFollowUp) overviewLines.push(`${ui.sourceLabels?.["Follow-up"] || "Follow-up"}: ${displayFollowUp}`);
        const overviewSpeech = lang === "te"
          ? [summaryText, abnormalText !== summaryText ? abnormalText : "", teFollowUp].filter(Boolean).join(" ")
          : lang === "hi"
            ? [summaryText, abnormalText !== summaryText ? abnormalText : "", hiFollowUp].filter(Boolean).join(" ")
            : [summaryText, abnormalText !== summaryText ? abnormalText : "", displayFollowUp].filter(Boolean).join(" ");
        beats.push({
          id: "overview",
          title: ui.overviewTitle || "What this document says",
          lines: overviewLines,
          speech: overviewSpeech,
        });

        const findings = typeof buildDisplayKeyFindings === "function"
          ? buildDisplayKeyFindings(record, t, lang)
          : [];
        if (findings.length) {
          const findingItems = findings.map((f) => ({
            label: f.term || "Finding",
            text: f.meaning || f.term || "",
          }));
          beats.push({
            id: "findings",
            title: ui.findingsTitle || "Key terms & findings explained",
            lines: findingItems.map((it) => (it.text && it.text !== it.label ? `${it.label}: ${it.text}` : it.label)),
            items: findingItems,
            speech: findingItems.map((it) => (it.text && it.text !== it.label ? `${it.label}. ${it.text}` : it.label)).join(" "),
          });
        }

        const careGivenList = (Array.isArray(t.careGiven) && t.careGiven.length ? t.careGiven : (record.careGiven || [])).filter(Boolean);
        if (careGivenList.length) {
          beats.push({
            id: "clinic",
            title: ui.careGivenTitle || "Treatment & care already noted",
            lines: careGivenList,
            speech: careGivenList.join(" "),
          });
        }

        if (medItems.length) {
          const medSpeech = lang === "te"
            ? `ఈ మందుల చీటీలో మొత్తం ${medItems.length} మందులు ఉన్నాయి. ` + medItems.map((it) => it.teSpeech).join(" ")
            : lang === "hi"
              ? `इस पर्चे में कुल ${medItems.length} दवाएँ लिखी हैं। ` + medItems.map((it) => it.hiSpeech).join(" ")
              : lang === "ta"
                ? `இந்த மருந்துச் சீட்டில் மொத்தம் ${medItems.length} மருந்துகள் உள்ளன. ` + medItems.map((it) => it.taSpeech).join(" ")
                : `Here are the ${medItems.length} medicines listed: ` + medItems.map((it) => `${it.label}, ${it.text}`).join(". ");
          beats.push({
            id: "medicines",
            title: typeof ui.medicinesTitle === "function" ? ui.medicinesTitle(medItems.length) : `Medicines (${medItems.length})`,
            lines: medItems.map((it) => `${it.label} · ${it.text}`),
            items: medItems,
            speech: medSpeech,
          });
        }

        if (labs.length) {
          const labItems = labs.map((ts) => {
            const valPart = [ts.value, ts.unit].filter(Boolean).join(" ");
            const rangePart = ts.referenceRange ? ` (Ref: ${ts.referenceRange})` : "";
            const statusPart = ts.needsReview
              ? (ui.needsConfirmBadge || "Needs confirmation")
              : (ts.status && ts.status !== "UNKNOWN" ? ts.status : "");
            const interpPart = ts.interpretation ? ` — ${ts.interpretation}` : "";
            return {
              label: ts.test || "Test",
              text: [valPart + rangePart, statusPart].filter(Boolean).join(" · ") + interpPart,
              needsReview: Boolean(ts.needsReview),
            };
          });
          beats.push({
            id: "labs",
            title: typeof ui.labsTitle === "function" ? ui.labsTitle(labItems.length) : `Test results (${labItems.length})`,
            lines: labItems.map((it) => `${it.label}: ${it.text}`),
            items: labItems,
            speech: labItems.map((it) => `${it.label}, ${it.text}`).join(". "),
          });
        }

        const rawTips = Array.isArray(t.selfCareTips) && t.selfCareTips.length ? t.selfCareTips : (record.selfCareTips || []);
        const tips = typeof isAcuteInpatientReport === "function" && isAcuteInpatientReport(record)
          ? rawTips.filter((tip) => !/dietary needs during and after your hospital stay|nutrition/i.test(tip))
          : rawTips;
        const closingLine = isPrescriptionReport
          ? (ui.verifyLine || "Verify every medicine name and dose against the paper prescription with your doctor or pharmacist.")
          : (ui.reportVerifyLine || "Always confirm any diagnosis, test value, or care plan with your treating doctor.");
        const careLines = [
          ...(displayFollowUp ? [`${ui.sourceLabels?.["Follow-up"] || "Follow-up"}: ${displayFollowUp}`] : []),
          ...tips,
          closingLine,
        ];
        const careSpeech = lang === "te"
          ? [
              teFollowUp,
              ...tips.map((tip) => (/[\u0C00-\u0C7F]/.test(tip) ? tip : clinicalToTeluguSpeech(tip))),
              closingLine,
            ].filter(Boolean).join(" ")
          : lang === "hi"
            ? [
                hiFollowUp,
                ...tips.map((tip) => (/[\u0900-\u097F]/.test(tip) ? tip : clinicalToHindiSpeech(tip))),
                closingLine,
              ].filter(Boolean).join(" ")
            : careLines.join(" ");
        beats.push({
          id: "care",
          title: ui.careTitle || "Care notes & follow-up",
          lines: careLines,
          speech: careSpeech,
        });

        const questions = Array.isArray(t.doctorQuestions) && t.doctorQuestions.length ? t.doctorQuestions : (record.doctorQuestions || []);
        if (questions.length) {
          beats.push({
            id: "questions",
            title: ui.questionsTitle || "Questions for your doctor",
            lines: questions,
            speech: (lang === "te" ? "డాక్టర్‌ను అడగవలసిన ముఖ్యమైన ప్రశ్నలు: " : lang === "hi" ? "डॉक्टर से पूछने के ज़रूरी सवाल: " : lang === "ta" ? "மருத்துவரிடம் கேட்க வேண்டிய முக்கிய கேள்விகள்: " : "") + questions.join(" "),
          });
        }

        return {
          recordId: record.id,
          isSample: false,
          isPrescriptionReport,
          title: t.title || record.title || record.recordType || "Uploaded Report",
          summary: summaryText,
          sourceDetails,
          sections: beats.map((b) => [b.title, b.lines.join(" ")]),
          beats,
        };
      }

      function populatePrescriptionCardDom(viewData) {
        if (!viewData) return;
        const sourceRecord = viewData.isSample === false && viewData.recordId
          ? S.records.find((r) => r.id === viewData.recordId)
          : null;
        const freshData = sourceRecord ? buildRealPrescriptionData(sourceRecord) : viewData;
        prescriptionDemo = freshData;
        const ui = pUiLang();
        const displayData = localizePrescriptionViewData(freshData);
        const isGenericReport = freshData.isSample === false && freshData.isPrescriptionReport === false;
        const tagEl = $(".prescription-demo-tag");
        const subEl = $(".prescription-demo-record .demo-subtitle");
        const choiceLabelEl = $("#prescription-demo-choice > span");
        const summaryBtn = $("#demo-choice-summary");
        const fullBtn = $("#demo-choice-full");
        const finishBtn = $("#finish-prescription-demo");
        const doubtTitleEl = $("#prescription-demo-doubt-title");
        const doubtSubEl = $("#prescription-demo-doubt-sub");
        const doubtBtnLabelEl = $("#ask-prescription-doubt-label");
        if (tagEl) tagEl.textContent = freshData.isSample === false ? (isGenericReport ? (ui.tagUploadedReport || ui.tagUploaded) : ui.tagUploaded) : ui.tagSample;
        if (subEl) subEl.textContent = freshData.isSample === false ? (isGenericReport ? (ui.subUploadedReport || ui.subUploaded) : ui.subUploaded) : ui.subSample;
        if (choiceLabelEl) choiceLabelEl.textContent = ui.choicePrompt;
        if (summaryBtn) summaryBtn.textContent = ui.quickSummary;
        if (fullBtn) fullBtn.textContent = ui.fullWalkthrough;
        if (finishBtn) finishBtn.textContent = ui.continueChat;
        if (doubtTitleEl) doubtTitleEl.textContent = isGenericReport ? (ui.doubtTitleReport || ui.doubtTitle) : (ui.doubtTitle || "Have a doubt about this prescription?");
        if (doubtSubEl) doubtSubEl.textContent = ui.doubtSub || "Tap below to speak your question aloud to Mr.Doc.";
        if (doubtBtnLabelEl) doubtBtnLabelEl.textContent = ui.doubtBtn || "Speak your doubt";
        renderPrescriptionTranslationStatus();
        const title = $("#prescription-demo-title");
        title.textContent = displayData.title;
        $("#prescription-demo-source").replaceChildren(...(displayData.sourceDetails || []).map(([label, value]) => {
          const group = document.createElement("div");
          const term = document.createElement("dt");
          const detail = document.createElement("dd");
          term.textContent = label;
          detail.textContent = value;
          group.append(term, detail);
          return group;
        }));
        const beats = Array.isArray(displayData.beats) && displayData.beats.length
          ? displayData.beats
          : (displayData.sections || []).map(([heading, body], idx) => ({
              id: `sec-${idx}`,
              title: heading,
              lines: [body],
              speech: `${heading}. ${body}`,
            }));
        $("#prescription-demo-details").replaceChildren(...beats.map((beat, idx) => {
          const card = document.createElement("section");
          card.className = "demo-beat-card";
          card.dataset.beatId = beat.id || String(idx);
          card.tabIndex = 0;
          card.title = `${ui.clickHear} ${beat.title}`;
          card.onclick = () => void narratePrescriptionDemo(idx);
          card.onkeydown = (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              void narratePrescriptionDemo(idx);
            }
          };
          const cardHead = document.createElement("div");
          cardHead.className = "demo-card-head";
          const heading = document.createElement("h2");
          heading.textContent = beat.title;
          cardHead.append(heading);
          if (beat.id === "clinic") {
            const clinicBadge = document.createElement("span");
            clinicBadge.className = "demo-clinic-badge";
            clinicBadge.textContent = isGenericReport ? (ui.careGivenBadge || ui.clinicDoneBadge) : (ui.clinicDoneBadge || "Already done at clinic · Do not repeat");
            cardHead.append(clinicBadge);
          }
          const hearPill = document.createElement("span");
          hearPill.className = "demo-card-hear-pill";
          hearPill.setAttribute("aria-hidden", "true");
          hearPill.textContent = ui.tapToHear || "Tap to hear";
          cardHead.append(hearPill);
          const appendWordTokens = (targetEl, text) => {
            for (const token of String(text).split(/(\s+)/)) {
              if (!token) continue;
              if (/^\s+$/.test(token)) {
                targetEl.append(document.createTextNode(token));
              } else {
                const span = document.createElement("span");
                span.className = "demo-word";
                span.textContent = token;
                targetEl.append(span);
              }
            }
          };
          const list = document.createElement("ul");
          list.className = beat.id === "medicines" ? "demo-beat-lines demo-med-list" : "demo-beat-lines";
          if (beat.items?.length) {
            for (const entry of beat.items) {
              const li = document.createElement("li");
              if (beat.id === "medicines") {
                li.className = "demo-beat-line demo-med-row";
                const titleRow = document.createElement("div");
                titleRow.className = "demo-med-title-row";
                const keyEl = document.createElement("strong");
                keyEl.className = "demo-line-label demo-med-name";
                appendWordTokens(keyEl, entry.label);
                titleRow.append(keyEl);
                if (entry.needsReview) {
                  const reviewBadge = document.createElement("span");
                  reviewBadge.className = "demo-review-badge";
                  reviewBadge.textContent = ui.needsReviewBadge || "Needs review";
                  titleRow.append(reviewBadge);
                }
                const schedEl = document.createElement("div");
                schedEl.className = "demo-med-schedule";
                appendWordTokens(schedEl, entry.text);
                li.append(titleRow, schedEl);
              } else {
                li.className = "demo-beat-line demo-key-line";
                const keyEl = document.createElement("strong");
                keyEl.className = "demo-line-label";
                appendWordTokens(keyEl, entry.label);
                li.append(keyEl, document.createTextNode(" · "));
                appendWordTokens(li, entry.text);
              }
              list.append(li);
            }
          } else {
            for (const text of beat.lines || []) {
              const li = document.createElement("li");
              li.className = "demo-beat-line";
              appendWordTokens(li, text);
              list.append(li);
            }
          }
          card.append(cardHead, list);
          return card;
        }));
        setPrescriptionSpeakerUi(false);
        return title;
      }

      function renderPrescriptionCardView(viewData, preloadedAudio = "", restoring = false) {
        if (!viewData) return;
        guideEngine?.cancel();
        stopPrescriptionNarration();
        const title = populatePrescriptionCardDom(viewData);
        switchPage("prescription-demo", { skipPrescriptionDom: true, fromPopstate: restoring });
        if (!restoring && window.history?.state?.prescriptionRecordId !== viewData.recordId) {
          try {
            history.replaceState({ ...history.state, prescriptionRecordId: viewData.recordId || null }, "");
          } catch (_) {}
        }
        title?.focus();
        if (viewData.isSample === false) void translateOpenPrescription();
        if (voice && !restoring) {
          setPrescriptionSpeakerUi(true, pUiLang().choosePrompt);
          const promptPromise = preloadedAudio && viewData.isSample === false
            ? speakText(prescriptionDemo.summary, preloadedAudio, true)
            : speakText("Would you like a quick summary, the full details, or to ask a question?");
          void promptPromise.finally(() => {
            if (!prescriptionNarration && activePage === "prescription-demo") {
              setPrescriptionSpeakerUi(false);
            }
          });
        }
      }

      function openUploadedPrescriptionView(record, audio = "") {
        const viewData = buildRealPrescriptionData(record);
        if (!viewData) return;
        renderPrescriptionCardView(viewData, audio);
      }

      function restorePrescriptionRoute(state) {
        if (state?.mrdocPage !== "prescription-demo") return false;
        const record = personalRecords().find((item) => item.id === state.prescriptionRecordId);
        if (!record) return false;
        S.curRecord = record.id;
        renderPrescriptionCardView(buildRealPrescriptionData(record), "", true);
        return true;
      }

      function openPrescriptionDemo() {
        if (!prescriptionDemo) return;
        prescriptionDemo.isSample = true;
        renderPrescriptionCardView(prescriptionDemo);
      }

      function interruptAndListen() {
        if (curAudio) {
          try { curAudio.volume = 0.08; } catch (_) {}
        }
        stopPrescriptionNarration();
        stopSpeech();
        if (typeof window.MrDocStartVoiceChat === "function") {
          window.MrDocStartVoiceChat({ interrupted: true });
        } else if (voice) {
          void speakText("I see you have interrupted. What can I do for you?");
        }
      }

      $("#finish-prescription-demo").onclick = leavePrescriptionDemo;
      $("#listen-prescription-demo").onclick = () => {
        if (prescriptionNarration || window.MrDocIsSpeaking?.()) interruptAndListen();
        else void narratePrescriptionDemo(0);
      };
      $("#ask-prescription-doubt")?.addEventListener("click", () => {
        stopPrescriptionNarration();
        stopSpeech();
        if (typeof window.MrDocStartVoiceChat === "function") {
          window.MrDocStartVoiceChat({ interrupted: false });
        }
      });
      $("#demo-choice-summary")?.addEventListener("click", async () => {
        if (!prescriptionDemo) return;
        stopPrescriptionNarration();
        stopSpeech();
        const ui = pUiLang();
        const summarySpeech = S.lang !== "en" && prescriptionDemo.isSample !== false && ui.sampleSummary
          ? ui.sampleSummary
          : prescriptionDemo.summary;
        setPrescriptionSpeakerUi(true, ui.quickSummary || "Quick summary");
        try {
          await speakText(summarySpeech);
        } finally {
          if (activePage === "prescription-demo") {
            setPrescriptionSpeakerUi(false);
            guideEngine?.startGuide("askReportDoubt");
          }
        }
      });
      $("#demo-choice-full")?.addEventListener("click", () => void narratePrescriptionDemo(0));

      function renderAttachmentCardHtml({ name, sub, state = "ready", isPdf = false }) {
        const mediaIcon = isPdf
          ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>'
          : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L9 18"/></svg>';
        return `<div class="ui-attachment ui-attachment--${esc(state)}"><span class="ui-attachment-media">${mediaIcon}</span><div class="ui-attachment-meta"><span class="ui-attachment-title">${esc(name)}</span><span class="ui-attachment-sub">${esc(sub)}</span></div></div>`;
      }
      function updateUploadUI() {
        for (const selector of ["#rec-up", "#browse-record", "#rec-take", "#take-record", "#upload-retry-btn", "#scan-abha", "#import-health"]) {
          const button = $(selector);
          if (button) button.disabled = uploading;
        }
        const statusEl = $("#upload-status");
        if (statusEl) {
          statusEl.innerHTML = uploading
            ? renderAttachmentCardHtml({ name: lastUploadFile?.name || "Medical report", sub: "Reading your report…", state: "uploading", isPdf: /\.pdf$/i.test(lastUploadFile?.name || "") })
            : "";
        }
      }
      async function loadSampleRecord(sampleId) {
        if (uploading) return;
        uploading = true;
        updateUploadUI();
        setExp("think");
        try {
          const data = await requestJson(CONFIG.ocrEndpoint, {
            sampleId,
            language: (typeof activeVoiceLang === "function" ? activeVoiceLang() : (S.voiceLang || S.lang)),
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
      function confirmUploadFile(file, familyMemberId = "", onChooseAnother = null) {
        if (!file) return;
        if (uploading) return notify("A report is already being read. Please wait.");
        const mime = file.type || {pdf:"application/pdf",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp"}[file.name.split(".").pop().toLowerCase()];
        if (!["application/pdf","image/png","image/jpeg","image/webp"].includes(mime)) return notify("Choose a PNG, JPEG, WebP image or PDF.", true);
        if (!file.size || file.size > 10 * 1024 * 1024) return notify("Choose a non-empty file up to 10 MB.", true);
        const modal = $("#upload-confirm-overlay");
        if (!modal) return void handleFileUpload(file, familyMemberId);
        const titleEl = $("#upload-confirm-title");
        const targetEl = $("#upload-confirm-target");
        const img = $("#upload-confirm-img");
        const docBadge = $("#upload-confirm-doc");
        const meta = $("#upload-confirm-meta");
        const goBtn = $("#upload-confirm-go");
        const changeBtn = $("#upload-confirm-change");
        const cancelBtn = $("#upload-confirm-cancel");
        const closeBtn = $("#upload-confirm-close");
        const targetMember = familyMemberId ? (S.familyMembers || []).find((m) => m.id === familyMemberId) : null;
        const targetMemberName = targetMember
          ? (targetMember.name || familyRelations.find(([value]) => value === targetMember.relation)?.[1] || "Family member")
          : "";
        if (titleEl) {
          titleEl.textContent = targetMemberName ? `Upload report for ${targetMemberName}?` : "Ready to upload this report?";
        }
        if (targetEl) {
          targetEl.textContent = targetMemberName
            ? `Saving to ${targetMemberName}’s records · separate from your records`
            : "Saving to Your medical records";
          targetEl.hidden = false;
        }
        let objectUrl = "";
        if (mime.startsWith("image/")) {
          objectUrl = URL.createObjectURL(file);
          img.src = objectUrl;
          img.hidden = false;
          docBadge.hidden = true;
        } else {
          img.hidden = true;
          docBadge.hidden = false;
        }
        const sizeLabel = file.size >= 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`;
        const duplicatePool = familyMemberId ? (S.familyMembers.find((m) => m.id === familyMemberId)?.records || []) : personalRecords();
        const duplicateFile = duplicatePool.some((r) => r.fileName && file.name && r.fileName.trim().toLowerCase() === file.name.trim().toLowerCase());
        meta.innerHTML = renderAttachmentCardHtml({
          name: file.name,
          sub: `${sizeLabel}${duplicateFile ? " · Possible duplicate" : ""}`,
          state: "ready",
          isPdf: mime === "application/pdf",
        });
        const cleanup = () => {
          modal.hidden = true;
          if (targetEl) targetEl.hidden = true;
          if (objectUrl) { URL.revokeObjectURL?.(objectUrl); objectUrl = ""; }
          img.removeAttribute("src");
          document.removeEventListener("keydown", onKey);
        };
        const onKey = (event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            cleanup();
          }
        };
        document.addEventListener("keydown", onKey);
        modal.onclick = (event) => { if (event.target === modal) cleanup(); };
        cancelBtn.onclick = cleanup;
        closeBtn.onclick = cleanup;
        changeBtn.onclick = () => {
          cleanup();
          if (typeof onChooseAnother === "function") onChooseAnother();
          else $("#file")?.click();
        };
        goBtn.onclick = () => {
          cleanup();
          void handleFileUpload(file, familyMemberId);
        };
        modal.hidden = false;
        goBtn.focus({ preventScroll: true });
      }
      async function handleFileUpload(file, familyMemberId = "") {
        if (!file) return;
        if (uploading) return notify("A report is already being read. Please wait.");
        const familyMember = familyMemberId ? S.familyMembers.find((member) => member.id === familyMemberId) : null;
        if (familyMemberId && !familyMember) return notify("That family profile is no longer available. Please choose a member again.", true);
        lastUploadFamilyMemberId = familyMemberId;
        // A new selection replaces the previous retry, including an invalid selection.
        lastUploadFile = null;
        const retry = $("#upload-retry-banner"); retry.hidden = true;
        const mime = file.type || {pdf:"application/pdf",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp"}[file.name.split(".").pop().toLowerCase()];
        if (!["application/pdf","image/png","image/jpeg","image/webp"].includes(mime)) return notify("Choose a PNG, JPEG, WebP image or PDF.", true);
        if (!file.size || file.size > 10 * 1024 * 1024) return notify("Choose a non-empty file up to 10 MB.", true);
        uploading = true; updateUploadUI(); stopSpeech();
        const overlay = $("#analysis-overlay"), bar = $("#upload-progress-fill"), progress = bar.parentElement;
        const previewWrap = $("#analysis-preview-wrap");
        const previewImg = $("#analysis-preview-img");
        const previewDoc = $("#analysis-preview-doc");
        const previewDocLabel = $("#analysis-preview-doc-label");
        const cancelBtn = $("#analysis-cancel-btn");
        let previewObjectUrl = "";
        if (previewWrap && previewImg && previewDoc) {
          if (mime.startsWith("image/")) {
            previewObjectUrl = URL.createObjectURL(file);
            previewImg.src = previewObjectUrl;
            previewImg.hidden = false;
            previewDoc.hidden = true;
          } else {
            previewImg.hidden = true;
            previewDoc.hidden = false;
            if (previewDocLabel) previewDocLabel.textContent = "PDF document";
          }
          previewWrap.hidden = false;
        }
        const uploadAbort = typeof AbortController === "function" ? new AbortController() : null;
        let userCancelled = false;
        if (cancelBtn) {
          cancelBtn.hidden = false;
          cancelBtn.textContent = "Stop upload";
          cancelBtn.onclick = () => {
            userCancelled = true;
            uploadAbort?.abort?.();
          };
        }
        $("#analysis-file-name").textContent = file.name;
        progress.removeAttribute("aria-valuenow"); progress.setAttribute("aria-valuetext", "Reading your report");
        bar.classList.remove("complete"); overlay.hidden = false;
        $("#analysis-status-text").textContent = "Reading your report and writing a simple summary…";
        setExp("think"); let canRetry = false;
        try {
          const encoded = await readFileBase64(file);
          if (userCancelled) throw Object.assign(new Error("Upload cancelled."), { name: "AbortError" });
          let processedImage = "";
          if (mime.startsWith("image/")) {
            const prepared = await preparePrescriptionImage(file);
            if (userCancelled) throw Object.assign(new Error("Upload cancelled."), { name: "AbortError" });
            processedImage = prepared.image;
            if (prepared.quality.blur < 14 || prepared.quality.brightness < 24) throw new Error("This photo looks too blurry or dark. Retake it in bright, even light and keep all the writing in focus.");
          }
          lastUploadFile = file; canRetry = true;
          const data = await requestJson(CONFIG.ocrEndpoint, {
            image: encoded, processedImage, mimeType: mime, language: (typeof activeVoiceLang === "function" ? activeVoiceLang() : (S.voiceLang || S.lang)), voice,
            fileName: file.name,
            familyMemberId,
            age: familyMember ? familyMember.age || "" : S.profile.age || "",
            gender: familyMember ? familyMember.gender || "" : S.profile.gender || "",
            profileName: familyMember ? familyMember.name || "" : S.profile.name || "",
          }, uploadAbort?.signal);
          progress.setAttribute("aria-valuenow", "100"); progress.setAttribute("aria-valuetext", "Report ready");
          bar.classList.add("complete"); await sleep(180);
          const previewUrl = mime.startsWith("image/") ? (resolveStoredFileUrl(data?.record?.fileUrl) || URL.createObjectURL(file)) : "";
          handleAnalyzedRecord(data.record, data.audio, previewUrl, familyMemberId);
          lastUploadFile = null;
          lastUploadFamilyMemberId = "";
          notify(familyMember ? `Report saved to ${familyMember.name || "this member"}'s family health records.` : "Report added. Open its card for the key details and any report-based care suggestions.");
        } catch (error) {
          if (userCancelled || error?.name === "AbortError") {
            lastUploadFile = null;
            lastUploadFamilyMemberId = "";
            notify("Upload cancelled.");
          } else {
            if (!canRetry) lastUploadFile = null;
            $("#upload-retry-file").textContent = file.name;
            $("#upload-retry-text").textContent = error.message;
            const retryButton = $("#upload-retry-btn");
            retryButton.textContent = canRetry ? "Try again" : "Choose another file";
            retryButton.dataset.chooseFile = canRetry ? "" : "1";
            retry.hidden = false;
          }
        } finally {
          if (previewObjectUrl) URL.revokeObjectURL?.(previewObjectUrl);
          if (previewWrap) previewWrap.hidden = true;
          if (previewImg) { previewImg.hidden = true; previewImg.removeAttribute?.("src"); }
          if (cancelBtn) cancelBtn.onclick = null;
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
            resource.dosageInstruction = [{ text: medicineInstruction(medicine) }];
            setMedicineExportReview(resource, medicine);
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
          const instruction = medicineInstruction(medicine);
          const resource = { resourceType: "MedicationRequest", id: crypto.randomUUID(), status: "unknown", intent: "order", reportedBoolean: true, medicationCodeableConcept: { text: medicine.name || "Unclear medicine" } };
          if (subject) resource.subject = structuredClone(subject);
          if (instruction) resource.dosageInstruction = [{ text: instruction }];
          setMedicineExportReview(resource, medicine);
          entries.push({ fullUrl: `urn:uuid:${resource.id}`, resource });
        }
      }

      function medicineInstruction(medicine) {
        return [...new Set([medicine.strength, medicine.dosage, medicine.frequency, medicine.timing, medicine.duration, medicine.instructions].filter(Boolean))].join(" · ");
      }

      function setMedicineExportReview(resource, medicine) {
        const reviewNote = "OCR transcription awaiting confirmation against the source prescription.";
        const notes = (resource.note || []).filter((note) => note.text !== reviewNote);
        if (medicine.needsReview || !medicine.userVerified) notes.push({ text: reviewNote });
        if (notes.length) resource.note = notes;
        else delete resource.note;
      }

      function cleanMedicineSchedule(value, medicine) {
        const schedule = stringValue(value).trim();
        if (!medicine.name || !medicine.strength) return schedule;
        const escapePattern = (part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const prefix = new RegExp(`^${escapePattern(medicine.name)}[\\s·,:–—-]+${escapePattern(medicine.strength)}(?=$|[\\s·,:–—-])(?:[\\s·,:–—-]+)?`, "i");
        return schedule.replace(prefix, "");
      }

      function renderMedicineReviewFields(medicine = {}) {
        const labels = { name: "మందు పేరు", strength: "బలం", dosage: "మోతాదు", form: "మందు రూపం", frequency: "ఎన్నిసార్లు", timing: "ఎప్పుడు", duration: "ఎన్ని రోజులు", instructions: "ఇతర సూచనలు" };
        return Object.entries(medicineReviewFields).map(([field, english]) => {
          const label = reviewText(english, labels[field]);
          const value = medicine[field] || "";
          const difference = medicine.ocrDifferences?.[field];
          const checked = medicine.checkedFields?.[field] === value;
          return `<div data-review-control>
            <label>${label}<input data-med-field="${field}" value="${esc(value)}" autocomplete="off"></label>
            ${difference ? `<p class="ocr-field-review">${reviewText("First reading", "మొదటి పఠనం")}: ${esc(difference.first || reviewText("blank", "ఖాళీ"))} · ${reviewText("Second reading", "రెండో పఠనం")}: ${esc(difference.second || reviewText("blank", "ఖాళీ"))}</p>` : ""}
            <label class="medicine-confirm-check"><input type="checkbox" data-med-checked="${field}" ${checked ? "checked" : ""}>${reviewText(`Checked ${english.toLowerCase()} against the original`, `${label}: అసలు చీటీతో పోల్చి చూశాను`)}</label>
          </div>`;
        }).join("");
      }

      function clearEditedMedicineCheck(event) {
        if (!event.target.matches?.("[data-med-field]")) return;
        const checkbox = event.target.closest("[data-review-control]")?.querySelector("[data-med-checked]");
        if (checkbox) checkbox.checked = false;
      }

      function readMedicineReview(row, original) {
        const medicine = { ...original, checkedFields: {} };
        const required = new Set(["name", ...(original.requiredReviewFields || []), ...Object.keys(original.ocrDifferences || {})]);
        for (const field of Object.keys(medicineReviewFields)) {
          const value = row.querySelector(`[data-med-field="${field}"]`).value.trim();
          medicine[field] = value;
          if (value || original[field]) required.add(field);
          const readable = !/\[unclear\]|^illegible$/i.test(value);
          if (readable && (field !== "name" || value) && row.querySelector(`[data-med-checked="${field}"]`).checked) {
            medicine.checkedFields[field] = value;
          }
        }
        medicine.requiredReviewFields = [...required];
        medicine.userVerified = medicine.requiredReviewFields.every((field) => Object.hasOwn(medicine.checkedFields, field));
        medicine.needsReview = !medicine.userVerified;
        // These model-derived values may no longer match the checked instructions.
        medicine.spokenSchedule = "";
        medicine.reminderTimes = [];
        return medicine;
      }

      function openOcrReview(record) {
        const overlay = $("#ocr-review-overlay");
        const content = $("#ocr-review-content");
        if (!overlay || !content) return;
        const preview = recordPreviews.get(record.id) || (record.fileUrl && !/pdf$/i.test(record.fileMimeType || "") ? resolveStoredFileUrl(record.fileUrl) : "");
        content.oninput = clearEditedMedicineCheck;
        const medicines = record.medicines
          .map((medicine, index) => ({ medicine, index }))
          .filter(({ medicine }) => medicine.needsReview || !medicine.userVerified);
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
            <h3>${reviewText("Medicine details to check", "పరిశీలించాల్సిన మందుల వివరాలు")}</h3>
            <p>${reviewText("Leave unclear fields unchecked. A checked blank means that detail was not written.", "స్పష్టంగా లేనివాటికి టిక్ పెట్టవద్దు. ఖాళీకి టిక్ పెడితే ఆ వివరాన్ని చీటీలో రాయలేదని అర్థం.")}</p>
            <p><b>As written:</b> ${esc(medicine.sourceText || medicine.rawText || "No clear line was read")}</p>
            ${medicine.reviewReason ? `<p class="ocr-field-review">${esc(medicine.reviewReason)}</p>` : ""}
            <div class="ocr-uncertain-fields">${renderMedicineReviewFields(medicine)}</div>
            ${medicine.alternatives?.length ? `<div class="medicine-alternatives"><span>Possible readings from the image:</span>${medicine.alternatives.map((option) => `<button type="button" class="medicine-alternative" data-med-alternative="${index}" data-value="${esc(option)}">${esc(option)}</button>`).join("")}</div>` : ""}
          </article>`).join("");
        const fieldMarkup = record.reviewItems.map((item, index) => `
          <article class="ocr-uncertain-item" data-review-generic="${index}"><h3>${esc(reviewFieldLabel(item, index))}</h3>
          ${item.reason ? `<p>${esc(item.reason)}</p>` : ""}
          ${item.sourceText ? `<p><b>As written:</b> ${esc(item.sourceText)}</p>` : ""}
          <label>${reviewText("Your correction", "మీ సవరణ")}<input data-review-field="${esc(item.field)}" data-review-index-value="${index}" value="${esc(item.value)}"></label>
          ${item.alternatives.length ? `<div class="medicine-alternatives"><span>Possible readings:</span>${item.alternatives.map((option) => `<button type="button" class="review-alternative" data-review-index="${index}" data-value="${esc(option)}">${esc(option)}</button>`).join("")}</div>` : ""}</article>`).join("");
        const transcriptOnlyReview = !fieldMarkup && !medicineMarkup;
        content.innerHTML = `${preview ? `<figure class="ocr-review-preview"><figcaption>${reviewText("Original upload", "అసలు చిత్రం")}</figcaption><img src="${esc(preview)}" alt="Uploaded medical document"></figure>` : ""}${fieldMarkup}${medicineMarkup}${transcriptOnlyReview ? `<article class="ocr-uncertain-item"><h3>Text that needs a second look</h3><p>Some text could not be read confidently. Correct the marked [unclear] parts below, or leave them unresolved.</p><label>Corrected transcription<textarea data-review-transcription rows="5">${esc(record.verbatimTranscription)}</textarea></label></article>` : ""}<section class="ocr-add-medicine"><h3>${reviewText("Add another medicine", "మరో మందును జోడించండి")}</h3><p>Enter only details shown on the prescription or confirmed by your clinician.</p><button type="button" class="btn-sm btn-sec" data-add-review-medicine>${reviewText("＋ Add medicine", "＋ మందు జోడించండి")}</button><div data-new-medicines></div></section>`;
        overlay.hidden = false;
        const dialog = overlay.querySelector(".ocr-review-dialog");
        dialog?.querySelector(".health-source-tag").replaceChildren(reviewText("Only unclear details need your attention", "అస్పష్టమైన వివరాలను పరిశీలించండి"));
        dialog?.querySelector(".ocr-review-dialog-head p").replaceChildren(reviewText("Compare each flagged item with the original upload. Clear details are already saved.", "గుర్తించిన ప్రతి వివరాన్ని అసలు చిత్రంతో పోల్చండి. స్పష్టమైన వివరాలు ఇప్పటికే సేవ్ అయ్యాయి."));
        $("#ocr-review-title").textContent = reviewText("Please check these parts", "ఈ వివరాలను పరిశీలించండి");
        $("#ocr-review-close").textContent = reviewText("Review later", "తర్వాత పరిశీలించండి");
        $("#ocr-review-save").textContent = reviewText("Save corrections", "సవరణలను సేవ్ చేయండి");
        dialog?.focus();
        $("#ocr-review-save").disabled = false;
        const closeReview = () => { overlay.hidden = true; document.querySelector(".chat-rec-review-action")?.focus(); };
        $("#ocr-review-close").onclick = () => { closeReview(); notify("You can review the unclear text from the chat result later."); };
        dialog?.addEventListener("keydown", (event) => {
          if (event.key === "Escape") { event.preventDefault(); closeReview(); return; }
          if (event.key !== "Tab") return;
          const focusable = [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), summary')];
          if (!focusable.length) return;
          if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable.at(-1).focus(); }
          else if (!event.shiftKey && document.activeElement === focusable.at(-1)) { event.preventDefault(); focusable[0].focus(); }
        });
        $("#ocr-review-save").onclick = () => {
          const transcriptCorrection = content.querySelector("[data-review-transcription]");
          if (transcriptCorrection) record.verbatimTranscription = transcriptCorrection.value.trim();
          content.querySelectorAll("[data-review-med]").forEach((row) => {
            const med = record.medicines[Number(row.dataset.reviewMed)];
            if (!med) return;
            Object.assign(med, readMedicineReview(row, med));
          });
          content.querySelectorAll("[data-new-med]").forEach((row) => {
            const name = row.querySelector('[data-med-field="name"]').value.trim();
            if (!name) return;
            const id = row.dataset.draftId;
            const medicine = addedMedicineDrafts.get(id) || { sourceText: "Added by the user during record review." };
            Object.assign(medicine, readMedicineReview(row, medicine));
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
              applied = Boolean(medicine && medicine.checkedFields?.[field] === medicine[field] && medicine[field]);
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
          document.dispatchEvent(new Event("mrdoc:record-reviewed"));
          overlay.hidden = true;
          renderChat();
          if (activePage === "routine") renderRoutinePage();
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
          row.innerHTML = `<h3>New medicine ${number}</h3><div class="ocr-uncertain-fields">${renderMedicineReviewFields()}</div><button type="button" class="btn-sm btn-sec" data-remove-new-medicine>Remove</button>`;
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
          if (input) { input.value = button.dataset.value; input.dispatchEvent(new Event("input", { bubbles: true })); input.focus(); }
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
        const resolvedPreview = previewUrl || (record.fileUrl && !/pdf$/i.test(record.fileMimeType || "") ? resolveStoredFileUrl(record.fileUrl) : "");
        if (resolvedPreview) recordPreviews.set(record.id, resolvedPreview);
        if (familyMemberId) {
          const familyMember = S.familyMembers.find((member) => member.id === familyMemberId);
          if (!familyMember) throw new Error("The family profile could not be found. Your report was not added.");
          const resolvedPreview = previewUrl || (record.fileUrl && !/pdf$/i.test(record.fileMimeType || "") ? resolveStoredFileUrl(record.fileUrl) : "");
        if (resolvedPreview) recordPreviews.set(record.id, resolvedPreview);
          const previousRecords = familyMember.records || [];
          const existingIndex = previousRecords.findIndex((item) => item.id === record.id);
          const possibleDupFamily = existingIndex < 0 ? findDuplicateRecord(record, previousRecords) : null;
          familyMember.records = [...previousRecords];
          if (existingIndex < 0) familyMember.records.unshift(record);
          else familyMember.records[existingIndex] = record;
          S.familySelectedMemberId = familyMember.id;
          if (!save()) {
            familyMember.records = previousRecords;
            throw new Error("The family report could not be saved. Free some browser storage and try again.");
          }
          switchPage("family-records");
          if (possibleDupFamily) notify("Saved. Possible duplicate: a matching report from this clinic and date already exists.");
          setExp("supportive", 1600);
          return;
        }
        const prevRecords = [...S.records];
        const prevCurRecord = S.curRecord;
        const prevProfileName = S.profile.name;
        const chat = cur() || newChat();
        const prevMsgsLen = chat.msgs.length;
        const index = S.records.findIndex((r) => r.id === record.id);
        const possibleDup = index < 0 ? findDuplicateRecord(record, S.records) : null;
        if (index < 0) S.records.unshift(record);
        else S.records[index] = record;
        syncAutoReminders(record);
        if (!S.profile.name && record.patientName && !record.reviewItems.some(item => item.field === "patientName")) S.profile.name = record.patientName;
        S.curRecord = record.id;
        const readyChatIntros = {
          en: "Your report is ready. Here is the full explanation in plain language:",
          hi: "आपकी रिपोर्ट तैयार है। आसान भाषा में पूरा विवरण यहाँ है:",
          te: "మీ రిపోర్ట్ సిద్ధంగా ఉంది. సులభమైన భాషలో పూర్తి వివరణ ఇక్కడ ఉంది:",
          ta: "உங்கள் அறிக்கை தயாராக உள்ளது. எளிய மொழியில் முழு விளக்கம் இதோ:",
        };
        const introLang = typeof activeVoiceLang === "function" ? activeVoiceLang() : (S.lang || "en");
        chat.msgs.push({
          role: "assistant",
          text: isDemo(record)
            ? "Here is a demonstration record."
            : (readyChatIntros[introLang] || readyChatIntros.en),
          recordId: record.id,
        });
        if (!save()) {
          S.records = prevRecords;
          S.curRecord = prevCurRecord;
          S.profile.name = prevProfileName;
          chat.msgs.length = prevMsgsLen;
          throw new Error("This report could not be saved. Free some browser storage and try again.");
        }
        const reportReadyMessages = {
          en: `${record.title || "Your report"} is ready in Mr.Doc.`,
          hi: `${record.title || "आपकी रिपोर्ट"} Mr.Doc में तैयार है।`,
          te: `${record.title || "మీ రిపోర్ట్"} Mr.Doc లో సిద్ధంగా ఉంది.`,
          ta: `${record.title || "உங்கள் அறிக்கை"} Mr.Doc இல் தயாராக உள்ளது.`,
        };
        if (window.Notification?.permission === "granted") {
          const notifLang = activeVoiceLang();
          new Notification("Mr.Doc", { body: reportReadyMessages[notifLang] || reportReadyMessages.en, tag: `report-${record.id}` });
        }
        const isPrescriptionUpload = !isDemo(record) && (/prescription/i.test(record.recordType || "") || (record.medicines && record.medicines.length > 0));
        if (isPrescriptionUpload) {
          openUploadedPrescriptionView(record, voice ? audio : "");
        } else {
          switchPage("chat");
          if (voice && audio) playBase64Audio(audio);
          else setExp("supportive", 1600);
        }
        if (possibleDup) notify("Saved. Possible duplicate: a matching clinic and date record already exists.");
      }

      let curAudio = null,
        curAudioSrc = null,
        curObjectUrl = "",
        curTtsAbort = null,
        speechActive = false,
        ttsPending = false,
        speechDone = null,
        activeSpeechBubble = null,
        voiceMeterActive = false,
        voiceMeterRaf = 0;
      const ttsAudioCache = new Map();
      const ttsBlobCache = new Map();
      let assistantSpeechLanguage = "";
      let voiceFxCtx = null;
      let voiceFxChain = null;
      const activeVoiceLang = () => (["en", "hi", "te", "ta"].includes(S.voiceLang) ? S.voiceLang : S.lang) || "en";
      const speechLanguage = () =>
        assistantSpeechLanguage || ({ en: "en-IN", hi: "hi-IN", te: "te-IN", ta: "ta-IN" })[activeVoiceLang()] || "en-IN";

      const TE_EXACT_SPEECH = {
        // Gate, prescription view, interruption & general prompts
        "Would you like a quick summary, the full details, or to ask a question?": "ఈ మందుల చీటీ గురించి సంక్షిప్త వివరణ వింటారా, పూర్తిగా వింటారా, లేదా ఏదైనా సందేహం అడుగుతారా?",
        "I see you have interrupted. What can I do for you?": "చెప్పండి, నేను వింటున్నాను. మీకు ఇప్పుడు ఏమి సహాయం కావాలి?",
        "Hi! Welcome to Mr.Doc. Let's check the tutorial so you can see all sections, or you can skip it anytime.": "నమస్కారం! మిస్టర్ డాక్‌కు స్వాగతం. యాప్‌లోని అన్ని విభాగాలు ఎలా పనిచేస్తాయో చూడటానికి పరిచయాన్ని చూడండి, లేదా దాటవేసి నేరుగా ప్రారంభించండి.",
        "Tap Tutorial here to see all sections, or skip to try a sample prescription.": "అన్ని విభాగాలను చూడటానికి ఇక్కడ ఉన్న పరిచయ బటన్‌ను నొక్కండి.",
        "I will show you the way. Follow the highlighted control.": "నేను దారి చూపిస్తాను. తెరపై వెలిగిన బటన్‌ను నొక్కండి.",
        "Changing the colour theme.": "తెర రంగును మారుస్తున్నాను.",
        "Changing text size.": "అక్షరాల పరిమాణాన్ని మారుస్తున్నాను.",
        "Here are your saved reminders.": "మీ మందుల జ్ఞాపికలు ఇక్కడ ఉన్నాయి.",
        "Here is your health QR screen.": "మీ ఆరోగ్య గుర్తింపు కార్డు ఇక్కడ ఉంది.",
        "The tutorial is open.": "యాప్ పరిచయం మొదలైంది.",
        "Voice control is closed. Any unsaved form stays on screen for you to review.": "మాటల నియంత్రణ ఆపివేశాను.",
        "Whenever you're ready, just tap that highlighted button — or ask me again anytime.": "మీరు సిద్ధమైనప్పుడు వెలిగిన బటన్‌ను నొక్కండి, లేదా మళ్ళీ నన్ను అడగండి.",
        "Tell me what you want to change using your voice — tap the mic here whenever you're ready.": "మీరు ఏమి మార్చాలనుకుంటున్నారో చెప్పడానికి ఇక్కడ ఉన్న మైక్‌ను నొక్కండి.",
        "Have any doubts about this prescription? Tap the mic here to speak your question aloud.": "ఈ మందుల చీటీ గురించి ఏమైనా సందేహాలు ఉంటే ఇక్కడ మైక్ నొక్కి అడగండి.",

        // 7-step Interactive Tour steps
        "Your AI health companion. He listens, explains your reports simply, and speaks back clearly.": "నేను మీ ఆరోగ్య సహాయకుడిని. మీ మాటలు విని, మీ వైద్య నివేదికలను సులభంగా వివరిస్తాను.",
        "Ask about symptoms, medicines, or reports here, or pick a quick starter question to begin.": "ఇక్కడ మీ అనారోగ్య లక్షణాలు, మందులు, లేదా పరీక్షల నివేదికల గురించి అడగవచ్చు.",
        "Tap + to preview and upload a prescription or lab report, or use the mic to ask by voice.": "మీ మందుల చీటీ లేదా నివేదికను జత చేయడానికి ప్లస్ బటన్ నొక్కండి, లేదా మైక్ నొక్కి మాట్లాడండి.",
        "Switch between New chat, Medical records, Health timeline, Body check, Family records, and Settings.": "ఇక్కడి నుండి కొత్త సంభాషణ, వైద్య నివేదికలు, ఆరోగ్య చరిత్ర, శరీర తనిఖీ, కుటుంబ వివరాలు, మరియు అమరికలకు వెళ్ళవచ్చు.",
        "Search saved reports, add new records, or revisit the practice sample prescription anytime.": "ఇక్కడ మీ పాత నివేదికలను వెతకవచ్చు, లేదా కొత్త మందుల చీటీని జత చేయవచ్చు.",
        "Use the top bar to switch language, open My QR, manage Appointments, or switch family profiles.": "పై భాగంలోని బటన్లతో భాషను మార్చుకోవచ్చు, క్యూఆర్ కార్డు మరియు వైద్యుల అపాయింట్‌మెంట్లను చూడవచ్చు.",
        "Try a sample prescription to see a realistic upload, concise summary cards, and read-along voice explanation.": "ఇప్పుడు మీరు సంభాషణకు వెళ్లి మీ సందేహాలు అడగవచ్చు, లేదా నమూనా చీటీని చూడవచ్చు.",

        // Guided navigation steps (guides-registry.js)
        "Tap Medical Records to continue.": "ముందుగా వైద్య నివేదికల విభాగాన్ని నొక్కండి.",
        "Here it is. Tap Print / PDF to save or download your record.": "మీ నివేదికను భద్రపరచడానికి లేదా ప్రింట్ చేయడానికి ఇక్కడ నొక్కండి.",
        "Tap Medical Records first.": "ముందుగా వైద్య నివేదికల విభాగాన్ని నొక్కండి.",
        "Tap Choose file to upload your medical report or prescription.": "మీ నివేదిక లేదా మందుల చీటీని ఎంచుకోవడానికి ఇక్కడ నొక్కండి.",
        "Tap Take photo to capture your report with the camera.": "కెమెరాతో మీ నివేదిక ఫోటో తీయడానికి ఇక్కడ నొక్కండి.",
        "Tap Medical Records to see your reports.": "మీ నివేదికలను చూడటానికి వైద్య నివేదికలపై నొక్కండి.",
        "Tap Appointments to view or plan your doctor visits.": "మీ వైద్యుల సందర్శనలను చూడటానికి అపాయింట్‌మెంట్ల విభాగాన్ని నొక్కండి.",
        "Here is Appointments. Tap Generate guide anytime to prepare questions for your next doctor visit.": "ఇది మీ అపాయింట్‌మెంట్ల విభాగం. వైద్యుడిని అడగవలసిన ప్రశ్నలను ఇక్కడ సిద్ధం చేసుకోవచ్చు.",
        "Your appointment details are ready to review. Tap Save appointment to finish. It is not saved yet.": "మీ అపాయింట్‌మెంట్ వివరాలు సిద్ధంగా ఉన్నాయి. పూర్తి చేయడానికి సేవ్ బటన్ నొక్కండి.",
        "Tap Appointments to continue.": "కొనసాగడానికి అపాయింట్‌మెంట్ల విభాగాన్ని నొక్కండి.",
        "Tap Generate questions to prepare questions for your doctor visit.": "వైద్యుడిని అడగవలసిన ప్రశ్నల కోసం ఇక్కడ నొక్కండి.",
        "Here are your doctor visit questions, ready to review or take with you.": "వైద్యుడిని అడగవలసిన ప్రశ్నలు ఇక్కడ సిద్ధంగా ఉన్నాయి.",
        "Tell me if you want to adjust your appointment or questions using your voice.": "అపాయింట్‌మెంట్ లేదా ప్రశ్నలలో ఏమైనా మార్చాలంటే మీ గొంతుతో చెప్పండి.",
        "Tap Health timeline to see your dated records and trends.": "తేదీ వారీగా మీ ఆరోగ్య చరిత్రను చూడటానికి ఇక్కడ నొక్కండి.",
        "This is your Health Timeline. It shows all your medical visits, prescriptions, and lab trends in date order.": "ఇది మీ ఆరోగ్య చరిత్ర. మీ అన్ని నివేదికలు మరియు మందుల చీటీలు తేదీల క్రమంలో ఇక్కడ ఉంటాయి.",
        "Tell me which report or trend you want to check using your voice.": "ఏ నివేదికను చూడాలనుకుంటున్నారో మీ గొంతుతో చెప్పండి.",
        "Tap Full Body Check to explore marked health areas.": "శరీర భాగాల వారీగా ఆరోగ్య వివరాలు చూడటానికి ఇక్కడ నొక్కండి.",
        "This is Full Body Check. Here you can see which body areas are marked in your health records and tap any area for details.": "ఇక్కడ శరీర భాగాల వారీగా మీ ఆరోగ్య సమస్యలను చూసి, వివరాలను తెలుసుకోవచ్చు.",
        "Tell me which body area you want to inspect using your voice.": "ఏ శరీర భాగాన్ని చూడాలో మీ గొంతుతో చెప్పండి.",
        "Tap Health details to review your summary and findings.": "మీ పూర్తి ఆరోగ్య వివరాలను చూడటానికి ఇక్కడ నొక్కండి.",
        "This is Health Details. Here you can see your conditions, active medicines, and key health findings in one place.": "ఇక్కడ మీ అనారోగ్య సమస్యలు, ప్రస్తుత మందులు, మరియు ముఖ్య పరీక్షల వివరాలు ఒకే చోట ఉంటాయి.",
        "Tell me what you want to check or update here using your voice.": "ఇక్కడ ఏమి చూడాలన్నా లేదా మార్చాలన్నా మీ గొంతుతో చెప్పండి.",
        "Tap Family health records to view family profiles and reports.": "కుటుంబ సభ్యుల నివేదికలను చూడటానికి ఇక్కడ నొక్కండి.",
        "This is Family Health Records. Here you can switch between family members and check or upload their reports separately.": "ఇక్కడ కుటుంబ సభ్యుల నివేదికలను విడివిడిగా చూసుకోవచ్చు మరియు జత చేయవచ్చు.",
        "Tell me whose records you want to open or upload using your voice.": "ఎవరి నివేదికలు తెరవాలో లేదా జత చేయాలో మీ గొంతుతో చెప్పండి.",
        "Here is My Family. Here you can add parents or family members so each person's health history stays separate.": "ఇక్కడ మీ తల్లిదండ్రులు లేదా కుటుంబ సభ్యుల ప్రొఫైళ్లను విడివిడిగా జోడించవచ్చు.",
        "Tell me who you want to add or update using your voice.": "కుటుంబ సభ్యులను జోడించాలన్నా మార్చాలన్నా మీ గొంతుతో చెప్పండి.",
        "Tap My Health to view or edit your personal profile.": "మీ వ్యక్తిగత ప్రొఫైల్‌ను చూడటానికి ఇక్కడ నొక్కండి.",
        "Here is your personal profile where you can edit your details and preferences.": "ఇక్కడ మీ పేరు, వయసు, రక్త వర్గం వంటి వ్యక్తిగత వివరాలను మార్చుకోవచ్చు.",
        "Tell me what you want to update in your profile using your voice — just tap the mic here.": "మీ ప్రొఫైల్‌లో ఏమి మార్చాలో చెప్పడానికి ఇక్కడ మైక్ నొక్కండి.",
        "Tap Reminders to view or manage your medicine alerts.": "మందుల జ్ఞాపికలను చూడటానికి ఇక్కడ నొక్కండి.",
        "Here you can manage all your scheduled medicine and care reminders.": "ఇక్కడ మీ మందుల సమయం మరియు ఆరోగ్య జ్ఞాపికలను మార్చుకోవచ్చు.",
        "Tell me which medicine reminder you want to set or change using your voice.": "ఏ మందుల సమయాన్ని గుర్తు చేయాలో మీ గొంతుతో చెప్పండి.",
        "Tap My QR to view and share your health profile QR code.": "మీ ఆరోగ్య గుర్తింపు కార్డును చూడటానికి ఇక్కడ నొక్కండి.",
        "Here is My QR. It displays your Mr.Doc profile share ID. Opening this screen does not send your medical records or connect an ABHA account.": "ఇది మీ ఆరోగ్య గుర్తింపు కార్డు. దీనిని తెరవడం వల్ల మీ వ్యక్తిగత నివేదికలు ఎవరికీ పంపబడవు.",
        "Tap the mic here if you'd like to ask anything or open another section by voice.": "మరేదైనా అడగాలన్నా లేదా వేరే విభాగానికి వెళ్ళాలన్నా ఇక్కడ మైక్ నొక్కండి.",
        "Tap Health guidance for tips on using Mr.Doc.": "సూచనలు మరియు సహాయం కోసం ఇక్కడ నొక్కండి.",
        "This is Health Guidance. Here you can read simple step-by-step tips for every feature in Mr.Doc.": "యాప్‌లోని ప్రతి సదుపాయాన్ని ఎలా ఉపయోగించాలో ఇక్కడ సులభంగా తెలుసుకోవచ్చు.",
        "Tell me what you want to explore or change using your voice — just tap the mic here.": "మీకు ఏమి కావాలో చెప్పడానికి ఇక్కడ మైక్ నొక్కండి.",
        "Tap Tutorial to start the interactive walkthrough.": "యాప్ పరిచయాన్ని ప్రారంభించడానికి ఇక్కడ నొక్కండి.",
        "Tap Settings to customize Mr.Doc's voice, theme, language, and reading options.": "గొంతు, తెర రంగు, మరియు భాష మార్చుకోవడానికి అమరికల బటన్ నొక్కండి.",
        "Settings is open. Here you can change voice style, pace, energy, theme, and language.": "అమరికలు తెరవబడ్డాయి. ఇక్కడ మీరు గొంతు శైలి, వేగం, రంగు, మరియు భాషను మార్చవచ్చు.",
        "Tell me what you want to change here using your voice — tap the mic below to speak.": "ఇక్కడ ఏమి మార్చాలనుకుంటున్నారో చెప్పడానికి కింద ఉన్న మైక్ నొక్కండి.",
        "Here is Sign out at the bottom of the sidebar. Tap it whenever you want to log out.": "ఖాతా నుండి బయటకు రావడానికి ఎడమవైపు కింద ఉన్న బటన్‌ను నొక్కండి.",
        "Tap Recent chats here to view and switch between past conversations.": "పాత సంభాషణలను చూడటానికి ఇక్కడ నొక్కండి.",
        "Tap this button to expand or collapse the sidebar labels.": "సైడ్ మెనూను పెద్దదిగా లేదా చిన్నదిగా చేయడానికి ఇక్కడ నొక్కండి.",
        "Tap the plus button right here in the chat bar to upload a report or take a photo.": "నివేదికను జత చేయడానికి లేదా ఫోటో తీయడానికి ఇక్కడ ఉన్న ప్లస్ బటన్ నొక్కండి.",
        "Tap this microphone button whenever you want to speak your message aloud.": "మీరు మాట్లాడి సందేశం పంపాలనుకున్నప్పుడు ఈ మైక్ బటన్‌ను నొక్కండి.",
        "Tap Back to chat to return to the main conversation screen.": "తిరిగి సంభాషణ తెరకు రావడానికి ఇక్కడ నొక్కండి.",
        "Tap Tutorial to see where to upload reports, find your records, and use other health tools.": "యాప్‌లోని అన్ని విభాగాలను చూడటానికి ఇక్కడ ఉన్న పరిచయ బటన్‌ను నొక్కండి.",
        "Tap View full record to hear the visit notes, medicine schedule, and follow-up explained in detail.": "పూర్తి మందుల వివరాలు మరియు సూచనలు వినడానికి ఇక్కడ నొక్కండి.",
        "Use this box to ask about your reports, medicines, or other health questions.": "మీ నివేదికలు, మందులు, లేదా ఇతర ఆరోగ్య ప్రశ్నలను ఇక్కడ అడగవచ్చు.",
        "Tap here to switch between English, Hindi, Telugu, and Tamil.": "భాషను మార్చుకోవడానికి ఇక్కడ నొక్కండి.",
        "Tap the moon icon to switch to dark mode.": "చీకటి రంగుకు మార్చడానికి చంద్రుడి గుర్తును నొక్కండి.",
        "Dark mode is now turned on for easier viewing.": "కళ్ళకు సౌకర్యంగా చీకటి రంగుకు మార్చాను.",
        "Tap the sun icon to switch to light mode.": "వెలుగు రంగుకు మార్చడానికి సూర్యుడి గుర్తును నొక్కండి.",
        "Light mode is now turned on.": "వెలుగు రంగుకు మార్చాను.",
        "Tap New chat to return to a fresh conversation.": "కొత్త సంభాషణ మొదలుపెట్టడానికి ఇక్కడ నొక్కండి.",
        "You are now on the main chat screen. You can type or tap the microphone to ask me anything about your health.": "ఇప్పుడు మీరు ప్రధాన సంభాషణ తెరపై ఉన్నారు. ఇక్కడ టైప్ చేసి లేదా మైక్ నొక్కి నన్ను అడగవచ్చు.",
        "Tap Choose file to select your report. I will read it after you choose it.": "మీ నివేదిక ఫైల్‌ను ఎంచుకోవడానికి ఇక్కడ నొక్కండి.",
        "Tap Take photo to open the camera and capture your report.": "కెమెరాతో ఫోటో తీయడానికి ఇక్కడ నొక్కండి.",
        "Check the selected family member, then tap Add health report to choose their report.": "కుటుంబ సభ్యుడి పేరును చూసి, వారి నివేదికను జత చేయండి.",

        // Sample prescription narration speeches (entry/prescription-demo.js)
        "This sample describes a shallow cut on the bottom of the right foot. The clinic note says the cut was cleaned and dressed, and a tetanus injection was already given. The prescription lists three tablets, an ointment, dressing instructions, and a follow-up after two days.": "ఈ నమూనా మందుల చీటీలో కుడి అరికాలిపై చిన్న గాయం గురించి ఉంది. ఆసుపత్రిలో గాయాన్ని శుభ్రం చేసి కట్టు కట్టి, ధనుర్వాతం టీకా కూడా వేశారు. ఇందులో మూడు మాత్రలు, ఒక లేపనం, కట్టు జాగ్రత్తలు, మరియు రెండు రోజుల తర్వాత మళ్ళీ చూపించాలని రాసి ఉంది.",
        "First, why this visit happened. On 14 October at 6:45 PM, the patient stepped barefoot on a sharp blade, leaving a shallow 2.5 centimeter cut on the sole of the right foot with mild bleeding and no object left inside.": "మొదటగా, ఈ ఆసుపత్రి సందర్శన ఎందుకు జరిగిందంటే, అక్టోబర్ 14 సాయంత్రం 6:45 గంటలకు చెప్పులు లేకుండా నడవడం వల్ల కుడి అరికాలిపై సుమారు రెండున్నర సెంటీమీటర్ల చిన్న గాయమైంది, లోపల ఏమీ ఇరుక్కోలేదు.",
        "Second, what was already done at the clinic. The wound was cleaned and dressed, and a tetanus injection was already given there, so that is already completed.": "రెండవది, ఆసుపత్రిలో ఇప్పటికే చేసిన చికిత్స. గాయాన్ని శుభ్రం చేసి కొత్త కట్టు కట్టారు, మరియు ధనుర్వాతం టీకా కూడా అక్కడే వేశారు కాబట్టి మళ్ళీ ఇంట్లో వేయాల్సిన అవసరం లేదు.",
        "Third, the four medicines. Amoxiclav 625 mg and Zerodol-P are twice daily, morning and night after food, though Zerodol-P leaves strength blank. Pantocid 40 mg is one tablet before breakfast for five days. Mupirocin ointment is applied daily with the duration left blank.": "మూడవది, సూచించిన నాలుగు మందులు. అమోక్సిక్లావ్ 625 ఎంజీ మరియు జీరోడాల్-పి రోజుకు రెండుసార్లు ఉదయం మరియు రాత్రి భోజనం తర్వాత వేసుకోవాలి. పాంటోసిడ్ 40 ఎంజీ ఉదయం టిఫిన్ ముందు ఒక మాత్ర ఐదు రోజులు వేసుకోవాలి. మ్యూపిరోసిన్ లేపనాన్ని ప్రతిరోజూ గాయంపై రాయాలి.",
        "Fourth, home care and follow-up. Keep the foot raised, avoid putting weight on it, keep the dressing dry, and plan a review visit after two days.": "నాల్గవది, ఇంట్లో తీసుకోవాల్సిన జాగ్రత్తలు. కాలిని కాస్త ఎత్తులో ఉంచి, బరువు పెట్టకండి. కట్టు తడవకుండా పొడిగా ఉంచి, రెండు రోజుల తర్వాత తిరిగి డాక్టర్‌ను కలవండి.",
        "Finally, before leaving the pharmacy, ask to confirm any blank strength or duration, and check who will change the dressing.": "చివరగా, మందుల దుకాణం నుండి బయలుదేరే ముందు, జీరోడాల్-పి బలం మరియు లేపనం ఎన్ని రోజులు వాడాలో స్పష్టంగా అడిగి తెలుసుకోండి.",
      };
      const TE_GUIDE_PHRASES = [
        [/^Tap Plus icon/i, "నివేదికను జత చేయడానికి ప్లస్ బటన్ నొక్కండి."],
        [/^Click Medical records/i, "వైద్య నివేదికల విభాగాన్ని నొక్కండి."],
        [/^Tap Choose file/i, "ఫైల్ ఎంచుకోవడానికి ఇక్కడ నొక్కండి."],
        [/^Tap Take photo/i, "ఫోటో తీయడానికి ఇక్కడ నొక్కండి."],
        [/^Tap Appointments/i, "అపాయింట్‌మెంట్ల విభాగాన్ని నొక్కండి."],
        [/^Tap Timeline/i, "ఆరోగ్య చరిత్ర చూడటానికి ఇక్కడ నొక్కండి."],
        [/^Tap Full body check/i, "శరీర తనిఖీ చూడటానికి ఇక్కడ నొక్కండి."],
        [/^Tap Health details/i, "ఆరోగ్య వివరాలు చూడటానికి ఇక్కడ నొక్కండి."],
        [/^Tap My Family/i, "కుటుంబ విభాగాన్ని నొక్కండి."],
        [/^Tap Family health records/i, "కుటుంబ ఆరోగ్య నివేదికల విభాగాన్ని నొక్కండి."],
        [/^Tap My Health/i, "మీ ప్రొఫైల్ చూడటానికి ఇక్కడ నొక్కండి."],
        [/^Tap Reminders/i, "జ్ఞాపికలు చూడటానికి ఇక్కడ నొక్కండి."],
        [/^Tap My QR/i, "మీ ఆరోగ్య గుర్తింపు కార్డు చూడటానికి ఇక్కడ నొక్కండి."],
        [/^Tap Tutorial/i, "యాప్ పరిచయం చూడటానికి ఇక్కడ నొక్కండి."],
        [/^Tap Health guidance/i, "ఆరోగ్య సూచనల విభాగాన్ని నొక్కండి."],
        [/^Tap Settings/i, "అమరికల విభాగాన్ని నొక్కండి."],
        [/^Hi(?:,\s*([^!]+))?!\s*Welcome to Mr\.Doc\./i, (_, n) => `${n ? `నమస్కారం ${n}! ` : "నమస్కారం! "}మిస్టర్ డాక్‌కు స్వాగతం. మీరు ఇక్కడ మీ వైద్య నివేదికలను భద్రపరుచుకుని వివరాలను తెలుసుకోవచ్చు.`],
      ];
      const HI_EXACT_SPEECH = {
        // Gate, prescription view, interruption & general prompts
        "Would you like a quick summary, the full details, or to ask a question?": "क्या आप इस पर्चे का छोटा सारांश सुनेंगे, पूरी जानकारी सुनेंगे, या कोई सवाल पूछना चाहते हैं?",
        "I see you have interrupted. What can I do for you?": "हाँ, बताइए — मैं सुन रहा हूँ। मैं आपकी क्या मदद करूँ?",
        "Hi! Welcome to Mr.Doc. Let's check the tutorial so you can see all sections, or you can skip it anytime.": "नमस्ते! मिस्टर डॉक में आपका स्वागत है। ऐप के सारे हिस्से देखने के लिए ट्यूटोरियल देखें, या इसे छोड़कर सीधे आगे बढ़ें।",
        "Tap Tutorial here to see all sections, or skip to try a sample prescription.": "सभी सेक्शन देखने के लिए ऊपर ट्यूटोरियल पर टैप करें, या सैंपल पर्चा देखने के लिए इसे छोड़ दें।",
        "I will show you the way. Follow the highlighted control.": "मैं रास्ता दिखाता हूँ — स्क्रीन पर हाइलाइट किए गए बटन पर टैप करें।",
        "Changing the colour theme.": "स्क्रीन का रंग बदल रहा हूँ।",
        "Changing text size.": "अक्षरों का आकार बदल रहा हूँ।",
        "Here are your saved reminders.": "आपके सेव किए हुए रिमाइंडर यहाँ हैं।",
        "Here is your health QR screen.": "आपका हेल्थ क्यूआर कोड यहाँ है।",
        "The tutorial is open.": "ऐप का ट्यूटोरियल खुल गया है।",
        "Voice control is closed. Any unsaved form stays on screen for you to review.": "वॉइस कंट्रोल बंद कर दिया गया है। स्क्रीन पर भरा फॉर्म सुरक्षित है।",
        "Whenever you're ready, just tap that highlighted button — or ask me again anytime.": "जब भी तैयार हों, हाइलाइट किए गए बटन पर टैप करें या मुझे फिर से पूछें।",
        "Tell me what you want to change using your voice — tap the mic here whenever you're ready.": "जो भी बदलना है, यहाँ माइक पर टैप करके अपनी आवाज़ में बताइए।",
        "Have any doubts about this prescription? Tap the mic here to speak your question aloud.": "इस पर्चे से जुड़ा कोई भी सवाल हो, तो यहाँ माइक दबाकर पूछिए।",

        // 7-step Interactive Tour steps
        "Your AI health companion. He listens, explains your reports simply, and speaks back clearly.": "मैं आपका सेहत साथी मिस्टर डॉक हूँ। मैं आपकी बात ध्यान से सुनता हूँ और आपकी रिपोर्ट आसान हिंदी में समझाता हूँ।",
        "Ask about symptoms, medicines, or reports here, or pick a quick starter question to begin.": "यहाँ आप लक्षणों, दवाओं या रिपोर्ट के बारे में पूछ सकते हैं, या नीचे दिए सुझावों से शुरुआत कर सकते हैं।",
        "Tap + to preview and upload a prescription or lab report, or use the mic to ask by voice.": "रिपोर्ट या पर्चा अपलोड करने के लिए प्लस दबाएँ, या बोलकर पूछने के लिए माइक बटन दबाएँ।",
        "Switch between New chat, Medical records, Health timeline, Body check, Family records, and Settings.": "यहाँ से आप नई चैट, मेडिकल रिकॉर्ड, टाइमलाइन, बॉडी चेक, परिवार के रिकॉर्ड और सेटिंग्स खोल सकते हैं।",
        "Switch between New chat, Medical records, Health timeline, Health details, Family records, and Settings.": "यहाँ से आप नई चैट, मेडिकल रिकॉर्ड, टाइमलाइन, सेहत की जानकारी, परिवार के रिकॉर्ड और सेटिंग्स खोल सकते हैं।",
        "Search saved reports, add new records, or revisit the practice sample prescription anytime.": "यहाँ आप अपनी पुरानी रिपोर्ट खोज सकते हैं, नया पर्चा जोड़ सकते हैं या सैंपल पर्चा देख सकते हैं।",
        "Use the top bar to switch language, open My QR, manage Appointments, or switch family profiles.": "ऊपर की पट्टी से भाषा बदलें, मेरा क्यूआर खोलें, अपॉइंटमेंट देखें या परिवार की प्रोफ़ाइल चुनें।",
        "Try a sample prescription to see a realistic upload, concise summary cards, and read-along voice explanation.": "सब तैयार है! सैंपल पर्चा आज़माएँ या चैट पर जाकर अपना पहला सवाल पूछें।",

        // Guided navigation steps (guides-registry.js)
        "Tap Medical Records to continue.": "आगे बढ़ने के लिए मेडिकल रिकॉर्ड पर टैप करें।",
        "Here it is. Tap Print / PDF to save or download your record.": "अपनी रिपोर्ट सेव या डाउनलोड करने के लिए प्रिंट या पीडीएफ बटन पर टैप करें।",
        "Tap Medical Records first.": "सबसे पहले मेडिकल रिकॉर्ड पर टैप करें।",
        "Tap Choose file to upload your medical report or prescription.": "अपनी रिपोर्ट या पर्चा चुनने के लिए फ़ाइल चुनें पर टैप करें।",
        "Tap Take photo to capture your report with the camera.": "कैमरे से रिपोर्ट की फोटो लेने के लिए फोटो लें पर टैप करें।",
        "Tap Medical Records to see your reports.": "अपनी रिपोर्ट देखने के लिए मेडिकल रिकॉर्ड पर टैप करें।",
        "Here are your saved medical records. You can open any report below, or tap Choose file to upload a new one.": "यहाँ आपके सेव किए मेडिकल रिकॉर्ड हैं। नीचे कोई भी रिपोर्ट खोलें या नई जोड़ने के लिए फ़ाइल चुनें पर टैप करें।",
        "There are no uploaded records on your account yet. Tap Choose file here to upload a prescription or lab report, and I will explain it for you.": "अभी आपके अकाउंट में कोई रिपोर्ट नहीं है। फ़ाइल चुनें पर टैप करके पर्चा या रिपोर्ट डालें, मैं आसान भाषा में समझा दूँगा।",
        "Tap Appointments to view or plan your doctor visits.": "डॉक्टर की विज़िट देखने या तय करने के लिए अपॉइंटमेंट पर टैप करें।",
        "Here is Appointments. Tap Generate guide anytime to prepare questions for your next doctor visit.": "यह अपॉइंटमेंट सेक्शन है। अगली विज़िट के लिए डॉक्टर से पूछने के सवाल आप यहाँ तैयार कर सकते हैं।",
        "Your appointment details are ready to review. Tap Save appointment to finish. It is not saved yet.": "आपके अपॉइंटमेंट की जानकारी तैयार है। इसे पक्का करने के लिए सेव बटन पर टैप करें। अभी सेव नहीं हुआ है।",
        "Tap Appointments to continue.": "आगे बढ़ने के लिए अपॉइंटमेंट पर टैप करें।",
        "Tap Generate questions to prepare questions for your doctor visit.": "डॉक्टर से पूछने के सवाल तैयार करने के लिए यहाँ टैप करें।",
        "Here are your doctor visit questions, ready to review or take with you.": "डॉक्टर से पूछने के सवाल तैयार हैं — इन्हें पढ़ लें या साथ ले जाएँ।",
        "Tell me if you want to adjust your appointment or questions using your voice.": "अपॉइंटमेंट या सवालों में कुछ बदलना हो तो बोलकर बताइए।",
        "Tap Health timeline to see your dated records and trends.": "तारीख़ के हिसाब से अपनी रिपोर्ट और सुधार देखने के लिए टाइमलाइन पर टैप करें।",
        "This is your Health Timeline. It shows all your medical visits, prescriptions, and lab trends in date order.": "यह आपकी सेहत टाइमलाइन है। यहाँ आपकी सारी रिपोर्ट, पर्चे और जाँच बदलाव तारीख़ के क्रम में दिखते हैं।",
        "Tell me which report or trend you want to check using your voice.": "कौन-सी रिपोर्ट या बदलाव देखना चाहते हैं, बोलकर बताइए।",
        "Tap Full Body Check to explore marked health areas.": "शरीर के चिह्नित हिस्से देखने के लिए पूरा बॉडी चेक पर टैप करें।",
        "This is Full Body Check. Here you can see which body areas are marked in your health records and tap any area for details.": "यह पूरा बॉडी चेक है। यहाँ आप शरीर के हिस्से पर टैप करके दर्ज जानकारी देख सकते हैं।",
        "Tell me which body area you want to inspect using your voice.": "शरीर के किस हिस्से की जानकारी देखनी है, बोलकर बताइए।",
        "Tap Health details to review your summary and findings.": "अपनी सेहत का पूरा सारांश देखने के लिए सेहत की जानकारी पर टैप करें।",
        "This is Health Details. Here you can see your conditions, active medicines, and key health findings in one place.": "यहाँ आपकी सभी दर्ज बीमारियाँ, चल रही दवाएँ और ज़रूरी जाँच एक ही जगह दिखती हैं।",
        "Tell me what you want to check or update here using your voice.": "यहाँ क्या देखना या बदलना है, बोलकर बताइए।",
        "Tap Family health records to view family profiles and reports.": "परिवार के रिकॉर्ड और प्रोफ़ाइल देखने के लिए परिवार के रिकॉर्ड पर टैप करें।",
        "This is Family Health Records. Here you can switch between family members and check or upload their reports separately.": "यह परिवार का सेक्शन है। यहाँ हर सदस्य की रिपोर्ट अलग से देख या जोड़ सकते हैं।",
        "Tell me whose records you want to open or upload using your voice.": "परिवार के किस सदस्य का रिकॉर्ड खोलना है, बोलकर बताइए।",
        "Tap My Health to open your profile menu.": "अपनी प्रोफ़ाइल खोलने के लिए मेरी सेहत पर टैप करें।",
        "Tap My family to manage your family members.": "परिवार के सदस्य जोड़ने या बदलने के लिए मेरा परिवार पर टैप करें।",
        "This is My Family. Here you can add or update family members so their health records stay organized.": "यहाँ आप परिवार के लोगों की प्रोफ़ाइल जोड़ सकते हैं ताकि सबका रिकॉर्ड अलग रहे।",
        "Here is My Family. Here you can add parents or family members so each person's health history stays separate.": "यहाँ आप माता-पिता या परिवार के सदस्यों को जोड़ सकते हैं ताकि हर किसी का स्वास्थ्य रिकॉर्ड अलग रहे।",
        "Tell me who you want to add or update using your voice.": "किसे जोड़ना या बदलना है, बोलकर बताइए।",
        "Tap My profile to view your health backup options.": "बैकअप विकल्प देखने के लिए मेरी प्रोफ़ाइल पर टैप करें।",
        "Here it is. Tap Download health backup to save your health file.": "अपना स्वास्थ्य बैकअप सेव करने के लिए डाउनलोड बटन पर टैप करें।",
        "Tap My profile to continue.": "आगे बढ़ने के लिए मेरी प्रोफ़ाइल पर टैप करें।",
        "Tap Import health file to bring in a saved JSON or FHIR file.": "पुरानी सेव की हुई हेल्थ फ़ाइल जोड़ने के लिए इम्पोर्ट बटन पर टैप करें।",
        "Tap My profile to view and edit your personal details.": "अपनी जानकारी देखने और बदलने के लिए मेरी प्रोफ़ाइल पर टैप करें।",
        "This is My Profile. Here you can view or update your age, conditions, allergies, and emergency contacts.": "यह आपकी प्रोफ़ाइल है। यहाँ उम्र, एलर्जी, बीमारियाँ और इमरजेंसी नंबर बदल सकते हैं।",
        "Tell me what you want to update in your profile using your voice — just tap the mic here.": "प्रोफ़ाइल में क्या बदलना है, यहाँ माइक पर टैप करके बताइए।",
        "Open Add or scan card details and tap Scan card photo to save your ABHA details.": "आभा कार्ड सेव करने के लिए स्कैन कार्ड फोटो पर टैप करें।",
        "Tap the bell icon to open your medicine reminders.": "दवा रिमाइंडर देखने के लिए ऊपर घंटी के आइकन पर टैप करें।",
        "This is Medicine Reminders. Here you can add daily medicine timings so Mr.Doc reminds you on time.": "यह दवा रिमाइंडर है। यहाँ रोज़ की दवा का समय सेट करें ताकि मिस्टर डॉक आपको याद दिला सके।",
        "Tell me which medicine reminder you want to set or change using your voice.": "किस दवा का रिमाइंडर लगाना या बदलना है, बोलकर बताइए।",
        "Tap My QR to view and share your health profile QR code.": "अपना हेल्थ क्यूआर कोड देखने के लिए मेरा क्यूआर पर टैप करें।",
        "Here is My QR. It displays your Mr.Doc profile share ID. Opening this screen does not send your medical records or connect an ABHA account.": "यह आपका मेरा क्यूआर कोड है। इसे खोलने से आपके मेडिकल रिकॉर्ड किसी को भेजे नहीं जाते।",
        "Tap the mic here if you'd like to ask anything or open another section by voice.": "कुछ भी पूछने या दूसरे सेक्शन में जाने के लिए यहाँ माइक पर टैप करें।",
        "Tap Health guidance for tips on using Mr.Doc.": "मिस्टर डॉक इस्तेमाल करने की आसान गाइड देखने के लिए यहाँ टैप करें।",
        "This is Health Guidance. Here you can read simple step-by-step tips for every feature in Mr.Doc.": "यह स्वास्थ्य गाइड है। यहाँ हर फ़ीचर को इस्तेमाल करने का आसान तरीका लिखा है।",
        "Tell me what you want to explore or change using your voice — just tap the mic here.": "क्या देखना या बदलना चाहते हैं, यहाँ माइक दबाकर बताइए।",
        "Tap Tutorial to start the interactive walkthrough.": "ऐप की पूरी जानकारी शुरू करने के लिए ट्यूटोरियल पर टैप करें।",
        "Tap Settings to customize Mr.Doc's voice, theme, language, and reading options.": "मिस्टर डॉक की आवाज़, थीम और भाषा बदलने के लिए सेटिंग्स पर टैप करें।",
        "Settings is open. Here you can change voice style, pace, energy, theme, and language.": "सेटिंग्स खुल गई हैं। यहाँ आप आवाज़ का स्टाइल, रफ़्तार, थीम और भाषा बदल सकते हैं।",
        "Tell me what you want to change here using your voice — tap the mic below to speak.": "यहाँ जो बदलना हो, नीचे माइक दबाकर बोलिए।",
        "Tap Settings first to open your voice controls.": "आवाज़ की सेटिंग्स खोलने के लिए पहले सेटिंग्स पर टैप करें।",
        "Tap Settings first.": "पहले सेटिंग्स पर टैप करें।",
        "Use this switch to turn automatic voice replies on or off.": "इस बटन से मिस्टर डॉक की आवाज़ चालू या बंद कर सकते हैं।",
        "Choose Spark, My Clone, or Calm for Mr.Doc's voice style here.": "यहाँ मिस्टर डॉक की आवाज़ का स्टाइल चुनें।",
        "Choose Soft, Balanced, or Energetic voice energy here.": "यहाँ आवाज़ का अंदाज़ चुनें — धीमा, संतुलित या जोशीला।",
        "Slide this control left or right to adjust speaking speed.": "बोलने की रफ़्तार कम या ज़्यादा करने के लिए इसे सरकाएँ।",
        "Tap Test voice here to hear a quick preview.": "आवाज़ कैसी लगती है, सुनने के लिए आवाज़ सुनें पर टैप करें।",
        "Switch between Light and Dark theme right here.": "यहाँ से लाइट या डार्क थीम चुनें।",
        "Choose your preferred language from this menu.": "इस लिस्ट से अपनी मनपसंद भाषा चुनें।",
        "Toggle this switch to turn larger reading text on or off.": "बड़े अक्षर चालू या बंद करने के लिए यह बटन दबाएँ।",
        "Tap Enable here to allow browser reminder notifications.": "ब्राउज़र अलर्ट चालू करने के लिए यहाँ टैप करें।",
        "Tap Open My Health here to manage your profile, ABHA card, or backups.": "प्रोफ़ाइल, आभा कार्ड और बैकअप के लिए मेरी सेहत खोलें पर टैप करें।",
        "Here is Sign out at the bottom of the sidebar. Tap it whenever you want to log out.": "लॉग आउट करने के लिए नीचे साइन आउट बटन पर टैप करें।",
        "Tap Recent chats here to view and switch between past conversations.": "पुरानी बातचीत देखने के लिए पुरानी चैट पर टैप करें।",
        "Tap this button to expand or collapse the sidebar labels.": "साइडबार छोटा या बड़ा करने के लिए इस बटन पर टैप करें।",
        "Tap the plus button right here in the chat bar to upload a report or take a photo.": "चैट में रिपोर्ट या फोटो भेजने के लिए प्लस बटन पर टैप करें।",
        "Tap this microphone button whenever you want to speak your message aloud.": "बोलकर मैसेज भेजने के लिए इस माइक बटन पर टैप करें।",
        "Tap Back to chat to return to the main conversation screen.": "चैट स्क्रीन पर लौटने के लिए चैट पर वापस टैप करें।",
        "Tap Tutorial to see where to upload reports, find your records, and use other health tools.": "रिपोर्ट अपलोड और बाकी सुविधाएँ देखने के लिए ट्यूटोरियल पर टैप करें।",
        "Tap View full record to hear the visit notes, medicine schedule, and follow-up explained in detail.": "डॉक्टर के नोट्स, दवाओं का समय और अगली जाँच विस्तार से सुनने के लिए यहाँ टैप करें।",
        "Use this box to ask about your reports, medicines, or other health questions.": "अपनी रिपोर्ट, दवाओं या सेहत से जुड़ा कोई भी सवाल यहाँ लिखें या बोलकर पूछें।",
        "Tap here to switch between English, Hindi, Telugu, and Tamil.": "यहाँ से आप अंग्रेज़ी, हिन्दी, तेलुगु या तमिल भाषा चुन सकते हैं।",
        "Tap the moon icon to switch to dark mode.": "डार्क मोड चालू करने के लिए चाँद वाले आइकन पर टैप करें।",
        "Dark mode is now turned on for easier viewing.": "आराम से पढ़ने के लिए डार्क मोड चालू हो गया है।",
        "Tap the sun icon to switch to light mode.": "लाइट मोड चालू करने के लिए सूरज वाले आइकन पर टैप करें।",
        "Light mode is now turned on.": "लाइट मोड चालू हो गया है।",
        "Tap New chat to return to a fresh conversation.": "नई बातचीत शुरू करने के लिए नई चैट पर टैप करें।",
        "You are now on the main chat screen. You can type or tap the microphone to ask me anything about your health.": "अब आप मुख्य चैट स्क्रीन पर हैं। टाइप करके या माइक दबाकर सेहत से जुड़ा कुछ भी पूछ सकते हैं।",
        "Tap Choose file to select your report. I will read it after you choose it.": "अपनी रिपोर्ट चुनने के लिए फ़ाइल चुनें पर टैप करें, फिर मैं उसे पढ़कर समझा दूँगा।",
        "Tap Take photo to open the camera and capture your report.": "कैमरे से रिपोर्ट की फोटो लेने के लिए फोटो लें पर टैप करें।",
        "Check the selected family member, then tap Add health report to choose their report.": "परिवार के सदस्य का नाम जाँचें और उनकी रिपोर्ट जोड़ें।",
        "Tap More to see extra health sections.": "बाकी सेक्शन देखने के लिए और पर टैप करें।",
        "Tap the menu button to open the sidebar.": "साइडबार खोलने के लिए मेन्यू बटन पर टैप करें।",

        // Sample prescription narration speeches (entry/prescription-demo.js)
        "This sample describes a shallow cut on the bottom of the right foot. The clinic note says the cut was cleaned and dressed, and a tetanus injection was already given. The prescription lists three tablets, an ointment, dressing instructions, and a follow-up after two days.": "इस सैंपल पर्चे में दाएँ पैर के तलवे पर लगे एक हल्के कट के बारे में लिखा है। क्लिनिक में घाव साफ करके पट्टी कर दी गई है और टिटनेस का इंजेक्शन भी पहले ही लगा दिया गया है। पर्चे में तीन गोलियाँ, एक मलहम, पट्टी की देखभाल और दो दिन बाद फिर दिखाने की सलाह दी गई है।",
        "First, why this visit happened. On 14 October at 6:45 PM, the patient stepped barefoot on a sharp blade, leaving a shallow 2.5 centimeter cut on the sole of the right foot with mild bleeding and no object left inside.": "पहला भाग — यह विज़िट क्यों हुई। 14 अक्टूबर की शाम करीब साढ़े छह बजे नंगे पैर चलने से तेज़ ब्लेड लग गया, जिससे दाएँ पैर के तलवे पर ढाई सेंटीमीटर का हल्का कट आया। थोड़ा खून निकला, लेकिन अंदर कुछ फँसा नहीं था।",
        "Second, what was already done at the clinic. The wound was cleaned and dressed, and a tetanus injection was already given there, so that is already completed.": "दूसरा भाग — क्लिनिक में क्या इलाज हो चुका है। घाव को अच्छी तरह साफ करके नई पट्टी बाँध दी गई है, और टिटनेस का टीका भी वहीं लग चुका है, इसलिए घर पर टीका दोहराने की ज़रूरत नहीं है।",
        "Third, the four medicines. Amoxiclav 625 mg and Zerodol-P are twice daily, morning and night after food, though Zerodol-P leaves strength blank. Pantocid 40 mg is one tablet before breakfast for five days. Mupirocin ointment is applied daily with the duration left blank.": "तीसरा भाग — लिखी गई चार दवाएँ। Amoxiclav 625 मिलीग्राम और Zerodol-P सुबह और रात खाने के बाद एक-एक गोली लेनी है — हालाँकि Zerodol-P की ताकत पर्चे में खाली छूटी है। Pantocid 40 मिलीग्राम रोज़ नाश्ते से पहले एक गोली पाँच दिन तक लेनी है। और Mupirocin मलहम रोज़ घाव पर लगाना है — इसके दिन पर्चे में खाली हैं।",
        "Fourth, home care and follow-up. Keep the foot raised, avoid putting weight on it, keep the dressing dry, and plan a review visit after two days.": "चौथा भाग — घर पर देखभाल और अगली जाँच। पैर को थोड़ा ऊँचा रखें और उस पर वज़न न डालें। पट्टी को सूखा रखें, और दो दिन बाद डॉक्टर को फिर दिखाएँ।",
        "Finally, before leaving the pharmacy, ask to confirm any blank strength or duration, and check who will change the dressing.": "आख़िरी ज़रूरी बात — मेडिकल स्टोर से निकलने से पहले, Zerodol-P की ताकत और मलहम कितने दिन लगाना है, यह ज़रूर पूछकर पक्का कर लें, और पट्टी कब व कौन बदलेगा यह भी जान लें।",
      };
      const HI_GUIDE_PHRASES = [
        [/^Tap Plus icon/i, "रिपोर्ट जोड़ने के लिए प्लस बटन पर टैप करें।"],
        [/^Click Medical records/i, "मेडिकल रिकॉर्ड सेक्शन पर टैप करें।"],
        [/^Tap Choose file/i, "फ़ाइल चुनने के लिए यहाँ टैप करें।"],
        [/^Tap Take photo/i, "फोटो लेने के लिए यहाँ टैप करें।"],
        [/^Tap Appointments/i, "अपॉइंटमेंट सेक्शन पर टैप करें।"],
        [/^Tap Timeline/i, "सेहत टाइमलाइन देखने के लिए यहाँ टैप करें।"],
        [/^Tap Full body check/i, "बॉडी चेक देखने के लिए यहाँ टैप करें।"],
        [/^Tap Health details/i, "सेहत की जानकारी देखने के लिए यहाँ टैप करें।"],
        [/^Tap My Family/i, "मेरा परिवार सेक्शन पर टैप करें।"],
        [/^Tap Family health records/i, "परिवार के रिकॉर्ड देखने के लिए यहाँ टैप करें।"],
        [/^Tap My Health/i, "अपनी प्रोफ़ाइल खोलने के लिए यहाँ टैप करें।"],
        [/^Tap Reminders/i, "रिमाइंडर देखने के लिए यहाँ टैप करें।"],
        [/^Tap My QR/i, "अपना हेल्थ क्यूआर कोड देखने के लिए यहाँ टैप करें।"],
        [/^Tap Tutorial/i, "ऐप ट्यूटोरियल शुरू करने के लिए यहाँ टैप करें।"],
        [/^Tap Health guidance/i, "स्वास्थ्य गाइड देखने के लिए यहाँ टैप करें।"],
        [/^Tap Settings/i, "सेटिंग्स खोलने के लिए यहाँ टैप करें।"],
        [/^Hi(?:,\s*([^!]+))?!\s*Welcome to Mr\.Doc\./i, (_, n) => `${n ? `नमस्ते ${n}! ` : "नमस्ते! "}मिस्टर डॉक में आपका स्वागत है। यहाँ आप अपनी रिपोर्ट सहेज सकते हैं और आसान भाषा में समझ सकते हैं।`],
      ];
      function shapeSpeechForClarity(text, lang) {
        let out = String(text || "").trim();
        if (!out) return "";
        out = out.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]+/gu, " ");
        if (lang === "hi") {
          const rules = [
            [/\bMr\.?\s*Doc\b/gi, "मिस्टर डॉक"],
            [/\b1-0-1\b/g, "सुबह और रात एक-एक गोली"],
            [/\b1-0-0\b/g, "सुबह एक गोली"],
            [/\b0-1-0\b/g, "दोपहर को एक गोली"],
            [/\b0-0-1\b/g, "रात को एक गोली"],
            [/\b1-1-1\b/g, "सुबह, दोपहर और रात एक-एक गोली"],
            [/\b1-1-0\b/g, "सुबह और दोपहर एक-एक गोली"],
            [/\b0-1-1\b/g, "दोपहर और रात एक-एक गोली"],
            [/\bOD\b/g, "दिन में एक बार"],
            [/\bBID\b|\bBD\b/g, "दिन में दो बार"],
            [/\bTID\b|\bTDS\b/g, "दिन में तीन बार"],
            [/\bSOS\b/g, "ज़रूरत पड़ने पर"],
            [/(\d)\s*mg\b/gi, "$1 मिलीग्राम"],
            [/(\d)\s*mcg\b/gi, "$1 माइक्रोग्राम"],
            [/(\d)\s*mL\b|(\d)\s*ml\b/gi, "$1 मिलीलीटर"],
            [/(\d)\s*cm\b/gi, "$1 सेंटीमीटर"],
            [/(\d)\s*%/g, "$1 प्रतिशत"],
            [/\bQR\b/g, "क्यूआर"],
            [/\bABHA\b/g, "आभा"],
            [/\b3D\b/g, "थ्री डी"],
            [/\bPDF\b/g, "पीडीएफ"],
            [/\bBP\b/g, "बीपी"],
            [/~(?=\d)/g, "लगभग "],
            [/\s*&\s*/g, " और "],
          ];
          for (const [re, target] of rules) out = out.replace(re, target);
        } else if (lang === "te") {
          out = out.replace(/\bMr\.?\s*Doc\b/gi, "మిస్టర్ డాక్");
        }
        return out.replace(/\s*[·•]\s*/g, ", ").replace(/\s+/g, " ").trim();
      }
      const TA_EXACT_SPEECH = {
        "Would you like a quick summary, the full details, or to ask a question?": "இந்த மருந்துச் சீட்டின் சுருக்கத்தைக் கேட்கவா, முழு விளக்கமா, அல்லது சந்தேகம் கேட்க வேண்டுமா?",
        "I see you have interrupted. What can I do for you?": "சொல்லுங்கள், நான் கேட்கிறேன். இப்போது என்ன உதவி வேண்டும்?",
        "I will show you the way. Follow the highlighted control.": "நான் வழிகாட்டுகிறேன். திரையில் ஒளிரும் பொத்தானைத் தட்டவும்.",
        "Tap Medical Records to continue.": "தொடர மருத்துவ பதிவுகள் என்பதைத் தட்டவும்.",
        "Here it is. Tap Print / PDF to save or download your record.": "உங்கள் பதிவைச் சேமிக்க அச்சிடு / PDF என்பதைத் தட்டவும்.",
        "Tap Medical Records first.": "முதலில் மருத்துவ பதிவுகள் என்பதைத் தட்டவும்.",
        "Tap Choose file to upload your medical report or prescription.": "அறிக்கை அல்லது மருந்துச் சீட்டைத் தேர்ந்தெடுக்க கோப்பைத் தேர்ந்தெடு என்பதைத் தட்டவும்.",
        "Tap Take photo to capture your report with the camera.": "கேமரா மூலம் படம் எடுக்க படம் எடுக்கவும் என்பதைத் தட்டவும்.",
        "Tap Medical Records to see your reports.": "உங்கள் அறிக்கைகளைப் பார்க்க மருத்துவ பதிவுகள் என்பதைத் தட்டவும்.",
        "Tap Appointments to view or plan your doctor visits.": "மருத்துவர் சந்திப்புகளைப் பார்க்க சந்திப்புகள் என்பதைத் தட்டவும்.",
        "Tap Health timeline to see your dated records and trends.": "உங்கள் உடல்நலக் காலவரிசையைப் பார்க்க இங்கே தட்டவும்.",
        "Tap Health details to review your summary and findings.": "உடல்நல விவரங்களைப் பார்க்க இங்கே தட்டவும்.",
        "Tap Family health records to view family profiles and reports.": "குடும்ப மருத்துவ பதிவுகளைப் பார்க்க இங்கே தட்டவும்.",
        "Tap My Health to open your profile menu.": "உங்கள் சுயவிவரத்தைத் திறக்க என் உடல்நலம் என்பதைத் தட்டவும்.",
        "Tap the bell icon to open your medicine reminders.": "மருந்து நினைவூட்டல்களைப் பார்க்க மணி சின்னத்தைத் தட்டவும்.",
        "Tap My QR to view and share your health profile QR code.": "உங்கள் QR குறியீட்டைப் பார்க்க என் QR என்பதைத் தட்டவும்.",
        "Tap Settings to customize Mr.Doc's voice, theme, language, and reading options.": "குரல், தீம் மற்றும் மொழியை மாற்ற அமைப்புகள் என்பதைத் தட்டவும்.",
        "Tap Tutorial to start the interactive walkthrough.": "வழிகாட்டியைத் தொடங்க வழிகாட்டி என்பதைத் தட்டவும்.",
        "Tap Tutorial to see where to upload reports, find your records, and use other health tools.": "அனைத்து பகுதிகளையும் பார்க்க வழிகாட்டி பொத்தானைத் தட்டவும்.",
        "Have any doubts about this prescription? Tap the mic here to speak your question aloud.": "இந்த மருந்துச் சீட்டைப் பற்றி சந்தேகம் இருந்தால், இங்கே மைக்கை அழுத்திப் பேசுங்கள்.",
        "Whenever you're ready, just tap that highlighted button — or ask me again anytime.": "நீங்கள் தயாரானதும் ஒளிரும் பொத்தானைத் தட்டவும், அல்லது மீண்டும் கேளுங்கள்.",
        "Your AI health companion. He listens, explains your reports simply, and speaks back clearly.": "நான் உங்கள் உடல்நலத் துணைவன் Mr.Doc. உங்கள் அறிக்கைகளை எளிய தமிழில் விளக்குவேன்.",
        "Ask about symptoms, medicines, or reports here, or pick a quick starter question to begin.": "இங்கே அறிகுறிகள், மருந்துகள் அல்லது அறிக்கைகள் பற்றி கேட்கலாம்.",
        "Tap + to preview and upload a prescription or lab report, or use the mic to ask by voice.": "அறிக்கை சேர்க்க + பொத்தானை அழுத்தவும், அல்லது மைக் மூலம் பேசவும்.",
        "Switch between New chat, Medical records, Health timeline, Health details, Family records, and Settings.": "புதிய உரையாடல், மருத்துவ பதிவுகள், காலவரிசை, விவரங்கள் மற்றும் அமைப்புகளுக்கு இங்கிருந்து செல்லலாம்.",
        "Search saved reports, add new records, or revisit the practice sample prescription anytime.": "சேமித்த அறிக்கைகளைத் தேடலாம், புதிய பதிவைச் சேர்க்கலாம் அல்லது மாதிரி சீட்டைப் பார்க்கலாம்.",
        "Use the top bar to switch language, open My QR, manage Appointments, or switch family profiles.": "மேல் பட்டையில் மொழி மாற்றலாம், என் QR மற்றும் சந்திப்புகளைப் பார்க்கலாம்.",
        "Try a sample prescription to see a realistic upload, concise summary cards, and read-along voice explanation.": "அனைத்தும் தயார்! மாதிரி மருந்துச் சீட்டைப் பார்க்கலாம் அல்லது உரையாடலில் கேள்வி கேட்கலாம்.",
        "This sample describes a shallow cut on the bottom of the right foot. The clinic note says the cut was cleaned and dressed, and a tetanus injection was already given. The prescription lists three tablets, an ointment, dressing instructions, and a follow-up after two days.": "இந்த மாதிரி சீட்டு வலது உள்ளங்காலில் ஏற்பட்ட சிறிய வெட்டுக் காயத்தைப் பற்றியது. மருத்துவமனையில் காயம் சுத்தம் செய்யப்பட்டு கட்டு போடப்பட்டு, டெட்டனஸ் ஊசியும் போடப்பட்டுள்ளது. மூன்று மாத்திரைகள், ஒரு களிம்பு மற்றும் இரண்டு நாட்கள் கழித்து மறுபரிசோதனை எழுதப்பட்டுள்ளது.",
        "First, why this visit happened. On 14 October at 6:45 PM, the patient stepped barefoot on a sharp blade, leaving a shallow 2.5 centimeter cut on the sole of the right foot with mild bleeding and no object left inside.": "முதலாவதாக, அக்டோபர் 14 மாலை 6:45 மணிக்கு செருப்பில்லாமல் கூர்மையான பிளேடில் மிதித்ததால் வலது உள்ளங்காலில் இரண்டரை சென்டிமீட்டர் சிறிய வெட்டுக் காயம் ஏற்பட்டது. உள்ளே எதுவும் சிக்கவில்லை.",
        "Second, what was already done at the clinic. The wound was cleaned and dressed, and a tetanus injection was already given there, so that is already completed.": "இரண்டாவதாக, கிளினிக்கில் காயம் சுத்தம் செய்யப்பட்டு கட்டு போடப்பட்டது, டெட்டனஸ் ஊசியும் அங்கே போடப்பட்டுவிட்டது.",
        "Third, the four medicines. Amoxiclav 625 mg and Zerodol-P are twice daily, morning and night after food, though Zerodol-P leaves strength blank. Pantocid 40 mg is one tablet before breakfast for five days. Mupirocin ointment is applied daily with the duration left blank.": "மூன்றாவதாக, நான்கு மருந்துகள். Amoxiclav 625 mg மற்றும் Zerodol-P காலை மற்றும் இரவு உணவுக்குப் பின் எடுக்க வேண்டும். Pantocid 40 mg காலை உணவுக்கு முன் ஐந்து நாட்கள் எடுக்க வேண்டும். Mupirocin களிம்பை தினமும் காயத்தின் மீது தடவ வேண்டும்.",
        "Fourth, home care and follow-up. Keep the foot raised, avoid putting weight on it, keep the dressing dry, and plan a review visit after two days.": "நான்காவதாக, காலை உயர்த்தி வைத்து அதன் மீது எடை வைக்காதீர்கள். கட்டை உலர வைத்து, இரண்டு நாட்களுக்குப் பிறகு மீண்டும் மருத்துவரைச் சந்திக்கவும்.",
        "Finally, before leaving the pharmacy, ask to confirm any blank strength or duration, and check who will change the dressing.": "இறுதியாக, மருந்துக் கடையில் Zerodol-P அளவு மற்றும் களிம்பு எத்தனை நாட்கள் போட வேண்டும் என்பதைக் கேட்டு உறுதிப்படுத்திக் கொள்ளுங்கள்.",
      };
      function localizeSpeechText(text) {
        const raw = String(text || "").trim();
        if (!raw) return raw;
        const lang = activeVoiceLang();
        if (lang === "te") {
          if (/[\u0C00-\u0C7F]/.test(raw)) return shapeSpeechForClarity(raw, "te");
          if (TE_EXACT_SPEECH[raw]) return shapeSpeechForClarity(TE_EXACT_SPEECH[raw], "te");
          for (const [re, out] of TE_GUIDE_PHRASES) {
            const m = raw.match(re);
            if (m) return shapeSpeechForClarity(typeof out === "function" ? out(...m) : out, "te");
          }
          return shapeSpeechForClarity(raw, "te");
        }
        if (lang === "hi") {
          if (HI_EXACT_SPEECH[raw]) return shapeSpeechForClarity(HI_EXACT_SPEECH[raw], "hi");
          for (const [re, out] of HI_GUIDE_PHRASES) {
            const m = raw.match(re);
            if (m) return shapeSpeechForClarity(typeof out === "function" ? out(...m) : out, "hi");
          }
          if (/[\u0900-\u097F]/.test(raw)) return shapeSpeechForClarity(raw, "hi");
          // Translate common mixed English guide prefixes inside composite strings cleanly.
          const translated = raw
            .replace(/^I couldn't find that button right now\.\s*/i, "अभी वह बटन स्क्रीन पर नहीं दिख रहा है। ")
            .replace(/\s+/g, " ")
            .trim();
          return shapeSpeechForClarity(translated, "hi");
        }
        if (lang === "ta") {
          if (TA_EXACT_SPEECH[raw]) return shapeSpeechForClarity(TA_EXACT_SPEECH[raw], "ta");
          if (/[\u0B80-\u0BFF]/.test(raw)) return shapeSpeechForClarity(raw, "ta");
          return shapeSpeechForClarity(raw, "ta");
        }
        return raw;
      }
      if (typeof window !== "undefined") window.MrDocLocalizeSpeech = localizeSpeechText;

      function cleanSpeechText(text) {
        const lang = activeVoiceLang();
        let raw = String(text || "").replace(/\r/g, "");
        if (lang === "hi") raw = raw.replace(/~\s*(?=\d)/g, "लगभग ");
        const cleaned = raw
          .replace(/[*_`#>~]/g, "")
          .replace(/^\s*[-•]\s+/gm, "")
          .replace(/(?<![.!?।:;,\n])\s*\n+/g, ". ")
          .replace(/\s+/g, " ")
          .trim();
        return shapeSpeechForClarity(cleaned, lang).slice(0, 1200);
      }

      function splitStreamFallbackChunks(clean) {
        const parts = clean.match(/[^.!?।]+[.!?।]*\s*/g) || [clean];
        const chunks = [];
        let buf = "";
        for (const raw of parts) {
          const piece = raw.trim();
          if (!piece) continue;
          const limit = chunks.length === 0 ? 110 : 240;
          if (buf && buf.length + piece.length + 1 > limit) {
            chunks.push(buf);
            buf = piece;
          } else {
            buf = buf ? `${buf} ${piece}` : piece;
          }
        }
        if (buf) chunks.push(buf);
        return chunks.length ? chunks : [clean];
      }

      function ensureVoiceFxContext() {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        if (!voiceFxCtx) {
          voiceFxCtx = new AudioCtx();
          const hp = voiceFxCtx.createBiquadFilter();
          hp.type = "highpass";
          hp.frequency.value = 85;
          const presence = voiceFxCtx.createBiquadFilter();
          presence.type = "peaking";
          presence.frequency.value = 2800;
          presence.Q.value = 0.9;
          presence.gain.value = 2.4;
          const comp = voiceFxCtx.createDynamicsCompressor();
          comp.threshold.value = -18;
          comp.knee.value = 12;
          comp.ratio.value = 3;
          comp.attack.value = 0.005;
          comp.release.value = 0.12;
          const analyser = voiceFxCtx.createAnalyser();
          analyser.fftSize = 64;
          const master = voiceFxCtx.createGain();
          master.gain.value = 1.05;
          hp.connect(presence);
          presence.connect(comp);
          comp.connect(analyser);
          analyser.connect(master);
          master.connect(voiceFxCtx.destination);
          voiceFxChain = { input: hp, analyser };
        }
        if (voiceFxCtx.state === "suspended") {
          voiceFxCtx.resume().catch(() => {});
        }
        return voiceFxCtx;
      }

      let fallbackGlowRaf = 0;
      let fallbackGlowBoost = 0;
      function ensureVoiceEdgeGlow() {
        if (!document.body) return null;
        let glow = document.getElementById("mrdoc-voice-edge-glow");
        if (!glow) {
          glow = document.createElement("div");
          glow.id = "mrdoc-voice-edge-glow";
          glow.className = "mrdoc-voice-edge-glow";
          glow.setAttribute("aria-hidden", "true");
          document.body.appendChild(glow);
        }
        return glow;
      }
      function setVoiceGlowLevel(level) {
        const val = Math.max(0, Math.min(1, Number(level) || 0)).toFixed(3);
        $("#sb")?.style.setProperty("--voice-level", val);
        document.documentElement?.style.setProperty("--voice-level", val);
      }
      function stopFallbackGlowPulse() {
        if (fallbackGlowRaf) {
          cancelAnimationFrame(fallbackGlowRaf);
          fallbackGlowRaf = 0;
        }
        fallbackGlowBoost = 0;
      }
      function startFallbackGlowPulse() {
        if (voiceMeterActive || fallbackGlowRaf) return;
        ensureVoiceEdgeGlow();
        const tick = (now) => {
          if (voiceMeterActive || (!speechActive && !prescriptionNarration)) {
            fallbackGlowRaf = 0;
            if (!voiceMeterActive) setVoiceGlowLevel(0);
            return;
          }
          fallbackGlowBoost *= 0.88;
          const wave = 0.34 + 0.22 * Math.sin(now * 0.0075) + 0.14 * Math.sin(now * 0.017) + fallbackGlowBoost;
          setVoiceGlowLevel(wave);
          fallbackGlowRaf = requestAnimationFrame(tick);
        };
        fallbackGlowRaf = requestAnimationFrame(tick);
      }

      function stopVoiceMeter() {
        voiceMeterActive = false;
        if (voiceMeterRaf) {
          cancelAnimationFrame(voiceMeterRaf);
          voiceMeterRaf = 0;
        }
        if (curAudioSrc) {
          try { curAudioSrc.disconnect(); } catch (_) {}
          curAudioSrc = null;
        }
        stopFallbackGlowPulse();
        setVoiceGlowLevel(0);
      }

      function attachVoiceMeterToAudio(el) {
        stopVoiceMeter();
        if (!el || !voiceFxCtx || !voiceFxChain || voiceFxCtx.state !== "running") return;
        try {
          ensureVoiceEdgeGlow();
          curAudioSrc = voiceFxCtx.createMediaElementSource(el);
          curAudioSrc.connect(voiceFxChain.input);
          const analyser = voiceFxChain.analyser;
          const buf = new Uint8Array(analyser.fftSize);
          voiceMeterActive = true;
          let smooth = 0;
          let lastMouth = "";
          let lastMouthAt = 0;
          const tick = (now) => {
            if (!voiceMeterActive || curAudio !== el) return;
            analyser.getByteTimeDomainData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i += 1) {
              const v = (buf[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / buf.length);
            const target = Math.min(1, rms * 4.5);
            smooth += (target - smooth) * 0.34;
            setVoiceGlowLevel(smooth);
            if (cur0 === "speak" && now - lastMouthAt >= 68) {
              const nextMouth = smooth < 0.055 ? "happy" : smooth < 0.19 ? "say_a" : smooth < 0.36 ? "say_b" : "say_c";
              if (nextMouth !== lastMouth) {
                showH(nextMouth);
                lastMouth = nextMouth;
                lastMouthAt = now;
              }
            }
            voiceMeterRaf = requestAnimationFrame(tick);
          };
          voiceMeterRaf = requestAnimationFrame(tick);
        } catch (_) {
          curAudioSrc = null;
          voiceMeterActive = false;
        }
      }

      function releaseCurObjectUrl() {
        if (curObjectUrl) {
          try { URL.revokeObjectURL(curObjectUrl); } catch (_) {}
          curObjectUrl = "";
        }
      }

      const speechShortLanguage = () => {
        const short = String(speechLanguage() || "").slice(0, 2).toLowerCase();
        return ["en", "hi", "te", "ta"].includes(short) ? short : S.lang;
      };

      const currentVoicePrefs = () => ({
        voiceStyle: S.voiceStyle || "spark",
        voiceEnergy: S.voiceEnergy || "energetic",
        voicePace: Number(S.voicePace) || (S.voiceStyle === "calm" ? 0.98 : 1.08),
      });

      const voiceCacheKey = (lang, clean) => {
        const p = currentVoicePrefs();
        return `v2::${lang}::${p.voiceStyle}::${p.voiceEnergy}::${p.voicePace}::${clean}`;
      };

      const TTS_CACHE_NAME = "mrdoc-tts-v2";
      async function cacheStorageKeyUrl(cacheKey) {
        try {
          if (!crypto?.subtle?.digest) return "";
          const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(cacheKey));
          const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
          return `${location.origin}/__tts_cache/${hex}.mp3`;
        } catch (_) {
          return "";
        }
      }
      async function readPersistentTtsBlob(cacheKey) {
        try {
          if (typeof caches === "undefined") return null;
          const url = await cacheStorageKeyUrl(cacheKey);
          if (!url) return null;
          const cache = await caches.open(TTS_CACHE_NAME);
          const match = await cache.match(url);
          if (!match) return null;
          const blob = await match.blob();
          return blob?.size ? blob : null;
        } catch (_) {
          return null;
        }
      }
      async function writePersistentTtsBlob(cacheKey, blob) {
        try {
          if (typeof caches === "undefined" || !blob?.size) return;
          const url = await cacheStorageKeyUrl(cacheKey);
          if (!url) return;
          const cache = await caches.open(TTS_CACHE_NAME);
          await cache.put(url, new Response(blob, { headers: { "Content-Type": blob.type || "audio/mpeg" } }));
        } catch (_) {}
      }

      async function fetchTtsAudio(text, signal) {
        const clean = cleanSpeechText(text);
        if (!clean) return "";
        const lang = speechShortLanguage();
        const prefs = currentVoicePrefs();
        const key = voiceCacheKey(lang, clean);
        if (ttsAudioCache.has(key)) return ttsAudioCache.get(key);
        try {
          const data = await requestJson(
            CONFIG.ttsEndpoint,
            { text: clean, language: lang, ...prefs },
            signal,
            15000,
          );
          const audio = data?.audio || "";
          if (audio) {
            if (ttsAudioCache.size >= 60) ttsAudioCache.delete(ttsAudioCache.keys().next().value);
            ttsAudioCache.set(key, audio);
          }
          return audio;
        } catch (_) {
          return "";
        }
      }

      async function fetchTtsStreamResponse(clean, signal) {
        const headers = {
          "Content-Type": "application/json",
          ...(window.mrdocCsrfToken ? { "X-CSRF-Token": window.mrdocCsrfToken } : {}),
        };
        const ctrl = typeof AbortController === "function" ? new AbortController() : null;
        const onAbort = () => ctrl?.abort();
        if (signal?.aborted) ctrl?.abort();
        signal?.addEventListener?.("abort", onAbort, { once: true });
        const timer = setTimeout(onAbort, 15000);
        try {
          return await (window.MrDocAccount?.fetch || fetch)(CONFIG.ttsStreamEndpoint, {
            method: "POST",
            credentials: "same-origin",
            headers,
            body: JSON.stringify({ text: clean, language: speechShortLanguage(), ...currentVoicePrefs() }),
            signal: ctrl ? ctrl.signal : signal,
          });
        } finally {
          clearTimeout(timer);
          signal?.removeEventListener?.("abort", onAbort);
        }
      }

      function getActionButtonMode() {
        if (busy) return "stop-request";
        const hasInput = Boolean($("#inp")?.value.trim());
        if ((speechActive || ttsPending) && !hasInput) return "stop-speech";
        return "send";
      }

      let syncSettingsUI = () => {};

      function updateSpeechUI() {
        const go = $("#go");
        if (go) {
          const mode = getActionButtonMode();
          go.dataset.mode = mode;
          go.disabled = false;
          go.setAttribute(
            "aria-label",
            mode === "stop-request"
              ? "Stop generating reply"
              : mode === "stop-speech"
                ? "Stop Mr.Doc voice"
                : "Send message",
          );
          go.title =
            mode === "stop-request"
              ? "Stop reply"
              : mode === "stop-speech"
                ? "Stop voice"
                : "Send";
        }
        const voiceState = busy
          ? "thinking"
          : ttsPending
            ? "preparing"
            : speechActive
              ? "speaking"
              : !voice
                ? "muted"
                : "ready";
        const sbEl = $("#sb");
        if (sbEl) sbEl.dataset.voiceState = voiceState;
        const isSpeakingNow = Boolean((speechActive && !ttsPending) || prescriptionNarration);
        if (isSpeakingNow) {
          ensureVoiceEdgeGlow();
          if (!voiceMeterActive) startFallbackGlowPulse();
        } else {
          stopFallbackGlowPulse();
        }
        document.body?.classList.toggle("is-voice-speaking", isSpeakingNow);
        if (!prescriptionNarration && typeof window !== "undefined") {
          window.MrDocAssistant?.setVoiceState?.({
            speaking: activePage !== "chat" && Boolean(speechActive || ttsPending),
            label: ttsPending ? "Preparing voice" : "Reading aloud",
            onStop: stopSpeech,
          });
        }
        syncBubbleVoiceStates();
        syncSettingsUI();
      }

      function stopSpeech() {
        if (curTtsAbort) {
          curTtsAbort.abort();
          curTtsAbort = null;
        }
        stopVoiceMeter();
        if (curAudio) {
          curAudio.pause();
          curAudio.onended = curAudio.onerror = curAudio.onplaying = null;
          curAudio = null;
        }
        releaseCurObjectUrl();
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        if (speechDone) speechDone();
        speechDone = null;
        speechActive = false;
        ttsPending = false;
        activeSpeechBubble = null;
        window._curUtt = null;
        updateSpeechUI();
        if (!busy && !uploading) setExp("happy");
      }

      function speakText(text, audio = "", allowBrowserVoice = true, options = {}) {
        stopSpeech();
        if (!audio) text = localizeSpeechText(text);
        if (!audio && !allowBrowserVoice) {
          notify(
            "Mr.Doc's fixed voice is temporarily unavailable. You can still read the reply.",
            true,
          );
          return Promise.resolve();
        }
        if (!audio && !text && !("speechSynthesis" in window)) {
          notify("Speech is unavailable in this browser.", true);
          return Promise.resolve();
        }
        const clean = cleanSpeechText(text);
        if (!audio && !clean) return Promise.resolve();

        activeSpeechBubble = options.bubbleEl || null;
        speechActive = true;
        ttsPending = !audio;
        updateSpeechUI();
        if (ttsPending && !busy && !uploading && !document.body.classList.contains("voice-active")) {
          setExp("look");
        }

        return new Promise((resolve) => {
          let finished = false;
          let speakPoseStarted = false;
          const timer = setTimeout(
            finish,
            Math.min(180000, Math.max(12000, text.length * 140)),
          );
          function activateSpeakPose() {
            if (finished || speechDone !== finish || speakPoseStarted) return;
            speakPoseStarted = true;
            ttsPending = false;
            updateSpeechUI();
            window.MrDocStage?.speak(text);
            setExp("speak");
            options.onStart?.();
          }
          function finish() {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            if (speechDone === finish) {
              if (curTtsAbort) {
                curTtsAbort.abort();
                curTtsAbort = null;
              }
              stopVoiceMeter();
              if (curAudio) {
                curAudio.onended = curAudio.onerror = curAudio.onplaying = curAudio.ontimeupdate = null;
                curAudio.pause();
              }
              curAudio = null;
              releaseCurObjectUrl();
              speechDone = null;
              speechActive = false;
              ttsPending = false;
              activeSpeechBubble = null;
              window._curUtt = null;
              if ("speechSynthesis" in window) window.speechSynthesis.cancel();
              updateSpeechUI();
              if (!busy && !uploading) setExp("happy");
            }
            resolve();
          }
          speechDone = finish;

          const startBrowserFallback = () => {
            if (finished || speechDone !== finish) return;
            if (!("speechSynthesis" in window)) {
              finish();
              notify("Speech is unavailable in this browser.", true);
              return;
            }
            const utterance = new SpeechSynthesisUtterance(clean || text);
            utterance.lang = speechLanguage();
            utterance.rate = currentVoicePrefs().voicePace;
            const matchingVoice = speechSynthesis
              .getVoices()
              .find((v) => v.lang.toLowerCase().startsWith(speechShortLanguage()));
            if (matchingVoice) utterance.voice = matchingVoice;
            window._curUtt = utterance;
            utterance.onstart = activateSpeakPose;
            utterance.onboundary = (event) => {
              if (!finished && speechDone === finish && (event.name === "word" || Number.isFinite(event.charIndex))) {
                fallbackGlowBoost = 0.34;
                const len = Math.max(1, (clean || text).length);
                options.onProgress?.(Math.min(1, Math.max(0, event.charIndex / len)));
              }
            };
            utterance.onend = finish;
            utterance.onerror = () => {
              const current = speechDone === finish;
              finish();
              if (current)
                notify("Speech could not be played in this language.", true);
            };
            speechSynthesis.speak(utterance);
            // Some browsers omit onstart in headless/quiet modes; arm pose shortly after speak begins.
            setTimeout(() => {
              if (!finished && speechDone === finish && !speakPoseStarted) activateSpeakPose();
            }, 120);
          };

          const playAudioUrl = (src, revokeOnEnd = false) => {
            if (finished || speechDone !== finish) {
              if (revokeOnEnd) try { URL.revokeObjectURL(src); } catch (_) {}
              return;
            }
            releaseCurObjectUrl();
            if (revokeOnEnd) curObjectUrl = src;
            const el = new Audio(src);
            curAudio = el;
            attachVoiceMeterToAudio(el);
            el.onplaying = activateSpeakPose;
            el.ontimeupdate = () => {
              if (!finished && curAudio === el && Number.isFinite(el.duration) && el.duration > 0) {
                options.onProgress?.(Math.min(1, Math.max(0, el.currentTime / el.duration)));
              }
            };
            el.onended = finish;
            el.onerror = () => {
              if (!speakPoseStarted && text && allowBrowserVoice) {
                startBrowserFallback();
                return;
              }
              finish();
              notify("Audio could not be played.", true);
            };
            el.play().then(() => {
              if (!speakPoseStarted && !el.paused) activateSpeakPose();
            }).catch(() => {
              if (!speakPoseStarted && text && allowBrowserVoice) {
                startBrowserFallback();
                return;
              }
              finish();
              notify(
                "Audio could not start. You can still read the reply.",
                true,
              );
            });
          };

          const startPlayback = (resolvedAudio) => {
            if (finished || speechDone !== finish) return;
            if (resolvedAudio) {
              playAudioUrl("data:audio/wav;base64," + resolvedAudio, false);
              return;
            }
            startBrowserFallback();
          };

          const startStreamedOrFallback = async () => {
            const cacheKey = voiceCacheKey(speechShortLanguage(), clean);
            const cachedBlob = ttsBlobCache.get(cacheKey) || await readPersistentTtsBlob(cacheKey);
            if (finished || speechDone !== finish) return;
            if (cachedBlob) {
              if (!ttsBlobCache.has(cacheKey)) {
                if (ttsBlobCache.size >= 40) ttsBlobCache.delete(ttsBlobCache.keys().next().value);
                ttsBlobCache.set(cacheKey, cachedBlob);
              }
              playAudioUrl(URL.createObjectURL(cachedBlob), true);
              return;
            }

            const abortCtrl = new AbortController();
            curTtsAbort = abortCtrl;

            try {
              const canMse = Boolean(
                window.MediaSource &&
                typeof MediaSource.isTypeSupported === "function" &&
                MediaSource.isTypeSupported("audio/mpeg"),
              );
              if (canMse) {
                const resp = await fetchTtsStreamResponse(clean, abortCtrl.signal);
                if (finished || speechDone !== finish) return;
                if (resp.ok && resp.body) {
                  const contentType = resp.headers.get("Content-Type") || "";
                  if (contentType.includes("audio/")) {
                    const reader = resp.body.getReader();
                    const ms = new MediaSource();
                    const msUrl = URL.createObjectURL(ms);
                    releaseCurObjectUrl();
                    curObjectUrl = msUrl;
                    const el = new Audio(msUrl);
                    curAudio = el;
                    attachVoiceMeterToAudio(el);

                    const collected = [];
                    const queue = [];
                    let sb = null;
                    let streamDone = false;
                    let startedPlay = false;
                    let fellBack = false;

                    const fallbackAfterMseError = async () => {
                      if (fellBack || finished || speechDone !== finish) return;
                      fellBack = true;
                      stopVoiceMeter();
                      curAudio = null;
                      while (!streamDone) {
                        try {
                          const { value, done } = await reader.read();
                          if (done) break;
                          if (value?.byteLength) collected.push(value);
                        } catch (_) { break; }
                      }
                      if (finished || speechDone !== finish) return;
                      if (collected.length) {
                        const blob = new Blob(collected, { type: "audio/mpeg" });
                        playAudioUrl(URL.createObjectURL(blob), true);
                      } else {
                        const fetched = await fetchTtsAudio(text, abortCtrl.signal);
                        if (!finished && speechDone === finish) startPlayback(fetched);
                      }
                    };

                    el.onplaying = activateSpeakPose;
                    el.onended = finish;
                    el.onerror = () => {
                      if (!speakPoseStarted) fallbackAfterMseError();
                      else finish();
                    };

                    const pump = () => {
                      if (!sb || sb.updating || ms.readyState !== "open" || fellBack) return;
                      if (queue.length) {
                        try {
                          sb.appendBuffer(queue.shift());
                        } catch (_) {
                          fallbackAfterMseError();
                        }
                      } else if (streamDone) {
                        try { ms.endOfStream(); } catch (_) {}
                      }
                    };

                    ms.addEventListener("sourceopen", () => {
                      if (finished || speechDone !== finish || fellBack) return;
                      try {
                        sb = ms.addSourceBuffer("audio/mpeg");
                      } catch (_) {
                        fallbackAfterMseError();
                        return;
                      }
                      sb.addEventListener("updateend", () => {
                        if (finished || speechDone !== finish || fellBack) return;
                        if (!startedPlay) {
                          startedPlay = true;
                          el.play().then(() => {
                            if (!speakPoseStarted && !el.paused) activateSpeakPose();
                          }).catch(() => fallbackAfterMseError());
                        }
                        pump();
                      });
                      pump();
                    }, { once: true });

                    while (true) {
                      const { value, done } = await reader.read();
                      if (finished || speechDone !== finish || fellBack) {
                        reader.cancel().catch(() => {});
                        return;
                      }
                      if (value?.byteLength) {
                        collected.push(value);
                        queue.push(value);
                        pump();
                      }
                      if (done) {
                        streamDone = true;
                        pump();
                        if (collected.length) {
                          const fullBlob = new Blob(collected, { type: "audio/mpeg" });
                          if (ttsBlobCache.size >= 40) ttsBlobCache.delete(ttsBlobCache.keys().next().value);
                          ttsBlobCache.set(cacheKey, fullBlob);
                          void writePersistentTtsBlob(cacheKey, fullBlob);
                        }
                        if (curTtsAbort === abortCtrl) curTtsAbort = null;
                        break;
                      }
                    }
                    return;
                  }
                }
              } else {
                // Non-MSE browsers: stream sentence-by-sentence in parallel MP3 blobs.
                const parts = splitStreamFallbackChunks(clean);
                const pendingBlobs = parts.map((part) =>
                  fetchTtsStreamResponse(part, abortCtrl.signal)
                    .then((r) => (r.ok ? r.blob() : null))
                    .catch(() => null),
                );
                for (const blobPromise of pendingBlobs) {
                  if (finished || speechDone !== finish) return;
                  const blob = await blobPromise;
                  if (finished || speechDone !== finish) return;
                  if (!blob || !blob.size) {
                    if (!speakPoseStarted) break;
                    continue;
                  }
                  await new Promise((chunkDone) => {
                    const url = URL.createObjectURL(blob);
                    releaseCurObjectUrl();
                    curObjectUrl = url;
                    const el = new Audio(url);
                    curAudio = el;
                    attachVoiceMeterToAudio(el);
                    el.onplaying = activateSpeakPose;
                    el.onended = () => {
                      stopVoiceMeter();
                      chunkDone();
                    };
                    el.onerror = () => {
                      stopVoiceMeter();
                      chunkDone();
                    };
                    el.play().then(() => {
                      if (!speakPoseStarted && !el.paused) activateSpeakPose();
                    }).catch(() => chunkDone());
                  });
                }
                if (speakPoseStarted) {
                  finish();
                  return;
                }
              }
            } catch (err) {
              if (err?.name === "AbortError" || finished || speechDone !== finish) return;
            }

            // Fallback to JSON /api/tts or browser speechSynthesis.
            const fetchedAudio = await fetchTtsAudio(text, abortCtrl.signal);
            if (curTtsAbort === abortCtrl) curTtsAbort = null;
            if (!finished && speechDone === finish) {
              startPlayback(fetchedAudio);
            }
          };

          if (audio || !text) {
            startPlayback(audio);
          } else {
            startStreamedOrFallback();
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

      let guideCloseVoiceOverlay = () => {};
      const guideEngine = window.MrDocGuideEngine?.useGuide({
        speak: (text) => voice ? speakText(text, "", true) : Promise.resolve(),
        stopSpeech,
        setExp,
        notifyMissing: (message) => {
          const chat = cur() || newChat();
          chat.msgs.push({ role: "assistant", text: message });
          save();
          if (activePage === "chat") bubble("assistant", message);
          else notify(message);
          if (voice) speakText(message, "", true);
        },
        isVoiceOverlayOpen: () => Boolean($("#voice-recording-overlay") && !$("#voice-recording-overlay").hidden),
        closeVoiceOverlay: () => guideCloseVoiceOverlay(),
        isDrawerOpenForSidebarTarget: () =>
          document.body.classList.contains("sidebar-persistent")
            ? window.innerWidth >= 640 || document.body.classList.contains("sidebar-expanded")
            : Boolean($("#drawer")?.classList.contains("open")),
      });
      if (guideEngine) {
        window.MrDocGuide = guideEngine;
        const initialGuide = new URLSearchParams(location.search).get("guide");
        if (initialGuide && window.MrDocGuides?.GUIDES?.[initialGuide]) {
          setTimeout(() => guideEngine.startGuide(initialGuide), 350);
        }
      }

      function voiceEditableForm() {
        const candidates = [
          ["#ocr-review-overlay:not([hidden])", "#ocr-review-save", "mrdoc:record-reviewed"],
          ["#mh-profile-edit:not([hidden])", "#btn-save-prof", "mrdoc:profile-saved"],
          ["#appointment-form", "#btn-save-appointment", "mrdoc:appointment-saved"],
          ["#family-selection-step", "#confirm-family-selection", "mrdoc:family-saved"],
        ];
        for (const [selector,target,event] of candidates) {
          const container=document.querySelector(selector); if(!container || !container.getBoundingClientRect().height || !container.closest('.page-view.active, #ocr-review-overlay'))continue;
          const fields=[...container.querySelectorAll('input:not([type="file"]):not([type="checkbox"]):not([type="hidden"]), textarea, select')].filter(el => el.getBoundingClientRect().height>0).map((el,i) => {
            el.dataset.voiceField=el.dataset.voiceField || `field-${++voiceGuideSequence}`;
            const label=el.labels?.[0];const text=label ? [...label.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim() : '';
            const section=el.closest('.ocr-uncertain-item')?.querySelector('h3')?.textContent || '';
            return {key:String(i+1),label:[section,text||el.name||el.id||'Field '+(i+1)].filter(Boolean).join(' · '),selector:`[data-voice-field="${el.dataset.voiceField}"]`,type:el.type,min:el.min,max:el.max,maxLength:el.maxLength,required:el.required,options:el.tagName==='SELECT'?[...el.options].filter(o=>o.value).map(o=>({value:o.value,label:o.textContent.trim()})):[]};
          });
          return {fields,target,event};
        }
        return null;
      }
      function voiceActionContext() {
        const records = [...personalRecords()].filter(r => !isUnavailable(r)).sort((a,b) => (b.date || "").localeCompare(a.date || ""));
        return {
          familyRole:S.familyRole, form:voiceEditableForm(),
          records:records.map(r => ({id:r.id,label:[r.title || r.recordType || "Report",r.date].filter(Boolean).join(" · ")})),
          members:S.familyMembers.map(m => ({id:m.id,label:`${m.name || m.relation} (${m.relation})`})),
          appointments:[...S.appointments].filter(a => !a.date || a.date >= new Date().toLocaleDateString("en-CA")).sort((a,b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)).map(a => ({id:a.id,label:[a.facility || "Appointment",a.date,a.time].join(" · ")})),
          medicines:records.flatMap(r => r.medicinesConfirmed ? (r.medicines || []).flatMap((m,i) => m.userVerified && !m.needsReview && m.name && m.name.toLowerCase() !== "illegible" ? [{recordId:r.id,medicineIndex:i,label:[m.name,m.strength || m.dosage,r.date].filter(Boolean).join(" · ")}] : []) : []),
          careSuggestions:records.filter(r => !isDemo(r)).flatMap(r => (currentRecordTranslation(r, S.lang)?.selfCareTips || r.selfCareTips || []).map(message => ({recordId:r.id,message,label:message})))
        };
      }
      const voiceActions = window.MrDocVoiceActions?.create({getContext:voiceActionContext});
      let pendingVoiceFamily = null;
      let voiceGuideSequence = 0;
      function routeVoiceTask(text) {
        if (voiceTasks?.isActive()) {
          const explicitSwitch = /^(?:please )?(?:where|how|show|open|go to|take me|navigate|edit (?:my )?profile|add (?:my )?(?:mother|father|son|daughter|family)|fill abha|set (?:a )?(?:medicine|care)|cancel|close (?:it|voice chat))/i.test(String(text || "").trim());
          if (!explicitSwitch) {
            const taskReply = voiceTasks.handle(text);
            if (taskReply) return taskReply;
          }
        }
        const action = voiceActions?.handle(text);
        if (action) { voiceTasks?.reset(); return action; }
        return voiceTasks?.handle(text);
      }
      function voiceField(selector, value, events = true) {
        const field = document.querySelector(selector); if (!field) return false;
        field.value = value;
        if (events) { field.dispatchEvent(new Event("input", {bubbles:true})); field.dispatchEvent(new Event("change", {bubbles:true})); }
        return true;
      }
      function guideVoiceControl(selector, say, completeEvent = "") {
        setTimeout(() => {
          const target = document.querySelector(selector);
          if (!target) { notify("That control is not available on this screen yet. Please check the required details.", true); return; }
          target.closest("details")?.setAttribute("open", "");
          target.dataset.guideId = target.dataset.guideId || `voice-control-${++voiceGuideSequence}`;
          window.MrDocGuides.GUIDES.voiceTaskReview = [{targetId:target.dataset.guideId,say,autoClick:false,keepUntilAction:true,reviewMode:true,validateForm:true,completeEvent:completeEvent || undefined,final:true}];
          guideEngine?.startGuide("voiceTaskReview");
        }, 380);
      }
      function applyVoiceFamilyDraft(v) {
        familyInlineEditorOpen = true;
        if (!S.familyRole) S.familyRole = v.selfRole || "custom";
        switchPage("family-records");
        if (v.relation === "custom") {
          document.querySelector("#toggle-custom-family")?.click();
          const form = document.querySelector("#family-custom-form");
          if (form) { voiceField('#family-custom-form [name="name"]', v.name); voiceField('#family-custom-form [name="age"]', v.age); form.requestSubmit(); }
        } else {
          const pick = document.querySelector(`[data-family-pick="${v.relation}"]`);
          if (pick?.getAttribute("aria-pressed") !== "true") pick?.click();
          voiceField(`[data-family-draft="${v.relation}"] [data-family-name]`, v.name);
          voiceField(`[data-family-draft="${v.relation}"] [data-family-age]`, v.age);
        }
        guideVoiceControl("#confirm-family-selection", "Your family member's details are filled in. Review them and tap Save family to finish.", "mrdoc:family-saved");
      }
      document.addEventListener("mrdoc:family-self-saved", () => {
        const draft = pendingVoiceFamily; pendingVoiceFamily = null;
        if (draft) setTimeout(() => applyVoiceFamilyDraft(draft), 200);
      });
      function prepareProfileFieldGuide(field, label = "") {
        const fieldsMap = window.MrDocVoiceActions?.profileFields || {};
        if (!Object.prototype.hasOwnProperty.call(fieldsMap, field)) return false;
        const fieldLabel = label || fieldsMap[field] || field;
        // Profile fields mount on navigation; use stable guide IDs already generated by that view.
        window.MrDocGuides.GUIDES.editProfileField = [
          ...(activePage === "me" ? [] : [
            { targetId: "nav-my-health", say: "Open My Health to find your personal details." },
            { targetId: "menu-my-profile", route: "me", say: "Choose My profile." },
          ]),
          ...(activePage === "me" && !document.querySelector("#mh-profile-edit")?.hidden ? [] : [{ targetId: "btn-edit-profile", say: `Tap Edit to change your ${fieldLabel}.` }]),
          { targetId: `profile-field-${field}`, say: `Change your ${fieldLabel} here. When you are ready, tap Save Profile above the form. Your changes are not saved yet.`, advanceEvent: "change", autoClick: false, keepUntilAction: true, reviewMode: true },
          { targetId: "btn-save-profile", say: "Review your change, then tap Save Profile to finish.", autoClick: false, keepUntilAction: true, reviewMode: true, completeEvent: "mrdoc:profile-saved", final: true },
        ];
        return true;
      }
      function performVoiceAction(task) {
        const v = task.values || {};
        const manual = (selector, say, event) => { task.guided=true; guideVoiceControl(selector,say,event); return say; };
        if (task.action === "message") return task.reply;
        if (task.action === "guide") {
          task.guided=true;
          if (v.guideId === "editProfileField") prepareProfileFieldGuide(v.field, v.label);
          setTimeout(() => guideEngine?.startGuide(v.guideId),250);
          return task.reply;
        }
        if (task.action === "close") { guideEngine?.cancel(); ["appointment-guide-overlay","reminders-overlay","medicine-reminder-setup-overlay","health-qr-overlay"].forEach(id => { const modal=document.getElementById(id); if(modal)modal.hidden=true; }); return task.reply; }
        if (task.action === "navigate") { pendingVoiceFamily=null; guideEngine?.cancel(); switchPage(v.page); return task.reply; }
        if (task.action === "theme") { document.querySelector(v.theme === "dark" ? "#theme-dark" : "#theme-light")?.click(); return task.reply; }
        if (task.action === "language") {
          const nextLang = ["en", "hi", "te", "ta"].includes(v.language) ? v.language : "en";
          if (typeof setInterfaceAndVoiceLanguage === "function") {
            void setInterfaceAndVoiceLanguage(nextLang);
          } else {
            S.lang = nextLang;
            S.voiceLang = nextLang;
            assistantSpeechLanguage = ({ en: "en-IN", hi: "hi-IN", te: "te-IN", ta: "ta-IN" })[nextLang] || "";
            save();
            updateLangUI();
            updateSpeechUI();
          }
          const switchedMsg = {
            te: "ఇకపై నేను మీతో తెలుగులో మాట్లాడతాను. స్క్రీన్ కూడా తెలుగులోకి మార్చబడింది.",
            hi: "अब मैं आपसे हिंदी में बात करूँगा। स्क्रीन भी हिंदी में बदल दी गई है।",
            ta: "இனி நான் உங்களுடன் தமிழில் பேசுவேன். திரையும் தமிழுக்கு மாற்றப்பட்டுள்ளது.",
            en: "Got it! Both voice and screen are now in English.",
          }[nextLang];
          return switchedMsg || task.reply;
        }
        if (task.action === "reader") { switchPage("me"); if (S.readerMode !== v.enabled) document.querySelector("#reader-mode")?.click(); return task.reply; }
        if (task.action === "formDraft") {
          Object.entries(v.changes).forEach(([selector,value]) => voiceField(selector,value));
          return manual(v.target,"Your changes are filled in. Check them carefully against the original information, then use the highlighted Save control.",v.event);
        }
        if (task.action === "notifications") { switchPage("me"); return manual("#enable-notifications","Tap Enable notifications, then choose whether to allow them in your browser."); }
        if (task.action === "watch") { switchPage("me"); return "Wearable provider sync is coming soon and is not active in this version yet."; }
        if (task.action === "reviewReport") { const record=S.records.find(r=>r.id===v.id);if(!record)return "That report is no longer available.";S.curRecord=record.id;switchPage("records");openOcrReview(record);return "The report review is open. Compare the original, then say fill this form to correct fields by voice. Save corrections only after checking them."; }
        if (task.action === "profileDraft") {
          switchPage("me"); document.querySelector("#mh-profile-edit").hidden=false;
          Object.entries(v).forEach(([key,value]) => voiceField(`#prof-${key}`,value,false));
          return manual("#btn-save-prof","Your profile changes are filled in. Review them and tap Save Profile to finish.","mrdoc:profile-saved");
        }
        if (task.action === "familyDraft") { task.guided=true; applyVoiceFamilyDraft(v); return task.reply; }
        if (task.action === "reminderDraft") {
          if (v.type === "care") openCareReminderSetup(v.recordId,v.message); else openMedicineReminderSetup(v.recordId,v.medicineIndex);
          if (document.querySelector("#medicine-reminder-setup-overlay").hidden) return "Please review and confirm the source report first.";
          setupReminderTimeChoices(v.time); voiceField("#medicine-reminder-repeat",v.days.length?"weekly":"daily");
          document.querySelectorAll('#medicine-reminder-days input').forEach(el => { el.checked=v.days.includes(Number(el.value)); });
          return manual("#save-medicine-reminder","The reminder is filled in with the time and repeat days you chose. Review it and tap Save reminder.","mrdoc:reminder-saved");
        }
        if (task.action === "abhaDraft" || task.action === "scanAbha") {
          switchPage("me"); document.querySelector("#abha-number")?.closest("details")?.setAttribute("open", "");
          if (task.action === "scanAbha") return manual("#scan-abha","Tap Scan card photo to choose your card image. Then check the details before saving.");
          voiceField("#abha-number",v.number); voiceField("#abha-address",v.address);
          return manual("#save-abha","Check the card number and address against your card, then tap Save card details. This only stores the details in Mr.Doc.","mrdoc:abha-saved");
        }
        if (task.action === "reminders") { document.querySelector("#reminders-button")?.click(); return task.reply; }
        if (task.action === "qr") { openHealthQr(); return task.reply; }
        if (task.action === "tutorial") { window.startTour?.(true); return "The tutorial is open."; }
        if (["backup","import"].includes(task.action)) { switchPage("me"); return manual(task.action === "backup" ? "#download-health" : "#import-health",task.action === "backup" ? "Tap Download health backup to save your health file." : "Tap Import health file and choose the file. Review the import confirmation before accepting."); }
        if (["upload","camera"].includes(task.action)) { switchPage("records"); return manual(task.action === "upload" ? "#browse-record" : "#take-record",task.action === "upload" ? "Tap Choose file to select your report. I will read it after you choose it." : "Tap Take photo to open the camera and capture your report."); }
        if (task.action === "familyUpload") { S.familySelectedMemberId=v.id; switchPage("family-records"); return manual('label[for="family-report-file"]',"Check the selected family member, then tap Add health report to choose their report."); }
        if (["readReport","selectReport","printReport"].includes(task.action)) {
          const record=S.records.find(r=>r.id===v.id); if(!record)return "That report is no longer available.";
          S.curRecord=record.id; switchPage("records");
          if(task.action === "printReport")return manual("#print-record","Check the selected report, then tap Print / PDF to export it.");
          return task.action === "readReport" ? String(currentRecordTranslation(record, S.lang)?.summary || record.summary || "This report has no readable summary.") : "Your selected report is open. You can ask me about it.";
        }
        if (task.action === "visitGuide") { switchPage("appointments"); document.querySelector(`[data-visit-guide="${CSS.escape(v.id)}"]`)?.click(); return "Your visit guide is open. You can say next page, previous page, or more questions."; }
        if (["nextQuestions","previousQuestions","moreQuestions"].includes(task.action)) {
          const overlay=document.querySelector("#appointment-guide-overlay");
          if(!overlay || overlay.hidden)return "Open a saved appointment's visit guide first. Say prepare doctor questions.";
          const button=overlay.querySelector(task.action === "nextQuestions"?"#guide-next-page":task.action === "previousQuestions"?"#guide-prev-page":"#guide-more-btn");
          if(button.disabled)return task.action === "moreQuestions" ? "Questions are already being generated." : "There is no page in that direction.";
          button.click();return task.action === "moreQuestions" ? "I am generating a new set of questions." : "Showing the question page.";
        }
        return "That action is not available on this screen.";
      }
      function focusFieldWithGuide(selector, say) {
        setTimeout(() => {
          const field = document.querySelector(selector);
          if (!field) return;
          field.closest("details")?.setAttribute("open", "");
          field.classList.remove("motion-shake");
          void field.offsetWidth;
          field.classList.add("motion-shake");
          setTimeout(() => field.classList.remove("motion-shake"), 420);
          field.dataset.guideId = field.dataset.guideId || `voice-field-${++voiceGuideSequence}`;
          window.MrDocGuides.GUIDES.voiceFieldFix = [{ targetId: field.dataset.guideId, say, autoClick: false, final: true }];
          guideEngine?.startGuide("voiceFieldFix");
        }, 320);
      }

      const voiceTasks = window.MrDocVoiceTasks?.create();
      function executeVoiceTask(task) {
        if (task.type === "action") return performVoiceAction(task);
        if (task.type === "ask") {
          if (task.focusSelector) {
            task.guided = true;
            focusFieldWithGuide(task.focusSelector, task.reply);
          }
          return task.reply;
        }
        if (task.type === "navigate") { switchPage(task.page); return task.reply; }
        if (["draft","ready","exit"].includes(task.type)) {
          applyAppointmentDraft(task.draft, { voiceTask: true });
          if (task.type === "draft" && task.focusField) {
            task.guided = true;
            focusFieldWithGuide(`#appointment-form [name="${task.focusField}"]`, task.reply);
          }
          return task.reply;
        }
        if (task.type === "cancel") { voiceTasks?.reset(); switchPage("appointments"); }
        return task.reply;
      }
      let assistantChoices = [], assistantOutcomes = [], assistantControls = [], visibleAssistantDraftId = "";
      let assistantUi;
      function resetAssistantTransientUi() {
        assistantChoices = [];
        assistantOutcomes = [];
        assistantControls = [];
        visibleAssistantDraftId = "";
        assistantUi?.hide?.();
        renderAssistantWorkspace();
      }
      const currentAssistantState = () => {
        const chat = cur();
        if (!chat) return { version: 1, drafts: [] };
        return chat.assistantState ||= window.MrDocAssistantController.normalizeState({});
      };
      function describeAssistantDraft(draft) {
        const v = draft.values;
        if (draft.type === "reminder") {
          const record = workspaceRecord(v.recordId);
          const medicine = record?.medicines?.[v.medicineIndex];
          return [record?.patientName, record?.title, medicine?.name, v.message].filter(Boolean).join(" · ");
        }
        if (draft.type === "appointment") return "This saves your visit planner. It does not book a hospital appointment. Alerts run while Mr.Doc is open.";
        if (draft.type === "abha") return "Check these details against your card. Saving does not connect or verify an ABHA account.";
        if (draft.type === "progress") return workspaceRecord(v.recordId)?.title || "Your own progress note, separate from the report findings.";
        if (draft.type === "delete") {
          const items = { appointment: S.appointments, reminder: S.reminders, family_member: S.familyMembers, chat: S.chats };
          const item = v.target === "record" ? workspaceRecord(v.id) : items[v.target]?.find(item => item.id === v.id);
          return ["Review removal:", item?.name || item?.title || item?.facility || item?.date || v.target].filter(Boolean).join(" ");
        }
        return "Review these details before saving.";
      }
      function renderAssistantWorkspace() {
        assistantUi?.render({ state: currentAssistantState(), language: S.lang, choices: assistantChoices,
          results: assistantOutcomes, controls: assistantControls, busy, sync: workspaceSyncStatus });
      }
      function previewAssistantDraft(draft, navigate = true) {
        if (!draft) return;
        visibleAssistantDraftId = draft.id;
        const v = draft.values;
        let page = { appointment: "appointments", profile: "me", family_member: "family-records", abha: "me", progress: "routine", reminder: "records" }[draft.type];
        if (draft.type === "progress" && v.recordId) S.curRecord = v.recordId;
        if (draft.type === "reminder" && v.recordId) {
          const member = S.familyMembers.find(item => (item.records || []).some(rec => rec.id === v.recordId));
          if (member) { S.familySelectedMemberId = member.id; page = "family-records"; }
          else S.curRecord = v.recordId;
        }
        if (page && navigate) switchPage(page, { assistant: true });
        if (draft.type === "appointment" && activePage === "appointments") applyAppointmentDraft(v, { assistant: true, stay: true });
        if (draft.type === "profile" && activePage === "me") {
          const editor = document.querySelector("#mh-profile-edit"); if (editor) editor.hidden = false;
          Object.entries(v.changes || {}).forEach(([key, value]) => voiceField(`#prof-${key}`, value, false));
        }
        if (draft.type === "abha" && activePage === "me") {
          document.querySelector("#abha-number")?.closest("details")?.setAttribute("open", "");
          voiceField("#abha-number", v.abhaNumber || ""); voiceField("#abha-address", v.abhaAddress || "");
        }
      }
      function finishAssistantDraft(id, result) {
        const state = currentAssistantState(); state.drafts = state.drafts.filter(draft => draft.id !== id);
        if (visibleAssistantDraftId === id) visibleAssistantDraftId = "";
        assistantOutcomes = [{ status: "updated", message: result.message || "Saved on this device.", undoToken: result.undoToken }];
        save(); renderAssistantWorkspace(); renderDrawerChats();
        window.dispatchEvent(new Event("mrdoc:conversation-updated"));
      }
      assistantUi = window.MrDocAssistantUI.create({
        send: message => send(message, { source: "choice" }),
        refresh: renderAssistantWorkspace,
        describe: describeAssistantDraft,
        options: (draft, key) => {
          const v = draft.values;
          if (key === "relation") return ["father", "mother", "son", "daughter", "custom"].map(value => ({ value, label: value }));
          if (key === "gender") return ["female", "male", "other", "unknown"].map(value => ({ value, label: value }));
          if (key === "reminderMinutes") return [{ value: 0, label: "No reminder" }, { value: 60, label: "1 hour before" }, { value: 120, label: "2 hours before" }];
          if (key === "kind") return [{ value: "medicine", label: "Medicine" }, { value: "care", label: "Care suggestion" }];
          if (key === "healed") return [{ value: true, label: "Marked healed by me" }, { value: false, label: "Still tracking" }];
          if (key === "recordId") return window.MrDocAppActions.records(S).filter(record => !isDemo(record)).map(record => ({ value: record.id, label: [record.patientName, record.title || record.recordType, record.date].filter(Boolean).join(" · ") }));
          if (key === "medicineIndex") {
            const record = workspaceRecord(v.recordId);
            return (record?.medicines || []).flatMap((medicine, index) => record.medicinesConfirmed && medicine.userVerified && !medicine.needsReview ? [{ value: index, label: [medicine.name, medicine.strength || medicine.dosage].filter(Boolean).join(" · ") }] : []);
          }
          if (key === "message") return (workspaceRecord(v.recordId)?.selfCareTips || []).map(message => ({ value: message, label: message }));
          return null;
        },
        change: (id, values) => {
          const draft = currentAssistantState().drafts.find(draft => draft.id === id); if (!draft) return;
          draft.values = values; draft.missing = []; draft.issues = []; save(); previewAssistantDraft(draft, false);
        },
        discard: id => { finishAssistantDraft(id, { message: "Draft discarded. Saved information was not changed." }); },
        commit: async (id, meta = {}) => {
          const draft = currentAssistantState().drafts.find(draft => draft.id === id);
          if (!draft) return { ok: false, message: "This draft is no longer available." };
          let commitOptions = { operationId: id };
          if (draft.type === "delete") {
            if (!meta?.userConfirmed) return { ok: false, message: "Explicit user confirmation is required before deleting." };
            const approved = await confirmAction({
              title: "Confirm removal?",
              message: describeAssistantDraft(draft),
              confirmLabel: "Delete",
              cancelLabel: "Keep item",
            });
            if (!approved) return { ok: false, message: "Removal cancelled. Nothing was deleted." };
            commitOptions = { ...commitOptions, userConfirmed: true };
          }
          const result = appActions.commit(draft.type, draft.values, commitOptions);
          if (result.ok) {
            if (draft.type === "appointment") lastSavedAppointmentId = result.id;
            finishAssistantDraft(id, result);
            if (activePage !== "chat") renderActivePage(); else renderChat();
            notify(result.message + (cloudAuth ? " Account sync is in progress." : ""));
          }
          return result;
        },
        undo: token => {
          const result = appActions.undo(token); assistantOutcomes = [{ status: result.ok ? "updated" : "failed", message: result.message }];
          if (activePage !== "chat") renderActivePage(); else renderChat();
          renderAssistantWorkspace(); notify(result.message, !result.ok);
        },
      });
      function assistantBrowserControl(label, action) {
        assistantControls.push({ label, run: action });
        return { status: "awaiting_user", message: label + " using the button in Your requests." };
      }
      async function executeAssistantAction(action, state) {
        const v = action.values || {}, navigate = page => switchPage(page, { assistant: true });
        if (action.type === "guide") {
          const guideId = v.guideId;
          const targetId = v.targetId || guideId;
          const gOpts = {
            ...(Array.isArray(v.stepPrompts) && v.stepPrompts.length ? { stepPrompts: v.stepPrompts } : {}),
            ...(typeof v.micHandoff === "string" && v.micHandoff.trim() ? { micHandoff: v.micHandoff.trim() } : {}),
          };
          let queuedId = null;
          if (guideId && window.MrDocGuides?.GUIDES?.[guideId]) {
            if (guideId === "editProfileField" && !prepareProfileFieldGuide(v.field)) {
              throw new Error("Choose a supported profile field to highlight.");
            }
            queuedId = guideId;
          } else if (targetId) {
            const matchedCtrl = collectUiControlCatalog().find((c) => c.id === targetId);
            if (!matchedCtrl && !document.querySelector(`[data-guide-id="${CSS.escape(targetId)}"]`) && !document.getElementById(targetId)) {
              throw new Error("That guided walkthrough is not available.");
            }
            queuedId = {
              dynamic: true,
              targetId,
              container: v.container || matchedCtrl?.container || "",
              page: v.page || matchedCtrl?.page || "",
              destructive: typeof v.destructive === "boolean" ? v.destructive : Boolean(matchedCtrl?.destructive),
              label: matchedCtrl?.label || "",
            };
          } else {
            throw new Error("That guided walkthrough is not available.");
          }
          pendingGuideQueue.push({ id: queuedId, options: gOpts });
          if (!pendingGuideStartId) {
            pendingGuideStartId = queuedId;
            pendingGuideOptions = gOpts;
          }
          return { status: "awaiting_user", message: "Follow the on-screen highlights to find the control you requested." };
        }
        if (action.type === "delete") {
          throw new Error("Deletions cannot run automatically without an explicit user confirmation click.");
        }
        if (action.type === "prepare_draft") {
          const draft = state.drafts.find(draft => draft.id === action.draftId);
          if (!draft) throw new Error("That draft is no longer available.");
          return { status: action.status, message: `${({ appointment: "Appointment", profile: "Profile", family_member: "Family member", reminder: "Reminder", abha: "Card details", progress: "Progress", delete: "Removal" })[draft.type]}: ${draft.missing.length || draft.issues.length ? "complete the highlighted details" : "ready to review"}. Not saved yet.` };
        }
        if (action.type === "cancel_draft") { visibleAssistantDraftId = ""; return { status: "draft_cancelled", message: "Draft discarded. No saved record was deleted." }; }
        if (action.type === "review_draft") { const draft = state.drafts.find(item => item.id === action.draftId); previewAssistantDraft(draft); assistantUi.focus(draft?.id); return { status: "needs_review", message: "Your draft is open for review. It is not saved yet." }; }
        if (action.type === "navigate") {
          if (!$(`#view-${v.page}`)) throw new Error("That section is not available in this version of Mr.Doc.");
          navigate(v.page);
          return { status: "opened", message: "Opened " + v.page.replaceAll("-", " ") + "." };
        }
        if (["show_record", "explain_record", "review_record", "print_record"].includes(action.type)) {
          const record = workspaceRecord(v.recordId); if (!record) throw new Error("That report is no longer available.");
          const member = S.familyMembers.find(member => member.records.some(item => item.id === record.id));
          if (action.type !== "explain_record") {
            if (member) { S.familySelectedMemberId = member.id; navigate("family-records"); }
            else { S.curRecord = record.id; navigate("records"); }
          }
          if (action.type === "review_record") openOcrReview(record);
          if (action.type === "print_record") {
            if (member) throw new Error("Open the family report's original file to print it. Personal-report printing remains available in Medical records.");
            return assistantBrowserControl("Print / save this report as PDF", () => document.querySelector("#print-record")?.click());
          }
          return { status: "opened", message: action.type === "explain_record" ? "Explanation prepared from the selected report's confirmed information." : `Opened ${record.title || record.recordType}.` };
        }
        if (["upload_record", "take_photo"].includes(action.type)) {
          if (v.memberId) { if (!S.familyMembers.some(member => member.id === v.memberId)) throw new Error("Choose an available family member."); S.familySelectedMemberId = v.memberId; navigate("family-records"); }
          else navigate("records");
          return assistantBrowserControl(action.type === "take_photo" ? "Take a report photo" : "Choose a report file", () => {
            if (v.memberId) document.querySelector("#family-report-file")?.click();
            else document.querySelector(action.type === "take_photo" ? "#file-take" : "#file-inp")?.click();
          });
        }
        if (action.type === "settings") {
          if (v.setting === "theme") setColorTheme(v.value, document.querySelector(v.value === "dark" ? "#theme-dark" : "#theme-light"));
          else {
            const result = appActions.commit("settings", v); if (!result.ok) throw new Error(result.message);
            if (v.setting === "language" && ["en", "hi", "te", "ta"].includes(S.lang)) {
              assistantSpeechLanguage = "";
              updateLangUI();
              renderChat();
              renderDrawerChats();
              void ensureRecordTranslations(S.lang).then(() => { if (activePage !== "chat") renderActivePage(); });
            }
            voice = S.voice; document.body.classList.toggle("reader-mode", S.readerMode); updateLangUI(); updateSpeechUI();
            if (typeof syncSettingsUI === "function") syncSettingsUI();
            if (activePage !== "chat") renderActivePage();
          }
          return { status: "updated", message: "Updated your " + v.setting + " setting on this device." };
        }
        if (action.type === "open_reminders") { renderReminderCenter(); document.querySelector("#reminders-overlay").hidden = false; return { status: "opened", message: "Your saved reminders are open. Alerts run while Mr.Doc is open." }; }
        if (action.type === "health_qr") { openHealthQr(); return { status: "opened", message: "Your profile QR is open. No medical records were sent." }; }
        if (action.type === "tutorial") { window.startTour?.(true); return { status: "opened", message: "The app tutorial is open." }; }
        if (["export_backup", "import_backup"].includes(action.type)) { navigate("me"); return assistantBrowserControl(action.type === "export_backup" ? "Download health backup" : "Choose a health file to import", () => document.querySelector(action.type === "export_backup" ? "#download-health" : "#import-health")?.click()); }
        if (action.type === "visit_guide") { navigate("appointments"); const button = document.querySelector(`[data-visit-guide="${CSS.escape(v.appointmentId || "")}"]`); if (!button) throw new Error("That saved appointment is no longer available."); button.click(); return { status: "opened", message: "Your saved appointment's visit guide is open." }; }
        if (action.type === "visit_questions") { const button = document.querySelector(v.direction === "previous" ? "#guide-prev-page" : v.direction === "more" ? "#guide-more-btn" : "#guide-next-page"); if (!button || button.disabled || document.querySelector("#appointment-guide-overlay")?.hidden) throw new Error("Open a saved appointment's visit guide first."); button.click(); return { status: "opened", message: v.direction === "more" ? "Requested another set of visit questions; generation may take a moment." : "Changed the visit-guide page." }; }
        throw new Error("That action is not available in this version of Mr.Doc.");
      }
      let activeSendAttachments = [];
      const assistantController = window.MrDocAssistantController.create({
        beforeRequest: async () => {
          await accountReady;
          if (checkCrossTabAccountState()) throw new Error(ACCOUNT_CONFLICT_MSG);
          if (cloudAuth && localStorage.getItem("mrdoc_cloud_dirty") === "1") {
            clearTimeout(cloudSaveTimer);
            const synced = await syncAccountWorkspace();
            if (!synced) notify("Account sync is temporarily unavailable; answering with your last synced account state.", true);
          }
        },
        getContext: () => ({ conversationId: cur()?.id, accountId: cloudAuth?.user.id || "", guest: !cloudAuth,
          prewarmVoice: Boolean(voice), voiceLang: activeVoiceLang(), ...currentVoicePrefs(),
          ...(activeSendAttachments.length ? { attachments: activeSendAttachments.map(({ name, mimeType, data }) => ({ name, mimeType, data })) } : {}),
          ...(!cloudAuth ? { workspace: { ...S, chats: cur() ? [cur()] : [] } } : {}),
          context: { page: activePage, selectedRecordId: (activePage === "prescription-demo" && prescriptionDemo?.recordId) || S.curRecord || "", selectedMemberId: activePage === "family-records" ? S.familySelectedMemberId : "", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, timezoneOffset: new Date().getTimezoneOffset(), voiceLang: activeVoiceLang(), uiControls: collectUiControlCatalog(),
            ...(S.watchConnected && S.watchData ? { watchVitals: S.watchData } : {}),
            ...(activePage === "prescription-demo" && prescriptionDemo ? { activeSamplePrescription: { title: prescriptionDemo.title, summary: prescriptionDemo.summary, sections: prescriptionDemo.sections } } : {}) } }),
        isCurrent: id => cur()?.id === id,
        request: (payload, signal) => requestJson(CONFIG.assistantEndpoint, payload, signal, 90000),
        setState: (state, id) => { const chat = S.chats.find(chat => chat.id === id); if (chat) { chat.assistantState = state; save(); } },
        beforeExecute: actions => { if (actions.some(action => action.type !== "explain_record")) window.MrDocCloseVoice?.(); },
        execute: executeAssistantAction,
        onResults: outcomes => {
          assistantOutcomes = outcomes.filter(item => !(item.action === "guide" && item.status !== "failed")); renderAssistantWorkspace();
          const navigated = outcomes.some(item => item.status === "opened" && ["navigate", "show_record", "review_record", "visit_guide", "anatomy", "upload_record", "take_photo"].includes(item.action));
          const draft = currentAssistantState().drafts.find(item => item.id === visibleAssistantDraftId) || currentAssistantState().drafts[0];
          if (draft) { previewAssistantDraft(draft, !navigated && activePage !== "chat"); assistantUi.focus(draft.id); }
        },
      });
      window.MrDocAssistant = { ...(window.MrDocAssistant || {}), send, render: renderAssistantWorkspace, getMessages: () => cur()?.msgs || [],
        cancel: () => assistantController.cancel(),
        getDrafts: () => currentAssistantState().drafts, isBusy: () => busy,
        previewPage: page => { const draft = currentAssistantState().drafts.find(draft => ({ appointment: "appointments", profile: "me", abha: "me", family_member: "family-records", progress: "routine", reminder: "records" })[draft.type] === page); if (draft) previewAssistantDraft(draft, false); } };
      window.MrDocHandleCommand = text => send(text, { source: "helper", speak: false });
      document.addEventListener("change", event => {
        if (event.target.closest(".assistant-workbench")) return;
        const draft = currentAssistantState().drafts.find(draft => draft.id === visibleAssistantDraftId); if (!draft) return;
        if (draft.type === "appointment" && event.target.closest("#appointment-form") && ["date", "time", "clinician", "facility", "tests", "reminderMinutes", "notes"].includes(event.target.name)) {
          draft.values[event.target.name] = event.target.name === "reminderMinutes" ? Number(event.target.value) : event.target.value; save(); renderAssistantWorkspace();
        }
        if (draft.type === "profile" && event.target.id.startsWith("prof-")) { const key = event.target.id.slice(5); if (window.MrDocAppActions.profileFields.includes(key)) { draft.values.changes[key] = event.target.value; save(); renderAssistantWorkspace(); } }
      });
      for (const [event, kind] of [["mrdoc:appointment-saved", "appointment"], ["mrdoc:profile-saved", "profile"], ["mrdoc:reminder-saved", "reminder"], ["mrdoc:family-saved", "family_member"], ["mrdoc:abha-saved", "abha"]]) {
        document.addEventListener(event, () => { const draft = currentAssistantState().drafts.find(draft => draft.id === visibleAssistantDraftId && draft.type === kind); if (draft) finishAssistantDraft(draft.id, { message: "Saved on this device." }); });
      }
      let pendingChat = null;
      let pendingGuideStartId = "";
      let pendingGuideOptions = {};
      let pendingGuideQueue = [];
      function matchStandaloneGuideCommand(text) {
        const trimmed = String(text || "").trim();
        // Let multi-part conversational questions go through the AI so reply & stepPrompts match what the user asked.
        if (!trimmed || /\b(?:and|also|then|plus|why|what|log\s*out|sign\s*out)\b|[;,]/i.test(trimmed)) return null;
        if (/(?:మరియు|అలాగే|తర్వాత|ఎందుకు|ఏమిటి|అంటే\s*ఏమి)/.test(trimmed)) return null;
        if (/\b(?:demo|example|simulate|hypothetical|what happens|how (?:will|would) you)\b/i.test(trimmed)) return null;
        if (!window.MrDocVoiceActions?.create || voiceTasks?.isActive()) return null;
        const statelessTask = window.MrDocVoiceActions.create({ getContext: voiceActionContext }).handle(trimmed);
        if (!statelessTask || statelessTask.type !== "action") return null;
        if (/\b(?:where|how|show|can you|please)\b|\?/i.test(trimmed) && !["guide", "language"].includes(statelessTask.action)) return null;
        if (!["guide", "theme", "language", "reader", "reminders", "qr", "upload", "camera", "close", "tutorial"].includes(statelessTask.action)) return null;
        return statelessTask;
      }
      function setChatBusy(value) {
        busy = value;
        renderAssistantWorkspace();
        window.dispatchEvent(new CustomEvent("mrdoc:assistant-busy", { detail: value }));
        updateSpeechUI();
        $("#msgs").setAttribute("aria-busy", String(value));
        $("#chat-status").textContent = value ? "Mr.Doc is thinking…" : "";
      }
      function cancelPendingChat() {
        window.MrDocAssistant?.cancel();
        if (pendingChat) pendingChat.controller.abort();
        pendingChat = null;
        pendingGuideStartId = "";
        removeThinkingBubble();
        finishActiveTextStream();
        setChatBusy(false);
      }
      async function send(text, options = {}) {
        ensureVoiceFxContext();
        await accountReady;
        text = String(text || "").trim();
        const stagedPhotos = Array.isArray(options.attachments)
          ? options.attachments
          : (!options.fromVoiceOverlay && !options.retry && Array.isArray(pendingChatAttachments) ? [...pendingChatAttachments] : []);
        const hasAttachments = stagedPhotos.length > 0;
        if (!text && !hasAttachments) return null;
        if (busy) return { reply: "I am finishing your previous request. Please wait a moment, then send this message again." };
        if (text.length > 6000) { notify("Please keep each message under 6,000 characters.", true); return null; }
        const effectivePromptText = text || "Please review and explain this image.";
        const storedAttachments = stagedPhotos.map((att) => ({
          name: stringValue(att.name) || "photo",
          mimeType: stringValue(att.mimeType) || "image/jpeg",
          previewUrl: stringValue(att.previewUrl),
        })).filter((att) => att.previewUrl);
        activeSendAttachments = stagedPhotos.map((att) => ({
          name: stringValue(att.name) || "photo",
          mimeType: stringValue(att.mimeType) || "image/jpeg",
          data: stringValue(att.data),
        })).filter((att) => att.data);
        if (!options.retry && Array.isArray(pendingChatAttachments) && pendingChatAttachments.length && !options.attachments) {
          pendingChatAttachments = [];
          renderChatAttachmentTray?.();
        }
        const chat = cur() || newChat();
        const request = { chatId: chat.id, controller: new AbortController() };
        pendingChat = request;
        pendingGuideStartId = "";
        pendingGuideQueue = [];
        stopSpeech();
        finishActiveTextStream();
        assistantChoices = []; assistantControls = [];
        if (!options.retry) {
          chat.msgs.push({
            role: "user",
            text,
            ...(storedAttachments.length ? { attachments: storedAttachments } : {}),
          });
          if (chat.title === "New chat") {
            const titleSeed = text || (storedAttachments.length > 1 ? "Attached photos" : (storedAttachments[0]?.name || "Attached photo"));
            chat.title = `${titleSeed.slice(0, 40)}${titleSeed.length > 40 ? "…" : ""}`;
          }
          $("#inp").value = "";
          if (typeof syncLocalInstantPreview === "function") syncLocalInstantPreview();
          if (activePage === "chat") {
            removeEmptyAndChipsForLiveChat();
            bubble("user", text, undefined, { live: true, attachments: storedAttachments });
          }
        }
        const localFact = (!hasAttachments && !voiceTasks?.isActive() && !currentAssistantState().drafts.length && window.MrDocLocalResolver?.resolve)
          ? window.MrDocLocalResolver.resolve(text, S, {
              accountName: typeof accountDisplayName === "function" ? accountDisplayName() : "",
              formatDate: formatDisplayDate,
              formatTime: formatDisplayTime,
              formatFreq: formatScheduleFreq,
            })
          : null;
        if (localFact && localFact.matched) {
          const uiCards = [];
          if (localFact.safetyCard) uiCards.push(localFact.safetyCard);
          if (localFact.targetPage || localFact.actionKind) {
            uiCards.push({
              type: "quick_actions",
              actions: [{
                label: localFact.actionLabel || "View",
                kind: localFact.actionKind || "navigate",
                target: localFact.targetPage,
                ...(localFact.focusField ? { focusField: localFact.focusField } : {}),
              }],
            });
          }
          chat.msgs.push({ role: "assistant", text: localFact.reply, ...(uiCards.length ? { uiCards } : {}) });
          save();
          if (pendingChat === request) pendingChat = null;
          setChatBusy(false);
          let replyBubble = null;
          if (activePage === "chat") {
            removeEmptyAndChipsForLiveChat();
            replyBubble = bubble("assistant", localFact.reply, undefined, { live: true, uiCards });
          }
          renderDrawerChats();
          renderAssistantWorkspace();
          window.dispatchEvent(new Event("mrdoc:conversation-updated"));
          if (options.fromVoiceOverlay) return { reply: localFact.reply, handoff: false, audio: "" };
          if (voice && options.speak !== false) {
            speakText(localFact.reply, "", true, { bubbleEl: replyBubble });
          }
          return { reply: localFact.reply, handoff: false, audio: "" };
        }
        const standaloneGuide = !hasAttachments ? matchStandaloneGuideCommand(text) : null;
        if (standaloneGuide) {
          const rawReply = performVoiceAction(standaloneGuide) || "I will show you the way. Follow the highlighted control.";
          const reply = localizeSpeechText(rawReply);
          chat.msgs.push({ role: "assistant", text: reply });
          save();
          if (pendingChat === request) pendingChat = null;
          setChatBusy(false);
          let replyBubble = null;
          if (activePage === "chat") {
            removeEmptyAndChipsForLiveChat();
            replyBubble = bubble("assistant", reply, undefined, { live: true });
          }
          renderDrawerChats();
          renderAssistantWorkspace();
          window.dispatchEvent(new Event("mrdoc:conversation-updated"));
          if (options.fromVoiceOverlay) {
            if (["guide", "tutorial", "close"].includes(standaloneGuide.action)) {
              if (standaloneGuide.action === "close") window.MrDocCloseVoice?.();
              return { reply, handoff: true, audio: "" };
            }
            return { reply, handoff: false, audio: "" };
          }
          if (voice && options.speak !== false && standaloneGuide.action !== "guide" && standaloneGuide.action !== "tutorial") {
            speakText(reply, "", true, { bubbleEl: replyBubble });
          }
          return { reply, handoff: true, audio: "" };
        }
        async function tryStreamClinicalTurn(userText, signal) {
          if (activePage !== "chat" || options.fromVoiceOverlay || voiceTasks?.isActive() || currentAssistantState().drafts.length) return null;
          if (!hasAttachments && (/\b(open|go to|navigate|show|where|how do i|book|schedule|reschedule|appointment|visit|remind|reminder|edit|update|change|set|add|delete|remove|cancel|draft|upload|photo|camera|scan|print|download|export|import|theme|dark|light|language|english|hindi|telugu|tamil|speak|talk|reply|voice|qr|tutorial|records?|reports?|summary|review|explain my|family|abha|profile|log ?out|sign ?out)\b/i.test(userText) || /[\u0900-\u097F]/.test(userText))) {
            return null;
          }
          if (checkCrossTabAccountState()) return null;
          if (cloudAuth && localStorage.getItem("mrdoc_cloud_dirty") === "1") {
            clearTimeout(cloudSaveTimer);
            const synced = await syncAccountWorkspace();
            if (!synced) notify("Account sync is temporarily unavailable; answering with your last synced account state.", true);
          }
          const bubbleEl = $("#mrdoc-thinking-bubble");
          if (!bubbleEl) return null;
          const payload = {
            conversationId: cur()?.id,
            accountId: cloudAuth?.user.id || "",
            guest: !cloudAuth,
            message: userText,
            prewarmVoice: Boolean(voice),
            voiceLang: activeVoiceLang(),
            ...currentVoicePrefs(),
            ...(activeSendAttachments.length ? { attachments: activeSendAttachments } : {}),
            ...(!cloudAuth ? { workspace: { ...S, chats: cur() ? [cur()] : [] } } : {}),
            context: {
              page: activePage,
              selectedRecordId: S.curRecord || "",
              selectedMemberId: "",
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              timezoneOffset: new Date().getTimezoneOffset(),
              voiceLang: activeVoiceLang(),
              ...(S.watchConnected && S.watchData ? { watchVitals: S.watchData } : {}),
            },
          };
          const headers = { "Content-Type": "application/json" };
          if (cloudAuth?.csrfToken) headers["X-CSRF-Token"] = cloudAuth.csrfToken;
          let response;
          try {
            response = await (window.MrDocAccount?.fetch || fetch)(CONFIG.assistantStreamEndpoint, {
              method: "POST",
              credentials: "same-origin",
              headers,
              body: JSON.stringify(payload),
              signal,
            });
          } catch (_) {
            return null;
          }
          const ct = response.headers.get("content-type") || "";
          if (!response.ok || !ct.includes("text/event-stream") || !response.body?.getReader) return null;

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let streamedText = "";
          let finalReply = "";
          let replyLang = "";
          let doneUiCards = [];
          let started = false;
          let rafPending = false;
          const paintStream = () => {
            rafPending = false;
            if (!bubbleEl.isConnected) return;
            bubbleEl.innerHTML = "";
            renderAssistantReply(bubbleEl, streamedText);
            if (isMsgsNearBottom()) scrollMsgsToBottom(false);
          };

          try {
            while (true) {
              if (signal.aborted || S.active !== chat.id) {
                await reader.cancel().catch(() => {});
                return null;
              }
              const { value, done } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              let sep;
              while ((sep = buffer.indexOf("\n\n")) !== -1) {
                const rawEvent = buffer.slice(0, sep);
                buffer = buffer.slice(sep + 2);
                let evName = "message";
                let evData = "";
                for (const line of rawEvent.split(/\r?\n/)) {
                  if (line.startsWith("event:")) evName = line.slice(6).trim();
                  else if (line.startsWith("data:")) evData += line.slice(5).trim();
                }
                if (!evData) continue;
                let parsed;
                try { parsed = JSON.parse(evData); } catch (_) { continue; }
                if (evName === "plan") {
                  await reader.cancel().catch(() => {});
                  return null;
                }
                if (evName === "chunk" && parsed.text) {
                  if (!started) {
                    started = true;
                    stopThinkingPhaseTimer();
                    bubbleEl.classList.remove("is-thinking");
                  }
                  streamedText += parsed.text;
                  if (!rafPending) {
                    rafPending = true;
                    requestAnimationFrame(paintStream);
                  }
                } else if (evName === "done") {
                  finalReply = String(parsed.reply || streamedText || "").trim();
                  replyLang = String(parsed.replyLanguage || "");
                  doneUiCards = Array.isArray(parsed.uiCards) ? parsed.uiCards : [];
                }
              }
            }
          } catch (_) {
            await reader.cancel().catch(() => {});
            return null;
          }
          const finalText = finalReply || streamedText.trim();
          if (!finalText) return null;
          stopThinkingPhaseTimer();
          bubbleEl.removeAttribute("id");
          bubbleEl.classList.remove("is-thinking");
          bubbleEl.innerHTML = "";
          renderAssistantReply(bubbleEl, finalText);
          if (doneUiCards.length) renderUiCards(bubbleEl, doneUiCards);
          attachAssistantExtras(bubbleEl, finalText, { uiCards: doneUiCards });
          if (isMsgsNearBottom()) scrollMsgsToBottom(true);
          return { reply: finalText, replyLanguage: replyLang, uiCards: doneUiCards, outcomes: [], choices: [], handoff: false, bubbleEl };
        }

        if (activePage === "chat") showThinkingBubble();
        save();
        renderDrawerChats(); setChatBusy(true); setExp("think");
        try {
          const streamedResult = await tryStreamClinicalTurn(effectivePromptText, request.controller.signal);
          if (pendingChat !== request || S.active !== chat.id) {
            pendingGuideStartId = "";
            pendingGuideQueue = [];
            removeThinkingBubble();
            return null;
          }
          if (streamedResult) {
            if (pendingChat !== request || S.active !== chat.id) return null;
            assistantSpeechLanguage = streamedResult.replyLanguage || "";
            const streamedCards = Array.isArray(streamedResult.uiCards) ? streamedResult.uiCards : [];
            chat.msgs.push({ role: "assistant", text: streamedResult.reply, ...(streamedCards.length ? { uiCards: streamedCards } : {}) });
            save(); setChatBusy(false);
            renderAssistantWorkspace();
            window.dispatchEvent(new Event("mrdoc:conversation-updated"));
            if (voice && options.speak !== false) {
              speakText(streamedResult.reply, "", true, { bubbleEl: streamedResult.bubbleEl });
            }
            return { ...streamedResult, audio: "" };
          }
          const result = await assistantController.turn(effectivePromptText, { signal: request.controller.signal });
          if (pendingChat !== request || S.active !== chat.id) {
            pendingGuideStartId = "";
            pendingGuideQueue = [];
            removeThinkingBubble();
            return null;
          }
          const guideQueue = pendingGuideQueue.length
            ? [...pendingGuideQueue]
            : (pendingGuideStartId ? [{ id: pendingGuideStartId, options: pendingGuideOptions || {} }] : []);
          const guideToStart = guideQueue[0]?.id || "";
          const guideOptions = guideQueue[0]?.options || {};
          pendingGuideStartId = "";
          pendingGuideOptions = {};
          pendingGuideQueue = [];
          assistantChoices = result.choices;
          assistantSpeechLanguage = result.replyLanguage || "";
          const replyCards = Array.isArray(result.uiCards) ? result.uiCards : [];
          chat.msgs.push({ role: "assistant", text: result.reply, ...(replyCards.length ? { uiCards: replyCards } : {}) });
          save(); setChatBusy(false);
          let replyBubble = null;
          if (activePage === "chat") {
            replyBubble = $("#mrdoc-thinking-bubble");
            if (replyBubble) {
              streamAssistantReplyToBubble(replyBubble, result.reply, replyCards);
            } else {
              removeEmptyAndChipsForLiveChat();
              replyBubble = bubble("assistant", result.reply, undefined, { live: true, uiCards: replyCards });
            }
          } else {
            removeThinkingBubble();
          }
          renderAssistantWorkspace();
          window.dispatchEvent(new Event("mrdoc:conversation-updated"));
          const runQueuedGuides = (queue, idx = 0) => {
            if (!guideEngine || idx >= queue.length) return;
            const entry = queue[idx];
            const opts = { ...(entry.options || {}) };
            if (idx + 1 < queue.length) {
              opts.onDone = () => setTimeout(() => runQueuedGuides(queue, idx + 1), 180);
            }
            guideEngine.startGuide(entry.id, opts);
          };
          if (guideToStart && guideEngine) {
            setTimeout(() => runQueuedGuides(guideQueue, 0), 220);
            return { ...result, handoff: true, audio: "" };
          }
          if (options.fromVoiceOverlay && !result.handoff) return { ...result, audio: "" };
          if (voice && options.speak !== false) {
            speakText(result.reply, "", true, { bubbleEl: replyBubble });
          }
          return { ...result, audio: "" };
        } catch (error) {
          removeThinkingBubble();
          if (request.controller.signal.aborted) return null;
          const isOfflineOrNetwork = (typeof navigator !== "undefined" && navigator.onLine === false) ||
            (error instanceof TypeError) ||
            /failed to fetch|networkerror|network request failed|load failed|could not reach/i.test(String(error?.message || ""));
          const offlineFallback = (isOfflineOrNetwork && !hasAttachments && window.MrDocLocalResolver?.resolveOfflineFallback)
            ? window.MrDocLocalResolver.resolveOfflineFallback(effectivePromptText, S, {
                accountName: typeof accountDisplayName === "function" ? accountDisplayName() : "",
                formatDate: formatDisplayDate,
                formatTime: formatDisplayTime,
                formatFreq: formatScheduleFreq,
              })
            : null;
          if (offlineFallback && offlineFallback.matched) {
            const offCards = [];
            if (offlineFallback.safetyCard) offCards.push(offlineFallback.safetyCard);
            if (offlineFallback.targetPage || offlineFallback.actionKind) {
              offCards.push({
                type: "quick_actions",
                actions: [{
                  label: offlineFallback.actionLabel || "Open",
                  kind: offlineFallback.actionKind || "navigate",
                  target: offlineFallback.targetPage,
                }],
              });
            }
            chat.msgs.push({ role: "assistant", text: offlineFallback.reply, ...(offCards.length ? { uiCards: offCards } : {}) });
            save();
            if (activePage === "chat") {
              removeEmptyAndChipsForLiveChat();
              bubble("assistant", offlineFallback.reply, undefined, { live: true, uiCards: offCards });
            }
            renderAssistantWorkspace();
            return { reply: offlineFallback.reply, uiCards: offCards, offlineFallback: true, handoff: false };
          }
          const reply = (error.name === "AbortError" ? "The request timed out before finishing. Please try again." : error.message)
            || "The assistant could not respond just now. Your request and existing drafts are preserved. Please try again.";
          chat.msgs.push({ role: "assistant", text: reply }); save();
          assistantOutcomes = [{ status: "failed", message: reply }];
          if (activePage === "chat") {
            removeEmptyAndChipsForLiveChat();
            bubble("assistant", reply, undefined, { live: true });
          }
          renderAssistantWorkspace();
          if (options.fromVoiceOverlay) return { reply, audio: "", handoff: false };
          return { reply, outcomes: assistantOutcomes };
        } finally {
          if (pendingChat === request) {
            activeSendAttachments = [];
            pendingChat = null;
            removeThinkingBubble();
            setChatBusy(false);
            renderAssistantWorkspace();
            window.dispatchEvent(new Event("mrdoc:conversation-updated"));
            if (!speechActive && !document.body.classList.contains("voice-active")) setExp("happy");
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
          document.getElementById("mrdoc-theme-color")?.setAttribute("content", theme === "dark" ? "#111a20" : "#17384b");
          document.getElementById("mrdoc-color-scheme")?.setAttribute("content", theme === "dark" ? "dark" : "light");
          themeButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.theme === theme)));
          syncSettingsUI();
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
      $("#inp").addEventListener("input", () => {
        updateSpeechUI();
        if (busy || speechActive) return;
        clearTimeout(tT);
        if (!$("#inp").value) {
          setExp("happy");
          return;
        }
        if (cur0 !== "look") setExp("look");
        tT = setTimeout(() => {
          if (!busy && !speechActive) setExp("happy");
        }, 1200);
      });
      $("#inp").addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.isComposing) send($("#inp").value);
      });
      $("#go").onclick = () => {
        const mode = getActionButtonMode();
        if (mode === "stop-request") {
          cancelPendingChat();
          stopSpeech();
          setExp("happy");
          notify("Stopped. You can edit your message and send it again.");
          return;
        }
        if (mode === "stop-speech") {
          interruptAndListen();
          return;
        }
        send($("#inp").value);
      };

      // Instant local fact preview chip while typing into #inp
      let localPreviewTimer = 0;
      function syncLocalInstantPreview() {
        clearTimeout(localPreviewTimer);
        const box = $("#local-instant-preview");
        const inputEl = $("#inp");
        if (!box || !inputEl) return;
        const val = String(inputEl.value || "").trim();
        if (!val || voiceTasks?.isActive() || currentAssistantState().drafts.length || !window.MrDocLocalResolver?.resolve) {
          box.hidden = true;
          box.innerHTML = "";
          return;
        }
        localPreviewTimer = setTimeout(() => {
          const match = window.MrDocLocalResolver.resolve(val, S, {
            accountName: typeof accountDisplayName === "function" ? accountDisplayName() : "",
            formatDate: formatDisplayDate,
            formatTime: formatDisplayTime,
            formatFreq: formatScheduleFreq,
          });
          if (!match || !match.matched) {
            box.hidden = true;
            box.innerHTML = "";
            return;
          }
          const firstAction = match.targetPage || match.actionKind
            ? `<button type="button" class="local-instant-preview-action" data-preview-action="1">${esc(match.actionLabel || "Open")}</button>`
            : "";
          box.innerHTML = `<div class="local-instant-preview-copy"><span class="local-instant-preview-label">${esc(match.previewLabel)} · instant</span><span class="local-instant-preview-val">${esc(match.previewValue)}</span></div>${firstAction}`;
          box.querySelector("[data-preview-action]")?.addEventListener("click", () => {
            box.hidden = true;
            executeQuickAction({
              kind: match.actionKind || "navigate",
              target: match.targetPage,
              ...(match.focusField ? { focusField: match.focusField } : {}),
            });
          });
          box.hidden = false;
        }, 70);
      }
      $("#inp")?.addEventListener("input", syncLocalInstantPreview);

      // New Chat Corner Button & Logo Anchor
      $("#new").onclick = () => {
        newChat();
        switchPage("chat");
      };
      if ($("#drawer-brand-anchor")) {
        $("#drawer-brand-anchor").onclick = () => {
          if (activePage !== "chat") switchPage("chat");
          else $("#inp")?.focus();
        };
      }
      if ($("#top-brand-anchor")) {
        $("#top-brand-anchor").onclick = () => {
          if (activePage !== "chat") switchPage("chat");
          else $("#inp")?.focus();
        };
      }

      // Hamburger Menu & Drawer Toggles
      $("#burger-btn").onclick = () => openDrawer($("#burger-btn").getAttribute("aria-expanded") !== "true");
      if ($("#drawer-rail-toggle")) {
        $("#drawer-rail-toggle").onclick = () => openDrawer(!document.body.classList.contains("sidebar-expanded"));
      }
      $("#drawer-close").onclick = () => openDrawer(false);
      $("#drawer-backdrop").onclick = () => openDrawer(false);
      const drawerChatsSection = $(".drawer-chats-sec");
      const drawerChatsToggle = $("#drawer-chats-toggle");
      const drawerChatsList = $("#drawer-chats-list");
      const drawerMoreSection = $("#drawer-more-sec");
      const drawerMoreToggle = $("#drawer-more-toggle");
      const drawerMoreMenu = $("#drawer-more-menu");
      const drawerMoreItems = $("#drawer-more-items");
      function updateMoreMenuActiveState() {
        if (!drawerMoreSection || !drawerMoreToggle) return;
        const moreActive = Boolean(drawerMoreSection.querySelector("#drawer-more-menu .nav-item.on"));
        drawerMoreSection.classList.toggle("has-active", moreActive);
        drawerMoreToggle.classList.toggle("on", moreActive);
      }
      function layoutSidebarNavigation() {
        const drawer = $("#drawer");
        const nav = $("#drawer-nav");
        if (!drawer || !nav || !drawerMoreSection || !drawerMoreItems) return;
        const allItems = [...nav.querySelectorAll(":scope > .nav-item"), ...drawerMoreItems.querySelectorAll(".nav-item")];
        allItems.sort((a, b) => Number(a.dataset.navOrder || 0) - Number(b.dataset.navOrder || 0));
        allItems.forEach((item) => nav.appendChild(item));
        drawerMoreSection.hidden = true;
        drawerMoreSection.classList.remove("show");
        drawerMoreToggle?.setAttribute("aria-expanded", "false");
        if (!document.body.classList.contains("sidebar-persistent")) {
          updateMoreMenuActiveState();
          return;
        }
        const settingsEl = $("#drawer-settings-btn");
        const isOverflowing = () => {
          if (!drawer.clientHeight) return false;
          if (drawer.scrollHeight > drawer.clientHeight + 2) return true;
          if (settingsEl && nav.offsetTop + nav.offsetHeight > settingsEl.offsetTop - 4) return true;
          return false;
        };
        // Move trailing sections into More (...) ONLY when the current height cannot fit everything cleanly.
        while (isOverflowing() && nav.querySelectorAll(":scope > .nav-item").length > 1) {
          if (drawerMoreSection.hidden) drawerMoreSection.hidden = false;
          const visibleItems = nav.querySelectorAll(":scope > .nav-item");
          const lastItem = visibleItems[visibleItems.length - 1];
          if (!lastItem) break;
          drawerMoreItems.prepend(lastItem);
        }
        updateMoreMenuActiveState();
        if (!drawerMoreSection.hidden && drawerMoreSection.classList.contains("show")) {
          requestAnimationFrame(positionDrawerMorePopover);
        }
        requestAnimationFrame(() => syncDrawerNavPill(false));
      }
      function closeDrawerPopovers() {
        drawerChatsSection?.classList.remove("show");
        drawerChatsToggle?.setAttribute("aria-expanded", "false");
        drawerMoreSection?.classList.remove("show");
        drawerMoreToggle?.setAttribute("aria-expanded", "false");
      }
      function positionDrawerChatsPopover() {
        if (!document.body.classList.contains("sidebar-persistent") ||
            document.body.classList.contains("sidebar-expanded")) return;
        const trigger = drawerChatsToggle.getBoundingClientRect();
        const maxHeight = Math.min(window.innerHeight * 0.58, 420);
        const listHeight = Math.min(drawerChatsList.scrollHeight || maxHeight, maxHeight);
        const top = Math.max(8, Math.min(trigger.top, window.innerHeight - listHeight - 8));
        drawerChatsList.style.setProperty("--recent-chats-left", `${Math.round(trigger.right)}px`);
        drawerChatsList.style.setProperty("--recent-chats-top", `${Math.round(top)}px`);
      }
      function positionDrawerMorePopover() {
        if (!drawerMoreMenu || !drawerMoreToggle ||
            !document.body.classList.contains("sidebar-persistent") ||
            document.body.classList.contains("sidebar-expanded")) return;
        const trigger = drawerMoreToggle.getBoundingClientRect();
        const maxHeight = Math.min(window.innerHeight * 0.62, 380);
        const menuHeight = Math.min(drawerMoreMenu.scrollHeight || maxHeight, maxHeight);
        const top = Math.max(8, Math.min(trigger.top, window.innerHeight - menuHeight - 8));
        drawerMoreMenu.style.setProperty("--more-menu-left", `${Math.round(trigger.right)}px`);
        drawerMoreMenu.style.setProperty("--more-menu-top", `${Math.round(top)}px`);
      }
      drawerChatsSection.addEventListener("pointerenter", () => requestAnimationFrame(positionDrawerChatsPopover));
      drawerChatsSection.addEventListener("focusin", () => requestAnimationFrame(positionDrawerChatsPopover));
      window.addEventListener("resize", positionDrawerChatsPopover, { passive: true });
      window.addEventListener("resize", positionDrawerMorePopover, { passive: true });
      drawerChatsToggle.onclick = () => {
        const show = !drawerChatsSection.classList.contains("show");
        drawerMoreSection?.classList.remove("show");
        drawerMoreToggle?.setAttribute("aria-expanded", "false");
        drawerChatsSection.classList.toggle("show", show);
        drawerChatsToggle.setAttribute("aria-expanded", String(show));
        if (show) {
          renderDrawerChats();
          requestAnimationFrame(positionDrawerChatsPopover);
        }
        if (document.body.classList.contains("sidebar-expanded")) {
          requestAnimationFrame(layoutSidebarNavigation);
        }
      };
      if (drawerMoreSection && drawerMoreToggle && drawerMoreMenu) {
        drawerMoreSection.addEventListener("pointerenter", () => requestAnimationFrame(positionDrawerMorePopover));
        drawerMoreSection.addEventListener("focusin", () => requestAnimationFrame(positionDrawerMorePopover));
        drawerMoreToggle.onclick = () => {
          const show = !drawerMoreSection.classList.contains("show");
          drawerChatsSection.classList.remove("show");
          drawerChatsToggle.setAttribute("aria-expanded", "false");
          drawerMoreSection.classList.toggle("show", show);
          drawerMoreToggle.setAttribute("aria-expanded", String(show));
          if (show) requestAnimationFrame(positionDrawerMorePopover);
        };
      }
      document.addEventListener("pointerdown", (event) => {
        if (!document.body.classList.contains("sidebar-persistent")) return;
        if (!drawerChatsSection.contains(event.target)) {
          drawerChatsSection.classList.remove("show");
          drawerChatsToggle.setAttribute("aria-expanded", "false");
        }
        if (drawerMoreSection && !drawerMoreSection.contains(event.target)) {
          drawerMoreSection.classList.remove("show");
          drawerMoreToggle?.setAttribute("aria-expanded", "false");
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          closeDrawerPopovers();
          openDrawer(false);
        }
      });

      // Drawer Navigation Items (Open full pages)
      document.querySelectorAll(".nav-item").forEach((btn) => {
        btn.onclick = () => {
          if (btn.dataset.page === "chat" && !btn.dataset.homeNav) {
            newChat();
          }
          switchPage(btn.dataset.page);
        };
      });

      // Mobile Floating Bottom Dock & Quick Tools inside Mobile Dropdown
      document.querySelectorAll("#mobile-bottom-dock .mobile-dock-item").forEach((btn) => {
        btn.onclick = () => {
          const targetPage = btn.dataset.dockPage;
          if (!targetPage) return;
          switchPage(targetPage);
        };
      });
      document.querySelectorAll("[data-mobile-action]").forEach((btn) => {
        btn.onclick = () => {
          const act = btn.dataset.mobileAction;
          if (!document.body.classList.contains("sidebar-persistent")) openDrawer(false);
          if (act === "guide") switchPage("guide");
          else if (act === "appointments") switchPage("appointments");
          else if (act === "qr") openHealthQr();
          else if (act === "tutorial") $("#top-tutorial-btn")?.click();
        };
      });
      const chatInputEl = $("#inp");
      if (chatInputEl) {
        chatInputEl.addEventListener("focus", () => document.body.classList.add("mobile-input-focused"));
        chatInputEl.addEventListener("blur", () => {
          setTimeout(() => document.body.classList.remove("mobile-input-focused"), 120);
        });
      }
      $("#subtle-guide-btn").onclick = () => switchPage("guide");
      $("#top-appointments-btn").onclick = () => switchPage("appointments");
      if ($("#top-watch-btn")) $("#top-watch-btn").onclick = () => switchPage("watch");
      $("#top-qr-btn").onclick = openHealthQr;
      const profileMenuWrap = $(".profile-menu-wrap");
      const profileMenu = $("#profile-mini-menu");
      const profileButton = $("#top-my-health-btn");
      const setProfileMenu = (open) => { profileMenu.hidden = !open; profileButton.setAttribute("aria-expanded", String(open)); };
      profileButton.onclick = (event) => { event.stopPropagation(); setProfileMenu(profileMenu.hidden); };
      profileMenu.querySelectorAll("[data-profile-go]").forEach((button) => button.onclick = () => { setProfileMenu(false); switchPage(button.dataset.profileGo); });
      const remindersOverlay = $("#reminders-overlay");
      const closeReminders = () => { remindersOverlay.hidden = true; };
      $("#reminders-button").onclick = () => {
        setProfileMenu(false);
        renderReminderCenter();
        remindersOverlay.hidden = false;
        $("#reminders-close").focus();
      };
      $("#reminders-add-btn")?.addEventListener("click", () => {
        const latestRec = personalRecords().find((r) =>
          r.medicinesConfirmed && (r.medicines || []).some((m) => m.userVerified && !m.needsReview && m.name && m.name.toLowerCase() !== "illegible"),
        );
        if (!latestRec) {
          closeReminders();
          switchPage("records");
          notify("Open or confirm a prescription record first to add a reminder.");
          return;
        }
        const medIdx = (latestRec.medicines || []).findIndex((m) => m.userVerified && !m.needsReview && m.name && m.name.toLowerCase() !== "illegible");
        if (medIdx < 0) return;
        closeReminders();
        openMedicineReminderSetup(latestRec.id, medIdx);
      });
      $("#reminders-close").onclick = closeReminders;
      remindersOverlay.addEventListener("click", (event) => { if (event.target === remindersOverlay) closeReminders(); });
      document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !remindersOverlay.hidden) closeReminders(); });
      const reminderSetupOverlay = $("#medicine-reminder-setup-overlay");
      const reminderSetupForm = $("#medicine-reminder-setup");
      const closeReminderSetup = () => { reminderSetupOverlay.hidden = true; };
      const medicineAlertOverlay = $("#medicine-alert-overlay");
      $("#medicine-alert-dismiss").onclick = () => dismissReminderPopup(false);
      $("#medicine-alert-taken").onclick = () => {
        const reminderId = medicineAlertOverlay.dataset.reminderId;
        markReminderTaken(reminderId);
        dismissReminderPopup(false);
      };
      $("#medicine-alert-open-record").onclick = () => dismissReminderPopup(true);
      medicineAlertOverlay.addEventListener("click", (event) => { if (event.target === medicineAlertOverlay) dismissReminderPopup(false); });
      document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !medicineAlertOverlay.hidden) dismissReminderPopup(false); });
      $("#medicine-reminder-setup-close").onclick = closeReminderSetup;
      $("#medicine-reminder-setup-cancel").onclick = closeReminderSetup;
      reminderSetupForm.querySelectorAll("[data-reminder-preset]").forEach((btn) => {
        btn.addEventListener("click", () => setupReminderTimeChoices(btn.dataset.reminderPreset));
      });
      reminderSetupOverlay.addEventListener("click", (event) => { if (event.target === reminderSetupOverlay) closeReminderSetup(); });
      $("#medicine-reminder-start").addEventListener("change", (event) => { $("#medicine-reminder-end").min = event.target.value; });
      document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !reminderSetupOverlay.hidden) closeReminderSetup(); });
      $("#medicine-reminder-repeat").addEventListener("change", (event) => { $("#medicine-reminder-days").hidden = event.target.value !== "weekly"; });
      reminderSetupForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const { recordId, medicineIndex: indexText } = reminderSetupForm.dataset;
        const medicineIndex = Number(indexText);
        const type = reminderSetupForm.dataset.type === "care" ? "care" : "medicine";
        const record = workspaceRecord(recordId);
        const medicine = record?.medicines?.[medicineIndex];
        const time = selectedReminderTime();
        const repeat = $("#medicine-reminder-repeat").value;
        const startDate = $("#medicine-reminder-start").value;
        const endDate = $("#medicine-reminder-end").value;
        const days = repeat === "weekly" ? [...$("#medicine-reminder-days").querySelectorAll("input:checked")].map((input) => Number(input.value)) : [];
        const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const validTarget = type === "care"
          ? Boolean(record && !isDemo(record) && !isUnavailable(record) && [...(record.selfCareTips || []), ...(currentRecordTranslation(record, S.lang)?.selfCareTips || [])].includes($("#medicine-reminder-medicine-name").textContent))
          : Boolean(record?.medicinesConfirmed && medicine?.userVerified && !medicine.needsReview);
        if (!validTarget || !time || !startDate || startDate < today || (endDate && endDate < startDate) || (repeat === "weekly" && !days.length)) {
          notify("Check the time, date range, and selected reminder days.", true);
          return;
        }
        const message = type === "care" ? $("#medicine-reminder-medicine-name").textContent : "";
        const existing = S.reminders.find((item) => item.type === type && item.recordId === recordId && (type === "care" ? item.message === message : item.medicineIndex === medicineIndex) && !item.scheduledAt);
        const saved = appActions.commit("reminder", { id: existing?.id, kind: type, recordId, medicineIndex, message, time, days, startDate, endDate });
        if (!saved.ok) { notify(saved.message, true); return; }
        document.dispatchEvent(new Event("mrdoc:reminder-saved"));
        closeReminderSetup();
        notify(type === "care" ? "Care suggestion reminder saved." : `Reminder saved for ${medicine.name}.`);
        if (activePage === "records") renderRecordsPage();
        if (activePage === "routine") renderRoutinePage();
        if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
      });
      document.addEventListener("click", (event) => { if (!profileMenuWrap.contains(event.target)) setProfileMenu(false); });
      profileButton.addEventListener("keydown", (event) => { if (event.key === "ArrowDown" && profileMenu.hidden) { event.preventDefault(); setProfileMenu(true); profileMenu.querySelector("button")?.focus(); } });
      $("#health-qr-close").onclick = () => { $("#health-qr-overlay").hidden = true; };
      $("#health-qr-overlay").addEventListener("click", (event) => { if (event.target === event.currentTarget) event.currentTarget.hidden = true; });
      $("#health-qr-reports").onclick = () => { $("#health-qr-overlay").hidden = true; switchPage("records"); };

      // Front Page Language Dropdown (ENG ▾)
      const langBtn = $("#lang-btn");
      const langMenu = $("#lang-menu");
      const langLabel = $("#cur-lang-label");
      const LANG_MAP = { en: "ENG", hi: "HIN", te: "TEL", ta: "TAM" };

      let activeTranslationAbort = new AbortController();
      const inflightRecordTranslations = new Map();

      function setLanguageTranslationBusy(busy, language = S.lang) {
        if (langBtn) {
          langBtn.classList.toggle("is-translating", Boolean(busy));
          langBtn.setAttribute("aria-busy", String(Boolean(busy)));
        }
        document.querySelectorAll("[data-mobile-lang]").forEach((b) => {
          b.classList.toggle("is-translating", Boolean(busy) && b.dataset.mobileLang === language);
        });
      }

      function renderPrescriptionTranslationStatus() {
        const banner = $("#prescription-demo-translating");
        if (!banner) return;
        const record = prescriptionDemo?.isSample === false
          ? S.records.find((item) => item.id === prescriptionDemo.recordId)
          : null;
        const language = activeVoiceLang();
        banner.hidden = !record || isRecordFullyTranslated(record, language);
        if (banner.hidden) return;

        const pending = inflightRecordTranslations.get(translationRequestKey(record, language));
        const loading = Boolean(pending && !pending.signal?.aborted && pending.sourceKey === JSON.stringify(recordTranslationSource(record)));
        const labels = {
          en: ["Showing original", "Retry translation"],
          hi: ["मूल पर्चा दिखाया जा रहा है", "अनुवाद फिर से करें"],
          te: ["అసలు చీటీ చూపబడుతోంది", "అనువాదాన్ని మళ్లీ ప్రయత్నించండి"],
          ta: ["அசல் சீட்டு காட்டப்படுகிறது", "மொழிபெயர்ப்பை மீண்டும் முயலவும்"],
        };
        const [original, retryLabel] = labels[language] || labels.en;
        banner.querySelector(".demo-translating-spinner").hidden = !loading;
        $("#prescription-demo-translating-text").textContent = loading
          ? (PRESCRIPTION_UI_I18N[language] || PRESCRIPTION_UI_I18N.en).translatingBanner
          : original;
        const retry = $("#prescription-demo-translation-retry");
        retry.hidden = loading;
        retry.textContent = retryLabel;
        retry.onclick = () => void translateOpenPrescription();
      }

      function translationRequestKey(record, language) {
        return JSON.stringify([record.id, language]);
      }

      async function translateOpenPrescription() {
        if (prescriptionDemo?.isSample !== false) return;
        const record = S.records.find((item) => item.id === prescriptionDemo.recordId);
        const language = activeVoiceLang();
        const updated = await translateSingleRecord(record, language, activeTranslationAbort?.signal);
        if (updated && activePage === "prescription-demo" &&
            prescriptionDemo?.recordId === record.id && activeVoiceLang() === language) {
          populatePrescriptionCardDom(buildRealPrescriptionData(record));
        }
      }

      async function translateSingleRecord(record, language, signal) {
        if (!record || isRecordFullyTranslated(record, language) || signal?.aborted) return false;
        const sourceKey = JSON.stringify(recordTranslationSource(record));
        const key = translationRequestKey(record, language);
        const existing = inflightRecordTranslations.get(key);
        if (existing?.record === record && existing.sourceKey === sourceKey && !existing.signal?.aborted) return existing.task;
        const request = { record, sourceKey, signal, task: null };
        request.task = (async () => {
          try {
            const data = await requestJson(CONFIG.translateEndpoint, {
              language,
              record: JSON.parse(sourceKey),
            }, signal, 45000);
            if (signal?.aborted || inflightRecordTranslations.get(key) !== request ||
                !S.records.includes(record) || sourceKey !== JSON.stringify(recordTranslationSource(record))) return false;
            const translation = normalizeRecordTranslation({ ...data.translation, sourceKey });
            if (!translation.summary.trim() ||
                translation.medicineSchedules.length < Math.min(record.medicines?.length || 0, 20)) return false;
            record.translations ||= {};
            record.translations[language] = translation;
            save();
            return true;
          } catch (_) {
            return false;
          } finally {
            if (inflightRecordTranslations.get(key) === request) inflightRecordTranslations.delete(key);
            renderPrescriptionTranslationStatus();
          }
        })();
        inflightRecordTranslations.set(key, request);
        renderPrescriptionTranslationStatus();
        return request.task;
      }

      async function ensureRecordTranslations(language, signal) {
        if (language === "en") return;
        const missing = personalRecords().filter((record) => !isRecordFullyTranslated(record, language));
        if (!missing.length) return;
        const activeId = (activePage === "prescription-demo" && prescriptionDemo?.recordId) || S.curRecord || "";
        missing.sort((a, b) => (a.id === activeId ? -1 : b.id === activeId ? 1 : 0));
        setLanguageTranslationBusy(true, language);
        try {
          for (let i = 0; i < missing.length; i += 2) {
            if (signal?.aborted) return;
            const batch = missing.slice(i, i + 2);
            const results = await Promise.all(
              batch.map(async (record) => {
                const updated = await translateSingleRecord(record, language, signal);
                if (updated && !signal?.aborted && activeVoiceLang() === language && activePage === "prescription-demo" && prescriptionDemo?.recordId === record.id) {
                  populatePrescriptionCardDom(buildRealPrescriptionData(record));
                }
                return updated;
              }),
            );
            if (signal?.aborted) return;
            if (results.some(Boolean) && activePage !== "chat" && activePage !== "prescription-demo") {
              if (!$("#page-records-content .ocr-correction-disclosure[open]") &&
                  !$("#ocr-review-overlay:not([hidden])")) renderActivePage();
            }
          }
        } finally {
          if (!signal?.aborted) setLanguageTranslationBusy(false, language);
        }
      }

      function updateLangUI() {
        if (langLabel) langLabel.textContent = LANG_MAP[S.lang] || "ENG";
        if (langMenu) {
          langMenu.querySelectorAll("button").forEach((b) => {
            b.classList.toggle("on", b.dataset.lang === S.lang);
          });
        }
        document.querySelectorAll("[data-mobile-lang]").forEach((b) => {
          b.classList.toggle("on", b.dataset.mobileLang === S.lang);
        });
        applyInterfaceLanguage();
        if (typeof syncSettingsUI === "function") syncSettingsUI();
      }
      async function setInterfaceAndVoiceLanguage(nextLang, { translateRecords = true } = {}) {
        if (!["en", "hi", "te", "ta"].includes(nextLang)) return;
        activeTranslationAbort.abort();
        activeTranslationAbort = new AbortController();
        setLanguageTranslationBusy(false, nextLang);
        if (activePage === "prescription-demo") stopPrescriptionNarration();
        stopSpeech();
        S.lang = nextLang;
        S.voiceLang = nextLang;
        assistantSpeechLanguage = ({ en: "en-IN", hi: "hi-IN", te: "te-IN", ta: "ta-IN" })[nextLang] || "";
        save();
        updateLangUI();
        updateSpeechUI();
        renderChat();
        if ($("#prescription-demo-message")) renderPrescriptionDemoMessage();
        renderDrawerChats();
        if (activePage !== "chat") renderActivePage();
        if (translateRecords && nextLang !== "en") {
          await ensureRecordTranslations(nextLang, activeTranslationAbort.signal);
        }
      }
      updateLangUI();

      document.querySelectorAll("[data-mobile-lang]").forEach((b) => {
        b.onclick = async () => {
          const l = b.dataset.mobileLang;
          if (!l) return;
          await setInterfaceAndVoiceLanguage(l);
        };
      });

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
              langMenu.classList.remove("show");
              langBtn.setAttribute("aria-expanded", "false");
              await setInterfaceAndVoiceLanguage(l);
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
      $("#btn-back-chat").onclick = () => {
        if (window.history?.state?.mrdocPage && pageHistoryStack.length > 1) {
          window.history.back();
          return;
        }
        switchPage($("#btn-back-chat").dataset.target || "chat", { fromBack: true });
      };

      // Browser Back / Forward navigation inside the workspace (keeps Brave Back button on last visited view)
      (() => {
        const initialState = window.history?.state;
        if (location.hash === "#page=prescription-demo" && initialState?.prescriptionRecordId) {
          void accountReady.then(() => {
            if (location.hash === "#page=prescription-demo" && !restorePrescriptionRoute(initialState)) {
              switchPage("records");
            }
          });
        } else {
          const initialPage = getHashPage() || activePage || "chat";
          try {
            window.history?.replaceState?.(
              {
                mrdocPage: initialPage,
                curRecord: S.curRecord || null,
                familySelectedMemberId: S.familySelectedMemberId || "",
              },
              "",
              initialPage === "chat" && !location.hash ? location.pathname + location.search : `#page=${encodeURIComponent(initialPage)}`,
            );
          } catch (_) {}
          if (initialPage !== activePage) {
            switchPage(initialPage, { fromPopstate: true });
          }
        }
        window.addEventListener("popstate", (event) => {
          const state = event.state;
          if (state?.prescriptionRecordId && restorePrescriptionRoute(state)) return;
          let targetPage = state?.mrdocPage || getHashPage() || "chat";
          if (targetPage === "prescription-demo" && (!prescriptionDemo || state?.prescriptionRecordId)) {
            targetPage = "records";
          }
          if (state && "curRecord" in state) S.curRecord = state.curRecord;
          if (state && "familySelectedMemberId" in state) S.familySelectedMemberId = state.familySelectedMemberId;
          if ($(`#view-${targetPage}`)) {
            switchPage(targetPage, { fromPopstate: true, fromBack: true });
          }
        });
      })();

      // Big Upload Button in Chat Input Bar + Antigravity-style Drag-Drop & Paste Photo Tray
      let pendingChatAttachments = [];
      const MAX_CHAT_ATTACHMENTS = 4;

      function renderChatAttachmentTray() {
        const tray = $("#bar-attachments");
        const composer = $("#chat-composer");
        if (!tray || !composer) return;
        tray.innerHTML = "";
        const hasItems = pendingChatAttachments.length > 0;
        tray.hidden = !hasItems;
        composer.classList.toggle("has-attachments", hasItems);
        if (!hasItems) return;
        pendingChatAttachments.forEach((item) => {
          const card = document.createElement("div");
          card.className = "bar-thumb-card";
          card.setAttribute("role", "listitem");
          const img = document.createElement("img");
          img.src = item.previewUrl;
          img.alt = item.name || "Attached photo";
          const removeBtn = document.createElement("button");
          removeBtn.type = "button";
          removeBtn.className = "bar-thumb-remove";
          removeBtn.textContent = "×";
          removeBtn.setAttribute("aria-label", `Remove ${item.name || "photo"}`);
          removeBtn.onclick = () => {
            pendingChatAttachments = pendingChatAttachments.filter((entry) => entry.id !== item.id);
            renderChatAttachmentTray();
          };
          card.append(img, removeBtn);
          tray.appendChild(card);
        });
      }

      async function prepareChatImageAttachment(file) {
        const fallbackMime = file.type && file.type.startsWith("image/")
          ? (file.type === "image/jpg" ? "image/jpeg" : file.type)
          : ({ png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" }[String(file.name || "").split(".").pop().toLowerCase()] || "image/jpeg");
        const normalizedMime = ["image/png", "image/jpeg", "image/webp"].includes(fallbackMime) ? fallbackMime : "image/jpeg";
        try {
          const objectUrl = URL.createObjectURL(file);
          try {
            const img = await new Promise((resolve, reject) => {
              const el = new Image();
              el.onload = () => resolve(el);
              el.onerror = reject;
              el.src = objectUrl;
            });
            const maxSide = 1280;
            const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
            const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
            const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const outMime = normalizedMime === "image/png" ? "image/png" : "image/jpeg";
              const dataUrl = canvas.toDataURL(outMime, 0.86);
              if (dataUrl && dataUrl.includes(",")) {
                return { mimeType: outMime, data: dataUrl.split(",", 2)[1], previewUrl: dataUrl };
              }
            }
          } finally {
            URL.revokeObjectURL(objectUrl);
          }
        } catch (_) {}
        const rawB64 = await readFileBase64(file);
        return {
          mimeType: normalizedMime,
          data: rawB64,
          previewUrl: `data:${normalizedMime};base64,${rawB64}`,
        };
      }

      async function addChatImageFiles(files) {
        const list = [...(files || [])].filter(Boolean);
        if (!list.length) return;
        const imageFiles = list.filter((f) => {
          const ext = String(f.name || "").split(".").pop().toLowerCase();
          return (f.type && f.type.startsWith("image/")) || ["png", "jpg", "jpeg", "webp", "gif", "bmp"].includes(ext);
        });
        const nonImage = list.find((f) => !imageFiles.includes(f));
        if (!imageFiles.length && nonImage) {
          confirmUploadFile(nonImage);
          return;
        }
        if (pendingChatAttachments.length >= MAX_CHAT_ATTACHMENTS) {
          notify(`You can attach up to ${MAX_CHAT_ATTACHMENTS} photos per message.`, true);
          return;
        }
        const slots = MAX_CHAT_ATTACHMENTS - pendingChatAttachments.length;
        for (const file of imageFiles.slice(0, slots)) {
          if (!file.size || file.size > 10 * 1024 * 1024) {
            notify("Choose a non-empty photo up to 10 MB.", true);
            continue;
          }
          try {
            const prepared = await prepareChatImageAttachment(file);
            pendingChatAttachments.push({
              id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              name: file.name || `pasted-photo-${pendingChatAttachments.length + 1}.jpg`,
              ...prepared,
            });
          } catch (_) {
            notify("Could not read that photo. Please try another image.", true);
          }
        }
        renderChatAttachmentTray();
        if (imageFiles.length > slots) {
          notify(`Attached ${slots} photo${slots > 1 ? "s" : ""} (up to ${MAX_CHAT_ATTACHMENTS} per message).`);
        }
        $("#inp")?.focus({ preventScroll: true });
      }

      const chatViewEl = $("#view-chat");
      const chatComposerEl = $("#chat-composer");
      if (chatViewEl) {
        for (const evt of ["dragenter", "dragover"]) {
          chatViewEl.addEventListener(evt, (e) => {
            if (![...(e.dataTransfer?.types || [])].includes("Files")) return;
            e.preventDefault();
            chatViewEl.classList.add("drag-over");
            chatComposerEl?.classList.add("drag-over");
          });
        }
        chatViewEl.addEventListener("dragleave", (e) => {
          if (!chatViewEl.contains(e.relatedTarget)) {
            chatViewEl.classList.remove("drag-over");
            chatComposerEl?.classList.remove("drag-over");
          }
        });
        chatViewEl.addEventListener("drop", (e) => {
          if (!e.dataTransfer?.files?.length) return;
          e.preventDefault();
          chatViewEl.classList.remove("drag-over");
          chatComposerEl?.classList.remove("drag-over");
          void addChatImageFiles(e.dataTransfer.files);
        });
      }

      document.addEventListener("paste", (e) => {
        const items = [...(e.clipboardData?.items || [])]
          .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
          .map((item) => item.getAsFile())
          .filter(Boolean);
        const files = items.length
          ? items
          : [...(e.clipboardData?.files || [])].filter((f) => f && f.type.startsWith("image/"));
        if (!files.length) return;
        const activeModalOpen = [
          "#upload-confirm-overlay",
          "#analysis-overlay",
          "#ocr-review-overlay",
          "#settings-overlay",
          "#reminders-overlay",
          "#appointment-guide-overlay",
        ].some((sel) => {
          const node = $(sel);
          return node && !node.hidden;
        });
        if (activeModalOpen) return;
        if (activePage === "chat") {
          e.preventDefault();
          void addChatImageFiles(files);
        } else if (activePage === "records") {
          e.preventDefault();
          confirmUploadFile(files[0], "", () => $("#file-inp")?.click());
        } else if (activePage === "family-records") {
          const targetId = S.familySelectedMemberId || S.familyMembers?.[0]?.id || "";
          if (targetId) {
            e.preventDefault();
            confirmUploadFile(files[0], targetId, () => $("#family-report-file")?.click());
          }
        }
      });

      // Prevent accidental browser tab navigation if files are dropped slightly outside active drop targets
      for (const evt of ["dragover", "drop"]) {
        window.addEventListener(evt, (e) => {
          if ([...(e.dataTransfer?.types || [])].includes("Files")) {
            e.preventDefault();
          }
        });
      }

      const fileInp = $("#file-inp");
      const attachmentToggle = $("#attachment-toggle");
      const attachmentMenu = $("#attachment-menu");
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
          if (file) confirmUploadFile(file, "", () => fileInp.click());
        };
      }
      $("#rec-up").onclick = () => {
        closeAttachmentMenu();
        if (fileInp) fileInp.click();
      };
      $("#rec-take").onclick = () => { closeAttachmentMenu(); $("#file-take").click(); };
      $("#file-take").onchange = (event) => {
        const file = event.target.files?.[0]; event.target.value = "";
        if (file) confirmUploadFile(file, "", () => $("#file-take")?.click());
      };
      $("#upload-retry-btn").onclick = () => {
        if ($("#upload-retry-btn").dataset.chooseFile) {
          const familyPicker = lastUploadFamilyMemberId && $("#family-report-file");
          if (familyPicker) familyPicker.click();
          else fileInp.click();
        } else if (lastUploadFile) handleFileUpload(lastUploadFile, lastUploadFamilyMemberId);
      };
      $("#upload-retry-dismiss").onclick = () => { $("#upload-retry-banner").hidden = true; lastUploadFile = null; lastUploadFamilyMemberId = ""; };


      // Full-screen voice chat overlay with live edge ring, voice-to-voice prompts, and synced Mr.Doc poses.
      const micBtn = $("#mic");
      if (!navigator.mediaDevices?.getUserMedia) {
        micBtn.style.display = "none";
      } else {
        const VOICE_COPY = {
          en: {
            greeting: "Hi, how are you feeling today?",
            interrupted: "I see you have interrupted. What can I do for you?",
            listening: "I'm listening…",
            listeningSpeech: "I'm listening",
            hearing: "Hearing you… keep going",
            hearingBadge: "Hearing your voice",
            listeningBadge: "Listening",
            capturedBadge: "Voice captured",
            transcribing: "Understanding what you said…",
            thinkingBadge: "Thinking",
            speakingBadge: "Mr.Doc",
            retryBadge: "Ready again",
            hintQuiet: "Speak normally — I'll start as soon as I hear you",
            hintHearing: "Pause for 1 second when done, or tap Send below",
            retry: "I didn't hear you clearly, can you repeat",
            noWordsRetry: "I heard sound, but no clear words — could you repeat?",
            serviceErrRetry: "Voice recognition had a hiccup — try speaking again or type your message.",
            thinking: "Thinking…",
            errorReply: "Sorry, I couldn't get a response just now. Could you repeat that?",
          },
          hi: {
            greeting: "नमस्ते, आज आप कैसा महसूस कर रहे हैं?",
            interrupted: "लगता है आपने बीच में रोका है। बताइए, मैं आपकी क्या मदद कर सकता हूँ?",
            listening: "मैं सुन रहा हूँ…",
            listeningSpeech: "मैं सुन रहा हूँ",
            hearing: "आपकी आवाज़ आ रही है… बोलते रहें",
            hearingBadge: "आवाज़ सुन रहे हैं",
            listeningBadge: "सुन रहा हूँ",
            capturedBadge: "आवाज़ रिकॉर्ड हुई",
            transcribing: "आपकी बात समझ रहे हैं…",
            thinkingBadge: "सोच रहा हूँ",
            speakingBadge: "Mr.Doc",
            retryBadge: "फिर से तैयार",
            hintQuiet: "सामान्य आवाज़ में बोलें — मैं सुनने के लिए तैयार हूँ",
            hintHearing: "रुकने पर अपने-आप भेजेगा या नीचे Send दबाएं",
            retry: "मैं आपको स्पष्ट रूप से नहीं सुन पाया, क्या आप दोहरा सकते हैं",
            noWordsRetry: "आवाज़ आई, पर शब्द साफ़ नहीं थे — कृपया दोहराएं",
            serviceErrRetry: "आवाज़ समझने में समस्या हुई — फिर बोलें या टाइप करें।",
            thinking: "सोच रहा हूँ…",
            errorReply: "माफ़ कीजिए, अभी जवाब नहीं मिल पाया। क्या आप फिर से बोल सकते हैं?",
          },
          te: {
            greeting: "నమస్కారం, ఈరోజు మీకు ఎలా అనిపిస్తోంది?",
            interrupted: "మీరు మధ్యలో ఆపినట్లు కనిపిస్తోంది. చెప్పండి, నేను మీకు ఎలా సహాయం చేయగలను?",
            listening: "నేను వింటున్నాను…",
            listeningSpeech: "నేను వింటున్నాను",
            hearing: "మీ మాట వినిపిస్తోంది… కొనసాగించండి",
            hearingBadge: "మీ గొంతు వినిపిస్తోంది",
            listeningBadge: "వింటున్నాను",
            capturedBadge: "మాట రికార్డయింది",
            transcribing: "మీరు చెప్పింది అర్థం చేసుకుంటున్నాను…",
            thinkingBadge: "ఆలోచిస్తున్నాను",
            speakingBadge: "Mr.Doc",
            retryBadge: "మళ్లీ సిద్ధం",
            hintQuiet: "సాధారణంగా మాట్లాడండి — నేను వినడానికి సిద్ధంగా ఉన్నాను",
            hintHearing: "పూర్తయ్యాక ఆగండి లేదా క్రింద Send నొక్కండి",
            retry: "మీరు చెప్పింది స్పష్టంగా వినిపించలేదు, మళ్లీ చెప్పగలరా",
            noWordsRetry: "శబ్దం వినిపించింది కానీ మాటలు స్పష్టంగా లేవు — మళ్లీ చెప్పండి",
            serviceErrRetry: "వాయిస్ సర్వీస్‌లో సమస్య వచ్చింది — మళ్లీ చెప్పండి లేదా టైప్ చేయండి.",
            thinking: "ఆలోచిస్తున్నాను…",
            errorReply: "క్షమించండి, ఇప్పుడు సమాధానం రాలేదు. దయచేసి మళ్లీ చెప్పండి.",
          },
          ta: {
            greeting: "வணக்கம், இன்று நீங்கள் எப்படி உணர்கிறீர்கள்?",
            interrupted: "நீங்கள் இடைமறித்ததைப் பார்க்கிறேன். சொல்லுங்கள், நான் உங்களுக்கு என்ன உதவ வேண்டும்?",
            listening: "நான் கேட்கிறேன்…",
            listeningSpeech: "நான் கேட்கிறேன்",
            hearing: "உங்கள் குரல் கேட்கிறது… தொடருங்கள்",
            hearingBadge: "குரல் கேட்கிறது",
            listeningBadge: "கேட்கிறேன்",
            capturedBadge: "குரல் பதிவானது",
            transcribing: "நீங்கள் சொன்னதை புரிந்துகொள்கிறேன்…",
            thinkingBadge: "யோசிக்கிறேன்",
            speakingBadge: "Mr.Doc",
            retryBadge: "மீண்டும் தயார்",
            hintQuiet: "இயல்பாகப் பேசுங்கள் — உடனே கேட்டுக்கொள்வேன்",
            hintHearing: "முடித்ததும் சிறிது நிறுத்துங்கள் அல்லது Send தட்டவும்",
            retry: "உங்கள் குரல் தெளிவாகக் கேட்கவில்லை, மீண்டும் சொல்ல முடியுமா",
            noWordsRetry: "சத்தம் கேட்டது, ஆனால் வார்த்தைகள் தெளிவாக இல்லை — மீண்டும் சொல்லவும்",
            serviceErrRetry: "குரல் சேவையில் சிக்கல் — மீண்டும் பேசவும் அல்லது தட்டச்சு செய்யவும்.",
            thinking: "யோசிக்கிறேன்…",
            errorReply: "மன்னிக்கவும், இப்போது பதில் கிடைக்கவில்லை. மீண்டும் சொல்லுங்கள்.",
          },
        };
        const voiceCopy = () => VOICE_COPY[activeVoiceLang()] || VOICE_COPY[S.lang] || VOICE_COPY.en;
        const VOICE_SILENCE_MS = 7000;
        const voiceOverlay = $("#voice-recording-overlay");
        const voiceCloseBtn = $("#voice-recording-cancel");
        const voiceStatusEl = $("#voice-recording-status");
        const voiceBadgeEl = $("#voice-recording-badge");
        const voiceHeardEl = $("#voice-recording-heard");
        const voiceHintEl = $("#voice-recording-hint");
        const voiceDoneBtn = $("#voice-recording-done");
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

        let voiceSession = null;

        const stripForSpeech = (text) =>
          String(text || "")
            .replace(/[*_`#>~]/g, "")
            .replace(/^\s*[-•]\s+/gm, "")
            .replace(/\s+/g, " ")
            .trim();

        const splitSpeechChunks = (text) => {
          const clean = stripForSpeech(text);
          if (!clean) return [];
          const sentences = clean.match(/[^.!?।]+[.!?।]*\s*/g) || [clean];
          const chunks = [];
          let buf = "";
          for (const raw of sentences) {
            const part = raw.trim();
            if (!part) continue;
            if (buf && (buf.length + part.length + 1) > 165) {
              chunks.push(buf);
              buf = part;
            } else {
              buf = buf ? `${buf} ${part}` : part;
            }
          }
          if (buf) chunks.push(buf);
          return chunks.length ? chunks : [clean];
        };

        const setVoiceStatusText = (message, { user = false } = {}) => {
          voiceStatusEl.classList.toggle("is-user", Boolean(user));
          if (!message) {
            voiceStatusEl.hidden = true;
            voiceStatusEl.textContent = "";
            return;
          }
          if (voiceStatusEl.textContent !== message || voiceStatusEl.hidden) {
            voiceStatusEl.textContent = message;
            voiceStatusEl.hidden = false;
            voiceStatusEl.style.animation = "none";
            void voiceStatusEl.offsetWidth;
            voiceStatusEl.style.animation = "";
          }
        };

        const setVoiceHeard = (transcript) => {
          if (!voiceHeardEl) return;
          const clean = String(transcript || "").trim();
          if (!clean) {
            voiceHeardEl.hidden = true;
            voiceHeardEl.textContent = "";
            return;
          }
          voiceHeardEl.textContent = `You said: “${clean}”`;
          voiceHeardEl.hidden = false;
        };

        const syncVoiceChrome = (state, hearing = false) => {
          const copy = voiceCopy();
          if (voiceBadgeEl) {
            if (state === "transcribing") voiceBadgeEl.textContent = copy.capturedBadge;
            else if (state === "thinking") voiceBadgeEl.textContent = copy.thinkingBadge;
            else if (state === "speaking") voiceBadgeEl.textContent = copy.speakingBadge;
            else voiceBadgeEl.textContent = hearing ? copy.hearingBadge : copy.listeningBadge;
          }
          if (voiceHintEl) {
            if (state === "listening" || state === "retry") {
              voiceHintEl.textContent = hearing ? copy.hintHearing : copy.hintQuiet;
              voiceHintEl.hidden = false;
            } else {
              voiceHintEl.hidden = true;
              voiceHintEl.textContent = "";
            }
          }
          if (voiceDoneBtn) {
            voiceDoneBtn.hidden = !((state === "listening" || state === "retry") && hearing);
          }
        };

        const setVoiceState = (session, nextState, statusText) => {
          lastAct = Date.now();
          session.current = nextState;
          voiceOverlay.dataset.state = nextState;
          syncVoiceChrome(nextState, Boolean(session.vadSpeaking));
          if (statusText !== undefined) setVoiceStatusText(statusText);
          if (nextState === "thinking" || nextState === "transcribing") setExp("think");
          else if (nextState === "speaking") setExp("look");
          else setExp("listen");
          if (activePage !== "chat") {
            window.MrDocAssistant?.setGuideSpeaking?.(nextState === "speaking");
          }
        };

        const stopCapture = (session) => {
          clearTimeout(session.silenceTimer);
          clearTimeout(session.restartTimer);
          clearTimeout(session.vadSilenceTimer);
          clearTimeout(session.vadMaxTimer);
          session.vadActive = false;
          session.vadSpeaking = false;
          session.vadHighFrames = 0;
          session.vadSpeechFrames = 0;
          session.vadPeakRms = 0;
          session.vadFinishTurn = null;
          voiceOverlay.dataset.hearing = "false";
          if (voiceDoneBtn) voiceDoneBtn.hidden = true;
          if (session.rec) {
            const rec = session.rec;
            session.rec = null;
            rec.onresult = rec.onerror = rec.onend = null;
            try { rec.abort(); } catch (_) {}
          }
          if (session.vadRecorder) {
            const mr = session.vadRecorder;
            session.vadRecorder = null;
            mr.ondataavailable = mr.onstop = mr.onerror = null;
            if (mr.state !== "inactive") {
              try { mr.stop(); } catch (_) {}
            }
          }
        };

        const closeVoiceOverlay = () => {
          if (!voiceSession) return;
          const session = voiceSession;
          voiceSession = null;
          session.alive = false;
          stopCapture(session);
          clearTimeout(session.speakSafetyTimer);
          clearTimeout(session.captionTimer);
          cancelAnimationFrame(session.raf);
          if (session.ttsAbort) {
            session.ttsAbort.abort();
            session.ttsAbort = null;
          }
          if (session.audioEl) {
            session.audioEl.onended = session.audioEl.onerror = null;
            session.audioEl.pause();
            session.audioEl = null;
          }
          if ("speechSynthesis" in window) window.speechSynthesis.cancel();
          window._voUtt = null;
          session.stream?.getTracks().forEach((t) => t.stop());
          session.ctx?.close().catch(() => {});
          cancelPendingChat();
          document.body.classList.remove("voice-active");
          document.body.classList.remove("vo-open");
        const sbEl = document.getElementById("sb");
        const viewChat = document.getElementById("view-chat");
        if (sbEl && viewChat && sbEl.parentElement === voiceOverlay) {
          viewChat.prepend(sbEl);
        }
        voiceOverlay.hidden = true;
          voiceOverlay.removeAttribute("data-state");
          voiceOverlay.dataset.hearing = "false";
          voiceOverlay.style.setProperty("--level", "0");
          setVoiceHeard("");
          setVoiceStatusText("");
          if (voiceHintEl) voiceHintEl.hidden = true;
          if (voiceDoneBtn) voiceDoneBtn.hidden = true;
          micBtn.classList.remove("on");
          micBtn.setAttribute("aria-pressed", "false");
          setExp("happy");
          if (!guideEngine?.isActive()) window.MrDocAssistant?.stopGuideVisual?.();
          if (activePage === "chat") micBtn.focus();
          setTimeout(presentNextReminderPopup, 200);
        };
        guideCloseVoiceOverlay = closeVoiceOverlay;
        window.MrDocCloseVoice = closeVoiceOverlay;
        window.MrDocIsSpeaking = () => Boolean(speechActive || ttsPending || prescriptionNarration);
        window.MrDocStartVoiceChat = (opts = {}) => {
          if (!voiceSession) void startVoiceSession(opts);
        };

        voiceCloseBtn.onclick = closeVoiceOverlay;
        if (voiceDoneBtn) {
          voiceDoneBtn.onclick = () => {
            if (voiceSession?.alive && voiceSession.vadActive && voiceSession.vadSpeaking) {
              voiceSession.vadFinishTurn?.();
            }
          };
        }
        document.addEventListener("keydown", (event) => {
          if (event.key === "Escape" && !voiceOverlay.hidden) {
            event.preventDefault();
            closeVoiceOverlay();
          }
        });

        micBtn.title = "Start voice chat with Mr.Doc";
        micBtn.onclick = () => void startVoiceSession();

        async function startVoiceSession(opts = {}) {
          if (voiceSession) {
            closeVoiceOverlay();
            return;
          }
          if (busy) return;
          const wasInterrupted = Boolean(opts.interrupted || window.MrDocIsSpeaking?.());
          if (curAudio) {
            try { curAudio.volume = 0.08; } catch (_) {}
          }
          stopPrescriptionNarration();
          stopSpeech();

          const session = {
            alive: true,
            current: "listening",
            interruptedOnEntry: wasInterrupted,
            allowBargeIn: true,
            bargeInFrames: 0,
            bargeInTriggered: false,
            speakStartedAt: 0,
            abortSpeaking: null,
            rec: null,
            vadRecorder: null,
            vadActive: false,
            vadSpeaking: false,
            vadHighFrames: 0,
            vadSpeechFrames: 0,
            vadPeakRms: 0,
            vadStartAt: 0,
            vadFinishTurn: null,
            forceBrowserSR: !window.MediaRecorder,
            stream: null,
            ctx: null,
            analyser: null,
            raf: 0,
            silenceTimer: 0,
            restartTimer: 0,
            vadSilenceTimer: 0,
            vadMaxTimer: 0,
            speakSafetyTimer: 0,
            captionTimer: 0,
            audioEl: null,
            idlePrompts: 0,
          };
          voiceSession = session;

          // 1) Mic volume -> --level (0..1) + --vo-angle motion every frame + adaptive VAD
          const startMeter = async () => {
            try {
              session.stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                  echoCancellation: true,
                  noiseSuppression: true,
                  autoGainControl: true,
                },
              });
            } catch (constraintErr) {
              if (constraintErr?.name === "OverconstrainedError") {
                session.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              } else {
                throw constraintErr;
              }
            }
            if (!session.alive) {
              session.stream.getTracks().forEach((t) => t.stop());
              return false;
            }
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
              session.ctx = new AudioCtx();
              session.ctx.resume?.().catch(() => {});
              session.analyser = session.ctx.createAnalyser();
              session.analyser.fftSize = 512;
              session.ctx.createMediaStreamSource(session.stream).connect(session.analyser);
            }
            const buf = session.analyser ? new Uint8Array(session.analyser.fftSize) : null;
            let smooth = 0;
            let angle = 0;
            let lastT = 0;
            let noiseFloor = 0.012;
            const tick = (t) => {
              if (!session.alive) return;
              const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
              lastT = t;
              let target = 0;
              if (session.current === "listening" || session.current === "retry") {
                let rawRms = 0;
                if (session.analyser && buf) {
                  session.analyser.getByteTimeDomainData(buf);
                  let sum = 0;
                  for (const v of buf) sum += ((v - 128) / 128) ** 2;
                  rawRms = Math.sqrt(sum / buf.length);
                }
                const threshold = Math.max(0.018, noiseFloor * 2.4);
                if (session.vadActive) {
                  if (!session.vadStartAt) session.vadStartAt = t;
                  const elapsed = Math.max(0, t - session.vadStartAt);
                  if (!session.vadSpeaking && elapsed < 200) {
                    noiseFloor = Math.max(0.004, Math.min(0.06, noiseFloor * 0.8 + rawRms * 0.2));
                  } else if (!session.vadSpeaking) {
                    noiseFloor = Math.max(0.004, Math.min(0.06, noiseFloor * 0.985 + Math.min(rawRms, noiseFloor * 1.4) * 0.015));
                  }
                  if (elapsed >= 180 && rawRms > threshold) {
                    session.vadHighFrames += 1;
                    session.vadSpeechFrames += 1;
                    session.vadPeakRms = Math.max(session.vadPeakRms, rawRms);
                    if (!session.vadSpeaking && session.vadHighFrames >= 4) {
                      session.vadSpeaking = true;
                      clearTimeout(session.silenceTimer);
                      clearTimeout(session.vadMaxTimer);
                      session.vadMaxTimer = setTimeout(() => {
                        if (session.alive && session.vadSpeaking) session.vadFinishTurn?.();
                      }, 14000);
                      syncVoiceChrome(session.current, true);
                      setVoiceStatusText(voiceCopy().hearing, { user: true });
                    }
                    if (session.vadSpeaking) {
                      clearTimeout(session.vadSilenceTimer);
                      session.vadSilenceTimer = setTimeout(() => {
                        if (session.alive && session.vadActive && session.vadSpeaking) {
                          session.vadFinishTurn?.();
                        }
                      }, 2400);
                    }
                  } else {
                    session.vadHighFrames = 0;
                  }
                }
                const above = Math.max(0, rawRms - noiseFloor * 1.15);
                target = Math.min(1, above * 12);
                const hearingNow = rawRms > Math.max(0.016, noiseFloor * 2.0) || smooth > 0.12;
                voiceOverlay.dataset.hearing = hearingNow ? "true" : "false";
              } else if (session.current === "speaking") {
                voiceOverlay.dataset.hearing = "false";
                target = 0.42 + 0.24 * Math.sin(t / 170);
                if (session.allowBargeIn && session.analyser && buf) {
                  session.analyser.getByteTimeDomainData(buf);
                  let sum = 0;
                  for (const v of buf) sum += ((v - 128) / 128) ** 2;
                  const speakRms = Math.sqrt(sum / buf.length);
                  if (!session.speakStartedAt) session.speakStartedAt = t;
                  if (t - session.speakStartedAt > 420 && speakRms > 0.13) {
                    session.bargeInFrames += 1;
                    if (session.bargeInFrames >= 6 && session.abortSpeaking) {
                      session.bargeInFrames = 0;
                      session.bargeInTriggered = true;
                      if (session.audioEl) {
                        try { session.audioEl.volume = 0.08; } catch (_) {}
                      }
                      session.abortSpeaking();
                    }
                  } else {
                    session.bargeInFrames = 0;
                  }
                }
              } else {
                voiceOverlay.dataset.hearing = "false";
                target = 0.22;
              }
              smooth += (target - smooth) * 0.22;
              let speed = 8; // calm silent motion when waiting without speech
              if (session.current === "thinking" || session.current === "transcribing") speed = 190;
              else if (session.current === "speaking") speed = 80;
              else if (smooth > 0.12) speed = 28 + smooth * 230;
              angle = (angle + speed * dt) % 360;
              voiceOverlay.style.setProperty("--level", smooth.toFixed(3));
              voiceOverlay.style.setProperty("--vo-angle", `${angle.toFixed(1)}deg`);
              session.raf = requestAnimationFrame(tick);
            };
            session.raf = requestAnimationFrame(tick);
            return true;
          };

          // 2) Speak text aloud (showing synced text on screen) and return a Promise
          const speakUtterance = (spokenText) =>
            new Promise((resolve) => {
              const clean = stripForSpeech(spokenText);
              if (!session.alive || !clean || !("speechSynthesis" in window)) {
                resolve();
                return;
              }
              window.speechSynthesis.cancel();
              const u = new SpeechSynthesisUtterance(clean);
              u.lang = speechLanguage();
              u.rate = 1;
              const matchingVoice = window.speechSynthesis
                .getVoices()
                .find((v) => v.lang.toLowerCase().startsWith(S.lang));
              if (matchingVoice) u.voice = matchingVoice;
              window._voUtt = u;
              let finished = false;
              const finishOnce = () => {
                if (finished) return;
                finished = true;
                clearTimeout(session.speakSafetyTimer);
                window._voUtt = null;
                resolve();
              };
              session.speakSafetyTimer = setTimeout(
                finishOnce,
                Math.min(45000, Math.max(7000, clean.length * 140)),
              );
              u.onend = finishOnce;
              u.onerror = finishOnce;
              setTimeout(() => {
                if (!session.alive || finished) return finishOnce();
                try {
                  window.speechSynthesis.speak(u);
                } catch (_) {
                  finishOnce();
                }
              }, 35);
            });

            const speak = async (payload, options = {}) => {
            if (!session.alive) return;
            stopCapture(session);
            session.allowBargeIn = options.allowInterrupt !== false;
            session.bargeInTriggered = false;
            session.bargeInFrames = 0;
            session.speakStartedAt = 0;
            const text = typeof payload === "string" ? payload : payload?.reply || "";
            let audio = typeof payload === "object" ? payload?.audio || "" : "";
            const displayOverride = options.displayText || "";
            const chunks = splitSpeechChunks(text);
            if (!chunks.length && !audio) return;

            setVoiceState(session, "speaking", displayOverride || chunks[0] || "");
            let overlaySpeakPoseStarted = false;
            const beginOverlaySpeakPose = () => {
              if (!session.alive || overlaySpeakPoseStarted) return;
              overlaySpeakPoseStarted = true;
              window.MrDocStage?.speak(text);
              setExp("speak");
            };

            let streamBlobUrl = "";
            if (!audio && text) {
              const ttsCtrl = new AbortController();
              session.ttsAbort = ttsCtrl;
              session.abortSpeaking = () => ttsCtrl.abort();
              const clean = cleanSpeechText(text);
              try {
                const resp = await fetchTtsStreamResponse(clean, ttsCtrl.signal);
                if (resp.ok) {
                  const blob = await resp.blob();
                  if (blob && blob.size) streamBlobUrl = URL.createObjectURL(blob);
                }
              } catch (_) {}
              if (!streamBlobUrl && session.alive && !session.bargeInTriggered) {
                audio = await fetchTtsAudio(text, ttsCtrl.signal);
              }
              if (session.ttsAbort === ttsCtrl) session.ttsAbort = null;
              if (!session.alive || session.bargeInTriggered) {
                session.abortSpeaking = null;
                if (streamBlobUrl) try { URL.revokeObjectURL(streamBlobUrl); } catch (_) {}
                return;
              }
            }

            if (streamBlobUrl || audio) {
              await new Promise((resolve) => {
                const el = new Audio(streamBlobUrl || ("data:audio/wav;base64," + audio));
                session.audioEl = el;
                let idx = 0;
                let settled = false;
                const safetyMs = Math.min(45000, Math.max(9000, stripForSpeech(text).length * 140));
                const audioSafetyTimer = setTimeout(() => { void finishAudio(false); }, safetyMs);
                const scheduleCaptions = () => {
                  beginOverlaySpeakPose();
                  if (!session.alive || chunks.length <= 1 || displayOverride) return;
                  const totalMs = Number.isFinite(el.duration) && el.duration > 0
                    ? el.duration * 1000
                    : Math.max(2500, stripForSpeech(text).length * 65);
                  const stepMs = Math.max(1800, totalMs / chunks.length);
                  const advance = () => {
                    if (!session.alive || session.audioEl !== el) return;
                    idx += 1;
                    if (idx < chunks.length) {
                      setVoiceStatusText(chunks[idx]);
                      session.captionTimer = setTimeout(advance, stepMs);
                    }
                  };
                  session.captionTimer = setTimeout(advance, stepMs);
                };
                const finishAudio = async (fallbackToBrowser) => {
                  if (settled) return;
                  settled = true;
                  clearTimeout(audioSafetyTimer);
                  clearTimeout(session.captionTimer);
                  session.abortSpeaking = null;
                  el.onplaying = el.onended = el.onerror = el.onloadedmetadata = null;
                  session.audioEl = null;
                  if (streamBlobUrl) {
                    try { URL.revokeObjectURL(streamBlobUrl); } catch (_) {}
                    streamBlobUrl = "";
                  }
                  if (fallbackToBrowser && session.alive && !session.bargeInTriggered) {
                    for (const chunk of chunks) {
                      if (!session.alive || session.bargeInTriggered) break;
                      setVoiceStatusText(displayOverride || chunk);
                      beginOverlaySpeakPose();
                      session.abortSpeaking = () => { try { window.speechSynthesis.cancel(); } catch (_) {} };
                      await speakUtterance(chunk);
                    }
                    session.abortSpeaking = null;
                  }
                  resolve();
                };
                session.abortSpeaking = () => {
                  try { el.pause(); } catch (_) {}
                  void finishAudio(false);
                };
                el.onplaying = beginOverlaySpeakPose;
                el.onloadedmetadata = () => { if (!el.paused) scheduleCaptions(); };
                el.onended = () => finishAudio(false);
                el.onerror = () => finishAudio(!session.bargeInTriggered);
                el.play().then(scheduleCaptions).catch(() => finishAudio(!session.bargeInTriggered));
              });
              return;
            }

            for (const chunk of chunks) {
              if (!session.alive || session.bargeInTriggered) break;
              setVoiceStatusText(displayOverride || chunk);
              beginOverlaySpeakPose();
              session.abortSpeaking = () => { try { window.speechSynthesis.cancel(); } catch (_) {} };
              await speakUtterance(chunk);
            }
            session.abortSpeaking = null;
          };

          const handleTranscript = async (transcript) => {
            if (!session.alive || !transcript) return;
            session.idlePrompts = 0;
            stopCapture(session);
            setVoiceHeard(transcript);
            setVoiceState(session, "thinking", voiceCopy().thinking);
            try {
              const result = await send(transcript, { fromVoiceOverlay: true });
              if (result?.handoff || !session.alive) return;
              if (result) {
                setVoiceHeard("");
                await speak(result);
                if (session.alive && session.bargeInTriggered) {
                  session.bargeInTriggered = false;
                  await speak(voiceCopy().interrupted, { allowInterrupt: false });
                }
              }
            } catch (err) {
              console.error("[VoiceChat]", err);
              if (!session.alive) return;
              setVoiceHeard("");
              await speak(voiceCopy().errorReply);
            }
            if (!session.alive) return;
            setVoiceHeard("");
            if (session.alive) listen();
          };

          const voiceCommandHelp = document.querySelector("#voice-command-help");
          if (voiceCommandHelp) voiceCommandHelp.onclick = () => { if (session.alive) handleTranscript("voice help"); };

          const retryOrCloseVoice = async (promptText) => {
            if (!session.alive) return;
            session.idlePrompts += 1;
            if (session.idlePrompts >= 2) {
              closeVoiceOverlay();
              return;
            }
            if (promptText) await speak(promptText);
            if (session.alive) listen({ keepStatus: true });
          };

          // 3) Listen using adaptive VAD + MediaRecorder -> /api/transcribe (with SpeechRecognition fallback)
          const listenWithBrowserSR = ({ keepStatus = false } = {}) => {
            if (!session.alive) return;
            stopCapture(session);
            if (!SR) {
              notify("Voice transcription needs a Sarvam or Gemini API key, or browser speech support.", true);
              closeVoiceOverlay();
              return;
            }
            setVoiceState(session, "listening", keepStatus ? undefined : voiceCopy().listening);
            let heard = false;
            let fatalError = false;
            let srRetries = 0;
            const MAX_SR_RETRIES = 4;

            const scheduleSilencePrompt = () => {
              clearTimeout(session.silenceTimer);
              session.silenceTimer = setTimeout(async () => {
                if (heard || !session.alive) return;
                heard = true;
                stopCapture(session);
                session.idlePrompts += 1;
                if (session.idlePrompts >= 2) { closeVoiceOverlay(); return; }
                await speak(voiceCopy().retry);
                if (session.alive) listen({ keepStatus: true });
              }, VOICE_SILENCE_MS);
            };
            scheduleSilencePrompt();

            const startRec = () => {
              if (!session.alive || heard || fatalError) return;
              const rec = new SR();
              session.rec = rec;
              rec.lang = speechLanguage();
              rec.interimResults = true;
              rec.maxAlternatives = 1;
              rec.onresult = (e) => {
                if (!session.alive || heard) return;
                let finalText = "";
                let interimText = "";
                for (let i = e.resultIndex; i < e.results.length; i += 1) {
                  const text = e.results[i][0]?.transcript || "";
                  if (e.results[i].isFinal) finalText += text;
                  else interimText += text;
                }
                const live = (finalText || interimText).trim();
                if (live) {
                  srRetries = 0;
                  scheduleSilencePrompt();
                  setVoiceStatusText(`“${live}”`, { user: true });
                }
                if (finalText.trim()) {
                  heard = true;
                  handleTranscript(finalText.trim());
                }
              };
              rec.onerror = (event) => {
                const err = event?.error;
                if (err === "not-allowed" || err === "service-not-allowed" || err === "audio-capture") {
                  fatalError = true;
                  clearTimeout(session.silenceTimer);
                  notify("Microphone permission is needed for voice chat.", true);
                  closeVoiceOverlay();
                  return;
                }
                if (err === "network" || err === "language-not-supported") {
                  srRetries += 2;
                }
              };
              rec.onend = () => {
                if (session.alive && !heard && !fatalError) {
                  srRetries += 1;
                  if (srRetries >= MAX_SR_RETRIES) {
                    fatalError = true;
                    clearTimeout(session.silenceTimer);
                    void retryOrCloseVoice(voiceCopy().serviceErrRetry);
                    return;
                  }
                  session.restartTimer = setTimeout(startRec, 180);
                }
              };
              try {
                rec.start();
              } catch (_) {
                if (session.alive && !heard && !fatalError) {
                  srRetries += 1;
                  if (srRetries >= MAX_SR_RETRIES) {
                    fatalError = true;
                    clearTimeout(session.silenceTimer);
                    void retryOrCloseVoice(voiceCopy().serviceErrRetry);
                    return;
                  }
                  session.restartTimer = setTimeout(startRec, 250);
                }
              }
            };
            startRec();
          };

          const listen = ({ keepStatus = false } = {}) => {
            if (!session.alive) return;
            stopCapture(session);
            setVoiceHeard("");
            if (session.forceBrowserSR || !window.MediaRecorder) {
              listenWithBrowserSR({ keepStatus });
              return;
            }
            setVoiceState(session, "listening", keepStatus ? undefined : voiceCopy().listening);
            const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]
              .find((type) => MediaRecorder.isTypeSupported(type)) || "";
            const chunks = [];
            let recorder;
            try {
              recorder = mimeType ? new MediaRecorder(session.stream, { mimeType }) : new MediaRecorder(session.stream);
            } catch (_) {
              session.forceBrowserSR = true;
              listenWithBrowserSR({ keepStatus });
              return;
            }

            let finished = false;
            session.vadRecorder = recorder;
            session.vadActive = true;
            session.vadSpeaking = false;
            session.vadHighFrames = 0;
            session.vadSpeechFrames = 0;
            session.vadPeakRms = 0;
            session.vadStartAt = 0;

            const finishTurn = () => {
              if (!session.alive || finished) return;
              finished = true;
              session.vadActive = false;
              clearTimeout(session.silenceTimer);
              clearTimeout(session.vadSilenceTimer);
              clearTimeout(session.vadMaxTimer);
              if (voiceDoneBtn) voiceDoneBtn.hidden = true;
              if (recorder.state !== "inactive") {
                try { recorder.stop(); } catch (_) {}
              }
            };
            session.vadFinishTurn = finishTurn;

            session.silenceTimer = setTimeout(() => {
              if (!session.alive || finished || session.vadSpeaking) return;
              finished = true;
              stopCapture(session);
              void retryOrCloseVoice(voiceCopy().retry);
            }, VOICE_SILENCE_MS);

            session.vadMaxTimer = setTimeout(() => {
              if (session.vadSpeaking) finishTurn();
            }, 14000);

            recorder.ondataavailable = (e) => {
              if (e.data?.size) chunks.push(e.data);
            };
            recorder.onstop = async () => {
              if (!session.alive || !session.vadSpeaking) return;
              if (session.vadSpeechFrames < 4 || session.vadPeakRms < 0.02) {
                await retryOrCloseVoice(voiceCopy().retry);
                return;
              }
              const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
              if (!blob.size) {
                await retryOrCloseVoice(voiceCopy().retry);
                return;
              }
              setVoiceState(session, "transcribing", voiceCopy().transcribing);
              try {
                const bytes = new Uint8Array(await blob.arrayBuffer());
                let binary = "";
                for (let offset = 0; offset < bytes.length; offset += 0x8000) {
                  binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
                }
                const data = await requestJson(CONFIG.transcribeEndpoint, {
                  audio: btoa(binary),
                  mimeType: (blob.type || mimeType || "audio/webm").split(";")[0],
                  language: speechLanguage().slice(0, 2),
                }, undefined, 20000);
                const transcript = data?.text?.trim();
                if (!session.alive) return;
                if (transcript) {
                  setVoiceHeard(transcript);
                  setVoiceStatusText(voiceCopy().thinking);
                  await new Promise((r) => setTimeout(r, 450));
                  if (!session.alive) return;
                  await handleTranscript(transcript);
                } else {
                  await retryOrCloseVoice(voiceCopy().noWordsRetry);
                }
              } catch (err) {
                if (!session.alive) return;
                if (SR && !session.forceBrowserSR) {
                  notify("Server speech input is unavailable. Switching to browser speech input.");
                  session.forceBrowserSR = true;
                  listenWithBrowserSR({ keepStatus });
                  return;
                }
                await retryOrCloseVoice(voiceCopy().serviceErrRetry);
              }
            };
            recorder.start(150);
          };

          try {
            const ready = await startMeter();
            if (!ready || !session.alive) return;
            document.body.classList.add("voice-active");
            document.body.classList.add("vo-open");
        const sbEl = document.getElementById("sb");
        if (sbEl && sbEl.parentElement !== voiceOverlay) {
          voiceOverlay.insertBefore(sbEl, voiceOverlay.querySelector(".vo-stage"));
        }
        voiceOverlay.hidden = false;
            micBtn.classList.add("on");
            micBtn.setAttribute("aria-pressed", "true");
            voiceCloseBtn.focus();
            if (activePage !== "chat") {
              window.MrDocAssistant?.startGuideVisual?.({ text: "", stepLabel: "", targetRect: null });
            }
            if (session.interruptedOnEntry) {
              await speak(voiceCopy().interrupted, { allowInterrupt: false });
              if (session.alive) listen();
              return;
            }
            await speak(voiceCopy().greeting);
            if (session.alive && session.bargeInTriggered) {
              session.bargeInTriggered = false;
              await speak(voiceCopy().interrupted, { allowInterrupt: false });
              if (session.alive) listen();
              return;
            }
            if (!session.alive) return;
            await speak(voiceCopy().listeningSpeech, { displayText: voiceCopy().listening, allowInterrupt: false });
            if (session.alive) listen();
          } catch (error) {
            closeVoiceOverlay();
            const isNative = Boolean(window.Capacitor?.isNativePlatform?.() || window.MRDOC_NATIVE_APP);
            const messages = {
              NotAllowedError: isNative
                ? "Microphone access is blocked. Allow Microphone permission for Mr.Doc in Android App Settings, then try again."
                : "Microphone access is blocked. Allow microphone access for localhost in your browser settings, then try again.",
              NotFoundError: "No microphone was found. Connect a microphone or type your message.",
              NotReadableError: "The microphone is busy in another app. Close that app and try again.",
              SecurityError: "Microphone access requires a secure page. Open Mr.Doc using localhost.",
            };
            notify(messages[error?.name] || `Voice chat could not start${error?.name ? ` (${error.name})` : ""}. Check microphone access and try again.`, true);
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

      const settingsOverlay = $("#settings-overlay");
      const settingsBtn = $("#drawer-settings-btn");
      const settingsClose = $("#settings-close");
      const voiceStyleHintsByLang = {
        en: { spark: "Upbeat, crisp Sarvam voice", clone: "Your custom cloned voice", calm: "Gentle, soothing bedside tone" },
        hi: { spark: "साफ़ और जोशीली आवाज़", clone: "आपकी अपनी क्लोन आवाज़", calm: "शांत, भरोसेमंद डॉक्टर जैसी आवाज़" },
        te: { spark: "స్పష్టమైన ఉత్సాహభరితమైన వాయిస్", clone: "మీ స్వంత క్లోన్ వాయిస్", calm: "ప్రశాంతమైన, సున్నితమైన వాయిస్" },
        ta: { spark: "தெளிவான உற்சாகமான குரல்", clone: "உங்கள் தனிப்பயன் குரல்", calm: "அமைதியான, ஆறுதலான குரல்" },
      };
      const voiceStyleHints = voiceStyleHintsByLang.en;
      const voicePreviewSamples = {
        en: "Hey! I'm Mr.Doc — ready to help make your health clear and easy!",
        hi: "नमस्ते! मैं मिस्टर डॉक हूँ — आपकी रिपोर्ट और सेहत को आसान भाषा में समझाने के लिए तैयार!",
        te: "హలో! నేను Mr.Doc — మీ ఆరోగ్యాన్ని సులభంగా అర్థం చేసుకోవడానికి సిద్ధంగా ఉన్నాను!",
        ta: "வணக்கம்! நான் Mr.Doc — உங்கள் உடல்நலத்தை எளிய மொழியில் விளக்கத் தயாராக இருக்கிறேன்!",
      };
      syncSettingsUI = () => {
        if (!settingsOverlay) return;
        const voiceToggle = $("#settings-voice-toggle");
        if (voiceToggle) voiceToggle.setAttribute("aria-checked", String(Boolean(voice)));
        const style = S.voiceStyle || "spark";
        const energy = S.voiceEnergy || "energetic";
        const pace = Number(S.voicePace) || (style === "calm" ? 0.98 : 1.08);
        settingsOverlay.querySelectorAll("[data-voice-style]").forEach((btn) => {
          btn.classList.toggle("on", btn.dataset.voiceStyle === style);
        });
        settingsOverlay.querySelectorAll("[data-voice-energy]").forEach((btn) => {
          btn.classList.toggle("on", btn.dataset.voiceEnergy === energy);
        });
        const paceInput = $("#settings-voice-pace");
        const paceVal = $("#settings-voice-pace-val");
        if (paceInput) paceInput.value = pace.toFixed(2);
        if (paceVal) paceVal.textContent = `${pace.toFixed(2)}×`;
        const hintEl = $("#settings-voice-hint");
        if (hintEl) {
          const langHints = voiceStyleHintsByLang[S.lang] || voiceStyleHintsByLang.en;
          hintEl.textContent = langHints[style] || langHints.spark;
        }
        const previewBtn = $("#settings-voice-preview");
        if (previewBtn) {
          const previewActive = speechActive || ttsPending;
          previewBtn.textContent = previewActive ? tr("stopPreview") : tr("testVoice");
        }
        const curTheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
        settingsOverlay.querySelectorAll("[data-settings-theme]").forEach((btn) => {
          btn.classList.toggle("on", btn.dataset.settingsTheme === curTheme);
        });
        const langSelect = $("#settings-lang-select");
        if (langSelect) langSelect.value = S.lang || "en";
        const readerToggle = $("#settings-reader-toggle");
        if (readerToggle) readerToggle.setAttribute("aria-checked", String(Boolean(S.readerMode)));
        const notifStatus = $("#settings-notif-status");
        const notifBtn = $("#settings-notifications-btn");
        if (notifStatus && notifBtn) {
          if (!("Notification" in window)) {
            notifStatus.textContent = "Not supported in this browser";
            notifBtn.disabled = true;
          } else if (Notification.permission === "granted") {
            notifStatus.textContent = "Notifications enabled on this device";
            notifBtn.textContent = "Enabled";
            notifBtn.disabled = true;
          } else if (Notification.permission === "denied") {
            notifStatus.textContent = "Blocked in browser site settings";
            notifBtn.textContent = "Blocked";
            notifBtn.disabled = true;
          } else {
            notifStatus.textContent = "Allow alerts for saved reminders";
            notifBtn.textContent = "Enable";
            notifBtn.disabled = false;
          }
        }
      };
      const openSettingsModal = (open) => {
        if (!settingsOverlay) return;
        if (open) {
          if (!document.body.classList.contains("sidebar-persistent")) openDrawer(false);
          syncSettingsUI();
          settingsOverlay.hidden = false;
          settingsBtn?.setAttribute("aria-expanded", "true");
          settingsClose?.focus();
        } else {
          settingsOverlay.hidden = true;
          settingsBtn?.setAttribute("aria-expanded", "false");
        }
      };
      if (settingsBtn && settingsOverlay) {
        settingsBtn.onclick = () => openSettingsModal(settingsOverlay.hidden);
        settingsClose?.addEventListener("click", () => openSettingsModal(false));
        settingsOverlay.addEventListener("click", (event) => {
          if (event.target === settingsOverlay) openSettingsModal(false);
        });
        $("#settings-voice-toggle")?.addEventListener("click", () => {
          ensureVoiceFxContext();
          voice = S.voice = !voice;
          save();
          if (!voice) stopSpeech();
          updateSpeechUI();
        });
        settingsOverlay.querySelectorAll("[data-voice-style]").forEach((btn) => {
          btn.addEventListener("click", () => {
            ensureVoiceFxContext();
            const style = btn.dataset.voiceStyle;
            if (!["spark", "clone", "calm"].includes(style)) return;
            const prev = S.voiceStyle || "spark";
            S.voiceStyle = style;
            if (style === "calm" && (prev !== "calm" && Number(S.voicePace) === 1.08)) S.voicePace = 0.98;
            else if (style !== "calm" && (prev === "calm" && Number(S.voicePace) === 0.98)) S.voicePace = 1.08;
            save();
            updateSpeechUI();
          });
        });
        settingsOverlay.querySelectorAll("[data-voice-energy]").forEach((btn) => {
          btn.addEventListener("click", () => {
            ensureVoiceFxContext();
            const energy = btn.dataset.voiceEnergy;
            if (!["soft", "balanced", "energetic"].includes(energy)) return;
            S.voiceEnergy = energy;
            save();
            updateSpeechUI();
          });
        });
        $("#settings-voice-pace")?.addEventListener("input", (event) => {
          const val = Math.min(1.3, Math.max(0.85, Number(event.target.value) || 1.08));
          S.voicePace = Math.round(val * 100) / 100;
          const paceVal = $("#settings-voice-pace-val");
          if (paceVal) paceVal.textContent = `${S.voicePace.toFixed(2)}×`;
        });
        $("#settings-voice-pace")?.addEventListener("change", () => {
          save();
          syncSettingsUI();
        });
        $("#settings-voice-preview")?.addEventListener("click", () => {
          ensureVoiceFxContext();
          if (speechActive || ttsPending) {
            stopSpeech();
            return;
          }
          const sample = voicePreviewSamples[activeVoiceLang()] || voicePreviewSamples.en;
          speakText(sample, "", true);
        });
        settingsOverlay.querySelectorAll("[data-settings-theme]").forEach((btn) => {
          btn.addEventListener("click", () => {
            setColorTheme(btn.dataset.settingsTheme, btn);
          });
        });
        $("#settings-lang-select")?.addEventListener("change", async (event) => {
          const lang = event.target.value;
          if (!["en", "hi", "te", "ta"].includes(lang) || (lang === S.lang && lang === S.voiceLang)) return;
          await setInterfaceAndVoiceLanguage(lang);
        });
        $("#settings-reader-toggle")?.addEventListener("click", () => {
          S.readerMode = !S.readerMode;
          if (!save()) { S.readerMode = !S.readerMode; return; }
          document.body.classList.toggle("reader-mode", S.readerMode);
          if (activePage === "me") renderProfilePage();
          syncSettingsUI();
        });
        $("#settings-notifications-btn")?.addEventListener("click", async () => {
          if (!("Notification" in window)) return notify("This browser does not support system notifications.", true);
          const permission = await Notification.requestPermission();
          syncSettingsUI();
          notify(permission === "granted" ? "Notifications are enabled for reminders on this device." : "Notification permission was not enabled.", permission !== "granted");
        });
        $("#settings-open-health-btn")?.addEventListener("click", () => {
          openSettingsModal(false);
          switchPage("me");
        });
        settingsOverlay.querySelector("#delete-all-records")?.addEventListener("click", clearAllSavedHealthData);
      }
      if (window.location.protocol !== "file:") {
        (window.MrDocAccount?.fetch ? window.MrDocAccount.fetch(CONFIG.authConfigEndpoint) : fetch(CONFIG.authConfigEndpoint, { credentials: "same-origin" }))
          .then((r) => (r.ok ? r.json() : null))
          .then((cfg) => {
            const cloneBtn = $("#settings-voice-clone");
            if (cloneBtn && cfg?.clonedVoiceAvailable) cloneBtn.hidden = false;
          })
          .catch(() => {});
      }
      $("#dismiss-status").onclick = () => {
        $("#app-status").hidden = true;
      };
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          langMenu.classList.remove("show");
          langBtn.setAttribute("aria-expanded", "false");
          if (settingsOverlay && !settingsOverlay.hidden) openSettingsModal(false);
        }
        if (event.key === "Tab" && $("#drawer").classList.contains("open")) {
          const elements = [
            ...$("#drawer").querySelectorAll("button, [href], input"),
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
      if (currentAssistantState().drafts.length) assistantUi?.revealPending(currentAssistantState().drafts[0].id);
      $("#drawer").inert = true;
      if (storageWarning) notify(storageWarning, true);

      const LOGOUT_ICON_SVG = '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
      const LOGIN_ICON_SVG = '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>';

      function confirmSignOutDialog(isGuest = false) {
        return new Promise((resolve) => {
          document.getElementById("signout-confirm-overlay")?.remove();
          const overlay = document.createElement("div");
          overlay.id = "signout-confirm-overlay";
          overlay.className = "signout-confirm-overlay";
          const title = isGuest ? "Log out of this guest account?" : "Sign out of Mr.Doc?";
          const desc = isGuest
            ? "You are browsing in Guest mode (Instant Home Access). Logging out will return you to the Sign In screen."
            : "Your health profile, records, and chats remain saved securely in Supabase.";
          const cancelLabel = isGuest ? "Stay here" : "Stay signed in";
          const okLabel = isGuest ? "Log out guest" : "Sign out";
          overlay.innerHTML = `<div class="signout-confirm-card" role="dialog" aria-modal="true" aria-labelledby="signout-confirm-title">
            <div class="signout-confirm-icon" aria-hidden="true">${LOGOUT_ICON_SVG}</div>
            <h3 id="signout-confirm-title">${title}</h3>
            <p>${desc}</p>
            <div class="signout-confirm-actions">
              <button type="button" class="signout-cancel-btn">${cancelLabel}</button>
              <button type="button" class="signout-proceed-btn">${okLabel}</button>
            </div>
          </div>`;
          const finish = (choice) => {
            window.removeEventListener("keydown", onKey);
            overlay.remove();
            resolve(choice);
          };
          const onKey = (e) => { if (e.key === "Escape") finish(false); };
          window.addEventListener("keydown", onKey);
          overlay.addEventListener("click", (e) => { if (e.target === overlay) finish(false); });
          overlay.querySelector(".signout-cancel-btn").onclick = () => finish(false);
          overlay.querySelector(".signout-proceed-btn").onclick = () => finish(true);
          document.body.appendChild(overlay);
          overlay.querySelector(".signout-cancel-btn").focus();
        });
      }

      function setActionLoadingOverlay(active, message = "Please wait…") {
        let overlay = document.getElementById("mrdoc-action-loading");
        if (!active) {
          overlay?.remove();
          return;
        }
        if (!overlay) {
          overlay = document.createElement("div");
          overlay.id = "mrdoc-action-loading";
          overlay.className = "mrdoc-action-loading";
          overlay.setAttribute("role", "status");
          overlay.setAttribute("aria-live", "polite");
          overlay.innerHTML = `<div class="mrdoc-action-loading-card"><span class="mrdoc-action-spinner" aria-hidden="true"></span><span class="mrdoc-action-loading-text"></span></div>`;
          document.body.appendChild(overlay);
        }
        const textEl = overlay.querySelector(".mrdoc-action-loading-text");
        if (textEl) textEl.textContent = message;
      }

      const signOutButton = $("#drawer-signout-btn");
      if (signOutButton) {
        signOutButton.onclick = async () => {
          if (!cloudAuth) {
            const confirmedGuest = await confirmSignOutDialog(true);
            if (!confirmedGuest) return;
            setActionLoadingOverlay(true, "Signing out…");
            try { localStorage.setItem("mrdoc_guest_workspace", JSON.stringify(S)); } catch (_) {}
            localStorage.removeItem("carely");
            localStorage.removeItem("mrdoc_account_id");
            localStorage.removeItem("mrdoc_cloud_dirty");
            localStorage.removeItem("mrdoc_cloud_updated_at");
            localStorage.removeItem("mrdoc_guest_mode");
            window.location.href = "/entry/index.html?auth=1";
            return;
          }
          const confirmed = await confirmSignOutDialog(false);
          if (!confirmed) return;
          setActionLoadingOverlay(true, "Signing out…");
          try {
            clearTimeout(cloudSaveTimer);
            const saved = await syncAccountWorkspace();
            if (!saved) {
              setActionLoadingOverlay(false);
              const forceSignOut = await confirmAction({
                title: "Sign out without finishing cloud sync?",
                message: "Your latest changes on this device could not be synced right now. Stay signed in to retry, or sign out anyway.",
                confirmLabel: "Sign out anyway",
                cancelLabel: "Stay signed in",
              });
              if (!forceSignOut) return;
              setActionLoadingOverlay(true, "Signing out…");
            }
            const response = await window.MrDocAccount.fetch("/api/auth/logout", {
              method: "POST",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json", "X-CSRF-Token": cloudAuth.csrfToken },
              body: "{}",
            });
            if (!response.ok) throw new Error("Sign out could not be completed. Check your connection and try again.");
          } catch (error) {
            setActionLoadingOverlay(false);
            notify(error.message, true);
            return;
          }
          cloudAuth = null;
          window.MrDocAccount?.acceptSession?.(null);
          window.mrdocCsrfToken = "";
          localStorage.removeItem("mrdoc_auth_completed");
          localStorage.setItem("mrdoc_has_signed_out", "1");
          localStorage.removeItem("carely");
          localStorage.removeItem("mrdoc_account_id");
          localStorage.removeItem("mrdoc_auth_email");
          localStorage.removeItem("mrdoc_auth_username");
          localStorage.removeItem("mrdoc_cloud_dirty");
          localStorage.removeItem("mrdoc_cloud_updated_at");
          localStorage.removeItem("mrdoc_guest_mode");
          window.location.href = "/entry/index.html?auth=1";
        };
      }

      async function restoreAccountSession() {
        if (window.location.protocol === "file:") return;
        if (localStorage.getItem("mrdoc_guest_mode") === "1") return;
        try {
          const response = await (window.MrDocAccount?.fetch
            ? window.MrDocAccount.fetch("/api/auth/session", { cache: "no-store" })
            : fetch(apiUrl("/api/auth/session"), { credentials: "same-origin", cache: "no-store" }));
          const result = await response.json();
          if (!response.ok || !result.authenticated || !result.user) {
            if (response.status === 401 || (response.ok && result && result.authenticated === false)) {
              localStorage.removeItem("mrdoc_auth_completed");
            }
            if (signOutButton) {
              signOutButton.hidden = false;
              signOutButton.dataset.label = "Sign in";
              signOutButton.setAttribute("aria-label", "Sign in");
              signOutButton.innerHTML = `${LOGIN_ICON_SVG}<span class="drawer-signout-label">Sign in</span>`;
              layoutSidebarNavigation();
            }
            return;
          }
          cloudAuth = {
            user: result.user,
            csrfToken: result.csrfToken,
            ...(result.accessToken ? { accessToken: result.accessToken } : {}),
          };
          window.MrDocAccount.acceptSession(cloudAuth);
          window.mrdocCsrfToken = result.csrfToken || "";
          if (signOutButton) {
            signOutButton.hidden = false;
            signOutButton.dataset.label = `Sign out (${result.user.username || result.user.email})`;
            signOutButton.setAttribute("aria-label", "Sign out");
            signOutButton.innerHTML = `${LOGOUT_ICON_SVG}<span class="drawer-signout-label">Sign out</span>`;
            layoutSidebarNavigation();
          }
          const dataResponse = await window.MrDocAccount.fetch("/api/account/data", { credentials: "same-origin", cache: "no-store" });
          const workspace = await dataResponse.json();
          if (!dataResponse.ok || !workspace.success) return;
          const currentAccount = localStorage.getItem("mrdoc_account_id");
          const remoteObj = workspace.data && typeof workspace.data === "object" ? workspace.data : null;
          const isDirty = localStorage.getItem("mrdoc_cloud_dirty") === "1";
          const localUpdatedAt = localStorage.getItem("mrdoc_cloud_updated_at") || "";
          const remoteUpdatedAt = workspace.updatedAt || "";
          const hydratedRemote = remoteObj ? hydrateWorkspaceState(remoteObj) : null;
          const sameAsRemote = Boolean(hydratedRemote && workspaceMeaningfullyEqual(hydratedRemote, S));
          const timestampStale = Boolean(remoteUpdatedAt && localUpdatedAt && !sameCloudTimestamp(remoteUpdatedAt, localUpdatedAt));
          const localHasRealData = Boolean(
            S.records?.length ||
            S.appointments?.length ||
            S.healthItems?.length ||
            S.reminders?.length ||
            S.familyMembers?.length ||
            S.chats?.some((c) => c.msgs?.length || c.assistantState?.drafts?.length)
          );
          if (currentAccount !== result.user.id || (!isDirty && remoteObj) || (isDirty && sameAsRemote && remoteObj)) {
            S = hydrateWorkspaceState(remoteObj || { profile: { name: result.user.username || "" } });
            localStorage.setItem("carely", JSON.stringify(S));
            localStorage.setItem("mrdoc_account_id", result.user.id);
            localStorage.setItem("mrdoc_cloud_dirty", "0");
            if (remoteUpdatedAt) localStorage.setItem("mrdoc_cloud_updated_at", remoteUpdatedAt);
            else localStorage.removeItem("mrdoc_cloud_updated_at");
          } else if (!remoteObj && !localHasRealData) {
            localStorage.setItem("mrdoc_account_id", result.user.id);
            if (remoteUpdatedAt) localStorage.setItem("mrdoc_cloud_updated_at", remoteUpdatedAt);
            else localStorage.removeItem("mrdoc_cloud_updated_at");
            localStorage.setItem("mrdoc_cloud_dirty", "0");
          } else if (isDirty && timestampStale) {
            setWorkspaceSyncStatus("error");
            notify(
              "Newer workspace changes exist on another tab or device. Reload to avoid overwriting newer records. Your latest changes remain on this device.",
              true,
              { actionLabel: "Reload", onAction: reloadLatestCloudWorkspace },
            );
          } else if (isDirty) {
            queueAccountSync();
          }
          localStorage.setItem("mrdoc_auth_email", result.user.email || "");
          localStorage.setItem("mrdoc_auth_username", result.user.username || "");
          localStorage.setItem("mrdoc_auth_completed", "1");
          document.body.classList.toggle("reader-mode", S.readerMode);
          voice = S.voice;
          updateLangUI();
          updateSpeechUI();
          renderChat();
          renderDrawerChats();
          if (currentAssistantState().drafts.length) assistantUi?.revealPending(currentAssistantState().drafts[0].id);
          if (activePage !== "chat") renderActivePage();
          if (!timestampStale || !isDirty || sameAsRemote) {
            setWorkspaceSyncStatus(localStorage.getItem("mrdoc_cloud_dirty") === "1" ? "syncing" : "synced");
          }
          return true;
        } catch (_) {
          cloudAuth = null;
          window.MrDocAccount?.acceptSession?.(null);
          window.mrdocCsrfToken = "";
        }
      }
      accountReady = restoreAccountSession();
      window.addEventListener("afterprint", () =>
        document.body.classList.remove("printing-record", "printing-visit-summary"),
      );

      function syncSidebarPresentation() {
        const docked = window.matchMedia("(min-width: 768px)").matches &&
          !document.body.classList.contains("touring");
        const drawer = $("#drawer");
        document.body.classList.toggle("sidebar-persistent", docked);
        if (docked) {
          drawer.classList.add("open");
          drawer.setAttribute("role", "complementary");
          drawer.removeAttribute("aria-modal");
          drawer.inert = false;
          $("#drawer-backdrop").classList.remove("open");
          $("#app-main").inert = false;
          $(".top-bar").inert = false;
          const expanded = document.body.classList.contains("sidebar-expanded");
          $("#burger-btn").setAttribute("aria-expanded", String(expanded));
          $("#burger-btn").setAttribute("aria-label", expanded ? "Collapse sidebar" : "Expand sidebar");
          const railToggle = $("#drawer-rail-toggle");
          if (railToggle) {
            railToggle.setAttribute("aria-expanded", String(expanded));
            railToggle.setAttribute("aria-label", expanded ? "Collapse sidebar" : "Expand sidebar");
            railToggle.dataset.label = expanded ? "Collapse sidebar" : "Expand sidebar";
            railToggle.title = expanded ? "Collapse sidebar" : "Expand sidebar";
          }
          drawer.querySelectorAll("[data-label]").forEach((item) => {
            const label = item.dataset.label || "";
            if (!item.getAttribute("aria-label") && label) item.setAttribute("aria-label", label);
            if (!expanded && label) item.title = label;
            else if (expanded && item !== railToggle) item.removeAttribute("title");
          });
          layoutSidebarNavigation();
        } else {
          document.body.classList.remove("sidebar-expanded");
          drawer.classList.remove("open");
          drawer.setAttribute("role", "dialog");
          drawer.setAttribute("aria-modal", "true");
          drawer.inert = true;
          $("#drawer-backdrop").classList.remove("open");
          $("#app-main").inert = false;
          $(".top-bar").inert = false;
          $("#burger-btn").setAttribute("aria-expanded", "false");
          $("#burger-btn").setAttribute("aria-label", "Expand sidebar");
          layoutSidebarNavigation();
        }
      }
      window.addEventListener("resize", () => { syncSidebarPresentation(); applyInterfaceLanguage(); }, { passive: true });
      syncSidebarPresentation();
      applyInterfaceLanguage();
      syncReminderBadge();
      document.fonts?.ready?.then?.(() => layoutSidebarNavigation());
      if (document.documentElement.classList.contains("mrdoc-shell-intro")) {
        setTimeout(() => {
          document.documentElement.classList.remove("mrdoc-shell-intro");
          layoutSidebarNavigation();
        }, 720);
      }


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
            text: "Your AI health companion. He listens, explains your reports simply, and speaks back clearly.",
          },
          {
            sel: ".chat",
            place: "center",
            pad: 4,
            title: "Clean chat workspace",
            text: "Ask about symptoms, medicines, or reports here, or pick a quick starter question to begin.",
          },
          {
            sel: "#attachment-toggle",
            place: "top",
            title: "Attach reports or speak",
            text: "Tap + to preview and upload a prescription or lab report, or use the mic to ask by voice.",
          },
          {
            sel: "#drawer-nav",
            drawer: true,
            place: "right",
            title: "Your health sections",
            text: "Switch between New chat, Medical records, Health timeline, Health details, Family records, and Settings.",
          },
          {
            sel: "#records-dropzone",
            page: "records",
            place: "bottom",
            title: "Medical records & uploads",
            text: "Search saved reports, add new records, or revisit the practice sample prescription anytime.",
          },
          {
            sel: "#top-my-health-btn",
            drawer: false,
            place: "bottom",
            title: "Profile, Family & Visits",
            text: "Use the top bar to switch language, open My QR, manage Appointments, or switch family profiles.",
          },
          {
            sel: null,
            title: "You're all set!",
            text: "Try a sample prescription to see a realistic upload, concise summary cards, and read-along voice explanation.",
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
        <p class="tour-dismiss-hint">Tap outside or press Esc to close.</p>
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
          btnNext.onclick = () => {
            if (i < STEPS.length - 1) return show(i + 1, 1);
            if (uploading) return notify("Wait for the current upload to finish, then try the sample.");
            if (!window.MrDocPrescriptionDemo) return notify("The sample could not load. Refresh Mr.Doc and try again.", true);
            finish("sample");
          };
          btnBack.onclick = () => i > 0 && show(i - 1, -1);
          btnSkip.onclick = () => finish(i === STEPS.length - 1 ? "chat" : "close");
          blur.onclick = () => finish();
          window.addEventListener("resize", () => running && layout());
          document.addEventListener(
            "keydown",
            (e) => {
              if (!running) return;
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                finish();
              } else if (e.key === "ArrowRight" && i < STEPS.length - 1) {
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
            vw = root.clientWidth,
            vh = root.clientHeight;
          let left, top;
          if (!rect) {
            left = (vw - tw) / 2;
            top = (vh - th) / 2;
          } else if (vw <= 600) {
            left = (vw - tw) / 2;
            top = rect.top >= vh - rect.bottom ? m : vh - th - m;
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
          const W = root.clientWidth,
            H = root.clientHeight,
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
            const curLang = S.lang || "en";
            const tourLabels = {
              hi: { stepOf: `चरण ${n + 1} / ${STEPS.length}`, next: "आगे", sample: "सैंपल पर्चा देखें", skip: "ट्यूटोरियल छोड़ें", chat: "चैट पर जाएँ", back: "पीछे", dismiss: "बंद करने के लिए बाहर टैप करें या Esc दबाएँ।" },
              te: { stepOf: `దశ ${n + 1} / ${STEPS.length}`, next: "తరువాత", sample: "నమూనా చీటీ చూడండి", skip: "దాటవేయి", chat: "చాట్‌కు వెళ్ళండి", back: "వెనుకకు", dismiss: "మూసివేయడానికి బయట నొక్కండి లేదా Esc నొక్కండి." },
              ta: { stepOf: `படி ${n + 1} / ${STEPS.length}`, next: "அடுத்து", sample: "மாதிரி சீட்டைப் பார்", skip: "தவிர்", chat: "உரையாடலுக்குச் செல்", back: "பின்", dismiss: "மூட வெளியே தட்டவும் அல்லது Esc அழுத்தவும்." },
              en: { stepOf: `Step ${n + 1} of ${STEPS.length}`, next: "Next", sample: "Try a sample prescription", skip: "Skip tour", chat: "Continue to chat", back: "Back", dismiss: "Tap outside or press Esc to close." },
            };
            const tl = tourLabels[curLang] || tourLabels.en;
            const tourTitles = {
              hi: ["मिस्टर डॉक से मिलें", "आसान चैट स्क्रीन", "रिपोर्ट भेजें या बोलें", "सेहत के सभी सेक्शन", "मेडिकल रिकॉर्ड और अपलोड", "प्रोफ़ाइल, परिवार और विज़िट", "सब तैयार है!"],
              te: ["మిస్టర్ డాక్‌ను కలవండి", "సులభమైన చాట్ తెర", "నివేదిక పంపండి లేదా మాట్లాడండి", "మీ ఆరోగ్య విభాగాలు", "వైద్య నివేదికలు & అప్‌లోడ్", "ప్రొఫైల్, కుటుంబం & సందర్శనలు", "అన్నీ సిద్ధంగా ఉన్నాయి!"],
              ta: ["Mr.Doc-ஐ சந்திக்கவும்", "எளிய உரையாடல் திரை", "அறிக்கை சேர்க்கவும் அல்லது பேசவும்", "உங்கள் உடல்நலப் பகுதிகள்", "மருத்துவ பதிவுகள் & பதிவேற்றம்", "சுயவிவரம், குடும்பம் & சந்திப்புகள்", "அனைத்தும் தயார்!"],
            };
            elCount.textContent = tl.stepOf;
            elTitle.textContent = tourTitles[curLang]?.[n] || s.title;
            elText.textContent = localizeSpeechText(s.text);
            elBar.style.width = ((n + 1) / STEPS.length) * 100 + "%";
            btnBack.disabled = n === 0;
            btnBack.textContent = tl.back;
            const dismissHint = root.querySelector(".tour-dismiss-hint");
            if (dismissHint) dismissHint.textContent = tl.dismiss;
            const lastStep = n === STEPS.length - 1;
            btnNext.textContent = lastStep ? tl.sample : tl.next;
            btnSkip.textContent = lastStep ? tl.chat : tl.skip;
            root.classList.toggle("tour-finish", lastStep);
            layout();
            btnNext.focus({ preventScroll: true });
            if (voice) speakText(localizeSpeechText(s.text));
            return;
          }
          finish();
        }

        function finish(action = "close") {
          nav++;
          running = false;
          stopSpeech();
          try {
            localStorage.setItem(KEY, "1");
          } catch (_) {}
          if (root) root.classList.remove("on");
          document.body.classList.remove("touring");
          syncSidebarPresentation();
          if (activePage !== "chat") switchPage("chat");
          else {
            if (drawerOpen()) openDrawer(false);
            renderChat();
          }
          if (action === "sample") {
            void runPrescriptionDemo();
          } else if (action === "chat") inviteHealthChat();
          else $("#top-tutorial-btn").focus({ preventScroll: true });
        }

        window.startTour = async function (force) {
          if (running) return;
          try {
            if (!force && localStorage.getItem(KEY)) return;
          } catch (_) {}
          firstVisitTourStarted = true;
          guideEngine?.cancel();
          build();
          running = true;
          document.body.classList.add("touring");
          if (activePage === "chat") renderChat();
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
            window.startTour(true);
          }, 200);
        }
      })();

      accountReady.then(async (restored) => {
        if (!restored || !cloudAuth) return;
        if (S.firstVisitWelcome === true) return;
        // Older accounts may have no flag. Completing profile setup alone is not a first visit.
        if (S.firstVisitWelcome !== false && (S.chats.some((chat) => chat.msgs.length) || S.records.length)) return;
        S.firstVisitWelcome = true;
        const shortName = accountDisplayName().trim().split(/\s+/)[0];
        const greeting = shortName ? `Hi, ${shortName}!` : "Hi!";
        const welcome = localizeSpeechText(`${greeting} Welcome to Mr.Doc. You can upload and store your health records here. Open Tutorial to see how it works. You can also chat with me about your reports, medicines, and other health questions.`);
        const chat = cur() || newChat();
        chat.msgs.push({ role: "assistant", text: welcome });
        save();
        if (activePage !== "chat") return;
        renderChat();
        renderDrawerChats();
        if (firstVisitTourStarted) return;
        if (!guideEngine?.startGuide("firstVisitTutorial", {
          speechPrefix: localizeSpeechText(`${greeting} Welcome to Mr.Doc. You can upload and store your health records here.`),
        }) && voice) await speakText(welcome);
      });

      // Motion Rules 01 (Exaggeration shake on invalid) & 17 (Solid drawing pointer tilt)
      (() => {
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
        document.addEventListener("invalid", (e) => {
          const el = e.target?.closest?.("input, select, textarea, .feature-card") || e.target;
          if (!el?.classList) return;
          el.classList.remove("motion-shake");
          void el.offsetWidth;
          el.classList.add("motion-shake");
          setTimeout(() => el.classList.remove("motion-shake"), 420);
        }, true);
        let tilted = null;
        document.addEventListener("pointermove", (e) => {
          const card = e.target?.closest?.(".record-card, .appointment-item, .family-role-card, .family-member-card");
          if (tilted && tilted !== card) {
            tilted.style.transform = "";
            tilted = null;
          }
          if (!card) return;
          tilted = card;
          const r = card.getBoundingClientRect();
          if (!r.width || !r.height) return;
          const rx = ((e.clientY - (r.top + r.height / 2)) / r.height) * -3;
          const ry = ((e.clientX - (r.left + r.width / 2)) / r.width) * 3;
          card.style.transform = `perspective(700px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-1px)`;
        }, { passive: true });
        document.addEventListener("pointerleave", () => {
          if (tilted) {
            tilted.style.transform = "";
            tilted = null;
          }
        });
      })();
