(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const landing = $("copilot-intro"), auth = $("auth-screen");
  const form = $("auth-form");
  const resetReqForm = $("auth-reset-request-form");
  const resetCompForm = $("auth-reset-complete-form");
  const statusEl = $("auth-status");
  let signup = false, startTutorial = false, activeSession = null;
  const apiUrl = path => (window.MrDocAccount?.apiUrl ? window.MrDocAccount.apiUrl(path) : path);
  const isRemoteApi = () => Boolean(window.MrDocAccount?.isRemoteApi?.());
  const isNativeApp = () => Boolean(window.Capacitor?.isNativePlatform?.() || window.MRDOC_NATIVE_APP);
  const waitForIntroDone = () => new Promise(resolve => {
    if (!document.querySelector(".mrdoc-intro")) return resolve();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.removeEventListener("mrdoc:intro-done", finish);
      resolve();
    };
    window.addEventListener("mrdoc:intro-done", finish, { once: true });
    setTimeout(finish, 4200);
  });
  const apiFetch = (path, options = {}) => {
    if (window.MrDocAccount?.fetch) return window.MrDocAccount.fetch(path, options);
    return fetch(apiUrl(path), { credentials: "same-origin", ...options });
  };

  function setStatus(message, isInfo = false) {
    statusEl.textContent = message || "";
    statusEl.classList.toggle("is-info", Boolean(isInfo));
  }

  function updateStrength() {
    const val = $("auth-password").value;
    const meter = $("auth-strength-meter");
    if (!meter || meter.hidden) return;
    let score = 0;
    if (val.length >= 6) score++;
    if (val.length >= 8) score++;
    if (/[0-9]/.test(val) && /[a-zA-Z]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const colors = ["#ef4444", "#f97316", "#0ea5e9", "#10b981"];
    ["str-bar-1", "str-bar-2", "str-bar-3", "str-bar-4"].forEach((id, idx) => {
      const bar = $(id);
      if (bar) bar.style.backgroundColor = idx < score ? colors[Math.max(0, score - 1)] : "#e2e8f0";
    });
    const hint = $("auth-strength-hint");
    if (hint) {
      hint.textContent = score >= 3 ? "Strong password" : "Use 8+ characters with letters and numbers";
      hint.style.color = score >= 3 ? "#059669" : "#64748b";
    }
  }

  function setMode(next) {
    signup = next;
    form.hidden = false;
    form.style.display = "block";
    if (resetReqForm) { resetReqForm.hidden = true; resetReqForm.style.display = "none"; }
    if (resetCompForm) { resetCompForm.hidden = true; resetCompForm.style.display = "none"; }
    $("auth-signin-tab").classList.toggle("active", !signup);
    $("auth-signup-tab").classList.toggle("active", signup);
    $("auth-signin-tab").setAttribute("aria-selected", String(!signup));
    $("auth-signup-tab").setAttribute("aria-selected", String(signup));
    $("auth-title").textContent = signup ? "Register" : "Sign In";
    $("auth-name-row").style.setProperty("display", signup ? "flex" : "none", "important");
    $("auth-name").required = signup;
    $("auth-submit-text").textContent = signup ? "Register & Start Customization" : "Sign In to Workspace";
    $("auth-switch-prompt").textContent = signup ? "Already have an account? " : "Don't have an account? ";
    $("auth-toggle-mode").textContent = signup ? "Sign In" : "Register";
    $("auth-forgot").style.display = signup ? "none" : "block";
    $("auth-strength-meter").hidden = !signup;
    $("auth-strength-meter").style.display = signup ? "block" : "none";
    $("auth-password").autocomplete = signup ? "new-password" : "current-password";
    $("auth-password").minLength = 10;
    const rememberText = $("auth-remember-text") || document.querySelector(".auth-remember-label span");
    if (rememberText) rememberText.textContent = signup ? "I agree to Terms & Privacy" : "Remember me";
    setStatus("");
    if (signup) updateStrength();
  }

  function showLanding(fromPopstate = false) {
    if (isNativeApp()) {
      showAuth(false, true);
      return;
    }
    auth.hidden = true; landing.hidden = false;
    document.body.classList.remove("auth-active", "onboarding-active");
    document.body.classList.add("intro-active");
    if (!fromPopstate && window.history?.pushState && window.location.hash === "#auth") {
      try { window.history.pushState({ entryView: "landing" }, "", window.location.pathname + window.location.search); } catch (_) {}
    }
    window.scrollTo(0, 0);
  }

  function showAuth(isSignup = false, fromPopstate = false) {
    landing.hidden = true; auth.hidden = false;
    document.body.classList.remove("intro-active");
    document.body.classList.add("auth-active");
    setMode(isSignup);
    if (!fromPopstate && window.history?.pushState) {
      try { window.history.pushState({ entryView: "auth", isSignup: Boolean(isSignup) }, "", "#auth"); } catch (_) {}
    }
    window.scrollTo(0, 0);
  }

  function showResetRequest() {
    form.hidden = true;
    form.style.display = "none";
    if (resetCompForm) { resetCompForm.hidden = true; resetCompForm.style.display = "none"; }
    if (resetReqForm) { resetReqForm.hidden = false; resetReqForm.style.display = "flex"; }
    $("auth-title").textContent = "Reset Password";
    $("auth-reset-email").value = $("auth-email").value.trim();
    setStatus("");
    $("auth-reset-email").focus();
  }

  function showResetComplete() {
    landing.hidden = true; auth.hidden = false;
    document.body.classList.remove("intro-active");
    document.body.classList.add("auth-active");
    form.hidden = true;
    form.style.display = "none";
    if (resetReqForm) { resetReqForm.hidden = true; resetReqForm.style.display = "none"; }
    if (resetCompForm) { resetCompForm.hidden = false; resetCompForm.style.display = "flex"; }
    $("auth-title").textContent = "Set New Password";
    setStatus("");
    $("auth-reset-password").focus();
  }

  const GUEST_WORKSPACE_KEY = "mrdoc_guest_workspace";

  function readWorkspace() {
    try { const value = JSON.parse(localStorage.getItem("carely") || "{}"); return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
    catch (_) { return {}; }
  }
  function updateWorkspace(update) {
    const workspace = readWorkspace(); update(workspace); localStorage.setItem("carely", JSON.stringify(workspace));
  }
  function readGuestWorkspace() {
    try {
      const raw = localStorage.getItem(GUEST_WORKSPACE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw || "{}");
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
      }
      if (!localStorage.getItem("mrdoc_account_id") && localStorage.getItem("mrdoc_has_signed_out") !== "1") {
        const legacy = readWorkspace();
        if (Object.keys(legacy).length) {
          localStorage.setItem(GUEST_WORKSPACE_KEY, JSON.stringify(legacy));
          return legacy;
        }
      }
    } catch (_) {}
    return {};
  }
  function hasNonEmptyValue(value) {
    if (Array.isArray(value)) return value.length > 0;
    return value !== undefined && value !== null && String(value).trim() !== "";
  }
  function shouldSkipOnboarding(workspace) {
    if (!workspace || typeof workspace !== "object") return false;
    if (workspace.onboardingStatus === "complete" || workspace.onboardingStatus === "deferred") return true;
    const profile = workspace.profile && typeof workspace.profile === "object" ? workspace.profile : {};
    const detailKeys = ["age", "gender", "goals", "conditions", "allergies", "voiceLanguage", "language", "blood", "height", "weight", "city", "meds"];
    if (detailKeys.some(key => hasNonEmptyValue(profile[key]))) return true;
    if (Array.isArray(workspace.records) && workspace.records.length > 0) return true;
    if (Array.isArray(workspace.chats) && workspace.chats.length > 0) return true;
    return false;
  }

  async function saveCloudWorkspace(workspace, csrfToken) {
    if (!csrfToken) return;
    const resp = await window.MrDocAccount.fetch("/api/account/data", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
      body: JSON.stringify({ data: workspace, force: true }),
    });
    const result = await resp.json().catch(() => ({}));
    if (!resp.ok || !result.success) throw new Error(result.error || "Could not save your workspace to Supabase.");
    localStorage.setItem("mrdoc_cloud_dirty", "0");
    if (result.updatedAt) localStorage.setItem("mrdoc_cloud_updated_at", result.updatedAt);
  }

  function showVideo() {
    document.body.classList.remove("auth-active", "intro-active");
    const screen = document.createElement("section");
    screen.className = "entry-video-screen";
    screen.setAttribute("aria-label", "Mr.Doc introduces himself as your AI Healthcare Copilot");
    screen.innerHTML = '<div class="entry-video-frame"><video playsinline disablepictureinpicture disableremoteplayback aria-label="Mr.Doc introduces himself as your AI Healthcare Copilot"><source src="/entry/assets/intro/videos/mrdoc-intro-clean.mp4" type="video/mp4"></video><span class="entry-video-corner" aria-hidden="true"></span><span class="entry-video-name" aria-hidden="true">MR.DOC</span></div><button type="button">Skip intro</button>';
    document.body.append(screen);
    const video = screen.querySelector("video");
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const params = new URLSearchParams();
      if (startTutorial) params.set("tour", "1");
      const url = "/Mr.Doc%20%E2%80%93%20Health%20Copilot%20(3).html" + (params.size ? "?" + params : "");
      let color = "#f4f7fb";
      try { if(localStorage.getItem("mrdoc-theme") === "dark") color = "#111a20"; } catch (_) {}
      if (window.MrDocNavigationMotion) return window.MrDocNavigationMotion.go(url, screen.querySelector("button"), color);
      window.location.href = url;
    };
    screen.querySelector("button").addEventListener("click", finish);
    document.addEventListener("keydown", event => { if (event.key === "Enter" && !event.repeat && screen.isConnected) { event.preventDefault(); finish(); } });
    video.addEventListener("ended", finish); video.addEventListener("error", finish);
    video.play().catch(() => { video.muted = true; video.play().catch(finish); });
  }

  function openWorkspaceDirect() {
    const params = new URLSearchParams();
    if (startTutorial) params.set("tour", "1");
    window.location.href = "/Mr.Doc%20%E2%80%93%20Health%20Copilot%20(3).html" + (params.size ? "?" + params : "");
  }

  function launchOnboardingOrApp(workspace, user, csrfToken, forceOnboarding = false) {
    auth.hidden = true;
    document.body.classList.remove("auth-active");
    if (!forceOnboarding && shouldSkipOnboarding(workspace)) {
      if (isNativeApp()) {
        openWorkspaceDirect();
        return;
      }
      showVideo();
      return;
    }
    window.MrDocOnboarding.open({
      profile: workspace.profile || {},
      draft: workspace.onboardingDraft,
      username: user?.username || workspace.profile?.name || "",
      language: ({ en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil" })[workspace.voiceLang || workspace.lang] || "English",
      onDraft: draft => { try { updateWorkspace(state => { state.onboardingDraft = draft; }); } catch (_) {} },
      onLater: async () => {
        try {
          updateWorkspace(state => { state.onboardingStatus = "deferred"; });
          if (csrfToken) await saveCloudWorkspace(readWorkspace(), csrfToken);
        } catch (_) {}
      },
      onComplete: async profile => {
        updateWorkspace(state => {
          state.profile = { ...(state.profile || {}), ...profile };
          state.onboardingStatus = "complete";
          delete state.onboardingDraft;
          const chosenLang = ({ English: "en", Hindi: "hi", Telugu: "te", Tamil: "ta" })[profile.voiceLanguage || profile.language] || state.voiceLang || state.lang || "en";
          state.voiceLang = chosenLang;
          state.lang = chosenLang;
        });
        if (csrfToken) await saveCloudWorkspace(readWorkspace(), csrfToken);
      },
      onExit: () => (isNativeApp() ? openWorkspaceDirect() : showVideo())
    });
  }

  async function hydrateAuthenticatedUser(user, csrfToken, isNewSignup = false, tokens = null) {
    activeSession = {
      user,
      csrfToken,
      ...(tokens?.accessToken ? { accessToken: tokens.accessToken } : {}),
      ...(tokens?.refreshToken ? { refreshToken: tokens.refreshToken } : {}),
    };
    window.MrDocAccount.acceptSession(activeSession);
    localStorage.removeItem("mrdoc_guest_mode");
    localStorage.removeItem("mrdoc_has_signed_out");
    localStorage.setItem("mrdoc_account_id", user.id);
    localStorage.setItem("mrdoc_auth_email", user.email || "");
    localStorage.setItem("mrdoc_auth_username", user.username || "");
    localStorage.setItem("mrdoc_auth_completed", "1");
    const dataResp = await apiFetch("/api/account/data", { cache: "no-store" });
    const dataJson = await dataResp.json();
    if (!dataResp.ok || !dataJson.success) {
      throw new Error(dataJson.error || "Could not load your saved workspace.");
    }
    const remote = dataJson.data && typeof dataJson.data === "object" ? dataJson.data : {};
    if (user.username && (!remote.profile || !remote.profile.name)) {
      remote.profile = { ...(remote.profile || {}), name: user.username };
    }
    localStorage.setItem("carely", JSON.stringify(remote));
    localStorage.setItem("mrdoc_cloud_dirty", "0");
    if (dataJson.updatedAt) localStorage.setItem("mrdoc_cloud_updated_at", dataJson.updatedAt);
    else localStorage.removeItem("mrdoc_cloud_updated_at");
    launchOnboardingOrApp(remote, user, csrfToken, isNewSignup && !shouldSkipOnboarding(remote));
  }

  let openingEntry = false;
  function setEntryLoading(active, message = "Opening Mr.Doc…") {
    let overlay = document.getElementById("entry-loading-overlay");
    if (!active) {
      overlay?.remove();
      return;
    }
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "entry-loading-overlay";
      overlay.className = "entry-loading-overlay";
      overlay.setAttribute("role", "status");
      overlay.setAttribute("aria-live", "polite");
      overlay.innerHTML = '<div class="entry-loading-card"><span class="entry-loading-spinner" aria-hidden="true"></span><span class="entry-loading-text"></span></div>';
      document.body.appendChild(overlay);
    }
    const textEl = overlay.querySelector(".entry-loading-text");
    if (textEl) textEl.textContent = message;
  }
  async function openFromLanding(button) {
    if (openingEntry) return;
    if (activeSession) {
      const localWorkspace = localStorage.getItem("mrdoc_has_signed_out") === "1" ? {} : readWorkspace();
      const sameUserCached = localStorage.getItem("mrdoc_account_id") === activeSession.user?.id && shouldSkipOnboarding(localWorkspace);
      const runTransition = update => window.MrDocNavigationMotion ? window.MrDocNavigationMotion.run(button, update) : update();
      if (sameUserCached) {
        setEntryLoading(true, "Opening Mr.Doc…");
        await runTransition(() => showVideo());
        setEntryLoading(false);
        return;
      }
      openingEntry = true;
      const labelEl = button?.querySelector("#intro-start-label") || button;
      const prevText = labelEl ? labelEl.textContent : "";
      if (button) {
        button.setAttribute("aria-busy", "true");
        button.style.pointerEvents = "none";
        if (labelEl) labelEl.textContent = "Opening…";
      }
      setEntryLoading(true, "Opening Mr.Doc…");
      try {
        await hydrateAuthenticatedUser(activeSession.user, activeSession.csrfToken, false);
        return;
      } catch (_) {
      } finally {
        openingEntry = false;
        setEntryLoading(false);
        if (button) {
          button.removeAttribute("aria-busy");
          button.style.pointerEvents = "";
          if (labelEl && prevText) labelEl.textContent = prevText;
        }
      }
    }
    const show = () => showAuth(false);
    setEntryLoading(true, "Getting things ready…");
    try {
      if (window.MrDocNavigationMotion) await window.MrDocNavigationMotion.run(button, show);
      else show();
    } finally {
      setEntryLoading(false);
    }
  }

  document.querySelectorAll('.open-auth-btn, [data-trigger="start-intro"], #start-intro').forEach(button => {
    button.dataset.motionManaged = "true";
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      openFromLanding(button);
    }, true);
  });

  $("intro-tutorial-btn").addEventListener("click", () => {
    startTutorial = true;
    openFromLanding($("intro-tutorial-btn"));
  });
  $("auth-back").addEventListener("click", () => {
    if (window.history?.state?.entryView === "auth") {
      window.history.back();
      return;
    }
    showLanding();
  });
  window.addEventListener("popstate", event => {
    const st = event.state;
    if (st?.entryView === "auth") {
      showAuth(Boolean(st.isSignup), true);
    } else if (st?.entryView === "onboarding") {
      return;
    } else if (!document.body.classList.contains("onboarding-active")) {
      showLanding(true);
    }
  });
  try {
    if (window.history?.replaceState && !window.history.state?.entryView) {
      window.history.replaceState({ entryView: window.location.hash === "#auth" ? "auth" : "landing" }, "", window.location.href);
    }
  } catch (_) {}
  $("auth-signin-tab").addEventListener("click", () => setMode(false));
  $("auth-signup-tab").addEventListener("click", () => setMode(true));
  $("auth-toggle-mode").addEventListener("click", () => setMode(!signup));
  $("auth-forgot").addEventListener("click", showResetRequest);
  $("auth-reset-request-back")?.addEventListener("click", () => setMode(false));
  $("auth-reset-complete-back")?.addEventListener("click", () => setMode(false));
  $("auth-password").addEventListener("input", updateStrength);
  $("auth-password").addEventListener("change", updateStrength);

  const toggle = $("auth-password-toggle"), password = $("auth-password");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const visible = password.type === "password";
      password.type = visible ? "text" : "password";
      toggle.setAttribute("aria-pressed", String(visible));
      toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
    });
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const email = $("auth-email").value.trim();
    const pwd = $("auth-password").value;
    const username = $("auth-name").value.trim();
    const remember = $("auth-remember")?.checked !== false;
    if (signup) {
      if (username.length < 3) {
        setStatus("Full name must be at least 3 characters.");
        $("auth-name").focus();
        return;
      }
      if (!remember) {
        setStatus("Please agree to Terms & Privacy to register.");
        $("auth-remember").focus();
        return;
      }
    }
    if (!email) {
      setStatus("Enter your email address.");
      $("auth-email").focus();
      return;
    }
    if (pwd.length < 10) {
      setStatus("Password must be at least 10 characters.");
      $("auth-password").focus();
      return;
    }
    const submitBtn = $("auth-submit");
    const submitText = $("auth-submit-text");
    submitBtn.disabled = true;
    submitText.textContent = signup ? "Creating account..." : "Signing in...";
    setStatus("Connecting securely via Supabase Auth...", true);
    try {
      const initialData = signup ? { profile: { name: username } } : {};
      const resp = await apiFetch(signup ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          signup
            ? { username, email, password: pwd, remember: true, initialData, ...(isRemoteApi() ? { clientMode: "bearer" } : {}) }
            : { email, password: pwd, remember, ...(isRemoteApi() ? { clientMode: "bearer" } : {}) }
        ),
      });
      const result = await resp.json();
      if (!resp.ok || !result.success) {
        throw new Error(result.error || "Authentication failed. Please check your details.");
      }
      $("auth-password").value = "";
      if (result.requiresConfirmation || !result.authenticated) {
        setMode(false);
        $("auth-email").value = email;
        setStatus(result.message || "Account created! Please check your email to confirm your account, then sign in.", true);
        return;
      }
      await hydrateAuthenticatedUser(result.user, result.csrfToken, signup, {
        accessToken: result.accessToken || "",
        refreshToken: result.refreshToken || "",
      });
    } catch (error) {
      setStatus(error.message || "Could not sign in. Please try again.");
    } finally {
      submitBtn.disabled = false;
      submitText.textContent = signup ? "Register & Start Customization" : "Sign In to Workspace";
    }
  });

  function startOAuthSignIn(provider, label) {
    setStatus(`Redirecting to ${label} sign-in...`, true);
    if (isNativeApp()) {
      const oauthUrl = apiUrl(
        `/api/auth/oauth?provider=${encodeURIComponent(provider)}&app_redirect=${encodeURIComponent("com.myapp.app://auth/callback")}`
      );
      const browserPlugin = window.Capacitor?.Plugins?.Browser;
      if (browserPlugin?.open) {
        browserPlugin.open({ url: oauthUrl }).catch(() => {
          window.open(oauthUrl, "_system");
        });
        return;
      }
      window.open(oauthUrl, "_system");
      return;
    }
    window.location.href = apiUrl(`/api/auth/oauth?provider=${encodeURIComponent(provider)}`);
  }

  $("auth-google-btn")?.addEventListener("click", () => startOAuthSignIn("google", "Google"));
  $("auth-github-btn")?.addEventListener("click", () => startOAuthSignIn("github", "GitHub"));
  $("auth-x-btn")?.addEventListener("click", () => startOAuthSignIn("twitter", "X"));

  resetReqForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const email = $("auth-reset-email").value.trim();
    if (!email) { setStatus("Enter your account email address."); return; }
    const btn = $("auth-reset-request-submit");
    btn.disabled = true;
    btn.textContent = "Sending...";
    setStatus("Sending password reset email...", true);
    try {
      const resp = await apiFetch("/api/auth/request-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await resp.json();
      if (!resp.ok || !result.success) throw new Error(result.error || "Could not send reset email.");
      setStatus(result.message, true);
    } catch (error) {
      setStatus(error.message || "Could not send reset email.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Send reset link";
    }
  });

  resetCompForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const pwd = $("auth-reset-password").value;
    const confirm = $("auth-reset-confirm").value;
    if (pwd.length < 10) { setStatus("Use a password with at least 10 characters."); return; }
    if (pwd !== confirm) { setStatus("Passwords do not match."); return; }
    const btn = $("auth-reset-complete-submit");
    btn.disabled = true;
    btn.textContent = "Updating...";
    setStatus("Updating your password...", true);
    try {
      const token = sessionStorage.getItem("mrdoc_recovery_token") || "";
      const resp = await apiFetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: pwd }),
      });
      const result = await resp.json();
      if (!resp.ok || !result.success) throw new Error(result.error || "Could not update password.");
      sessionStorage.removeItem("mrdoc_recovery_token");
      setMode(false);
      setStatus(result.message || "Password updated. Sign in with your new password.", true);
    } catch (error) {
      setStatus(error.message || "Could not update password.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Update password";
    }
  });

  $("auth-guest-btn").addEventListener("click", () => {
    const guestWorkspace = readGuestWorkspace();
    localStorage.setItem("mrdoc_guest_mode", "1");
    localStorage.removeItem("mrdoc_account_id");
    localStorage.removeItem("mrdoc_auth_completed");
    localStorage.removeItem("mrdoc_cloud_dirty");
    localStorage.removeItem("mrdoc_cloud_updated_at");
    localStorage.setItem("carely", JSON.stringify(guestWorkspace));
    window.location.assign("/Mr.Doc%20%E2%80%93%20Health%20Copilot%20(3).html");
  });

  const hasCachedSignedInSession = () => Boolean(
    localStorage.getItem("mrdoc_has_signed_out") !== "1" &&
    localStorage.getItem("mrdoc_auth_completed") === "1" &&
    localStorage.getItem("mrdoc_account_id") &&
    (localStorage.getItem("mrdoc_bearer_token") || localStorage.getItem("mrdoc_refresh_token"))
  );
  const hasCachedGuestSession = () => Boolean(
    localStorage.getItem("mrdoc_has_signed_out") !== "1" &&
    localStorage.getItem("mrdoc_guest_mode") === "1"
  );

  if (isNativeApp()) {
    document.documentElement.classList.add("mrdoc-native-app");
    if (landing) landing.hidden = true;
    $("auth-back")?.setAttribute("hidden", "");
    const bootParams = new URLSearchParams(window.location.search);
    const forceShowAuth = bootParams.get("auth") === "1" || Boolean(bootParams.get("auth_error")) || bootParams.get("recovery") === "1";
    if (!forceShowAuth && (hasCachedSignedInSession() || hasCachedGuestSession())) {
      if (auth) auth.hidden = true;
      setEntryLoading(true, "Opening Mr.Doc…");
    } else {
      showAuth(false, true);
    }
  }

  (async function initEntryAuth() {
    const params = new URLSearchParams(window.location.search);
    const authError = params.get("auth_error");
    const oauthDone = params.get("oauth") === "success";
    const recovery = params.get("recovery") === "1";
    const openAuth = params.get("auth") === "1";
    if (authError || oauthDone || recovery || openAuth) {
      params.delete("auth_error");
      params.delete("oauth");
      params.delete("recovery");
      params.delete("auth");
      const clean = window.location.pathname + (params.toString() ? "?" + params.toString() : "") + window.location.hash;
      window.history.replaceState(null, "", clean);
    }
    try {
      if (recovery) {
        setEntryLoading(false);
        showResetComplete();
        return;
      }
      if (authError) {
        setEntryLoading(false);
        showAuth(false);
        setStatus(authError);
        return;
      }
      if (openAuth) {
        setEntryLoading(false);
        showAuth(false);
      }
      if (isNativeApp() && !openAuth && !oauthDone && hasCachedGuestSession()) {
        await waitForIntroDone();
        setEntryLoading(false);
        openWorkspaceDirect();
        return;
      }
      const cachedSignedIn = isNativeApp() && !openAuth && !oauthDone && hasCachedSignedInSession();
      const sessionController = typeof AbortController !== "undefined" ? new AbortController() : null;
      const sessionTimer = cachedSignedIn && sessionController
        ? setTimeout(() => sessionController.abort(), 4500)
        : null;
      let resp = null;
      let sess = null;
      try {
        resp = await apiFetch("/api/auth/session", {
          cache: "no-store",
          ...(sessionController ? { signal: sessionController.signal } : {}),
        });
        sess = await resp.json().catch(() => null);
      } catch (_) {
        resp = null;
      } finally {
        if (sessionTimer) clearTimeout(sessionTimer);
      }

      if (resp?.ok && sess?.authenticated && sess?.user) {
        activeSession = {
          user: sess.user,
          csrfToken: sess.csrfToken,
          ...(sess.accessToken ? { accessToken: sess.accessToken } : {}),
        };
        window.MrDocAccount.acceptSession(activeSession);
        if (oauthDone) {
          await hydrateAuthenticatedUser(sess.user, sess.csrfToken, false, {
            accessToken: sess.accessToken || "",
          });
          return;
        }
        if (isNativeApp() && !openAuth && localStorage.getItem("mrdoc_has_signed_out") !== "1") {
          setStatus("Signing you in...", true);
          await waitForIntroDone();
          await hydrateAuthenticatedUser(sess.user, sess.csrfToken, false, {
            accessToken: sess.accessToken || "",
          });
          return;
        }
      } else if (cachedSignedIn) {
        const explicitlyInvalid = Boolean(resp && (resp.status === 401 || (resp.ok && sess && sess.authenticated === false)));
        if (!explicitlyInvalid) {
          // Render may still be waking from sleep or offline; resume cached workspace and let app.js sync in background.
          await waitForIntroDone();
          setEntryLoading(false);
          const localWorkspace = readWorkspace();
          if (shouldSkipOnboarding(localWorkspace)) {
            openWorkspaceDirect();
          } else {
            openWorkspaceDirect();
          }
          return;
        }
        window.MrDocAccount?.acceptSession?.(null);
        localStorage.removeItem("mrdoc_auth_completed");
        setEntryLoading(false);
        showAuth(false, true);
      }
    } catch (_) {
      if (isNativeApp() && !openAuth && hasCachedSignedInSession()) {
        await waitForIntroDone();
        setEntryLoading(false);
        openWorkspaceDirect();
        return;
      }
      if (isNativeApp()) {
        setEntryLoading(false);
        showAuth(false, true);
      }
    } finally {
      setEntryLoading(false);
      document.documentElement.classList.remove("oauth-resuming");
    }
  })();

  if (isNativeApp() && window.Capacitor?.Plugins?.App?.addListener) {
    window.Capacitor.Plugins.App.addListener("appUrlOpen", async ({ url }) => {
      if (!url || !url.startsWith("com.myapp.app://auth/callback")) return;
      try { await window.Capacitor?.Plugins?.Browser?.close?.(); } catch (_) {}
      try {
        const parsed = new URL(url);
        const query = parsed.searchParams;
        const hash = new URLSearchParams((parsed.hash || "").replace(/^#/, ""));
        const authError = query.get("auth_error") || hash.get("auth_error") || "";
        if (authError) {
          showAuth(false);
          setStatus(authError);
          return;
        }
        const accessToken = hash.get("access_token") || query.get("access_token") || "";
        const refreshToken = hash.get("refresh_token") || query.get("refresh_token") || "";
        if (!accessToken) return;
        showAuth(false);
        setStatus("Completing Google sign-in...", true);
        const sessResp = await fetch(apiUrl("/api/auth/session"), {
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "X-MrDoc-Client": "capacitor",
          },
        });
        const sess = await sessResp.json();
        if (!sessResp.ok || !sess.authenticated || !sess.user) {
          throw new Error("Could not verify your sign-in session. Please try again.");
        }
        await hydrateAuthenticatedUser(sess.user, sess.csrfToken, false, {
          accessToken,
          refreshToken,
        });
      } catch (error) {
        showAuth(false);
        setStatus(error?.message || "Google sign-in failed. Please try again.");
      }
    });
  }
  window.addEventListener("mrdoc:account-session", event => {
    if (event.detail?.user?.id === activeSession?.user?.id) activeSession = event.detail;
  });
})();
