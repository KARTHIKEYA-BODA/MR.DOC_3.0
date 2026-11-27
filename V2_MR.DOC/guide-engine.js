// @ts-check
/**
 * Guided Navigation engine (`useGuide` pattern for vanilla JS).
 * Walks the user through multi-step UI targets, speaks each step, supports
 * 6s auto-click on intermediate steps, never auto-clicks `final` steps,
 * and falls back to a chat message if a target cannot be found.
 */
(() => {
  "use strict";

  /**
   * @param {{
   *   speak: (text: string) => Promise<void>,
   *   stopSpeech: () => void,
   *   setExp: (exp: string, hold?: number) => void,
   *   notifyMissing: (message: string) => void,
   *   isVoiceOverlayOpen: () => boolean,
   *   closeVoiceOverlay: () => void,
   *   isDrawerOpenForSidebarTarget: () => boolean,
   * }} deps
   */
  function useGuide(deps) {
    const registry = window.MrDocGuides || { AUTO_CLICK_MS: 6000, TARGET_WAIT_MS: 3200, FINAL_IDLE_MS: 20000, GUIDES: {} };
    const overlay = window.MrDocGuideOverlay.createGuideOverlay();

    let activeRun = null;

    const findTarget = (targetId) => {
      const el = /** @type {HTMLElement | null} */ (document.querySelector(`[data-guide-id="${CSS.escape(targetId)}"]`));
      if (!el || el.hidden || el.offsetParent === null) {
        // Fixed elements (like drawer or top bar) can have null offsetParent if fixed; check rect
        if (el && !el.hidden) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) return el;
        }
        return null;
      }
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? el : null;
    };

    const waitForTarget = (targetId, timeoutMs = registry.TARGET_WAIT_MS) =>
      new Promise((resolve) => {
        const immediate = findTarget(targetId);
        if (immediate) return resolve(immediate);

        let done = false;
        const finish = (el) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          obs.disconnect();
          resolve(el);
        };
        const check = () => {
          const el = findTarget(targetId);
          if (el) finish(el);
        };
        const obs = new MutationObserver(check);
        obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "style"] });
        const timer = setTimeout(() => finish(findTarget(targetId)), timeoutMs);
      });

    function cleanupRun() {
      if (!activeRun) return;
      const run = activeRun;
      activeRun = null;
      run.cancelled = true;
      clearTimeout(run.autoTimer);
      clearInterval(run.countdownTimer);
      clearTimeout(run.finalTimer);
      if (run.targetEl && run.clickHandler) {
        run.targetEl.removeEventListener("click", run.clickHandler, true);
      }
      overlay.setSpeaking(false);
      overlay.hide();
      deps.stopSpeech();
      deps.setExp("happy");
    }

    function cancel() {
      if (!activeRun) return;
      cleanupRun();
    }

    overlay.onSkip(cancel);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && activeRun) {
        event.preventDefault();
        event.stopPropagation();
        cancel();
      }
    }, true);

    async function speakStep(run, text) {
      if (run.cancelled) return;
      overlay.setSpeaking(true);
      deps.setExp("speak");
      try {
        await deps.speak(text);
      } finally {
        overlay.setSpeaking(false);
        if (!run.cancelled) deps.setExp("look");
      }
    }

    /**
     * Expand raw guide steps if the sidebar is currently collapsed on mobile.
     * @param {import('./guides-registry.js').GuideStep[]} rawSteps
     */
    function buildSteps(rawSteps) {
      const steps = rawSteps.map((s) => ({ ...s }));
      const sidebarIds = new Set(["nav-chat", "nav-records", "nav-appointments", "nav-timeline", "nav-body", "nav-details", "nav-family-records", "theme-light", "theme-dark"]);
      if (steps.length && sidebarIds.has(steps[0].targetId) && !deps.isDrawerOpenForSidebarTarget()) {
        steps.unshift({
          targetId: "nav-burger",
          say: "Tap the menu button to open the sidebar.",
        });
      }
      return steps;
    }

    async function runStep(run, index) {
      if (run.cancelled) return;
      if (index >= run.steps.length) {
        cleanupRun();
        return;
      }

      const step = run.steps[index];
      const target = await waitForTarget(step.targetId);
      if (run.cancelled) return;

      if (!target) {
        const fallbackMsg = step.fallback || `I couldn't find that button right now. ${step.say}`;
        cleanupRun();
        deps.notifyMissing(fallbackMsg);
        return;
      }

      run.targetEl = target;
      const isFinal = Boolean(step.final);
      const autoSec = Math.round(registry.AUTO_CLICK_MS / 1000);
      let remaining = autoSec;

      overlay.showStep({
        target,
        say: step.say,
        stepIndex: index,
        totalSteps: run.steps.length,
        hint: isFinal ? "Tap the highlighted button" : `Auto-taps in ${remaining}s`,
      });

      speakStep(run, step.say);

      let advanced = false;
      const advance = () => {
        if (advanced || run.cancelled) return;
        advanced = true;
        clearTimeout(run.autoTimer);
        clearInterval(run.countdownTimer);
        clearTimeout(run.finalTimer);
        target.removeEventListener("click", run.clickHandler, true);
        run.targetEl = null;

        if (isFinal) {
          // Wait one tick so the real click event fires cleanly on the target before closing overlay
          setTimeout(() => {
            if (!run.cancelled) cleanupRun();
          }, 120);
        } else {
          // Let click handler / route switch settle, then run next step
          setTimeout(() => runStep(run, index + 1), 160);
        }
      };

      run.clickHandler = () => {
        advance();
      };
      target.addEventListener("click", run.clickHandler, true);

      if (isFinal) {
        // Final step NEVER auto-clicks; auto-dismiss after 20s idle and speak closing line without adding to chat
        run.finalTimer = setTimeout(() => {
          if (run.cancelled || advanced) return;
          cleanupRun();
          deps.speak("Whenever you're ready, just tap that highlighted button — or ask me again anytime.");
        }, registry.FINAL_IDLE_MS);
      } else {
        run.countdownTimer = setInterval(() => {
          remaining = Math.max(0, remaining - 1);
          if (!run.cancelled && !advanced) {
            overlay.setHint(remaining > 0 ? `Auto-taps in ${remaining}s` : "Opening…");
          }
        }, 1000);

        run.autoTimer = setTimeout(async () => {
          if (run.cancelled || advanced) return;
          clearInterval(run.countdownTimer);
          overlay.setHint("Tapping for you…");
          await overlay.playAutoClick();
          if (run.cancelled || advanced) return;
          target.click();
        }, registry.AUTO_CLICK_MS);
      }
    }

    /**
     * Start a registered guide by ID.
     * @param {string} guideId
     * @returns {boolean}
     */
    function startGuide(guideId) {
      const rawSteps = registry.GUIDES[guideId];
      if (!rawSteps || !rawSteps.length) return false;

      cancel();

      const launch = () => {
        const run = {
          guideId,
          steps: buildSteps(rawSteps),
          cancelled: false,
          autoTimer: 0,
          countdownTimer: 0,
          finalTimer: 0,
          targetEl: null,
          clickHandler: null,
        };
        activeRun = run;
        runStep(run, 0);
      };

      if (deps.isVoiceOverlayOpen()) {
        deps.closeVoiceOverlay();
        setTimeout(launch, 240);
      } else {
        launch();
      }
      return true;
    }

    return {
      startGuide,
      cancel,
      isActive: () => Boolean(activeRun),
      recalculate: () => overlay.recalculate(),
    };
  }

  window.MrDocGuideEngine = { useGuide };
})();
