/* Only explicitly opened group rooms speak. Messages stay local to their own room. */
(function () {
  'use strict';
  const keyPrefix='kkuljam.group.v1/';
  const locals=new Map(), cast=new Map(KkuljamCompanions.list.map(p=>[p.id,p]));
  const pairLines={
    'dot/mugi':['그 병 어디 갔지.','화분 밑. 네가 어제 거기 받쳐 놨잖아.'],
    'bibi/dori':['종이배에서 내 손수건 봤어?','돛으로 쓰고 있는데. 풀어 줄까?'],
    'bami/podo':['내 책에 귀 접힌 자국이 하나 있어.','…나도 책갈피였나 봐.'],
    'nabi/tori':['내 모자로 쿠키 찍은 거지?','모자보다 좀 작아. 한입 먹었거든.'],
    'nunu/sori':['구름이 아까랑 똑같은데.','내가 아직 두 번째 구름까지 못 갔어.'],
    'bami/miyu':['네 편지지에 맞는 끈 골라 놨어. 연한 보라로.','…응. 문틈에 답장 끼워 둘게.'],
    'miyu/sori':['오늘 저녁 잔교, 찻잔 두 개.','응. 달 뜨면 그때 따를게.'],
    'miyu/nabi':['내 쿠키 접시 또 줄 세운 거 너지?','응. 비뚤면 끝이 부러져. 네 몫은 맨 앞에 뒀어.'],
    'miyu/tori':['오늘 내 모자 각도 봤어?','봤어. 왼쪽으로 손톱만큼. 그럼 딱 맞아.'],
    'dot/miyu':['네 거울에 또 이상한 게 비쳤어. 찍어 왔어.','보여 줘. 괜찮으면 액자에 넣을게.'],
    'jadu/miyu':['오늘 우리 둘 다 같은 연보라 골랐더라.','그러게. 반나절 말 안 한 게 무색하네.'],
    'jadu/mugi':['네 화분에 핀 꽃 하나 꺾어도 될까?','응. 왼쪽 거. 그게 제일 오래가.'],
    'bami/jadu':['봉투에 붙일 꽃잎 눌러 놨어. 연분홍으로.','…고마워. 접은 종이에 적어서 줄게.'],
    'dori/jadu':['새 배 이름 자두호로 했어!','고마워. 돛에 묶을 리본 깃발 하나 더 만들어 줄까?'],
    'jadu/nunu':['네가 준 꽃관 쓰고 잤어. 아직 안 시들었어.','다행이다. 귀 옆에 눌린 자국은 괜찮아?'],
    'jadu/sori':['껍데기 위 꽃, 아직 있어?','응… 오후 내내 같이 다녔어. 아직 하얘.']
  };
  const leads={'dot/mugi':'mugi','bibi/dori':'dori','bami/podo':'podo','nabi/tori':'tori','nunu/sori':'nunu','bami/miyu':'miyu','miyu/sori':'sori','miyu/nabi':'nabi','miyu/tori':'tori','dot/miyu':'dot','jadu/miyu':'jadu','jadu/mugi':'jadu','bami/jadu':'jadu','dori/jadu':'dori','jadu/nunu':'nunu','jadu/sori':'jadu'};
  let config,members=[],room='',body,live=false,choosing=false,memoryView;
  const roomId=ids=>[...new Set(ids.filter(id=>cast.has(id)))].sort().slice(0,3).join('/');
  const stamp=()=>Date.now().toString(36)+'-'+(globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2));
  function localTurns(retained=false){
    const map=retained?new Map():new Map(locals);
    try{
      for(let i=0;i<localStorage.length;i++){
        const k=localStorage.key(i);
        if(!k?.startsWith(keyPrefix))continue;
        try{const turn=JSON.parse(localStorage.getItem(k));if(typeof turn?.room==='string' && Array.isArray(turn.rows) && Number.isFinite(turn.at))map.set(k,turn);}catch(_){}
      }
    }catch(_){}
    return [...map.entries()].sort((a,b)=>a[1].at-b[1].at || a[0].localeCompare(b[0]));
  }
  const history=(key,retained=false)=>localTurns(retained).filter(([,t])=>t.room===key)
    .flatMap(([,turn])=>turn.rows.map(row=>({...row,at:turn.at})));
  function discard(id){
    window.KkulDialogue?.cancel(id?'group/'+id:undefined);
    let ok=true;
    for(const [key,turn] of localTurns())if(!id||turn.room===id){
      locals.delete(key);
      try{localStorage.removeItem(key);}catch(_){ok=false;}
    }
    return ok;
  }
  function add(rows){
    const all=localTurns().filter(([,t])=>t.room===room);
    const turn={room,at:Math.max(Date.now(),(all.at(-1)?.[1].at||0)+1),rows};
    if(rows[0]?.from==='me'&&rows.length>1&&!rows.some(row=>row.source==='settings')&&!/기억|아까|저번|전에|누가|누구|뭐였|몇\s*(?:시|분|번)|했더라/.test(rows[0].text))
      window.KkulDialogue?.observe('group/'+room,members[0],rows[0].text,rows.slice(1));
    const k=keyPrefix+stamp();
    if(KkulKeepsakes.policy().chat){
      try{localStorage.setItem(k,JSON.stringify(turn));return k;}catch(_){}
    }
    locals.set(k,turn);return k;
  }
  function finishTurn(key,replies){
    const turn=localTurns().find(([k])=>k===key)?.[1];
    if(!turn||turn.room!==room||turn.rows.length!==1)return;
    const updated={...turn,rows:turn.rows.concat(replies)};
    window.KkulDialogue?.observe('group/'+room,members[0],turn.rows[0].text,replies);
    if(locals.has(key))locals.set(key,updated);
    else try{localStorage.setItem(key,JSON.stringify(updated));}catch(_){return;}
    populate();
  }
  function el(tag,cls,txt){
    const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;
  }
  function button(label,click,cls=''){
    const b=el('button',cls,label);b.type='button';b.onclick=click;return b;
  }
  const names=ids=>ids.map(id=>cast.get(id)?.name).filter(Boolean).join(', ');
  function portrait(id){
    const c=el('canvas','group-face');c.width=c.height=32;c.setAttribute('aria-hidden','true');
    KkuljamCompanions.draw(c.getContext('2d'),id,0,0,'awake');return c;
  }
  function pick(){
    memoryView=null;
    if(room)window.KkulDialogue?.cancel('group/'+room);
    choosing=true;const head=el('header','group-head');head.append(button('메시지로',config.back),el('h2','','함께 이야기할 친구'));
    const form=el('form','group-picker'),list=el('fieldset'),legend=el('legend','','두세 명을 골라요');list.append(legend);
    const checks=[],start=el('button','group-start','대화 열기');start.type='submit';
    for(const p of cast.values()){
      const label=el('label'),check=el('input');
      check.type='checkbox';check.value=p.id;check.checked=members.includes(p.id);
      label.append(portrait(p.id),el('span','',p.name),check);list.append(label);checks.push(check);
    }
    function selected(){return checks.filter(c=>c.checked).map(c=>c.value);}
    function update(){const n=selected().length;start.disabled=n<2||n>3;checks.forEach(c=>{c.disabled=n>=3&&!c.checked;});}
    form.onchange=update;form.onsubmit=e=>{e.preventDefault();if(!start.disabled)enter(selected());};
    update();form.append(list,start);body.replaceChildren(head,form);
  }
  function addOpening(){
    if(history(room).length||KkulKeepsakes.quiet())return;
    const a=members[0],b=members[1],p=roomId([a,b]),lines=pairLines[p];
    // A room whose first two have no written greeting still opens with what they are doing.
    const promised=window.KkulTurn?.promises?.().some(r=>members.some(id=>r.members.includes(id))&&r.date===new Date().toISOString().slice(0,10));
    if(!lines||promised){const rows=window.KkulTurn?.groupOpening?.(members)||[];if(rows.length)add(rows);return;}
    const first=leads[p],second=first===a?b:a;
    add([{from:first,text:lines[0]},{from:second,text:lines[1]}]);
  }
  function populate(){
    const stack=body.querySelector('.group-history');if(!stack)return;
    const fragment=document.createDocumentFragment(),rows=history(room);
    for(const m of rows.slice(-100)){
      if(m.from!=='me'&&!cast.has(m.from))continue;
      const line=el('div','group-line'+(m.from==='me'?' mine':''));
      if(m.from!=='me')line.dataset.dialogueSource=m.source||'rules';
      if(m.from!=='me')line.append(portrait(m.from));
      const txt=el('div');txt.append(el('small','',m.from==='me'?KkulAvatar.get().name:cast.get(m.from).name),el('p','',m.text));
      if(m.help)txt.append(button('도움받을 곳 보기',config.help,'group-help'));
      line.append(txt);fragment.append(line);
    }
    stack.replaceChildren(fragment);stack.scrollTop=stack.scrollHeight;
  }
  // Things residents actually bring to an outing. The second reply refers to
  // what the first speaker brought, including in a room made by the player.
  const basket={
    mugi:['바질 한 줌','바질 좀 잘라 왔어. 뜯자마자 손에서 냄새 나.','아까 딴 바질. 내 머리에 꽂힌 건 진짜 내 잎이야.'],
    bami:['종이 봉투','봉투 두 장 접어 갈게. 부스러기 생기면 여기 넣자.','그 종이 봉투. 귀퉁이에 토끼 그려 놨어.'],
    nabi:['발도장 쿠키','쿠키 담당 나. 맛본다고 하나 먹어서 홀수 됐어 ㅋㅋ','아까 그 발도장 쿠키. 이번엔 진짜 안 먹었어.'],
    dori:['파란 손수건','손수건 펴면 보자기 돼. 내 무릎만큼 작긴 해.','파란 손수건 여기! 매듭 풀면 돼.'],
    tori:['군밤','군밤! 내 모자 아니야. 헷갈리면 물어봐.','군밤이지. 봉투 밑이 아직 따끈해.'],
    nunu:['방석','난 방석 챙겼어. 풀밭에서 잘 눌리는 쪽으로.','응, 그 방석. 한쪽만 눌렸어. 잠깐 앉아 봤거든.'],
    bibi:['납작한 돌','돌 두 개 가져갈게. 바람에 보자기 안 날아가게.','그 돌. 주머니에 있어.'],
    dot:['유리병','빈 병 하나. 돌아올 때 뭐가 들어 있을지는 비밀. 나도 몰라.','유리병. 뚜껑까지 챙겼어, 이번엔.'],
    podo:['얇은 책','주머니에 들어가는 책 한 권. 다 읽으면 접시 받침도 돼.','그 얇은 책. 책갈피만 챙길 뻔했어.'],
    sori:['배 한 조각','배는 미리 잘라 놨어. 나 기다리다 갈색 될까 봐.','배 몇 쪽. 제일 두꺼운 건 네가 먹어.'],
    miyu:['꽃잎차','꽃잎차 우려 갈게. 뚜껑 꼭 닫아야 향이 안 날아가.','그 꽃잎차. 컵도 넉넉히 챙겼어.'],
    jadu:['작은 꽃다발','꽃다발 하나 묶어 갈게. 돗자리 가운데 두면 소풍 같잖아.','그 작은 꽃다발. 리본은 민트색으로 묶었어.']
  };
  function outingReply(first,second,old,text,addressed,quiet){
    if(quiet || /걱정|싫|안\s*갈|힘들|부담|무섭|자해|죽고|취소/.test(text))return null;
    // "나는 뭐 가져가면 돼?": asked about the player's own share, not about what each resident packs.
    if(/(?:나는|난|내가|나도)\s*(?:뭘|뭐)\s*(?:가져|챙기|챙겨|들고|준비|싸)/.test(text)){
      const rows=[{from:first,text:{dori:'너는 몸만 와도 돼! 먹을 건 우리가 챙길게.',bibi:'몸만 와. 나머진 우리가.',nabi:'넌 몸만 와. 쿠키는 내 담당.',nunu:'너는 그냥 와아. 방석은 내가 챙길게.',miyu:'너는 몸만 와. 컵은 내가 챙길게.',jadu:'너는 몸만 와. 돗자리 자리는 내가 맡아 둘게.'}[first]||'너는 몸만 와도 돼. 먹을 건 우리가 챙길게.'}];
      if(!addressed)rows.push({from:second,text:{bibi:'들고 오고 싶으면 마실 거.',nabi:'뭐라도 들고 싶으면 마실 거 하나.',tori:'굳이 하나 든다면 마실 것. 내가 심사해 줄게.',miyu:'그래도 들고 싶으면 꽃 한 송이. 향 좋은 걸로.',jadu:'그래도 들고 싶으면 좋아하는 컵 하나. 손잡이에 리본 묶어 줘도 돼?'}[second]||'그래도 하나 들고 오고 싶으면 마실 걸로.'});
      return rows;
    }
    if(/(?:뭘|뭐|어떤).{0,10}(?:챙|가져|먹|싸\s*갈|준비)|(?:소풍|피크닉).{0,8}(?:가자|갈래|가면|갈까|가고)/.test(text)){
      const [item,offer,reminder]=basket[first];
      const lastOffer=old.filter(m=>m.from===first && [offer,reminder,item+' 챙겼어.'].includes(m.text)).at(-1);
      const said=lastOffer ? (lastOffer.text===reminder ? item+' 챙겼어.' : reminder) : offer;
      // An invitation is accepted in words first, and the day is asked for if none was named.
      const inviting=/(?:소풍|피크닉|나들이).{0,8}(?:가자|갈래|갈까|가고|어때)/.test(text)&&!lastOffer;
      const noDay=inviting&&!window.KkulTurn?.dayIn?.(text);
      const answer=(inviting?({dori:'좋아, 가자! ',nabi:'콜. ',tori:'접수. ',bibi:'가자. ',nunu:'으응, 가자아. ',sori:'응, 가자. ',miyu:'가자. 자리는 내가 고를게. ',jadu:'좋다, 소풍. '}[first]||'좋아, 가자. '):'')+said;
      const rows=[{from:first,text:answer}];
      if(!addressed){
        const hasFinal=(item.charCodeAt(item.length-1)-44032)%28!==0;
        const subject=item+(hasFinal?'은':'는');
        const reactions={
          nabi:subject+' 내 배낭에 쏙. 부스러기 좀 묻어도 봐줘.',
          tori:subject+' 내가 들게! 모자 위에 얹으면 두 손이 남거든.',
          dori:subject+' 여기 올려. 손수건 네 귀퉁이 묶어 보자.',
          bibi:subject+' 여기 둬. 내가 들게.',
          bami:subject+' 따로 싸 줄까? 종이가 한 장 남았어.',
          dot:subject+' 창가에 두자. 사진 한 장 찍고 챙길래.',
          nunu:subject+' 내 방석 옆에 둬. 여긴 안 굴러가.',
          podo:subject+' 챙겼다고 적어 둘게. 연필 어디 갔지.',
          sori:subject+' 먼저 가져가 줘. 나는 천천히 따라갈게.',
          mugi:subject+' 그늘에 뒀어. 자, 이제 출발?',
          miyu:subject+' 보자기 가운데 두자. 모서리는 내가 반듯하게 맞출게.',
          jadu:subject+' 가운데 두자. 옆에 꽃 한 송이 놓아도 될까?'
        };
        rows.push({from:second,text:reactions[second]+(noDay?' 근데 언제 갈까?':'')});
      }
      return rows;
    }
    if(/(?:누가|누구).*(?:챙|가져|담당|준비)|(?:챙기|가져오).{0,5}(?:기로|랬)/.test(text)){
      const mentioned=members.find(id=>text.includes(basket[id][0]) || text.includes(basket[id][0].split(' ').at(-1)));
      if(mentioned && old.some(m=>m.from===mentioned && m.text===basket[mentioned][1]))return [{from:mentioned,text:'나. '+basket[mentioned][0]+' 챙겨 뒀어.'}];
    }
    return null;
  }
  function send(text){
    const dialogue=window.KkulDialogue,scope='group/'+room;
    if(dialogue?.busy(scope))return false;
    const old=history(room,KkulKeepsakes.policy().chat),last=old.filter(m=>m.from!=='me').at(-1);
    const addressed=members.find(id=>text.includes(cast.get(id).name));
    const prior=old.filter(m=>m.from==='me').length;
    const first=addressed||members[(Math.max(0,members.indexOf(last?.from))+1)%members.length];
    const second=members[(members.indexOf(first)+1)%members.length], world=KkulWorld.snapshot(new Date(),config.worldOptions());
    const rows=[{from:'me',text}];
    const compact=text.replace(/\s+/g,'');
    if(/죽고싶|자살하고싶|자해하고싶|목숨을끊고싶/.test(compact) && !/싶(?:지않|진않|은건아|은게아)/.test(compact)){
      const answer=KkulDMVoice.reply(first,{kind:'text',text,turn:prior});
      add(rows.concat({from:first,text:answer.text,help:true}));populate();return;
    }
    const policyAnswer=dialogue?.policyReply(first,text,'group');
    if(policyAnswer){add(rows.concat({from:first,text:policyAnswer.text,source:'settings'}));populate();return;}
    const planned=!world.quiet&&window.KkulTurn?.groupPlan?.(text,old,members,basket);
    if(planned){add(rows.concat(planned));populate();return;}
    const outing=outingReply(first,second,old,text,addressed,world.quiet);
    const bye=dialogue?.polite(first,text);
    if(bye){add(rows.concat({from:first,text:bye.text}));populate();return;}
    if(outing){add(rows.concat(outing));populate();return;}
    function answer(id,other,following){
      const data=KkulConversation.groupReply(id,{text,history:old.concat(rows.slice(1)),other,world,
        bond:KkulDMStore.thread(id).bond,following,lastSpeaker:rows.at(-1).from});
      const full=typeof data==='string'||!data?data:(!following&&window.KkulTurn?.enrich(id,text,old.concat(rows.slice(1)),data,{channel:'group'})||data);
      const line=typeof full==='string'?full:full?.text;
      return dialogue?.foodReview?.(text,old,line)?.text||line;
    }
    const reality=dialogue?.grounding(first,text);
    // "다들 뭐 해?": each says what it is doing now, not a line from its stock.
    const asksAll=/다들|너희|너네|얘들|모두|둘\s*다|셋\s*다/.test(text)&&/뭐\s*해|뭐\s*하|뭐하/.test(text);
    const firstLine=asksAll&&window.KkulTurn?.now(first,{plain:true}) || reality?.text || answer(first,second,false);
    if(!reality && firstLine && dialogue?.eligible(text,{text:firstLine},scope)&&dialogue.canSend(scope)){
      const atRoom=room, chat=KkulKeepsakes.policy().chat, turn=add(rows);
      dialogue.generate(scope,first,text,{members,bond:KkulDMStore.thread(first).bond}).then(result=>{
        if(!live||choosing||room!==atRoom||result?.cancelled||chat!==KkulKeepsakes.policy().chat)return;
        const fallback=result?.fallback==='filtered'?dialogue.fallback(first,text,old):firstLine;
        finishTurn(turn,(result?.lines||[fallback]).map(line=>({from:first,text:line,source:result?.provider||result?.fallback||'rules'})));
      });populate();return true;
    }
    if(firstLine)rows.push({from:first,text:firstLine});
    const social=/소풍|쿠키|과자|가자|함께|같이|얘들|다들|너희|너네|ㅋㅋ|ㅎㅎ/.test(text);
    if(!addressed && social && !world.quiet && (prior%2===0||members.length===3)){
      // "다들 뭐 해?" is answered by each for itself.
      const everyone=/다들|너희|너네|얘들|모두|둘\s*다|셋\s*다/.test(text)&&/뭐\s*해|뭐\s*하|뭐하|어디/.test(text);
      const next=everyone&&window.KkulTurn?.now(second,{plain:true})||answer(second,first,true);
      if(next && next!==firstLine)rows.push({from:second,text:next});
    }
    add(rows);populate();
  }
  function enter(ids){
    room=roomId(ids);members=room.split('/');KkulDMStore.setOccupant(members[0]);choosing=false;addOpening();
    const head=el('header','group-head group-room-head'), title=el('h2');
    const info=el('aside','group-info');info.id='groupInfo';info.hidden=true;info.setAttribute('aria-label','대화 정보');
    const infoList=el('dl','room-data-info');
    const label=names(members);
    const infoToggle=button(label,()=>{
      info.hidden=!info.hidden;infoToggle.setAttribute('aria-expanded',String(!info.hidden));
      if(!info.hidden)refreshInfo();
    },'group-room-title');
    function refreshInfo(){window.KkulDialogue?.roomInfo(infoList,members.map(id=>cast.get(id).name));}
    infoToggle.id='groupInfoToggle';infoToggle.setAttribute('aria-label',label+' 대화 정보');
    infoToggle.setAttribute('aria-expanded','false');infoToggle.setAttribute('aria-controls',info.id);
    title.append(infoToggle);head.append(button('메시지로',config.back),title,button('친구 선택',pick));
    const settings=button('보관과 기억 설정',()=>{
      const screen=el('div','group-memory-screen');
      const thread=[head,info,h,foot];thread.forEach(n=>{n.hidden=true;});body.append(screen);
      memoryView=KkulKeepsakes.open(screen,'settings',()=>{
        memoryView=null;screen.remove();thread.forEach(n=>{n.hidden=false;});
        refreshInfo();settings.focus({preventScroll:true});
      });
      screen.querySelector('h2')?.focus({preventScroll:true});
    },'group-memory-link');
    info.append(infoList,settings);
    const h=el('div','group-history');h.setAttribute('role','log');h.setAttribute('aria-label','주민 단체 대화');
    const foot=el('form','group-compose'),input=el('input'),submit=el('button','','보내기');
    input.id='groupInput';input.placeholder='친구들에게 한마디';input.setAttribute('aria-label',input.placeholder);
    input.maxLength=300;input.autocomplete='off';submit.type='submit';submit.disabled=true;input.oninput=()=>{submit.disabled=!input.value.trim();};
    foot.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(text&&send(text)!==false){input.value='';submit.disabled=true;}};
    foot.append(input,submit);body.replaceChildren(head,info,h,foot);populate();
  }
  function open(ids=[]){
    config.open('groupOv');body=document.getElementById('groupOv');live=true;
    const key=roomId(ids);members=key?key.split('/'):[];
    if(members.length>=2)enter(members);else pick();
  }
  function leave(){if(room)window.KkulDialogue?.cancel('group/'+room);KkulDMStore.setOccupant(null);live=false;choosing=false;memoryView=null;members=[];room='';if(body)body.replaceChildren();}
  window.addEventListener('storage',e=>{
    if(!live||choosing)return;
    if(e.key===null||e.key.startsWith(keyPrefix))populate();
    const info=body.querySelector('#groupInfo');
    if(info&&!info.hidden&&(e.key===null||e.key==='kkuljam.dialogue.provider.v1'||e.key==='kkuljam.village.scrapbook.v1/policy'))
      window.KkulDialogue?.roomInfo(info.querySelector('dl'),members.map(id=>cast.get(id).name));
  });
  window.KkulGroup={mount(options){config=options;},open,leave,reset:discard,history,
    rooms:(retained=false)=>[...new Set(localTurns(retained).map(([,t])=>t.room))].map(id=>({id,label:names(id.split('/'))})),
    back(){
      if(!live)return false;
      if(memoryView)return memoryView.back();
      const toggle=body.querySelector('#groupInfoToggle');
      if(toggle?.getAttribute('aria-expanded')==='true'){toggle.click();toggle.focus();return true;}
      if(!choosing){pick();return true;}
      config.back();return true;
    }};
}());
