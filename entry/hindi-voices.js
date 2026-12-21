const tabs = document.querySelectorAll('.test-tab');
const slots = document.querySelectorAll('.audio-slot');
const allAudio = () => Array.from(document.querySelectorAll('audio'));
document.addEventListener('play', (e) => {
  allAudio().forEach((a) => { if (a !== e.target && !a.paused) a.pause(); });
}, true);
tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const id = tab.dataset.test;
    tabs.forEach((t) => t.classList.toggle('active', t === tab));
    allAudio().forEach((a) => { if (!a.paused) a.pause(); });
    slots.forEach((s) => { s.hidden = s.dataset.testSlot !== id; });
  });
});
document.getElementById('live-play')?.addEventListener('click', async () => {
  const btn = document.getElementById('live-play');
  const status = document.getElementById('live-status');
  const audioEl = document.getElementById('live-audio');
  const text = document.getElementById('live-text').value.trim();
  const voiceStyle = document.getElementById('live-style').value;
  if (!text) return;
  btn.disabled = true;
  status.textContent = 'Generating voice...';
  try {
    const res = await (window.MrDocAccount?.fetch || fetch)('/api/tts', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language: 'hi', voiceStyle }),
    });
    const data = await res.json();
    if (!res.ok || !data.audio) throw new Error(data.error || 'Could not generate audio.');
    audioEl.src = 'data:audio/wav;base64,' + data.audio;
    audioEl.hidden = false;
    await audioEl.play();
    status.textContent = 'Playing (' + (data.provider || 'sarvam') + ')';
  } catch (err) {
    status.textContent = err.message || 'Live test requires opening via http://localhost:8000';
  } finally {
    btn.disabled = false;
  }
});
