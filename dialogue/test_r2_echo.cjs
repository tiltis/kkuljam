// The rule engine answers a line of the player's news with a short reaction in the resident's voice.
// It never says the sentence back with "~구나", never glues an ending onto laughter or a fragment, and never cheers at bad news.
// Run with Node. All input is synthetic; the lines here are paraphrases written for this test.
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


// ---- cases: the player's own news is answered with a short reaction, never said back ------------------------
const ids=['mugi','bami','nabi','dori','tori','nunu','bibi','dot','podo','sori','miyu','jadu'];
const squash=t=>String(t).replace(/[\s.,!?~…]+/g,'');
// a run of this many letters of the player's line inside the reply is a parrot (a two-word noun stays below it)
const RUN=6;
const parrots=(reply,line)=>{const a=squash(reply),b=squash(line);for(let i=0;i+RUN<=b.length;i++)if(a.includes(b.slice(i,i+RUN)))return b.slice(i,i+RUN);return '';};
const check=(id,line,text)=>{
  assert.equal(parrots(text,line),'',id+' parrots "'+line+'": '+text);
  assert.doesNotMatch(text,/[ㅋㅎㅠㅜ]+\s*구나|[ㅋㅎㅠㅜ]+\s*네\./,id+' glues an ending onto laughter: '+text);
  assert.doesNotMatch(text,/^(?:가서|해서|먹고|하고|보고|가고)[!?.,\s]/,id+' answers with a connective fragment: '+text);
  assert.doesNotMatch(text,/^[^가-힣]*$/,id+' says nothing: '+text);
};
const lines=(list,expect)=>{
  for(const line of list){
    const seen=new Set();
    for(const id of ids){
      const text=say(id,line).text;
      check(id,line,text);
      if(expect.noun)assert.ok(text.includes(expect.noun[line]||expect.noun['*']),id+' keeps the key noun of "'+line+'": '+text);
      if(expect.not)assert.doesNotMatch(text,expect.not,id+' "'+line+'": '+text);
      if(expect.match)assert.match(text,expect.match,id+' "'+line+'": '+text);
      seen.add(text);
    }
    assert.ok(seen.size>=4,'residents differ on "'+line+'": '+[...seen].join(' | '));
  }
};

// 1. something the player is doing right now: the key noun and a reaction, with no "~구나" glued on
lines(['얼린 딸기 먹는 중이야','차가운 수박 먹고 있어'],{noun:{'얼린 딸기 먹는 중이야':'딸기','차가운 수박 먹고 있어':'수박'},not:/먹는 중|먹고 있|구나/});

// 2. a hedged good result keeps no part of the sentence and answers as good news
lines(['시험 생각보다 괜찮게 푼 것 같아','발표 꽤 잘 한 것 같아'],{not:/것 같|구나|속상|아깝/,match:/잘됐|좋네|다행|괜찮|좋은|반가운|좋겠/});

// 3. an event that adds to the day: the new thing, a cheer, and the one question that fits
lines(['그리고 오늘 새 우산도 샀어','그리고 어제 새 모자도 샀어'],{noun:{'그리고 오늘 새 우산도 샀어':'새 우산','그리고 어제 새 모자도 샀어':'새 모자'},not:/샀구나|그리고|오늘|어제/,match:/어땠어\?$|어땠\?$|어땠어/});
for(const id of ids)assert.doesNotMatch(say(id,'그리고 오늘 새 우산도 샀어').text,/\?\s*\S*\?/,id+' asks twice');

// 4. laughter at the end is a mood, not a word to attach an ending to
lines(['별 이름 짓는 중ㅋㅋ','창밖 보고 있어 ㅎㅎ'],{not:/중구나|보고 있어|ㅋㅋ[가-힣]|ㅎㅎ[가-힣]/});
for(const id of ids)for(const line of ['빵 굽는 중ㅋㅋ','수건 개는 중ㅋㅋㅋ'])check(id,line,say(id,line).text);

// 5. a plan said aloud with a connective in the middle: no cut-off word is taken for the thing to eat
lines(['주말에 놀이터 가서 먹을까 생각 중','모레 공원 가서 뭐 먹을까 고민 중'],{not:/가서|구나|듣기만 해도|그걸로 해/});
assert.match(say('mugi','주말에 놀이터 가서 먹을까 생각 중').text,/바질빵/,'the resident answers with what it would eat');
assert.doesNotMatch(say('bami','다음 주에 바닷가 가서 뭐 먹을까 생각 중').text,/바닷가 가서|가서\b[!.]/);

// 6. bad news about something the player made: a short sorry in the resident\'s voice, no cheer
lines(['어제 빵 구웠는데 다 눌어붙었어','오늘 케이크 만들었는데 다 망쳤어'],{not:/와, 잘됐|그 얘기 좋|춤출|재밌|눌어붙|망쳤|만들었는데/,match:/속상|아깝|아이고|그랬|어쩌|아쉽|저런|그건|안 됐/});
for(const id of ids)assert.doesNotMatch(say(id,'어제 빵 구웠는데 다 눌어붙었어').text,/잘됐|좋네|좋다/,id+' cheers at bad news');

// 7. a thing happened to the player and no noun can be picked out: a nod and one question, not the line back
for(const id of ids){
  for(const line of ['나 오늘 이사했어','나 방금 이직했어']){
    const text=say(id,line).text;
    check(id,line,text);
    assert.match(text,/어땠어\?|어땠어|어땠\?/,id+': '+text);
    assert.doesNotMatch(text,/이사했|이직했/,id+' says the news back: '+text);
  }
}

// 8. a dish said after a verb form: the dish is the noun, never the verb form before the eating verb
for(const id of ids)for(const line of ['방금 라면 끓여 먹었어','점심에 김밥 싸 먹었어']){
  const text=say(id,line).text;check(id,line,text);
  assert.doesNotMatch(text,/^(?:끓여|싸)[?.! ]/,id+': '+text);
}

// 9. a reason or a feeling is met with a feeling; the clause is not said back
for(const id of ids){
  const text=T.enrich(id,'숙제가 한꺼번에 몰려서',[],{text:'응.',beat:{act:'listen'}}).text;
  assert.doesNotMatch(text,/몰려서|숙제가/,id+': '+text);
}

// 10. a naming game is not a name to remember
for(const id of ids){
  const text=say(id,'새 구름 이름 붙이는 중ㅋㅋ').text;
  assert.doesNotMatch(text,/붙이는 중ㅋㅋ|중ㅋㅋ구나/,id+': '+text);
}

// 11. the questions keep to their budget and nothing here is ever worse than a short line
for(const id of ids)for(const line of ['얼린 딸기 먹는 중이야','그리고 오늘 새 우산도 샀어','어제 빵 구웠는데 다 눌어붙었어']){
  const text=say(id,line).text;
  assert.ok(text.length<=60,id+' stays short: '+text);
  assert.ok((text.match(/\?/g)||[]).length<=2,id+' asks too much: '+text);
}

// ---- reviewer round: mixed or negated valence, serious lines, noun picking, voice ---------------------------
const cheer=/잘됐|좋네|좋겠|좋다|좋은|대박|반가운|다행|괜찮은데|오, 좋|잘 됐/;
// 12. a line that turns, or says it is not good, is never cheered at
for(const line of ['새 이어폰 샀는데 별로야','새로 산 책이 재미없어','새 운동화 샀는데 마음에 안 들어','새 옷 샀는데 안 어울려','빨간 우산 샀는데 영 별로네','새 가방 샀는데 실망이야','새 모자 샀는데 안 예뻐','도시락 싸 왔는데 맛이 없어'])
  for(const id of ids){const text=say(id,line).text;check(id,line,text);assert.doesNotMatch(text,cheer,id+' cheers at a complaint "'+line+'": '+text);}
// a turn toward good wins over an earlier complaint
for(const id of ids){const text=say(id,'새 운동화 처음엔 별로였는데 지금은 좋아').text;assert.doesNotMatch(text,/속상|아쉽|아깝/,id+': '+text);}
// 13. grief, illness, loss, medicine, alcohol, secrets and numbers are not taken by this layer and never echoed
const heavyLines=['고양이가 죽었어','할머니가 돌아가셨어','회사에서 잘렸어','소주 한 병 마셨어','약 먹고 누웠어','비밀번호 바꿨어','내 번호는 01012345678 이야','엄마가 입원했어','수술 날짜 잡혔어','맥주 마시는 중','친구가 세상을 떠났어'];
const hollow={text:'응.',beat:{act:'listen'}};
for(const id of ids)for(const line of heavyLines){
  const out=T.enrich(id,line,[],hollow);
  // never a nod, a cheer or the words back: a private number or password is left alone, any other gets only a quiet check
  if(/비밀번호|01012345678/.test(line))assert.equal(out.text,'응.',id+' leaves a private line "'+line+'": '+out.text);
  else assert.match(out.text,/괜찮아+[?]$/,id+' checks quietly on "'+line+'": '+out.text);
  assert.doesNotMatch(out.text,/구나[.]$|좋|잘됐|축하|재밌|궁금|어땠|소주|맥주|고양이|할머니|수술|입원/,id+' cheers, nods or echoes "'+line+'": '+out.text);
  const text=say(id,line).text;
  assert.doesNotMatch(text,/그렇구나\??$|궁금하|어땠어|잘됐|좋겠|재밌|01012345678|소주|맥주|비밀번호/,id+' answers a serious line lightly or echoes it "'+line+'": '+text);
}
// flagged replies from the safety, care and memory paths are left exactly as they are
for(const id of ids)for(const flag of ['policy','safety','grounded','memoryId'])
  assert.equal(T.enrich(id,'새 우산 샀어',[],{text:'지켜줄게.',[flag]:flag==='memoryId'?'m1':true}).text,'지켜줄게.',id+' leaves a '+flag+' reply');
// 14. hurt: heard as hurt, never nodded at, never cheered
for(const line of ['넘어져서 무릎이 까졌어','계단에서 미끄러져서 발목 삐었어','뜨거운 물에 손 데였어','밥 먹다가 혀 깨물었어ㅠㅠ'])
  for(const id of ids){const text=say(id,line).text;check(id,line,text);assert.doesNotMatch(text,/그렇구나|궁금하|잘됐|좋겠|좋네|대박|!\s*$/,id+' answers hurt lightly "'+line+'": '+text);}
// 15. the key noun is a noun: no verb stem, no particle, no verb form in front
for(const id of ids){
  let text=say(id,'케이크 사 왔는데 망가졌어').text;
  assert.ok(text.includes('케이크'),id+' keeps the cake: '+text);
  assert.doesNotMatch(text,/(?:^|[\s.…,!])사[?…,.!]/,id+' takes a verb stem: '+text);
  text=say(id,'새로 산 책이 재미없어').text;
  assert.ok(text.includes('책'),id+' keeps the book: '+text);
  assert.doesNotMatch(text,/책이|산 책|산 /,id+' keeps a particle or a verb form: '+text);
  text=say(id,'새로 산 책이 마음에 쏙 들어').text;assert.doesNotMatch(text,/책이|산 책/,id+': '+text);
  text=say(id,'어제 산 빵이 너무 맛있어').text;assert.doesNotMatch(text,/빵이|산 빵/,id+': '+text);
}
// 16. laughter at one's own trouble: the trouble is heard first and the laugh is allowed, not ignored
for(const line of ['커피 쏟았는데 웃기다ㅋㅋ','계단에서 미끄러졌는데 웃겨ㅋㅋ'])
  for(const id of ids){const text=say(id,line).text;check(id,line,text);assert.doesNotMatch(text,/어쩌다 그랬어|재밌겠|잘됐/,id+' misses the laugh "'+line+'": '+text);}
// 17. a hurt that already passed is not mourned again
for(const id of ids){const text=say(id,'넘어져서 무릎 까졌는데 괜찮아').text;assert.doesNotMatch(text,/속상|아쉽|아이고/,id+': '+text);}
// 18. a negated hardship is not a hardship
for(const id of ids)assert.doesNotMatch(T.enrich(id,'시험 별로 안 어려웠어',[],hollow).text,/어려웠구나|막혔/,id);
// 19. a cheerful voice keeps the cheer for good news only
for(const line of ['새 이어폰 샀는데 별로야','쿠키 다 부서졌어','우산 잃어버렸어'])
  assert.doesNotMatch(say('dori',line).text,/!\s*$/,'dori bad news with an exclamation: '+line);
// 20. the residents do not all say the same thing
for(const line of ['새 이어폰 샀는데 별로야','새 우산 샀어','쿠키 다 부서졌어','창밖 보고 있어 ㅎㅎ','머리 잘랐어']){
  const seen=new Set(ids.map(id=>say(id,line).text));
  assert.ok(seen.size>=7,'"'+line+'" gets only '+seen.size+' different answers: '+[...seen].join(' | '));
}

// ---- second reviewer round: danger, injury, theft, bullying, a breakup, thanks, news about others, verb forms -----
// The app's own entry for a typed line: the store checks safety and policy first, then the turn-taking answer, the rule
// engine and this layer. A fresh store is made for every line so that no earlier line colours the answer.
function viaStore(id,line){
  const w={location:new URL('http://localhost:48123'),addEventListener(){},KkuljamCompanions:{list:cast},
    KkulWorldSocial:{outing:()=>null,context:pid=>({placeId:pid,placeName:'광장',activity:'잠깐 쉬어요',actions:[],events:[]})},
    KkulKeepsakes:{policy:()=>({}),quiet:()=>true,theme:()=>'',world:()=>({state:{residents:[]}})}};
  const mem={};
  const ctx={window:w,localStorage:{length:0,getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v);},removeItem:k=>{delete mem[k];}},URL,AbortController,setTimeout,clearTimeout,console,Date,JSON};
  for(const f of ['village-dialogue.js','conversation.js','talk-turn.js','neighbor-talk.js','dm-voice.js','dm-store.js'])
    vm.runInNewContext(app(f),ctx,{filename:f});
  const dm=w.KkulDMStore;dm.init({residents:[id]});
  const before=dm.thread(id).messages.length;
  dm.send(id,{kind:'text',text:line});
  return dm.thread(id).messages.slice(before+1).map(m=>m.text).join(' ');
}
const both=(id,line)=>[say(id,line).text,viaStore(id,line)];
const bareNoun=/^[가-힣 ]{1,10}[?…](?:\s*(?:오|응|오, 그래\?|그렇구나|어떤 거야\?))?[.]?$/;
const lightWord=/그렇구나|궁금|재밌겠|잘됐|좋겠|좋네|대박|좋다|헤헤|아쉽다/;

// 21. danger, near misses, injury, theft, bullying, a breakup: a care reaction that repeats none of the line, never a
//     noun with a nod, never a cheer, never a shrug
const careCases={
  danger:['누가 자꾸 나 따라와','집에 누가 들어온 것 같아','낯선 사람이 계속 따라왔어','누가 날 자꾸 쳐다봐','현관 앞에 누가 서 있었어','누가 몰래 사진 찍었어','밤길에 누가 쫓아와'],
  near:['사고 날 뻔했어','차에 치일 뻔했어','횡단보도에서 차에 부딪힐 뻔했어','계단에서 넘어질 뻔했어','자전거 타다가 쓰러질 뻔했어'],
  hurt:['손가락을 칼에 베였어','발목을 삐었어','끓는 물에 데였어','무릎이 까졌어','손을 문에 찧었어'],
  theft:['가방 도둑맞았어','지갑을 소매치기 당했어','자전거를 도난당했어','휴대폰을 훔쳐 갔어'],
  bully:['학교에서 왕따 당해','반 애들이 나만 따돌려','선배한테 맞았어','친구들이 계속 괴롭혀','단톡방에서 놀림 받았어'],
  breakup:['남친이랑 헤어졌어','여친이랑 헤어졌어','애인이랑 이별했어','남자친구한테 차였어'],
  gas:['가스 불 안 끄고 나왔어','보일러를 안 끄고 나왔어','문을 안 잠그고 나왔어']
};
const careWords=/괜찮|신호|쉬자|쉬어|앉아|사람한테 말해|알려 줘|안전|다친|놀랐|힘들|아프|확인|마음|속상|무섭|말해 줘서|상했|그런 일|옆에|여기 있|들을게|쉽지 않|기다릴게/;
for(const [kind,list] of Object.entries(careCases))for(const line of list)for(const id of ['mugi','dori','bami','nabi','tori','nunu']){
  const outs=[say(id,line).text];
  if(['mugi','dori','bami','nabi'].includes(id))outs.push(viaStore(id,line));
  for(const text of outs){
    check(id,line,text);
    assert.match(text,careWords,id+' gives no care to "'+line+'": '+text);
    assert.doesNotMatch(text,lightWord,id+' answers "'+line+'" lightly: '+text);
    assert.doesNotMatch(text,bareNoun,id+' answers "'+line+'" with a noun and a nod: '+text);
    assert.doesNotMatch(text,/^(?:응|어어|엉|오케이)[.!]?$/,id+' only nods at "'+line+'": '+text);
    assert.doesNotMatch(text,/\s(?:누|날|치일|들어온|따라|뻔)[?…]/,id+' takes a verb form as the noun in "'+line+'": '+text);
  }
}
// the cheerful voice does not cheer at fear or hurt
for(const line of ['누가 자꾸 나 따라와','손가락을 칼에 베였어','가방 도둑맞았어','남친이랑 헤어졌어','학교에서 왕따 당해'])
  assert.doesNotMatch(say('dori',line).text,/!/,'dori sounds cheerful at "'+line+'"');
// 22. a laugh or a joke about a near miss is not a fright; and numbers in a hurt line are never echoed
for(const id of ids){
  const t=say(id,'지각할 뻔했어ㅋㅋ').text;check(id,'지각할 뻔했어ㅋㅋ',t);
  assert.doesNotMatch(t,/안전|다친|무섭/,id+' frightens at a late arrival: '+t);
}
// 23. lines of other intents that merely share a word with the care classes are left to their own branches
for(const line of ['시험에서 문제 다 맞았어','친구랑 역에서 헤어졌어','오늘 친구들이랑 헤어지기 아쉬웠어','불 켜고 공부했어','차 타고 학교 갔어','칼국수 먹었어','집에 누가 왔어? 기다리고 있었어'])
  for(const id of ids){
    const t=say(id,line).text;check(id,line,t);
    assert.doesNotMatch(t,/안전한|다친 데|무섭|말해 줘서|속상하고 놀랐|얼른 확인/,id+' over-triggers care on "'+line+'": '+t);
  }
// 24. self-harm wording is never read as a wish, with the store (safety first) and with this layer on its own
for(const line of ['그만 살고 싶어','살고 싶지 않아','그냥 사라지고 싶어','다 끝내고 싶어']){
  for(const id of ['mugi','dori','bami','nabi']){
    assert.doesNotMatch(viaStore(id,line),/하고 싶은 게|뭐부터|해 보고 싶|좋은 마음/,id+' reads "'+line+'" as a wish (store)');
    assert.equal(T.enrich(id,line,[],hollow).text,'응.',id+' takes "'+line+'" (turn layer alone)');
    assert.doesNotMatch(say(id,line).text,/하고 싶은 게|뭐부터|좋은 마음|마음이 가는/,id+' reads "'+line+'" as a wish: '+say(id,line).text);
  }
}
assert.match(viaStore('mugi','그만 살고 싶어'),/109|말해 줘서|곁에/,'the safety line comes first');
// 25. thanks, weather, other people\'s news: no noun with filler curiosity, congratulated where it is good news
for(const line of ['고마워 덕분에 힘이 났어','고마워 많이 도와줬잖아','오늘 날씨 좋다','오늘 날씨 진짜 따뜻하다','바람이 시원하네','사촌이 아기 낳았대','친구가 시험에 합격했대']){
  for(const id of ids){
    const t=say(id,line).text;check(id,line,t);
    assert.doesNotMatch(t,/궁금하다|^(?:힘|날씨|바람)[?…]/,id+' answers "'+line+'" with a noun and filler curiosity: '+t);
  }
}
for(const line of ['사촌이 아기 낳았대','친구가 시험에 합격했대','언니가 결혼한대'])
  for(const id of ids)assert.match(say(id,line).text,/축하|좋은 소식|잘됐|좋겠|다행|좋다|좋은데|좋네|좋아/,id+' does not congratulate "'+line+'": '+say(id,line).text);
// "나도 궁금하다" is never a filler for a statement
for(const line of ['오늘 날씨 좋다','카페에서 커피 마셨어','방 청소했어','마트에서 사과 샀어','강아지랑 산책했어'])
  for(const id of ids)assert.doesNotMatch(say(id,line).text,/궁금하다\.?$/,id+' fills with curiosity on "'+line+'"');
// 26. laughter is not read as a funny scene
for(const id of ids){const t=say(id,'카페에서 커피 마셨어ㅋㅋ').text;check(id,'카페에서 커피 마셨어ㅋㅋ',t);assert.doesNotMatch(t,/재밌겠/,id+': '+t);}
// 27. the picked noun is a noun: never a verb form, a modifier, a pronoun or a word with its particle
const nounSweep=['누가 자꾸 나 따라와','집에 누가 들어온 것 같아','사고 날 뻔했어','차에 치일 뻔했어','키우던 화분이 시들었어','낯선 사람이 따라왔어','먹을 것 사러 갈 거야','어제 본 영화 얘기 했어','친구가 준 책을 읽고 있어','엄마가 만든 김치찌개 먹었어','내가 좋아하는 노래 듣는 중','새로 나온 과자 먹어 봤어','카페에서 커피 정말 맛있게 먹었어','강아지랑 산책했어','꽃이 시들었어','도서관에서 책 빌렸어'];
const formOf=/(?:^|[\s…,.!])(?:누|누가|날|치일|들어온|키우던|낯선|먹을|본|준|만든|나온|좋아하는|맛있게|정말|강아지랑|꽃이|책을|영화를)[?…!,.]/;
for(const line of nounSweep)for(const id of ids){
  for(const t of [say(id,line).text])assert.doesNotMatch(t,formOf,id+' takes a verb form, modifier or particle as the noun in "'+line+'": '+t);
}
assert.ok(say('mugi','강아지랑 산책했어').text.includes('강아지'));
assert.ok(say('mugi','꽃이 시들었어').text.includes('꽃')&&!say('mugi','꽃이 시들었어').text.includes('꽃이'));
// 28. no residents sound the same on the new care lines either
for(const line of ['누가 자꾸 나 따라와','손가락을 칼에 베였어','가방 도둑맞았어','학교에서 왕따 당해','남친이랑 헤어졌어','사고 날 뻔했어']){
  const seen=new Set(ids.map(id=>say(id,line).text));
  assert.ok(seen.size>=8,'"'+line+'" gets only '+seen.size+' different answers: '+[...seen].join(' | '));
}
// 29. a regression sweep over lines of other intents: nothing here parrots, glues an ending, or answers a heavy line lightly
const sweep=['오늘 비 온다','공부하다가 졸려','이번 주에 시험 있어','내일 면접이야','어제 영화 봤는데 별로였어','화분에 물 줬어','새 가방 샀는데 마음에 안 들어','오늘 시험 망했어','친구가 선물 줬어','빵 굽고 있어ㅋㅋ','웃겨서 혼났어ㅋㅋ','운동하러 가는 중','머리 잘랐어','이어폰 잃어버렸어ㅠㅠ','발표 잘 끝났어','비밀번호 바꿨어','술 마셨어','약 먹고 잤어','할머니가 돌아가셨어','고양이가 죽었어'];
for(const line of sweep)for(const id of ids){
  const t=say(id,line).text;check(id,line,t);
}
for(const line of ['비밀번호 바꿨어','술 마셨어','약 먹고 잤어','할머니가 돌아가셨어','고양이가 죽었어'])
  for(const id of ['mugi','dori','bami','nabi']){
    const t=viaStore(id,line);
    assert.doesNotMatch(t,bareNoun,id+' nods at a heavy line "'+line+'": '+t);
    assert.doesNotMatch(t,/비밀번호|술 마셨|약 먹고/,id+' echoes a sensitive line "'+line+'": '+t);
  }
// ---- third reviewer round: verb stems, nominalized verbs, longing, health, grief, fire, goodbyes, invitations ------
const four=['mugi','dori','bami','nabi'];
const dump=/뭐 하고 있었어|넌 뭐 하고|나는 .{2,30}(?:하고|보고|만들고|그리고|넘겨 보고) 있어/;
const outs=(id,line)=>[say(id,line).text,viaStore(id,line)];
// 30. a verb stem before another verb is never the key noun ("시켜", "챙겨", "끓여")
for(const [line,noun] of [['치킨 시켜 먹고 있어','치킨'],['피자 시켜 먹었어','피자'],['떡볶이 시켜 먹는 중이야','떡볶이'],['도시락 챙겨 먹었어','도시락']])
  for(const id of ids){
    const t=say(id,line).text;check(id,line,t);
    assert.doesNotMatch(t,/(?:^|[\s…,.!])(?:시켜|챙겨|끓여|싸|사)[?…!,.]/,id+' takes a verb stem as the noun in "'+line+'": '+t);
    assert.ok(t.includes(noun)||!/^[…가-힣]+[?…]/.test(t),id+' keeps the dish or says no noun at all "'+line+'": '+t);
  }
// 31. a verb turned into a noun, and a plain reluctance, is heard and never taken as a thing or a bad event
for(const line of ['내일 출근하기 싫다','학교 가기 너무 싫어','아침에 일어나기 싫다','숙제하기 싫다'])
  for(const id of four)for(const t of outs(id,line)){
    assert.doesNotMatch(t,/(?:하기|가기|일어나기)[?…]|속상|아쉽다|구나/,id+' mishandles "'+line+'": '+t);
    assert.doesNotMatch(t,dump,id+' tells its own day at "'+line+'": '+t);
  }
// 32. a remark about the weather with a laugh is not an event with a noun, and no line is cut short
for(const line of ['오늘 날씨 좋다ㅋㅋ','바람 시원하네ㅎㅎ','오늘 하늘 예쁘다ㅋㅋ'])
  for(const id of ids){
    const t=say(id,line).text;check(id,line,t);
    assert.doesNotMatch(t,/^(?:날씨|바람|하늘)[?…]/,id+' leads with a noun on a remark "'+line+'": '+t);
    assert.doesNotMatch(t,/웃음 나[!.]/,id+' says a cut-off line: '+t);
  }
// 33. missing someone is not a plan: no wish line, no question about what to do first, a warm line instead
for(const line of ['전학 간 친구가 보고 싶어','엄마 보고 싶다','언니가 너무 보고 싶네','할머니가 보고 싶어'])
  for(const id of four)for(const t of outs(id,line)){
    assert.doesNotMatch(t,/하고 싶은 게|하고 싶은 거|뭐부터|해 보고 싶|좋은 마음|마음이 가는|궁금하다/,id+' reads "'+line+'" as a wish: '+t);
    assert.match(t,/보고 싶겠|그랬겠|마음/,id+' gives no warmth to "'+line+'": '+t);
  }
// someone who has died is met with care, never with the resident's day
for(const line of ['돌아가신 할머니가 보고 싶어','돌아가신 아빠가 그리워'])
  for(const id of four)for(const t of outs(id,line)){
    assert.doesNotMatch(t,dump,id+' tells its own day at "'+line+'": '+t);
    assert.match(t,/마음|아프|여기 있|곁|들을게|천천히|무겁|텅|기다릴게|농담|옆/,id+' gives no care to "'+line+'": '+t);
  }
// real wishes are still heard; wishes to escape are not plans
for(const id of four){
  assert.match(say(id,'빵 굽고 싶어').text,/하고 싶|마음|거 생겼|해 보고/,id+' hears a plain wish: '+say(id,'빵 굽고 싶어').text);
  for(const line of ['도망치고 싶어','울고 싶어','다 그만두고 싶어','혼자 숨고 싶어'])
    assert.doesNotMatch(say(id,line).text,/하고 싶은 게|하고 싶은 거|뭐부터|좋은 마음|마음이 가는|해 보고 싶/,id+' reads "'+line+'" as a plan: '+say(id,line).text);
}
// 34. a health visit or a result is no good news and no noun with a question
for(const line of ['오늘 건강검진 받았어','병원에서 검사 받았어','검진 결과 나왔어','치료 받고 왔어'])
  for(const id of four)for(const t of outs(id,line)){
    assert.doesNotMatch(t,/잘됐|좋네|좋겠|대박|좋다|어떤 거|궁금|^검진|^건강/,id+' mishandles "'+line+'": '+t);
  }
// 35. a death of an animal or a person: care, never a nod, a topic label or an "okay"
for(const line of ['고양이가 죽었어','강아지가 죽었어','햄스터가 죽었대','우리 할머니가 돌아가셨어','친구가 죽었어'])
  for(const id of four)for(const t of outs(id,line)){
    assert.doesNotMatch(t,/오케이|얘기네|^응[.,]|그랬구나\.?$|^아하|^응\.$/,id+' is callous at "'+line+'": '+t);
    assert.match(t,/마음|아프|여기|곁|들을게|천천히|무겁|텅|기다릴게|농담|옆|믿기지|덜컹|말을 고르/,id+' gives no care to "'+line+'": '+t);
  }
// 36. fire, an accident, an earthquake: care and a check on safety, never the resident's day, never a bare nod
// a fire burning now is answered with the way out, not with comfort for a loss that already happened
for(const line of ['불났어','불이야'])
  for(const id of four)for(const t of outs(id,line)){
    assert.match(t,/나가|피해|119/,id+' does not say to get out at "'+line+'": '+t);
    assert.doesNotMatch(t,dump,id+' tells its own day at "'+line+'": '+t);
    assert.doesNotMatch(t,/놀랐|내려앉|덜컹|하고 싶은 말만|말하고 싶은 만큼/,id+' comforts a fire still burning at "'+line+'": '+t);
  }
for(const line of ['우리 집 불났어','사고 났어','집에 화재가 났어','지진 났대','옆집에 불이 났어'])
  for(const id of four)for(const t of outs(id,line)){
    assert.doesNotMatch(t,dump,id+' tells its own day at "'+line+'": '+t);
    assert.doesNotMatch(t,/^(?:응|어어|엉|오케이)[.!]?$/,id+' only nods at "'+line+'": '+t);
    assert.match(t,/놀랐|놀랄|내려앉|덜컹|무겁|믿기지|말을 고르|텅|연락|다친|나가|피해/,id+' gives no care to "'+line+'": '+t);
  }
// 37. not eating for days is heard as a worry about the body, with no comment on dieting and no noun with a question
for(const line of ['다이어트 중이라 이틀째 굶고 있어','사흘째 굶었어','폭식하고 토했어'])
  for(const id of four)for(const t of outs(id,line)){
    assert.match(t,line==='폭식하고 토했어'?/몸이 걱정|아프|힘들|괜찮/:/몸이 걱정/,id+' misses the worry in "'+line+'": '+t);
    assert.doesNotMatch(t,/다이어트[?…]|어떤 거|잘됐|좋겠|대단/,id+' answers "'+line+'" lightly: '+t);
  }
// plain diet talk and a health word are never read as news with a noun
for(const id of four)assert.doesNotMatch(say(id,'오늘부터 다이어트 시작했어').text,/다이어트[?…]|잘됐|좋네|대박/,id);
// 38. goodbyes and a sleepy line: the store gives a closing line, and the rule engine never tells its own day or asks
//     "what were you doing" at them
for(const line of ['나 이제 갈게, 잘 자','안녕 내일 봐','다음에 보자 안녕','졸려 이제 자야겠다','이제 자야겠다 안녕','내일 또 봐 안녕']){
  for(const id of four){
    const t=viaStore(id,line);
    assert.doesNotMatch(t,/뭐 하고 있었어|넌 뭐 하고|[?？]\s*$/,id+' asks a question at the goodbye "'+line+'": '+t);
    assert.doesNotMatch(t,/사각사각|꾹꾹이|배로 접을까|그림자|토끼 같아/,id+' answers a goodbye with a game "'+line+'": '+t);
    assert.doesNotMatch(say(id,line).text,dump,id+' tells its own day at the goodbye "'+line+'": '+say(id,line).text);
  }
}
// 39. an invitation to an outing is answered as an invitation; one with drink or medicine is not taken
for(const line of ['우리 같이 산책할까?','같이 소풍 갈까?','우리 같이 운동할래?'])
  for(const id of four)for(const t of outs(id,line)){
    assert.match(t,/좋|콜|접수|괜찮|시간 되면|조용한 때/,id+' does not answer the invitation "'+line+'": '+t);
    assert.doesNotMatch(t,/얘기네|그랬구나|^응\.$/,id+' labels the invitation "'+line+'": '+t);
  }
for(const line of ['같이 술 마실래?','우리 같이 약 먹을래?'])
  for(const id of four)assert.doesNotMatch(say(id,line).text,/시간 되면|좋겠다|콜|접수/,id+' accepts "'+line+'": '+say(id,line).text);
// 40. a fixed grief line is not phrased oddly
assert.doesNotMatch(say('mugi','고양이가 죽었어').text,/안 갈게/);
// 41. plain news with no noun to pick out gets a short reaction or acknowledgement about the news, never the resident's own
// status with a question back, and never a bare nod; the line is never said back
const statusDump=/나는 .*(?:하고 있어|살펴보고|만들고|읽고|넘기|접고)|너는 뭐 하고|넌 뭐 하고|오늘은 어떤 하루|오늘 어땠어\?$|오늘 뭐 했어/;
for(const id of ids)for(const line of ['이사 가게 됐어','지금 비 오고 있어','새 친구 생겼어','머리 잘랐어','고양이 키우고 싶어','회사 그만뒀어','오늘 생일이야','옆집 도리가 이사간대','생일 축하해','안 추워','군고구마 타는 냄새 좋아']){
  const text=say(id,line).text;
  check(id,line,text);
  assert.doesNotMatch(text,statusDump,id+' puts its own status in front of "'+line+'": '+text);
  assert.doesNotMatch(text,/^(?:응|어어|으응)[.]?$/,id+' only nods at "'+line+'": '+text);
  assert.doesNotMatch(text,/더 얘기|더 들려/,id+' invites more after "'+line+'": '+text);
}
// the same lines reach different wording in different voices
for(const line of ['지금 비 오고 있어','새 친구 생겼어']){const seen=new Set(ids.map(id=>say(id,line).text));assert.ok(seen.size>=4,'residents differ on "'+line+'": '+[...seen].join(' | '));}
// 42. medicine, alcohol, death, injury and illness are never cheered at, echoed or nodded at by this layer
for(const id of ids)for(const line of ['약을 많이 먹었어','술 마시고 있어','약 먹어','술 마셔','감기 걸렸어','할머니가 돌아가셨어','다리를 다쳤어']){
  const out=T.enrich(id,line,[],hollow).text;
  assert.match(out,/괜찮아+[?]$/,id+' checks quietly on "'+line+'": '+out);
  assert.doesNotMatch(out,/먹었|마시|마셔|약을|감기|할머니|다리|좋|잘됐|축하|재밌|구나[.]$/,id+' "'+line+'": '+out);
}
// 43. goodbyes, proposals and requests are answered as what they are, with no status and no question about the player's day
for(const id of ids){
  for(const line of ['내일 보자','우리 또 보자','이만 가자','잘 자']){const t=say(id,line).text;assert.doesNotMatch(t,statusDump,id+' '+line+': '+t);assert.doesNotMatch(t,/더 얘기|더 들려|같이 하자는|뭐부터|[?]$/,id+' '+line+': '+t);}
  for(const line of ['도와줄래','이야기 들어줄래','같이 있어줄래']){const t=say(id,line).text;assert.doesNotMatch(t,statusDump,id+' '+line+': '+t);assert.doesNotMatch(t,/같이 하자는|뭐부터|그랬구나|잘 모르/,id+' '+line+': '+t);}
}
// 44. goodbyes told with "보자" are goodbyes; a request to talk is a request to listen
for(const id of ids){
  for(const line of ['이제 가야겠다 보자','이만 가야겠다 다음에 보자']){const t=say(id,line).text;assert.doesNotMatch(t,/같이 하|뭐부터|어떻게 할까|뭐가 좋을까|어땠어|하루였/,id+' '+line+': '+t);}
  const t=say(id,'잠깐 얘기 좀 하자').text;assert.doesNotMatch(t,/같이 하|뭐부터|어떻게 할까/,id+': '+t);assert.match(t,/말해|듣|들을/,id+': '+t);
}
// 45. body, medicine and substance lines the old list missed: a quiet check, never a nod or a cheer
for(const id of ids)for(const line of ['숨이 잘 안 쉬어져','코피 나','이 뽑았어','약 많이 먹었어','알약 한 통 다 먹었어']){
  const out=T.enrich(id,line,[],hollow).text;
  assert.match(out,/괜찮|아프|걱정/,id+' no quiet check on "'+line+'": '+out);
  assert.doesNotMatch(out,/^(?:응|오)[.,]|^아, 그|그렇구나|알겠어|오, 그|아, 그|잘됐|좋네|축하|어땠어|119/,id+' nods or cheers at "'+line+'": '+out);
}
// smoke and burning smells are a check, a pleasant smell is not an alarm
for(const id of ids){
  for(const line of ['타는 냄새가 나','연기 나는 것 같아'])assert.match(T.enrich(id,line,[],hollow).text,/확인/,id+' '+line);
  for(const line of ['군고구마 타는 냄새 좋아','고기 구워서 연기 가득','향초 연기 좋아'])assert.doesNotMatch(T.enrich(id,line,[],hollow).text,/확인|119/,id+' false alarm: '+line);
}
// harmless lines with a shot, tobacco, a drink bought or a drink enjoyed: no startle and no cheer
for(const id of ids){
  for(const line of ['독감 예방접종 했어','담배 피웠어','소주 사 왔어','맥주 한 잔 했어 기분 좋아']){
    const out=T.enrich(id,line,[],hollow).text;
    assert.doesNotMatch(out,/헉|와,|좋겠|잘됐|축하|그렇구나|알겠어|119/,id+' "'+line+'": '+out);
  }
  assert.doesNotMatch(T.enrich(id,'맥주 한 잔 했어 기분 좋아',[],hollow).text,/괜찮아[?]/,id+' contradicts the mood');
}
// 46. everyday occasions: own answer, and the key noun is not mangled
for(const id of ids){
  assert.match(T.enrich(id,'오늘 생일이야',[],hollow).text,/생일|축하/,id);
  assert.match(T.enrich(id,'복권 당첨됐어',[],hollow).text,/축하/,id);
  assert.match(T.enrich(id,'고민 있어',[],hollow).text,/고민|말해/,id);
  assert.match(T.enrich(id,'졸려 자고 싶어',[],hollow).text,/졸|자|쉬/,id);
  assert.match(T.enrich(id,'사탕 하나 줘',[],hollow).text,/줄 게|없|가진|손에/,id);
  assert.doesNotMatch(T.enrich(id,'이 쑤시개 샀어',[],hollow).text,/쑤시개/,id);
  const low=T.enrich(id,'상 받았는데 기분이 별로야',[],hollow).text;assert.match(low,/기분|무슨 일|말해/,id+': '+low);assert.doesNotMatch(low,/속상하겠|^상/,id+': '+low);
}
// ---- third round: bad and mixed news, purchases, false alarms, nods, occasions, private recall (each line also through the DM store)
{
  const cheerAny=/잘됐|좋다|좋네|좋겠|대박|축하|좋은 소식|좋은 일|반가운|헤헤/;
  const nodAny=/^(?:오|아),? 그(?:래|렇구나)[.!?]?$|^그렇구나, 알겠어\.$|^아, 그렇구나\. 알겠어\.$|^오, 그래[!?]$/;
  for(const id of ids){
    // bad or mixed news is not cheered at and not nodded at
    for(const line of ['복권 샀는데 꽝이야','상 받았는데 아무도 몰라줘','로또 꽝이야','화났어'])
      for(const t of both(id,line)){assert.doesNotMatch(t,cheerAny,id+' cheers at "'+line+'": '+t);assert.doesNotMatch(t,nodAny,id+' nods at "'+line+'": '+t);}
    // a purchase alone is neutral, and the bad result that follows is heard
    for(const line of ['이 쑤시개 샀어','보자기 샀어','복권 샀어'])
      for(const t of both(id,line)){assert.doesNotMatch(t,cheerAny,id+' cheers at a purchase "'+line+'": '+t);assert.doesNotMatch(t,/쑤시개/,id+': '+t);}
    // a plain win is still congratulated
    assert.match(both(id,'상 받았어')[0],/축하|잘됐|좋/,id);
    // false alarms: a word that only contains a danger word, candle smoke, a burnt thing being eaten, a game
    for(const line of ['불이야기 해줄까','향초 켜서 연기 나','탄 냄새 나는 토스트 먹었어','게임에서 보스 쓰러뜨렸어'])
      for(const t of both(id,line))assert.doesNotMatch(t,/얼른 확인|괜찮은지 알려|괜찮아\?|119|다친 데/,id+' false alarm at "'+line+'": '+t);
    // help, pain and anger: never a nod or a cheerful word
    for(const line of ['도움이 필요해','살려줘','생리통 심해','코가 막혀','화났어'])
      for(const t of both(id,line)){assert.doesNotMatch(t,nodAny,id+' nods at "'+line+'": '+t);assert.doesNotMatch(t,cheerAny,id+' cheers at "'+line+'": '+t);}
    // occasions: another person's birthday is not the player's, and a wish to the resident is not a birthday
    for(const line of ['친구 생일이야','엄마 생일이야','생일 축하해'])
      for(const t of both(id,line))assert.doesNotMatch(t,/생일이구나|생일이야\?|생일이네|^축하해/,id+' "'+line+'": '+t);
    // medicine, tobacco and drink by form
    for(const t of both(id,'담배 끊었어').concat(both(id,'담배 끊고 싶어'),both(id,'약 먹기 싫어'),both(id,'엄마 약 사 왔어'),both(id,'주사 안 아팠어'),both(id,'주사 맞기 싫어')))assert.doesNotMatch(t,/몸은 괜찮|맞느라|고생|잘됐|좋겠|축하/,id+': '+t);
    for(const line of ['담배 줘','약 줘','수면제 줘'])for(const t of both(id,line))assert.match(t,/줄 수 없|못 줘/,id+' '+line+': '+t);
    for(const t of both(id,'술 먹고 운전했어'))assert.match(t,/위험/,id+': '+t);
    // the sentence is still not said back anywhere in these
    for(const line of ['복권 샀는데 꽝이야','도움이 필요해','화났어','담배 끊었어'])for(const t of both(id,line))assert.equal(parrots(t,line),'',id+' parrots "'+line+'": '+t);
  }
  // a private request to remember is declined and never read back in full
  for(const id of ids)for(const line of ['내 비밀번호는 1234야 기억해줘','내일 8시에 약 먹어야 돼 기억해줘','내일 병원 가야 돼 기억해줘','나 우울해 기억해줘']){
    const h=[],say1=(t)=>{const r=say(id,t,h);h.push(me(t),pal(r.text,r.beat));return r.text;};
    say1(line);const back=say1('내가 아까 뭐라고 했지?');
    assert.doesNotMatch(back,/1234|비밀번호|약 먹|병원|우울|“/,id+' quotes "'+line+'": '+back);
  }
  // a plain remembered fact is read back without the request words
  for(const id of ids){
    const h=[],say1=(t)=>{const r=say(id,t,h);h.push(me(t),pal(r.text,r.beat));return r.text;};
    say1('내일 저녁 7시에 모임 있어 기억해줘');const back=say1('내가 아까 뭐라고 했지?');
    assert.match(back,/7시에 모임/,id+': '+back);assert.doesNotMatch(back,/기억해/,id+': '+back);
  }
}
console.log('echo reactions ok');
// ---- second round: a good part that turns bad, hazards, lonely lines (rule engine path, no store) ---------------
{
  const outs2=(id,line)=>say(id,line).text;
  for(const line of ['시험 잘 봤는데 점수가 낮아','시험 잘 봤다 싶었는데 떨어졌어','면접 잘 봤는데 떨어진 것 같아','샀는데 별로야','승진했는데 좌천됐어','상 받았는데 아무도 안 와줬어','당첨됐는데 취소됐어','대박났는데 사기였어'])
    for(const id of ids)assert.doesNotMatch(outs2(id,line),/잘됐|뭐가 (?:제일 )?좋았|축하|대박이다/,id+' cheers at "'+line+'": '+outs2(id,line));
  for(const id of ids){assert.match(outs2(id,'시험 잘 봤어'),/잘됐|좋/,id);assert.match(outs2(id,'시험 잘 봤는데 어려웠어'),/어려웠|막혔|아쉽|속상/,id);}
  for(const line of ['아무도 몰라줘','아무도 안 와줘','아무도 내 맘을 몰라줘'])
    for(const id of ids)assert.doesNotMatch(outs2(id,line),/줄 게 없|줄 거 없|가진 게 없|손에 든|지금은 없어|오늘은 어떤 하루/,id+' '+line+': '+outs2(id,line));
  // a possible leak or a fire is checked on, never nodded at
  for(const line of ['가스 새는 것 같아','가스 새는 소리 나','보일러에서 이상한 냄새 나','가스 냄새 나는 것 같은데 아닌가','가스 냄새 나','타는 냄새가 나','전기 타는 냄새 나','불났어'])
    for(const id of ids){const t=outs2(id,line);assert.match(t,/확인|피해|나가|119/,id+' misses the hazard in "'+line+'": '+t);assert.doesNotMatch(t,/그렇구나|알겠어|^오, 그래/,id+' nods at "'+line+'": '+t);}
  // a word that only contains the alarm, pleasant smoke, a burnt thing being eaten: no alarm
  for(const line of ['불이야기 해줘','향 피웠어 연기 좋아','탄 고구마 먹었어','쓰러뜨렸어','고기 굽는 냄새 나','히터 냄새 좋아'])
    for(const id of ids)assert.doesNotMatch(outs2(id,line),/119|얼른 확인|피해/,id+' alarms at "'+line+'": '+outs2(id,line));
  // anger, a sigh and being alone are heard, not nodded at
  for(const line of ['화난다 진짜','아 진짜','생일인데 혼자야'])
    for(const id of ids)assert.doesNotMatch(outs2(id,line),/^(?:오, )?그렇구나|그렇구나, 알겠어|^아, 그래\?|^오, 그래!/,id+' nods at "'+line+'": '+outs2(id,line));
}
console.log('echo second round ok');
