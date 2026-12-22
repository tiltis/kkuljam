/* The room and the window share the same small, local collection. */
(function () {
  'use strict';

  const friends = window.KkuljamCompanions;
  const first = friends.list[0].id;
  const storageKey = 'kkuljam.room.v1';
  const guestLimit = 3;
  const farewellDuration = 3 * 3600000;
  const arriving = {
    mugi:'잎사귀 두 장만 빗고 갈게!', bami:'잠깐, 접힌 귀 좀 펴고. 됐다!',
    nabi:'내가 이불 귀퉁이 하나 맡을게.', dori:'파란 손수건 챙겼어. 간다!',
    tori:'도토리 모자 쓸까? 그냥 들고 갈래.', nunu:'베개 자국 난 채로 가도 되지?',
    bibi:'초록 유리 조각도 보여 주러 갈게.', dot:'가방에 빗방울 하나 담았어. 곧 봐!',
    podo:'목도리 끝이 문에 꼈어. 아, 뺐다!', sori:'문턱을 넘는 중이야. 거의 다 왔어.',
    miyu:'리본만 다시 매고 갈게. 금방이야.',
    jadu:'꽃관 하나 들고 갈게. 네 방에 어울릴 것 같아.'
  };
  const scenes = {
    river: {
      name: '강변 철교',
      stops: [
        {name:'기차 창가', text:'창틀에 놓인 바질에서 새잎이 났어요. 옆에 작은 화분 하나가 더 있어요.', item:'basil', pals:['mugi','nabi','podo']},
        {name:'강둑 벤치', text:'벤치 틈에서 반으로 접힌 승차권이 나왔어요. 뒷면에는 철교를 건너는 기차가 그려져 있어요.', item:'ticket', pals:['bami','dori']}
      ]
    },
    port: {
      name: '작은 포구',
      stops: [
        {name:'조개밭', text:'물이 빠진 자리에 빈 조개껍데기가 남았어요. 손바닥에 올리니 안쪽이 복숭아 빛이에요.', item:'shell', pals:['tori','nunu','dot']},
        {name:'배 매는 곳', text:'낚싯배 옆에 종이배가 걸려 있어요. 연필로 작게 그린 창문이 세 개예요.', item:'boat', pals:['bibi','sori']}
      ]
    }
  };
  const keepsakes = {
    basil:{name:'바질 화분',colors:['#493748','#b3d886','#60986e','#f0ac84','#aa6862'],rows:[
      '............','......11....','...11.121...','..122.21....','...1222.....','....12.11...','.....21121..','...000000...','...333333...','....3443....','....4334....','.....44.....']},
    ticket:{name:'철교 승차권',colors:['#5b424b','#f4d090','#f8e1ad','#bc7e6e','#6b5567'],rows:[
      '............','............','....0000000.','..001121210.','.0111222230.','.0124442210.','..124422220.','.0222211000.','.0121000....','.0000.......','............','............']},
    shell:{name:'분홍 조개껍데기',colors:['#704b65','#f6d5b8','#d99ba4','#ba7c94','#fff0cf'],rows:[
      '............','....00.00...','..00110110..','.0141212140.','.0421212120.','.0121212130.','..021212130.','...0222230..','....03330...','....01120...','.....000....','............']},
    boat:{name:'빨간 종이배',colors:['#684152','#efb7a4','#d98283','#b05b70','#ffdec4'],rows:[
      '............','............','.....0......','....010.....','...04120....','..0441120...','000111110000','.1222333220.','..12233320..','...122320...','....0000....','............']}
  };
  const places = {};
  Object.keys(scenes).forEach(view => scenes[view].stops.forEach((stop, index) => {
    [stop.item, ...stop.pals].forEach(id => { places[id] = {view, index}; });
  }));
  const portraits = new Map();
  const items = new Map();
  const friendById = new Map(friends.list.map(f => [f.id, f]));
  let options, drawer, windowHost, drawerContent, drawerStatus, windowContent, windowStatus;
  let tab = 'friends', view = 'river', stopIndex = 0, windowExpanded = false, pendingPlace = null;
  let memoryOnly = false;

  // Keep the old 'active' value as the preferred night correspondent. Only
  // visit records grant access to the house, including on an upgraded save.
  function emptyRoom() {
    return {pals:[first], items:[], active:first, decor:null, visits:[], farewells:{}, doNotKnockUntil:0};
  }
  function expireVisit(room,visit,now){
    if(visit.until>now)return false;
    const until=visit.until+farewellDuration;
    if(until>now)room.farewells[visit.id]=Math.max(room.farewells[visit.id]||0,until);
    return true;
  }
  function restore(raw) {
    const clean = emptyRoom();
    if (!raw || typeof raw !== 'object') return clean;
    if (Array.isArray(raw.pals)) {
      clean.pals = [...new Set([first, ...raw.pals.filter(id => friendById.has(id))])];
    }
    if (Array.isArray(raw.items)) {
      clean.items = [...new Set(raw.items.filter(id => Object.hasOwn(keepsakes, id)))];
    }
    if (clean.pals.includes(raw.active)) clean.active = raw.active;
    if (clean.items.includes(raw.decor)) clean.decor = raw.decor;
    const saved = Array.isArray(raw.visits) ? raw.visits : [raw.visit];
    const now = Date.now();
    if(Number.isFinite(raw.doNotKnockUntil)&&raw.doNotKnockUntil>now&&raw.doNotKnockUntil-now<48*3600000)
      clean.doNotKnockUntil=raw.doNotKnockUntil;
    for(const [id,until] of Object.entries(raw.farewells||{})){
      if(friendById.has(id)&&Number.isFinite(until)&&until>now&&until-now<=4*3600000)clean.farewells[id]=until;
    }
    for (const visit of saved) {
      if (!visit || !friendById.has(visit.id) || !Number.isFinite(visit.until) ||
          expireVisit(clean,visit,now) || visit.until-now > 26*3600000 || clean.visits.some(v=>v.id===visit.id)) continue;
      const foot = visit.foot;
      clean.visits.push({id:visit.id,until:visit.until,...(visit.knocked===true?{knocked:true}:{}),...(foot && Number.isFinite(foot.x) && Number.isFinite(foot.y)
        ? {foot:{x:Math.min(181,Math.max(12,foot.x)),y:Math.min(108,Math.max(47,foot.y))}} : {})});
      if (!clean.pals.includes(visit.id)) clean.pals.push(visit.id);
      if (clean.visits.length === guestLimit) break;
    }
    return clean;
  }
  function readRoom() {
    try {
      const raw=JSON.parse(localStorage.getItem(storageKey)),clean=restore(raw);
      const visits=Array.isArray(raw?.visits)?raw.visits:[raw?.visit];
      // Persist departures even when the app slept through the deadline. A wall-clock correction must not revive them.
      if(visits.some(v=>Number.isFinite(v?.until)&&v.until<=Date.now())){
        try{localStorage.setItem(storageKey,JSON.stringify(clean));}catch(_){memoryOnly=true;}
      }
      return clean;
    }
    catch (_) { return null; }
  }
  let room = readRoom() || emptyRoom();
  let chosenPal = room.active, chosenItem = room.decor || room.items[0] || 'basil';
  let departureTimer;

  function guests() {
    const now = Date.now();
    return room.visits.filter(v=>v.until>now).map(v=>v.id);
  }
  function arrivedGuests(){
    // The village writes a foot position on crossing the threshold. A pending
    // invitation or preferred correspondent must not appear on the spare mat.
    return room.visits.filter(v=>v.until>Date.now()&&v.foot).map(v=>v.id);
  }
  function nextMorning(){
    const date=new Date();
    date.setHours(6,0,0,0);
    if(date.getTime()<=Date.now())date.setDate(date.getDate()+1);
    return date.getTime();
  }
  function requestVisit(world){
    if(!options?.getBond||options.pending?.()||guests().length||room.doNotKnockUntil>Date.now()||window.KkulRhythm?.intent?.mode==='quiet')return null;
    world=world||options.world?.();
    if(!world||world.quiet||world.gentle?.nearBed||world.gentle?.shortNight||world.hour<10||world.hour>=19)return null;
    const free=world.residents.filter(r=>friendById.has(r.id)&&!r.partner&&!r.work&&!r.resting&&
      !r.homeward&&r.place!=='home'&&!(room.farewells[r.id]>Date.now())&&!window.KkulSocial?.visitStatus?.(r.id));
    if(window.KkulFriendship)return window.KkulFriendship.visitor(world,free);
    const close=free.filter(r=>options.getBond(r.id)>0);
    return close.length?close[Math.abs(world.day||0)%close.length].id:null;
  }
  function answerVisit(id,reply){
    if(!['yes','later','alone'].includes(reply)||requestVisit()!==id)return false;
    if(reply==='yes')return inviteGuest(id,true);
    if(reply==='alone')window.KkulRhythm?.setIntent?.('혼자 쉴게');
    // "Later" leaves manual invitations open. Neither choice prompts again tonight.
    change(s=>{s.doNotKnockUntil=nextMorning();});
    return true;
  }
  function renderVisitRequest(world,onReply){
    const id=requestVisit(world);
    if(!id)return null;
    const panel=group('방문 허락','kc-knock');
    panel.dataset.knock=id;
    const line=node('p','',nameOf(id)+' · '+(window.KkulFriendship?.knock(id)||'오늘 네 방에 잠깐 놀러 가도 돼?'));
    line.prepend(preview(id));
    panel.append(line);
    for(const [choice,label] of [['yes','놀러 와!'],['later','나중에 보자'],['alone','혼자 쉴래']]){
      panel.append(button(label,'knock-'+choice,()=>{
        const ok=answerVisit(id,choice);
        panel.remove();
        onReply?.(ok?choice:null,id);
      },'kc-secondary'));
    }
    return panel;
  }
  function watchDeparture() {
    clearTimeout(departureTimer);
    if (room.visits.length) {
      const next = Math.min(...room.visits.map(v=>v.until));
      departureTimer=setTimeout(refreshVisit, Math.max(0,next-Date.now()));
    }
  }
  function refreshVisit() {
    const now=Date.now();
    if (!room.visits.some(v=>v.until<=now)) {watchDeparture();return;}
    const recent = memoryOnly ? null : readRoom();
    if (recent) room=recent; else room.visits=room.visits.filter(v=>!expireVisit(room,v,now));
    watchDeparture();
    if (options) {
      if (tab==='guests') renderDrawer();
      if (options.onChange) options.onChange();
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshVisit();
  });

  function change(fn, message, status) {
    if (!memoryOnly) room = readRoom() || room;
    const now=Date.now();
    room.visits=room.visits.filter(v=>!expireVisit(room,v,now));
    if (fn(room)===false) return;
    try { localStorage.setItem(storageKey, JSON.stringify(room)); memoryOnly = false; }
    catch (_) { memoryOnly = true; }
    watchDeparture();
    if (options) {
      renderDrawer();
      renderWindow();
      if (status) status.textContent = message + (memoryOnly ? ' 지금은 저장할 수 없어, 앱을 닫으면 선택이 사라질 수 있어요.' : '');
      if (options.onChange) options.onChange();
    }
  }
  function reset() {
    room = emptyRoom();
    watchDeparture();
    chosenPal = first; chosenItem = 'basil'; tab = 'friends';
    windowExpanded = false; pendingPlace = null; stopIndex = 0;
    try { localStorage.removeItem(storageKey); memoryOnly = false; }
    catch (_) { memoryOnly = true; }
    if (options) {
      drawerStatus.textContent = windowStatus.textContent = '';
      renderDrawer(); renderWindow();
      if (options.onChange) options.onChange();
    }
    return !memoryOnly;
  }
  window.addEventListener('storage', e => {
    if (e.key !== storageKey && e.key !== null) return;
    const updated = readRoom();
    if (!updated || memoryOnly) return;
    room = updated;
    watchDeparture();
    if (options) {
      renderDrawer(); renderWindow();
      if (options.onChange) options.onChange();
    }
  });

  function node(type, className, text) {
    const el = document.createElement(type);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }
  function button(label, key, action, className) {
    const el = node('button',className,label);
    el.type='button'; el.dataset.roomControl=key;
    el.addEventListener('click',action);
    return el;
  }
  function group(label, className) {
    const el = node('div',className); el.setAttribute('role','group'); el.setAttribute('aria-label',label);
    return el;
  }
  function sourceCanvas(id) {
    const isPal = friendById.has(id), cache = isPal ? portraits : items;
    if (!cache.has(id)) {
      const img = document.createElement('canvas');
      img.width = isPal ? friends.width : 12; img.height = isPal ? friends.height : 12;
      const ctx = img.getContext('2d');
      if (isPal) friends.draw(ctx,id,0,0,'awake');
      else {
        const art = keepsakes[id];
        art.rows.forEach((row,y) => [...row].forEach((p,x) => {
          if (p === '.') return;
          ctx.fillStyle=art.colors[Number(p)]; ctx.fillRect(x,y,1,1);
        }));
      }
      cache.set(id,img);
    }
    return cache.get(id);
  }
  function preview(id) {
    if(friends.hasModelPortrait(id)){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=96;canvas.className='kc-portrait';canvas.setAttribute('aria-hidden','true');
      paintProfile(canvas,id,'awake');return canvas;
    }
    const original = sourceCanvas(id), clone = document.createElement('canvas');
    clone.width=original.width; clone.height=original.height;
    clone.className=friendById.has(id)?'kc-portrait':'kc-item';
    clone.setAttribute('aria-hidden','true'); clone.getContext('2d').drawImage(original,0,0);
    return clone;
  }
  function paintProfile(canvas,id,pose){
    canvas.dataset.pose=pose;
    const ctx=canvas.getContext('2d');
    function paint(){
      if(canvas.dataset.pose!==pose)return;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if(!friends.drawModelPortrait(ctx,id,0,0,canvas.width,canvas.height,pose,paint)){
        ctx.save();ctx.scale(canvas.width/friends.width,canvas.height/friends.height);
        friends.draw(ctx,id,0,0,pose);ctx.restore();
      }
    }
    paint();
  }
  function drawKeepsake(ctx,x,y) {
    if (room.decor) ctx.drawImage(sourceCanvas(room.decor),x,y);
  }
  function replace(region, content) {
    const active = document.activeElement;
    const focusKey = region.contains(active) && active.dataset.roomControl;
    region.replaceChildren(content);
    if (focusKey) {
      const same = region.querySelector('[data-room-control="'+focusKey+'"]') ||
        region.querySelector('button[aria-pressed="true"].kc-tile');
      if (same) same.focus({preventScroll:true});
      else if (tab==='guests' && region===drawerContent) drawer.closest('.ov').querySelector('[data-close]').focus({preventScroll:true});
    }
  }
  function announce(status, text) { status.textContent=text; }
  function nameOf(id) { return (friendById.get(id) || keepsakes[id]).name; }
  function choosePal(id, status) {
    chosenPal=id;
    change(s => {
      if (!s.pals.includes(id)) s.pals.push(id);
      s.active=id;
    },nameOf(id)+'에게 먼저 밤 문자를 보내요.',status);
  }
  function particleWith(id) {
    const n=nameOf(id), code=n.charCodeAt(n.length-1)-44032;
    return code>=0 && code<=11171 && code%28 ? '과' : '와';
  }
  function chooseItem(id, status) {
    chosenItem=id;
    change(s => {
      if (!s.items.includes(id)) s.items.push(id);
      s.decor=id;
    },nameOf(id)+'. 방 선반에 놓았어요.',status);
  }
  function claimGift(id) {
    if (!Object.hasOwn(keepsakes,id)) return false;
    chooseItem(id,drawerStatus);
    return true;
  }
  function inviteGuest(id,knocked=false) {
    if (!friendById.has(id)) return false;
    let admitted = false;
    change(s => {
      if (s.visits.some(v=>v.id===id)) { admitted=true; return false; }
      // two best friends who have fallen out today are not asked into the same room (village-tiffs.js)
      if (window.KkulTiffs?.keptApart?.(id,s.visits.map(v=>v.id))) return false;
      if (s.visits.length>=guestLimit) return false;
      const now = new Date(), quiet = options?.quiet?.(now) ?? window.KkulWorld?.quietAt?.(now) ?? false;
      const minutes = (quiet ? 4 : 8) + [...friendById.keys()].indexOf(id) % 5;
      s.visits.push({id,until:now.getTime()+minutes*60000,...(knocked===true?{knocked:true}:{})});
      s.doNotKnockUntil=nextMorning();
      delete s.farewells[id];
      if (!s.pals.includes(id)) s.pals.push(id);
      admitted=true;
    });
    return admitted;
  }
  function endVisit(id) {
    change(s => {
      const next = id===undefined ? [] : s.visits.filter(v=>v.id!==id);
      if (next.length===s.visits.length) return false;
      for(const v of s.visits)if(!next.includes(v))s.farewells[v.id]=Date.now()+farewellDuration;
      s.visits=next;
      s.doNotKnockUntil=nextMorning();
    });
  }
  // Crossing the threshold is world progress. Saving it must not reopen the room UI.
  function saveGuestFoot(id,foot){
    const fresh=memoryOnly?room:readRoom()||room;
    const visit=fresh.visits.find(v=>v.id===id);
    if(!visit||!foot||!Number.isFinite(foot.x)||!Number.isFinite(foot.y))return;
    visit.foot={x:Math.round(foot.x),y:Math.round(foot.y)};room=fresh;
    try{localStorage.setItem(storageKey,JSON.stringify(room));memoryOnly=false;}catch(_){memoryOnly=true;}
    if(tab==='guests'&&drawer?.isConnected&&drawer.querySelector('#kcGuestStatus')){
      drawer.querySelector('#kcGuestStatus').textContent=guestLine();
      const who=drawer.querySelector('[data-dismiss="'+id+'"]');
      if(who){
        who.querySelector('small').textContent='배웅하기';
        who.setAttribute('aria-label',friendById.get(id).name+' 배웅하기');
      }
    }
  }
  function visit(id) {
    pendingPlace={...places[id],id};
    options.openWindow(pendingPlace.view);
  }
  function open(section) {
    tab=section==='guests'?'guests':section==='items'?'items':'friends';
    chosenPal=room.active; chosenItem=room.decor || room.items[0] || 'basil';
    const overlay=drawer.closest('.ov'), close=overlay.querySelector('[data-close]');
    overlay.setAttribute('aria-label',tab==='guests'?'주민 초대':'밤 문자와 방 소품');
    if (tab==='guests') close.id='kcGuestDone'; else close.removeAttribute('id');
    drawerStatus.textContent=''; renderDrawer(); options.openCollection();
  }
  function roomAction(id, status, isPal) {
    const place=places[id], owned=isPal?room.pals.includes(id):room.items.includes(id);
    if (!owned) {
      return button(scenes[place.view].name+(isPal?'에서 만나기':'에서 가져오기'),'featured-action',()=>visit(id),'kc-action');
    }
    if (isPal && room.active===id) return node('span','kc-current','밤 문자 상대');
    if (!isPal && room.decor===id) {
      return button('선반에서 내리기','featured-action',()=>change(s=>{s.decor=null;},'소품을 보관했어요.',status),'kc-secondary');
    }
    return button(isPal?'밤 문자 상대로 선택':'선반에 놓기','featured-action',()=>{
      if (isPal) choosePal(id,status); else chooseItem(id,status);
    },'kc-action');
  }
  function guestLine(){
    const all=guests(),here=arrivedGuests(),left=all.length-here.length;
    if(!all.length)return '';
    if(all.length===1&&room.visits.some(v=>v.id===all[0]&&v.knocked)&&window.KkulFriendship){
      return nameOf(all[0])+(here.length?' · '+window.KkulFriendship.arrival(all[0]):' 오는 중!');
    }
    if(!here.length)return all.length+'명 초대! 기다리는 중';
    if(left)return here.length+'명 도착! '+left+'명 오는 중';
    if(here.length===1)return friendById.get(here[0]).name+' 왔다!';
    return here.length+'명 다 모였다!';
  }
  function renderGuests() {
    const present=guests(), full=present.length===guestLimit;
    const out=document.createDocumentFragment();
    out.append(node('h2','kc-title','누구를 초대할까?'));
    const status=node('p','kc-invitation-count',guestLine()||'세 명까지 같이 놀 수 있어.');
    status.id='kcGuestStatus';
    status.setAttribute('role','status');
    const response=node('p','kc-arrival');
    response.id='kcGuestReply';response.setAttribute('role','status');
    out.append(status,response);
    const request=renderVisitRequest(null,choice=>{
      if(choice==='yes')options.enterHome?.();
      else announce(drawer.querySelector('#kcGuestReply'),choice?'오늘은 더 묻지 않아요.':'친구가 다른 일을 하러 갔어요.');
    });
    if(request)out.append(request);
    if(present.length)out.append(button('내 방에서 보기','enter-home',options.enterHome,'kc-action'));
    const list=group('마을 주민','kc-invite-list');
    for (const pal of friends.list) {
      const here=present.includes(pal.id);
      const label=here?(arrivedGuests().includes(pal.id)?'배웅하기':'초대 취소'):full?'다음에':'초대하기';
      const b=button('','guest-'+pal.id,()=>{
        const arrived=arrivedGuests().includes(pal.id);
        if (here) endVisit(pal.id);
        else inviteGuest(pal.id);
        const notice=here?(arrived?pal.name+', 잘 가!':'다음에 보자!'):guests().includes(pal.id)?pal.name+' “'+arriving[pal.id]+'”':window.KkulTiffs?.apartNote?.(pal.id,guests())||'지금은 자리가 다 찼어.';
        announce(drawer.querySelector('#kcGuestReply'),notice);
      },'kc-invite-person');
      b.dataset[here?'dismiss':'invite']=pal.id;
      b.disabled=!here&&full;
      b.setAttribute('aria-label',pal.name+' '+label);
      const words=node('span','kc-invite-words');
      words.append(node('strong','',pal.name),node('small','',label));
      b.append(preview(pal.id),words);list.append(b);
    }
    out.append(list);
    replace(drawerContent,out);
  }
  function renderDrawer() {
    if (tab==='guests') {renderGuests();return;}
    const isPal=tab==='friends', id=isPal?chosenPal:chosenItem;
    const out=document.createDocumentFragment();
    out.append(node('h2','kc-title','밤 문자와 방 소품'));
    const tabs=group('꾸미기 종류','kc-tabs');
    [['friends','밤 문자 상대'],['items','선반 소품']].forEach(([key,label])=>{
      const b=button(label,'tab-'+key,()=>{
        tab=key; drawerStatus.textContent=''; renderDrawer();
      });
      b.setAttribute('aria-pressed',String(key===tab)); tabs.append(b);
    });
    out.append(tabs);
    const featured = node('div','kc-feature');
    const portrait=preview(id);
    featured.append(portrait);
    const text=node('div','kc-about');
    text.append(node('h3','',nameOf(id)));
    const place=places[id];
    const description=node('p','',isPal?friendById.get(id).detail:scenes[place.view].name+', '+scenes[place.view].stops[place.index].name);
    text.append(description);
    const action=roomAction(id,drawerStatus,isPal);
    if (isPal && room.active===id) {
      description.setAttribute('aria-live','polite');
      const actions=node('div','kc-friend-actions');
      const greet=button('살짝 톡','pet-friend',()=>{
        paintProfile(portrait,id,'happy');
        description.textContent=friendById.get(id).reaction;
      },'kc-secondary');
      greet.setAttribute('aria-label',nameOf(id)+' 살짝 톡 건드리기');
      actions.append(action,greet); text.append(actions);
    } else text.append(action);
    featured.append(text); out.append(featured);
    const ids=isPal?friends.list.map(f=>f.id):Object.keys(keepsakes);
    const collected=isPal?room.pals:room.items;
    function tile(key) {
      const b=button('','select-'+key,()=>{
        if (isPal) chosenPal=key; else chosenItem=key;
        renderDrawer();
        const p=places[key];
        const hint=isPal?(room.pals.includes(key)?friendById.get(key).detail:scenes[p.view].name+'에서 만날 수 있어요.'):
          (room.items.includes(key)?'방 선반에 놓을 수 있어요.':scenes[p.view].name+'에서 가져올 수 있어요.');
        announce(drawerStatus,nameOf(key)+'. '+hint);
      },'kc-tile');
      b.setAttribute('aria-pressed',String(key===id));
      b.append(preview(key),node('span','',nameOf(key)));
      return b;
    }
    [
      [true,isPal?'만난 친구':'가져온 소품'],
      [false,isPal?'산책에서 만날 친구':'산책에서 찾을 소품']
    ].forEach(([owned, label])=>{
      const members=ids.filter(key=>collected.includes(key)===owned);
      if (!members.length) return;
      const section=node('section','kc-group');
      const grid=group(label,'kc-grid');
      section.append(node('h3','kc-group-title',label),grid);
      members.forEach(key=>grid.append(tile(key)));
      out.append(section);
    });
    replace(drawerContent,out);
  }
  function renderWindow() {
    const scene=scenes[view], stop=scene.stops[stopIndex], item=stop.item;
    const details=node('details','kc-explore'); details.open=windowExpanded;
    const summary=node('summary','',scene.name+'의 친구와 소품'); summary.dataset.roomControl='explore';
    summary.addEventListener('click',()=>{windowExpanded=!details.open;});
    details.append(summary);
    const stops=group('둘러볼 곳','kc-stops');
    scene.stops.forEach((s,i)=>{
      const b=button(s.name,'stop-'+i,()=>{
        stopIndex=i; windowExpanded=true; windowStatus.textContent=''; renderWindow();
      });
      b.setAttribute('aria-pressed',String(i===stopIndex)); stops.append(b);
    });
    details.append(stops,node('p','kc-story',stop.text));
    const shelfRow=node('div','kc-found'); shelfRow.append(preview(item));
    const itemLabel=room.decor===item?nameOf(item)+', 선반에 놓여 있어요':nameOf(item)+(room.items.includes(item)?' 다시 놓기':' 가져오기');
    const bring=button(itemLabel,'take-'+item,()=>{
      if (room.decor===item) open('items'); else chooseItem(item,windowStatus);
    },'kc-secondary');
    if(room.decor===item) bring.setAttribute('aria-label',nameOf(item)+', 내 방 꾸미기 열기');
    shelfRow.append(bring); details.append(shelfRow);
    const pals=group('여기서 만나는 친구','kc-visitors');
    stop.pals.forEach(id=>{
      const name=nameOf(id), b=button('','invite-'+id,()=>{
        if(room.active===id) open('friends'); else choosePal(id,windowStatus);
      },'kc-visitor');
      const active=room.active===id;
      b.setAttribute('aria-label',active?name+particleWith(id)+' 밤 문자 설정':name+' 밤 문자 상대로 선택');
      b.append(preview(id),node('span','',name),node('small','',active?'밤 문자 상대':'밤 문자 상대로 선택'));
      pals.append(b);
    });
    details.append(pals);
    replace(windowContent,details);
  }
  function windowView(id) {
    if (!Object.hasOwn(scenes,id) || !windowHost) return;
    let focusKey;
    if (pendingPlace && pendingPlace.view===id) {
      stopIndex=pendingPlace.index; windowExpanded=true;
      focusKey=(friendById.has(pendingPlace.id)?'invite-':'take-')+pendingPlace.id;
      pendingPlace=null;
    } else if (view!==id) {
      stopIndex=0; windowExpanded=false;
    } else return;
    view=id; windowStatus.textContent=''; renderWindow();
    if (focusKey) {
      const target=windowContent.querySelector('[data-room-control="'+focusKey+'"]');
      if(target) target.focus();
    }
  }
  function statusArea() {
    const el=node('p','kc-status'); el.setAttribute('role','status'); return el;
  }
  function mount(config) {
    options=config; drawer=document.getElementById('collectionBody'); windowHost=document.getElementById('windowKeepsake');
    drawerContent=node('div','kc-drawer'); windowContent=node('div','kc-window');
    drawerStatus=statusArea(); windowStatus=statusArea();
    drawer.replaceChildren(drawerContent,drawerStatus); windowHost.replaceChildren(windowContent,windowStatus);
    renderDrawer(); renderWindow();
    watchDeparture();
  }
  window.KkulCollection={mount,open,openGuests:()=>open('guests'),windowView,activeCompanion:()=>room.active,decor:()=>room.decor,
    drawKeepsake,claimGift,inviteGuest,guests,arrivedGuests,guestLine,requestVisit,answerVisit,renderVisitRequest,guest:()=>guests()[0]||null,
    chooseNightFriend:id=>{if(friendById.has(id)&&room.active!==id)choosePal(id,drawerStatus);},
    visits:()=>room.visits,away:id=>room.farewells[id]>Date.now(),saveGuestFoot,endVisit,reset};
}());
