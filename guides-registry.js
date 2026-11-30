// @ts-check
/**
 * Central registry for Mr.Doc Guided Navigation.
 * Add new guides here by listing steps with real `data-guide-id` targets.
 */
(() => {
  "use strict";

  /** Wait duration (ms) before starting the auto-click border fill (~4.5s). */
  const AUTO_CLICK_MS = 10000;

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
        final: true,
      },
    ],
    openTimeline: [
      {
        targetId: "nav-timeline",
        route: "timeline",
        say: "Tap Health timeline to see your dated records and trends.",
        afterOpenSay: "This is your Health Timeline. It shows all your medical visits, prescriptions, and lab trends in date order.",
        final: true,
      },
    ],
    openBodyCheck: [
      {
        targetId: "nav-body",
        route: "body",
        say: "Tap Full Body Check to explore marked health areas.",
        afterOpenSay: "This is Full Body Check. Here you can see which body areas are marked in your health records and tap any area for details.",
        final: true,
      },
    ],
    openHealthDetails: [
      {
        targetId: "nav-details",
        route: "details",
        say: "Tap Health details to review your summary and findings.",
        afterOpenSay: "This is Health Details. Here you can see your conditions, active medicines, and key health findings in one place.",
        final: true,
      },
    ],
    openFamilyRecords: [
      {
        targetId: "nav-family-records",
        route: "family-records",
        say: "Tap Family health records to view family profiles and reports.",
        afterOpenSay: "This is Family Health Records. Here you can switch between family members and check or upload their reports separately.",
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
        final: true,
      },
    ],
    openHealthQr: [
      {
        targetId: "nav-qr",
        say: "Tap My QR to view and share your health profile QR code.",
        afterOpenSay: "Here is My QR. It displays your Mr.Doc profile share ID. Opening this screen does not send your medical records or connect an ABHA account.",
        final: true,
      },
    ],
    openGuidance: [
      {
        targetId: "nav-guidance",
        route: "guide",
        say: "Tap Health guidance for tips on using Mr.Doc.",
        afterOpenSay: "This is Health Guidance. Here you can read simple step-by-step tips for every feature in Mr.Doc.",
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
