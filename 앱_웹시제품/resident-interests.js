/* The things neighbours enjoy off duty. A taste isn't a claim that an event happened.
   Only these public descriptions go into a model prompt. Keep chat state in its own thread. */
(() => {
  'use strict';
  // First pick, why it stuck, a detail they would tell a friend. A second interest
  // lets them change the subject without losing their old village hobby.
  const people = {
    mugi: {
      main:'game', tag:'농장 게임', side:'허브 키우기',
      intro:'나 요새 농장 게임 해! 게임에서도 물 주고 있더라, 나.',
      why:'씨앗은 다 똑같이 생겼는데 싹 나면 다 다르거든. 그게 좋아.',
      detail:'나는 밭보다 꽃밭이 더 커 ㅎㅎ',
      off:'화분 흙 만지다가 손 씻고 또 화분 만져.',
      other:{sport:'난 배드민턴! 바람 불면 셔틀콕 찾으러 다녀야 돼 ㅋㅋ',news:'꽃 언제 피나 궁금해서 동네 소식 자주 봐.',idol:'나도 안무 따라 해! 손만 ㅎㅎ',music:'밴드 노래 좋아해. 특히 기타 소리!'}
    },
    bami: {
      main:'music',tag:'새벽 라디오',side:'편지 쓰기',
      intro:'라디오 들어. 사연도 가끔 써.',
      why:'모르는 사람 하루를 잠깐 듣는 게 좋더라.',
      detail:'신청곡 나오기 직전이 제일 좋아.',
      off:'편지 써. 보내는 건 한참 뒤고.',
      other:{sport:'가끔 야구 중계 들어. 라디오로.',game:'퍼즐 좋아해. 시간제한 없는 거.',news:'동네 소식만 가끔 읽어.',idol:'응. 목소리만 듣고도 누구인지 알게 되더라.'}
    },
    nabi: {
      main:'game',tag:'협동 게임',side:'쿠키 굽기',
      intro:'협동 게임. 친구랑 하면 꼭 한 명이 사고 침.',
      why:'망해도 둘이 망하면 웃기거든 ㅋㅋ',
      detail:'참고로 그 한 명은 보통 나임.',
      off:'쿠키 구움. 먹는 데까지가 취미.',
      other:{sport:'보는 건 좋아함. 뛰는 건 선수한테 맡길게.',news:'게임 패치 소식도 뉴스 쳐줌?',idol:'무대도 보는데 난 자체 예능이 더 웃김 ㅋㅋ',music:'게임 음악 많이 들어. 첫 소절부터 손이 움직임.'}
    },
    dori: {
      main:'sport',tag:'축구',side:'종이배 접기',
      intro:'나 축구! 보는 것도 좋고 뛰는 것도 좋아!',
      why:'패스 한 번에 다 같이 우르르 뛰잖아. 그때부터 나도 들썩거려!',
      detail:'특히 골 넣고 다 같이 달려가는 거! 그거 진짜 좋아해.',
      off:'종이배 접어! 아, 멀리 가는 모양이 따로 있거든.',
      other:{game:'응! 같이 하는 레이싱 게임! 지름길 찾는 게 재밌어.',news:'스포츠 뉴스! 골 장면은 또 봐도 좋아.',idol:'응원법 따라 하는 거 좋아해! 목소리 크면 자신 있지!',music:'응원가! 여럿이 한꺼번에 부르면 더 좋아!'}
    },
    tori: {
      main:'sport',tag:'야구',side:'둥근 돌 모으기',
      intro:'야구! 난 9회까지 다 봐. 진짜 다 봐.',
      why:'두 아웃부터 뒤집을 수도 있잖아. 그래서 못 끄겠어.',
      detail:'근데 만루일 땐 가끔 눈 가려. 소리는 다 듣고.',
      off:'동글동글한 돌 모아. 딱 하나만 고르는 게 어렵더라.',
      other:{game:'야구 게임도 해. 투수 할 때만 좀 진지해져.',news:'스포츠면부터 봐. 순위표는 한쪽 눈만 뜨고.',idol:'응원봉 구경하는 거 좋아해. 팀마다 모양이 다 다르더라?',music:'응원가 좋아해. 상대 팀 것까지 외워 버렸어.'}
    },
    nunu: {
      main:'food',tag:'간식 만들기',side:'구름 구경',
      intro:'요즘은 푸딩 만들어어. 흔들리는 거 보는 게 좋아.',
      why:'숟가락으로 톡 치면 한참을 흔들려 ㅎㅎ',
      detail:'난 위에 캐러멜 쪼끔 쓴 게 좋아아.',
      off:'누워서 구름 봐아. 가끔 눈 감고도 봐.',
      other:{sport:'나는 천천히 걷는 게 좋더라아.',game:'응… 퍼즐 맞추다 잠들어도 되는 거.',news:'날씨만 봐아. 햇볕 좋으면 밖에 누우려고.',idol:'무대보다 먹방 먼저 찾아봐아 ㅎㅎ',music:'나는 낮은 목소리로 부르는 노래가 좋아아.'}
    },
    bibi: {
      main:'sport',tag:'수영',side:'물수제비',
      intro:'수영. 요즘은 배영이 좋아.',
      why:'하늘 보면서 갈 수 있잖아.',
      detail:'평영도 해. 느긋하게 갈 땐 그게 편해.',
      off:'물수제비 뜨지. 납작한 돌만 있으면 돼.',
      other:{game:'레이싱. 코너 도는 맛이 있어.',news:'경기 결과만 봐.',idol:'가끔 봐. 칼군무 좋던데.',music:'박자 센 거. 운동할 때 들어.'}
    },
    dot: {
      main:'news',tag:'우주 소식',side:'접사 사진',
      intro:'우주 뉴스 봐. 망원경 사진 뜨면 크게 키워 봐.',
      why:'사진 구석에 있는 점 하나가 은하일 수도 있대.',
      detail:'나는 토성 고리 옆에 작은 달들 찾는 게 재밌어.',
      off:'사진 찍어. 물방울 안에 뭐가 비치는지 보려고.',
      other:{sport:'아주 느리게 돌려주는 장면 좋아해. 공이 찌그러지잖아.',game:'숨은 그림 찾기. 맨 끝 구석부터 봐.',idol:'무대 조명 바뀌는 타이밍을 자꾸 보게 돼.',music:'이어폰 끼면 왼쪽 오른쪽 소리가 다른 곡이 좋아.'}
    },
    podo: {
      main:'news',tag:'동네 뉴스',side:'추리소설 읽기',
      intro:'요즘은 동네 기사 찾아봐. 오래된 가게 이야기 같은 거.',
      why:'자주 지나던 골목도 사연을 알고 나면 좀 달라 보여.',
      detail:'같은 자리의 옛날 사진이 같이 실리면 오래 보게 돼.',
      off:'추리소설 읽어. 범인 맞히는 건 영 소질이 없어.',
      other:{sport:'야구 좋아해. 기록 보는 재미가 있거든.',game:'이야기 긴 게임을 좋아해. 결말이 여럿이면 더 좋고.',idol:'잘은 몰라. 가사 좋다고 들으면 찾아보는 정도.',music:'가사부터 읽어. 노래로 들으면 다르게 들려서.'}
    },
    sori: {
      main:'music',tag:'라이브 영상',side:'차 우리기',
      intro:'공연 영상 찾아봐… 작은 공연장에서 찍은 거.',
      why:'노래 끝나고 박수 나오기 전, 딱 그만큼 조용해지는 게 좋아.',
      detail:'기타 한 대 놓고 부르는 걸 자주 들어.',
      off:'차 우려 놓고 하늘 봐. 식어도 맛있어.',
      other:{sport:'산책도 쳐주면… 응.',game:'천천히 마을 꾸미는 게임 좋아해.',news:'날씨 소식은 챙겨 봐. 비 오는 날 좋거든.',idol:'응… 앉아서 라이브로 불러 주는 영상 좋아해.'}
    },
    miyu: {
      main:'idol',tag:'아이돌 직캠',side:'리본 고르기',
      intro:'요즘 직캠 봐. 한 번만 보려고 켜는데 꼭 세 번은 보더라.',
      why:'같은 안무도 누가 추느냐에 따라 느낌이 완전 달라.',
      detail:'난 센터 바뀔 때 뒤로 빠지는 멤버 표정도 봐.',
      off:'리본 고르지. 같은 분홍도 다 달라.',
      other:{sport:'피겨 좋아해. 음악이랑 동작이 딱 맞을 때.',game:'꾸미는 게임은 해. 기본 의상으론 못 다니겠어.',news:'공연 소식만 골라 봐. 예매 날짜는 중요하니까.',music:'도입부부터 귀에 꽂히는 곡. 후렴까지 잘 안 기다려.'}
    },
    jadu: {
      main:'idol',tag:'무대 의상',side:'장신구 만들기',
      intro:'아이돌 무대 의상 찾아봐! 같은 곡인데 매번 다르더라.',
      why:'다 같이 입으면 한 팀인데 한 명씩 보면 성격이 보여.',
      detail:'옷은 똑같아도 귀걸이 하나씩 다르게 해 놓은 거 있지!',
      off:'친구들한테 어울릴 만한 팔찌 만들어. 색 고르는 게 제일 재밌어.',
      other:{sport:'배구 좋아해! 실수해도 다들 모여서 등 두드려 주잖아.',game:'같이 다니는 게임! 친구 위험하면 내가 제일 먼저 뛰어가.',news:'공연이랑 전시 소식 챙겨 봐. 같이 보러 갈 사람도 떠오르고.',music:'친구랑 파트 나눠 부를 수 있는 노래 좋아해!'}
    }
  };

  // Subjects identify the conversation; facets track what the friend means by
  // "그거" within it. Last-mentioned wins for "X 말고 Y", even within one genre.
  const lexicon = [
    ['sport','sport',/스포츠|운동(?:경기|종목|은|도|을|이|하는|뭐|좋아|해|하니|$)|구기종목/],
    ['sport','ball',/야구(?!나|요)|크보|kbo|홈런|야구장|[1-9]회[말초]|만루|끝내기|삼진|시구/],
    ['sport','soccer',/축구|풋살|골키퍼|pk전|프리미어리그|해트트릭|손흥민|챔스|승부차기/],
    ['sport','swim',/수영|배영|평영|접영|자유형/],
    ['sport','court',/농구|배구|덩크슛|서브에이스|배드민턴|테니스|탁구|피겨|러닝|볼링|마라톤/],
    ['game','game',/게임|(?<![가-힣])겜|(?<=너|난|나|슨|소|는|도|뭘|떤|즘|새)겜|무슨겜|뭔겜|어떤겜|보드겜|온라인겜|콘솔겜|모바일겜|컴겜|비디오겜|e스포츠|롤(?:체|하|해|좋아|한판|도해)|랭크|랭겜|솔랭|듀오|스팀겜|rpg|fps|발로란트|오버워치|마인크래프트|마크해|롤토체스|배그/],
    ['game','coop',/협동|멀티플레이|팀플겜|협력게임|협동겜/],
    ['game','farm',/농장(?:게임|겜)|농사(?:게임|겜)|스타듀밸리|스타듀|동물의숲|동숲|마을꾸미기게임/],
    ['game','horror',/공포(?:게임|겜)|호러(?:게임|겜)/],
    ['game','race',/레이싱|카트라이더/],
    ['news','news',/뉴스|시사(?:프로|관심|이슈)|신문|헤드라인|기사(?:를|는|도)?(?:좀)?(?:읽|봤|보는|같|봐|챙겨|중에|추천|찾아|제목)/],
    ['news','space',/우주(?:뉴스|소식|기사|사진|영상)|천문학|망원경|토성|은하수|천체사진/],
    ['news','town',/동네(?:소식|기사|뉴스)|지역(?:신문|소식|뉴스)/],
    ['news','economy',/주식(?:기사|뉴스)|경제(?:기사|뉴스|신문)/],
    ['idol','idol',/아이돌|아돌|무대(?:볼때|볼땐|좋아|보는|영상을|영상|봐|에서|챙겨|를봐)|케이팝|k-?pop|보이그룹|걸그룹|입덕|덕질|팬질|직캠|포카|포토카드|팬굿즈|컴백|팬미팅|콘서트|티켓팅|팬싸|응원봉|엔딩요정|음방|음악방송|최애멤버|최애그룹/],
    ['idol','vocal',/보컬|가창력/],
    ['idol','dance',/안무|군무|춤선|퍼포먼스|댄스브레이크|춤추는거/],
    ['idol','style',/무대의상|무대옷|무대착장|무대코디/],
    ['music','band',/밴드|인디밴드/],
    ['music','music',/플리|플레이리스트|음악|노래(?:가사|듣|좋|도|뭐|보|취향|추천|들|중|가|를|$)|밴드|힙합|발라드|인디음악|재즈|락밴드|최애곡|라이브영상|라디오/],
    ['food','bake',/베이킹|빵굽|빵만들|쿠키굽|쿠키만들|푸딩만들|간식만들|제과제빵/],
    ['movie','movie',/드라마|영화|애니메이션|넷플릭스|웹툰|시리즈물/]
  ];
  // Compile once. Multiple mentions in one class matter ("A 말고 B").
  const matchers=lexicon.map(([family,key,re])=>[family,key,new RegExp(re.source,'g')]);
  const names={sport:'스포츠',game:'게임',idol:'아이돌',news:'뉴스',music:'음악',food:'베이킹',movie:'영화',court:'운동',ball:'야구',soccer:'축구',swim:'수영',coop:'협동 게임',farm:'농장 게임',horror:'공포 게임',race:'레이싱 게임',space:'우주 소식',town:'동네 기사',economy:'경제 뉴스',band:'밴드',vocal:'보컬',dance:'안무',style:'무대 의상',bake:'베이킹'};
  const signature={tori:'ball',dori:'soccer',bibi:'swim',mugi:'farm',nabi:'coop',podo:'town',dot:'space',miyu:'dance',jadu:'style',nunu:'bake'};
  const categoryOf=k=>lexicon.find(([,key])=>key===k)?.[0];
  const flatten=s=>String(s||'').toLowerCase().replace(/[\s,.!~…?？ㅋㅎㅠㅜ"'‘’“”]+/g,'');
  function parse(raw,prev){
    // Preserve the word boundary of the short form before whitespace is removed.
    const s=flatten(raw.replace(/(^|\s)겜/g,'$1게임'));
    const hits=[];
    for(const [family,key,re] of matchers){
      for(const m of s.matchAll(re))hits.push({family,key,word:m[0],at:m.index});
    }
    hits.sort((a,b)=>a.at-b.at||b.word.length-a.word.length);
    const terms=hits.filter((h,i)=>!hits.slice(0,i).some(o=>o.at+o.word.length>h.at));
    let hit=terms.at(-1);
    if(terms.length>1&&/보다|말고|아니라|아니고|대신|정정/.test(s)){
      const from=Math.max(...['보다','말고','아니라','아니고','대신','정정'].map(x=>s.lastIndexOf(x)));
      // A correction marker can also close the sentence. Only a trailing
      // comparison or exclusion ('X가 Y보다', 'X, Y 말고') reverses the two references.
      if(from>=hit.at+hit.word.length&&/^(?:보다|대신|말고|아니라|아니고)/.test(s.slice(from)))hit=terms.at(0);
    }
    if(!hit&&prev){
      const sub=prev.family==='game'?[['horror',/공포|호러/],['farm',/농사|농장/],['coop',/같이하는거|둘이하는거/]]:
        prev.family==='idol'?[['style',/옷|의상|코디|착장/],['dance',/춤|동작/]]:[];
      for(const [key,re] of sub)if(re.test(s))hit={family:prev.family,key};
    }
    return {s,hit,terms};
  }
  function topicHistory(id,history){
    const rows=[],said=[];
    const recent=(history||[]).slice(-32);
    let distance=0;
    for(let i=recent.length-1;i>=0;i--){
      const m=recent[i];
      if(!m||m.from!=='pal'||m.id&&m.id!==id&&!m.id.startsWith('send/'+id+'/'))continue;
      if(m.source==='safety'||m.source==='settings'||m.at&&Date.now()-m.at>6*3600000)break;
      if(said.length<5)said.push(m.text);
      const topic=m.beat?.interest;
      if(!topic&&closingCue.test(flatten(m.text)))break;
      if(topic&&topic.id===id&&Object.hasOwn(names,topic.key)&&categoryOf(topic.key)===topic.family)
        rows.push({...topic,distance});
      distance++;
    }
    return {rows,said};
  }
  function profile(id,text){
    const p=people[id]; if(!p)return '';
    const {s,hit}=parse(text);
    if(!hit&&!asksInterests(s))return '';
    const side=hit&&hit.family!==p.main?p.other[hit.family]:'';
    return '쉬는 날 즐기는 것: '+p.tag+', '+p.side+'. '+(side||p.why);
  }
  const asksInterests=s=>/취미|관심사|뭐에(?:꽂|빠|관심)|뭐(?:가|를|에)?(?:젤|제일|가장|요새|요즘)?(?:좋아|재밌|재미있|즐겨)|뭘(?:젤|제일|가장)?좋아|어떤(?:거|걸|걸제일)좋아|관심있는(?:거|게|건|것|쪽|분야|주제)|관심(?:분야|가는|많은)|취미생활|요즘빠진|요새빠진|쉬는날|(?:쉴때|심심할때)(?:주로|보통|는)?뭐|시간날때|취향이뭐|요새뭐하고놀|요즘뭐하고놀|(?:요새|요즘|최근에)(?:뭐가|뭐|제일|가장)?(?:재밌|재미있|즐기는|좋아하는|푹빠진|자주하는|하고놀|꽂힌|관심)|평소(?:에)?뭐(?:하고|해|하며|하니|하냐)|여가시간|어디에빠|요새즐겨|즐겨듣는|즐겨보는|덕질하는거|요새꽂힌/.test(s);
  const style=id=>['nabi','tori'].includes(id)?0:['mugi','dori','jadu'].includes(id)?1:['bami','podo','sori','nunu'].includes(id)?2:3;
  // Side interests have a viewpoint even when the resident isn't a fan.
  function perspective(id,key,kind){
    const p=people[id],group=style(id),f=categoryOf(key);
    const pick=(...x)=>x[group];
    const focus=signature[id]||p.main;
    if(key===focus||key===p.main)return p[kind];
    if(kind==='intro'){
      const specific={
        ball:pick('야구는 직관이 좋지. 먹을 것도 많고 ㅋㅋ','응! 안타 치면 다 같이 일어서는 거 재밌어!','야구는 라디오로 듣는 게 편하더라.','가끔 봐. 특히 접전일 때.'),
        soccer:pick('패스는 자신 있음. 슛은… 다음 질문.','나 골 들어가면 같이 소리 질러!','축구는 다른 사람이랑 같이 볼 때가 좋아.','큰 경기만 가끔 봐.'),
        swim:pick('수영보단 물에 둥둥 떠 있는 쪽 ㅋㅋ','응! 난 물장구부터 치게 돼.','천천히 물에 뜨는 게 좋아.','수영은 잘 못해. 보는 건 좋아해.'),
        court:pick('보는 쪽이 편하긴 해 ㅋㅋ','경기장 응원 소리만 들어도 들떠!','경기 규칙을 많이 알지는 못해.','가끔 봐. 자세에 눈이 가.'),
        horror:pick('공포 게임? 나 문 열 때마다 일시 정지함.','나 혼자선 못 해! 옆에서 같이 소리 질러 줄 사람 필요해.','나는 소리부터 줄여…','난 구경만 할래. 놀라는 건 싫어.'),
        farm:pick('농장 게임은 농사 안 짓고 집 꾸미다 끝남.','좋아! 밭보다 동물 이름 짓는 데 시간 더 써.','작물 자라는 거 가만히 보는 게 좋더라.','농장 게임은 꾸미는 맛이지.'),
        coop:pick('둘이 하는 겜 좋아해. 잘한다고는 안 했어.','같이 깰 때가 제일 재밌어!','천천히 같이 맞추는 퍼즐이 좋아.','역할 나눠서 하는 게 좋아.'),
        race:pick('레이싱? 코너만 없으면 자신 있음.','나 지름길 찾는 거 좋아해!','빨리 달리는 건 좀 어렵더라.','자동차 고르는 게 재밌어.'),
        band:pick('나도 드럼 나오면 책상 두드림 ㅋㅋ','밴드 좋아해! 특히 베이스!','작은 공연장에서 듣는 기타가 좋아.','난 합주할 때 눈 마주치는 거 좋더라.'),
        vocal:id==='miyu'?'난 춤부터 보는데, 라이브가 좋으면 계속 보게 돼.':pick('고음 나오면 나까지 숨 참음.','라이브로 듣는 목소리 진짜 좋지!','나도 낮은 목소리가 편하더라.','노래 잘하면 귀가 먼저 알아.'),
        dance:id==='jadu'?'난 안무 볼 때도 치맛자락이 어떻게 퍼지는지 보게 돼.':pick('안무? 보고 있을 땐 나도 할 수 있을 것 같지 ㅋㅋ','동작 딱 맞는 부분은 돌려 봐!','손끝까지 맞는 거 신기하더라.','박자 딱 맞으면 눈이 가.'),
        style:id==='miyu'?'난 춤출 때 선이 잘 보이는 옷이 좋아.':pick('주머니가 진짜인지 은근 궁금함.','색 맞춰 입은 거 보면 눈이 가!','옷이 바뀌면 같은 노래도 달라 보여.','색 조합을 먼저 봐.'),
        economy:'경제 쪽은 챙겨 보진 않아.',town:'동네에 새로 생긴 가게 소식은 가끔 봐.',space:'우주 사진은 나도 한참 봐. 색이 참 신기해.',
        movie:pick('난 코미디. 웃긴 장면은 꼭 한 번 더 돌려 봄.','난 모험 이야기 좋아해!','잔잔한 일상물이 좋아.','난 반전 있는 거. 결말은 비밀로 해 줘.'),
        bake:pick('막 구운 거 반은 내가 먹음.','난 빵이 부풀 때가 좋아!','빵 굽는 냄새가 좋아.','난 만드는 것보단 먹는 쪽.')
      };
      return specific[key]||p.other[f]||p.intro;
    }
    const extra={
      sport:['막판에 뒤집히면 그게 제일 재밌어.','끝나고 서로 끌어안는 거 보면 나도 신나!','같이 보면 규칙을 몰라도 재밌더라.','접전이면 눈을 못 떼겠어.'],
      game:['하다가 친구랑 웃긴 일 하나 생기면 그게 제일 오래감.','혼자 할 땐 몰랐던 길을 친구가 찾아 주기도 하거든!','잠깐 다른 데 다녀온 기분이 들어.','내가 고른 대로 달라지는 게 좋아.'],
      news:['길게 읽진 않아. 궁금한 것만 콕 집어서 봐.','아는 얘기가 나오면 괜히 더 보고 싶더라!','결과보다 어떻게 그렇게 됐는지가 궁금해서.','관심 있는 소식만 바로 찾아봐.'],
      idol:['무대에선 멋있다가 끝나면 갑자기 허당인 게 웃김.','표정이 확 달라질 때 진짜 멋있어!','한 노래인데도 목소리가 바뀌면 분위기가 달라지잖아.','연습한 티가 나잖아. 그게 좋아.'],
      music:['어느 순간 내가 따라 부르고 있더라니까.','들으면 나도 모르게 박자를 타거든!','여운이 오래가서.','첫 소절 들으면 바로 알겠더라.'],
      food:['따뜻할 때 한 입이 제일 맛있거든.','기다리다가 냄새가 딱 바뀌는 순간이 있어!','집 안에 좋은 냄새가 남잖아.','갓 구운 건 다르잖아.'],
      movie:['나중에 친구랑 장면 하나로 오래 떠들 수 있잖아.','내가 거기 같이 있는 기분이라서!','다 보고 나서도 장면이 떠올라.','다음 장면이 궁금해지거든.']
    };
    return extra[f]?.[group];
  }

  // Each personal anecdote has an answer, a second angle and a way of laughing
  // about it. The latter two are only eligible after the setup was actually said.
  const anecdotes={
    mugi:['기르고 싶은 게 너무 많아. 밭이 또 모자라!','한 칸만 더 심자고 나랑 맨날 약속해.','아 들켰다 ㅎㅎ'],
    bami:['보내기 버튼 앞에서 매번 망설여.','읽어 줄까 봐도 떨리고 안 읽어 줄까 봐도 떨려.','…좀 부끄럽잖아.'],
    nabi:['나임.','친구 살리러 갔다가 내가 먼저 누움.','바로 들켰네 ㅋㅋ'],
    dori:['응! 가만히 보려 해도 발이 먼저 나가!','난 공격보단 패스 찔러 주는 쪽이 좋아.','너도 같이 뛰었을걸? ㅋㅋ'],
    tori:['응. 끝났다고 하기 전엔 안 끝난 거잖아.','불리할 때 이기면 더 짜릿하거든.','안 보려고 해도 손가락 사이로 보이더라고 ㅋㅋ'],
    nunu:['응… 흔들어 보다가 다 먹어버려어.','그릇에 남은 캐러멜까지 싹 긁어 먹어.','한 입만 더…라는 게 잘 안 돼 ㅎㅎ'],
    bibi:['배영. 딱 하나만 고르면.','물속에 귀가 잠기면 조용해져.','응. 물 밖보다 편할 때도 있어.'],
    dot:['사진을 계속 확대하다 보면 점만 남아.','우주 사진이랑 물방울 사진이 가끔 닮았어.','그냥 점일 수도 있고 ㅎㅎ'],
    podo:['오래된 가게 주인이 직접 들려주는 얘기가 좋아.','특히 가게 이름을 왜 그렇게 지었는지.','…그래서 신문 한 장 넘기는 게 느려.'],
    sori:['응… 박수 소리까지 다 들어.','가끔 작은 헛기침도 들려. 진짜 거기 있는 것 같아.','그 잠깐이 은근 길어 ㅎㅎ'],
    miyu:['응. 처음엔 다 같이, 그다음엔 한 명씩. 마지막은 그냥.','난 시선이 먼저 가. 눈빛 바뀌는 순간이 있거든.','…세 번이면 많이 참은 건데.'],
    jadu:['응! 같은 노래도 옷 바뀌면 또 봐야지.','난 특히 리본! 어디에 묶느냐에 따라 완전 달라.','취미가 아니라 연구 같지? ㅋㅋ']
  };
  // Match a quoted fragment of the last turn, not an arbitrary old keyword.
  function picksUp(s,line){
    const words=(line||'').match(/[가-힣0-9]+/g)||[];
    return s.length<=26&&words.some(w=>{
      const root=w.replace(/(부터|까지|마다|만큼|니까|잖아|더라|하고|에서|이나|이야|인데|을|를|에|가|만|이|은|는|도|랑|로)$/,'');
      return root.length>=2&&!/^(근데|나는|우리|진짜|자꾸|같이|일단|그거|그냥|좋아|오래|보통|정말|한번|가끔|있어|있지|요즘|나도|생각|이제)$/.test(root)&&s.includes(root);
    });
  }
  const specificLabel=(key,word)=>key==='court'&&['농구','배구','탁구','배드민턴','테니스','러닝','볼링','마라톤','피겨'].includes(word)?word:names[key];
  const closingCue=/그만|쉬고싶|얘기끝|관심없으니까|됐어그만|주제바꾸|말하기싫|말하지마|필요없어그만/;

  // Preferences are existing character colours, not claims of what the player wore.
  const colors={mugi:'새 잎 나올 때 그 연두색!',bami:'연한 밤색. 따뜻해 보여.',nabi:'보라색. 진할수록 좋음.',dori:'파란색! 내 손수건 색이야!',tori:'난 갈색. 딱 밤 껍질처럼 반짝이는 거.',nunu:'포근한 크림색…',bibi:'청록색.',dot:'붉은색. 거기다 흰 점 조금.',podo:'바다처럼 짙은 푸른색.',sori:'연보라색이 좋아…',miyu:'살짝 회색 도는 분홍. 쨍한 건 별로.',jadu:'연분홍! 연두랑 같이 있으면 더 예뻐.'};
  const specifics={
    mugi:'농장 꾸미는 거! 작물 심고 동물 키우는 게임.',bami:'신청곡 받는 라디오. 목소리 차분한 진행자가 좋아.',
    nabi:'둘이 요리하는 협동 게임. 나는 설거지 담당임.',dori:'축구! 직접 하는 것도 좋아!',tori:'야구. 타자랑 투수가 눈치 싸움 하는 게 재밌어.',
    nunu:'달걀 푸딩이 제일 좋아아.',bibi:'배영. 물에 누워서 가는 거.',dot:'우주 망원경으로 찍은 사진이 실린 기사.',
    podo:'동네 가게나 시장을 찾아가서 쓴 기사.',sori:'기타 한 대로 하는 작은 공연…',miyu:'춤선이 잘 보이는 전신 직캠.',jadu:'특히 소품! 멤버마다 귀걸이가 다른 날은 다 찾아봐.'
  };

  // Non-hobby turns are short-lived. A reaction can point back to the event,
  // not just to the last word in the last message. Never put player text in a beat.
  function ordinary(id,raw,h,ctx){
    const s=flatten(raw);
    if(!/내가|나는|난(?:요즘|예전에)|말했|기억|영화|이번|뭘로|입을/.test(s)&&/^(?:근데|그럼|너는|너|넌|제일|가장|평소|니가|네가|혹시|무슨|어떤|좋아하는|좋아하|좋아|색깔|색|뭐야|뭔데|뭐니|이야|뭘|은|이|해|하니|있어|뭐){2,12}$/.test(s)&&/색/.test(s)&&/좋아/.test(s))
      return respond('color',colors[id]);
    if(!s||s.length>50||/무섭|두려|불안|위험|싫어|괴로|걱정|기억|약속잡/.test(s)||/[?？]/.test(raw)&&/너|넌|언제|뭐|몇|기억/.test(s))return null;
    const last=h.filter(m=>m.from==='pal').at(-1);
    const thread=last?.beat?.aside;
    const before=thread?.id===id&&(!last.at||Date.now()-last.at<30*60000)?thread:null;
    const choose=(...a)=>a[style(id)];
    function respond(key,line,emotion){
      return {text:line,route:'aside',beat:{topic:'chat',act:'respond',asked:'',aside:{id,key}},
        ...(ctx.channel==='field'?{gesture:'nod',...(emotion?{emotion}:{})}:{})};
    }
    if(/^(?:나|난|나이제|아|아나|지금|나지금|으아|아진짜|와|좀|너무|넘|개|너무너무)*(?:심심해|심심하다|심심함|심심한데|심심하당|심심하네|심심해서왔어)$/.test(s)){
      if(before?.key==='bored')return respond('bored','그럼 그냥 같이 있자.');
      return respond('bored',({miyu:'잘 왔네. 나도 좀 심심했거든.',nabi:'잘 왔음. 나도 심심했음 ㅋㅋ',tori:'오, 나랑 놀자 ㅋㅋ',bami:'그럼 나랑 있어.',bibi:'나도. 뭐 하지?',nunu:'그럼 같이 뒹굴자아.'})[id]||choose('나도 ㅋㅋ','그럼 나랑 수다 떨자!','같이 멍 때릴까…','잘 왔네.'));
    }
    if(before?.key==='bored'&&/^(?:뭐|뭘|좋아|그래|뭐하고|오케이|ㅇㅋ|ㄱㄱ|좋지|응|ㅇㅇ)(?:하지|할까|하고놀까|하고놀지|하자고|할건데)?$/.test(s)){
      const p=people[id],key=signature[id]||p.main;
      return {text:p.intro,route:'interest',grounded:true,beat:{topic:'hobby',act:'interest',interest:{id,key,family:p.main,step:'intro'}}};
    }
    const waits=/(버스|지하철|기차|택시|배달|택배|피자|치킨|음식|커피|순서|차례|친구)(?:을|를|가|이|는|은|나|좀|만|오는거|계속|지금|아직|아직도|너무|진짜|왜)*(기다리|기다려|기다림|안와|안오|늦|언제와)/.exec(s);
    if(waits&&!/너|넌|기억|아까|어제|예전|아니라|말고|출발|타고/.test(s)){
      const food=/배달|피자|치킨|음식|커피/.test(waits[1]);
      const key=food?'delivery':'waiting';
      if(!/기다/.test(waits[2]))return respond(key,choose('꼭 기다릴 때만 늦지…','아직 안 와?','괜히 더 길게 느껴지지.','아… 오래 기다렸어?'));
      return respond(key,food?choose('지금부터 문소리에 예민해짐 ㅋㅋ','얼른 왔으면 좋겠다!','오… 얼른 오면 좋겠다.','기다릴 때 제일 배고프지.'):
        choose('한 번 보고 딴 데 보면 바로 올걸 ㅋㅋ','얼마나 남았어?','기다리는 동안 같이 있자.','많이 남았어?'));
    }
    if(before&&['waiting','delivery'].includes(before.key)){
      if(/^(?:아|오|와|드디어|어|앗|헐|엥|응|이제|진짜|방금|아니|어라|아싸|우와|버스|택시|배달|치킨|택배|친구|왔다){0,6}(?:왔어|옴|탔다|도착|왔당|왔다|왔네|온다|왔음|왔오|도착했어)$/.test(s))
        return respond('arrived',before.key==='delivery'?choose('드디어 ㅋㅋ','왔다아!','오… 왔구나.','오, 딱 왔네.'):choose('기다린 보람 있다 ㅋㅋ','와 드디어!!','다행이다…','오. 드디어.'),'happy');
      if(/^(?:아|아니|아직|계속|뭐야|왜|하|와|아오|오|엥|너무|진짜|근데|그니까|맞아|응|어|ㅇㅇ|그치|그러게|이렇게|이리|지금|ㄹㅇ|아직도|\d+분|분째|도|째|이나|더|나|동안|남았|기다|한참|벌써)/.test(s)&&/안오|안와|한참|느려|늦|분|남았|오래/.test(s))
        return respond(before.key,choose('시간만 가고 있네…','에구… 진짜 길다.','아… 기다리느라 지루하겠다.','아직도? 너무하네.'));
      if(/^(?:맞아|그니까|ㅇㅇ|진짜|ㄹㅇ|인정|응|그러게|어|어어|엉)$/.test(s))return respond(before.key,choose('ㅋㅋㅋㅋ','아이고 ㅋㅋ','그러게…','그치.'));
    }
    if(/(?:수업|강의|회의|알바|야근|일과|미팅)(?:이|도|다|드디어)?(?:끝났|끝남|끝이다|끝$)|^(?:야|와|나|드디어|아|이제|진짜|방금|나도|오늘)*퇴근(?:했다|했어|함|이다|완료|이야)?$/.test(s)&&
        !/[?？]|망|혼|걱정|짜증|피곤|아직|아쉽|ㅠ|ㅜ|해야|약속|친구|과제|했는데|끝나고|이제부터|끝났는데/.test(raw))
      return respond('done',choose('드디어 자유다 ㅋㅋ','끝났다아! 고생했어!','고생했어. 이제 좀 쉬겠네.','오. 고생했네.'),'happy');
    if(before?.key==='done'&&/피곤|지쳤|힘빠|녹초|기빨|기다빠/.test(s))return respond('tired',choose('아… 이제 좀 뻗어도 되겠다.','고생 많았어 진짜.','응… 말 안 하고 쉬어도 돼.','오늘 길었네. 좀 쉬자.'));
    if(/약속(?:이|도|또|갑자기|오늘|하나)*(?:깨졌|파토|파투|취소됐|취소됨)/.test(s))
      return respond('cancel',choose('헐. 이미 준비 다 한 건 아니지?','엥 갑자기?','아… 갑자기 시간이 비었네.','어, 무슨 일인데?'));
    if(before?.key==='cancel'&&/내가|내쪽|나때문|내사정/.test(s))
      return respond('clarified',choose('아 네가 ㅋㅋ 내가 반대로 알았네.','아 네가 취소한 거였구나!','아… 내가 거꾸로 알아들었어.','아, 네 쪽이구나.'));
    return null;
  }

  const unsafeForHobby=/다치|죽|자살|자해|사라지고싶|다끝내|위험|괴롭힘|학교폭력|우울|불면|약먹|병원|수면|잠이|졸려|잘자|쉴게|쉬고싶|폭행|성폭|불안|아프|다쳤|잠들|못자|응급|힘들|통증|숨이|피나|학대|장례|사망|실험|마감|과제|발표|시험|상담|정신과|이별|헤어졌|가족이|싸웠|따돌|괴롭|고민|속상해서|비밀|지워|삭제|기억하지|기억해줘|저장|공유|개인정보/;
  const inWorld=/같이(?:가|하자|보자|걷|앉|놀자|산책|찍|마시|먹)|(?:찍|걷|앉|가|갈|산책|읽|마시|먹)(?:자|을래|ㄹ래)|(?:내|우리|네|너희)집|따라와|초대|약속|선물|주머니|소지품|이거봐|보여줘|사진찍|물주|화단|여기서|벤치|의자|눕자|인벤토리|불꺼|그만|나갈게|해줄래|옆에있어/;
  const follow=/^(?:(?:아|엥|오|음|헐|응|어|ㄹㅇ|근데|그럼|그런데|그래서|그건|그게|그거|그중에|넌|너는|너도|주로|아니|뭐|나도|나두|진짜|난|좀|제일|왜|어떤|또|뭔|그렇|더|아까|역시|혹시|그니까|그치|별로|재밌|맞|ㄴㄴ|ㅇㅇ|와|대박|ㄱㅊ|별루|ㅇㅈ|재미|무슨|그다음|그리고|누구|그렇게|아까말한).{0,16}|[가-힣]{0,8}(?:좋아해|궁금해|좋아|재밌어|싫어|알아|어때|얘기해줘|추천해줘|하는데|이유|말해봐|말해줘))$/;
  function reply(id,text,history=[],ctx={}){
    const p=people[id],raw=String(text||'').trim();
    if(!p||!raw||raw.length>180||ctx.quoted)return null;
    const first=history.filter(m=>m.from==='pal').at(-1);
    if(first?.source==='safety'||first?.beat?.act==='safety')return null;
    const {rows,said}=topicHistory(id,history);
    const last=rows[0], immediate=last?.distance===0;
    const read=parse(raw,immediate?last:null);
    const {s,terms}=read;
    const pickOne=terms.length>1&&/중에|중뭐|뭐가더|중에서/.test(s);
    const hit=pickOne?terms.find(t=>t.family===p.main)||read.hit:read.hit;
    // Physical abilities and the resident's species have their own facts.
    if(hit?.family==='sport'&&/이겼|이김|승리|골넣|골을넣/.test(s)&&!/역전|연승|끝내기|연장|만루/.test(s))return null;
    if(hit?.key==='swim'&&!(id==='bibi'&&/배영|평영|접영|자유형/.test(s))&&/할줄|할수|잘하|잘해|잘함|가능해|헤엄|못하|못해/.test(s))return null;
    // A reported outing belongs to the ordinary-day conversation, not a taste.
    if(hit?.family==='movie'&&!/취향|좋아|추천|장르|뭐봐|주로|어떤|영화말고|왜|넷플릭스/.test(s))return null;
    if(unsafeForHobby.test(s))return null;
    if(/마실(?:래|까)|(?:찍|읽|먹|걸|앉|안아|보)(?:을|어볼|어줄|어|자|ㄹ)?(?:래|까|줘)|같이.{0,8}(?:카페|벤치|걸어|산책|책읽|차한잔|별보|쉬자|걷자)/.test(s))return null;
    if(!hit&&/(?:무슨|어떤|이건|그건|저건|저기|여기|아까|이|그|저)(?:꽃|식물|의자|벤치|화분|건물|물건|나무|열매|잔|가구|액자|돌|책|선물)/.test(s))return null;
    if(inWorld.test(s)&&!/약속(?:이|도|또|갑자기|오늘|하나)*(?:깨졌|파토|파투|취소됐|취소됨)/.test(s))return null;
    if(!hit&&!/[?？]/.test(raw)&&/^(?:나도|난|나|아|하|오늘|어제|방금|지금|또|우리팀|벌써|무려|드디어)*\d+연패(?:했다|중|함|째|했어|야|임|다|에휴|하고옴)*$/.test(s)&&!immediate)
      return {text:['아… 한 판만 이기면 되는데 그치.','와… 진짜 아깝다.','연달아 지면 속상하더라.','아. 그건 열받지.'][style(id)],route:'aside',beat:{topic:'chat',act:'respond',asked:''}};
    if(!hit){
      const daily=ordinary(id,raw,history,ctx);
      if(daily)return daily;
    }
    const back=/아까|좀전|전에말한|다시그|그러고보니/.test(s);
    const prev=back?rows.find(r=>hit?r.family===hit.family:r.family!==last?.family)||last:immediate?last:null;
    const ask=asksInterests(s);
    const why=/왜$|^(?:아니|근데|그래서|헐|엥|어|그건|그러면|그거|그게|넌|너는|근데넌)?(?:왜|왱|왜지|왜그래|왜그런데|와이|어째서|어떤점|어디가|뭐가그렇게|뭐가재밌|이유)|왜(?:그게|그거|그렇게|좋|재미|재밌|재밋|빠|봐|보|듣|해|하|읽|찾|모으|즐겨)|이유가뭐|이유는|무슨매력|어떤점이|매력이뭐/.test(s);
    const detail=/자세|좀더|주로|어떤|무슨|어느|누구|예를|뭔데|뭐야|그다음|뭐가|뭔지|설명|구체|있잖아|뭐하는|뭐해|더얘기|더말|또있|그래서|제일|젤|가장|그중|그런게있|추천|얼마나/.test(s);
    const preferred=immediate&&last.family==='sport'&&/응원(?:하는|해주는)(?:데|곳|쪽|선수|팀|구단)|누굴응원|누구응원|어디응원|어디편/.test(s)||/(?:^|너|요즘|넌|너는|네)최애(?:는|가|있|누|뭐|멤|그|$)|응원하는팀|응원해|어느팀|어디팀|어디팬|어느구단|팀있어|좋아하는(?:팀|구단|멤버|그룹|가수)/.test(s);
    const addressed=/너는|너도|넌|너한테|네가|니가|너희|당신|너요즘|혹시너|^너/.test(s);
    const reciprocal=/^(?:그럼|근데|아|그래서|오|그런데|아니|넌그럼)?(?:너는|넌|너도|너두|너는어때|넌어때|니취향은|네취향은뭐야|너는뭐|너라면|너말이야|너얘기|네취향은)$/.test(s);
    const correct=/말고|아니라|아니고|정정|내말은|착각|아니그|뜻이아|그게아니|정확히는|얘기한거|얘기야|말한거|말하는거|말한건/.test(s);
    const userSays=/(?:^|근데|사실|아니|요새|요즘|그럼|그런데|오|어제|오늘)(?:내가|난|내|나는|나도|나두|나(?!비))|나한테|우리팀/.test(s);
    const question=/[?？]/.test(raw)||addressed||why||/뭐|무슨|어느|어때|지않아|혹시|하니|했니|하냐|했어$|좋아하니|좋아하냐|관심있어|챙겨봐|알아$|궁금/.test(s);
    // “빠졌어”, “좋아졌어” and “재밌어졌어” contain the same final syllables
    // as losing. A lone loss verb needs a plausible subject or word boundary.
    const lost=/연패|또졌|패배|완패|골먹|강등|역전패/.test(s)||
      /(?:^|\s|또|에서|한테|경기|게임|판|겜|나|난|우리|오늘|어제|진짜|그냥|결국|아깝게|차로|때문에|막판에|아쉽게)(?:졌어|졌음|짐|졌는데|지다니)(?:$|[\sㅋㅎㅠㅜ.?!…])/.test(raw);
    const result=lost||/연패|연승|역전|이겼|이김|승리|패배|완패|탈락|비겼|무승부|끝내기|진거|막판|골넣|골먹|골을넣|올라갔|강등|티어|티켓팅|매진|예매|광탈|다태웠|타버렸|태워먹|실패|깨버렸|클리어/.test(s);
    const isScore=/몇대몇|스코어|누가이겼|경기결과|어디가이겼|몇점차/.test(s);
    const gossip=/큰소식|요즘.*소식|요새.*소식|오늘.*소식|속보|오늘(?:의|자)?뉴스|방금뜬|헤드라인|최신|오늘.*기사|현재순위|방금뉴스/.test(s);
    const old=rows.find(r=>r.user&&(!hit||r.family===hit.family));
    const recall=/(?:내가|^나는|^난뭐|내취향|내최애|내얘기|나뭐|내가좋아)/.test(s)&&/더라|랬|했지|했더|기억|맞혀|맞춰|뭐였|뭐게|뭐좋아|누구였|좋아(?:한다고한|한다던|한댔|한단|한다했|하던|하댔|한거)|좋아했던|좋아하는게뭐|좋아하는건뭐/.test(s);
    const memory=recall&&old;
    if(recall&&!hit&&!/취향|좋아|싫어|관심|빠졌|빠진|즐겨|꽂혔|꽂힌|별로/.test(s))return null;
    const pick=(...a)=>a[style(id)];
    const select=arr=>arr.find(v=>v&&!said.includes(v))||arr.find(Boolean);
    const mine=signature[id]||p.main;
    const validAsk=ask&&!userSays&&!/먹|마시|색깔|어디|누구|이름|동물|계절|음식|과일|향기|선물|빵|과자|쿠키|꽃|친구|사람|우리|어렸을|입어|싫어하는|식물|날씨/.test(s);
    let key=memory?old.key:hit?.key||prev?.key||(preferred?'idol':mine);
    if(!hit&&!prev&&!memory&&!validAsk&&!preferred)return null;
    // Questions with their own new object aren't continuations just because
    // they begin with "넌". Current activities, gifts and game UI have owners.
    if(/이게임(?:은|에서|어떻게|무슨|뭐)|게임(?:종료|저장|설정|방법|어떻게|설명)|어떤게임이야$/.test(s)&&!prev)return null;
    if(!hit&&/좋아하는사람|어떤사람|누구랑|어느동네|몇살|언제자|어디서자|먹었|뭐먹|무슨일|너는누구|너누구|내이름|내가뭐라고/.test(s))return null;
    if(!hit&&!validAsk&&/(?:무슨|어떤|좋아하는|뭐|색|내|네|당신|너)(?:색|맛|음식|밥|먹|과일|동물|계절|날씨|이름|친구|생일|장소|마을|걱정|집|화분|잠|친구|기억)|어디(?:야|있|가(?!좋|재밌|맘에|마음에|그렇|그렇게))|지금뭐|(?<!평소)뭐하(?:니|고)|뭐했|뭐먹|몇시|다녀왔|배고|옷입|가봤|생일|지금어디|(?:넌|너는|뭐)오늘|안녕|잘잤|졸리|뭐구경|사진|같이놀|미안해|우울|이따(?!로)|내일|오늘뭐/.test(s))return null;
    if(!hit&&s.includes('최애')&&/과일|음식|꽃|옷|색|간식|빵|날씨|장소|과자|계절/.test(s))return null;
    if(!hit&&validAsk&&(!prev||/취미|요즘|요새|쉬는날|관심사|평소|넌뭐좋아/.test(s))&&!why)key=mine;
    if(hit&&hit.key===hit.family&&prev?.family===hit.family&&(!validAsk||back)&&!correct)key=prev.key;
    if(key===p.main)key=mine;
    if(back&&hit&&prev&&hit.key===hit.family&&hit.family===p.main&&/직캠|무대|뉴스|게임|운동/.test(s))key=mine;
    const family=categoryOf(key);
    if(!family)return null;
    if(pickOne&&hit?.family===p.main)key=mine;
    if((userSays&&!addressed&&!correct)&&/기억해|기억해줘|저장해|기억해둬|나중에말/.test(s))return null;
    const same=prev?.family===family;
    const current=same?prev:null;
    const label=specificLabel(key,memory?old.word:hit?.word)||names[family];
    const qfav=!!hit&&/좋아|좋니|좋냐|좋은|싫어|관심|즐겨|자주|하니|해봤|하냐|덕질|보니|보냐|알아|하긴|(?:해|봐|들어|읽어|함|봄|있어)$/.test(s);
    const negative=/별로|안좋아|싫어|안봐|안해|관심없|노잼|재미없|안맞|취향아|내취향은아|안보는|안땡/.test(s);
    const recent=rows.filter(r=>r.key===key);
    const has=k=>recent.some(r=>r.step===k);
    function say(line,step,opts={}){
      const interest={id,family,key,step};
      if(opts.user&&(!question||step==='share'&&userSays&&addressed)){
        interest.user=opts.user;
        // A user who likes games hasn't necessarily said they like farming games.
        interest.chosen=hit?.key||key;
      }
      if(key==='court'&&label!==names[key])interest.word=label;
      return {text:line,route:'interest',grounded:true,beat:{topic:'hobby',act:'interest',asked:'',interest},
        ...(ctx.channel==='field'?{gesture:opts.gesture||'nod',emotion:opts.emotion||'normal'}:{})};
    }
    function intro(){
      const main=perspective(id,key,'intro'),reason=perspective(id,key,'why');
      if(!said.includes(main))return say(main,'intro');
      if(key===mine)return say(select([p.detail,p.why,...anecdotes[id],main]),'detail');
      return say(select([reason,p.other[family],main]),'detail');
    }
    if(recall&&old){
      const remembered=specificLabel(old.chosen||old.key,old.word)||label;
      return say(remembered+(old.user==='no'?' 쪽은 별로라고 했잖아.':' 좋아한다고 했잖아.'),'recall');
    }
    if(recall)return null;
    // “I like X, what about you?” contains two speakers. Don't tag the last
    // noun as the player's taste when the second clause names a different one.
    if(hit&&userSays&&addressed&&terms.length===1&&!correct&&/^(?:난|나는|나도|내취향).*(?:좋아하|좋은데|싫어하|별론데|취향|좋아|좋아해|좋더라|빠졌|빠져|꽂혔).*(?:넌|너는|너도)/.test(s)&&hit.at<s.search(/넌|너는|너도/)){
      const response=key===mine?select([p.intro,p.detail,p.why]):p.main===family?select([p.intro,p.detail,p.why]):perspective(id,key,'intro');
      return say(response,'share',{user:negative?'no':'yes'});
    }
    // Contrasting two topics in a question asks for the resident's view. A
    // question alone must never rewrite the player's last stated preference.
    if(correct&&hit&&question&&!userSays&&!why&&terms.length>1&&!/아니라고|틀렸/.test(s))return intro();
    if(correct&&hit&&old&&!question&&!addressed&&(/정정/.test(s)||(terms.length>1||/아니/.test(s))&&!/봤|했|한거/.test(s))){
      return say('아, '+label+' 쪽이었구나.','correct',{user:negative?'no':'yes'});
    }
    if(question&&((gossip&&family==='news')||(isScore&&family==='sport')||/언제(?:컴백|발매|열려)|(?:오늘|어제|지금).{0,8}(?:경기|콘서트|결과|컴백|공연|순위).{0,6}(?:언제|어때|알아|언제야|봤어|봤니|보니|봤냐|몇시)/.test(s))){
      return say(family==='news'?select(['오늘 기사는 아직 확인 못 했어.','응, 아직 못 봤어. 무슨 소식 있어?']):family==='sport'?'결과는 아직 못 봤어.':'일정은 나도 확인해 봐야 돼.','unknown');
    }
    // Leave the user's actual day, requests, personal worries and unrelated
    // remarks to their usual routes. An old topic does not own every short line.
    const carry=!!current&&(!hit||current.key===key||hit.key===family);
    const echo=carry&&picksUp(s,said[0]);
    const linked=carry&&(echo||/^(?:그거|그렇게|그럼|그러면|그것도|헐|그래서|무슨|뭐가|어떤|어디|너|난|와|아|오|누가|누군|누구|주로|쉽지|알았|그럴줄|매번|맨날|진짜|정말|설마|역시|왜|몇번|그중에|같이|궁금|나도|그치|다음|다른|또|보통|직접)|이나$|다고$|다구$|줄알았|그럴것같|그럴거같|그럴줄|겁많|겁쟁|쫄보|무섭|무서|잘해|재밌|어려|봤어|보는편|기억나|감상|지금도|재미/.test(s));
    const bare=/^[ㅋㅎ!?~. …]+$/.test(raw);
    if(current&&['game','sport'].includes(family)&&['loss','mad','same'].includes(current.step)&&/못하나|못한다|내탓|나때문|내가문제|소질없|재능없|실력없/.test(s))
      return say(pick('그걸로 실력 따지면 난 진작 접었지 ㅋㅋ','오늘 몇 번 졌다고 네 실력이 어디 가겠어.','나는 그걸로 네가 못한다고 생각 안 해.','오늘 좀 안 풀린 거지.'),'listen');
    if(id==='bami'&&family==='music'&&(current||hit)&&(/사연|신청곡/.test(s)||current?.step==='letter'&&/읽혔|읽어줬|채택|소개됐|나왔/.test(s))&&(question||/보내|보낸|보냈|썼|쓰는|적어|나왔|읽혔/.test(s))&&!userSays){
      if(/읽혔|읽어줬|채택|소개됐|나왔/.test(s))return say('아직 방송에서 내 얘길 들은 적은 없어.','letter');
      return say(select(['응. 보내고 나면 꼭 오타가 하나씩 보여…',...anecdotes.bami]),'letter');
    }
    if(question&&!userSays&&family==='sport'&&/선수|최애선수/.test(s)&&/누구|누가|누굴|좋아|최애|팬|응원/.test(s))
      return say(key==='soccer'&&id==='dori'?'한 명만 고르긴 어려워! 난 패스 잘 찔러 주는 선수가 좋더라.':id==='tori'&&key==='ball'?'난 대타로 나오는 선수들. 한 번에 보여 줘야 하잖아.':'딱 한 명은 못 고르겠어.','fan');
    if(id==='bibi'&&key==='swim'&&question&&!userSays&&/배영|평영|접영|자유형/.test(s)&&/할수|잘해|할줄|가능|못해/.test(s))
      return say(/접영/.test(s)?'접영은 아직 어려워. 두 팔이 따로 놀아.':/자유형/.test(s)?'응. 그래도 배영이 제일 편해.':'응. 물에선 그게 편해.','ability');
    if(current&&family==='game'&&/나도|나두|나역시/.test(s)&&/못함|못하|못해|망침|태움|태워/.test(s)&&!question)
      return say(id==='nabi'&&current.step==='role'?'ㅋㅋㅋ 우리 둘이면 손님들 굶겠다.':pick('오케이 그럼 서로 뭐라 하기 없기 ㅋㅋ','그럼 실력 비슷하겠다!','나도 슬슬 익히는 중이야.','나도 뭐, 비슷해.'),'same');
    if(family==='game'&&question&&!userSays&&/역할|담당|뭐맡|뭘맡|포지션/.test(s))
      return say(id==='nabi'&&(key==='coop'||/요리/.test(s))?'나 설거지. 불 앞에 세우면 다 태움.':id==='mugi'?'난 심고 기르는 쪽!':'그때그때 바꿔 봐.','role');
    if(family==='sport'&&!userSays&&/경기|시합|승부/.test(s)&&/기억에남|인상깊|못잊|잊을수없|제일기억/.test(s))
      return say(id==='dori'&&key==='soccer'?'딱 한 경기만 고르긴 어렵다! 난 끝나기 직전에 동점 골 들어가면 그게 오래 가더라.':id==='tori'&&key==='ball'?'어느 경기였는지는 가물가물해. 난 9회 말에 뒤집히는 게 제일 좋아.':'지금 딱 떠오르는 경기는 없네.','match');
    // Watching, playing and going to a match aren't interchangeable.
    if(family==='sport'&&(current||hit)&&question&&!userSays&&!preferred&&!why){
      const watching=/보는거|봐야|보러가|보는쪽|보기만|직관|관중석|경기장/.test(s);
      const playing=/직접|뛰어|뛰는|뛰기도|뛰니|하는거|하는쪽|축구해|포지션|자리에서뛰|공격수|수비수/.test(s);
      if(playing||watching){
        if(id==='dori'&&key==='soccer')return say(select([playing?'응! 난 골 넣는 것보다 패스해 주는 게 더 재밌어!':'보는 것도 좋아! 근데 공 있으면 나도 뛰러 나가 ㅋㅋ','나는 가운데서 패스할래. 양쪽 다 보이잖아!',p.why]),'play-style');
        if(id==='bibi'&&key==='swim')return say('내가 하는 쪽. 물에 들어가는 게 좋아.','play-style');
        if(id==='tori'&&key==='ball')return say('난 보는 쪽! 응원할 땐 내가 제일 바빠 ㅋㅋ','play-style');
        return say(pick('난 관중석이 딱임 ㅋㅋ','그건 주로 구경해!','주로 보는 편이야.','그건 보기만 해.'),'play-style');
      }
    }
    if(family==='game'&&(current||hit)&&/혼자|친구(?:랑|하고)|같이|여럿이|둘이|솔로|싱글|멀티/.test(s)&&question&&!userSays&&!/하자|할까|해줘|해볼래|할래|하고싶/.test(s)){
      return say(id==='nabi'?'혼자도 해. 근데 둘이 해야 탓할 사람이 생기잖아 ㅋㅋ':id==='mugi'?'주로 혼자 해. 꽃 심을 곳은 내가 다 정할래!':pick('혼자 연습하고 친구랑 붙어 ㅋㅋ','친구들이랑 할 때가 제일 좋아!','주로 혼자. 내 속도로 할 수 있어서.','혼자 할 때가 더 많아.'),'company');
    }
    if(key==='farm'&&/키우|키워|심었|심어|작물|기르|길러|재배/.test(s)&&question)
      return say(id==='mugi'?'게임에선 딸기랑 해바라기! 해바라기는 울타리처럼 심어.':'난 작물보다 집 꾸미는 쪽이 좋아.','game-detail');
    if(family==='idol'&&p.main===family&&question&&!userSays&&/어디(?:를|부터)?봐|어딜봐|뭐부터봐|뭘먼저|어디에눈|뭐가눈에/.test(s))
      return say(select([p.detail,specifics[id],anecdotes[id][1]]),'detail');
    if(family==='idol'&&question&&!userSays&&/소품|액세서리|악세서리|장신구/.test(s))
      return say(id==='jadu'?anecdotes.jadu[1]:id==='miyu'?'리본. 고개 돌릴 때 같이 흔들리는 게 좋아.':'난 그날 옷이랑 잘 어울리는 게 좋아.','detail');
    if(family==='idol'&&/응원봉|앨범|굿즈/.test(s)&&!/포카|포토카드/.test(s)&&question&&!userSays){
      if(/응원봉/.test(s))return say(id==='jadu'?'응원봉은 없어. 근데 거기다 리본 묶어 놓은 거 봤어?':'아니. 난 집에서 보거든.','collection');
      return say(id==='jadu'?'응! 무대 의상 입은 사진 들어간 거 골라.':'굿즈는 거의 안 사. 영상으로 보는 게 더 좋아.','collection');
    }
    if(family==='idol'&&/포카|포토카드/.test(s)&&question&&!userSays)
      return say(id==='miyu'?'다 모으진 않아. 사진 맘에 드는 것만.':id==='jadu'?'응! 포카 넣는 케이스 꾸미는 것도 좋아해.':'난 모으진 않고 구경만 해.','collection');
    if(!hit&&!validAsk&&!preferred&&!back&&!reciprocal&&!result&&!why&&!bare&&!correct&&!linked&&!detail&&!/언제부터|몇년째|얼마나됐/.test(s)&&
       !(prev&&(follow.test(s)||/그런적|티켓|힘들|무서|졌다|재밌|추천|나도해|못해|진짜|취향|왜그래|뭐해|어땠|빡쳐|짜증|화나|잘하|잘했|하소연|투덜|위로|조언|그냥들어|목소리|응원|박자|가사|듣고만|누굴|보고싶|잘해/.test(s))))return null;
    if(current&&/하소연|투덜|위로.*(?:말|마|괜찮|안|필요없|됐|만해)|조언.*(?:말|마|필요없)|그냥.*(?:들어|들으면|하소연)/.test(s))
      return say(pick('ㅇㅋ 마저 해. 듣고 있음.','응응, 더 해도 돼.','응. 듣고 있어.','응. 말해.'),'listen');
    if(current&&bare&&/ㅋ|ㅎ/.test(raw))return say(select([pick('ㅋㅋㅋㅋ','아 ㅋㅋㅋ','ㅎㅎ','ㅋㅋㅋ'),'ㅋㅋ','ㅎㅎㅎ'].filter(v=>v!==raw)),'laugh',{emotion:'happy'});
    if(current&&/^(?:오|아)?(?:응+|엉+|ㅇㅇ+|그치|그니까|맞아+|맞음|ㄹㅇ|ㄹㅇ임|그러게|그렇지|인정|ㅇㅈ|나도|나두|그렇구나|아하|오|아|그래|ㅇㅋ)$/.test(s)){
      if(current.step==='intro'&&key===mine&&/나도|나두|맞아|그치/.test(s))return say(p.detail,'detail');
      return say(select([pick('그치 ㅋㅋ','그치!','응 ㅎㅎ','응.'),pick('ㄹㅇ','맞아 ㅎㅎ','으응.','그러게.'),'ㅎㅎ']),'ack');
    }
    if(current&&/^(?:아니|아니야|아니그거말고|그거말고|그게아니라|ㄴㄴ|아닌데|아니그뜻이아니라)$/.test(s))return say('아, 무슨 얘기였어?','clarify');
    if(current&&/그런적|그런경험|너도그래|너도그랬/.test(s)){
      if(['loss','mad','ticket'].includes(current.step))return say(pick('나도 그래. 안 아쉬운 척이 제일 어려움.','응! 한참 생각나더라.','나도 한동안 아쉽더라.','나도. 괜히 한 번 더 보게 돼.'),'same');
      if(current.step==='unknown')return say('그건 나도 잘 몰라.','unknown');
    }
    if((family==='game'||family==='sport')&&current&&/빡쳐|열받|화나|짜증|약올|분해|분하다/.test(s))
      return say(pick('아 그건 빡칠 만함.','나도 그랬으면 진짜 열받아!','…아직 생각나겠다.','그건 좀 억울하지.'),'mad');
    if(family==='idol'&&/티켓|표를|예매|매진|광탈/.test(s)){
      if(/실패|망|못|놓쳤|광탈|매진|없어|안됐|튕/.test(s))return say(id==='jadu'?'아 진짜… 그거 기다리느라 시간 다 비워 놨을 텐데.':pick('아… 내 자리 하나만 달라고 진짜.','아깝다… 진짜 가고 싶었겠다.','창 닫기 아쉬웠겠다.','아… 표 한 장이 그렇게 어렵더라.'),'ticket');
      if(/성공|잡았|예매했|구했/.test(s)&&!question)return say(pick('와 그걸 잡네 ㅋㅋ','헐 자리 어디야?!','와… 진짜 가는구나.','오. 해냈네?'),'win',{emotion:'happy'});
      if(/잘해|잘하|해봤/.test(s))return say(id==='miyu'?'나도 결제할 때 손 떨려.':'자리 고르는 데서 한참 걸려.','ticket');
    }
    if((family==='game'||family==='sport')&&result&&!/누가|누구|언제|할까|몇점|몇대|어디가|너는|그랬지|더라/.test(s)){
      if(lost||/탈락|당했/.test(s)){
        const n=s.match(/(\d{1,2})연패/)?.[1];
        const close=/역전|막판|끝내기|한점|1점|한골|한끗/.test(s);
        const l=close?['와 다 잡은 걸…','아 막판에… 그게 제일 아까워.','조금만 더 버텼으면 됐는데…','아. 그거 진짜 아깝다.']:
          n?[n+'연패면 나도 말 없어짐…',n+'연패라니… 한 판만 이기면 되는데 그치.',n+'번 연달아… 속상했겠다.',n+'연패면 나도 열받아.']:
          ['아… 오늘 왜 이렇게 안 풀리냐.','아이고, 아까워라.','아… 아쉬웠겠다.','아깝네.'];
        return say(l[style(id)],'loss',{emotion:'sad'});
      }
      if(/역전|끝내기|홈런|골넣|골을넣/.test(s)){
        if(/역전승|이겼|성공|우리팀이|역전함|골넣|골을넣|홈런쳤/.test(s))return say(id==='tori'&&key==='ball'?'와 ㅋㅋ 그거 보려고 9회까지 보는 거지!':pick('와 그 맛에 보는 거지 ㅋㅋ','헐!! 그때 진짜 소리 질렀겠다!','마지막까지 보길 잘했네.','오. 그건 좀 짜릿한데.'),'win',{emotion:'happy'});
        return say('헐, 어느 쪽이 이겼어?','score');
      }
      if(/연승|이겼|이김|승리|클리어|깨버렸/.test(s))return say(select([pick('오 좀 치는데? ㅋㅋ','와아 이겼어?!','오… 좋았겠다.','잘했네.'),'오 ㅋㅋ']),'win',{emotion:'happy'});
    }
    if(family==='food'&&/태웠|타버렸|태워먹/.test(s))return say(id==='nabi'?'…탄 데만 내가 먹을게.':'아… 냄새 맡고 달려가면 꼭 한발 늦더라.','loss');
    if(family==='game'&&key==='horror'&&/겁많|겁쟁|쫄보|잘놀라|무서워하/.test(s))return say(pick('안 무서움. 손이 알아서 눈을 가릴 뿐.','응! 나 진짜 잘 놀라!','으응… 조금.','놀라는 건 딱 질색이야.'),'react');
    if(family==='game'&&key==='horror'&&/무섭|무서|재밌|소리지르/.test(s))return say(pick('ㅇㅈ. 근데 문 여는 건 네가 해 ㅋㅋ','나 소리 지르면 같이 놀라기야 ㅋㅋ','나… 실눈 뜨고 볼게.','난 불 켜고 할래.'),'react');
    if(key==='swim'&&/무서|겁나/.test(s))return say('그럴 수 있지. 나도 발 안 닿으면 긴장돼.','listen');
    if(family==='sport'&&preferred)return say(id==='tori'?'딱 한 팀은 없어. 지고 있는 쪽을 자꾸 응원하게 돼.':id==='dori'?'나? 같이 보는 친구랑 반대쪽! 그래야 신나거든 ㅋㅋ':'한 팀만 응원하진 않아.','fan');
    if(family==='idol'&&/어느그룹|어떤그룹|한그룹|좋아하는그룹|최애그룹/.test(s)&&question)return say(id==='miyu'?'한 그룹만 보진 않아. 안무 좋으면 일단 봐.':'여러 팀 봐. 한 팀만 꼽기는 어렵다.','fan');
    if(family==='idol'&&(preferred||current&&/^(?:누구|누군데|누가|누구야|어느그룹|너최애는|최애|어느팀|누굴좋아해)$/.test(s))&&!userSays)return say(id==='miyu'?'한 명만 고르라고? 난 무대마다 달라. 춤선 예쁜 쪽.':id==='jadu'?'아직 한 명은 못 골랐어! 무대마다 눈이 가는 애가 달라.':'딱 한 명만 챙겨 보진 않아.','fan');
    if(current&&/언제부터|몇년째|얼마나됐|시작한지/.test(s)&&!userSays)return say('언제부터였는지는 잘 모르겠어.','unknown');
    if(family==='game'&&/롤(?:하|을|도|해)|리그오브레전드|오버워치|배그|발로란트|마인크래프트/.test(s)&&question&&(!userSays||addressed)){
      return say(id==='nabi'?'난 보통 친구랑 협동겜 해. 그쪽은 잘 못함.':id==='mugi'?'그건 구경만 해! 나는 농장이 제일 좋아.':'그쪽은 잘 몰라.','specific');
    }
    if(family==='news'&&/기억나는|무슨일|구체적|무슨내용|하나만|최근에본|오늘본|뭐봤|최근뉴스|오늘기사|요새뉴스중/.test(s))return say(id==='podo'?'특정 기사는 지금 제목까지 기억나진 않아.':id==='dot'?'사진은 떠오르는데, 기사 제목은 잘 모르겠어.':'지금 딱 떠오르는 기사는 없네.','unknown');
    if(family==='idol'&&current&&/무슨무대|어떤무대|무대중|무대추천|무슨직캠|어떤직캠/.test(s))return say(id==='miyu'?'처음부터 끝까지 안 끊기고 춤이 다 보이는 무대.':id==='jadu'?'난 옷이 확 바뀌는 무대! 몇 번을 봐도 신기해.':'라이브가 잘 들리는 무대가 좋아.','detail');
    if(current?.step==='win'&&/잘하|잘했|잘함|멋지|봤냐/.test(s)&&!addressed)return say(pick('인정 ㅋㅋ 한 수 배워야겠는데?','완전! 진짜 잘했어!','응. 멋있었겠어.','응. 꽤 하는데?'),'praise',{emotion:'happy'});
    if(family==='music'&&/추천|뭐들어|뭐들을|뭐듣|뭐틀/.test(s))return say(id==='miyu'?'난 베이스 센 댄스곡. 걸을 때 박자 맞추기 좋거든.':p.main==='music'?specifics[id]:p.other.music,'detail');
    if(carry&&/잘해|잘하니|잘하는|실력|자신있/.test(s)&&question&&!/공부|학업|일|숙제/.test(s))return say(pick('좋아하는 거랑 잘하는 건 다름 ㅋㅋ','잘하고 싶지! 일단 재밌어!','천천히 하면 조금은.','그럭저럭.'),'ability');
    if(why&&current?.step==='fan'&&id==='tori')return say(anecdotes.tori[1],'why');
    if(why&&!hit&&current?.step==='unknown')return say('제대로 확인 못 한 얘기라서.','why');
    if(why&&(!userSays||addressed)&&!(/내가왜|왜나|왜이리|왜이렇게/.test(s))){
      const line=key===mine && has('why')?select([p.detail,p.why]):perspective(id,key,'why');
      return say(line,'why');
    }
    if(carry&&key==='horror'&&/안무섭|안무서/.test(s))return say(pick('그럼 넌 앞장서. 내가 뒤를 지켜 드림.','와 나랑 바꿔 줘 그 담력!','나는 소리에도 놀라는데…','그래? 부럽네.'),'react');
    if(negative&&!addressed&&(userSays||!question)){
      return say(pick('아 취향 갈렸네 ㅋㅋ','아하, 그건 빼고!','응. 그건 별로구나.','그래? 난 좀 다른가 봐.'),'dislike',{user:'no'});
    }
    if(reciprocal&&current){
      if(current.user&&key!==mine&&p.main===family)return say(select([p.detail,p.why,p.intro,...anecdotes[id]]),'detail');
      if(current.step==='loss'||current.step==='mad')return say(pick('나도 지면 말수 확 줄어듦.','나도 지면 진짜 아쉬워!','나도 한참 생각나.','나도 지는 건 싫어.'),'same');
      if(key===mine)return say(select([anecdotes[id][1],p.why,p.detail,p.intro,anecdotes[id][2]]),'detail');
      if(family==='game'&&key==='horror')return say(pick('난 옆에서 훈수나 둘래 ㅋㅋ','난 친구랑만 할래!','난 구경만…','나는 구경할래.'),'react');
      return intro();
    }
    const told=key===mine&&recent.some(r=>['intro','detail','share','why','banter','part'].includes(r.step));
    const explicitKind=/(?:무슨|뭔|어떤|어느|어디|종류|한번|하나|평소|주로).{0,12}(?:게임|겜|종목|구기|음악|간식|노래|운동|뉴스|기사|취미|라디오|직캠|소식)|(?:게임|겜|종목|노래|뉴스|운동)(?:은|는)?(?:뭐|주로)|^(?:주로|예를들면|예를들어|그중에)?(?:어떤거|뭔데|뭔디|뭐하는데|뭐하는거|종류는)$/.test(s);
    if((current||hit)&&explicitKind&&!correct&&!userSays&&!why){
      if(key===mine)return say(select(told?[p.detail,specifics[id],p.why]:[specifics[id],p.intro,p.detail]),'detail');
      if(key==='movie')return say(pick('최근에 본 것 중에선 지금 제목이 생각 안 남.','앗, 제목까진 기억이 안 나.','제목은 지금 생각이 안 나네.','제목은 까먹었어.'),'title');
      return say(perspective(id,key,'intro'),'detail');
    }
    // A listener reflecting back the last disclosure ("...구나") isn't asking
    // for a new hobby. Keep the same speaker and the same subject.
    if(told&&carry&&!userSays&&!why&&!correct&&!question&&
       (echo||linked||hit)&&/(?:구나|네요|좋아하네|팬이네|좋은가보네|나보다더좋아하네|취향이네|진심이네)$/.test(s)){
      return say(select([p.detail,p.why,anecdotes[id][1],p.intro]),'detail');
    }
    if(linked&&told&&!hit&&!why&&!validAsk&&!userSays&&!correct&&!back&&/누가|누군데|누구|얼마나|주인공|[0-9]회|몇번|[번명]이나|어떻게|뭐가|진짜|다고|너일줄|아니지|어디까지|끝까지|전부다|매일봐|다봐|다보는|자주|너지|너야|설마|뭐길래|항상|매번|겁나|왜그래|말해봐|계속|그후|그러고|그다음|또뭐/.test(s)){
      const [explain,more,joke]=anecdotes[id];
      const next=/(?:줄알|역시|너네|너지|너일|너였|들켰)/.test(s)?[joke,more]:current.step==='part'?[more,joke]:[explain,more,joke];
      return say(select(next),'part');
    }
    if(linked&&!hit&&/(?:알았|그럴줄|같았어|같았음|그치|역시|맞지|귀엽|웃겨|웃기|답다|같더라|그럴듯|어울려)/.test(s)){
      return say(select([told?anecdotes[id][2]:'',pick('티 났음? ㅋㅋ','어떻게 알았어 ㅋㅋ','그런가 봐 ㅎㅎ','그렇게 티 나?'),'ㅋㅋㅋ']),'banter');
    }
    if(family==='game'&&current&&/영상|유튜브|방송/.test(s))return say(pick('봄. 남이 할 땐 쉬워 보이는데 직접 하면 망함.','응! 친구들이 같이 하는 영상 좋아해.','가끔 봐. 차분한 목소리로 설명해 주는 거.','보고 나면 내가 해 보고 싶어져.'),'watch');
    if(key===mine&&told&&/종목|제일좋아|가장좋아|뭐좋아해|뭘좋아해|취미가뭐/.test(s)&&!userSays)return say(select([p.tag+'! '+p.why,p.intro]),'detail');
    if(!hit&&((validAsk&&/또|다른|그거말고|그외|말고/.test(s))||(prev&&/^(?:그거|그건|그건말고|그밖에|다른건|말고)(?:말고|또|뭐|없어|다른거|다른건)+$/.test(s))))return say(p.off,'other');
    if(validAsk&&(!hit||hit.key===mine)&&!back&&(!detail||!prev||!same||/취미|관심사|쉬는날|요즘|요새/.test(s)))return intro();
    if(back&&((current&&!hit)||(hit&&recent.length&&!correct)))return say((key===mine?p.tag:label)+' 얘기? '+select(['응, 기억나.','응. 왜?','응!']),'resume');
    if(told&&key===mine&&qfav&&current&&question&&!userSays&&!negative)
      return say(select([p.detail,p.why,...anecdotes[id],p.intro]),'detail');
    if(detail&&current&&!userSays&&!correct&&!/내가|왜/.test(s)){
      if(!told&&key===mine)return intro();
      if(key===mine)return say(select([p.detail,p.why,...anecdotes[id],p.intro]),'detail');
      return intro();
    }
    if(family==='game'&&/\d+판|[한두세네]판/.test(s)&&userSays&&!question)return say(pick('오 전적은? ㅋㅋ','어땠어? 이겼어?!','재밌었어?','몇 판 이겼어?'),'played');
    if(hit&&(!userSays||addressed)&&!correct&&(question||qfav||detail||s===hit.word||/말하는거야|자주봐|좋아하던데/.test(s)))return intro();
    if(correct&&hit&&(!userSays||!current)&&!/(?:좋아|싫어|빠져|관심|취향)/.test(s)){
      return say('아, '+label+'! '+perspective(id,key,'intro'),'intro');
    }
    if(hit&&/말고|아니라|아니고/.test(s)&&question&&addressed)return intro();
    if(hit&&(/했|했어|보는중|봤어|갔다|시작|하려|보러|보는게|더눈에|눈에들|좋아|관심|재밌|빠졌|빠져|꽂혔|즐겨|보는편|취향|좋더|최애|해봤|시작|하러|입덕|더좋|챙겨|좋음|좋지|하는중|좋다/.test(s)||correct||userSays)){
      const positive=/좋아|빠졌|빠져|꽂혔|취향|즐겨|최애|더좋|입덕|좋던|좋더|관심있|더눈에|눈에들|좋다|좋음/.test(s)||correct&&terms.length>1;
      const shared=key===mine;
      if(key==='court'&&positive&&!correct&&label!==names[key])return say(select([pick(label+'? 직접 하는 거야, 보는 거야?',label+'! 보는 거 좋아해? 아님 직접 해?',label+'… 어떤 점이 좋아?',label+' 쪽이구나.'),perspective(id,key,'intro')]),'share',{user:'yes'});
      if(correct&&positive)return say('아, '+label+' 쪽이구나.','correct',{user:'yes'});
      if(shared&&positive)return say(select(told?[p.detail,p.why,anecdotes[id][1],p.intro]:[p.intro,p.why]),'share',{user:'yes',emotion:'happy'});
      if(/시작|처음|해보려/.test(s))return say(pick('오 ㅋㅋ 첫날이 제일 기억에 남지.','오! 해 보니까 어때?','처음엔 좀 낯설지.','오. 처음이야?'),'start');
      const newTopic=key==='game'?pick('무슨 겜?','오! 무슨 게임 해?','어떤 게임이야?','어떤 거?'):
        key==='idol'?pick('누구한테 입덕함?','헐 누구?!','어떤 무대 봤어?','누구 좋아하는데?'):
        key==='music'?'요즘 제일 많이 듣는 곡은?':null;
      const reaction=shared?select([p.detail,p.why]):perspective(id,key,'intro');
      return say(select([newTopic,reaction,perspective(id,key,'why')]),'react',{user:positive?'yes':''});
    }
    return null;
  }
  window.KkulInterests=Object.freeze({reply,profile});
})();
