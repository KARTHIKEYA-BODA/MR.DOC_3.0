const test = require('node:test');
const assert = require('node:assert/strict');
const createAccountTransport = require('../account-session.js');

function fakeResponse(status, body, headers = {}) {
  const map = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: key => map.get(String(key).toLowerCase()) || null },
    async json() { return body; },
    clone() { return fakeResponse(status, body, headers); },
  };
}

test('expired CSRF triggers one refresh and retries mutation cleanly', async () => {
  const calls = [];
  const sessions = [];
  const transport = createAccountTransport({
    onSession: s => sessions.push(s),
    fetch: async (url, options = {}) => {
      calls.push({ url, headers: options.headers || {} });
      if (url === '/api/auth/session') {
        return fakeResponse(200, { authenticated: true, user: { id: 'user-1' }, csrfToken: 'csrf-new' });
      }
      if (calls.filter(c => c.url === '/api/account/data').length === 1) {
        return fakeResponse(403, { success: false, code: 'csrf_expired', error: 'This save could not be verified.' });
      }
      return fakeResponse(200, { success: true, updatedAt: '2026-11-29T10:00:00Z' }, {
        'X-CSRF-Token': 'csrf-new',
        'X-MrDoc-Account': 'user-1',
      });
    },
  });
  transport.acceptSession({ user: { id: 'user-1' }, csrfToken: 'csrf-old' });
  const res = await transport.fetch('/api/account/data', { method: 'POST', body: '{}' });
  assert.equal(res.status, 200);
  assert.equal(calls.filter(c => c.url === '/api/account/data').length, 2);
  assert.equal(calls[2].headers['X-CSRF-Token'], 'csrf-new');
  assert.equal(transport.getSession().csrfToken, 'csrf-new');
});

test('account change in another tab aborts save without overwriting the other account', async () => {
  let conflicts = 0;
  let postCount = 0;
  const transport = createAccountTransport({
    onSession: () => {},
    onConflict: () => { conflicts++; },
    fetch: async url => {
      if (url === '/api/auth/session') {
        return fakeResponse(200, { authenticated: true, user: { id: 'user-2' }, csrfToken: 'csrf-2' });
      }
      postCount++;
      return fakeResponse(403, { success: false, error: 'This save could not be verified.' });
    },
  });
  transport.acceptSession({ user: { id: 'user-1' }, csrfToken: 'csrf-1' });
  await assert.rejects(
    transport.fetch('/api/account/data', { method: 'POST', body: '{}' }),
    /account changed in another tab.*preserved/i,
  );
  assert.equal(postCount, 1);
  assert.equal(conflicts, 1);
});

test('response owned by another account immediately rejects on read', async () => {
  let conflicts = 0;
  const transport = createAccountTransport({
    onSession: () => {},
    onConflict: () => { conflicts++; },
    fetch: async () => fakeResponse(200, { success: true, data: {} }, { 'X-MrDoc-Account': 'user-other' }),
  });
  transport.acceptSession({ user: { id: 'user-1' }, csrfToken: 'csrf-1' });
  await assert.rejects(
    transport.fetch('/api/account/data'),
    /account changed in another tab/i,
  );
  assert.equal(conflicts, 1);
});

test('remote Render apiBase rewrites /api paths, sends Bearer token, and refreshes on 401', async () => {
  const store = new Map();
  const calls = [];
  const transport = createAccountTransport({
    apiBase: 'https://mrdoc-backend.onrender.com/',
    storage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, v),
      removeItem: k => store.delete(k),
    },
    onSession: () => {},
    fetch: async (url, options = {}) => {
      calls.push({ url, headers: options.headers || {}, method: options.method || 'GET' });
      if (url === 'https://mrdoc-backend.onrender.com/api/auth/refresh') {
        return fakeResponse(200, {
          success: true,
          authenticated: true,
          user: { id: 'user-1' },
          csrfToken: 'csrf-2',
          accessToken: 'tok-new',
          refreshToken: 'ref-new',
        });
      }
      if (calls.filter(c => c.url.endsWith('/api/account/data')).length === 1) {
        return fakeResponse(401, { success: false, error: 'expired' });
      }
      return fakeResponse(200, { success: true, data: {} });
    },
  });
  assert.equal(transport.apiUrl('/api/chat'), 'https://mrdoc-backend.onrender.com/api/chat');
  assert.equal(transport.apiUrl('assets/logo.png'), 'assets/logo.png');
  transport.acceptSession({ user: { id: 'user-1' }, csrfToken: 'csrf-1', accessToken: 'tok-old', refreshToken: 'ref-old' });
  const res = await transport.fetch('/api/account/data', { method: 'POST', body: '{}' });
  assert.equal(res.status, 200);
  assert.equal(calls[0].headers.Authorization, 'Bearer tok-old');
  assert.equal(calls[0].headers['X-MrDoc-Client'], 'capacitor');
  assert.equal(calls[2].headers.Authorization, 'Bearer tok-new');
  assert.equal(store.get('mrdoc_bearer_token'), 'tok-new');
  transport.acceptSession(null);
  assert.equal(store.has('mrdoc_bearer_token'), false);
});

test('remote /api/auth/session refreshes expired Bearer token when refresh token is stored', async () => {
  const store = new Map([
    ['mrdoc_bearer_token', 'tok-expired'],
    ['mrdoc_refresh_token', 'ref-valid'],
  ]);
  const calls = [];
  const transport = createAccountTransport({
    apiBase: 'https://mrdoc-backend.onrender.com',
    storage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, v),
      removeItem: k => store.delete(k),
    },
    onSession: () => {},
    fetch: async (url) => {
      calls.push(url);
      if (url === 'https://mrdoc-backend.onrender.com/api/auth/session') {
        return fakeResponse(200, { authenticated: false });
      }
      if (url === 'https://mrdoc-backend.onrender.com/api/auth/refresh') {
        return fakeResponse(200, {
          success: true,
          authenticated: true,
          user: { id: 'user-1', email: 'u@example.com' },
          csrfToken: 'csrf-ref',
          accessToken: 'tok-fresh',
          refreshToken: 'ref-fresh',
        });
      }
      throw new Error('unexpected url ' + url);
    },
  });
  const res = await transport.fetch('/api/auth/session');
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.authenticated, true);
  assert.equal(body.accessToken, 'tok-fresh');
  assert.equal(store.get('mrdoc_bearer_token'), 'tok-fresh');
  assert.equal(store.get('mrdoc_refresh_token'), 'ref-fresh');
  assert.deepEqual(calls, [
    'https://mrdoc-backend.onrender.com/api/auth/session',
    'https://mrdoc-backend.onrender.com/api/auth/refresh',
  ]);
});

test('claude proxy route sends CSRF and account isolation headers', async () => {
  const sent = [];
  const transport = createAccountTransport({
    onSession: () => {},
    fetch: async (url, options = {}) => {
      sent.push({ url, headers: options.headers || {}, credentials: options.credentials });
      return fakeResponse(200, { success: true, text: 'ok' }, {
        'X-CSRF-Token': 'csrf-1',
        'X-MrDoc-Account': 'user-1',
      });
    },
  });
  transport.acceptSession({ user: { id: 'user-1' }, csrfToken: 'csrf-1' });
  const res = await transport.fetch('/api/claude/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'Hello' }),
  });
  assert.equal(res.status, 200);
  assert.equal(sent[0].credentials, 'same-origin');
  assert.equal(sent[0].headers['X-CSRF-Token'], 'csrf-1');
  assert.equal(sent[0].headers['X-MrDoc-Account'], 'user-1');
});
