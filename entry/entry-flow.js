(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const landing = $("copilot-intro"), auth = $("auth-screen");
  const form = $("auth-form");
  const resetReqForm = $("auth-reset-request-form");
  const resetCompForm = $("auth-reset-complete-form");
  const statusEl = $("auth-status");
  let signup = false, startTutorial = false, instantAccess = false, activeSession = null;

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
    $("auth-password").minLength = 6;
    const rememberText = $("auth-remember-text") || document.querySelector(".auth-remember-label span");
    if (rememberText) rememberText.textContent = signup ? "I agree to Terms & Privacy" : "Remember me";
    setStatus("");
    if (signup) updateStrength();
  }

  function showLanding(fromPopstate = false) {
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
  function updateGuestWorkspace(update) {
    const workspace = readGuestWorkspace();
    update(workspace);
    const serialized = JSON.stringify(workspace);
    localStorage.setItem(GUEST_WORKSPACE_KEY, serialized);
    localStorage.setItem("carely", serialized);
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
      if (instantAccess) params.set("instant", "1");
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

  function launchOnboardingOrApp(workspace, user, csrfToken, forceOnboarding = false) {
    auth.hidden = true;
    document.body.classList.remove("auth-active");
    if (!forceOnboarding && shouldSkipOnboarding(workspace)) {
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
      onExit: showVideo
    });
  }

  async function hydrateAuthenticatedUser(user, csrfToken, isNewSignup = false) {
    activeSession = { user, csrfToken };
    window.MrDocAccount.acceptSession(activeSession);
    localStorage.removeItem("mrdoc_guest_mode");
    localStorage.removeItem("mrdoc_has_signed_out");
    localStorage.setItem("mrdoc_account_id", user.id);
    localStorage.setItem("mrdoc_auth_email", user.email || "");
    localStorage.setItem("mrdoc_auth_username", user.username || "");
    localStorage.setItem("mrdoc_auth_completed", "1");
    const dataResp = await fetch("/api/account/data", { credentials: "same-origin", cache: "no-store" });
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
  async function openFromLanding(button) {
    if (openingEntry) return;
    if (activeSession) {
      const localWorkspace = localStorage.getItem("mrdoc_has_signed_out") === "1" ? {} : readWorkspace();
      const sameUserCached = localStorage.getItem("mrdoc_account_id") === activeSession.user?.id && shouldSkipOnboarding(localWorkspace);
      const runTransition = update => window.MrDocNavigationMotion ? window.MrDocNavigationMotion.run(button, update) : update();
      if (sameUserCached) {
        await runTransition(() => showVideo());
        return;
      }
      openingEntry = true;
      const labelEl = button?.querySelector("#intro-start-label") || button;
      const prevText = labelEl ? labelEl.textContent : "";
      if (button) {
        button.setAttribute("aria-busy", "true");
        button.style.pointerEvents = "none";
        if (labelEl) labelEl.textContent = "Opening...";
      }
      try {
        await hydrateAuthenticatedUser(activeSession.user, activeSession.csrfToken, false);
        return;
      } catch (_) {
      } finally {
        openingEntry = false;
        if (button) {
          button.removeAttribute("aria-busy");
          button.style.pointerEvents = "";
          if (labelEl && prevText) labelEl.textContent = prevText;
        }
      }
    }
    const show = () => showAuth(false);
    if (window.MrDocNavigationMotion) await window.MrDocNavigationMotion.run(button, show);
    else show();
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
    if (pwd.length < 6) {
      setStatus("Password must be at least 6 characters.");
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
      const resp = await fetch(signup ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          signup
            ? { username, email, password: pwd, remember: true, initialData }
            : { email, password: pwd, remember }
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
      await hydrateAuthenticatedUser(result.user, result.csrfToken, signup);
    } catch (error) {
      setStatus(error.message || "Could not sign in. Please try again.");
    } finally {
      submitBtn.disabled = false;
      submitText.textContent = signup ? "Register & Start Customization" : "Sign In to Workspace";
    }
  });

  $("auth-google-btn")?.addEventListener("click", () => {
    setStatus("Redirecting to Google sign-in...", true);
    window.location.href = "/api/auth/oauth?provider=google";
  });
  $("auth-github-btn")?.addEventListener("click", () => {
    setStatus("Redirecting to GitHub sign-in...", true);
    window.location.href = "/api/auth/oauth?provider=github";
  });
  $("auth-x-btn")?.addEventListener("click", () => {
    setStatus("Redirecting to X sign-in...", true);
    window.location.href = "/api/auth/oauth?provider=twitter";
  });

  resetReqForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const email = $("auth-reset-email").value.trim();
    if (!email) { setStatus("Enter your account email address."); return; }
    const btn = $("auth-reset-request-submit");
    btn.disabled = true;
    btn.textContent = "Sending...";
    setStatus("Sending password reset email...", true);
    try {
      const resp = await fetch("/api/auth/request-reset", {
        method: "POST",
        credentials: "same-origin",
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
    if (pwd.length < 6) { setStatus("Use a password with at least 6 characters."); return; }
    if (pwd !== confirm) { setStatus("Passwords do not match."); return; }
    const btn = $("auth-reset-complete-submit");
    btn.disabled = true;
    btn.textContent = "Updating...";
    setStatus("Updating your password...", true);
    try {
      const token = sessionStorage.getItem("mrdoc_recovery_token") || "";
      const resp = await fetch("/api/auth/reset-password", {
        method: "POST",
        credentials: "same-origin",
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
    instantAccess = true;
    const guestWorkspace = readGuestWorkspace();
    localStorage.setItem("mrdoc_guest_mode", "1");
    localStorage.removeItem("mrdoc_account_id");
    localStorage.removeItem("mrdoc_auth_completed");
    localStorage.removeItem("mrdoc_cloud_dirty");
    localStorage.removeItem("mrdoc_cloud_updated_at");
    localStorage.setItem("carely", JSON.stringify(guestWorkspace));
    auth.hidden = true; document.body.classList.remove("auth-active");
    if (shouldSkipOnboarding(guestWorkspace)) {
      showVideo();
      return;
    }
    window.MrDocOnboarding.open({
      profile: guestWorkspace.profile || {}, draft: guestWorkspace.onboardingDraft,
      language: ({ en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil" })[guestWorkspace.voiceLang || guestWorkspace.lang] || "English",
      onDraft: draft => { try { updateGuestWorkspace(state => { state.onboardingDraft = draft; }); } catch (_) {} },
      onLater: () => { try { updateGuestWorkspace(state => { state.onboardingStatus = "deferred"; }); } catch (_) {} },
      onComplete: async profile => updateGuestWorkspace(state => {
        state.profile = { ...(state.profile || {}), ...profile };
        state.onboardingStatus = "complete"; delete state.onboardingDraft;
        const chosenLang = ({ English: "en", Hindi: "hi", Telugu: "te", Tamil: "ta" })[profile.voiceLanguage || profile.language] || state.voiceLang || state.lang || "en";
        state.voiceLang = chosenLang;
        state.lang = chosenLang;
      }),
      onExit: showVideo
    });
  });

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
        showResetComplete();
        return;
      }
      if (authError) {
        showAuth(false);
        setStatus(authError);
        return;
      }
      if (openAuth) {
        showAuth(false);
      }
      const resp = await fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" });
      const sess = await resp.json();
      if (resp.ok && sess.authenticated && sess.user) {
        activeSession = { user: sess.user, csrfToken: sess.csrfToken };
        window.MrDocAccount.acceptSession(activeSession);
        if (oauthDone) {
          await hydrateAuthenticatedUser(sess.user, sess.csrfToken, false);
        }
      }
    } catch (_) {
    } finally {
      document.documentElement.classList.remove("oauth-resuming");
    }
  })();
  window.addEventListener("mrdoc:account-session", event => {
    if (event.detail?.user?.id === activeSession?.user?.id) activeSession = event.detail;
  });
})();
