// Turn taking with no model: the resident answers questions about what it is doing from the village's own state,
// remembers the last turns, never ends on a bare nod, and at night leads to the bed.
// Run with Node. All input is synthetic; the village state is a stub with the shape the app uses.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const cast=[['mugi','무기'],['nabi','나비'],['dori','도리'],['bami','밤이'],['podo','포도'],['bibi','비비'],['nunu','누누'],['tori','토리'],['dot','도트'],['sori','소리'],['miyu','미유'],['jadu','자두']].map(([id,name])=>({id,name}));
const plans={
  mugi:{id:'mugi',place:'cafe',activity:'카페 앞 허브 화분을 살펴봐요',line:'박하가 문 앞까지 나왔어. 길을 막는 중이야.',partner:null,likes:'젖은 흙냄새',hobby:'바질 돌보기'},
  dori:{id:'dori',place:'shore',activity:'조약돌 선착장을 만들어요',line:'여기서 손을 떼면 물이 배를 데려가.',partner:'bibi',likes:'빳빳한 손수건',hobby:'배 접기'},
  bami:{id:'bami',place:'square',activity:'같은 책을 한 장씩 넘겨 봐요',line:'책장을 넘기는 소리, 내 쪽이 더 바삭하지?',partner:'podo',likes:'사각거리는 종이',hobby:'편지지 접기'},
  nabi:{id:'nabi',place:'square',activity:'모자 모양 반죽을 빚어요',line:'쿠키가 모자를 닮아야 되는데, 모자가 쿠키를 닮았어.',partner:'tori',likes:'볕이 남은 방석',hobby:'쿠키 굽기'},
  nunu:{id:'nunu',place:'hill',activity:'구름 모양을 수첩에 그려요',line:'귀를 그리는 동안 토끼가 고래가 됐어.',partner:null,likes:'차가운 베개 뒷면',hobby:'구름 스케치'}
};
let liveOverride={};
const store={};
const window={
  KkuljamCompanions:{list:cast},
  KkulKeepsakes:{world:()=>({state:{residents:Object.values(plans)}})},
  KkulWorldSocial:{context:id=>{const p=plans[id];if(!p)return null;return {activity:p.activity,line:p.line,partner:p.partner,placeName:{cafe:'찻잔 카페',shore:'조약돌 물가',square:'느티나무 광장',hill:'별언덕'}[p.place],quiet:false,actions:[{id:'visit',label:'가기'}],...(liveOverride[id]||{})};}},
  KkulWorld:{places:{shore:'조약돌 물가',square:'느티나무 광장'},snapshot:(at)=>({residents:Object.values(plans).map(p=>at.getHours()>=18?{...p,activity:'부두 계단에 발을 담가요',place:'shore'}:p)})},
  KkulRhythm:{dateFor:()=>new Date(2026,11,7,14,0,0)},
  KkulSocial:{persona:()=>null},
  KkulDialogue:{strain:text=>/죽을 것 같|너무 힘들어서 못/.test(text),sleepCue:(id,text)=>/폰|휴대폰|유튜브/.test(text)&&/계속|자꾸/.test(text)?{text:'손이 자꾸 가는 거 알아. 언제 제일 오래 보는지 같이 볼래?',sleepCue:'phone',tool:'phone'}:null}
};
const context={window,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}},Date,JSON,console,URL};
vm.runInNewContext(app('conversation.js'),context);
vm.runInNewContext(app('talk-turn.js'),context);
const T=window.KkulTurn,K=window.KkulConversation;
const me=text=>({from:'me',kind:'text',text}),pal=(text,beat)=>({from:'pal',kind:'text',text,beat});
// the app's own order for a typed line: the turn-taking answer, else the rule engine's reply made fuller
const say=(id,text,history=[],ctx={channel:'dm'})=>T.answer(id,text,history,ctx)||T.enrich(id,text,history,K.reply(id,{text,history,kind:'text'})||{text:'응.',beat:{act:'listen'}},ctx);
const talk=(id,lines,ctx)=>{const history=[],out=[];for(const line of lines){const r=say(id,line,history,ctx);history.push(me(line),pal(r.text,r.beat));out.push(r);}return out;};

// 1. The schedule's caption becomes something the resident says about itself, irregular verbs included.
for(const [caption,said] of [['카페 앞 허브 화분을 살펴봐요','카페 앞 허브 화분을 살펴보고 있어'],['잔교 끝에서 종이배 띄울 물길을 살펴요','잔교 끝에서 종이배 띄울 물길을 살피고 있어'],
  ['책갈피에 넣을 풀잎을 골라요','책갈피에 넣을 풀잎을 고르고 있어'],['앞발 도장 쿠키를 구워요','앞발 도장 쿠키를 굽고 있어'],['부두 계단에 발을 담가요','부두 계단에 발을 담그고 있어'],
  ['꽃자리 사이를 천천히 걸어요','꽃자리 사이를 천천히 걷고 있어'],['가게 처마 밑에 유리병을 걸어요','가게 처마 밑에 유리병을 걸고 있어'],['햇볕이 남은 돌담에 길게 누워요','햇볕이 남은 돌담에 길게 누워 있어'],
  ['서로 접은 책갈피를 바꿔 써요','서로 접은 책갈피를 바꿔 쓰고 있어'],['불을 낮추고 쉬고 있어요','불을 낮추고 쉬고 있어'],['책을 펴 놓고 한쪽 날개로 책장을 눌러요','책을 펴 놓고 한쪽 날개로 책장을 누르고 있어']])
  assert.equal(T.doing(caption),said,caption);

// 2. "뭐해?" is answered with the activity, the line that belongs to it, and the question back. A shared task names the neighbour.
assert.equal(T.now('mugi'),'카페 앞 허브 화분을 살펴보고 있어. 박하가 문 앞까지 나왔어. 길을 막는 중이야. 너는 뭐 하고 있었어?');
assert.match(T.now('dori'),/^비비랑 조약돌 선착장을 만들고 있어\./);
// While the live figure is only walking somewhere, the chat answers from the day's plan, as the line under the name does.
liveOverride={mugi:{activity:'길을 따라 걷고 있어요',line:'지금 길을 걷는 중이야.'}};
assert.match(T.now('mugi'),/^카페 앞 허브 화분을 살펴보고 있어\./,'the chat does not answer "그냥 좀 걷고 있었어" under a status that says otherwise');
assert.match(T.now('mugi',{field:true}),/걷고 있었어/,'face to face the live figure is what is seen');
liveOverride={};

// 3. Questions about what the resident is doing are answered from the village state.
const after=id=>[me('뭐해?'),pal(T.now(id),{topic:'village',act:'now'})];
assert.match(T.answer('mugi','오 무슨 화분인데?',after('mugi')).text,/^카페 앞 허브 화분이야\./);
assert.equal(T.answer('bami','포도랑 같이 읽는 거야?',after('bami')).text,'응, 포도랑 같이.');
assert.match(T.answer('bami','도리랑 같이 하는 거야?',after('bami')).text,/^아니, 포도랑/);
assert.match(T.answer('bami','무슨 책 읽어?',[]).text,/포도랑 같은 책을 한 장씩 넘겨 보고 있어/,'not "얇은 편지지"');
assert.match(T.answer('dori','언제 할 거야?',after('dori')).text,/여섯 시쯤까지는 이거 하고 있을 거야\. 그다음엔 조약돌 물가에서 부두 계단에 발을 담그고 있을 거야\./);
assert.match(T.answer('dori','그래서 어떻게 됐어?',after('dori')).text,/^아직 하는 중이야/);
assert.match(T.answer('dori','재밌어?',after('dori')).text,/^응, 재밌어/);
const join=T.answer('dori','나도 같이 하고 싶다',after('dori'));
assert.match(join.text,/^그럼 와\. 나 지금 조약돌 물가에 있어/);assert.equal(join.worldHint,'visit');
assert.equal(T.answer('mugi','무슨 요일이야?',after('mugi')),null,'not a question about the activity');
assert.equal(T.answer('mugi','나 오늘 뭐 했게?',after('mugi')),null);

// a guessed verb is the same question as "뭐 해?"; "왜" and "언제" are understood in more shapes
assert.match(T.answer('nabi','뭐 굽고 있어?',[]).text,/^토리랑 모자 모양 반죽을 빚고 있어\./);
assert.match(T.answer('bami','뭐 읽어?',[]).text,/^포도랑 같은 책을 한 장씩 넘겨 보고 있어\./);
assert.equal(T.answer('mugi','뭐 좋아해?',[]),null);assert.equal(T.answer('mugi','뭐 먹었어?',[me('나 방금 왔어'),pal('어서 와.')])?.beat?.act,'meal');
assert.match(T.answer('mugi','그거 왜 해?',after('mugi')).text,/좋아하잖아|좋아서|하고 싶은 날/);
assert.match(T.answer('nabi','언제 다 돼?',after('nabi')).text,/까지는 이거 하고 있을 거야/);

// 4. The last turns are remembered: a reason, a choice the resident offered, what was said face to face.
const tired=[me('오늘 좀 피곤해'),pal('오늘 많이 썼네.'),me('과제가 너무 많아서'),pal('과제가 너무 많아서 그랬구나. 언제까지야?'),me('나도 바질 좋아해'),pal('너도 바질 좋아하는구나.')];
assert.equal(T.answer('mugi','아까 내가 왜 피곤하다고 했지?',tired).text,'“과제가 너무 많아서”라고 했잖아.');
assert.match(T.answer('mugi','아까 내가 왜 피곤하다고 했지?',[me('오늘 좀 피곤해'),pal('오늘 많이 썼네.')]).text,/^이유는 아직 못 들었어/);
assert.equal(T.answer('podo','아까 내가 왜 그냥 왔다고 했지?',[me('오늘 도서관 갔다 왔어'),pal('어땠어?'),me('자리가 없어서'),pal('자리가 없어서 그랬구나.')]).text,'“자리가 없어서”라고 했잖아.','the word asked about was never said: the latest reason is given');
const stamp=[pal('오늘의 꾹꾹이 도장 고를래? 작은 앞발 하나, 아니면 큰 앞발 두 개.'),me('작은 앞발 하나!'),pal('꾸욱.'),me('무슨 맛 쿠키야?'),pal('버터 쿠키.')];
assert.match(T.answer('nabi','너가 고르라고 했잖아',stamp).text,/넌 “작은 앞발 하나” 골랐고/);
T.note('bami','field','me','이 책 어디까지 읽었어?');T.note('bami','field','pal','반쯤 왔어. 여기서부터가 재밌어.');T.note('bami','field','event','같이 걷기로 했잖아');
const across=T.answer('bami','아까 무슨 얘기했지?',[],{channel:'dm'}).text;
assert.match(across,/아까 만났을 때/);assert.match(across,/같이 걷기로 했잖아/,'what was agreed face to face is known in the chat');
T.forget('bami');
assert.doesNotMatch(T.answer('bami','아까 무슨 얘기했지?',[],{channel:'dm'}).text,/아까 만났을 때/,'forgotten notes are gone');

// 5. No turn ends on a bare nod.
const mugi=talk('mugi',['오늘 좀 피곤해','과제가 너무 많아서','내일 아침 9시까지 내야 돼','세 개 남았어']);
assert.equal(mugi[1].text,'아이고, 그랬겠다. 언제까지야?','a reason is met with a feeling, not said back');
assert.equal(mugi[2].text,'내일 아침 9시까지구나. 얼마나 남았어?');
assert.match(mugi[3].text,/^세 개 남았구나\./);assert.doesNotMatch(mugi[3].text,/\?$/,'after two questions in a row the resident stops asking');
assert.equal(say('nabi','나는 아직 안 먹었어').text,'아직이야? 배고프겠다. 얼른 뭐라도 먹어.');
const exam=talk('dori',['오늘 시험 봤어','생각보다 어려웠어','수학이 제일']);
assert.match(exam[0].text,/어땠어\?$/);assert.equal(exam[1].text,'어려웠구나! 어디가 제일 막혔어?');assert.doesNotMatch(exam[2].text,/\?$/);
assert.equal(say('mugi','나도 바질 좋아해').text,'너도 바질 좋아하는구나. 바질은 어떤 점이 좋아?');
assert.match(say('mugi','저녁은 먹었어?').text,/^뭘 먹었는지는 흐릿해\..*너는 뭐 먹었어\?$/,'a meal question is not answered with the dish told as eaten');
// each resident keeps its own way of asking
assert.equal(T.enrich('bibi','과제가 밀렸어',[],{text:'응.',beat:{act:'listen'}}).text,'응. 언제까지?');
assert.equal(T.enrich('nunu','과제가 밀렸어',[],{text:'으응.',beat:{act:'listen'}}).text,'으응. 언제까지야?');
assert.equal(T.enrich('nunu','손님이 너무 많아서',[],{text:'으응.',beat:{act:'listen'}}).text,'으응, 그랬겠다아.','Nunu drawls a statement, not every question');
// read from lines nobody had tuned for: a new subject is not taken as the answer to the last question, a verb is not echoed as a noun
const prepAsked=[me('이번 주에 면접 있어'),pal('면접 이번 주구나. 준비는 어디까지 했어?')];
assert.doesNotMatch(say('tori','금요일까지 자기소개서 내야 해',prepAsked).text,/거기까지만 하고 덮자/);
assert.match(say('tori','금요일까지 자기소개서 내야 해',prepAsked).text,/^금요일까지구나\./);
const bestAsked=[me('맛있었어'),pal('맛있었구나. 뭐가 제일 좋았어?')];
assert.doesNotMatch(say('nunu','내일 여행 가',bestAsked).text,/목소리가 밝다|가구나/);
assert.match(say('nunu','내일 여행 가',bestAsked).text,/어디로 가\?$/);
assert.equal(say('nunu','짐을 아직 안 쌌어',[me('내일 여행 가'),pal('어디로 가?'),me('제주도'),pal('잘 다녀와.')]).text,'아직이구나아. 언제 하려고?');
assert.equal(say('tori','반쯤 썼어',[me('금요일까지 자기소개서 내야 해'),pal('금요일까지구나. 얼마나 남았어?')]).text.startsWith('그만큼 했으면'),true,'what is done is not said back as what is left');
const movie=talk('bibi',['어제 영화 봤어','생각보다 별로였어','결말이 이상했어']);
assert.equal(movie[1].text,'별로였구나. 뭐가 별로였어?','a dislike is not asked about as a place where one got stuck');assert.match(movie[2].text,/^결말\? 그건 좀 아쉽다\./);
assert.match(T.enrich('nunu','수학을 못 봐서',[me('나 오늘 시험 망쳤어'),pal('마음처럼 안 됐구나.')],{text:'응.',beat:{act:'listen'}}).text,/그랬겠다/);
// lines that only hand the turn back are gone from a run of ordinary statements
const hollow=/^(?:응+|어어|엉|음|아하|오케이|접수)?[.,!\s]*(?:그랬구나|그렇구나|계속해|계속 말해 봐|이어서 해 줘|따라가고 있어|듣고 있어|듣는 중)[.!\s]*$/;
for(const id of ['mugi','nabi','dori','bami','podo','bibi','nunu','tori','dot','sori','miyu','jadu'])
  for(const line of ['과제가 너무 많아서','오늘 시험 봤어','나는 아직 안 먹었어','내일까지 보고서 내야 돼','집에서 쉬고 있었어'])
    assert.doesNotMatch(say(id,line).text,hollow,id+' '+line);

// a mishap is said back and asked about; the resident's own day is not pushed onto the player's news
assert.equal(say('mugi','컵 깼어').text,'컵? 아이고. 어쩌다 그랬어?');
assert.doesNotMatch(say('mugi','어제 친구 만났어',[me('안녕'),pal('반가워!'),me('오늘 더웠어'),pal('그랬구나.'),me('집에 있었어'),pal('집에 있었구나.')]).text,/허브 화분/);
// the neighbours' own talk is left to the village's answer
window.KkulSocial.heard=()=>({with:'nunu',lines:[{id:'mugi',text:'오늘 길이 짧게 느껴져.'},{id:'nunu',text:'같이 걸어서 그런가.'}]});
assert.equal(T.answer('mugi','방금 무슨 얘기 하고 있었어?',[],{channel:'field'}),null);
assert.notEqual(T.answer('mugi','아까 우리 무슨 얘기했지?',[],{channel:'field'}),null);
delete window.KkulSocial.heard;

assert.equal(say('dori','나 오늘 이사했어').text,'오, 그랬어? 어땠어?','the player\'s "나" is not said back');
assert.equal(say('tori','나 방금 넘어졌어').text,'어이쿠, 아프겠다. 괜찮아?');
assert.equal(say('dori','아직 다 못 풀었어',[me('나 오늘 이사했어'),pal('오늘 이사했구나! 어땠어?')]).text,'아직이구나! 언제 하려고?');

// 6. What must not be touched: safety and policy lines, grounded answers, a player in distress, small words.
const policy={text:'약이나 술에 대해서는 내가 답할 수 없어.',policy:true};
assert.equal(T.enrich('mugi','수면제 먹어도 돼?',[],policy),policy);
const grounded={text:'지금은 찻잔 카페에 있어.',grounded:true};
assert.equal(T.enrich('mugi','어디야?',[],grounded),grounded);
const quiet={text:'응. 여기 있어.',beat:{act:'listen'}};
assert.equal(T.enrich('mugi','너무 힘들어서 못 하겠어',[],quiet),quiet,'no question is put to someone who is struggling');
assert.equal(T.enrich('mugi','응',[],quiet),quiet);

// someone under strain is asked nothing, but what was said is said back
window.KkulDialogue.strain=()=>true;
assert.equal(T.enrich('mugi','다음 주 월요일까지 다시 써야 해',[me('나 오늘 회사에서 혼났어'),pal('마음처럼 안 풀린 날이네.')],{text:'그랬구나. 나 여기서 듣고 있어.',beat:{act:'listen'}}).text,'다음 주 월요일까지구나.');
window.KkulDialogue.strain=text=>/죽을 것 같|너무 힘들어서 못/.test(text);

// 7. At night the talk leads to the bed, with the button for it.
const sleepy=T.night('mugi','응 근데 너무 졸려',[],'comfort',{restLine:'잎사귀는 접어 놓을게.'});
assert.match(sleepy.text,/오늘은 여기까지 하고 자자/);assert.equal(sleepy.tool,'rest');
assert.equal(T.night('mugi','잠이 안 와',[],'comfort',{}),null,'not sleepy');
const due=T.night('mugi','내일 아침 9시까지 내야 돼',[],'deadline',{scripted:'내일 걱정이 이불 속까지 따라왔구나.'});
assert.match(due.text,/^내일 아침 9시까지구나\./,'a deadline is not heard as a waking time');assert.equal(due.tool,'rest');
assert.equal(T.night('mugi','과제가 아직 안 끝났어',[],'deadline',{scripted:'내일 걱정이 이불 속까지 따라왔구나.'}).text,'내일 걱정이 이불 속까지 따라왔구나.','a named worry gets the reply written for it');
assert.equal(T.night('mugi','폰을 계속 보게 돼',[],'comfort',{}).tool,'phone');
const late=T.enrich('mugi','과제가 아직 남았어',[me('잠이 안 와.'),pal('무슨 일로 잠이 안 와?')],{text:'응, 따라가고 있어.',beat:{act:'listen'}},{night:true});
assert.equal(late.tool,'rest');
const early=T.enrich('mugi','내일 일찍 일어나야 하는데',[me('잠이 안 와.'),pal('무슨 일로 잠이 안 와?')],{text:'어어, 그랬구나.',beat:{act:'listen'}},{night:true});
assert.doesNotMatch(early.text,/남은 건/,'no task was named, so nothing is said to be left over');assert.equal(early.tool,'rest');assert.doesNotMatch(late.text,/\?$/,'no question that wakes the player further');

// 8. A group room: someone speaks first, and an outing talked into a day goes into the village calendar.
const opening=T.groupOpening(['dori','mugi','nabi']);
assert.equal(opening.length,2);assert.match(opening[0].text,/^왔어\? 나는 비비랑 조약돌 선착장을 만들고 있어/);assert.match(opening[1].text,/\?$/);
const basket={dori:['파란 손수건'],mugi:['바질 한 줌'],nabi:['발도장 쿠키']};
assert.equal(T.groupPlan('오늘 날씨 좋다',[],['dori','mugi','nabi'],basket),null);
assert.equal(T.groupPlan('소풍 가기 싫어',[],['dori','mugi','nabi'],basket),null);
const plan=T.groupPlan('이번 주말에 피크닉 갈래?',[],['dori','mugi','nabi'],basket);
assert.equal(plan.length,3);assert.match(plan[0].text,/이번 토요일에 소풍, 좋아/);assert.match(plan[1].text,/바질 한 줌을 챙길게/);
const kept=T.promises();
assert.equal(kept.length,1);assert.equal(kept[0].date,'2026-12-12','the Saturday after Monday 7 December');assert.deepEqual([...kept[0].members],['dori','mugi','nabi']);
assert.equal(JSON.stringify(kept).includes('피크닉'),false,'none of the player\'s words are kept');
assert.match(T.groupPlan('그럼 토요일에 보자',[{from:'dori',text:plan[0].text}],['dori','mugi','nabi'],basket)[0].text,/^응, 토요일에 봐/,'the same day is not written twice');
assert.equal(T.promises().length,1);
T.reset();assert.equal(T.promises().length,0);
console.log('PASS turn taking: 11 captions, activity answers, three kinds of recall, follow-ups without a bare nod for ten residents, untouched safety lines, night leads to bed, group opening and a kept outing day');
