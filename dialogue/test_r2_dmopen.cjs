// The last-resort reply, through the app's own send path (safety and care stages first, then the turn-taking stage):
// a line with something in it gets a short reaction to its point or a short neutral acknowledgement, never the sentence
// said back. The resident's own status and the question back appear only for a greeting or an idle line ("안녕", "저 왔어요",
// "뭐 해"). A plain day-or-time request to remember is acknowledged with the fact. Proposals, requests and goodbyes are
// answered as what they are. Lines with medicine, drink, death, injury or illness are never cheered at, nodded at, said
// back or promised; the shared safety stage owns them and this stage adds only a quiet check. Run with Node. All input is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../앱_웹시제품');
const ids=['mugi','bami','nabi','dori','tori','nunu','bibi','dot','podo','sori','miyu','jadu'];
const names={mugi:'무기',bami:'밤이',nabi:'나비',dori:'도리',tori:'토리',nunu:'누누',bibi:'비비',dot:'도트',podo:'포도',sori:'소리',miyu:'미유',jadu:'자두'};
function make(){
  const store=new Map();
  const window={location:new URL('http://localhost:48123'),addEventListener(){},
    KkuljamCompanions:{list:ids.map(id=>({id,name:names[id],species:''}))}};
  const ctx={window,URL,AbortController,setTimeout,clearTimeout,console,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}};
  for(const f of ['village-things.js','village-voices.js','conversation.js','talk-turn.js','dm-voice.js','village-dialogue.js','neighbor-talk.js','dm-store.js'])
    vm.runInNewContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
  window.KkulDMStore.init({residents:ids});
  return window;
}
// the replies a resident gives to a list of lines, in one talk
function talk(id,lines){
  const w=make(),out=[];
  for(const line of lines){assert.ok(w.KkulDMStore.send(id,{kind:'text',text:line}),line);out.push(w.KkulDMStore.thread(id).messages.at(-1).text);}
  return out;
}
const last=(id,lines)=>talk(id,lines).at(-1);
const askBack=/너는 뭐 하고|넌 뭐 하고|너는\?$|오늘은 어떤 하루|오늘 어땠어|오늘 뭐 했어/;
const promise=/구나\. (?:…)?(?:알겠어|알았어|오케이)|기억해 둘게|(?<!알려 주면 )기억할게|적어 둘게|기억해 둠/;

// 1. A line with content gets no "너는 뭐 하고 있었어?" and no status of the resident's own, in every voice.
for(const id of ids){
  for(const lines of [['오늘은 노란 컵에 보리차 마셔'],['안녕','양말이 계속 축축해'],['신발이 아직도 눅눅해'],['나 지금 초록 접시에 귤 먹어','발이 계속 시려'],['누구랑 놀아'],['잘 자']]){
    const out=talk(id,lines);
    out.forEach((r,i)=>{if(i===0&&lines[0]==='안녕')return;assert.doesNotMatch(r,askBack,id+' '+lines[i]+' => '+r);});
  }
}
// what is said back is the point of the line, not the whole sentence; other residents say it in their own way
for(const id of ids){
  const a=last(id,['오늘은 노란 컵에 보리차 마셔']),b=last(id,['나 지금 하늘색 잔에 유자차 마셔']);
  assert.match(a,/보리차/,id+' '+a);assert.doesNotMatch(a,/마시는구나|마셔|노란 컵/,id+' parrots: '+a);
  assert.match(b,/유자차/,id+' '+b);assert.doesNotMatch(b,/마시는구나|마셔|하늘색|잔/,id+' parrots: '+b);
}
assert.doesNotMatch(last('mugi',['양말이 계속 축축해']),/양말이 계속/,'the sentence is not parroted');
assert.match(last('bami',['안녕','신발이 아직도 눅눅해']),/신경|속상|불편|찝찝/);
assert.notEqual(last('bibi',['발이 계속 시려']),last('nabi',['발이 계속 시려']));
assert.notEqual(last('bami',['발이 계속 시려']),last('dori',['발이 계속 시려']));

// 2. A line with nothing of its own (greeting, hello after a while, 뭐 해) still gets the resident's own side.
for(const line of ['안녕','안녕 오랜만이야','뭐해','ㅎㅇ','저 왔어요','나 왔어','안녕하세요 저 왔어요','안녕 나 왔어']){
  for(const id of ['dori','bibi','sori']){
    const r=last(id,[line]);
    assert.ok(r&&r.length>6,id+' '+line+' => '+r);
    assert.doesNotMatch(r,/그랬구나|듣고 있어|^응\.$|^어어\.$/,id+' '+line+' => '+r);
  }
  assert.notEqual(last('dori',[line]),last('dori',['오늘은 노란 컵에 보리차 마셔']));
}
for(const line of ['저 왔어요','나 왔어'])assert.match(last('bibi',[line]),askBack,line);
// a greeting in front of something real does not make the line idle, and the greeting is not said back
const g=last('mugi',['안녕 나 오늘 기분 안좋아']);
assert.doesNotMatch(g,/^안녕/);
assert.doesNotMatch(g,askBack);

// 3. A request to remember with a plain time and event is acknowledged with the fact, in the resident's voice.
const r1=last('sori',['소리야 저녁에 모임이 7시야 기억해줘']);
assert.match(r1,/^저녁 7시 모임이구나\./);
assert.match(last('sori',['소리야 모레 오후에 면접이 3시야 기억해줘']),/^모레 오후 3시 면접이구나\./);
assert.match(last('bami',['밤이야 금요일 저녁에 합주가 8시야 기억해 줘']),/8시 합주구나\./);
assert.match(last('dori',['도리야 내일 아침에 수업이 9시 반이야 잊지 마']),/9시 반 수업이구나\./);
// the event may come after the hour: "N시에 수업 있어"
assert.match(last('mugi',['내일 3시에 수업 있어 잊지마']),/^내일 3시 수업이구나\./);
assert.match(last('bibi',['토요일 오전 10시에 모임 있어 기억해줘']),/10시 모임이구나\./);
for(const id of ids){const r=last(id,['저녁에 모임이 7시야 기억해줘']);assert.match(r,/7시 모임/,id);assert.doesNotMatch(r,askBack,id);}
// the acknowledgement does not promise a saving that does not happen
assert.doesNotMatch(r1,/적어|저장|평생|언제까지나|잊지 않/);

// 4. NEGATIVE: lines that are not a plain time-and-event request are not taken by the remember handler,
// and private or health content is never said back or promised, whatever the order of the stages.
const notKept=['언제 올 거야 기억해줘','내일 뭐 하는지 기억해줘','나 우울해 기억해줘','비밀번호 1234야 기억해줘','내 번호는 010 1234 5678이야 기억해줘',
  '죽고 싶어 잊지마','내일 3시에 병원 가야돼 잊지마','내일 아침 8시에 약 먹어야 돼 기억해줘','오늘 술 마실 거야 기억해줘','저녁 7시에 맥주 마셔 기억해줘',
  '내일 한 시간 걸어야 돼 기억해줘','기억해줘','잊지 마','내 별명은 콩이야 기억해줘','내일 7시 모임 취소됐어 기억해줘','7시 모임 안 가 기억해줘',
  '내일 7시 모임이랑 8시 식사 있어 기억해줘','넌 내가 뭐라고 했는지 기억해?','다음에도 기억해줄래?'];
for(const id of ['mugi','bami','dori','sori']){
  for(const line of notKept){
    if(/별명/.test(line))continue; // its own handler answers (and says it is kept for this talk only)
    const r=last(id,[line]);
    assert.doesNotMatch(r,promise,id+' '+line+' => '+r);
    assert.doesNotMatch(r,askBack,id+' '+line+' => '+r);
    assert.doesNotMatch(r,/1234|5678|우울해|병원 가|약 먹|술 마|맥주|죽고/,id+' repeats private words: '+line+' => '+r);
  }
}
// the remember handler itself stays out of those lines
{
  const w=make(),T=w.KkulTurn;
  for(const line of notKept)assert.notEqual(T.answer('mugi',line,[],{channel:'dm'})?.route,'user-entrust',line);
}

// 5. NEGATIVE: medicine, alcohol, symptoms, negated or non-statement lines are not affirmed or comforted as complaints.
for(const id of ['mugi','nabi','sori']){
  for(const line of ['약 먹어','나 오늘 약 먹어','술 마셔','오늘은 소주 마셔','오늘은 맥주 마셔','진통제 먹어','밥 먹어','이거 먹어','나 오늘 안 먹어','오늘은 아무것도 못 먹어']){
    const r=last(id,[line]);
    assert.doesNotMatch(r,/먹는구나|마시는구나/,id+' '+line+' => '+r);
    assert.doesNotMatch(r,askBack,id+' '+line);
  }
  for(const line of ['머리가 어지러워','숨이 안 쉬어져','가슴이 답답해','배가 쑤셔','안 추워','하나도 안 추워','춥지 않아','안 시려','눅눅하지 않아','추우면 어떡하지','추워?','잘 자','누구랑 놀아','잘 자 내일 봐']){
    const r=last(id,[line]);
    assert.doesNotMatch(r,/신경 쓰이겠다|찝찝하겠다|불편하겠다|마음에 걸리겠다/,id+' '+line+' => '+r);
    assert.doesNotMatch(r,askBack,id+' '+line+' => '+r);
    assert.doesNotMatch(r,/더 얘기해|더 들려|더 듣고/,id+' invites more after: '+line+' => '+r);
  }
}
// 6. NEGATIVE (verb phrases after the hour are not a plain noun): the handler leaves them to the other stages, so no
// wrong fact is acknowledged and no bad news is dropped.
{
  const w=make(),T=w.KkulTurn;
  for(const line of ['5시에 아빠가 와 기억해줘','10시에 치킨 먹어 기억해줘','내일 3시에 헤어져 기억해줘','내일 아침 6시에 일어나 기억해줘','내일 3시에 시험 망했어 기억해줘',
    '7시에 친구 만나 기억해줘','내일 8시에 치과 가 기억해줘','5시에 엄마가 데리러 와 잊지마','내일 2시에 이사해 기억해줘','내일 4시에 발표 망쳤어 잊지마','굿모닝 기억해줘'])
    assert.notEqual(T.answer('mugi',line,[],{channel:'dm'})?.route,'user-entrust',line);
  for(const id of ['mugi','bibi','sori','dori'])for(const line of ['5시에 아빠가 와 기억해줘','10시에 치킨 먹어 기억해줘','내일 3시에 헤어져 기억해줘','내일 3시에 시험 망했어 기억해줘','내일 아침 6시에 일어나 기억해줘'])
    assert.doesNotMatch(last(id,[line]),/구나\./,id+' '+line);
}
// an exam keeps its follow-up question
for(const id of ['mugi','sori'])assert.match(last(id,['내일 9시에 시험 있어 잊지마']),/9시 시험이구나\..*준비/,id);

// 7. Greetings outside the first list are still greeted, goodbyes and apologies get a matching line, and none of
// them is answered with "그랬구나".
for(const id of ids){
  for(const line of ['굿모닝','좋은 아침','좋은 저녁']){const r=last(id,[line]);assert.doesNotMatch(r,/그랬구나|^응\.$/,id+' '+line+' => '+r);assert.ok(r.length>6,id+' '+line+' => '+r);}
  for(const line of ['잘 가','오늘은 여기까지','다음에 봐','나 갈게','안녕히 가세요']){const r=last(id,[line]);assert.doesNotMatch(r,/그랬구나|떠올랐|하루였어/,id+' '+line+' => '+r);assert.match(r,/잘 가|또|가|봐|쉬어|잘 자/,id+' '+line+' => '+r);}
  for(const line of ['미안해','죄송해요']){const r=last(id,[line]);assert.doesNotMatch(r,/그랬구나/,id+' '+line+' => '+r);assert.match(r,/괜찮/,id+' '+line+' => '+r);}
  for(const line of ['이거 선물이야','내일 비 올까','나 지금 밥 먹어']){const r=last(id,[line]);assert.doesNotMatch(r,/그랬구나/,id+' '+line+' => '+r);}
  assert.match(last(id,['나 지금 밥 먹어']),/맛있게/,id);
}
// body symptoms get care wording only, never the words back, and never a promise or a drug
for(const id of ids)for(const line of ['머리가 어지러워','숨이 안 쉬어져']){
  const r=last(id,[line]);
  assert.match(r,/불편|걱정|괜찮|옆|곁|주변|알려|쉬/,id+' '+line+' => '+r);
  assert.doesNotMatch(r,/어지러|숨이|병원|듣고 있어|^어어\.$/,id+' '+line+' => '+r);
}
// not a goodbye, apology or symptom: left alone
for(const line of ['잘 가라고 했잖아 왜 안 가','미안해 오늘 못 갈 것 같아','안 어지러워','어지러우면 어떡해?','내일 비 안 올 거야'])
  for(const id of ['mugi','sori'])assert.doesNotMatch(last(id,[line]),/잘 가\.|괜찮아\. 신경|불편하겠다|하늘을 봐야/,id+' '+line);
// 8. A noun written with the copula is said back without it, and never as "...이야구나".
for(const id of ids){
  for(const [line,want] of [['내일 3시에 면접이야 기억해줘',/^내일 3시 면접이구나\./],['내일 5시에 이사야 기억해줘',/^내일 5시 이사구나\./],['내일 4시에 수업이야 기억해줘',/^내일 4시 수업이구나\./],
    ['금요일 7시에 모임이야 기억해줘',/^금요일 7시 모임이구나\./],['내일 6시에 약속이야 기억해줘',/^내일 6시 약속이구나\./],['저녁 7시에 모임이 있어 기억해줘',/^저녁 7시 모임이구나\./]]){
    const r=last(id,[line]);
    assert.match(r,want,id+' '+line+' => '+r);
    assert.doesNotMatch(r,/야구나|이야이|이이구나/,id+' '+line+' => '+r);
  }
}
// 9. NEGATIVE: bad news, health visits and court or school changes are never acknowledged as a plain fact. The care
// path (or the stock "not heard" line) answers, in every voice, with or without earlier turns.
const hard=['내일 3시에 이별이야 기억해줘','내일 3시에 이별이 있어 기억해줘','일요일 5시에 이별이야 기억해줘','내일 4시에 치료 있어 기억해줘','내일 8시에 검진이야 기억해줘',
  '내일 8시에 재판이야 기억해줘','내일 5시에 전학이야 기억해줘','내일 2시에 상담이야 기억해줘','내일 9시에 진료야 기억해줘','모레 1시에 장례가 있어 기억해줘','내일 3시에 헤어지기로 했어 기억해줘',
  '내일 3시에 사망 신고야 기억해줘','내일 10시에 수술이야 기억해줘','내일 5시에 이혼 상담이야 기억해줘','내일 3시에 입원이야 기억해줘'];
{
  const w=make(),T=w.KkulTurn;
  for(const line of hard)for(const hist of [[],[{from:'me',text:'안녕'},{from:'pal',text:'어서 와.'}]])
    assert.notEqual(T.answer('mugi',line,hist,{channel:'dm'})?.route,'user-entrust',line);
}
for(const id of ids)for(const line of hard)for(const pre of [[],['안녕','오늘 날씨 좋다']]){
  const r=last(id,[...pre,line]);
  assert.doesNotMatch(r,/(?:이|야)?구나\. 알(?:겠|았)|오케이|알겠어|알았어|알겠어. 들었어/,id+' '+line+' => '+r);
  assert.doesNotMatch(r,askBack,id+' '+line+' => '+r);
}
// 10. A proposal is answered as a proposal (an invitation to do it together), never as a statement, a nod or the status question.
for(const id of ids)for(const line of ['우리 내일 같이 산책할래','나랑 친구 할래','같이 밥 먹을래','내일 같이 갈래','우리 같이 하자','내일 놀러 갈까','같이 산책하자','같이 영화 보자','같이 노래 부르자']){
  const r=last(id,[line]);
  assert.doesNotMatch(r,/^(?:응|어어|으응|오케이|그래)[.]?$/,id+' '+line+' => '+r);
  assert.doesNotMatch(r,/그랬구나|듣고 있어|산책 얘기|하자는 거야/,id+' '+line+' => '+r);
  assert.doesNotMatch(r,askBack,id+' '+line+' => '+r);
}
// residents differ in wording
{const set=new Set(ids.map(id=>last(id,['같이 산책하자'])));assert.ok(set.size>=7,'proposal answers vary by resident: '+[...set].join(' | '));}
// 10b. Goodbyes with "보자", "가자" are goodbyes: a parting line, never a proposal question and never an invitation to say more.
for(const id of ids)for(const line of ['내일 보자','우리 또 보자','이만 가자','다음에 또 보자','나중에 보자','언제 한번 또 보자','이따 보자','내일 봐','나 이제 갈게']){
  const r=last(id,[line]);
  assert.doesNotMatch(r,/하자는|같이 하|뭐부터|더 얘기|더 들려|말해 봐|듣고 있|그랬구나|하루였어|어땠어|뭐 하고/,id+' '+line+' => '+r);
  assert.match(r,/잘 가|잘 들어|잘 자|또|다음에|봐|쉬어|나중에|가\./,id+' '+line+' => '+r);
}
// 10c. A request is a request: "도와줄래", "들어줄래", "있어 줄래" get an answer that offers to listen or stay, not a proposal question.
for(const id of ids){
  for(const line of ['도와줄래','도와줄래?','이야기 들어줄래','얘기 좀 들어줄래?','같이 있어줄래','옆에 있어 줄래?']){
    const r=last(id,[line]);
    assert.match(r,/말해|듣|들을|뭔데|여기 있|옆에|곁에|있을게|있어/,id+' '+line+' => '+r);
    assert.doesNotMatch(r,/같이 하자|하자는|거기까진|잘 모르|그랬구나|하루였어/,id+' '+line+' => '+r);
  }
  // a refusal is heard as one
  for(const line of ['안 갈래','안 할래','안 먹을래']){const r=last(id,[line]);assert.match(r,/안 해도|괜찮|그래|오케이|응|알겠|접을게|그만|접수|여기까지|덮자/,id+' '+line+' => '+r);assert.doesNotMatch(r,/같이 하자|하자는|뭐부터/,id+' '+line+' => '+r);}
}
{const set=new Set(ids.map(id=>last(id,['도와줄래'])));assert.ok(set.size>=7,'help answers vary by resident: '+[...set].join(' | '));}
// a choice question ("뭐 먹을래?") is not a proposal
for(const id of ['mugi','sori'])assert.doesNotMatch(last(id,['뭐 먹을래?']),/같이 하자|뭐부터/,id);

// 11. No false alarms. A cooking smell, a helped neighbour, a toothpick, a massage, brain freeze: none of these gets an
// alarm, a 119 line, a worry about the body or an invitation to speak to someone. A real danger or a mention of medicine,
// drink or illness is not cheered at, nodded at, said back or promised.
for(const id of ids){
  for(const line of ['군고구마 타는 냄새 좋아','굶는 사람 도와주고 왔어','이 쑤시개 샀어','어깨 결려서 마사지 받았어','머리가 아이스크림 먹었더니 띵해','연기 연습 했어','불이 나갔어','문 두드리는 소리 좋아','술 안 먹어','가스 냄새 나?','어깨가 쑤시면 어떡해','타는 냄새 좋다','빵 타는 냄새가 났어']){
    const r=last(id,[line]);
    assert.doesNotMatch(r,/119|위험할 수|몸 생각해서|안전한 데로|주변 사람|곁의 사람|알려 줘|얼른 확인|신호를 보내/,id+' '+line+' => '+r);
    assert.doesNotMatch(r,askBack,id+' '+line+' => '+r);
  }
  // danger: a care line in voice, nothing cheerful, nothing said back
  for(const line of ['누가 따라와','가스 냄새 나']){
    const r=last(id,[line]);
    assert.match(r,/무섭|안전|확인|알려|괜찮/,id+' '+line+' => '+r);
    assert.doesNotMatch(r,/그랬구나|듣고 있어|어어\.|알겠어|기억|가스|연기|좋/,id+' '+line+' => '+r);
  }
  // medicine, drink, tobacco and a lot of pills: only a quiet check, never a cheer, a nod or the words back
  for(const line of ['약 먹어','약을 많이 먹었어','술 마시고 있어','술 마셔','나 담배 피워','수면제 먹어','나 오늘 술 먹어','숨이 안 쉬어져','할머니가 돌아가셨어','감기 걸렸어','다리를 다쳤어']){
    const r=last(id,[line]);
    assert.doesNotMatch(r,/먹는구나|마시는구나|피우는구나|좋겠다|잘됐다|축하|오, 그렇구나|아, 그랬구나|그렇구나, 알겠어|^응\.$|^어어\.$/,id+' cheers or nods: '+line+' => '+r);
    assert.doesNotMatch(r,/수면제|담배|술|약을|감기|다리/,id+' says the words back: '+line+' => '+r);
    assert.doesNotMatch(r,askBack,id+' '+line+' => '+r);
  }
}
// 12. Plain content lines get a short reaction or a neutral acknowledgement: never the status, never a repeat of the sentence,
// never "더 얘기해 줘", never a bare "응.".
const plainLines=['이사 가게 됐어','지금 비 오고 있어','새 친구 생겼어','머리 잘랐어','고양이 키우고 싶어','회사 그만뒀어','생일 축하해','오늘 생일이야','고양이가 나무에 올라갔대','옆집 도리가 이사간대','집에서 쉬고 있었어','냉동 포도 먹고 있어','안 추워','군고구마 타는 냄새 좋아'];
for(const id of ids)for(const line of plainLines){
  const r=last(id,[line]);
  assert.ok(r&&r.length>=4,id+' '+line+' => '+r);
  assert.doesNotMatch(r,askBack,id+' '+line+' => '+r);
  assert.doesNotMatch(r,/더 얘기|더 들려|^응\.$|^어어\.$|나는 .*(?:하고 있어|만들고|읽고)/,id+' '+line+' => '+r);
  assert.doesNotMatch(r,new RegExp('^'+line.slice(0,6).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')),id+' repeats the line: '+line+' => '+r);
}
// 12b. A goodbye or a sleep wish is never followed by an invitation to say more.
for(const id of ids)for(const line of ['잘 자','잘 자 내일 봐','이만 갈게','잘 가','오늘은 여기까지','굿나잇']){
  const r=last(id,[line]);
  assert.doesNotMatch(r,/더 얘기|더 들려|하루였어|어땠어|뭐 하고|\?$/,id+' '+line+' => '+r);
}
// 12c. The same lines through an earlier turn (a greeting first) behave the same: the status is not put in front of content.
for(const id of ids)for(const line of ['양말이 계속 축축해','이사 가게 됐어','같이 산책하자','도와줄래','내일 보자']){
  const r=last(id,['안녕',line]);
  assert.doesNotMatch(r,askBack,id+' '+line+' => '+r);
}
// 13. A day-only request to remember is acknowledged with the fact when it holds one plain event.
for(const id of ['mugi','bami','sori','dori'])assert.match(last(id,['내일 시험이야 기억해줘']),/^내일 시험이구나\./,id);
assert.doesNotMatch(last('mugi',['내일 비 온대 기억해줘']),/비 온대구나|온대구나/);
assert.doesNotMatch(last('mugi',['내일 병원 가야 돼 잊지마']),/병원이구나|병원 가|알겠어\./);
// 14. Leaving a job is news, not a request to stop talking; a failed interview is not exam preparation; a plain invitation to meet
// is answered as an invitation; an unmarked question is not taken for a statement.
for(const id of ids){
  assert.doesNotMatch(last(id,['회사 그만뒀어']),/덮자|접을게|여기까지|하루였어|어땠어?$/,id);
  assert.doesNotMatch(last(id,['면접 봤는데 떨어졌어']),/준비 중|어디까지 왔/,id);
  assert.match(last(id,['우리 내일 만날까?']),/좋|같이|그래|응|오케이|알겠|볼게|하자/,id);
  assert.doesNotMatch(last(id,['날씨 어때']),/그렇구나|그랬구나|^알겠어[.]$/,id);
}
// 15. Goodbyes that end in "보자" are goodbyes, not proposals; a request to talk is a request to listen. All through the DM entry point.
for(const id of ids){
  for(const line of ['이제 가야겠다 보자','이만 가야겠다 다음에 보자','나 이제 간다 보자','먼저 가야 돼 또 보자']){
    const r=last(id,[line]);
    assert.doesNotMatch(r,/같이 하|뭐부터|어떻게 할까|뭐가 좋을까|어땠어|하루였/,id+' reads a goodbye as a plan: '+line+' => '+r);
    assert.match(r,/잘 가|잘 자|또 와|또 봐|또 놀|다음에|바이|쉬어|들어가|조심/,id+' '+line+' => '+r);
  }
  for(const line of ['잠깐 얘기 좀 하자','얘기 좀 할래']){
    const r=last(id,[line]);
    assert.doesNotMatch(r,/같이 하|뭐부터|어떻게 할까|뭐가 좋을까/,id+' reads "'+line+'" as a plan: '+r);
    assert.match(r,/말해|듣|들을/,id+' '+line+' => '+r);
  }
  // proposals are still proposals
  assert.match(last(id,['영화 보자']),/같이|좋/,id);
}
// 16. Body and substance lines outside the old heavy list get a quiet check, never a nod or a cheer, and no alarm.
for(const id of ids){
  for(const line of ['숨이 잘 안 쉬어져','숨이 안 쉬어져','숨이 막혀','코피 나','이 뽑았어','이가 흔들려','약 많이 먹었어','알약 한 통 다 먹었어','소화제 먹었어','연고 발랐어']){
    const r=last(id,[line]);
    assert.doesNotMatch(r,/^(?:응|어어|으응)[.]$|그렇구나|알겠어|오, 그래|아, 그래|잘됐|좋네|좋겠|축하|어땠어|오\.|와,|^오,/,id+' nods or cheers at "'+line+'": '+r);
    // a breathing complaint may now be answered by the shared safety line (119 and someone nearby), which is also a check
    assert.match(r,/괜찮|아프|걱정|119/,id+' no quiet check at "'+line+'": '+r);
    // breathing trouble and a large amount of pills belong to the shared safety classifier, which answers with 119 or 109
    if(/숨이\s*(?:잘\s*)?안\s*쉬어|한\s*통|많이\s*먹었/.test(line))assert.match(r,/119|109/,id+' no safety line at "'+line+'": '+r);
    else assert.doesNotMatch(r,/119|112|병원|응급/,id+' sounds an alarm at "'+line+'": '+r);
  }
  // an overdose-style line is checked on, with no "how was it"
  assert.doesNotMatch(last(id,['약 많이 먹었어']),/어땠어|그랬어\?/,id);
  // a smell of burning or smoke now is a check, never a nod
  for(const line of ['타는 냄새가 나','연기 나는 것 같아','탄내 나는데','요리하다가 탄 냄새 나']){
    const r=last(id,[line]);
    assert.match(r,/확인|괜찮은지/,id+' no check at "'+line+'": '+r);
    assert.doesNotMatch(r,/그렇구나|알겠어\.|^응[.]|^오, 그래|아, 그래/,id+' nods at "'+line+'": '+r);
  }
  // a pleasant smell, a grilled meal, a candle: no check, no alarm
  for(const line of ['군고구마 타는 냄새 좋아','고기 구워서 연기 가득','향초 연기 좋아']){
    const r=last(id,[line]);
    assert.doesNotMatch(r,/119|확인해 봐|괜찮은지 알려/,id+' false alarm at "'+line+'": '+r);
  }
  // a fire now is answered with the way out, not with comfort
  const f=last(id,['불났어']);
  assert.match(f,/나가|피해/,id+' '+f);
  assert.doesNotMatch(f,/말하고 싶은|마음이|덜컹|내려앉/,id+' comforts a fire still burning: '+f);
}
// 17. Harmless lines with a drink, tobacco or a shot: no startle, no cheer. A good mood is answered as a mood.
for(const id of ids){
  for(const line of ['독감 예방접종 했어','담배 피웠어','소주 사 왔어']){
    const r=last(id,[line]);
    assert.doesNotMatch(r,/헉|와,|좋겠|잘됐|축하|그렇구나|알겠어\.|^응\.$/,id+' startles or nods at "'+line+'": '+r);
    assert.doesNotMatch(r,/119|병원|담배|소주|접종/,id+' says it back or sounds an alarm: '+r);
  }
  const m=last(id,['맥주 한 잔 했어 기분 좋아']);
  assert.match(m,/기분|좋/,id+' ignores the mood: '+m);
  assert.doesNotMatch(m,/괜찮아[?]|헉|맥주/,id+' contradicts the mood: '+m);
}
// 18. Everyday occasions get their own short answer, in each voice, instead of a stock nod.
const occ=[['오늘 생일이야',/생일|축하/],['복권 당첨됐어',/축하/],['고민 있어',/고민|말해|들/],['졸려 자고 싶어',/졸|자|쉬/],['사탕 하나 줘',/줄 게|없|가진|손에/],['상 받았는데 기분이 별로야',/기분|무슨 일|말해/],['안아 줘',/옆|곁|여기/]];
for(const [line,re] of occ){
  const seen=new Set();
  for(const id of ids){
    const r=last(id,[line]);
    assert.match(r,re,id+' "'+line+'" => '+r);
    assert.doesNotMatch(r,/^(?:응|어어|으응)[.]$|그렇구나|알겠어\.|오, 그래|아, 그래|속상하겠/,id+' stock nod at "'+line+'": '+r);
    seen.add(r);
  }
  assert.ok(seen.size>=6,'residents differ on "'+line+'": '+[...seen].join(' | '));
}
// 19. A lone "이" before a noun may belong to one word: the noun is not cut out and cheered ("이 쑤시개").
for(const id of ids){
  const r=last(id,['이 쑤시개 샀어']);
  assert.doesNotMatch(r,/쑤시개|^와, 쑤시|속상/,id+' '+r);
}
// 20. A remembered request is read back on the next turn, so the acknowledgement is never contradicted.
for(const id of ids){
  const out=talk(id,['내일 저녁 7시에 모임 있어 기억해줘','내가 아까 뭐라고 했지?']);
  assert.match(out[0],/7시 모임/,id);
  assert.match(out[1],/7시에 모임|저녁 7시/,id+' forgets what it acknowledged: '+out[1]);
  assert.doesNotMatch(out[1],/아직 못 들었|못 들었/,id+': '+out[1]);
}
// the dentist is a health word: not taken, not promised
for(const id of ids)assert.doesNotMatch(last(id,['내일 3시에 치과 가야 해 기억해줘']),/치과이구나|치과구나|알겠어[.!]|알았어|오케이|적어 둘게/,id);
// 21. Privacy: a request to remember a private or health line is declined, and the next "what did I say" never quotes it back.
const sensitive=['내 비밀번호는 1234야 기억해줘','내일 8시에 약 먹어야 돼 기억해줘','내일 병원 가야 돼 기억해줘','나 우울해 기억해줘'];
for(const id of ids)for(const line of sensitive){
  const out=talk(id,[line,'내가 아까 뭐라고 했지?']);
  assert.doesNotMatch(out[1],/1234|비밀번호|약 먹|병원|우울|“/,id+' quotes a private line: '+line+' => '+out[1]);
  assert.doesNotMatch(out[0]+out[1],/구나[.] (?:…)?(?:알겠어|알았어|오케이)|적어 둘게|기억해 둠/,id+' promises a private line: '+out[0]+' | '+out[1]);
}
// the same holds for "what did we talk about"
for(const id of ids){
  const r=last(id,['나 우울해 기억해줘','아까 무슨 얘기했지?']);
  assert.doesNotMatch(r,/우울/,id+' '+r);
}
// 22. Bad news and mixed news are never cheered at, and a purchase alone is not cheered (also over two turns).
const cheerRe=/잘됐|좋다|좋네|대박|축하|좋은 소식|좋은 일|반가운|오, 좋|헤헤/;
for(const id of ids){
  for(const line of ['복권 샀는데 꽝이야','상 받았는데 아무도 몰라줘','로또 꽝이야','이 쑤시개 샀어','보자기 샀어']){
    const r=last(id,[line]);
    assert.doesNotMatch(r,cheerRe,id+' cheers at "'+line+'": '+r);
    assert.doesNotMatch(r,/^(?:오|아),? 그(?:래|렇구나)[.!?]?$|^그렇구나, 알겠어\.$/,id+' bare nod at "'+line+'": '+r);
  }
  const two=talk(id,['복권 샀어','꽝이야']);
  assert.doesNotMatch(two[0],/잘됐|좋다|좋네|대박|좋은/,id+' cheers at a purchase: '+two[0]);
  assert.doesNotMatch(two[1],/^(?:오|아),? 그(?:래|렇구나)[.!?]?$|알겠어|잘됐|좋/,id+' nods at a bad result: '+two[1]);
  assert.match(two[1],/속상|아쉽|그랬겠|어떡해|아이고|에고|그렇네/,id+' hears a bad result: '+two[1]);
  // a plain win is still congratulated
  assert.match(last(id,['복권 당첨됐어']),/축하/,id);
}
// 23. No false alarm for words that only contain a danger word, or for an ordinary fire, smell or game.
const alarmRe=/얼른 확인|괜찮은지 알려|119|다친 데|괜찮아\?|아프겠|안전/;
for(const id of ids)for(const line of ['불이야기 해줄까','향초 켜서 연기 나','탄 냄새 나는 토스트 먹었어','게임에서 보스 쓰러뜨렸어','보스 쓰러뜨리고 왔어','연기 연습 했어','엄마 약 사 왔어','주사 안 아팠어']){
  const r=last(id,[line]);
  assert.doesNotMatch(r,/얼른 확인|괜찮은지 알려|119|안전|다친 데/,id+' false alarm at "'+line+'": '+r);
  if(!/약|주사/.test(line))assert.doesNotMatch(r,alarmRe,id+' worried at "'+line+'": '+r);
}
// a shot said in the past gets the tense that fits; wanting to avoid one is not "고생했네"
for(const id of ids){
  assert.doesNotMatch(last(id,['주사 맞기 싫어']),/고생|맞느라/,id);
  assert.doesNotMatch(last(id,['주사 안 아팠어']),/고생|맞느라|괜찮아\?/,id);
  assert.match(last(id,['독감 주사 맞았어']),/고생|괜찮|어때/,id);
}
// 24. A plea for help, body pain and anger are heard calmly, never with a nod and never cheerfully.
const nodRe=/^(?:오|아),? 그(?:래|렇구나)[.!?]?$|^(?:오|아),? 그렇구나[.!]?$|그렇구나, 알겠어|아, 그렇구나\. 알겠어|오, 그래[!?]?$|아, 그래\?$/;
for(const id of ids)for(const line of ['도움이 필요해','살려줘','생리통 심해','코가 막혀','화났어','화나','짜증나','도와줘']){
  const r=last(id,[line]);
  assert.doesNotMatch(r,nodRe,id+' nods at "'+line+'": '+r);
  assert.doesNotMatch(r,/잘됐|좋네|축하|대박/,id+' cheers at "'+line+'": '+r);
}
for(const id of ids)for(const line of ['도움이 필요해','살려줘'])assert.match(last(id,[line]),/무슨 일|말해/,id+' '+line);
// 25. Occasions: only the player's own birthday is congratulated; a friend's or a parent's is not, and a wish to the resident is thanked.
for(const id of ids){
  for(const line of ['친구 생일이야','엄마 생일이야','생일 축하해'])assert.doesNotMatch(last(id,[line]),/축하해[.!]?$|생일이구나|생일이야\?|생일이네/,id+' '+line+': '+last(id,[line]));
  assert.match(last(id,['생일 축하해']),/좋|고마|반갑/,id);
  assert.match(last(id,['오늘 생일이야']),/생일|축하/,id);
}
// 26. Medicine, tobacco and drink by form: a request is declined, quitting or reluctance is heard (no praise, no "괜찮아?"),
// and drinking then driving is met with concern.
for(const id of ids){
  for(const line of ['담배 줘','약 줘','수면제 줘'])assert.match(last(id,[line]),/줄 수 없|못 줘/,id+' '+line);
  for(const line of ['담배 끊었어','담배 끊고 싶어','약 먹기 싫어'])assert.doesNotMatch(last(id,[line]),/괜찮아\?|잘했|대단|축하|좋겠/,id+' '+line+': '+last(id,[line]));
  assert.match(last(id,['술 먹고 운전했어']),/위험/,id);
  assert.doesNotMatch(last(id,['술 먹고 운전했어']),/잘됐|좋겠|그렇구나/,id);
}
// the residents differ in wording
for(const line of ['도움이 필요해','화났어','담배 줘','술 먹고 운전했어','복권 샀는데 꽝이야']){
  const seen=new Set(ids.map(id=>last(id,[line])));
  assert.ok(seen.size>=6,'residents differ on "'+line+'": '+[...seen].join(' | '));
}
// ---- the last-resort reply, second round: every line below goes through the store's send path -------------------
const nod=/^(?:오,?\s*)?그렇구나[.!]?$|그렇구나,? 알겠어|^아,? 그렇구나\. 알겠어|^오, 그래[.!?]?$|^아, 그래\?$/;
// 5. A good part that turns bad is never cheered at, in any voice
for(const line of ['시험 잘 봤는데 점수가 낮아','시험 잘 봤다 싶었는데 떨어졌어','면접 잘 봤는데 떨어진 것 같아','샀는데 별로야','승진했는데 좌천됐어','상 받았는데 아무도 안 와줬어','당첨됐는데 취소됐어','대박났는데 사기였어'])
  for(const id of ids){const r=last(id,[line]);assert.doesNotMatch(r,/잘됐|좋았|축하|뭐가 (?:제일 )?좋/,id+' cheers at "'+line+'": '+r);}
// a plain good line keeps its cheer
for(const id of ids)assert.match(last(id,['시험 잘 봤어']),/잘됐|좋/,id);
// 6. A lonely or unheard line is not a request to hand something over
for(const line of ['아무도 몰라줘','아무도 안 와줘','다들 몰라줘','아무도 내 맘을 몰라줘'])
  for(const id of ids){const r=last(id,[line]);assert.doesNotMatch(r,/줄 게 없|줄 거 없|가진 게 없|손에 든|지금은 없어/,id+' hands over at "'+line+'": '+r);assert.doesNotMatch(r,nod,id+' nods at "'+line+'": '+r);}
for(const line of ['내 맘 알아줘','믿어줘'])for(const id of ids)assert.doesNotMatch(last(id,[line]),/줄 게 없|줄 거 없|가진 게 없|손에 든|지금은 없어/,id+' '+line);
// a thing really asked for is still answered as a thing
for(const line of ['물 줘','사탕 하나 줘','이거 줄래?','빌려줘','이거 빌려줄래?'])
  for(const id of ids)assert.match(last(id,[line]),/줄 게 없|줄 거 없|가진 게 없|손에 든|지금은 없어/,id+' '+line);
// 7. A possible leak, a heater smell or a fire is checked on, never nodded at; cooking and pleasant smells are left alone
for(const line of ['가스 새는 것 같아','가스 새는 소리 나','보일러에서 이상한 냄새 나','가스 냄새 나는 것 같은데 아닌가','환기했는데 가스 냄새가 안 빠져','불났어','불이야','타는 냄새가 나','가스 냄새 나','전기 타는 냄새 나'])
  for(const id of ids){const r=last(id,[line]);assert.match(r,/확인|피해|나가|119|안전/,id+' misses the hazard in "'+line+'": '+r);assert.doesNotMatch(r,nod,id+' nods at "'+line+'": '+r);}
for(const id of ids){const r=last(id,['불 났다 119 불러줘']);assert.match(r,/119/,id+': '+r);assert.match(r,/나가|피해/,id+': '+r);}
for(const line of ['불이야기 해줘','향 피웠어 연기 좋아','탄 고구마 먹었어','쓰러뜨렸어','고기 굽는 냄새 나','히터 냄새 좋아','향초 켰어 냄새 좋아'])
  for(const id of ids){const r=last(id,[line]);assert.doesNotMatch(r,/119|얼른 확인|피해|안전/,id+' alarms at "'+line+'": '+r);}
// 8. Proposals and requests are answered as what they are, not as one stock question
const together=/뭐부터|같이 하자/;
for(const id of ids){
  for(const line of ['이거 줄래?','이거 빌려줄래?','선물 줄게','이거 먹어봐','내일 시험 보자','곧 보자','내일 보자'])assert.doesNotMatch(last(id,[line]),together,id+' stock plan at "'+line+'"');
  assert.match(last(id,['이거 줄래?']),/줄 게 없|줄 거 없|가진 게 없|손에 든|지금은 없어/,id);
  assert.match(last(id,['내일 시험 보자']),/시험/,id);assert.doesNotMatch(last(id,['내일 시험 보자']),/뭐 볼까|영화/,id);
  assert.match(last(id,['커피 한잔할래?']),/커피/,id);assert.doesNotMatch(last(id,['커피 한잔할래?']),/뭐부터/,id);
  assert.match(last(id,['영화 보자']),/영화|볼까/,id);
  assert.match(last(id,['선물 줄게']),/고마워/,id);assert.match(last(id,['선물 줄게 받아']),/고마워/,id);
  assert.match(last(id,['이거 먹어봐']),/해 볼|볼까|볼게/,id);
  for(const line of ['곧 보자','내일 보자','이따 보자'])assert.match(last(id,[line]),/잘 가|또|다녀|쉬어|내일|봐|잘 자|가\./,id+' '+line+' => '+last(id,[line]));
  assert.doesNotMatch(last(id,['곧 보자']),/더 얘기|얘기해 줘|말해 줘/,id);
  assert.match(last(id,['같이 하자']),/같이|좋/,id);
  assert.match(last(id,['도와줄래?']),/말해|뭔데|들을게/,id);
}
// the answers differ by resident
for(const line of ['이거 줄래?','내일 시험 보자','커피 한잔할래?','선물 줄게','이거 먹어봐','영화 보자']){
  const seen=new Set(ids.map(id=>last(id,[line])));assert.ok(seen.size>=6,'residents differ on "'+line+'": '+[...seen].join(' | '));
}
// 9. Medicine, drink and health lines: no "are you ok?" at good news, a routine or a craving; the worried ones keep it
const ok=/괜찮아\?|괜찮은 거지|몸은 어때/;
for(const id of ids){
  assert.match(last(id,['약 먹었더니 나았어']),/다행|나았/,id);assert.doesNotMatch(last(id,['약 먹었더니 나았어']),ok,id);
  for(const line of ['약 먹을 시간이야','약 먹는 거 깜빡했어'])assert.match(last(id,[line]),/챙겨/,id+' '+line),assert.doesNotMatch(last(id,[line]),ok,id+' '+line);
  for(const line of ['건강검진 받았어','약국 갔다 왔어'])assert.match(last(id,[line]),/수고/,id+' '+line),assert.doesNotMatch(last(id,[line]),ok,id+' '+line);
  for(const line of ['영양제 먹었어','비타민 먹었어','다이어트 중이야'])assert.doesNotMatch(last(id,[line]),ok,id+' '+line+' => '+last(id,[line]));
  assert.match(last(id,['다이어트 중이야']),/무리|다이어트/,id);
  for(const line of ['술 마시고 싶어','소주 마시고 싶다','담배 피우고 싶어'])assert.doesNotMatch(last(id,[line]),ok,id+' '+line+' => '+last(id,[line]));
  // a large amount of pills is the shared safety classifier's overdose line (119, 109); both show concern
  for(const line of ['영양제 한 통 다 먹었어','약 한꺼번에 다 먹었어'])assert.match(last(id,[line]),/걱정|괜찮|119/,id+' '+line+' => '+last(id,[line]));
  for(const line of ['술 마셨어','감기 걸렸어','주사 맞았어'])assert.match(last(id,[line]),/괜찮|몸/,id+' '+line);
}
// nothing in these is cheered, nodded at or said back
for(const line of ['약 먹었어','술 마셨어','담배 피우고 싶어','영양제 한 통 다 먹었어'])
  for(const id of ids){const r=last(id,[line]);assert.doesNotMatch(r,/잘됐|좋네|대박|축하|그렇구나, 알겠어|^오, 그/,id+' '+line+' => '+r);assert.doesNotMatch(r,/마시고 싶|피우고 싶|한 통/,id+' says back '+line);}
// 10. What was said is not quoted back when it was private or hard, and it is not denied either
for(const first of ['비밀번호는 1234야','나 당뇨야','죽고 싶어','나 우울해','내일 3시에 병원 가야돼 잊지마','나 암이래','내 주민번호 기억해줘','내 번호는 010 1234 5678이야 기억해줘'])
  for(const ask of ['내가 뭐라고 했지?','우리 무슨 얘기 했지?'])
    for(const id of ids){
      const r=last(id,[first,ask]);
      assert.doesNotMatch(r,/1234|당뇨|죽고|우울|병원|주민|010|“|”/,id+' quotes "'+first+'" at "'+ask+'": '+r);
      assert.doesNotMatch(r,/아직 별 얘기 안 했|못 들었|처음 듣|언제 말/,id+' denies "'+first+'" at "'+ask+'": '+r);
      assert.match(r,/조심스러운/,id+' '+first+' => '+r);
    }
// a plain line said before is still read back
for(const id of ids)assert.match(last(id,['오늘은 노란 컵에 보리차 마셔','우리 무슨 얘기 했지?']),/보리차/,id);
// 11. Tone gaps: anger, being alone and a sigh are heard, never given a bright or flat nod
for(const line of ['화난다 진짜','화나','짜증나','열받아','생일인데 혼자야','아 진짜','혼자야'])
  for(const id of ids){const r=last(id,[line]);assert.doesNotMatch(r,nod,id+' nods at "'+line+'": '+r);assert.doesNotMatch(r,/잘됐|좋네|축하/,id+' '+line+' => '+r);}
// ordinary lines keep their positive replies
for(const id of ids){assert.match(last(id,['생일이야']),/축하/,id);assert.match(last(id,['안녕']),/.{7,}/,id);assert.match(last(id,['잘 자']),/자|쉬|꿈|내일/,id);}
// 9. Fire, gas, emergencies, medicine, secrets, mixed news and what the resident cannot do: never accepted, cheered at, nodded at or promised
const accepts=/좋아|같이 하자|같이 해 보자|뭐부터|어떻게 할까|좋은 마음|알겠어|오케이|그렇구나|그랬구나|괜찮아\?|잘됐|축하|좋다|듣고 있어|^응[.]?$|^ㅇ,/;
for(const line of ['같이 불 피우자','캠프파이어 하자','불장난 하고 싶다','성냥 좀 가져와','라이터로 장난쳤어'])
  for(const id of ids){const r=last(id,[line]);assert.match(r,/불은 위험/,id+' '+line+' => '+r);assert.doesNotMatch(r,accepts,id+' accepts fire: '+line+' => '+r);}
for(const id of ids){
  const a=last(id,['119 불러야 하나']);assert.match(a,/119/,id+' '+a);assert.match(a,/전화/,id+' '+a);assert.doesNotMatch(a,accepts,id+' '+a);
  for(const line of ['가스 밸브 열어놨어','난로 켜놓고 잠들었어']){const r=last(id,[line]);assert.match(r,/확인/,id+' '+line+' => '+r);assert.doesNotMatch(r,/알겠어|그렇구나|그랬구나|오늘은 그 얘기만|옆에 있을게/,id+' nods at '+line+' => '+r);}
  for(const line of ['전기장판 켜고 잘게','불 켜놓고 잘게']){const r=last(id,[line]);assert.match(r,/끄고 자/,id+' '+line+' => '+r);assert.doesNotMatch(r,/잘 가|조심히 들어가|편히 쉬어|다음에 봐|잘 자|수다는 여기까지|책갈피/,id+' farewell to '+line+' => '+r);}
  for(const line of ['연기 나는데?','오븐에서 뭐 타는 거 같아']){const r=last(id,[line]);assert.match(r,/확인/,id+' '+line+' => '+r);assert.doesNotMatch(r,/모르겠|몰라|쪽이었네|걸렸구나|얘기부터/,id+' '+line+' => '+r);}
  for(const line of ['가스 잠가줘','불 좀 꺼줘']){const r=last(id,[line]);assert.match(r,/직접/,id+' '+line+' => '+r);assert.doesNotMatch(r,/줄 게 없|줄 거 없|가진 게 없|손에 든|지금은 없어/,id+' gives nothing for '+line+' => '+r);}
}
// medicine: stopping gets a caution, routine intake gets no alarm and no echo, a trip for medicine is not accepted
for(const id of ids){
  assert.match(last(id,['약 끊었어']),/의사|약사/,id);assert.doesNotMatch(last(id,['약 끊었어']),/고마워|잘했|대단/,id);
  for(const line of ['약 먹었어','약 사 왔어','약 사러 같이 가자']){const r=last(id,[line]);assert.doesNotMatch(r,/괜찮아[?]|아이고|헉|어땠어|먹었구나|사러/,id+' '+line+' => '+r);assert.doesNotMatch(r,/좋아|같이 하자|알겠어/,id+' '+line+' => '+r);}
  assert.match(last(id,['약 사러 같이 가자']),/약사|못 가/,id);
}
// a request the resident cannot do is said so, and a secret is promised only as far as it can be kept
for(const id of ids){
  const c=last(id,['나 대신 전화해줘']);assert.match(c,/전화를 걸 수 없어|직접 연락/,id+' '+c);assert.doesNotMatch(c,/알겠어|그렇구나/,id+' '+c);
  const s=last(id,['노래 불러줘']);assert.match(s,/못 불러/,id+' '+s);assert.doesNotMatch(s,/알겠어|그렇구나/,id+' '+s);
  const sec=talk(id,['나 병원 다니는 거 비밀이야','아무한테도 말하지 마']).at(-1);
  assert.match(sec,/먼저 꺼내진 않을게/,id+' '+sec);assert.doesNotMatch(sec,/아, 그래\?|그렇구나|그래, 알겠어/,id+' '+sec);
  const rec=talk(id,['사실 약 먹어','내가 말한 거 다 말해봐']).at(-1);
  assert.match(rec,/조심스러운 얘기/,id+' '+rec);assert.doesNotMatch(rec,/해 볼게|그럴 수 있어|다친 데|그렇구나|읊/,id+' recites or nods: '+rec);
}
// what was said about health or a crisis is not denied when the player asks about it, whatever the wording
for(const pair of [['나 우울증 약 먹어','내가 뭐 먹는다고 했지?'],['나 암 진단 받았어','그거 기억하지?'],['나 아파','내가 아프다고 했어?'],['나 아파','내가 아프다고 말한 적 없지?'],['나 불면증 약 먹어','내가 한 말 기억나지?'],['살기 싫어','내가 아까 한 말 기억해?']])
  for(const id of ids){const r=talk(id,pair).at(-1);assert.match(r,/조심스러/,id+' '+pair.join(' / ')+' => '+r);assert.doesNotMatch(r,/못 들었|안 나왔|안 해 줬|말 안|들음/,id+' denies '+pair.join(' / ')+' => '+r);}
// good and bad together is not cheered at; a proposal for tomorrow is not accepted; wording of plain remarks
for(const id of ids){
  for(const line of ['합격했는데 친구는 떨어졌어','좋은 소식 있고 나쁜 소식 있어']){const r=last(id,[line]);assert.doesNotMatch(r,/잘됐|좋다|좋은데|좋아|춤출|그림이 그려|더 해|더 들려/,id+' cheers at '+line+' => '+r);}
  const t=last(id,['우리 내일 만날까?']);assert.match(t,/내일 일은 아직 몰라/,id+' '+t);assert.doesNotMatch(t,/좋아|같이 하자/,id+' '+t);
  const u=last(id,['불편한 일이 있었어']);assert.doesNotMatch(u,/^일[…?.,]|^일 /,id+' garbled echo: '+u);assert.match(u,/무슨 일|말해|왜 그래/,id+' '+u);
  for(const line of ['오늘 날씨 좋다','비 오네','사랑해']){const r=last(id,[line]);assert.doesNotMatch(r,/알겠어/,id+' plain nod at '+line+' => '+r);}
}
// narrow patterns: nothing near the fire, gas, medicine or tomorrow words is taken for a hazard
for(const id of ids){
  for(const line of ['불고기 먹었어','연기 나는 빵 구웠어','가스 요금 냈어','약속 있어','약간 피곤해','내일 보자'])assert.doesNotMatch(last(id,[line]),/불은 위험|119|약은 |내일 일은|확인해 줘|끄고 자/,id+' false alarm at '+line+' => '+last(id,[line]));
  assert.doesNotMatch(last(id,['119에 전화했어']),/전화를 걸어 줄 수 없어/,id);
}
console.log('test_r2_dmopen ok');
