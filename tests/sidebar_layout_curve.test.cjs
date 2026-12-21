const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "Mr.Doc – Health Copilot (3).html"), "utf8");
const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
const appJs = fs.readFileSync(path.join(root, "app.js"), "utf8");

test("HTML places unified brand lockup in top-left, keeps all sections in #drawer-nav, and keeps More (...) hidden until needed", () => {
  const burgerIds = html.match(/id="burger-btn"/g) || [];
  assert.equal(burgerIds.length, 1);
  assert.match(html, /id="top-brand-anchor"/);
  assert.match(html, /class="top-brand-copy"[\s\S]*class="brand-title">Mr\.Doc</);
  assert.doesNotMatch(html, /class="brand-sub">|mrdoc-medical-plus\.svg/);
  assert.match(html, /id="drawer-brand-anchor"/);
  assert.match(html, /class="drawer-more-sec" id="drawer-more-sec" hidden/);
  assert.match(html, /id="drawer-more-toggle"[^>]*data-guide-id="nav-more"/);
  assert.match(html, /id="drawer-more-items"/);

  const navMatch = html.match(/<div class="drawer-nav" id="drawer-nav">([\s\S]*?)<\/div>/);
  assert.ok(navMatch, "Expected #drawer-nav container");
  for (const page of ["records", "timeline", "routine", "family-records"]) {
    assert.match(navMatch[1], new RegExp(`data-page="${page}"`));
  }
  assert.match(html, /id="settings-overlay"[\s\S]*href="\/entry\/index\.html"/);
});

test("Sidebar uses crisp 24x24 icons and adaptive overflow layout", () => {
  assert.match(html, /<button[^>]*id="drawer-more-toggle"[^>]*>[\s\S]*class="nav-icon drawer-dots-icon" viewBox="0 0 24 24"/);
  assert.match(html, /data-page="records"[\s\S]*viewBox="0 0 24 24"[\s\S]*stroke-width="2"/);
  assert.match(html, /data-page="timeline"[\s\S]*viewBox="0 0 24 24"[\s\S]*stroke-width="2\.1"/);
  assert.match(appJs, /function layoutSidebarNavigation\(/);
  assert.match(appJs, /drawerMoreItems\.prepend\(lastItem\)/);
});

test("CSS connects all four frame corners smoothly with symmetric curves, unified brand lockup, and crisp 100%-zoom icons", () => {
  assert.match(css, /--shell-curve:\s*clamp\(/);
  assert.match(css, /--shell-bottom-h:\s*clamp\(/);
  assert.match(css, /--shell-right-w:\s*clamp\(/);
  assert.match(css, /body\.sidebar-persistent #app-main\s*\{[\s\S]*border-radius:\s*var\(--shell-curve\)/);
  assert.match(css, /body\.sidebar-persistent \.drawer \.nav-icon[\s\S]*width:\s*clamp\(21px,\s*3\.6dvh,\s*25px\)/);
  assert.match(css, /body\.sidebar-persistent \.top-brand-anchor\s*\{[\s\S]*display:\s*inline-flex !important/);
  assert.match(css, /body\.sidebar-persistent \.top-brand-copy \.brand-title\s*\{[\s\S]*font-weight:\s*700/);
  assert.match(css, /body\.sidebar-persistent \.drawer-header\s*\{[\s\S]*display:\s*none !important/);
  assert.match(css, /body\.sidebar-persistent\.sidebar-expanded \.drawer \.drawer-settings-btn\s*\{[\s\S]*display:\s*flex;\s*flex-direction:\s*row/);
  assert.match(css, /body\.sidebar-persistent\.sidebar-expanded \.drawer \.drawer-signout-btn\s*\{[\s\S]*display:\s*flex;\s*flex-direction:\s*row/);
  assert.match(css, /body\.sidebar-persistent\.sidebar-expanded \.drawer-profile-bottom\s*\{[\s\S]*margin-top:\s*0/);
  assert.match(css, /#drawer-chats-list \.item \.chat-select[\s\S]*background:\s*transparent/);
  assert.match(css, /@keyframes mrdoc-logo-emerge/);
  assert.match(css, /@keyframes mrdoc-flow-from-logo-x/);
  assert.match(css, /@keyframes mrdoc-flow-from-logo-y/);
  assert.match(html, /<script src="init-shell\.js"><\/script>/);
  assert.match(fs.readFileSync(path.join(root, "init-shell.js"), "utf8"), /mrdoc-shell-intro/);
});

test("Guide engine prepends More (...) tap ONLY when target has overflowed into collapsed drawer-more-sec", async () => {
  let shownTarget = null;
  let overflowed = true;
  const moreToggle = Object.assign(new EventTarget(), {
    hidden: false,
    offsetParent: {},
    getBoundingClientRect: () => ({ width: 40, height: 40 }),
    click() {
      this.dispatchEvent(new Event("click"));
    },
  });
  const bodyBtn = Object.assign(new EventTarget(), {
    hidden: false,
    offsetParent: {},
    closest: (sel) => (overflowed && sel === ".drawer-more-sec" ? { classList: { contains: () => false } } : null),
    getBoundingClientRect: () => ({ width: 200, height: 40 }),
    click() {},
  });
  const doc = new EventTarget();
  doc.body = {};
  doc.querySelector = (sel) => {
    if (sel.includes('data-guide-id="nav-routine"')) return bodyBtn;
    if (sel.includes('data-guide-id="nav-more"')) return moreToggle;
    return null;
  };
  doc.getElementById = () => null;

  const context = vm.createContext({
    document: doc,
    CSS: { escape: (x) => x },
    MutationObserver: class { observe() {} disconnect() {} },
    window: {
      MrDocGuides: {
        AUTO_CLICK_MS: 6000,
        TARGET_WAIT_MS: 3200,
        FINAL_IDLE_MS: 20000,
        GUIDES: { openRoutine: [{ targetId: "nav-routine", route: "routine", say: "Tap Routine.", final: true }] },
      },
      MrDocGuideOverlay: {
        createGuideOverlay: () => ({
          showStep({ target }) {
            shownTarget = target;
          },
          onSkip() {},
          onPause() {},
          setPaused() {},
          setPausable() {},
          setSpeaking() {},
          setHint() {},
          hide() {},
          playAutoClick: async () => {},
        }),
      },
    },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  });

  vm.runInContext(fs.readFileSync(path.join(root, "guide-engine.js"), "utf8"), context);
  const guide = context.window.MrDocGuideEngine.useGuide({
    speak: async () => {},
    stopSpeech() {},
    setExp() {},
    notifyMissing() {},
    isVoiceOverlayOpen: () => false,
    isDrawerOpenForSidebarTarget: () => true,
  });

  guide.startGuide("openRoutine");
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(shownTarget, moreToggle);
  guide.cancel();

  overflowed = false;
  shownTarget = null;
  guide.startGuide("openRoutine");
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(shownTarget, bodyBtn);
  guide.cancel();
});

test("Assistant and chat reconnect guided spotlight navigation without trapping stagebox stacking context", () => {
  assert.match(appJs, /function matchStandaloneGuideCommand\(/);
  assert.match(appJs, /if \(action\.type === "guide"\)/);
  assert.match(appJs, /if \(guideToStart && guideEngine\)/);
  assert.match(html, /id="drawer-settings-btn"[^>]*data-guide-id="nav-settings"/);
  assert.doesNotMatch(css, /body\.sidebar-persistent #app-main\s*\{[^}]*z-index:\s*2/);
});
