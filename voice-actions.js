(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.MrDocVoiceActions=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const profileFields={name:'full name',age:'age',gender:'sex on reports',blood:'blood group',allergies:'allergies',conditions:'conditions',meds:'routine medicines',notes:'health notes'};
const pageNames={home:'chat',chat:'chat',reports:'records',records:'records','medical records':'records',appointments:'appointments',timeline:'timeline','health timeline':'timeline',routine:'routine','medicine routine':'routine',doses:'routine','health details':'routine',watch:'watch','watch health':'watch','smartwatch':'watch',profile:'me','my profile':'me','my health':'me',family:'family-records','my family':'family-records','family records':'family-records','family health records':'family-records',guidance:'guide','health guidance':'guide',settings:'settings'};
const num={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12};
const clean=s=>String(s||'').trim().replace(/[.!?]+$/,'');
const isSkip=s=>/^(skip|unknown|not sure|i don't know)$/i.test(clean(s));
function clock(text,pending){
 const s=clean(text).toLowerCase().replace(/(\d{1,2})\.(\d{2})/g,'$1:$2').replace(/o['’]?\s*clock/g,'').replace(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+(thirty|fifteen|forty five)\b/g,(_,h,m)=>h+':'+({'thirty':'30','fifteen':'15','forty five':'45'}[m]));
 if(pending&&/^(?:in the )?(morning|afternoon|evening|a\.?m\.?|p\.?m\.?)$/i.test(s)) return {time:String(pending.hour%12+(/pm|p\.m|afternoon|evening/.test(s)?12:0)).padStart(2,'0')+':'+pending.minute};
 if(!pending&&/\b(?:before (?:i )?sleep|at bedtime|bedtime|before bed)\b/i.test(s)) return {time:'22:00'};
 if(!pending&&/^(?:at |in the )?(morning|after breakfast)$/i.test(s)) return {time:'08:00'};
 if(!pending&&/^(?:at |in the )?(afternoon|after lunch)$/i.test(s)) return {time:'14:00'};
 if(!pending&&/^(?:at |in the )?(evening|after dinner)$/i.test(s)) return {time:'19:00'};
 if(!pending&&/^(?:at )?night$/i.test(s)) return {time:'21:00'};
 const m=s.match(/(?:\bat\s+|^)(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?|(?:in the )?(?:morning|afternoon|evening))?/i);
 if(!m)return null;let h=num[m[1]]||Number(m[1]);const minute=m[2]||'00';if(h>23||Number(minute)>59)return null;
 if(!m[3]&&h>0&&h<=12)return {pending:{hour:h,minute}};
 if(m[3])h=h%12+(/p\.?\s*m|afternoon|evening/i.test(m[3])?12:0);
 return {time:String(h).padStart(2,'0')+':'+minute};
}
function choose(text,list){
 const s=clean(text).toLowerCase().replace(/^(?:number|option|report|medicine|member|appointment)\s+/, '');
 const index=({first:1,second:2,third:3})[s]||num[s]||Number(s);if(Number.isInteger(index)&&index>0&&index<=list.length)return list[index-1];
 if(/^(latest|most recent|newest)$/.test(s))return list[0];
 const matches=list.filter(x=>x.label.toLowerCase().includes(s)||s.includes(x.label.toLowerCase()));return matches.length===1?matches[0]:null;
}
function create(options={}){
 let flow=null;const context=()=>options.getContext?options.getContext():{};
 const result=(action,values={},extra={})=>({type:'action',action,values,...extra});
 const ask=(reply,focusSelector='')=>({type:'ask',reply,workflow:flow?.kind,values:{...flow?.values},...(focusSelector?{focusSelector}:{})});
 const reset=()=>{flow=null;};
 function finish(action){const values={...flow.values};reset();const parts=Object.entries(values).filter(([,val])=>val!==''&&val!=null&&typeof val!=='object').map(([k,val])=>`${k}: ${val}`).slice(0,4).join(', ');return result(action,values,{handoff:true,reply:(parts?`I drafted ${parts}. `:'')+'Your details are ready to review. Please use the highlighted control to finish.'});}
 function selectFlow(kind,list,action,prompt){if(!list.length)return result('message',{}, {reply:'There are no matching saved items yet. Please add or review the relevant details first.'});flow={kind:'select',values:{},list,action};return ask(prompt+' '+list.map((x,i)=>`${i+1}: ${x.label}`).join('; '));}
 function fieldName(text){const s=clean(text).toLowerCase();return Object.keys(profileFields).find(k=>s===k||s===profileFields[k]||({gender:['sex','gender'],blood:['blood type'],meds:['medications','medicines'],notes:['notes']}[k]||[]).includes(s));}
 const regionalMap=[
  {re:/(?:తెలుగులో\s*మాట్లాడు|తెలుగు\s*మార్చు|తెలుగు\s*పెట్టు|telugu\s*lo\s*matladu|telugu\s*pettu|తెలుగు\s*భాష)/i,out:'speak telugu'},
  {re:/(?:ఇంగ్లీష్\s*మాట్లాడు|english\s*lo\s*matladu|अंग्रेज़ी\s*में\s*बोल|अंग्रेजी\s*में\s*(?:बोल|बात)|english\s*(?:mein|me)\s*(?:bolo|baat))/i,out:'speak english'},
  {re:/(?:హిందీలో\s*మాట్లాడు|hindi\s*lo\s*matladu|हि[न्ं]दी\s*(?:में|मे)?\s*(?:बोलो|बोलिए|बात\s*करो|करो|भाषा|लगाओ)?|hindi\s*(?:mein|me)\s*(?:bolo|baat\s*karo|kaho))/i,out:'speak hindi'},
  {re:/(?:తమిళంలో\s*మాట్లాడు|tamil\s*lo\s*matladu|तमिल\s*में\s*(?:बोल|बात)|தமிழில்\s*பேசு|தமிழ்\s*மொழி)/i,out:'speak tamil'},
  {re:/(?:డార్క్\s*మోడ్|చీకటి\s*మోడ్|నలుపు\s*రంగు|dark\s*mode\s*(?:on|pettu|cheyyi|chey))/i,out:'use dark mode'},
  {re:/(?:లైట్\s*మోడ్|వెలుగు\s*మోడ్|తెలుపు\s*రంగు|light\s*mode\s*(?:on|pettu|cheyyi|chey))/i,out:'use light mode'},
  {re:/(?:పెద్ద\s*అక్షరాలు|రీడర్\s*మోడ్|pedda\s*aksharalu)/i,out:'use larger text'},
  {re:/(?:సాధారణ\s*అక్షరాలు|చిన్న\s*అక్షరాలు)/i,out:'use standard text'},
  {re:/(?:ఫోటో\s*తీయి|ఫోటో\s*తీయు|కెమెరా|photo\s*teeyandi|camera\s*teravandi)/i,out:'how do i take a report photo'},
  {re:/(?:కుటుంబ\s*రికార్డులు|ఫ్యామిలీ\s*రికార్డులు|family\s*rekard)/i,out:'open family records'},
  {re:/(?:అప[\u0C4D\u200C\u200D]*లోడ[\u0C4D\u200C\u200D\u0C41]?|అప్[\u200C\u200D]?లోడ్|రిపోర్ట్\s*(?:అప్|పెట్టు|చేర్చు)|రికార్డు\s*(?:అప్|పెట్టు|చేర్చు)|డాక్యుమెంట్\s*(?:అప్|పెట్టు)|ఎక్కడ\s*(?:అప్|పెట్టాలి)|report\s*ekkada\s*upload|rekard\s*upload)/i,out:'where do i upload my reports'},
  {re:/(?:రికార్డులు|రిపోర్టులు|వైద్య\s*రికార్డులు|మెడికల్\s*రికార్డ్స్|రిపోర్ట్|rekardulu|reportlu)/i,out:'open medical records'},
  {re:/(?:అపాయింట్[\u200C\u200D]?మెంట్|డాక్టర్\s*కలవడం|సందర్శనలు|apayintment)/i,out:'open appointments'},
  {re:/(?:టైమ్[\u200C\u200D]?లైన్|ఆరోగ్య\s*చరిత్ర)/i,out:'open timeline'},
  {re:/(?:ఆరోగ్య\s*వివరాలు|హెల్త్\s*డీటెయిల్స్)/i,out:'open health details'},
  {re:/(?:నా\s*కుటుంబం|కుటుంబం|ఫ్యామిలీ)/i,out:'open my family'},
  {re:/(?:నా\s*ప్రొఫైల్|ప్రొఫైల్|నా\s*ఆరోగ్యం|మై\s*హెల్త్)/i,out:'open my profile'},
  {re:/(?:ఆరోగ్య\s*మార్గదర్శకం|మార్గదర్శకం|హెల్త్\s*గైడెన్స్)/i,out:'open health guidance'},
  {re:/(?:రిమైండర్|మందుల\s*సమయం|గుర్తు\s*చేయి)/i,out:'open reminders'},
  {re:/(?:క్యూఆర్|హెల్త్\s*కార్డు\s*క్యూఆర్|క్యూఆర్\s*కోడ్)/i,out:'show my qr'},
  {re:/(?:ట్యుటోరియల్|యాప్\s*వివరణ|ఎలా\s*వాడాలి)/i,out:'open tutorial'},
  {re:/(?:సెట్టింగ్స్|సెట్టింగులు|వాయిస్\s*మార్చు|వాయిస్\s*సెట్టింగ్స్|వాయిస్\s*వేగం)/i,out:'open settings'},
  {re:/(?:కొత్త\s*చాట్|హోమ్|చాట్\s*పేజీ|కొత్త\s*సంభాషణ)/i,out:'open home'},
  {re:/(?:వాయిస్\s*ఆపు|ఆపు|ఆపండి|వద్దు|మూసివేయి|వెనక్కి\s*వెళ్ళు)/i,out:'stop listening'},
  {re:/(?:సహాయం|ఏం\s*చేయగలవు|వాయిస్\s*సహాయం)/i,out:'voice help'}
 ];
 function normalizeRegionalCommand(raw){
  const t=String(raw||'').trim();if(!t)return t;
  const hasRegional=/[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F]/.test(t)||/\b(?:teeyandi|teravandi|chupinchandi|ekkada|rekard|apayintment|pettu|cheyyi|matladu|baat\s*karo|bolo)\b/i.test(t);
  if(!hasRegional)return t;
  for(const rule of regionalMap){if(rule.re.test(t))return rule.out;}
  return t;
 }
 function handle(input){
  let text=clean(normalizeRegionalCommand(input)); for(let i=0;i<2;i++)text=text.replace(/^(?:(?:hey|hi)[, ]+)?(?:tell me |i (?:want|would like)(?: you)? to |can you |could you |please )/i,'');const s=text.toLowerCase(),ctx=context();if(!s)return null;
 if(/^(?:please )?(?:cancel|never mind|nevermind|stop listening|close voice chat|close it|go back)$/.test(s)){reset();return result('close',{}, {close:true,reply:'Voice control is closed. Any unsaved form stays on screen for you to review.'});}
 // Navigation requests always use the existing visual guide, including indirect questions.
 const wantsGuide=/^(?:where\b|how\b|show\b|open\b|go to\b|take me\b|navigate\b|find\b)/.test(s);
 const profileAliases={name:'name','full name':'name',age:'age',gender:'gender',sex:'gender','blood group':'blood','blood type':'blood',allergies:'allergies',conditions:'conditions','routine medicines':'meds','routine medications':'meds','health notes':'notes','personal notes':'notes'};
 const destinationField=Object.keys(profileAliases).sort((a,b)=>b.length-a.length).find(label=>new RegExp('\\b'+label+'\\b','i').test(s));
 if(wantsGuide && destinationField && /\b(?:change|edit|update|enter|fill|find|field)\b/.test(s) && !/\b(?:family|mother|father|doctor|hospital|clinic|report name|medicine name)\b/.test(s)){
   const field=profileAliases[destinationField];
   // A location request takes priority over a pending form answer and names just one destination.
   flow={kind:'profile',values:{},field};
   return result('guide',{guideId:'editProfileField',field,label:profileFields[field]},{handoff:true,reply:'I will take you to the '+profileFields[field]+' field.'});
 }
 const editOne=text.match(/^(?:change|edit|update|set|fill) (?:my )?(full name|name|age|gender|sex|blood group|blood type|allergies|conditions|routine medicines|routine medications|health notes|personal notes)(?: field)?$/i);
 if(editOne){const field=profileAliases[editOne[1].toLowerCase()];flow={kind:'profile',values:{},field};return ask('What should I put for your '+profileFields[field]+'?');}
 let guideId='';
 if(/\b(?:clear|erase|delete|remove|wipe|reset)\b.*\b(?:all|saved|recorded|stored|browser)\b.*\b(?:data|records|history)\b/.test(s)&&!/\b(?:this|single|one|latest|last)\b/.test(s))guideId='clearAllData';
 else if(wantsGuide){
   if(/\b(?:upload|add|import)\b/.test(s)&&/\b(?:reports?|records?|prescriptions?|documents?)\b/.test(s)&&!s.includes('family'))guideId='uploadRecord';
   else if(/\b(?:photo|camera)\b/.test(s)&&/\breport/.test(s))guideId='takeRecordPhoto';
   else if(/\b(?:qr|q r|qr code)\b/.test(s))guideId='openHealthQr';
   else if(/\b(?:my family|family setup|family (?:health )?records)\b/.test(s))guideId='openFamilyRecords';
   else if(/\b(?:profile|my health)\b/.test(s))guideId='editProfile';
   else if(/\b(?:watch|smartwatch|health connect)\b/.test(s))guideId='openWatch';
   else if(/\b(?:medicine )?routine\b|\bdose schedule\b/.test(s))guideId='openRoutine';
   else if(/\b(?:health )?timeline\b/.test(s))guideId='openTimeline';
   else if(/\b(?:my )?appointments?\b/.test(s)&&!s.includes('book'))guideId='openAppointments';
   else if(/\breminders?\b/.test(s))guideId='openReminders';
   else if(/\b(?:health )?guidance\b/.test(s))guideId='openGuidance';
   else if(/\btutorial\b/.test(s))guideId='openTutorial';
   else if(/\b(?:settings|preferences|(?:change|customize|switch|pick|select|adjust)\b.*\bvoice|voice\b.*\b(?:style|pace|speed|energy|settings?|options?))\b/.test(s))guideId='openSettings';
   else if(/^(?:where (?:are|is|can i find) |open |go to |take me to |show(?: me)? |find )(?:the |my )?(?:medical )?(?:records|reports)$/.test(s))guideId='openRecords';
 }
 if(guideId){reset();return result('guide',{guideId},{handoff:true,reply:'I will show you the way. Follow the highlighted control.'});}
 const nav=s.replace(/^(?:please )?(?:open|go to|show(?: me)?|take me to|find)\s+(?:the\s+)?/,'');
 const navKey=pageNames[nav]?nav:nav.replace(/^my /,'');
 if(nav!==s&&pageNames[navKey]){const guides={chat:'newChat',records:'openRecords',appointments:'openAppointments',timeline:'openTimeline',routine:'openRoutine',watch:'openWatch',me:'editProfile','family-records':'openFamilyRecords',guide:'openGuidance',settings:'openSettings'};reset();return result('guide',{guideId:guides[pageNames[navKey]]},{handoff:true,reply:'I will show you the way. Follow the highlighted control.'});}
 if(/^(?:voice help|help me use (?:this|the app)|what can i (?:say|do))$/.test(s))return result('message',{}, {reply:'You can open any section, edit your profile, add a family member, upload or read a report, set a medicine or care reminder, prepare an appointment, fill ABHA card details, change language, or change text size. Tell me which task you want.'});
 if(flow){
   if(flow.kind==='select'){
     const choice=choose(text,flow.list);if(!choice)return ask('Please say the item number or its name. '+flow.list.map((x,i)=>`${i+1}: ${x.label}`).join('; '));
     const action=flow.action;reset();return result(action,choice,{handoff:['printReport','visitGuide','familyUpload'].includes(action)});
   }
   if(flow.kind==='form'){
     if(/^(?:done|finish|review|save|that's all)$/.test(s)) { if(!Object.keys(flow.values.changes).length)return ask('Choose a field by number or label first.');return finish('formDraft'); }
     if(!flow.field){const item=choose(text,flow.fields);if(!item)return ask('Which field? '+flow.fields.map((f,i)=>`${i+1}: ${f.label}`).join('; '));flow.field=item;return ask('What should I put for '+item.label+'?'+(item.options?.length?' Options: '+item.options.map(o=>o.label).join(', '):''));}
     const f=flow.field;let value=text;
     if(s==='clear'){if(f.required)return ask('This field is required. Please say a value.');value='';}
     if(f.type==='number'&&value&&(!/^\d+$/.test(value)||Number(value)<Number(f.min||0)||Number(value)>Number(f.max||100000)))return ask('Please give a number between '+(f.min||0)+' and '+(f.max||100000)+'.',f.selector);
     if(f.type==='date'&&value&&!/^20\d{2}-\d{2}-\d{2}$/.test(value))return ask('For this date field, say the date as year, month and day, such as 2026-11-30.',f.selector);
     if(f.options?.length){const option=f.options.find(o=>o.label.toLowerCase()===s||o.value.toLowerCase()===s);if(!option)return ask('Please choose '+f.options.map(o=>o.label).join(', '),f.selector);value=option.value;}
     flow.values.changes[f.selector]=value.slice(0,Number(f.maxLength)>0?Number(f.maxLength):1000);flow.field=null;return ask('That field is drafted. Say another field number or label, or done to review.');
   }
   if(flow.kind==='profile'){
     if(/^(?:done|finish|review|save|that's all|that is all)$/.test(s)){if(!Object.keys(flow.values).length)return ask('Which profile field should I change? '+Object.values(profileFields).join(', '));return finish('profileDraft');}
     const inline=text.match(/^(?:change |set |update )?(?:my )?(name|age|gender|sex|blood group|allergies|conditions|medicines|medications|notes)(?: is| to| are|:)?\s+(.+)$/i);
     if(inline){const aliases={sex:'gender','blood group':'blood',medicines:'meds',medications:'meds'};flow.field=aliases[inline[1].toLowerCase()]||inline[1].toLowerCase();return profileValue(inline[2]);}
     const key=fieldName(text);if(key){flow.field=key;return ask('What should I put for your '+profileFields[key]+'?');}
     if(flow.field)return profileValue(text);
     return ask('Say the field you want to change, or say done to review. '+Object.values(profileFields).join(', '));
   }
   if(flow.kind==='family'){
     const v=flow.values;
     if(flow.stage==='self'){if(!/^(father|mother|son|daughter|custom)$/.test(s))return ask('For your own family profile, say father, mother, son, daughter, or custom.');v.selfRole=s;flow.stage=s==='custom'?'selfName':'relation';return familyNext();}
     if(flow.stage==='selfName'){if(isSkip(text))return ask('Please say your name for the custom profile.');v.selfName=text;flow.stage='relation';return familyNext();}
     if(flow.stage==='relation'){const relation=s.replace(/^(?:add )?(?:my )?/,'');if(!/^(father|mother|son|daughter|custom)$/.test(relation))return ask('What is their relation? Say father, mother, son, daughter, or custom.');if(relation===(ctx.familyRole||v.selfRole))return ask('That relation is your own profile. Choose another relation or say custom.');v.relation=relation;flow.stage='name';return familyNext();}
     if(flow.stage==='name'){if(isSkip(text)||text.length>60)return ask('Please say a name up to sixty characters.');v.name=text;flow.stage='age';return familyNext();}
     if(flow.stage==='age'){if(!isSkip(text)&&(!/^\d{1,3}$/.test(text)||Number(text)>120))return ask('Please say an age between zero and 120, or skip.');v.age=isSkip(text)?'':text;return finish('familyDraft');}
   }
   if(flow.kind==='reminder'){
     if(flow.stage==='item'){
       const choice=choose(text,flow.list);if(!choice)return ask('Please choose by number or name. '+flow.list.map((x,i)=>`${i+1}: ${x.label}`).join('; '));Object.assign(flow.values,choice);flow.stage='time';return ask('At what exact time should I remind you? Include morning or evening.');
     }
     if(flow.stage==='time'){
       const t=clock(text,flow.pending);if(!t)return ask('Please say an exact time, such as eight thirty PM or 8:30 PM.');
       if(t.pending){flow.pending=t.pending;return ask(`Is that ${t.pending.hour} in the morning or afternoon?`);}
       flow.values.time=t.time;flow.pending=null;flow.stage='repeat';return ask('Every day, or which days of the week?');
     }
     if(flow.stage==='repeat'){
       const names=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
       const days=/\bweekdays\b/.test(s)?[1,2,3,4,5]:/\bweekends\b/.test(s)?[0,6]:names.flatMap((d,i)=>s.includes(d)?[i]:[]);
       if(!/\b(?:daily|every day|everyday)\b/.test(s)&&!days.length)return ask('Say every day, or list weekdays such as Monday and Thursday.');
       flow.values.days=days;return finish('reminderDraft');
     }
   }
   if(flow.kind==='abha'){
     if(flow.stage==='number'){const digits=text.replace(/\D/g,'');if(digits.length!==14)return ask('Please say the fourteen digits from your card, or cancel.','#abha-number');flow.values.number=digits;flow.stage='address';return ask('What is the ABHA address on your card? You can say skip and check it on screen.','#abha-address');}
     flow.values.address=isSkip(text)?'':text.replace(/\s+at\s+/gi,'@').replace(/\s+dot\s+/gi,'.').replace(/\s/g,'');return finish('abhaDraft');
   }
   if(flow.kind==='language'){const lang={english:'en',hindi:'hi',telugu:'te',tamil:'ta'}[s];if(!lang)return ask('Please choose English, Hindi, Telugu or Tamil.');reset();return result('language',{language:lang},{reply:'Changing the interface language.'});}
 }
 if(/^(?:fill|edit|correct|complete)(?: this| the| current)? form$/.test(s)){
   const form=ctx.form;if(!form||!form.fields.length)return result('message',{}, {reply:'Open the form you want to change first, then say fill this form. I can help with appointment, profile, family, card and report review fields.'});
   flow={kind:'form',fields:form.fields,values:{changes:{},target:form.target,event:form.event||''}};return ask('Which field should I fill? '+form.fields.map((f,i)=>`${i+1}: ${f.label}`).join('; '));
 }
 if(/\b(?:enable|turn on) notifications?\b/.test(s))return result('notifications',{}, {handoff:true});
 if(/\b(?:connect|set up) (?:a |my )?watch\b/.test(s))return {type:'action',action:'watch',values:{},reply:'Wearable provider sync is coming soon and is not active in this version yet.',handoff:false};
 if(/\b(?:review|correct|verify)\b/.test(s)&&/\b(?:report|record|prescription)\b/.test(s))return selectFlow('reviewReport',ctx.records||[],'reviewReport','Which report should we review?');
 if(/\b(?:edit|update|fill|change|set)\b/.test(s)&&/\b(?:profile|my name|my age|my blood|my allergies|my conditions|my medicines|my notes)\b/.test(s)){
   flow={kind:'profile',values:{}};
   const withoutProfile=text.replace(/\s+(?:in|on) (?:my )?profile$/i,'');
   if(!/^(?:edit|update|fill|change)(?: my)? profile$/i.test(s))return handle(withoutProfile);
   return ask('Which profile field should I change? '+Object.values(profileFields).join(', '));
 }
 if(/\b(?:add|edit|update|set up|setup)\b/.test(s)&&/\b(?:family|mother|father|son|daughter|member)\b/.test(s)){
   flow={kind:'family',values:{},stage:ctx.familyRole?'relation':'self'};
   const relation=s.match(/\b(mother|father|son|daughter)\b/)?.[1];if(relation)flow.values.requestedRelation=relation;
   return familyNext();
 }
 if((/\b(?:set|add|create|change)\b/.test(s)&&/\b(?:medicine|medication|care|pill|tablet)\b/.test(s)&&/\bremind/.test(s)) || (/^remind me\b/.test(s)&&!s.includes('appointment')&&!/\bin\s+(?:one|two|\d+)\s+(?:hour|hr|minute)/i.test(s))){
   const care=/\bcare\b/.test(s),list=care?(ctx.careSuggestions||[]):(ctx.medicines||[]);
   if(!list.length)return result('message',{}, {reply:care?'No saved report care suggestions are available. Upload a report first.':'No reviewed medicines are available. Please review and confirm a prescription first; I cannot guess medicine names or doses.'});
   flow={kind:'reminder',stage:'item',values:{type:care?'care':'medicine'},list};return ask('Which '+(care?'care suggestion':'reviewed medicine')+'? '+list.map((x,i)=>`${i+1}: ${x.label}`).join('; '));
 }
 if(/^remind me in\s+(?:one|two|\d+)\s+(?:hour|hr|minute)/i.test(s)){
   return result('message',{}, {reply:'Should I set that reminder for an appointment, a medicine, or a care suggestion?'});
 }
 if(/\b(?:fill|add|edit|enter|save)\b/.test(s)&&/\babha\b/.test(s)){flow={kind:'abha',stage:'number',values:{}};return ask('What is the fourteen-digit ABHA number printed on your card?');}
 if((/\b(?:switch|change|speak|talk|reply|respond|answer|chat|use|shift|set|turn\s+on)\b/.test(s)&&/\b(?:language|english|hindi|telugu|tamil)\b/.test(s))||/^(?:in\s+)?(?:english|hindi|telugu|tamil)(?:\s+(?:please|only|language|mode))?$/i.test(s)){
   const lang=Object.entries({english:'en',hindi:'hi',telugu:'te',tamil:'ta'}).find(([k])=>s.includes(k));if(lang)return result('language',{language:lang[1]},{reply:'Changing the language.'});flow={kind:'language',values:{}};return ask('Which language: English, Hindi, Telugu or Tamil?');
 }
 if(/\b(?:dark|light) (?:mode|theme)\b/.test(s))return result('theme',{theme:s.includes('dark')?'dark':'light'},{reply:'Changing the colour theme.'});
 if(/\b(?:larger|bigger|standard|normal|smaller) text\b|\breader mode\b/.test(s))return result('reader',{enabled:!(/standard|normal|smaller|off/.test(s))},{reply:'Changing text size.'});
 if(/\b(?:open|show|view)\b.*\breminders?\b/.test(s))return result('reminders',{}, {handoff:true,reply:'Here are your saved reminders.'});
 if(/\b(?:show|open|view)\b.*\bqr\b/.test(s))return result('qr',{}, {handoff:true,reply:'Here is your health QR screen.'});
 if(/\b(?:open|start|show)\b.*\btutorial\b/.test(s))return result('tutorial',{}, {handoff:true});
 if(/\b(?:download|export|backup)\b/.test(s)&&/\b(?:backup|health file|all records)\b/.test(s))return result('backup',{}, {handoff:true});
 if(/\bimport\b/.test(s)&&/\b(?:backup|health file|records)\b/.test(s))return result('import',{}, {handoff:true});
 if(/\b(?:scan|photo)\b/.test(s)&&/\babha\b/.test(s))return result('scanAbha',{}, {handoff:true});
 if(/\b(?:upload|add|take|scan)\b/.test(s)&&/\b(?:report|record|prescription|photo)\b/.test(s)){
   if(/\bfamily\b|\bmother\b|\bfather\b|\bson\b|\bdaughter\b/.test(s))return selectFlow('familyUpload',ctx.members||[],'familyUpload','Whose report is it?');
   return result(/\b(?:photo|camera|scan)\b/.test(s)?'camera':'upload',{}, {handoff:true});
 }
 if(/\b(?:generate|prepare|make|show)\b/.test(s)&&/\b(?:visit guide|doctor questions|questions for|appointment guide|guide for (?:my )?appointment)\b/.test(s))return selectFlow('visitGuide',ctx.appointments||[],'visitGuide','Which appointment?');
 if(/^(?:next|previous|more)(?: questions?| page)?$/.test(s)||/generate more questions/.test(s))return result(s.startsWith('previous')?'previousQuestions':s.startsWith('next')?'nextQuestions':'moreQuestions');
 if(/\b(?:read|listen|explain|open|print|download)\b/.test(s)&&/\b(?:report|record|summary)\b/.test(s)){
   const action=/print|download/.test(s)?'printReport':/read|listen|summary/.test(s)?'readReport':'selectReport';const list=ctx.records||[];
   if(!list.length)return result('upload',{}, {handoff:true});
   if(/\blatest|most recent|newest\b/.test(s))return result(action,list[0],{handoff:action==='printReport'});
   return selectFlow('records',list,action,'Which report?');
 }
 if(!flow && /^(?:show(?: me)?|open|go to|take me to|where is) (?:the |my )?[a-z]{1,8}$/.test(s)) return result('message',{}, {reply:`I didn't understand what you meant by “${nav || text}”. Please say or type your request again.`});
 return null;
 }
 function profileValue(value){
   const k=flow.field;let v=clean(value);
   if(k==='age'&&(!/^\d{1,3}$/.test(v)||Number(v)>130))return ask('Please say an age between zero and 130.','#prof-age');
   if(k==='gender'){const mapped={man:'male',woman:'female','prefer not to say':'unknown'}[v.toLowerCase()]||v.toLowerCase();if(!['male','female','other','unknown'].includes(mapped))return ask('Say male, female, other, or prefer not to say.','#prof-gender');v=mapped;}
   if(k==='blood'){v=v.toUpperCase().replace(/\s+POSITIVE/,'+').replace(/\s+NEGATIVE/,'-').replace(/\s/g,'');if(!/^(?:A|B|AB|O)[+-]$/.test(v))return ask('Please say a blood group such as O positive or AB negative.','#prof-blood');}
   if(v.length>1000)return ask('Please use a shorter value.');flow.values[k]=v;flow.field=null;return ask('I have drafted your '+profileFields[k]+'. Say another field to change, or done to review.');
 }
 function familyNext(){const v=flow.values;if(flow.stage==='self')return ask('First, which profile represents you: father, mother, son, daughter, or custom?');if(flow.stage==='selfName')return ask('What is your own name?');if(flow.stage==='relation'&&v.requestedRelation){const relation=v.requestedRelation;delete v.requestedRelation;if(relation!==(context().familyRole||v.selfRole)){v.relation=relation;flow.stage='name';}}
 return ask(flow.stage==='relation'?'Who would you like to add: father, mother, son, daughter, or custom?':flow.stage==='name'?'What is their full name?':'How old are they? Say skip if you do not know.');}
 return {handle,reset,isActive:()=>Boolean(flow)};
}
return {create,clock,choose,profileFields};
});
