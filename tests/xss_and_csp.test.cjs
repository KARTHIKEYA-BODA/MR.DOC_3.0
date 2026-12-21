const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const mainHtml = fs.readFileSync(path.join(root, 'Mr.Doc – Health Copilot (3).html'), 'utf8');
const entryHtml = fs.readFileSync(path.join(root, 'entry', 'index.html'), 'utf8');
const hindiHtml = fs.readFileSync(path.join(root, 'entry', 'hindi-voices.html'), 'utf8');

function extractSnippet(startMarker, endMarker) {
  const start = appJs.indexOf(startMarker);
  const end = appJs.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, `Missing snippet: ${startMarker}`);
  return appJs.slice(start, end);
}

test('HTML entry pages contain no inline scripts, inline styles, or inline onclick handlers', () => {
  for (const [name, doc] of [['main', mainHtml], ['entry', entryHtml], ['hindi', hindiHtml]]) {
    assert.doesNotMatch(doc, /<script(?![^>]*\bsrc=)[^>]*>/i, `${name} HTML must not contain inline <script>`);
    assert.doesNotMatch(doc, /\son(?:click|mouseover|mouseout|load|error)\s*=/i, `${name} HTML must not contain inline event handlers`);
  }
  assert.doesNotMatch(entryHtml, /<style\b|\sstyle\s*=/i, 'entry/index.html must not contain inline <style> or style= attributes');
  assert.doesNotMatch(
    fs.readFileSync(path.join(root, 'entry', 'mrdoc-intro.js'), 'utf8'),
    /createElement\(\s*["']style["']\s*\)/i,
    'entry/mrdoc-intro.js must load external CSS instead of injecting inline <style>',
  );
  assert.doesNotMatch(appJs, /onclick="timelineFilter=/, 'app.js must not use inline onclick handlers on timeline segments');
});

test('XSS payload in record title and untrusted fields renders as plain text in timeline, profile, and records', () => {
  const payload = '"><b>test</b>';
  const escBody = extractSnippet('const esc = (value) =>', 'const objectValue');
  const timelineBody = extractSnippet('function renderTimelinePage()', '// FULL PAGE: MY HEALTH PROFILE');
  const profileBody = extractSnippet('function renderProfilePage()', 'function profileToolsHtml()');

  function makeEl() {
    const el = {
      innerHTML: '',
      listeners: {},
      querySelector() { return makeEl(); },
      querySelectorAll() { return []; },
      addEventListener(evt, fn) { (this.listeners[evt] ||= []).push(fn); },
      closest() { return null; },
      focus() {},
      setAttribute() {},
      getAttribute() { return ''; },
      classList: { add() {}, remove() {}, toggle() {} },
      style: {},
    };
    return el;
  }
  const elements = {
    '#page-timeline-content': makeEl(),
    '#page-me-content': makeEl(),
  };
  const ctx = {
    S: {
      profile: { name: 'Asha', age: '30', conditions: payload },
      records: [{
        id: 'rec-xss-1',
        title: payload,
        recordType: 'Prescription',
        facility: payload,
        doctorName: payload,
        date: '2026-12-01',
        summary: 'Summary text',
        diagnoses: [payload],
        medicines: [{ name: payload, strength: payload, frequency: '1-0-1', userVerified: true }],
        labTests: [{ test: payload, value: '120', unit: 'mg/dL', status: 'HIGH' }],
        isDemo: false,
      }],
      appointments: [],
      reminders: [],
      healthItems: [],
      curRecord: 'rec-xss-1',
      lang: 'en',
    },
    timelineFilter: 'all',
    $: (sel) => elements[sel] || makeEl(),
    isDemo: (r) => Boolean(r?.isDemo),
    personalRecords: () => ctx.S.records,
    renderLabTrendComparisons: () => '',
    renderEmptyStateHtml: () => '',
    formatTimelineDate: () => ({ dayMonth: '01 Dec', year: '2026' }),
    formatDisplayDate: (d) => String(d || ''),
    formatScheduleFreq: (f) => String(f || ''),
    dedupeConditions: (arr) => arr || [],
    isMedicineLowConfidence: () => false,
    revealMotion: () => {},
    syncTimelinePill: () => {},
    requestAnimationFrame: () => {},
    plain: (v) => String(v ?? ''),
    tr: (k) => k,
    conditionFullName: (d) => d,
    profileToolsHtml: () => '',
    wireProfileTools: () => {},
    stringValue: (v) => (v == null ? '' : String(v)),
    save: () => true,
    switchPage: () => {},
    openHealthQr: () => {},
  };
  vm.createContext(ctx);
  vm.runInContext(
    `${escBody}\n${timelineBody}\n${profileBody}\nglobalThis.renderTimelinePage = renderTimelinePage;\nglobalThis.renderProfilePage = renderProfilePage;`,
    ctx,
  );

  ctx.renderTimelinePage();
  const tlHtml = elements['#page-timeline-content'].innerHTML;
  assert.ok(tlHtml.includes('&quot;&gt;&lt;b&gt;test&lt;/b&gt;'), 'Timeline card must HTML-escape payload');
  assert.ok(!tlHtml.includes('&amp;quot;'), 'Timeline card must not double-escape payload');
  assert.ok(!tlHtml.includes('"><b>test</b>'), 'Timeline card must never contain unescaped HTML payload');
  assert.ok(!tlHtml.includes('onclick='), 'Timeline filters must not use inline onclick handlers');

  ctx.renderProfilePage();
  const profHtml = elements['#page-me-content'].innerHTML;
  assert.ok(profHtml.includes('&quot;&gt;&lt;b&gt;test&lt;/b&gt;'), 'Profile card must HTML-escape payload');
  assert.ok(!profHtml.includes('&amp;quot;'), 'Profile card must not double-escape payload');
  assert.ok(!profHtml.includes('"><b>test</b>'), 'Profile card must never contain unescaped HTML payload');

  // Verify renderRecordsPage escaping statically on critical untrusted interpolations
  assert.match(appJs, /<div class="rec-title">\$\{esc\(curR\.title \|\| curR\.recordType\)\}<\/div>/);
  assert.match(appJs, /<span class="rec-tag">\$\{esc\(curR\.recordType\)\}<\/span>/);
  assert.match(appJs, /<pre>\$\{esc\(curR\.verbatimTranscription/);

  // Legacy entry/app.js must also not retain inline onclick handlers
  const legacyEntryJs = fs.readFileSync(path.join(root, 'entry', 'app.js'), 'utf8');
  assert.doesNotMatch(legacyEntryJs, /onclick="newChat\(\)/);
});

test('URL-scheme validation rejects javascript: fileUrl and SVG data URLs, and health-data blocks prototype pollution', () => {
  const urlHelpers = extractSnippet('const isSafeRasterDataUrl = (value) =>', 'const ocrText = (v) =>');
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(
    `${urlHelpers}\nglobalThis.isSafeRasterDataUrl = isSafeRasterDataUrl;\nglobalThis.isSafeFileDownloadUrl = isSafeFileDownloadUrl;\nglobalThis.isStoredPhotoUrl = isStoredPhotoUrl;`,
    ctx,
  );
  assert.equal(ctx.isSafeFileDownloadUrl('javascript:alert(1)//'), false);
  assert.equal(ctx.isSafeFileDownloadUrl('https://evil.example/payload'), false);
  assert.equal(ctx.isSafeFileDownloadUrl('/api/files/download?fileId=abc-123'), true);
  assert.equal(ctx.isSafeRasterDataUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(ctx.isStoredPhotoUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(ctx.isStoredPhotoUrl('data:image/png;base64,iVBORw0KGgo='), true);

  const healthData = require(path.join(root, 'health-data.js'));
  const maliciousRecPayload = '{"id":"rec-1","recordType":"Lab Report","summary":"Normal","fileUrl":"javascript:alert(1)","__proto__":{"polluted":true}}';
  const b64Rec = Buffer.from(maliciousRecPayload, 'utf8').toString('base64');
  const bundle = {
    resourceType: 'Bundle',
    type: 'collection',
    identifier: { system: 'urn:mrdoc:health-backup', value: '1' },
    entry: [{
      resource: {
        resourceType: 'DocumentReference',
        content: [{ attachment: { contentType: 'application/vnd.mrdoc.record+json', data: b64Rec } }],
      },
    }],
  };
  const parsed = healthData.parseHealthFile(bundle);
  assert.equal(parsed.records.length, 1);
  assert.equal(parsed.records[0].fileUrl, undefined);
  assert.equal(({}).polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.records[0], '__proto__'), false);
});
