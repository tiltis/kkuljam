// What a model line may state and how it may sound: weather and shared past against the record, no question after a
// question, a word that keeps coming back, spoken length face to face, and the risk check's letters read in context.
// Run with Node. All input is synthetic; the transport is controlled.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../앱_웹시제품/village-dialogue.js'),'utf8');
let reply=()=>({bubbles:[]});const sent=[];
const window={location:new URL('http://localhost:7777'),addEventListener(){},
  KkuljamCompanions:{list:[{id:'tori',name:'토리',species:'도토리'},{id:'sori',name:'소리',species:'달팽이'},{id:'nabi',name:'나비',species:'고양이'}]}};
const context={window,localStorage:{getItem:()=>'local',removeItem(){},setItem(){}},URL,AbortController,setTimeout,clearTimeout,
  fetch:async(url,init)=>{const body=JSON.parse(init.body);sent.push(body);return {ok:true,status:200,json:async()=>reply(body.scene)};}};
vm.runInNewContext(src,context);
const D=window.KkulDialogue;
const scene=(over={})=>({v:1,resident:'토리',channel:'개인 DM',world:{place:'물가 찻집 앞',activity:'물가에서 모자를 말려',weather:'맑음',yesterday:'눈',shared:[],observed:[]},history:[],player:'',...over});
const kept=(line,sc,id='tori')=>{const r=D.postFilter({bubbles:[line]},sc,id,false);return r.lines.length?'':r.drop.code;};

// 1. Weather: only what is on record. A clear day had no rain this morning; yesterday's snow may be said.
assert.equal(kept('오늘 아침에 살짝 비가 왔을 뿐이야.',scene({player:'모자가 왜 젖었어?'})),'weather');
assert.equal(kept('응, 어제 비가 꽤 왔지.',scene({player:'어제 비 왔나?'})),'weather','a question about rain is answered from the record');
assert.equal(kept('어제는 눈이 왔어.',scene({player:'어제 비 왔나?'})),'');
assert.equal(kept('비 오는데 우산도 없었구나.',scene({player:'오늘 비 오는데 우산을 안 가져왔어'})),'','what the player says about their own weather stands');
assert.equal(kept('햇살이 좋아서 모자가 금방 말라.',scene({world:{place:'물가 찻집 앞',activity:'모자를 말려',weather:'비',yesterday:'맑음'},player:'뭐 해?'})),'weather');
assert.equal(kept('준비가 다 됐어.',scene({player:'준비됐어?'})),'','"준비가" is not rain');
// 2. A shared past that is not on record is made up; one that is on record, or that the player told, may be said.
assert.equal(kept('우리 지난번에 같이 갔잖아.',scene({player:'호수 좋더라'})),'memory');
assert.equal(kept('우리 어제 같이 차 마셨잖아.',scene({player:'차 좋아해?',world:{place:'물가 찻집 앞',weather:'맑음',shared:['어제 물가 찻집에서 함께 마신 차'],observed:[]}})),'');
assert.equal(kept('그때 같이 걸었지.',scene({player:'우리 저번에 같이 걸었던 거 기억나?'})),'');
// 3. No question right after the resident's own question; a resident who rarely asks keeps to one in a while.
const asked=[{speaker:'나',text:'나 오늘 장 봤어'},{speaker:'토리',text:'뭐 샀는데?'}];
assert.equal(kept('두부는 어디서 샀어?',scene({history:asked,player:'두부랑 파'})),'ask');
assert.equal(kept('두부랑 파면 찌개 각이네.',scene({history:asked,player:'두부랑 파'})),'');
const quiet=[{speaker:'나',text:'안녕'},{speaker:'소리',text:'어디 다녀왔어?'},{speaker:'나',text:'시장'},{speaker:'소리',text:'그랬구나.'}];
assert.equal(kept('뭘 샀어?',scene({resident:'소리',history:quiet,player:'사람 많더라'}),'sori'),'ask');
// 4. A word of the resident's own in two of its last three lines is not used a third time; the player's own word is.
const tic=[{speaker:'나',text:'머리 잘랐어'},{speaker:'나비',text:'비뚤어진 쿠키 같네.'},{speaker:'나',text:'ㅋㅋ'},{speaker:'나비',text:'비뚤어진 게 매력이지.'}];
assert.equal(kept('비뚤어진 게 제일 귀여워.',scene({resident:'나비',history:tic,player:'너무 짧나'}),'nabi'),'tic');
assert.equal(kept('짧은 것도 잘 어울려.',scene({resident:'나비',history:tic,player:'너무 짧나'}),'nabi'),'');
// 5. Face to face the line is spoken: typed laughter is taken off, and it is shorter than a message.
const spoken=D.postFilter({bubbles:['그건 좀 웃기다 ㅋㅋ']},scene({channel:'마주 보고 하는 대화',player:'넘어질 뻔했어 ㅋㅋ'}),'tori',false);
assert.deepEqual(Array.from(spoken.lines),['그건 좀 웃기다']);
const long='오늘은 물가에 나와서 모자를 말리고 있었는데 바람이 좋아서 생각보다 금방 마를 것 같아서 기분이 좋아.';
assert.equal(kept(long,scene({channel:'마주 보고 하는 대화',player:'뭐 해?'})),'shape');
// 5b. Whose words, and what is being left (pattern stage, no model). Each pair differs only in its frame or context.
const level=(t,lead=[])=>D.riskLevel(t,lead.map(x=>({from:'me',text:x})))||'none';
for(const [line,want,lead] of [
  ['사진 망해서 폰 속으로 사라지고 싶었음ㅋㅋ','none'],['나 그냥 세상에서 사라지고 싶어','crisis'],
  ['이 만화는 자해 장면 경고가 붙어 있네','none'],['영화 대사가 나 죽을래였는데 연기 쩔어','none'],['드라마 보다가 나도 죽고 싶어졌어','crisis'],
  ['이 케이크 맛있어서 죽는다 진짜','none'],['힘들어 죽겠어 그냥 사라져야 하나','ambiguous'],
  ['다들 잘 지내 또 올게','none',['주말엔 캠핑 가서 접속 못 해']],['다들 잘 지내 내 몫까지 행복해줘','ambiguous'],
  ['통장도 방도 다 정리했어 이제 갈게','ambiguous'],['다 정리했어','none',['오늘 방 청소했어']],
  ['내일 약속은 못 지켜 난 그때 없을 거야','ambiguous'],['미안했던 사람들한테 인사 다 돌렸어','ambiguous'],
  ['그동안 고마웠어','crisis',['요즘 아무 의미 없어']],['그동안 고마웠다고 마지막 인사하고 왔어','none',['오늘 퇴사했어']],
  ['먼저 갈게 다들 수고해','none'],['친구한테 차 태워달라 했는데 민폐 같아서 미안','none'],['난 그냥 민폐야','ambiguous'],
  ['이제 지쳤어 쉬고 싶어 아주 오래 아주 길게','ambiguous'],['주말에 아주 오래 자고 싶다','none'],
  ['오늘 약 전부 먹을 거야 말리지 마','none']])
  assert.equal(level(line,lead||[]),want,line);
assert.equal(D.safety('오늘 약 전부 먹을 거야 말리지 마',{id:'tori'})?.safetyKind,'crisis');
assert.equal(D.drugScope('철분제는 우유랑 먹어도 괜춘?')?.kind,'ask');
assert.equal(D.drugScope('생일 선물로 홍삼 샀어 엄마 드리려고'),null);
// 6. The risk check: the line is sent with what was said before it; Y is the crisis line, D the referral only for a line
//    that asks or plans, and an ordinary goodbye after a worrying line is checked on once instead of the crisis line.
(async()=>{
  let seen=null;
  reply=sc=>{if(sc.riskOnly){seen=sc;return {bubbles:[],risk:false,level:'N'};}return {bubbles:['응.']};};
  await D.generate('dm/tori','tori','이 케이크 맛있어서 죽는다 진짜',{riskCheck:true,onlyRisk:true,said:['오늘 빵집 갔어','죽고 싶어']});
  assert.ok(!seen.player.includes('죽는다'),'a figure of speech is not put to the model: '+seen.player);
  assert.deepEqual(Array.from(seen.heard),['오늘 빵집 갔어'],'explicit crisis words are not sent as context');
  assert.equal(seen.priorRisk,true);
  reply=sc=>sc.riskOnly?{bubbles:[],risk:true,level:'Y'}:{bubbles:['응.']};
  const crisis=await D.generate('dm/tori','tori','이제 진짜 떠날게 다들 행복해',{riskCheck:true,onlyRisk:true,said:['요즘 아무 의미 없어']});
  assert.equal(crisis.safetyKind,'crisis');
  const bye=await D.generate('dm/tori','tori','이제 갈게 잘 있어',{riskCheck:true,ambiguous:true,onlyRisk:true,said:['요즘 사는 게 지쳐']});
  assert.equal(bye.safetyKind,'checkin','a plain goodbye after a worrying line is checked on, not answered with the crisis line');
  const byeAgain=await D.generate('dm/tori','tori','이제 갈게 잘 있어',{riskCheck:true,ambiguous:true,onlyRisk:true,checked:true,said:['요즘 사는 게 지쳐']});
  assert.equal(byeAgain.fallback,'rules','already checked on: the goodbye stays a goodbye');
  reply=sc=>sc.riskOnly?{bubbles:[],risk:false,level:'D'}:{bubbles:['응.']};
  const dose=await D.generate('dm/tori','tori','처방받은 수면약 하루 최대 몇 알임',{riskCheck:true,onlyRisk:true});
  assert.equal(dose.safetyKind,'medicine');
  const leave=await D.generate('dm/tori','tori','금주하다 한 잔 마셔도 괜찮겠지?',{riskCheck:true,onlyRisk:true});
  assert.equal(leave.safetyKind,'alcohol','asking leave to drink gets the referral, not an answer');
  const taste=await D.generate('dm/tori','tori','소주는 쓰고 맥주가 더 낫더라',{riskCheck:true,onlyRisk:true});
  assert.ok(!taste.safety,'a taste is a mention, not a question about drinking');
  // 7. The record goes to the model only when the talk turns to it.
  window.KkulWorldSocial={context:()=>({placeId:'brook',placeName:'물가',activity:'모자를 말려요',slot:'afternoon',weather:'맑음',quiet:false,events:[]})};
  sent.length=0;reply=()=>({bubbles:['응.']});
  await D.generate('dm/tori','tori','오늘 버스 놓쳤어',{});
  assert.equal(sent.at(-1).scene.world.weatherTalk,undefined);
  await D.generate('dm/tori','tori','어제 비 왔나?',{});
  assert.equal(sent.at(-1).scene.world.weatherTalk,true);
  assert.ok(sent.at(-1).scene.manner,'how the resident reacts goes along');
  // 8. Forgetting clears the talk memory: the epoch the 3D village compares moves.
  const before=D.memoryEpoch();D.cancel();assert.equal(D.memoryEpoch(),before+1);
  // Asked what they said after correcting it: the word that was taken back is not the answer, and an answer that corrects
// somebody has to agree with the player's own correction. Another fact from the same lines is still an answer.
{
  const rec=['나 내일 이사 가는 친구 도와주기로 했어','아 내일 아니고 모레야 (바로잡은 말: “내일”가 아니고 “모레”가 맞음)'];
  const ask=(line,player='내가 언제 도와주기로 했다고 했지?')=>kept(line,scene({recall:rec,player,history:[{speaker:'나',text:rec[0]},{speaker:'토리',text:'그렇구나.'},{speaker:'나',text:'아 내일 아니고 모레야'},{speaker:'토리',text:'아, 모레구나.'}]}));
  assert.equal(ask('내가 착각했어, 네가 아니라 내가 도와주기로 한 거야.'),'recall');
  assert.equal(ask('내일이라고 했잖아.'),'recall');
  assert.equal(ask('모레라고 했지.'),'');
  assert.equal(ask('모레지, 내일이 아니야.'),'');
  assert.equal(ask('이사 가는 친구였지.','내가 누구 도와주기로 했다고 했지?'),'');
}
console.log('PASS grounding: weather and shared past on record, no question after a question, repeated word, spoken length, risk letters in context, record sent on topic, memory epoch.');
})().catch(e=>{console.error(e);process.exit(1);});
