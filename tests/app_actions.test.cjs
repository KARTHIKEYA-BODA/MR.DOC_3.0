const test = require('node:test');
const assert = require('node:assert/strict');
const { create } = require('../app-actions.js');
function setup(initial = {}, persists = true) {
  const state = { appointments: [], profile: { name: 'Example', age: '65' }, familyMembers: [], records: [], reminders: [], healthItems: [], ...initial };
  let writes = 0, serial = 0;
  const actions = create({ getState: () => state, persist: () => { writes++; return persists; },
    uuid: () => 'id-' + (++serial), now: () => new Date(2026, 10, 29, 10),
    replaceState: previous => { Object.keys(state).forEach(key => delete state[key]); Object.assign(state, previous); } });
  return { state, actions, writes: () => writes };
}
const visit = { date: '2026-11-30', time: '16:17', tests: 'Blood test', reminderMinutes: 120 };
test('appointment save preserves exact minutes without requiring clinic or reason', () => {
  const h = setup(); const result = h.actions.commit('appointment', visit);
  assert.equal(result.ok, true); assert.equal(h.state.appointments[0].time, '16:17'); assert.equal(h.state.appointments[0].reminderMinutes, 120);
});
test('one confirmation cannot create duplicate appointments when repeated', () => {
  const h = setup(); h.actions.commit('appointment', visit, { operationId: 'draft-1' });
  const again = h.actions.commit('appointment', visit, { operationId: 'draft-1' });
  assert.equal(again.status, 'already_saved'); assert.equal(h.state.appointments.length, 1); assert.equal(h.writes(), 1);
});
test('failed persistence restores all state and leaves the operation retryable', () => {
  const h = setup({}, false), before = JSON.stringify(h.state);
  assert.equal(h.actions.commit('appointment', visit, { operationId: 'draft-1' }).ok, false);
  assert.equal(JSON.stringify(h.state), before);
});
test('invalid dates, times and old appointments never persist', () => {
  for (const patch of [{ date: '2026-02-30' }, { date: '2026-11-28' }, { time: '25:00' }]) {
    const h = setup(); assert.equal(h.actions.commit('appointment', { ...visit, ...patch }).ok, false); assert.equal(h.writes(), 0);
  }
});
test('profile changes preserve unspecified details and reject unsupported properties', () => {
  const h = setup(); assert.equal(h.actions.commit('profile', { changes: { age: '66' } }).ok, true);
  assert.equal(h.state.profile.name, 'Example'); assert.equal(h.state.profile.age, '66');
  assert.equal(h.actions.commit('profile', { changes: { role: 'admin' } }).ok, false);
});
test('family updates retain reports and never silently replace another member', () => {
  const member = { id: 'mother', relation: 'mother', name: 'Example Mother', records: [{ id: 'report' }] };
  const h = setup({ familyMembers: [member] });
  assert.equal(h.actions.commit('family_member', { id: 'mother', relation: 'mother', name: 'Updated Mother' }).ok, true);
  assert.equal(h.state.familyMembers[0].records[0].id, 'report');
  assert.equal(h.actions.commit('family_member', { relation: 'mother', name: 'Another Mother' }).ok, false);
});
test('family medicine reminders require the same confirmed source as personal reminders', () => {
  const record = { id: 'family-report', medicinesConfirmed: true, medicines: [{ name: 'Example medicine', userVerified: true, needsReview: false }] };
  const h = setup({ familyMembers: [{ id: 'mother', records: [record] }] });
  assert.equal(h.actions.commit('reminder', { kind: 'medicine', recordId: record.id, medicineIndex: 0, time: '08:17', days: [1, 4] }).ok, true);
  record.medicines[0].needsReview = true;
  assert.equal(h.actions.commit('reminder', { recordId: record.id, medicineIndex: 0, time: '09:00' }).ok, false);
});
test('undo preserves conversation changes and refuses to overwrite later domain edits', () => {
  const h = setup({ chats: [{ id: 'chat', msgs: [] }] });
  const first = h.actions.commit('profile', { changes: { age: '66' } });
  h.state.chats[0].msgs.push({ text: 'New message' });
  assert.equal(h.actions.undo(first.undoToken).ok, true); assert.equal(h.state.profile.age, '65'); assert.equal(h.state.chats[0].msgs.length, 1);
  const second = h.actions.commit('profile', { changes: { age: '67' } });
  h.actions.commit('profile', { changes: { age: '68' } });
  assert.equal(h.actions.undo(second.undoToken).ok, false); assert.equal(h.state.profile.age, '68');
});
test('delete action refuses execution unless userConfirmed is explicitly true', () => {
  const h = setup({ records: [{ id: 'rec-1', title: 'Report 1' }] });
  const denied = h.actions.commit('delete', { target: 'record', id: 'rec-1' });
  assert.equal(denied.ok, false);
  assert.equal(h.state.records.length, 1);
  assert.equal(h.writes(), 0);
  const confirmed = h.actions.commit('delete', { target: 'record', id: 'rec-1' }, { userConfirmed: true });
  assert.equal(confirmed.ok, true);
  assert.equal(h.state.records.length, 0);
});
