/*!
 * Mr.Doc intro  (frame-driven timeline, same idea as Remotion: every frame is a pure function of time)
 *
 *  1. The solid plus halves sweep in from the left and right while continuously rotating
 *  2. they wipe "Mr.Doc" away on that same movement and lock together in the middle
 *  3. once attached in the middle, the white heartbeat line draws fast and smooth from start to end
 *  4. the joined logo spins once, then splits and flies out to the corners
 *     while a blue circle grows from the centre, then clears outward and reveals the page
 *
 * Use: put this as the FIRST thing inside <body>  (prevents any flash of the page):
 *        <script src="mrdoc-intro.js"></script>
 *
 * Options (data attributes on the script tag):
 *   data-once="true"   play once per browser tab session (default: plays on every page open)
 *
 * Click / tap / Esc skips it. A "mrdoc:intro-done" event fires on window when the page is revealed.
 */
(function () {
  "use strict";
  if (window.__mrdocIntro) return;

  var script = document.currentScript;
  var once = !!(script && script.dataset.once === "true");
  var manual = !!window.__MRDOC_MANUAL; // test hook: no auto-play, drive with __mrdocIntro.seek(ms)
  var root = document.documentElement;

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var oauthResuming = root.classList.contains("oauth-resuming");
  var replay = new URLSearchParams(window.location.search).get("reveal") === "1";
  var navEntry = (window.performance && window.performance.getEntriesByType) ? window.performance.getEntriesByType("navigation")[0] : null;
  var isBackForward = !!(navEntry && navEntry.type === "back_forward");
  var seen = false;
  try { seen = !replay && (isBackForward || (once && sessionStorage.getItem("mrdoc-intro") === "1")); } catch (e) {}
  if ((reduce || seen || oauthResuming) && !manual) {
    root.classList.remove("mrdoc-pre");
    return;
  }

  /* ---------- brand (sampled from the original logo) ---------- */
  var NAVY = "#173b5d";

  /* ---------- timeline, in ms ---------- */
  var T = {
    in: [0, 180],             // halves appear right when the text starts
    move: [150, 1250],        // solid plus halves sweep in and lock in the middle
    heartbeat: [1250, 1650],  // heartbeat draws start-to-end once attached in the middle
    spin: [1630, 2230],       // joined logo turns as soon as the heartbeat completes
    split: [2180, 2780],      // exit begins before the turn can visually pause
    ro: [2240, 3090],         // circle starts with the first visible break of the plus
    ri: [2690, 3540],         // blue clears outward -> page revealed
    end: 3570
  };

  /* ---------- sizes ---------- */
  var LOGO = 84, FONT = 60, GAP = 26;

  /* ---------- motion helpers (Remotion-style interpolate / spring) ---------- */
  function clamp(v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); }
  function prog(t, r) { return clamp((t - r[0]) / (r[1] - r[0])); }
  function easeInOut(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function spring(sec, o) {
    o = o || {};
    var k = o.stiffness || 140, c = o.damping || 14, m = o.mass || 1;
    var w = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m));
    if (sec <= 0) return 0;
    if (z < 1) {
      var wd = w * Math.sqrt(1 - z * z);
      return 1 - Math.exp(-z * w * sec) * (Math.cos(wd * sec) + (z * w / wd) * Math.sin(wd * sec));
    }
    return 1 - Math.exp(-w * sec) * (1 + w * sec);
  }

  /* ---------- styles ---------- */
  var css =
    "html.mrdoc-lock{overflow:hidden!important}" +
    "html.mrdoc-pre body>*:not(.mrdoc-intro){visibility:hidden!important}" +
    "html.mrdoc-reveal-pending body>*:not(.mrdoc-intro){visibility:hidden!important}" +
    ".mrdoc-intro{position:fixed;inset:0;z-index:2147483000;overflow:hidden;cursor:pointer;" +
    "--ro:-2px;--ri:-2px;-webkit-tap-highlight-color:transparent}" +
    ".mi-white,.mi-blue{position:absolute;inset:0}" +
    ".mi-white{background:#fff;" +
    "-webkit-mask-image:radial-gradient(circle at 50% 50%,transparent var(--ro),#000 calc(var(--ro) + 1.5px));" +
    "mask-image:radial-gradient(circle at 50% 50%,transparent var(--ro),#000 calc(var(--ro) + 1.5px))}" +
    ".mi-blue{" +
    "background:radial-gradient(circle at 50% 50%,#8fcaf6 var(--ri),#2b82c9 calc(var(--ri) + 110px),#1a66a3 var(--ro));" +
    "-webkit-mask-image:radial-gradient(circle at 50% 50%,transparent var(--ri),#000 calc(var(--ri) + 1.5px),#000 var(--ro),transparent calc(var(--ro) + 1.5px));" +
    "mask-image:radial-gradient(circle at 50% 50%,transparent var(--ri),#000 calc(var(--ri) + 1.5px),#000 var(--ro),transparent calc(var(--ro) + 1.5px))}" +
    ".mi-stage{position:absolute;left:50%;top:50%;width:0;height:0}" +
    ".mi-word{position:absolute;left:0;top:0;white-space:nowrap;font-weight:700;color:" + NAVY + ";" +
    "font-size:" + FONT + "px;line-height:1;letter-spacing:-0.03em;padding:6px 0 10px;will-change:transform,opacity,filter;" +
    "font-family:'Plus Jakarta Sans','Inter','Segoe UI',system-ui,-apple-system,sans-serif}" +
    ".mi-char{display:inline-block;will-change:transform,opacity}" +
    ".mi-logo{position:absolute;left:" + (-LOGO / 2) + "px;top:" + (-LOGO / 2) + "px;width:" + LOGO + "px;height:" + LOGO + "px;will-change:transform}" +
    ".mi-half{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible;will-change:transform,opacity}" +
    ".mi-hb{fill:none;stroke:#fff;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:100;stroke-dashoffset:100;opacity:0}";

  /* ---------- DOM (vector plus + animated heartbeat per clipped half) ---------- */
  var HEARTBEAT_D = "M -1 24 L 15.2 24 L 18.8 19.6 L 23.0 29.4 L 26.9 17.3 L 30.7 26.6 L 33.4 24 L 49 24";

  function half(side) {
    var clipId = "mrdocClip" + side;
    var gradId = "mrdocPlusGrad" + side;
    var x = side === "L" ? 0 : 23.7, w = 24.3;
    return (
      '<svg class="mi-half mi-' + side + '" viewBox="0 0 48 48" aria-hidden="true">' +
      "<defs>" +
      '<clipPath id="' + clipId + '"><rect x="' + x + '" y="0" width="' + w + '" height="48"/></clipPath>' +
      '<linearGradient id="' + gradId + '" x1="0" y1="0.35" x2="1" y2="0.65">' +
      '<stop offset="0%" stop-color="#2180de"/>' +
      '<stop offset="52%" stop-color="#1da5c8"/>' +
      '<stop offset="100%" stop-color="#1ecdbc"/>' +
      "</linearGradient>" +
      "</defs>" +
      '<g clip-path="url(#' + clipId + ')">' +
      '<rect x="15.6" y="0" width="16.8" height="48" rx="3.6" fill="url(#' + gradId + ')"/>' +
      '<rect x="0" y="15.6" width="48" height="16.8" rx="3.6" fill="url(#' + gradId + ')"/>' +
      '<path class="mi-hb" d="' + HEARTBEAT_D + '" pathLength="100"/>' +
      "</g></svg>"
    );
  }

  var el = {}, vw = 0, vh = 0, textW = 0, D = 0, S = 1, maxR = 0, done = false;

  function layout() {
    vw = root.clientWidth; vh = window.innerHeight;
    var total = textW + 2 * GAP + LOGO;
    S = Math.min(1, (vw - 32) / total);
    D = textW / 2 + GAP;                       // distance of each half's inner edge from the centre
    maxR = Math.hypot(vw, vh) / 2 * 1.04;
    el.stage.style.transform = "scale(" + S + ")";
  }

  /* ---------- render: everything is a pure function of t ---------- */
  function render(t) {
    var inP = easeOut(prog(t, T.in));
    var moveP = easeOut(prog(t, T.move));
    var hbP = easeInOut(prog(t, T.heartbeat));
    var spinP = easeInOut(prog(t, T.spin));
    var splitP = easeInOut(prog(t, T.split));
    var fly = Math.min(1, t < T.split[0] ? 0 : splitP);
    var fx = (vw / 2 + 90) / S, fy = (vh / 2 + 90) / S;
    var travel = 1 - moveP;
    var entryX = vw / (2 * S) + LOGO / 2;
    var incomingLX = -entryX * travel;
    var incomingRX = entryX * travel;
    var lx = incomingLX - fx * fly, ly = -fy * fly;
    var rx = incomingRX + fx * fly, ry = fy * fly;

    // text: rises in, then is wiped from both sides toward the middle as the halves push in
    var half0 = textW / 2;
    var rawContact = clamp((incomingLX + half0) / half0);
    var coverP = easeInOut(rawContact);
    var visible = half0 * (1 - coverP);
    var c = half0 - visible;
    el.word.style.visibility = visible <= 0.5 && t > T.move[0] ? "hidden" : "visible";
    el.word.style.opacity = 1 - coverP;
    el.word.style.transform = "translate(-50%,-50%)";
    el.word.style.clipPath = "inset(-20% " + c + "px -20% " + c + "px)";
    el.word.style.filter = coverP > 0 && coverP < 1 ? "blur(" + coverP * 2.5 + "px)" : "none";
    for (var i = 0; i < el.chars.length; i++) {
      var charP = easeOut(clamp((t - i * 100) / 130));
      el.chars[i].style.opacity = charP;
      el.chars[i].style.transform = "translateY(" + (1 - charP) * 14 + "px) scale(" + lerp(0.88, 1, charP) + ")";
    }

    // halves
    var pop = lerp(0.8, 1, spring(t / 1000, { damping: 12, stiffness: 150 }));
    var bump = 1 + 0.1 * Math.sin(Math.PI * clamp((t - 1180) / 360));  // little pulse when they lock

    var spread = 1 + 0.35 * fly;
    var entryTurn = 720 * travel;

    el.L.style.opacity = el.R.style.opacity = inP;
    el.L.style.transform = "translate(" + lx + "px," + ly + "px) rotate(" + (-entryTurn - 110 * fly) + "deg) scale(" + pop * spread + ")";
    el.R.style.transform = "translate(" + rx + "px," + ry + "px) rotate(" + (entryTurn + 110 * fly) + "deg) scale(" + pop * spread + ")";

    // heartbeat: completely hidden while halves travel in; draws start-to-end only once attached
    var hbOffset = 100 * (1 - hbP);
    var hbVisible = hbP > 0 ? 1 : 0;
    for (var j = 0; j < el.hbs.length; j++) {
      el.hbs[j].style.opacity = hbVisible;
      el.hbs[j].style.strokeDashoffset = hbOffset;
    }

    el.logo.style.transform = "rotate(" + 360 * spinP + "deg) scale(" + bump + ")";

    // blue circle: grows from the centre, then clears outward
    var ro = lerp(-2, maxR, easeInOut(prog(t, T.ro)));
    var ri = Math.min(ro, lerp(-2, maxR, easeInOut(prog(t, T.ri))));
    el.root.style.setProperty("--ro", ro + "px");
    el.root.style.setProperty("--ri", ri + "px");
  }

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("keydown", onKey);
    if (el.root && el.root.parentNode) el.root.remove();
    root.classList.remove("mrdoc-lock", "mrdoc-pre", "mrdoc-reveal-pending");
    try { if (once) sessionStorage.setItem("mrdoc-intro", "1"); } catch (e) {}
    window.dispatchEvent(new Event("mrdoc:intro-done"));
  }

  var raf = 0, t0 = null, skipTo = 0;
  function loop(now) {
    if (t0 === null) t0 = now;
    var t = Math.max(now - t0, skipTo);
    render(t);
    if (t >= T.end) finish(); else raf = requestAnimationFrame(loop);
  }
  function onResize() { layout(); }
  function onKey(e) { if (e.key === "Escape") skip(); }
  function skip() { skipTo = T.end; }

  /* ---------- boot ---------- */
  root.classList.add("mrdoc-lock", "mrdoc-pre", "mrdoc-reveal-pending");
  var safety = setTimeout(finish, 9000);            // never leave the page covered

  function mount() {
    try {
      var f = document.createElement("link");
      f.rel = "stylesheet";
      f.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@700&display=swap";
      document.head.appendChild(f);
      var st = document.createElement("style");
      st.textContent = css;
      document.head.appendChild(st);

      var r = document.createElement("div");
      r.className = "mrdoc-intro";
      r.setAttribute("aria-hidden", "true");
      r.innerHTML =
        '<div class="mi-white"></div><div class="mi-blue"></div>' +
        '<div class="mi-stage"><span class="mi-word"><span class="mi-char">M</span><span class="mi-char">r</span><span class="mi-char">.</span><span class="mi-char">D</span><span class="mi-char">o</span><span class="mi-char">c</span></span>' +
        '<div class="mi-logo">' + half("L") + half("R") + "</div></div>";
      document.body.insertBefore(r, document.body.firstChild);
      el.root = r;
      el.stage = r.querySelector(".mi-stage");
      el.word = r.querySelector(".mi-word");
      el.chars = r.querySelectorAll(".mi-char");
      el.logo = r.querySelector(".mi-logo");
      el.L = r.querySelector(".mi-L");
      el.R = r.querySelector(".mi-R");
      el.hbs = r.querySelectorAll(".mi-hb");
      el.L.style.transformOrigin = "25% 50%";
      el.R.style.transformOrigin = "75% 50%";
      root.classList.remove("mrdoc-pre");          // overlay now covers the page
      r.style.opacity = "0";                       // hold until the font is measured

      var ready = Promise.race([
        (document.fonts && document.fonts.load ? document.fonts.load("700 " + FONT + "px 'Plus Jakarta Sans'") : Promise.resolve()).catch(function () {}),
        new Promise(function (res) { setTimeout(res, 900); })
      ]);
      ready.then(function () {
        if (done) return;
        textW = el.word.offsetWidth;
        layout();
        render(0);
        r.style.opacity = "1";
        root.classList.remove("mrdoc-reveal-pending");
        window.addEventListener("resize", onResize);
        document.addEventListener("keydown", onKey);
        r.addEventListener("pointerdown", skip);
        clearTimeout(safety);
        safety = setTimeout(finish, 9000);
        if (!manual) raf = requestAnimationFrame(loop);
      });
    } catch (err) {
      finish();
    }
  }

  window.__mrdocIntro = { seek: function (ms) { render(ms); }, end: T.end };
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
