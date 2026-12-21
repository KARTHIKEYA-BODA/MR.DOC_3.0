const test = require("node:test");
const assert = require("node:assert/strict");
const pack = require("../health-knowledge-pack.js");
const resolver = require("../local-intent-resolver.js");
const { clock } = require("../voice-actions.js");

const richWorkspace = {
  lang: "en",
  voiceLang: "en",
  profile: { name: "Asha", age: "64", allergies: "Penicillin" },
  records: [
    {
      id: "r1",
      title: "Fever Rx",
      medicinesConfirmed: true,
      medicines: [{ name: "Crocin 500", userVerified: true, needsReview: false }],
    },
  ],
  appointments: [],
  reminders: [],
  familyMembers: [],
};

test("Emergency red-flag detector catches urgent clinical queries immediately", () => {
  for (const urgent of [
    "My child hit his head and is now vomiting and sleepy. Is this an emergency?",
    "My child accidentally took double the dose. What should I do now?",
    "What are the warning signs of sepsis?",
    "What are the warning signs of a stroke and what should I do?",
  ]) {
    const res = resolver.resolve(urgent, richWorkspace);
    assert.ok(res && res.matched, urgent);
    assert.equal(res.intent, "emergency_red_flag");
    assert.match(res.reply, /112/);
  }
});

test("Brand names, typos, OD/BD/SOS shorthand, and Metfor/Metoprol ambiguity work safely", () => {
  const crocin = resolver.resolve("Is Crocin the same as paracetamol?", richWorkspace);
  assert.equal(crocin.intent, "brand_compare");
  assert.match(crocin.reply, /Paracetamol/i);

  const pan40 = resolver.resolve("The doctor wrote Pan 40. Which medicine is this?", richWorkspace);
  assert.equal(pan40.intent, "brand_lookup");
  assert.match(pan40.reply, /Pantoprazole/i);

  const shortPan = resolver.resolve("The doctor wrote Pan 40", richWorkspace);
  assert.equal(shortPan.intent, "brand_lookup");
  assert.match(shortPan.reply, /Pantoprazole/i);

  const dolo = resolver.resolve("Dolo 650", richWorkspace);
  assert.equal(dolo.intent, "brand_lookup");
  assert.doesNotMatch(dolo.reply, /dolo 650 and dolo/i);

  const aug = resolver.resolve('My tablet says "Augmentin" but the prescription says "amoxiclav". Are these the same?', richWorkspace);
  assert.equal(aug.intent, "brand_compare");
  assert.match(aug.reply, /same active medicine/i);

  const typo = resolver.resolve('I typed "paracetmol" by mistake. Can you still find it?', richWorkspace);
  assert.equal(typo.intent, "brand_lookup");
  assert.match(typo.reply, /Paracetamol/i);

  const short = resolver.resolve('My prescription uses short forms like "OD", "BD" and "SOS". What do they mean?', richWorkspace);
  assert.equal(short.intent, "shorthand_lookup");
  assert.match(short.reply, /\*\*OD\*\*.*Once a day/s);
  assert.match(short.reply, /\*\*BD\*\*.*Twice a day/s);
  assert.match(short.reply, /\*\*SOS\*\*.*Only when needed/s);

  const ambig = resolver.resolve('The prescription handwriting looks like "Metfor" or "Metoprol". How can I find out which one?', richWorkspace);
  assert.equal(ambig.intent, "medicine_ambiguous");
  assert.match(ambig.reply, /never guess/i);
  assert.equal(ambig.targetPage, "records");
});

test("Evergreen FAQ & honest Reminders FAQ match locally without overriding personal AI checks", () => {
  const chai = resolver.resolve("Can I swallow a tablet with chai or lassi?", richWorkspace);
  assert.ok(chai && chai.matched);
  assert.match(chai.reply, /plain.*water/i);

  const doc = resolver.resolve("Are you a doctor?", richWorkspace);
  assert.ok(doc && doc.matched);
  assert.match(doc.reply, /not a doctor/i);

  const rem = resolver.resolve("Can I mark a tablet as taken?", richWorkspace);
  assert.ok(rem && rem.matched);
  assert.equal(rem.actionKind, "open_reminders");
  assert.equal(rem.actionLabel, "Open Reminders");

  const childFever = resolver.resolve("my child fever", richWorkspace);
  assert.ok(childFever && childFever.matched);
  assert.equal(childFever.intent, "faq_child-fever-basics");

  // Personalized medicine safety / kidney checks MUST defer to AI + duplicate checker
  for (const personal of [
    "Are two tablets in my list the same medicine?",
    "Which of my medicines needs a dose change because of my eGFR?",
    "Check my medicine list for problems",
    "Can I take ibuprofen with my medicines?",
  ]) {
    assert.equal(resolver.resolve(personal, richWorkspace), null, personal);
  }
});

test("Knowledge pack filters support Health guidance search and categories cleanly", () => {
  assert.ok(pack.searchTopics({ ageGroup: "children" }).length >= 8);
  assert.ok(pack.searchTopics({ ageGroup: "older" }).length >= 4);
  assert.ok(pack.searchTopics({ category: "myths" }).length >= 2);
  assert.ok(pack.searchTopics({ query: "thyroid coffee" }).some((t) => t.id === "young-thyroid-iron-calcium-drinks"));
});

test("Casual greetings, assistant identity, thanks, and app help resolve immediately without API calls", () => {
  const hi = resolver.resolve("hi", richWorkspace);
  assert.equal(hi.intent, "casual_greeting");
  assert.match(hi.reply, /Asha/);

  const yourName = resolver.resolve("what is your name?", richWorkspace);
  assert.equal(yourName.intent, "assistant_identity");
  assert.match(yourName.reply, /Mr\.Doc/);

  assert.equal(resolver.resolve("who are you", richWorkspace).intent, "assistant_identity");
  assert.equal(resolver.resolve("how are you?", richWorkspace).intent, "casual_status");
  assert.equal(resolver.resolve("thank you", richWorkspace).intent, "casual_thanks");
  assert.equal(resolver.resolve("what can you do", richWorkspace).intent, "app_capabilities");
});

test("Voice clock parser understands bedtime and meal-time presets cleanly", () => {
  assert.equal(clock("before I sleep").time, "22:00");
  assert.equal(clock("at bedtime").time, "22:00");
  assert.equal(clock("after lunch").time, "14:00");
  assert.equal(clock("in the evening").time, "19:00");
});

test("Knowledge pack version, code-enforced dosing refusal, and offline fallback work with safety provenance", () => {
  assert.equal(pack.PACK_VERSION, "1.2.0");
  assert.equal(pack.PACK_LAST_REVIEWED, "2026-12");
  assert.match(pack.PACK_SOURCE_CITATION, /Mr\.Doc Health Pack v1\.2\.0/);

  const refusal = resolver.resolve("Can I double my metformin dose tonight?", richWorkspace);
  assert.ok(refusal && refusal.matched);
  assert.equal(refusal.intent, "clinical_boundary_refusal");
  assert.equal(refusal.safetyCard?.severity, "caution");
  assert.match(refusal.safetyCard?.citation || "", /v1\.2\.0/);

  // Offline fallback searches saved personal records and handles unknown offline questions safely
  const offlineRec = resolver.resolveOfflineFallback("Check my Crocin fever prescription", richWorkspace);
  assert.ok(offlineRec && offlineRec.matched && offlineRec.offlineFallback);
  assert.match(offlineRec.reply, /Fever Rx/);

  const offlineUncovered = resolver.resolveOfflineFallback("Explain rare autoimmune panel antibodies", richWorkspace);
  assert.ok(offlineUncovered && offlineUncovered.matched && offlineUncovered.offlineFallback);
  assert.equal(offlineUncovered.intent, "offline_not_covered");
  assert.match(offlineUncovered.reply, /offline/i);
  assert.match(offlineUncovered.reply, /112/);
});
