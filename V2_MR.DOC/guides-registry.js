// @ts-check
/**
 * Central registry for Mr.Doc Guided Navigation.
 * Add new guides here by listing steps with real `data-guide-id` targets.
 */
(() => {
  "use strict";

  /** Wait duration (ms) before Mr.Doc auto-clicks an intermediate step. */
  const AUTO_CLICK_MS = 6000;

  /** Max wait (ms) for a target element to mount after page/modal navigation. */
  const TARGET_WAIT_MS = 3200;

  /** Idle timeout (ms) before dismissing a `final: true` step without auto-clicking. */
  const FINAL_IDLE_MS = 20000;

  /**
   * @typedef {Object} GuideStep
   * @property {string} targetId - Value of the target element's `data-guide-id` attribute.
   * @property {string} [route] - Optional page ID (`records`, `appointments`, etc.) for navigation context.
   * @property {string} say - Spoken + displayed guidance line for this step.
   * @property {boolean} [final] - When true, never auto-clicks; waits for the user to tap.
   * @property {string} [fallback] - Optional helpful message if the target is missing on the page.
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
        final: true,
      },
    ],
    openRecords: [
      {
        targetId: "nav-records",
        route: "records",
        say: "Tap Medical Records to view your uploaded reports.",
        final: true,
      },
    ],
    openAppointments: [
      {
        targetId: "nav-appointments",
        route: "appointments",
        say: "Tap Appointments to view or plan your doctor visits.",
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
        final: true,
      },
    ],
    openTimeline: [
      {
        targetId: "nav-timeline",
        route: "timeline",
        say: "Tap Health timeline to see your dated records and trends.",
        final: true,
      },
    ],
    openBodyCheck: [
      {
        targetId: "nav-body",
        route: "body",
        say: "Tap Full Body Check to explore marked health areas.",
        final: true,
      },
    ],
    openHealthDetails: [
      {
        targetId: "nav-details",
        route: "details",
        say: "Tap Health details to review your summary and findings.",
        final: true,
      },
    ],
    openFamilyRecords: [
      {
        targetId: "nav-family-records",
        route: "family-records",
        say: "Tap Family health records to view family profiles and reports.",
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
        final: true,
        fallback: "Open My Health → My profile, expand Add or scan card details, and enter or scan your ABHA card.",
      },
    ],
    openReminders: [
      {
        targetId: "nav-reminders",
        say: "Tap the bell icon to open your medicine reminders.",
        final: true,
      },
    ],
    openHealthQr: [
      {
        targetId: "nav-qr",
        say: "Tap My QR to view and share your health profile QR code.",
        final: true,
      },
    ],
    openGuidance: [
      {
        targetId: "nav-guidance",
        route: "guide",
        say: "Tap Health guidance for tips on using Mr.Doc.",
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
        final: true,
      },
    ],
    toggleLightMode: [
      {
        targetId: "theme-light",
        say: "Tap the sun icon to switch to light mode.",
        final: true,
      },
    ],
    newChat: [
      {
        targetId: "nav-chat",
        route: "chat",
        say: "Tap New chat to return to a fresh conversation.",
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
