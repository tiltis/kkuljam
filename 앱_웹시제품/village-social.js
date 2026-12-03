/* A single live cast for outdoor tiles, indoor rooms, face-to-face chat and DM location.
   Public exchanges use only authored scenery, residents, the clock and the weather. */
(() => {
  'use strict';
  const voices=window.KkulPublicVoices;
  const people=new Map(), meetings=new Map(), nextMeeting=new Map(), visits=new Map();
  const names=new Map(KkuljamCompanions.list.map(r=>[r.id,r.name]));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const now=()=>performance.now();
  const pairNext=new Map();
  let sceneWorld=null, scheduleKey='', tickAt=-1, sites=new Map(), lastView=null, field=null, config={}, pulse=0, seenPreview=-1, held=null;
  const profiles=voices.profiles;
  const outdoors=place=>!!window.KkulJourney?.outdoor(place);
  const pace=a=>profiles[a.id].speed;
  function face(a,b){
    const dx=b.x-a.x,dy=b.y-a.y;
    a.facing=Math.abs(dx)>=Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';
  }
  function plan(a,points,tag) {
    a.path=points.map(p=>({x:p.x,y:p.y}));a.trip=tag;a.stride=-1;
  }
  function localPath(a,to,tag){
    a.global=false;
    plan(a,KkulWorld.walkRoute(a.place,a,to,lastView?.placement),tag);
  }
  function cancelMeeting(meet,t,wait=22000){
    for(const id of meet.ids){
      const a=people.get(id);
      if(a){a.partner='';a.next=t+900; if(a.trip==='meet')plan(a,[],'');}
    }
    meetings.delete(meet.place);nextMeeting.set(meet.place,t+wait);
  }
  function depart(a,t){
    if(!a.partner)return;
    const meeting=meetings.get(a.place);if(meeting)cancelMeeting(meeting,t,450);
  }

  // A day for each resident: the work spot of the slot plus one or two other stations of the same area,
  // each held for 20 to 60 seconds and ended by a real rest. The turn is read from the village clock, so
  // the same time of day gives the same arrangement however the village was opened.
  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  const clockMs=()=>window.KkulRhythm?.clockMs?.()??Date.now();
  const seatWords=/벤치|그루터기|통나무|의자|방석|잔디|그늘|볕|쉬/;
  function stationKind(words,weather,id){
    if(['비','눈'].includes(weather))return {kind:'rest',gesture:weather==='비'?'umbrella':'cold',text:weather==='비'?'처마 쪽에 붙어 비를 피해요':'어깨에 앉은 눈을 털며 서 있어요'};
    if(seatWords.test(words))return {kind:'rest',gesture:'nod',text:'잠깐 앉아 숨을 돌려요'};
    if(/잔교|부두/.test(words)&&['dori','bibi','tori'].includes(id))return {kind:'look',gesture:'fishing',text:'낚싯줄을 물에 드리우고 기다려요'};
    if(/물|난간|부두|잔교|바다|다리/.test(words))return {kind:'look',gesture:'ponder',text:'물 쪽을 한참 바라봐요'};
    if(/텃밭|채소/.test(words))return {kind:'look',gesture:'watering',text:'텃밭 고랑에 물을 조금 줘요'};
    if(/빨래|바람/.test(words))return {kind:'look',gesture:'wind',text:'바람 부는 쪽으로 얼굴을 돌려요'};
    if(/열매|과일/.test(words))return {kind:'look',gesture:'ponder',text:'나무 위의 열매를 올려다봐요'};
    if(/찻|차 /.test(words+' '))return {kind:'look',gesture:'tea',text:'찻잔을 두 손으로 감싸 쥐어요'};
    if(/쿠키|반죽|수레/.test(words))return {kind:'look',gesture:'eat',text:'주머니에서 간식을 꺼내 조금씩 먹어요'};
    if(/하늘|구름|별|망원경|수첩/.test(words)&&id==='dot')return {kind:'look',gesture:'photo',text:'빛이 드는 쪽을 골라 한 장 찍어요'};
    if(/책|서가|시집|편지|우체통/.test(words))return {kind:'look',gesture:'reading',text:'서서 책장을 한 장 넘겨요'};
    if(/꽃|화분|풀|향기|이끼/.test(words))return {kind:'look',gesture:'ponder',text:'꽃과 풀을 들여다봐요'};
    if(/하늘|구름|별|망원경|수첩/.test(words))return {kind:'look',gesture:'stretching',text:'하늘을 올려다보며 기지개를 켜요'};
    return {kind:'look',gesture:'breathe',text:'길가에 서서 숨을 고르며 주변을 봐요'};
  }
  function buildPlan(a,key){
    const person=a.person,place=a.home.place,empty={key,stops:[],total:0};
    if(!outdoors(place)||person.work||person.resting||sceneWorld.quiet)return empty;
    const list=window.KkulIsland?.stations?.(place)||[];
    if(list.length<3)return empty;
    // A world partner, or the resident's own best friend when both are free in the same place, plan one day together.
    const buddy=profiles[a.id].buddy,pal=person.partner||(buddy&&profiles[buddy]?.buddy===a.id?buddy:'');
    const mate=pal&&sceneWorld.residents.find(r=>r.id===pal&&r.place===place&&!r.work&&!r.resting&&(!r.partner||r.partner===a.id)&&!r.homeward);
    const pair=mate?[a.id,pal].sort().join('/'):a.id;
    const seed=hash([sceneWorld.dayKey,sceneWorld.slot,place,pair].join('/'));
    const side=pair===a.id?0:a.id<pal?-1:1;
    const taken=(sites.get(place)?.npcs||[]).filter(n=>n.id!==a.id&&n.id!==pal);
    const home={x:a.home.x,y:a.home.y};
    const scored=list.map(([x,y,words,facing,isSeat],i)=>{
      const at=KkulIsland.stand(place,x,y);if(!at)return null;
      const d=Math.hypot(at.x-home.x,at.y-home.y);
      if(d<22||d>170||taken.some(n=>Math.hypot(n.x-at.x,n.y-at.y)<16))return null;
      return {at,words,facing,isSeat,order:hash(seed+'/'+i)+(d>110?4e9:0)};
    }).filter(Boolean).sort((l,r)=>l.order-r.order);
    const extra=Math.min(scored.length,4);
    const stops=[{x:home.x,y:home.y,facing:a.home.facing,gesture:person.life?.gesture||'breathe',text:person.activity,kind:'work',hold:14+seed%11}];
    scored.slice(0,extra).forEach((c,n)=>{
      const k=stationKind(c.words,sceneWorld.weather,a.id);
      stops.push({x:c.at.x,y:c.at.y,facing:c.facing,...k,sit:!!c.isSeat&&k.gesture==='nod',hold:(k.kind==='rest'?9:9)+hash(seed+'/h'+n)%(k.kind==='rest'?8:13)});
    });
    if(!stops.some(st=>st.kind==='rest')&&stops.length>2){
      const last=stops[stops.length-1];
      if(!['비','눈'].includes(sceneWorld.weather))Object.assign(last,{kind:'rest',gesture:'nod',text:'잠깐 앉아 숨을 돌려요'});
      else Object.assign(last,stationKind('',sceneWorld.weather),{kind:'rest'});
    }
    if(stops.length<2)return empty;
    for(const st of stops){
      if(side){const to=KkulIsland.stand(place,st.x+side*11,st.y);if(to&&Math.abs(to.x-st.x)>5){st.x=to.x;st.y=to.y;}}
    }
    const total=stops.reduce((n,st)=>n+st.hold,0);
    return {key,stops,total,offset:seed%total};
  }
  function planOf(a){
    const key=[sceneWorld.dayKey,sceneWorld.slot,sceneWorld.weather,a.home.place,a.id,a.person.life?.gesture,a.person.activity].join('/');
    if(a.plan?.key!==key)a.plan=buildPlan(a,key);
    return a.plan;
  }
  function segmentAt(plan){
    const sec=clockMs()/1000+plan.offset,at=((sec%plan.total)+plan.total)%plan.total;
    let from=0;
    for(let i=0;i<plan.stops.length;i++){
      const end=from+plan.stops[i].hold;
      if(at<end)return {idx:i,remain:(end-at)*1000};
      from=end;
    }
    return {idx:0,remain:1000};
  }
  function routineGoal(a){
    if(!sceneWorld||a.person?.resting)return null;
    const plan=planOf(a);
    if(!plan.stops.length)return null;
    const stop=plan.stops[segmentAt(plan).idx];
    return {x:stop.x,y:stop.y,place:a.home.place};
  }
  function routine(a,t){
    const plan=planOf(a);
    if(!plan.stops.length)return false;
    const seg=segmentAt(plan),stop=plan.stops[seg.idx];
    a.stop=stop;
    if(a.stopKey!==plan.key||a.stopIdx!==seg.idx){
      a.stopKey=plan.key;a.stopIdx=seg.idx;a.stop=stop;a.stopArrived=false;
      if(distance(a,stop)>3)localPath(a,stop,'stroll');
      a.next=t+400;return true;
    }
    if(distance(a,stop)>22){a.stopArrived=false;localPath(a,stop,'stroll');a.next=t+400;return true;}
    if(!a.stopArrived){
      a.stopArrived=true;if(stop.facing)a.facing=stop.facing;
      a.next=t+Math.min(seg.remain,1800+hash(a.id+t)%2200);return true;
    }
    // Small adjustments around the spot while the gesture goes on.
    const turn=Math.floor(clockMs()/6000),h=hash(a.id+'/'+turn);
    const near=favObject(a,a.place);
    if(near&&distance(stop,near)<60&&h%4===0){
      localPath(a,{x:near.x+(stop.x<near.x?-11:11),y:near.y+9},'inspect');
      a.object={id:near.id,label:near.label,craft:near.craft};a.lookAt={x:near.x,y:near.y};
    }else if(stop.kind!=='rest'&&!(a.home.station&&stop.kind==='work')&&(stop.kind==='look'?h%8!==0:h%5<4)){
      // Looking around keeps a walker busy within a few steps; work spots only shuffle a little.
      const reach=stop.kind==='look'?44:26;
      if(stop.kind==='look'&&h%3===0)a.facing=['left','right','down','up'][hash(a.id+'/f'+turn)%4];
      a.shuffle=(a.shuffle||0)+1;
      for(let k=0;k<6;k++){
        const g=hash(a.id+'/s'+a.shuffle+'/'+k),dx=(g%9-4)/4*reach,dy=(((g>>4)%5)-2)/2*reach*.5,spot=KkulIsland.stand(a.place,stop.x+dx,stop.y+dy);
        if(spot&&distance(spot,a)>5&&distance(spot,stop)<reach+4&&KkulIsland.clearWalk(a.place,a,spot)){localPath(a,spot,'stroll');break;}
      }
    }
    a.next=t+Math.min(Math.max(seg.remain-200,300),stop.kind==='look'?300+h%900:stop.kind==='rest'?3500+h%3000:600+h%1500);
    return true;
  }
  function readSchedule(world,t){
    // A jump of the previewed clock is a different moment, not a walk: everyone settles where that time puts them.
    const jump=window.KkulRhythm?.previewSerial;
    if(jump!==undefined&&jump!==seenPreview){
      if(seenPreview>=0){for(const [id,a] of Array.from(people))if(!a.held)people.delete(id);meetings.clear();nextMeeting.clear();scheduleKey='';sceneWorld=null;window.KkulRhythm?.dismiss();}
      seenPreview=jump;
    }
    // Refresh home stations only when public schedules, furniture or weather change.
    if(world===sceneWorld&&scheduleKey)return;
    const key=[world.dayKey,world.slot,world.weather,world.quiet,...world.residents.map(r=>[r.id,r.place,r.work,r.gardenStation,r.life?.gesture].join(':'))].join('/');
    sceneWorld=world;
    if(key===scheduleKey)return;
    scheduleKey=key;sites=new Map();
    for(const place of new Set(world.residents.map(r=>r.place))){
      if(place==='brook'){
        // Inside the waterside tea house nothing is drawn here; the door is the signpost on the shore.
        const door=KkulWorld.portal('brook').outside;
        sites.set(place,{objects:[],npcs:world.residents.filter(r=>r.place==='brook').map(r=>({id:r.id,x:door.x,y:door.y,facing:'up'}))});
      }else sites.set(place,KkulWorld.layout(world,place,undefined,lastView?.placement));
    }
    for(const person of world.residents) {
      const spot=sites.get(person.place).npcs.find(n=>n.id===person.id);
      if(!spot)continue;
      let a=people.get(person.id);
      if(!a){
        a={id:person.id,place:person.place,x:spot.x,y:spot.y,facing:spot.facing||'down',stride:-1,steps:0,
          partner:'',held:false,home:{...spot,place:person.place},next:t+1500+people.size%4*540,path:[],trip:'',round:0};
        people.set(person.id,a);
        a.person=person;a.home={...spot,place:person.place};
        const goal=routineGoal(a);if(goal){a.x=goal.x;a.y=goal.y;}
      }
      a.person=person;
      const prior=a.home.place;a.home={...spot,place:person.place};
      if(a.greeting&&(world.quiet||person.work||person.resting||prior!==person.place))window.KkulRhythm?.dismiss();
      if(a.place!==a.home.place&&!a.held&&!a.greeting&&(a.trip!=='transfer'||prior!==person.place)){
        depart(a,t);transfer(a);
      }
      if(world.quiet&&a.partner)depart(a,t);
      if(world.quiet||person.work||person.resting){a.stop=null;a.stopArrived=false;}
    }
  }
  function outsideDoor(inside){
    const gate=KkulWorld.portal?.(inside);
    if(gate)return {place:gate.exterior,...gate.outside};
    const place=inside==='home'?'square':'homes';
    const door=KkulWorld.layout(sceneWorld,place).objects.find(o=>o.dest===inside);
    return door?{place,...KkulWorld.walkPoint(place,door.x,door.y+11)}:{place,x:96,y:98};
  }
  function transfer(a){
    const from=a.place,to=a.home.place;
    if(from==='brook'){
      // Out of the tea house: they appear at the foot of the signpost and walk on from there.
      Object.assign(a,outsideDoor('brook'),{global:false});plan(a,[],'');
      if(to!=='brook')transfer(a);
      return;
    }
    if(outdoors(from)){
      const goal=outdoors(to)?(routineGoal(a)||a.home):outsideDoor(to);
      const route=KkulJourney.route(from,a,goal.place,goal);
      if(route.length){plan(a,route,outdoors(to)?'transfer':'enter');a.global=true;}
    }else{
      const door=KkulWorld.layout(sceneWorld,from).objects.find(o=>o.action==='travel');
      if(door)localPath(a,door.approach||{x:door.x,y:door.y+6},'exit');
    }
  }
  function step(a,budget) {
    let point=a.global?KkulJourney.global(a.place,a.x,a.y):a;
    while(budget>.001&&a.path.length){
      const to=a.path[0],dx=to.x-point.x,dy=to.y-point.y,d=Math.hypot(dx,dy);
      if(d<.02){a.path.shift();continue;}
      const walk=Math.min(d,budget);
      a.facing=Math.abs(dx)>=Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';
      point.x+=dx/d*walk;point.y+=dy/d*walk;
      if(a.global){const local=KkulJourney.locate(point.x,point.y);a.place=local.place;a.x=local.x;a.y=local.y;}
      a.steps+=walk;budget-=walk;
      if(walk===d)a.path.shift();
    }
    a.stride=a.path.length?Math.floor(a.steps/4)%4:-1;
    if(!a.path.length&&a.trip==='transfer')a.global=false;
    if(!a.path.length&&a.trip==='enter'&&a.home.place==='brook'){
      // Through the door: from here the 3D tea house shows them, the village does not.
      a.global=false;a.place='brook';a.x=a.home.x;a.y=a.home.y;a.trip='';a.stride=-1;
    }
    if(!a.path.length&&a.trip==='enter'){
      a.global=false;
      a.place=a.home.place;const site=sites.get(a.place);
      const exit=site?.objects.find(o=>o.action==='travel');
      const foot=KkulWorld.portal?.(a.place)?.inside||(exit?KkulWorld.walkPoint(a.place,exit.x,exit.y+9):a.home);
      a.x=foot.x;a.y=foot.y;localPath(a,a.home,'settle');
    }
    if(!a.path.length&&a.trip==='exit'){
      const gate=outsideDoor(a.place);Object.assign(a,gate);transfer(a);
    }
  }
  function favObject(a,place){
    const items=sites.get(place)?.objects||[];
    return items.filter(o=>o.kind==='object'&&profiles[a.id].objects.some(key=>o.id===key||o.craft===key))
      .sort((x,y)=>distance(a,x)-distance(a,y))[0];
  }
  function wander(a,t) {
    if(a.place!==a.home.place){transfer(a);return;}
    if(a.place==='brook'){a.stride=-1;a.stop=null;a.stopArrived=false;a.next=t+4000;return;}
    // Tea, a book, a work shift and sleep each have a stationary part.
    if(a.person.resting||a.person.work||sceneWorld.quiet){a.stride=-1;a.stop=null;a.stopArrived=false;return;}
    if(routine(a,t))return;
    a.stop=null;a.stopArrived=false;
    const seated=a.home.station==='bench'||a.home.station==='water';
    const i=Array.from(names.keys()).indexOf(a.id);
    const off=[[18,6],[-14,8],[9,-7],[0,0]];
    const delta=off[(a.round+i)%off.length];
    const favorite=a.round%3===0?favObject(a,a.place):null;
    if(seated&&a.round%3!==2){plan(a,[],'');}
    else if(favorite&&distance(a.home,favorite)<75){
      localPath(a,{x:favorite.x+(a.home.x<favorite.x?-11:11),y:favorite.y+9},'inspect');
      a.object={id:favorite.id,label:favorite.label,craft:favorite.craft};a.lookAt={x:favorite.x,y:favorite.y};
    }else{
      localPath(a,{x:a.home.x+delta[0],y:a.home.y+delta[1]},'stroll');
    }
    a.round++;a.next=t+(seated?8500:3600)+(i%3)*700;
  }
  function setUpMeetings(t){
    if(sceneWorld.quiet)return;
    const byPlace=new Map();
    for(const a of people.values()){
      if(a.held||a.greeting||field?.id===a.id||a.person.work||a.person.resting||a.person.homeward||a.place!==a.home.place||a.place==='brook'||a.global)continue;
      if(!byPlace.has(a.place))byPlace.set(a.place,[]);
      byPlace.get(a.place).push(a);
    }
    for(const [place,free] of byPlace){
      if(free.length<2||meetings.has(place)||(nextMeeting.get(place)||0)>t)continue;
      if(!nextMeeting.has(place)){nextMeeting.set(place,t+5000+hash(place)%4000);continue;}
      const turns=visits.get(place)||0, choices=[];
      for(let i=0;i<free.length;i++)for(let j=i+1;j<free.length;j++){
        const a=free[i],b=free[j],d=distance(a,b);
        const key=[a.id,b.id].sort().join('/');
        if(d<96&&(pairNext.get(key)||0)<=t)choices.push({a,b,score:d+(a.person.partner===b.id?-25:0),key});
      }
      choices.sort((l,r)=>l.score-r.score);
      if(!choices.length)continue;
      const {a,b,key:pairKey}=choices[turns%Math.min(choices.length,2)];
      pairNext.set(pairKey,t+55000+hash(pairKey+turns)%40000);
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
      if(d>33){
        const dest={x:a.x+dx*(d-27)/d,y:a.y+dy*(d-27)/d};localPath(a,dest,'meet');
      }else plan(a,[],'meet');
      plan(b,[],'meet');face(b,a);
      a.partner=b.id;b.partner=a.id;
      meetings.set(place,{place,ids:[a.id,b.id],lines:voices.exchange(a.id,b.id,sceneWorld,place,turns,{a:currentGesture(a,t),b:currentGesture(b,t)}),
        since:0,approachAt:t,turn:0,serial:turns});
      visits.set(place,turns+1);
    }
  }
  function updateMeetings(t){
    for(const m of meetings.values()){
      const [a,b]=m.ids.map(id=>people.get(id));
      if(sceneWorld.quiet||!a||!b||a.held||b.held||a.place!==b.place||a.place!==m.place){cancelMeeting(m,t,650);continue;}
      if(!m.since){
        if(distance(a,b)>37){if(t-m.approachAt>16000)cancelMeeting(m,t);continue;}
        plan(a,[],'meet');plan(b,[],'meet');face(a,b);face(b,a);m.since=t;
      }
      if(field?.meeting===m)continue;
      m.turn=Math.floor((t-m.since)/3150);
      if(m.turn>=m.lines.length){cancelMeeting(m,t);continue;}
    }
    setUpMeetings(t);
  }
  function tick(world=sceneWorld,t=now()){
    if(!world)return;
    readSchedule(world,t);
    if(tickAt>=0&&t-tickAt<15)return;
    const dt=tickAt<0?0:Math.min(t-tickAt,3600000)/1000;tickAt=t;
    for(const a of people.values()){
      if(a.held||field?.id===a.id)continue;
      if(a.greeting){
        if(a.path.length)step(a,a.greeting.speed*dt);
        if(!a.path.length)face(a,a.greeting.look);
        continue;
      }
      if(a.path.length){step(a,pace(a)*dt);if(!a.path.length&&a.trip==='inspect'&&a.lookAt)face(a,a.lookAt);}
      if(!a.partner&&!a.path.length&&t>=a.next)wander(a,t);
    }
    updateMeetings(t);
  }
  function hold(id,place,foot){
    const a=people.get(id);if(!a||!foot)return;
    if(a.greeting)window.KkulRhythm?.dismiss();
    if(!a.held)depart(a,now());
    a.held=true;a.global=false;plan(a,[],'');a.place=place;a.x=foot.x;a.y=foot.y;
    if(foot.facing)a.facing=foot.facing;
  }
  function moveHeld(id,place,foot,activity){
    const a=people.get(id);if(!a?.held||!foot)return;
    a.place=place;a.x=foot.x;a.y=foot.y;
    if(foot.facing)a.facing=foot.facing;
    if(activity)a.heldActivity=activity;
  }
  function release(id,place,foot){
    const a=people.get(id);if(!a||!foot)return;
    depart(a,now());a.held=false;a.heldActivity='';a.place=place;a.x=foot.x;a.y=foot.y;a.facing=foot.facing||a.facing;
    a.global=false;plan(a,[],'');a.next=now()+4200;
  }
  function currentGesture(a,t) {
    if(a.greeting)return a.path.length?'stroll':a.greeting.gesture;
    if(a.overlayUntil>t)return a.overlayGesture;
    if(a.partner)return a.path.length?'stroll':'breathe';
    if(a.path.length)return 'stroll';
    if(a.trip==='inspect')return 'ponder';
    if(a.stop&&a.stopArrived&&a.stop.gesture){
      // Between the long gestures a standing resident now and then stretches or takes a breath.
      if(a.stop.kind==='look'&&['ponder','breathe'].includes(a.stop.gesture)){
        const h=hash(a.id+'/g'+Math.floor(clockMs()/5000));
        if(h%4===0)return 'stretching';
        if(h%4===1)return 'breathe';
      }
      return a.stop.gesture;
    }
    return a.person.life?.gesture||'breathe';
  }
  function state(id) {
    if(!sceneWorld)return null;
    tick();const a=people.get(id);if(!a)return null;
    const gesture=currentGesture(a,now());
    const activity=a.greeting?(a.path.length?'인사하러 몇 걸음 다가와요':'당신 쪽을 바라봐요'):a.held&&a.heldActivity?a.heldActivity:a.partner?names.get(a.partner)+(a.path.length?'에게 다가가요':'와 이야기를 나눠요'):a.path.length?'길을 따라 걷고 있어요':
      a.trip==='inspect'&&a.object?a.object.label+' 곁에 쪼그려 앉았어요':a.stop&&a.stopArrived&&a.stop.text?a.stop.text:a.person.activity;
    return {id:a.id,place:a.place,x:a.x,y:a.y,facing:a.facing,partner:a.partner,gesture,activity,
      destination:a.path.length?{...a.path.at(-1)}:null,held:a.held,scheduleKey:sceneWorld.dayKey+'/'+sceneWorld.slot};
  }
  function greet(id,look,gesture,route=[],speed=16){
    const a=people.get(id);
    if(!a||a.held||a.partner||a.global||field||a.person.resting||a.person.work||a.person.homeward||a.place==='brook'||sceneWorld.quiet)return false;
    a.greeting={look:{x:look.x,y:look.y},gesture,speed};
    a.global=false;plan(a,route,'greet');face(a,look);
    return true;
  }
  // A resident who is deep in a talk only turns toward the player for a moment.
  function glance(id,look){
    const a=people.get(id);
    if(!a||a.held||a.greeting||!look)return false;
    face(a,look);a.overlayUntil=now()+2400;a.overlayGesture='ponder';
    return true;
  }
  function finishGreeting(id){
    const a=people.get(id);
    if(!a?.greeting)return;
    a.greeting=null;plan(a,[],'');a.next=now()+950;
  }
  function figures(world,place,options,spots) {
    tick(world);
    const anchors=new Map(spots.map(s=>[s.id,s]));
    const list=[];
    for(const a of people.values()){
      if(a.place!==place)continue;
      const s=anchors.get(a.id)||{};
      const gesture=currentGesture(a,now());
      const person={...a.person,place,partner:a.partner,life:{...a.person.life,gesture}};
      const point=options.engaged?.id===a.id?options.engaged:a;
      const sitting=!!a.stop?.sit&&a.stopArrived&&!a.path.length&&!a.greeting&&a.place===place;
      list.push({...s,kind:'npc',id:a.id,label:names.get(a.id),person,gesture,partner:a.partner,seat:sitting,
        x:point.x,y:point.y,facing:point.facing||a.facing,faceLeft:(point.facing||a.facing)==='left',stride:a.stride,
        greeting:a.greeting&&!a.path.length?a.greeting.gesture:null});
    }
    return list;
  }
  function notice(id,object,options){
    const look=voices.notice(id,object,{...options,quiet:sceneWorld?.quiet||options?.quiet}),a=people.get(id);
    if(look&&a){a.overlayUntil=now()+2600;a.overlayGesture=look.gesture;}
    return look;
  }
  function drawShelf(p,id){
    if(id!=='tori')return;
    // The small acorn and its paler twin sit on the cupboard beneath the window.
    p.oval('#875e43',34,53,7,7);p.oval('#a67b4d',35,54,5,5);p.r('#70513e',33,52,8,2);p.r('#715539',37,50,2,3);
    p.oval('#c4965c',43,55,5,5);p.r('#7d5b45',42,54,6,2);p.r('#6a5043',45,52,1,2);
  }
  function node(tag,cls,text) {
    const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e;
  }
  function control(id,label,handler){
    const b=node('button','vs-control',label);b.type='button';b.dataset.v=id;b.addEventListener('click',handler);return b;
  }
  function closeField(){
    if(!field)return;
    const a=people.get(field.id);if(a)a.next=now()+1400;
    const meeting=field.meeting;
    if(meeting&&meetings.get(meeting.place)===meeting){
      const [one,two]=meeting.ids.map(id=>people.get(id));
      face(one,two);face(two,one);
      meeting.since=now()-(meeting.turn+1)*3150;
    }
    window.KkulDialogue?.cancel?.('field/'+field.id);
    field=null;
    if(lastView?.fieldPane){lastView.fieldPane.remove();lastView.fieldPane=null;}
    if(lastView?.bubble){lastView.bubble.hidden=true;lastView.line.textContent='';lastView.by.textContent='';}
  }
  function closeWithFocus(){closeField();lastView?.canvas?.focus({preventScroll:true});}
  function nearestObject(a){
    const items=lastView?.objects&&lastView.place===a.place?lastView.objects:sites.get(a.place)?.objects||[];
    return items.filter(o=>o.kind==='object'&&!['travel','decor'].includes(o.action)&&distance(a,o)<=56)
      .sort((x,y)=>distance(a,x)-distance(a,y))[0]||null;
  }
  function openField(id,fromMeeting=false,opening='') {
    const v=lastView,a=people.get(id);if(!a||!v?.canvas.isConnected||a.place!==v.place)return false;
    const live=(v.figures||[]).find(f=>f.id===id);
    if(live&&Number.isFinite(live.x)&&!a.held){a.x=live.x;a.y=live.y;}
    if(distance(a,v.position)>76)return false;
    window.KkulRhythm?.dismiss();
    closeField();const oldMate=a.partner,meet=oldMate&&meetings.get(a.place);
    const joined=fromMeeting&&meet?.since?meet:null;
    const heard=joined?.lines[joined.turn]?.text;
    if(!joined)depart(a,now());
    plan(a,[],'');face(a,v.position);
    if(joined){const friend=people.get(oldMate);if(friend)face(friend,v.position);}
    const obj=nearestObject(a);
    const interest=obj&&profiles[id].objects.some(o=>obj.craft===o||obj.id===o);
    const peek=interest&&notice(id,obj,{quiet:sceneWorld.quiet});
    const visit=window.KkulVillage?.visitContext?.(id);
    const cup=visit?.recent?.filter(e=>e.kind==='drink'&&e.makerId===id).at(-1);
    const served=cup?(a.lastCupHeard===cup.visit?'으응?':'방금 따른 거라 잔이 좀 뜨거워. 손잡이 이쪽이야.'):'';
    if(cup)a.lastCupHeard=cup.visit;
    // The first line fits what the resident is doing or what stands beside the player (neighbor-talk.opening).
    if(!opening&&!served&&!joined&&!sceneWorld.quiet){try{opening=window.KkulNeighborTalk?.opening?.(id,{place:a.place,object:obj,visit})||'';}catch(_){opening='';}}
    const first=heard||opening|| (sceneWorld.quiet?'응. 옆에 있어.':
      served||peek?.text||a.person.line||profiles[id].answer);
    const history=joined?joined.lines.slice(0,joined.turn+1).map(l=>({from:'pal',id:l.id,text:l.text})):[{from:'pal',text:first}];
    field={id,place:a.place,at:{x:v.position.x,y:v.position.y},history,line:first,sending:false,object:obj,action:null,meeting:joined};
    const form=node('form','vs-field');form.setAttribute('aria-label',names.get(id)+' 현장 대화');
    const head=node('div','vs-field-head');
    head.append(node('span','',joined?joined.ids.map(i=>names.get(i)).join(', ')+' 곁에서':names.get(id)+'에게'),
      control('end-field',joined?'둘의 이야기 마저 듣기':'인사하고 헤어지기',closeWithFocus));form.append(head);
    const row=node('div','vs-compose'),lastWords=node('p','vs-last-words');
    if(v.place==='cafe-room'||v.place==='home'){lastWords.hidden=true;form.append(lastWords);}
    const input=node('input','vs-field-input');input.placeholder='작게 한마디';input.setAttribute('aria-label',names.get(id)+'에게 할 말');input.maxLength=400;input.autocomplete='off';input.dataset.v='field-input';
    const send=node('button','vs-field-send','말하기');send.type='submit';send.dataset.v='field-send';row.append(input,send);form.append(row);
    if(v.place==='cafe-room'||v.place==='home'){
      form.classList.add('vs-room-compose');v.canvas.parentElement.after(form);
    }else v.canvas.parentElement.append(form);
    v.fieldPane=form;
    input.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeWithFocus();}});
    form.addEventListener('submit',async e=>{
      e.preventDefault();const f=field,text=input.value.trim();if(!f||!text||f.sending)return;
      if(lastWords.isConnected){lastWords.textContent='내가 한 말, '+text;lastWords.hidden=false;}
      window.KkulRhythm?.setIntent(text);
      f.sending=true;send.disabled=true;input.value='';
      const args={place:f.place,object:nearestObject(a),history:f.history.slice(-16),visit:window.KkulVillage?.visitContext?.(id)};
      let reply;
      try{reply=await window.KkulNeighborTalk?.field(id,text,args);}
      catch(_){reply=null;}
      if(field!==f)return;
      if(!form.isConnected){closeField();return;}
      f.sending=false;send.disabled=false;
      const words=typeof reply==='string'?reply:reply?.text;
      f.history.push({from:'me',text},{from:'pal',text:words||''});if(f.history.length>32)f.history.splice(0,2);
      f.line=words??'잠깐만. 방금 한마디만 다시 해 줄래?';
      if(reply?.gesture){a.overlayGesture=reply.gesture;a.overlayUntil=now()+2800;}
      f.action=reply?.action||null;
      form.querySelector('[data-v="field-action"]')?.remove();
      if(f.action&&config.doAction){
        const action=typeof f.action==='string'?f.action:f.action.id;
        const label=f.action.label||{sit:'같이 앉기',tea:'차 마시기',walk:'같이 걷기',photo:'함께 사진',hug:'안아 주기',read:'책 펼치기'}[action];
        if(action&&label)form.append(control('field-action',label,()=>{const hint=f.action?.object;closeField();config.doAction(id,action,hint);}));
      }
      if(reply?.ending||reply?.closing||reply?.close){f.leaveAfter=now()+2300;}
      paintBubble();
    });
    paintBubble();return true;
  }
  function nearestExchange(v){
    let answer=null,best=Infinity;
    if(held&&meetings.get(held.m.place)===held.m&&held.m.since&&held.m.turn===held.turn&&held.m.lines[held.m.turn]){
      const a=people.get(held.m.lines[held.m.turn].id),proj=a&&KkulJourney.project(a.place,a.x,a.y-29);
      if(proj?.visible&&(held.m.place===v.place||outdoors(held.m.place)&&outdoors(v.place))){
        return {a,line:held.m.lines[held.m.turn].text,meeting:held.m,dist:distance(KkulJourney.global(a.place,a.x,a.y),KkulJourney.global(v.place,v.position.x,v.position.y))};
      }
    }
    held=null;
    for(const m of meetings.values()){
      if(!m.since||!m.lines[m.turn])continue;
      if(m.place!==v.place&&!(outdoors(m.place)&&outdoors(v.place)))continue;
      const line=m.lines[m.turn],a=people.get(line.id);
      const proj=KkulJourney.project(a.place,a.x,a.y-29);
      if(!proj.visible)continue;
      const d=distance(KkulJourney.global(a.place,a.x,a.y),KkulJourney.global(v.place,v.position.x,v.position.y));
      if(d<best){answer={a,line:line.text,meeting:m,dist:d};best=d;}
    }
    if(answer)held={m:answer.meeting,turn:answer.meeting.turn};
    return answer;
  }
  function paintBubble(){
    const v=lastView;if(!v?.canvas.isConnected)return;
    if(field&&(field.place!==v.place||distance(field.at,v.position)>32||field.leaveAfter&&now()>=field.leaveAfter))closeField();
    const greeting=!field&&window.KkulRhythm?.notice;
    const hello=greeting&&greeting.place===v.place?greeting:null;
    const near=field||hello?null:nearestExchange(v);
    const who=field?people.get(field.id):hello?people.get(hello.id):near?.a;
    const line=field?field.line:hello?.line||near?.line;
    v.join.hidden=!near||near.dist>73||near.a.place!==v.place||!!v.held?.length;
    if(!v.join.hidden)v.join.dataset.speaker=near.a.id;
    if(!who||!line){v.bubble.hidden=true;return;}
    const seen=who.place===v.place?v.figures?.find(a=>a.id===who.id):null;
    const foot=seen||who,proj=KkulJourney.project(who.place,foot.x,foot.y-30);
    const box=v.canvas.parentElement,w=box.clientWidth,h=box.clientHeight;
    const x=proj.u*w,y=proj.v*h;
    if(!proj.visible||!w||!h){v.bubble.hidden=true;return;}
    v.bubble.hidden=false;
    if(v.by.textContent!==names.get(who.id))v.by.textContent=names.get(who.id);
    if(v.line.textContent!==line){v.line.textContent=line;v.bubble.scrollTop=0;}
    v.bubble.dataset.speaker=who.id;v.bubble.dataset.channel=field?'field':hello?'greeting':'public';
    // In the small rooms a long reply above the counter would cover the speaker's face.
    // Leave a body-width beside the resident before laying out the text.
    const shoulder=Math.ceil(17*w/KkulJourney.camera().width);
    const east=w-x-shoulder-5,west=x-shoulder-5;
    const side=field&&v.fieldPane?.classList.contains('vs-room-compose')&&Math.max(east,west)>=145?(east>=west?'east':'west'):'';
    const width=side?'min(18em, '+Math.floor(Math.max(east,west))+'px)':'';
    if(v.bubble.style.maxWidth!==width)v.bubble.style.maxWidth=width;
    // Reserve the composer's actual height, including wrapped labels and optional actions.
    // DOM layout uses the loaded font at the current text size, independently of camera zoom.
    const floor=(field&&v.fieldPane?.parentElement===box?v.fieldPane.offsetTop:!v.join.hidden?v.join.offsetTop:h)-5;
    v.bubble.style.maxHeight=Math.max(1,Math.min(floor-4,Math.round(h*.4)))+"px";
    const bw=v.bubble.offsetWidth,bh=v.bubble.offsetHeight;
    const offset=side==='east'?x+shoulder:side==='west'?x-shoulder-bw:x-bw/2;
    const left=Math.max(4,Math.min(w-bw-4,offset)),above=y>=bh+12;
    const below=!above&&y+7+bh<=floor;
    const scrolls=v.bubble.scrollHeight>v.bubble.clientHeight+8;
    v.bubble.toggleAttribute('data-scroll',scrolls);
    if(scrolls)v.bubble.tabIndex=0;else v.bubble.removeAttribute('tabindex');
    const top=Math.max(4,Math.min(floor-bh,side?y-bh*.28:above?y-bh-7:y+7));
    v.bubble.style.left=Math.round(left)+'px';
    v.bubble.style.top=Math.round(top)+'px';
    v.bubble.style.setProperty('--speaker-offset',Math.max(9,Math.min(bw-12,x-left))+'px');
    v.bubble.toggleAttribute('data-below',below);
    v.bubble.toggleAttribute('data-detached',!above&&!below||above&&top<y-bh-8);
    if(side){
      v.bubble.dataset.roomSide=side;
      v.bubble.style.setProperty('--speaker-height',Math.max(7,Math.min(bh-14,y+6-top))+'px');
    }else delete v.bubble.dataset.roomSide;
  }
  function draw(canvas,options){
    if(!canvas||!options?.world)return;
    tick(options.world);
    const fig=canvas.parentElement;
    if(!fig)return;
    if(lastView?.canvas!==canvas){
      closeField();
      const bubble=node('div','vs-bubble');bubble.hidden=true;
      bubble.setAttribute('aria-live','off');
      const by=node('b','vs-speaker'),line=node('span','vs-line');
      bubble.append(by,line);
      const join=control('join-chat','나도 한마디',()=>openField(join.dataset.speaker,true));join.classList.add('vs-join');join.hidden=true;
      fig.append(bubble,join);lastView={canvas,bubble,join,by,line};
    }
    Object.assign(lastView,options);
    paintBubble();
    if(!pulse)pulse=setInterval(()=>{
      const open=document.querySelector('#villageOv.on');
      if(!open||document.hidden||window.KkulVillage?.resting()){
        clearInterval(pulse);pulse=0;return;
      }
      if(field&&!lastView?.fieldPane?.isConnected)closeField();
      // Subpages can temporarily detach the painting canvas. Finish the same
      // routes while browsing the pocket or composing an in-person message.
      if(now()-tickAt>200)tick();
    },350);
  }
  function reset(){
    closeField();clearInterval(pulse);pulse=0;people.clear();meetings.clear();nextMeeting.clear();pairNext.clear();visits.clear();voices.clear();held=null;seenPreview=-1;sceneWorld=null;scheduleKey='';tickAt=-1;
  }
  window.document?.fonts?.addEventListener?.('loadingdone',paintBubble);
  window.KkulSocial=Object.freeze({configure:opts=>{config={...config,...opts};},draw,drawShelf,figures,hold,moveHeld,release,state,greet,glance,finishGreeting,
    sync:world=>{if(sceneWorld)tick(world);},
    openField,closeField,notice,persona:id=>profiles[id]||null,reset,
    conversations:()=>{tick();return Array.from(meetings.values()).filter(m=>m.since&&m.lines[m.turn]).map(m=>({place:m.place,participants:[...m.ids],...m.lines[m.turn],turn:m.turn}));}});
})();
