/* Each everyday scene has two named authors: a resident starts and another answers. */
(function () {
  'use strict';

  const art = window.KkuljamCompanions;
  const names = new Map(art.list.map(pal => [pal.id, pal.name]));
  const props = {
    boat: {name:'종이배', title:'작은 항구', middle:'배를 가운데 띄우자 둘이 양쪽에 자리를 잡아요.'},
    cloth:{name:'손수건', title:'손수건 공방', middle:'둘이 손수건을 바닥에 펴고 나란히 모서리를 눌러요.'},
    book: {name:'그림책', title:'둘이 보는 그림책', middle:'가운데 펼친 그림책으로 두 얼굴이 나란히 기울어요.'},
    shell:{name:'조개껍데기', title:'소라 우체국', middle:'조개껍데기를 가운데 두고 둘이 귀를 바짝 기울여요.'},
    star: {name:'종이별', title:'창가의 별자리', middle:'둘이 가운데 놓인 종이별의 뾰족한 끝을 하나씩 짚어요.'}
  };
  const stories = [];
  // Lead, partner, shared object, opening line, answer, partner's line after receiving it.
  function story(a, b, prop, first, second, received) {
    stories.push({a,b,prop,first,second,received});
  }
  story('mugi','bami','cloth','밤이야, 이쪽 귀만 바람 타네. 바람개비 할래?','바람개비는 어지러워. 손수건 뒤에 숨으면 딱이야.','아, 귀 한쪽만 덮으면 네 얘기도 들려.');
  story('mugi','nabi','book','책 사이에 낀 잎, 혹시 내 머리에서 떨어졌어?','아냐. 내가 납작하게 눌러 둔 책갈피야. 만져 봐.','발자국 옆에 잎맥도 찍혔네.');
  story('mugi','dori','cloth','도리야, 네 손수건에 내 잎 그림자 봐. 새 같지?','잠깐만. 여길 한 번 접으면 날개도 생겨.','봐, 꼬리까지 접었어. 이건 네 잎새야.');
  story('mugi','tori','star','종이별 꼭대기에 네 모자를 씌워 볼까?','꼭대기? 그럼 모자도 나무만 해 보이겠다!','별 모자 쓰고 인사합니다. 꾸벅.');
  story('mugi','nunu','cloth','손수건 위에 하얀 게 소복해. 눈 왔어?','내 이마 털이야. 만지면 눈보다 조금 따뜻해.','반으로 접었더니 폭신한 눈밭이 됐네.');
  story('mugi','bibi','boat','비비야, 배에 돛이 없어. 이파리 하나 빌려줄까?','응! 줄기는 남겨 둬. 돛대까지 한 번에 되겠다.','새잎호 출항! 바람은 내가 살살 불게.');
  story('mugi','dot','shell','도트야, 이 껍데기에 빗방울 하나 남아 있어.','내 가방에서 샜나 봐. 동그란 창문 같네.','기울이니까 창문이 데굴데굴 굴러.');
  story('mugi','podo','star','잎 둘을 벌리면 별 그림자가 사이에 쏙 들어가.','그 틈에 내 목도리 끝도 넣어 줘. 꼬리별 하게.','긴 꼬리는 내가 들게. 별이 땅에 끌리잖아.');
  story('mugi','sori','book','소리야, 이 그림에 우리가 숨을 데가 있어.','벌써 찾았어. 나뭇잎 뒤 빈칸. 여기서 한 장 더 쉬자.','다 읽어도 이 페이지는 접지 말아 줘.');
  story('bami','nabi','cloth','내 귀 본떠서 손수건을 접어 봐. 한쪽만 삐끗하게.','여기? 앞발로 꾹. 어라, 고양이 귀가 됐네.','접힌 건 네 귀, 뾰족한 건 내 귀로 하자.');
  story('bami','dori','boat','도리야, 이 배 기울 때마다 내 귀도 따라 접혀.','그럼 넌 바람 보는 선원이야. 왼쪽 귀는 어때?','왼쪽으로 한 뼘 돌렸어. 이제 잔잔해.');
  story('bami','tori','shell','귀에 대니까 도토리 구르는 소리가 나는데?','들켰다. 하나 넣어 봤거든. 흔들진 말고 기울여 봐.','또르륵. 자, 내 모자로 받아 냈어.');
  story('bami','nunu','cloth','나도 네 이마처럼 귀에 베개 자국이 생길까?','우리 손수건 반반 베 보자. 아침에 맞춰 보게.','이쪽 반은 네 귀 자리로 접어 놨어.');
  story('bami','bibi','shell','비비야, 오른쪽 귀로 들으면 소리가 달라.','그럼 왼쪽은 밀물, 오른쪽은 썰물인가 봐.','이제 내 차례. 어, 진짜 다른 바다네.');
  story('bami','dot','book','도트야, 여기 버섯 그림만 축축해.','내가 너무 바싹 들여다봤어. 갓에서 한 방울 떨어졌거든.','이 장은 말리는 중. 다음 장부터 같이 보자.');
  story('bami','podo','cloth','왜 내 귀가 따뜻한가 했더니, 네 목도리였네.','끝이 거기까지 갔어? 손수건으로 귀마개 접어 줄게.','손수건 끈 하나면 귀 모양도 그대로야.');
  story('bami','sori','star','소리야, 별까지 먼저 가면 이기는 거다?','난 꼴찌 할래. 가는 길에 작은 별도 줍게.','도착! 정말 작은 별은 길가에서 찾았어.');
  story('nabi','dori','cloth','도리야, 손수건에 발자국 한 쌍 찍어도 돼?','한 쌍이면 돼? 뒤집으면 네 쌍도 찍혀.','이제 발자국 지도가 됐어. 출발은 베갯머리.');
  story('nabi','tori','boat','배가 흔들려. 내가 앞발로 잡을까?','잠깐, 내 모자가 딱 맞아. 작은 구명보트야!','큰 배 옆에 모자 배도 나란히 세웠어.');
  story('nabi','nunu','book','책 덮지 마. 그림 속 구름에 아직 내 발이 있어.','어? 그건 내 이마인데. 책 위로 털이 흘러내렸어.','두 구름 다 이 페이지에 잘 들어갔네.');
  story('nabi','bibi','boat','배 밑에 뭐 붙었어. 내 앞발 모양인데?','그거 네 도장이야. 네가 만든 배라고 표시해 뒀어.','여기 옆에 내 손도 찍으면 우리 둘 배야.');
  story('nabi','dot','star','종이별에 작게 점이 생겼네. 내 콧자국인가?','내 갓에서 떨어진 물이야. 마르면 또 별이 나오려나?','물방울 옆에 살짝 놨더니 반짝임이 두 개야.');
  story('nabi','podo','cloth','목도리 올이 풀린 줄 알았어. 내 발톱에 걸렸나 봐.','괜찮아. 손수건 밑에 넣고 천천히 빼 보자.','쏙 빠졌다. 그 고리는 발 쉬는 자리로 둘게.');
  story('nabi','sori','book','페이지 넘겨도 돼? 내 앞발은 벌써 다음 그림이 궁금해.','조금만. 이 모퉁이부터 저 모퉁이까지가 내 산책이야.','다 걸었어. 다음 장은 같이 넘어가자.');
  story('dori','tori','cloth','손수건으로 도토리 주머니를 접으려는데, 크기 좀 봐 줘.','모자가 들어가면 성공이지. 어? 나까지 들어가겠는걸.','딱 맞아. 끈만 묶으면 내 모자집이네.');
  story('dori','nunu','book','여기 양 그림, 네 이마랑 같은 방향으로 말렸어.','그러네. 손수건으로 가리면 누가 누군지 맞힐 수 있어?','눈 감고도 알아. 내 쪽이 따뜻하거든.');
  story('dori','bibi','boat','배는 접었는데 어디에 띄우지? 내 손수건 펼까?','파란 데가 바다, 접힌 데가 파도! 끝은 내가 잡을게.','살짝 밀면 되겠다. 파도 하나 넘었다!');
  story('dori','dot','shell','껍데기 안에 빗방울이 톡. 도트야, 너였어?','응. 네 손수건 소리랑 섞이면 어떤 소리가 날까?','톡, 사각. 방금 둘이 작은 비를 만들었어.');
  story('dori','podo','cloth','손수건 끝하고 네 목도리 끝을 묶으면 얼마나 길까?','여기서 베개까지는 닿겠지. 풀기 쉬운 매듭으로 해 줘.','잡았어. 우리 둘이 들면 빨랫줄이야.');
  story('dori','sori','boat','배에 타면 금방 저쪽 끝으로 갈 수 있어. 탈래?','탈래. 빨리 가는 건 말고, 흔들리는 게 궁금해.','천천히 한 번만 밀어 줘. 파도 소리부터 들을래.');
  story('tori','nunu','book','도토리 그림 위에 모자를 얹으면 나처럼 보여?','잠깐, 곱슬 선 하나만 더. 이제 진짜 너 같아.','이 도토리도 베개 자국이 났네. 반가워라.');
  story('tori','bibi','shell','내 모자랑 이 껍데기랑 바꿔 쓰면 어떨까?','그럼 도토리 바다랑 조개나무가 생기겠지!','나무에 달린 조개라니. 이건 선반에 잘 모셔야지.');
  story('tori','dot','star','모자에 별 하나 꽂으면 밤에도 나무가 보일까?','내 가방 속 반짝이 옆에 대 봐. 불빛 친구가 될 거야.','가방은 열어 놓을게. 둘이 나란히 빛나게.');
  story('tori','podo','cloth','손수건 가운데에 모자를 놓으면 작은 천막이 돼.','내 목도리를 한쪽에 대 볼게. 문도 있어야지.','문은 살짝만 열자. 누가 들어올지 궁금해.');
  story('tori','sori','book','도토리 찾기 그림이야. 누가 먼저 찾나 볼까?','난 여기 점부터 볼래. 도토리는 기다려 줄 거야.','아, 점이 도토리 꼭지였네. 천천히 보길 잘했다.');
  story('nunu','bibi','shell','이 껍데기 무늬가 내 이마랑 똑같이 꼬불해.','대 봐, 파도 소리도 꼬불꼬불 들리나?','내 귀까지 빙 돌아왔어. 이젠 네 차례야.');
  story('nunu','dot','cloth','내 이마 털이 젖었어. 밖에 비 왔니?','내 갓에 남은 한 방울이야. 이걸로 톡 눌러 볼까?','물 자국이 구름 모양이 됐어. 한 방울짜리 구름.');
  story('nunu','podo','star','종이별 끝이 내 털에 푹 들어갔어. 어디 있지?','거기 반짝! 목도리 위로 받아 줄게.','찾았다. 별한테도 보푸라기 하나 붙었네.');
  story('nunu','sori','cloth','같이 베면 어디가 더 폭신한지 알려 줘.','가운데까지 가는 중이야. 벌써 두 번이나 눕고 싶었어.','여기가 제일 폭신해. 조금 더 누워 볼래.');
  story('bibi','dot','shell','이 소라에 네 빗방울도 들어갈까?','한 방울만 빌려줄게. 가방을 톡, 하면 돼.','방울이 쏙 숨었어. 기울이면 찾을 수 있겠다.');
  story('bibi','podo','boat','배에 목도리를 놔도 될까? 돛 자리가 비었어.','끝만 빌려줄게. 남은 건 내가 바람 안 넣게 꼭 안고 있을게.','끝을 올렸어. 이 배는 추운 바다에도 가겠다.');
  story('bibi','sori','shell','물결 무늬가 네 등 나선이랑 꺾이는 쪽이 같아!','나란히 놓아 볼래? 멀리서 온 사촌 같겠네.','오늘은 소라 친구가 내 옆집이야.');
  story('dot','podo','book','내 가방 속 마른 잎을 이 페이지에 끼워 둘까?','목도리 술 하나 묶어 놓으면 찾기 더 쉽겠지.','저기 잎 끝이 보여. 덮어도 가을이 삐져나와.');
  story('dot','sori','star','가방에 별이 들어왔어. 밖에 놓아줄까?','내 옆에 두자. 그림자가 움직이는 걸 천천히 보고 싶어.','별은 가만히 있는데 그림자만 나랑 걷네.');
  story('podo','sori','boat','내 목도리 끝이랑 배랑 누가 먼저 도착할까?','그럼 난 도착하는 자리 할게. 여기 가만히 있으면 되지?','배가 먼저 왔어. 목도리야, 넌 서두르지 마.');
  // Miyu seldom starts. Bami is the one she speaks to first.
  story('miyu','bami','cloth','밤이야, 손수건 귀퉁이에 네 편지지랑 같은 색 실로 매듭 지어 봤어.','…예쁘다. 접으면 매듭이 딱 모서리에 오네.','접었어. 봉투가 됐다. 이거 네 문틈에 넣어 둘게.');
  story('nabi','miyu','cloth','손수건에 쿠키 올려 왔어. 줄은 일부러 안 맞췄어.','보여. 끝 부러진 건 오른쪽으로 모을게. 그래야 안 섞여.','줄 맞춰 놨어. 어차피 네가 또 흩겠지만, 맨 앞 건 네 몫이야.');
  story('tori','miyu','star','종이별 끝을 내 모자처럼 살짝 기울여 봤어. 어때?','오른쪽으로 손톱만큼만 덜. 그럼 별이 바로 서.','받았어. 내 리본도 같은 각도로 맞췄어. 이번엔 둘 다 맞았네.');
  story('dot','miyu','shell','이 조개 안쪽에 네 거울처럼 금이 가 있어. 비친 게 두 개야.','진짜네. 금 간 쪽이 더 예뻐. 그쪽으로 찍어.','사진 나오면 줘. 거울 옆에 걸어 둘게.');
  story('bibi','miyu','shell','이 조개, 밑이 판판해. 상자에 넣어도 안 굴러.','네가 고른 건 늘 그래. 문 앞에 둔 돌도 그랬어.','리본 상자 돌 옆 칸에 넣을게. 둘이 잘 어울려.');
  story('nunu','miyu','cloth','이 손수건, 네 방석만큼 폭신해…','방석만은 못해. 그래도 누울 거면 털은 이쪽으로 모아.','덮어 줬어. 깨우진 않을게. 털은 나중에 털지 뭐.');
  story('sori','miyu','star','종이별 하나 들고 잔교 갈까. 달 옆에 두게.','응. 달보다 조금 아래가 예뻐.','여기. 찻잔 옆에 세워 뒀어.');
  story('podo','miyu','book','책방에서 찾은 그림책이야. 표지가 꽤 오래됐어.','모서리가 둥글게 닳았네. 오래 사랑받은 책이야. 첫 장 넘겨 봐.','받았어. 내 오래된 상자 옆에 두면 딱 맞겠다. 다 보면 돌려줄게.');
  story('dori','miyu','boat','내 배 띄워 볼래? 리본 단 돛이라 제일 빨라!','빠른지는 몰라도 제일 예쁜 건 맞아. 목소리는 반만 줄여도 다 들려.','리본 매듭만 다시 묶었어. 이제 오래 가.');
  story('mugi','miyu','book','그림책에 꽃 그림이 있어! 너 먼저 보여 주려고 가져왔어.','이 꽃은 향이 진할 것 같아. 그림인데도 그래.','이 장은 리본으로 표시해 둘게. 진짜 꽃 피면 또 알려 줘.');
  story('jadu','miyu','star','이 종이별 끝에 리본 하나 묶어 볼까? 네가 색 골라 줘.','연보라. 아니, 네가 들고 있는 그게 나아. 결국 같은 거네.','받았어. 매듭은 내가 한 번 더 조일게. 양쪽 끝이 똑같이 떨어져야 해.');
  story('jadu','mugi','cloth','손수건에 꽃 몇 송이 싸 왔어. 어느 게 제일 오래갈까?','어, 이 반쯤 핀 거. 봉오리가 단단하면 오래가.','받았어. 손수건째 그늘에 둘게. 그래야 하루 더 가.');
  story('jadu','bami','book','그림책 사이에 눌러 둔 꽃잎 있어. 네 편지 봉투에 붙여 봐도 돼?','…응. 귀퉁이에 하나만.','받았어. 고맙다는 말은 접은 종이에 써서 줄게.');
  story('jadu','nabi','cloth','손수건에 꽃잎 싸 왔어. 네 쿠키 비뚤어진 쪽에 올려 봐도 돼?','올려. 모양은 원래 저래야 됨.','받았어. 먹어 봤는데 꽃잎이 제일 맛있었음 ㅋㅋ');
  story('dori','jadu','boat','내 배 이름 디엉호로 했어! 돛대 좀 봐 줄래?','돛대 끝이 비었네. 리본 깃발 하나 묶어 봐도 돼?','받았어. 민트색으로 묶었어. 이제 디엉호가 제일 반짝하네.');
  story('tori','jadu','star','네 꽃관이랑 내 모자 중에 이 별은 어디가 어울려?','둘 다. 근데 네 모자 꼭지 옆이면 별이 살짝 기울어서 더 멋있어.','받았어. 꼭지는 안 누르게 옆에만 꽂을게. 모자 위에 맞는 꽃관도 하나 엮어 볼까?');
  story('jadu','nunu','cloth','손수건에 구름색 꽃관 싸 왔어. 머리에 얹어 봐도 돼?','얹어 줘… 나 벌써 누웠어.','받았어. 쓰고 누우니까 눈이 감겨어. 이대로 잘래.');
  story('jadu','bibi','shell','비비야, 이 조개 옆에 달 매끈한 돌 하나 있을까? 브로치 만들려고.','…여기. 두 개.','받았어. 조개는 납작한 쪽을 뒤로 대. 그래야 안 흔들려.');
  story('dot','jadu','star','종이별을 병 너머로 봐. 꽃처럼 피어 보여.','정말이네. 뾰족한 끝이 꽃잎 같아.','받았어. 이 별은 꽃관 맨 앞에 꽂을게. 병은 다음에 빌려줄래?');
  story('podo','jadu','book','꽃 그림책이야. 종이는 누렇게 바랬는데 그림은 다 남았어.','바랜 색이 더 보들보들해 보여. 이 장 데이지 좀 봐.','받았어. 다 보고 돌려줄게. 책갈피로 눌린 꽃잎 하나 끼워 둬도 될까?');
  story('jadu','sori','shell','소리야, 이 조개껍데기에 작은 꽃 하나 담아 왔어. 네 껍데기 위에 얹어 봐도 돼?','응… 천천히 갈 테니까 안 떨어질 거야.','받았어. 오후 내내 이 꽃이랑 같은 속도로 다닐게.');
  // Jadu often starts, and always asks before she puts anything on someone else's things.

  // A third resident can join in without asking the player to speak.
  const asides = {
    mugi:'나도 여기서 볼래. 잎이 가리면 얘기해 줘.', bami:'나 들었어. 이쪽 귀는 계속 열어 둘게.',
    nabi:'옆자리 비었지? 앞발만 살짝 올릴게.', dori:'잠깐만, 손수건 깔고 같이 앉자.',
    tori:'모자를 벗으면 나도 보여. 됐다!', nunu:'나도 볼래. 이불 한 뼘만 밀어 줘.',
    bibi:'좋다. 내 주머니에는 이 장면을 좀 담아 둘래.', dot:'나는 여기. 가방 내려놓고 볼래.',
    podo:'내 목도리 끝까지가 관람석이야. 이쪽에 앉아.', sori:'나도 다 보고 있어. 고개 돌리는 게 좀 느려서 그래.',
    miyu:'나는 여기서 볼게. 한 발 떨어져서 보면 더 잘 보여.',
    jadu:'나도 같이 볼래. 옆에 꽃 한 송이만 놓아 둘게.'
  };
  const sky = {
    mugi:['별 꼭지가 잎사귀 같아. 네 눈에는 뭐처럼 보여?','새싹 같아. 옆에 작은 잎도 그려 주고 싶다.'],
    bami:['별이 내 귀 뒤로 숨으면 찾아줄래?','어, 쫑긋 선 귀 같아. 내 왼쪽 귀 닮았지?'],
    nabi:['저건 내 앞발 자국 같아. 너는 뭘 찾았어?','발바닥이네. 딱 한 번 꾹 누르고 간 자리.'],
    dori:['별 끝에 손수건 그림자 얹으면 배가 될까?','작은 배 같아. 별 한쪽이 돛처럼 섰잖아.'],
    tori:['도토리 별자리를 찾으려고. 꼭지는 어디지?','모자 쓴 별이야. 기울어진 쪽이 꼭지지.'],
    nunu:['눈 가늘게 뜨면 별이 폭신해져. 해 볼래?','솜 뭉치 같아. 반으로 나누면 베개 둘이겠다.'],
    bibi:['별을 방바닥에 띄우면 어디로 흘러갈까?','포구 등대 닮았어. 반짝, 여기라고 알려 주네.'],
    dot:['별 밑에 손을 대 봐. 그림자가 뭐처럼 보여?','갓 넓은 버섯. 내 가방까지 그려 주면 좋겠다.'],
    podo:['별 그림자에 목도리 좀 빌려줄까?','도톰한 매듭 같아. 끝 하나만 당기면 풀릴 것 같아.'],
    sori:['별의 이 끝에서 저 끝까지, 같이 눈으로 걸어 볼래?','길 같아. 끝에서 쉬었다가 돌아오면 되겠다.'],
    miyu:['별 끝이 리본 고리 같아. 네 눈에는 뭐처럼 보여?','초승달 같아. 끝이 살짝 말린 게 내 꼬리 같고.'],
    jadu:['별을 꽃관에 꽂으면 어떨까? 너는 뭐처럼 보여?','데이지 같아. 끝마다 꽃잎이 하나씩 벌어졌어.']
  };
  const books = {
    mugi:'난 자는 풀 그림. 잎이 세 장이라 금방 찾아.', bami:'귀 큰 달 그림이 있어. 한쪽이 접혔어.',
    nabi:'난 담장 그림. 발자국이 한 줄 쭉 나 있어.', dori:'손수건 접는 그림. 세 번째 접기가 비밀이야.',
    tori:'도토리 집! 꼭지는 굴뚝이래.', nunu:'구름 두 장. 어느 쪽이 베개인지 맞혀 봐.',
    bibi:'바다 밑 그림이야. 창문을 열면 물고기가 와.', dot:'비 오는 숲 그림. 이 잎 밑은 안 젖었어.',
    podo:'기다란 목도리 그림. 다음 장까지 이어져.', sori:'길이 천천히 휘는 그림. 모퉁이가 좋아.',
    miyu:'리본 가게 그림이야. 진열장 맨 윗줄 보라색이 제일 좋아.',
    jadu:'꽃관 엮는 그림이야. 연분홍, 연두, 흰색 순서가 다 나와.'
  };


  const storageKey = 'kkuljam.gathering.v1';
  const decorThemes = {boat:'boat',shell:'shell',basil:'book',ticket:'book'};
  const storageDay = () => {
    const d = new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  let options, scene = null, participants = [], witness = null, beat = 0, alternate = false;
  let shown = new Set(), preference = '', memoryOnly = false;
  let settings = {quiet:false,day:storageDay(),memories:{}};

  function readSettings() {
    if (memoryOnly) return;
    let raw;
    try { raw = JSON.parse(localStorage.getItem(storageKey)); }
    catch (_) { return; }
    const memories = {};
    if (raw?.day === storageDay() && raw.memories) {
      for (const id of names.keys()) {
        const event = raw.memories[id];
        if (event && names.has(event.other) && event.other !== id &&
          Object.hasOwn(props,event.prop) && [1,2].includes(event.step)) memories[id] = event;
      }
    }
    settings = {quiet:raw?.quiet===true,day:storageDay(),memories};
  }
  function saveSettings() {
    try { localStorage.setItem(storageKey,JSON.stringify(settings)); }
    catch (_) { memoryOnly = true; }
  }
  function remember() {
    readSettings();
    if (settings.day !== storageDay()) {settings.day=storageDay();settings.memories={};}
    const current = moment();
    if (!current) return;
    const {speaker,partner,prop,step} = current;
    settings.memories[speaker] = {other:partner,prop,step};
    settings.memories[partner] = {other:speaker,prop,step};
    saveSettings();
  }
  function lastMemory(id) {
    readSettings();
    const m = settings.day===storageDay() && settings.memories[id];
    if (!m || !names.has(id)) return '';
    const words = {
      boat:['종이배를 주고받았어.','가운데 종이배를 띄웠어.'],
      cloth:['손수건을 주고받았어.','바닥에 손수건을 펴 봤어.'],
      book:['그림책을 주고받았어.','그림책을 나란히 펼쳐 봤어.'],
      shell:['조개껍데기를 주고받았어.','같이 조개껍데기 소리를 들었어.'],
      star:['종이별을 주고받았어.','종이별을 사이에 두고 앉았어.']
    };
    return '오늘 '+window.KkulThings.josa(names.get(m.other),'이랑','랑')+' '+words[m.prop][m.step-1];
  }
  function moment() {
    if (!scene || settings.quiet) return null;
    const speaker = alternate ? scene.b : scene.a;
    const partner = alternate ? scene.a : scene.b;
    const prop = alternate ? (scene.prop==='star'?'book':'star') : scene.prop;
    return {speaker,partner,prop,step:beat};
  }
  function textFor(m) {
    if (!alternate) return [scene.first,scene.second,scene.received];
    if (m.prop==='star') return [sky[m.speaker][0],sky[m.partner][1],'여기서 보니 또 다른 모양이야. 조금만 더 들고 있을게.'];
    return [books[m.speaker]+' 네가 고른 장도 보여 줄래?',books[m.partner],'좋아, 이제 내 장을 펴 볼게. 여기 같이 보자.'];
  }
  function available() {
    return stories.filter(s=>participants.includes(s.a)&&participants.includes(s.b));
  }
  function select(pool, newcomer) {
    if (!pool.length) {scene=null;beat=0;witness=null;return;}
    const previous = scene;
    const key = s=>s.a+'/'+s.b;
    let choices = newcomer ? pool.filter(s=>s.a===newcomer||s.b===newcomer) : pool;
    if (!choices.length) choices=pool;
    let fresh = choices.filter(s=>!shown.has(key(s)));
    if (!fresh.length) {
      if (newcomer) fresh=choices;
      else {shown.clear();fresh=choices;alternate=!alternate;}
    }
    function score(s) {
      const repeat = previous && (s.a===previous.a || s.a===previous.b || s.b===previous.a || s.b===previous.b);
      return (s===previous&&pool.length>1?-10:0) + (repeat?0:3) + (s.prop===preference?2:0) +
        (s.a==='dori'&&s.b==='bibi'&&newcomer?4:0);
    }
    scene=fresh.reduce((best,s)=>score(s)>score(best)?s:best);
    shown.add(key(scene));beat=0;
    const observers=participants.filter(id=>id!==scene.a&&id!==scene.b);
    witness=observers.find(id=>id!==witness)||observers[0]||null;
  }

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className=cls;
    if (text) el.textContent=text;
    return el;
  }
  function button(id, label, fn, cls='kg-link') {
    const b=node('button',cls,label);
    b.type='button';b.id=id;b.addEventListener('click',fn);
    return b;
  }
  function line(id, words) {
    const row=node('div','kg-line');
    const face=node('canvas','kg-face');
    face.width=art.width;face.height=art.height;face.setAttribute('aria-hidden','true');
    art.draw(face.getContext('2d'),id,0,0,'awake');
    const copy=node('p','kg-speech');
    copy.append(node('strong','kg-name',names.get(id)),document.createTextNode(words));
    row.append(face,copy);
    return row;
  }
  function refresh(focusId) {
    if (!options) return;
    const body=options.body;
    body.replaceChildren();
    body.hidden=!scene;
    if (scene && settings.quiet) {
      body.append(button('gatherResume','주민들 이야기 다시 듣기',()=>silence(false)));
    } else if (scene) {
      const m=moment(),prop=props[m.prop],words=textFor(m);
      const top=node('div','kg-head');
      const title=node('h2','kg-title',prop.title);
      title.id='gatherTitle';title.tabIndex=-1;
      top.append(title,button('gatherQuiet','조용히 쉬기',()=>silence(true)));
      const exchange=node('div','kg-exchange');
      exchange.append(line(m.speaker,words[0]),line(m.partner,words[1]));
      if (!beat && witness) exchange.append(line(witness,asides[witness]));
      const controls=node('div','kg-controls');
      if (!beat) {
        controls.append(button('gatherAct',names.get(m.partner)+'에게 건네기',()=>act(1),'kg-act'),
          button('gatherAlt','가운데 놓기',()=>act(2),'kg-alt'));
      } else {
        const outcome = beat===1?line(m.partner,words[2]):node('p','kg-action',prop.middle);
        outcome.id='gatherOutcome';outcome.tabIndex=-1;
        exchange.append(outcome);
      }
      controls.append(button('gatherNext',participants.length>2?'다른 둘 구경하기':'다른 이야기',()=>{
        select(available(),null);refresh('gatherTitle');
      }));
      body.append(top,exchange,controls);
    }
    if (focusId) body.querySelector('#'+focusId)?.focus({preventScroll:true});
    if (options.onChange) options.onChange();
  }
  function act(step) {
    if (!scene || settings.quiet || beat) return;
    beat=step;
    remember();
    refresh('gatherOutcome');
  }
  function silence(quiet) {
    readSettings();settings.quiet=quiet;saveSettings();
    refresh(quiet?'gatherResume':'gatherTitle');
  }
  function sync({ids,decor,time}) {
    const next=[...new Set(ids.filter(id=>names.has(id)))];
    preference=decorThemes[decor] || (time==='night'?'star':'');
    if (next.length===participants.length && next.every(id=>participants.includes(id))) return;
    const newId=next.filter(id=>!participants.includes(id)).pop();
    participants=next;
    const pool=available();
    if (!scene || !pool.includes(scene) || newId) {
      shown.clear();alternate=false;select(pool,newId);
    } else if (!participants.includes(witness)) {
      witness=participants.find(id=>id!==scene.a&&id!==scene.b)||null;
    }
    refresh();
  }
  function mount(config) {
    options=config;readSettings();refresh();
  }
  function reset() {
    settings={quiet:false,day:storageDay(),memories:{}};
    let removed=true;
    try {localStorage.removeItem(storageKey);memoryOnly=false;}
    catch (_) {memoryOnly=true;removed=false;}
    scene=null;participants=[];witness=null;beat=0;alternate=false;shown.clear();
    refresh();return removed;
  }
  window.addEventListener('storage',event=>{
    if (event.key!==storageKey && event.key!==null) return;
    const oldQuiet=settings.quiet;
    readSettings();
    if (settings.quiet!==oldQuiet) refresh();
  });
  window.KkulGathering={mount,sync,moment,lastMemory,reset};
}());
