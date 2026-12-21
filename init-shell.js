(() => {
  try {
    const isDark = localStorage.getItem("mrdoc-theme") === "dark";
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    const meta = document.getElementById("mrdoc-theme-color");
    if (meta) meta.setAttribute("content", isDark ? "#111a20" : "#17384b");
    const cs = document.getElementById("mrdoc-color-scheme");
    if (cs) cs.setAttribute("content", isDark ? "dark" : "light");
  } catch (_) {
    document.documentElement.dataset.theme = "light";
  }
  const initBodyClasses = () => {
    if (window.matchMedia && window.matchMedia("(min-width: 768px)").matches) {
      document.body?.classList.add("sidebar-persistent");
    }
    if (!window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.classList.add("mrdoc-shell-intro");
    }
  };
  if (document.body) initBodyClasses();
  else document.addEventListener("DOMContentLoaded", initBodyClasses, { once: true });
  if (typeof navigator !== "undefined" && "serviceWorker" in navigator && /^https?:$/i.test(window.location.protocol)) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }, { once: true });
  }
})();
