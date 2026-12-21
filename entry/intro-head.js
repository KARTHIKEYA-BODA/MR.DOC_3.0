(() => {
  try {
    document.documentElement.dataset.theme =
      localStorage.getItem("mrdoc-theme") === "dark" ? "dark" : "light";
  } catch (_) {
    document.documentElement.dataset.theme = "light";
  }
  if (/[?&](oauth=success|recovery=1)\b/.test(window.location.search)) {
    document.documentElement.classList.add("oauth-resuming");
  } else if (!window.__mrdocIntro && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("mrdoc-pre");
    const release = () => document.documentElement.classList.remove("mrdoc-pre");
    window.addEventListener("load", () => { if (!window.__mrdocIntro) release(); }, { once: true });
    setTimeout(release, 9000);
  }
  (function(o, c) {
    var n = c.documentElement, t = " w-mod-";
    n.className += t + "js";
    if ("ontouchstart" in o || (o.DocumentTouch && c instanceof DocumentTouch)) {
      n.className += t + "touch";
    }
  })(window, document);
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  window.scrollTo(0, 0);
  window.addEventListener("beforeunload", function () { window.scrollTo(0, 0); });
})();
