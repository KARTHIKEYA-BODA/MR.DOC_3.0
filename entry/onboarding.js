/* Guided profile setup — clean 4-step Flow-inspired wizard in Mr.Doc theme. */
(function () {
  "use strict";
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const steps = [
    ["BASICS", "Let's start with you.", "Just the essentials so Mr.Doc knows who it's helping."],
    ["HOW WE HELP", "How can Mr.Doc help you?", "Select everything you'd like to use. You can change this anytime."],
    ["HEALTH CONTEXT", "Any health context to keep in mind?", "Quick-pick options so Mr.Doc flags what matters. All optional."],
    ["VOICE LANGUAGE", "Which language should Mr.Doc speak?", "Screens stay cleanly in English. Mr.Doc will speak and reply in your chosen language."],
  ];
  const labels = {
    name: "Full name",
    age: "Age",
    gender: "Gender",
    goals: "How Mr.Doc helps",
    conditions: "Known conditions",
    allergies: "Medicine allergies",
    language: "Spoken voice language",
  };
  const helpCards = [
    ["Understand prescriptions & lab reports", "Plain-language walkthrough of every medicine, dose, and test value."],
    ["Medicine timings & reminders", "Organize daily schedules (1-0-1, before/after food) cleanly."],
    ["Prepare doctor visit questions", "Save clinic visits, email requests, and smart questions to ask."],
    ["Family health records", "Keep parents' and children's records organized separately."],
  ];
  const voiceLanguages = [
    ["English", "English", "Speak & reply in English"],
    ["Telugu", "తెలుగు · Telugu", "Speak in Telugu, keep screens in English"],
    ["Hindi", "हिन्दी · Hindi", "Speak in Hindi, keep screens in English"],
    ["Tamil", "தமிழ் · Tamil", "Speak in Tamil, keep screens in English"],
  ];
  const solo = ["None known", "Not sure", "Prefer not to say"];

  window.MrDocOnboarding = {
    open(options) {
      document.getElementById("health-onboarding")?.remove();
      const p = { ...options.profile, ...options.draft?.profile };
      p.gender = ({ female: "Female", male: "Male", other: "Prefer not to say", unknown: "Prefer not to say" })[p.gender] || p.gender || "";
      if (!p.name) p.name = options.username || "";
      if (!p.language) p.language = options.language || "English";
      let index = Math.max(0, Math.min(steps.length - 1, Number(options.draft?.step) || 0));
      let furthest = Math.max(index, Math.min(steps.length - 1, Number(options.draft?.furthest) || 0));
      let importCandidate = null;

      const root = document.createElement("section");
      root.id = "health-onboarding";
      root.className = "health-onboarding";
      root.setAttribute("aria-label", "Set up your health profile");
      root.innerHTML = `
        <div class="ob-frame">
          <header class="ob-topbar">
            <a class="ob-brand" href="#" aria-label="Mr.Doc"><img src="assets/mrdoc-health-logo.svg" alt="">Mr.Doc</a>
            <div class="ob-header-center">
              <nav class="ob-breadcrumbs" aria-label="Setup progress"></nav>
              <div class="ob-top-progress" aria-hidden="true"><span id="ob-top-bar"></span></div>
            </div>
            <div class="ob-topbar-actions">
              <span class="ob-voice-pill" id="ob-top-lang-pill">English</span>
              <button type="button" class="ob-text-button" id="ob-later">Do this later</button>
            </div>
          </header>

          <div class="ob-stage">
            <div class="ob-left">
              <div class="ob-scroll">
                <form id="ob-form" novalidate>
                  <div class="ob-content"></div>
                  <p class="ob-error" role="alert" id="ob-error"></p>
                </form>
              </div>
              <footer class="ob-footer">
                <button class="ob-back-btn" type="button" id="ob-back">← Back</button>
                <span class="ob-step-meta" id="ob-count"></span>
                <button class="ob-primary" type="submit" form="ob-form" id="ob-next">Continue</button>
              </footer>
            </div>

            <aside class="ob-right" aria-label="Profile preview">
              <div class="ob-right-card">
                <div class="ob-preview-box">
                  <div class="ob-preview-kicker">LIVE PROFILE PREVIEW</div>
                  <div class="ob-preview-person">
                    <div class="ob-avatar" id="ob-avatar" aria-hidden="true">Y</div>
                    <div>
                      <strong id="ob-preview-name">Your health profile</strong>
                      <span id="ob-preview-basics">Ready when you are</span>
                    </div>
                  </div>
                  <div id="ob-preview-tags" class="ob-preview-tags"></div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      `;
      document.body.append(root);
      document.body.classList.add("onboarding-active");
      const $ = selector => root.querySelector(selector);
      const draft = () => options.onDraft({ profile: { ...p }, step: index, furthest });

      function preview() {
        $("#ob-avatar").textContent = ((p.name || "You").trim().split(/\s+/).slice(0, 2).map(v => v[0]).join("") || "Y").toUpperCase();
        $("#ob-preview-name").textContent = p.name || "Your health profile";
        $("#ob-preview-basics").textContent = [p.age ? `Age ${p.age}` : "", p.gender || ""].filter(Boolean).join(" · ") || "Only essential details · skip anytime";
        const tags = [p.language ? `Voice: ${p.language}` : "", ...(p.goals || "").split("; ").filter(Boolean).slice(0, 2)].filter(Boolean);
        $("#ob-preview-tags").innerHTML = tags.map(v => `<span>${escape(v)}</span>`).join("");
        $("#ob-top-lang-pill").textContent = `Voice: ${p.language || "English"}`;
        $("#ob-top-bar").style.width = `${((index + 1) / steps.length) * 100}%`;
      }

      function render(focus = true) {
        $(".ob-breadcrumbs").innerHTML = steps.map(([title], i) => `
          <button type="button" class="ob-crumb ${i === index ? "is-active" : ""} ${i < index ? "is-done" : ""}" data-step="${i}" ${i > furthest ? "disabled" : ""}>
            <span>${escape(title)}</span>
          </button>
          ${i < steps.length - 1 ? '<i class="ob-crumb-sep" aria-hidden="true">›</i>' : ""}
        `).join("");

        const intro = `<div class="ob-heading"><h1 tabindex="-1">${steps[index][1]}</h1><p>${steps[index][2]}</p></div>`;
        let body = "";

        if (index === 0) {
          const selGender = p.gender || "";
          body = `
            <div class="ob-field-grid">
              <label class="ob-field">Full name
                <input name="name" type="text" value="${escape(p.name)}" maxlength="100" autocomplete="name" placeholder="What should Mr.Doc call you?">
              </label>
              <label class="ob-field">Age
                <input name="age" type="number" value="${escape(p.age)}" min="0" max="130" step="1" placeholder="Years (optional)">
              </label>
            </div>
            <fieldset class="ob-group">
              <legend>Gender <span>Optional</span></legend>
              <div class="ob-pills" data-choice="gender" data-multi="false">
                ${["Female", "Male", "Prefer not to say"].map(g => `
                  <button type="button" class="ob-pill ${selGender === g ? "selected" : ""}" aria-pressed="${selGender === g}" data-value="${escape(g)}">${escape(g)}</button>
                `).join("")}
              </div>
            </fieldset>
            <div class="ob-import-bar">
              <span>Have an exported Mr.Doc backup file?</span>
              <button class="ob-link-btn" id="ob-import" type="button">Import file</button>
              <input type="file" id="ob-import-file" accept=".json,application/json" hidden>
            </div>
            <div id="ob-import-preview" class="ob-import-preview" hidden></div>
          `;
        } else if (index === 1) {
          const selectedGoals = (p.goals || "").split("; ").filter(Boolean);
          body = `
            <div class="ob-card-stack" data-choice="goals" data-multi="true">
              ${helpCards.map(([title, desc]) => {
                const on = selectedGoals.includes(title);
                return `
                  <button type="button" class="ob-option-card ${on ? "selected" : ""}" aria-pressed="${on}" data-value="${escape(title)}">
                    <span class="ob-check-box" aria-hidden="true">${on ? "✓" : ""}</span>
                    <div>
                      <strong>${escape(title)}</strong>
                      <small>${escape(desc)}</small>
                    </div>
                  </button>
                `;
              }).join("")}
            </div>
          `;
        } else if (index === 2) {
          const selCond = (p.conditions || "").split("; ").filter(Boolean);
          const selAllergies = (p.allergies || "").split("; ").filter(Boolean);
          body = `
            <fieldset class="ob-group">
              <legend>Health conditions <span>Select all that apply</span></legend>
              <div class="ob-pills" data-choice="conditions" data-multi="true">
                ${["High Blood Pressure", "Diabetes / Sugar", "Heart Care", "Kidney Care", "Joint / Pain", "Thyroid / Asthma", "None known"].map(c => `
                  <button type="button" class="ob-pill ${selCond.includes(c) ? "selected" : ""}" aria-pressed="${selCond.includes(c)}" data-value="${escape(c)}">${escape(c)}</button>
                `).join("")}
              </div>
            </fieldset>
            <fieldset class="ob-group">
              <legend>Medicine allergies <span>Optional</span></legend>
              <div class="ob-pills" data-choice="allergies" data-multi="true">
                ${["Penicillin / Sulfa", "Painkillers (NSAIDs)", "Other medicines", "None known"].map(a => `
                  <button type="button" class="ob-pill ${selAllergies.includes(a) ? "selected" : ""}" aria-pressed="${selAllergies.includes(a)}" data-value="${escape(a)}">${escape(a)}</button>
                `).join("")}
              </div>
            </fieldset>
          `;
        } else if (index === 3) {
          const selLang = p.language || "English";
          body = `
            <div class="ob-lang-grid" data-choice="language" data-multi="false">
              ${voiceLanguages.map(([val, label, sub]) => {
                const on = selLang === val;
                return `
                  <button type="button" class="ob-lang-card ${on ? "selected" : ""}" aria-pressed="${on}" data-value="${escape(val)}">
                    <strong>${escape(label)}</strong>
                    <small>${escape(sub)}</small>
                  </button>
                `;
              }).join("")}
            </div>
            <label class="ob-consent">
              <input type="checkbox" id="ob-consent" checked>
              <span>Keep my workspace ready on this device. Uploaded documents and questions go only to configured AI providers when I ask for help.</span>
            </label>
          `;
        }

        $(".ob-content").innerHTML = intro + body;
        $("#ob-error").textContent = "";
        $("#ob-back").hidden = index === 0;
        $("#ob-count").textContent = `Step ${index + 1} of ${steps.length}`;
        $("#ob-next").textContent = index === steps.length - 1 ? "Continue to Mr.Doc" : "Continue";
        $(".ob-scroll").scrollTo({ top: 0, behavior: "smooth" });
        if (focus) $("h1")?.focus({ preventScroll: true });
        preview();
      }

      function collect() {
        root.querySelectorAll("[name]").forEach(input => { p[input.name] = input.value.trim(); });
        root.querySelectorAll("[data-choice]").forEach(group => {
          const values = [...group.querySelectorAll('[aria-pressed="true"]')].map(b => b.dataset.value);
          p[group.dataset.choice] = values.join("; ");
        });
        draft();
        preview();
      }

      function validate() {
        const invalid = [...root.querySelectorAll("input[name]")].find(input => !input.checkValidity());
        if (invalid) {
          $("#ob-error").textContent = `Please check ${labels[invalid.name]?.toLowerCase() || invalid.name}.`;
          invalid.reportValidity();
          invalid.focus();
          return false;
        }
        return true;
      }

      let moving = false;
      const motion = (trigger, update) => window.MrDocNavigationMotion ? window.MrDocNavigationMotion.run(trigger, update) : Promise.resolve(update());
      function pushStepHistory(step) {
        try {
          if (window.history?.pushState) {
            window.history.pushState({ entryView: "onboarding", onboardingStep: step }, "", `#onboarding-${step + 1}`);
          }
        } catch (_) {}
      }
      async function navigate(step, trigger, fromPopstate = false) {
        if (moving || (!fromPopstate && !validate())) return;
        collect();
        moving = true;
        try {
          await motion(trigger, () => {
            index = step;
            furthest = Math.max(furthest, index);
            if (!fromPopstate) pushStepHistory(index);
            draft();
            render();
          });
        } finally { moving = false; }
      }
      function onPopState(event) {
        const st = event.state;
        if (!root.isConnected) return;
        if (st?.entryView === "onboarding" && Number.isInteger(st.onboardingStep)) {
          const targetStep = Math.max(0, Math.min(steps.length - 1, st.onboardingStep));
          if (targetStep !== index) void navigate(targetStep, null, true);
          return;
        }
        close();
      }
      window.addEventListener("popstate", onPopState);
      function close() {
        window.removeEventListener("popstate", onPopState);
        root.remove();
        document.body.classList.remove("onboarding-active");
      }

      root.addEventListener("input", collect);
      root.addEventListener("click", event => {
        const choice = event.target.closest("[data-value]");
        if (choice) {
          const group = choice.closest("[data-choice]");
          const active = choice.getAttribute("aria-pressed") === "true";
          const multi = group.dataset.multi === "true";
          group.querySelectorAll("button").forEach(button => {
            if (!multi || solo.includes(choice.dataset.value) || solo.includes(button.dataset.value)) {
              button.setAttribute("aria-pressed", "false");
              button.classList.remove("selected");
              const box = button.querySelector(".ob-check-box");
              if (box) box.textContent = "";
            }
          });
          const nextState = multi ? !active : true;
          choice.setAttribute("aria-pressed", String(nextState));
          choice.classList.toggle("selected", nextState);
          const box = choice.querySelector(".ob-check-box");
          if (box) box.textContent = nextState ? "✓" : "";
          collect();
          return;
        }
        const stepBtn = event.target.closest("[data-step]");
        if (stepBtn && !stepBtn.disabled) navigate(Number(stepBtn.dataset.step), stepBtn);
      });

      $("#ob-back").onclick = event => navigate(Math.max(0, index - 1), event.currentTarget);
      $("#ob-later").onclick = async event => {
        if (moving) return;
        const trigger = event.currentTarget;
        collect();
        moving = true;
        try { await options.onLater(); await motion(trigger, () => { close(); options.onExit(); }); }
        catch (error) { $("#ob-error").textContent = error.message || "Could not continue. Please try again."; }
        finally { moving = false; }
      };
      $(".ob-brand").onclick = event => event.preventDefault();

      $("#ob-form").onsubmit = async event => {
        event.preventDefault();
        if (moving || !validate()) return;
        collect();
        if (index < steps.length - 1) {
          moving = true;
          try {
            await motion(event.submitter || $("#ob-next"), () => {
              index += 1;
              furthest = Math.max(furthest, index);
              pushStepHistory(index);
              draft();
              render();
            });
          } finally { moving = false; }
          return;
        }
        if ($("#ob-consent") && !$("#ob-consent").checked) {
          $("#ob-error").textContent = "Please confirm or choose Do this later.";
          $("#ob-consent").focus();
          return;
        }
        $("#ob-next").disabled = true;
        moving = true;
        $("#ob-next").textContent = "Opening Mr.Doc…";
        try {
          await options.onComplete({
            ...p,
            voiceLanguage: p.language || "English",
            gender: ({ Female: "female", Male: "male", "Prefer not to say": "unknown" })[p.gender] || "",
          });
          await motion(event.submitter || $("#ob-next"), () => { close(); options.onExit(); });
        } catch (error) {
          $("#ob-error").textContent = error.message || "Could not save. Please try again.";
          $("#ob-next").disabled = false;
          $("#ob-next").textContent = "Continue to Mr.Doc";
        } finally { moving = false; }
      };

      root.addEventListener("click", event => { if (event.target.closest("#ob-import")) $("#ob-import-file")?.click(); });
      root.addEventListener("change", async event => {
        if (event.target.id !== "ob-import-file") return;
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        try {
          if (file.size > 5 * 1024 * 1024) throw new Error("Choose a JSON health file under 5 MB.");
          const result = window.MrDocHealth.parseHealthFile(JSON.parse(await file.text()));
          importCandidate = Object.fromEntries(Object.entries(result.profile || {}).filter(([k, v]) => labels[k] && typeof v === "string" && v));
          if (!Object.keys(importCandidate).length) throw new Error("No supported profile details found.");
          const panel = $("#ob-import-preview");
          panel.hidden = false;
          panel.innerHTML = `<strong>Found details</strong><p>Apply ${Object.keys(importCandidate).length} saved profile field(s)?</p><button type="button" class="ob-link-btn" id="ob-apply-import">Apply details</button>`;
          $("#ob-apply-import").onclick = () => {
            collect();
            Object.assign(p, importCandidate);
            p.gender = ({ female: "Female", male: "Male", other: "Prefer not to say", unknown: "Prefer not to say" })[p.gender] || p.gender;
            draft();
            render(false);
          };
        } catch (error) { $("#ob-error").textContent = error.message || "This file could not be read."; }
      });

      try {
        if (window.history?.pushState) {
          window.history.pushState({ entryView: "onboarding", onboardingStep: index }, "", `#onboarding-${index + 1}`);
        }
      } catch (_) {}
      render();
    },
  };
})();
