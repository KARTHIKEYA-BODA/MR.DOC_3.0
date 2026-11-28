const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function setup(){
 const doc=new EventTarget(),field=new EventTarget(),save=new EventTarget(),timers=[],shown=[];
 for(const target of [field,save])Object.assign(target,{hidden:false,offsetParent:{},getBoundingClientRect:()=>({width:10,height:10})});
 doc.getElementById=()=>null;doc.querySelector=s=>s.includes('name')?field:save;
 const context=vm.createContext({document:doc,CSS:{escape:x=>x},window:{MrDocGuides:{GUIDES:{edit:[{targetId:'name',say:'Edit your name',advanceEvent:'change',autoClick:false,keepUntilAction:true},{targetId:'save',say:'Save your change',final:true,autoClick:false,keepUntilAction:true,completeEvent:'saved'}]}},MrDocGuideOverlay:{createGuideOverlay:()=>({showStep:s=>shown.push(s.target),setSpeaking(){},hide(){},onSkip(){}})}},setTimeout:fn=>{timers.push(fn);return timers.length;},clearTimeout(){},clearInterval(){}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../guide-engine.js'),'utf8'),context);
 const guide=context.window.MrDocGuideEngine.useGuide({speak:async()=>{},stopSpeech(){},setExp(){},notifyMissing(){},isVoiceOverlayOpen:()=>false,isDrawerOpenForSidebarTarget:()=>true});
 guide.startGuide('edit');return{doc,field,save,timers,shown,guide};
}
test('name guide stays on the field while focusing and typing, then advances on change',async()=>{
 const h=setup();await new Promise(setImmediate);
 h.field.dispatchEvent(new Event('click'));h.field.dispatchEvent(new Event('input'));assert.equal(h.timers.length,0);assert.deepEqual(h.shown,[h.field]);
 h.field.dispatchEvent(new Event('change'));assert.equal(h.timers.length,1);h.timers.shift()();await new Promise(setImmediate);assert.deepEqual(h.shown,[h.field,h.save]);
 h.doc.dispatchEvent(new Event('saved'));assert.equal(h.guide.isActive(),false);
});
test('saving directly from the name field ends guidance without waiting for a missed event',async()=>{
 const h=setup();await new Promise(setImmediate);h.field.dispatchEvent(new Event('change'));h.doc.dispatchEvent(new Event('saved'));assert.equal(h.guide.isActive(),false);
 for(const fn of h.timers)fn();await new Promise(setImmediate);assert.deepEqual(h.shown,[h.field]);
});
