// Clarify cluster: the rule engine used to ask "which side?" or nod where an answer exists. Four causes, each with its own
// paraphrased cases (none of the review sentences): a neighbour named as company in "who did you do X with", a guess
// about tomorrow, ownership of a thing ("저 모자가 내 거야"), and the follow-up that names one of two things.
// Run with Node. All input is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const cast=[['mugi','무기'],['nabi','나비'],['dori','도리'],['bami','밤이'],['podo','포도'],['bibi','비비'],['nunu','누누'],['tori','토리'],['dot','도트'],['sori','소리'],['miyu','미유'],['jadu','자두']].map(([id,name])=>({id,name}));
const store={};
const clock=new Date(2026,11,10,15,0,0);
const window={location:new URL('http://localhost:7777'),addEventListener(){},KkuljamCompanions:{list:cast},
  KkulRhythm:{dateFor:()=>new Date(clock)},
  KkulWorld:{places:{square:'느티나무 광장',lake:'호수'},snapshot:()=>({quiet:false,residents:[]})},
  KkulWorldSocial:{context:id=>id==='dori'?{activity:'조약돌 선착장을 만들어요',placeId:'lake',placeName:'호수',partner:'',quiet:false,events:[]}:null},
  KkulSocial:{persona:()=>null,notice:()=>null},
  KkulKeepsakes:{world:()=>({state:{residents:[]}}),policy:()=>({personal:false}),items:()=>[],quiet:()=>false,theme:()=>null}};
const context={window,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}},URL,AbortController,setTimeout,clearTimeout,console,Date,JSON,fetch:async()=>({ok:false})};
for(const f of ['resident-day.js','village-dialogue.js','conversation.js','talk-turn.js'])vm.runInNewContext(app(f),context);
const T=window.KkulTurn,K=window.KkulConversation,Day=window.KkulDay;
const me=text=>({from:'me',kind:'text',text}),pal=text=>({from:'pal',kind:'text',text});
const NOT_ASKING=/어느 쪽|어떤 거 말이야|무슨 말이야/;
// the app's own order in a chat: the turn layer first, then the rule engine
const say=(id,text,history)=>T.answer(id,text,history,{channel:'dm'})||K.reply(id,{text,history,kind:'text'});
const talk=(id,lines)=>{const history=[],out=[];for(const line of lines){const r=say(id,line,history);out.push(r?.text);history.push(me(line),pal(r?.text||''));}return out;};

// 1. "<이웃>이랑 뭐 했어?" is about the resident's own day with that neighbour: answered from the ledger, or plainly "nothing".
Day.record('dori',{kind:'together',place:'lake',placeLabel:'호수',activity:'종이배를 접어요',partner:'비비'});
for(const line of ['비비랑 뭐 하고 놀았어?','아까 비비하고 뭐 했는지 알려 줘?']){
  const r=say('dori',line,[]);
  assert.ok(r,line);assert.doesNotMatch(r.text,NOT_ASKING,line);assert.match(r.text,/비비랑 종이배를 접고 있었어/,line);
}
const none=say('dori','도트랑 뭐 했어?',[]);
assert.match(none.text,/도트랑(?:은)? (?:오늘 )?같이 한 (?:게|기억이) 없어/);assert.doesNotMatch(none.text,NOT_ASKING);
// a question about the neighbour's own doing is not taken as company
assert.equal(T.answer('dori','비비는 뭐 하고 있어?',[],{channel:'dm'}),null);

// 2. A guess about tomorrow: honest, in the resident's voice, never "어느 쪽 얘기야?" and never an invented crowd.
const guesses=new Set();
for(const [id,line] of [['mugi','모레 광장에 사람 붐빌까?'],['tori','내일 카페에 손님 많을까?'],['dori','주말에 호수 한산할까?'],['nunu','다음 주에 언덕 조용할까?'],['bami','내일 비 올까?']]){
  const r=say(id,line,[]);
  assert.ok(r,line);assert.doesNotMatch(r.text,NOT_ASKING,line);assert.match(r.text,/알겠|알지|알 것|모르|몰라|어렵/,line);assert.doesNotMatch(r.text,/많을|붐빌|한산|조용할/,line);
  guesses.add(r.text);
}
assert.equal(guesses.size,5,'each resident answers in its own words');
assert.match(say('mugi','모레 광장에 사람 붐빌까?',[]).text,/가 봐야/,'a place is gone to');
assert.doesNotMatch(say('bami','내일 비 올까?',[]).text,/가 봐야/,'weather is not gone to');
// proposals and the player's own worries are not guesses about the village
assert.equal(T.answer('mugi','내일 광장에 같이 갈까?',[],{channel:'dm'}),null);
assert.doesNotMatch(say('tori','내일 발표 잘 될까?',[])?.text||'',/가 봐야|그날이 돼 봐야/);

// 3. Ownership of a thing is said back as ownership, not as a turn.
let out=talk('tori',['저 선반 위에 놓은 빨간 모자가 내 거야']);
assert.equal(out[0],'음, 빨간 모자는 네 거구나.');
assert.doesNotMatch(out[0],/차례|일정/);
out=talk('nabi',['창가에 걸어 둔 큰 우산은 동생 거야']);
assert.equal(out[0],'오케이, 큰 우산은 동생 거구나.');
// the rule engine alone no longer reads "내 거" next to a thing as a turn
assert.doesNotMatch(K.reply('podo',{text:'탁자 위에 놓은 초록 컵이 내 거야',history:[],kind:'text'})?.text||'',/차례|일정/);
// a schedule word keeps its old reading
assert.match(K.reply('podo',{text:'다음 발표는 내 거야',history:[],kind:'text'})?.text||'',/차례/);

// 4. A two-item correction says both sides back, and the follow-up that names one of them is answered from it.
out=talk('tori',['저 선반 위에 놓은 빨간 모자가 내 거야','아 잘못 말했다, 초록 건 내 거고 빨간 건 언니 거야','그럼 빨간 건?','초록 모자는 누구 거였지?']);
assert.equal(out[1],'아, 초록 모자는 네 거고 빨간 모자는 언니 거구나.');
assert.equal(out[2],'빨간 모자는 언니 거라고 했어.');
assert.equal(out[3],'초록 모자는 네 거라고 했어.');
// the other order of words: "내 건 X고 Y는 누구 거야"
out=talk('sori',['내 건 큰 우산이고 작은 건 아빠 거야','그럼 작은 우산은?','그러면 큰 건?']);
assert.equal(out[0],'응… 큰 우산은 네 거고 작은 우산은 아빠 거구나.');
assert.equal(out[1],'응… 작은 우산은 아빠 거라고 했어.');
assert.equal(out[2],'응… 큰 우산은 네 거라고 했어.');
// each resident keeps its own way of saying it
const ways=new Set(['mugi','bami','nabi','dori','nunu','podo'].map(id=>talk(id,['창가 쪽 노란 접시가 내 거야','그럼 노란 접시는?'])[1]));
assert.ok(ways.size>=4,'residents differ: '+[...ways].join(' | '));
// a name given as owner, and the resident itself as owner
out=talk('bibi',['저 돌 위에 앉은 하얀 오리 인형은 도리 거야','하얀 인형은?']);
assert.equal(out[0],'응, 하얀 오리 인형은 도리 거구나.');
assert.match(out[1],/하얀 오리 인형은 도리 거라고 했어/);
out=talk('mugi',['이 화분은 네 거야']);
assert.equal(out[0],'응, 화분은 내 거구나.');

// 5. What it must not do: answer an ownership follow-up it knows nothing about, or take a recall of the player's own words.
assert.equal(T.answer('tori','그럼 파란 건?',[],{channel:'dm'}),null,'nothing on record');
const hist=[me('초록 컵이 내 거야'),pal('음, 초록 컵은 네 거구나.')];
assert.equal(T.answer('tori','보라 컵은?',hist,{channel:'dm'}),null,'a colour never named');
assert.doesNotMatch(T.answer('tori','초록 컵은 어디 있어?',hist,{channel:'dm'})?.text||'',/라고 했어/);
// 6. Negatives: ordinary statements about people, feelings and plans are never read as ownership, and no handler echoes them.
const NOT_OWN=/거구나|거라고 했어/;
for(const line of ['엄마는 의사야','나비는 귀여워','동생은 요즘 나를 무시해','언니는 너무 힘들어해','아빠는 지금 자','나는 오늘 힘들었고 동생은 울었어','내 건 너무 어려워','나비는 오늘 뭐 해','도리는 자주 늦어','할머니는 시장에 가셨어','내 건 비싸','친구는 죽고 싶대','동생은 약을 먹어야 해','언니는 술을 많이 마셔','아빠 거는 비밀번호가 있어','내 번호는 3인 거야','오늘 비 오는 날은 내 거야','어제 먹은 케이크는 내 거였어','오늘 하루는 내 거야','이 기분은 내 거야','약은 내 거야','저 병은 동생 거야']){
  assert.equal(T.answer('tori',line,[],{channel:'dm'})?.route==='user-ownership',false,line);
  assert.doesNotMatch(say('tori',line,[])?.text||'',NOT_OWN,line);
}
// the same lines stay quiet on the field entry too: ownership never takes them
for(const line of ['친구는 죽고 싶대','언니는 너무 힘들어해','약은 내 거야'])assert.doesNotMatch(say('mugi',line,[me('초록 컵이 내 거야'),pal('음')])?.text||'',NOT_OWN,line);
// a lone noun in the ledger does not list unrelated entries, and a where question is not an ownership answer
const h2=[me('빨간 모자가 동생 거야'),pal('응')];
assert.doesNotMatch(T.answer('tori','빨간 모자 어디 있어?',h2,{channel:'dm'})?.text||'',/거라고/);
assert.doesNotMatch(T.answer('tori','빨간 모자 어디 뒀어?',h2,{channel:'dm'})?.text||'',/거라고/);
assert.equal(T.answer('tori','약은?',[me('약이 동생 거야')],{channel:'dm'}),null);

// 7. Outlook negatives: the player's own plans, meeting again, and being somewhere are not guesses about the village.
for(const line of ['나중에 또 볼 수 있을까?','내일 나 여기 있어도 될까?','내일 또 만날 수 있을까?','다음 주에 너 시간 있을까?','내일 나 비 맞아도 될까?','내일 내가 여기 올 수 있을까?','이따가 또 볼까?','나중에 사람들이랑 친해질 수 있을까?','내일 우리 여기 있을까?','주말에 약 먹어도 될까?','내일 너무 힘들 것 같은데 잘 수 있을까?']){
  const r=T.answer('mugi',line,[],{channel:'dm'});
  assert.notEqual(r?.route,'unknown-outlook',line);
  assert.doesNotMatch(r?.text||'',/가 봐야|그날이 돼 봐야/,line);
}
console.log('r2 clarify ok');
