const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "Mr.Doc – Health Copilot (3).html"), "utf8");
const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
const appJs = fs.readFileSync(path.join(root, "app.js"), "utf8");

test("Mobile shell includes full-width 4-tab bottom dock without Body Check and deduplicates mobile drawer items", () => {
  assert.match(html, /id="mobile-bottom-dock"[^>]*aria-label="Quick navigation"/);
  for (const page of ["chat", "records", "timeline", "routine"]) {
    assert.match(html, new RegExp(`data-dock-page="${page}"`));
  }
  assert.doesNotMatch(html, /data-dock-page="body"|id="view-body"|data-guide-id="nav-body"|body3d\.js/);
  assert.doesNotMatch(html, /mrdoc-medical-plus\.svg|HEALTH COPILOT/);
  assert.match(html, /data-dock-page="chat"[\s\S]*?<span class="mobile-dock-label">Home<\/span>/);
  assert.match(html, /data-dock-page="routine"[\s\S]*?<span class="mobile-dock-label">Routine<\/span>/);
  const dockHandler = appJs.match(/document\.querySelectorAll\("#mobile-bottom-dock \.mobile-dock-item"\)[\s\S]*?\}\);/);
  assert.ok(dockHandler, "Expected mobile-bottom-dock click handler");
  assert.doesNotMatch(dockHandler[0], /newChat\(\)/);
  assert.match(html, /id="mobile-drawer-extras"/);
  for (const act of ["guide", "appointments", "qr", "tutorial"]) {
    assert.match(html, new RegExp(`data-mobile-action="${act}"`));
  }
  for (const lang of ["en", "hi", "te", "ta"]) {
    assert.match(html, new RegExp(`data-mobile-lang="${lang}"`));
  }
});

test("Mobile CSS and JS preserve typography, 44px targets, hidden mobile foot, drawer dedup, and unified components", () => {
  assert.match(html, /<script src="init-shell\.js"><\/script>/);
  assert.match(fs.readFileSync(path.join(root, "init-shell.js"), "utf8"), /matchMedia\("\(min-width: 768px\)"\)/);
  assert.match(appJs, /matchMedia\("\(min-width: 768px\)"\)/);
  assert.match(css, /@media \(max-width: 767px\)/);
  assert.match(css, /letter-spacing:\s*normal !important;\s*word-spacing:\s*normal !important/);
  assert.match(css, /\.top-left > #new\s*\{[\s\S]*display:\s*inline-grid !important/);
  assert.match(css, /\.top-brand-anchor\s*\{[\s\S]*display:\s*inline-flex !important;/);
  assert.match(css, /\.top-brand-anchor \.brand-title\s*\{[\s\S]*display:\s*inline !important;/);
  assert.doesNotMatch(css, /body\.mobile-input-focused\s+\.mobile-bottom-dock/);
  assert.match(css, /#view-chat \.foot\s*\{\s*display:\s*none !important;\s*\}/);
  assert.match(css, /\.drawer \.drawer-nav > \[data-page="records"\],[\s\S]*?\[data-page="routine"\]\s*\{\s*display:\s*none !important;\s*\}/);
  assert.match(css, /body:not\(\.chat-has-messages\) #view-chat \.stagebox\s*\{[\s\S]*opacity:\s*1 !important;[\s\S]*filter:\s*none !important/);
  assert.match(css, /\.drawer \.drawer-nav\s*\{\s*order:\s*2;/);
  assert.match(css, /\.drawer \.drawer-chats-sec\s*\{\s*order:\s*3;/);
  assert.match(css, /\.timeline-segmented-bar\s*\{[\s\S]*flex-wrap:\s*nowrap !important/);
  assert.match(css, /\.mobile-bottom-dock\s*\{[\s\S]*justify-content:\s*space-evenly;[\s\S]*max-width:\s*none;/);
  assert.match(css, /\.mobile-dock-item\.on\s*\{/);
  assert.match(css, /#view-chat \.bar \.mr-input\s*\{[^}]*font-size:\s*16px/);
  assert.match(css, /\.page-view\.active\.page-view-entering/);
  assert.match(css, /\.chat-marker--separator/);
  assert.match(css, /\.chat-trace/);
  assert.match(css, /\.m-actions/);
  assert.match(css, /\.m-action-btn/);
  assert.match(css, /\.ui-attachment--uploading/);
  assert.match(css, /\.ui-empty/);
  assert.match(css, /\.ui-field\[data-invalid="true"\]/);
  assert.match(css, /@media \(hover: hover\) and \(min-width: 768px\)\s*\{\s*\[data-tooltip\]/);
  assert.match(appJs, /page-view-entering/);
  assert.match(appJs, /chat-has-messages/);
  assert.match(appJs, /mobile-input-focused/);
  assert.match(appJs, /class="med-detail-list"/);
  assert.match(appJs, /function appendChatMarker/);
  assert.match(appJs, /function attachAssistantExtras/);
  assert.match(appJs, /function renderEmptyStateHtml/);
  assert.match(appJs, /ui-date-presets/);
  const guideEngineJs = fs.readFileSync(path.join(root, "guide-engine.js"), "utf8");
  assert.match(guideEngineJs, /data-mobile-guide-id=/);
  assert.match(guideEngineJs, /"health-qr-overlay"/);
  assert.match(appJs, /alertAt\.getFullYear\(\)/);
  assert.doesNotMatch(appJs, /alertAt\.toISOString\(\)\.slice\(0,\s*10\)/);
  assert.doesNotMatch(appJs, /if\s*\(record\.medicinesConfirmed\)\s*record\.medicines\.forEach/);
});
