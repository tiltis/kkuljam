/* The skills on the shelf of the player's room ("잠이 안 올 때"): four books for the four groups of DBT skills
   (Linehan, DBT Skills Training Manual, 2nd ed., 2015): mindfulness, distress tolerance, emotion regulation and
   interpersonal effectiveness. Every page can be read from the first day: help for a bad night is never held back.
   Ten of them are also done with a neighbour in the village (the thing for the day's weather in village-skies.js,
   hearing two friends who fell out in village-tiffs.js). The first time, the scene says which page it was, and the
   page then shows who it was done with.
   Left out on purpose: cold water on the face and hard exercise from the TIP skills. They do not suit every body,
   and neither suits the hour before sleep.
   Kept on the device: for each skill done in the village, the neighbours it was done with and the day of the first. */
(() => {
  'use strict';
  const W = window, key = 'kkuljam.village.skills.v1';
  const sky = (weather, hosts) => ({how: 'sky', weather, hosts});
  const tiff = {how: 'tiff'};
  const books = [
    {k: 'mind', name: '마음챙김', pages: [
      {id: 'ground', title: '5-4-3-2-1',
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
        text: '발바닥이 바닥에 닿는 곳이나 몸이 이불에 닿는 곳을 잠깐 느껴 봐요.',
        from: '고통 감내의 ‘감각으로 스스로 달래기’ 가운데 촉각이에요.'},
      {id: 'breathe', title: '길게 내쉬기', village: sky('바람 부는 날', ['dori', 'nabi']), pace: [4, 6],
        text: '배로 천천히 들이쉬고, 들이쉴 때보다 길게 내쉬어요. 넷을 세며 들이쉬고 여섯을 세며 내쉬면 돼요.',
        from: '고통 감내 TIP 기술의 ‘천천히 호흡하기’예요. 내쉬는 숨이 길면 몸이 먼저 가라앉아요.'},
      {id: 'release', title: '힘줬다 풀기',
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
        text: '“나 지금 억울하네.”처럼 감정에 이름만 붙여 봐요.',
        from: '감정 조절의 첫걸음인 ‘감정 알아차리고 이름 붙이기’예요.'},
      {id: 'facts', title: '사실 확인하기', village: tiff,
        text: '걱정이 커질 때 본 것과 짐작한 것을 나눠 봐요. 한밤중에 든 생각은 아침에 다르게 보일 때가 많아요.',
        from: '감정 조절의 ‘사실 확인하기’예요. 감정이 지금 일어난 일에 맞는 크기인지 살펴봐요.'},
      {id: 'opposite', title: '반대로 한 걸음',
        text: '잠자리를 자꾸 미루고 싶을 때, 그 마음과 반대로 작은 일 하나만 해요. 불 하나 끄기, 폰을 손 닿지 않는 곳에 두기.',
        from: '감정 조절의 ‘반대로 행동하기’예요. 감정이 시키는 대로 하면 더 힘들어질 때 써요.'},
      {id: 'count', title: '아홉부터 세며 내쉬기',
        text: '깊이 들이쉬고 천천히 내쉬면서 속으로 아홉. 다음 숨에 여덟. 영까지 가면 이번엔 여덟부터 다시 내려가요.',
        from: 'DBT 수면 지침에 나오는 숫자 세기예요. 생각이 맴돌 때 숨과 숫자에만 주의를 둬요.'},
      {id: 'care', title: '몸 먼저 돌보기',
        text: '아픈 데는 돌보고, 끼니는 거르지 않고, 카페인과 술은 줄이고, 낮에 몸을 조금 움직여요. 몸이 편하면 마음도 덜 흔들려요.',
        from: '감정 조절의 PLEASE 기술이에요. 몸을 돌봐서 감정에 덜 휘둘리게 해요.'},
      {id: 'pleasant', title: '좋았던 일 하나',
        text: '오늘 좋았던 일을 하나만 떠올려요. 주운 것, 들은 말, 따뜻했던 볕. 작아도 돼요.',
        from: '감정 조절의 ‘좋은 일 쌓기’예요. 작은 즐거움을 하루에 하나씩 모아요.'}
    ]},
    {k: 'people', name: '대인관계', pages: [
      {id: 'later', title: '밤 카톡 미루기',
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
    const n = String(word).charCodeAt(String(word).length - 1) - 0xac00;
    return word + (n >= 0 && n < 11172 && n % 28 ? a : b);
  }

  // {v, done: {skill: {with: [neighbours, in the order they were first done with], day: the first day}}}
  let book = null;
  function load() {
    if (book) return book;
    book = {v: 1, done: {}};
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (s && s.v === 1 && s.done && typeof s.done === 'object' && !Array.isArray(s.done)) {
        const known = ids();
        for (const p of all) {
          const d = p.village && s.done[p.id];
          if (!d || typeof d !== 'object' || !Array.isArray(d.with)) continue;
          // only a neighbour who could have been there is brought back
          const who = [...new Set(d.with.filter(id => typeof id === 'string' && (known.length ? known.includes(id) : /^[a-z]{2,8}$/.test(id)) &&
            (!p.village.hosts || p.village.hosts.includes(id))))];
          if (who.length) book.done[p.id] = {with: who, day: typeof d.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.day) ? d.day : ''};
        }
      }
    } catch (_) {}
    return book;
  }
  const save = () => {try {localStorage.setItem(key, JSON.stringify(book)); return true;} catch (_) {return false;}};

  /* Done with a neighbour in the village. The first time for a skill, returns the sentence that ties what was just
     done to the page on the shelf; after that only the neighbour is added to the page, and nothing is said.
     `by` is the name of the neighbour when it was the neighbour, not the player, who did it. */
  function learn(id, resident, dayKey, by) {
    const p = byId[id];
    if (!p || !p.village || typeof resident !== 'string' || !resident) return '';
    if (p.village.hosts && !p.village.hosts.includes(resident)) return '';
    const b = load(), was = b.done[id];
    if (was) {
      if (!was.with.includes(resident)) {was.with.push(resident); save();}
      return '';
    }
    b.done[id] = {with: [resident], day: typeof dayKey === 'string' ? dayKey : ''};
    if (!save()) {delete b.done[id]; return '';}
    return (typeof by === 'string' && by ? josa(by, '이', '가') + ' 한 건' : '방금 한 건') + ' 책장에 있는 ‘' + p.title + '’' + josa(p.title, '이에요', '예요').slice(p.title.length) + '.';
  }
  const done = id => {const d = load().done[id]; return d ? {with: d.with.slice(), day: d.day} : null;};
  // the line under a page: who it was done with, or where in the village it can be done
  function stamp(id) {
    const p = byId[id];
    if (!p || !p.village) return '';
    const d = load().done[id];
    if (d) {
      const names = d.with.map(nameOf).filter(Boolean);
      if (!names.length) return '마을에서 같이 해 봤어요.';
      const shown = names.slice(0, 3), last = shown[shown.length - 1];
      return shown.slice(0, -1).concat(names.length > 3 ? last + ' 들과' : josa(last, '과', '와')).join(', ') + ' 같이 해 봤어요.';
    }
    if (p.village.how === 'tiff') return '단짝 둘이 서먹한 날, 둘의 얘기를 들어 주며 해 볼 수 있어요.';
    const [a, b] = p.village.hosts.map(nameOf);
    return a && b ? p.village.weather + ' ' + josa(a, '이나', '나') + ' ' + josa(b, '과', '와') + ' 같이 해 볼 수 있어요.' : '';
  }
  const count = () => ({done: Object.keys(load().done).length, village: all.filter(p => p.village).length, all: all.length});
  function reset() {book = {v: 1, done: {}}; try {localStorage.removeItem(key); return true;} catch (_) {return false;}}

  W.KkulSkills = Object.freeze({
    books: () => books.map(b => ({k: b.k, name: b.name, pages: b.pages.map(p => ({id: p.id, title: p.title, text: p.text, from: p.from,
      pace: p.pace ? p.pace.slice() : null, village: p.village ? {how: p.village.how, weather: p.village.weather || '', hosts: (p.village.hosts || []).slice()} : null}))})),
    page: id => byId[id] ? {id, title: byId[id].title, text: byId[id].text, from: byId[id].from, book: byId[id].book, shelf: byId[id].shelf} : null,
    learn, done, stamp, count, reset
  });
})();
