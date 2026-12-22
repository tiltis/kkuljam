// A shared voice for a doorstep, a chance encounter and a private conversation.
// Feet and gifts still belong to the simulation. A joke can never start an activity.
(() => {
  'use strict';
  const W = window;
  // Pace is how often this friend feels like dropping by. Each joke has its own second beat.
  // Nothing in these lines presumes a visit, a possession or something the player disclosed.
  const voices = {
    mugi: {
      pace: 3, gesture: 'wave',
      visit: ['같이 창밖 좀 보자. 놀러 가도 돼?', '나 너랑 수다 떨고 싶다. 가도 돼?'],
      fond: ['나도! 만나니까 좋다.', '나두 ㅎㅎ 너랑은 별 얘기 안 해도 재밌어.'],
      soft: '응. 우리 말없이 좀 있자.',
      bits: [['나 키 좀 큰 것 같지? 잎 끝까지 재면.', '쉿. 까치발은 못 본 걸로 해 줘 ㅋㅋ'], ['나도 화분에 들어가면 쑥쑥 크려나?', '일단 화분엔 안 들어가더라 ㅋㅋ']]
    },
    bami: {
      pace: 1, gesture: 'hide',
      visit: ['네 방에서 같이 책 읽어도 돼?', '나 잠깐 갈까? 각자 딴짓해도 좋고.'],
      fond: ['응. 나도 반가워.', '나도. 너 보니까 말이 좀 많아지네.'],
      soft: '응. 눈 좀 붙여. 얘긴 나중에 해도 돼.',
      bits: [['내가 말이 좀 없지. 지금도 한참 떠드는 중이야.', '오늘치 수다 다 떨었다 ㅎㅎ'], ['내가 라디오 진행하면 첫 곡은 정해 뒀어.', '제일 긴 거. 그래야 덜 떨려.']]
    },
    nabi: {
      pace: 4, gesture: 'laugh',
      visit: ['나 놀러 가도 돼? 같이 좀 뒹굴자!', '똑똑! 나랑 놀 사람 혹시 집에 있나요~'],
      fond: ['헤헤 나도 반가워!', '나두!! 아 이거 내가 먼저 말하려 했는데 ㅋㅋ'],
      soft: '응응. 오늘은 나도 목소리 좀 낮출게.',
      bits: [['나랑 협동 게임 하면 절대 길 잃을 일 없음.', '시작하자마자 내가 둘 다 떨어뜨림 ㅋㅋ'], ['우리 둘이 빵집 하면 딱이겠다. 넌 사장, 난 시식.', '월급도 빵으로 받을게 ㅋㅋ']]
    },
    dori: {
      pace: 4, gesture: 'wave',
      visit: ['나 잠깐 놀러 갈까?', '야! 너네 방까지 뛰어가도 돼?'],
      fond: ['나도! 잘 만났다!', '나도나도!! 좋다, 그치?'],
      soft: '오케이. 오늘은 여기까지!',
      bits: [['눈싸움 하자. 아 잠깐 나 벌써 깜빡였어.', '방금 건 연습 경기야 ㅋㅋ'], ['나랑 가위바위보 하면 네가 이길걸?', '나 맨날 주먹 내거든. 아차.']]
    },
    tori: {
      pace: 3, gesture: 'laugh',
      visit: ['너네 방 구경 가도 돼?', '나 갈까? 모자 벗고 들어갈게 ㅋㅋ'],
      fond: ['나도 ㅎㅎ', '나도! 어쩐지 네 얘기만 하면 웃음이 나더라.'],
      soft: '그래. 나도 가만히 좀 있을래.',
      bits: [['나 모자 벗으면 못 알아보는 거 아냐?', '나도 가끔 거울 보고 놀라거든 ㅋㅋ'], ['우리 둘이 숨바꼭질하면 난 좀 불리해.', '어딜 숨어도 꼭지가 보여…']]
    },
    nunu: {
      pace: 2, gesture: 'yawn',
      visit: ['나도 놀러 가도 돼애?', '나 네 옆에 쪼끔만 누워도 돼?'],
      fond: ['나두우.', '헤헤. 너랑 있으면 자꾸 늘어져어.'],
      soft: '으응… 이불 폭 덮고 있자아.',
      bits: [['나 오늘 부지런했어어. 벌써 두 번이나 일어났어.', '다시 잤으니까 두 번이지이.'], ['나 달리기 되게 빨라아.', '꿈에선 맨날 일 등 해.']]
    },
    bibi: {
      pace: 1, gesture: 'nod',
      visit: ['나도 잠깐 들러도 돼?', '나 갈까. 그냥 옆에 있을게.'],
      fond: ['아. 나도.', '…나도. 좀 많이.'],
      soft: '응. 여기 있을게.',
      bits: [['나랑 돌이랑 누가 더 말이 없게.', '…내가 졌네.'], ['나 지금 웃고 있어.', '잘 봐. 이쪽 입꼬리.']]
    },
    dot: {
      pace: 3, gesture: 'wave',
      visit: ['네 방 구경하러 가도 돼?', '똑똑. 오늘은 카메라 없이 가도 되지?'],
      fond: ['와, 나도 반가워!', '그 말 한 번만 더. 나 그거 오래 기억할래 ㅎㅎ'],
      soft: '응. 눈 감고 있어도 돼.',
      bits: [['속보입니다. 방금 아주 반가운 얼굴이 보였는데요.', '네, 기자가 더 신났습니다 ㅋㅋ'], ['사진 찍을 때 왜 다들 김치라고 하지? 난 치즈파야.', '아… 둘 다 먹는 거네. 배고픈가 봐.']]
    },
    podo: {
      pace: 2, gesture: 'ponder',
      visit: ['같이 책 보러 가도 돼?', '책 얘기 좀 하러 가도 돼? 결말은 안 말할게.'],
      fond: ['응. 나도 그래.', '나도. 너랑 얘기하다 보면 꼭 한 장 더 읽고 싶어져.'],
      soft: '응. 뒷얘긴 내일 해도 돼.',
      bits: [['우리 얘기로 책 쓰면 제목은 딱 정해 놨어. 《딴소리》.', '벌써 두 권 분량이야.'], ['나 책갈피 사는 거 그만해야겠어.', '다음 장이 궁금해서 한 번도 못 써 봤거든.']]
    },
    sori: {
      pace: 2, gesture: 'hide',
      visit: ['천천히… 네 방에 가도 돼?', '나 집째로 놀러 가도 돼? 히히.'],
      fond: ['히히… 나도.', '나도… 이제야 말하네. 아까부터 좋았는데.'],
      soft: '응… 천천히 쉬자.',
      bits: [['나 사실 집에서 한 발짝도 안 나왔어.', '등에 있잖아… 히히.'], ['나한테 빨리 오라고 하면 안 돼…', '이미 전속력이거든. 히히.']]
    },
    miyu: {
      pace: 1, gesture: 'hide',
      visit: ['잠깐 들를까? 너 괜찮으면.', '나 갈까? …응, 내가 보고 싶어서.'],
      fond: ['뭐, 나도 반갑긴 해.', '…나도. 왜 웃어, 진짠데.'],
      soft: '응. 가만히 있자. 나도 이게 좋아.',
      bits: [['너 내 팬이지? 아니면 말고.', '난 네 팬인데. 왜.'], ['우리 둘 중에 누가 더 귀엽게?', '…너라고 해 줄 때 얼른 고개 끄덕여.']]
    },
    jadu: {
      pace: 4, gesture: 'wave',
      visit: ['나 놀러 갈까? 같이 있자!', '야, 나 갈까? 네 편 한 명 배달 가능!'],
      fond: ['나도 반갑지!', '나도지 ㅋㅋ 이리 와, 옆에 붙어.'],
      soft: '응. 네 얘기 듣고 있을게. 말 없어도 되고.',
      bits: [['네 편 뽑는 거면 나 먼저 손들었다.', '양손 들었으니까 두 표다 ㅋㅋ'], ['오늘부터 내가 네 경호원이다. 근데…', '벌레 나오면 그땐 네가 나 좀 지켜 줘.']]
    }
  };
  // “나 보고 싶었어?” is a question, not a confession. Even before the two are
  // close, a shy neighbour and the class clown shouldn't give the same answer.
  const missedYou = {
    mugi:['어? 우리 벌써 그렇게 친해졌어?', '응! 너랑 또 얘기하고 싶었어.', '응! 얘기하고 싶은 게 자꾸 생기더라.'],
    bami:['어… 아직 좀 낯설어서.', '…조금은.', '…응. 많이.'],
    nabi:['엥 벌써? ㅋㅋ', '쪼끔? 한 요만큼 ㅋㅋ', '당연하지!! 티 안 났어? ㅋㅋ'],
    dori:['어?! 갑자기 훅 들어오네!', '응! 또 보니까 좋잖아!', '완전! 너 오니까 신난다!'],
    tori:['벌써? 너 좀 빠르다 ㅋㅋ', '응. 네 얼굴 보니 좋네 ㅎㅎ', '응 ㅋㅋ 들켰네.'],
    nunu:['으응… 벌써어?', '보니까 좋긴 해애.', '으응. 이만큼이나아.'],
    bibi:['…아직은.', '…응.', '응. 좀 많이.'],
    dot:['앗, 첫 질문부터 어렵네 ㅎㅎ', '응! 요즘 뭐 하나 궁금했어.', '어! 보자마자 웃음 났어.'],
    podo:['글쎄. 그건 좀 더 친해지면 말해 줄게.', '가끔 네 생각 나던데.', '응. 너랑 얘기하는 거 좋아하거든.'],
    sori:['어… 잠깐만. 생각 좀…', '으응. 반가워…', '응… 히히.'],
    miyu:['…벌써 그런 걸 물어봐?', '뭐, 안 반갑진 않아.', '조금. …아냐, 많이.'],
    jadu:['벌써? 너 붙임성 좋다 ㅋㅋ', '그럼! 보니까 좋네.', '그럼! 내 친구 보고 싶지.']
  };
  const level = id => voices[id] && W.KkulBonds?.met(id) ? W.KkulBonds.stage(id) : 0;
  const clock = () => W.KkulRhythm?.dateFor?.(new Date()) || new Date();
  const dayNumber = date => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const wantsQuiet = () => W.KkulRhythm?.intent?.mode === 'quiet';
  // No text, health data, or private topic is carried over to a public encounter.
  let gentleUntil = 0;
  function quiet(world) {
    if (wantsQuiet() || Date.now() < gentleUntil) return true;
    const hour = world?.hour ?? clock().getHours();
    if (hour >= 21 || hour < 8 || world?.quiet) return true;
    const soft = world?.gentle || W.KkulKeepsakes?.gentle?.();
    return !!(soft?.nearBed || soft?.shortNight || (!world && W.KkulKeepsakes?.quiet?.()));
  }
  function soften() { gentleUntil = Date.now() + 20 * 60000; }
  const index = id => Object.keys(voices).indexOf(id);
  // The same afternoon has the same visitor, independent of refresh rate.
  // Never ask a busy friend to drop a shift or someone else's conversation.
  function visitor(world, candidates) {
    if (quiet(world) || world.hour < 10 || world.hour >= 19) return null;
    const day = world.day ?? dayNumber(clock());
    let best = -1, selected = null;
    for (const {id} of candidates) {
      const s = level(id);
      if (s < 2) continue;
      const i = index(id), pace = voices[id].pace;
      const roll = ((day * 37 + i * 13) % 11 + 11) % 11;
      if (roll >= pace + (s === 3 ? 5 : 0)) continue;
      const score = (day * (i+3) + i * 7) % 17 + (s === 3 ? 5 : 0);
      if (score > best) {best = score; selected = id;}
    }
    return selected;
  }
  function knock(id) {
    const p = voices[id];
    if (!p) return '';
    return p.visit[level(id) >= 3 && (dayNumber(clock()) + index(id)) % 3 !== 0 ? 1 : 0];
  }
  // Used only once the visitor's feet have crossed the door.
  function arrival(id) {
    if (quiet()) return '나 왔어.';
    return {
      mugi:'여기 볕 좋다!', bami:'…나 왔어.', nabi:'짜잔! 나 왔지롱.',
      dori:'도착! 나 빨랐지?', tori:'오, 여기 좋네 ㅎㅎ', nunu:'여기 포근하다아.',
      bibi:'왔어.', dot:'우와, 이쪽에서 보니 또 다르네.', podo:'어디, 같이 좀 볼까.',
      sori:'히히. 무사 도착…', miyu:'…오길 잘했네.', jadu:'나 왔다! 반갑지?'
    }[id];
  }
  function spontaneous(id, channel, world) {
    const s = level(id);
    if (s < 2 || quiet(world)) return '';
    const p = voices[id], day = dayNumber(clock());
    // A quiet soul teases less often. Even a very close friend often just waves.
    const rate = s === 3 ? p.pace + 1 : p.pace === 4 ? 1 : 0;
    if ((day + index(id) + (channel === 'dm' ? 3 : 0)) % 7 >= rate) return '';
    const bit = p.bits[(day + index(id)) % 2];
    if (!W.KkulBonds.takePlayfulTurn(id)) return '';
    return bit[0];
  }
  const listen = /^(?:나|나랑|나랑은|그냥|오늘은?|지금은?)*(?:장난(?:치지마|은?그만해?|은?싫어|칠기분(?:이)?아니야)|농담(?:은?그만해?|하지마|은?됐어)|(?:조용히)?(?:내)?(?:옆에|곁에)(?:만)?있어(?:줘|줄래)?|조용히(?:같이)?있자|(?:내)?(?:얘기|이야기)(?:만)?들어줘|들어줘)$/;
  const fond = /^(?:나도|나|난|너랑|우리|너|네가|니가|오늘|진짜|엄청|너무|많이|좀|완전|되게)*(?:보고싶었(?:어|다|엉|지|냐)|보고싶(?:더라|어|다)|반갑다|만나서좋(?:아|다|네)|(?:같이)?있으니(?:까)?좋(?:아|다|네)|있어서좋(?:아|다)|좋은친구야)$/;
  const playful = /^(?:나|나랑|우리|한번|좀|심심해|너무|넘|완전|진짜)*(?:장난(?:좀)?(?:쳐(?:봐|줘)?|치자)|농담(?:좀)?(?:해(?:줘|봐)?|하나해줘)|(?:재밌는|웃긴)(?:얘기|이야기)(?:좀)?해줘|웃겨줘|심심(?:하다|해|행|함))$/;
  function reply(id, raw, history, dm) {
    const p = voices[id];
    if (!p) return null;
    const key = raw.replace(/[\s.!,?~…ㅎㅋㅠㅜ♡♥]+/gu,'');
    const answer = (text, gesture = 'nod') => ({text, grounded:true, route:'friendship',
      beat:{topic:'chat',act:'friend',asked:''}, ...(!dm ? {gesture} : {})});
    if (key.length > 42) return null;
    if (listen.test(key)) {
      soften();
      if (/장난|농담/.test(key)) return answer('응, 그만할게.');
      return answer(level(id)>=2 ? p.soft : '응. 조용히 있을게.', 'breathe');
    }
    const s = level(id);
    const missed = /보고싶/.test(key) && fond.test(key);
    const asks = missed && (/[?？]/.test(raw) || /(?:지|냐)$/.test(key));
    if (/^(?:우리|우리둘|우리둘이|나랑너|우린)(?:는|이제|얼마나|좀|많이)*(?:친해|친하지|친한거야|친해졌어|친구야|친구지|무슨사이야)$/.test(key)) {
      if (s<2) return answer(s===0?'아직은 좀 어색해. 천천히 친해지자.':'이제 얼굴 보면 인사부터 하게 되더라.');
      if (s===2) return answer('응. 너랑 말하는 거 편해졌어.');
      const close = {miyu:'그럼 내가 아무한테나 이러겠어?', bibi:'응. 친해. 많이.', jadu:'내가 누구 편인데 ㅎㅎ', tori:'응. 모자 벗어도 넌 나 알아보잖아.', nabi:'완전! 너랑은 게임 져도 웃겨 ㅋㅋ', nunu:'응… 옆에서 잠들어도 될 만큼.'};
      return answer(quiet()?'응. 편한 친구지.':close[id]||'응. 난 너랑 말없이 있어도 편해.', 'nod');
    }
    if (missed && s < 2) return answer(asks && !quiet() ? missedYou[id][0] : '어, 반가워.');
    // A requested goodnight is a stopping point. No follow-up, attendance check, score or new task.
    if (/잠|잘자|자기전|잘때/.test(key) && /^(?:나|나한테|이제|오늘|잠들기전에?|자기전에?|잘때|잠이안와|잘자라고|짧게)*(?:한마디(?:만)?|잘자라고|잘자(?:라고)?한마디|잘자인사)(?:좀)?(?:해줘|부탁해|해줄래)$/.test(key)) {
      W.KkulRhythm?.setIntent?.('나 이제 쉴게');
      const close = s===3;
      const night = {
        mugi:'오늘은 여기까지. 이불이 닿는 데부터 포근해졌으면 좋겠다.',
        bami:'생각이 좀 남아 있어도 돼. 오늘 밤은 여기까지 하자.',
        nabi:'나머진 내일 얘기하자. 오늘도 너랑 얘기해서 좋았어.',
        dori:'오늘은 여기서 멈춰도 돼. 푹 쉬어.',
        tori:'오늘 너랑 얘기해서 좋았어. 잘 자.',
        nunu:'베개에 폭… 이제 좀 쉬자아.',
        bibi:'지금 이대로도 괜찮아. 잘 자.',
        dot:'오늘 좋았던 한 장면만 남겨 두고, 잘 자.',
        podo:'오늘 다 풀지 못한 얘기는 내일 이어도 돼. 잘 자.',
        sori:'금방 잠이 안 와도 괜찮아… 천천히 쉬자.',
        miyu:'잘 자. …좋은 꿈 꾸고.',
        jadu:'오늘 뭐가 좀 안 됐어도 난 네 편이야. 편히 쉬어.'
      };
      const already = history.slice(-6).some(m=>m.from==='pal' && (m.text===night[id] || m.beat?.act==='rest'));
      const line = already ? '응. 잘 자.' : close ? night[id] : '잘 자. 오늘 밤은 편안했으면 좋겠다.';
      return {...answer(line, 'breathe'), beat:{topic:'chat',act:'rest'}, closing:true, ending:true};
    }
    if (s < 2) return null;
    if (/^(?:나|오늘은?|요새|요즘|진짜|꽤|조금|좀)*(?:힘들었(?:어|다)|힘들어|지쳤어|지친다|고단해|기운이없어|마음이복잡해|속상해)$/.test(key)) {
      soften();
      const withYou = {
        mugi:'그랬구나. 오늘은 그냥 내가 들을게.', bami:'응… 말이 잘 안 나와도 괜찮아.',
        nabi:'아… 나 지금은 장난 안 칠게. 듣고 있어.', dori:'아이고… 오늘 진짜 애썼다.',
        tori:'아… 오늘은 내가 들어 줄 차례네.', nunu:'아구우… 잠깐 기대 있어도 돼.',
        bibi:'응. 듣고 있어.', dot:'아… 그런 하루였구나. 천천히 얘기해.',
        podo:'그런 날은 말로 옮기는 것도 힘들더라.', sori:'응… 천천히 말해도 돼.',
        miyu:'…이럴 땐 나한테 좀 기대도 돼.', jadu:'야, 오늘 진짜 고생했다. 난 네 편이야.'
      };
      return answer(s === 3 ? withYou[id] : '아… 그랬구나. 듣고 있어.', 'breathe');
    }
    const last = history.at(-1);
    const previous = last?.from === 'pal' && (!last.id || last.id === id || dm) ? last.text : '';
    const bit = p.bits.find(b => b[0] === previous);
    const funny = playful.test(key);
    if (!funny && !bit && !fond.test(key)) return null;
    if (quiet() || W.KkulDialogue?.strain?.(raw,history)) {
      if (funny) return answer(previous===p.soft ? '응. 나 여기 있어.' : p.soft, 'breathe');
      return fond.test(key) ? answer(asks ? '응. 반가워.' : s === 3 ? '나도. 이렇게 얘기하니까 좋다.' : '나도 반가워.','breathe') : null;
    }
    if (bit && (/^[ㅋㅎ]{2,}/.test(raw) && !key || /^(?:왜|왜왜|진짜|뭔데|그래서|그래|뭐야|뭐|어떻게|응|ㅇㅇ|왜그래|아니|에이|무슨소리야|당연하지|거짓말|뻥이지|귀여워|웃겨|인정)$/.test(key))) return answer(bit[1], p.gesture);
    if (fond.test(key)) {
      const line = asks ? missedYou[id][s-1] : p.fond[s-2];
      return answer(previous === line ? 'ㅎㅎ 나도.' : line, s===3?p.gesture:'nod');
    }
    if (!funny) return null;
    const recent = history.filter(m=>m.from==='pal').slice(-6);
    const next = p.bits.find(b => !recent.some(m => m.text===b[0]));
    if (!next) return answer(previous?.startsWith('ㅋㅋㅋ 나 오늘') ? '진짜 끝 ㅎㅎ' : 'ㅋㅋㅋ 나 오늘 밑천 다 드러났어.', 'laugh');
    if (s===2 && p.pace<3 && !/장난|농담|웃겨/.test(key)) return answer('그럼 나랑 좀 있을래?');
    return answer(next[0],p.gesture);
  }
  function observe(words) {
    if (W.KkulDialogue?.strain?.(words,[]) || words.length <= 64 && listen.test(words.replace(/[\s.!,?~…ㅎㅋㅠㅜ♡♥]+/gu,''))) soften();
  }
  function goodbye(id, text) {
    if (!voices[id] || !/(?:쉴게|쉴래|쉬러|쉬고\s*올게|쉬겠습니다|누워\s*볼|누울게|눕겠|잘게|잘래|자러|잘\s*자|굿밤|굿나잇)/.test(text)) return '';
    const night = /잘게|잘래|자러|잘\s*자|굿밤|굿나잇/.test(text);
    if (level(id)<3) return night ? '응, 잘 자.' : '응, 편히 쉬어.';
    const last = {
      mugi:'응, 따뜻하게 쉬어.', bami:'응. 편히 쉬어.', nabi:'웅 ㅎㅎ 푹 쉬어.',
      dori:'오케이. 푹 쉬어!', tori:'응 ㅎㅎ 푹 쉬어.', nunu:'으응… 푹 쉬어어.',
      bibi:'응. 푹 쉬어.', dot:'응, 오늘도 반가웠어. 푹 쉬어.', podo:'나머진 다음에 얘기하자. 편히 쉬어.',
      sori:'으응… 천천히 쉬어.', miyu:'응. 푹 쉬어.', jadu:'응. 오늘 진짜 애썼어. 푹 쉬어.'
    };
    if (night) return {miyu:'잘 자. …좋은 꿈 꾸고.', bibi:'응, 잘 자.', jadu:'잘 자. 내일도 난 네 편이야.'}[id] || '';
    return last[id];
  }
  // These are the shelf's observing, describing and self-soothing skills in everyday words.
  // The player never has to finish an exercise, write anything down or reply.
  function bedside(id, kind, history) {
    if (!voices[id] || !['cant','woke'].includes(kind)) return '';
    soften();
    const lines = {
      mugi:'나는 이불 끝을 손끝으로 살살 만져. 그 보들보들한 느낌이 좋더라.',
      bami:'조용한 소리 하나에만 귀를 기울여 봐도 좋아. 생각이 새면 다시 그 소리로.',
      nabi:'후우… 나랑 숨 한 번만 길게 내쉬고 그냥 쉬자.',
      dori:'한숨 푹 쉬어도 돼. 어깨에 힘도 같이 풀리게.',
      tori:'생각이 또 떠오르면 그냥 ‘아, 생각이 났네’ 하고 넘겨도 돼.',
      nunu:'이불 닿는 데가 어디가 제일 따뜻한지… 난 발끝이야아.',
      bibi:'천천히. 손바닥에 닿는 감촉만 잠깐 느껴도 돼.',
      dot:'이런 밤엔 눈 감고 들리는 소리 하나만 가만히 들어 봐.',
      podo:'걱정이 떠오르면 그냥 ‘걱정이 하나 있네’ 하고 이름만 붙여도 돼.',
      sori:'잠이 좀 늦어도 돼… 나랑 잠깐 소리 하나만 듣자.',
      miyu:'잠 안 오는 게 네 잘못은 아니잖아. 지금은 그냥 좀 쉬어.',
      jadu:kind==='woke'?'깼다고 네 탓 할 거 없어. 지금은 그냥 기대 있어.':'잠이 더디 와도 네 탓 아니야. 지금은 그냥 기대 있어.'
    };
    const recent = history.filter(m=>m.from==='pal').slice(-6);
    if (wantsQuiet() || recent.some(m=>m.text===lines[id])) return '응. 더 애쓰지 말고 편히 쉬어.';
    return lines[id];
  }
  W.KkulFriendship = Object.freeze({knock, arrival, visitor, spontaneous, reply, quiet, observe, bedside, goodbye,
    get resting(){return Date.now()<gentleUntil;}, reset(){gentleUntil=0;}});
})();
