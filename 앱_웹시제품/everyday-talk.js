/* Everyday talk: the small things a friend answers without thinking. Loaded after talk-turn.js.
   Lines come from everyday-lines.js (window.KkulEverydayLines); with an empty or missing table every call here
   returns null, so the older engines answer exactly as before. Nothing is stored: the follow-up memory lives in
   memory and is gone on reload (the beat on the reply lets a history row bring it back). */
(() => {
  'use strict';
  const W = window;
  const IDS = ['mugi', 'bami', 'nabi', 'dori', 'tori', 'nunu', 'bibi', 'dot', 'podo', 'sori', 'miyu', 'jadu'];
  const T = () => W.KkulTurn || null;

  // ---- reading the line -------------------------------------------------------------------------------
  const fillerLead = /^(?:(?:아|어|음|야|근데|그런데|그럼|있잖아|저기|참|와|오|헐|아니|그래서|그리고)[,\s~…]+)+/;
  // The same line without spaces, tails (ㅋㅋ ㅎㅎ ~ ! . ?) or a stretched last syllable; ㅠ and ㅜ are kept for the sad face.
  const squash = t => String(t || '').replace(/\s+/g, '').replace(/[.,!?？！~…ㅋㅎ]+/g, '').replace(/([가-힣])\1{2,}/g, '$1').replace(/([가-힣])([아어])\2+$/, '$1').replace(/([가-힣])[ㅠㅜ]+$/, '$1');
  // A question handed back at the end ("배고파 너는?", "졸려 넌?") is not part of what is said: it is cut off before reading.
  const backAsk = /[\s,]*(?:그럼\s*|근데\s*)?(?:너는|넌|너도|너는요|넌요|너도요)\s*[?？!~.ㅋㅎ]*$/;
  // A name in front ("누누 자?", "도리야 안자?", "야 도리 아직도 안자?") is a call, not part of the line. Names that are also common
  // nouns (소리, 포도, 나비 ...) are cut only with a calling ending or after 야, so "포도 맛있어?" stays a question about grapes.
  // A resident answers to its own name only: "포도" said to Mugi is a fruit, not a call, and "밤이야" is "it is night".
  const NAME_OF = {mugi: '무기', bami: '밤이', nabi: '나비', dori: '도리', tori: '토리', nunu: '누누', bibi: '비비', dot: '도트', podo: '포도', sori: '소리', miyu: '미유', jadu: '디엉'};
  const ALL_NAMES = Object.values(NAME_OF).join('|');
  const callCache = new Map();
  // Without a resident (the table check, a loose detect) every name counts, as before.
  function callers(id) {
    const key = NAME_OF[id] ? id : '*';
    if (!callCache.has(key)) {
      const names = NAME_OF[id] || ALL_NAMES, bare = NAME_OF[id] ? (/^(?:누누|비비|도트|미유|디엉)$/.test(NAME_OF[id]) ? NAME_OF[id] : '(?!)') : '누누|비비|도트|미유|디엉';
      // a bare "있어" answers a question; "있어?" asks whether anyone is there
      callCache.set(key, {
        only: new RegExp('^(?!밤이야[\\s?？!~.ㅋㅎ]*$)(?:야|저기|저기요|여보세요|(?:있어|있니|거기\\s*있어|여기\\s*있어)[?？]+|(?:야\\s*)?(?:' + names + ')(?:야|아|이야|님|씨)?)[\\s?？!~.ㅋㅎ]*$'),
        lead: new RegExp('^(?:야[,\\s]*)?(?:(?:' + names + ')(?:야|아|이야)[,\\s]+|(?:' + bare + ')[,\\s]+|야[,\\s]+(?:' + names + ')[,\\s]+)(?=[가-힣])')
      });
    }
    return callCache.get(key);
  }
  function read(raw, id) {
    let t = String(raw || '').trim(), back = false;
    const call = callers(id);
    const called = call.only.test(t);
    if (!called) t = t.replace(call.lead, '');
    const cut = t.replace(backAsk, '');
    if (cut !== t && /[가-힣]{2}/.test(cut)) {t = cut.trim(); back = true;}
    const open = t.replace(fillerLead, '');
    const core = squash(open), whole = squash(t);
    return {t, open, core, whole, back, called, q: /[?？]/.test(t), laugh: /[ㅋㅎ]{1,}|하하|ㅎㅎ|ㅋㅋ/.test(t), len: core.length};
  }
  // Polite endings (요, 용, 여) are optional at the end of every pattern below.
  const re = src => new RegExp('^(?:' + src + ')(?:요|용|욤|여)?$');
  const any = (c, rx) => rx.test(c.core) || rx.test(c.whole);
  const SELF = '(?:나|내가|난|저는|제가|저)';
  const YOU = '(?:너|넌|너는|너도|네가|니가)';

  const R = {
    awake: re('(?:너|넌)?(?:아직|아직도|벌써|지금|혹시)?(?:안)?(?:자니|자냐|자나|자닝|자는거야|자는중이야|잤어|잤니|잤냐|자|자고있어|자고있니|깨있어|깨어있어|깨어있니|깨있니|일어나있어)'),
    sleptWell: re('(?:푹)?(?:잘|푹)(?:잤어|잤니|잤냐|잤나|잤지|잤엉|주무셨어|주무셨어요|주무셨나요)|굿모닝|좋은아침(?:이야|입니다)?|굿모닝이야'),
    hungry: re('(?:나|내가)?(?:진짜|너무|완전|좀|엄청)*(?:배(?:가)?고프(?:다|네|당|구나)?|배(?:가)?고푸(?:다|당|네)|배(?:가)?고픈데|배고파(?:죽겠(?:다|어|네))?|배고픔|배고프다죽겠다|출출(?:해|하다|하네|한데)?|허기져|배고파죽겠어)'),
    hungerAsk: re('(?:너|넌|너는|너도)?(?:혹시|지금)?배(?:는|가)?(?:안고파|안고프|고프지않아|고프지않니|안고프니|고파|고프니|고프냐|고프지)|(?:너|넌|너는|너도)배(?:는)?(?:안고파|고프지않아|고프지않니|고프니|고파|고프냐)'),
    sleepy: re('(?:나|진짜|너무|완전|좀|엄청)*(?:졸려|졸리다|졸립다|졸리네|졸렵다|졸리당|졸려죽겠(?:다|어|네)|졸려죽겠음|졸린다)'),
    sleepyAsk: re('(?:너|넌|너는|너도)?(?:안)?(?:졸려|졸리니|졸리냐|졸리지|졸립니|졸리나|졸리지않아|졸리지않니|졸리지않냐)'),
    cold: re('(?:진짜|너무|완전|좀|엄청|아|오늘|나|지금)*(?:추워|춥다|춥네|추웡|춥당|추워죽겠(?:다|어|네)|춥구나|춥네요)(?:진짜|정말|엄청|너무|완전)?'),
    hot: re('(?:진짜|너무|완전|좀|엄청|아|오늘|나|지금)*(?:더워|덥다|덥네|더웡|덥당|더워죽겠(?:다|어|네)|덥구나|덥네요)(?:진짜|정말|엄청|너무|완전)?'),
    farewell: re('(?:안녕)?(?:그럼|이제|나)*(?:잘가|잘있어|안녕히(?:계세요|가세요)?|또올게|또보자|다음에봐|담에봐|다음에또올게|내일또올게|담에또올게|이따봐|이따가봐|나이제갈게|이제갈게|이제가야(?:돼|해|겠다|지)|나이제가야(?:돼|해|겠다|지)|가야(?:돼|해|겠다)|가볼게|먼저갈게|다녀올게|갔다올게|갔다올께|다녀올께|이만갈게|들어갈게|나갈게|바이|빠이|ㅂㅂ|바이바이|잘지내)(?:그럼|이제)?(?:안녕)?'),
    missYou: re('(?:나|오랜만에)?(?:진짜|너무|많이)?(?:보고싶었(?:어|지|니|냐|나)|기다렸(?:어|니|냐|지|나)|나보고싶었(?:어|니|지|냐)|나기다렸(?:어|니|지)|나보고싶었어)'),
    thanksKind: re('(?:고마워|고맙다|고맙네|땡큐|감사)?(?:너|넌|너는|너도)(?:참|진짜|정말|좀|되게|너무|완전|꽤)*(?:다정|착|친절|상냥|따뜻)(?:하다|해|하네|하구나|하군|해서|하잖아|한것같아|한거알아|한|하구만)?|(?:고마워|고맙다|감사)(?:덕분이야|덕분에|네덕분이야|덕분)'),
    praiseMore: re(YOU + '(?:참|진짜|정말|좀|되게|너무|완전|꽤)*(?:말(?:을)?(?:참|진짜|정말|좀|되게|너무|완전|꽤)*잘(?:한다|해)|말(?:을)?(?:참|진짜|정말|좀|되게|너무|완전|꽤)*잘하|말잘하|멋지|멋있|똑똑|웃기|대단|잘생|근사|센스있|재밌|재미있|글잘써|그림잘그려|노래잘해|털(?:이|은)?(?:푹신|부드럽|보들|폭신|복실)|잘하)(?:네|다|구나|네요|해|하네|하다|하구나|군|는데|지)?'),
    jokeSorry: re('(?:아|앗|아차)?(?:미안(?:해)?)?(?:농담|장난)(?:이야|이었어|였어|인데|임|이에요|이지|이었는데|이거든|이라구|이었음|이었지|이얌|이야)?(?:미안(?:해|해요)?)?'),
    laugh: re('(?:너|아|와|진짜|ㅇㅇ|참|너무|완전|개|헐|정말)*(?:웃기(?:다|네|넹|는데|당|네요)?|웃겨|웃김|웃겨죽겠(?:다|어)|개웃기(?:다|네)?|웃기잖아|웃겨서)(?:진짜|정말|완전)?'),
    sadFace: /^(?:[ㅠㅜ]+(?:[_.\-ㅅ]*[ㅠㅜ]+)*|(?:흑|흐흑|힝|엉엉|으앙)+[ㅠㅜ]*|T_T|ㅠㅅㅠ|ㅜㅅㅜ)[.!~\s]*$/,
    moodNo: re(YOU + '?(?:혹시|지금|진짜)?(?:화났어|화났니|화났냐|화난거야|화낸거야|삐졌어|삐졌니|삐졌냐|삐진거야|토라졌어|기분나빠|기분나빴어|기분나빴니|기분안좋아|기분상했어|기분상했니|서운했어|화난거아니지|삐진거아니지|삐진거아니야|화난거아니야|화났지|삐졌지|안화난거지|안삐진거지|안화났지|안삐졌지|화안났지)'),
    angerHow: re(YOU + '(?:는|도)?.{0,8}?(?:화나면|화날때|화낼때|화가나면|열받으면|열받을때|짜증나면|짜증날때|성질날때|화가날때)(?:어떻게해|어떡해|어떻게하는데|어떻게하니|어떡하는데|뭐해|뭐하는데|뭐하니|있어|있니|있냐|푸는데|풀어|어때|해)?'),
    angerAlso: re('(?:너|넌|너도)(?:도)?(?:화내|화나|화낼때있|화낸적있|화내본적있)(?:니|냐|어|지|는편이야|는편이니)?'),
    dream: re('(?:너|넌|너는|네|니)?(?:꿈(?:이|은)?뭐(?:야|니|냐|예요)|꿈(?:이)?뭔데|장래희망(?:이|은)?(?:뭐야|뭐니|뭔데)|꿈(?:이)?있어|꿈(?:이)?있니|꿈이뭐였어)|(?:너|넌|너는)?(?:나중에|커서|앞으로|언젠가)(?:뭐|무엇)(?:하고싶어|하고싶니|되고싶어|되고싶니|할거야|하고싶은데)'),
    dreamNight: re('(?:너|넌|너는)?(?:도)?(?:어젯밤|어제밤|어젯밤에|어제|간밤에|오늘|자면서|밤에)?(?:무슨|어떤)?꿈(?:을)?(?:꿨어|꿨니|꿨냐|꿔|꾸니|꾸냐|꿔봤어|꾼거있어|꾼적있어|꾸는거야|꿔봤니|꾸기도해)'),
    wish: re('(?:너|넌|너는|네|니)?소원(?:이|은)?(?:뭐(?:야|니|냐|예요)|뭔데|있어|있니)|소원(?:하나|한개)?(?:빌면|을빈다면|빌수있으면)뭐(?:빌|라고빌)(?:거야|래|거니|거냐|어|까)'),
    happyAsk: re('(?:너|넌|너는)?(?:요즘|요즘은|지금|지금은|오늘)?(?:너|넌|너는)?(?:행복해|행복하니|행복하냐|행복한가|행복하지|행복해보여|행복한거야)|(?:너|넌|너는)(?:요즘|지금)?(?:좋아|즐거워|기뻐)'),
    friendsAsk: re('(?:너|넌|너는)?(?:마을에서)?(?:친구(?:가|도)?(?:많아|많니|있어|있니|있냐|몇명이야|몇이야|몇명있어)|누구(?:랑|하고)(?:제일|가장)?친해|제일친한(?:친구|애)(?:가)?(?:누구야|누구니|누군데|있어)|단짝(?:이)?(?:누구야|있어|누구니)|친한(?:애|친구|주민)(?:가)?(?:누구야|있어|누구니))|(?:너|넌|너는)친구(?:가|도)?없어'),
    whoLike: re('(?:너|넌|너는)?(?:이)?마을(?:에서)?(?:누구(?:를)?(?:제일|가장)?좋아해|누구(?:가)?제일좋아|좋아하는(?:주민|애|친구|사람|이웃)(?:이|가)?(?:있어|누구야|누구니))|(?:너|넌|너는)(?:누구(?:를)?(?:제일|가장)?좋아해)(?:마을에서)?|좋아하는(?:주민|이웃)(?:이|가)?(?:있어|누구야|누구니)|(?:너|넌|너는)(?:이)?마을(?:에서)?좋아하는(?:주민|애|친구|사람)(?:이|가)?(?:누구야|있어)'),
    likeMe: re('(?:너|넌)?(?:혹시)?나(?:를)?(?:좋아해|좋아하니|좋아하냐|싫어해|좋아하지|좋아하긴해)|(?:그럼|그럼나|근데)나(?:좋아해|좋아하니)|우리(?:는|도)?(?:친구(?:지|맞지|맞아|아니야|아냐|잖아|맞나|지않아|인거지|인거맞지|야|아니니)|사이좋지|친하지)'),
    ageAsk: re('(?:너|넌|너는)?(?:몇살(?:이야|이니|이냐|이에요|인데|이세요|먹었어|이야|임)?|몇살인데|나이(?:가|는)?(?:몇(?:이야|이니|이냐|이에요|살|살이야|살이니|살이에요|살이냐)?|어떻게돼|어떻게되니|궁금해)?|몇년생|나이(?:좀)?알려줘)'),
    homeAsk: re('(?:너|넌|너는)?(?:어디(?:에)?살(?:아|고있어|고있니|니|아요)|집(?:이|은)?어디(?:야|니|에있어|인데|예요|냐)|어디서살아|사는(?:곳|데)(?:이|은|가)?어디(?:야|니|냐|인데|예요)?|집(?:이|은)?어딨어|집어디있어|어디사는거야|집어디야|어디사니|집은?어디)'),
    speciesAsk: new RegExp('^(?:(?:너|넌|너는)?(?:혹시|진짜|그럼)?(?:무슨|어떤|뭔)(?:동물|종류|애|친구)(?:이야|이니|인데|이냐|야|이에요)?|(?:뭐야)?(?:너|넌|너는)(?:혹시|진짜|그럼)?(?:무|토끼|고양이|오리|도토리|양|수달|버섯|펭귄|달팽이|사슴|꽃사슴|강아지|개|곰|여우|사람|동물|새|쥐|늑대|다람쥐|고슴도치|고래|돼지|소|말)(?:이야|야|이지|지|맞지|맞아|맞니|맞나|아니야|아니지|인가|이니|니)(?:\\?)?' +
      // 너 뭐야? asks what the resident is (뭐야? alone does not), with or without a guess after it
      '|(?:너|넌|너는)(?:혹시|진짜|대체|도대체|그럼)?(?:정체가)?뭐(?:야|니|냐)(?:진짜|대체|도대체)?(?:(?:혹시|진짜|그럼)?(?:사람|동물)(?:이야|이니|이지|맞지|아니지|아니야|인가))?)(?:요|용)?$'),
    loveAsk: re('(?:너|넌|너는)?(?:연애(?:는|를|한번)?(?:해봤어|해본적있어|해봤니|해봤냐|해본적있니|해본적없어)|짝사랑(?:은|도)?(?:해봤어|해본적있어|해봤니|해봤냐)|(?:좋아하는사람|좋아하는애|짝사랑(?:하는사람)?|애인|남친|여친|남자친구|여자친구|연인)(?:이|은|가)?(?:있어|있니|있냐|있지|없어|없니))'),
    lonelyAsk: re('(?:너|넌|너는)?(?:는)?(?:안외로워|외롭지않아|외롭진않아|외롭니|외롭냐|외롭지|안심심해|심심하지않아|안심심하니)|혼자(?:있으면|있을땐|있을때|서|있는게)?(?:안)?(?:심심하지않아|심심하지않니|심심하지|심심하니|심심해|외롭지않아|외롭지않니|외롭지)'),
    comeAgain: re('(?:나|저)?(?:내일|다음에|담에|또|자주|이따|나중에|언제든|언제나|매일)(?:또|다시|자주)?(?:와도|올게|와봐도|찾아와도|놀러와도|들러도|방문해도)(?:돼|될까|되나|되니|괜찮아|괜찮니|괜찮을까|돼요)'),
    petAsk: re('(?:너|널|머리|귀|털|볼|꼬리|등|손|뺨)?(?:을|를)?(?:좀)?(?:쓰다듬어|쓰다듬어봐|만져|만져봐|쓰담쓰담해|토닥여)(?:도|봐도)?(?:돼|될까|되나|되니|괜찮아|될래|괜찮을까)'),
    joinAsk: re('(?:나도)?(?:옆에|여기|같이|곁에)?(?:같이|옆에|여기|곁에)?(?:있어|가|기다려|쉬어|구경해|지켜봐|지켜봐도|볼래|있을래|구경해봐|앉아|껴|끼어|같이해)(?:도|봐도)(?:돼|될까|되나|되니|괜찮아|될래|괜찮을까)|나도(?:같이|옆에)(?:가|있어|기다려|봐|가볼)(?:도|봐도)?(?:돼|될까|되나|되니|괜찮아|될래|괜찮을까)'),
    opinionA: /^(?:그럼|그러면|근데|그래도)?(?:너라면|너같으면|너였으면|네가나라면|내가너라면|너라면은)(?:어떻게|어떡|뭐라고|뭘|어떡해|어떻게해|어떻게할)/,
    opinionC: /^(?:그럼|그러면|근데|그래도)?(?:너라면|너같으면|너였으면)(?:요|용)?$/,
    opinionB: /^(?:그럼|그러면|근데|그래도)?(?:네생각은|네생각엔|너는어떻게생각해|넌어떻게생각해|너는어떻게생각하는데|네생각은어때|너의생각은)(?:어때|어떤데|뭐야|뭔데|어떻게생각해|어떻게생각하는데)?(?:요|용)?$/,
    joke: re('(?:나|좀)?(?:웃겨줘봐|웃겨줘|웃겨봐|웃겨줄래|웃겨주라)|(?:농담|개그|웃긴얘기|웃긴이야기|유머|웃긴거)(?:좀|하나)?(?:해봐|해줘|해줄래|해보자|들려줘|말해줘|들려줄래|해주라|해주세요|해줄수있어)'),
    story: re('(?:썰(?:하나|좀)?(?:풀어줘|풀어봐|풀어줄래|풀어주라)|재밌는|재미있는|웃긴|신기한|무서운|옛날|아무|좋은|짧은)?(?:이야기|얘기|옛날얘기|옛날이야기)(?:하나|좀|하나만|아무거나)?(?:해줘|해줄래|해봐|들려줘|들려줄래|해주라|해주세요|해줄수있어|해줄까)'),
    quiz: re('(?:문제|퀴즈|수수께끼|넌센스퀴즈|넌센스)(?:하나|하나만|좀)?(?:내봐|내줘|내줄래|내볼래|내주라|풀어볼래|내보세요|내봐봐)'),
    cheer: re('(?:나(?:한테)?|좀)?(?:응원(?:좀)?해줘|응원해줄래|응원해주라|힘내라고(?:좀)?해줘|힘내라고말해줘|화이팅(?:좀)?해줘|파이팅(?:좀)?해줘|힘내라고(?:좀)?해봐|응원한마디(?:해줘)?)'),
    praiseMe: re('(?:나(?:한테)?|좀)?(?:칭찬(?:좀)?해줘|칭찬해줄래|칭찬해주라|잘했다고(?:좀)?해줘|잘했다고말해줘|나잘했지|잘했지|나잘했어|나잘한거맞지)'),
    recommend: re('(?:뭐|좋은거|좋은것|하나|아무거나|맛있는거|재밌는거|볼만한거|할만한거)?(?:좀)?(?:추천(?:좀)?해줘|추천해(?:봐)?|추천해줄래|추천해주라|추천해줄수있어|추천해봐|추천해주세요|추천해줄까)'),
    song: re('(?:노래(?:좀)?(?:한곡|하나)?(?:불러줘|불러줄래|불러봐|해줘|해줄래|해봐|불러주라|들려줘|불러줄수있어)|(?:한곡|노래하나)(?:불러줘|해줘|불러봐))'),
    lullaby: re('(?:자장가(?:좀|하나)?(?:불러줘|불러줄래|불러봐|들려줘|해줘|불러주라)|양(?:좀|한마리)?(?:세어줘|세줘|세어줄래|세어봐|세어주라|세줘봐)|(?:나)?(?:좀)?재워줘|재워줄래|재워주라|자장가)'),
    comfortMe: re('(?:나|좀|나좀)*(?:위로(?:좀)?해줘|위로해줄래|위로해주라|위로해봐|토닥(?:여|거려)(?:줘|줄래|주라)|토닥토닥(?:해줘)?)'),
    angryWith: re('(?:나(?:랑)?)?(?:같이화내줘|같이화내줄래|같이화내주라|내편(?:좀)?(?:들어줘|들어줄래|해줘|해줄래|들어주라|이되어줘)|내편이야)'),
    nightRemark: re('(?:와|오|이제|벌써|어느새|오늘|오늘은|진짜|정말)*(?:밤이네|밤이다|밤이야|밤이됐네|깜깜하네|깜깜해졌네|달(?:이)?(?:진짜|정말|너무|참|엄청|완전|되게)*(?:예쁘|이쁘|밝|크|둥글|떴)(?:다|네|구나|어)?|별(?:이)?(?:진짜|정말|너무|참|엄청|완전|되게)*(?:많|예쁘|이쁘|반짝|떴)(?:다|네|구나|아|어)?|밤공기(?:가)?(?:진짜|정말|너무|참)*(?:좋|시원하|상쾌하|선선하|차갑|차|상쾌|시원)(?:다|네|구나|아|어)?|밤하늘(?:이)?(?:진짜|정말|너무|참)*(?:예쁘|이쁘|멋지|좋)(?:다|네|구나)?|달빛(?:이)?(?:좋|예쁘|이쁘)(?:다|네|구나)?)'),
    rain: re('(?:밖에|지금|또|아|와)*비(?:가|도)?(?:온다|오네|오는데|와|옴|오넹|오는구나|내려|내리네|오고있어|왔다|오는중|오는구나)'),
    snow: re('(?:밖에|지금|또|아|와)*(?:눈(?:이)?(?:온다|오네|와|내린다|내려|내리네|오는데|오는구나|옴|오넹|왔다|오고있어)|첫눈(?:이다|이야|이네|왔다|온다|이닷)|함박눈(?:이다|이네|이야|온다|오네))'),
    sceneNice: /^(?:와|오|우와|진짜|참|아|너무|되게|완전|엄청|정말|꽤|굉장히|여기|이곳|여긴|여기는|풍경|경치|분위기|마을|하늘|공기)+(?:가|이|는|도)?(?:진짜|너무|참|정말|되게|완전|엄청)*(?:예쁘|이쁘|좋|조용|평화롭|평화|아늑|아름답|멋지|한적하|포근)(?:다|네|하네|해|구나|네요|당|하다)(?:요|용)?$/,
    lookFun: re('(?:와|오|우와|그거|이거|저거|그것|그건|진짜|되게|꽤)*(?:재밌|재미있|좋|멋있|멋져|신나|맛있|예뻐|귀여워|따뜻해|편해)(?:아|어)?보(?:인다|이네|여|이는데|이네요|여요|이다)|나도(?:그거|이거)?(?:갖고|가지고|하나)싶(?:다|어|네)'),
  };

  // What a friend says to the resident itself: apologies, praise, a call, a teasing charge, asking for a favour or about a habit.
  const N = {
    sorryPlain: [
      /^(?:진짜|정말|너무|많이|아|앗|아차|ㅇㅇ|응)*(?:미안(?:해|해요|하다|함|해용|하네|합니다)?|죄송(?:해요|합니다|해)?|내가잘못했어|잘못했어|제가잘못했어요|용서해줘|용서해줄래|용서해주라|사과할게|미안해서그래)(?:요|용|여)?$/,
      // "깨워서 미안", "미안 갑자기 귀찮게 해서": the reason is told in a short clause
      /^(?:진짜|정말)?미안(?:해)?(?:진짜|정말)?([가-힣]{2,14}(?:해서|어서|아서|서|느라|게해서|게해))$/,
      /^([가-힣]{2,14}(?:해서|어서|아서|서|느라|게해서|게해))(?:진짜|정말|너무|많이)?(?:미안(?:해|해요|하다)?|죄송(?:해요|합니다)?)(?:요|용)?$/
    ],
    complimentMe: [
      /^(?:너|넌|너는|진짜|참|완전|정말|역시)*(?:짱|최고|짱짱)(?:이야|이다|이네|임|이에요|이당)?$/,
      /^(?:너|넌|너는|오늘|오늘따라|근데|진짜|참|되게|너무|완전|정말|엄청|너오늘|오늘너)*(?:귀엽|귀여워|귀여운데|귀여운|예쁘|예뻐|예쁜데|이쁘|이뻐|이쁜데|잘생겼|잘생김|예쁨|귀염|사랑스럽)(?:다|네|구나|네요|당|군|지|어|워라|해)?(?:요|용)?$/,
      /^(?:너|네가|니가|너랑|너와|너랑있으면|너보면|너보니까|네가있어서|너있어서|너랑있어서|너랑얘기하면|너옆에있으면|너있으니까|네가옆에있으니까)(?:있어서|있으면|보면|보니까|얘기하면|이야기하면|있으니까)?(?:진짜|너무|참|정말|되게)*(?:좋다|좋아|좋네|좋은데|편해|편하다|편하네|다행이야|다행이다|든든해|든든하다|행복해|좋아졌어)$/,
      /^너(?:진짜|너무|참|정말|되게)?좋아$/
      ,
      // a bare "멋지다" is praise too; with 너 in front the older praiseMore row has it
      /^(?:진짜|참|되게|너무|완전|정말|엄청)*(?:멋있|멋져|멋지)(?:다|네|구나|어|네요)$/
    ],
    wowReact: /^(?:와|오|우와|헐|대박|대박이다|대박이네|미쳤다|미쳤네|레전드|ㄷㄷ|와우|이야|오호|호오|세상에|맙소사|오오|우와아|와아|헉)+(?:이다|이네|임|이야|인데|이었어)?$/,
    calledOut: /(?:놀리는거(?:지|야|냐|니|맞지|맞아)|놀리냐|놀리지|놀렸지|놀리는거아니지|잘난척(?:하네|하냐|하지|이네|한다|하는거야)|우쭐(?:하네|하냐|하지|대네|거리네)|허세(?:야|지|네|부리네)|뻥(?:치지|이지|치네)|구라(?:지|야|치지)?|거짓말(?:이지|이야|이잖아|이죠)|장난치는거지|약올리는거지|약올리지|떠보는거지|왜(?:그렇게|이렇게|자꾸)(?:장난|놀려|놀리))/,
    goodNews: /(?:승진|합격|취직|취업했|당첨|우승|입상|상받았|상탔|칭찬받았|칭찬들었|해냈|성공했|월급.{0,3}(?:받|들어)|보너스|계약.{0,3}(?:했|됐)|통과했|통과됐|(?:시험|면접|자격증|오디션|대회|학교|대학|공모전).{0,6}붙었|나붙었)/,
    photoAsk: /사진(?:한장|하나|좀|한번|같이)*(?:찍어줘|찍어줄래|찍어줄수있어|찍어줄수있니|찍어주라|찍어봐|보내줘|보내줄래|보내줄수있어|보내주라|보여줘|보여줄래)/,
    giftAsk: /^(?:나|나한테|나도)*(?:선물(?:좀|하나)?(?:해줘|줘|줄래|주라|줄수있어|사줘|사줄래|해주라|있어|없어)|뭐(?:좀)?(?:줘|주라|줄래)|줄거(?:없어|있어)|나한테줄거(?:없어|있어))(?:요|용)?$/,
    howAsk: /^(?:그럼|그거|그건|나도|나한테|나도좀|좀|한번)*(?:알려줘|알려줄래|알려주라|가르쳐줘|가르쳐줄래|가르쳐주라|만드는법(?:좀)?(?:알려줘)?|만들어줘|만들어줄래|만들어주라|어떻게만들어|어떻게만드는데|어떻게만드는거야|어떻게하는데|어떻게하는거야|하는법(?:좀)?(?:알려줘)?|방법(?:좀)?(?:알려줘)?|배우고싶어|해보고싶어)(?:요|용)?$/,
    abilityAsk: /^(?:너|넌|너는|너도)(?:혹시|진짜|정말|그럼)*[가-힣]{0,8}?(?:잘해|잘하니|잘하냐|잘하지|잘그려|잘그리니|잘불러|잘부르니|잘쳐|잘치니|잘만들어|잘만드니|잘굽니|잘구워|잘접어|잘읽어|잘할줄알아|할줄알아|할줄아니|할줄알아요|할수있어|할수있니|못해|못하니|못하냐|잘하는편이야)(?:요|용)?$/,
    tasteAsk: /^(?:너|넌|너는|너도)(?:혹시|진짜|정말|그럼|근데)*([가-힣]{1,8}?)(?:은|는|도|를|을)?(?:좋아해|좋아하니|좋아하냐|싫어해|싫어하니|좋아하는편이야|좋아하지|좋아하는거야)(?:요|용)?$/,
    planAsk: /(?:오늘|내일|모레|이따|이따가|주말에|주말|저녁에|밤에|다음주에)(?:은|는|도)?(?:너)?(?:뭐|뭘|무엇)(?:할거야|할거니|해|하니|하고|하려고|하는데|할예정이야|할거예요|해요|할거냐|할계획이야|하기로했어)|(?:내일|이따|오늘|주말|다음에)(?:도|는)?(?:여기|이곳|거기)(?:있을거야|있을거니|있니|있을래|올거야|나와|있어|있을거예요)|계획(?:이)?뭐야/,
    thinkAsk: /(?:지금)?(?:무슨|뭔|뭐)생각(?:을)?(?:그렇게|지금)?(?:해|하는데|하고있어|하니|중이야|해요|하고있니|하는중이야|하는거야|하냐)/,
    adviceAsk: /^(?:나한테|나좀|그럼|그래도|좀)*(?:조언(?:좀)?(?:해줘|해줄래|해주라|해봐|좀해줘|부탁해)|어떻게하면좋을까|어떻게해야할까|어떻게하면좋겠어|어떡하면좋을까|다른방법(?:은|도)?(?:없어|있어|없을까|있을까)|다른방법좀)(?:요|용)?$/,
    feedbackAsk: /^(?:이렇게|이거|이게|이렇게하면|이렇게해도|이정도면)(?:돼|맞아|맞나|맞지|괜찮아|될까|잘했어|괜찮을까)?$|^(?:맞게했어|맞게한거야|잘했어|잘한거야|잘했지|잘한거맞아|괜찮게했어|이거맞아|이거맞게했어)$/,
    dislikeAsk: /(?:뭐가|뭘)(?:제일|가장)?싫어|(?:제일|가장)싫어하는(?:게|거|것)(?:뭐야|뭔데|있어)?|싫어하는(?:게|거|것)(?:뭐야|뭔데|있어|있니)|(?:너|넌)?(?:제일|가장)?무서운(?:게|거|것)(?:뭐야|있어|뭔데)|무서워하는(?:게|거|것)(?:뭐야|있어)|(?:너|넌)싫어하는게있어/,
    exclaimStop: /^(?:대박|와|오|헐|우와)+$/
  };
  // a single word that ends like a verb or an adverb is not a noun (이렇게, 맛있어, 잘했어, 싫어)
  const PREDICATE_END = /(?:했어|할까|이야|이니|야|어|아|지|니|냐|까|래|요|다|네|군|죠|해|데|게|서|고|며|면|러)$/;
  const STOP_NOUNS = /^(?:나|너|걔|쟤|우리|거기|여기|저기|오늘|내일|어제|모레|지금|아까|이따|이제|요즘|그때|사진|왜|뭐|뭘|뭔데|응|어|엥|네|예|아니|진짜|정말|그래|누구|언제|어디|어떻게|얼마|몇|무슨|어떤|그럼|그래서|그치|맞아|맞지|아님|그리고|근데|그런데|에이|아하|하나|그것|이것|저것|그거|이거|저거)$/;
  // An opinion about a thing in view ("노을 예쁘다", "양털 푹신하다", "겨울인데 안 춥네"): said once, agreed with once.
  const REMARK = /(?:예쁘|이쁘|귀엽|귀여|멋지|멋있|좋|푹신|폭신|따뜻|따듯|시원|맛있|부드럽|신기|재밌|재미있|웃기|밝|조용|평화|아늑|포근|선선|상쾌|깨끗|아름답|따스|촉촉|향기)(?:다|네|구나|네요|하네|하다|군|워|해|어|지|던데|더라)$|(?:안|별로)(?:춥|덥|무섭|어렵)(?:다|네|구나|네요|군)$/;
  const REMARK_NOT = /^(?:나|내가|난|저는|제가)|너|넌|네가|니가|힘들|슬프|아프|우울|외롭|무섭|불안|짜증|화나|속상|피곤|싫|지치|괴롭|서럽|답답|죽|망|못|없|[?？]/;

  // One entry per intent, most specific first. Each test reads the line and must stay narrow: the 'no' examples in
  // everyday_intents.json are the guard rails.
  const DETECT = [
    ['nameCall', c => c.called],
    ['sadToken', c => R.sadFace.test(c.t)],
    ['jokeSorry', c => any(c, R.jokeSorry) && !/[?？]$/.test(c.t)],
    ['sorryMore', c => {
      // the apology comes first ("미안 늦었지") or last ("답장 늦어서 미안")
      const m = c.core.match(/^(?:진짜|정말)?(?:미안(?:해|해요|하다)?|죄송(?:해요|합니다)?)(.{2,18})$/) || c.core.match(/^(.{2,18}?)(?:미안(?:해|해요|하다)?|죄송(?:해요|합니다)?)$/);
      return !!m && !c.q && !/농담|장난|전해|라고|다고|하냐|할게|하지/.test(m[1]) && /늦|심했|화풀이|짜증|실수|잘못|못했|깜빡|몰랐|그랬|성질|화냈|다그쳤|뭐라|말이심|무례|서운|오래|답장/.test(m[1]);
    }],
    // an apology of any size is taken as one; it goes ahead of a laugh ("ㅋㅋ 미안") and of the older echo
    ['sorryPlain', c => !c.q && c.len <= 22 && !/한테|에게|걔|친구|엄마|아빠|전해|라고|하지만|지만|한데|인데|니까|할게|못갈|못가|농담|장난/.test(c.core) && N.sorryPlain.some(r => r.test(c.core))],
    // a request to stop ("놀리지 마", "웃기지 마", "뻥치지 마") is not a charge of teasing: it is left to the older engine
    ['calledOut', c => c.len <= 18 && N.calledOut.test(c.core) && (!c.q || /놀리는거|놀리지|놀렸지|왜/.test(c.core)) && !/지마|지말|마$/.test(c.core)],
    ['goodNews', c => !c.q && c.len <= 18 && N.goodNews.test(c.core) && !/불합격|떨어|못|안|없|실패|취소|아니|시험$|시험이|면접|심사|준비|앞두|싶|하면|할까|하려|되면|될까|있어$|있는데$|있거든$|는데|지만|인데|기분|별로|아무도|아쉽|근데|그런데|힘들|속상/.test(c.core.replace(/(?:시험|면접|자격증|오디션|대회|학교|대학|공모전).{0,6}붙었/, 'OK'))],
    ['laughAlong', c => any(c, R.laugh) && !/안웃|웃기지마|웃기지말|안웃겨/.test(c.core) && (c.laugh || !/^(?:너|넌)/.test(c.core)) && c.core.length <= 14],
    ['awakeNight', c => any(c, R.awake) && (c.q || /니$|냐$|나$|닝$/.test(c.core)) && !/^(?:나|내가)/.test(c.core)],
    ['sleptWell', c => any(c, R.sleptWell) && (c.q || /굿모닝|좋은아침|니$|냐$|지$/.test(c.core))],
    ['hungerAsk', c => c.q && any(c, R.hungerAsk) && !/^(?:나|내가)/.test(c.core)],
    ['hungry', c => !c.q && any(c, R.hungry)],
    ['sleepyAsk', c => c.q && any(c, R.sleepyAsk) && !/^(?:나|내가)/.test(c.core)],
    ['sleepy', c => !c.q && any(c, R.sleepy)],
    ['cold', c => !c.q && any(c, R.cold)],
    ['hot', c => !c.q && any(c, R.hot)],
    ['farewell', c => !c.q && any(c, R.farewell) && !/서$|싶|짜증/.test(c.core)],
    ['missYou', c => any(c, R.missYou) && (c.q || /보고싶었/.test(c.core)) && !/^(?:엄마|아빠|친구)/.test(c.core)],
    ['thanksKind', c => any(c, R.thanksKind) && !c.q],
    ['complimentMe', c => !c.q && c.len <= 20 && N.complimentMe.some(r => r.test(c.core)) && !/싫|아니|안(?:예|귀|멋)/.test(c.core)],
    ['wowReact', c => !c.q && c.len <= 8 && N.wowReact.test(c.core)],
    ['praiseMore', c => !c.q && any(c, R.praiseMore) && !/귀엽|귀여|예쁘|이쁘/.test(c.core)],
    ['moodNo', c => (c.q || /안화난거지|안삐진거지|안화났지|안삐졌지/.test(c.core)) && any(c, R.moodNo) && !/^(?:나|엄마|아빠|내가|걔|친구)/.test(c.core)],
    ['angerHow', c => (any(c, R.angerHow) || any(c, R.angerAlso)) && /^(?:너|넌|너는|너도)/.test(c.core) && !/^(?:나|내가)/.test(c.core)],
    ['dreamNight', c => c.q && any(c, R.dreamNight) && !/^(?:나|내가)/.test(c.core)],
    ['dream', c => any(c, R.dream) && !/꿨/.test(c.core)],
    ['wish', c => any(c, R.wish) && (c.q || !/있(?:어|니)$/.test(c.core))],
    ['happyAsk', c => c.q && any(c, R.happyAsk) && !/^(?:나|내가)/.test(c.core)],
    ['whoLike', c => any(c, R.whoLike)],
    ['friendsAsk', c => c.q && any(c, R.friendsAsk) && !/^(?:나|내가)/.test(c.core)],
    ['likeMe', c => (c.q || /친구지|친구맞지|친구잖아|친구야$/.test(c.core)) && any(c, R.likeMe) && !/걔|그애|그사람|할까/.test(c.core)],
    ['ageAsk', c => (c.q || /몇살/.test(c.core)) && any(c, R.ageAsk) && !/^(?:나(?!이)|내가|걔|그애|그사람)/.test(c.core) && !/(?:래|대|데)$/.test(c.core)],
    ['homeAsk', c => any(c, R.homeAsk) && !/^(?:나|내가)/.test(c.core)],
    ['speciesAsk', c => R.speciesAsk.test(c.core) || R.speciesAsk.test(c.whole)],
    ['loveAsk', c => c.q && any(c, R.loveAsk) && !/^(?:나|내가)/.test(c.core)],
    ['lonelyAsk', c => c.q && any(c, R.lonelyAsk)],
    ['comeAgain', c => any(c, R.comeAgain) && !/^(?:너|넌)/.test(c.core)],
    ['petAsk', c => c.q && any(c, R.petAsk) || any(c, R.petAsk) && /돼$|될까$/.test(c.core)],
    ['joinAsk', c => any(c, R.joinAsk)],
    ['opinionAsk', c => N.adviceAsk.test(c.core) || R.opinionA.test(c.core) || R.opinionA.test(c.whole) || R.opinionB.test(c.core) || R.opinionC.test(c.core) || R.opinionC.test(c.whole)],
    ['joke', c => any(c, R.joke)],
    ['story', c => any(c, R.story)],
    ['quiz', c => any(c, R.quiz)],
    ['cheer', c => any(c, R.cheer)],
    ['praiseMe', c => any(c, R.praiseMe)],
    ['recommend', c => any(c, R.recommend)],
    ['song', c => any(c, R.song)],
    ['lullaby', c => any(c, R.lullaby)],
    ['comfortMe', c => any(c, R.comfortMe)],
    ['angryWith', c => any(c, R.angryWith)],
    // a scolding still to come ("엄마한테 혼날 듯") is a worry, not a sting: it takes the lines of 어떡하지
    ['photoAsk', c => N.photoAsk.test(c.core) && !/찍자|찍을래|찍을까/.test(c.core)],
    ['giftAsk', c => N.giftAsk.test(c.core)],
    ['howAsk', c => c.len <= 14 && N.howAsk.test(c.core)],
    ['abilityAsk', c => N.abilityAsk.test(c.core) && !/했|뭐|뭘|무엇|무슨|어떤|누가|언제/.test(c.core)],
    ['tasteAsk', c => c.q && N.tasteAsk.test(c.core) && !/뭐|무엇|뭘|누구|어떤|무슨|언제|어디|어느|제일|가장|나(?:를|도)?(?:좋아|싫어)/.test(c.core)],
    ['planAsk', c => !/^(?:나|내가)/.test(c.core) && N.planAsk.test(c.core) && !/할까|하자|할래|했어|했니/.test(c.core)],
    ['feedbackAsk', c => c.q && N.feedbackAsk.test(c.core)],
    ['dislikeAsk', c => N.dislikeAsk.test(c.core) && !/^(?:나|내가)/.test(c.core)],
    ['thinkAsk', c => N.thinkAsk.test(c.core)],
    ['whatNow', c => !c.q && /(?:엄마|아빠|부모님|선생님|쌤|상사|팀장|사장|교수님|부장|과장|언니|오빠|형|누나|할머니|할아버지)(?:님)?(?:한테|에게)(?:또|엄청|진짜|완전)?(?:혼날듯|혼날것같|혼날거같|혼나겠|혼나려나|혼날텐데|깨질듯|깨질것같|깨질거같|혼날까봐)/.test(c.core)],
    ['scolded', c => !c.q && /(?:엄마|아빠|부모님|선생님|쌤|상사|팀장|사장|교수님|부장|과장|언니|오빠|형|누나|할머니|할아버지)(?:님)?(?:한테|에게)(?:또|엄청|진짜|완전)?(?:혼났|혼나고|깨졌|욕먹|야단맞|한소리들|꾸중|잔소리들|털렸)/.test(c.core)],
    ['mocked', c => !c.q && /^(?:다들|애들(?:이)?|사람들(?:이)?|반애들(?:이)?|친구들이)(?:나(?:를|만)?|날)?.{0,6}?(?:비웃|놀렸|놀리|쳐다|수군|흉봤|웃었|따돌|무시했)/.test(c.core) && !/^(?:내가)/.test(c.core)],
    ['takeSide', c => !c.q && /^(?:걔|그애|그친구|친구|애들?|그사람|남친|여친|엄마|아빠|언니|동생|직장동료|동기|룸메)(?:가|는|들이)(?:먼저|또|맨날|자꾸)?.{0,10}?(?:잘못했|어겼|약속(?:을)?(?:깨|깼)|약속(?:을)?어|뒷담|연락안|읽씹|안읽|무시했|무시해|거짓말했|배신|험담|욕했|속였|화냈|짜증냈|바람)/.test(c.core)],
    ['crushTell', c => !c.q && (/^(?:나|저)(?:요즘)?좋아하는(?:사람|애|친구|분)(?:이|가)?(?:생겼|있어|있는데|있다|있거든|생긴것같아|있음)/.test(c.core) || /^(?:나)?(?:요즘)?짝사랑(?:중이야|하고있어|중|하는중이야|해)/.test(c.core) || /^좋아하는(?:사람|애)(?:이|가)생겼/.test(c.core))],
    ['confessAsk', c => /^(?:나|내가)?(?:오늘|이따|내일)?(?:고백(?:해볼까|할까|해도될까|해도돼|해야할까|해볼까말까|할까말까)|먼저연락(?:해볼까|할까|해도될까|해도돼|해봐도될까))(?:요|용)?$/.test(c.core)],
    ['lonelyTell', c => !c.q && (/^(?:나(?:요즘|좀)?|요즘|좀)*(?:외로워|외롭다|외롭네|외로운것같아|너무외로워|혼자인것같아|혼자인거같아)$/.test(c.core) || /^(?:말할사람|얘기할사람|이야기할사람|친구)(?:이|가|도)?(?:하나도|한명도)?(?:없어|없었어|없는것같아|없다)$/.test(c.core))],
    ['badNews', c => !c.q && !c.laugh && !/꿈/.test(c.core) && (/(?:짤렸|짤림|잘렸|잘림|해고|권고사직|떨어졌|불합격|탈락|망했|망한듯|망한것같|망한거같|망한거야|망했나봐|무산|날아갔)(?:어|다|음|네|이래|이라고|이야|됐어|했어|했대|했다)?$/.test(c.core) && (c.len <= 16) || /눈앞이캄캄/.test(c.core) || /^(?:나|이번에|이번엔)?(?:망한(?:듯|것같아|거같아|거야|것같다|거같다)|망했나봐|망한것같)$/.test(c.core))],
    ['bigDay', c => !c.q && /^(?:나|저)?(?:면접|시험|발표|소개팅|대회|공연|데이트|인터뷰|오디션)(?:이?\s*)?(?:있어|있는데|있거든|잡혔어|잡혔는데)$/.test(c.core)],
    ['bigDay', c => !c.q && /^(?:나|저)?(?:오늘|내일|모레|이따|이번주\S{0,3}|다음주\S{0,3})(?:아침|오후|저녁)?\S{0,4}?(?:면접|시험|발표|소개팅|대회|공연|데이트|인터뷰|오디션|첫출근|제출|마감)(?:이야|야|이다|이에요|있어|있는데|이거든|인데|임|이라서|이얌|해|한다|하는데|하거든|해야돼|해야해|봐|본다|보는데)?$/.test(c.core)],
    ['workVent', c => !c.q && c.len <= 22 && (/(?:회사|직장|업무|일|알바|야근|출근|상사|근무|일터|학교|수업)(?:가|는|이|도)?(?:너무|진짜|완전|엄청|정말|좀|요즘)*(?:많아|많네|많다|많았어|많았다|힘들어|힘들었어|힘드네|힘들다|빡세|빡쎄|빡셌어|지쳐|지쳤어|지친다|싫어|싫다|버거워|바빠|바빴어|바쁘다|벅차)$/.test(c.core) || /^(?:나|오늘|어제|오늘도|또)*(?:야근|철야|초과근무)(?:했어|했다|했음|함|중이야|했네|이야)$/.test(c.core) || /(?:출근하|등교하|퇴근하|출근|등교|일하|일|학교가|회사가|가|공부하|알바하|출근하러가)기(?:가)?(?:너무|진짜|정말|완전|좀)*(?:싫|귀찮|힘들|지겨)(?:어|다|네|은데)?$/.test(c.core) || /^일하기싫/.test(c.core)) && !/과제|숙제|시험|보고서/.test(c.core)],
    ['lowMood', c => !c.q && /^(?:나|오늘|요즘|좀|그냥|왠지|괜히|오늘은)*(?:기분(?:이|은)?(?:별로|안좋|좀안좋|그저그래|꿀꿀|가라앉|우울|다운)(?:야|아|해|하다|네|이야|이다)?|다(?:귀찮|싫|별로)(?:아|어|다|네|야)|우울(?:해|하다|하네|한가봐|한것같아)|꿀꿀해|의욕(?:이)?없어|기운(?:이)?없어|마음이안좋아|축처져)$/.test(c.core)],
    ['whatNow', c => /^(?:아|와|헐|진짜|그럼|그래서|이제|이럴땐|나)*(?:어떡하지|어떡해|어떡하나|어쩌지|어쩌나|어떡하면좋지|어쩌면좋지|어떻게하지)(?:요|용)?$/.test(c.core)],
    ['seasonOdd', c => /(?:겨울인데|겨울에(?:도)?(?:왜)?|눈오는데|눈이오는데|눈이와도|추운데|한겨울인데|눈오는날인데).{0,10}꽃.{0,8}(?:피어|펴|폈|있|피네|피었)/.test(c.core)],
    ['sceneNice', c => !c.q && R.sceneNice.test(c.core) && /여기|이곳|여긴|풍경|경치|분위기|마을|하늘|공기/.test(c.core) && !/싫/.test(c.core)],
    ['looksFun', c => !c.q && any(c, R.lookFun) && !/싶어,|어떻게/.test(c.t)],
    ['nightRemark', c => !c.q && any(c, R.nightRemark)],
    ['rainRemark', c => !c.q && any(c, R.rain)],
    ['snowRemark', c => !c.q && any(c, R.snow)],
    ['remark', c => !c.q && c.core.length >= 4 && c.core.length <= 20 && REMARK.test(c.core) && !REMARK_NOT.test(c.core)],
    ['whyBare', c => FOLLOW.why.test(c.core) || FOLLOW.why.test(c.whole)],
    ['soWhat', c => FOLLOW.more.test(c.core) || FOLLOW.more.test(c.whole)],
    ['really', c => FOLLOW.really.test(c.core) || FOLLOW.really.test(c.whole)],
    // a bare noun with a question mark ("치킨?", "달?"); the noun is filled into the line
    ['nounAsk', c => c.q && /^[가-힣]{1,6}$/.test(c.t.replace(/[\s?？!~.]+$/, '')) && !STOP_NOUNS.test(c.core) && !PREDICATE_END.test(c.core) && !FOLLOW.what.test(c.core) && !FOLLOW.why.test(c.core)]
  ];
  // Said alone, these are often the answer to a question the resident has just asked ("우산 있어?" - "있어", "어디 가?" - "가야돼"): after
  // her question mark they are not a call or a goodbye. Every other intent is a question or a remark of the player's own and stays valid.
  const ANSWERS_ONLY = new Set(['nameCall', 'farewell']);
  // What the older engine may already be doing for the player (a plan being made, a thing offered, a recall): never replaced. Its nods and
  // echoes (fact, emotion, detail) are: "면접 오늘이구나" and "친구 얘기였구나" are never better than the table.
  const REPLACES_NOT = new Set(['done', 'plan', 'offer', 'resume', 'recall', 'invite']);
  const FOLLOW_KEYS = new Set(['whyBare', 'soWhat', 'really']);
  // States that are often the answer to a question the resident has just asked ("점심 먹었어?" - "배고파", "어제 몇 시에 잤어?" - "졸려").
  // News, hurts, remarks and questions of the player's own are never read as answers.
  const ANSWERISH = new Set(['sleepy']);

  function villageHour(ctx) {
    if (Number.isFinite(ctx?.hour)) return ctx.hour;
    try {const d = W.KkulRhythm?.dateFor?.(new Date()) || new Date(); return d.getHours();} catch (_) {return new Date().getHours();}
  }
  const daytime = h => h >= 6 && h < 18;

  function detect(text, ctx = {}) {
    try {
      const raw = String(text || '');
      if (!raw.trim() || raw.length > 60) return '';
      const c = read(raw, ctx?.id);
      if (!c.core) return '';
      for (const [key, test] of DETECT) {
        if (!test(c)) continue;
        if (key === 'awakeNight' && Number.isFinite(ctx?.hour) && daytime(ctx.hour)) return 'awakeDay';
        return key;
      }
    } catch (_) {}
    return '';
  }

  // ---- what a table line may not say ----------------------------------------------------------------------------
  // The tables are written by hand and shared by the face-to-face and the text road. These rules keep a line out of a road or an hour
  // it does not fit, whoever wrote it; a key left with no usable line answers null and the older engines speak.
  // 1. a text thread cannot see a yawn or a face; 2. nothing orders the player to lie down or rest; 3. after bedtime nothing joins the
  // player in staying up; 4. nothing is promised to be kept (the layer stores nothing).
  const SEES = /네\s*(?:하품|얼굴|목소리|표정)|하품\s*(?:이|도|은)?\s*옮|소리\s*들리니까|얼굴\s*보니까/;
  const BED_KEYS = new Set(['sleepy', 'sleepyAsk', 'lullaby', 'awakeNight']);
  const ORDERS = /(?:^|[.!?…]\s+|그럼\s*|그냥\s*)(?:누워|눈\s*(?:좀\s*)?붙여|쉬어)\s*[.!~]/;
  const COMPANY = /너도\s*(?:안\s*자|깨\s*있|있네|지[.?]|한\s*챕터|아직)|같이\s*있자|안\s*자는\s*걸로|들켰|아까워서|자기엔\s*아까/;
  const KEEPS = /(?:기억해|적어|메모해|알아|넣어|남겨|써|접어|담아|새겨|걸어|꽂아)\s*둘게|장부에\s*적|나도\s*보고\s*싶네/;
  function unfit(key, line, channel) {
    if (channel !== 'field' && SEES.test(line)) return true;
    if (BED_KEYS.has(key) && ORDERS.test(line)) return true;
    if (key === 'awakeNight' && COMPANY.test(line)) return true;
    return (key === 'plainNoun' || key === 'plainBare') && KEEPS.test(line);
  }
  const gateFor = (key, ctx) => line => !unfit(key, line, ctx?.channel);

  // ---- lines and memory ---------------------------------------------------------------------------------
  const table = () => {const L = W.KkulEverydayLines; return L && typeof L === 'object' ? L : null;};
  const pals = (history, n) => (history || []).filter(m => m && m.from !== 'me' && m.text && (!m.kind || m.kind === 'text')).slice(-n);
  const mineRows = (history, n) => (history || []).filter(m => m && m.from === 'me' && m.text && (!m.kind || m.kind === 'text')).slice(-n);
  const memory = new Map();   // id -> {key, text, depth, plain}
  const spoken = new Map();   // id -> the last lines said here, kept apart from history so a reset thread does not repeat at once
  const called = new Map();   // id -> the last answer and the call that made it: one turn can reach this layer several times
  const hash = s => {let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h;};
  // `strict` is for the bare follow-ups, which are asked again and again: nothing said in this thread or here since is said twice.
  // `loop` is for facts and follow-ups: once every variant has been told, the one told longest ago is told again, never a stock "I don't know".
  function fresh(id, lines, history, seed, fill = s => s, strict = false, gate = null, loop = false) {
    // what was said here lately is a backstop for a thread whose history was cleared: once 8 resident lines are on record they decide alone
    const rows = pals(history, strict ? 400 : 8), recent = rows.map(m => m.text).concat(strict || rows.length < 8 ? spoken.get(id) || [] : []);
    const made = (Array.isArray(lines) ? lines : []).filter(l => typeof l === 'string' && l.trim() && (!gate || gate(l))).map(fill).filter(Boolean);
    const told = l => r => r.includes(l.slice(0, 12)) || l.includes(r.slice(0, 12)) && r.length >= 6;
    const free = made.filter(l => !recent.some(told(l)));
    if (!free.length) {
      if (!loop || !made.length) return '';
      const last = pals(history, 1)[0]?.text || '', since = l => recent.map(told(l)).lastIndexOf(true);
      const pool = made.filter(l => !told(l)(last));
      return (pool.length ? pool : made).reduce((a, b) => since(b) < since(a) ? b : a);
    }
    return free[hash(id + seed + (history || []).length) % free.length];
  }
  function forget(id) {if (id) {memory.delete(id); spoken.delete(id); called.delete(id);} else {memory.clear(); spoken.clear(); called.clear(); hardMemo.clear();}}
  const voice = (id, line) => id === 'miyu' ? (T()?.tone?.(id, line) ?? line) : line;
  const beat = (key, depth = 0) => ({topic: 'everyday', act: 'everyday', asked: key, ...(depth ? {depth} : {})});
  // The text is voiced before it is remembered, so a later follow-up finds it again by comparing with the history row.
  function say(id, line, key, depth = 0) {
    const text = voice(id, line);
    spoken.set(id, (spoken.get(id) || []).concat(text).slice(-60));
    memory.set(id, {key, text, depth});
    return {text, beat: beat(key, depth), everyday: key};
  }
  // The same turn reaches this layer more than once: the visitor route asks with the line squashed, the field route asks again after a
  // model check. The stamp is the line without spaces or tails, the length of the history and its last row, so every call of one turn
  // gets the same answer and uses up one variant, not three.
  function once(id, raw, history, make) {
    const h = history || [], last = h.length ? String(h[h.length - 1]?.text || '').slice(0, 20) : '';
    const stamp = raw.replace(/[\s?？!！.,~…ㅋㅎ]+/g, '') + '|' + h.length + '|' + last, hit = called.get(id);
    if (hit && hit.stamp === stamp && Date.now() - hit.at < 2500) return hit.res;
    const res = make();
    if (res) called.set(id, {stamp, at: Date.now(), res});
    return res;
  }

  // ---- hard lines ----------------------------------------------------------------------------------------
  // Words of ending a life, of being hurt or touched against one's will, that the shared risk reading does not catch alone. A line with one
  // is never answered from the tables, and neither is anything said in the same talk afterwards.
  const DARK = /아무\s*의미|의미가?\s*없|소용\s*없|이제\s*(?:다\s*)?필요\s*없|끝내고\s*싶|끝낼|끝내버|(?:안\s*일어나|안\s*깨|안\s*뜨)(?:고\s*싶|었으면|면\s*좋)|눈\s*(?:을\s*)?안\s*뜨|깨어나고\s*싶지|깨어나기\s*싫|디지고|디질|뒤지고\s*싶|뒤질|뒈|ㅈㅜㄱ|ㅈㅗㄱ|옥상|뛰어들|뛰어내|번개탄|목\s*(?:을\s*)?매|유서|유언|영영|영원히|떠날게|사라지|사라질|없어지|나\s*없이|태어나지|때려|때리|맞고\s*(?:다|살)|몸을?\s*만졌|내\s*몸|몰카|살\s*이유|살아서\s*뭐|생을\s*마감|극단\s*선택|극단선택|주거야|주글|주거버|뒤져|디져|죽어야|안\s*올\s*거|못\s*올\s*거|돌아오지\s*않|창문\s*(?:열고|밖)|난간/;
  // What a resident's own safety answer looks like once it is in a history row (the face-to-face rows carry only a beat).
  const RISK_TEXT = /(?<![0-9])(?:109|119|1393|1577)(?![0-9])|자살\s*예방|응급실/;
  // Risk, strain and serious news are read on the line as typed; the shared 'touchy' list (medicine, illness, grief, passwords ...)
  // and the care kinds (danger, injury, theft, bullying, a breakup) stop every intent, the hard-day ones too.
  function blocked(raw, history) {
    const D = W.KkulDialogue, t = T();
    if (D?.riskLevel?.(raw, history) || D?.strain?.(raw, history || []) || W.KkulConversation?.serious?.(raw)) return true;
    // "배고파 죽겠다" is a figure of speech and "좋아하는 주민" is a villager, not the private word
    const text = raw.replace(/죽겠[다어네음]*/g, ' ').replace(/(좋아하는|마을|다른)\s*주민/g, '$1 이웃');
    if (DARK.test(text) || t?.careful?.(text, history)) return true;
    const care = t?.careKind?.(text);
    return !!care && care !== 'thanks' && care !== 'cheer';
  }
  // A hard line said lately, or a safety answer given lately: for the rest of that talk nothing from the tables joke, riddle or chirp.
  const hardMemo = new Map();
  const hardLine = text => {
    if (!hardMemo.has(text)) {if (hardMemo.size > 300) hardMemo.clear(); hardMemo.set(text, blocked(text, []));}
    return hardMemo.get(text);
  };
  function hardLately(history, n = 8) {
    return mineRows(history, n).some(m => hardLine(m.text)) || pals(history, n).some(m => m.safety || m.policy || m.source === 'safety' || RISK_TEXT.test(m.text));
  }
  // "너는 안 외로워?" asks about the resident; the loneliness word in it is not the player's. It is let through only as the whole line,
  // with no risk or serious reading and no hard line of the player's just before it.
  function askedAboutYou(id, raw, history) {
    const D = W.KkulDialogue, c = read(raw, id);
    if (detect(raw, {id}) !== 'lonelyAsk' || /^(?:나|내가|저|제가)/.test(c.core) || c.len > 20) return false;
    if (D?.riskLevel?.(raw, history) || W.KkulConversation?.serious?.(raw)) return false;
    return mineRows(history, 3).every(m => detect(m.text) === 'lonelyAsk' || !blocked(m.text, []));
  }

  // ---- answering ----------------------------------------------------------------------------------------
  function answer(id, text, history, ctx = {}) {
    try {return build(id, text, Array.isArray(history) ? history : [], ctx || {});} catch (_) {return null;}
  }
  // The call KkulTurn.answer makes before every older route: a follow-up to a line said here, then an everyday intent. Both only
  // answer what they know; everything else goes on to the older routes as before.
  function first(id, text, history, ctx = {}) {
    try {
      const h = Array.isArray(history) ? history : [], c = ctx || {};
      return follow(id, text, h, c) || build(id, text, h, c);
    } catch (_) {return null;}
  }
  // Intents that only fill in where the older engine has nothing of its own: the nod, an echo or a plain "I don't know".
  const SOFT_ACTS = new Set(['take', 'reflect', 'listen', 'ack', 'unknown', 'fact', 'detail', 'emotion', 'share', 'taste', 'ask']);
  const OVER_GROUNDED = new Set(['complimentMe', 'goodNews', 'wowReact', 'sorryPlain', 'calledOut', 'nameCall', 'photoAsk', 'giftAsk', 'howAsk', 'thinkAsk', 'feedbackAsk', 'dislikeAsk']);
  const FALLBACK = new Set(['abilityAsk', 'tasteAsk', 'nounAsk', 'planAsk', 'remark']);
  // Facts about the resident: asked again, the same fact is told again in other words, never denied.
  const FACTS = new Set(['ageAsk', 'homeAsk', 'friendsAsk', 'whoLike', 'speciesAsk', 'dream', 'dreamNight', 'wish', 'happyAsk', 'dislikeAsk', 'loveAsk', 'likeMe']);
  // Welcome back is never a "I don't know": until the tables carry it in each voice, this stands for all of them (no resident is asked to come back).
  const DEFAULTS = {comeAgain: ['언제든 와도 돼. 나 여기 있을게.', '와도 되지. 오고 싶을 때 와.', '그럼. 편할 때 언제든 와.'],
    // "왜?" right after she comforted the player asks why she said so: because it is the player's trouble, never because of her hobby
    whySad: ['네 얘기니까. 그래서 마음이 쓰여.', '네가 속상한 건 나도 싫어서.', '그냥, 네 편이고 싶어서.'],
    moreSad: ['그래서 옆에 있으려고.', '그래서 네 얘기 더 들으려고. 하고 싶은 만큼만 해.', '그래서 오늘은 네 편만 들 거야.'],
    reallySad: ['응, 진짜. 빈말 아니야.', '진짜야. 네 얘기인데.', '진짜지. 그러니까 여기 있는 거야.']};
  const DONTKNOW = /(?:모르겠|몰라|처음 들|처음 듣|본 적이 없|거기까|생각이 안 나|좋다 싫다|잘 몰라)/;
  function weak(id, linked) {
    if (!linked || linked.grounded || linked.safety || linked.policy || linked.tool || linked.action) return false;
    const act = linked.beat?.act;
    if (REPLACES_NOT.has(act)) return false;
    const text = String(linked.text || '');
    return ['unknown', 'listen', 'ack', 'fact', 'detail', 'emotion', 'share'].includes(act) || text.length <= 44 && DONTKNOW.test(text) || !!W.KkulConversation?.unsure?.(id, text) || !!T()?.hollow?.(id, linked);
  }
  function build(id, text, history, ctx) {
    const raw = String(text || '').trim();
    const L = table();
    if (!L?.lines || !IDS.includes(id) || !raw) return null;
    if (ctx.kind && ctx.kind !== 'text' || ctx.quoted || ctx.scripted || ctx.night) return null;
    const lastPal = pals(history, 1)[0];
    if (ctx.plainOnly) return blocked(raw, history) ? null : plain(id, raw, history, ctx, L, lastPal);
    const key = detect(raw, {hour: villageHour(ctx), id});
    if (!key || FOLLOW_KEYS.has(key)) return null;
    if (FALLBACK.has(key) && !weak(id, ctx.linked)) return null;
    // after a hard line or a safety answer the talk stays with the older engines; only a goodbye still gets its ending
    if (key !== 'farewell' && hardLately(history)) return null;
    if (blocked(raw, history) && !(key === 'lonelyAsk' && askedAboutYou(id, raw, history))) return null;
    // a bare "있어" or "야" answers the resident's own question; it is not a call or a goodbye
    if (ANSWERS_ONLY.has(key) && lastPal && /[?？]\s*$/.test(lastPal.text)) return null;
    // a goodbye the older closing lines already recognise keeps its own ending
    if (key === 'farewell' && W.KkulConversation?.farewell?.(raw.toLowerCase())) return null;
    // a key the tables do not have yet is answered from the plain defaults, the same for every resident
    const own = L.lines[key]?.[id], list = Array.isArray(own) && own.length ? own : DEFAULTS[key];
    if (!Array.isArray(list) || !list.length) return null;
    // a short statement that answers the resident's own question is not an everyday remark, unless it says the same thing again
    if (ANSWERISH.has(key) && lastPal && /[?？]\s*$/.test(lastPal.text) && read(raw, id).len <= 18 && lastKey(id, history)?.key !== key) return null;
    const old = ctx.linked;
    // a banter line the older engine marks as grounded (a stock praise, a nod at good news) is replaced only for the intents that are about the resident itself
    const soft = !!old && !old.memoryId && !old.references?.length && SOFT_ACTS.has(old.beat?.act);
    if (old && (old.safety || old.policy || old.tool || old.action || REPLACES_NOT.has(old.beat?.act) || old.grounded && !(OVER_GROUNDED.has(key) && soft))) return null;
    return once(id, raw, history, () => {
      const noun = key === 'nounAsk' ? read(raw, id).core : '';
      const line = fresh(id, list, history, raw, l => l.replace('{n}', noun), false, gateFor(key, ctx), FACTS.has(key));
      if (!line) return null;
      const res = say(id, line, key, 0);
      // a goodbye ends the talk the way the older farewell lines do
      return key === 'farewell' ? {...res, closing: true} : res;
    });
  }

  // The old engine nodded and nothing else understood the line: a statement with content gets one real reaction. Default is no:
  // only a line made of plain Korean words, with nothing sad, hard, wished for, promised or greeted in it, and nothing hard said lately.
  const GREETING = /^(?:잘먹|잘자|좋은(?:꿈|하루|밤|아침)|메리|새해|해피|생일|축하|수고|고마|감사|미안|죄송|화이팅|파이팅|안녕|반가|오랜만|다녀왔|다녀올|나왔|자야겠|자러|잘게|잘께|잘래)/;
  // a statement is a whole sentence: it ends the way Korean sentences end, not on a noun, a particle or a cut-off word
  const SENTENCE_END = /(?:다|어|아|야|지|네|군|요|죠|해|래|까|니|냐|고|서|는데|은데|거든|잖아|음|함|임|듯|걸|게|데|도|만)$/;
  const PROMISE = /(?:올게|갈게|할게|해줄게|드릴게|보낼게|할거야|올거야|할래)$|가는길|퇴근길|출근길|귀가|집에가/;
  function plain(id, raw, history, ctx, L, lastPal) {
    const t = T();
    const c = read(raw, id);
    if (c.q || c.len < 4 || c.len > 40 || /^[ㅇㅋㅎㅠㅜ\s]+$/.test(raw)) return null;
    // Latin letters, spelled-out jamo, dates and bare numbers are not lines to answer from a table
    if (/[A-Za-z]/.test(raw) || /[ㄱ-ㅎㅏ-ㅣ]/.test(raw.replace(/[ㅋㅎㅠㅜ]+/g, '')) || (raw.match(/[가-힣]/g) || []).length < 4) return null;
    if (GREETING.test(c.core) || PROMISE.test(c.core) || !SENTENCE_END.test(c.core)) return null;
    if (detect(raw, {hour: 12, id})) return null;
    if (ctx.linked && !(t?.hollow?.(id, ctx.linked))) return null;
    if (lastPal?.beat?.asked === 'plainNoun' || lastPal?.beat?.asked === 'plainBare' || memory.get(id)?.plain && lastPal && memory.get(id).text === lastPal.text) return null;
    if (t?.heavy?.test?.(raw) || hardLately(history)) return null;
    if (SAD_OR_HEDGE.test(c.core) || QUESTIONISH.test(c.core)) return null;
    const noun = /^(?:나도|너도)/.test(c.core) ? '' : cleanNoun(t?.keyNoun?.(raw));
    // the noun lines that fit (one {n}, nothing promised); a resident with none left answers with the bare ones
    const nounList = noun && Array.isArray(L.lines.plainNoun?.[id]) ? L.lines.plainNoun[id].filter(l => typeof l === 'string' && (l.match(/\{n\}/g) || []).length === 1 && !unfit('plainNoun', l, ctx.channel)) : [];
    const withNoun = nounList.length > 0;
    const list = withNoun ? nounList : L.lines.plainBare?.[id];
    if (!Array.isArray(list) || !list.length) return null;
    const key = withNoun ? 'plainNoun' : 'plainBare';
    const line = fresh(id, list, history, raw, l => l.replace('{n}', noun), false, gateFor(key, ctx));
    if (!line) return null;
    const res = say(id, line, key, 0);
    memory.get(id).plain = true;
    return res;
  }
  // Only a plain noun the engine already extracted: two to eight hangul syllables, no particle left on it.
  // a question typed without the mark ("너 오늘 뭐 먹음") is the older engine's to answer
  const QUESTIONISH = /(?:뭐|뭘|무엇|누구|어디|언제|어떻게|어때|왜|얼마|몇|무슨|어떤|어느)[가-힣]{0,4}$/;
  const NOT_NOUN = /^(?:나도|너도|나는|너는|우리|그것|이것|저것|그건|이건|저건|하나|그렇게|이렇게|저렇게|그냥|진짜|정말|너무|아주|많이|다들|뭔가|아무|여기|거기|저기|지금|오늘|내일|어제|아까|이제|방금|먼저|다시|같이|혼자|계속|에이|아니|그래도|그래서|다음엔|다음에|근데|그런데|아직|조금|좀더|많은|모든|이런|그런|저런)/;
  // a wish ("그만두고 싶어", "가고 싶다"), a hedge and a sad or hard word: heard by the older engines, never ticked off with a stock remark
  const SAD_OR_HEDGE = /망|힘들|힘드|아프|슬프|슬퍼|우울|싫|짜증|화나|화났|속상|피곤|지쳤|지치|외롭|무섭|불안|걱정|실패|떨어|죽|괴롭|서럽|답답|미안|잘못|미워|미운|밉|한심|쓸모|못났|창피|부끄|민망|후회|지겨|눈물|울었|울고|공허|허무|두려|겁나|놀리|놀려|놀렸|놀림|우쭐|허세|뻥|구라|웃기지|그만|싶(?:다|어|은|지|네)|싶$|같아$|것같|거같|듯$/;
  function cleanNoun(n) {
    const s = String(n || '').trim();
    if (!/^[가-힣]{2,8}(?: [가-힣]{1,6})?$/.test(s) || NOT_NOUN.test(s)) return '';
    return s;
  }

  // ---- follow-ups -----------------------------------------------------------------------------------------
  function lastKey(id, history) {
    const last = pals(history, 1)[0];
    if (!last) return null;
    const mem = memory.get(id);
    if (mem && mem.text === last.text) return {key: mem.key, depth: mem.depth};
    if (last.beat?.topic === 'everyday' && last.beat.asked && !last.beat.asked.startsWith('plain')) return {key: last.beat.asked, depth: Number(last.beat.depth) || 0};
    return null;
  }
  // 왜 / 진짜 / 그래서 and its short cousins, said alone. 근데, 그럼 and 그런데 are not here: they start the player's next sentence.
  const FOLLOW = {
    why: /^(?:왜|왜그래|왜요|왜그런데|왜그런거야|왜그랬어|왜그렇게|왜그러는데|왜죠|어째서|왜냐면|이유가뭐야|왜그런건데)$/,
    really: /^(?:진짜|정말|진짜로|정말로|ㄹㅇ|진짜야|정말이야|진짜냐|진짜요|정말요|진짜임|레알|진짜루|진심)(?:이야)?$/,
    more: /^(?:그래서|그리고|그다음|그다음엔|그러고|그리고나서|그래서요|그래서뭐|그다음은|그리고요)$/,
    // "그게 뭔데", "무슨 꿈?": asks what her own last words meant
    what: /^(?:(?:그게|그건|그거|그)(?:뭔데|뭐야|뭐냐|뭐지|뭐였어|뭔지|뭐라는거야|무슨뜻이야|무슨말이야|뭔소리야|뭔말이야)|뭔데|뭔소리야|뭔말이야|무슨말이야|무슨소리야|무슨뜻이야|(?:무슨|어떤)(?:꿈|얘기|이야기|일|말)(?:이야|인데|이었어|인데요)?)$/,
    repeat: /^(?:뭐라고|뭐라구|뭐라고요|뭐라고했어|뭐라고했어요|방금뭐라고했어|방금뭐라그랬어|뭐라그랬어|뭐라했어|다시말해줘|다시말해봐|다시말해줄래|다시한번|다시한번말해줘|한번더|한번더말해줘|한번더말해봐|못들었어|잘못들었어)$/
  };
  const PETLIKE = /^(?:싫어|싫니|싫어해|불편해|불편하니|괜찮아|괜찮니|싫으면말해)$/;
  const PETSTOP = /^(?:알겠어|알았어|아|그래|응|오케이|그럼|미안)*(?:안할게|안만질게|안쓰다듬을게|그만할게|그만둘게|안만져|안할래|그만만질게|안쓰다듬어|괜히물어봤다)(?:요|용)?$/;
  // Lines of the player's own that are hard, or sad, or a hurt told: a bare "왜?" or "진짜?" after the resident's answer to one of them is
  // met by the older care, never by a stock reaction ("헤헤, 놀랐어").
  const HEAVY_KEYS = new Set(['badNews', 'workVent', 'lowMood', 'lonelyTell', 'lonelyAsk', 'scolded', 'mocked', 'takeSide', 'whatNow', 'sadToken', 'confessAsk', 'crushTell']);
  const followKind = c => {
    for (const kind of ['really', 'why', 'more', 'what', 'repeat']) if (FOLLOW[kind].test(c.core) || FOLLOW[kind].test(c.whole)) return kind;
    return '';
  };
  function follow(id, text, history, ctx = {}) {
    try {return followUp(id, String(text || '').trim(), Array.isArray(history) ? history : [], ctx || {});} catch (_) {return null;}
  }
  function followUp(id, raw, history, ctx) {
    const L = table();
    if (!L || !IDS.includes(id) || !raw || ctx.kind && ctx.kind !== 'text' || ctx.quoted) return null;
    const c = read(raw, id);
    if (c.len > 12) return null;
    const askedPet = pals(history, 3).some(m => m.beat?.asked === 'petAsk' || (L.lines.petAsk?.[id] || []).includes(m.text)), pet = askedPet && (PETSTOP.test(c.core) || PETLIKE.test(c.core));
    const kind = pet ? 'petStop' : followKind(c);
    if (!kind || kind !== 'repeat' && kind !== 'petStop' && c.len > 8) return null;
    const last = pals(history, 1)[0];
    // a bare question's word is only a follow-up to something said; behind a safety or policy line it is left alone
    if (!last || last.source === 'safety' || last.safety || last.policy) return null;
    // after a hard line the care path answers, however many fillers ("ㅠㅠ", "응", "그냥") sit between that line and this word
    if (hardLately(history)) return null;
    return once(id, raw, history, () => followLine(id, raw, history, ctx, L, last, kind, c));
  }
  function followLine(id, raw, history, ctx, L, last, kind, c) {
    const state = lastKey(id, history), gate = key => gateFor(key, ctx);
    // `bare` lines are asked for again and again: all told once, the one told longest ago comes round, never the older shared sentence
    const said = (lines, key) => fresh(id, lines, history, raw, s => s, true, gate(key), true);
    const out = (line, key, depth) => line ? say(id, line, key, depth) : null;
    // after the resident's answer to a sad line its own tied lines follow, then the plain caring defaults; the playful bare ones are for light talk
    const sad = !!state && HEAVY_KEYS.has(state.key);
    // ctx.whyFallback: the older 'why' branch has nothing of its own to say, so the resident answers in voice
    if (ctx.whyFallback) return kind === 'why' && !sad ? out(said(L.lines.whyBare?.[id], 'whyBare'), 'whyBare', 0) : null;
    if (kind === 'petStop') return PETLIKE.test(c.core) ? out(said(L.lines.petAsk?.[id], 'petAsk'), 'petAsk', 0) : out(said(L.lines.petStop?.[id], 'petStop'), 'petStop', 0);
    if (kind === 'repeat') {
      const lead = said(L.lines.repeatLead?.[id], 'repeatLead'), prev = String(last.text || '');
      return lead && prev.length <= 90 && !/[?？]\s*$/.test(prev) ? say(id, lead + ' ' + prev, 'repeat', 0) : null;
    }
    const depth = state ? state.depth + 1 : 0;
    if (kind === 'what') {
      if (/[?？]\s*$/.test(last.text) || !state && talkedAboutSelf(last)) return null;
      if (state && state.depth < 2) {
        const more = L.more?.[state.key]?.[id];
        if (typeof more === 'string' && more.trim() && !pals(history, 400).some(m => m.text.includes(more.slice(0, 12)))) return out(more, state.key, depth);
      }
      return sad ? null : out(said(L.lines.whatBare?.[id], 'whatBare'), 'whatBare', 0);
    }
    // her own question just before: "왜?" asks why she asked, which the older branch answers
    if (kind === 'why' && /[?？]\s*$/.test(last.text)) return null;
    if (kind === 'why') {
      if (state && state.depth < 2) {
        const why = L.why?.[state.key]?.[id];
        if (typeof why === 'string' && why.trim() && !pals(history, 400).some(m => m.text.includes(why.slice(0, 12)))) return out(why, state.key, depth);
      }
      // a line about what she is doing is explained by what she is doing; the older branch ties it to her hobby
      if (!state && talkedAboutSelf(last)) return null;
      if (sad) return out(said(DEFAULTS.whySad, state.key), state.key, depth);
      return out(said(L.lines.whyBare?.[id], 'whyBare'), 'whyBare', 0);
    }
    if (kind === 'really') return sad ? out(said(DEFAULTS.reallySad, state.key), state.key, depth) : out(said(L.lines.really?.[id], 'really'), 'really', state ? depth : 0);
    // more: the line's own 'more' when it has one, else a short in-voice reaction tied to nothing she did not say
    if (state && state.depth < 2) {
      const more = L.more?.[state.key]?.[id];
      if (typeof more === 'string' && more.trim() && !pals(history, 400).some(m => m.text.includes(more.slice(0, 12)))) return out(more, state.key, depth);
    }
    return sad ? out(said(DEFAULTS.moreSad, state.key), state.key, depth) : out(said(L.lines.soWhat?.[id], 'soWhat') || said(L.lines.plainBare?.[id], 'plainBare'), 'soWhat', 0);
  }
  // The resident's own line about what it is doing: a scene line, a 'now' answer or any 'I am ...ing' sentence.
  function talkedAboutSelf(last) {
    if (['now', 'own'].includes(last.beat?.act)) return true;
    return /(?:고\s*있어|는\s*중|중이야|있었어|하고\s*있)[.!~…\s]*$/.test(last.text);
  }
  // A line that names something else the layer understands is not a goodbye or a bedtime wish, whatever words it contains.
  const notBye = text => {const k = detect(text); return !!k && !['farewell', 'whyBare', 'soWhat', 'really'].includes(k);};

  W.KkulEveryday = Object.freeze({answer, first, follow, forget, detect, notBye, usable: (key, line, channel) => !unfit(key, String(line || ''), channel)});
})();
