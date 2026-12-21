/* Shared domain operations for page forms and the assistant. No DOM access. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MrDocAppActions = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const profileFields = new Set(["name", "age", "gender", "blood", "height", "weight", "city", "goals", "conditions", "allergies", "meds", "surgeries", "familyHistory", "pregnancy", "activity", "diet", "sleep", "tobacco", "alcohol", "phone", "emergencyName", "emergencyRelation", "emergencyPhone", "careTeam", "notes"]);
  const clone = value => JSON.parse(JSON.stringify(value));
  const text = (value, max = 2000) => typeof value === "string" ? value.trim().slice(0, max) : "";
  const date = value => /^\d{4}-\d{2}-\d{2}$/.test(value || "") && Number.isFinite(Date.parse(value + "T00:00:00Z")) && new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;
  const time = value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value || "");
  function records(state) {
    return [...(state.records || []), ...(state.familyMembers || []).flatMap(member => member.records || [])];
  }
  function create(deps) {
    const now = () => deps.now ? deps.now() : new Date();
    const uuid = () => deps.uuid ? deps.uuid() : globalThis.crypto.randomUUID();
    const undoItems = new Map();
    function commit(kind, values, options = {}) {
      const state = deps.getState(), before = clone(state);
      const operationId = options.operationId || "";
      if (operationId && (state.operationReceipts || []).includes(operationId)) return { ok: true, status: "already_saved", kind, id: values.id || "", message: "This change was already saved on this device." };
      let keys = [], item, id;
      try {
        if (kind === "appointment") {
          if (!date(values.date) || !time(values.time) || new Date(values.date + "T" + values.time + ":00") <= now()) throw new Error("Choose a real appointment date and time in the future.");
          keys = ["appointments"];
          state.appointments ||= [];
          const existing = values.id ? state.appointments.find(a => a.id === values.id) : null;
          if (values.id && !existing) throw new Error("That appointment is no longer available.");
          if (values.reminderMinutes != null && ![0, 60, 120].includes(values.reminderMinutes)) throw new Error("Choose no reminder, one hour, or two hours.");
          item = { ...existing, id: existing?.id || (operationId ? "assistant-" + operationId : uuid()), date: values.date, time: values.time,
            clinician: text(values.clinician, 100), facility: text(values.facility, 120), clinicEmail: text(values.clinicEmail, 160),
            tests: text(values.tests, 500), notes: text(values.notes),
            emailStatus: text(values.emailStatus || existing?.emailStatus, 40),
            emailSubjectTag: text(values.emailSubjectTag || existing?.emailSubjectTag, 60),
            emailSentAt: text(values.emailSentAt || existing?.emailSentAt, 60),
            confirmationNote: text(values.confirmationNote || existing?.confirmationNote, 500),
            reminderMinutes: values.reminderMinutes ?? existing?.reminderMinutes ?? 0,
            reminderFiredAt: existing?.date === values.date && existing?.time === values.time ? existing.reminderFiredAt || "" : "" };
          if (existing) state.appointments[state.appointments.indexOf(existing)] = item; else state.appointments.push(item);
        } else if (kind === "profile") {
          if (!values.changes || typeof values.changes !== "object" || Array.isArray(values.changes)) throw new Error("Choose the profile fields to change.");
          if (Object.keys(values.changes).some(key => !profileFields.has(key) || typeof values.changes[key] !== "string")) throw new Error("That profile field is not supported.");
          const changes = Object.fromEntries(Object.entries(values.changes).map(([key, value]) => [key, text(value)]));
          if (changes.age && (!/^\d{1,3}$/.test(changes.age) || Number(changes.age) > 130)) throw new Error("Please enter an age between zero and 130.");
          if (changes.gender && !["male", "female", "other", "unknown"].includes(changes.gender)) throw new Error("Check the sex recorded on your reports.");
          for (const [key, low, high] of [["height", 20, 300], ["weight", 0.5, 700]]) {
            if (changes[key] && (!Number.isFinite(Number(changes[key])) || Number(changes[key]) < low || Number(changes[key]) > high)) throw new Error(`Check your ${key}.`);
          }
          keys = ["profile"]; state.profile = { ...state.profile, ...changes }; item = state.profile;
        } else if (kind === "family_member") {
          keys = ["familyMembers", "familyRole", "familyCustomName", "familySelectedMemberId"];
          state.familyMembers ||= [];
          const existing = values.id ? state.familyMembers.find(member => member.id === values.id) : null;
          if (values.id && !existing) throw new Error("That family member is no longer available.");
          const relation = values.relation || existing?.relation;
          if (!["father", "mother", "son", "daughter", "custom"].includes(relation) || !text(values.name, 100)) throw new Error("Choose the family relationship and enter their name.");
          if (values.age && (!/^\d{1,3}$/.test(values.age) || Number(values.age) > 130)) throw new Error("Check the family member's age.");
          if (state.familyMembers.some(member => member.relation === relation && member.id !== existing?.id)) throw new Error("This family relationship already has a profile. Choose it to update, rather than replacing its reports.");
          if (relation === state.familyRole) throw new Error("That relationship represents your own profile. Choose another relationship or custom.");
          item = { ...existing, id: existing?.id || uuid(), relation, name: text(values.name, 100), age: text(values.age, 3), photo: existing?.photo || "", records: existing?.records || [] };
          if (existing) state.familyMembers[state.familyMembers.indexOf(existing)] = item; else state.familyMembers.push(item);
          if (!state.familyRole) { state.familyRole = "custom"; state.familyCustomName = state.profile?.name || "Your profile"; }
          state.familySelectedMemberId = item.id;
        } else if (kind === "family") {
          keys = ["familyMembers", "familySelectedMemberId", "familySelfName", "familySelfAge", "familyCustomName"];
          if (!Array.isArray(values.members)) throw new Error("Check the family profiles.");
          const relations = new Set();
          for (const member of values.members) {
            if (!member.id || !text(member.name, 100) || relations.has(member.relation) || !["father", "mother", "son", "daughter", "custom"].includes(member.relation)) throw new Error("Each family profile needs a name and a distinct relationship.");
            if (member.age && (!/^\d{1,3}$/.test(member.age) || Number(member.age) > 130)) throw new Error("Check each family member's age.");
            relations.add(member.relation);
          }
          state.familyMembers = clone(values.members);
          state.familySelectedMemberId = state.familyMembers[0]?.id || "";
          for (const key of ["familySelfName", "familySelfAge", "familyCustomName"]) if (key in values) state[key] = text(values[key], 100);
          item = { id: state.familySelectedMemberId };
        } else if (kind === "reminder") {
          keys = ["reminders"];
          const record = records(state).find(record => record.id === values.recordId && !record.isDemo);
          if (!record) throw new Error("Choose a saved report for this reminder.");
          if (!time(values.time)) throw new Error("Choose an exact reminder time, including AM or PM.");
          const reminderKind = values.kind || "medicine";
          if (reminderKind === "medicine") {
            const medicine = record.medicines?.[values.medicineIndex];
            if (!Number.isInteger(values.medicineIndex) || !record.medicinesConfirmed || !medicine?.userVerified || medicine.needsReview || !medicine.name || medicine.name.toLowerCase() === "illegible") throw new Error("Review and confirm the prescription before setting this medicine reminder.");
          } else if (reminderKind === "care") {
            const tips = [...(record.selfCareTips || []), ...Object.values(record.translations || {}).flatMap(translation => translation.selfCareTips || [])];
            if (!tips.includes(values.message)) throw new Error("Choose a care suggestion saved with the report.");
          } else throw new Error("Choose a medicine or care reminder.");
          const days = values.days || [];
          if (!Array.isArray(days) || days.some(day => !Number.isInteger(day) || day < 0 || day > 6)) throw new Error("Check the reminder weekdays.");
          if ((values.startDate && !date(values.startDate)) || (values.endDate && (!date(values.endDate) || values.endDate < (values.startDate || "")))) throw new Error("Check the reminder date range.");
          state.reminders ||= [];
          const existing = values.id ? state.reminders.find(reminder => reminder.id === values.id) : null;
          if (values.id && !existing) throw new Error("That reminder is no longer available.");
          item = { ...existing, id: existing?.id || (operationId ? "assistant-" + operationId : uuid()), type: reminderKind,
            recordId: values.recordId, medicineIndex: reminderKind === "care" ? -1 : values.medicineIndex, message: reminderKind === "care" ? values.message : "",
            time: values.time, days: [...new Set(days)], startDate: values.startDate || "", endDate: values.endDate || "", scheduledAt: "", lastFired: "", firedAt: "", takenDates: existing?.takenDates || [] };
          if (existing) state.reminders[state.reminders.indexOf(existing)] = item; else state.reminders.push(item);
        } else if (kind === "abha") {
          const number = text(values.abhaNumber).replace(/[ -]/g, ""), address = text(values.abhaAddress, 110);
          if (!/^\d{14}$/.test(number) || (address && !/^[a-z0-9][a-z0-9._-]{0,99}@(abdm|sbx)$/i.test(address))) throw new Error("Check the ABHA number and address against your card.");
          keys = ["profile"];
          state.profile = { ...state.profile, abhaNumber: number.replace(/^(\d{2})(\d{4})(\d{4})(\d{4})$/, "$1-$2-$3-$4"), abhaAddress: address }; item = state.profile;
        } else if (kind === "progress") {
          if (!records(state).some(record => record.id === values.recordId) || typeof values.healed !== "boolean") throw new Error("Choose a saved record and the progress status.");
          keys = ["healthItems"]; state.healthItems ||= [];
          item = state.healthItems.find(item => item.recordId === values.recordId);
          if (!item) { item = { id: uuid(), recordId: values.recordId }; state.healthItems.push(item); }
          item.healed = values.healed; item.healedAt = values.healed ? now().toISOString() : "";
        } else if (kind === "delete") {
          if (options?.userConfirmed !== true) throw new Error("Confirm removal using the Confirm button before deleting.");
          const collections = { appointment: "appointments", reminder: "reminders", family_member: "familyMembers", chat: "chats" };
          const collection = collections[values.target];
          if (collection) {
            if (!(state[collection] || []).some(item => item.id === values.id)) throw new Error("That item is no longer available.");
            keys = [collection]; state[collection] = state[collection].filter(item => item.id !== values.id);
            if (values.target === "family_member") {
              keys.push("familySelectedMemberId"); state.familySelectedMemberId = state.familyMembers[0]?.id || "";
            }
            if (values.target === "chat") { keys.push("active"); if (state.active === values.id) state.active = state.chats[0]?.id || null; }
          } else if (values.target === "record") {
            if (!records(state).some(record => record.id === values.id)) throw new Error("That report is no longer available.");
            keys = ["records", "familyMembers", "reminders", "healthItems", "curRecord"];
            state.records = (state.records || []).filter(record => record.id !== values.id);
            state.familyMembers = (state.familyMembers || []).map(member => ({ ...member, records: (member.records || []).filter(record => record.id !== values.id) }));
            state.reminders = (state.reminders || []).filter(item => item.recordId !== values.id);
            state.healthItems = (state.healthItems || []).filter(item => item.recordId !== values.id);
            if (state.curRecord === values.id) state.curRecord = state.records[0]?.id || null;
          } else throw new Error("That deletion is not supported.");
          item = { id: values.id };
        } else if (kind === "settings") {
          const setting = values.setting;
          if (setting === "language" && ["en", "hi", "te", "ta"].includes(values.value)) { keys = ["lang", "voiceLang"]; state.lang = values.value; state.voiceLang = values.value; }
          else if (["voice", "readerMode"].includes(setting) && typeof values.enabled === "boolean") { keys = [setting]; state[setting] = values.enabled; }
          else if (setting === "voiceStyle" && ["spark", "calm", "clone"].includes(values.value)) { keys = ["voiceStyle"]; state.voiceStyle = values.value; }
          else if (setting === "voiceEnergy" && ["soft", "balanced", "energetic"].includes(values.value)) { keys = ["voiceEnergy"]; state.voiceEnergy = values.value; }
          else if (setting === "voicePace" && Number.isFinite(Number(values.value))) { keys = ["voicePace"]; state.voicePace = Math.max(0.85, Math.min(1.30, Number(values.value))); }
          else throw new Error("That setting is not supported.");
          item = {};
        } else throw new Error("That change is not supported.");
        id = item?.id || values.id || "";
        if (operationId) state.operationReceipts = [...(state.operationReceipts || []), operationId].slice(-100);
        if (!deps.persist()) throw new Error("This device could not save the change. Your draft is preserved; please free browser storage and try again.");
        const token = uuid();
        undoItems.set(token, { before: Object.fromEntries(keys.map(key => [key, clone(before[key] ?? null)])), after: Object.fromEntries(keys.map(key => [key, clone(state[key] ?? null)])) });
        if (undoItems.size > 10) undoItems.delete(undoItems.keys().next().value);
        return { ok: true, kind, id, status: "saved_locally", undoToken: token, item: clone(item), message: "Saved on this device." };
      } catch (error) {
        deps.replaceState(before);
        return { ok: false, kind, status: "failed", message: error.message };
      }
    }
    function undo(token) {
      const entry = undoItems.get(token), state = deps.getState();
      if (!entry) return { ok: false, message: "This change can no longer be undone here." };
      if (Object.keys(entry.after).some(key => JSON.stringify(state[key] ?? null) !== JSON.stringify(entry.after[key]))) return { ok: false, message: "These details changed again. Review them before making another change." };
      const previous = clone(state);
      for (const [key, value] of Object.entries(entry.before)) state[key] = clone(value);
      if (!deps.persist()) { deps.replaceState(previous); return { ok: false, message: "The undo could not be saved. Please try again." }; }
      undoItems.delete(token);
      return { ok: true, status: "saved_locally", message: "Change undone on this device." };
    }
    return { commit, undo };
  }
  return { create, records, profileFields: [...profileFields], validDate: date, validTime: time };
});
