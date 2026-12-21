const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const routineUI = require("../routine-ui.js");

const root = path.join(__dirname, "..");

test("computeEffectiveDoseStatus computes Missed on read after configurable grace window", () => {
  const scheduled = "2026-12-21T08:00:00.000Z";
  const schedMs = Date.parse(scheduled);

  assert.equal(
    routineUI.computeEffectiveDoseStatus({ scheduledAt: scheduled, status: "due" }, schedMs + 60 * 60000, 120),
    "due",
  );
  assert.equal(
    routineUI.computeEffectiveDoseStatus({ scheduledAt: scheduled, status: "due" }, schedMs + 121 * 60000, 120),
    "missed",
  );
  assert.equal(
    routineUI.computeEffectiveDoseStatus({ scheduledAt: scheduled, status: "due" }, schedMs + 35 * 60000, 30),
    "missed",
  );
  assert.equal(
    routineUI.computeEffectiveDoseStatus({ scheduledAt: scheduled, status: "taken" }, schedMs + 500 * 60000, 120),
    "taken",
  );
  assert.equal(
    routineUI.computeEffectiveDoseStatus(
      { scheduledAt: scheduled, status: "snoozed", snoozedUntil: "2026-12-21T08:30:00.000Z" },
      Date.parse("2026-12-21T09:00:00.000Z"),
      120,
    ),
    "snoozed",
  );
});

test("buildAdherenceSeries, streaks, and Mr.Doc reactions reflect taken and missed doses cleanly", () => {
  const now = new Date(2026, 11, 21, 18, 0, 0);
  const nowMs = now.getTime();
  const mkIso = (daysAgo, hour) => new Date(2026, 11, 21 - daysAgo, hour, 0, 0).toISOString();

  const events = [
    { id: "d1", medicineName: "Med A", scheduledAt: mkIso(2, 8), status: "taken" },
    { id: "d2", medicineName: "Med A", scheduledAt: mkIso(1, 8), status: "taken" },
    { id: "d3", medicineName: "Med A", scheduledAt: mkIso(0, 8), status: "taken" },
  ];
  const series = routineUI.buildAdherenceSeries(events, 7, nowMs);
  assert.equal(series.length, 7);
  assert.equal(series[6].taken, 1);
  assert.equal(series[6].missed, 0);

  const happyReaction = routineUI.mrDocReactionForDoses(events, nowMs);
  assert.equal(happyReaction.mood, "happy");
  assert.equal(happyReaction.streak, 3);

  const withMissed = [
    ...events,
    { id: "d4", medicineName: "Med B", scheduledAt: mkIso(0, 10), status: "due" },
  ];
  const gentleReaction = routineUI.mrDocReactionForDoses(withMissed, nowMs, 120);
  assert.equal(gentleReaction.mood, "gentle");
  assert.match(gentleReaction.message, /completely okay/i);
});

test("5-step routine builder blocks unreviewed meds, preserves verbatim notes, and escapes XSS", () => {
  assert.equal(
    routineUI.step1HasBlockedMedicines({
      medicines: [{ name: "Paracetamol", ocrConfidence: 92, needsReview: true, userVerified: true }],
    }),
    true,
  );
  assert.equal(
    routineUI.step1HasBlockedMedicines({
      medicines: [{ name: "Paracetamol", ocrConfidence: 92, needsReview: false, userVerified: true }],
    }),
    false,
  );

  const doctorNote = "Take half tablet only if fever > 101";
  const pharmacistNote = "Store below 25C; do not crush";
  const payload = routineUI.buildRoutinePayload({
    recordId: "REC-1",
    doctorSaid: doctorNote,
    pharmacistSaid: pharmacistNote,
    planMeds: [
      { medicineIndex: 0, name: "Paracetamol", strength: "500 mg", slots: ["morning"], foodRule: "After food", durationDays: 5, included: true, confirmed: true, userVerified: true, needsReview: false },
      { medicineIndex: 1, name: "UncertainMed", strength: "", slots: ["night"], foodRule: "Before food", durationDays: 5, included: true, confirmed: false, userVerified: true, needsReview: false },
    ],
  });
  assert.equal(payload.doctorSaid, doctorNote);
  assert.equal(payload.pharmacistSaid, pharmacistNote);
  assert.equal(payload.medicines.length, 1);

  const xssHtml = routineUI.renderRoutineDashboardHtml({
    doseEvents: [
      { id: "d1", recordId: "r1", medicineName: '<img src=x onerror="alert(1)">Med', scheduledAt: new Date().toISOString(), status: "due" },
    ],
    records: [
      { id: "r1", doctorSaid: "<script>evil()</script>", pharmacistSaid: "<b>verbatim</b>" },
    ],
    nowMs: Date.now(),
  });
  assert.doesNotMatch(xssHtml, /<script>|<img\s+src=x|onclick=/i);
  assert.match(xssHtml, /&lt;script&gt;evil\(\)&lt;\/script&gt;/);
  assert.doesNotMatch(xssHtml, /routine-reaction-avatar|routine-safety-banner|🌅|☀️|🌆|🌙/);
  assert.match(xssHtml, /routine-theme-svg/);
  assert.equal(routineUI.SAFETY_NOTICE, "Mr.Doc is not a substitute for your doctor or pharmacist.");
  assert.match(fs.readFileSync(path.join(root, "app.js"), "utf8"), /SAFETY_NOTICE/);
  assert.doesNotMatch(xssHtml, /parcha|percha/i);
});

test("Phase 1 UI removes Health details and visible 3D body surfaces and keeps forbidden words absent", () => {
  const html = fs.readFileSync(path.join(root, "Mr.Doc – Health Copilot (3).html"), "utf8");
  const appJs = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const routineJs = fs.readFileSync(path.join(root, "routine-ui.js"), "utf8");

  assert.match(html, /id="view-routine"/);
  assert.doesNotMatch(html, /id="view-details"|data-page="details"|body3d\.js|mrdoc-transition3d\.js/);
  assert.doesNotMatch(appJs, /renderHealthDetailsPage|record-injury-visual/);
  assert.doesNotMatch(routineJs + appJs + html, /\b(?:parcha|percha)\b/i);
});
