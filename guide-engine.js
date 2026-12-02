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

    const isTargetVisible = (el) => {
      if (!el || el.hidden) return false;
      const r = el.getBoundingClientRect();
      if (!(r.width > 0 && r.height > 0)) return false;
      if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
        const cs = window.getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") return false;
      }
      return true;
    };

    const findTarget = (targetId) => {
      const sel = `[data-guide-id="${CSS.escape(targetId)}"]`;
      const primary = /** @type {HTMLElement | null} */ (document.querySelector(sel));
      if (isTargetVisible(primary)) return primary;
      const mobileFallback = /** @type {HTMLElement | null} */ (document.querySelector(`[data-mobile-guide-id="${CSS.escape(targetId)}"]`));
      if (isTargetVisible(mobileFallback)) return mobileFallback;
      return null;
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
        run.targetEl.removeEventListener(run.advanceEvent || "click", run.clickHandler, true);
      }
      if (run.completeHandler) document.removeEventListener(run.completeEvent, run.completeHandler);
      if (run.endHandler) document.removeEventListener(run.endEvent, run.endHandler);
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
    overlay.onPause?.(() => activeRun?.togglePause?.());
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
    function buildSteps(rawSteps, options = {}) {
      const customPrompts = Array.isArray(options.stepPrompts) ? options.stepPrompts : [];
      const steps = rawSteps.map((s, idx) => {
        const next = { ...s };
        const override = typeof customPrompts[idx] === "string" ? customPrompts[idx].trim() : "";
        if (override) next.say = override;
        if (idx === rawSteps.length - 1 && typeof options.micHandoff === "string" && options.micHandoff.trim()) {
          next.micHandoff = true;
          next.micHandoffSay = options.micHandoff.trim();
        }
        return next;
      });
      const sidebarIds = new Set(["nav-chat", "nav-records", "nav-timeline", "nav-more", "nav-details", "nav-family-records", "nav-settings", "nav-signout", "nav-chats-history", "nav-expand-sidebar", "theme-light", "theme-dark"]);
      const drawerMobileIds = new Set(["nav-guidance", "nav-appointments", "nav-qr", "nav-tutorial"]);
      const moreIds = new Set(["nav-details", "nav-family-records"]);
      const firstId = steps.length ? steps[0].targetId : "";
      const mobileDockAlreadyVisible = Boolean(firstId && isTargetVisible(document.querySelector(`.mobile-bottom-dock [data-mobile-guide-id="${CSS.escape(firstId)}"]`)));
      if (!mobileDockAlreadyVisible && steps.length && moreIds.has(firstId)) {
        const target = document.querySelector(`[data-guide-id="${firstId}"]`);
        const moreSec = target?.closest?.(".drawer-more-sec");
        if (moreSec && !moreSec.classList.contains("show")) {
          steps.unshift({
            targetId: "nav-more",
            say: "Tap More to see extra health sections.",
          });
        }
      }
      const needsDrawerForMobileTool = Boolean(firstId && drawerMobileIds.has(firstId) && !isTargetVisible(document.querySelector(`[data-guide-id="${CSS.escape(firstId)}"]`)));
      if (!mobileDockAlreadyVisible && steps.length && (sidebarIds.has(firstId) || needsDrawerForMobileTool) && !deps.isDrawerOpenForSidebarTarget()) {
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
      const stepText = typeof step.say === "function" ? step.say(target) : step.say;
      const isFinal = Boolean(step.final);
      const shouldAutoClick = step.autoClick !== false;
      const autoSec = Math.ceil(Math.max(registry.AUTO_CLICK_MS, stepText.length * 65 + 1800) / 1000);
      let remaining = autoSec;

      overlay.showStep({
        target,
        say: stepText,
        stepIndex: index,
        totalSteps: run.steps.length,
        hint: step.advanceEvent ? "EDIT HERE" : "TAP HERE",
        reviewMode: Boolean(step.reviewMode),
      });
      if (step.focusTarget) target.focus({ preventScroll: true });

      const speech = index === 0 && run.speechPrefix ? `${run.speechPrefix} ${stepText}` : stepText;
      speakStep(run, speech);
      overlay.setPausable?.(shouldAutoClick);

      let advanced = false;
      const advance = () => {
        if (advanced || run.cancelled) return;
        advanced = true;
        clearTimeout(run.autoTimer);
        clearInterval(run.countdownTimer);
        clearTimeout(run.finalTimer);
        target.removeEventListener(run.advanceEvent || "click", run.clickHandler, true);
        if (run.completeHandler) document.removeEventListener(run.completeEvent, run.completeHandler);
        run.completeHandler = null;
        run.targetEl = null;

        if (isFinal) {
          // Wait one tick so the real click event fires cleanly on the target before closing overlay
          setTimeout(() => {
            if (!run.cancelled) {
              cleanupRun();
              if (step.afterOpenSay) {
                setTimeout(async () => {
                  window.MrDocAssistant?.startGuideVisual?.({
                    text: step.afterOpenSay,
                    stepLabel: "",
                    targetRect: null,
                  });
                  window.MrDocAssistant?.setGuideSpeaking?.(true);
                  try {
                    await deps.speak(step.afterOpenSay);
                  } finally {
                    window.MrDocAssistant?.setGuideSpeaking?.(false);
                  }
                  if (step.micHandoff && !activeRun) {
                    const micTarget = findTarget("mda-voice-btn");
                    const handoffLine = step.micHandoffSay || "Tell me what you want to change using your voice — tap the mic here whenever you're ready.";
                    if (micTarget) {
                      overlay.showStep({
                        target: micTarget,
                        say: handoffLine,
                        stepIndex: 0,
                        totalSteps: 1,
                        hint: "TAP TO SPEAK",
                        reviewMode: false,
                      });
                      const stopHandoff = () => {
                        clearTimeout(handoffTimer);
                        micTarget.removeEventListener("click", stopHandoff, true);
                        overlay.hide();
                        window.MrDocAssistant?.stopGuideVisual?.();
                      };
                      const handoffTimer = setTimeout(stopHandoff, 12000);
                      micTarget.addEventListener("click", stopHandoff, true);
                      window.MrDocAssistant?.setGuideSpeaking?.(true);
                      try { await deps.speak(handoffLine); } finally { window.MrDocAssistant?.setGuideSpeaking?.(false); }
                      return;
                    }
                  }
                  setTimeout(() => window.MrDocAssistant?.stopGuideVisual?.(), 1400);
                }, 220);
              }
            }
          }, 150);
        } else {
          // Let click handler / route switch settle, then run next step
          setTimeout(() => runStep(run, index + 1), 160);
        }
      };

      if (step.completeEvent) {
        run.completeEvent = step.completeEvent;
        run.completeHandler = () => { advance(); };
        document.addEventListener(step.completeEvent, run.completeHandler, { once: true });
      }
      run.clickHandler = () => {
        if (step.completeEvent) return;
        if (step.validateForm && target.form && !target.form.checkValidity()) return;
        advance();
      };
      // Editable fields advance only after the user commits a change, not when focused.
      run.advanceEvent = step.advanceEvent || "click";
      target.addEventListener(run.advanceEvent, run.clickHandler, true);

      if (!shouldAutoClick && !step.keepUntilAction) {
        // File-picker or download steps wait for a real user tap
        run.finalTimer = setTimeout(() => {
          if (run.cancelled || advanced) return;
          cleanupRun();
          deps.speak("Whenever you're ready, just tap that highlighted button — or ask me again anytime.");
        }, registry.FINAL_IDLE_MS);
      } else if (shouldAutoClick) {
        const autoClick = async () => {
          if (run.cancelled || advanced) return;
          clearInterval(run.countdownTimer);
          overlay.setPausable?.(false);
          overlay.setHint("AUTO CLICKING...");
          await overlay.playAutoClick(1600);
          if (run.cancelled || advanced) return;
          target.click();
        };
        const resume = () => {
          overlay.setHint(`TAP HERE · opens in ${remaining}s`);
          run.countdownTimer = setInterval(() => {
            if (run.cancelled || advanced) return;
            remaining = Math.max(0, remaining - 1);
            overlay.setHint(`TAP HERE · opens in ${remaining}s`);
          }, 1000);
          run.autoTimer = setTimeout(autoClick, remaining * 1000);
        };
        run.togglePause = () => {
          run.paused = !run.paused;
          clearTimeout(run.autoTimer);
          clearInterval(run.countdownTimer);
          overlay.setPaused?.(run.paused);
          if (run.paused) overlay.setHint("PAUSED · tap the target when ready");
          else resume();
        };
        run.paused = false;
        overlay.setPaused?.(false);
        resume();
      }
    }

    /**
     * Start a registered guide by ID.
     * @param {string} guideId
     * @returns {boolean}
     */
    function startGuide(guideId, options = {}) {
      const rawSteps = registry.GUIDES[guideId];
      if (!rawSteps || !rawSteps.length) return false;

      cancel();

      const launch = () => {
        // Close any open modal overlay (e.g. QR or Reminders) so cross-section navigation works cleanly
        ["health-qr-overlay", "qr-overlay", "reminders-overlay"].forEach((id) => {
          const modal = document.getElementById(id);
          if (modal && !modal.hidden) {
            modal.querySelector("[id$='-close'], .close-btn, button[aria-label*='Close']")?.click();
            modal.hidden = true;
          }
        });
        const run = {
          guideId,
          speechPrefix: options.speechPrefix,
          steps: buildSteps(rawSteps, options),
          cancelled: false,
          autoTimer: 0,
          countdownTimer: 0,
          finalTimer: 0,
          targetEl: null,
          clickHandler: null,
        };
        activeRun = run;
        // A successful save can happen while the user is still on an earlier field step.
        // Listen for it throughout the guide so a quick Save cannot leave guidance stuck.
        run.endEvent = rawSteps[rawSteps.length - 1].completeEvent;
        if (run.endEvent) {
          run.endHandler = () => { if (activeRun === run) cleanupRun(); };
          document.addEventListener(run.endEvent, run.endHandler, { once: true });
        }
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
