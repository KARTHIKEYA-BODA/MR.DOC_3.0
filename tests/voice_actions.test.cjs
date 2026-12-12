const test=require('node:test'),assert=require('node:assert/strict');
const {create,clock}=require('../voice-actions.js');
const make=(ctx={})=>create({getContext:()=>ctx});
test('all page names route independently of the current screen',()=>{for(const name of ['home','reports','appointments','timeline','health details','my profile','my family','family records','health guidance'])assert.equal(make().handle('open '+name).action,'guide');});
test('profile fields are drafted, validated, and handed to final review',()=>{const t=make();assert.equal(t.handle('edit my profile').type,'ask');assert.match(t.handle('age').reply,/age/);assert.match(t.handle('200').reply,/130/);t.handle('62');t.handle('blood group');assert.match(t.handle('Q positive').reply,/blood group/);t.handle('O positive');const r=t.handle('done');assert.equal(r.action,'profileDraft');assert.deepEqual(r.values,{age:'62',blood:'O+'});assert.equal(r.handoff,true);assert.equal(t.isActive(),false);});
test('direct profile command collects a value without a repeated field question',()=>{const t=make();assert.match(t.handle('change my age to 55').reply,/drafted/);assert.equal(t.handle('done').values.age,'55');});
test('family setup asks only missing role, name and age',()=>{const t=make();assert.match(t.handle('add my mother').reply,/represents you/);assert.match(t.handle('son').reply,/full name/);t.handle('Fictional Mother');const r=t.handle('60');assert.equal(r.action,'familyDraft');assert.deepEqual(r.values,{selfRole:'son',relation:'mother',name:'Fictional Mother',age:'60'});});
test('family with a saved self profile does not ask again',()=>{const t=make({familyRole:'son'});assert.match(t.handle('add my mother').reply,/full name/);t.handle('Fictional Mother');assert.equal(t.handle('skip').values.age,'');});
test('medicine reminder cannot invent an unreviewed medicine',()=>{const r=make().handle('set a medicine reminder');assert.equal(r.action,'message');assert.match(r.reply,/review and confirm/);});
test('medicine reminder selects a reviewed source and retains exact repeat days',()=>{const t=make({medicines:[{recordId:'r',medicineIndex:0,label:'Reviewed ExampleMed'}]});assert.equal(t.handle('set a medicine reminder').type,'ask');t.handle('1');assert.match(t.handle('eight').reply,/morning/);assert.match(t.handle('evening').reply,/Every day/);const r=t.handle('Monday and Thursday');assert.equal(r.action,'reminderDraft');assert.equal(r.values.time,'20:00');assert.deepEqual(r.values.days,[1,4]);assert.equal(r.values.recordId,'r');});
test('care reminder references the stored suggestion',()=>{const t=make({careSuggestions:[{recordId:'r',message:'Source suggestion',label:'Source suggestion'}]});t.handle('add care reminder');t.handle('1');t.handle('8:15 pm');const r=t.handle('every day');assert.equal(r.values.type,'care');assert.equal(r.values.message,'Source suggestion');assert.equal(r.values.time,'20:15');});
test('ABHA requires fourteen digits and lets the address be skipped',()=>{const t=make();t.handle('fill ABHA card');assert.match(t.handle('123').reply,/fourteen/);t.handle('12 3456 7890 1234');const r=t.handle('skip');assert.equal(r.action,'abhaDraft');assert.equal(r.values.number,'12345678901234');assert.equal(r.values.address,'');});
test('file pickers, backup, settings and question paging have explicit actions',()=>{for(const [cmd,action] of [['upload my report','upload'],['take a report photo','camera'],['download health backup','backup'],['import health file','import'],['scan ABHA card','scanAbha'],['show my QR','guide'],['open reminders','guide'],['next page','nextQuestions'],['previous page','previousQuestions'],['more questions','moreQuestions'],['use dark mode','theme'],['use larger text','reader']])assert.equal(make().handle(cmd).action,action,cmd);});
test('report selection asks rather than choosing an ambiguous report',()=>{const t=make({records:[{id:'1',label:'Blood report'},{id:'2',label:'Prescription'}]});assert.equal(t.handle('read my report').type,'ask');assert.equal(t.handle('unknown report').type,'ask');assert.equal(t.handle('second').values.id,'2');});
test('language selection and cancellation work during a task',()=>{const t=make();t.handle('change language');assert.equal(t.handle('Telugu').values.language,'te');t.handle('edit my profile');assert.equal(t.handle('close it').close,true);assert.equal(t.isActive(),false);});
test('spoken and numeric minute values are kept exactly',()=>{assert.equal(clock('eight thirty PM').time,'20:30');assert.equal(clock('16:05').time,'16:05');assert.equal(clock('28:90'),null);});

test('polite requests and my-page aliases use the same workflows',()=>{assert.equal(make().handle('Could you please open my reports').values.guideId,'openRecords');const t=make();assert.match(t.handle('Hey, I want you to change my age to 70').reply,/drafted/);assert.equal(t.handle('done').values.age,'70');});
test('the current form can be corrected by labelled fields with a final handoff',()=>{const t=make({form:{target:'#save',event:'saved',fields:[{label:'Example value',selector:'#field',type:'number',min:'0',max:'10'}]}});assert.equal(t.handle('fill this form').type,'ask');t.handle('1');assert.match(t.handle('20').reply,/between/);t.handle('5');const r=t.handle('done');assert.equal(r.action,'formDraft');assert.equal(r.values.changes['#field'],'5');assert.equal(r.values.target,'#save');assert.equal(r.handoff,true);});
test('unrecognized intent cannot trigger an app action',()=>{assert.equal(make().handle('what is diabetes'),null);assert.equal(make().handle('send my records to everyone'),null);});


test('indirect navigation and QR variants use the original dotted guides',()=>{for(const [input,id] of [['where do I upload my reports','uploadRecord'],['where is the QR','openHealthQr'],['find my QR','openHealthQr'],['take me to the QR','openHealthQr'],['show me the QR','openHealthQr'],['where can I change the voice','openSettings'],['how do I add a report','uploadRecord']]){const r=make().handle(input);assert.equal(r.action,'guide',input);assert.equal(r.values.guideId,id,input);assert.equal(r.handoff,true);}});
test('unknown short navigation requests clarify without medical chat',()=>{const r=make().handle('show me the qe');assert.equal(r.action,'message');assert.match(r.reply,/didn't understand/);assert.match(r.reply,/request again/);});

test('Telugu and Tanglish voice commands trigger locally without AI calls',()=>{
  const t=make();
  assert.equal(t.handle('సెట్టింగ్స్ తెరువు').values.guideId,'openSettings');
  assert.equal(t.handle('రిపోర్ట్ అప్‌లోడ్').values.guideId,'uploadRecord');
  assert.equal(t.handle('ఫోటో తీయి').values.guideId,'takeRecordPhoto');
  assert.equal(t.handle('క్యూఆర్ చూపించు').values.guideId,'openHealthQr');
  assert.equal(t.handle('డార్క్ మోడ్').action,'theme');
  assert.equal(t.handle('డార్క్ మోడ్').values.theme,'dark');
  assert.equal(t.handle('లైట్ మోడ్').values.theme,'light');
  assert.equal(t.handle('తెలుగులో మాట్లాడు').action,'language');
  assert.equal(t.handle('తెలుగులో మాట్లాడు').values.language,'te');
  assert.equal(t.handle('ఆపు').close,true);
  assert.equal(t.handle('apayintment chupinchandi').values.guideId,'openAppointments');
  assert.equal(make().handle('how do i erase all recorded data').values.guideId,'clearAllData');
  assert.equal(make().handle('delete all saved data').values.guideId,'clearAllData');
});
