/* Offline resident dialogue. Each little game has two real answers the resident can follow. */
(function () {
  'use strict';

  const voices = {
    mugi: {
      day:'창문에 토끼 한 마리가 앉아 있길래 인사했거든. 내 잎 그림자였어.',
      game:'이 잎 그림자 같이 봐 줄래? 토끼 같아, 여우 같아?',
      choices:[['토끼 같아', /토끼/, '그럼 귀가 좀 기네. 앗, 움직였더니 토끼가 인사한다!'],['여우 같아', /여우/, '여우라면 꼬리가 있어야지. 내 뿌리도 빛 쪽으로 쓱. 이제 어때?']],
      detail:'잎 두 장 사이로 햇빛이 새면 조그만 귀처럼 갈라져 보여.',
      favorite:'비 온 다음에 흙냄새 맡는 거. 잎 끝에 물 한 방울씩 달고 나오면 딱 좋아.',
      familiar:'나 오늘 화분들 사이에 가만 서 있었는데 도리가 나한테 물 줬어. 웃다가 들켰다.',
      close:'너한테는 말해도 되지? 누가 손 흔들어 주면 왼쪽 잎이 먼저 들려. 지금도 그래.',
      secret:'거울 앞에서 두 잎을 같이 흔드는 연습도 했거든. 널 보면 꼭 박자가 어긋나더라.',
      comfort:'나 지금 화분 옆에 털썩 앉았어. 여기서 네 얘기 들을게.',
      sticker:'내 잎 옆에 붙였어. 둘이 한 화분에서 자란 것 같네.',
      bye:'응, 내 잎도 오므릴 시간이다. 포근하게 쉬어.',
      emote:'🌱'
    },
    bami: {
      day:'베개 뒤에서 사각사각 소리가 났어. 귀를 쫑긋했는데 내 베갯잇이더라.',
      game:'…옆에 앉아도 돼. 사각사각 소리가 나는데, 종이일까 낙엽일까.',
      choices:[['종이 소리!', /종이/, '맞혔어. 편지지 모서리를 만지작거렸거든. 접힌 귀 한쪽 그려 놨어.'],['낙엽 소리!', /낙엽/, '나도 딱 그 소리라고 생각했어! 정답은 편지지. 낙엽은 좀 더 바삭해.']],
      detail:'접힌 내 귀로 들어도 종이는 사각, 낙엽은 바삭. 끝소리가 살짝 달라.',
      favorite:'이불 밖에서 들리는 작고 바삭한 소리. 귀를 한쪽만 내밀면 잘 들려.',
      familiar:'방금 베개를 불렀어. 내 접힌 귀가 그 위에 걸려 있었거든. 대답도 내가 했지.',
      close:'사실 내 접힌 귀 되게 아껴. 네 얘기 들을 땐 이쪽이 딱 편하거든.',
      secret:'남들 앞에선 곧게 펴 보는데 너랑 있으면 툭 접혀. 그게 원래 모양이야.',
      comfort:'귀 한쪽 네 쪽으로 돌렸어. 끊어 말해도 잘 들려.',
      sticker:'이거 붙이니까 편지지 귀퉁이가 딱 내 귀처럼 접혔어.',
      bye:'사각사각. 이건 내가 이불 덮는 소리야. 잘 쉬어.',
      emote:'🐰'
    },
    nabi: {
      day:'이불 위에 앞발 도장을 찍었는데 한쪽만 납작해. 오늘도 왼발에 힘을 너무 줬나 봐.',
      game:'오늘의 영업, 꾹꾹이 무료. 작은 앞발 하나, 큰 앞발 두 개. 줄 서.',
      choices:[['작은 앞발 하나', /작은|하나|한 ?개/, '꾸욱. 작은 도장은 살짝 삐뚤어져야 진짜야.'],['큰 앞발 두 개', /큰|두 ?개|둘/, '꾹, 꾹. 어, 발등까지 찍혔네. 이건 큰 도장 한정이야.']],
      detail:'앞발을 뗄 때 발끝이 마지막까지 남아서 이불에 콩알 무늬가 찍혀.',
      favorite:'햇볕 들던 자리가 막 그늘이 됐을 때. 이불 속엔 아직 온기가 남거든.',
      familiar:'이불 펴다가 동그랗게 눌린 데를 봤어. 어제의 내가 오늘의 나한테 남긴 자리야.',
      close:'내 앞발 양말, 자세히 보면 길이가 달라. 응, 네가 보는 건 괜찮아. 쓱.',
      secret:'짧은 쪽은 잘 때 코에 대. 그래서 그쪽만 유난히 따뜻해.',
      comfort:'오늘은 꾹꾹이 잠깐 멈출게. 옆에서 가만 듣는 것도 잘해.',
      sticker:'앞발로 톡 찍으려다가 화면을 꾹 눌렀어. 마음에 든다는 뜻이야.',
      bye:'나는 이불 귀퉁이로 갈게. 발끝 닿으면 그거 나야.',
      emote:'🐾'
    },
    dori: {
      day:'파란 손수건에 빵 부스러기 하나가 남았어. 펼쳐 보니까 조그만 바다에 섬 하나야.',
      game:'나 먼저 접는 중이야! 배로 갈까 베개로 갈까, 같이 골라 줘!',
      choices:[['배로 접자', /배|돛/, '세모 반, 다시 반. 진수식은 세숫대야에서!'],['베개로 접자', /베개|잠/, '반듯하게 두 번. 내 머리로 눌러 봤는데 푹신함 합격이야.']],
      detail:'끝을 모으면 배, 포개면 베개야. 펴면? 응, 설거지할 때 쓰는 원래 손수건.',
      favorite:'새로 빤 손수건 냄새. 빳빳할 때 첫 번째로 접는 건 꼭 내가 해.',
      familiar:'손수건 접는 신기술 발견. 세 번 접으면 만두! 단점은 만두가 물을 너무 잘 먹어.',
      close:'내 파란 손수건 맨 안쪽에 네 자리 하나 접어 뒀어. 펼치면 조그만 방석이 돼.',
      secret:'네가 앉으면 안 풀리게 모서리 안쪽으로 한 번 더 접었지. 제법이지?',
      comfort:'날개에 들고 있던 거 내려놨어. 지금은 네 얘기부터 들을래.',
      sticker:'손수건 가운데에 이 무늬 넣고 싶다. 도리표 새 손수건!',
      bye:'오늘은 손수건을 베개로 접을래. 너도 편하게 쉬어.',
      emote:'🦆'
    },
    tori: {
      day:'내 모자가 혼자 기울어지길래 왜 이러나 했어. 솔잎 하나가 몰래 탔지 뭐야.',
      game:'모자 꽂기 시합이야. 솔잎이랑 깃털, 뭐가 이겨? 내가 지면 봐줘.',
      choices:[['솔잎!', /솔잎/, '꽂았다! 조그만 안테나 같아. 여기는 토리, 수신 양호.'],['깃털!', /깃털|깃/, '으쓱. 고개만 까딱해도 깃털이 두 번 인사하네.']],
      detail:'모자 꼭대기에 얕은 홈이 있어. 거기 쏙 끼우면 바람이 불어도 붙어 있더라.',
      favorite:'고개를 숙이면 툭 떨어지는 도토리 모자. 잡기 놀이도 되고 인사도 되잖아.',
      familiar:'길 가다 꾸벅했는데 모자가 먼저 굴러갔어. 오늘 인사는 모자한테 양보했다.',
      close:'여기 토리 모자 가게 단골님 왔네. 솔직히 손님은 너 하나야. 그래서 제일 좋은 단골.',
      secret:'제일 작은 모자는 안 팔아. 우리 둘이 엄지에 씌우고 인사할 때 쓰려고.',
      comfort:'내가 괜히 씩씩한 척할 땐 모자부터 삐뚤어지더라. 여기선 그냥 있어도 돼.',
      sticker:'이건 내 모자에 붙이고 싶다. 오늘부터 한정판이야!',
      bye:'모자 벗고 꾸벅. 오늘 영업은 여기까지!',
      emote:'🌰'
    },
    nunu: {
      day:'내 이마에 베개 자국이 두 줄 났어. 가운데 곱슬 하나를 끼우면 오선지 될 뻔했네.',
      game:'누워서 구름 이름 짓자. 내 이마 털은 구름 같아, 크림 같아?',
      choices:[['구름 같아', /구름/, '그럼 지나갑니다아. 아, 베개에 걸렸어. 움직이지 않는 구름인가 봐.'],['크림 같아', /크림/, '가운데 딸기 하나 올리면 끝이겠다. 내 이마가 케이크였어.']],
      detail:'자고 나면 이마 털이 베갯잇 방향대로 말려. 오늘은 꼭 한 덩어리야.',
      favorite:'베개를 뒤집은 쪽. 차가운 데 이마를 딱 대는 순간을 좋아해.',
      familiar:'베개 뒤집다가 또 베개랑 눈이 마주쳤어. 둘 다 할 일 없길래 다시 누웠지.',
      close:'너랑 얘기할 땐 이마에 베개 자국 있어도 그냥 둬. 딱 내 얼굴 같아서.',
      secret:'가운데 가장 짧은 자국이 내 최애야. 웃으면 쏙 없어지거든.',
      comfort:'베개 반쪽 비워 놨어. 얘기하고 싶은 만큼만 해.',
      sticker:'베개 옆에 툭. 일어나서 이걸 먼저 보면 좋겠다.',
      bye:'나는 베개 반대쪽에 풀썩. 쉬러 간다아.',
      emote:'☁️'
    },
    bibi: {
      day:'포구에서 초록 유리 조각을 들여다봤어. 세상이 전부 오이색이더라.',
      game:'납작한 돌 두 개 골랐어. 하나만 남겨야 돼. 이쪽, 저쪽?',
      choices:[['이쪽', /이쪽|왼/, '…이쪽이 밑이 더 평평해. 받침에 괴어 볼게. 안 흔들리네.'],['저쪽', /저쪽|오른/, '저쪽은 무늬가 있어. 그럼 이쪽은 선착장 끝에 둘게.']],
      detail:'밑이 평평하면 안 흔들려. 받침 괴는 건 그게 제일이야.',
      favorite:'물결에 잠깐 생겼다 사라지는 초록빛. 손으로는 못 줍는데 자꾸 손이 먼저 가.',
      familiar:'내가 아끼는 돌멩이 셋을 무게순으로 세웠는데 제일 가벼운 게 빵이었어.',
      close:'물수제비 다섯 번 나왔어. 아무한테도 안 말했는데 너한테는 말하네.',
      secret:'다섯 번째는 물 위에서 콕, 아주 작게 튀었어. 옆에서 봤으면 너도 셌을걸.',
      comfort:'주머니 속 돌멩이도 내려놨어. 무슨 얘기든 지금 잘 듣고 있어.',
      sticker:'이거 받침 옆에 붙여 둘게. 안 흔들리겠다.',
      bye:'선착장도 조용해졌다. 돌 닦던 손 접을게. 쉬어.',
      emote:'🦦'
    },
    dot: {
      day:'가방을 열었더니 마른 잎에 조그만 동그라미가 남아 있어. 어제 주운 빗방울 자리야.',
      game:'…빗방울 보관함을 만들까 해. 나뭇잎 그릇이랑 조개 그릇, 어느 쪽이 덜 흔들릴까.',
      choices:[['나뭇잎 그릇', /잎|나무/, '잎맥을 따라 또르르 굴러간다. 이건 그릇 겸 미끄럼틀이야.'],['조개 그릇', /조개|껍데기/, '조개 한가운데에 쏙. 분홍 그릇 속에 작은 하늘이 들어갔어.']],
      detail:'가방 천에 두면 스며들거든. 동그란 채로 잠깐 보고 싶었어.',
      favorite:'비 갠 뒤에 잎을 뒤집어 보는 거. 뒤쪽엔 아직 한 방울 남아 있거든.',
      familiar:'가방에서 바스락 소리가 났어. 나한테 온 편지인 줄 알았는데 접어 둔 잎이었어.',
      close:'내 작은 가방에 빈칸 하나 있어. 네가 보여 주고 싶은 게 생기면 거기 두려고.',
      secret:'사실 통 가운데를 비워 뒀어. 제일 덜 흔들리는 자리거든.',
      comfort:'가방 여미고 옆에 앉았어. 네가 말하는 동안엔 바스락거리지 않을게.',
      sticker:'가방 안쪽에 붙여 볼래. 열 때 나만 보이게.',
      bye:'내 갓도 살짝 내려왔어. 오늘은 조용히 접어 둘게.',
      emote:'🍄'
    },
    podo: {
      day:'목도리 끝에 흰 털이 앉았어. 눈인 줄 알았는데 누누가 다녀갔대.',
      game:'목도리를 한 줄 문장처럼 펼쳐 놨어. 기찻길 장일까, 다리 장일까.',
      choices:[['기찻길', /기차|기찻|철길/, '칙칙, 폭폭. 베개역입니다. 내릴 손님은 날개를 접어 주세요.'],['다리', /다리|건너/, '다리 완성! 가운데가 출렁해서 걸을 때마다 우리 둘이 같이 꾸벅하겠어.']],
      detail:'목도리 끝이 베개에서 발치까지 닿아. 나 혼자 두르고 있기엔 너무 긴걸.',
      favorite:'걸을 때 목도리 끝이 날개에 톡 닿는 느낌. 누가 옆에서 걷는 것 같아.',
      familiar:'목도리 매듭을 예쁘게 묶다가 날개까지 같이 묶었어. 이건 사진으로 남길걸.',
      close:'내 목도리 둘레 이제 두 자리야. 하나는 나, 하나는 너. 같이 바람 맞으면 딱이겠다.',
      secret:'너랑 두를 땐 매듭을 옆으로 놓을 거야. 마주 보면 코가 보여야 하니까.',
      comfort:'목도리 한쪽을 여기 둘게. 돌돌 말아 쥐어도 돼.',
      sticker:'목도리 끝에 이 무늬 하나 달면 뒤에서도 날 알아보겠다.',
      bye:'목도리 벗어 놓고 날개도 푹. 너도 포근하게 쉬어.',
      emote:'🧣'
    },
    sori: {
      day:'창틀을 반쯤 건넜더니 화분 그림자가 먼저 도착해 있었어. 한참 웃었네.',
      game:'창틀 위를 한 뼘 걸을 거야. 화분 그늘이랑 햇볕, 먼저 갈 쪽을 골라 줘.',
      choices:[['화분 쪽', /화분|그늘/, '여기 잎 밑이 서늘해. 풀잎이 지붕인 우리 정류장, 도착.'],['햇볕 쪽', /햇볕|햇빛|햇살/, '따뜻하다. 껍데기까지 데워지려면 한참이니까 여기 좀 앉자.']],
      detail:'한 뼘만 걸어도 바닥 온도가 달라져. 나한텐 그게 제법 긴 여행이야.',
      favorite:'한 장의 그림을 오래 보는 거. 어제 지나친 점 하나가 오늘은 길로 보여.',
      familiar:'소식 하나. 아까 출발한 산책, 방금 도착했어. 목적지는 접시 바로 옆.',
      close:'내가 걷다 발견한 제일 조용한 데가 있어. 네 옆에선 거길 굳이 안 찾아도 돼.',
      secret:'네 옆에선 더듬이 내밀고도 눈이 스르르 감겨. 나한텐 꽤 특별한 일이야.',
      comfort:'천천히 들어도 될까. 오늘 네가 쓴 한 줄을 두 번 읽었어.',
      sticker:'더듬이 하나씩 올려서 자세히 봤어. 한참 봐도 좋네.',
      bye:'응, 내 집은 등에 있으니까 여기서 바로 쉴게. 너도 편한 데로 가.',
      emote:'🐌'
    },
    miyu: {
      day:'아침에 거울 앞에서 리본 각도를 세 번 고쳤어. 네 번째에 처음 자리로 돌아왔어.',
      game:'리본 두 개 놓았어. 보라 벨벳이랑 연분홍 공단. 내 취향은 정했는데 네 것도 들어 볼게.',
      choices:[['보라 벨벳', /보라|벨벳/, '역시 그쪽이지. 귀에 대 보니까 털이랑 결이 같아. 잘 골랐어.'],['연분홍 공단', /분홍|공단/, '의외인데 나쁘지 않아. 검은 털엔 밝은 게 오히려 살아. 오늘은 이걸로 맬게.']],
      detail:'벨벳은 결 방향 따라 색이 바뀌어. 쓰다듬은 쪽은 밝고, 반대쪽은 깊어.',
      favorite:'해 질 무렵 호숫가에서 달 뜨기를 기다리는 거. 그 시간엔 다들 목소리가 작아져.',
      familiar:'아까 도트가 내 거울을 또 찍고 갔어. 금 간 자리에서 자기 갓이 두 개로 보인대.',
      close:'너한테만 보여 줄게. 리본 상자 맨 아래 칸에 제일 아끼는 끈이 있어. 아직 아무 데도 안 맸어.',
      secret:'그 끈, 너한테 어울리는 데 매 주려고 아껴 둔 거야. 색은 벌써 골라 놨어.',
      comfort:'내가 좀 까다롭긴 해도 네 얘긴 안 질려. 계속해.',
      sticker:'리본 옆에 붙여 놨어. 같이 두니까 잘 어울려.',
      bye:'응, 리본 풀고 나도 쉴게. 잘 자.',
      emote:'🎀'
    },
    jadu: {
      day:'아침에 꽃관 엮다가 연분홍 꽃잎 하나를 귀에 꽂았거든. 그걸 깜빡하고 하루 종일 다녔어.',
      game:'네 마음에 드는 쪽으로 꽃 하나 꽂을게. 연분홍, 노랑?',
      choices:[['연분홍', /분홍|핑크/, '역시 연분홍이지. 꽂아 보니까 양옆 흰 꽃이 더 환해졌어. 골라 줘서 고마워.'],['노랑', /노랑|노란|옐로/, '노랑으로 할게. 가운데가 반짝하니까 꽃관이 한결 밝아 보여.']],
      detail:'꽃관은 줄기를 반쯤 겹쳐서 감아. 그래야 꽃이 한쪽으로 안 쏠려.',
      favorite:'봄 소풍. 돗자리 귀퉁이마다 꽃 한 송이씩 놓고, 도시락은 리본으로 묶어 가는 거.',
      familiar:'있잖아, 미유가 오늘 리본을 바꿨어. 자주색이 어제보다 한 칸 진해졌는데, 아무도 몰랐나 봐.',
      close:'너한테 어울릴 것 같은 꽃을 하나 봐 뒀어. 연한 색인데, 이름은 아직 비밀이야.',
      secret:'그 꽃으로 작은 꽃관 하나 엮어 두려고. 네가 괜찮다고 하면 그때 줄게.',
      comfort:'나 네 편인 거 알지? 하고 싶은 말만 해.',
      sticker:'꽃관 옆에 붙여 봤어. 색이 보들보들하게 잘 어울려.',
      bye:'잘 자. 꽃관은 물컵에 꽂아 두고 나도 누울게.',
      emote:'🌸'
    }
  };

  // A second beat for the same anecdote, including the day and familiarity openers.
  const postscripts = {
    mugi:['내가 고개를 갸웃하니까 토끼도 같이 갸웃했어. 그제야 알았지.','아직도 잎 끝에서 물 떨어져. 도리한테는 그냥 잘 먹었다고 했어.'],
    bami:['베갯잇이랑 나랑 단둘이 한참 숨바꼭질한 셈이야.','베개야, 하고 불렀는데 내 귀가 까딱. 베개가 대답하는 줄 알았잖아.'],
    nabi:['오른발로도 한 번 찍어 봤거든. 역시 왼쪽 발도장이 훨씬 깊어.','내 동그라미에 딱 들어가 누웠어. 누가 봐도 주문 제작이야.'],
    dori:['섬 한가운데 깃발로 이쑤시개 세울까 하다가 그냥 내가 먹었어.','끝을 꼬집으면 만두 주름도 잡혀. 진짜 만두랑 헷갈리면 안 돼.'],
    tori:['솔잎 내려 주니까 모자가 똑바로 돌아왔어. 무료 탑승 끝!','모자 잡으러 달려갔더니 이번엔 내가 인사할 차례더라. 두 번 꾸벅.'],
    nunu:['음표 하나 놓으려 했는데 이마엔 거울 보면서 못 그리겠더라.','한쪽은 서늘하고 한쪽은 따뜻해서 계속 뒤집게 되더라아.'],
    bibi:['하늘에 비추면 초록 파도, 돌에 비추면 오이 돌멩이. 주머니에서도 안 놔 줘.','냄새 맡고서야 알아챘어. 주머니에 같이 넣어 뒀더라.'],
    dot:['젖었을 땐 몰랐어. 마르면 꼭 그만큼 환한 자리가 남네.','잎 끝을 펼치니까 책갈피로 딱 맞아. 받은 편지처럼 끼워 뒀어.'],
    podo:['한참 털어도 안 떨어져서 그냥 달고 다니는 중이야. 이젠 장식이야.','날개 대신 발로 매듭을 풀었어. 웃는 바람에 한참 걸렸네.'],
    sori:['그림자 옆에 나란히 멈췄어. 누가 먼저 왔든 그늘은 둘 다 시원하네.','접시 테두리까지 넘으려면 또 한 번 산책해야 해. 오늘은 여기까지.'],
    miyu:['결국 처음 게 맞았던 거야. 거울은 아마 처음부터 알았을 거고.','그 사진은 걸어 두기로 했어. 사진은 원래 안 거는데, 그건 좀 달라.'],
    jadu:['미유가 알려 줘서 알았어. 그래도 하루 종일 연분홍이 따라다닌 셈이라 좋았어.','나만 알아본 것 같아서 말했더니, 미유가 딴 데 보면서 꼬리 끝을 말더라.']
  };

  const favoriteNotes = {
    mugi:'흙냄새가 올라오면 화분 옆에 그냥 한참 서 있게 돼. 잎 두 장도 평소보다 쫙 펴져.',
    bami:'복도에서 슬리퍼 끄는 소리도 좋아. 누가 과자 가지러 가는지 귀부터 알아채.',
    nabi:'해가 지나가도 느껴지는 온기 있지. 그건 앞발로 찾아야 잘 보여.',
    dori:'방금 빨아 온 손수건을 반으로 접으면 사각 소리가 나. 그 첫 소리거든.',
    tori:'모자 받는 솜씨만큼은 내가 제일이야. 어제 연달아 두 번 놓친 건 비밀.',
    nunu:'따뜻하고 서늘한 데를 다 써 보고 베개 가운데에 자리 잡아. 명당이지.',
    bibi:'잡으려 하면 반짝임이 싹 갈라져. 손을 멈추면 또 모여서 더 신기해.',
    dot:'잎 뒤에 있는 물방울은 마을에서 내가 제일 먼저 본 거잖아. 그게 기분 좋아.',
    podo:'톡, 톡, 하고 목도리가 따라와. 혼자서 걸어도 둘이 걷는 소리가 나.',
    sori:'급히 넘기면 그 점은 그냥 점이거든. 난 그 모퉁이에 뭐가 있는지 궁금해.',
    miyu:'달이 잔교 끝에 걸리면 차를 한 잔 더 따라. 그때 마시는 게 제일 맛있어.',
    jadu:'돗자리 위로 꽃잎이 바람에 하나씩 내려앉아. 치우지 않고 그냥 두는 게 좋아.'
  };

  const nightGreetings = {
    // Night openers: the resident is there and says so. No reason is asked for and no trouble is guessed.
    mugi:['내 왼쪽 잎이 먼저 쫑긋했어. 와 줘서 반가워.', '네 쪽으로 잎을 기울였어. 얘기해도 되고 안 해도 돼.'],
    bami:['한쪽 귀는 벌써 네 쪽이야. 천천히 해도 돼.', '귀 접은 채로 듣고 있어. 하고 싶은 말만 해.'],
    nabi:['내 앞발 여기 있어. 편한 얘기 아무거나 해.', '이 시간에 너랑 얘기하는 거, 제법 좋더라.'],
    dori:['있잖아, 너랑 얘기하는 거 좋아해.', '오랜만이든 방금 봤든 넌 늘 반갑다!'],
    tori:['어, 너네. 나 지금 한가해.', '딱 한 마디만 하러 와도 돼. 나도 그럴 때 있잖아.'],
    nunu:['하아암… 귀는 열려 있어.', '내가 먼저 졸아도 웃기 없기.'],
    bibi:['어. 왔네. 여긴 조용해.', '한마디만 해도 돼. 들을게.'],
    dot:['응. 오늘 병에 비친 건 달이야. 얘기해도 돼.', '긴 얘기도 짧은 얘기도 다 좋아.'],
    podo:['응. 듣고 있어.', '너라서 좋아. 그냥, 그렇다고.'],
    sori:['천천히 듣고 있어. 오늘 밤은 어때?', '말 사이가 길어져도 좋아.'],
    miyu:['왔어? 마침 차 한 잔 남았어.', '너랑은 가만히 있어도 어색하지가 않아.'],
    jadu:['왔다! 오늘은 네 얘기부터 들을래.', '작은 얘기도 너한테 들으면 재밌어.']
  };

  function pick(lines, turn, previous) {
    const choices = lines.filter(line => line && line !== previous);
    return choices.length ? choices[turn % choices.length] : lines[0];
  }

  function opening(id, {bond = 0, turn = 0, memory = ''} = {}) {
    const voice = voices[id] || voices.mugi;
    if (memory && turn % 4 === 3) return memory;
    const choices = [
      [voice.game, voice.day],
      [voice.familiar, voice.game, voice.day],
      [voice.close, voice.game, voice.familiar, voice.day]
    ];
    return pick(choices[bond] || choices[0], turn, '');
  }

  function suggestions(id, lastIncomingText) {
    const voice = voices[id];
    if (!voice || (lastIncomingText !== voice.game && lastIncomingText !== voice.detail)) return [];
    return voice.choices.map(([label]) => label);
  }

  function nightHello(id, bond) {
    return (nightGreetings[id] || [])[bond - 1] || '';
  }

  // The six sticker captions and the small response a resident leaves on them.
  const stickers = {
    '🌱':{index:0, reaction:'🌱', again:'새 잎 하나 더 났네. 옆에 나란히 놓을게.'},
    '🌙':{index:1, reaction:'🌙', again:'달 하나 더 받았어. 포근하게 쉬어.'},
    '🫶':{index:2, reaction:'💚', again:'하트 둘. 하나는 내 몫, 하나는 네 몫.'},
    '🍵':{index:3, reaction:'🍵', again:'두 번째 잔은 천천히 마실래. 좋은 향 난다.'},
    '🐾':{index:4, reaction:'🐾', again:'여기서 한 발 더 갔네. 발자국이 길처럼 이어져.'},
    '🧸':{index:5, reaction:'🧸', again:'곰돌이 친구도 왔어! 둘이 나란히 앉혀 놨어.'}
  };
  const stickerReplies = {
    mugi:['새싹끼리 인사합니다. 왼쪽 잎 까딱!', '달이 왔네. 내 잎 두 장도 살짝 접을게. 잘 자.', '내 잎도 이렇게 모으면… 하트! 좀 삐뚤다.', '잔에서 김이 두 갈래로 나. 나랑 머리가 똑같아.', '내 화분에 다녀갔나 봐. 흙 위에 발도장 콕.', '곰돌이 옆에 서 봤어. 내 잎이 양산 해 주네.'],
    bami:['이거 내 귀 아니지? 새싹 둘이 쫑긋하고 있네.', '귀 하나 이불에 넣었어. 다른 쪽도 곧 잘 거야. 잘 자.', '내 귀로도 하트가 될까? 한쪽 접으니까 반은 된다.', '잔을 귀에 대 봤어. 보글보글 소리까지 온 것 같아.', '발자국 귀엽다. 사뿐사뿐 소리까지 들리는 것 같아.', '곰돌이도 귀가 쫑긋이네. 얘랑 나란히 누울래.'],
    nabi:['새싹은 꾹꾹이 참기. 앞발 넣고 구경만 할게.', '달 모양으로 동그랗게 말았어. 이불 잘 덮고 쉬어.', '하트에 내 발바닥 대 봤어. 핑크색끼리 닮았지?', '따끈한 찻잔 옆에 앞발 놓을 자리 있네. 거기 딱 내 자리야.', '엇, 내 도장이 여기 있네? 앞발 두 개 꾹꾹.', '곰돌이 배가 제일 폭신해 보여. 턱만 잠깐 얹을게.'],
    dori:['새싹한테 파란 손수건 둘러 주면 작은 나 같겠다.', '오늘의 마지막 접기. 손수건 반으로, 눈도 사르르. 잘 자!', '종이 하트 접는 법은 몰라도 이 모양은 기억해 둘게.', '찻잔 밑에 파란 손수건 깔았어. 찻집 문 열었습니다.', '손수건에 찍으면 발도장 무늬겠다. 괜찮은데?', '곰돌이한테도 손수건 베개 접어 줘야지. 아주 조그맣게.'],
    tori:['모자에서 싹 났어! 아, 네가 보낸 거구나. 잘 어울리는데?', '달이 떴으니 모자 벗고 꾸벅. 잘 자.', '하트 뱃지 받았다! 모자 정가운데 달고 으쓱.', '도토리 모자를 찻잔 받침으로 쓰면… 아차, 둥글어서 굴러간다.', '모자 옆 발자국 하나. 잠깐, 내 모자 누가 밟고 갔어?', '곰돌이 손님도 모자 써 볼래? 제일 작은 걸 꺼내 올게.'],
    nunu:['새싹이 이마 털에서 자란 것 같아. 조심히 누워야겠다.', '달한테도 베개 반쪽 내줬어. 자, 너도 포근하게 쉬어.', '하트 보고 웃었더니 이마 자국 하나 사라졌어.', '따끈한 잔 두 손으로 꼬옥. 나는 냄새부터 마실래.', '발도장 옆에 내 베개 자국도 찍을래. 모양 맞히기 하자.', '여기 같이 누울 친구가 왔네. 곰돌이한테 베개 한쪽 내줄게.'],
    bibi:['새싹 하나 올려 뒀어. 받침 옆이 환해졌다.', '달빛이 물에 떴어. 돌 닦던 손 접고 쉴게.', '초록 유리를 비추면 하트가 초록색이 돼. 이건 네 거.', '따뜻할 때 마실래. 식으면 돌 닦다 잊어.', '물가에 이런 발도장 남았으면 내가 어디까지 갔나 다 알겠다.', '곰돌이는 선착장 끝자리에 앉혀 놨어. 거기가 제일 안 흔들려.'],
    dot:['새싹 끝에 빗방울 하나 얹어 보자. 조그만 물구슬이야.', '가방 끈 풀고 달 구경 중이야. 네 쪽 밤도 편안했으면.', '가방 안주머니에 넣을게. 작고 귀한 건 거기 둬.', '찻잔 안에 동그라미가 졌어. 갓에서 한 방울 떨어졌거든.', '발자국 생긴 잎은 펴서 말려 둘래. 예쁜 책갈피가 되겠어.', '곰돌이한텐 가방 지퍼가 높겠다. 안주머니 밖으로 얼굴만 쏙.'],
    podo:['목도리 끝에 새싹이 달렸어. 오늘은 봄옷이다.', '달이 목도리 끝에 걸렸어. 나도 이제 풀어 놓고 쉴래.', '두 날개로 하트 해 봤어. 목도리에 가려서 반밖에 안 보여.', '한 모금 마시려고 목도리부터 내렸어. 코끝이 따뜻해.', '목도리 길에 발자국 생겼다. 누가 먼저 건너갔을까?', '목도리로 곰돌이까지 감쌌어. 두 바퀴도 거뜬해.'],
    sori:['새싹 옆까지 산책하면 딱이겠다. 잎 그늘이 예뻐.', '달 봤어. 오늘 산책은 여기까지. 집에 쏙 들어갈게.', '더듬이로 하트 그려 봤어. 천천히 해도 마음은 잘 가겠지?', '향이 이쪽까지 천천히 와. 난 잔 가장자리에서 한참 쉬고 싶어.', '발자국 하나 건너는 동안 내 지나간 길도 반짝 생겼어.', '곰돌이 발등이 푹신해. 잠깐 쉬어 가는 의자 같아.'],
    miyu:['새싹은 지금 연두가 제일 예뻐. 리본은 안 매 줄게. 자라야 하니까.', '오늘 달은 반달이네. 나도 리본 풀고 쉴게. 잘 자.', '하트 받았어. 모양이 반듯하네. 마음에 들어.', '손잡이는 오른쪽으로 돌려 놨어. 향 좋다. 천천히 마실게.', '발자국이 고르네. 꼬리 자국까지 있었으면 내 거였을 텐데.', '곰돌이 목에 리본 하나 매 줬어. 보라는 무거워서 분홍으로.'],
    jadu:['새싹 옆에 꽃 하나 피면 딱 꽃관 한 칸이겠다.', '달 봤어. 꽃관은 물컵에 꽂아 두고 나도 쉴게. 잘 자.', '하트 받았어. 꽃관 한가운데에 꽂아 두고 싶다.', '찻잔 손잡이에 리본 묶으면 예쁘겠다. 묶어 봐도 돼?', '발자국 옆에 꽃잎 하나 놓아 줄까? 길이 더 보들해 보이게.', '곰돌이한테 작은 꽃관 하나 씌워 봐도 될까? 제일 작은 걸로.']
  };

  // Respond to the message being quoted, even if the latest bubble is on a different topic.
  function continueStory(id, voice, context, negative) {
    if (context === voice.game) {
      if (negative) return '응, 고르기는 다음에 하자. 그냥 수다 떨어도 좋아.';
      return voice.detail;
    }
    if (context === voice.day) return postscripts[id][0];
    if (context === voice.familiar) return postscripts[id][1];
    if (context === voice.close) return voice.secret;
    if (context === voice.detail || voice.choices.some(([, , answer]) => answer === context)) {
      return negative ? '응, 다른 얘기 해도 좋아. 네 쪽에선 뭐가 재밌었어?' : voice.day;
    }
    return '';
  }

  // Captions and second lines correspond to the two frames drawn by the village camera.
  const albums = {
    mugi: {
      photo:['화분 맨 앞자리 바질이야. 나랑 머리 비슷하지?', '창문에 잎 도장 찍혔어. 해가 나 대신 그렸나 봐.'],
      selfie:['찰칵. 어라, 잎만 나왔나? 나 밑에 있어 ㅋㅋ', '이번엔 팔 쭉 폈어. 얼굴도 잎도 다 왔지?'],
      photoDetail:['한참 같은 방향으로 서 있었는데 도리가 둘 다 바질인 줄 알았대.', '고개를 까딱하면 창문에 있는 잎도 딱 그만큼 흔들려.'],
      selfieDetail:['잎까지 다 넣으려다가 내 얼굴이 화면 밑으로 밀렸어.', '아까보다 한 뼘 멀리 들었어. 드디어 잎이랑 나랑 같이 나온 거야.'],
      laugh:['잠깐, 내 얼굴 안 나왔어? 밑에 쪼끔 보이는 게 나야 ㅋㅋ', '나도 웃고 너도 웃고. 내 잎까지 까딱까딱.'], heart:'하트 보고 왼쪽 잎이 먼저 들렸어.', sticker:'🌱'
    },
    bami: {
      photo:['베개 빨아서 창가에 말리는 중. 이 분홍색 햇빛이랑 잘 맞지?', '베개에 툭 접힌 데 보여? 내 귀가 먼저 누웠던 자리야.'],
      selfie:['내 귀까지 넣으려고 내가 같이 기울었어.', '귀 한쪽 접은 채로 찰칵. 요게 제일 나답더라.'],
      photoDetail:['보송해질 때까지 귀만 살짝 대 봤어.', '낮잠 자고 일어났더니 귀랑 똑같이 접혀 있었어.'],
      selfieDetail:['귀 끝이 자꾸 밖으로 나가서 고개를 기웃했어.', '접힌 귀 그냥 두니까 어깨가 편해졌어. 그때 찍혔지.'],
      laugh:['어? 내 귀 따라 폰도 기울였어? 나도 그랬어 ㅋㅋ', '웃음 소리 들린 기분이야. 귀가 벌써 쫑긋.'], heart:'접힌 귀 한쪽에 하트 살짝 걸어 놨어.', sticker:'🧸'
    },
    nabi: {
      photo:['오늘 꾹꾹이할 이불이야. 한 칸씩 골라 누르기 좋아.', '이 도장 내가 찍었어. 발이 폭 들어간 자리 보여?'],
      selfie:['폰을 앞발로 톡 건드렸는데 벌써 찍혔어.', '이번엔 폰에서 앞발 떼고 웃었어. 됐다.'],
      photoDetail:['누빔 한 칸이 딱 내 앞발만 해. 그래서 이 이불을 찾아.', '꾹 누르고 살살 떼면 발끝 자국이 마지막에 남아.'],
      selfieDetail:['누르면 사진이 찍힌대서 평소처럼 꾹 눌렀지 뭐야.', '이불 위에 앞발을 얌전히 모았더니 이번엔 안 흔들렸어.'],
      laugh:['앞발로 다시 보려다가 또 찍었다 ㅋㅋ', '그 표정 따라 웃었더니 눈이 가늘어졌어.'], heart:'발바닥으로 하트에 꾹 도장 찍었어.', sticker:'🐾'
    },
    dori: {
      photo:['파란 손수건 접어서 말리는 중. 모서리 맞추는 데만 한참 걸렸어.', '짜잔, 접는 선 하나 바꿨더니 세모가 됐어.'],
      selfie:['날개를 뻗으면 몸이 같이 기우네. 그래도 찍었다!', '손수건 매듭 바로 하고 한 장 더. 이번엔 정가운데야.'],
      photoDetail:['펼치긴 금방인데 주름 따라 다시 접는 게 재밌어.', '마주 보는 모서리 둘을 만나게 하면 저렇게 돼.'],
      selfieDetail:['손수건 지키는 날개 하나, 폰 누르는 날개 하나. 몸이 기울 만하지?', '매듭 먼저 꾹 누르고 찍었어. 이번엔 나도 준비됐지.'],
      laugh:['날개 길이 재 보는 중. 진짜 딱 이만큼밖에 안 돼 ㅋㅋ', '멋지게 찍으려다 내가 먼저 웃었지. 들켰다!'], heart:'손수건 모서리에 하트 하나 접어 두고 싶다.', sticker:'🫶'
    },
    tori: {
      photo:['모자 주인 찾으러 왔다가 도토리부터 찍었어.', '도토리 모자 단독 사진이야. 나보다 의젓하게 나왔지?'],
      selfie:['잠깐, 모자 잡다가 눌렀어. 이대로 보내도 되나? 보냈다.', '모자 자리 잡았습니다. 모자 주인도 인사합니다!'],
      photoDetail:['굴러가기 전에 냉큼 폰부터 들었지.', '모자를 내려놓고 보니까 꼭 작은 그릇 같더라.'],
      selfieDetail:['모자도 잡고 폰도 들고 하려니까 손이 하나 모자라더라.', '모자가 삐딱해질 틈을 안 줬어. 하나, 둘, 찰칵.'],
      laugh:['들켰다. 멋진 척하려던 건데 모자가 협조를 안 해.', '웃는 손님 한 분! 모자 벗고 꾸벅.'], heart:'하트 뱃지 받았다. 모자에 콕!', sticker:'🌱'
    },
    nunu: {
      photo:['내 하늘색 베개야. 방금 뒤집어서 서늘한 쪽이 위야.', '베개에 곱슬곱슬한 거 보여? 내 이마 털이 붙어 갔나 봐.'],
      selfie:['누운 채로 찍어 봤어. 폰도 같이 누워 버렸네에.', '눈 떴을 때 후딱 찍었어. 다시 베개에 폭.'],
      photoDetail:['머리 얹기 전에 손바닥 올려 보면 어느 쪽이 서늘한지 알 수 있어.', '베개 먼저 일으키니까 내 곱슬이가 거기 붙어 따라가더라아.'],
      selfieDetail:['베개에서 머리 떼기가 아까워서 폰만 가까이 가져왔지.', '찍고 얼른 다시 누울 생각에 절로 웃음이 났어.'],
      laugh:['누워서 보면 각도 딱 맞는데에. 나만 그런가?', '웃었더니 이마 털이 한 칸 더 꼬였어.'], heart:'하트 하나 베개 옆자리에 폭.', sticker:'🌙'
    },
    bibi: {
      photo:['선착장 받침이야. 돌 하나 괴니까 안 흔들려.', '유리 조각을 햇빛 쪽으로 들었어. 이 초록빛 봐.'],
      selfie:['물가에서 한 손으로 찰칵. 수평은 안 맞았어.', '이번엔 두 발 딱 붙이고 찍었어. 얼굴 보여?'],
      photoDetail:['받침이 덜컹거리기 전에 쪼그려 앉아 얼른 찍었어.', '유리는 손에 쥐면 어두운데 빛 쪽으로 돌리는 순간 환해져.'],
      selfieDetail:['발밑을 보다 폰을 눌렀더니 나도 살짝 기울었어.', '돌 옆에서 찍는 게 제일 안 흔들려서 가운데서 찍었어.'],
      laugh:['받침은 안 흔들렸어. 흔들린 건 내 손이야.', '…웃겼지. 나도 피식했어.'], heart:'하트는 받침 옆에 괴어 둘게. 안 흔들리게.', sticker:'🫶'
    },
    dot: {
      photo:['산책 같이 다니는 작은 가방이야. 오늘은 얘가 주인공.', '가방에 앉은 빗방울 하나. 마르기 전에 너한테도 보여 주려고.'],
      selfie:['가방 내려놓느라 한 손으로 찍었더니 이렇게 됐네.', '이번엔 가방 끈 잡고 가만히. 내 얼굴부터 보이지?'],
      photoDetail:['하루 다니면서 주운 것들은 여기 담아. 가방도 같이 산책하는 셈이지.', '갓에서 톡 떨어진 한 방울이 한동안 동그랗게 맺혀 있더라.'],
      selfieDetail:['폰하고 가방을 한꺼번에 잡으려다 손이 살짝 내려갔어.', '끌어안고 있던 가방을 내려놓고 두 손으로 찍었지.'],
      laugh:['나도 확대해 보고 웃었어. 이건 그냥 간직할래.', '웃는 표정 하나도 가방에 담을 수 있으면 좋겠다.'], heart:'가방 안주머니 하나 비웠어. 여기 넣어 둘 하트야.', sticker:'🍵'
    },
    podo: {
      photo:['오늘 같이 걸은 목도리야. 이쪽 끝까지 오는 데 한 바퀴.', '매듭 가까이서 찍었어. 날개로 묶은 것치곤 제법이지?'],
      selfie:['목도리도 나오게 하려다 내 쪽이 기울었네.', '목도리는 턱 아래까지만. 얼굴 다 담았다!'],
      photoDetail:['길게 풀어 놓으니까 오늘 걸어온 길이 생각나더라.', '끝을 고리에 한 번 더 넣었어. 바람 불어도 이번엔 버티겠지.'],
      selfieDetail:['목도리 두 바퀴째부터는 고개를 돌리면 몸도 같이 돌아가.', '한 바퀴 풀고 나니까 웃어도 턱이 편해.'],
      laugh:['폰 기울인 거 아니야. 목도리 따라 내가 돌아갔어 ㅋㅋ', '웃다가 목도리 속으로 턱이 쏙. 다음 사진은 잠깐만.'], heart:'목도리 끝에 하트 하나 톡 매달렸어.', sticker:'🧸'
    },
    sori: {
      photo:['창틀까지 걸어왔어. 오늘 만난 친구는 작은 조개야.', '조개를 살짝 돌렸어. 안쪽은 또 다른 데 온 것 같아.'],
      selfie:['버튼이 꽤 멀더라. 더듬이부터 도착했어.', '조금 뒤로 갔어. 이번에는 나도 다 들어왔지?'],
      photoDetail:['창틀을 따라 걸었더니 저기 조그만 조개가 누워 있더라.', '안쪽 굴곡을 천천히 보면 빛이 조금씩 달라져.'],
      selfieDetail:['버튼을 향해 천천히 가는 동안 얼굴이 너무 가까워진 거야.', '한 발짝 물러나는 데 좀 걸렸어. 기다리는 동안 웃음이 나더라.'],
      laugh:['웃어도 돼. 내가 봐도 더듬이가 먼저 인사한 것 같아.', '나도 이제 웃었어. 웃음이 좀 천천히 도착했지?'], heart:'하트까지 천천히 와서 가만히 들여다봤어.', sticker:'🍵'
    },
    miyu: {
      photo:['리본 풀어서 창틀에 반듯하게 놓았어. 양쪽 고리 크기 똑같지?', '가운데 진주 봐. 창문이 하나 들어 있어.'],
      selfie:['귀 리본이 잘 나왔나 보려고 가까이 찍었어. 얼굴은 덤이야.', '이번엔 조금 떨어져서 찍었어. 웃으려던 건 아닌데 웃었네.'],
      photoDetail:['고리 하나가 자꾸 커져서 세 번 다시 맸어. 이제 됐어.', '해가 비스듬할 때만 저렇게 맺혀. 오래가진 않아.'],
      selfieDetail:['리본 각도부터 보고 찍었어. 왼쪽으로 조금 기운 게 맞아.', '찍기 전에 꼬리 끝을 한 번 말았어. 그래야 내가 나 같아.'],
      laugh:['얼굴보다 리본이 크게 나왔지. 오늘은 리본이 주인공이야.', '네가 웃으니까 나도 꼬리 끝이 말렸어.'], heart:'하트는 리본 매듭 옆에 달아 둘게. 거기가 제일 잘 보여.', sticker:'🌙'
    },
    jadu: {
      photo:['꽃밭 풀 위에 꽃관 내려놓고 찍었어. 연분홍이랑 노랑을 번갈아 엮었어.', '꽃관 끝에 묶은 민트색 리본이야. 매듭을 한쪽으로 돌려 묶었어.'],
      selfie:['꽃관 보이게 찍으려다 뿔부터 화면에 들어갔어.', '이번엔 조금 떨어져서 찍었어. 웃는 거 다 나왔지?'],
      photoDetail:['노랑을 사이사이 하나씩만 두니까 연분홍이 더 살더라.', '리본 끝을 둘로 갈라 잘랐어. 그래야 바람에 살랑거려.'],
      selfieDetail:['꽃관이 살짝 기울어서 고개를 반대로 기울였어. 그럼 반듯해 보이거든.', '찍기 전에 꽃잎 하나가 떨어졌어. 그거 보고 웃은 거야.'],
      laugh:['뿔이 화면 끝에 걸렸네. 꽃관이 먼저 인사한 셈이야.', '네가 웃으니까 나도 웃음이 나. 꽃잎 또 떨어지겠다.'], heart:'하트는 꽃관 연분홍 옆에 꽂아 둘게. 색이 잘 어울려.', sticker:'🫶'
    }
  };

  function picture(kind) { return kind === 'photo' || kind === 'selfie'; }

  // A laugh at a still life deserves a reply about the thing in the picture.
  const photoJokes = {
    mugi:['누가 누구게? 바질한테 물어봤더니 둘 다 가만있어 ㅋㅋ','내 잎 그림자 출연료는 햇빛 한 줌이래.'],
    bami:['베개 단독 사진 찍어 주는 집은 우리 집뿐인가 봐.','우리 집에 귀 자국 도장 가게 열어도 되겠지?'],
    nabi:['꾹꾹이 영업 전입니다. 저 이불이 내 가게야.','수사관님, 범인의 앞발은 아직 따끈합니다.'],
    dori:['잘 접어 놨다고 자랑하려고 사진까지 찍었어 ㅋㅋ','만두 같아? 먹기 전에 꼭 펼쳐 봐.'],
    tori:['한참 폼 잡고 찍었는데 모델이 또르르 굴러갔어.','모자야, 네 사진 보고 웃는 손님 왔다!'],
    nunu:['찍을 때만 잠깐 빌렸어. 금방 다시 눕는다아.','증거를 남기고 말았네. 누가 잤는지 너무 잘 보이지?'],
    bibi:['돌 사진이야. 웃을 데는 없는데. …있네.','오이 맛 사탕인 줄 알았지? 유리야. 안 먹어 봤어.'],
    dot:['가방한테도 웃어 달라고 해 봤어. 입구가 조금 열리긴 했어.','빗방울도 오늘은 가방 타고 가나 봐. 무임승차야.'],
    podo:['사진 한 장에 목도리 끝까지 넣으려니 뒷걸음질을 한참 쳤어.','내가 묶은 매듭인데 나도 풀 때는 진지해져 ㅋㅋ'],
    sori:['조개가 나보다 먼저 도착했더라. 출발은 내가 먼저 했는데.','저 안에 들어가면 집이 두 채야. 등에도 한 채 있거든.'],
    miyu:['리본만 찍었는데 웃었어? 걔가 오늘 나보다 잘 나오긴 했어.','진주 안에도 창문이 있으니까 우리 집 창문은 둘이야. 닦는 건 하나만 할게.'],
    jadu:['꽃관이 동그랗게 누워 있으니까 꼭 낮잠 자는 것 같지?','리본이 찍히는 줄 알고 한쪽으로 고개 돌렸나 봐.']
  };

  function sensitive(text) {
    return /죽고\s*싶|자살|자해|목숨|다칠|위험|무서|불안|걱정|우울|속상|힘들|지쳐|괴로|슬퍼|외로워|피곤|스트레스|잠(?:이|을)?\s*(?:안\s*[와오]|못\s*자)|도움\s*(?:받|필요|줘|좀)|응급실|입원|수술|쓰러지(?:셔|셨|졌)|중환자|돌아가셨|세상을?\s*떠|사망|장례|해고|잘렸|실직|암(?:이래|이라|이야)|교통사고|이혼|절교/.test(text);
  }

  // The album photos show the resident's own home things. Sending one from a cafe, or for
  // "the photo we took at the shore", would claim an event that never happened. A request is
  // answered with a picture only when it fits where the resident really is; otherwise honestly.
  const photoVoice = {
    mugi:['지금은 {p}라 보여 줄 만한 사진이 없어.'], bami:['지금은 {p}라 찍을 게 없어.'], nabi:['지금은 {p}라 찍어 보낼 게 없음.'],
    dori:['지금은 {p}라 찍어 보낼 게 없어!'], tori:['지금은 {p}라 보낼 만한 사진이 없어.'], nunu:['지금은 {p}라 찍을 게 없어어.'],
    bibi:['지금은 {p}라 찍을 게 없어.'], dot:['지금은 {p}라 보낼 사진이 없어.'], podo:['지금은 {p}라 보낼 사진이 없어.'], sori:['지금은 {p}라 찍을 게 없어.'],
    miyu:['지금은 {p}라 보낼 사진이 없어. 여긴 내 물건이 없거든.'],
    jadu:['지금은 {p}라 보낼 사진이 없어. 여긴 내가 꾸며 둔 게 없거든.']
  };
  const pastPhotoVoice = {
    has:{mugi:'같이 찍은 사진은 사진첩에 있어. 거기서 다시 봐.',bami:'사진첩에 있어. 거기서 봐.',nabi:'사진첩에 있음. 거기서 봐.',dori:'사진첩에 있어! 거기서 봐.',tori:'사진첩에 있어. 거기서 다시 봐.',nunu:'사진첩에 있어어. 거기서 봐.',bibi:'사진첩에 있어.',dot:'사진첩에 있어. 거기서 봐.',podo:'사진첩에 있어. 거기서 다시 봐.',sori:'으응. 사진첩에 있어.',miyu:'사진첩에 있어. 반듯하게 꽂혀 있을 거야.',jadu:'사진첩에 있어. 거기서 같이 봐.'},
    none:{mugi:'그때 같이 찍은 사진은 아직 없어.',bami:'같이 찍은 사진은 아직 없어.',nabi:'같이 찍은 사진은 아직 없음.',dori:'같이 찍은 사진은 아직 없어!',tori:'같이 찍은 사진은 아직 없어.',nunu:'같이 찍은 사진은 아직 없어어.',bibi:'같이 찍은 사진 없어.',dot:'같이 찍은 사진은 아직 없어.',podo:'같이 찍은 사진은 아직 없어.',sori:'으응. 같이 찍은 사진은 아직 없어.',miyu:'같이 찍은 건 아직 없어.',jadu:'같이 찍은 사진은 아직 없어. 다음에 하나 찍어 볼까?'},
    off:{mugi:'지난 사진은 내가 따로 간직해 두지 않아서 못 보내.',bami:'지난 사진은 내가 간직 안 해서 못 보내.',nabi:'지난 사진은 내가 안 갖고 있어서 못 보냄.',dori:'지난 사진은 내가 안 갖고 있어서 못 보내!',tori:'지난 사진은 안 갖고 있어서 못 보내.',nunu:'지난 사진은 안 갖고 있어서 못 보내어.',bibi:'지난 사진은 없어.',dot:'지난 사진은 안 갖고 있어서 못 보내.',podo:'지난 사진은 안 갖고 있어서 못 보내.',sori:'지난 사진은 내가 안 갖고 있어.',miyu:'지난 사진은 내가 따로 두지 않아서 못 보내.',jadu:'지난 사진은 내가 안 남겨 둬서 못 보내.'}
  };
  // A photo that is already in the scrapbook is shown again as itself: the message carries only
  // the scrapbook entry's id, so forgetting the entry also takes the picture out of the thread.
  const keptVoice = {
    mugi:'이거야. {w}.', bami:'이거. {w}야.', nabi:'이거임. {w}.', dori:'이거야! {w}!', tori:'이거야. {w}.', nunu:'이거야아. {w}.',
    bibi:'이거. {w}.', dot:'이거야. {w}.', podo:'이거야. {w}.', sori:'으응. 이거야. {w}.',
    miyu:'이거야. {w}. 반듯하게 넣어 뒀어.', jadu:'이거야. {w}. 다시 봐도 좋다.'
  };
  function keptPhoto(id, wanted) {
    const book = window.KkulKeepsakes;
    if (!book?.policy?.().keepsakes) return null;
    const item = typeof wanted === 'string' ? (book.items?.(id) || []).find(i => i.id === wanted) : wanted;
    if (!item || item.kind !== 'photo' || !(item.image || item.media)) return null;
    const what = item.from === 'friend' ? '지난번에 내가 보낸 거' : (book.placeName?.(item) || '마을') + '에서 같이 찍은 거';
    return {kind:'photo', keep:item.id, memoryId:item.id, grounded:true, text:(keptVoice[id] || keptVoice.mugi).replace('{w}', what)};
  }
  function photoHonesty(id, text, asked) {
    const social = window.KkulWorldSocial, world = social?.context?.(id);
    const past = asked || /(?:아까|어제|그때|저번|지난번|같이|함께|방금|[가-힣]에서)[^?]{0,16}(?:찍은|찍었던|찍힌|찍어\s*준|찍었)/.test(text);
    if (past) {
      const book = window.KkulKeepsakes;
      if (!book?.policy?.().keepsakes) return {text:pastPhotoVoice.off[id] || pastPhotoVoice.off.mugi, grounded:true};
      const places = window.KkulWorld?.places || {};
      const named = Object.entries(places).find(([key, label]) => typeof label === 'string' && label.split(/\s+/).some(w => w.length > 1 && text.includes(w)))?.[0];
      const shots = (book.items?.(id) || []).filter(i => i.kind === 'photo' && i.from === 'together' && (!named || i.place === named));
      const kept = keptPhoto(id, shots.find(i => i.image));
      if (kept) return kept;
      return {text:(shots.length ? pastPhotoVoice.has : pastPhotoVoice.none)[id] || pastPhotoVoice.none.mugi, grounded:true};
    }
    if (!world) return null;
    if (world.placeId === 'home' || world.placeId === 'house:' + id || id === 'bibi' && world.placeId === 'shore' || id === 'jadu' && world.placeId === 'garden') return null;
    const place = world.placeId === 'brook' ? '물가 찻집' : world.placeName;
    const where = place + (((place.charCodeAt(place.length - 1) - 44032) % 28) ? '이' : '');
    const lines = photoVoice[id] || photoVoice.mugi;
    return {text:lines[0].replace('{p}', where), grounded:true};
  }

  function attachment(id, ctx = {}, mode) {
    if (!Object.hasOwn(albums,id)) return null;
    const album = albums[id], count = ctx.sentMediaCount || {};
    const turn = ctx.turn || 0;
    const text = (ctx.text || '').trim();
    let kind, retakeShot;
    if (mode === 'opening') {
      const index = Object.keys(albums).indexOf(id);
      kind = turn <= 1 ? (index % 2 ? 'photo' : 'selfie') :
        ['photo','sticker',null,'selfie',null][(turn + index) % 5];
    } else if (mode === 'reply') {
      if (sensitive(text) || /받아\s*(?:줘|줄래|주라|주세요|봐)|싫|안\s*(?:보내|찍|받|보고)|(?:보내|찍|보여\s*주)\s*지\s*(?:마|말|않)|필요\s*없|그만|됐어|괜찮아/.test(text)) return null;
      const wanted = text.split(/말고|빼고/).at(-1).trim();
      if (/보여\s*(?:줬|줘서)|보내\s*(?:줬|줘서)|이미\s*(?:봐|받)/.test(wanted)) return null;
      const noun = /셀[카피]|얼굴\s*사진/.test(wanted) ? 'selfie' :
        /스티커|이모(?:티콘|지)|임티/.test(wanted) ? 'sticker' :
        /사진|풍경\s*샷/.test(wanted) ? 'photo' : null;
      const requesting = /보여|보내|주라|줄래|줘|받고\s*싶|보고\s*싶|찍어|한\s*(?:장|개)만|하나만|있[어나]|있니/.test(wanted);
      const justNoun = /^(?:(?:셀[카피]|사진|스티커|이모티콘|이모지|임티)(?:\s*한\s*장)?)[\s!?~ㅋㅎ.]*$/.test(wanted);
      if (noun && (requesting || justNoun)) kind = noun;
      else if (/한\s*장\s*더|다른\s*(?:각도|구도|사진)|다시\s*찍|또\s*찍|또\s*보여/.test(wanted)) {
        if (ctx.quoted) {
          kind = ctx.quotedKind;
          retakeShot = ctx.quotedShot;
        } else if (picture(ctx.lastIncomingKind)) {
          kind = ctx.lastIncomingKind;
          retakeShot = ctx.lastIncomingShot;
        } else {
          kind = ctx.lastPhotoKind;
          retakeShot = ctx.lastPhotoShot;
        }
        if (!picture(kind)) return null;
      } else if (ctx.kind === 'sticker' && turn % 2 === 0) kind = 'sticker';
    }
    if (mode === 'reply' && kind === 'photo') {
      const honest = photoHonesty(id, text);
      if (honest) return honest;
    }
    if (kind === 'sticker') {
      const alternate = ['🫶','🌙','🐾','🧸','🌱','🍵'];
      const asked = mode === 'reply' && [
        [/하트|사랑|🫶|💚|❤️/, '🫶'], [/달|잘\s*자|🌙/, '🌙'], [/새싹|잎|🌱/, '🌱'],
        [/발도장|발자국|🐾/, '🐾'], [/찻잔|따뜻한\s*차|🍵/, '🍵'], [/곰|인형|🧸/, '🧸']
      ].find(([pattern]) => pattern.test(text));
      const icon = asked ? asked[1] : (count.sticker || 0) % 2 ? alternate[(turn + Object.keys(albums).indexOf(id)) % alternate.length] : album.sticker;
      return {kind,text:icon,shot:0};
    }
    if (!picture(kind)) return null;
    const previous = ctx.quoted || ctx.previous;
    const previousShot = retakeShot === 0 || retakeShot === 1 ? retakeShot : album[kind].indexOf(previous);
    const shot = previousShot >= 0 ? 1 - previousShot : (count[kind] || 0) % 2;
    return {kind, text:album[kind][shot], shot};
  }

  function pictureDetail(id, kind, shot) {
    return albums[id][kind === 'photo' ? 'photoDetail' : 'selfieDetail'][shot === 1 ? 1 : 0];
  }

  function onReaction(id, {emoji, message, bond = 0, turn = 0} = {}) {
    if (!Object.hasOwn(albums,id) || !message || message.from === 'me' || sensitive(message.text || '')) return null;
    const album = albums[id], shot = message.shot === 1 ? 1 : 0;
    if (message.text === voices[id].comfort || /밤 문자|연락처|말하고 싶은 것부터|먼저 묻지 않을게/.test(message.text)) {
      return emoji === '💚' || emoji === '❤️' ? {kind:'text',text:'응. 여기서 같이 조금 쉴게.'} : null;
    }
    if (emoji === '🌙') return {kind:'sticker',text:'🌙'};
    if (emoji === '💚' || emoji === '❤️') {
      if (message.kind === 'sticker' || (bond > 0 && turn % 3 === 0)) return {kind:'sticker',text:'🫶'};
      return {kind:'text',text:album.heart};
    }
    if (emoji !== '😂' && emoji !== '🥹') return null;
    if (message.kind === 'selfie' && emoji === '😂') return {kind:'text',text:album.laugh[shot]};
    if (message.kind === 'photo' && emoji === '😂') return {kind:'text',text:photoJokes[id][shot]};
    if (picture(message.kind)) {
      const words = pictureDetail(id,message.kind,shot);
      return {kind:'text',text:emoji === '🥹' && bond > 0 ? '너한테 보여 주길 잘했다. '+words : words};
    }
    if (message.kind === 'sticker' && Object.hasOwn(stickers,message.text)) {
      return emoji === '🥹' ? {kind:'sticker',text:'🫶'} :
        {kind:'text',text:['그 싹, 나 닮았어? ㅋㅋ','달 보내고 나도 하품했어.','하트 그리면서 나도 피식했어.','찻잔은 내가 들게. 웃다가 김 다 빠지겠다.','발도장 찍다가 한 발로 서 있었어.','곰돌이 대신 내가 손 흔드는 중이야.'][stickers[message.text].index]};
    }
    if (message.text === voices[id].game) return {kind:'text',text:voices[id].detail};
    if (emoji === '🥹') return {kind:'text',text:album.heart};
    return {kind:'text',text:message.text === voices[id].day ? postscripts[id][0] : '나까지 웃었어 ㅋㅋ'};
  }

  function reply(id, input = {}) {
    const {bond = 0, turn = 0, kind = 'text', text = '', quoted = '', memory = '', routine = '', previous = '', quotedKind = '', lastIncomingKind = ''} = input;
    if (!Object.hasOwn(voices, id)) id = 'mugi';
    const voice = voices[id];
    const context = quoted || previous;
    const choose = (...lines) => pick(lines, turn, previous);
    const say = (words, reaction) => reaction ? {text:words, reaction} : {text:words};
    const plain = text.trim().toLowerCase();
    const short = plain.replace(/[\s~!?.,…♡♥]+/g, '');
    const negative = !/[?？]/.test(plain) && /^(아니(?:야|요)?|싫어|싫다|됐어|안할래|다음에|패스|괜찮아)$/.test(short);
    const follow = /^(?:응+|웅+|네|ㅇㅇ|좋아|좋지|그래|그럴래|해볼래|해줘|보여줘|맞아|오+|헐|진짜(?:로)?|정말(?:로)?)$/.test(short) ||
      /^(?:아|근데|근데그건)?(?:왜(?:그래|그랬어|그랬는데|그런데|그런거야|그런거지|그렇게된거야|그렇게됐어|그랬던거야|지|야|요)?|어째서|이유가뭐야|무슨(?:뜻|말)(?:이야|인데|이지|일까)|그게(?:뭐야|뭔데|뭐지|무슨(?:뜻|말)(?:이야|인데|이지))|그다음(?:은|엔|엔어떻게됐어|에어떻게됐어)?|더(?:말해줘|얘기해줘|궁금해)|그래서(?:어떻게(?:됐어|됐는데|된거야|되었어)|그다음은|뭐했어)?|뭔데|뭐야|어떤거|어떻게(?:된거야|그렇게됐어|됐어)?)$/.test(short);

    const sticker = Object.hasOwn(stickers, plain) ? stickers[plain] : null;
    if (sticker) {
      const line = stickerReplies[id][sticker.index];
      return say(line === previous ? sticker.again : line, sticker.reaction);
    }
    if (kind === 'sticker') return say(voice.sticker, voice.emote);
    // The shared classifier runs before this voice in every channel and tells a figure of speech ("창피해서 죽고 싶어")
    // from a real wish. When it has passed the line, this older word match does not overrule it; it stays as the net for
    // a page where the classifier is missing.
    const sharedPassed = !!window.KkulDialogue?.riskLevel && !window.KkulDialogue.riskLevel(text, []);
    if (!sharedPassed && /(죽고싶|자살하고싶|자해하고싶|목숨을끊고싶)/.test(short) && !/싶(지않|진않|은건아|은게아)/.test(short)) {
      return say('말해 줘서 고마워. 지금 다칠 것 같으면 가까이에 있는 사람에게 바로 알려 줘. 밤 문자 아래에 바로 도움받는 연락처도 있어.');
    }
    const gameIsOpen=context===voice.game || context===voice.detail || voice.choices.some(([, , answer])=>context===answer);
    const gameAnswer=gameIsOpen && (follow || negative || voice.choices.some(([,pattern])=>pattern.test(plain)) || /첫 ?번째|두 ?번째|[12]번|후자|전자/.test(plain));
    const authoredFollow=(follow || negative) && [voice.favorite,voice.day,voice.familiar,voice.close,voice.secret].includes(context);
    const mediaFollow=picture(quoted?quotedKind:lastIncomingKind) && (follow || /이게뭐|뭘찍|뭐찍|얼굴어디|어디서찍|무슨사진|뭐가보여/.test(short));
    // "내가 좋아하는 색깔이 뭐였지?" asks what the player said, not what the resident likes.
    const askingBack=/(?:내가|내\s+[가-힣]|나의)/.test(text) && /기억|알아|뭐였|였지|했지|했더라|랬지|더라/.test(short);
    // A line the everyday tables answer for this resident ("좋아하는 주민 있어?") is not one of the old fixed intents.
    const everydayKey=window.KkulEveryday?.detect?.(text,{id}),everydayOwn=!!everydayKey&&!!window.KkulEverydayLines?.lines?.[everydayKey]?.[id]?.length;
    const legacyIntent=!askingBack && !everydayOwn && /같이놀|놀자|놀래|놀이|퀴즈|골라볼|취향|좋아하는|뭘좋아|비밀|속마음|^(?:ㅎㅇ|하이|안녕|오랜만)[!?~.]*$/.test(short);
    // "사진 잘 나왔어?" is answered from the keepsake record, never from a guess.
    if(kind==='text' && !quoted && /사진.{0,6}(?:잘\s*나왔|잘\s*찍혔|잘\s*나온)/.test(text)){const honest=photoHonesty(id,text,true);if(honest)return honest;}
    if(kind==='text' && !gameAnswer && !authoredFollow && !mediaFollow && !legacyIntent){
      const linked=window.KkulConversation?.reply(id,input);
      // The everyday layer sees what the old engine would say and replaces only a weak or wrong answer.
      const everyday=window.KkulEveryday?.answer?.(id,text,input.history,{channel:input.channel,place:input.place,linked,turn,bond,previous,quoted,kind,night:!!input.night});
      if(everyday)return everyday;
      if(linked)return linked;
    }
    const K = window.KkulConversation, said = K?.farewell?.(plain);
    if (K && (said === 'rest' || said === 'later')) return {...say(K.line(id, said === 'rest' ? 'quiet' : 'later', turn, previous)), closing:true};
    if (/잠(?:이|을)?(?:안와|안오|못자)|잠들기(?:어렵|어려)|밤새뒤척/.test(short)) {
      return say('아직 잠이 안 오는구나. '+voice.comfort+' 잠이 와도 인사는 생략해도 돼.');
    }
    if (!/[?？]/.test(plain) && /잘자|잘게|잘래|자러갈|이만쉴|쉬러갈|굿나잇/.test(short)) return say(voice.bye, '🌙');
    if (/(피곤|힘들|지쳤|지쳐|지친|걱정|지끈|속상|우울|슬퍼|외로워|불안|무서워|스트레스|짜증|연구.{0,5}안[돼되]|논문.{0,5}막혀|내가싫어|내탓)/.test(short) &&
        !/(안피곤|안힘들|걱정없|안슬퍼|안외로워|피곤하지않|힘들지않|걱정하지마|우울하지않)/.test(short)) {
      const feeling=/내가싫어|내탓/.test(short)?'마음이 자꾸 네 탓이라고 하는구나. ': /발표/.test(short)?'발표 생각이 마음 한구석에 남아 있구나. ':
        /연구|논문/.test(short)?'하루 종일 매달렸는데 마음처럼 안 되면 참 지치지. ':'';
      return say(feeling+(previous===feeling+voice.comfort?'응. 말이 더 안 떠올라도 여기 같이 있을게.':voice.comfort));
    }

    const sourceKind = quoted ? quotedKind : lastIncomingKind;
    const pictureQuestion = /이게(?:뭐|무슨)|뭘찍|뭐(?:찍은|찍었)|어디(?:서|있어)|얼굴(?:이)?어디|뭐가보여|무슨사진|어떻게찍/.test(short);
    if ((follow || pictureQuestion) && !negative && picture(sourceKind)) {
      const shot = albums[id][sourceKind].indexOf(context);
      if (shot >= 0) return say(pictureDetail(id,sourceKind,shot));
    }
    if (context === voice.game || context === voice.detail) {
      // In “토끼 말고 여우” the part after 말고 is the choice.
      const chosen = plain.split(/말고|빼고/).at(-1);
      const matches = voice.choices.filter(([, pattern]) => pattern.test(chosen));
      const ordinal = /^(?:첫 ?번째|전자|1번)/.test(chosen) ? 0 : /^(?:두 ?번째|후자|2번)/.test(chosen) ? 1 : -1;
      const choice = ordinal >= 0 ? voice.choices[ordinal] : matches.length === 1 ? matches[0] : null;
      if (choice && !/(싫|별로|아니|아냐)/.test(chosen)) return say(choice[2], voice.emote);
    }
    if (follow || negative) {
      const continuation = continueStory(id, voice, context, negative);
      if (continuation && (!negative || context === voice.game || context === voice.detail)) return say(continuation);
      if (negative) return say(window.KkulConversation?.line(id, 'drop', turn) || choose('알겠어. 그 얘기는 여기까지!', '응, 다른 이야기 듣고 싶어.'));
      if (context === voice.favorite) return say(favoriteNotes[id]);
      if (context === voice.comfort) return say('응. 말이 잘 안 떠오르면 잠깐 조용히 있어도 돼.');
      if (context === voice.secret) return say('응. 이건 너한테 얘기하고 싶었어.', '💚');
      if (context === memory && memory) return say('같이 놀았던 걸 문자로 쓰니까 그때 표정까지 생각났어.');
      if (quoted) return say('그 말의 어느 부분이 궁금했어?');
      return say(window.KkulConversation?.line(id, 'listen', turn, previous) || choose('응, 듣고 있어.', '어느 얘기인지 알겠어.'));
    }

    if (/오늘뭐|뭐했|뭐해|뭐하|뭐하고|어떻게지냈|오늘어땠|근황|하루어땠/.test(short)) {
      if (routine && routine !== previous) return say(routine);
      if (memory && memory !== previous) return say(memory);
      return say(choose(voice.day, bond ? voice.familiar : postscripts[id][0]));
    }
    if (/뭐가좋아|뭘좋아|좋아하는|취향|제일좋|요즘뭐/.test(short)) {
      return say(choose(voice.favorite, favoriteNotes[id]));
    }
    if (/놀자|놀래|놀이|같이놀|심심|퀴즈|골라볼/.test(short)) return say(voice.game);
    if (/비밀|속마음/.test(short)) {
      return say(bond === 2 ? choose(voice.close, voice.secret) : bond === 1 ? voice.familiar : voice.favorite);
    }
    // a greeting word inside a longer line ("안녕 나 오늘 기분 안좋아") is not a greeting: that line has its own point
    if (/보고싶|반가워|오랜만|안녕|하이|ㅎㅇ/.test(short) && short.replace(/보고싶|반가워|오랜만|안녕하세요|안녕|하이|ㅎㅇ/g, '').length <= 6) {
      if (bond === 2) return say(choose('왔구나. '+voice.close, voice.familiar), '💚');
      return say(choose(bond ? voice.familiar : '반가워! '+voice.day, voice.game));
    }
    if (/고마|고맙|감사|좋아해|사랑해|귀여워|귀엽|멋있|멋져/.test(short)) {
      return say(bond ? choose(voice.close, window.KkulConversation?.line(id, 'thanks', turn, previous) || voice.close) : (window.KkulConversation?.line(id, 'thanks', turn, previous) || '고마워.'), '💚');
    }
    if (/웃겨|웃기|재밌|재미있|하하|🤣|😂/.test(plain) && !/웃기지\s*(?:마|말)|안\s*웃/.test(plain) || /^[ㅋㅎ\s!?.~]+$/.test(plain)) {
      // A bare laugh or a line that says it was funny; a laugh that only softens a longer remark is not answered as a joke.
      return say(window.KkulConversation?.line(id, 'laugh', turn, previous) || choose('나도 웃었어.', '웃음이 나네.'), '😂');
    }
    if (/성공|해냈|끝냈|신나|행복|기쁘|기뻐|합격|뿌듯/.test(short)) {
      return say(window.KkulConversation?.line(id, 'glad', turn, previous) || choose('잘됐다.', '나도 기뻐.'), '💚');
    }
    if (/어떡|어쩌|괜찮을까|되겠지|아니겠지|떨어지면|못\s*하면|망하면|틀리면/.test(plain) && window.KkulConversation) {
      return say(window.KkulConversation.line(id, 'nervous', turn, previous));
    }
    if (/[?？]|어디|언제|누구|어떻|무엇|뭐야|몇|무슨|알아$/.test(plain)) {
      const own = window.KkulConversation ? [window.KkulConversation.line(id, 'unsure', turn, previous), window.KkulConversation.line(id, 'unsure', turn + 1, previous)].filter(Boolean) : [];
      return say(own.length ? pick(own, turn, previous) : '그건 잘 모르겠어.');
    }
    if (quoted) return say(window.KkulConversation?.line(id, 'listen', turn + 1, previous) || '응, 그 얘기.');
    return say(window.KkulConversation?.line(id, 'listen', turn + 2, previous) || choose('그랬구나.', '응, 듣고 있어.'));
  }

  window.KkulDMVoice = {opening, reply, nightHello, suggestions, attachment, onReaction, keptPhoto};
})();

