/* How close the player and each neighbour are.
   It only grows. No day away, no night's sleep and no missed hello takes anything back, and nobody is cold to the
   player: a neighbour who is slow to warm just keeps a little distance at first.
   Kept on the device: per neighbour, a count of shared moments and the day of the last ones. No words, no reasons. */
(() => {
  'use strict';
  const W = window, key = 'kkuljam.village.bonds.v1';
  const stages = ['어색한 사이', '인사하는 사이', '편한 사이', '친한 사이'];
  // shared moments it takes to reach each stage: some are easy from the first hello, some take their time
  const need = {open: [0, 0, 3, 8], even: [0, 2, 6, 12], slow: [0, 3, 8, 15]};
  const temper = {mugi: 'open', dori: 'open', nabi: 'open', jadu: 'open', tori: 'open', nunu: 'even', dot: 'even', podo: 'even',
    bami: 'slow', bibi: 'slow', sori: 'slow', miyu: 'slow'};
  const paceWords = {open: '금방 말을 트는 편', even: '몇 번 보면 편해지는 편', slow: '천천히 가까워지는 편'};
  // a day gives a neighbour at most two moments, and only of different kinds: nothing to grind, nothing to hurry
  const kinds = ['talk', 'dm', 'together', 'gift', 'show', 'mediate', 'season'];
  // how much more (or less) a neighbour comes over to say hello first
  const leans = [-.3, -.08, .04, .12];

  /* What each neighbour does once, when a stage is reached. [1] a first easy word (only those who start shy have one),
     [2] the habit they keep for people they are at ease with, and the thing they pick out, [3] what they say to a friend. */
  const moments = {
    mugi: {2: ['이리 와 봐. 이 화분 뒤쪽에 새순 났어. 아직 아무한테도 안 보여 줬는데. 박하도 한 줄기 가져가.', 'mint'],
      3: ['있잖아, 새순 나면 누구한테 먼저 보여 줄지 이제 안 고민해. 너야.']},
    bami: {1: ['…저기. 이제 네 이름, 안 머뭇거리고 부를 수 있을 것 같아.'],
      2: ['…여기 앉아도 돼. 종이 한 장 접어 놨어. 쓸 데 있으면 써.', 'paper'],
      3: ['편지 말이야. 너한테 쓰는 건 고쳐 쓰지 않아도 돼서 좋아.']},
    nabi: {2: ['이거 봐. 오늘 제일 잘된 거. 옆구리 터진 건 원래 그런 모양임. 하나 가져가.', 'cookie'],
      3: ['망한 반죽은 원래 아무한테도 안 보여 줌. 넌 봐도 됨. 친구니까 ㅋㅋ']},
    dori: {2: ['너도 이제 우리 배 선원이야! 아, 말 안 했나? 방금 정했어. 자, 배 접을 종이.', 'paper'],
      3: ['배 이름 정할 때 너도 불러야지! 선원 말고, 그, 같이 정하는 친구로.']},
    tori: {2: ['잠깐. 이거, 모자 안에 넣어 뒀던 건데. 꼭지가 제일 반듯한 알이야. 너 가져.', 'acorn'],
      3: ['모자 벗은 거 본 사람 별로 없어. 너는 봐도 돼. 각도 얘기는 하지 말고.']},
    nunu: {1: ['아, 너구나아. 이제 발소리로 알겠어.'],
      2: ['여기 반 비워 놨어어. 볕 드는 쪽이 네 자리. 코코아도 한 잔 있어.', 'cacao'],
      3: ['네 옆에선 하품이 더 편하게 나와아. 좋은 뜻이야.']},
    bibi: {1: ['…왔어. 저 돌, 어제 네가 보던 거 맞지.'],
      2: ['…이거. 평평한 쪽이 아래야. 잘 서.', 'pebble'],
      3: ['너랑은 말 안 해도 돼서 편해. 그것만.']},
    dot: {1: ['네가 오면 병에 비친 색이 조금 달라져. 이제 알아보겠어.'],
      2: ['아까 찍은 사진 구석에 네 그림자가 있더라. 꽃잎 모양이었어. 그래서, 이거.', 'petal'],
      3: ['네가 찍힌 사진은 구석 말고 가운데부터 봐. 이상하지.']},
    podo: {1: ['또 왔네. 반갑다는 뜻이야. 말이 짧았지. 하하.'],
      2: ['읽던 데를 펴 뒀어. 네가 오면 거기서부터 같이 보려고. 이 꽃갈피는 네 거 해.', 'press'],
      3: ['책을 빌려주는 건 쉬운데 읽던 데를 보여 주는 건 어렵거든. 너한텐 괜찮더라. …방금 좀 진지했나. 하하.']},
    sori: {1: ['아, 그 발걸음. 서두르는 사람이 아니라는 건 이제 알아.'],
      2: ['먼저 가도 돼. 나는 천천히 갈게. 아, 차는 한 잔 따라 놨어. 식어도 맛있는 걸로.', 'tea'],
      3: ['같이 있으면 차가 식는 줄도 몰라. 그래도 괜찮은 사람이 너야.']},
    miyu: {1: ['또 너네. 뭐, 인사 정도는 내가 먼저 해도 되겠어.'],
      2: ['거기 말고 여기 앉아. 빛이 이쪽이 낫거든. 그리고 이 리본, 네 쪽에 더 어울려서 골라 뒀어.', 'ribbon-sky'],
      3: ['리본 고를 때 의견을 물어볼 사람이 생겼네. 그게 너라는 건, 꽤 까다롭게 고른 거야.']},
    jadu: {2: ['있잖아, 네 옷 색에 맞는 꽃 봐 뒀는데 한번 대 봐도 돼? 싫으면 손에 들고만 있어도 예뻐.', 'daisy'],
      3: ['무슨 일 있으면 내가 네 편인 거 알지? 이제 말 안 해도 알 것 같지만, 그래도 말해 둘래.']}
  };
  // the note book: what the player comes to know. [first looks at, does not care for, habit with people at ease]
  const known = {
    mugi: ['잎 뒷면과 흙의 물기', '새 잎을 꺾는 손', '화분을 살짝 돌려 혼자 찾은 새순을 보여 줘요.'],
    bami: ['편지지의 접힌 선', '읽다가 말이 끊기는 순간', '길게 묻는 대신 종이를 접고 옆자리를 비워요.'],
    nabi: ['과자에 남은 앞발 자국', '누가 떼어 간 바삭한 가장자리', '망한 반죽도 제일 잘된 모양이라며 먼저 보여 줘요.'],
    dori: ['갈라지는 물살', '기울어 잠긴 종이배', '옆 사람을 당연한 듯 배의 선원에 넣어요.'],
    tori: ['도토리 꼭지와 둥근 빵', '눌린 모자', '잘 고른 도토리 하나를 모자에서 꺼내요.'],
    nunu: ['볕이 반쯤 드는 방석', '갑자기 걷히는 담요', '눕던 자리 반을 내줘요.'],
    bibi: ['돌의 평평한 면', '흔들리는 받침', '먼저 받쳐 준 다음 작게 끄덕여요.'],
    dot: ['병 안에 거꾸로 든 얼굴', '유리에 남은 손자국', '사진 속 엉뚱한 구석을 콕 짚어 줘요.'],
    podo: ['접힌 장과 책갈피', '잃어버린 쪽수', '같이 읽다 멈춘 자리를 펴서 곁에 둬요.'],
    sori: ['식어 가는 차와 낮은 그늘', '뜨거운 첫 모금', '기다릴 필요 없다고 먼저 말해요.'],
    miyu: ['향이 좋은 꽃과 남의 목도리 매듭', '향 없는 꽃을 억지로 칭찬하기', '어울리는 것을 골라 주고 자기 자리를 내줘요.'],
    jadu: ['갓 핀 꽃과 남의 옷 색', '묻지 않고 남의 것을 꾸미기', '꾸미기 전에 먼저 묻고 어울리는 꽃을 골라 둬요.']
  };

  let book = null;
  function load() {
    if (book) return book;
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (s && s.v === 1 && s.peers && typeof s.peers === 'object' && !Array.isArray(s.peers)) book = s;
    } catch (_) {}
    return book || (book = {v: 1, peers: {}});
  }
  function save() {try {localStorage.setItem(key, JSON.stringify(book)); return true;} catch (_) {return false;}}
  const pad = n => String(n).padStart(2, '0');
  function today() {
    const d = W.KkulRhythm?.dateFor?.(new Date()) || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  const start = id => need[temper[id]][1] === 0 ? 1 : 0;
  function peer(id) {
    const b = load(), p = b.peers[id];
    if (p && typeof p === 'object' && Number.isFinite(p.points)) {
      // whatever a save holds is brought back inside what this record can mean
      const last = stages.length - 1, within = v => Number.isInteger(v) ? Math.max(start(id), Math.min(last, v)) : start(id);
      p.points = Math.max(0, Math.min(99, Math.floor(p.points)));
      p.kinds = Array.isArray(p.kinds) ? p.kinds.filter(k => kinds.includes(k)).slice(0, 2) : [];
      if (typeof p.day !== 'string') p.day = '';
      p.top = within(p.top); p.shown = within(p.shown);
      return p;
    }
    return b.peers[id] = {points: 0, day: '', kinds: [], top: start(id), shown: start(id)};
  }
  // A shared moment with a neighbour. Returns true when it counted.
  function mark(id, kind, day = today()) {
    if (!Object.hasOwn(temper, id) || !kinds.includes(kind) || typeof day !== 'string') return false;
    const p = peer(id);
    if (p.day !== day) {p.day = day; p.kinds = [];}
    if (p.kinds.includes(kind) || p.kinds.length >= 2) return false;
    p.kinds.push(kind); p.points = Math.min(99, p.points + 1);
    stage(id); save(); refreshBadge(id);
    return true;
  }
  // Messages and keepsakes from before this record began already say something about how close two are.
  function older(id) {
    let b = 0;
    try {b = Number(W.KkulDMStore?.bondFor?.(id)) || 0;} catch (_) {}
    return b >= 2 ? 2 : b >= 1 ? 1 : 0;
  }
  function stage(id) {
    if (!Object.hasOwn(temper, id)) return 0;
    const p = peer(id), t = need[temper[id]];
    let s = 0;
    for (let i = 1; i < t.length; i++) if (p.points >= t[i]) s = i;
    s = Math.max(s, older(id), p.top);
    // the highest stage reached is kept: a reload, a cleared message box or a setting never moves two apart again
    if (s > p.top) {p.top = s; save();}
    return s;
  }
  // A sociable neighbour is still a stranger. Seeing a face and earning a shared moment are separate.
  // First sight, introducing oneself, a familiar face, at ease, close friends.
  const greetings = {
    mugi: ['어? 우리 처음 보지?', '난 무기야. 반가워!', '어, 또 만났네!', '안녕~ 여기야.', '아, 너였구나 ㅎㅎ'],
    bami: ['어… 누구야?', '난 밤이야.', '아, 안녕.', '응, 또 보네.', '왔네. 반갑다.'],
    nabi: ['안뇽! 넌 누구야?', '난 나비야 ㅎㅎ', '앗 또 봤다!', '하잉 ㅋㅋ', '야아 ㅋㅋ 반가워!'],
    dori: ['어! 누구야!', '난 도리! 반가워!', '어! 또 만났다!', '오 왔어?!', '야! 여기 여기!'],
    tori: ['어? 처음 보는데?', '난 토리!', '어, 너다!', '또 만났네 ㅋㅋ', '야 ㅋㅋ 잘 왔다'],
    nunu: ['으응… 우리 어디서 봤나아?', '나는 누누야아.', '아, 또 봤다아.', '왔어어?', '헤헤, 옆에 와아.'],
    bibi: ['누구…?', '난 비비.', '아. 너구나.', '안녕. 또 보네.', '어. 너네 ㅎㅎ'],
    dot: ['앗, 처음 보는 얼굴이다!', '난 도트야!', '또 만났다 ㅎㅎ', '어? 왔네!', '여기야, 여기!'],
    podo: ['안녕. 처음 보는 것 같은데?', '나는 포도라고 해.', '안녕, 또 보네.', '오, 안녕.', '어, 잘 왔어.'],
    sori: ['저기… 처음 왔어?', '나는… 소리야.', '안녕…!', '아, 왔구나.', '히히. 너구나.'],
    miyu: ['…넌 누구야?', '난 미유.', '또 너네?', '어, 왔어?', '뭐야 ㅋㅋ 보니까 좋네.'],
    jadu: ['어라? 넌 누구야?', '난 디엉이야! 반가워!', '안뇽! 또 보네!', '어이, 왔어?', '왔냐 ㅋㅋ 이쪽이야!']
  };
  function met(id) {
    if (!Object.hasOwn(temper, id)) return false;
    const p = peer(id);
    if (p.seen || p.points || p.top > start(id)) return true;
    // Pre-bond saves can have one reply or one shared photo. An unsolicited letter isn't a meeting.
    const archive = W.KkulKeepsakes;
    return !!(W.KkulDMStore?.hasSpoken?.(id) || older(id) ||
      (archive?.policy?.().keepsakes && archive.items(id).some(i => i.from === 'together' || i.kind === 'gift' && i.from === 'me')));
  }
  function notice(id) {
    if (!Object.hasOwn(temper, id)) return;
    const p = peer(id);
    if (!p.seen) {p.seen = true; save(); refreshBadge(id);}
  }
  const newArrival = () => !Object.values(load().peers).some(p => p?.seen || p?.points > 0);
  const profileName = () => W.KkulAvatar?.get?.()?.name?.trim() || '';
  const lastHello = new Map();
  function opening(id, quiet = false) {
    if (!Object.hasOwn(greetings, id)) return '';
    const lines = greetings[id];
    if (!met(id)) return quiet ? (temper[id] === 'slow' ? '…안녕. 처음 보지?' : '어, 처음 보네. 안녕~') : lines[0];
    const s = stage(id);
    if (quiet || s >= 2 && W.KkulFriendship?.quiet()) return s >= 2 ? '왔구나. 잘 왔어.' : '아, 안녕.';
    let text = lines[Math.max(2, s + 1)];
    // Alternate with short everyday hellos. No name calls before the two have got to know each other.
    if (text === lastHello.get(id)) {
      const n = profileName();
      text = s >= 2 && n ? '어, ' + josa(n, '이다', '다') + (temper[id] === 'slow' ? '.' : '!') :
        W.KkulTurn?.openHello?.(id) || '안녕!';
    }
    lastHello.set(id, text);
    return text;
  }
  function introduction(id, rest, history, hi) {
    if (!Object.hasOwn(greetings, id)) return '';
    const [first, self] = greetings[id];
    const prev = history?.at(-1);
    const invited = prev?.from === 'pal' && (!Object.hasOwn(temper, prev.id) || prev.id === id) &&
      (prev.beat?.act === 'intro' || prev.text === first);
    const firstTurn = !met(id);
    const intro = firstTurn || invited;
    const asksWho = /^(?:(?:너|넌|너는|네|니|그쪽)(?:의)?)?(?:(?:이름|이름이|이름은|이름좀)(?:뭐(?:야|니|임|예요|에요|더라)?|어떻게돼|알려줘)|누구(?:야|니|세요|임|더라)?)$/.test(rest);
    const asksFirst = /^(?:우리|우린|우리가|저희)?(?:오늘)?(?:처음(?:이야|이지|보지|보는거지|뵙죠|봐)|초면(?:이지|인가|이야))$/.test(rest);
    if (asksWho) return self;
    if (invited && /^(?:그건|이름은|내이름은)?(?:비밀(?:이야)?|안알려줄래|나중에알려줄게|말하기싫어)$/.test(rest))
      return temper[id] === 'slow' ? '응, 그래.' : '그래 ㅎㅎ 반가워!';
    if (invited && /^(?:응+|엉|웅+|ㅇㅇ|맞아|넹?|처음|처음이야|오늘왔어|나오늘처음왔어)$/.test(rest)) return self;
    if (asksFirst) return intro ? '응, ' + self : prev?.text?.endsWith(self) ? '응, 오늘 처음 봤지.' :
      '전에 한 번 봤어' + (temper[id] === 'slow' ? '.' : ' ㅎㅎ');
    // A short answer to "who are you?" can be a name. Never write it into the avatar or the relationship book.
    const mine = profileName();
    const token = rest.replace(/^(?:아|어|응|웅)(?=난|나|저|내이름)/,'').replace(/(?:너는누구야|넌누구야|너이름은|넌|너는|너도)$/,'');
    const shared = mine && [mine,'나'+mine,'난'+mine,'나는'+mine,'내이름은'+mine].some(n =>
      token === n || ['야','이야','예요','이에요','입니다','라고해','이라고해'].some(end => token === n+end));
    const tells = /^(?:(?:내|제)이름은|(?:나|저)(?:는)?|난|전)[가-힣a-zA-Z]{1,8}(?:이?라고해(?:요)?|입니다)$/.test(token);
    const short = (invited || firstTurn || prev?.text?.endsWith(self)) &&
      /^(?:나는|난|저는|나|내이름은)[가-힣]{1,4}(?:이?야|이에요|예요)$/.test(token) &&
      !/(?:거야|꺼야|중이야|뭐야|말이야|어디야|누구야|처음이야|아니야|진짜야|싫어|잘거|좋아|잠|피곤|발표|고민|걱정|오늘|내일)/.test(token);
    if (shared || tells || short || invited && /^(?:나|나요|넌|너는|나야|나는|나말이야|나말하는거야|처음왔어|나처음왔어)$/.test(rest)) {
      if (prev?.text?.endsWith(self) && !/(넌|너는|너이름은|누구야)$/.test(rest))
        return temper[id] === 'slow' ? '응. 반가워.' : '반가워 ㅎㅎ';
      if (shared && intro) {
        if (id === 'mugi' || id === 'nunu') return josa(mine, '이구나', '구나') + '! ' + self;
        if (id === 'miyu') return mine + '? ' + self;
        if (id === 'dori' || id === 'dot') return mine + '! ' + self;
      }
      return self;
    }
    if (/^(?:만나서)?(?:반가워+|반가워요|반가웡|반갑다|방가방가)$/.test(rest))
      return intro ? self : temper[id] === 'slow' ? '응, 나도.' : '나도! ㅎㅎ';
    if (!hi) return '';
    if (invited) return self;
    if (firstTurn) return first;
    if (stage(id) >= 2 && prev?.text !== greetings[id][stage(id)+1] && prev?.beat?.act !== 'greet') return opening(id);
    return '';
  }

  function stageName(id) {
    if (!met(id)) return '아직 만나기 전';
    const p = peer(id), s = stage(id);
    return p.seen && !p.points && s <= start(id) ? '얼굴만 아는 사이' : stages[s];
  }
  const lean = id => Object.hasOwn(temper, id) ? leans[stage(id)] : 0;
  const pending = id => Object.hasOwn(temper, id) && stage(id) > peer(id).shown && !!moments[id][stage(id)];
  const nameOf = id => W.KkuljamCompanions?.list.find(p => p.id === id)?.name || '';
  function josa(word, a, b) {
    const n = String(word).charCodeAt(String(word).length - 1) - 0xac00;
    return word + (n >= 0 && n < 11172 && n % 28 ? a : b);
  }

  /* A dialogue box holds about four short lines, so longer talk is told a page at a time: the first page comes back
     from `read`, and while pages are left the only button with that neighbour is the one that turns the page. */
  const PAGE = 36;
  function pagesOf(spoken, told) {
    const out = [], sentences = [];
    let cur = '';
    for (const word of String(spoken || '').split(/\s+/).filter(Boolean)) {
      cur = cur ? cur + ' ' + word : word;
      if (/[.?!]$/.test(word)) {sentences.push(cur); cur = '';}
    }
    if (cur) sentences.push(cur);
    cur = '';
    for (const s of sentences) {
      if (cur && (cur + ' ' + s).length > PAGE) {out.push('“' + cur + '”'); cur = s;}
      else cur = cur ? cur + ' ' + s : s;
    }
    if (cur) out.push('“' + cur + '”');
    // what is told about it afterwards goes on a sentence at a time too; a bracketed count stays with its sentence
    const after = [];
    cur = '';
    for (const word of String(told || '').split(/\s+/).filter(Boolean)) {
      cur = cur ? cur + ' ' + word : word;
      if (/[.?!)]$/.test(word)) {
        // the count is kept whole on one line of the box: its own spaces do not break
        if (cur.startsWith('(') && after.length) after[after.length - 1] += ' ' + cur.replace(/ /g, '\u00a0'); else after.push(cur);
        cur = '';
      }
    }
    if (cur) after.push(cur);
    for (const s of after) {
      const last = out[out.length - 1];
      if (last && (last + ' ' + s).length <= PAGE) out[out.length - 1] = last + ' ' + s; else out.push(s);
    }
    return out;
  }
  // A telling left in the middle is dropped after a while, so it never waits for someone who walked away.
  const HOLD = 90000;
  // The page in the box is given a moment to be read before a neighbour passing by may take the box.
  const LINGER = 12000;
  let reading = null, heard = null, tellings = 0;
  function read(id, spoken, told) {
    const pages = pagesOf(spoken, told);
    reading = pages.length > 1 ? {id, pages: pages.slice(1), at: Date.now()} : null;
    heard = pages.length ? {id, at: Date.now(), n: ++tellings} : null;
    return pages[0] || '';
  }
  const telling = () => {if (reading && Date.now() - reading.at > HOLD) reading = null; return !!reading;};
  const isReading = id => telling() && reading.id === id;
  function more(id) {
    if (!isReading(id)) {reading = null; return [];}
    return [{id: 'bond-next', label: '계속 듣기', run() {
      if (!isReading(id)) return '';
      const page = reading.pages.shift();
      if (reading.pages.length) reading.at = Date.now(); else reading = null;
      if (heard) heard.at = Date.now();
      return page || '';
    }}];
  }
  // Which telling of this neighbour's is in the box now (0 for none): while pages are left, and a moment after the last one.
  const hearing = id => !heard || heard.id !== id ? 0 : isReading(id) || Date.now() - heard.at < LINGER ? heard.n : 0;

  /* What the neighbour in front of the player offers because of how close they have become: one button at most.
     `run` changes the record and returns the sentence for the scene. */
  function offers(id, world, place) {
    const turning = more(id);
    if (turning.length) return turning;
    if (!pending(id) || world?.quiet) return [];
    const s = stage(id), [line, gift] = moments[id][s], name = nameOf(id);
    return [{id: 'bond-moment', label: gift ? '보여 주는 것 보기' : '할 말 들어 보기', run() {
      if (!pending(id)) return '';
      const p = peer(id); p.shown = s; save();
      let got = '', page = '';
      if (gift) {
        const res = W.KkulVillage?.collect?.(gift, {source: 'bond-' + id + '-' + s, place: place || 'square'});
        if (res?.ok) {
          const label = gift === 'paper' ? '포장지 한 장' : W.KkulThings?.label?.(gift) || '';
          got = label ? josa(label, '을', '를') + ' 받았어요. ' : '';
          page = res.page ? ' ' + res.page : '';
          try {W.KkulKeepsakes?.add?.({kind: 'gift', resident: id, title: label, place: place || 'square', from: 'friend', source: 'bond/' + id + '/' + s});} catch (_) {}
        }
      }
      return read(id, line, got + josa(name, '과', '와') + ' ' + stages[s] + '가 됐어요.' + page);
    }}];
  }

  // The bottom panel stays mounted under the conversation. Keep its label current without redrawing the scene.
  function refreshBadge(id) {
    const tag = W.document?.querySelector?.('[data-v="bond-stage"]');
    if (tag?.dataset.peer !== id) return;
    tag.dataset.stage = String(stage(id));
    if (tag.firstChild) tag.firstChild.nodeValue = stageName(id);
  }
  // the stage word beside the neighbour's name
  function badge(box, id, world) {
    if (!box || !Object.hasOwn(temper, id)) return null;
    const tag = document.createElement('span');
    tag.className = 'kb-stage'; tag.dataset.stage = String(met(id) ? stage(id) : 0); tag.dataset.v = 'bond-stage'; tag.dataset.peer = id;
    tag.textContent = stageName(id);
    // a dot when there is something new to hear, or the day's weather has brought something to do together
    if (pending(id) || W.KkulSkies?.waiting?.(id, world)) {const dot = document.createElement('i'); dot.className = 'kb-new'; dot.setAttribute('aria-label', '새 이야기'); tag.append(dot);}
    box.append(tag);
    return tag;
  }

  // the neighbours' note book
  function page(panel, world) {
    if (!panel) return;
    const el = (tag, cls, text) => {const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n;};
    const list = el('div', 'kb-book');
    const people = (world?.residents || W.KkuljamCompanions?.list || []).filter(r => Object.hasOwn(temper, r.id));
    const close = people.filter(r => stage(r.id) >= 2).length;
    panel.append(el('p', 'kb-lead', close ? '편하게 지내는 이웃이 ' + close + '명이에요. 사이는 한번 가까워지면 멀어지지 않아요.' : '같이 보낸 날만큼 천천히 가까워져요. 사이는 한번 가까워지면 멀어지지 않아요.'));
    const sky = W.KkulSkies?.note?.(world);
    if (sky) {const line = el('p', 'kb-today', sky); line.dataset.v = 'bond-today'; panel.append(line);}
    for (const r of people) {
      const s = met(r.id) ? stage(r.id) : 0, card = el('section', 'kb-card'), head = el('div', 'kb-head');
      card.dataset.v = 'bond-card-' + r.id; card.dataset.stage = String(s);
      const face = el('canvas', 'kb-face'); face.width = face.height = 32; face.setAttribute('aria-hidden', 'true');
      try {W.KkuljamCompanions.draw(face.getContext('2d'), r.id, 0, 0, s >= 2 ? 'happy' : 'awake');} catch (_) {}
      const title = el('div', 'kb-title');
      title.append(el('strong', 'kb-name', r.name), el('span', 'kb-word', stageName(r.id)));
      const pips = el('span', 'kb-pips'); pips.setAttribute('role', 'img'); pips.setAttribute('aria-label', '네 단계 가운데 ' + (s + 1) + '단계');
      for (let i = 0; i < stages.length; i++) pips.append(el('i', i <= s ? 'on' : ''));
      title.append(pips);
      head.append(face, title); card.append(head);
      const facts = el('dl', 'kb-facts'), k = known[r.id];
      const row = (label, text, open) => {const dt = el('dt', '', label), dd = el('dd', open ? '' : 'kb-blank', open ? text : '아직 몰라요'); facts.append(dt, dd);};
      row('성격', paceWords[temper[r.id]], true);
      row('먼저 보는 것', k[0], s >= 1);
      row('별로인 것', k[1], s >= 2);
      row('가까워지면', k[2], s >= 2);
      const mate = W.KkulTiffs?.mate?.(r.id);
      if (mate) row('단짝', nameOf(mate), s >= 1);
      const helped = W.KkulTiffs?.helped?.(r.id) || 0;
      if (helped) row('화해를 도운 날', helped + '번', true);
      const skies = W.KkulSkies?.heard?.(r.id).length || 0;
      if (skies) row('들은 하늘 얘기', skies + ' / ' + W.KkulSkies.total, true);
      if (s >= 3 && peer(r.id).shown >= 3) row('들은 말', '“' + moments[r.id][3][0] + '”', true);
      card.append(facts); list.append(card);
    }
    panel.append(list);
  }

  /* A keepsake of a day spent with someone was not found lying about, so nobody asks whose it was. Shown one, a
     neighbour who was not there asks after the day; given one, they say where it will go. [shown, given] */
  const mementos = {
    mugi: ['어, 누구랑 같이 한 날 받은 거지? 좋은 날이었겠다.', '나 줘도 돼? 고마워. 화분 옆에 잘 둘게.'],
    bami: ['…기념으로 받은 거구나. 그날 얘기, 나중에 들려줘.', '…나한테? 고마워. 편지 상자에 넣어 둘게.'],
    nabi: ['오, 기념품이네. 그날 간식은 뭐였어?', '내 거야? 접수. 장부 옆에 둘게.'],
    dori: ['와, 같이 놀고 받은 거야? 다음엔 나도 끼워 줘!', '진짜 줘도 돼? 고마워! 손수건에 싸 둘게!'],
    tori: ['흠, 사연 있는 물건이군. 그런 건 높은 데 둬야 해.', '접수. 모자 옆 제일 좋은 자리에 두겠어.'],
    nunu: ['으응, 좋은 날 받은 거구나아. 보기만 해도 포근해.', '고마워어. 머리맡에 둘게.'],
    bibi: ['…기념이네. 잘 챙겨 둬.', '줘도 되는 거야? …고마워. 잘 둘게.'],
    dot: ['그날이 안에 들어 있는 것 같아. 빛에 비춰 봐도 돼?', '고마워. 병 옆에 두고 볼게.'],
    podo: ['이런 건 날짜를 적어 두면 좋아. 어느 날이었어?', '고마워. 책상 위에 올려 둘게.'],
    sori: ['응… 그날 소리가 남아 있을 것 같아. 천천히 볼게.', '고마워… 찻잔 옆에 둘게.'],
    miyu: ['기념으로 받은 거네. 이런 건 아무 데나 두면 안 돼.', '나 주는 거야? 알아, 아끼던 거지. 상자에 넣어 둘게.'],
    jadu: ['우와, 기념품이다. 리본 묶어서 걸어 두면 예쁘겠다.', '고마워. 창가에 걸어 둘게.']
  };
  const memento = (id, how) => mementos[id]?.[how === 'give' ? 1 : 0] || '';

  // One surprise per neighbour per day across both channels. No chat text in the ledger.
  function takePlayfulTurn(id) {
    if (!met(id) || stage(id) < 2) return false;
    const p = peer(id), day = today();
    if (p.played === day) return false;
    p.played = day; save(); return true;
  }
  function reset() {W.KkulFriendship?.reset(); lastHello.clear(); reading = null; heard = null; book = {v: 1, peers: {}}; try {localStorage.removeItem(key); return true;} catch (_) {return false;}}
  W.KkulBonds = Object.freeze({met, notice, takePlayfulTurn, newArrival, opening, introduction, mark, stage, stageName, lean, pending, offers, badge, page, reset, stages, need, kinds, read, more, reading: isReading, telling, hearing, pagesOf, pageSize: PAGE, memento,
    temper: id => temper[id], moment: (id, s) => moments[id]?.[s]?.slice() || null, known: id => known[id]?.slice() || null,
    points: id => Object.hasOwn(temper, id) ? peer(id).points : 0, ids: Object.keys(temper)});
})();
