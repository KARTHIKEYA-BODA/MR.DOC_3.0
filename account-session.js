/* Same-origin account transport. Retries only a rejected CSRF check, never an
   uncertain save or a provider request. Shared by onboarding and the workspace. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory;
  else root.MrDocAccount = factory({ fetch: root.fetch.bind(root), onSession: session => {
    root.mrdocCsrfToken = session?.csrfToken || "";
    root.dispatchEvent(new CustomEvent("mrdoc:account-session", { detail: session }));
  }, onConflict: detail => {
    root.dispatchEvent(new CustomEvent("mrdoc:account-conflict", { detail }));
  }});
})(typeof window !== "undefined" ? window : globalThis, function createAccountTransport(deps) {
  "use strict";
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
  ]);
  const ACCOUNT_CONFLICT_MSG = "The signed-in account changed in another tab. Reload before saving; your on-device changes have been preserved.";
  function acceptSession(next) {
    session = next?.user?.id ? { user: next.user, csrfToken: next.csrfToken || "" } : null;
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
      const response = await deps.fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" });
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
    const path = String(url).split("?")[0];
    const mutation = !["GET", "HEAD"].includes((options.method || "GET").toUpperCase());
    const protectedMutation = mutation && protectedRoutes.has(path);
    const expectedUser = session?.user.id;
    const send = () => deps.fetch(url, { ...options, credentials: "same-origin", headers: {
      ...options.headers,
      ...(protectedMutation && session?.csrfToken ? { "X-CSRF-Token": session.csrfToken } : {}),
      ...(protectedMutation && session?.user?.id ? { "X-MrDoc-Account": session.user.id } : {}),
    }});
    let response = await send();
    acceptResponse(response);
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
  return { fetch: fetchAccount, acceptSession, refresh, getSession: () => session };
});
