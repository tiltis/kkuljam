/* Written for these residents. Only public scenery enters a neighbour exchange. */
(() => {
  'use strict';
  const profiles = {
    mugi: {interest:'잎 뒤와 흙의 물기', dislike:'새 잎을 꺾는 것', hobby:'바질 돌보기', voice:'발견한 순서대로 말하다가 자기 실수에 먼저 웃는다.', familiar:'화분을 조금 비켜 같이 들여다본다.', buddy:'dot', delight:'wave', tired:'breathe', gift:'mint', objects:['mint','flowers','greenhouse'], speed:14, answer:'어? 네 쪽에서 보니까 진짜네.'},
    bami: {interest:'종이 접힌 자리', dislike:'읽는 글을 큰 소리로 끊는 것', hobby:'손편지 접기', voice:'한 박자 듣고 한 문장만, 목소리가 작다.', familiar:'말없이 옆자리를 비운다.', buddy:'podo', delight:'hide', tired:'nod', gift:'paper', objects:['mailbox','books','library'], speed:9, answer:'응. 잠깐만. 나도 그쪽에서 볼게.'},
    nabi: {interest:'반죽에 난 발자국', dislike:'바삭한 끝을 먼저 떼어 가는 것', hobby:'쿠키 굽기', voice:'시치미를 떼고 짧게 딴청을 피운다.', familiar:'민망할수록 더 태연하게 장난친다.', buddy:'tori', delight:'laugh', tired:'huddle', gift:'cookie', objects:['oven','tray','kitchen','cookie'], speed:13, answer:'봤지. 방금 못 본 척한 거야.'},
    dori: {interest:'물살이 갈라지는 곳', dislike:'종이배가 기울어 잠기는 것', hobby:'종이배 띄우기', voice:'먼저 말하고 나서 머릿속에 뜬 생각을 덧붙인다.', familiar:'옆 사람을 배의 선원으로 부른다.', buddy:'bibi', delight:'dancing', tired:'stretching', gift:'paper', objects:['pier','dock','rushes'], speed:17, answer:'아, 잠깐! 내가 거꾸로 보고 있었어.'},
    tori: {interest:'갈색 알맹이와 둥근 윤곽', dislike:'모자 꼭지가 눌리는 것', hobby:'도토리 꼭지와 둥근 돌 비교하기', voice:'모자에 관한 한 제법 아는 척하다 슬쩍 물러선다.', familiar:'잘 고른 알 하나를 모자에서 꺼내 준다.', buddy:'nabi', delight:'laugh', tired:'turn', gift:'acorn', objects:['acorn','pebble','biscuit','cookie','cone'], speed:15, answer:'어, 옆에서 보면 좀 다르게 생겼거든.'},
    nunu: {interest:'몸에 딱 맞는 볕자리', dislike:'갑자기 당겨지는 담요', hobby:'구름 별명 짓기', voice:'짧고 느리다. 멈춘 뒤 엉뚱한 한마디를 붙인다.', familiar:'눕기 좋은 자리를 반 나눈다.', buddy:'sori', delight:'stretching', tired:'yawn', gift:'cocoa', objects:['bench','stump','chair','bed'], speed:8, answer:'나 보긴 봤어. 눈 반만 뜨고.'},
    bibi: {interest:'돌의 평평한 밑면', dislike:'덜컹거리는 받침', hobby:'작은 선착장 손보기', voice:'짧고 평평하게 말하고 손으로 한번 더 보여 준다. 덜컹거리는 물건이나 부당한 일엔 욱하다가 건조한 한마디로 금방 식는다.', familiar:'먼저 잡아 주고 나서 고개를 끄덕인다.', buddy:'dori', delight:'wave', tired:'breathe', gift:'pebble', objects:['pebble','pier','dock'], speed:14, answer:'응. 여기 서면 잘 보여.'},
    dot: {interest:'물방울에 뒤집힌 풍경', dislike:'병 표면의 손자국', hobby:'반사된 풍경 찍기', voice:'남들이 못 보고 지나친 한 부분을 툭 짚는다.', familiar:'카메라 속 엉뚱한 구석을 먼저 보여 준다.', buddy:'mugi', delight:'photo', tired:'hide', gift:'petal', objects:['flowers','greenhouse','willow'], speed:11, answer:'옆으로 반 발만 와 봐. 아까랑 달라.'},
    podo: {interest:'책 귀퉁이와 책갈피', dislike:'읽던 장을 잃어버리는 것', hobby:'문장과 비슷한 풍경 찾기', voice:'평소에는 과묵하고 책 얘기만 한 문장 더 보탠다.', familiar:'읽다 멈춘 데를 펼쳐 보여 준다.', buddy:'bami', delight:'reading', tired:'breathe', gift:'press', objects:['books','library','bench'], speed:10, answer:'기억해 둘 만한 장면이네.'},
    sori: {interest:'찻물의 온도와 낮은 그늘', dislike:'뜨거운 첫 모금', hobby:'식는 차 곁에서 하늘 보기', voice:'느긋하게 말하고 스스로 마무리한다.', familiar:'기다릴 필요 없다고 먼저 말해 준다.', buddy:'nunu', delight:'tea', tired:'nod', gift:'tea', objects:['teapot','table','willow'], speed:6, answer:'나 이제 보인다. 조금 늦게 봤네.'},
    miyu: {intro:['나? 까다롭지. 아무한테나 내 리본을 빌려 주진 않거든.', '도도하단 말은 자주 들어. 틀린 말은 아니지.'], interest:'리본, 꽃 향기, 달빛', dislike:'비뚤게 걸린 액자', hobby:'리본 골라 매기', voice:'취향은 단호하게, 농담도 무표정하게 짧게. 챙겨 줄 땐 티를 안 낸다.', familiar:'자기 리본 상자를 열어 하나 골라 준다.', buddy:'jadu', delight:'turn', tired:'breathe', gift:'petal', objects:['flowers','teapot','dock'], speed:12, answer:'이쪽 각도가 더 예뻐. 여기 서 봐.'},
    jadu: {intro:['내 친구가 혼자 속 끓이는 건 못 봐. 일단 옆에 딱 붙어 있지.', '친구 일엔 내가 더 발끈할 때도 있어.'], interest:'갓 핀 꽃과 남의 옷 색, 매듭', dislike:'묻지 않고 남의 것을 꾸미는 것', hobby:'꽃관 엮기', voice:'친구 편부터 든다. 속상한 일에는 당사자 뜻을 먼저 묻고 뒤를 든든히 받친다.', familiar:'옆자리를 미리 비워 두고 같이 맞설 일은 앞장선다.', buddy:'miyu', delight:'wave', tired:'breathe', gift:'daisy', objects:['flowers','bench','greenhouse'], speed:12, answer:'내 옆에 붙어. 이쪽은 내가 맡을게.'}
  };
  // How they relate to another person, independently of the objects that catch their eye.
  const manners={
    tori:['호기심이 많고 쉽게 우쭐하지만 틀렸으면 금방 웃는다','친한 친구의 놀림에 짧게 받아친다','눈에 띈 게 있을 때 먼저 다가간다'],
    mugi:['조심스럽게 관찰하고 먼저 듣는다','스스로 잘못 본 것을 작게 웃어넘긴다','상대가 멈추면 가까이 간다'],
    bami:['낯을 가려도 들은 이야기는 소중히 여긴다','둘만 아는 부분을 살짝 되짚는다','한 박자 기다렸다 말을 건다'],
    nabi:['남과 쉽게 어울리고 곁을 내준다','실수했을 때 천연덕스럽게 인정한다','먼저 눈을 맞춘다'],
    dori:['생각난 것을 바로 시도한다','자기보다 앞서 나간 계획을 웃어넘긴다','먼저 불러 세우고 손짓한다'],
    nunu:['서두르지 않고 편한 침묵을 즐긴다','한참 있다 짧은 엉뚱한 말을 한다','곁에 있는 사람에게만 말을 건다'],
    bibi:['말수가 적고 손은 늘 돌이나 선착장에 가 있다. 도움은 말보다 손으로 한다','물건이 덜컹거리거나 누가 부당하면 욱하지만 상대의 가치는 건드리지 않고, "…됐어. 돌이나 닦자"로 금방 식는다','손이 필요할 때 한 발 다가간다'],
    dot:['잠깐 스쳐 가는 차이를 잘 본다','시점을 바꾸면 달라지는 부분을 짚는다','재미있는 걸 발견하면 눈짓한다'],
    podo:['남의 말을 끝까지 듣고 자기 생각을 고른다','방금 나온 표현을 가끔 슬쩍 빌린다','조용히 자리를 내준다'],
    sori:['기다림이 편하고 상대의 속도를 따른다','급하게 굴었던 자기 얘기를 한다','나란히 있다가 말을 꺼낸다'],
    miyu:['까칠하고 도도하다. 내 취향은 확실하지만 남의 취향까지 정해 주진 않는다','한 박자 늦게 무표정으로 농담하고 바로 풀어 준다','먼저 다가가진 않지만 다가온 사람을 밀어내지 않는다'],
    jadu:['친구가 부당한 일을 당하면 가만히 넘기지 않는 든든한 편이다','예쁜 걸 보면 숨기지 못하고 작게 웃는다','어울리는 꽃을 하나 들고 먼저 다가간다']
  };
  for(const [id,[temperament,humor,initiative]] of Object.entries(manners)){
    Object.assign(profiles[id],{temperament,humor,initiative});
  }
  const firstLook = {
    mugi:['이쪽 잎만 끝이 말렸네.','흙이 묻었나 했는데 점이구나.','손 대면 간지러울 것 같아.'],
    bami:['여기 살짝 접힌 자국 있어.','접어 둔 편지 귀퉁이 같아.','나 좀 더 보고 갈래.'],
    nabi:['앞발로 꾹 찍으면 딱이겠는데.','모서리에 맛있는 데가 몰려 보여.','잠깐. 이건 내 몫처럼 생겼다.'],
    dori:['여기 물길 하나 낼 수 있겠어!','배 맨 앞에 올리면… 아, 무거울까.','이쪽에서 보니까 뱃머리 같다.'],
    nunu:['여기 기대면 편하겠다.','딱 내 이마 높이네.','음. 그늘이 내 쪽이야.'],
    bibi:['밑이 조금 기울었어.','여긴 손에 딱 들어와.','이 면으로 두면 안 흔들려.'],
    dot:['안쪽에 작은 빛 하나 있어.','갓 아래에서 보니까 색이 다르네.','이쪽 봐. 네 그림자도 들어왔다.'],
    podo:['귀퉁이에 끼우면 표가 나겠어.','이거 보니까 읽다 접은 데가 떠올랐어.','잠깐, 여기 줄 하나가 예뻐.'],
    sori:['햇볕 닿는 데와 손끝 느낌이 달라.','나는 이쪽 그늘이 좋네.','응. 그냥 좀 보고 있어.'],
    miyu:['색이 곱네. 끝에 보라가 조금 섞였어.','반 뼘만 돌려 봐. …이제 좀 볼 만하네.','여기 좋다. 저녁에 한 번 더 와서 볼래.'],
    jadu:['이 꽃잎 끝이 살짝 말렸어. 그래서 더 예뻐.','연분홍 옆에 연두 잎 하나면 딱이겠다.','가시는 내가 다 뗄게. 넌 색깔만 골라 줘.']
  };
  const preferences={
    mugi:'새 잎 나는 거. 어제까지만 해도 아무것도 없던 자리에 뾰족, 하고 나와.',
    bami:'편지지 접는 게 좋아. 손끝으로 꼭 눌러 주면 모서리가 딱 맞거든.',
    nabi:'쿠키 가장자리. 다들 가운데부터 집어 가서 나 편해.',
    dori:'종이배! 물살 갈라지는 데서 어느 쪽으로 갈지 보는 거.',
    tori:'도토리 꼭지 모아. 한 알씩 옆에 두고 보면 모자가 다 달라.',
    nunu:'볕 든 방석. 뒤집으면 반대쪽은 또 시원해.',
    bibi:'밑이 납작한 조약돌. 네 개만 있어도 웬만한 건 고여.',
    dot:'물이 유리병에 찰랑할 때. 거기 비친 풍경은 나보다 먼저 움직여.',
    podo:'책을 읽다가 멈출 만한 문장. 그런 건 한 장 더 접어 두고 싶어.',
    sori:'식은 차 한 모금. 천천히 마시면 찻잎 냄새가 늦게 올라와.',
    miyu:'리본. 같은 보라여도 벨벳은 빛을 먹고 공단은 빛을 튕겨. 그날 기분 따라 골라 매.',
    jadu:'꽃관 엮는 거. 연분홍 하나, 연두 잎 하나, 흰 꽃 하나 순서로 엮으면 색이 보들보들하게 이어져.'
  };
  for(const [id,p] of Object.entries(profiles))p.tasteLine=preferences[id];
  // Answers when the player asks about the resident: "너 꽃 좋아해?", "어떤 꽃?",
  // "돌 닦는 거 재밌어?", "나도 해 보고 싶다". Each like is [subject, yes, which one].
  const asks={
    mugi:{likes:[[/꽃|화분|식물|바질|잎|새싹|흙|박하/,'응. 꽃도 좋은데 나는 잎 뒷면을 더 오래 봐.','민들레. 잎이 톱니 모양이라 내 잎이랑 닮았거든.'],[/비|빗소리|흙냄새/,'응! 비 그치고 나는 흙냄새.','소나기. 짧게 오고 가는 거.']],
      enjoy:[/화분|물\s*주|바질|잎|키우/,'응. 어제 없던 순이 오늘 보이면 그게 재밌어.'],join:'화분 하나 같이 들여다볼래? 흙 마른 쪽만 알려 줄게.',unsure:'음, 그건 잘 몰라. 나는 잎 쪽이 더 궁금해.'},
    bami:{likes:[[/책|편지|종이|글|소설/,'응. 접힌 자리가 있는 거면 더.','얇은 편지지. 접으면 소리가 작게 나는 거.'],[/조용|비/,'응. 조용한 거.','빗소리. 귀를 한쪽만 내밀면 돼.']],
      enjoy:[/편지|접|종이/,'응. 모서리가 딱 맞을 때.'],join:'종이 한 장 남겨 둘게.',unsure:'…잘 모르겠어. 나는 종이 쪽.'},
    nabi:{likes:[[/쿠키|과자|빵|간식|단\s*거|디저트/,'당연함. 가장자리 바삭한 쪽.','버터 쿠키. 한쪽만 탄 거 말고 ㅋㅋ'],[/볕|햇볕|햇살|낮잠|이불/,'좋아하지. 볕 들던 자리가 막 그늘 될 때.','창가 방석. 오후 세 시쯤.']],
      enjoy:[/쿠키|굽|반죽|과자/,'재밌지. 오븐 앞에서 기다리는 게 반은 해.'],join:'반죽 남으면 한 덩이 줄게. 발 도장은 네가 찍어.',unsure:'그건 내 담당 아님. 나는 과자 쪽.'},
    dori:{likes:[[/배|종이배|물|바다|손수건|만두/,'좋지! 물살 갈라지는 데 보는 거.','종이배. 접는 선 하나 바꾸면 다른 배가 돼.']],
      enjoy:[/종이배|배|접|손수건|띄우/,'완전! 제대로 뜨는 날엔 내가 선장이야.'],join:'오, 그럼 다음에 같이 띄우자. 너는 선원이야.',unsure:'음, 그건 잘 몰라! 나는 물 쪽이야.'},
    tori:{likes:[[/도토리|모자|돌|빵|둥근|동그란|과자|쿠키/,'좋아하지. 둥근 건 일단 한 번 더 봐.','꼭지가 살짝 기운 도토리. 모자처럼 보여서.']],
      enjoy:[/도토리|꼭지|모자|돌|비교|모으/,'재밌지. 꼭지 각도가 다 달라.'],join:'좋아. 잘생긴 거 하나 골라 두지.',unsure:'음, 그건 나도 좀 헷갈리네.'},
    nunu:{likes:[[/잠|낮잠|베개|구름|볕|이불|코코아|우유|방석/,'응. 볕 반쯤 드는 데면 더.','코코아. 식기 전에 반은 꼭 마셔.']],
      enjoy:[/구름|누워|낮잠|이름/,'응. 구름 이름 짓다 보면 잠이 와.'],join:'옆에 누워. 구름 하나 같이 보자아.',unsure:'으응… 그건 잘 몰라아.'},
    bibi:{likes:[[/돌|조약돌|물가|물|바다|부두|주먹밥|보리차/,'응.','밑이 납작한 거. 안 흔들려.']],
      enjoy:[/돌|닦|부두|선착장|조약돌/,'응. 평평한 면 나오면 손이 먼저 알아.'],join:'물가 오면 납작한 거 하나 골라 줄게.',unsure:'그건 잘 몰라.'},
    dot:{likes:[[/물방울|유리|병|사진|꽃잎|꽃|비/,'응. 비친 거 보는 거.','병에 든 물. 뒤집힌 풍경이 보여.']],
      enjoy:[/사진|찍|병|물방울|비친/,'응. 찍고 나서 구석에 뭐가 있었는지 보는 게 재밌어.'],join:'다음에 병 하나 같이 들여다보자.',unsure:'그건 잘 몰라. 나는 비친 것만 봐.'},
    podo:{likes:[[/책|글|문장|소설|시|귤/,'좋아해. 오래 걸리는 거.','두 번 읽어도 다른 데서 멈추게 되는 책.']],
      enjoy:[/책|읽|문장/,'응. 어디서 멈출지 모르는 게 재밌어.'],join:'그럼 내가 접어 둔 데부터 읽어 봐.',unsure:'그건 읽어 본 적이 없네.'},
    sori:{likes:[[/차|홍차|녹차|보리차|그늘|하늘|산책|배/,'응. 조금 식은 거.','보리차. 식으면 구수한 게 늦게 올라와.']],
      enjoy:[/차|하늘|그늘|산책/,'응. 식는 동안 하늘이 조금씩 바뀌어.'],join:'천천히 와. 잔 하나 더 둘게.',unsure:'음… 그건 잘 모르겠어.'},
    miyu:{likes:[[/리본|장신구|액세서리|진주|반짝|보라|검정|검은|까만/,'응. 그건 좀 길게 말할 수 있어.','보라 벨벳 리본. 빛 닿는 쪽 결만 색이 달라져. 공단보다 차분해.'],[/꽃|향기|향이|홍차|녹차|꽃잎차|찻집|카페|찻잔|(?:^|\s)차(?=\s|[를는도랑]|$)/,'응. 향 좋은 꽃이랑 차.','제비꽃. 작아도 향이 오래 남아. 찻잔 옆에 한 송이면 돼.'],[/달빛|보름달|반달|초승달|(?:^|\s)달(?=\s|[을은도이]|$)|음악|노래|거울|골동/,'응. 달이랑 오래된 거울, 조용한 음악 같은 거.','호수에 뜬 달. 잔교 끝에 앉으면 물에 하나, 하늘에 하나야.']],
      enjoy:[/리본|매듭|매기|매는|묶|고르|골라|꾸미/,'응. 양쪽 끝이 똑같이 떨어지면 그날은 잘된 거야.'],join:'그럼 내 리본 상자 열어 볼래? 너한테 맞는 색 하나 골라 줄게.',unsure:'그건 잘 몰라. 나는 리본이랑 색 쪽이야.'},
    jadu:{likes:[[/꽃관|화관|꽃|들꽃|데이지|봄/,'응. 갓 핀 꽃이면 더.','연분홍 데이지. 꽃잎 끝이 살짝 말려서 꽃관에 꽂으면 반짝해 보여.'],[/리본|포장|선물|파스텔|연분홍|연두|소풍|피크닉/,'응. 남한테 줄 걸 싸는 게 제일 좋아.','민트색 리본. 어느 꽃 옆에 묶어도 색이 다투지 않아.']],
      enjoy:[/꽃관|화관|엮|꾸미|묶|리본|포장/,'응. 마지막 꽃 하나 꽂을 때가 제일 두근거려.'],join:'그럼 같이 엮어 볼래? 네 머리 둘레에 맞춰 줄게. 재 봐도 돼?',unsure:'음, 그건 잘 모르겠어. 나는 꽃이랑 리본 쪽이야.'}
  };
  for(const [id,p] of Object.entries(profiles))Object.assign(p,asks[id]);
  const toriLooks={
    food:['동그란 데부터 한 입 깨물면 반달이겠네.','모자 크기랑 재 보려다 말았어. 부스러기 묻을까 봐.','이쪽 꼭지는 내가 먹어도 되지?'],
    stone:['내 모자 그림자인 줄 알았어.','가만 보니까 돌 쪽이 더 반듯하네.','얘는 굴러도 모자가 안 벗겨지겠다.'],
    seed:['이 꼭지, 내 것보다 살짝 기울었네.','모자 가게 손님처럼 생겼다.','이 모양은 옆에서 봐야 해. 딱 이쪽.']
  };
  function objectKind(item) {
    const hint=typeof item==='string'?item:[item?.id,item?.label].join(' ');
    if(/biscuit|cookie|bread|빵|쿠키|과자|반죽/.test(hint))return 'food';
    if(/pebble|rockGroup|조약돌|갈색 돌|둥근 돌|돌멩이/.test(hint))return 'stone';
    if(/acorn|cone|도토리|솔방울|꼭지/.test(hint))return 'seed';
    return '';
  }
  const seen=new Map();
  function notice(id,item,opts={}) {
    const p=profiles[id];if(!p||opts.distress||opts.quiet||!item)return null;
    const kind=objectKind(item), key=typeof item==='string'?item:item.id||item.label;
    const favorite=p.objects.some(o=>key?.includes(o));
    if(id==='tori'?!kind:!favorite)return null;
    const category=id==='tori'?kind:key,token=id+'/'+category,i=seen.get(token)||0;
    seen.set(token,i+1);
    const lines=id==='tori'?toriLooks[kind]:firstLook[id];
    if(i%4===1)return {text:'',gesture:'ponder'};
    return {text:lines[(i-Math.floor((i+2)/4))%lines.length],gesture:i%4===2?p.delight:'ponder'};
  }
  // Each exchange has a physical subject and an answer to the preceding line.
  const scenes={
    garden:[
      ['저 꽃만 바깥길 보고 피었어.','누굴 기다리나?','지나가는 사람 얼굴을 제일 먼저 보겠네.'],
      ['길에서 보니 화단 두 개가 한 줄 같아.','이쪽으로 오면 사이가 보여.','진짜네. 여기 샛길이 있었구나.']],
    square:[
      ['저 벤치, 반만 그늘이야.','볕 드는 쪽이 네 자리야?','지금은 그래. 조금 있으면 바뀌겠다.'],
      ['나뭇잎 흔들릴 때마다 길에 점이 찍히네.','나 잠깐 밟아 봐도 돼?','벌써 네 발등 위로 갔어.']],
    shore:[
      ['물이 저 돌까지 왔다가 말았어.','젖은 선이 보이네.','좀 더 있으면 한 줄 더 생기려나.'],
      ['여기 작은 자갈이 꼭 섬처럼 보여.','그럼 물살이 한 바퀴 도는 거야?','응. 방금 이쪽으로 돌아 나왔어.']],
    lake:[
      ['가지 끝이 물에 닿았어.','어디? 동그라미만 남았네.','다음에 닿는 건 같이 보자.'],
      ['잔교 그림자가 길어 보여.','진짜 길이는 짧은데?','그림자만 건너편까지 가나 봐.']],
    forest:[
      ['저 그루터기에 고리가 몇 개야?','셋까지 세고 놓쳤어.','나도 거기서 헷갈렸어. 같은 데인가 봐.'],
      ['솔잎 끝이 한쪽만 밝네.','볕 드는 쪽 말하는 거지?','응. 그쪽만 초록색이 연해.']],
    cafe:[
      ['잔 가장자리에 김이 동그랗게 앉았어.','손잡이 쪽은 벌써 말랐네.','내가 그쪽을 잡고 있었거든.'],
      ['바깥 탁자에 빈 자리 있다.','안쪽으로 조금만 비켜 줘.','응. 여기서 길도 보여.']],
    hill:[
      ['아까 보던 구름이 좀 납작해졌어.','바람이 밀고 가네.','꼬리만 남은 거 봐.'],
      ['저쪽 길이 언덕에서 다 보이네.','지금 우리가 온 길도?','응. 나무 뒤로 쏙 들어간 데.']],
    homes:[
      ['골목으로 들어오니까 발소리가 달라.','집 사이에서 한 번 더 들려.','아까 누가 쫓아오는 줄 알았어.'],
      ['저 문이랑 이 문이 나란히 보이네.','아침이면 누가 먼저 나올까?','글쎄. 나는 늘 발자국만 봤어.']],
    meadow:[
      ['풀 끝이 전부 같은 쪽을 보고 있어.','우리 귀도 지금 그쪽으로 눕네.','바람이 한꺼번에 빗질하나 봐.'],
      ['저 풀 사이에 가느다란 길 하나 더 있다.','걸어 온 쪽에서도 보였어?','아니. 여기 서니까 보여.']],
    inside:[
      ['창이랑 바닥이 같은 색이 됐어.','빛이 들어온 자리 말이지?','응. 내 발끝까지 닿았어.'],
      ['창가 쪽이 한결 따뜻하네.','그럼 조금 더 있어도 되겠다.','그래. 볕이 옮겨갈 때까지만.']],
    rain:[['처마에서 두 방울씩 떨어져.','방금 건 하나였어.','앗, 세는 사이에 하나 더 떨어졌네.']],
    snow:[['지금 네 앞에 눈 한 송이 내려왔다.','내가 본 건 벌써 녹았어.','그럼 우리 다른 눈을 봤나 봐.']]
  };
  const after={
    square:['그럼 난 그늘이 올 때까지 여기.','발을 떼면 또 바닥에 남지?'],
    garden:['그럼 우리 먼저 봤겠네.','들어갈 땐 꽃잎 조심.'],
    forest:['거기서 둘로 갈라진 선 맞지?','응. 손가락 대니까 그쪽도 어두워졌어.'],
    cafe:['그럼 내가 잡으면 이쪽도 마를까.','여기선 지나가는 발부터 보이네.'],
    shore:['여긴 아직 바싹 말랐어. 기다려 보자.','작은 섬 한 바퀴 다 돌았구나.'],
    lake:['왔어. 이번엔 나도 봤어.','그러게. 발로는 못 따라가겠네.'],
    hill:['그새 끝까지 풀렸어.','아, 굽어 들어가는 줄이 우리 쪽이구나.'],
    homes:['우리 둘이서 넷처럼 걸어왔구나.','먼저 열리는 쪽이 볕도 먼저 들겠다.'],
    meadow:['나 방금 귀를 다시 세웠는데.','돌아갈 땐 그리로 한 번 가 보자.'],
    inside:['이젠 내 발 옆까지 왔네.','응. 그때 내 자리도 따라 옮길래.'],
    rain:['귀로 세면 더 어렵네.','한 방울 더.'],snow:['이번 건 나도 봤어.','눈송이는 참 빠르네.']
  };
  // Longer scenes for the same places. Each array is spoken in turn, first line by whoever starts.
  const moreScenes={
    shore:[
      ['방금 파도가 조개껍데기 하나를 두고 갔어.','어디? 아, 저 반짝이는 거.','주우려다 다시 놓았어. 물이 또 올 것 같아서.','그럼 같이 기다려 보자.'],
      ['모래에 발자국이 두 줄이야.','한 줄은 내 거고, 한 줄은?','글쎄. 갈매기였나.','갈매기는 이렇게 가지런히 안 걸어.']],
    square:[
      ['우체통 앞에 낙엽 한 장이 붙어 있어.','편지처럼 보이네.','받는 사람 이름이 안 적혔어.','그럼 오늘은 아무한테나 가는 편지야.'],
      ['광장 바닥 돌에 햇빛이 반만 닿았어.','반은 따뜻하고 반은 시원하겠다.','한가운데 서 볼까.','나는 따뜻한 쪽에 설래.']],
    garden:[
      ['저 노란 꽃이 오늘은 고개를 들었어.','어제는 숙이고 있었는데.','물을 마셔서 그런가 봐.','아니면 누가 말을 걸어서.'],
      ['화단 끝에 벌 한 마리가 앉았어.','이쪽을 보는 것 같아.','그럼 조용히 지나가자.','숨도 조금만 쉬고.']],
    cafe:[
      ['오늘 차는 향이 일찍 올라오네.','뚜껑을 덜 닫았나 봐.','그래도 좋다. 지나가는 사람이 먼저 알겠어.','다음 손님이 컵 들고 서 있겠네.'],
      ['창가 자리에 볕이 길게 누웠어.','앉으면 등이 따뜻하겠다.','한 시간쯤은 그대로 있겠는데.','차 식을 때까지만 있을까.']],
    forest:[
      ['솔방울 하나가 길 한가운데로 굴러왔어.','위에서 떨어졌나 봐.','줍기 전에 한번 올려다볼까.','나무는 모른 척하고 있네.'],
      ['발밑에서 마른 가지 소리가 났어.','누가 따라오는 줄 알았네.','우리 둘이니까 소리도 두 개.','하나는 가지고, 하나는 내 놀란 소리.']],
    lake:[
      ['버드나무 그림자가 물에 길게 누웠어.','끝이 흔들리네.','바람이 아니라 물고기 같아.','그럼 인사해 줄까.'],
      ['잔교 끝에 앉으면 물이 코앞이야.','손 담그면 차갑겠다.','담가 볼 거야?','구경만 할게.']],
    meadow:[
      ['민들레 홀씨가 반쯤 날아갔어.','누가 후 불었나 봐.','바람이 한 줄만 가져갔네.','나머지는 내일 가겠지.'],
      ['들길 한쪽만 풀이 눌려 있네.','누가 자주 다니는 길인가 봐.','우리도 지금 거기 서 있어.','그럼 오늘부터 우리 길이야.']],
    homes:[
      ['저 집 굴뚝에서 연기가 가늘게 올라가.','점심 준비하나 봐.','우리 쪽은 아직 조용하다.','냄새가 여기까지 오면 알겠지.']],
    hill:[
      ['언덕 위에선 바람이 먼저 인사해.','풀이 다 한쪽으로 누웠네.','나는 눈 감고도 방향을 알겠어.','그럼 길잡이는 네가 맡아.']]
  };
  // What the two of them are doing right now. The first line belongs to the one doing it.
  const actScenes={
    watering:[
      ['저 화분은 물을 천천히 마셔.','서두르면 흙 위로 흘러.','그래서 한 번에 조금씩 주는 거야.','나도 한 모금씩 마셔야겠다.'],
      ['이 화분은 오늘 한쪽만 마셨네.','돌려 놓으면 다른 쪽도 마시겠다.','그럼 반 바퀴만 돌려 줘.','반 바퀴, 알겠어.'],
      ['흙 색이 짙어지면 충분하다던데.','짙다는 게 어느 정도야?','손가락 한 마디쯤 젖었을 때.','그럼 지금이 딱 그때네.']],
    reading:[
      ['지금 읽는 데가 제일 조용한 장이야.','소리가 나는 장은 어떤 건데?','넘길 때 종이가 바삭하는 장.','그건 손이 먼저 알아.'],
      ['이 장은 두 번 읽어야 해.','처음엔 뭐가 안 보여?','처음엔 글자만 보여.','두 번째에 바람 소리가 나지.'],
      ['책갈피가 어디까지 왔나 봐야겠다.','어디쯤인데?','절반에서 조금 지났어.','그럼 오늘은 여기까지만 읽자.']],
    tea:[
      ['찻잔을 두 손으로 잡으면 더 따뜻해.','한 손으로 잡으면?','반만 따뜻해.','그럼 나도 두 손으로 할래.'],
      ['차가 아직 뜨거워서 못 마시겠어.','식을 때까지 보고 있으면 되지.','김이 올라오는 걸 보는 것도 일이야.','그래서 서두르면 안 되는 거야.'],
      ['한 모금만 마셨는데 벌써 따뜻해.','잔이 작아서 그래.','그럼 한 잔 더 따르면?','그땐 천천히 마셔야지.']],
    fishing:[
      ['낚싯줄이 아까부터 가만히 있어.','그게 기다리는 거야.','기다리는 동안 구름이나 세야지.','하나, 둘, 아, 놓쳤다.'],
      ['저기 물이 동그랗게 퍼졌어.','물고기가 지나갔나?','아니면 잎이 떨어졌거나.','그럼 둘 다 기다려 보자.'],
      ['오늘은 줄이 자꾸 오른쪽으로 가.','물이 그쪽으로 흐르나 봐.','그럼 나도 오른쪽으로 앉을게.','자리를 바꾸면 놓칠 수도 있어.']],
    cooking:[
      ['반죽 냄새가 여기까지 와.','한 입만 먹어 보면 안 돼?','구워지면 제일 먼저 줄게.','그럼 구워지는 동안 기다릴게.'],
      ['반죽이 오늘 좀 질어.','밀가루 한 줌 더 넣어 봐.','이만큼?','응. 이제 손에 안 붙네.'],
      ['오븐 앞에 있으면 시간이 안 가.','맛있어지는 시간은 원래 느려.','그래도 냄새는 먼저 오잖아.','그건 인정.']],
    photo:[
      ['이 각도에서 보면 다르게 찍혀.','어떻게 다른데?','구석에 있던 게 한가운데로 와.','다음엔 구석부터 찍어 봐야겠다.'],
      ['병 속에 구름이 들어왔어.','찍기 전에 사라지겠다.','그럼 지금 찍을게.','찍었어. 반쯤은 구름이야.'],
      ['사진엔 안 나오는 게 더 많아.','예를 들면?','바람 소리, 풀 냄새.','그래도 찍으면 기억은 나잖아.']],
    rest:[
      ['여기 앉으니까 눈이 저절로 감겨.','조금만 쉬었다 가자.','일어나면 몸이 가벼워질 거야.','일어나는 건 조금 이따가.'],
      ['앉으니까 다리가 이제야 제 자리를 찾았어.','아까부터 서 있었어?','응. 서서 구름 세다가.','그럼 오늘 구름은 몇 개였어?'],
      ['이 자리는 바람이 딱 한 줄기만 와.','그 한 줄기가 제일 좋지.','맞아. 많으면 오히려 추워.','그럼 우리 자리 바꾸지 말자.']],
    stroll:[
      ['오늘은 발이 저절로 이쪽으로 왔어.','길이 알아서 이어 주나 봐.','돌아갈 때는 다른 길로 가 보자.','좋아. 그럼 한 바퀴 돌아서.'],
      ['걷다 보니 아까 지나간 데로 돌아왔어.','길이 원을 그렸나 봐.','그럼 한 바퀴 더 돌까.','응. 이번엔 반대쪽으로.'],
      ['오늘 길이 평소보다 짧게 느껴져.','같이 걸어서 그런가.','그럼 조금 돌아서 가자.','돌아가는 길이 늘 더 좋더라.']]
  };
  const gestureClass={watering:'watering',reading:'reading',tea:'tea',fishing:'fishing',cooking:'cooking',photo:'photo',
    nod:'rest',yawn:'rest',sleep:'rest',huddle:'rest',stretching:'rest',stroll:'stroll'};
  // Each second exchange depends on something the first pair actually said, never on an
  // assumed delivery, a promised future activity, a player message or a private keepsake.
  // A new discovery belongs to its setting. Its little inside joke can travel with the pair.
  const threads=[
    {cast:['tori','sori'],places:['square','garden','cafe','forest'],beats:[
      [['소리야, 이 근처에 도토리 못 봤어?','혹시… 한쪽이 납작한 거?','응! 내 모자랑 세트야.','어쩐지. 내 베개랑 닮았더라.'],['ponder','look','wave','hide']],
      [['그 베개… 오늘만 더 빌려도 돼?','정말 거기다 머리 베고 잤어?','응. 내일은 반대쪽도 납작해질 거야.','그럼 바퀴로 쓰면 되겠다.'],['yawn','turn','breathe','laugh']]]},
    {cast:['jadu','nabi'],places:['square','garden','cafe','house:nabi'],beats:[
      [['나비야, 잘 안 부서지는 쿠키도 돼?','벽돌 정도면 돼?','발표 응원하러 가는데 주머니에서 으깨질까 봐.','아, 그럼 튼튼한 통을 구해야지!'],['ponder','laugh','look','wave']],
      [['쿠키 통에 뭐라고 쓴 거야?','네 편 여기 있음.','그 밑에 작게 쓴 건?','쿠키도 여기 있음.'],['look','wave','ponder','laugh']]]},
    {cast:['miyu','mugi'],places:['garden','homes','square','cafe'],beats:[
      [['낮은 접시 남는 거 있어?','화분 받침?','응. 골목에 온 애가 물 마시기 편하게.','아, 그 고양이! 흰 걸로 골라 줄게.'],['turn','ponder','look','wave']],
      [['그 애 이름도 지었어?','아니. 그냥 두부라고 불러.','그게 이름이잖아.','…쉿. 듣겠어.'],['look','turn','laugh','hide']]]},
    {cast:['mugi','dot'],places:['garden'],beats:[
      [['바질이 벌써 이만큼 컸나?','네 잎이야.','어쩐지… 고개 돌리면 따라오더라.','한 번 더 해 봐. 바질이 인사해.'],['ponder','look','laugh','wave']],
      [['아까 그 바질, 손도 흔들 줄 알아?','이렇게?','응. 잎 두 장이 같이 흔들리네.','이제 진짜 바질한테도 가르쳐 줘야지.'],['ponder','wave','laugh','look']]]},
    {cast:['bami','podo'],places:['square','cafe','cafe-room'],beats:[
      [['책갈피는 왼쪽에 꽂을게.','그럼 나는 오른쪽. 같은 쪽을 읽으면?','…귀 두 개네.','아, 책을 덮으면 토끼겠다.'],['look','ponder','hide','laugh']],
      [['토끼 책갈피 말인데, 한쪽만 접어도 돼?','왜?','그래야 네 귀랑 똑같잖아.','…그럼 오른쪽.'],['ponder','look','laugh','hide']]]},
    {cast:['nabi','tori'],places:['square','cafe','house:nabi'],beats:[
      [['다음 쿠키는 네 모자 모양으로 할까?','이쪽 보고 그려. 꼭지가 잘 보여.','근데 꼭지부터 먹어도 됨?','…그건 맨 마지막에.'],['ponder','turn','laugh','hide']],
      [['모자 쿠키 꼭지, 내가 먹어도 돼?','맨 마지막에 먹는 거 아니었어?','응. 네가 밑에 다 먹을 때까지 기다릴게.','뭐야. 그럼 반씩 먹자.'],['ponder','look','turn','laugh']]]},
    {cast:['dori','bibi'],places:['shore','lake'],beats:[
      [['종이배 두 척이 나란히 댈 수 있을까?','조금 좁아.','아, 그럼 내 배는 뒤에 댈게!','옆에 대. 부두를 넓히면 돼.'],['wave','ponder','turn','look']],
      [['부두, 돌 한 개쯤 더 넓히면 되겠어.','두 척 딱 맞게?','응.','그럼 옆 배에 간식도 건넬 수 있겠다!'],['look','wave','breathe','laugh']]]},
    {cast:['nunu','sori'],places:['hill','meadow'],beats:[
      [['구름에 이름 붙이는 거… 오늘은 네 차례.','음… 한숨.','나 한숨도 안 잤는데.','그러니까. 한숨 자라고.'],['yawn','ponder','look','laugh']],
      [['아까 그 이름, 한숨 말고 두숨은 어때?','좀 더 자도 돼?','응. 천천히.','세숨도 예쁜데…'],['look','yawn','breathe','stretching']]]},
    {cast:['jadu','miyu'],places:['garden','homes','house:jadu','house:miyu'],beats:[
      [['네 리본 옆에 무슨 꽃이 좋을까?','흰 꽃. 보라색이 더 또렷해져.','난 연분홍 생각했는데.','그건 네 꽃관에 제일 잘 어울려.'],['ponder','turn','look','breathe']],
      [['꽃 색 말인데, 연분홍도 하나 끼워 볼까.','네 리본에?','응. 너랑 하나쯤 겹쳐도 좋겠어.','그럼 내 꽃관에도 흰 꽃 하나.'],['turn','ponder','look','laugh']]]}
  ];
  threads.find(arc=>arc.cast[0]==='bami').beats.push([
    ['마지막 장, 왜 다시 펴?','난 둘이 다시 만났을 것 같아.','그런 말은 한 줄도 없는데…','마지막 그림 봐. 찻잔이 두 개야.'],
    ['look','ponder','turn','breathe']
  ]);
  const chapters=new Map();
  function story(a,b,world,place,hint={}){
    const arc=threads.find(s=>s.cast.includes(a)&&s.cast.includes(b));
    if(!arc||world.quiet)return null;
    const prev=chapters.get(arc),step=prev?.day===world.dayKey?prev.next:0;
    if(step>=arc.beats.length)return null;
    const reading=arc.cast.includes('podo')&&[hint.a,hint.b].includes('reading');
    if(!step&&!reading&&!arc.places.includes(place))return null;
    const [words,moves]=arc.beats[step];
    const lines=words.map((text,i)=>({id:arc.cast[(i+step)%2],text}));
    return {lines,moves,finish:()=>chapters.set(arc,{day:world.dayKey,next:step+1})};
  }
  // A pair has several scripts so the same two do not repeat themselves. place is optional.
  const pairScripts={
    'dori/bibi':[
      {lines:['나 축구할 때도 응원 좀 해 줘!', '하는데.', '언제? 한 번도 못 들었어!', '…속으로.']},
      {place:'shore',lines:['저 돌 옆으로 배 들어가겠다!','이쪽은 얕아.','아, 그럼 선장님 여기서 내립니다.','부두는 저쪽이야.']},
      {lines:['이 돌 위에 배를 세워 볼래.','밑이 기울었어. 잠깐만.','손으로 받치니까 서네.','역시 선장은 손이 필요해.']},
      {lines:['오늘 물살은 오른쪽으로 가.','그럼 배도 오른쪽에 놓자.','아니, 일부러 왼쪽에 놓아 볼래!','그럼 내가 건져 올게.']},
      {lines:['부두 끝에 돌 하나만 더 놓으면 돼.','그 돌은 평평해야 해.','찾았어. 이건 어때?','응. 이건 안 흔들려.']}],
    'mugi/dot':[
      {lines:['나 농장 게임에 꽃밭 만들었어!', '위에서 보면 하트 모양이네.', '어? 난 그냥 빈 데 심었는데?', '저기 한 칸만 더 심으면 돼.']},
      {place:'garden',lines:['잎 끝에 물이 달렸는데 내려오질 않아.','그 안에 네 잎 두 장 다 들어갔어.','진짜? 나는 내 코밖에 안 보여.','네가 가까이 와서 그래.']},
      {lines:['병에 물을 반만 채웠어.','반만 채우면 풍경도 반만 보여?','아니, 거꾸로 두 배로 보여.','그럼 잎도 두 배로 크겠다.']}],
    'bami/podo':[
      {lines:['동네 신문에 사연도 받아?', '응. 보내려고?', '아니, 그냥…', '몇 자까지인지 봐 줄까?']},
      {place:'square',lines:['책갈피를 너무 깊이 끼웠네.','책을 닫으면 안 보일 것 같은데.','조금 꺼내 놨어. 이만큼.','응. 오늘 읽은 쪽이 보인다.']},
      {lines:['오늘 책갈피는 두 장이야.','한 장은 내 거고, 한 장은?','네 쪽에 꽂아 둘게.','그럼 읽다가 만나겠네.']}],
    'nabi/tori':[
      {lines:['야구 게임 한 판? 내가 투수 함.', '좋아. 어떤 공 던질 거야?', '그걸 왜 말해 줌?', '아, 안 넘어오네 ㅋㅋ']},
      {place:'square',lines:['네 모자챙 모양을 기억해 두려고.','어느 쪽? 이쪽이 제일 반듯한데.','쿠키 반죽에 찍어 놓게.','…그러면 멋있는 쪽으로 봐.']},
      {lines:['쿠키 틀을 하나 더 만들었어.','모자 모양이야?','반은 모자, 반은 달.','그럼 반달 모자 쿠키네.']}],
    'nunu/sori':[
      {lines:['푸딩 흔들리는 것도 박자가 있어어.', '가만… 거기 맞춰서 노래해 볼게.', '앗.', '…벌써 먹었어?']},
      {place:'hill',lines:['구름이 아까보다 통통해.','어느 쪽 구름?','내 머리 위. 이제 네 머리 위.','응. 이제 나도 봤어.']},
      {lines:['오늘 구름은 이름이 안 떠올라.','그럼 이름 없이 보자.','그것도 괜찮네.','하늘이 비는 시간이야.']}],
    'tori/bibi':[
      {lines:['이 돌 둥글지 않아?','밑이 납작해서 굴러가진 않아.','모자랑 비교해 봤는데 모자가 더 둥글어.','그럼 이 돌은 바닥 담당이네.']}],
    'mugi/podo':[
      {lines:['책장 사이에 잎 한 장이 끼어 있었어.','내 화분에서 날아갔나 봐.','책갈피로 쓰면 되겠다.','그럼 이 장은 초록색 장이야.']}],
    'nabi/dori':[
      {lines:['쿠키를 배 모양으로 구워 볼까.','물에 띄우면 가라앉을걸.','먹어 버리면 안 가라앉아.','그건 맞네.']}],
    'dot/sori':[
      {lines:['찻물에 비친 하늘이 거꾸로 있어.','마시기 전에 한 번 더 봐야겠다.','식을 때까지 보고 있어도 돼.','응. 하늘도 같이 식겠지.']}],
    'bami/nunu':[
      {lines:['편지를 베개 옆에 두고 잤어.','꿈에 편지가 나왔어?','응. 내용은 기억이 안 나.','그래도 좋았겠다.']}],
    'miyu/bami':[
      {lines:['이 끈, 네 편지지 색에 맞춰 골랐어.','…연한 쪽이네.','응. 진한 건 글씨를 덮어. 이게 나아.','그럼 다음 편지는 이걸로 묶을게.']},
      {lines:['문틈에 접은 종이 있더라. 너지?','응.','모서리가 딱 맞았어. 거울 옆에 세워 뒀어.','…다음엔 한 장 더 접어 둘게.']}],
    'nabi/miyu':[
      {lines:['쿠키 접시 또 줄 세워 놨네.','비뚤게 쌓으면 끝이 부러져. 줄 맞추면 안 부서져.','그래서 하나 빼 먹었어. 이제 비뚤어.','…그건 네 몫으로 쳐 줄게.']}],
    'tori/miyu':[
      {lines:['오늘 모자 각도 어때?','왼쪽으로 조금만 더. 그래야 꼭지가 살아.','그, 원래 그쪽으로 하려던 참이었어. 네 리본은 오른쪽으로 반 뼘.','반 뼘은 많아. 손톱만큼이면 돼.']}],
    'dot/miyu':[
      {lines:['네 거울에 창문이 반으로 접혀 보여.','금 간 자리 때문이야. 거기서 보면 방이 둘이 돼.','그 둘 다 찍었어.','그 사진은 걸어 둘게. 액자는 내가 고를게.']}],
    'bibi/miyu':[
      {lines:['문 앞에 돌 하나 두고 갔어.','봤어. 밑이 판판해서 상자 안에서 안 굴러.','응.','리본 옆 칸에 넣었어. 거기가 제일 좋은 칸이야.']}],
    'nunu/miyu':[
      {lines:['어제 네 방석에서 잠들었어.','알아. 벨벳에 털이 잔뜩이야.','미안… 폭신해서.','괜찮아. 담요 덮은 거 나야. 다음에도 그냥 누워.']}],
    'sori/miyu':[
      {place:'lake',lines:['오늘 저녁에도 잔교 갈 거지?','응. 찻잔은 내가 두 개 챙길게.','달은… 하나면 되겠다.','응. 그거면 충분해.']}],
    'podo/miyu':[
      {lines:['책방 구석에서 오래된 그림책을 찾았어.','표지 금박이 반쯤 남았네. 그런 게 좋아.','네 상자에 있던 옛날 단추랑 바꿀래?','바꾸자. 단추는 닦아서 줄게.']}],
    'dori/miyu':[
      {place:'shore',lines:['내 배 봤어? 돛에 네 리본 아직 달려 있어!','봤어. 매듭이 안 풀렸네.','이거 달고부터 배가 안 기울어! 아, 바람 덕인가.','리본 덕이라고 해 둬. 끝은 내가 다시 묶어 줄게.']}],
    'mugi/miyu':[
      {place:'garden',lines:['어! 저쪽에 새 꽃 폈어. 너한테 제일 먼저 말하는 거야.','향부터 맡을게. 응, 이건 좋은 꽃이다.','내 화분 리본도 아직 그대로야.','조금 풀렸네. 다시 묶어 줄게. 잎은 안 건드릴게.']}],
    'jadu/miyu':[
      {lines:['방금 그 무대 봤어? 소매에 리본!', '난 발만 봐서.', '그럼 한 번 더 볼까?', '너 벌써 다시 눌렀잖아.']},
      {lines:['리본 바꿨구나. 어제보다 자주색이 한 칸 진해.','알아본 건 너뿐이야. 벨벳이야.','빛 닿는 쪽만 결이 달라 보여. 진짜 잘 어울려.','…고마워. 네 꽃관 왼쪽 꽃도 하나 바꿔 봐. 흰 걸로.']},
      {lines:['아까는 우리 둘 다 한참 말이 없었지.','네가 고른 건 너무 밝았고, 내가 고른 건 너무 어두웠어.','그런데 결국 둘 다 이 연보라를 집었네.','그러게. 이건 네 꽃관에 대 봐. 내가 고른 거니까.']}],
    'jadu/mugi':[
      {place:'garden',lines:['있잖아, 저 연분홍 꽃 하나 꺾어도 돼?','응. 근데 그거 말고 옆에 반쯤 핀 거. 그게 제일 오래가.','반쯤 핀 거구나. 그럼 꽃관 한가운데에 꽂을게.','어, 그럼 나도 보러 갈래. 내 꽃이 머리 위에 있는 거잖아.']}],
    'jadu/bami':[
      {lines:['네 편지 봉투에 눌린 꽃잎 하나 붙여 봐도 돼?','…응. 귀퉁이에.','우표 옆 귀퉁이에 연분홍 하나. 어때?','좋아. 고맙다는 말은 접어서 줄게.']}],
    'jadu/nabi':[
      {lines:['쿠키 비뚤어진 쪽에 꽃잎 하나 올려 봐도 돼?','올려. 모양은 원래 저래야 됨.','연분홍 하나 올리니까 일부러 비뚤게 구운 것 같다.','먹어 봤는데 꽃잎이 제일 맛있었음 ㅋㅋ']}],
    'dori/jadu':[
      {place:'shore',lines:['봐! 돛대에 네 리본 깃발 달고 나가는 중이야.','민트색이 물 위에서 반짝하네. 매듭은 안 풀렸어?','안 풀렸어. 아, 그리고 이 배 이름은 디엉호야.','디엉호. 그럼 다음 깃발은 연분홍으로 묶어 줄까?']}],
    'tori/jadu':[
      {lines:['네 꽃관이랑 내 모자, 각도는 내 쪽이 낫지.','응. 네 모자는 꼭지가 살짝 기운 게 멋있어.','그, 모자 위에 얹는 꽃관도 되나? 크게.','모자 둘레부터 재 봐도 돼? 꼭지는 안 누를게.']}],
    'jadu/nunu':[
      {place:'hill',lines:['구름 색으로 엮어 봤어. 흰 꽃에 연한 하늘색 하나.','머리에 얹어 줘. 나 누웠어.','얹었어. 이마 털이 살짝 눌렸는데 괜찮아?','괜찮아… 이거 쓰고 자면 구름 꿈 꿀 듯.']}],
    'jadu/bibi':[
      {place:'shore',lines:['있잖아, 브로치 만들 매끈한 돌 하나 있을까?','…여기.','두 개네. 하나는 연두빛이 돌아. 이걸로 네 것도 하나 만들어 줘도 돼?','응. 납작한 쪽을 뒤에 대.']}],
    'dot/jadu':[
      {place:'garden',lines:['병 너머로 봐 봐. 꽃이 거꾸로 서 있어.','와, 연분홍이 물빛이랑 섞였네.','거꾸로 엮어도 예쁘겠다.','그럼 병 하나만 빌려 가도 될까? 거꾸로 보면서 엮어 볼게.']}],
    'podo/jadu':[
      {lines:['꽃 그림책 찾았어. 오래돼서 종이가 노래.','바랜 종이라 꽃 색이 더 보들보들해 보여. 빌려 가도 돼?','응. 가운데쯤 접어 둔 장이 있어. 거기 꽃 설명이 제일 길어. 줄기 감는 법까지 나와.','그 장 보고 똑같이 엮어 볼게. 다 되면 제일 먼저 보여 줄게.']}],
    'jadu/sori':[
      {lines:['네 껍데기 위에 작은 꽃 하나 얹어 봐도 돼?','응… 떨어지지 않게 천천히 갈게.','장밋빛 나선 위에 흰 꽃이 앉으니까 딱 맞다.','오후 내내 같이 다닐게. 이 꽃도 나랑 같은 속도야.']}]
  };
  const spent=new Map(), turnOf=new Map(), lastSpoken=new Map();
  function hash(text){let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  function exchange(a,b,world,place,index,hint={}) {
    const key=[a,b].sort().join('/'),indoors=place.startsWith('house:')||place==='home'||place==='cafe-room';
    const names=pairScripts[key]?key:Object.keys(pairScripts).find(k=>k.split('/').includes(a)&&k.split('/').includes(b));
    const groups={act:[],pair:[],place:[]};
    const doer={[a]:gestureClass[hint.a],[b]:gestureClass[hint.b]};
    for(const who of [a,b]){
      const kind=doer[who];
      if(kind&&actScenes[kind]&&!groups.act.some(c=>c.id.startsWith('act/'+kind+'/')))actScenes[kind].forEach((lines,i)=>groups.act.push({id:'act/'+kind+'/'+i,lines,first:who}));
    }
    for(const [i,s] of (names?pairScripts[names]:[]).entries()){
      if(s.place&&s.place!==place)continue;
      groups.pair.push({id:'pair/'+names+'/'+i,lines:s.lines,first:names.split('/')[0]});
    }
    const topic=indoors?'inside':place;
    const wet=!indoors&&({'비':'rain','눈':'snow'}[world.weather]);
    for(const [i,s] of (scenes[topic]||scenes.inside).entries())groups.place.push({id:'place/'+topic+'/'+i,lines:[...s,(after[topic]||after.inside)[i]],first:a});
    for(const [i,s] of (moreScenes[topic]||[]).entries())groups.place.push({id:'more/'+topic+'/'+i,lines:s,first:a});
    if(wet)for(const [i,s] of scenes[wet].entries())groups.place.push({id:'wet/'+wet+'/'+i,lines:[...s,after[wet][0]],first:a});
    const used=spent.get(key)||new Set();
    // A confirmed activity is useful context. Breathing is the neutral pose, not
    // evidence that two strangers are seated, sleepy or in need of a break.
    const order=names?['pair','act','place','pair','place']:['act','place'];
    let n=turnOf.get(key)||0;
    for(let tries=0;tries<2;tries++){
      for(let k=0;k<order.length;k++){
        const all=groups[order[(n+k)%order.length]].filter(c=>!used.has(c.id));
        const stamp=performance.now(),quiet=all.filter(c=>!(stamp-(lastSpoken.get(c.id)||-1e9)<240000));
        const bucket=quiet.length?quiet:all;
        if(!bucket.length)continue;
        const pick=bucket[hash(key+'/'+world.dayKey+'/'+n+'/'+Math.floor(Date.now()/60000))%bucket.length];
        used.add(pick.id);spent.set(key,used);turnOf.set(key,n+k+1);lastSpoken.set(pick.id,stamp);
        const second=pick.first===a?b:a;
        return pick.lines.map((text,i)=>({id:i%2?second:pick.first,text}));
      }
      used.clear();
    }
    return (scenes.inside[0]).map((text,i)=>({id:i%2?b:a,text}));
  }
  window.KkulPublicVoices=Object.freeze({profiles,notice,exchange,story,objectKind,clear:()=>{seen.clear();spent.clear();turnOf.clear();lastSpoken.clear();chapters.clear();}});
})();
