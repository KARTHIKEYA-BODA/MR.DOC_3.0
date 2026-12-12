// @ts-check
/**
 * Central registry for Mr.Doc Guided Navigation.
 * Add new guides here by listing steps with real `data-guide-id` targets.
 */
(() => {
  "use strict";

  /** Wait duration (ms) before starting the auto-click border fill (~4.5s). */
  const AUTO_CLICK_MS = 4500;

  /** Max wait (ms) for a target element to mount after page/modal navigation. */
  const TARGET_WAIT_MS = 3200;

  /** Idle timeout (ms) before dismissing a manual-only step without auto-clicking. */
  const FINAL_IDLE_MS = 20000;

  /**
   * @typedef {Object} GuideStep
   * @property {string} targetId - Value of the target element's `data-guide-id` attribute.
   * @property {string} [route] - Optional page ID (`records`, `appointments`, etc.) for navigation context.
   * @property {string} say - Spoken + displayed guidance line for this step.
   * @property {string} [afterOpenSay] - Spoken explanation after the target opens.
   * @property {boolean} [autoClick] - Defaults to true for navigation steps; set false for file pickers/downloads.
   * @property {boolean} [final] - When true, this is the last step of the guide.
   * @property {string} [fallback] - Optional helpful message if the target is missing on the page.
   * @property {boolean} [reviewMode] - Keep fields readable and editable during review.
   * @property {boolean} [keepUntilAction] - Keep manual guidance until completion or cancellation.
   * @property {boolean} [focusTarget] - Give the highlighted button keyboard focus.
   * @property {boolean} [validateForm] - Respect form validation before completing.
   * @property {string} [completeEvent] - Completion event emitted by a successful action.
   * @property {string} [advanceEvent] - Field event to advance on; defaults to click.
   */

  /** @type {Record<string, GuideStep[]>} */
  const GUIDES = {
    downloadRecords: [
      {
        targetId: "nav-records",
        route: "records",
        say: "Tap Medical Records to continue.",
      },
      {
        targetId: "btn-download-record",
        say: "Here it is. Tap Print / PDF to save or download your record.",
        autoClick: false,
        final: true,
        fallback: "You don't have a medical record selected yet. Open Medical Records, upload a report using Choose file, and then tap Print / PDF to save it.",
      },
    ],
    uploadRecord: [
      {
        targetId: "nav-records",
        route: "records",
        say: "Tap Medical Records first.",
      },
      {
        targetId: "btn-upload-record",
        say: "Tap Choose file to upload your medical report or prescription.",
        autoClick: false,
        final: true,
      },
    ],
    takeRecordPhoto: [
      {
        targetId: "nav-records",
        route: "records",
        say: "Tap Medical Records first.",
      },
      {
        targetId: "btn-take-record",
        say: "Tap Take photo to capture your report with the camera.",
        autoClick: false,
        final: true,
      },
    ],
    openRecords: [
      {
        targetId: "nav-records",
        route: "records",
        say: "Tap Medical Records to see your reports.",
      },
      {
        targetId: "btn-upload-record",
        say: () => {
          const hasRecords = Boolean(document.querySelector('[data-guide-id="btn-download-record"]'));
          return hasRecords
            ? "Here are your saved medical records. You can open any report below, or tap Choose file to upload a new one."
            : "There are no uploaded records on your account yet. Tap Choose file here to upload a prescription or lab report, and I will explain it for you.";
        },
        autoClick: false,
        final: true,
      },
    ],
    openAppointments: [
      {
        targetId: "nav-appointments",
        route: "appointments",
        say: "Tap Appointments to view or plan your doctor visits.",
      },
      {
        targetId: "btn-visit-questions",
        say: "Here is Appointments. Tap Generate guide anytime to prepare questions for your next doctor visit.",
        autoClick: false,
        final: true,
      },
    ],
    saveAppointment: [
      {
        targetId: "btn-save-appointment",
        route: "appointments",
        say: "Your appointment details are ready to review. Tap Save appointment to finish. It is not saved yet.",
        autoClick: false,
        keepUntilAction: true,
        reviewMode: true,
        validateForm: true,
        completeEvent: "mrdoc:appointment-saved",
        final: true,
      },
    ],
    doctorVisitQuestions: [
      {
        targetId: "nav-appointments",
        route: "appointments",
        say: "Tap Appointments to continue.",
      },
      {
        targetId: "btn-visit-questions",
        say: "Tap Generate questions to prepare questions for your doctor visit.",
        afterOpenSay: "Here are your doctor visit questions, ready to review or take with you.",
        micHandoff: true,
        micHandoffSay: "Tell me if you want to adjust your appointment or questions using your voice.",
        final: true,
      },
    ],
    openTimeline: [
      {
        targetId: "nav-timeline",
        route: "timeline",
        say: "Tap Health timeline to see your dated records and trends.",
        afterOpenSay: "This is your Health Timeline. It shows all your medical visits, prescriptions, and lab trends in date order.",
        micHandoff: true,
        micHandoffSay: "Tell me which report or trend you want to check using your voice.",
        final: true,
      },
    ],
    openHealthDetails: [
      {
        targetId: "nav-details",
        route: "details",
        say: "Tap Health details to review your summary and findings.",
        afterOpenSay: "This is Health Details. Here you can see your conditions, active medicines, and key health findings in one place.",
        micHandoff: true,
        micHandoffSay: "Tell me what you want to check or update here using your voice.",
        final: true,
      },
    ],
    openWatch: [
      {
        targetId: "nav-watch",
        route: "watch",
        say: "Tap Watch to view your daily watch health overview and trends.",
        afterOpenSay: "This is your Watch Health Hub. Metrics stay blank with a dash until your smartwatch syncs via Health Connect.",
        micHandoff: true,
        micHandoffSay: "Tell me which health metric you want to view, like heart rate, sleep, or steps.",
        final: true,
      },
    ],
    openFamilyRecords: [
      {
        targetId: "nav-family-records",
        route: "family-records",
        say: "Tap Family health records to view family profiles and reports.",
        afterOpenSay: "This is Family Health Records. Here you can switch between family members and check or upload their reports separately.",
        micHandoff: true,
        micHandoffSay: "Tell me whose records you want to open or upload using your voice.",
        final: true,
      },
    ],
    manageFamily: [
      {
        targetId: "nav-my-health",
        say: "Tap My Health to open your profile menu.",
      },
      {
        targetId: "menu-my-family",
        route: "family",
        say: "Tap My family to manage your family members.",
        afterOpenSay: "This is My Family. Here you can add or update family members so their health records stay organized.",
        micHandoff: true,
        micHandoffSay: "Tell me who you want to add or update using your voice.",
        final: true,
      },
    ],
    downloadHealthBackup: [
      {
        targetId: "nav-my-health",
        say: "Tap My Health to open your profile menu.",
      },
      {
        targetId: "menu-my-profile",
        route: "me",
        say: "Tap My profile to view your health backup options.",
      },
      {
        targetId: "btn-download-health",
        say: "Here it is. Tap Download health backup to save your health file.",
        autoClick: false,
        final: true,
      },
    ],
    importHealthBackup: [
      {
        targetId: "nav-my-health",
        say: "Tap My Health to open your profile menu.",
      },
      {
        targetId: "menu-my-profile",
        route: "me",
        say: "Tap My profile to continue.",
      },
      {
        targetId: "btn-import-health",
        say: "Tap Import health file to bring in a saved JSON or FHIR file.",
        autoClick: false,
        final: true,
      },
    ],
    editProfile: [
      {
        targetId: "nav-my-health",
        say: "Tap My Health to open your profile menu.",
      },
      {
        targetId: "menu-my-profile",
        route: "me",
        say: "Tap My profile to view and edit your personal details.",
        afterOpenSay: "This is My Profile. Here you can view or update your age, conditions, allergies, and emergency contacts.",
        micHandoff: true,
        micHandoffSay: "Tell me what you want to update in your profile using your voice — just tap the mic here.",
        final: true,
      },
    ],
    setupAbha: [
      {
        targetId: "nav-my-health",
        say: "Tap My Health to open your profile menu.",
      },
      {
        targetId: "menu-my-profile",
        route: "me",
        say: "Tap My profile to continue.",
      },
      {
        targetId: "btn-scan-abha",
        say: "Open Add or scan card details and tap Scan card photo to save your ABHA details.",
        autoClick: false,
        final: true,
        fallback: "Open My Health → My profile, expand Add or scan card details, and enter or scan your ABHA card.",
      },
    ],
    openReminders: [
      {
        targetId: "nav-reminders",
        say: "Tap the bell icon to open your medicine reminders.",
        afterOpenSay: "This is Medicine Reminders. Here you can add daily medicine timings so Mr.Doc reminds you on time.",
        micHandoff: true,
        micHandoffSay: "Tell me which medicine reminder you want to set or change using your voice.",
        final: true,
      },
    ],
    openHealthQr: [
      {
        targetId: "nav-qr",
        say: "Tap My QR to view and share your health profile QR code.",
        afterOpenSay: "Here is My QR. It displays your Mr.Doc profile share ID. Opening this screen does not send your medical records or connect an ABHA account.",
        micHandoff: true,
        micHandoffSay: "Tap the mic here if you'd like to ask anything or open another section by voice.",
        final: true,
      },
    ],
    openGuidance: [
      {
        targetId: "nav-guidance",
        route: "guide",
        say: "Tap Health guidance for tips on using Mr.Doc.",
        afterOpenSay: "This is Health Guidance. Here you can read simple step-by-step tips for every feature in Mr.Doc.",
        micHandoff: true,
        micHandoffSay: "Tell me what you want to explore or change using your voice — just tap the mic here.",
        final: true,
      },
    ],
    openTutorial: [
      {
        targetId: "nav-tutorial",
        say: "Tap Tutorial to start the interactive walkthrough.",
        final: true,
      },
    ],
    openSettings: [
      {
        targetId: "nav-settings",
        say: "Tap Settings to customize Mr.Doc's voice, theme, language, and reading options.",
        afterOpenSay: "Settings is open. Here you can change voice style, pace, energy, theme, and language.",
        micHandoff: true,
        micHandoffSay: "Tell me what you want to change here using your voice — tap the mic below to speak.",
        final: true,
      },
    ],
    openVoiceSettings: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first to open your voice controls.",
      },
      {
        targetId: "settings-voice-toggle",
        say: "Use this switch to turn automatic voice replies on or off.",
        autoClick: false,
        final: true,
      },
    ],
    changeVoiceStyle: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first.",
      },
      {
        targetId: "settings-voice-style",
        say: "Choose Spark, My Clone, or Calm for Mr.Doc's voice style here.",
        autoClick: false,
        final: true,
      },
    ],
    changeVoiceEnergy: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first.",
      },
      {
        targetId: "settings-voice-energy",
        say: "Choose Soft, Balanced, or Energetic voice energy here.",
        autoClick: false,
        final: true,
      },
    ],
    changeVoiceSpeed: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first.",
      },
      {
        targetId: "settings-voice-pace",
        say: "Slide this control left or right to adjust speaking speed.",
        autoClick: false,
        final: true,
      },
    ],
    testVoice: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first.",
      },
      {
        targetId: "settings-voice-preview",
        say: "Tap Test voice here to hear a quick preview.",
        autoClick: false,
        final: true,
      },
    ],
    changeThemeInSettings: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first.",
      },
      {
        targetId: "settings-theme",
        say: "Switch between Light and Dark theme right here.",
        autoClick: false,
        final: true,
      },
    ],
    changeLanguageInSettings: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first.",
      },
      {
        targetId: "settings-lang",
        say: "Choose your preferred language from this menu.",
        autoClick: false,
        final: true,
      },
    ],
    toggleReaderMode: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first.",
      },
      {
        targetId: "settings-reader",
        say: "Toggle this switch to turn larger reading text on or off.",
        autoClick: false,
        final: true,
      },
    ],
    enableNotifications: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first.",
      },
      {
        targetId: "settings-notifications",
        say: "Tap Enable here to allow browser reminder notifications.",
        autoClick: false,
        final: true,
      },
    ],
    openMyHealthFromSettings: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first.",
      },
      {
        targetId: "settings-open-health",
        say: "Tap Open My Health here to manage your profile, ABHA card, or backups.",
        final: true,
      },
    ],
    clearAllData: [
      {
        targetId: "nav-settings",
        say: "Tap Settings first to open your preferences.",
      },
      {
        targetId: "settings-clear-data",
        say: "Here is Clear all data at the bottom of Settings. Tap it only when you want to permanently erase your saved records.",
        autoClick: false,
        keepUntilAction: true,
        final: true,
      },
    ],
    signOut: [
      {
        targetId: "nav-signout",
        say: "Here is Sign out at the bottom of the sidebar. Tap it whenever you want to log out.",
        autoClick: false,
        final: true,
      },
    ],
    openChatHistory: [
      {
        targetId: "nav-chats-history",
        say: "Tap Recent chats here to view and switch between past conversations.",
        final: true,
      },
    ],
    expandSidebar: [
      {
        targetId: "nav-expand-sidebar",
        say: "Tap this button to expand or collapse the sidebar labels.",
        final: true,
      },
    ],
    openAttachMenu: [
      {
        targetId: "chat-attach",
        say: "Tap the plus button right here in the chat bar to upload a report or take a photo.",
        final: true,
      },
    ],
    useChatMic: [
      {
        targetId: "chat-mic",
        say: "Tap this microphone button whenever you want to speak your message aloud.",
        autoClick: false,
        final: true,
      },
    ],
    backToChat: [
      {
        targetId: "nav-back-chat",
        route: "chat",
        say: "Tap Back to chat to return to the main conversation screen.",
        final: true,
      },
    ],
    firstVisitTutorial: [
      {
        targetId: "nav-tutorial",
        say: "Tap Tutorial to see where to upload reports, find your records, and use other health tools.",
        autoClick: false,
        keepUntilAction: true,
        focusTarget: true,
        final: true,
      },
    ],
    viewPrescriptionDemo: [
      {
        targetId: "nav-prescription-full",
        say: "Tap View full record to hear the visit notes, medicine schedule, and follow-up explained in detail.",
        autoClick: false,
        keepUntilAction: true,
        focusTarget: true,
        final: true,
      },
    ],
    askReportDoubt: [
      {
        targetId: "mda-voice-btn",
        say: "Have any doubts about this prescription? Tap the mic here to speak your question aloud.",
        autoClick: false,
        keepUntilAction: true,
        final: true,
      },
    ],
    firstVisitChat: [
      {
        targetId: "nav-health-chat",
        say: "Use this box to ask about your reports, medicines, or other health questions.",
        autoClick: false,
        keepUntilAction: true,
        final: true,
      },
    ],
    changeLanguage: [
      {
        targetId: "nav-language",
        say: "Tap here to switch between English, Hindi, Telugu, and Tamil.",
        final: true,
      },
    ],
    toggleDarkMode: [
      {
        targetId: "theme-dark",
        say: "Tap the moon icon to switch to dark mode.",
        afterOpenSay: "Dark mode is now turned on for easier viewing.",
        final: true,
      },
    ],
    toggleLightMode: [
      {
        targetId: "theme-light",
        say: "Tap the sun icon to switch to light mode.",
        afterOpenSay: "Light mode is now turned on.",
        final: true,
      },
    ],
    newChat: [
      {
        targetId: "nav-chat",
        route: "chat",
        say: "Tap New chat to return to a fresh conversation.",
        afterOpenSay: "You are now on the main chat screen. You can type or tap the microphone to ask me anything about your health.",
        final: true,
      },
    ],
  };

  window.MrDocGuides = Object.freeze({
    AUTO_CLICK_MS,
    TARGET_WAIT_MS,
    FINAL_IDLE_MS,
    GUIDES,
  });
})();
