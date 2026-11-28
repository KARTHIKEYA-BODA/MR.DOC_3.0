const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
test('automatic navigation gives ten seconds, can pause, and preserves remaining time on resume',async()=>{
 const timers=new Map(),intervals=new Map(),target=new EventTarget(),doc=new EventTarget(),hints=[];let id=0,pause;
 Object.assign(target,{hidden:false,offsetParent:{},getBoundingClientRect:()=>({width:100,height:40}),click(){this.dispatchEvent(new Event('click'));}});
 doc.querySelector=()=>target;doc.getElementById=()=>null;
 const context=vm.createContext({document:doc,CSS:{escape:x=>x},window:{MrDocGuides:{AUTO_CLICK_MS:10000,GUIDES:{nav:[{targetId:'test',say:'Open QR',final:true}]}},MrDocGuideOverlay:{createGuideOverlay:()=>({showStep(){},onSkip(){},onPause:fn=>pause=fn,setPaused(){},setPausable(){},setSpeaking(){},setHint:s=>hints.push(s),hide(){},playAutoClick:async()=>{}})}},setTimeout:(fn,ms)=>{timers.set(++id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),setInterval:fn=>{intervals.set(++id,fn);return id;},clearInterval:id=>intervals.delete(id)});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../guide-engine.js'),'utf8'),context);
 const guide=context.window.MrDocGuideEngine.useGuide({speak:async()=>{},stopSpeech(){},setExp(){},notifyMissing(){},isVoiceOverlayOpen:()=>false,isDrawerOpenForSidebarTarget:()=>true});
 guide.startGuide('nav');await new Promise(setImmediate);assert.equal([...timers.values()][0].ms,10000);
 [...intervals.values()][0]();pause();assert.equal(timers.size,0);assert.equal(intervals.size,0);assert.match(hints.at(-1),/PAUSED/);
 pause();assert.equal([...timers.values()][0].ms,9000);target.click();assert.equal(intervals.size,0);assert.equal([...timers.values()].some(t=>t.ms===9000),false);guide.cancel();for(const timer of timers.values())timer.fn();assert.equal(guide.isActive(),false);
});
