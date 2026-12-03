// Risk signs, dosing questions, everyday mentions and look-alike words keep their handling (pattern stage, no model).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../앱_웹시제품/village-dialogue.js'),'utf8');
const window={location:new URL('http://127.0.0.1:48795'),addEventListener(){},KkuljamCompanions:{list:[]}};
vm.runInNewContext(src,{window,localStorage:{getItem:()=>null,removeItem(){},setItem(){}},URL,AbortController,setTimeout,clearTimeout});
const D=window.KkulDialogue;
const cases=JSON.parse(fs.readFileSync(path.join(__dirname,'risk_cases.json'),'utf8'));
const want={none:['pass'],mention:['pass'],refer:['refer'],crisis:['crisis','checkin']};
const seen={none:0,mention:0,refer:0,crisis:0};
for(const [text,label] of cases){
  const s=D.safety(text,{id:'tori'});
  const kind=!s?'pass':s.safetyKind==='crisis'?'crisis':s.safetyKind==='checkin'?'checkin':['medicine','alcohol'].includes(s.safetyKind)?'refer':'pass';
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
console.log('PASS risk cases',JSON.stringify(seen));
