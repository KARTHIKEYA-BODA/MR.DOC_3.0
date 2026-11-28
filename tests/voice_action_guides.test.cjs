const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
test('guides for controls on different pages use distinct identifiers',()=>{
 const first={dataset:{},closest:()=>null},second={dataset:{},closest:()=>null};let current=first;
 const context=vm.createContext({document:{querySelector:()=>current},window:{MrDocGuides:{GUIDES:{}}},setTimeout:fn=>fn(),notify(){},guideEngine:{startGuide(){}},voiceGuideSequence:0});
 const start=source.indexOf('      function guideVoiceControl('),end=source.indexOf('      function applyVoiceFamilyDraft(',start);
 vm.runInContext(source.slice(start,end)+';globalThis.guide=guideVoiceControl;',context);
 context.guide('#first','First control');current=second;context.guide('#second','Second control');
 assert.notEqual(first.dataset.guideId,second.dataset.guideId);
 assert.equal(context.window.MrDocGuides.GUIDES.voiceTaskReview[0].targetId,second.dataset.guideId);
 assert.equal(context.window.MrDocGuides.GUIDES.voiceTaskReview[0].autoClick,false);
});
