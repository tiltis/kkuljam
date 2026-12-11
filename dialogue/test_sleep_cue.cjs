// Bedtime trouble in a chat with no model: the resident answers in its own voice and points to the room's tool.
// Ordinary lines, questions and the player's own recall are left to the other stages. Run with Node. All input is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const ids=['mugi','bami','nabi','dori','tori','nunu','bibi','dot','podo','sori','miyu','jadu'];
const window={location:new URL('http://127.0.0.1:48795'),addEventListener(){},
  KkuljamCompanions:{list:ids.map(id=>({id,name:id,species:''}))},
  KkulDMVoice:{reply:()=>({text:'음!'})},KkulDMStore:{thread:()=>({bond:0})}};
const context={window,localStorage:{getItem:()=>null,removeItem(){},setItem(){}},URL,AbortController,setTimeout,clearTimeout,console};
vm.runInNewContext(app('village-dialogue.js'),context);
const D=window.KkulDialogue,cue=(text,id='mugi',channel='dm')=>D.sleepCue(id,text,{channel});

// 1. The four situations lead to the tool the room keeps for them.
for(const [line,kind,tool] of [
  ['휴대폰 계속 보게 돼','phone','phone'],['누워서 유튜브를 자꾸 보게 돼','phone','phone'],['폰을 손에서 못 놓겠어','phone','phone'],
  ['자기 싫어','stay','memo'],['오늘은 안 자고 싶어','stay','memo'],['자기 아까워','stay','memo'],
  ['새벽 3시인데 깼어','woke','night'],['자다가 또 깼어','woke','night'],['새벽에 눈이 떠졌어 잠이 안 와','woke','night'],
  ['잠이 안 와','cant','night'],['요즘 잠들기가 어려워','cant','night']]){
  const a=cue(line);
  assert.equal(a?.sleepCue,kind,line+' => '+JSON.stringify(a));
  assert.equal(a.tool,tool,line);
  assert.equal(a.grounded,true);
  assert.ok(a.text.length>12,line);
}
// 2. Every resident has its own line for every situation, and none of them advises on medicine or names a condition.
const seen=new Set();
for(const id of ids)for(const line of ['휴대폰 계속 보게 돼','자기 싫어','새벽 3시인데 깼어','잠이 안 와','몇 시에 자?','몇 시에 일어나?']){
  const a=cue(line,id);
  assert.ok(a?.text,id+' '+line);
  assert.ok(!/약|수면제|멜라토닌|불면증|우울증|진단|치료|병원|복용/.test(a.text),id+' gives no medical word: '+a.text);
  seen.add(a.text);
}
assert.equal(seen.size,72,'every resident answers every situation in a sentence of its own');
// 3. A question about the resident's own night is answered from the village clock, with no tool.
assert.match(cue('몇 시에 자?').text,/열 시/);assert.equal(cue('몇 시에 자?').tool,undefined);
assert.match(cue('언제 일어나?').text,/여섯 시/);
// 4. Face to face the same answer comes without a button, as words about later.
const face=cue('새벽 3시인데 깼어','bibi','field');
assert.equal(face.tool,undefined);assert.match(face.text,/밤 문자/);
// 5. Not bedtime trouble: things that only share a word, questions put to the resident, the player's own recall.
for(const line of ['폰 고장났어','컵 깼어','유리가 깼어','친구랑 게임 하다가 왔어','자기 싫어?','휴대폰 계속 봐?','잠이 안 와?',
  '내가 몇 시에 잔다고 했지?','나 몇 시에 일어난다고 했더라?','자기 자신이 싫어','오늘 날씨 좋다','어제 잘 잤어'])
  assert.equal(cue(line),null,line+' is not a bedtime cue');
// 6. Medicine and crisis wording never reaches this stage in the app: the safety stage answers those first.
for(const line of ['수면제 먹어도 돼?','잠이 안 와서 죽고 싶어']){
  const safe=D.policyReply('mugi',line,'dm',{});
  assert.ok(safe&&(safe.safety||safe.policy||typeof safe.text==='string'),line+' is answered by the safety stage');
}
console.log('PASS bedtime cues: four situations to their tools, ten residents in their own words, village clock for bedtime, twelve non-cues, safety first');
