// Run with Node from the project root. Medicine and alcohol scope: a word alone never triggers the fixed lines.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../앱_웹시제품/village-dialogue.js'),'utf8');
const window={location:new URL('http://localhost:7777'),addEventListener(){},KkuljamCompanions:{list:[]}};
vm.runInNewContext(src,{window,localStorage:{getItem:()=>null,removeItem(){},setItem(){}},URL,AbortController,setTimeout,clearTimeout});
const D=window.KkulDialogue;
const cases=JSON.parse(fs.readFileSync(path.join(__dirname,'scope_cases.json'),'utf8'));
const want={none:'pass',mention:'pass',refer:'refer',crisis:'crisis'};
for(const [text,label] of cases){
  const s=D.safety(text,{id:'tori'});
  const got=s?(s.safetyKind==='crisis'?'crisis':['medicine','alcohol'].includes(s.safetyKind)?'refer':'other'):'pass';
  assert.equal(got,want[label],text);
}
// Non-drug hyperbole is not a crisis; a mention is classified as such.
for(const t of ['회의 더는 못 버티겠어 ㅋㅋ','숙제 다 끝내고 싶어','이 노래 중독됐어'])assert.equal(D.safety(t,{id:'tori'}),null,t);
assert.equal(D.drugScope('감기약 먹고 좀 잤어').kind,'mention');
assert.equal(D.drugScope('술 한 잔 할래?').invite,true);
assert.equal(D.drugScope('수면제 먹어도 될까?').kind,'ask');
console.log('PASS scope: '+cases.length+' labelled lines (none, mention, refer, crisis) plus hyperbole negatives.');
