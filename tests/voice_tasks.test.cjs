const test = require('node:test');
const assert = require('node:assert/strict');
const {create, reminderDue} = require('../voice-tasks.js');
const make = () => create({now:()=>new Date(2026,10,28,10)});
test('split utterances keep date, ambiguous hour, hospital and purpose',()=>{
 const t=make(); assert.match(t.handle('I have an appointment').reply,/What day/);
 assert.match(t.handle('tomorrow at four').reply,/morning/);
 let r=t.handle('afternoon at Apollo'); assert.equal(r.draft.date,'2026-11-29');assert.equal(r.draft.time,'16:00');assert.equal(r.draft.facility,'Apollo');
 assert.match(t.handle('I want to take a blood test').reply,/one hour or two hours/);
 r=t.handle('two hours');assert.equal(r.type,'ready');assert.equal(r.draft.reminderMinutes,120);assert.match(r.reply,/not saved yet/);
 assert.equal(t.handle('if it is done just close it').type,'ready');
 assert.equal(t.handle('change it to 5 pm').draft.time,'17:00');
 t.reset();assert.equal(t.handle('yes'),null);
});
test('natural wording and non-Apollo hospitals are extracted',()=>{
 const t=make();const r=t.handle('Hey, I want to book an appointment tomorrow at four p.m. at KIMS Hospital for a test visit.');
 assert.equal(r.draft.facility,'KIMS Hospital');assert.equal(r.draft.time,'16:00');assert.equal(r.draft.tests,'test visit.');
 assert.equal(t.handle('no reminder').type,'ready');
});
test('a time reply is never treated as the hospital',()=>{
 const t=make();t.handle('book an appointment tomorrow');let r=t.handle('at four in the afternoon');
 assert.equal(r.draft.time,'16:00');assert.equal(r.draft.facility,undefined);
 r=t.handle('KIMS');assert.equal(r.draft.facility,'KIMS');
 t.handle('skip');r=t.handle('one hour');assert.equal(r.type,'ready');
});
test('exact minutes and 24 hour time remain exact',()=>{
 assert.equal(make().handle('appointment tomorrow at 16:15 at Apollo').draft.time,'16:15');
 assert.equal(make().handle('appointment tomorrow at 4:15 pm at Apollo').draft.time,'16:15');
});
test('invalid dates and past times require correction',()=>{
 assert.equal(make().handle('appointment 2026-02-31 at 4 pm').type,'draft');
 const t=make();assert.match(t.handle('appointment today at 9 am').reply,/already passed/);
 assert.equal(t.handle('tomorrow at 9 am').draft.date,'2026-11-29');
});
test('skip, cancel, and close are handled explicitly',()=>{
 const t=make();t.handle('appointment tomorrow at 4 pm');t.handle('skip');t.handle('skip');
 assert.equal(t.handle('skip').draft.reminderMinutes,60);
 assert.equal(t.handle('cancel').type,'cancel');assert.equal(t.isActive(),false);
 const incomplete=make();incomplete.handle('appointment');assert.equal(incomplete.handle('close it').type,'exit');
});
test('reminders fire once inside the chosen window and never after the visit',()=>{
 const at=new Date(2026,10,29,16).getTime();let item={date:'2026-11-29',time:'16:00',reminderMinutes:60};
 assert.equal(reminderDue(item,at-61*60000),false);assert.equal(reminderDue(item,at-60*60000),true);
 assert.equal(reminderDue(item,at-1000),true);assert.equal(reminderDue(item,at),false);
 assert.equal(reminderDue({...item,reminderFiredAt:'sent'},at-30000),false);
 assert.equal(reminderDue({...item,reminderMinutes:0},at-30000),false);
 assert.equal(reminderDue({...item,reminderMinutes:120},at-120*60000),true);
});
test('navigation opens existing pages without creating an appointment draft',()=>{
 const t=make();assert.equal(t.handle('open appointments').page,'appointments');assert.equal(t.isActive(),false);assert.equal(t.handle('open reports').page,'records');
});
