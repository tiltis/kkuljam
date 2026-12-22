/* A local conversation is rebuilt from the messages the player is allowed to see.
   The scene keeps no second copy of the player's words or a hidden profile. */
(function () {
  'use strict';

  // The resident's own side of a story. Short listening beats deliberately sound
  // different from the lines they use when the topic turns back to themselves.
  const voices = {
    mugi:{ack:['어어.','응, 그랬구나.','응, 따라가고 있어.'],laugh:['앗 ㅋㅋ','나 지금 잎 떨렸어.'],beside:'화분 이쪽으로 밀게. 여기 앉아.',close:'네 자리 쪽은 비워 놨어.',food:'나는 바질빵. 내가 키운 바질은 한 장만 넣었는데 냄새는 빵 하나를 다 차지하더라.',rest:'나는 화분들 사이에 서 있어. 도트가 아직도 날 못 찾았어.',trouble:'내가 또 뭘 해 보라고 하면 화분 뒤에 숨겨 줘.',detail:'아까 도트가 물뿌리개를 나한테도 기울였어.',comfort:['그랬구나. 나 여기서 듣고 있어.','오늘은 그 얘기만 해도 돼.'],would:'나였어도 그 자리에서 굳었을 거야. 넌 끝까지 있었잖아.',emoji:'🌱'},
    bami:{ack:['응.','아…','그래.'],laugh:['풉.','웃다가 종이 구겼어 ㅎㅎ'],beside:'옆자리 비었어. 말 없어도 돼.',close:'너랑은 조용해도 안 어색하더라.',food:'나는 우유에 찍은 식빵 끝. 푹 담그면 떨어져서 딱 한쪽만.',rest:'책갈피 접는 중이야. 한쪽이 자꾸 내 귀처럼 접혀.',trouble:'나 같아도 그 말은 한참 귀에 남아.',detail:'포도가 책갈피를 쓰기 아깝대. 그래서 책갈피 보관용 책을 골랐어.',comfort:['…그랬구나.','천천히 말해도 돼. 듣고 있어.'],would:'나라면 목소리가 더 작아졌을 거야. 끝까지 한 것만으로도 큰일 한 거야.',emoji:'🍵'},
    nabi:{ack:['엉.','아하.','어어, 듣는 중.'],laugh:['ㅋㅋㅋㅋ','아 나 빵 터짐'],beside:'옆으로 좀 붙어. 여기 볕 든다.',close:'이 방석은 너한테만 빌려줌.',food:'나? 쿠키. 한쪽만 탔으니까 반은 성공이지.',rest:'반죽에 발 찍고 있었어. 왼발 오른발 구별은 나만 함.',trouble:'오늘 내 쿠키도 가운데가 푹 꺼졌어. 이름은 분화구로 정함.',detail:'토리가 내 쿠키를 모자로 썼거든. 빵 부스러기 아직도 붙어 있어.',comfort:['아이고. 그건 속 쓰리겠다.','오늘은 장난 안 칠게. 말해 봐.'],would:'나였으면 아무 말이나 하고 집에 와서 이불 찼을걸. 그 정도면 잘 버틴 거야.',emoji:'🐾'},
    dori:{ack:['오케이.','응응!','그렇구나!'],laugh:['푸핫','ㅋㅋ 내 손수건 떨어짐'],beside:'벤치 끝에 손수건 깔아 뒀어. 반반 쓰자.',close:'네가 오면 먼저 한 칸 접어 두잖아.',food:'만두! 반 접으면 벌써 내 손수건이랑 닮았잖아.',rest:'손수건으로 배를 접었는데 도무지 안 떠. 재질이 문제였나 봐.',trouble:'일단 나는 삐걱대는 벤치 쪽 맡을게.',detail:'비비가 종이배에 자갈을 태웠어. 첫 손님이 너무 무거웠지.',comfort:['에고, 그랬구나.','나 지금 다 듣고 있어. 계속 해.'],would:'나라면 일단 웃고 넘겼다가 밤에 생각났을 거야. 다들 그래.',emoji:'🌊'},
    tori:{ack:['음!','어, 그러네.','그렇구나.'],laugh:['ㅋㅋㅋ','아, 들켰네 ㅋㅋ'],beside:'나 여기 있어.',close:'너한텐 얘기해도 되겠다.',food:'난 동그란 과자가 좋아. 끝에서부터 먹으면 계속 초승달이거든.',rest:'나 잠깐 쉬는 중.',trouble:'아, 그건 좀 속상하네.',detail:'동그란 건 옆에서 보면 모양이 또 다르더라.',comfort:['아… 그랬구나.','그 얘기였구나. 듣고 있어.'],would:'나였어도 얼었을걸. 그런 건 갑자기 오잖아.',emoji:'🌰'},
    nunu:{ack:['으응.','듣고 있어어.','음, 그랬어.'],laugh:['흐흐.','베개에 얼굴 묻고 웃는 중.'],beside:'옆으로 좀 굴렀어. 이제 한 자리 더 있어.',close:'내 베개 시원한 쪽, 네 쪽이야.',food:'따뜻한 우유. 나는 식기 전에 반 마시고 나머진 꼭 까먹어.',rest:'누워서 구름 하나 보는 중. 지나가면 다음 거 보고.',trouble:'나 오늘은 좋은 말 잘 안 떠올라. 이불은 넓어.',detail:'소리랑 구름 이름 하나 지었어. 다음 구름은 이름 짓기 전에 지나갔어.',comfort:['으응… 그랬구나아.','여기서 듣고 있어어.'],would:'나라면 눈만 깜빡였을 거야아. 너는 거기 서 있었잖아.',emoji:'☁️'},
    bibi:{ack:['응.','그렇지.','듣고 있어.'],laugh:['피식.','좀 웃겼어.'],beside:'여기. 옆에 앉아.',close:'네 몫도 뒀어.',food:'따뜻한 보리차랑 주먹밥. 부두에 가져가도 안 쏟아져.',rest:'돌 닦는 중. 물에 담그면 하나만 초록빛이 돌아.',trouble:'내가 그냥 좀 옆에 있을게.',detail:'도리가 띄운 게 받침에 걸려서 건졌어. 받침은 다시 고쳐 놨어.',comfort:['그랬구나.','옆에 있을게.'],would:'나라도 그랬을 거야. 누구나 그래.',emoji:'🪨'},
    dot:{ack:['응, 맞아.','아. 그렇구나.','그랬구나.'],laugh:['푸흐.','가방이 달랑거릴 만큼 웃었어.'],beside:'병 하나 치우면 둘이 앉아. 잠시만.',close:'안주머니에 네가 줬던 것들 있어.',food:'빗소리 들으면서 먹는 잼 토스트. 모서리에 잼이 제일 많이 남아.',rest:'유리병에 비친 창문 보고 있어. 손가락만 한 집 같더라.',trouble:'말 안 해도 괜찮아. 나도 병에 떨어지는 소리 듣고 있었어.',detail:'무기가 잎사귀를 병에 받쳐 줬어. 물이 떨어질 때마다 딱 한 음씩 나.',comfort:['아… 그 순간이 그려진다.','말해 줘서 알았어. 듣고 있어.'],would:'나라면 한 박자 멈췄을 거야. 멈추는 것도 괜찮더라.',emoji:'🍄'},
    podo:{ack:['응.','아, 그렇구나.','그래.'],laugh:['아하하.','책 덮었어. 웃겨서 줄을 놓쳤다.'],beside:'책은 여기 접어 둘게. 같이 창문이나 보자.',close:'네가 좋아할 것 같은 쪽은 접어 놨어.',food:'나는 귤. 책 보면서 먹으면 목도리에 귤껍질이 꼭 하나 들어가.',rest:'밤이가 준 책갈피 끼우는 중. 책보다 책갈피를 더 오래 봤네.',trouble:'이건 얼른 결론을 내지 않아도 될 얘기 같아.',detail:'밤이가 책갈피 귀퉁이를 접어 놨더라. 책 사이로 귀만 빼꼼 보여.',comfort:['그랬구나.','서두르지 않아도 돼. 듣고 있어.'],would:'나라면 적어 두고 나중에 다시 봤을 거야. 그 자리에서 다 되는 사람은 드물어.',emoji:'📖'},
    sori:{ack:['응…','그래…','응, 그렇구나.'],laugh:['후후.','나도 이제 웃겼어. 조금 늦었지.'],beside:'나는 여기 더 있을 거야. 네 쪽으로 조금씩 갈게.',close:'네 옆이면 도착한 셈이지.',food:'달큰한 배 한 조각. 한 입 먹고 잠깐 쉬어도 아직 남아 있어.',rest:'창틀까지 산책 중. 집은 등에 있으니까 돌아갈 걱정은 없어.',trouble:'지금 답을 정하지 않고 여기 있어도 좋더라.',detail:'누누랑 산책했다? 누누는 누워 있고 나는 베개를 한 바퀴 돌았어.',comfort:['그랬구나…','천천히 해. 나는 어디 안 가.'],would:'나라면 한참 뒤에야 떠올랐을 거야. 늦게 오는 것도 있더라.',emoji:'🐚'},
    miyu:{ack:['응.','아, 그랬구나.','응, 이어서 해.'],laugh:['…풋.','꼬리 끝이 먼저 웃었어. 나는 아직 안 웃었어.'],beside:'여기 앉아. 방석 모서리 펴 놨어.',close:'거울 앞자리는 네 거로 비워 뒀어.',food:'나는 꽃잎 띄운 차. 쿠키는 두 개만, 접시에 나란히 놓고.',rest:'거울 닦는 중이야. 금 간 데는 그대로 두고 둘레만 닦아.',trouble:'오늘 내 리본도 자꾸 한쪽으로 기울었어. 그런 날 있더라.',detail:'도트가 내 거울에 비친 걸 찍어 줬어. 그 사진만 벽에 걸어 뒀어.',comfort:['듣고 있어. 말 끊는 건 나도 싫거든.','응. 오늘은 잔소리 안 할게.'],would:'나였으면 그 자리에서 아무 말도 못 했을 거야. 거기까지 버틴 거면 충분해.',emoji:'🎀'}
  ,
    jadu:{ack:['응.','아, 그렇구나.','응, 계속 들을게.'],laugh:['후훗.','웃다가 꽃관이 기울었어.'],beside:'여기 앉아. 꽃잎은 옆으로 치워 둘게.',close:'네가 좋아할 것 같은 꽃, 하나 골라 뒀어.',food:'나는 딸기 샌드위치. 자르면 단면이 연분홍이라 보기만 해도 좋아.',rest:'꽃관 엮는 중이야. 연분홍 하나, 연두 잎 하나 번갈아서.',trouble:'서두르지 말자. 나 여기 그냥 앉아 있을게.',detail:'나비 쿠키에 꽃잎 하나 올려 줬거든. 먹어 보더니 꽃잎이 제일 맛있대.',comfort:['난 일단 네 편이야.','나한텐 눈치 안 봐도 돼.'],would:'나라도 그랬을 거야. 그 마음 이상한 거 아니야.',emoji:'🌸'}};

  // Owner, meal and one more detail belong together, so “네가 만든 거야?” can
  // continue the resident's anecdote after a detour in the player's story.
  const kitchen={
    mugi:['바질빵','바질은 내가 키웠고 빵은 나비가 구웠어. 잎이 삐죽 나온 게 내 거야.','속에 바질 한 장 들어간 동그란 빵이야.'],
    bami:['식빵 끝','나비가 나눠 줬어. 우유에 찍어 먹는 건 내가 고른 방법이고.','갈색 끝부분 있잖아. 가운데보다 바삭한 쪽.'],
    nabi:['버터 쿠키','응, 왼쪽 앞발 도장이 내 서명이야. 한쪽이 까만 것도 내 작품 ㅋㅋ','버터 쿠키. 모양만 보면 토리 모자랑 쌍둥이야.'],
    dori:['만두','비비랑 접었어! 내가 접은 건 꼭 배처럼 생겼어.','부추 만두. 반으로 꾸욱 접은 거.'],
    tori:['도토리 과자','나비가 굽고 내가 모양을 골랐지. 모자 감독이라고 해 줘.','모자챙 끝이 제일 바삭한 도토리 과자야.'],
    nunu:['따뜻한 우유','데운 건 나야. 식는 걸 지켜보다 그만 한 모금 남겼어.','거품 있는 따뜻한 우유. 콧등에 묻더라아.'],
    bibi:['주먹밥','응. 내가 쥐었어. 모양은 돌멩이 같아.','김가루 묻힌 주먹밥. 속은 매실.'],
    dot:['잼 토스트','빵은 나비네 거야. 잼은 내가 직접 발랐어.','자두 잼. 가장자리까지 발라야 마지막 한 입이 맛있어.'],
    podo:['귤','소리가 건네준 귤이야. 껍질만 내가 깠지.','작고 신 귤. 한 쪽 먹고 책 한 장 넘겼어.'],
    sori:['배 한 조각','누누가 깎아 줬어. 아직 반이나 남았어.','달고 물 많은 배였어. 씨앗이 내 발보다 크더라.'],
    miyu:['꽃잎차','꽃잎은 무기가 골라 줬어. 차는 내가 우렸고.','제비꽃 몇 송이 띄운 연한 차야. 마시기 전에 향부터 맡아.']
  ,
    jadu:['딸기 샌드위치','응, 내가 만들었어. 딸기는 한 알씩 골라서 얇게 썰었어.','딸기를 얇게 썰어 넣은 샌드위치야. 소풍 갈 땐 리본으로 묶어 가.']};
  // Nothing in the day ledger records what a resident ate, so a meal question is never answered with a dish as if it
  // had been eaten. The favourite dish is told as a taste, or as an honest blur, in the resident's own rhythm.
  // ate: today's meals, ago: an earlier day, choose: the player is deciding what to eat, offer: the player offers the
  // resident something to eat, cook: said after the dish the player is making right now ("{dish}" is filled in).
  const meals={
    mugi:{ate:'뭘 먹었는지는 흐릿해. 바질빵은 늘 좋아하지.',ago:'그날 일은 흐릿해. 바질빵은 지금도 좋아해.',again:'아직도 흐릿해. 바질빵 좋아하는 건 그대로야.',
      choose:['고르는 게 제일 일이야. 빵 쪽은 어때? 나는 바질빵이 먼저 떠올랐어.','고민이구나. 따뜻한 국물 쪽으로 가 보는 건 어때?'],offer:'좋지. 나도 한 입 얻어먹을게.',cook:'맛있게 돼라.'},
    bami:{ate:'먹은 건 기억이 안 나. 식빵 끝은 좋아해.',ago:'그날 건 가물가물해. 식빵 끝은 좋아하지만.',again:'여전히 기억이 안 나. 식빵 끝만 떠올라.',
      choose:['고르기 어렵지. 가볍게 식빵 쪽은 어때.','뭐 먹을지 고민이구나. 따뜻한 거 어때.'],offer:'응. 조금만 나눠 줘.',cook:'다 되면 천천히 먹어.'},
    nabi:{ate:'어… 뭐 먹었더라? 기억 없음 ㅋㅋ 쿠키 좋아하는 건 확실해.',ago:'그날? 기억 증발함. 쿠키 좋아하는 건 안 변했어.',again:'아직도 기억 없음. 쿠키만 선명해.',
      choose:['메뉴 고르는 거 은근 큰일이잖아. 나는 일단 쿠키로 한 표.','고민이네. 면이든 밥이든 뜨끈한 쪽이 이겨.'],offer:'오 좋아. 나도 한 입만.',cook:'야 부럽다. 한 입만.'},
    dori:{ate:'먹은 건 기억이 안 나! 좋아하는 건 만두야.',ago:'그날 건 가물가물해! 만두 좋아하는 건 안 잊었지.',again:'아직도 기억이 안 나! 만두만 떠올라!',
      choose:['아 그거 은근 어렵지! 만두 어때? 나는 만두가 먼저 떠올랐어.','뭐 먹을지 고민이구나! 일단 뜨끈한 쪽으로 가 보자.'],offer:'좋아! 같이 먹자!',cook:'와 맛있겠다! 식기 전에 먹어!'},
    tori:{ate:'뭘 먹었는지는 기억이 안 나네. 동그란 과자는 좋아하지.',ago:'그날 건 기억이 안 나네. 동그란 과자는 지금도 좋아해.',again:'아직도 기억이 안 나네. 동그란 과자만 떠올라.',
      choose:['고르는 것도 일이지. 나는 동그란 거 쪽이 마음에 들어.','고민되겠다. 일단 한 가지만 정해서 가자.'],offer:'좋아. 맛은 내가 봐 줄게.',cook:'다 되면 맛이 어땠는지 알려 줘.'},
    nunu:{ate:'뭐 먹었더라아. 잘 기억이 안 나. 따뜻한 우유는 좋아해.',ago:'그날 건 기억이 잘 안 나아. 따뜻한 우유는 좋아하지.',again:'아직도 기억이 안 나아. 따뜻한 우유만 떠올라.',
      choose:['고르기 귀찮지이. 따뜻한 쪽으로 가면 실패가 없어.','뭐 먹을지 고민이구나아. 나는 따뜻한 우유부터 떠올랐어.'],offer:'으응, 좋아아. 조금만.',cook:'다 되면 따뜻할 때 먹어어.'},
    bibi:{ate:'기억 안 나. 주먹밥은 좋아해.',ago:'그날 건 기억 안 나. 주먹밥은 좋아해.',again:'아직도 기억 안 나. 주먹밥만 떠올라.',
      choose:['고민이네. 주먹밥은 어때.','고르기 귀찮지. 손에 들고 먹는 게 편해.'],offer:'좋아. 조금만.',cook:'다 되면 얼른 먹어.'},
    dot:{ate:'뭘 먹었는지는 가물가물해. 잼 토스트는 좋아해.',ago:'그날 건 잘 안 떠올라. 잼 토스트는 좋아하지만.',again:'아직도 가물가물해. 잼 토스트만 떠올라.',
      choose:['고르는 게 제일 오래 걸리더라. 잼 토스트 같은 가벼운 건 어때?','고민이구나. 국물 있는 쪽도 괜찮겠다.'],offer:'응, 좋아. 같이 먹자.',cook:'맛있게 되고 있겠다.'},
    podo:{ate:'먹은 게 뭐였더라. 기억이 안 나네. 귤은 좋아해.',ago:'그날 건 기억이 안 나. 귤은 지금도 좋아해.',again:'아직도 기억이 안 나네. 귤만 떠올라.',
      choose:['고르는 게 일이지. 나는 귤 같은 가벼운 게 떠올랐어.','국물인지 밥인지만 정해도 반은 끝나더라.'],offer:'응, 좋아. 조금만 나눠 줘.',cook:'기다리는 동안 배고프겠다.'},
    sori:{ate:'뭘 먹었더라… 기억이 안 나. 배는 좋아해.',ago:'그날 건 천천히 떠올려 봐도 기억이 안 나네. 배 한 조각은 좋아해.',again:'아직도 기억이 안 나네. 배 한 조각만 떠올라.',
      choose:['천천히 골라도 돼. 나는 배 한 조각 같은 가벼운 게 떠올랐어.','고민이구나. 따뜻한 쪽이 마음이 편하더라.'],offer:'응, 좋아. 천천히 같이 먹자.',cook:'천천히 해. 다 되면 맛있게 먹어.'},
    miyu:{ate:'뭘 먹었는지는 흐릿해. 꽃잎차 좋아하는 건 분명하고.',ago:'그날 건 기억이 안 나. 꽃잎차는 지금도 좋아해.',again:'아직도 흐릿해. 꽃잎차만 또렷해.',
      choose:['나는 국물 쪽에 한 표. 따뜻한 게 오늘은 나을 것 같아.','고르기 어렵지. 차 한 잔 곁들일 수 있는 쪽은 어때?'],offer:'좋아. 작은 접시에 조금만 덜어 줘.',cook:'좋은 냄새 나겠다. 예쁜 접시에 담아 먹어.'}
  ,
    jadu:{ate:'뭘 먹었는지는 기억이 안 나. 딸기 샌드위치는 좋아해.',ago:'그날 건 기억이 안 나. 딸기 샌드위치는 지금도 좋아해.',again:'아직도 기억이 안 나네. 딸기 샌드위치만 떠올라.',
      choose:['나는 샌드위치처럼 가벼운 게 떠올랐어. 너는 뭐가 당겨?','고르기 어렵지. 따뜻한 국물 쪽은 어때?'],offer:'좋아. 조금만 나눠 줄래? 고마워.',cook:'맛있겠다. 다 되면 따뜻할 때 먹어.'}};
  const subjects = [
    ['talk','발표',/발표|세미나|프레[젠전]테이션|리허설|슬라이드|질의응답|발푠|발푱/],
    ['paper','논문',/논문|원고|저널|초록|제출본|논뮨/],
    ['grad','졸업',/졸업|졸논|학위|수료|심사위원/],
    ['lab','연구',/실험실|실험|연구실|연구|랩미팅|데이터|분석 결과/],
    ['test','시험',/시험|면접|중간고사|기말고사/],
    ['party','생일',/생일|파티|모임|기념일|집들이/],
    ['work','알바',/알바|아르바이트|출근|근무|교대|시프트|매장|점장|사장님/],
    ['book','책',/책갈피|책|소설|만화|독서|서점|(?:뭐|뭘|무엇)\s*(?:을\s*)?읽/],
    ['bake','쿠키',/쿠키|반죽|케이크|빵집|오븐|제과|마들렌|휘낭시에/],
    ['garden','꽃밭',/꽃|바질|화분|정원|튤립|민들레|수선화/],
    ['shore','물가',/물가|바닷가|바다|해변|부두|낚시|조개|강가/],
    ['food','먹을 것',/메뉴(?!판).{0,6}(?:추천|고르|정하|골라)|저녁밥|점심|아침밥|배고|배가 고|떡볶이|(?<![너네저나우그러하가으이])라면|김밥|국수|커피|홍차|녹차|디카페인|음식|뭐\s*먹|단\s*거|간식/],
    ['pet','반려동물',/고양이|강아지|반려|멍멍이|햄스터/],
    ['walk','산책',/산책|소풍|피크닉|걷고|걸으러|공원/],
    ['rest','잠',/잠이|잠을|잠들|잠\s*안|잘\s*수가|뒤척|이불|잠옷|불면|자꾸 깨|잠깼/]
  ];
  const study = new Set(['talk','paper','grad','lab','test']);
  // A private number or address asked about is never invited: the resident does not need to know it.
  const privateData=/주민\s*(?:등록\s*)?번호|비밀\s*번호|패스워드|계좌|카드\s*번호|전화\s*번호|폰\s*번호|연락처|집\s*주소|공인\s*인증/;
  function unheardTail(id,t){return privateData.test(String(t||''))?' 몰라도 돼. 그런 건 나한테 말고 안전한 데 적어 둬.':(talk.unheard[id]||talk.unheard.mugi);}
  function plain(value) {
    return String(value||'').trim().toLowerCase().replace(/([ㅋㅎㅠㅜ])\1{2,}/g,'$1$1')
      .replace(/발펴|발푭/g,'발표').replace(/논믄/g,'논문').replace(/걱졍/g,'걱정').replace(/머해|모해/g,'뭐해')
      .replace(/그랫/g,'그랬').replace(/마자/g,'맞아').replace(/댓어/g,'됐어');
  }
  const compact = s => s.replace(/[\s.,~!…]/gu,'');
  function particle(word, withFinal, without) {
    const code = word.charCodeAt(word.length-1)-0xac00;
    return word+(code>=0 && code<=11171 && code%28 ? withFinal : without);
  }
  const choose = (arr, index) => arr[Math.abs(index)%arr.length];
  const labelOf = key => subjects.find(s=>s[0]===key)?.[1] || (key.startsWith('open:')?key.slice(5):'그 얘기');
  function topicOf(text) {
    const terms=text.split(/말고|아니라|아니고|보다(?:는)?/);
    const last=terms.at(-1);
    const custom=last.match(/(?:다른\s*얘기[, ]*|(?:그런데|근데)\s*)?([가-힣A-Za-z]{2,16})\s*(?:이야기|얘기|이야기로|얘기로)/);
    const found=subjects.map(([key,,re])=>{
      const m=re.exec(last);
      // A room in which something happens is not necessarily what we're talking about.
      return {key,at:m?m.index:-1,place:m && /^(?:에서|에\s)/.test(last.slice(m.index+m[0].length))};
    }).filter(r=>r.at>=0).sort((a,b)=>Number(a.place)-Number(b.place)||a.at-b.at);
    if(found.length)return found[0].key;
    if(custom && !/^(?:아까|다른|방금|다시|그때|그거|이번|원래|우리|너희|나의|오늘|무슨|처음|그전|하던|내가|놀던|옛날|나중에|이따|이따가|조금|잠깐|지금|내일|그냥|일단|좀)$/.test(custom[1]) && !/^(?:너|나|저|너희|걔|쟤)(?:랑|와|하고|한테|에게|는|은|도)?$|(?:랑|와|하고|한테|에게|에서|으로|처럼|보다|까지|부터|만큼|니까|하니까)$/.test(custom[1]))return 'open:'+custom[1];
    const activity=last.match(/(?:^|\s)([가-힣A-Za-z]{2,14}?)(?:을|를)?\s*(?:(?:한번|같이|좀|다시|조금)\s*)?(?:배우|배워|연습하|시작했|하러\s*가|하러\s*갔|만들기\s*시작)/);
    // "눈이 오기 시작했어": something that happens to the weather is not an activity the player took up.
    const before=activity?last.slice(0,activity.index+activity[0].length-activity[0].trimStart().length):'';
    if(activity && !/^(?:이제|처음|다시|내가|요즘|지금|우선|한번|같이|조금|좀)$/.test(activity[1]) && !(/(?:오|내리|불|뜨|지|떨어지|흐르|퍼지|켜지|꺼지|끊기|막히|터지|울리|저물|밝아지|어두워지|추워지|더워지|따뜻해지)기$/.test(activity[1]) && /[가-힣]{1,6}(?:이|가)\s*$/.test(before)))return 'open:'+activity[1];
    return '';
  }
  const feelings=[
    ['lighter',/(?:좀|많이|한결|훨씬)\s*낫(?:다|네|구나|군|겠다)|후련|안심|다행|홀가분|나아졌|괜찮아졌|기분이?\s*(?:나아|풀)|마음.{0,4}놓|한결|잘됐|뿌듯|후련/],
    ['tired',/피곤|녹초|지쳤|지쳐|지친|기운.{0,4}없|버겁|힘들|힘드|벅차|기진|피로|몸살|탈진|번아웃/],
    ['irritated',/짜증|빡치|빡쳐|열받|화나|화가 나|억울|킹받/],
    ['nervous',/걱정|불안|긴장|무서|무섭|두려|겁나|떨[려리]|겁나|망할|망치(?:면|까|지\s*않|게|는)|압박|부담|심장.{0,5}(?:뛰|두근|쿵|터)|두근거|조마조마|초조|가슴이?\s*(?:뛰|답답|콩닥)|콩닥/],
    ['low',/외롭|외로|슬[퍼프]|우울|속상|서럽|서운|눈물|내\s*탓|자책|내가 싫|허전|공허|쓸쓸|울적|막막|울고\s*싶|울었|서글|비참|마음.{0,4}(?:무거|무겁)|먹먹|착잡|심란/],
    ['setback',/망했|망쳤|망친|망함|말아먹|죽\s*쒔|엉망|꼬였|버벅|얼어붙|굳었|틀렸|실수했|실수를|혼났|까였|탈락|불합격|반려|퇴짜|날렸|놓쳤|못\s*했|못\s*봤|못\s*냈|안\s*풀렸|잘\s*안\s*(?:됐|됨|풀|나왔)|(?:대답|답|말)(?:을|이)?\s*(?:못|안\s*나)/],
    ['happy',/신나|신났|행복|기뻐|기쁘|좋았|재밌|즐겁|합격|잘\s*(?:됐|풀렸|끝났|넘어갔)|통과했|(?<![가-힣])붙었|칭찬\s*(?:받|들)|설렌|설레|기대돼|좋은\s*소식/]
  ];
  const heavyFeelings=new Set(['setback','low','tired','nervous','irritated']);
  // "요즘 안 행복해", "뭘 해도 즐겁지 않아", "안 좋은 소식 들었어", "좋았던 적이 없어": a glad word that is denied is no gladness
  const gladNot=/(?<![가-힣])(?:안|못)\s*(?:신나|신났|행복|기뻐|기쁘|좋았|재밌|즐겁|즐거|설레|설렌|기대돼|좋은\s*소식)|(?:신나|행복하|기쁘|좋았|재밌|즐겁|설레)(?:지|진)(?:가|는|도)?\s*(?:않|못)|(?:좋았던|행복했던|행복한|재밌었던|신났던)\s*(?:적|날|기억|일|때)(?:이|은|도|가)?\s*(?:한\s*번도\s*)?(?:없|별로)/g;
  const gladMood=/행복|기뻐|기쁘|즐겁|즐거|신나|신났|설레|설렌|기분|하루|요즘|소식|결과|마음|사는/;
  function feeling(text) {
    if(/(?:마음|맘).{0,3}(?:안|못)\s*놓|(?:안|못)\s*놓여/.test(text))return 'nervous';
    if(/(?:안\s*(?:불안|떨|피곤|무섭)|(?:걱정|부담|긴장).{0,3}(?:안|없)|(?:불안|힘들|걱정|피곤|긴장)하지\s*않)/.test(text))return 'lighter';
    const found=feelings.find(([,re])=>re.test(text))?.[0] || '';
    // "재밌지 않아?" asks for agreement: read as it was before
    const gladTag=/(?:지|진)(?:가|는|도)?\s*않[가-힣]{0,3}\s*[?？]+\s*$|않(?:니|냐|나)[.!~\s]*$/;
    if(found==='happy' && text.search(gladNot)>=0 && !gladTag.test(text)){
      // "안 행복한 건 아니야": the denial is denied, so neither glad nor low
      if(/(?:건|것은|게|거는|것도|거|건데)\s*아니/.test(text))return '';
      // what is left may still be glad ("별로 안 좋았는데 그래도 재밌었어"); a denied mood is a low one, a denied "it was good" is left to the other readers
      const rest=text.replace(gladNot,' ');
      return feelings.find(([,re])=>re.test(rest))?.[0] || (gladMood.test(text)?'low':'');
    }
    return found;
  }
  const whenRE=/(?:이번\s*주\s*|다음\s*주\s*|다다음\s*주\s*)?[월화수목금토일]요일|(?:\d{1,2}월\s*)?\d{1,2}일(?:\s*[월화수목금토일]요일)?|오늘|내일|모레|어제|다음\s*(?:주|달)|이번\s*(?:주|달)/;
  const clockRE=/(?:오전|오후|저녁|새벽|아침)?\s*(?:\d{1,2}(?::\d{2}|시(?!간)(?:\s*\d{1,2}분|\s*반)?)|(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*시(?!간)(?:\s*반)?)/;
  // A saved 'tomorrow' belongs to the date it was said, including after a restart.
  function calendarLabel(value,stamp){
    if(!Number.isFinite(stamp))return value;
    const then=new Date(stamp), now=new Date();
    if(then.toDateString()===now.toDateString())return value;
    const simple={어제:-1,오늘:0,내일:1,모레:2};
    const week=value.match(/^(이번|다음|다다음)\s*주(?:\s*([월화수목금토일])요일)?$/);
    if(!Object.hasOwn(simple,value) && !week)return value;
    const day=week?({이번:0,다음:7,다다음:14}[week[1]]-(then.getDay()+6)%7+
      (week[2]?'월화수목금토일'.indexOf(week[2]):0)):simple[value];
    then.setDate(then.getDate()+day);
    return (then.getFullYear()!==now.getFullYear()?then.getFullYear()+'년 ':'')+
      (then.getMonth()+1)+'월 '+then.getDate()+'일'+(week && !week[2]?' 주간':'');
  }
  // An ordinal is an event position when predicated of a speaker or turn.
  // Attributive phrases (e.g. the last chapter or fourth photo) describe an object.
  function speakingOrder(text){
    const match=text.match(/(첫\s*번째|[두세네]\s*번째|다섯\s*번째|여섯\s*번째|일곱\s*번째|마지막(?:\s*순서)?|첫\s*순서|\d+\s*(?:번째|번\s*순서))/);
    if(!match)return '';
    const word=match[1],tail=text.slice(match.index+match[0].length).trimStart();
    const predicated=/^(?:[,.!?…~]|$|(?:이야|야|이래|래|였|이었|더라|이더라|라고|이라고|인가|라서|이라서)|(?:으?로)(?:\s*(?:바뀌|바꼈|변경|정정|정해|밀|옮|발표|연주|등장|나가|나서|배정|들어가|하기로|하자|하려고|하는|해)|$))/.test(tail);
    return predicated || /순서$/.test(word) || /^(?:순서|순번|차례|주자|발표자)/.test(tail) ? word : '';
  }
  function requestField(t){
    const lookingBack=/기억|했더라|더라|랬지|그랬지|였지|뭐였|뭐랬|뭐라|했지|다고\s*했|말했|말한|정했|정한/.test(t);
    const askingWhat=/뭐|무엇|뭘|무슨|어떤|어느|왜|어째서|이유/.test(t);
    if(askingWhat && /떨|긴장|두렵|걱정|불안|무서|부담|걸리|걸렸|겁/.test(t) && (lookingBack || /내가|내\s*(?:걱정|고민)/.test(t)))return 'concern';
    if(/몇\s*(?:번|째)|순서|순번|차례/.test(t) && !/누가|누구/.test(t))return 'order';
    if(/몇\s*(?:분|명|장|개)|얼마나\s*(?:걸|길|오래)|(?:소요\s*시간|분량|길이)/.test(t))return 'amount';
    if(/언제|며칠|몇\s*시|요일/.test(t) || (lookingBack && /시각|시간|일정|날짜|마감/.test(t)))return 'schedule';
    if(/(?:들르|들러|들른|들를|들려(?!\s*(?:줘|주|줄|줬|드))|사러|가는\s*길)/.test(t) && /어디|어느/.test(t))return 'stop';
    if(/어디|어느\s*(?:방|강의실|강당|관|홀|층|건물|교실|도서관|카페|공원)|장소/.test(t))return 'place';
    if(/누구|누가|누굴|어느\s*사람/.test(t))return /누구\s*(?:거|꺼|차례|일정|발표)|누가\s*(?:발표|담당)/.test(t)?'owner':'person';
    if(/담당|역할|파트/.test(t))return 'task';
    if(/제목|이름/.test(t))return 'name';
    if(/모양|생김새|색깔|무슨\s*색|재질|무늬|크기/.test(t))return 'attribute';
    return lookingBack && askingWhat?'general':'';
  }
  // What went wrong, so the reply can receive that event instead of a generic beat.
  const troubles=[
    ['conflict',/싸웠|싸움|다퉜|다툼|말다툼|삐졌|절교/],
    ['tooLate',/(?:지금|이제|이미|벌써)\s*(?:해도|하면|가도|봐도|시작해도|해봐야)?\s*늦었|너무\s*늦었|늦었겠지|늦은\s*것\s*같|늦었나/],
    ['late',/지각|늦잠|놓치고|놓쳤|늦었|늦어서|막차/],
    ['loss',/잃어버|잃었|분실(?!함)|두고\s*(?:왔|내렸|나왔)|없어졌/],
    ['sick',/아파|아프|아픈|병원|토했|열이\s*(?:나|났)|기침|밥을?\s*안\s*먹/],
    ['fail',/안\s*나와|안\s*나오|안\s*나왔|안\s*됐|안\s*돼서|망했|망쳤|(?:시험|면접|선발|오디션|예선|본선|심사)(?:에|에서)?\s*(?:또\s*)?떨어졌|탈락|실패/],
    ['worst',/최악|엉망|되는\s*게\s*없|꼬였/],
    ['long',/하루\s*종일|종일|밤새|내내/]
  ];
  // A date is a fact to keep only when something is scheduled on it. "오늘 날씨 좋다"
  // and "어제 친구랑 싸웠어" use the date as narrative time.
  const scheduled=/약속|일정|마감|예약|생일|파티|모임|여행|면접|출근|근무|시험|발표|세미나|수업|회의|진료|시작|끝나|열려|열린|한대|하기로|보기로|만나기로|잡혔|정했|이야$|야$|있어$|래$/;
  const planned=/하려고|해\s*보려고|할\s*거야|할\s*거임|할\s*게|할\s*예정|계획이|끝나면|끝나고(?!\s*(?:왔|갔|오는|가는|집|돌아|나왔))|마치면|하고\s*나서/;
  const kin=/(동생|친구|언니|누나|오빠|형|엄마|아빠|선배|후배|동기|교수님|강아지|고양이|앵무새|햄스터|토끼|거북이|물고기|문조|잉꼬|카나리아|금붕어|도마뱀|고슴도치|다람쥐|기니피그|병아리|할머니|할아버지)/;
  const bare=w=>w.replace(/(?:이었어|였어|이었지|였지|으로|이랑|이야|이에요|예요|이라고|라고|을|를|이|가|은|는|로|랑|야|도)$/,'');
  const roleOf=text=>text.match(/담당자|진행자|연출자|감독|작가|연주자|팀장|주인|연락책|연사|반장/)?.[0]||'';
  // Record a colour only when the player actually describes a named object.
  // Both “연두색 상자야” and “상자는 연두색이야” assert the same relation.
  function describedColour(text){
    const colour='([가-힣]{1,7}색|분홍|연두|초록|보라|주황|노랑|검정|하양)';
    const object='([가-힣A-Za-z0-9]{1,16}?)',ending='(?:이야|야|이에요|예요|이었어|였어)(?=[.!~\\s]|$)';
    const before=text.match(new RegExp('(?:^|\\s)'+colour+'\\s+'+object+ending));
    if(before)return {kind:'색',object:before[2],value:before[1]};
    const after=text.match(new RegExp('(?:^|\\s)'+object+'(?:은|는|이|가)\\s+'+colour+ending));
    return after?{kind:'색',object:after[1],value:after[2]}:null;
  }
  function attributeOf(text){
    const match=text.match(/(모양|생김새|색깔|색상|색|재질|무늬|크기)(?=[은는이가을를인였이?\s]|$)/);
    if(!match)return null;
    const words=text.slice(0,match.index).trim().split(/\s+/).filter(w=>! /^(?:어떤|무슨|어느|최종적으로|혹시)$/.test(w));
    const object=(words.at(-1)||'').replace(/(?:의|은|는|이랑)$/,'');
    return {kind:/^색/.test(match[1])?'색':match[1]==='생김새'?'모양':match[1],object,after:text.slice(match.index+match[0].length)};
  }
  function factTarget(text,slot){
    if(slot==='name'){
      const noun=text.match(/([가-힣A-Za-z0-9]+?)(?:의)?\s+(?:제목|주제|이름|별명)/)?.[1]||'';
      return /^(?:그|내|네|그거|처음|아까|붙인|친구|동생|뭐|다시)$/.test(noun)?'':noun;
    }
    // The named occasion in the affirmative clause identifies a date; a later
    // negated alternative (or another sentence) is not its owner.
    const clause=text.split(/[.!?]/)[0];
    // The first word that really names an occasion; "오전" ends in 전 but is only a time of day.
    const notOccasion=/^(?:언제|어제|이제|현재|문제|과제|전체|전에|실제|주제|정확히|오전|오후|이전|이후|직전|그전|지금)$/;
    const m=Array.from(clause.matchAll(/(?:^|\s)([가-힣A-Za-z0-9]*(?:공연|방송|상영|축제|여행|수업|발표|연습|면접|시험|회의|시합|예약|리허설|모임|[가-힣](?:제|전|회|식)))(?=에서|에게|[은는이가을를의에와과]|\s|$)/g)).find(x=>!notOccasion.test(x[1]))||null;
    if(!m){
      const subject=clause.match(/(?:^|\s)([가-힣A-Za-z0-9]{2,15}?)(?:은|는|이|가)\s+(?=(?:언제|[월화수목금토일]요일|(?:다음|이번)\s*주|내일|모레))/)?.[1];
      return subject&&!/날짜|순서|일정|요일|시간|시각|^(?:그거|이거|그날|이날|그때|그전)$/.test(subject)?subject:'';
    }
    const qualifier=clause.slice(0,m.index).trim().split(/\s+/).at(-1)||'';
    // For repeated kinds of events, keep the distinguishing noun ("합창 공연").
    if(/^(?:공연|방송|수업|연습|시합|회의|예약|모임)$/.test(m[1])&&qualifier&&!/(?:은|는|이|가|을|를|에서|에는|까지|에)$/.test(qualifier)&&!/^(?:그|내|네|원래|다시|아까|나중|다음|이번|먼저|다른|별개로|오전|오후|저녁|아침|새벽|내일|모레|어제|오늘|그럼|그러면|그래서|근데|그런데|혹시|아|참)$/.test(qualifier)&&!/^\d/.test(qualifier))return qualifier+' '+m[1];
    return m[1];
  }
  // Heavy events are received as events. They are never a cue for a hobby joke.
  const seriousKinds=[
    ['death',/돌아가셨|돌아가시|돌아가신|세상을?\s*떠|사망|장례|부고|하늘나라|(?:엄마|어머니|아빠|아버지|할머니|할아버지|친구|동생|오빠|형|누나|언니|남편|아내|삼촌|이모|고모|선생님|강아지|고양이|반려견|반려묘|햄스터|토끼|거북이|앵무새|금붕어|가족)(?:가|이|께서|는|도)?\s*(?:갑자기\s*)?(?:죽었|죽어서|죽은|숨졌)/],
    ['grave',/응급실|쓰러(?:지셔|지셨|지신|졌|져)|중환자|위독|수술|입원|실려\s*갔|(?:^|[\s,])(?:폐|위|간|유방|대장|췌장|갑상선)?암(?=$|[\s,.?!]|이|을|에|은)|교통사고|사고(?:가|를)?\s*(?:났|당|나서)|사고로|골절|뇌출혈|심장마비|불(?:이)?\s*(?:났|나서)(?!게)|화재|지진(?:이)?\s*(?:났|나서)/],
    ['job',/폐업|부도|(?:가게|회사|공장|식당)(?:가|를)?\s*(?:문을\s*)?닫게|문을\s*닫게\s*됐|해고|권고사직|실직|(?:회사|직장|알바)\S*\s*(?:잘렸|짤렸)|(?:근로|고용|회사|직장)\s*계약\s*(?:해지|종료)/],
    ['breakup',/이별|차였|이혼|절교|손절|(?:남자친구|여자친구|애인|남편|아내|연인)(?:랑|와|과|이랑|하고)?\s*(?:헤어졌|깨졌|끝났)/]
  ];
  const seriousRE=new RegExp(seriousKinds.map(([,re])=>re.source).join('|'));
  const placeStop=/^(?:오늘|어제|내일|아까|방금|거기|여기|저기|이번|다음|지금|요즘|밖|안|집|그거|이거|우리|내가|나는)$/;
  const placeWords='관|호|홀|광장|도서관|공원|강의실|연구실|카페|강당|세미나실|식당|학원|가게|편의점|문구점|서점|체육관|영화관|놀이터|사무실|회사|학교|병원|시장|마트|역|터미널|해변|바닷가|부두|물가|정원|꽃밭|언덕|숲|호수';
  // Where something happens, taken from how it was said (에서, ~네 집, 밑에 있었어), not from a list of buildings.
  function placeIn(v){
    const home=v.match(/((?:[가-힣A-Za-z0-9]{1,6}네|우리|내|네|저희)\s*집)(?:에서|이야|야|으로|에|이래|래)/);
    if(home)return home[1].replace(/\s+/g,' ');
    const known=v.match(new RegExp('([가-힣A-Za-z0-9]*(?:'+placeWords+'))(?:에서|이야|야|로|이래|래|에\\s|\\s*$|\\s+(?:스터디|모임|수업|약속|파티|회의|미팅|공연|전시|행사))'));
    if(known)return known[1];
    const gen=v.match(/(?:^|\s)((?:[가-힣A-Za-z0-9]{2,8}\s+)?[가-힣A-Za-z0-9]{2,8})에서\s*(?:하|해|열|만나|모이|모여|보기|먹|진행|한대|모임|파티|만나기|졸|잤|탔|봤|샀|걸었|뛰었|놀았|쉬었|읽었|썼|기다렸|넘어졌|떨어뜨렸|떨어졌)/);
    if(gen&&!placeStop.test(gen[1]))return gen[1];
    const foundAt=v.match(/(?:^|\s)([가-힣]{1,8})(?:에서|에)\s*(?:찾았|발견했|나왔)/);
    if(foundAt&&!placeStop.test(foundAt[1]))return foundAt[1];
    const under=v.match(/([가-힣]{1,6}\s*(?:밑|아래|위|옆|앞|뒤|속|안|주머니|서랍|가방))(?:에서|에)?\s*있었/);
    return under?under[1]:'';
  }
  // For a heavy event, the relative closest before the event word owns it ("친구 아버지가 돌아가셨대" is the father).
  const kinHeavy=/외할머니|외할아버지|할머니|할아버지|아버지|어머니|아빠|엄마|삼촌|이모|고모|이모부|형|누나|언니|오빠|동생|친구|선배|후배|남편|아내|남자친구|여자친구|아들|딸|강아지|고양이/g;
  function kinNear(t){
    const at=t.search(seriousRE);
    const found=Array.from(t.matchAll(kinHeavy)).filter(m=>at<0||m.index<at);
    return found.at(-1)?.[0]||'';
  }
  // Any word about the body or health: a line holding one is never taken as only a busy day.
  const bodyWords=/감기|아파|아프|아픈|아팠|몸살|열이|열나|배탈|체했|체한|속이|속\s*쓰|쓰려|쓰리|입맛|식욕|토했|토할|구토|메스꺼|울렁|어지러|어질|현기증|쓰러|기절|핑\s*돌|눈앞|몸이|몸도|몸\s*상태|컨디션|기운|힘이\s*(?:없|안|빠)|머리가|두통|가슴|심장|숨이|숨\s*막|떨려|떨리|다이어트|살\s*(?:빼|쪘)|굶|병원|약\s|증상|죽|못\s*살/;
  // Asking back what was said ("몇 시에 나간다고 했더라", "나간다 그랬지") is a recall whatever words of leaving it holds.
  const leaveRecall=/(?=.*(?:몇\s*시|언제|어디|뭐|누구|며칠|몇\s*[가-힣]))(?=.*(?:그랬(?:지|더라|었|나)|했(?:더라|었|지|나|던)|[라다]고\s*(?:했|말|얘기)|얘기\s*했|이야기\s*했|말\s*했|정했|였지|였더라))|(?:[라다냐자]고)\s*했(?:더라|었|지|나)|했더라|했었지|뭐였|기억(?:나|하|해\s*\?)/;
  const leaveKept=/이만|먼저|잘\s*자|굿나잇|잘\s*있어|쉴게|잘게|(?:나|난)\s*(?:갈게|가볼게)(?!\s*(?:라고|다고))/;
  function farewellKind(t){
    if(/죽고\s*싶|자해|자살|목숨을\s*끊/.test(t))return '';
    // A recall wins over the words of leaving it holds; only an explicit leaving word keeps the goodbye.
    if(leaveRecall.test(t)&&!leaveKept.test(t))return '';
    // Ending a topic ("그 얘기는 이만 끝낼게") is not leaving the chat.
    if(/(?:얘기|이야기|주제|질문|부분|건|거|것|말|농담)(?:은|는|도|을|를)?\s*이만\s*(?:쓸|접|줄일|끝낼|마칠)/.test(t))return '';
    if(!/[?？]/.test(t)&&/이만\s*(?:쓸|접을|줄일|끝낼|마칠|나갈|빠질|들어갈)(?:게|래|께)/.test(t))return 'later';
    if(!/[?？]/.test(t)&&/잘\s*자|잘게|잘래|굿나잇|(?<![가-힣])바이(?![가-힣])|이만\s*(?:쉴|잘|자)|자러\s*(?:갈|가|간|감)|폰.{0,3}내려/.test(t))return 'sleep';
    if(!/[?？]/.test(t)&&/(?:잘|푹)\s*쉬(?:어|세요|셔|렴)요?[\s.!~…]*$/.test(t))return 'later';
    const complaint=/싶은데|싶지만|(?:하지만|그런데|근데)|잠이?\s*(?:안|못)|못\s*자|안\s*와|뒤척|불면|힘들|우울|무서|외로|슬퍼|속상/.test(t);
    const planCue=/주말|내일|모레|휴가|연휴|방학|다음\s*주|이번\s*주|집에서|카페에서|여행/.test(t);
    if(/(?:얘기|이야기|수다|대화)(?:만|좀)?\s*(?:더\s*)?(?:하|떨)고/.test(t))return '';
    if(!complaint&&!planCue&&!/[?？]/.test(t)&&/(?:쉴게|쉴래|쉬려고|쉬러\s*갈게|쉬어야겠(?:다|어)?|쉬어야지|쉬겠|쉬고\s*싶어|누워\s*(?:볼게|볼래|야겠|있을게)|눕겠(?:습니다|어)|누울게|자겠습니다|쉬겠습니다|조용히\s*(?:있고\s*싶어|있을게|쉴게|지내고\s*싶어)|혼자\s*(?:있고\s*싶어|있을게)|이만\s*(?:할게|끝낼게|갈게)|그만\s*쉴게|오늘은\s*(?:이만|여기까지)(?:만)?\s*(?:할게|할래|쉴게|하자|하려고|끝낼게|마칠게|쉬려고))(?:요|용)?[\s.!~…]*$/.test(t))return 'rest';
    if(!/[?？“”"「」]/.test(t)&&/(?:이따(?:가)?|나중에|담에|다음에|조금\s*있다(?:가)?)\s*(?:또|다시)?\s*(?:얘기하자|이야기하자|보자|봐|연락할게|올게|만나자)(?:요)?[\s.!~…ㅎㅋ]*$/.test(t))return 'later';
    return '';
  }
  // Content words of a question, used to find the utterance or fact it asks about.
  const questionNoise=/^(?:기억|기억해|기억나|알아|알지|알고|뭐였|뭐였지|뭐라고|뭐랬|말했|했지|했더라|내가|내|나는|아까|다시|혹시|그때|시야|몇시|그럼|그러면|그래서|근데|그런데|언제|어디|누구|무엇|어떤|무슨|어느|뭐|뭘|있었|이었|였더라|얘기|이야기|그거|이거|그건|저번|지난번|우리)$/;
  function keyWords(t){
    return Array.from(t.matchAll(/[가-힣A-Za-z0-9]{2,}/g),m=>m[0].replace(/(?:에서|에게|한테|으로|이랑|라고|이라고|인지|는지|은지|던지|했는지|했더라|했지|였지|이었지|은|는|이|가|을|를|에|의|도|만|로|랑|과|와)$/,''))
      .filter(w=>w.length>=2&&!questionNoise.test(w));
  }
  // The part of 'own' that asks about the resident's day or doing; any other question aimed at 너 is not answered with a scene line.
  const ownDayRe=/(?:점심|저녁|아침|오늘).{0,6}뭐\s*(?:먹었|먹은|먹음|드셨)|오늘\s*뭐\s*(?:했|해|하고)|뭐\s*(?:하구|하고|하는 중|해)|근황|요즘\s*뭐|네\s+(?:얘기|쪽|이야기)|너.?뭐|누구랑|같이/;
  function readTurn(text,stamp) {
    const t=plain(text),s=compact(t),facts={},raw=String(text||'').trim();
    const question=/[?？]|언제|며칠|몇\s*시|몇\s*(?:분|명|개|장|번|째)|누구|무슨\s*요일|뭐였|뭐랬|기억(?:해|나|하지|하고)|다시\s*(?:말해|알려)|어디(?:야|더라|라고|였)/.test(t) || /(?:뭐|뭘|누가|왜|어떤|어느).{0,38}(?:더라|했지|그랬지|랬지|기억)/.test(t) || /(?:다고|라고)\s*했(?:지|더라)/.test(t) || /(?:수\s*있을까|될까|괜찮을까|맞을까|나을까|있을까|나올까|걸릴까|비쌀까|많을까|힘들까|야\s*할까|야\s*될까)\s*$/.test(t) || /뭐\s*(?:[가-힣]{1,4}\s*)?(?:읽|하|먹|보|듣|마시|만들|그리|쓰)(?:고\s*있어|는\s*중|고\s*있니|니|냐)\s*$/.test(t);
    const correction=/말고|아니라|아니고|바뀌|바뀌었|바꼈|바꿨|바꾼|바꿔서|늦춰|늦췄|앞당|당겨졌|미뤄졌|미뤘|밀렸|정정|사실은|취소됐|변경|정확히는|잘못\s*(?:말|알)|아니[, ]|아니다|^아냐|^아니야/.test(t);
    // A question aimed at the resident ("무서운 거 있어?") is not the player's own feeling.
    // "지난 저녁" ends in "난 " and is not the player's "난"
    const firstPerson=/내가|나는|(?<!지)난\s|내\s|나도|우리|나한테|내게|나\s/.test(t);
    const recallAsk=/기억(?:해|나|하|나니|하니|하고)|알(?:아|지|고\s*있)|했더라|더라|랬지|그랬지|였지|뭐였|뭐랬|뭐라고\s*했|다고\s*했|말했|말한|했지|다시\s*(?:말해|알려)/.test(t);
    const addressed=/너|넌|네가|니가|너희|너도/.test(t)||/^[가-힣]{1,4}[야아]\s/.test(t);
    const asksHabit=/잘\s*잤|잠(?:은|도)?\s*잘\s*자|(?:있어|없어|있니|있냐|좋아해|좋아하니|싫어해|무서워해|무섭니|무섭냐|무서워|뭐\s*해|뭐\s*하(?:니|냐|고\s*지내|고\s*놀)|뭐\s*할\s*거|뭐\s*할래|어때|뭘\s*좋아|지내)\s*[?？]*\s*$/.test(t)||/(?:제일|가장|요즘)\s*(?:즐거운|신나는|재밌는|설레는|기대되는|행복한|무서운|좋아하는)|비\s*오는|눈\s*오는|날씨|주말에\s*뭐|취미/.test(t);
    const sleepTimeAsk=/몇\s*시(?:쯤|경)?에\s*(?:자|잠들|일어나)(?:니|냐|는데)?\s*[?？]*$/.test(t);
    const toYou=question&&!firstPerson&&!recallAsk&&!requestField(t)&&(addressed||asksHabit||sleepTimeAsk)&&!/^(?:그래서|진짜|왜|뭔데|어떻게|그다음|뭐야|뭐라고)[?？!.~\s]*$/.test(t);
    const farewell=farewellKind(t);
    const value=t.split(/말고|아니라|아니고|정확히는|정정[,:]\s*|아니[, ]|아니다[, ]*|^아냐[, ]*|^아니야[, ]*/).filter(Boolean).at(-1)||t;
    const calendar=whenRE.exec(value),clock=clockRE.exec(value);
    const topic=topicOf(t);
    const agreedEarly=/(?:하|가|보|만나|먹|열|모이|놀|사)기로/.test(t);
    const eventful=!!clock || correction || agreedEarly || calendar&&/요일.{0,8}(?:맞아|맞더라)/.test(value) || scheduled.test(value.replace(/[.!?~\s]+$/,'')) && !/(?:했|었|았|였)(?:어|다|지|네|는데)?$/.test(value.replace(/[.!?~\s]+$/,'')) ||
      ['talk','paper','grad','test','party','work'].includes(topic);
    const narrated=/(?:했|었|았|였|갔|왔|봤|됐)(?:어|다|지|네|는데|거든)?[.!~\s]*$/.test(value);
    // "10분 발표" is a duration, while "오후 2시 10분" is a clock.
    const duration=value.replace(clock?.[0]||'\u0000','').match(/(\d+\s*(?:분|시간|장|명|개|번|주|개월))(?:짜리|쯤|정도|쯤|만|이나|밖에|[ ,.!?]|$|이|야|으|로|의|씩|쯤)/);
    const order=speakingOrder(value);
    // "이름 붙이는 중ㅋㅋ" talks about naming; what follows the word is a verb phrase or laughter, not a name.
    const notAName=c=>/^(?:말|말인|이야기|얘기|궁금해|궁금한데|있잖아|알려줘|알아)$|[ㅋㅎㅠㅜ]|(?:^|\s)(?:붙이|붙여|붙였|짓|지어|지었|정하|정해|정했|고르|골라|골랐|바꾸|바꿔|바꿨|부르|불러|부른)|(?:는|은|ㄴ|던)\s*중$|중$/.test(c.trim());
    const candidateName=value.match(/(?:제목|주제|이름|별명)(?:은|는|이|가|을|를|:)?\s*(?:뭐냐면\s*)?['"“‘]?([^!?.,'"”’\n]{1,30}?)(?:['"”’]|(?:이야|야|이래|라(?:고|는)|으로\s*(?:정|바)|인데|로\s*(?:정|바)|이었어|였어)|$)/);
    const who=value.match(/(동기|친구|후배|선배|동생|언니|누나|오빠|형|교수님|엄마|아빠|팀원)(?:\s*([가-힣]{2,4})(?:의|이가))?(?:\s*(?:이랑|랑|가|한테|에게|하고|의|이|랑|랑은|거야|거였어)|$)/);
    const where=placeIn(value);
    const agreed=/기로\s*(?:했|정했|됐|되었|한)|(?:하|가|보|만나|먹|열|모이|놀|사)기로/.test(t);
    const agreedWhatRaw=(t.match(/(?:^|\s)([가-힣]{1,6}(?:\s+[가-힣]{1,4})?)기로\s*(?:했|정했|됐|되었|한)/)||[])[1]||'';
    const agreedVerb=(t.match(/([가-힣]{1,4})기로\s*(?:했|정했|됐|되었|한)/)||[])[1]||'하';
    const agreedWhat=agreedWhatRaw&&!/에서|에\s|으로/.test(agreedWhatRaw)?agreedWhatRaw:agreedVerb;
    const stopM=value.match(/(?:^|\s)([가-힣A-Za-z0-9]{2,8}?)(?:에|을|를)?\s*(?:잠깐\s*)?(?:들러|들렀|들를|들르|들려(?!\s*(?:줘|주|줄|줬|드)))/);
    const errand=(value.match(/(?:^|\s)([가-힣A-Za-z0-9]{1,8}?)(?:도|을|를)?\s*(?:사야|사러|사려고|살\s*거|사올|사서)/)||[])[1]||'';
    const lostM=value.match(/(?:^|\s)([가-힣A-Za-z]{2,8}?)(?:을|를|이|가|도)\s*(?:[가-힣]{1,6}\s+)?(?:[가-힣]{1,6}(?:에서|에)\s*)?(?:어디\s*)?(?:두고\s*(?:왔|내렸|내린|나왔|나온|갔)|놓고\s*(?:왔|내렸|내린|나왔|나온|갔)|잃어버렸|잃어버린|잃어버려|잃었|분실(?!물|함))/)||
      value.match(/(?:^|\s)([가-힣A-Za-z]{2,8}?)\s*(?:어디\s*)?(?:두고\s*(?:왔|내렸|내린|나왔|나온|갔)|놓고\s*(?:왔|내렸|내린|나왔|나온|갔)|잃어버렸|잃어버린|잃어버려|잃었|분실(?!물|함))/);
    const picked=((question?null:t.match(/([가-힣]{1,6})(?:을|를)?\s*(?:하나\s*|한\s*개\s*|두\s*개\s*|세\s*개\s*|한\s*장\s*|두\s*장\s*|한\s*송이\s*|한\s*줌\s*|한\s*톨\s*|한\s*조각\s*)?주(?:웠|워)/))||[])[1]||'';
    const lostAt=(value.match(/(?:^|\s)([가-힣]{1,6})에\s*(?:두고|놓고)/)||[])[1]||'';
    const foundM=value.match(/(?:^|\s)(?:([가-힣A-Za-z]{2,8}?)(?:을|를|이|가|도)?\s*)?(?:찾았|찾음|찾은|발견했)/);
    const foundWord=foundM&&foundM[1]&&!/(?:었대|았대|했대|있대|었어|았어|했어|어요|이야|있어|래|대)$/.test(foundM[1])?foundM[1]:'';
    const foundObj=value.match(/(?:^|\s)([가-힣A-Za-z]{2,8}?)(?:을|를|도)\s*(?:[가-힣]{1,6}(?:에서|에)\s*)?(?:찾았|찾음|찾은|발견했)/);
    const lostSeen=value.match(/(?:^|\s)([가-힣A-Za-z]{2,8}?)(?:을|를|이|가)\s*(?:[가-힣\s]{0,14}?)(?:안\s*보여|안\s*보이|사라졌|없어졌|없어서)/);
    const lostName=lostM&&!/^(?:어디|뭘|그거|오늘|아까|방금)$/.test(lostM[1])&&!/(?:에|에서)$/.test(lostM[1])?(/^(?:마을|보물|구슬|겨울|가을)$/.test(lostM[1])?lostM[1]:lostM[1].replace(/(?<=[가-힣]{1})[을를]$/,'')):'';
    const foundName=foundObj&&!/^(?:어디|뭘|그거|드디어|결국|방금|아까)$/.test(foundObj[1])?foundObj[1]:'';
    // "못 찾았어" is still lost; "찾았어! 카페에 두고 왔더라" is found, the place only says where it was.
    const notFound=/(?:못|안)\s*찾|찾지\s*(?:못|않)|아직\s*(?:못|안)\s*찾/.test(value);
    const found=foundM&&!notFound;
    const thingState=question?'':found&&(lostName||lostSeen||(lostM&&lostAt))?'찾음':lostName||(lostM&&lostAt)||lostSeen?'잃어버림':found?'찾음':'';
    const thingName=lostName||(lostSeen&&!/^(?:어디|뭘|그거|오늘|아까|방금|마음|기분|힘)$/.test(lostSeen[1])?lostSeen[1]:'')||foundName;
    const petM=question?null:value.match(/(?:우리|내|제)\s*(고양이|강아지|햄스터|토끼|거북이|앵무새|물고기|문조|잉꼬|카나리아|금붕어|거북|도마뱀|고슴도치|다람쥐|기니피그|병아리|오리|페럿)\s+([가-힣]{1,4}?)(?:가|이|는|은|를|을|랑|도|한테|와|과)?(?=[\s,.!~]|$)/);
    const pet=petM&&!/^(?:병원|사료|밥|털|이름|얘기|사진|때문|요즘|오늘|어제|이야기|한테|그런|이랑|이제|너무|진짜|가끔|항상)$/.test(petM[2])?{kind:petM[1],name:petM[2]}:null;
    const readDone=question?'':/(?:책|소설|만화|원고)(?:을|를)?\s*(?:한\s*권을?\s*)?(?:다|끝까지)\s*읽었|완독/.test(t);
    const reportedDone=question?'':readDone?'책':(value.match(/(시험|면접|발표|수업|회의|알바|출근|모임|수술|행사|미팅|상담|검사|공연|촬영|강의|실험|과제|숙제|보고서|야근)(?:이|가|은|는|을|를)?\s*(?:끝나고|끝내고|마치고)\s*(?:집\s*)?(?:왔|오는|돌아왔|집에|가는\s*길|나왔)/)||[])[1]||'';
    const proposalM=value.match(/(?:^|\s)([가-힣]{2,8})(?:에|으로|로)?\s*(?:갈래|갈까|가자|가볼래|가볼까|가요|가실래)[?？!.~\s]*$/);
    const proposal=proposalM&&!/^(?:같이|우리|지금|빨리|다시|오늘|내일|이따|이제|혼자|함께|그럼|아니|너도|그냥|집)$/.test(proposalM[1])&&!/(?:^|\s)(?:나|난|내가)\s/.test(t)?proposalM[1]:'';
    // "같이 산책할까?": an invitation to the resident for an activity. It is answered as an invitation and never kept as a place.
    const inviteM=!proposal&&!/(?:^|\s)(?:나|난|내가)\s/.test(t)?value.match(/(?:같이|우리|함께)\s*(?:[가-힣]+\s+)?([가-힣]{2,6}?)(?:을|를)?\s*(?:할까|할래|해볼까|해볼래|볼까|볼래|먹을까|먹을래|마실래|만들까|만들래)[?？!.~\s]*$/):null;
    const invitation=inviteM&&/^(?:산책|나들이|소풍|피크닉|드라이브|구경|캠핑|마실|바람\s*쐬기|운동)$/.test(inviteM[1])&&!/술|약|담배|죽|내기|도박|한잔|맥주|소주|와인|수면|자해/.test(t)?inviteM[1]:'';
    const name=value.match(/(?:^|\s)([가-힣]{2,4}?)(?:이가|랑|하고|가)\s*(?:같이|함께|들어|오기로|와\s?주|연습|도와)/);
    const taste=value.match(/(?:^|나는\s*|난\s+|내가\s*|\s)([가-힣\w]+(?:\s+[가-힣\w]+){0,1}?)(?:을|를|이|가)\s*(?:좋아|좋더|제일 좋)/);
    const wholeNoun=w=>({고양:'고양이',오:'오이'})[w]||w;
    const quotedSpeech=/^(?:안녕하세요|안녕하십니까)[, .]|^(?:첫\s*(?:말|문장)|시작)은\s*[“‘"']/.test(value);
    const kinOwner=(value.match(new RegExp(kin.source+'(?:의)?\\s*(?:이름|별명|생일|취향|나이)'))||[])[1]||(pet?pet.kind:'');
    const noun=(value.match(/제목|주제|이름|별명/)||[])[0]||'';
    let statedRole='',statedAttribute=null;
    if(!question){
      if(order)facts.order=order;
      if(calendar&&!quotedSpeech&&eventful)facts.when=calendarLabel(calendar[0].trim(),stamp);
      if(clock)facts.clock=clock[0].trim();
      if(duration)facts.amount=duration[1];
      // "연구실에서 실험만 했어" narrates where something happened; it is not a venue to repeat back.
      if(where && (/장소/.test(value) || (!narrated||agreed||thingState==='찾음') && (eventful||thingState==='찾음' || /(?:이야|예요|이래|야|래)[.!~\s]*$/.test(value) || /에서\s*(?:해|한다|하는|해요|열려|열린다|모여|모인다|만나|할\s*거|할게)[.!~\s]*$/.test(value))))facts.place=where;
      if(stopM&&!placeStop.test(stopM[1])&&!/^(?:잠깐|거기|여기)$/.test(stopM[1]))facts.stop=stopM[1];
      if(pet)facts.name=pet.name;
      if(reportedDone)facts.finishedStep=reportedDone;
      if(candidateName && !/뭐|기억|뭔|어떤|누구|뭘/.test(candidateName[1]) && !notAName(candidateName[1]))facts.name=candidateName[1].trim().replace(/^[<「『]|[>」』]$/g,'');
      const role=value.match(/(?:^|\s)([가-힣]{2,8})(?:은|는|이|가)\s*(?:우리\s+)?(?:옆집\s+)?([가-힣]{2,5}?)(?:이야|야|이래)[.!~\s]*(?:$|[.!])/);
      if(role&&roleOf(role[1])){statedRole=roleOf(role[1]);facts.person=role[2];}
      const attr=attributeOf(value),stated=attr?.after.match(/^[은는이가]?\s+([^,.!?]{1,15}?)(?:이야|야|이었어|였어)[.!\s]*$/);
      statedAttribute=attr?.object&&stated?{...attr,value:stated[1].trim()}:describedColour(value);
      if(statedAttribute)facts.attribute=statedAttribute.value;
      const task=value.match(/(?:나는|내가|내\s*담당은|내\s*파트는)\s*([^.!?]{1,24}?(?:그림|파트|결과|도표|부분|그래프|소개|자료|장표|슬라이드|설명))(?:만|을|를|이야|야|\s)/);
      if(task)facts.task=task[1];
      const specificConcern=value.match(/((?:첫|마지막|중간|다음)\s*(?:장|부분|쪽|슬라이드)(?:의|에\s*있는)\s*[가-힣]{1,12})(?:이|가)\s*(?:(?:제일|가장)\s*)?(?:걱정|떨|겁|불안)/);
      const worry=specificConcern?.[1] || focusWord(value) || value.match(/(?:^|\s)([가-힣]+(?:\s+[가-힣]+)?)(?:이|가|에서)\s*(?:제일|가장)?\s*(?:걱정|떨|겁|불안)/)?.[1];
      if(worry && !/(?:^|\s)(?:지금도\s*|아직도\s*|계속\s*)?(?:손|발|몸|목소리|다리|입술|가슴|심장|마음|머리|배|무릎|어깨|목|허리|눈|얼굴|손가락|이마)(?:이|가|은|는|도)?$/.test(worry) && feeling(value) && feeling(value)!=='lighter')facts.concern=worry;
      if(!facts.person&&(who || name))facts.person=name?.[1] || who[1];
      // "네가 제일 좋아" likes the resident; it is no taste of the player's to repeat back
      if(taste&&!/^(?:너|네|니|넌|나|내|우리|너의)$/.test(taste[1].trim()))facts.taste=wholeNoun(taste[1].replace(/^나는\s*|^내가\s*/,'').trim());
      // "<thing>이 내 거야" says whose thing it is, not whose turn; the turn layer keeps that. Here the word means a turn or a plan.
      const thingOwned=/[가-힣]\s*(?:이|가|은|는|게|건)\s+(?:내|네|동생|언니|누나|오빠|형|친구|동기|후배|선배|엄마|아빠)\s*(?:거|꺼)(?:야|이야|예요|이에요|지|이지|임|다)?[.!~\s]*$/.test(value)&&!/발표|논문|일정|차례|순서|순번|파트|과제|시험|면접|수업|회의|마감|담당|역할/.test(value);
      if(!thingOwned&&/(?:내\s*(?:거|발표|차례|논문|일정)|내가\s*(?:하|해|발표))/.test(value))facts.owner='네';
      if(!thingOwned&&/(?:친구|동기|후배|선배|동생|교수님)(?:\s*(?:차례|거|발표|논문|일정)|가\s*하|의\s*)/.test(value))facts.owner=(value.match(/친구|동기|후배|선배|동생|교수님/)||[])[0];
      if(/(?:아직|못|안)\s*(?:끝|마치|마쳤|냈|제출|시작)/.test(value))facts.status='남아 있는';
      else if(/끝났(?!대|다고|다는|다던|다며)|끝냈|마쳤|통과했|제출했|보냈|완료|해냈|다 했/.test(value))facts.status='마친';
      else if(/취소됐|취소했|무산/.test(value))facts.status='취소된';
      else if(/미뤄|밀렸|연기됐/.test(value))facts.status='미뤄진';
      const step=value.match(/(연습|리허설|초안|인쇄|교정|준비|등록)(?:은|는|을|를|이|가)?\s*(?:방금|막|다|이제|어제|오늘)?\s*(?:끝|마쳤|했어)/);
      if(step && facts.status==='마친'){facts.finishedStep=step[1];delete facts.status;}
      if((facts.status==='마친' || facts.finishedStep) && facts.when){facts.finishedAt=facts.when;delete facts.when;}
    }
    let trouble=question?'':troubles.find(([k,re])=>re.test(t)&&!(k==='late'&&/미안|죄송/.test(t)))?.[0]||'';
    if((trouble==='sick'||trouble==='sickSelf') && /검사|검진|예약|정기|치과|안과|건강/.test(t) && !/아파|아프|열이|기침|토했/.test(t))trouble='';
    // a clean result from the clinic is good news, not a sickness
    if((trouble==='sick'||trouble==='sickSelf') && /(?:다\s*)?괜찮(?:대|다고|다던데|다더라|았)|이상\s*(?:없|무)|별거\s*아니(?:래|라고|란)|결과(?:가|는)?\s*좋/.test(t) && !/안\s*괜찮|안\s*좋|아파|아프|열이|기침|토했|못/.test(t))trouble='';
    const serious=toYou&&addressed?'':seriousKinds.find(([,re])=>re.test(t))?.[0]||'';
    if(serious)trouble=serious;
    // When the speaker corrects an emotional reading, use the words after the
    // correction. A negated feeling supplies no evidence of their current mood.
    const emotionWords=t.replace(/(?:속상|불안|우울|서운|슬픈|힘든|피곤|화난|걱정)[^.!?。]{0,9}?(?:일은|건|게|다는 뜻은|하다는 뜻은)\s*아니(?:야|고|라|었어)?[,.!\s]*/g,'');
    let feel=toYou?'':feeling(emotionWords);
    if(trouble==='long' && (feel==='happy'||/놀았|재밌|신났/.test(t)))trouble='';
    if(trouble==='sick' && !kin.test(t) && !/걔|그\s*애/.test(t))trouble='sickSelf';
    if(trouble && !feel)feel=trouble==='long'||trouble==='sickSelf'?'tired':trouble==='sick'?'nervous':serious?'low':'setback';
    if(serious && !heavyFeelings.has(feel))feel='low';
    const swapMatch=t.match(/([가-힣a-z0-9]{1,10})\s*(?:말고|아니라|아니고)[\s,]*([가-힣a-z0-9]{1,12})?/);
    const swap=swapMatch&&!/^(?:그거|그게|그건|이거|저거)$/.test(swapMatch[1])?{from:bare(swapMatch[1]),to:swapMatch[2]?bare(swapMatch[2]):''}:null;
    const plan=!question && !agreed && !farewell && !reportedDone && (planned.test(t) || /(?:놀자|보자|만나자|먹자|가자|하자)[.!~]*$/.test(t) && /끝나면|끝나고|마치면|나중에|이따|주말/.test(t));
    const topicWord=topic&&!topic.startsWith('open:')?(subjects.find(s=>s[0]===topic)?.[2].exec(t.split(/말고|아니라|아니고|보다(?:는)?/).at(-1))?.[0]||''):'';
    return {t,s,raw,facts,topic,feel,question,correction,trouble,serious,swap,plan,kinOwner,noun,statedRole,statedAttribute,stamp,
      lostAt,foundWord,picked,toYou,addressed,farewell,agreed,agreedVerb,agreedWhat,errand,thingState,thingName,pet,proposal,invitation,topicWord,recallAsk,kinWord:serious?kinNear(t):(t.match(kin)||[])[1]||'',
      followRef:/(?:^|\s)(?:그거|그게|그건|그걸|그때\s*그거|아까\s*거|아까\s*그거)(?:\s|$|끝나|하고|도|만)/.test(t),
      back:/아까|그전에|원래\s*얘기|돌아가|다시\s*(?:말|얘기|이야기)|하던\s*(?:말|얘기)|그때/.test(t),
      own:(!firstPerson&&/(?:점심|저녁|아침|오늘).{0,6}뭐\s*(?:먹었|먹은|먹음|드셨)/.test(t))||/너는|넌|너도|너희|네가|니가|(?:^|\s)너\s|네\s+(?:얘기|쪽|이야기|[가-힣]+(?:는|은|가|는))|너.?뭐|오늘\s*뭐\s*(?:했|해|하고)|뭐\s*(?:하구|하고|하는 중)|근황|요즘\s*뭐/.test(t),
      switch:/다른\s*(?:말|얘기|이야기)|화제\s*바|그건\s*그렇고/.test(t),
      refusal:/그만(?!\s*(?:두|뒀|둔|둬|둘))|말하지\s*말|듣기\s*싫|말하기\s*싫|말하고\s*싶지|안\s*말할|캐묻지|질문\s*(?:그만|싫)|조언[은도이]?\s*(?:말고|싫|됐)|들어만\s*줘|답하기\s*싫/.test(t),
      laugh:/^[ㅋㅎ하헤풉앜\s!?😂🤣]+$/u.test(t),ack:/^[ㅋㅎ]*(?:알겠어|알겟어|ㅇ+|응+|웅+|웅웅|엉|마자|맞아|그래|글쿠나|ㅇㅋ|오키|오케이|넹?|오+|헐|그치|좋아|ㄹㅇ|ㄱㅅ|맞지|ㅇㅈ|그니까|그니깐)[ㅋㅎㅠㅜ]*$/.test(s),
      more:/^(?:그래서|그다음|다음엔|왜|왱|어째서|뭔데|뭐였는데|더\s*(?:들려|말해)|어떻게\s*됐어|ㄹㅇ\??|진짜\??)/.test(t),
      opinion:/너라면|너였으면|너\s*같으면|네\s*생각|넌\s*어떻게\s*생각|어떻게\s*했을|어떡했을|뭐라고\s*했을|너도\s*그럴/.test(t),
      that:/(?:^|\s)(?:그거|그게|그건|그걸|이거|이건|걔|그것)(?:\s|도|는|만|$)/.test(t),
      give:/줄\s*수|주면\s*안|줄래|나도\s*(?:하나|한\s*개|한\s*입|좀)|나눠\s*(?:줘|줄|먹)|하나만\s*(?:줘|주라)/.test(t),
      event:/무슨\s*일|뭔\s*일|어떤\s*일|무슨\s*얘기|뭐라고\s*했|뭐랬|뭐라\s*그랬/.test(t)};
  }

  function blank(){return {active:'',order:[],frames:new Map(),lastBeat:null,lastText:'',palLines:[],ledger:[],turns:[]};}
  // One ledger per thread, folded from the player's own messages in order. Each entry
  // keeps the message it came from, so forgetting that message also drops the fact.
  //   stated    said as a fact            corrected  replaced an earlier value (kept in `was`)
  //   planned   proposed or intended      done       reported as finished
  // Superseded entries stay with `old:true` and are never offered as current.
  function note(state,entry){
    const same=e=>!e.old && e.slot===entry.slot && (entry.target?e.target===entry.target:!e.target&&e.frame===entry.frame) && (e.owner||'')===(entry.owner||'') && (e.noun||'')===(entry.noun||'');
    const prev=state.ledger.findLast(same);
    if(prev && prev.value===entry.value)return prev;
    if(prev){prev.old=true;entry.was=prev.value;if(entry.status==='stated')entry.status=entry.correction?'corrected':'updated';}
    delete entry.correction;
    state.ledger.push(entry);
    return entry;
  }
  // "카페 갈래?" is a proposal, not a fact. It stays replaceable ("카페 말고 물가").
  // The thing found is the one named, or the one reported lost. A different object is not that umbrella.
  function foundTarget(state,turn){
    if(turn.thingName)return turn.thingName;
    // After this turn was recorded the thing's own entry is the live "찾음" one.
    const row=state.ledger.findLast(e=>!e.old&&e.slot==='thing'&&(e.value==='잃어버림'||e.ref===''));
    if(!row)return '';
    return turn.foundWord&&!row.target.includes(turn.foundWord)&&!turn.t.includes(row.target)?'':row.target;
  }
  function noteProposal(state,turn,key,id){
    if(!turn.proposal)return;
    const at=Number.isFinite(turn.stamp)?turn.stamp:undefined;
    note(state,{slot:'place',value:turn.proposal,frame:key,target:'제안',label:'제안',status:'planned',ref:id,at,n:state.turns.length});
  }
  // "그거 말고" and "아까 거" point at a proposal only while it is still the thing being talked about.
  function liveProposal(state,e){return !Number.isFinite(e.n)||state.turns.length-1-e.n<=4;}
  function record(state,turn,key,id){
    const at=Number.isFinite(turn.stamp)?turn.stamp:undefined;
    // "카페 갈래?" then "아니 카페 말고 물가": the proposal itself is replaced, no new place is stated.
    const proposed=turn.swap?.to&&state.ledger.findLast(e=>!e.old&&e.slot==='place'&&e.target==='제안'&&e.value===turn.swap.from);
    if(proposed){
      note(state,{...proposed,value:turn.facts.place||turn.swap.to,old:false,status:'stated',correction:true,ref:id,at,n:state.turns.length});
      delete turn.facts.place;delete state.frames.get(key)?.facts.place;
    }
    for(const [slot,value] of Object.entries(turn.facts)){
      const owner=slot==='name'||slot==='person'?turn.kinOwner:'';
      const status=slot==='status'?(value==='마친'?'done':'stated'):slot==='finishedStep'?'done':(turn.plan||turn.agreed)&&['when','clock','place','stop'].includes(slot)?'planned':'stated';
      const namedDate=slot==='when'||slot==='clock',attr=slot==='attribute'?turn.statedAttribute:null;
      const lastLost=turn.thingState==='찾음'?foundTarget(state,turn):'';
      let target=namedDate?factTarget(turn.t,'schedule'):slot==='name'?(turn.pet?turn.pet.kind:factTarget(turn.t,'name')):slot==='person'?turn.statedRole:
        slot==='stop'?turn.errand:slot==='place'&&turn.thingState==='찾음'?(turn.thingName||lastLost):attr?attr.object+'/'+attr.kind:'';
      if(!target&&(namedDate||slot==='name')&&(turn.correction||/맞아|정정/.test(turn.t)))target=state.ledger.findLast(e=>!e.old&&e.slot===slot)?.target||'';
      note(state,{slot,value,frame:key,target,label:labelOf(key),status,owner,noun:slot==='name'?turn.noun:'',ref:id,at,correction:turn.correction});
    }
    // "커피 말고 코코아": replace the newest current value that matches the rejected word.
    if(turn.swap?.to && !Object.keys(turn.facts).length){
      const matches=state.ledger.filter(e=>!e.old && e.value===turn.swap.from && (e.slot!=='attribute'||e.ref===state.previousUserId||turn.t.includes(e.target.split('/')[0])));
      const focused=matches.filter(e=>e.frame===key);
      const hit=focused.length===1?focused[0]:matches.length===1?matches[0]:null;
      if(hit){
        const entry=note(state,{...hit,value:turn.swap.to,old:false,status:'stated',correction:true,ref:id,at});
        const frame=state.frames.get(entry.frame);
        if(frame && frame.facts[entry.slot])frame.facts[entry.slot]={value:entry.value,ref:id};
      }
    }
    if(turn.plan)note(state,{slot:'plan',value:turn.raw.replace(/[.!~]+$/,'').slice(0,40),frame:key,label:labelOf(key),status:'planned',ref:id,at});
    // A lost thing and its finding are one story; the same object is updated in place.
    if(turn.thingState){
      const name=turn.thingState==='찾음'?foundTarget(state,turn):turn.thingName||'';
      if(name)note(state,{slot:'thing',value:turn.thingState,frame:key,target:name,label:name,status:'stated',ref:id,at});
    }
    noteProposal(state,turn,key,id);
    // A taste or nickname the player gives is parsed by the same rule the DM recall uses.
    const told=window.KkulNeighborTalk?.statement?.(turn.raw,state.lastKind);
    if(told){
      const entry=note(state,{slot:told.kind,value:told.value,frame:'me',label:told.kind==='taste'?'취향':'부를 이름',status:'stated',ref:id,at,correction:told.corrected});
      if(told.corrected && entry.was===undefined){entry.status='corrected';}
      state.lastKind=told.kind;
    }
  }
  function focus(state,key) {
    if(!state.frames.has(key))state.frames.set(key,{facts:{},count:0,asked:new Set(),feeling:'',lastRef:'',latest:'',anchor:'',said:[]});
    state.active=key;state.order=state.order.filter(x=>x!==key);state.order.push(key);
    return state.frames.get(key);
  }
  function accept(state,turn,id,live=false) {
    let key=turn.topic || state.active;
    if(turn.back&&!turn.topic && !turn.question && /돌아|다시|하던/.test(turn.t) && state.order.length>1)key=state.order.at(-2);
    if(turn.switch&&!turn.topic)key='village';
    if(!key)key='chat';
    const frame=focus(state,key);
    const old={...frame.facts};
    if(id && turn.topic && !frame.anchor)frame.anchor=id;
    if(turn.feel)frame.feeling=turn.feel;
    for(const [name,value] of Object.entries(turn.facts))frame.facts[name]={value,ref:id};
    if(/시간.{0,5}(?:아직|미정|모르|몰라)|몇\s*시인지\s*모/.test(turn.t))delete frame.facts.clock;
    if(!turn.question)record(state,turn,key,id);
    else noteProposal(state,turn,key,id);
    state.previousUserId=id;
    state.turns.push({feel:turn.feel,trouble:turn.trouble,serious:turn.serious,kin:turn.kinWord,topic:turn.topic,switch:turn.switch,at:turn.stamp});
    frame.count++;
    if(!turn.own && !turn.question && !turn.ack && !turn.laugh && !turn.more && !turn.refusal){
      frame.latest=turn.t;frame.lastRef=id;
      if(!live)frame.said.push({text:turn.raw,ref:id,feel:turn.feel});
    }
    return {key,frame,old};
  }
  function restore(history) {
    const state=blank();
    for(const msg of history||[]){
      if(!msg || !msg.text)continue;
      if(msg.from==='me' && (!msg.kind || msg.kind==='text')){
        accept(state,readTurn(msg.text,msg.at),msg.id||'');
      }else if(msg.from!=='me'){
        state.lastText=msg.text;
        state.lastBeat=msg.beat||null;
        state.palLines.push(msg.text);
        if(msg.beat?.topic && msg.beat.asked)state.frames.get(msg.beat.topic)?.asked.add(msg.beat.asked);
      }
    }
    return state;
  }
  function schedule(facts){return [facts.when?.value,facts.clock?.value].filter(Boolean).join(' ');}
  function focusWord(t) {
    return t.match(/질문\s*시간|질의응답|첫\s*문장|첫\s*페이지|첫\s*슬라이드|목소리|대본|첫인사|(?:첫|마지막|(?:첫|두|세|네|다섯|여섯)\s*번째)\s*(?:슬라이드|장표|장|쪽|페이지|그림|사진|문장|그래프)|포스터|초록|지도\s*교수님|통계|오류|결과|표본|리허설|청중|분석|서론|결론|심사|피드백|수정본|답장|실험실|마감|오븐|반죽|포장|초콜릿|건포도/)?.[0] || '';
  }
  function fresh(lines,state,seed) {
    const used=new Set(state.palLines.slice(-14));
    return choose(lines.filter(line=>!used.has(line)).length?lines.filter(line=>!used.has(line)):lines,seed);
  }
  // Newest current value for a slot. A named topic wins; otherwise the active frame,
  // then the other frames from the most recent back, so a detour does not hide a fact.
  function lookup(state,slot,{topic='',owner='',noun='',active='',target=''}={}){
    const rows=state.ledger.filter(e=>!e.old && e.slot===slot && (e.owner||'')===(owner||'') && (!noun||!e.noun||e.noun===noun));
    if(!rows.length)return null;
    if(target)return rows.findLast(e=>e.target===target)||rows.findLast(e=>e.target&&(e.target.endsWith(' '+target)||target.endsWith(' '+e.target)))||null;
    if(topic)return rows.filter(e=>e.frame===topic).at(-1)||null;
    return rows.filter(e=>e.frame===active).at(-1)||rows.at(-1);
  }
  // Distress is a state over the last few player turns, not one word. A new light topic
  // (dinner, the weather) or a lighter feeling clears it.
  function gravity(state,turn){
    if(heavyFeelings.has(turn.feel)||turn.trouble)return true;
    if(['lighter','happy'].includes(turn.feel)||turn.switch)return false;
    if(turn.topic && ['food','bake','walk','book','garden','shore'].includes(turn.topic))return false;
    const recent=state.turns.slice(-4,-1).reverse();
    for(const row of recent){
      if(heavyFeelings.has(row.feel)||row.trouble)return true;
      if(['lighter','happy'].includes(row.feel)||row.switch)return false;
    }
    return false;
  }
  // Per resident: a same-day story, a non-directive answer to "should I…?", a word for
  // someone else's plan, and thanks. Short speakers stay short.
  const manner={
    mugi:{same:'있어. 하나 꼬이면 계속 꼬이는 날.',undecided:'음, 나도 모르겠어. 네 마음이 기우는 쪽이면 돼.',cheer:['응, 다시 해 봐.','그래. 해 보는 거지. 나도 따라 응원할게.'],thanks:['헤헤. 나도 고마워.','응!']},
    bami:{same:'응… 있어. 그런 날은 말이 잘 안 나와.',undecided:'…어느 쪽이든 네가 덜 아픈 쪽이면 돼.',cheer:['응.','응. 천천히 해도 돼.'],thanks:['응.','…나도.']},
    nabi:{same:'있지. 그런 날은 이불 밖으로 안 나가.',undecided:'정답 없음. 네 속 편한 쪽으로.',cheer:['오, 다시 간다. 박수 한 번.','엉. 해 봐.'],thanks:['엉. 별말을.','뭘 이런 걸로.']},
    dori:{same:'있어. 그런 날은 일찍 집에 가.',undecided:'음, 어느 쪽이든 네가 편한 쪽!',cheer:['좋아, 다시 출발이다.','응응, 해 보자.'],thanks:['에이, 뭘!','응응.']},
    tori:{same:'있지. 그런 날은 아무 말도 하기 싫더라.',undecided:'나도 그건 선뜻 못 고르겠네.',cheer:['오. 괜찮은데?','응, 해 봐.'],thanks:['천만에.','응. 나도 고마워.']},
    nunu:{same:'있어어. 그런 날은 그냥 누워 있어.',undecided:'서두르지 않아도 돼애.',cheer:['으응. 해 봐.','천천히 해애.'],thanks:['으응. 나도.','응.']},
    bibi:{same:'있어. 그런 날은 일찍 자.',undecided:'네가 편한 쪽.',cheer:['응. 해 봐.','그래.'],thanks:['응.','별거 아냐.']},
    dot:{same:'있어. 그런 날은 말수가 줄어.',undecided:'지금 답이 안 보이면 조금 이따 봐도 돼.',cheer:['응. 해 봐.','다시 해 보면 다른 게 보일지도.'],thanks:['응. 말해 줘서 나도 좋았어.','응.']},
    podo:{same:'있지. 그런 날은 책도 안 읽혀.',undecided:'그건 하룻밤 두고 생각해도 될 것 같아.',cheer:['응. 해 봐.','다시 펴 보는 거지.'],thanks:['응. 별말을.','응.']},
    sori:{same:'있어. 그런 날은 더 천천히 가.',undecided:'지금 정하지 않아도 돼.',cheer:['응. 천천히 해.','그래. 해 보자.'],thanks:['응. 나도 고마워.','응…']},
    miyu:{same:'있어. 그런 날은 리본도 안 묶고 일찍 들어가.',undecided:'그건 내가 고를 일이 아니야. 네 마음이 덜 무거운 쪽이면 돼.',cheer:['좋은 생각이야. 해 봐.','응. 그쪽이 너한테 맞아.'],thanks:['응. 알아.','…응. 꼬리가 좀 말렸네. 못 본 걸로 해.']}
  ,
    jadu:{same:'있어. 그런 날은 꽃관도 안 엮고 그냥 앉아 있어.',undecided:'네가 편한 쪽이면 돼. 천천히 골라도 괜찮아.',cheer:['좋다. 해 봐.','응, 너한테 잘 어울리는 선택 같아.'],thanks:['응, 나도 좋았어.','그렇게 말해 줘서 고마워.']}};
  // Each resident answers from their own life. The same question never gets the same sentence
  // from two residents, and nothing here is a hobby prop line for a heavy moment.
  const talk={
    scare:{
      mugi:'누가 새 잎을 꺾는 거. 그 소리만 나도 잎이 먼저 오므라들어.',
      bami:'읽는 중에 누가 큰 소리로 끊는 거. 심장이 철렁해. 그게 다야.',
      nabi:'오븐 열었는데 쿠키가 없는 거. 범인은 아직 못 잡았음.',
      dori:'종이배가 기울어서 푹 잠기는 거! 보고 있으면 나도 같이 가라앉는 기분이야.',
      tori:'모자 꼭지가 눌리는 거. 무섭다기보단 싫은 쪽인데, 좀 오래 가.',
      nunu:'자는데 담요가 확 당겨지는 거어. 그때는 눈이 번쩍 떠져.',
      bibi:'받침이 덜컹거리는 거. 올려 둔 돌이 굴러떨어질 것 같아서.',
      dot:'병에 손자국 나는 거. 물방울 속 풍경이 다 뭉개져.',
      podo:'읽던 장을 잃어버리는 거. 어디까지 읽었는지 모르게 되면 식은땀 나.',
      sori:'뜨거운 첫 모금. 방심하고 들이켜면 한참 서운해.',
      miyu:'거울에 금이 하나 더 가는 거. 있던 금은 괜찮은데, 새로 생기는 건 싫어.'
    ,
      jadu:'누가 묻지도 않고 남의 걸 막 꾸미는 거. 예뻐도 그건 좀 싫어.'},
    rainy:{
      mugi:'창가에 화분 옮겨 놓고 잎 끝에 물방울 맺히는 거 봐. 그치면 흙냄새 맡으러 나가고.',
      bami:'창문 열고 귀 한쪽만 내밀어. 빗소리가 종이 넘기는 소리랑 닮았어.',
      nabi:'이불 속에서 반죽 생각해. 비 오는 날 구운 쿠키 냄새가 제일 멀리 가거든.',
      dori:'물살 구경! 처마 밑 물받이에 종이배 띄워 보는 날이야.',
      tori:'처마 밑에 도토리 꼭지 늘어놓고 말려. 비 맞은 건 각도가 다 변해.',
      nunu:'누워서 지붕 소리 세. 하나, 둘 하다가 어느새 모르겠어.',
      bibi:'물가 돌 젖는 거 봐. 젖으면 색이 진해져.',
      dot:'병 몇 개 창가에 내놓고 빗방울 받아. 병마다 비친 풍경이 달라.',
      podo:'책 한 권 들고 창가에 앉아. 빗소리 때문에 같은 쪽을 두 번 읽게 돼.',
      sori:'창틀에서 구경해. 비 오는 날은 집이 등에 있어서 든든하더라.',
      miyu:'창가에서 리본 상자 정리해. 빗소리 들으면서 하면 하나씩 다 꺼내 보게 돼.'
    ,
      jadu:'창가에서 말린 꽃 정리해. 빗소리 들으면서 하면 색이 더 차분해 보여.'},
    snowy:{
      mugi:'창가 화분을 안으로 들여놓고 눈 쌓인 잎을 보러 나가. 잎 위에 눈이 한 줌 얹히면 귀엽거든.',
      bami:'창문 닫고 귀를 대 봐. 눈 오는 날은 소리가 다 접혀서 조용해.',
      nabi:'이불 속에서 발만 내놓고 반죽이 부푸는 걸 지켜봐. 발자국 하나 남기러 나가기도 하고.',
      dori:'눈 위에 종이배 놓고 바다라고 우겨 봐! 오늘 항해는 눈밭이야.',
      tori:'도토리 꼭지에 눈 얹어 놓고 모자 같은지 비교해. 금방 녹아서 아쉽지만.',
      nunu:'눈 오면 더 안 나가아. 창밖만 보다가 그대로 눕지.',
      bibi:'물가 돌에 눈이 쌓이면 평평한 면부터 찾아. 그 위에 한 줌 올려 두고.',
      dot:'병에 눈을 담아 두면 녹으면서 풍경이 거꾸로 서. 그게 재밌어서 한참 봐.',
      podo:'따뜻한 귤 까 놓고 창가에서 눈 구경하면서 한 장씩 읽어.',
      sori:'눈 오는 날은 천천히 걸을 핑계가 생겨서 좋아. 발자국도 오래 남고.',
      miyu:'창가에서 구경해. 검은 털에 눈이 앉으면 금방 티가 나서, 나가는 건 잠깐만.'
    ,
      jadu:'리본 색을 진하게 골라 매고 잠깐 나가. 하얀 데서는 연분홍이 제일 잘 보여.'},
    plans:{
      mugi:'주말엔 화분 분갈이 해 보려고. 도트가 흙을 나눠 준다고 했어.',
      bami:'주말엔 편지지 접어서 한 통 쓸 거야. 누구한테 갈지는 접으면서 정해.',
      nabi:'주말엔 쿠키 새로 구워 볼 거야. 토리가 또 모자 모양으로 하자고 하겠지.',
      dori:'주말엔 종이배 새로 접어서 띄워 볼 거야! 비비가 부두 자리를 맡아 준대.',
      tori:'주말엔 꼭지 각도가 제일 좋은 도토리 하나를 골라 보려고. 시간이 꽤 걸릴 거야.',
      nunu:'주말엔 누워 있을 거어. 구름이 몇 개 지나가는지는 모르겠지만.',
      bibi:'주말엔 선착장 받침 하나 갈 거야. 평평한 돌부터 골라야 해.',
      dot:'주말엔 병 몇 개 들고 나가서 풍경을 비춰 볼 거야.',
      podo:'주말엔 읽다 만 책을 마저 읽으려고. 밤이가 책갈피를 또 꽂아 놨더라.',
      sori:'주말엔 느긋하게 창틀 산책이야. 누누한테 구름 이름도 물어볼 거고.',
      miyu:'주말엔 오후에 물가 찻집 가려고. 무기가 새 꽃 피었다고 하면 꽃밭부터 들르고.'
    ,
      jadu:'주말엔 소풍 가고 싶어. 미유랑 돗자리 색부터 고를 거야.'},
    picked:{
      mugi:'{o} 주웠구나. 뒷면은 어떻게 생겼어?',
      bami:'…{o}. 예쁘다.',
      nabi:'오, {o} 주웠네. 내 몫은 없음?',
      dori:'{o}! 배에 실을 만한 크기야?',
      tori:'{o}… 모양이 둥근 쪽이야?',
      nunu:'{o} 주웠구나. 손에 쥐면 시원해?',
      bibi:'{o}. 밑이 평평한지 봐 봐.',
      dot:'{o}, 빛에 비춰 봤어? 안쪽이 달라.',
      podo:'{o}… 줍기 전에 한참 보고 있었지?',
      sori:'{o}, 주웠구나. 천천히 구경해도 되지?',
      miyu:'{o}, 예쁘네. 빛 드는 쪽을 위로 해서 들어 봐.'
    ,
      jadu:'{o}, 예쁘다. 리본 하나 묶어 주고 싶은데, 묶어 봐도 돼?'},
    sleeps:{
      mugi:'응, 해 지면 잎이 먼저 접혀. 그럼 나도 졸려.',
      bami:'응. 조용하면 잘 자.',
      nabi:'잘 자지. 볕 든 자리만 찾으면 금방임.',
      dori:'잘 자! 손수건 덮으면 금방이야.',
      tori:'모자 벗어 두면 잘 자. 쓴 채로 자면 목이 뻐근해.',
      nunu:'잘 자아. 눕기만 하면 되거든.',
      bibi:'응. 물소리 들리면 잘 자.',
      dot:'잘 자. 가끔 꿈에 유리병이 나오긴 해.',
      podo:'책 한 장 읽으면 잘 자. 두 장 읽으면 못 자고.',
      sori:'응… 천천히 자. 서두르진 않아.',
      miyu:'잘 자. 저녁에 달 한 번 보고 들어오면 금방 졸려.'
    ,
      jadu:'응, 잘 자. 꽃관 내려놓으면 금방 졸려.'},
    awake:{
      mugi:'응, 아직. 잎이 안 접히네.',
      bami:'응. 조금 있다 잘 거야.',
      nabi:'안 잤지. 이불 속에서 뒹구는 중.',
      dori:'안 잤어! 접던 거 마저 접고 있어.',
      tori:'아직. 눈은 감았다 떴다 하는 중이야.',
      nunu:'아직이야아. 눈은 반쯤 감겼지만.',
      bibi:'응. 아직.',
      dot:'안 잤어. 창에 비친 불빛 보고 있었어.',
      podo:'아직. 한 장만 더 읽고.',
      sori:'응… 아직. 나는 원래 천천히 자.',
      miyu:'아직. 음악을 아주 작게 틀어 놨어. 한 곡만 더 듣고.'
    ,
      jadu:'응, 아직. 말린 꽃 정리하는 중이야.'},
    unsure:{
      mugi:['어, 그건 나도 잘 모르겠어.','글쎄, 그건 나도 몰라.'],
      bami:['…그건 잘 모르겠어.','글쎄.'],
      nabi:['나도 거기까진 모르겠는데.','글쎄, 그건 처음 듣네.'],
      dori:['아, 거기까진 나도 몰라!','어, 그건 나도 몰라!'],
      tori:['음, 그건 나도 잘 모르겠어.','글쎄. 그건 아직 모르겠네.'],
      nunu:['으응… 몰라아.','그건 잠깐 생각해 봤는데 모르겠어어.'],
      bibi:['모르겠어.','글쎄.'],
      dot:['거기까진 잘 모르겠어.','음, 그건 본 적이 없어서 모르겠어.'],
      podo:['거기까지는 모르겠어.','글쎄. 생각이 안 나네.'],
      sori:['음… 거기까진 모르겠네.','그건 나도 잘 모르겠다.'],
      miyu:['음, 그건 나도 잘 모르겠어.','글쎄. 거기까진 나도 몰라.']
    ,
      jadu:['음, 그건 잘 모르겠어. 미안.','글쎄, 그건 나도 처음 들어 봐.']},
    // Short statement answers for when nothing in particular can be picked up.
    listen:{
      mugi:['어어, 그랬구나.','응, 그 얘기. 이어서 해 줘.','나 잎 쫑긋하고 듣는 중.'],
      bami:['응. 듣고 있어.','…그랬구나.','응. 계속해.'],
      nabi:['엉, 그렇구나.','응, 계속해.','듣는 중. 옆자리 비었음.'],
      dori:['오케이, 알겠어!','응응, 그래서?','그랬구나! 계속 말해 봐.'],
      tori:['아, 그런 얘기였구나.','음, 그랬구나.','응. 듣고 있어.'],
      nunu:['그랬구나아.','듣고 있어.','응… 계속 해도 돼.'],
      bibi:['응.','그렇구나.','듣고 있어.'],
      dot:['응, 알겠어.','아. 그렇구나.','응, 그 얘기구나.'],
      podo:['응, 그렇구나.','아, 그랬구나.','응, 이어서 해 줘.'],
      sori:['응… 그랬구나.','응, 듣고 있어.','그렇구나… 더 해도 돼.'],
      miyu:['응, 그랬구나.','응. 이어서 해.','듣고 있어. 꼬리 끝까지.']
    ,
      jadu:['아, 그랬구나.','응. 더 얘기해 줘.','듣고 있어. 천천히 해.']},
    feel:{
      mugi:{
        nervous:['나도 잎이 먼저 떨려. 떨리는 건 이상한 게 아니야.','숨 한 번 길게 쉬어 보자. 나 옆에 있을게.'],
        nervousEvent:['그날까지 하루씩만 세자. 오늘 몫은 이미 하고 있잖아.'],
        tired:['오늘 많이 썼네. 잎도 늘어지는 날 있잖아.','일단 앉아. 여기 자리 비워 놨어.'],
        low:['그랬구나. 말 안 해도 되니까 옆에 있을게.','여기 있어. 하고 싶은 만큼만 해.'],
        setback:['마음처럼 안 풀린 날이네. 하고 싶은 만큼만 말해 줘.','오늘은 그냥 그런 날이라고 해 두자.'],
        irritated:['그건 화날 만하다. 듣는 내 잎도 꼬였어.','투덜거려도 돼. 다 들을게.'],
        happy:['오, 잘됐다! 나 지금 잎이 먼저 흔들렸어.','그 얘기 좋다. 더 해 줘.'],
        lighter:['휴, 다행이다. 나도 같이 숨 쉬었어.','좀 풀렸구나. 잎도 같이 펴졌어.']},
      bami:{
        nervous:['…떨리지. 숨부터 천천히 쉬어.','한 줄씩만 해도 돼. 나는 그렇게 쓰거든.'],
        nervousEvent:['…떨리지. 그 전날 밤이 제일 길어.'],
        tired:['…많이 썼구나. 오늘은 말 안 해도 돼.','옆자리 비었어.'],
        low:['…그랬구나. 여기 있어.','천천히 말해도 돼. 기다릴게.'],
        setback:['…속상하겠다. 천천히 말해도 돼.','그런 날은 한 줄도 안 써져.'],
        irritated:['…그건 나라도 화났을 거야.','말하고 나면 좀 가벼워져.'],
        happy:['…잘됐다. 나도 좋아.','응. 그 얘기 더 들려줘.'],
        lighter:['…다행이다. 귀가 좀 펴졌어.','응. 한숨 돌렸네.']},
      nabi:{
        nervous:['떨릴 만하지. 나도 오븐 앞에선 꼬리가 말려.','일단 앉아. 떨리면 떨리는 대로 있어도 돼.'],
        nervousEvent:['아직 안 일어난 일 가지고 벌써 한 번 겪고 있네.'],
        tired:['아이고. 오늘은 이불이 정답이다.','그 정도면 쉬는 게 일이야.'],
        low:['야, 그건 좀 쓸쓸했겠다. 나 지금 농담 접어 뒀어.','말해 봐. 끼어들지 않을게.'],
        setback:['아이고. 그건 속 쓰리겠다.','오늘은 그냥 접고 내일로 넘기자.'],
        irritated:['그건 나도 화난다. 누가 그랬어.','투덜거려. 편 들어 줄게.'],
        happy:['오, 잘됐네. 박수 한 번.','그 얘기 좋다. 더 해 봐.'],
        lighter:['오, 좀 풀렸네. 다행.','휴. 나도 꼬리 풀었다.']},
      dori:{
        nervous:['떨리는 거 알아! 나도 배 띄우기 직전엔 그래. 손수건 만지작거리게 돼.','괜찮아, 숨 한번 크게 쉬자!'],
        nervousEvent:['떨리는 거 알아! 그래도 그날 되면 일단 걷게 돼.'],
        tired:['오늘 진짜 열심히 했네! 일단 앉자.','쉬어도 돼. 나 여기 있을게.'],
        low:['에고, 그랬구나. 다 듣고 있어.','나 여기 있을게. 천천히 말해.'],
        setback:['아, 그건 아깝다! 그래도 오늘 일은 오늘 걸로 끝내자.','말하고 싶은 만큼만 해 줘!'],
        irritated:['그건 화날 만해! 나도 들으면서 날개 꼬였어.','쏟아내도 돼. 다 받을게.'],
        happy:['와, 잘됐다! 나 지금 춤출 뻔했어.','그 얘기 좋다! 더 해 줘!'],
        lighter:['휴, 다행이다! 나도 어깨 내려갔어.','좀 풀렸네! 잘됐다.']},
      tori:{
        nervous:['떨리는 건 이상한 게 아니야. 나도 그럴 때 있어.','일단 숨부터 쉬자. 서두를 거 없어.'],
        nervousEvent:['떨리는 건 준비했다는 뜻이야. 나는 그렇게 봐.','그날 되면 의외로 몸이 알아서 움직여.'],
        tired:['오늘은 쉬는 게 합격이야.','많이 썼네. 일단 앉아.'],
        low:['아… 그랬구나. 오늘은 아무것도 따지지 않을게.','여기 있을게. 말하고 싶을 때 해.'],
        setback:['아쉽다. 오늘은 여기서 내려놔도 돼.','오늘 일이 전부는 아니야.'],
        irritated:['그건 화날 만하다. 나라도 그랬어.','다 말해. 안 끊을게.'],
        happy:['오, 잘됐다! 이건 인정.','그 얘기 좋은데. 더 해 줘.'],
        lighter:['다행이네. 나도 한시름 놨어.','좀 풀렸구나. 잘됐다.']},
      nunu:{
        nervous:['으응… 떨리겠다아. 숨 길게 쉬면 좀 나아.','천천히 해도 돼애. 나 여기 있어.'],
        nervousEvent:['아직 안 왔는데 벌써 힘들겠다아.'],
        tired:['으응, 오늘 많이 썼구나아. 누워도 돼.','그럼 쉬어야지. 서두를 거 없어어.'],
        low:['으응… 그랬구나아. 여기 있을게.','천천히 말해도 돼. 나 안 가.'],
        setback:['으응… 속상하겠다아.','오늘은 그냥 접어 두자아.'],
        irritated:['으응, 그건 화나겠다아.','말해도 돼. 졸아도 듣고 있어.'],
        happy:['으응, 잘됐다아. 나도 기분 좋아.','그 얘기 좋다아.'],
        lighter:['으응, 다행이다아. 어깨가 내려갔네.','좀 풀렸구나아.']},
      bibi:{
        nervous:['떨리지. 그래도 한 번에 하나씩.','발 딛는 곳만 보면 돼.'],
        tired:['많이 했네. 쉬어.','일단 앉아.'],
        low:['그랬구나. 옆에 있을게.','말 안 해도 돼.'],
        setback:['속상하겠다. 말해.','오늘은 그냥 두자.'],
        irritated:['그건 화날 만해.','말해. 들을게.'],
        happy:['잘됐네. 나도 좋다.','응. 그 얘기 좋다.'],
        lighter:['다행이다.','좀 풀렸네.']},
      dot:{
        nervous:['떨리는 게 느껴져. 말 안 해도 돼.','천천히 해. 재촉 안 할게.'],
        nervousEvent:['그날 되면 의외로 한 부분만 보게 돼. 전부 안 봐도 돼.'],
        tired:['많이 썼구나. 눈 좀 쉬게 하자.','오늘은 그만 비춰 봐도 돼.'],
        low:['말해 줘서 알았어. 옆에 있을게.','천천히 해. 재촉 안 할게.'],
        setback:['아쉽겠다. 말해 줘서 알았어.','오늘 건 오늘 걸로 접자.'],
        irritated:['그건 나도 거슬려. 어디가 제일 그랬어.','말하고 나면 좀 가라앉아.'],
        happy:['오, 그거 좋다. 그림이 그려져.','잘됐다. 나도 따라 기뻐.'],
        lighter:['다행이다. 숨이 좀 보이네.','좀 풀렸구나.']},
      podo:{
        nervous:['떨리는 건 자연스러워. 서두르지 않아도 돼.','서두르지 말고 한 문장씩 가자.'],
        nervousEvent:['떨리는 건 자연스러워. 책도 마지막 장 앞에서는 느려지잖아.'],
        tired:['많이 읽은 날 같네. 오늘은 덮어 두자.','쉬는 것도 한 장이야.'],
        low:['그랬구나. 서두르지 않아도 돼.','여기서 천천히 말해도 돼.'],
        setback:['아쉽겠다. 서두르지 않아도 돼.','오늘은 접어 두고 내일 다시 펴자.'],
        irritated:['그건 화날 만해.','다 말해도 돼. 끝까지 들을게.'],
        happy:['오, 잘됐다. 나도 줄을 놓칠 뻔했어.','그 얘기 좋다. 더 들려줘.'],
        lighter:['다행이야. 한 장 넘어갔네.','좀 풀렸구나.']},
      sori:{
        nervous:['떨리겠다. 나는 그럴 땐 걸음을 반만 걸어.','천천히 해도 돼. 나는 서두르지 않아.'],
        nervousEvent:['아직 시간 있어. 천천히 와도 돼.'],
        tired:['많이 쓴 날이네. 천천히 쉬어.','오늘은 쉬는 속도로 가자.'],
        low:['그랬구나… 나는 어디 안 가.','천천히 말해도 돼. 기다릴게.'],
        setback:['아쉽겠다. 천천히 말해도 돼.','오늘은 느리게 가도 돼.'],
        irritated:['그건 화날 만하다… 말해 봐. 들을게.','나한테는 투덜거려도 돼.'],
        happy:['잘됐다. 천천히 더 들려줘.','응, 그 얘기 좋다. 나도 기뻐.'],
        lighter:['다행이다. 나도 한숨 놓였어.','좀 풀렸구나. 잘됐다.']},
      miyu:{
        nervous:['떨리는 건 당연해. 나도 이 마을에 처음 왔을 때 그랬어.','숨 한 번 길게 쉬자. 나 옆에 있을게.'],
        nervousEvent:['그날 일은 그날 보자. 오늘은 여기까지만 해도 돼.'],
        tired:['오늘은 그쯤 해. 충분히 했어.','좀 쉬어. 내 옆자리 비었어.'],
        low:['속상할 만하네. 나라도 그랬겠어.','그런 날엔 말하기도 귀찮던데. 그냥 옆에 있을게.'],
        setback:['마음처럼 안 됐구나. 속상하겠다.','오늘 일은 오늘로 두자. 말하고 싶으면 해.'],
        irritated:['그건 화날 만하다. 나라도 그 자리에선 참기 힘들었을 거야.','실컷 말해. 나 여기서 듣고 있어.'],
        happy:['잘됐다. 그건 정말 좋은 소식이야.','좋다. 그 얘기 조금 더 들려줘.'],
        lighter:['다행이다. 듣는 나도 숨이 놓였어.','한결 나아졌구나. 다행이야.']}
    ,
      jadu:{
        nervous:['떨리는 거 당연해. 숨 한 번 길게 쉬어 볼까?','긴장되지. 나 옆에 있을게.'],
        nervousEvent:['그날은 그날 가서 보자. 지금은 조금 쉬어도 돼.'],
        tired:['아이고… 오늘 진짜 고생했어.','내 쪽으로 좀 기대. 나 꽤 튼튼해.'],
        low:['아… 속상했겠다. 내가 네 편 해 줄게.','나한텐 괜찮은 척 안 해도 돼.'],
        setback:['마음처럼 안 됐구나. 많이 속상했겠다.','오늘은 거기까지 해도 돼. 말하고 싶으면 들을게.'],
        irritated:['나도 듣다 보니 화나네.','아, 그거 진짜 속 터지겠다.'],
        happy:['와, 잘됐다. 나도 기뻐.','좋다. 그 얘기 더 들려줄래?'],
        lighter:['다행이다. 나도 마음이 놓여.','조금 가벼워졌구나. 다행이야.']}},
    // Words for a heavy event: first the event is received, then the resident stays beside.
    solemn:{
      mugi:['어떡해… 지금 아무 말도 안 떠오르는데 여기 있을게.','말하고 싶은 만큼만 해. 나는 어디 안 가.','숨부터 쉬자. 그거면 돼.'],
      bami:['…그랬구나. 옆에 있을게.','말 안 해도 돼. 나는 여기 있어.','천천히. 기다릴게.'],
      nabi:['나 지금 농담 다 접었어.','필요하면 말해. 나 안 가.','오늘은 내가 옆에 앉아 있을게.'],
      dori:['아이고, 어떡해. 일단 숨 한번 쉬자. 다 들을게.','나 지금 여기 있어. 하고 싶은 말만 해.','아무 말 안 해도 괜찮아.'],
      tori:['아… 오늘은 아무것도 따지지 않을게.','여기 있을게. 말하고 싶을 때 해.','서두르지 마. 끝까지 들을게.'],
      nunu:['천천히 해도 돼.','나 여기 있을게. 끝까지 들을게.','아무 말 안 해도 돼. 곁에 있을게.'],
      bibi:['그랬구나. 옆에 있을게.','필요하면 말해.','여기 있어.'],
      dot:['…그랬구나. 말해 줘서 알았어. 옆에 있을게.','재촉 안 할게. 하고 싶을 때 말해.','여기 있어. 아무것도 안 비춰도 돼.'],
      podo:['그건 서둘러 정리할 일이 아니야. 여기서 천천히 말해도 돼.','나는 여기 있을게.','말이 안 나오면 조용히 있어도 돼.'],
      sori:['으응… 천천히, 나는 어디 안 가.','여기 있을게. 서두르지 마.','말이 안 나오면 안 해도 돼.'],
      miyu:['그랬구나. 지금은 아무 말 안 해도 돼. 옆에 있을게.','여기 있어. 네가 그만하자고 할 때까지.','말이 안 나오면 그냥 같이 앉아 있자.']
    ,
      jadu:['그랬구나. 말해 줘서 고마워. 옆에 있을게.','서두르지 않아도 돼. 여기 있을게.','말이 안 나오면 안 해도 돼. 그냥 같이 있자.']},
    heavyCore:{
      grave:['그런 일이 있었다니 많이 놀랐겠다.','갑작스러운 일이라 마음이 한참 내려앉았겠다.','듣는 나도 덜컹했어. 지금 정신이 하나도 없겠다.','그런 연락을 받았다니 얼마나 놀랐을까.','믿기지 않는 일이었겠다.'],
      death:['그런 소식이라니. 뭐라고 해야 할지 모르겠어. 정말 힘들겠다.','그런 일이 생겼다니. 마음이 얼마나 무거울까.','믿기지 않겠다. 지금은 아무것도 안 잡힐 거야.','그런 일이 있었다니. 말을 고르기가 어렵다.','마음이 텅 비었겠다.'],
      job:['갑자기 그런 일이 생겼다니 많이 놀랐겠다.','그 소식을 듣고 어떻게 지냈을지 모르겠다. 많이 힘들었겠다.','그건 하루가 통째로 무너진 기분이었겠다.','갑작스러워서 화도 나고 막막하기도 하겠다.','오늘은 그 소식을 들은 것만으로도 벅찼겠다.'],
      breakup:['그런 일이 있었구나. 마음이 많이 아프겠다.','그런 일이 있었다니 속이 많이 상했겠다.','그 말을 하기까지 쉽지 않았겠다.','마음이 헛헛하겠다.','한동안 아무 일도 손에 안 잡히겠다.']
    },
    later:{
      mugi:['응, 이따 봐. 잎 흔들고 있을게.','그래, 이따가 이어서 하자.'],
      bami:['응. 이따.','응. 또 얘기하자.'],
      nabi:['엉, 이따 봐.','오케이, 이따가.'],
      dori:['응응, 이따 또 봐!','그래, 이따 얘기하자!'],
      tori:['접수. 이따 보자.','그래, 이따 이어서 하자.'],
      nunu:['. 이따.','응, 이따 또 얘기하자아.'],
      bibi:['그래. 이따.','응. 이따 봐.'],
      dot:['응, 이따 봐.','그래, 이따 얘기하자.'],
      podo:['응. 나중에 이어서 얘기하자.','그래, 이따 봐.'],
      sori:['으응. 천천히 이따 봐.','응, 이따 얘기하자.'],
      miyu:['응. 이따 와. 자리 비워 둘게.','알았어. 그럼 이따.']
    ,
      jadu:['응, 이따 봐. 꽃 하나 골라 둘게.','그래, 이따 얘기하자.']},
    quiet:{
      mugi:['응, 편하게 쉬어. 나도 잎 접을게.','그래, 조용히 있어도 돼. 나는 여기 있을게.'],
      bami:['응. 푹 쉬어.','응. 조용히 있어도 돼.'],
      nabi:['엉, 쉬어. 내일 봐.','그래, 조용히 있어. 나는 구석에 있을게.'],
      dori:['응응, 푹 쉬어!','그래, 오늘은 조용히 있자.'],
      tori:['그래, 오늘은 여기까지. 푹 쉬어.','응, 조용히 있어도 돼.'],
      nunu:['으응. 같이 누운 기분으로 쉬어어.','응, 조용히 있어도 돼애.'],
      bibi:['그래. 쉬어.','응. 조용히 있어.'],
      dot:['응, 조용히 쉬어. 나도 조용히 있을게.','그래, 말 안 해도 돼.'],
      podo:['응. 쉬는 게 먼저야.','그래, 오늘은 조용히 있자.'],
      sori:['으응. 천천히 쉬어. 나는 여기 있을게.','응, 조용히 있어도 돼.'],
      miyu:['응, 푹 쉬어. 나도 리본 풀고 쉴게.','그래, 조용히 있어도 돼. 나는 창가에 있을게.']
    ,
      jadu:['응, 편히 쉬어. 나도 꽃관 내려놓고 쉴게.','그래, 말 안 해도 돼. 조용히 옆에 있을게.']},
    done:{
      mugi:'고생했어. 오는 길에 힘 다 썼겠다.',
      bami:'…고생했어.',
      nabi:'고생했네. 오늘은 푹 쉬어도 돼.',
      dori:'수고했어! 이제 좀 숨 돌려.',
      tori:'수고했어. 이건 인정.',
      nunu:'고생했어어. 이제 쉬어도 돼.',
      bibi:'수고했어.',
      dot:'고생했어. 이제 눈 좀 쉬게 해.',
      podo:'고생했어. 한 장 덮은 셈이네.',
      sori:'고생했어. 천천히 숨 돌려.',
      miyu:'고생했어. 하나 반듯하게 끝냈네.'
    ,
      jadu:'고생했어. 꽃관 한 바퀴 다 엮은 기분이겠다.'},
    invite:{
      mugi:'{p}, 좋겠다. 시간 되면 나도 천천히 가 볼게.',
      bami:'{p}. 응, 조용한 때면 좋겠다.',
      nabi:'{p}, 괜찮네. 시간 되면 콜.',
      dori:'{p}! 좋은데, 시간 되면 같이 가 보자!',
      tori:'{p}, 접수. 시간 되면 가 보자.',
      nunu:'{p}, 좋겠다아. 졸리지 않을 때.',
      bibi:'{p}. 응. 시간 되면.',
      dot:'{p}, 좋지. 가면 볼 게 많겠다.',
      podo:'{p}, 좋아. 나중에 책 한 권 챙겨 가 볼게.',
      sori:'{p}, 좋겠다. 천천히 갈 수 있을 때.',
      miyu:'{p}, 좋아. 해 질 무렵이면 더 좋겠다.'
    ,
      jadu:'{p}, 좋다. 그날 맬 리본 색은 내가 골라 둘게.'},
    glad:{
      mugi:['와, 잘됐다! 나 지금 잎이 먼저 흔들렸어.','그 얘기 좋다. 더 해 줘.'],
      bami:['…잘됐다. 나도 좋아.','응. 그 얘기 더 들려줘.'],
      nabi:['오, 잘됐네. 박수 한 번.','그 얘기 좋은데. 더 해 봐.'],
      dori:['와, 잘됐다! 나 지금 춤출 뻔했어.','그 얘기 좋다! 더 해 줘!'],
      tori:['오, 잘됐다! 이건 인정.','그 얘기 좋은데. 더 해 줘.'],
      nunu:['으응, 잘됐다아. 나도 기분 좋아.','그 얘기 좋다아.'],
      bibi:['잘됐네.','좋다.'],
      dot:['오, 그거 좋다. 그림이 그려져.','잘됐다. 나도 따라 기뻐.'],
      podo:['오, 잘됐다. 나도 줄을 놓칠 뻔했어.','그 얘기 좋다. 더 들려줘.'],
      sori:['잘됐다. 천천히 더 들려줘.','응, 그 얘기 좋다. 나도 기뻐.'],
      miyu:['잘됐다. 리본 다시 묶을 만한 날이네.','좋다. 그 얘기 하나 더 해 줘.']
    ,
      jadu:['와, 잘됐다. 꽃관에 꽃 하나 더 꽂고 싶은 날이네.','좋다. 그 얘기 하나만 더 해 줄래?']},
    // A plain remark that needs no answer of its own: a light reaction, never a reading or hurry-up line. These count as
    // bare, so the day-to-day follow-up may still be added to them.
    take:{
      mugi:['오, 그렇구나.','어어, 그랬구나.','응, 그렇구나. 더 얘기해 줘도 돼.'],
      bami:['오.','…그렇구나.','응. 그랬구나.'],
      nabi:['오, 그렇군.','엉, 그렇구나.','아하, 접수.'],
      dori:['오! 그렇구나!','오호, 그랬구나!','그렇구나! 알겠어!'],
      tori:['오, 그렇구나.','음, 그렇구나.','아하, 그랬구나.'],
      nunu:['오오, 그렇구나아.','그랬구나.','그랬구나.'],
      bibi:['음.','그렇구나.','알겠어.'],
      dot:['오, 그렇구나.','아, 그랬구나.','응, 알겠어.'],
      podo:['오, 그렇구나.','아, 그랬구나.','응, 알겠어.'],
      sori:['오… 그렇구나.','응, 그렇구나.','그랬구나…'],
      miyu:['아, 그렇구나.','흠, 그랬구나.','그렇구나. 몰랐네.']
    ,
      jadu:['아, 그렇구나.','오, 그랬구나.','그렇구나. 처음 알았어.']},
    // The same kind of reaction for a line that stands alone and gets no follow-up added (not counted as bare).
    light:{
      mugi:['오, 그렇구나.','아, 그런 일이 있었구나.','응, 알겠어. 더 얘기해 줘도 돼.'],
      bami:['오.','…그래?','…응, 그렇군.'],
      nabi:['오, 그렇군.','헐, 그래?','아하. 접수.'],
      dori:['오! 그랬군!','오호, 그래?!','오호! 그렇군!'],
      tori:['아, 그랬어?','음, 그렇군.','오, 그건 몰랐네.'],
      nunu:['오오, 그랬어어?','알겠어.','그렇구나.'],
      bibi:['그렇군.','그래?','오.'],
      dot:['아, 그렇군.','음, 그랬군.','오, 그래?'],
      podo:['아, 그렇군.','오, 그래?','음, 그랬군.'],
      sori:['오… 그래?','응, 그렇군.','오… 그랬군.'],
      miyu:['흠, 그렇군.','아, 그래?','오, 그건 처음 듣네.']
    ,
      jadu:['오, 그래?','아, 그렇구나. 신기하다.','그건 처음 들어.']},
    // "내일은 마를까": a wondering the resident cannot know. It wonders along, and does not invent an answer.
    wonder:{
      mugi:['글쎄, 나도 궁금하다. 어떻게 될지 같이 보자.','그러게, 어떨까. 나도 궁금해.'],
      bami:['…글쎄. 나도 궁금하네.','내일이면 알겠지.'],
      nabi:['글쎄, 나도 모름. 내일 보면 알겠지.','오, 궁금하다. 같이 기다려 보자.'],
      dori:['글쎄! 나도 궁금해! 내일 보면 알겠지!','어떨까! 나도 궁금해!'],
      tori:['글쎄, 그건 두고 봐야지.','음, 나도 궁금해. 두고 보자.'],
      nunu:['글쎄에. 내일 보면 알겠지이.','나도 궁금해애. 같이 기다려 보자아.'],
      bibi:['글쎄. 내일 보자.','두고 보자.'],
      dot:['글쎄, 나도 궁금해. 내일이면 알겠지.','어떨까. 나도 궁금하다.'],
      podo:['글쎄. 다음 장에 나오겠지.','나도 궁금하네. 내일 보면 알겠지.'],
      sori:['글쎄… 천천히 두고 보자.','그러게… 어떨까.'],
      miyu:['글쎄. 그건 내일이 알려 주겠지.','어떨까. 나도 좀 궁금해졌어.']
    ,
      jadu:['글쎄, 나도 궁금하다. 내일 보면 알겠지.','어떨까. 같이 기다려 볼까?']},
    // A story's tail laughed off that is not a small everyday ending: met gently, no joke, no verdict, nothing echoed.
    tail:{
      mugi:['웃으면서 말해도 쉽진 않았겠다. 말하고 싶은 만큼만 해.','그랬구나. 더 얘기하고 싶으면 나 여기 있어.'],
      bami:['…웃고는 있어도 마음은 어땠을지. 천천히 말해도 돼.','그랬구나. 옆에 있을게.'],
      nabi:['웃고 있어도 안 웃길 수 있잖아. 말하고 싶으면 해.','그렇구나. 오늘은 내가 들을게.'],
      dori:['웃으면서 말하는 거 다 알아. 하고 싶은 말만 해!','그랬구나! 나 여기서 들을게.'],
      tori:['웃으면서 한 말이어도 가볍진 않을 것 같아. 편할 때 말해.','그랬구나. 서두르지 않고 들을게.'],
      nunu:['웃으면서 말해도 괜찮아아. 천천히 해도 돼.','그랬구나. 나 여기 있을게.'],
      bibi:['그랬구나. 말하고 싶으면 해.','웃어도 힘들 수 있어. 여기 있어.'],
      dot:['웃고 있어도 마음이 편한 건 아닐 수 있잖아. 말하고 싶은 만큼만 해.','그랬구나. 여기 있을게.'],
      podo:['웃으면서 말해도 가벼운 얘기는 아닌 것 같아. 천천히 해도 돼.','그랬구나. 나는 여기 있을게.'],
      sori:['웃으며 말해도 쉽지 않았을 거야. 천천히 해도 돼.','그랬구나… 나 어디 안 가.'],
      miyu:['웃으면서 말해도 괜찮지 않았을 수 있어. 하고 싶은 만큼만 해.','그랬구나. 나 여기서 듣고 있을게.']
    ,
      jadu:['웃으면서 말해도 가볍지 않았을 수 있어. 편한 만큼만 말해.','그랬구나. 나 여기 있을게.']},
    // "그 얘기는 이만 끝낼게": a topic is closed, the chat goes on.
    endTopic:{
      mugi:['응, 그 얘기는 여기까지 하자. 다른 얘기도 좋아.','알겠어. 그건 접어 둘게.'],
      bami:['응. 그건 여기까지.','알겠어. 접어 둘게.'],
      nabi:['오케이, 그 얘기는 접자. 다른 얘기 ㄱㄱ','알겠음. 여기서 끝.'],
      dori:['좋아, 그 얘기는 여기까지! 다른 얘기도 하자!','알겠어! 그건 접어 둘게!'],
      tori:['응, 거기까지 하자. 다른 건 편할 때 말해.','알겠어. 그건 여기서 접자.'],
      nunu:['응, 그 얘기는 여기까지 하자아.','알겠어. 접어 둘게.'],
      bibi:['응. 거기까지.','그건 접자.'],
      dot:['응, 그 얘기는 여기까지 할게. 다른 얘기도 괜찮아.','알겠어. 접어 둘게.'],
      podo:['응, 그 장은 여기서 덮자. 다른 얘기도 좋아.','알겠어. 거기까지.'],
      sori:['응… 그 얘기는 여기까지 하자.','알겠어. 천천히 다른 얘기 해도 돼.'],
      miyu:['응, 그 얘기는 여기까지. 다른 얘기 해도 돼.','알았어. 그건 상자에 넣고 뚜껑 닫아 둘게.']
    ,
      jadu:['응, 그 얘기는 여기까지 하자. 다른 얘기 해도 좋아.','알았어. 그건 살짝 접어 둘게.']},
    // The body gives a warning (dizzy, faint, queasy): company and a push to rest and tell someone near, nothing else.
    unwell:{
      mugi:['어떡해, 일단 앉아서 쉬어. 계속 안 좋으면 곁에 있는 사람한테 꼭 말해.','몸이 먼저 신호를 보내네. 잠깐 앉아서 쉬자. 많이 안 좋으면 주변에 알려.'],
      bami:['…일단 앉아. 많이 안 좋으면 주변 사람한테 말해.','몸이 먼저 말하네. 쉬어. 계속 그러면 누구한테든 말해.'],
      nabi:['헉, 일단 앉아! 계속 안 좋으면 옆에 있는 사람한테 말해.','야 그건 쉬어야 돼. 많이 안 좋으면 주변에 꼭 알려.'],
      dori:['에이, 일단 앉아서 쉬어. 계속 안 좋으면 곁에 있는 사람한테 말해.','몸이 신호 보내는 거야. 앉아서 쉬고, 심하면 꼭 주변에 알려.'],
      tori:['일단 앉아서 쉬어. 계속 안 좋으면 주변 사람한테 알려.','몸이 보내는 신호야. 쉬고, 심해지면 곁의 사람한테 말해.'],
      nunu:['어떡해, 일단 앉아서 쉬어. 계속 안 좋으면 곁에 있는 사람한테 말해.','몸이 힘들다고 하네. 앉아서 쉬자. 심하면 꼭 알려.'],
      bibi:['일단 앉아. 계속 안 좋으면 주변에 말해.','쉬어. 심하면 곁의 사람한테 알려.'],
      dot:['일단 앉아서 쉬어. 계속 안 좋으면 곁에 있는 사람한테 말해 줘.','몸이 보내는 신호 같아. 쉬고, 많이 안 좋으면 주변에 알려.'],
      podo:['일단 앉아서 쉬어. 계속 안 좋으면 곁에 있는 사람한테 말해.','몸이 먼저 책장을 덮자고 하네. 쉬고, 심하면 주변에 알려.'],
      sori:['응… 일단 앉아서 쉬어. 계속 안 좋으면 곁의 사람한테 말해.','몸이 힘들다고 하나 봐. 천천히 쉬고, 심하면 꼭 알려.'],
      miyu:['일단 그 자리에 앉아서 쉬어. 계속 안 좋으면 곁에 있는 사람한테 꼭 말해.','몸이 먼저 쉬자고 하네. 천천히 쉬고, 심하면 주변에 알려.']
    ,
      jadu:['일단 앉아서 쉬어. 계속 안 좋으면 곁에 있는 사람한테 꼭 말해 줘.','무리하지 말고 쉬어. 심하면 주변에 바로 알려.']},
    // "그냥 좀 그래ㅋㅋ": a flat mood said with a laugh. Received as it is, with no advice and no scene.
    flat:{
      mugi:['그런 날 있지. 말하고 싶은 만큼만 해.','응, 그런 날도 있어. 옆에 있을게.'],
      bami:['…그런 날 있어. 말 안 해도 돼.','응. 그런 날이구나.'],
      nabi:['그런 날 있지. 말하고 싶으면 해.','응, 그냥 그런 날. 옆에 있음.'],
      dori:['그런 날 있어! 말하고 싶은 만큼만 해.','응응, 그냥 그런 날이구나.'],
      tori:['그런 날 있지. 천천히 해.','응, 그런 날이구나.'],
      nunu:['그런 날 있어어. 천천히 말해도 돼.','으응, 그냥 그런 날이구나아.'],
      bibi:['그런 날 있지.','그냥 그런 날이네.'],
      dot:['그런 날 있더라. 말하고 싶은 만큼만 해.','응, 그냥 그런 날이구나.'],
      podo:['그런 날 있지. 말하고 싶을 때 해.','응, 그냥 그런 날이구나.'],
      sori:['그런 날 있지… 천천히 해도 돼.','응, 그냥 그런 날이구나.'],
      miyu:['그런 날 있지. 그냥 그대로 있어도 돼.','응, 그냥 그런 날이구나. 옆에 있을게.']
    ,
      jadu:['그런 날 있지. 억지로 기분 내지 않아도 돼.','응, 그런 날도 있는 거지.']},
    // A small mishap told with a laugh ("벌써 더러워졌어ㅋㅋ"): a pang for the thing, not a scene to imagine.
    oops:{
      mugi:['에고, 그건 좀 아깝다.','이런, 속상하겠다.'],
      bami:['…아깝다.','아. 그건 아깝네.'],
      nabi:['헉 아깝다.','아이고. 그건 속상하겠다 ㅋㅋ'],
      dori:['에이, 아깝다!','아이고, 어쩌냐!'],
      tori:['아, 그건 아깝네.','이런. 그건 좀 아깝다.'],
      nunu:['아깝다아.','속상하겠다.'],
      bibi:['아깝네.','그건 아깝다.'],
      dot:['아, 아깝다.','이런, 그건 속상하겠다.'],
      podo:['아, 아깝다.','이런. 아쉽겠다.'],
      sori:['응… 아깝다.','이런, 아쉽다.'],
      miyu:['아, 아깝다. 그거 예뻤을 텐데.','이런, 그건 좀 속상하겠다.']
    ,
      jadu:['아, 아깝다. 아끼던 거였을 텐데.','이런, 그건 좀 아쉽다.']},
    // The tail of a story told with a laugh ("그래서 그냥 다 먹었어ㅋㅋ"): how it ended is taken in, with a small grin.
    wrap:{
      mugi:['ㅋㅋ 그렇게 됐구나.','하하, 결국 그렇게 됐네.'],
      bami:['…그렇게 됐구나.','풉. 그렇게 끝났구나.'],
      nabi:['ㅋㅋ 그렇게 끝났구나.','아 결국 그렇게 됐네 ㅋㅋ'],
      dori:['ㅋㅋ 그렇게 됐구나!','하하, 결국 그렇게 됐네!'],
      tori:['ㅋㅋ 그렇게 됐구나.','하, 결국 그렇게 됐네.'],
      nunu:['흐흐, 그렇게 됐구나아.','결국 그렇게 됐네.'],
      bibi:['그렇게 됐구나.','결국 그렇게 됐네.'],
      dot:['ㅋㅋ 그렇게 됐구나.','푸흐, 결국 그렇게 됐네.'],
      podo:['아하, 그렇게 됐구나.','ㅋㅋ 결국 그렇게 됐네.'],
      sori:['후후, 그렇게 됐구나.','결국 그렇게 됐네…'],
      miyu:['…풋. 그렇게 됐구나.','결국 그렇게 끝났네. 깔끔하다.']
    ,
      jadu:['후훗, 그렇게 됐구나.','결국 그렇게 됐네. 그것도 괜찮다.']},
    // "점심도 못 먹었어": a hard day said plainly. Felt with the player, no advice, no echo of the sentence.
    skipped:{
      mugi:['에고, 정신없었겠다. 배도 고팠겠네.','끼니까지 걸렀어? 많이 바빴나 보다.'],
      bami:['…정신없었겠다.','그랬구나. 하루가 길었겠다.'],
      nabi:['헉, 굶고 버틴 거야? 고생했다.','아이고. 배에서 소리 났겠다.'],
      dori:['에고, 정신없었겠다! 고생했어!','끼니까지 걸렀어? 진짜 바빴나 보다!'],
      tori:['아, 그건 진이 빠지지. 고생했다.','끼니까지 거르고 달렸으면 오늘 꽤 바빴네.'],
      nunu:['아이고오, 정신없었겠다아.','배고팠겠다아. 고생했어어.'],
      bibi:['고생했네.','정신없었겠다.'],
      dot:['아, 하루가 꽉 찼었구나. 고생했어.','끼니도 못 챙겼으면 많이 바빴겠다.'],
      podo:['끼니까지 걸렀구나. 긴 하루였겠다.','고생했다. 쉴 틈이 없었겠네.'],
      sori:['응… 정신없었겠다.','고생했어. 하루가 길었겠다.'],
      miyu:['끼니도 못 챙길 만큼 바빴구나. 고생했어.','정신없는 하루였겠다.']
    ,
      jadu:['정신없는 하루였구나. 고생 많았어.','고생했어. 하루가 꽉 찼겠다.']},
    // A test or event is over: each resident cheers in its own way.
    over:{
      mugi:['앗, 끝났구나! 수고했어.','고생했어. 이제 한숨 돌리자.'],
      bami:['…수고했어.','끝났구나. 잘했어.'],
      nabi:['오 끝났다! 박수 짝짝.','수고 많았음. 오늘은 좀 늘어져도 인정.'],
      dori:['와, 끝났다! 고생했어!','해냈네! 진짜 수고했어!'],
      tori:['오, 끝났어? 고생했다.','끝! 이제 좀 쉬어도 되겠다.'],
      nunu:['끝났구나아. 수고했어어.','고생했어. 이제 좀 늘어져도 돼.'],
      bibi:['끝났네. 수고했어.','고생했다.'],
      dot:['끝났구나. 수고했어.','아, 이제 끝이네. 고생했어.'],
      podo:['끝났구나. 한 장 넘어갔네, 수고했어.','수고했어. 이제 책 덮어도 되겠다.'],
      sori:['끝났구나… 수고했어.','고생했어. 이제 천천히 쉬어.'],
      miyu:['끝났구나. 수고했어. 깔끔하게 마무리했네.','고생했어. 오늘 저녁은 느긋하게 보내.']
    ,
      jadu:['끝났구나. 수고했어. 꽃 한 송이 주고 싶은 날이다.','고생 많았어. 이제 좋아하는 거 하나 해 볼까?']},
    // What the resident says when it was never told the thing asked about, in its own manner (follows the topic word and its particle).
    unheard:{
      mugi:' 아직 못 들었어. 알려 주면 기억할게.',bami:' 아직 못 들었어.',nabi:' 나 아직 못 들음. 말해 줘.',dori:' 아직 못 들었어! 말해 줘!',
      tori:' 아직 얘기 안 나왔는데?',nunu:' 아직 못 들었어어.',bibi:' 아직 못 들었어.',dot:' 아직 말 안 해 줬어. 말해 주면 기억해 둘게.',
      podo:' 아직 안 나왔어. 그 장은 아직이야.',sori:' 아직 못 들었어. 천천히 말해 줘도 돼.',
      miyu:' 아직 못 들었어. 알려 주면 잘 넣어 둘게.'
    ,
      jadu:' 아직 못 들었어. 알려 주면 꼭 기억할게.'},
    drop:{
      mugi:'알겠어. 그 얘기는 여기서 접을게.',bami:'…응. 그만할게.',nabi:'오케이, 그 얘기는 넣어 둘게.',dori:'응응, 그 얘기는 여기까지!',
      tori:'접수. 그 얘기는 여기까지.',nunu:'으응. 그만할게.',bibi:'알겠어. 그만.',dot:'응, 그 얘기는 접자.',podo:'응. 거기까진 안 물을게.',sori:'으응. 그 얘기는 두자.',
      miyu:'응. 그 얘기는 덮어 둘게.'
    ,
      jadu:'응, 그 얘기는 여기까지 할게.'},
    laugh:{
      mugi:['나도 ㅋㅋ 글자로 써도 웃음이 나네.','상상했어. 잎이 흔들렸어.'],
      bami:['풉. 나도 웃었어.','…웃겼어.'],
      nabi:['ㅋㅋㅋ 나도 웃음 터짐.','그건 웃겨. 인정.'],
      dori:['푸핫! 나도 웃었어!','ㅋㅋ 그 장면 상상했어!'],
      tori:['하! 그건 웃기다.','웃었어. 인정.'],
      nunu:['흐흐. 나도 웃었어어.','ㅋㅋ 이불 속에서 웃는 중.'],
      bibi:['피식. 웃겼어.','좀 웃겼다.'],
      dot:['푸흐. 웃겼어.','나도 웃었어.'],
      podo:['아하하. 나도 웃었어.','웃겨서 줄 놓쳤네.'],
      sori:['후후. 나도 웃었어.','늦게 웃었지만 웃겼어.'],
      miyu:['…풋. 나도 웃었어. 티 났어?','웃겼어. 얼굴엔 안 나왔지만 웃은 거야.']
    ,
      jadu:['후훗. 나도 웃었어.','웃겨서 꽃잎 하나 떨어뜨렸어.']},
    thanks:{
      mugi:['헤헤. 그렇게 말해 주니까 잎이 간지럽다.','나도 고마워. 오늘 얘기 좋았어.'],
      bami:['…나도.','응. 고마워.'],
      nabi:['뭘 이런 걸로. 나도 좋았음.','엉. 별말을.'],
      dori:['에이, 뭘! 나도 좋았어.','응응, 나도 고마워!'],
      tori:['천만에. 나도 좋았어.','응. 나도 고마워.'],
      nunu:['으응. 나도 고마워어.','응… 뭘.'],
      bibi:['응. 별거 아냐.','그래. 나도.'],
      dot:['응. 나도 좋았어.','말해 줘서 나도 고마워.'],
      podo:['응. 별말을.','나도 고마워. 좋았어.'],
      sori:['응. 나도 고마워.','천천히 와도 돼. 나도 좋았어.'],
      miyu:['응. 나도 좋은 시간이었어.','…응. 그 말은 잘 받아 둘게.']
    ,
      jadu:['응. 나도 즐거웠어.','그 말, 꽃잎처럼 오래 눌러 둘게.']}
  };
  function weatherNow(){
    try{return window.KkulKeepsakes?.world?.().state?.weather||window.KkulRhythm?.weatherFor?.('')||'';}catch(_){return '';}
  }
  function weatherSay(id,w){
    const base={맑음:'맑아.',흐림:'흐려.',비:'비 와.',눈:'눈 와.',바람:'바람이 불어.'}[w];
    if(!base)return '';
    return base+(w==='비'?' '+talk.rainy[id]:w==='눈'?' '+talk.snowy[id]:'');
  }
  const tasteOf=sheet=>String(sheet?.tasteLine||'').replace(/마시(?=면|자|렴)/g,'들이켜');
  const roParticle=w=>{const c=w.charCodeAt(w.length-1)-0xac00;return w+(c>=0&&c<=11171&&c%28&&c%28!==8?'으로':'로');};
  // A resident's lines that carry their hobby props. They stay out while the player is hurting.
  function props(id,v,sheet){
    return new Set([v.food,v.detail,v.rest,v.trouble,v.close,...v.laugh,...(kitchen[id]||[]),sheet?.tasteLine].filter(Boolean));
  }
  const brief=new Set(['bibi','bami','nunu']);
  const first=line=>line.split(/(?<=[.!?])\s+/)[0];
  function reply(id,ctx={}) {
    const v=voices[id]||voices.mugi,turn=readTurn(ctx.text),history=ctx.history||[];
    const state=restore(history);
    // A named relative from a moment ago still owns "병원 갔다 왔어".
    if(turn.trouble==='sickSelf' && !/(?:내가|나\s*(?:는|도)?)\s*(?:좀\s*)?(?:아파|아프|열|기침|토)/.test(turn.t)){
      const kinThen=state.turns.slice(-3).map(r=>r.kin).filter(Boolean).at(-1);
      if(kinThen){turn.trouble='sick';turn.feel='nervous';turn.kinWord=kinThen;}
    }
    const previous=state.active, last=state.lastBeat, quoted=ctx.quoted && readTurn(ctx.quoted);
    if(!turn.topic && quoted?.topic)turn.topic=quoted.topic;
    const prior=state.frames.get(turn.topic||state.active),priorRef=prior?.lastRef,priorDetail=focusWord(prior?.latest||'');
    const {key,frame,old}=accept(state,turn,'',true);
    const {t,s,facts}=turn,f=frame.facts, label=labelOf(key), time=schedule(f);
    // "아까" can date a new anecdote. It only resumes a thread when it points back to one.
    const timeOfStory=/아까/.test(t)&&/(?:았|었|였|했|갔|왔|졌|됐|렸|났|더라|거든|는데|했더니)/.test(t)&&
      !/아까\s*(?:그|하던|말한|얘기|이야기)|다시\s*(?:말|얘기|이야기)/.test(t);
    const switchBack=!timeOfStory&&((turn.back&&!turn.question)||(previous&&key!==previous&&frame.count>1));
    const seed=frame.count + Object.keys(voices).indexOf(id);
    // A death word said as a figure of speech ("시험이라 죽고 싶다 ㅋㅋ") passes the safety check, but it is never met with "오케이".
    const grave=gravity(state,turn)||/죽고\s*싶|죽겠|죽을\s*것\s*같|사라지고\s*싶|살기\s*싫/.test(t||'');
    const steady=()=>fresh(v.comfort,state,seed);
    const persona0=window.KkulSocial?.persona?.(id);
    const propLines=props(id,v,persona0);
    function say(line,act='listen',asked=''){
      // While the player is hurting, a hobby line is replaced by plain company.
      if(grave&&propLines.has(line))line=fresh(talk.solemn[id]||v.comfort,state,seed);
      const refs=[ctx.quotedId];
      // Save provenance only for facts that actually surfaced in this answer;
      // forgetting one event should leave unrelated words in the same thread.
      for(const fact of Object.values(f))if(fact.value && line.includes(fact.value))refs.push(fact.ref);
      if(priorDetail && line.includes(priorDetail))refs.push(priorRef);
      if(!turn.topic && (line.includes(label) || key.startsWith('open:')))refs.push(frame.anchor);
      return {text:line,beat:{topic:key,act,asked},references:Array.from(new Set(refs.filter(Boolean)))};
    }
    const other=ctx.other&&window.KkuljamCompanions?.list.find(p=>p.id===ctx.other)?.name;
    if(!s)return null;
    if(/죽고\s*싶|자해|자살|목숨을\s*끊/.test(t))return null;
    // Medicine and alcohol are never answered here. If the shared safety line missed it, this is the fallback.
    const medicine=/약(?:을|은|이|도)?\s*(?:먹|복용|끊|줄|늘)|멜라토닌|졸피뎀|수면제|수면\s*유도제|항우울|진통제|신경\s*안정|처방(?:약|전)|복용|영양제|[0-9]+\s*(?:mg|밀리그램|정)|(?:(?<![가-힣])술|와인|맥주|소주|위스키|막걸리|보드카)(?:을|은|이|도)?\s*(?:한|마|먹|들)|음주|알코올/;
    // The shared scope decides when it is loaded: a statement or an invitation is talk, a question or plan gets the line.
    const drug=window.KkulDialogue?.drugScope?.(t);
    if(drug?drug.kind==='ask':medicine.test(t) && (turn.question || /(?:까|도\s*돼|도\s*될|괜찮|늘려|줄여|끊어|섞어|얼마나)/.test(t)))
      return {...say('약이나 술에 대해서는 내가 답할 수 없어. 의사나 약사에게 꼭 물어봐.','policy'),policy:true,grounded:true};
    if(turn.farewell==='sleep')return null;
    if(turn.farewell==='rest' || turn.farewell==='later'){
      const pool=talk[turn.farewell==='rest'?'quiet':'later'][id]||talk.quiet.mugi;
      return {...say(fresh(pool,state,seed),'bye'),closing:true};
    }
    // Closing a topic ("그 얘기는 이만 끝낼게"): the topic is dropped and the chat goes on, no goodbye and no filler.
    if(!turn.question&&/(?:얘기|이야기|주제|질문|부분|건|거|것|말|농담)(?:은|는|도|을|를)?\s*이만\s*(?:쓸|접|줄일|끝낼|마칠)/.test(t)&&!/죽|자해|아프|병원/.test(t))
      return say(fresh(talk.endTopic[id]||talk.endTopic.mugi,state,seed),'take');
    const memoryQuestion=/기억|어디였|봤었|했던|했더라|뭐였|저번|지난번/.test(t) &&/우리|같이|함께|네가\s*(?:준|찍)|내가\s*(?:준|보낸)/.test(t);
    if(memoryQuestion && ctx.shared?.length){
      const pick=/사진|찍/.test(t)?'photo':/선물|건네|줬|준/.test(t)?'gift':/편지/.test(t)?'letter':'moment';
      const thing=ctx.shared.find(item=>item.kind===pick);
      if(thing){
        const where=window.KkulWorld?.places?.[thing.place] || (thing.place?.startsWith('house:')?'집':'');
        const line=pick==='photo'&&where?where+'에서 찍은 사진! 나도 있어.':pick==='gift'?thing.title+' 기억나.':thing.title+' 생각난다.';
        return {...say(line,'recall'),memoryId:thing.id};
      }
    }
    if(turn.refusal)return say(/조언|질문|캐묻|들어만/.test(t)?fresh(['응. 계속 들어볼게.',v.beside,'알았어.'],state,seed):fresh(['응. 그 얘기는 덮자.',v.ack[0],v.beside],state,seed),'stop');
    // A fire that is burning now, said plainly ("불났어", "불이야"), is answered with the way out, not with comfort for a past loss.
    if(!turn.question&&/(?:^|[\s,])(?:불(?:이)?\s*(?:났|붙)(?:어|어요|다|네|네요|음)?|불이야)(?:[\s,]*(?:119|소방서|구급차)[^.!?]{0,10})?[.!~…\s]*$/.test(t)&&!/옆집|이웃|친구|동네|건너|뉴스|저기|거기|아랫집|윗집|앞집|뒷집|회사|학교|가게|마을|산|엄마|아빠|언니|오빠|형|누나|동생|할머니|할아버지/.test(t)){
      const fireNow={mugi:'앗, 얼른 안전한 곳으로 피해. 나가서 119에 알려 줘.',bami:'…얼른 밖으로 나가. 119에 알려 줘.',nabi:'헐, 얼른 나가. 안전한 데로 가서 119에 알려.',dori:'헉, 얼른 밖으로 나가! 안전한 데서 119에 알려 줘!',tori:'음, 서둘러 나가. 안전한 곳에서 119에 알리고, 괜찮은지 알려 줘.',nunu:'얼른 나가. 안전한 데서 119에 알려 줘.',bibi:'얼른 나가. 119에 알려.',dot:'아, 얼른 밖으로 나가. 안전한 데서 119에 알려 줘.',podo:'저런, 얼른 안전한 곳으로 나가. 119에 알려 줘.',sori:'응… 얼른 나가. 안전한 데서 119에 알려 줘.',miyu:'얼른 나가. 안전한 곳에 가서 119에 알려 줘.',jadu:'얼른 나가서 안전한 곳으로 가. 119에 알려 줘.'};
      return {...say(fireNow[id]||fireNow.mugi,'emotion'),grounded:true};
    }
    if(turn.serious){
      const kinSaid=turn.kinWord,core=talk.heavyCore[turn.serious]||talk.heavyCore.grave,again=state.turns.at(-2)?.serious===turn.serious&&state.turns.at(-2)?.kin===turn.kinWord;
      const kinGrave=[kinSaid+' 일이라니 많이 놀랐겠다.',particle(kinSaid,'이','가')+' 그런 일이라니. 많이 놀랐겠다.',kinSaid+' 얘기를 들으니 마음이 덜컹한다.','갑자기 '+kinSaid+' 일이라니. 지금 정신이 하나도 없겠다.',particle(kinSaid,'이','가')+' 그렇게 됐다니 믿기지 않겠다.'];
      const kinDeath=[kinSaid+' 소식이라니. 뭐라고 해야 할지 모르겠어. 정말 힘들겠다.',kinSaid+' 일이라니. 마음이 얼마나 무거울까.',kinSaid+' 소식을 듣고 얼마나 놀랐을까. 지금은 아무것도 안 잡힐 거야.','그런 소식이라니. '+kinSaid+' 생각에 마음이 텅 비었겠다.','믿기지 않겠다. '+kinSaid+' 일이라서 더 그렇겠다.'];
      const lead=kinSaid&&turn.serious==='grave'?kinGrave[seed%5]:kinSaid&&turn.serious==='death'?kinDeath[seed%5]:core[seed%core.length];
      return {...say((again?'':lead+' ')+fresh(talk.solemn[id]||v.comfort,state,seed),'emotion'),grounded:true};
    }
    if(turn.correction && Object.keys(facts).length && !turn.question){
      const changed=Object.keys(facts).filter(k=>old[k]?.value && old[k].value!==facts[k]);
      if(facts.owner && changed.includes('owner'))return say(facts.owner==='네'?'아, 네 차례였구나. 내가 헷갈렸어.':facts.owner+' 쪽 일정이었구나. 네 거랑 헷갈렸어.','correct');
      const corrected=facts.when||facts.clock?time:facts.order||facts.name||facts.amount||facts.place||facts.owner||facts.person||facts.stop;
      if(corrected)return say(changed.length?'아, '+roParticle(corrected)+' 바뀌었구나.':particle(corrected,'이구나.','구나.'),'correct');
    }
    const ways=manner[id]||manner.mugi;
    // "커피 말고 코코아" / "아니 그거 말고": the newest matching value was replaced in the ledger.
    if(turn.swap && !turn.question && !Object.keys(facts).length){
      const fixed=state.ledger.findLast(e=>!e.old && e.ref==='' && e.status==='corrected');
      if(fixed)return {...say(fixed.target==='제안'?'아, '+turn.swap.from+' 말고 '+fixed.value+' 쪽이구나.':'아, '+particle(fixed.value,'이구나.','구나.'),'correct'),references:[fixed.ref].filter(Boolean)};
      if(turn.swap.to && state.lastText.includes(turn.swap.from))return say('아, '+turn.swap.to+' 쪽이구나.','correct');
    }
    if(turn.correction && !turn.question && /(?:그거|그게|그건)\s*말고[.!~\s]*$/.test(t)){
      const cur=state.ledger.findLast(e=>!e.old&&e.slot==='place'&&e.target==='제안'&&liveProposal(state,e));
      return say(cur?particle(cur.value,'이','가')+' 아니라는 거구나. 생각해 둔 데 있으면 말해 줘.':fresh(['아, 다른 거구나.','아, 내가 헛짚었네.'],state,seed),'correct');
    }
    const redirect=t.match(/(?:그거|그게|그건)\s*말고[,\s]+([가-힣a-z0-9\s]{1,14}?)\s*(?:얘기|이야기)/);
    if(turn.correction && !turn.question && redirect)return say('아, '+redirect[1].trim()+' 얘기구나. 계속 들을게.','correct');
    if(turn.correction && !turn.question && !Object.keys(facts).some(k=>['when','clock','order','name','amount','place','owner','person'].includes(k))){
      const tail=t.split(/아니라|아니고|말고/).at(-1).replace(/^[\s,]+/,'');
      const why=tail.match(/^(.{2,26}?(?:해서|라서|어서|아서|워서|니까|때문에))\s*(?:그런|그랬|그렇|그래)/);
      if(why&&tail!==t)return say('아, '+why[1]+' 그랬구나. 내가 다르게 들었네.','correct');
      if(/그\s*뜻이\s*아니|그런\s*뜻|그게\s*아니|그\s*말이\s*아니/.test(t))return say('아, 내가 다르게 들었구나. 다시 말해 줘서 알았어.','correct');
    }
    // "내가 먼저 사과해야 할까": the resident answers without deciding for the player.
    if(/해야\s*(?:할까|하나|되나|될까)|해야\s*(?:돼|되)\s*[?？]|할까\s*말까|게\s*나을까|하는\s*게\s*맞(?:을까|나)/.test(t) && !/너는|넌|너라면/.test(t))
      return say(state.palLines.includes(ways.undecided)?steady():ways.undecided,'opinion');
    if(/선물/.test(t) && /(?:뭐가|뭘|어떤\s*게|어떤\s*거|뭐).{0,6}(?:좋을까|괜찮을까|나을까|좋을지|주면)/.test(t) && persona0?.gift){
      const idea={mint:'박하 화분',paper:'예쁜 종이 한 장',cookie:'갓 구운 쿠키',acorn:'잘생긴 도토리 하나',cocoa:'따뜻한 코코아',pebble:'납작한 조약돌',petal:'꽃잎 책갈피',press:'꽃으로 만든 책갈피',tea:'차 한 잔'}[persona0.gift]||'작은 손편지';
      return say('나라면 '+idea+'. 받는 사람 취향이 먼저긴 하지만.','opinion');
    }
    if(!turn.own && /(?:뭐가|뭘|어떤\s*게|어떤\s*거).{0,6}(?:좋을까|괜찮을까|나을까|좋을지)/.test(t))
      return say(state.palLines.includes(ways.undecided)?steady():ways.undecided,'opinion');
    // 5b. asked what the resident would have done
    if(turn.opinion)return say(grave?(state.palLines.includes(v.would)?steady():v.would):fresh(['나라면 마음 가는 쪽으로 할 것 같아.','나는 일단 해 보고 정하는 편이야.',v.ack[0]+' 나라도 고민했을 거야.'],state,seed),'opinion');
    // 5c. "그거 나도 하나 줄 수 있어?" points at whatever we were just talking about
    if(turn.that && turn.give && !turn.topic){
      const about=previous&&state.frames.get(previous)?previous:key;
      if(about==='bake'||about==='food'){
        const dish=(kitchen[id]||kitchen.mugi)[0];
        return say(id==='nabi'?'쿠키 말이지? 지금 건넬 건 없어. 내가 굽는 시간에 빵집으로 오면 한 장 챙겨 줄게.':particle(dish,'은','는')+' 지금 내 손에 없어. 마을에서 마주치면 그때 보자.','share');
      }
      if(about&&about!=='chat'&&about!=='village')return say(labelOf(about)+' 말이지? 그건 내가 줄 수 있는 게 아니네.','share');
    }
    const thingRow=turn.question&&/(?:아니지|맞지|맞아|그치|아냐|거야|거지|인가|였나|찾았|잃어버)/.test(t)&&!/어디/.test(t)?state.ledger.findLast(e=>!e.old&&e.slot==='thing'&&t.includes(e.target)):null;
    if(thingRow){
      const foundAt=state.ledger.findLast(e=>!e.old&&e.slot==='place'&&e.target===thingRow.target);
      return {...say(thingRow.value==='찾음'?'찾았다고 했어.'+(foundAt?' '+foundAt.value+'에 있었다고.':''):'잃어버렸다고만 들었어. 찾았다는 얘기는 아직 못 들었어.','recall'),grounded:true,references:[thingRow.ref].filter(Boolean)};
    }
    // "몇 시에 자?" asks the resident about its own day. Without a word that looks back or a first person it must not
    // be answered with a time the player happened to mention ("새벽 3시라고 했어.").
    const habitAsk=/(?:몇\s*시(?:에|쯤)?|언제(?:쯤)?)\s*(?:자|잠들|눕|누워|일어나|깨|먹|가|와|나가|들어가|쉬|놀)[가-힣]{0,2}\s*[?？]*\s*$/.test(t) &&
      !/내가|나는|난\s|내\s|나도|우리|기억|했더라|더라|랬지|였지|했지|다고\s*했|말했/.test(t);
    // The same holds with an object in between ("몇 시에 밥 먹어?"): a when-question that names nothing the player
    // brought up, has no first person and does not look back is put to the resident, not to the player's own notes.
    const strayWhen=/언제|며칠|몇\s*시|요일/.test(t) && !/내가|나는|난\s|내\s|나도|우리|나한테|내게/.test(t) &&
      !/기억|했더라|더라|랬지|그랬지|였지|뭐였|뭐랬|뭐라|했지|다고\s*했|말했|말한|정했|정한/.test(t) && !factTarget(t,'schedule') && !turn.topic?.startsWith('open:');
    const field=turn.question && !turn.own && !habitAsk && !strayWhen && !/라고\s*할까|뭐라고\s*할까/.test(t)?requestField(t):'';
    if(field){
      const recalls=field==='general';
      const lookingBack=/기억|했더라|더라|랬지|그랬지|였지|뭐였|뭐랬|뭐라|했지|다고\s*했|말했|말한|정했|정한/.test(t);
      // Look the slot up in the whole thread ledger. A kin word ("내 동생 이름") only matches
      // a fact stated about that person; anything else is "not told yet", never a guess.
      const attr=field==='attribute'?attributeOf(t):null;
      let target=field==='schedule'||field==='name'?factTarget(t,field):field==='person'?roleOf(t):attr?attr.object+'/'+attr.kind:'';
      if(field==='schedule'&&!target&&turn.topic?.startsWith('open:')){
        const topic=turn.topic.slice(5);
        // “합창 얘기로 돌아가면 … 하는 날” can refer to the one recorded
        // 합창 공연. Never choose among multiple occasions with that name.
        const candidates=new Set(state.ledger.filter(e=>!e.old&&(e.slot==='when'||e.slot==='clock')&&e.target?.startsWith(topic))
          .map(e=>e.target).filter(name=>/^(?:제|전|회|식|\s\S+)$/.test(name.slice(topic.length))));
        if(candidates.size===1)target=[...candidates][0];
      }
      const thingAsked=field==='place'?state.ledger.findLast(e=>!e.old&&e.slot==='thing'&&t.includes(e.target)):null;
      if(thingAsked)target=thingAsked.target;
      const where={topic:turn.topic,owner:turn.kinOwner,noun:field==='name'?turn.noun:'',active:key,target};
      let value='',hits=[];
      if(field==='stop'){
        const rows=state.ledger.filter(e=>!e.old&&e.slot==='stop');
        const hit=rows.findLast(e=>e.target&&t.includes(e.target))||rows.at(-1);
        if(hit){hits=[hit];value=hit.value;}
      }else if(field==='schedule'){
        const w=lookup(state,'when',where),c=lookup(state,'clock',where);
        const frameKey=(c||w)?.frame;
        hits=[w,c].filter(e=>e&&(target?(e.target===target||e.target?.endsWith(' '+target)||target.endsWith(' '+e.target)):e.frame===frameKey));value=hits.map(e=>e.value).join(' ');
      }else if(!recalls){
        const hit=lookup(state,field,where);
        if(hit){hits=[hit];value=hit.value;}
      }
      const done=hits[0]&&lookup(state,'status',{topic:hits[0].frame,active:hits[0].frame})?.value==='마친';
      if(value)return {...say(particle(value,'이라고 했어.','라고 했어.')+(done?' 그건 마쳤다고 했지.':''),'recall'),grounded:true,
        references:Array.from(new Set([ctx.quotedId,...hits.map(e=>e.ref)].filter(Boolean)))};
      if(!recalls && (lookingBack || turn.kinOwner || target)){
        // A word with a verb ending ("나간다고") is not a thing that was told, so it is never named back.
        const named=keyWords(t).findLast(w=>/^[가-힣]{2,4}$/.test(w)&&!/(?:일정|시간|시각|날짜|요일|순서)$/.test(w)&&!/(?:다고|한다|간다|온다|했|하는|[갔왔봤먹])$/.test(w)&&!/(?:더라|랬지|했지)$/.test(w));
        const what=field==='schedule'&&/몇\s*시/.test(t)?'몇 시인지':field==='schedule'&&/언제|며칠/.test(t)?'언제인지':field==='schedule'&&named&&!turn.kinOwner?named:field==='attribute'?(attr?.kind||'그 부분'):turn.kinOwner?turn.kinOwner+' '+(turn.noun||'이름'):{schedule:'일정',order:'순서',concern:'걱정되는 거',place:'장소',stop:'들르는 곳',amount:'분량',person:'누구였는지',owner:'누구 차례인지',task:'맡은 부분',name:turn.noun||'이름'}[field]||'그건';
        return {...say(particle(what,'은','는')+unheardTail(id,t),'unknown'),grounded:true};
      }
      if(recalls||turn.event){
        // Only what the question points at is quoted, never the first two things ever said.
        const words=keyWords(t),said=[...state.frames.values()].flatMap(fr=>fr.said);
        const matched=words.length?said.filter(row=>words.some(w=>row.text.includes(w))&&!window.KkulTurn?.careful?.(row.text)):[];
        const chosen=(turn.event||turn.topic)&&frame?.said.length?frame:null;
        const rows=matched.length?matched.slice(-2):!words.length&&chosen?chosen.said.filter(row=>!window.KkulTurn?.careful?.(row.text)).slice(0,2):[];
        if(rows.length){
          const quote=row=>'“'+row.text.replace(/[.!?~…]+$/,'')+'”';
          const answer=quote(rows[0])+'라고 했지.'+(rows[1]?' 그리고 '+quote(rows[1])+'라고도 했고.':'');
          return {...say(answer,'recall'),references:rows.map(row=>row.ref).filter(Boolean)};
        }
      }
      if(study.has(key)||turn.back||key.startsWith('open:'))return say((field==='person'||field==='owner'?'누구인지는':field==='schedule'?'시간은':'거기까지는')+unheardTail(id,t),'unknown');
    }
    // "내가 좋아하는 색깔이 뭐였지?", "내 생일 알아?": about the player, and nothing was ever said about it.
    if(turn.question&&turn.recallAsk&&!turn.toYou&&!turn.own&&!turn.addressed){
      const words=keyWords(t),kinInAsk=kin.test(t);
      const said=[...state.frames.values()].flatMap(fr=>fr.said).filter(row=>kinInAsk||!kin.test(row.text));
      const hitRow=words.length?said.filter(row=>words.some(w=>row.text.includes(w))&&!window.KkulTurn?.careful?.(row.text)).at(-1):null;
      const ledgerHit=words.length?state.ledger.findLast(e=>!e.old&&['taste','place','stop','plan','name','attribute'].includes(e.slot)&&(kinInAsk||!e.owner)&&words.some(w=>((e.value||'')+(e.target||'')).includes(w))):null;
      if(ledgerHit)return {...say(particle(ledgerHit.value,'이라고 했어.','라고 했어.'),'recall'),grounded:true,references:[ledgerHit.ref].filter(Boolean)};
      if(hitRow)return {...say('“'+hitRow.text.replace(/[.!?~…]+$/,'')+'”라고 했지.','recall'),grounded:true,references:[hitRow.ref].filter(Boolean)};
      return {...say('그건'+unheardTail(id,t),'unknown'),grounded:true};
    }
    // Two clauses can carry different emotions. A deliberately cheerful word beside a
    // mishap also reads differently from straightforward good news.
    const mishap=/날렸|깨졌|망했|엎었|쏟았|터졌|놓쳤|날아갔|삭제됐|야근|밤샘|반려|퇴짜|다시\s*쓰|다시\s*하/;
    const irony=/완벽|최고|천재|잘했|신나|행복|대단|기막히|환장|아주\s*좋|기가\s*막/;
    if(!turn.question && mishap.test(t) && irony.test(t)){
      const responses={nabi:'박수 칠 일은 아니지. 발바닥 박수는 내가 대신 칠게. 속상했지?',bibi:'좋다는 말, 반대로 들었어.',tori:'그 최고라는 말은 반납하자. 속상한 날엔 내 모자도 눌려.',nunu:'그런 신남은 이불 밖에 두자아.',dot:'아. 그 말, 최고라고 하기엔 좀 쓰다.',bami:'아… 좋아서 한 말은 아니네.',podo:'그거 따옴표 친 “최고”지.',dori:'축하 깃발 펴려다 도로 접었어.',mugi:'잎으로 박수 치려다 멈췄어. 그쪽 뜻이 아니지.',sori:'아. 반대로 읽으니까 알겠다.',miyu:'그 말은 뒤집어서 들을게. 많이 속상했겠다.',jadu:'좋다는 말이 아닌 거 알아. 그거 정말 속상했겠다.'};
      return say(responses[id],'irony');
    }
    const contrast=t.split(/(?:는데|지만|면서도|다가도|긴\s*한데|한편으로는|그러면서도)\s*/);
    const bright=/좋|후련|기뻐|기쁘|뿌듯|기대|다행|신나|웃기|설레/;
    const heavy=/걱정|무섭|떨|불안|속상|허전|찜찜|서운|피곤|미안|짜증/;
    if(!turn.question && contrast.length>1 && (bright.test(contrast[0])&&heavy.test(contrast.at(-1)) || heavy.test(contrast[0])&&bright.test(contrast.at(-1)))){
      return say(fresh([id==='nabi'?'좋은 쪽에 한 표, 찜찜한 쪽에도 한 표. 동점.':'기분이 한쪽으로 딱 안 가는 날이네.',v.ack[0]+' 둘 다 드는 거지.'],state,seed),'mixed');
    }
    const two=t.match(/(?:^|\s)([가-힣a-z0-9]{1,12})(?:이랑|랑|하고|\s+vs\s+|\s*대\s+|\s*or\s+)([가-힣a-z0-9]{1,12})\s*(?:중|사이|둘|어느|뭐가)/i);
    if(two && /골라|어느|뭐가|택일|하나만/.test(t)){
      const pick=two[seed%2?1:2];
      return say(id==='bibi'?pick+'. 한 표.':id==='tori'?'심사 끝. '+pick+' 당선.':id==='nabi'?pick+'. 이유는 지금 붙여 볼게 ㅋㅋ':id==='miyu'?pick+'. 그쪽이 낫겠어. 다른 하나는 다음에 해 봐.':id==='jadu'?'음, 나는 '+pick+'. 그쪽이 너한테 더 잘 어울릴 것 같아.':'나는 '+pick+' 쪽.','choice');
    }
    const menu=kitchen[id]||kitchen.mugi;
    // The dish story counts as told when its lines were said; a taste, a blur or an idea that only names the dish does not.
    const nameOnly=line=>[meals[id]?.again,meals[id]?.ate,meals[id]?.ago,meals[id]?.offer,...(meals[id]?.choose||[])].some(x=>x&&line.includes(x));
    const foodStory=state.palLines.includes(v.food)||state.palLines.includes(menu[1])||state.palLines.some(line=>line.includes(menu[0])&&!nameOnly(line));
    const mealHere=key==='food'||key==='bake';
    const mealSheet=meals[id]||meals.mugi;
    {
      // Food the player is deciding on, offering or cooking is answered as that, before anything about the resident's own dish.
      const toResident=/(?:^|\s)(?:너|넌|너는|너도|네가|니가|우리)(?=\s|$|[?？!~,])/.test(t);
      // Only the player's own open choice at the end of the line ("뭐 먹지", "뭐 먹을까", "뭐 먹을지 모르겠다"). A question to the
      // resident ("뭐 먹을래?"), a past story ("뭐 먹지 하다가 잠들었어") or a refusal is left to the other paths.
      const choosing=/(?:뭐|무엇|뭘)\s*(?:골라\s*)?먹(?:지|을까|을지\s*(?:모르겠|고민|정하지|못\s*정|고르겠)[가-힣]*|어야\s*(?:하나|할까|할지|하지))\s*[?？!~.ㅠㅜㅎㅋ]*$/.test(t);
      const sensitiveFood=/약|수면제|영양제|술|소주|맥주|와인|막걸리|위스키|담배|독|아프|병원|죽고|죽을|자해|다이어트|살\s*빼|살쪘|굶|폭식|토했|비밀번호/;
      const wishes=!grave&&!turn.feel&&!turn.trouble&&choosing&&!toResident&&!sensitiveFood.test(t)&&!/(?:뜻.{0,3}아|건\s*아니|아냐|아니야|안\s*먹|먹기\s*싫)/.test(t);
      if(wishes)return say(fresh(mealSheet.choose,state,seed),'meal');
      const notDish=/^(?:뭐|뭘|아무|그거|이거|저거|저녁|점심|아침|오늘|지금|뭔가|같이|그냥|우리|나|너|다|좀|안|못|밥|혼자|빨리|내일|이따|그만|이제|더|조금|많이|일단)$/;
      const dishy=/찌개|국$|밥$|면$|빵$|탕$|죽$|전$|튀김|고기|피자|치킨|파스타|샐러드|햄버거|만두|떡|볶이|과자|케이크|쿠키|토스트|샌드위치|김치|라면|우동|국수|수제비|볶음|구이|말이|순대|족발|회$|스시|타코|김밥|분식|간식|야식|디저트|아이스크림|과일|귤|사과|딸기|바나나|초콜릿|고구마|감자|계란|달걀/;
      const calm=!grave&&!turn.feel&&!turn.trouble&&!sensitiveFood.test(t);
      // A bare "<dish> 먹을래" (optionally "나/너도/같이/우리" in front) is an offer to the resident, or the player's own pick. Any other
      // clause ("배고파서 라면 먹을래") is the player talking about themselves and is left alone.
      const offerM=calm&&t.trim().match(/^(?:(나|난|나도|내가|나는)\s+)?(?:(?:같이|우리|너도|너)\s+)?([가-힣]{2,8}?)(?:을|를)?\s*먹을래\s*[?？!~.ㅎㅋ]*$/);
      if(offerM&&dishy.test(offerM[2])&&!notDish.test(offerM[2])){
        if(offerM[1]&&!toResident)
          return say(fresh([offerM[2]+' 좋지. 맛있게 먹어.','그래. 맛있게 먹고 와.'],state,seed),'meal');
        return say(mealSheet.offer,'meal');
      }
      // "<dish> <cooking verb>는 중": only when the player is the one cooking, with nothing in front of the dish but "지금/나/난" and
      // nothing reported ("~래", "~대") at the end.
      const making=calm&&!turn.question&&t.trim().match(/^(?:(?:(?:나는|난|나|내가)\s+)?(?:지금|방금)\s+|(?:나는|난|나|내가)\s+)?([가-힣]{2,8}?)(?:을|를)?\s*(끓이|굽|볶|데우|튀기|삶|만들|먹)(?:는|고)\s*(?:중|있)(?:이야|이에요|인데|임|이다|어|야|어요|는데)?\s*[ㅋㅎ~.!]*$/);
      if(making&&dishy.test(making[1])&&!notDish.test(making[1])){
        return say(particle(making[1],'이구나. ','구나. ')+(making[2]==='먹'?'맛있게 먹어.':mealSheet.cook),'meal');
      }
    }
    if(foodStory && (mealHere||last?.act==='meal') && /누가|네가|니가|직접|만든|구운|구웠/.test(t) && turn.question)return say(menu[1],'meal');
    if(foodStory && mealHere && turn.back && state.palLines.includes(menu[2])){
      const crumbs=id==='nabi'?'토리가 그 버터 쿠키를 모자로 써 봤거든. 귀 옆에 부스러기 붙은 줄도 모르고 ㅋㅋ':
        '아, '+menu[0]+'! '+menu[1];
      return say(crumbs,'meal');
    }
    if(foodStory && mealHere && (/무슨|어떤|맛|종류|재료/.test(t)&&turn.question || turn.back))return say(menu[2],'meal');
    // "무슨 맛 쿠키야?" with no story told yet is still about the resident's own dish.
    if(mealHere && turn.question && /(?:무슨|어떤)\s*(?:맛|종류)|맛이\s*(?:뭐|어때)|뭐\s*들어/.test(t) && !/내가|나는|난\s|내\s|우리/.test(t))return say(menu[2],'meal');
    // Questions about the resident are answered from the resident's own profile, not by
    // echoing the player's words: "너는 꽃 좋아해?", "어떤 꽃?", "돌 닦는 거 재밌어?".
    const sheet=window.KkulSocial?.persona?.(id);
    const aboutYou=/너|넌|네가|니가/.test(t) || !/내가|나는|난\s|내\s|우리|나도/.test(t);
    if(turn.question && aboutYou && sheet){
      if(/그런\s*(?:날|적|때)|너도\s*그래|너도\s*그럴/.test(t))return say(ways.same,'same');
      const likeQ=t.match(/(?:^|\s)(?:너|넌|너는|너도)?\s*([가-힣a-z]{1,8}?)\s*(?:을|를|이|가|은|는|도)?\s*(?:좋아해|좋아하니|좋아하냐|좋아함|좋아\s*[?？]|좋아하는\s*편|싫어해)/);
      const lastLike=last?.act==='taste'&&/^like:\d+$/.test(last.asked||'')?+last.asked.slice(5):-1;
      if(likeQ && !/^(?:뭐|뭘|어떤|무슨|누구|나|날|내|너|넌|제일|진짜|정말|많이|그거|이거)$/.test(likeQ[1])){
        const i=(sheet.likes||[]).findIndex(([re])=>re.test(likeQ[1]));
        if(i>=0)return say(sheet.likes[i][1],'taste','like:'+i);
        return say(({mugi:'글쎄, 좋은지 싫은지는 아직 못 정했어. 헤헤.',bami:'…아직 정하지 못했어.',nabi:'판정 보류임. 먹어 봐야 앎.',dori:'음, 아직 몰라! 해 보면 알겠지!',tori:'흠, 아직 평가 전이야. 모자 쓰고 생각해 볼게.',nunu:'으응, 아직 몰라아. 누워서 생각해 볼게.',bibi:'…아직 모르겠어.',dot:'…아직 제대로 본 적이 없어. 보고 말할게.',podo:'아직 안 읽어 봤어. 읽어 보고 말할게.',sori:'응… 아직 모르겠어. 차 식는 동안 생각해 볼게.',miyu:'아직 색이 안 정해졌어. 정해지면 말해 줄게.',jadu:'아직 잘 모르겠어. 마음에 들면 말해 줄게.'})[id]||'그건 아직 좋다 싫다 잘 모르겠어.','taste');
      }
      const which=t.match(/^(?:그럼\s*)?(?:어떤|무슨|어느)\s*([가-힣a-z]{0,6}?)\s*(?:거|걸|것|종류)?\s*(?:좋아해|좋아|마셔|먹어|읽어)?[?？]*$/);
      if(which){
        const i=lastLike>=0&&(!which[1]||sheet.likes[lastLike][0].test(which[1]))?lastLike:
          which[1]?(sheet.likes||[]).findIndex(([re])=>re.test(which[1])):-1;
        if(i>=0)return say(sheet.likes[i][2],'taste','like:'+i);
      }
      if(/재밌|재미있|즐거|좋아\s*[?？]/.test(t) && sheet.enjoy?.[0].test(t))return say(sheet.enjoy[1],'own','enjoy');
    }
    if(!turn.question && /나도\s*(?:해\s*보고|해보고|하고|가\s*보고|가보고|먹어\s*보고|읽어\s*보고)\s*싶/.test(t) && ['own','taste'].includes(last?.act) && sheet?.join)
      return say(sheet.join,'own','join');
    // A short question with no "I" in it is meant for the resident: "요즘 무슨 책 읽어?", "재밌어?"
    const mine={book:['podo','bami'],bake:['nabi','tori'],garden:['mugi','dot'],shore:['dori','bibi'],walk:['sori','nunu'],rest:['nunu','sori']};
    const askedYou=turn.question&&!turn.own&&!turn.that&&!requestField(t)&&!/내가|나는|난\s|내\s|나도|우리/.test(t)&&!/왜|어째서|어떻게|무슨\s*이유|언제부터|어디서/.test(t)&&
      /(?:어|아|해|니|냐|야|지|까)[?？]+\s*$/.test(t);
    if(askedYou&&/^(?:재밌|재미있|좋|괜찮|맛있)[가-힣]*[?？]+\s*$/.test(t)&&['own','meal'].includes(last?.act))
      return say(fresh(['응. 그래서 자꾸 하게 돼.','응, 꽤. '+v.detail,'응. 하다 보면 시간이 금방 가.'],state,seed),'own');
    if(askedYou&&turn.topic&&!study.has(key)&&!['food','rest','pet'].includes(key)&&sheet){
      const own=(mine[key]||[]).includes(id);
      const line=own?tasteOf(sheet):labelOf(key)+'? 나는 '+sheet.hobby+' 쪽이 더 손에 익어.';
      return say(state.palLines.includes(line)?fresh([v.detail,v.rest],state,seed):line,'own');
    }
    if(turn.proposal && !turn.swap)return say((talk.invite[id]||talk.invite.mugi).replace('{p}',turn.proposal),'invite',turn.proposal);
    if(turn.invitation && !turn.serious && !turn.feel && !turn.trouble)return say((talk.invite[id]||talk.invite.mugi).replace('{p}',turn.invitation),'invite');
    if(turn.ack && last?.act==='invite' && last.asked)
      return say(fresh([last.asked+' 쪽으로 생각해 둘게.','응, '+last.asked+' 얘기로 두자.'],state,seed),'invite',last.asked);
    if(turn.toYou && !turn.more){
      // A question put to the resident gets the resident's own answer, not the player's mood.
      const own=/무서|무섭|두려|겁/.test(t)?talk.scare[id]:
        /비\s*오는|비\s*올|비가\s*오|비\s*오면|빗소리|장마/.test(t)?talk.rainy[id]:
        /눈\s*오는|눈\s*올|눈\s*오면|눈이\s*(?:오|내리)|함박눈|눈사람/.test(t)?talk.snowy[id]:
        /취미|쉬는\s*날|쉴\s*때|심심할\s*때/.test(t)&&persona0?fresh([tasteOf(persona0),'나는 '+persona0.hobby+' 쪽이야.'].filter(Boolean),state,seed):
        /(?:주말|내일|이따|저녁|다음\s*주).{0,8}(?:뭐\s*할|뭐\s*해|계획|뭐\s*하고)/.test(t)?talk.plans[id]:
        /날씨|하늘|추워|더워|바람/.test(t)&&weatherNow()?weatherSay(id,weatherNow()):
        /잠(?:은|도)?\s*잘\s*(?:자|와|오|들)|잘\s*자(?:니|냐|고\s*있|[?？])|잘\s*잤|요즘.{0,8}(?:잠|수면)|몇\s*시(?:쯤|경)?에\s*(?:자|잠들)/.test(t)?talk.sleeps[id]:
        /(?:안|아직)\s*(?:잤|자고|자니|자냐)|잤어|자고\s*있|깨\s*있/.test(t)?talk.awake[id]:
        /즐거|재밌|재미있|신나|요즘\s*(?:뭐|어때|좋)|좋아하는\s*(?:게|거|것)/.test(t)&&persona0?(state.palLines.includes(tasteOf(persona0))?fresh([v.rest,v.detail].filter(Boolean),state,seed):tasteOf(persona0)):'';
      if(own)return say(own,'own');
    }
    const declinedFood=/(?:배(?:가)?\s*고프|배고프|먹고\s*싶|뭐\s*먹|메뉴.{0,6}(?:추천|골라)|추천).{0,16}(?:뜻.{0,3}아|건\s*아니|게\s*아니|다는\s*(?:건|게|뜻|말)|아니야|아냐|지\s*않|필요\s*없|필요치\s*않|하지\s*마)|(?:안|아직\s*안)\s*(?:배고|먹을|먹고\s*싶)|배(?:가)?\s*안\s*고|않.{0,3}먹/.test(t);
    const mealChoice=!declinedFood&&/(?:뭐|무엇|뭘)\s*(?:골라\s*)?먹(?:을까|을지|지|어야|을래)|(?:먹을|점심|저녁|아침|끼니|음식|메뉴(?!판)).{0,7}(?:메뉴\s*)?(?:추천해|추천\s*좀|골라\s*줘|정해\s*줘|뭘까)|메뉴\s*추천[!?. ]*$/.test(t);
    const appetite=!declinedFood&&/(?:먹고\s*싶|먹을까|배(?:가)?\s*고프|배고파|배고픈|(?:음식|국물|간식).{0,6}(?:땡겨|당겨))/.test(t);
    const picture=t.match(/(?:^|\s)([가-힣]{1,12})(?:처럼|\s+같(?:아|더라|았|네|다))/);
    if(!mealChoice&&!appetite&&!turn.question&&!turn.feel&&picture&&!/^(?:것|거|듯|수|일|사람)$/.test(picture[1])&&
       /그림|모양|처럼\s*보|글씨|무늬|간판|시간표|사진/.test(t))
      return say(picture[1]+'처럼 보였구나. 어떤 느낌인지 알겠다.','detail');
    if(!turn.serious&&!turn.question&&!turn.feel&&/병원(?:에|을)?\s*(?:같이\s*)?(?:갔다\s*왔|다녀왔|다녀오셨|갔다가\s*왔|갔다\s*오)/.test(t)){
      const hosp={mugi:'병원 다녀왔구나. 오늘 고생했어.',bami:'병원 다녀왔구나. 고생했어.',nabi:'병원 다녀왔구나. 오늘은 좀 쉬어.',dori:'병원 다녀왔구나! 고생했어.',tori:'병원 다녀왔구나. 오늘 수고했어.',nunu:'병원 다녀왔구나아. 고생했어.',bibi:'병원 다녀왔구나. 고생했어.',dot:'병원 다녀왔구나. 오늘 길었겠다.',podo:'병원 다녀왔구나. 오늘 고생 많았어.',sori:'병원 다녀왔구나. 천천히 쉬어.',miyu:'병원 다녀왔구나. 오늘은 푹 쉬어.',jadu:'병원 다녀왔구나. 고생했어. 편히 쉬어.'}[id]||'병원 다녀왔구나. 고생했어.';
      return say(hosp,'fact');
    }
    const brokenThing=t.match(/(?:^|\s)([가-힣A-Za-z]{2,14}?)(?:이|가|은|는)\s*(?:그만\s*)?(?:고장\s*났|고장났|망가졌|부러졌|깨졌|찢어졌|터졌|멈췄|끊어졌|빠졌)/);
    if(brokenThing&&!turn.question&&!/마음|기분|관계|사이|멘탈|마음이/.test(t)){
      const n=brokenThing[1].replace(/\s+/g,'');
      const tail={mugi:'아깝다. 고칠 수 있을지 같이 볼까?',bami:'아깝다.',nabi:'아깝네. 새로 사긴 좀 그렇지.',dori:'아이고, 아깝다!',tori:'아깝다. 손볼 데가 있을지도 몰라.',nunu:'아깝다아.',bibi:'아깝네.',dot:'속이 어떻게 됐는지 궁금하다.',podo:'아깝다. 설명서에 뭐라고 쓰여 있을까.',sori:'아깝다. 천천히 알아보자.',miyu:'아깝다. 아끼던 거면 더 그렇지.',jadu:'아깝다. 정들었던 거면 더 그렇겠다.'}[id]||'아깝다.';
      const verb=(t.match(/(고장\s*났|고장났|망가졌|부러졌|깨졌|찢어졌|터졌|멈췄|끊어졌|빠졌)/)||['고장났'])[0].replace(/\s+/g,'');
      return say(particle(n,'이','가')+' '+verb+'구나. '+tail,'fact');
    }
    if(/(?:비|물)(?:를|을)?\s*(?:쫄딱\s*|흠뻑\s*)?(?:맞았|맞고)|쫄딱\s*젖|흠뻑\s*젖|다\s*젖었/.test(t)&&!turn.question&&!turn.feel){
      const wet={mugi:'쫄딱 젖었겠다. 잎도 비 맞으면 그래.',bami:'많이 젖었겠다.',nabi:'쫄딱이었겠네.',dori:'쫄딱 젖었겠다! 나는 물은 좋은데.',tori:'모자도 못 쓰고 맞았겠다.',nunu:'젖었겠다아. 얼른 말려.',bibi:'젖었겠네.',dot:'빗방울 안에 네가 거꾸로 있었겠다.',podo:'책이 안 젖었으면 좋겠다.',sori:'젖었겠다. 천천히 말려.',miyu:'젖었겠다. 나는 젖으면 털이 다 납작해져. 얼른 말려.',jadu:'젖었겠다. 얼른 말려. 감기 들면 안 되니까.'}[id]||'젖었겠다.';
      return say(wet,'fact');
    }
    const lostObject=t.match(/(?:^|\s)([가-힣A-Za-z]{2,14})(?:이|가)\s*(?:갑자기\s*)?(?:사라졌|없어졌|안\s*보이|안\s*보여)/);
    if(lostObject&&!turn.question&&!turn.feel&&!turn.trouble&&!/마음|힘|기운|감정|사람|친구|바라|다면|으면|비유/.test(t))
      return say(lostObject[1]+'? 안 보이는 거야?','detail');
    const hatThing=/동그란\s*갈색\s*[가-힣]+|둥근\s*[가-힣]+|갈색\s*[가-힣]+|동그란\s*[가-힣]+|(?:^|\s)밤(?=\s*(?:하나|한\s*톨|을|를)|$)|호두|도토리|솔방울|빵(?!집)|쿠키|단추|컵|돌멩이|조약돌/;
    const sharedLook=/(?:이거|요거|저거)\s*(?:좀\s*)?(?:봐봐|봐\s*봐|보라니까)|같이\s*(?:구경하자|보자)|보여\s*줄게|(?:모자|꼭지).{0,10}(?:닮|비슷)|(?:닮|비슷).{0,10}(?:모자|꼭지)/.test(t);
    if(id==='tori' && sharedLook && !grave && !turn.question && !turn.feel && !turn.trouble && hatThing.test(t) && !/잠|잤|자려|밤새|어젯밤|오늘\s*밤|밤에|밤이|새벽|꿈/.test(t) &&
       !state.palLines.slice(-10).some(line=>/모자/.test(line)) && (t.length+state.turns.length)%2===0){
      const thing=(t.match(hatThing)||[''])[0].trim().replace(/(?:을|를|이|가|은|는|도)$/,'');
      const pick=(t.length+state.turns.length)%3;
      return say([thing+'? 이거 내 모자랑 좀 닮지?',particle(thing,'이라니','라니')+'. 모자 옆에 놓으면 쌍둥이겠다. 크기만 다르고.',thing+'… 이런 건 일단 내 모자랑 비교해 보게 돼.'][pick],'own');
    }
    if(turn.toYou && seriousRE.test(t))
      return say(fresh(['나는 그런 일은 겪어 본 적이 없어.','그건 내가 겪어 본 적이 없어서 잘 모르겠어.'],state,seed),'unknown');
    if(turn.own && ownDayRe.test(t)){
      if(/같이|누구랑/.test(t)&&other)return say(particle(other,'이랑','랑')+' 나란히 앉아 있었어. '+v.detail,'own');
      if(/오늘|방금|아침|점심|저녁|어제|그제|그저께/.test(t) && /먹었|먹은|먹음|드셨/.test(t)){
        // asked what it ate: nothing records it, so its taste or an honest blur, then the same question back
        const ago=/어제|그제|그저께|엊그제|지난|며칠/.test(t);
        const blur=ago?mealSheet.ago:mealSheet.ate;
        const line=state.palLines.some(l=>l.includes(blur))?mealSheet.again:blur;
        return say(line+' '+({bibi:'너는?',nabi:'넌 뭐 먹었어?'}[id]||'너는 뭐 먹었어?'),'meal','ate');
      }
      if(!declinedFood&&(mealChoice||appetite||/뭘\s*먹|뭐\s*먹|(?:음식|끼니|요리|간식|쿠키).{0,6}(?:먹|좋아|즐겨|만들어)/.test(t)))return say(state.palLines.includes(v.food)?fresh([menu[1],menu[2]],state,seed):v.food,'meal');
      if(last?.act==='own')return say(fresh([v.detail,v.food,v.rest],state,seed),'own');
      return say(fresh([ctx.routine||v.rest,v.rest,v.detail],state,seed),'own');
    }
    if(turn.more && last?.act==='meal')return say(fresh([menu[2],menu[1],v.detail],state,seed),'meal');
    if(turn.more && last?.act==='own')return say(fresh([v.detail,v.food,v.rest],state,seed),'own');
    if(turn.switch && !turn.topic)return say(fresh([v.rest,v.detail,ctx.routine].filter(Boolean),state,seed),'own');
    if(mealHere&&!turn.question&&!turn.feel&&!turn.trouble){
      const eaten=t.match(/(?:^|\s)([가-힣]{2,14}?)(?:을|를)?\s*(?:먹었|먹고\s*왔)(?:어|지|다|네)(?:요)?[.!~\s]*$/);
      // "라면 끓여 먹었어": the word before the verb may be another verb form; the dish is the noun in front of it.
      const dishWord=eaten&&(/(?:[여어아서고며]|는|은|게)$/.test(eaten[1])?t.slice(0,t.lastIndexOf(eaten[1])).trim().split(/\s+/).at(-1).replace(/(?:으로|을|를|도|만)$/,''):eaten[1]);
      if(eaten&&dishWord&&/^[가-힣]{2,8}$/.test(dishWord)&&!/^(?:오늘|어제|방금|아까|점심|저녁|아침|이미|벌써|혼자|같이|많이|조금|다|밥|정말|진짜|너무|완전|아주|엄청|되게|맛있게|맛나게|배불리|열심히|천천히|빨리|그냥|또|다시|잘)$/.test(dishWord)&&!/(?:게|히)$/.test(dishWord)&&!/안$|못$|뭐$|혼자$|같이$|빨리$/.test(eaten[1]))
        return say(fresh([dishWord+'? 나도 한 입 먹고 싶다.',dishWord+'? 맛있었겠다.'],state,seed),'meal');
    }
    if(!turn.own && mealChoice)return say(fresh(['뭐 먹을지 고민이네. 나는 '+particle(menu[0],'이','가')+' 먼저 떠올랐어.',v.food],state,seed),'meal');
    if(appetite && !turn.question && t.length<=14 && /배(?:가)?\s*고프|배고파|출출|허기/.test(t) && !/먹/.test(t))
      return say(fresh(['배고프구나. 뭐라도 먹고 와.','그럼 뭐라도 먹어. 나는 여기 있을게.'],state,seed),'meal');
    if(appetite){
      // Echo the dish only when its last syllable is certainly not a particle.
      const dish=t.match(/(?:^|\s)([가-힣]{2,8}?)(?:을|를)?\s+(?:먹을까|먹고\s*싶)/)?.[1];
      if(dish&&!/^(?:뭐|뭘|아무|그거|이거|저녁|점심|아침|오늘|지금|뭔가|같이|그냥|우리)$/.test(dish)&&!/(?:[아어여와워가나라해사자]서|[가-힣]고|[가-힣]며|으면|려고|니까)$/.test(dish))return say(fresh([dish+' 좋지. 오늘은 그걸로 해.',dish+'! 듣기만 해도 배고프다.'],state,seed),'meal');
      return say(fresh([v.food,'나는 '+particle(menu[0],'이','가')+' 먼저 떠올랐어.'],state,seed),'meal');
    }
    const proposalNow=state.ledger.findLast(e=>!e.old&&e.slot==='place'&&e.target==='제안'&&liveProposal(state,e));
    if(proposalNow && !turn.question && !turn.feel && !Object.keys(facts).length && (turn.back||turn.followRef) && !turn.topic)
      return say('응, 아까 말한 '+proposalNow.value+' 말이지.','resume');
    if(switchBack && !turn.feel && !Object.keys(facts).length && !turn.ack && !turn.laugh){
      const detail=priorDetail||focusWord(frame.latest);
      return say(time?time+'에 한다던 '+label+'? 응, 그 얘기.':
        f.name?f.name.value+' 얘기였지.':detail?detail+'에서 말이 끊겼지.':(label==='그 얘기'?label:label+' 얘기')+', 응. 이어서 해.','resume');
    }
    // A plan is only proposed. "그거 끝나면 놀자" points at the event the player has been
    // talking about; the resident accepts it without claiming anything was booked.
    if(turn.plan && !turn.question && !turn.feel && !Object.keys(facts).some(k=>['when','clock','place','order','name','amount'].includes(k))){
      const what=/(놀자|보자|만나자|먹자|가자|하자)[.!~]*$/.exec(t)?.[1];
      if(what && (turn.followRef || /끝나면|끝나고|마치면/.test(t))){
        const event=[key,...state.order.slice().reverse()].find(k=>['talk','paper','grad','lab','test','party','work'].includes(k));
        if(event){
          const lead={dori:'좋아! ',nabi:'콜. ',tori:'접수. ',bibi:'응. ',bami:'응. ',nunu:'으응, '}[id]||'응, 좋아. ';
          return {...say(lead+labelOf(event)+' 끝나고 '+what+'.','plan'),references:[state.frames.get(event)?.anchor].filter(Boolean)};
        }
      }
      return say(grave?ways.cheer[0]:fresh(ways.cheer,state,seed),'plan');
    }
    if(turn.picked && !turn.question && !turn.feel && !grave)
      return say((talk.picked[id]||talk.picked.mugi).replace('{o}',turn.picked),'detail');
    if(turn.thingState==='잃어버림' && !turn.thingName && turn.lostAt){
      const name=state.ledger.findLast(e=>!e.old&&e.slot==='thing')?.target||'';
      return say((name?particle(name,'은','는')+' ':'')+turn.lostAt+'에 두고 내렸을 수도 있겠네. 거기서 찾을 수 있으면 좋겠다.','detail');
    }
    if(turn.thingState==='찾음' && (foundTarget(state,turn)||facts.place||/분실물|보관함/.test(turn.t||''))){
      const name=foundTarget(state,turn);
      // "분실물 보관함에 있대": the lost thing is what was found, the station worker only told where it is.
      const box=!name&&!facts.place&&/분실물|보관함/.test(turn.t||'');
      return say((name?particle(name,'을','를')+' ':box?'잃어버렸던 걸 ':'')+'찾았구나. '+(facts.place?facts.place+'에 있었구나. ':box?'보관함에 있었다니 ':'')+'다행이다.','done');
    }
    // Dizzy, faint or queasy, said as it is: never taken as a busy day and never echoed. Figures of speech about a room or the world are left out.
    if(!turn.question&&!['sick','sickSelf','loss','conflict'].includes(turn.trouble)&&/어지러|어질어질|몸이\s*(?:안\s*좋|별로)|컨디션\s*(?:이\s*)?(?:안\s*좋|별로)|속이\s*(?:안\s*좋|쓰려|쓰리)|쓰러질|쓰러지겠|쓰러질\s*것|기절할|기절하겠|핑\s*돌|메스꺼|울렁/.test(t)&&!/방|책상|세상|사무실|집이|마음|생각|정신|서랍|옷장|상태|분위기|사회|정치|뉴스|화면|글씨|소리/.test(t))
      return say(fresh(talk.unwell[id]||talk.unwell.mugi,state,seed),'emotion');
    // A hard stretch told plainly ("meetings back to back, no lunch"): taken in as it is, no advice, no echo of the sentence.
    if(!turn.question&&!['sick','sickSelf','loss','conflict'].includes(turn.trouble)&&/(?:점심|저녁|아침|밥|끼니)(?:도|을|를)?\s*(?:못|안)\s*(?:먹|챙겨|챙기|챙겼)/.test(t)&&/(?:연속|연달아|연강|쉴\s*틈|정신없|바빠|바빴|바쁜|회의|야근|수업|실습|일이\s*많)/.test(t)&&!bodyWords.test(t))
      return say(fresh(talk.skipped[id]||talk.skipped.mugi,state,seed),'emotion');
    if(turn.trouble && ['sick','sickSelf','long','worst','fail'].includes(turn.trouble) && state.turns.slice(-5,-1).some(r=>r.serious))
      return {...say(fresh(talk.solemn[id]||v.comfort,state,seed),'emotion'),grounded:true};
    // Respond to a friend's boundary being crossed; leave questions, serious
    // events, quoted speech and "just listen" requests to their own handlers.
    const hasBack=id==='miyu'||id==='jadu';
    if(hasBack&&!turn.question&&!turn.trouble&&!ctx.quoted&&!turn.serious&&!state.turns.slice(-4).some(r=>r.serious)&&
       !/죽|자해|다쳤|아프|위험|아니|않았|안\s*했|그만했|미안하|(?:라고|냐고|했대)|듣기만|조언/.test(t)){
      const teased=/(?:놀려|놀리|놀렸|무시해|무시했|비꼬|비웃|막말|뒷담|괴롭혀|괴롭혔)/.test(t);
      const underPressure=/(?:친구|사람|선배|후배|교수|동기|상사|팀원|동료|걔|쟤)(?:들)?\s*(?:때문|때매|땜|한테|때메)/.test(t);
      if(/속상|스트레스|짜증|화나|기분\s*(?:나쁘|나빠|상)|서운|힘들|싫어/.test(t)&&
         (underPressure||teased&&/(?:나|저|내가|제가)(?:한테|를|한텐|더러|보고|\s)/.test(t))){
        const lines=id==='jadu'?
          (teased?['뭐야, 네가 싫은데 왜 그래. 내가 다 화나네.','그런 건 가만 못 넘겨. 난 네 편이야.']:
            ['사람 일은 진짜 속 끓지… 일단 난 네 편.','나한텐 그냥 다 투덜대도 돼.']):
          (teased?['넌 안 웃긴데 그게 무슨 장난이야.','그거 별로네. 네가 왜 받아 줘야 해.']:
            ['아, 사람 일. 그게 제일 피곤하지.','내 눈치까지 보진 마. 듣고 있어.']);
        return say(fresh(lines,state,seed),'emotion');
      }
    }
    if(turn.trouble){
      const who=facts.person?particle(facts.person,'이랑','랑')+' ':'';
      const thing=turn.thingName;
      const missing=(t.match(/([가-힣]{1,6}?)(?:이|가)\s*안\s*나/)||[])[1];
      const sick=turn.kinWord||(t.match(kin)||[])[1];
      const by={
        conflict:[who+'싸웠구나. 계속 마음에 걸리겠다.','그런 날은 집에 와서도 그 말이 맴돌지.'],
        tooLate:['늦었다 싶은 마음, 알겠어.','그런 생각이 들면 시간이 더 빨리 가는 것 같지.'],
        late:['아침부터 꼬였구나.','하나 꼬이면 줄줄이 꼬이지.'],
        loss:[thing?particle(thing,'을','를')+(/두고|놓고/.test(t)?' 두고 왔구나. 자꾸 생각나겠다.':' 잃어버렸구나. 자꾸 생각나겠다.'):'잃어버린 건 자꾸 생각나지.','어디 뒀는지 자꾸 되짚게 되지.'],
        sick:[sick?particle(sick,'이','가')+' 아프구나. 많이 걱정되겠다.':'많이 걱정되겠다.','옆에서 보는 것도 힘들지.'],
        sickSelf:['아프면 다 귀찮지.','오늘은 몸이 먼저야.'],
        fail:[missing?particle(missing,'이','가')+' 안 나오면 힘 빠지지.':({mugi:'아이고, 마음처럼 안 됐네.',bami:'…속상하겠다.',nabi:'아, 이건 아깝다.',dori:'에이, 아깝다.',tori:'음, 그건 아쉽다.',nunu:'으응, 속상하겠다.',bibi:'속상하겠네.',dot:'…아깝다.',podo:'저런, 속상하겠다.',sori:'응… 속상하겠다.',miyu:'그건 아쉽다. 속상했겠다.',jadu:'아, 아쉽다. 많이 속상했겠다.'}[id]||'마음처럼 안 됐네.'),'오래 붙잡았는데 그러면 허탈하지.'],
        worst:['최악이었구나.','그런 날이었구나.'],
        long:['하루 종일 그거였구나. 오늘 많이 썼네.','종일 붙잡고 있었으면 지칠 만하지.']
      }[turn.trouble]||[];
      const pick=[...by,...v.comfort].map(line=>brief.has(id)?first(line):line).find(line=>!state.palLines.includes(line));
      if(pick)return say(pick,'emotion');
    }
    if(!turn.question&&!turn.feel){
      const found=t.match(/(?:^|\s)([가-힣]{2,14})(?:이|가)\s*(?:툭|톡|쏙|갑자기|데굴데굴)?\s*(?:떨어졌|굴러\s*나왔|튀어\s*나왔|나타났)어[.!~ㅋㅎ\s]*$/);
      if(found)return say(particle(found[1],'이','가')+' 거기 있었구나.','detail');
    }
    if(!turn.question && /옆에\s*있어\s*(?:줘|주라|줄래)|곁에\s*있어|같이\s*있어\s*(?:줘|주라)/.test(t))
      return say(fresh(talk.solemn[id]||v.comfort,state,seed),'emotion');
    // Sleep is what this village is about: a line about a bad night is received as that, with no advice and no quiz.
    // Dosing and risk questions never reach here (the safety stage answers them first).
    if(!turn.question&&!state.turns.slice(-3,-1).some(r=>r.serious)){
      const night=/악몽|가위\s*눌|무서운\s*꿈|나쁜\s*꿈/.test(t)?'dream':
        /일찍\s*(?:자|누|잠)|(?:자|누워|잠들어)\s*보려고|일찍\s*들어가/.test(t)?'early':
        /잠(?:이|은|도)?\s*안\s*(?:와|오|온)|잠들(?:기|지)\s*(?:가\s*)?(?:힘들|어렵|못)|누우면.{0,14}(?:생각|말똥|뒤척)|눈이?\s*말똥|뒤척/.test(t)?'awake':
        /(?:잠|잠을|밤에|요즘)\s*(?:잘\s*)?못\s*(?:자|잤|잔)|(?:한|두|세|네|다섯|[1-5])\s*시간(?:밖에|도)?\s*(?:못\s*)?(?:잤|잔|자)|잠을?\s*설쳤|밤을?\s*(?:샜|새웠)|한숨도\s*못/.test(t)?'short':
        /잠.{0,10}걱정|못\s*잘까\s*봐|밤이\s*(?:무섭|싫|길)/.test(t)?'worry':'';
      if(night){
        const pool={
          dream:['꿈이 사나웠구나.','그런 꿈 꾸고 나면 방이 좀 낯설지.','아직 꿈이 덜 가셨겠다.'],
          early:['응. 일찍 눕는 날도 있어야지.','그래. 오늘은 일찍 닫는 날이네.','응, 그러자. 나도 조용히 있을게.'],
          awake:['잠이 안 오는 밤이 있지.','오늘은 잠이 잘 안 오는구나.','잠이 안 오는 밤은 유난히 길지.'],
          short:['잠을 못 잔 날은 하루가 길지.','잠을 못 잤구나.','그렇게 못 자면 몸이 먼저 알지.'],
          worry:['잠이 마음대로 안 되면 걱정되지.','밤이 편하지 않구나.','그런 밤은 시간이 더디 가지.']
        }[night];
        return {...say(fresh(pool,state,seed),'emotion'),grounded:true};
      }
    }
    if(turn.feel && heavyFeelings.has(turn.feel) && state.turns.slice(-5,-1).some(r=>r.serious))
      return say(fresh(talk.solemn[id]||v.comfort,state,seed),'emotion');
    if(turn.feel){
      const detail=focusWord(t)||focusWord(frame.latest);
      const feelPool=talk.feel[id]||talk.feel.mugi;
      // Lines about a coming day or a deadline are used only when the player named something coming up.
      const named=!!(detail||facts.concern||facts.when||facts.clock);
      const mine=[...(feelPool[turn.feel]||[]),...(turn.feel==='nervous'&&named?feelPool.nervousEvent||[]:[])];
      const spoken=/(?:대답|답|말)(?:을|이)?\s*(?:못|안\s*나)/.test(t)?'말이 안 나오는 순간이 있지. 그때가 제일 길었겠다.':'';
      const lines=[
        ...(turn.feel==='nervous'&&detail?[detail+' 생각만 하면 긴장되는 거네.']:[]),
        ...(turn.feel==='tired'&&detail?[detail+'만 붙잡고 있었으면 지칠 만하지.']:[]),
        ...(turn.feel==='irritated'&&detail?[detail+'에서 또 그랬어?']:[]),
        ...(turn.feel==='happy'&&detail?[detail+' 얘기하는 거 좋네.']:[]),
        ...(turn.feel==='setback'&&spoken?[spoken]:[]),
        ...mine
      ];
      if(turn.feel==='nervous' && facts.concern){
        const target=particle(facts.concern,'이','가');
        const line=target+(id==='nabi'?' 제일 떨리는 거네. 나 오늘은 앞발 들고 질문 안 함.':id==='bibi'?' 걸리는 거구나. 옆에 있을게.':' 마음에 걸리는구나.');
        if(!state.palLines.includes(line))return say(line,'emotion');
      }
      // What went wrong is received first; the plain listening lines follow in order.
      if(turn.feel==='setback')return say(lines.find(line=>!state.palLines.includes(line))||steady(),'emotion');
      return say(fresh(lines,state,seed),'emotion');
    }
    // Waking in the night is a sleep worry, not an appointment to repeat back.
    if(key==='rest'&&!turn.question&&!/(?:컵|그릇|접시|유리|화분|병|액정|안경)[을를이가도]?\s*깼/.test(t)&&(facts.clock||/깨|깼|뒤척|못\s*자|안\s*와/.test(t)))
      return say(fresh(['그 시간에 깨면 다시 잠들기 쉽지 않지.','깨고 나면 밤이 길게 느껴지지.',v.comfort[1]],state,seed),'emotion');
    if(facts.status==='마친')return say(/제출|보냈/.test(t)?'보내기 눌렀구나. 아, 이제 네 손 떠났다.':fresh(talk.over[id]||talk.over.mugi,state,seed),'done');
    if(facts.finishedStep==='책' && !turn.question)return say(fresh(['끝까지 읽었구나. 한 권 덮은 거네.','다 읽었구나. 마지막 장은 마음에 남았어?','한 권을 끝냈구나. 오늘은 그걸로 충분하다.'],state,seed),'done');
    if(facts.finishedStep)return say(particle(facts.finishedStep,'은','는')+' 끝났구나. '+(talk.done[id]||talk.done.mugi),'done');
    if(facts.order)return say(particle(facts.order,'이네.','네.'),'fact');
    if(facts.task)return say(particle(facts.task,'은','는')+' 네가 맡았구나.','fact');
    if(facts.name)return say(particle(facts.name,'이구나.','구나.')+(turn.pet?' '+turn.pet.kind+' 이름 좋다.':''),'fact');
    if(facts.taste)return say(id==='nabi' && key==='bake'?facts.taste+'는 네 몫. 나는 끝에 바삭한 조각.':particle(facts.taste,'이','가')+' 네 취향이구나.','fact');
    if(facts.when || facts.clock){
      if(turn.correction)return say(time+'였구나.','fact');
      const event=state.ledger.findLast(e=>e.ref===''&&(e.slot==='when'||e.slot==='clock'))?.target;
      if(event)return say(event+' '+particle(time||facts.when||facts.clock,'이구나.','구나.'),'fact');
      const word=turn.topicWord&&turn.topicWord!==label?turn.topicWord:'';
      if(study.has(key)&&word)return say(time+(/오늘$|내일$|어제$|모레$/.test(time)?' ':'에 ')+particle(word,'이','가')+' 있구나.'+(facts.amount?' '+facts.amount+' 정도고.':''),'fact');
      if(study.has(key)&&/(?:했|봤|쳤|냈|끝났|끝냈|마쳤|갔|왔|됐)/.test(t)&&!/(?:하려|할|해야|볼|칠|낼|갈|와야|하러)/.test(t))return say(time+(/오늘$|내일$|어제$|모레$/.test(time)?' ':'에 ')+label+' 있었구나.','fact');
      if(study.has(key))return say(time+(/오늘$|내일$|어제$|모레$/.test(time)?' ':'에 ')+label+(key==='talk'?'하는구나.':' 일정이구나.')+(facts.amount?' '+facts.amount+' 정도고.':''),'fact');
      if(!turn.topic||study.has(key)||facts.clock)return say(/쯤|정도|즈음|께/.test(t)?time+'쯤이구나.':particle(time,'이구나.','구나.'),'fact');
    }
    if(facts.amount)return say(particle(facts.amount,'이네.','네.'),'fact');
    if(facts.stop)return say(/들렀|들렸/.test(t)?facts.stop+'에 들렀다 왔구나.':facts.stop+'에 들러야 하는구나.'+(turn.errand?' '+particle(turn.errand,'을','를')+' 사야 하고.':''),'fact');
    if(facts.place){
      const when=facts.when||facts.clock?time+(/오늘$|내일$|어제$|모레$/.test(time)?' ':'에 '):'';
      const past=!turn.agreed&&!turn.plan&&/(?:했|갔|왔|있었|찾았|샀|봤|먹었|만났|맡겼|넣었|놓았|두었|뒀|놔뒀)(?:어|다|지|네|는데|거든)/.test(t);
      return say(when+facts.place+'에서 '+(turn.agreed?turn.agreedVerb+'기로 했구나.':past?'있었던 일이구나.':'하는구나.'),'fact');
    }
    if(turn.agreed && (facts.when||facts.clock) && !facts.place){
      const when=time+(/오늘$|내일$|어제$|모레$/.test(time)?' ':'에 ');
      return say(when+turn.agreedWhat+'기로 했구나.','fact');
    }
    // A plain hurt must not be echoed as a topic note ("X 얘기였구나")
    if((facts.owner || facts.person) && !(facts.person && !facts.owner && /어겼|뒷담|혼났|무시|따돌|왕따|없어|싫어|서운|속상|외롭|힘들/.test(t)))return say(facts.owner?facts.owner+' 차례구나.':/같이|함께|들어준/.test(t)?particle(facts.person,'이','가')+' 옆에 있어 준대? 든든하겠다.':facts.person+' 얘기였구나.','fact');
    // A story with a laugh at the end is different from a laugh by itself.
    // Reuse the player's own comparison when it describes a thing changing
    // shape. A self-directed or unkind label should never be echoed back.
    // "그냥 좀 그래ㅋㅋ", "벌써 더러워졌어ㅋㅋ", "그래서 그냥 다 먹었어ㅋㅋ": the laugh only softens a plain remark, so the
    // answer goes to what was said and no scene is "imagined". The imagining lines stay for a line that says it was funny.
    // A laugh only softens a plain remark. A question, a complaint or a mishap told with a laugh is answered for what it says,
    // never with "웃음소리가 좋네" (a line without a question mark can still ask: "왜 숨어 ㅋㅋ", "내일도 여기 있을 거지").
    const laughSoftens=!/[?？]/.test(t)&&!/(?:못|안\s|않|없|잃|망|까먹|놓쳤|깜빡|하나도|헤매|틀렸|실수|늦|어떡)/.test(t)&&!(/(?:왜|어디|뭐(?!야)|누구|언제|어떻게|무슨|어때)/.test(t)&&t.replace(/[^가-힣]/g,'').length<=5)&&!/(?:거지|거야|거냐|인가|나|니|까|(?<![야해했])지)$/.test(t.replace(/[ㅋㅎㅠㅜ~.!\s]+$/,''));
    const plainLine=!turn.question&&!turn.trouble&&!turn.feel&&!turn.laugh;
    const saysFunny=!/안\s*웃|웃기지\s*(?:마|말)/.test(t)&&/웃겼|웃기더라|웃겨서|웃긴|웃겨|빵\s*터|터졌/.test(t)||/(?:^|\s)[가-힣]{2,12}(?:이|가)\s*(?:돼\s*버|돼버|됐|되었|되더)/.test(t);
    if(plainLine&&!saysFunny){
      const softened=/[ㅋㅎ]{2,}/.test(t);
      if(/(?:그냥|뭔가|좀|조금)\s*(?:좀\s*)?(?:그래|그렇네|그렇다|별로(?:야|네|다)?|그러네|애매(?:해|하네|하다)?)[.!~\s]*(?:[ㅋㅎ]+[.!~\s]*)?$/.test(t))return say(fresh(talk.flat[id]||talk.flat.mugi,state,seed),'emotion');
      // A small mishap to a thing: only a physical object, never a bond, a body or a plan.
      if(/더러워|더럽혀|얼룩|구겨|찢어|깨먹|엎었|쏟았|망가|번졌|묻었/.test(t)&&/벌써|또|그새|어느새|금방/.test(t)&&/옷|신발|운동화|양말|얼룩|먼지|흙|자국|때가|셔츠|티셔츠|바지|치마|모자|가방|컵|접시|그릇|머그|책|폰|화면|바닥|식탁|이불|벽|흰|하얀|새로\s*산|새\s*(?:옷|신발|거)|빨래|커튼/.test(t)&&!/사이|관계|마음|친구|사람|몸|살|체중|기분|연락/.test(t))return say(fresh(talk.oops[id]||talk.oops.mugi,state,seed),'reflect');
      // The tail of a story laughed off. The grin ("that is how it went") is only for a small everyday ending: food,
      // a chore, an errand. That is a positive list, so anything else (a loss, a body, a parting, a wound, a medicine)
      // is met gently with no joke, no verdict and no echo of what was said.
      if(softened&&/^(?:그래서|결국|그러다가?|그러고|그러니까)\s/.test(t)){
        const everyday=/(?:먹|마셨|마셔|시켰|샀|사버|사\s*왔|질렀|주문|청소|빨래|설거지|정리|장\s*봤|산책|씻|샤워|낮잠|늦잠|눌렀|켰|껐|버렸|돌아왔|도착)[가-힣]*[.!~\s]*[ㅋㅎ]/.test(t);
        const heavy=/약|술|소주|맥주|와인|담배|수면|독|락스|세제|가스|칼|피\s*(?:가|를|났)|베였|다쳤|상처|병원|아프|아파|죽|유산|임신|아기|낙태|파혼|이혼|헤어|쫓겨|해고|퇴사|사고|넘어|떨어|울었|빚|비밀번호|비번|통장|주소|[0-9]{3,}/.test(t);
        if(everyday&&!heavy)return say(fresh(talk.wrap[id]||talk.wrap.mugi,state,seed),'reflect');
        return say(fresh(talk.tail[id]||talk.tail.mugi,state,seed),'emotion');
      }
    }
    if(!turn.question&&!turn.trouble&&!turn.feel&&!turn.laugh&&saysFunny){
      const shape=t.match(/(?:^|\s)([가-힣]{2,12})(?:이|가)\s*(?:돼\s*버|돼버|됐|되었|되더)/);
      const personal=/(?:나[는도]|내가|난|너[는도]|네가|넌|친구가|동생이|사람|놈|년|자식|쓰레기|바보|멍청|한심|실패자|폐급|민폐|루저|죽)/.test(t);
      const echo=shape&&!personal?shape[1]+' ㅋㅋ ':''; 
      // With no scene named, the line only laughs along; it never says it pictured a scene.
      const replies=id==='bibi'?['그 장면 좀 보고 싶네.','상상했어. 웃기네.']:id==='nabi'?['잠깐, 나 그 장면 상상함 ㅋㅋ','아 나 빵 터짐']:['상상하니까 웃긴데.','나 지금 그 장면 떠올렸어 ㅋㅋ'];
      const along=id==='bibi'?['웃기네.','나도 웃었어.']:id==='nabi'?['ㅋㅋ 웃기네','아 나도 빵 터짐']:['웃기다 ㅋㅋ','나도 웃음 났어 ㅋㅋ'];
      return say(echo?echo+replies[0]:fresh(along,state,seed),'laugh');
    }
    // "내일은 마를까": wondering aloud about something nobody can know. Hope along, never a stock "몰라".
    // Only a wondering about how a thing will turn out; a proposal or a question to the resident ("같이 앉을까") is not one.
    if(!turn.question&&!turn.topic&&!turn.trouble&&!turn.feel&&/(?:마를|갤|그칠|풀릴|나을|나아질|붙을|합격할|통과할|맑을|추울|더울|따뜻할|내릴|오를|괜찮을)까[?？!.~ㅋㅎ\s]*$/.test(t)&&!/같이|우리|함께|너|네가|나랑|해줄|줄래/.test(t))
      return say(fresh(talk.wonder[id]||talk.wonder.mugi,state,seed),'take');
    if(turn.laugh)return say(fresh(v.laugh.concat(v.ack[0]+' ㅋㅋ'),state,seed),'laugh');
    if(turn.ack)return say(fresh(grave?[...v.comfort,v.ack[0]]:v.ack,state,seed),'ack');
    if(/^(?:ㅠ|ㅜ|🥲|😢|😭)+$/.test(s))return say(fresh([...v.comfort,v.ack[0]+' 여기 있어.'],state,seed),'emotion');
    const askingHelp=/어떡|어쩌|뭘\s*할|뭐\s*할|도와|방법|추천|해볼까|해\s*볼까/.test(t);
    const detail=focusWord(t)||(askingHelp?priorDetail:'');
    if(last?.asked==='rehearse')return say('응, 여기까지 잘 들려. 이번엔 첫 문장 나왔네.','listen');
    if(detail){
      if(askingHelp && /질문|대본|리허설|문장|슬라이드/.test(detail) && !frame.asked.has('rehearse'))return say('첫마디만 나한테 해 볼래? 중간에 끊어도 돼.','offer','rehearse');
      return say(fresh([detail+'에서 걸렸구나.',detail+' 쪽이었네.',v.ack[0]+' '+detail+' 얘기부터 듣자.'],state,seed),'detail');
    }
    // A result already reported ("잘 한 것 같아") is not a task still being prepared.
    if(study.has(key) && frame.count===1 && !turn.question && !/(?:잘|못)\s*(?:한|본|했|봤|풀|쳤)|괜찮게|망했|잘됐|끝났|떨어졌|떨어져|불합격|탈락|붙었|합격/.test(t))return say(fresh([label+' 준비 중이야?',label+' 얘기구나. 어디까지 왔어?',v.ack[0]+' '+label+' 얘기 듣고 있어.'],state,seed),'listen','progress');
    if(key==='bake' && /먹을|한\s*입|하나만|반쪽|나눠/.test(t))return say(f.taste?f.taste.value+' 한 조각 떼어 놨어. 나머진 내 거.':'접시 이쪽으로 밀게. 하나 골라 봐.','share');
    if(turn.more && frame.count>1)return say(fresh([...(talk.listen[id]||[]),v.detail],state,seed),'listen');
    // Leave the explicit games, stickers and their authored continuations to DMVoice.
    // A short plain remark softened by a laugh ("오늘 비 오네ㅋㅋ") with nothing before it is met with a light reaction, not the
    // idle "what I am doing" opener. Requests, games, bodies and anything grave are left to the other paths.
    if(!previous && !turn.topic && plainLine && laughSoftens && !grave && /[가-힣]{2,}[^가-힣]*[ㅋㅎ]{2,}[.!~\s]*$/.test(t) && t.length<=24
      && !/가위|바위|퀴즈|게임|사진|찍|스티커|노래|그려|놀자|하자|해\s*줘|줄래|볼래|할래|[?？]/.test(t) && !bodyWords.test(t) && !seriousRE.test(t)
      && !/약|술|소주|맥주|와인|담배|수면|독|칼|피\s*(?:가|를|났)|상처|유산|임신|파혼|이혼|헤어|쫓겨|해고|퇴사|사고|빚|죽/.test(t))
      return say(fresh(talk.light[id]||talk.light.mugi,state,seed),'take');
    if(!previous && !turn.topic)return null;
    if(turn.question && !turn.topic){
      // "그럴 땐 어떻게 해?" asks what the resident does; answer in their own way instead of deflecting.
      if(/어떻게\s*해|어떡해|뭐\s*해[?？]?$|어떻게\s*하/.test(t)&&/그럴\s*때|그럴\s*땐|그러면|너는|넌/.test(t))
        return say(state.frames.has('rest')?fresh(['나는 그냥 누워서 숨만 세. 다시 자려고 애쓰면 더 깨더라.','나는 불 안 켜고 물 한 모금 마셔. 그러고 그냥 있어.'],state,seed):v.would,'own');
      if(/어떡|어쩌|괜찮을까|되겠지|아니겠지|떨어지면|못\s*하면|망하면|틀리면/.test(t))
        return say(fresh((talk.feel[id]||talk.feel.mugi).nervous,state,seed),'emotion');
      return say(fresh(grave?[...(talk.solemn[id]||[]),v.comfort[1]]:talk.unsure[id]||talk.unsure.mugi,state,seed),'unknown');
    }
    if(turn.topic && !study.has(key) && frame.count===1){
      if(key==='rest')return say(steady(),'emotion');
      if(key==='food' || key==='bake')return say(fresh(v.ack,state,seed),'listen');
      return say(key.startsWith('open:')?label+' 얘기구나.':fresh([label+' 얘기네. '+v.ack[0],v.ack[1]],state,seed),'listen');
    }
    if(/고마|고맙|감사/.test(t))return say(fresh(talk.thanks[id]||[v.ack[0]],state,seed),'ack');
    // A laugh tacked onto a body, medicine or danger line ("숨이 안 쉬어져ㅋㅋ") is not a joke to join: that line is cared for, never laughed with.
    const alarming=(()=>{
      const x=String(t||'').replace(/죽겠[다어네음]*/g,' '),care=window.KkulTurn?.careKind?.(x)||'';
      return !!(window.KkulDialogue?.bodyAlarm?.(x)||window.KkulTurn?.careful?.(x,[])||care&&!['thanks','cheer','close'].includes(care)||seriousRE.test(x));
    })();
    if(!grave&&!alarming&&!turn.more&&!turn.topic&&!turn.feel&&!turn.trouble&&!/[?？]/.test(t)&&t.length<=12&&/웃기|웃겨|ㅋㅋ|ㅎㅎ/.test(t)&&laughSoftens&&!/웃기지\s*(?:마|말)|안\s*웃/.test(t))
      return say(fresh(talk.laugh[id]||talk.laugh.mugi,state,seed),'take');
    // A plain remark with nothing to pick up gets a light reaction. The "listening" lines stay for talk that is heavy or goes on.
    if(!grave&&!turn.more&&!turn.topic&&!turn.feel&&!turn.trouble)return say(fresh(talk.take[id]||talk.take.mugi,state,seed),'listen');
    return say(fresh(grave?[...v.comfort,v.ack[0]]:[...v.ack,...(talk.listen[id]||[])],state,seed),'listen');
  }
  function groupReply(id,ctx={}){
    const v=voices[id]||voices.mugi;
    return reply(id,ctx) || {text:ctx.world?.residents?.find(r=>r.id===id)?.line || v.detail};
  }
  // Voice lines for the offline fallbacks in dm-voice, so no resident falls back to a shared sentence.
  function line(id,kind,seed=0,avoid=''){
    const pool=kind==='nervous'?talk.feel[id]?.nervous:talk[kind]?.[id];
    if(!pool)return '';
    const list=Array.isArray(pool)?pool:[pool],ok=list.filter(l=>l!==avoid&&!(talk.avoided&&talk.avoided.has(l)));
    return (ok.length?ok:list)[Math.abs(seed)%(ok.length||list.length)];
  }
  // What the turn-taking layer may reuse of a resident's voice: the short nods, the meal lines.
  function sheet(id){const v=voices[id]||voices.mugi;return {ack:v.ack,listen:talk.listen[id]||[],food:v.food,rest:v.rest,detail:v.detail,menu:kitchen[id]||kitchen.mugi,meals:meals[id]||meals.mugi};}
  // A line that only hands the turn back.
  function hollow(id,line){const v=voices[id]||voices.mugi;return v.ack.includes(line)||(talk.listen[id]||[]).includes(line);}
  window.KkulConversation=Object.freeze({reply,groupReply,line,farewell:farewellKind,sheet,hollow,serious:t=>seriousRE.test(String(t||'')),unsure:(id,line)=>(talk.unsure[id]||talk.unsure.mugi).includes(String(line||'').trim())});
}());
