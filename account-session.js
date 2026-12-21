/* Same-origin or configured Render backend account transport. Retries only a rejected
   CSRF check (or expired Bearer token when a refresh token is stored), never an uncertain
   save or provider request. Shared by onboarding and the workspace. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory;
  else root.MrDocAccount = factory({
    fetch: root.fetch.bind(root),
    getApiBase: () => root.MRDOC_API_BASE || "",
    storage: root.localStorage,
    onSession: session => {
      root.mrdocCsrfToken = session?.csrfToken || "";
      root.dispatchEvent(new CustomEvent("mrdoc:account-session", { detail: session }));
    },
    onConflict: detail => {
      root.dispatchEvent(new CustomEvent("mrdoc:account-conflict", { detail }));
    },
  });
})(typeof window !== "undefined" ? window : globalThis, function createAccountTransport(deps) {
  "use strict";
  const TOKEN_KEY = "mrdoc_bearer_token";
  const REFRESH_KEY = "mrdoc_refresh_token";
  let session = null, refreshing = null;
  const protectedRoutes = new Set([
    "/api/account/data",
    "/api/files/upload",
    "/api/files/delete",
    "/api/auth/logout",
    "/api/assistant",
    "/api/assistant/stream",
    "/api/chat",
    "/api/claude",
    "/api/claude/messages",
    "/api/analyze-record",
    "/api/analyze-abha",
    "/api/translate-record",
    "/api/transcribe",
    "/api/tts",
    "/api/tts/stream",
    "/api/appointments/send-email",
    "/api/appointments/check-email-replies",
    "/api/routine/create",
    "/api/routine/dose",
    "/api/strip-check",
    "/api/bill-check",
    "/api/family/invite",
    "/api/family/join",
    "/api/family/revoke",
  ]);
  const ACCOUNT_CONFLICT_MSG = "The signed-in account changed in another tab. Reload before saving; your on-device changes have been preserved.";
  function apiBase() {
    const raw = typeof deps.getApiBase === "function" ? deps.getApiBase() : (deps.apiBase || "");
    return String(raw || "").trim().replace(/\/+$/, "");
  }
  function isRemoteApi() {
    return Boolean(apiBase());
  }
  function apiUrl(url) {
    const raw = String(url || "");
    const base = apiBase();
    if (!base || !raw.startsWith("/")) return raw;
    return base + raw;
  }
  function routePath(url) {
    return String(url || "").replace(/^https?:\/\/[^/]+/i, "").split("?")[0];
  }
  function readStoredToken(key) {
    try { return deps.storage?.getItem?.(key) || ""; } catch (_) { return ""; }
  }
  function writeStoredToken(key, value) {
    try {
      if (!deps.storage) return;
      if (value) deps.storage.setItem(key, value);
      else deps.storage.removeItem(key);
    } catch (_) {}
  }
  function currentAccessToken() {
    return session?.accessToken || (isRemoteApi() ? readStoredToken(TOKEN_KEY) : "");
  }
  function currentRefreshToken() {
    return session?.refreshToken || (isRemoteApi() ? readStoredToken(REFRESH_KEY) : "");
  }
  function acceptSession(next) {
    const prevAccess = session?.accessToken || (isRemoteApi() ? readStoredToken(TOKEN_KEY) : "");
    const prevRefresh = session?.refreshToken || (isRemoteApi() ? readStoredToken(REFRESH_KEY) : "");
    if (!next?.user?.id) {
      session = null;
      if (isRemoteApi() || prevAccess || prevRefresh) {
        writeStoredToken(TOKEN_KEY, "");
        writeStoredToken(REFRESH_KEY, "");
      }
      deps.onSession?.(null);
      return null;
    }
    const accessToken = next.accessToken || prevAccess || "";
    const refreshToken = next.refreshToken || prevRefresh || "";
    session = {
      user: next.user,
      csrfToken: next.csrfToken || "",
      ...(accessToken ? { accessToken } : {}),
      ...(refreshToken ? { refreshToken } : {}),
    };
    if (isRemoteApi() || next.accessToken || next.refreshToken) {
      writeStoredToken(TOKEN_KEY, accessToken);
      writeStoredToken(REFRESH_KEY, refreshToken);
    }
    deps.onSession?.(session);
    return session;
  }
  function acceptResponse(response) {
    const token = response.headers?.get("X-CSRF-Token");
    const owner = response.headers?.get("X-MrDoc-Account");
    if (owner && session?.user?.id && owner !== session.user.id) {
      deps.onConflict?.({ expectedUser: session.user.id, actualUser: owner });
      throw new Error(ACCOUNT_CONFLICT_MSG);
    }
    if (token && session && (!owner || owner === session.user.id)) acceptSession({ ...session, csrfToken: token });
  }
  async function refresh(expectedUser) {
    if (!refreshing) refreshing = (async () => {
      const storedRefresh = currentRefreshToken();
      if (isRemoteApi() && storedRefresh) {
        const refreshResp = await deps.fetch(apiUrl("/api/auth/refresh"), {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", "X-MrDoc-Client": "capacitor" },
          body: JSON.stringify({ refresh_token: storedRefresh, clientMode: "bearer" }),
        });
        const refreshData = await refreshResp.json().catch(() => ({}));
        if (refreshResp.ok && refreshData.authenticated && refreshData.user?.id) {
          return refreshData;
        }
      }
      const token = currentAccessToken();
      const response = await deps.fetch(apiUrl("/api/auth/session"), {
        credentials: isRemoteApi() ? "include" : "same-origin",
        cache: "no-store",
        headers: {
          ...(isRemoteApi() ? { "X-MrDoc-Client": "capacitor" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await response.json();
      if (!response.ok || !data.authenticated || !data.user?.id) {
        acceptSession(null);
        throw new Error("Sign in again to sync your changes. Your on-device draft is preserved.");
      }
      return data;
    })().finally(() => { refreshing = null; });
    const next = await refreshing;
    if (expectedUser && next.user.id !== expectedUser) {
      deps.onConflict?.({ expectedUser, actualUser: next.user.id });
      throw new Error(ACCOUNT_CONFLICT_MSG);
    }
    return acceptSession(next);
  }
  async function fetchAccount(url, options = {}) {
    const targetUrl = apiUrl(url);
    const path = routePath(url);
    const mutation = !["GET", "HEAD"].includes((options.method || "GET").toUpperCase());
    const protectedMutation = mutation && protectedRoutes.has(path);
    const expectedUser = session?.user.id;
    const remote = isRemoteApi();
    const send = () => {
      const token = currentAccessToken();
      return deps.fetch(targetUrl, {
        ...options,
        credentials: options.credentials || (remote ? "include" : "same-origin"),
        headers: {
          ...(remote ? { "X-MrDoc-Client": "capacitor" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...options.headers,
          ...(protectedMutation && session?.csrfToken ? { "X-CSRF-Token": session.csrfToken } : {}),
          ...(protectedMutation && session?.user?.id ? { "X-MrDoc-Account": session.user.id } : {}),
        },
      });
    };
    let response = await send();
    acceptResponse(response);
    if (path === "/api/auth/session" && remote && currentRefreshToken()) {
      const needsRefresh = response.status === 401 || (response.ok && await response.clone().json().then(d => d && d.authenticated === false).catch(() => false));
      if (needsRefresh) {
        try {
          const refreshed = await refresh(expectedUser);
          if (refreshed?.user?.id) {
            return new Response(JSON.stringify({
              authenticated: true,
              user: refreshed.user,
              csrfToken: refreshed.csrfToken || "",
              accessToken: refreshed.accessToken || "",
            }), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }
        } catch (_) {}
      }
    }
    if (response.status === 401 && remote && currentRefreshToken() && !/\/api\/auth\/refresh$/.test(path)) {
      try {
        await refresh(expectedUser);
        if (options.signal?.aborted) throw new DOMException("Request cancelled", "AbortError");
        response = await send();
        acceptResponse(response);
      } catch (_) {}
    }
    if (protectedMutation && response.status === 403) {
      const rejected = await response.clone().json().catch(() => ({}));
      if (rejected.code === "csrf_expired" || /could not be verified/i.test(rejected.error || "")) {
        await refresh(expectedUser);
        if (options.signal?.aborted) throw new DOMException("Request cancelled", "AbortError");
        response = await send();
        acceptResponse(response);
      }
    }
    if (response.status === 409) {
      const conflict = await response.clone().json().catch(() => ({}));
      if (/account changed/i.test(conflict.error || "")) {
        deps.onConflict?.({ expectedUser, actualUser: "" });
        throw new Error(ACCOUNT_CONFLICT_MSG);
      }
    }
    return response;
  }
  return { fetch: fetchAccount, acceptSession, refresh, getSession: () => session, apiUrl, apiBase, isRemoteApi };
});
