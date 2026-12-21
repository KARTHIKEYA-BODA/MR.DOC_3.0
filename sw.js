/* Static-only offline app-shell cache for Mr.Doc. Never caches /api/*, auth callbacks, or user records. */
const CACHE_NAME = "mrdoc-shell-v1.3.1";
const STATIC_ASSETS = [
  "/Mr.Doc%20%E2%80%93%20Health%20Copilot%20(3).html",
  "/styles.css",
  "/motion-tokens.css",
  "/guide-overlay.css",
  "/assistant.css",
  "/init-shell.js",
  "/app.js",
  "/account-session.js",
  "/app-actions.js",
  "/assistant-controller.js",
  "/assistant-ui.js",
  "/health-data.js",
  "/health-knowledge-pack.js",
  "/local-intent-resolver.js",
  "/routine-ui.js",
  "/voice-tasks.js",
  "/voice-actions.js",
  "/guides-registry.js",
  "/guide-overlay.js",
  "/guide-engine.js",
  "/entry/prescription-demo.js",
  "/entry/floating-doctor.js",
  "/entry/floating-doctor.css",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("mrdoc-shell-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (!req || req.method !== "GET") return;
  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname === "/auth/callback") return;

  const isStaticExt = /\.(?:html|css|js|mjs|png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(url.pathname);
  if (!isStaticExt) return;

  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok && resp.type === "basic") {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy).catch(() => {}));
        }
        return resp;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })),
  );
});
