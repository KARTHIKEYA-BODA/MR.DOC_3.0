const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'Mr.Doc – Health Copilot (3).html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');

test('old standalone Stop speech / Stop request, stage voice bar, and Listen buttons are removed and Settings houses voice controls', () => {
  assert.doesNotMatch(html, /id="stop-speech"/);
  assert.doesNotMatch(html, /id="stop-request"/);
  assert.doesNotMatch(html, /id="stage-voice-bar"/);
  assert.doesNotMatch(app, /msg-listen-btn/);
  assert.doesNotMatch(app, /attachVoiceFooter/);
  assert.match(html, /id="go"[^>]*data-mode="send"/);
  assert.match(html, /id="drawer-settings-btn"/);
  assert.match(html, /id="settings-overlay"/);
  assert.match(html, /id="settings-voice-toggle"/);
  assert.match(html, /id="settings-voice-style"/);
  assert.match(html, /id="settings-voice-energy"/);
  assert.match(html, /id="settings-voice-pace"/);
  assert.match(html, /id="settings-voice-preview"/);
  assert.match(css, /#go\.send\[data-mode="stop-speech"\]/);
  assert.match(css, /#go\.send\[data-mode="stop-request"\]/);
  assert.match(css, /\.settings-dialog/);
});

test('getActionButtonMode transitions between send, stop-request, and stop-speech cleanly', () => {
  const start = app.indexOf('function getActionButtonMode()');
  const end = app.indexOf('function updateSpeechUI()', start);
  assert.ok(start > 0 && end > start);

  let busy = false;
  let speechActive = false;
  let ttsPending = false;
  let inputVal = '';
  const ctx = vm.createContext({
    $: (sel) => (sel === '#inp' ? { value: inputVal } : null),
  });
  vm.runInContext(
    `let busy = false, speechActive = false, ttsPending = false;
     ${app.slice(start, end)}
     globalThis.setFlags = (b, s, p, v) => { busy = b; speechActive = s; ttsPending = p; globalThis.setInput(v); };
     globalThis.mode = getActionButtonMode;`,
    ctx,
  );
  ctx.setInput = (v) => { inputVal = v; };

  assert.equal(ctx.mode(), 'send');
  ctx.setFlags(true, false, false, '');
  assert.equal(ctx.mode(), 'stop-request');
  ctx.setFlags(false, true, false, '');
  assert.equal(ctx.mode(), 'stop-speech');
  ctx.setFlags(false, false, true, '');
  assert.equal(ctx.mode(), 'stop-speech');
  ctx.setFlags(false, true, false, 'hello');
  assert.equal(ctx.mode(), 'send');
});

test('character speak animation only activates when audio playback starts, not while TTS is still loading', () => {
  const start = app.indexOf('function speakText(');
  const end = app.indexOf('function playBase64Audio(', start);
  const body = app.slice(start, end);

  const pendingIdx = body.indexOf('ttsPending = !audio');
  const activateDefIdx = body.indexOf('function activateSpeakPose()');
  const mrdocSpeakIdx = body.indexOf('window.MrDocStage?.speak(text)');
  const onPlayingIdx = body.indexOf('el.onplaying = activateSpeakPose');
  const uttStartIdx = body.indexOf('utterance.onstart = activateSpeakPose');

  assert.ok(pendingIdx > 0);
  assert.ok(activateDefIdx > pendingIdx);
  assert.ok(mrdocSpeakIdx > activateDefIdx, 'MrDocStage.speak must live inside activateSpeakPose');
  assert.ok(onPlayingIdx > activateDefIdx, 'audio.onplaying must trigger activateSpeakPose');
  assert.ok(uttStartIdx > activateDefIdx, 'utterance.onstart must trigger activateSpeakPose');
});

test('live send appends bubbles smoothly and streams formatted assistant text instead of wiping #msgs', () => {
  const start = app.indexOf('async function send(text, options = {})');
  const end = app.indexOf('// Event Listeners & Setup', start);
  const sendBody = app.slice(start, end);

  assert.doesNotMatch(sendBody, /renderChat\(\)/, 'send() must not nuke #msgs via renderChat()');
  assert.match(sendBody, /showThinkingBubble\(\)/);
  assert.match(sendBody, /streamAssistantReplyToBubble\(/);
  assert.match(app, /function streamAssistantReplyToBubble\(/);
});
