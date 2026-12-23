/* The skills on the shelf of the player's room ("잠이 안 올 때"): four books for the four groups of DBT skills
   (Linehan, DBT Skills Training Manual, 2nd ed., 2015): mindfulness, distress tolerance, emotion regulation and
   interpersonal effectiveness. Every page can be read from the first day: help for a bad night is never held back.
   Every page is also something done in the village. Ten are done with a neighbour on a certain day (the thing for
   the day's weather in village-skies.js, hearing two friends who fell out in village-tiffs.js). The other nine are
   part of any day: sitting, a walk, the sky, a rest, something to eat and a photo with a neighbour, two things said
   to a neighbour, and one small thing done in the player's own room on the way to bed. The first time, the scene
   says which page it was, and the page then shows who it was done with.
   Left out on purpose: cold water on the face and hard exercise from the TIP skills. They do not suit every body,
   and neither suits the hour before sleep.
   Kept on the device: for each skill done in the village, the neighbours it was done with, the day of the first and
   the last day the scene told of it. Nothing of what was said or felt is kept. */
(() => {
  'use strict';
  const W = window, key = 'kkuljam.village.skills.v1';
  const sky = (weather, hosts) => ({how: 'sky', weather, hosts});
  const tiff = {how: 'tiff'};
  /* The pages that belong to any day. `where` goes before "해 볼 수 있어요." under a page not done yet; `tried` is what
     the scene tells afterwards, by the thing that was done, a different line on a different day. */
  // with a neighbour: sitting, a walk, the sky, a rest, something to eat, a photo
  const life = (where, tried) => ({how: 'life', where, tried});
  // said to a neighbour, face to face or in a message
  const word = (where, line) => ({how: 'word', where, tried: {said: [line]}});
  // alone, in the player's own room, in the evening
  const home = (where, tried) => ({how: 'home', where, tried});
  const books = [
    {k: 'mind', name: '마음챙김', pages: [
      {id: 'ground', title: '5-4-3-2-1',
        village: life('이웃과 함께 걷다가', {walk: ['걸으면서 보이는 것 다섯, 들리는 것 넷을 세어 봤어요.', '걸으면서 닿는 것 셋, 냄새 둘까지 천천히 세어 봤어요.']}),
        text: '보이는 것 다섯, 들리는 것 넷, 닿는 것 셋, 냄새 둘, 맛 하나를 천천히 세어 봐요.',
        from: '마음챙김의 ‘관찰하기’예요. 다섯 감각으로 지금 여기에 있는 것을 알아차려요.'},
      {id: 'listen', title: '소리 하나만 듣기', village: sky('비 오는 날', ['sori', 'bami']),
        text: '들리는 소리 가운데 하나를 골라 거기에만 귀를 둬요. 딴생각이 들면 알아차리고 다시 그 소리로 돌아와요.',
        from: '마음챙김의 ‘관찰하기’와 ‘한 번에 하나씩’이에요. 생각을 쫓아내지 않고 주의만 다시 데려와요.'},
      {id: 'describe', title: '본 대로만 말하기', village: sky('구름 낀 날', ['dot', 'jadu']),
        text: '떠오른 생각에 좋다 나쁘다를 붙이지 않고 본 대로만 말해 봐요. “내일 걱정이 하나 지나가네.”',
        from: '마음챙김의 ‘묘사하기’와 ‘판단하지 않기’예요. 생각은 생각으로, 느낌은 느낌으로 이름만 붙여요.'},
      {id: 'join', title: '하는 일에 푹 빠지기', village: sky('눈 오는 날', ['tori', 'nunu']),
        text: '이를 닦거나 이불을 펴는 것처럼 지금 하는 일 하나에 몸을 다 맡겨 봐요. 잘하고 있는지는 따지지 않아요.',
        from: '마음챙김의 ‘참여하기’예요. 지켜보는 대신 그 일 속으로 들어가요.'}
    ]},
    {k: 'hold', name: '고통 감내', pages: [
      {id: 'touch', title: '몸이 닿는 곳 느끼기',
        village: life('이웃과 나란히 앉아서', {sit: ['앉은 자리에 몸이 닿는 곳을 가만히 느껴 봤어요.', '등이 닿는 곳과 발바닥이 닿는 곳을 느껴 봤어요.']}),
        text: '발바닥이 바닥에 닿는 곳이나 몸이 이불에 닿는 곳을 잠깐 느껴 봐요.',
        from: '고통 감내의 ‘감각으로 스스로 달래기’ 가운데 촉각이에요.'},
      {id: 'breathe', title: '길게 내쉬기', village: sky('바람 부는 날', ['dori', 'nabi']), pace: [4, 6],
        text: '배로 천천히 들이쉬고, 들이쉴 때보다 길게 내쉬어요. 넷을 세며 들이쉬고 여섯을 세며 내쉬면 돼요.',
        from: '고통 감내 TIP 기술의 ‘천천히 호흡하기’예요. 내쉬는 숨이 길면 몸이 먼저 가라앉아요.'},
      {id: 'release', title: '힘줬다 풀기',
        village: life('이웃과 조용히 쉬면서', {loaf: ['어깨에 힘을 꼭 줬다가 내쉬는 숨에 풀었어요.', '두 손을 꼭 쥐었다가 내쉬는 숨에 풀었어요.']}),
        text: '들이쉬면서 두 손이나 어깨에 힘을 꼭 주고, 내쉬면서 한꺼번에 풀어요. 풀리는 느낌을 잠깐 따라가요.',
        from: '고통 감내 TIP 기술의 ‘근육 이완’이에요. 숨과 짝을 지어 힘을 줬다 풀어요.'},
      {id: 'soothe', title: '좋은 감각 하나 고르기', village: sky('맑은 날', ['mugi', 'podo']),
        text: '포근한 이불, 따뜻한 물 한 모금, 좋아하는 냄새처럼 몸이 편해지는 감각을 하나 골라 천천히 느껴요.',
        from: '고통 감내의 ‘오감으로 스스로 달래기’예요.'},
      {id: 'allow', title: '그대로 두기', village: sky('안개 낀 날', ['bibi', 'miyu']),
        text: '“오늘은 잠이 늦게 오는 밤이구나.” 하고 그대로 둬요. 깨어 있다고 큰일이 나지는 않아요. 잠과 싸우지 않아도 돼요.',
        from: '고통 감내의 ‘있는 그대로 받아들이기’예요. 바꿀 수 없는 지금을 밀어내지 않아요. 좋다고 여기라는 뜻은 아니에요.'}
    ]},
    {k: 'feel', name: '감정 조절', pages: [
      {id: 'name', title: '이름 붙이기',
        village: word('이웃에게 “나 지금 속상해.”처럼 마음을 말하면서', '지금 마음에 이름을 붙여 말했어요.'),
        text: '“나 지금 억울하네.”처럼 감정에 이름만 붙여 봐요.',
        from: '감정 조절의 첫걸음인 ‘감정 알아차리고 이름 붙이기’예요.'},
      {id: 'facts', title: '사실 확인하기', village: tiff,
        text: '걱정이 커질 때 본 것과 짐작한 것을 나눠 봐요. 한밤중에 든 생각은 아침에 다르게 보일 때가 많아요.',
        from: '감정 조절의 ‘사실 확인하기’예요. 감정이 지금 일어난 일에 맞는 크기인지 살펴봐요.'},
      {id: 'opposite', title: '반대로 한 걸음',
        village: home('저녁에 내 방에서 불을 끄거나 잠옷을 입으면서', {lamp: ['잘 준비로 작은 일 하나, 불부터 껐어요.'], pajamas: ['잘 준비로 작은 일 하나, 잠옷부터 입었어요.'], wash: ['잘 준비로 작은 일 하나, 세수부터 했어요.']}),
        text: '잠자리를 자꾸 미루고 싶을 때, 그 마음과 반대로 작은 일 하나만 해요. 불 하나 끄기, 폰을 손 닿지 않는 곳에 두기.',
        from: '감정 조절의 ‘반대로 행동하기’예요. 감정이 시키는 대로 하면 더 힘들어질 때 써요.'},
      {id: 'count', title: '아홉부터 세며 내쉬기',
        village: life('이웃과 하늘을 바라보면서', {stars: ['별을 아홉부터 거꾸로 세며 길게 내쉬었어요.'], 'stars:day': ['구름을 아홉부터 거꾸로 세며 길게 내쉬었어요.']}),
        text: '깊이 들이쉬고 천천히 내쉬면서 속으로 아홉. 다음 숨에 여덟. 영까지 가면 이번엔 여덟부터 다시 내려가요.',
        from: 'DBT 수면 지침에 나오는 숫자 세기예요. 생각이 맴돌 때 숨과 숫자에만 주의를 둬요.'},
      {id: 'care', title: '몸 먼저 돌보기',
        village: life('이웃과 나눠 먹거나 차를 마시면서', {eat: ['간식을 나눠 먹으며 몸을 먼저 챙겼어요.'], picnic: ['돗자리에서 간식을 챙겨 먹었어요.'], tea: ['따뜻한 차 한 잔으로 몸을 먼저 돌봤어요.']}),
        text: '아픈 데는 돌보고, 끼니는 거르지 않고, 카페인과 술은 줄이고, 낮에 몸을 조금 움직여요. 몸이 편하면 마음도 덜 흔들려요.',
        from: '감정 조절의 PLEASE 기술이에요. 몸을 돌봐서 감정에 덜 휘둘리게 해요.'},
      {id: 'pleasant', title: '좋았던 일 하나',
        village: life('이웃과 사진을 찍으면서', {photo: ['오늘 좋았던 일 하나를 사진으로 남겼어요.']}),
        text: '오늘 좋았던 일을 하나만 떠올려요. 주운 것, 들은 말, 따뜻했던 볕. 작아도 돼요.',
        from: '감정 조절의 ‘좋은 일 쌓기’예요. 작은 즐거움을 하루에 하나씩 모아요.'}
    ]},
    {k: 'people', name: '대인관계', pages: [
      {id: 'later', title: '밤 카톡 미루기',
        village: word('이웃에게 “이제 잘게.” 하고 말하면서', '이제 쉰다고 한 줄로 말했어요.'),
        text: '“지금 자려고. 내일 답할게.” 한 줄만 보내요.',
        from: '대인관계 기술의 ‘거절하기’예요. 미안하다는 말을 덧붙이지 않아도 돼요.'},
      {id: 'hear', title: '끝까지 듣기', village: tiff,
        text: '말을 끊거나 대답을 미리 준비하지 않고, 상대가 다 말할 때까지 들어요. 고개만 끄덕여도 돼요.',
        from: '대인관계 GIVE 기술의 ‘관심 보이기’예요.'},
      {id: 'validate', title: '마음 알아주기', village: tiff,
        text: '누가 옳은지는 잠깐 미뤄 두고 “그럴 만했겠다.” 하고 마음부터 알아줘요. 나한테도 쓸 수 있어요.',
        from: '대인관계 GIVE 기술의 ‘인정하기’예요. 동의하지 않아도 그 마음이 이해된다고 말해 줘요.'},
      {id: 'ask', title: '바라는 것 말하기', village: tiff,
        text: '있었던 일, 내 마음, 바라는 것 순서로 짧게 말해요. “어제 통화가 길었잖아. 좀 피곤했어. 오늘은 열한 시 전에 끊자.”',
        from: '대인관계 DEAR MAN 기술을 줄인 순서예요. 사실을 말하고, 마음을 말하고, 바라는 것을 분명히 말해요.'}
    ]}
  ];
  const all = books.flatMap(b => b.pages.map(p => ({...p, book: b.k, shelf: b.name})));
  const byId = Object.fromEntries(all.map(p => [p.id, p]));
  const ids = () => (W.KkuljamCompanions?.list || []).map(p => p.id);
  const nameOf = id => (W.KkuljamCompanions?.list || []).find(p => p.id === id)?.name || '';
  function josa(word, a, b) {
    const last = String(word).slice(-1), n = last.charCodeAt(0) - 0xac00;
    // a figure is read as its word: 일, 삼, 육, 칠, 팔 and 영 close with a consonant
    return word + (/\d/.test(last) ? ('013678'.includes(last) ? a : b) : n >= 0 && n < 11172 && n % 28 ? a : b);
  }
  const pad = n => String(n).padStart(2, '0');
  const isDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const dayNumber = v => Math.floor(Date.UTC(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10)) / 86400000);
  function today() {
    const d = W.KkulRhythm?.dateFor?.(new Date()) || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  const known = id => typeof id === 'string' && (ids().length ? ids().includes(id) : /^[a-z]{2,8}$/.test(id));

  /* {v, done: {skill: {with: [neighbours, in the order they were first done with], day: the first day,
       last: the day the scene last told of it, alone: done in the player's room, unsaid: the page is not named yet}}} */
  let book = null;
  function load() {
    if (book) return book;
    book = {v: 1, done: {}};
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (s && s.v === 1 && s.done && typeof s.done === 'object' && !Array.isArray(s.done)) {
        for (const p of all) {
          const d = p.village && s.done[p.id];
          if (!d || typeof d !== 'object' || !Array.isArray(d.with)) continue;
          // only a neighbour who could have been there is brought back; the page of the player's own room has none
          const alone = p.village.how === 'home';
          const who = alone ? [] : [...new Set(d.with.filter(id => known(id) && (!p.village.hosts || p.village.hosts.includes(id))))];
          if (!(alone ? d.alone === true : who.length)) continue;
          const rec = book.done[p.id] = {with: who, day: isDay(d.day) ? d.day : ''};
          if (isDay(d.last)) rec.last = d.last;
          if (alone) rec.alone = true;
          if (d.unsaid === true) rec.unsaid = true;
        }
      }
    } catch (_) {}
    return book;
  }
  const save = () => {try {localStorage.setItem(key, JSON.stringify(book)); return true;} catch (_) {return false;}};

  /* Done with a neighbour in the village. The first time for a skill, returns the sentence that ties what was just
     done to the page on the shelf; after that only the neighbour is added to the page, and nothing is said.
     `by` is the name of the neighbour when it was the neighbour, not the player, who did it. */
  const sentence = (p, by) => (typeof by === 'string' && by ? josa(by, '이', '가') + ' 한 건' : '방금 한 건') + ' 책장에 있는 ‘' + p.title + '’' +
    josa(p.title, '이에요', '예요').slice(p.title.length) + '.';
  function learn(id, resident, dayKey, by) {
    const p = byId[id];
    if (!p || !['sky', 'tiff'].includes(p.village?.how) || typeof resident !== 'string' || !resident) return '';
    if (p.village.hosts && !p.village.hosts.includes(resident)) return '';
    const b = load(), was = b.done[id];
    if (was) {
      if (!was.with.includes(resident)) {was.with.push(resident); save();}
      return '';
    }
    b.done[id] = {with: [resident], day: typeof dayKey === 'string' ? dayKey : ''};
    if (!save()) {delete b.done[id]; return '';}
    return sentence(p, by);
  }

  /* One of the pages of any day was just done. Kept: who it was done with. Told: what was done, once a day for each
     page, and the first time also which page it was. A message has no scene to tell it in, so there it is only kept
     (`silent`), and the page is named the next time a scene can. */
  function record(p, who, day, act, opt = {}) {
    const b = load(), was = b.done[p.id], rec = was ? {...was, with: was.with.slice()} : {with: [], day};
    for (const id of who) if (!rec.with.includes(id)) rec.with.push(id);
    if (opt.alone) rec.alone = true;
    const parts = [];
    if (opt.silent) {if (!was) rec.unsaid = true;}
    else {
      const lines = p.village.tried[act] || [];
      if (rec.last !== day && lines.length) parts.push(lines[dayNumber(day) % lines.length]);
      if (!was || rec.unsaid) parts.push(sentence(p));
      rec.last = day; delete rec.unsaid;
    }
    if (was && JSON.stringify(rec) === JSON.stringify(was)) return '';
    b.done[p.id] = rec;
    if (!save()) {if (was) b.done[p.id] = was; else delete b.done[p.id]; return '';}
    return parts.join(' ');
  }
  // Something done together in the village: 'sit', 'walk', 'stars', 'loaf', 'eat', 'picnic', 'tea', 'photo'.
  // `silent`: the scene has no room to tell of it now, so it is only kept.
  function practice(act, withIds, world, silent) {
    const day = world?.dayKey, p = all.find(p => p.village.how === 'life' && Object.hasOwn(p.village.tried, act));
    const who = [...new Set((Array.isArray(withIds) ? withIds : [withIds]).filter(known))];
    if (!p || !isDay(day) || !who.length) return '';
    // the sky by day is clouds, the sky after dark is stars
    const light = !world.quiet && world.slot !== 'evening' && Object.hasOwn(p.village.tried, act + ':day');
    return record(p, who, day, light ? act + ':day' : act, {silent: !!silent});
  }
  // One small thing on the way to bed, in the player's own room in the evening: 'lamp' (off), 'pajamas', 'wash'.
  function atHome(act, world) {
    const p = byId.opposite, day = world?.dayKey;
    if (!isDay(day) || !(world.quiet || world.slot === 'evening') || !Object.hasOwn(p.village.tried, act)) return '';
    return record(p, [], day, act, {alone: true});
  }

  /* Two pages are things said. Only the shape of the line is read, and nothing of it is kept.
     "이제 잘게", "먼저 쉴게", "자려고": the player ends the talk to rest, in one line. */
  const compact = text => text.replace(/[\s.!,~…ㅋㅎㅠㅜ♡♥"'“”‘’]+/gu, '');
  // The whole line has to be a goodnight: a few lead words, the goodnight, a few closing words. Anything else in it
  // ("못 잘래", "잘게 썰어", "자려고 했는데", "약 먹고 잘게") and it is not one.
  const LATER = new RegExp('^(?:나도|나는|나|난|이제는|이제|이젠|그만|먼저|슬슬|오늘은|오늘|일찍|이만|그럼|그러면|응|음|아|' +
    '졸려서|졸리니까|졸려|피곤해서|피곤하니까|피곤해|늦었으니까|늦었으니|늦어서|늦었네|늦었다|' +
    '내일일찍일어나야해서|내일일찍일어나야돼서|내일학교가야해서|내일학교가야돼서|숙제다하고|숙제하고|숙제끝내고|숙제다끝내고|씻고|세수하고|양치하고|이닦고|불끄고)*' +
    '(?:자려고|자야겠(?:다|어|네)?|자야지|자야해|자야돼|잘게|잘래|자러(?:갈게|간다|가야겠다|가야지|갈래)|쉴게|쉴래|쉬러(?:갈게|간다|갈래)|쉬어야겠(?:다|어)?|누울게|누우려고)' +
    '(?:요|내일봐|내일보자|내일또봐|내일얘기하자|내일또얘기하자|내일만나|안녕|잘자|너도잘자|굿나잇|굿밤|좋은꿈꿔|고마워|바이|빠이|또봐|다음에봐|이따봐)*$');
  const saysLater = raw => !/[?？]/.test(raw) && LATER.test(compact(raw));
  // "나 지금 속상해", "좀 불안해", "친구가 약속을 잊어서 서운했어": the player's own feeling, by its name, and nothing else
  const FEELING = new RegExp('^(?:나도|나는|내가|나|난|지금|오늘은?|요즘|요새|아까|왠지|괜히|그냥|사실|솔직히|좀|조금|너무|진짜|정말|되게|엄청|약간|많이|살짝|아직)*' +
    '(?:.{1,20}(?:서|니까|때문에|땜에|한테|에게))?(?:' + [
      '(?:속상|억울|서운|섭섭|불안|초조|조마조마|답답|막막|허전|허무|쓸쓸|울적|심란|싱숭생숭|민망|창피|행복|편안|뿌듯|후련|홀가분|든든)(?:해|하다|하네|했어|했다|한것같아|한거같아|한가봐|해졌어|해지네)',
      '(?:긴장|걱정|후회)(?:돼|된다|되네|됐어|해|하네|했어|이야|이다)',
      '(?:외로|무서|두려|부러|부끄러|쑥스러|서러|괴로|버거)(?:워|웠어|웠다|운것같아|운거같아|운가봐|우네)',
      '슬(?:퍼|펐어|프다|프네|픈것같아|픈거같아)', '기(?:뻐|뻤어|쁘다|쁘네)',
      '(?:화|짜증|겁|신|질투|샘)(?:이|가)?(?:나|난다|나네|났어)',
      '지쳤어|지친다|지치네|설레|설렌다|설레네|설렜어|열받아|열받네|열받았어'
    ].join('|') + ')요?$');
  const namesFeeling = raw => !/[?？]/.test(raw) && compact(raw).length <= 40 && FEELING.test(compact(raw));
  // A line with anything grave in it is never a page, whatever was answered to it. The worried answer comes from the
  // talk itself; where that reading misses a line, the shelf still keeps out of it.
  const GRAVE = /죽|자살|자해|목숨|사라지|없어지|끝내고싶|끝내버|끝낼래|다끝내|영원히|다시는|안깨|깨지않|못깨|깨기싫|약(?!속|간)|칼|피(?:가|를|나)|긋|그었|때리|때려|때린|때렸|맞았|맞고|맞아서|맞을|맞는|맞기|폭력|학대|괴롭|협박|가두|가뒀|못하게|못가게|소리지르|소리질|던지|던졌|밀쳐|밀었|만지|만졌|쫓아|따라와|뛰어내|목을|숨을|살기싫|살고싶지|살아서뭐|살아뭐|의미없|소용없|다치|다쳤|해치|굶|토했|토함|가출|집나|술|소주|맥주|수면제|연탄|번개탄|유서|옥상|한강|난간/;
  const SOON = 300000;
  let waiting = null, hushed = 0;
  /* What the player just said to a neighbour. `care`: the answer was one of worry or of the safety lines, and then
     nothing is made of the line here, and nothing of the shelf is told for the rest of that talk. `channel` 'field' is
     face to face, where the scene tells of it once the talk is over (see `aside`); anything else is a message.
     Returns the page it was, or ''. */
  function said(id, text, opt = {}) {
    if (!known(id) || typeof text !== 'string') return '';
    const face = opt.channel === 'field';
    if (opt.care) {if (face) {waiting = null; hushed = Date.now();} return '';}
    const p = GRAVE.test(compact(text)) ? null : saysLater(text) ? byId.later : namesFeeling(text) ? byId.name : null;
    if (!p) return '';
    const quiet = !face || Date.now() - hushed < SOON;
    const told = record(p, [id], isDay(opt.dayKey) ? opt.dayKey : today(), 'said', {silent: quiet});
    if (told) waiting = {id, text: told, at: Date.now()};
    return p.id;
  }
  /* What is left from a talk, given once when it is over and not kept long: the sentence to tell, or `hush` when a
     worried answer was given in it, so that no line of the shelf is left standing after it either. */
  function aside() {
    const w = waiting, h = hushed; waiting = null; hushed = 0;
    if (Date.now() - h < SOON) return {id: '', text: '', hush: true};
    return w && Date.now() - w.at < SOON ? {id: w.id, text: w.text} : null;
  }
  // whether a sentence in the scene is one that this file put there
  const lines = all.flatMap(p => Object.values(p.village?.tried || {}).flat());
  const wrote = text => typeof text === 'string' && (text.includes('책장에 있는 ‘') || lines.some(l => text.includes(l)));
  const done = id => {const d = load().done[id]; return d ? {with: d.with.slice(), day: d.day} : null;};
  // the line under a page: who it was done with, or where in the village it can be done
  function stamp(id) {
    const p = byId[id];
    if (!p || !p.village) return '';
    const d = load().done[id];
    if (d) {
      const names = d.with.map(nameOf).filter(Boolean);
      if (!names.length) return d.alone ? '내 방에서 해 봤어요.' : '마을에서 같이 해 봤어요.';
      const shown = names.slice(0, 3), last = shown[shown.length - 1];
      return shown.slice(0, -1).concat(names.length > 3 ? last + ' 들과' : josa(last, '과', '와')).join(', ') + ' 같이 해 봤어요.';
    }
    if (p.village.how === 'tiff') return '단짝 둘이 서먹한 날, 둘의 얘기를 들어 주며 해 볼 수 있어요.';
    if (p.village.where) return p.village.where + ' 해 볼 수 있어요.';
    const [a, b] = p.village.hosts.map(nameOf);
    return a && b ? p.village.weather + ' ' + josa(a, '이나', '나') + ' ' + josa(b, '과', '와') + ' 같이 해 볼 수 있어요.' : '';
  }
  const count = () => ({done: Object.keys(load().done).length, village: all.filter(p => p.village).length, all: all.length});
  function reset() {waiting = null; hushed = 0; book = {v: 1, done: {}}; try {localStorage.removeItem(key); return true;} catch (_) {return false;}}

  W.KkulSkills = Object.freeze({
    books: () => books.map(b => ({k: b.k, name: b.name, pages: b.pages.map(p => ({id: p.id, title: p.title, text: p.text, from: p.from,
      pace: p.pace ? p.pace.slice() : null, village: p.village ? {how: p.village.how, weather: p.village.weather || '', hosts: (p.village.hosts || []).slice(), where: p.village.where || ''} : null}))})),
    page: id => byId[id] ? {id, title: byId[id].title, text: byId[id].text, from: byId[id].from, book: byId[id].book, shelf: byId[id].shelf} : null,
    learn, practice, said, aside, wrote, atHome, done, stamp, count, reset
  });
})();
