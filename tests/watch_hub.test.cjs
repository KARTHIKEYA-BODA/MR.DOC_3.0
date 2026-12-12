const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(rootDir, 'Mr.Doc – Health Copilot (3).html'), 'utf8');
const appSource = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf8');

function section(start, end) {
  const a = appSource.indexOf(start);
  const b = appSource.indexOf(end, a);
  assert.ok(a >= 0 && b > a, `Missing section: ${start}`);
  return appSource.slice(a, b);
}

test('HTML includes Watch button in top-bar right, 5th mobile dock tab, and #view-watch', () => {
  const topRightBlock = html.slice(html.indexOf('<div class="top-right">'), html.indexOf('</header>'));
  assert.match(topRightBlock, /id="top-watch-btn"[^>]*data-page="watch"/);

  const dockBlock = html.slice(html.indexOf('<nav class="mobile-bottom-dock"'), html.indexOf('</nav>', html.indexOf('<nav class="mobile-bottom-dock"')));
  const dockMatches = [...dockBlock.matchAll(/class="mobile-dock-item[^"]*"\s+data-dock-page="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(dockMatches, ['chat', 'records', 'timeline', 'details', 'watch']);

  assert.match(html, /id="view-watch"/);
  assert.match(html, /id="page-watch-content"/);
});

test('Watch Health Hub uses strict dash placeholders with zero fake vitals and supports metric/range switching', () => {
  const scope = vm.createContext({});
  vm.runInContext([
    section('const esc =', 'let statusTimer;'),
    section('const WATCH_UI_I18N =', 'function renderWatchPage('),
    'globalThis.api = { renderWatchMarkup, WATCH_UI_I18N };',
  ].join('\n'), scope);

  const { renderWatchMarkup } = scope.api;
  const overviewHtml = renderWatchMarkup({ lang: 'en', activeMetric: 'heart', range: 'day', mobileDetailOpen: false, infoOpen: false });

  assert.ok(overviewHtml.includes('Your health today'));
  assert.ok(overviewHtml.includes('Heart Health'));
  assert.ok(overviewHtml.includes('No reminder scheduled today'));
  assert.ok(overviewHtml.includes('No upcoming visit scheduled'));
  assert.ok(overviewHtml.includes('>Connect</button>'));

  // Brand-neutral, zero decorative icons, and zero random numbers
  for (const forbidden of ['NoiseFit', 'noisefit', 'watch-avatar', 'watch-sync-info-btn', 'watch-mini-circle', '82/100', '72 bpm', '7h 24m', '6,320', '54–92', '54-92', '58 bpm', 'Vitamin D', 'Riverside Medical']) {
    assert.equal(overviewHtml.includes(forbidden), false, `Must not contain removed/fake element: ${forbidden}`);
  }
  assert.match(overviewHtml, /class="watch-big-dash"[^>]*>-<\/div>/);
  assert.match(overviewHtml, /class="watch-submetric-val">-<\/strong>/);
  assert.match(overviewHtml, /class="watch-detail-reading">-<\/div>/);
  assert.match(overviewHtml, /class="watch-split-val">-<\/strong>/);

  const sleepWeekHtml = renderWatchMarkup({ lang: 'te', activeMetric: 'sleep', range: 'week', mobileDetailOpen: true, infoOpen: true });
  assert.ok(sleepWeekHtml.includes('data-mobile-detail="true"'));
  assert.ok(sleepWeekHtml.includes(scope.api.WATCH_UI_I18N.te.sleepTitle));
  assert.ok(sleepWeekHtml.includes('సోమ'));
  assert.ok(sleepWeekHtml.includes('watch-connect-modal-overlay'));
});
