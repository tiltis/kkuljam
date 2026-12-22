/* A small local post office. A missed day never creates a pile of deliveries. */
(function () {
  'use strict';

  const key='kkuljam.village.mail.v1', oldKey='kkuljam.mail.v1';
  const art=window.KkuljamCompanions;
  const residents=new Map(art.list.map(pal=>[pal.id,pal]));
  const types={letter:'편지',parcel:'택배',text:'문자',visit:'문자'};
  const posts={
    welcome:{from:'mugi',type:'letter',subject:'온실 옆 작은 집',lines:['안녕, 꽃밭에 사는 무기야. 온실 옆에 새싹이 삐죽 나온 지붕 보이지? 거기가 우리 집이야.','창문에 초록 잎 두 장이 까딱거리면 그건 나야. 너한테 손 흔드는 중!']},
    handkerchief:{from:'dori',type:'text',subject:'손수건 베개 완성!',lines:['파란 손수건을 두 번 접으니 내 머리에 꼭 맞는 베개가 됐어. 괜찮으면 이거 들고 네 방에서 좀 쉬어도 돼?']},
    firstBoat:{from:'bibi',type:'parcel',gift:'boat',giftName:'빨간 종이배',subject:'물에 띄우기 아까운 배',lines:['포구에서 접었어. 창문을 세 개나 그렸더니 물에 띄우기가 아깝더라. 네 선반에 정박해도 돼?']},
    foldingEar:{from:'bami',type:'visit',subject:'베개 하나 들고 갈까?',lines:['내 베개에 귀 놓을 자리를 딱 만들어 놨어. 오늘 네 방 한쪽에서 같이 쉬어도 될까?']},
    flour:{from:'nabi',type:'text',subject:'반죽은 안 했는데',lines:['이불을 꾹꾹 누르고 있었더니 앞발에 보풀이 묻었어. 꼭 밀가루 묻힌 것 같지.']},
    longScarf:{from:'podo',type:'letter',subject:'목도리 두 바퀴',lines:['바람이 불어서 목도리를 한 바퀴 더 감았어. 그랬더니 고개를 돌릴 때마다 몸도 같이 돌아가.','덕분에 못 보고 지나칠 뻔한 풀꽃 하나를 발견했어. 보라색이었어.']},
    shellbox:{from:'sori',type:'parcel',gift:'shell',giftName:'분홍 조개껍데기',subject:'작은 포구에서 주운 것',lines:['물 빠진 자리를 천천히 건너다 만났어. 뒤집으면 안쪽이 복숭아색이야. 손바닥에 꼭 맞더라.']},
    windowSeat:{from:'nunu',type:'visit',subject:'조용한 쪽은 내 자리',lines:['오늘 내 이마에 베개 자국이 세 줄이나 났어. 괜찮으면 네 방에서도 살짝 눕고 싶어. 옆자리를 조금 빌려줄래?']},
    hat:{from:'tori',type:'text',subject:'모자에 빗방울',lines:['도토리 모자를 벗었는데 빗방울이 또르르 굴러 나왔어. 한동안 내 머리 위에서 같이 걸었나 봐.']},
    raindrop:{from:'dot',type:'letter',subject:'가방 바닥의 작은 얼룩',lines:['버섯 갓에서 떨어진 빗방울을 가방에 넣고 집까지 걸어왔어.','꺼내 보니 얼룩만 남았네. 네게 보여주고 싶었는데, 대신 편지 귀퉁이에 동그라미 하나 그려 둬. ○']},
    slow:{from:'sori',type:'text',subject:'드디어 그늘에 도착',lines:['오늘은 화분 그림자를 따라 걸었어. 거의 다 왔는데 해가 움직이더라. 내일은 화분을 따라가 보려고.']},
    quilt:{from:'nabi',type:'visit',subject:'이불 끝에 자리 있어?',lines:['푹신한 데를 잘 찾는 앞발이야. 괜찮다면 내가 네 이불 끝에 동그랗게 말고 누울게.']},
    mint:{from:'mugi',type:'text',subject:'바람이 지나간 자리',lines:['오늘 바람은 내 잎 왼쪽부터 불었어. 한쪽씩 간지러운 것도 좀 웃기지.']},
    glass:{from:'bibi',type:'text',subject:'유리 조각을 비췄어',lines:['햇살에 초록 유리를 비췄더니 천장에 콩알만 한 무늬가 생겼어. 네가 보면 무슨 모양이라고 할까?']},
    lakeMoon:{from:'miyu',type:'letter',subject:'호수 한가운데 달',lines:['어젯밤엔 달이 호수 한가운데까지 내려왔어. 잔교 끝에 앉아서 찻잔이 식을 때까지 봤어.','편지는 원래 잘 안 쓰는데, 이건 적어 두고 싶었어. 네 창문에서도 보였으면 좋겠다.']},
    crownBox:{from:'jadu',type:'letter',subject:'말린 꽃 한 상자',lines:['이사 올 때 리본 한 상자랑 말린 꽃만 들고 왔어. 그런데 아침마다 꽃밭에 가다 보니 상자가 금방 찼어.','오늘 엮은 꽃관 중에 연분홍 하나가 남았어. 네 창가에 어울릴 것 같은데, 다음에 가져가도 될까?']}
  };
  const first=['welcome','handkerchief','firstBoat'];
  // Letters from residents who moved in later are kept out of the route, so no save's order of letters shifts.
  // Once a save has had a few letters, each of them comes once, in place of the next one.
  const late=['lakeMoon','crownBox'];
  const route=Object.keys(posts).filter(id=>!first.includes(id)&&!late.includes(id));
  const revisits=route.filter(id=>['text','visit'].includes(posts[id].type));
  const replies={
    mugi:['나도 손 흔들었어','봤어! 내 왼쪽 잎이 먼저 알아챘어.'],
    dori:['손수건이 베개가 돼?','내 머리가 작아서 다행이지. 세 번 접으면 너무 높더라.'],
    bibi:['나도 포구에 가 보고 싶어','같이 가면 내가 납작한 돌이 많은 길로 데려가 줄게.'],
    bami:['베개 편해 보인다','접힌 귀가 꼭 들어가는 자리가 있어. 그게 내 자랑이야.'],
    nabi:['그 앞발 좀 보고 싶다','두 개 다 내밀게. 오늘은 왼발이 조금 더 폭신해.'],
    podo:['그 꽃, 나도 보고 싶어','다음에 걸을 땐 거기서 잠깐 멈추자. 나만 아는 길이거든.'],
    sori:['천천히 같이 가자','그럼 네 신발 옆에 내 길을 살짝 내 둘게.'],
    nunu:['베개 자국 보여 줘','여기 하나, 둘… 어라, 마지막 건 원래 내 곱슬이네.'],
    tori:['모자 안이 궁금해','내일 햇볕 좋은 데서 살짝 들어 보여 줄게.'],
    dot:['동그라미 잘 받았어','다행이다. 종이 위의 물방울은 마르지 않네.'],
    miyu:['나도 그 달 보고 싶어','그럼 다음 맑은 저녁에 잔교로 와. 찻잔 하나 더 챙길게.'],
    jadu:['연분홍 꽃관 보고 싶어','그럼 내일 들고 갈게. 창가 어디에 둘지는 네가 골라 줘.']
  };
  let options,body,view='inbox',selected=null,store=null,localOnly=false;
  const el=(tag,cls,text)=>{
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!==undefined)n.textContent=text;
    return n;
  };
  function button(label,cls,id,fn){
    const b=el('button',cls,label);
    b.type='button'; if(id)b.id=id; b.addEventListener('click',fn);
    return b;
  }
  function dayKey(){
    const d=new Date();
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  function dayNum(day){return Date.parse(day+'T00:00:00Z')/86400000;}
  function validDay(day){
    if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(dayNum(day)))return false;
    return new Date(day+'T00:00:00Z').toISOString().slice(0,10)===day;
  }
  function receipt(id,day){return {id,day,read:false,replied:false,claimed:false};}
  // Old saves may hold many unread letters; the badge never shows more than one waiting.
  function unread(){return store&&store.entries.some(r=>!r.read)?1:0;}
  function updateCount(){if(options.onInboxChange)options.onInboxChange(unread());}
  function read(){
    if(localOnly)return;
    try{
      const s=JSON.parse(localStorage.getItem(key));
      if(!s||!validDay(s.last)||!Number.isSafeInteger(s.cursor)||s.cursor<0||!Array.isArray(s.entries)){store=null;return;}
      const seen=new Set();
      const entries=s.entries.filter(r=>{
        if(!r||!Object.hasOwn(posts,r.id)||!validDay(r.day)||seen.has(r.day+'/'+r.id))return false;
        seen.add(r.day+'/'+r.id);return true;
      }).map(r=>({...receipt(r.id,r.day),read:r.read===true,replied:r.replied===true,claimed:r.claimed===true}));
      store={last:s.last,cursor:s.cursor,entries};
    }catch(_){/* An unavailable store can still serve letters this session. */}
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(store));localOnly=false;}catch(_){localOnly=true;}
    updateCount();
  }
  function deliver(){
    read();const day=dayKey();
    if(window.KkulKeepsakes?.quiet()){updateCount();return;}
    if(!store){
      store={last:day,cursor:0,entries:first.map(id=>receipt(id,day))};save();
    }else if(dayNum(day)-dayNum(store.last)>=2&&!store.entries.some(r=>!r.read)){
      // Away days never pile up letters: a new one comes only when the last one has been opened.
      const owed=store.cursor>=3&&late.find(id=>!store.entries.some(r=>r.id===id));
      if(owed){store.entries.unshift(receipt(owed,day));store.last=day;save();return;}
      const i=store.cursor, id=i<route.length?route[i]:revisits[(i-route.length)%revisits.length];
      store.entries.unshift(receipt(id,day));store.cursor++;store.last=day;save();
    }else updateCount();
  }
  const receiptKey=r=>r.day+'/'+r.id;
  function edit(k,field){
    read();
    const row=store&&store.entries.find(r=>receiptKey(r)===k);
    if(!row)return false;
    if(!row[field]){row[field]=true;save();}
    return true;
  }
  function archive(){
    try{
      const s=JSON.parse(localStorage.getItem(oldKey));
      return s&&Array.isArray(s.inbox)?s.inbox.filter(v=>typeof v==='string'&&/^\[꿀잠 (엽서|답장)\]\r?\n/.test(v)).slice(0,60):[];
    }catch(_){return [];}
  }
  function dateLabel(day){return Number(day.slice(5,7))+'월 '+Number(day.slice(8))+'일';}
  function resident(id){return residents.get(id)||art.list[0];}
  function portrait(id,large){
    const c=el('canvas',large?'vm-portrait vm-large':'vm-portrait');
    c.width=c.height=art.hasModelPortrait(id)?96:art.width;
    c.setAttribute('aria-hidden','true');
    const ctx=c.getContext('2d');
    function paint(){
      ctx.clearRect(0,0,c.width,c.height);
      if(!art.drawModelPortrait(ctx,id,0,0,c.width,c.height,'awake',paint)){
        ctx.save();ctx.scale(c.width/art.width,c.height/art.height);art.draw(ctx,id,0,0);ctx.restore();
      }
    }
    paint();return c;
  }
  function heading(text){const h=el('h2','vm-heading',text);h.tabIndex=-1;return h;}
  function close(){if(options.close)options.close();else body.closest('.ov').querySelector('[data-close]').click();}
  function inside(){return !!body.closest('.ov.on');}
  function change(next,k){
    view=next;selected=k||null;render();
    const panel=body.closest('.ov');if(panel)panel.scrollTop=0;
    const title=body.querySelector('h2');if(title)title.focus({preventScroll:true});
  }
  function back(){return button('우편함으로','vm-back','villageBack',()=>{const last=selected;change('inbox');const item=Array.from(body.querySelectorAll('[data-key]')).find(b=>b.dataset.key===last);if(item)item.focus();});}
  function letterRow(r){
    const post=posts[r.id],pal=resident(post.from),k=receiptKey(r);
    const b=button('','vm-row',null,()=>{if(edit(k,'read'))change('post',k);else change('inbox');});
    b.dataset.mail=post.type;b.dataset.key=k;
    const stamp=el('span','vm-stamp vm-'+post.type);stamp.append(portrait(pal.id,false));
    const copy=el('span','vm-summary');
    const by=el('span','vm-by',pal.name+' · '+types[post.type]);
    copy.append(by,el('span','vm-subject',post.subject));
    const meta=el('span','vm-meta'),d=el('time','',dateLabel(r.day));d.dateTime=r.day;meta.append(d);
    if(!r.read){const unread=el('span','vm-dot');unread.setAttribute('aria-label','안 읽음');meta.append(unread);}
    b.append(stamp,copy,meta);return b;
  }
  function inbox(){
    const pal=resident(options.getCompanion&&options.getCompanion());
    const header=el('header','vm-header');header.append(heading('마을 우편함'),el('span','vm-mailbox-art'));header.lastChild.setAttribute('aria-hidden','true');
    const write=button('','vm-write','villageWrite',()=>options.openDM(pal.id));
    write.append(portrait(pal.id,false),el('span','',pal.name+'에게 문자 보내기'),el('span','vm-arrow','▶'));write.lastChild.setAttribute('aria-hidden','true');
    const list=el('div','vm-list');(store?.entries||[]).forEach(r=>list.append(letterRow(r)));
    if(!list.childElementCount)list.append(el('p','vm-line','우편함이 비어 있어요. 지붕 위에서 바람개비만 천천히 돌아가요.'));
    body.append(header,write,list);
    const played=art.list.filter(pal=>options.getMemory(pal.id));
    if(played.length){
      const memories=el('details','vm-memories');
      memories.append(el('summary','','오늘 함께 논 이야기'));
      for(const pal of played){
        const ask=button(pal.name+'에게 물어보기','vm-link',null,()=>options.openDM(pal.id,'오늘 뭐 했어?'));
        ask.dataset.ask=pal.id;memories.append(ask);
      }
      body.append(memories);
    }
    if(archive().length)body.append(button('예전에 받은 엽서','vm-back','villageArchive',()=>change('archive')));
  }
  function showPost(r){
    const post=posts[r.id],pal=resident(post.from),k=receiptKey(r);
    const paper=el('article','vm-paper vm-paper-'+post.type);
    const from=el('div','vm-sender'),who=el('div','vm-from');
    const date=el('time','',dateLabel(r.day));date.dateTime=r.day;
    who.append(el('span','',pal.name+'의 '+types[post.type]),date);
    from.append(portrait(pal.id,true),who);
    paper.append(from,heading(post.subject));post.lines.forEach(line=>paper.append(el('p','vm-line',line)));
    if(post.type==='letter')paper.append(el('p','vm-sign',pal.name+' 보냄'));
    if(post.gift){
      const wrap=el('div','vm-gift'+(r.claimed?' vm-opened':''));
      const icon=el('span','vm-box-art');icon.setAttribute('aria-hidden','true');
      wrap.append(icon,el('span','',post.giftName));paper.append(wrap);
    }
    body.append(back(),paper);
    const actions=el('div','vm-actions');
    const book=window.KkulKeepsakes;
    if(post.type==='letter' && book?.policy().keepsakes){
      const source='post/'+k;
      const saved=book.items(pal.id).some(i=>i.source===source);
      const keep=button(saved?'추억에 담긴 편지':'편지 간직하기','vm-secondary','villageKeepLetter',()=>{
        const item=book.add({resident:pal.id,kind:'letter',from:'friend',source,title:post.subject,text:post.lines.join('\n')});
        keep.textContent=item?.saved?'추억에 담긴 편지':item?'이번 창에 담긴 편지':'편지 보관이 꺼져 있어요';keep.disabled=!!item;
      });
      keep.disabled=saved;actions.append(keep);
    }
    if(post.gift){
      if(r.claimed)actions.append(button('방에서 보기','vm-primary','villageShowRoom',close));
      else actions.append(button('택배 열어 선반에 놓기','vm-primary','villageClaim',()=>{
        if(options.claimGift(post.gift)){
          book?.add({resident:pal.id,kind:'gift',from:'friend',source:'post/'+k,title:post.giftName,text:post.lines.join('\n')});
          edit(k,'claimed');change('post',k);
          const box=body.querySelector('.vm-gift');if(box)box.classList.add('vm-unwrapped');
          body.querySelector('#villageStatus').textContent=post.giftName+' 선반에 놓았어요.';
          body.querySelector('#villageShowRoom').focus({preventScroll:true});
        }else body.querySelector('#villageStatus').textContent='소품을 놓지 못했어요. 다시 열어볼 수 있어요.';
      }));
    }
    if(post.type==='visit'||r.id==='handkerchief'){
      actions.append(button(pal.name+' 내 방에 초대하기','vm-primary','villageInvite',()=>{
        if(options.invite(pal.id))return;
        const apart=window.KkulTiffs?.apartNote?.(pal.id,window.KkulCollection?.guests?.()||[]);
        if(apart){body.querySelector('#villageStatus').textContent=apart;return;}
        body.querySelector('#villageStatus').textContent='세 자리가 다 찼어요. 한 친구를 배웅하면 초대할 수 있어요.';
        let seats=body.querySelector('#villageSeats');
        if(!seats){seats=button('방 자리 보기','vm-secondary','villageSeats',options.openGuests);actions.prepend(seats);}
        seats.focus();
      }));
    }
    const reply=replies[pal.id];
    if(r.replied){
      const chat=el('div','vm-exchange');chat.append(el('p','vm-self',reply[0]),el('p','vm-answer',pal.name+' · '+reply[1]));actions.append(chat);
    }else{
      actions.append(button('“'+reply[0]+'” 답장하기','vm-secondary','villageDayReply',()=>{
        if(edit(k,'replied')){change('post',k);const a=body.querySelector('.vm-answer');a.tabIndex=-1;a.focus({preventScroll:true});}
      }));
    }
    actions.append(button(pal.name+'에게 문자 보내기','vm-secondary','villagePostDM',()=>options.openDM(pal.id)));
    actions.append(button('밤 이야기하기','vm-link','villageReply',()=>options.openChat(pal.id)));
    const status=el('p','vm-status');status.id='villageStatus';status.setAttribute('role','status');body.append(actions,status);
  }
  function render(){
    body.replaceChildren();
    if(view==='archive'){
      body.append(back(),heading('예전에 받은 엽서'));
      archive().forEach(raw=>{
        const lines=raw.split(/\r?\n/);
        const stamp=lines.findIndex(s=>s.startsWith('꿀잠 우표 '));
        const card=el('article','vm-old');lines.slice(1,stamp<0?lines.length:stamp).forEach(s=>card.append(el('p','vm-line',s)));body.append(card);
      });return;
    }
    if(view==='post'){
      const r=store&&store.entries.find(r=>receiptKey(r)===selected);
      if(r){showPost(r);return;}
    }
    view='inbox';inbox();
  }
  function mount(config){
    options=config;body=config.body||document.getElementById('friendsBody');deliver();
  }
  function open(){deliver();(options.openOverlay||options.open)();change('inbox');}
  function reset(){
    let ok=true;for(const k of [key,oldKey]){try{localStorage.removeItem(k);}catch(_){ok=false;}}
    localOnly=!ok;store=null;view='inbox';selected=null;if(body)body.replaceChildren();updateCount();return ok;
  }
  window.addEventListener('storage',e=>{
    if(!body||localOnly||(e.key!==key&&e.key!==oldKey&&e.key!==null))return;
    read();updateCount();if(inside())render();
  });
  window.KkulFriends={mount,open,refresh:deliver,reset,portrait,count:unread};
}());
