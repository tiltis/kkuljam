/* A visit is a place and a companion. Neither the calendar nor a score unlocks it. */
(function () {
  'use strict';

  const key = 'kkuljam.village.home.v1';
  const T = window.KkulThings;
  const flowers = {daisy:'데이지', violet:'제비꽃', poppy:'개양귀비'};
  const seeds = ['daisy', 'violet', 'poppy'];
  const lampNames = {honey:'꿀빛', peach:'살구빛', moon:'달빛',off:'불 끄기'};
  const quilts={sage:'쑥빛',berry:'산딸기빛',sky:'물빛'};
  const chairNames = {left:'왼쪽', center:'가운데', right:'오른쪽'};
  const tuneNames = {music:'태엽 오르골', leaves:'나뭇잎 소리',rain:'처마 빗소리',fire:'타닥타닥 장작'};
  const places = ['square','garden','shore','hill','cafe','cafe-room','forest','lake','homes','meadow','home'];
  const bagNames={...Object.fromEntries(Object.entries(T.kinds).map(([key,v])=>[key,v.label])),...flowers,...window.KkulVillageCraft.labels,cookie:'종이에 싼 쿠키','paw-cookie':'나비의 앞발 쿠키',shell:'조개껍데기'};
  const pronouns = new Map(window.KkuljamCompanions.list.map(p => [p.id, p]));
  const actionNames = {water:'둘이 물 준 화단',sit:'나란히 앉은 자리', tea:'찻잔 두 개', hug:'포근한 포옹', wave:'반가운 손인사',
    walk:'나란히 걸은 길', photo:'우리 둘의 사진', cook:'갓 구운 쿠키', fish:'물가에 띄운 찌',
    stars:'올려다본 하늘', read:'나란히 넘긴 책장', gift:'선물', plant:'작은 꽃밭', pick:'꽃 한 송이',
    picnic:'돗자리를 펼친 날',ensemble:'함께 두드린 나무 건반',loaf:'나란히 빈둥거린 오후',rain:'창가에서 들은 소리',wash:'세수',pajamas:'잠옷',sleep:'이불 속'};
  const picnicLines={
    mugi:['텃밭에서 딴 거야. 이 잎은 먹어도 돼.','냄새부터 맡아 봐야지.'],
    bami:['냅킨 한 장 더 접어 왔어.','그럼 부스러기는 여기 모을게.'],
    nabi:['내 쿠키에 발자국 있다. 원래 그런 거다?','내 몫은 큰 쪽. 장난이야, 반 갈라.'],
    dori:['간식이 한쪽으로 쏠렸어!','가운데로 옮겼다. 됐지?'],
    tori:['이 모자에 도토리 두 개 들어가.','한 개는 네 몫. 나 꽤 통 크지.'],
    nunu:['잠깐만. 돗자리 이쪽이 폭신해.','나도 여기서 한입만.'],
    bibi:['조개로 냅킨 눌러 놨어.','응. 안 날아간다.'],
    dot:['방금 한 방울 떨어졌나?','아, 내 갓이었어.'],
    podo:['간식 먹던 데에 책갈피 끼울 뻔했어.','아껴 먹을 페이지네.'],
    sori:['나도 이제 도착.','천천히 먹자. 맛이 오래 가.'],
    miyu:['돗자리 귀퉁이부터 맞췄어. 이제 앉아.','네 쪽을 더 넓게 폈어. 그쪽이 그늘이야.'],
    jadu:['돗자리 가장자리에 꽃 몇 송이 놓아 봤어.','이러니까 소풍 같다. 그치?']
  };
  const sitting = {
    square:'나뭇잎 그림자가 벤치 위로 천천히 지나가요.', garden:'흙이 묻은 장갑 두 짝이 화분 옆에 놓여 있어요.',
    shore:'발치에서 잔물결이 자갈을 굴려요.', hill:'풀 끝에 맺힌 물방울이 소매에 묻어요.',
    cafe:'받침에 놓인 찻잔에서 가느다란 김이 올라와요.',forest:'그루터기의 나이테 사이로 솔잎이 한 장 끼었어요.',lake:'버드나무 끝이 수면에 닿을 때마다 동그라미가 퍼져요.',
    homes:'우물 옆 빨랫줄에 바람이 살랑살랑.',meadow:'들길 옆 풀씨가 소매에 하나 붙었어요.',
    home:'등받이에 몸을 기대니 어깨가 조금 내려가요.'
  };
  const teaLines = {
    mugi:'이거 무차야. 내 친척은 아니고.', bami:'손잡이 이쪽으로 돌려놨어. 두 손으로 잡기 딱 좋지?',
    nabi:'수염에 김이 맺혔어. 나 지금 할아버지 같지?', dori:'물은 내가 따를게. 이번엔 안 넘친다!',
    tori:'도토리는 안 넣었어. 그건 내가 따로 먹으려고.', nunu:'찻잔에도 털모자를 씌워주고 싶네.',
    bibi:'여기 잡으면 따뜻해. 나는 잔을 좀 더 쥐고 있을래.', dot:'차에 동그라미 생기는 거 봤어? 톡.',
    podo:'찬 발 녹이는 데는 이 잔이 딱이야.', sori:'나는 한 모금 마시는 데 조금 걸려. 먼저 마셔.',
    miyu:'손잡이는 네 쪽으로 돌려 놨어. 향부터 맡고 마셔.',
    jadu:'찻잔 받침에 꽃잎 하나 올려 봤어. 마실 땐 치워도 돼.'
  };
  let cfg, overlay, world, room, place = 'square', residentId = '', action = 'idle', page = 'scene';
  let note = '', mediaCaption = '', active = false, timer = 0, frame = 0, minute = 0, chosenSeed = 'daisy';
  let sound = null, master = null, fading = null, fadeTimer = 0, soundTimer = 0, tune = '';
  let photoKey='';
  let returnControl = '', photoInSession = '', unsavedRoom, albumView;
  let position={x:57,y:101}, destination=null, direction=1, moveFrame=0, party=[], trail=null;
  let facing='front',elapsed=0,sceneEpoch=0,lastArtRevision=-1,engaged='';
  let steering=null;
  let joint=null, jointFrame=0, cameraFrame=0, afterJoint='';
  const jointKinds=new Set(['water','walk','sit','hug','tea','photo','loaf','read','wave','listen','rain','stars','fish','ensemble','picnic','cook','gift','sleep']);
  const jointActivities={water:'화단에 같이 물을 주고 있어요',sit:'나란히 앉아 있어요',hug:'가만히 안아 주고 있어요',tea:'찻잔을 함께 들고 있어요',
    photo:'나란히 사진을 찍고 있어요',loaf:'옆자리에서 쉬고 있어요',read:'책장을 넘기고 있어요',wave:'손 인사를 나눠요',
    listen:'이야기를 듣고 있어요',rain:'나란히 바깥 소리를 들어요',stars:'하늘을 올려다봐요',fish:'낚싯대를 드리웠어요',
    ensemble:'건반을 두드려요',picnic:'돗자리에 앉아 간식을 나눠요',eat:'간식을 나눠 먹고 있어요',cook:'오븐 앞에서 쿠키를 구워요',gift:'선물을 건네고 있어요',walk:'옆에서 걸음을 맞춰요'};
  let parted=null;
  let touched='', messageAfterWalk=null, showShortcuts=false, giftType='', walked=false, besideShown='', featured='';
  let cafeVisit=null, recentVisit=[], openingWardrobe=false;
  const rememberedMoments = new Set();
  let gathered = new Set();
  let pickedAt = 0;
  let picking=null, choice=null, shown=null, lastSeat='', admireAt=0, admiring=null;
  let tappedSeat=null, seatTopic=null, touchedThing=null;
  let sceneKeys=null, hint=null, hintAt=0, doorCool=0;
  function seatRefs(id,need){
    const here=r=>r&&r.place===place&&Date.now()-r.at<180000;
    return {position,need,last:lastSeat,tapped:here(tappedSeat)?tappedSeat.id:'',
      topic:here(seatTopic)&&seatTopic.peer===id?seatTopic.id:'',activity:joint?.seat?.id||touched};
  }
  let playerMood='',moodResident='',moodReply='',moodAt=0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function defaults() {
    return {garden:['daisy', null, 'violet', null], bag:[], things:[], orchard:window.KkulOrchard?.restore(), craft:KkulVillageCraft.restore(), furniture:'left', placement:KkulWorld.furniturePlan(),cookieDay:'',lamp:'honey', pajamas:false, quilt:'sage'};
  }
  function readRoom() {
    if (unsavedRoom) return unsavedRoom;
    const r = defaults();
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (!saved || typeof saved !== 'object') return r;
      if (Array.isArray(saved.garden) && saved.garden.length === 4)
        r.garden = saved.garden.map(k => seeds.includes(k) ? k : null);
      r.orchard=window.KkulOrchard?.restore(saved.orchard);
      r.craft=KkulVillageCraft.restore(saved.craft);
      if(typeof saved.harvest?.day==='string'&&Array.isArray(saved.harvest.sources)){
        r.harvest={day:saved.harvest.day,sources:saved.harvest.sources.filter(id=>typeof id==='string'&&/^(find|hello)-[a-z-]+$/.test(id))};
      }
      if (Array.isArray(saved.bag)) r.bag = saved.bag.filter(k=>Object.hasOwn(bagNames,k));
      r.thingSerial=Number.isSafeInteger(saved.thingSerial)&&saved.thingSerial>=0?saved.thingSerial:0;
      // Each thing has one record and one place; the pocket list above stays as it was for older code.
      r.things=T.restore(saved.things);r.exchanges=T.restoreExchanges(saved.exchanges,r.things);T.adopt(r);T.reconcile(r);
      // Kinds found so far. An older save has no such list: whatever it still holds (also gifts kept by neighbours) counts.
      r.found=[...new Set([...(Array.isArray(saved.found)?saved.found:[]),...(r.found||[]),...r.things.map(t=>t.kind),...r.bag])].filter(k=>T.known(k));
      if (Object.hasOwn(chairNames, saved.furniture)) r.furniture = saved.furniture;
      r.placement=KkulWorld.furniturePlan(saved.placement,r.furniture);
      if(typeof saved.cookieDay==='string')r.cookieDay=saved.cookieDay;
      const cup=saved.cafeReceipt;
      if(cup?.item==='tea'&&cup.makerId==='sori'&&typeof cup.visit==='string'&&Number.isFinite(cup.at))
        r.cafeReceipt={kind:'drink',item:'tea',label:bagNames.tea,makerId:'sori',visit:cup.visit,at:cup.at};
      if (Object.hasOwn(lampNames, saved.lamp)) r.lamp = saved.lamp;
      if(saved.lastLamp!=='off'&&Object.hasOwn(lampNames,saved.lastLamp))r.lastLamp=saved.lastLamp;
      r.pajamas=saved.pajamas===true;
      if(Object.hasOwn(quilts,saved.quilt))r.quilt=saved.quilt;
    } catch (_) {}
    return r;
  }
  function saveRoom() {
    try { T.reconcile(room); localStorage.setItem(key, JSON.stringify(room)); unsavedRoom = null; }
    catch (_) { unsavedRoom = room; note += ' 이 기기에서는 마을 꾸밈을 잠시만 간직해요.'; }
  }
  function collectedToday(saved,day){
    return new Set(saved.harvest?.day===day?saved.harvest.sources:[]);
  }
  function collectOnce(source,item){
    room=readRoom();gathered=collectedToday(room,world.dayKey);
    if(gathered.has(source))return false;
    gathered.add(source);
    room.harvest={day:world.dayKey,sources:[...gathered]};
    const before=new Set(room.found||[]);
    room.bag.push(item);pendingPage=T.pages(room,before);saveRoom();return true;
  }
  // The first find of a kind, by any road (picking, crafting, cooking, trading, unwrapping, a resident's gift), is told
  // once. The change that made it leaves the sentence here for whoever shows the result.
  let pendingPage='';
  function takePage(){const n=pendingPage;pendingPage='';return n;}
  // For the places that change the room by hand: the sentence for what was added since `before` (a Set of found kinds), or ''.
  const pageSince=before=>{const t=T.pages(room,before);return t?' '+t:'';};
  function el(tag, cls, words) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (words !== undefined) e.textContent = words;
    return e;
  }
  function button(id, words, cb, cls = 'vv-link') {
    const b = el('button', cls, words);
    b.type = 'button'; b.dataset.v = id; b.addEventListener('click', cb);
    return b;
  }
  function title(words) {
    const h = el('h2', 'vv-title', words);
    h.tabIndex = -1;
    return h;
  }
  function face(id, person) {
    // In the presence box a resident with a 48 px talk portrait shows it, in the face of how they feel now.
    if (person && window.KkuljamCompanions.hasPortrait?.(id)) {
      const c = el('canvas', 'vv-face vv-portrait');
      c.width = c.height = 48; c.dataset.pixelFit = 'off'; c.setAttribute('aria-hidden','true');
      window.KkuljamCompanions.drawPortrait(c.getContext('2d'), id, 0, 0, window.KkulVillageExpression?.pose(person.life?.emotion, id) || 'awake');
      return c;
    }
    const c = el('canvas', 'vv-face');
    c.width = c.height = 32; c.setAttribute('aria-hidden','true');
    window.KkuljamCompanions.draw(c.getContext('2d'), id, 0, 0, 'awake');
    return c;
  }
  function selected() { return world.residents.find(r => r.id === residentId); }
  function here() { return world.residents.filter(r => (window.KkulSocial?.physicalPlace(r.id)||r.place) === place); }
  function placeName(p = place) {
    if (p.startsWith('house:')) return (pronouns.get(p.slice(6))?.name || '주민') + '네 집';
    return window.KkulWorld.places[p];
  }
  // "맑은 겨울 오후": season, weather and part of the day in one plain phrase.
  const weatherWords={맑음:'맑은',구름:'구름 낀',안개:'안개 낀',바람:'바람 부는',비:'비 오는',눈:'눈 오는'};
  const dayParts={morning:'오전',afternoon:'오후',evening:'저녁',night:'밤'};
  function atmosphereWords(w){
    return [weatherWords[w.weather]||w.weather,w.season,dayParts[w.slot]||''].filter(Boolean).join(' ');
  }
  // A narrow phone shows the short form (weather and time of day) so the heading stays on one row and nothing is cut.
  function atmosphereShort(w){return [w.weather,dayParts[w.slot]||''].filter(Boolean).join(' ');}
  // The full weather words stay unless they would be cut: then the short form takes their place.
  function fitHeading(){
    const h=overlay?.querySelector(':scope>.vv-heading'),a=h?.querySelector('.vv-atmosphere');
    if(!a)return;
    h.classList.remove('vv-tight');
    if(a.scrollWidth>a.clientWidth+1)h.classList.add('vv-tight');
  }
  // A tiny picture for an empty page: drawn with the same one-pixel ink as the pop marks.
  const emptyArt={
    calendar:['..........','.oooooooo.','.ohhhhhho.','.oooooooo.','.offffffo.','.offsfsfo.','.offffffo.','.offsfsfo.','.offffffo.','.oooooooo.'],
    letter:['..........','oooooooooo','ooffffffoo','of.oooo.fo','off.oo.ffo','offf..fffo','offffffffo','offffffffo','oooooooooo','..........'],
    gift:['...oo.oo..','..o..o..o.','..oooooooo','oooooooooo','offffoffff','offffoffff','offffoffff','offffoffff','offffoffff','oooooooooo']};
  const emptyInk={o:'#7b5b3f',f:'#e9cf97',h:'#f6e7bd',s:'#cf9f62'};
  function emptyState(kind,words){
    const box=el('div','vv-empty'),art=el('canvas','vv-empty-art'),rows=emptyArt[kind];
    art.width=rows[0].length;art.height=rows.length;art.setAttribute('aria-hidden','true');
    const pen=art.getContext('2d');
    rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(emptyInk[ch]){pen.fillStyle=emptyInk[ch];pen.fillRect(x,y,1,1);}}));
    box.append(art,el('p','vv-empty-line',words));
    return box;
  }
  // Calendar, letter and gesture pages share one framed shell with a title bar.
  function shelled(panel){panel.classList.add('vv-shell');overlay.querySelector(':scope>.vv-title')?.classList.add('vv-shell-title');return panel;}
  function nameWith(n, a, b) { return (n.charCodeAt(n.length - 1)-44032)%28 ? n + a : n + b; }
  function pair(n) { return nameWith(n, '이랑', '랑'); }
  function focusControl(id) {
    const target = [...overlay.querySelectorAll('[data-v]')].find(b => b.dataset.v === id);
    if(target?.closest('details:not([open])')) target.closest('details').open=true;
    (target || overlay.querySelector('h2'))?.focus({preventScroll:true});
  }
  // Who walks with the player is one fact for both the island and the 3D village.
  const partyKey='kkuljam.party.v1';
  let partySeen=null;
  function readParty(){
    try{const p=JSON.parse(localStorage.getItem(partyKey));return p&&pronouns.has(p.id)&&Date.now()-(Number(p.at)||0)<10*60000?p.id:'';}catch(_){return '';}
  }
  function writeParty(id){
    try{if(id)localStorage.setItem(partyKey,JSON.stringify({id,at:Date.now()}));else localStorage.removeItem(partyKey);}catch(_){}
  }
  function companion(){return active?trail?.id||'':readParty();}
  function setCompanion(id){
    const next=typeof id==='string'&&pronouns.has(id)?id:'';
    writeParty(next);partySeen=active?trail?.id||'':null;
    return next;
  }
  // Coming back from the 3D village with someone: they arrive beside the player instead of being left behind.
  function adoptCompanion(){
    const id=readParty();
    if(!id||trail||!active||page!=='scene'||world.quiet||joint)return false;
    const foot=KkulWorld.walkRoute(place,position,{x:position.x+(position.x>95?-22:22),y:position.y},room.placement).at(-1)||position;
    parted=null;window.KkulSocial?.hold(id,place,foot);
    trail=KkulJourney.makeTrail(id,place,foot,position,room.placement);
    world=getWorld();action='walk';residentId=id;
    return true;
  }
  // While the player is close to a neighbour, the companion following behind stops short of that neighbour
  // and so never comes to rest on top of them. Once the player has moved on it catches up as before,
  // and someone it already overlaps can still be walked clear of.
  function crowding(){
    if(!trail)return null;
    const others=presentFigures().filter(f=>f.id&&f.id!=='player'&&f.id!==trail.id&&Number.isFinite(f.x)&&
      Math.hypot(f.x-position.x,f.y-position.y)<=40).map(f=>KkulJourney.global(place,f.x,f.y));
    return others.length?(nx,ny,x,y)=>others.some(o=>Math.hypot(nx-o.x,ny-o.y)<17&&Math.hypot(x-o.x,y-o.y)>=17):null;
  }
  function walkingFigure(){
    const joining=trail&&joint?.people.find(p=>p.id===trail.id);
    if(joining)return {...joining,...KkulJourney.global(joint.place,joining.x,joining.y)};
    if(trail)return trail.read();
    if(parted&&window.KkulSocial&&performance.now()>=parted.until)parted=null;
    return parted?{...parted,greeting:performance.now()<parted.until?'wave':''}:null;
  }
  function placeCompanion(snapshot){
    const figure=trail||parted;
    const person=figure&&snapshot.residents.find(r=>r.id===figure.id);
    if(person){
      person.place=trail?place:parted.place;person.activity=trail?'옆에서 걸음을 맞춰요':'잠깐 서서 바람을 쐬어요';
      person.partner=null;person.resting=false;
    }
    if(joint)for(const guest of joint.people.slice(1)){
      const invited=snapshot.residents.find(r=>r.id===guest.id);
      if(invited){invited.place=joint.place;invited.resting=false;}
    }
    return snapshot;
  }
  function getWorld() { return placeCompanion(window.KkulWorld.snapshot(new Date(), cfg.worldOptions?.() || {})); }
  function releaseCompanion(){
    if(!trail)return null;
    const feet=trail.read();
    const local=KkulJourney.outdoor(place)?KkulJourney.locate(feet.x,feet.y):{...feet,place};
    window.KkulSocial?.release(trail.id,local.place,{...local,facing:feet.facing});
    trail=null;
    return {...feet,place:local.place};
  }
  function endWalk(){
    if(!trail)return;
    clearJoint();
    const id=trail.id;
    parted={...releaseCompanion(),stride:-1,released:true,until:performance.now()+1500};
    stopWalking();engaged=null;party=[];action='idle';photoInSession='';mediaCaption='';
    world=getWorld();residentId=here().find(r=>r.id===id)?.id||here()[0]?.id||'';
    note=pronouns.get(id).name+'에게 가볍게 손을 흔들었어요.';
    // a walk together is a page on the shelf (village-skills.js)
    const walked=window.KkulSkills?.practice?.('walk',[id],world)||'';
    if(walked)note=turnPages(note+' '+walked,id);
    renderScene();startClock();overlay.querySelector('#villageScene')?.focus({preventScroll:true});
  }
  function art(canvas, target = place, opts = {}) {
    const options={
      world, place:target, resident:target===place ? residentId : '', action:target===place ? action : 'idle',
      garden:room.garden, orchard:room.orchard, craft:room.craft, furniture:room.furniture, placement:room.placement,lamp:room.lamp, quilt:room.quilt,pajamas:room.pajamas,
      position,direction,party,giftType,destination,engaged,facing,playerMood,gathered,joint,
      gatherLift:picking?-1:reduced.matches?1:Math.min(1,(performance.now()-pickedAt)/550),
      things:room.things,held:T.held(room)?.kind||'',
      moodResident:moodAt>performance.now()?moodResident:'',moodReply,
      live:canvas.id==='villageScene',ground:canvas.id==='villageScene'?canvas.previousElementSibling:null,
      environmentFrame:canvas.id==='villageScene'?(reduced.matches||world.quiet?0:Math.floor(elapsed*7)):undefined,
      wanderSeconds:reduced.matches||world.quiet?null:elapsed,frame:reduced.matches ? 0 : frame,
      ...(destination&&target===place?{action:trail?'walk':'move'}:{}),...opts
    };
    if(options.live){
      options.shaking=picking?.spot?.action==='shake'?picking.start:0;
      options.traces=window.KkulOrchard?.trace(place,position,room.orchard,!!destination,world.quiet,reduced.matches,joint?.people||[]);
      if(!joint)trail?.advance(23,reduced.matches,crowding());
      const walkingWith=trail?.id||'';
      if(walkingWith!==partySeen){if(partySeen!==null||walkingWith)writeParty(walkingWith);partySeen=walkingWith;}
      options.escort=walkingFigure();
      if(trail&&!joint&&window.KkulSocial){
        const feet=options.escort,local=KkulJourney.outdoor(place)?KkulJourney.locate(feet.x,feet.y):{...feet,place};
        KkulSocial.moveHeld?.(trail.id,local.place,{...local,facing:feet.facing},'옆에서 걸음을 맞춰요');
      }
    }
    if(!options.live||!window.KkulJourney?.paint(canvas,options,target))window.KkulWorld.draw(canvas,options);
    if(options.live && window.KkulSocial)KkulSocial.draw(canvas,{world,place,position,
      focusMoment:joint?.kind==='gift'||joint?.kind==='photo',
      placement:room.placement,handoff:joint?.kind==='gift'?joint.people:null,held:[joint?.id,companion(),engaged?.id].filter(Boolean),busy:!!(joint||engaged),figures:presentFigures(),objects:site().objects});
    // Coming in to see someone: they are at what the home screen said they were doing (see KkulSocial.atWork).
    if(options.live && featured && window.KkulSocial?.atWork){KkulSocial.atWork(featured);featured='';}
    if(options.live){refreshPresence();placeChoice();}
  }
  function canvasFor(cls, label) {
    const c = el('canvas',cls);
    c.width = 192; c.height = 112;
    if (label) { c.setAttribute('role','img'); c.setAttribute('aria-label',label); }
    else c.setAttribute('aria-hidden','true');
    return c;
  }
  function site(){
    const layout=window.KkulWorld.layout(world,place,room.furniture,room.placement);
    const objects=layout.objects.filter(s=>!gathered.has(s.id));
    if(place==='cafe'){
      const bed=window.KkulOrchard?.spot(room);
      if(bed)objects.push(bed);
      const branch=window.KkulOrchard?.branch(world,gathered);
      if(branch)objects.push(branch);
    }
    // The chair and the rug at home are seats with real places and colours; the tea room's two armchairs are green.
    if(place==='home')for(const seat of T.homeSeats(room.placement)){
      const o=objects.find(x=>x.id===seat.id);
      if(o)Object.assign(o,{seats:seat.seats,tone:seat.tone,seatKind:seat.kind,where:seat.x<=74?['창','창문','창가']:seat.x>=118?['침대']:[]});
    }
    const armchair=place==='cafe-room'&&objects.find(o=>o.id==='cafe-chair');
    if(armchair)Object.assign(armchair,{tone:'sage',seatKind:'chair',where:['창','창문','창가']});
    // The round beds are picked by touching them: the bloom at the front of the bed is the one that goes.
    for(const bloom of T.wild(place,world))if(bloom.bed){
      const bed=objects.find(x=>x.id===bloom.bed);
      if(bed)Object.assign(bed,{action:'pluck',craft:bloom.kind,source:bloom.id,approach:KkulWorld.walkPoint(place,bloom.x,bloom.y+13)});
    }
    return {...layout,objects:[...objects,...T.objects(place,world,room,gathered)]};
  }
  function cafeWorker(){
    if(place!=='cafe-room')return null;
    const worker=world.residents.find(r=>r.place===place&&r.work==='cafe-tea');
    const actual=worker&&window.KkulSocial?.state(worker.id);
    if(!actual||actual.held||actual.place!==place)return null;
    const station=site().npcs.find(p=>p.id===worker.id);
    return station&&Math.hypot(actual.x-station.x,actual.y-station.y)<4?worker:null;
  }
  function visitContext(id){
    if(!active||page!=='scene'||!['cafe-room','home'].includes(place))return null;
    const person=world.residents.find(p=>p.id===id),actual=window.KkulSocial?.state(id);
    if(!person||(actual?.place||person.place)!==place)return null;
    const worker=cafeWorker(),events=recentVisit.slice(),cup=room.cafeReceipt;
    if(cup&&cafeVisit===cup.visit&&!events.some(e=>e.kind==='drink'))events.unshift(cup);
    const recent=events.filter(e=>!e.makerId||e.makerId===id||id===companion());
    return {place,workerId:worker?.id||'',residentActivity:worker?.id===id?worker.activity:actual?.activity||person.activity,
      recent:recent.map(e=>({...e})),objects:site().objects.filter(o=>o.kind==='object'&&o.action!=='travel')
        .map(({id,label})=>({id,label:({counter:'카운터',brew:'주전자','cafe-chair':'창가 의자'})[id]||label}))};
  }
  function serveDrink(){
    const worker=cafeWorker();room=readRoom();
    if(!worker){note='조리대 위에 찻잔이 엎어져 있어요. 창가 자리는 비어 있어요.';}
    else if(room.cafeReceipt?.visit===cafeVisit){residentId=worker.id;note='이번에 받은 차는 박하차예요.';}
    else{
      residentId=worker.id;
      const cup={kind:'drink',item:'tea',label:bagNames.tea,at:Date.now(),makerId:worker.id,visit:cafeVisit};
      const before=new Set(room.found||[]);
      room.cafeReceipt=cup;room.bag.push(cup.item);const page=pageSince(before);saveRoom();recentVisit.push(cup);
      giftType=cup.item;pickedAt=performance.now();action='gather';note='소리가 따라 준 박하차를 받았어요.'+page;
    }
    renderScene();startClock();
  }
  function stopWalking(){
    cancelPick();closeChoice();
    if(moveFrame)cancelAnimationFrame(moveFrame);
    moveFrame=0;steering=null;destination=null;messageAfterWalk=null;
    settleCamera();
  }
  // After the last step the view keeps gliding until the walker is centred again.
  function settleCamera(){
    if(cameraFrame)return;
    const glide=()=>{
      cameraFrame=0;
      if(!active||page!=='scene'||document.hidden||!window.KkulJourney?.settling?.())return;
      if(!moveFrame&&!jointFrame)paintWalk(false);
      cameraFrame=requestAnimationFrame(glide);
    };
    cameraFrame=requestAnimationFrame(glide);
  }
  function paintWalk(publish=true){
    const c=overlay.querySelector('#villageScene');
    if(!c)return;
    if(publish){
      c.dataset.x=String(Math.round(position.x));c.dataset.y=String(Math.round(position.y));
      c.dataset.action=joint?.phase==='hold'?joint.kind:joint?joint.phase:destination?(trail?'walk':'move'):action;
      c.dataset.phase=joint?.phase||'';c.dataset.resident=residentId;c.dataset.companion=companion();
    }
    art(c);placeHint();
  }
  function worldFeet(){
    return window.KkulJourney?.outdoor(place)?KkulJourney.origin(place)+position.x:position.x;
  }
  function worldY(){return KkulJourney.global(place,position.x,position.y).y;}
  function settleAt(x,y){
    const band=window.KkulJourney?.outdoor(place)?KkulJourney.locate(x,y):{place,x,y};
    if(band.place!==place&&band.place==='square'&&enterVillage3d(place))return;
    position={x:band.x,y:band.y};
    trail?.append(x,y);
    if(band.place!==place){
      place=band.place;placeCompanion(world);residentId=companion()||here()[0]?.id||'';engaged=null;party=[];touched='';note='';mediaCaption='';photoInSession='';
      action=trail?'walk':'idle';showShortcuts=false;KkulJourney.track(place,position.x,position.y);
      renderScene(); // The retained canvas keeps pointer capture across the boundary.
    }else window.KkulJourney?.track(place,position.x,position.y);
  }
  function walkTo(x,y,onArrive,targetPlace=place){
    walked=true;
    stopWalking();
    const outside=window.KkulJourney?.outdoor(place)&&KkulJourney.outdoor(targetPlace);
    // Outdoors the way is found over the whole island at once: round the water by a bridge, and to the nearest ground
    // with room to stand when the point itself is water or shut in.
    let route=outside?KkulJourney.roam(place,position,targetPlace,{x,y},!!onArrive&&!onArrive.plain):KkulWorld.walkRoute(place,position,{x,y},room.placement);
    if(!onArrive&&targetPlace===place&&route.length&&(!outside||route.every(p=>KkulJourney.locate(p.x,p.y).place===place))){
      const end=route.at(-1),aim=outside?KkulJourney.locate(end.x,end.y):end;
      const nearRoute=KkulJoint.footpath(place,position,{x:aim.x,y:aim.y},presentFigures(),room.placement);
      // An empty answer means no way round the neighbours was found: the plain route is kept.
      if(nearRoute?.length)route=outside?nearRoute.map(p=>KkulJourney.global(place,p.x,p.y)):nearRoute;
    }
    if(!route.length){
      // Nowhere nearer to go: turn towards the place that was meant. Something asked for by name is answered plainly.
      const g=outside?KkulJourney.global(targetPlace,x,y):{x,y},dx=g.x-worldFeet(),dy=g.y-worldY();
      if(Math.hypot(dx,dy)>2){if(Math.abs(dx)>Math.abs(dy)){direction=Math.sign(dx);facing=dx<0?'left':'right';}else facing=dy<0?'up':'down';}
      if(onArrive&&Math.hypot(dx,dy)<=6){onArrive();return;}
      // A plain tap on the water just turns the walker to look at it; only a thing asked for by name gets words.
      if(onArrive&&!onArrive.plain){note='거기까지는 길이 닿지 않아요.';renderScene();}else paintWalk();
      return;
    }
    let goal=route.at(-1);
    messageAfterWalk=onArrive;
    function arrive(){
      settleAt(goal.x,goal.y);
      if(!active)return;
      const callback=messageAfterWalk;
      stopWalking();frame=0;paintWalk();
      if(callback)callback();
    }
    if(reduced.matches||Math.hypot(goal.x-worldFeet(),goal.y-worldY())<.5){
      if(trail)for(const point of route)trail.append(point.x,point.y);
      arrive();return;
    }
    destination={x:outside?goal.x-KkulJourney.origin(place):goal.x,y:outside?goal.y-KkulJourney.global(place,0,0).y:goal.y,worldX:goal.x,worldY:goal.y};
    let previous=performance.now(),speed=22,index=0,walkedPixels=0;
    // Neighbours move after the route is laid. Whoever is not the one being walked to is gone round, like when steering.
    let crowd=[],crowdAt=-1e9,blocked=0,replans=0;
    let leg=-1,closest=Infinity,stalled=0,retryAt=0;
    function detour(now){
      if(now<retryAt)return true;
      if(replans++>=4)return false;
      const to=KkulJourney.locate(goal.x,goal.y);
      const others=crowd.map(f=>KkulJourney.global(place,f.x,f.y));
      const way=KkulJourney.roam(place,position,to.place,to,true,others);
      const end=way.at(-1);
      if(!end||Math.hypot(end.x-goal.x,end.y-goal.y)>4){
        // A moving passer-by can close the only crossing for a moment.
        // Keep the real goal and let them pass rather than heading to a dead end.
        if(!others.length||replans>=4)return false;
        retryAt=now+270;crowdAt=-1e9;speed=22;
        return true;
      }
      retryAt=0;
      route=way;goal=end;index=0;leg=-1;stalled=blocked=0;
      return true;
    }
    const maxSpeed=92;
    function advance(now){
      if(!active||page!=='scene'||document.hidden){stopWalking();return;}
      const dt=Math.min(.075,Math.max(0,(now-previous)/1000));previous=now;
      elapsed=(now-sceneEpoch)/1000;
      const remaining=Math.hypot(worldFeet()-goal.x,worldY()-goal.y);
      speed=Math.min(speed+dt*720,maxSpeed,Math.max(20,Math.sqrt(2*650*remaining)));
      let budget=speed*dt;
      while(index<route.length&&budget>0){
        const next=route[index],dx=next.x-worldFeet(),dy=next.y-worldY(),dist=Math.hypot(dx,dy);
        if(dist<.01){index++;continue;}
        // Sidesteps can oscillate indefinitely without ever becoming a full stop.
        if(outside){
          if(leg!==index||dist<closest-1){leg=index;closest=dist;stalled=0;}
          else if((stalled+=dt)>.32){
            if(detour(now))break;
            stalled=0;
            if(replans>4){stopWalking();paintWalk();refreshHint();return;}
          }
        }
        if(Math.abs(dx)>Math.abs(dy)){direction=Math.sign(dx);facing=direction<0?'left':'right';}
        else facing=dy<0?'up':'down';
        const distance=Math.min(budget,dist);
        let stepX=dx*distance/dist,stepY=dy*distance/dist,aside=false;
        if(now-crowdAt>160){
          crowdAt=now;
          crowd=joint?[]:presentFigures().filter(f=>f.id&&f.id!=='player'&&f.id!==engaged?.id&&f.id!==trail?.id&&Number.isFinite(f.x));
        }
        if(crowd.length){
          const want={x:position.x+stepX,y:position.y+stepY};
          const side=KkulJoint.passStep(place,position,want,crowd,room.placement,15);
          if(side!==want){
            if(side===position||Math.hypot(side.x-position.x,side.y-position.y)<.02){blocked+=dt;break;}
            stepX=side.x-position.x;stepY=side.y-position.y;aside=true;
          }
        }
        // A moving neighbour can push us off the route's original straight
        // segment. Validate the new segment too, including reeds and shore.
        if(outside&&!KkulJourney.clearStep(worldFeet(),worldY(),stepX,stepY)){
          if(!detour(now)){stopWalking();paintWalk();refreshHint();return;}
          break;
        }
        blocked=0;
        settleAt(worldFeet()+stepX,worldY()+stepY);
        if(!active)return; // stepped into the 3D village
        budget-=distance;walkedPixels+=distance;
        if(distance===dist&&!aside)index++;
      }
      if(blocked>1){
        // Someone is standing in the way and stays: stop here. What was asked for is done from here when it is near enough.
        const callback=messageAfterWalk,near=remaining<36;
        stopWalking();frame=0;paintWalk();
        if(callback&&near&&!callback.plain)callback();
        return;
      }
      if(index===route.length){arrive();return;}
      frame=Math.floor(walkedPixels/5);
      paintWalk(false);moveFrame=requestAnimationFrame(advance);
    }
    paintWalk();moveFrame=requestAnimationFrame(advance);
  }
  // ---- things: picking, the hand, and the few choices a thing offers where it stands --------------------------
  // Picking has a moment in which nothing has happened yet: the player bends down, and only when the hand closes
  // does the bloom leave the ground and enter the hand, in one save. Walking away before that gives nothing.
  function beginPick(spot){
    room=readRoom();gathered=collectedToday(room,world.dayKey);
    // A bloom is remembered by its own id; a round bed is remembered by the bloom that stands at its front.
    const source=spot.source||spot.id,name=T.label(spot.craft);
    if(spot.plot===undefined&&gathered.has(source)){
      note=spot.source?'이 꽃자리에서는 오늘 한 송이 꺾었어요. 내일이면 다시 피어 있어요.':'';renderScene();return;
    }
    if(spot.plot!==undefined&&room.garden[spot.plot]!==spot.craft){renderScene();return;}
    const token=picking={spot,source,name,start:performance.now()};
    giftType=spot.craft;pickedAt=0;action='gather';
    note=nameWith(name,'을','를')+' 향해 몸을 숙여요.';
    renderScene();startClock();
    if(reduced.matches)commitPick(token);else token.timer=setTimeout(()=>commitPick(token),480);
  }
  function commitPick(token){
    if(picking!==token)return;
    picking=null;
    if(!active||page!=='scene'||action!=='gather')return;
    const {spot,source,name}=token;
    room=readRoom();gathered=collectedToday(room,world.dayKey);
    if(spot.plot!==undefined?room.garden[spot.plot]!==spot.craft:gathered.has(source)){action=trail?'walk':'idle';note='';renderScene();return;}
    // Only one thing fits in the hand: what was carried goes into the pocket first.
    const firstFind=!(room.found||[]).includes(spot.craft),before=new Set(room.found||[]);
    const harvest=spot.farm&&window.KkulOrchard.harvest(room,spot.farm,place,world.dayKey);
    const carried=spot.farm?harvest?.previous:T.stow(room),thing=spot.farm?harvest?.fruit:T.pick(room,{kind:spot.craft,place},world.dayKey);
    if(!thing){action=trail?'walk':'idle';note='';renderScene();return;}
    if(spot.plot!==undefined)room.garden[spot.plot]=null;
    else if(!spot.farm){gathered.add(source);room.harvest={day:world.dayKey,sources:[...gathered]};}
    let prize='';
    if(firstFind){const page=T.pages(room,before);if(page)prize=' '+page;}
    saveRoom();keepPick({...spot,id:source,label:name});
    pickedAt=performance.now();
    note=nameWith(name,'을','를')+' '+T.pickWord(spot.craft)+' 손에 들었어요.'+(carried?' 들고 있던 '+nameWith(T.label(carried.kind),'은','는')+' 주머니에 넣었어요.':'')+prize;
    window.KkulToday?.mark('find');
    renderScene();startClock();
    pop('player',{item:spot.craft,label:firstFind?'새로 찾음! '+name:name});
    if(firstFind&&!reduced.matches)pop('player',{mark:'spark',dx:34,dy:-62});
    window.KkulSfx?.play(firstFind?'found':'pick');
    token.timer=setTimeout(()=>{
      if(active&&page==='scene'&&action==='gather'&&!picking){action=trail?'walk':'idle';renderScene();}
    },reduced.matches?0:950);
  }
  function cancelPick(){
    if(!picking)return;
    clearTimeout(picking.timer);picking=null;
    if(action==='gather'){action=trail?'walk':'idle';note='';}
  }
  // A few small choices beside the thing that was tapped. They appear only where there is more than one thing to do.
  function choose(anchor,rows){
    closeChoice();
    const scene=overlay.querySelector('.vv-figure');
    if(!scene||!rows.length)return;
    const box=el('div','vv-pick');box.setAttribute('role','group');box.setAttribute('aria-label',anchor.label||'고르기');
    for(const [id,words,run] of rows)box.append(button(id,words,()=>{closeChoice();run();},'vv-soft'));
    // Beside a resident the choices open under the feet, clear of what the resident is saying.
    if(anchor.below)box.dataset.side='below';
    scene.append(box);choice={box,x:anchor.x,y:anchor.y,place,below:!!anchor.below};placeChoice();
  }
  function closeChoice(){if(choice){choice.box.remove();choice=null;}}
  function placeChoice(){
    if(!choice)return;
    const c=overlay?.querySelector('#villageScene');
    if(!c||choice.place!==place||page!=='scene'){closeChoice();return;}
    const view=KkulJourney.camera(),r=c.getBoundingClientRect();
    const g=KkulJourney.outdoor(place)?KkulJourney.global(place,choice.x,choice.y):{x:choice.x,y:choice.y};
    const scale=r.width/view.width,half=choice.box.offsetWidth/2,tall=choice.box.offsetHeight;
    choice.box.style.left=Math.round(Math.max(half+4,Math.min(r.width-half-4,(g.x-view.x)*scale)))+'px';
    const top=(g.y-view.y)*scale;
    choice.box.style.top=Math.round(choice.below?Math.max(4,Math.min(r.height-tall-4,top)):Math.max(tall+4,Math.min(r.height-4,top)))+'px';
  }
  function settle(words){cancelPick();action=trail?'walk':'idle';note=words;renderScene();startClock();}
  function stowHeld(){
    room=readRoom();const r=T.stow(room);if(!r)return;
    saveRoom();settle(nameWith(T.label(r.kind),'을','를')+' 주머니에 넣었어요.');
  }
  // Both hands are needed at a workbench: what was carried goes into the pocket, where the bench looks for it.
  function stowForWork(){room=readRoom();if(T.stow(room))saveRoom();}
  function dropPoint(){
    const ahead=facing==='left'?[-17,1]:facing==='right'?[17,1]:facing==='up'?[0,-9]:[direction<0?-17:17,2];
    const x=position.x+ahead[0],y=position.y+ahead[1];
    if(place==='garden'){
      const px=Math.max(3,Math.min(188,x)),py=Math.max(8,Math.min(251,y));
      return KkulIsland.passable('garden',px,py)?{x:px,y:py}:KkulIsland.stand('garden',px,py);
    }
    return {x:Math.max(14,Math.min(178,x)),y:Math.max(73,Math.min(104,y))};
  }
  function putDown(){
    if(place!=='home'&&place!=='garden')return;
    room=readRoom();const at=dropPoint(),r=T.put(room,place,at.x,at.y);if(!r)return;
    saveRoom();
    const name=nameWith(T.label(r.kind),'을','를');
    settle(T.group(r.kind)==='flower'?(place==='home'?'작은 화병에 ':'작은 화분에 ')+name+' 꽂아 두었어요.':name+' 여기에 놓았어요.');
  }
  function setTable(table){
    room=readRoom();const inHand=T.held(room);
    if(!inHand||!['food','drink'].includes(T.group(inHand.kind)))return false;
    choose({x:table.x,y:table.y-12,label:table.label},[['table-place','찻상에 '+T.label(inHand.kind)+' 놓기',()=>{
      room=readRoom();
      if(T.held(room)?.id!==inHand.id)return;
      const item=T.put(room,'home',table.x-5,table.y+1,table.id);
      if(!item){settle('상 위 접시에 이미 다른 게 있어요.');return;}
      saveRoom();settle(T.josa(T.label(item.kind),'을','를')+' 작은 접시에 놓았어요.');
    }],['table-tea','차 마시기',()=>startJoint('tea',table,null,{spot:table.approach})]]);
    return true;
  }
  // Re-read the slot before moving anything. A photo may have left the bag in another tab.
  function equip(kind,thingId){
    room=readRoom();
    const row=thingId?T.byId(room,thingId):room.things.find(t=>t.at==='pocket'&&t.kind===kind);
    if(!row||row.at!=='pocket'||row.owner!=='player'||row.kind!==kind)return false;
    T.stow(room);
    if(!T.take(room,kind,row.id)){room=readRoom();return false;}
    saveRoom();return true;
  }
  function takeFromPocket(kind,thingId){
    if(!equip(kind,thingId)){inventory();return;}
    const words=nameWith(T.label(kind),'을','를')+' 꺼내 손에 들었어요.';
    page='scene';settle(words);
    if(joint?.phase==='hold'){
      // Taking the finished cookie out of the pocket also leaves the oven.
      joint.after=words;finishJoint();
    }
    overlay.querySelector('#villageScene')?.focus({preventScroll:true});
  }
  // The player's placed objects can be lifted. A resident's shelf is for visiting.
  function openThing(spot){
    room=readRoom();
    const at={x:spot.x,y:spot.y-13,label:spot.label};
    if(spot.kept){
      const owner=place.slice(6),last=T.keptBy(room,owner).at(-1);
      if(!last){renderScene();return;}
      lookKept(owner);
      return;
    }
    const r=T.byId(room,spot.thing);
    if(!r){renderScene();return;}
    touchedThing={id:r.id,place,at:Date.now()};
    const controls=[['thing-look','구경하기',()=>lookThing(r.id)],['thing-lift','다시 들기',()=>liftThing(r.id)]];
    const verb=r.kind==='milk'?'eat':T.uses(r.kind)[0],captions={read:'책 펼치기',eat:r.kind==='milk'?'한 모금 마시기':'한입 맛보기',tea:'차 마시기',recall:'사진 보기',smell:'향기 맡기'};
    if(captions[verb])controls.unshift(['thing-use',captions[verb],()=>usePlaced(spot,r.id,verb,'')]);
    const guest=presentFigures().filter(f=>f.id===companion()||Math.hypot(f.x-spot.x,f.y-spot.y)<=85)
      .sort((a,b)=>(a.id===companion()?-1:b.id===companion()?1:Math.hypot(a.x-spot.x,a.y-spot.y)-Math.hypot(b.x-spot.x,b.y-spot.y)))[0];
    if(guest&&['read','eat','tea'].includes(verb))controls.unshift(['thing-share',T.josa(guest.label,'이랑','랑')+' '+({read:'읽기',eat:r.kind==='milk'?'나눠 마시기':'나눠 먹기',tea:'차 마시기'})[verb],()=>usePlaced(spot,r.id,verb,guest.id)]);
    choose(at,controls);
  }
  function usePlaced(spot,id,verb,peer){
    const row=T.byId(readRoom(),id);
    if(!row||row.at!==place)return;
    const other=(window.KkulSocial?.usersOf?.(place,spot.id)||[]).find(who=>who!==peer);
    if(other&&verb!=='read'){settle((pronouns.get(other)?.name||'옆 친구')+' 손에 있어요. 잠깐 뒤에 볼까요.');return;}
    if(verb==='recall'){const m=window.KkulKeepsakes?.items().find(x=>x.id===row.photoId&&x.kind==='photo');if(m){album('album',m.id);}else settle('빈 액자예요.');return;}
    if(verb==='smell'){facing='up';settle(T.label(row.kind)+'에 코끝을 대 봤어요.');return;}
    if(peer&&!presentFigures().some(f=>f.id===peer))return;
    residentId=peer;touched=spot.id;
    startJoint(verb,true,null,{spot:spot.approach||KkulWorld.walkPoint(place,spot.x,spot.y+10),focus:{x:spot.x,y:spot.y},reader:other,objectId:spot.id,usedThing:id,label:T.label(row.kind)});
  }
  function lookThing(id){
    const r=T.byId(readRoom(),id);if(!r)return;
    if(r.kind==='print'){const photo=window.KkulKeepsakes?.photo?.(r.photoId);
      settle(photo?photo.title+' 사진이 꽂혀 있어요.':'사진을 빼 둔 액자예요.');return;}
    const name=T.label(r.kind),from=r.from?.place?(r.from.day===world.dayKey?'오늘 ':'')+placeName(r.from.place)+'에서 '+T.pickWord(r.kind)+' 온 ':'';
    settle((T.group(r.kind)==='flower'?'화병에 꽂아 둔 ':'여기 놓아 둔 ')+nameWith(name,'이에요','예요')+'.'+(from?' '+from+'거예요.':''));
  }
  function liftThing(id){
    room=readRoom();T.stow(room);
    const r=T.lift(room,id);saveRoom();
    if(r)settle(nameWith(T.label(r.kind),'을','를')+' 다시 손에 들었어요.');else renderScene();
  }
  function lookKept(owner){
    const rows=T.keptBy(readRoom(),owner),last=rows.at(-1);if(!last)return;
    const host=presentFigures().find(f=>f.id===owner);
    if(host&&!world.quiet){
      residentId=owner;moodResident=owner;moodReply='happy';moodAt=performance.now()+5000;
      settle('“'+T.reaction(owner,last.kind,'kept',last).text+'”');return;
    }
    const onShelf=rows.slice(-3).map(r=>T.label(r.kind)).join(', ');
    settle('선반에는 '+nameWith(onShelf,'이','가')+' 있어요.'+(rows.length>3?' 먼저 받은 선물 '+(rows.length-3)+'개는 선반 아래 서랍에 있어요.':''));
  }
  function reach(id,then){
    const peer=presentFigures().find(f=>f.id===id);
    if(!peer||joint)return null;
    if(Math.hypot(position.x-peer.x,position.y-peer.y)>44){visitSpot(peer,then);return null;}
    return peer;
  }
  function showHeld(id=residentId){
    const r=T.held(room),peer=r&&reach(id,()=>showHeld(id));
    if(!peer)return;
    residentId=id;direction=peer.x>=position.x?1:-1;facing=direction<0?'left':'right';
    window.KkulSocial?.glance?.(id,position);
    const seen=T.reaction(id,r.kind,'show',r);
    shown={id,kind:r.kind,label:T.label(r.kind),at:Date.now()};
    window.KkulBonds?.mark(id,'show');
    pop(id,{mark:'bang'});
    moodResident=id;moodReply='happy';moodAt=performance.now()+5000;
    window.KkulTurn?.note?.(id,'field','event',nameWith(T.label(r.kind),'을','를')+' 보여 줬잖아');
    settle('“'+(seen.text||'응, 보고 있어.')+'”');
  }
  function giveHeld(id=residentId){
    const r=T.held(readRoom());
    if(joint||!r||!presentFigures().some(f=>f.id===id))return;
    residentId=id;startJoint('gift',false,r.kind);
  }
  function shareSnack(id){
    const item=T.held(readRoom());
    if(joint||!window.KkulOrchard?.isFood(item?.kind)||!reach(id,()=>shareSnack(id)))return;
    residentId=id;startJoint('eat',false,item.kind,{usedThing:item.id,fromHand:true});
  }
  function kitchenWalk(){
    const kitchen=site().objects.find(r=>r.id==='craft-kitchen');
    if(kitchen)visitSpot(kitchen);
  }
  function farm(spot){
    const O=window.KkulOrchard;
    if(!O||place!=='cafe')return;
    room=readRoom();
    const s=room.orchard,phase=O.stage(s),ripe=phase.startsWith('fruit'),expected=O.snapshot(room);
    const nearby=()=>active&&page==='scene'&&place==='cafe'&&!destination&&!joint&&Math.hypot(position.x-spot.approach.x,position.y-spot.approach.y)<6;
    const tend=what=>{
      if(!nearby())return;
      room=readRoom();
      if(expected!==O.snapshot(room)||!O.grow(room,what))return farm(spot);
      saveRoom();
      const seed=what==='plant';
      settle(seed?(room.orchard.plot.water?'여울이가 새싹에 물을 줬어요.':'씨앗 세 개를 폭신한 흙에 묻었어요.'):'하얀 꽃이 고개를 쏙 내밀었어요.');
      if(!world.quiet)window.KkulSfx?.play('pick');
      if(!reduced.matches)pop('player',{mark:seed?'heart':'spark'});
    };
    const rows=[];
    if(ripe)rows.push(['farm-pick','딸기 한 알 따기',()=>{
      if(nearby())beginPick({...spot,craft:'strawberry',farm:expected});
    }]);
    else if(phase==='soil')rows.push(['farm-plant','씨앗 심기',()=>tend('plant')]);
    else if(!s.plot.water)rows.push(['farm-water','물 주기',()=>tend('water')]);
    if(room.bag.includes('strawberry')||T.held(room)?.kind==='strawberry')
      rows.push(['farm-cook','조리대로 가기',kitchenWalk]);
    rows.push(['farm-pal',s.pal==='drop'?'여울아, 밭을 부탁해':'여울이랑 산책',()=>{
      if(!nearby())return;
      room=readRoom();room.orchard.pal=s.pal==='drop'?'':'drop';saveRoom();
      settle(room.orchard.pal?'여울이가 발맞춰 통통 뛰어요.':'여울이가 딸기밭으로 돌아갔어요.');
    }]);
    settle(ripe?'잎사귀 아래 빨간 딸기 '+s.plot.amount+'알.':phase==='soil'?'딸기를 다 땄어요. 씨앗이 남아 있어요.':phase==='seed'?'작은 떡잎이 올라왔어요.':'하얀 꽃이 졌던 자리에 딸기가 열려요.');
    choose({x:position.x,y:position.y-35,label:spot.label},rows);
  }
  function offerHeld(spot,withTalk=false){
    const r=T.held(room);if(!r)return;
    const rows=[['pick-show','보여 주기',()=>showHeld(spot.id)],['pick-give','주기',()=>giveHeld(spot.id)]];
    if(window.KkulOrchard?.isFood(r.kind))rows.unshift(['pick-share',r.kind==='milk'?'같이 마시기':'나눠 먹기',()=>shareSnack(spot.id)]);
    if(withTalk)rows.push(['pick-talk',world.quiet?'작게 말하기':'말 걸기',()=>speakTo(spot.id)]);
    choose({x:spot.x,y:spot.y+5,below:true,label:spot.label},rows);
  }
  function selfChoice(){
    const r=T.held(room);if(!r)return;
    const rows=[['pick-stow','주머니에 넣기',stowHeld]];
    if(place==='home'||place==='garden')rows.unshift(['pick-put',T.group(r.kind)==='flower'?'여기 꽂아 두기':'여기 놓기',putDown]);
    choose({x:position.x,y:position.y-31,label:'손에 든 '+T.label(r.kind)},rows);
  }
  // The chair and the rug at home: sit on it, or move it.
  function furnitureChoice(spot){
    if(!spot.seats?.length){decor('',spot.id);return;}
    choose({x:spot.x,y:spot.y-(spot.id==='chair'?15:8),label:spot.label},[
      ['seat-sit','앉기',()=>{
        const taken=T.seating([spot],presentFigures())[0];
        if(taken&&!taken.free){note=nameWith(taken.sitters.map(id=>pronouns.get(id)?.name).filter(Boolean).join(', '),'이','가')+' 앉아 있어요.';renderScene();return;}
        const friend=presentFigures().find(f=>f.id===companion());
        // The chair holds one: a companion waits beside it. The rug holds two.
        const figures=presentFigures(),open=spot.seats[0].pair.filter(p=>!figures.some(f=>f.id!==friend?.id&&Math.hypot(f.x-p.x,f.y-p.y)<9));
        residentId=friend&&open.length>1?friend.id:'';touched=spot.id;lastSeat=spot.id;
        startJoint('sit',spot,undefined,{seat:{...spot.seats[0],pair:open}});
      }],
      ['seat-move','옮기기',()=>decor('',spot.id)]]);
  }
  function resetAction(){
    cancelPick();closeChoice();
    if(action==='rain'||action==='ensemble')stopSound();
    const next=trail?'walk':'idle',redraw=action!==next||photoInSession||touched||party.length;
    if(trail)residentId=trail.id;
    action=next;photoInSession='';mediaCaption='';note='';party=[];touched='';
    if(redraw)renderScene();
  }
  function visitSpot(spot, activity){
    if(joint){finishJoint();return;}
    if(spot.seats?.length)tappedSeat={id:spot.id,place,at:Date.now()};
    if(spot.action==='travel'&&window.KkulJourney?.outdoor(place)&&KkulJourney.outdoor(spot.dest)){
      const from=KkulJourney.global(place,0,0),to=KkulJourney.global(spot.dest,0,0);
      resetAction();walkTo(to.x>from.x?17:to.x<from.x?175:96,to.y>from.y?17:to.y<from.y?238:192,null,spot.dest);return;
    }
    if(spot.kind==='npc'){
      const natural=presentFigures().find(r=>r.id===spot.id);
      if(!natural){const guest=world.residents.find(r=>r.id===spot.id);if(guest)travel(guest.place,guest.id);return;}
      spot=natural;
    }
    resetAction();engaged=spot.kind==='npc'?{id:spot.id,x:spot.x,y:spot.y,faceLeft:spot.faceLeft}:null;
    const service=place==='cafe-room'&&world.residents.find(r=>r.id===spot.id)?.work==='cafe-tea'?site().objects.find(o=>o.id==='counter'):null;
    const stand=service?.approach||spot.approach;
    // Stop on the side the player comes from. Walking through a resident to their far side looked odd,
    // and a companion trailing behind ended up standing on top of them.
    const beside=spot.x>155?-23:spot.x<37?23:position.x<spot.x?-23:23;
    let x=stand?.x??(spot.kind==='npc'?spot.x+beside:spot.x);
    let y=stand?.y??(spot.kind==='npc'?spot.y+3:spot.y+14);
    if(spot.kind==='npc'&&!stand){
      const neighbours=presentFigures().filter(f=>f.id!==spot.id);
      const approaches=[[beside,3],[-beside,3],[beside,14],[-beside,14],[0,24],[0,-23]];
      const arrival=approaches.map(([dx,dy])=>KkulWorld.walkPoint(place,spot.x+dx,spot.y+dy)).find(goal=>{
        if(Math.hypot(goal.x-spot.x,goal.y-spot.y)<18||neighbours.some(f=>Math.hypot(goal.x-f.x,goal.y-f.y)<19))return false;
        const end=KkulWorld.walkRoute(place,position,goal,room.placement).at(-1)||position;
        return Math.hypot(end.x-goal.x,end.y-goal.y)<2;
      });
      if(!arrival){engaged=null;note='여긴 발 디딜 틈이 없네.';renderScene();return;}
      x=arrival.x;y=arrival.y;
    }
    walkTo(x,y,()=>{
      if(stand&&Math.hypot(position.x-x,position.y-y)>4){note='이쪽 길에서는 닿지 않아요.';renderScene();return;}
      if(spot.facing && spot.kind!=='npc')facing=spot.facing;
      touched=spot.id;
      if(spot.kind==='npc'){
        residentId=spot.id;
        direction=spot.x>=position.x?1:-1;
        note=service?selected()?.activity||'':'';
        if(activity){
          if(typeof activity==='function')activity();
          else perform(activity,true);
          return;
        }
        renderScene();
        if(service){facing='up';KkulSocial.openField(spot.id);}
        // Walked up with something in the hand: it can be shown or handed over right here. At night nothing pops up.
        else if(T.held(room)&&!world.quiet)offerHeld(spot);
        else focusControl('walk');
        return;
      }
      residentId=window.KkulVillage.companion()||'';
      if(spot.action==='travel'&&spot.dest==='brook'&&openBrook()){return;}
      if(spot.action==='travel'){travel(spot.dest,'',spot.id);return;}
      if(spot.action==='serve-drink'){serveDrink();return;}
      if(spot.id==='home-tea'&&setTable(spot))return;
      if(spot.action==='watch-work'){
        const host=cafeWorker();
        if(host){residentId=host.id;recentVisit.push({kind:'watch',label:'차 우리기',makerId:host.id,at:Date.now()});}
        recentVisit=recentVisit.slice(-5);
        note=host?'찻잎이 천천히 펴져요. 소리는 거름망 아래로 떨어지는 마지막 방울을 기다려요.':'주전자 뚜껑이 닫혀 있어요.';
        renderScene();return;
      }
      if(spot.id==='cafe-chair'){startJoint('sit',spot);return;}
      if(spot.action==='light'){
        room=readRoom();
        if(room.lamp==='off')room.lamp=room.lastLamp||'honey';
        else{room.lastLamp=room.lamp;room.lamp='off';}
        saveRoom();note=room.lamp==='off'?'갓 아래 불빛이 잦아들었어요.'+bedStep('lamp'):'방 안에 '+lampNames[room.lamp]+'이 돌아왔어요.';renderScene();return;
      }
      if(spot.action==='farm'){farm(spot);return;}
      if(spot.action==='shake'){beginPick(spot);return;}
      if(storySpot(spot))return;
      if(spot.action==='bakery'){
        world=getWorld();
        const host=world.residents.find(r=>r.id==='nabi' && r.place===place);
        if(host)residentId=host.id;
        if(host?.work==='cookie' && window.KkulWorldSocial.perform('nabi','collect-cookie').ok)return;
        note=host?.work==='cookie'?'빈자리에 앞발 자국만 남았어요. 오늘 몫은 벌써 받았어요.':'오븐 문이 닫혀 있어요. 식은 판은 깨끗하게 닦여 있어요.';
        renderScene();return;
      }
      if(spot.action==='craft'){
        if(spot.id.startsWith('find-')){beginPick(spot);return;}
        stowForWork();KkulVillageCraft.open(spot.craft,craftAPI);return;
      }
      if(spot.action==='pluck'){beginPick(spot);return;}
      if(spot.action==='thing'){openThing(spot);return;}
      if(spot.action==='mail'){cfg.openMail?.();return;}
      if(spot.action==='garden'){garden();return;}
      if(spot.action==='wardrobe'){wardrobe();return;}
      if(spot.action==='decor' && place==='home'){furnitureChoice(spot);return;}
      if(spot.action==='decor'){perform('sit');return;}
      perform(spot.action,true);
    });
  }
  // "금 간 거울": looking at the mirror, the picture book and the star hut moves the story on (KkulMirror).
  function storySpot(spot){
    const M=window.KkulMirror;if(!M)return false;const s=M.state();
    if(spot.id==='mirror'&&place==='house:miyu'){
      note=s.step>=7?(s.choice==='mend'?'금 자리에 넝쿨무늬 조각이 꼭 맞게 끼워져 있어요. 테두리를 닦은 자국이 오늘 것이에요.':'금은 그대로예요. 리본 상자 위에 넝쿨무늬 조각이 놓여 있어요.')
        :'가장자리에 가는 금이 가 있어요. 금 둘레만 닦은 자국이 새것이에요. 테두리 넝쿨무늬가 한 조각 비어 있어요.';
      if(s.step===0)M.set({step:1});renderScene();return true;
    }
    if(spot.id==='library-hut'&&s.step===3){
      note='물가 그림책 맨 뒷장에 거울 테두리와 같은 넝쿨무늬가 있어요. 여백에 연필로 "별지기 오두막 처마에 남은 조각 하나"라고 적혀 있어요.';
      M.set({step:4});renderScene();return true;
    }
    if(spot.id==='star-hut'&&s.step===4){
      room=readRoom();const before=new Set(room.found||[]);room.bag.push('frame-piece');const page=pageSince(before);saveRoom();
      note='처마 밑 못에 넝쿨무늬 나무 조각이 걸려 있어요. 주머니에 담았어요.'+page;M.set({step:5});renderScene();return true;
    }
    return false;
  }
  function presentFigures(){
    const guest=walkingFigure(),base=KkulJourney.outdoor(place)?KkulJourney.origin(place):0;
    return KkulWorld.staging(world,place,{resident:residentId,action:destination?(trail?'walk':'move'):action,
      escort:guest?{...guest,x:guest.x-base,y:guest.y-KkulJourney.global(place,0,0).y}:null,
      direction,party,position,furniture:room.furniture,placement:room.placement,engaged,joint,live:true,
      wanderSeconds:world.quiet||reduced.matches?null:elapsed}).figures;
  }
  // A resident can always be picked with a fingertip: the pick area is never smaller
  // than 22 screen pixels, however far the view is pulled back.
  function fingertip(){
    const c=overlay.querySelector('#villageScene'),view=window.KkulJourney?.camera();
    const scale=c&&view?c.getBoundingClientRect().width/view.width:0;
    return scale>0?22/scale:14;
  }
  function nearestSpot(x,y){
    const {objects}=site(),hits=[];
    const npcs=presentFigures(),reach=Math.max(14,fingertip());
    const person=npcs.filter(p=>Math.abs(x-p.x)<=Math.max(9,reach*.65)&&y>=p.y-25-(reach-14)&&y<=p.y-4+(reach-14))
      .sort((a,b)=>b.y-a.y)[0];
    if(person){
      // A small thing right under the finger (a vase, a bloom) is meant even when a resident stands against it.
      const small=objects.filter(o=>['thing','pluck','read','tea','eat'].includes(o.action)||o.craft&&String(o.id).startsWith('find-'))
        .map(o=>({o,d:Math.hypot(x-o.x,y-o.y)})).filter(e=>e.d<=8).sort((a,b)=>a.d-b.d)[0];
      return small&&(small.d<=3||small.d+3<Math.hypot(x-person.x,y-(person.y-15)))?small.o:person;
    }
    // Residents stand above the sole-centre; object coordinates are their visible centres.
    for(const p of [...objects,...npcs]){
      const cy=p.kind==='npc'?p.y-15:p.y;
      const dist=Math.hypot(x-p.x,y-cy);
      if(dist<=(p.kind==='npc'?reach:12))hits.push({p,dist});
    }
    const bed=place==='cafe'&&objects.find(o=>o.action==='farm');
    if(bed&&Math.abs(x-bed.x)<=21&&Math.abs(y-bed.y)<=10)return bed;
    const nearest=hits.sort((a,b)=>a.dist-b.dist)[0]?.p;
    if(nearest||place!=='garden')return nearest;
    // The petals at either end of a planted bed belong to the same patch as its middle.
    for(const patch of KkulIsland.features(place)){
      if(!T.roundBeds.garden.includes(patch.id))continue;
      const u=(x-patch.x-patch.width/2)/(patch.width*.49),v=(y-patch.y-patch.height*.54)/(patch.height*.42);
      if(u*u+v*v<=1)return objects.find(o=>o.id===patch.id);
    }
  }
  // What the walker can act on from where it stands: a resident within arm's reach, a door underfoot, a thing beside it.
  function reachTarget(keep=''){
    if(!active||page!=='scene'||joint||picking||!world)return null;
    let best=null,kept=null;
    // Two neighbours standing close used to trade places as the target from one moment to the next, and Enter then
    // spoke to the other one. Whoever the prompt already names stays, with a little slack, until someone else is clearly nearer.
    const consider=(spot,d,limit)=>{
      if(keep&&spot.id===keep&&d<=limit+4)kept={spot,d};
      if(d<=limit&&(!best||d<best.d))best={spot,d};
    };
    for(const f of presentFigures()){
      if(!Number.isFinite(f.x)||!world.residents.some(r=>r.id===f.id))continue;
      // someone standing there is meant before the bench behind them
      consider({...f,kind:'npc'},Math.hypot(f.x-position.x,f.y-position.y)-5,29);
    }
    for(const o of site().objects){
      const stand=o.approach||{x:o.x,y:o.y+14};
      consider(o,Math.min(Math.hypot(stand.x-position.x,stand.y-position.y),Math.hypot(o.x-position.x,o.y-position.y)),o.action==='travel'?13:19);
    }
    if(kept&&(!best||best.spot.id===keep||best.d>kept.d-7))return kept.spot;
    return best?.spot||null;
  }
  function speakTo(id){
    const peer=presentFigures().find(f=>f.id===id);
    if(peer&&window.KkulSocial?.openField(id))return true;
    note=nameWith(pronouns.get(id)?.name||'주민','이','가')+' 걸어가는 중이에요. 조금 더 가까이 가 볼까요?';renderScene();
    return false;
  }
  // Walking up to a resident and speaking is one gesture: a tap on them, or Enter beside them.
  function meet(spot,tries=0,privateVisit=false){
    if(joint){finishJoint();return;}
    const id=spot.id;
    const open=()=>{
      const peer=presentFigures().find(f=>f.id===id);
      if(!peer){renderScene();return;}
      // They walked on while the player was coming: follow once more before giving up.
      if(Math.hypot(position.x-peer.x,position.y-peer.y)>40&&tries<2){meet(peer,tries+1,privateVisit);return;}
      stopWalking();residentId=id;touched=id;direction=peer.x>=position.x?1:-1;
      const dx=peer.x-position.x,dy=peer.y-position.y;facing=Math.abs(dx)>=Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
      note='';renderScene();
      if(privateVisit){
        if(window.KkulCare?.available())KkulSocial.openField(id,false,'',true);
        return;
      }
      if(T.held(room)&&!world.quiet){offerHeld(peer,true);return;}
      speakTo(id);
    };
    const peer=presentFigures().find(f=>f.id===id);
    if(peer&&Math.hypot(position.x-peer.x,position.y-peer.y)<=38){open();return;}
    visitSpot(spot,open);
  }
  function interact(spot){
    dropHint();
    if(spot.kind==='npc')meet(spot);else visitSpot(spot);
  }
  // A small prompt over whatever Enter would act on. It shows only beside the thing.
  const hintVerbs={sit:'앉기',read:'읽기',tea:'차 마시기',eat:'먹기',pluck:'꺾기',thing:'살펴보기',mail:'우편함 열기',garden:'꽃밭 돌보기',wardrobe:'옷장 열기',
    wash:'세수하기',sleep:'눕기',cook:'굽기',light:'불 켜고 끄기',fish:'낚시하기',bakery:'오븐 보기',mirror:'거울 보기','serve-drink':'차 받기','watch-work':'구경하기',
    rain:'빗소리 듣기',stars:'별 보기',loaf:'쉬기',listen:'듣기',photo:'사진 찍기'};
  function hintWords(spot){
    if(spot.action==='shake')return '가지 흔들기';
    if(spot.action==='farm')return window.KkulOrchard?.stage(room.orchard)==='soil'?'씨앗 심기':'살펴보기';
    if(spot.kind==='npc')return world.quiet?'작게 말하기':'말 걸기';
    if(spot.action==='travel'){
      if(!KkulJourney.outdoor(place))return '나가기';
      if(spot.dest?.startsWith('house:'))return placeName(spot.dest)+' 들어가기';
      return KkulJourney.outdoor(spot.dest)?placeName(spot.dest)+' 쪽으로':'들어가기';
    }
    if(spot.action==='craft')return String(spot.id).startsWith('find-')?T.pickVerb(spot.craft):'만들기';
    if(spot.action==='decor')return place==='home'?'앉거나 옮기기':'앉기';
    return hintVerbs[spot.action]||spot.label||'살펴보기';
  }
  // What Enter would act on is shown without covering anyone: a ring on the ground under the one resident meant
  // (a small mark over a thing or a door), and the words at the foot of the picture.
  function dropHint(){
    if(!hint)return;
    hint.box.remove();hint.mark.remove();hint=null;
    const c=overlay?.querySelector('#villageScene');if(c)delete c.dataset.reach;
  }
  // A telling is heard out where the player stands: a neighbour passing by does not take the box, walking on does.
  let heardAt=null,captionUntil=0;
  function hearingOut(){
    // the line under a print is not turned a page at a time: it is given the same moment
    const n=residentId&&(window.KkulBonds?.hearing?.(residentId)||(photoInSession&&note&&performance.now()<captionUntil?-1:0))||0;
    if(!n){heardAt=null;return false;}
    if(heardAt?.n!==n)heardAt={n,x:position.x,y:position.y};
    return Math.hypot(position.x-heardAt.x,position.y-heardAt.y)<8;
  }
  function refreshHint(){
    const scene=overlay?.querySelector('.vv-figure'),c=scene?.querySelector('#villageScene');
    const busy=!c||!active||page!=='scene'||choice||joint||overlay.querySelector('.vs-field,.vv-drawer[open],.vv-invite[open]')||destination&&!steering;
    const spot=busy?null:reachTarget(hint?.spot.id);
    if(!spot){dropHint();return;}
    if(spot.kind==='npc'&&spot.id!==residentId&&KkulRhythm.notice?.place!==place&&!T.held(room)&&!hearingOut()&&world.residents.some(r=>r.id===spot.id)){
      residentId=spot.id;note='';renderScene(true);return;
    }
    const words=hintWords(spot),npc=spot.kind==='npc',key=spot.id+'/'+words;
    if(hint?.key!==key||!hint.box.isConnected){
      dropHint();
      const box=el('div','vv-soft vv-reach');box.dataset.v='reach';box.dataset.target=spot.id;if(npc)box.dataset.npc='';box.setAttribute('aria-hidden','true');box.addEventListener('click',()=>{if(hint?.box===box)interact(spot);});
      const who=npc?pronouns.get(spot.id)?.name:spot.action==='travel'?'':spot.label;
      box.append(el('kbd','','Enter'));
      if(who)box.append(el('b','',who));
      box.append(el('span','',words));
      if(spot.action==='travel')box.dataset.travel='';
      const mark=el('i',npc?'vv-ring':'vv-mark');mark.setAttribute('aria-hidden','true');
      scene.append(mark,box);hint={box,mark,key};
    }
    c.dataset.reach=spot.id;
    // A resident is marked at the feet, a thing just above it.
    Object.assign(hint,{spot,npc,x:spot.x,y:npc?spot.y:spot.action==='travel'&&!KkulJourney.outdoor(place)?spot.y-20:spot.y-(spot.tall||14),place});
    placeHint();
  }
  function placeHint(){
    if(!hint)return;
    const c=overlay?.querySelector('#villageScene');
    if(!c||hint.place!==place||page!=='scene'){dropHint();return;}
    const view=KkulJourney.camera(),r=c.getBoundingClientRect(),scale=r.width/view.width;
    // The resident may have taken a step since the target was chosen: the ring stays under the feet.
    const live=hint.npc?presentFigures().find(f=>f.id===hint.spot.id):null;
    const at=live&&Number.isFinite(live.x)?{x:live.x,y:live.y}:{x:hint.x,y:hint.y};
    const g=KkulJourney.outdoor(place)?KkulJourney.global(place,at.x,at.y):at;
    const x=(g.x-view.x)*scale,y=(g.y-view.y)*scale;
    // The words sit on the side away from what they are about, so they never cover it.
    hint.box.dataset.side=x<r.width*.5?'right':'left';
    hint.mark.hidden=x<6||x>r.width-6||y<6||y>r.height-2;
    hint.mark.style.left=Math.round(x)+'px';hint.mark.style.top=Math.round(y)+'px';
    if(hint.npc){hint.mark.style.width=Math.round(22*scale)+'px';hint.mark.style.height=Math.round(9*scale)+'px';}
  }
  // A short show over someone's head, so that picking and giving are seen and not only read: the thing just taken,
  // held up with its name, or a resident's small mark of feeling. It changes nothing but the picture.
  // A single ink pixel at the same pitch as the face. Keep the cleft open
  // and draw the lit and shaded sides explicitly, including diagonal edges.
  const popMarks={
    heart:['..ooo...ooo..','.ohhfo.offfo.','ohwhhfofffffo','ohwhffffffffo','ohfffffffffso','.offffffffso.','..offffffso..','...offffso...','....offso....','.....oso.....','......o......'],
    bang:['.ooo.','ohhfo','ohffo','offfo','offfo','.oso.','..o..','.....','.ooo.','.ofo.','.ooo.'],
    note:['.....oooo','..ooohhfo','..offffso','..ofooofo','..ofo.ofo','..ofooofo','.oofohfso','ohffoooo.','offso....','.ooo.....'],
    // A plus-shaped glint for the first time a kind is found.
    spark:['....o....','...ofo...','...ofo...','.ooofooo.','offfwfffo','.ooofooo.','...ofo...','...ofo...','....o....']};
  const popTint={
    heart:{o:'#a6535a',f:'#f58a88',h:'#ffb9a4',s:'#df6c72',w:'#fff6d9'},
    bang:{o:'#9b663d',f:'#f3be62',h:'#ffe3a2',s:'#db9447'},
    note:{o:'#506f77',f:'#8ec7bc',h:'#e3efd4',s:'#72a6a3'},
    spark:{o:'#7a5a2a',f:'#fff2a6',w:'#ffffff'}};
  function pop(who,what){
    const scene=overlay?.querySelector('.vv-figure'),c=scene?.querySelector('#villageScene');
    if(!c||!active||page!=='scene')return;
    const at=who==='player'?position:presentFigures().find(f=>f.id===who);
    if(!at||!Number.isFinite(at.x))return;
    const kind=what.item?'item':what.mark;
    // A glint may sit beside the item show for the same person, so only the same kind is replaced.
    scene.querySelectorAll('.vv-pop[data-who="'+who+'"][data-pop="'+kind+'"]').forEach(old=>old.remove());
    const box=el('div','vv-pop'),art=el('canvas','vv-pop-art');
    box.setAttribute('aria-hidden','true');box.dataset.v='pop';box.dataset.who=who;box.dataset.pop=kind;
    if(what.item){
      art.width=art.height=16;T.drawItem(art.getContext('2d'),what.item,4,4);
      box.append(art,el('span','vv-soft vv-pop-name',what.label));
    }else{
      const rows=popMarks[what.mark]||popMarks.heart,ink=popTint[what.mark]||popTint.heart;
      art.width=rows[0].length;art.height=rows.length;
      const pen=art.getContext('2d');
      rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
        if(ink[ch]){pen.fillStyle=ink[ch];pen.fillRect(x,y,1,1);}
      }));
      const dpr=window.devicePixelRatio||1;
      const pitch=Math.round(dpr*Math.max(1.3,Math.min(2,c.clientWidth/KkulJourney.camera().width)))/dpr;
      art.style.width=art.width*pitch+'px';art.style.height=art.height*pitch+'px';
      box.append(art);
    }
    const view=KkulJourney.camera(),r=c.getBoundingClientRect(),scale=r.width/view.width;
    const g=KkulJourney.outdoor(place)?KkulJourney.global(place,at.x,at.y-33):{x:at.x,y:at.y-33};
    box.style.left=Math.round(Math.max(34,Math.min(r.width-34,(g.x-view.x)*scale+(what.dx||0))))+'px';
    box.style.top=Math.round(Math.max(what.item?74:30,(g.y-view.y)*scale+(what.dy||0)))+'px';
    scene.append(box);setTimeout(()=>box.remove(),what.item?1400:1200);
  }
  function bindLandscape(c){
    c.tabIndex=0;c.removeAttribute('aria-hidden');c.setAttribute('role','group');
    c.setAttribute('aria-label',placeName()+' 산책. 방향키나 WASD로 걷기, 가까운 주민이나 문 앞에서 엔터로 말 걸기와 들어가기, 두 손가락이나 휠과 더하기 빼기 키로 확대와 축소');
    let pointer=null,dragged=false,hold=0,keys=new Set();
    const contacts=new Map();
    let pinch=null,suppress=false,wheel=0;
    let passers=[],sampledAt=-Infinity,sampledPlace='';
    function passNeighbour(area,from,next,now){
      if(area!==place)return next;
      if(area!==sampledPlace||now-sampledAt>160){
        passers=presentFigures();sampledAt=now;sampledPlace=area;
      }
      return KkulJoint.passStep(area,from,next,passers,room.placement);
    }
    function relative(x,y){const r=c.getBoundingClientRect();return {u:(x-r.left)/r.width,v:(y-r.top)/r.height};}
    function fingers(){
      const [a,b]=[...contacts.values()];
      return {...relative((a.x+b.x)/2,(a.y+b.y)/2),gap:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
    }
    function finishFinger(id){
      contacts.delete(id);
      if(pinch&&contacts.size<2){pinch=null;KkulJourney.holdLens(false);settleCamera();syncLens();}
      if(!contacts.size)suppress=false;
    }
    // Buttons, keys and the wheel move one step at a time, each step a size at which every pixel of the
    // drawing covers a whole number of screen pixels. Two fingers move freely and settle on such a size.
    function stepZoom(dir,u=.5,v=.5){
      KkulJourney.stepLens(c,dir,u,v);paintWalk(false);settleCamera();syncLens();
    }
    // The way back shows only while the view differs from the usual size.
    function syncLens(){
      const reset=c.parentElement.querySelector('.vv-lens-reset');
      if(reset)reset.hidden=!KkulJourney.outdoor(place)||KkulJourney.usualLens();
    }
    // Mouse and trackpad users get the same lens as two fingers on a phone.
    if(!c.parentElement.querySelector('.vv-lens')){
      const lens=el('div','vv-lens');lens.setAttribute('role','group');lens.setAttribute('aria-label','마을 확대와 축소');
      for(const [id,sign,label,factor] of [['zoom-in','+','확대',1.25],['zoom-out','-','축소',.8]]){
        const b=button(id,sign,()=>{stepZoom(factor>1?1:-1);c.focus({preventScroll:true});},'vv-lens-key');
        b.setAttribute('aria-label',label);lens.append(b);
      }
      c.parentElement.append(lens);
    }
    if(!c.parentElement.querySelector('.vv-lens-reset')){
      const back=button('zoom-reset','원래 크기로',()=>{
        KkulJourney.resetLens(c);paintWalk(false);settleCamera();syncLens();c.focus({preventScroll:true});
      },'vv-lens-reset');
      back.hidden=true;c.parentElement.append(back);
    }
    syncLens();
    function coord(e){
      const r=c.getBoundingClientRect(),view=KkulJourney.camera();
      return {x:(e.clientX-r.left)*view.width/r.width,y:(e.clientY-r.top)*view.height/r.height};
    }
    function clearPress(){clearTimeout(hold);hold=0;pointer=null;}
    function endSteer(){
      if(steering){stopWalking();frame=0;paintWalk();}
    }
    function drive(dx,dy,held=false){
      const length=Math.hypot(dx,dy);
      if(length<.01){endSteer();return;}
      if(!steering){
        if(joint){finishJoint();return;}
        stopWalking();engaged=null;resetAction();walked=true;
        steering={x:0,y:0,last:performance.now(),since:performance.now(),distance:0,origin:{x:worldFeet(),y:worldY()},held};
        destination={...position};paintWalk();
        moveFrame=requestAnimationFrame(step);
      }
      steering.x=dx/length;steering.y=dy/length;
    }
    function step(now){
      if(!steering||!active||page!=='scene'||document.hidden){stopWalking();return;}
      const s=steering,dt=Math.max(0,Math.min(.045,(now-s.last)/1000));s.last=now;
      // Set off gently: a brief touch before a pinch barely shifts the walker.
      const pace=85*Math.min(1,Math.max(.12,(now-s.since)/260));
      const dx=s.x*pace*dt,dy=s.y*pace*dt,oldX=worldFeet(),oldY=worldY();
      let next;
      const J=window.KkulJourney;
      if(J?.outdoor(place)){
        const band=J.locate(oldX+dx,oldY+dy),base=J.global(band.place,0,0);
        const first={x:Math.min(192,Math.max(0,oldX-base.x)),y:Math.min(256,Math.max(0,oldY-base.y))};
        next=passNeighbour(band.place,first,KkulIsland.stepRoomy(band.place,first,band.x,band.y),now);
        settleAt(base.x+next.x,base.y+next.y);
      }else{
        next=passNeighbour(place,position,KkulWorld.walkStep(place,position,position.x+dx,position.y+dy,room.placement),now);
        settleAt(next.x,next.y);
      }
      if(Math.abs(dx)>Math.abs(dy)){direction=Math.sign(dx);facing=dx<0?'left':'right';}
      else if(dy)facing=dy<0?'up':'down';
      s.distance+=Math.hypot(worldFeet()-oldX,worldY()-oldY);
      if(doorPush(s,dt,oldY))return;
      elapsed=(now-sceneEpoch)/1000;frame=reduced.matches?0:Math.floor(s.distance/5);
      if(now-hintAt>140){hintAt=now;refreshHint();}
      destination={...position};paintWalk(false);moveFrame=requestAnimationFrame(step);
    }
    c.onpointerdown=e=>{
      if(e.button!==0)return;
      // Touching the scene while bending down is a change of mind: the pick is dropped now, not when the finger lifts.
      if(picking){cancelPick();renderScene();}
      c.setPointerCapture(e.pointerId);contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(contacts.size>=2){
        e.preventDefault();suppress=true;clearPress();
        // A walk that began because the first finger rested a moment belongs to
        // this pinch. Step back onto the spot where that finger came down.
        const s=steering;
        if(s?.held&&Math.hypot(worldFeet()-s.origin.x,worldY()-s.origin.y)<18){
          const stay=place;settleAt(s.origin.x,s.origin.y);
          if(place!==stay)KkulJourney.track(place,position.x,position.y);
        }
        endSteer();
        if(contacts.size>2){if(pinch)KkulJourney.holdLens(false);pinch=null;return;}
        if(!pinch&&KkulJourney.outdoor(place)){
          const f=fingers();pinch={gap:f.gap,zoom:KkulJourney.camera().zoom,anchor:KkulJourney.worldPoint(f.u,f.v)};
          KkulJourney.holdLens(true);
        }
        return;
      }
      if(pointer||suppress)return;
      pointer={...coord(e),id:e.pointerId,at:performance.now()};dragged=false;c.setPointerCapture(e.pointerId);
      c.focus({preventScroll:true});
      hold=setTimeout(()=>{
        // While sharing an activity, resting a finger does not walk away from it.
        if(!pointer||joint)return;
        const camera=KkulJourney.camera();
        drive(pointer.x+camera.x-worldFeet(),pointer.y+camera.y-worldY(),true);
      },300);
    };
    c.onpointermove=e=>{
      if(contacts.has(e.pointerId))contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(suppress){
        if(pinch&&contacts.size>=2){const f=fingers();KkulJourney.lens(c,pinch.zoom*f.gap/pinch.gap,f.u,f.v,pinch.anchor);paintWalk(false);syncLens();}
        return;
      }
      if(pointer?.id!==e.pointerId)return;
      const q=coord(e),dx=q.x-pointer.x,dy=q.y-pointer.y;
      if(Math.hypot(dx,dy)>4){
        clearTimeout(hold);dragged=true;
        const delay=105-(performance.now()-pointer.at);
        if(delay<=0)drive(dx,dy);else hold=setTimeout(()=>{if(pointer)drive(dx,dy);},delay);
      }else if(dragged)endSteer();
    };
    c.onlostpointercapture=c.onpointercancel=e=>{
      finishFinger(e.pointerId);
      if(pointer?.id===e.pointerId){clearPress();endSteer();}
    };
    c.onpointerup=e=>{
      const blocked=suppress;finishFinger(e.pointerId);if(blocked)return;
      if(pointer?.id!==e.pointerId)return;
      const q=coord(e),tap=!dragged&&Math.hypot(q.x-pointer.x,q.y-pointer.y)<=4,moving=!!steering;
      clearPress();endSteer();if(moving)return;
      const camera=KkulJourney.camera(),absolute={x:q.x+camera.x,y:q.y+camera.y};
      const band=KkulJourney.outdoor(place)?KkulJourney.locate(absolute.x,absolute.y):{place,...absolute},y=band.y;
      if(tap&&consumeJointTap(band.place,band.x,y))return;
      if(band.place!==place){
        engaged=null;resetAction();walkTo(band.x,y,()=>{
          if(tap){const hit=nearestSpot(band.x,y);if(hit)interact(hit);}
        },band.place);return;
      }
      const hit=tap&&nearestSpot(band.x,y);
      // A tap on oneself while carrying something: put it away or put it down.
      // A resident standing right against the player does not take that tap: whoever's middle is nearer to the finger is meant.
      const onSelf=tap&&!joint&&T.held(room)&&Math.abs(band.x-position.x)<=9&&y>=position.y-27&&y<=position.y+2;
      if(onSelf&&(hit?.kind!=='npc'||Math.hypot(band.x-position.x,y-(position.y-14))<=Math.hypot(band.x-hit.x,y-(hit.y-15)))){
        stopWalking();selfChoice();return;
      }
      if(hit){interact(hit);return;}
      const arrived=()=>{c.focus({preventScroll:true});refreshHint();};arrived.plain=true;
      engaged=null;resetAction();walkTo(band.x,y,arrived);
    };
    // Arrow keys and WASD walk. The letters are read by their place on the keyboard, so a Korean layout walks too.
    const dirOf={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down'};
    const vectors={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
    function keyDrive(){let x=0,y=0;for(const key of keys){x+=vectors[key][0];y+=vectors[key][1];}drive(x,y);}
    // Walking into a door goes through it: up against a house door from outside, down against the doorstep from inside.
    let doorPlace='',doorList=[];
    function doorPush(s,dt,oldY){
      if(performance.now()<doorCool||joint){s.push=0;return false;}
      if(doorPlace!==place){doorPlace=place;doorList=site().objects.filter(o=>o.action==='travel'&&o.approach);}
      const inside=!KkulJourney.outdoor(place);
      const door=doorList.find(o=>inside?s.y>.7&&Math.abs(position.x-o.approach.x)<=16&&position.y>=o.approach.y-1
        :o.facing==='up'&&s.y<-.7&&Math.hypot(o.approach.x-position.x,o.approach.y-position.y)<=9&&Math.abs(worldY()-oldY)<.05);
      if(!door){s.push=0;return false;}
      s.push=(s.push||0)+dt;
      if(s.push<.13)return false;
      stopWalking();doorCool=performance.now()+500;resetAction();travel(door.dest,'',door.id);
      return true;
    }
    c.onwheel=e=>{
      if(!KkulJourney.outdoor(place))return;
      e.preventDefault();const anchor=relative(e.clientX,e.clientY);
      const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?300:1);
      // A trackpad sends many small moves: they add up to one step.
      wheel=Math.sign(dy)===Math.sign(wheel)?wheel+dy:dy;
      if(Math.abs(wheel)>=60){stepZoom(wheel<0?1:-1,anchor.u,anchor.v);wheel=0;}
    };
    // The scene listens for these keys wherever the focus is (see sceneKey in mount): when the map or a menu
    // closes, the walker moves at once, without a click on the picture first.
    sceneKeys={
      down(e){
        if(KkulJourney.outdoor(place)&&['+','=','-','_','0'].includes(e.key)){
          if(e.key==='0'){KkulJourney.resetLens(c);paintWalk(false);settleCamera();syncLens();return true;}
          stepZoom(['+','='].includes(e.key)?1:-1);return true;
        }
        if(e.key==='Escape'){
          if(choice){closeChoice();return true;}
          if(overlay.querySelector('.vs-field')){window.KkulSocial?.closeField();renderScene(true);return true;}
          if(cancelCheckIn())return true;
          return false;
        }
        if(e.key==='Enter'||e.key===' '||e.code==='KeyE'){
          if(e.repeat)return true;
          const typing=overlay.querySelector('.vs-field-input');
          if(typing){typing.focus({preventScroll:true});return true;}
          keys.clear();endSteer();
          // Exactly the one the prompt names, as long as it is still within reach.
          const target=reachTarget(hint?.spot.id);
          if(target)interact(target);
          return true;
        }
        const d=dirOf[e.code];if(!d)return false;
        if(!keys.has(d)){keys.add(d);keyDrive();}
        else if(!steering)keyDrive(); // still held after a door or a pause: carry on
        return true;
      },
      up(e){
        const d=dirOf[e.code];if(!d||!keys.delete(d))return false;
        if(steering&&steering.distance<.6){cancelAnimationFrame(moveFrame);step(performance.now()+18);}
        if(keys.size)keyDrive();else{endSteer();refreshHint();}
        return true;
      },
      release(){if(keys.size){keys.clear();endSteer();}}
    };
    c.onblur=()=>{if(pinch){KkulJourney.holdLens(false);settleCamera();syncLens();}pinch=null;suppress=false;contacts.clear();clearTimeout(hold);hold=0;pointer=null;if(!keys.size)endSteer();};
  }
  // Kept once the player and the resident have actually spoken. Walking up or arriving used to leave a card
  // every day ("얼굴 보러 간 날"), and the drawer filled with nothing else.
  function logVisit(id){
    const person=world.residents.find(r=>r.id===id && r.place===place);
    if(!person)return;
    window.KkulKeepsakes.add({kind:'moment',resident:id,from:'together',place,action:'visit',
      title:person.name+' 얼굴 보러 간 날',source:['visit',world.dayKey,id,place].join('/')});
  }
  // A thing picked up while walking with a resident, or right beside one, is a shared moment (once per thing and day).
  function keepPick(spot){
    try{
      let id=trail?.id||party[0]||'';
      if(!id){
        const near=presentFigures().filter(f=>f.id&&f.id!=='player'&&Number.isFinite(f.x)&&Math.hypot(f.x-position.x,f.y-position.y)<=44)
          .sort((p,q)=>Math.hypot(p.x-position.x,p.y-position.y)-Math.hypot(q.x-position.x,q.y-position.y))[0];
        if(near&&world.residents.some(r=>r.id===near.id&&r.place===place))id=near.id;
      }
      if(!id||!window.KkulKeepsakes)return;
      window.KkulKeepsakes.add({kind:'moment',resident:id,from:'together',place,action:'pick',
        title:'주운 '+(spot.label||'물건'),text:'함께 주운 물건이에요.',source:['pick',world.dayKey,id,place,spot.id].join('/')});
    }catch(_){}
  }
  // A proposal refers to a real object in the current scene. Re-read on tap:
  // another person, a harvest or a change of scene may invalidate the offer.
  function fieldOptions(id,requested=''){
    if(!active||page!=='scene'||joint)return {};
    const peer=presentFigures().find(f=>f.id===id);
    if(!peer)return {};
    const near=o=>Math.hypot(o.x-peer.x,o.y-peer.y);
    const objects=site().objects.sort((a,b)=>near(a)-near(b));
    const out={};
    const book=objects.find(o=>(o.action==='read'||o.uses?.includes('read'))&&near(o)<=150);
    if(book)out.read={id:book.id,label:book.label};
    const sky=objects.find(o=>o.action==='stars');
    if(sky&&(world.quiet||['evening','dusk'].includes(world.slot)))out.stars={id:sky.id,label:sky.label};
    const list=window.KkulCollection?.guests?.()||[];
    if(place!=='home'&&list.length<3&&!list.includes(id)&&!world.quiet&&
       !world.residents.find(r=>r.id===id)?.work&&KkulSocial.visitStatus(id)!=='leaving')
      out.invite={id:'home',label:'내 방'};
    if(place==='garden'&&!world.quiet){
      // Keep loose petals, dried bookmarks and seasonal fruit out of a flower's name.
      const beds=[...T.wild(place,world).filter(o=>!gathered.has(o.id)),
        ...objects.filter(o=>o.plot!==undefined).map(o=>({...o,kind:o.craft}))];
      const candidates=beds.filter(o=>T.group(o.kind)==='flower'&&!['petal','press'].includes(o.kind))
        .sort((a,b)=>near(a)-near(b));
      const named=requested&&candidates.find(o=>requested.includes(T.label(o.kind))||o.id===requested);
      const plant=named||candidates[0]||objects.find(o=>o.id==='find-mint');
      if(plant){
        const kind=plant.craft||plant.kind;
        out.water={id:plant.id,label:'화단',plant:T.label(kind),kind,x:plant.x,y:plant.y};
      }
    }
    return out;
  }
  function takeFieldOffer(id,kind,target){
    const choice=fieldOptions(id,target)[kind];
    if(!choice||target&&choice.id!==target){settle('지금은 그 자리가 달라졌어요.');return;}
    if(kind==='invite'){
      if(!KkulCollection.inviteGuest(id)){settle(window.KkulTiffs?.apartNote?.(id,KkulCollection.guests())||'지금은 초대할 수 없어요.');return;}
      if(trail?.id===id)endWalk();
      settle(pronouns.get(id).name+' 초대! 내 방으로 오는 중');return;
    }
    if(kind==='water'){
      const {x,y,plant}=choice;
      startJoint('water',false,null,{objectId:choice.id,focus:{x,y},spot:{x,y:y+9},label:plant});
      return;
    }
    const o=site().objects.find(o=>o.id===choice.id);
    if(!o)return;
    if(o.thing){usePlaced(o,o.thing,kind,id);return;}
    touched=o.id;
    startJoint(kind,false,null,{spot:o.approach||KkulWorld.walkPoint(place,o.x,o.y+8),objectId:o.id,label:o.label});
  }
  // A private conversation can refer to a shared day. No DM text, location trail
  // or unaccepted plan is used, and deleting the memory removes this callback.
  function sharedLine(id){
    const k=window.KkulKeepsakes;
    if(!pronouns.has(id)||!k?.policy().keepsakes)return '';
    const now=new Date(),events=k.items(id).filter(m=>new Date(m.at).toDateString()===now.toDateString());
    const gifts=T.keptBy(readRoom(),id);
    for(const e of events){
      if(e.kind==='gift'&&e.from==='me'){
        const gift=gifts.find(r=>e.source==='gift/'+r.id+'/'+id);
        if(!gift)continue;
        if(window.KkulOrchard?.isFood(gift.kind))return KkulOrchard.night(id,gift.kind,true);
        const picture=gift.kind==='print'&&k.sharedMoment(gift.photoId,id);
        if(picture&&picture.image)return '네가 준 액자에 우리 둘이 있네. '+(picture.place==='garden'?'꽃밭에서 찍은 거.':'볼 때마다 웃음 나.');
        if(T.group(gift.kind)==='flower')return '오늘 네가 준 '+T.label(gift.kind)+', 내 방에 잘 뒀어.';
      }
      if(e.from!=='together')continue;
      if(e.kind==='photo'&&e.image)return e.place==='garden'?'아까 꽃밭에서 같이 찍은 사진, 참 좋더라.':'오늘 같이 사진 찍길 잘했어.';
      if(e.kind!=='moment')continue;
      if(e.source?.startsWith('taste/')&&window.KkulOrchard?.isFood(e.source.split('/')[1]))return KkulOrchard.night(id,e.source.split('/')[1],false);
      const words={water:'아까 같이 물 준 화단 생각나. 잎에 물방울이 조그맣게 맺혔겠지.',read:'아까 우리 같이 책 넘기던 소리가 아직 귀에 남아.',
        walk:['lake','shore'].includes(e.place)?'아까 물가에서 같이 걸었지. 찰랑찰랑.':'오늘 너랑 나란히 걸어서 좋았어.',
        tea:'같이 마신 차 덕에 손끝까지 따뜻했어.',stars:'나란히 올려다본 밤하늘이 생각나.'};
      if(words[e.action])return words[e.action];
    }
    return '';
  }
  // Can the world do what a resident was just asked to do here? Answers the talk layer.
  function proposal(kind,hint){
    if(!active||page!=='scene'||joint)return {ok:false,reason:'busy'};
    const where=o=>o.approach||o,gap=o=>Math.hypot(where(o).x-position.x,where(o).y-position.y),objects=site().objects;
    // Late at night the scene offers only sitting and keeping quiet.
    if(world.quiet&&kind!=='sit')return {ok:false,reason:'quiet'};
    if(kind==='walk')return KkulJourney.outdoor(place)||place==='home'||place.startsWith('house:')?{ok:true}:{ok:false,reason:'indoor'};
    if(kind==='sit'){
      const seats=objects.filter(o=>o.seats?.length&&gap(o)<=170).sort((a,b)=>gap(a)-gap(b));
      const benches=seats.filter(o=>/벤치/.test(o.label||'')),hit=(hint==='bench'&&benches.length?benches:seats)[0];
      // Nothing to sit on in reach: sitting where you stand is still offered by the scene.
      return hit?{ok:true,id:hit.id,label:hit.label,exact:hint!=='bench'||benches.length>0}:{ok:true,exact:hint!=='bench'};
    }
    if(kind==='tea'){
      const cup=objects.filter(o=>o.action==='tea'&&gap(o)<=170).sort((a,b)=>gap(a)-gap(b))[0];
      return cup?{ok:true,id:cup.id,label:cup.label}:place==='cafe-room'||place.startsWith('house:')?{ok:true}:{ok:false,reason:'no-tea'};
    }
    return {ok:true};
  }
  // The action tray may outlive a walk, an encounter and its last line.
  // Keep its caption current without replacing the canvas or focus.
  let presence=null;
  const humAt=new Map();
  function refreshPresence(){
    if(!presence||presence.id!==residentId||!presence.line.isConnected||joint||note||action!=='idle')return;
    const t=performance.now();
    if(t<presence.next)return;
    presence.next=t+240;
    const live=window.KkulSocial?.state(residentId);
    if(!live||live.place!==place)return;
    const friend=live.partner&&pronouns.get(live.partner);
    const chatting=friend&&live.talking;
    // A resident who hums or is amused lets a small note float up now and then.
    if(['sing','laugh'].includes(live.gesture)&&!world.quiet&&!reduced.matches&&t-(humAt.get(residentId)||-1e9)>9000){
      humAt.set(residentId,t);pop(residentId,{mark:'note'});
    }
    const label=chatting?nameWith(presence.name,'과','와')+' '+friend.name:presence.name;
    const words=chatting?'마주 보고 이야기를 나눠요.':live.activity;
    if(presence.label.textContent!==label)presence.label.textContent=label;
    if(words&&presence.line.textContent!==words)presence.line.textContent=words;
  }
  function whoIsHere() {
    const person = selected();
    if (action !== 'idle' && note) return note;
    if(trail&&action==='walk'&&(!person||person.id===trail.id))return pair(pronouns.get(trail.id).name)+' 걷는 중이에요.';
    // What the resident is doing on the scene right now comes first; the day's plan only fills in when nobody is drawn.
    if (person) {const live=window.KkulSocial?.state(person.id);return live?.place===place&&live.activity||person.activity;}
    if (place.startsWith('house:')) {
      const owner = world.residents.find(r => r.id === place.slice(6));
      if (owner) return owner.name + '의 쪽지. “' + placeName(owner.place) + '에 잠깐 다녀올게.”';
    }
    if (world.event && world.event.place === place) return world.event.text;
    if(place==='home')return room.lamp==='off'?'스탠드가 꺼져 있어요.':'스탠드 아래에 '+lampNames[room.lamp]+'이 고여 있어요.';
    if(place==='cafe-room')return '창가에 초록 의자 두 개가 나란히 있어요.';
    // The garden says what is in bloom today, as scenery: no task, and nothing at night.
    if(place==='garden'&&!world.quiet){
      const open=T.wild(place,world).filter(bloom=>!gathered.has(bloom.id));
      if(open.length)return nameWith(T.label(open[0].kind),'이','가')+' 풀밭과 꽃자리에 '+(open.length>1?'몇 송이':'한 송이')+' 피어 있어요.';
    }
    return sitting[place] || '창문 틈으로 바람이 조금 들어와요.';
  }
  function header(back, backWords, other, otherWords) {
    const h = el('header', 'vv-bar');
    h.append(button('back', backWords, back, 'vv-back'), button('top', otherWords, other, 'vv-top'));
    // Large text makes the sticky bar tall; anything scrolled or focused into view must stop below it.
    if(window.ResizeObserver)new ResizeObserver(()=>overlay?.style.setProperty('--vv-bar',h.offsetHeight+'px')).observe(h);
    return h;
  }
  function line(text) {
    const p = el('p','vv-note',text);
    p.setAttribute('role','status');
    return p;
  }
  function subpage(id, heading, trigger) {
    KkulRhythm.dismiss();
    window.KkulSocial?.closeField(true);
    returnControl = trigger;
    page = id; stopWalking();stopClock();
    const atBedside=overlay.dataset.bedside&&id===overlay.dataset.bedside;
    overlay.replaceChildren(header(atBedside?cfg.enterHome:()=>returnScene(trigger),atBedside?'끝내기':'풍경으로',() => rest(),'오늘은 이만'), title(heading));
    const panel = el('div','vv-panel');
    overlay.append(panel); overlay.scrollTop = 0;
    overlay.querySelector('h2').focus({preventScroll:true});
    return panel;
  }
  function album(tab,photoId='') {
    KkulRhythm.dismiss();
    window.KkulSocial?.closeField(true);
    returnControl='album'; page='album'; stopWalking();stopClock();
    const panel=el('div','vv-album');
    overlay.replaceChildren(panel); overlay.scrollTop=0;
    albumView=window.KkulKeepsakes.open(panel, tab, () => {albumView=null;returnScene('album');},{photoId,frame:framePhoto});
    panel.querySelector('h2')?.focus({preventScroll:true});
  }
  function framePhoto(id){
      room=readRoom();
      if(room.things?.some(r=>r.photoId===id))return '이 사진은 이미 액자에 들어 있어요.';
      if(!window.KkulKeepsakes.items().some(m=>m.id===id&&m.kind==='photo'&&m.from==='together'&&m.image))return '사진을 찾을 수 없어요.';
      const before=new Set(room.found||[]);
      T.stow(room);T.pick(room,{kind:'print',place,photoId:id},world.dayKey);const page=pageSince(before);saveRoom();return '액자를 손에 들었어요. 내 방에 놓을 수 있어요.'+page;
  }
  function returnScene(id) {
    if(photoInSession&&photoKey&&!window.KkulKeepsakes?.items().some(m=>m.id===photoKey&&m.image)){
      photoInSession=photoKey=mediaCaption='';
    }
    world=getWorld();
    if (!here().some(r=>r.id===residentId) && (residentId || (here().length && action==='idle'))) {
      residentId=companion()||here()[0]?.id || ''; action=trail?'walk':'idle'; note=''; mediaCaption=''; photoInSession='';
    }
    page = 'scene'; renderScene(); startClock(); focusControl(id);
  }
  function addMoment(kind, heading, words, image) {
    const person = selected();
    if (!person) return null;
    return window.KkulKeepsakes.add({kind,resident:person.id,participants:party,title:heading,text:words,
      from:'together',place,action,image,source:kind==='moment' ? [world.dayKey,place,person.id,action].join('/') : ''});
  }
  function memoryOnce(kind, heading, text) {
    const moment = [place,residentId,action].join('/');
    if (!rememberedMoments.has(moment) && addMoment(kind, heading, text)) rememberedMoments.add(moment);
  }
  function souvenirPhoto(){
    const print=canvasFor(''),actors=overlay.querySelector('#villageScene');
    const ground=actors?.previousElementSibling;
    if(actors && ground && KkulJourney.outdoor(place)){
      art(actors);
      const view=KkulJourney.camera(),localLeft=view.x-KkulJourney.origin(place),localTop=view.y-KkulJourney.global(place,0,0).y;
      const ids=party.length>1?party:[residentId];
      const feet=[position,...presentFigures().filter(f=>ids.includes(f.id))];
      const left=Math.min(...feet.map(p=>p.x))-17-localLeft,right=Math.max(...feet.map(p=>p.x))+17-localLeft;
      const top=Math.min(...feet.map(p=>p.y))-33-localTop,bottom=Math.max(...feet.map(p=>p.y))+3-localTop;
      const width=Math.min(view.width,view.height*print.width/print.height,
        Math.max(98,right-left+28,(bottom-top+18)*print.width/print.height));
      const height=width*print.height/print.width;
      // Take a landscape print of this path and its residents, using the same
      // foreground masks as the walking view. Older saved prints keep their dimensions.
      if(feet.length===ids.length+1 && left>=0 && top>=0 && right<=view.width && bottom<=view.height && right-left<=width && bottom-top<=height){
        const x=Math.max(0,Math.min(view.width-width,(left+right-width)/2));
        const y=Math.max(0,Math.min(view.height-height,(top+bottom-height)/2));
        const brush=print.getContext('2d');brush.imageSmoothingEnabled=false;
        for(const layer of [ground,actors]){
          const scale=layer.width/view.width;
          const cropTop=(layer.height-view.height*scale)/2;
          brush.drawImage(layer,x*scale,y*scale+cropTop,width*scale,height*scale,0,0,print.width,print.height);
        }
        return print.toDataURL('image/png');
      }
    }
    art(print);return print.toDataURL('image/png');
  }
  function clearJoint(){
    if(!joint)return;
    const completed=joint;
    joint=null;cancelAnimationFrame(jointFrame);jointFrame=0;clearTimeout(completed.linger);
    if(afterJoint){
      const next=afterJoint;afterJoint='';
      setTimeout(()=>{if(active&&page==='scene'&&!joint&&selected())actWithResident(next);},120);
    }
    for(const guest of completed.people.slice(1)){
      if(guest.id===companion()&&place===completed.place){
        trail=KkulJourney.makeTrail(guest.id,place,guest,position,room.placement);
        window.KkulSocial?.hold(guest.id,completed.place,guest);
      }else window.KkulSocial?.release(guest.id,completed.place,guest);
    }
    engaged=null;touched='';
  }
  // Narration longer than the box holds is turned a page at a time (계속 듣기), as a neighbour's own telling is.
  function turnPages(told,id){
    return told&&id&&id===residentId&&window.KkulBonds?.read?window.KkulBonds.read(id,'',told):told||'';
  }
  // What was just done together is also a page on the shelf (village-skills.js): the scene says so when it is over.
  // When another thing follows at once (a photo straight from the seat) it is kept without a word, for the next time.
  function practised(session,queued){
    if(!session.cheered)return '';
    const ids=session.people.slice(1).map(g=>g.id);
    const told=window.KkulSkills?.practice?.(session.kind,ids,world,queued)||'';
    if(queued||!told)return '';
    // after a photo the print takes the place of the neighbour's box, and the words go under the print in one piece
    if(session.kind==='photo'){captionUntil=performance.now()+12000;return told;}
    if(!ids.includes(residentId)&&here().some(r=>r.id===ids[0]))residentId=ids[0];
    return turnPages(told,residentId);
  }
  // One small thing on the way to bed in the player's own room (village-skills.js), added to what the scene says.
  function bedStep(kind){
    const told=place==='home'&&window.KkulSkills?.atHome?.(kind,world)||'';
    return told?' '+told:'';
  }
  function finishJoint(automatic=false){
    if(!joint)return false;
    if(joint.phase!=='leave'&&joint.phase!=='separate'){
      clearTimeout(joint.linger);joint.keepPrint=automatic===true&&joint.kind==='photo';
      joint.finish();
      note=joint.kind==='sit'&&joint.committed?'그 자리에서 천천히 일어나요.':'잠깐 발을 멈춰요.';
      renderScene(joint.kind==='gift');animateJoint(joint);
    }
    return true;
  }
  // During a shared walk: the nearest resident, other than the companion, who stands within talking reach.
  // Whoever is already offered stays offered a little farther out, so the link does not flicker at the edge.
  function besideWalk(){
    if(!trail||joint||!active||page!=='scene'||!world)return null;
    const gap=f=>Math.hypot(f.x-position.x,f.y-position.y);
    return presentFigures().filter(f=>f.id&&f.id!=='player'&&f.id!==trail.id&&Number.isFinite(f.x)&&
      world.residents.some(r=>r.id===f.id&&r.place===place)&&gap(f)<=(f.id===besideShown?50:40))
      .sort((a,b)=>gap(a)-gap(b))[0]||null;
  }
  function consumeJointTap(targetPlace,x,y){
    if(finishJoint())return true;
    if(!trail||place!==targetPlace)return false;
    // A tap that lands on another resident is a visit to them, even when the companion stands close by.
    const hit=nearestSpot(x,y);
    if(hit?.kind==='npc'&&hit.id!==trail.id)return false;
    const friend=presentFigures().find(f=>f.id===trail.id);
    if(friend&&Math.hypot(x-friend.x,y-(friend.y-14))<=15){
      // Tapping the companion turns back to them. The walk ends with its own button, never by a tap that
      // happened to land where they stand.
      if(residentId!==trail.id||note||touched){residentId=trail.id;note='';touched='';renderScene();}
      return true;
    }
    return false;
  }
  function animateJoint(session){
    cancelAnimationFrame(jointFrame);
    let previous=performance.now();
    function step(now){
      if(session!==joint||!active)return;
      const dt=(now-previous)/1000;previous=now;
      if(page==='scene'&&!document.hidden){
        const event=session.tick(dt,reduced.matches);
        for(const guest of session.people.slice(1)){
          const activity=session.phase==='hold'?jointActivities[session.kind]:
            session.phase==='approach'?'몇 걸음 다가가는 중이에요':session.phase==='face'?'옆자리를 잡고 있어요':
            session.phase==='leave'||session.phase==='separate'?'자리에서 천천히 일어나요':'함께 자리를 잡고 있어요';
          window.KkulSocial?.moveHeld?.(guest.id,session.place,guest,activity);
        }
        const moved=position.x!==session.player.x||position.y!==session.player.y;
        position={x:session.player.x,y:session.player.y};
        facing=session.player.facing;direction=facing==='left'?-1:facing==='right'?1:direction;
        if(moved)KkulJourney.track(place,position.x,position.y);
        if(event==='done'){
          const queued=!!afterJoint;
          clearJoint();action=trail?'walk':'idle';note=session.after||practised(session,queued);party=[];
          if(!session.keepPrint){mediaCaption='';photoInSession='';}
          renderScene(session.kind==='gift');startClock();return;
        }
        if(event==='commit'){
          jointFrame=0;
          if(session.only==='peer'){seatAlone(session);return;}
          if(session.kind==='walk'){
            const friend=session.peer;
            clearJoint();releaseCompanion();
            if(friend){
              parted=null;residentId=friend.id;
              trail=KkulJourney.makeTrail(friend.id,place,friend,position,room.placement);
              window.KkulSocial?.hold(friend.id,place,friend);world=getWorld();
            }
          }
          perform(session.kind,true,true);
          if(joint===session&&session.phase==='hold'&&!session.cheered&&session.people.length>1){
            session.cheered=true;window.KkulToday?.mark('together');window.KkulSfx?.play('done');
            for(const guest of session.people.slice(1))window.KkulBonds?.mark(guest.id,'together');
            if(!world.quiet&&!reduced.matches&&['sit','tea','read','picnic','stars','listen','loaf','eat'].includes(session.kind))
              for(const guest of session.people.slice(1))pop(guest.id,{mark:'heart'});
          }
          if(joint===session&&session.phase==='hold'&&['read','tea','sit','walk','water','stars'].includes(session.kind)){
            const item=site().objects.find(o=>o.id===session.objectId);
            for(const guest of session.people.slice(1))KkulSocial.recordActivity(guest.id,session.place,session.kind,
              jointActivities[session.kind],item?.label||session.seatLabel);
          }
          if(joint===session&&session.phase==='hold'&&['photo','wave','gift','water'].includes(session.kind)){
            session.linger=setTimeout(()=>{
              if(joint===session&&page==='scene'&&session.phase==='hold')finishJoint(true);
            },session.kind==='photo'?1800:session.kind==='water'?4900:1100);
            if(session.kind==='gift')jointFrame=requestAnimationFrame(step);
          }
          return;
        }
        paintWalk();
      }
      jointFrame=requestAnimationFrame(step);
    }
    jointFrame=requestAnimationFrame(step);
  }
  // Sitting goes to a real seat (a bench, a stump, a terrace chair), a cup to the front of
  // a table or cart, a photo to a view. Nothing suitable close by: the old floor spot.
  const scenicActions=new Set(['stars','fish','loaf','rain']);
  // Small exchanges while something is shared: a page turns, one looks over at the other, a sip, a pause.
  // Each beat belongs to one of the two and the gaps between them vary, so the two never move in step.
  // Late at night there are only pauses and slow breaths.
  const beatKinds={read:['turn','peek','pause','turn','point','pause'],sit:['look','pause','breathe','pause','look','pause'],
    tea:['sip','pause','sip','look','pause'],loaf:['breathe','pause','look','pause'],stars:['point','pause','look','pause'],
    fish:['pause','look','pause','breathe'],rain:['pause','look','pause','breathe']};
  const beatWords={
    turn:()=>'책장을 한 장 넘겨요.',
    peek:(n,mine)=>mine?'옆 쪽 그림을 슬쩍 넘겨다봐요.':nameWith(n,'이','가')+' 고개를 기울여 같은 쪽을 들여다봐요.',
    point:(n,mine,kind)=>kind==='stars'?(mine?'하늘 한쪽을 가리켜 보여요.':nameWith(n,'이','가')+' 하늘 한쪽을 가리켜요.'):mine?'마음에 든 줄을 손끝으로 짚어요.':nameWith(n,'이','가')+' 그림 한쪽을 톡 짚어요.',
    sip:(n,mine)=>mine?'찻잔을 들어 한 모금 마셔요.':nameWith(n,'이','가')+' 한 모금 마시고 잔을 내려놓아요.',
    look:(n,mine)=>mine?n+' 쪽을 한 번 봐요.':nameWith(n,'이','가')+' 이쪽을 한 번 봐요.',
    breathe:(n,mine)=>mine?'숨이 천천히 길어져요.':nameWith(n,'이','가')+' 길게 숨을 내쉬어요.'
  };
  function jointBeat(session){
    const list=beatKinds[session.kind],now=Date.now();
    if(!list||!session.peer||reduced.matches)return;
    if(session.beats===undefined){session.beats=true;session.beatAt=now+1100+Math.random()*1000;session.beatIndex=0;return;}
    if(now<session.beatAt)return;
    const reacting=session.afterPage;
    let name=reacting?'peek':list[session.beatIndex++%list.length];
    if(world.quiet&&!['pause','breathe'].includes(name))name='pause';
    const readers=['me',...session.people.slice(1).map(p=>p.id)];
    const who=reacting?readers[(readers.indexOf(reacting.who)+1)%readers.length]:readers[(session.beatIndex||0)%readers.length];
    const mine=who==='me';
    session.beat={name,who,at:now,until:now+(name==='pause'?1500:1700)};
    session.afterPage=name==='turn'?{who:session.beat.who}:null;
    session.beatAt=now+(session.afterPage?1000:2500+Math.random()*2800);
    // Every other beat is also told in words; a pause leaves the last line standing.
    const words=name!=='pause'&&(session.beatIndex%2===0||name==='turn')&&beatWords[name]?.(pronouns.get(mine?session.peer.id:who)?.name||'',mine,session.kind);
    const line=words&&overlay.querySelector('.vv-presence .vv-note');
    if(line&&!overlay.querySelector('.vs-field')){note=words;line.textContent=words;}
  }
  // The resident who was asked to sit somewhere is seated now. The player was never part of it and walks on freely;
  // the resident stays there a while and then goes back to its own day.
  function seatAlone(session){
    const guest=session.peer,name=pronouns.get(guest.id).name,label=session.seatLabel||'자리';
    joint=null;cancelAnimationFrame(jointFrame);jointFrame=0;
    if(trail?.id===guest.id)trail=null;
    window.KkulSocial?.settle?.(guest.id,session.place,{x:guest.x,y:guest.y,facing:guest.facing,label},session.seat?.approach);
    engaged=null;touched='';residentId=guest.id;action=trail?'walk':'idle';
    note=nameWith(name,'이','가')+' '+label+'에 앉았어요.';
    window.KkulTurn?.note?.(guest.id,'field','event',label+'에 앉아 보라고 했잖아');
    renderScene();startClock();
  }
  function seatLabel(o){
    const kind=o.seatKind||o.kind;
    return o.tone&&T.seatNames[kind]?T.toneName[o.tone]+' '+T.seatNames[kind]:o.label||T.seatNames[kind]||'자리';
  }
  // Sitting on the seat that was named: the resident alone, the player alone, or both, each on a real free place.
  function sitOn(id,target,who){
    const figures=presentFigures(),guest=figures.find(f=>f.id===id),from=who==='resident'&&guest||position;
    const taken=p=>figures.some(f=>f.id!==id&&Math.hypot(f.x-p.x,f.y-p.y)<9);
    const open=s=>(s.pair?.length?s.pair:[s]).filter(p=>!taken(p)).length,near=(a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y);
    const need=who==='both'?2:1,label=seatLabel(target);
    touched=target.id;lastSeat=target.id;
    if(who==='me')residentId='';
    // The tea room's two armchairs already seat a pair side by side.
    if(target.companionSeat&&who!=='resident'){startJoint('sit',target);return;}
    // Only the places nobody is on are handed over, so nobody is seated on top of someone who is already there.
    const freeOf=s=>({...s,pair:(s.pair?.length?s.pair:[{x:s.x,y:s.y}]).filter(p=>!taken(p))});
    const seat=target.seats.filter(s=>open(s)>=need).sort(near)[0];
    if(seat){startJoint('sit',target.companionSeat?false:target,undefined,{seat:freeOf(seat),label,...(who==='resident'?{only:'peer'}:{})});return;}
    const singles=target.seats.filter(s=>open(s)>=1).sort(near);
    if(need===2&&singles.length>=2){startJoint('sit',target,undefined,{seat:freeOf(singles[0]),mate:freeOf(singles[1]),label});return;}
    note=label+'에는 지금 자리가 없어요.';renderScene();
  }
  // What a sentence asks of the things that are really here. The words give the intent and the target; whether the
  // seat exists, is free and holds enough, and whether the flower is really owned, is answered from the scene.
  let pendingAsk=null,lastWho='';
  function ask(text,id,read){
    if(!active||page!=='scene'||!world||joint)return null;
    let intent=T.parse(text,{resident:id}),only=null;
    if(!intent)return null;
    // A model read the sentence as a proposal to sit although no sitting word was found: the seat it names still counts.
    if(intent.referenceOnly){pendingAsk=null;return null;}
    if(read==='sit'&&!intent.act&&!intent.remark&&intent.speechAct!=='question'&&
      (intent.target.kind||tappedSeat)&&/(?:해\s*줘|할래|하자|부탁|자리\s*잡)/.test(text))intent={...intent,act:'sit',request:true};
    const t=intent.target,open=pendingAsk&&pendingAsk.id===id&&pendingAsk.place===place&&Date.now()-pendingAsk.at<90000?pendingAsk:null;
    // "왼쪽", "분수 곁": the short answer to "어느 쪽?" carries on the request that was left open, among the seats that were named.
    if(open&&!intent.act&&!intent.remark){
      const told=open.options.filter(o=>String(o.label||'').split(' ').some(w=>w.length>=2&&!Object.values(T.seatNames).includes(w)&&text.includes(w)));
      // "눈꽃송이": the short answer to "어느 걸 주려는 거야?" is the thing with that name, if it is still in the pocket.
      if(open.intent.act==='give'){
        pendingAsk=null;
        return told.length===1&&readRoom().bag.includes(told[0].id)?{kind:'give',ok:true,item:told[0].id,label:told[0].label,from:'pocket'}:null;
      }
      const near=/가까운|이쪽|여기/.test(text)?[open.options[0]]:/먼|저쪽|저기/.test(text)?[open.options.at(-1)]:[];
      const pick=told.length===1?told:near;
      if(pick.length===1||t.side||t.tone||t.words.length){
        only=pick.length===1?pick.map(o=>o.id):open.options.map(o=>o.id);
        intent={...open.intent,request:true,not:null,target:pick.length===1?{...open.intent.target,tone:'',words:[],side:''}:
          {...open.intent.target,...Object.fromEntries(Object.entries(t).filter(([,v])=>Array.isArray(v)?v.length:v))}};
      }
    }
    // A remark about something that is really here ("이 초록 의자 예쁘다") is answered as the thing it is.
    if(!intent.request&&intent.remark&&(!intent.resident||intent.resident===id)){pendingAsk=null;return remarkOn(intent,id);}
    if(!intent.request||intent.resident&&intent.resident!==id)return null;
    const answer=intent.act==='sit'?askSeat(intent,id,only):intent.act==='give'||intent.act==='show'?askThing(intent,id):null;
    pendingAsk=answer?.ambiguous?{id,place,intent,options:answer.ambiguous,at:Date.now()}:null;
    return answer;
  }
  function remarkOn(intent,id){
    const t=intent.target,gap=x=>Math.hypot(x.x-position.x,x.y-position.y);
    if(t.kind){
      const seats=T.seating(site().objects,presentFigures()).filter(x=>gap(x)<=170).map(x=>({...x,where:x.object.where||[],name:seatLabel(x.object)}));
      const r=T.resolve({...intent,not:null},seats,seatRefs(id,1));
      const seat=r.thing||r.ambiguous?.find(x=>x.sitters.includes(id));
      if(seat)seatTopic={id:seat.id,place,peer:id,at:Date.now()};
      return seat?{kind:'remark',what:'seat',label:seat.name,mine:seat.sitters.includes(id)}:null;
    }
    if(t.group){
      room=readRoom();
      const inHand=T.held(room);
      if(inHand&&T.matchesItem(inHand.kind,t)){
        const seen=T.reaction(id,inHand.kind,'show',inHand);
        shown={id,kind:inHand.kind,label:T.label(inHand.kind),at:Date.now()};
        return {kind:'remark',what:'held',label:shown.label,line:seen.text,gesture:seen.gesture};
      }
      const put=T.placedAt(room,place).find(x=>T.matchesItem(x.kind,t));
      if(put)return {kind:'remark',what:'placed',label:T.label(put.kind),line:T.reaction(id,put.kind,'home').text};
    }
    return null;
  }
  function askSeat(intent,id,only){
    const t=intent.target,gap=s=>Math.hypot(s.x-position.x,s.y-position.y);
    const seats=T.seating(site().objects,presentFigures()).filter(s=>gap(s)<=170&&(!only||only.includes(s.id)))
      .map(s=>({...s,where:s.object.where||[],name:seatLabel(s.object)}));
    // A correction ("이 의자 말고 저 의자") keeps whoever was asked to sit the first time.
    const previous=lastWho&&lastWho.id===id&&lastWho.place===place&&Date.now()-lastWho.at<90000?lastWho.actor:'';
    const who=intent.corrects&&previous?previous:intent.actor==='resident'?'resident':intent.actor==='me'?'me':'both',need=who==='both'?2:1;
    lastWho={id,place,actor:who,at:Date.now()};
    // The one who is asked may already be on a seat: it does not block itself, but it does block me.
    for(const s of seats)if(who!=='me'&&s.sitters.includes(id)){s.free++;s.sitters=s.sitters.filter(x=>x!==id);s.mine=true;}
    const others=except=>seats.filter(s=>s.id!==except?.id&&s.free>=need).sort((a,b)=>gap(a)-gap(b)).map(s=>({id:s.id,label:s.name}));
    if(t.beside&&!t.kind){
      const near=seats.filter(s=>s.free>=2&&gap(s)<=48).sort((a,b)=>gap(a)-gap(b))[0];
      return {kind:'sit',ok:true,who:'both',beside:true,id:near?.id||'',label:near?.name||''};
    }
    if(!seats.length&&!t.kind&&!t.tone&&!t.words.length&&!intent.not)return null;
    const r=only?.length===1&&seats.length===1?{thing:seats[0]}:T.resolve(intent,seats,seatRefs(id,need));
    const wanted=[t.toneWord||(t.tone?T.toneName[t.tone]:''),t.words[0]?t.words[0]+' 쪽':'',T.seatNames[t.kind]||'자리'].filter(Boolean).join(' ');
    if(!r.thing&&!r.ambiguous&&!r.missing)return null;
    if(r.onlyOne)return {kind:'sit',ok:false,onlyOne:true,wanted:T.seatNames[t.kind]||'자리',label:r.only?.name||'',who,others:[]};
    if(r.missing)return {kind:'sit',ok:false,missing:true,wanted,who,others:others(null)};
    const seat=r.thing;
    if(r.ambiguous){
      const near=r.ambiguous.slice().sort((a,b)=>gap(a)-gap(b));
      const two=near.slice(0,2),same=two[0].name===two[1].name;
      return {kind:'sit',ok:false,who,ambiguous:two.map(s=>({id:s.id,label:same?(s.x<(two[0].x+two[1].x)/2?'왼쪽 ':'오른쪽 ')+s.name:s.name}))};
    }
    seatTopic={id:seat.id,place,peer:id,at:Date.now()};if(intent.not)tappedSeat=null;
    if(who==='resident'&&seat.mine)return {kind:'sit',ok:false,already:true,label:seat.name};
    if(seat.free<need){
      const by=seat.sitters.map(x=>x===id?'내':pronouns.get(x)?.name).filter(Boolean);
      return {kind:'sit',ok:false,who,id:seat.id,label:seat.name,...(seat.capacity<need?{small:true}:{full:true,by}),others:others(seat)};
    }
    lastSeat=seat.id;
    return {kind:'sit',ok:true,who,id:seat.id,label:seat.name};
  }
  function askThing(intent,id){
    room=readRoom();
    const inHand=T.held(room),g=intent.target.group,fits=k=>T.matchesItem(k,intent.target);
    if(intent.act==='show'){
      if(!inHand||!fits(inHand.kind))return {kind:'show',ok:false,wanted:g};
      const seen=T.reaction(id,inHand.kind,'show',inHand);
      shown={id,kind:inHand.kind,label:T.label(inHand.kind),at:Date.now()};
      return {kind:'show',ok:true,line:seen.text,gesture:seen.gesture,label:shown.label};
    }
    if(inHand&&fits(inHand.kind))return {kind:'give',ok:true,item:inHand.kind,label:T.label(inHand.kind),from:'hand'};
    const pocketed=[...new Set(room.bag.filter(fits))];
    if(!pocketed.length)return {kind:'give',ok:false,none:true,wanted:g};
    if(pocketed.length>1)return {kind:'give',ok:false,ambiguous:pocketed.map(k=>({id:k,label:T.label(k)}))};
    return {kind:'give',ok:true,item:pocketed[0],label:T.label(pocketed[0]),from:'pocket'};
  }
  // What the talk layer may know about things: what is in the hand, what was just shown, what this resident keeps.
  function thingsContext(id){
    const r=readRoom(),inHand=T.held(r),kept=id?T.keptBy(r,id):[];
    const selected=touchedThing?.place===place&&Date.now()-touchedThing.at<120000?T.byId(r,touchedThing.id):null;
    const actual=id&&window.KkulSocial?.state?.(id),using=joint?.id===id&&joint?.committed&&joint.usedThing?
      {label:joint.seatLabel,action:joint.kind}:actual?.using||null;
    // What is in view within reach of the player, so a remark about a thing that is really there (a book the resident is
    // reading, a bench) is never answered as if it were missing.
    let view=[];
    try{if(active&&page==='scene')view=site().objects.filter(o=>o.label&&Math.hypot((o.approach||o).x-position.x,(o.approach||o).y-position.y)<=170).map(o=>o.label).slice(0,24);}catch(_){view=[];}
    return {view,held:inHand?{kind:inHand.kind,label:T.label(inHand.kind),group:T.group(inHand.kind)}:null,
      selected:selected?.at===place?{kind:selected.kind,label:T.label(selected.kind)}:null,
      using,
      shown:shown&&Date.now()-shown.at<10*60000&&(!id||shown.id===id)?{kind:shown.kind,label:shown.label}:null,
      kept:kept.map((x,i)=>({id:x.id,kind:x.kind,label:T.label(x.kind),day:x.day||'',location:i<kept.length-3?'drawer':'shelf'})),
      placed:T.placedAt(r,'home').map(x=>({kind:x.kind,label:T.label(x.kind)}))};
  }
  // A resident now and then walks over to something that was put down, or to a bloom that can still be picked:
  // by its own taste, once per thing, and not every time. At a thing somebody put down it says one line; at a
  // bloom it only crouches and looks, which is how the scenery shows that the bloom is worth a look.
  const noticedBlooms=new Set();
  // Whoever likes that kind of thing goes to look at it. Anyone else does so for some things and not for others,
  // and the same thing always gets the same answer, so it is not asked again and again until it says yes.
  const sometimes=(id,thing)=>[...id+thing].reduce((sum,c)=>sum+c.charCodeAt(0),0)%5<3;
  function admire(){
    const t=performance.now();
    if(admiring){
      const live=window.KkulSocial?.state(admiring.id);
      if(!live||live.place!==place||t-admiring.at>16000){admiring=null;return;}
      if(live.looking!==admiring.object)return;
      const id=admiring.id,thing=admiring.thing;
      admiring=null;
      if(!thing)return;
      room=readRoom();
      const r=T.byId(room,thing),seen=r&&T.reaction(id,r.kind,'home');
      if(!r)return;
      r.seen=[...(r.seen||[]),id];saveRoom();
      if(seen?.text&&!joint&&!picking&&!choice&&!overlay.querySelector('.vs-field')&&(action==='idle'||action==='walk')){
        residentId=id;note='“'+seen.text+'”';renderScene();
      }
      return;
    }
    if(t<admireAt||world.quiet||joint)return;
    admireAt=t+8000;
    const rows=T.placedAt(room,place).map(r=>({kind:r.kind,thing:r.id,seen:r.seen||[],object:{id:'thing-'+r.id,label:T.label(r.kind),x:r.x,y:r.y-5,craft:r.kind}}));
    for(const s of T.wild(place,world))if(!gathered.has(s.id))
      rows.push({kind:s.kind,bloom:s.id,seen:[],object:{id:s.id,label:T.label(s.kind),x:s.x,y:s.y-4,craft:s.kind}});
    if(!rows.length)return;
    for(const f of presentFigures()){
      if(!f.id||f.id==='player'||f.id===companion())continue;
      const r=rows.find(x=>(T.likes(f.id,x.kind)||x.thing&&sometimes(f.id,x.thing))&&!x.seen.includes(f.id)&&!noticedBlooms.has(f.id+'/'+x.bloom)&&Math.hypot(f.x-x.object.x,f.y-x.object.y)<=(x.bloom?90:400));
      if(!r||Math.random()<(r.bloom?.7:.4))continue;
      if(window.KkulSocial?.lookAt?.(f.id,r.object)){
        if(r.bloom)noticedBlooms.add(f.id+'/'+r.bloom);
        admiring={id:f.id,object:r.object.id,thing:r.thing||'',at:t};return;
      }
    }
  }
  function jointPlan(next,atObject,figures,guests){
    if((place==='home'||place.startsWith('house:'))&&['read','tea'].includes(next)){
      const objects=site().objects,tap=objects.find(o=>o.id===touched);
      if(!tap?.seats?.length){
        const usable=o=>o.action===next||o.uses?.includes(next);
        const candidates=objects.filter(usable);
        const item=tap&&usable(tap)?tap:candidates.sort((a,b)=>Math.hypot(a.x-position.x,a.y-position.y)-Math.hypot(b.x-position.x,b.y-position.y))[0];
        if(item){
          const others=KkulSocial.usersOf(place,item.id).filter(id=>!guests.some(g=>g.id===id));
          if(others.length&&next!=='read')return {busyItem:item.label,user:pronouns.get(others[0])?.name};
          const foot=item.approach||KkulWorld.walkPoint(place,item.x,item.y+15);
          return {spot:foot,focus:{x:item.x,y:item.y},reader:others[0],objectId:item.id};
        }
      }
    }
    // My own room has seats too: the chair for one, the rug for two.
    const indoorSeats=(place==='home'||place.startsWith('house:'))&&(next==='sit'||next==='read');
    if(!['sit','tea','photo','read'].includes(next)||!KkulJourney.outdoor(place)&&!indoorSeats||atObject?.companionSeat)return null;
    const taken=point=>figures.some(f=>!guests.includes(f)&&Math.hypot(f.x-point.x,f.y-point.y)<10);
    const distance=point=>Math.hypot(point.x-position.x,point.y-position.y);
    const features=window.KkulIsland?.features?.(place)||[];
    const front=f=>{
      const [l,t,r,b]=f.foot||[f.x,f.y,f.x,f.y];
      return KkulWorld.walkPoint(place,Math.round((l+r)/2),b+8);
    };
    if(next==='sit'||next==='read'){
      const tapped=(atObject&&typeof atObject==='object'?atObject:site().objects.find(o=>o.id===touched))||null;
      // Reading goes only to the bench or chair that was tapped.
      if(next==='read'&&!tapped?.seats?.length)return null;
      const pool=tapped?.seats?.length?tapped.seats:site().objects.flatMap(o=>o.seats||[]);
      const need=guests.length+1,cramped=seat=>indoorSeats&&(seat.pair?.length||1)<need?1:0;
      const options=pool.filter(seat=>seat.pair?.some(point=>!taken(point))&&distance(seat.approach||seat)<=170)
        .sort((a,b)=>cramped(a)-cramped(b)||distance(a.approach||a)-distance(b.approach||b));
      if(!options.length)return null;
      // Of a seat that is half taken only the free places are used.
      const free=options[0].pair.filter(point=>!taken(point)),seat=free.length>guests.length&&free.length<options[0].pair.length?{...options[0],pair:free}:options[0];
      // A chair seats one: a second person takes the chair next to it when there is one.
      const mate=guests.length&&seat.kind==='terraceChair'
        ?site().objects.flatMap(o=>o.seats||[]).filter(other=>other!==seat&&other.kind==='terraceChair'&&Math.hypot(other.x-seat.x,other.y-seat.y)<=60&&!taken(other))
          .sort((x,y)=>Math.hypot(x.x-seat.x,x.y-seat.y)-Math.hypot(y.x-seat.x,y.y-seat.y))[0]:null;
      return mate?{seat,mate}:{seat};
    }
    const wanted=next==='tea'?(f=>f.action==='tea'&&f.foot):(f=>scenicActions.has(f.action)&&f.foot);
    const touchedFeature=features.find(f=>f.id===touched&&wanted(f));
    // A photo proposal means here, not at a distant landmark that happens to
    // be in the same map cell. A tapped photo spot still takes precedence.
    if(next==='photo'&&!touchedFeature)return null;
    const options=(touchedFeature?[touchedFeature]:features.filter(wanted))
      .map(f=>({f,spot:front(f)})).filter(o=>!taken(o.spot)&&distance(o.spot)<=170)
      .sort((a,b)=>distance(a.spot)-distance(b.spot));
    return options.length?{spot:options[0].spot}:null;
  }
  function startJoint(next,atObject,offer,given){
    if(joint){finishJoint();return;}
    const figures=presentFigures(),person=next==='sleep'?null:figures.find(f=>f.id===residentId);
    if(next==='ensemble'&&(!person||world.quiet)||next==='picnic'&&world.quiet)return;
    const guests=person?[person]:[];
    if(!person&&['hug','photo','listen','wave','gift','water'].includes(next))return;
    if(next==='picnic'||next==='photo'&&party.length>1){
      const named=party.length>1&&party.includes(person?.id);
      const others=figures.filter(f=>f.id!==person?.id&&(!named||party.includes(f.id)));
      if(named&&others.length+1!==party.length){note='다 모이면 돗자리를 펼쳐요.';renderScene(true);return;}
      guests.push(...others.slice(0,named?2:1));
    }
    if(next==='picnic'&&!guests.length)return;
    window.KkulSocial?.closeField(true);
    const fromMenu=page!=='scene'||next!=='gift'&&!!overlay.querySelector('details[open]');
    if(fromMenu)overlay.querySelectorAll('details[open]').forEach(menu=>{menu.open=false;});
    stopWalking();KkulRhythm.dismiss();engaged=null;page='scene';action='idle';mediaCaption='';photoInSession='';
    party=guests.length>1?guests.map(g=>g.id):[];
    // A seat that was named or tapped is the plan itself; when it cannot be reached nothing else is taken in its place.
    const plan=given||jointPlan(next,atObject,figures,guests);
    if(next==='read'&&plan?.reader){
      const reader=figures.find(f=>f.id===plan.reader);
      if(reader&&!guests.includes(reader))guests.push(reader);
      if(guests.length>1)party=guests.map(g=>g.id);
    }
    if(plan?.busyItem){note=(plan.user||'친구')+' 곁에 '+plan.busyItem+'이 놓여 있어요. 잠깐 기다릴게요.';renderScene();return;}
    if(plan?.spot&&!guests.length&&Math.hypot(plan.spot.x-position.x,plan.spot.y-position.y)>3){
      walkTo(plan.spot.x,plan.spot.y,()=>startJoint(next,true,offer,plan));return;
    }
    const session=KkulJoint.start(next,place,{...position,facing},guests,room.placement,atObject,figures.filter(f=>!guests.includes(f)),plan);
    if(!session.reachable&&next!=='gift'){note='여기는 자리가 좁아요. 옆에 조금 넓은 곳이 있어요.';renderScene();startClock();return;}
    if(next==='gift'){
      const held=T.held(readRoom());
      if(!session.reachable||!held||held.kind!==offer){
        note=!session.reachable?'여기는 손을 건네기엔 조금 좁아요.':'손에 든 물건을 다시 봐요.';
        renderScene(true);startClock();return;
      }
      session.itemId=held.id;
    }
    if(given?.seat&&!session.seat){note='그 자리까지는 길이 닿지 않아요.';renderScene();startClock();return;}
    session.offer=offer;session.fromHand=!!given?.fromHand;session.seatLabel=given?.label||'';session.usedThing=given?.usedThing||'';session.objectId=plan?.objectId||'';joint=session;
    for(const guest of guests)window.KkulSocial?.hold(guest.id,place,guest);
    note=session.only==='peer'?nameWith(person.label,'이','가')+' '+(given.label||'자리')+' 쪽으로 가요.':person?pair(person.label)+' 자리를 잡아요.':'편한 자리를 잡아요.';renderScene(next==='gift');
    if(fromMenu){overlay.scrollTop=0;overlay.querySelector('#villageScene')?.focus({preventScroll:true});}
    startClock();animateJoint(session);
  }
  function perform(next, atObject=false, staged=false) {
    if(!staged&&jointKinds.has(next)){startJoint(next,atObject);return;}
    if(joint&&!staged){finishJoint();return;}
    const p = selected(), n = p?.name, spot=p&&presentFigures().find(r=>r.id===p.id);
    if(next==='walk'&&p&&spot&&companion()!==p.id){
      window.KkulToday?.mark('together');window.KkulBonds?.mark(p.id,'together');window.KkulSfx?.play('done');
      releaseCompanion();
      parted=null;
      window.KkulSocial?.hold(p.id,place,spot);
      trail=KkulJourney.makeTrail(p.id,place,spot,position,room.placement);
      world=getWorld();KkulRhythm.dismiss();
    }
    if(['rain','ensemble'].includes(action)&&next!==action)stopSound();
    stopWalking();if(!staged)facing='front';if(!['picnic','photo'].includes(next))party=[];page = 'scene'; action = next; mediaCaption = ''; photoInSession = '';
    switch (next) {
      case 'water': {
        const plot=joint.objectId.startsWith('plot-');
        const saved=readRoom();
        if(plot?T.label(saved.garden[Number(joint.objectId.slice(5))])!==joint.seatLabel:
          collectedToday(saved,world.dayKey).has(joint.objectId)){finishJoint();return;}
        note=joint.seatLabel+' 곁에 두 줄기 물이 내려요.';
        joint.after=pair(n)+' '+joint.seatLabel+'에 물을 줬어요.';
        break;
      }
      case 'picnic': {
        if(world.quiet){returnScene('actions');return;}
        party=joint.people.slice(1).map(g=>g.id);
        const names=party.map(id=>pronouns.get(id).name);
        note=party.map((id,i)=>names[i]+' “'+picnicLines[id][i%2]+'”').join('\n');
        const heading=names.slice(0,-1).map(n=>nameWith(n,'이랑','랑')+' ').join('')+nameWith(names.at(-1),'이랑','랑')+' 소풍';
        const text=placeName()+'에 돗자리를 펴고 간식을 나눴어요.';
        window.KkulKeepsakes.add({kind:'moment',resident:party[0],participants:party,title:heading,text,from:'together',place,action,
          source:[world.dayKey,place,...[...party].sort(),'picnic'].join('/')});
        break;
      }
      case 'ensemble': if(world.quiet||!p){returnScene('actions');return;}
        note=nameWith(n,'이','가')+' 나무 건반 한쪽을 살짝 두드려요. 다른 쪽은 내 몫이에요.';playSound('music');break;
      case 'loaf': note=world.quiet?(p?'말없이 나란히 있어요. 불빛이 낮아요.':'불빛을 낮추고 가만히 있어요.'):p?pair(n)+' 각자 편한 곳을 잡았어요.':'등을 대고 한참 쉬었어요.'; break;
      case 'rain': {
        const water=place==='shore'||place==='lake',indoors=place==='home'||place.startsWith('house:')||place==='cafe';
        const id=world.weather==='비'?'rain':water?'water':indoors?'room':'leaves';
        playSound(id);
        note={rain:'처마 끝에서 빗물이 톡, 톡.',water:'잔물결이 돌에 닿았다가 물러나요.',
          room:'열린 창 사이로 바람이 낮게 울려요.',leaves:'바람이 잎사귀 사이를 지나가요.'}[id];
        break;
      }
      case 'pajamas': room.pajamas=true; saveRoom();note='보송한 잠옷으로 갈아입었어요.'+bedStep('pajamas');break;
      case 'wash': note='미지근한 물로 얼굴을 씻었어요.'+bedStep('wash');break;
      case 'sleep': note='이불을 턱 밑까지 당겼어요.';break;
      case 'sit':
        if(place==='cafe-room'&&touched==='cafe-chair'){
          recentVisit.push({kind:'sit',label:'창가 찻자리',at:Date.now()});recentVisit=recentVisit.slice(-5);
          note=p?pair(n)+' 창가에 앉았어요.':'창가 의자에 앉았어요.';
        }else if(joint?.seat){
          const seat=joint.seat,where=({bench:'벤치',stump:'그루터기',terraceChair:'의자',rockGroup:'바위',chair:'의자',rug:'깔개'})[seat.kind]||'자리';
          // At home the seat is named, so it shows which one was really used.
          const indoors=seat.kind==='chair'||seat.kind==='rug',feel=indoors&&seat.kind==='rug'?'짜임 사이로 바닥의 온기가 올라와요.':sitting[place];
          note=p?(indoors?pair(n)+' '+where+'에 앉았어요. ':n+' 옆에 앉았어요. ')+(feel||where+'에서 나란히 쉬어요.'):where+'에 앉았어요. '+(feel||'');
          note=note.trim();
        }else note=p?n+' 옆에 앉았어요. '+(sitting[place]||'창가에서 나란히 쉬어요.'):(sitting[place]||sitting.home);
        break;
      case 'tea': note = world.quiet ? '찻잔을 두 손으로 감싸고 말없이 앉아 있어요.' : p ? '“' + teaLines[p.id] + '”' : '찻잔에 손을 감싸니 따뜻한 김이 올라와요.'; break;
      case 'hug': note = pronouns.get(residentId)?.reaction || '가만히 곁에 기대요.'; break;
      case 'wave': note = n + ' 쪽으로 손을 흔들었어요. ' + pronouns.get(residentId).reaction; break;
      case 'walk': note = p ? pair(n) + (place==='lake'?' 호숫가를 걸어요. 물 위에도 발자국이 생길 것 같아요.':' 발을 맞춰 걸어요. 옆에서 같은 박자로 사박, 사박.') : '사박, 사박. 내 발소리가 한 박자씩 따라와요.'; break;
      case 'gift': {
        const item=joint.offer,recipient=joint.id;
        room=readRoom();
        const thing=T.give(room,recipient,world.dayKey,joint.itemId);
        if(!thing){finishJoint();return;}
        saveRoom();joint.delivered=true;window.KkulBonds?.mark(recipient,'gift');
        pop(recipient,{mark:'heart'});
        const reply=T.reaction(recipient,item,'give',thing),title=bagNames[item]||T.label(item);
        window.KkulKeepsakes.add({resident:recipient,title,text:reply.text,kind:'gift',from:'me',place,source:'gift/'+joint.itemId+'/'+recipient});
        window.KkulTurn?.note?.(recipient,'field','event',nameWith(title,'을','를')+' 선물로 줬잖아');
        giftType=item;note='“'+reply.text+'”';joint.after=note;break;
      }
      case 'cook':
        {const before=new Set(room.found||[]);room.bag.push('cookie');
        note = '오븐에서 쿠키를 꺼냈어요. 선물할 한 장을 종이에 싸 두었어요.'+pageSince(before); saveRoom();} break;
      case 'fish': note = '찌가 물에 동그라미를 그려요. 작은 물고기가 옆을 스쳐 가요.'; break;
      case 'stars': note = world.quiet || world.slot==='dusk' || world.slot==='evening' ? '하늘을 올려다보니 작은 별 하나가 먼저 눈에 들어와요.' : '바람에 구름 모양이 느릿느릿 바뀌어요.'; break;
      case 'read': note = '책장을 한 장 넘겨요. 오늘은 마음에 드는 한 줄에서 멈춰 있어요.'; break;
      case 'eat': {
        room=readRoom();
        const O=window.KkulOrchard,hand=!!joint?.fromHand;
        let food;
        if(O)food=O.eat(room,joint?.usedThing,place,hand);
        else{
          food=T.byId(room,joint?.usedThing);
          if(food?.at!==place||T.group(food.kind)!=='food')food=null;
          else room.things=room.things.filter(x=>x.id!==food.id);
        }
        if(!food){finishJoint();return;}
        giftType=food.kind;saveRoom();
        if(p&&O?.isFood(food.kind)){
          joint.tasting=food.kind;
          note=O.response(p.id,food.kind,'eat')||pair(n)+' 한입씩 나눴어요.';
          window.KkulKeepsakes?.add({resident:p.id,title:pair(n)+' 나눈 '+T.label(food.kind),kind:'moment',from:'together',place,action:'eat',source:['taste',food.kind,food.id,p.id].join('/'),text:note});
          window.KkulTurn?.note?.(p.id,'field','event',T.label(food.kind)+(food.kind==='milk'?' 같이 마셨잖아':' 반씩 나눠 먹었잖아'));
          if(!world.quiet&&!reduced.matches)pop(p.id,{mark:'heart'});
        }else if(food.kind==='milk')note='남은 딸기까지 쏙 마셨어요.';
        else note=p?T.josa(n,'이랑','랑')+' '+T.josa(T.label(food.kind),'을','를')+' 반으로 나눠 먹었어요.':T.josa(T.label(food.kind),'을','를')+' 한입씩 먹었어요.';
        break;
      }
      case 'listen': {
        const partner = here().find(r=>r.id===p.partner);
        note = partner ? p.name+' “'+p.line+'”\n'+partner.name+' “'+partner.line+'”' :
          '“'+(window.KkulKeepsakes.recall(p.id) || p.line)+'”';
        break;
      }
      case 'photo': {
        photoInSession = souvenirPhoto();
        if(!world.quiet&&!reduced.matches)pop(p.id,{mark:'heart'});
        const heading = party.length>1 ? party.map(id=>nameWith(pronouns.get(id).name,'과','와')).join(' ')+' 소풍 사진' : pair(n) + ' 찍은 사진';
        note = placeName() + '에서 나란히 고개를 기울였어요.';
        const stored = addMoment('photo',heading,note,photoInSession);
        photoKey=stored?.id||'';
        mediaCaption = stored?.saved ? '사진을 추억 서랍에 넣었어요.' : stored ? '이번 방문 동안 추억 서랍에서 볼 수 있어요.' : '오늘 찍은 사진이에요.';
        break;
      }
      default: note = '';
    }
    // Spoken recollections may refer to a private topic that can later be forgotten.
    if (!(next==='eat'&&joint?.tasting) && !['photo','gift','listen','picnic','wash','pajamas','sleep'].includes(next) && p && actionNames[next]) memoryOnce('moment',actionNames[next],note);
    renderScene(next==='gift'); startClock(); if(next!=='gift')focusControl('finish-action');
    if(next==='walk')walkTo(position.x+(position.x>122?-22:22),position.y+3);
  }
  function actWithResident(id){
    if(joint){finishJoint();return;}
    if(jointKinds.has(id)){startJoint(id,false);return;}
    const spot=presentFigures().find(person=>person.id===residentId);
    if(spot && !companion() && (touched!==spot.id || Math.hypot(position.x-spot.x,position.y-spot.y)>30)){
      visitSpot(spot,id);return;
    }
    perform(id,true);
  }
  function actionButtons() {
    const row = el('div','vv-choices');
    const quick=(id,label)=>row.append(button(id,label,()=>actWithResident(id),'vv-soft'));
    if(joint){
      const label=joint.phase==='leave'||joint.phase==='separate'?'마무리하는 중':joint.phase==='hold'&&['sit','sleep'].includes(joint.kind)?'자리에서 일어나기':'여기서 마치기';
      const end=button('finish-action',label,finishJoint,'vv-soft');
      end.disabled=joint.phase==='leave'||joint.phase==='separate';
      row.append(end);
      if(joint.kind==='sit'&&joint.phase==='hold'&&joint.people.length>1&&!world.quiet)
        row.append(button('photo-seated','일어나서 함께 사진',()=>{afterJoint='photo';finishJoint();},'vv-soft'));
      return row;
    }
    if(companion()){
      const end=button('end-walk','동행 마치기',endWalk,'vv-link');
      end.dataset.trailEnd='';row.append(end);
    }
    if (action !== 'idle' && !(action==='walk'&&companion())) {
      row.append(button('finish-action',action === 'sit' ? '자리에서 일어나기' : '다시 둘러보기',() => {
        if(['rain','ensemble'].includes(action))stopSound();action='idle';party=[]; note=''; mediaCaption=''; photoInSession='';residentId=companion()||here().find(r=>r.id===residentId)?.id||here()[0]?.id||''; renderScene(); overlay.querySelector('#villageScene')?.focus({preventScroll:true});
      },'vv-soft'));
    } else if(world.quiet&&selected()){
      // Late at night a visit is for sitting together and keeping quiet.
      quick('sit','같이 앉기');quick('loaf','조용히 있기');
    } else if(selected()){
      if(!companion())quick('walk','함께 걷기');
      if(place==='cafe'||place.startsWith('house:'))quick('tea','차 한 잔');
      else if(place==='lake'||place==='forest')quick('read','책 펼치기');
      else quick('sit','같이 앉기');
      quick('photo','함께 사진');
    } else {
      quick('sit','잠깐 앉기');
      const local=site().objects.find(spot=>(world.quiet?['stars','rain']:['tea','read','fish','stars','rain']).includes(spot.action));
      if(local)row.append(button(local.action,local.label,()=>visitSpot(local),'vv-soft'));
    }
    return row;
  }
  function sceneDescription() {
    const names = here().map(r=>r.name);
    return placeName() + (names.length ? ', ' + names.join(', ') + '의 모습' : '의 풍경') + (actionNames[action] ? '. ' + actionNames[action] : '');
  }
  function invitations(wasOpen){
    const box=el('details','vv-actions-more'),summary=el('summary','','초대');
    summary.setAttribute('aria-label','내 방에 초대하기');
    summary.dataset.v='home-invitations';box.open=wasOpen;box.dataset.visitors='';box.append(summary);
    const invited=KkulCollection.guests();
    const sheet=el('div','vv-guest-sheet');
    const ask=KkulCollection.renderVisitRequest?.(world,()=>renderScene(true));
    if(ask)sheet.append(ask);
    const row=el('div','vv-held-row');sheet.append(row);box.append(sheet);
    for(const r of world.residents){
      const visiting=invited.includes(r.id),phase=KkulSocial.visitStatus(r.id);
      const words=visiting?r.name+(phase==='inside'?' 배웅하기':' 초대 취소'):r.name;
      const b=button((visiting?'send-home-':'invite-home-')+r.id,words,()=>{
        if(visiting){
          KkulCollection.endVisit(r.id);
        }else if(KkulCollection.inviteGuest(r.id)){
          if(trail?.id===r.id)endWalk();
        }
        note=visiting?'':window.KkulTiffs?.apartNote?.(r.id,KkulCollection.guests())||'';
        renderScene();
      },'vv-soft');
      b.disabled=!visiting&&(invited.length>=3||phase==='leaving');
      row.append(b);
    }
    const walking=invited.filter(id=>KkulSocial.visitStatus(id)!=='inside');
    if(walking.length)sheet.append(el('p','vv-guide',walking.map(id=>pronouns.get(id)?.name).join(', ')+' · 집으로 오는 중'));
    return box;
  }
  function renderScene(retainView=false) {
    if (!active || page !== 'scene') return;
    overlay.toggleAttribute('data-interior',!KkulJourney.outdoor(place));
    const heading = title(placeName());
    const surroundings = el('div','vv-heading');
    const atmosphere = el('p','vv-atmosphere');
    atmosphere.append(el('span','vv-long',atmosphereWords(world)),el('span','vv-short',atmosphereShort(world)));
    surroundings.append(heading, atmosphere);
    if(window.KkulToday?.chip&&!world.quiet)surroundings.append(KkulToday.chip(()=>{note='오늘 해 볼 일: '+KkulToday.words();renderScene(true);}));
    const old=overlay.querySelector('#villageScene'),drawerWasOpen=!!overlay.querySelector('.vv-drawer[open]');
    const guestsOpen=!!overlay.querySelector('[data-visitors][open]');
    const moreWasOpen=!!overlay.querySelector('.vv-actions-more[open]:not([data-visitors])');
    const scene=old?.parentElement || el('figure','vv-figure');
    const c=old || canvasFor('vv-landscape',sceneDescription());
    if(old)old.setAttribute('aria-label',sceneDescription());
    if(!old){
      const ground=canvasFor('vv-ground');ground.setAttribute('aria-hidden','true');
      c.id='villageScene';c.width=KkulWorld.width*2;c.height=KkulWorld.height*2;
      scene.append(ground,c);bindLandscape(c);
    }
    const greeting=KkulRhythm.notice;
    const residents = here(), greeter=!joint&&(action==='idle'||action==='walk'&&trail)&&greeting?.place===place&&!window.KkulBonds?.telling()?world.residents.find(r=>r.id===greeting.id):null;
    const p = greeter||selected();
    const content = el('div','vv-mat');
    if(!world.quiet && window.KkulToday?.claim()){
      room=readRoom();room.bag.push('paper');saveRoom();
      note=(note?note+' ':'')+'오늘 해 볼 일을 다 했어요. 포장지 한 장을 받았어요.';
      setTimeout(()=>{if(active&&page==='scene')pop('player',{item:'paper',label:'오늘 해 볼 일 끝! 포장지 한 장'});},700);
    }
    const status = el('div','vv-presence');
    if (p) status.append(face(p.id, p));
    const words = el('div','vv-presence-copy');
    if (p) {
      // Two names only when the two are together on the scene now, not merely paired in the day's plan.
      const live = window.KkulSocial?.state(p.id);
      const friend = residents.find(r => r.id === (live ? live.partner : p.partner));
      words.append(el('strong','vv-resident',!greeter&&friend && action==='idle' ? nameWith(p.name,'과','와') + ' ' + friend.name : p.name));
      // how close the player and this neighbour are (village-bonds.js)
      if(!greeter)window.KkulBonds?.badge(words,p.id,world);
    }
    if(!greeter)words.append(line(note || whoIsHere()));
    presence=p&&!greeter&&!note&&action==='idle'?{id:p.id,name:p.name,label:words.firstElementChild,line:words.lastElementChild,next:0}:null;
    status.append(words); content.append(status);

    if (photoInSession && !joint && !T.held(room)) {
      const albumKey=photoKey;
      const post=el('div','vv-print-strip');
      const print=button('open-print','사진 보기',()=>{
        if(albumKey){album('album',albumKey);return;}
        const view=el('dialog','vv-session-print'),large=el('img','');
        large.src=photoInSession;large.alt=mediaCaption;
        view.append(large,button('close-print','닫기',()=>view.close()));
        view.onclose=()=>view.remove();content.append(view);view.showModal();
      },'vv-photo-thumb');
      print.title=mediaCaption;
      const img = el('img','');
      img.alt = pair(p?.name || '주민') + ' 함께 찍은 기념사진'; img.src = photoInSession;
      print.prepend(img);post.append(print);
      if(albumKey)post.append(button('frame-now','액자 만들기',()=>{
        note=framePhoto(albumKey);photoInSession='';renderScene(true);
      },'vv-soft'));
      if(p)post.append(button('retake','다시 찍기',()=>actWithResident('photo'),'vv-soft'));
      // the neighbour's box is put away while the print shows, so what the scene says sits under the print
      if(note){const under=line(note);under.classList.add('vv-print-note');post.append(under);}
      content.append(post);
    }
    const owner = place.startsWith('house:') && world.residents.find(r => r.id === place.slice(6));
    if (owner && owner.place !== place) content.append(button('visit-owner',owner.name+' 만나러 가기',()=>travel(owner.place,owner.id)));
    content.append(actionButtons());
    if(place==='home'&&!joint&&!picking)content.append(invitations(guestsOpen));
    // What the hand holds, and the few things that can be done with it here.
    const carried=!joint&&!picking&&T.held(room);
    if(carried){
      const strip=el('div','vv-held'),icon=el('canvas','vv-held-icon');
      icon.width=icon.height=24;icon.setAttribute('aria-hidden','true');KkulPocketArt.draw(icon.getContext('2d'),carried.kind);
      const tag=el('p','vv-held-name','손에 든 '+T.label(carried.kind));tag.prepend(icon);
      const row=el('div','vv-held-row'),peer=p&&!greeter&&presentFigures().some(f=>f.id===p.id);
      if(peer)row.append(button('thing-show','보여 주기',()=>showHeld(p.id),'vv-soft'),button('thing-give',p.name+'에게 주기',()=>giveHeld(p.id),'vv-soft'));
      if(place==='home'||place==='garden')row.append(button('thing-put',T.group(carried.kind)==='flower'?'여기 꽂아 두기':'여기 놓기',putDown,'vv-soft'));
      if(peer&&window.KkulOrchard?.isFood(carried.kind))row.append(button('thing-taste',carried.kind==='milk'?'같이 마시기':'나눠 먹기',()=>shareSnack(p.id),'vv-soft'));
      if(!peer&&place==='cafe'&&carried.kind==='strawberry')row.append(button('thing-cook','조리대로 가기',kitchenWalk,'vv-soft'));
      row.append(button('thing-stow','주머니에 넣기',stowHeld,'vv-soft'));
      strip.append(tag,row);content.append(strip);
    }
    if(p&&(!joint||['sit','read','tea','eat','listen','loaf'].includes(joint.kind)&&joint.phase==='hold'&&joint.people.some(actor=>actor.id===p.id))){
      const talk=button('field-talk','말 걸기',()=>{
        const peer=presentFigures().find(f=>f.id===p.id);
        if(!peer)return;
        if(joint?.phase==='hold'||Math.hypot(position.x-peer.x,position.y-peer.y)<=38){
          stopWalking();residentId=peer.id;KkulSocial.openField(peer.id);
        }else if(!joint)visitSpot(peer,()=>{renderScene();KkulSocial.openField(peer.id);});
      },'vv-link');
      talk.setAttribute('aria-label',p.name+'에게 말 걸기');status.append(talk);
      if(world.quiet)talk.textContent='작게 말하기';
    }
    // Walking with someone and standing by a neighbour: the neighbour can be spoken to as they are,
    // without tapping them first and without letting go of the walk.
    const neighbour=greeter?null:besideWalk();besideShown=neighbour?.id||'';
    if(neighbour&&neighbour.id!==p?.id){
      const name=pronouns.get(neighbour.id).name;
      const near=button('field-talk-near',name+'에게 '+(world.quiet?'작게 말하기':'말 걸기'),()=>{
        const peer=presentFigures().find(f=>f.id===neighbour.id);
        if(!peer||Math.hypot(position.x-peer.x,position.y-peer.y)>60){renderScene();return;}
        stopWalking();residentId=peer.id;touched=peer.id;note='';direction=peer.x>=position.x?1:-1;
        renderScene();KkulSocial.openField(peer.id);
      },'vv-link');
      content.querySelector('.vv-choices').prepend(near);
    }
    if(action==='ensemble')content.querySelector('.vv-choices').append(button('play-note','한 음 보태기',()=>{
      if(!sound||sound.state!=='running')return;
      const t=sound.currentTime,osc=sound.createOscillator(),vol=sound.createGain();
      osc.frequency.value=frame%2?392:329.63;vol.gain.setValueAtTime(.03,t);vol.gain.exponentialRampToValueAtTime(.0001,t+.55);
      osc.connect(vol);vol.connect(master);osc.start(t);osc.stop(t+.6);frame++;paintWalk(false);
    },'vv-soft'));
    if(greeter){
      const labels={walk:'같이 한 바퀴',gift:'선물 받아 보기',sit:'옆에 앉기',talk:'인사 나누기',care:'어젯밤 얘기'};
      const offered=helloOffer(greeting);
      const offer=button('hello-offer',labels[offered],()=>respondToGreeting(greeting),'vv-link');
      const choices=content.querySelector('.vv-choices');
      const usual=choices.querySelector('[data-v="'+offered+'"]');
      if(usual)usual.replaceWith(offer);
      else if(offered==='talk'||offered==='care')status.querySelector('[data-v="field-talk"]')?.replaceWith(offer);
      else choices.prepend(offer);
    }
    if(p&&!joint){
      const offered=window.KkulWorldSocial?.context(p.id)?.actions || [];
      for(const offer of world.quiet?[]:offered.filter(a=>a.id==='collect-cookie'||a.id.endsWith('-together'))){
        const choice=button(offer.id,offer.label,()=>window.KkulWorldSocial.perform(p.id,offer.id),'vv-soft');
        const row=content.querySelector('.vv-choices');
        const ordinary=offer.id.endsWith('-together')&&row.querySelector('[data-v="'+offer.id.slice(0,-9)+'"]');
        if(ordinary)ordinary.replaceWith(choice);
        else row.append(choice);
      }
    }
    if(p&&!joint&&!greeter&&!picking){
      // one step with this neighbour that closeness or a falling-out between two friends puts on offer (village-bonds.js, village-tiffs.js)
      // two at most, and what matters more comes first: a falling-out, then a moment of getting closer, then the sky
      for(const offer of [...(window.KkulTiffs?.offers(p.id,world,place)||[]),...(window.KkulBonds?.offers(p.id,world,place)||[]),...(window.KkulSkies?.offers(p.id,world,place)||[])].slice(0,2).reverse()){
        const act=()=>{
          if(!reach(p.id,act))return;
          residentId=p.id;const said=offer.run();
          if(!said){renderScene(true);return;}
          world=getWorld();if(offer.id!=='bond-next')pop(p.id,{mark:{'tiff-ask':'bang','sky-talk':'note','sky-doing':'spark'}[offer.id]||'heart'});settle(said);
        };
        content.querySelector('.vv-choices').prepend(button(offer.id,offer.label,act,'vv-soft'));
      }
    }
    if(action==='picnic' && party.length>1 && cfg.openGroup)
      content.append(button('picnic-chat','돗자리 단톡 열기',()=>cfg.openGroup([...party])));
    if(['rain','ensemble'].includes(action) && tune)content.append(button('sound-off','소리 끄기',()=>{stopSound();renderScene();}));
    if(place==='home' && ['wash','pajamas','sleep'].includes(action)){
      const bedside=el('nav','vv-tools');
      if(action!=='sleep')bedside.append(button('lie-down','침대에 눕기',()=>homeFixture('bed')));
      if(action!=='wash')bedside.append(button('bed-wash','세수하기',()=>homeFixture('sink')));
      if(!room.pajamas)bedside.append(button('bed-pajamas','잠옷 입기',()=>perform('pajamas')));
      if(cfg.goodnight)bedside.append(button('goodnight','잘 자, 한마디 보내기',goodnight));
      content.append(bedside);
    }
    const tools = el('nav','vv-tools'); tools.setAttribute('aria-label','마을 물건');
    tools.append(button('express','몸짓으로 말하기',expressions));
    tools.append(button('calendar','마을 달력',calendar));
    if(window.KkulBonds)tools.append(button('neighbours','이웃 수첩',neighbours));
    if (place==='garden') tools.append(button('garden','꽃밭 돌보기',garden));
    if (place==='home') tools.append(button('decor','방 꾸미기와 소리',decor));
    tools.append(button('album','추억 서랍',()=>album('album')));
    if (p) tools.append(button('letter','편지와 선물',post));
    if (p&&cfg.openDM)tools.append(button('dm','문자',()=>cfg.openDM(p.id)));
    if (place==='home')tools.append(button('bedtime','잠자리 준비',bedtime));
    tools.append(button('bag','내 주머니',inventory));
    if(window.KkulSfx)tools.append(button('sfx',KkulSfx.on()?'효과음 끄기':'효과음 켜기',()=>{KkulSfx.set(!KkulSfx.on());renderScene();}));
    content.append(tools);
    const more=el('details','vv-actions-more');
    const summary=el('summary','','다른 몸짓과 놀이');summary.dataset.v='actions';
    more.append(summary);
    more.ontoggle=()=>{if(more.open && more.children.length===1)more.append(activities());};
    content.append(more);
    const nearby=el('details','vv-nearby');
    nearby.open=showShortcuts;
    nearby.append(el('summary','','이곳의 주민과 물건'));
    const shortcuts=el('div','vv-shortcuts');
    for(const spot of [...site().npcs,...site().objects]){
      const b=button((spot.kind==='npc'?'peer-':'object-')+spot.id,spot.label,()=>visitSpot(spot));
      if(spot.kind==='npc'){b.prepend(face(spot.id));b.setAttribute('aria-pressed',String(spot.id===residentId));}
      shortcuts.append(b);
    }
    nearby.append(shortcuts);
    nearby.ontoggle=()=>{if(nearby.isConnected)showShortcuts=nearby.open;};
    content.append(nearby);
    const bar=overlay.dataset.bedside?header(cfg.enterHome,'그만하기',rest,'오늘은 이만'):header(()=>cfg.close('villageOv'),'첫 화면으로',map,'마을 지도');
    if(!overlay.dataset.bedside)bar.insertBefore(button('rest','오늘은 이만',()=>rest(),'vv-rest-link'),bar.lastElementChild);
    if(old && scene.parentElement===overlay){
      overlay.querySelector('.vv-bar').replaceWith(bar);
      overlay.querySelector('.vv-heading').replaceWith(surroundings);
      overlay.querySelector('.vv-mat').replaceWith(content);
    }else overlay.replaceChildren(bar,surroundings,scene,content);
    if(!old||retainView!==true){
      window.KkulJourney?.frame(c,place,position.x,position.y);
      window.KkulJourney?.track(place,position.x,position.y);
    }
    const lensKeys=scene.querySelector('.vv-lens');if(lensKeys)lensKeys.hidden=!window.KkulJourney?.outdoor(place);
    // Framing can settle the view on another width, so the way back to the usual size is checked after it.
    const lensBack=scene.querySelector('.vv-lens-reset');if(lensBack)lensBack.hidden=!window.KkulJourney?.outdoor(place)||KkulJourney.usualLens();
    paintWalk();
    fitHeading();
    window.KkulVillageArt?.dress?.(overlay,world,place);
    const drawer=overlay.querySelector('.vv-drawer');
    const drawerItems=drawer?.querySelector('div');
    if(drawerItems){
      drawerItems.prepend(more);
      drawerItems.append(nearby);
      const visits=content.querySelector('[data-visitors]');
      if(visits){
        // Inviting stays within one tap at home; guest choices unfold above the dock.
        visits.classList.add('vv-invite');
        tools.prepend(visits);
      }
    }
    // Prioritise the current object and move secondary actions inside the drawer.
    // Move the actual controls so only one can handle a tap or key.
    const choices=content.querySelector('.vv-choices');
    if(carried||content.querySelector('.vv-print-strip')){
      content.dataset.focus=carried?'hand':'print';
      for(const child of [...choices.children]){
        if(['finish-action','end-walk'].includes(child.dataset.v))continue;
        drawerItems?.append(child);
      }
      if(!choices.children.length)choices.remove();
    }
    if(drawerItems&&place==='home'&&!carried&&!joint&&action==='idle'&&!photoInSession){
      const bedside=el('nav','vv-home-use');
      bedside.setAttribute('aria-label','내 방에서');
      for(const [key,label] of [['decor','방 꾸미기'],['bedtime','잠자리 준비']]){
        const b=drawerItems.querySelector('[data-v="'+key+'"]');
        if(b){b.textContent=label;bedside.append(b);}
      }
      tools.before(bedside);
    }
    if(drawerItems&&carried){
      drawerItems.append(status);
      if(note){
        const receipt=content.querySelector('.vv-held-name');
        receipt.title=note;
        receipt.setAttribute('role','status');
        receipt.setAttribute('aria-label',receipt.textContent+'. '+note);
        // The new-page and paper sentences would sit below the fold with the rest of the note, so they ride on the receipt.
        const said=note.startsWith('“')?note:note.split(/(?<=[.!?])\s+/).filter(t=>/포장지|도감에 새로/.test(t)).join(' ');
        if(said)receipt.append(el('span','vv-said',said));
      }
      const ownerLink=content.querySelector('[data-v="visit-owner"]');
      if(ownerLink)drawerItems.append(ownerLink);
    }
    // Nobody near: the line about the place stays in the panel, and who and what is here fills the room below it
    // instead of hiding in the drawer.
    if(!joint&&!carried&&!photoInSession&&(!note||overlay.hasAttribute('data-interior'))&&!greeter&&!p&&drawerItems){
      if(shortcuts.children.length){
        nearby.open=true;nearby.ontoggle=null;nearby.classList.add('vv-here');
        const label=nearby.querySelector('summary');label.tabIndex=-1;
        nearby.insertBefore(status,label);
        tools.before(nearby);
      }else drawerItems.append(status);
    }
    if(!drawerWasOpen&&!guestsOpen&&!showShortcuts)overlay.scrollTop=0;
    if(drawer&&drawerWasOpen)drawer.open=true;
    for(const panel of [drawer,content.querySelector('.vv-invite')].filter(Boolean)){
      panel.addEventListener('toggle',()=>{
        if(!panel.open||!panel.isConnected)return;
        for(const other of tools.querySelectorAll(':scope>details'))if(panel!==other)other.open=false;
      });
    }
    if(moreWasOpen)more.open=true;
    refreshHint();
  }
  // Someone who comes over while a walk is already shared is met with words: a second walk or a seat for two
  // would take the place of the companion.
  function helloOffer(g){return trail&&(g.offer==='walk'||g.offer==='sit')?'talk':g.offer;}
  function respondToGreeting(g){
    if(KkulRhythm.notice?.token!==g.token||g.place!==place||world.quiet)return;
    const friend=world.residents.find(r=>r.id===g.id);
    if(!friend||KkulSocial.state(g.id)?.place!==place)return;
    residentId=g.id;
    if(g.offer==='care'){
      const peer=presentFigures().find(f=>f.id===g.id);
      if(peer){
        stopWalking();KkulRhythm.dismiss();
        meet(peer,0,!!window.KkulCare?.available());
      }
      return;
    }
    if(helloOffer(g)==='talk'){
      const peer=presentFigures().find(f=>f.id===g.id);
      stopWalking();
      if(!KkulSocial.openField(g.id,false,g.line)&&peer&&!joint){
        visitSpot(peer,()=>{renderScene();KkulSocial.openField(g.id,false,g.line);});
      }
      return;
    }
    KkulRhythm.dismiss();
    if(g.offer!=='gift'){actWithResident(g.offer);return;}
    const favourite=window.KkulSocial?.persona(friend.id)?.gift;
    const seasonal=world.life?.season?.[3],id=Object.hasOwn(bagNames,favourite)?favourite:Object.hasOwn(bagNames,seasonal)?seasonal:'cookie';
    if(!collectOnce('hello-'+friend.id,id)){renderScene();return;}
    action='gift';giftType=id;
    note=nameWith(friend.name,'이','가')+' '+bagNames[id]+' 하나를 내 손에 올려 줬어요.'+(()=>{const n=takePage();return n?' '+n:'';})();
    window.KkulKeepsakes?.add({kind:'gift',resident:friend.id,title:bagNames[id],place,from:'friend',source:'hello/'+world.dayKey+'/'+friend.id});
    renderScene();startClock();
  }
  function expressions(){
    const panel=shelled(subpage('express','몸짓으로 말하기','express'));
    panel.append(el('p','vv-guide','지금 마음을 골라 보세요. 곁에 있는 주민이 알아차려요.'));
    const row=el('div','vv-swatches');
    for(const [id,label] of Object.entries(KkulRhythm.moods)){
      const b=button('mood-'+id,label,()=>{
        KkulRhythm.dismiss();playerMood=id;
        const peer=selected();moodResident=peer?.id||'';moodAt=performance.now()+12000;
        moodReply=['blue','sad','tired','angry','sulky'].includes(id)?'calm':'happy';
        const subdued=moodReply==='calm';
        note=peer?(subdued?({wave:'조금 떨어져 손을 들어 보여요.',bound:'옆에 와서 풀잎을 만지작거려요.',beside:'말없이 곁에 앉아요.'}[peer.life?.greeting]||'곁에 앉아요.'): '눈이 마주치자 작게 웃어요.'):'잠깐 그 표정으로 마을을 바라봐요.';
        if(peer)note=nameWith(peer.name,'은','는')+' '+note;
        page='scene';action='idle';renderScene();startClock();
      },'vv-chip');
      b.setAttribute('aria-pressed',String(id===playerMood));row.append(b);
    }
    panel.append(row,button('mood-clear','편한 얼굴로',()=>{playerMood='';moodResident='';note='';returnScene('express');}));
  }
  function neighbours(){
    const panel=shelled(subpage('neighbours','이웃 수첩','neighbours'));
    window.KkulBonds.page(panel,world);
  }
  function calendar(){
    const panel=subpage('calendar','마을 달력','calendar'),book=el('div','vv-activity-list');
    const featured=world.life?.festivals||[];
    for(const f of featured)book.append(button('festival-'+f.id,f.title+', '+placeName(f.place),()=>{
      travel(f.place);
      if(f.id==='tree'||f.id==='snow'){cfg.openMail?.();return;}
      perform(f.place==='forest'?'read':f.place==='shore'?'fish':f.place==='garden'&&!world.quiet?'picnic':'tea');
    },'vv-list-button'));
    // Days agreed with residents in a group room. Only the date, the kind of outing and who comes are kept.
    for(const p of window.KkulTurn?.promises?.()||[]){
      const [y,m,d]=p.date.split('-').map(Number),when=new Date(y,m-1,d),who=p.members.map(id=>world.residents.find(r=>r.id===id)?.name).filter(Boolean).join(', ');
      const today=p.date===world.dayKey, where=p.place||'garden';
      book.append(button('promise-'+p.date,m+'월 '+d+'일 '+'일월화수목금토'[when.getDay()]+'요일 · '+placeName(where)+'\n'+
        who+' · '+p.label+(today?' (오늘)':''),()=>{
          travel(where,p.members[0]);
          if(!today||world.quiet)return;
          const present=new Set(presentFigures().map(f=>f.id));
          if(!p.members.every(id=>present.has(id))){
            note=world.hour>=9&&world.hour<18?'아직 다 모이지 않았어요. 먼저 둘러볼까요.':'낮에 이곳에서 만나요.';
            renderScene(true);return;
          }
          residentId=p.members[0];party=p.members.slice();perform('picnic');
        },'vv-list-button'));
    }
    const archive=el('details','vv-doors');archive.append(el('summary','','다른 계절의 자리'));
    for(const [season,entry] of Object.entries(KkulRhythm.seasons)){
      archive.append(button('season-'+season,season+', '+entry[0],()=>{travel(entry[1]);perform(entry[1]==='shore'?'fish':entry[1]==='forest'?'read':'tea');},'vv-list-button'));
    }
    const dates=el('details','vv-doors');dates.append(el('summary','','주민 생일과 기념일'));
    for(const p of world.residents)dates.append(button('birthday-'+p.id,KkulRhythm.birthday[p.id].replace('-','월 ')+'일, '+p.name,()=>travel('house:'+p.id),'vv-list-button'));
    dates.append(button('holiday-tree','겨울 편지 나무와 우체통',()=>{travel('square');cfg.openMail?.();},'vv-list-button'),
      button('holiday-newyear','새해의 첫 찻잔',()=>{travel('cafe');perform('tea');},'vv-list-button'),
      button('holiday-home','이사 온 날의 돗자리',()=>{travel('garden');perform(world.quiet?'sit':'picnic');},'vv-list-button'));
    shelled(panel);
    if(!book.children.length)book.append(emptyState('calendar','오늘 잡힌 일은 아직 없어요. 주민과 약속을 하면 이곳에 적혀요.'));
    panel.append(book,archive,dates);
  }
  function developerClock(panel){
    if(!window.KkulMode?.dev)return;
    const d=el('details','vv-doors');d.append(el('summary','','개발용 풍경 미리보기'));
    const time=el('input','vv-letter');time.type='datetime-local';time.style.minHeight='44px';
    const defaultDate=new Date(KkulRhythm.preview?.time||Date.now());
    time.value=new Date(defaultDate.getTime()-defaultDate.getTimezoneOffset()*60000).toISOString().slice(0,16);
    time.setAttribute('aria-label','마을의 현지 날짜와 시각');
    const weather=el('select','vv-chip');weather.setAttribute('aria-label','마을 날씨');
    for(const value of ['맑음','구름','비','눈','안개','바람'])weather.add(new Option(value,value));
    weather.value=KkulRhythm.preview?.weather||world.weather;
    d.append(time,weather,button('preview-clock','이 풍경 열기',()=>{if(!time.value)return;KkulRhythm.previewAt(time.value,weather.value);travel(place);},'vv-soft'),
      button('reset-clock','실제 시각으로',()=>{KkulRhythm.previewAt(null);travel(place);},'vv-link'));
    panel.append(d);
  }
  function activities() {
    if(world.quiet){
      const calm=[['sit','가만히 앉기'],['loaf','조용히 있기'],['rain',world.weather==='비'?'가만히 빗소리 듣기':'바깥 소리 듣기']];
      if(place==='hill')calm.unshift(['stars','별 바라보기']);
      const quiet=el('div','vv-activity-list');
      calm.forEach(([id,word])=>quiet.append(button('more-'+id,word,()=>actWithResident(id),'vv-list-button')));
      return quiet;
    }
    const set = [['sit','가만히 앉기'], ['walk','천천히 걷기']];
    if (place === 'shore'||place==='lake') set.unshift(['fish','낚싯대 드리우기']);
    if (place === 'hill') set.unshift(['stars',world.quiet?'별 바라보기':'하늘 바라보기']);
    if (place === 'home' || place.startsWith('house:')) set.unshift(['cook','쿠키 굽기']);
    set.push(['tea','차 마시기'],['read','책 펼치기'],['loaf','뒹굴거리기'],['rain',world.weather==='비'?'가만히 빗소리 듣기':'바깥 소리 듣기']);
    if(!world.quiet && !place.startsWith('house:') && place!=='home')set.push(['picnic','돗자리 펴기']);
    if (selected()) set.push(['listen',selected().partner?'둘의 이야기 듣기':'이야기 듣기'],['wave','손 흔들기'],['hug','살짝 안아주기'],['photo','함께 사진 찍기']);
    if(selected()&&!world.quiet)set.push(['ensemble','나무 건반 같이 치기']);
    const list = el('div','vv-activity-list');
    set.forEach(([id,word]) => list.append(button('more-'+id,word,()=>actWithResident(id),'vv-list-button')));
    if (selected() && !world.quiet) list.append(button('values','오늘 마음이 가는 쪽',values,'vv-list-button'));
    return list;
  }
  function values() {
    const friend=selected(); if(!friend || getWorld().quiet) {returnScene('actions');return;}
    const panel=subpage('values','오늘 마음이 가는 쪽','actions');
    panel.append(el('p','vv-memory-voice',friend.name+' “지금 시간을 조금 내어 준다면, 뭐랑 보내고 싶어?”'));
    const options=el('div','vv-activity-list');
    options.append(
      button('value-solo','잠깐 나 혼자 있는 시간',()=>{residentId='';perform('sit');},'vv-list-button'),
      button('value-company','누군가와 같이 있는 시간',()=>perform('tea'),'vv-list-button'),
      button('value-walk','좋아하던 산책',()=>perform('walk'),'vv-list-button')
    );
    panel.append(options);
  }
  // The sign on the shore opens the 3D tea house. The spot is kept so the village can
  // be reopened exactly there when the 3D scene closes.
  let brookFrom=null;
  // The way back from the tea house is the foot of the shore sign, wherever the walk to it began.
  // The square, the lane, the tea house and my home are walked in 3D. Stepping from a neighbouring area into the
  // square continues there, on the matching side. The pixel square stays reachable from the map for comparison.
  const squareSides={hill:'north',garden:'east',meadow:'south',cafe:'west'};
  function enterVillage3d(from){
    const side=squareSides[from],scene=window.Kkul3Village;
    if(!side||cfg?.handoff3d===false||typeof scene?.open!=='function'||scene.supported?.()!==true)return false;
    brookFrom={place:from,x:Math.round(position.x),y:Math.round(position.y)};
    try{sessionStorage.setItem('kkuljam.village.brook.v1',JSON.stringify(brookFrom));}catch(_){}
    stopWalking();
    scene.open({exit:side,from:brookFrom});
    return true;
  }
  function standAtBrookSign(){
    const door=window.KkulWorld?.portal?.('brook');
    if(!door||place!=='shore')return;
    position={x:door.outside.x,y:door.outside.y};facing='front';
    KkulJourney.reset('shore',position.x,position.y);
  }
  function openBrook(){
    const scene=window.Kkul3Village;
    // The village is 2D (decided 2026-12-10). The 3D tea house stays switched off and is never offered or mentioned.
    if(typeof scene?.open!=='function'||scene.supported?.()!==true)return false;
    brookFrom={place,x:Math.round(position.x),y:Math.round(position.y)};
    try{sessionStorage.setItem('kkuljam.village.brook.v1',JSON.stringify(brookFrom));}catch(_){}
    stopWalking();
    scene.open({from:brookFrom});
    return true;
  }
  function returnFromBrook(){
    if(!cfg)return false;
    let spot=brookFrom;
    if(!spot)try{spot=JSON.parse(sessionStorage.getItem('kkuljam.village.brook.v1'));}catch(_){}
    if(!spot)spot=window.Kkul3Village?.origin?.()||null;
    const target=spot&&typeof spot.place==='string'&&places.includes(spot.place)?spot.place:'shore';
    show(target);
    if(spot&&spot.place===target&&Number.isFinite(spot.x)&&Number.isFinite(spot.y)&&KkulJourney.outdoor(target)){
      const open=KkulWorld.walkPoint(target,spot.x,spot.y);
      position={x:open.x,y:open.y};facing='front';
      KkulJourney.reset(target,position.x,position.y);
      renderScene();
    }
    brookFrom=null;try{sessionStorage.removeItem('kkuljam.village.brook.v1');}catch(_){}
    return true;
  }
  // Arrive on the island from a 3D path end, at the matching spot, with whoever was walking along.
  function arriveAt(target,x,y){
    if(!cfg)return false;
    const dest=typeof target==='string'&&places.includes(target)?target:'shore';
    show(dest);
    if(Number.isFinite(x)&&Number.isFinite(y)&&KkulJourney.outdoor(dest)){
      const open=KkulWorld.walkRoute(dest,{x,y},{x,y}).at(-1)||KkulWorld.walkPoint(dest,x,y);
      position={x:open.x,y:open.y};facing='front';
      KkulJourney.reset(dest,position.x,position.y);
    }
    adoptCompanion();
    renderScene();
    return true;
  }
  // One pocket for both worlds. A thing found in the 3D village counts once a day, like on the island.
  function collect(item,opts={}){
    if(!cfg||typeof item!=='string'||!item)return {ok:false,already:false};
    if(!active||!world)world=getWorld();
    const where=typeof opts.place==='string'&&opts.place?opts.place:'square';
    // Saved pickup ids are lowercase words joined by dashes; anything else would be dropped when the save is read back.
    const tidy=v=>String(v).toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-+|-+$/g,'');
    const source='find-'+(tidy(opts.source||'')||tidy(item)+'-at-'+tidy(where));
    // the guide's sentence for a first find goes back to whoever asked, to be shown with their own words
    const ok=collectOnce(source,item),page=takePage();
    if(ok&&typeof opts.resident==='string'&&pronouns.has(opts.resident)&&window.KkulKeepsakes){
      const label=window.KkulVillageCraft?.labels?.[item]||'물건';
      try{window.KkulKeepsakes.add({kind:'moment',resident:opts.resident,from:'together',place:where,action:'pick',
        title:'주운 '+label,text:'함께 주운 물건이에요.',source:['pick',world.dayKey,opts.resident,where,source].join('/')});}catch(_){}
    }
    return {ok,already:!ok,page:ok?page:''};
  }
  function pocket(){return [...(readRoom().bag||[])];}
  // What my room looks like, for the 3D home: the same quilt, lamp and fabric choices.
  function homeLook(){
    const r=readRoom(),plan=window.KkulWorld.furniturePlan(r.placement,r.furniture)||{};
    return {orchard:r.orchard,ornaments:T.placedAt(r,'home'),quilt:r.quilt||'sage',lamp:r.lamp==='off'?'off':'on',glow:r.lamp==='off'?(r.lastLamp||'honey'):r.lamp||'honey',pajamas:!!r.pajamas,
      tones:{chair:plan.chair?.tone||'sage',rug:plan.rug?.tone||'sage',light:plan.light?.tone||'sage'}};
  }
  function setHome(change={}){
    if(change.lamp!=='on'&&change.lamp!=='off')return homeLook();
    room=readRoom();
    if(change.lamp==='off'&&room.lamp!=='off'){room.lastLamp=room.lamp;room.lamp='off';saveRoom();}
    else if(change.lamp==='on'&&room.lamp==='off'){room.lamp=room.lastLamp||'honey';saveRoom();}
    return homeLook();
  }
  function travel(destination, preferred, via) {
    if(overlay.dataset.bedside&&destination!=='home'){cfg.enterHome();return;}
    if(destination==='home'&&!overlay.dataset.bedside&&cfg.enterHome){cfg.enterHome();return;}
    // The tea house is the 3D scene: stand at the shore sign first, then go in.
    if(destination==='brook'){travel('shore',preferred,via);standAtBrookSign();openBrook();return;}
    window.KkulSocial?.closeField(true);
    clearJoint();
    const from=place;
    // A walk is not permission to enter the player's room.
    if(destination==='home'&&trail&&!window.KkulCollection?.guests?.().includes(trail.id))releaseCompanion();
    parted=null;
    stopWalking();position={x:57,y:101};direction=1;facing='front';party=[];engaged='';touched='';showShortcuts=false;
    sceneEpoch=performance.now();elapsed=0;frame=0;
    note=''; action='idle'; page='scene'; photoInSession=''; mediaCaption=''; stopSound();
    place=destination;
    cafeVisit=place==='cafe-room'?Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9):null;
    recentVisit=[];
    world = getWorld();
    gathered=collectedToday(room,world.dayKey);
    const outside=KkulJourney.outdoor(place),landing=outside?KkulIsland.arrival(place):null;
    if(landing)position=KkulWorld.walkPoint(place,...landing);
    const entering=KkulWorld.portal?.(place),leaving=KkulWorld.portal?.(from);
    if(entering)position={...entering.inside};
    else if(via&&leaving?.exterior===place)position={...leaving.outside};
    else if(via){
      const exit=site().objects.find(s=>s.action==='travel'&&s.dest===from);
      if(exit)position=KkulWorld.walkPoint(place,exit.x+(exit.x<30?13:exit.x>160?-13:0),exit.y+13);
    }else if(window.KkulJourney?.outdoor(place)){
      // Arrive on open ground instead of on top of a neighbour who is already there.
      const crowd=presentFigures(),free=spot=>crowd.every(f=>Math.abs(f.x-spot.x)>=21||Math.abs(f.y-spot.y)>=22);
      const open=[[0,0],[-17,7],[17,9],[0,19],[-29,15],[35,17],[0,33]].map(([dx,dy])=>KkulWorld.walkPoint(place,landing[0]+dx,landing[1]+dy))
        .find(spot=>{
          if(!free(spot))return false;
          const landing=KkulWorld.walkRoute(place,spot,spot).at(-1); // moved aside when the spot is inside furniture
          return landing&&landing.x===spot.x&&landing.y===spot.y;
        });
      if(open){position=open;KkulJourney.reset(place,open.x,open.y);}
    }
    if(trail){
      const toFriend=KkulWorld.walkRoute(place,position,{x:position.x+(position.x>95?-22:22),y:position.y},room.placement);
      const foot=toFriend.at(-1)||position;
      window.KkulSocial?.moveHeld(trail.id,place,foot,'옆에서 걸음을 맞춰요');
      trail=KkulJourney.makeTrail(trail.id,place,foot,position,room.placement);
      placeCompanion(world);action='walk';
      if(place==='home'&&window.KkulCollection?.guests().includes(trail.id)){
        releaseCompanion();world=getWorld();action='idle';
      }
    }
    KkulJourney.reset(place,position.x,position.y);KkulRhythm.enter(world,place);
    const residents = here();
    residentId = (residents.find(r => r.id === preferred) || residents.find(r=>r.id===companion()) || residents.find(r => r.id===destination.slice(6)) || residents[0])?.id || '';
    // A remembered visit can surface quietly in conversation. Never interrupt simply arriving.
    renderScene(); startClock();
    arrive();
    overlay.scrollTop = 0;
    if (active) focusControl('');
  }
  // Map and door travel fade the new place in with a few steps. Walking over a tile edge never comes here.
  function arrive(){
    const figure=overlay?.querySelector('.vv-figure');
    if(!figure||reduced.matches)return;
    figure.classList.remove('vv-arrive');void figure.offsetWidth;figure.classList.add('vv-arrive');
    setTimeout(()=>figure.classList.remove('vv-arrive'),400);
  }
  function map() {
    const panel = subpage('map','마을 지도','top');
    const list=el('div','vv-island-map');list.setAttribute('aria-label','마을의 남북과 동서, 위가 북쪽');
    for(const id of KkulJourney.order){
      const b=button('go-'+id,'',()=>{
        if(id===place){page='scene';renderScene();startClock();arrive();return;}
        if(!KkulJourney.outdoor(place)||!KkulJourney.outdoor(id)||joint||reduced.matches){travel(id);return;}
        window.KkulSocial?.closeField(true);
        page='scene';action=trail?'walk':'idle';note=placeName(id)+' 쪽으로 걸어가요.';renderScene();startClock();arrive();
        const from={x:worldFeet(),y:worldY()};
        walkTo(57,101,null,id);
        // no way on foot from here (shut in, or already there): go as before
        setTimeout(()=>{if(active&&page==='scene'&&place!==id&&Math.hypot(worldFeet()-from.x,worldY()-from.y)<1)travel(id);},700);
      },'vv-island-cell'),thumb=el('canvas','');
      b.setAttribute('aria-label',placeName(id)+(place===id?', 현재 위치':''));
      const ground=canvasFor('');ground.width=192;ground.height=256;thumb.width=192;thumb.height=256;
      KkulWorld.draw(thumb,{world,place:id,ground,tileHeight:256,player:false,action:'idle',garden:room.garden,orchard:room.orchard,craft:room.craft});
      const merged=document.createElement('canvas');merged.width=192;merged.height=256;
      const brush=merged.getContext('2d');brush.drawImage(ground,0,0);brush.drawImage(thumb,0,0);
      merged.setAttribute('aria-hidden','true');b.append(merged,el('span','',placeName(id)));
      if(place===id){
        b.setAttribute('aria-current','location');
        const pin=el('i','vv-island-pin');pin.style.left=(position.x/192*100)+'%';pin.style.top=(position.y/256*100)+'%';
        pin.setAttribute('aria-label','현재 위치');b.append(pin);
      }
      list.append(b);
    }
    const door=!KkulJourney.outdoor(place)&&KkulWorld.portal?.(place);
    const doorCell=door&&list.querySelector('[data-v="go-'+door.exterior+'"]');
    if(doorCell){
      const pin=el('i','vv-island-pin');pin.style.left=(door.outside.x/192*100)+'%';pin.style.top=(door.outside.y/256*100)+'%';
      pin.setAttribute('aria-label',placeName()+' 안, 현재 위치');doorCell.append(pin);
      doorCell.setAttribute('aria-current','location');doorCell.setAttribute('aria-label',placeName(door.exterior)+', 지금 '+placeName()+' 안에 있어요');
    }
    panel.append(list);
    const doors = el('details','vv-doors');
    doors.open = place.startsWith('house:');
    doors.append(el('summary','','주민들 집'));
    const houses = el('div','vv-houses');
    world.residents.forEach(r => {
      const id = 'house:'+r.id;
      const b = button('house-'+r.id,'',()=>travel(id,r.id),'vv-house-link');
      const info=el('span','vv-house-copy');
      const address=KkulIsland.district(r.id),street=placeName(address);
      info.append(el('strong','',r.name+'네 집'),el('small','',street));
      const where=place===id?'지금 여기':r.place===id?'집에 있어':r.place===address?'집 근처에 있어':'지금은 '+placeName(r.place);
      info.append(el('small','vv-away',where));
      if(place===id)b.setAttribute('aria-current','location');
      b.append(face(r.id),info); houses.append(b);
    });
    doors.append(houses); panel.append(doors);developerClock(panel);
  }
  function garden(focusId = '') {
    const panel = subpage('garden','꽃밭 돌보기','garden'), intro = el('p','vv-guide','빈 흙에 심거나, 핀 꽃을 한 송이 가져가요.');
    const bed=canvasFor('vv-preview','지금 꽃밭에 심긴 꽃'); art(bed,'garden');
    panel.append(bed,intro);
    const chooser = el('div','vv-swatches');
    chooser.setAttribute('aria-label','심을 꽃');
    seeds.forEach(s=>{
      const b=button('seed-'+s,flowers[s],()=>{chosenSeed=s; garden('seed-'+s);},'vv-chip');
      b.setAttribute('aria-pressed',String(s===chosenSeed)); chooser.append(b);
    });
    const plots=el('div','vv-plots');
    room.garden.forEach((s,i)=>{
      const label = s ? flowers[s]+' 따기' : flowers[chosenSeed]+' 심기';
      const b=button('plot-'+i,'',()=>{
        if (s) {
          // The same as picking it in the scenery: into the hand, and what was carried goes into the pocket.
          const before=new Set(room.found||[]);
          T.stow(room);
          if(T.pick(room,{kind:s,place:'garden'},world.dayKey)){room.garden[i]=null;note=flowers[s]+' 한 송이를 꺾어 손에 들었어요.'+pageSince(before);}
        } else {room.garden[i]=chosenSeed; note=flowers[chosenSeed]+' 모종을 흙에 옮겨 심었어요.';}
        action=s?'pick':'plant'; saveRoom(); garden('plot-'+i);
      },'vv-plot');
      b.setAttribute('aria-label',(i+1)+'번째 자리, '+label); b.dataset.flower=s||'soil';
      b.append(el('span','vv-sprig'),el('strong','',s?flowers[s]:'빈 흙'),el('small','',s?'따기':'심기')); plots.append(b);
    });
    panel.append(chooser,plots);
    if (room.bag.some(s=>seeds.includes(s))) panel.append(el('p','vv-guide','꽃주머니: '+room.bag.filter(s=>seeds.includes(s)).map(s=>flowers[s]).join(', ')));
    if (note) panel.append(line(note));
    if (focusId) focusControl(focusId);
  }
  function post() {
    const person = selected(); if (!person) return;
    const panel = shelled(subpage('post',person.name+'에게 남기기','letter'));
    const message=el('textarea','vv-letter'); message.maxLength=300; message.rows=3; message.id='villageLetter';
    const label=el('label','vv-label','짧은 편지'); label.htmlFor=message.id;
    const reply=line('');
    const submit=button('send-letter','편지 건네기',()=>{
      const words=message.value.trim(); if (!words) return;
      reply.textContent=window.KkulKeepsakes.sendLetter(person.id,words);
      message.value=''; submit.disabled=true;
    },'vv-soft');
    submit.disabled=true;
    message.addEventListener('input',()=>{submit.disabled=!message.value.trim();});
    panel.append(label,message,el('p','vv-guide',window.KkulKeepsakes.policy().keepsakes?'보내면 이 기기 추억 서랍에 담겨요.':'이번에만 주고받아요.'),submit,reply);
    const gifts=el('div','vv-gifts'), giftTitle=el('h3','vv-subhead','작은 선물');
    panel.append(giftTitle,gifts);
    const goods=[...new Set([T.held(room)?.kind,...room.bag].filter(Boolean))].map(id=>[id,bagNames[id]||T.label(id)]);
    goods.forEach(([id,name])=>{
      const choose=id==='print'&&room.things.filter(t=>t.kind===id&&['pocket','hand'].includes(t.at)).length>1;
      gifts.append(button('gift-'+id,choose?'사진 액자 고르기':name,()=>choose?inventory(id):giveItem(id),'vv-chip'));
    });
    if(!goods.length)gifts.append(emptyState('gift','건넬 물건이 아직 없어요. 풍경에서 주워 오면 이곳에 놓여요.'));
    const recollection=window.KkulKeepsakes.recall(person.id);
    if (recollection) panel.append(el('p','vv-memory-voice',recollection));
  }
  function previewArea(canvas,target,opts={}){
    const scene={world:{...world,residents:[]},player:false,resident:'',party:[],action:'idle',destination:null,joint:null,...opts};
    if(!KkulJourney.outdoor(target)){art(canvas,target,scene);return;}
    const ground=document.createElement('canvas'),actors=document.createElement('canvas');
    ground.width=actors.width=canvas.width=192;ground.height=actors.height=canvas.height=256;
    art(actors,target,{...scene,tileHeight:256,ground});
    const ctx=canvas.getContext('2d');ctx.drawImage(ground,0,0);ctx.drawImage(actors,0,0);
  }
  const craftAPI={subpage,button,wardrobe,garden,preview:previewArea,room:()=>room,world:getWorld,bag:inventory,
    change(edit){
      room=readRoom();const before=new Set(room.found||[]);
      if(!edit(room))return false;
      T.adopt(room);pendingPage=T.pages(room,before);saveRoom();return true;
    },
    takePage,
    previewPlacement(canvas,area,index){previewArea(canvas,area,{craft:{...room.craft,placed:room.craft.placed.filter((_,i)=>i!==index)}});},
    finish(words){note=words;page='scene';action='idle';renderScene();startClock();}
  };
  // Look up today's actual patches, including the player's planted beds. Do not
  // route a catalogue entry through furniture, a joint pose, or a harvested patch.
  function foragePlaces(saved,w){
    const found=new Map(),used=collectedToday(saved,w.dayKey);
    if(joint||picking||!KkulJourney.outdoor(place))return found;
    for(const area of new Set([place,'garden','forest','lake','shore','hill','meadow','square','homes','cafe'])){
      const candidates=[...T.objects(area,w,saved,used),...KkulVillageCraft.spots(area,w)];
      for(const spot of candidates){
        if(!(spot.id.startsWith('find-')||spot.action==='pluck')||used.has(spot.id)||found.has(spot.craft))continue;
        found.set(spot.craft,{...spot,area,where:placeName(area)});
      }
    }
    return found;
  }
  function seekItem(kind){
    room=readRoom();world=getWorld();
    const spot=foragePlaces(room,world).get(kind);
    if(!spot){inventory();return;}
    resetAction();returnScene('bag');
    const goal=KkulWorld.walkPoint(spot.area,spot.x,spot.y+11);
    walkTo(goal.x,goal.y,()=>{
      if(!active||page!=='scene'||joint)return;
      room=readRoom();world=getWorld();gathered=collectedToday(room,world.dayKey);
      const here=place===spot.area&&site().objects.find(o=>o.id===spot.id&&o.craft===kind);
      if(!here||Math.hypot(spot.x-position.x,spot.y-position.y)>25||gathered.has(spot.id)){
        note='여기서는 손이 닿지 않아요.';renderScene();return;
      }
      beginPick(here);
    },spot.area);
  }
  // The story can use a loose piece, or one already given to Miyu. A wrapped
  // or displayed piece still belongs to its present owner and needs to be fetched.
  function mirrorPiece(commit=false){
    const saved=readRoom(),held=T.held(saved);
    const piece=held?.kind==='frame-piece'?held:saved.things.find(r=>r.at==='pocket'&&r.kind==='frame-piece');
    if(!piece){
      const gift=saved.things.find(r=>r.at==='with'&&['frame-piece','parcel-frame-piece'].includes(r.kind));
      if(gift)return gift.to==='miyu'?'received':'remembered';
      return null;
    }
    if(commit){
      if(piece.at==='pocket')saved.bag.splice(saved.bag.indexOf(piece.kind),1);
      saved.things.splice(saved.things.indexOf(piece),1);
      room=saved;saveRoom();
    }
    return 'piece';
  }
  function inventory(prefer=''){
    const panel=subpage('bag','내 주머니','bag');
    room=readRoom();
    const friend=selected();
    KkulPocket.open(panel,room,{
      el,button,craftAPI,take:takeFromPocket,give:giveItem,prefer,
      finds:foragePlaces(room,world),seek:seekItem,notice:takePage(),
      friend:!joint&&friend&&presentFigures().some(f=>f.id===friend.id)?friend:null,
      stow(id){
        room=readRoom();
        if(T.held(room)?.id===id&&T.stow(room))saveRoom();
        inventory();
      }
    });
    const pile=el('details','kp-extra');
    pile.append(el('summary','','옷장 · 사진첩 · 물건을 둔 곳'));
    // Where the things that left the pocket are now: in my room, in the garden, or in a resident's house.
    const away=room.things.filter(r=>r.at==='with');
    for(const owner of [...new Set(away.map(r=>r.to))]){
      const names=[...new Set(away.filter(r=>r.to===owner).map(r=>T.label(r.kind)))].join(', ');
      if(pronouns.has(owner))pile.append(el('p','vv-guide',pronouns.get(owner).name+'네 집에 내가 준 '+nameWith(names,'이','가')+' 놓여 있어요.'));
    }
    for(const [area,words] of [['home','내 방에 '],['garden','꽃밭에 ']]){
      const names=[...new Set(T.placedAt(room,area).map(r=>T.label(r.kind)))].join(', ');
      if(names)pile.append(el('p','vv-guide',words+nameWith(names,'을','를')+' 놓아 두었어요.'));
    }
    panel.append(pile);
    const list=el('nav','vv-activity-list');list.setAttribute('aria-label','주머니에서 열기');
    list.append(button('pocket-wardrobe','내 옷장',wardrobe,'vv-list-button'),
      button('pocket-room','내 방 가구 옮기기',()=>decor(),'vv-list-button'),
      button('pocket-album','사진과 주고받은 선물',()=>album('album'),'vv-list-button'));
    KkulVillageCraft.bagFooter(list,craftAPI);pile.append(list);
  }
  function giveItem(id,thingId){
    const p=selected();if(!p||!presentFigures().some(f=>f.id===p.id))return;
    const inHand=T.held(room=readRoom());
    if(inHand?.kind!==id||(thingId&&thingId!==inHand.id)){
      if(!equip(id,thingId)){if(page==='bag')inventory();return;}
    }
    startJoint('gift',false,id);
  }
  function receiveCookie(id){
    room=readRoom();world=getWorld();
    const p=world.residents.find(r=>r.id===id);
    if(!active || page!=='scene' || residentId!==id || p?.work!=='cookie' || p.place!==place || room.cookieDay===world.dayKey)
      return {ok:false,label:'오늘 그 접시에서 꺼낼 쿠키가 없어요.'};
    const before=new Set(room.found||[]);
    room.bag.push('paw-cookie');room.cookieDay=world.dayKey;const page=pageSince(before);saveRoom();
    note='“봐 봐. 이쪽에 내 발가락 네 개.” 나비가 건넨 쿠키를 주머니에 넣었어요.'+page;
    window.KkulKeepsakes.add({kind:'gift',resident:id,title:bagNames['paw-cookie'],place,from:'friend',source:'bakery/'+world.dayKey});
    action='gift';giftType='paw-cookie';renderScene();startClock();
    return {ok:true,label:'나비의 앞발 쿠키를 받았어요.',placeId:place};
  }
  function joinActivity(id,next){
    const meeting=()=>{
      world=getWorld();const p=world.residents.find(r=>r.id===id);
      return active && page==='scene' && !world.quiet && residentId===id && p?.place===place && p.work===next;
    };
    const absent={ok:false,label:'지금은 같은 자리에 있지 않아요.'};
    if(!['walk','tea','read','photo'].includes(next)||!meeting())return absent;
    const spot=presentFigures().find(person=>person.id===id);
    if(!spot)return absent;
    if(jointKinds.has(next)){
      if(joint)return {ok:false,label:'지금 같이 있는 중이에요.'};
      startJoint(next,false);return {ok:true,label:pronouns.get(id).name+' 곁으로 가요.',placeId:place};
    }
    visitSpot(spot,()=>{
      if(meeting())perform(next,true);
      else {note=absent.label;renderScene();}
    });
    return {ok:true,label:pronouns.get(id).name+' 곁으로 가요.',placeId:place};
  }
  function joinWalk(id){return joinActivity(id,'walk');}
  function wardrobe(){
    if(!window.KkulAvatar)return;
    const previous=KkulAvatar.get(),firstFitting=KkulAvatar.isNew();
    openingWardrobe=true;
    try{
      window.KkulAvatar.open((avatar,saved)=>{
        cfg.open('villageOv');page='scene';world=getWorld();room=readRoom();
        const changed=Object.keys(previous).some(k=>k!=='name'&&previous[k]!==avatar[k]);
        if(saved&&room.pajamas&&(!firstFitting||changed)){room.pajamas=false;saveRoom();}
        note=saved&&changed?'옷장에서 갈아입었어요.':'옷장 문을 닫았어요.';
        renderScene();startClock();focusControl('');
      });
    }finally{openingWardrobe=false;}
  }
  function homeFixture(id){
    const spot=site().objects.find(o=>o.id===id);if(!spot)return;
    if(page!=='scene'){page='scene';renderScene();startClock();}
    visitSpot(spot);
  }
  function bedtime(){
    const panel=subpage('bedtime','내 방의 밤','bedtime');
    const list=el('div','vv-activity-list');
    list.append(button('bed-lamp',room.lamp==='off'?'작은 불 켜기':'불 끄고 쉬기',()=>{
      room.lamp=room.lamp==='off'?'honey':'off';saveRoom();page='scene';note=room.lamp==='off'?'창에 비친 달빛만 남겨 뒀어요.'+bedStep('lamp'):'침대 옆 작은 불을 켰어요.';renderScene();startClock();
    },'vv-list-button'));
    for(const [id,text] of [['pajamas','잠옷으로 갈아입기'],['wash','세수하기'],['sleep','이불 속에 눕기']])
      list.append(button(id,text,()=>id==='pajamas'?perform(id):homeFixture(id==='wash'?'sink':'bed'),'vv-list-button'));
    if(room.pajamas)list.append(button('day-clothes','평소 옷 입기',()=>{
      room.pajamas=false;saveRoom();action='idle';note='평소 옷으로 갈아입었어요.';returnScene('bedtime');
    },'vv-list-button'));
    list.append(button('wardrobe','옷장 열기',wardrobe,'vv-list-button'));
    if(cfg.goodnight)list.append(button('goodnight','잘 자, 한마디 보내기',goodnight,'vv-list-button'));
    panel.append(list);
  }
  function goodnight(){
    const panel=subpage('goodnight','누구에게 잘 자라고 할까?','bedtime');
    const list=el('div','vv-shortcuts');
    window.KkuljamCompanions.list.forEach(friend=>{
      const b=button('goodnight-'+friend.id,friend.name,()=>{
        const sent=cfg.goodnight(friend.id);
        action='sleep';position={x:148,y:63};note=sent===false?'지금은 문자를 보낼 수 없어요.':friend.name+'에게 잘 자라고 보냈어요.';
        page='scene';renderScene();startClock();focusControl('rest');
      });
      b.prepend(face(friend.id));list.append(b);
    });
    panel.append(list);
  }
  function stopSound() {
    clearInterval(soundTimer); clearTimeout(fadeTimer); soundTimer=0; fadeTimer=0;
    if (sound && sound.state!=='closed') sound.close().catch(()=>{});
    if (fading && fading.state!=='closed') fading.close().catch(()=>{});
    sound=null; master=null; fading=null; tune='';
  }
  function quietSound() {
    if (!sound || !master) return;
    const context=sound, now=context.currentTime;
    clearInterval(soundTimer); soundTimer=0;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now+1);
    fading=context; sound=null; master=null; tune='';
    fadeTimer=setTimeout(()=>{
      if (context.state!=='closed') context.close().catch(()=>{});
      if (fading===context) fading=null;
    },1100);
  }
  function playSound(id) {
    const wasOn=tune===id;
    stopSound();
    if (wasOn) return;
    const C=window.AudioContext || window.webkitAudioContext;
    if (!C) {note='이 기기에서는 소리를 재생할 수 없어요.';return;}
    try {
      const context=new C(); sound=context; tune=id;
      const bus=context.createGain();
      master=bus;bus.gain.value=getWorld().quiet ? .5 : 1;bus.connect(context.destination);
      context.resume().catch(()=>{if(sound===context){stopSound(); if(page==='decor')decor();}});
      if (id!=='music') {
        const rate=22050,buffer=context.createBuffer(1,rate*8,rate),data=buffer.getChannelData(0);
        const smooth={rain:.73,fire:.988,water:.96,room:.995,leaves:.975}[id]??.975;
        let last=0,previous=0,pop=0;
        for(let i=0;i<data.length;i++){
          const phase=i/data.length*2*Math.PI,noise=Math.random()*2-1;
          last=smooth*last+(1-smooth)*noise;
          const swell=.65-.23*Math.cos((id==='water'?3:2)*phase)-.12*Math.sin(phase);
          const edge=Math.min(1,i/(rate*.06),(data.length-i)/(rate*.06));
          const ripple=id==='water'?(last-previous)*(.5+.5*Math.sin(5*phase))*.17:0;
          if(id==='fire')pop=Math.random()<.00015 ? .046 : pop*.995;
          data[i]=edge*(last*swell*(id==='rain'?.17:.4)+ripple+pop*noise);previous=last;
        }
        const src=context.createBufferSource(); src.buffer=buffer; src.loop=true; src.connect(bus); src.start(); return;
      }
      const slot=world?.slot||'afternoon';
      const tones=slot==='night'?[196,246.94,220,164.81]:slot==='evening'?[220,261.63,329.63,293.66,246.94]:
        slot==='morning'?[329.63,392,440,392,293.66]:[261.63,329.63,392,329.63,293.66,261.63,196,246.94];
      let beat=0;
      function ring(){
        const t=context.currentTime, osc=context.createOscillator(),gain=context.createGain();
        osc.frequency.value=tones[beat++%tones.length]; osc.type='sine';
        gain.gain.setValueAtTime(.0001,t); gain.gain.exponentialRampToValueAtTime(.035,t+.04); gain.gain.exponentialRampToValueAtTime(.0001,t+1.45);
        osc.connect(gain);gain.connect(bus);osc.start(t);osc.stop(t+1.5);
      }
      ring(); soundTimer=setInterval(ring,slot==='night'?3600:slot==='evening'?2850:2100);
    } catch (_) {stopSound(); note='지금은 소리를 재생할 수 없어요.';}
  }
  let chosenPiece='chair';
  function decor(focusId='',piece=chosenPiece) {
    if(Object.hasOwn(KkulWorld.pieceNames,piece))chosenPiece=piece;
    const panel=subpage('decor','방 꾸미기','decor');
    const thumbnail=canvasFor('vv-preview vv-floor','가구 배치. 가구를 끌거나 방향키로 옮겨요.');
    thumbnail.id='furnitureFloor';thumbnail.tabIndex=0;thumbnail.setAttribute('role','group');
    const guide=el('p','vv-guide','가구를 끌어 놓아요. 빈 바닥을 누르면 고른 가구가 거기로 가요.');
    panel.append(thumbnail,guide);
    const redraw=()=>{
      art(thumbnail,'home',{player:false,resident:'',action:'idle',party:[],frame:0,world:{...world,residents:[]}});
      const item=room.placement[chosenPiece],ctx=thumbnail.getContext('2d');
      const y=item.y-(chosenPiece==='light'?24:chosenPiece==='chair'?14:0);
      for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
        const x=item.x+dx*12,yy=y+dy*9;ctx.fillStyle='#fff8dc';ctx.fillRect(x-(dx>0?3:0),yy,4,1);ctx.fillRect(x,yy-(dy>0?3:0),1,4);
      }
      thumbnail.dataset.piece=chosenPiece;thumbnail.dataset.x=item.x;thumbnail.dataset.y=item.y;
      thumbnail.dataset.direction=item.dir;thumbnail.dataset.tone=item.tone;
    };
    const move=(x,y)=>{const f=room.placement[chosenPiece];f.x=Math.round(Math.max(15,Math.min(180,x)));f.y=Math.round(Math.max(65,Math.min(104,y)));redraw();};
    const point=e=>{const box=thumbnail.getBoundingClientRect();return {x:(e.clientX-box.left)*192/box.width,y:(e.clientY-box.top)*112/box.height};};
    let drag;
    thumbnail.onpointerdown=e=>{
      if(e.button!==0||drag)return;
      const pos=point(e);
      const hits=['light','chair','rug'].filter(id=>{
        const f=room.placement[id],cx=f.x,cy=f.y-(id==='light'?16:id==='chair'?13:0);
        return Math.abs(pos.x-cx)<(id==='rug'?25:14)&&Math.abs(pos.y-cy)<(id==='rug'?8:18);
      }).sort((a,b)=> (b===chosenPiece)-(a===chosenPiece));
      if(hits.length)chosenPiece=hits[0];
      const f=room.placement[chosenPiece];
      drag={id:e.pointerId,origin:{x:f.x,y:f.y},dx:hits.length?f.x-pos.x:0,dy:hits.length?f.y-pos.y:0};
      thumbnail.setPointerCapture(e.pointerId);
      move(pos.x+drag.dx,pos.y+drag.dy);
    };
    thumbnail.onpointermove=e=>{if(drag?.id===e.pointerId){const p=point(e);move(p.x+drag.dx,p.y+drag.dy);}};
    thumbnail.onlostpointercapture=thumbnail.onpointercancel=e=>{if(drag?.id===e.pointerId){move(drag.origin.x,drag.origin.y);drag=null;decor('piece-'+chosenPiece);}};
    thumbnail.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      const p=point(e);move(p.x+drag.dx,p.y+drag.dy);
      drag=null;saveRoom();decor('piece-'+chosenPiece);
    };
    function nudge(dx,dy){const f=room.placement[chosenPiece];move(f.x+dx,f.y+dy);saveRoom();}
    thumbnail.onkeydown=e=>{
      const d={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[e.key];
      if(d){e.preventDefault();nudge(...d);}
    };
    redraw();
    function controls(heading,id,options,current,select) {
      const group=el('fieldset','vv-field'); group.append(el('legend','vv-subhead',heading));
      const row=el('div','vv-swatches');
      Object.entries(options).forEach(([val,name])=>{
        const b=button(id+'-'+val,name,()=>{select(val); decor(id+'-'+val);},'vv-chip');
        if(id==='pal'&&val!=='solo'){
          const icon=el('canvas');icon.width=icon.height=24;icon.style.verticalAlign='middle';icon.setAttribute('aria-hidden','true');
          window.KkulOrchard.sprite(icon.getContext('2d'),'pal-'+val,0,0,24);b.prepend(icon);
        }
        b.setAttribute('aria-pressed',String(val===current));row.append(b);
      });
      group.append(row);panel.append(group);
    }
    controls('옮길 가구','piece',KkulWorld.pieceNames,chosenPiece,v=>{chosenPiece=v;});
    const bar=el('div','vv-swatches');bar.setAttribute('aria-label','가구 방향과 이동');
    for(const [id,label,dx,dy] of [['left','왼쪽',-4,0],['right','오른쪽',4,0],['up','위로',0,-3],['down','아래로',0,3]]){
      bar.append(button('nudge-'+id,label,()=>nudge(dx,dy),'vv-chip'));
    }
    bar.append(button('rotate','돌리기',()=>{const f=room.placement[chosenPiece];f.dir=(f.dir+1)%4;saveRoom();redraw();},'vv-chip'));
    panel.append(bar);
    controls('가구 색','fabric',Object.fromEntries(Object.entries(KkulWorld.fabrics).map(([id,pair])=>[id,pair[0]])),room.placement[chosenPiece].tone,v=>{room.placement[chosenPiece].tone=v;saveRoom();});
    if(chosenPiece==='chair'){
      const shortcuts=el('details','vv-nearby');shortcuts.append(el('summary','','의자 기본 자리'));
      const row=el('div','vv-swatches');
      for(const [id,label] of Object.entries(chairNames))row.append(button('chair-'+id,label,()=>{
        room.furniture=id;Object.assign(room.placement.chair,{x:KkulWorld.furniturePlan(null,id).chair.x,y:80});saveRoom();redraw();
      },'vv-chip'));
      shortcuts.append(row);panel.append(shortcuts);
    }
    if(window.KkulOrchard&&room.orchard){
      const O=window.KkulOrchard;
      const change=key=>v=>{room.orchard[key]=v==='solo'?'':v;saveRoom();};
      controls('산책 친구','pal',{solo:'혼자 걷기',...O.pals},room.orchard.pal||'solo',change('pal'));
      if(O.tricks[room.orchard.pal])panel.append(el('p','vv-guide',O.tricks[room.orchard.pal]));
      controls('벽지','wall',O.styles,room.orchard.wall,change('wall'));
      controls('바닥','floor',O.floor,room.orchard.floor,change('floor'));
      controls('창가 커튼','drape',O.styles,room.orchard.drape,change('drape'));
    }
    controls('창가 조명','lamp',lampNames,room.lamp,v=>{room.lamp=v;saveRoom();});
    controls('방에서 들리는 소리','tune',tuneNames,tune,playSound);
    controls('침대 이불','quilt',quilts,room.quilt,v=>{room.quilt=v;saveRoom();});
    if (tune) panel.append(button('mute','소리 끄기',()=>{stopSound();decor('tune-music');}));
    if(note) panel.append(line(note));
    if(focusId) focusControl(focusId);
  }
  function stopClock() { clearInterval(timer); timer=0; }
  const clockPeriod=()=>world.quiet||reduced.matches&&!KkulRhythm.signal?1000:100;
  function startClock() {
    stopClock();
    if (!active || page!=='scene' || document.hidden) return;
    const period=clockPeriod();
    minute=Math.floor(Date.now()/60000);
    timer=setInterval(()=>{
      if (!active || document.hidden || !overlay.classList.contains('on')) { stopClock(); return; }
      const now=Math.floor(Date.now()/60000);
      if (now!==minute) { minute=now; refresh(); }
      const c=overlay.querySelector('#villageScene');
      const revision=window.KkulVillageArt?.revision||0;
      // Neighbours notice the player during a shared walk too; only a shared activity or a talk keeps them away.
      const available=page==='scene'&&!window.KkulSocial?.shoreActive&&(action==='idle'||action==='walk'&&!!trail)&&!joint&&!engaged&&!touched&&!overlay.querySelector('details[open],.vs-field')&&!document.hidden;
      if(c&&page==='scene'&&(place==='home'||place==='garden'))admire();
      if(c&&page==='scene'&&!steering)refreshHint();
      // The hold of a shared activity is drawn by this clock, so its small exchanges are timed here too.
      if(c&&page==='scene'&&joint?.phase==='hold'&&joint.committed)jointBeat(joint);
      if(c&&KkulRhythm.tick(world,place,position,(performance.now()-sceneEpoch)/1000,available,reduced.matches,room.placement,gathered)){
        const hello=KkulRhythm.notice;
        if(hello?.showcase&&hello.offer==='care'&&!destination){
          const pal=KkulSocial.state(hello.id);
          direction=pal.x<position.x?-1:1;facing=direction<0?'left':'right';
          art(c);
          KkulSocial.openField(hello.id,false,'',true);
        }else renderScene();
      }else if(trail&&!destination&&page==='scene'&&!overlay.querySelector('.vs-field')&&(besideWalk()?.id||'')!==besideShown){
        const focused=document.activeElement?.dataset?.v;renderScene();if(focused)focusControl(focused);
      }
        if(!destination&&c&&((!reduced.matches&&!world.quiet)||revision!==lastArtRevision||window.KkulSocial)){
        elapsed=(performance.now()-sceneEpoch)/1000;
        frame=Math.floor(elapsed*7);art(c);lastArtRevision=revision;
      }
      if(period!==clockPeriod())startClock();
    },period);
  }
  function refresh() {
    if (!active || !world) return;
    const before=world, next=getWorld(), present=next.residents.find(r=>r.id===residentId);
    if(before.dayKey!==next.dayKey)gathered=collectedToday(room,next.dayKey);
    if (!before.quiet && next.quiet && sound) {
      quietSound();
      if (page==='decor') {note='방 안의 소리가 천천히 잦아들어요.';decor();}
    }
    if (page!=='scene') {world=next;return;}
    if(next.quiet&&joint&&['picnic','ensemble'].includes(joint.kind))finishJoint();
    else if(next.quiet&&['picnic','ensemble'].includes(action)){party=[];action='idle';note='';}
    world=next;
    if ((residentId && (window.KkulSocial?.physicalPlace(residentId)||present?.place)!==place) || (!residentId && action==='idle' && here().length)) {
      residentId=here()[0]?.id||'';
      action='idle';note='';photoInSession='';mediaCaption='';
    }
    if (before.slot!==next.slot || before.weather!==next.weather || before.quiet!==next.quiet ||
      before.residents.map(r=>r.place+r.activity).join()!==next.residents.map(r=>r.place+r.activity).join()) {
      const focused=document.activeElement?.dataset?.v;renderScene();if(focused)focusControl(focused);
    }
  }
  function rest() {
    if (!cfg) return;
    if(overlay.dataset.bedside)cfg.close();
    KkulRhythm.setIntent('나 이제 쉴게');
    window.KkulSocial?.closeField();
    clearJoint();
    releaseCompanion();parted=null;
    if (!active) {cfg.open('villageOv');active=true;}
    page='rest';stopWalking(); stopSound(); stopClock(); note=''; mediaCaption=''; photoInSession='';
    const pane=el('div','vv-still');
    // Three plain ways out: back into the village, to the first screen, or close the app. Nothing here nudges to stay.
    // By day a rest is a short break; say so, so nobody expects a silent village until the next morning.
    const brief=KkulRhythm.intent;
    const hint=brief&&brief.until-Date.now()<=91*60000?el('p','vv-rest-hint','낮에는 한 시간 반쯤 쉬어요. 그 뒤엔 마을이 다시 인사해요.'):null;
    pane.append(el('span','vv-rest-window'),title('편안히 쉬어요.'),...(hint?[hint]:[]),button('resume','마을로 돌아가기',()=>show('square'),'vv-return'),
      button('rest-home','첫 화면으로',()=>cfg.close('villageOv'),'vv-return'),
      button('rest-close','앱 닫기',()=>{
        if(cfg.closeApp?.()||pane.querySelector('.vv-rest-note'))return;
        const note=el('p','vv-rest-note','이 창은 직접 닫아 주세요.');note.setAttribute('role','status');pane.append(note);
      },'vv-return'));
    overlay.replaceChildren(pane);overlay.scrollTop=0; pane.querySelector('h2').focus({preventScroll:true});
    cfg.onRest?.();
  }
  // The home key still identifies the player's inventory and the visitors'
  // route. Its only UI is at the bedside, including these inline actions.
  function bedside(task){
    if(!cfg||!['decor','bedtime','play'].includes(task))return;
    cfg.useBedside();
    overlay.dataset.bedside=task;
    active=true;room=readRoom();
    travel('home',window.KkulCollection.arrivedGuests()[0]);
    if(task==='decor')decor();
    if(task==='bedtime')bedtime();
  }
  function advanceVisitors(){
    if(!cfg||active||document.hidden)return;
    // The drawer can be the very first screen used after starting the app.
    // Provide the same scene to route planning and furniture lookup.
    world=getWorld();
    window.KkulSocial?.advanceVisits(world);
  }
  function heldAtBedside(){
    const item=T.held(readRoom());
    return item?T.label(item.kind):'';
  }
  function show(destination='square',peer='',first='idle') {
    if (!cfg) return;
    if(destination==='home'&&cfg.enterHome){cfg.enterHome();return;}
    if(overlay.dataset.bedside)cfg.close();
    if (!active) cfg.open('villageOv');
    active=true; room=readRoom();
    // 'brook' is the 3D tea house: stand on the shore, then go in by the sign.
    const intoBrook=destination==='brook';
    if(intoBrook)destination='shore';
    if (!places.includes(destination) && !(destination.startsWith('house:') && pronouns.has(destination.slice(6)))) destination='square';
    travel(destination,peer);featured=peer||'';
    if(intoBrook){standAtBrookSign();openBrook();}
    else if (first==='sit') perform('sit');
  }
  // Start with both characters where they actually are. Only the resident approaches.
  function meetForNight(id,line) {
    if(!cfg||!window.KkulCare?.available()||joint||active&&(page!=='scene'||destination||trail||picking||overlay.querySelector('.vs-field')))return false;
    const pal=KkulWorld.snapshot(new Date(),cfg.worldOptions?.()||{}).residents.find(r=>r.id===id);
    if(!pal)return false;
    const area=KkulSocial.physicalPlace(id)||pal.place;
    if(area==='brook'||area==='home'&&(!active||place!=='home'))return false;
    if(!active||place!==area)show(area,id);
    if(!line||!KkulRhythm.beginCare(world,place,id,position,line))return false;
    startClock();
    return true;
  }
  function cancelCheckIn(){
    if(!KkulRhythm.signal&&KkulRhythm.notice?.offer!=='care')return false;
    KkulRhythm.dismiss();
    if(active&&page==='scene')renderScene(true);
    return true;
  }
  function back() {
    if(active&&overlay.querySelector('.kc-dock')){KkulSocial.closeField();return true;}
    if(active&&cancelCheckIn())return true;
    if(active&&overlay.dataset.bedside===page){cfg.enterHome();return true;}
    if (!active || page==='scene' || page==='rest') return false;
    if (page==='album' && albumView) {albumView.back();return true;}
    returnScene(returnControl);return true;
  }
  function leave() {
    if(openingWardrobe){stopWalking();stopClock();stopSound();window.KkulSocial?.closeField();return;}
    KkulRhythm.leave();
    window.KkulSocial?.closeField();
    clearJoint();
    releaseCompanion();gathered.clear();noticedBlooms.clear();admiring=null;
    active=false;trail=null;parted=null;stopWalking(); stopClock(); stopSound(); albumView=null; note=''; mediaCaption=''; photoInSession=''; rememberedMoments.clear();
    if (overlay) overlay.replaceChildren();
  }
  function reset() {
    window.KkulSocial?.reset();
    shown=null;touchedThing=null;tappedSeat=null;seatTopic=null;lastSeat='';lastWho='';pendingAsk=null;
    KkulRhythm.clear();playerMood='';moodResident='';moodReply='';
    leave(); room=defaults(); unsavedRoom=null;
    const cleared=window.KkulWorldSocial?.reset()!==false;
    try {localStorage.removeItem(key);return cleared;} catch (_) {return false;}
  }
  function mount(options) {
    cfg=options; overlay=document.getElementById('villageOv');room=readRoom();
    // Which ribbon a resident wears today comes from what the player gave them (village-things.js).
    window.KkuljamCompanions.wear?.(id=>{const d=new Date(),today=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      return room?window.KkulThings?.worn?.(room,id,today)||'':'';});
    window.KkulSocial?.configure({onTalk:id=>logVisit(id),onConversationEnd(){
      // what was said in the talk was a page on the shelf (village-skills.js): the scene says so now that it is over
      const said=active&&page==='scene'&&!joint&&action==='idle'?window.KkulSkills?.aside?.():null;
      if(said?.hush){
        // a worried answer was given in this talk: a line of the shelf left in the box, and the rest of its telling, is put away
        if(note&&window.KkulSkills.wrote?.(note)){window.KkulBonds?.read?.('','','');note='';renderScene();return;}
      }else if(said){
        if(here().some(r=>r.id===said.id))residentId=said.id;
        note=turnPages(said.text,said.id);renderScene();return;
      }
      if(active&&page==='scene'&&!joint&&!KkulRhythm.notice&&overlay.querySelector('[data-v="hello-offer"]'))renderScene(true);
    },onVisitorsChanged(){
      cfg.guestsChanged?.();
      if(!active||place!=='home'||page!=='scene'||joint)return;
      const residents=here();if(!residents.some(r=>r.id===residentId))residentId=residents[0]?.id||'';
      renderScene();
    },roomObjects(area){
      const layout=KkulWorld.layout(world,area,room.furniture,room.placement);
      if(area==='home')for(const seat of T.homeSeats(room.placement)){
        const object=layout.objects.find(o=>o.id===seat.id);
        if(object)object.seats=seat.seats;
      }
      return [...layout.objects,...T.objects(area,world,room,gathered)];
    },doAction(id,kind,object,act){
      if(!active||page!=='scene'||joint||!['sit','photo','hug','tea','walk','gift','water','invite','read','stars'].includes(kind))return;
      const peer=presentFigures().find(f=>f.id===id);
      if(!peer)return;
      residentId=id;
      if(['water','invite','read','stars'].includes(kind)){takeFieldOffer(id,kind,object);return;}
      // A thing that was named in talk: the one in the hand, or one taken out of the pocket.
      if(kind==='gift'){if(T.held(readRoom())?.kind===object)giveHeld(id);else giveItem(object);return;}
      const target=object&&site().objects.find(o=>o.id===object);
      if(object&&!target)return;
      // A seat that was named, and who was asked to sit on it.
      if(kind==='sit'&&act?.who&&target?.seats?.length){sitOn(id,target,act.who);return;}
      // The proposal named a seat or a table: go there with the resident, not to whatever is nearest.
      if(target){touched=object;startJoint(kind,false);return;}
      if(kind==='sit'&&act?.beside){startJoint('sit',true);return;}
      actWithResident(kind);
    }});
    // Walking keys work wherever the focus is while the scene is up, except in a text field or on a control that
    // takes the key itself.
    const sceneKey=(e,kind)=>{
      if(!sceneKeys||!active||page!=='scene'||!overlay.classList.contains('on')||e.ctrlKey||e.metaKey||e.altKey)return;
      const t=e.target instanceof Element?e.target:null;
      if(kind==='down'){
        if(t?.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
        if((e.key==='Enter'||e.key===' ')&&t?.closest('button,a[href],summary'))return;
      }
      if(sceneKeys[kind](e))e.preventDefault();
    };
    // In the capture phase, so that Escape closing a talk here is seen as handled by the page's own Escape (which leaves the village).
    document.addEventListener('keydown',e=>sceneKey(e,'down'),true);
    document.addEventListener('keyup',e=>sceneKey(e,'up'));
    window.addEventListener('blur',()=>sceneKeys?.release());
    const framing=new ResizeObserver(()=>{
      const canvas=active&&page==='scene'&&overlay.querySelector('#villageScene');
      if(canvas){KkulJourney.frame(canvas,place,position.x,position.y);paintWalk(false);fitHeading();}
    });
    framing.observe(overlay);
    // The overlay may stay the same size while its dialogue area changes.
    let watched=null;
    const followScene=()=>{
      const next=overlay.querySelector('.vv-figure:has(#villageScene)');
      if(next===watched)return;
      if(watched)framing.unobserve(watched);
      if(next)framing.observe(next);
      watched=next;
    };
    new MutationObserver(followScene).observe(overlay,{childList:true});
    followScene();
    document.addEventListener('visibilitychange',()=>{
      if (document.hidden) {stopWalking();stopSound();stopClock();}
      else if (active) {refresh();startClock(); if (page==='decor') decor();}
    });
    reduced.addEventListener('change',()=>{
      if(!active||page!=='scene')return;
      const goal=destination,callback=messageAfterWalk;
      if(goal&&reduced.matches){stopWalking();if(Number.isFinite(goal.worldX))settleAt(goal.worldX,goal.worldY);if(callback)callback();}
      if(page==='scene'){paintWalk();startClock();}
    });
    window.addEventListener('kkul-art-ready',()=>{
      if(active&&page==='scene')paintWalk();
      else if(active&&page==='decor')decor();
    });
    window.addEventListener('pagehide',()=>{stopWalking();stopSound();stopClock();});
    window.addEventListener('storage',ev=>{
      if (ev.key===key || ev.key===null) {
        room=readRoom();
        if(world)gathered=collectedToday(room,world.dayKey);
        if (active && page==='scene') renderScene();
        else if (active && page==='garden') garden();
        else if (active && page==='decor') decor();
      }
    });
  }
  function preview(canvas,world,place,resident) {
    const saved=readRoom();
    const scene={world,place,resident,garden:saved.garden,gathered:collectedToday(saved,world.dayKey),craft:saved.craft,things:saved.things,furniture:saved.furniture,placement:saved.placement,lamp:saved.lamp,quilt:saved.quilt,pajamas:saved.pajamas};
    const paint=frame=>window.KkulWorld.draw(canvas,{...scene,frame});
    paint(0);
    return paint;
  }
  window.KkulVillage={mirrorPiece,fieldOptions,sharedLine,proposal,ask,things:thingsContext,returnFromBrook,arriveAt,setCompanion,collect,pocket,homeLook,setHome,atmosphere:()=>active&&world?atmosphereWords(world):'',mount,show,rest,back,leave,refresh,reset,preview,receiveCookie,joinWalk,joinActivity,companion,endWalk,visitContext,
    bedside,advanceVisitors,heldAtBedside,meetForNight,
    clearMorningOffer:()=>{if(active&&page==='scene')renderScene(true);},
    usingObject:area=>joint&&joint.place===area?(joint.usedThing?'thing-'+joint.usedThing:joint.objectId||touched)||'':'',
    joint:()=>joint?{id:joint.id,kind:joint.kind,place:joint.place,phase:joint.phase,committed:joint.committed,
      peer:joint.peer?{x:joint.peer.x,y:joint.peer.y,facing:joint.peer.facing}:null,
      participants:joint.people.slice(1).map(p=>p.id),beat:joint.beat&&Date.now()<joint.beat.until?{name:joint.beat.name,who:joint.beat.who}:null}:null,
    motion:()=>({x:position.x,y:position.y,facing,moving:!!destination,worldX:worldFeet(),worldY:worldY(),screenX:worldFeet()-(window.KkulJourney?.camera().x||0),camera:window.KkulJourney?.camera()||{x:0,y:0},
      residents:active&&page==='scene'?presentFigures().map(({id,x,y,facing,greeting,stride,person})=>({id,x,y,facing,greeting,stride,emotion:person.life?.emotion,gesture:greeting||person.life?.gesture})):[]}),
    presence:()=>active&&page==='scene'?{place,residentId,action,cookieDay:room.cookieDay}:null,
    worldOptions:()=>cfg?.worldOptions?.() || {},resting:()=>active && page==='rest'};
}());
