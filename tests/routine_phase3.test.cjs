const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const routineUI = require("../routine-ui.js");

const root = path.join(__dirname, "..");

test("Appointment prep attaches last prescription, verbatim notes, and 7-day adherence summary", () => {
  const now = Date.now();
  const prep = routineUI.buildAppointmentRoutinePrep(
    [
      {
        id: "R1",
        title: "Cardiology Follow-up",
        date: "2026-12-18",
        medicines: [{ name: "Telma 40", strength: "40 mg", frequency: "Morning" }],
        doctorSaid: "Check BP every Sunday morning",
        pharmacistSaid: "Take at the same time daily",
      },
    ],
    [
      { id: "d1", medicineName: "Telma 40", scheduledAt: new Date(now - 24 * 3600 * 1000).toISOString(), status: "taken" },
      { id: "d2", medicineName: "Telma 40", scheduledAt: new Date(now - 3 * 3600 * 1000).toISOString(), status: "due" },
    ],
    now,
    120,
  );

  assert.equal(prep.hasRecord, true);
  assert.equal(prep.recordTitle, "Cardiology Follow-up");
  assert.equal(prep.doctorSaid, "Check BP every Sunday morning");
  assert.equal(prep.pharmacistSaid, "Take at the same time daily");
  assert.equal(prep.adherence7d.taken, 1);
  assert.equal(prep.adherence7d.missed, 1);
  assert.equal(prep.adherence7d.ratePercent, 50);

  const prepHtml = routineUI.renderAppointmentRoutinePrepHtml(prep);
  assert.match(prepHtml, /Last prescription &amp; visit prep/);
  assert.match(prepHtml, /Check BP every Sunday morning/);
  assert.match(prepHtml, /1 taken, 1 missed/);
});

test("Family circle panel and missed-dose alerts escape untrusted fields and wire 30s polling", () => {
  assert.equal(routineUI.FAMILY_POLL_INTERVAL_MS, 30000);

  const panelHtml = routineUI.renderFamilyCirclePanelHtml({
    signedIn: true,
    latestInvite: { inviteCode: "A7K9M2PQ" },
    overview: {
      group: { id: "g1", name: "Boda Family", isOwner: true },
      members: [
        { userId: "u1", displayName: "Owner", role: "owner", isSelf: true },
        { userId: "u2", displayName: "<script>Dad</script>", role: "member", isSelf: false },
      ],
      sharedDoses: [
        { id: "d1", displayName: "Dad", medicineName: "Pan 40", slotLabel: "morning", scheduledAt: "2026-12-21T08:00:00Z", status: "missed" },
      ],
      alerts: [
        { id: "d1", displayName: "Dad", medicineName: "Pan 40", scheduledAt: "2026-12-21T08:00:00Z" },
      ],
    },
  });

  assert.match(panelHtml, /A7K9M2PQ/);
  assert.match(panelHtml, /id="family-invite-qr"/);
  assert.match(panelHtml, /id="family-join-code-error"/);
  assert.match(panelHtml, /Revoke access/);
  assert.match(panelHtml, /Gentle check-in/);
  assert.doesNotMatch(panelHtml, /<script>|onclick=|style=/i);
  assert.match(panelHtml, /&lt;script&gt;Dad&lt;\/script&gt;/);

  const html = fs.readFileSync(path.join(root, "Mr.Doc – Health Copilot (3).html"), "utf8");
  const appJs = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.doesNotMatch(html, /menu-my-family/);
  assert.doesNotMatch(appJs, /id="add-record-btn"|id="family-records-setup"|Set up family profiles/);
  assert.match(appJs, /renderQrToCanvas/);
  assert.match(appJs, /data-family-name-error/);
  assert.match(appJs, /\/api\/family\/circle/);
  assert.match(appJs, /\/api\/family\/invite/);
  assert.match(appJs, /\/api\/family\/join/);
  assert.match(appJs, /\/api\/family\/revoke/);
  assert.match(appJs, /FAMILY_POLL_INTERVAL_MS \|\| 30000/);
});
