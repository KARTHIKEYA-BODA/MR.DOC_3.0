(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MrDocVoiceTasks = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const numbers = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12};
  const iso = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  const skip = text => /^(?:(?:skip|no|none|nothing|unknown|not sure|i (?:do not|don't) know|leave (?:it )?blank|no thanks)(?:[.,!\s]+|$))+$/i.test(String(text || '').trim());
  const cleanHospital = s => String(s || '').replace(/^(?:it is|it's|the hospital is|hospital is|clinic is|hospital name is|clinic name is)\s+/i, '').replace(/[.!]+$/, '').trim().slice(0, 120);
  const suspiciousPlace = s => !s || s.length < 2 || !/[a-z]{2,}/i.test(s) || skip(s) || /^(?:yes|ok|okay|hello|hi|test|remind|reminder|appointment)$/i.test(s);
  const suspiciousReason = s => /\bplay test\b/i.test(s);
  function create(options = {}) {
    let draft = null, pendingHour = null, minute = '00', question = '', reviewing = false, earlyTimeCandidate = null;
    const now = () => options.now ? new Date(options.now()) : new Date();
    const reset = () => { draft = null; pendingHour = null; minute = '00'; question = ''; reviewing = false; earlyTimeCandidate = null; };
    const snapshot = () => ({...draft});
    function respond(reply, next, focusField = '') { question = next || ''; return {type:'draft', draft:snapshot(), reply, ...(focusField ? {focusField} : {})}; }
    function review() {
      reviewing = true; question = '';
      const summary = [
        draft.date,
        draft.time ? `at ${draft.time}` : '',
        draft.facility || '',
        draft.tests || '',
        draft.reminderMinutes === 120 ? '2 hour reminder' : draft.reminderMinutes === 60 ? '1 hour reminder' : draft.reminderMinutes === 0 ? 'no reminder' : '',
      ].filter(Boolean).join(', ');
      return {type:'ready', draft:snapshot(), reply:`I noted: ${summary}. Your appointment details are ready to review. They are not saved yet. Tap Save appointment to finish, or tell me what to change.`};
    }
    function handle(input) {
      const text = String(input || '').trim().replace(/[“”]/g,'');
      const lower = text.toLowerCase().replace(/o['’]?\s*clock/g, "o'clock");
      if (!text) return null;
      const navigation = lower.match(/^(?:please )?(?:open|go to|show)(?: me)? (?:my |the )?(reports|records|appointments|health timeline|timeline|body check|my health|home)[.! ]*$/);
      if (navigation) {
        const pages = {reports:'records', records:'records', appointments:'appointments', 'health timeline':'timeline', timeline:'timeline', 'body check':'body', 'my health':'me', home:'chat'};
        return {type:'navigate',page:pages[navigation[1]],reply:'Opening '+navigation[1]+'.'};
      }
      const begin = /\b(?:appointment|schedule (?:a |an )?(?:visit|doctor)|book (?:a |an )?(?:visit|doctor))\b/i.test(text);
      if (!draft && !begin) return null;
      if (!draft) draft = {};
      if (/^(?:please )?(?:cancel(?: (?:the )?(?:appointment|draft))?|never mind|nevermind|stop)[.! ]*$/i.test(text)) {
        reset(); return {type:'cancel',reply:'I cancelled the draft. No appointment was saved.'};
      }
      const leave = /\b(?:close (?:it|this|voice chat)|go back|exit voice|finish|done)\b/i.test(text);
      const confirm = /^(?:yes(?: please)?|ok(?:ay)?|confirm|save(?: it)?|correct|that(?: is|'s|’s) correct)[.! ]*$/i.test(text);
      if (reviewing && (leave || confirm || /\bappointment\b/i.test(text) && !/\b(?:change|tomorrow|today|at|for)\b/i.test(text))) return review();
      let changed = false;
      // Extract only explicit dates; an impossible calendar date is never normalized to another day.
      const d = now(); d.setHours(0,0,0,0);
      if (/\bday after tomorrow\b/i.test(text)) { d.setDate(d.getDate()+2); draft.date=iso(d); changed=true; }
      else if (/\btomorrow\b/i.test(text)) { d.setDate(d.getDate()+1); draft.date=iso(d); changed=true; }
      else if (/\btoday\b/i.test(text)) { draft.date=iso(d); changed=true; }
      else {
        const match = lower.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
        if (match) { draft.date=match[1]; changed=true; }
      }
      const timePattern = /(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?::(\d{2}))?\s*(?:o'clock\s*)?(a\.?\s*m\.?|p\.?\s*m\.?|(?:in the )?(?:morning|afternoon|evening))?/i;
      const timeText = lower.match(/\b(?:at|around|time(?: is)?|change (?:it|time) to)\s+(.+)/i)?.[1];
      const explicitTime = lower.match(/\b(\d{1,2}(?::\d{2})?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*(?:o'clock\s*)?(?:a\.?\s*m\.?|p\.?\s*m\.?|(?:in the )?(?:morning|afternoon|evening))\b/i)?.[0];
      const bare = /^(?:\d{1,2}(?::\d{2})?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\s+o'clock)?[.! ]*$/i.test(lower) && question === 'time';
      const tm = (timeText || explicitTime || (bare ? lower : '')).match(timePattern);
      if (tm && /^(?:\d|one\b|two\b|three\b|four\b|five\b|six\b|seven\b|eight\b|nine\b|ten\b|eleven\b|twelve\b)/i.test(tm.input)) {
        const hour = numbers[tm[1]] || Number(tm[1]); minute=tm[2] || '00';
        if (hour <= 23 && Number(minute) <= 59) {
          const period = tm[3];
          if (period || hour === 0 || hour > 12) { const h = period ? hour%12 + (/p\.?\s*m|afternoon|evening/i.test(period) ? 12 : 0) : hour; draft.time=String(h).padStart(2,'0')+':'+minute; pendingHour=null; }
          else { pendingHour=hour; delete draft.time; }
        } else { delete draft.time; pendingHour=null; }
        changed=true;
      } else if (pendingHour !== null && /\b(?:am|pm|a\.m|p\.m|morning|afternoon|evening)\b/i.test(lower)) {
        const h=pendingHour%12 + (/\bpm\b|p\.m|afternoon|evening/i.test(lower) ? 12 : 0);
        draft.time=String(h).padStart(2,'0')+':'+minute; pendingHour=null; changed=true;
      }
      if (question === 'confirmEarlyTime') {
        if (/\b(?:afternoon|evening|pm|p\.m)\b/i.test(lower)) {
          const h = (earlyTimeCandidate.hour % 12) + 12;
          draft.time = String(h).padStart(2, '0') + ':' + earlyTimeCandidate.minute;
          earlyTimeCandidate = null;
          changed = true;
        } else if (/\b(?:confirm|yes|morning|am|a\.m)\b/i.test(lower)) {
          draft.time = String(earlyTimeCandidate.hour).padStart(2, '0') + ':' + earlyTimeCandidate.minute;
          earlyTimeCandidate = null;
          changed = true;
        }
      }
      const places = [...text.matchAll(/\b(?:at|hospital is|clinic is|hospital to|clinic to)\s+((?!(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b)[a-z][\w'’.-]*(?:\s+[a-z][\w'’.-]*){0,5})/gi)];
      for (const match of places) {
        const value = cleanHospital(match[1].split(/\s+(?:at|on|for|tomorrow|today|and|with)\b/i)[0]);
        if (value && !/^(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|the|morning|afternoon|evening)\b/i.test(value) && !suspiciousPlace(value)) { draft.facility=value; changed=true; }
      }
      if (question === 'facility' && !changed) {
        if (skip(text)) { draft.facility = ''; draft.facilityAsked = true; changed = true; }
        else {
          const cleaned = cleanHospital(text);
          if (suspiciousPlace(cleaned)) return respond('That did not sound like a clinic or hospital name. Please repeat the hospital name clearly, or say skip.', 'facility', 'facility');
          draft.facility = cleaned; draft.facilityAsked = true; changed = true;
        }
      }
      const purpose=text.match(/\bfor\s+(?:a\s+)?(.+?)(?=\s+(?:at|tomorrow|today|on)\b|$)/i);
      if (purpose && !/^(?:the )?(?:morning|afternoon|evening)/i.test(purpose[1]) && !/\bremind(?:er)?\b/i.test(purpose[1])) {
        const pVal = purpose[1].trim().slice(0,500);
        if (suspiciousReason(pVal)) return respond('Did you mean a blood test or another test? Please repeat the reason for your visit, or say skip.', 'purpose', 'tests');
        draft.tests = pVal; changed = true;
      }
      if (question === 'purpose' && !changed && !leave) {
        if (skip(text)) { draft.tests = ''; draft.purposeAsked = true; changed = true; }
        else {
          const pVal = text.trim().slice(0, 500);
          if (suspiciousReason(pVal) || pVal.length < 2) return respond('Did you mean a blood test or another checkup? Please say the visit reason clearly, or say skip.', 'purpose', 'tests');
          draft.tests = pVal; draft.purposeAsked = true; changed = true;
        }
      }
      if (question === 'reminder' || /\bremind(?:er)?\b/i.test(text)) {
        if (/\b(?:no|none|without|don't|do not)\b/i.test(text)) draft.reminderMinutes=0;
        else if (/\b(?:two|2)\s*(?:hours?|hrs?)?\b/i.test(text)) draft.reminderMinutes=120;
        else if (/\b(?:one|1)\s*(?:hours?|hrs?)?\b/i.test(text) || confirm || skip(text)) draft.reminderMinutes=60;
        if (draft.reminderMinutes !== undefined) changed=true;
      }
      if (leave) {
        if (draft.date && draft.time) { draft.purposeAsked=true; if (draft.reminderMinutes === undefined) draft.reminderMinutes=60; return review(); }
        return {type:'exit',draft:snapshot(),reply:'Your partial draft is on the appointment form. It is not saved yet. Please complete the missing date or time, then tap Save appointment.'};
      }
      if (!draft.date) return respond('What day is your appointment?', 'date', 'date');
      const parsedDate = new Date(draft.date+'T00:00:00');
      if (!Number.isFinite(parsedDate.getTime()) || iso(parsedDate)!==draft.date || draft.date<iso(now())) return respond('Please give a valid future appointment date.', 'date', 'date');
      if (pendingHour !== null) return respond(`Is that ${pendingHour} in the morning or in the afternoon?`, 'time', 'time');
      if (!draft.time) return respond('What time is your appointment? Please include morning or afternoon.', 'time', 'time');
      if (new Date(`${draft.date}T${draft.time}:00`)<=now()) return respond('That time has already passed. What future date and time would you like?', 'time', 'time');
      const hourNum = Number(draft.time.split(':')[0]);
      if (hourNum >= 0 && hourNum <= 5 && !earlyTimeCandidate && !/\bconfirmed?\b/i.test(lower)) {
        earlyTimeCandidate = { hour: hourNum, minute: draft.time.split(':')[1] || '00' };
        delete draft.time;
        return respond(`Did you mean ${hourNum || 12}:${earlyTimeCandidate.minute} in the morning or in the afternoon?`, 'confirmEarlyTime', 'time');
      }
      if (!draft.facility && !draft.facilityAsked) return respond('Which hospital or clinic is it at? You can say skip.', 'facility', 'facility');
      if (!draft.tests && !draft.purposeAsked) return respond('What is this visit for? You can say skip if you are not sure.', 'purpose', 'tests');
      if (draft.reminderMinutes === undefined) return respond('Should I remind you one hour or two hours before? Say no reminder if you prefer.', 'reminder', 'reminderMinutes');
      return review();
    }
    return {handle, reset, isActive: () => Boolean(draft)};
  }
  function reminderDue(item, now = Date.now()) {
    const at=new Date(`${item.date}T${item.time}:00`).getTime();
    return [60,120].includes(item.reminderMinutes) && !item.reminderFiredAt && Number.isFinite(at) && now >= at-item.reminderMinutes*60000 && now<at;
  }
  return {create, reminderDue};
});
