// Only the player sees this aside. Its text never enters the DM queue, public
// greeting ledger, album, field transcript, or the model's conversation state.
(() => {
  'use strict';
  const residents = {
    // Greeting over the speaker, their own way of asking, then their reply.
    mugi: ['잘 잤어?', '아침에 눈 뜰 때 어땠어?', '다행이다. 나도 이제 맘 놓고 기지개 좀 켜야지.'],
    bami: ['잠깐만…', '이불 속에 좀 더 있고 싶진 않았어?', '응. 그냥 살짝 걱정돼서.'],
    nabi: ['이리 와 봐.', '옆에 좀 있어 줄까?', '으응. 그럼 나도 여기서 좀 뒹굴래.'],
    dori: ['어제 푹 잤어?', '오늘은 좀 어때?', '좋았어! 그 말 들으니까 안심이네.'],
    tori: ['여기야, 여기!', '아침에 눈은 잘 떠졌어?', '휴. 괜히 모자만 만지작거렸네.'],
    nunu: ['흐아암… 잘 잤어?', '넌 개운하게 일어났어?', '다행이다아. 난 아직도 하품 나.'],
    bibi: ['잠깐만!', '몸은 좀 가벼워?', '오, 그럼 됐다! 얼굴 보니까 좋네.'],
    dot: ['저기, 있잖아.', '오늘은 조금 느릿느릿 갈까?', '응! 난 내 속도로 쫑쫑 갈게.'],
    podo: ['어제 잘 잤어?', '지금은 어때?', '응. 마음이 좀 놓인다.'],
    sori: ['반가워…', '잠깐 여기서 쉬었다 갈래?', '그렇구나. 나도 여기 볕 좀 더 쬘래.'],
    miyu: ['어제 잘 잤어?', '…혹시 잠이 안 왔어?', '뭐, 괜찮다니 됐어. 쪼끔 걱정했거든.'],
    jadu: ['이쪽이야!', '뭐 신경 쓰이는 일이라도 있었어?', '응! 무슨 일 있으면 내가 네 편인 거 알지?']
  };
  const observation = {
    screen: '어젯밤엔 폰 화면이 평소보다 오래 켜져 있었네.',
    late: '어젯밤엔 평소보다 늦게 잠들었네.',
    sleep: '어젯밤엔 평소보다 잠이 짧았네.',
    steps: '어제는 평소보다 많이 걸었네.',
    heart: '어젯밤 기록, 같이 볼까?',
    steady: '문득 궁금해졌어.'
  };
  function voice(id) {
    const name=window.KkulAvatar?.get()?.name?.trim()||'';
    const n=name.charCodeAt(name.length-1)-0xac00;
    const call=n>=0&&n<11172?name+(n%28?'아':'야'):name;
    return (call?call+', ':'')+residents[id][0];
  }
  function available(){
    return !!window.KkulNight?.current();
  }
  function start(id='miyu'){
    return Object.hasOwn(residents,id)&&available()&&window.KkulVillage.meetForNight(id);
  }

  // Opportunistic: only a neighbour already greeting the player can offer.
  // The cooldown remembers the day of the greeting, not a record or a reason.
  function invite(world,id){
    if(!Object.hasOwn(residents,id)||!world.dayKey||world.quiet||world.hour<6||world.hour>=17||
      document.hidden||window.KkulRhythm?.intent?.mode==='quiet'||
      window.KkulVillage?.companion()||window.KkulVillage?.joint()||!available()||
      !KkulRhythm.morningHello(world.dayKey))return '';
    return voice(id);
  }
  function el(tag,cls,text){
    const n=document.createElement(tag);n.className=cls;
    if(text)n.textContent=text;
    return n;
  }
  function button(cls,id,text,fn){
    const b=el('button',cls,text);b.type='button';b.dataset.v=id;b.onclick=fn;return b;
  }
  function show(id,form,close,say){
    const signal=window.KkulNight?.current(),pal=KkuljamCompanions.list.find(p=>p.id===id);
    if(!signal||!pal||!Object.hasOwn(residents,id)||!form.isConnected)return;
    const today=KkulWorld.snapshot(new Date(),KkulVillage.worldOptions()).dayKey;
    KkulRhythm.morningHello(today);
    const dock=el('section','kc-dock');
    dock.setAttribute('aria-label',pal.name+'의 안부');
    const title=el('div','kc-title');
    const dismiss=button('kc-close','care-dismiss','다음에',close);
    title.append(el('strong','kc-name',pal.name),el('span','kc-privacy','둘만의 얘기'));
    if(signal.example)title.append(el('span','kc-sample','예시 기록'));
    title.append(dismiss);
    const portrait=el('canvas','kc-portrait');
    portrait.setAttribute('aria-hidden','true');
    function paint(smiling) {
      const special=id==='jadu'&&!smiling;
      portrait.width=portrait.height=special?64:32;
      const ctx=portrait.getContext('2d');
      if(special)KkuljamCompanions.drawConcern(ctx);
      else KkuljamCompanions.draw(ctx,id,0,0,smiling?'happy':'sad');
    }
    paint(false);
    const line=el('p','kc-line');
    line.setAttribute('aria-live','polite');
    const first=observation[signal.kind]||observation.steady;
    line.append(first);
    const gentle=signal.kind==='steps'||signal.kind==='steady';
    const ask=gentle&&id==='miyu'?'…오늘은 좀 어때?':gentle&&id==='jadu'?'나랑 좀 쉬었다 갈까?':residents[id][1];
    if(signal.kind!=='heart')line.append(document.createElement('br'),ask);
    const copy=el('div','kc-copy');copy.append(title,line);
    const actions=el('div','kc-actions');
    const read=button('vv-main','care-analysis','어젯밤 기록 보기',()=>{
      if(!available()){clear();return;}
      close();window.KkulNight.open();
    });
    const ok=button('vv-soft','care-ack','괜찮아',()=>{
      if(!available()){clear();return;}
      paint(true);line.textContent=residents[id][2];
      dismiss.remove();ok.textContent='고마워';ok.onclick=close;
      say('응, 다행이다!',true);
    });
    actions.append(ok,read);
    dock.append(portrait,copy,actions);
    form.classList.add('kc-active');
    form.replaceChildren(dock);
    say(voice(id),false);
  }
  function clear(){
    if(document.querySelector('#villageOv .kc-dock'))window.KkulSocial?.closeField();
    document.querySelector('#villageOv [data-v="field-care"]')?.remove();
    if(window.KkulRhythm?.notice?.offer==='care'){
      KkulRhythm.dismiss();window.KkulVillage?.clearMorningOffer();
    }
  }
  window.KkulCare=Object.freeze({available,start,show,clear,invite});
})();
