/* A village day follows the local calendar, even between visits. */
(function () {
  'use strict';
  const places = {square:'느티나무 광장', garden:'꽃밭', shore:'조약돌 물가', hill:'별언덕', cafe:'찻잔 카페', forest:'솔방울 숲', lake:'버드나무 호수', homes:'주민 골목',meadow:'민들레 들길',home:'내 방',brook:'물가 찻집'};
  // Home, favourite thing, hobby, mood, places for each part of the day, and what they're doing.
  const profiles = {
    mugi:['잎새 온실','젖은 흙냄새','바질 돌보기','싱그러운',[
      ['garden','바질 화분을 볕 쪽으로 돌려요','잎 뒤에 새 잎이 하나 숨어 있었어.'],['square','작은 화분들을 벤치에 옮겨요','다들 볕 쬐러 나왔어. 나도 화분 하나로 쳐 줘.'],['hill','풀잎 그림자를 길게 늘여요','내 잎 그림자, 저녁에는 제법 키가 커.']]],
    bami:['접힌 귀 다락','사각거리는 종이','편지지 접기','수줍은',[
      ['square','우체통 곁에서 봉투를 접어요','봉투 귀퉁이를 접으면 내 귀랑 닮아.'],['garden','꽃잎을 종이 사이에 끼워요','마르면 얼마나 얇아질까. 이 종이 사이에 넣어 둘래.'],['home','찻잔을 천 위에 내려놔요','잔 바닥에 천 하나 까니까 소리가 참 작아.']]],
    nabi:['앞발 빵집','볕이 남은 방석','쿠키 굽기','장난스러운',[
      ['home','둥근 반죽에 앞발 도장을 찍어요','이건 발자국 쿠키. 이건… 발을 헛디딘 쿠키.'],['square','울퉁불퉁한 쿠키를 식혀요','제일 삐뚤어진 건 내가 먹을 거야. 이상하게 걔가 좋아.'],['garden','햇볕이 남은 돌담에 길게 누워요','여기 손 얹어 봐. 해가 남기고 간 방석이야.']]],
    dori:['손수건 부두','빳빳한 손수건','배 접기','들뜬',[
      ['shore','물가에서 종이배의 균형을 봐요','돛이 자꾸 나한테 인사해. 반대로 접어야겠다.'],['square','난간에서 파란 천을 말려요','바람한테 손수건 한쪽 끝을 맡겼어.'],['shore','부두 계단에 발을 담가요','발등으로 물결이 딱 두 번 왔다 갔어.']]],
    tori:['도토리 모자방','모자 끝의 솔잎','솔방울 모으기','으쓱한',[
      ['forest','솔잎을 모자챙에 끼워 봐요','깃털인 줄 알고 주웠는데 솔잎이네. 합격!'],['garden','작은 도토리들을 크기대로 놓아요','얘도 얘도 모자 같잖아. 엄지용이야.'],['square','벤치 밑으로 굴러간 모자를 찾아요','모자가 나보다 먼저 산책을 끝냈어.']]],
    nunu:['구름솜 방','차가운 베개 뒷면','구름 스케치','느긋한',[
      ['home','이불을 개다 말고 기대 있어요','뒤집어 둔 베개가 딱 알맞게 시원해졌어.'],['hill','구름 모양을 수첩에 그려요','귀를 그리는 동안 토끼가 고래가 됐어.'],['garden','민들레 옆에 방석을 펴요','작은 씨앗이 내 이마에 착륙했어. 태워 갈래.']]],
    bibi:['유리빛 선실','초록 바다유리','물수제비 뜨기','호기심 많은',[
      ['shore','납작한 조약돌을 고르고 있어요','물에 젖으면 줄무늬가 나오는 돌이야.'],['lake','유리 조각을 물에 비춰 봐요','들여다볼래? 저쪽 하늘이 오이색이 돼.'],['home','물수제비 돌을 천으로 닦아요','오늘은 던지기 아까워서 도로 가져왔어.']]],
    dot:['빗방울 공방','처마 끝 빗소리','빈 병 모으기','골똘한',[
      ['garden','잎 끝의 이슬을 작은 병에 받아요','병 입구에 딱 맞는 방울을 기다리는 중이야.'],['hill','그루터기에 가방을 펼쳐요','다람쥐가 빈 병을 톡 치고 갔어. 좋은 소리가 났지.'],['square','가게 처마 밑에 유리병을 걸어요','바람이 불면 이 병이 제일 먼저 노래해.']]],
    podo:['목도리 서재','느슨한 뜨개코','헌책 읽기','차분한',[
      ['square','책 수레에 얇은 시집을 얹어요','종이 틈에 납작한 풀잎이 한 장 남아 있었어.'],['home','책장 밑에서 풀린 실을 감아요','한 코 풀린 자리라 그런지 손이 더 자주 가.'],['hill','언덕 난간에 목도리를 걸쳐요','불빛이 켜지기 전에 여기 색깔이 참 좋아.']]],
    sori:['조개껍질 찻집','분홍 조개껍데기','길 가장자리 걷기','나긋한',[
      ['garden','돌담의 이끼 사이를 지나가요','아침엔 여기 이끼가 가장 부드러워.'],['cafe','찻잎을 골라 조개껍질 잔에 담아요','귀에 대 보니까 파도보다 찻잎 소리가 크네.'],['square','느티나무 아래에서 찻물을 식혀요','내 걸음으로 한 바퀴 돌면 차가 딱 식거든.']]],
    miyu:['달빛 거울방','향이 좋은 꽃','리본 고르기','도도한',[
      ['garden','향이 좋은 꽃을 하나씩 맡아 보며 골라요','이건 예쁘기만 하고 향이 없어. 저쪽 하얀 게 나아. 맡아 볼래?'],['cafe','창가에서 차를 마셔요','난 여기 창가가 좋더라.'],['lake','잔교 쪽 물가에 서서 물에 뜬 달을 봐요','여기가 제일 잘 보여. …뭐 해? 한 자리 비워 뒀잖아.']]],
    jadu:['꽃관 공방','갓 핀 꽃','꽃관 엮기','든든한',[
      ['garden','꽃관에 꽂을 꽃을 하나씩 골라요','잠깐, 이쪽에 가시 있어. 내가 줄기 잡아 줄게.'],['square','벤치에 앉아 꽃관을 엮어요','이거 네 편이라는 표시야. 나랑 같은 색으로 하나 더 엮고 있어.'],['homes','골목 화분에 리본을 하나씩 묶어 줘요','화분도 리본 하나 매면 표정이 달라 보이지 않아?']]]
  };
  const names = {mugi:'무기',bami:'밤이',nabi:'나비',dori:'도리',tori:'토리',nunu:'누누',bibi:'비비',dot:'도트',podo:'포도',sori:'소리',miyu:'미유',jadu:'디엉'};
  const ids = Object.keys(profiles);
  const seasonalOutings = [
    [['podo','square','책 수레 손잡이에 털실을 감아요','찬 손잡이에 목도리 한 조각 떠 줬어.'],['dori','shore','갈대밭 사이로 녹은 물길을 찾아요','제일 먼저 녹은 물이 여기서 노래해.']],
    [['bami','garden','벚꽃잎으로 편지 봉투를 꾸며요','꽃잎 귀퉁이를 붙이니까 꼭 우표 같다.'],['mugi','hill','언덕 양지에서 새순을 살펴봐요','돌을 들추니까 손톱만 한 봄이 있었어.']],
    [['bibi','shore','그늘진 물가에 발을 담가요','여긴 돌도 반만 시원해. 발끝으로 만져 봤어.'],['nunu','square','느티나무 밑에 시원한 방석을 펴요','가만있으면 잎사귀 그림자가 이마를 건너가.']],
    [['tori','hill','노란 잎 사이에서 도토리 꼭지를 골라요','도토리도 옷 갈아입나 봐. 모자만 세 개 주웠어.'],['sori','garden','단풍잎 한 장 아래를 지나가요','오늘은 지붕이 빨간색이야.']]
  ];
  const pairs = [
    ['mugi','dot','garden','화분 밑에 병을 놓아요','함께 모은 빗물로 바질을 키워요','둘만 아는 바질 모종을 나눠 심어요','이슬 모으는 친구'],
    ['dori','bibi','shore','조약돌 선착장을 만들어요','종이배가 닿을 자리를 나란히 골라요','함께 접어 둔 배를 선착장에 띄워요','종이배 선원'],
    ['bami','podo','square','책갈피에 넣을 풀잎을 골라요','같은 책을 한 장씩 넘겨 봐요','서로 접은 책갈피를 바꿔 써요','책장을 나누는 사이'],
    ['nabi','tori','square','모자 모양 반죽을 빚어요','서로의 모자를 쿠키에 새겨요','둘이 만든 모자 과자를 반씩 나눠요','앞발 빵집 단짝'],
    ['nunu','sori','hill','같은 구름을 올려다봐요','구름 이름을 번갈아 붙여요','둘이 지은 이름을 구름 수첩에 옮겨요','구름 산책 짝꿍']
  ];
  // Who sits out front of the tea house, what they do there and what they say about it.
  const terraceFolk = [
    ['podo','바깥 탁자에서 헌책을 펼쳐요','바깥 탁자라 책장이 잘 넘어가. 볕도 딱 한 장만큼 와.'],
    ['bami','바깥 찻자리에서 편지지 모서리를 접어요','잔을 옆에 두면 종이가 안 날아가.'],
    ['nunu','볕 드는 의자에 기대어 구름을 올려다봐요','의자 등받이가 내 베개 뒷면만큼 시원해.'],
    ['dot','찻상 위 유리병에 빛을 담아요','병 속에 찻집 간판이 거꾸로 들어 있어.'],
    ['mugi','카페 앞 허브 화분을 살펴봐요','박하가 문 앞까지 나왔어. 길을 막는 중이야.']
  ];
  // [from hour, to hour, which days, what they do, what they say]. Tori and Sori first; Bibi by the water.
  const brookStays = {
    sori:[[6,9,()=>true,'물가 찻집 문을 열고 찻물을 올려요','창가 쪽부터 볕이 들어. 아직 조용해.'],
      [18,20,day=>day%2===0,'물가 찻집 찻잔을 헹궈 엎어 둬요','마지막 물이야. 천천히 식혀서 마셔.']],
    tori:[[14,17,day=>day%2===0,'물가 찻집 창가에 모자를 말려요','여기 의자가 모자 놓기 딱 좋아. 앉는 의자인 건 알아.'],
      [18,20,day=>day%2===1,'물가 찻집에서 도토리를 크기대로 줄 세워요','창틀이 길어서 한 줄로 다 들어가.']],
    // the others drop by for an hour or two on their own days, each for what they like about the place
    bibi:[[9,11,day=>day%2===1,'잔교 옆에서 납작한 조약돌을 골라요','이건 세 번은 튀겠다.'],
      [14,16,day=>day%3===0,'잔교 끝에서 물결을 보며 돌을 쌓아요','물이 낮아. 돌이 잘 보여.']],
    mugi:[[10,12,day=>day%3===1,'찻집 테라스 화분에 물을 줘요','박하가 또 문 쪽으로 나왔어. 길 막는 게 취미인가 봐.']],
    podo:[[10,12,day=>day%3===2,'찻집 창가에서 책을 읽어요','찻물 끓는 소리가 책장 넘기는 소리랑 비슷해.']],
    bami:[[11,13,day=>day%3===0,'잔교 의자에 앉아 편지지 모서리를 접어요','물소리가 있으면 글이 천천히 써져.']],
    nunu:[[12,14,day=>day%2===0,'물가 의자에 기대어 구름을 올려다봐요','여기 앉으면 구름이 물에도 있어. 두 배야.']],
    dot:[[13,15,day=>day%3===1,'찻집 선반의 유리병을 들여다봐요','저 병 속에 찻집이 거꾸로 들어 있어.']],
    dori:[[15,17,day=>day%2===1,'잔교 끝에서 종이배 띄울 물길을 살펴요','오늘 물살이면 저 돌까지는 가. 아, 바람만 안 불면.']],
    nabi:[[16,18,day=>day%3===2,'찻집 창가에서 쿠키 접시를 식혀요','창가에 두면 빨리 식어. 내가 먼저 집어 먹기 전에.']]
  };
  // Only residents with a 3D model may be scheduled inside; anyone else would vanish from both worlds.
  const brookModelled=()=>{
    // the tea house by the water only exists as the 3D scene: where that scene is off, nobody is sent there
    if(window.Kkul3Village?.supported?.()===false)return [];
    const list=window.Kkul3Village?.residents?.();
    return Array.isArray(list)&&list.length?list:['tori','sori'];
  };
  // Before quiet hours begin everyone walks home, slowest walkers first, so nobody disappears at the hour.
  const homeOrder=['sori','nunu','bami','podo','dot','nabi','mugi','bibi','tori','dori','miyu','jadu'];
  let glowQueue=[];
  const homewardMinutes=38, homewardGap=3.3;
  const dayMs = 86400000;
  const mod = (n,m) => ((n % m) + m) % m;
  let firstDay;
  function friendshipAge(day) {
    if (firstDay === undefined) {
      firstDay = day;
      try {
        const key = 'kkuljam.village.first-day.v1';
        const saved = localStorage.getItem(key);
        if (saved !== null && /^\d+$/.test(saved)) firstDay = Number(saved);
        else localStorage.setItem(key,String(day));
      } catch (_) { /* Private WebViews can still run the village. */ }
    }
    return Math.max(0,day-firstDay);
  }
  // Friends call on each other now and then. In three short windows of the day one free resident goes to a friend:
  // for tea at the friend's house (or on the tea house terrace), to read side by side, or to show something found.
  // Everything follows from the date, so the same time of day gives the same call however the village was opened.
  const callWindows = [[10*60+20,12],[14*60+5,24],[16*60+15,36]], callLength = 24;
  const callKinds = ['tea','read','show'];
  const friendRing = [3,7];
  // Miyu came last. The ring above is counted over the first ten only, so their calls stay as they were;
  // she herself drops in on the few she greets first.
  const ringIds = () => ids.filter(id => id !== 'miyu' && id !== 'jadu');
  const ownCalls = {miyu:['jadu','bami','podo','mugi'],jadu:['miyu','bami','mugi']};
  const showText = {mugi:'주운 잎을 펼쳐 서로 보여 줘요',bami:'접은 종이를 꺼내 서로 보여 줘요',nabi:'굽다 만 쿠키를 꺼내 서로 보여 줘요',dori:'접은 종이배를 꺼내 서로 보여 줘요',tori:'모자 속 도토리를 꺼내 서로 보여 줘요',
    nunu:'구름 그림 수첩을 펼쳐 서로 보여 줘요',bibi:'납작한 돌을 꺼내 서로 보여 줘요',dot:'빛이 든 병을 들어 서로 보여 줘요',podo:'책갈피를 꺼내 서로 보여 줘요',sori:'조개껍데기를 꺼내 서로 보여 줘요',miyu:'리본 상자를 열어 서로 보여 줘요',jadu:'엮다 만 꽃관을 꺼내 서로 보여 줘요'};
  const spin = (day,salt,n) => {
    let h = Math.imul(day*31+salt,2654435761);
    h = Math.imul(h ^ h>>>15,2246822519);h = Math.imul(h ^ h>>>13,3266489917);h ^= h>>>16;
    return mod(h,n);
  };
  function friendsCall(world,minutes,day) {
    const rows = new Map(world.residents.map(r => [r.id,r]));
    const invited = new Set((window.KkulCollection?.visits?.() || []).map(v => v.id));
    const free = r => !!r && !['sori','nabi'].includes(r.id) && !invited.has(r.id) && !window.KkulCollection?.away?.(r.id) && !r.work && !r.partner && !r.resting && !r.homeward && !['home','brook','cafe-room'].includes(r.place) && world.visitor !== r.id;
    callWindows.forEach(([from,salt]) => {
      const start = from + spin(day,salt,25);
      if (minutes < start || minutes >= start + callLength) return;
      const order = ids.map((id,i) => [spin(day,salt+i*7+1,1000),id]).sort((x,y) => x[0]-y[0]).map(x => x[1]);
      const guest = order.find(id => free(rows.get(id)));
      if (!guest) return;
      const ring = ringIds(), at = ring.indexOf(guest), buddy = pairs.find(p => p.indexOf(guest) === 0 || p.indexOf(guest) === 1);
      const mine = [buddy ? buddy[buddy.indexOf(guest) ? 0 : 1] : '', ...(ownCalls[guest] || friendRing.map(n => ring[(at+n)%ring.length]))].filter(Boolean);
      const first = spin(day,salt+99,mine.length);
      const host = [...mine.slice(first),...mine.slice(0,first)].find(id => id !== guest && free(rows.get(id)));
      if (!host) return;
      const one = rows.get(guest), other = rows.get(host), wet = world.weather === '비' || world.weather === '눈';
      const kind = callKinds[spin(day,salt+5,3)];
      let place = other.place;
      if (place !== 'cafe' && (kind === 'tea' || wet)) place = 'house:' + host;
      const indoors = place.startsWith('house:');
      const lines = {
        tea:[indoors ? names[host] + '네 집에서 차를 나눠 마셔요' : '찻잔을 나란히 놓고 차를 나눠 마셔요','오는 길에 네 생각이 났어. 차 한 잔만 하고 갈게.','잘 왔어. 마침 물이 끓었어.','손님 잔에 따뜻한 차를 따라요'],
        read:['나란히 앉아 같은 책을 읽어요','여기 앉아서 읽어도 돼? 책은 내가 가져왔어.','응, 자리 비워 뒀어. 한 장씩 넘기자.','나란히 앉아 같은 책을 읽어요'],
        show:[showText[guest],'이거 보여 주려고 왔어. 아직 아무한테도 안 보여 줬어.','와, 가까이서 봐도 돼?','친구가 꺼낸 것을 가까이 들여다봐요']
      }[kind];
      Object.assign(one,{place,partner:host,relation:'놀러 온 친구',activity:lines[0],line:lines[1],joint:kind});
      Object.assign(other,{place,partner:guest,relation:'반가운 친구',activity:lines[3],line:lines[2],joint:kind});
    });
  }
  // Several minutes after the hour a resident whose place changes at that hour is still where it was, so the village
  // does not empty in one wave. Whoever is held over gets the row of the previous hour, and a pair that no longer
  // stands together is split so that nobody shares an activity with a friend who is somewhere else.
  const staggerMinutes = 8;
  function stagger(world,date,minutes,day,weather,options) {
    const into = minutes % 60;
    const before = snapshot(new Date(date.getTime() - (into + 1) * 60000),{...options,raw:true,previous:true,fixedWeather:weather});
    if (before.quiet) return;
    const was = new Map(before.residents.map(r => [r.id,r]));
    world.residents.forEach((one,i) => {
      const old = was.get(one.id);
      if (!old || old.place === one.place || one.work || old.work || one.place === 'home' || old.place === 'home' || old.place === 'brook' || one.place === 'brook' || world.visitor === one.id || before.visitor === one.id) return;
      const lag = spin(day,minutes - into + one.id.charCodeAt(0) * 131 + one.id.charCodeAt(1),staggerMinutes);
      if (into >= lag) return;
      world.residents[i] = {...old};
    });
    for (const r of world.residents) {
      if (!r.partner) continue;
      const friend = world.residents.find(x => x.id === r.partner);
      if (friend && friend.partner === r.id && friend.place === r.place) continue;
      Object.assign(r,{partner:null,relation:null,joint:undefined,activity:'한쪽에 자리를 잡고 잠시 쉬어요',line:'여기 조금 더 있다 갈래.'});
    }
  }
  // The one night clock for the whole app: quiet from 22:00 to 06:00. A bedtime the player agreed to share
  // (minutes after midnight) widens it from an hour before to two hours after that time. The home screen
  // and the message holder ask this same function, so nobody disagrees about whether it is night.
  const nightFrom = 22, nightTo = 6;
  function quietAt(date = new Date(), bedtime) {
    const hour = date.getHours(), minutes = hour*60 + date.getMinutes();
    const personal = Number.isFinite(bedtime) && bedtime >= 0 && bedtime < 1440 && mod(minutes - bedtime + 60,1440) < 180;
    return hour >= nightFrom || hour < nightTo || personal;
  }
  // A morning outing, deliberately outside work shifts, visits and the quiet window.
  // Only the dedicated browser showcase chooses this outing regardless of the rota.
  const shoreShowcase=!!window.KkulMode?.demo&&new URLSearchParams(window.location.search).get('story')==='village';
  function morningShore(world){
    if(world.quiet||!shoreShowcase&&(world.slot!=='morning'||world.hour<8||world.weather==='비'))return;
    const group=world.residents.filter(p=>['dori','bibi','sori'].includes(p.id));
    if(group.length!==3)return;
    if(!shoreShowcase&&group.some(p=>p.resting||p.work||p.homeward||p.joint||p.partner&&
      !['dori/bibi','bibi/dori'].includes(p.id+'/'+p.partner)))return;
    const stops={
      dori:[41,84,'모래길에서 바다 쪽을 봐요','여기서도 물결이 반짝이는 게 보여.'],
      bibi:[80,84,'모래길에서 발자국을 살펴봐요','내 발자국, 생각보다 작네.'],
      sori:[168,132,'모래길을 천천히 거닐어요','이쪽 모래는 사각사각해.']
    };
    for(const p of world.residents){
      if(group.some(a=>a.id===p.partner)&&!group.includes(p)){
        Object.assign(p,{partner:null,relation:null,joint:undefined,activity:'잠시 쉬어요',line:'잠깐 바람 쐬고 있어.'});
      }
    }
    for(const p of group){
      const [x,y,activity,line]=stops[p.id];
      Object.assign(p,{place:'shore',shoreSpot:{x,y},activity,line,partner:null,relation:null,joint:undefined,resting:false,work:undefined});
    }
  }
  function snapshot(date = new Date(), options = {}) {
    date=window.KkulRhythm?.dateFor(date,options.historical||options.previous)||date;
    const month = date.getMonth(), hour = date.getHours(), minutes = hour*60 + date.getMinutes();
    const day = Math.floor(Date.UTC(date.getFullYear(),month,date.getDate()) / dayMs);
    const bedtime = options.bedtimeMinutes;
    const quiet = quietAt(date,bedtime);
    const slot = quiet ? 'night' : hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    const shift = slot === 'morning' ? 0 : slot === 'afternoon' ? 1 : 2;
    const seasonIndex = Math.floor(((month+1)%12)/3);
    const season = ['겨울','봄','여름','가을'][seasonIndex];
    const wetWeather = seasonIndex === 0 ? '눈' : '비';
    const dailyWeather=['맑음','구름','맑음',wetWeather,'맑음','안개','바람'][mod(Math.imul(day,2654435761)>>>12,7)];
    const weather=options.fixedWeather||window.KkulRhythm?.weatherFor(dailyWeather,options.historical)||dailyWeather;
    const age = friendshipAge(day);
    const byId = {};
    for (const [id,profile] of Object.entries(profiles)) {
      const [homeName,likes,hobby,mood,dayPlans] = profile;
      let [place,activity,line] = dayPlans[shift];
      const outing=seasonalOutings[seasonIndex].find(row=>row[0]===id);
      if(outing && shift<2 && mod(day+shift,2)===0) [,place,activity,line]=outing;
      if (place === 'home') place = 'house:'+id;
      if (weather === '비' && place === 'hill') {
        place='square'; activity='비를 피해 처마에 기대 있어요'; line='처마 끝에서 떨어지는 빗소리가 조그만 북소리 같아.';
      } else if(weather==='눈' && place==='garden' && !outing) {
        activity='낮은 돌담에 난 눈 발자국을 살펴봐요';line='눈 위에 콩알만 한 발자국이 나란히 났어.';
      }
      if (id === 'miyu' && place === 'lake' && shift === 2 && weather === '구름') {
        activity='잔교 쪽 물가에서 구름 사이로 달을 기다려요'; line='구름 때문에 달이 숨었다 나왔다 해. 기다리는 것도 나쁘지 않아.';
      } else if (id === 'miyu' && place === 'lake' && shift === 2 && hour < 20 && ['봄','여름'].includes(season)) {
        activity='잔교 쪽 물가에 앉을 자리를 골라 둬요'; line='해가 길어서 달은 아직이야. 자리는 먼저 맡아 두는 거야.';
      }
      const mirror = id === 'miyu' ? window.KkulMirror?.state?.() : null;
      if (mirror?.step >= 7 && shift === 0 && !outing) line = mirror.choice === 'mend' ? '아침에 거울 보는 시간이 좀 길어졌어. 조각 맞춘 데 때문에.' : '금 간 데로 보면 리본이 둘로 보여. 그것도 나쁘지 않아.';
      if (id === 'jadu' && ['비','눈'].includes(weather) && !place.startsWith('house:')) {
        // Wet petals do not hold in a crown: on rainy and snowy days she weaves at home.
        place='house:jadu'; activity='창가에서 마른 꽃으로 꽃관을 엮어요'; line='오늘은 마른 꽃으로 엮는 날이야. 바스락거리는 소리가 좋아.';
      }
      if (id === 'miyu' && place === 'lake' && ['비','눈','안개'].includes(weather)) {
        // No moon on the water tonight: she stays in and sees to her mirror instead.
        place='house:miyu'; activity='창가에서 거울 테두리를 닦아요'; line='오늘은 물에 달이 안 뜨겠어. 대신 거울이나 닦을래.';
      }
      if (quiet) {
        place='house:'+id; activity='불을 낮추고 쉬고 있어요';
        line=['화분 옆 방석 하나 펴 뒀어.','귀 한쪽만 이불 밖에 내놨어.','이불 끝에 따뜻한 데가 있어.','손수건은 오늘 베개가 됐어.','모자 옆에 작은 자리가 났네.','베개 반쪽, 여기.','조약돌도 수건 위에서 말라 가.','처마에서 똑, 소리 났다.','책은 여기 살짝 덮어 두자.','차가 식는 동안 그대로 있자.','리본은 풀어서 거울 옆에 뒀어.','꽃관은 머리맡에 걸어 뒀어. 내일 또 엮을 거야.'][ids.indexOf(id)];
      }
      byId[id] = {id,name:names[id],place,homeName,likes,hobby,mood,activity,line,partner:null,relation:null};
    }
    // Pairs meet on a rotating calendar. Their shared projects mature with elapsed days.
    if (!quiet) for (let visit=0; visit<2; visit++) {
      const pair = pairs[mod(day+shift*2+visit*2,pairs.length)];
      const [a,b,usualPlace] = pair;
      const place = weather === '비' && usualPlace === 'hill' ? 'house:'+a : usualPlace;
      const stage = age<2 ? 0 : age<7 ? 1 : 2;
      for (const [one,other] of [[a,b],[b,a]]) {
        byId[one].place = place;
        byId[one].partner = other;
        byId[one].relation = pair[6];
        byId[one].activity = pair[3+stage];
        byId[one].line = [
          ['이 병 밑에 잎을 한 장 받쳤어. 기우뚱하지 않게.','병에 비친 잎이랑 진짜 잎이랑 맞대 봤어.'],
          ['여기서 손을 떼면 물이 배를 데려가.','조약돌 하나만큼 부두가 더 길어졌어.'],
          ['책장을 넘기는 소리, 내 쪽이 더 바삭하지?','이 책은 두 날개로 펼쳐야 딱 편해.'],
          ['쿠키가 모자를 닮아야 되는데, 모자가 쿠키를 닮았어.','내 모자챙이 찍힌 자국이야. 멋지지?'],
          ['저 구름 어제보다 한쪽 볼이 크다.','내가 고개 들 때까지 옆에서 기다려 줬어.']
        ][pairs.indexOf(pair)][one===a ? 0 : 1];
      }
    }
    // Home is private. Only the invitation/arrival system can move a neighbour inside.
    const visitor=null;
    // By day the front of the tea house is not empty: someone sits out with what they like.
    // One person in the late morning, two in the afternoon. Anyone already paired, away
    // as a visitor or at work keeps their place; rain sends everyone indoors.
    if(!quiet && hour>=10 && hour<18 && weather!=='비'){
      const seatsOut=hour<12?1:2,rota=mod(day*3+(hour<12?0:2),terraceFolk.length);
      let seated=0;
      for(let n=0;n<terraceFolk.length&&seated<seatsOut;n++){
        const [id,activity,line]=terraceFolk[(rota+n)%terraceFolk.length],one=byId[id];
        if(one.partner||one.place==='home'||id===visitor)continue;
        one.place='cafe';one.activity=activity;one.line=line;seated++;
      }
    }
    // Some days a few residents spend an hour inside the waterside tea house (the 3D scene). Anyone who is
    // already paired, visiting the player's home or at a counter keeps that. The turn follows the day only.
    if(!quiet){
      for(const [id,spec] of Object.entries(brookStays)){
        const one=byId[id];
        if(!one||one.partner||one.place==='home'||id===visitor||!brookModelled().includes(id))continue;
        const stay=spec.find(row=>hour>=row[0]&&hour<row[1]&&row[2](day));
        if(stay){one.place='brook';one.activity=stay[3];one.line=stay[4];}
      }
    }
    const residents = ids.map(id => byId[id]);
    const scenes = [
      ['shore','부두 난간에 작은 종이배가 마르고 있어요.'],['garden','울타리에 빈 화병들이 볕을 쬐고 있어요.'],
      ['square','책 수레가 느티나무 그늘에 나와 있어요.'],
      ['hill',['언덕의 소풍 보자기에 작은 손난로가 놓였어요.','새싹 옆에 펼친 소풍 보자기가 바람에 살짝 들려요.','솔숲 그늘에 소풍 보자기를 펴 두었어요.','소풍 보자기 위에 단풍잎이 한 장 내려앉았어요.'][seasonIndex]]
    ];
    const selected = scenes[mod(day+shift,scenes.length)];
    const event = quiet || weather === '비' ? null : {place:selected[0],text:selected[1]};
    const dayKey = [date.getFullYear(),String(month+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
    const world={dayKey,day,hour,slot,quiet,weather,season,residents,event,visitor,gentle:options.gentle||null};
    const settled=window.KkulWorldSocial?.settle(world,date,options.historical)||world;
    if(!quiet)friendsCall(settled,minutes,day);
    // The previous hour is read raw, only for the stagger below.
    if(options.raw)return settled;
    if(!quiet&&!options.historical&&minutes%60<staggerMinutes)stagger(settled,date,minutes,day,weather,options);
    if(!quiet){
      let until=mod(nightFrom*60-minutes,1440);
      if(Number.isFinite(bedtime)&&bedtime>=0&&bedtime<1440)until=Math.min(until,mod(bedtime-60-minutes,1440));
      if(until<=homewardMinutes){
        for(const one of settled.residents){
          const turn=homeOrder.indexOf(one.id);
          if(one.place==='house:'+one.id||until>homewardMinutes-turn*homewardGap)continue;
          if(one.partner){
            // The one who stays is on their own now: a shared activity ("나란히 골라요") no longer describes them.
            const friend=settled.residents.find(r=>r.id===one.partner);
            if(friend?.partner===one.id){friend.partner=null;friend.relation=null;friend.activity='한쪽에 자리를 잡고 잠시 쉬어요';friend.line='여기 조금 더 있다 갈래.';}
            one.partner=null;one.relation=null;
          }
          if(settled.visitor===one.id)settled.visitor=null;
          Object.assign(one,{place:'house:'+one.id,activity:'집으로 들어가 불을 낮춰요',line:'오늘은 여기까지. 불 낮출게.',work:undefined,resting:false,homeward:true});
        }
      }
    }
    morningShore(settled);
    return arrangeGarden(window.KkulRhythm?.enrich(settled,date,age)||settled);
  }

  const W=192, H=112, outdoorHeight=256;
  const seasons = {
    '봄':{grass:'#adc783',light:'#cfda9d',shade:'#89ab78',tree:'#8fa979',leaf:'#adbd83',bloom:'#f4cbbb'},
    '여름':{grass:'#99b97d',light:'#bed18a',shade:'#759b79',tree:'#6c977d',leaf:'#8cb082',bloom:'#f7d180'},
    '가을':{grass:'#c8b979',light:'#dfca8d',shade:'#a39869',tree:'#bc906a',leaf:'#d9ad70',bloom:'#e89876'},
    '겨울':{grass:'#c1cec3',light:'#e0e6d6',shade:'#a6bcb6',tree:'#829a91',leaf:'#a7b4a0',bloom:'#d9948e'}
  };
  const wood='#81694f', edge='#65584d', woodLight='#c69f70', pale='#f8eace';
  function pen(ctx) {
    function r(c,x,y,w=1,h=1){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
    function oval(c,x,y,w,h) {
      for(let row=0;row<h;row++) {
        const radius=Math.sqrt(1-((row+.5)*2/h-1)**2)*w/2;
        const l=Math.ceil(w/2-radius-.5), rr=Math.ceil(w/2+radius-.5);
        r(c,x+l,y+row,rr-l);
      }
    }
    function line(c,x,y,xx,yy) {
      const steps=Math.max(1,Math.abs(xx-x),Math.abs(yy-y));
      for(let i=0;i<=steps;i++) r(c,Math.round(x+(xx-x)*i/steps),Math.round(y+(yy-y)*i/steps));
    }
    function poly(c,pts) {
      const yValues=pts.filter((_,i)=>i%2);
      const first=Math.max(0,Math.min(...yValues)), end=Math.min(outdoorHeight,Math.max(...yValues));
      for(let y=first;y<end;y++) {
        const cuts=[];
        for(let i=0;i<pts.length;i+=2){
          const next=(i+2)%pts.length, y1=pts[i+1], y2=pts[next+1];
          if((y1>y+.5)!==(y2>y+.5)) cuts.push(pts[i]+(pts[next]-pts[i])*(y+.5-y1)/(y2-y1));
        }
        cuts.sort((a,b)=>a-b);
        for(let i=0;i+1<cuts.length;i+=2){
          const x=Math.ceil(cuts[i]-.5); r(c,x,y,Math.ceil(cuts[i+1]-.5)-x);
        }
      }
    }
    return {r,oval,line,poly,ctx};
  }
  function rng(seed) {
    let state=seed>>>0;
    return function(max){state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state/4294967296*max);};
  }
  function cloud(p,x,y,w) {
    p.oval('#f4ead5',x,y+2,w,5);
    p.oval('#fff4db',x+4,y,w-10,6);
    p.oval('#fff4db',x+9,y-2,w-18,6);
  }
  function sky(p,world) {
    const dl=window.KkulVillageArt?.daylight?.(world)||{night:world.quiet?1:0,dusk:world.slot==='evening'?1:0};
    const night=dl.night>=.5, dusk=dl.dusk>=.5, grey=['비','안개','눈'].includes(world.weather);
    const set={night:['#50576c','#787c87','#858c8a','#6a807c'],dusk:['#e6b8a1','#f1ccb0','#c4ac99','#a6a48b'],
      grey:['#c4d2cc','#d8dfd2','#acbfb3','#96af9e'],day:['#acd1d1','#d8e2c5','#aac4b5','#92b39e']};
    const blend=(a,b,t)=>{const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);let out=0;
      for(const shift of [16,8,0]){const u=(x>>shift)&255,v=(y>>shift)&255;out=out*256+Math.round(u+(v-u)*t);}return '#'+out.toString(16).padStart(6,'0');};
    const colors=set.day.map((c,i)=>blend(blend(grey?set.grey[i]:c,set.dusk[i],dl.dusk),set.night[i],dl.night));
    p.r(colors[0],0,0,W,H);p.r(colors[1],0,29,W,28);
    if(night){
      p.oval('#edddbc',141,10,11,11);p.oval(colors[0],145,8,10,10);
      const rad=rng(32);for(let i=0;i<24;i++)p.r(i%3?'#bec0b3':'#dbd2b9',rad(W),rad(31),1,1);
    }else{
      if(!grey)p.oval('#fff0bd',147,dusk?23:8,14,14);
      cloud(p,8,11,30);cloud(p,86,6,25);cloud(p,118,24,32);
    }
    p.poly(colors[2],[-4,40,13,32,23,32,36,24,54,31,61,31,73,36,91,29,101,26,109,27,121,34,139,32,153,26,163,26,181,36,195,31,195,55,-4,55]);
    p.poly(colors[3],[-4,46,16,39,25,38,36,40,53,37,72,42,91,42,106,36,116,35,136,40,151,37,171,41,187,36,196,37,196,55,-4,55]);
  }
  function tuft(p,x,y,c){p.r(c,x,y,1,2);p.r(c,x-2,y-1,1,2);p.r(c,x+2,y-2,1,2);}
  function ground(p,g,top) {
    p.r(g.grass,0,top,W,H-top);
    const rad=rng(434);
    for(let i=0;i<150;i++){
      const x=rad(W),y=top+rad(H-top);
      if(i%6===0)tuft(p,x,y,g.shade);
      else p.r(i%2?g.light:g.shade,x,y,1+rad(3));
    }
  }
  function tree(p,x,y,size,g) {
    const s=size,base=y+Math.round(s*.75),cx=x+Math.floor(s/2);
    p.oval(g.shade,x+2,base+10,s-3,6);
    p.poly(wood,[cx-2,base-11,cx+3,base-13,cx+3,base+9,cx+6,base+13,cx+1,base+12,cx-3,base+13,cx-2,base+8]);
    p.line(edge,cx+2,base+7,cx+2,base-5);p.line(woodLight,cx-1,base-5,cx-1,base+7);
    p.line(wood,cx,base-2,cx-8,base-9);
    [[0,.24,.66,.48],[.32,.21,.68,.49],[.10,.08,.64,.55],[.24,0,.56,.58]].forEach(([ox,oy,ww,hh])=>{
      const l=x+Math.round(s*ox), t=y+Math.round(s*oy),w=Math.round(s*ww),h=Math.round(s*hh);
      p.oval('#617d70',l,t+2,w,h);
      p.oval(g.tree,l,t,w,h);
    });
    p.oval(g.leaf,x+Math.round(s*.12),y+Math.round(s*.15),Math.round(s*.48),Math.round(s*.28));
    p.oval(g.leaf,x+Math.round(s*.28),y+1,Math.round(s*.47),Math.round(s*.31));
    const rad=rng(221+size);
    for(let i=0;i<10;i++){
      const xx=x+Math.floor(s*.25)+rad(Math.ceil(s*.43)),yy=y+3+rad(Math.ceil(s*.37));
      p.r(i<4?g.light:g.tree,xx,yy,i%3+1);if(i<4)p.r(g.light,xx+1,yy-1);
    }
  }
  function pine(p,x,y,s,g) {
    const mid=x+Math.floor(s/2);
    p.r(wood,mid-1,y+s-3,3,9);
    for(let i=2;i>=0;i--){
      const a=3+i*3,start=y+i*4;
      p.poly(g.tree,[mid,start,mid+a,start+8+i*2,mid-a,start+8+i*2]);
      p.poly(g.leaf,[mid,start,mid+2,start+5,mid-a,start+8+i*2]);
    }
  }
  function fence(p,x,y,count) {
    p.r('#9e876d',x,y+3,(count-1)*9+3,2);p.r('#ceb794',x,y+3,(count-1)*9+3);
    p.r('#9e876d',x,y+7,(count-1)*9+3,2);
    for(let i=0;i<count;i++){const xx=x+i*9;p.r(wood,xx,y,3,12);p.r('#c6ad8b',xx,y,2,10);p.r('#e0c6a2',xx+1,y-1);}
  }
  function flower(p,x,y,kind) {
    const color={daisy:'#fff1d0',violet:'#9b85b6',poppy:'#d88978',bud:'#e8b5bd'}[kind]||'#edc08c';
    p.r('#577d62',x,y+1,1,5);p.r('#7b9a66',x-2,y+3,2);p.r('#6f8963',x+1,y+2,2);
    p.r(color,x-2,y,5);p.r(color,x-1,y-2,3,5);p.r('#d9a14f',x,y);
  }
  function pot(p,x,y,kind) {
    p.r('#8d6656',x,y,8,2);p.r('#c3886b',x+1,y+2,6,4);p.r('#976f58',x+2,y+6,4);
    flower(p,x+4,y-6,kind);
  }
  function bench(p,x,y){
    p.r(edge,x+2,y+1,2,14);p.r(edge,x+22,y+1,2,14);
    for(let i=0;i<2;i++){p.r(wood,x,y+i*3,26,3);p.r('#d4ab79',x,y+i*3,25);}
    p.r(wood,x-1,y+8,28,3);p.r('#dfbb83',x-1,y+8,27);
  }
  function market(p,x,y) {
    p.oval('#9ca891',x-3,y+28,44,7);
    p.r('#846956',x+2,y+4,3,24);p.r('#b89572',x+34,y+5,3,23);
    p.r('#d3b190',x+3,y+15,31,11);p.r('#a07e65',x+2,y+21,34,6);
    for(let i=0;i<3;i++){p.r('#c9a27d',x+4+i*10,y+22,8,5);p.r('#7d6a59',x+8+i*10,y+23);}
    p.r('#765e54',x,y+18,39,3);p.r('#e5bc8f',x,y+18,39);
    // The blue linen valance hangs in five scallops.
    p.poly('#739794',[x+2,y,x+34,y,x+39,y+6,x-2,y+6]);
    for(let i=0;i<5;i++){const col=i%2?'#f3dec0':'#91b5a7';p.r(col,x-1+i*8,y+5,8,3);p.r(col,x+i*8,y+8,6);}
    jar(p,x+6,y+13);jar(p,x+11,y+13);p.oval('#c48664',x+23,y+13,9,5);p.r('#edc48b',x+24,y+13,6);
    p.r(wood,x+29,y-8,1,8);p.poly('#dd987e',[x+30,y-8,x+38,y-6,x+30,y-3]);
    p.oval(edge,x+6,y+26,6,6);p.oval(woodLight,x+7,y+27,4,4);p.oval(edge,x+28,y+26,6,6);p.oval(woodLight,x+29,y+27,4,4);
  }
  function jar(p,x,y){p.r('#768e8a',x+1,y,3);p.r('#c0d5c8',x,y+1,5,4);p.r('#789c90',x,y+4,5);p.r('#f1e8cb',x+1,y+1,1,2);}
  function lane(p,points) {
    p.poly('#b4a384',points);
    p.poly('#e3cfa5',points.map((v,i)=>i%2?v-1:v));
    const rad=rng(34);
    for(let i=0;i<40;i++) {
      const x=rad(W),y=rad(H);
      // Pebbles stay on the footpath without relying on canvas pixel readback.
      let inside=false;
      for(let j=0,k=points.length-2;j<points.length;k=j,j+=2) {
        if((points[j+1]>y)!==(points[k+1]>y) && x<(points[k]-points[j])*(y-points[j+1])/(points[k+1]-points[j+1])+points[j]) inside=!inside;
      }
      if(inside)p.r(i%2?'#bfac8c':'#f4dfb4',x,y,3,1);
    }
  }
  function square(p,g,world) {
    ground(p,g,47);
    lane(p,[110,46,121,46,97,59,87,66,83,74,91,80,127,88,151,92,194,95,194,112,122,108,102,103,69,95,52,86,50,76,57,67,75,59]);
    tree(p,-8,11,52,g);tree(p,26,27,29,g);tree(p,164,23,36,g);
    fence(p,0,60,5);fence(p,155,55,5);
    bench(p,12,64);market(p,132,41);pot(p,129,65,'violet');
    // Strings droop between real posts; flags follow that curve.
    p.r(wood,48,32,2,28);p.r(wood,119,34,2,21);
    for(let i=0;i<71;i++){
      const y=32+Math.round(6*Math.sin(Math.PI*i/70)+i/36);
      p.r('#8f8775',49+i,y);
      if(i%10===5)p.poly(['#d4937e','#e8c787','#9bb4a5'][Math.floor(i/10)%3],[49+i,y+1,54+i,y+1,51+i,y+6]);
    }
    // Mailbox with a single enamel envelope and a red wooden roof.
    p.r(wood,42,65,3,10);p.r('#bb8069',38,58,11,10);p.r('#e6ac8b',39,59,9,7);
    p.poly('#956953',[36,59,39,55,46,55,51,59]);p.r(edge,40,61,6);p.r('#f8dcaa',41,64,4,2);
    for(const [x,y] of [[3,102],[26,91],[172,82],[180,89],[47,51]])flower(p,x,y,'daisy');
    if(world.event?.place==='square'){p.r(woodLight,114,60,14,8);for(let i=0;i<4;i++)p.r(['#98aaa6','#be8c74','#e3be8e','#a9a079'][i],115+i*3,56+i%2,2,8);p.r(wood,113,64,17,2);}
  }
  function gardenScene(p,g,world,slots) {
    ground(p,g,46);
    lane(p,[99,46,105,46,87,65,91,77,111,96,134,112,102,112,84,95,71,78,73,67]);
    tree(p,-8,27,37,g);tree(p,151,16,48,g);
    fence(p,18,46,6);fence(p,124,45,5);
    // Small glass cold frame, with side panels and a tilted roof vent.
    p.poly('#a3c4b8',[18,48,30,32,46,33,58,47,58,62,18,62]);
    p.poly('#d0dfc8',[21,48,31,35,44,35,53,48]);p.r('#bad2bd',21,49,33,11);
    for(const xx of [18,31,44,56])p.r('#879d86',xx,46,2,17);
    p.line(wood,16,48,29,32);p.line(wood,29,32,45,32);p.line(wood,45,32,58,47);
    p.r(wood,17,47,42,2);p.r(wood,17,61,42,3);p.line('#f0e9d3',23,46,30,37);
    for(let i=0;i<3;i++)pot(p,23+i*8,56,i===2?'poppy':'bud');
    for(let i=0;i<4;i++){
      const xx=110+(i%2)*26,yy=70+Math.floor(i/2)*20;
      p.oval('#9ea983',xx-2,yy+3,26,9);
      p.poly('#9b7458',[xx-1,yy+1,xx+20,yy+1,xx+23,yy+7,xx+2,yy+7]);
      p.poly('#b38d6a',[xx,yy,xx+19,yy,xx+21,yy+5,xx+2,yy+5]);
      for(let j=0;j<3;j++)p.r('#876c53',xx+3+j*5,yy+2,2);
      const kind=slots[i];if(kind){flower(p,xx+7,yy-5,kind);flower(p,xx+13,yy-3,kind);}
    }
    for(let i=0;i<17;i++)flower(p,5+(i*17)%54,85+(i*7)%22,['daisy','violet','bud'][i%3]);
    if(world.event?.place==='garden'){jar(p,72,48);jar(p,77,49);jar(p,83,47);}
  }
  function shore(p,g,world) {
    ground(p,g,47);
    p.poly('#a2c7bc',[0,47,192,46,192,64,168,67,149,72,129,74,113,84,89,87,70,98,41,101,25,112,0,112]);
    p.poly('#cdd4b1',[0,100,19,90,43,91,47,94,29,100,8,104,0,109]);
    const rad=rng(27);
    for(let i=0;i<70;i++){
      const y=49+rad(38),x=rad(192);
      if(x<(90-y)*4+70)p.r(i%3?'#7faeab':'#d3dfc8',x,y,2+rad(8));
    }
    tree(p,158,19,46,g);fence(p,162,61,4);
    p.poly('#d5cca7',[18,112,41,100,67,97,88,88,114,82,131,74,152,71,166,67,192,63,192,68,161,73,138,79,118,88,95,94,76,104,46,109,38,112]);
    for(let i=0;i<13;i++){const x=50+i*10,y=106-Math.floor(i*2.9);p.oval(i%2?'#acaa91':'#e6dcc1',x,y,3+(i%3),2);}
    p.poly(wood,[33,64,47,64,83,83,82,87,76,88,34,70]);
    p.poly(woodLight,[33,63,46,63,85,83,77,85]);
    for(let i=0;i<8;i++)p.line(wood,35+i*5,64+i*2,39+i*5,63+i*2);
    for(const [x,y] of [[36,59],[60,71],[80,80]]){p.r(wood,x,y,3,11);p.r('#ddbd8e',x,y,3,2);}
    for(const [x,y] of [[7,63],[16,66],[173,80],[182,77],[149,91]]){p.line('#657d69',x,y+4,x+2,y-5);p.r('#8d715a',x+1,y-7,2,5);}
    if(world.event?.place==='shore'){p.poly('#f1d9a8',[61,74,68,75,73,73,70,78,64,78]);p.poly('#cc9379',[65,74,68,71,70,75]);}
  }
  function hill(p,g,world) {
    p.poly(g.shade,[0,57,25,47,49,46,74,53,103,55,126,50,145,45,169,42,192,45,192,112,0,112]);
    p.poly(g.grass,[0,72,23,66,47,62,71,61,92,64,121,58,152,57,192,62,192,112,0,112]);
    lane(p,[0,81,27,71,48,68,74,67,97,68,116,64,144,60,146,62,119,68,94,74,72,73,54,76,36,80,0,95]);
    for(const [x,y,s] of [[6,30,21],[18,36,17],[152,24,25],[164,21,29],[178,29,25]])pine(p,x,y,s,g);
    fence(p,119,52,5);bench(p,124,65);
    // Low hillside telescope with a brass lens and two splayed legs.
    p.line(wood,58,69,54,76);p.line(wood,59,69,65,76);p.r(woodLight,58,65,2,9);
    p.poly('#5a7779',[49,68,48,65,66,54,69,59]);p.poly('#a9bab0',[47,64,64,53,66,55,49,67]);
    p.line('#c1a478',64,53,68,59);p.line('#ddc394',65,52,69,58);
    for(let i=0;i<32;i++)tuft(p,(i*37)%W,83+(i*7)%28,g.shade);
    if(world.event?.place==='hill'){p.poly('#c68f86',[15,78,33,76,43,82,24,85]);for(let i=0;i<5;i++)p.r('#e6c8a3',21+i*3,80,2);}
  }
  const homeAccents={mugi:'#8eaa83',bami:'#cb9699',nabi:'#c08a70',dori:'#86aeb1',tori:'#b79671',nunu:'#a4a4bb',bibi:'#87a99d',dot:'#c29591',podo:'#8d9ea8',sori:'#c6a598',miyu:'#9a86b4',jadu:'#e7a3a0'};
  function tearoom(p,g,world){
    ground(p,g,48);
    const night=world.quiet;
    p.r('#9d856c',7,32,107,37);p.r('#ead3ab',9,33,103,34);p.r('#c59e77',8,63,105,5);
    p.poly('#946956',[2,33,17,18,99,17,117,32,117,35,2,35]);
    for(let x=5;x<110;x+=12){
      p.poly('#b67c67',[x,32,x+11,20,x+17,20,x+8,33]);
      p.r(x%3?'#d4a284':'#cf987c',x,32,8,3);
    }
    p.r(wood,16,38,50,22);p.r(night?'#e3b77d':'#a9c8bd',18,39,46,19);
    for(let i=0;i<4;i++){p.r(woodLight,19+i*12,39,2,20);p.r('#d8ddc8',22+i*12,42,3,2);}
    p.r('#96745e',15,58,52,3);pot(p,25,55,'violet');mug(p,52,54,'#c79078');
    p.r(wood,76,37,20,31);p.r('#a4b09a',78,39,16,28);p.r(night?'#e5bc86':'#c8d6bb',80,41,12,14);p.r('#f1cf8d',90,58,2,2);
    p.line(wood,102,28,107,34);p.r(wood,98,34,14,11);p.r('#e3d3ad',99,35,12,9);mug(p,100,37,'#9faa8c');
    tree(p,146,17,39,g);fence(p,137,54,5);lane(p,[0,74,53,66,85,65,134,75,192,72,192,82,135,86,86,74,52,75,0,88]);
    p.r('#947d62',126,72,3,12);p.oval('#a58768',114,68,28,7);p.oval('#dcc096',114,67,28,6);
    mug(p,118,63,'#96b5a5');mug(p,133,64,'#c79283');bench(p,151,70);
    for(let i=0;i<6;i++)flower(p,2+i*6,68+i%3,'bud');
  }
  function forest(p,g){
    ground(p,g,43);
    for(let i=0;i<11;i++)pine(p,i*19-4,20+(i%3)*4,22+i%4,g);
    lane(p,[95,47,111,47,97,62,102,69,141,82,158,98,180,112,117,112,103,95,82,85,68,75,77,63]);
    for(const [x,y,s] of [[3,31,33],[20,29,30],[133,26,30],[154,29,35],[166,42,29]])pine(p,x,y,s,g);
    tree(p,34,22,39,g);p.oval('#9b8268',22,69,21,7);p.r('#9b8268',22,69,21,8);p.oval('#caa87b',22,66,21,8);p.oval('#ae8e69',25,68,14,4);p.oval('#dbbc90',27,68,9,3);
    for(const [x,y] of [[52,79],[55,82],[136,91],[154,74]]){p.r('#e8d7b8',x,y,2,4);p.oval('#c28b72',x-2,y-2,6,4);p.r('#e5bb8e',x-1,y-1);}
    for(let i=0;i<34;i++)tuft(p,(i*47)%192,77+(i*5)%34,g.shade);
  }
  function lake(p,g){
    ground(p,g,46);
    p.poly('#80aaa9',[0,46,192,45,192,60,156,62,125,69,95,66,70,74,42,76,18,85,0,88]);
    p.poly('#a2c6bc',[0,49,175,48,158,54,115,56,89,53,56,59,21,57,0,61]);
    for(let i=0;i<28;i++)p.r(i%3?'#c0d3bf':'#729c9c',(i*29)%135,52+(i*13)%12,3+i%8);
    p.poly('#d6c9a3',[0,88,18,83,42,74,70,72,93,65,119,68,153,60,192,58,192,63,154,65,120,73,93,70,70,77,42,80,19,89,0,95]);
    tree(p,139,12,49,g);
    for(let i=0;i<13;i++){const x=143+i*3,y=30+i%4,len=13+(i*11)%21;p.line(g.tree,x,y,x-2,y+len);p.r(g.leaf,x-4,y+len-3,3,5);}
    p.poly(wood,[21,72,24,69,65,69,69,72,69,76,21,76]);p.r(woodLight,21,69,47,4);p.r(wood,24,74,3,10);p.r(wood,63,74,3,8);
    for(const x of [27,34,41,48,55,62])p.r('#ac8c69',x,69,1,4);
    for(let i=0;i<13;i++)tuft(p,1+(i*43)%180,94+(i*7)%17,g.shade);
    flower(p,110,89,'violet');flower(p,116,91,'bud');
  }
  function openBook(p,x,y){
    p.poly('#9d7762',[x,y+1,x+5,y+2,x+10,y,x+10,y+5,x+5,y+7,x,y+5]);
    p.poly('#f6e5bc',[x,y,x+5,y+1,x+10,y-1,x+10,y+4,x+5,y+5,x,y+4]);p.r('#c8b08a',x+5,y+1,1,4);
    p.r('#bfa78b',x+1,y+1,3);p.r('#bfa78b',x+7,y+1,2);
  }
  function mug(p,x,y,c){
    p.r('#806e61',x,y+1,6,5);p.r(c,x,y,5,4);p.r(c,x+5,y+1,2);p.r(c,x+6,y+2);p.r(c,x+5,y+3,2);
    p.r('#845f4e',x+1,y,3);p.r('#e4cfab',x+1,y+1,1,2);
  }
  // Miyu's old standing mirror. A fine crack runs from one corner of the glass; the frame is newly polished.
  function vanity(p){
    p.r('#6d5a4c',134,13,26,47);p.r('#a48467',135,12,24,46);p.oval('#a48467',134,8,26,12);
    p.oval('#c9d3dc',138,13,18,10);p.r('#c9d3dc',138,18,18,34);p.r('#e8eef3',140,20,3,26);p.r('#dfe6ec',144,16,2,4);
    p.line('#8d98a6',152,14,149,21);p.line('#8d98a6',149,21,151,26);
    p.r('#f1dcaa',143,9,8,2);p.r('#6d5a4c',137,58,3,6);p.r('#6d5a4c',154,58,3,6);
    p.r('#a2437f',157,30,4,3);p.r('#d977ae',158,29,2,1);p.r('#a2437f',158,33,2,6);
  }
  function bakery(p,hot){
    // The oven is part of Nabi's house even when she's away. The warm window
    // and paw-print tray are lit only for the actual baking shift.
    p.r('#b6947c',69,10,62,55);
    for(let y=11,row=0;y<58;y+=7,row++){
      for(let x=69-(row%2)*6;x<130;x+=14){
        const left=Math.max(70,x),right=Math.min(129,x+12);
        if(right>left)p.r((row+Math.floor(x/14))%3?'#ceb296':'#c3a58e',left,y,right-left,5);
      }
    }
    p.r('#927765',75,24,53,37);p.r('#e3b38b',76,22,51,36);
    p.r('#ac7965',73,20,57,4);p.r('#ecd1a0',74,19,55,2);
    p.r('#8a6456',78,28,46,26);p.r('#a48570',80,26,42,27);
    p.r('#675b54',83,29,37,21);p.r(hot?'#c98255':'#817b6f',85,30,33,18);
    p.r(hot?'#eeb472':'#908778',88,33,27,11);
    p.r('#665a52',84,43,35,2);p.r('#877665',84,39,35,1);
    for(const x of [89,99,109])if(hot){p.oval('#9b694b',x,37,7,4);p.oval('#e0ac73',x,36,7,4);p.r('#9d7654',x+3,37,2);}
    p.r('#8f7363',79,51,44,4);p.r('#d6b28e',82,50,38,2);
    p.r('#806956',79,56,46,10);p.r('#b88f6e',81,55,42,8);p.r('#8d705e',99,56,7,2);
    p.r('#cba786',57,55,24,19);p.r('#e2c39a',55,54,28,3);p.r('#8f7460',59,72,2,4);p.r('#8f7460',76,72,2,4);
    p.oval('#817f74',54,50,31,6);p.oval('#bdc1ac',55,49,29,5);
    if(hot)for(const [x,y] of [[59,49],[66,47],[74,49]]){
      p.oval('#a7825f',x-2,y,7,4);p.oval('#e3b477',x-2,y-1,7,4);p.r('#a57d57',x,y,2);
    }
    p.r('#ac9278',129,28,2,14);p.oval('#a37c62',127,39,6,8);
    p.r('#8f7561',67,18,3,7);p.oval('#d9b482',60,13,7,6);p.r('#957968',63,17,2,9);
  }
  const pieceNames={chair:'읽는 의자',rug:'짠 깔개',light:'독서등'};
  const fabrics={sage:['쑥빛','#91a690'],clay:['벽돌빛','#bd8c77'],lake:['호수빛','#86a5ae'],plum:['자두빛','#a28fa4']};
  function furniturePlan(saved,chair='left'){
    const defaults={
      rug:{x:96,y:89,dir:0,tone:'sage'},chair:{x:chair==='right'?160:chair==='center'?87:20,y:80,dir:0,tone:'sage'},light:{x:180,y:73,dir:0,tone:'clay'}
    };
    for(const [id,f] of Object.entries(defaults)){
      const src=saved?.[id];if(!src)continue;
      if(Number.isFinite(src.x))f.x=Math.max(15,Math.min(180,Math.round(src.x)));
      if(Number.isFinite(src.y))f.y=Math.max(65,Math.min(104,Math.round(src.y)));
      if(Number.isInteger(src.dir))f.dir=mod(src.dir,4);
      if(Object.hasOwn(fabrics,src.tone))f.tone=src.tone;
    }
    return defaults;
  }
  function furniturePiece(p,id,f){
    const c=fabrics[f.tone][1],{x,y,dir}=f;
    if(id==='rug'){
      const w=dir%2?39:72,h=dir%2?29:17,l=x-(w>>1),top=y-(h>>1);
      p.oval('#a98c72',l,top+2,w,h);p.oval(c,l,top,w,h);p.oval('#e2cfa8',l+3,top+2,w-6,h-4);p.oval(c,l+5,top+3,w-10,h-6);
      for(let i=0;i<7;i++)p.r('#ead7b3',x-9+i*3,y+(dir<2?-3:3)+(i%2),2);
    }else if(id==='chair'){
      const w=dir%2?20:27,l=x-(w>>1);
      p.r(wood,l+1,y-8,3,9);p.r(wood,l+w-4,y-8,3,9);
      p.oval('#806e5f',l,y-24,w,17);p.oval(c,l,y-25,w,16);p.r(c,l+1,y-19,w-2,13);
      p.oval('#dac4a2',l+2,y-16,w-4,7);
      if(dir===2){p.oval(c,l,y-18,w,13);p.line(wood,l+3,y-9,l+w-4,y-9);}
      if(dir%2){const arm=dir===1?l:l+w-7;p.r(c,arm,y-21,7,13);}
      p.r(wood,l,y-12,3,6);p.r(wood,l+w-3,y-12,3,6);
    }else{
      p.oval('#a68d73',x-7,y-1,15,4);p.r(wood,x-1,y-28,3,28);p.r(edge,x-6,y,13,2);
      const lean=[0,4,0,-4][dir],sx=x+lean;
      p.line(wood,x,y-27,sx,y-31);p.poly('#9d8065',[sx-4,y-34,sx+4,y-34,sx+10,y-22,sx-10,y-22]);
      p.poly(c,[sx-3,y-34,sx+3,y-34,sx+8,y-24,sx-8,y-24]);p.r('#f0dcac',sx-8,y-23,17);p.r('#a69570',sx+(dir===2?-6:6),y-22,1,7);
    }
  }
  function room(p,world,id,furniture,lamp,placement) {
    const tint=homeAccents[id]||'#97aa8c', tone={honey:'#f2dcae',peach:'#e9c8b7',moon:'#c9d2ce'}[lamp]||'#efd8b1';
    p.r(tone,0,0,W,H);
    for(let x=4;x<W;x+=9){p.r('#ffffff24',x,0,2,61);for(let y=6;y<56;y+=10)p.r('#98856539',x+4,y+(x%2)*3,1,2);}
    p.r('#b19a78',0,58,W,6);p.r('#ceb18b',0,56,W,2);p.r('#875f50',0,63,W,3);
    p.r('#cbaa89',0,66,W,46);
    for(let i=0;i<6;i++){const y=66+i*9;p.r('#b79b7f',0,y,W);for(let x=i%2?0:27;x<W;x+=52)p.r('#b99c7f',x,y,1,9);}
    // Bay window with linen curtains and a deep sill.
    p.r('#a78d70',17,10,55,38);p.r('#f8e6c0',18,9,53,37);p.r(wood,21,12,47,31);
    p.r(world.quiet?'#6d8291':'#a6c9c4',23,14,43,27);
    p.poly(world.quiet?'#879c95':'#94b198',[23,34,33,28,41,30,47,26,58,31,66,29,66,41,23,41]);
    if(world.quiet){p.oval('#f6e0aa',52,17,6,6);p.r('#e5d5ae',34,18);p.r('#e5d5ae',42,24);}
    else p.oval('#fae6b1',54,17,6,6);
    p.r('#dfc29b',43,13,3,29);p.r('#dfc29b',22,29,45,2);
    p.poly(tint,[17,9,32,9,27,25,23,29,25,40,16,42]);p.poly(tint,[58,9,72,9,73,42,64,41,66,29,62,24]);
    p.r('#d9b383',17,28,7,2);p.r('#d9b383',64,28,8,2);p.r(wood,15,44,60,3);
    p.r(wood,93,24,31,3);p.r(woodLight,94,24,29);
    for(let i=0;i<5;i++)p.r([tint,'#a37c78','#b6b291','#d1af81','#879994'][i],96+3*i,17-i%3,2,7+i%3);
    jar(p,114,19);
    p.r(edge,145,8,22,25);p.r('#d3ae7d',146,9,20,23);p.r('#ece2c4',148,11,16,18);
    flower(p,155,18,id==='mugi'?'daisy':'violet');
    p.r(wood,10,64,44,12);p.r('#b68c6c',12,61,41,12);p.r('#d7b38b',9,60,46,3);
    p.r('#92725a',13,66,38);p.r('#d9bc8f',30,68,5);
    if(['dori','bibi','sori'].includes(id)) {jar(p,17,54);jar(p,23,55);p.oval('#dbbaa2',35,56,8,4);}
    else if(['bami','podo','nunu'].includes(id)){openBook(p,16,55);mug(p,39,55,tint);}
    else if(id==='tori'){p.oval('#8c8c79',16,55,24,5);for(const x of [19,25,32]){p.oval('#d7aa76',x,53,6,4);p.r(wood,x+2,54);}}
    else if(id==='nabi'){jar(p,19,54);p.oval('#9f9789',28,55,14,5);p.oval('#dfc6ad',29,54,12,4);}
    else if(id==='miyu'){
      // The accessory box, lid up, a ribbon hanging over its edge, and a moon lamp beside it.
      p.r('#5e4a66',15,52,16,7);p.r('#8e6f93',16,51,14,2);p.r('#3e3048',15,47,16,5);p.r('#6d5677',16,48,14,3);
      p.r('#a2437f',18,53,3,2);p.r('#d977ae',21,52,2,2);p.r('#a2437f',23,53,2,5);p.r('#fff2d8',26,53,2,2);
      p.oval('#d6dbe8',36,50,8,8);p.oval('#eef0f6',37,51,5,5);p.r('#8f8aa0',39,58,2,2);
    }
    else {pot(p,17,53,'bud');pot(p,31,53,'daisy');}
    if(!id && placement)return;
    const rug=id?'#ae9f8d':tint;
    p.oval('#b4967c',51,80,91,22);p.oval(rug,51,78,91,22);p.oval('#e3cfac',55,80,83,17);p.oval(rug,58,81,77,15);
    for(let i=0;i<18;i++)p.r('#e6d3b1',64+i*3,93-(i<2||i>14),1,1);
    const chairX=furniture==='left'?5:furniture==='center'?73:148;
    p.r(wood,chairX+2,72,3,12);p.r(wood,chairX+22,72,3,12);
    p.oval('#876e5e',chairX,53,29,20);p.oval(tint,chairX,51,29,19);
    p.r(tint,chairX+1,60,27,13);p.oval('#d6bea1',chairX+2,64,25,10);
    p.r(wood,chairX,64,3,10);p.r(wood,chairX+25,64,3,10);p.r('#dbc59f',chairX,63,3);p.r('#dbc59f',chairX+25,63,3);
    p.oval('#b59d81',177,71,11,3);p.r(wood,181,46,2,26);p.r(edge,177,71,11,2);
    p.poly('#aa8a68',[176,36,186,36,190,48,172,48]);p.poly(tone,[177,37,185,37,188,46,174,46]);
    p.r('#f9ecc7',174,46,14);p.r('#b39b78',187,48,1,6);
  }
  // Legacy postcards and interiors retain their original composition. Outdoor walking
  // and the map share the island plan. All actor positions are sole centres.
  const spots={
    square:[['bench','그늘 벤치',24,68,'sit'],['mailbox','우체통',44,60,'mail'],['cart','수레의 찻잔',154,55,'tea']],
    garden:[['flowers','꽃밭',124,77,'garden'],['greenhouse','온실',34,51,'garden']],
    shore:[['pier','나무 부두',57,74,'fish'],['rushes','부들 숲',171,78,'loaf']],
    hill:[['scope','망원경',58,66,'stars'],['bench','언덕 벤치',136,68,'sit']],
    cafe:[['teapot','창가의 찻주전자',35,53,'tea'],['table','바깥 탁자',128,70,'sit']],
    forest:[['stump','나이테 그루터기',33,70,'sit'],['canopy','솔잎 그늘',53,45,'rain']],
    lake:[['dock','버드나무 잔교',46,70,'fish'],['willow','버드나무 아래',156,53,'loaf']],
    homes:[],meadow:[],
    home:[['wardrobe','옷장',92,39,'wardrobe'],['sink','세숫대야',33,55,'wash'],['bed','내 침대',148,57,'sleep'],['stove','쿠키 오븐',65,60,'cook']]
  };
  // Pictures are selected at their painted centre. A separate foot position keeps
  // a visitor on the customer side of a counter or just outside a threshold.
  places['cafe-room']='찻잔 카페 안';
  const doorways={
    'cafe-room':{exterior:'cafe',outside:{x:90,y:70},inside:{x:96,y:99}},
    home:{exterior:'square',outside:{x:43,y:53},inside:{x:96,y:99}}
  };
  // The signpost on the shore is the door of the waterside tea house. Residents walk to its foot and are inside from there.
  let brookDoor;
  function portal(place){
    if(place==='brook'){
      if(!brookDoor){
        const sign=KkulIsland.features('shore').find(f=>f.dest==='brook');
        const at=sign?KkulIsland.stand('shore',sign.x+sign.width/2,sign.y+sign.height+4):{x:68,y:166};
        brookDoor={exterior:'shore',outside:at,inside:{x:at.x,y:at.y}};
      }
      return brookDoor;
    }
    if(doorways[place])return doorways[place];
    if(!place?.startsWith('house:'))return null;
    const exterior=KkulIsland.district(place.slice(6));
    const door=exterior&&KkulIsland.features(exterior).find(f=>f.dest===place);
    return door?{exterior,outside:KkulIsland.stand(exterior,door.x+Math.round(door.width*.62),door.y+door.height+2),inside:{x:96,y:99}}:null;
  }
  const indoorVenue=place=>place==='cafe-room'||place==='home'||place.startsWith('house:');
  function fixture(id,label,action,x,y,ax,ay,facing,box){
    return {id,label,action,x,y,approach:{x:ax,y:ay},facing,box,kind:'object'};
  }
  // The two armchairs by the window; where people sit is written once, with the island plan.
  const chairSeats=KkulIsland.seats('cafe-room');
  const serviceBar=[15,53,94,68];
  const fixedFurniture={
    'cafe-room':[
      fixture('counter','찻집 카운터','serve-drink',69,58,68,73,'up',serviceBar),
      fixture('brew','주전자 곁에서 구경하기','watch-work',34,48,34,72,'up'),
      fixture('cafe-chair','창가 찻자리','sit',chairSeats[0].x,chairSeats[0].y-9,chairSeats[0].x,chairSeats[0].y,'down'),
    ],
    home:[
      fixture('home-book','펼쳐 둔 책','read',146,78,146,98,'up',[135,81,174,91]),
      fixture('home-tea','작은 찻상','tea',166,78,167,98,'up'),
      fixture('wardrobe','옷장','wardrobe',90,38,91,70,'up',[78,40,103,62]),
      fixture('sink','세숫대야','wash',45,50,45,68,'up',[34,50,54,63]),
      fixture('bed','내 침대','sleep',149,52,143,75,'up',[121,46,172,69]),
      fixture('stove','쿠키 오븐','cook',65,51,65,69,'up',[54,49,73,64])
    ]
  };
  const cafeTable=[150,57,168,65];
  const lanes=['lake','forest','cafe','square','garden','shore','hill','homes','meadow'];
  const terrainFeatures=place=>KkulIsland.features(place);
  const gardenStations=KkulIsland.stations('garden').map(([x,y,,facing],i)=>({x,y,facing,station:i===0?'water':i===5?'bench':'path'}));
  function arrangeGarden(world){
    const occupied=new Set();
    for(const person of world.residents.filter(r=>r.place==='garden')){
      const preferred=person.work?1:person.id==='mugi'?0:['bami','dot','podo','nunu','sori'].includes(person.id)?5:1;
      const free=gardenStations.findIndex((_,i)=>!occupied.has(i));
      const n=!occupied.has(preferred)?preferred:free<0?1:free;
      occupied.add(n);person.gardenStation=n;
      if(!person.life||world.quiet||person.work||person.resting||world.hour<9||world.hour>=18||
          ['눈','비','바람'].includes(world.weather))continue;
      const station=gardenStations[n].station;
      if(station==='water'){
        person.life.gesture='watering';person.activity='화단 가장자리에서 물뿌리개를 기울여요';
        person.line='여기 봐. 물이 잎 끝에 동그랗게 매달렸어.';
      } else if(station==='bench'){
        person.life.gesture=person.id==='dot'?'photo':'reading';
        person.activity=person.id==='dot'?'벤치에 앉아 꽃 사이로 든 빛을 찍어요':'벤치에 앉아 책장을 한 장 넘겨요';
        person.line=person.id==='dot'?'앉아서 보니까 꽃이 하늘을 다 가리네. 한 장만 찍을게.':'방금 읽은 데에 꽃 그림자가 걸렸어.';
      } else {
        person.life.gesture='stroll';person.activity=person.id==='tori'?'모자챙을 잡고 화단 옆 길을 걸어요':person.id==='miyu'?'향이 좋은 꽃 앞에서만 걸음을 멈춰요':'꽃자리 사이를 천천히 걸어요';
        if(person.id==='tori')person.line='여기서 모자가 한 번 굴렀거든. 이쪽이 좀 내리막이야.';
        const mirror=person.id==='miyu'?window.KkulMirror?.state?.():null;
        if(person.id==='miyu')person.line=mirror?.step>=7?(mirror.choice==='mend'?'아침에 거울 보는 시간이 좀 길어졌어. 조각 맞춘 데 때문에.':'금 간 데로 보면 리본이 둘로 보여. 그것도 나쁘지 않아.'):'보기엔 저게 더 예뻐. 그런데 향은 이쪽이야. 너라면 뭘 고를래?';
      }
    }
    return world;
  }
  const laneLabel={lake:'호수',forest:'숲길',cafe:'찻잔 카페',square:'광장',garden:'꽃밭',shore:'물가',hill:'언덕',homes:'주민 골목',meadow:'민들레 들길',home:'내 방'};
  function layout(world,place,furniture='left',placement,extended=true) {
    const indoor=indoorVenue(place);
    const builtIn=!!fixedFurniture[place]||(extended&&!indoor);
    const room=place.startsWith('house:')&&window.KkulInteriors?.layout(place.slice(6));
    const objectRows=builtIn?[]:spots[place]||[['cup','주인의 찻잔',room?.cup??32,58,'tea'],['window','창가',46,32,'rain'],['books','책꽂이',105,23,'read']];
    const objects=(fixedFurniture[place]||[]).map(f=>({...f}));
    if(place==='cafe-room')Object.assign(objects.find(f=>f.id==='cafe-chair'),{companionSeat:{x:chairSeats[1].x,y:chairSeats[1].y},seat:chairSeats[0],seats:chairSeats});
    objects.push(...objectRows.map(([id,label,x,y,action])=>({id,label,x,y,action,kind:'object'})));
    if(extended)for(const f of terrainFeatures(place)){
      if(f.action){
        const door=f.dest&&portal(f.dest),smallHouse=f.who&&f.dest;
        objects.push({id:f.id,label:f.label||(f.who?names[f.who]+'네 집':''),x:smallHouse?door.outside.x:Math.round(f.x+f.width/2),y:smallHouse?door.outside.y-9:f.foot?Math.round((f.foot[1]+f.foot[3])/2):f.y,kind:'object',action:f.action,dest:f.dest,
          ...(door?{approach:door.outside,facing:'up'}:{}),...(f.seats.length?{seats:f.seats}:{})});
      }
    }
    if(window.KkulVillageCraft)objects.push(...KkulVillageCraft.spots(place,world,extended));
    if(place==='house:nabi'){
      const shelf=objects.findIndex(spot=>spot.id==='books');if(shelf>=0)objects.splice(shelf,1);
      objects.push({id:'oven',label:'나비의 벽돌 오븐',x:101,y:39,action:'bakery',kind:'object'});
      objects.push({id:'tray',label:'창가에 놓인 쿠키 판',x:66,y:51,action:'bakery',kind:'object'});
    }
    if(place==='house:miyu'){
      // her old standing mirror stands where the shelves would be
      const shelf=objects.findIndex(spot=>spot.id==='books');if(shelf>=0)objects.splice(shelf,1);
      objects.push({id:'mirror',label:'금 간 거울',x:97,y:56,action:'mirror',kind:'object'});
    }

    if(indoor)objects.push({id:'path',label:'문밖으로',x:96,y:104,approach:{x:96,y:104},facing:'down',action:'travel',dest:portal(place)?.exterior||'homes',kind:'object'});
    if(indoor&&place!=='cafe-room'){
      if(place==='home')for(const [id,f] of Object.entries(furniturePlan(placement,furniture)))objects.push({id,label:pieceNames[id],x:f.x,y:f.y-(id==='light'?22:id==='chair'?13:0),approach:walkPoint(place,f.x,f.y+5),action:id==='light'?'light':'decor',kind:'object'});
      else {
        const x=room?.chair??163;
        const seat={id:'chair',kind:'chair',x,y:76,facing:'down',approach:{x,y:83},pair:[{x,y:76}]};
        objects.push({id:'chair',label:'읽는 의자',x,y:62,approach:seat.approach,seat,seats:[seat],action:'sit',kind:'object'});
      }
    }
    const tiles=place==='shore'?[[117,88],[145,79],[166,96],[88,100],[140,103]]:
      indoor?[[102,82],[67,85],[119,95],[52,98],[157,98]]:
      place==='garden'?[[76,77],[45,82],[108,62],[162,72],[94,97],[30,100]]:
        [[86,79],[115,76],[63,88],[148,90],[48,68],[103,100],[165,72]];
    const neighbours=world.residents.filter(r=>r.place===place);
    const stations=extended&&!indoor?KkulIsland.stations(place):[],occupied=new Set();
    const npcs=neighbours.map((r,i)=>{
      if(place==='shore'&&extended&&r.shoreSpot)return {id:r.id,label:r.name,kind:'npc',...KkulIsland.stand(place,r.shoreSpot.x,r.shoreSpot.y)};
      if(place==='garden'&&extended){
        const station=gardenStations[r.gardenStation??(i%gardenStations.length)];
        return {id:r.id,label:r.name,kind:'npc',...station};
      }
      if(stations.length){
        const activity=r.activity||'';
        let index=stations.findIndex((s,i)=>!occupied.has(i)&&s[2].split(' ').some(word=>word&&activity.includes(word)));
        if(index<0)index=stations.findIndex((_,i)=>!occupied.has(i));
        if(index<0)index=i%stations.length;
        occupied.add(index);
        const [x,y,,facing]=stations[index];return {id:r.id,label:r.name,kind:'npc',...KkulIsland.stand(place,x,y),facing};
      }
      if(place==='cafe-room'){
        const [x,y,facing]=r.work==='cafe-tea'?[68,49,'down']:[[120,87,'left'],[165,88,'left'],[104,70,'right']][i%3];
        return {id:r.id,label:r.name,kind:'npc',x,y,facing};
      }
      const [x,y]=r.work==='cookie'&&r.id==='nabi'&&place==='house:nabi'?[120,82]:tiles[i%tiles.length];
      return {id:r.id,label:r.name,x,y:y+Math.floor(i/tiles.length)*6,kind:'npc'};
    });
    return {objects,npcs};
  }
  function walkFloor(place,x){
    return lanes.includes(place)?0:fixedFurniture[place]?47:76;
  }
  function walkPoint(place,x,y) {
    const outside=lanes.includes(place);
    if(outside)return KkulIsland.stand(place,x,y);
    x=Math.round(Math.min(181,Math.max(12,x)));
    return {x,y:Math.round(Math.max(walkFloor(place,x),Math.min(outside?outdoorHeight:108,y)))};
  }
  function footprints(place,placement){
    if(lanes.includes(place))return KkulIsland.features(place).flatMap(f=>f.foot?[f.foot]:[]);
    const boxes=(fixedFurniture[place]||[]).flatMap(f=>f.box?[f.box]:[]);
    // Only the backs of the armchairs block; the seats stay open so someone can sit down in them.
    if(place==='cafe-room')boxes.push(cafeTable,...KkulIsland.roomChairs['cafe-room'].map(c=>[c.x+2,c.y+4,c.x+22,c.y+10]));
    if(place==='home'){
      const {chair,light}=furniturePlan(placement);
      boxes.push([chair.x-8,chair.y-4,chair.x+8,chair.y],[light.x-3,light.y-3,light.x+3,light.y]);
    }
    return boxes;
  }
  function walkStep(place,from,x,y,placement){
    const indoor=!lanes.includes(place);
    if(!indoor)return KkulIsland.step(place,from,x,y);
    x=Math.max(indoor?12:0,Math.min(indoor?181:192,x));
    y=Math.max(walkFloor(place,x),Math.min(indoor?108:outdoorHeight,y));
    const blocked=(xx,yy)=>footprints(place,placement).some(r=>xx>r[0]&&xx<r[2]&&yy>r[1]&&yy<r[3]);
    if(!blocked(x,y)||blocked(from.x,from.y))return {x,y};
    if(!blocked(x,from.y))return {x,y:from.y};
    if(!blocked(from.x,y))return {x:from.x,y};
    return from;
  }
  function walkRoute(place,start,end,placement) {
    if(lanes.includes(place))return KkulIsland.path(place,start,end);
    const obstacles=footprints(place,placement);
    const inside=(p,r)=>p.x>r[0]&&p.x<r[2]&&p.y>r[1]&&p.y<r[3];
    const legal=p=>!obstacles.some(r=>inside(p,r));
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const corners=r=>[[r[0]-1,r[1]-1],[r[2]+1,r[1]-1],[r[0]-1,r[3]+1],[r[2]+1,r[3]+1]]
      .map(([x,y])=>walkPoint(place,x,y)).filter(legal);
    let goal=walkPoint(place,end.x,end.y);
    for(const r of obstacles)if(inside(goal,r)){
      const candidates=[[r[0]-1,goal.y],[r[2]+1,goal.y],[goal.x,r[1]-1],[goal.x,r[3]+1]]
        .map(([x,y])=>walkPoint(place,x,y)).filter(legal);
      goal=candidates.sort((a,b)=>distance(a,goal)-distance(b,goal))[0]||start;
    }
    function clear(a,b){
      // Clip each segment against the open footprint. Sampling in 2 px steps
      // misses grazing corners on diagonals. Starting inside moved furniture
      // is permitted: a straight segment can leave a convex rectangle only once.
      return obstacles.every(r=>{
        if(inside(a,r))return true;
        let entry=0,exit=1;
        for(const [v,end,low,high] of [[a.x,b.x,r[0],r[2]],[a.y,b.y,r[1],r[3]]]){
          const d=end-v;
          if(!d){if(v<=low||v>=high)return true;continue;}
          const lo=(low-v)/d,hi=(high-v)/d;
          entry=Math.max(entry,Math.min(lo,hi));exit=Math.min(exit,Math.max(lo,hi));
          if(entry>=exit)return true;
        }
        return false;
      });
    }
    if(clear(start,goal))return [goal];
    const nodes=[start,goal,...obstacles.flatMap(corners)],cost=nodes.map(()=>Infinity),parent=[],seen=new Set();
    cost[0]=0;
    while(true){
      let from=-1;
      for(let n=0;n<nodes.length;n++)if(!seen.has(n)&&Number.isFinite(cost[n])&&(from<0||cost[n]<cost[from]))from=n;
      if(from<0)return [];
      if(from===1)break;
      seen.add(from);
      for(let n=1;n<nodes.length;n++)if(!seen.has(n)){
        const total=cost[from]+distance(nodes[from],nodes[n]);
        if(total<cost[n]&&clear(nodes[from],nodes[n])){cost[n]=total;parent[n]=from;}
      }
    }
    const route=[];
    for(let n=1;n!==0;n=parent[n])route.unshift(nodes[n]);
    return route;
  }
  function walkingResident(f,place,options,world) {
    if(options.engaged?.id===f.id)return {...f,x:options.engaged.x,y:options.engaged.y,faceLeft:options.engaged.faceLeft};
    if(f.station==='water'||f.station==='bench')return f;
    if(!options.live||!Number.isFinite(options.wanderSeconds)||world.quiet||f.person.resting||f.person.work)return f;
    const i=ids.indexOf(f.id), cycle=21+(i%5), t=(options.wanderSeconds+i*4.7)%cycle;
    const out=2.4, wait=8.5, leg=t<out?t/out:t<wait?1:t<wait+out?1-(t-wait)/out:0;
    const fraction=leg*leg*(3-2*leg);
    const dx=(i%2===0?1:-1)*(i%3===1?3:7+i%5),dy=i%3===1?-8:i%3===0?4:-2;
    const target=walkPoint(place,f.x+dx,f.y+dy);
    if(lanes.includes(place)&&!KkulIsland.clearWalk(place,f,target))return f;
    const barrier=footprints(place,options.placement);
    // A social stroll stays inside the same safe patch of ground.
    if(barrier.some(r=>Math.max(f.x,target.x)>r[0]&&Math.min(f.x,target.x)<r[2]&&Math.max(f.y,target.y)>r[1]&&Math.min(f.y,target.y)<r[3]))return f;
    const moving=t<out||(t>=wait&&t<wait+out);
    const sign=t<wait?1:-1,vx=(target.x-f.x)*sign,vy=(target.y-f.y)*sign;
    const facing=t>=wait+out?'down':Math.abs(vx)>=Math.abs(vy)?(vx<0?'left':'right'):(vy<0?'up':'down');
    return {...f,x:f.x+(target.x-f.x)*fraction,y:f.y+(target.y-f.y)*fraction,
      stride:moving?Math.floor(t*6)%4:-1,facing,faceLeft:facing==='left'};
  }
  function homeTools(p,quilt){
    // A freestanding wardrobe, a blue wash bowl and the quilt at the foot of the bed.
    p.r('#705e50',77,20,29,43);p.r('#c69d71',79,20,25,41);
    p.r('#ead2a1',78,18,28,4);p.r('#8d6f50',91,24,1,35);
    p.r('#b89065',81,25,8,28);p.r('#b89065',95,25,7,28);
    p.r('#efe0ad',88,38,2,4);p.r('#efe0ad',94,38,2,4);
    p.oval('#807968',20,54,25,8);p.oval('#b9d4cd',20,51,25,8);p.oval('#8caeae',23,52,19,4);
    p.r('#d9bc89',43,49,3,6);p.r('#d9bc89',40,48,5,2);
    p.r('#7d6559',58,51,16,14);p.r('#bd9774',58,51,16,3);p.r('#665b56',60,55,12,7);p.r('#d4a57a',62,59,8,2);
    p.r('#886e58',121,43,4,25);p.r('#b49573',119,41,8,4);
    p.poly('#8b725e',[122,53,137,44,175,56,162,70,122,62]);
    p.poly('#e5d7b7',[123,51,137,44,175,54,161,65,123,58]);
    p.oval('#fbecd0',127,46,19,7);p.poly(({sage:'#93aa96',berry:'#bd8f98',sky:'#88a7bd'})[quilt]||'#93aa96',[142,47,176,55,162,67,130,57]);
    for(let i=0;i<4;i++)p.line('#bdc8ac',141+i*7,49+i*2,136+i*7,55+i*2);
    p.r('#9a795e',159,64,4,9);p.r('#b99a76',173,54,3,9);
  }
  function actionProps(p,action,x,y,frame,giftType) {
    if(action==='ensemble'){
      p.oval('#75695577',x-5,y+1,21,5);p.r('#96745a',x-5,y-5,21,6);
      for(let i=0;i<5;i++){p.r(i===(frame%5)?'#edd1a0':'#c9a579',x-4+i*4,y-6,3,6-i%2);}
      p.line('#785e50',x+12,y-11+(frame%2),x+5,y-6);p.oval('#c59270',x+4,y-7,3,3);
    }else if(action==='picnic'){
      mug(p,x-10,y-3,'#90b2a3');p.oval('#97785d',x+3,y-2,15,5);p.oval('#d4ab77',x+5,y-3,10,3);
      jar(p,x+19,y-8);
    }else if(action==='wash'){
      p.oval('#b9dcda',x-8,y-4,17,5);
      for(let i=0;i<3;i++){p.r('#e3f3dc',x-8+i*7,y-11-(frame+i)%3,2,2);}
    }else if(action==='rain'){
      for(let i=0;i<5;i++)p.line('#b9d6d3',x-16+i*7,y-25+(frame+i)%4,x-18+i*7,y-19+(frame+i)%4);
    }else if(action==='cook'){
      p.oval('#937d66',x-2,y+2,29,5);
      p.oval('#88978b',x,y-2,19,6);for(const dx of [2,8,13])p.oval('#d1a16e',x+dx,y-3,5,4);
      p.r('#f6e7c7',x+3,y-7-(frame%2));p.r('#f6e7c7',x+5,y-9-(frame%2));
    } else if(action==='read')openBook(p,x,y-5);
    else if(action==='eat'){
      const hand=y-12-(frame%5===1?2:0);
      p.oval('#987e63',x-5,y-3,12,4);p.oval('#dbbf98',x-4,y-4,10,3);
      window.KkulThings?.drawItem(p.ctx,giftType,x-4,hand);
    }
    else if(action==='fish'){p.line(wood,x-1,y-6,x-13,y-21);p.line('#dbd9b2',x-13,y-21,x-20,y-1);p.r('#dc947c',x-21,y-1,3,2);}
    else if(action==='gift'){
      const hand=x+Math.min(frame%8,5)-2;
      if(window.KkulThings?.pictured(giftType))KkulThings.drawItem(p.ctx,giftType,hand,y-12);
      else if(window.KkulVillageCraft?.labels[giftType])KkulVillageCraft.drawItem(p.ctx,giftType,hand,y-11);
      else if(giftType==='cookie'||giftType==='paw-cookie'){p.oval('#d5a879',hand,y-9,9,6);p.r('#9e7054',hand+3,y-7,2);}
      else if(['daisy','violet','poppy'].includes(giftType))flower(p,hand+2,y-11,giftType);
      else{p.poly('#deb4ad',[hand,y-6,hand+2,y-11,hand+6,y-12,hand+9,y-9,hand+7,y-5]);p.line('#bb8d87',hand+5,y-10,hand+4,y-6);}
    }
    else if(action==='photo'){p.r('#7e8d83',x,y-9,10,6);p.r('#bfa78b',x+2,y-11,4,2);p.oval('#d9cdad',x+4,y-8,4,4);p.r('#586973',x+5,y-7,2,2);}
    else if(action==='plant'||action==='pick'){flower(p,x,y-6,action==='pick'?'violet':'bud');}
    else if(action==='stars'){for(const [a,b] of [[2,6],[9,2],[15,5]]){p.r('#e6d7a4',x+a,y-31+b,2);}}
  }
  function lifeProp(p,person,x,y) {
    if(!person)return;
    const text=person.activity;
    if(/책|종이 사이|수첩|책갈피/.test(text))openBook(p,x,y-4);
    else if(/바질|화분|모종/.test(text))pot(p,x,y-2,'bud');
    else if(/유리|병|이슬/.test(text))jar(p,x,y-3);
    else if(/쿠키|과자|반죽/.test(text)){p.oval('#9b9d88',x,y-2,12,4);p.oval('#d3a371',x+2,y-4,6,4);}
    else if(/차|찻/.test(text))mug(p,x,y-2,'#84a697');
    else if(/배|손수건|천/.test(text))p.poly('#e7d0aa',[x,y-3,x+5,y-1,x+11,y-3,x+8,y+1,x+3,y+1]);
    else if(/돌|모자|도토리/.test(text)){p.oval('#998d78',x,y-1,4,3);p.oval('#aa9b81',x+5,y,3,2);}
  }
  const branchTips={square:[[16,33],[29,43]],garden:[[166,38],[177,29]],forest:[[43,42],[146,35]],cafe:[[153,34],[16,31]],shore:[[165,35]],lake:[[155,36]],hill:[[29,43]]};
  /* Where the little living things of an island tile belong. The terrain is read once per place
     (it never changes) and the spots are thinned per scene by that scene's props, so a glint never
     lands on a boat nor a tuft of sway under a tree. Nothing here runs per frame. */
  const lifeMemo=new Map();
  function lifeSpots(place){
    let memo=lifeMemo.get(place);
    if(memo)return memo;
    const I=window.KkulIsland,T=I?.kinds,D=outdoorHeight;
    memo={glints:[],foam:[],grass:[],fire:[],splash:[]};
    lifeMemo.set(place,memo);
    if(!T)return memo;
    const map=I.terrain(place),r=rng(4099+Math.max(0,lanes.indexOf(place))*131);
    const at=(x,y)=>x<0||y<0||x>=W||y>=D?-1:map[y*W+x];
    const wet=k=>k===T.water||k===T.deep||k===T.sea;
    const green=k=>k===T.grass||k===T.light||k===T.tall;
    const hard=k=>k===T.pave||k===T.road||k===T.flag||k===T.trail;
    // One jittered probe set per cell keeps the spots spread out instead of clumped.
    const scatter=(cw,ch,tries,ok,keep)=>{
      for(let cy=0;cy<D;cy+=ch)for(let cx=0;cx<W;cx+=cw)for(let k=0;k<tries;k++){
        const x=cx+r(cw),y=cy+r(ch);
        if(ok(x,y)){keep(x,y);break;}
      }
    };
    scatter(17,13,5,(x,y)=>wet(at(x,y))&&wet(at(x+1,y))&&wet(at(x+2,y))&&wet(at(x+1,y+1))&&wet(at(x+2,y+1)),
      (x,y)=>memo.glints.push({x,y,o:r(18)}));
    // The foam line is chained pixel to pixel so a lighter dash can travel along it.
    const foam=[];
    for(let i=0;i<map.length;i++)if(map[i]===T.foam)foam.push(i);
    if(foam.length){
      const left=new Set(foam);let cur=foam[0];
      while(left.size){
        left.delete(cur);
        const cx=cur%W,cy=Math.floor(cur/W);let next=-1;
        for(let d=1;d<=3&&next<0;d++)for(let dy=-d;dy<=d&&next<0;dy++)for(let dx=-d;dx<=d;dx++){
          const j=(cy+dy)*W+cx+dx;
          if(cx+dx>=0&&cx+dx<W&&left.has(j)){next=j;break;}
        }
        if(next<0){next=left.values().next().value;}
        if(next===undefined)break;
        memo.foam.push([cx,cy]);
        cur=next;
      }
    }
    scatter(24,24,4,(x,y)=>green(at(x,y))&&green(at(x+2,y))&&green(at(x+1,y+2))&&r(3)>0,(x,y)=>memo.grass.push({x,y}));
    let waterNear=false;
    for(let i=0;i<map.length&&!waterNear;i+=97)waterNear=wet(map[i]);
    scatter(44,44,6,(x,y)=>green(at(x,y))&&(!waterNear||[-18,0,18].some(dx=>[-18,0,18].some(dy=>wet(at(x+dx,y+dy))))),(x,y)=>memo.fire.push({x,y}));
    scatter(32,32,5,(x,y)=>hard(at(x,y))&&hard(at(x+3,y))||wet(at(x,y))&&wet(at(x+3,y))&&wet(at(x+1,y+1)),(x,y)=>memo.splash.push({x,y,water:wet(at(x,y))}));
    return memo;
  }
  // Smoke leaves a chimney only where the sprite has one: a block 5 to 11 pixels wide that keeps the same width
  // over several of the first rows (a pointed roof widens at every row). It is found in the sprite itself, so it
  // follows whatever roof the house was drawn with.
  function chimneyTop(f){
    try{
      const w=f.sprite.width,rows=Math.min(f.sprite.height,10),d=f.sprite.getContext('2d').getImageData(0,0,w,rows).data;
      const runs=y=>{
        const out=[];let start=-1;
        for(let x=0;x<=w;x++){
          const on=x<w&&d[(y*w+x)*4+3]>0;
          if(on&&start<0)start=x;
          else if(!on&&start>=0){out.push([start,x-start]);start=-1;}
        }
        return out;
      };
      const table=Array.from({length:rows},(_,y)=>runs(y));
      for(let y=0;y<Math.min(rows,5);y++){
        for(const [x,run] of table[y]){
          if(run<5||run>11)continue;
          const same=k=>table[y+k]?.some(r=>r[0]===x&&r[1]===run);
          if(same(1)&&same(2))return [f.x+x+(run>>1),f.y+y];
        }
      }
    }catch(_){}
    return null;
  }
  // Reading a sprite back costs a few milliseconds, so what a roof turned out to need is remembered per house and season.
  const roofMemo=new Map();
  function houseChimney(sprite,prop,place,season){
    const key=[place,prop.key,prop.x,prop.y,prop.width,prop.height,season,window.KkulVillageArt?.revision||0].join('|');
    let plan=roofMemo.get(key);
    if(!plan){
      const found=chimneyTop({sprite,x:prop.x,y:prop.y});
      plan=found?{found}:prop.key==='cottage'?{bake:bakeChimney(sprite,prop,season,true)}:{};
      if(roofMemo.size>200)roofMemo.clear();
      roofMemo.set(key,plan);
      return plan.found||plan.bake?.at||null;
    }
    if(plan.found)return plan.found;
    if(plan.bake){bakeChimney(sprite,prop,season,false,plan.bake);return plan.bake.at;}
    return null;
  }
  // A small brick chimney on the right slope of a roof that has none, found from the sprite's own outline.
  function bakeChimney(sprite,prop,season,measure,plan){
    try{
      const w=sprite.width,h=sprite.height,c=sprite.getContext('2d');
      if(plan){
        const {bx,y0,base}=plan;
        c.save();c.setTransform(1,0,0,1,0,0);
        c.fillStyle='#5b3a38';c.fillRect(bx-1,y0,7,base-y0+2);
        c.fillStyle='#a45f4f';c.fillRect(bx,y0+2,5,base-y0);
        c.fillStyle='#c98470';c.fillRect(bx,y0+2,1,base-y0);
        c.fillStyle='#6f4543';c.fillRect(bx-1,y0,7,2);
        c.fillStyle=season==='겨울'?'#f2f6f3':'#8a5a52';c.fillRect(bx-1,y0,7,1);
        c.restore();
        return plan.at;
      }
      const d=c.getImageData(0,0,w,h).data;
      const top=x=>{for(let y=0;y<h;y++)if(d[(y*w+x)*4+3]>0)return y;return -1;};
      let right=-1,apex=-1;
      for(let y=0;y<h&&apex<0;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>0){apex=y;break;}
      if(apex<0)return null;
      const row=Math.min(h-1,apex+9);
      for(let x=w-1;x>=0;x--)if(d[(row*w+x)*4+3]>0){right=x;break;}
      if(right<12)return null;
      const bx=right-8,tops=[0,1,2,3,4].map(i=>top(bx+i)),base=Math.max(...tops),peak=Math.min(...tops.filter(t=>t>=0));
      const y0=peak-5;
      if(y0<0)return null;
      const made={bx,y0,base,at:[prop.x+bx+2,prop.y+y0]};
      return bakeChimney(sprite,prop,season,false,made),made;
    }catch(_){return null;}
  }
  // The scene's own list: the memo minus whatever a prop stands on, plus the things that hang on props.
  function lifeFor(place,props){
    const base=lifeSpots(place);
    const free=(x,w=3)=>!props.some(f=>x.x+w>f.x-1&&x.x<f.x+f.width+1&&x.y+2>f.y&&x.y<f.y+f.height);
    const tips=[],chimneys=[];
    for(const f of props){
      if(f.key==='oak'){tips.push([f.x+Math.round(f.width*.14),f.y+Math.round(f.height*.3)],[f.x+Math.round(f.width*.86),f.y+Math.round(f.height*.3)]);}
      else if(f.key==='fir'){tips.push([f.x+Math.round(f.width*.2),f.y+Math.round(f.height*.55)]);}
      else if(f.chimney)chimneys.push([f.chimney[0],f.chimney[1],f.depth]);
    }
    return {glints:base.glints.filter(g=>free(g)),foam:base.foam.filter(([x,y])=>free({x,y},1)),grass:base.grass.filter(g=>free(g)),
      fire:base.fire.filter(g=>free(g)),splash:base.splash.filter(g=>free(g)),tips:tips.slice(0,8),chimneys,
      foamRuns:Math.max(1,Math.ceil(base.foam.length/70))};
  }
  // Water pixels: a few short dashes blink on and a lighter dash travels along the foam. Steps of one pixel, no fades.
  function livingWater(p,life,t){
    for(const g of life.glints){
      const ph=(t+g.o)%18;
      if(ph>7)continue;
      if(ph<2)p.r('#b5dbd3',g.x+1,g.y,2);
      else if(ph<5){p.r('#d3ebe4',g.x,g.y,3);p.r('#73b1a9',g.x+1,g.y+1,2);}
      else p.r('#b5dbd3',g.x,g.y,2);
    }
    const n=life.foam.length;
    if(n>4){
      const gap=Math.floor(n/life.foamRuns);
      for(let k=0;k<life.foamRuns;k++){
        const at=(Math.floor(t/2)+k*gap)%n;
        for(let s=0;s<3;s++){const [x,y]=life.foam[(at+s)%n];p.r(s===1?'#ffffff':'#f6faf3',x,y);}
      }
    }
  }
  // A few blades lean over now and then, only where the terrain really is grass.
  function grassSway(p,life,t,season){
    // Green blades flicking on a white patch read as a glitch, so the grass holds still under snow.
    if(season==='겨울')return;
    life.grass.forEach((g,j)=>{
      const n=(t+j*4)%27;
      if(n>=8)return;
      const tilt=n<4?0:1;
      p.r('#779276',g.x+tilt,g.y+1,1,2);p.r('#a3b58b',g.x+tilt+1,g.y);
    });
  }
  // Smoke is opaque pale pixels that thin out into a checker, so it has no soft edge.
  function chimneySmoke(p,life,t,ctx,props){
    for(const [cx,cy,depth] of life.chimneys){
      // Four puffs a chimney, six pixels apart so each stays a puff and does not smear into a column.
      for(let i=0;i<4;i++){
        const age=(Math.floor(t/2)+i*6+cx)%24;
        const x=cx+Math.round(Math.sin((age+cx)/5)*1.5)+Math.floor(age/8),y=cy-2-age;
        // Each puff has a cool shade under it so it still reads against snow or a pale roof.
        if(age<6){p.r('#eeeae2',x,y,3,2);p.r('#bdc0bd',x+1,y+2,2);}
        else if(age<14){p.r('#e6e2d9',x-1,y,4,3);p.r('#f4f1ea',x,y-1,2);p.r('#bdc0bd',x,y+3,3);}
        else for(let dy=0;dy<4;dy++)for(let dx=0;dx<5;dx++)if((dx+dy)%2===0)p.r('#cdd0cc',x-1+dx,y-1+dy);
      }
      // Smoke belongs behind whatever stands in front of the house: lay those props back over the column.
      if(ctx&&props&&Number.isFinite(depth))for(const f of props){
        if(f.depth<=depth||!f.sprite||f.x>cx+10||f.x+f.width<cx-8||f.y>cy||f.y+f.height<cy-30)continue;
        ctx.drawImage(f.sprite,f.x,f.y,f.width,f.height);
      }
    }
  }
  const driftColors={leaf:['#c98a52','#b8793f','#d6a04a','#a9683a'],petal:['#ec8fa0','#f4aab8','#f9c4cd']};
  function drifters(p,world,t,place,height){
    const {season,weather}=world,kind=season==='가을'?'leaf':season==='봄'?'petal':'';
    if(!kind||weather==='눈'||weather==='비'||weather==='안개')return;
    // Leaves and petals travel over the whole island and each tile shows the ones inside it, so a leaf
    // crosses a seam from one tile to the next instead of wrapping inside its own tile.
    const I=window.KkulIsland,o=I?.origin?.[place]||{x:0,y:0},IW=I?.rows?I.rows[0].length*W:W,IH=I?.rows?I.rows.length*(I.height||height):height;
    const r=rng(world.day*7+3),colors=driftColors[kind],count=I?.rows?7*I.rows.flat().length:7;
    for(let i=0;i<count;i++){
      const sx=r(IW),sy=r(IH),speed=r(3);
      const gx=mod(sx+Math.round(Math.sin((t+i*11)/(kind==='leaf'?12:16))*5)+Math.floor(t*(.18+speed*.07)),IW);
      const gy=mod(sy+Math.floor(t*(.3+speed*.08)),IH),c=colors[i%colors.length];
      const x=gx-o.x,y=gy-o.y;
      if(x<-3||x>W||y<-3||y>height)continue;
      if(kind==='leaf'){
        if((t+i)%4<2){p.r(c,x,y,2,1);p.r('#8c5a34',x+2,y);}
        else{p.r(c,x,y,1,2);p.r('#8c5a34',x,y+2);}
      }else{
        // A deeper pink pixel under each petal keeps it readable against pale grass.
        p.r(c,x,y,2,1);p.r('#c9687d',x+1,y+1);if((t+i)%6<3)p.r('#fff4f2',x,y);
      }
    }
  }
  function butterfly(p,world,t,place,height){
    const hour=world.life?.hour??world.hour??12;
    if(!['봄','여름'].includes(world.season)||world.weather!=='맑음'||hour<10||hour>=17)return;
    const r=rng(world.day*5+Math.max(0,lanes.indexOf(place))*17+11),a=r(628)/100,b=r(628)/100,c=['#f1c76c','#f0a39b','#b9c8f2','#fbf2c8'][r(4)];
    const x=Math.round(96+Math.sin(t/31+a)*72+Math.sin(t/7+b)*3),y=Math.round(height/2+Math.sin(t/23+b)*height*.36+Math.sin(t/5));
    if(t%2){p.r(c,x-2,y-1,2,2);p.r(c,x+1,y-1,2,2);p.r('#6b5a57',x,y-1,1,3);}
    else{p.r(c,x-1,y,1,2);p.r(c,x+1,y,1,2);p.r('#6b5a57',x,y-1,1,3);}
  }
  // Who has a speech bubble or a tap mark over their head. The page owns those, so they are read from it, a few times a second.
  let crowdAt=0,crowdIds=new Set();
  function crowded(options){
    const now=Date.now();
    if(now-crowdAt>140){
      crowdAt=now;crowdIds=new Set();
      if(typeof document!=='undefined'&&document.querySelectorAll){
        try{
          for(const b of document.querySelectorAll('.vs-bubble:not([hidden])'))if(b.dataset.speaker)crowdIds.add(b.dataset.speaker);
          const t=document.querySelector('.vv-reach');if(t?.dataset.target)crowdIds.add(t.dataset.target);
          // A heart or note the page pops over a head replaces the idle mark, so the two never double up.
          for(const b of document.querySelectorAll('.vv-pop[data-who]'))crowdIds.add(b.dataset.who);
        }catch(_){}
      }
    }
    return crowdIds;
  }
  function weatherOver(p,world,frame,place,height=H,life=null){
    const {weather,quiet,season,slot}=world;
    const rad=rng(world.day+Math.max(0,lanes.indexOf(place))*19);
    if(weather==='안개'){
      p.oval('#ecf0df33',-24,39,167,9);p.oval('#ecf0df33',81,51,144,7);
    }else if(weather==='비'||weather==='눈'){
      const snow=weather==='눈',count=Math.round((quiet?(snow?30:6):snow?64:20)*height/H);
      for(let i=0;i<count;i++){
        const sx=rad(W),sy=rad(height),phase=frame+i*7;
        const x=mod(sx+(snow?Math.round(Math.sin(phase/9)*3):0),W);
        const y=mod(sy+Math.floor(frame*(snow?(i%3?.8:1.25):2.8)),height);
        if(snow){
          // Flakes are two pixels wide or more, white over a faint cool shadow, so they show on pale ground.
          const big=i%3===0,size=big?3:2;
          p.r('#7f93a455',x,y+1,size,size);
          p.r(big?'#ffffff':'#f7f9f4',x,y,size,size);
          if(big){p.r('#ffffff',x-1,y+1,1,1);p.r('#ffffff',x+size,y+1,1,1);}
        }
        else p.line('#d5e3db92',x,y,x-1,y+3);
      }
      if(!snow&&!quiet&&frame>0){
        if(life){
          // On a real island tile the splashes land on paving, road and water, a few at a time.
          life.splash.slice(0,6).forEach((s,j)=>{
            const n=(frame+j*5)%21;
            if(n<4)p.r(s.water?'#d9ece6':'#bdc9b1',s.x-n,s.y,2+n*2);
            if(n<4&&n>0)p.r(s.water?'#a5cfc7':'#cad1b8',s.x-n+1,s.y+1,2);
          });
        }else{
          const n=frame%21;
          if(n<4){p.r('#bdc9b1',77-n,99,2+n);p.r('#cad1b8',76,100,2);}
        }
      }
    }
    if(quiet||frame===0)return;
    if(weather==='바람'){
      for(const [x,y] of life?life.tips:branchTips[place]||[]){
        const tilt=(frame+x)%20<9?1:0;
        p.r(season==='가을'?'#ae8f68':'#879d82',x+tilt,y,2,1);p.r('#a3ab85',x-1+tilt,y-1,2,1);
      }
      const n=frame%38;
      if(n<24){
        const x=41+n*3,y=40+Math.round(Math.sin(n/5)*3)+Math.floor(n/3);
        p.r(season==='가을'?'#ae8664':'#91a080',x,y,3,1);p.r('#b0aa84',x+2,y-1,2,1);
      }
    }
    if(season==='여름'&&slot==='evening'&&['맑음','구름'].includes(weather)&&(life||['lake','forest','shore'].includes(place))){
      // On the island the fireflies hover over grass, near the water where there is any.
      for(const {x:sx,y:sy} of life?life.fire.slice(0,5):[[49,70],[128,58],[157,74]].map(([x,y])=>({x,y}))){
        const t=(frame+sx)%53;
        if(t>22)continue;
        const x=sx+Math.round(Math.sin(t/8)*2),y=sy-Math.floor(t/7);
        if(t>6&&t<16)p.oval('#ebe6a035',x-1,y-1,3,3);
        p.r(t>5&&t<17?'#eee4a3':'#bbc394',x,y);
      }
    }
  }
  const pairedActions=new Set(['sit','hug','wave','gift','tea','photo','walk','read','rain','loaf','stars','fish','cook','listen','ensemble']);
  function staging(world,place,options={}){
    const {action='idle',resident,party=[],position={x:57,y:101}}=options;
    if(window.MorningWalk && options.greetingActors){
      const figures=options.greetingActors.map(f=>{
        const resident=world.residents.find(r=>r.id===f.id);
        return {...f,person:{...resident,work:null,resting:false,life:{emotion:f.emotion||'calm',gesture:f.poseGesture||'still'}}};
      });
      return {at:position,figures,group:false,shared:[]};
    }
    const site=layout(world,place,options.furniture,options.placement,!!options.live||options.tileHeight===outdoorHeight);
    const companion=world.residents.find(r=>r.id===resident);
    const group=(action==='picnic'||action==='photo')&&party.length>=2;
    const walkingFree=action==='walk'&&options.live&&options.escort&&!options.escort.released;
    const shared=group?party.slice(0,2):pairedActions.has(action)&&companion&&!walkingFree?[resident]:[];
    const at=options.live?position:group?{x:72,y:92}:action==='photo'?{x:87,y:90}:position;
    let figures=options.live&&window.KkulSocial?KkulSocial.figures(world,place,options,site.npcs):site.npcs.map(spot=>{
      const f=walkingResident({...spot,person:world.residents.find(r=>r.id===spot.id)},place,options,world);
      return f;
    });
    const joint=options.live&&options.joint?.place===place?options.joint:null;
    if(joint){
      const participants=joint.people.slice(1),ids=participants.map(f=>f.id);
      figures=figures.filter(f=>!ids.includes(f.id));
      const guests=participants.map(f=>{
        const person=world.residents.find(r=>r.id===f.id);
        return {kind:'npc',id:f.id,x:f.x,y:f.y,facing:f.facing,stride:f.stride,faceLeft:f.facing==='left',travelling:true,label:person.name,person};
      });
      return {figures:figures.concat(guests),at,group:ids.length>1,companion,shared:ids};
    }
    // The companion can straddle two cached outdoor tiles. Remove their
    // scheduled sprite from both, and clip the same walking pose to each tile.
    const escort=options.live&&options.escort;
    if(escort){
      figures=figures.filter(f=>f.id!==escort.id);
      if(escort.x>=-18&&escort.x<=W+18&&!shared.includes(escort.id)){
        const person=world.residents.find(r=>r.id===escort.id);
        if(person)figures.push({...escort,kind:'npc',person,label:person.name,travelling:!escort.released});
      }
    }
    if(!shared.length)return {figures,at,group,companion,shared};
    figures=figures.filter(f=>!shared.includes(f.id));
    // The photographer frames the invited residents. In the live scene, other
    // neighbours remain visible around the edge when the gathering takes their usual seat.
    if(action==='photo'&&!options.live)figures=[];
    const guests=shared.map((id,i)=>{
      const person=world.residents.find(r=>r.id===id),gap=action==='hug'?17:29;
      if(escort&&id===escort.id&&!group)
        return {...escort,kind:'npc',person,label:person.name,travelling:!escort.released};
      const side=at.x<40?1:at.x>150?-1:options.direction===-1?-1:1;
      return {kind:'npc',id,label:person.name,person,x:group?104+i*30:at.x+side*gap,y:group?83+i*8:at.y-1};
    });
    return {figures:figures.concat(guests),at,group,companion,shared};
  }
  const surfaces=new WeakMap();
  function surface(){const el=document.createElement('canvas');el.width=W;el.height=H;return el;}
  function draw(canvas,options={}) {
    if(!canvas?.getContext)return;
    const {world=snapshot(),place='square',frame=0}=options;
    const joint=options.live&&options.joint?.place===place?options.joint:null;
    const action=joint?(joint.weight>=.5?joint.kind:'idle'):(options.action||'idle');
    // The small exchange going on right now in a shared activity, and whose it is (see jointBeat in village-view.js).
    const beat=joint?.beat&&Date.now()<joint.beat.until?joint.beat:null;
    const height=lanes.includes(place)&&options.tileHeight===outdoorHeight?outdoorHeight:H;
    if(!surfaces.has(canvas)||options.ground&&surfaces.get(canvas).back!==options.ground)surfaces.set(canvas,{back:options.ground||surface(),scene:options.ground?canvas:surface(),key:null,props:[]});
    const cache=surfaces.get(canvas);
    const preview=!options.ground&&canvas.id==='porchScene'&&window.KkulDew?.hasView(place);
    const inside=indoorVenue(place);
    const houseId=place.startsWith('house:')?place.slice(6):null;
    const g=seasons[world.season]||seasons['봄'];
    const garden=Array.isArray(options.garden)?options.garden:(options.garden?.plots||[]);
    const placement=place==='home' ? furniturePlan(options.placement,options.furniture) : null;
    const baking=houseId==='nabi' && world.residents.some(r=>r.id==='nabi'&&r.place===place&&r.work==='cookie');
    const furnitureKey=placement&&Object.values(placement).map(f=>[f.x,f.y,f.dir,f.tone].join(',')).join('/');
    const key=[height,world.dayKey,world.slot,world.quiet,world.season,world.weather,world.life?.lightBand,world.event?.place,place,baking,options.gathered?.size||0,
      options.furniture,furnitureKey,place==='home'?JSON.stringify(options.orchard):'',options.lamp,options.quilt,(place==='home'||place==='garden')?(options.craft?.placed||[]).filter(p=>(p.area||'home')===place).map(p=>p.id+','+p.x+','+p.y).join('/'):null,garden.join(','),window.KkulThings?.stamp(place,options)||'',window.KkulVillageArt?.revision||0].join('|');
    if(cache.key!==key){
      if(!options.ground){
        const size=preview?2:1;
        if(cache.scene.width!==W*size){cache.scene.width=W*size;cache.scene.height=H*size;}
      }
      const p=pen(cache.back.getContext('2d'));
      if(inside){
        room(p,world,houseId,place==='home'?options.furniture:null,place==='home'?options.lamp:null,placement);
        if(place==='home')homeTools(p,options.quilt);
        if(houseId)window.KkulSocial?.drawShelf(p,houseId);
        if(houseId==='nabi')bakery(p,baking);
        if(houseId==='miyu')vanity(p);
      }
      else{
        sky(p,world);
        if(place==='garden')gardenScene(p,g,world,garden);
        else if(place==='shore')shore(p,g,world);
        else if(place==='hill')hill(p,g,world);
        else if(place==='cafe')tearoom(p,g,world);
        else if(place==='forest')forest(p,g);
        else if(place==='lake')lake(p,g);
        else square(p,g,world);
      }
      const ground=cache.back.getContext('2d'),artist=window.KkulVillageArt;
      if(height>H)artist?.paintIsland(ground,place,world);
      else artist?.paint?.(ground,{world,place,garden,placement,baking,orchard:options.orchard,quilt:options.quilt,lamp:options.lamp});
      if(height===H)window.KkulVillageCraft?.paint(ground,place,world,options);
      if(inside)window.KkulVillageLight?.fixtures(ground,place);
      const scenery=[...(artist?.props?.(place,world,garden,height>H?terrainFeatures(place):[])||[]),...(window.KkulVillageCraft?.props(place,world,options)||[]),...(window.KkulThings?.props(place,world,options)||[])];
      if(place==='home')scenery.push({x:133,y:73,width:45,height:21,depth:88,paint(ctx){
        const b=pen(ctx);
        b.oval('#a58e73',135,86,41,7);b.r('#806851',137,84,3,8);b.r('#806851',170,84,3,8);
        b.poly('#957658',[133,78,172,78,176,82,176,86,134,86]);b.r('#c7a77c',134,81,41,3);
        b.poly('#e1c698',[137,76,170,76,175,81,134,81]);b.r('#c2ab8c',139,77,13);
        openBook(b,140,74);b.r('#a27270',146,80,1,2);
        b.oval('#b6ac8d',161,78,11,4);b.oval('#e1cfa9',161,77,10,3);
        mug(b,163,73,'#a1b9a7');
      }});
      if(placement){
        if(!artist?.furniture?.(ground,'rug',placement.rug))furniturePiece(p,'rug',placement.rug);
        for(const id of ['chair','light']){
          const f=placement[id];
          scenery.push({x:f.x-19,y:f.y-38,width:39,height:44,depth:f.y-3,paint(brush){
            if(!artist?.furniture?.(brush,id,f))furniturePiece(pen(brush),id,f);
          }});
        }
      }
      scenery.sort((a,b)=>a.depth-b.depth);
      // Night depth is baked into the ground under the props, once per scene (see village-light.js).
      if(height>H&&!inside)window.KkulVillageLight?.grade?.(ground,{place,props:scenery,height,world});
      let detail=options.ground&&height>H?window.KkulDew?.detail(cache.back,place,world,scenery):null;
      if(preview){
        const poster=document.createElement('canvas');
        poster.width=W*2;poster.height=H*2;
        detail=poster.getContext('2d');detail.scale(2,2);
        window.KkulDew.postcard(detail,place,world);
        window.KkulVillageCraft?.paint(detail,place,world,options);
        detail.imageSmoothingEnabled=false;
      }
      cache.crisp=detail?.canvas||null;
      cache.props=scenery.map(prop=>{
        const sprite=document.createElement('canvas');
        const roof=height>H&&!inside&&(prop.key==='cottage'||prop.key==='teashop');
        const outlet=roof?window.KkulDew?.chimney(prop):undefined;
        // Legacy chimney detection expects a 1x sprite when an atlas fails to load.
        const density=detail&&prop.key&&(!roof||outlet!==undefined)?2:1;
        sprite.width=prop.width*density;sprite.height=prop.height*density;
        // Houses are read back to find or add a chimney, so they ask for a CPU backing.
        const brush=sprite.getContext('2d',prop.key==='cottage'||prop.key==='teashop'?{willReadFrequently:true}:undefined);brush.scale(density,density);brush.translate(-prop.x,-prop.y);prop.paint(brush);
        // New cottages have authored chimney positions, including chimney-free roofs.
        const chimney=roof?(outlet===undefined?houseChimney(sprite,prop,place,world.season):outlet):null;
        ground.drawImage(sprite,prop.x,prop.y,prop.width,prop.height);
        detail?.drawImage(sprite,prop.x,prop.y,prop.width,prop.height);
        return {...prop,sprite,chimney};
      });
      cache.life=height>H&&!inside?lifeFor(place,cache.props):null;
      // The lamp and window glow is baked with the scene; each frame only composites it.
      cache.light=window.KkulVillageLight?.bake({place,props:cache.props,inside,height,placement,lamp:options.lamp,world})||null;
      cache.key=key;
    }
    const ctx=cache.scene.getContext('2d'),p=pen(ctx);
    if(options.ground){
      ctx.setTransform(canvas.width/W,0,0,canvas.height/height,0,0);ctx.imageSmoothingEnabled=false;
      ctx.clearRect(0,0,W,height);
      // The evening tint multiplies the picture, so the ground goes under it instead of beside it.
      if(window.KkulVillageLight?.active(world))ctx.drawImage(cache.crisp||cache.back,0,0,W,height);
    }
    else if(preview){
      ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false;
      ctx.drawImage(cache.crisp,0,0,W,H);
    }else ctx.drawImage(cache.back,0,0);
    if(baking){
      for(let i=0;i<3;i++){
        const drift=(Math.floor(frame/3)+i)%4, x=61+i*7;
        p.r('#fbedd2bb',x,44-drift,1,2);p.r('#fbedd2bb',x+1,42-drift);
      }
    }
    // Ambient life of an island tile runs on the environment tick only, so it stops when the village is quiet or motion is reduced.
    const tick0=Number.isFinite(options.environmentFrame)&&!world.quiet?options.environmentFrame:0;
    const ambient=height>H&&!inside&&tick0>0&&cache.life;
    if(ambient){
      livingWater(p,cache.life,tick0);
      grassSway(p,cache.life,tick0,world.season);
      const cold=season=>season==='겨울'||season==='가을';
      if(cold(world.season)||world.slot==='evening'||world.weather==='비'||world.weather==='눈')chimneySmoke(p,cache.life,tick0,ctx,cache.props);
    }
    if(height>H){
      window.KkulOrchard?.drawBed(ctx,place,world,tick0,options);
      if(options.orchard?.pal!=='drop')window.KkulDew?.water(ctx,place,world,tick0);
    }
    const {at,figures,group,shared}=staging(world,place,options);
    if(group&&action==='picnic'){
      ctx.save();
      if(joint){
        const xs=joint.people.map(g=>g.x),cx=(Math.min(...xs)+Math.max(...xs))/2;
        ctx.translate(cx,joint.people.reduce((sum,g)=>sum+g.y,0)/xs.length);
        ctx.scale(Math.max(.72,(Math.max(...xs)-Math.min(...xs)+36)/94),1);
        ctx.translate(-98,-92);
      }
      p.poly('#b48376',[51,88,118,77,146,92,76,105]);
      p.poly('#e6c0a0',[54,88,118,79,142,92,77,102]);
      for(let i=0;i<8;i++)p.line('#cfac91',61+i*7,89-i,78+i*7,99-i);
      ctx.restore();
    }
    let lifted=false;
    function paintNPC(f){
      const {person,x,y}=f;
      const alongside=shared.includes(person.id);
      const tick=options.environmentFrame??frame;
      const phase=(tick+ids.indexOf(person.id)*7)%37;
      const blink=tick>0 && phase===9 && action!=='photo';
      const expressive=window.KkulVillageExpression,reply=person.id===options.moodResident&&!world.quiet?options.moodReply:'';
      const life=reply?{...person.life,emotion:reply,gesture:window.KkulRhythm?.gestures[reply]}:person.life;
      const mine=!!beat&&beat.who===person.id,glance=mine&&['look','peek'].includes(beat.name);
      // While something is shared the face is at rest and lights up on the resident's own beat, not all the time.
      const pose=blink||!f.travelling&&(world.quiet||person.resting)?'sleep':alongside||f.travelling?(alongside&&joint?.beats&&!(mine&&['point','sip'].includes(beat.name))?'awake':'happy'):(expressive?.pose(life?.emotion,person.id)||'awake');
      const px=Math.round(x),py=Math.round(y),movingTogether=alongside&&action==='walk'&&(!options.live||options.destination);
      ctx.save();ctx.translate(Math.round((x-px)*2)/2,Math.round((y-py)*2)/2);
      if(window.MorningWalk && options.greetingActors && f.distanceScale<1){
        ctx.translate(px,py);ctx.scale(f.distanceScale,f.distanceScale);ctx.translate(-px,-py);
      }
      p.oval(inside?'#7e473260':'#6b41335c',px-12,py-3,25,5);
      let bob=!world.quiet&&!person.resting&&frame>0&&phase>23&&phase<33?1:0;
      if(alongside && ['sit','hug','picnic','loaf'].includes(action))bob=2;
      if(movingTogether)bob=frame%2;
      if(mine&&beat.name==='peek'&&joint?.focus)bob+=1;
      const lean=alongside&&action==='hug'?Math.round((at.x>x?2:-2)*(joint?.weight??1)):0;
      const facePlayer=alongside&&action==='eat'||!joint&&alongside&&['tea','wave','listen','hug'].includes(action)||f.greeting==='wave';
      const atStation=(index)=>!alongside&&!f.greeting&&options.engaged?.id!==f.id&&f.station===gardenStations[index].station&&
        f.x===gardenStations[index].x&&f.y===gardenStations[index].y;
      const tending=atStation(0)&&life?.gesture==='watering';
      const atBench=atStation(5);
      const lookingAt=glance&&joint?.focus?joint.focus:at;
      const heading=facePlayer||glance?(lookingAt.x<x?'left':'right'):f.travelling?f.facing:movingTogether?options.facing:f.facing,gesture=f.greeting||(tending?'watering':life?.gesture);
      const huddled=gesture==='huddle'||gesture==='cold'||gesture==='nod'||gesture==='yawn';
      const seated=alongside?action:atBench||!f.travelling&&huddled?'sit':'idle';
      const motion={
        stride:f.stride??(movingTogether?frame%4:-1),facing:heading,faceLeft:heading==='left'||heading!=='right'&&f.faceLeft,
        action:seated==='wave'?'idle':seated,frame,breath:bob,quiet:world.quiet,seatWeight:joint&&alongside?joint.weight:undefined,
        seat:!!f.seat||alongside&&action==='sit'&&!!joint?.seat&&joint.weight>.12,
        fidget:!alongside&&!world.quiet&&Number.isFinite(options.wanderSeconds)&&tick>0&&(tick+ids.indexOf(person.id)*13)%103===8};
      const faceDrop=window.KkuljamCompanions.drawActor(ctx,person.id,x-16+lean,y-30,pose,motion);
      // Her eyes and pearls are laid back over the night after the light pass (KkuljamCompanions.drawGlow).
      if(person.id==='miyu'&&!lifted)glowQueue.push([ctx,person.id,x-16+lean,y-30,pose,motion]);
      if(!alongside&&!f.travelling&&life)expressive?.paint(ctx,{id:person.id,x:px+lean,y:py,faceDrop,emotion:life.emotion,
        gesture,frame:tick+ids.indexOf(person.id)*3,quiet:world.quiet||options.wanderSeconds===null,facing:heading,world});
      // Feelings you can see: a mark beside the head of someone idle, and cold-day breath. Never under a bubble or a tap mark.
      if(tick0>0&&!alongside&&!f.travelling&&life&&!person.resting&&!f.greeting&&(f.stride??-1)<0&&!tending&&options.engaged?.id!==person.id&&
        options.moodResident!==person.id&&!crowded().has(person.id)&&!options.noEmote?.includes?.(person.id)){
        const index=ids.indexOf(person.id),m=expressive?.moment?.(person.id,tick0,index,life.emotion);
        if(m)expressive.emote(ctx,{id:person.id,x:px+lean,y:py,kind:m.kind,age:m.age,facing:heading,faceDrop});
        else if(world.season==='겨울'&&pose!=='sleep')expressive?.breath?.(ctx,{id:person.id,x:px+lean,y:py,t:tick0+index*5,facing:heading,faceDrop});
      }
      if(alongside&&action==='water')expressive?.paint(ctx,{id:person.id,x:px,y:py,gesture:'watering',
        frame:tick+5,quiet:world.quiet||options.wanderSeconds===null,facing:x<joint.focus.x?'right':'left',world});
      if(alongside&&action==='eat'&&!joint?.tasting){
        const hand=x+(heading==='left'?-11:7),height=y-12-((frame+ids.indexOf(person.id))%5===3?4:0);
        window.KkulThings?.drawItem(ctx,options.giftType,hand,height-4);
        p.r('#e8cfad',hand+1,height+1,3,2);
      }
      if(tending){
        // A distinct long spout and a few falling drops read at two CSS pixels
        // per world pixel, even among the leaves and the raised bed's rim.
        const lift=tick%12<6?1:0, canX=px+6,canY=py-12-lift;
        p.r('#536e73',canX-1,canY,9,7);p.r('#86aeb0',canX,canY,7,5);
        p.r('#c9d3bc',canX,canY,6,1);p.r('#6c8e94',canX+1,canY+3,5,2);
        p.line('#506b72',canX+6,canY+4,canX+14,canY-1);
        p.line('#9cb9b6',canX+6,canY+3,canX+13,canY-2);
        p.r('#627d83',canX+13,canY-2,3,3);
        p.r('#a6d2cf',canX+17,canY+2+lift,1,2);p.r('#dbebe0',canX+18,canY+6+lift,1,2);
      }
      if(alongside&&action==='ensemble')expressive?.paint(ctx,{id:person.id,x:px,y:py,emotion:'amused',gesture:'sing',frame:tick,quiet:options.wanderSeconds===null,world});
      if(mine&&['peek','point','breathe'].includes(beat.name))expressive?.paint(ctx,{id:person.id,x:px,y:py,faceDrop,gesture:{peek:'ponder',point:'nod',breathe:'breathe'}[beat.name],
        frame:tick,facing:heading,quiet:world.quiet||options.wanderSeconds===null,world});
      if(alongside&&['tea','wave'].includes(action)&&(!joint||action==='wave'||mine&&beat.name==='sip'))expressive?.paint(ctx,{id:person.id,x:px,y:py,faceDrop,gesture:action,
        frame:tick+5,facing:heading,quiet:world.quiet||options.wanderSeconds===null,world});
      if(person.work==='cookie'&&!alongside&&!f.travelling&&gesture!=='cooking'){
        const hand=y-10+(frame%8<4?0:1);
        p.line('#ac815d',x-14,hand-3,x-4,hand+1);p.oval('#cd9a75',x-18,hand-6,7,5);
        p.oval('#93a99b',x-8,hand,7,5);p.r('#d9c9a4',x-3,hand+1,2,3);
      }
      if((!life||alongside&&action==='loaf') && (f.stride??-1)<0 && !world.quiet && action!=='picnic')lifeProp(p,person,px+7,py-3);
      ctx.restore();
    }
    const bedWeight=place!=='home'?0:joint?.kind==='sleep'?joint.weight:action==='sleep'?1:0;
    const playerOnBed=bedWeight>.5,playerAt=bedWeight?{x:at.x+(149-at.x)*bedWeight,y:at.y+(57-at.y)*bedWeight}:at;
    function paintPlayer(){
      const x=Math.round(playerAt.x),y=Math.round(playerAt.y);
      ctx.save();ctx.translate(Math.round((playerAt.x-x)*2)/2,Math.round((playerAt.y-y)*2)/2);
      if(!playerOnBed)p.oval('#6b41335a',x-11,y-3,22,5);
      // A resident who was asked to sit alone sits; the player who asked stays standing.
      const still=action==='idle'||(options.live&&action==='walk'&&!options.destination)||joint?.only==='peer';
      const moodPose=window.KkulVillageExpression?.pose(options.playerMood);
      // Bending down comes first (a lift below zero): the hand is still empty and the thing is still on the ground.
      const lifting=action==='gather',reaching=lifting&&(options.gatherLift??1)<0,lift=reaching?0:options.gatherLift??1;
      const pose=lifting?(lift<.6?'sit':'idle'):still?(!world.quiet&&frame%41===19||moodPose==='sleep'?'blink':moodPose==='happy'?'happy':'idle'):action;
      const facingFriend=shared.length&&['tea','wave','listen','hug'].includes(action)?figures.find(f=>f.id===shared[0]):null;
      const myBeat=beat?.who==='me'?beat.name:'';
      const playerFacing=playerOnBed?'down':joint?(joint.peer&&['look','peek'].includes(myBeat)?(joint.peer.x<x?'left':'right'):joint.player.facing):facingFriend?(facingFriend.x<x?'left':'right'):options.facing;
      const handGesture=action==='tea'||action==='wave';
      const stepping=joint&&joint.player.stride>=0;
      const playerPose=stepping?'move':handGesture?(action==='tea'?'sit':'idle'):pose;
      window.KkulAvatar?.draw(ctx,x-16,y-30+(lifting?Math.round((1-lift)*2):0),playerPose,{frame:stepping?joint.player.stride:frame,direction:options.direction,facing:playerFacing,outfit:options.pajamas?'pajamas':undefined});
      if(handGesture&&(!joint||action==='wave'||myBeat==='sip'))window.KkulVillageExpression?.paint(ctx,{id:'player',player:true,x,y,gesture:action,facing:playerFacing,
        frame:options.environmentFrame??frame,quiet:world.quiet||options.wanderSeconds===null,world});
      if(action==='water'&&joint?.focus)window.KkulVillageExpression?.paint(ctx,{id:'player',player:true,x,y,gesture:'watering',
        frame:options.environmentFrame??frame,quiet:world.quiet||options.wanderSeconds===null,facing:x<joint.focus.x?'right':'left',world});
      if(lifting&&!reaching){
        const hand=x+(options.direction<0?-9:6),height=y-5-Math.round(lift*12);
        (window.KkulThings||window.KkulVillageCraft)?.drawItem(ctx,options.giftType,hand-2,height-4);
        p.oval('#8a7666',hand,height,4,3);p.oval('#efcfac',hand,height,3,2);
      }
      // What the hand holds stays in it while walking, sitting or talking; it is put aside for a cup, a hug or sleep.
      if(options.held&&action!=='eat'&&joint?.kind!=='gift'&&!lifting&&!playerOnBed&&!['tea','hug','fish','cook','ensemble','picnic','gift','sleep','wash','pajamas'].includes(action)){
        const seated=joint&&joint.only!=='peer'&&joint.kind==='sit'&&joint.weight>.5;
        window.KkulThings?.drawHeld(ctx,options.held,x,y+(seated?5:0),playerFacing==='left'?-1:playerFacing==='right'?1:options.direction);
      }
      if(still&&tick0>0&&world.season==='겨울'&&!lifting&&!playerOnBed&&pose!=='blink'&&!options.destination)
        window.KkulVillageExpression?.breath?.(ctx,{id:'player',x,y,t:tick0,facing:playerFacing||options.facing});
      if(options.playerMood&&still)window.KkulVillageExpression?.paint(ctx,{id:'player',player:true,x,y,emotion:options.playerMood,
        frame:options.environmentFrame??frame,quiet:world.quiet||options.wanderSeconds===null,facing:options.facing,world});
      if(action==='sleep'){
        p.oval('#9bae97',x-13,y-9,26,10);p.line('#d1d5b8',x-10,y-7,x+11,y-5);
      }
      ctx.restore();
    }
    const actors=figures.map(f=>({y:f.y,paint:()=>paintNPC(f),figure:f}));
    window.KkulOrchard?.tracks(ctx,place,options,world,tick0,actors);
    const hidden=new Set();
    for(const prop of cache.props){
      const overlaps=f=>f.y<=prop.depth&&f.y>prop.y&&f.y-32<prop.y+prop.height&&f.x+16>=prop.x&&f.x-16<=prop.x+prop.width;
      let covers=false;
      if(options.player!==false&&overlaps(playerAt)){covers=true;hidden.add(playerAt);}
      for(const f of figures)if(overlaps(f)){covers=true;hidden.add(f);}
      if(covers)actors.push({y:prop.depth,paint:()=>ctx.drawImage(prop.sprite,prop.x,prop.y,prop.width,prop.height)});
    }
    if(options.player!==false)actors.push({y:playerAt.y,paint:paintPlayer,figure:playerAt});
    if(joint?.kind==='gift'&&joint.offer&&joint.peer){
      const giver=joint.player,taker=joint.peer,sign=taker.x>=giver.x?1:-1;
      // One object travels between the two paws. Cancelling a reach reverses this motion;
      // once the exchange is saved, the object stays on the recipient's side.
      const t=joint.delivered?1:joint.weight,arc=Math.sin(t*Math.PI);
      const gx=giver.x+sign*10,rx=taker.x-sign*10;
      const hx=Math.round(gx+(rx-gx)*t),hy=Math.round(giver.y+(taker.y-giver.y)*t-arc*3);
      actors.push({y:Math.max(giver.y,taker.y)+.1,paint:()=>{
        if(t>0&&t<1){
          p.oval('#b49678',rx-2,taker.y-15,5,4);p.oval('#ead3b4',rx-1,taker.y-15,3,3);
        }
        window.KkulThings?.drawHeld(ctx,joint.offer,hx-10,hy,1);
      }});
    }
    for(const a of actors.sort((a,b)=>a.y-b.y))a.paint();
    if(options.live)window.KkulThings?.glint(ctx,place,world,options);
    if(options.player!==false && action!=='idle'&&action!=='move'){
      const book=action==='read'&&joint?.focus;
      const x=book?Math.round(book.x)-5:action==='read'&&joint?.peer?Math.round((at.x+joint.peer.x)/2)-3:action==='picnic'?(joint?at.x+17:98):at.x+(options.direction===-1?-14:12);
      const propY=book?Math.round(book.y)+4:at.y-3;
      if(action==='water'&&joint?.focus){
        // A staggered fall of droplets from both spouts to the actual plant.
        const t=world.quiet||options.wanderSeconds===null?0:options.environmentFrame||0;
        for(const [i,who] of joint.people.entries()){
          const aim=joint.focus,sign=who.x<aim.x?1:-1;
          for(let drop=0;drop<2;drop++){
            const u=((t+drop*4+i*3)%9)/9,sx=who.x+sign*14;
            p.r(drop?'#b3dfe0':'#f1ffff',Math.round(sx+(aim.x-sx)*u),Math.round((who.y-8)*(1-u)+aim.y*u-5*Math.sin(u*Math.PI)),1,2);
          }
        }
      }
      if(action==='eat'&&joint?.tasting&&joint.peer){
        // A single plate between the two hands. Take turns lifting a bite.
        const a=joint.player,b=joint.peer,cx=Math.round((a.x+b.x)/2),cy=Math.round(Math.max(a.y,b.y));
        const t=!world.quiet&&options.wanderSeconds!==null?tick0%32:0;
        const beat=t%16,wave=beat<9?Math.sin(Math.PI*beat/9):0,side=(a.x<b.x?-1:1)*(t<16?1:-1);
        p.oval('#7c594a',cx-7,cy-4,14,5);p.oval('#fff3cf',cx-7,cy-5,14,5);
        window.KkulOrchard?.sprite(ctx,joint.tasting,cx-7,cy-15,14);
        if(wave>.15){
          const dx=cx+side*Math.round(4+wave*5),dy=cy-8-Math.round(6*wave);
          p.oval('#a56850',dx-2,dy-1,4,4);p.oval('#ffeecc',dx-2,dy-1,4,3);
          p.r(joint.tasting==='milk'?'#ffe6cb':'#e54548',dx-1,dy-3,3,3);
        }
      }else if(joint?.kind!=='gift')actionProps(p,action,x,propY,frame,options.giftType);
      if(action==='read'&&beat?.name==='turn'){
        // one page lifts from the right, stands for a moment and comes down on the left
        const t=(Date.now()-beat.at)/260,bx=x,by=propY-5;
        if(t<1)p.poly('#fffaf0',[bx+5,by+1,bx+9,by-3,bx+10,by+2]);
        else if(t<2){p.r('#fffaf0',bx+5,by-4,1,6);p.r('#d9c6a0',bx+6,by-3,1,5);}
        else if(t<3)p.poly('#fffaf0',[bx+5,by+1,bx+1,by-3,bx,by+2]);
      }
    }
    if(options.destination && !world.quiet){
      const goal=options.destination;
      p.oval('#f7e5b3',goal.x-3,goal.y-1,6,2);
    }
    const weatherFrame=options.environmentFrame??frame;
    if(!inside){
      weatherOver(p,world,weatherFrame,place,height,cache.life);
      if(ambient){drifters(p,world,tick0,place,height);butterfly(p,world,tick0,place,height);}
      // The old effects use postcard coordinates, so they are kept for the small views only.
      if(height===H&&!world.quiet&&weatherFrame>0){
        if(place==='lake'||place==='shore'){
          for(const [x,y] of [[22,56],[80,59],[105,53]]){
            const phase=(x+weatherFrame)%22;
            if(phase<6)p.r('#d2e4d1',x-Math.floor(phase/2),y,2+phase);
          }
        }else if(['forest','garden','hill'].includes(place)&&weatherFrame%27<8){
          const tilt=weatherFrame%27<4?0:1;
          for(const x of [48,83,135]){p.r('#779276',x+tilt,93,1,2);p.r('#a3b58b',x+tilt+1,92);}
        }
      }
    }
    if(place==='home'&&options.lamp==='off')p.r('#3b425968',0,0,W,height);
    // The light changes over an hour around 18:00, 22:00 and 06:00, not at one instant (see village-light.js).
    window.KkulVillageLight?.apply(ctx,world,cache.light,{inside,height,frame:tick0});
    // Residents and the player are not drawn so dark as the ground: part of their own colour is laid back over the dusk and night.
    const lift=!inside&&height>H?window.KkulVillageLight?.lift?.(world)||0:0;
    if(lift>.02){
      ctx.save();ctx.globalAlpha=lift;lifted=true;
      for(const a of actors)if(a.figure&&!hidden.has(a.figure))a.paint();
      lifted=false;ctx.restore();
    }
    // In the dark a black cat is mostly her eyes: they and her pearls get part of their own colour back.
    const queued=glowQueue;glowQueue=[];
    const dark=window.KkulVillageLight?.amounts?.(world);
    if(dark&&queued.length){
      const amount=Math.max(0,Math.min(1,dark.night+dark.dusk*dark.late))*(inside?.45:.7);
      if(amount>.05)for(const [c,...args] of queued)if(c===ctx)window.KkuljamCompanions.drawGlow?.(c,...args.slice(0,5),amount);
    }
    if(!options.ground){
      const out=canvas.getContext('2d');out.imageSmoothingEnabled=false;
      out.drawImage(cache.scene,0,0,canvas.width,canvas.height);
    }
    return cache.key;
  }
  function clear() {
    firstDay=undefined;
    try{localStorage.removeItem('kkuljam.village.first-day.v1');return true;}catch(_){return false;}
  }
  /* Saved things placed in the garden keep their coordinates between visits. When the ground is
     redrawn, anything that now stands in a blocked place moves to the nearest open spot. Only
     those two numbers change; the rest of the saved room is written back untouched. */
  function settleSaved(){
    try{
      const key='kkuljam.village.home.v1',raw=localStorage.getItem(key);
      if(!raw)return 0;
      const data=JSON.parse(raw);
      const garden=(items,key)=>Array.isArray(items)?items.filter(item=>item?.[key]==='garden'):[];
      const placed=[...garden(data?.craft?.placed,'area'),...garden(data?.things,'at')];
      let moved=0;
      for(const item of placed){
        if(!Number.isFinite(item.x)||!Number.isFinite(item.y))continue;
        if(KkulIsland.passable('garden',item.x,item.y))continue;
        const spot=KkulIsland.stand('garden',item.x,item.y);
        if(spot){item.x=spot.x;item.y=spot.y;moved++;}
      }
      if(moved)localStorage.setItem(key,JSON.stringify(data));
      return moved;
    }catch(_){return 0;}
  }
  settleSaved();
  window.KkulWorld={sceneryFor:canvas=>surfaces.get(canvas)?.crisp,quietAt,settleSaved,seats:KkulIsland.seats,snapshot,draw,invalidate:canvas=>surfaces.delete(canvas),layout,staging,walkPoint,walkStep,walkRoute,clear,portal,places,furniturePlan,pieceNames,fabrics,terrainFeatures,outdoorHeight,width:W,height:H};
}());
