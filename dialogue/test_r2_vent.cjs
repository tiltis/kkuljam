// Small talk, venting and goodbyes in the rule engine (DM): a laugh that only softens a remark is not a scene to imagine,
// a plain remark is not answered with a reading or hurry-up line, a wondering gets no stock "몰라", a goodbye is found
// when it is worded as "이만 쓸게", asking back about a plan is a recall and not a goodbye, and residents cheer differently.
// Run with Node. All input is synthetic and every line here is a paraphrase of the situation, not a copy of a stored case.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const cast=[['mugi','무기'],['bami','밤이'],['nabi','나비'],['dori','도리'],['tori','토리'],['nunu','누누'],['bibi','비비'],['dot','도트'],['podo','포도'],['sori','소리'],['miyu','미유'],['jadu','자두']].map(([id,name])=>({id,name}));
const ids=cast.map(c=>c.id);

// A fresh village per case so no earlier line leaks into the next answer.
function village(){
  const store={};
  const window={location:new URL('http://localhost:48123'),addEventListener(){},KkuljamCompanions:{list:cast},
    KkulWorldSocial:{outing:()=>null,context:()=>({placeId:'square',placeName:'광장',activity:'잠깐 쉬어요',actions:[],events:[]})},
    KkulKeepsakes:{policy:()=>({}),quiet:()=>false,theme:()=>'',world:()=>({state:{residents:[]}})}};
  const context={window,URL,AbortController,setTimeout,clearTimeout,console,Date,JSON,
    localStorage:{length:0,getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}},
    fetch:async()=>({ok:false,status:500,json:async()=>({})})};
  for(const f of ['village-things.js','village-voices.js','resident-day.js','conversation.js','talk-turn.js','dm-voice.js','village-dialogue.js','neighbor-talk.js','dm-store.js'])
    vm.runInNewContext(app(f),context,{filename:f});
  return window;
}
// Sends the lines in order to one resident and returns the last answer.
async function chat(id,lines){
  const w=village(),dm=w.KkulDMStore;
  dm.init({residents:[id]});
  let out='';
  for(const line of lines){
    assert.ok(dm.send(id,{kind:'text',text:line}),id+': '+line);
    await new Promise(r=>setTimeout(r,15));
    out=dm.thread(id).messages.at(-1).text;
  }
  return out;
}
const everyone=async lines=>{const row={};for(const id of ids)row[id]=await chat(id,lines);return row;};
const distinct=row=>new Set(Object.values(row)).size;
const imagining=/상상|떠올|장면|타이밍/;
const readingOrHurry=/읽고\s*있|읽듯이|거기까지\s*읽|서두르지|천천히\s*듣|그\s*대목/;

(async()=>{
  // 1. A hard stretch said plainly is felt with the player: no echo of the sentence, no reading line, and residents differ.
  for(const line of ['회의가 네 개 연달아 있어서 저녁도 못 챙겼어','수업이 하루 종일이라 밥도 못 먹었어']){
    const row=await everyone([line]);
    for(const [id,text] of Object.entries(row)){
      assert.doesNotMatch(text,/못\s*(?:챙|먹)[가-힣]*구나/,id+' echoes '+line+' -> '+text);
      assert.doesNotMatch(text,readingOrHurry,id+': '+text);
    }
    assert.ok(distinct(row)>=7,'residents sound alike: '+JSON.stringify(row));
  }

  // 2. A laugh that only softens a remark is not "a scene I just imagined".
  for(const line of ['오늘은 뭔가 별로야ㅋㅋ','조금 애매하네ㅋㅋ','새로 산 하얀 신발에 벌써 흙이 묻었어ㅋㅋ','깨끗하게 닦아 놨는데 금방 또 얼룩 생겼네ㅋㅋ','그래서 결국 다 먹어 버렸다ㅋㅋ','결국 그냥 집에 갔어ㅋㅋ']){
    const row=await everyone([line]);
    for(const [id,text] of Object.entries(row))assert.doesNotMatch(text,imagining,id+' | '+line+' -> '+text);
    assert.ok(distinct(row)>=5,'same line for most residents: '+line+' '+JSON.stringify(row));
  }
  // a flat mood is received with no advice
  for(const text of Object.values(await everyone(['오늘은 뭔가 별로야ㅋㅋ'])))assert.doesNotMatch(text,/해\s*봐|하는\s*게\s*좋|해\s*보자|추천/,text);
  // saying it feels lighter after talking is received as relief
  for(const line of ['ㅋㅋ 털어놓으니까 좀 낫다','얘기하고 나니까 한결 낫네ㅎㅎ']){
    for(const [id,text] of Object.entries(await everyone([line])))assert.match(text,/다행|풀렸|한숨|숨|잘됐|어깨|귀|꼬리|한시름|넘어갔/,id+' | '+line+' -> '+text);
  }

  // 3. A plain remark and a wondering are not answered with a listening line.
  for(const line of ['저기 바깥이 엄청 어둡다','오늘 달이 진짜 크네']){
    for(const [id,text] of Object.entries(await everyone([line])))assert.doesNotMatch(text,readingOrHurry,id+' | '+line+' -> '+text);
  }
  for(const line of ['빨래가 내일은 다 마를까','비 맞은 운동화 내일이면 마를까']){
    const row=await everyone([line]);
    for(const [id,text] of Object.entries(row)){
      assert.doesNotMatch(text,readingOrHurry,id+' | '+text);
      assert.doesNotMatch(text,/^(?:어어, 그랬구나|응, 그랬구나|으응, 그랬구나아|그랬구나)\.?$/,id+' | '+text);
      assert.doesNotMatch(text,/모르겠/,id+' | '+text);
    }
    assert.ok(distinct(row)>=7,JSON.stringify(row));
  }

  // 4. A goodbye worded as "이만 쓸게" is found, in the dm voice and in the shared check.
  for(const line of ['아 맞다 얘기 안 했네ㅋㅋ 이만 접을게','ㅎㅎ 암튼 난 이만 줄일게','어쨌든 오늘은 이만 끝낼게']){
    for(const id of ['mugi','sori','nabi']){
      const w=village();
      assert.equal(w.KkulDialogue.polite(id,line,[])?.closing,true,id+' | '+line);
      assert.equal(w.KkulConversation.farewell(line),'later',line);
      const text=await chat(id,[line]);
      assert.doesNotMatch(text,imagining,id+' | '+line+' -> '+text);
    }
  }
  // a real goodbye still works, and a plan for another day is not one
  const w0=village();
  assert.equal(w0.KkulDialogue.polite('tori','나 이제 갈게 잘 자',[])?.closing,true);
  assert.equal(w0.KkulDialogue.polite('tori','나 내일 아침 일찍 나간다',[]),null);
  assert.equal(w0.KkulDialogue.polite('tori','나 모레 저녁에 나갈게',[]),null);

  // 5. Asking back about a plan is a recall: it wins over the leaving words in it, and it never says goodbye.
  for(const line of ['그러면 나 모레 몇 시에 나간다고 했지?','내가 내일 몇 시에 나간다 그랬더라']){
    const w=village();
    assert.equal(w.KkulDialogue.polite('podo',line,[]),null,line);
    assert.equal(w.KkulDialogue.afterGoodbye('podo',line,[]),null,line);
    const row=await everyone([line]);
    for(const [id,text] of Object.entries(row)){
      assert.doesNotMatch(text,/잘\s*가|다음에\s*봐|편히\s*쉬어|잘\s*들어가|잘\s*자|조심히|책갈피/,id+' | '+text);
      assert.match(text,/몇\s*시|시간|일정|들었|안\s*나왔|말\s*안/,id+' | '+text);
      assert.doesNotMatch(text,/나간다/,id+' parrots the sentence: '+text);
    }
    assert.ok(distinct(row)>=7,JSON.stringify(row));
  }
  // with the plan on record, the recall answers from it
  assert.match(await chat('mugi',['나 내일 아침 8시 반에 나가야 해','그러면 나 내일 몇 시에 나간다고 했지?']),/8시 반/);
  assert.match(await chat('sori',['나 모레 오후 3시에 나가','나 모레 몇 시에 나간다고 했더라']),/3시/);

  // 6. News that something is over: residents cheer in their own way.
  for(const line of ['면접 끝났어!','발표 끝났다!']){
    const row=await everyone([line]);
    assert.ok(distinct(row)>=8,'cheers are the same: '+JSON.stringify(row));
  }
  // 7. NEGATIVE: real goodbyes that carry recall-looking words are still goodbyes.
  for(const line of ['나 갈게 언제 또 놀자','잘 있어 언제 한번 또 보자','그럼 나 갈게 오늘 너도 피곤했지 푹 쉬어','이제 갈게 담에 몇 시쯤 또 올지 몰라도 또 보자']){
    const w=village();
    assert.equal(w.KkulDialogue.polite('mugi',line,[])?.closing,true,'goodbye lost: '+line);
    const text=await chat('mugi',[line]);
    assert.doesNotMatch(text,/안\s*갈게|말하고\s*싶은\s*만큼|왼쪽\s*잎|잘\s*모르겠/,line+' -> '+text);
  }
  // 8. NEGATIVE: ending a topic is not leaving the chat.
  for(const line of ['이 얘기는 이만 접을게','그 얘기는 이만 끝낼게','이 주제는 이만 줄일게','그 질문은 이만 마칠게']){
    const w=village();
    assert.notEqual(w.KkulDialogue.polite('sori',line,[])?.closing,true,'topic end read as goodbye: '+line);
    assert.equal(w.KkulConversation.farewell(line),'',line);
  }
  // 9. NEGATIVE: a skipped meal other than lunch, or by a sick player, is not answered as a busy lunch.
  for(const line of ['저녁 못 먹고 야근했어','아침도 못 먹고 수업 갔어','밥 못 먹고 회의만 세 개 했어']){
    for(const [id,text] of Object.entries(await everyone([line])))assert.doesNotMatch(text,/점심/,id+' | '+line+' -> '+text);
  }
  for(const line of ['주말 내내 비 오고 밥 못 먹었어 감기라서','몸살이 나서 연속으로 밥을 못 먹었어']){
    for(const [id,text] of Object.entries(await everyone([line])))assert.doesNotMatch(text,/바빴|바쁘|바빠|걸렀|정신없/,id+' | '+line+' -> '+text);
  }
  // 10. NEGATIVE: a proposal or a question to the resident is not a wondering about an outcome.
  for(const line of ['같이 앉을까','창문 닫을까','이거 입을까','우리 좀 쉴까','이 옷 세탁할까']){
    for(const [id,text] of Object.entries(await everyone([line])))assert.doesNotMatch(text,/되길|궁금|기다려|바랄게|빌게|두고\s*보|믿어\s*볼게|되면\s*좋|그랬으면/,id+' | '+line+' -> '+text);
  }
  // 11. NEGATIVE: a sad story tail softened with a laugh gets no joking verdict.
  for(const line of ['그래서 결국 헤어졌어ㅋㅋ','그래서 결국 이사 가기로 했어ㅎㅎ','결국 회사 그만뒀어ㅋㅋ','그래서 결국 떨어졌어ㅋㅋ']){
    for(const [id,text] of Object.entries(await everyone([line])))assert.doesNotMatch(text,/그렇게\s*(?:됐|끝났)|그럴\s*만|ㅋㅋ|하하|풉/,id+' | '+line+' -> '+text);
  }
  // 12. NEGATIVE: a mishap that is not about a thing gets no pang for a stain.
  for(const line of ['결국 우리 사이 깨졌어ㅋㅋ','살이 또 늘어났어ㅋㅋ','벌써 친구랑 연락이 끊겼어ㅋㅋ']){
    for(const [id,text] of Object.entries(await everyone([line])))assert.doesNotMatch(text,/아깝|아쉽겠/,id+' | '+line+' -> '+text);
  }
  // 13. NEGATIVE: a skipped meal told with a body warning is never a busy day: no "바빴/걸렀/정신없" and no echo of the symptom.
  const busyOrEcho=/바빴|바쁘|바빠|걸렀|정신없|배에서|쓰러질\s*것\s*같구나|어지러워서|배고팠|고생했/;
  for(const line of ['밥도 못 먹고 회의 세 개 했어 쓰러질 것 같아','점심 못 먹고 회의 세 개 했는데 어지러워','몸이 안 좋아서 점심도 못 먹고 회의했어','저녁을 못 먹고 야근했더니 속이 안 좋아','아침도 못 먹고 수업 연속으로 들었더니 핑 돌아','컨디션이 별로라 점심을 못 먹고 회의했어']){
    const row=await everyone([line]);
    for(const [id,text] of Object.entries(row)){
      assert.doesNotMatch(text,busyOrEcho,id+' | '+line+' -> '+text);
      assert.doesNotMatch(text,/구나\.?$/,id+' echoes the line: '+text);
    }
  }
  // the dizzy line is answered with company and a push to rest, in ten voices, and the same words about a room are not a symptom
  const dizzy=await everyone(['어지러워서 쓰러질 것 같아']);
  assert.ok(distinct(dizzy)>=8,JSON.stringify(dizzy));
  for(const [id,text] of Object.entries(dizzy))assert.match(text,/앉|쉬/,id+': '+text);
  for(const text of Object.values(await everyone(['방이 너무 어지러워서 치우는 중이야'])))assert.doesNotMatch(text,/앉아서\s*쉬|신호/,text);
  // 14. NEGATIVE: a tail laughed off is a grin only for a small everyday ending; losses, bodies, wounds, medicine and the like get none.
  const grin=/그렇게\s*(?:됐|끝났)|결국\s*그렇게|ㅋㅋ|하하|풉|후후|푸흐|흐흐/;
  for(const line of ['그래서 결국 약 한 통 다 먹었어ㅋㅋ','그래서 결국 유산됐어ㅋㅋ','결국 파혼했어ㅋㅋ','그래서 결국 집에서 쫓겨났어ㅋㅋ','결국 아기가 안 생겼어ㅋㅋ','그래서 결국 칼에 베였어ㅋㅋ',
    '그래서 결국 알약을 다 삼켰어ㅋㅋ','결국 소주 두 병 다 마셨어ㅋㅋ','그래서 결국 입원했어ㅋㅋ','그래서 결국 다 포기했어ㅋㅋ','결국 이혼하게 됐어ㅎㅎ','그래서 결국 다 잃었어ㅋㅋ']){
    const row=await everyone([line]);
    for(const [id,text] of Object.entries(row))assert.doesNotMatch(text,grin,id+' | '+line+' -> '+text);
    if(/다 포기했|약 한 통|파혼|쫓겨/.test(line))assert.ok(distinct(row)>=7,line+' '+JSON.stringify(row));
  }
  // the grin stays for food and chores
  for(const line of ['그래서 그냥 다 먹었어ㅋㅋ','결국 라면 끓여 먹었어ㅋㅋ','그래서 결국 빨래 다 돌렸어ㅋㅋ'])
    for(const [id,text] of Object.entries(await everyone([line])))assert.doesNotMatch(text,imagining,id+' | '+line+' -> '+text);
  // the typo-proof check: "우리 사이" really is a bond word
  for(const text of Object.values(await everyone(['그래서 결국 우리 사이 끝났어ㅋㅋ'])))assert.doesNotMatch(text,grin,text);
  // 15. Recall phrased in other ways is still a recall, never a goodbye, and says nothing like "잘 가".
  for(const line of ['나 몇 시에 나간다 그랬지','내가 언제 나간다고 얘기했었어','아까 내가 나간다고 했던 게 몇 시였지','내가 나간다고 한 게 몇 시였더라','나 내일 언제 나간다고 말했지','나 어디로 나간다고 했었지']){
    const w=village();
    assert.equal(w.KkulDialogue.polite('podo',line,[]),null,line);
    assert.equal(w.KkulConversation.farewell(line),'',line);
    for(const [id,text] of Object.entries(await everyone([line])))assert.doesNotMatch(text,/잘\s*가|다음에\s*봐|편히\s*쉬어|잘\s*들어가|잘\s*자|조심히|책갈피|나간다/,id+' | '+line+' -> '+text);
  }
  // an explicit leaving word still keeps the goodbye
  for(const line of ['나 이만 갈게 근데 내일 몇 시에 나간다고 했지','먼저 갈게 아까 몇 시라고 했더라']){
    const w=village();
    assert.equal(w.KkulDialogue.polite('podo',line,[])?.closing,true,line);
  }
  // 16. Closing a topic gets a short acknowledgement, not an idle "what I am doing" opener, and no goodbye.
  for(const line of ['그 얘기는 이만 끝낼게','이 주제는 이만 접을게요']){
    for(const [id,text] of Object.entries(await everyone([line]))){
      assert.doesNotMatch(text,/잘\s*가|잘\s*들어가|나는\s*잠깐\s*쉬고|뭐\s*하고\s*있었/,id+' | '+line+' -> '+text);
      assert.ok(text.length>0&&text.length<=40,text);
    }
  }
  // 17. A short plain remark softened by a laugh meets a light reaction; a body or a loss in it does not get one.
  for(const text of Object.values(await everyone(['오늘 비 오네ㅋㅋ'])))assert.doesNotMatch(text,/나는\s*잠깐\s*쉬고|뭐\s*하고\s*있었/,text);
  for(const line of ['오늘 머리가 너무 아파ㅋㅋ','오늘 약 먹었어ㅋㅋ']){
    for(const text of Object.values(await everyone([line])))assert.doesNotMatch(text,/그렇군|그래\?\??$/,line+' -> '+text);
  }
  // 18. A wondering gets no hope that does not fit the thing wondered about.
  for(const text of Object.values(await everyone(['양말 내일이면 마를까'])))assert.doesNotMatch(text,/잘\s*되길|되길\s*바|되면\s*좋|빌게/,text);
  console.log('PASS vent: hard day felt not echoed, laugh as softener, plain remark and wondering, new goodbye wording, recall before closing, residents cheer differently.');
})().catch(error=>{console.error(error);process.exitCode=1;});
