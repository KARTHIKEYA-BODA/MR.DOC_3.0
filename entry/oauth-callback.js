(async function () {
  var statusEl = document.getElementById("status");
  var query = new URLSearchParams(window.location.search);
  var hash = new URLSearchParams((window.location.hash || "").replace(/^#/, ""));
  var err = query.get("error_description") || hash.get("error_description") || query.get("error") || hash.get("error");
  if (err) {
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
    window.location.replace("/entry/index.html?auth_error=" + encodeURIComponent("Sign-in could not be completed. Please try again."));
    return;
  }
  try {
    var resp = await fetch("/api/auth/oauth/callback", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code, access_token: accessToken, refresh_token: refreshToken })
    });
    var result = await resp.json();
    if (!resp.ok || !result.success) {
      throw new Error(result.error || "Sign-in could not be completed.");
    }
    window.location.replace("/entry/index.html?oauth=success");
  } catch (error) {
    statusEl.textContent = error.message || "Authentication failed.";
    setTimeout(function () {
      window.location.replace("/entry/index.html?auth_error=" + encodeURIComponent(error.message || "Authentication failed."));
    }, 1200);
  }
})();
