const test = require("node:test");
const assert = require("node:assert/strict");
const { build } = require("../entry/prescription-demo");

test("a sample uses only the current account name in its patient details", () => {
  const ram = build("  Ram  Tej ");
  const maya = build("Maya Patel");

  assert.equal(ram.shortName, "Ram");
  assert.equal(ram.title, "Sample prescription for Ram Tej");
  assert.deepEqual(ram.sourceDetails[0], ["Patient", "Ram Tej"]);
  assert.deepEqual(maya.sourceDetails[0], ["Patient", "Maya Patel"]);
  assert.doesNotMatch(JSON.stringify(maya), /Ram Tej|Rahul Sharma|R\. K\. Sharma|991-93383783/);
  assert.equal(build("").shortName, "");
});

test("the explanation distinguishes completed treatment and missing medicine details", () => {
  const demo = build("Ram Tej");
  const notes = Object.fromEntries(demo.sections);

  assert.match(notes["What was done at the clinic"], /tetanus injection given/);
  assert.match(notes["Medicines as written"], /Zerodol-P.+strength left blank/);
  assert.match(notes["Medicines as written"], /mupirocin.+duration blank/);
  assert.match(notes["Wound care and follow-up"], /review after two days/);

  assert.ok(Array.isArray(demo.beats) && demo.beats.length >= 4 && demo.beats.length <= 6);
  for (const beat of demo.beats) {
    assert.ok(beat.id && beat.title && Array.isArray(beat.lines) && beat.lines.length >= 2 && beat.speech);
    assert.doesNotMatch(JSON.stringify(beat), /Rahul Sharma|R\. K\. Sharma|991-93383783/);
  }
});

test("sample view, read-along word underline, bottom-right companion, consent choice, interruption cue, and streamlined tour are wired cleanly", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const html = fs.readFileSync(path.join(__dirname, "../Mr.Doc – Health Copilot (3).html"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "../styles.css"), "utf8");
  const app = fs.readFileSync(path.join(__dirname, "../app.js"), "utf8");
  const floatingDoc = fs.readFileSync(path.join(__dirname, "../entry/floating-doctor.js"), "utf8");
  const floatingCss = fs.readFileSync(path.join(__dirname, "../entry/floating-doctor.css"), "utf8");
  const registry = fs.readFileSync(path.join(__dirname, "../guides-registry.js"), "utf8");

  assert.match(html, /id="listen-prescription-demo"/);
  assert.match(html, /id="prescription-demo-choice"/);
  assert.match(html, /id="demo-choice-summary"/);
  assert.match(html, /id="demo-choice-full"/);
  assert.doesNotMatch(html, /id="demo-choice-ask"/);
  assert.match(html, /id="upload-confirm-overlay"/);
  assert.match(html, /id="analysis-cancel-btn"/);
  assert.match(html, /floating-doctor\.js\?v=20261130d/);
  assert.match(html, /app\.js\?v=[\w-]+/);
  assert.doesNotMatch(html, /id="prescription-demo-speaker"/);
  assert.doesNotMatch(css, /body:has\(#view-prescription-demo\.active\)\s*\.mda\s*\{\s*display:\s*none/);
  assert.match(css, /\.demo-line-label/);
  assert.match(css, /\.demo-word::after/);
  assert.match(css, /\.demo-word\.is-spoken-word::after/);
  assert.match(css, /\.m\.a > p strong, \.m\.a > ul strong[\s\S]*border-bottom:\s*2px solid/);
  assert.match(floatingCss, /\.mda\s*\{\s*position:fixed;\s*left:auto;\s*right:16px;\s*bottom:16px/);
  assert.doesNotMatch(floatingCss, /\.mda\.mda-guiding\s+\.mda-voice-btn\s*\{\s*display:\s*none/);
  assert.match(floatingDoc, /targetInsideSelf/);
  assert.match(floatingDoc, /if\(!landing && typeof window\.MrDocStartVoiceChat==='function'\)\{openVoiceFromAssistant\(\);return;\}/);
  assert.match(floatingDoc, /setVoiceState\(/);
  assert.match(floatingDoc, /voiceBtn\.classList\.toggle\('is-stop'/);
  assert.match(floatingDoc, /data-guide-id="mda-voice-btn"/);
  assert.match(registry, /askReportDoubt:/);
  assert.match(app, /\.\.\.\(window\.MrDocAssistant \|\| \{\}\)/);
  assert.match(app, /const navPage = page === "prescription-demo" \? "records" : page;/);
  assert.match(app, /function interruptAndListen\(/);
  assert.match(app, /nav\.offsetTop \+ nav\.offsetHeight > settingsEl\.offsetTop - 4/);
  assert.match(app, /open-records-prescription-demo/);
  assert.match(app, /setActiveDemoWord/);
  assert.match(app, /I see you have interrupted\. What can I do for you\?/);
  assert.match(app, /activeSamplePrescription:/);
  assert.match(app, /confirmUploadFile/);
  assert.doesNotMatch(app, /<span>Mr\.Doc is thinking…<\/span>/);
  assert.match(app, /<span class="thinking-phase-label">\$\{esc\(phases\[0\]\)\}<\/span>/);
  assert.match(app, /const isTouring = document\.body\.classList\.contains\("touring"\);/);

  const stepsMatch = app.match(/const STEPS = \[([\s\S]*?)\n\s*\];/);
  assert.ok(stepsMatch, "Expected tour STEPS array in app.js");
  const stepTitles = stepsMatch[1].match(/title:\s*"/g) || [];
  assert.ok(stepTitles.length >= 5 && stepTitles.length <= 8, `Expected 5-8 streamlined steps, got ${stepTitles.length}`);
});

test("prescription card view avoids switchPage recursion and localizes chat summary & translation status", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const root = path.join(__dirname, "..");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "Mr.Doc – Health Copilot (3).html"), "utf8");
  assert.match(app, /else if \(activePage === "prescription-demo" && prescriptionDemo && !options\.skipPrescriptionDom\) populatePrescriptionCardDom\(prescriptionDemo\);/);
  assert.match(app, /switchPage\("prescription-demo",\s*\{\s*skipPrescriptionDom:\s*true\b/);
  assert.doesNotMatch(app, /else if \(activePage === "prescription-demo" && prescriptionDemo\) renderPrescriptionCardView/);
  assert.match(app, /ui\.viewFullRecord \|\| "View full record"/);
  assert.match(app, /isRecordFullyTranslated/);
  assert.match(app, /translateSingleRecord/);
  assert.match(app, /demo-med-row/);
  assert.match(app, /demo-review-badge/);
  assert.match(app, /demo-card-head/);
  assert.match(app, /ask-prescription-doubt/);
  assert.match(html, /id="prescription-demo-translating"/);
  assert.match(html, /class="demo-header-card"/);
  assert.match(html, /id="ask-prescription-doubt"[^>]*data-mobile-guide-id="mda-voice-btn"/);
});
