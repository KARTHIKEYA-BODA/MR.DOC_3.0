const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
function setup(saved=true){
 const start=source.indexOf('        form.addEventListener("submit", (event) => {',source.indexOf('function renderAppointmentsPage()'));
 const end=source.indexOf('        el.querySelector("[data-go]")',start);
 const state={appointments:[]}, notices=[], events=[];let submit;
 const appActions=require('../app-actions.js').create({getState:()=>state,persist:()=>saved,uuid:()=> 'synthetic-id',replaceState:before=>{Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,before);}});
 const context=vm.createContext({S:state,appActions,currentAssistantState:()=>({drafts:[]}),visibleAssistantDraftId:'',form:{addEventListener:(_,fn)=>submit=fn},FormData:class{constructor(form){this.data=form;}get(k){return this.data[k]||'';}},crypto:{randomUUID:()=> 'synthetic-id'},Date,Number, stringValue:x=>String(x||''),save:()=>saved,renderAppointmentsPage:()=>{},notify:(text)=>notices.push(text),voiceTasks:{reset:()=>{}},CustomEvent:class{constructor(type,detail){this.type=type;this.detail=detail;}},document:{dispatchEvent:e=>events.push(e)},setTimeout:()=>{},voice:false,lastSavedAppointmentId:''});
 vm.runInContext(source.slice(start,end),context);
 const values={date:'2099-11-29',time:'16:00',facility:'Fictional clinic',tests:'Fictional visit',reminderMinutes:'120'};
 return {state,notices,events,submit:(overrides={})=>submit({preventDefault(){},currentTarget:{...values,...overrides}})};
}
test('final user submit persists the details and reminder before announcing success',()=>{const h=setup();h.submit();assert.equal(h.state.appointments.length,1);assert.equal(h.state.appointments[0].reminderMinutes,120);assert.equal(h.events[0].type,'mrdoc:appointment-saved');assert.match(h.notices[0],/Saved in your appointment planner/);});
test('failed storage save rolls back and does not complete the guide or announce success',()=>{const h=setup(false);h.submit();assert.equal(h.state.appointments.length,0);assert.equal(h.events.length,0);assert.match(h.notices[0],/could not save/);});
test('past appointment cannot be submitted or reported as saved',()=>{const h=setup();h.submit({date:'2000-01-01'});assert.equal(h.state.appointments.length,0);assert.equal(h.events.length,0);assert.match(h.notices[0],/future/);});

test('Save guide waits for the successful submission event and never auto-clicks',async()=>{
 const handlers=new Map(), targetHandlers=new Map(),timers=[];let shown=false,hidden=false,clicked=0;
 const overlay={showStep:()=>shown=true,setSpeaking(){},hide:()=>hidden=true,onSkip(){}};
 const target={hidden:false,offsetParent:{},getBoundingClientRect:()=>({width:10,height:10}),addEventListener:(n,f)=>targetHandlers.set(n,f),removeEventListener:(n)=>targetHandlers.delete(n),click:()=>clicked++};
 const document={getElementById:()=>null,querySelector:()=>target,addEventListener:(n,f)=>handlers.set(n,f),removeEventListener:(n)=>handlers.delete(n)};
 const context=vm.createContext({document,CSS:{escape:x=>x},window:{MrDocGuides:{TARGET_WAIT_MS:10,FINAL_IDLE_MS:20,AUTO_CLICK_MS:5,GUIDES:{saveAppointment:[{targetId:'save',say:'Review then save',final:true,autoClick:false,keepUntilAction:true,completeEvent:'mrdoc:appointment-saved'}]}},MrDocGuideOverlay:{createGuideOverlay:()=>overlay}},setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length;},clearTimeout(){},clearInterval(){}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../guide-engine.js'),'utf8'),context);
 const guide=context.window.MrDocGuideEngine.useGuide({speak:async()=>{},stopSpeech(){},setExp(){},notifyMissing(){},isVoiceOverlayOpen:()=>false,isDrawerOpenForSidebarTarget:()=>true});
 guide.startGuide('saveAppointment');await new Promise(setImmediate);assert.equal(shown,true);assert.equal(timers.length,0);
 targetHandlers.get('click')();assert.equal(guide.isActive(),true);assert.equal(timers.length,0);
 handlers.get('mrdoc:appointment-saved')();assert.equal(timers.length,1);timers[0].fn();assert.equal(hidden,true);assert.equal(guide.isActive(),false);assert.equal(clicked,0);
});
