/* The brook is a special place inside the same world as the 2D island. The clock, weather, season and who is
   around come from the village (KkulWorld, KkulWorldSocial, KkulRhythm). Only metres, positions and the camera
   belong to this scene. */
window.Kkul3Village = (() => {
  'use strict';
  const storage='kkuljam.brook.3d.v1', names={tori:'토리',sori:'소리'};
  const base=new URL('.',document.currentScript.src);
  const loaded=new Map();
  let config,overlay,game,serial=0,webgl,arrival=false;
  function script(name){
    if(!loaded.has(name))loaded.set(name,new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src=new URL(name,base).href;
      s.onload=resolve;s.onerror=()=>{loaded.delete(name);s.remove();reject(new Error(name));};document.head.append(s);
    }));
    return loaded.get(name);
  }
  /* WebGL probe, made once. The throwaway context is released at once. */
  function supported(){
    if(webgl!==undefined)return webgl;
    try{
      const probe=document.createElement('canvas'),gl=probe.getContext('webgl2')||probe.getContext('webgl');
      webgl=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }catch{webgl=false;}
    return webgl;
  }
  const clean=from=>{
    if(!from||typeof from!=='object'||typeof from.place!=='string'||!from.place)return null;
    const out={place:from.place.slice(0,48)};
    if(Number.isFinite(from.x)&&Number.isFinite(from.y)){out.x=from.x;out.y=from.y;}
    return out;
  };
  function remember(from){
    const next=clean(from);if(!next)return;
    if(game){game.state.from=next;game.persist();return;}
    try{localStorage.setItem(storage,JSON.stringify({...read(),from:next}));}catch{}
  }
  function failure(){
    overlay.innerHTML='<p class="rv-loading" role="status">이 화면에서 입체 풍경을 열 수 없어요.</p><button type="button" data-rv="retry">다시 열기</button><button type="button" data-rv="back">마을로 돌아가기</button>';
    overlay.querySelector('[data-rv="retry"]').onclick=()=>open();overlay.querySelector('[data-rv="back"]').onclick=config.close;
  }
  async function open(options){
    arrival=!!(options&&typeof options==='object'&&clean(options.from));
    if(arrival)remember(options.from);
    else try{const old=read();if(old.from){delete old.from;localStorage.setItem(storage,JSON.stringify(old));}}catch{}
    config.open();const ticket=++serial;
    overlay.innerHTML='<p class="rv-loading" role="status">찻집 문을 여는 중…</p><button type="button" data-rv="back">돌아가기</button>';
    overlay.querySelector('button').onclick=config.close;
    if(!supported()){failure();return;}
    try{
      await script('three.min.js');
      await Promise.all(['actor-data.js','scenery.js','paths.js'].map(script));
      await script('actors.js');
      if(serial!==ticket)return;
      game?.dispose();
      game=new Brook(window.THREE);game.start();
    }catch(e){
      console.error('물가 찻집',e);if(serial!==ticket)return;
      game?.dispose();game=null;failure();
    }
  }
  const element=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const toward=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
  const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  function read(){try{return JSON.parse(localStorage.getItem(storage))||{};}catch{return {};}}

  /* The same clock the village uses (preview included), quiet hours and personal bedtime too. */
  function clockHour(){const d=window.KkulRhythm?.dateFor?.(new Date())||new Date();return d.getHours()+d.getMinutes()/60;}
  function worldNow(){
    const hour=clockHour();
    try{
      const w=window.KkulWorld?.snapshot(new Date(),window.KkulVillage?.worldOptions?.()||{});
      if(w)return {quiet:!!w.quiet,slot:w.slot,weather:w.weather||'맑음',season:w.season||'여름',hour,dayKey:w.dayKey};
    }catch{}
    return {quiet:hour>=22||hour<6,slot:hour<6||hour>=22?'night':hour<12?'morning':hour<18?'afternoon':'evening',weather:'맑음',season:'여름',hour,
      dayKey:new Date().toLocaleDateString('sv-SE')};
  }
  /* Darkness follows the village slot: quiet hours are fully dark, the evening slot dims slowly, the rest is daylight. */
  function darkFor(w){return w.quiet?1:w.slot==='evening'?clamp(.14+.42*(w.hour-18)/4,.14,.56):0;}
  const sky={ // weather colour, amount, sun, hemisphere, fog near, fog far
    비:['#8499a0',.62,.55,.9,16,44],눈:['#dde6ea',.6,.8,1,18,46],안개:['#cdd6d2',.7,.75,1,6,26],구름:['#aebdbb',.22,.8,.95,30,85]
  };
  const clearSky=['#ffffff',0,1,1,30,85];

  const avatarName=()=>{const n=window.KkulAvatar?.get?.()?.name;return typeof n==='string'?n.trim().slice(0,12):'';};
  function nameCall(){
    const name=avatarName();if(!name)return '어, 여기!';
    const end=name.charCodeAt(name.length-1);
    if(end<0xac00||end>0xd7a3)return '어, '+name+'!';
    return '어, '+name+((end-0xac00)%28?'이다!':'다!');
  }
  /* Local fallback for the meeting rules, used only when KkulRhythm.meet is absent. Same shape as the village:
     one decision per encounter, a personal gap, a village wide gap, all kept across reopening. */
  const meetStyle={tori:'bound',sori:'beside'};
  const meetChance={bound:[.24,.35,.51],beside:[.39,.51,.76]};
  const meetGap={bound:8*60000,beside:13*60000},meetGlobal=55000;
  const weatherLine={
    tori:{맑음:'물에 내 모자 또 떴어.',구름:'구름이 내 모자 모양이야.',비:'비 오는 날 물결은 동그라미 천지야.',눈:'모자 위에 눈이 앉았다.',안개:'안개 속에서도 내 모자는 보이지?',바람:'바람에 모자 날아갈 뻔했어.'},
    sori:{맑음:'여기가 볕이 좋아.',구름:'구름 낀 날은 찻잎이 더 진해.',비:'빗소리 들려? 찻잎 냄새가 올라와.',눈:'창가가 차가워. 이쪽이 따뜻해.',안개:'창이 뿌예서 오히려 아늑해.',바람:'문틈으로 바람이 노래해.'}
  };

  class Brook {
    constructor(T){
      this.T=T;this.alive=true;this.activePointers=new Map();this.keys=new Set();
      this.scenes=new Map();this.people={};this.selected=null;this.speech=null;this.chat=null;
      this.state=read();this.zoom=clamp(Number(this.state.zoom)||1,.72,1.72);
      const met=this.state.met&&typeof this.state.met==='object'?this.state.met:{};
      this.met={};// older saves kept a plain timestamp per resident; it becomes the last greeting time
      for(const id of Object.keys(names)){const v=met[id];
        if(Number.isFinite(v))this.met[id]={at:v,next:v+meetGap[meetStyle[id]]};
        else if(v&&Number.isFinite(v.next))this.met[id]={at:Number(v.at)||0,next:v.next};}
      this.metNext=Number(this.state.metNext)||0;
      this.sim=0;this.last=0;this.lastPaint=0;this.repath=0;this.nextRoutine=4;this.still=matchMedia('(prefers-reduced-motion:reduce)').matches;
      this.cleaners=[];this.hudSignature='';this.selectionSerial=0;this.lastWritten=0;this.greeting=null;this.latch={};this.frames=0;
      this.world=worldNow();this.worldAt=Date.now();this.walked=0;this.seen2d={};this.logged=new Set();this.fx=null;
      const stale=Date.now()-(Number(this.state.companionAt)||0)>10*60000;
      this.companion=Object.hasOwn(names,this.state.companion)&&!this.world.quiet&&!stale?this.state.companion:null;
      this.arrival=arrival;arrival=false;
      if(this.arrival){// came in from the village: whoever walked here with you comes along, nobody else
        let mate='';try{mate=window.KkulVillage?.companion?.()||'';}catch{}
        this.companion=Object.hasOwn(names,mate)&&!this.world.quiet?mate:null;
      }
    }
    on(target,event,fn,options){target.addEventListener(event,fn,options);this.cleaners.push(()=>target.removeEventListener(event,fn,options));}
    start(){
      const T=this.T;
      overlay.innerHTML='<header class="rv-bar"><button data-rv="back" aria-label="마을 어귀로 돌아가기">‹ 어귀</button><h2>물가 찻집</h2><button data-rv="rest">오늘은 이만</button></header><div class="rv-stage"><canvas id="rv-world" tabindex="0" aria-label="물가 찻집. 길과 주민을 누르거나 방향키로 걸으세요. 플러스, 마이너스, 0으로 크기를 바꿀 수 있어요."></canvas><div class="rv-bubble" role="status" hidden><small></small><span></span></div><div class="rv-tools"><button data-rv="zoom-out" class="rv-minus" aria-label="축소"></button><button data-rv="zoom-reset" aria-label="기본 배율">기본</button><button data-rv="zoom-in" class="rv-plus" aria-label="확대"></button></div></div><footer class="rv-dock"><p class="rv-hint"></p><div class="rv-choices"></div><form class="rv-form" hidden><input maxlength="240" aria-label="주민에게 할 말" placeholder="작게 한마디" autocomplete="off"><button data-rv="send" type="submit">보내기</button></form></footer>';
      this.canvas=overlay.querySelector('canvas');this.stage=this.canvas.parentElement;this.bubble=overlay.querySelector('.rv-bubble');this.form=overlay.querySelector('form');
      this.renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:true,alpha:false,powerPreference:'low-power'});
      this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
      this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
      /* A negative near plane keeps the ground in front of the camera plane, so the bottom edge is never cut. */
      this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-6,6,6,-6,-60,110);
      this.ray=new T.Raycaster();this.ground=new T.Plane(new T.Vector3(0,1,0),0);this.focus=new T.Vector3();
      this.hemi=new T.HemisphereLight(0xfff5db,0xabc2ae,1.72);
      this.sun=new T.DirectionalLight(0xffefd2,2.02);this.sun.position.set(-7,12,6);this.sun.castShadow=true;
      Object.assign(this.sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:1,far:36});
      this.sun.shadow.mapSize.set(1024,1024);this.sun.shadow.normalBias=.024;this.sun.shadow.bias=-.00035;
      this.scene.add(this.hemi,this.sun);
      this.bgDay=new T.Color(0xb5d6ca);this.bgNight=new T.Color(0x405a70);
      this.roomDay=new T.Color(0xdad6bf);this.roomNight=new T.Color(0x44434d);this.tint=new T.Color();
      this.cameraOffset=new T.Vector3(3.7,8.3,12);
      this.scene.background=this.bgDay.clone();this.scene.fog=new T.Fog(this.scene.background,30,85);
      this.player=this.actor('player');
      for(const id of Object.keys(names))this.people[id]=this.actor(id);
      this.dark=darkFor(this.world);
      const zone=!this.arrival&&this.state.zone==='cafe-room'?'cafe-room':'outside';
      this.setupZone(zone,true);this.bind();this.resize();this.interface();this.paint(0);
      this.raf=requestAnimationFrame(t=>this.loop(t));
    }
    actor(id){
      const body=Kkul3Actors.create(this.T,id,window.KkulAvatar?.get());
      const root=new this.T.Group();root.add(body);root.userData.resident=id;
      root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;}});
      this.scene.add(root);
      return {id,root,body,x:0,z:0,heading:0,action:'idle',speed:0,time:0,path:[],seatHeight:0,lift:0,zone:'home',mem:{}};
    }
    setFeet(a,p){a.x=p.x;a.z=p.z;a.root.position.set(p.x,0,p.z);}
    anchor(){return this.zone==='outside'?{x:-.2,z:.25}:{x:0,z:0};}
    /* Where a resident is right now, read from the 2D schedule. Only the shore and the cafe belong to this scene. */
    presence(id){
      const context=window.KkulWorldSocial?.context;
      if(typeof context!=='function')return id==='sori'?{zone:'cafe-room',place:'cafe-room'}:{zone:'outside',place:'cafe'};
      let ctx=null;try{ctx=context.call(window.KkulWorldSocial,id);}catch{}
      const place=ctx?.placeId;this.seen2d[id]=place||null;
      /* One world: whoever the village schedule puts at the tea house ('brook') is here, and only them. A resident
         who is drawn in the 2D village is never also drawn here. Sori keeps the counter in bad weather and at dusk. */
      if(window.KkulWorld?.places?.brook){
        if(place!=='brook')return null;
        const w=this.world,inside=id==='sori'&&(w.slot==='evening'||['비','눈','안개'].includes(w.weather));
        return inside?{zone:'cafe-room',place:'cafe-room'}:{zone:'outside',place:'cafe'};
      }
      if(place==='cafe-room')return {zone:'cafe-room',place};
      // the lake path ends at the same water, so a walk planned there is met on the landing
      if(place==='shore'||place==='lake')return {zone:'outside',place:'shore'};
      if(place==='cafe')return {zone:'outside',place};
      return null;
    }
    spotFor(a,zone,map){
      if(zone==='outside')return map.places?.[a.pres?.place||'cafe']?.[a.id]||map.spots[a.id];
      return map.spots[a.id];
    }
    placeAt(a){return this.zone==='cafe-room'?'cafe-room':a.x>2.3?'shore':'cafe';}
    setupZone(zone,initial=false){
      this.clearChat();this.say(null);this.selected=null;this.pending=null;this.joint=null;this.pinLocked=false;
      if(this.groundArt){
        for(const a of Object.values(this.people))if(a.root.visible)a.mem[this.zone]={x:a.x,z:a.z,where:a.where};
        this.scene.remove(this.groundArt.group);
      }
      this.world=worldNow();this.worldAt=Date.now();
      if(!this.scenes.has(zone))this.scenes.set(zone,Kkul3Scenery.build(this.T,zone,{season:this.world.season}));
      this.zone=zone;this.player.zone=zone;this.groundArt=this.scenes.get(zone);this.scene.add(this.groundArt.group);
      const map=this.groundArt;
      const savedSeat=initial&&!this.arrival&&Number.isInteger(this.state.seat)?map.seats[this.state.seat]:null;
      const arriving=initial&&this.arrival&&zone==='outside'&&map.gate;
      let spawn=arriving?map.gate.arrive:savedSeat?savedSeat.approach:initial&&finite(this.state.player)&&map.canWalk(this.state.player.x,this.state.player.z)?this.state.player:map.spawn;
      if(!initial&&zone==='outside')spawn=Kkul3Paths.nearest({x:map.door.x,z:map.door.z+.45},map.canWalk)||map.door;
      this.setFeet(this.player,spawn);this.player.path=[];this.player.action='idle';this.player.seatHeight=0;this.player.lift=0;this.player.speed=0;
      this.player.heading=arriving?Math.PI:initial&&Number.isFinite(this.state.player?.heading)?this.state.player.heading:zone==='cafe-room'?Math.PI:0;
      for(const a of Object.values(this.people)){
        const prev=initial&&!this.arrival?this.state.people?.[a.id]:null;
        const pres=this.presence(a.id),following=this.companion===a.id;
        a.pres=pres;a.retireAt=0;a.leaving=false;
        a.where=following?'with-you':pres?pres.place:'home';
        a.zone=following?zone:pres?pres.zone:'home';
        a.root.visible=a.zone===zone;a.path=[];a.arrive=null;a.speed=0;a.lift=0;a.seatHeight=0;a.action='idle';
        if(!a.root.visible)continue;
        const near=Kkul3Paths.nearest({x:spawn.x+.62,z:spawn.z-.23},map.canWalk);
        const memo=initial&&prev&&prev.zone===a.zone&&Date.now()-(prev.at||0)<10*60000?{x:prev.x,z:prev.z,where:prev.where}:a.mem[zone];
        const keep=memo&&memo.where===a.where&&finite(memo)&&map.canWalk(memo.x,memo.z)?memo:null;
        const p=following&&!initial?near:keep||this.spotFor(a,zone,map);
        this.setFeet(a,p||near||map.spawn);
      }
      if(savedSeat){
        const actors=[this.player],seats=[savedSeat];
        const mate=Number.isInteger(this.state.seatMate)?map.seats[this.state.seatMate]:null;
        if(this.companion&&this.people[this.companion].root.visible&&mate){actors.push(this.people[this.companion]);seats.push(mate);}
        actors.forEach((a,i)=>{this.setFeet(a,seats[i]);a.heading=seats[i].heading;a.lift=seats[i].height*.75;a.action='sit';});
        this.joint={phase:'hold',since:0,actors,seats};
      }
      const focus=this.anchor();this.focus.set(focus.x,.48,focus.z);this.followFocus(true);
      overlay.querySelector('h2').textContent=zone==='outside'?'물가 찻집':'찻집 안';
      this.setupFx();
      this.nextRoutine=this.sim+4;this.repath=0;this.latch={};this.resize();this.interface();this.persist();
    }
    persist(){
      if(!this.groundArt)return;
      const state={zone:this.zone,zoom:this.zoom,player:{x:this.player.x,z:this.player.z,heading:this.player.heading},companion:this.companion,
        people:{},met:this.met,metNext:this.metNext};
      if(this.companion)state.companionAt=Date.now();
      if(this.state.from)state.from=this.state.from;
      if(this.joint?.phase==='hold'){
        state.seat=this.groundArt.seats.indexOf(this.joint.seats[0]);
        if(this.joint.seats[1])state.seatMate=this.groundArt.seats.indexOf(this.joint.seats[1]);
      }
      for(const a of Object.values(this.people))if(a.root.visible)state.people[a.id]={x:a.x,z:a.z,zone:a.zone,where:a.where,at:Date.now()};
      this.state=state;const serialized=JSON.stringify(state);
      if(serialized!==this.lastSaved){try{localStorage.setItem(storage,serialized);this.lastSaved=serialized;}catch{}}
    }
    resize(){
      if(!this.camera||!this.groundArt)return;
      const w=this.stage.clientWidth,h=this.stage.clientHeight;if(!w||!h)return;
      this.renderer.setSize(w,h,false);
      const aspect=w/h;
      /* Outside the player is about 45px tall on a phone. Inside the room spans the whole width. */
      let base=this.zone==='outside'?8.3*Math.max(1,aspect*.72):8.05*(aspect<.74?Math.max(.68,aspect*1.2):Math.max(1,aspect*.72));
      /* The room is about 6.6 m tall on screen: never frame it shorter than that, and on a tall phone come in closer
         so the walls fill the stage instead of floating in a flat band. */
      if(this.zone!=='outside')base=Math.max(base,6.7*aspect);
      this.tight=this.zone!=="outside"&&base<7.6;
      const span=base/this.zoom;
      const half=span/aspect/2,lift=this.zone==='outside'?0:half*(this.tight?.2:.1);// the room is drawn from above its floor: slide it into the middle of the stage
      this.camera.left=-span/2;this.camera.right=span/2;this.camera.top=half+lift;this.camera.bottom=-half+lift;
      this.camera.updateProjectionMatrix();this.cameraAt();
    }
    cameraAt(){this.camera.position.copy(this.focus).add(this.cameraOffset);this.camera.lookAt(this.focus);this.camera.updateMatrixWorld();}
    followFocus(snap=false,dt=.016){
      if(this.pinLocked||this.pinching)return;
      const base=this.anchor(),outside=this.zone==='outside';
      const fx=outside?.59:this.tight?.62:this.zoom>1.02?.35:0,fz=outside?.59:this.tight?.5:.2;
      const tx=base.x+(this.player.x-base.x)*fx,tz=base.z+(this.player.z-base.z)*fz;
      const mix=snap?1:1-Math.exp(-4*dt);
      this.focus.x+=(tx-this.focus.x)*mix;this.focus.z+=(tz-this.focus.z)*mix;
    }
    rayAt(x,y){
      const r=this.canvas.getBoundingClientRect();this.ray.setFromCamera({x:2*(x-r.left)/r.width-1,y:1-2*(y-r.top)/r.height},this.camera);return this.ray;
    }
    floor(x,y){return this.rayAt(x,y).ray.intersectPlane(this.ground,new this.T.Vector3());}
    project(x,z,y=0){const v=new this.T.Vector3(x,y,z).project(this.camera),r=this.canvas.getBoundingClientRect();return{x:r.x+(v.x+1)*r.width/2,y:r.y+(1-v.y)*r.height/2};}
    zoomAt(value,x,y,anchor=null){
      const old=anchor||this.floor(x,y);this.zoom=clamp(value,.72,1.72);this.resize();const next=this.floor(x,y);
      if(old&&next){this.focus.x=clamp(this.focus.x+old.x-next.x,-5,5);this.focus.z=clamp(this.focus.z+old.z-next.z,-3,4);this.cameraAt();}
      this.pinLocked=true;
    }
    zoomStep(factor){
      const r=this.canvas.getBoundingClientRect();this.zoomAt(this.zoom*factor,r.left+r.width/2,r.top+r.height/2);this.persist();
    }
    zoomReset(){this.zoom=1;this.pinLocked=false;this.followFocus(true);this.resize();this.persist();}
    runPath(a,destination,arrive){
      const route=Kkul3Paths.plan(a,destination,this.groundArt.canWalk);
      if(!route){if(a===this.player)this.hint('길이 이어진 쪽으로 조금 돌아가요.');return false;}
      a.path=route;a.arrive=arrive||null;return true;
    }
    step(a,dt,pace){
      let budget=dt*pace,travel=0;
      while(a.path.length&&budget>0){
        const p=a.path[0],d=dist(a,p);
        if(d>.003){
          const v=Math.min(budget,d);const heading=toward(a,p);this.turn(a,heading,dt);
          a.x+=(p.x-a.x)*v/d;a.z+=(p.z-a.z)*v/d;budget-=v;travel+=v;
        }
        if(dist(a,p)<.003)a.path.shift();else break;
      }
      a.speed=dt?travel/dt:0;
      if(travel>.001)a.action='walk';
      else if(a.action==='walk')a.action='idle';
      if(a===this.player)this.walkedTogether(travel);
      if(!a.path.length&&a.arrive){const cb=a.arrive;a.arrive=null;cb();}
    }
    turn(a,to,dt){const delta=Math.atan2(Math.sin(to-a.heading),Math.cos(to-a.heading));a.heading+=delta*(1-Math.exp(-14*dt));}
    stop(a){a.path=[];a.arrive=null;a.speed=0;}
    hint(text){overlay.querySelector('.rv-hint').textContent=text;this.hintUntil=this.sim+3;}
    say(id,text,seconds=4){
      this.speech=id&&text?{id,text,until:this.sim+seconds}:null;if(!this.bubble)return;
      this.bubble.hidden=!this.speech;if(this.speech){this.bubble.firstChild.textContent=names[id]||'';this.bubble.lastChild.textContent=text;}
    }
    /* Shared moments go to the same keepsake book the village uses. The source key keeps them from repeating. */
    keep(action,id,place,title,text,tag){
      const part=[tag,this.world.dayKey,place,id].join('/');
      if(this.logged.has(part))return;this.logged.add(part);
      window.KkulKeepsakes?.add({kind:'moment',resident:id,place,title,text,action,from:'together',source:part});
      try{window.dispatchEvent(new CustomEvent('kkul:brook',{detail:{type:action,id,place,zone:this.zone}}));}catch{}
    }
    walkedTogether(travel){
      const id=this.companion,a=id&&this.people[id];
      if(!a?.root.visible||this.joint||this.world.quiet)return;
      if(dist(a,this.player)>2.6)return;
      this.walked+=travel;
      if(this.walked>=9){this.walked=0;
        const place=this.placeAt(this.player);
        this.keep('walk',id,place,place==='cafe-room'?'찻집 안 산책':'물가 산책','물가를 나란히 걸었어요.','brook-walk');}
    }
    cancelJoint(){
      const j=this.joint;if(!j)return false;
      if(j.phase==='rise')return true;
      for(const a of j.actors){this.stop(a);a.action=j.phase==='hold'||j.phase==='sit'?'rise':'idle';a.seatHeight=0;}
      if(j.phase==='hold'||j.phase==='sit'){j.phase='rise';j.since=this.sim;}
      else this.joint=null;
      this.pending=null;this.interface();return true;
    }
    endSelection(){
      this.selectionSerial++;this.clearChat();this.selected=null;this.say(null);
      for(const a of Object.values(this.people))if(a.action==='wave')a.action='idle';
    }
    clearChat(){if(this.chat){window.KkulDialogue?.cancel('field/'+this.chat.id);this.chat=null;}if(this.form)this.form.hidden=true;}
    walk(p){
      if(this.joint){this.cancelJoint();return;}
      this.endSelection();this.stop(this.player);this.pending=null;this.pinLocked=false;this.runPath(this.player,p);this.interface();
    }
    select(id){
      const a=this.people[id];if(!a?.root.visible||a.retireAt)return;
      if(this.joint){this.cancelJoint();return;}
      if(this.pending===id||this.selected===id){this.stop(this.player);this.pending=null;this.endSelection();this.interface();return;}
      this.endSelection();this.stop(this.player);this.stop(a);this.pending=id;
      const delta=toward(a,this.player),goal={x:a.x+Math.sin(delta)*.78,z:a.z+Math.cos(delta)*.78};
      this.pinLocked=false;
      if(!this.runPath(this.player,goal,()=>{
        this.pending=null;this.selected=id;a.action='wave';a.until=this.sim+1.1;
        this.say(id,this.opening(id),5);this.interface();
      }))this.pending=null;
      this.interface();
    }
    opening(id){
      const wet=this.world.weather;
      if(this.zone==='cafe-room'){
        if(id!=='sori')return '저 찻잔, 위에서 보면 딱 동그라미야.';
        if(wet==='비')return '빗소리가 찻잔에 닿아.';
        if(wet==='눈')return '창에 눈이 붙었어. 천천히 녹아.';
        return this.dark>.6?'창에 우리 둘이 비쳐.':'창가 자리에 볕이 들었네.';
      }
      if(id==='tori'){
        if(wet==='비')return '물에 비가 떨어지면 내 모자가 여러 개야.';
        if(wet==='눈')return '모자에 눈이 앉았어. 털까, 둘까.';
        return '물에 내 모자가 하나 더 있어. 보여?';
      }
      return wet==='비'?'풀잎 끝에 빗물이 맺혔어.':'풀잎 끝에 물이 맺혔어.';
    }
    activity(id){
      const a=this.people[id];
      if(a.action==='sit')return this.zone==='cafe-room'?'창가 의자에 앉아 있어':'바깥 자리에 앉아 있어';
      if(this.companion===id)return a.speed>.08?'네 옆에서 걷고 있어':'네 옆에 서 있어';
      if(this.zone==='outside')return a.speed>.08?'물가를 따라 걷고 있어':'물결을 보고 있어';
      if(dist(a,this.groundArt.spots.sori)<.95)return '조리대 앞에 있어';
      if(this.groundArt.seats.some(s=>dist(s,a)<1.3))return '창가 의자 옆에 있어';
      return '찻집 안에 있어';
    }
    toggleCompanion(){
      const id=this.selected||this.companion;if(!id)return;
      const part=this.companion===id;
      if(this.companion)this.stop(this.people[this.companion]);
      this.companion=part?null:id;this.repath=0;this.walked=0;this.endSelection();this.persist();
      this.say(id,part?(id==='tori'?'난 이쪽 조금 더 볼게.':'응. 이따 봐.'):(id==='tori'?'내 모자 따라와. 아, 내가 따라가는 거지.':'옆에서 갈게.'),3);this.interface();
    }
    door(){
      if(this.joint){this.cancelJoint();return;}
      if(this.pending==='door'){this.stop(this.player);this.pending=null;this.interface();return;}
      this.endSelection();this.stop(this.player);this.pending='door';this.pinLocked=false;
      if(!this.runPath(this.player,this.groundArt.door,()=>{
        const enter=()=>{if(this.pending==='door')this.setupZone(this.zone==='outside'?'cafe-room':'outside');};
        const other=this.companion&&this.people[this.companion];
        if(!other||dist(other,this.player)<1.05){enter();return;}
        const angle=toward(this.player,other);
        const step={x:this.player.x+.58*Math.sin(angle),z:this.player.z+.58*Math.cos(angle)};
        if(!this.runPath(other,step,enter)){this.pending=null;this.hint('문 옆에 같이 설 자리를 찾아볼까.');}
      }))this.pending=null;this.interface();
    }
    /* The signpost at the south end of the path leads back to the village. */
    gate(){
      const gate=this.groundArt.gate;if(!gate)return;
      if(this.joint){this.cancelJoint();return;}
      if(this.pending==='gate'){this.stop(this.player);this.pending=null;this.interface();return;}
      this.endSelection();this.stop(this.player);this.pending=null;this.pinLocked=false;
      const leave=()=>{this.pending=null;if(this.alive&&!this.resting)config.close();};
      if(dist(this.player,gate.stand)<.4){leave();return;}
      this.pending='gate';
      if(!this.runPath(this.player,gate.stand,()=>{if(this.pending==='gate')leave();}))this.pending=null;
      this.interface();
    }
    nearestSeat(from){
      let best=-1,gap=Infinity;
      this.groundArt.seats.forEach((s,i)=>{const d=dist(s,from);if(d<gap){gap=d;best=i;}});
      return best;
    }
    /* The other chair of the same group, if there is one. */
    mateSeat(index){
      const seats=this.groundArt.seats,group=seats[index].group;
      return seats.findIndex((s,i)=>i!==index&&s.group===group);
    }
    sit(index=-1){
      if(this.joint){this.cancelJoint();return;}
      const seats=this.groundArt.seats;if(!seats.length)return;
      this.endSelection();this.stop(this.player);this.pending=null;
      const first=seats[index]?index:this.nearestSeat(this.player);
      const partner=this.companion&&this.people[this.companion],j={phase:'approach',since:this.sim,actors:[this.player],seats:[seats[first]]};
      const mate=partner?.root.visible?this.mateSeat(first):-1;
      if(mate>=0){j.actors.push(partner);j.seats.push(seats[mate]);}
      this.joint=j;this.pinLocked=false;
      for(let i=0;i<j.actors.length;i++){const a=j.actors[i];this.stop(a);if(!this.runPath(a,j.seats[i].approach||j.seats[i])){this.cancelJoint();return;}}
      this.interface();
    }
    seatsTick(dt){
      const j=this.joint;if(!j)return;
      if(j.phase==='approach'&&j.actors.every(a=>!a.path.length)){
        j.phase='sit';j.since=this.sim;j.starts=j.actors.map(a=>({x:a.x,z:a.z,lift:a.lift}));
      }
      if(j.phase==='sit'||j.phase==='rise'){
        const rising=j.phase==='rise';
        if(rising&&!j.release)j.release=j.actors.map(a=>({x:a.x,z:a.z,lift:a.lift}));
        const raw=clamp((this.sim-j.since)/.60,0,1),mix=raw*raw*(3-2*raw);
        j.actors.forEach((a,i)=>{const seat=j.seats[i],from=rising?j.release[i]:j.starts[i],to=rising?seat.approach:seat;
          a.x=from.x+(to.x-from.x)*mix;a.z=from.z+(to.z-from.z)*mix;
          a.lift=from.lift+((rising?0:seat.height*.75)-from.lift)*mix;
          a.action=rising?'rise':'sit';this.turn(a,seat.heading||0,dt);
        });
        if(raw===1){
          if(rising){for(const a of j.actors){a.action='idle';a.lift=0;}this.joint=null;this.repath=0;this.persist();}
          else {
            j.phase='hold';
            if(j.actors[1]){
              this.sharedSeat={id:this.companion,zone:this.zone};
              const place=({terrace:'cafe',landing:'shore',bank:'shore',window:'cafe-room'})[j.seats[0].group]||'cafe';
              this.keep('sit',this.companion,place,place==='cafe-room'?'창가의 두 자리':'바깥의 두 자리','잠깐 나란히 앉아 있었어요.','brook-seat');
            }
          }
          this.interface();
        }
      }
    }
    talk(){
      if(!this.selected)return;this.clearChat();const id=this.selected;
      const line=this.speech?.id===id?this.speech.text:this.opening(id);
      this.chat={id,history:[{from:'pal',text:line}],busy:false};this.say(id,line,100000);this.form.hidden=false;
      this.interface();this.form.querySelector('input').focus({preventScroll:true});
    }
    async send(){
      const c=this.chat,input=this.form.querySelector('input');if(!c||c.busy||!input.value.trim())return;
      const msg=input.value.trim(),id=c.id,activity=this.activity(id);
      const place=this.placeAt(this.people[id]);c.busy=true;this.form.querySelector('button').disabled=true;input.value='';
      let reply;
      const shared=this.sharedSeat?.id===id&&this.sharedSeat.zone===this.zone;
      /* quiet comes from the village clock, never from how the scene happens to look */
      const quiet=!!worldNow().quiet;
      try{reply=await window.KkulNeighborTalk.field(id,msg,{place,history:c.history.slice(-16),visit:{scene:'brook',residentId:id,place,quiet,residentActivity:activity,objects:this.zone==='outside'?[{label:'물가'},{label:'나무'}]:[{label:'찻잔'},{label:'의자'}],recent:shared?[{kind:'sit',label:'나란히 앉았어'}]:[]}});}catch{}
      if(this.chat!==c||!this.alive)return;c.busy=false;this.form.querySelector('button').disabled=false;
      let words=reply?.text||'끝이 잘 안 들렸어. 한 번만 더 말해 줄래?';
      if(reply?.action){const kind=reply.action.id||reply.action;
        if(kind==='sit'&&this.groundArt.seats.length)words='저기 자리가 있어. 같이 앉을래?';
        else if(kind==='walk')words='응. 여기서 같이 걸으면 되겠다.';
        else words='여기서는 잠깐 같이 있을게.';}
      c.history.push({from:'me',text:msg},{from:'pal',text:words});this.say(id,words,100000);
      if(reply?.ending||reply?.closing){this.clearChat();this.selected=null;this.say(id,words,2.8);this.interface();}
    }

    bind(){
      const el=this.canvas;
      this.on(overlay,'click',e=>{const key=e.target.closest('button')?.dataset.rv;if(!key)return;
        switch(key){
          case 'back':config.close();break;
          case 'rest':this.rest();break;
          case 'zoom-in':this.zoomStep(1.2);break;case 'zoom-out':this.zoomStep(1/1.2);break;
          case 'zoom-reset':this.zoomReset();break;
          case 'door':this.door();break;case 'sit':this.sit();break;case 'rise':this.cancelJoint();break;
          case 'follow':case 'part':this.toggleCompanion();break;case 'talk':this.talk();break;
          case 'end-talk':this.endSelection();this.interface();break;
          case 'cancel':this.endSelection();this.stop(this.player);this.pending=null;this.interface();break;
          case 'tori':case 'sori':this.select(key);break;
        }
      });
      this.on(this.form,'submit',e=>{e.preventDefault();this.send();});
      const pair=()=>{const [a,b]=[...this.activePointers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};};
      this.on(el,'pointerdown',e=>{
        if(e.pointerType==='mouse'&&e.button!==0)return;el.setPointerCapture(e.pointerId);
        this.activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY,ax:e.clientX,ay:e.clientY});
        if(this.activePointers.size===2){const p=pair();this.pinching={d:Math.max(1,p.d),zoom:this.zoom,anchor:this.floor(p.x,p.y)};this.suppress=true;}
      });
      this.on(el,'pointermove',e=>{const p=this.activePointers.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
        if(this.pinching&&this.activePointers.size===2){const s=pair();this.zoomAt(this.pinching.zoom*s.d/this.pinching.d,s.x,s.y,this.pinching.anchor);}
      });
      const end=(e,abort)=>{const p=this.activePointers.get(e.pointerId);if(!p)return;
        const tap=!abort&&!this.suppress&&Math.hypot(e.clientX-p.ax,e.clientY-p.ay)<9;
        this.activePointers.delete(e.pointerId);if(this.activePointers.size<2)this.pinching=null;
        if(!this.activePointers.size){if(this.suppress)this.persist();this.suppress=false;}
        if(tap)this.tap(e.clientX,e.clientY);
      };
      this.on(el,'pointerup',e=>end(e,false));this.on(el,'pointercancel',e=>end(e,true));this.on(el,'lostpointercapture',e=>end(e,true));
      this.on(el,'wheel',e=>{e.preventDefault();this.zoomAt(this.zoom*Math.exp(-clamp(e.deltaY,-200,200)*.002),e.clientX,e.clientY);this.persist();},{passive:false});
      const codes=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyW','KeyD','KeyS'];
      this.on(document,'keydown',e=>{
        if(e.target?.closest?.('input,textarea')||e.altKey||e.ctrlKey||e.metaKey)return;
        const grow=e.key==='+'||e.key==='='||e.code==='NumpadAdd',shrink=e.key==='-'||e.key==='_'||e.code==='NumpadSubtract';
        if(grow||shrink){e.preventDefault();this.zoomStep(grow?1.2:1/1.2);return;}
        if(e.key==='0'||e.code==='Digit0'||e.code==='Numpad0'){e.preventDefault();this.zoomReset();return;}
        if(!codes.includes(e.code))return;
        e.preventDefault();if(!this.keys.has(e.code)){if(this.joint)this.cancelJoint();else{this.endSelection();this.stop(this.player);this.pending=null;}}
        this.keys.add(e.code);this.pinLocked=false;
      });
      this.on(document,'keyup',e=>this.keys.delete(e.code));
      this.on(window,'blur',()=>this.keys.clear());
      this.on(document,'visibilitychange',()=>{
        this.keys.clear();this.last=0;cancelAnimationFrame(this.raf);
        if(document.hidden)this.persist();
        else if(this.alive)this.raf=requestAnimationFrame(t=>this.loop(t));
      });
      this.on(window,'pagehide',()=>this.persist());
      this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(this.stage);
    }
    tap(x,y){
      const ray=this.rayAt(x,y);
      const objects=[this.groundArt.group,...Object.values(this.people).filter(a=>a.root.visible).map(a=>a.root)];
      const hits=ray.intersectObjects(objects,true);
      const hit=hits[0];
      if(hit){for(let o=hit.object;o;o=o.parent){
        if(o.userData.resident){this.select(o.userData.resident);return;}
        if(o.userData.interaction==='door'){this.door();return;}
        if(o.userData.interaction==='gate'){this.gate();return;}
        if(o.userData.interaction==='seat'){this.sit(o.userData.seatIndex);return;}
      }}
      const p=this.floor(x,y);if(!p)return;
      if(dist(p,this.groundArt.door)<.52){this.door();return;}
      if(this.groundArt.gate&&dist(p,this.groundArt.gate.sign)<.6){this.gate();return;}
      this.walk(p);
    }
    moveKeys(dt){
      if(!this.keys.size||this.joint||this.resting)return;
      const axis=(a,b)=>Number(this.keys.has(a)||this.keys.has(b));
      const x=axis('ArrowRight','KeyD')-axis('ArrowLeft','KeyA'),z=axis('ArrowDown','KeyS')-axis('ArrowUp','KeyW');
      if(!x&&!z)return;const h=Math.atan2(3.7,12),len=Math.hypot(x,z),v=2.05*dt/len,a=this.player;
      const dx=v*(x*Math.cos(h)+z*Math.sin(h)),dz=v*(-x*Math.sin(h)+z*Math.cos(h)),walk=this.groundArt.canWalk;
      const next=walk(a.x+dx,a.z+dz)?{x:a.x+dx,z:a.z+dz}:walk(a.x+dx,a.z)?{x:a.x+dx,z:a.z}:walk(a.x,a.z+dz)?{x:a.x,z:a.z+dz}:null;
      if(next&&dist(a,next)>.0001){this.turn(a,toward(a,next),dt);a.speed=dist(a,next)/dt;this.walkedTogether(dist(a,next));a.x=next.x;a.z=next.z;a.action='walk';}
    }
    /* A step beside the player that is not on top of a chair's approach spot. */
    clearSpot(from){
      const walk=this.groundArt.canWalk,blocked=p=>this.groundArt.seats.some(s=>dist(s.approach,p)<.78||dist(s,p)<.5);
      let best=null,gap=Infinity;
      for(const r of [.8,1.05,1.3])for(let i=0;i<12;i++){
        const t=i*Math.PI/6,p={x:this.player.x+Math.cos(t)*r,z:this.player.z+Math.sin(t)*r};
        if(!walk(p.x,p.z)||blocked(p))continue;
        const d=dist(from,p);if(d<gap){gap=d;best=p;}
      }
      return best;
    }
    /* One decision per meeting. A pass, a glance or a busy moment all use up the meeting. */
    consider(a,d){
      const L=this.latch[a.id]||(this.latch[a.id]={near:false,left:0});
      if(L.near){
        if(d>=3.1){if(!L.left)L.left=this.sim;else if(this.sim-L.left>=6.5){L.near=false;L.left=0;}}
        else L.left=0;
        return;
      }
      if(d>2.1||this.sim<4.5)return;
      L.near=true;L.left=0;
      const busy=this.world.quiet||this.resting||this.pending||this.selected||this.joint||this.chat||this.speech||a.retireAt||a.action==='sleep';
      if(busy)return;
      const meet=this.decide(a,d);
      if(!meet)return;
      const angle=toward(this.player,a);
      const end={x:this.player.x+Math.sin(angle)*1.25,z:this.player.z+Math.cos(angle)*1.25};
      const greet=()=>{
        if(!this.alive||this.joint||this.selected||a.retireAt||dist(a,this.player)>2.6)return;
        if(meet.mode==='glance'){a.action='wave';a.until=this.sim+.9;this.greeting={id:a.id,at:this.sim,mode:'glance',line:''};return;}
        a.action='wave';a.until=this.sim+1.4;this.greeting={id:a.id,at:this.sim,mode:meet.mode,line:meet.line};
        if(meet.line)this.say(a.id,meet.line,4.4);
      };
      if(meet.mode==='approach'&&a.id==='tori'&&d>1.15)this.runPath(a,end,greet);else greet();
    }
    /* The village rules answer when they can; the local copy of the same rules answers otherwise. */
    decide(a,d){
      const w=this.world,spec={place:'brook',scene:'brook',residentId:a.id,zone:this.zone,distance:d,weather:w.weather,slot:w.slot,
        season:w.season,quiet:w.quiet,name:avatarName(),now:Date.now()};
      const rhythm=window.KkulRhythm;
      let out;
      if(typeof rhythm?.meet==='function'){try{out=rhythm.meet(a.id,spec);}catch{out=null;}}
      else out=this.localMeet(a,spec);
      if(!out)return null;
      if(typeof out==='string')return {mode:'wave',line:out};
      const mode=['glance','wave','approach'].includes(out.mode)?out.mode:'wave';
      if(out.ok===false||out.mode==='pass')return null;
      return {mode,line:String(out.line||out.text||out.say||'').slice(0,120)};
    }
    localMeet(a,spec){
      const style=meetStyle[a.id],now=spec.now,record=this.met[a.id]||{at:0,next:0};
      if(now<this.metNext||now<record.next)return null;
      const [pass,glance,wave]=meetChance[style],roll=Math.random();
      const mode=roll<pass?null:roll<glance?'glance':roll<wave||a.id==='sori'?'wave':'approach';
      if(!mode)return null;
      this.met[a.id]={at:now,next:now+meetGap[style]};this.metNext=now+meetGlobal;this.persist();
      if(mode==='glance')return {mode,line:''};
      const line=weatherLine[a.id][spec.weather]||weatherLine[a.id].맑음;
      return {mode,line:mode==='approach'?nameCall()+' '+line:line};
    }
    residents(dt){
      for(const a of Object.values(this.people)){
        if(!a.root.visible||this.joint?.actors.includes(a))continue;
        if(a.leaving){if(!a.path.length&&!a.arrive)a.retireAt=this.sim;}
        if(a.retireAt){if(this.sim>=a.retireAt){a.root.visible=false;a.zone='home';a.where='home';a.retireAt=0;a.leaving=false;this.stop(a);if(this.companion===a.id)this.companion=null;this.persist();this.interface();}continue;}
        if(a.leaving)continue;
        if(a.action==='wave'&&this.sim>a.until)a.action='idle';
        const d=dist(a,this.player),held=this.selected===a.id||this.pending===a.id;
        if(held){this.turn(a,toward(a,this.player),dt);continue;}
        if(a.id===this.companion){
          const meetingAtDoor=this.pending==='door'&&!this.player.path.length;
          const crowded=!this.joint&&this.groundArt.seats.some(s=>dist(a,s.approach)<.7);
          if(!meetingAtDoor&&this.sim>=this.repath&&(d>1.2||crowded)&&!this.joint){
            this.repath=this.sim+.36;
            const direction=toward(this.player,a),goal={x:this.player.x+Math.sin(direction)*.79,z:this.player.z+Math.cos(direction)*.79};
            const blockedGoal=this.groundArt.seats.some(s=>dist(s.approach,goal)<.78);
            this.runPath(a,blockedGoal||crowded?this.clearSpot(a)||goal:goal);
          }
          if(!meetingAtDoor&&d<.76&&!crowded)this.stop(a);
          // never stand inside the player's body while walking together
          if(d<.5&&!this.joint){
            const nx=d>.001?(a.x-this.player.x)/d:1,nz=d>.001?(a.z-this.player.z)/d:0,k=.55-d;
            const x=a.x+nx*k*.4,z=a.z+nz*k*.4;if(this.groundArt.canWalk(x,z)){a.x=x;a.z=z;}
          }
          continue;
        }
        this.consider(a,d);
        if(a.action==='wave'){this.turn(a,toward(a,this.player),dt);continue;}
        if(this.sim>this.nextRoutine&&!a.path.length&&!a.arrive&&!this.chat){
          this.nextRoutine=this.sim+(this.dark>.7?12:6.7);
          const base=this.spotFor(a,this.zone,this.groundArt),phase=(a.routine||0)%3;a.routine=phase+1;
          const shifts=a.id==='tori'?[[.7,.48],[1.2,-.10],[0,0]]:[[-.28,.2],[.32,.18],[0,0]];
          const off=shifts[phase];this.runPath(a,{x:base.x+off[0],z:base.z+off[1]});
        }
      }
    }
    /* Quiet hours begin while the scene is open: everyone says goodnight and goes home, one after another. */
    nightfall(){
      this.companion=null;let n=0;
      for(const a of Object.values(this.people)){
        if(!a.root.visible||a.retireAt)continue;
        if(this.joint?.actors.includes(a))continue;
        a.retireAt=this.sim+3+n*1.4;n++;this.stop(a);
        if(n===1&&!this.chat)this.say(a.id,a.id==='tori'?'이제 들어가서 쉴게. 좋은 밤.':'슬슬 불 낮출 시간이야. 좋은 밤.',3.4);
      }
      this.persist();this.interface();
    }
    refreshWorld(){
      const was=this.world;this.world=worldNow();this.worldAt=Date.now();
      if(this.world.quiet&&!was.quiet)this.nightfall();
      if(this.world.weather!==was.weather)this.setupFx();
      if(!this.world.quiet)this.syncPresence();
    }
    /* The village clock keeps moving while this scene is open. Someone whose schedule leaves the tea house walks out by
       the path sign; someone whose schedule brings them here walks in from it. */
    syncPresence(){
      if(this.resting||!window.KkulWorld?.places?.brook)return;
      const gate=this.groundArt.gate;
      for(const a of Object.values(this.people)){
        if(this.companion===a.id||this.joint?.actors.includes(a)||a.retireAt||a.leaving)continue;
        const pres=this.presence(a.id);
        if(a.root.visible){
          if(pres||this.selected===a.id||this.chat?.id===a.id||this.pending===a.id)continue;
          if(gate&&this.zone==='outside'&&this.runPath(a,gate.stand,null)){a.leaving=true;a.where='home';}
          else{a.retireAt=this.sim+.2;}
        }else if(pres&&pres.zone===this.zone&&gate){
          a.pres=pres;a.zone=pres.zone;a.where=pres.place;a.root.visible=true;a.leaving=false;a.retireAt=0;a.action='idle';
          this.setFeet(a,gate.arrive);this.runPath(a,this.spotFor(a,this.zone,this.groundArt),null);this.interface();
        }
      }
    }
    /* Rain and snow are only drawn outside, around whatever the camera is looking at. */
    setupFx(){
      if(this.fx){this.scene.remove(this.fx.obj);this.fx.obj.geometry.dispose();this.fx.obj.material.dispose();this.fx=null;}
      const kind=this.zone!=='outside'?null:this.world.weather==='비'?'rain':this.world.weather==='눈'?'snow':null;
      if(!kind)return;
      const T=this.T,n=kind==='rain'?240:180,seed=[];
      for(let i=0;i<n;i++)seed.push({x:(Math.random()-.5)*20,y:Math.random()*9,z:(Math.random()-.5)*20,v:kind==='rain'?11+Math.random()*4:.9+Math.random()*.8,s:Math.random()*6});
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(n*(kind==='rain'?6:3)),3));
      const material=kind==='rain'?new T.LineBasicMaterial({color:0xe3edf0,transparent:true,opacity:.55,depthWrite:false})
        :new T.PointsMaterial({color:0xffffff,size:3.2,sizeAttenuation:false,transparent:true,opacity:.9,depthWrite:false});
      const obj=kind==='rain'?new T.LineSegments(geometry,material):new T.Points(geometry,material);
      obj.frustumCulled=false;this.scene.add(obj);this.fx={kind,obj,seed};this.stepFx(0);
    }
    stepFx(dt){
      const fx=this.fx;if(!fx)return;
      const pos=fx.obj.geometry.attributes.position,rain=fx.kind==='rain',f=this.focus;
      fx.seed.forEach((p,i)=>{
        p.y-=p.v*dt;
        if(!rain)p.x+=Math.sin(this.sim*.9+p.s)*.25*dt;
        if(p.y<0){p.y=9;p.x=(Math.random()-.5)*20;p.z=(Math.random()-.5)*20;}
        const x=f.x+p.x,z=f.z+p.z;
        if(rain){pos.setXYZ(2*i,x,p.y,z);pos.setXYZ(2*i+1,x-.07,p.y-.5,z);}
        else pos.setXYZ(i,x,p.y,z);
      });
      pos.needsUpdate=true;
    }
    rest(){
      if(this.resting)return;this.endSelection();this.pending=null;this.joint=null;
      for(const a of [this.player,...Object.values(this.people)]){this.stop(a);a.action='sleep';}
      this.resting=true;this.persist();this.interface();
      this.restTimer=setTimeout(()=>{if(this.alive)config.rest();},this.still?150:1150);
    }
    interface(){
      if(!this.groundArt)return;
      const key=[this.zone,this.selected,this.companion,this.chat?.id,this.joint?.phase,this.pending,this.resting,this.world.quiet,
        Object.values(this.people).map(a=>a.root.visible?1:0).join('')].join('|');
      if(key===this.hudSignature)return;this.hudSignature=key;
      const choices=overlay.querySelector('.rv-choices');choices.replaceChildren();
      const button=(k,l)=>{const b=element('button',null,l);b.type='button';b.dataset.rv=k;choices.append(b);};
      let label=this.zone==='outside'?(this.world.quiet?'조용한 물가':'물길 산책'):'찻집 창가';
      if(this.resting)label='오늘은 여기까지.';
      else if(this.joint){label=this.joint.phase==='hold'?'잠시 앉아서':this.joint.phase==='rise'?'자리에서 일어나는 중':'자리로 가는 중';button('rise',this.joint.phase==='hold'?'일어나기':'그만하기');}
      else if(this.pending){label='걸어가는 중';button('cancel','그만 가기');}
      else if(this.selected){const name=names[this.selected];label=name+' 곁에서';
        if(!this.chat)button('talk','말 걸기');
        button(this.selected===this.companion?'part':'follow',this.selected===this.companion?'각자 걷기':'같이 걷기');if(this.groundArt.seats.length)button('sit','자리에 앉기');
        button('end-talk','인사하고 헤어지기');
      }else{
        if(this.companion)label=names[this.companion]+'와 걷는 중';
        button('door',this.zone==='outside'?'찻집 문으로':'물가로 나가기');
        if(this.groundArt.seats.length)button('sit',this.zone==='outside'?'쉬어 가기':'창가에 앉기');
        if(this.companion)button('part','각자 걷기');
        else for(const a of Object.values(this.people))if(a.root.visible&&!a.retireAt)button(a.id,names[a.id]+'에게');
      }
      overlay.querySelector('.rv-hint').textContent=label;
      if(!this.chat){this.form.hidden=true;this.form.querySelector('button').disabled=false;}
    }
    paint(dt){
      const target=Math.max(darkFor(this.world),this.resting?1:0);this.dark+=(target-this.dark)*(1-Math.exp(-dt*2.6));
      const indoors=this.zone==='cafe-room',look=indoors?clearSky:sky[this.world.weather]||clearSky;
      const winter=!indoors&&this.world.season==='겨울';
      const bg=this.scene.background.copy(indoors?this.roomDay:this.bgDay);
      if(look[1]){this.tint.set(look[0]);bg.lerp(this.tint,look[1]);}
      else if(winter){this.tint.set('#dbe6ea');bg.lerp(this.tint,.2);}
      bg.lerp(indoors?this.roomNight:this.bgNight,this.dark);
      this.scene.fog.color.copy(bg);this.scene.fog.near=indoors?80:look[4];this.scene.fog.far=indoors?240:look[5];
      this.sun.color.setRGB(1,.92-.23*this.dark,.77+.23*this.dark);
      this.sun.intensity=(1.52-this.dark*1.05)*look[2];this.hemi.intensity=(1.71-this.dark*.74)*look[3];
      this.hemi.color.setRGB(1-.64*this.dark,.96-.43*this.dark,.90+.10*this.dark);
      this.groundArt.night(this.dark,this.still?0:this.sim);overlay.classList.toggle('rv-dark',this.dark>.62);
      this.followFocus(false,dt);this.cameraAt();this.stepFx(this.still?0:dt);
      for(const a of [this.player,...Object.values(this.people)]){
        if(!a.root.visible)continue;
        a.root.position.set(a.x,a.lift,a.z);
        Kkul3Actors.pose(a.body,{action:a.action,time:this.still&&a.action==='idle'?0:this.sim,speed:a.speed,heading:a.heading,
          emotion:this.resting||(a.retireAt&&this.world.quiet)?'sleepy':a.action==='wave'?'happy':'neutral',phase:this.joint?.phase||'',progress:clamp((this.sim-(this.joint?.since||0))/.6,0,1)});
      }
      if(this.speech){
        if(this.sim>this.speech.until)this.say(null);
        else{
          const a=this.people[this.speech.id],p=this.project(a.x,a.z,a.id==='sori'?1.05:1.27),r=this.stage.getBoundingClientRect();
          const b=this.bubble,bw=b.offsetWidth,bh=b.offsetHeight;
          const left=Math.round(clamp(p.x-r.left-bw*.20,4,r.width-bw-4));b.style.setProperty('--tail',Math.round(clamp(p.x-r.left-left-3,10,Math.max(10,bw-16)))+'px');
          b.style.transform='translate('+left+'px,'+Math.round(clamp(p.y-r.top-bh-9,4,r.height-bh-4))+'px)';
        }
      }
      this.renderer.render(this.scene,this.camera);this.frames++;
    }
    /* A still scene is drawn a few times a second; anything moving gets every frame. */
    busy(){
      if(this.keys.size||this.activePointers.size||this.joint||this.pending||this.speech||this.pinching)return true;
      for(const a of [this.player,...Object.values(this.people)]){
        if(a.root.visible&&(a.path.length||a.speed>.01||['walk','wave','rise'].includes(a.action)))return true;
        if(a.retireAt)return true;
      }
      return Math.abs(Math.max(darkFor(this.world),this.resting?1:0)-this.dark)>.004;
    }
    loop(t){
      if(!this.alive)return;this.raf=requestAnimationFrame(stamp=>this.loop(stamp));
      if(document.hidden){this.last=0;return;}
      if(this.last&&!this.busy()&&t-this.lastPaint<(this.fx?48:100))return;
      const dt=this.last?clamp((t-this.last)/1000,0,.1):0;this.last=t;this.lastPaint=t;this.sim+=dt;
      if(Date.now()-this.worldAt>4000)this.refreshWorld();
      if(!this.resting){
        this.step(this.player,dt,this.companion==='sori'?1.15:2.18);this.moveKeys(dt);this.residents(dt);
        for(const a of Object.values(this.people))if(a.root.visible)this.step(a,dt,a.id===this.companion?(a.id==='sori'?1.0:2.38):a.id==='sori'?.54:1.0);
        this.seatsTick(dt);
        if(this.selected){this.turn(this.player,toward(this.player,this.people[this.selected]),dt);}
        if(this.sim-this.lastWritten>2.5){this.lastWritten=this.sim;this.persist();}
      }
      if(!this.alive)return;// a step may have left the scene (the path sign)
      this.paint(dt);this.interface();
    }
    inspect(){const data=a=>({x:a.x,z:a.z,action:a.action,heading:a.heading,visible:a.root.visible,zone:a.zone});
      return {zone:this.zone,player:data(this.player),
        people:Object.fromEntries(Object.entries(this.people).map(([id,a])=>[id,{...data(a),where:a.where,place2d:this.seen2d[id]||null,home:!a.root.visible&&a.where==='home'}])),
        companion:this.companion,zoom:this.zoom,night:this.dark,greeting:this.greeting,selected:this.selected,phase:this.joint?.phase||null,pending:this.pending,
        door:this.groundArt.door,seats:this.groundArt.seats,resting:!!this.resting,speech:this.speech?.text||null,
        world:{...this.world},fx:this.fx?.kind||null,from:this.state.from||null,met:this.met,
        stats:{...this.renderer.info.render,painted:this.frames}};
    }
    back(){
      if(this.joint)return this.cancelJoint();
      if(this.selected||this.pending){this.endSelection();this.stop(this.player);this.pending=null;this.interface();return true;}
      return false;
    }
    dispose(){
      this.alive=false;clearTimeout(this.restTimer);cancelAnimationFrame(this.raf);this.persist();this.clearChat();
      this.observer?.disconnect();for(const op of this.cleaners)op();this.cleaners=[];
      if(this.fx){this.scene.remove(this.fx.obj);this.fx.obj.geometry.dispose();this.fx.obj.material.dispose();this.fx=null;}
      const materials=new Set(),geometries=new Set(),textures=new Set();
      const collect=o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);};
      for(const s of this.scenes.values())s.group.traverse(collect);
      this.scene?.traverse(collect);
      materials.forEach(m=>{for(const val of Object.values(m))if(val?.isTexture)textures.add(val);m.dispose();});
      geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());
      this.sun?.shadow?.map?.dispose();this.renderer?.dispose();this.renderer?.forceContextLoss();
      overlay.classList.remove('rv-dark');overlay.replaceChildren();
    }
  }
  function leave(){serial++;game?.dispose();game=null;}
  function reset(){try{localStorage.removeItem(storage);return true;}catch{return false;}}
  return {mount(c){config=c;overlay=document.querySelector('#threeVillageOv');document.querySelector('#open-3d-village').addEventListener('click',()=>open());},
    open,leave,reset,supported,residents:()=>Object.keys(names),origin:()=>game?.state.from||read().from||null,
    back:()=>game?.back()||false,inspect:()=>game?.inspect()||null,project:(x,z,y=0)=>game?.project(x,z,y),walkable:(x,z)=>!!game?.groundArt.canWalk(x,z)};
})();
