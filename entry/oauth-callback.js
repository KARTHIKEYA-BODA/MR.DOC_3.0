(async function () {
  var statusEl = document.getElementById("status");
  var openBtn = document.getElementById("open-app");
  var appRedirect = (document.body && document.body.getAttribute("data-app-redirect") || "").trim();
  function handoffToApp(targetUrl, label) {
    if (openBtn) {
      openBtn.href = targetUrl;
      openBtn.textContent = label || "Open Mr.Doc";
      openBtn.hidden = false;
    }
    statusEl.textContent = "Sign-in verified. Returning to Mr.Doc...";
    window.location.replace(targetUrl);
  }
  var query = new URLSearchParams(window.location.search);
  var hash = new URLSearchParams((window.location.hash || "").replace(/^#/, ""));
  var err = query.get("error_description") || hash.get("error_description") || query.get("error") || hash.get("error");
  if (err) {
    if (appRedirect) {
      window.location.replace(appRedirect + "?auth_error=" + encodeURIComponent(err));
      return;
    }
    window.location.replace("/entry/index.html?auth_error=" + encodeURIComponent(err));
    return;
  }
  var type = query.get("type") || hash.get("type") || "";
  var code = query.get("code") || "";
  var accessToken = hash.get("access_token") || "";
  var refreshToken = hash.get("refresh_token") || "";
  if (type === "recovery") {
    if (accessToken) {
      sessionStorage.setItem("mrdoc_recovery_token", accessToken);
      window.location.replace("/entry/index.html?recovery=1");
      return;
    }
    if (code) {
      try {
        var recResp = await fetch("/api/auth/oauth/callback", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: code })
        });
        var recData = await recResp.json();
        if (recResp.ok && recData.success) {
          window.location.replace("/entry/index.html?recovery=1");
          return;
        }
      } catch (_) {}
    }
  }
  if (!code && !accessToken) {
    var missingMsg = "Sign-in could not be completed. Please try again.";
    if (appRedirect) {
      window.location.replace(appRedirect + "?auth_error=" + encodeURIComponent(missingMsg));
      return;
    }
    window.location.replace("/entry/index.html?auth_error=" + encodeURIComponent(missingMsg));
    return;
  }
  try {
    var resp = await fetch("/api/auth/oauth/callback", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: code,
        access_token: accessToken,
        refresh_token: refreshToken,
        clientMode: appRedirect ? "bearer" : "cookie"
      })
    });
    var result = await resp.json();
    if (!resp.ok || !result.success) {
      throw new Error(result.error || "Sign-in could not be completed.");
    }
    if (appRedirect && result.accessToken) {
      var appParams = new URLSearchParams();
      appParams.set("access_token", result.accessToken);
      if (result.refreshToken) appParams.set("refresh_token", result.refreshToken);
      if (result.csrfToken) appParams.set("csrf_token", result.csrfToken);
      handoffToApp(appRedirect + "#" + appParams.toString(), "Open Mr.Doc");
      return;
    }
    window.location.replace("/entry/index.html?oauth=success");
  } catch (error) {
    statusEl.textContent = error.message || "Authentication failed.";
    setTimeout(function () {
      var msg = error.message || "Authentication failed.";
      if (appRedirect) {
        window.location.replace(appRedirect + "?auth_error=" + encodeURIComponent(msg));
        return;
      }
      window.location.replace("/entry/index.html?auth_error=" + encodeURIComponent(msg));
    }, 1200);
  }
})();
