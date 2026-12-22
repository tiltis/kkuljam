/* Small fallings-out between two neighbours who are best friends, and the player's part in mending them.
   The day and the pair come from the date, like the weather. They are about public village things only, never about
   the player, and never the player's fault. Left alone, the two make up by the next morning on their own; helping
   only changes how. Nothing is lost by not helping.
   Kept on the device: today's steps (who was listened to, who softened), a short list of past days, and for each
   pair how many times the player helped and whether their keepsake was handed over.
   Each step of the mending is one skill from the shelf of the player's room (village-skills.js): hearing one of them
   out, finding that what each guessed of the other was not so, carrying a heart without a verdict, and the one who
   goes over to say what they would like. */
(() => {
  'use strict';
  const W = window, key = 'kkuljam.village.tiffs.v1';
  const gestures = {sulky: 'turn', blue: 'huddle', angry: 'stamp', embarrassed: 'hide', thoughtful: 'ponder'};
  /* doing: what is seen from a distance. tell: their side, when asked. soft: on hearing the other's heart.
     mend: the one who hears second and goes over. after: the day after, when it ended without help.
     recall: on being shown the keepsake of that day again.
     brief: one line when asked in typed words what is wrong. eased: the same, once it is mended. */
  const scenes = [
    {id: 'ribbon', pair: ['miyu', 'jadu'], about: '우물가 화분의 리본과 꽃 색', keep: 'tiff-knot',
      mood: {miyu: 'sulky', jadu: 'blue'},
      brief: {miyu: '디엉이랑 좀 그래. 우물가 화분 리본 때문에.', jadu: '미유랑 좀 서먹해. 우물가 화분 꽃 색 때문에.'},
      eased: {miyu: '아까 좀 그랬는데 풀었어. 네 덕도 조금 있어.', jadu: '아까는 서먹했는데 이제 괜찮아. 고마워.'},
      recall: {miyu: '그날 매듭이네. 자주색에 노란 꽃. 나쁘지 않은 조합이야.', jadu: '그날 매듭이다. 있잖아, 그 화분 볼 때마다 웃음이 나.'},
      doing: {miyu: '리본 매듭을 혼자 풀었다 맸다 해요', jadu: '꽃 바구니를 안고 먼 데를 봐요'},
      tell: {miyu: '우물가 화분에 자주색 리본을 매자고 했어. 디엉은 노란 꽃이랑 안 어울린대. 안 어울리는 건 꽃 쪽인데. …그렇게까지 말할 건 아니었나.',
        jadu: '미유가 내 노란 꽃이 촌스럽대. 먼저 물어보고 고른 건데. 속상해서 그냥 나와 버렸어. 나도 리본 얘기를 끝까지 안 들었네.'},
      soft: {miyu: '디엉이 끝까지 안 들어서 미안하대? …노란색도 볕 아래서는 봐줄 만했어. 그건 전해도 돼.',
        jadu: '미유가 말이 심했다고 했어? 그 말 하기 어려웠을 텐데. 자주색 리본, 사실 예뻤어.'},
      mend: {miyu: '그럼 내가 먼저 가지 뭐. 자주색 리본에 노란 꽃 한 송이. 그 정도면 둘 다 고른 거잖아.',
        jadu: '나 지금 갈래. 노란 꽃 옆에 자주색 리본을 매자고 할 거야. 같이 고른 걸로.'},
      after: {miyu: '어제 일? 저녁에 디엉이 꽃을 들고 왔더라. 결국 같은 걸 골랐어. 늘 그래.',
        jadu: '어제는 미유랑 한나절 말을 안 했어. 그러다 둘이 같은 화분 앞에서 만났지 뭐야.'}},
    {id: 'basil', pair: ['mugi', 'dot'], about: '바질 화분에 물 주는 때', keep: 'tiff-vial',
      mood: {mugi: 'embarrassed', dot: 'blue'},
      brief: {mugi: '도트한테 미안한 일이 있어. 바질 화분 물 때문에.', dot: '무기랑 좀 그래. 바질에 물 주는 때가 엇갈렸어.'},
      eased: {mugi: '아까 일은 풀었어! 네가 전해 준 덕분이야.', dot: '아까 일은 괜찮아졌어. 전해 줘서 고마워.'},
      recall: {mugi: '그날 이슬병이다. 요즘은 새벽에 내가 먼저 나가. 헤헤.', dot: '그날 이슬이네. 기울이면 새벽이 조금 흔들려.'},
      doing: {mugi: '처진 바질 잎을 손바닥으로 받치고 있어요', dot: '빈 유리병을 뒤집어 들고 안을 들여다봐요'},
      tell: {mugi: '도트가 이슬 받을 때까지 기다리랬어. 근데 내가 깜빡하고 한낮에 물을 줘 버렸어. 잎이 축 처졌지 뭐야. 도트는 아무 말도 안 하고 병만 봐. 그게 더 미안해.',
        dot: '새벽에 이슬을 병에 반쯤 받았어. 근데 무기가 벌써 물을 줬더라. 화난 건 아니야. 병이 할 일이 없어져서 좀 그래.'},
      soft: {mugi: '화난 게 아니래? 다행이다. 이슬은 내일 아침에 나도 같이 받을게. 그 말 꼭 전해 줘.',
        dot: '무기가 미안하대? 음. 처진 잎은 저녁이면 다시 서. 그것도 알려 줘야겠다.'},
      mend: {mugi: '나 지금 도트한테 갈래! 내일 새벽에 병 들고 같이 나가자고 할 거야. 늦잠 자면 깨워 달라고도.',
        dot: '받아 둔 이슬은 옆 화분에 주면 돼. 무기한테 가서 같이 주자고 할게.'},
      after: {mugi: '어제 그 바질, 저녁에 다시 섰어! 도트가 옆 화분에 이슬을 나눠 줬고. 나만 혼자 끙끙댔네. 헤헤.',
        dot: '어제 이슬은 옆 화분이 마셨어. 무기가 오늘은 새벽에 먼저 나와 있더라.'}},
    {id: 'page', pair: ['bami', 'podo'], about: '같이 읽던 책의 책갈피', keep: 'tiff-slip',
      mood: {bami: 'blue', podo: 'thoughtful'},
      brief: {bami: '…포도랑 좀 그래. 같이 읽던 책 책갈피 일로.', podo: '밤이랑 좀 서먹해. 내가 책갈피를 떨어뜨렸거든.'},
      eased: {bami: '…아까 일은 풀었어. 고마워.', podo: '아까 일은 사과했어. 네가 다리를 놔 줬지.'},
      recall: {bami: '…마흔두 쪽 쪽지네. 그 책, 지금은 훨씬 뒤까지 읽었어.', podo: '마흔두 쪽 쪽지군. 그 뒤로 먼저 넘긴 적은 없어. 정말이야.'},
      doing: {bami: '책갈피를 손에 쥔 채 책을 펴지 못해요', podo: '책장을 앞뒤로 넘기며 쪽수를 찾아요'},
      tell: {bami: '…같이 읽던 책 말이야. 내 책갈피가 다른 쪽에 꽂혀 있었어. 포도가 먼저 읽다가 옮긴 것 같아. 별일 아닌데, 말을 못 하겠어.',
        podo: '뒷이야기가 궁금해서 세 장을 먼저 넘겼어. 그러다 밤이 책갈피를 떨어뜨렸는데 어디였는지 모르겠더라. 대충 꽂아 놨지. 그게 문제였던 것 같아.'},
      soft: {bami: '…일부러 그런 게 아니구나. 쪽수는 내가 기억해. 마흔두 쪽이야. 그렇게 전해 줄래.',
        podo: '밤이가 쪽수를 기억한대? 다행이다. 먼저 읽은 세 장 얘기는 입 다물고 있겠다고 전해 줘. 진지하게 하는 약속이야. …하하.'},
      mend: {bami: '…내가 갈게. 마흔두 쪽부터 다시 같이 읽자고 할래. 책갈피는 두 개 다 거기 꽂고.',
        podo: '내가 가서 사과하지. 세 장은 안 읽은 셈 치고 마흔두 쪽부터 같이 읽자고 하겠어.'},
      after: {bami: '어제 책갈피 일은 풀었어. 포도가 쪽수를 종이에 적어서 끼워 놨더라.',
        podo: '어제 일은 저녁에 사과했어. 이제 책갈피 옆에 쪽수를 적은 종이를 끼워 둬.'}},
    {id: 'hat', pair: ['nabi', 'tori'], about: '모자 모양 쿠키', keep: 'tiff-hat',
      mood: {nabi: 'embarrassed', tori: 'sulky'},
      brief: {nabi: '토리랑 좀 그럼. 내가 모자 쿠키로 농담을 했거든.', tori: '나비랑 좀 그래. 내 모자 쿠키를 빵모자라잖아.'},
      eased: {nabi: '아까 일? 풀었음. 네 덕.', tori: '아까 일은 됐어. 네가 전해 준 덕이야.'},
      recall: {nabi: '그 도장이네. 요즘 쿠키는 누가 봐도 모자임.', tori: '모자챙 도장이군. 각도는 찍는 사람 마음이야. 그게 맞아.'},
      doing: {nabi: '쿠키 판을 앞에 두고 꼬리만 탁탁 쳐요', tori: '모자챙을 눌러 쓰고 등을 돌리고 있어요'},
      tell: {nabi: '토리가 찍어 준 모자챙 쿠키가 좀 눌렸길래 빵모자네, 했거든. 농담이었는데 토리가 가 버림. …내가 선을 좀 넘었나.',
        tori: '나비가 내 모자 쿠키를 보고 빵모자래. 챙 각도 맞추느라 세 번을 다시 찍었는데. 그, 화난 건 아니고. 각도가 좀 상했어.'},
      soft: {nabi: '세 번이나 다시 찍었대? 몰랐음. 그 쿠키, 사실 내가 제일 먼저 집어 먹었어. 맛있어서.',
        tori: '나비가 선 넘었다고 했어? 흠. 빵모자도 모자는 모자지. 나쁘게만 들을 건 아니었네.'},
      mend: {nabi: '가서 말할래. 다음 판은 토리가 각도 정하고 나는 굽기만 한다고. 빵모자 얘기는 안 함. 아마도 ㅋㅋ',
        tori: '내가 가지 뭐. 다음 판은 챙을 더 세워서 찍자고 할 거야. 이번엔 누가 봐도 모자게.'},
      after: {nabi: '어제? 토리가 저녁에 와서 챙을 더 세워서 찍고 감. 이번 건 진짜 모자 같았음.',
        tori: '어제 일은 됐어. 나비가 눌린 쿠키를 제일 먼저 먹었다더라. 그럼 됐지 뭐.'}},
    {id: 'pier', pair: ['dori', 'bibi'], about: '조약돌로 쌓던 작은 부두', keep: 'tiff-stone',
      mood: {dori: 'embarrassed', bibi: 'thoughtful'},
      brief: {dori: '비비한테 미안한 일이 있어. 내가 부두 돌을 무너뜨렸어.', bibi: '…도리랑 좀 그래. 쌓던 부두가 무너져서.'},
      eased: {dori: '아까 일은 풀었어! 전해 줘서 고마워!', bibi: '…풀었어. 고마워.'},
      recall: {dori: '그날 받침돌이다! 이제 배는 살살 띄워. 진짜야!', bibi: '그 돌이네. …그날 고마웠어.'},
      doing: {dori: '쪼그려 앉아 종이배를 접었다 폈다 해요', bibi: '무너진 돌을 말없이 하나씩 다시 올려요'},
      tell: {dori: '배를 세게 밀었더니 비비가 쌓아 둔 부두 돌이 와르르 무너졌어. 미안하다고 하려는데 비비가 말없이 다시 쌓기만 했어. 그래서, 때를 놓쳤어.',
        bibi: '돌은 다시 쌓으면 돼. …근데 수평 맞추는 데 오래 걸렸어. 도리는 배만 봤고.'},
      soft: {dori: '오래 걸렸대? 그렇지, 맨 아래 돌 고르는 것만 한참이었는데. 내가 그걸 한 번에 밀었구나.',
        bibi: '미안해하고 있다고? …알았어. 화 안 났다고 해.'},
      mend: {dori: '지금 가서 내가 돌 날라 줄게! 비비가 놓으라는 데만 놓을게. 배는 다 쌓은 다음에 살살 띄울 거야.',
        bibi: '…가서 같이 쌓자고 할게. 이번엔 배 닿는 자리를 더 넓게.'},
      after: {dori: '어제 무너뜨린 부두, 저녁에 비비랑 같이 다시 쌓았어! 이번 건 배가 두 척 닿아.',
        bibi: '어제 건 다시 쌓았어. 도리가 돌을 날랐고.'}},
    {id: 'cloud', pair: ['nunu', 'sori'], about: '지나가던 구름의 이름', keep: 'tiff-cloud',
      mood: {nunu: 'blue', sori: 'thoughtful'},
      brief: {nunu: '소리랑 말이 없어졌어어. 구름 이름 때문에.', sori: '누누랑 좀 서먹해… 구름 이름을 정하다가.'},
      eased: {nunu: '아까 일은 풀었어어. 고마워.', sori: '아까 일은 풀었어… 네 덕분이야.'},
      recall: {nunu: '푸딩 찻김 이름표다아. 긴 이름이라 더 좋아.', sori: '푸딩 찻김… 그 구름, 느려서 오래 봤지.'},
      doing: {nunu: '하늘을 올려다보다 말고 발끝만 봐요', sori: '식은 찻잔을 든 채 구름 쪽을 오래 봐요'},
      tell: {nunu: '저 구름 이름을 내가 푸딩이라고 했는데에, 소리는 찻김이 좋대. 그럼 찻김 하자 했더니 소리는 또 푸딩 하재. 서로 양보만 하다가 말이 없어졌어어.',
        sori: '누누가 푸딩이라고 했을 때 좋았어. 근데 나도 모르게 찻김이라고 해 버렸어. 누누가 바로 물러서길래 미안해서 나도 물러섰고. …그러다 구름만 지나갔네.'},
      soft: {nunu: '소리도 푸딩이 좋았대? 그런 줄 몰랐어어. 나는 찻김도 좋았는데.',
        sori: '누누가 찻김도 좋았대? …그럼 둘 다 좋았던 거네. 괜히 서로 물러섰어.'},
      mend: {nunu: '그럼 가서 말할래. 푸딩 찻김이라고 하자고오. 길어도 구름은 느리니까 괜찮아.',
        sori: '내가 갈게. 다음 구름은 이름을 둘 붙이자고. 지나가도 하나는 남게.'},
      after: {nunu: '어제 그 구름은 그냥 보내 줬어어. 오늘 건 소리랑 푸딩 찻김이라고 불렀어.',
        sori: '어제는 서로 물러서다 구름을 놓쳤어. 오늘은 이름을 둘 붙였지.'}}
  ];
  const mates = {};
  for (const s of scenes) {mates[s.pair[0]] = s.pair[1]; mates[s.pair[1]] = s.pair[0];}
  const hash = n => (Math.imul(n | 0, 2654435761) >>> 9);
  // One day in every four, and each pair in turn: a pair falls out about once in twenty-four days.
  function pick(day) {
    if (!Number.isFinite(day)) return null;
    const block = Math.floor(day / 4);
    return day - block * 4 === hash(block) % 4 ? scenes[((block % scenes.length) + scenes.length) % scenes.length] : null;
  }
  const nameOf = id => W.KkuljamCompanions?.list.find(p => p.id === id)?.name || '';
  function josa(word, a, b) {
    const n = String(word).charCodeAt(String(word).length - 1) - 0xac00;
    return word + (n >= 0 && n < 11172 && n % 28 ? a : b);
  }
  const dayNumber = dayKey => {const [y, m, d] = String(dayKey).split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000);};

  let book = null;
  const blank = () => ({v: 1, day: '', scene: '', heard: [], soft: '', made: false, last: null, log: [], mended: {}, given: []});
  function load() {
    if (book) return book;
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (s && s.v === 1 && typeof s.day === 'string' && Array.isArray(s.log)) {
        // whatever a save holds is brought back inside what this record can mean
        const names = v => Array.isArray(v) ? v.filter(id => typeof id === 'string' && Object.hasOwn(mates, id)) : [];
        const known = id => typeof id === 'string' && scenes.some(x => x.id === id);
        const entry = e => !!e && typeof e === 'object' && typeof e.day === 'string' && known(e.scene) && (e.how === 'helped' || e.how === 'own');
        book = {v: 1, day: s.day, scene: known(s.scene) ? s.scene : '', heard: names(s.heard), soft: names([s.soft])[0] || '', made: s.made === true,
          last: entry(s.last) ? {day: s.last.day, scene: s.last.scene, how: s.last.how, asked: names(s.last.asked)} : null,
          log: s.log.filter(entry).map(e => ({day: e.day, scene: e.scene, how: e.how})).slice(-24), mended: {}, given: []};
        // The list of past days is short, so the counts and the keepsakes are kept apart from it. A save from before
        // they were kept apart is counted from what its list still holds.
        const old = !s.mended || typeof s.mended !== 'object' || Array.isArray(s.mended);
        for (const x of scenes) {
          const n = old ? book.log.filter(e => e.scene === x.id && e.how === 'helped').length + (book.made && book.scene === x.id ? 1 : 0) : Number(s.mended[x.id]);
          if (Number.isSafeInteger(n) && n > 0) book.mended[x.id] = Math.min(n, 999);
        }
        book.given = Array.isArray(s.given) ? [...new Set(s.given.filter(known))] : Object.keys(book.mended);
      }
    } catch (_) {}
    return book || (book = blank());
  }
  function save() {try {localStorage.setItem(key, JSON.stringify(book)); return true;} catch (_) {return false;}}
  // Turn the page when the day changes: what was open yesterday is over, with help or without.
  function turn(dayKey) {
    const b = load();
    if (b.day === dayKey) return b;
    if (b.day && b.scene) {
      const entry = {day: b.day, scene: b.scene, how: b.made ? 'helped' : 'own'};
      b.log = [...b.log.filter(e => e.day !== b.day), entry].slice(-24);
      b.last = {...entry, asked: []};
    }
    const scene = pick(dayNumber(dayKey));
    b.day = dayKey; b.scene = scene ? scene.id : ''; b.heard = []; b.soft = ''; b.made = false;
    save();
    return b;
  }
  // The falling-out of the day, if there is one and both are in the village.
  function today(world) {
    if (!world?.dayKey) return null;
    const scene = pick(world.day);
    if (!scene || !scene.pair.every(id => world.residents?.some(r => r.id === id))) return null;
    const b = load();
    // reading does not write: the page is turned by the first thing the player does on the new day
    const state = b.day === world.dayKey && b.scene === scene.id ? b : {heard: [], soft: '', made: false};
    return {scene, state};
  }
  const open = world => {const t = !world?.quiet && today(world); return t && !t.state.made ? t : null;};
  function apart(a, b, world) {
    const w = world || lastWorld, t = w && open(w);
    return !!t && t.scene.pair.includes(a) && t.scene.pair.includes(b) && a !== b;
  }
  let lastWorld = null;
  // How the two look and what they are doing while it lasts. Called for every snapshot of the world.
  function color(world) {
    lastWorld = world;
    const t = open(world);
    if (!t) return world;
    for (const id of t.scene.pair) {
      const p = world.residents.find(r => r.id === id), other = t.scene.pair.find(x => x !== id);
      if (!p || !p.life) continue;
      if (p.partner === other) {p.partner = null; p.relation = null;}
      // one who has heard the other's heart is already half way back
      const eased = t.state.soft === id;
      p.life.emotion = eased ? 'thoughtful' : t.scene.mood[id];
      p.life.gesture = gestures[p.life.emotion] || p.life.gesture;
      if (!p.work && !p.resting) {p.activity = t.scene.doing[id]; p.line = '';}
      p.tiff = t.scene.id;
    }
    return world;
  }
  function reward(scene, place, world) {
    for (const id of scene.pair) W.KkulBonds?.mark?.(id, 'mediate', world.dayKey);
    let got = '';
    const rec = load();
    rec.mended[scene.id] = Math.min((rec.mended[scene.id] || 0) + 1, 999);
    // the keepsake of a pair's making up is given once; helping the same two again is its own reward.
    // Without it in hand it is still owed, and is given the next time.
    if (!rec.given.includes(scene.id) && scene.keep && W.KkulThings?.kinds?.[scene.keep]) {
      const res = W.KkulVillage?.collect?.(scene.keep, {source: 'tiff-' + scene.id, place: place || 'square'});
      if (res?.ok) {rec.given.push(scene.id); got = ' ' + josa(W.KkulThings.label(scene.keep), '을', '를') + ' 받았어요.' + (res.page ? ' ' + res.page : '');}
    }
    const [a, b] = scene.pair.map(nameOf);
    try {
      W.KkulKeepsakes?.add?.({kind: 'moment', resident: scene.pair[0], participants: scene.pair, from: 'together', place: place || 'square', action: 'mend',
        title: josa(a, '과', '와') + ' ' + b + '의 화해', text: scene.about + ' 때문에 서먹했던 둘의 얘기를 듣고 마음을 전해 줬어요.',
        source: ['tiff', world.dayKey, scene.id].join('/')});
    } catch (_) {}
    return got;
  }
  // told a page at a time where the dialogue box is small (village-bonds.js); in one piece without it
  const say = (id, spoken, told) => W.KkulBonds?.read ? W.KkulBonds.read(id, spoken, told) : '“' + spoken + '”' + (told ? ' ' + told : '');
  // the first time a skill is done here, the scene says which page of the shelf it was
  const page = (skill, id, world, by) => {const line = W.KkulSkills?.learn?.(skill, id, world.dayKey, by) || ''; return line ? ' ' + line : '';};
  /* What can be done about it with the neighbour in front of the player: one button at most.
     `run` changes the record and returns the sentence for the scene. */
  function offers(id, world, place) {
    if (!world?.dayKey || world.quiet || !mates[id] || W.KkulBonds?.reading?.(id)) return [];
    // a neighbour the player has not met yet says hello first: nobody tells a stranger about a falling-out
    if (W.KkulBonds?.met?.(id) === false) return [];
    // the page is turned here, by the first look at a neighbour on a new day, not by every snapshot of the world
    const b = turn(world.dayKey);
    const t = open(world), other = mates[id], otherName = nameOf(other), name = nameOf(id);
    if (t && t.scene.pair.includes(id)) {
      const scene = t.scene, st = t.state;
      const step = fn => () => {
        const b = turn(world.dayKey);
        if (b.scene !== scene.id || b.made) return '';
        const words = fn(b); save(); return words;
      };
      if (!st.heard.includes(id)) return [{id: 'tiff-ask', label: '무슨 일 있어?', run: step(b => {
        if (!b.heard.includes(id)) b.heard.push(id);
        W.KkulBonds?.mark?.(id, 'talk', world.dayKey);
        const both = b.heard.includes(other);
        // what was done, then (the first time) which page of the shelf it was, and last what can be done next
        return say(id, scene.tell[id], '끝까지 들었어요.' + (both ? ' 서로 짐작한 것과 실제 마음이 조금 달랐어요.' : '') +
          page('hear', id, world) + (both ? page('facts', id, world) : '') +
          (both ? ' 이제 마음을 전해 줄 수 있어요.' : ' ' + otherName + '의 얘기도 들어 볼 수 있어요.'));
      })}];
      if (!st.heard.includes(other)) return [];
      if (!st.soft) return [{id: 'tiff-carry', label: otherName + ' 마음 전하기', run: step(b => {
        b.soft = id;
        return say(id, scene.soft[id], '옳고 그름은 빼고 마음만 전했어요. ' + name + '의 얼굴이 조금 풀렸어요.' +
          page('validate', id, world) + ' ' + otherName + '에게도 전해 줄 수 있어요.');
      })}];
      if (st.soft !== id) return [{id: 'tiff-carry', label: otherName + ' 마음 전하기', run: step(b => {
        b.made = true;
        return say(id, scene.mend[id], josa(name, '이', '가') + ' 바라는 걸 말하러 갔어요. 둘이 다시 얘기하기로 했어요.' +
          page('ask', id, world, name) + reward(scene, place, world));
      })}];
      return [];
    }
    // the day after one that ended without help: each of the two tells how it went, once
    const last = b.last;
    if (last && last.how === 'own' && dayNumber(world.dayKey) - dayNumber(last.day) === 1 && !last.asked.includes(id)) {
      const scene = scenes.find(s => s.id === last.scene);
      if (scene?.pair.includes(id)) return [{id: 'tiff-after', label: '어제 일은?', run() {
        const now = turn(world.dayKey);
        if (!now.last || now.last.asked.includes(id)) return '';
        now.last.asked.push(id); save();
        return say(id, scene.after[id], '');
      }}];
    }
    return [];
  }
  // how many times the player helped this neighbour and their friend make up
  const helped = id => scenes.filter(s => s.pair.includes(id)).reduce((n, s) => n + (load().mended[s.id] || 0), 0);
  // what either of the two says on being shown the keepsake of their making up
  function recall(id, kind) {
    const scene = scenes.find(s => s.keep === kind);
    return scene && scene.pair.includes(id) && load().given.includes(scene.id) ? scene.recall[id] || '' : '';
  }
  const fresh = () => {try {return W.KkulWorld?.snapshot?.(new Date(), W.KkulVillage?.worldOptions?.() || {}) || null;} catch (_) {return null;}};
  /* Two who are not speaking today are not asked into the same room, where they would sit chatting as if nothing
     had happened. `guests` are those already asked. Once it is mended, or at night, both can come. */
  function keptApart(id, guests, world) {
    const mate = mates[id];
    if (!mate || !Array.isArray(guests) || !guests.includes(mate)) return '';
    return apart(id, mate, world || fresh() || lastWorld) ? mate : '';
  }
  function apartNote(id, guests, world) {
    const mate = keptApart(id, guests, world);
    return mate ? josa(nameOf(mate), '과', '와') + ' ' + josa(nameOf(id), '은', '는') + ' 오늘 서먹해요. 화해한 뒤에 같이 부를 수 있어요.' : '';
  }
  /* Typed instead of pressed: asked in their own words what is wrong, one of the two says what it is about, so that
     neither of them claims to know nothing of it. First in a line, then (asked again) the start of their side and
     the rest of it, taken from the telling. Nothing is recorded here: the steps of mending stay with the buttons.
     Only a question about the neighbour or the two of them is read; a line about the player's own day, about someone
     outside the village, or one that carries any word of hurt is left to the rest of the talk. */
  const mine = /(?:^|\s)(?:나|저)(?:\s|는|도|만|랑|처럼|한테|$)|(?:^|\s)(?:난|전|내|제)\s|내가|제가|우리\s*(?:엄마|아빠|반|팀|집|학교|회사)/;
  const others = /엄마|아빠|부모|친구|동생|언니|오빠|형이|형이랑|형한테|누나|선생|남친|여친|애인|회사|학교|상사|선배|후배|걔|그\s*애/;
  const hurt = /죽|자살|사라지|없어지|그었|때렸|때려|때린|맞았|맞고|아파|아픈|무서|울었|울고|토했|약\s*(?:을\s*)?먹|다쳤|피가/;
  const wrong = /무슨\s*일\s*(?:있어|있니|있냐|있었어|있는\s*거야|이야|인데|났어|이니)\s*[?？]*$|왜\s*그래\s*[?？]*$|왜\s*그러(?:고\s*있|는\s*거|니|냐)|왜\s*(?:혼자|말이?\s*없|시무룩|우울|뾰로통|화(?:났|나\s*있|내))|(?:기분|표정)[이은]?\s*(?:왜|안\s*좋아\s*보|별로\s*(?:여|야)\s*보|별로로\s*보)|(?:시무룩|우울|속상|슬퍼|화나|뾰로통|심란|힘들어|안\s*좋아|서먹)(?:해)?\s*보(?:여|이)|^(?:너\s*)?괜찮아\s*[?？]+$/;
  const fight = /싸웠|싸운|싸워|다퉜|다툰|다퉈|삐졌|삐진|화났|화난|서먹|사이\s*(?:가\s*)?(?:안\s*좋|나빠|틀어)/;
  const asking = /[?？]\s*$|왜|무슨|어쩌다/;
  function asked(id, text, world, history) {
    if (!mates[id] || typeof text !== 'string') return '';
    const s = text.replace(/\s+/g, ' ').trim();
    if (!s || s.length > 40 || mine.test(s) || others.test(s) || hurt.test(s)) return '';
    const mate = nameOf(mates[id]), pair = !!mate && s.includes(mate), question = /[?？]\s*$/.test(s);
    // a quarrel is only asked about with a question; "싸웠는데 …" is somebody telling their own
    const about = wrong.test(s) || fight.test(s) && asking.test(s) && (pair || question && s.length <= 16) ||
      pair && (/무슨\s*일|왜|같이\s*안|안\s*놀/.test(s) || new RegExp('^' + mate + '(?:이)?(?:는|은)?\\s*[?？]*$').test(s));
    if (!about) return '';
    const w = world || fresh() || lastWorld;
    const t = w && !w.quiet ? today(w) : null;
    if (!t || !t.scene.pair.includes(id)) return '';
    if (t.state.made) return t.scene.eased[id] || '';
    // what has not been said yet in this talk comes next, so the same line is not handed back three times
    const parts = String(t.scene.tell[id]).split(/(?<=[.?!])\s+/), said = (Array.isArray(history) ? history : []).filter(m => m && m.from !== 'me' && typeof m.text === 'string').map(m => m.text);
    const ways = [t.scene.brief[id], parts.slice(0, 2).join(' '), parts.slice(2).join(' ')].filter(Boolean);
    return ways.find(line => !said.some(x => x.includes(line))) || ways[0] || '';
  }
  function reset() {book = blank(); try {localStorage.removeItem(key); return true;} catch (_) {return false;}}
  W.KkulTiffs = Object.freeze({pick, today, apart, color, offers, helped, recall, asked, keptApart, apartNote, reset, mate: id => mates[id] || '',
    scenes: scenes.map(s => ({id: s.id, pair: s.pair.slice(), about: s.about, keep: s.keep})),
    lines: id => {const s = scenes.find(x => x.id === id); return s ? JSON.parse(JSON.stringify(s)) : null;}});
})();
