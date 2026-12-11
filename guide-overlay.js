// @ts-check
/**
 * Visual overlay for Mr.Doc Guided Navigation.
 * Renders the blurred evenodd cutout, curved dotted SVG path (no arrowheads),
 * pulsing target ring, speech label bubble, companion avatar, and fake cursor.
 */
(() => {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const PAD = 4;

  /**
   * @param {HTMLElement} target
   * @returns {{ left: number, top: number, right: number, bottom: number, width: number, height: number, radius: number }}
   */
  function getPaddedRect(target) {
    const r = target.getBoundingClientRect();
    const left = Math.max(2, Math.round(r.left - PAD));
    const top = Math.max(2, Math.round(r.top - PAD));
    const right = Math.min(window.innerWidth - 2, Math.round(r.right + PAD));
    const bottom = Math.min(window.innerHeight - 2, Math.round(r.bottom + PAD));
    const width = Math.max(12, right - left);
    const height = Math.max(12, bottom - top);
    const rawRad = parseFloat(getComputedStyle(target).borderRadius || "10") || 10;
    const radius = Math.min(Math.min(width, height) / 2, rawRad + PAD);
    return { left, top, right, bottom, width, height, radius };
  }

  /**
   * Build an evenodd SVG path string cutting out a rounded rectangle matching the target's exact shape.
   * @param {{ left: number, top: number, right: number, bottom: number, width: number, height: number, radius: number }} box
   */
  function buildCutoutClipPath(box) {
    const { left: l, top: t, right: r, bottom: b, radius: rad } = box;
    const W = window.innerWidth;
    const H = window.innerHeight;
    if (rad <= 1) {
      return `polygon(evenodd, 0px 0px, 100% 0px, 100% 100%, 0px 100%, 0px 0px, ${l}px ${t}px, ${l}px ${b}px, ${r}px ${b}px, ${r}px ${t}px, ${l}px ${t}px)`;
    }
    const hole = `M ${l + rad} ${t} H ${r - rad} A ${rad} ${rad} 0 0 1 ${r} ${t + rad} V ${b - rad} A ${rad} ${rad} 0 0 1 ${r - rad} ${b} H ${l + rad} A ${rad} ${rad} 0 0 1 ${l} ${b - rad} V ${t + rad} A ${rad} ${rad} 0 0 1 ${l + rad} ${t} Z`;
    return `path(evenodd, "M 0 0 H ${W} V ${H} H 0 Z ${hole}")`;
  }

  /**
   * Compute a smooth cubic Bézier path from origin `(sx, sy)` to the nearest edge of `box`.
   * @param {number} sx
   * @param {number} sy
   * @param {{ left: number, top: number, right: number, bottom: number, width: number, height: number }} box
   */
  function buildCurvedPath(sx, sy, box) {
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const angle = Math.atan2(sy - cy, sx - cx);
    const rx = box.width / 2 + 6;
    const ry = box.height / 2 + 6;
    const ex = cx + Math.cos(angle) * Math.min(rx, Math.abs(Math.cos(angle)) > 0.01 ? rx : 0);
    const ey = cy + Math.sin(angle) * Math.min(ry, Math.abs(Math.sin(angle)) > 0.01 ? ry : 0);

    // Clamp endpoint cleanly onto the padded bounding box perimeter
    const tX = Math.abs(sx - cx) > 1 ? (box.width / 2 + 4) / Math.abs(sx - cx) : 999;
    const tY = Math.abs(sy - cy) > 1 ? (box.height / 2 + 4) / Math.abs(sy - cy) : 999;
    const k = Math.min(1, tX, tY);
    const endX = Math.abs(sx - cx) < 1 && Math.abs(sy - cy) < 1 ? cx : cx + (sx - cx) * k;
    const endY = Math.abs(sx - cx) < 1 && Math.abs(sy - cy) < 1 ? box.top - 4 : cy + (sy - cy) * k;

    const dx = endX - sx;
    const dy = endY - sy;
    const dist = Math.hypot(dx, dy) || 1;
    let nx = -dy / dist;
    let ny = dx / dist;
    // Prefer arcing upward when horizontal, or inward away from viewport edges
    if (ny > 0 && sy > window.innerHeight * 0.45) {
      nx = -nx;
      ny = -ny;
    }
    const arch = Math.min(115, Math.max(32, dist * 0.24));
    const clampY = (y) => Math.max(24, Math.min(window.innerHeight - 24, y));
    const clampX = (x) => Math.max(24, Math.min(window.innerWidth - 24, x));

    const cx1 = clampX(sx + dx * 0.3 + nx * arch);
    const cy1 = clampY(sy + dy * 0.3 + ny * arch);
    const cx2 = clampX(sx + dx * 0.72 + nx * arch * 0.65);
    const cy2 = clampY(sy + dy * 0.72 + ny * arch * 0.65);

    const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`;
    return { d, sx, sy, endX, endY, targetCenterX: cx, targetCenterY: cy, rawEx: ex, rawEy: ey };
  }

  /**
   * Create and manage the singleton GuideOverlay DOM inside `document.body`.
   */
  function createGuideOverlay() {
    const GUIDE_UI = {
      en: {
        tapHere: "TAP HERE",
        dismiss: "Tap outside or press Esc to close.",
        close: "Close guide",
        pause: "Pause",
        resume: "Resume",
        stepOf: (n, tot) => `Step ${n} of ${tot}`,
      },
      hi: {
        tapHere: "यहाँ टैप करें",
        dismiss: "बंद करने के लिए बाहर टैप करें या Esc दबाएँ।",
        close: "गाइड बंद करें",
        pause: "रोकें",
        resume: "जारी रखें",
        stepOf: (n, tot) => `चरण ${n} / ${tot}`,
      },
      te: {
        tapHere: "ఇక్కడ నొక్కండి",
        dismiss: "మూసివేయడానికి బయట నొక్కండి లేదా Esc నొక్కండి.",
        close: "గైడ్ మూసివేయి",
        pause: "ఆపు",
        resume: "కొనసాగించు",
        stepOf: (n, tot) => `దశ ${n} / ${tot}`,
      },
      ta: {
        tapHere: "இங்கே தட்டவும்",
        dismiss: "மூட வெளியே தட்டவும் அல்லது Esc அழுத்தவும்.",
        close: "வழிகாட்டியை மூடு",
        pause: "இடைநிறுத்து",
        resume: "தொடரவும்",
        stepOf: (n, tot) => `படி ${n} / ${tot}`,
      },
    };
    const uiLang = () => {
      const code = (typeof document !== "undefined" ? document.documentElement?.lang : "en") || "en";
      const short = code.slice(0, 2).toLowerCase();
      return GUIDE_UI[short] || GUIDE_UI.en;
    };
    const root = document.createElement("div");
    root.className = "guide-root";
    root.hidden = true;
    root.setAttribute("role", "region");
    root.setAttribute("aria-label", "Mr.Doc guided navigation");

    const backdrop = document.createElement("div");
    backdrop.className = "guide-backdrop";

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "guide-svg");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `
      <defs>
        <mask id="guide-reveal-mask" maskUnits="userSpaceOnUse">
          <path id="guide-mask-path" fill="none" stroke="#ffffff" stroke-width="32" stroke-linecap="round" d="" />
        </mask>
      </defs>
      <g mask="url(#guide-reveal-mask)">
        <path class="guide-path-glow" id="guide-path-glow" d="" />
        <path class="guide-path-dots" id="guide-path-dots" d="" />
      </g>
      <rect class="guide-ring-progress" id="guide-ring-progress" x="0" y="0" width="0" height="0" rx="12" ry="12" hidden />
    `;

    const ring = document.createElement("div");
    ring.className = "guide-ring";

    const tapPill = document.createElement("div");
    tapPill.className = "guide-tap-pill";
    tapPill.hidden = true;
    tapPill.textContent = "TAP HERE";

    const bubble = document.createElement("div");
    bubble.className = "guide-bubble";
    bubble.hidden = true;
    bubble.setAttribute("role", "status");
    bubble.setAttribute("aria-live", "polite");
    bubble.innerHTML = `
      <span class="guide-bubble-step" id="guide-step-label" hidden></span>
      <p class="guide-bubble-text" id="guide-bubble-text"></p>
      <p class="guide-dismiss-hint">Tap outside or press Esc to close.</p>
    `;

    const cursor = document.createElement("div");
    cursor.className = "guide-cursor";
    cursor.hidden = true;
    cursor.innerHTML = `
      <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <path d="M5 3 L21 13.5 L13.5 15.2 L10.2 22.5 Z" fill="#ffffff" stroke="#0f172a" stroke-width="1.8" stroke-linejoin="round" />
      </svg>
    `;

    const skipBtn = document.createElement("button");
    skipBtn.type = "button";
    skipBtn.className = "guide-skip";
    skipBtn.textContent = "Close guide";
    const pauseBtn = document.createElement("button");
    pauseBtn.type = "button";
    pauseBtn.className = "guide-skip guide-pause";
    pauseBtn.textContent = "Pause";
    pauseBtn.hidden = true;
    pauseBtn.setAttribute("aria-label", "Pause automatic navigation");

    root.append(backdrop, svg, ring, tapPill, bubble, cursor, skipBtn, pauseBtn);
    document.body.appendChild(root);

    const pathGlow = /** @type {SVGPathElement} */ (svg.querySelector("#guide-path-glow"));
    const pathDots = /** @type {SVGPathElement} */ (svg.querySelector("#guide-path-dots"));
    const maskPath = /** @type {SVGPathElement} */ (svg.querySelector("#guide-mask-path"));
    const ringProgress = /** @type {SVGRectElement} */ (svg.querySelector("#guide-ring-progress"));
    const stepLabel = /** @type {HTMLElement} */ (bubble.querySelector("#guide-step-label"));
    const bubbleText = /** @type {HTMLElement} */ (bubble.querySelector("#guide-bubble-text"));

    /** @type {HTMLElement | null} */
    let currentTarget = null;
    let currentStepLabel = "";
    let lastDrawnKey = "";
    let maskAnimRaf = 0;
    let cursorAnimRaf = 0;
    let followRaf = 0;
    let typeTimer = 0;
    let typeSeq = 0;
    let resizeObs = null;
    let layoutRaf = 0;
    let currentTargetCenter = { x: 0, y: 0 };
    let drawnBox = null;
    let geometryRaf = 0;
    let lastFrameTime = 0;
    let leaveTimer = 0;

    const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isHomeChatActive = () => Boolean(document.getElementById("view-chat")?.classList.contains("active"));

    function typeBubbleText(text) {
      const seq = ++typeSeq;
      clearTimeout(typeTimer);
      bubbleText.textContent = "";
      if (reducedMotion()) {
        bubbleText.classList.remove("is-typing");
        bubbleText.textContent = text;
        return;
      }
      bubbleText.classList.add("is-typing");
      let i = 0;
      const tick = () => {
        if (seq !== typeSeq) return;
        bubbleText.textContent = text.slice(0, ++i);
        if (i < text.length) {
          typeTimer = setTimeout(tick, /[,.!?]/.test(text[i - 1]) ? 120 : 24);
        } else {
          bubbleText.classList.remove("is-typing");
        }
      };
      tick();
    }

    function getOriginPoint(targetBox) {
      if (isHomeChatActive()) {
        const sbRect = document.getElementById("sb")?.getBoundingClientRect();
        if (sbRect && sbRect.width > 0 && sbRect.height > 0) {
          if (window.innerWidth < 760) {
            const onLeft = targetBox.right < sbRect.left + sbRect.width * 0.5;
            return {
              sx: sbRect.left + sbRect.width * (onLeft ? 0.42 : 0.58),
              sy: sbRect.top + sbRect.height * 0.62,
            };
          }
          if (targetBox.right < sbRect.left + 40) {
            return { sx: sbRect.left + 28, sy: sbRect.top + sbRect.height * 0.44 };
          }
          return { sx: sbRect.right - 22, sy: sbRect.top + sbRect.height * 0.44 };
        }
      }
      if (window.MrDocAssistant?.getGuideAnchor) {
        const pt = window.MrDocAssistant.getGuideAnchor();
        if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
          return { sx: pt.x, sy: pt.y };
        }
      }
      return {
        sx: targetBox.right < window.innerWidth * 0.5 ? window.innerWidth * 0.65 : window.innerWidth * 0.35,
        sy: window.innerHeight - 70,
      };
    }

    function positionTapPill(box) {
      if (tapPill.hidden) return;
      const pw = tapPill.offsetWidth || 104;
      const ph = tapPill.offsetHeight || 28;
      let left = box.left + box.width / 2 - pw / 2;
      let top = box.top - ph - 12;
      if (top < 70) top = box.bottom + 12;
      if (top + ph > window.innerHeight - 14) {
        top = Math.max(12, box.top - ph - 10);
      }
      left = Math.max(12, Math.min(window.innerWidth - pw - 12, left));
      tapPill.style.left = `${Math.round(left)}px`;
      tapPill.style.top = `${Math.round(top)}px`;
    }

    function positionBubble(box) {
      if (bubble.hidden) return;
      const bw = bubble.offsetWidth || 290;
      const bh = bubble.offsetHeight || 74;
      const margin = 16;
      let left = box.left + box.width / 2 - bw / 2;
      let top = box.bottom + margin;

      const sbRect = isHomeChatActive() ? document.getElementById("sb")?.getBoundingClientRect() : null;
      if (sbRect && sbRect.width > 0 && window.innerWidth >= 760) {
        left = sbRect.right + 18;
        // Place bubble below the curved pointer when target is in the upper half so the line is never cut off
        const targetIsUpper = box.top < window.innerHeight * 0.45;
        top = targetIsUpper ? sbRect.top + sbRect.height * 0.62 : sbRect.top + sbRect.height * 0.14;
        // Avoid overlapping the target cutout
        if (left < box.right + margin && left + bw > box.left - margin && top < box.bottom + margin && top + bh > box.top - margin) {
          top = box.bottom + margin;
          if (top + bh > window.innerHeight - 16) top = Math.max(16, box.top - bh - margin);
        }
      } else {
        if (top + bh > window.innerHeight - 16) top = box.top - bh - margin;
      }
      if (!tapPill.hidden) {
        const ptTop = parseFloat(tapPill.style.top || "0");
        const ptH = tapPill.offsetHeight || 28;
        const ptBottom = ptTop + ptH;
        const ptLeft = parseFloat(tapPill.style.left || "0");
        const ptW = tapPill.offsetWidth || 104;
        const overlapsH = left < ptLeft + ptW + 8 && left + bw > ptLeft - 8;
        const overlapsV = top < ptBottom + 8 && top + bh > ptTop - 8;
        if (overlapsH && overlapsV) {
          if (ptBottom + 10 + bh <= window.innerHeight - 14) top = ptBottom + 10;
          else if (ptTop - 10 - bh >= 14) top = ptTop - 10 - bh;
        }
      }
      left = Math.max(14, Math.min(window.innerWidth - bw - 14, left));
      top = Math.max(14, Math.min(window.innerHeight - bh - 14, top));
      bubble.style.left = `${Math.round(left)}px`;
      bubble.style.top = `${Math.round(top)}px`;
    }

    function animatePathReveal(key) {
      cancelAnimationFrame(maskAnimRaf);
      const total = pathDots.getTotalLength();
      if (!total) return;
      if (reducedMotion() || key === lastDrawnKey) {
        maskPath.style.strokeDasharray = "none";
        maskPath.style.strokeDashoffset = "0";
        lastDrawnKey = key;
        return;
      }
      lastDrawnKey = key;
      maskPath.style.strokeDasharray = `${total} ${total}`;
      maskPath.style.strokeDashoffset = `${total}`;
      const start = performance.now();
      const duration = Math.min(820, Math.max(420, total * 1.15));
      const step = (now) => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        maskPath.style.strokeDashoffset = `${total * (1 - eased)}`;
        if (p < 1) maskAnimRaf = requestAnimationFrame(step);
        else {
          maskPath.style.strokeDasharray = "none";
          maskPath.style.strokeDashoffset = "0";
        }
      };
      maskAnimRaf = requestAnimationFrame(step);
    }

    function updateLayout(animateReveal = false) {
      if (root.hidden || !currentTarget || !currentTarget.isConnected) return;
      const destination = getPaddedRect(currentTarget);
      const now = performance.now();
      const fraction = reducedMotion() ? 1 : 1 - Math.exp(-Math.min(40, now - (lastFrameTime || now - 16)) / 115);
      lastFrameTime = now;
      if (!drawnBox || reducedMotion()) drawnBox = { ...destination };
      let distance = 0;
      for (const key of Object.keys(destination)) {
        distance = Math.max(distance, Math.abs(destination[key] - drawnBox[key]));
        drawnBox[key] += (destination[key] - drawnBox[key]) * fraction;
      }
      if (distance < 0.25) drawnBox = { ...destination };
      else if (!geometryRaf) geometryRaf = requestAnimationFrame(() => { geometryRaf = 0; updateLayout(false); });
      const box = drawnBox;
      currentTargetCenter = { x: box.left + box.width / 2, y: box.top + box.height / 2 };

      // Keep the editor and its visible Save action readable while blurring the surroundings.
      const editor = root.classList.contains("guide-review") ? currentTarget.closest(".mh-profile-edit, form") : null;
      const clearBox = editor ? getPaddedRect(editor) : box;
      backdrop.style.clipPath = buildCutoutClipPath(clearBox);
      backdrop.style.webkitClipPath = buildCutoutClipPath(clearBox);

      ring.style.left = `${box.left}px`;
      ring.style.top = `${box.top}px`;
      ring.style.width = `${box.width}px`;
      ring.style.height = `${box.height}px`;
      ring.style.borderRadius = `${box.radius}px`;

      ringProgress.setAttribute("x", String(box.left));
      ringProgress.setAttribute("y", String(box.top));
      ringProgress.setAttribute("width", String(box.width));
      ringProgress.setAttribute("height", String(box.height));
      ringProgress.setAttribute("rx", String(box.radius));
      ringProgress.setAttribute("ry", String(box.radius));

      const { sx, sy } = getOriginPoint(box);
      const curve = buildCurvedPath(sx, sy, box);
      pathGlow.setAttribute("d", curve.d);
      pathDots.setAttribute("d", curve.d);
      maskPath.setAttribute("d", curve.d);

      positionTapPill(box);
      positionBubble(box);
      root.classList.toggle("guide-controls-top", box.bottom > window.innerHeight - 96);
      if (animateReveal) {
        animatePathReveal(`${currentTarget.dataset.guideId || ""}:${Math.round(box.left)}:${Math.round(box.top)}`);
      } else {
        maskPath.style.strokeDasharray = "none";
        maskPath.style.strokeDashoffset = "0";
      }
    }

    const scheduleLayout = () => {
      cancelAnimationFrame(layoutRaf);
      layoutRaf = requestAnimationFrame(() => updateLayout(false));
    };

    window.addEventListener("resize", scheduleLayout);
    window.addEventListener("scroll", scheduleLayout, true);

    return {
      /**
       * Show the overlay pointing to `target` with step copy.
       * @param {{ target: HTMLElement, say: string, stepIndex: number, totalSteps: number, hint: string, reviewMode?: boolean }} params
       */
      showStep({ target, say, stepIndex, totalSteps, hint, reviewMode = false }) {
        clearTimeout(leaveTimer);
        root.classList.remove("guide-leaving");
        if (!reducedMotion()) backdrop.animate?.([{opacity:0,backdropFilter:"blur(0px)"},{opacity:1,backdropFilter:"blur(6px)"}], {duration:650,easing:"cubic-bezier(.22,1,.36,1)"});
        root.classList.toggle("guide-review", reviewMode);
        const g = uiLang();
        currentTarget = target;
        currentStepLabel = totalSteps > 1 ? g.stepOf(stepIndex + 1, totalSteps) : "";
        lastDrawnKey = "";
        cursor.hidden = true;
        cursor.classList.remove("is-pressing");
        ring.classList.remove("is-pressed");
        ringProgress.setAttribute("hidden", "");
        ringProgress.style.strokeDasharray = "";
        ringProgress.style.strokeDashoffset = "";
        tapPill.hidden = false;
        tapPill.textContent = hint || g.tapHere;
        skipBtn.textContent = g.close;
        const dismissEl = bubble.querySelector(".guide-dismiss-hint");
        if (dismissEl) dismissEl.textContent = g.dismiss;
        pauseBtn.textContent = g.pause;

        const targetBox = getPaddedRect(target);
        const onHome = isHomeChatActive();
        document.body.classList.toggle("guide-home-char", onHome);
        document.body.classList.toggle("guide-target-mda", Boolean(target?.closest?.(".mda")));

        if (onHome || !window.MrDocAssistant?.startGuideVisual) {
          window.MrDocAssistant?.stopGuideVisual?.();
          bubble.hidden = false;
          stepLabel.hidden = !currentStepLabel;
          stepLabel.textContent = currentStepLabel;
          typeBubbleText(say);
        } else {
          bubble.hidden = true;
          clearTimeout(typeTimer);
          window.MrDocAssistant.startGuideVisual({
            text: say,
            stepLabel: currentStepLabel,
            targetRect: targetBox,
          });
        }

        document.body.classList.add("guide-active");
        root.hidden = false;

        if (resizeObs) resizeObs.disconnect();
        if (window.ResizeObserver) {
          resizeObs = new ResizeObserver(scheduleLayout);
          resizeObs.observe(target);
        }

        target.scrollIntoView?.({ block: "center", inline: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
        requestAnimationFrame(() => {
          updateLayout(true);
          cancelAnimationFrame(followRaf);
          const until = performance.now() + 760;
          const follow = () => {
            if (root.hidden || performance.now() > until) return;
            updateLayout(false);
            followRaf = requestAnimationFrame(follow);
          };
          followRaf = requestAnimationFrame(follow);
        });
      },

      setHint(text) {
        if (!text) return;
        tapPill.textContent = text;
        if (currentTarget && currentTarget.isConnected) {
          positionTapPill(getPaddedRect(currentTarget));
        }
      },

      /** @param {boolean} speaking */
      setSpeaking(speaking) {
        if (!isHomeChatActive()) {
          window.MrDocAssistant?.setGuideSpeaking?.(speaking);
        }
      },

      /**
       * Fill the target's rounded border from 0% to 100%, pulse, and resolve for auto-click.
       * @param {number} [fillMs=1600]
       * @returns {Promise<void>}
       */
      playAutoClick(fillMs = 1600) {
        cancelAnimationFrame(cursorAnimRaf);
        cursor.hidden = true;
        return new Promise((resolve) => {
          const total = ringProgress.getTotalLength?.() || 0;
          if (!total || reducedMotion()) {
            ring.classList.add("is-pressed");
            setTimeout(() => {
              ring.classList.remove("is-pressed");
              resolve();
            }, 260);
            return;
          }

          ringProgress.removeAttribute("hidden");
          ringProgress.style.strokeDasharray = `${total} ${total}`;
          ringProgress.style.strokeDashoffset = `${total}`;
          const start = performance.now();

          const step = (now) => {
            if (root.hidden) {
              ringProgress.setAttribute("hidden", "");
              return resolve();
            }
            const p = Math.min(1, (now - start) / fillMs);
            ringProgress.style.strokeDashoffset = `${total * (1 - p)}`;
            if (p < 1) {
              cursorAnimRaf = requestAnimationFrame(step);
            } else {
              ring.classList.add("is-pressed");
              const ripple = document.createElement("div");
              ripple.className = "guide-cursor-ripple";
              ripple.style.left = `${currentTargetCenter.x}px`;
              ripple.style.top = `${currentTargetCenter.y}px`;
              root.appendChild(ripple);
              setTimeout(() => ripple.remove(), 480);
              setTimeout(() => {
                ring.classList.remove("is-pressed");
                ringProgress.setAttribute("hidden", "");
                resolve();
              }, 220);
            }
          };
          cursorAnimRaf = requestAnimationFrame(step);
        });
      },

      recalculate() {
        scheduleLayout();
      },

      hide() {
        cancelAnimationFrame(geometryRaf);
        geometryRaf = 0;
        drawnBox = null;
        lastFrameTime = 0;
        cancelAnimationFrame(maskAnimRaf);
        cancelAnimationFrame(cursorAnimRaf);
        cancelAnimationFrame(followRaf);
        cancelAnimationFrame(layoutRaf);
        clearTimeout(typeTimer);
        if (resizeObs) {
          resizeObs.disconnect();
          resizeObs = null;
        }
        currentTarget = null;
        cursor.hidden = true;
        ringProgress.setAttribute("hidden", "");
        tapPill.hidden = true;
        bubble.hidden = true;
        window.MrDocAssistant?.stopGuideVisual?.();
        root.classList.add("guide-leaving");
        clearTimeout(leaveTimer);
        leaveTimer = setTimeout(() => { root.hidden = true; root.classList.remove("guide-leaving"); }, reducedMotion() ? 0 : 450);
        document.body.classList.remove("guide-active", "guide-home-char", "guide-target-mda");
      },

      /** @param {() => void} handler */
      onSkip(handler) {
        skipBtn.onclick = handler;
        backdrop.onclick = (event) => {
          event.stopPropagation();
          handler();
        };
      },
      onPause(handler) { pauseBtn.onclick = handler; },
      setPausable(enabled) { pauseBtn.hidden = !enabled; },
      setPaused(paused) {
        const g = uiLang();
        pauseBtn.textContent = paused ? g.resume : g.pause;
        pauseBtn.setAttribute("aria-label", paused ? g.resume : g.pause);
      },
    };
  }

  window.MrDocGuideOverlay = { createGuideOverlay };
})();
