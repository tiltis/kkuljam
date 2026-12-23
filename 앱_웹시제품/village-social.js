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
  // Seconds of walking that a path planned while catching up already owes (see tick).
  let resumeSec=0;
  let sceneWorld=null, scheduleKey='', tickAt=-1, sites=new Map(), lastView=null, field=null, config={}, pulse=0, seenPreview=-1, held=null;
  const profiles=voices.profiles;
  // Only witnessed world actions enter this short, session-local journal.
  // Dialogue, player names and health records never enter public resident life.
  const daybooks=new Map();
  const interruptedTalks=new Map();
  let observedAt=-Infinity;
  const placeLabel=place=>place.startsWith('house:')?(names.get(place.slice(6))||'주민')+'네 집':
    place==='cafe-room'?'찻잔 카페 안':window.KkulWorld?.places?.[place]||'';
  // Calls, uses of a gift and the small habits of a room are told once, not every few seconds: the same thing
  // at the same place within twenty minutes is one event.
  const toldLately=new Map();
  function recordActivity(id,place,kind,activity,object='',partner='',habit=false){
    if(!sceneWorld||!people.has(id)||!place||!activity)return;
    let book=daybooks.get(id);
    if(!book||book.day!==sceneWorld.dayKey){
      book={day:sceneWorld.dayKey,events:[]};daybooks.set(id,book);
    }
    if(kind==='visit'||kind==='use'||habit){
      const key=[id,sceneWorld.dayKey,kind,place,activity,object,partner].join('/'),last=toldLately.get(key);
      if(last!==undefined&&clockMs()-last<20*60000)return;
      toldLately.set(key,clockMs());
    }
    const prev=book.events.at(-1);
    if(prev&&prev.place===place&&prev.kind===kind&&prev.activity===activity&&prev.object===object&&prev.partner===partner)return;
    book.events.push({at:clockMs(),place,placeLabel:placeLabel(place),kind,activity,object,partner});
    if(book.events.length>16)book.events.shift();
    // The same event in the resident's own day, which outlives a reload (resident-day.js).
    window.KkulDay?.record(id,{kind,place,placeLabel:placeLabel(place),activity,object,partner,withPlayer:kind==='together'});
  }
  // A call on a friend: guest and host are in the same place and the schedule row says what they do together.
  function callOf(a){
    const pal=a.person?.joint&&a.person.partner?people.get(a.person.partner):null;
    if(!pal||a.held||pal.held||a.place!==a.home.place||pal.place!==a.place||a.path.length||distance(a,pal)>110)return null;
    return {kind:a.person.joint,activity:a.person.activity,partner:names.get(pal.id)||''};
  }
  // The habit actions are recorded as a look or a use; the older actions keep their own name.
  const habitKinds={window:'look',door:'look',tidy:'look',tend:'look'};
  function giftText(action,kind){
    const things=window.KkulThings,name=things?.label?.(kind)||'선물',object=things?.josa?.(name,'을','를')||name;
    return {smell:'받은 '+name+'의 향기를 맡아요',water:'받은 '+name+'에 물을 조금 줘요',eat:'받은 '+name+' 한 입을 맛봐요',read:'받은 '+object+' 펼쳐 읽어요',
      tea:'받은 '+object+' 따라 마셔요',recall:'받은 '+object+' 한참 들여다봐요',show:'받은 '+object+' 손에 올려 살펴봐요'}[action]||'받은 '+object+' 가까이서 들여다봐요';
  }
  function actualActivity(a){
    if(a.held&&a.heldActivity)return {kind:'together',activity:a.heldActivity};
    if(a.path.length)return {kind:'walk',activity:'길을 걷고 있어요'};
    if(inShoreTalk(a))return {kind:'talk',activity:'물가에서 아침 인사를 나눠요'};
    if(a.partner&&meetings.get(a.place)?.since)return {kind:'talk',activity:'이야기를 나눠요',partner:names.get(a.partner)};
    const call=callOf(a);
    if(call)return {kind:'visit',activity:call.activity,partner:call.partner};
    if(a.use?.since&&a.use.object?.kept&&a.place==='house:'+a.id){
      const name=window.KkulThings?.label?.(a.use.object.craft)||'선물';
      return {kind:'use',activity:giftText(a.use.action,a.use.object.craft),object:name};
    }
    // Looking out of a window or stepping to the door is not about a thing: no object is told.
    if(a.use?.since)return {kind:habitKinds[a.use.action]||a.use.action,activity:usePoses[a.use.action][2],object:['window','door'].includes(a.use.action)?'':a.use.label,habit:!!habitKinds[a.use.action]};
    if(a.trip==='inspect'&&a.object)return {kind:'look',activity:'가까이서 구경해요',object:a.object.label};
    if(a.stopArrived&&a.stop?.text)return {kind:'stop',activity:a.stop.text};
    if(a.seatedUntil>now())return {kind:'sit',activity:'앉아서 쉬고 있어요',object:a.seatedOn};
    return {kind:'idle',activity:'잠깐 서 있어요'};
  }
  function dayContext(id){
    const live=state(id),a=people.get(id);
    if(!live||!a)return {current:null,events:[]};
    const visible=field?.id===id&&!a.held?{kind:'talk',activity:'너와 이야기하고 있어요'}:actualActivity(a),book=daybooks.get(id);
    return {current:{...visible,place:a.place,placeLabel:placeLabel(a.place),using:live.using,partner:visible.partner||''},
      beforeTalk:field?.id===id&&field.beforeTalk?{...field.beforeTalk}:null,
      events:book?.day===sceneWorld.dayKey?book.events.map(e=>({...e})):[]};
  }
  const outdoors=place=>!!window.KkulJourney?.outdoor(place);
  const pace=a=>profiles[a.id].speed;
  function face(a,b){
    const dx=b.x-a.x,dy=b.y-a.y;
    a.facing=Math.abs(dx)>=Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';
  }
  function plan(a,points,tag) {
    // Off a seat first: one short step back to where the resident climbed on.
    if(a.seatFrom&&points.length){points=[a.seatFrom,...points];a.seatFrom=null;}
    if(points.length)a.seatedUntil=0;
    a.path=points.map(p=>({x:p.x,y:p.y}));a.trip=tag;a.stride=-1;
    a.owed=points.length&&resumeSec>0?resumeSec:null;
  }
  // Debug record of the last route request (cheap: one small object per request).
  function notePath(a,tag,to,route,place){
    const end=route.at(-1),ok=route.length?Math.hypot(end.x-to.x,end.y-to.y)<4:Math.hypot(a.x-to.x,a.y-to.y)<4;
    a.lastPath={tag,place:place||a.place,to:{x:Math.round(to.x),y:Math.round(to.y)},len:route.length,ok,at:now()};
  }
  function localPath(a,to,tag){
    a.global=false;
    let route;
    if((a.place==='home'||a.place.startsWith('house:'))&&['room-use','exit','meet'].includes(tag)){
      // A friend on a call is not in the way: the two stand close on purpose.
      const friend=a.person?.joint&&a.person.partner;
      const others=[...people.values()].filter(b=>b!==a&&b.place===a.place&&!b.path.length&&b.id!==friend);
      if(lastView?.place===a.place)others.push(lastView.position);
      route=window.KkulJoint?.footpath(a.place,a.seatFrom||a,to,others,lastView?.placement);
    }
    route??=KkulWorld.walkRoute(a.place,a.seatFrom||a,to,lastView?.placement)||[];
    notePath(a,tag,to,route);
    plan(a,route,tag);
  }
  // What each resident last said with a neighbour, kept a few minutes so it can answer "무슨 얘기했어?".
  const lastTalk=new Map();
  function cancelMeeting(meet,t,wait=22000){
    if(meet.since&&meet.lines?.length){
      const said=meet.lines.slice(0,Math.min(meet.lines.length,(meet.turn||0)+1));
      for(const id of meet.ids){
        const other=meet.ids.find(o=>o!==id);
        lastTalk.set(id,{with:other,lines:said,at:t});
        // A talk with a neighbour is part of the resident's day: who it was and the first thing that was said.
        window.KkulDay?.record(id,{kind:'talk',place:meet.place,placeLabel:placeLabel(meet.place),activity:'이야기를 나눠요',partner:names.get(other)||'',line:said[0]?.text||''});
      }
    }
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
  // Each stop says what the body does too (body, prop, look), so the sprite can show it:
  // a real seat or the grass to sit on, a trunk to lean on, a crouch over plants, a broom, a stone.
  function stationKind(words,weather,id,isSeat,season,turn=0){
    const seat=isSeat?{body:'seat'}:{};
    if(weather==='비')return isSeat?{kind:'rest',gesture:'umbrella',body:'seat',text:'앉아서 빗소리 듣고 있어요'}
      :{kind:'rest',gesture:'umbrella',text:'잠깐 비 피하고 있어요'};
    if(weather==='눈')return {kind:'rest',gesture:'cold',...seat,text:isSeat?'앉아서 옷에 묻은 눈을 털고 있어요':'어깨에 눈이 쌓여서 좀 털고 있어요'};
    // Miyu does not fish or shade her eyes at the sea: on the pier she watches the light on the water.
    if(/잔교|부두/.test(words)&&id==='miyu')return {kind:'look',gesture:'breathe',...seat,look:'down',text:isSeat?'앉아서 물이 반짝이는 걸 보고 있어요':'물이 반짝여서 보고 있어요'};
    if(/잔교|부두/.test(words)&&['dori','bibi','tori'].includes(id))return {kind:'look',gesture:'fishing',...seat,text:isSeat?'부두 끝에 앉아 낚싯줄을 드리워요':'낚싯줄 던져 놓고 기다리고 있어요'};
    if(isSeat&&/책|시집|서가/.test(words))return {kind:'rest',gesture:'reading',body:'seat',text:'벤치에 앉아 책장을 넘겨요'};
    if(isSeat&&/찻|차 /.test(words+' '))return {kind:'rest',gesture:'tea',body:'seat',text:'앉아서 차 한 잔 마시고 있어요'};
    if(isSeat)return {kind:'rest',gesture:'nod',body:'seat',text:'벤치에 앉아 숨을 돌려요'};
    if(/잔디|풀밭|보자기|꽃자리/.test(words))return {kind:'rest',gesture:'nod',body:'ground',text:'풀밭에 앉아 쉬어요'};
    if(/그늘|볕|쉬/.test(words))return {kind:'rest',gesture:'nod',body:'ground',text:/볕/.test(words)?'볕 드는 자리에 앉아 쉬어요':'그늘에 앉아 쉬어요'};
    if(/바다|부두|잔교/.test(words))return {kind:'look',gesture:'look',prop:'shade',text:'그냥 바다 보고 있어요'};
    if(/물|난간|다리|우물|부들|물길/.test(words))return {kind:'look',gesture:'look',body:'crouch',look:'down',prop:'ripple',text:'물가에 쪼그려 앉아 물속을 들여다봐요'};
    if(/텃밭|채소|모종/.test(words))return {kind:'look',gesture:'watering',body:'crouch',prop:'soil',text:'텃밭 고랑에 쪼그려 앉아 물을 줘요'};
    if(/빨래|바람/.test(words))return {kind:'look',gesture:'wind',text:'잠깐 바람 쐬고 있어요'};
    if(/열매|과일/.test(words))return {kind:'look',gesture:'look',look:'up',text:'나무 위의 열매를 올려다봐요'};
    if(/찻|차 /.test(words+' '))return {kind:'look',gesture:'tea',text:'찻잔을 두 손으로 감싸 쥐어요'};
    if(/쿠키|반죽|수레/.test(words))return {kind:'look',gesture:'eat',text:'간식 좀 먹고 있어요'};
    if(/하늘|구름|별|망원경|수첩/.test(words)&&id==='dot')return {kind:'look',gesture:'photo',text:'빛이 드는 쪽을 골라 한 장 찍어요'};
    if(/책|서가|시집|편지|우체통/.test(words))return {kind:'look',gesture:'reading',text:'책 좀 읽고 있어요'};
    if(/꽃|화분|풀|향기|이끼|허브/.test(words))return {kind:'look',gesture:'ponder',body:'crouch',look:'down',text:'쪼그려 앉아 꽃과 풀을 들여다봐요'};
    if(/하늘|구름|별|망원경/.test(words))return {kind:'look',gesture:'stretching',look:'up',text:'하늘을 올려다보며 기지개를 켜요'};
    if(/길|골목|숲길|들길|모래|공터|광장/.test(words)){
      // On a path a resident sometimes tidies it: sweeps leaves or snow aside, or carries a stray stone off the way.
      // Bibi and dori straighten stones; sori and nunu do not tidy, they watch (CHARACTER_BIBLE).
      const k=['sori','nunu'].includes(id)?2:['bibi','dori'].includes(id)?1:hash(id+'/'+words+'/'+turn)%3;
      if(k===0)return {kind:'look',gesture:'sweep',prop:'broom',text:weather==='눈'?'비를 들고 길가의 눈가루를 쓸어요':season==='가을'?'비를 들고 길에 떨어진 잎을 쓸어 모아요':'비를 들고 길가를 쓸어요'};
      if(k===1)return {kind:'look',gesture:'carry',prop:'stone',text:'길 한가운데 돌멩이를 주워 길가로 옮겨요'};
    }
    return {kind:'look',gesture:'breathe',text:'잠깐 쉬면서 구경하고 있어요'};
  }
  // The work spot of the slot: the body and the hands follow what the resident is said to be doing.
  function activityPose(text,gesture){
    const t=text||'';
    if(/기대/.test(t))return /올려다|하늘|구름/.test(t)?{body:'seat',look:'up',gesture:'look',wantSeat:true}:{body:'lean'};
    if(/병을 놓|내려놓|내려놔/.test(t))return {gesture:'look',body:'crouch',look:'down'};
    if(/유리병/.test(t))return {gesture:'look',prop:'bottle'};
    if(/돌을 천으로|돌을 닦/.test(t))return {gesture:'look',prop:'stone',body:'seat'};
    if(/발을 담가/.test(t))return {body:'seat'};
    if(/앉아|쉬어|쉬고|자리를 잡/.test(t))return {gesture:/책|시집/.test(t)?'reading':/차|찻/.test(t)?'tea':/찍/.test(t)?'photo':gesture==='reading'||gesture==='tea'?gesture:'nod',body:'seat',wantSeat:true};
    if(/수첩|그려|봉투|편지|책|시집/.test(t))return {gesture:'reading'};
    if(/찻잔|차를|찻물|우려/.test(t))return {gesture:'tea'};
    if(/선착장|돌을|조약돌|돌멩이/.test(t))return {gesture:'carry',prop:'stone',body:'crouch'};
    if(/옮겨|나르|얹어|수레/.test(t))return {gesture:'carry',prop:'basket'};
    if(/쿠키|반죽|빚어|굽/.test(t))return {gesture:'cooking'};
    if(/화분|화단|물뿌리개|모종|허브|텃밭/.test(t))return /살펴|들여다/.test(t)?{gesture:'watering',body:'crouch',prop:'soil'}:{gesture:'watering'};
    if(/바라봐|들여다/.test(t))return {gesture:'look',look:'down'};
    if(/올려다|하늘|구름/.test(t))return {gesture:'look',look:'up'};
    return null;
  }
  function buildPlan(a,key){
    const person=a.person,place=a.home.place,empty={key,stops:[],total:0};
    if(!outdoors(place)||person.work||person.resting||sceneWorld.quiet)return empty;
    const list=window.KkulIsland?.stations?.(place)||[];
    if(list.length<3)return empty;
    const pal=mateOf(a),pair=pal?[a.id,pal].sort().join('/'):a.id;
    const seed=hash([sceneWorld.dayKey,sceneWorld.slot,place,pair].join('/'));
    const side=pair===a.id?0:a.id<pal?-1:1;
    const taken=(sites.get(place)?.npcs||[]).filter(n=>n.id!==a.id&&n.id!==pal);
    const home={x:a.home.x,y:a.home.y};
    const scored=list.map(([x,y,words,facing,isSeat],i)=>{
      const at=KkulIsland.stand(place,x,y);if(!at)return null;
      const d=Math.hypot(at.x-home.x,at.y-home.y);
      if(d<22||d>170||taken.some(n=>Math.hypot(n.x-at.x,n.y-at.y)<16))return null;
      return {at,raw:{x,y},words,facing,isSeat,order:hash(seed+'/'+i)+(d>110?4e9:0)};
    }).filter(Boolean).sort((l,r)=>l.order-r.order);
    const extra=Math.min(scored.length,4);
    const work={x:home.x,y:home.y,facing:a.home.facing,gesture:person.life?.gesture||'breathe',text:person.activity,kind:'work',hold:14+seed%11};
    // The work spot shows what the text says: '벤치에 앉아 책장을 넘겨요' sits on that bench with a book.
    const doing=activityPose(person.activity,work.gesture);
    if(doing){
      const {wantSeat,...shown}=doing;
      
      Object.assign(work,shown);
      if(wantSeat){
        const bench=scored.concat(list.map(([x,y,words,facing,isSeat])=>({at:KkulIsland.stand(place,x,y),raw:{x,y},words,facing,isSeat})))
          .find(c=>c?.at&&c.isSeat&&Math.hypot(c.at.x-home.x,c.at.y-home.y)<60);
        if(bench){work.x=bench.at.x;work.y=bench.at.y;work.facing=bench.facing||work.facing;work.seatAt=bench.raw;work.sit=true;}
        else work.body='ground';
      }
    }
    // Two bakers use opposite sides of one cart, not the next two unrelated
    // fallback stations. Derive the positions from the stall in the current map.
    const cart=place==='square'&&side&&/쿠키|과자|반죽/.test(person.activity)&&list.find(s=>s[2]?.includes('수레'));
    if(cart){
      const point=KkulIsland.stand(place,cart[0]+side*16,cart[1]);
      if(point)Object.assign(work,point,{facing:side<0?'right':'left',gesture:'cooking',atCart:true});
    }
    const stops=[work];
    const used=new Set();
    scored.slice(0,extra).forEach((c,n)=>{
      used.add(c);
      const k=stationKind(c.words,sceneWorld.weather,a.id,!!c.isSeat,sceneWorld.season,n);
      stops.push({x:c.at.x,y:c.at.y,facing:c.facing,...k,sit:k.body==='seat',seatAt:k.body==='seat'?c.raw:null,hold:9+hash(seed+'/h'+n)%(k.kind==='rest'?8:13)});
    });
    if(!stops.some(st=>st.kind==='rest')&&stops.length>2){
      // The cycle ends with a real rest: on a free seat of the area if there is one, otherwise leaning on something.
      const last=stops[stops.length-1];
      const seat=scored.find(c=>c.isSeat&&!used.has(c));
      if(seat){
        const k=stationKind(seat.words,sceneWorld.weather,a.id,true,sceneWorld.season);
        Object.assign(last,{x:seat.at.x,y:seat.at.y,facing:seat.facing,prop:'',look:'',seatAt:seat.raw},k,{kind:'rest',sit:true});
      }else Object.assign(last,{prop:'',look:'',seatAt:null},stationKind('그늘',sceneWorld.weather,a.id,false,sceneWorld.season),{kind:'rest',sit:false});
    }
    if(stops.length<2)return empty;
    for(const st of stops){
      if(st.seatAt){
        // A seat stop sits ON the seat (the island's seat point), the partner on the other half of the bench.
        const seat=(KkulIsland.seats?.(place)||[]).find(q=>Math.hypot(q.x-st.seatAt.x,q.y-st.seatAt.y)<3);
        if(seat?.pair&&side)st.seatAt={...seat.pair[side>0?1:0]};
        const foot=KkulIsland.stand(place,st.seatAt.x,st.seatAt.y);if(foot){st.x=foot.x;st.y=foot.y;}
        continue;
      }
      if(side&&!st.atCart){const to=KkulIsland.stand(place,st.x+side*14,st.y);if(to&&Math.abs(to.x-st.x)>5){st.x=to.x;st.y=to.y;}}
    }
    const total=stops.reduce((n,st)=>n+st.hold,0);
    return {key,stops,total,offset:seed%total};
  }
  // A world partner, or the resident's own best friend when both are free in the same place, plan one day together.
  // A friend who is held by the player (a joint action, a walk) is not counted: the one left behind plans alone.
  function mateOf(a){
    const buddy=profiles[a.id].buddy,pal=a.person.partner||(buddy&&profiles[buddy]?.buddy===a.id?buddy:'');
    if(!pal||people.get(pal)?.held||window.KkulTiffs?.apart(a.id,pal,sceneWorld))return '';
    const place=a.home.place;
    return sceneWorld.residents.some(r=>r.id===pal&&r.place===place&&!r.work&&!r.resting&&(!r.partner||r.partner===a.id)&&!r.homeward)?pal:'';
  }
  function planOf(a){
    if(a.solo){
      if(a.solo.until>now()&&a.solo.place===a.home.place)return a.solo.plan;
      a.solo=null;
    }
    const key=[sceneWorld.dayKey,sceneWorld.slot,sceneWorld.weather,a.home.place,a.id,a.person.life?.gesture,a.person.activity,mateOf(a)].join('/');
    if(a.plan?.key!==key)a.plan=buildPlan(a,key);
    return a.plan;
  }
  // Where nothing else is planned (a place with a single free station, a plan with nothing in it) the resident
  // still goes somewhere on purpose: to a station of the area it has not stood at, to look, sit or tidy up there.
  function soloStop(a,t){
    const place=a.place;
    if(!outdoors(place)||place!==a.home.place)return false;
    const list=window.KkulIsland?.stations?.(place)||[],turn=a.round++;
    const others=[...people.values()].filter(b=>b!==a&&b.place===place);
    const pick=list.map(([x,y,words,facing,isSeat],i)=>({at:KkulIsland.stand(place,x,y),raw:{x,y},words,facing,isSeat,i}))
      .filter(c=>c.at&&distance(c.at,a)>20&&!others.some(b=>distance(b,c.at)<18))
      .sort((l,r)=>hash(a.id+'/e'+turn+'/'+l.i)-hash(a.id+'/e'+turn+'/'+r.i))[0];
    if(!pick)return false;
    const k=stationKind(pick.words,sceneWorld.weather,a.id,!!pick.isSeat,sceneWorld.season,turn);
    const stop={x:pick.at.x,y:pick.at.y,facing:pick.facing,...k,sit:k.body==='seat',seatAt:k.body==='seat'?pick.raw:null,hold:12+hash(a.id+'/h'+turn)%10};
    if(stop.seatAt){const foot=KkulIsland.stand(place,stop.seatAt.x,stop.seatAt.y);if(foot){stop.x=foot.x;stop.y=foot.y;}}
    a.solo={place,until:t+stop.hold*1000+1500,plan:{key:'solo/'+a.id+'/'+turn,stops:[stop],total:stop.hold,offset:0}};
    return true;
  }
  // A resident marked as resting naps for four minutes of every six and is up for two: it stretches, looks about
  // and uses the room before lying down again. Nothing here wakes a resident at night.
  const dozing=a=>!!a.person.resting&&(sceneWorld.quiet||(Math.floor(clockMs()/60000)+hash(a.id)%6)%6<4);
  function segmentAt(plan){
    const sec=clockMs()/1000+plan.offset+(plan.shift||0),at=((sec%plan.total)+plan.total)%plan.total;
    let from=0;
    for(let i=0;i<plan.stops.length;i++){
      const end=from+plan.stops[i].hold;
      if(at<end)return {idx:i,remain:(end-at)*1000};
      from=end;
    }
    return {idx:0,remain:1000};
  }
  // A named seat can be just six pixels from the other seat of a narrow bench.
  // Reserve room for the sprite, not just its foot. A late arrival takes a real
  // neighbouring seat or stands at a free edge rather than sitting on thin air.
  function freeStop(a,stop){
    const place=a.place;
    const taken=p=>occupancy(a,p,25)||[...people.values()].some(b=>b!==a&&b.place===place&&
      !b.global&&b.path.length&&distance(b.path.at(-1),p)<25);
    if(!taken(stop))return stop;
    if(stop.seatAt){
      const seat=(window.KkulIsland?.seats?.(place)||[]).filter(q=>distance(q,stop)<54&&!taken(q))
        .sort((x,y)=>distance(x,stop)-distance(y,stop))[0];
      if(seat)return {...stop,x:seat.x,y:seat.y,facing:seat.facing,seatAt:{x:seat.x,y:seat.y}};
    }
    for(const [dx,dy] of [[30,0],[-30,0],[27,13],[-27,13],[29,-13],[-29,-13],[0,30],[0,-30],[46,0],[-46,0],[44,30],[-44,30],[44,-30],[-44,-30]]){
      const p=KkulWorld.walkPoint?.(place,stop.x+dx,stop.y+dy);
      if(!p||taken(p))continue;
      if(!outdoors(place)&&distance(KkulWorld.walkRoute(place,stop,p,lastView?.placement)?.at(-1)||stop,p)>3)continue;
      const away=stop.seatAt?{sit:false,seatAt:null,body:'stand',gesture:'breathe',text:'벤치 곁에서 잠깐 쉬어요'}:{};
      return {...stop,...p,...away};
    }
    return stop;
  }
  function routineGoal(a){
    if(!sceneWorld||a.person?.resting)return null;
    const plan=planOf(a);
    if(!plan.stops.length)return freeStop(a,a.home);
    if(plan.stops[0].atCart)plan.shift=-((clockMs()/1000+plan.offset)%plan.total);
    const seg=segmentAt(plan),stop=freeStop(a,plan.stops[seg.idx]);
    a.stop=stop;a.stopKey=plan.key;a.stopIdx=seg.idx;a.stopArrived=false;
    if(stop.facing)a.facing=stop.facing;
    return {x:stop.x,y:stop.y,place:a.home.place};
  }
  // Go and crouch beside a favourite object. A route that does not reach it is not taken: the resident
  // used to stay put with 'crouched beside the bench' while standing somewhere else.
  function inspect(a,obj,from=a){
    const to={x:obj.x+(from.x<obj.x?-12:12),y:obj.y+9};
    if(occupancy(a,to,22))to.x=2*obj.x-to.x;
    if(occupancy(a,to,22))return false;
    const route=KkulWorld.walkRoute(a.place,a.seatFrom||a,to,lastView?.placement)||[];
    notePath(a,'inspect',to,route);
    const end=route.at(-1);
    if(!end||Math.hypot(end.x-to.x,end.y-to.y)>=4)return false;
    a.global=false;plan(a,route,'inspect');
    a.object={id:obj.id,label:obj.label,craft:obj.craft};a.lookAt={x:obj.x,y:obj.y};
    return true;
  }
  function routine(a,t){
    // Named 'day' so that the step onto a seat below can call plan(): under the old name it threw each time it was reached.
    const day=planOf(a);
    if(!day.stops.length)return false;
    const seg=segmentAt(day);
    if(!a.stop||a.stopKey!==day.key||a.stopIdx!==seg.idx){
      const stop=freeStop(a,day.stops[seg.idx]);
      a.stopKey=day.key;a.stopIdx=seg.idx;a.stop=stop;a.stopArrived=false;
      if(distance(a,stop)>3)localPath(a,stop,'stroll');
      a.next=t+400;return true;
    }
    const stop=a.stop;
    if(distance(a,stop)>22){a.stopArrived=false;localPath(a,stop,'stroll');a.next=t+400;return true;}
    if(!a.stopArrived){
      a.stopArrived=true;if(stop.facing)a.facing=stop.facing;
      if(stop.seatAt&&!a.seatFrom&&Math.hypot(a.x-stop.seatAt.x,a.y-stop.seatAt.y)<=16&&Math.hypot(a.x-stop.seatAt.x,a.y-stop.seatAt.y)>.5){
        // one small step up onto the seat (walked, not popped); the way off starts from the same foot
        const from={x:a.x,y:a.y};plan(a,[stop.seatAt],'seat');a.seatFrom=from;a.stopArrived=false;a.next=t+300;return true;
      }
      a.next=t+Math.min(seg.remain,1800+hash(a.id+t)%2200);return true;
    }
    // Small adjustments around the spot while the gesture goes on.
    const turn=Math.floor(clockMs()/6000),h=hash(a.id+'/'+turn);
    const near=favObject(a,a.place);
    if(near&&distance(stop,near)<60&&h%4===0&&inspect(a,near,stop)){
      // walking over to a favourite object (only when it can really be reached)
    }else if(!stop.atCart&&stop.kind!=='rest'&&!stop.body&&!stop.prop&&!(a.home.station&&stop.kind==='work')&&(stop.kind==='look'?h%8!==0:h%5<4)){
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
      if(seenPreview>=0){for(const [id,a] of Array.from(people))if(!a.held)people.delete(id);daybooks.clear();observedAt=-Infinity;meetings.clear();nextMeeting.clear();lastTalk.clear();voices.clear();scheduleKey='';sceneWorld=null;window.KkulRhythm?.dismiss();}
      seenPreview=jump;
    }
    // Refresh home stations only when public schedules, furniture or weather change.
    if(world===sceneWorld&&scheduleKey)return;
    const key=[world.dayKey,world.slot,world.weather,world.quiet,...world.residents.map(r=>[r.id,r.place,r.work,r.gardenStation,r.life?.gesture,r.joint,r.partner,!!r.shoreSpot].join(':'))].join('/');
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
        const goal=person.shoreSpot?null:routineGoal(a);if(goal){a.x=goal.x;a.y=goal.y;}
      }
      a.person=person;
      const prior=a.home.place;a.home={...spot,place:person.place};
      if(person.place==='home'&&a.departedSlot===world.dayKey+'/'+world.slot)a.home.place='house:'+a.id;
      if(a.greeting&&(world.quiet||person.work||person.resting||prior!==person.place))window.KkulRhythm?.dismiss();
      if(a.place!==a.home.place&&!a.visit&&!a.held&&!a.greeting&&(a.trip!=='transfer'||prior!==person.place)){
        a.use=null;a.remark=null;a.solo=null;
        depart(a,t);transfer(a);
      }
      if(world.quiet&&a.partner)depart(a,t);
      if(world.quiet||person.work||person.resting){a.stop=null;a.stopArrived=false;}
    }
  }
  function outsideDoor(inside){
    const gate=KkulWorld.portal?.(inside);
    if(gate)return {place:gate.exterior,...gate.outside};
    const place=inside==='home'?'square':window.KkulIsland?.district?.(inside.slice(6))||'homes';
    const door=KkulWorld.layout(sceneWorld,place).objects.find(o=>o.dest===inside);
    return door?{place,...KkulWorld.walkPoint(place,door.x,door.y+11)}:{place,x:96,y:98};
  }
  function travelGoal(a){
    if(a.visit==='heading-home'||a.visit==='inside')return 'home';
    return a.home.place==='home'&&a.visit==='leaving'?'house:'+a.id:a.home.place;
  }
  function visitChanged(){
    if(!config.onVisitorsChanged||visitChanged.pending)return;
    visitChanged.pending=true;queueMicrotask(()=>{visitChanged.pending=false;config.onVisitorsChanged?.();});
  }
  function arrived(a,t,foot){
    a.visit='inside';a.next=t+650;plan(a,[],'');a.stop=null;a.stopArrived=false;
    if(foot)Object.assign(a,KkulWorld.walkStep('home',KkulWorld.portal('home').inside,foot.x,foot.y,lastView?.placement));
    window.KkulCollection?.saveGuestFoot?.(a.id,a);visitChanged();
  }
  function checkInvitation(a,t,record){
    if(a.visit==='leaving'&&a.place!=='home'&&!a.path.length){a.visit=null;visitChanged();}
    if(record&&!a.visit){
      a.departedSlot=null;
      a.visit='heading-home';a.homeTurns=0;a.use=null;a.stop=null;a.stopArrived=false;
      if(a.held)return;
      depart(a,t);a.greeting=null;plan(a,[],'');a.global=false;a.next=0;
      if(record.foot){
        // Only a previously arrived guest resumes indoors after reloading.
        a.place='home';arrived(a,t,record.foot);
      }else if(a.place==='home')arrived(a,t);
    }else if(record&&a.visit==='heading-home'&&a.place==='home'&&!a.held)arrived(a,t);
    else if(!record&&a.visit&&a.visit!=='leaving'){
      depart(a,t);a.use=null;a.remark=null;a.stop=null;a.stopArrived=false;
      a.visit=a.place==='home'?'leaving':null;
      if(!a.held){plan(a,[],'');a.global=false;a.next=0;}
      visitChanged();
    }
  }
  const usePoses={
    window:['breathe','stand','창가에 서서 바깥을 내다봐요'],door:['breathe','stand','문가에 나와 바깥 공기를 쐬어요'],
    tidy:['ponder','stand','물건을 하나씩 가지런히 놓아요'],tend:['watering','crouch','화분 잎을 살펴보고 물을 줘요'],
    read:['reading','stand','책장을 한 장씩 넘겨요'],tea:['tea','stand','잔을 들어 한 모금 마셔요'],
    smell:['ponder','crouch','가까이 몸을 숙여 향기를 맡아요'],water:['watering','crouch','흙에 물을 조금 부어요'],
    eat:['eat','stand','한입 맛을 봐요'],sit:['breathe','seat','자리에 앉아 쉬어요'],
    look:['ponder','crouch','고개를 기울여 들여다봐요'],show:['look','stand','손을 대 보고 모양을 살펴요'],
    recall:['ponder','stand','액자 앞에서 한참 사진을 봐요']
  };
  // What a room invites besides tea, a book or a seat: look out of the window, tidy a shelf, tend a plant, step to the door.
  function habitOf(a,o){
    const own=a.place==='house:'+a.id;
    if(o.action==='rain')return 'window';
    if(o.action==='travel')return 'door';
    if(o.action==='bakery'||(own&&['wardrobe','cook'].includes(o.action)))return 'tidy';
    if(/화분|허브|꽃|풀/.test(o.label||'')&&o.kind==='object'&&!o.craft)return 'tend';
    return '';
  }
  function objectsFor(a){
    if(lastView?.place===a.place&&lastView.objects)return lastView.objects;
    return config.roomObjects?.(a.place)||KkulWorld.layout(sceneWorld,a.place,undefined,lastView?.placement).objects;
  }
  function occupancy(a,point,radius=13){
    if(lastView?.place===a.place&&distance(lastView.position,point)<radius)return true;
    return [...people.values()].some(b=>b!==a&&b.place===a.place&&
      (distance(b,point)<radius||(b.use?.point&&distance(b.use.point,point)<radius)));
  }
  // A use reserves a foot position before walking. Nothing is displayed as in use until arrival.
  function chooseRoomUse(a,t){
    const turn=a.homeTurns||0,things=window.KkulThings,choices=[];
    const objects=objectsFor(a);
    // On a call the two do the same thing at the same time: the tea, the book, or a thing looked at together.
    const pal=a.person?.joint&&a.person.partner?people.get(a.person.partner):null,joint=pal&&pal.place===a.place&&!pal.held?a.person.joint:'';
    const shared={tea:['tea'],read:['read','sit'],show:['show']}[joint]||[];
    for(const o of objects){
      if(window.KkulVillage?.usingObject?.(a.place)===o.id)continue;
      const seat=o.seats?.[0];
      const habit=habitOf(a,o);
      const actions=seat?['sit']:o.craft?(o.uses||things?.uses?.(o.craft)||['look']):
        ['read','tea'].includes(o.action)?[o.action]:joint==='show'&&o.kind==='object'&&o.label&&!['travel','sleep','wash','decor'].includes(o.action)?['show']:habit?[habit]:[];
      const fits=actions.filter(action=>usePoses[action]&&(action!=='water'||o.thing)&&(!sceneWorld.quiet||!['water','show'].includes(action)));
      if(!fits.length)continue;
      const base=o.approach||{x:o.x,y:o.y+14};
      const stops=seat?seat.pair:[base,{x:base.x-13,y:base.y+4},{x:base.x+13,y:base.y+4}];
      for(const stop of stops){
        const point=KkulWorld.walkPoint(a.place,stop.x,stop.y);
        const mate=joint&&a.person.partner;
        if(occupancy(a,point,joint?9:13)||[...people.values()].some(b=>b!==a&&b.place===a.place&&b.use?.objectId===o.id&&!seat&&!(mate&&b.id===mate)))continue;
        const action=fits[turn?hash(a.id+'/'+turn+'/'+o.id)%fits.length:0];
        const preferred=profiles[a.id].objects.some(key=>[o.id,o.craft,({read:'books',tea:'teapot',sit:'bench'})[action]].includes(key));
        // On a call the two do the same thing: the tea, the book or the thing that was brought.
        const together=mate&&turn%4!==3&&shared.includes(action)?90+(pal.use?.objectId===o.id?200:0):0;
        const gift=o.kept&&a.place==='house:'+a.id?30:0;
        const score=(o.id===a.lastUsed&&!together?-120:0)+(o.craft&&turn===0?70:0)+together+gift+
          (o.craft&&things?.likes(a.id,o.craft)?25:0)+(preferred?20:0)+hash(a.id+'/'+turn+'/'+o.id)%36;
        choices.push({objectId:o.id,label:o.label,action,point,seat,object:o,score});
        // On a call every free side of the thing is a candidate: the friend may stand in the way of one of them.
        if(!joint)break;
      }
    }
    choices.sort((l,r)=>r.score-l.score);
    for(const use of choices){
      localPath(a,use.seat?.approach||use.point,'room-use');
      const end=a.path.at(-1)||a;
      if(distance(end,use.seat?.approach||use.point)>4)continue;
      if(use.seat&&distance(end,use.point)>.1)a.path.push({...use.point});
      a.use=use;a.stop=null;a.stopArrived=false;a.next=t;a.homeTurns=turn+1;
      return;
    }
    a.use=null;plan(a,[],'');a.next=t+2400;
  }
  function roomUse(a,t){
    if(a.use&&!a.use.since){
      const u=a.use;
      if(distance(a,u.point)>4||occupancy(a,u.point,9)){a.use=null;a.next=t+800;return;}
      if(u.seat)a.facing=u.seat.facing||'down';else face(a,u.object);
      u.since=t;a.lastUsed=u.objectId;a.next=t+5500+hash(a.id+'/'+a.homeTurns)%5000+(a.person.joint&&a.person.partner?3500:0);
      if(sceneWorld.quiet)a.next+=4500;
      if(u.object.craft&&(a.visit||u.object.kept)&&a.homeTurns%3===1&&!sceneWorld.quiet){
        const line=window.KkulThings?.reaction(a.id,u.object.craft,u.object.kept?'kept':'home')?.text;
        if(line)a.remark={line,until:t+3300};
      }
      if(a.visit==='inside')window.KkulCollection?.saveGuestFoot?.(a.id,a);
      return;
    }
    a.use=null;chooseRoomUse(a,t);
  }
  function transfer(a){
    a.solo=null;
    const from=a.place,to=travelGoal(a);
    if(from==='brook'){
      // Out of the tea house: they appear at the foot of the signpost and walk on from there.
      Object.assign(a,outsideDoor('brook'),{global:false});plan(a,[],'');
      if(to!=='brook')transfer(a);
      return;
    }
    if(outdoors(from)){
      const goal=outdoors(to)?(routineGoal(a)||a.home):outsideDoor(to);
      const route=KkulJourney.route(from,a.seatFrom||a,goal.place,goal)||[];
      if(route.length&&a.seatFrom){route.unshift(KkulJourney.global(from,a.seatFrom.x,a.seatFrom.y));a.seatFrom=null;}
      a.lastPath={tag:outdoors(to)?'transfer':'enter',place:goal.place,to:{x:Math.round(goal.x),y:Math.round(goal.y)},len:route.length,ok:route.length>0,at:now()};
      if(route.length){plan(a,route,outdoors(to)?'transfer':'enter');a.global=true;}
      else if(!outdoors(to)&&from===goal.place&&distance(a,goal)<2){
        plan(a,[],'enter');step(a,0);
      }
      else a.next=now()+2000; // try again shortly instead of on every frame
    }else{
      const door=KkulWorld.layout(sceneWorld,from).objects.find(o=>o.action==='travel');
      if(door){
        const exit=door.approach||{x:door.x,y:door.y+6};
        const feet=[exit,{x:exit.x-18,y:exit.y},{x:exit.x+18,y:exit.y}];
        for(const point of feet){
          localPath(a,point,'exit');
          if(distance(a.path.at(-1)||a,point)<3){
            if(!a.path.length)step(a,0);
            return;
          }
        }
        plan(a,[],'');a.next=now()+900;
      }
    }
  }
  // How near a walking resident comes to the player's feet, in world pixels.
  const personal=19;
  function step(a,budget) {
    let point=a.global?KkulJourney.global(a.place,a.x,a.y):a;
    while(budget>.001&&a.path.length){
      const to=a.path[0],dx=to.x-point.x,dy=to.y-point.y,d=Math.hypot(dx,dy);
      if(d<.02){a.path.shift();continue;}
      const walk=Math.min(d,budget);
      a.facing=Math.abs(dx)>=Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';
      let sx=dx/d*walk,sy=dy/d*walk,yielding=false;
      if(lastView?.place===a.place&&lastView.handoff&&!lastView.handoff.some(p=>p.id===a.id)){
        const desired={x:a.x+sx,y:a.y+sy};
        const around=KkulJoint.passStep(a.place,a,desired,lastView.handoff,lastView.placement,22);
        yielding=around!==desired;
        sx=around.x-a.x;sy=around.y-a.y;
      }
      // The player is in the way like anyone else. A resident walks round, and when the spot it is walking to is the
      // one the player stands on, it stops a step short and tries again in a while.
      const me=!yielding&&lastView?.place===a.place&&lastView.position;
      if(me){
        const desired={x:a.x+sx,y:a.y+sy},gap=distance(desired,me);
        if(gap<personal&&gap<distance(a,me)){
          const end=a.path.at(-1),goal=a.global?KkulJourney.locate(end.x,end.y):end;
          if((!a.global||goal.place===a.place)&&distance(goal,me)<personal+3){
            a.path.length=0;a.next=Math.max(a.next||0,now()+1800);break;
          }
          const around=KkulJoint.passStep(a.place,a,desired,[me],lastView.placement,personal);
          yielding=true;sx=around.x-a.x;sy=around.y-a.y;
        }
      }
      point.x+=sx;point.y+=sy;
      if(a.global){const local=KkulJourney.locate(point.x,point.y);a.place=local.place;a.x=local.x;a.y=local.y;}
      a.steps+=Math.hypot(sx,sy);budget-=walk;
      if(yielding)break;
      if(walk===d)a.path.shift();
    }
    a.stride=a.path.length?Math.floor(a.steps/4)%4:-1;
    if(!a.path.length&&a.trip==='transfer')a.global=false;
    if(!a.path.length&&a.trip==='enter'&&travelGoal(a)==='brook'){
      // Through the door: from here the 3D tea house shows them, the village does not.
      a.global=false;a.place='brook';a.x=a.home.x;a.y=a.home.y;a.trip='';a.stride=-1;
    }
    if(!a.path.length&&a.trip==='enter'){
      a.global=false;
      a.place=travelGoal(a);const site=sites.get(a.place);
      const exit=site?.objects.find(o=>o.action==='travel');
      const foot=KkulWorld.portal?.(a.place)?.inside||(exit?KkulWorld.walkPoint(a.place,exit.x,exit.y+9):a.home);
      const entries=[foot,{x:foot.x-16,y:foot.y+3},{x:foot.x+16,y:foot.y+3}];
      const landing=entries.find(pt=>!occupancy(a,pt))||foot;
      a.x=landing.x;a.y=landing.y;
      if(a.visit==='heading-home'&&a.place==='home')arrived(a,now());
      else localPath(a,a.home,'settle');
    }
    if(!a.path.length&&a.trip==='exit'){
      const gate=outsideDoor(a.place);Object.assign(a,gate);
      if(a.visit==='leaving'){
        a.visit=null;a.use=null;a.departedSlot=sceneWorld.dayKey+'/'+sceneWorld.slot;
        if(a.home.place==='home')a.home={place:'house:'+a.id,x:120,y:88,facing:'up'};
        visitChanged();
      }
      transfer(a);
    }
  }
  function favObject(a,place){
    const items=sites.get(place)?.objects||[];
    return items.filter(o=>o.kind==='object'&&profiles[a.id].objects.some(key=>o.id===key||o.craft===key))
      .sort((x,y)=>distance(a,x)-distance(a,y))[0];
  }
  function wander(a,t) {
    if(a.visit){
      if(a.visit==='inside')roomUse(a,t);else transfer(a);
      return;
    }
    if(a.place!==a.home.place){transfer(a);return;}
    if(a.place==='brook'){a.stride=-1;a.stop=null;a.stopArrived=false;a.next=t+4000;return;}
    // Tea, a book, a work shift and sleep each have a stationary part.
    if(a.person.work&&!a.person.resting&&!sceneWorld.quiet){
      // A shift is not one frozen pose: now and then a step to the side (fetch leaves, check the oven) and back.
      a.stop=null;a.stopArrived=false;
      const away=distance(a,a.home)>3,turn=a.workTurn=(a.workTurn||0)+1;
      let to=null;
      if(away)to={x:a.home.x,y:a.home.y};
      else{
        // Indoors the shift takes the worker to the things of the room (the oven, the kettle); elsewhere a step to the side.
        const near=outdoors(a.place)?[]:objectsFor(a).filter(o=>o.kind==='object'&&['bakery','watch-work','cook'].includes(o.action)&&distance(a.home,o)<90)
          .map(o=>({x:o.x+(hash(a.id+'/s'+o.id)%2?9:-9),y:o.y+9})).sort((l,r)=>hash(a.id+'/o'+turn+l.x)-hash(a.id+'/o'+turn+r.x));
        for(const spot of near){
          const point=KkulWorld.walkPoint(a.place,spot.x,spot.y),route=KkulWorld.walkRoute(a.place,a,point,lastView?.placement)||[];
          const end=route.at(-1);if(end&&Math.hypot(end.x-point.x,end.y-point.y)<6&&distance(end,a.home)>14){to={x:end.x,y:end.y};break;}
        }
        if(!to)for(const dx of hash(a.id+'/w'+turn)%2?[12,-12]:[-12,12]){
          const route=KkulWorld.walkRoute(a.place,a,{x:a.home.x+dx,y:a.home.y+2},lastView?.placement)||[];
          const end=route.at(-1);if(end&&Math.hypot(end.x-a.home.x-dx,end.y-a.home.y-2)<3){to={x:a.home.x+dx,y:a.home.y+2};break;}
        }
      }
      if(to)localPath(a,to,'work');else a.stride=-1;
      // Back at the spot the shift goes on for a while; a step aside lasts a few seconds once there.
      const walkMs=a.path.reduce((sum,p,i)=>sum+Math.hypot(p.x-(i?a.path[i-1].x:a.x),p.y-(i?a.path[i-1].y:a.y)),0)/pace(a)*1000;
      a.next=t+(away?walkMs+22000+hash(a.id+'/n'+turn)%16000:walkMs+5000+hash(a.id+turn)%3000);
      return;
    }
    if(dozing(a)||a.person.work||sceneWorld.quiet){
      if(a.use){a.use=null;a.remark=null;plan(a,[],'');}
      a.stride=-1;a.stop=null;a.stopArrived=false;a.next=t+1500;return;
    }
    if(!outdoors(a.place)){roomUse(a,t);return;}
    if(a.person.resting){a.stride=-1;a.stop=null;a.stopArrived=false;a.next=t+1500;return;}
    if(routine(a,t))return;
    if(!a.solo&&soloStop(a,t)&&routine(a,t))return;
    a.stop=null;a.stopArrived=false;
    const seated=a.home.station==='bench'||a.home.station==='water';
    const i=Array.from(names.keys()).indexOf(a.id);
    const off=[[18,6],[-14,8],[9,-7],[0,0]];
    const delta=off[(a.round+i)%off.length];
    const favorite=a.round%3===0?favObject(a,a.place):null;
    if(seated&&a.round%3!==2){plan(a,[],'');}
    else if(favorite&&distance(a.home,favorite)<75&&inspect(a,favorite,a.home)){
      // crouching beside a favourite object
    }else{
      localPath(a,{x:a.home.x+delta[0],y:a.home.y+delta[1]},'stroll');
    }
    a.round++;a.next=t+(seated?8500:3600)+(i%3)*700;
  }
  // When one friend is directly behind the other, give the speaker a little space
  // to step into profile. Never slide a seated friend, or cross the listener.
  function stepBeside(a,b){
    if(!outdoors(a.place)||a.seatFrom||a.stop?.sit&&a.stopArrived||!window.KkulIsland?.stand)return false;
    const dx=a.x-b.x,dy=a.y-b.y,d=distance(a,b);
    if(Math.abs(dx)>=24&&Math.abs(dx)>Math.abs(dy))return false;
    const near=dx<0?-1:1;
    for(const [side,y] of [[near,6],[near,-11],[-near,6]]){
      const dest=KkulIsland.stand(a.place,b.x+side*30,b.y+Math.sign(dy)*y);
      if(!dest||Math.abs(dest.x-b.x)<25||distance(dest,b)>35||occupancy(a,dest,22))continue;
      const route=KkulWorld.walkRoute(a.place,a,dest,lastView?.placement);
      if(!route?.length||distance(route.at(-1),dest)>3)continue;
      let from=a,total=0;
      for(const to of route){
        const x=to.x-from.x,y=to.y-from.y;
        const f=Math.max(0,Math.min(1,((b.x-from.x)*x+(b.y-from.y)*y)/(x*x+y*y||1)));
        if(Math.hypot(from.x+f*x-b.x,from.y+f*y-b.y)<Math.min(19,d)-.01){total=Infinity;break;}
        total+=distance(from,to);from=to;
      }
      if(total>d+24)continue;
      plan(a,route,'meet');a.stopArrived=false;
      return true;
    }
    return false;
  }
  // A passing conversation at the turn of the beach path. Residents keep their real
  // positions. There is no cutscene clock, no saved sleep response, and no need to reply.
  let beach=null,beachDay='';
  const shoreIds=['dori','bibi','sori'];
  function inShoreTalk(a){
    return a.trip==='shore-chat'&&beach?.turn&&(a.id!=='sori'||beach.turn>=7);
  }
  function leaveBeach(t){
    if(!beach)return;
    for(const a of beach.cast){
      if(a.trip!=='shore-chat')continue;
      plan(a,[],'');a.next=t+500+shoreIds.indexOf(a.id)*600;
    }
    nextMeeting.set('shore',Math.max(nextMeeting.get('shore')||0,t+21000));
    beach=null;
    lastView?.answers?.remove();
  }
  function shoreBeat(turn,t,text=''){
    const [d,b,s]=beach.cast;
    const name=window.KkulAvatar?.get()?.name;
    const greeting=window.KkulBonds?.met?.(b.id)===false?'어… 안녕!':name?'어, '+KkulThings.josa(name,'이다','다')+'! 안뇽!':'어, 왔다! 안뇽!';
    const [speaker,words,wait,gesture]=({
      1:[d,'어제 잘 잤어?',2700,'ponder'],
      2:[b,'꿀잠 잤어~!',2650,'laugh'],
      3:[b,greeting,12000,'wave'],
      4:[null,text,2100],
      5:[d,window.KkulBonds?.met?.(d.id)===false?'난 도리야! 처음 보지?':'잘자써?',12000,'wave'],
      6:[null,text,2400],
      7:[s,'얘들아 머해~',3650,'wave'],
      8:[b,'소리야, 이쪽!',2300,'wave']
    })[turn];
    Object.assign(beach,{turn,speaker,words,until:t+wait});
    if(turn===2){
      // Record only what the two neighbours said to each other.
      const lines=[{id:d.id,text:'어제 잘 잤어?'},{id:b.id,text:words}];
      for(const [a,other] of [[d,b],[b,d]]){
        lastTalk.set(a.id,{with:other.id,lines,at:t});
        recordActivity(a.id,'shore','talk','서로 아침 인사를 나눠요','',names.get(other.id));
      }
    }
    if(turn===3){
      const target=[{x:102,y:117},{x:106,y:91},{x:92,y:124}].find(pt=>!occupancy(s,pt,21));
      if(target)localPath(s,target,'shore-chat');
    }
    if(speaker){
      speaker.overlayGesture=gesture;speaker.overlayUntil=t+1450;
      speaker.overlayEmotion='happy';speaker.overlayEmotionUntil=t+1550;
    }
    if(turn===6){
      d.overlayGesture=text.includes('푹')?'laugh':'nod';d.overlayUntil=t+1450;
      d.overlayEmotion='happy';d.overlayEmotionUntil=t+1450;
    }
    if(turn===7)recordActivity(s.id,'shore','talk','모래길에서 친구들에게 인사해요','',names.get(b.id));
  }
  function beachTick(v,t){
    const present=v?.canvas?.isConnected&&v.place==='shore'&&v.position;
    const available=present&&!sceneWorld.quiet&&!field&&!v.busy&&!v.held?.length&&!v.focusMoment&&
      window.KkulRhythm?.intent?.mode!=='quiet'&&!window.KkulRhythm?.notice;
    if(!available){leaveBeach(t);return;}
    if(!beach&&beachDay===sceneWorld.dayKey)return;
    const cast=beach?.cast||shoreIds.map(id=>people.get(id)),[d,b,s]=cast;
    const center={x:60,y:96};
    if(distance(v.position,center)>60||cast.some(a=>!a?.person.shoreSpot||a.place!=='shore'||a.held||a.visit||a.global||
      a.greeting||a.partner||a.use||a.seatedUntil>t||people.get(a.id)!==a||distance(a,v.position)<16)){
      leaveBeach(t);return;
    }
    if(!beach){
      if(![d,b].every(a=>distance(a,a.home)<90&&distance(a.home,v.position)>=21))return;
      beach={cast,turn:0,until:t+8200,at:t,last:t};beachDay=sceneWorld.dayKey;
      for(const a of cast){
        a.stop=null;a.stopArrived=false;a.remark=null;
        if(a!==s&&distance(a,a.home)>2)localPath(a,a.home,'shore-chat');
        else plan(a,[],'shore-chat');
      }
    }
    if(cast.some(a=>a.trip!=='shore-chat')||t-beach.last>5000){leaveBeach(t);return;}
    const dt=Math.min(120,t-beach.last)/1000;beach.last=t;
    for(const a of cast)if(a.path.length)step(a,dt*(a===s?10:pace(a)));
    if(!beach.turn&&distance(d,d.home)<=3&&distance(b,b.home)<=3&&t-beach.at>420)shoreBeat(1,t);
    if(t>beach.until){
      switch(beach.turn){
        case 1:case 2:case 4:case 7:shoreBeat(beach.turn+1,t);break;
        case 6:
          if(distance(s,b)<47){shoreBeat(7,t);break;}
          if(!s.path.length||t-beach.until>8000){leaveBeach(t);return;}
          beach.speaker=null;beach.words='';break;
        default:leaveBeach(t);return;
      }
    }
    if(!beach.turn)return;
    const to=beach.turn>=7?s:beach.turn>=3?v.position:null;
    face(b,to||d);face(d,to||b);
    if(!s.path.length)face(s,center);
  }
  function shoreAnswers(v){
    const n=beach?.turn;
    if(n!==3&&n!==5){v.answers?.remove();return;}
    if(v.answers?.isConnected&&v.answers.dataset.turn===String(n))return;
    v.answers?.remove();
    const answers=node('div','vs-shore-answers'),scene=beach;
    answers.dataset.turn=n;answers.setAttribute('role','group');answers.setAttribute('aria-label','한마디 건네기');
    const peer=scene.cast[n===3?1:0].id;
    const choices=n===3?[['hi','하이~'],['wave','안뇽!']]:
      window.KkulBonds?.met?.(peer)===false?[['ok','응, 처음이야!'],['good','반가워~']]:[['ok','나쁘지 않아'],['good','푹 잤어~']];
    for(const [id,label] of choices){
      const button=control('shore-'+id,label,()=>{
        if(scene!==beach||v!==lastView||beach.turn!==n||field||v.busy)return;
        window.KkulBonds?.mark(peer,'talk');
        shoreBeat(n+1,now(),label);paintBubble();
      });
      button.classList.add('vv-soft');answers.append(button);
    }
    v.canvas.parentElement.append(answers);v.answers=answers;
  }
  function setUpMeetings(t){
    if(sceneWorld.quiet)return;
    const byPlace=new Map();
    for(const a of people.values()){
      if(a.trip==='shore-chat'||a.held||a.greeting||field?.id===a.id||a.place==='brook'||a.global||a.seatedUntil>t)continue;
      if(a.visit ? a.visit!=='inside'||a.homeTurns<1||a.path.length : a.person.work||a.person.resting||a.person.homeward||a.place!==a.home.place)continue;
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
        const companions=profiles[a.id].buddy===b.id&&profiles[b.id].buddy===a.id;
        // two who fell out today do not stop to chat until it is mended (village-tiffs.js)
        if(d<96&&(pairNext.get(key)||0)<=t&&!window.KkulTiffs?.apart(a.id,b.id,sceneWorld))choices.push({a,b,score:d-(a.person.partner===b.id?48:companions?30:0),key});
      }
      choices.sort((l,r)=>l.score-r.score);
      if(!choices.length)continue;
      const {a,b,key:pairKey}=choices[turns%Math.min(choices.length,2)];
      // Capture the two real activities before clearing them. After assigning a
      // partner, currentGesture() is the conversation pose for both residents.
      const hint={a:currentGesture(a,t),b:currentGesture(b,t)};
      a.use=null;b.use=null;
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
      const flanking=stepBeside(a,b);
      if(!flanking&&d>33){
        const dest={x:a.x+dx*(d-27)/d,y:a.y+dy*(d-27)/d};localPath(a,dest,'meet');
        if(a.path.length)a.stopArrived=false;
      }else if(!flanking)plan(a,[],'meet');
      plan(b,[],'meet');face(b,a);
      a.partner=b.id;b.partner=a.id;
      meetings.set(place,{place,ids:[a.id,b.id],pairKey,hint,flanking,since:0,approachAt:t,turn:0,serial:turns});
    }
  }
  function updateMeetings(t){
    const busy=p=>!p||p.held||!p.visit&&(p.person.work||p.person.homeward||p.person.resting);
    for(const m of meetings.values()){
      const [a,b]=m.ids.map(id=>people.get(id));
      if(sceneWorld.quiet||busy(a)||busy(b)||a.place!==b.place||a.place!==m.place||m.since&&distance(a,b)>52){cancelMeeting(m,t,650);continue;}
      if(!m.since){
        if(distance(a,b)>37||m.flanking&&a.path.length){if(t-m.approachAt>16000)cancelMeeting(m,t);continue;}
        plan(a,[],'meet');plan(b,[],'meet');face(a,b);face(b,a);m.since=t;
        m.story=voices.story(a.id,b.id,sceneWorld,m.place,m.hint);
        m.lines=m.story?.lines||voices.exchange(a.id,b.id,sceneWorld,m.place,m.serial,m.hint);
        pairNext.set(m.pairKey,t+55000+hash(m.pairKey+m.serial)%40000);
        visits.set(m.place,m.serial+1);
      }
      if(field?.meeting===m)continue;
      // A passing player can draw a quick glance, then the friends turn back.
      if(!a.path.length&&!(a.overlayUntil>t))face(a,b);
      if(!b.path.length&&!(b.overlayUntil>t))face(b,a);
      const next=Math.floor((t-m.since)/3150);
      // After a suspended tab, only the lines reached before suspension are history.
      if(next>m.turn+1){cancelMeeting(m,t);continue;}
      m.turn=next;
      if(m.turn>=m.lines.length){m.story?.finish();cancelMeeting(m,t);continue;}
    }
    setUpMeetings(t);
  }
  function tick(world=sceneWorld,t=now()){
    if(!world)return;
    // After a pause (overlay closed, tab hidden) a change of the schedule is walked from where each resident was,
    // for as long as it has really been under way: at most the time since the hour, never the whole pause at once.
    const gap=tickAt<0?0:t-tickAt;
    if(gap>8000){const d=new Date(clockMs());resumeSec=Math.min(gap/1000,d.getMinutes()*60+d.getSeconds());}
    readSchedule(world,t);
    resumeSec=0;
    if(tickAt>=0&&t-tickAt<15)return;
    const dt=tickAt<0?0:Math.min(t-tickAt,3600000)/1000;tickAt=t;
    const invitations=window.KkulCollection?.visits?.()||[],stamp=Date.now();
    beachTick(lastView,t);
    for(const a of people.values()){
      checkInvitation(a,t,invitations.find(v=>v.id===a.id&&v.until>stamp));
      if(a.use?.object.thing&&lastView?.place===a.place&&lastView.objects&&
        !lastView.objects.some(o=>o.id===a.use.objectId&&o.x===a.use.object.x&&o.y===a.use.object.y)){
        a.use=null;a.remark=null;plan(a,[],'');a.next=t+350;
      }
      if(a.held||field?.id===a.id||a.trip==='shore-chat')continue;
      // Safety latches: a greeting whose encounter was never closed (the rhythm stops ticking while a
      // subpage is open) and a partner left over from a meeting that no longer exists both let go.
      if(a.greeting&&t-(a.greeting.at||t)>25000&&!window.KkulRhythm?.notice){a.greeting=null;plan(a,[],'');a.next=t+600;}
      if(a.partner&&!a.greeting){const m=meetings.get(a.place);if(!m||!m.ids.includes(a.id)){a.partner='';if(a.trip==='meet')plan(a,[],'');a.next=Math.min(a.next||t,t+900);}}
      if(a.greeting){
        if(a.path.length)step(a,a.greeting.speed*dt);
        if(!a.path.length)face(a,a.greeting.look);
        continue;
      }
      // Standing where the player has just come to stand (to hand something to a neighbour, for a picture): the
      // resident makes room, a few steps to the nearest free ground. Someone seated or using a thing stays.
      const me=lastView?.place===a.place&&lastView.position;
      if(me&&!a.path.length&&distance(a,me)<17&&!a.use?.since&&!(a.stop?.sit&&a.stopArrived)&&!((a.seatedUntil||0)>t)&&t>=(a.asideAt||0)){
        const free=[[1,0],[-1,0],[.7,.7],[-.7,.7],[0,1],[.7,-.7],[-.7,-.7],[0,-1]].map(([dx,dy])=>({x:me.x+dx*25,y:me.y+dy*25}))
          .filter(pt=>distance(KkulWorld.walkPoint(a.place,pt.x,pt.y),pt)<2&&!occupancy(a,pt,13))
          .sort((p,q)=>distance(a,p)-distance(a,q))[0];
        a.asideAt=t+2500;
        if(free){a.use=null;localPath(a,free,'aside');a.next=Math.max(a.next||0,t+2200);}
      }
      if(a.path.length){const owed=a.owed;a.owed=null;step(a,pace(a)*(owed??dt));if(!a.path.length&&a.trip==='inspect'&&a.lookAt)face(a,a.lookAt);}
      if(!a.partner&&!a.path.length&&t>=a.next)wander(a,t);
    }
    updateMeetings(t);
    if(t-observedAt>=500){
      observedAt=t;
      for(const a of people.values()){
        if(a.held||a.greeting||field?.id===a.id)continue;
        const e=actualActivity(a);
        if(!['idle','walk'].includes(e.kind))recordActivity(a.id,a.place,e.kind,e.activity,e.object,e.partner,e.habit);
      }
    }
  }
  function hold(id,place,foot){
    const a=people.get(id);if(!a||!foot)return;
    if(a.greeting)window.KkulRhythm?.dismiss();
    if(!a.held)depart(a,now());
    a.held=true;a.use=null;a.remark=null;a.global=false;a.seatFrom=null;a.seatedUntil=0;plan(a,[],'');a.place=place;a.x=foot.x;a.y=foot.y;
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
    depart(a,now());a.held=false;a.heldActivity='';a.seatFrom=null;a.seatedUntil=0;a.place=place;a.x=foot.x;a.y=foot.y;a.facing=foot.facing||a.facing;
    a.global=false;plan(a,[],'');a.next=now()+4200;
  }
  // Asked to sit down on a seat: stays seated there for a while, then steps off and goes back to its own day.
  function settle(id,place,foot,from,ms=40000){
    const a=people.get(id);if(!a||!foot)return;
    release(id,place,foot);a.seatFrom=from?{x:from.x,y:from.y}:null;a.seatedUntil=now()+ms;a.next=now()+ms;a.seatedOn=foot.label||'';
  }
  // Walk over to a thing somebody put down or planted, when free to. True when the resident set off.
  function lookAt(id,obj){
    const a=people.get(id);
    if(a?.visit||a?.use)return false;
    if(!a||!obj||a.held||a.partner||a.greeting||field?.id===id||a.path.length||a.person?.resting||a.person?.work||sceneWorld?.quiet||(a.seatedUntil||0)>now())return false;
    if(!inspect(a,obj))return false;
    a.next=now()+9000;return true;
  }
  const replyMood={laugh:'amused',wave:'happy',hide:'shy',yawn:'tired',ponder:'thoughtful'};
  function speakingMove(a){
    const m=meetings.get(a.place);
    if(!m?.since||field?.meeting===m||m.lines[m.turn]?.id!==a.id)return '';
    return m.story?.moves[m.turn]||'';
  }
  function currentGesture(a,t) {
    if(a.greeting)return a.path.length?'stroll':a.greeting.gesture;
    if(a.overlayUntil>t)return a.overlayGesture;
    if(a.trip==='shore-chat')return a.path.length?'stroll':'breathe';
    if(a.partner)return a.path.length?'stroll':speakingMove(a)||'breathe';
    if(a.path.length)return 'stroll';
    if(a.use?.since)return usePoses[a.use.action][0];
    if(a.trip==='inspect')return 'ponder';
    if(a.stop&&a.stopArrived&&a.stop.gesture){
      // Between the long gestures a standing resident now and then stretches or takes a breath.
      if(a.stop.kind==='look'&&['ponder','breathe'].includes(a.stop.gesture)&&!a.stop.body&&!a.stop.look){
        const h=hash(a.id+'/g'+Math.floor(clockMs()/5000));
        if(h%4===0)return 'stretching';
        if(h%4===1)return 'breathe';
      }
      return a.stop.gesture;
    }
    if(!sceneWorld?.quiet&&!a.person.resting){const d=activityPose(a.person.activity,a.person.life?.gesture);if(d?.gesture)return d.gesture;}
    return a.person.life?.gesture||'breathe';
  }
  function state(id) {
    if(!sceneWorld)return null;
    tick();const a=people.get(id);if(!a)return null;
    const gesture=currentGesture(a,now());
    const aside=a.trip==='work'&&a.path.length>0;
    const activity=inShoreTalk(a)?'물가에서 아침 인사를 나눠요':aside?a.person.activity:a.greeting?(a.path.length?'인사하러 몇 걸음 다가와요':'당신 쪽을 바라봐요'):a.held&&a.heldActivity?a.heldActivity:a.partner?names.get(a.partner)+(a.path.length?'에게 다가가요':'와 이야기를 나눠요'):a.path.length?'길을 따라 걷고 있어요':
      callOf(a)?a.person.activity:a.use?.since&&a.use.object?.kept&&a.place==='house:'+a.id?giftText(a.use.action,a.use.object.craft):a.use?.since?usePoses[a.use.action][2]:a.trip==='inspect'&&a.object?a.object.label+' 곁에 쪼그려 앉았어요':(a.seatedUntil||0)>now()?(a.seatedOn?a.seatedOn+'에 앉아 있어요':'자리에 앉아 있어요'):a.stop&&a.stopArrived&&a.stop.text?a.stop.text:a.visit==='inside'?'방 안을 둘러봐요':a.person.activity;
    const conversation=a.partner&&meetings.get(a.place);
    const out={id:a.id,place:a.place,x:a.x,y:a.y,facing:a.facing,partner:a.partner,gesture,activity,
      talking:!!inShoreTalk(a)||!!(conversation?.since&&conversation.ids.includes(a.id)&&conversation.ids.includes(a.partner)),
      visit:a.visit||null,using:a.use?.since?{objectId:a.use.objectId,label:a.use.label,action:a.use.action}:null,
      looking:a.use?.since?a.use.objectId:a.trip==='inspect'&&!a.path.length&&a.object?a.object.id:'',seated:((a.seatedUntil||0)>now()||a.use?.since&&a.use.action==='sit')&&!a.path.length,
      destination:a.path.length&&!aside?{...a.path.at(-1)}:null,held:a.held,scheduleKey:sceneWorld.dayKey+'/'+sceneWorld.slot};
    if(debugOn)out.why=why(a,gesture);
    return out;
  }
  // Debug inspector: why a resident is where it is and what the village would draw. Not shown to the user.
  let debugOn=false,testBubble=null;const lastIntent=new Map();
  function intentOf(a){
    if(a.place==='brook')return 'brook';
    if(field?.id===a.id)return 'field';
    if(a.held)return 'held';
    if(a.greeting)return a.path.length?'greet-walk':'greet-look';
    if(a.partner){const m=meetings.get(a.place);return !m||!m.ids.includes(a.id)?'meet-orphan':m.since?'meet-talk':'meet-approach';}
    if(a.path.length)return 'walk:'+(a.trip||'?');
    if(sceneWorld.quiet)return 'night';
    if(a.person.resting)return 'rest-sched';
    if(a.person.work)return 'work:'+a.person.work;
    if(a.trip==='inspect')return 'inspect';
    if(a.stop)return a.stopArrived?'stop:'+a.stop.kind:'stop-pending';
    return 'wander';
  }
  function why(a,gesture=currentGesture(a,now())){
    const t=now(),intent=intentOf(a),prev=lastIntent.get(a.id);
    if(!prev||prev.intent!==intent)lastIntent.set(a.id,{intent,since:t});
    const since=lastIntent.get(a.id).since;
    let until=null,nextThing=null;
    const plan=a.plan;
    if(a.stop&&plan?.stops?.length&&plan.key===a.stopKey){
      const seg=segmentAt(plan);until=Math.round(seg.remain);
      const nx=plan.stops[(seg.idx+1)%plan.stops.length];nextThing=nx.text||nx.kind;
    }
    const goal=a.stop?{x:a.stop.x,y:a.stop.y}:null;
    return {intent,sinceMs:Math.round(t-since),untilMs:until,nextMs:Math.round((a.next||0)-t),next:nextThing,
      trip:a.trip||'',pathLeft:a.path.length,lastPath:a.lastPath?{...a.lastPath,ageMs:Math.round(t-a.lastPath.at)}:null,
      goalDist:goal?Math.round(distance(a,goal)):null,home:a.home.place,
      greetingAgeMs:a.greeting?Math.round(t-(a.greeting.at||t)):null,
      pose:drawnPose(a,gesture),stopText:a.stop?.text||'',work:a.person.work||'',resting:!!a.person.resting};
  }
  // What the village draws for this resident right now: body pose and the hand gesture or prop.
  function drawnPose(a,gesture){
    const walking=a.path.length>0&&!a.held;
    const pose=poseOf(a);
    const seat=!!a.stop?.sit&&a.stopArrived&&!a.path.length&&!a.greeting;
    const body=walking?'walk':pose&&pose.body!=='stand'?pose.body:seat?'seat':['huddle','cold','nod','yawn'].includes(gesture)?'sit2':'stand';
    return {body,gesture,prop:pose?.prop||'',look:pose?.look||''};
  }
  // Body, prop and gaze for companions.js. Null while walking, greeting, talking, held or asleep:
  // those keep the poses the village already draws.
  function poseOf(a){
    if(a.trip==='shore-chat')return null;
    if(a.use?.since&&!a.held&&!a.partner&&!a.path.length&&!a.greeting&&field?.id!==a.id){
      const pose=usePoses[a.use.action];
      const inspectingStone=a.use.action==='show'&&window.KkulThings?.group(a.use.object.craft)==='stone';
      return {body:pose[1],prop:a.use.action==='water'||a.use.action==='tend'?'soil':inspectingStone?'stone':'',look:['read','smell','water','look','eat','tidy','tend'].includes(a.use.action)?'down':['window','door'].includes(a.use.action)?'up':''};
    }
    if(!sceneWorld||a.held||a.greeting||a.partner||a.path.length||sceneWorld.quiet||field?.id===a.id||a.overlayUntil>now())return null;
    if(a.trip==='inspect'&&a.object)return {body:'crouch',prop:'',look:'down'};
    const s=a.stop;
    if(s&&a.stopArrived&&(s.body||s.prop||s.look))return {body:s.body||'stand',prop:s.prop||'',look:s.look||''};
    if(!s&&!a.person.resting&&a.place!=='brook'){
      const d=activityPose(a.person.activity,a.person.life?.gesture);
      if(d&&(d.body||d.prop||d.look))return {body:d.body==='seat'?'ground':d.body||'stand',prop:d.prop||'',look:d.look||''};
    }
    return null;
  }
  const hints=new Map();
  // companions.js asks for the pose of a resident it is about to draw at (x,y) feet; only a live figure
  // drawn this moment at that spot gets one, so the album, the map and joint actions are untouched.
  function drawHint(id,x,y){
    const h=hints.get(id);
    if(!h||now()-h.t>1500||Math.abs(h.x-x)>3||Math.abs(h.y-y)>2)return null;
    return h.pose;
  }
  function greet(id,look,gesture,route=[],speed=16){
    if(beach)return false;
    const a=people.get(id);
    if(a?.visit||a?.use)return false;
    if(!a||a.held||a.partner||a.global||field||a.person.resting||a.person.work||a.person.homeward||a.place==='brook'||sceneWorld.quiet||(a.seatedUntil||0)>now())return false;
    a.greeting={look:{x:look.x,y:look.y},gesture,speed,at:now()};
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
      const move=a.partner&&speakingMove(a);
      const felt=(a.overlayEmotionUntil||0)>now()?{emotion:a.overlayEmotion}:move?{emotion:replyMood[move]||'calm'}:{};
      const person={...a.person,...(a.visit?{resting:false,work:null}:a.person.resting&&!dozing(a)?{resting:false}:{}),place,partner:a.partner,life:{...a.person.life,gesture,...felt}};
      const point=options.engaged?.id===a.id?options.engaged:a;
      const sitting=(a.use?.since&&a.use.action==='sit'||!!a.stop?.sit&&a.stopArrived||(a.seatedUntil||0)>now())&&!a.path.length&&!a.greeting&&a.place===place;
      const pose=options.engaged?.id===a.id?null:poseOf(a);
      if(pose)hints.set(a.id,{x:point.x,y:point.y,pose,t:now()});else hints.delete(a.id);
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
  function closeField(preserve=false){
    if(!preserve)interruptedTalks.clear();
    if(!field)return;
    field.echo?.box.remove();
    clearTimeout(field.reveal);
    clearTimeout(field.fade);
    if(preserve&&!field.sensitive&&!field.leaveAfter&&field.history.some(row=>row.from==='me')){
      interruptedTalks.set(field.id,field.history.slice(-80));
    }
    // Whoever was asked to sit stays seated after a few words, until the sitting time is over.
    const a=people.get(field.id);if(a)a.next=Math.max(now()+1400,a.seatedUntil||0);
    const meeting=field.meeting;
    if(meeting&&meetings.get(meeting.place)===meeting){
      const [one,two]=meeting.ids.map(id=>people.get(id));
      face(one,two);face(two,one);
      meeting.since=now()-(meeting.turn+1)*3150;
    }
    window.KkulDialogue?.cancel?.('field/'+field.id);
    field=null;
    if(lastView?.fieldPane){lastView.fieldPane.releaseViewport?.();lastView.fieldPane.remove();lastView.fieldPane=null;}
    if(lastView?.bubble){lastView.bubble.hidden=true;lastView.line.textContent='';lastView.by.textContent='';}
    // An accepted greeting was dismissed when the form opened. Reconcile the controls
    // after this draw, unless another conversation replaced it in the same turn.
    queueMicrotask(()=>{if(!field)config.onConversationEnd?.();});
  }
  function closeWithFocus(){closeField();lastView?.canvas?.focus({preventScroll:true});}
  function nearestObject(a){
    const items=lastView?.objects&&lastView.place===a.place?lastView.objects:sites.get(a.place)?.objects||[];
    return items.filter(o=>o.kind==='object'&&!['travel','decor'].includes(o.action)&&distance(a,o)<=56)
      .sort((x,y)=>distance(a,x)-distance(a,y))[0]||null;
  }
  function openField(id,fromMeeting=false,opening='',night=false) {
    const v=lastView,a=people.get(id);if(!a||!v?.canvas.isConnected||a.place!==v.place)return false;
    const live=(v.figures||[]).find(f=>f.id===id);
    if(live&&Number.isFinite(live.x)&&!a.held){a.x=live.x;a.y=live.y;}
    if(distance(a,v.position)>76)return false;
    window.KkulToday?.mark('talk');
    const hello=window.KkulRhythm?.notice;
    if(!opening&&hello?.id===id&&hello.offer==='talk')opening=hello.line;
    window.KkulRhythm?.dismiss();
    closeField(true);const oldMate=a.partner,meet=oldMate&&meetings.get(a.place);
    const joined=fromMeeting&&meet?.since?meet:null;
    const heard=joined?.lines[joined.turn]?.text||(beach?.speaker===a?beach.words:'');
    const beforeTalk=actualActivity(a);
    if(beforeTalk.kind!=='idle')recordActivity(id,a.place,beforeTalk.kind,beforeTalk.activity,beforeTalk.object,beforeTalk.partner);
    if(!joined)depart(a,now());
    plan(a,[],'');face(a,v.position);
    if(joined){const friend=people.get(oldMate);if(friend)face(friend,v.position);}
    const obj=nearestObject(a);
    const visit=window.KkulVillage?.visitContext?.(id);
    const cup=visit?.recent?.filter(e=>e.kind==='drink'&&e.makerId===id).at(-1);
    const served=cup&&a.lastCupHeard!==cup.visit?'방금 따른 거라 뜨거워. 조심해.':'';
    if(cup)a.lastCupHeard=cup.visit;
    // Joining an ongoing exchange or a visit keeps its real cue.
    const bonds=window.KkulBonds;
    const introductory=!heard&&!served&&!night&&(bonds?.met?.(id)===false||hello?.id===id&&hello.stranger);
    const first=heard||opening||served||bonds?.opening?.(id,sceneWorld.quiet)||
      (sceneWorld.quiet?'응, 여기 있어.':window.KkulNeighborTalk?.opening?.(id)||'안녕!');
    if(!night)bonds?.notice?.(id);
    const previous=interruptedTalks.get(id)||[];
    interruptedTalks.delete(id);
    const heardNow=joined?joined.lines.slice(0,joined.turn+1).map(l=>({from:'pal',id:l.id,text:l.text})):[{from:'pal',id,text:first,...(introductory?{beat:{topic:'chat',act:'intro'}}:{})}];
    const history=[...previous,...heardNow].slice(-80);
    field={id,place:a.place,at:{x:v.position.x,y:v.position.y},beforeTalk,history,line:first,sending:false,object:obj,action:null,meeting:joined};
    const form=node('form','vs-field');form.setAttribute('aria-label',names.get(id)+' 현장 대화');
    const head=node('div','vs-field-head');
    head.append(node('span','',joined?joined.ids.map(i=>names.get(i)).join(', ')+' 곁에서':names.get(id)+'에게'),
      control('end-field',joined?'둘의 이야기 마저 듣기':'인사하고 헤어지기',closeWithFocus));form.append(head);
    const row=node('div','vs-compose');
    const input=node('input','vs-field-input');input.placeholder='작게 한마디';input.setAttribute('aria-label',names.get(id)+'에게 할 말');input.maxLength=400;input.autocomplete='off';input.dataset.v='field-input';
    const send=node('button','vs-field-send','말하기');send.type='submit';send.dataset.v='field-send';row.append(input,send);form.append(row);
    form.classList.add('vs-room-compose');v.canvas.parentElement.after(form);
    v.fieldPane=form;
    const shell=v.canvas.closest('#villageOv');
    const portrait=shell?.querySelector('.vv-presence .vv-face');
    if(portrait && shell.querySelector('[data-v="field-talk"]')?.getAttribute('aria-label')?.startsWith(names.get(id))){
      const copy=portrait.cloneNode(true);
      if(copy.tagName==='CANVAS')copy.getContext('2d').drawImage(portrait,0,0);
      copy.setAttribute('aria-hidden','true');head.prepend(copy);
    }
    // A private aside is deliberately absent from both the field history
    // and the language model prompt. The village hears just a greeting.
    if(!joined&&!introductory&&window.KkulCare?.available()){
      const current=field;
      const aside=()=>{
        if(field!==current||field.sending||field.sensitive||field.leaveAfter||field.action||input.value.trim())return;
        window.KkulCare.show(id,form,closeWithFocus,(line,reply)=>{
          if(field!==current)return;
          field.echo?.box.remove();field.echo=null;
          field.line=line;
          a.overlayGesture=reply?'wave':'breathe';a.overlayUntil=now()+2300;
          a.overlayEmotion=reply?'happy':'shy';a.overlayEmotionUntil=now()+2300;
          paintBubble();
        });
      };
      const button=control('field-care','어젯밤 얘기',aside);
      head.insertBefore(button,head.lastElementChild);
      input.addEventListener('input',()=>button.hidden=!!(input.value.trim()||current.sending||current.sensitive||current.leaveAfter||current.action));
      if(night)aside();
    }
    if(shell)shell.scrollTop=0;
    // A mobile keyboard changes the visual viewport separately from the game.
    // Keep the input in view without magnifying the map or scrolling the page.
    const vp=window.visualViewport;
    const fit=()=>{
      if(!shell||!vp)return;
      const raised=window.innerHeight-vp.height>100;
      shell.toggleAttribute('data-keyboard',raised);
      shell.style.setProperty('--visible-village',vp.height+'px');
      shell.style.setProperty('--screen-top',vp.offsetTop+'px');
      if(raised)shell.scrollTop=0;
      paintBubble();
    };
    if(vp&&shell){
      vp.addEventListener('resize',fit);vp.addEventListener('scroll',fit);fit();
      form.releaseViewport=()=>{
        vp.removeEventListener('resize',fit);vp.removeEventListener('scroll',fit);
        shell.removeAttribute('data-keyboard');
        shell.style.removeProperty('--visible-village');shell.style.removeProperty('--screen-top');
      };
    }
    input.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeWithFocus();}});
    form.addEventListener('submit',async e=>{
      e.preventDefault();const f=field,text=input.value.trim();if(!f||!text||f.sending)return;
      speakHere(v,f,text);
      window.KkulRhythm?.setIntent(text);
      f.sending=true;send.disabled=true;input.value='';
      const asideButton=form.querySelector('[data-v="field-care"]');
      if(asideButton)asideButton.hidden=true;
      f.action=null;form.querySelector('[data-v="field-action"]')?.remove();
      const turn=(f.turn||0)+1;f.turn=turn;
      const args={place:f.place,object:nearestObject(a),history:f.history.slice(-80),visit:window.KkulVillage?.visitContext?.(id)};
      let reply;
      try{reply=await window.KkulNeighborTalk?.field(id,text,args);}
      catch(_){reply=null;}
      if(field!==f)return;
      if(!form.isConnected){closeField();return;}
      f.sending=false;send.disabled=false;
      const words=typeof reply==='string'?reply:reply?.text;
      if(reply?.safety||reply?.policy)f.sensitive=true;
      f.history.push({from:'me',text},{from:'pal',id,text:words||'',...(reply?.beat?{beat:reply.beat}:{}),...(reply?.safety&&(reply.safetyKind==='body'||reply.safetyKind==='crisis'&&/119/.test(words||''))?{source:'safety',safetyKind:'body'}:{})});if(f.history.length>80)f.history.splice(0,f.history.length-80);
      // The first real exchange of a visit is what the keepsake drawer remembers; a safety answer is never kept.
      if(words&&!reply?.policy&&!reply?.safety&&!f.kept){f.kept=true;window.KkulBonds?.mark(id,'talk');try{config.onTalk?.(id);}catch(_){}}
      // a feeling given its name, or a goodnight in one line, is a page on the shelf (village-skills.js); never a line that was answered with worry
      if(words)try{window.KkulSkills?.said?.(id,text,{channel:'field',care:!!(reply?.policy||reply?.safety||reply?.hold)});}catch(_){}
      f.line=words??'잠깐만. 방금 한마디만 다시 해 줄래?';
      if(reply?.gesture){a.overlayGesture=reply.gesture;a.overlayUntil=now()+2800;}
      if(reply?.emotion){a.overlayEmotion=reply.emotion;a.overlayEmotionUntil=now()+4200;}
      f.action=reply?.action||null;
      form.querySelector('[data-v="field-action"]')?.remove();
      if(f.action&&config.doAction){
        const action=typeof f.action==='string'?f.action:f.action.id;
        const label=f.action.label||{sit:'같이 앉기',tea:'차 마시기',walk:'같이 걷기',photo:'함께 사진',hug:'안아 주기',read:'책 펼치기'}[action];
        // What the resident was asked to do alone ("저 의자에 앉아 봐") it simply does, a moment after answering.
        if(action&&f.action.auto){
          const act=f.action;f.action=null;
          setTimeout(()=>{if(field===f&&f.turn===turn&&f.place===lastView?.place){closeField(true);config.doAction(id,action,act.object,act);}},1300);
        }else if(action&&label)form.append(control('field-action',label,()=>{const act=f.action,hint=act?.object;closeField(true);config.doAction(id,action,hint,act);}));
      }
      if(reply?.ending||reply?.closing||reply?.close){f.leaveAfter=now()+2300;}
      if(asideButton&&!f.action&&!f.sensitive&&!f.leaveAfter&&!input.value.trim())asideButton.hidden=false;
      // Keep both speakers visible when there is room. An urgent reply has
      // priority over the echo, even when the keyboard leaves very little space.
      if(reply?.safety||reply?.policy){f.echo?.box.remove();f.echo=null;}
      const echo=f.echo;
      if(echo){
        const ms=echo.firstUntil-now();
        if(ms>0)f.reveal=setTimeout(()=>{if(field?.echo===echo)paintBubble();},ms+1);
        f.fade=setTimeout(()=>{if(field?.echo===echo){echo.box.remove();f.echo=null;}},Math.min(11000,4900+text.length*85));
      }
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
  // Local, in-person speech only. A new line replaces the previous one,
  // never enters the public conversation or a separate persistent log.
  function speakHere(v,f,text){
    clearTimeout(f.reveal);clearTimeout(f.fade);
    f.echo?.box.remove();
    const box=node('div','vs-bubble'),by=node('b','vs-speaker',window.KkulAvatar?.get()?.name||'나'),line=node('span','vs-line',text);
    box.dataset.speaker='player';box.dataset.channel='field';box.append(by,line);
    v.canvas.parentElement.append(box);
    f.echo={box,line,firstUntil:now()+440};
    v.bubble.hidden=true;
    placeEcho(v,f.echo,null);
  }
  function placeEcho(v,echo,resident){
    const {box,line}=echo,view=v.canvas.parentElement,me=v.position;
    const w=view.clientWidth,h=view.clientHeight;
    const head=KkulJourney.project(v.place,me.x,me.y-30),foot=KkulJourney.project(v.place,me.x,me.y);
    if(!w||!h||(!head.visible&&!foot.visible)){box.hidden=true;return;}
    const x=head.u*w,y=head.v*h,fy=foot.v*h;
    box.hidden=false;
    box.style.maxWidth=Math.min(w-12,Math.max(168,Math.round(w*.66)))+'px';
    box.style.maxHeight=Math.min(h-8,Math.max(85,Math.round(h*.32)))+'px';
    const bw=box.offsetWidth,bh=box.offsetHeight;
    const pad=Math.ceil(15*w/KkulJourney.camera().width);
    const blocks=(v.figures||[]).map(o=>{
      const a=KkulJourney.project(v.place,o.x,o.y-30);
      return {left:a.u*w-pad,top:a.v*h,right:a.u*w+pad,bottom:a.v*h+2*pad};
    });
    // Try above the player's head, then below their feet. When a reply
    // arrives keep the tail on its speaker and give the other face space.
    const start=Math.max(4,Math.min(w-bw-4,x-bw/2));
    let best=null;
    for(const [top,below] of [[y-bh-9,false],[fy+10,true]]){
      if(top<4||top+bh>h-4)continue;
      for(const left of [start,Math.max(4,x-bw+16),Math.min(w-bw-4,x-16)]){
        if(left<4||left+bw>w-4)continue;
        const overlaps=o=>left<o.right+3&&left+bw>o.left-3&&top<o.bottom+8&&top+bh>o.top-8;
        if(resident&&overlaps(resident))continue;
        const score=blocks.filter(overlaps).length*w+Math.abs(left-start)+(below?8:0);
        if(!best||score<best.score)best={left,top,below,score};
      }
    }
    if(resident&&(!best||best.score>=w)){box.hidden=true;return;}
    const {left,top,below}=best||{left:start,top:Math.max(4,Math.min(h-bh-4,y-bh-9)),below:false};
    box.style.left=roundPx(left);box.style.top=roundPx(top);
    box.style.setProperty('--speaker-offset',roundPx(x-left));
    box.toggleAttribute('data-below',below);
    box.toggleAttribute('data-detached',!best);
    const scrolls=line.scrollHeight>line.clientHeight+2;
    box.toggleAttribute('data-scroll',scrolls);
    if(scrolls){line.tabIndex=0;line.setAttribute('aria-label','내가 한 말');}
    else line.removeAttribute('tabindex');
  }
  const roundPx=value=>Math.round(value)+'px';
  // Anchor to the rendered feet, including any small separation from other residents.
  // Keep the punctuation at UI scale while the camera zooms.
  function paintSignal(v){
    const cue=window.KkulRhythm?.signal;
    const who=!field&&!v.focusMoment&&cue?.place===v.place&&v.figures?.find(a=>a.id===cue.id);
    const head=who&&KkulJourney.project(v.place,who.x,who.y-30);
    if(!head?.visible){if(v.signal)v.signal.hidden=true;return false;}
    const box=v.canvas.parentElement;
    if(!v.signal){
      v.signal=node('div','kc-notice','!');
      v.signal.setAttribute('aria-hidden','true');
      box.append(v.signal);
    }
    const mark=v.signal;
    mark.hidden=false;
    if(mark.dataset.speaker!==cue.id)mark.dataset.speaker=cue.id;
    if(mark.dataset.phase!==cue.phase)mark.dataset.phase=cue.phase;
    mark.style.left=Math.round(Math.max(23,Math.min(box.clientWidth-23,head.u*box.clientWidth)))+'px';
    mark.style.top=Math.round(Math.max(49,head.v*box.clientHeight-5))+'px';
    return true;
  }
  function paintBubble(){
    const v=lastView;if(!v?.canvas.isConnected)return;
    if(paintSignal(v)){v.bubble.hidden=v.join.hidden=true;return;}
    if(field&&(field.place!==v.place||distance(field.at,v.position)>32||field.leaveAfter&&now()>=field.leaveAfter))closeField(!field.leaveAfter);
    if(field?.echo&&(field.sending||now()<field.echo.firstUntil)){
      v.bubble.hidden=true;placeEcho(v,field.echo,null);return;
    }
    const test=debugOn&&testBubble;
    const scene=!field&&!test&&!v.focusMoment&&v.place==='shore'&&beach?.turn?beach:null;
    if(!scene){v.answers?.remove();if(v.bubble.dataset.shoreStep)delete v.bubble.dataset.shoreStep;}
    else shoreAnswers(v);
    // Keep the hand-off and shutter clear. Meetings still advance off to the side.
    if(!field&&v.focusMoment&&!test){v.bubble.hidden=true;v.join.hidden=true;return;}
    if(test?.kind==='field'&&field?.id===test.id)field.line=test.text;
    const greeting=!field&&window.KkulRhythm?.notice;
    const hello=greeting&&greeting.place===v.place?greeting:null;
    let near=field||hello||scene?null:nearestExchange(v);
    if(test?.kind==='public'&&!field&&people.get(test.id))near={a:people.get(test.id),line:test.text,dist:20};
    const comment=!near&&!field&&!hello&&[...people.values()].find(a=>a.place===v.place&&a.remark?.until>now()&&!a.held);
    const who=scene?scene.speaker||{id:'player',place:v.place,...v.position}:field?people.get(field.id):hello?people.get(hello.id):near?.a||comment;
    const line=scene?scene.words:field?field.line:hello?.line||near?.line||comment?.remark.line;
    // Joining is put away during a shared activity or on the way to someone; a companion walking alongside does not close it.
    v.join.hidden=!near||near.dist>73||near.a.place!==v.place||(v.busy??!!v.held?.length);
    if(!v.join.hidden)v.join.dataset.speaker=near.a.id;
    if(!who||!line){v.bubble.hidden=true;return;}
    const seen=who.place===v.place?v.figures?.find(a=>a.id===who.id):null;
    const foot=seen||who,proj={...KkulJourney.project(who.place,foot.x,foot.y-30)};
    // Layout test only (debug): put the speaker high or low on the screen.
    if(test?.where)proj.v=test.where==='high'?.13:.8;
    const box=v.canvas.parentElement,w=box.clientWidth,h=box.clientHeight;
    const x=proj.u*w,y=proj.v*h;
    if(!proj.visible||!w||!h){v.bubble.hidden=true;return;}
    v.bubble.hidden=false;
    const speaker=who.id==='player'?window.KkulAvatar?.get()?.name||'나':names.get(who.id);
    if(v.by.textContent!==speaker)v.by.textContent=speaker;
    if(scene&&v.bubble.dataset.shoreStep!==String(scene.turn))v.bubble.dataset.shoreStep=scene.turn;
    if(v.line.textContent!==line){v.line.textContent=line;v.line.scrollTop=0;}
    v.bubble.dataset.speaker=who.id;v.bubble.dataset.channel=field||who.id==='player'?'field':hello?'greeting':'public';
    // In the small rooms a long reply above the counter would cover the speaker's face.
    // Leave a body-width beside the resident before laying out the text.
    const shoulder=Math.ceil(17*w/KkulJourney.camera().width);
    const east=w-x-shoulder-5,west=x-shoulder-5;
    const side=field&&!KkulJourney.outdoor(v.place)&&Math.max(east,west)>=145?(east>=west?'east':'west'):'';
    const width=side?'min(18em, '+Math.floor(Math.max(east,west))+'px)':'';
    if(v.bubble.style.maxWidth!==width)v.bubble.style.maxWidth=width;
    // Reserve the composer's actual height, including wrapped labels and optional actions.
    // DOM layout uses the loaded font at the current text size, independently of camera zoom.
    const floor=(field&&v.fieldPane?.parentElement===box?v.fieldPane.offsetTop:!v.join.hidden?v.join.offsetTop:v.answers?.isConnected?v.answers.offsetTop:h)-5;
    // The name row never scrolls; the words get at least two lines when the scene allows it,
    // but the bubble never reaches down over the reply box or the join button.
    const lineH=parseFloat(getComputedStyle(v.line).lineHeight)||24,pad=v.bubble.offsetHeight-v.bubble.clientHeight+12;
    const least=Math.ceil(v.by.offsetHeight+lineH*2.2+pad);
    v.bubble.style.maxHeight=Math.max(1,Math.min(floor-4,Math.max(Math.round(h*.4),least)))+"px";
    const bw=v.bubble.offsetWidth,bh=v.bubble.offsetHeight;
    const offset=side==='east'?x+shoulder:side==='west'?x-shoulder-bw:x-bw/2;
    let left=Math.max(4,Math.min(w-bw-4,offset));
    // With no room above the head the bubble goes under the feet, and failing that beside the speaker: it used to
    // drop from the top of the head and cover whoever was speaking.
    const tall=Math.ceil(31*w/KkulJourney.camera().width),feet=y+tall;
    const fitsAbove=y>=bh+12,fitsBelow=feet+9+bh<=floor;
    // Where both fit, the place that hides the player and the neighbours least; above the head wins a tie.
    const others=[...(v.figures||[]).filter(f=>f.id!==who.id&&Number.isFinite(f.x)).map(f=>({at:f,weight:1})),...(v.position?[{at:v.position,weight:3}]:[])]
      .map(o=>({...KkulJourney.project(v.place,o.at.x,o.at.y-30),weight:o.weight})).filter(o=>o.visible)
      .map(o=>({l:o.u*w-shoulder,r:o.u*w+shoulder,t:o.v*h,b:o.v*h+tall,weight:o.weight}));
    const hides=top=>others.reduce((n,o)=>n+o.weight*Math.max(0,Math.min(left+bw,o.r)-Math.max(left,o.l))*Math.max(0,Math.min(top+bh,o.b)-Math.max(top,o.t)),0);
    const above=fitsAbove&&(!fitsBelow||hides(y-bh-7)<=hides(feet+9)),below=!above&&fitsBelow;
    // Still over the player: slide it sideways, as far as the tail can still point at the speaker.
    const mine=others.find(o=>o.weight===3),topAt=above?y-bh-7:below?feet+9:null;
    if(mine&&topAt!==null&&topAt<mine.b&&topAt+bh>mine.t&&left<mine.r&&left+bw>mine.l){
      const fits=at=>at>=4&&at<=w-bw-4&&x-at>=9&&x-at<=bw-12;
      const away=x<(mine.l+mine.r)/2?mine.l-2-bw:mine.r+2;
      if(fits(away))left=away;
    }
    let beside='';
    if(!side&&!above&&!below){
      beside=east>=west?'east':'west';
      v.bubble.style.maxWidth=Math.max(96,Math.floor(Math.max(east,west)))+'px';
    }
    const bw2=beside?v.bubble.offsetWidth:bw,bh2=beside?v.bubble.offsetHeight:bh;
    if(beside)left=Math.max(4,Math.min(w-bw2-4,beside==='east'?x+shoulder:x-shoulder-bw2));
    const scrolls=v.line.scrollHeight>v.line.clientHeight+2;
    v.bubble.toggleAttribute('data-scroll',scrolls);
    v.bubble.removeAttribute('tabindex');
    if(scrolls){v.line.tabIndex=0;v.line.setAttribute('aria-label',names.get(who.id)+'의 말');}else{v.line.removeAttribute('tabindex');v.line.removeAttribute('aria-label');}
    const at=side||beside;
    const top=Math.max(4,Math.min(floor-bh2,at?y-bh2*.28:above?y-bh-7:feet+9));
    v.bubble.style.left=Math.round(left)+'px';
    v.bubble.style.top=Math.round(top)+'px';
    v.bubble.style.setProperty('--speaker-offset',Math.max(9,Math.min(bw2-12,x-left))+'px');
    v.bubble.toggleAttribute('data-below',below);
    v.bubble.toggleAttribute('data-detached',!at&&(!above&&!below||above&&top<y-bh-8));
    if(at){
      v.bubble.dataset.roomSide=at;
      v.bubble.style.setProperty('--speaker-height',Math.max(7,Math.min(bh2-14,y+6-top))+'px');
    }else delete v.bubble.dataset.roomSide;
    if(field?.echo)placeEcho(v,field.echo,{left,top,right:left+bw2,bottom:top+bh2});
  }
  function draw(canvas,options){
    if(!canvas||!options?.world)return;
    tick(options.world);
    const fig=canvas.parentElement;
    if(!fig)return;
    if(lastView?.canvas!==canvas){
      closeField(true);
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
    leaveBeach(now());beachDay='';
    daybooks.clear();toldLately.clear();lastTalk.clear();observedAt=-Infinity;
    closeField();clearInterval(pulse);pulse=0;people.clear();meetings.clear();nextMeeting.clear();pairNext.clear();visits.clear();voices.clear();held=null;seenPreview=-1;sceneWorld=null;scheduleKey='';tickAt=-1;
  }
  window.document?.fonts?.addEventListener?.('loadingdone',paintBubble);
  window.KkulSocial=Object.freeze({configure:opts=>{config={...config,...opts};},draw,drawShelf,figures,hold,moveHeld,release,settle,lookAt,state,greet,glance,finishGreeting,
    get shoreActive(){return !!beach;},
    sync:world=>{if(sceneWorld)tick(world);},
    advanceVisits:world=>{if(window.KkulCollection?.guests?.().length)tick(world);},
    visitStatus:id=>people.get(id)?.visit||null,physicalPlace:id=>people.get(id)?.place,
    usersOf:(place,objectId)=>[...people.values()].filter(a=>a.place===place&&a.use?.objectId===objectId).map(a=>a.id),
    openField,closeField,notice,dayContext,recordActivity,persona:id=>profiles[id]||null,reset,
    inspect:id=>{if(!sceneWorld)return null;tick();const a=people.get(id);return a?why(a):null;},
    debug:on=>{debugOn=!!on;return debugOn;},drawHint,
    // Debug only (needs debug(true)): show a given line from a resident for bubble layout checks.
    debugBubble:spec=>{
      testBubble=spec&&debugOn?{...spec}:null;
      if(testBubble?.kind==='field'&&lastView?.position){
        const a=people.get(spec.id);
        if(a&&field?.id!==spec.id){
          const spot=KkulIsland.stand?.(lastView.place,lastView.position.x+20,lastView.position.y)||{x:lastView.position.x+20,y:lastView.position.y};
          a.place=lastView.place;a.x=spot.x;a.y=spot.y;plan(a,[],'');a.greeting=null;
          openField(spec.id,false,spec.text);
        }
      }else if(field&&testBubble?.kind!=='field')closeField();
      paintBubble();return !!testBubble;
    },
    // The home screen says what a resident is doing this hour. Whoever the player comes in to see is found doing just that:
    // the resident's round (and a partner's) begins at its work spot instead of wherever the clock had it.
    atWork:id=>{
      if(!sceneWorld)return false;
      const first=people.get(id);if(!first)return false;
      for(const a of [first,people.get(first.person?.partner)]){
        if(!a||a.held)continue;
        const plan=planOf(a);if(!plan.total)continue;
        const sec=clockMs()/1000+plan.offset;plan.shift=-(((sec%plan.total)+plan.total)%plan.total);
      }
      return true;
    },
    // The lines a resident and a neighbour have said to each other: the talk going on now, or the last one within five minutes.
    heard:id=>{
      if(!sceneWorld)return null;
      const live=Array.from(meetings.values()).find(m=>m.since&&m.ids.includes(id));
      if(live)return {with:live.ids.find(other=>other!==id),lines:live.lines.slice(0,Math.min(live.lines.length,live.turn+1)),live:true};
      const past=lastTalk.get(id);
      return past&&now()-past.at<300000?{with:past.with,lines:past.lines,live:false}:null;
    },
    conversations:()=>{tick();return Array.from(meetings.values()).filter(m=>m.since&&m.lines[m.turn]).map(m=>({place:m.place,participants:[...m.ids],...m.lines[m.turn],turn:m.turn}));}});
})();
