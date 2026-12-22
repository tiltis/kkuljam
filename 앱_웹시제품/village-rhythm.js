/* Public village life. Only nonprivate greeting cooldowns and proximity latches are persisted. */
(() => {
  'use strict';
  const personalities={
    mugi:['bound','happy','watering','이리 와 봐. 잎 끝에 물 한 방울 매달렸다.','내가 한 발 물러설게. 키 작아도 보이지?'],
    bami:['wave','shy','reading','어, 왔네. 나 여기.','네 쪽 책갈피도 접어 뒀어.'],
    nabi:['beside','amused','cooking','발소리 듣고 알았지.','오늘 쿠키는 덜 비뚤어졌어. 조금 아쉽다.'],
    dori:['bound','excited','fishing','어이, 여기! 돌에 물수제비 자국 보여?','너 오면 보여 주려고 그 돌 그대로 뒀어.'],
    tori:['bound','surprised','dancing','내 모자 봤어? 도토리가 먼저 쓰고 있더라.','내가 먼저 알아봤지? 모자까지 걸고.'],
    nunu:['beside','relaxed','stretching','여기 햇볕 한 칸 남아.','말 안 해도 돼. 나 기지개만 켤게.'],
    bibi:['beside','thoughtful','tea','왔네. 바람 덜 부는 쪽이 여기야.','네 쪽 자갈은 아까 골라 놨어. 안 흔들려.'],
    dot:['wave','embarrassed','photo','앗. 내 갓에서 물 한 방울 떨어졌어.','병에 비친 네 얼굴 봐. 거꾸로야.'],
    podo:['wave','calm','reading','한 줄만 더 읽고. …응, 다 읽었어.','이쪽이야. 너 읽던 데에 깃털 꽂아 뒀어.'],
    sori:['beside','tired','tea','왔어? 나도 이제 막 도착.','이쪽은 서두를 일이 하나도 없어.'],
    miyu:['beside','calm','tea','왔네. 거기 서면 해를 등져서 얼굴이 안 보여. 이쪽으로 와.','왔네. 리본 바꾼 거 알아봤어? 몰랐으면 지금 봐도 돼.'],
    jadu:['wave','happy','watering','어, 안녕. 마침 꽃 하나 남았는데, 받을래?','왔구나. 오늘 네 옷 색이랑 어울리는 꽃 봐 뒀어.']
  };
  const moods={happy:'기쁨',excited:'신남',amused:'웃음',sad:'슬픔',blue:'마음이 가라앉음',angry:'화남',sulky:'삐짐',shy:'부끄러움',surprised:'놀람',embarrassed:'머쓱함',thoughtful:'생각 중',bored:'심심함',tired:'피곤함',sleepy:'졸림',calm:'차분함',relaxed:'편안함'};
  const gestures={happy:'wave',excited:'dancing',amused:'laugh',sad:'tears',blue:'huddle',angry:'stamp',sulky:'turn',shy:'hide',surprised:'startle',embarrassed:'hide',thoughtful:'ponder',bored:'stretching',tired:'yawn',sleepy:'nod',calm:'breathe',relaxed:'breathe'};
  const seasons={봄:['벚꽃 돗자리','garden','꽃잎차','petal'],여름:['반딧불 물가','shore','수박 한 조각','melon'],가을:['도토리 책방','forest','도토리 한 알','acorn'],겨울:['눈사람 찻집','cafe','따뜻한 코코아','cocoa']};
  const birthday={mugi:'03-15',bami:'02-06',nabi:'08-08',dori:'06-11',tori:'10-05',nunu:'01-18',bibi:'07-21',dot:'09-16',podo:'11-04',sori:'05-22',miyu:'04-27',jadu:'05-05'};
  const littleTroubles={
    bami:['sad','편지지 가장자리가 젖어 볕에 펴 놨어요.','여기 한 줄이 번졌네. 옆자리는 말랐어.'],
    podo:['sulky','바람에 책장이 넘어가자 부리를 삐죽해요.','딱 거기였는데. 바람은 꼭 뒷장을 먼저 읽어.'],
    tori:['angry','도토리 모자가 또 굴러가 발을 굴러요.','딱 세 번째야. …잡았다!'],
    dori:['blue','풀잎 배를 물가에 놓고 물결을 바라봐요.','오늘 띄운 배는 금방 풀어졌어. 잠깐 여기 있을래.'],
    nunu:['bored','등받이에 턱을 괴고 발을 달랑거려요.','나 구름 틈 세다가 몇 개인지 잊었어.'],
    miyu:['sulky','바람에 풀린 리본을 다시 매며 귀를 털어요.','세 번째야. 이번엔 바람 쪽으로 매듭을 지었어. 두고 봐.'],
    jadu:['blue','바람에 날아간 꽃잎을 하나씩 주워 와요.','꽃관이 반쯤 날아갔어. 괜찮아, 다시 엮으면 되지 뭐.']
  };
  const names={};let preview=null;
  function light(hour){return Math.max(0,Math.min(1,(Math.sin((hour-6)*Math.PI/12)+.16)/1.1));}
  function dateFor(at,historical){return preview&&!historical?new Date(preview.time):at;}
  function weatherFor(value,historical){return !historical&&preview?.weather||value;}
  function enrich(world,date,age){
    const hour=date.getHours()+date.getMinutes()/60,md=world.dayKey.slice(5),ambient=light(hour),season=seasons[world.season];
    const festivals=[{id:'season',title:season[0],place:season[1],gift:season[3]}];
    if(md>='12-20'&&md<='12-31')festivals.push({id:'tree',title:'겨울 편지 나무',place:'square',gift:'ribbon'});
    if(md>='01-01'&&md<='01-14')festivals.push({id:'newyear',title:'새해의 첫 찻잔',place:'cafe',gift:'cocoa'});
    if(world.season==='겨울'){
      let first=Math.floor(Date.UTC(date.getMonth()===11?date.getFullYear():date.getFullYear()-1,11,1)/86400000);
      for(let n=0;n<90&&(Math.imul(first,2654435761)>>>12)%7!==3;n++)first++;
      if(world.day>=first&&world.day<first+14)festivals.push({id:'snow',title:'첫눈이 왔던 우체통',place:'square',gift:'snowflower'});
    }
    if(age>=359){const arrived=new Date((world.day-age)*86400000),anniv=Date.UTC(date.getFullYear(),arrived.getUTCMonth(),arrived.getUTCDate())/86400000;
      if(world.day>=anniv&&world.day<anniv+7)festivals.push({id:'anniversary',title:'이사 온 날의 소풍',place:'garden',gift:'petal'});
    }
    for(const p of world.residents){
      names[p.id]=p.name;
      const v=personalities[p.id];if(!v)continue;
      const isBirthday=birthday[p.id]===md;
      if(isBirthday)festivals.push({id:'birthday-'+p.id,title:p.name+'의 생일 찻상',place:'house:'+p.id,gift:'ribbon'});
      const outside=!p.place.startsWith('house:')&&p.place!=='home'&&p.place!=='cafe-room';
      let emotion=v[1],gesture=v[2];
      if(world.quiet){emotion='sleepy';gesture=hour<5?'sleep':'yawn';}
      else if(p.resting){emotion='relaxed';gesture='nod';}
      else if(p.work==='cookie'){emotion='amused';gesture='cooking';}
      else if(p.work==='cafe-tea'){emotion='relaxed';gesture='tea';}
      else if(outside&&world.weather==='비'){emotion='thoughtful';gesture='umbrella';}
      else if(outside&&world.weather==='눈'){emotion='shy';gesture='cold';}
      else if(outside&&world.weather==='바람'){emotion='surprised';gesture='wind';}
      else if(isBirthday){emotion='happy';gesture='dancing';}
      else if(p.partner){emotion='amused';gesture=hour>=12&&hour<14?'eat':p.id<p.partner?'sing':'laugh';}
      else if(hour<8){emotion='tired';gesture='stretching';}
      else if(hour>=18&&hour<20){emotion='relaxed';gesture='eat';}
      else if(gesture==='cooking'&&p.place!=='house:nabi')gesture='tea';
      if(!world.quiet&&!p.work&&!p.resting&&!p.partner&&outside&&littleTroubles[p.id]&&
          (world.day+Object.keys(personalities).indexOf(p.id))%5===0 &&
          (['비','바람'].includes(world.weather)||p.id==='nunu')){
        const trouble=littleTroubles[p.id];
        if(p.id!=='dori'||['lake','shore'].includes(p.place)){
          emotion=trouble[0];gesture=gestures[emotion];p.activity=trouble[1];p.line=trouble[2];
        }
      }
      p.life={emotion,gesture,greeting:v[0],offer:['bami','podo','sori','miyu'].includes(p.id)?'sit':['nabi','mugi','dot','jadu'].includes(p.id)?'gift':'walk',hello:v[3],familiar:v[4]};
    }
    world.life={hour,ambient,lightBand:Math.floor(hour*6),festivals,season,open:!world.quiet&&hour>=8&&hour<20};
    // two best friends who fell out today keep apart and look it (village-tiffs.js)
    window.KkulTiffs?.color(world);
    return world;
  }
  // Everything below is tunable at run time. KkulRhythm.configure(patch) merges a patch and keeps it.
  // Spacing: residentMs is per greeting style (and per resident through residents[id].spacingMs),
  // villageMs is the gap between any two greetings in the whole village.
  const settingsKey='kkuljam.village.rhythm.settings.v1';
  const settings={
    awareness:{enter:100,exit:130,awayMs:6500,settleMs:[2200,3000],afterBusyMs:2600,minApproach:42,lookMs:[800,1500]},
    spacing:{villageMs:55000,keepMs:50000,keepVillageMs:14000,residentMs:{bound:8*60000,beside:13*60000,wave:16*60000}},
    chances:{bound:[.24,.35,.51],beside:[.39,.51,.76],wave:[.40,.58,.92]},
    approach:{stopBeside:28,waitMs:{wave:4800,talk:8200},walkAwayPx:40,followSteps:2,followChance:.7},
    residents:{}
  };
  function mergeInto(target,patch){
    for(const [k,v] of Object.entries(patch||{})){
      if(v&&typeof v==='object'&&!Array.isArray(v)){if(!target[k]||typeof target[k]!=='object')target[k]={};mergeInto(target[k],v);}
      else if(Array.isArray(v)?v.every(Number.isFinite):Number.isFinite(v))target[k]=Array.isArray(v)?v.slice():v;
    }
  }
  try{mergeInto(settings,JSON.parse(localStorage.getItem(settingsKey)));}catch(_){}
  function configure(patch){
    mergeInto(settings,patch);
    try{
      const kept=JSON.parse(localStorage.getItem(settingsKey)||'{}');mergeInto(kept,patch);
      localStorage.setItem(settingsKey,JSON.stringify(kept));
    }catch(_){}
    return settings;
  }
  const spacingFor=(id,style)=>settings.residents[id]?.spacingMs??settings.spacing.residentMs[style];
  const chancesFor=(id,style)=>settings.residents[id]?.chances??settings.chances[style];
  const between=pair=>pair[0]+Math.random()*(pair[1]-pair[0]);

  // Only encounter boundaries and cooldown timestamps survive leaving the village.
  const ledgerKey='kkuljam.village.encounters.v1';
  const intentKey='kkuljam.village.intent.v1';
  let encounter=null,notice=null,serial=0,lastScene='',visitStarted=0,settleAt=0,intent=loadIntent();
  let ledger=loadLedger();
  let previewSince=0,previewSerial=0,busyAt=0;
  const metAt=new Map();
  function loadLedger(){
    try {
      const data=JSON.parse(localStorage.getItem(ledgerKey));
      if(data&&Number.isFinite(data.next)&&data.peers&&typeof data.peers==='object')return data;
    }catch(_){}
    return {next:0,peers:{}};
  }
  function saveLedger(){try{localStorage.setItem(ledgerKey,JSON.stringify(ledger));}catch(_){}}
  // A greeting cooldown only, cleared along with the rest of the ledger.
  function morningHello(day,preview=false){
    if(!day||day===ledger.lastMorningHello)return false;
    if(preview)return true;
    ledger.lastMorningHello=day;saveLedger();return true;
  }
  function loadIntent(){
    try{
      const data=JSON.parse(localStorage.getItem(intentKey));
      if(data&&['quiet','company'].includes(data.mode)&&Number.isFinite(data.until)&&data.until>Date.now())return data;
    }catch(_){}
    return null;
  }
  function saveIntent(){try{if(intent)localStorage.setItem(intentKey,JSON.stringify(intent));else localStorage.removeItem(intentKey);}catch(_){}}
  // The clock the village lives by. A previewed time keeps running from the moment it was set.
  function clockMs(){return preview?preview.time+(Date.now()-previewSince):Date.now();}
  function dismiss(){
    if(encounter)window.KkulSocial?.finishGreeting(encounter.id);
    encounter=null;notice=null;
  }
  function enter(world,place){
    dismiss();
    metAt.clear();busyAt=0;lastScene=place;visitStarted=Date.now();settleAt=visitStarted+between(settings.awareness.settleMs);
    if(ledger.leftVillage){
      if(visitStarted-ledger.leftVillage>=settings.awareness.awayMs){
        for(const record of Object.values(ledger.peers)){record.near=false;record.left=0;}
      }
      delete ledger.leftVillage;saveLedger();
    }
  }
  function leave(){
    dismiss();
    metAt.clear();
    if(!lastScene)return;
    lastScene='';ledger.leftVillage=Date.now();saveLedger();
  }
  window.addEventListener('pagehide',leave);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();});

  // What the player said about wanting quiet or company. Polite endings count; questions,
  // refusals and past tense do not. A quiet wish lasts until the night is over.
  const quietWish=/(?:쉬고\s*싶(?:어|어요|네|네요|습니다|다)?|쉬려고(?:요)?|쉴게(?:요)?|쉴래(?:요)?|쉬겠(?:어요|습니다)|쉬어야겠(?:어|어요|다)|조용히\s*(?:있고\s*싶(?:어|어요)?|있을게(?:요)?|있을래(?:요)?|지낼게(?:요)?|쉴게(?:요)?)|혼자\s*(?:있고\s*싶(?:어|어요)?|있을게(?:요)?|있을래(?:요)?|쉴게(?:요)?)|자러\s*(?:갈게|가요|갈래|갑니다|가볼게)(?:요)?|(?<=^|[,.!?]\s*|이제\s|먼저\s|그럼\s|그만\s|전\s|저는\s|나는\s|나\s)잘(?:게|래)(?:요)?|(?:오늘은?|이제)\s*(?:그만|이만)(?:\s*(?:할게|쉴게|잘게)(?:요)?)?|이만\s*(?:쉴게|잘게|갈게|할게)(?:요)?|그만\s*(?:쉴게|쉬고\s*싶어|할게)(?:요)?|푹\s*쉴게(?:요)?)$/u;
  const quietNo=/(?:안\s*쉴|안\s*잘|쉴\s*생각\s*없|쉬지\s*말|쉬기\s*싫|쉬고\s*싶지)/u;
  const companyWish=/(?:같이|함께)\s*(?:놀고\s*싶(?:어|어요)?|놀자(?:요)?|놀래(?:요)?|걷고\s*싶(?:어|어요)?|걷자(?:요)?)$/u;
  function restWish(text){
    if(typeof text!=='string')return '';
    const words=text.trim().replace(/[.!~…ㅋㅎㅠㅜ ]+$/gu,'');
    if(!words||words.length>60||/^["'“‘「]/u.test(words)||/[?？]/u.test(text)||/(?:까|니|냐|나요|까요|죠|지)$/u.test(words))return '';
    // Someone else's wish ("친구가 쉬고 싶어 해", "엄마가 쉬고 싶대") is not ours.
    const subject=/^(\S+?)(?:이|가)\s/u.exec(words);
    if(subject&&!/^(?:나|내|저|제|우리)$/u.test(subject[1])&&!/^(?:같이|많이|깊이)$/u.test(words.split(/\s/)[0]))return '';
    if(quietWish.test(words)&&!quietNo.test(words))return 'quiet';
    if(companyWish.test(words))return 'company';
    return '';
  }
  // A rest said in the village's night (the shared clock, 22:00 to 06:00) lasts until morning. A rest said by day
  // is a short break of an hour and a half, so a rest at midday never silences the village until the next day.
  function nightEnd(){
    const d=new Date(clockMs()),end=new Date(d);
    const night=window.KkulWorld?.quietAt?window.KkulWorld.quietAt(d):d.getHours()>=22||d.getHours()<6;
    if(!night)return Date.now()+90*60000;
    end.setHours(6,0,0,0);
    if(end<=d)end.setDate(end.getDate()+1);
    return Date.now()+(end-d);
  }
  function setIntent(text){
    if(typeof text==='string')window.KkulFriendship?.observe(text);
    const mode=restWish(text);
    if(!mode)return;
    intent={mode,until:mode==='quiet'?nightEnd():Date.now()+20*60000,since:Date.now()};
    saveIntent();
    if(mode==='quiet')dismiss();
  }
  const activeIntent=()=>{
    if(intent&&intent.until<=Date.now()){intent=null;saveIntent();}
    return intent;
  };

  function knownMoment(id){
    const book=window.KkulKeepsakes;
    if(!book?.policy().keepsakes)return null;
    return book.items(id).find(item=>item.at<visitStarted&&item.from==='together'&&
      (item.kind==='photo'||item.kind==='moment'&&['walk','tea','read'].includes(item.action))&&book.sharedMoment(item.id,id));
  }
  const placeName=id=>window.KkulWorld?.places?.[id]||'마을';
  function memoryLine(item,place){
    const there=item.place===place?'여기서':placeName(item.place)+'에서';
    if(item.kind==='photo')return there+' 같이 찍은 사진 생각났어. 그날도 이렇게 서 있었잖아.';
    if(item.action==='tea')return there+' 같이 차 마셨잖아. 네 얼굴 보니까 생각났어.';
    if(item.action==='read')return there+' 나란히 앉아 책 읽던 거 기억나.';
    return there+' 같이 걸었잖아. 오늘도 발소리 듣고 알아봤어.';
  }
  // Real things a resident can bring up. Without one of these nobody walks over "to tell" something.
  const foundLines={
    acorn:'아까 도토리 줍는 거 봤어. 꼭지 쪽 좀 보여 줄래?',pebble:'조약돌 주웠지? 밑면 한번 보여 줘.',
    mint:'박하 잎 챙긴 거 봤어. 향이 어땠어?',cone:'솔방울 주웠네. 어디서 났어?',cookie:'쿠키 하나 챙긴 거 봤어. 아직 안 식었지?',
    flowers:'꽃 한 송이 챙겼네. 색이 참 곱다.',paper:'종이 한 장 챙겼네. 접어 볼 데가 있어?',tea:'차 한 잔 챙겼네. 식기 전에 마셔.',
    biscuit:'과자 챙겼지? 부스러기 한 조각만 나눠 줘.'
  };
  function foundContent(id,collected){
    if(!collected?.size)return null;
    const keys=window.KkulSocial?.persona?.(id)?.objects||[];
    for(const source of collected){
      const key=keys.find(k=>String(source).includes(k)&&foundLines[k]);
      if(key)return {kind:'found',key,line:foundLines[key]};
    }
    return null;
  }
  function recentContent(id,place){
    const book=window.KkulKeepsakes;
    if(!book?.policy().keepsakes)return null;
    const record=ledger.peers[id]||{};
    const item=book.items(id).find(i=>i.at<visitStarted&&Date.now()-i.at<4*3600000&&i.id!==record.usedItem&&['photo','moment','gift'].includes(i.kind)&&i.from!=='friend');
    if(!item)return null;
    const there=item.place===place?'여기서':placeName(item.place)+'에서';
    const line=item.kind==='gift'?'아까 준 '+(item.title||'그거')+', 잘 두었어. 고맙다는 말을 못 했네.':
      item.kind==='photo'?there+' 찍은 사진, 다시 보고 싶었어.':there+' 같이 한 일, 아직 생각나서 따라왔어.';
    return {kind:'recent',item,line};
  }
  function nameCall(){
    const name=window.KkulAvatar?.get()?.name?.trim();
    if(!name)return '어, 여기!';
    const end=name.charCodeAt(name.length-1);
    if(end<0xac00||end>0xd7a3)return '어, '+name+'!';
    return '어, '+name+((end-0xac00)%28?'이다!':'다!');
  }
  const playerName=()=>window.KkulAvatar?.get()?.name?.trim()||'';

  // Greeting lines by what the resident is doing, the weather, the hour, and whether we have met.
  const pools={
    mugi:{work:['잎 뒷면에 물방울이 앉았어. 이쪽에서 봐 봐.','화분 하나가 오늘은 한쪽으로만 자랐어. 내 실수인가.'],rest:['앉으니까 화분이 다 보이네. 몰랐어.'],walk:['걷다가 남의 화분까지 들여다봤어.'],
      비:['비 오니까 잎이 반짝여. 같이 볼래?'],눈:['눈이 잎 위에 앉았어. 아, 차갑다.'],바람:['바람 때문에 화분이 한 바퀴 돌았어!'],morning:['아침이라 흙이 촉촉해. 냄새 맡아 봐.'],evening:['저녁 볕이 잎 끝에 걸렸어.'],
      plain:['어, 왔네! 마침 누구한테 보여 주고 싶었어.','이리 와 봐. 하나 줄게.'],familiar:['새순이 또 컸어. 같이 볼래?','또 만났네. 내 화분 궁금해서 온 거지?'],far:['여기야, 여기!','어, 보인다!']},
    bami:{work:['편지지 접던 중이야. 모서리가 안 맞아서.','책갈피 하나 접었어.'],rest:['잠깐 눈 붙였다 떴어.'],walk:['걷는데 종이 냄새가 났어.'],
      비:['빗소리가 편지지에 닿는 것 같아.'],눈:['눈 오는 날은 글씨가 조용해져.'],바람:['종이가 날려서 잡느라 바빴어.'],morning:['아침엔 말이 잘 안 나와.'],evening:['저녁 되니 이제 좀 말이 나와.'],
      plain:['어, 왔네. 나 여기.','응. 옆자리 비었어.'],familiar:['네 쪽 책갈피 접어 뒀어.','왔어. 또 만났네.'],far:['…여기.','응. 봤어.']},
    nabi:{work:['반죽이 오늘따라 비뚤어. 내 몫이니까 괜찮아.','쿠키 하나 구워 놨는데, 모양이 원래 저래야 돼.'],rest:['앉았다 일어나기 귀찮네.'],walk:['산책 중. 쿠키 냄새는 따라오더라.'],
      비:['비 오는 날 쿠키는 더 바삭해. 아마도.'],눈:['눈 오면 반죽이 차가워서 좋아.'],바람:['바람에 밀가루가 날려. 내 코에도.'],morning:['아침부터 오븐 앞이었어.'],evening:['저녁 쿠키는 한 개만 남겨 둬.'],
      plain:['발소리 듣고 알았지.','너 마주치면 주려고 했어.'],familiar:['또 왔네. 쿠키 냄새 맡고 온 거지.','왔어? 이번엔 덜 비뚤어졌어.'],far:['어. 왔어?','거기 있네.']},
    dori:{work:['종이배 접었어! 이번엔 진짜 뜰 것 같아!','물살이 갈라지는 거 봤어? 아, 너도 봤어?'],rest:['잠깐 앉았는데, 아, 다음엔 뭐 하지!'],walk:['걸으면서 생각났는데, 배 한 척 더 접자!'],
      비:['비 오는 날 물이 달라 보여! 아, 배는 안 띄워.'],눈:['눈이 물에 떨어지면 사라져! 신기하지!'],바람:['바람 불면 배가 알아서 가! 근데 어디로 가지?'],morning:['아침 물은 반짝여! 아, 너무 일찍 나왔나.'],evening:['저녁 물결 봐! 이 배는 내일 띄울 거야.'],
      plain:['어이, 여기! 저쪽까지 한 바퀴 어때?','왔구나! 마침 선원이 필요했어!'],familiar:['선원 왔다! 아, 아직 배는 안 떴어.','또 만났네! 이번엔 같이 띄우자!'],far:['어이! 여기!','선원이다!']},
    tori:{work:['춤추다 땀났어. 잠깐 봐 줘.','리듬 하나 외웠어. 볼래?'],rest:['앉으니까 다리가 쉬네.'],walk:['걷다 뭐 둥근 거 보이면 알려 줘.'],
      비:['비 오니까 물웅덩이가 둥글어. 밟을까 말까.'],눈:['눈이 둥글게 뭉쳐지네. 하나 굴려 볼까.'],바람:['바람에 모자가 날아갈 뻔했어! 잡았지만.'],morning:['아침 공기가 시원해서 기분 좋아.'],evening:['저녁 햇빛에 그림자가 내 키보다 커졌어.'],
      plain:['어, 너도 이 길이네.','마침 잘 만났다. 심심하던 참이야.'],familiar:['또 만났네. 내가 먼저 알아봤다.','왔어? 오늘은 뭐 둥근 거 봤어?'],far:['어, 저기!','여기, 여기!']},
    nunu:{work:['기지개 켜다가 하품이 나왔어.','볕 한 칸 찾았어. 자리 넓음.'],rest:['나 누웠어. 자리 넓음.'],walk:['걷다 보니 볕이 따라왔어.'],
      비:['비 오는 날은 이불 속이 제일이야아.'],눈:['눈 오는 날은 방석이 따뜻해.'],바람:['바람이 담요를 가져가려고 해.'],morning:['아침엔 눈이 반만 떠져.'],evening:['저녁 볕이 제일 푹신해.'],
      plain:['왔구나. 천천히 걷자.','여기 볕 한 칸 남아.'],familiar:['또 왔네. 옆자리 반 남겨 뒀어.','와 줬네. 나 안 졸았어. 조금만.'],far:['…왔어?','응. 거기 있어.']},
    bibi:{work:['부두 돌이 하나 기울었어. 방금 맞췄어.','차 한 잔 하고 있었어. 바람 덜 부는 쪽이야.'],rest:['잠깐 앉았어. 돌은 계속 보고 있어.'],walk:['걷다가 평평한 돌 하나 봤어.'],
      비:['비 오니까 돌이 번들거려. 미끄러워.'],눈:['눈 위에 돌이 더 까매 보여.'],바람:['바람 센 날은 돌부터 받쳐.'],morning:['아침 돌은 차가워.'],evening:['저녁 돌은 따뜻해.'],
      plain:['왔네. 여기 서면 잘 보여.','나 저쪽까지 다녀오려고.'],familiar:['왔어? 네 쪽 자갈은 안 흔들려.','또 만났네.'],far:['응.','여기.']},
    dot:{work:['앗. 병에 비친 풍경 찍고 있었어.','저 물방울 안에 뭐가 거꾸로 있어.'],rest:['앉아서 보니까 병 속이 달라 보여.'],walk:['걸으면서 찍다가 길을 놓칠 뻔했어.'],
      비:['비 오는 날은 유리병이 제일 예뻐.'],눈:['눈송이가 병에 붙었어. 저기 봐.'],바람:['바람에 갓이 날아갈 뻔했어. 아, 괜찮아.'],morning:['아침 빛이 병에 들어왔어.'],evening:['저녁엔 병이 주황색이 돼.'],
      plain:['아, 안녕. 저기, 이것 좀 봐.','앗, 왔네. 하나 받아 줄래?'],familiar:['또 왔네. 이번 발견은 좀 이상해.','안녕. 사진 속 구석을 봤어. 이상해.'],far:['아, 안녕.','저기…']},
    podo:{work:['한 줄만 더 읽고. 응, 다 읽었어.','이 장은 두 번 읽어도 다른 데서 멈춰.'],rest:['앉아서 책을 덮었어. 잠깐만.'],walk:['걸으면서 문장 하나를 곱씹었어.'],
      비:['비 오는 날 읽는 책은 오래 남아.'],눈:['눈 오는 날은 책장이 더 조용해.'],바람:['바람에 책장이 먼저 넘어갔어.'],morning:['아침엔 짧은 시가 좋아.'],evening:['저녁엔 긴 장을 펴.'],
      plain:['응, 봤어. 여기 옆자리 있어.','마침 한 장 넘기던 참이야.'],familiar:['너 읽던 데에 깃털 꽂아 뒀어.','또 만났네. 책 얘기는 나중에.'],far:['응, 봤어.','…안녕.']},
    sori:{work:['차가 마침 식어서 마시기 좋아.','찻물에 하늘이 비쳤어. 천천히 봐.'],rest:['앉아 있으면 시간이 늦게 가.'],walk:['천천히 걸으면 길이 더 길어 보여.'],
      비:['비 오는 날 찻물은 더 천천히 식어.'],눈:['눈 오는 날은 찻잔을 두 손으로 잡아.'],바람:['바람이 찻잔을 건드렸어. 괜찮아.'],morning:['아침 차는 아직 덜 우러났어.'],evening:['저녁 차는 식어도 좋아.'],
      plain:['왔어? 나도 이제 막 도착.','같이 좀 앉을래? 서두를 일 없어.'],familiar:['또 왔네. 기다릴 필요 없다고 했잖아.','왔구나. 찻잔 하나 더 있어.'],far:['왔어.','…응.']},
    miyu:{work:['찻잔 손잡이를 맞추던 중이야. 이쪽이 맞는 방향이야.','차는 향이 먼저야. 맛은 그다음이고.'],rest:['앉을 땐 리본이 눌리지 않게. 그게 요령이야.'],walk:['걷다가 남의 목도리 매듭을 봤어. 다시 매 주고 싶더라.'],
      비:['비 오는 날은 리본이 처져. 그래서 오늘은 진주만 했어.'],눈:['눈 위에선 검은 털이 잘 보여. 나쁘지 않아.'],바람:['바람이 자꾸 리본을 풀어. 두 번이나 다시 맸어.'],morning:['아침 꽃이 향이 제일 진해. 해 뜨고 조금 뒤까지만.'],evening:['저녁엔 물에 달이 먼저 떠. 하늘보다.'],
      plain:['어, 너구나. 마침 누가 봐 줬으면 했어.','왔네. 거기보다 여기가 볕이 좋아.'],familiar:['또 왔네. 오늘 네 옷 색은 괜찮아. 칭찬이야.','왔네. 앉을 자리 하나 비워 뒀어.'],far:['…왔네.','거기 있었구나.']},
    jadu:{work:['물 주는 김에 잎도 닦아 줬어. 반짝하지?','이 꽃은 물을 좋아해서 조금 더 줬어.'],rest:['잠깐 앉았어. 꽃관 끝을 정리하는 중이야.'],walk:['걷다가 연두색 잎을 주웠어. 꽃관 사이에 끼우면 예쁘겠다.'],
      비:['비 오는 날은 꽃 색이 더 진해 보여.'],눈:['눈송이가 꽃관에 앉았어. 녹기 전에 봐 줘.'],바람:['바람이 꽃잎을 자꾸 가져가. 조금은 나눠 줄게.'],morning:['아침 꽃은 이슬이 맺혀서 반짝해.'],evening:['저녁엔 꽃잎 색이 분홍으로 물들어.'],
      plain:['안녕. 오늘 꽃 보러 왔어?','어, 왔네. 마침 꽃 하나 남았어.'],familiar:['또 왔구나. 네 모자에 꽃 하나 꽂아 봐도 돼?','왔어? 오늘 엮은 꽃관 먼저 보여 줄게.'],far:['어, 안녕.','여기야.']}
  };
  // The authored first and familiar lines join the pools instead of sitting unused.
  for(const [id,v] of Object.entries(personalities)){pools[id].plain.push(v[3].replace(/^[^:]+:\s*/,''));pools[id].familiar.push(v[4]);}
  // Only an activity that is really on screen picks an activity line; eating, umbrellas, standing still say nothing special.
  const gestureKind=(gesture,own)=>gesture===own?'work':['nod','yawn','huddle'].includes(gesture)?'rest':['stroll','ponder'].includes(gesture)?'walk':'';
  function pickLine(id,mode,ctx){
    const pool=pools[id];if(!pool)return '';
    const record=ledger.peers[id]||{},recent=record.said||[];
    const options=[];
    const add=(kind,weight)=>{
      const list=kind==='far'?pool.far:pool[kind];
      if(list?.length)options.push({list,weight});
    };
    if(mode==='wave'){add('far',3);add('plain',1);if(ctx.outdoors&&['비','눈','바람'].includes(ctx.weather))add(ctx.weather,3);}
    else{
      const kind=gestureKind(ctx.gesture,personalities[id]?.[2]);
      if(kind)add(kind,3);
      if(ctx.outdoors&&['비','눈','바람'].includes(ctx.weather))add(ctx.weather,4.5);
      if(ctx.hour<10)add('morning',1.4);else if(ctx.hour>=17)add('evening',1.4);
      add('plain',1);
      if(ctx.known)add('familiar',2.2);
    }
    for(let tries=0;tries<6;tries++){
      let total=options.reduce((s,o)=>s+o.weight,0),pick=Math.random()*total;
      const chosen=options.find(o=>(pick-=o.weight)<0)||options[0];
      const fresh=chosen.list.filter(line=>!recent.includes(line));
      if(fresh.length)return fresh[Math.floor(Math.random()*fresh.length)];
    }
    return pool.plain?.[0]||'';
  }
  function rememberLine(id,line){
    const record=ledger.peers[id]||(ledger.peers[id]={});
    record.said=[...(record.said||[]),line].slice(-4);
  }

  function snapshotContext(id,ctx={}){
    const live=window.KkulSocial?.state?.(id);
    let weather=ctx.weather,hour=ctx.hour;
    if(weather===undefined||hour===undefined){
      try{const w=KkulWorld.snapshot(new Date());weather??=w.weather;hour??=w.hour;}catch(_){}
    }
    return {gesture:ctx.gesture??live?.gesture,weather:weather||'맑음',hour:Number.isFinite(hour)?hour:12,
      outdoors:ctx.outdoors??!(String(ctx.place||'').startsWith('house:')||['home','cafe-room'].includes(ctx.place))};
  }
  // One roll per encounter. Returns what the resident does and says, and records the cooldowns.
  function decide(id,style,ctx){
    const record=ledger.peers[id]||(ledger.peers[id]={}),time=ctx.now,intentNow=activeIntent();
    const stranger=window.KkulBonds?.met?.(id)===false;
    const close=!stranger&&(!window.KkulBonds?.stage||window.KkulBonds.stage(id)>=2);
    const known=close&&(record.count||0)>0;
    const memory=knownMoment(id);
    const bring=!stranger&&!ctx.noContent&&(memory?{kind:'memory',item:memory,line:memoryLine(memory,ctx.place)}:recentContent(id,ctx.place)||foundContent(id,ctx.collected));
    const [pass,glance,wave]=chancesFor(id,style);
    // With the player's agreement, near the usual bedtime or the morning after a short night the village is
    // quieter: more passes, no walking over, longer gaps. It never changes what is said.
    const soft=!!(ctx.gentle?.nearBed||ctx.gentle?.shortNight),spread=ctx.gentle?.nearBed?2:soft?1.5:1;
    // a neighbour still shy of the player looks or waves from where they are; one at ease comes over more (village-bonds.js)
    const bias=(memory?.08:0)+(bring?.05:0)+(intentNow?.mode==='company'?.12:0)-(soft?.18:0)+(window.KkulBonds?.lean(id)||0);
    const roll=Math.random();
    let mode;
    if(ctx.partnered)mode=roll<pass-bias?'keep':'look';
    else mode=roll<pass-bias?'keep':roll<glance-bias?'look':roll<wave-bias||ctx.reduced||soft?'wave':'approach';
    // One free neighbour can welcome a newcomer. No chasing a player who wants quiet.
    if(ctx.welcome && stranger && !ctx.partnered && !soft)mode='wave';
    if(mode==='approach'){
      // Someone already beside the player has no distance to cross: they say what they have, or just wave.
      if(!ctx.canApproach||ctx.gap<settings.awareness.minApproach*.8)mode=bring?'follow':'wave';
      else if(bring&&Math.random()<settings.approach.followChance)mode='follow';
      else if(style==='bound')mode='call';
    }
    if(mode==='keep'||mode==='look'){
      record.next=time+Math.min(spacingFor(id,style),settings.spacing.keepMs);
      ledger.next=Math.max(ledger.next||0,time+settings.spacing.keepVillageMs);
    }else{
      record.next=time+spacingFor(id,style)*spread;
      ledger.next=time+settings.spacing.villageMs*(mode==='wave'?.4:1)*spread;
      record.count=(record.count||0)+1;
    }
    let line='';
    if(mode==='follow')line=bring.line;
    else if(mode==='wave'||mode==='call'||mode==='approach'){
      // At a first meeting or a passing wave, leave room for the player to just say hi.
      const quick=!known||mode==='wave'||mode==='call'||(record.count||0)%2===0;
      line=stranger?window.KkulBonds.opening(id):(quick&&window.KkulTurn?.hello?.(id,'field',record.said))||pickLine(id,mode,{...snapshotContext(id,ctx),known});
      if(line)rememberLine(id,line);
      if(close&&mode==='call')line=[nameCall(),line.replace(/^(?:어이|어|아|앗)[,!]\s*/u,'')].join(' ');
    }
    if(bring?.kind==='recent'&&mode==='follow')record.usedItem=bring.item.id;
    return {mode,line,stranger,name:stranger?'':playerName(),bring,memoryId:mode==='follow'&&bring.kind==='memory'?memory.id:null};
  }

  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function visible(place,actor,player,placement){
    if(window.KkulJourney?.outdoor(place)){
      if(!KkulJourney.project(place,actor.x,actor.y-12).visible)return false;
      return KkulIsland.clearWalk(place,actor,player);
    }
    const path=KkulWorld.walkRoute(place,actor,player,placement);
    return path.length===1&&distance(path[0],player)<2;
  }
  // The resident stops beside the player, never on top: a fixed sideways offset on the side they come from.
  function approachPath(place,a,target,placement,crowd=[],clearance=15){
    const beside=settings.approach.stopBeside,side=a.x<target.x?-1:1;
    for(const s of [side,-side]){
      for(const dy of [0,5,-5]){
        let stop={x:target.x+s*beside,y:target.y+dy};
        if(window.KkulJourney?.outdoor(place)){
          const spot=KkulIsland.stand(place,stop.x,stop.y);
          if(!spot||Math.abs(spot.x-target.x)<beside-9)continue;
          stop=spot;
        }
        if(crowd.some(o=>distance(o,stop)<clearance))continue;
        if(distance(a,stop)<5)return [{...stop}];
        const route=KkulWorld.walkRoute(place,a,stop,placement);
        if(route.length&&distance(route.at(-1),stop)<3)return route;
      }
    }
    return [];
  }
  function makeNotice(e){
    const book=window.KkulKeepsakes;
    let line=e.line;
    if(e.memoryId&&!book?.sharedMoment(e.memoryId,e.id))line=e.fallbackLine||e.line;
    return {token:e.token,id:e.id,name:names[e.id],place:e.place,offer:e.offer,line,mode:e.mode,stranger:!!e.stranger,showcase:!!e.showcase};
  }
  // A requested greeting uses the resident's existing feet and walking controller.
  // It is the same encounter as a spontaneous one, except for the initial roll.
  function beginCare(world,place,id,player,line){
    const a=KkulSocial.state(id),time=Date.now();
    const showcase=!!window.KkulMode?.demo&&new URLSearchParams(location.search).get('story')==='care';
    if(!showcase&&(time<ledger.next||time<ledger.peers[id]?.next||!window.KkulCare?.invite(world,id,true)))return false;
    if(!a||a.place!==place||world.quiet||activeIntent()?.mode==='quiet'||encounter||
      distance(a,player)>settings.awareness.exit||!KkulSocial.greet(id,player,'ponder'))return false;
    // Leaving this approach should not immediately trigger a second neighbour.
    const record=ledger.peers[id]||(ledger.peers[id]={});
    record.next=Math.max(record.next||0,time+spacingFor(id,personalities[id][0]));
    ledger.next=Math.max(ledger.next,time+settings.spacing.villageMs);
    saveLedger();
    encounter={token:++serial,id,place,mode:'approach',phase:'look',next:time+1400,deadline:time+16000,
      speed:20,steps:0,offer:'care',line,showcase,origin:{...player}};
    return true;
  }
  function advance(world,place,player,time,enabled,placement){
    const e=encounter,a=window.KkulSocial.state(e.id);
    const others=world.residents.filter(r=>r.id!==e.id).map(r=>KkulSocial.state(r.id)).filter(o=>o&&o.place===place);
    if(!enabled||world.quiet||!a||a.place!==place||a.partner||a.held||time>=e.deadline||distance(a,player)>settings.awareness.exit||
      (e.offer==='care'&&(!window.KkulCare?.available()||distance(player,e.origin)>20))){
      const had=!!notice;dismiss();return had;
    }
    if(e.phase==='look'&&time>=e.next){
      if(e.mode==='look'){dismiss();return false;}
      // A wave from right beside the player first takes a step sideways so the two never stand on each other.
      const close=Math.abs(a.x-player.x)<settings.approach.stopBeside-4&&Math.abs(a.y-player.y)<30;
      const route=e.mode==='wave'&&!close?[]:approachPath(place,a,player,placement,others,e.offer==='care'?24:15);
      if(route.length&&KkulSocial.greet(a.id,player,'wave',route,e.speed)){
        e.phase='approach';e.lastTarget={...player};e.deadline=time+16000;
      }else if(e.offer==='care'&&distance(player,a)>settings.approach.stopBeside+16){dismiss();return false;}
      else e.phase='arrived';
    }
    if(e.phase==='approach'){
      const away=distance(e.lastTarget,player)>settings.approach.walkAwayPx;
      // Only a resident with something real to say walks a couple more steps after a moving player.
      if(away){
        if(e.mode==='follow'&&e.steps<settings.approach.followSteps&&distance(a,player)<70&&visible(place,a,player,placement)){
          e.steps++;const route=approachPath(place,a,player,placement,others);
          if(route.length&&KkulSocial.greet(a.id,player,'wave',route,e.speed)){e.lastTarget={...player};return false;}
        }
        dismiss();return false;
      }
      // Read the resident again: the route may have been handed over a moment ago in this same step.
      const now=window.KkulSocial.state(e.id)||a;
      if(now.destination)return false;
      if(distance(now,player)>settings.approach.stopBeside+16){dismiss();return false;}
      e.phase='arrived';
    }
    if(e.phase==='arrived'){
      if(!KkulSocial.greet(a.id,player,e.style==='beside'?'breathe':'wave')){dismiss();return false;}
      if(e.offer==='care'&&!e.showcase&&!window.KkulCare?.invite(world,e.id)){dismiss();return false;}
      e.phase='wait';e.here={...player};e.deadline=time+(e.offer==='care'||e.offer==='talk'&&e.mode!=='wave'?settings.approach.waitMs.talk:settings.approach.waitMs.wave);
      if(e.offer==='talk'&&!e.stranger&&!e.showcase&&e.mode!=='follow'&&!e.memoryId){
        const line=window.KkulFriendship?.spontaneous(e.id,'field',world);
        if(line){e.line=line;e.deadline=time+settings.approach.waitMs.talk;rememberLine(e.id,line);}
      }
      notice=makeNotice(e);
      if (e.stranger) window.KkulBonds?.notice?.(e.id);
      return true;
    }
    if(e.phase==='wait'&&distance(player,e.here)>20&&distance(player,a)>44){dismiss();return true;}
    return false;
  }
  function tick(world,place,position,elapsed,enabled,reduced,placement,collected){
    if(place!==lastScene)enter(world,place);
    const time=Date.now(),intentNow=activeIntent();
    const welcome=enabled&&!world.quiet&&intentNow?.mode!=='quiet'&&!window.KkulFriendship?.resting;
    let redraw=encounter?advance(world,place,position,time,welcome,placement):false;
    if(time<settleAt||!window.KkulSocial)return redraw;
    const entrants=[];let dirty=false;
    if(!welcome)busyAt=time;
    for(const p of world.residents){
      if(!p.life)continue;
      const a=KkulSocial.state(p.id);
      if(!a)continue;
      const gap=a.place===place?distance(a,position):Infinity;
      const record=ledger.peers[p.id]||{};
      if(record.near){
        if(gap>=settings.awareness.exit){
          if(!record.left){record.left=time;dirty=true;}
          else if(time-record.left>=settings.awareness.awayMs){record.near=false;record.left=0;dirty=true;}
        }else if(record.left){record.left=0;dirty=true;}
        continue;
      }
      if(gap>settings.awareness.enter||!visible(place,a,position,placement))continue;
      // While the player is busy (a joint action, a talk, rest) nobody is asked and nobody is marked as met:
      // busy time is not an encounter. A short grace after it ends keeps anyone from popping up right after a cancel.
      if(!welcome)continue;
      if(time<busyAt+settings.awareness.afterBusyMs)continue;
      // Only the one who is actually asked consumes the encounter; the rest are weighed after the village gap.
      if(welcome&&!encounter&&time>=ledger.next&&(!record.next||time>=record.next)&&!a.held&&!p.work&&!p.resting&&!p.homeward)entrants.push({p,a,gap,record});
    }
    // Someone who can still walk over is asked first; whoever already stands next to the player only waves.
    entrants.sort((x,y)=>x.gap-y.gap);
    const farther=entrants.filter(c=>c.gap>=settings.awareness.minApproach);
    const host=entrants.length && place==='square' && window.KkulBonds?.newArrival?.() &&
      entrants.find(c=>!c.a.partner && c.gap<=70 && !window.KkulBonds.met(c.p.id));
    const candidate=host||(farther.length?farther[Math.floor(Math.random()*farther.length)]:entrants[0]);
    if(candidate){
      const {p,a,record,gap}=candidate,style=p.life.greeting;
      ledger.peers[p.id]=record;
      Object.assign(record,{near:true,left:0});dirty=true;
      const pick=decide(p.id,style,{now:time,place,gap,welcome:!!host,gentle:world.gentle,partnered:!!a.partner,canApproach:!a.partner,reduced,collected,
        gesture:a.gesture,weather:world.weather,hour:world.hour,outdoors:!!window.KkulJourney?.outdoor(place)});
      if(pick.mode!=='keep'){
        if(a.partner)KkulSocial.glance?.(p.id,position);
        else if(KkulSocial.greet(p.id,position,pick.mode==='wave'?'wave':'ponder')){
          const offeredGift=p.life.offer==='gift'&&collected?.has('hello-'+p.id);
          // The farther away the resident is, the longer it takes to look up and recognise the player.
          const [lookMin,lookMax]=settings.awareness.lookMs;
          const lookMs=pick.mode==='look'?1300:Math.round(Math.min(lookMax,lookMin*.55+gap*9)+Math.random()*150);
          encounter={token:++serial,id:p.id,place,style,mode:pick.mode,phase:'look',next:time+lookMs,deadline:time+16000,
            speed:style==='bound'?27:16,memoryId:pick.memoryId,steps:0,stranger:pick.stranger,offer:pick.stranger||pick.mode==='wave'||offeredGift||pick.bring?'talk':p.life.offer,
            line:pick.line,fallbackLine:pickLine(p.id,'approach',{...snapshotContext(p.id,{place,weather:world.weather,hour:world.hour,gesture:a.gesture,outdoors:!!window.KkulJourney?.outdoor(place)})})};
          // Preview leaves today's single check-in unspent if the player walks away.
          if(!pick.stranger&&!['look','follow'].includes(pick.mode)&&encounter.offer==='talk'){
            const line=window.KkulCare?.invite(world,p.id,true);
            if(line){
              const gentle=reduced||world.gentle?.nearBed||world.gentle?.shortNight;
              if(!gentle||gap<=settings.approach.stopBeside+16){
                Object.assign(encounter,{offer:'care',line,mode:gentle?'wave':'approach',origin:{...position},next:time+Math.max(1250,lookMs)});
              }
            }
          }
        }
      }
    }
    if(dirty)saveLedger();
    return redraw;
  }
  // Called by any scene (the 3D teahouse passes scene:'brook'). Decides once per encounter, returns null when
  // nothing is decided now, otherwise what the resident does: keep | look | wave | call | approach | follow.
  function meet(id,ctx={}){
    const style=personalities[id]?.[0];
    if(!style)return null;
    const time=Number.isFinite(ctx.now)?ctx.now:Date.now(),intentNow=activeIntent();
    if(ctx.quiet||ctx.playerBusy||intentNow?.mode==='quiet'||window.KkulFriendship?.resting)return null;
    const record=ledger.peers[id]||(ledger.peers[id]={});
    const key=ctx.encounter||[ctx.scene||'village',ctx.place||''].join('/'),asked=metAt.get(id);
    const same=!!asked&&asked.key===key&&time-asked.at<8000&&asked.decided;
    metAt.set(id,{key,at:time,decided:same});
    if(same)return null;
    if(time<ledger.next||record.next&&time<record.next)return null;
    metAt.get(id).decided=true;
    const pick=decide(id,style,{...ctx,now:time,gap:Number.isFinite(ctx.gap)?ctx.gap:70,canApproach:ctx.canApproach!==false,partnered:false});
    saveLedger();
    return {mode:pick.mode,line:pick.mode==='keep'||pick.mode==='look'?'':pick.line,name:pick.name};
  }
  function clear(){
    dismiss();ledger={next:0,peers:{}};intent=null;preview=null;lastScene='';
    try{localStorage.removeItem(ledgerKey);localStorage.removeItem(intentKey);}catch(_){}
  }
  function previewAt(input,weather){
    if(!input){preview=null;previewSerial++;return;}
    const d=new Date(input);if(!isNaN(d.getTime())){preview={time:d.getTime(),weather};previewSince=Date.now();previewSerial++;}
  }
  window.KkulRhythm={dateFor,weatherFor,enrich,tick,enter,leave,clear,previewAt,gestures,moods,seasons,birthday,setIntent,dismiss,
    meet,configure,settings,restWish,clockMs,nightEnd,decide,morningHello,beginCare,
    get signal(){
      return encounter?.offer==='care'&&encounter.phase!=='wait'
        ?{id:encounter.id,place:encounter.place,phase:encounter.phase}:null;
    },
    get previewSerial(){return previewSerial;},
    get intent(){const now=activeIntent();return now?{...now}:null;},
    get notice(){
      if(notice&&encounter?.memoryId&&!window.KkulKeepsakes?.sharedMoment(encounter.memoryId,encounter.id)){
        notice=makeNotice(encounter);
      }
      return notice;
    },get preview(){return preview;}};
})();
