const test = require('node:test');
const assert = require('node:assert/strict');
const createHealthConnect = require('../health-connect.js');

test('MrDocHealthConnect builds dashed placeholders when disconnected and live metrics when synced', () => {
  const hc = createHealthConnect({ getPlugin: () => null });
  const emptyMetrics = hc.buildDashboardMetrics(null, false);
  assert.equal(emptyMetrics.length, 8);
  assert.ok(emptyMetrics.every((m) => m.value === '—' && m.hasData === false));

  const nowIso = new Date().toISOString();
  const normalized = hc.normalizeWatchData({
    syncedAt: nowIso,
    sources: ['Google Fit', 'Google Fit', 'Samsung Health'],
    heartRate: { bpm: 72.4, minBpm: 54, maxBpm: 94, timestamp: nowIso, source: 'Samsung Health' },
    restingHeartRate: { bpm: 58 },
    steps: { count: 6320, date: nowIso.slice(0, 10) },
    spo2: { percent: 98.4 },
    sleep: { minutes: 444, stages: { deep: 85, rem: 95, light: 264 } },
    calories: { activeKcal: 310, totalKcal: 1790 },
    distance: { km: 4.527 },
    bloodPressure: { systolic: 118, diastolic: 76 },
  });

  assert.deepEqual(normalized.sources, ['Google Fit', 'Samsung Health']);
  assert.equal(normalized.heartRate.bpm, 72);
  assert.equal(normalized.spo2.percent, 98.4);
  assert.equal(normalized.distance.km, 4.53);

  const liveMetrics = hc.buildDashboardMetrics(normalized, true);
  const byId = Object.fromEntries(liveMetrics.map((m) => [m.id, m]));
  assert.equal(byId.heartRate.value, '72');
  assert.equal(byId.restingHeartRate.value, '58');
  assert.equal(byId.steps.value, '6,320');
  assert.equal(byId.spo2.value, '98.4');
  assert.equal(byId.sleep.value, '7h 24m');
  assert.equal(byId.calories.value, '310');
  assert.equal(byId.distance.value, '4.53');
  assert.equal(byId.bloodPressure.value, '118/76');
});

test('MrDocHealthConnect syncs via native plugin and checks delta changes tokens cleanly', async () => {
  let dashboardCalls = 0;
  let changeCalls = 0;
  const mockPlugin = {
    async checkAvailability() { return { status: 'available' }; },
    async checkPermissions() { return { granted: true, grantedCount: 9, totalCount: 9 }; },
    async readDashboardData() {
      dashboardCalls += 1;
      return {
        syncedAt: new Date().toISOString(),
        changesToken: `tok-${dashboardCalls}`,
        sources: ['Samsung Health'],
        heartRate: { bpm: 60 + dashboardCalls },
      };
    },
    async checkChanges({ token }) {
      changeCalls += 1;
      return changeCalls === 1
        ? { hasChanges: false, nextToken: token }
        : { hasChanges: true, nextToken: 'tok-updated' };
    },
  };

  const hc = createHealthConnect({ getPlugin: () => mockPlugin });
  assert.equal(hc.isAvailable(), true);
  const st = await hc.checkStatus();
  assert.equal(st.granted, true);
  assert.equal(st.status, 'connected');

  const initial = await hc.syncNow();
  assert.equal(initial.heartRate.bpm, 61);

  const noChange = await hc.pollChangesIfAny();
  assert.equal(noChange, null);
  assert.equal(dashboardCalls, 1);

  const updated = await hc.pollChangesIfAny();
  assert.equal(updated.heartRate.bpm, 62);
  assert.equal(dashboardCalls, 2);
});
