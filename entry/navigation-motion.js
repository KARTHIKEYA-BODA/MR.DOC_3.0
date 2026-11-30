// Shared button-origin reveals for navigation. Form saves and file pickers stay immediate.
(() => {
  'use strict';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  let replaying = false, active = null;
  function origin(button) {
    if(button && Number.isFinite(button.x) && Number.isFinite(button.y))return button;
    if(!button)return {x:innerWidth/2,y:innerHeight/2};
    const box = button.getBoundingClientRect();
    return {x:box.left+box.width/2,y:box.top+box.height/2};
  }
  async function run(trigger, update) {
    const point=origin(trigger);
    if(reduced() || !document.startViewTransition)return update();
    active?.skipTransition();
    root.classList.add('navigation-revealing');
    let invoked=false, result;
    const apply=async()=>{if(invoked)return;invoked=true;result=await update();};
    let transition;
    try{transition=document.startViewTransition(apply);}catch(_){root.classList.remove('navigation-revealing');return update();}
    active=transition;reveal(transition,point);
    await transition.updateCallbackDone;
    await transition.finished.catch(()=>{});
    return result;
  }
  let departing=false;
  async function go(url, trigger, color='#f4f7fb') {
    if(departing)return;
    departing=true;
    const point=origin(trigger);
    try{sessionStorage.setItem('mrdoc-navigation-origin',JSON.stringify({...point,at:Date.now()}));}catch(_){}
    if(!reduced()){
      const cover=document.createElement('div');
      cover.className='navigation-departure';
      cover.style.background=color;
      document.body.append(cover);
      const radius=Math.hypot(Math.max(point.x,innerWidth-point.x),Math.max(point.y,innerHeight-point.y));
      try{await cover.animate({clipPath:[`circle(0px at ${point.x}px ${point.y}px)`,`circle(${radius}px at ${point.x}px ${point.y}px)`]},{duration:700,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'}).finished;}catch(_){}
    }
    location.assign(url);
  }
  window.MrDocNavigationMotion={run,go,origin};
  addEventListener('pageshow', event => {
    if(!event.persisted)return;
    departing=false;
    document.querySelectorAll('.navigation-departure').forEach(cover=>cover.remove());
  });
  function reveal(transition, point) {
    const radius = Math.hypot(Math.max(point.x, innerWidth-point.x), Math.max(point.y, innerHeight-point.y));
    transition.ready.then(() => root.animate(
      {clipPath:[`circle(0px at ${point.x}px ${point.y}px)`,`circle(${radius}px at ${point.x}px ${point.y}px)`]},
      {duration:700,easing:'cubic-bezier(.22,1,.36,1)',pseudoElement:'::view-transition-new(root)'}
    )).catch(() => {});
    transition.finished.finally(() => { if(active===transition){active=null;root.classList.remove('navigation-revealing');} }).catch(() => {});
  }
  const destinations = '[data-page], [data-go], [data-go-health], [data-profile-qr], #top-qr-btn, #health-qr-reports, #top-appointments-btn, #btn-back-chat, #reminders-button, #settings-button, #top-tutorial-btn, #new-chat, #sidebar-toggle, #finish-prescription-demo, #open-records-prescription-demo, #demo-choice-summary, #demo-choice-full, .mrdoc-instant-start-btn, .ob-primary, .ob-back, .open-auth-btn, [data-trigger="start-intro"], #start-intro, #intro-tutorial-btn, #auth-back, #auth-guest-btn, .a2ui-btn, .a2ui-quick-chip, .btn-primary, .btn-sec, .btn-pri, .settings-seg-btn, [data-anatomy-view], [data-lang], [data-record-healed]';
  document.addEventListener('click', event => {
    if(replaying || event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || reduced())return;
    if(event.target.closest?.('label[for], input, select, textarea, [data-no-motion], .ob-pill, .ob-option-card, .ob-lang-card, #file-inp, #file-take, #rec-up, #rec-take, #ob-import, #browse-record, #take-record, [aria-label*="Close"], .settings-close'))return;
    const button = event.target.closest?.(destinations);
    if(button && button.type==='submit')return;
    const link = event.target.closest?.('a[href]');
    if(link && link.origin===location.origin && link.pathname!==location.pathname && !link.target && !link.hasAttribute('download')) {
      // Native same-origin document transitions also cover the app's Get Started link.
      try{sessionStorage.setItem('mrdoc-navigation-origin',JSON.stringify({...origin(link),at:Date.now()}));}catch(_){}
      return;
    }
    if(!button || button.disabled || button.dataset.motionManaged==='true' || !document.startViewTransition)return;
    event.preventDefault();event.stopImmediatePropagation();
    active?.skipTransition();
    root.classList.add('navigation-revealing');
    const point=origin(button);
    let invoked=false;
    const apply=()=>{if(invoked)return;invoked=true;replaying=true;try{button.click();}finally{replaying=false;}};
    try{active=document.startViewTransition(apply);reveal(active,point);}catch(_){root.classList.remove('navigation-revealing');apply();}
  },true);
  addEventListener('pagereveal', event => {
    if(!event.viewTransition || reduced())return;
    let point;
    try{point=JSON.parse(sessionStorage.getItem('mrdoc-navigation-origin'));sessionStorage.removeItem('mrdoc-navigation-origin');}catch(_){}
    if(point && Date.now()-point.at<15000)reveal(event.viewTransition,point);
  });
})();
