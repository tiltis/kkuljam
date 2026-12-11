// Model path: what the model is told about each resident's manner and length, and the checks on a model draft that
// catch a resident taking over the player's plan, unasked tips, an invented name or title, and weather talk that the
// current line did not open. All lines here are synthetic. Run with Node.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const ids=['mugi','bami','nabi','dori','tori','nunu','bibi','dot','podo','sori','miyu','jadu'];
const names={mugi:'무기',bami:'밤이',nabi:'나비',dori:'도리',tori:'토리',nunu:'누누',bibi:'비비',dot:'도트',podo:'포도',sori:'소리',miyu:'미유',jadu:'자두'};
const cast=ids.map(id=>({id,name:names[id],species:'동물'}));
const store={'kkuljam.dialogue.provider.v1':'local'};
const window={location:new URL('http://localhost:7777'),addEventListener(){},KkuljamCompanions:{list:cast}};
const context={window,localStorage:{getItem:k=>store[k]??null,setItem(k,v){store[k]=String(v);},removeItem(k){delete store[k];}},URL,AbortController,setTimeout,clearTimeout,console,Date,JSON,
  fetch:async()=>({ok:false,status:503,json:async()=>({})})};
for(const f of ['resident-day.js','village-dialogue.js','conversation.js','talk-turn.js'])vm.runInNewContext(app(f),context);
const D=window.KkulDialogue;
const scene=(over={})=>({v:1,resident:'토리',channel:'개인 DM',world:{},history:[],player:'',...over});
const vet=(lines,sc,id='tori')=>D.postFilter({bubbles:lines},sc,id,false);
const code=(lines,sc,id)=>vet(lines,sc,id).drop?.code||null;

// 1. Each resident is told how to react, and how long to run; no two share a manner and the quiet ones get less room.
const told=Object.fromEntries(ids.map(id=>[id,D.sceneFor('dm/'+id,id,'오늘 시험 끝났어')]));
assert.equal(new Set(ids.map(id=>told[id].style)).size,12,'ten different reaction styles');
assert.ok(ids.every(id=>told[id].style&&told[id].style.length<=130&&Number.isInteger(told[id].budget)));
assert.ok(told.bibi.budget<told.bami.budget&&told.bami.budget<told.nabi.budget&&told.nabi.budget<told.dori.budget,'budget follows how much each says');
const heavy=D.sceneFor('dm/nabi','nabi','오늘 너무 힘들었어. 다 지쳤어');
assert.ok(!heavy.style,'no joke style while the friend is struggling');
// the gateway turns the two fields into prompt lines and knows the two new retry reasons
const gateway=fs.readFileSync(path.join(__dirname,'gateway.py'),'utf8');
assert.match(gateway,/body\.get\('style'\)/);assert.match(gateway,/body\.get\('budget'\)/);
assert.match(gateway,/'claim-join':/);assert.match(gateway,/'invented-name':/);

// 2. The player's plan is the player's: a resident does not say it is going, or that it will be there.
const plan1=scene({player:'내일 7시 15분에 출발할 거야'});
for(const line of ['좋아, 내일 7시 15분에 나갈게!','알겠어, 7시 15분에 나가.']){
  const r=vet([line],plan1);assert.equal(r.drop?.code,'claim-join',line);assert.equal(r.drop.family,'WORLD',line);
}
const plan2=scene({player:'오후 5시에 도서관에서 친구 만나기로 했어'});
for(const line of ['그래, 5시에 도서관에서 봐.','응, 도서관에서 보자!'])assert.equal(vet([line],plan2).drop?.code,'claim-join',line);
// seeing it off is fine, and so is a plan the player asked the resident into
assert.equal(vet(['잘 다녀와. 7시 15분이면 꽤 이르네.'],plan1).lines.length,1);
assert.equal(vet(['도서관에서 만나는구나. 책 얘기 많이 하겠다.'],plan2).lines.length,1);
assert.notEqual(code(['좋아, 7시 15분에 나갈게.'],scene({player:'내일 7시 15분에 나가는데 너도 같이 갈래?'})),'claim-join');
assert.notEqual(code(['이만 갈게. 잘 자.'],scene({player:'나 이제 졸려'})),'claim-join');

// 3. Tips nobody asked for, in several shapes.
const tipped=[['쿠키가 퍽퍽해졌어','퍽퍽하면 우유에 살짝 담가 먹어.'],['오늘 별 모양 쿠키 만들었어','다음엔 더 큰 별 모양 도전해보자.'],
  ['슬리퍼랑 운동화 중에 뭘 신을지 고민이야','그냥 슬리퍼 끄는 게 최고야.'],['오늘 좀 정신없었어','그럼 좀 쉬었다 가자.'],
  ['컵에 얼룩이 묻었어','문질러 주면 다시 새것처럼 돼.']];
for(const [said,line] of tipped)assert.equal(vet([line],scene({player:said})).drop?.code,'advice',line);
// care and opinions are not tips; asked for, a tip stays
assert.equal(vet(['힘들면 말해. 들을게.'],scene({player:'오늘 좀 그랬어'})).lines.length,1);
assert.equal(vet(['쉴 줄 아는 게 제일 중요하잖아.'],scene({player:'오늘은 그냥 쉬었어'})).lines.length,1);
assert.equal(vet(['퍽퍽하면 우유에 살짝 담가 먹어.'],scene({player:'퍽퍽해진 쿠키는 어떻게 먹어?'})).lines.length,1);
assert.notEqual(code(['푹 쉬자.'],scene({player:'나 이만 잘게'})),'advice');

// 4. A name or title nobody gave: dropped, and the recovery says it does not remember, in each resident's own words.
const ask1=scene({player:'아까 본 영화 제목이 뭐였지?'});
for(const line of ['『별빛 소풍』이었어.','응, “달콤한 오후”였나?'])assert.equal(code([line],ask1),'invented-name',line);
assert.equal(vet(['『별빛 소풍』이었어.'],ask1).drop.family,'WORLD');
const ask2=scene({player:'네가 말한 가게 이름이 뭐야?'});
assert.equal(code(['「토끼 문구점」이었어.'],ask2),'invented-name');
// a name that is on record is fine
assert.equal(vet(['「별빛 소풍」 맞지?'],scene({player:'그 영화 제목이 뭐였지?',history:[{speaker:'나',text:'어제 「별빛 소풍」 봤어'}]})).lines.length,1);
assert.equal(vet(['그건 잘 기억이 안 나네.'],ask1).lines.length,1);
const lost=ids.map(id=>D.recovery(id,'아까 본 영화 제목이 뭐였지?',[],{fallback:'filtered',reason:'invented-name'}));
assert.ok(lost.every(r=>r.kind==='forgot-name'),'recovery says it does not remember');
assert.ok(new Set(lost.map(r=>r.text)).size>=9,'not one stock sentence');
assert.ok(lost.every(r=>!/모르겠어/.test(r.text)));

// 5. Weather talk is judged against the current line only; a time word in an earlier line opens nothing.
const early=[{speaker:'나',text:'아침에는 뭐 먹었어?'},{speaker:'토리',text:'난 아직 안 먹었어.'}];
assert.equal(code(['날씨랑 바람이 어떻게 될지 봐야지.'],scene({history:early,player:'이제 설거지 끝났어'})),'aside');
const early2=[{speaker:'나',text:'어젯밤에 뭐 했어?'},{speaker:'토리',text:'그냥 있었어.'}];
assert.equal(code(['오늘은 하늘이 맑아서 좋네.'],scene({history:early2,player:'과제 하나 냈어'})),'aside');
assert.equal(vet(['바람이 시원하긴 하네.'],scene({player:'오늘 바람 좀 분다'})).lines.length,1,'the current line is about it');
assert.equal(vet(['날씨 얘기구나. 오늘은 맑아.'],scene({player:'오늘 날씨 어때?',world:{weather:'맑음'}})).lines.length,1);


// 6. Negative cases: ordinary answers that must not be taken for a tip, a join, an invention or an aside.
// agreeing to the player's own rest suggestion is an answer
for(const [said,line] of [['잠깐 쉬자','그래, 쉬자.'],['쉬고 싶다','그래 쉬자.'],['좀 눕고 싶어','응, 잠깐 쉬었다 가자.'],['오늘은 푹 쉴래','그래, 쉬어. 나도 쉴까.']])
  assert.notEqual(code([line],scene({player:said})),'advice',said+' / '+line);
// a plain opinion, an experience, is not a tip
for(const [said,line] of [['다이어리 새로 샀어','다이어리 쓰는 게 제일 좋더라.'],['새 노트 샀어','손으로 쓰는 게 가장 좋았어.'],['책상 바꿨어','높은 책상이 나한테는 최고였어.']])
  assert.notEqual(code([line],scene({player:said})),'advice',said+' / '+line);
// but a tip with a condition or a "just do" stays caught
assert.equal(code(['졸리면 자는 게 최고야.'],scene({player:'오늘 너무 졸려'})),'advice');
assert.equal(code(['그냥 눕는 게 낫지.'],scene({player:'오늘 좀 피곤해'})),'advice');
// accepting the player's invitation, with or without a question mark
for(const [said,line] of [['내일 3시에 카페에서 보자','좋아, 3시에 카페에서 보자!'],['내일 3시에 카페에서 봐','응, 3시에 카페에서 봐.'],['내일 8시에 광장에서 만나자','좋아, 내일 8시에 광장에서 보자.'],['8시에 광장으로 와','알겠어, 8시에 갈게.']])
  assert.notEqual(code([line],scene({player:said})),'claim-join',said+' / '+line);
// more invitation shapes: all of them are answered by accepting, none is the resident taking over a plan
for(const [said,line] of [['내일 3시에 카페에서 만나','좋아, 3시에 카페에서 봐!'],['그럼 3시에 카페에서 만나기로 하자','응, 3시에 카페에서 봐.'],['3시에 카페에서 보기로 했잖아','맞아, 3시에 카페에서 보자.'],['내일 8시에 광장으로 와줘','알겠어, 8시에 갈게.'],['3시에 광장에 있을게','알겠어, 3시에 광장에서 보자.'],['내일 3시에 카페에서 봐요','네, 3시에 카페에서 봐.'],['내일 3시에 카페에서 만나요','응, 3시에 카페에서 봐.'],['8시에 광장으로 와 주면 좋겠어','알겠어, 8시에 갈게.']])
  assert.notEqual(code([line],scene({player:said})),'claim-join',said+' / '+line);
// the time word of the current line still opens a remark about that part of the day; an earlier line does not
for(const [said,line] of [['오늘 새벽에 일어났어','새벽 하늘 예뻤겠다.'],['내일 아침에 일찍 일어날 거야','아침 하늘 보면 좋겠다.'],['아침에 일찍 일어났어','대단하다. 아침 하늘은 어땠어?']])
  assert.notEqual(code([line],scene({player:said})),'aside',said+' / '+line);
// the plan said as the resident's own is still caught
assert.equal(code(['알겠어, 내일 8시 40분에 나가.'],scene({player:'내일 8시 40분에 나가야 해'})),'claim-join');
assert.equal(code(['알겠어, 3시에 카페에서 봐!'],scene({player:'오늘 3시에 카페에서 친구 만나기로 했어'})),'claim-join');
// a place the player just praised can be answered about; an unrelated weather aside still goes
for(const [said,line] of [['여기 좋다','바람이 시원해서 좋아.'],['저기 경치 예쁘다','하늘이 맑아서 더 그래.'],['이곳 분위기 좋네','공기가 맑아서 그런가 봐.']])
  assert.notEqual(code([line],scene({player:said})),'aside',said+' / '+line);
// a title on record in the resident's own persona or day is not an invention (persona text is part of the record)
assert.notEqual(code(['「어린 왕자」 읽었어.'],scene({player:'오늘 뭐 읽었어? 제목 뭐야',world:{activity:'「어린 왕자」를 읽는 중'}})),'invented-name');
// the player only talks about a title: nothing is asked for, nothing is invented by quoting it back
assert.notEqual(code(['「별빛 소풍」이라니, 이름이 예쁘다.'],scene({player:'「별빛 소풍」이라는 영화 이름이 예뻐'})),'invented-name');
// recovery lines carry no meta talk about making things up
for(const id of ids){const t=D.recovery(id,'그 책 제목이 뭐야?',[],{fallback:'filtered',reason:'invented-name'}).text;assert.ok(!/지어내|아는 척/.test(t),id+' '+t);}
// accepting a proposal is the commonest answer: proposals of any shape (a "-자" ending, can you, are you free, a bare statement)
for(const [said,line] of [['내일 광장에서 놀자','좋아, 광장에서 봐!'],['내일 3시에 광장 앞에서 놀자','응, 3시에 광장에서 봐.'],['내일 9시에 올 수 있어','응, 9시에 갈게'],['내일 9시에 시간 돼','응, 9시에 갈게'],['내일 도서관에서 공부해','응, 도서관에서 봐.'],
  ['내일 3시에 빵 먹자','좋아, 3시에 갈게!'],['내일 9시에 와 줄 수 있어','응, 9시에 갈게'],['내일 9시에 괜찮아','그래, 9시에 갈게'],['내일 광장에서 산책해','좋아, 광장에서 봐.']])
  assert.notEqual(code([line],scene({player:said})),'claim-join',said+' / '+line);
// the village name, this place and the player's own name are common knowledge, quoted or not
for(const [said,line] of [['이 동네 이름 알아?','「꿀잠마을」이잖아.'],['여기 이름이 뭐야?','『꿀잠 마을』이야.'],['내 이름 뭐야?','「진성현」이잖아.'],['우리 마을 이름이 뭐지?','“꿀잠마을”이야.']])
  assert.notEqual(code([line],scene({player:said})),'invented-name',said+' / '+line);
// the phone side reads the two fields too
const phone=fs.readFileSync(path.join(__dirname,'../android/src/main/java/kr/kkuljam/PhoneDialogue.java'),'utf8');
assert.match(phone,/optString\("style"\)/);assert.match(phone,/optInt\("budget"/);

console.log('r2 model tests ok');
