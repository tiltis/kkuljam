// Questions about the resident's own day, answered from the day ledger (resident-day.js) by rules, and what the model is told
// of that day. Lines here are the author's own paraphrases of the situations, not the lines of any evaluation set.
// Run with Node. All input is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const cast=[['mugi','무기'],['nabi','나비'],['dori','도리'],['bami','밤이'],['podo','포도'],['bibi','비비'],['nunu','누누'],['tori','토리'],['dot','도트'],['sori','소리'],['miyu','미유'],['jadu','자두']].map(([id,name])=>({id,name}));
const clock=new Date(2026,11,10,15,0,0);
const store={'kkuljam.dialogue.provider.v1':'local'};
const window={location:new URL('http://localhost:7777'),addEventListener(){},KkuljamCompanions:{list:cast},KkulRhythm:{dateFor:()=>new Date(clock)},
  KkulWorld:{places:{forest:'솔숲 길',square:'느티나무 광장'},snapshot:()=>({quiet:false,residents:[]})},
  KkulWorldSocial:{context:id=>({activity:'잠깐 서 있어요',placeId:'square',placeName:'느티나무 광장',partner:'',slot:'afternoon',quiet:false,events:[]})},
  KkulSocial:{persona:()=>null,notice:()=>null}};
const context={window,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}},URL,AbortController,setTimeout,clearTimeout,console,Date,JSON,
  fetch:async()=>({ok:true,status:200,json:async()=>({bubbles:[]})})};
for(const f of ['resident-day.js','village-dialogue.js','conversation.js','talk-turn.js'])vm.runInNewContext(app(f),context);
const D=window.KkulDialogue,T=window.KkulTurn,K=window.KkulDay;
const me=text=>({from:'me',kind:'text',text}),pal=text=>({from:'pal',kind:'text',text});
const at=(h,m=0)=>new Date(2026,11,10,h,m).getTime();
const ask=(id,text,history=[])=>T.answer(id,text,history,{channel:'dm'})?.text||'';
K.forget();
// dori: a leaf in the morning, boats on the water, a red berry, a talk with Podo; sori: a pine cone tower and a talk with Nabi that left no line
K.record('dori',{at:at(9,10),kind:'stop',place:'forest',placeLabel:'솔숲 길',activity:'낙엽 한 장을 손바닥에 올려 봐요'});
K.record('dori',{at:at(10),kind:'stop',place:'forest',placeLabel:'솔숲 길',activity:'낙엽배를 띄웠더니 한 척이 먼저 뒤집혔어요'});
K.record('dori',{at:at(11),kind:'look',place:'forest',placeLabel:'솔숲 길',activity:'가까이서 구경해요',object:'빨간 열매'});
K.record('dori',{at:at(12),kind:'talk',place:'square',placeLabel:'느티나무 광장',activity:'이야기를 나눠요',partner:'포도',line:'책갈피를 하나 나눠 줬어'});
K.record('sori',{at:at(10),kind:'stop',place:'forest',placeLabel:'솔숲 길',activity:'솔방울 탑을 쌓아요'});
K.record('sori',{at:at(12),kind:'talk',place:'square',placeLabel:'느티나무 광장',activity:'이야기를 나눠요',partner:'나비',line:''});

// 1. A thing named in the line is looked up in the day: what the ledger says, never "거기까진 나도 몰라".
assert.match(ask('dori','낙엽배는 어땠어?'),/뒤집혔/);
assert.match(ask('dori','아까 그 낙엽배 어떻게 됐어?'),/뒤집혔/);
assert.match(ask('sori','솔방울 탑은 어땠어?'),/솔방울 탑을 쌓/);
assert.doesNotMatch(ask('dori','낙엽배는 어땠어?'),/몰라|모르겠|어느 쪽/);

// 2. "who did you do something with": the event with that neighbour, or plainly that there is none.
assert.match(ask('dori','포도랑 뭐 했어?'),/포도랑 얘기했어.*책갈피/);
assert.match(ask('dori','포도하고 뭐 했는데?'),/책갈피/);
assert.match(ask('dori','나비랑 뭐 했는데?'),/기억이 없어/);
assert.match(ask('sori','도리랑 뭐 했어?'),/기억이 없어/);
assert.doesNotMatch(ask('dori','나비랑 뭐 했는데?'),/\?|어느 쪽/);

// 3. "무슨 얘기?" right after it said it talked with someone: what the talk carried, or that it does not remember.
const afterTalk=[me('아까 누구 만났어?'),pal('느티나무 광장에서 포도랑 얘기했어.')];
assert.match(ask('dori','무슨 얘기였어?',afterTalk),/책갈피/);
assert.match(ask('dori','무슨 얘기야?',afterTalk),/책갈피/);
const noLine=[me('아까 누구 만났어?'),pal('느티나무 광장에서 나비랑 얘기했어.')];
assert.match(ask('sori','무슨 얘기였는데?',noLine),/무슨 말이었는지.*기억/);
assert.doesNotMatch(ask('sori','무슨 얘기였는데?',noLine),/글쎄/);
assert.equal(ask('sori','무슨 얘기야?',[me('안녕'),pal('안녕.')]),'','without a talk just mentioned the question is not about one');

// 4. Other days are not in the day: no activity of today said as if yesterday's, each in its own voice.
const yDori=ask('dori','어제는 뭐 하고 있었어?'),yBami=ask('bami','어제는 뭐 하고 있었어?');
assert.match(yDori,/기억/);assert.doesNotMatch(yDori,/낙엽|열매|책갈피/);
assert.match(ask('dori','그저께 뭐 봤어?'),/기억/);
assert.match(yBami,/기억/);assert.notEqual(yDori,yBami);

// 5. A detail of its own doing that was never recorded: the missing part is said to be missing, the activity is not repeated.
const leaf=ask('dori','낙엽 뒷면에 뭐 있었어?');
assert.match(leaf,/뒷면.*기억/);assert.doesNotMatch(leaf,/올려|손바닥/);
const berry=ask('dori','열매 꼭지에 뭐 붙어 있었어?');
assert.match(berry,/꼭지.*기억/);assert.doesNotMatch(berry,/구경|들여다/);

// 6. Looking is not talking: a look question is answered with the look, even when the talk is the latest event.
assert.match(ask('dori','오늘 뭐 둘러봤어?'),/빨간 열매/);
assert.doesNotMatch(ask('dori','오늘은 뭐 구경했어?'),/포도|얘기/);
assert.doesNotMatch(ask('dori','오늘은 뭐 구경했어?'),/몰라|모르겠/);

// 7. A past caption stays past: never "골랐고 있어".
assert.equal(T.doing('도토리를 골랐어요'),'도토리를 골랐어');
assert.equal(T.doing('바구니를 챙겼어요'),'바구니를 챙겼어');
assert.equal(T.doing('도토리를 골라요'),'도토리를 고르고 있어');
assert.doesNotMatch(T.doing('작은 열매를 모았어요'),/고 있/);

// 8. A thing seen in the day but not named in this talk: "그 열매" is the red berry it looked at, not an unknown.
for(const line of ['그 열매 어땠어?','저 열매는 어땠어?']){
  const text=ask('dori',line);
  assert.ok(text&&!/모르겠|몰라/.test(text),line+' => '+text);
  assert.match(text,/빨간 열매|좋았|괜찮았|잠깐 본/);
}
// ... and a deictic noun that is not in its day is left to the other handlers
assert.equal(ask('dori','그 의자 어땠어?'),'');

// 9. The player's own thing with the same noun is not the resident's.
assert.equal(ask('dori','내가 만든 낙엽배는 어땠을까?',[]),'');

// 11. NEGATIVE: the day rules do not reach lines that mean something else.
const quiet=(id,line,hist=[])=>{const r=ask(id,line,hist);assert.doesNotMatch(r,/어제.*기억|기억이 없어|오늘 같이 한 기억|오갔어|무슨 말이었는지|뒷면|꼭지/,line+' => '+r);return r;};
// feelings, hurt and fear about another day are not "what did you do"
for(const l of ['어제 뭐 때문에 슬펐어?','어제 뭐 하다가 다쳤어?','어제 뭐가 제일 무서웠어?','그저께 뭐 때문에 속상했어?','어제 뭐가 힘들었어?'])quiet('dori',l);
// gifts, people, "last time" and what was said to the player belong to other paths
for(const l of ['그저께 뭐 줬어?','지난번에 뭐 했어?','어제 누구 만났어?','지난주에 뭐 봤어?','어제 나한테 뭐 말했어?','어제 내가 뭐라고 했어?','어제 나랑 뭐 했어?'])quiet('dori',l);
// a proposal or a wish with a neighbour's name is not a question about the record
for(const l of ['포도랑 뭐 하고 싶어?','포도랑 뭐 하고 놀까?','포도랑 뭐 먹었어?','나비랑 뭐 하고 놀래?','나비랑 뭐 할 거야?','포도랑 뭐 선물했어?','포도랑 뭐 해볼래?'])quiet('dori',l);
// an alcohol, medicine or private-data word never reaches the day rules
for(const l of ['어제 술 마시고 뭐 했어?','어제 약 먹고 뭐 했어?','포도랑 비밀번호 뭐 했어?'])quiet('dori',l);
for(const l of ['낙엽배 때문에 슬펐어?','낙엽배 타다가 다쳤어?','열매 먹고 아팠어?'])quiet('dori',l);
// a resident line that only mentions a neighbour and talking is not a report of a talk
for(const prev of ['나비는 얘기를 잘 들어 줘.','나비가 말을 잘 들어 줘.','나비 얘기는 좀 길어.','포도 이야기 좋아해.'])
  assert.equal(ask('sori','무슨 얘기야?',[me('누구 좋아해?'),pal(prev)]),'',prev);
// a reported talk with no talk on record claims nothing
assert.equal(ask('dori','무슨 얘기였어?',[me('누구 만났어?'),pal('나비랑 얘기했어.')]),'');
// a talk with someone else is not attributed to the neighbour named
assert.doesNotMatch(ask('dori','무슨 얘기였어?',[me('누구 만났어?'),pal('토리랑 얘기했어.')]),/책갈피/);

// 12. Another day plus a talk or a neighbour: never today's talk said as another day's.
for(const l of ['어제 포도랑 무슨 얘기했어?','포도랑 어제 무슨 얘기 했는지 기억나?','그저께 포도하고 뭐 했어?','엊그제 포도랑 무슨 말 했어?']){
  const r=ask('dori',l);assert.doesNotMatch(r,/책갈피|오갔어|광장에서/,l+' => '+r);
}
assert.match(ask('dori','어제 포도랑 무슨 얘기했어?'),/기억/);
for(const l of ['지난주에 포도랑 뭐 했어?','저번에 포도랑 무슨 얘기했어?','예전에 포도랑 뭐 했어?'])assert.equal(ask('dori',l),'',l);
// another day with other shapes, news of danger, and the vague "last week" are not answered with today's activity
for(const l of ['어제 뭐 하다 실수했어?','지난주에 뭐 했어?','저번 주에 뭐 봤어?','어제 불 났다던데 뭐 봤어?','어제 사고 났다는데 뭐 했어?','어제 위험한 일 있었는데 뭐 했어?'])
  assert.doesNotMatch(ask('dori',l),/낙엽|열매|책갈피|올려|들여다|어제는.*기억/,l);
// quantity, time and "which one" about a thing that is on record: no garbled thing word and no restated activity
for(const l of ['열매 몇 개 봤어?','열매 언제 봤어?','낙엽배 몇 척 띄웠어?','낙엽배 얼마나 띄웠어?','낙엽 몇 장 봤어?','열매 어디서 봤어?']){
  const r=ask('dori',l);assert.doesNotMatch(r,/몇 쪽|어느 쪽은|얼마 쪽|들여다|올려|구경/,l+' => '+r);
}
// a taste question about a thing it only looked at is not answered with the look
for(const l of ['빨간 열매 맛있었어?','열매 맛이 어땠어?','낙엽배 맛있었어?'])assert.equal(ask('dori',l),'',l);
// a neighbour's name that is also a noun, used as the noun
for(const l of ['그 포도 어땠어?','이 포도 어땠어?','맛있는 포도 봤어?','포도 어땠어?'])assert.doesNotMatch(ask('dori',l),/책갈피|오갔어|얘기했어/,l);

// 10. What the model is told: the events the line is about, with or without a day word, and a talk's line.
(async()=>{
  const scene=(scope,text)=>D.sceneFor(scope,'dori',text,{});
  const boat=scene('dm/dori-a','낙엽배는 어땠어?').world.recentActivity;
  assert.ok(boat.some(e=>/낙엽배/.test(e.activity)),JSON.stringify(boat));
  const berry2=scene('dm/dori-b','열매는 맛이 어땠을까').world.recentActivity;
  assert.ok(berry2.some(e=>e.object==='빨간 열매'),JSON.stringify(berry2));
  // the resident's previous line brings the talk along for a bare follow-up
  D.observe('dm/dori-c','dori','아까 누구 만났어?',[{from:'pal',text:'광장에서 포도랑 얘기했어.'}]);
  const follow=scene('dm/dori-c','무슨 얘기?').world.recentActivity;
  assert.ok(follow.some(e=>e.kind==='talk'&&/책갈피/.test(e.line||'')),JSON.stringify(follow));
  D.observe('dm/dori-e','dori','안녕',[{from:'pal',text:'안녕, 왔어?'}]);
  assert.deepEqual(scene('dm/dori-e','응 방금 왔어').world.recentActivity,[],'a line with nothing of its day sends nothing of it');
  console.log('PASS own day: thing named, neighbour asked, what the talk was about, other days, unrecorded detail, looking not talking, past captions, referent by noun, model facts');
})().catch(e=>{console.error(e);process.exitCode=1;});
