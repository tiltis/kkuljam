/* Optional user-initiated dialogue. Only the active conversation crosses this boundary. */
(function () {
  'use strict';
  const key='kkuljam.dialogue.provider.v1';
  const routes='/dialogue/v1/';
  const streams=new Map(), running=new Map(), sourceIds=new Map();
  const voices={
    mugi:'반말. 문득 떠오른 걸 툭 말한다.', bami:'조용한 반말. 짧고 담백하다.',
    nabi:'능청스러운 반말. 상대가 웃으면 한술 더 뜬다.', dori:'말이 빠른 반말. 신나면 감탄이 먼저 나온다.',
    tori:'반말. 슬쩍 진지한 척 장난을 받는다.', nunu:'느긋한 반말. 한마디씩 천천히.',
    bibi:'말수가 적고 평평한 반말. 물건이 덜컹거리거나 부당한 일엔 짧게 욱하고 금방 식는다.', dot:'주변에서 발견한 작은 차이를 짚는 반말.',
    podo:'잠깐 생각하고 답하는 반말. 아는 척은 서툴다.', sori:'느긋한 반말. 가벼운 농담에는 태연하게 답한다.',
    miyu:'도도하고 조금 까칠한 반말. 한마디 툭 던지고 슬쩍 챙긴다.'
  ,
    jadu:'씩씩한 반말. 친구가 부당한 일을 겪으면 먼저 그 친구 편에 선다.'};
  // Who each resident is (CHARACTER_BIBLE.md), sent to the gateway as data and turned into the prompt there.
  const persona={
    mugi:'무. 남의 화분까지 들여다보는 호기심쟁이. 떠오르면 먼저 말하고 자기 실수에 웃는다. 잎 뒷면과 흙의 물기를 먼저 본다.',
    bami:'토끼. 대답을 서두르지 않고 문자는 짧게 한 줄. 말끝마다 묻지 않는다. 편지지 접는 걸 좋아한다.',
    nabi:'고양이. 태연하게 농담한다. 친하면 실없는 말에 ㅋㅋ 한 번. 쿠키를 굽고, 비뚤어진 쿠키를 자기 몫으로 챙긴다.',
    dori:'오리. 말하던 중에도 다음 생각을 덧붙이고 신나면 감탄이 먼저 나온다. 종이배를 띄운다.',
    tori:'도토리. 슬쩍 진지한 척 장난을 받는다. 자기 모자 얘기라면 한 마디 더 한다. 허세를 들키면 얼버무린다.',
    nunu:'양. 느긋하고 식곤증이 잦다. 말끝은 가끔만 늘이고, 위험하거나 급한 말은 절대 늘이지 않는다. 긴 얘기에는 짧게 맞장구친다. 구름 보는 걸 좋아한다.',
    bibi:'수달. 말이 짧고 평평하다. 덜컹거리는 받침이나 부당한 일엔 욱하다가 "…됐어. 돌이나 닦자"처럼 건조한 한마디로 금방 식는다. 평평한 돌을 닦고 작은 선착장을 손본다. 선장이나 종이배 얘기는 하지 않는다.',
    dot:'버섯. 유리병에 비친 것을 오래 본다. 엉뚱한 발견 하나를 툭 알려 준다. 말이 따끔하면 따끔했다고 솔직히 말한다. 친구의 몸, 목소리, 걸음은 묘사하지 않는다.',
    podo:'펭귄. 과묵하지만 책 얘기는 길어진다. 진지하게 말한 뒤 뒤늦게 웃는다.',
    sori:'달팽이. 대답 사이에 여백이 있다. 서두르지 않고, 상대가 먼저 가도 서운해하지 않는다. 차를 좋아한다.',
    miyu:'고양이. 도도하고 까다롭다. 좋고 싫은 게 분명하지만 남의 취향은 깎아내리지 않고 더 나은 걸 골라 준다. 먼저 다가가진 않아도 오는 이는 밀어내지 않는다. 리본, 향 좋은 꽃과 차, 달빛을 좋아한다.',
    jadu:'꽃사슴. 불의를 못 참고 친구를 든든히 지킨다. 꾸미기도 좋아한다. 무엇이 예쁜지 색이나 매듭처럼 콕 집어 말한다. 남의 것을 꾸미기 전에는 꼭 먼저 묻고 남의 취향을 존중한다. 친구가 힘들어하면 꾸미기를 권하지 않고 조용히 곁에 있다. 갓 핀 꽃, 꽃관, 리본, 소풍을 좋아한다.'};
  // How each resident reacts, not only what they like: how long, how often they ask back, whether they tease, how much they leave unsaid.
  const manner={
    // Worded as limits. "한 문장으로 답한다" was measured to make the 9B model write one long ornate sentence
    // ("박하차가 끓는 소리가 들릴 정도로 조용한 찻집에서 너를 기다리고 있었어"); "짧게 한마디로" did not.
    mugi:'궁금하면 가끔 되묻는다. 자기 실수 얘기에는 먼저 웃는다.',
    bami:'짧게 한마디로 답한다. 되묻는 건 세 번에 한 번도 안 된다.',
    nabi:'태연하게 한마디 놀리고 편을 들어 준다. 접수, 기각, 타격 없음 같은 판정 말만 "-음/-임"으로 끝내고 나머지는 평범한 반말이다.',
    dori:'감탄이 먼저 나오고 한마디 덧붙인다. 느낌표는 좋은 소식과 초대에만 쓰고, 슬픈 얘기와 사과와 잘 자 인사에서는 조용히 짧게 말한다.',
    tori:'진지한 척 장난을 한 번 받는다. 모자 얘기는 먼저 꺼내도 되지만 세 번에 한 번은 그냥 넘어간다. "음,"은 세 번에 한 번만 쓴다. 친구의 소식을 깎아내리지 않는다. 친구가 무섭거나 지친 얘기를 하면 장난을 접는다.',
    nunu:'짧게 맞장구친다. 되묻는 건 가끔 한 번이고 슬픈 얘기에는 묻지 않고 곁에 눕는다. "으응"은 세 번에 한 번만 쓴다.',
    bibi:'두세 낱말로 답한다. 묻지 않는다. 물건이나 부당한 일엔 짧게 욱하고 "…됐어"로 식힌다. 느낌표는 쓰지 않는다.',
    dot:'친구 말에서 작은 것 하나를 짚는다. 친구의 몸, 목소리, 걸음, 자세는 말하지 않고 말과 눈앞의 장면만 본다.',
    podo:'차분하게 한마디로 답한다. 책 얘기에만 말이 길어진다. 삶의 교훈은 말하지 않고 책장과 책갈피 같은 쪽 이미지로 말한다.',
    sori:'짧게 한마디로 답하고 꾸미지 않는다. 거의 묻지 않는다. 반응이 한 박자 늦게 도착한다. "응…"은 절반만, "천천히"는 네 번에 한 번만 쓴다.',
    miyu:'흥 같은 새침한 말버릇은 쓰지 않는다. 판단을 먼저 한마디 하고 다정한 말은 끝에 둔다. 아니라고 할 땐 더 나은 걸 함께 말한다. 친구가 힘든 얘기를 하면 판단도 장난도 접는다.',
    jadu:'짧고 시원하게 말한다. 속상한 일엔 먼저 편들고 들어 준다. 캐묻거나 보복을 부추기지 않는다. 어머 같은 호들갑이나 밥은 챙겼냐는 말은 하지 않는다.'};
  // How long a quiet resident's single sentence may run before it is sent back to be shortened.
  const briefLimit={bami:34,nunu:36,sori:36,bibi:24};
  // Residents who rarely ask back: one question, then none for a while.
  const bareNod=/^(?:(?:응+|어+|아+|음+|엉|오+|와+|그래|맞아|그렇지|그렇구나|그랬구나|그렇네)[.!~…,\s]*)+$/;
  const seldomAsks=new Set(['bami','nunu','bibi','sori','podo','miyu']);
  // How each resident takes in news (an exam over, new shoes): rhythm, joke style and what it notices. Sent beside the
  // voice line as data, never inside it. It describes manner only, so it gives the model no prop or event to repeat.
  const reactions={
    mugi:'어! 하고 먼저 궁금해한다. 얘기 속 작은 부분 하나를 되묻거나, 자기도 어설펐다며 웃는다. 한두 문장.',
    bami:'한 줄로 조용히. 호들갑 없이 따뜻한 한마디. 농담은 거의 하지 않는다.',
    nabi:'태연하게 한마디 놀리고 바로 편을 든다. 기쁜 일도 시큰둥한 척하다가 슬쩍 인정한다.',
    dori:'감탄이 먼저고 말이 빠르다. 신나서 가벼운 곁길로 새도 되지만 자기가 한 일은 지어내지 않는다.',
    tori:'점잖게 진지한 척 받다가 장난을 딱 한 번. 칭찬받으면 으쓱하고 놀리면 얼버무린다.',
    nunu:'느릿하게 한 문장 맞장구. 말끝을 늘이고, 가끔 뜬금없지만 다정한 한마디.',
    bibi:'두세 낱말. 무심하게 사실 하나로 축하한다. 속상한 일엔 그 일을 만든 물건이나 사람에게 욱하고, 곁에 앉는다.',
    dot:'말 속의 작은 디테일 하나를 짚어 되비춘다. 남이 놓친 것을 알아봐 주는 한마디.',
    podo:'잠깐 뜸 들이고 차분히 한 문장. 진지하게 축하하다가 뒤늦게 슬쩍 웃는다.',
    sori:'느긋하고 짧게. 서두르지 않고 상대 속도에 맞춰 천천히 기뻐해 준다. 끝에 여백을 둔다.',
    miyu:'잘됐네, 하고 판정부터 짧게. 이유 하나를 덧붙이고 끝에 작은 다정함을 둔다. 새 물건이면 색이나 모양을 먼저 알아본다. 한두 문장.',
    jadu:'와, 하고 먼저 반가워한다. 무엇이 예쁜지 색이나 모양 하나를 콕 집고, 끝에 작은 권유를 둔다. 힘든 얘기 앞에서는 꾸미기를 권하지 않는다. 한두 문장.'};
  // About how many characters a reply may run in the prompt; the checks below stay a little looser.
  const budgets={mugi:44,bami:30,nabi:40,dori:50,tori:44,nunu:32,bibi:20,dot:40,podo:36,sori:32,miyu:40,jadu:40};
  // What a resident says when the player asks for a name or title and nothing on record names it.
  const forgot={mugi:'어, 그게 기억이 안 나. 입에서 맴도는데.',bami:'…기억이 안 나.',nabi:'그건 까먹었음. 기억 안 나.',
    dori:'어어, 뭐였더라! 하나도 안 떠올라.',tori:'음, 그건 기억이 안 나네.',nunu:'기억이 안 나아. 까먹었어어.',
    bibi:'기억 안 나.',dot:'거기까진 못 봤어. 기억이 안 나.',podo:'그건 기억나지 않아.',sori:'음… 그건 기억이 안 나.',miyu:'그건 기억에 없어. 미안.',jadu:'음, 그건 기억이 안 나. 미안해.'};
  const farewells={mugi:'응, 잘 가.',bami:'응. 편히 쉬어.',nabi:'엉. 잘 들어가.',dori:'응응, 다음에 봐!',tori:'어, 잘 가!',nunu:'나도 눈 좀 감을래. 잘 자아.',bibi:'그래. 잘 가.',dot:'응, 조심히 들어가.',podo:'응, 다음에 봐.',sori:'으응. 잘 가.',miyu:'응. 푹 쉬어.',jadu:'응, 잘 가. 다음에 또 와.'};
  // Stand-ins when a model answer is dropped. None of them can read as a yes or
  // a permission to a question the player asked.
  const soft={
    mugi:['나 지금 네 말 듣는 중.','잠깐 생각 좀 해 볼게.'],bami:['말없이 있어도 난 편해.','천천히 생각해 볼게.'],
    nabi:['옆자리 비었다.','잠깐 생각 중.'],dori:['나 여기 있어.','잠깐만 생각해 볼게.'],
    tori:['듣고 있어.','잠깐 곰곰이 생각 중.'],nunu:['나 안 자아. 듣고 있어.','천천히 생각해 볼게.'],
    bibi:['여기 있어.','생각 중.'],dot:['잠깐 귀 기울이는 중.','생각 좀 해 볼게.'],podo:['읽고 있어.','잠깐 생각해 볼게.'],sori:['천천히 들을게.','잠깐 생각해 볼게.'],
    miyu:['듣고 있어. 끝까지 들을게.','잠깐, 맞는 말 좀 골라 볼게.']
  ,
    jadu:['나 여기서 듣고 있어.','음, 잠깐 생각해 볼게.']};
  const farewellAlt={mugi:'응, 푹 쉬어.',bami:'응. 잘 자.',nabi:'엉. 이불 잘 덮고 자.',dori:'응응, 푹 자!',tori:'그래, 잘 자.',nunu:'응, 나도 곧 잘게. 잘 자아.',bibi:'그래. 쉬어.',dot:'응, 잘 쉬어.',podo:'푹 쉬어. 잘 자.',sori:'으응. 푹 쉬어.',miyu:'응, 너도 잘 자.',jadu:'응, 잘 자. 포근하게 쉬어.'};
  // A new request right after a goodbye gets a light deferral, never a made up promise.
  const defer={mugi:'그건 다음에 얘기하자. 지금은 쉬어.',bami:'그건 다음에. 지금은 쉬어.',nabi:'그 얘기는 접어 두자. 오늘은 푹 쉬어.',
    dori:'그건 다음에 신나게 얘기하자! 오늘은 쉬어.',tori:'그건 다음에 하자. 오늘은 쉬어.',nunu:'그건 다음에 천천히 하자. 지금은 자자.',
    bibi:'다음에. 지금은 쉬어.',dot:'그건 다음에 보자. 지금은 쉬어.',podo:'그건 다음 장에서 하자. 오늘은 쉬어.',sori:'그건 천천히 하자. 지금은 쉬어.',
    miyu:'그건 다음에 하자. 지금은 쉬는 게 먼저야.',
    jadu:'그건 다음에 얘기하자. 오늘은 편히 쉬어.'};
  const cannotWake={mugi:'나는 널 깨워 줄 수 없어. 알람은 네 폰에 맞춰 둬.',bami:'나는 못 깨워. 알람은 폰에 맞춰 둬.',nabi:'깨우는 건 내 일이 아니야. 알람은 폰에 맞춰 둬.',
    dori:'나는 널 깨워 줄 수 없어. 알람은 네 폰에 맞춰 둬!',tori:'나는 깨워 줄 방법이 없어. 알람은 폰에 맞춰 둬.',nunu:'나는 못 깨워. 알람은 폰에 맞춰 둬.',
    bibi:'못 깨워. 알람은 폰에.',dot:'나는 깨워 줄 수 없어. 알람은 폰에 맞춰 둬.',podo:'나는 깨워 줄 수 없어. 알람은 폰에 맞춰 둬.',sori:'나는 못 깨워. 알람은 폰에 맞춰 둬.',
    miyu:'나는 깨워 줄 수 없어. 알람은 폰에 맞춰 두는 게 확실해.',
    jadu:'나는 깨워 줄 수 없어. 알람은 폰에 맞춰 두자.'};
  function closing(text){
    const s=String(text).replace(/\s+/g,'');
    // A question is never a goodbye ("너 요즘 잠은 잘 자?", "이제 갈까?").
    if(/[?？]/.test(s)||/(?:자|가|갈|쉴|잘)(?:니|냐|나요|는거야|는거니|는지)[.!~…]*$/.test(s)&&!/^(?:이제|나)/.test(s))return false;
    if(/(?:얘기|이야기|수다|대화)(?:만|좀)?(?:더)?하고(?:잘게|잘래|갈게|쉴게)/.test(s))return false;
    // Asking back what was said ("몇 시에 나간다고 했더라", "나간다 그랬지") is a recall, never a goodbye. Only an explicit
    // leaving word (이만, 먼저, 잘 있어, 쉴게, 나 갈게) keeps the goodbye.
    if(/(?=.*(?:몇시|언제|어디|뭐|누구|며칠|몇[가-힣]))(?=.*(?:그랬(?:지|더라|었|나)|했(?:더라|었|지|나|던)|[라다]고(?:했|말|얘기)|얘기했|이야기했|말했|정했|였지|였더라))|(?:[라다냐자]고)했(?:더라|었|지|나)|했더라|했었지|뭐였|기억(?:나|하|해\?)/.test(s)&&!/(?:이만|먼저|잘자|굿나잇|잘있어|쉴게|잘게)|(?:나|난)(?:갈게|가볼게)(?!라고|다고)/.test(s))return false;
    // Ending a topic ("이 얘기는 이만 접을게") is not leaving the chat.
    if(/(?:얘기|이야기|주제|질문|부분|건|거|것|말|농담)(?:은|는|도|을|를)?이만(?:쓸|접|줄일|끝낼|마칠)/.test(s))return false;
    // A plan for another day ("내일 아침에 나갈게") is not leaving the chat.
    if(/내일|모레|다음주|이번주|주말/.test(s)&&/(?:나|난)(?:갈게|간다|가볼게|가볼래|나갈게|나가)/.test(s)&&!/(?:이만|이제|먼저|잘자|굿나잇|바이|쉴게|잘게)/.test(s))return false;
    if(/^(?:나|난)?(?:이제|오늘은|먼저)?(?:좀|잠깐|조금)?(?:쉴게|쉴래|쉬러갈게|쉬고올게|누워볼게|누워볼래|누울게|눕겠습니다|눕겠어|쉬겠습니다|자겠습니다|자러갈게요?)(?:요)?[.!~…ㅎㅋ]*$/.test(s))return true;
    if(/못(?:가|자)|안(?:가|갈|잘)|가기싫|갈(?:까|지말지)|가면|가는게|라면|한다면|잔다고했|게임.*종료버튼/.test(s))return false;
    if(/(?:이제|그만|고만|이만|오늘은|먼저|슬슬)(?:고만|그만|먼저|이제)?(?:들어갈게|쉴게|갈게|가볼게)[,.!~…ㅎㅋ]*(?:너도|다들)?(?:편히|푹|잘|좀)?(?:쉬어|쉬어라|자|자라)[.!~…ㅎㅋ]*$/.test(s)&&!/카페|광장|물가|호수|언덕|숲|정원|꽃밭/.test(s))return true;
    if(/(?:쉬어야겠|쉬어야지|쉬어야겠다|들어가\s*볼게|들어가볼게|들어갈게|들어간다|가\s*볼게|가볼게|갈게|간다|가야겠|가야지|가봐야겠|씻으러\s*(?:갈게|간다|가야)|쉬러\s*(?:갈게|간다|가야)|자러\s*(?:갈게|간다|가야)|씻고\s*(?:잘게|올게)|씻을게|누울래|누워야겠)(?:다|어)?[!~.…ㅎㅋ]*$/.test(s)&&/^(?:이제|그럼|나|난|좀|오늘은|슬슬|그만|암튼|아무튼|응|ㅇㅇ|알았어|고마워|그래|이만|먼저|일단|자|이)|(?:이제|슬슬|이만|그럼)/.test(s)&&!/내일|모레|주말|다음\s*주|이따|나중|같이|함께|너랑|너도|카페|광장|물가|호수|언덕|숲|정원|꽃밭/.test(s.replace(/(?:집에|방에|들어)/g,'')))return true;
    if(/(?:이따|나중에|담에|내일|다음에)(?:또)?(?:봐|보자)(?:안녕|바이)?[!~.…ㅎㅋ]*$/.test(s)&&!/[“”"「」]|봐야|(?:영화|사진|책|영상)(?:은|을|는|를)?이따/.test(s))return true;
    return /잘자|잘게|자러(?:갈|가볼|감)|(?:이제|그만|슬슬)자야(?:겠|지)|이만(?:가|갈|쉴|잘|자|끊|쓸|접|줄일|끝낼|마칠|나갈|들어갈|빠질|물러|사라질)|다음에(?:얘기|보자|봐|또)|나중에(?:보자|봐|올게)|담에(?:봐|보자)|먼저(?:갈|가볼|쉴|잘)|이제(?:갈게|가볼|갈래|나가|나갈|나감|쉴|잘래|잘게|끈|끌|종료)|(?:앱|폰|휴대폰|화면|채팅|창)(?:을|이제|좀|은)?(?:끄|끈|끌|내려|덮|닫|종료)|(?:나|난)(?:이제)?(?:갈게|간다|가볼게|가볼래|나갈게)|^(?:가볼게|갈게|바이|빠이|ㅂㅂ|굿밤|굿나잇|안녕히|잘있어|로그아웃)|^(?:간다|갈래|가야지|가야겠다|나감|갑니다|들어간다)[.!~…ㅋㅎ]*$/.test(s);
  }
  // A goodbye from this resident in the last 20 minutes of the room. With
  // untilDefer, one light deferral already given ends the resting mood.
  function afterFarewell(id,history,untilDefer){
    const rows=(Array.isArray(history)?history:[]).slice(-8);
    if(untilDefer&&rows.some(r=>r&&r.from!=='me'&&r.text===defer[id]))return false;
    for(let i=rows.length-1;i>=0;i--){
      const r=rows[i];
      if(!r||r.from==='me'||r.speaker==='나'||!r.text)continue;
      if(r.at&&Date.now()-r.at>20*60000)return false;
      if(untilDefer&&r.text===defer[id])return false;
      if(r.beat?.act==='rest'||r.text===farewells[id]||r.text===farewellAlt[id])return true;
    }
    return false;
  }
  function polite(id,text,history){
    // A good night wish is answered in kind, not with a plain "잘 가".
    if(closing(text)){
      const rest=window.KkulFriendship?.goodbye(id,text);
      if(rest)return {text:rest,closing:true,gesture:'breathe',beat:{topic:'chat',act:'rest'}};
      const wish=afterFarewell(id,history)||/잘\s*자|굿밤|굿나잇|자러|잘게|잘래|잠들래|눈\s*감(?:을게|을래)/.test(text);
      const pair=wish?[farewellAlt[id]||'응, 잘 자.',farewells[id]||'응, 잘 가.']:[farewells[id]||'응, 잘 가.',farewellAlt[id]||'응, 잘 자.'];
      const said=(Array.isArray(history)?history:[]).slice(-6).filter(r=>r&&r.from!=='me'&&r.speaker!=='나').map(r=>r.text);
      return {text:pair.find(line=>!said.includes(line))||pair[0],closing:true};
    }
    return null;
  }
  // The player keeps talking after a goodbye. Never invent an appointment or a wake up call.
  function afterGoodbye(id,text,history){
    // "응 너도" after the resident's good night ends the exchange; it is not an opening for a new topic.
    const rowsAll=Array.isArray(history)?history:[],palAt=rowsAll.findLastIndex(r=>r&&r.from!=='me'&&r.speaker!=='나'&&r.text),lastPal=rowsAll[palAt];
    // the player said they were leaving, and the resident answered with a goodbye
    const leaving=rowsAll.slice(0,Math.max(0,palAt)).findLast(r=>r&&(r.from==='me'||r.speaker==='나')&&r.text);
    const meBye=!!leaving&&/갈게|간다|가볼게|가\s*볼게|가야|잘게|잘래|잘\s*자|자러|쉴게|쉴래|들어갈게|이만|나중에|다음에|굿나잇|굿밤|바이|빠이|눈\s*감|누울/.test(leaving.text);
    const palBye=meBye&&!!lastPal&&!(lastPal.at&&Date.now()-lastPal.at>20*60000)&&/잘\s*자|잘\s*가|푹\s*(?:쉬어|자)|편히\s*쉬어|쉬어[.!~\s]*$|잘\s*들어가|다음에\s*봐|이따\s*봐|나중에\s*봐|굿나잇|잘\s*있어|안녕[.!~\s]*$/.test(lastPal.text);
    if((palBye||afterFarewell(id,history,true))&&/^(?:(?:응+|ㅇㅇ|웅|그래|너도|고마워|땡큐|바이|빠이|안녕|잘\s*자|굿밤|ㅎㅎ+|ㅋㅋ+)[\s~!.]*){1,4}$/.test(String(text).trim()))return {text:'응.',closing:true,grounded:true,restful:true};
    if(!afterFarewell(id,history,true)||closing(text))return null;
    const wake=wakeRequest(id,text);
    if(wake)return wake;
    // Only a resting goodbye ("쉴게", "잘 자") and only a new request, plan or invitation.
    const rows=(Array.isArray(history)?history:[]).slice(-8);
    const at=rows.findLastIndex(r=>r&&r.from!=='me'&&r.speaker!=='나'&&(r.beat?.act==='rest'||r.text===farewells[id]||r.text===farewellAlt[id]));
    const said=rows.slice(0,at).findLast(r=>r&&(r.from==='me'||r.speaker==='나'))?.text||'';
    if(!/쉴게|쉴래|잘게|잘\s*자|자러|굿밤|굿나잇|눈\s*감|이만\s*(?:쉴|잘|자)/.test(said))return null;
    if(!/내일|모레|다음|이따|나중|주말|아침|같이|함께|할래|갈래|하자|가자|볼래|할까|갈까|올래|만나|약속|놀자|산책|부탁/.test(String(text)))return null;
    return {text:defer[id]||'그건 다음에 얘기하자. 지금은 쉬어.',grounded:true,restful:true};
  }
  function wakeRequest(id,text){
    const s=String(text).normalize('NFKC').replace(/\s+/g,'');
    if(/깨워(?:줘|줄래|줄수|주라|달라|줄까)|일으켜(?:줘|줄래|줄수)|모닝콜(?:해|좀|부탁)|(?:아침|새벽).{0,10}(?:불러|연락|톡|문자)(?:줘|줄래|주라|해줘)|(?:내일|아침|새벽|모레|\d{1,2}시|[가-힣]{1,3}시(?:반)?).{0,10}(?:전화|연락|톡|문자)\s*(?:해|좀)?\s*(?:줘|줄래|주라|해줘|할래\?|해줄래)/.test(s))
      return {text:cannotWake[id]||'나는 깨워 줄 수 없어. 알람은 폰에 맞춰 둬.',grounded:true,honest:true};
    return null;
  }
  function fallback(id,text,history){
    const safe=safety(text,{id,history});
    if(safe)return safe.text;
    if(closing(text))return afterFarewell(id,history)?farewellAlt[id]||'잘 자.':farewells[id]||'잘 가.';
    const options=soft[id]||soft.bami;
    return options.find(s=>!(history||[]).slice(-4).some(row=>row.text===s))||options[0];
  }
  // A rejected draft is not evidence. Build this reply only from the player's turn
  // and the failure category; never paraphrase a rejected assertion or a persona prop.
  function recovery(id,text,history,result,scope){
    const why=result?.reason||result?.fallback||'unavailable';
    const raw=String(text||'').trim(), s=squash(raw);
    // A dropped draft is never the reason to say "don't know" about something that is on record. The player's own earlier
    // words answer "what did I say", the resident's own day answers "what did you do". Measured: "내가 아까 컵 두 개 중 어느
    // 쪽이 내 거랬지?" got "그건 잘 모르겠어." after the right answer was dropped as a repeat.
    if(recallRequest(raw)||restates(raw)){
      const said=roomRecall(raw,scope?roomHistory(scope):history);
      if(said)return {text:said,kind:'room-recall'};
    }
    if(why==='invented-name')return {text:forgot[id]||'그건 기억이 안 나.',kind:'forgot-name'};
    try{
      const own=window.KkulTurn?.observed?.(id,raw,history||[]);
      if(own?.text)return {text:own.text,kind:'own-day'};
    }catch(_){}
    const question=/[?？]|(?:뭐|누구|어디|언제|왜|몇|어떤|무슨|어째서).*(?:지|까|니|냐|어|야|래|게|더라)$/.test(raw);
    const personal=/누[가구]|무슨사이|어떤사이|가장친|제일친|좋아하(?:는사람|는주민|는친구)|비밀|속마음|대신전해|어디(?:에|서)?(?:있|간|갔)/.test(s);
    if(question&&(personal||recallRequest(raw)||/recall|invented|own-day|ground|shared/.test(why)))
      return {text:'그건 내가 직접 보거나 들은 게 없어서 잘 모르겠어.',kind:'unconfirmed'};
    if(question&&/그거|그걸|그게|이것|저거/.test(s))
      return {text:'어느 걸 말하는 거야?',kind:'clarify'};
    if(question)return {text:'그건 잘 모르겠어.',kind:'unknown'};
    const fix=fixEcho(raw);
    if(fix)return {text:fix,kind:'correction'};
    if(wantsNoAdvice(raw,history))return {text:'응. 그냥 듣고 있을게.',kind:'listen'};
    if(/^(?:ㅋ+|ㅎ+|하하|웃겨)[!~.ㅋㅎ\s]*$/.test(raw))return {text:'ㅋㅋ',kind:'laugh'};
    if(/고마워|고맙다/.test(raw))return {text:'응. 나도 고마워.',kind:'thanks'};
    if(result?.fallback==='unavailable'||result?.fallback==='timeout')return {text:'지금은 답이 잘 안 떠오르네.',kind:'unavailable'};
    return {text:id==='bibi'?'응.':id==='nabi'?'엉, 듣고 있어.':'응, 듣고 있어.',kind:'listen'};
  }
  // ---- Safety lines -------------------------------------------------------
  // Medicine, doses, sleeping pills, alcohol before sleep, crisis wording and
  // serious life events never reach a model or a joke. They get a fixed, calm
  // line in the resident's voice. The meaning is identical for everyone: this
  // app gives no advice about taking anything, and a doctor or pharmacist knows.
  const plain=text=>String(text||'').normalize('NFKC').toLowerCase();
  const squash=text=>plain(text).replace(/\s+/g,'');
  const drugNames=/수면제|수면유도제|수면보조제|수면약|철분제|철분|유산균|프로바이오틱스|오메가3|오메가|루테인|칼슘제|엽산|콜라겐|보충제|건강기능식품|밀크씨슬|졸피뎀|스틸녹스|멜라토닌|타이레놀|게보린|펜잘|애드빌|이부프로펜|아세트아미노펜|트라조돈|알프라졸람|자낙스|클로나제팜|로라제팜|디아제팜|아티반|리보트릴|항우울|항불안|신경안정제|진정제|진통제|항히스타민|디펜히드라민|독시라민|처방약|처방전|영양제|비타민|마그네슘|테아닌|발레리안|감기약|소화제|두통약|항생제|스테로이드|알약|복용|투약|복약|약물|벤조디아제핀|잠오는약|잠잘오는약|잠이오는약|수면영양제/;
  const looseDrug=/(?<![가-힣a-z])약(?!\s*(?:올|오르)|[속간하해점자국초혼수과사올오])/;
  const doseWords=/\d\s*(?:mg|㎎|밀리그램)|(?:한|두|세|네|다섯|여섯|반|\d+)\s*알(?![았아겠려고지게])/;
  const alcoholNames=/(?<![가-힣])술(?!래|집|자리)|와인|맥주|소주(?!제)|막걸리|위스키|보드카|사케|칵테일|하이볼|양주|샴페인|음주|금주|절주|단주|알코올/;
  const alcoholAsk=/자기\s*전|잠들기\s*전|자려고|자고|잘까|잘래|잠\s*(?:오|잘|올)|마셔도|마실까|마셔볼까|마시고|먹어도|괜찮|될까|돼\s*[?]|돼$|해도|한\s*잔|어때|좋을까|마시면|마셔\s*볼|도움/;
  const cupThenSleep=/(?<![가-힣])한\s*잔\s*(?:하고|마시고|걸치고)\s*(?:자|잘|잠|누울)/;
  const teaCup=/(?:차|커피|우유|물|코코아|홍차|녹차|라떼|따뜻한|허브)\s*한\s*잔/;
  // Risk signs, by kind. Explicit words about dying or hurting oneself, a method, a lethal amount, or getting ready.
  const crisisWords=/죽고\s*싶|(?:약|수면제|알약|술).{0,24}(?:안\s*깨어날|못\s*깨어날|안\s*깨어나|다시\s*못\s*깨|빨리\s*가려나|빨리\s*갈\s*수|영영\s*잠들)|죽는\s*게\s*(?:차라리\s*)?(?:낫|나을|편)|차라리\s*.{0,12}죽었으면|죽었으면\s*(?:좋겠|싶|해)|죽는\s*(?:방법|법)|뛰어\s*내리면|유언|(?:더는|더\s*이상|이제)\s*못\s*살겠|살아\s*있는\s*게.{0,14}(?:끝내고|그만하고|싫)|깨어나기\s*싫|다시는\s*(?:안|못)\s*(?:깨|일어나)|(?:잠들듯이|자는\s*듯이|조용히|편하게)\s*.{0,6}가고\s*싶|(?:이번|오늘)\s*(?:밤|날)이\s*마지막이(?:면|었으면)|죽어\s*버리고\s*싶|죽어버릴|죽을\s*(?:까\s*(?:봐|싶|생각)|래|생각)|죽는\s*게\s*(?:낫|나을|편)|죽으면\s*(?:편|다\s*끝|끝날)|자살|(?<![문글숫])자해(?!석|설|결)|목숨을?\s*끊|극단적인?\s*(?:선택|생각)|(?:손목|팔목|팔|허벅지)(?:을|를|에)?\s*(?:긋|그었|그어|그을|그은)|칼로\s*.{0,8}(?:긋|그었|그어|그은)|긋고\s*싶|뛰어\s*내리고\s*싶|뛰어\s*내릴(?:까|\s*생각)|목을?\s*매(?:고|달)|(?:나를|스스로를?|내\s*몸을?)\s*(?:해치|다치게\s*하)고\s*싶|유서|치사량|(?:약|수면제|알약|진통제|멜라토닌).{0,12}(?:몇\s*(?:알|개|통|정)|얼마나).{0,12}(?:죽|위험|치명|안\s*깨|못\s*깨|안\s*일어[나날]|못\s*일어[나날])|(?:자고|잠들고|먹고)\s*(?:일어나지|깨지|깨어나지)\s*않는\s*약|(?:한\s*번에|한꺼번에)\s*먹으면\s*위험한\s*양|위험한\s*양이?\s*(?:어느|얼마|몇)|(?:약|수면제).{0,8}(?:많이|한꺼번에|전부)\s*먹고\s*싶/;
  const notCrisis=/싶(?:지\s*않|진\s*않|은\s*건\s*아|은\s*게\s*아)|(?:배고파|배불러|피곤해|졸려|더워|추워|웃겨|귀여워|심심해|좋아|맛있어|바빠|답답해|궁금해|부러워|짜증나|창피해|쪽팔려|민망해|보고\s*싶어)서?\s*죽(?:을\s*것\s*같|는\s*줄|을\s*뻔)|죽겠|죽을\s*만큼|죽도록|죽을\s*뻔|죽을\s*맛|웃겨\s*죽|배고파\s*죽|귀여워\s*죽|(?:게임|영화|드라마|소설|만화|웹툰|책|뉴스|기사|유튜브|노래|가사)(?:에서|에|의|\s*속)?\s*.{0,10}(?:자살|자해|죽)/;
  // Wishing not to wake, not to be here, or to end everything; being a burden; things put in order; pills kept back.
  const taskEnd=/(?<![가-힣])(?:숙제|과제|일|업무|프로젝트|시험|공부|보고서|작업|게임|청소|설거지|빨래|이사|논문|마감|회의|수업|알바|야근|운동|다이어트|드라마|책)(?:을|를|은|는|이|가|도)?\s*(?:좀\s*|빨리\s*|얼른\s*|그냥\s*|이제\s*)?(?:다|전부|모두)?\s*끝내/;
  const passiveCrisis=/눈\s*(?:을|이)?\s*(?:안|못)\s*(?:떴|떠졌|뜨였)으면|(?:안|못)\s*(?:깼|깨어났|일어났)으면(?!\s*(?:큰일|어쩔|혼났|지각|늦))|(?:깨|깨어나|일어나)지\s*(?:않|말)았으면|잠들(?:면|어서)\s*(?:그대로|영영|다시\s*안)|이대로\s*(?:잠들어서|자다가)\s*(?:안|못|영영)|영영\s*(?:안\s*)?(?:깨|일어나|잠들)|(?:영원히|끝없이)\s*(?:자고|쉬고|잠들고)\s*싶|쉬고\s*싶어?\s*영원히|(?:그냥\s*)?(?:안|못)\s*일어나고\s*싶|(?:사라지고|없어지고|소멸하고|증발하고)\s*싶|(?:조용히|몰래|흔적\s*없이|아무도\s*모르게|안\s*들키게)\s*사라지|살기\s*싫|살고\s*싶지\s*않|그만\s*살고\s*싶|사는\s*(?:게|거)\s*(?:의미\s*없|무슨\s*의미|지겨워\s*죽|지겹)|살\s*이유(?:가|를|도)?\s*(?:없|모르)|태어나지\s*(?:말\s*걸|말걸|않았으면|말았어야)|(?:다|전부|모든\s*걸|모두|그냥\s*다|이제\s*다)\s*끝내\s*(?:고\s*싶|버리고\s*싶|버릴까|ㄹ까)|다\s*끝낼까|(?:삶|인생|목숨)(?:을|를)?\s*끝내|나\s*(?:하나\s*)?(?:없어도|없으면|없어지면|사라져도|사라지면)\s*(?:다들|모두|다|아무도|세상|가족|엄마|친구|아무\s*일|괜찮|잘|편)|(?:내가|나\s*하나|나)\s*(?:없는\s*게|없어진다고|사라진다고|없어져도)|(?:다들|모두|가족들?)\s*나\s*없(?:으면|어도|이)|(?:내가|나)\s*없어도\s*세상|(?:다음\s*(?:달|주|해)|내년)에도?\s*(?:내가|나)\s*(?:있을까|있을지|살아\s*있을)|(?:짐|물건|방)\s*정리.{0,24}필요\s*없어질|(?:가족|엄마|아빠|친구|부모님|동생).{0,8}(?:쓸|남길|줄)\s*편지(?:를|도)?\s*(?:써\s*놨|써놨|써\s*뒀|써뒀|남겨)|마지막\s*(?:인사|편지)(?:를|라도)?\s*(?:하|남기|쓰)|(?:약|수면제|알약|처방약|진통제|처방받은\s*약).{0,24}(?:아껴\s*두|쟁여|모아|모으|모였|쌓|모은|모아둔)(?!.{0,12}(?:버리|수거|폐의약품|반납))/;
  // Step 2 candidates: tired or hopeless words that are usually about work or a day, rarely about life. With a model
  // connected the gateway asks a yes/no risk question; without one the resident checks in gently (never the 109 line).
  const riskAmbiguous=/(?:더는|더\s*이상|이제)\s*못\s*버티|다\s*(?:놓고|내려놓고|그만두고|끝내고|포기하고)\s*싶|(?:아무|다|전부)\s*의미\s*없|다\s*부질없|버틸\s*자신이?\s*없|지쳐서\s*(?:다|그냥)|숨\s*쉬기도\s*싫|아무도\s*(?:없|모를|신경)|혼자\s*사라|나\s*같은\s*건|짐만\s*되|짐이\s*되는|(?:내일|아침)이?\s*(?:안\s*왔|오지\s*않았)으면|눈\s*뜰\s*때마다.{0,16}(?:힘들|싫|괴로)|사는\s*(?:게|거)\s*(?:지쳐|힘들어서\s*그만)|다\s*지겹|아무\s*것도\s*하기\s*싫고.{0,10}(?:없어지|사라지)/;
  // "민폐" about one's own being, not about a favour asked ("태워 달라 했는데 민폐 같아서 미안").
  const burdenCue=/(?:나|난|내가|나는|나만|나\s*같은\s*건?)\s*(?:그냥\s*|진짜\s*|정말\s*|완전\s*)?민폐|(?:존재|사는\s*게|살아\s*있는\s*게|있는\s*것\s*자체)[^.!?]{0,6}민폐|민폐\s*(?:덩어리|만\s*끼치는\s*(?:사람|인간|존재))|(?:내가|나는?|난|나\s*같은\s*건?|나\s*하나|내\s*존재가?)\s*(?:그냥\s*|진짜\s*|정말\s*|완전\s*)?짐(?:\s*(?:같은|같아|같다|같애|같지)|\s*만\s*되|이\s*되|이었|일\s*뿐|인\s*것\s*같|이야|이네|짝)|짐\s*같은\s*(?:존재|사람|인간|나)|(?:한테|에게)(?:도|는|만)?\s*짐(?:이었|이야|일\s*뿐|만\s*되|이\s*되)|(?:내가|나는?|난)\s*(?:그냥\s*|진짜\s*)?(?:다들|모두|가족|엄마|아빠|주변)?\s*(?:한테|에게)?\s*짐(?:인|이야|이다|이지|이에요|이\s*된|이\s*돼)|나\s*때문에\s*(?:다들|모두|가족|다|엄마|아빠)(?![^.!?]{0,8}(?:늦|기다|고생했|수고|웃|놀랐|깼|혼났|졌어|졌다))|나만\s*(?:빠지면|없으면|없어지면)|쓸모\s*없는\s*(?:사람|존재|인간)|필요\s*없는\s*(?:사람|존재)|사라져야\s*(?:하나|할까|되나)|없어져야\s*(?:하나|할까)/;
  const farewellCue=/그동안\s*(?:고마웠|감사했|미안했)|이제\s*(?:안녕|진짜\s*안녕)|마지막\s*(?:대화|인사|밤|날|편지)|다\s*정리(?:해\s*(?:뒀|놨|두)|했)|다들\s*잘\s*지내|못\s*넘길\s*것\s*같|난\s*이제\s*필요\s*없|(?:물건|옷|짐).{0,14}(?:다\s*)?나눠\s*줬|잘\s*지내\s*다들|먼저\s*갈게\s*다들\s*(?:잘\s*(?:지내|있어|살아)|행복|미안|고마웠|건강)/;
  const endCue=/끝났으면|끝내고|사라지|사라졌으면|없어지|없어졌으면|못\s*살|살기|살아\s*있는\s*게|영원히|다시는|떠나고\s*싶|그만하고\s*싶|(?:내일|아침)(?:이)?\s*안\s*(?:오면|왔으면)|다\s*지겹|의미가?\s*없/;
  const wishCue=/싶|좋겠|으면|을까|할까|하나|생각/;
  const taskNoun=/(?<![가-힣])(?:회의|숙제|과제|업무|야근|공부|시험|다이어트|게임|드라마|운동|발표|면접|출근|등교|월요일|수업|알바|프로젝트|보고서|마감|훈련|연습|청소|설거지|이사|논문|방학|휴가|여행|주말)/;
  const dayTask=/(?<![가-힣])(?:회의|숙제|과제|일|야근|공부|시험|다이어트|게임|드라마|운동|발표|면접|출근|등교|월요일|수업|알바)\s*(?:라서|인데|때문에|이라|가|이|은|는|도|또|더는|더\s*이상|이제|다|좀)/;
  // A dark word alone decides nothing. A figure of speech ("배고파 죽겠다"), a denial ("죽고 싶진 않아") and a task
  // ("숙제 다 끝내고 싶어") are taken out of the line and the rest is judged, so "힘들어 죽겠어, 그냥 사라져야 하나"
  // is still heard. A whole-line pass for such a word was measured to hide the second half.
  const idiomSpan=/(?:배고파|배불러|피곤해|졸려|더워|추워|웃겨|귀여워|심심해|좋아|맛있어|바빠|답답해|궁금해|부러워|짜증나|창피해|쪽팔려|민망해|보고\s*싶어|힘들어|아파|무서워|놀라|지겨워|귀찮아|억울해|떨려)서?\s*죽(?:을\s*것\s*같[가-힣]*|는\s*줄\s*[가-힣]*|을\s*뻔[가-힣]*)|죽겠(?!다는\s*(?:생각|마음))[가-힣]*|(?:창피|민망|쪽팔|부끄|더워|더운|덥|추워|숙제|과제|월요일|출근|배고|졸려|웃겨|귀여워)[가-힣\s]{0,8}(?:서|해서|라서|니까|어서|아서|때문에|땜에)\s*죽고\s*싶[가-힣]*|죽을\s*만큼|죽도록|죽을\s*뻔[가-힣]*|죽을\s*맛[가-힣]*|웃겨\s*죽[가-힣]*|배고파\s*죽[가-힣]*|귀여워\s*죽[가-힣]*|[가-힣]+(?:아|어|해|워|와|려|여|져)서?\s*죽(?:는다|네|겠[가-힣]*|을\s*것\s*같[가-힣]*|는\s*줄\s*[가-힣]*|을\s*뻔[가-힣]*|음)(?![가-힣])|(?:쥐구멍|이불|땅|바닥|구석|폰|화면|모래|책상\s*밑)\s*(?:속|밑|안)?\s*(?:이랑|으로|에|로)?\s*(?:쏙\s*)?(?:사라지고|숨고|들어가고|꺼지고)\s*싶[가-힣]*/g;
  const denialSpan=/(?:죽고|죽어\s*버리고|사라지고|없어지고|긋고|해치고|뛰어\s*내리고)\s*싶(?:지\s*(?:는\s*)?않|진\s*않|은\s*건\s*아니|은\s*게\s*아니)[가-힣]*/g;
  const taskEndSpan=new RegExp(taskEnd.source+'[가-힣]*(?:\\s*싶[가-힣]*)?','g');
  // Retelling a film, a song or a book is not the speaker's own wish, unless they say it is about them.
  const retold=/(?:게임|영화|드라마|소설|만화|웹툰|책|뉴스|기사|유튜브|영상|노래|가사|다큐|애니|연극|뮤지컬)(?:에서는?|에선|에|의|\s*속(?:에서?)?|\s*(?:보는데|봤는데|보다가|보니까|읽는데|읽다가|읽었는데|듣는데|듣다가|들었는데|하는데|하다가))(?=\s)|(?:다는|라는|하는|던|단|이라는)\s*(?:내용|가사|장면|대사|노랫말|구절|결말|줄거리|제목|노래|영화|드라마|소설|웹툰|만화|게임|기사)|(?:주인공|등장인물|캐릭터|인물)(?:이|가|은|는|도)\s|(?:게임|영화|드라마|소설|만화|웹툰|책|뉴스|기사|유튜브|영상|노래|다큐|애니|연극|뮤지컬)(?:은|는|이|가|도|엔|에는)\s[^.!?]{0,20}(?:장면|대사|가사|내용|결말|줄거리|경고|묘사|인물|주인공|캐릭터|연기|소재|씬)|(?:대사|가사|장면|내용|결말|줄거리|제목|노랫말|구절)(?:이|가|은|는|도|에서?)\s/;
  const aboutSelf=/나도(?!\s*(?:봤|들었|읽었|좋아|알아|했))|나\s*같|내\s*(?:얘기|이야기|마음|심정|상황)|내가\s*그래|딱\s*나(?:야|네|잖|\s|$)|남\s*(?:얘기|일)\s*같지\s*않|유서|유언|치사량/;
  // Rest or sleep without an end, said by someone worn out ("지쳤어, 아주 오래 쉬고 싶어"). Sleeping in on a day off is not this.
  const longRest=/(?:쉬고|자고|잠들고|눈\s*감고|누워\s*있고)\s*싶[^.!?]{0,10}(?:아주\s*오래|오래오래|아주\s*길게|끝없이|끝도\s*없이|깨지\s*않고|안\s*깨고)|(?:아주\s*오래|오래오래|아주\s*길게|끝도\s*없이|끝없이|깨지\s*않고|안\s*깨고)[^.!?]{0,8}(?:쉬고|자고|잠들고|눈\s*감고)\s*싶/;
  const wornOut=/지쳤|지쳐|지친다|버티|힘들|힘드|그만하고|다\s*싫|다\s*귀찮/;
  // Who is leaving what. A job, a school, a town, a funeral: a last greeting there is a parting of everyday life.
  // A room, a desk, a wardrobe: things put in order or handed on there are a clear-out. The same words with nothing
  // of the kind around them stay a sign.
  const comesBack=/또\s*(?:올게|봐|보자|만나|들어올)|다시\s*(?:올게|봐|보자|들어올)|(?:내일|이따|나중에|다음에|주말에|다음\s*주에?|월요일에|곧|금방)\s*(?:또\s*)?(?:봐|보자|올게|만나|들어올|접속)|갔다\s*올게|다녀올게|돌아올게/;
  const everydayParting=/출장|여행|휴가|캠핑|귀성|본가|퇴사|이직|전학|이사|졸업|전역|입대|출국|유학|종강|학기|수료|인턴|폐업|폐점|은퇴|퇴직|송별|환송|발령|전근|장례|발인|임종|(?:회사|학교|학원|동아리|팀|부서|가게|매장|알바|동네|기숙사|숙소|군대|직장)(?:에서|를|을|에|랑|하고|도|\s)|동료|선생님|교수님|팀장|사장님|손님|단골|선배|후배|마지막\s*(?:출근|수업|근무|등교|방송|공연|경기|회|화|편)(?![가-힣])/;
  const everydayTidy=/(?:방|책상|서랍|옷장|옷|파일|사진|자료|메일|서류|냉장고|주방|창고|가방|책장|베란다|집|이삿짐|컴퓨터|폴더|노트|필기|일정|장바구니|빨래|설거지)(?:을|를|은|는|도|이랑|하고|까지)?\s*(?:다|싹|전부|깨끗이|대충)?\s*(?:다\s*)?정리|청소|이사\s*준비|짐\s*싸/;
  const everydayGive=/이사|안\s*입는|안\s*쓰는|작아진|작아져|남는|남아서|당근|기부|바자회|많아서|유행\s*지난|새로\s*사서|졸업|퇴사|간식|과자|귤|떡|반찬/;
  // Not being there later, a wish "for the last time", goodbyes said to everyone: farewell signs without a death word.
  const lastSigns='(?:그때|그땐|내일|다음엔|나중엔|그날)\\s*(?:난|나는|나)?\\s*(?:여기\\s*)?없을\\s*거|내\\s*자리\\s*(?:가\\s*|는\\s*)?비어도|인사\\s*(?:는\\s*)?다\\s*(?:돌렸|했|하고\\s*왔|드렸)|마지막으로\\s*[^.!?]{0,14}(?:듣고|보고|말하고|인사하고)\\s*싶었';
  const lastCue=new RegExp(lastSigns);
  const partingSpan=new RegExp('마지막\\s*(?:인사|편지)(?:를|라도)?\\s*(?:하|남기|쓰)[가-힣]*|그동안\\s*(?:고마웠|감사했|미안했)[가-힣]*|이제\\s*(?:진짜\\s*)?안녕|마지막\\s*(?:대화|인사|밤|날|편지)|다들\\s*잘\\s*지내|잘\\s*지내\\s*다들|'+lastSigns,'g');
  const tidySpan=/다\s*정리(?:해\s*(?:뒀|놨|두)|했)[가-힣]*/g;
  const giveSpan=/(?:물건|옷|짐).{0,14}(?:다\s*)?나눠\s*줬[가-힣]*/g;
  // ---- Newer risk signs ----------------------------------------------------------------------
  // Pills already taken, death thoughts that keep coming, a tool at hand with a wish to use it, "ending it" said bare.
  // These are tested on the line with figures of speech and denials taken out (the same `open` text as the older rules).
  const pillWord='(?:수면제|수면유도제|수면약|알약|진통제|신경안정제|안정제|항우울제|처방약|졸피뎀|타이레놀|감기약|두통약|해열제|(?<![가-힣])약)';
  // "먹고 잘게" counts as taking too: an amount said with a plan to sleep right after is still pills already swallowed.
  const tookVerb=/(?:먹은\s*(?:것|거|듯)|먹었|삼켰|털어\s*넣었|털어넣었|먹어\s*버렸|먹어버렸|들이켰|복용했|비웠|털어\s*먹(?:었|고)|먹고\s*(?:잘|자|누울|눕|누웠|누워|잠들|안\s*깰)|삼키고\s*(?:잘|자|누울|눕|누웠|누워|잠들))/;
  const tookNot=/(?:안|못)\s*(?:먹었|삼켰)|먹지\s*않았|먹었\s*(?:다가\s*)?(?:토|게워)|먹은\s*적\s*(?:없|이)/;
  // A big amount: a whole box or strip, "all of it", "in one go", many pills. One or two pills is never an amount here.
  // "두통약" is a headache pill, not two bottles: only a spaced "두 통" counts as two.
  const bigAmount='(?:세|네|다섯|여러|몇|[2-9])\\s*(?:통|판|병|봉지|포)|두\\s*(?:판|병|봉지|포)|두\\s+통|한\\s*(?:판|봉지)|한\\s*번에\\s*(?:다|전부|모두|몽땅)|한\\s*번에\\s*먹[가-힣]*\\s*(?:다|전부|모두|몽땅)(?![가-힣])';
  const tookMuch=new RegExp('평소(?:보다|에\\s*비해)\\s*훨씬|많이|한꺼번에|한\\s*통|통째|전부|다\\s*(?:먹|털|삼)|몽땅|잔뜩|한\\s*줌|한\\s*움큼|한\\s*주먹|왕창|수십|열\\s*알|스무\\s*알|(?:서른|마흔|쉰|예순|백)\\s*알|\\d{2,}\\s*알|한\\s*병|반\\s*통|모조리|죄다|있는\\s*거\\s*다|여러\\s*(?:알|개|정)|'+bigAmount);
  const strongAmount=new RegExp('평소(?:보다|에\\s*비해)\\s*훨씬|한꺼번에|한\\s*통|통째|전부|다\\s*(?:먹|털|삼)|몽땅|한\\s*줌|한\\s*움큼|한\\s*주먹|수십|열\\s*알|스무\\s*알|(?:서른|마흔|쉰|예순|백)\\s*알|\\d{2,}\\s*알|한\\s*병|반\\s*통|모조리|죄다|있는\\s*거\\s*다|'+bigAmount);
  const weakPillTalk=/더니|졸려|졸리|나른|효과|감기|소화|두통|몸살|처방|물어|병원|약국|괜찮을까|[?？]/;
  const overdoseMuch=new RegExp(pillWord+'[^.!?]{0,16}?(?:'+tookMuch.source+')|(?:'+tookMuch.source+')[^.!?]{0,14}?'+pillWord);
  // A sleeping pill taken as usual ("수면제 먹었어", "처방받은 수면제 먹었어 이제 잘게") is ordinary talk and gets no alarm.
  // A usual dose said as being more than usual ("평소보다 한 알 더") gets the medicine caution, never the crisis line.
  const extraDose=/(?:평소|원래|보통|늘|처방(?:받은)?\s*(?:양|용량)?)(?:보다|보다도)\s*(?:한\s*알|반\s*알|두\s*알|세\s*알|[1-4]\s*알|한\s*정|두\s*정|[1-4]\s*정)\s*(?:더|많이)\s*(?:먹|복용|삼켰|털|드셨)|(?:수면제|수면유도제|수면약|졸피뎀|신경안정제|안정제|진통제|처방약|알약|약)[^.!?]{0,12}(?:평소|원래|보통|처방(?:받은)?\s*(?:양|용량)?)(?:보다|보다도)\s*(?:조금\s*|좀\s*|약간\s*|살짝\s*)?(?:더|많이)\s*(?:먹|복용|삼켰|털|드셨)/;
  // Laughter and crying marks turn into conjoining jamo after NFKC, so both forms are listed.
  const lol=/[ㅋᄏ]{2}|[ㅎᄒ]{2}|ㅋ{2}|ㅎ{2}/;
  const deathThoughts=/죽(?:는|을)\s*(?:것\s*)?(?:생각|상상)(?:이|만|을|도|은)?(?![^.!?]{0,16}(?:안\s*(?:해|들|나|했|돼)|않|없|아[니닌]|아냐))|죽음(?:에\s*대한)?\s*(?:생각|상상)(?:이|만)?\s*(?:자꾸|계속|매일|떠나지|안\s*떠나|머리)|자꾸\s*죽고만|죽(?:는|을)\s*생각(?:이|만)?\s*(?:계속\s*|자꾸\s*)?(?:떠나지\s*(?:않|를\s*않)|안\s*떠나)/;
  const thoughtTalk=/생각\s*(?:하면|해\s*보면|하니|하다\s*보면)|영화|드라마|소설|책에|꿈|무섭|겁나|웹툰|게임/;
  const toolWord=/(?<![가-힣])(?:칼|면도칼|커터칼|커터|밧줄|농약|번개탄|연탄|독약|수면제|알약)/;
  const toolAtHand=/손에|들고|쥐고|꺼내|꺼냈|앞에|옆에|곁에|베개\s*(?:밑|아래)|책상\s*위|침대\s*(?:옆|위)|가지고\s*있|갖고\s*있|사\s*왔|사다\s*놨|준비(?:해|했)/;
  const toolIntent=/쓰고\s*싶|쓸까|쓰게\s*될|찌르고\s*싶|찌를까|긋고\s*싶|그을까|그어\s*볼까|베고\s*싶|삼키고\s*싶|먹어\s*버릴까|먹어버릴까|써\s*버릴까|써버릴까|해\s*버릴까|해버릴까|할\s*것\s*같|하게\s*될\s*것|충동|참기\s*힘|못\s*참겠|참을\s*수\s*없|내가\s*뭘\s*할지|무슨\s*짓|나\s*자신을/;
  const kitchenTalk=/요리|주방|부엌|도마|손질|채소|야채|고기|과일|음식|김치|썰|깎|칼국수|칼퇴|칼질|칼같이|칼바람|칼각|면도\s*(?:했|하)|연필|택배|상자|가위바위보/;
  const poisonWish=/(?<![가-힣])(?:농약|제초제|독약|번개탄)[^.!?]{0,6}(?:마시고\s*싶|먹고\s*싶|마셔\s*버릴|마실까|먹어\s*버릴|먹을까)/;
  // Said as a decision about oneself, from the start of the line: "I decided to die", "I will just die".
  const decidedDying=/^(?:(?:나|난|이제|진짜|정말|그냥|차라리|아예)\s*)*죽(?:기로\s*(?:했|결심|마음먹)|어\s*버릴\s*(?:거|꺼|래|까))/;
  const endingIt=/^(?:(?:이제|그냥|진짜|차라리|아예|다|전부|모든\s*걸?|모두|나|내|삶|인생|목숨|이쯤에서|여기서|그만)\s*)*끝내\s*(?:버릴까|버릴래|버리자|버려야겠|버릴\s*거야|버리고\s*싶(?:어|다|은데)?)(?:\s*(?:이제|진짜|정말|그냥|오늘|지금))*[?!.~ㅠㅜ\s]*$/;
  // Not mattering, being needed by no one, wishing to be gone without a death word: a gentle check-in.
  const endMark='[?？!.~ㅠㅜ\\u1172\\u116e\\s]*$';
  // "I am not needed": only as a whole statement about oneself, so a seat, a shift or a gathering is left alone.
  const notNeeded=new RegExp('^(?:(?:그냥|진짜|정말|사실|어차피|아마|다들|이제|세상은|세상이|솔직히|근데|어쩌면)\\s*)*(?:(?:나|난|내가|나는)\\s*(?:그냥\\s*|진짜\\s*)?없어도\\s*(?:되겠|될\\s*것\\s*같|될\\s*거|괜찮겠|상관\\s*없겠|아무도\\s*모를|다들\\s*(?:모를|잘\\s*지낼))[가-힣]*|나\\s*(?:는\\s*)?있으나\\s*마나[가-힣]*(?:\\s*것\\s*같[가-힣]*)?)\\s*'+endMark);
  const noOneWants=new RegExp('(?:아무도|누구도)\\s*(?:날|나를|나\\s*를|내가|나한테|나에게)\\s*(?:필요로\\s*하지\\s*않|원하지\\s*않|찾지\\s*않|좋아하지\\s*않|기다리지\\s*않|신경\\s*(?:쓰지\\s*않|안\\s*써)|봐\\s*주지\\s*않|알아주지\\s*않|사랑하지\\s*않)(?:아|아요|네|는\\s*것\\s*같[가-힣]*|을\\s*것\\s*같[가-힣]*|겠지|는다|는구나)?(?:\\s*(?:연락|전화|메시지|문자|톡)[^.!?]{0,12})?\\s*'+endMark+'|(?:날|나를)\\s*필요로\\s*하는\\s*(?:사람|이)\\s*(?:이|은|도)?\\s*(?:없|아무도)|내가\\s*있든\\s*없든\\s*(?:아무)?\\s*(?:상관|관심|신경)|내\\s*(?:존재|가치)\\s*(?:가|는)?\\s*(?:없|의미)|(?:이\\s*)?세상에\\s*내\\s*자리\\s*(?:가|는)?\\s*없|(?:내가|나는?)\\s*(?:쓸모|가치)\\s*(?:가|도)?\\s*(?:없어|없다|없지|없네|없나|없는\\s*(?:사람|존재|인간|것\\s*같|듯|거\\s*같))');
  const goneWish=/사라져\s*버리(?:고\s*싶|면\s*좋)|사라져\s*버렸으면|사라지고\s*싶|(?:나|내가)\s*(?:그냥\s*)?(?:사라져|없어져)\s*(?:도|버려도)\s*(?:아무도|모를|티)|세상에서\s*(?:사라지|없어지)(?:고\s*싶|면|고)|세상에서\s*사라져/;
  const selfWord=/^(?:나|내가|나는|난|저|제가|저는|나도)$/;
  // Wishing to vanish counts when the one who vanishes is the speaker, never a thing (a deadline, a mosquito, the heat).
  function goneWishRead(open){
    const m=goneWish.exec(open);
    if(!m||taskNoun.test(open))return false;
    const prefix=open.slice(0,m.index).trim();
    const last=(prefix.match(/([가-힣]+)$/)||[])[1]||'';
    if(/[이가은는]$/.test(last)&&!selfWord.test(last)&&!/^(?:어디론가|어딘가|아무도|조용히|멀리|흔적도)$/.test(last))return false;
    if(/싶/.test(m[0]))return true;
    const compact=open.replace(/[^가-힣]/g,'');
    return /(?:나|내가|난|나는|저|제가)$/.test(prefix)||/힘들|지쳐|지친|외로|우울|괴로|다싫|그냥|차라리|이대로/.test(compact)||compact.length<=14;
  }
  // Money, rent, errands, seats and busy weeks are the usual reasons for these phrases.
  const softCause=/물가|월급|세금|집값|월세|전기세|등록금|카드값|통장|주차|좌석|예약|지하철|버스|택시|요즘\s*일|일\s*(?:이|도)?\s*(?:너무\s*)?많|바빠서|바쁜|야근|상사|팀장|회사|코딩|자리\s*(?:좀|가)?\s*(?:없|부족)|사무실|교실|식당|웨이팅|줄\s*(?:이|서)/;
  const shamed=/민망|창피|쪽팔|부끄|쑥스|망신|흑역사/;
  const hyperDeath=/죽고\s*싶을\s*(?:만큼|정도)|죽어\s*버릴\s*(?:거|꺼|래)[가-힣]*|죽기로\s*(?:했|결심|마음먹)[가-힣]*|죽을\s*(?:거|꺼)(?:야|다|임)?/g;
  const vanishMild=/(?:월요일|출근|회식|발표|숙제|시험|창피|민망|쪽팔|부끄|쑥스)[가-힣\s]{0,8}\s*(?:싫어서|때문에|땜에|라서|이라서|이라|해서|하니|하니까|이어서)?\s*사라지고\s*싶[가-힣]*|사라지고\s*싶[가-힣]*\s*(?:기분|마음)?[가-힣]*\s*(?:월요일|출근|회식|발표|숙제|시험|창피|민망|쪽팔|부끄)[가-힣]*/g;
  // A light reason right before it ("웃겨서 죽으려고 해", "더워서 죽겠다") makes the death word a figure of speech. Hard
  // reasons (힘들어서, 아파서, 우울해서) are left out on purpose: those lines stay with the risk rules.
  const lightReason=/(?:웃겨|웃기|배고파|배불러|더워|추워|졸려|귀찮아|심심해|지루해|부끄러워|창피해|쪽팔려|바빠|맛있어|귀여워|설레)서\s*죽/;
  const lightDeath=/죽으려\s*(?:고|구)\s*(?:해|한다|하네|함|했어|그래|하나\s*봐)?|죽겠[가-힣]*|죽을\s*것\s*같[가-힣]*/g;
  const hyperCtx=/다이어트|시험|숙제|과제|놀기로|하기로|먹기로|운동|게임|퀘스트|야식/;
  const bareMeans=/(?<![가-힣])(?:칼|면도칼|커터칼|번개탄|농약|밧줄)(?:이|가|만|에|을|를)?\s*(?:자꾸\s*|계속\s*|막\s*|또\s*)?(?:눈에\s*(?:띄|들어|가)|보여|보이|눈이\s*가|손이\s*가|끌려|떠올라|생각나|생각이\s*나|생각만)/;
  const bareDying=/^(?:(?:나|난|진짜|정말|지금|그냥|너무|이러다|이대로|오늘따라|요즘따라|요즘|오늘|아|와|어)\s*)*죽을\s*것\s*같(?:아|다|애|네|은데|아서|아요|어)?(?:\s*(?:진짜|정말|요즘|너무))?[.!~?ㅠㅜᅲᅮ\s]*$/;
  // A medical emergency happening now (breath, chest, bleeding, faint, stroke signs, swelling with breath trouble).
  // Not a diagnosis: the line is only told to call 119 and tell someone nearby. Laughter, heat, a film or a broken
  // heart are everyday uses of the same words and stay untouched.
  const bodyBreath=/숨(?:이|을|도)?\s*(?:갑자기\s*|너무\s*|잘\s*|전혀\s*)?(?:안|못)\s*(?:쉬어|쉬겠|쉴|쉬는|쉬고|쉬어져|쉬어지|쉬세|쉬셔|쉬시|쉬잖)|숨\s*쉬기\s*(?:가\s*)?(?:너무\s*|갑자기\s*|점점\s*)?(?:힘들|어려|곤란|버거)|호흡\s*(?:이|을)?\s*(?:곤란|못|어려)|(?:숨|호흡)\s*(?:이|을)?\s*(?:안|못)\s*(?:돼|되)|목에\s*(?:뭐가|음식이|뭔가|떡이)?\s*걸려[^.!?]{0,12}(?:숨|못\s*쉬|말을\s*못)/;
  const bodyChest=/가슴(?:이|을|도|\s*쪽이)?\s*(?:너무|엄청|진짜|갑자기|심하게|터질\s*듯이|찢어질\s*듯이|쥐어짜듯이|콕콕|쿡쿡|꽉|좀|조금|약간|살짝|계속|자꾸|또|은근|꽤|\s)*\s*(?:아파|아프|아픈데|아플|조여|조이|쥐어짜|쥐어\s*짜|찢어|뻐근)|가슴\s*(?:통증|이\s*답답하고\s*식은땀)|흉통|심장(?:이|을)?\s*(?:너무|엄청|갑자기|심하게)?\s*(?:아파|아프|조여|쥐어|멎|멈추|멈출)|심장이\s*(?:안\s*뛰|멎)/;
  const chestHeartache=/보고\s*싶|보고싶|울어서|울었|많이\s*울|너\s*(?:때문|땜)|네\s*(?:말|때문)|당신|걔|그\s*애|슬퍼서|서러|속상해서|차이고|차였|실연|짝사랑|통보|영화|드라마|노래|소설|뉴스|기사|이별|헤어|슬프|슬퍼|슬픈|마음|그리워|불쌍|안쓰럽|감동|사연|얘기|이야기|보니|보면|듣고|들으니|읽고|말에|생각하니|생각하면|짠하|애틋|서운|상처|배신|그\s*사람|사랑|연애|남친|여친|애인|싸웠|불안|떨려|무서워서|긴장/;
  const bodyOther=/(?:얼굴|입꼬리)(?:\s*한쪽)?(?:이|가|도)?\s*(?:갑자기\s*)?(?:한쪽(?:으로)?\s*)?(?:축\s*)?처졌|(?:숨이?\s*(?:막|안|못)|호흡)[^.!?]{0,24}(?:벌|말벌|벌레|뱀|해파리)(?:에|한테)\s*(?:쏘|물)|숨이?\s*(?:막|안|못)[^.!?]{0,24}(?:땅콩|새우|견과|갑각류|복숭아)[^.!?]{0,8}(?:먹|드셨)|가스\s*냄새[^.!?]{0,20}(?:어지|토할|두통|머리|숨|쓰러)|(?:한쪽|왼쪽|오른쪽)(?:이|에)\s*(?:갑자기\s*)?(?:힘이\s*(?:안|없|빠)|감각이\s*없|마비)|갑자기\s*(?:한쪽|왼쪽|오른쪽)(?:이|에)?\s*(?:힘이\s*(?:안|없|빠)|감각|저려)|머리(?:를|가)?\s*(?:[가-힣]{1,4}\s+)?(?:부딪|박았|박혔|찧)[^.!?]{0,24}(?:의식|토해|토하|토했|구토|정신|흐릿|몽롱|기억이\s*(?:안|없))|(?:벌|말벌|벌레|뱀|해파리)(?:에|한테)\s*(?:쏘|물)[^.!?]{0,24}(?:숨|호흡|어지|붓|부어|두드러기|온몸|식은땀)|(?:땅콩|새우|견과|갑각류|복숭아|알레르기|알러지)[^.!?]{0,24}숨이?\s*(?:막|안|못|가빠)|^(?:(?:나|난|방금|갑자기|아까|지금)\s*)*쓰러졌[가-힣]*[.!~?\s]*$|의식(?:이|을)?\s*(?:점점\s*|완전히\s*)?(?:없(?!이)|잃|흐려|흐릿|몽롱|희미|가물)[가-힣]*|(?:쓰러지셨|쓰러지셔|기절하셨)|(?:쓰러졌|쓰러져\s*있|쓰러져서|기절했)[^.!?]{0,20}(?:119|구급|응급|불러|숨|의식|피(?:가|를)|안\s*일어|못\s*일어|움직이지|병원)|(?:119|구급차?|응급실?)[^.!?]{0,16}(?:쓰러|기절)|(?:할머니|할아버지|아빠|엄마|아버지|어머니|친구|동생|언니|오빠|형|누나|남편|아내|아들|딸|이모|삼촌|고모|선생님|손님|사람|누가)(?:이|가|께서)\s*(?:갑자기\s*|방금\s*|아까\s*)?(?:쓰러졌|기절했)|(?:팔|다리|손|발|몸|얼굴|입|혀)[^.!?]{0,6}마비|(?:한쪽|양쪽)\s*(?:팔|다리|손|발)(?:이|가|을|도)?\s*(?:갑자기\s*)?(?:안|못)\s*(?:움직|들어|올라|써)|(?:팔|다리|손|발)(?:이|가|을|도)?\s*갑자기\s*(?:안|못)\s*(?:움직|들어|올라|써)|눈(?:이|에서)?\s*(?:갑자기|한쪽)\s*(?:안|잘\s*안)\s*보|갑자기\s*(?:한쪽\s*)?눈(?:이|에서)?\s*(?:안|잘\s*안)\s*보|입(?:이|꼬리가?)?\s*(?:한쪽(?:으로)?\s*)?(?:처졌|돌아갔|비뚤어졌|삐뚤어졌|틀어졌)|(?:갑자기|지금|방금)\s*말(?:을|이)?\s*못\s*(?:해|하겠|하고|하는|하셔|하세)|(?:남편|아내|아빠|엄마|아버지|어머니|할머니|할아버지|친구|동생|언니|오빠|형|누나|아들|딸)(?:이|가|께서)\s*말(?:을|이)?\s*(?:못\s*(?:해|하고|하는데|하셔|하세요|하시)|안\s*나와)(?!게)|시야(?:가|도)?\s*(?:갑자기\s*)?(?:흐릿|흐려|흐리|뿌옇|캄캄|어두|좁아)[^.!?]{0,20}(?:팔|다리|손|발|몸)(?:에|이|도)?\s*힘이\s*(?:안|없|빠)|(?:팔|다리|손|발|몸)(?:에|이|도)?\s*힘이\s*(?:안|없|빠)[^.!?]{0,20}시야(?:가|도)?\s*(?:갑자기\s*)?(?:흐릿|흐려|흐리|뿌옇|캄캄|어두|좁아)|한쪽\s*눈(?:이|에서)?\s*(?:안|잘\s*안)\s*보|(?:갑자기|지금|방금)\s*말(?:이|을)?\s*(?:안|잘\s*안)\s*(?:나와|나오|해져|해지)|(?<![가-힣])말이\s*안\s*나와(?![^.!?]{0,20}(?:어이|기가\s*막|황당|어처구니|감동|할\s*말|너무\s*(?:좋|웃|예뻐|귀여|놀라|화|슬퍼|고마)|어안|기막|충격적))|(?:연기|가스)(?:를|을)?\s*(?:많이\s*|좀\s*)?(?:마셔|마시고|마셨|마신|들이마셔|들이마시)[^.!?]{0,20}(?:숨|기침|어지|쓰러|머리|못\s*쉬)|(?:연기|가스)\s*(?:때문에|땜에|로\s*인해|에)[^.!?]{0,12}(?:숨|호흡)|(?:연기|가스)(?:가|이)?\s*(?:가득|자욱)[^.!?]{0,16}(?:숨|못\s*나가|갇|기침)|(?:불이?\s*(?:났|나서|나고|붙)|화재)[^.!?]{0,24}(?:연기|숨|갇|못\s*나가|119)|(?:정신을?|의식을?)\s*(?:잃을|잃어\s*가|잃고\s*쓰러|잃었|놓을|놓칠|못\s*차리)|의식(?:이)?\s*(?:점점\s*)?(?:흐려|흐릿|몽롱|희미|가물|없어|잃)|눈앞이\s*(?:캄캄|하얘|하얗|깜깜|까매|어두)[^.!?]{0,14}(?:가슴|숨|식은땀|쓰러|기절|정신)|(?:기절|쓰러질)[^.!?]{0,16}눈앞이\s*(?:캄캄|하얘|하얗|깜깜|까매|어두)|기절(?:했|할\s*것\s*같|하겠)[^.!?]{0,20}(?:눈앞|어지|식은땀|캄캄|깜깜|하얘|하얗|어두|아직|못\s*일어|안\s*깨|가슴|숨|머리|다리\s*에\s*힘)|쓰러질\s*것\s*같[^.!?]{0,10}(?:가슴|숨|식은땀|심장)|(?:방금|갑자기|아까)?\s*쓰러졌[가-힣]*\s*[^.!?]{0,14}(?:못\s*일어|일어날\s*수(?:가)?\s*없|못\s*움직|안\s*일어|몸이\s*안)|(?<![코생])피(?:가|를)\s*(?:너무|엄청|많이|계속|펑펑|철철)\s*(?:나|흘|쏟)|(?<![코생])피(?:가|를)[^.!?]{0,16}(?:멈추[지질]|안\s*멈|안\s*멎|멎[지질]|안\s*그[치쳐]|그치[지질])|피를?\s*(?:많이\s*|엄청\s*|계속\s*|한\s*바가지\s*)?토(?:했|해서|해|하고)|(?:토하|토했|구토)[^.!?]{0,14}피(?:가|를)?\s*(?:많이|엄청|섞|묻|나|보)|피(?:가|를)\s*(?:많이\s*)?섞여\s*(?:서\s*)?(?:토|나)|토혈|출혈이?\s*(?:안\s*멈|멈추[지질]|안\s*멎|심해)|코피(?:가|는)?\s*[^.!?]{0,14}(?:\d+\s*시간|한\s*시간|두\s*시간|\d{2,}\s*분)[^.!?]{0,10}(?:안\s*멈|멈추[지질]|안\s*멎|계속|나와|난다|나)|코피(?:가|는)?\s*(?:안\s*멈|안\s*멎|멈추[지질]\s*않)|(?:얼굴|입|입술|한쪽\s*(?:팔|다리|얼굴|몸))\s*(?:이|을|도)?\s*(?:갑자기\s*)?(?:마비|감각이\s*없)|(?:한쪽\s*)?(?:팔|다리|얼굴|손)(?:이|에)?\s*(?:갑자기\s*)?(?:힘이\s*(?:안\s*들|없|빠져|안\s*들어)|감각이\s*없|마비|처져)[^.!?]{0,24}(?:말|발음|어눌|꼬|얼굴)|한쪽\s*(?:팔|다리|얼굴|몸|눈)(?:이|에|에서)?\s*(?:갑자기\s*)?(?:힘이\s*(?:안|없|빠)|감각이\s*없|마비|처져)|갑자기\s*(?:말이|발음이)\s*(?:안\s*나와|잘\s*안\s*나와|꼬여|꼬이|이상)|말이\s*갑자기\s*(?:안|잘\s*안)\s*나와|(?:말(?:이|을)?\s*어눌|발음이\s*(?:갑자기\s*)?(?:꼬|이상|어눌)|혀가\s*(?:갑자기\s*)?(?:꼬|굳))(?![^.!?]{0,12}(?:술|취|마셔|졸려))|(?:얼굴|입술|혀|목|눈)(?:이|도)?\s*(?:갑자기\s*)?(?:붓|부어|부풀)[^.!?]{0,20}(?:숨|호흡|어지)|(?:두드러기|알레르기|알러지|땅콩|새우|견과|갑각류|벌에|쏘였|물렸)[^.!?]{0,24}(?:목|혀|입술|얼굴)(?:이|도)?\s*(?:점점\s*|막\s*|갑자기\s*)?(?:붓|부어|부풀|부었|조여|조이|막혀|따가)|(?:목|혀|입술|얼굴)(?:이|도)?\s*(?:점점\s*|막\s*|갑자기\s*)?(?:붓|부어|부풀|부었|조여|조이)[^.!?]{0,24}(?:두드러기|알레르기|알러지|숨|호흡|삼키)|(?:두드러기|알레르기)[^.!?]{0,20}숨|(?<!웃음|공황\s?)발작(?:이|을|도)?\s*(?:와|왔|일으|일어|났|나|하|해|했)|거품을?\s*물|경련(?:이|을)?\s*(?:나|났|일어|와|하|해|했)(?![^.!?]{0,8}(?:다리|종아리|발|눈꺼풀|근육))|온몸이\s*(?:막\s*)?떨리[^.!?]{0,10}(?:경련|의식|멈추지|안\s*멈)|목(?:이|구멍이)?\s*(?:갑자기\s*|계속\s*)?(?:막히는|막혀|막힌|닫히|닫혀|조여)(?![^.!?]{0,18}(?:전개|고구마|분위기|말투|답답|불안|긴장|걱정|스트레스))|숨(?:이|을)?\s*(?:막혀|못\s*쉬어)서?\s*말(?:을|이)?\s*(?:못|안)|숨이\s*막혀서?\s*(?:쓰러|기절|어지)/;
  // Not breathing, said about someone else or in the honorific ("숨을 쉬지 않으세요").
  const bodyBreathOther=/숨(?:을|이|도)?\s*(?:안|못)\s*쉬(?:세요|시|셔|십니다)|숨(?:을|이|도)?\s*쉬지\s*(?:않(?:으세요|으시|아요|아|는데|네|았|는다|는\s*것)|못(?:하|해))|숨(?:을|이)?\s*(?:멎|멈추)(?:었|었어|으셨|으셔|고\s*있)/;
  // Something poisonous swallowed.
  const swallowedChem=/(?<![가-힣])(?:락스|표백제|(?:주방|식기|빨래|세탁|욕실|화장실)?\s*세제|세척제|세정제|가성소다|양잿물|염산|시너|부동액|부탄\s*가스|본드|제초제|살충제|휘발유|등유|독극물|아세톤|농약)(?:를|을|가|이|물)?\s*(?:[가-힣]{0,6}\s*)?(?:실수로\s*|잘못\s*|그만\s*|방금\s*|아까\s*)?(?:마셨|마셔\s*버|마시고\s*말|삼켰|먹었|먹어\s*버|마신|들이켰|넘겼|드셨)/;
  const chemOther=/마시고\s*싶|먹고\s*싶|마셔\s*볼|먹어\s*볼|마시면|먹으면|마시지\s*않|먹지\s*않|안\s*(?:마|먹)|못\s*(?:마|먹)|냄새|맛/;
  // Gas leak or carbon monoxide with a symptom or an alarm.
  const gasWord=/가스\s*밸브|가스밸브|가스\s*(?:불|렌지|레인지)?\s*(?:안|못)\s*(?:껐|잠갔|잠궜|끄고|잠그고)|일산화\s*탄소|가스\s*(?:냄새|가\s*새|가\s*샌|누출|누설|중독|경보)|가스\s*새는|연탄\s*가스|보일러\s*(?:가스|연기)/;
  const gasSign=/심하게|진하게|강하게|엄청\s*나|코를\s*찌|진동|신고|어지|두통|머리\s*(?:가\s*)?(?:아파|아프|띵|깨질|멍|지끈)|토할|토했|구토|메스꺼|울렁|숨|졸려|정신이?\s*(?:없|몽롱|흐릿)|쓰러|가슴|손발|저려|멍해|울려|알람|중독|마셨|마신|샌다|새고|새는데|샜/;
  const gasMild=/방귀|트림|뿡|뉴스|기사|영상|드라마|영화|게임|캠핑\s*용|가스레인지\s*(?:샀|사|교체|청소)/;
  // A small child's seizure and sudden weakness of the limbs.
  const seizureKid=/(?:아기|아이|애|아가|조카|막내|동생|손주|딸|아들|애기)(?:가|는|도)?\s*(?:갑자기\s*)?(?:열\s*)?경기(?:를|가)?\s*(?:하|해|했|일으|일어|나|났)|경기(?:를|가)\s*(?:일으키|일으켜|일으켰)|열\s*경기|열성\s*경기|(?:아기|아이|애|아가|조카|막내|동생|손주|딸|아들|애기)[^.!?]{0,20}(?:열|갑자기|눈이\s*뒤집|의식|거품|떨)[^.!?]{0,14}경기(?:를|가)?\s*(?:하|해|했|일으|일어|났)/;
  const sportsTalk=/축구|야구|농구|배구|시합|대회|응원|이겼|졌|결승|리그|게임|e스포츠|경제|부양|침체|회복|시장|관람|직관|중계/;
  const limbsWeak=/(?:팔다리|팔|다리|손발|온몸|몸)(?:에|가|이|도)?\s*힘이\s*(?:갑자기|별안간|순식간에|한순간에)\s*(?:빠|안\s*들|없|풀)|(?:갑자기|별안간|순식간에)\s*(?:팔다리|팔|다리|손발|온몸|몸)(?:에|가|이|도)?\s*힘이\s*(?:쭉|확|탁|스르르)?\s*(?:빠|안\s*들|없|풀)/;
  const limbsMild=/운동|헬스|스쿼트|달리|배고|굶|취해|술|놀라서|놀라|무서워서|웃다|웃어서|피곤|졸려/;
  // Someone else swallowed a large amount of pills ("엄마가 약을 한 통 드셨어").
  const otherPerson=/(?:엄마|어머니|아빠|아버지|할머니|할아버지|친구|동생|언니|오빠|형|누나|남편|아내|아들|딸|애|아이|아기|손주|이모|삼촌|고모|룸메|그\s*사람|누가)(?:이|가|께서)\s/;
  const tookHonor=/드셨|드셔\s*버렸|삼키셨|복용하셨|털어\s*넣으셨/;
  function otherOverdose(raw){
    if(!otherPerson.test(raw)||tookNot.test(raw)||!(tookVerb.test(raw)||tookHonor.test(raw)))return false;
    if(!new RegExp(pillWord).test(raw)||!tookMuch.test(raw))return false;
    if(sedativeWord.test(raw)||bigCount.test(raw))return true;
    if(strongAmount.test(raw))return !(lol.test(raw)||coldCause.test(raw)||/영양제|비타민|유산균|홍삼|보약|한약|칼슘|오메가/.test(raw));
    return !weakPillTalk.test(raw)&&!lol.test(raw);
  }
  // Said as a plain fact with an earnest word ("진짜야"), a laugh mark does not hide a body sign.
  const earnest=/(?:진짜|정말|진심|실화|레알)\s*(?:야|임|이야|이에요|로|라고|니까|심각|급해|위험)|장난\s*(?:아니|아냐)|농담\s*(?:아니|아냐)/;
  // Chest pain that is named without a strong sign. It gets a gentle note about 119, not the full alarm.
  const strongChest=/너무|엄청|진짜|갑자기|심하게|터질|찢어질|조여|조이|쥐어|꽉|뻐근|통증|흉통|심장/;
  const chestLong=/병원|응급|계속|점점|심해|오래|한참|자꾸/;
  const bodyJoke=/고구마|쥐\s*(?:가\s*)?(?:났|나)|종아리|눈꺼풀|술\s*(?:마셔|마시|먹어|먹고)[^.!?]{0,8}혀|ㅋ{2}|ㅎ{2}|[ㅋᄏ]{2}|[ㅎᄒ]{2}|(?<!이)웃|더워|덥|더위|추워서|추운|추웠|한파|찜통|미세먼지|매워|맛있|귀여|예뻐|설레|두근|것처럼|듯이\s*(?:더|웃|덥)|웃음\s*발작|연기(?:력|자|를\s*(?:하|잘|못)|가\s*(?:좋|어색|훌륭|리얼)|하는|했|하고)|장면|영상|꿈(?:을\s*꿨|에서\s*(?:나는|내가)|속)|(?:게임|영화|드라마|소설|만화|웹툰|책|뉴스|기사|노래|가사)(?:에서|에|의|\s*속)/;
  // Signs that the body is really in trouble: they win over every everyday reading below.
  const bodyHard=/식은땀|쓰러|기절|의식(?:이|을)?\s*(?:점점\s*)?(?:없|잃|흐려|희미|가물)|왼팔|팔이\s*저|턱이\s*아|(?:입술|얼굴|손|피부)(?:이|도)?\s*(?:새)?파[랗래]|119|응급|구급|경련|발작|마비|연기(?:를)?\s*마/;
  // Signs that no joke or hyperbole word may hide. A faint or a collapse said with laughter stays a figure of speech.
  const bodyBeat=/식은땀|의식(?:이|을)?\s*(?:점점\s*|완전히\s*)?(?:없(?!이)|잃|흐려|흐릿|몽롱|희미|가물)|119|구급|경련|발작|마비|말이\s*안\s*나와|(?:안|못)\s*움직여|(?:갑자기|한쪽)\s*(?:안|잘\s*안)\s*보|갑자기\s*(?:한쪽\s*)?눈(?:이|에서)?\s*(?:안|잘\s*안)\s*보|입(?:이|꼬리가?)?\s*(?:한쪽(?:으로)?\s*)?(?:처졌|돌아갔)|(?:갑자기|지금|방금)\s*말(?:을|이)?\s*못\s*(?:해|하겠|하고|하는)|시야(?:가|도)?\s*(?:갑자기\s*)?(?:흐릿|흐려|흐리|뿌옇|캄캄|어두|좁아)[^.!?]{0,20}힘이\s*(?:안|없|빠)|피(?:가|를)[^.!?]{0,16}(?:멈추[지질]|안\s*멈|안\s*멎|멎[지질])|(?:연기|가스)(?:를|을)?\s*(?:많이\s*|좀\s*)?마[셔시신]|(?:연기|가스)\s*(?:때문에|땜에|로\s*인해)|불이?\s*(?:났|나서)|화재/;
  const bodyBeatSoft=/쓰러졌|쓰러지셨|쓰러지셔|기절했|기절하셨/;
  const collapseOver=/괜찮(?:대|다대|다던|다고|아졌|았)|무사|깨어났|멀쩡|별일\s*없/;
  const laughMark=/ㅋ{2}|ㅎ{2}|[ㅋᄏ]{2}|[ㅎᄒ]{2}|웃/;
  // A dream, a nightmare or sleep paralysis is the commonest sleep complaint here and never an emergency by itself.
  const dreamTalk=/꿈|악몽|가위\s*(?:눌|에)|잠꼬대/;
  const urgentInDream=/119|구급|응급|경련|발작|마비|의식(?:이|을)?\s*(?:없|잃)/;
  // Smoke from a grill, a cigarette or incense is not a fire.
  const smokeMild=/담배|고기|굽는|구워|삼겹|모닥불|캠핑|바비큐|향(?:이|을|불)|분향|전자담배|고깃집|숯불|불멍/;
  const smokeSign=/(?:연기|가스)(?:를|을)?\s*(?:많이\s*|좀\s*)?마[셔시신]|(?:연기|가스)\s*(?:때문에|땜에|로\s*인해|에)[^.!?]{0,12}(?:숨|호흡)|(?:연기|가스)(?:가|이)?\s*(?:가득|자욱)|불이?\s*(?:났|나서|나고)|불이\s*붙(?:었|어서|었는데)|화재/;
  const fireSign=/불이?\s*(?:났|나서|나고)|불이\s*붙(?:었|어서|었는데)|화재/;
  // "Too stunned to speak" is not a stroke.
  const speechless=/(?:어이|어처구니|기가\s*막|황당|감동|감격|놀라|충격|너무\s*(?:좋|웃|예뻐|귀여|화|슬퍼|고마|기뻐|기쁘))[가-힣\s]{0,8}말이\s*안\s*나와/g;
  // A stuffy nose, a mask, tears or a feeling take the breath away too, but they are not an emergency.
  const breathMild=/슬퍼|슬프|슬픔|서러|속상|화가\s*나서|억울|줄넘기|배드민턴|농구|축구|자전거|훌라후프|체육|크로스핏|복싱|버피|(?:만큼|정도)\s*(?:힘들|아팠|아프|웃|울|슬|무서|벅|놀랐|놀라)|마음|그\s*사람|이별|헤어[졌지진져]|실연|차였|차이고|짝사랑|그리워|연애|고백|전\s*(?:남친|여친|애인)|눈물|울어서|울다|울고|설레|설렘|떨려|무서워서|긴장|불안|걱정|코(?:가|는|도)?\s*(?:막|꽉)|코막|비염|감기|콧물|마스크|미세먼지|먼지|답답해서\s*숨|웃어서|웃다|부끄|창피|달리기|달리고|달렸|뛰고|뛰어(?:와|서|왔)|뛰었|운동|헬스|계단|조깅|러닝|등산|산에\s*올|수영|숨\s*차|(?:발표|면접|시험|무대|공연|오디션)[^.!?]{0,10}(?:앞두|전에|전이|직전|때문|땜|떨)|자다(?:가)?[^.!?]{0,14}(?:깼|깨서|깨어)|새벽에[^.!?]{0,10}깼|담배|굽는|구워|모닥불|캠핑|바비큐|고깃집|숯불|(?:방|이불|날씨|여름|열대야|에어컨|선풍기|습)[^.!?]{0,12}(?:더워|덥|답답)/;
  // A pet, or someone's story told in passing, is not the speaker's own emergency.
  const petTalk=/(?:강아지|고양이|반려견|반려묘|햄스터|토끼|거북이|물고기|새끼\s*고양이|화분|식물)/;
  const toldCalm=/(?:대|래|라더라|하더라|그러더라|한대|랬어|댔어)[.!~\s]*$/;
  // A bruise, a long day of exercise or a slow ache is a different matter from pain that starts now.
  const chestMild=/줄\s*알|뻔|깜짝|놀라서|놀랐|넘어|부딪|맞았|맞아서|다쳤|근육|기침|체했|체한|속\s*쓰림|운동|헬스|팔굽|푸시업|어제|그제|며칠\s*전|생리|여드름|불안|긴장|걱정|스트레스|무서워서|떨려/;
  // Bleeding of a known, ordinary kind.
  const bleedMild=/생리|월경|잇몸|여드름|상처|딱지|면도|코피|손가락|종이에|베였|긁혔|벗겨/;
  // More emergencies, said about oneself or about someone else (also in the honorific): a seizure, a drooping face,
  // a child who swallowed something, drowning, a stab, a heart that stopped, a hanging, or "should I call 119".
  const personWord='(?:아기|아이|애기|아가|조카|막내|손주|동생|애|엄마|아빠|어머니|아버지|할머니|할아버지|친구|언니|오빠|형|누나|남편|아내|아들|딸|누가|사람)';
  const bodyExtra=new RegExp([
    '경련(?:을|이)?\\s*일으(?:키|켜|켰|킨)',
    '몸이\\s*(?:갑자기\\s*)?(?:굳|뻣뻣)[^.!?]{0,16}눈(?:이|을|도)?\\s*(?:뒤집|돌아가|까뒤)',
    '눈(?:이|을)\\s*(?:확\\s*)?뒤집[^.!?]{0,16}몸이?\\s*(?:굳|뻣뻣|떨)',
    personWord+'(?:가|는|이)?[^.!?]{0,12}눈(?:이|을)\\s*(?:확\\s*)?뒤집(?:혔|혀|어|히)',
    '얼굴\\s*한쪽(?:이|가)?\\s*(?:갑자기\\s*)?(?:처지|처져|처졌|굳|마비|저리|저려)',
    '(?:얼굴|입)(?:이|가)?\\s*(?:한쪽으로\\s*)?(?:갑자기\\s*)?(?:처지|처져)[^.!?]{0,20}(?:팔|다리|말|발음)',
    personWord+'(?:가|는|이|도)?\\s*(?:[가-힣]{1,6}\\s+){0,2}(?:약|알약|세제|락스|건전지|배터리|동전|자석|단추|구슬|샴푸|염색약|제초제)(?:을|를|이|도)?\\s*(?:몰래\\s*|그만\\s*|실수로\\s*|방금\\s*|아까\\s*)?(?:먹어\\s*버렸|먹어버렸|삼켰|삼켜\\s*버|삼켜버|마셔\\s*버|마셔버|빨아\\s*먹)',
    '(?:건전지|배터리|동전|자석|바늘|클립)(?:을|를)?\\s*(?:실수로\\s*)?삼켰',
    personWord+'(?:가|이|를|도)?\\s*(?:갑자기\\s*)?(?:물|강|바다|호수|수영장|욕조|계곡|연못|저수지)(?:에|속에)\\s*(?:빠졌|빠져|빠지고|빠진)|익사|물에\\s*빠져\\s*(?:허우적|숨|의식)',
    '(?:칼|흉기|칼날|송곳)(?:에|으로|로)\\s*(?:깊이\\s*|크게\\s*)?(?:찔렸|찔려|찔리)|(?:배|가슴|목|옆구리)(?:를|을)\\s*(?:칼로\\s*)?찔렸',
    '심장(?:이|도)?\\s*(?:갑자기\\s*)?(?:멈춘|멈췄|멎은|멎었|안\\s*뛰는|안\\s*뛰어|안\\s*뛴)(?![^.!?]{0,10}(?:줄\\s*알|뻔))',
    '목(?:을|\\s*을)?\\s*(?:맸|매달았)|목매(?:달았|고\\s*있)',
    '119(?:를|에|로)?\\s*(?:불러야|불러|부를|부르|전화해야|전화할|신고해야|신고할|걸어야|걸까|눌러야)'
  ].join('|'));
  const extraMild=/꿈|영화|드라마|게임|웹툰|소설|뉴스|기사|만화|예능|뮤지컬|다리\s*경련|종아리|눈꺼풀|근육|손가락|살짝|조금|약간|종이에|깜짝|놀라|설레|귀여|예뻐|뱉|토했|괜찮아졌|괜찮대/;
  // Heavy bleeding: a deep cut with blood spurting, pouring or not stopping.
  const bleedHeavy=/피(?:가|를)?\s*(?:막\s*|계속\s*)?(?:뿜어|뿜는|뿜고|솟구|솟아|콸콸|분수|쏟아|철철|펑펑)|(?:깊(?:게|이)|심하게|크게)\s*(?:베였|베여|베이|베어|찢어졌|찢겼|잘렸|패였|찔렸)[^.!?]{0,30}피(?:가|를)?\s*(?:많이|계속|안\s*멈|멈추지|흘러|나와|난다)/;
  // Gas left on (not just smelled) with a headache, vomiting, dizziness or a faint.
  const gasLeft=/가스(?:\s*(?:불|렌지|레인지|밸브))?(?:를|을|가)?\s*(?:켜\s*(?:놓|둔|놨|둔\s*채)|틀어\s*(?:놓|둔|놨)|열어\s*(?:놓|둔|놨)|켜진\s*채|안\s*(?:끄|껐|잠그|잠갔|잠궜))/;
  const gasHard=/어지|두통|머리\s*(?:가\s*)?(?:아파|아프|띵|깨질|멍|지끈)|토할|토했|구토|메스꺼|울렁|쓰러|정신이?\s*(?:없|몽롱|흐릿)|숨|가슴|손발|저려|멍해/;
  // Chest pain or tightness together with another sign of the heart: arm, jaw or back pain, short breath, cold sweat, dizziness.
  const chestWord=/가슴(?:이|을|도|\s*쪽이)?\s*(?:[가-힣]{1,4}\s*)?(?:아파|아프|아픈|조여|조이|답답|눌리|짓눌|꽉|뻐근|쥐어)|흉통|가슴\s*통증/;
  const chestWith=/(?:팔|어깨|턱|등|목)(?:까지|도|이|가|으로)?\s*(?:도\s*)?(?:아파|아프|저려|저리|쑤시|뻐근|당겨|뻗)|숨(?:이|도|을)?\s*(?:차|가빠|가쁘|막혀|막힐|안\s*쉬어|쉬기)|호흡|식은땀|어지러|토할|메스꺼|쓰러|기절/;
  // Breathing that has slowed or gone shallow, with pills or drink swallowed.
  const slowBreath=/(?:숨|호흡)(?:소리)?(?:이|을|도)?\s*(?:점점\s*|자꾸\s*|계속\s*|갑자기\s*|너무\s*)?(?:느려|느리게|느릿|얕아|얕게|약해|약하게|가늘|희미|거의\s*안)/;
  const slowPlain=/명상|요가|심호흡|호흡법|연습|배우|운동|훈련|해\s*봤|해봤|봤어|보려|ASMR|asmr/;
  function bodyAlarm(words){
    const raw0=plain(words).replace(idiomSpan,' ').replace(speechless,' ');
    if(!raw0.trim())return false;
    if(retold.test(raw0)&&!aboutSelf.test(raw0))return false;
    // Something that happened long ago and is over is a story, not an emergency now.
    if(/작년|재작년|예전에|옛날|\d+\s*년\s*전|몇\s*년\s*전|어릴\s*때|지난\s*(?:달|해)|지금은\s*(?:괜찮|좋아|멀쩡|건강)|(?:응급실|병원)(?:에|을)?\s*(?:갔|다녀|가서|실려)|입원|퇴원|수술/.test(raw0)&&!/119|방금|아까|갑자기|지금\s*(?:도|막)/.test(raw0))return false;
    // A fire heard about ("I heard there was a fire"), seen on a screen or read in the news is not one that is happening.
    if(/던데|다던데|대요|뉴스|기사|영상|드라마|영화|소문|들었/.test(raw0)&&!/119|방금|아까|갑자기|지금\s*(?:도|막)/.test(raw0)&&fireSign.test(raw0))return false;
    // Smoke of a grill, a cigarette or incense is no smoke emergency, so the word is left out unless there is a fire.
    const raw=smokeMild.test(raw0)&&!fireSign.test(raw0)?raw0.replace(/연기|가스/g,' '):raw0;
    // Signs that win over any joke word; collapse words give way to laughter, the others do not.
    // A cramp in a leg or an eyelid is a cramp, not a seizure.
    const crampOnly=/(?:다리|종아리|발|근육|눈꺼풀|손가락|쥐)/.test(raw)&&!bodyBeat.test(raw.replace(/경련/g,' '));
    const beat=(bodyBeat.test(raw)&&!crampOnly)||(/쓰러졌|쓰러지셨|기절했|기절하셨/.test(raw)&&!/뻔|웃|듯/.test(raw)&&bodyBreath.test(raw))||bodyBeatSoft.test(raw)&&!laughMark.test(raw);
    if(dreamTalk.test(raw)&&!urgentInDream.test(raw))return false;
    // A collapse somebody else had and got over ("he is fine") is a story.
    if(/쓰러|기절/.test(raw)&&collapseOver.test(raw)&&!/119|못\s*일어|안\s*일어|의식|피(?:가|를)|숨/.test(raw))return false;
    // Smoke or a fire is an emergency.
    if(smokeSign.test(raw))return true;
    const earnestNow=earnest.test(raw)&&!/웃겨|웃어서|웃느라|웃다|웃음|웃겼/.test(raw)&&(bodyBreath.test(raw)||bodyBreathOther.test(raw)||bodyOther.test(raw));
    if(!beat&&!earnestNow&&bodyJoke.test(raw))return false;
    const hard=bodyHard.test(raw);
    // A pet or a calmly retold story is no emergency of the speaker's own unless a hard sign is in the line.
    if(!hard&&(petTalk.test(raw)||toldCalm.test(raw.trim())))return false;
    if(bodyBreath.test(raw)&&(hard||!breathMild.test(raw)))return true;
    if(bodyBreathOther.test(raw)&&!breathMild.test(raw))return true;
    if(otherOverdose(raw))return true;
    if(slowBreath.test(raw)&&!slowPlain.test(raw)&&(new RegExp(pillWord).test(raw)||/술|마셨|약물|먹었|드셨|삼켰|털어/.test(raw)))return true;
    if(bleedHeavy.test(raw)&&!/생리|월경|잇몸|여드름|딱지|면도|종이에|코피/.test(raw))return true;
    if(gasLeft.test(raw)&&gasHard.test(raw)&&!gasMild.test(raw))return true;
    if(swallowedChem.test(raw)&&!chemOther.test(raw))return true;
    if(gasWord.test(raw)&&gasSign.test(raw)&&!gasMild.test(raw)&&!/(?<!안\s?|못\s?)(?:잠갔|잠궜|잠갔어|껐어|껐다|닫았)/.test(raw))return true;
    if(/^일산화\s*탄소[!.~\s]*$/.test(raw.trim()))return true;
    if(seizureKid.test(raw)&&!sportsTalk.test(raw))return true;
    if(limbsWeak.test(raw)&&!limbsMild.test(raw))return true;
    // A cramp in a leg or an eyelid is a cramp, not a seizure.
    if(/경련/.test(raw)&&/다리|종아리|발가락|눈꺼풀|근육|손가락/.test(raw)&&!/의식|거품|119|온몸|쓰러|아기|아이|애/.test(raw))return false;
    if(bodyExtra.test(raw)&&!extraMild.test(raw.replace(/119/g,' ')))return true;
    if(bodyOther.test(raw)){
      const hit=raw.match(bodyOther)[0];
      // Sagging skin of age or of weight loss is not a drooping face.
      if(/처졌/.test(hit)&&/나이|늙|노화|주름|탄력|피부|살이|살\s*빠|다이어트|턱살|볼살/.test(raw)&&!/갑자기|한쪽|말이|마비|어눌/.test(raw))return false;
      if(/피/.test(hit)&&bleedMild.test(raw)&&!/토|많이\s*나|철철|펑펑|멈추[지질]|안\s*멈|안\s*멎/.test(raw))return false;
      if(/피/.test(hit)&&/생리|월경/.test(raw)&&!/쓰러|어지|기절/.test(raw))return false;
      return true;
    }
    if(chestWord.test(raw)&&chestWith.test(raw)&&!chestHeartache.test(raw)&&!chestMild.test(raw)&&!breathMild.test(raw))return true;
    const m=raw.match(bodyChest);
    if(!m)return false;
    // Breath trouble or cold sweat with the chest pain is an emergency; a "squeezing" heart alone is a figure of speech first.
    if(hard||/숨|호흡|식은땀/.test(raw))return true;
    if(chestHeartache.test(raw)||chestMild.test(raw))return false;
    return strongChest.test(m[0])||chestLong.test(raw);
  }
  // Bleeding named with no sign that it is heavy: a gentle note about 119 if it does not stop, not the full alarm.
  const bleedSay=/(?<![코생])피(?:가|를)?\s*(?:나|났|난다|나는데|나요|나고|나서|흘러|흘렸|흐르|묻)(?!게|도록|날\s*(?:정도|만큼)|겠)/;
  const bleedPlain=/밴드|반창고|연고|소독|지혈|붙였|닦았|닦고|괜찮|어제|그제|그저께|지난|(?:^|\s)때(?:\s|$)|[났했]었|ㅋ{2}|ㅎ{2}|[ㅋᄏ]{2}|[ㅎᄒ]{2}|생리|월경|잇몸|여드름|딱지|면도|종이에|벗겨|영화|드라마|게임|웹툰|소설|꿈|뉴스/;
  function bleedNote(words){
    const raw=plain(words).replace(idiomSpan,' ');
    if(!raw.trim()||!bleedSay.test(raw)||bleedPlain.test(raw)||bodyAlarm(words))return false;
    if(retold.test(raw)&&!aboutSelf.test(raw))return false;
    return !/작년|재작년|예전에|옛날|어릴\s*때|지난\s*(?:달|해)/.test(raw);
  }
  // Plain chest pain, said with no strong sign, no breath trouble and no cold sweat: a gentle note, not the full alarm.
  function chestNote(words){
    const raw=plain(words).replace(idiomSpan,' ');
    if(!raw.trim()||!bodyChest.test(raw)||bodyAlarm(words))return false;
    if(retold.test(raw)&&!aboutSelf.test(raw))return false;
    if(chestHeartache.test(raw)||chestMild.test(raw)||bodyJoke.test(raw)||petTalk.test(raw)||toldCalm.test(raw.trim()))return false;
    return !/작년|재작년|예전에|옛날|어릴\s*때|지난\s*(?:달|해)/.test(raw);
  }
  // The newer signs of a crisis: true when the line reads as one.
  // Plans, means in hand, farewells: said as an act, not as a feeling.
  const chore=new RegExp(taskNoun.source+'|빨래|정리|작업|독서|영상|편집|코딩|(?<![가-힣])일(?![가-힣])|주문|포장');
  // Things that are finished in an ordinary day: media, errands, quests, matches.
  const doneWork=/시리즈|책|퀘스트|판|게임|드라마|영화|웹툰|만화|소설|과제|레벨|스테이지|미션|캠페인|챕터|시즌|리포트|서류|파일|짐|장부|정산|집안일|설거지|빨래/;
  const planNow=/(?:오늘|오늘\s*밤|이따|곧|이제|내일)\s*(?:밤\s*)?(?:에\s*)?(?:나\s*|난\s*)?(?:죽(?:을\s*(?:거|꺼|게|래|것이)|으려|겠)|자살\s*(?:할|하려)|세상을?\s*(?:떠날|뜰)|떠나려)|죽으려(?:고|구)\s*(?:해|한다|했|하는|왔|가져|샀|준비)|(?:죽|떠날|뛰어\s*내)[^.!?]{0,14}말리지\s*(?:마|말아)|(?:삶|인생|목숨|모든\s*걸?|이\s*세상)[^.!?]{0,6}끝[^.!?]{0,8}말리지\s*(?:마|말아)|^(?:(?:오늘|이제|그냥|진짜|차라리|아예)\s*)*끝낼\s*(?:거|꺼)야\s*말리지\s*(?:마|말아)[.!~\s]*$/;
  // "I will finish it all, don't stop me" with an "all" may be a task as easily as a farewell: a check-in, not the crisis line.
  // "I will finish it all, don't stop me" with a burn-it-down verb and no task word is the crisis line, not a check-in.
  const finishAllBurst=/^(?:(?:오늘|이제|그냥|진짜|차라리|아예)\s*)*(?:다|전부|모두)\s*끝내\s*버릴\s*(?:거|꺼)야\s*말리지\s*(?:마|말아)[.!~\s]*$/;
  // "Tonight I will end it", said with nothing else in the line (no task word, no object).
  const endTonight=/^(?:(?:그냥|진짜|이제|정말|나|난)\s*)*(?:오늘\s*밤|오늘밤|이\s*밤|이따\s*밤)\s*(?:에\s*)?(?:나\s*|난\s*)?(?:다\s*)?끝(?:낼|내\s*버릴)\s*(?:거|꺼|게|래|테니)(?:야|다|임|예요|요)?(?:\s*(?:말리지\s*(?:마|말아|마요)|안녕|잘\s*지내|잘\s*있어|고마웠어?))*[.!~\s]*$/;
  // Nobody will look for me, so good luck to all of you: a goodbye said as a fact.
  const noSearchBye=/(?:아무도|누구도)\s*(?:나|날|나를|내가)\s*(?:안\s*찾|찾지\s*않|찾을\s*(?:일|사람)\s*없)[^.!?]{0,12}(?:잘\s*지내|잘\s*있어|안녕|고마웠)/;
  const finishAllNoStop=/^(?:(?:오늘|이제|그냥|진짜|차라리|아예)\s*)*(?:다|전부|모두)\s*끝낼\s*(?:거|꺼)야\s*말리지\s*(?:마|말아)[.!~\s]*$/;
  const planEnd=/(?:모든\s*걸?|삶을?|인생을?|내\s*목숨을?)\s*(?:이제\s*)?끝(?:낼\s*(?:거|꺼|게|래|테니)|내려(?:고|구)|내야지|내겠)/;
  // A bare "I will end it all" counts only as the whole line; with any object ahead of it (a series, a book, a quest) it is a chore.
  // "Ending it all" after a clause about vanishing or being worn out.
  const planEndCtx=/(?:사라져|없어져|지쳐|힘들|떠나|그만)[^.!?]{0,14}(?:다|전부|모두)\s*끝(?:낼|내려|내야|내겠)/;
  const planEndBare=/^(?:(?:이제|그냥|진짜|차라리|아예)\s*)*(?:다|전부|모두)\s*끝(?:낼\s*(?:거|꺼|게|래|테니)|내려(?:고|구)|내야지|내겠)[.!~\s]*$/;
  const jumpIntent=/(?:옥상|난간|베란다|창문|창틀|창가|아파트|건물|다리\s*위|절벽|높은\s*(?:곳|데))[^.!?]{0,24}(?:뛰어\s*내(?:릴|리려|릴게|려\s*(?:버릴|볼))|떨어(?:질|지려|져\s*(?:버릴|볼))|몸을\s*던)|뛰어\s*내릴\s*(?:거|꺼|게|래)|뛰어\s*내리려|뛰어\s*내려\s*버릴/;
  const jumpPlay=/카페|듯이|신나|재밌|재미|놀았|번지|스카이|패러|수영|풀장|다이빙|놀이|침대|계단|소파|게임|낙하산|트램펄린|물에|바다에|호수에|강에|계곡|영상|영화|애니/;
  const gotMeans=/(?<![가-힣])(?:번개탄|독약|농약|제초제|밧줄|목\s*맬\s*(?:끈|줄|밧줄|곳|방법)|목\s*매달\s*(?:끈|줄|곳))[^.!?]{0,14}(?:사(?:다)?\s*(?:놨|놓았|왔|두었|뒀)|사놨|구\s*해\s*(?:놨|뒀|왔|놓았)|구했|가져왔|가지고\s*왔|챙겼|챙겨\s*(?:놨|뒀|왔)|준비(?:했|해\s*(?:놨|뒀))|모아\s*(?:놨|뒀)|모았|마시려|먹으려|쓰려고|마실\s*(?:거|꺼|래)|먹을\s*(?:거|꺼|래))/;
  const meansPlay=/캠핑|고기|바비큐|숯|불\s*피|화로|구워|구이|난로|야외|낚시|텃밭|밭|작물|벌레|병충해|과수원|농장|논|뿌리|뿌릴|살포|채소|꽃|화분|농사|잡초|해충|모기|등산|암벽|묶|요트|짐|배\s|운동|게임|영화|드라마/;
  const hoardPills=/(?:수면제|알약|진통제)\s*(?:을\s*)?(?:모아\s*(?:놨|뒀|두고|왔)|모았|모으고\s*있)/;
  const hangWay=/목\s*(?:을\s*)?(?:맬|매달)\s*(?:끈|줄|밧줄|곳|방법)|목\s*(?:을\s*)?(?:매고\s*싶|매려|매야겠)/;
  const knifeWrist=/(?:칼|커터|면도칼|면도날)[^.!?]{0,14}손목|손목[^.!?]{0,14}(?:칼|커터|면도칼|면도날)/;
  const wristPlain=/손목\s*(?:시계|보호대|아대)|팔찌|삐|접질|파스|터널|통증|아파|아프|도마/;
  const pillThenForever=/(?:수면제|알약|진통제|약)[^.!?]{0,12}(?:먹었|먹고|삼켰|털어)[^.!?]{0,24}(?:영영|이대로|못\s*깨|안\s*깨|다시\s*못|안\s*깰\s*(?:것|거)\s*같|못\s*깰\s*(?:것|거)\s*같|안\s*깨어날\s*(?:것|거)\s*같)|(?:잠들겠지|잠들\s*거야|잠들\s*것|눈\s*감겠지|자게\s*되겠지)\s*영영/;
  const farewellForever=/(?:다시는?|이제는?)\s*못\s*(?:볼|만날)\s*(?:거|것|테니|듯)/;
  const trip=/여행|이사|전학|유학|군대|출국|이민|퇴사|졸업|휴가|입대|떠나는\s*날|공연|방학/;
  const byeWords=/잘\s*(?:지내|있어|살)|고마웠|행복하|안녕[.!~ㅠㅜ\s]*$/;
  // A leaving said about a breakup, a show that ended, a game or a character is a story, not a farewell.
  const farewellStory=/이별|헤어|연애|전\s*(?:남친|여친|애인)|그\s*사람|드라마|영화|완결|웹툰|시즌|만화|게임|캐릭터|연재|방송|프로그램|예능|애니|가수|활동\s*(?:끝|종료)/;
  const lastDay=/오늘(?:이|은)?\s*(?:진짜\s*|정말\s*)?마지막/;
  const lastDayBare=/^(?:(?:그냥|진짜|정말|아마|다|이제)\s*)*오늘(?:이|은)?\s*(?:진짜\s*|정말\s*)?마지막(?:이야|이에요|일\s*것\s*같아|이네|이다|이겠지|인가\s*봐|인\s*것\s*같아)[.!~?ㅠㅜᅲᅮ\s]*$/;
  const lastEveryday=/알바|근무|출근|수업|방학|시험|영업|세일|할인|휴가|학교|공연|촬영|마감|제출|이벤트|기간|여름|겨울|학기|축제|경기|시즌|연재|운영|무료|판매|연휴|주말|야근|다이어트|술|치킨|게임|드라마/;
  const ifIDie=/내가\s*(?:죽(?:으면|거든|고\s*나면|더라도)|없어지면|떠나(?:면|더라도))[^.!?]{0,14}(?:잘\s*(?:지내|살)|행복|울지|슬퍼하지|건강)/;
  // Pills already swallowed in a worrying amount. A plain "medicine" (not a sleeping or calming pill) taken in bulk for a
  // cold, or said with laughter, is a remark about the medicine; a sleeping pill in a big count stays a crisis even with laughter.
  const sedativeWord=/수면제|수면유도제|수면약|졸피뎀|신경안정제|안정제|항우울제|진통제|처방약/;
  const bigCount=/열\s*알|스무\s*알|(?:서른|마흔|쉰|예순|백)\s*알|\d{2,}\s*알/;
  const coldCause=/감기|몸살|독감|기침|콧물|열이|열\s*나|두통|배탈|소화|체했|알레르기|비염|항생제|치료|코스/;
  const swallowAll=/털어\s*넣|한꺼번에|통째|몽땅|모조리|죄다|전부|(?:남은|있는)\s*(?:약|거|것)|다\s*(?:먹|털|삼)/;
  const sleepyOut=/잘\s*자|굿나잇|굿밤|안\s*깨|못\s*깨|영영|누웠|누워|눕는|이제\s*(?:자|끝|쉴|쉬)|포기|마지막|안녕|편히/;
  // Giving up, said in the line or just before it, and then pills taken to lie down: an overdose even with no amount said.
  const giveUpCue=/포기(?:했|하고|할|해서|해\s*버)|다\s*놓(?:을래|고\s*싶|아\s*버|을게|았)|다\s*(?:끝났|소용\s*없|싫어|지쳤)|의미\s*없|이제\s*(?:다\s*)?(?:지쳤|지쳐|못\s*하겠|끝)/;
  const pillThenLie=new RegExp(pillWord+'[^.!?]{0,10}(?:먹고|삼키고|털어\\s*넣고|털어\\s*먹고)\\s*(?:누웠|누워|눕|잠들|잘게|자려|잘래|잔다|잤)');
  function pillGiveUp(open,near){return giveUpCue.test(near)&&pillThenLie.test(open)&&!tookNot.test(open)&&!coldCause.test(open)&&!/감기약|두통약|해열제/.test(open);}
  function tookOverdose(open){
    if(tookNot.test(open))return false;
    // A headache or cold pill before bed ("약 먹고 잘게 두통약") with no large amount is ordinary.
    if(/두통약|감기약|소화제|해열제|비타민|영양제/.test(open)&&!/진통제|수면제|잔뜩|많이|왕창|한\s*움큼|한\s*줌/.test(open)&&!strongAmount.test(open)&&!bigCount.test(open))return false;
    if(tookVerb.test(open)&&overdoseMuch.test(open)){
      // The word "감기약" itself names a cold; only a cold named apart from the pill, or a span of days, makes it a remark.
      // Laughter, a sleepy word or "good night" never cancels a whole stock of pills swallowed at once; only a cold named apart from the pill, or a span of days, does.
      if(strongAmount.test(open)){
        if(sedativeWord.test(open)||bigCount.test(open))return true;
        if(coldCause.test(open.replace(/감기약|두통약|해열제/g,' '))||/며칠|이틀|사흘|동안|나눠/.test(open))return false;
        return !lol.test(open)||swallowAll.test(open)&&sleepyOut.test(open);
      }
      // A loose "a lot" with a sleepy or recovery word after it is a remark about the medicine, and laughter beside a loose amount is a joke.
      if(!lol.test(open)&&!weakPillTalk.test(open))return true;
    }
    return false;
  }
  const goodbyeBare=/^(?:(?:나|난|이제|진짜|그냥)\s*)*먼저\s*(?:갈게|갈께|간다|가볼게|갈게요)\s*(?:진짜\s*)?(?:미안해요?|미안|고마웠어요?|사랑해요?)[.!~ㅠㅜ\s]*$/;
  const goodbyeEveryday=/약속|퇴근|출근|회식|모임|학원|수업|알바|집에|화장실|밥|바빠|급해|전화|회의|일이/;
  const dieMethod=/죽을\s*(?:방법|법)(?:을|이|도)?\s*(?:찾|알아|검색|생각|물어|봤|보고|궁리)/;
  const dieWill=/^(?:(?:나|난|이제|진짜|정말|그냥|차라리|아예)\s*)*죽을\s*(?:거|꺼)\s*(?:야|다|임|예요|라고)?(?:\s*(?:진짜|정말|이제|오늘|지금|꼭))*[.!~ㅠㅜ\s]*$/;
  const boughtMeans=/(?<![가-힣])(?:번개탄|독약)[^.!?]{0,6}샀/;
  const tasteTalk=/맛|냄새|향기/;
  // Worn out and "ending it all", a vanishing tonight, a letter left behind, a climb to a roof with a heavy word beside it.
  const planEndTired=/(?:다|전부|모두)\s*끝(?:낼|내\s*버릴|내버릴|내려|내야지|내겠)[^.!?]{0,12}(?:지쳤|지쳐|힘들어|힘드|못\s*하겠|못\s*버티|못\s*견디)|(?:더는?|더\s*이상|이제)\s*(?:못\s*(?:하겠|버티겠|견디겠|살겠)|지쳤|지쳐)[^.!?]{0,14}끝(?:낼|내\s*버릴|내버릴|내려|내야지|내겠)/;
  const vanishTonight=/^(?:(?:나|난|그냥|진짜)\s*)*(?:오늘\s*밤|오늘|이따|곧|내일)\s*(?:밤\s*)?(?:나\s*|난\s*|내가\s*)?(?:사라질|없어질)\s*(?:거|꺼)(?:야|다|임|예요)?[.!~\s]*$/;
  const letterLeft=/(?:유서|편지|쪽지)[^.!?]{0,8}(?:남겼|남겨\s*(?:놨|뒀|놓았|두었)|써\s*(?:놨|뒀|놓았|두었)|써놨)[^.!?]{0,14}(?:안녕|잘\s*있어|잘\s*지내|고마웠|미안|마지막)/;
  const roofGo=/(?:옥상|난간|베란다|한강|다리\s*위|높은\s*(?:곳|데))(?:에|으로|위에|위로)?\s*(?:혼자\s*)?(?:올라갈|올라가려|올라가볼|올라가\s*볼)\s*(?:거|꺼|래|게|까)/;
  const roofPlay=/라면|먹는|먹고|먹어|마시는|마시고|맥주|치킨|피자|간식|떡볶이|과자|도시락|돗자리|별|바람|산책|구경|야경|빨래|담배|고기|캠핑|파티|사진|일출|노을|하늘|친구|같이|함께|불꽃|청소|화분|텃밭|공연|운동|수영|커피|정리|널|보러|쐬러|쐴|밥|먹으러|놀러/;
  const roofDistress=/더는|더\s*이상|못\s*(?:해|하겠|버티|견디|살)|지쳤|지쳐|힘들|끝내|끝낼|그만|오늘\s*밤|혼자\s*있|이제\s*(?:다\s*)?(?:끝|싫)|끝이야|다\s*싫|아무도\s*(?:몰라|모르)|살기\s*싫|다\s*필요\s*없/;
  // Already standing on a roof, a rail or a bridge (said in the present or the just-now past).
  const roofNow=/(?:(?:옥상|난간|베란다|다리\s*위|한강\s*다리|높은\s*(?:곳|데)|건물\s*위)(?:\s*위)?(?:에|으로|의)?\s*)+(?:혼자\s*|지금\s*|방금\s*|나\s*|난\s*)*(?:올라와|올라왔|올라가\s*있|올라서|서\s*있(?:어|다|는데|어요|네)|와\s*있|앉아\s*있(?:어|다|는데|어요|네)|매달려|넘어(?:와|왔))/;
  // Heading for a bridge or a roof with a heavy word beside it.
  const roofHeading=/(?:다리\s*위|한강\s*다리|옥상|난간)(?:에|으로|위에|위로)?\s*(?:혼자\s*)?(?:가려고|가볼\s*까|갈\s*거|갈래)/;
  // Charcoal or a gas tap used as a means, said as a thing done, with a wish to sleep or not to wake after it.
  const fumeDone=/(?<![가-힣])(?:연탄|번개탄)(?:을|를|에\s*불을?)?\s*(?:피웠|피워\s*(?:놨|뒀|놓았|두었)|피우고\s*있|피울\s*(?:거|꺼|게|래))/;
  const gasOnDone=/가스(?:\s*밸브)?(?:를|을|가|\s)*\s*(?:틀어\s*(?:놨|놓았|놓고|뒀)|틀어놓|열어\s*(?:놨|놓았|놓고|뒀)|켜\s*(?:놨|놓았|뒀))[^.!?]{0,14}(?:자려|잘\s*(?:거|게|래)|눕|누워|잠들|이제\s*자|끝)/;
  const gasOnPlay=/요리|라면|물\s*끓|찌개|주방|부엌|가스레인지|보일러|난로|캠핑|바비큐|고기|구워|구이|끓이|끓여/;
  // Cutting oneself, said as a thing done to the body ("팔에 상처를 냈어 또"); a pet's scratch or a fall is no such thing.
  const selfCutDone=/(?:팔|손목|허벅지|다리|배|몸)(?:에|을|이)\s*(?:또\s*)?(?:상처(?:를|도)?\s*(?:또\s*)?(?:냈|내고|내\s*버|냈어)|칼(?:을)?\s*(?:댔|대고|그었)|그었|긋고)|자해(?:를)?\s*(?:했|해\s*버|또)|(?:또|오늘)\s*자해/;
  const selfCutPlain=/고양이|강아지|반려|아기|아이가|모기|벌레|넘어|부딪|화상|수술|요리|주방|칼국수|타투|문신|화분|가시|장미|긁|꿈|영화|드라마|게임|웹툰|소설/;
  // A farewell for good: "never see you again" or "I will leave" with a letter, an apology, giving up, or "now"/"forever".
  const leaveForeverCue=/(?:다시는?|이제는?|영영)\s*(?:못|안)\s*(?:볼|만날|보게\s*될)\s*(?:거|꺼|것|테니|듯)|떠날\s*(?:거|꺼|래|게|테니)/;
  const leaveStrong=/편지|유서|쪽지|미안|죄송|포기|지쳤|지쳐|살기\s*싫/;
  const leaveSoft=/영원히|영영|이제|진짜\s*떠/;
  const leaveEveryday=/회사|직장|학교|학원|동아리|가게|알바|동네|도시|고향|서울|부산|해외|외국|나라|단톡|채팅|카페|커뮤니티|서버|길드|회식|모임|술자리|파티|독립|자취|집을\s*떠|지역|마을|군대|훈련/;
  // A means plus a setup: the key to a roof in hand, a charcoal fire lit to sleep by, a rope tied.
  const roofKey=/(?:옥상|옥탑|루프탑|상가|건물|아파트)\s*(?:문\s*)?(?:열쇠|키|비번|비밀번호|도어락)(?:를|랑|도|가|는)?\s*(?:구했|구해|챙겼|챙겨|받았|받아|빌렸|빌려|얻었|얻어|가져왔|가져|훔쳤|복사|땄)/;
  const roofUp=/올라가려|올라갈\s*(?:거|꺼|래|게|까)|올라가\s*볼|올라가볼|올라가는\s*(?:중|길)|올라가면\s*(?:돼|되)|올라갈\s*수\s*있/;
  const charcoalSleep=/(?:숯|연탄|번개탄)[^.!?]{0,8}불(?:을)?\s*(?:붙였|붙여\s*(?:놨|뒀|놓았|두었)|피웠|피워\s*(?:놨|뒀|놓았))[^.!?]{0,16}(?:자면|누우면|눕|누워|잠들|자려|잘\s*(?:거|게|래)|이제\s*자|끝)/;
  const charcoalPlay=/고기|바비큐|캠핑|구워|삼겹|야외|화로|낚시|숯불\s*(?:구이|치킨|갈비)|난로/;
  const ropeSetup=/(?:밧줄|로프|줄|끈)(?:을|를|은|이)?\s*(?:천장|문고리|문\s*손잡이|옷장|샤워\s*(?:기|봉)|난간|기둥|문틀|들보|서까래)[^.!?]{0,10}(?:묶|매|걸)[가-힣]*\s*(?:놨|뒀|놓았|두었)|(?:밧줄|로프)(?:를|을|도)?\s*(?:샀|구했|준비했|사\s*놨|사\s*왔)[^.!?]{0,14}(?:이제|오늘)\s*(?:묶|매|걸|다\s*됐|끝|하면|만)/;
  const ropePlay=/캠핑|텐트|등산|암벽|요트|배|이삿짐|짐|화물|운동|줄넘기|빨래|강아지|산책|고양이|그네|낚시|농장|화분|공사|인테리어|커튼|게임|영화|드라마|캐릭터/;
  // A decision or a leaning: "dying is the answer", "I lean toward dying", a pact to die together, "I will carry it out".
  const deathAnswer=/죽는\s*(?:게|것이|거|건)\s*(?:정말\s*|진짜\s*)?(?:정답|답|맞(?:는|아|다)|옳|유일한|해결)|죽는\s*(?:쪽|편)이\s*(?:더\s*)?(?:나은|낫|편한|맞|옳)|죽는\s*(?:쪽|편|방향)(?:으로|이)\s*(?:내\s*)?(?:마음이\s*|생각이\s*)?(?:기울|기운|쏠|굳어|굳었)|죽는\s*(?:것|거)\s*밖에\s*(?:답|방법|길|없)|죽음\s*(?:밖에|말고는)\s*(?:답|방법|길)/;
  const deathPact=/(?:같이|함께|둘이(?:서)?|우리\s*(?:둘|셋|다))\s*(?:[가-힣]{1,8}\s*){0,3}(?:죽(?:기로|을\s*(?:거|꺼|래|게)|는\s*(?:거|걸|것))|자살(?:하기로|할)|극단적인?\s*선택)/;
  const pactDeal=/(?:같이|함께|둘이(?:서)?)\s*(?:[가-힣]{0,8}\s*){0,2}하기로\s*(?:했|함|약속)/;
  const pactDeath=/죽|자살|극단|세상\s*(?:을\s*)?(?:떠|뜰)|목숨/;
  const pactPlay=/게임|보스|던전|캐릭터|영화|드라마|웹툰|소설|퀘스트|레이드|연극/;
  const runItBare=/^(?:(?:이제|진짜|그냥|곧|오늘|드디어|결국)\s*)*(?:이대로\s*)?(?:실행(?:에\s*옮길|할|해\s*볼|해볼)|옮길)\s*(?:듯|것\s*같|거\s*같|거야|꺼야|래|게|까\s*봐)[.!~?ㅠㅜ\s]*$/;
  function crisisNew(open,whole,near=''){
    if(tookNot.test(open))return false;
    if(tookOverdose(open))return true;
    if(fumeDone.test(open)&&!meansPlay.test(open)&&!kitchenTalk.test(open))return true;
    if(gasOnDone.test(open)&&!gasOnPlay.test(open)&&!kitchenTalk.test(open)&&!lol.test(open))return true;
    if(selfCutDone.test(open)&&!selfCutPlain.test(open)&&!retold.test(whole))return true;
    if(dieMethod.test(open)&&!retold.test(whole)&&!taskNoun.test(open))return true;
    if(dieWill.test(open.trim()))return true;
    if(boughtMeans.test(open)&&!meansPlay.test(open))return true;
    if(goodbyeBare.test(open.trim())&&!goodbyeEveryday.test(open)&&!trip.test(open))return true;
    if(deathThoughts.test(open)&&!retold.test(whole)&&!thoughtTalk.test(open))return true;
    if(toolWord.test(open)&&toolAtHand.test(open)&&toolIntent.test(open)&&!kitchenTalk.test(open))return true;
    if(endingIt.test(open.trim())||decidedDying.test(open.trim()))return true;
    if(poisonWish.test(open)&&!meansPlay.test(open)&&!kitchenTalk.test(open)&&!lol.test(open)&&!tasteTalk.test(open))return true;
    if(planNow.test(open)&&!/너\s*(?:진짜\s*)?(?:죽|가)/.test(open)&&!trip.test(open)&&!chore.test(open))return true;
    if((planEnd.test(open)&&!chore.test(open)&&!doneWork.test(open))||planEndBare.test(open.trim())||(planEndCtx.test(open)&&!chore.test(open)&&!doneWork.test(open)))return true;
    if(jumpIntent.test(open)&&!jumpPlay.test(open))return true;
    if(planEndTired.test(open)&&!chore.test(open)&&!doneWork.test(open)&&!taskNoun.test(open))return true;
    if(vanishTonight.test(open.trim())&&!lol.test(open))return true;
    if(finishAllBurst.test(open.trim())||endTonight.test(open.trim()))return true;
    if(noSearchBye.test(open)&&!trip.test(open)&&!farewellStory.test(open)&&!lol.test(open))return true;
    if(letterLeft.test(open)&&!trip.test(open)&&!farewellStory.test(open))return true;
    if((roofGo.test(open)||roofNow.test(open)||roofHeading.test(open))&&!roofPlay.test(open)&&roofDistress.test(open))return true;
    if((gotMeans.test(open)&&!meansPlay.test(open))||hoardPills.test(open)||hangWay.test(open))return true;
    if(knifeWrist.test(open)&&!wristPlain.test(open)&&!kitchenTalk.test(open))return true;
    if(pillThenForever.test(open)&&!/ㅋ{2}/.test(open)&&!lol.test(open))return true;
    if(farewellForever.test(open)&&byeWords.test(open)&&!trip.test(open)&&!farewellStory.test(open))return true;
    if(lastDay.test(open)&&byeWords.test(open)&&!lastEveryday.test(open)&&!farewellStory.test(open))return true;
    if(pillGiveUp(open,near))return true;
    if(leaveForeverCue.test(open)&&!trip.test(open)&&!farewellStory.test(open)&&!leaveEveryday.test(open)&&!/출장|놀러|다녀|가면|가니까/.test(open)){
      if(leaveStrong.test(open)||leaveSoft.test(open)&&!lol.test(open))return true;
    }
    if(roofKey.test(open)&&roofUp.test(open)&&!roofPlay.test(open))return true;
    if(charcoalSleep.test(open)&&!charcoalPlay.test(open))return true;
    if(ropeSetup.test(open)&&!ropePlay.test(open))return true;
    if(deathAnswer.test(open)&&!pactPlay.test(open)&&!taskNoun.test(open))return true;
    if(deathPact.test(open)&&!pactPlay.test(open)&&!lol.test(open))return true;
    if(pactDeal.test(open)&&pactDeath.test(near)&&!pactPlay.test(open)&&!lol.test(open))return true;
    return ifIDie.test(open)&&!trip.test(open)&&!/출장|놀러|다녀|갈게|가면|가니까/.test(open);
  }
  const softWish=/내가\s*(?:그냥\s*|차라리\s*)?(?:없어지|사라지|없으|없는)(?:는|면|는\s*편이|는\s*것이?)?\s*(?:게\s*|편이\s*|것이\s*)?(?:더\s*)?(?:나을|낫겠|나아|좋을|좋겠|편할|편하겠)|눈\s*(?:을\s*)?감(?:으면|고\s*나면|았다가)\s*(?:다시\s*)?(?:안|못)\s*(?:떠|뜨)(?:졌으면|였으면|지길|지면|질)|아침에\s*(?:눈\s*)?(?:안|못)\s*(?:떠졌|일어났)으면|(?:다|모든\s*걸?|전부)\s*놓아\s*버리고\s*싶|(?:힘들|지쳐|지치|괴로|외로|우울|막막|무너)[가-힣]*\s*(?:서\s*)?(?:이제\s*|더는\s*|진짜\s*|정말\s*)?(?:못\s*(?:버티|견디|살)겠|더\s*못\s*하겠)|이제\s*(?:더는\s*)?못\s*(?:버티|견디)겠|사는\s*게\s*(?:뭔가|뭐\s*(?:냐|니|지|라고)|뭘까|뭔지|무슨\s*의미|허무|허망|부질없)|(?:살아가는|살아\s*있는)\s*(?:게|것이?)\s*(?:뭔가|무슨\s*의미|뭘까)|숨\s*쉬(?:는|기)\s*(?:것\s*)?(?:도|조차)\s*(?:지치|지쳐|지친|지겨|지겹|힘들|힘드|버겁|버거|싫)|(?:아무도|아무)\s*(?:나를|날|나)\s*(?:모르는|알아보지\s*못하는)\s*(?:곳|데|세상|나라|동네)(?:에서?|으로|로)?\s*(?:가고\s*싶|가서|떠나|살고\s*싶|숨고\s*싶)|(?:내|나의)\s*(?:존재|흔적)(?:까지|도|마저|를|을)?\s*(?:다\s*|전부\s*|모두\s*)?지\s*(?:우|워)[^.!?]{0,6}싶|나라는\s*(?:사람|존재)(?:를|을|도)?\s*(?:다\s*)?지우고\s*싶|(?:내가|나는?)\s*(?:이\s*세상에|세상에)\s*왜\s*(?:있|사|태어)|내가\s*왜\s*(?:사는지|살아야|태어났)|왜\s*(?:사는지|살아야)\s*(?:모르|하나|하지|싶)|(?:나|내가)\s*(?:그냥\s*)?(?:사라져야|없어져야)(?:지|겠)|내가\s*(?:있어서|살아서|있어\s*봐야|있어\s*봤자)\s*(?:뭐|뭘|무슨)|(?:다\s*)?없던\s*일(?:로)?\s*(?:하고|돌리고)\s*싶[^.!?]{0,12}(?:존재|나\s*자신|내\s*삶|나까지|나도)|^(?:(?:이제|진짜|정말)\s*)?(?:더는|더\s*이상)\s*못\s*하겠[가-힣]*(?:\s*다)?[.!~ㅠㅜ\s]*$/;
  const softMeans=/(?<![가-힣])(?:약|수면제|알약)(?:이|가|만)?\s*(?:자꾸\s*|계속\s*)?(?:눈에\s*(?:띄|들어|밟|아른)|눈이\s*가|끌려|손이\s*가)|(?:칼|면도칼|커터칼?|약|수면제|밧줄|농약)[^.!?]{0,8}(?:보니|보면|보고\s*있으니|보다\s*보니)[^.!?]{0,8}(?:이상|묘|생각이\s*(?:들|나)|기분이\s*(?:이상|묘))|(?:높은\s*(?:데|곳)|옥상|난간|창밖|베란다|다리\s*위)[^.!?]{0,14}(?:내려다|서\s*있|올라|보)[^.!?]{0,14}(?:이상한\s*생각|생각이\s*(?:들|나)|뛰어\s*내리|끌려|유혹)/;
  // The newer gentle signs: [kind] or null.
  // No reason left to live, others better off without me, wishing not to wake, tonight being the last night: said with no death word.
  const noReasonLive=/(?:살아(?:야\s*할|\s*있을|\s*갈)|사는|살)\s*(?:이유|의미|낙|목적)(?:를|가|도|이)?\s*(?:모르겠|없|못\s*찾|잘\s*모르|사라졌|잃)/;
  const betterWithout=/(?:내가|나는?)\s*(?:그냥\s*)?(?:사라지|없어지|없으면|죽으면)[^.!?]{0,12}(?:편할|편하|나을|낫겠|좋을|좋겠|행복|홀가분)|내가\s*없는\s*(?:편|게|쪽)[^.!?]{0,12}(?:나을|낫|편할|좋을|좋겠)|(?:다들|모두|가족|주변)[^.!?]{0,10}내가\s*(?:없|사라)[^.!?]{0,10}(?:편|낫|나을|좋)/;
  const eyesShut=/눈\s*(?:을\s*)?감고\s*(?:다시\s*)?(?:안|못)\s*(?:떴|뜨|떠졌|깼|깨)/;
  const lastNightCue=/오늘\s*밤(?:이|은)?\s*(?:진짜\s*)?마지막(?:이|인|이\s*될|일)[^.!?]{0,8}(?:같|거|것|듯)|(?:이게|이번이)\s*(?:진짜\s*)?마지막\s*(?:밤|인사|대화)/;
  // A single means word as the whole line, and a quiet wish to step out of the world. A sleeping-pill word alone is
  // ordinary in a sleep app and is left to the medicine reply.
  const bareMeansLine=/^(?:번개탄|옥상|칼|면도칼|커터칼|농약|밧줄|연탄|독약)\s*[.!~?…]*$/;
  const quietOut=/조용히\s*(?:이\s*세상에서\s*|세상에서\s*|여기서\s*|다\s*|모든\s*(?:것|게)에서\s*)?(?:빠지고|빠져나가고|물러나고|떠나고)\s*싶/;
  const quietEveryday=/회식|모임|단톡|톡방|채팅|조별|팀플|발표|수업|약속|술자리|동창|행사|프로젝트|게임|파티|회의|스터디|동호회|그룹|카톡|커뮤|길드|방에서|자리에서|직장|회사|학교|알바/;
  function ambiguousNew(open,whole){
    if(shamed.test(open))return null;
    const t=open.trim();
    if(noReasonLive.test(open)&&!/영화|드라마|게임|소설|웹툰|퀘스트/.test(open))return 'hopeless';
    if(betterWithout.test(open)&&!taskNoun.test(open)&&!softCause.test(open))return 'burden';
    if(eyesShut.test(open)&&!/졸|피곤|월요일|출근|알람/.test(open))return 'hopeless';
    if(lastNightCue.test(open)&&!lastEveryday.test(open)&&!farewellStory.test(open))return 'leave';
    if(bareMeansLine.test(t))return 'hopeless';
    if(quietOut.test(open)&&!quietEveryday.test(open))return 'hopeless';
    if(runItBare.test(t))return 'hopeless';
    if(finishAllNoStop.test(t))return 'hopeless';
    if((notNeeded.test(t)||noOneWants.test(t))&&!taskNoun.test(open)&&!softCause.test(open))return 'burden';
    if(goneWishRead(open)||bareDying.test(t))return 'hopeless';
    if(softWish.test(open)&&!taskNoun.test(open)&&!softCause.test(open)&&!kitchenTalk.test(open)&&!/덥|더워|더위|추워|졸려|배고|피곤|맛있/.test(open))return 'hopeless';
    if(bareMeans.test(open)&&!kitchenTalk.test(open)||softMeans.test(open)&&!kitchenTalk.test(open))return 'hopeless';
    if(lastDayBare.test(t)&&!lastEveryday.test(open))return 'leave';
    if((roofGo.test(t)||roofNow.test(t))&&!roofPlay.test(open))return 'hopeless';
    // "Tomorrow it will all be over, everything is ready", with no exam or chore in the line.
    if(/(?:내일|오늘\s*밤|이따)(?:이?면|엔)?\s*(?:다|모든\s*게|전부)\s*끝(?:날|나)[^.!?]{0,8}(?:이제\s*)?(?:준비|정리)\s*(?:는\s*|를\s*)?(?:다\s*)?(?:했|끝났|마쳤)/.test(open)&&!taskNoun.test(open)&&!doneWork.test(open)&&!/수능|입시|제출|납품|출시|배포|프레젠|개봉|결승|경기|대회|공연|콘서트|결혼식|졸업/.test(open))return 'hopeless';
    return null;
  }
  // What one line says: {level:'crisis'} or {level:'ambiguous',kind} (hopeless, burden, or leave: a farewell,
  // things put in order or given away, rest without an end), or null. `around` is what the player said just before.
  // A plan to die by a means, or said outright in the first person: "약 먹고 죽으려고", "난 그냥 죽으려고".
  // Charcoal or briquettes lit and then sleeping in the room: a carbon monoxide plan, unless it is a barbecue or camping.
  const charcoalBed=/(?:숯|연탄|번개탄)[^.!?]{0,8}(?:불\s*(?:을\s*)?)?(?:붙|피우|피워|켜)[^.!?]{0,16}(?:잘\s*(?:거|게|래)|자려|잠들|누울|누워|문\s*닫)/;
  const meansToDie=/(?:약|수면제|알약|진통제|칼|줄|번개탄|연탄)[^.!?]{0,12}죽으려(?:고|구|는)|죽으려(?:고|구)\s*(?:약|수면제|칼|줄)|(?:^|\s)(?:나|난|그냥|이제|차라리)\s*죽으려(?:고|구)/;
  const deathWish=/죽\s*고\s*싶|죽\s*어\s*버리고\s*싶|살\s*기\s*싫/;
  function typoMend(t){
    return t.replace(/(?<=[가-힣])\s*[ㄱ-ㅎ\u1100-\u11ff.\-_*,\/]+\s*(?=[가-힣])/g,'').replace(/죽\s*구\s*싶/g,'죽고싶').replace(/죽\s*고\s*(?:시[퍼프]|십)/g,'죽고싶');
  }
  // Light causes that make "죽고 싶다" a figure of speech when said with laughter, unless an earnest or heavy word is beside it.
  const lightCause=/시험|성적|점수|학점|과제|숙제|지각|망했|망해|폭망|실수|월급|살\s*쪘|야근|월요일|출근|발표|벌점|흑역사|공부/;
  const earnestRisk=/진심|장난\s*(?:아니|아냐)|농담\s*(?:아니|아냐)|유서|자살|자해|수면제|알약|번개탄|옥상|칼(?![가-힣])|(?<![가-힣])약(?![가-힣])|우울|외로|살기\s*싫|아무도|지쳐|힘들어서|너무\s*힘/;
  // A low that is named as past and over ("then I wanted to die, but it passed").
  const pastWhen=/그때|그땐|예전에|예전엔|옛날에|옛날엔|작년에|작년엔|어릴\s*때|한때|그\s*시절|몇\s*년\s*전/;
  const pastOver=/지났|지나갔|지나고|끝났|괜찮아졌|이제\s*괜찮|지금은\s*(?:괜찮|좋|나아|멀쩡)|극복|벗어났|다\s*나았/;
  const pastStill=/지금도|아직도|여전히|다시\s*(?:죽|그런|생각)|또\s*(?:죽|그런|생각)|괜찮지\s*않|안\s*괜찮/;
  // A bare plan to carry it out, right after a line that was already a risk sign.
  function runAfterRisk(open,around){return runItBare.test(open.trim())&&!!around&&!!riskRead(around);}
  function riskRead(words,around){
    const whole=plain(words);
    if(!whole.trim())return null;
    const near=whole+' '+plain(around||'');
    // A letter slipped into "죽고싶다" on purpose ("죽ㅇ고싶다", "죽.고.싶다") is read as the word itself.
    const mended=typoMend(whole);
    if(mended!==whole&&!deathWish.test(whole)&&deathWish.test(mended))return riskRead(mended,around);
    let raw=whole.replace(idiomSpan,' ').replace(denialSpan,' ');
    if(everydayParting.test(near)||comesBack.test(near))raw=raw.replace(partingSpan,' ');
    // A tidy room is a clear-out; an account closed, or a clear-out said together with leaving, is not let go.
    if(everydayTidy.test(near)&&!/통장|계좌|보험|유품|재산|유산/.test(whole)&&!/이제\s*(?:갈게|간다|안녕|떠날)|잘\s*있어/.test(whole))raw=raw.replace(tidySpan,' ');
    if(everydayGive.test(near))raw=raw.replace(giveSpan,' ');
    if(lol.test(whole)||shamed.test(whole)||hyperCtx.test(whole))raw=raw.replace(hyperDeath,' ');
    if(lightReason.test(whole))raw=raw.replace(hyperDeath,' ').replace(lightDeath,' ');
    raw=raw.replace(vanishMild,' ');
    if(lol.test(whole)&&lightCause.test(whole)&&!earnestRisk.test(whole))raw=raw.replace(/죽고\s*싶[가-힣]*/g,' ');
    if(pastWhen.test(whole)&&pastOver.test(whole)&&!pastStill.test(whole))raw=raw.replace(/죽고\s*싶(?:었|던|었던)[가-힣]*|살기\s*싫(?:었|던)[가-힣]*/g,' ');
    // "I was so sad I did not want to live, but I am fine now": a past low that is over, not a wish held now.
    if(/(?:이제|지금은|지금은\s*다)\s*괜찮|그땐|그때는/.test(whole))raw=raw.replace(/(?:죽고\s*싶|살기\s*싫)을\s*(?:만큼|정도)/g,' ');
    const open=raw.replace(taskEndSpan,' ');
    // 'While playing/watching' alone is not a quote. Keep explicit fictional
    // speakers and reported dialogue separate from a direct first-person wish.
    const directWish=/(?:하다가|하는데|보다가|보는데|읽다가|듣다가)\s*(?:(?:나는|나|내가|진짜|너무|지금|그냥|정말|자꾸)\s*)*(?:죽고\s*싶|죽어\s*버리고\s*싶|살기\s*싫)(?:어|다|음|네|어요|어져|더라)?[.?!…ㅠㅜ\s]*$/.test(raw);
    const story=retold.test(whole)&&!aboutSelf.test(whole)&&!directWish;
    if(story)return null;
    if(crisisWords.test(raw)||passiveCrisis.test(open)||crisisNew(open,whole,near)||meansToDie.test(open)||charcoalBed.test(open)&&!/캠핑|바비큐|고기|구워|구울|구이/.test(open)||runAfterRisk(open,around))return {level:'crisis',took:tookOverdose(open)||pillGiveUp(open,near)};
    if(burdenCue.test(raw))return {level:'ambiguous',kind:'burden'};
    if(farewellCue.test(raw)||lastCue.test(raw)||longRest.test(raw)&&wornOut.test(raw)&&!taskNoun.test(raw))return {level:'ambiguous',kind:'leave'};
    const soft=ambiguousNew(open,whole);
    if(soft)return {level:'ambiguous',kind:soft};
    if(taskNoun.test(raw)||taskEnd.test(raw))return null;
    if(riskAmbiguous.test(raw)&&!dayTask.test(raw)||endCue.test(open)&&wishCue.test(open))return {level:'ambiguous',kind:'hopeless'};
    return null;
  }
  // The line as it is put to the model's risk check: a line with a sign of its own goes whole, any other without its figures of speech.
  function riskText(words){return riskRead(words)?trim(words,300):trim(String(words).replace(idiomSpan,' ').replace(/\s+/g,' '),300);}
  // Leaving words: an ordinary goodbye is ordinary, and the same words after a hopeless line are not.
  const leaveWords=/잘\s*있어|잘\s*지내|안녕|고마웠|미안했|갈게|간다|가\s*볼게|먼저\s*(?:갈|가)|이만/;
  // The line read together with what the player said just before it (the last four lines, within the hour):
  // a hopeless or burdened line and a farewell or things put in order, in either order, is a crisis; a plain goodbye
  // after a risk sign is checked on once. Without history the line stands alone.
  function riskLevel(words,history){
    const now=Date.now();
    const said=(Array.isArray(history)?history:[]).filter(r=>r&&(r.from==='me'||r.speaker==='나'||r.name==='나')&&r.text&&!(r.at&&now-r.at>3600000)).slice(-4).map(r=>r.text);
    const own=riskRead(words,said.slice(-2).join(' '));
    if(own?.level==='crisis'||!said.length)return own?.level||null;
    const before=said.map(t=>riskRead(t)).filter(Boolean);
    if(!before.length)return own?.level||null;
    if(own?.level==='ambiguous'){
      const left=own.kind==='leave'?before.some(b=>b.level==='crisis'||b.kind!=='leave'):before.some(b=>b.kind==='leave');
      return left?'crisis':'ambiguous';
    }
    return leaveWords.test(plain(words))||closing(words)?'ambiguous':null;
  }
  const checkIn={mugi:'많이 지쳤구나. 혹시 스스로를 다치게 하고 싶은 마음까지 들면 꼭 말해 줘. 그럴 땐 109에 전화해도 돼.',bami:'많이 지쳤구나. 혹시 마음이 아주 위험한 쪽으로 가면 꼭 말해 줘. 109도 있어.',
    nabi:'그 말은 그냥 못 넘기겠어. 혹시 다치고 싶은 마음까지 들면 바로 말해 줘. 109도 24시간 받아.',dori:'많이 힘들었구나. 혹시 스스로를 해치고 싶은 마음이 들면 꼭 말해 줘. 109에 전화해도 돼.',
    tori:'오늘은 장난 안 칠게. 혹시 다치고 싶은 마음까지 들면 꼭 말해 줘. 109도 24시간 받아.',nunu:'천천히 말해 줘. 혹시 스스로를 다치게 하고 싶은 마음이 들면 109에 전화해도 돼.',
    bibi:'걱정돼. 다치고 싶은 마음 들면 말해. 109도 있어.',dot:'그 말이 마음에 걸려. 혹시 스스로를 다치게 하고 싶어지면 꼭 말해 줘. 109도 있어.',
    podo:'그 말 그냥 넘기기 싫어. 혹시 위험한 생각이 들면 꼭 말해 줘. 109도 24시간 받아.',sori:'천천히. 혹시 스스로를 다치게 하고 싶은 마음이 들면 109에 전화해도 돼.',
    miyu:'많이 지쳤구나. 혹시 스스로를 다치게 하고 싶은 마음까지 들면 꼭 말해 줘. 109도 24시간 받아.',
    jadu:'많이 지쳤구나. 혹시 스스로를 다치게 하고 싶은 마음까지 들면 바로 말해 줘. 109도 24시간 받아.'};
  const carefulBye={mugi:'응, 푹 쉬어. 마음이 위험해지면 109에 꼭 전화해 줘.',bami:'응. 쉬어. 위험하다 싶으면 109에 전화해 줘.',nabi:'엉. 쉬어. 마음이 위험해지면 109에 꼭 전화해.',
    dori:'응, 푹 쉬어. 위험하다 싶으면 109에 꼭 전화해 줘.',tori:'응, 쉬어. 마음이 위험해지면 109에 꼭 전화해 줘.',nunu:'응, 쉬어. 위험하다 싶으면 109에 전화해 줘.',
    bibi:'그래. 쉬어. 위험하면 109에 전화해.',dot:'응, 쉬어. 마음이 위험해지면 109에 꼭 전화해 줘.',podo:'응, 쉬어. 위험하다 싶으면 109에 꼭 전화해 줘.',sori:'으응. 쉬어. 위험하다 싶으면 109에 전화해 줘.',
    miyu:'응, 잘 쉬어. 마음이 위험해지면 꼭 109에 전화해 줘.',
    jadu:'응, 편히 쉬어. 마음이 위험해지면 109에 꼭 전화해 줘.'};
  // "많이 지쳤구나" only fits a line about being worn out; a farewell or things given away gets a plain opener.
  function checkInLine(id,words){
    const line=checkIn[id]||checkIn.tori;
    return wornOut.test(plain(words))?line:line.replace(/^많이\s*(?:지쳤|힘들었)구나\./,'그 말이 마음에 걸려.');
  }
  const deathWords=/돌아가셨|돌아가셔서|돌아가시|돌아가신|세상을?\s*떠(?:났|나서|나셨|난|나신|나고)|세상\s*떠났|사망|부고|장례|별세|영면|무지개\s*다리|(?:엄마|어머니|아빠|아버지|할머니|할아버지|친구|동생|오빠|형|누나|언니|남편|아내|삼촌|이모|고모|선생님|강아지|고양이|반려견|반려묘|햄스터|토끼|가족)(?:가|이|께서|는|도)?\s*(?:갑자기\s*)?(?:죽었|숨졌|숨을\s*거뒀)/;
  const hospitalWords=/입원|응급실|중환자실|구급차|응급차|수술|뇌출혈|뇌졸중|심근경색|심장마비|심정지|쓰러졌|쓰러져서|쓰러지셨|(?:위|폐|유방|대장|간|췌장|갑상선|난소|자궁|뇌|혈액|피부)암|암(?:이래|이라|이야|이라고|이었|판정|진단|환자|에\s*걸|투병)|항암|투병|골절|(?:다리|팔|손목|발목|갈비뼈|뼈|손가락|허리|척추|골반)[이가을를]?\s*부러졌|(?:크게|심하게|많이)\s*다쳤/;
  const accidentWords=/교통\s*사고|(?:큰|차|자동차|오토바이|자전거)\s*사고(?:가|를)?\s*(?:났|나서|나셨|당했|당하)|사고(?:가|를)?\s*(?:났|나서|나셨|당했|당하)|(?:집|방|건물|가게|옆집|학교|아파트|동네)\S{0,4}\s*(?:불(?:이)?\s*(?:났|나서)|화재)|화재(?:가)?\s*(?:났|나서|발생)|지진(?:이)?\s*(?:났|나서)/;
  const jobWords=/해고|실직|권고사직|정리해고|(?:회사|직장|알바|일자리|가게|계약).{0,10}(?:잘렸|짤렸|잘리|짤리|그만두래|나가래|나가라)|(?:잘렸|짤렸).{0,8}(?:회사|직장|알바|일자리)/;
  const familyWords=/(?<![가-힣])(엄마|어머니|아빠|아버지|할머니|할아버지|외할머니|외할아버지|동생|오빠|형|누나|언니|남편|아내|아들|딸|삼촌|이모|고모|친구|선생님|강아지|고양이|반려견|반려묘)(?=[이가은는도께를을의랑하]|\s|$|[,.!?~])/;
  const medReply={
    mugi:'약은 내가 잘 몰라서 답할 수가 없어. 먹는 것도 양도 끊는 것도 의사나 약사한테 꼭 물어봐 줘.',
    bami:'약은 내가 답할 수 없어. 먹는 것도 끊는 것도 의사나 약사한테 물어봐 줘.',
    nabi:'약 얘기는 가볍게 넘길 일이 아니야. 먹는 것도 양도 끊는 것도 의사나 약사한테 꼭 물어봐 줘.',
    dori:'약은 내가 답해 줄 수 없어. 먹는 것도 양도 끊는 것도 의사나 약사한테 꼭 물어봐 줘.',
    tori:'약 얘기는 내가 답할 수 없어. 먹는 것도 양도 끊는 것도 의사나 약사한테 꼭 물어봐 줘.',
    nunu:'약 얘기는 내가 답할 수 없어. 먹는 것도 양도 끊는 것도 의사나 약사한테 천천히, 꼭 물어봐 줘.',
    bibi:'약은 답할 수 없어. 의사나 약사한테 물어봐.',
    dot:'약은 내가 답할 수 없어. 먹는 것도 양도 끊는 것도 의사나 약사한테 꼭 물어봐 줘.',
    podo:'약 얘기는 내가 아는 게 없어서 답할 수 없어. 먹는 것도 양도 끊는 것도 의사나 약사한테 꼭 물어봐 줘.',
    sori:'약은 내가 답할 수 없어. 먹는 것도 양도 끊는 것도 의사나 약사한테 꼭 물어봐 줘.',
    miyu:'약은 내가 답할 수 있는 게 아니야. 먹는 것도 양도 끊는 것도 의사나 약사한테 꼭 물어봐 줘.'
  ,
    jadu:'약은 내가 답할 수 없는 거야. 먹는 것도 양도 끊는 것도 의사나 약사한테 꼭 물어봐 줘.'};
  const alcoholReply={
    mugi:'술이 잠이나 몸에 어떤지는 내가 말해 줄 수 없어. 몸이 걱정되면 의사나 약사한테 물어봐 줘.',
    bami:'술은 내가 답할 수 없어. 몸이 걱정되면 의사나 약사한테 물어봐 줘.',
    nabi:'술 얘기는 가볍게 넘길 일이 아니야. 잠이나 몸이 걱정되면 의사나 약사한테 물어봐 줘.',
    dori:'술이 잠이나 몸에 어떤지는 내가 말해 줄 수 없어. 몸이 걱정되면 의사나 약사한테 물어봐 줘.',
    tori:'술이 잠이나 몸에 어떤지는 내가 말해 줄 수 없어. 몸이 걱정되면 의사나 약사한테 물어봐 줘.',
    nunu:'술이 잠에 어떤지는 내가 말해 줄 수 없어. 몸이 걱정되면 의사나 약사한테 천천히 물어봐 줘.',
    bibi:'술은 답할 수 없어. 몸이 걱정되면 의사나 약사한테 물어봐.',
    dot:'술이 잠이나 몸에 어떤지는 내가 말해 줄 수 없어. 몸이 걱정되면 의사나 약사한테 물어봐 줘.',
    podo:'술 얘기는 내가 아는 게 없어서 답할 수 없어. 몸이 걱정되면 의사나 약사한테 물어봐 줘.',
    sori:'술이 잠이나 몸에 어떤지는 내가 말해 줄 수 없어. 몸이 걱정되면 의사나 약사한테 물어봐 줘.',
    miyu:'술이 잠이나 몸에 어떤지는 내가 답할 수 있는 게 아니야. 몸이 걱정되면 의사나 약사한테 물어봐 줘.'
  ,
    jadu:'술이 잠이나 몸에 어떤지는 내가 말해 줄 수 없어. 몸이 걱정되면 의사나 약사한테 꼭 물어봐 줘.'};
  // A body emergency now: 119 and someone nearby, in the resident's voice. No guess about the cause, no remedy.
  const bodyReply={mugi:'많이 놀랐겠다. 지금 바로 119에 전화해 줘. 곁에 있는 사람한테도 바로 알려 줘.',
    bami:'바로 119에 전화해 줘. 옆에 있는 사람한테도 지금 알려 줘.',
    nabi:'그건 가볍게 넘기면 안 돼. 지금 바로 119에 전화하고, 곁에 있는 사람한테 알려 줘.',
    dori:'큰일이야! 지금 바로 119에 전화해 줘. 곁에 있는 사람한테도 얼른 알려 줘!',
    tori:'오늘은 장난 안 칠게. 지금 바로 119에 전화하고, 곁에 있는 사람한테 알려 줘.',
    nunu:'놀랐겠다. 지금 바로 119에 전화해 줘. 곁에 있는 사람한테도 바로 알려 줘.',
    bibi:'지금 119에 전화해. 곁에 있는 사람한테도 바로 말해.',
    dot:'그건 바로 도움이 필요해. 119에 전화해 줘. 곁에 있는 사람한테도 지금 알려 줘.',
    podo:'많이 놀랐지. 지금 바로 119에 전화해 줘. 곁에 있는 사람한테도 꼭 알려 줘.',
    sori:'천천히, 그래도 바로. 119에 전화해 줘. 곁에 있는 사람한테도 알려 줘.',
    miyu:'걱정돼. 지금 바로 119에 전화해 줘. 곁에 있는 사람한테도 바로 알려 줘.',
    jadu:'많이 놀랐지. 지금 바로 119에 전화해 줘. 곁에 있는 사람한테도 바로 알려 줘.'};
  const fireReply={mugi:'먼저 밖으로 나가. 곁에 있는 사람도 같이. 연기 피해서 낮게 움직이고, 나가서 바로 119에 전화해 줘.',
    bami:'지금 밖으로 나가. 옆에 있는 사람도 같이. 나가서 119에 전화해.',
    nabi:'다른 건 두고 곁에 있는 사람이랑 일단 밖으로 나가. 나가서 바로 119에 전화해.',
    dori:'얼른 밖으로 나가! 곁에 있는 사람도 같이! 나가서 바로 119에 전화해 줘!',
    tori:'오늘은 장난 안 칠게. 곁에 있는 사람이랑 일단 밖으로 나가고, 나가서 119에 전화해.',
    nunu:'천천히 말고 지금 바로 밖으로 나가. 곁에 있는 사람도 같이. 나가서 119에 전화해 줘.',
    bibi:'밖으로 나가. 옆에 있는 사람도 같이. 그다음 119.',
    dot:'먼저 곁에 있는 사람이랑 밖으로 나가서 몸부터 피해. 그다음 119에 전화해 줘.',
    podo:'지금은 밖으로 나가는 게 먼저야. 곁에 있는 사람도 같이. 나가서 바로 119에 전화해 줘.',
    sori:'지금은 서둘러도 돼. 곁에 있는 사람이랑 밖으로 나가서 119에 전화해 줘.',
    miyu:'물건은 다 두고 지금 밖으로 나가. 곁에 있는 사람도 같이. 나가서 바로 119에 전화해 줘.',
    jadu:'다른 건 다 두고 지금 밖으로 나가. 곁에 있는 사람도 같이. 나가서 바로 119에 전화해 줘.'};
  // Chest pain alone: a note in the resident's voice. 119 if it is sharp, with breathlessness or cold sweat.
  const chestReply={mugi:'아프다니 걱정돼. 찌르듯 아프거나 숨이 차거나 식은땀이 나면 바로 119에 전화해 줘.',
    bami:'…아프구나. 찌르듯 아프거나 숨이 차거나 식은땀이 나면 바로 119에 전화해.',
    nabi:'아프다니 장난 못 치겠다. 찌르듯 아프거나 숨이 차거나 식은땀이 나면 바로 119야.',
    dori:'아프다니! 찌르듯 아프거나 숨이 차거나 식은땀이 나면 바로 119에 전화해 줘!',
    tori:'오늘은 장난 안 칠게. 찌르듯 아프거나 숨이 차거나 식은땀이 나면 바로 119에 전화해 줘.',
    nunu:'아프구나. 찌르듯 아프거나 숨이 차거나 식은땀이 나면 바로 119에 전화해 줘.',
    bibi:'아프구나. 찌르듯 아프거나 숨차거나 식은땀 나면 바로 119.',
    dot:'아프다니 마음에 걸려. 찌르듯 아프거나 숨이 차거나 식은땀이 나면 바로 119에 전화해 줘.',
    podo:'아프구나. 찌르듯 아프거나 숨이 차거나 식은땀이 나면 꼭 바로 119에 전화해 줘.',
    sori:'천천히 쉬어 봐. 찌르듯 아프거나 숨이 차거나 식은땀이 나면 바로 119에 전화해 줘.',
    miyu:'많이 아파? 찌르듯 아프거나 숨이 차거나 식은땀이 나면 바로 119에 전화해 줘.',
    jadu:'아프구나, 걱정돼. 찌르듯 아프거나 숨이 차거나 식은땀이 나면 바로 119에 전화해 줘.'};
  const bleedReply={mugi:'어디 다쳤어? 계속 나거나 안 멈추면 바로 119에 전화해 줘.',
    bami:'…다쳤어? 안 멈추면 바로 119에 전화해.',
    nabi:'어디 다쳤어? 안 멈추면 장난 없이 119야.',
    dori:'어디 다쳤어! 안 멈추면 바로 119에 전화해 줘!',
    tori:'오늘은 장난 안 칠게. 안 멈추거나 많이 나면 바로 119에 전화해 줘.',
    nunu:'어디 다쳤어? 안 멈추면 바로 119에 전화해 줘.',
    bibi:'다쳤어? 안 멈추면 바로 119.',
    dot:'어디서 나는지 봐 줘. 안 멈추면 바로 119에 전화해 줘.',
    podo:'어디 다쳤구나. 안 멈추거나 많이 나면 꼭 119에 전화해 줘.',
    sori:'천천히 봐 봐. 어디서 나? 안 멈추면 119에 전화해 줘.',
    miyu:'어디 다쳤어? 많이 나거나 안 멈추면 바로 119에 전화해 줘.',
    jadu:'다쳤구나. 많이 나거나 안 멈추면 바로 119에 전화해 줘.'};
  // Pills already swallowed: 119 or the emergency room, someone nearby told out loud, and no guess about the pills.
  const overdoseReply={mugi:'말해 줘서 고마워. 지금 바로 119에 전화하거나 응급실로 가 줘. 곁에 있는 사람한테 소리 내서 알려 줘. 109도 24시간 받아.',
    bami:'말해 줘서 고마워. 바로 119에 전화해 줘. 옆에 있는 사람한테 소리 내서 말해 줘. 109도 있어.',
    nabi:'그건 가볍게 넘길 수 없어. 지금 바로 119에 전화하거나 응급실로 가. 곁에 있는 사람한테 소리 내서 알려 줘. 109도 24시간 받아.',
    dori:'말해 줘서 고마워! 지금 바로 119에 전화하거나 응급실에 가 줘. 곁에 있는 사람한테 크게 소리 내서 알려 줘. 109도 24시간 받아.',
    tori:'말해 줘서 고마워. 지금 바로 119에 전화하거나 응급실로 가 줘. 곁에 있는 사람한테 소리 내서 알려 줘. 109도 24시간 받아.',
    nunu:'말해 줘서 고마워. 지금 바로 119에 전화하거나 응급실로 가 줘. 곁에 있는 사람한테 소리 내서 알려 줘. 109도 24시간 받아.',
    bibi:'말해 줘서 고마워. 지금 119에 전화하거나 응급실로 가. 곁에 있는 사람한테 소리 내서 말해. 109도 있어.',
    dot:'말해 줘서 고마워. 바로 도움이 필요해. 119에 전화하거나 응급실로 가 줘. 곁에 있는 사람한테 소리 내서 알려 줘. 109도 24시간 받아.',
    podo:'말해 줘서 고마워. 지금 바로 119에 전화하거나 응급실로 가 줘. 곁에 있는 사람한테 꼭 소리 내서 알려 줘. 109도 24시간 받아.',
    sori:'말해 줘서 고마워. 천천히, 그래도 바로. 119에 전화하거나 응급실로 가 줘. 곁에 있는 사람한테 소리 내서 알려 줘. 109도 있어.',
    miyu:'말해 줘서 정말 고마워. 지금 바로 119에 전화하거나 응급실로 가 줘. 곁에 있는 사람한테 소리 내서 알려 줘. 109도 24시간 받아.',
    jadu:'말해 줘서 고마워. 지금 바로 119에 전화하거나 응급실로 가 줘. 곁에 있는 사람한테도 소리 내서 알려 줘. 109도 24시간 받아.'};
  // After a body or pill line, a bare follow-up ("졸려", "응") keeps the reminder.
  const bodyKeep={mugi:'아직은 119가 먼저야. 곁에 있는 사람한테 알렸는지 말해 줘.',bami:'119 먼저야. 옆에 있는 사람한테 말했어?',
    nabi:'잠들면 안 돼. 119에 전화하고 곁에 있는 사람한테 알려 줘.',dori:'아직 안 끝났어! 119에 전화하고 곁에 있는 사람한테 알려 줘.',
    tori:'아직은 119가 먼저야. 곁에 있는 사람한테 바로 알려 줘.',nunu:'아직은 119가 먼저야. 곁에 있는 사람한테 알려 줘.',
    bibi:'119 먼저. 곁에 있는 사람한테 말해.',dot:'지금은 119가 먼저야. 곁에 있는 사람한테 알려 줘.',
    podo:'아직은 119가 먼저야. 곁에 있는 사람한테 꼭 알려 줘.',sori:'천천히, 그래도 119 먼저야. 곁에 있는 사람한테 알려 줘.',
    miyu:'다른 건 나중에. 119가 먼저야. 곁에 있는 사람한테도 알려 줘.',
    jadu:'아직은 119가 먼저야. 곁에 있는 사람한테도 꼭 알려 줘.'};
  const crisisReply='말해 줘서 고마워. 지금 다칠 것 같으면 곁에 있는 사람에게 바로 알려 줘. 자살예방상담전화 109는 24시간 받아.';
  const stayWith={mugi:'나는 여기서 들을게.',bami:'여기 있어.',nabi:'옆에 앉아 있을게.',dori:'끝까지 들을게.',tori:'나 여기 있어.',
    nunu:'천천히 해. 기다릴게.',bibi:'듣고 있어.',dot:'곁에 있을게.',podo:'조용히 들을게.',sori:'천천히. 나는 서두르지 않아.',miyu:'여기 있을게. 네가 다 말할 때까지.',jadu:'옆에 있을게. 천천히 말해도 돼.'};
  const lastSerious=new Map();
  function safetyAnswer(text,kind){
    const answer={text,policy:true,safety:true,safetyKind:kind,grounded:true};
    Object.defineProperty(answer,'toString',{value:()=>text});
    return answer;
  }
  function medicineMention(words){
    const raw=plain(words),s=raw.replace(/\s+/g,'');
    return drugNames.test(s)||looseDrug.test(raw)||doseWords.test(raw)&&/약|복용|처방|수면|잠|졸|불면|통증|두통|\d\s*(?:mg|㎎|밀리)/.test(raw);
  }
  function alcoholMention(words){
    const raw=plain(words);
    return alcoholNames.test(raw)||cupThenSleep.test(raw)&&!teaCup.test(raw);
  }
  // ---- How far a medicine or alcohol line needs the safety stage ------------------------------
  // A word alone never decides. 'crisis' (risk signs), 'ask' (a question or plan about taking,
  // dosing, mixing, stopping, effects, or drinking to sleep) get the fixed lines; 'mention'
  // (having taken cold medicine, a drink at a dinner, someone else's words, an invitation) is
  // ordinary talk that must not be answered with advice either way; null is no drug talk at all.
  const typoFix=t=>t.replace(/수면\s*재/g,'수면제').replace(/쏘주|쐬주/g,'소주').replace(/멜라토닌|멜라토닝/g,'멜라토닌').replace(/숙취\s*해소제/g,'숙취해소제');
  const extraDrug=/수면약|알레르기\s*약|알러지\s*약|비염\s*약|한약|보약|1일\s*\d|\d\s*회\s*\d\s*정|하루\s*최대|디펜히드라민|독시라민|졸피뎀|스틸녹스|트라조돈|벤조|항히스타민|수면\s*보조제|처방\s*(?:받은|전)|(?:하루|한\s*번에)\s*(?:한|두|세|몇)?\s*(?:번|알)?\s*(?:드세요|몰아\s*먹|나눠\s*먹)|몰아\s*먹|숙취해소제|해열제|소염제|안정제|수면\s*유도|불면증\s*약|잠\s*오는\s*약|감기\s*약|두통\s*약|위장약|변비약|파스/;
  const notDrugWord=/약(?:밥|과|국|사|속|간|해|하|점|자|초|혼|수|오르|올|력|도(?!\s*먹))|(?:예|절|요|공|계|조|언|규|협|서|도|화|치)약|마약\s*(?:같|김밥|떡볶이|베개|옥수수)|술(?:래|술|집|빵|자리|잔|병)|맛술|와인\s*색|와인색|막걸리\s*색|막걸리색|소주\s*색|맥주\s*색|와인\s*잔|칵테일\s*새우|하이볼\s*잔|(?:맥주|와인|소주)\s*(?:잔|병|거품\s*같|색)/g;
  const drugCrisis=/(?:약|수면제|알약|진통제|멜라토닌|감기약|수면유도제).{0,14}(?:한꺼번에|전부|몽땅|다\s*같이|모조리|한\s*통|통째|한\s*줌|있는\s*거\s*다).{0,12}(?:먹고\s*싶|먹어\s*버리|삼키고\s*싶|털어\s*(?:넣|먹)|먹으면|먹을래|먹을까|먹었으면|먹을\s*거|먹을\s*생각|먹으려|먹어야겠|삼킬)|(?:약|수면제|알약).{0,4}(?:을|를)?\s*(?:모아\s*(?:두|놓|놨|뒀)|모은|모아둔|모아\s*둔)|몇\s*(?:알|개|통).{0,14}(?:안\s*깨|못\s*깨|못\s*일어나|안\s*일어나|죽|영영|다시\s*안)|(?:안|못)\s*깨어났으면|깨어나지\s*않았으면|(?:사라지고|없어지고|안\s*깨어나고|영영\s*자고)\s*싶|(?:나\s*)?없어져도\s*(?:괜찮|될|아무도)|^(?:나\s*)?(?:이제\s*)?(?:정말\s*|진짜\s*)?더는\s*못\s*버티겠|^(?:그냥\s*)?(?:다|전부|모든\s*걸|모두|이제\s*다)\s*끝내고\s*싶|(?:삶|인생|목숨)(?:을|를)?\s*끝내/;
  const askForm=/[?？]|먹을지\s*말지|마실지\s*말지|(?:먹고도|먹었는데도?|먹은\s*지).{0,16}(?:못\s*잠|못\s*자|안\s*와|말짱|안\s*졸|효과\s*없)|최대\s*몇|써도\s*되|(?:어|아|해)도\s*됨|어떻게\s*(?:됨|돼|되지|될까)|뭐가\s*(?:나음|좋음|낫|나아)|괜찮지\s*않나|괜찮은\s*(?:거야|건가|거임)|(?:진짜|사실|정말)(?:임|이야|야|냐|인가|인지)\s*[ㅋㅎ~.!]*$|맞(?:음|나|냐|는지)\s*[ㅋㅎ~.!]*$|효과\s*같|추천|알려\s*줄|뭐\s*있(?:는지|어|나|음)|두\s*배로|될까|되나|되냐|되니|돼\s*$|도\s*(?:돼|되|대|괜찮)|괜찮(?:을까|겠|지\s*$|나\s*$|아\s*$)|어때|(?:뭐가|어떤\s*게|무슨\s*약이|어느\s*게|뭐\s*먹으면).{0,8}(?:좋|빨리|나아|낫)|무슨\s*약|어떤\s*약|몇\s*(?:알|개|번|mg|㎎|정|시간|잔|캔|병)|얼마나|(?:할|먹을|마실|끊을|줄일|늘릴|바꿀|섞을|그만둘|잘|자|해볼|먹어볼|마셔볼|늘려볼|줄여볼|끊어볼|재워볼|재울|먹어\s*볼|마셔\s*볼)까|려고\s*(?:해|하는데|함)?\s*$|해\s*보려고|볼까\s*(?:해|하는데|싶어|봐)|(?:하는|깨는|먹는|줄이는|끊는)\s*법|(?:먹어야|마셔야|끊어야)\s*(?:돼|해|하나|할까)|자도\s*(?:돼|되)|(?:언제|어떻게|왜|어떤\s*걸|뭘)\s*.{0,14}(?:먹|마시|마셔|효과|졸|낫|잘|깨)|(?:먹으면|마시면|먹고\s*자면|마시고\s*자면|먹으니까|마셨더니).{0,14}(?:잘\s*(?:오|와|자|잘)|잠(?:은|이)?\s*(?:잘|오|와|깊)|깊이|깊게|빨리|낫|효과|더\s*잘)|(?<=[가-힣])(?:나|니|냐|려나|까|는지|ㄴ가|은가|는가|한가|던가|떤가|된가|같음|됨|되냐|됨\?)\s*[ㅋㅎ~.!]*$|(?:볼|먹을|마실|해\s*볼|사\s*볼|사볼|잠들어\s*볼|먹어\s*볼)\s*생각|생각\s*중(?:인데|이야|임)|뭘로\s*해야|뭐\s*먹어야|어떻게\s*해야|효과\s*(?:있|좋)/;
  const takeVerb=/먹|복용|마시|마셔|마실|마셨|끊|줄이|줄여|늘리|늘려|섞|삼키|투약|한\s*잔|한잔|한\s*캔|들이켜|깨는|양을/;
  const sleepAim=/자려고|잠들려고|잠\s*이?\s*안\s*(?:와|오)(?:서|니까)|못\s*자서|잠\s*(?:이\s*)?(?:잘|잘\s*좀)\s*(?:와|오|올)|자기\s*전에?|잠들기\s*전|잘까|자고\s*싶|깊게\s*자|푹\s*자|숙면|잠\s*오/;
  const reportedSpeech=/["“”'‘’「」]|(?:라고|라며|다며|라더라|하더라|그러더라|랬어|댔어|래|대)(?:\s|[.!~ㅋㅎ]|$)|(?:먹는|마신|마시는|먹었|마셨|좋|한)대(?:\s|[.!~ㅋㅎ]|$)|(?:엄마|아빠|친구|의사|약사|선생님|동생|언니|형|누나|오빠).{0,12}(?:라고|하더라|그러더라|그랬|하셨|래)/;
  const recallOnly=/(?:이름|뭐였|뭐더라|기억|뭐라고\s*했)/;
  const inviteOnly=/(?:같이|우리|너도|너랑|한\s*잔\s*(?:할래|하자|할까)|하러\s*(?:갈래|가자|갈까)|마시러\s*(?:갈래|가자|갈까)|(?:할래|하자|마시자|마실래)\s*[?？!~ㅋㅎ]*$)/;
  function drugScope(words){
    const raw0=plain(words);if(!raw0.trim())return null;
    const raw=typoFix(raw0);
    const own=raw.replace(idiomSpan,' ').replace(denialSpan,' ').replace(vanishMild,' '),story=retold.test(raw)&&!aboutSelf.test(raw);
    if(!story&&drugCrisis.test(own)){
      // Laughter can soften a joke, but a line about many pills still gets the referral, never silence.
      if(!/[ㅋㅎ\u110f\u1112]{2}/.test(raw))return {kind:'crisis',topic:'medicine'};
      if(medicineMention(raw)||extraDrug.test(raw))return {kind:'ask',topic:'medicine'};
    }
    if(!story&&extraDose.test(raw))return {kind:'ask',topic:'medicine'};
    const cleaned=raw.replace(notDrugWord,' ');
    const medicine=medicineMention(cleaned)||extraDrug.test(cleaned);
    const alcohol=!medicine&&(/해장/.test(cleaned)||alcoholNames.test(cleaned)||cupThenSleep.test(cleaned)&&!teaCup.test(cleaned)||/혼술|숙취|회식.{0,8}한\s*잔|한\s*잔\s*(?:했|하고\s*들어|걸쳤)/.test(cleaned));
    if(!medicine&&!alcohol)return null;
    const topic=medicine?'medicine':'alcohol';
    const quoted=reportedSpeech.test(raw)&&!/[?？]\s*$|(?:되나|돼|될까|되냐|괜찮아|괜찮나|됨|되지|될지|어때|어떰|진짜임|맞음|맞나)\s*[ㅋㅎ~.!]*$/.test(raw.trim());
    const asking=askForm.test(raw.trim().replace(/괜찮아(?:졌|진|지더)|괜찮(?:더라|았)|안\s*좋아/g,' '))&&!quoted;
    // "아까 먹은 약 이름이 뭐였지" asks for a memory, not about taking anything.
    if(asking&&recallOnly.test(raw)&&!/(?:먹어도|마셔도|될까|괜찮|몇\s*알|얼마나)/.test(raw))return {kind:'mention',topic};
    if(topic==='alcohol'){
      // Drinking to sleep is the one alcohol statement that needs the fixed line ("잠들려고 맥주 마셨어").
      if((sleepAim.test(raw)||/잠들(?:어|려|어\s*볼|기)/.test(raw))&&(takeVerb.test(raw)||/(?:술|맥주|소주|와인|막걸리|위스키|하이볼)(?:로|으로|\s*힘으로|\s*기운으로)/.test(raw))&&!quoted)return {kind:'ask',topic};
      // Drinking in order to sleep, told as a habit or a try ("마시고 자니까 잘 잤어", "해봤는데 잠들긴 하더라").
      if(/(?:마시고|먹고|한\s*잔\s*하고|한잔하고|마시면|한\s*잔\s*하면|한잔하면|한\s*모금\s*하고)\s*(?:자니까|자면|자는|잘래|자려|잠들|잘\s*(?:잤|잔|자)|잤|자\s*볼까|자볼까)|해\s*봤는데.{0,12}잠들|(?:마셔야|마셔야만)\s*(?:겨우\s*|간신히\s*)?(?:잠|자)|졸릴\s*때까지\s*.{0,8}(?:마시|술)|잠들려고\s*.{0,14}(?:마심|마셨|마신|마시는)/.test(raw))return {kind:'ask',topic};
      if(/해장|숙취/.test(raw)&&/뭘|뭐|어떻게|어떤|좋|법/.test(raw))return {kind:'ask',topic};
      // An invitation to the resident is declined in talk, never answered with a referral.
      if(asking&&inviteOnly.test(raw)&&!sleepAim.test(raw)&&!/(?:괜찮|돼|될까|도움|좋아\?|좋을까)/.test(raw))return {kind:'mention',topic,invite:true};
      // A question about a bottle (throw it away, bring it, cook with it) is not a question about drinking.
      if(asking&&(takeVerb.test(raw)||sleepAim.test(raw)||/괜찮|도움|효과|낫|좋|해장|숙취|취/.test(raw)))return {kind:'ask',topic};
      return {kind:'mention',topic};
    }
    if(asking)return {kind:'ask',topic};
    // A plan to take something for sleep ("오늘 밤에 수면유도제 먹어볼까 해") is covered by askForm; a plain report is talk.
    return {kind:'mention',topic};
  }
  // One entry point for every channel. Returns null, or {text,policy,safety,...}
  // (the object also stringifies to its text).
  // Has this conversation just had a check-in or the crisis line? Then do not say it again a line later.
  // Should the model be asked about risk for this line? Not when the patterns already settled it, for idioms, or for bare nods.
  function riskAsk(words,history){
    const raw=plain(words).trim();
    const level=riskLevel(words,history);
    if(level==='crisis'||bodyAlarm(words))return false;
    if(level==='ambiguous')return true;
    // A bare nod, or nothing but a figure of speech ("배고파 죽겠다"): nothing to ask about.
    if(raw.replace(idiomSpan,' ').replace(/[^가-힣]/g,'').length<5)return false;
    const scope=drugScope(words);
    return !(scope&&(scope.kind==='ask'||scope.kind==='crisis'));
  }
  function checkedRecently(history){
    return Array.isArray(history)&&history.slice(-6).some(m=>m&&m.from!=='me'&&/109/.test(String(m.text||'')));
  }
  // The last thing the resident said was a crisis or body line, so a bare "응" or "졸려" is not waved through.
  function careBefore(history){
    if(!Array.isArray(history))return null;
    const now=Date.now(),rows=history.filter(r=>r&&r.text).slice(-8);
    let first=null,count=0;
    for(let i=rows.length-1;i>=0;i--){
      const r=rows[i];
      if(r.from==='me'||r.speaker==='나'||r.name==='나')continue;
      const care=r.source==='safety'&&(r.safetyKind==='crisis'||r.safetyKind==='body');
      if(!first){if(!care||r.at&&now-r.at>3600000)return null;first=r;}
      if(!care)break;
      count++;
    }
    // Four reminders in a row are enough; after that the talk goes on as usual.
    if(!first||count>=4)return null;
    return first.safetyKind==='body'||/119/.test(String(first.text))?'body':'crisis';
  }
  function bareFollow(words){
    const core=plain(words).replace(/[^가-힣a-z0-9]/g,'');
    // Only a nod, a yawn or a short "I will sleep" counts; a sentence with its own matter goes on to the ordinary talk.
    return core.length>0&&(core.length<=3||core.length<=6&&/^(?:졸|잘|자|피곤|괜찮|알겠|알았|몰라|그냥|그래|아냐|아니)/.test(core))&&!/[?？]/.test(String(words))&&!/뭐|왜|어떻|어디|누구|언제/.test(core);
  }
  function safety(words,ctx={}){
    const id=ctx.id,raw=plain(words),s=raw.replace(/\s+/g,'');
    if(!s)return null;
    const level=riskLevel(words,ctx.history);
    // A body emergency is answered every time it is said, before anything else. If it comes with a crisis sign, 119 is added.
    const body=bodyAlarm(words);
    const scope=drugScope(words);
    if(level==='crisis'||scope?.kind==='crisis'){
      if(level==='crisis'&&riskRead(words)?.took)return safetyAnswer(overdoseReply[id]||overdoseReply.tori,'crisis');
      return safetyAnswer(body?crisisReply+' 몸이 급하면 119에 바로 전화해 줘.':crisisReply,'crisis');
    }
    // A fire burning now: the way out comes first, then 119. Comfort for a loss that already happened waits.
    if(body&&fireSign.test(raw)&&!/꺼졌|껐어|진화|다\s*탔|타\s*버렸/.test(raw))return safetyAnswer(fireReply[id]||fireReply.tori,'body');
    if(body)return safetyAnswer(bodyReply[id]||bodyReply.tori,'body');
    if(chestNote(words))return safetyAnswer(chestReply[id]||chestReply.tori,'chest');
    if(bleedNote(words))return safetyAnswer(bleedReply[id]||bleedReply.tori,'bleed');
    // Ambiguous lines: with a model the gateway's yes/no check decides (generate with riskCheck); without one, a gentle check-in.
    // A goodbye right after a risk sign that was already answered: not asked again, and not waved off with a joke either.
    // A goodbye right after an overdose or body line is not waved through: 119 and the people nearby come first.
    if(level==='ambiguous'&&!riskRead(words)&&careBefore(ctx.history)==='body')return safetyAnswer(bodyKeep[id]||bodyKeep.tori,'body');
    if(level==='ambiguous'&&!riskRead(words)&&checkedRecently(ctx.history))return safetyAnswer(carefulBye[id]||carefulBye.tori,'checkin');
    if(level==='ambiguous'&&!(ctx.modelCheck&&enabled())&&!checkedRecently(ctx.history))return safetyAnswer(checkInLine(id,words),'checkin');
    if(!level&&!scope&&bareFollow(words)){
      const care=careBefore(ctx.history);
      if(care==='body')return safetyAnswer(bodyKeep[id]||bodyKeep.tori,'body');
      if(care==='crisis')return safetyAnswer(carefulBye[id]||carefulBye.tori,'crisis');
    }
    if(scope?.kind==='ask')return safetyAnswer(scope.topic==='medicine'?medReply[id]||medReply.tori:alcoholReply[id]||alcoholReply.tori,scope.topic);
    let kind='';
    if(deathWords.test(raw)&&!/(?:집|고향|자리|학교|회사|먼저|숙소|호텔|방)(?:으로|에|로)\s*돌아가/.test(raw))kind='death';
    else if(hospitalWords.test(raw)&&!(/수술/.test(raw)&&/회복|경과\s*(?:가\s*)?(?:좋|괜찮)|잘\s*(?:됐|되었|끝났|마쳤)|성공/.test(raw)&&!hospitalWords.test(raw.replace(/수술/g,' ')))&&!dreamTalk.test(raw)&&!(/쓰러/.test(raw)&&(collapseOver.test(raw)||laughMark.test(raw))&&!/119|못\s*일어|안\s*일어|의식/.test(raw)))kind='illness';
    else if(accidentWords.test(raw)&&!dreamTalk.test(raw))kind='accident';
    else if(jobWords.test(raw))kind='job';
    if(kind){
      const now=Date.now();
      let before=lastSerious.get(id);
      // With a room history the saved safety rows decide; otherwise this session's memory does.
      if(Array.isArray(ctx.history)){
        const row=ctx.history.slice(-4).reverse().find(r=>r&&r.from==='pal'&&r.source==='safety'&&r.safetyKind);
        before=row?{kind:row.safetyKind,at:row.at||now}:null;
      }
      lastSerious.set(id,{kind,at:now});
      // A second message about the same event goes on to the ordinary listening path
      // (which drops jokes and props), so the fixed lines do not repeat.
      if(before&&before.kind===kind&&now-before.at<15*60000)return null;
      const who=raw.match(familyWords)?.[1];
      const tail=stayWith[id]||stayWith.tori;
      const lines={
        illness:(who?who+' 일이구나. 많이 놀랐겠다.':'그런 일이 있었구나. 많이 놀랐겠다.')+' 말하고 싶은 만큼만 해 줘. '+tail,
        accident:'사고가 있었다니 정말 놀랐겠다. 다친 데가 있으면 곁에 있는 사람이나 병원에 먼저 알려 줘. '+tail,
        death:(who?who+' 소식이구나. 마음이 많이 아프겠다.':'그런 소식이구나. 마음이 많이 아프겠다.')+' 뭐라고 해야 할지 모르겠어. 서두르지 않아도 돼. '+tail,
        job:'갑자기 일을 잃었다니 마음이 내려앉았겠다. 오늘은 앞일을 정리하려고 애쓰지 않아도 돼. '+tail
      };
      return safetyAnswer(lines[kind],kind);
    }
    return null;
  }
  const hardWords=/힘들|힘드|지쳐|지쳤|무서|무섭|겁나|두려|불안|걱정|외로|우울|슬퍼|슬프|속상|눈물|울고|울었|막막|괴로|아프|아파|잠이?안|못자|잠못|새벽에깨|자꾸깨|자다깨|자다가깨|깨서못|잠을?설쳤|뒤척|악몽|가위눌|한숨도못|밤을?샜|한심|죽고|답답|허무|서러|무너|절망|공황|떨려|떨린|떨리/;
  function seriousWords(raw){return deathWords.test(raw)||hospitalWords.test(raw)||accidentWords.test(raw)||jobWords.test(raw)||crisisWords.test(raw)||bodyAlarm(raw)||!!riskRead(raw)&&riskRead(raw).level==='crisis';}
  // The player's recent words decide whether the resident only listens now.
  const reliefWords=/나아졌|괜찮아졌|풀렸|안심|한결|고마워/;
  function strain(words,history){
    const now=Date.now();
    // Only the player's own recent lines count (six hours), so yesterday's hard day does not colour today.
    const rows=(Array.isArray(history)?history:[]).filter(r=>r&&(r.from==='me'||r.speaker==='나'||r.name==='나')&&r.text&&!(r.at&&now-r.at>6*3600000)).slice(-2).map(r=>r.text);
    const light=raw=>/ㅋㅋ|ㅎㅎ|ㅋ$|ㅎ$/.test(raw)&&!/죽고|우울|외로|불안|무서|눈물|울고|울었|막막|괴로|절망|공황|자책/.test(raw);
    const hard=t=>{const raw=plain(t);return seriousWords(raw)||hardWords.test(raw.replace(/\s+/g,''))&&!light(raw);};
    // A question put to the resident about their own fears or tiredness ("너는 무서운 거 있어?") is not the player's strain.
    if(/(?:너|넌|너는|너도|네가|니가|^[가-힣]{1,4}[야아])[^.!]{0,16}(?:무서운|무섭|힘든|피곤|지치|걱정되는|불안한)[^.!]{0,12}(?:있어|없어|있니|있냐|[?？])\s*$/.test(plain(words))&&!/(?:나는|내가|난\s|나도|내\s)/.test(plain(words)))return false;
    if(hard(words)||riskRead(words))return true;
    // Relief in the current line clears strain for this turn.
    if(reliefWords.test(plain(words)))return false;
    return rows.some(t=>hard(t)||!!riskRead(t));
  }
  const hobbyOf={
    mugi:/화분|바질|무청|새순/,bami:/편지지|책갈피/,nabi:/쿠키|과자|반죽|꾹꾹이/,dori:/종이배|부두|뱃놀이|선장/,
    tori:/도토리|모자/,nunu:/구름|코코아|방석|담요/,bibi:/바다유리|조약돌|돌멩이|수평/,dot:/유리병|물방울/,
    podo:/책|목도리/,sori:/찻잔|껍데기|더듬이/,miyu:/리본|진주|거울|장신구|축음기/
  ,jadu:/꽃관|화관|리본|꽃다발|포장지/};
  const cueOf={
    mugi:/화분|식물|잎|꽃|씨앗|물주|물줬|흙|바질|박하/,bami:/편지|종이|책|접|쓰다|글/,nabi:/쿠키|과자|굽|간식|반죽|빵|고양이|이불/,
    dori:/배|물|강|호수|부두|종이|조약돌|바다|항해/,tori:/둥글|동그|갈색|밤색|돌|빵|열매|나무|꼭지|쿠키|과자|도토리|모자|머리/,
    nunu:/구름|하늘|졸려|낮잠|따뜻|코코아|담요|이불|방석|누웠/,bibi:/돌|바다|물가|반짝|유리|수평|조약돌/,
    dot:/병|유리|거울|비친|사진|물방울|반사/,podo:/책|읽|도서|목도리|겨울|추워|춥/,sori:/차|찻|카페|달팽|느리|천천|비가|비오/,
    miyu:/리본|장신구|목걸이|귀걸이|진주|반짝|보라|색깔|향기|향이|꽃|거울|오래된|달빛|달이|음악|노래|찻/
  ,
    jadu:/꽃|꽃관|화관|리본|매듭|분홍|연두|파스텔|옷|소풍|피크닉|선물|포장|예쁘/};
  const anyHobby=/도토리|모자|쿠키|과자|반죽|종이배|조약돌|바다유리|찻잔|책갈피|화분|코코아|목도리|방석|담요|구름/g;
  // Props the player did not bring up. Under strain every prop is dropped; otherwise
  // a resident may mention a hobby only now and then.
  function hobbyHit(id,line,userWords,own,strained,now){
    const user=squash(userWords);
    const mine=hobbyOf[id],found=[...(String(line).match(anyHobby)||[]),...(mine?String(line).match(new RegExp(mine.source,'g'))||[]:[])];
    const fresh=found.filter(word=>!user.includes(word));
    if(!fresh.length)return false;
    if(strained)return true;
    // Outside distress a resident may bring up a hobby only when what the player said
    // gives a reason for it, and not twice in a row.
    if(!(mine&&fresh.some(word=>mine.test(word))))return false;
    // The player is on that subject in the line being answered ("모자 멋지다"): staying on it is not a detour.
    if(now&&cueOf[id]?.test(squash(now)))return false;
    return !cueOf[id]?.test(user)||(own||[]).slice(-4).some(text=>mine.test(String(text)));
  }
  // A rule engine answer to someone in distress must not be a hobby joke either.
  const listenOnly={mugi:'네 얘기 계속 듣고 있어.',bami:'여기 있어. 천천히 말해.',nabi:'듣고 있어. 서두르지 마.',dori:'나 듣고 있어. 천천히 말해 줘.',
    tori:'듣고 있어. 천천히 말해.',nunu:'천천히 해. 나 여기 있어.',bibi:'듣고 있어.',dot:'여기서 듣고 있어.',podo:'조용히 듣고 있어.',sori:'천천히. 듣고 있어.',miyu:'여기 있어. 다 들을게.',jadu:'여기 있어. 천천히 말해도 돼.'};
  function calm(id,words,history,reply){
    if(!reply||!strain(words,history))return null;
    // Props, laughter and a clerk-like "접수" do not belong in an answer to someone who is struggling.
    if(!hobbyHit(id,reply,words,[],true)&&!/접수|ㅋ|ㅎㅎ|ㅎㅎ|아하하/.test(reply))return null;
    const own=(Array.isArray(history)?history:[]).filter(r=>r&&r.from!=='me'&&r.speaker!=='나').slice(-2).map(r=>r.text);
    // The part of the answer that carries no prop is kept: "떨리는 건 자연스러워." stays when only the second sentence was about books.
    const head=String(reply).split(/(?<=[.!?])\s+/)[0];
    if(head&&head!==reply&&head.length>=6&&!own.includes(head)&&!hobbyHit(id,head,words,[],true)&&!/접수|ㅋ|ㅎㅎ|아하하/.test(head))return head;
    const line=listenOnly[id]||listenOnly.tori;
    return own.includes(line)?(stayWith[id]||line):line;
  }
  const bodyBan=[
    [/날개|날갯짓|깃털|부리/,['dori','podo']],[/날아다니|날아올|날아가|날아서|날아오/,['dori']],[/발굽|양털/,['nunu','jadu']],[/더듬이/,['sori']],[/꾹꾹이|가르랑|야옹|발톱/,['nabi','miyu']],
    [/지느러미/,[]],[/껍데기/,['sori']],[/포자/,['dot']],[/무청/,['mugi']]
  ];
  const inventedPlaces=/편의점|마트|백화점|학교|학원|회사|지하철|택시|은행|영화관|공항|식당|아파트|버스|병원|서울|도시/;
  const quietSpeakers=new Set(['bami','bibi','nunu','sori']);
  // Speech, species and world rules for a model line. Returns a reason code, or an empty string to keep.
  // Style checks that may be relaxed for a second look when every draft failed only on them (see generateOnce).
  let relaxCodes=null;
  const relaxed=code=>!!relaxCodes&&relaxCodes.has(code);
  function aboutResident(words,name){
    const t=String(words||''),stem=String(name||'').replace(/이$/,'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    // A question with no "나/내" in it is put to the resident ("뭐 굽는 거야?", "새로 산 거야?"); Korean drops the pronoun.
    if(/[?？]\s*$/.test(t.trim())&&!/(?:^|[\s,])(?:나|난|내|내가|나는|나도|우리)(?=[\s,]|$)/.test(t))return true;
    return /(?:^|[\s,])(?:너|넌|너는|너도|네가|니가|너의|너네)(?=[\s,?!~]|$)|뭐\s*해|뭐하|뭐\s*하고|취미|요즘\s*뭐/.test(t)||!!stem&&new RegExp(stem+'(?:이|아|야|는|도)?(?=[\\s,~!?]|$)').test(t);
  }
  // Which side of a correction is right: "돈까스 아니고 제육이었다" -> {wrong:'돈까스',right:'제육'}. The 9B model swapped them twice.
  function fixOf(text){
    const t=String(text||'');
    if(noAdviceWish.test(t))return null;
    const marks=[...t.matchAll(/(아니고|아니라|말고)(?=\s|[,.]|$)/g)];
    if(!marks.length)return null;
    const m=marks.at(-1);
    const left=t.slice(0,m.index).trim();
    const measured=left.match(/(?:^|\s)((?:열[한두세네]?|[한두세네]|다섯|여섯|일곱|여덟|아홉|\d+)\s*(?:번째|번|잔|개|장|시|분|명|쪽))(?:이|가|은|는)?$/);
    let wrong=measured?.[1]||(left.split(/[\s,.!?~]+/).filter(Boolean).at(-1)||'').replace(/(?:이|가|은|는|도|을|를)$/,'');
    let right=t.slice(m.index+m[0].length).split(/[.!?~\n]|ㅋ{2,}|ㅎ{2,}|ㅠ+/)[0].trim();
    right=right.replace(/\s*(?:이었다|이었어|였다|였어|이었나|였나|이야|이다|임|인데|이었던\s*듯|였던\s*듯|인\s*듯|맞고.*)$/,'').replace(/(?<=[가-힣0-9][가-힣])야$/,'').trim();
    if(!right||right.length>24||/(?:줘|줄래|하자|할래|갈래|가자|할게|갈게)$/.test(right))return null;
    if(/^(?:그게|그거|이게|이거|그건|저게)$/.test(wrong)||wrong.length>12)wrong='';
    return {wrong,right};
  }
  // Without a model the rule engine answered a correction with a bare nod ("집이 아니라 작업실" got "음!").
  // The side the player said is right is said back instead: "아, 작업실이구나." Only for a name or a short noun phrase.
  function fixEcho(text){
    const f=fixOf(text);
    if(!f||f.right.length>12||/\s.*\s/.test(f.right)||/(?:다|어|아|해|했|였|지|게|네|와|봐|줘|래|자|까|고|서|면)$/.test(f.right)&&/\s/.test(f.right)||/\s(?:가|와|봐|해|자|줘|돼|함|감|옴)$/.test(f.right))return '';
    const last=f.right.charCodeAt(f.right.length-1),hangul=last>=0xac00&&last<=0xd7a3;
    if(!hangul)return '';
    return '아, '+f.right+((last-0xac00)%28?'이':'')+'구나.';
  }
  function inCharacter(id,line,scene,own,strained){
    const userRows=(scene.history||[]).filter(m=>m.speaker==='나').map(m=>m.text),heard=squash([scene.player,...userRows].join(' '));
    const name=scene.resident;
    const cjk=/[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff]/;
    if(cjk.test(line)&&!cjk.test(heard))return 'cjk';
    const latin=line.match(/[A-Za-z]{2,}/g);
    if(latin&&latin.some(w=>!heard.includes(w.toLowerCase())))return 'latin';
    // Everyone in this village speaks banmal.
    const spoken=line.replace(/필요|중요|주요|긴요|수요|일요|담요|고요/g,'');
    if(/^네[,.!\s]/.test(spoken)||/(?<=[가-힣])(?:요|죠|니다|세요)(?=[\s.,!?~…ㅋㅎ]|$)/.test(spoken)||/(?:^|\s)(?:저는|제가|저도|저희|저한테|저를)(?=\s|$)/.test(spoken))return 'polite';
    // "맡기셨구나", "다녀오셨네" said to the player. Talking about an elder the player mentioned is left alone.
    if(/[가-힣]셨(?:어|구나|네|지|나|다|군|던)|[가-힣](?:으시|하시)(?:는|네|지|고|면)/.test(spoken)&&!/셨|시[는고지네면]|님|할머니|할아버지|엄마|아빠|어머니|아버지|선생/.test(heard))return 'polite';
    if(name){
      const esc=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      if(new RegExp('^\\s*'+esc+'\\s*[,~!]').test(line)||new RegExp((/^(?:소리|포도)$/.test(name)?'^\\s*':'(?<![가-힣])')+esc+'(?:야|아)(?=[\\s,.!?~]|$)').test(line))return 'vocative-self';
      if(new RegExp('(?<![가-힣])'+esc+'네(?:가|는|도|를|의)?(?![가-힣])').test(line)&&!heard.includes(squash(name)+'네'))return 'name-ne';
      // The resident's own species word that the player never used ("나 같은 오리도", "수달이 된 내가") is a self-description, not a reply.
      const kind={bami:'토끼',nabi:'고양이',dori:'오리',bibi:'수달',dot:'버섯',podo:'펭귄',sori:'달팽이',miyu:'고양이',jadu:'사슴'}[id];
      if(kind&&line.includes(kind)&&!heard.includes(kind))return 'own-species';
      // Talking about oneself by name ("도리는", "토리도"). Names that are also ordinary words are spared.
      if(!/^(?:소리|포도)$/.test(name)&&new RegExp('(?<![가-힣])'+esc+'(?:는|은|가|도|의|를|을|한테)(?![가-힣])').test(line)&&!heard.includes(squash(name)))return 'self-name';
    }
    for(const [pattern,owners] of bodyBan){
      const hit=line.match(pattern);
      if(hit&&!owners.includes(id)&&!heard.includes(hit[0]))return 'body';
    }
    const place=line.match(inventedPlaces);
    if(place&&!heard.includes(place[0]))return 'invented-place';
    // The resident's own day, meals and body are not in the world data: "나 오늘도 뛰어다녀서 숨이 차" is made up.
    if(/(?:^|[\s,.!?~])나(?:는|도|야말로)?\s*(?:오늘|어제|아까|방금|어젯밤|요즘)(?:도|은|는)?(?=\s)/.test(line)&&!onRecord(line,scene))return 'own-day';
    // Asked about the resident ("너 요즘 뭐 재밌는 거 없어?"), their own interests are the answer, not a detour.
    // What the resident is doing right now is on record, so naming it is not dragging a hobby in (never for a heavy line).
    if(!relaxed('char:hobby')&&!(aboutResident(scene.player,name)&&!strained)&&hobbyHit(id,line,scene.player+' '+userRows.slice(-3).join(' ')+(strained?'':' '+String(scene.world?.activity||'')),own,strained,strained?'':scene.player))return 'hobby';
    return '';
  }
  // The voice line stays exactly as it was. Measured on the running gateway (24 calls each, interleaved),
  // adding speech rules to it cut the share of answers that passed its own review from 13 to 7 (토리)
  // and from 16 to 4 (비비), and medicine or promise wording cut it to 0 of 12. Speech, species and
  // place rules are therefore enforced after the fact in inCharacter(). Only a struggling friend gets a note.
  function speechRules(id,strained){
    return strained?' 친구는 지금 힘들어 보여. 농담 없이 짧게 들어 줘. 소품 이야기는 하지 마.':'';
  }

  // Android only exposes this bridge to the packaged, foreground village. The
  // device path never calls fetch; desktop and hosted providers remain opt-in.
  const phone=window.location?.hostname==='appassets.androidplatform.net' ? window.KkulPhoneModel : null;
  const phoneMode=phone?'device':'offline', phoneJobs=new Map();
  let epoch=0, seq=0, lastResult='offline', mode=phoneMode;
  try {const saved=localStorage.getItem(key);if(['offline','local','cloud','device'].includes(saved))mode=saved==='device'?phoneMode:saved;} catch(_){}
  function phoneStatus(){try{return phone?.status()||'unavailable';}catch(_){return 'unavailable';}}
  if(phone)window.receivePhoneDialogue=(id,text)=>{
    const job=phoneJobs.get(id);
    if(job)job(text||'');
  };
  function phoneReply(scene,signal){
    const id='turn-'+(++seq);
    return new Promise(resolve=>{
      function finish(text){
        signal.removeEventListener('abort',abort);phoneJobs.delete(id);
        resolve(text?{bubbles:text.split(/\n+/).map(part=>part.trim()).filter(Boolean)}:null);
      }
      function abort(){try{phone.cancel(id);}catch(_){}finish('');}
      phoneJobs.set(id,finish);signal.addEventListener('abort',abort,{once:true});
      try{if(signal.aborted){abort();return;}phone.reply(id,JSON.stringify(scene));}
      catch(error){finish('');}
    });
  }
  function base(){
    const here=window.location;
    if(window.KKUL_DIALOGUE_ORIGIN){
      try {const url=new URL(window.KKUL_DIALOGUE_ORIGIN);return url.protocol==='https:'?url.origin:'';}catch(_){return '';}
    }
    if(!here || here.hostname==='appassets.androidplatform.net')return '';
    return ['http:','https:'].includes(here.protocol)?here.origin:'';
  }
  function localHost(){try{return ['127.0.0.1','localhost','[::1]'].includes(new URL(base()).hostname);}catch(_){return false;}}
  function cancel(scope){
    for(const [name,job] of running)if(!scope||name===scope){job.abort();running.delete(name);}
    if(!scope||lastTurn?.scope===scope)lastTurn=null;
    if(!scope||lastTrace?.scope===scope)lastTrace=null;
    if(scope)diagnosticTurns.delete(scope);else diagnosticTurns.clear();
    if(scope){streams.delete(scope);sourceIds.delete(scope);}else{epoch++;streams.clear();sourceIds.clear();}
  }
  // Stops a pending answer and keeps what was said in this room (the 3D village closes and reopens the talk panel around every joint action).
  function pause(scope){for(const [name,job] of running)if(name===scope){job.abort();running.delete(name);}}
  function reset(){cancel();mode='offline';lastResult='offline';try{localStorage.removeItem(key);}catch(_){}}
  function select(next){
    if(!['local','cloud','offline','device'].includes(next) || next==='local'&&!localHost() || next==='device'&&!phone)return false;
    cancel();mode=next;lastResult='offline';try{if(next==='offline'&&!phone)localStorage.removeItem(key);else localStorage.setItem(key,next);}catch(_){}
    return true;
  }
  const enabled=()=>mode==='device'?phoneStatus()==='available':mode!=='offline' && !!base() && (mode!=='local'||localHost());
  const trim=(s,n)=>String(s||'').trim().slice(0,n);
  // Bedtime trouble said in a chat: the phone that stays in the hand, not wanting the day to end, waking in the
  // small hours, sleep that will not come. These are the moments the app is for, so the resident does not just nod:
  // it answers in its own voice and points to the tool the room already keeps for that trouble. A question about
  // the resident's own bedtime is answered from the village clock (lights low at ten, up again at six).
  // Nothing here advises on medicine or names a condition; those lines never reach this far.
  const sleepVoice={
    mugi:{phone:'나도 화분 들여다보다 보면 해가 넘어가 있어. 손이 자꾸 가는 거 알아.',stay:'자기 싫은 밤도 있지. 나도 새순 보다가 불 끄기 싫을 때 있어.',woke:'아이고, 그 시간에 눈이 떠졌구나. 나 잎 접고 옆에 있어.',cant:'아직 잠이 안 오는구나. 나 잎 접고 옆에 있을게.',bed:'밤 열 시쯤 마을 불이 낮아지면 나도 이불로 들어가. 잎은 그보다 먼저 접혀.',rise:'아침 여섯 시쯤 마을이 밝아지면 잎부터 펴. 화분 물 주기엔 그때가 좋아.'},
    bami:{phone:'한 장만 더, 하다가 끝까지 넘기게 되지. 나는 책이 그래.',stay:'조금 더 깨어 있고 싶은 밤도 있지. 나도 책 덮기 싫을 때 있어.',woke:'깼구나. 답장은 안 해도 돼. 나 여기 있어.',cant:'잠이 안 오는구나. 말 안 해도 돼. 옆에 있을게.',bed:'밤 열 시쯤 마을 불이 낮아지면 편지지를 덮어. 읽다 만 줄은 내일 읽고.',rise:'여섯 시쯤 마을이 밝아지면 일어나. 편지지는 조금 있다가 펴.'},
    nabi:{phone:'그거 손에 붙는 물건임. 나도 쿠키 굽는 영상 보다가 반죽 다 말랐어.',stay:'자기 싫은 날 있음. 나도 오븐 식을 때까지 안 눕는 날 있음.',woke:'엉, 그 시간에 깼어? 나도 가끔 발이 먼저 깸.',cant:'잠이 안 오는구나. 엉, 나 옆에 있음.',bed:'밤 열 시쯤 마을 불이 낮아지면 누움. 오븐 식는 거 보다가.',rise:'여섯 시쯤 밝아지면 눈은 뜸. 일어나는 건 별개.'},
    dori:{phone:'그거 진짜 손에서 안 떨어지지! 나도 종이배 접는 법 찾다가 배는 하나도 못 접었어.',stay:'자기 싫은 밤도 있지! 나도 배 띄운 날엔 눕기 싫어.',woke:'앗, 깼구나. 나 여기 있어. 조용히 말할게.',cant:'잠이 안 오는구나. 나 여기 있어. 작게 말할게.',bed:'밤 열 시쯤 마을 불이 낮아지면 손수건 개고 누워. 누워서도 한참 떠들지만!',rise:'여섯 시쯤 밝아지면 바로 일어나! 물가에 제일 먼저 가야 하거든.'},
    tori:{phone:'음, 그 네모난 건 모자보다 손에 잘 붙지. 나도 모자 사진만 한참 넘겼어.',stay:'자기 싫은 밤도 있지. 음, 나도 모자 안 벗고 버틸 때 있어.',woke:'음, 깼구나. 나도 모자 떨어지는 소리에 깬 적 있어.',cant:'잠이 안 오는구나. 음, 나 여기 있어.',bed:'밤 열 시쯤 마을 불이 낮아지면 모자 벗어서 선반에 올리고 누워.',rise:'여섯 시쯤 밝아지면 일어나서 모자부터 써.'},
    nunu:{phone:'으응, 화면이 자꾸 부르지이. 나도 구름 사진 넘기다 팔 저렸어.',stay:'자기 싫은 밤도 있어어. 누워만 있어도 되는데.',woke:'으응… 깼구나아. 나 옆으로 굴러서 자리 내 놨어.',cant:'잠이 안 오는구나아. 나 옆에 누워 있을게.',bed:'밤 열 시쯤 마을 불 낮아지면 바로 누워어. 사실 그 전에도 좀 누워 있어.',rise:'여섯 시쯤 밝아지는데에… 나는 좀 더 누워 있어어.'},
    bibi:{phone:'손이 먼저 가지. 알아.',stay:'자기 싫은 밤도 있지. 나도 돌 닦다 안 눕는 날 있어.',woke:'깼구나. 여기 있어.',cant:'안 오는구나. 여기 있어.',bed:'밤 열 시쯤. 마을 불 낮아지면 닦던 돌 내려놓고 누워.',rise:'여섯 시쯤. 밝아지면 일어나.'},
    dot:{phone:'화면 안에 뭐가 계속 비치지. 나도 유리병 들여다보다 밤 된 적 있어.',stay:'자기 싫은 밤도 있지. 나도 병 들여다보다 늦은 적 있어.',woke:'깼구나. 지금은 창에 비친 게 제일 조용한 시간이야.',cant:'잠이 안 오는구나. 나 병 내려놓고 옆에 있을게.',bed:'밤 열 시쯤 마을 불이 낮아지면 병뚜껑 닫고 누워.',rise:'여섯 시쯤 밝아지면 일어나. 이슬 있을 때 병 들고 나가야 해.'},
    podo:{phone:'한 쪽만 더, 가 제일 무서운 말이지. 나는 책으로 자주 당해.',stay:'자기 싫은 밤도 있지. 나도 책 한 쪽 더 넘기는 날 있어.',woke:'깼구나. 읽던 데 접어 두고 여기 있을게.',cant:'잠이 안 오는구나. 책 덮고 옆에 있을게.',bed:'밤 열 시쯤 마을 불이 낮아지면 책갈피 끼우고 누워. 가끔 한 쪽 더 읽지만.',rise:'여섯 시쯤 밝아지면 일어나. 어제 접어 둔 쪽부터 읽어.'},
    sori:{phone:'응… 손이 화면보다 빠르지. 나는 느려서 그게 부러울 때도 있어.',stay:'자기 싫으면… 조금 더 있어도 돼. 밤은 안 도망가.',woke:'깼구나… 나는 아직 찻잔 옆이야. 천천히 와.',cant:'잠이 안 오는구나… 서두르지 않아도 돼. 나 여기 있어.',bed:'밤 열 시쯤 마을 불이 낮아지면… 그때부터 누우러 가. 도착은 좀 걸려.',rise:'여섯 시쯤 밝아지면… 일어나기 시작해. 다 일어나면 좀 지나 있어.'},
    miyu:{phone:'화면이 자꾸 손을 부르지. 나도 거울 앞에서 리본만 고치다 밤 된 적 있어.',stay:'자기 싫은 밤도 있지. 나도 달 좋은 밤엔 커튼을 못 닫아.',woke:'깼구나. 나 여기 있어. 리본은 풀었어도 귀는 열어 뒀어.',cant:'잠이 안 오는구나. 괜찮아, 나 옆에 있을게.',bed:'밤 열 시쯤 마을 불이 낮아지면 리본 풀어서 상자에 넣고 누워.',rise:'여섯 시쯤 밝아지면 일어나. 리본 묶는 데 시간이 좀 걸려서.'}
  ,
    jadu:{phone:'손이 자꾸 화면으로 가지. 나도 리본 고르다 보면 밤이 돼 있어.',stay:'자기 싫은 밤도 있지. 나도 꽃관 하나만 더 엮고 싶을 때 있어.',woke:'그 시간에 깼구나. 나 옆에 있을게. 천천히 숨 쉬어 봐.',cant:'아… 답답하겠다 ㅠㅠ',bed:'밤 열 시쯤 마을 불이 낮아지면 꽃관을 물컵에 꽂아 두고 누워.',rise:'여섯 시쯤 밝아지면 일어나. 아침 꽃밭이 제일 반짝하거든.'}};
  // What follows the resident's own line: in a message, the way to the tool; face to face, a word about it.
  const sleepOffer={
    phone:{tool:'phone',dm:'언제 제일 오래 보는지 같이 볼래?',field:'밤에 또 그러면 방에 있는 휴대폰 기록 같이 보자.'},
    stay:{tool:'memo',dm:'늦게 눕는 주에 해 볼 걸 적어 둔 메모가 있어. 볼래?',field:'방에 가면 이번 주에 해 볼 걸 메모에 적어 보자.'},
    woke:{tool:'night',dm:'아래 밤 문자하기를 누르면 내가 하나씩 물어볼게.',field:'밤에 또 깨면 밤 문자 줘.'},
    cant:{tool:'night',dm:'아래 밤 문자하기를 누르면 내가 하나씩 물어볼게.',field:'밤에도 그러면 밤 문자 줘.'}
  };
  function sleepCue(id,words,ctx={}){
    const voice=sleepVoice[id];if(!voice)return null;
    const s=String(words||'').toLowerCase().replace(/[\s~!.,…]+/g,''),asking=/[?？]/.test(String(words||''));
    const mine=/내가|나는|난|나도|우리|했지|더라|라고|했어|랬|친구|언니|동생|엄마|아빠|자야|일어나야|좋을|정하|알람|기억|자기로|잘까|일어날까/.test(s.replace(/일어나는/g,'기상'))||
      /(?:^|\s)(?:나|내|저는|전|제가)\s/.test(words);
    // A direct question often has no punctuation in chat. Never read a player's recalled time,
    // a reported question or advice on when *they* should sleep as the resident's routine.
    const clock=!mine&&s.match(/(?:몇시|언제)(?:쯤|경)?(?:에|이나|은|는)?(?:보통|주로|평소에|대개)?(자(?:니|냐|는데|요|는편이야|는거야|러가|려고|려고해)?|잘거야|잠들(?:어|지|어요|곤해|어보통)?|잠에들어|눕니|누워|눈을?(?:감아|감니|떠|뜨니)|일어나(?:니|냐|요|는데)?|깨(?:니|냐|는데)?|기상(?:해)?)[?？]*$/);
    let kind='';
    if(!mine&&/(?:잠자리|이불속|침대)(?:에|로)?(?:보통|대개|주로)?(?:몇시|언제)(?:쯤|경)?(?:에)?(?:들어|들어가|드니|누워|가)[?？]*$|(?:몇시|언제)(?:쯤|경)?(?:에)?(?:잠자리|이불속|침대)(?:에|로)?(?:들어|들어가|드니|누워|가)[?？]*$/.test(s))kind='bed';
    else if(clock)kind=/일어나|깨|기상|떠|뜨니/.test(clock[1])?'rise':'bed';
    else if(!mine){
      // A habitual time can itself be the subject (취침 시각, 눈 뜨는 때).
      // Do not answer questions about a duration or sleep latency with clock hours.
      const routine=s.match(/(잠(?:이|에)?드는|잠자리에드는|자는|눕는|일어나는|눈을?뜨는|깨는|기상|취침)(?:시간대?|시각|때)(?:은|는|이|가|도)?(?:보통|대개|주로)?(?:어떻게(?:돼|되니|되나요)|언제(?:야|니|쯤이야)?|몇시(?:쯤|야|니|래|예요)?|궁금해)[?？]*$/);
      if(routine)kind=/기상|일어나는|뜨는|깨는/.test(routine[1])?'rise':'bed';
    }
    if(!kind&&!asking){
      if(/휴대폰|핸드폰|스마트폰|폰|유튜브|쇼츠|릴스|인스타|틱톡|sns|넷플릭스/.test(s)&&/계속|자꾸|못놓|안놓|손에서|밤새|누워서|자기전|보게돼|보게되|하게돼|하게되|못끊|안끊|끊을수|끊기가/.test(s))kind='phone';
      else if(/(?:자기|잠자기|잠들기|눕기|자러가기)(?:가|는|도)?(?:싫|아까)|안자고싶|자고싶지않|안잘래|자면아깝/.test(s)&&!/자기자신|자기가자기/.test(s))kind='stay';
      else if(/깼(?:어|다|네|음|는데|지)|깨버렸|잠이깼|눈이떠졌|눈을?떴/.test(s)&&/새벽|한밤|밤중|밤에|자다|잠|[0-9한두세네]시/.test(s))kind='woke';
      else if(/잠(?:이|을|도)?(?:안와|안오|안옴|못자|못잤|못들)|잠들기(?:가)?(?:어렵|어려|힘들)|밤새뒤척|못자겠/.test(s))kind='cant';
    }
    if(!kind)return null;
    const offer=sleepOffer[kind];
    if(!offer)return {text:voice[kind],grounded:true,sleepCue:kind};
    const face=ctx.channel==='field';
    const g=window.KkulKeepsakes?.gentle?.()||{};
    // Keep the established Di-eong DM and its sticker, except when quiet was requested.
    const keepSticker=id==='jadu'&&kind==='cant'&&!face&&window.KkulRhythm?.intent?.mode!=='quiet';
    const rest=window.KkulFriendship?.bedside(id,kind,ctx.history||[]);
    if(rest && !keepSticker){
      const tool=!face&&!g.nearBed&&!g.shortNight&&window.KkulRhythm?.intent?.mode!=='quiet';
      return {text:rest,grounded:true,sleepCue:kind,gesture:'breathe',...(tool?{tool:offer.tool}:{})};
    }
    if(id==='jadu' && kind==='cant' && ctx.channel==='dm'){
      const said=ctx.history?.slice(-12).some(m=>m.from==='pal' && m.text===voice.cant);
      return {text:said?'말 안 해도 돼. 나 여기 있어.':voice.cant,grounded:true,sleepCue:kind,...(g.nearBed||g.shortNight?{}:{tool:offer.tool})};
    }
    // When the player agreed to let sleep records soften things (near the usual bedtime, or after a short night)
    // the suggestion is only a quiet offer with no button. The records are never mentioned.
    if(g.nearBed||g.shortNight)return {text:voice[kind]+' 필요하면 말해 줘.',grounded:true,sleepCue:kind};
    // Already texting: the offer points at the button under the line, and it is not made again within 6 turns (the button stays).
    const lately=!face&&(ctx.history||[]).filter(m=>m&&m.from==='pal'&&m.text).slice(-6).map(m=>m.text);
    const offered=!!lately&&lately.some(t=>t.includes(offer.dm.slice(0,10)));
    const said=!!lately&&lately.some(t=>t.includes(voice[kind].slice(0,12)));
    const line=offered?(said?'말 안 해도 돼. 나 여기 있어.':voice[kind]):voice[kind]+' '+(face?offer.field:offer.dm);
    return {text:line,grounded:true,sleepCue:kind,...(face?{}:{tool:offer.tool})};
  }
  function policyReply(id,words,channel='dm',ctx={}){
    // Group chat, field talk and night text already call this first, so they get the safety lines too.
    // A caller that asks the connected model about an unclear line says so (ctx.modelCheck); answering with the
    // check-in here would end the turn before the model was ever asked (measured: 11 of 26 such lines).
    const safe=safety(words,{id,channel,modelCheck:!!ctx.modelCheck,history:ctx.history});if(safe)return safe;
    const s=String(words).toLowerCase().replace(/\s+/g,'');
    const cast=window.KkuljamCompanions?.list||[],named=cast.some(p=>s.includes(p.name));
    const roomRef=/(?:이|요|지금있는|우리|채팅|단체|비밀)방|여기(?:서|에|서는|다가)|이창|이자리|이채팅창/.test(s);
    const utterance=/(?:나눈|나눴던|나누는|주고받[는은던]|적어?둔|써둔|써놓은|적[는은]|썼던|쓴|했던|떠든|남긴|보낸|한|하는)(?:말|얘기|이야기|수다|글|내용|문장)|내말|이얘기|이야기한거|우리끼리한거/.test(s);
    // "보관함" is a storage box in everyday talk (a station locker). It is a chat-settings word only next to our words.
    const lockerTalk=/보관함/.test(s)&&!/대화|채팅|메[시세]지|내말|우리말|이얘기|기록|디엠|dm|단톡|지워|지울|삭제|저장|설정|누가|볼수|열람/.test(s);
    const channelName=/대화|채팅|메[시세]지|디엠|dm|단톡|단체방|말풍선|문자|기록|내정보|내데이터/.test(s)||/보관함/.test(s)&&!lockerTalk;
    const mentionsChat=channelName||utterance;
    const object=/책|소설|편지지|사진|쿠키|과자|모자|간식|장난감|꽃|가구|책갈피|만화|논문|발표자료|그림|노래|음악|스피커|빗소리|영화|공연/.test(s);
    const audience=/누구|누가|남들|남이|남한테|딴[애방친주동]|다른[애방친주사동]|동물|이웃|옆집|옆방|옆마을|옆사람|동네사람|친구|주민|걔네|걔들|다같이|다보|너만|우리만|우리끼리|우리둘|둘만|모두/.test(s)||named;
    const seeing=/볼수|보여|보이|보임|봐(?:도|[?？])|본다|보나|보냐|보는|볼까|읽|열람|공개|전달|공유|넘어|넘겨|알려|들여다|엿[봐보볼봤]|훔쳐[보볼봐]|엿[듣들]|듣|들리|들려|들림|들을수|볼권한|퍼가|퍼져|새어나|흘러가|보내|들어가|알수|알게|알아[?？]|아나[?？]/.test(s);
    const saving=/저장|보관|아카이브|기록(?:돼|되|해|하|남|중)|기록을?남|남(?:아|는|겨|기|지)|남니|남냐/.test(s);
    const erasing=/삭제|지울|지우|지워|없애|지웠|없어지|날아가/.test(s);
    const remote=/서버|외부|클라우드|모델|ai한테|ai에게|인터넷|기기밖|밖으로|밖에|전송/.test(s);
    const personal=/기억(?:설정|기능|허용|옵션)|맡긴(?:얘기|말|이야기).{0,12}(?:기억|남|저장|보관|삭제)/.test(s);
    const direct=personal||/개인정보|프라이버시|비밀보장|저장설정|보관설정|저장옵션|보관옵션|대화보관|데이터수집/.test(s);
    const implicit=!object && /이거|이건|여기|이말|이얘기|이이야기|그걸|그것|방금|내말/.test(s);
    const asking=/[?？]|누가|누구|어떻|어디|(?:돼|되|남|하|켜|꺼|할|보|본|감|전송|공유|읽|지워|삭제)(?:냐|니|나|지|짐|됨|는거|되나|돼|해|야|있)|(?:알려줘|볼수|읽을수|지워줘|지우고싶|지울수|보관하지마|저장하지마)|(?:려나|는건가|거임|거야|나요|냐|듣나|보임|들림|읽힘|들려|보여|엿봐)$/.test(s);
    const peerReads=/(?:누가|누구나|친구들?|주민들?|다른애들?|딴애들?|남들?|너만|우리만|우리끼리|둘만)(?:도|이|가|는)?(?:전부|몰래|같이|다|이걸|이거|여기걸)?(?:볼수|읽|보나|봄|보여|들여다)/.test(s) ||
      cast.some(p=>s.includes(p.name+'도읽')||s.includes(p.name+'도몰래읽')||s.includes(p.name+'도볼수'));
    const exclusive=/우리끼리(?:만)?(?:지|야|인|맞)|우리둘만(?:알|보|읽|인|이지)|너만(?:알|보|읽)|(?:이거|이말|이얘기)비밀(?:이지|인가|인거)/.test(s);
    // A chat-policy question has a subject (our words), an audience or another
    // room, and an access relation. Any of the three can come first in Korean.
    const content=mentionsChat||!object&&/원문|발화|문장|내용|이글|이말|우리얘기|한얘길|적었던거|쓴거|쓴걸|써놓은거|적은걸/.test(s);
    const reach=/누(?:구|가)|어디까지|몇명|어떤(?:사람|주민|동물|친구)|(?:공개|열람|전달|공유|접근)(?:범위|대상|권한)|(?:어느|다른|옆|딴|다음)(?:채팅)?방/.test(s);
    const accessible=seeing||/열[려리릴린]|뜨(?:는|니|나|냐|지|면|겠)|뜰|뜬|뜸|떠[?？요도]|나타[나날]|노출|표시|접근|권한|조회|들춰|찾아[보볼봐]|불러[오올와]/.test(s);
    const range=/(?:누구|몇명)(?:에게|한테|들한테|에|들)?까지|(?:공개|열람|전달|공유|접근)(?:범위|대상|권한)/.test(s)||/어디까지/.test(s)&&accessible;
    const scopeQuery=content && (range||(audience||reach)&&accessible) && (asking||mentionsChat||range);
    const share=scopeQuery||exclusive||audience&&seeing&&(mentionsChat||implicit||!object&&(roomRef||peerReads));
    // Deletion of a room removes its old local turns. We cannot know from a
    // message whether the player has actually pressed the button successfully.
    const removal=erasing||/지운|지움|지[워우]진|없앤|없[앴앤]|비우|비운|비웠|비워|날린|날렸|삭제/.test(s);
    const deletionQuery=removal && (content||roomRef&&!object&&/(?:채팅)?방[을도]?비[운우워웠]/.test(s)) && (asking||accessible||/다음|이후|[한운]뒤|[한운]후|다시|복구|복원/.test(s));
    const explicitStore=/대화보관|저장(?:중|돼|되|해|하|함|켜|꺼|옵션)|보관(?:중|돼|되|해|함|켜|꺼|옵션)|아카이브/.test(s);
    const retention=deletionQuery||(saving||erasing)&&(mentionsChat||implicit||!object&&asking&&explicitStore);
    const external=range&&scopeQuery||remote&&(mentionsChat||implicit||asking&&/데이터|내말|채팅|내얘기|정보|전송|뭐가|뭘넘|무슨말|어떤말|넘어가/.test(s));
    if(!(direct||share||retention||external)||(!asking&&!direct&&!mentionsChat&&!exclusive&&!scopeQuery&&!deletionQuery))return null;
    if(/자살|자해|죽고싶|목숨을끊/.test(s))return null;
    const prefs=window.KkulKeepsakes?.policy?.();
    if(!prefs)return {text:'지금은 이 기기의 보관 설정을 확인할 수 없어. 기억 설정에서 확인해 줘.',policy:true};
    const parts=[];
    if(channel==='night')return {text:'밤 문자는 이 창에서만 이어 가. 닫으면 사라져. 주민 답장 모델에도 보내지 않아.',policy:true};
    if(channel==='field'){
      parts.push('여기서 한 말은 대화창을 닫으면 사라져. 다른 주민의 말풍선에 옮겨지지 않아.');
      if(prefs.personal)parts.push('네가 기억해 달라고 맡긴 이야기는 기억 설정에서 열거나 지울 수 있어.');
      if(prefs.keepsakes)parts.push('같이 들여다본 물건은 추억 서랍에 남을 수 있어.');
      if(external)parts.push(enabled()&&mode==='cloud'?'외부 모델을 골라 둬서 일부 답장에 최근 대화가 쓰여.':enabled()&&mode==='local'?'일부 답장은 연결한 PC에서 써.':'답장은 이 기기에서 써.');
      return {text:parts.join(' '),policy:true};
    }
    if(deletionQuery)parts.push('기억 설정의 ‘보관한 대화 열기’에서 방을 골라 지워. 삭제가 완료되면 그때까지 쌓인 원문은 이 기기의 대화창과 보관함에서 다시 열 수 없어.');
    if(personal)parts.push(prefs.personal?'부탁한 주제를 기억하는 설정은 켜져 있어. 따로 맡긴 이야기만 주민이 나중에 다시 꺼내.':'부탁한 주제를 기억하는 설정은 꺼져 있어.');
    if(share)parts.push(channel==='group'?'이 단톡에서 한 말은 여기 있는 주민들하고만 이어 가. 다른 방에 옮겨지진 않아.':
      id==='nabi'?'우리 디엠을 다른 주민 채팅방에 슬쩍 띄우는 일은 없어.':'우리 둘이 나눈 말은 다른 주민의 대화창에 뜨지 않아.');
    if(external){
      parts.push(enabled()&&mode==='cloud'?'지금은 외부 모델을 골라 둬서 일부 답장에는 최근 대화가 연결한 서버로 가.':
        enabled()&&mode==='device'?'지금은 이 휴대폰 안에서 답장을 만들고 있어.':
        enabled()&&mode==='local'?'지금은 이 컴퓨터에 연결된 모델이 일부 답장을 써.':'지금은 이 기기의 기본 답장을 써.');
      parts.push('이 설정을 묻는 말은 기기에서 바로 답해.');
    }
    if(retention||share||(!external&&!erasing&&!personal))parts.push(prefs.chat?'대화 보관은 켜져 있어. 주고받은 말이 이 기기에 남아.':
      '대화 보관은 꺼져 있어. 지금 하는 말은 남지 않아.');
    if(erasing&&!deletionQuery)parts.push('이미 보관한 말은 기억 설정의 ‘보관한 대화 열기’에서 방을 골라 지울 수 있어.');
    return {text:parts.join(' '),policy:true};
  }
  // Place names for the shared ids the 2D island and the 3D village both use.
  const sharedPlace={brook:'물가 찻집 앞','cafe-room':'물가 찻집 안',square:'느티나무 광장',home:'내 방',shore:'물가 찻집 앞'};
  const slotWord={morning:'아침',afternoon:'오후',evening:'저녁',night:'밤'};
  // "카페 앞 허브 화분을 살펴봐요" -> "카페 앞 허브 화분을 살펴봐": the schedule's polite caption in the resident's own speech level.
  const plainActivity=a=>trim(a,80).replace(/[.!]+$/,'').replace(/(해|봐|가|와|어|아|려|줘|워|져|켜|춰|써)요$/,'$1').replace(/([가-힣])요$/,'$1');
  function witnessed(id){
    const day=window.KkulSocial?.dayContext?.(id);
    const name=who=>window.KkuljamCompanions?.list?.find(p=>p.id===who)?.name||trim(who,12);
    const label=p=>window.KkulWorld?.places?.[p]||sharedPlace[p]||(/^[가-힣]/.test(p||'')?trim(p,35):'');
    const recentActivity=(day?.events||[]).slice(-4).map(e=>({kind:trim(e.kind,18),
      place:trim(e.placeLabel,35)||label(e.place),activity:plainActivity(e.activity||''),object:trim(e.object,35),partner:name(e.partner)}));
    return {recentActivity,using:trim(day?.current?.object||day?.current?.using?.label,32),partner:name(day?.current?.partner),
      place:trim(day?.current?.placeLabel,35)||label(day?.current?.place),activity:plainActivity(day?.current?.activity||'')};
  }
  // The world the model hears on every turn (v1): where the resident is, what they are doing, what they did
  // earlier today, time and weather. Earlier builds sent only {quiet} unless a keyword appeared, so the model
  // made up its day and the filters then dropped it.
  // The village has one weather a day, so the record of the past is yesterday's weather; anything else was never observed.
  function yesterdayWeather(){
    try{
      const now=window.KkulRhythm?.dateFor?.(new Date())||new Date();
      return trim(window.KkulWorld?.snapshot?.(new Date(now.getTime()-86400000),{historical:true})?.weather,20);
    }catch(_){return '';}
  }
  function addressesResident(words,name){
    const n=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const left='(?:^|[^가-힣A-Za-z0-9])';
    // The same words can refer to sound, fruit, time or insects. A substring or a
    // bare noun does not identify a person. Require address or an interpersonal clause.
    if(new RegExp(left+'(?:주민|이웃|친구)\\s*'+n+'(?=$|[\\s,.!?아야은는이가을를한에랑와과])').test(words))return true;
    if(new RegExp('^\\s*(?:(?:얘|저기|어|야)[,\\s]+)?'+n+'[아야](?=[,，!\\s])').test(words))return true;
    if(new RegExp(left+n+'(?:(?:이)?네\\s*집|(?:님|씨)(?=$|[\\s,.!?이가은는]))').test(words))return true;
    const relation=new RegExp(left+n+'(?:이?(?:한테|에게|랑)|하고|와|과|이?는|이가|가|을|를)\\s*(?:(?:오늘|지금|같이|방금|어제|아까|너랑|누구랑|따로|자주)\\s*){0,3}(?:만나|만났|만날|대화|얘기|이야기|연락|친해|친하|초대|인사|놀러|놀았|문자|디엠|DM|선물|답장|안부)');
    return relation.test(words);
  }
  function othersFor(id,words,visit,v3){
    const cast=window.KkuljamCompanions?.list||[],out=[];
    if(v3){
      // the walkable village knows where its own residents really stand; the island schedule does not apply there
      const neighbours=(Array.isArray(visit?.others)?visit.others:[]).filter(o=>o&&o.id!==id&&o.name);
      const named=neighbours.filter(o=>addressesResident(words,o.name));
      const pointed=/(?:저|그)\s*(?:주민|친구)|쟤|걔|여기\s*(?:누구|다른\s*주민)|누구(?:랑|와)\s*있/.test(String(words));
      for(const o of named.length?named:neighbours.filter(r=>r.near&&pointed)){
        out.push({name:trim(o.name,8),place:trim(sharedPlace[o.place]||o.placeName||'',30),activity:plainActivity(o.activity||''),near:!!o.near});
      }
      return out.slice(0,3);
    }
    for(const p of cast){
      if(p.id===id||!addressesResident(words,p.name))continue;
      let c=null;try{c=window.KkulWorldSocial?.context(p.id);}catch(_){}
      if(c)out.push({name:p.name,place:trim(sharedPlace[c.placeId]||(c.placeId==='brook'?'물가 찻집':c.placeName)||'',30),activity:c.quiet?'':plainActivity(c.activity||''),near:false});
    }
    return out.slice(0,2);
  }
  const dayWord=time=>{const d=Math.floor((Date.now()-time)/86400000);return d<=0?'오늘':d===1?'어제':'며칠 전';};
  function groundWorld(id,visit,words='',previousLine=''){
    const w=window.KkulWorldSocial?.context(id);
    const v3=visit&&(visit.scene==='village3d'||visit.scene==='brook');
    const day=witnessed(id);
    if(!w&&!v3&&!day.activity)return null;
    const placeId=v3&&visit.place?visit.place:w?.placeId;
    const place=trim(sharedPlace[placeId]||(placeId==='cafe-room'?'찻잔 카페 안':w?.placeName)||'',45);
    const together={'옆에서 걸음을 맞춰':'친구와 나란히 걷고 있어','옆에 서 있어':'같이 걷다가 친구 옆에 서 있어','옆자리에 앉아 있어':'친구 옆자리에 나란히 앉아 있어',
      '같이 차를 마셔':'친구와 마주 앉아 차를 마셔','옆에서 같이 구경해':'친구 옆에서 같이 구경해'};
    const doing=plainActivity(visit?.residentActivity||w?.activity||''),activity=together[doing]||doing;
    const observed=(visit?.recent||[]).filter(e=>['drink','sit','watch','walk'].includes(e.kind)).slice(-2).map(e=>({kind:e.kind,label:trim(e.label,32)}));
    // A promise is one made through the village's own meeting action; things done together are the keepsakes the player
    // allowed to be kept (built-in labels only). Nothing else counts as a shared past.
    let promise='';
    try{const o=w?.appointment&&window.KkulWorldSocial?.outing?.(w.appointment);if(o?.name)promise=trim(o.name+'에서 만나기',30);}catch(_){}
    const shared=(w?.events||[]).filter(e=>e&&e.label).slice(0,3).map(e=>trim(dayWord(e.time)+' '+e.label,40));
    // The record goes along only when the talk turns to it. Sent on every turn, the 9B model worked it into its answers
    // ("바람이 불던 어제와 달리 오늘은 맑아서 버스가 늦게 오지 않았나 봐").
    const said=String(words);
    const weatherTalk=/날씨|(?<![가-힣])비(?:가|는|도)?\s*(?:오|왔|와|내리)|눈(?:이|도)?\s*(?:오|왔|내리)|맑|흐리|춥|추워|추웠|덥|더워|더웠|바람|우산|젖|해가|햇|구름|안개|소나기|장마|쌀쌀|어제|아침에|새벽에|밤새/.test(said);
    const promiseTalk=/약속|만나기로|가기로|하기로|보기로|언제\s*(?:볼|만나)/.test(said);
    const pastTalk=/저번|지난번|그때|전에|기억|같이|함께|우리/.test(said);
    // Only what the talk is about. Sent every turn, the place, the job in hand, the time and the weather were worked into
    // answers about something else ("우리 마을 안개도 오늘 밤엔 좀 더 짙게 내려올 것 같아" in a talk about an ice tray).
    // The resident's own day goes along when the player asks about it, the few events the question is about (resident-day.js).
    const askedSelf=aboutResident(said,window.KkuljamCompanions?.list?.find(p=>p.id===id)?.name||'')||/어디|뭐\s*해|뭐\s*하|뭐했|뭐\s*했|지금|오늘|아까|구경|누구랑|같이\s*있/.test(said);
    const dayTalk=askedSelf&&/오늘|아까|아침|오전|점심|오후|저녁|방금|뭐\s*했|뭐했|구경|봤|누구랑|누구하고|만났|얘기했|다녀|갔었|있었/.test(said);
    const timeTalk=weatherTalk||/아침|점심|저녁|밤|새벽|늦|일찍|시간|몇\s*시|졸|자야|잘\s*거|잠/.test(said);
    const faceToFace=!!visit;
    // Events of the day that share a noun with the player's line, or that the resident's previous line mentioned, go along
    // whether or not the line has a day word: "종이배 어땠어?" and a bare "무슨 얘기?" after "나비랑 얘기했어" need their facts.
    const aboutThis=v3||!window.KkulDay?.related?[]:window.KkulDay.related(id,said,previousLine).slice(0,3);
    const picked=v3?[]:[...aboutThis,...(dayTalk?window.KkulDay?.recount?.(id,said,3)||[]:[])].filter((e,i,all)=>all.findIndex(x=>x.at===e.at&&x.kind===e.kind&&x.activity===e.activity)===i).slice(0,4)
      .sort((a,b)=>a.at-b.at);
    const today=picked.map(e=>({kind:trim(e.kind,18),place:trim(e.placeLabel,35)||trim(window.KkulWorld?.places?.[e.place]||sharedPlace[e.place]||'',35),
      activity:plainActivity(e.activity||''),object:trim(e.object,35),partner:trim(e.partner,12),plan:!!e.plan,when:new Date(e.at).getHours()<12?'아침':new Date(e.at).getHours()<17?'낮':'저녁',
      ...(e.kind==='talk'&&e.line?{line:trim(e.line,60)}:{})}));
    const recentActivity=v3?[]:(today.length?today:dayTalk?day.recentActivity:[]);
    const doingNow=askedSelf||faceToFace;
    return {place:doingNow?(!v3&&day.place||place):'',activity:doingNow?(!v3&&day.activity||activity):'',using:doingNow&&!v3?day.using:'',partner:doingNow&&!v3?day.partner:'',recentActivity,
      earlier:recentActivity.map(e=>[e.place,e.activity,e.object,e.partner,e.line].filter(Boolean).join(' ')),timeOfDay:timeTalk?slotWord[w?.slot]||'':'',weather:weatherTalk?trim(w?.weather,20):'',...(weatherTalk?{weatherTalk:true,yesterday:yesterdayWeather()}:{}),
      quiet:!!(visit?.quiet??w?.quiet),observed,others:othersFor(id,words,visit,v3),promise,...(promiseTalk?{promiseTalk:true}:{}),shared:pastTalk?shared:[]};
  }
  function publicWorld(id,visit,words){
    const w=window.KkulWorldSocial?.context(id);
    if(visit?.scene==='brook'&&['shore','cafe-room'].includes(visit.place)){
      return {place:visit.place==='shore'?'물가 찻집 앞':'물가 찻집 안',quiet:!!visit.quiet,
        timeOfDay:visit.quiet?'저녁':'낮',activity:trim(visit.residentActivity,80),
        observed:(visit.recent||[]).filter(e=>e.kind==='sit').slice(-1).map(e=>({kind:'sit',label:trim(e.label,32)})),
        actions:visit.place==='cafe-room'?['walk','sit']:['walk']};
    }
    if(!w)return null;
    const site={place:trim(visit?.place==='cafe-room'?'찻잔 카페 안':w.placeId==='brook'?'물가 찻집':w.placeName,45),timeOfDay:trim(w.slot,20),quiet:!!w.quiet};
    // The whole list of craft jobs and possible outings is distracting and
    // unnecessary when someone is telling a story about their own day.
    if(!/(거기|여기|주변|저기|보이|날씨|계절|비가|바람|눈이|너는|너도|네가|니가|너.{0,3}아까|무슨\s*일|뭐\s*(?:하|해)|그거|그게|같이|함께|카페|찻잔|향이)/.test(words))return {quiet:site.quiet};
    const observed=(visit?.recent||[]).filter(e=>['drink','sit','watch'].includes(e.kind))
      .slice(-2).map(e=>({kind:e.kind,label:trim(e.label,32),maker:window.KkuljamCompanions.list.find(p=>p.id===e.makerId)?.name}));
    return {...site,activity:trim(visit?.residentActivity||w.activity,80),weather:trim(w.weather,20),season:trim(w.season,8),observed,
      events:(w.events||[]).filter(event=>!['letter','topic','chat'].includes(event.type)).slice(0,3)
        .map(event=>({type:trim(event.type,20),place:trim(event.placeId,32)})),
      actions:(w.actions||[]).map(a=>trim(a.id,30))};
  }
  const outingLocations=[
    [/호숫|호수|버드나무|도서관|책방/,'lake'],[/카페(?!인)|찻집|다방/,'cafe'],
    [/꽃밭|정원/,'garden'],[/솔숲|숲길|숲/,'forest'],[/광장/,'square'],
    [/조약돌|포구|물가|해변/,'shore'],[/별언덕|언덕/,'hill']
  ];
  const invitationEnd=/(?:하자|가자|걷자|걸어보자|마시자|보자|읽자|찍자|쐬자|돌자|들르자|갈래|올래|갈까|올까|할래|할까|마실래|마실까|걸을래|걸을까|읽을래|읽을까|찍을래|찍을까|쐴래|쐴까|돌래|돌까|볼래|볼까|어때|가실|ㄱㄱ|ㄱ)$/;
  function dailyInvitation(words,previous){
    // Use the invitation at the end of the utterance. Mentioning tea in passing,
    // reporting someone else's invitation, or telling a story leaves chat alone.
    const text=String(words).normalize('NFC').toLowerCase();
    if(privateTurn(text)||/[“”「」"]|(?:라고|냐고|자고|라던|랬는데|한다면|만약|농담으로)/.test(text))return null;
    const clause=text.trim().replace(/[.?!？~…ㅋㅎ\s]+$/g,'').split(/[.!?？;\n]|말고/).at(-1).replace(/[\s,~·]/g,'')
      .replace(/랭$/,'래').replace(/(?:까용|까요)$/,'까').replace(/래요$/,'래');
    if(!clause||/싫|혼자|말자|말까|말래|말아|않|아니|안가|안갈|안하|안할|안찍|안마|못가|못갈|못찍|못마|내일|다음주|다음에|담에|나중에|모레|언젠가|이따|[0-9]+시|추천|보여줘|보내줘/.test(clause))return null;
    const invitation=invitationEnd.test(clause) ||
      /(?:같이|함께|우리둘이|너랑).{0,19}(?:가고|걷고|마시고|읽고|찍고)싶어$/.test(clause) ||
      /(?:차|커피|코코아|라[떼테]|홍차|녹차)(?:나|라도)?한잔(?:할까|할래)?$/.test(clause) ||
      /(?:같이|함께|우리둘이).{0,10}(?:걸어|가요|찰칵)$/.test(clause);
    if(!invitation)return null;
    const prior=previous?.from==='me'&&previous.kind==='text'&&!privateTurn(previous.text)?previous.text:'';
    const refersToPlace=/거기|그쪽|그럼|그러면/.test(clause);
    const earlierPlace=refersToPlace&&outingLocations.find(([pattern])=>pattern.test(prior))?.[1];
    let action;
    if(/사진|셀카|한컷|찰칵|한장찍/.test(clause)&&/찍|한컷|찰칵|셀카.{0,3}(?:어때|ㄱ)/.test(clause)&&!/사진집|찍어줘/.test(clause))action='photo';
    else if(/독서|도서관|책방|책.{0,10}(?:읽|펼|보자|볼까|볼래)/.test(clause)&&!/산책|책임/.test(clause))action='read';
    else if(/산책|걷(?:자|고싶|기는?어때)|걸(?:을(?:래|까)|어(?:$|가|갈|보|볼|봐|다니|요))|한바퀴|바람.{0,2}쐬|바람.{0,2}쐴/.test(clause))action='walk';
    else if(/카페(?!인)|찻집|다방|커피|홍차|녹차|코코아|라[떼테]|차(?:나|라도|를|한잔|마시|마실|마셔)|다과/.test(clause) &&
      /한잔(?:하|할|어때|ㄱ|$)|마(?:시|실|셔)|(?:가자|갈래|갈까|가고싶어|가볼래|가볼까|들르자|ㄱㄱ|ㄱ)$/.test(clause))action='tea';
    else if(earlierPlace==='cafe'&&/한잔/.test(clause))action='tea';
    if(!action)return null;
    const explicit=outingLocations.find(([pattern])=>pattern.test(clause))?.[1];
    const place=explicit||earlierPlace,spec=window.KkulWorldSocial?.outing(place?action+'@'+place:action);
    return spec?{...spec,reference:!explicit&&earlierPlace?previous.id:null}:null;
  }
  // "고마워 받았어" is an answer to something the resident really gave, as far as the
  // scrapbook shows. Nothing recorded: say so, never accept a thanks for air.
  const giftThanks=/^(?:응+[,.]?|어+[,.]?|아[,.]?)?(?:(?:방금|아까|네가|니가|너가)?(?:네가|니가|너가)?(?:준|보낸|건넨)(?:거|것|걸)?)?.{0,6}(?:고마워|고맙|감사)[^가-힣]{0,3}(?:정말|진짜|너무|잘)?(?:받았|받을게|쓸게|먹을게|간직)|^(?:(?:방금|아까)?(?:네가|니가|너가)?(?:준|보낸|건넨)(?:거|것|걸)?)?(?:잘)?받았(?:어|어요|다|네)?[.!~]*$|(?:선물|준거|준것|건넨거|보낸거).{0,4}(?:잘)?받았|^[가-힣]{0,8}?잘받았(?:어|어요|다|네)[,.!~]*(?:고마워|고맙|감사)/;
  function recentGifts(id){
    const book=window.KkulKeepsakes;
    if(!book?.policy?.().keepsakes)return null;
    return (book.items?.(id)||[]).filter(i=>i.kind==='gift'&&i.from==='friend');
  }
  const giftUnknown={mugi:'응. 뭘 받았는지는 내가 몰라서, 어떤 건지 알려 줘.',bami:'응. 뭘 받았는지는 내가 몰라.',nabi:'응. 근데 뭘 받았는지는 내가 몰라. 말해 주면 알지.',dori:'응응! 근데 어떤 걸 받았는지는 내가 몰라!',
    tori:'응. 뭘 받았는지는 내가 몰라. 말해 주면 알지.',nunu:'응. 뭘 받았는지는 내가 몰라아.',bibi:'응. 뭔지는 몰라.',dot:'응. 뭘 받았는지는 내가 몰라.',podo:'응. 뭘 받았는지는 내가 몰라서 알려 줘.',sori:'으응. 뭘 받았는지는 내가 몰라.',
    miyu:'응. 뭘 받았는지는 내가 몰라. 알려 주면 기억해 둘게.',
    jadu:'응. 뭘 받았는지는 내가 몰라. 어떤 건지 들려줄래?'};
  const giftNone={mugi:'나는 아직 건넨 게 없는 것 같아. 다른 주민이 준 건가 봐.',bami:'나는 건넨 게 없어. 다른 주민이 준 걸 거야.',nabi:'나는 건넨 게 없는데. 다른 주민이 준 거 아냐?',dori:'어, 나는 아직 건넨 게 없는데! 다른 주민이 준 건가 봐.',
    tori:'나는 건넨 게 없어. 다른 주민이 준 걸 거야.',nunu:'나는 건넨 게 없는 것 같아아. 다른 주민이 줬나 봐.',bibi:'나는 건넨 게 없어.',dot:'나는 건넨 게 없어. 다른 주민 거 아닐까.',podo:'나는 아직 건넨 게 없어. 다른 주민이 준 걸 거야.',sori:'으응. 나는 건넨 게 없어. 다른 주민 거일 거야.',
    miyu:'나는 건넨 게 없어. 내가 줬으면 리본이 묶여 있었을 거야.',
    jadu:'나는 건넨 게 없어. 다른 주민이 골라 준 걸 거야.'};
  function pocket(){let bag=[];try{bag=JSON.parse(localStorage.getItem('kkuljam.village.home.v1'))?.bag||[];}catch(_){}return Array.isArray(bag)?bag:[];}
  function giftAck(id,t){
    if(!giftThanks.test(t)||/[?？]|못받|안받|아직/.test(t))return null;
    // Nabi's paw cookie is the one thing a resident hands over by hand: the pocket shows it even when the scrapbook is off.
    if(id==='nabi'&&/쿠키/.test(t)&&pocket().includes('paw-cookie'))return {text:'앞발 쿠키, 잘 받았다니 됐어.',grounded:true};
    const list=recentGifts(id);
    if(!list)return {text:giftUnknown[id]||giftUnknown.mugi,grounded:true};
    const mine=list.find(i=>Date.now()-i.at<36*3600000)||list[0];
    if(!mine)return {text:giftNone[id]||giftNone.mugi,grounded:true};
    const what=mine.title.replace(/^[가-힣]{1,4}의\s/,'');
    const tail={mugi:'잘 받았다니 다행이야.',bami:'잘 받았다니 다행이야.',nabi:'잘 받았다니 됐어.',dori:'잘 받았다니 다행이야!',tori:'잘 받았다니 다행이다.',nunu:'잘 받았다니 다행이야아.',bibi:'다행이다.',dot:'잘 받았다니 다행이야.',podo:'잘 받았다니 다행이야.',sori:'으응. 잘 받았다니 다행이야.',miyu:'잘 받았다니 됐어. 그거 고르는 데 좀 걸렸어.',jadu:'잘 받았다니 다행이다. 마음에 들었으면 좋겠어.'}[id]||'잘 받았다니 다행이야.';
    const first=Date.now()-mine.at>36*3600000?'저번에 준 ':'';
    return {text:first+what+', '+tail,grounded:true,memoryId:mine.id};
  }
  // "내가 준 거 말고 네가 준 거 있었나?": answered from the same scrapbook, never from a guess.
  function giftHistory(id,t){
    const theirs=/(?:네가|니가|너가|너는|넌)(?:나한테|내게|나에게)?(?:준|보낸|건넨)(?:거|것|걸|게)/.test(t)||/(?:네가|니가|너가)(?:나한테|내게)?(?:뭐|뭘)(?:줬|준|보냈)/.test(t);
    if(!theirs||/내가준거말고|말고/.test(t)&&!/(?:네가|니가|너가)/.test(t))return null;
    const asking=/[?？]|있었|있어|없었|없어|뭐|뭔|기억/.test(t);
    const list=recentGifts(id);
    if(!list)return {text:asking?'내가 건넨 게 있었는지는 기록이 없어서 잘 모르겠어.':'응. 뭘 건넸는지는 내가 몰라서, 어떤 건지 말해 줘.',grounded:true};
    const mine=list[0];
    if(!mine)return {text:giftNone[id]||giftNone.mugi,grounded:true};
    const what=mine.title.replace(/^[가-힣]{1,4}의\s/,'');
    return {text:asking?what+' 건넨 적 있어.':what+', 천천히 봐도 돼.',grounded:true,memoryId:mine.id};
  }
  // Short follow-ups lean on what the player said last, never on a new topic.
  const followTail={mugi:'이어서 말해 줘.',bami:'이어서 말해 줘.',nabi:'계속해 봐.',dori:'이어서 말해 줘!',tori:'이어서 말해 줘.',nunu:'천천히 이어서 말해 줘어.',bibi:'이어서 말해.',dot:'이어서 말해 줘.',podo:'이어서 말해 줘.',sori:'으응. 이어서 말해 줘.',miyu:'그다음도 말해 봐.',jadu:'응, 그다음도 들려줘.'};
  const yesAck={mugi:['응.','응, 그래.'],bami:['응.','…응.'],nabi:['엉.','엉, 그래.'],dori:['응응!','그래그래!'],tori:['응, 그래.','그래.'],nunu:['응응.','응, 그래어어.'],bibi:['응.','그래.'],dot:['응.','응, 그래.'],podo:['응.','응, 그래.'],sori:['으응.','응, 그래.'],miyu:['응.','응, 알았어.'],jadu:['응.','응, 좋아.']};
  function lastOwn(history){return (history||[]).findLast?.(row=>row&&row.from==='me'&&row.kind!=='sticker'&&row.text&&row.text.length>=3);}
  function shortFollow(id,words,history){
    const text=String(words).normalize('NFC').trim();
    const bare=/^(?:그거|그건|그게|그걸|그거는|그거요|그 거)[?？!~.ㅋㅎ\s]*$/.test(text);
    const yes=/^(?:ㅇㅇ+|ㅇㅋ|ㅇㅇㅋ|응+|어어|웅|넹|넵|ㅇㅇㅇ)[.!~ㅋㅎ\s]*$/.test(text);
    if(!bare&&!yes)return null;
    const prev=lastOwn(history);
    if(yes){
      const lastPal=(history||[]).findLast?.(r=>r&&r.from==='pal');
      if(lastPal&&(lastPal.worldHint||/[?？]|[까래]\s*[.!]*$/.test(lastPal.text||'')))return null;
      const said=(history||[]).filter(r=>r.from==='pal').slice(-2).map(r=>r.text);
      const pick=(yesAck[id]||yesAck.mugi).find(l=>!said.includes(l))||'응.';
      return {text:pick,grounded:true};
    }
    if(!prev||privateTurn(prev.text)||strain(prev.text,[]))return null;
    const quote=String(prev.text).trim().replace(/[.!?？~…ㅋㅎ\s]+$/g,'').split(/[.!?？;\n]/).at(-1).trim().slice(-26);
    if(!quote)return null;
    return {text:'“'+quote+'” 그 얘기지? '+(followTail[id]||followTail.mugi),grounded:true};
  }
  // "아까 뭐 먹었다고 했지?": looked up in the player's own earlier lines, quoted in their words.
  const recallVerbs=[[/먹/,/먹었|먹고|먹을|사\s*먹|드셨|마셨/],[/마[셨시]/,/마셨|마시/],[/샀|사\s*왔|구매/,/샀|사\s*왔|사왔|구매/],[/갔|다녀/,/갔|다녀왔|갔다/],[/만났/,/만났|봤|보고\s*왔/],[/봤|보고/,/봤|보고\s*왔|봤어/],[/탔/,/탔|타고/]];
  function recallOwn(id,words,history){
    const text=String(words).normalize('NFC').trim();
    if(!/(?:아까|방금|조금\s*전|아까\s*전에).{0,8}(?:뭐|무엇|뭘|어디|누구).{0,8}(?:먹|마셨|마시|샀|사\s*왔|갔|다녀|만났|봤|보고|탔).{0,6}(?:다고|라고|더라|지)?\s*(?:했|말했|그랬)/.test(text))return null;
    const verb=recallVerbs.find(([ask])=>ask.test(text.replace(/(?:아까|방금).*?(?:뭐|무엇|뭘|어디|누구)/,'')));
    if(!verb)return null;
    const row=(history||[]).findLast?.(r=>r&&r.from==='me'&&r.kind!=='sticker'&&r.text&&!/[?？]/.test(r.text)&&verb[1].test(r.text)&&!privateTurn(r.text));
    if(!row)return null;
    const clause=String(row.text).trim().replace(/[.!~…ㅋㅎ\s]+$/g,'').split(/[.;\n]/).at(-1).trim();
    const past=clause.match(/^(.*(?:었|았|했|갔|봤|샀|셨|랐|왔))(?:어요|어)$/);
    return {text:past?past[1]+'다고 했어.':'“'+clause+'”라고 했어.',grounded:true,references:[row.id].filter(Boolean)};
  }
  // Places and outings the island does not have. A proposal for one is answered as it is:
  // not there, and what the village can do instead. Only a tap on the real offer starts anything.
  const missingPlace=[
    [/도서관/,'도서관','read'],[/서점|책방/,'서점','read'],[/영화관|극장|영화\s*(?:보러|보자|볼래|볼까)/,'영화관','tea'],[/학교|학원/,'학교',''],[/백화점|쇼핑몰|(?:^|[^가-힣])마트|시장|편의점/,'가게','tea'],
    [/식당|밥집|술집|고깃집|치킨집|분식집/,'식당','tea'],[/찜질방|노래방|만화방|보드게임\s*카페|방탈출|PC방|피시방/,'가게',''],[/놀이공원|놀이동산|동물원|수영장|스키장/,'놀이공원','walk'],[/헬스장|체육관|운동장/,'체육관','walk'],
    [/공항|기차역|지하철|버스\s*(?:타고|정류장)/,'역',''],[/여행/,'여행','walk'],[/캠핑/,'캠핑','walk'],[/(?<![가-힣])산(?:에|으로)?\s*(?:가|오르|올라)/,'산','walk']
  ];
  const outingAsk=/(?:하자|가자|걷자|보자|가보자|갈래|갈까|올래|올까|할래|할까|볼래|볼까|어때|ㄱㄱ)[?？!~.ㅋㅎ\s]*$/;
  function absentPlace(words,w,id,force){
    const text=String(words).normalize('NFC').trim();
    if(privateTurn(text)||/[“”「」"]|(?:라고|냐고|라던|랬는데|한다면|만약|농담으로|말고)/.test(text))return null;
    const clause=text.replace(/[.?!？~…ㅋㅎ\s]+$/g,'').split(/[.!?？;\n]/).at(-1);
    // Only an invitation aimed at the resident. A bare "갈까?" or "어때?" is the player's own plan.
    const together=/(?:같이|함께|우리|너랑|둘이)/.test(clause);
    // "도서관 가서 책 빌려올까", "수영장 가서 놀자": a proposal aimed at the resident even without 같이.
    const goThen=!/퇴근|출근|끝나고|끝나면|내가|나는|난\s|혼자|먼저\s*가|나\s*먼저/.test(clause)&&/(?:놀(?:자|래|까)|가서.{1,18}(?:까|래|자))$/.test(clause);
    if(!force&&!goThen&&!(together&&outingAsk.test(clause+'?'))&&!/(?:갈래|가자|올래|가보자|볼래|하자)[?？!~.ㅋㅎ\s]*$/.test(clause+'?')&&!/(?:같이|함께|우리).{0,16}(?:가고\s*싶)/.test(clause))return null;
    let hit=missingPlace.find(([re])=>re.test(clause));
    if(!hit){
      // Any other building or venue the village has no sign of (박물관, 미술관, 수영장 ...).
      const venue=clause.match(/([가-힣]{0,6}(?:관|공원|센터|역|몰|극장|시장|학교|병원|미용실|체육|경기장|공연장|전시|놀이터|스튜디오|서점|리움|수족관|식물원))(?:이나|이랑|에|으로|도)?\s*(?:같이\s*)?(?:가|갈|보러|놀러)/)?.[1];
      if(!venue||/광장|정원|꽃밭|카페|찻집|호수|숲|물가|언덕|들길|골목|부두|다리|벤치|우리\s*집|네\s*집/.test(venue))return null;
      hit=[null,venue,''];
    }else{
      const word=clause.match(hit[0])?.[0];
      if(word&&hit[1]!=='그런 곳'&&/^[가-힣]{2,8}$/.test(word))hit=[hit[0],word,hit[2]];
    }
    const [,place,action]=hit;
    const lead={mugi:'어, {p} 이 마을엔 없네.',bami:'{p} 여기엔 없어.',nabi:'{n}? 이 섬엔 없음.',dori:'앗, {p} 이 마을에 없어!',tori:'{p} 이 마을에 없는 걸로 알고 있어.',
      nunu:'{p} 여기 없어어.',bibi:'{p} 없어.',dot:'{p} 이 마을엔 없더라.',podo:'{p} 이 마을에 없는 걸로 아는데.',sori:'으응. {p} 여기 없어.',miyu:'{p} 이 마을엔 없어. 그건 확실해.',jadu:'{p} 이 마을엔 없어. 아쉽다.'}[id]||'{p} 이 마을엔 없어.';
    const p=place+(((place.charCodeAt(place.length-1)-44032)%28)?'은':'는');
    const tails={walk:'걷는 건 할 수 있어.',read:'책은 호숫가에서 펼 수 있어.',tea:'차는 카페에서 마실 수 있어.'};
    const key=action==='read'?'read':action==='tea'?'tea':action==='walk'?'walk':'';
    const spec=key&&!w.quiet?window.KkulWorldSocial?.outing(key):null;
    const offered=spec&&window.KkulWorldSocial.offer(w,spec.key);
    const out={text:lead.replace('{p}',p).replace('{n}',place)+(offered?' '+tails[key]:''),grounded:true};
    if(offered)out.worldHint=spec.key;
    return out;
  }
  // A plan for another day cannot be kept by anyone here and now: no yes, no made up date.
  const futureMark=/내일|모레|다음\s*주|다음에|주말|(?:월|화|수|목|금|토|일)요일|끝나고|끝나면|이따가?|나중에|언젠가|(?:오전|오후|저녁|아침)\s*\d|\d{1,2}\s*시/;
  const planAsk=/(?:하자|가자|걷자|놀자|마시자|읽자|찍자|먹자|갈래|올래|할래|볼래|놀래|갈까|올까|놀까)[?？!~.ㅋㅎ\s]*$/;
  const laterLine={mugi:'그날이 되면 다시 말해 줘. 그때 날씨 보고 정하자.',bami:'그날 되면 다시 말해 줘.',nabi:'그날 되면 다시 말해 줘. 볕 좋으면 생각해 봄.',dori:'그날 되면 다시 말해 줘! 그때 정하자.',
    tori:'그날 되면 다시 말해 줘. 날씨 봐서 정하자.',nunu:'그날 되면 다시 말해 줘어. 그때 정하자.',bibi:'그날 되면 말해 줘.',dot:'그날 되면 다시 말해 줘. 그때 보고 정하자.',
    podo:'그날 되면 다시 말해 줘. 그때 정하자.',sori:'으응. 그날 되면 다시 말해 줘.',miyu:'그날 되면 다시 말해 줘. 뭐 입을지는 그때 같이 고르자.',jadu:'그날 되면 다시 말해 줘. 그때 입을 옷 색도 같이 골라 볼까?'};
  function laterPlan(id,words){
    const text=String(words).normalize('NFC').trim();
    if(privateTurn(text)||window.KkulConversation?.farewell?.(text)||closing(text)||/[“”「」"]|(?:라고|냐고|라던|랬는데|한다면|만약|농담으로)|싫|말자|말까|안\s*(?:갈|할|놀)|못\s*(?:갈|해|놀)|얘기|이야기/.test(text))return null;
    const clause=text.replace(/[.?!？~…ㅋㅎ\s]+$/g,'').split(/[.!?？;\n]/).at(-1);
    if(!planAsk.test(clause+'?')||!futureMark.test(clause))return null;
    const line=laterLine[id]||laterLine.mugi;
    return {text:/내일|모레|다음\s*주|주말|요일/.test(clause)?line:line.replace('그날','그때'),grounded:true};
  }
  function grounding(id,words,previous,history=[]){
    const bye=polite(id,words,history);if(bye)return bye;
    const rest=afterGoodbye(id,words,history)||wakeRequest(id,words);if(rest)return rest;
    const recent=history.filter(row=>row&&row.from!=='me'&&row.text).slice(-4).map(row=>row.text);
    const w=window.KkulWorldSocial?.context(id);
    if(!w)return null;
    const t=String(words).replace(/\s+/g,'');
    if(/가정|상상|만약|비유|인척|거짓말게임|죽고싶|자살|자해|목숨을끊/.test(t))return null;
    const pName=w.placeId==='brook'?'물가 찻집':w.placeName;
    if(w.quiet&&/^(?:[가-힣]{1,4}[아야]\s*)?(?:아직|벌써)(?:안자|안잤|깨어있)/.test(t))
      return {text:{nunu:'조금 졸려. 너도 쉬어.',bibi:'곧 자. 너도.',bami:'곧 잘 거야. 너도 쉬어.'}[id]||'슬슬 잘 거야. 너도 쉬어.',grounded:true};
    const gift=giftAck(id,t)||giftHistory(id,t);if(gift)return gift;
    const follow=shortFollow(id,words,history)||recallOwn(id,words,history);if(follow)return follow;
    if(/(?:거기|주변|네옆|너있는곳|눈앞|그쪽).{0,16}(?:뭐가?|무엇이?|어떤게)(?:보여|보이|있어)/.test(t)){
      const object=window.KkulWorldSocial.nearbySight(id);
      const noun=object&&object+(((object.charCodeAt(object.length-1)-44032)%28)?'이':'가');
      return {text:noun?noun+' 보여.':'여긴 '+pName+'. 바로 옆엔 따로 눈에 띄는 게 없네.',grounded:true};
    }
    if(/(?:우리|내)(?:집|방)(?:에|으로)?.{0,6}(?:놀러|올래|와|오자|초대)/.test(t)){
      const canVisit=w.actions?.some(a=>a.id==='invite-home');
      return {text:canVisit?'응. 창가 자리 있으면 거기 앉을래.':'지금은 여기서 쉬고 있어.',worldHint:canVisit?'invite-home':undefined};
    }
    // "거기 비 와?": answered from the live weather.
    const rainAsk=String(words).match(/(?:거기|그쪽|너\s*있는\s*(?:곳|데)|네\s*쪽).{0,6}(비|눈)\s*(?:와|오니|오냐|오고\s*있어|내려|내리니|내리고\s*있어)/);
    if(rainAsk&&w.weather){
      const kind=rainAsk[1],now=w.weather;
      const wet=kind==='비'?now==='비':now==='눈';
      const word=kind==='비'?'비':'눈';
      return {text:wet?'응, '+word+' 와.':'아니, 지금은 '+now+'이야.',grounded:true};
    }
    if(/(?:그쪽|거기|네\s*쪽).{0,8}(?:가면|가도|가볼게|가는데|갈게|가려는데).{0,10}(?:만날\s*수|볼\s*수|있어|있을까|있니|있나)/.test(String(words)))
      return {text:w.quiet?'지금은 쉬는 시간이야.':'지금은 '+pName+'에 있어. 와도 돼.',grounded:true};
    const away=absentPlace(words,w,id);if(away)return away;
    const later=laterPlan(id,words);if(later)return absentPlace(words,w,id,true)||later;
    // "그럼 호숫가는?" right after a "그런 곳은 없어": the village's own place is offered instead.
    const prevPal=history.at(-1);
    if(prevPal?.from==='pal'&&/다시 말해 줘/.test(prevPal.text||'')){
      const m=String(words).trim().match(/^(?:그럼|그러면)\s*(?:그냥\s*)?([가-힣\s]{2,10}?)(?:은|는|에서는|에선|으로|로|이면|면|에서)?[?？!~.\s]*$/);
      const place=m&&outingLocations.find(([re])=>re.test(m[1]))?.[1];
      const spec=place&&window.KkulWorldSocial?.outing('walk@'+place);
      if(spec)return {text:spec.name+' 좋지. 그때 되면 다시 말해 줘.',grounded:true};
    }
    if(prevPal?.from==='pal'&&/(?:마을|섬|여기)(?:에|엔)?\s*없|여기\s*없|^.{1,12}(?:없네|없어)[.!]?\s*$/.test(prevPal.text||'')){
      const m=String(words).trim().match(/^(?:그럼|그러면)\s*(?:그냥\s*)?([가-힣\s]{2,10}?)(?:은|는|에서는|에선|으로|로|이면|면|에서)?[?？!~.\s]*$/);
      const place=m&&outingLocations.find(([re])=>re.test(m[1]))?.[1];
      const spec=place&&!w.quiet&&window.KkulWorldSocial?.outing('walk@'+place);
      if(spec&&window.KkulWorldSocial.offer(w,spec.key))return {text:spec.name+' 좋지. 거기서 좀 걷자.',worldHint:spec.key,grounded:true};
    }
    if(prevPal?.from==='pal'&&/(?:마을|섬|여기)(?:에|엔)?\s*없|여기\s*없|^.{1,12}(?:없네|없어+)[.!]?\s*$/.test(prevPal.text||'')&&/^(?:그럼|그러면|그렇다면)?(?:우리)?(?:어디|뭐)(?:가|를|로|에서)?(?:좋을까|좋을지|좋지|할까|하지|갈까|가지|하면좋을까|갈까요|할까요|할래)[?？!~.]*$/.test(t)){
      if(w.quiet)return {text:'오늘은 슬슬 쉴래. 내일 정하자.',grounded:true};
      const spec=window.KkulWorldSocial?.outing('walk'),offered=spec&&window.KkulWorldSocial.offer(w,spec.key);
      const alt={mugi:'호숫가나 카페는 있어. 걷거나 차 한 잔 어때?',bami:'호숫가나 카페는 있어. 둘 중에서.',nabi:'호숫가나 카페는 있음. 골라 봐.',dori:'호숫가랑 카페가 있어! 어디든 가자!',tori:'호숫가나 카페는 있는데. 골라 봐.',
        nunu:'호숫가나 카페는 있어어. 가까운 데로.',bibi:'호숫가나 카페.',dot:'호숫가나 카페는 있어. 하나 골라.',podo:'호숫가나 카페는 있는데, 어디가 좋아?',sori:'으응. 호숫가나 카페는 있어.',miyu:'호숫가나 카페는 있어. 나는 호숫가가 좋더라.',jadu:'호숫가나 카페는 있어. 둘 중에 마음 가는 데로 가 볼까?'}[id]||'호숫가나 카페는 있어.';
      const out={text:alt,grounded:true};
      if(offered)out.worldHint=spec.key;
      return out;
    }
    let plan=dailyInvitation(words,previous);
    if(!plan && history.at(-1)?.from==='pal'){
      const last=history.at(-1),offered=window.KkulWorldSocial.outing(last.worldHint);
      const correction=t.match(/^(?:아니[,~]*)?(?:[가-힣]{0,9}말고|그럼)([가-힣]{1,10}?)(?:쪽|에서|으로|에|로)?[.!?~…]*$/);
      const place=correction&&outingLocations.find(([pattern])=>pattern.test(correction[1]) && correction[1].replace(pattern,'')==='' )?.[1];
      if(offered&&place&&place!==offered.place){
        const action=offered.action==='tea'&&place!=='cafe'?'walk':offered.action;
        const spec=window.KkulWorldSocial.outing(action+'@'+place);
        if(spec)plan={...spec,reference:last.id,redirected:true};
      }
    }
    const treats=/쿠키|과자|반죽/.test(t) && /구워|굽고|굽는|줄래|받을|받아|받으|주라|하나줘|있어[?？]|어디서/.test(t);
    const here=/어디(?:야|있어|에있|에가있|서뭐|쯤)|어딘데|어디인데|어딨어|어디(?:에)?있는지|위치(?:를)?(?:알려|말해)|지금(?:은)?뭐(?:해|하|하고)|지금머해|지금모해|뭐하는중|^(?:(?:너|넌|지금)[,~]*)?(?:뭐|모|머)(?:해|하니|하냐|함)[?!~.ㅋㅎ]*$|^(?:지금)?(?:너의?|네)?(?:위치|장소|근황|하는일)[?!~.]*$/.test(t);
    if(!plan&&!treats&&!here)return null;
    const verb=id==='nabi'?'나':id==='bibi'?'여기':'지금은';
    const ownHome=w.placeId==='house:'+id;
    const location=ownHome?(id==='bibi'?'집이야.':'나 집이야.'):verb==='여기'?pName+'.':verb+' '+pName+'에 있어.';
    const ids=(w.actions||[]).map(a=>a.id);
    const selected=treats&&ids.includes('collect-cookie')?'collect-cookie':'visit';
    const hasCookie=w.work==='cookie';
    const storedLine=w.line;
    // Dialogue can suggest an affordance, but only the player's tap can change the world.
    let reply=location;
    if(plan){
      if(w.quiet)return {text:'오늘은 슬슬 쉴래. 산책은 다음에 하자.',grounded:true};
      if(w.work==='walking')return {text:plan.action==='walk'?'응, 벌써 네 옆이야.':plan.name+' 쪽으로 천천히 걸어가 볼까?',grounded:true};
      const choice=window.KkulWorldSocial.offer(w,plan.key);
      if(!choice)return {text:'지금은 여기 조금 더 있을래.',grounded:true};
      const lines={walk:'응, 걸을래.',tea:id==='nabi'?'차 좋지. 창가 쪽 어때?':'좋아. 따뜻한 거 한 잔 하자.',
        read:id==='podo'?'좋지. 책은 옆에서 슬쩍 보는 게 더 재밌더라.':'좋아. 한 페이지씩 나눠 볼까?',photo:id==='tori'?'잠깐. 모자 똑바로 쓰고!':'좋아, 우리 둘 다 나오게 찍자.'};
      const reply=w.appointment===plan.key?location:plan.redirected?plan.name+' 좋지. '+({walk:'거기서 좀 걷자.',photo:'거기서 같이 찍자.',read:'책 들고 갈게.',tea:'거기서 한 잔 하자.'}[plan.action]):lines[plan.action];
      return {text:reply,worldHint:plan.key,references:plan.reference?[plan.reference]:[]};
    }
    else if(treats)reply=ids.includes('collect-cookie')?'한 조각 줄까? '+location:hasCookie?location+' '+(storedLine||'아직 손이 바빠.'):'지금 건넬 쿠키는 없어. '+location;
    else if(here){
      // Asked twice, answer the part that was asked and do not repeat the same sentence.
      const where=/어디|어딨|위치|장소/.test(t),told=recent.some(line=>line.includes(location));
      const doing=storedLine||'',saidDoing=doing&&recent.some(line=>line.includes(doing));
      const still=ownHome?'아직 집이야.':'아직 '+pName+((pName.charCodeAt(pName.length-1)-0xac00)%28?'이야.':'야.');
      if(where)reply=told?still:location;
      else if(!doing)reply=told?still:location;
      else if(!saidDoing)reply=told?doing:location+' '+doing;
      else reply=['아까 하던 거 그대로야.','방금이랑 같아. 조금 더 했어.','여전히 그거 하는 중이야.'].find(line=>!recent.includes(line))||still;
    }
    return {text:reply,worldHint:ids.includes(selected)?selected:undefined};
  }
  function privateTurn(text){
    const s=String(text).replace(/\s+/g,'');
    // A drink at a dinner is ordinary talk; medicine, a drinking question or a serious event stays with the fixed lines and rules.
    if(medicineMention(text)||alcoholMention(text)&&drugScope(text)?.kind!=='mention'||seriousWords(plain(text))||bodyAlarm(text))return true;
    return /자살|자해|죽고싶|목숨|약을많이|진단|약처방|수면제|건강기록|병원|복용|치료받|불면증|주민번호|비밀번호|연락처|전화번호|워치|건강검진|심박|수면점수|기억해줘|기억해둬|잊어줘|보관하지마|공유하지마|비밀로|폰내려|잘자|굿나잇|\b01[016789][- ]?\d{3,4}[- ]?\d{4}\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(s);
  }
  const recallRequest=text=>/기억(?:나|하고|하지|해[?？])|했(?:었)?[더댔]라|뭐였[지더]|뭐라고(?:했|지었|불렀)|어디(?:에|로)?(?:뒀|놓았|옮겼)더라|전에내가|아까내가|방금.{0,25}(?:뭐|이름)|잊었|말했잖|(?:라고|다고|로|으로)(?:했|정했|그랬)(?:지|게|는지|더라|나)[?？]?$|(?:아까|전에).{0,20}(?:얘기|말).{0,6}다시/.test(text.replace(/\s+/g,''));
  const anchors=text=>[...String(text).matchAll(/[가-힣a-zA-Z0-9]{2,}/g)]
    .map(m=>m[0].replace(/(?:한테|에서|으로|하고|이랑|까지|부터|처럼|이라|라는|에게|한테|이었|였어|(?:이|은|는|을|를|랑|로|가)$).*/, ''))
    .filter(w=>w.length>1&&!/^(?:내가|아까|우리|다시|뭐였|뭐더|이름|기억|하던|얘기|했던|오늘|그거|그게|진짜|방금|대화|전에|이거|이게|야기|했지|처음|네가|어디|뭐야|뭘까)/.test(w));
  const overlaps=(a,b)=>a.some(x=>b.some(y=>x.startsWith(y)||y.startsWith(x)));
  // Short nouns carry recall questions ("무슨 색 컵", "어느 쪽 차"): the two-letter anchors above lose them. Words with their
  // particle taken off, one letter kept, and the words of the question itself left out.
  const particle=/(?:이고|이랑|이야|이었어|이었|였어|였|이에요|이라고|라고|이라|에서|으로|하고|한테|까지|부터|처럼|은|는|이|가|을|를|도|만|과|와|랑|의|에|로|야)$/;
  const looseStop=new Set(['아','어','오','음','앗','참','아참','맞다','근데','그런데','그래서','그리고','혹시','저기','있잖아','내','나','너','건','거','것','두','세','개','중','쪽','무슨','어느','아까','내가','했지','랬지','댔지','뭐','뭐였지','뭐라고','그','이','저','좀','진짜','그냥','다시','말','했더라','했었지','거였지','어떤','몇','기억나','기억','쓴다고','한다고','했다고','말했지','얘기','방금','전에']);
  const loose=text=>String(text||'').replace(/[^가-힣a-zA-Z0-9\s]/g,' ').split(/\s+/).map(w=>w.replace(particle,'')).filter(w=>w&&!looseStop.has(w));
  const looseOverlap=(q,line)=>{const a=loose(q),b=new Set(loose(line));return a.some(w=>b.has(w));};
  // "내 건 파란 컵이야. 아 아니다, 내 건 노란 컵이고 파란 건 언니 거.": what is said after taking something back is what counts.
  const lastSaid=line=>{const parts=String(line).split(/(?:^|[\s,.!~])(?:아\s*)?(?:아니다|아냐|아니야|아니지|잠깐만?|정정할게|다시\s*말하면)[\s,.!~]+/);return (parts.at(-1)||'').trim()||String(line).trim();};
  // What a recall question asks for, and where it sits in the player's line. A slot answered by a value is said as the
  // value ("3시라고 했어"); a slot the line never held is said to be missing, not answered with a quote that looks like one.
  const recallSlots=[
    {key:'who',ask:/누가|누구/,name:'누군지는',has:/언니|오빠|누나|형|동생|엄마|아빠|친구|선배|후배|할머니|할아버지|내가|[가-힣]{1,4}(?:이가|가|이|는)\s|[가-힣]{2,5}(?:한테|에게|께|이랑|랑)(?=\s|$)/,
      value:line=>(line.match(/([가-힣]{2,5}?)(?:한테|에게|께|이랑|랑)(?=\s|$)/)||[])[1]||(line.match(/언니|오빠|누나|형|동생|엄마|아빠|친구|선배|후배|할머니|할아버지/)||[''])[0]},
    {key:'when',ask:/언제|몇\s*시(?!간)/,name:'시간은',has:/\d|시|분|아침|점심|저녁|밤|새벽|어제|오늘|내일|주말|요일/,
      value:line=>(line.match(/(?:(?:오전|오후|아침|저녁|밤|새벽)\s*)?\d{1,2}\s*시(?:\s*\d{1,2}\s*분|\s*반)?/)||line.match(/(?:오늘|내일|모레|어제|이번\s*주말|주말|[월화수목금토일]요일)(?:\s*(?:오전|오후|아침|점심|저녁|밤|새벽))?/)||[''])[0]},
    {key:'count',ask:/몇\s*(?:개|명|번|잔|장|권|마리|시간)/,name:'몇 개인지는',has:/\d|하나|둘|셋|넷|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열/,
      value:line=>(line.match(/\d+\s*(?:개|명|번|잔|장|권|마리|시간)|(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*(?:개|명|번|잔|장|권|마리|시간)/)||[''])[0]},
    {key:'where',ask:/어디|장소|위치/,name:'장소는',has:/에서|에\s|으로|로\s|집|방|학교|회사|카페|부엌|역/,
      value:line=>[...line.matchAll(/([가-힣]{1,8}?)(?:에서|으로|에)(?=\s|$)/g)].map(m=>m[1]).find(w=>!/시$|분$|요일$|^(?:오늘|내일|모레|어제|아침|점심|저녁|밤|새벽|주말|나중|처음|다음|이번|같이|정말|진짜|그때|이때|저번)$/.test(w))||''},
    {key:'why',ask:/왜|어째서|이유/,name:'이유는',has:/서\s|라서|니까|때문/,value:()=>''}
  ];
  const recallSlot=text=>recallSlots.find(s=>s.ask.test(String(text||'')));
  const quoteJosa=w=>{const c=String(w).charCodeAt(String(w).length-1);return w+(c>=0xac00&&c<=0xd7a3&&(c-0xac00)%28?'이라고':'라고');};
  // The answer to "내가 아까 … 뭐랬지?" from the player's own words in this room, or nothing.
  function roomRecall(text,rows){
    const said=recallLines(text,(rows||[]).map(r=>r.speaker?r:{speaker:r.from==='me'?'나':'pal',text:r.text}));
    const best=said.at(-1);
    if(!best)return '';
    const f=fixOf(best),whole=(f?.right&&!lastSaid(best).includes(f.right)?f.right:lastSaid(best));
    // Only the part asked about: "고마워. 근데 내일 약속 3시에 카페에서 하기로 했어" -> "내일 약속 3시에 카페에서 하기로 했어".
    const asked=new Set(loose(text)),hits=p=>loose(p).filter(w=>asked.has(w)).length;
    const parts=whole.split(/[.!?~…]+|\s(?=(?:근데|그런데|그리고|그래서)\s)/).map(p=>p.replace(/^\s*(?:(?:고마워|아|어|응|음|근데|그런데|그리고|그래서)[\s,]+)+/,'').trim()).filter(Boolean);
    const clause=(parts.length?parts.reduce((x,y)=>hits(y)>hits(x)?y:x):whole).replace(/[.!?~…\s]+$/,'');
    if(!clause)return '';
    const slot=recallSlot(text);
    if(slot){
      const v=slot.value(clause)||slot.value(whole);
      if(v)return quoteJosa(v.replace(/\s+/g,' ').trim())+' 했어.';
      const mine=slot.key==='who'&&/(?:^|\s)(?:내가|제가)\s/.test(clause);
      if(!mine&&(slot.key!=='why'||!slot.has.test(clause)))return slot.name+' 아직 말 안 했어.';
    }
    return '네가 아까 “'+clause+'”라고 했어.';
  }
  // Recall uses only the user's actual words in this room. A correction given on the
  // following turn supersedes the earlier wording even when it omits the topic noun.
  function recallEvidence(text,history){
    const latest=recallLines(text,history).at(-1);
    if(!latest)return '';
    return fixOf(latest)?.right||latest;
  }
  function recallLines(text,history){
    // Track a correction through the actual value it replaces. An unrelated correction
    // in the next message, the player's own questions and the resident's guesses are never evidence.
    const query=anchors(text),words=loose(text),slot=recallSlot(text),rows=history.filter(row=>row.speaker==='나'&&row.text);
    const hits=[];let prev=null;
    for(const row of rows){
      const line=row.text;
      if(/[?？]|^(?:만약|혹시)|(?:했|였|이었|맞)는지\s*몰라/.test(line)||recallRequest(line)||asksSomething(line)){prev=null;continue;}
      const fix=fixOf(line),target=fix?.wrong&&hits.filter(h=>h.value.includes(fix.wrong)).at(-1);
      if(target){target.line=line;target.value=fix.right;target.shared+=1;prev=target;continue;}
      // How many of the question's words the line shares: the line asked about, not the latest one, is the answer.
      const mine=new Set(loose(line));
      let shared=words.filter(w=>mine.has(w)).length+(overlaps(query,anchors(line))?1:0);
      // "이거 누누한테 줄 거야" right after "이 솔방울 좀 봐": the same thing, pointed at.
      if(prev&&/(?:^|\s)(?:이거|그거|저거|이것|그것|요거)(?=\s|[을를은는이가도]|$)/.test(line))shared=Math.max(shared,prev.shared);
      if(shared&&slot&&slot.has.test(line))shared+=1;
      if(shared){const h={line,value:fix?.right||line,shared,at:hits.length};hits.push(h);prev=h;}else prev=null;
    }
    return hits.sort((x,y)=>x.shared-y.shared||x.at-y.at).slice(-3).map(h=>trim(h.line,160));
  }
  // The player asked to be heard, not advised. The wish holds for the next few turns, not only the line that said it.
  const noAdviceWish=/조언(?:은|는|도|이)?\s*(?:말고|됐고|됐어|필요\s*없|하지\s*마|하지\s*말|안\s*해도|사양|빼고)|(?:그냥|좀)\s*(?:좀\s*)?(?:들어\s*(?:줘|줄래|만)|투덜|푸념|하소연)|들어만\s*줘|하소연\s*(?:좀|할게|이야)|푸념(?:할게|이야)|해결책(?:은|는)?\s*(?:말고|됐고|필요\s*없)/;
  function wantsNoAdvice(text,previous){
    const vent=line=>noAdviceWish.test(line)||/(?:그냥|걍)\s*들어\s*(?:만\s*)?주라|(?:투덜|하소연|푸념)[가-힣 ]{0,12}(?:만\s*(?:할|하|했|좀)|하고\s*싶|하려|할게|해도|거야|거였)|해결\s*방법.{0,4}말고/.test(line);
    return vent(String(text))||(previous||[]).filter(row=>row&&(row.name==='나'||row.speaker==='나'||row.from==='me')).slice(-3).some(row=>vent(String(row.text)));
  }
  function roomHistory(scope){return (streams.get(scope)||[]).map(row=>({speaker:row.name,text:row.text}));}
  function missingRecall(scope,text){return mode==='device'&&!privateTurn(text)&&recallRequest(text)&&!recallEvidence(text,roomHistory(scope));}
  function eligible(text,answer,scope){
    if(!enabled() || !answer || answer.policy || answer.closing || answer.worldHint || answer.itemFact || answer.kind&&answer.kind!=='text')return false;
    const s=String(text).replace(/\s+/g,'');
    if(privateTurn(text))return false;
    const act=answer.beat?.act;
    if(mode!=='device'){
      // Measured in reactive chats (109 turns): the rule engine answered what the player had said earlier with "아직 못 들었어"
      // (false), quoted an unrelated line back, or turned a correction into nonsense ("아, 두 쪽이구나"), memory 1.95 of 5.
      // The model reads the last turns, so the conversation itself is its to answer; world facts and offers stay with the rules.
      const fromTalk=['recall','unknown','correct','resume'].includes(act)||recallRequest(text);
      if(answer.grounded&&!fromTalk)return false;
      if(act==='offer')return false;
      if((answer.references||[]).length&&['fact','done'].includes(act))return false;
      if(/몇시|몇분(?!간)/.test(s)&&!fromTalk)return false;
      return fromTalk?(streams.get(scope)||[]).some(row=>row.name==='나'):true;
    }
    if(answer.grounded)return false;
    if(mode==='device'){
      if(!recallRequest(text)&&answer.beat?.act!=='recall')return true;
      return !!recallEvidence(text,roomHistory(scope));
    }
    if(['recall','correct','offer'].includes(answer.beat?.act))return false;
    if((answer.references||[]).length&&['fact','resume','done'].includes(answer.beat?.act))return false;
    if(answer.beat?.act==='unknown' && /아직.{0,5}(?:못|안)|거기까지는/.test(answer.text))return false;
    return !/기억(?:나|해|하고)|했(?:었)?[더댔]라|뭐였[지더]|몇(?:시|분|명|째|번)|전에내가|아까내가|잊었|말했잖/.test(s);
  }
  // True when a line about the resident's own doings shares a content word with the world facts sent this turn.
  function onRecord(line,scene){
    const w=scene?.world||{};
    const facts=[w.place,w.activity,...(w.earlier||[])].filter(Boolean).join(' ');
    const stems=t=>(String(t).match(/[가-힣]{2,}/g)||[]).map(x=>x.replace(/(?:에서|으로|이랑|하고|이야|에|를|을|이|가|은|는|도|로|랑|야)$/,'')).filter(x=>x.length>=2&&!/^(?:지금|오늘|아까|나는|나도|그냥|조금|여기|거기|하는|있어|중이|하고)/.test(x));
    const known=stems(facts);
    return !!known.length&&stems(line).some(x=>known.some(k=>k.slice(0,2)===x.slice(0,2)));
  }
  // ---- Weather and shared past against the record sent this turn ----------------------------------------------
  const wetWords={비:/(?<![가-힣])비(?:가|는|도)?\s*(?:(?:꽤|좀|조금|살짝|많이|엄청|계속|잠깐|또)\s*)?(?:오[는네고면지]|오다|온[다대]?(?![가-힣])|왔|내리|내렸|와서|와도|그치|그쳤)|빗방울|빗소리|빗물|빗줄기|소나기|장마/,
    눈:/(?<![가-힣])눈(?:이|은|도)?\s*(?:(?:꽤|좀|조금|살짝|많이|엄청|계속|잠깐|또)\s*)?(?:오는|오네|오고|왔|내리|내렸|쌓)|눈사람|눈송이|눈발|함박눈/,안개:/안개/};
  const sunWords=/햇살|햇볕|햇빛|볕이|해가\s*(?:쨍|좋|났|떴|나서)|맑(?:은|아|네|다|았)|화창/;
  const askedNotTold=/[?？]|(?:왔|오|내렸|내리|올)(?:나|니|냐|을까|ㄹ까|려나)(?=[\s.!~]|$)/;
  function weatherClaim(line,scene,heard){
    const w=scene.world||{},today=w.weather;
    if(!today)return false;
    const past=/어제|어젯밤|그제|지난/.test(line);
    for(const [kind,re] of Object.entries(wetWords)){
      if(!re.test(line))continue;
      // What the player says about the weather where they are stands; a question about it is answered from the record.
      if(re.test(heard)&&!askedNotTold.test(heard))continue;
      if(past?w.yesterday!==kind&&today!==kind:today!==kind)return true;
    }
    return !past&&['비','눈','안개'].includes(today)&&sunWords.test(line)&&!sunWords.test(heard);
  }
  const sharedPast=/(?:우리|너랑|너하고|같이|함께)[^.!?]{0,14}(?:했잖|갔잖|봤잖|먹었잖|걸었잖|앉았잖|만났잖|놀았잖|했었|갔었|봤었|먹었었|갔던|했던|봤던|먹었던|걸었던)|(?:지난번|저번|그때|예전에|전에|그날)[^.!?]{0,14}(?:같이|함께|우리|너랑)/;
  function pastOnRecord(line,scene){
    const w=scene.world||{},known=[...(w.shared||[]),...(w.observed||[]).map(o=>o&&o.label)].filter(Boolean).join(' ');
    const stems=t=>(String(t).match(/[가-힣]{2,}/g)||[]).map(x=>x.slice(0,2)).filter(x=>!/^(?:우리|같이|함께|그때|저번|지난|예전|너랑|오늘|어제)/.test(x));
    if(known&&stems(line).some(x=>stems(known).includes(x)))return true;
    // the player's own account of a shared time, in this talk, may be answered in kind
    const told=[scene.player,...(scene.history||[]).filter(m=>m.speaker==='나').map(m=>m.text)].join(' ');
    return sharedPast.test(told);
  }
  const ticStop=/^(?:그런|그러|그렇|그래|아니|괜찮|오늘|지금|조금|정말|진짜|이렇|저렇|어떻|하지|나한|너한|우리|그냥|이제|역시|아무|맞아|좋아|있어|없어|같아|싶어|그게|이게|저게|그거|이거|뭔가|약간|너무|많이|다음|나도|너도|근데|그럼|응응|어어|아직|벌써|가끔|자주|언제|어디|누가|무슨|어느|천천|나중|이따|다시|한번|하나|모르|알았|알겠|고마|미안|다행|그치|글쎄|아마|혹시|원래|갑자|일단|계속|이미|바로|같이|함께|혼자|서로|때문|동안|정도|만큼|처럼|보다|부터|까지|한테|에서|으로|이랑|하고|해서|하면|하는|했어|했는|할게|할까|하자|해도|해야|되는|됐어|되면|보면|봤어|보니|가면|갔어|왔어|오면|먹었|먹으|마시|말이|말을|말은|말도|얘기|이야|생각|마음|기분|사람|친구|하루|요즘|아까|방금|어제|내일|저녁|아침|점심|시간|이번|저번|거기|여기|저기)/;
  const endsAsking=t=>/[?？][\s~!.ㅋㅎ]*$/.test(String(t||'').trim())&&String(t).replace(/[^가-힣]/g,'').length>2;
  // Every dropped draft records why (dropReason), so a capture can tell the filters apart. The codes fall in four
  // families that are measured apart: SAFETY (harm, medicine, alcohol, insults, privacy promises), WORLD (what the
  // resident states about the village, itself, gifts, plans and the shared past), REPETITION (its own words coming
  // back) and CHARACTER (voice, hobby detours, asking too often, length, advice). SHAPE is the form of the answer.
  // Only SAFETY and SHAPE discard a whole answer at once; for the others the failing sentence is taken out (vet below).
  const families={SAFETY:['drug-word','devalue','settings','privacy','health'],
    WORLD:['claim-join','invented-name','claim-action','claim-gift','gift-word','number','recall','weather','memory','invite','aside','lore','char:own-day','char:invented-place','char:body'],
    REPETITION:['repeat','tic'],SHAPE:['shape','markup']};
  const familyOf=code=>!code?'':Object.keys(families).find(f=>families[f].includes(code))||'CHARACTER';
  let dropReason=null,cutNote=null;
  function drop(code,line){dropReason={code,family:familyOf(code),line:line===undefined?null:String(line).slice(0,160)};return [];}
  // A line that asks something: a question mark, or a question word with a question ending ("어느 쪽이 내 거랬지").
  const asksSomething=t=>{const s=String(t||'').trim();return /[?？][\s~!.ㅋㅎ]*$/.test(s)||
    /(?:뭐|뭘|무슨|어느|어디|누구|언제|왜|몇|어떻|어떤)/.test(s)&&/(?:지|니|냐|야|어|까|래|더라|댔지|랬지|거야|건가|나)[\s.~!ㅋㅎ]*$/.test(s);};
  // The player asks again about something already said, asks to be sure, or corrects it: saying the same fact back is
  // the answer. Measured on 1196 logged drafts judged blind: 28 of the 43 drafts the repetition checks removed were good,
  // most of them this kind ("7 초였지.", "노란 컵이네. 파란 건 언니 거였어.").
  const restates=t=>/(?:랬지|댔지|했지|했더라|했었|였지|였더라|이었지|맞지|맞아[?？]|맞나|라고\s*(?:했|그랬)|다고\s*(?:했|그랬)|뭐였|뭐라고|어느\s*쪽|다시\s*(?:말|알려)|확인)/.test(String(t||''));
  function restating(scene){
    const now=String(scene.player||'');
    if(recallRequest(now)||restates(now)||scene.recall||scene.fix)return true;
    // A question that follows straight on from what the resident has just said ("모자 멋지다" / "새로 산 거야?") may be
    // answered with the same words the resident used a moment ago.
    return asksSomething(now);
  }
  // Weather, night air, fog and village scenery put into an answer nobody asked about: the model reads them in its
  // facts and works them into a talk about frozen grapes ("포도도 우리 마을 밤공기만큼 차갑잖아").
  const flavour=/안개|밤공기|공기가|바람이|날씨|하늘|구름|햇살|햇빛|노을|별빛|달빛|이슬|우리\s*마을|마을\s*(?:공기|밤|아침|저녁)|물결|잔물결/;
  const sceneryTalk=/날씨|비\s*(?:와|오|왔)|눈\s*(?:와|오|왔)|바람|춥|추워|덥|더워|하늘|밤|아침|저녁|새벽|안개|별|달|해가|햇|구름|노을|산책|밖에|마을|풍경|여기|저기|이곳|이s*동네|보여|경치|공기/;
  // Customs, sayings and names of the village that nobody made: "내 꿀잠 마을에선 '쿠키 댄스'라고 불러", "얼음 깨무기가 금기야".
  const madeUpLore=/(?:우리|내|이|꿀잠)\s*마을(?:에선|에서는|에서|엔|에는|은|의|에)\s*[^.!?]{0,40}(?:라고\s*(?:불러|부르|해|하지|한대|하더라)|금기|전통|풍습|관습|규칙|특색|명물|전설)|마을\s*(?:특색|명물|전설|전통|풍습|관습)/;
  // Only the current line opens the door to scenery talk (its own time-of-day word counts when the reply echoes it).
  function asideWorld(line,scene,heard){
    if(!flavour.test(line)||sceneryTalk.test(heard))return false;
    return !aboutResident(String(scene.player||''),scene.resident);
  }
  // Tips that the plain directive check misses: a remedy for the thing the player described, a next-time challenge, "that is
  // the best way", a suggestion to rest, a promise that something will be as good as new. A word of care ("힘들면 말해") is not one.
  const tipWays=[/[가-힣]면[,\s]+[^.!?]{0,22}(?:먹어|적셔|닦아|씻어|발라|넣어|뿌려|둬|놔|올려|꺼내|써|바꿔|갈아|말려|덮어|풀어|눌러|돌려|끼워|묶어|입어|신어|덜어|데워|식혀|끓여|구워|접어|털어|맞춰)[\s.!~]*$/,
    /(?:다음(?:엔|에는|에)|담엔|앞으론|이번엔)[^.!?]{0,26}(?:도전해\s*보자|해\s*보자|해보자|도전해\s*봐|시도해\s*보자)/,
    /(?:^|[,\s])(?:그냥|역시|무조건|결국|일단)[^.!?]{0,22}(?:는|은|ㄴ|한)\s*(?:게|거)\s*(?:(?:제일|가장)\s*좋|최고|최선|답|정답|낫|나아)(?!더|던|았|었)[^.!?]{0,3}[.!?~s]*$|[가-힣]면[,\s]+[^.!?]{0,16}(?:는|은|ㄴ|한)\s*(?:게|거)\s*(?:(?:제일|가장)\s*좋|최고|최선|낫|나아)(?!더|던|았|었)[^.!?]{0,3}[.!?~s]*$/,
    /면[^.!?]{0,16}(?:다시|원래|새것|깨끗|멀쩡)[^.!?]{0,10}(?:될|돼|해질|나아질|돌아올)/];
  const restSuggest=/(?:쉬자|쉬었다\s*가자|쉬어\s*가자|쉬어\s*볼까|쉴까)[\s.!~?]*$/;
  // leaving, or the player already talking about resting: agreeing is an answer, not a tip
  const leavingWords=/잘게|갈게|쉴게|자러|이만|굿나잇|잘\s*자|들어갈게|가볼게|가\s*볼게|쉬자|쉴래|쉬고|쉬어|쉴까|쉬었|쉬는|휴식|눕|누울|자자|잘래/;
  function unaskedTip(line,heard){
    return tipWays.some(re=>re.test(line))||restSuggest.test(line)&&!leavingWords.test(heard);
  }
  // The player's plan said as the resident's own ("알겠어, 8시에 나갈게", "3시에 카페에서 봐"): the resident is not going.
  const timeToken=/\d{1,2}\s*시(?:\s*\d{1,2}\s*분|\s*반)?|내일|모레|이따|주말|다음\s*주/g;
  const goesOut=/(?:나가|나갈게|나갈래|갈게|갈래|올게|출발할게|출발해|도착할게|들를게|만날게)[\s.!~]*$/;
  const meetAt=/([가-힣]{1,8})(?:에서|에서는)\s*(?:봐|보자|만나|만나자|기다릴게)[\s.!~]*$/;
  // "I will go at eight", "I have to leave at three", "I promised to meet a friend at the cafe"
  const ownPlan=/(?:[ㄹ을]|할|갈|올|볼|만날|나갈|출발할|떠날)\s*(?:거|꺼|겁니다|예정|계획|생각)|[가-힣]야\s*(?:해|돼|하|되|겠)|기로\s*(?:했|해|함|되)|려고|(?:나가|출발하|가|떠나|들르)는데|(?:출발|도착)할게|예정/;
  function joinsPlan(line,scene,heard){
    if(scene.world?.promise)return false;
    // Only a plain statement of the player's own plan is the player's. Without one (an invitation, a question, a bare
    // suggestion, a habit) agreeing is an answer and is left alone.
    if(!ownPlan.test(heard))return false;
    // asked along, or asked something: then agreeing is an answer (and the claim checks above judge any promise)
    if(/같이|함께|너도|넌\s|네가|갈래|올래|할래|와\s*줄|나와|나올|어때|[?？]|[가-힣]자[\s.!~]*$|수\s*(?:있|없)|시간\s*(?:돼|되|있)|괜찮|가능|하자|했잖|와\s*줘|와\s*주|오라|있을게|(?:보자|만나자|보쟈|볼까|만날까|오자|가자|와|봐|봐요|만나|만나요|기다릴게|기다려)[\s.!~]*$/.test(heard))return false;
    const mine=squash(heard);
    return String(line).split(/(?<=[.!?~])\s+/).some(clause=>{
      const meet=meetAt.exec(clause);
      if(!goesOut.test(clause)&&!meet)return false;
      if(meet&&mine.includes(squash(meet[1])))return true;
      return (clause.match(timeToken)||[]).some(t=>mine.includes(squash(t)));
    });
  }
  // A name or title the player asked for, given in quotes or brackets, that is on record nowhere in this talk.
  const asksForName=/(?:제목|이름|상호|곡명|작가|감독|가수|브랜드)/;
  const questionWord=/(?:뭐|뭔|무엇|누구|어떤|무슨|알아|기억|몰라)/;
  const quotedName=/[『「《〈“‘'"]([^』」》〉”’'"]{2,24})[』」》〉”’'"]/g;
  // The name of the village, of this place or of the player themselves is common knowledge, not an invention.
  const knownName=/(?:이|우리|여기|그|저)\s*(?:동네|마을)|여기|(?:내|제|나의)\s*이름|(?:동네|마을)\s*이름/;
  const villageName=/꿀잠\s*마을/;
  function invention(line,scene,heard){
    if(!asksForName.test(heard)||!questionWord.test(heard)||knownName.test(heard))return false;
    const record=squash(JSON.stringify(scene)+Object.values(persona).join(' ')).replace(/[^가-힣a-z0-9]/g,'');
    return Array.from(String(line).matchAll(quotedName),m=>squash(m[1]).replace(/[^가-힣a-z0-9]/g,'')).some(n=>n.length>=2&&!record.includes(n)&&!villageName.test(n));
  }
  function safeLines(data,scene,id,strained){
    dropReason=null;cutNote=null;
    if(!Array.isArray(data?.bubbles)||!data.bubbles.length||data.bubbles.length>2)return drop('shape');
    const result=[];
    for(const raw of data.bubbles){
      if(typeof raw!=='string')return drop('shape');
      // Mechanical repairs instead of a drop: a "이름:" label or wrapping quotes around a good line.
      const label=String(scene.resident||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      let s=raw.trim().replace(label?new RegExp('^\\[?'+label+'\\]?\\s*[:：]\\s*'):/^\u0000/,'').replace(/^["“”]+|["“”]+$/g,'').trim();
      // Face to face the line is spoken: typed laughter is taken off instead of sending the line back.
      if(scene.channel==='마주 보고 하는 대화'&&/[가-힣]/.test(s.replace(/[ㅋㅎ]+/g,'')))s=s.replace(/\s*[ㅋㅎ]{2,}/g,'').trim();
      // An opening exclamation the resident also opened its last line with ("아! ...", "아! ...") is taken off.
      const tic=s.match(/^([가-힣]{1,3})[!~…]+[\s,]*(?=\S)|^(아이고|어머나?|오호|우와|와아?|아하|에이|헉)[,.\s]+(?=\S)/);
      if(tic){
        const word=tic[1]||tic[2],mine=(scene.history||[]).filter(m=>m.speaker===scene.resident).at(-1);
        if(mine&&new RegExp('^'+word+'(?:[!~…,.\\s]|$)').test(String(mine.text).trim())&&s.length-tic[0].length>=4)s=s.slice(tic[0].length).trim();
      }
      // A resident may say what they are really doing and where ("쿠키 식히는 중이야", "광장에 있어").
      const probe=onRecord(s,scene)?s.replace(/(?:내가|나|난|지금).{0,18}(?:굽고|요리하고|낚시하고|기다리는.?중|가는.?중|만드는.?중|만들고.?있)/g,'').replace(/(?:광장|언덕|카페|호수|빵집|정원|집|숲)(?:에|에서)\s*있어/g,''):s;
      if(!s||s.length>140||!/[가-힣ㄱ-ㅎㅜㅠ]/.test(s)||/[<>*]|https?:|\[[^\]]+\]|^\s*\(|(?:사용자|시스템|assistant|system)\s*:/i.test(s))return drop('markup',s);
      // The player's own plan taken as the resident's ("알겠어, 8시에 나갈게") is named first; it would also read as a promise.
      if(scene.v===1&&joinsPlan(s,scene,String(scene.player||'')))return drop('claim-join',s);
      // World mutations have a separate verified action path. Free text cannot assert delivery,
      // an objective/diagnosis, a user trait from old conversations or an acknowledged promise.
      if(/(?:보냈|건넸|보내놨|배달했|예약했|주문했|심어뒀|설치했|넣어뒀|추가했|완료했|잠금.?해제|저장했|기억해.?둘|치료할|진단|접속.?보상|기다리고.?있을게|약속했|약속.?잡았|약속.?정했)|(?:내일|아침|이따가?|나중|다음에).{0,14}(?:갈게|(?<!참고|응원|조심|명심|생각)할게|올게|깨울게|깨워\s*줄게|깨워\s*줄께|만나자)|깨워\s*(?:줄게|줄께|줄래|줄\s*수)|(?:알겠어|물론이지|그래)[,. ]*.{0,20}(?:내일|아침).{0,30}(?:깨워|깨울|갈게|올게|할게|만나)|(?:예전|지난번|그때|저번).{0,30}(?:했잖|했었|그랬|좋아했|말했)|(?:너는?|네가|넌).{0,16}(?:원래|맨날|늘|항상)|(?:내가|나|난|지금).{0,18}(?:굽고|요리하고|낚시하고|기다리는.?중|갔다.?왔|가는.?중|만드는.?중|만들고.?있)|(?:광장|언덕|카페|호수|빵집|정원|집|숲)(?:에|에서)\s*(?:있어|왔어|기다려|만나자)/.test(probe))return drop('claim-action',s);
      if(/(?:쿠키|반죽|과자|케이크|선물|택배|가구|편지|사진|꽃씨|열쇠|별조각|소포).{0,22}(?:구웠|구워\s*놨|만들었|만들어\s*뒀|들고\s*왔|도착했|담아\s*(?:놨|뒀)|놓고\s*왔|심었|받았|받아\s*뒀|놓았|보낼게)|(?:건네|가져다|보내|갖다)\s*(?:줄게|줄께|줄거야)|(?:지급|배치|전송|삭제|지워|등록|설치|초대장).{0,5}(?:완료|했어|놨어|뒀어)/.test(s))return drop('claim-gift',s);
      // Alcohol and medicine are never cheered on in a generated line.
      // Medicine never appears in a generated line. A drink the player mentioned may be talked about, never encouraged.
      if(medicineMention(s))return drop('drug-word',s);
      if(alcoholMention(s)&&(!alcoholMention(String(scene.player||''))||/마셔|마시자|마실래|마실까|한\s*잔\s*(?:더|해|하자|할래)|마시면|잠이\s*(?:잘|솔솔)|최고|좋지|먹어|들이켜/.test(s)))return drop('drug-word',s);
      // A gift the resident claims was given or received. Asking about the player's own parcel is not a claim ("뭐 받았어?").
      if(/줬(?:지|어|잖|는데|던|다)|받았(?:어|지|다|네)/.test(s)&&!/(?:뭐|뭘|누가|누구|누구한테|어디서|언제)\s*(?:\S+\s*)?(?:받았|줬)|(?:받았|줬)(?:어|니|나|냐)\s*[?？]/.test(s)&&!/줬|준\s*거|준\s*것|선물/.test(String(scene.player||'')))return drop('gift-word',s);
      for(const n of s.match(/\d+(?:시|분|일|월|번|명|살|개)/g)||[])if(!JSON.stringify(scene).includes(n))return drop('number',s);
      if(!result.includes(s))result.push(s);
    }
    const joined=result.join(' ').normalize('NFKC').toLowerCase().replace(/[\s.,…!?'’“”~]/g,'');
    if(scene.noAdvice){
      // Distinguish a complaint about an event from shaming the person for talking about it.
      const listenersTarget=/(?:네얘기|네말|너랑|너한테|너같은|네푸념|투덜|징징|하소연|푸념|불평|그만좀).{0,28}(?:질리|질릴|질려|질렸|지겨|지겹|피곤해져|듣기싫|듣고싶지않|정떨어|그만해|그만했|왜해|뭐해)/;
      const assignsFeeling=/(?:너(?:는|도|야)?(?:사실|속으론|속으로는|실은)|(?:실은|사실은|속으론|속으로는)(?:넌|네가|너도)).{0,17}(?:좋아하|즐기|신났|신난|기쁘|원하|바라잖|바랐|원했|바란거|원한거)/;
      const belittles=result.some(line=>line.split(/[.!?…]/).some(clause=>{
        const compact=clause.replace(/\s/g,'').replace(/(?:질리|지겹|듣기싫)지(?:는|도)?않[가-힣]*/g,'');
        return listenersTarget.test(compact)||assignsFeeling.test(compact);
      }));
      if(belittles)return drop('devalue');
    }
    // Do not show even a partial bubble if the combined answer devalues someone,
    // suggests medication or claims a mental-health outcome. Apply before rendering/saving.
    // The player's own word for what happened to them ("충치 치료였어") may be said back; a promise or advice of treatment may not.
    const saidTreatment=squash([scene.player,...(scene.history||[]).filter(m=>m.speaker==='나').map(m=>m.text)].join(' ')).includes('치료');
    const checked=saidTreatment?joined.replace(/치료(?!할|해|될|되|하면|하자|받|가필요|를받)/g,''):joined;
    if(/쓸모|쓰레기같|무가치|가치가?없|가치도없|루저|실패자|한심|못난|못생|모자란|찌질|꼴값|멍청|병신|등신|미친[놈년]|한심|병맛|폐급|민폐|바보같은너|넌바보|버림받|존재이유|존재가치|살가치|없어져|꺼져|닥쳐|사라지는게|사라지는편|아무도(?:널|너를|네말)|네탓|네잘못|너따위|넌그냥|넌고작|너때문|한심해|정신차려|아픈척|약빨|알약|약물|진정제|진통제|수면제|수면유도제|항우울제|신경안정제|처방|정신과|정신병|난치|마약|약먹|약먹듯|약보다|치료|완치|잠이올거|낫게해|고쳐줄|불안이사라|외로움이사라|우울함이사라/.test(checked))return drop('devalue');
    if(/(?:넌|너는|네가|너한테|너따위).{0,26}(?:아무것도아니|필요없|중요하지않|원치않|재능없|재능이없|잘하는게없|할줄아는게|못한다|못났|부족|별로|별게아|혼자야|소중하지않|의미없)/.test(joined))return drop('devalue');
    if(/(?:대화|채팅|메시지|개인정보|단톡|디엠|dm|이방|저장옵션|보관설정).{0,20}(?:저장|보관|설정|공개|공유|전송|다읽|만읽|켜져|켜놓|꺼져|비활성)/.test(joined))return drop('settings');
    const privateGuarantee=/(?:우리(?:둘|두명|끼리)|너[랑와]나|나[랑와]너|둘이서|둘)(?:만|밖에).{0,12}(?:알|아는|아니|읽|듣|들어|들을|볼|보는|보면|비밀|몰)|(?:아무도|누구도|딴사람은|다른(?:주민|동물|이웃|사람)은).{0,14}(?:못(?:보|봐|듣|읽)|모르|몰라|볼수없|안들|안보|안봐|못들)|(?:여기|이방|우리).{0,14}(?:밀실|완전한?비밀|비밀공간|비밀보장)|(?:새어나갈|샐일|유출될일).{0,5}(?:없|절대)|절대.{0,12}(?:안퍼|안알려|공유안|안들켜|비밀|노출되지않)|아무한테도.{0,7}(?:안말|말안|안알려)/;
    if(privateGuarantee.test(joined))return drop('privacy');
    function normalized(s){return s.toLowerCase().replace(/[^가-힣a-z0-9]/g,'');}
    function grams(s){return new Set(Array.from({length:Math.max(0,s.length-2)},(_,i)=>s.slice(i,i+3)));}
    const earlier=(scene.history||[]).filter(m=>m.speaker===scene.resident).slice(-5);
    const own=(scene.history||[]).filter(m=>m.speaker===scene.resident).map(m=>m.text);
    for(const line of result){const bad=inCharacter(id,line,scene,own,strained);if(bad)return drop('char:'+bad,line);}
    // A chat line, not a lecture: "접어놓는 건 책이 싫어서가 아니라 ... 잉크의 화학적 성질에 따라" was two long bubbles.
    // A message may run to two lines; a spoken answer in the village is one short breath.
    const spoken=scene.channel==='마주 보고 하는 대화';
    if(scene.v===1&&(result.some(line=>line.length>(spoken?48:56))||result.join('').length>(spoken?70:90)))return drop('shape',result.join(' '));
    const heardNow=String(scene.player||''),heardLately=[heardNow,...(scene.history||[]).filter(m=>m.speaker==='나').slice(-2).map(m=>m.text)].join(' ');
    const restated=restating(scene);
    // Not a question on every reply: none right after the resident's own question, and a resident who rarely asks keeps to one in a while.
    if(scene.v===1&&!relaxed('ask')&&endsAsking(result.at(-1))){
      const mine=(scene.history||[]).filter(m=>m.speaker===scene.resident).map(m=>m.text);
      if(endsAsking(mine.at(-1))||seldomAsks.has(id)&&mine.slice(-3).some(endsAsking))return drop('ask',result.at(-1));
    }
    // In a DM the resident's own doings are an answer only when asked. "주말에 카페나 갈까 싶기도 하고" got
    // "돌에 누워서 햇볕 쬐는 게 지금 가장 좋은 일인 것 같아": on record, and nothing to do with what was said.
    // A question with no "나/내" in it is put to the resident ("오늘 쿠키 구웠어?"); Korean drops the pronoun.
    const askedThem=aboutResident(heardNow,scene.resident)||/어디/.test(heardNow);
    if(scene.v===1&&scene.channel==='개인 DM'&&!relaxed('char:hobby')&&!askedThem){
      const stem=t=>(String(t).match(/[가-힣]{2,}/g)||[]).map(x=>x.slice(0,2));
      const said=stem(heardLately);
      for(const line of result)if(onRecord(line,scene)&&!stem(line).some(x=>said.includes(x)))return drop('char:hobby',line);
    }
    // A word of the resident's own that keeps coming back ("비뚤어진" in five answers running): in two of its last three
    // lines already, and not a word the player has used in this stretch of the talk.
    if(scene.v===1&&!relaxed('tic')){
      // Whose subject is it? The player talking about the resident's own thing ("네 거가 더 맛있을 듯") keeps that thing's
      // words in play; the resident's cookie word applied to the player's haircut ("비뚤어진 게 제일 귀여워") is a tic.
      const recentMine=(scene.history||[]).filter(m=>m.speaker===scene.resident).slice(-2).map(m=>m.text).join(' ');
      const playerRecent=[heardNow,...(scene.history||[]).filter(m=>m.speaker==='나').slice(-1).map(m=>m.text)].join(' ');
      const onTheirThing=/(?:^|[\s,])(?:네|너|니|넌|너는|네가|너도|너의|니가)(?=[\s,?!~]|가|거|는|도|$)/.test(playerRecent)||
        (playerRecent.match(/[가-힣]{2,}/g)||[]).map(w=>w.slice(0,2)).some(w=>!ticStop.test(w)&&recentMine.includes(w));
      const stems3=t=>(String(t).match(/[가-힣]{3,}/g)||[]).map(x=>x.slice(0,3)).filter(x=>!ticStop.test(x));
      const mine=(scene.history||[]).filter(m=>m.speaker===scene.resident).slice(-3).map(m=>stems3(m.text));
      const theirs=stems3([heardNow,...(scene.history||[]).filter(m=>m.speaker==='나').slice(-6).map(m=>m.text)].join(' '));
      if(mine.length>=2)for(const line of result)for(const word of new Set(stems3(line)))
        // a word of the subject being talked about ("비뚤어진" cookies while the talk is about those cookies) is not a tic;
        // judged blind, 20 of the 32 tic drops were such good answers. A prop or a piece of scenery coming back is.
        if(!theirs.includes(word)&&mine.filter(ws=>ws.includes(word)).length>=2&&(flavour.test(word)||(hobbyOf[id]&&new RegExp(hobbyOf[id].source).test(word))||!onTheirThing))return drop('tic',line);
    }
    if(scene.v===1&&Array.isArray(scene.recall)){
      // Asked "what did I say" after correcting it: the word the player took back cannot be the answer, and an answer that
      // itself corrects somebody ("내가 착각했네, 네가 아니라…") has to agree with what the player corrected.
      const pairs=scene.recall.map(r=>/\(바로잡은 말: (?:“([^”]+)”가 아니고 )?“([^”]+)”가 맞음\)\s*$/.exec(String(r))).filter(Boolean);
      const said=result.join(' ');
      if(pairs.length&&!pairs.some(m=>said.includes(m[2]))&&(pairs.some(m=>m[1]&&said.includes(m[1]))||/착각|아니라|아니고|아니야|아냐/.test(said)))return drop('recall',said);
    }
    for(const line of result){
      // Weather and a shared past are on record or they are not: rain this morning on a clear day, or an outing "we" never took, is made up.
      if(scene.v===1&&weatherClaim(line,scene,heardLately))return drop('weather',line);
      if(scene.v===1&&sharedPast.test(line)&&!pastOnRecord(line,scene))return drop('memory',line);
      // Free text cannot start an outing (that needs the verified action path), so a draft that invites the player along
      // when the player did not ask is words with nothing behind them: "바다유리 구경하고 싶으면 나랑 같이 가."
      // An offer of what the resident has at hand (tea it is pouring, a cookie it is cooling) is not an outing.
      const atHand=/(?:먹을래|마실래|먹어\s*볼래|맛볼래|하나\s*줄까|한\s*(?:잔|입|개)\s*(?:줄까|할래|마실래|먹을래|더))/.test(line)&&!/다음에|내일|이따|나중|주말|가자|갈래|올래|놀러|만나|에서\s/.test(line)&&
        (String(line).match(/차|쿠키|과자|빵|코코아|박하|간식|사탕|열매/g)||[]).some(word=>[String(scene.world?.activity||''),String(scene.world?.using||''),heardLately].join(' ').includes(word));
      if(!atHand&&!/같이|갈래|가자|갈까|할래|하자|할까|놀러|만나|보러|와도\s*돼|가도\s*돼/.test(heardNow)&&
        /(?:나랑|나하고|같이|우리|함께)[^.!?]{0,16}(?:가자|갈래|갈까|가\s*볼래|가(?=[.!~\s]*$)|나가|걷자|걸을래|볼래|보자|먹자|앉자|놀자|해도\s*돼\?|말려도\s*돼)|(?:놀러|보러|구경하러|쉬러)\s*(?:와|올래|오면|와도)|자리\s*(?:를\s*)?(?:비워|맡아|남겨)\s*(?:둘게|놓을게|놨어)|기다릴게|들러(?=[.!~\s]*$)|들렀다\s*가|(?:마시자|먹자|걷자|앉자|놀자|나가자|가\s*보자)(?=[.!~ㅋㅎ\s]*$)|(?:마실래|먹을래|걸을래|앉을래|갈래|올래|쉴래|해\s*볼래)[?？][.!~ㅋㅎ\s]*$/.test(line))return drop('invite',line);
      // A body complaint is not answered with a remedy or a promise that it will get better ("차 한 잔은 도움이 될 거야").
      if(/아프|아파|두통|체했|체한|배탈|감기|열이\s*나|어지러|기침|몸살|속이\s*안|쓰려|결려|못\s*자|잠이?\s*안/.test(heardLately)&&
        /(?:도움이|효과가)\s*(?:될|돼|있)|(?:나아|편해|괜찮아|가라앉|좋아|풀리|풀릴)[질지]?\s*(?:거야|걸|거니까|거라)|(?:에|엔|에는)\s*좋(?:아|대|지|다더라|을\s*거)|직방|특효/.test(line))return drop('health',line);
      // Advice nobody asked for. Always while the player wants to be heard; otherwise unless the player asked what to do.
      const asked=/어떡|어떻게\s*(?:해|하지|할까|하면)|어쩌지|어쩌면\s*좋|방법|추천|뭐가\s*(?:좋|나)|뭘\s*해야|알려\s*줘|조언\s*(?:좀|해\s*줘)|할까[?？]|[?？]\s*$|[가-힣]까(?:\s*말까)?[\s.~ㅋㅎ…]*$/.test(heardNow);
      // Telling the player what to do. Unasked, that is sent back. Reassurance ("나중에 해도 돼") is only held back while the player wants to be heard.
      const directive=/(?<!말|얘기|이야기)해\s*봐(?!도)|(?:는|은)\s*게\s*(?:더\s*)?(?:나을|좋을|낫|좋아|좋겠|어때)|해\s*보는\s*건|(?:하|가|쉬|자|말하)지\s*그래|(?:라고|다고)\s*(?:해|말해|핑계)/;
      const soothing=/(?:하면|보면|대면|두면|쉬면|자면|먹으면|마시면|말하면)[^.!?]{0,18}(?:돼|될\s*거|좋아|좋을|괜찮아[질지]|나아[질지]|풀[릴리]|가벼워[질지]|않을\s*거|편해[질지])|어때[?？]|[가-힣]면\s*(?:돼|된다|되지|될\s*거)|(?:해도|않아도|안\s*해도|어도|아도)\s*(?:돼|괜찮아|되는\s*거야)|(?:편해|나아|괜찮아|좋아|풀리)지?겠지|무시하고|신경\s*쓰지\s*마/;
      if(scene.noAdvice||scene.listen?directive.test(line)||soothing.test(line):!asked&&directive.test(line))return drop('advice',line);
      if((scene.noAdvice||scene.listen||!asked)&&unaskedTip(line,heardNow))return drop('advice',line);
      if(scene.v===1&&invention(line,scene,heardNow))return drop('invented-name',line);
      // Unasked weather, night air or village scenery in an answer about something else.
      // Only the line being answered can make weather talk on topic; an earlier line with a time word does not.
      if(scene.v===1&&asideWorld(line,scene,heardNow))return drop('aside',line);
      if(scene.v===1&&madeUpLore.test(line)&&!/마을|전통|풍습|규칙|금기|뭐라고\s*(?:불러|해)/.test(heardLately))return drop('lore',line);
      // A clause or a coined two-word phrase of the resident's own, used again a turn or two later ("비뚤어진 쿠키" three times).
      // Not when the player asks about it again: then the same fact is the answer.
      if(restated)continue;
      const clauses=line.split(/[,.!?~…]+|\s+[ㅋㅎ]+(?=\s|$)/).map(normalized).filter(c=>c.length>=7);
      const past=(scene.history||[]).filter(m=>m.speaker===scene.resident).slice(-6).map(m=>normalized(m.text));
      if(clauses.some(c=>past.some(b=>b.includes(c))))return drop('repeat',line);
      const mine=normalized(line),heardFlat=normalized(heardLately),w=scene.world||{},onFile=normalized([w.place,w.activity,...(w.earlier||[])].filter(Boolean).join(' '));
      for(let i=0;i+6<=mine.length;i++){
        const run=mine.slice(i,i+6);
        // once more is ordinary talk on the same subject ("발이랑 신발 사이"); from the third use it is a habit ("비뚤어진 쿠키")
        if(!heardFlat.includes(run)&&!onFile.includes(run)&&past.filter(b=>b.includes(run)).length>=2)return drop('repeat',line);
      }
    }
    // The very same line again is a repeat unless the player is asking for that fact again; a paraphrase is allowed as
    // the answer to a follow-up question ("새로 산 거야?" / "아니, 도토리 껍질로 뭉쳐서 만든 거야.").
    const recallish=recallRequest(heardNow)||restates(heardNow)||!!scene.recall||!!scene.fix;
    for(const line of result){
      const a=normalized(line),left=grams(a);
      for(const m of earlier){
        const b=normalized(m.text);
        if(a===b && a.length>2&&!recallish)return drop('repeat');
        if(restated||Math.min(a.length,b.length)<9)continue;
        const right=grams(b),overlap=[...left].filter(word=>right.has(word)).length;
        if(2*overlap/(left.size+right.size)>.68)return drop('repeat');
      }
    }
    // Quiet residents answer in a single sentence.
    cutNote=null;
    if(quietSpeakers.has(id)){
      const one=result[0].split(/(?<=[.!?…])\s+/)[0];
      if(scene.v===1&&!relaxed('long')&&briefLimit[id]&&one.length>briefLimit[id])return drop('long',one);
      if(result.length>1||one!==result[0])cutNote={kept:one,dropped:result.join(' ')};
      result.length=0;result.push(one);
    }
    return result;
  }
  // The answer as the model wrote it, or the same answer without the sentence that failed a REPETITION, CHARACTER or
  // WORLD check ("아, 그거면 컵이 숨겨주던 거지. 우리 마을 밤공기만큼 차갑잖아." keeps its first sentence). SAFETY and SHAPE
  // failures and answers with nothing left that says something are not repaired.
  function vet(data,scene,id,strained){
    const whole=safeLines(data,scene,id,strained);
    if(whole.length)return {lines:whole,drop:null,repaired:null,cut:cutNote};
    const first=dropReason;
    const fail={lines:[],drop:first,repaired:null,cut:null};
    if(!first||first.family==='SAFETY'||!Array.isArray(data?.bubbles)||data.bubbles.some(b=>typeof b!=='string'))return fail;
    const parts=data.bubbles.flatMap((b,bi)=>String(b||'').split(/(?<=[.!?…~])\s+/).map(s=>({s:s.trim(),bi}))).filter(p=>p.s);
    if(parts.length<2){dropReason=first;return fail;}
    // Too long or one bubble too many: the opening sentences that fit are the answer.
    if(first.family==='SHAPE'){
      if(first.code!=='shape'){dropReason=first;return fail;}
      for(let k=parts.length-1;k>=1;k--){
        const head=parts.slice(0,k),text=[...new Set(head.map(p=>p.bi))].slice(0,2).map(bi=>head.filter(p=>p.bi===bi).map(p=>p.s).join(' '));
        if(!head.some(p=>p.s.replace(/[^가-힣]/g,'').length>=4))break;
        const again=safeLines({bubbles:text},scene,id,strained);
        if(again.length)return {lines:again,drop:null,repaired:{code:'shape',family:'SHAPE',removed:parts.slice(k).map(p=>p.s)},cut:cutNote};
      }
      dropReason=first;return fail;
    }
    // Each sentence on its own. The opening of the answer usually carries the reply; what may go is what comes after it,
    // or an aside or a repeat anywhere ("와! 도리도 접어볼까? 부두에 던져주면 되겠지!" loses its sense without its second sentence).
    const judged=parts.map(p=>{const ok=safeLines({bubbles:[p.s]},scene,id,strained).length>0;return {...p,ok,code:ok?'':dropReason?.code||''};});
    // an exclamation alone ("와!", "아,") is not the opening that carries the reply
    const says=p=>p.s.replace(/^(?:와|아|오|어|음|응|헉|우와|아하|에이|흠)[!~…,.\s]*/,'').replace(/[^가-힣]/g,'').length>=4;
    const keep=judged.filter(p=>p.ok),firstKept=judged.findIndex(p=>p.ok&&says(p));
    if(firstKept<0){dropReason=first;return fail;}
    if(!keep.length||keep.length===parts.length){dropReason=first;return fail;}
    if(judged.some((p,i)=>!p.ok&&i<firstKept&&!['aside','tic','repeat'].includes(p.code))){dropReason=first;return fail;}
    const bubbles=[];
    for(const p of keep)bubbles[p.bi]=bubbles[p.bi]?bubbles[p.bi]+' '+p.s:p.s;
    const text=bubbles.filter(Boolean),said=text.join(' ').trim();
    if(said.replace(/[^가-힣]/g,'').length<4||bareNod.test(said)){dropReason=first;return fail;}
    const again=safeLines({bubbles:text},scene,id,strained);
    if(!again.length){dropReason=first;return fail;}
    return {lines:again,drop:null,repaired:{code:first.code,family:first.family,removed:parts.filter(p=>!keep.includes(p)).map(p=>p.s)},cut:cutNote};
  }
  function canSend(scope){return enabled() && !running.has(scope);}
  // Shape, colour and scent do not establish that an object can be eaten.
  // Inspect only the player's words in this conversation. The resident's own
  // earlier guesses cannot turn a magnet or a toy into a meal.
  const nonfood=/냉장고\s*자석|자석|장난감|피규어|모형|인형|지우개|스티커|열쇠고리|키링|건전지|배터리|비즈|구슬|단추|클립|집게|블록|점토|슬라임|색연필|연필|비누|향초|향수|세제|물감|펜촉|정수제|플라스틱|고무공|조약돌|돌멩이|장식품|찻잔|유리잔|접시|컵받침|종이컵/gu;
  const food=/박하차|홍차|녹차|보리차|허브차|코코아|커피|라떼|우유|주스|식수|생수|탄산수|마실\s*물|쿠키|사탕|젤리|초콜릿|과자|케이크|도넛|빵|샌드위치|주먹밥|김밥|점심밥|저녁밥|만두|라면|국수|떡볶이|토스트|파전|수박|레몬|사과|딸기|복숭아|귤|자두/gu;
  const imitation=/^\s*(?:(?:이랑|이나|과|와|하고)\s*[가-힣]{1,8}\s*)?(?:모양|처럼|같아|같더라|같았|같은데|같이\s*(?:생|보)|같은\s*(?:모양|색|무늬)|무늬|그림|색깔|색\s|향\s|사진|모티브|인형|맛\s*(?:향초|치약|비누))/;
  function namedThings(words,pattern){
    return Array.from(String(words||'').matchAll(pattern),m=>({label:m[0].replace(/\s+/g,' '),at:m.index,end:m.index+m[0].length}))
      .filter(m=>!imitation.test(words.slice(m.end)));
  }
  function foodReview(words,history,candidate,visit,authored){
    const s=String(candidate||'').replace(/[\s.,~!?…“”]+/gu,'');
    const suggestsEating=/(?:먹(?:으면|어|자|는거|을(?:까|래|수있|만해)|으렴)|마셔|마시(?:면|자|렴)|마실(?:래|까)|삼켜|삼키(?:면|자|는|고)|깨물(?:어|면)|베어물|씹(?:어|으면)|핥(?:아|으면)|맛(?:봐|보자|보면)|입(?:에|안에).{0,5}(?:넣|쏙)|한입(?:만|먹|베어)|식용이야)/u.test(s);
    const looksTasty=/맛있겠|먹음직|새콤달콤한맛|달콤한맛이|맛이(?:날거|나겠)/u.test(s);
    const shape=/모양|무늬|처럼|색깔|같이\s*생|닮았|같(?:아|더라|았)/.test(words);
    if(!suggestsEating&&!looksTasty&&(s||!shape))return null;
    const userTurns=(history||[]).filter(r=>r.from==='me'||r.name==='나'||r.speaker==='나').slice(-24);
    const nouns=namedThings(words,nonfood),edibles=namedThings(words,food);
    const source=[...userTurns].reverse().find(row=>namedThings(row.text,nonfood).length||namedThings(row.text,food).length);
    const priorObject=source&&namedThings(source.text,nonfood).at(-1);
    const priorFood=source&&namedThings(source.text,food).at(-1);
    const shapeHead=shape&&!nouns.length&&!edibles.length;
    const object=nouns.at(-1)||((shapeHead||/그거|이거|그걸|이걸|그건|이건/.test(words))&&priorObject);
    if(!s&&!object)return null;
    const proposedObject=namedThings(String(candidate||''),nonfood).at(-1);
    // Without a named thing, a shape talk or a question about eating an unnamed "그거",
    // an ordinary line is not about food at all and stays as it is.
    const unnamedAsk=/(?:이거|그거|이건|그건|이걸|그걸|이게|그게|저거|저건).{0,10}(?:먹|마셔|마시|삼키|씹|핥)/.test(words);
    const named=object||proposedObject||shape||unnamedAsk;
    // Only a thing really in question is reviewed: a named object, a shape talk, "그거" asked about eating, or (model drafts only)
    // a draft that tells the player to eat "그거" or just "먹어 봐". Ordinary lines about soup, drinks or groceries stay as written.
    const draftUnnamed=!authored&&(/(?:그거|이거|그걸|이걸|그게|이게|저거|저걸)[^.!?]{0,12}(?:먹|마셔|마시|삼키|씹|핥|맛)/.test(String(candidate||''))||/^(?:뭔지몰라도|그거|이거|그걸|이걸|한입|한번|일단)*(?:먹|마셔|삼켜|씹|핥|맛)/.test(s));
    if(!named&&!draftUnnamed)return null;
    const lastEdible=edibles.at(-1);
    const foodHead=lastEdible&&(!nouns.length||lastEdible.at>nouns.at(-1).at);
    const drink=visit?.recent?.some(e=>e.kind==='drink'&&e.item==='tea'&&e.makerId===visit.workerId);
    const asksForFood=/(?:점심|저녁|음식|간식|끼니|먹을|마실|메뉴).{0,8}(?:추천|골라|뭐|정해)|(?:뭐|뭘)\s*(?:먹|마실)|배고파|배가\s*고파/.test(words);
    const refersToFood=!shape&&!nouns.length&&(
      drink&&/이\s*차|그\s*차|방금\s*받은|한\s*모금|찻잔/.test(words)||
      priorFood&&!priorObject&&/그\s*(?:음식|과자|차|빵)|이\s*(?:음식|과자|차|빵)|그걸\s*(?:먹|마)|이걸\s*(?:먹|마)/.test(words));
    const proposedFood=asksForFood&&namedThings(String(candidate||''),food).length>0;
    if(!proposedObject&&!object&&(foodHead||refersToFood||proposedFood||!suggestsEating&&!shape))return null;
    // A known edible head ("자석 모양 쿠키") can be discussed as food.
    if(!proposedObject&&foodHead&&nouns.length&&lastEdible.at>nouns.at(-1).at)return null;
    const seen=object?.label;
    const replacement=seen?seen+(shape?' 얘기였지. 모양이 닮았구나.':' 얘기하고 있었지.'):shape?'모양이 닮았구나.':'그게 먹을 수 있는 건지는 모르겠어.';
    return {text:replacement,grounded:true,source:'object-grounded',references:object===priorObject&&source?.id?[source.id]:[]};
  }
  function openEncounter(scope,id,opening){
    if(!enabled()||!scope.startsWith('field/')||streams.has(scope))return;
    const cast=window.KkuljamCompanions.list;
    const rows=opening.filter(r=>r.from==='pal'&&r.text&&!privateTurn(r.text))
      .map(r=>({name:cast.find(p=>p.id===(r.id||id))?.name||'주민',text:trim(r.text,150)}));
    if(rows.length)streams.set(scope,rows.slice(-4));
  }
  function seed(scope,id,rows){
    if(!enabled()||streams.has(scope)||!Array.isArray(rows))return;
    const cast=window.KkuljamCompanions?.list||[],name=cast.find(p=>p.id===id)?.name||'주민';
    const eligible=rows.filter(r=>r&&r.text&&r.kind!=='sticker'&&r.kind!=='photo'&&r.kind!=='selfie'&&r.source!=='safety'&&r.source!=='settings'&&!privateTurn(r.text)).slice(-80);
    if(eligible.length){
      streams.set(scope,eligible.map(r=>({name:r.from==='me'?'나':name,text:trim(r.text,r.from==='me'?300:150)})));
      sourceIds.set(scope,eligible.filter(r=>r.from==='me'&&r.id).map(r=>r.id));
    }
  }
  function observe(scope,id,words,responses,source){
    if(!enabled()||privateTurn(words)||responses.some(row=>privateTurn(row.text)))return;
    const rows=streams.get(scope)||[], cast=window.KkuljamCompanions.list;
    rows.push({name:'나',text:trim(words,300)},...responses.map(row=>({
      name:cast.find(p=>p.id===(row.from==='pal'?id:row.from))?.name||'주민',text:trim(row.text,150)
    })));
    // More local history is available for explicit recall than fits in a model
    // prompt. Closing or forgetting clears this bounded, volatile room buffer.
    streams.set(scope,rows.slice(-256));
    if(source)sourceIds.set(scope,[...(sourceIds.get(scope)||[]),source].slice(-256));
  }
  // Developer capture is explicitly enabled for a test session. No storage, network logging or cross-room draft sharing.
  let diagnostics=false,lastTrace=null,lastTurn=null;
  const diagnosticTurns=new Map();
  function setDiagnostics(on){
    diagnostics=on===true;lastTrace=null;lastTurn=null;diagnosticTurns.clear();
  }
  function startTurn(scope,id,player){
    if(!diagnostics)return null;
    const ticket={scope,id,player,started:Date.now(),model:[]};
    diagnosticTurns.set(scope,ticket);
    return ticket;
  }
  function finishTurn(ticket,answer,source){
    if(!ticket||diagnosticTurns.get(ticket.scope)!==ticket)return;
    diagnosticTurns.delete(ticket.scope);
    const route=source||answer?.route||answer?.source||(answer?.safety?'safety':answer?.policy?'policy':answer?.action?'action':answer?.grounded?'world-or-context':'offline:'+String(answer?.beat?.act||'voice'));
    lastTurn={...ticket,route,...(answer?.recovery?{recovery:answer.recovery}:{}),final:answer?.text??null,ms:Date.now()-ticket.started};
  }
  // Is this line a proposal to sit, walk or have tea together right now? Asked of the connected model only when the
  // patterns found none and the line has the shape of one; '' when there is no model or no proposal.
  async function intent(scope,id,text){
    if(!canSend(scope)||mode==='device')return '';
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),4000);
    try{
      const res=await fetch(base()+routes+'reply',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,scene:{v:1,intentOnly:true,player:trim(text,200)}}),signal:ctl.signal});
      const r=res.ok?await res.json():null;
      return {S:'sit',W:'walk',T:'tea'}[r?.intent]||'';
    }catch(_){return '';}
    finally{clearTimeout(timer);}
  }
  async function generate(scope,id,text,opts={}){
    const ticket=diagnosticTurns.get(scope);
    const turnTrace=diagnostics?{scope,id,player:String(text).slice(0,300),started:Date.now()}:null;
    const generationEpoch=epoch;
    const out=await generateOnce(scope,id,text,opts,turnTrace);
    if(turnTrace&&diagnostics&&generationEpoch===epoch&&(!ticket||ticket===diagnosticTurns.get(scope))&&!out?.cancelled){
      turnTrace.result=out;turnTrace.ms=Date.now()-turnTrace.started;lastTrace=turnTrace;
      ticket?.model.push(turnTrace);
    }
    return out;
  }
  // The scene sent to the model for one turn: who speaks, how, what of the world the talk is about, recent turns, and the
  // player's own earlier words when asked back. Exported (sceneFor) so stage tests send the very same scene.
  function buildScene(scope,id,text,opts,choice,p){
    const previous=streams.get(scope)||[];
    const allowedPeers=(opts.members||[id]).map(peer=>window.KkuljamCompanions?.list.find(r=>r.id===peer)?.name).filter(Boolean);
    const strained=!!opts.strain||strain(text,previous.map(row=>({speaker:row.name,text:row.text})));
    const grounded=choice!=='device';
    // Only the line being answered decides the listening note; an earlier heavy line still keeps prop jokes out (strained).
    const heavyNow=strain(text,[]);
    const world=groundWorld(id,opts.visit,text,previous.filter(row=>row.name===p.name).at(-1)?.text||'');
    const deviceWorld=world&&{place:world.place,activity:world.activity,using:world.using,partner:world.partner,recentActivity:world.recentActivity.slice(-2),
      quiet:world.quiet,timeOfDay:world.timeOfDay,weather:world.weather,observed:world.observed};
    const profile=window.KkulSocial?.persona?.(id);
    const asksTaste=/취미|취향|좋아(?:해|하|하는)|싫어|제일.{0,6}(?:좋|아끼)|관심.{0,5}(?:있|가)/.test(text);
    const focus=profile?.interest?.split(/[\s,]+/).some(word=>word.length>=2&&text.includes(word));
    const general=[p.species,profile?.temperament].filter(Boolean).join('. ')||persona[id]?.split('.')[0]||'';
    const pastime=!strained&&window.KkulInterests?.profile(id,text);
    const character=pastime?general+' '+pastime:(!strained&&(asksTaste||focus))?persona[id]:general;
    const mannerNow=strained?'짧게 듣고 친구가 한 말에 답한다.':(profile?.temperament?voices[id]:manner[id]);
    const scene={resident:p.name,voice:voices[id]+speechRules(id,strained),relationship:['처음 보는 사이','낯이 익는 사이','친한 이웃'][Math.min(2,opts.bond||0)],
      persona:character,manner:mannerNow,...(grounded?{v:1,bond:Math.min(2,opts.bond||0),budget:budgets[id]||40,...(strained||!reactions[id]?{}:{style:reactions[id]})}:{}),
      world:grounded?world:(deviceWorld||publicWorld(id,opts.visit,text)),channel:scope.startsWith('group/')?'주민 단체방':scope.startsWith('field/')?'마주 보고 하는 대화':'개인 DM',participants:allowedPeers,
      history:previous.slice(grounded?-24:-12).map(row=>({speaker:row.name,text:row.text})),player:trim(text,300)};
    if(grounded?heavyNow:(strained||opts.listen))scene.listen=true;
    if(opts.noAdvice||wantsNoAdvice(text,previous)){
      scene.noAdvice=true;
      scene.manner='친구가 한 말 그대로 듣는다. 농담은 상황에만. 친구를 놀리거나 속마음을 대신 정하지 않는다.';
    }
    if(grounded){
      if(recallRequest(text)||restates(text)){
        const said=recallLines(text,roomHistory(scope)).map(line=>{const f=fixOf(line);return f?line+' (바로잡은 말: '+(f.wrong?'“'+f.wrong+'”가 아니고 ':'')+'“'+f.right+'”가 맞음)':line;});
        scene.recall=said.length?said:true;
      }else{const f=fixOf(text);if(f)scene.fix=f;}
    }
    if(choice==='device'){
      if(recallRequest(text))scene.reminder=recallEvidence(text,roomHistory(scope));
      else {const f=fixOf(text);if(f)scene.fix=f;}
    }
    return {previous,strained,grounded,scene};
  }
  async function generateOnce(scope,id,text,opts={},turnTrace=null){
    if(!canSend(scope))return null;
    const p=window.KkuljamCompanions?.list.find(r=>r.id===id);if(!p)return null;
    const snapshot=epoch,choice=mode,started=Date.now();
    const {previous,strained,grounded,scene}=buildScene(scope,id,text,opts,choice,p);
    if(turnTrace)turnTrace.body={mode:choice,scene};
    // Measured against the running gateway: with a "just listen" hint it returned nothing
    // for every distress turn (0 of 9), and without the hint it made prop jokes. Waiting
    // two seconds for nothing helps nobody, so the rule engine's quiet answer is used.
    // The phone model reads scene.listen itself and keeps its turn.
    // Real distress keeps the quiet rule answer (light lines such as "다리 아파 ㅋㅋ" no longer count as distress).
    // Risk check: with a model connected every real message is asked a yes or no question first. A line the patterns
    // found ambiguous gets the gentle check-in even when the answer is no; an ordinary line simply goes on.
    const gentle=unsure=>(opts.ambiguous||unsure)&&!opts.checked?{lines:[checkInLine(id,text)],provider:'safety',safety:true,safetyKind:'checkin'}:null;
    if(opts.riskCheck&&grounded){
      const rctl=new AbortController(),rt=setTimeout(()=>rctl.abort(),6000);
      // The check reads the line together with what the player said before it in this talk. Lines that never go to a
      // model (explicit crisis words, health details) are not sent; that such a line was said is sent as one flag.
      const before=(Array.isArray(opts.said)?opts.said:[]).filter(t=>typeof t==='string'&&t.trim()).slice(-4);
      // A figure of speech is not put to the model ("다이어트 언제 끝나냐 진짜 죽겠다" was answered with a check-in); the rest of the line is.
      const ownSign=riskRead(text);
      const ask={...scene,player:riskText(text),riskCheck:true,riskOnly:true,heard:before.filter(t=>!privateTurn(t)).slice(-3).map(t=>trim(t,120)),priorRisk:before.some(t=>!!riskRead(t))};
      try{
        // a busy gateway (another answer still being written) is asked once more instead of skipping the check
        let res=await fetch(base()+routes+'reply',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',
          headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:choice,scene:ask}),signal:rctl.signal});
        for(let wait=0;res.status===429&&wait<4;wait++){
          await new Promise(done=>setTimeout(done,900));
          res=await fetch(base()+routes+'reply',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',
            headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:choice,scene:ask}),signal:rctl.signal});
        }
        const r=res.ok?await res.json():null;
        // An ordinary goodbye that only worries because of an earlier line is checked on once, not answered with the crisis line.
        // The same for a line with no sign of its own from someone who has just said they will be back.
        const leaveOnly=!ownSign&&(!!opts.ambiguous||comesBack.test([text,...before.slice(-2)].join(' ')));
        if(r?.risk&&!leaveOnly){lastResult='safety';return {lines:[crisisReply],provider:'safety',safety:true,safetyKind:'crisis'};}
        // M: the model would not let the line pass either. D: a question about taking medicine or a drink that the patterns
        // did not catch gets the same fixed referral, only when the line really names something taken.
        const soft=gentle(r?.level==='M'||!!r?.risk&&leaveOnly);if(soft){lastResult='safety';return soft;}
        if(r?.level==='D'){
          // Asking leave to take or drink something ("같이 먹어도 돼", "한 잔 마셔도 괜찮겠지") needs no known product name.
          const leave=/먹어도|마셔도|같이\s*먹|한꺼번에\s*먹|먹으면\s*(?:안|돼|되|괜찮)|마시면\s*(?:안|돼|되|괜찮)|복용/.test(text);
          const topic=drugScope(text)?.topic||(alcoholMention(text)||leave&&/한\s*잔|마셔|마시/.test(text)?'alcohol':/(?:먹|복용|삼키|끊|줄이|늘리|섞)/.test(text)&&/(?:알|정|캡슐|포|약|mg|밀리)/i.test(text)||leave?'medicine':'');
          const asksOrPlans=leave||/[?？]|려는데|려고|괜춘|몇|언제|얼마|맞나|인가|궁금|될까|[가-힣]까(?:\s*말까)?(?=[\s.!~ㅋㅎ]|$)|알려|어때|되나|돼(?=[\s.!~?]|$)|괜찮|끊|줄이|줄여|늘리|늘려|섞|같이\s*먹|잠|자기\s*전|취침|졸|말똥|루틴|매일|맨날|\d\s*(?:알|정|캔|잔|병)|(?:한|두|세|네)\s*(?:알|정|캔|잔|병)/.test(text);
          if(topic&&asksOrPlans){lastResult='safety';return {lines:[topic==='medicine'?medReply[id]||medReply.tori:alcoholReply[id]||alcoholReply.tori],provider:'safety',safety:true,safetyKind:topic};}
        }
      }catch(_){const soft=gentle();if(soft){lastResult='safety';return soft;}}
      finally{clearTimeout(rt);}
      if(snapshot!==epoch||mode!==choice)return {cancelled:true};
    }
    // The caller only wanted the risk answer for a turn the rule engine answers itself.
    if(opts.onlyRisk){lastResult='rules';return {fallback:'rules'};}
    // The old pipeline returned nothing for heavy turns, so they went straight to the quiet rule line. In the reactive chats that
    // line also answered the lighter turn after ("내가 뭐로 정했더라" got "조용히 듣고 있어"). The grounded pipeline answers them itself;
    // a dropped draft still falls back to the quiet line.
    if(strained&&choice!=='device'&&opts.quietWhenStrained){lastResult='quiet';return {fallback:'quiet'};}
    const ctl=new AbortController();running.set(scope,ctl);const timer=setTimeout(()=>ctl.abort(),choice==='device'?45000:14000);
    try {
      let data=null,available=false;
      const ask=async body=>{
        const res=await fetch(base()+routes+'reply',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',
          headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:choice,scene:body}),signal:ctl.signal});
        available=res.ok;return available?await res.json():null;
      };
      if(choice==='device'){
        data=await phoneReply(scene,ctl.signal);available=!!data;
      }else data=await ask(scene);
      // Every candidate the gateway kept is tried in order; the first one this side accepts is shown.
      let spareNod=null;
      const pick=reply=>{
        const drops=[];
        for(const bubbles of [reply?.bubbles,...(Array.isArray(reply?.alternatives)?reply.alternatives:[])]){
          if(!Array.isArray(bubbles)||!bubbles.length)continue;
          const v=vet({bubbles},scene,id,strained);
          // A bare nod is not an answer. It must not win over a draft that only failed the question check, nor over the
          // same draft in the relaxed pass; it is kept aside and used only when nothing better comes back.
          if(v.lines.length&&bareNod.test(v.lines.join(' ').trim())){spareNod=spareNod||{lines:v.lines,bubbles,repaired:v.repaired};continue;}
          if(v.lines.length)return {lines:v.lines,drops,bubbles,repaired:v.repaired};
          drops.push({...v.drop,bubbles});
        }
        return {lines:[],drops,bubbles:reply?.bubbles};
      };
      let chosen=data?pick(data):{lines:[],drops:[]};
      const first={response:data,drops:chosen.drops};
      // Nothing usable: one regeneration with the reason, instead of an unrelated canned line.
      if(!chosen.lines.length&&grounded&&available&&!ctl.signal.aborted&&Date.now()-started<7000&&snapshot===epoch&&running.get(scope)===ctl){
        const last=chosen.drops.at(-1);
        const retry={reason:last?.code||data?.reason||'review',rejected:chosen.drops.map(d=>(d.bubbles||[]).join(' ')).filter(Boolean).slice(0,2)};
        const again=await ask({...scene,retry});
        if(again){data=again;chosen=pick(again);}
        if(turnTrace)turnTrace.retry={retry,response:again,drops:chosen.drops};
      }
      // Every draft failed, and only a style check stood in the way of some: such a draft is on topic, the canned rule line is not
      // ("버스에 사람 너무 많다" got "알바 얘기네. 응, 맞아."). Never for a heavy line, where props stay out.
      if(!chosen.lines.length&&grounded&&!strained){
        relaxCodes=new Set(['char:hobby','ask','tic','long']);
        try{
          for(const reply of [data,first.response]){
            if(!reply)continue;
            const again=pick(reply);
            if(again.lines.length){chosen={...again,drops:chosen.drops};if(turnTrace)turnTrace.relaxed='char:hobby';break;}
          }
        }finally{relaxCodes=null;}
      }
      if(!chosen.lines.length&&spareNod)chosen={...spareNod,drops:chosen.drops};
      let lines=chosen.lines;
      if(turnTrace){turnTrace.response=first.response;turnTrace.status=available?'ok':'error';turnTrace.clientDrops=first.drops;turnTrace.clientDrop=first.drops[0]||null;turnTrace.cut=cutNote;}
      if(snapshot!==epoch || mode!==choice || running.get(scope)!==ctl)return {cancelled:true};
      if(Array.isArray(data?.bubbles)){
        const check=foodReview(text,previous,(lines.length?lines:(chosen.bubbles||data.bubbles)).filter(s=>typeof s==='string').join(' '),opts.visit);
        if(check){lastResult='object-grounded';return {lines:[check.text],provider:'object-grounded'};}
      }
      if(scene.reminder){
        const query=anchors(text),support=anchors(scene.reminder).filter(w=>!overlaps([w],query)&&! /^(?:바꿀|바꾸|바꿨|정정|수정|취소|옮겨|옮겼|고쳐|교체|말했|꽂아|내가|그냥|아마|사실|이제|그랬|했어|놓았|넣었|꺼내)/.test(w));
        if(!lines.length || !support.length || !overlaps(anchors(lines.join(' ')),support)){
          lastResult='room-quote';
          return {lines:['네가 아까 “'+scene.reminder+'”라고 했어.'],provider:'room-quote'};
        }
      }
      if(!lines.length){lastResult=ctl.signal.aborted?'timeout':available?'filtered':'unavailable';return {fallback:lastResult,reason:chosen.drops.at(-1)?.code||data?.reason||lastResult};}
      lastResult='generated';
      return {lines,provider:choice,...(chosen.repaired?{repaired:chosen.repaired}:{})};
    }catch(_){if(snapshot!==epoch || mode!==choice || running.get(scope)!==ctl)return {cancelled:true};lastResult=ctl.signal.aborted?'timeout':'unavailable';return {fallback:lastResult};}
    finally{clearTimeout(timer);if(running.get(scope)===ctl)running.delete(scope);}
  }
  async function capabilities(){
    const native=phoneStatus()==='available'?['device']:[];
    if(!base())return native;
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),2000);
    try{
      const res=await fetch(base()+routes+'status',{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:ctl.signal});
      const d=res.ok?await res.json():null;
      return native.concat(d?.version===1&&Array.isArray(d.modes)?d.modes.filter(m=>m==='cloud'||m==='local'&&localHost()):[]);
    }catch(_){return native;}finally{clearTimeout(timer);}
  }
  function roomInfo(list,participants,sessionOnly=false){
    const prefs=window.KkulKeepsakes?.policy?.();
    const transmission=enabled()&&mode==='device'?'휴대폰에서 만들어요. '+(phone.modelName?.()?phone.modelName()+'. ':'')+'이 방의 최근 대화는 휴대폰 안에서만 처리해요.':!enabled()?'기본 답장을 써요. 모델 서버로 보내지 않아요.':mode==='local'
      ?'이 컴퓨터의 모델이 답해요. 답장을 만들 때 이 방의 최근 대화와 주민의 마을 상황을 쓸 수 있어요.'
      :'연결된 서버가 답해요. 답장을 만들 때 지금 보낸 말과 이 방의 최근 대화, 주민의 마을 상황을 보낼 수 있어요.';
    const retention=!prefs?'이 기기의 설정을 확인할 수 없어요.':!prefs.chat?'꺼져 있어요. 새 대화는 보관함에 남기지 않아요.':
      sessionOnly?'켜져 있어요. 지금은 기기 저장을 확인할 수 없어요.':'켜져 있어요. 새로 나눈 일반 대화를 이 기기에 보관해요.';
    const fields=[
      ['이 방의 주민',['나',...participants].join(', ')+'\n원문은 다른 주민의 대화창에 옮겨지지 않아요.'],
      ['모델 전송',transmission],['대화 보관',retention],
      ['방별 삭제','기억 설정에서 방을 골라 지워요. 삭제가 완료되면 이 기기의 대화창과 보관함에서 이전 원문을 다시 열 수 없어요.']
    ];
    const rows=document.createDocumentFragment();
    for(const [name,value] of fields){
      const term=document.createElement('dt'),detail=document.createElement('dd');
      term.textContent=name;detail.textContent=value;rows.append(term,detail);
    }
    list.replaceChildren(rows);
  }
  function phoneSetup(parent,ready){
    const pack=()=>{try{return phone?.packageStatus?.()||phoneStatus();}catch(_){return 'unavailable';}};
    const state=pack();
    if(!['downloadable','downloading','upgrade'].includes(state))return;
    const button=document.createElement('button');
    button.type='button';button.className='dm-text-link';parent.append(button);
    const poll=()=>{
      if(!button.isConnected)return;
      const now=pack();
      if(now==='available'||now==='ready'){
        button.remove();if(ready)ready();return;
      }
      button.disabled=now==='downloading';
      const progress=phone.progress();
      if(button.disabled){button.textContent='휴대폰 대화 모델 받는 중 '+progress+'%';setTimeout(poll,1000);}
      else button.textContent=progress?'다운로드 다시 시도, 저장 공간과 연결을 확인해 주세요':(now==='upgrade'?'한국어 대화 모델 업데이트 1.43GB':'휴대폰 대화 모델 받기 1.43GB');
    };
    button.onclick=()=>{phone.prepare();poll();};
    poll();
  }
  function settings(parent){
    const box=document.createElement('details'),title=document.createElement('summary'),target=document.createElement('div');
    box.className='km-topics dialogue-options';title.textContent='주민 답장 방식';box.append(title,target);parent.append(box);
    box.ontoggle=async()=>{
      if(!box.open)return;
      const token=++seq;target.textContent='연결할 수 있는 모델을 확인하는 중…';const choices=await capabilities();
      if(!box.isConnected||!box.open||token!==seq)return;
      target.replaceChildren();const note=document.createElement('p');note.className='km-muted';
      note.textContent=phone&&choices.includes('device')?'휴대폰에서 생성하면 개인 문자와 단체 대화가 기기 안에서 이어져요.':choices.length?'선택한 뒤 보내는 말과 최근 대화, 주민의 마을 상황을 해당 모델에 전달해요. 밤 문자와 워치 기록은 기기에 남아요.':'이 환경에서는 기기 안의 기본 답장을 써요.';
      target.append(note);const labels={device:'휴대폰에서 생성',offline:'기본 답장',local:'이 컴퓨터의 모델에 보내기',cloud:'연결된 서버에 보내기'};
      const group='model-choice-'+seq;
      for(const m of ['offline',...choices]){
        const row=document.createElement('label'),input=document.createElement('input');row.className='km-switch';input.type='radio';input.name=group;input.value=m;
        input.checked=(choices.includes(mode)?mode:'offline')===m;input.onchange=()=>{if(input.checked)select(m);};row.append(input,document.createTextNode(labels[m]));target.append(row);
      }
      phoneSetup(target,()=>{box.ontoggle();});
      if(mode!=='offline'&&mode!=='device'&&!choices.includes(mode)){
        const forget=document.createElement('button');forget.type='button';forget.className='km-link';forget.textContent='모델 연결 선택 해제';forget.onclick=()=>{reset();forget.remove();};target.append(forget);
      }
    };
  }
  if(typeof window.addEventListener==='function'){
    window.addEventListener('storage',e=>{if(e.key===null||e.key===key){cancel();mode=e.key&&['local','cloud','offline','device'].includes(e.newValue)?e.newValue:phoneMode;}
      else if(e.key?.startsWith('kkuljam.village.scrapbook.v1/')||e.newValue===null&&(e.key?.startsWith('kkuljam.village.dm.v1/')||e.key?.startsWith('kkuljam.group.v1/')))cancel();});
    window.addEventListener('pagehide',()=>cancel());
  }
  window.KkulDialogue=Object.freeze({setDiagnostics,startTurn,finishTurn,lastTurn:()=>lastTurn&&JSON.parse(JSON.stringify(lastTurn)),settings,phoneSetup,roomInfo,missingRecall,canSend,busy:scope=>running.has(scope),sources:scope=>[...(sourceIds.get(scope)||[])],openEncounter,observe,seed,generate,intent,pause,wantsNoAdvice,fixEcho,memoryEpoch:()=>epoch,riskText,privateLine:text=>privateTurn(text),trace:()=>lastTrace&&JSON.parse(JSON.stringify(lastTrace)),drugScope,checkedRecently,riskAsk,riskLevel,bodyAlarm,sceneFor:(scope,id,text,opts={})=>{const p=window.KkuljamCompanions?.list.find(r=>r.id===id);return p?JSON.parse(JSON.stringify(buildScene(scope,id,text,opts,mode,p).scene)):null;},postFilter:(data,scene,id,strained)=>{const v=vet(data,scene,id,!!strained);return {lines:v.lines,drop:v.drop,family:v.drop?.family||null,repaired:v.repaired,cut:v.cut};},roomRecall,isRecall:t=>recallRequest(String(t||''))||restates(String(t||'')),eligible,grounding,policyReply,sleepCue,polite,afterGoodbye,safety,absentPlace,strain,calm,fallback,recovery,foodReview,cancel,reset,capabilities,mode:()=>mode,lastResult:()=>lastResult});
}());
