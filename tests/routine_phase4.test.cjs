const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const routineUI = require("../routine-ui.js");

const root = path.join(__dirname, "..");

function createMockIndexedDB() {
  const tables = new Map();
  const makeDb = () => ({
    objectStoreNames: { contains: (name) => tables.has(name) },
    createObjectStore: (name) => {
      if (!tables.has(name)) tables.set(name, new Map());
    },
    transaction(storeName) {
      const tx = { oncomplete: null, onerror: null };
      const map = tables.get(storeName);
      const fire = () => queueMicrotask(() => tx.oncomplete && tx.oncomplete());
      return {
        set oncomplete(fn) { tx.oncomplete = fn; },
        get oncomplete() { return tx.oncomplete; },
        set onerror(fn) { tx.onerror = fn; },
        objectStore() {
          return {
            clear() { map.clear(); },
            put(item) { map.set(item.id, structuredClone(item)); fire(); },
            delete(id) { map.delete(id); fire(); },
            get(id) {
              const req = { result: map.has(id) ? structuredClone(map.get(id)) : undefined, onsuccess: null, onerror: null };
              queueMicrotask(() => req.onsuccess && req.onsuccess());
              return req;
            },
            getAll() {
              const req = { result: [...map.values()].map((v) => structuredClone(v)), onsuccess: null, onerror: null };
              queueMicrotask(() => req.onsuccess && req.onsuccess());
              return req;
            },
          };
        },
      };
    },
  });

  const db = makeDb();
  return {
    open() {
      const req = { result: db, onupgradeneeded: null, onsuccess: null, onerror: null };
      queueMicrotask(() => {
        req.onupgradeneeded && req.onupgradeneeded();
        req.onsuccess && req.onsuccess();
      });
      return req;
    },
  };
}

test("Routine dashboard and spoken reminder speech support EN, HI, TE, and TA cleanly", () => {
  const sampleDose = {
    id: "dose-i18n",
    recordId: "REC-1",
    medicineName: "Dolo 650",
    strength: "650 mg",
    foodRule: "After food",
    slotLabel: "morning",
    scheduledAt: new Date().toISOString(),
    status: "due",
  };
  const sampleRec = {
    id: "REC-1",
    doctorSaid: "Drink plenty of water",
    pharmacistSaid: "Keep away from heat",
  };

  for (const [lang, expectedToken] of [
    ["en", "Medicine Routine"],
    ["hi", "दवाओं का रूटीन"],
    ["te", "మందుల దినచర్య"],
    ["ta", "மருந்து அட்டவணை"],
  ]) {
    const html = routineUI.renderRoutineDashboardHtml({
      doseEvents: [sampleDose],
      records: [sampleRec],
      nowMs: Date.now(),
      lang,
    });
    assert.ok(html.includes(expectedToken), `Expected ${lang} title in dashboard`);
    assert.doesNotMatch(html, /\b(?:parcha|percha)\b/i);

    const speech = routineUI.buildDoseSpeechText(sampleDose, sampleRec, lang);
    assert.ok(speech.includes("Dolo 650"));
    assert.ok(speech.includes("Drink plenty of water"));
  }
});

test("Offline store caches today schedule and queues minimal idempotent taken marks without medicine text", async () => {
  const store = routineUI.createOfflineStore(createMockIndexedDB());
  const todayIso = new Date().toISOString();
  const tomorrowIso = new Date(Date.now() + 2 * 86400000).toISOString();

  const cachedCount = await store.cacheTodaySchedule([
    { id: "ev-today", medicineName: "Metformin", scheduledAt: todayIso, status: "due", slotLabel: "morning" },
    { id: "ev-future", medicineName: "Metformin", scheduledAt: tomorrowIso, status: "due", slotLabel: "morning" },
  ]);
  assert.equal(cachedCount, 1);

  const readBack = await store.readTodaySchedule();
  assert.equal(readBack.length, 1);
  assert.equal(readBack[0].id, "ev-today");

  // Queue conflicting marks for the same event id -> must keep earliest timestamp & NO medicine text
  await store.queueTakenMark("ev-today", "2026-12-21T08:30:00.000Z");
  await store.queueTakenMark("ev-today", "2026-12-21T08:12:00.000Z");
  await store.queueTakenMark("ev-today", "2026-12-21T08:50:00.000Z");

  const pending = await store.listPendingTakenMarks();
  assert.equal(pending.length, 1);
  assert.deepEqual(Object.keys(pending[0]).sort(), ["id", "status", "timestamp"]);
  assert.equal(pending[0].status, "taken");
  assert.equal(pending[0].timestamp, "2026-12-21T08:12:00.000Z");

  const replayed = [];
  const flushed = await store.flushPendingTakenMarks(async (item) => {
    replayed.push(item);
  });
  assert.equal(flushed.synced, 1);
  assert.equal(flushed.remaining, 0);
  assert.equal(replayed[0].id, "ev-today");
  assert.equal(replayed[0].timestamp, "2026-12-21T08:12:00.000Z");
});

test("app.js wires online/offline queue flush and smartwatch module remains informational (no watch actions)", () => {
  const appJs = fs.readFileSync(path.join(root, "app.js"), "utf8");
  assert.match(appJs, /flushOfflineTakenQueue/);
  assert.match(appJs, /createOfflineStore/);
  assert.match(appJs, /buildDoseSpeechText/);
  assert.match(appJs, /Wearable provider sync is coming soon/);
});
