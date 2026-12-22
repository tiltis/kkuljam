/* The day's sky and the season, as the neighbours talk about them, and one small thing each kind of weather brings
   that can be done together.

   What does not change, whatever is added later:
   - Nothing here can be missed for good. The weather of a day comes from the date, the same weather comes round again,
     and what a neighbour has to say about it is still there the next time.
   - It is by day only. At night nobody is asked anything.
   - Each neighbour is asked about the sky once a day. What was heard is kept and counted in the neighbours' note book.
   - A thing done together gives its keepsake the first time only, and counts toward closeness like any shared day.
   - Two who have fallen out today are left alone until that is over.
   - The scene is not told anything that is not drawn: nothing here changes what a neighbour is seen doing. */
(() => {
  'use strict';
  const W = window, key = 'kkuljam.village.skies.v1';
  const weathers = {'맑음': 'clear', '구름': 'cloud', '비': 'rain', '눈': 'snow', '안개': 'fog', '바람': 'wind'};
  const seasons = {'봄': 'spring', '여름': 'summer', '가을': 'autumn', '겨울': 'winter'};
  const dayWord = {clear: '맑은 날', cloud: '구름 낀 날', rain: '비 오는 날', snow: '눈 오는 날', fog: '안개 낀 날', wind: '바람 부는 날'};
  const keys = [...Object.values(weathers), ...Object.values(seasons)];

  /* One line for each sky and each season, in each neighbour's own way of talking. A weather line has to hold in any
     season that weather can come in (snow is winter only, rain never falls in winter), a season line in any weather,
     and both indoors as well as out. */
  const talk = {
    mugi: {
      clear: '볕이 좋아서 화분을 죄다 창가로 옮겼어. 그랬더니 내 자리가 없네.',
      cloud: '구름 낀 날엔 흙이 천천히 말라. 물뿌리개도 오늘은 쉬는 날이야.',
      rain: '비 오면 잎 뒷면부터 봐. 빗방울이 거기 매달려서 버티고 있거든.',
      snow: '화분에 눈이 쌓였길래 털어 줬어. 털고 보니 내 머리에도 있더라.',
      fog: '안개 낀 날엔 잎이 알아서 세수를 해. 나만 안 한 것 같네.',
      wind: '바람 불면 무청이 자꾸 눈을 가려. 어, 방금도 너인 줄 몰랐어.',
      spring: '봄엔 새순이 하루에 하나씩 나와. 세다가 꼭 하나를 놓쳐.',
      summer: '여름 흙은 아침에 만져야 해. 낮에는 흙도 나도 축 처져.',
      autumn: '가을엔 씨앗을 받아. 봉투에 이름 쓰다 내 이름을 써 버렸지 뭐야.',
      winter: '겨울엔 온실 문을 살살 열어. 따뜻한 공기가 먼저 나가 버리거든.'},
    bami: {
      clear: '…볕이 좋네. 편지지가 잘 마를 것 같아.',
      cloud: '흐린 날이 좋아. 종이가 눈부시지 않아서.',
      rain: '빗소리 들으면서 쓰면 편지가 길어져. …오늘은 세 장째야.',
      snow: '눈 오는 날엔 우체통까지 발자국이 남아. 누가 다녀갔는지 알 수 있어.',
      fog: '안개 낀 날엔 다들 목소리가 작아져. …나는 그게 편해.',
      wind: '바람이 편지지를 넘겨 버렸어. 뒷장부터 읽은 셈이네.',
      spring: '봄엔 편지 끝에 꽃잎을 붙여. …떨어지면 그것도 봄이고.',
      summer: '여름 새벽 라디오는 매미보다 먼저 시작해. 그 시간이 좋아.',
      autumn: '가을엔 접은 선이 잘 잡혀. 종이가 바삭해져서 그런가 봐.',
      winter: '겨울엔 답장이 늦어도 괜찮아. 다들 이불 속에서 쓰는 거 아니까.'},
    nabi: {
      clear: '볕 좋은 날은 반죽이 빨리 부풀어. 나보다 부지런하네.',
      cloud: '흐리면 쿠키가 더 노릇해 보여. 기분 탓인 거 알고 있음.',
      rain: '비 오는 날 쿠키는 금방 눅눅해져. 그러니 빨리 먹어야지. 내가.',
      snow: '눈 오는 날은 앞발 쿠키가 잘 나가. 발자국이랑 헷갈려서 그런가.',
      fog: '안개가 슈가파우더 같네. 핥아 봤는데 맛은 없었어.',
      wind: '바람에 수염이 한쪽으로 쏠렸어. 오늘은 이게 유행이야.',
      spring: '봄엔 창을 열고 구워. 냄새가 먼저 놀러 나가거든.',
      summer: '여름엔 오븐 앞이 제일 더워. 그래서 굽고 바로 도망쳐.',
      autumn: '가을엔 밤을 넣어 구워. 밤이 말고, 먹는 밤. ㅋㅋ',
      winter: '겨울엔 오븐 앞자리가 내 자리야. 쿠키는 핑계고.'},
    dori: {
      clear: '오늘 물이 반짝반짝해! 배 띄우기 딱이야. 아, 선원도 필요한데.',
      cloud: '구름 낀 날은 물이 잔잔해. 배가 똑바로 가. 아, 내 배 말이야!',
      rain: '비 오면 종이배가 금방 젖어. 그래서 오늘은 잎사귀 배야!',
      snow: '눈 위에 배를 끌었더니 길이 났어! 이게 눈길 항로야.',
      fog: '안개 속에선 뱃고동을 불어야 해. 꽥! 이렇게. 들렸어?',
      wind: '바람 분다! 돛 달 날이야. 아, 손수건이 돛인데 날아갈 뻔했어.',
      spring: '봄엔 물이 불어서 배가 멀리 가! 어디까지 갔는지는 비비가 알아.',
      summer: '여름엔 내가 배 대신 떠다녀. 선장이 배가 되는 거지!',
      autumn: '가을엔 낙엽이 배가 돼. 접을 필요도 없어! 그래도 난 접지만.',
      winter: '겨울엔 물가가 얼어서 항구가 쉬어. 그동안 배를 잔뜩 접어 둘 거야!'},
    tori: {
      clear: '볕이 좋으면 모자챙 그늘이 딱 떨어져. 오늘 각도 좋아.',
      cloud: '구름 낀 날은 모자가 좀 심심해해. 그늘 만들 일이 없으니까.',
      rain: '비? 내 모자는 방수야. …아마도. 그, 꼭지 쪽은 좀 젖었어.',
      snow: '모자에 눈이 쌓였어? 이건 겨울 한정 장식이야. 털지 마.',
      fog: '안개 속에서도 내 모자는 보이지? 그래서 기울여 쓰는 거야.',
      wind: '바람 부는 날은 모자를 꾹 눌러써. 눌린 건 싫은데 날아가는 건 더 싫어.',
      spring: '봄 숲엔 작년에 숨긴 도토리가 싹이 돼 있어. 숨긴 게 아니라 심은 거지.',
      summer: '여름엔 나무 그늘이 제일 큰 모자야. 내 것 다음으로.',
      autumn: '가을은 내 계절이야. 도토리가 떨어지면 다들 나를 쳐다봐.',
      winter: '겨울엔 둥근 돌이 차가워. 그래서 모자 안에 넣고 다녀.'},
    nunu: {
      clear: '볕이 방석에 반쯤 들었어. 나머지 반은 네 자리.',
      cloud: '저 구름, 덜 굳은 푸딩 같아. 흔들면 안 돼.',
      rain: '으응, 빗소리 나면 눈이 먼저 감겨. 지금도 반쯤.',
      snow: '눈이 내 털이랑 색이 같아. 누워 있으면 아무도 못 찾아.',
      fog: '안개 낀 날은 구름이 놀러 온 거야. 그래서 누워서 맞이해.',
      wind: '바람이 털을 빗겨 줘. 한쪽만 빗겨서 문제지.',
      spring: '봄엔 풀밭이 폭신해져. 어디 누워도 침대야.',
      summer: '여름엔 그늘 따라 조금씩 굴러가. 저녁엔 저쪽 끝에 있어.',
      autumn: '가을 볕은 캐러멜 색이야. 그래서 자꾸 배가 고파.',
      winter: '겨울엔 코코아 김으로 얼굴을 덥혀. 마시는 건 그다음.'},
    bibi: {
      clear: '물 맑은 날. 바닥 돌이 다 보여.',
      cloud: '구름 끼면 물이 잔잔해. 수제비 뜨기 좋아.',
      rain: '비 오면 물이 불어. 돌을 한 칸 올려 쌓아.',
      snow: '눈 덮이면 돌 자리가 안 보여. 발로 찾아.',
      fog: '안개 낀 물가는 조용해. 물소리만 들어.',
      wind: '바람 불면 돌이 흔들려. 받침부터 봐.',
      spring: '봄엔 물이 차가워. 그래도 들어가.',
      summer: '여름엔 배영. 하늘이 넓어.',
      autumn: '가을 돌은 볕을 오래 품어. 앉으면 따뜻해.',
      winter: '겨울엔 수영 대신 돌을 골라. 납작한 걸로.'},
    dot: {
      clear: '맑은 날엔 병마다 해가 하나씩 들어 있어. 세어 보니 일곱 개.',
      cloud: '병 안에 구름이 지나가. 하늘보다 조금 빨라.',
      rain: '빗방울 안에 마을이 거꾸로 들어 있어. 한 방울에 한 채씩.',
      snow: '눈송이를 병에 받았어. 들여다보는 사이에 물이 됐어.',
      fog: '안개 낀 날은 병이 텅 빈 것처럼 보여. 사실은 가득 찬 건데.',
      wind: '바람이 병 입구를 불고 지나가. 병마다 음이 달라.',
      spring: '봄 이슬엔 꽃가루가 떠 있어. 병 안에 작은 별자리가 생겨.',
      summer: '여름엔 아침 이슬이 일찍 가 버려. 그래서 나도 일찍 나와.',
      autumn: '가을 이슬엔 단풍 색이 비쳐. 병이 잠깐 주황색이야.',
      winter: '겨울 이슬은 얼어서 와. 병을 두드리면 소리가 나.'},
    podo: {
      clear: '볕 좋은 날엔 책을 널어. 책도 볕을 쬐어야 냄새가 좋아져.',
      cloud: '흐린 날은 추리소설 읽기 좋아. 범인도 흐린 날 움직이거든.',
      rain: '비 오는 날엔 읽던 쪽에 빗소리가 끼어들어. 그것도 책갈피야.',
      snow: '눈 오는 날은 좀 반가워. 펭귄이라 그런 건 아니고. …맞나.',
      fog: '안개 낀 날은 골목 간판이 안 보여. 그래서 가게 이름을 외워 뒀지.',
      wind: '바람이 책장을 먼저 넘겨. 결말을 먼저 볼 뻔했어.',
      spring: '봄엔 꽃갈피를 새로 눌러. 지금 두꺼운 책 밑에 여섯 장 있어.',
      summer: '여름엔 목도리가 덥냐고들 물어. 덥지. 그래도 내 목도리니까.',
      autumn: '가을엔 책이 잘 읽혀. 그래서 서재 불이 늦게 꺼져.',
      winter: '겨울 서재는 조용해. 책장 넘기는 소리가 제일 커.'},
    sori: {
      clear: '볕이 낮게 드네. 그늘이 긴 쪽에 앉을게.',
      cloud: '구름이 지나가는 걸 보면… 차가 알맞게 식어.',
      rain: '비 오는 날은 좋아. 나만 느린 게 아니라서.',
      snow: '눈이 껍데기에 쌓여. …털지 않아도 돼. 가볍거든.',
      fog: '안개 낀 날엔 찻김이 어디까지인지 모르겠어.',
      wind: '바람이 세면 찻잔을 두 손으로 들어. 더듬이는 접고.',
      spring: '봄엔 길가에 볼 게 많아. 그래서 더 천천히 가.',
      summer: '여름엔 차를 식혀 마셔. 기다리는 건 잘하니까.',
      autumn: '가을엔 찻잎이 잘 말라. …냄새가 먼저 와.',
      winter: '겨울엔 첫 모금이 뜨거워. 조금 뒀다 마실래.'},
    miyu: {
      clear: '볕이 좋네. 리본 색이 제대로 보이는 날이야. 네 것도.',
      cloud: '흐린 날은 벨벳이 낫지. 광택이 과하지 않으니까.',
      rain: '비는 별로야. 매듭이 처지거든. …우산은 같이 써도 돼.',
      snow: '눈은 봐줄 만해. 리본 위에 앉으면 레이스 같으니까.',
      fog: '안개 낀 날엔 진주가 먼저 보여. 나를 찾기는 쉽겠네.',
      wind: '바람이 매듭을 풀어 놨어. 다시 매면 돼. 이번엔 더 예쁘게.',
      spring: '봄꽃은 향부터 맡아 봐. 향 없는 건 예뻐도 반쪽이야.',
      summer: '여름엔 얇은 리본으로 바꿔. 너도 목이 답답해 보이는데.',
      autumn: '가을 색은 자주색이랑 잘 어울려. 그러니까 내 계절이지.',
      winter: '겨울엔 목도리 매듭을 봐. 네 건 좀 비뚤어. 이리 와 봐.'},
    jadu: {
      clear: '있잖아, 오늘 볕에 네 머리끝이 반짝여. 그거 예쁘다.',
      cloud: '구름 낀 날엔 꽃 색이 더 진해 보여. 연분홍이 제일 예뻐.',
      rain: '비 오는 날엔 꽃관을 집에 둬. 젖으면 꽃이 놀라니까.',
      snow: '눈 오는 날엔 창가에서 엮어. 눈송이 모양을 따라 해 보는 중이야.',
      fog: '안개 낀 날은 리본을 밝은 걸로 매. 멀리서도 나인 줄 알게.',
      wind: '바람 부는 날엔 꽃잎이 따라와. 있잖아, 네 어깨에도 하나 있어.',
      spring: '봄엔 꽃이 너무 많아서 못 골라. 그래서 조금씩 다 엮어.',
      summer: '여름엔 노란 꽃이 예뻐. 볕이랑 같은 색이라 그런가 봐.',
      autumn: '가을엔 열매를 엮어. 꽃관이 조금 무거워져도 든든해.',
      winter: '겨울엔 꽃 대신 솔잎을 엮어. 향이 오래가서 좋아.'}
  };

  /* One thing to do together for each kind of weather. Either of the two neighbours can be asked, whoever is met
     first; it is done once a day. `keep` is what stays afterwards, the first time only. All but listening to the
     rain are done under the open sky, so a neighbour who is indoors is not asked. `recall` is what the one who was
     there says on being shown the keepsake again. Each is also one skill from the shelf of the player's room
     (village-skills.js), done here in the open with a neighbour: `skill` is the page, and `tried` is what the scene
     tells of it, the player doing the skill, short enough for one page of the dialogue box. `told` is the one line
     kept with the memory of the day. */
  const doings = [
    {id: 'snowman', weather: 'snow', hosts: ['tori', 'nunu'], label: '눈사람 같이 만들기', keep: 'sky-button', title: '눈 오는 날의 눈사람', skill: 'join',
      told: '눈사람 머리를 올려 줬어요.', tried: '눈사람 머리를 올려 줬어요. 눈 굴리는 데만 푹 빠져 있었어요.',
      recall: {tori: '우리 눈사람 단추군. 세 번째 눈은 역시 필요 없었어.', nunu: '우리 눈사람 단추다아. 눈덩이 베개, 또 만들고 싶어.'},
      lines: {tori: '몸통은 내가 굴렸어. 너는 머리를 올려 줘. 모자는 내 걸 빌려줄게. …잠깐만이야.',
        nunu: '굴리다 졸려서 눈덩이가 베개가 됐어. 네가 머리를 올려 줄래? 나는 응원할게.'}},
    {id: 'rainsong', weather: 'rain', hosts: ['sori', 'bami'], inside: true, label: '빗소리 같이 듣기', keep: 'sky-leaf', title: '비 오는 날의 빗소리', skill: 'listen',
      told: '나란히 앉아 빗소리를 들었어요.', tried: '빗소리 하나에만 귀를 뒀어요. 딴생각이 들면 소리로 돌아왔어요.',
      recall: {sori: '그날 토란잎이네. 구멍으로 떨어지던 소리가 제일 맑았어.', bami: '…그날 토란잎이다. 구멍으로 같이 비 구경했지.'},
      lines: {sori: '찻잔마다 빗소리가 달라. 큰 잔은 낮고, 작은 잔은 높아. …여기 앉아. 한 곡 끝날 때까지만.',
        bami: '…빗소리, 같이 들을래? 말은 안 해도 돼. 처마 끝에서 떨어지는 게 제일 좋은 소리야.'}},
    {id: 'lantern', weather: 'fog', hosts: ['bibi', 'miyu'], label: '등불 같이 걸기', keep: 'sky-lamp', title: '안개 낀 날의 등불', skill: 'allow',
      told: '길목에 등불을 하나 걸었어요.', tried: '등불을 걸었어요. 안개는 그대로 두고 보이는 데까지만 밝혔어요.',
      recall: {bibi: '그날 건 등이네. 수평, 아직 맞아.', miyu: '그날 등불이네. 끈은 내가 묶었으니까 안 풀려.'},
      lines: {bibi: '안개는 못 걷어. 그래서 길목에 등을 걸어. 저쪽 끝을 잡아 줘. 수평 맞춰서. …됐어.',
        miyu: '안개한테 화내 봤자야. 등불이나 걸자. 끈은 이렇게 묶는 거야. 하나는 네가 걸어 봐. …나쁘지 않네.'}},
    {id: 'pinwheel', weather: 'wind', hosts: ['dori', 'nabi'], label: '바람개비 같이 돌리기', keep: 'sky-pinwheel', title: '바람 부는 날의 바람개비', skill: 'breathe',
      told: '바람개비가 팽그르르 돌았어요.', tried: '크게 들이쉬고 길게 후 불었어요. 바람개비가 팽그르르 돌았어요.',
      recall: {dori: '우리 바람개비다! 아직도 배처럼 생겼어! 또 불자!', nabi: '그 바람개비네. 날개 하나 짧은 게 여전히 잘 돌지?'},
      lines: {dori: '바람개비 접었어! 종이배 접던 종이로. 아, 그래서 좀 배처럼 생겼어. 숨 크게 쉬고 길게 불어 봐!',
        nabi: '바람개비 접는 중. 날개 하나가 짧은데 그게 더 잘 돌아. 길게 한번 불어 봐. 내 쪽 말고.'}},
    {id: 'quilt', weather: 'clear', hosts: ['mugi', 'podo'], label: '이불 같이 널기', keep: 'sky-pillow', title: '맑은 날의 이불 널기', skill: 'soothe',
      told: '이불에서 볕 냄새가 나기 시작했어요.', tried: '이불에서 볕 냄새가 났어요. 얼굴을 대고 천천히 맡아 봤어요.',
      recall: {mugi: '그날 넌 베개다! 아직 볕 냄새 나? 맡아 봐도 돼?', podo: '그날 베개네. 볕 두 시간이 알맞다는 건 맞는 말이었어.'},
      lines: {mugi: '볕 좋을 때 이불 널자! 그쪽 끝 잡아 줘. 어, 내 스카프가 같이 널렸네. 헤헤.',
        podo: '이불은 볕에 두 시간이 알맞아. 책에서 읽었어. 저쪽 귀퉁이를 잡아 줄래? …잘 맞췄네.'}},
    {id: 'cloudshape', weather: 'cloud', hosts: ['dot', 'jadu'], label: '구름 모양 같이 찾기', keep: 'sky-card', title: '구름 낀 날의 구름 모양', skill: 'describe',
      told: '둘이서 구름 하나에 모양을 정했어요.', tried: '보이는 대로만 말해 봤어요. 맞고 틀린 건 없었어요.',
      recall: {dot: '그날 구름 카드네. 병으로 보면 아직도 물고기야.', jadu: '내가 그려 준 구름 카드네. 다음엔 꽃관 구름도 그려 줄게.'},
      lines: {dot: '저 구름, 병으로 보면 물고기야. 그냥 보면 빵이고. 너는 뭐로 보여?',
        jadu: '있잖아, 저 구름 꽃관 같지 않아? 카드에 그리는 중이야. 너도 하나 골라 봐. 그려 줄게.'}}
  ];

  const hasFinal = w => {const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;};
  const josa = (w, a, b) => w + (hasFinal(w) ? a : b);
  const nameOf = id => (W.KkuljamCompanions?.list || []).find(r => r.id === id)?.name || id;
  const words = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];

  // {v, heard:{id:[sky or season keys]}, day, asked:[ids asked about the sky today], done: today's thing done together,
  //  kept:[things done together at least once, with their keepsake handed over], who:{thing: the neighbour it was done with}}
  function load() {
    const blank = {v: 1, heard: {}, day: '', asked: [], done: '', kept: [], who: {}};
    try {
      const raw = JSON.parse(localStorage.getItem(key) || 'null');
      if (!raw || raw.v !== 1 || typeof raw !== 'object') return blank;
      const heard = {};
      if (raw.heard && typeof raw.heard === 'object' && !Array.isArray(raw.heard))
        for (const id of Object.keys(talk)) {const got = words(raw.heard[id]).filter(k => keys.includes(k)); if (got.length) heard[id] = [...new Set(got)];}
      const kept = [...new Set(words(raw.kept).filter(k => doings.some(d => d.id === k)))], who = {};
      if (raw.who && typeof raw.who === 'object' && !Array.isArray(raw.who))
        for (const d of doings) if (kept.includes(d.id) && d.hosts.includes(raw.who[d.id])) who[d.id] = raw.who[d.id];
      return {v: 1, heard, day: typeof raw.day === 'string' ? raw.day : '', asked: words(raw.asked).filter(id => Object.hasOwn(talk, id)),
        done: doings.some(d => d.id === raw.done) ? raw.done : '', kept, who};
    } catch (_) {return blank;}
  }
  let book = load();
  const save = () => {try {localStorage.setItem(key, JSON.stringify(book)); return true;} catch (_) {return false;}};
  // a new day: everyone can be asked again, and the day's thing can be done again
  function turn(dayKey) {
    if (book.day === dayKey) return;
    book.day = dayKey; book.asked = []; book.done = '';
  }

  const skyOf = world => weathers[world?.weather] || '';
  const seasonOf = world => seasons[world?.season] || '';
  const doingOf = world => world?.quiet ? null : doings.find(d => d.weather === skyOf(world)) || null;
  const doneToday = (d, world) => book.day === world.dayKey && book.done === d.id;
  // two who are not speaking to each other today have something else on their minds
  const apart = (id, world) => {const mate = W.KkulTiffs?.mate?.(id); return !!mate && !!W.KkulTiffs?.apart?.(id, mate, world);};
  const heard = id => (book.heard[id] || []).slice();
  // under a roof: my room, a neighbour's house, the back room of the cafe, the tea house by the water
  const indoors = place => typeof place === 'string' && (place === 'home' || place === 'cafe-room' || place === 'brook' || place.startsWith('house:'));
  const fits = (d, place) => !!d.inside || !indoors(place);

  // what a neighbour will talk about next: today's sky first, then the season, then by turns
  function topic(id, world) {
    const sky = skyOf(world), season = seasonOf(world), got = book.heard[id] || [];
    if (sky && !got.includes(sky)) return sky;
    if (season && !got.includes(season)) return season;
    return sky && season ? (world.day % 2 ? season : sky) : sky || season;
  }
  const say = (id, spoken, told) => W.KkulBonds?.read ? W.KkulBonds.read(id, spoken, told) : '“' + spoken + '”' + (told ? ' ' + told : '');

  // whether this neighbour has today's thing waiting to be done together
  // a neighbour the player has not met yet says hello first: the sky and the day's thing come after that
  const stranger = id => W.KkulBonds?.met?.(id) === false;
  function waiting(id, world) {
    if (!world?.dayKey || world.quiet || apart(id, world) || stranger(id)) return false;
    const d = doingOf(world);
    return !!d && d.hosts.includes(id) && !doneToday(d, world) && fits(d, world.residents?.find(r => r.id === id)?.place);
  }

  /* What the neighbour in front of the player offers: the day's thing to do together if it is theirs and still to do,
     otherwise a word about the sky, once a day. `run` changes the record and returns the first page for the scene. */
  function offers(id, world, place) {
    if (!world?.dayKey || world.quiet || !Object.hasOwn(talk, id) || W.KkulBonds?.reading?.(id) || apart(id, world) || stranger(id)) return [];
    turn(world.dayKey);
    const d = doingOf(world);
    if (d && d.hosts.includes(id) && book.done !== d.id && fits(d, place)) return [{id: 'sky-doing', label: d.label, run() {
      turn(world.dayKey);
      if (book.done === d.id) return '';
      book.done = d.id;
      let got = '';
      if (!book.kept.includes(d.id)) {
        const real = !!W.KkulThings?.kinds?.[d.keep];
        const res = real ? W.KkulVillage?.collect?.(d.keep, {source: 'sky-' + d.id, place: place || 'square'}) : null;
        if (res?.ok) got = ' ' + josa(W.KkulThings.label(d.keep), '을', '를') + ' 받았어요.' + (res.page ? ' ' + res.page : '');
        // without the keepsake in hand it is still owed, and is given the next time
        if (res?.ok || !real) {
          book.kept.push(d.id); book.who[d.id] = id;
          try {
            W.KkulKeepsakes?.add?.({kind: 'moment', resident: id, from: 'together', place: place || 'square', action: 'sky',
              title: d.title, text: josa(nameOf(id), '과', '와') + ' 함께했어요. ' + d.told, source: ['sky', d.id].join('/')});
          } catch (_) {}
        }
      }
      save();
      W.KkulBonds?.mark?.(id, 'season', world.dayKey);
      // what the player did is the skill itself; the first time, the scene says which page of the shelf it was
      const page = W.KkulSkills?.learn?.(d.skill, id, world.dayKey) || '';
      return say(id, d.lines[id], d.tried + (page ? ' ' + page : '') + got);
    }}];
    if (book.asked.includes(id)) return [];
    const k = topic(id, world);
    if (!k || !talk[id][k]) return [];
    return [{id: 'sky-talk', label: Object.values(seasons).includes(k) ? '계절 얘기' : '날씨 얘기', run() {
      turn(world.dayKey);
      if (book.asked.includes(id)) return '';
      book.asked.push(id);
      const got = book.heard[id] || (book.heard[id] = []);
      if (!got.includes(k)) got.push(k);
      save();
      W.KkulBonds?.mark?.(id, 'season', world.dayKey);
      return say(id, talk[id][k], '');
    }}];
  }

  // for the note book: what kind of day it is, and what can still be done together
  function today(world) {
    const sky = skyOf(world), d = sky ? doings.find(x => x.weather === sky) : null;
    if (!sky) return null;
    return {sky, season: seasonOf(world), word: dayWord[sky], doing: d ? {id: d.id, label: d.label, hosts: d.hosts.slice(), done: doneToday(d, world), kept: book.kept.includes(d.id)} : null};
  }
  function note(world) {
    const t = today(world);
    if (!t || !t.doing) return '';
    const [a, b] = t.doing.hosts.map(nameOf), what = t.doing.label.replace(' 같이 ', ' ');
    if (t.doing.done) return '오늘은 ' + t.word + '. ' + what + '를 같이 했어요.';
    if (world?.quiet) return '오늘은 ' + t.word + '이었어요. 같은 날씨는 또 돌아와요.';
    return '오늘은 ' + t.word + '. ' + josa(a, '이나', '나') + ' ' + josa(b, '과', '와') + ' ' + what + '를 할 수 있어요.';
  }

  // what the neighbour the keepsake was made with says on seeing it again; nothing from anyone else
  function recall(id, kind) {
    const d = doings.find(x => x.keep === kind);
    return d && book.who[d.id] === id ? d.recall[id] || '' : '';
  }

  function reset() {book = {v: 1, heard: {}, day: '', asked: [], done: '', kept: [], who: {}}; try {localStorage.removeItem(key); return true;} catch (_) {return false;}}
  W.KkulSkies = Object.freeze({offers, waiting, today, note, heard, reset, recall, total: keys.length, keys: keys.slice(),
    line: (id, k) => talk[id]?.[k] || '', ids: Object.keys(talk),
    doings: doings.map(d => ({id: d.id, weather: d.weather, hosts: d.hosts.slice(), label: d.label, keep: d.keep, title: d.title, told: d.told, tried: d.tried, skill: d.skill, inside: !!d.inside, lines: {...d.lines}, recall: {...d.recall}})),
    kept: () => book.kept.slice(), madeWith: k => book.who[k] || ''});
})();
