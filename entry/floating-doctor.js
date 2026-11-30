(() => {
  "use strict";
  const landing = !!document.getElementById("copilot-intro");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const style = document.createElement("style");
  style.textContent = `
  .mda { position:fixed; left:auto; right:16px; bottom:16px; z-index:1195000; color:#173a50; font:14px/1.45 system-ui,sans-serif; }
  body.touring:not(:has(#view-chat.active)) .mda,
  body.guide-active:not(:has(#view-chat.active)) .mda,
  body:has(#analysis-overlay:not([hidden])) .mda,
  body:has(#upload-confirm-overlay:not([hidden])) .mda { z-index:1200010 !important; }

  .mda * { box-sizing:border-box; } .mda [hidden] { display:none!important; }
  .mda-launcher { position:relative; display:flex; align-items:center; width:212px; height:59px; border:1px solid #b9ddec; border-radius:18px; padding:0 82px 0 46px; background:linear-gradient(135deg,#e7f7ff,#c3eafa); color:#174960; box-shadow:0 9px 28px rgba(21,76,103,.19); cursor:pointer; text-align:left; font:inherit; touch-action:none; user-select:none; -webkit-user-select:none; transition:border-color .2s ease,box-shadow .2s ease,background .2s ease; }
  .mda.sleeping .mda-launcher { padding-left:12px; }
  .mda-voice-btn { position:absolute; left:9px; bottom:13px; z-index:3; display:grid; place-items:center; width:32px; height:32px; padding:0; border:1px solid #a9d5ea; border-radius:50%; background:rgba(255,255,255,.94); color:#166c85; box-shadow:0 2px 8px rgba(21,76,103,.14); cursor:pointer; transition:transform .16s ease,background-color .18s ease,color .18s ease,border-color .18s ease; }
  .mda-voice-btn:hover { transform:scale(1.07); background:#fff; color:#0f766e; }
  .mda-voice-btn.is-stop { border-color:#155e96; background:linear-gradient(135deg,#1769aa,#125688); color:#fff; border-radius:11px; box-shadow:0 4px 12px rgba(23,105,170,.28); }
  .mda-voice-btn.is-stop:hover { background:linear-gradient(135deg,#1c78c2,#15649e); color:#fff; }
  .mda-voice-btn svg, .mda-form-mic svg { width:15px; height:15px; display:block; }
  .mda-voice-btn.is-stop svg { width:13px; height:13px; fill:currentColor; }
  .mda.sleeping .mda-voice-btn { display:none; }
  .mda-form-mic { flex:none; display:grid; place-items:center; width:34px; height:34px; padding:0 !important; border:1px solid #cce3ed !important; border-radius:10px !important; background:#f2f9fc !important; color:#1c6682 !important; }
  .mda-form-mic:hover { background:#e3f3fa !important; color:#0f766e !important; }
  .mda-launcher:hover { background:linear-gradient(135deg,#f1fbff,#bde5f8); } .mda-launcher:focus-visible,.mda button:focus-visible,.mda input:focus-visible { outline:3px solid #268ac0; outline-offset:2px; }
  .mda-title { font-size:13px; font-weight:750; line-height:1.25; min-width:0; } .mda-title small { display:block; color:#527789; font-size:11px; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .mda-character { width:90px; height:131px; position:absolute; right:0; bottom:0; pointer-events:none; filter:drop-shadow(0 3px 3px rgba(26,66,86,.16)); transition:transform .6s ease,opacity .5s ease; }
  .mda-character img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; pointer-events:none; }
  .mda-body-pose { clip-path:inset(45% 0 0 0); }
  .mda-head-pose { clip-path:inset(0 0 55% 0); transform-origin:49% 45%; transform:rotate(var(--head-angle,0deg)); transition:transform .18s ease-out; }
  .mda-launcher { overflow:visible; } .mda.sleeping .mda-launcher { overflow:hidden; }
  .mda.sleeping .mda-character { transform:translateY(110%); opacity:0; }
  .mda.sleeping .mda-title { padding-right:0; }

  /* The home/chat screen uses the main character and chat controls. */
  body:not(.onboarding-active):not(.auth-active):has(#view-chat.active) .mda { display:none; }
  .mda-tip, .mda-panel { max-width:calc(100vw - 32px); }
  body.mda-home-wake #sb { visibility:hidden; }
  .mda-tip { position:absolute; bottom:125px; left:auto; right:0; width:230px; padding:13px 31px 13px 15px; border:1px solid #d6eaf2; border-radius:15px; background:#fff; box-shadow:0 10px 30px rgba(22,68,90,.15); font-size:12px; }
  .mda-tip:after { content:""; position:absolute; bottom:-8px; left:auto; right:35px; width:14px; height:14px; background:#fff; border-right:1px solid #d6eaf2; border-bottom:1px solid #d6eaf2; transform:rotate(45deg); }
  .mda-tip strong { display:block; margin-bottom:3px; font-size:13px; } .mda-tip-close { position:absolute; right:7px; top:5px; border:0; background:none; color:#567988; cursor:pointer; font-size:18px; line-height:1; }
  .mda-panel { position:absolute; bottom:125px; left:auto; right:0; width:min(340px,calc(100vw - 24px)); height:min(480px,calc(100dvh - 160px)); min-height:280px; display:flex; flex-direction:column; overflow:hidden; border:1px solid #cfe4ee; border-radius:19px; background:#fff; box-shadow:0 18px 50px rgba(22,68,90,.23); }
  .mda-head { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:13px 15px; background:linear-gradient(135deg,#dff5ff,#bce6fa); color:#17445a; }
  .mda-head strong { display:block; font-size:14px; } .mda-head small { display:block; font-size:11px; color:#52788b; }
  .mda-close { flex:none; border:0; border-radius:50%; width:30px; height:30px; background:rgba(255,255,255,.65); color:#315c71; font-size:21px; line-height:1; cursor:pointer; }
  .mda-body { flex:1; min-height:0; overflow-y:auto; padding:14px; background:#f6fafc; }
  .mda-msg { max-width:94%; width:fit-content; margin:0 0 9px; padding:9px 11px; border-radius:13px 13px 13px 4px; background:#fff; border:1px solid #e1edf2; color:#294b5d; white-space:pre-wrap; overflow-wrap:anywhere; font-size:12px; }
  .mda-msg.user { margin-left:auto; border-radius:13px 13px 4px 13px; background:#d9f0fc; border-color:#c5e5f4; }
  .mda-actions { display:flex; flex-wrap:wrap; gap:6px; padding:0 14px 11px; background:#f6fafc; }
  .mda-actions button { padding:6px 9px; border:1px solid #cce4ee; border-radius:999px; background:#fff; color:#27637f; cursor:pointer; font-size:11px; }
  .mda-form { display:flex; align-items:center; gap:6px; padding:10px; border-top:1px solid #e2edf2; }
  .mda-form input { min-width:0; flex:1; border:1px solid #d6e6ed; border-radius:12px; padding:9px 10px; color:#173a50; font:12px system-ui,sans-serif; }
  .mda-form button { border:0; border-radius:11px; padding:9px 12px; background:#54aee0; color:#fff; font-size:12px; font-weight:700; cursor:pointer; } .mda-form button:disabled { opacity:.55; cursor:wait; }
  .mda-note { padding:0 12px 9px; color:#6e8997; font-size:10px; line-height:1.3; }
  
  body:has(.mda) .ob-orbit img { visibility:hidden; }
  @media(max-width:600px) {  .mda-launcher { width:188px; height:52px; padding-left:40px; } .mda.sleeping .mda-launcher { width:174px; padding-left:12px; } .mda-voice-btn { left:6px; bottom:10px; width:29px; height:29px; } .mda-character { width:78px;height:113px; } body.sidebar-persistent .mda-panel { width:min(340px,calc(100vw - 32px)); } .mda-panel { height:min(420px,calc(100dvh - 140px)); bottom:110px; } .mda-tip { bottom:110px; width:min(220px,calc(100vw - 32px)); } }
  .mda.grabbed .mda-head-pose { transform:rotate(var(--head-angle,0deg)) translateY(-1px); }
  .mda.grabbed .mda-launcher { cursor:grabbing; }
  .mda.mda-guiding .mda-tip { pointer-events:none; }
  .mda.mda-guiding .mda-tip-close { display:none; }
  .mda.mda-on-left .mda-tip { left:0; right:auto; }
  .mda.mda-on-left .mda-tip:after { left:35px; right:auto; }
  .mda-guide-meta { display:inline-block; margin-bottom:5px; padding:2px 8px; border-radius:999px; background:#e6f6fb; font-size:10.5px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:#157a8c; white-space:nowrap; }
  .mda.mda-speaking .mda-character { animation:mda-guide-talk .42s ease-in-out infinite alternate; }
  .mda.mda-speaking-voice .mda-launcher { border-color:#5ba9d6; box-shadow:0 10px 30px rgba(23,105,170,.24); }
  @keyframes mda-guide-talk { from { transform:translateY(0); } to { transform:translateY(-3px); } }
  .mda-typing:after { content:'▍'; color:#4baddc; animation:mda-caret .65s steps(1) infinite; }
  @keyframes mda-caret { 50% {opacity:0;} }
  @media print { .mda { display:none!important; } } @media(prefers-reduced-motion:reduce) { .mda-character { animation:none!important; } }
  `;
  document.head.append(style);
  const micSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/></svg>`;
  const stopSvg = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="3" width="10" height="10" rx="2.5"/></svg>`;
  const root = document.createElement("aside"); root.className = "mda"; root.setAttribute("aria-label", "Mr.Doc assistant");
  root.innerHTML = `<div class="mda-tip" hidden><button class="mda-tip-close" type="button" aria-label="Dismiss tip">×</button><div class="mda-guide-meta" hidden></div><strong></strong><span class="mda-tip-body"></span></div>
    <section class="mda-panel" aria-label="Mr.Doc assistant chat" hidden><header class="mda-head"><div><strong>Mr.Doc assistant</strong><small>Here to help you find your way</small></div><button class="mda-close" type="button" aria-label="Close assistant">×</button></header><div class="mda-body" aria-live="polite" aria-relevant="additions"></div><div class="mda-actions" aria-label="Quick actions"></div><form class="mda-form"><input aria-label="Ask Mr.Doc" placeholder="Ask a question..." maxlength="2000" autocomplete="off"><button class="mda-form-mic" type="button" title="Voice chat with Mr.Doc" aria-label="Start voice chat">${micSvg}</button><button type="submit">Send</button></form><div class="mda-note">General guidance, not a diagnosis. Questions go to the configured AI provider.</div></section>
    <button class="mda-voice-btn" data-guide-id="mda-voice-btn" type="button" title="Voice chat with Mr.Doc" aria-label="Start voice chat with Mr.Doc">${micSvg}</button>
    <button class="mda-launcher" type="button" aria-label="Open Mr.Doc assistant" aria-expanded="false"><span class="mda-title">Ask Mr.Doc<small>How can I help?</small></span><span class="mda-character" aria-hidden="true"><img class="mda-body-pose" src="/entry/assets/assistant/idle.png" alt="" draggable="false"><img class="mda-head-pose" src="/entry/assets/assistant/idle.png" alt="" draggable="false"></span></button>`;
  document.body.append(root);
  const tip=root.querySelector('.mda-tip'), tipMeta=root.querySelector('.mda-guide-meta'), tipBody=root.querySelector('.mda-tip-body'), panel=root.querySelector('.mda-panel'), launcher=root.querySelector('.mda-launcher'), feed=root.querySelector('.mda-body'), actions=root.querySelector('.mda-actions'), form=root.querySelector('.mda-form'), input=form.querySelector('input'), send=form.querySelector('button[type="submit"]'), voiceBtn=root.querySelector('.mda-voice-btn'), formMic=root.querySelector('.mda-form-mic');
  let stopVoiceHandler = null;
  const openVoiceFromAssistant=()=>{ if(stopVoiceHandler){ stopVoiceHandler(); return; } if(typeof window.MrDocStartVoiceChat!=='function') return; closePanel(); tip.hidden=true; const interrupted = Boolean(window.MrDocIsSpeaking?.()); window.MrDocStartVoiceChat({ interrupted }); };
  if(landing){ voiceBtn.hidden=true; formMic.hidden=true; } else { voiceBtn.addEventListener('click',e=>{e.stopPropagation();openVoiceFromAssistant();}); formMic.addEventListener('click',openVoiceFromAssistant); }
  let tipTimer, lastTip=0, pending=false, moved=false, dragging=false, resetTimer, frame, typeTimer, guiding=false;
  const character=root.querySelector('.mda-character');
  let wakeTimer;
  function sleepMode() { return screenKey==='video'||screenKey==='chat'; }
  function sleep() { root.classList.add('sleeping'); document.body.classList.remove('mda-home-wake'); root.querySelector('.mda-title').innerHTML='Tap to wake me up<small>I’m here with you</small>'; launcher.setAttribute('aria-label','Wake Mr.Doc'); }
  function wake() {
    if(screenKey==='video') { showTip('I’m still here.','Enjoy the introduction. I’ll be ready to help on the next page.',true); return; }
    clearTimeout(wakeTimer); document.body.classList.add('mda-home-wake'); root.classList.remove('sleeping'); root.querySelector('.mda-title').innerHTML='I’m right here<small>With you on every page</small>';
    showTip('Right here with you.','I’ll rest here while you use the main chat. You can wake me any time.',true);
    wakeTimer=setTimeout(()=>{tip.hidden=true;sleep();},6000);
  }
  let screenKey='', tipVersion=0;
  function typeText(el,text,done) {
    const version=++tipVersion; clearTimeout(typeTimer); el.textContent=''; el.classList.add('mda-typing');
    if(reduced.matches) { el.textContent=text; el.classList.remove('mda-typing'); done?.(); return; }
    let i=0;
    function next() { if(version!==tipVersion) return; el.textContent=text.slice(0,++i); if(i<text.length) typeTimer=setTimeout(next,/[,.!?]/.test(text[i-1])?190:26); else {el.classList.remove('mda-typing'); done?.();} }
    next();
  }
  function hidden() { return !!document.querySelector('.entry-video-screen,#view-chat.active'); }
  function homePosition() { return {x:Math.max(16,innerWidth-root.offsetWidth-16),y:innerHeight-root.offsetHeight-16}; }
  function moveTo(x,y,walk=false,done) {
    cancelAnimationFrame(frame); const rect=root.getBoundingClientRect(), start=performance.now(), duration=reduced.matches?0:620;
    root.style.right='auto'; root.style.bottom='auto'; 
    function step(now) { const t=duration?Math.min(1,(now-start)/duration):1, ease=1-Math.pow(1-t,3); root.style.left=`${rect.left+(x-rect.left)*ease}px`; root.style.top=`${rect.top+(y-rect.top)*ease}px`; if(t<1) frame=requestAnimationFrame(step); else {root.classList.remove('walking'); done?.();} }
    frame=requestAnimationFrame(step);
  }
  function goHome() { const p=homePosition(); moveTo(p.x,p.y,true,()=>{root.style.removeProperty('left');root.style.removeProperty('top');root.style.removeProperty('right');root.style.removeProperty('bottom');}); }
  function cancelMotion() { cancelAnimationFrame(frame); clearTimeout(resetTimer); root.classList.remove('walking'); }

  const history = [];
  const guides = {
    chat:['Need a hand?', 'Ask a health question, or upload a report in the main chat.'],
    records:['Your medical records', 'Upload or open a report here, and review the extracted details.'],
    appointments:['Planning a visit?', 'Keep appointment details together here.'],
    timeline:['Your health timeline', 'Explore your dated records and tracked results here.'],
    'prescription-demo':['Practice sample prescription', 'Tap any section to read along with voice, or tap my mic below to ask any doubts about this prescription.'],
    body:['Full body check', 'Explore areas noted in your health records.'],
    details:['Health details', 'See report findings and your progress notes here.'],
    'family-records':['Family records', 'Keep family members’ health records organized separately.'],
    me:['Your profile', 'Review or update your personal health details here.'],
    guide:['Health guidance', 'Find guidance for using Mr.Doc here.']
  };
  function currentPage() { return document.querySelector('.page-view.active')?.id.replace(/^view-/,'') || 'chat'; }
  function showTip(title, text, force=false) {
    if (guiding) return;
    if ((hidden() && !force) || !panel.hidden || dragging || (!force && Date.now()-lastTip<8000)) return;
    lastTip=Date.now(); tipBody.textContent=''; tip.hidden=false;
    clearTimeout(tipTimer); typeText(tip.querySelector('strong'),title,()=>typeText(tipBody,text,()=>{tipTimer=setTimeout(()=>{tip.hidden=true},8500);}));
  }
  function appendMessage(text, who='assistant') { const el=document.createElement('div'); el.className='mda-msg '+who; el.textContent=text; feed.append(el); feed.scrollTop=feed.scrollHeight; return el; }
  function addAction(label, handler) { const b=document.createElement('button'); b.type='button'; b.textContent=label; b.onclick=handler; actions.append(b); }
  function openPanel() { renderSharedMessages(); cancelMotion(); goHome(); tip.hidden=true; panel.hidden=false; launcher.setAttribute('aria-expanded','true'); input.focus(); }
  function closePanel() { panel.hidden=true; launcher.setAttribute('aria-expanded','false'); launcher.focus(); }
  function navigate(page) { closePanel(); document.querySelector(`.nav-item[data-page="${page}"]`)?.click(); }
  appendMessage(landing ? 'Hi! I can help you explore Mr.Doc. Ask me a question or use Get Started when you are ready.' : 'Hi! I can help you find your way around Mr.Doc or answer a question.');
  if (landing) addAction('Get Started',()=>{ closePanel(); document.getElementById('start-intro')?.click(); });
  else { addAction('Medical records',()=>navigate('records')); addAction('Appointments',()=>navigate('appointments')); addAction('Health timeline',()=>navigate('timeline')); }
  launcher.addEventListener('pointerdown', event => {
    if(event.button!==0) return;
    cancelMotion(); panel.hidden=true; launcher.setAttribute('aria-expanded','false');
    const rect=root.getBoundingClientRect();
    dragging={x:event.clientX,y:event.clientY,left:rect.left,top:rect.top}; moved=false;
    if(sleepMode()) { dragging=false; return; }
    root.classList.add('grabbed');
    launcher.setPointerCapture(event.pointerId);
  });
  launcher.addEventListener('pointermove', event => {
    if(!dragging) return;
    const dx=event.clientX-dragging.x,dy=event.clientY-dragging.y;
    root.style.setProperty('--head-angle',`${Math.max(-7,Math.min(7,dx*.06))}deg`);
    if(Math.hypot(dx,dy)<5&&!moved) return;
    moved=true; tip.hidden=true; root.style.right='auto'; root.style.bottom='auto';
    root.style.left=`${Math.max(0,Math.min(innerWidth-root.offsetWidth,dragging.left+dx))}px`;
    root.style.top=`${Math.max(65,Math.min(innerHeight-root.offsetHeight,dragging.top+dy))}px`;
  });
  function endDrag(event) {
    if(!dragging) return;
    dragging=false; root.classList.remove('grabbed');
    if(event?.pointerId!==undefined && launcher.hasPointerCapture(event.pointerId)) launcher.releasePointerCapture(event.pointerId);
    if(moved) resetTimer=setTimeout(goHome,1800);
  }
  launcher.addEventListener('pointerup',endDrag); launcher.addEventListener('pointercancel',endDrag);
  launcher.addEventListener('click',()=>{if(moved){moved=false;return;}if(sleepMode()){wake();return;}if(!landing && typeof window.MrDocStartVoiceChat==='function'){openVoiceFromAssistant();return;}panel.hidden?openPanel():closePanel();});
  window.addEventListener('resize',()=>{cancelMotion();goHome();});
  document.addEventListener('pointermove',event=>{
    if(dragging||reduced.matches||root.classList.contains('sleeping')) return;
    const rect=character.getBoundingClientRect(), center=rect.left+rect.width/2;
    root.style.setProperty('--head-angle',`${Math.max(-6,Math.min(6,(event.clientX-center)/100))}deg`);
  },{passive:true});
  root.querySelector('.mda-close').onclick=closePanel; root.querySelector('.mda-tip-close').onclick=()=>{tip.hidden=true; clearTimeout(tipTimer)};
  root.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!panel.hidden){ e.preventDefault(); closePanel(); }});
  function renderSharedMessages() {
    if (landing || !window.MrDocAssistant || pending) return;
    const messages = window.MrDocAssistant.getMessages();
    feed.replaceChildren();
    if (!messages.length) {
      appendMessage('Hi! I can help you find your way around Mr.Doc or answer a question.');
      return;
    }
    messages.slice(-20).forEach(message => appendMessage(message.text, message.role === "user" ? "user" : "assistant"));
  }
  window.addEventListener("mrdoc:conversation-updated", renderSharedMessages);
  window.addEventListener("mrdoc:assistant-busy", event => { send.disabled = pending || Boolean(event.detail); });
  form.addEventListener('submit', async event => {
    event.preventDefault(); const question = input.value.trim();
    if (!question || pending || window.MrDocAssistant?.isBusy()) return;
    appendMessage(question, 'user'); input.value = ''; pending = true; send.disabled = true;
    const waiting = appendMessage('Thinking…');
    try {
      if (!landing) {
        if (!window.MrDocAssistant) throw new Error("The workspace assistant is still connecting. Please try again in a moment.");
        const result = await window.MrDocAssistant.send(question, { source: 'helper', speak: false });
        waiting.textContent = result?.reply || 'Your request was stopped. Existing drafts are preserved.';
      } else {
        const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          prompt: `The user is on the MR.DOC welcome page. Explain health-app features and how to get started, in the language of their message. This welcome conversation has no access to account records and cannot execute app actions. Ask them to choose Get Started for account tasks.\n${history.slice(-6).map(item => item.role + ': ' + item.text).join('\n')}\nUser: ${question}`,
          language: 'en', voice: false, allowGuide: false,
        }) });
        const result = await response.json(); if (!response.ok || !result.text) throw new Error(result.error || 'Unable to get a response.');
        waiting.textContent = result.text; history.push({ role: 'User', text: question }, { role: 'Assistant', text: result.text });
      }
    } catch (error) { waiting.textContent = error.message || 'The assistant is unavailable. Please try again.'; }
    finally { pending = false; send.disabled = Boolean(window.MrDocAssistant?.isBusy()); renderSharedMessages(); feed.scrollTop = feed.scrollHeight; }
  });
  if (!landing) {
    document.addEventListener('click',event=>{ const nav=event.target.closest('[data-page]'); if(!nav || root.contains(nav) || guiding) return; const guide=guides[nav.dataset.page]; if(guide) setTimeout(()=>{ if(!guiding) showTip(...guide); },350); });
  }
  function syncScreen() {
    if(guiding) return;
    const key=document.querySelector('.entry-video-screen')?'video':document.body.classList.contains('onboarding-active')?'setup':document.body.classList.contains('auth-active')?'auth':landing?'welcome':currentPage();
    if(key===screenKey) return; screenKey=key; cancelMotion(); root.style.removeProperty('left'); root.style.removeProperty('top'); root.style.removeProperty('right'); root.style.removeProperty('bottom');
    if(key==='video'||key==='chat') { tip.hidden=true; panel.hidden=true; launcher.setAttribute('aria-expanded','false'); clearTimeout(typeTimer); sleep(); return; }
    clearTimeout(wakeTimer); document.body.classList.remove('mda-home-wake'); root.classList.remove('sleeping'); root.querySelector('.mda-title').innerHTML=landing?'Ask Mr.Doc<small>How can I help?</small>':'Ask Mr.Doc<small>Tap to speak</small>'; launcher.setAttribute('aria-label',landing?'Open Mr.Doc assistant':'Talk to Mr.Doc');
    const guide= key==='auth'?['Need a hand signing in?','Sign in with your email or Google, or continue as Guest to set up your profile.']:key==='setup'?['At your pace.','Share the details you know. You can skip optional fields or choose Do this later.']:key==='welcome'?['Hi, I’m Mr.Doc!','I’m here to help you explore. Tap me to ask a question, or drag me to move me.']:guides[key];
    if(guide) setTimeout(()=>{if(screenKey===key && !guiding)showTip(...guide,true)},600);
  }
  const screenObserver=new MutationObserver(syncScreen);
  screenObserver.observe(document.body,{attributes:true,attributeFilter:['class'],childList:true});
  document.querySelectorAll('.page-view').forEach(view=>screenObserver.observe(view,{attributes:true,attributeFilter:['class']}));
  syncScreen();

  window.MrDocAssistant = {
    startGuideVisual({ text, stepLabel = "", hint = "", targetRect = null } = {}) {
      guiding = true;
      clearTimeout(wakeTimer);
      clearTimeout(tipTimer);
      cancelMotion();
      panel.hidden = true;
      launcher.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('mda-home-wake');
      root.classList.add('mda-guiding');
      root.classList.remove('sleeping');
      root.querySelector('.mda-title').innerHTML = 'Mr.Doc<small>Guiding you</small>';

      const selfRect = root.getBoundingClientRect();
      const targetInsideSelf = Boolean(
        targetRect &&
        targetRect.left >= selfRect.left - 8 &&
        targetRect.right <= selfRect.right + 8 &&
        targetRect.top >= selfRect.top - 8 &&
        targetRect.bottom <= selfRect.bottom + 8
      );
      if (targetRect && !targetInsideSelf) {
        const dock = homePosition();
        const overlapsHome = targetRect.right > dock.x && targetRect.left < dock.x + root.offsetWidth + 24 && targetRect.bottom > dock.y - 160;
        const leftSide = root.classList.contains('mda-on-left');
        if (overlapsHome && !leftSide) {
          root.classList.add('mda-on-left');
          const x = Math.min(document.body.classList.contains('sidebar-persistent') ? 94 : 16, Math.max(16,innerWidth-root.offsetWidth-16));
          const y = innerHeight - root.offsetHeight - 16;
          moveTo(x, y, true);
        } else if (!overlapsHome && leftSide) {
          root.classList.remove('mda-on-left');
          goHome();
        }
        const charRect = character.getBoundingClientRect();
        const cx = charRect.left + charRect.width / 2;
        const tx = targetRect.left + targetRect.width / 2;
        root.style.setProperty('--head-angle', `${Math.max(-7, Math.min(7, (tx - cx) * 0.015))}deg`);
      } else if (targetInsideSelf) {
        root.style.setProperty('--head-angle', '-5deg');
      }

      tipMeta.hidden = !stepLabel;
      tipMeta.textContent = stepLabel || '';
      tip.querySelector('strong').textContent = '';
      tipBody.textContent = '';
      if (text && !targetInsideSelf) {
        tip.hidden = false;
        typeText(tipBody, text);
      } else {
        tip.hidden = true;
      }
    },
    updateGuideMeta(stepLabel = "") {
      if (!guiding) return;
      tipMeta.hidden = !stepLabel;
      tipMeta.textContent = stepLabel || '';
    },
    setGuideSpeaking(speaking) {
      root.classList.toggle('mda-speaking', Boolean(speaking));
    },
    flowToTarget(targetEl) {
      if (!targetEl || guiding || dragging || !panel.hidden || hidden()) return;
      const r = targetEl.getBoundingClientRect?.();
      if (!r || !r.width || !r.height) return;
      const charRect = character.getBoundingClientRect();
      const cx = charRect.left + charRect.width / 2;
      const tx = r.left + r.width / 2;
      root.style.setProperty('--head-angle', `${Math.max(-7, Math.min(7, (tx - cx) * 0.015))}deg`);
    },
    flowHome() {
      root.style.removeProperty('--head-angle');
    },
    setVoiceState({ speaking = false, label = "", onStop = null } = {}) {
      stopVoiceHandler = speaking ? onStop : null;
      voiceBtn.classList.toggle('is-stop', Boolean(speaking));
      voiceBtn.innerHTML = speaking ? stopSvg : micSvg;
      voiceBtn.title = speaking ? 'Stop voice & interrupt' : 'Voice chat with Mr.Doc';
      voiceBtn.setAttribute('aria-label', speaking ? 'Stop voice and ask Mr.Doc' : 'Start voice chat with Mr.Doc');
      root.classList.toggle('mda-speaking-voice', Boolean(speaking));
      root.classList.toggle('mda-speaking', Boolean(speaking) || guiding);
      if (!guiding) {
        const titleEl = root.querySelector('.mda-title');
        if (titleEl) {
          titleEl.innerHTML = speaking
            ? `Explaining…<small>${(label || 'Tap square to interrupt').replace(/[<>&]/g, '')}</small>`
            : (landing ? 'Ask Mr.Doc<small>How can I help?</small>' : 'Ask Mr.Doc<small>Tap to speak</small>');
        }
      }
    },
    getGuideAnchor() {
      const charRect = character.getBoundingClientRect();
      const onLeftHalf = charRect.left + charRect.width / 2 < innerWidth / 2;
      return {
        x: onLeftHalf ? charRect.right - 8 : charRect.left + 8,
        y: charRect.top + charRect.height * 0.45,
      };
    },
    stopGuideVisual() {
      if (!guiding) return;
      guiding = false;
      clearTimeout(typeTimer);
      clearTimeout(tipTimer);
      cancelMotion();
      root.classList.remove('mda-guiding', 'mda-speaking', 'mda-on-left', 'mda-on-right');
      root.style.removeProperty('--head-angle');
      tipMeta.hidden = true;
      tip.hidden = true;
      root.style.removeProperty('left');
      root.style.removeProperty('top');
      root.style.removeProperty('right');
      root.style.removeProperty('bottom');
      screenKey = '';
      syncScreen();
    },
  };
})();
