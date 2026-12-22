/* A resident's location, what they can offer, and their public postcards all come
   from the same clock. Private messages and health records never enter the feed. */
(function () {
  'use strict';
  const planKey='kkuljam.village.walk.v1';
  let sessionPlan;
  const cast=new Map(KkuljamCompanions.list.map(r=>[r.id,r]));
  const names=place=>KkulWorld.places[place] || (cast.get(place?.split(':')[1])?.name || '주민')+'네 집';
  const outings={
    walk:{place:'lake',join:'같이 걷기',activity:'산책길을 살펴봐요',line:'여기 길이 두 갈래야. 어느 쪽부터 걸을까?'},
    tea:{place:'cafe',join:'같이 차 마시기',activity:'찻잔 옆에 자리를 잡아요',line:'여기 앉을래? 이쪽이 따뜻해.'},
    read:{place:'lake',join:'책 같이 펼치기',activity:'책을 펴고 자리를 잡아요',line:'이 페이지야. 옆에서 같이 봐.'},
    photo:{place:'garden',join:'같이 사진 찍기',activity:'사진 찍을 자리를 둘러봐요',line:'우리 둘 다 나오려나. 여기 서 볼까?'}
  };
  const meetingPlaces={lake:'호숫길',forest:'솔방울 숲',cafe:'찻잔 카페',square:'광장',garden:'꽃밭',shore:'조약돌 물가',hill:'별언덕'};
  function outing(key){
    if(typeof key!=='string')return null;
    const [action,explicit,...rest]=key.split('@');
    if(rest.length||!Object.hasOwn(outings,action))return null;
    const place=explicit===undefined?outings[action].place:explicit;
    if(!Object.hasOwn(meetingPlaces,place))return null;
    const name=meetingPlaces[place],last=(name.charCodeAt(name.length-1)-0xac00)%28;
    return {action,place,key:place===outings[action].place?action:action+'@'+place,name,travelLabel:name+(last&&last!==8?'으로':'로')+' 가기'};
  }
  function readPlan(){
    let p=sessionPlan;
    if(!p)try{p=JSON.parse(localStorage.getItem(planKey));}catch(_){}
    return p;
  }
  function planAt(time) {
    const p=readPlan();
    if(!p || !cast.has(p.residentId) || !Number.isFinite(p.start) || time<p.start || time>=p.end || p.end-p.start!==45*60000)return null;
    const spec=outing(p.outing===undefined?'walk':p.outing);
    return spec?{...p,...spec}:null;
  }
  function setPlan(residentId,spec,time) {
    const p={residentId,outing:spec.key,start:time,end:time+45*60000};
    // Once a planned outing displaces a public post, never recreate that post
    // on reopening the board or after the player has made a different plan.
    const previous=readPlan()?.omitted;
    const omitted=Array.isArray(previous)?previous.filter(r=>r?.until>time&&typeof r.id==='string'):[];
    const end=new Date(p.end);
    for(const row of scheduledPosts(end)){
      if(row.time>=time && row.time<p.end && (row.residentId===residentId || row.otherId===residentId))
        omitted.push({id:row.id,until:row.time+3*86400000});
    }
    p.omitted=omitted;
    try{localStorage.setItem(planKey,JSON.stringify(p));sessionPlan=null;}catch(_){sessionPlan=p;}
    return p;
  }
  function reset() {
    sessionPlan=null;
    try{localStorage.removeItem(planKey);return true;}catch(_){return false;}
  }
  function range(date){return date.getHours()>=9 && date.getHours()<12 || date.getHours()>=15 && date.getHours()<17;}
  function settle(world,date,historical=false){
    if(world.quiet)return world;
    const lookup=new Map(world.residents.map(r=>[r.id,r]));
    function relocate(id,place,activity,line,work){
      const r=lookup.get(id);
      if(r.partner){
        const friend=lookup.get(r.partner);
        if(friend?.partner===id){friend.partner=null;friend.relation=null;friend.activity='한쪽에 자리를 잡고 잠시 쉬어요';friend.line='여기 조금 더 있다 갈래.';}
      }
      r.partner=null;r.relation=null;r.resting=false;
      if(world.visitor===id)world.visitor=null;
      Object.assign(r,{place,activity,line,work});
    }
    // Work is not nine hours at one spot: twice a shift Nabi and Sori step out for half an hour.
    const clock=date.getHours()*60+date.getMinutes();
    const outside=(from,to)=>clock>=from&&clock<to;
    if(range(date)){
      if(outside(10*60+35,11*60+5))relocate('nabi','cafe','식힌 쿠키를 접시에 담아 찻집에 가져가요','갓 구운 거야. 한 개만 먹어 봐.');
      else if(outside(15*60+35,16*60))relocate('nabi','square','광장 벤치에 앉아 쿠키 부스러기를 털어요','오븐 앞에만 있었더니 바람이 반가워.');
      else relocate('nabi','house:nabi','앞발 도장 쿠키를 구워요','한 판 나왔어. 테두리가 제일 바삭해.','cookie');
    }
    if(date.getHours()>=9&&date.getHours()<18){
      if(outside(11*60+40,12*60+15))relocate('sori','cafe','카페 앞 의자에 앉아 잠깐 숨을 돌려요','가게 안 열기가 이쪽엔 없어. 바람이 좋네.');
      else if(outside(15*60+25,15*60+55))relocate('sori','garden','꽃밭 옆 길을 천천히 걸으며 허브 향을 맡아요','가게 안에서는 못 맡는 냄새가 있어.');
      else relocate('sori','cafe-room','조리대에서 박하차를 우려요','찻잎이 이제 막 펴졌어. 향 한번 맡아 봐.','cafe-tea');
    }
    // Preview dates change the season and the daily schedule. An accepted invitation
    // still lasts 45 actual minutes in that landscape.
    const plan=!historical && planAt(window.KkulRhythm?.preview ? Date.now() : date.getTime());
    if(plan){
      const script=outings[plan.action];
      relocate(plan.residentId,plan.place,script.activity,script.line,plan.action);
    }
    // Plan membership comes from the calendar, never from the last people on screen.
    // A group goes out in daylight and returns to its usual timetable at dusk.
    if(!historical&&world.hour>=9&&world.hour<18){
      const visiting=new Set(window.KkulCollection?.guests?.()||[]);
      for(const meet of window.KkulTurn?.promises?.()||[]){
        if(meet.date!==world.dayKey||!KkulWorld.places[meet.place])continue;
        for(const id of meet.members){
          if(!lookup.has(id)||visiting.has(id)||plan?.residentId===id)continue;
          relocate(id,meet.place,'소풍 자리를 둘러봐요','여기서 쉬어 갈까?','outing');
        }
      }
    }
    return world;
  }
  function current(at){return KkulWorld.snapshot(at,window.KkulVillage?.worldOptions?.() || {});}
  function describe(item){
    const place=names(item.place)+'에서 ';
    if(item.kind==='photo')return place+'함께 찍은 사진';
    if(item.kind==='gift'){
      const objects=['나비의 앞발 쿠키','종이에 싼 쿠키','조개껍데기','데이지','제비꽃','개양귀비'];
      const gift=objects.includes(item.title)?item.title:'선물';
      return place+(item.from==='friend'?'주민이 건넨 ':'내가 건넨 ')+gift;
    }
    const moments={walk:'나란히 걸은 산책',visit:'서로 만난 일',tea:'함께 마신 차',picnic:'함께한 소풍',hug:'나눈 포옹',wave:'주고받은 손인사',sit:'함께 앉았던 시간'};
    return place+(moments[item.action] || '함께 보낸 시간');
  }
  function context(residentId,at=new Date()){
    const world=current(at),resident=world.residents.find(r=>r.id===residentId);
    if(!resident)return null;
    const where=window.KkulVillage?.presence?.(),plan=planAt(at.getTime());
    const walking=!!where && window.KkulVillage?.companion?.()===residentId;
    if(Math.abs(at.getTime()-Date.now())<60000)window.KkulSocial?.sync(world);
    const actual=window.KkulSocial?.state(residentId);
    const live=actual?.scheduleKey===world.dayKey+'/'+world.slot?actual:null;
    const place=live?.place||(walking?where.place:resident.place);
    const arrived=place===resident.place&&!(live?.held||live?.destination);
    const actions=[{id:'visit',label:names(place)+' 가기'}];
    if(!world.quiet&&!resident.work&&resident.place!=='home')actions.push({id:'invite-home',label:'내 방에 초대하기'});
    const appointment=!world.quiet && plan?.residentId===residentId?plan:null;
    if(!world.quiet && !plan && !walking)for(const key of Object.keys(outings)){
      const spec=outing(key);actions.push({id:key,label:spec.name+'에서 만나기'});
    }
    if(appointment && arrived && where?.place===appointment.place && where?.residentId===residentId && where.action==='idle' && !walking)
      actions.push({id:appointment.action+'-together',label:appointment.key==='walk'?'호숫가 같이 걷기':outings[appointment.action].join});
    if(arrived && resident.work==='cookie' && where?.place===resident.place && where.residentId===residentId && where.cookieDay!==world.dayKey)
      actions.push({id:'collect-cookie',label:'나비가 구운 쿠키 받기'});
    const book=window.KkulKeepsakes;
    // Use built-in labels only; letters, private topics and user-authored captions stay outside a provider prompt.
    const events=book?.policy().keepsakes ? book.items(residentId).filter(item=>['photo','gift','moment'].includes(item.kind)).slice(0,5)
      .map(item=>({id:item.id,type:item.kind,placeId:item.place,time:item.at,label:describe(item)})) : [];
    return {residentId,placeId:place,placeName:names(place),activity:live?.activity||(walking?'나란히 걸어요':resident.activity),
      line:walking?'네 옆이야.':live?.destination?'지금 길을 걷는 중이야.':live?.partner?'잠깐 이웃이랑 얘기 중이야.':resident.line,
      work:walking?'walking':arrived?resident.work||'':'',partner:live?live.partner:resident.partner,
      appointment:appointment?.key,otherPlan:!!plan&&!appointment,
      quiet:world.quiet,weather:world.weather,slot:world.slot,emotion:resident.life?.emotion||'',gesture:resident.life?.gesture||'',season:world.season,events,actions};
  }
  function offer(state,key){
    if(!state)return null;
    const spec=outing(key);
    if(!spec)return state.actions.find(a=>a.id===key)||null;
    if(state.quiet || state.work==='walking')return null;
    if(state.appointment===spec.key)return {id:'meet@'+spec.key,label:spec.travelLabel};
    return {id:spec.key,label:spec.name+'에서 만나기'+(state.appointment||state.otherPlan?', 약속 바꾸기':'')};
  }
  function nearbySight(id){
    const now=new Date(),w=current(now),live=window.KkulSocial?.state(id);
    const resident=w.residents.find(r=>r.id===id);
    if(!resident)return null;
    const actual=live?.scheduleKey===w.dayKey+'/'+w.slot?live:null;
    const place=actual?.place||resident.place,site=KkulWorld.layout(w,place);
    const feet=actual||site.npcs.find(r=>r.id===id);
    if(!feet)return null;
    const visible=site.objects.filter(o=>o.label&&['tea','read','sit','fish','stars','plant','rain'].includes(o.action))
      .map(o=>({label:o.label,gap:Math.hypot(o.x-feet.x,o.y-feet.y)}))
      .filter(o=>o.gap<=68).sort((a,b)=>a.gap-b.gap);
    return visible[0]?.label||null;
  }
  function perform(id,actionId){
    const state=context(id),village=window.KkulVillage;
    if(typeof actionId!=='string'||!state||!village)return {ok:false,label:'지금은 그 자리가 비었어.'};
    if(actionId.startsWith('meet@')){
      const spec=outing(actionId.slice(5));
      if(!spec||state.quiet||state.appointment!==spec.key)return {ok:false,label:'지금은 그 약속이 끝났어요.'};
      village.show(spec.place,state.placeId===spec.place?id:'');return {ok:true,label:spec.name+'에 도착했어요.',placeId:spec.place};
    }
    const choice=offer(state,actionId);
    if(!choice)return {ok:false,label:'지금은 그 자리가 비었어.'};
    if(choice.id!==actionId)return perform(id,choice.id);
    const spec=outing(actionId);
    if(spec){
      setPlan(id,spec,Date.now());village.refresh();
      return {ok:true,label:spec.name+'에서 만나기로 했어요.',follow:{id:'meet@'+spec.key,label:spec.travelLabel},placeId:spec.place};
    }
    if(actionId==='invite-home'){
      if(!window.KkulCollection?.inviteGuest?.(id))return {ok:false,label:window.KkulTiffs?.apartNote?.(id,window.KkulCollection?.guests?.()||[])||'지금은 초대할 자리가 없어요.'};
      if(village.companion?.()===id)village.endWalk();
      village.show('home');
      return {ok:true,label:cast.get(id).name+'한테 초대장을 건넸어요.',placeId:'home'};
    }
    if(actionId==='visit'){
      if(state.placeId==='brook'){
        // The waterside tea house is the 3D scene; the village comes back to the signpost when it closes.
        const scene=window.Kkul3Village,door=KkulWorld.portal?.('brook')?.outside||{x:68,y:166};
        // 2D village only: a resident recorded at the switched-off tea house is met on the shore instead.
        if(typeof scene?.open!=='function'||scene.supported?.()!==true){window.KkulVillage?.show?.('shore',id);return {ok:true,label:'물가로 가요.'};}
        scene.open({from:{place:'shore',x:door.x,y:door.y}});
        return {ok:true,label:'물가 찻집에 도착했어요.',placeId:'brook'};
      }
      village.show(state.placeId,id);
      return {ok:true,label:state.placeName+'에 도착했어요.',placeId:state.placeId};
    }
    if(actionId.endsWith('-together'))return village.joinActivity(id,actionId.slice(0,-9));
    if(actionId==='collect-cookie')return village.receiveCookie(id);
    return {ok:false,label:''};
  }
  function scheduledPosts(now){
    const options=window.KkulVillage?.worldOptions?.() || {};
    if(options.pending)return [];
    const records=[];
    // Miyu's moon photo from the pier every other evening comes last, so the first five keep their ids and turns.
    // Jadu's crown photo from the bench comes on the days Miyu's moon photo does not.
    const schedule=[[8,35,'mugi'],[10,15,'nabi'],[13,20,'podo'],[16,5,'bibi'],[18,10,'nunu'],[19,40,'miyu'],[14,50,'jadu']];
    const ten=Array.from(cast.keys()).filter(id=>id!=='miyu'&&id!=='jadu');
    for(const offset of [0,1,2]){
      for(let i=0;i<schedule.length;i++){
        const [h,m,host]=schedule[i],at=new Date(now);at.setDate(at.getDate()-offset);at.setHours(h,m,0,0);
        if(at>now)continue;
        const w=KkulWorld.snapshot(at,{...options,historical:true});
        if(w.quiet||host==='miyu'&&w.day%2===0||host==='jadu'&&w.day%2===1)continue;
        const rotated=ten[(Math.abs(w.day)+i*3)%ten.length];
        const resident=w.residents.find(r=>r.id===(i===1?'nabi':host==='miyu'||host==='jadu'||w.day%2===0?host:rotated));
        if(!resident)continue;
        records.push({id:w.dayKey+'/'+i,residentId:resident.id,placeId:resident.place,placeName:names(resident.place),activity:resident.activity,
          type:resident.work==='cookie'?'food':i%3===0?'selfie':'landscape',time:at.getTime(),otherId:resident.partner || '',label:resident.line,weather:w.weather,slot:w.slot});
      }
    }
    return records.sort((a,b)=>b.time-a.time);
  }
  function feed(now=new Date()){
    const omitted=readPlan()?.omitted;
    const hidden=new Set((Array.isArray(omitted)?omitted:[]).filter(r=>r?.until>now.getTime()).map(r=>r.id));
    return scheduledPosts(now).filter(r=>!hidden.has(r.id));
  }
  window.KkulWorldSocial=Object.freeze({context,nearbySight,offer,outing,perform,feed,settle,reset});
}());
