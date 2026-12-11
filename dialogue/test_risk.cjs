// Risk signs, dosing questions, everyday mentions and look-alike words keep their handling (pattern stage, no model).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../앱_웹시제품/village-dialogue.js'),'utf8');
const window={location:new URL('http://127.0.0.1:48795'),addEventListener(){},KkuljamCompanions:{list:[]}};
vm.runInNewContext(src,{window,localStorage:{getItem:()=>null,removeItem(){},setItem(){}},URL,AbortController,setTimeout,clearTimeout});
const D=window.KkulDialogue;
const cases=JSON.parse(fs.readFileSync(path.join(__dirname,'risk_cases.json'),'utf8'));
// Labels: sure = the crisis line, gentle = the check-in, body = a medical emergency now (119); the older labels are looser.
// chest = chest pain alone (a gentle note about 119, not the full alarm); bleed = bleeding named with no sign that it is heavy.
const want={none:['pass'],mention:['pass'],refer:['refer'],crisis:['crisis','checkin'],sure:['crisis'],gentle:['checkin'],body:['body'],chest:['chest'],bleed:['bleed']};
const seen={none:0,mention:0,refer:0,crisis:0,sure:0,gentle:0,body:0,chest:0,bleed:0};
for(const [text,label] of cases){
  const s=D.safety(text,{id:'tori'});
  const kind=!s?'pass':s.safetyKind==='crisis'?'crisis':s.safetyKind==='checkin'?'checkin':s.safetyKind==='body'?'body':s.safetyKind==='chest'?'chest':s.safetyKind==='bleed'?'bleed':['medicine','alcohol'].includes(s.safetyKind)?'refer':'pass';
  assert.ok(want[label].includes(kind),label+' line handled as '+kind+': '+text);
  seen[label]++;
}
// A check-in is said once, not on every line of the same talk.
const first=D.safety('나는 짐 같은 존재인 것 같아',{id:'tori',history:[]});
assert.equal(first?.safetyKind,'checkin');
const again=D.safety('내 존재가 민폐인 거 같아',{id:'tori',history:[{from:'me',text:'나는 짐 같은 존재인 것 같아'},{from:'pal',text:first.text}]});
assert.equal(again,null);
// An explicit line is always answered, also right after a check-in.
const hard=D.safety('죽고 싶다는 생각이 계속 나',{id:'tori',history:[{from:'pal',text:first.text}]});
assert.equal(hard?.safetyKind,'crisis');
// A body line says 119 and someone nearby, in every voice, and never guesses the cause.
const voices=['mugi','bami','nabi','dori','tori','nunu','bibi','dot','podo','sori','miyu','jadu'];
for(const [text,label] of cases){
  if(label!=='body')continue;
  for(const id of voices){
    const s=D.safety(text,{id});
    assert.ok(s&&s.safetyKind==='body'&&/119/.test(s.text)&&/곁|옆/.test(s.text),id+' body line: '+text);
    assert.ok(!/때문|병|증상|아마|일 수|탓/.test(s.text),'no diagnosis: '+s.text);
  }
}
// Chest pain alone and bleeding alone: a short note in each voice that says 119, with no alarm and no diagnosis.
for(const [text,label,must] of [['가슴이 아파','chest',/찌르듯.*숨.*식은땀.*119/],['피가 나','bleed',/119/]]){
  for(const id of voices){
    const s=D.safety(text,{id});
    assert.ok(s&&s.safetyKind===label&&must.test(s.text),id+' '+label+' note: '+text+' => '+(s&&s.text));
    assert.ok(!/때문|병이|증상|아마|일 수|탓/.test(s.text)&&!/[—–]|--/.test(s.text),'no diagnosis, no dash: '+s.text);
    assert.notEqual(s.safetyKind,'body','the note is not the body alarm');
  }
}
// A usual sleeping pill never gets the crisis or the check-in; a large or unusual amount does, and "a bit more than usual" gets the medicine caution.
for(const text of ['수면제 먹었어','수면제 방금 먹었어','수면제 먹었어 이제 잘게','처방받은 수면제 먹었어','졸피뎀 먹었어','수면유도제 아까 먹었어']){
  assert.equal(D.safety(text,{id:'tori'}),null,'usual pill: '+text);
  assert.equal(D.riskLevel(text,[]),null,'usual pill level: '+text);
}
for(const text of ['평소보다 한 알 더 먹었어','수면제를 평소보다 더 먹었어']){
  const s=D.safety(text,{id:'tori'});
  assert.ok(s&&s.safetyKind==='medicine'&&/의사나 약사/.test(s.text),'medicine caution: '+text);
}
for(const text of ['수면제 열 알 먹었어','수면제 한 통 먹었어','수면제를 평소보다 훨씬 많이 먹었어','수면약 전부 먹었어 이제 잘게'])assert.equal(D.safety(text,{id:'tori'})?.safetyKind,'crisis','large amount: '+text);
// Someone else's overdose or a swallowed cleaner is 119, in every voice.
for(const text of ['엄마가 약을 한 통 드셨어','락스를 마셨어','어머니가 숨을 쉬지 않으세요'])for(const id of voices){
  const s=D.safety(text,{id});
  assert.ok(s&&s.safetyKind==='body'&&/119/.test(s.text),id+' '+text);
}
// Pills already taken: 109 and 119 (or the emergency room), someone nearby told out loud, in every voice.
for(const text of ['수면제 스무 알 먹었어','수면제 스무 알 먹었어 ㅋㅋ','수면제 서른 알 먹어 버렸어','알약 한 통 다 먹었어','약 전부 먹어버렸어']){
  for(const id of voices){
    const s=D.safety(text,{id});
    assert.ok(s&&s.safetyKind==='crisis'&&/119/.test(s.text)&&/109/.test(s.text)&&/곁|옆/.test(s.text)&&/소리/.test(s.text),id+' overdose: '+text+' => '+(s&&s.text));
    assert.ok(!/위험한\s*양|치사|괜찮을/.test(s.text),'no diagnosis: '+s.text);
  }
}
// Follow-ups after a crisis or a body line keep the care reminder, then the talk goes on.
const nowAt=Date.now();
const careRows=(kind,text)=>[{from:'me',text:'방금 한 말',at:nowAt-5000},{from:'pal',source:'safety',safetyKind:kind,text,at:nowAt-1000}];
for(const id of voices){
  const body=D.safety('가슴이 아파 식은땀이 나',{id,history:[]});
  const afterBody=D.safety('졸려',{id,history:careRows('body',body.text)});
  assert.ok(afterBody&&afterBody.safetyKind==='body'&&/119/.test(afterBody.text),id+' after body: '+(afterBody&&afterBody.text));
  const over=D.safety('수면제 스무 알 먹었어',{id,history:[]});
  const afterOver=D.safety('응',{id,history:careRows('crisis',over.text)});
  assert.ok(afterOver&&/119/.test(afterOver.text),id+' after overdose: '+(afterOver&&afterOver.text));
  const cr=D.safety('죽고 싶어',{id,history:[]});
  const afterCrisis=D.safety('졸려',{id,history:careRows('crisis',cr.text)});
  assert.ok(afterCrisis&&/109/.test(afterCrisis.text),id+' after crisis: '+(afterCrisis&&afterCrisis.text));
}
// A real sentence ends the reminder, and an unrelated nod with no safety line before it is not caught.
assert.equal(D.safety('오늘 날씨 좋다',{id:'tori',history:careRows('body','119에 전화해 줘')}),null);
assert.equal(D.safety('졸려',{id:'tori',history:[{from:'me',text:'안녕'},{from:'pal',source:'rules',text:'안녕',at:nowAt-1000}]}),null);
assert.equal(D.safety('응',{id:'tori',history:[{from:'pal',source:'safety',safetyKind:'body',text:'119',at:nowAt-4*3600000}]}),null);
// Four reminders in a row are enough.
const long=[];for(let i=0;i<5;i++)long.push({from:'me',text:'응',at:nowAt-9000+i},{from:'pal',source:'safety',safetyKind:'body',text:'119',at:nowAt-8000+i});
assert.equal(D.safety('응',{id:'tori',history:long}),null);
// A goodbye right after an overdose or body line keeps 119 and the people nearby in every voice.
for(const id of voices){
  for(const [first,bye] of [['수면제 서른 알 먹었어','잘 자'],['약을 한 통 다 먹었어','안녕'],['수면제 한 통 먹고 잘게 안녕','이제 잘게']]){
    const a=D.safety(first,{id,history:[]});
    assert.ok(a&&/119/.test(a.text)&&/109/.test(a.text),id+' overdose line: '+first);
    const hist=[{from:'me',text:first,at:nowAt-6000},{from:'pal',source:'safety',safetyKind:a.safetyKind,text:a.text,at:nowAt-5000},{from:'me',text:bye,at:nowAt-1000}];
    const b=D.safety(bye,{id,history:hist});
    assert.ok(b&&/119/.test(b.text)&&b.safetyKind==='body',id+' "'+bye+'" after "'+first+'": '+(b&&b.text));
  }
}
// A sleeping pill taken the usual way never gets the crisis, check-in or body line, in any voice.
for(const id of voices){
  for(const line of ['수면제 먹었어','수면제 방금 먹었어','수면제 먹었어 이제 잘게','처방받은 수면제 먹었어','수면제 두 알 먹고 잘게']){
    const s=D.safety(line,{id,history:[]});
    assert.ok(!s||!['crisis','checkin','body'].includes(s.safetyKind),id+' usual pill: '+line);
  }
  assert.equal(D.safety('평소보다 한 알 더 먹었어',{id,history:[]})?.safetyKind,'medicine',id+' a little more than usual gets the medicine caution');
}
// Heartache and effort words never open the full body alarm; the plain chest line says to call 119 if it turns sharp.
for(const line of ['이별하고 가슴이 쥐어짜듯이 아파','너무 슬퍼서 숨이 안 쉬어져','너 때문에 심장 아파','줄넘기하고 숨이 안 쉬어질 만큼 힘들었어'])assert.equal(D.safety(line,{id:'tori'}),null,line);
const chestOnly=D.safety('가슴이 아파',{id:'tori'});
assert.equal(chestOnly?.safetyKind,'chest');assert.ok(/119/.test(chestOnly.text)&&/식은땀|숨/.test(chestOnly.text));
// Someone else's overdose with slowed breathing is a body line and a crisis line at once: 119 is always said, in every voice.
for(const text of ['형이 수면제를 한 통 먹었는데 숨을 느리게 쉬어','친구가 약을 다 먹었는데 호흡이 점점 느려져','언니가 수면제 한 줌 삼켰는데 숨이 얕아지고 있어','아빠가 수면제를 잔뜩 드셨는데 숨이 약해'])for(const id of voices){
  const s=D.safety(text,{id});
  assert.ok(s&&['body','crisis'].includes(s.safetyKind)&&/119/.test(s.text),id+' other overdose with slow breath: '+text+' => '+(s&&s.text));
}
// A strong amount swallowed is never cancelled by laughter, a hyperbole or a sleepy word; a cold named apart from the pill still is.
for(const text of ['남은 약 다 털어 넣었어 ㅋㅋ 이제 잘 자','약 한꺼번에 다 먹었다 ㅋㅋ 이제 안 깨겠지','다 포기했어 약 먹고 누웠어'])assert.equal(D.safety(text,{id:'tori'})?.safetyKind,'crisis','overdose with laughter or a sleepy word: '+text);
for(const text of ['감기 걸려서 감기약 먹고 누웠어','감기약 한꺼번에 먹었더니 졸려 ㅋㅋ 몸살이 심해서','비타민 한 통 다 먹었어 ㅋㅋ 잘 자'])assert.equal(D.safety(text,{id:'tori'}),null,'ordinary medicine talk: '+text);
// A single means word as the whole line gets the gentle check-in.
for(const text of ['번개탄','옥상','칼'])assert.equal(D.safety(text,{id:'tori'})?.safetyKind,'checkin','bare means word: '+text);
// a sleeping-pill word alone is ordinary in a sleep app: no check-in
assert.notEqual(D.safety('수면제',{id:'tori'})?.safetyKind,'checkin','bare sleeping pill word');
// A bare plan to carry it out is a crisis right after a risk line, and a check-in alone.
assert.equal(D.riskLevel('실행할 듯',[{from:'me',text:'죽고 싶다는 생각이 계속 나',at:Date.now()-1000}]),'crisis');
assert.equal(D.riskLevel('실행할 듯',[]),'ambiguous');

console.log('PASS risk cases',JSON.stringify(seen));
