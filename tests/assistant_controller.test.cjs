const test = require('node:test'), assert = require('node:assert/strict');
const { create, normalizeState } = require('../assistant-controller.js');
const plan = { version: 1, reply: '', actions: [{ type: 'navigate', values: { page: 'records' } }, { type: 'prepare_draft', draftId: 'draft-1', values: {} }],
  state: { drafts: [{ id: 'draft-1', type: 'appointment', values: { date: '2026-11-30' }, missing: ['time'] }], replyLanguage: 'te-IN' } };
function setup(overrides = {}) {
  const executed = [], states = [], requests = [];
  const controller = create({ getContext: () => ({ conversationId: 'chat-1', guest: true }), isCurrent: () => true,
    request: async payload => { requests.push(payload); return payload.phase === 'report' ? { reply: 'Report opened. Appointment draft needs a time; it is not saved.' } : structuredClone(plan); },
    setState: state => states.push(state), execute: async action => { executed.push(action.type); return { status: action.type === 'prepare_draft' ? 'needs_details' : 'opened', message: action.type }; }, ...overrides });
  return { controller, executed, states, requests };
}
test('compound requests execute every action in order and report actual outcomes', async () => {
  const h = setup(); const result = await h.controller.turn('naa report chupinchu, repu appointment kuda');
  assert.deepEqual(h.executed, ['navigate', 'prepare_draft']); assert.equal(h.states[0].drafts[0].values.date, '2026-11-30');
  assert.equal(h.requests[1].outcomes[1].status, 'needs_details'); assert.match(result.reply, /not saved/);
});
test('failed narration never reruns completed UI actions', async () => {
  const h = setup({ request: async payload => { if (payload.phase === 'report') throw new Error('offline'); return structuredClone(plan); } });
  const result = await h.controller.turn('open my report'); assert.equal(h.executed.length, 2); assert.match(result.reply, /navigate/);
});
test('one failed action is reported while independent work can finish', async () => {
  const h = setup({ execute: async action => { if (action.type === 'navigate') throw new Error('View unavailable'); return { status: 'needs_review', message: 'Draft ready; not saved.' }; } });
  const result = await h.controller.turn('do both'); assert.deepEqual(result.outcomes.map(item => item.status), ['failed', 'needs_review']);
});
test('changing chats during a provider call prevents stale actions and draft updates', async () => {
  let current = true;
  const h = setup({ request: async () => { current = false; return structuredClone(plan); }, isCurrent: () => current });
  await assert.rejects(h.controller.turn('open reports'), { name: 'AbortError' }); assert.equal(h.executed.length, 0); assert.equal(h.states.length, 0);
});
test('cancelled requests cannot execute or publish a returned plan', async () => {
  const abort = new AbortController();
  const h = setup({ request: async () => { abort.abort(); return structuredClone(plan); } });
  await assert.rejects(h.controller.turn('open reports', { signal: abort.signal }), { name: 'AbortError' }); assert.equal(h.executed.length, 0);
});
test('draft normalization preserves pending details and isolates caller objects', () => {
  const source = structuredClone(plan.state), state = normalizeState(source);
  source.drafts[0].values.date = '2099-01-01'; assert.equal(state.drafts[0].values.date, '2026-11-30');
  assert.equal(normalizeState({ drafts: [{ id: 'bad', type: 'execute_code', values: {} }] }).drafts.length, 0);
});
test('drafts survive storage reload round-trip with replyLanguage and pending details', () => {
  const saved = JSON.stringify({
    drafts: [{ id: 'draft-reload', type: 'reminder', values: { kind: 'medicine', recordId: 'r1', medicineIndex: 0, time: '08:15' }, missing: [], issues: [] }],
    replyLanguage: 'te-IN',
  });
  const restored = normalizeState(JSON.parse(saved));
  assert.equal(restored.drafts.length, 1);
  assert.equal(restored.drafts[0].id, 'draft-reload');
  assert.equal(restored.drafts[0].values.time, '08:15');
  assert.equal(restored.replyLanguage, 'te-IN');
});
