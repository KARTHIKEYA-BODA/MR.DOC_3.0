(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const landing = $("copilot-intro"), auth = $("auth-screen");
  let signup = false, startTutorial = false;
  function setMode(next) {
    signup = next;
    $("auth-signin-tab").classList.toggle("active", !signup);
    $("auth-signup-tab").classList.toggle("active", signup);
    $("auth-signin-tab").setAttribute("aria-selected", String(!signup));
    $("auth-signup-tab").setAttribute("aria-selected", String(signup));
    $("auth-title").textContent = signup ? "Register" : "Sign In";
    $("auth-name-row").style.setProperty("display", signup ? "flex" : "none", "important");
    $("auth-submit-text").textContent = signup ? "Register & Start Customization" : "Sign In to Workspace";
    $("auth-switch-prompt").textContent = signup ? "Already have an account? " : "Don't have an account? ";
    $("auth-toggle-mode").textContent = signup ? "Sign In" : "Register";
    $("auth-forgot").style.display = signup ? "none" : "block";
    $("auth-strength-meter").hidden = !signup;
    $("auth-strength-meter").style.display = signup ? "block" : "none";
    $("auth-password").autocomplete = signup ? "new-password" : "current-password";
    const rememberText = $("auth-remember-text") || document.querySelector(".auth-remember-label span");
    if (rememberText) rememberText.textContent = signup ? "I agree to Terms & Privacy" : "Remember me";
    $("auth-status").textContent = "";
  }
  function showAuth() {
    landing.hidden = true; auth.hidden = false;
    document.body.classList.remove("intro-active");
    document.body.classList.add("auth-active");
    setMode(false); window.scrollTo(0, 0);
  }
  document.querySelectorAll('.open-auth-btn, [data-trigger="start-intro"], #start-intro').forEach(button => button.addEventListener("click", event => { event.preventDefault(); event.stopImmediatePropagation(); showAuth(); }, true));
  $("intro-tutorial-btn").addEventListener("click", () => { startTutorial = true; showAuth(); });
  $("auth-back").addEventListener("click", () => { auth.hidden = true; landing.hidden = false; document.body.classList.remove("auth-active"); document.body.classList.add("intro-active"); window.scrollTo(0, 0); });
  $("auth-signin-tab").addEventListener("click", () => setMode(false));
  $("auth-signup-tab").addEventListener("click", () => setMode(true));
  $("auth-toggle-mode").addEventListener("click", () => setMode(!signup));
  $("auth-form").addEventListener("submit", event => { event.preventDefault(); $("auth-status").textContent = "Sign in and registration are not connected yet. Continue as Guest to use Mr.Doc."; });
  $("auth-forgot").addEventListener("click", () => { $("auth-status").textContent = "Password reset is not connected yet."; });
  const toggle = $("auth-password-toggle"), password = $("auth-password");
  if (toggle) toggle.addEventListener("click", () => { const visible = password.type === "password"; password.type = visible ? "text" : "password"; toggle.setAttribute("aria-pressed", String(visible)); toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password"); });
  function readWorkspace() {
    try { const value = JSON.parse(localStorage.getItem("carely") || "{}"); return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
    catch (_) { return {}; }
  }
  function updateWorkspace(update) {
    const workspace = readWorkspace(); update(workspace); localStorage.setItem("carely", JSON.stringify(workspace));
  }
  function showVideo() {
    document.body.classList.remove("auth-active", "intro-active");
    const screen = document.createElement("section");
    screen.className = "entry-video-screen";
    screen.setAttribute("aria-label", "Mr.Doc introduces himself as your AI Healthcare Copilot");
    screen.innerHTML = '<div class="entry-video-frame"><video playsinline disablepictureinpicture disableremoteplayback aria-label="Mr.Doc introduces himself as your AI Healthcare Copilot"><source src="/entry/assets/intro/videos/mrdoc-intro-clean.mp4" type="video/mp4"></video><span class="entry-video-corner" aria-hidden="true"></span><span class="entry-video-name" aria-hidden="true">MR.DOC</span></div><button type="button">Skip intro</button>';
    document.body.append(screen);
    const video = screen.querySelector("video");
    const finish = () => { window.location.href = "/Mr.Doc%20%E2%80%93%20Health%20Copilot%20(3).html" + (startTutorial ? "?tour" : ""); };
    screen.querySelector("button").addEventListener("click", finish);
    document.addEventListener("keydown", event => { if (event.key === "Enter" && !event.repeat && screen.isConnected) { event.preventDefault(); finish(); } });
    video.addEventListener("ended", finish); video.addEventListener("error", finish);
    video.play().catch(() => { video.muted = true; video.play().catch(finish); });
  }
  $("auth-guest-btn").addEventListener("click", () => {
    auth.hidden = true; document.body.classList.remove("auth-active");
    const workspace = readWorkspace();
    window.MrDocOnboarding.open({
      profile: workspace.profile || {}, draft: workspace.onboardingDraft,
      language: ({ en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil" })[workspace.lang] || "English",
      onDraft: draft => { try { updateWorkspace(state => { state.onboardingDraft = draft; }); } catch (_) {} },
      onLater: () => { try { updateWorkspace(state => { state.onboardingStatus = "deferred"; }); } catch (_) {} },
      onComplete: async profile => updateWorkspace(state => {
        state.profile = { ...(state.profile || {}), ...profile };
        state.onboardingStatus = "complete"; delete state.onboardingDraft;
        state.lang = ({ English: "en", Hindi: "hi", Telugu: "te", Tamil: "ta" })[profile.language] || state.lang || "en";
      }),
      onExit: showVideo
    });
  });
})();

