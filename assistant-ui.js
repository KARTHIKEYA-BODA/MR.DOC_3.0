/* Persistent, accessible review surface. Model text never becomes executable UI. */
(function (root) {
  "use strict";
  const labels = { date: "Date", time: "Time", clinician: "Doctor or department", facility: "Hospital or clinic", tests: "Visit reason", notes: "Notes", reminderMinutes: "Appointment reminder", name: "Name", age: "Age", relation: "Relationship", recordId: "Report", medicineIndex: "Confirmed medicine", message: "Care suggestion", kind: "Reminder type", days: "Repeat on", startDate: "Start date", endDate: "End date", abhaNumber: "ABHA number", abhaAddress: "ABHA address", healed: "Progress", gender: "Sex recorded on reports", blood: "Blood group", height: "Height (cm)", weight: "Weight (kg)", city: "City / region", goals: "Health goals", conditions: "Known conditions", allergies: "Allergies", meds: "Routine medicines", surgeries: "Past surgery / hospital stays", familyHistory: "Family health history", pregnancy: "Pregnancy / breastfeeding", activity: "Activity", diet: "Food preferences", sleep: "Usual sleep", tobacco: "Tobacco use", alcohol: "Alcohol use", phone: "Phone", emergencyName: "Emergency contact", emergencyRelation: "Emergency contact relationship", emergencyPhone: "Emergency contact phone", careTeam: "Doctor / clinic" };
  const titles = { appointment: "Appointment details", profile: "Profile changes", family_member: "Family member", reminder: "Reminder", abha: "Card details", progress: "Progress note", delete: "Remove saved item" };
  const strings = {
    en: ["Your requests", "Review", "Save changes", "Discard draft", "Not saved yet", "Optional details", "Choose…", "Saved on this device", "Syncing changes…", "Synced to your account", "Saved on this device · account sync needs attention", "Undo", "Nothing to review"],
    hi: ["आपके अनुरोध", "जाँचें", "बदलाव सहेजें", "ड्राफ्ट हटाएँ", "अभी सहेजा नहीं गया", "वैकल्पिक विवरण", "चुनें…", "इस डिवाइस पर सहेजा गया", "बदलाव सिंक हो रहे हैं…", "खाते में सिंक हो गया", "डिवाइस पर सहेजा गया · खाते का सिंक जाँचें", "वापस लें", "जाँचने के लिए कुछ नहीं"],
    te: ["మీ అభ్యర్థనలు", "సమీక్షించండి", "మార్పులు సేవ్ చేయండి", "డ్రాఫ్ట్ తొలగించండి", "ఇంకా సేవ్ కాలేదు", "ఐచ్ఛిక వివరాలు", "ఎంచుకోండి…", "ఈ పరికరంలో సేవ్ అయింది", "మార్పులు సింక్ అవుతున్నాయి…", "మీ ఖాతాకు సింక్ అయింది", "పరికరంలో సేవ్ అయింది · ఖాతా సింక్‌ను తనిఖీ చేయండి", "రద్దు చేయండి", "సమీక్షించాల్సినవి లేవు"],
    ta: ["உங்கள் கோரிக்கைகள்", "சரிபார்", "மாற்றங்களைச் சேமி", "வரைவை நீக்கு", "இன்னும் சேமிக்கப்படவில்லை", "விருப்ப விவரங்கள்", "தேர்வு செய்…", "இந்தச் சாதனத்தில் சேமிக்கப்பட்டது", "ஒத்திசைக்கப்படுகிறது…", "கணக்கில் ஒத்திசைக்கப்பட்டது", "சாதனத்தில் சேமிக்கப்பட்டது · ஒத்திசைவைச் சரிபார்", "மீட்டமை", "சரிபார்க்க எதுவும் இல்லை"],
  };
  function create(deps) {
    const section = document.createElement("section"); section.className = "assistant-workbench"; section.hidden = true;
    section.setAttribute("aria-label", "Assistant requests and drafts");
    const disclosure = document.createElement("details"), summary = document.createElement("summary");
    const body = document.createElement("div"); body.className = "assistant-workbench-body";
    disclosure.append(summary, body); section.append(disclosure); document.body.append(section);
    let activeDraft = "", model = {}, errorText = "";
    const element = (tag, text, className) => { const node = document.createElement(tag); if (text != null) node.textContent = String(text); if (className) node.className = className; return node; };
    function field(form, draft, key, required, optionalParent) {
      const changes = draft.type === "profile", values = changes ? draft.values.changes || {} : draft.values;
      const wrap = element("label", labels[key] || key, "assistant-draft-field");
      const options = deps.options(draft, key);
      let input;
      if (options) {
        input = document.createElement("select");
        const blank = element("option", (strings[model.language] || strings.en)[6]); blank.value = ""; input.append(blank);
        for (const option of options) { const node = element("option", option.label); node.value = String(option.value); input.append(node); }
      } else if (["notes", "tests", "conditions", "allergies", "meds", "goals"].includes(key)) {
        input = document.createElement("textarea"); input.rows = 2;
      } else {
        input = document.createElement("input"); input.type = ["date", "startDate", "endDate"].includes(key) ? "date" : key === "time" ? "time" : ["age", "height", "weight"].includes(key) ? "number" : "text";
        if (key === "age") { input.min = "0"; input.max = "130"; input.step = "1"; }
      }
      input.name = key; input.required = required; input.maxLength = 2000; input.disabled = Boolean(model.busy);
      input.value = values[key] == null ? "" : String(values[key]);
      input.addEventListener(input.tagName === "SELECT" ? "change" : "input", () => {
        let value = input.value;
        if (["reminderMinutes", "medicineIndex"].includes(key) && value !== "") value = Number(value);
        if (key === "healed" && value !== "") value = value === "true";
        const next = JSON.parse(JSON.stringify(draft.values));
        if (changes) { next.changes ||= {}; next.changes[key] = value; } else next[key] = value;
        deps.change(draft.id, next);
        if (["recordId", "kind"].includes(key)) render(model);
      });
      wrap.append(input); (optionalParent || form).append(wrap);
    }
    function render(next) {
      const focused = section.contains(document.activeElement) ? document.activeElement : null;
      const focusDraft = focused?.closest("[data-draft-id]")?.dataset.draftId;
      const focusName = focused?.name, selectionStart = focused?.selectionStart, selectionEnd = focused?.selectionEnd;
      model = next; const copy = strings[next.language] || strings.en, drafts = next.state?.drafts || [];
      summary.textContent = `${copy[0]}${drafts.length ? ` · ${drafts.length} ${copy[4].toLowerCase()}` : ""}`;
      body.replaceChildren();
      const syncIndex = { local: 7, syncing: 8, synced: 9, error: 10 }[next.sync || "local"];
      const sync = element("p", copy[syncIndex], "assistant-sync-status"); sync.setAttribute("role", "status"); body.append(sync);
      if (errorText) { const error = element("p", errorText, "assistant-inline-error"); error.setAttribute("role", "alert"); body.append(error); }
      for (const choice of next.choices || []) {
        const button = element("button", choice.label); button.type = "button"; button.disabled = next.busy;
        button.onclick = () => deps.send(choice.value); body.append(button);
      }
      for (const control of next.controls || []) {
        const button = element("button", control.label); button.type = "button"; button.disabled = Boolean(next.busy);
        button.onclick = control.run; body.append(button);
      }
      for (const draft of drafts) {
        const card = element("details", null, "assistant-draft"); card.dataset.draftId = draft.id; card.open = activeDraft === draft.id;
        card.append(element("summary", titles[draft.type] || "Review changes"));
        card.append(element("p", copy[4], "assistant-draft-status"));
        const description = deps.describe(draft); if (description) card.append(element("p", description));
        for (const issue of draft.issues || []) card.append(element("p", issue, "assistant-inline-error"));
        const form = document.createElement("form");
        let core = [], optional = [];
        if (draft.type === "appointment") { core = ["date", "time"]; optional = ["clinician", "facility", "tests", "reminderMinutes", "notes"]; }
        if (draft.type === "profile") core = Object.keys(draft.values.changes || {}).filter(key => root.MrDocAppActions.profileFields.includes(key));
        if (draft.type === "family_member") { core = ["relation", "name"]; optional = ["age"]; }
        if (draft.type === "reminder") { core = ["kind", "recordId", draft.values.kind === "care" ? "message" : "medicineIndex", "time"]; optional = ["startDate", "endDate"]; }
        if (draft.type === "abha") { core = ["abhaNumber"]; optional = ["abhaAddress"]; }
        if (draft.type === "progress") core = ["healed"];
        for (const key of core) field(form, draft, key, true);
        if (optional.length) {
          const extra = document.createElement("details"); extra.append(element("summary", copy[5]));
          extra.open = optional.some(key => draft.values[key] != null && draft.values[key] !== "");
          for (const key of optional) field(form, draft, key, false, extra);
          form.append(extra);
        }
        if (draft.type === "reminder") {
          const weekdays = element("fieldset"); weekdays.append(element("legend", labels.days));
          const names = Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(next.language || "en", { weekday: "short" }).format(new Date(2026, 10, 1 + index)));
          names.forEach((name, day) => {
            const label = element("label", name), input = document.createElement("input"); input.type = "checkbox"; input.checked = (draft.values.days || []).includes(day);
            input.onchange = () => { const days = new Set(draft.values.days || []); input.checked ? days.add(day) : days.delete(day); deps.change(draft.id, { ...draft.values, days: [...days] }); };
            label.prepend(input); weekdays.append(label);
          }); form.append(weekdays);
        }
        const controls = element("div", null, "assistant-draft-controls"), save = element("button", draft.type === "delete" ? "Confirm removal" : copy[2]); save.type = "submit";
        save.disabled = Boolean(next.busy);
        const discard = element("button", copy[3]); discard.type = "button"; discard.disabled = Boolean(next.busy); discard.onclick = () => { errorText = ""; deps.discard(draft.id); };
        controls.append(save, discard); form.append(controls); card.append(form); body.append(card);
        form.onsubmit = async event => {
          event.preventDefault(); if (!form.reportValidity()) return;
          if (draft.type === "delete" && event.isTrusted === false) return;
          save.disabled = true;
          const result = await Promise.resolve(deps.commit(draft.id, { userConfirmed: event.isTrusted !== false }));
          errorText = result?.ok ? "" : (result?.message || "Could not complete request.");
          if (!result?.ok) { save.disabled = false; deps.refresh(); }
        };
      }
      for (const result of (next.results || []).slice(-5)) {
        const line = element("p", result.message, result.status === "failed" ? "assistant-inline-error" : "assistant-outcome"); body.append(line);
        if (result.undoToken) { const button = element("button", copy[11]); button.type = "button"; button.onclick = () => deps.undo(result.undoToken); body.append(button); }
      }
      section.hidden = true;
      if (focusDraft && focusName) {
        const card = [...body.querySelectorAll("[data-draft-id]")].find(node => node.dataset.draftId === focusDraft);
        const input = [...(card?.querySelectorAll("input,textarea,select") || [])].find(node => node.name === focusName);
        if (input && !input.disabled) { input.focus({ preventScroll: true }); try { input.setSelectionRange(selectionStart, selectionEnd); } catch (_) {} }
      }
    }
    function focus(id) {
      activeDraft = id || ""; disclosure.open = true; render(model);
      requestAnimationFrame(() => {
        const card = [...body.querySelectorAll("[data-draft-id]")].find(node => node.dataset.draftId === id);
        (card?.querySelector("input,select,textarea,button") || summary).focus({ preventScroll: true });
      });
    }
    function revealPending(id) {
      if (id) activeDraft = id;
      disclosure.open = true;
      render(model);
    }
    return { render, focus, revealPending, hide: () => { disclosure.open = false; } };
  }
  root.MrDocAssistantUI = { create };
})(window);
