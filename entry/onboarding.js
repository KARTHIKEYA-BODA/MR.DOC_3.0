/* Guided profile setup. All values remain drafts until the user reviews and saves. */
(function () {
  "use strict";
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const steps = [
    ["The basics", "Let's start with you.", "A few details help Mr.Doc put your health in context."],
    ["Your goals", "What brings you here?", "Pick what matters to you. You can choose more than one."],
    ["Health background", "A little health context.", "Choose what you know. Leaving something blank means it is not provided."],
    ["Daily rhythm", "What does your day look like?", "A few quick taps. No perfect answers, just your usual routine."],
    ["Care details", "Make future care easier.", "These details are optional. Add only what you are comfortable sharing."],
    ["Review", "Your health, in one place.", "Take a quick look. You can edit any section before saving."],
  ];
  const labels = { name: "Full name", age: "Age", gender: "Sex recorded on reports", blood: "Blood group", height: "Height (cm)", weight: "Weight (kg)", language: "Preferred language", city: "City / region", goals: "Health goals", conditions: "Known conditions", allergies: "Known allergies", meds: "Current medicines", surgeries: "Past surgery / hospital stays", familyHistory: "Family health history", pregnancy: "Pregnancy / breastfeeding", activity: "Activity", diet: "Food preferences", sleep: "Usual sleep", tobacco: "Tobacco use", alcohol: "Alcohol use", phone: "Your phone", emergencyName: "Emergency contact name", emergencyRelation: "Relationship", emergencyPhone: "Emergency contact phone", careTeam: "Doctor / clinic", notes: "Anything else to know" };
  const groups = [["name", "age", "gender", "blood", "height", "weight", "language", "city"], ["goals"], ["conditions", "allergies", "meds", "surgeries", "familyHistory", "pregnancy"], ["activity", "diet", "sleep", "tobacco", "alcohol"], ["phone", "emergencyName", "emergencyRelation", "emergencyPhone", "careTeam", "notes"]];
  const solo = ["None known", "Not sure", "Prefer not to say"];
  window.MrDocOnboarding = {
    open(options) {
      document.getElementById("health-onboarding")?.remove();
      const p = { ...options.profile, ...options.draft?.profile };
      p.gender = ({ female: "Female", male: "Male", other: "Other", unknown: "Prefer not to say" })[p.gender] || p.gender;
      if (!p.name) p.name = options.username || "";
      if (!p.language) p.language = options.language || "English";
      let index = Math.max(0, Math.min(5, Number(options.draft?.step) || 0));
      let furthest = Math.max(index, Math.min(5, Number(options.draft?.furthest) || 0));
      let importCandidate = null;
      const root = document.createElement("section");
      root.id = "health-onboarding";
      root.className = "health-onboarding";
      root.setAttribute("aria-label", "Set up your health profile");
      root.innerHTML = `<div class="ob-shell"><header class="ob-top"><a class="ob-brand" href="#" aria-label="Mr.Doc health profile setup"><img src="assets/mrdoc-health-logo.svg" alt="">Mr.Doc<span>YOUR HEALTH COMPANION</span></a><button type="button" class="ob-text-button" id="ob-later">Do this later</button></header><div class="ob-layout"><div class="ob-main"><nav class="ob-steps" aria-label="Setup progress"></nav><div class="ob-scroll"><form id="ob-form" novalidate><div class="ob-content"></div><p class="ob-error" role="alert" id="ob-error"></p></form></div><footer class="ob-footer"><div class="ob-footer-top"><button class="ob-text-button" type="button" id="ob-back">Back</button><span id="ob-count"></span><button class="ob-primary" type="submit" form="ob-form" id="ob-next">Continue</button></div><p>Share what you know. You can always update it in My Health.</p></footer></div><aside class="ob-preview" aria-label="Your profile preview"><div class="ob-preview-top"><span class="ob-tag">A LITTLE CONTEXT. BETTER CONVERSATIONS.</span><h2>Care that starts<br>with <em>you.</em></h2><p>You bring your story.<br>Mr.Doc helps you make sense of it.</p></div><div class="ob-orbit" aria-hidden="true"><div class="ob-orbit-ring"></div><img src="assets/welcome-mascot-hero.png" alt=""><span class="ob-float ob-float-one">A clearer picture</span><span class="ob-float ob-float-two">One step at a time</span></div><div class="ob-profile-preview"><div class="ob-preview-person"><span class="ob-avatar" id="ob-avatar">Y</span><div><strong id="ob-preview-name">Your health profile</strong><span id="ob-preview-basics">A little more you, with every step</span></div><span class="ob-live">PREVIEW</span></div><div id="ob-preview-tags" class="ob-preview-tags"></div><div class="ob-preview-meter"><span id="ob-preview-progress"></span></div><p id="ob-preview-note"></p></div><p class="ob-privacy">Drafts save as you go. Skip any detail.<br>Review before adding to your profile.</p></aside></div></div>`;
      document.body.append(root);
      document.body.classList.add("onboarding-active");
      const $ = selector => root.querySelector(selector);
      const draft = () => options.onDraft({ profile: { ...p }, step: index, furthest });
      function field(key, type = "text", hint = "") {
        const rules = { age: 'min="0" max="130" step="1"', height: 'min="20" max="300" step="0.1"', weight: 'min="0.5" max="700" step="0.1"' };
        const autocomplete = { name: "name", city: "address-level2", phone: "tel" };
        return `<label class="ob-field">${escape(labels[key])}<input name="${key}" type="${type}" value="${escape(p[key])}" maxlength="${key === "name" ? 100 : 250}" ${rules[key] || ""} autocomplete="${autocomplete[key] || "off"}" ${type === "tel" ? 'inputmode="tel"' : ""} placeholder="${escape(hint || "Optional")}"></label>`;
      }
      function area(key, hint) { return `<label class="ob-field">${escape(labels[key])}<textarea name="${key}" maxlength="2000" rows="2" placeholder="${escape(hint || "Optional")}">${escape(p[key])}</textarea></label>`; }
      function choices(key, values, multi = false) {
        const selected = multi ? (p[key] || "").split("; ").filter(Boolean) : [p[key]];
        const other = selected.filter(v => v && !values.includes(v)).join("; ");
        return `<fieldset class="ob-choice-group"><legend>${escape(labels[key])}${multi ? '<span>Choose all that apply</span>' : ""}</legend><div class="ob-choices" data-choice="${key}" data-multi="${multi}">${values.map(v => `<button type="button" class="ob-choice ${selected.includes(v) ? "selected" : ""}" aria-pressed="${selected.includes(v)}" data-value="${escape(v)}"><span class="ob-choice-mark" aria-hidden="true"></span>${escape(v)}</button>`).join("")}</div>${multi ? `<label class="ob-field ob-other">Other / more detail<input data-other="${key}" value="${escape(other)}" maxlength="1000" placeholder="Add something else, if needed"></label>` : ""}</fieldset>`;
      }
      function preview() {
        $("#ob-avatar").textContent = (p.name || "You").trim().split(/\s+/).slice(0, 2).map(v => v[0]).join("").toUpperCase();
        $("#ob-preview-name").textContent = p.name || "Your health profile";
        $("#ob-preview-basics").textContent = [p.age ? `Age ${p.age}` : "", p.blood && p.blood !== "Not sure" ? p.blood : "", p.city].filter(Boolean).join(" · ") || "A little more you, with every step";
        $("#ob-preview-tags").innerHTML = [p.language, ...(p.goals || "").split("; ").filter(Boolean).slice(0, 2)].filter(Boolean).map(v => `<span>${escape(v)}</span>`).join("");
        $("#ob-preview-progress").style.width = `${(index + 1) / steps.length * 100}%`;
        $("#ob-preview-note").textContent = index === 5 ? "Ready for your review. Every detail is editable." : `${steps[index][0]} · Build your profile at your pace`;
      }
      function render(focus = true) {
        $(".ob-steps").innerHTML = steps.map(([name], i) => `<button type="button" data-step="${i}" ${i === index ? 'aria-current="step"' : ""} ${i > furthest ? "disabled" : ""} aria-label="${escape(name)}${i < furthest && i !== index ? ", visited" : ""}"><span>${i < furthest && i !== index ? "✓" : i + 1}</span><b>${name}</b></button>`).join("");
        const intro = `<div class="ob-heading"><span class="ob-eyebrow">YOUR HEALTH PROFILE <span> / ${String(index + 1).padStart(2, "0")}</span></span><h1 tabindex="-1">${steps[index][1]}</h1><p>${steps[index][2]}</p></div>`;
        let body = "";
        if (index === 0) body = `<div class="ob-shortcut"><span class="ob-shortcut-icon" aria-hidden="true">＋</span><div><strong>Have a Mr.Doc backup or health file?</strong><p>Bring in supported profile details, then review them.</p></div><button class="ob-secondary" id="ob-import" type="button">Use a file</button><input type="file" id="ob-import-file" accept=".json,application/json" hidden></div><div id="ob-import-preview" class="ob-import-preview" hidden></div><div class="ob-field-grid">${field("name", "text", "What should we call you?")}${field("age", "number", "Age in years")}</div>${choices("gender", ["Female", "Male", "Other", "Prefer not to say"])}<p class="ob-hint">Sex recorded on your medical reports can help explain relevant results.</p><div class="ob-field-grid">${field("height", "number", "e.g. 170")}${field("weight", "number", "e.g. 65")}</div>${choices("blood", ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−", "Not sure"])}${choices("language", ["English", "Hindi", "Telugu", "Tamil"])}<p class="ob-hint">Sets your preferred language for Mr.Doc's interface and replies.</p>${field("city", "text", "City only — no full address needed")}`;
        if (index === 1) body = `${choices("goals", ["Understand my reports", "Manage a health condition", "Organize my medicines", "Build healthier habits", "Prepare for doctor visits", "Keep my health records together"], true)}<div class="ob-info"><strong>A starting point, not a commitment.</strong><p>Your goals help give future conversations context. Add family members separately from My family.</p></div>`;
        if (index === 2) body = `${choices("conditions", ["Diabetes", "High blood pressure", "Thyroid condition", "Asthma", "Heart condition", "None known", "Not sure", "Prefer not to say"], true)}${choices("allergies", ["Penicillin", "Other medicines", "Nuts", "Dairy", "Seafood", "None known", "Not sure", "Prefer not to say"], true)}${area("meds", "Medicine names and instructions, if you know them. Leave blank if unsure.")}<p class="ob-hint">You can upload prescriptions from Medical records after setup. No need to retype them here.</p><details class="ob-details"><summary>More health context <span>Optional</span></summary>${area("surgeries", "Procedure or reason, and approximate year")}${choices("familyHistory", ["Diabetes", "High blood pressure", "Heart condition", "Cancer", "None known", "Not sure", "Prefer not to say"], true)}${choices("pregnancy", ["Pregnant", "Breastfeeding", "Not applicable", "Prefer not to say"])}</details>`;
        if (index === 3) body = `${choices("activity", ["Mostly sitting", "Some daily movement", "Regular exercise", "Very active", "Prefer not to say"])}${choices("diet", ["No specific preference", "Vegetarian", "Vegan", "Pescatarian", "Halal", "Prefer not to say"])}${choices("sleep", ["Under 5 hours", "5–6 hours", "7–9 hours", "Over 9 hours", "Varies", "Prefer not to say"])}${choices("tobacco", ["Never", "Previously", "Currently", "Prefer not to say"])}${choices("alcohol", ["Never", "Occasionally", "Regularly", "Prefer not to say"])}`;
        if (index === 4) body = `<div class="ob-info"><strong>Useful when you need it.</strong><p>Keep care contacts together. Mr.Doc does not call, message, or notify them.</p></div>${field("phone", "tel", "Include country code")}<fieldset class="ob-contact"><legend>Emergency contact <span>Optional</span></legend><p>Only add someone who is comfortable having their details saved.</p><div class="ob-field-grid">${field("emergencyName", "text", "Contact name")}${field("emergencyRelation", "text", "e.g. Parent, partner, friend")}</div>${field("emergencyPhone", "tel", "Include country code")}</fieldset>${field("careTeam", "text", "Doctor or clinic name")}${area("notes", "Accessibility needs, care preferences, or anything else you want to share")}`;
        if (index === 5) body = `<div class="ob-review-banner"><span aria-hidden="true">✓</span><div><strong>Looking good${p.name ? ", " + escape(p.name.split(" ")[0]) : ""}.</strong><p>Only details you chose to share will be added.</p></div></div>${groups.map((keys, i) => `<section class="ob-review-section"><header><h2>${steps[i][0]}</h2><button type="button" class="ob-text-button" data-edit="${i}" aria-label="Edit ${steps[i][0]}">Edit</button></header><dl>${keys.filter(k => p[k]).map(k => `<div><dt>${labels[k]}</dt><dd>${escape(p[k])}</dd></div>`).join("") || '<p class="ob-hint">Not provided. You can add this later.</p>'}</dl></section>`).join("")}<label class="ob-consent"><input type="checkbox" id="ob-consent" required><span>Use these details to personalize my Mr.Doc experience. Relevant profile details may be sent to the configured AI providers when I ask for guidance.</span></label><p class="ob-hint">Saved in this browser and synced to your signed-in account. Browser storage is not encrypted. Manage or clear your data in Settings.</p>`;
        $(".ob-content").innerHTML = intro + body;
        $("#ob-error").textContent = "";
        $("#ob-back").disabled = index === 0;
        $("#ob-count").textContent = `Step ${index + 1} of ${steps.length}`;
        $("#ob-next").textContent = index === 5 ? "Save & open Mr.Doc" : "Continue";
        $(".ob-scroll").scrollTo({ top: 0, behavior: "smooth" });
        if (focus) $("h1").focus({ preventScroll: true });
        preview();
      }
      function collect() {
        root.querySelectorAll("[name]").forEach(input => { p[input.name] = input.value.trim(); });
        root.querySelectorAll("[data-choice]").forEach(group => {
          const values = [...group.querySelectorAll('[aria-pressed="true"]')].map(b => b.dataset.value);
          const custom = root.querySelector(`[data-other="${group.dataset.choice}"]`)?.value.trim();
          if (custom) values.push(custom);
          p[group.dataset.choice] = values.join("; ");
        });
        draft(); preview();
      }
      function validate() {
        const invalid = [...root.querySelectorAll("input[name]")].find(input => !input.checkValidity());
        if (invalid) { $("#ob-error").textContent = `Please check ${labels[invalid.name].toLowerCase()}.`; invalid.reportValidity(); invalid.focus(); return false; }
        return true;
      }
      let moving = false;
      const motion = (trigger, update) => window.MrDocNavigationMotion ? window.MrDocNavigationMotion.run(trigger, update) : Promise.resolve(update());
      async function navigate(step, trigger) {
        if (moving || !validate()) return;
        collect(); moving = true;
        try { await motion(trigger, () => { index = step; draft(); render(); }); }
        finally { moving = false; }
      }
      function close() { root.remove(); document.body.classList.remove("onboarding-active"); }
      root.addEventListener("input", collect);
      root.addEventListener("click", event => {
        const choice = event.target.closest("[data-value]");
        if (choice) {
          const group = choice.closest("[data-choice]");
          const active = choice.getAttribute("aria-pressed") === "true";
          const multi = group.dataset.multi === "true";
          group.querySelectorAll("button").forEach(button => {
            if (!multi || solo.includes(choice.dataset.value) || solo.includes(button.dataset.value)) {
              button.setAttribute("aria-pressed", "false"); button.classList.remove("selected");
            }
          });
          choice.setAttribute("aria-pressed", String(!active)); choice.classList.toggle("selected", !active);
          if (!active && solo.includes(choice.dataset.value)) { const other = root.querySelector(`[data-other="${group.dataset.choice}"]`); if (other) other.value = ""; }
          collect();
        }
        const edit = event.target.closest("[data-edit], [data-step]");
        if (edit) navigate(Number(edit.dataset.edit ?? edit.dataset.step), edit);
      });
      root.addEventListener("input", event => {
        const key = event.target.dataset.other;
        if (key && event.target.value.trim()) {
          root.querySelectorAll(`[data-choice="${key}"] button`).forEach(b => { if (solo.includes(b.dataset.value)) { b.setAttribute("aria-pressed", "false"); b.classList.remove("selected"); } }); collect();
        }
      });
      $("#ob-back").onclick = event => navigate(Math.max(0, index - 1), event.currentTarget);
      $("#ob-later").onclick = async event => {
        if (moving) return;
        const trigger = event.currentTarget;
        collect(); moving = true;
        try { await options.onLater(); await motion(trigger, () => { close(); options.onExit(); }); }
        catch(error) { $("#ob-error").textContent = error.message || "Could not continue. Please try again."; }
        finally { moving = false; }
      };
      $(".ob-brand").onclick = event => event.preventDefault();
      $("#ob-form").onsubmit = async event => {
        event.preventDefault();
        if (moving) return;
        if (!validate()) return;
        collect();
        if (index < 5) {
          moving = true;
          try { await motion(event.submitter || $("#ob-next"), () => { index++; furthest = Math.max(furthest, index); draft(); render(); }); }
          finally { moving = false; }
          return;
        }
        if (!$("#ob-consent").checked) { $("#ob-error").textContent = "Please confirm how your profile will be used, or choose Do this later."; $("#ob-consent").focus(); return; }
        $("#ob-next").disabled = true;
        moving = true;
        $("#ob-next").textContent = "Saving your profile…";
        try { await options.onComplete({ ...p, gender: ({ Female: "female", Male: "male", Other: "other", "Prefer not to say": "unknown" })[p.gender] || "" }); await motion(event.submitter || $("#ob-next"), () => { close(); options.onExit(); }); }
        catch (error) { $("#ob-error").textContent = error.message || "Could not save. Please try again."; $("#ob-next").disabled = false; $("#ob-next").textContent = "Save & open Mr.Doc"; }
        finally { moving = false; }
      };
      root.addEventListener("click", event => { if (event.target.closest("#ob-import")) $("#ob-import-file").click(); });
      root.addEventListener("change", async event => {
        if (event.target.id !== "ob-import-file") return;
        const file = event.target.files?.[0]; event.target.value = "";
        if (!file) return;
        try {
          if (file.size > 5 * 1024 * 1024) throw new Error("Choose a JSON health file under 5 MB.");
          const result = window.MrDocHealth.parseHealthFile(JSON.parse(await file.text()));
          importCandidate = Object.fromEntries(Object.entries(result.profile || {}).filter(([k, v]) => labels[k] && typeof v === "string" && v));
          if (!Object.keys(importCandidate).length) throw new Error("No supported profile details found. You can import medical records from My Health after setup.");
          const panel = $("#ob-import-preview"); panel.hidden = false;
          panel.innerHTML = `<strong>Review profile details from this file</strong><dl>${Object.entries(importCandidate).map(([k, v]) => `<div><dt>${labels[k]}</dt><dd>${escape(v)}</dd></div>`).join("")}</dl><p>This fills your draft profile only. Records are not imported here. Confirm this file belongs to you.</p><button type="button" class="ob-secondary" id="ob-apply-import">Use these details</button><button type="button" class="ob-text-button" id="ob-cancel-import">Cancel</button>`;
          $("#ob-apply-import").onclick = () => { collect(); Object.assign(p, importCandidate); p.gender = ({ female: "Female", male: "Male", other: "Other", unknown: "Prefer not to say" })[p.gender] || p.gender; draft(); render(false); };
          $("#ob-cancel-import").onclick = () => { importCandidate = null; panel.hidden = true; panel.innerHTML = ""; };
        } catch (error) { $("#ob-error").textContent = error.message || "This file could not be read."; }
      });
      render();
    },
  };
})();
