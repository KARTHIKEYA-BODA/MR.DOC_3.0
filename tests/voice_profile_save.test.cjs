const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
function setup(saved){
 const state={profile:{name:'Fictional Person',age:'55'}};const fields={'#prof-name':{value:'Fictional Person'},'#prof-age':{value:'63'},'#mh-profile-edit':{hidden:false}};const events=[];
 const appActions=require('../app-actions.js').create({getState:()=>state,persist:()=>saved,uuid:()=> 'synthetic',replaceState:before=>{Object.keys(state).forEach(k=>delete state[k]);Object.assign(state,before);}});
 const context=vm.createContext({sBtn:{},el:{querySelector:s=>fields[s]},S:state,appActions,F:[['name'],['age']],save:()=>saved,document:{dispatchEvent:e=>events.push(e.type)},Event:class{constructor(type){this.type=type;}},notify(){},setTimeout(){},renderProfilePage(){},renderDrawerChats(){}});
 const start=source.indexOf('          sBtn.onclick = () => {'),end=source.indexOf('        el.querySelector("#edit-profile")',start);
 vm.runInContext(source.slice(start,end),context);return{state,fields,events,save:()=>context.sBtn.onclick()};
}
test('profile edits remain drafts until the final Save handler runs',()=>{const h=setup(true);assert.equal(h.state.profile.age,'55');h.save();assert.equal(h.state.profile.age,'63');assert.deepEqual(h.events,['mrdoc:profile-saved']);});
test('failed profile persistence restores saved details and emits no success',()=>{const h=setup(false);h.save();assert.equal(h.state.profile.age,'55');assert.deepEqual(h.events,[]);assert.equal(h.fields['#mh-profile-edit'].hidden,false);});
test('invalid age blocks saving and completion',()=>{const h=setup(true);h.fields['#prof-age'].value='200';h.save();assert.equal(h.state.profile.age,'55');assert.deepEqual(h.events,[]);});
