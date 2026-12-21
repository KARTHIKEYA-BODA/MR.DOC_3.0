const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const routineUI = require("../routine-ui.js");

const root = path.join(__dirname, "..");

test("Strip check never auto-approves and blocks reminder creation until user confirms", () => {
  assert.equal(routineUI.stripBlocksReminder(null), false);

  // Even MATCH requires explicit user confirmation (never auto-approved)
  assert.equal(routineUI.stripBlocksReminder({ verdict: "MATCH", userConfirmed: false }), true);
  assert.equal(routineUI.stripBlocksReminder({ verdict: "MATCH", userConfirmed: true }), false);

  // MISMATCH and UNREADABLE strictly block until confirmed after asking pharmacist
  assert.equal(routineUI.stripBlocksReminder({ verdict: "MISMATCH", userConfirmed: false }), true);
  assert.equal(routineUI.stripBlocksReminder({ verdict: "UNREADABLE", userConfirmed: false }), true);

  const guard = routineUI.canConfirmMedicineWithStrip({ name: "Dolo 650" }, { verdict: "MISMATCH", userConfirmed: false });
  assert.equal(guard.allowed, false);
  assert.match(guard.reason, /pharmacist/i);

  const guardOk = routineUI.canConfirmMedicineWithStrip({ name: "Dolo 650" }, { verdict: "MISMATCH", userConfirmed: true });
  assert.equal(guardOk.allowed, true);
});

test("Strip check and bill comparison render escaped HTML with pharmacist guidance and zero inline handlers", () => {
  const stripHtml = routineUI.renderStripCheckCardHtml({
    verdict: "UNREADABLE",
    matchedMedicine: "Dolo 650",
    strip: { name: "<img src=x onerror=alert(1)>", strength: "<b>500mg</b>", form: "tablet", expiry: "2026-01", confidence: 0.3 },
    warnings: ["<script>xss()</script>Could not read clearly"],
    userConfirmed: false,
  }, 0);
  assert.match(stripHtml, /UNREADABLE/);
  assert.match(stripHtml, /Ask your pharmacist/i);
  assert.doesNotMatch(stripHtml, /<script>|<img\s+src=x|onclick=/i);
  assert.match(stripHtml, /&lt;script&gt;xss\(\)&lt;\/script&gt;/);

  const billHtml = routineUI.renderBillComparisonCardHtml({
    warningsOnly: true,
    matched: [{ billName: "Pan 40", prescribedName: "Pan 40" }],
    substituted: [{ billName: "Calpol <script>", prescribedName: "Dolo 650", reason: "Same salt" }],
    prescribedNotBought: [{ name: "Augmentin 625", strength: "625 mg", reason: "Not found on bill" }],
    warnings: ["1 prescribed medicine not on bill"],
  });
  assert.match(billHtml, /Warnings only/i);
  assert.match(billHtml, /Prescribed but not bought/);
  assert.match(billHtml, /Possible substitutions/);
  assert.doesNotMatch(billHtml, /<script>|onclick=/i);
});

test("app.js wires strip check and bill comparison inside Records and Routine wizard", () => {
  const appJs = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(appJs, /\/api\/strip-check/);
  assert.match(appJs, /\/api\/bill-check/);
  assert.match(appJs, /stripBlocksReminder/);
  assert.match(appJs, /Compare pharmacy bill/);
});
