const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function setup({reduced=false,supported=true}={}){
 const animations=[],locations=[],covers=[],classes=new Set();
 const root={classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},animate:(frames,options)=>{animations.push({frames,options});return{finished:Promise.resolve()};}};
 const doc={documentElement:root,addEventListener(){},body:{append:el=>covers.push(el)},createElement:()=>({style:{},animate:(frames,options)=>{animations.push({frames,options});return{finished:Promise.resolve()};}})};
 if(supported)doc.startViewTransition=fn=>{const updateCallbackDone=Promise.resolve().then(fn);return{ready:updateCallbackDone,updateCallbackDone,finished:updateCallbackDone,skipTransition(){}};};
 const window={},context=vm.createContext({window,document:doc,matchMedia:()=>({matches:reduced}),innerWidth:1200,innerHeight:800,location:{assign:x=>locations.push(x)},addEventListener(){},sessionStorage:{setItem(){}}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../entry/navigation-motion.js'),'utf8'),context);
 return{motion:window.MrDocNavigationMotion,animations,locations,covers,classes,trigger:{getBoundingClientRect:()=>({left:100,top:50,width:80,height:40})}};
}
test('entry reveal waits for the actual next screen and runs its update only once',async()=>{
 const h=setup();let updates=0,release;const pending=new Promise(r=>release=r);
 const result=h.motion.run(h.trigger,async()=>{await pending;updates++;return 'next screen';});await new Promise(setImmediate);assert.equal(h.animations.length,0);
 release();assert.equal(await result,'next screen');assert.equal(updates,1);assert.match(h.animations[0].frames.clipPath[0],/140px 70px/);assert.equal(h.classes.size,0);
});
test('reduced motion and browsers without transitions preserve the original action',async()=>{
 for(const options of [{reduced:true},{supported:false}]){const h=setup(options);let calls=0;await h.motion.run(h.trigger,()=>calls++);assert.equal(calls,1);assert.equal(h.animations.length,0);}
});
test('Skip intro fills with the destination color before navigating, without duplicate departures',async()=>{
 const h=setup();await Promise.all([h.motion.go('/app',h.trigger,'#f4f7fb'),h.motion.go('/app',h.trigger,'#f4f7fb')]);assert.equal(h.covers.length,1);assert.equal(h.covers[0].style.background,'#f4f7fb');assert.deepEqual(h.locations,['/app']);assert.equal(h.animations[0].options.fill,'forwards');
});
