const test = require("node:test");
const assert = require("node:assert/strict");
const { resolve } = require("../local-intent-resolver.js");
const { create } = require("../assistant-controller.js");

const workspace = {
  lang: "en",
  profile: {
    name: "Karthikeya Boda",
    age: "23",
    blood: "O+",
    allergies: "Penicillin",
    height: "175 cm",
    weight: "70 kg",
    city: "Hyderabad",
    abhaNumber: "12-3456-7890-1234",
  },
  records: [
    {
      id: "REC-OCR-1",
      title: "Fever Visit",
      date: "2026-12-01",
      medicinesConfirmed: true,
      medicines: [{ name: "Paracetamol", strength: "500 mg", frequency: "twice daily", userVerified: true, needsReview: false }],
      diagnoses: ["Viral fever"],
    },
  ],
  appointments: [{ id: "a1", date: "2099-01-15", time: "10:30", clinician: "Cardiology", facility: "Apollo" }],
  reminders: [{ id: "r1", type: "medicine", recordId: "REC-OCR-1", medicineIndex: 0, time: "09:00" }],
  familyMembers: [{ id: "f1", name: "Lakshmi", relation: "mother", age: "52" }],
};

test("Local resolver handles arbitrary word ordering on profile & health lookups", () => {
  for (const phrase of ["what is my name", "my name is what", "who am i", "tell me my name"]) {
    const r = resolve(phrase, workspace);
    assert.ok(r && r.matched, phrase);
    assert.match(r.reply, /Karthikeya Boda/);
  }
  assert.match(resolve("my blood group", workspace).reply, /O\+/);
  assert.match(resolve("am i allergic to anything?", workspace).reply, /Penicillin/);
  assert.match(resolve("what medicines am i taking?", workspace).reply, /Paracetamol/);
  assert.match(resolve("when is my next visit", workspace).reply, /Cardiology/);
  assert.match(resolve("how many records do i have", workspace).reply, /1/);
  assert.match(resolve("my bmi", workspace).reply, /22\.9/);
  assert.match(resolve("my reminders", workspace).reply, /Paracetamol/);
  assert.match(resolve("my family members", workspace).reply, /Lakshmi/);
  const oldRecords = resolve("my old records", workspace);
  assert.ok(oldRecords && oldRecords.matched);
  assert.match(oldRecords.reply, /Fever Visit/);

  const reminders = resolve("my reminders", workspace);
  assert.equal(reminders.actionKind, "open_reminders");
  assert.equal(reminders.actionLabel, "Open Reminders");

  const emptyProfileRes = resolve("my name is what", { profile: {}, records: [], appointments: [], reminders: [], familyMembers: [] });
  assert.equal(emptyProfileRes.targetPage, "me");
  assert.equal(emptyProfileRes.focusField, "name");
  assert.equal(emptyProfileRes.actionLabel, "Add name in My Profile");
  assert.doesNotMatch(emptyProfileRes.reply, /My Health|\*\*My Profile\*\*/);
});

test("Local resolver defers clinical reasoning, symptom advice, and edit commands to AI", () => {
  for (const clinicalOrMutation of [
    "I have a headache what should I do",
    "why is my fever not going down",
    "can i take paracetamol with penicillin allergy",
    "change my name to Ravi",
    "where can I edit my allergies",
    "what should I eat for viral fever",
    "weight loss",
    "city hospital",
  ]) {
    assert.equal(resolve(clinicalOrMutation, workspace), null, clinicalOrMutation);
  }
  const medInfo = resolve("paracetamol tablet", workspace);
  assert.equal(medInfo.intent, "brand_lookup");
});

test("Assistant controller skips redundant second LLM report call when pass-1 already replied cleanly", async () => {
  let requests = 0;
  const controller = create({
    getContext: () => ({ conversationId: "c1", guest: true }),
    isCurrent: () => true,
    request: async () => {
      requests += 1;
      return {
        version: 1,
        reply: "Opened your medical records.",
        actions: [{ type: "navigate", values: { page: "records" } }],
        state: { drafts: [], replyLanguage: "en" },
      };
    },
    setState: () => {},
    execute: async () => ({ status: "opened", message: "Opened records." }),
  });
  const res = await controller.turn("open records");
  assert.equal(requests, 1);
  assert.equal(res.reply, "Opened your medical records.");
});
