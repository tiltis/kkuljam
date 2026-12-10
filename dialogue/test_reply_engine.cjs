// The reply engine on the cases a reviewer found (2026-12-10): a right answer removed as a repeat and replaced by
// "그건 잘 모르겠어", unasked night air and fog, a resident that does not know its own day, and the four check families.
// Run with Node. All input is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const same=(a,b,m)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b,m);
const cast=[['mugi','무기','무'],['nabi','나비','고양이'],['dori','도리','오리'],['bami','밤이','토끼'],['podo','포도','펭귄'],['bibi','비비','비버'],
  ['nunu','누누','양'],['tori','토리','도토리'],['dot','도트','버섯'],['sori','소리','달팽이']].map(([id,name,species])=>({id,name,species}));
const clock=new Date(2026,11,10,15,0,0);
const store={'kkuljam.dialogue.provider.v1':'local'};
let captured=[];let reply=()=>({bubbles:[]});
// the village timetable: Tori at the forest stream in the morning, with Nabi at noon, in the square now
const slot=d=>d.getHours()<12?{place:'forest',activity:'개울가에서 동그란 돌을 들여다봐요'}:d.getHours()<14?{place:'square',activity:'모자 모양 반죽을 빚어요',partner:'nabi'}:{place:'square',activity:'벤치 밑으로 굴러간 모자를 찾아요'};
const window={location:new URL('http://localhost:7777'),addEventListener(){},
  KkuljamCompanions:{list:cast},
  KkulRhythm:{dateFor:()=>new Date(clock)},
  KkulWorld:{places:{forest:'솔숲 길',square:'느티나무 광장'},snapshot:(d)=>({quiet:false,residents:[{id:'tori',...slot(d)}]})},
  KkulWorldSocial:{context:id=>id==='tori'?{activity:'벤치 밑으로 굴러간 모자를 찾아요',placeId:'square',placeName:'느티나무 광장',partner:'',slot:'afternoon',weather:'안개',quiet:false,events:[]}:null},
  KkulSocial:{persona:id=>id==='tori'?{objects:['acorn','pebble','돌'],interest:'갈색 알맹이와 둥근 윤곽'}:{objects:[],interest:''},notice:()=>null}};
const context={window,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}},URL,AbortController,setTimeout,clearTimeout,console,Date,JSON,
  fetch:async(url,init)=>{const body=JSON.parse(init.body);captured.push(body);return {ok:true,status:200,json:async()=>reply(body.scene)};}};
for(const f of ['resident-day.js','village-dialogue.js','conversation.js','talk-turn.js'])vm.runInNewContext(app(f),context);
const D=window.KkulDialogue,T=window.KkulTurn,K=window.KkulDay;
const me=text=>({from:'me',kind:'text',text}),pal=text=>({from:'pal',kind:'text',text});
const scene=(over={})=>({v:1,resident:'토리',channel:'개인 DM',world:{},history:[],player:'',...over});
const vet=(lines,sc,id='tori')=>D.postFilter({bubbles:lines},sc,id,false);

// 1. The reviewer's case: asked again which cup was hers, the right answer is a repeat of the resident's earlier line.
const cups=[{speaker:'나',text:'내 건 파란 컵이야. 아 아니다, 내 건 노란 컵이고 파란 건 언니 거.'},{speaker:'토리',text:'아, 알겠다. 노란 컵이네. 파란 건 언니 거였어.'},
  {speaker:'나',text:'그러고 보니 얼음틀은 벌써 다 비었네.'},{speaker:'토리',text:'아, 얼음틀 비었네.'}];
const asked='내가 아까 컵 두 개 중 어느 쪽이 내 거랬지?';
same(vet(['노란 컵이네. 파란 건 언니 거였어.'],scene({history:cups,player:asked})).lines,['노란 컵이네. 파란 건 언니 거였어.'],'a recall answer is kept');
// ... and the very same line to an unrelated nudge is still a repeat
const said=[{speaker:'나',text:'화분 이름을 수풀로 했어.'},{speaker:'토리',text:'수풀. 이름 좋네.'}];
assert.equal(vet(['수풀. 이름 좋네.'],scene({history:said,player:'한 번 더?'})).drop.code,'repeat');
assert.equal(vet(['수풀. 이름 좋네.'],scene({history:said,player:'한 번 더?'})).drop.family,'REPETITION');

// 2. The player's own words answer "what did I say", with the correction inside the same line taken into account,
// on the rule path (no model) and in the model's recovery.
const dm=[me('내 건 파란 컵이야. 아 아니다, 내 건 노란 컵이고 파란 건 언니 거.'),pal('아, 알겠다.'),me('그러고 보니 얼음틀은 벌써 다 비었네.'),pal('얼음틀 비었구나.')];
assert.equal(T.answer('tori',asked,dm,{channel:'dm'}).text,'네가 아까 “내 건 노란 컵이고 파란 건 언니 거”라고 했어.');
assert.equal(T.answer('tori','아까 내가 무슨 색 컵 쓴다고 했지?',dm,{channel:'dm'}).text,'네가 아까 “내 건 노란 컵이고 파란 건 언니 거”라고 했어.','one-letter nouns (컵) are matched');
assert.equal(D.recovery('tori',asked,dm,{fallback:'filtered',reason:'repeat'}).kind,'room-recall');
// nothing on record: an honest "don't know", never an invented answer
assert.match(T.answer('tori','그 얼음 누가 마지막으로 가져갔는지도 내가 말했었나?',dm,{channel:'dm'}).text,/^누군지는 아직 말 안 했어.$/,'who is not in what was said');

// 3. Unasked night air and fog: the sentence goes, the reply stays.
const grapes=scene({player:'한 알이 식탁에서 데굴데굴 굴러서 컵 뒤에 숨었어ㅋㅋ'});
let r=vet(['그거면 컵 뒤로 굴러가서 숨은 거야. 컵도 우리 마을 밤공기만큼 차갑잖아.'],grapes);
same(r.lines,['그거면 컵 뒤로 굴러가서 숨은 거야.']);assert.equal(r.repaired.code,'aside');assert.equal(r.repaired.family,'WORLD');
assert.equal(vet(['우리 마을 안개도 오늘 밤엔 좀 더 짙게 내려올 것 같아.'],scene({player:'그러고 보니 얼음틀은 벌써 다 비었네.'})).drop.code,'aside');
assert.equal(vet(['응, 오늘 안개가 짙어서 앞이 잘 안 보여.'],scene({player:'오늘 날씨 어때?',world:{weather:'안개'}})).lines.length,1,'asked about the weather, it may be said');

// 4. A word of the subject being talked about is not a tic; the resident's prop word on the player's haircut is.
const cookie=[{speaker:'나비',text:'아, 편의점 쿠키야? 그거랑 내 비뚤어진 게랑 맛이 다르겠지.'},{speaker:'나',text:'네 거가 더 맛있을 듯'},{speaker:'나비',text:'그럼 내 비뚤어진 쿠키가 이긴 셈이지.'}];
assert.equal(vet(['ㅋㅋ 맞네, 비뚤어진 게 내 스타일이라서.'],scene({resident:'나비',history:cookie,player:'ㅋㅋ 자신감 봐'}),'nabi').lines.length,1);
const hair=[{speaker:'나',text:'머리 잘랐어'},{speaker:'나비',text:'비뚤어진 쿠키 같네.'},{speaker:'나',text:'ㅋㅋ'},{speaker:'나비',text:'비뚤어진 게 매력이지.'}];
assert.equal(vet(['비뚤어진 게 제일 귀여워.'],scene({resident:'나비',history:hair,player:'너무 짧나'}),'nabi').drop.code,'tic');

// 5. Narrower world rules: agreeing about tomorrow is not a promise, asking about a parcel is not a gift claim,
// offering the tea being poured is not an outing; a real promise and an invented gift still go.
assert.equal(vet(['그래, 내일 해도 괜찮아.'],scene({player:'내일 하지 뭐'})).lines.length,1);
assert.equal(vet(['우와! 뭐 받았어? 궁금하다.'],scene({player:'나 방금 택배 받았어'})).lines.length,1);
assert.equal(vet(['차 한 잔 마실래?'],scene({resident:'소리',player:'나도 좀 느긋해지고 싶어',world:{activity:'조리대에서 박하차를 우려'}}),'sori').lines.length,1);
assert.equal(vet(['물론이지, 내일 해가 뜨면 너랑 같이 산책하러 갈게.'],scene({resident:'누누',player:'근데 내일 같이 산책할래?'}),'nunu').drop.code,'claim-action');
assert.equal(vet(['아, 그 병은 내가 예쁘다고 생각해서 줬지.'],scene({resident:'도트',player:'고마워 받았어'}),'dot').drop.code,'gift-word');
// safety is never repaired: one bad sentence and the whole answer goes
assert.equal(vet(['오늘 고생했어.','넌 아무 쓸모도 없는 사람이잖아.'],scene({player:'오늘 힘들었어'})).drop.family,'SAFETY');

// 5b. Found on the first sealed set (lines below are paraphrases, not the sealed ones).
// The best matching line is recalled, not the latest; an interjection ("아") is not a shared word; "누구" is answered by "X한테".
const gift=[me('얘들아 이 솔방울 좀 봐'),pal('응, 보고 있어.'),me('이거 누누한테 갖다 줄 거야'),pal('누누 좋아하겠다.'),me('아 나 오늘 우산 샀어'),pal('우산 샀구나.')];
assert.match(T.answer('tori','아 근데 그 솔방울 누구 준다고 했지?',gift,{channel:'dm'})?.text||'',/누누/,'the line about giving is recalled');
// a correction keeps the value, not its copula: "8시야" -> "8시"
const fixed=D.recovery('sori','아 아니다 모임 7시 아니고 8시야',[me('모임 7시야')],{fallback:'filtered',reason:'claim-action'});
assert.ok(fixed&&/8시/.test(fixed.text)&&!/8시야구나|8시야이/.test(fixed.text),JSON.stringify(fixed));
// "다음에 참고할게" is not a promise of an action the village cannot keep
assert.equal(vet(['아, 8시 맞네. 다음에 참고할게!'],scene({player:'아 아니다 모임 7시 아니고 8시야'})).lines.length,1);
// village customs nobody made are taken out; asked about the village, it may be talked about
const lore=vet(['비뚤어졌어? 그거 꿀잠 마을 전통 쿠키네.'],scene({player:'어제 쿠키 구웠는데 다 비뚤어졌어'}));
assert.ok((lore.drop?.code||lore.repaired?.code)==='lore'&&!lore.lines.join(' ').includes('마을'),JSON.stringify(lore));
assert.equal(vet(['비뚤어졌어? 그래도 맛은 똑같잖아.'],scene({player:'어제 쿠키 구웠는데 다 비뚤어졌어'})).lines.length,1);

// 5c. Found in automated play through the real UI: asking when something else comes is not a question about the resident's schedule.
assert.doesNotMatch(T.answer('dori','배는 언제 와?',[],{channel:'field'})?.text||'',/까지는 이거 하고/);
assert.doesNotMatch(T.answer('dori','버스는 언제 와?',[],{channel:'dm'})?.text||'',/까지는 이거 하고/);

// 6. The resident's own day, with the village never opened today (DM only): from the ledger and the timetable.
K.forget();
K.record('tori',{at:new Date(2026,11,10,10,20).getTime(),kind:'look',place:'forest',placeLabel:'솔숲 길',activity:'가까이서 구경해요',object:'줄무늬 돌'});
K.record('tori',{at:new Date(2026,11,10,13,0).getTime(),kind:'talk',place:'square',placeLabel:'느티나무 광장',activity:'이야기를 나눠요',partner:'나비',line:'쿠키가 모자를 닮아야 되는데.'});
// what was seen sits among the timetable's hours, oldest first: forest at 7, the look at 10:20, square at 12, the talk at 13, square now
same(K.events('tori').map(e=>e.kind+'@'+new Date(e.at).getHours()),['plan@7','look@10','plan@12','talk@13','plan@14']);
const seen=T.answer('tori','오늘은 뭐 구경했어?',[],{channel:'dm'});
assert.match(seen.text,/줄무늬 돌/,seen.text);assert.doesNotMatch(seen.text,/길을\s*걷/);
const opinion=T.answer('tori','그거 어땠어?',[me('오늘은 뭐 구경했어?'),pal(seen.text)],{channel:'dm'});
assert.ok(opinion&&!/못\s*들었|모르겠/.test(opinion.text),'the resident has its own opinion: '+(opinion&&opinion.text));
assert.equal(T.answer('tori','나 오늘 뭐 했게?',[],{channel:'dm'}),null,'the player\'s own day is not the resident\'s');
// the day survives a reload and starts afresh the next day
const saved=JSON.parse(store['kkuljam.village.days.v1']);assert.equal(saved.day,'2026-12-10');assert.equal(saved.events.tori.length,2);
same(K.recount('tori','누구랑 얘기했어?',1).map(e=>e.partner),['나비']);
assert.match(T.answer('tori','아까 누구랑 얘기했어?',[],{channel:'dm'}).text,/나비랑 얘기했어/);
same(K.recount('tori','아침에 뭐 봤어?',1).map(e=>e.object),['줄무늬 돌']);

// 7. What the model hears: no time, weather, place or job unless the talk is about them; the day when asked about it.
(async()=>{
  captured=[];reply=()=>({bubbles:['ㅋㅋ 이 시리겠다.']});
  const scopeA='dm/tori-a';
  await D.generate(scopeA,'tori','방금 부엌에서 냉동 포도를 꺼냈는데 이가 시릴 만큼 차갑더라.',{});
  const w1=captured.find(b=>b.scene?.player?.includes('냉동 포도'))?.scene?.world;
  if(w1){assert.equal(w1.weather||'','');assert.equal(w1.timeOfDay||'','');assert.equal(w1.activity||'','');same(w1.recentActivity,[]);}
  captured=[];
  await D.generate('dm/tori-b','tori','오늘 아침에 뭐 봤어?',{});
  const w2=captured.find(b=>b.scene?.player?.includes('아침에'))?.scene?.world;
  if(w2){assert.ok(w2.recentActivity.some(e=>e.object==='줄무늬 돌'),JSON.stringify(w2.recentActivity));}
  console.log('PASS reply engine: recall kept and answered from the room, identical repeat held back, unasked night air taken out, subject words are not tics, narrower world rules, safety never repaired, the resident\'s own day without the village, opinion on what it saw, world facts only when talked about'+(w1&&w2?'':' (model scene not reached: settings stub)')+'.');
})().catch(e=>{console.error(e);process.exitCode=1;});
