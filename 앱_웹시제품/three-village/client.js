/* The 3D village is the main game: one outdoor map (tea house, lane, square, my yard) and the rooms behind its doors.
   The clock, weather, season, who is where and what the player carries come from the village modules (KkulWorld,
   KkulWorldSocial, KkulRhythm, KkulVillage). Only metres, positions, the camera and what a resident is doing on this
   ground right now belong to this file. Zones are a graph: any number of doors between maps and exits to the island. */
window.Kkul3Village = (() => {
  'use strict';
  /* Slower than about 26 frames a second while moving counts as slow; a display held at 30 a second does not. */
  const qualityKey='kkuljam.brook.3d.quality',SLOW_FRAME=.038;
  const storage='kkuljam.brook.3d.v1', names={mugi:'무기',bami:'밤이',nabi:'나비',dori:'도리',tori:'토리',nunu:'누누',bibi:'비비',dot:'도트',podo:'포도',sori:'소리'};
  const base=new URL('.',document.currentScript.src);
  const loaded=new Map();
  let config,overlay,game,serial=0,webgl,entry=null;
  function script(name){
    if(!loaded.has(name))loaded.set(name,new Promise((resolve,reject)=>{
      const s=document.createElement('script');s.src=new URL(name,base).href;
      s.onload=resolve;s.onerror=()=>{loaded.delete(name);s.remove();reject(new Error(name));};document.head.append(s);
    }));
    return loaded.get(name);
  }
  /* The village is drawn in pixel art again (decided 2026-12-04): the 3D scene stays in the code but is switched off,
     so every caller takes its pixel path. Set this to true to walk the 3D village again. */
  const VILLAGE_3D_ON=false;
  /* WebGL probe, made once. The throwaway context is released at once. */
  function supported(){
    if(!VILLAGE_3D_ON)return false;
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
  function read(){try{return JSON.parse(localStorage.getItem(storage))||{};}catch{return {};}}
  function remember(from){
    const next=clean(from);if(!next)return;
    if(game){game.state.from=next;game.persist();return;}
    try{localStorage.setItem(storage,JSON.stringify({...read(),from:next}));}catch{}
  }
  function failure(){
    overlay.innerHTML='<p class="rv-loading" role="status">이 화면에서 입체 풍경을 열 수 없어요.</p><button type="button" data-rv="retry">다시 열기</button><button type="button" data-rv="back">돌아가기</button>';
    overlay.querySelector('[data-rv="retry"]').onclick=()=>open();overlay.querySelector('[data-rv="back"]').onclick=config.close;
  }
  /* open({at:'home'|'last', exit:'north'|…|'shore', from:{place,x,y}})
     exit: walked in from that side of the island, appear at that exit. from without exit: the riverside sign.
     at:'home': stand inside my own front door. at:'last': exactly where the last visit ended.
     Nothing given: the last spot when it is recent, my front door otherwise. */
  async function open(options){
    const o=options&&typeof options==='object'?options:{},from=clean(o.from);
    entry={at:o.at==='home'||o.at==='last'?o.at:'',exit:typeof o.exit==='string'?o.exit.slice(0,24):'',from:!!from};
    if(from)remember(from);
    else try{const old=read();if(old.from){delete old.from;localStorage.setItem(storage,JSON.stringify(old));}}catch{}
    config.open();const ticket=++serial;
    overlay.innerHTML='<p class="rv-loading" role="status">마을로 나가는 중…</p><button type="button" data-rv="back">돌아가기</button>';
    overlay.querySelector('button').onclick=config.close;
    if(!supported()){failure();return;}
    try{
      await script('three.min.js');
      await Promise.all(['actor-data.js','scenery.js','paths.js'].map(script));
      await script('actors.js');
      if(serial!==ticket)return;
      game?.dispose();
      game=new Village(window.THREE,entry);game.start();
    }catch(e){
      console.error('꿀잠마을',e);if(serial!==ticket)return;
      game?.dispose();game=null;failure();
    }
  }
  const element=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const toward=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const finite=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  const rand=(a,b)=>a+Math.random()*(b-a);
  const batchim=word=>{const c=String(word||'').charCodeAt(String(word||'').length-1);return c>=0xac00&&c<=0xd7a3&&(c-0xac00)%28>0;};
  const josa=(word,closed,open)=>word+(batchim(word)?closed:open);
  const toward_=word=>{const c=String(word||'').charCodeAt(String(word||'').length-1),k=c>=0xac00&&c<=0xd7a3?(c-0xac00)%28:0;return word+(k&&k!==8?'으로':'로');};
  const ZOOM=[.72,1.72],RESUME_MS=45*60000;
  /* The shared greeting rules are tuned in island pixels. One metre here stands for this many of them. */
  const PX=24;
  const zoneAlias={outside:'village',village:'village','cafe-room':'cafe-room',home:'home'};
  const roomTitle={'cafe-room':'찻집 안',home:'내 집'};
  const places3d=['brook','cafe-room','square','home'];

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
  /* Local fallback for the meeting rules, used only when KkulRhythm.meet is absent. */
  const meetStyle={tori:'bound',sori:'beside',mugi:'bound',dori:'bound',bibi:'bound',bami:'beside',nabi:'beside',nunu:'beside',dot:'beside',podo:'beside'};
  const meetChance={bound:[.24,.35,.51],beside:[.39,.51,.76]};
  const meetGap={bound:8*60000,beside:13*60000},meetGlobal=55000;
  const weatherLine={
    tori:{맑음:'물에 내 모자 또 떴어.',구름:'구름이 내 모자 모양이야.',비:'비 오는 날 물결은 동그라미 천지야.',눈:'모자 위에 눈이 앉았다.',안개:'안개 속에서도 내 모자는 보이지?',바람:'바람에 모자 날아갈 뻔했어.'},
    sori:{맑음:'여기가 볕이 좋아.',구름:'구름 낀 날은 찻잎이 더 진해.',비:'빗소리 들려? 찻잎 냄새가 올라와.',눈:'창가가 차가워. 이쪽이 따뜻해.',안개:'창이 뿌예서 오히려 아늑해.',바람:'문틈으로 바람이 노래해.'}
  };
  /* Dialogue moods and gestures (the 2D names) to the faces the rigs can make. */
  const faces={happy:'happy',excited:'joy',amused:'laugh',sad:'sad',blue:'sad',angry:'worried',sulky:'worried',shy:'shy',embarrassed:'shy',
    surprised:'surprised',thoughtful:'thinking',tired:'sleepy',sleepy:'sleepy',joy:'joy',laugh:'laugh',worried:'worried',thinking:'thinking',plain:'plain',
    wave:'happy',dancing:'joy',tears:'sad',huddle:'sad',stamp:'worried',turn:'worried',hide:'shy',startle:'surprised',ponder:'thinking',yawn:'sleepy',nod:'plain',cheer:'joy'};
  const faceOf=reply=>faces[reply?.emotion]||faces[reply?.mood]||faces[reply?.gesture]||'plain';
  const paceOf={tori:1.15,sori:.62,mugi:1.05,bami:.95,nabi:1.0,dori:1.2,nunu:.8,bibi:1.25,dot:.9,podo:.85};
  const besidePace={sori:1.0},besideDefault=2.38;
  /* How wide the soft shadow under each resident is (metres across, metres deep). */
  const footprint={sori:[.34,.5],tori:[.34,.27],mugi:[.32,.26],dot:[.3,.25],nunu:[.34,.3],bibi:[.3,.34],player:[.3,.25]};
  const headAt={tori:1.27,sori:1.05,mugi:1.3,bami:1.32,nabi:1.17,dori:1.12,nunu:1.08,bibi:1.17,dot:1.14,podo:1.14};
  /* What each resident says when starting to walk with the player, when parting, and when the quiet hours begin. */
  const sayings={
    mugi:{join:'같이 가자. 가다가 화분 보이면 잠깐만 볼게.',part:'난 저기 좀 들여다보고 갈게.',night:'이제 잎 접을 시간이야. 잘 자.'},
    bami:{join:'응. 천천히 가자.',part:'응. 나중에 봐.',night:'이제 들어갈게. 잘 자.'},
    nabi:{join:'그래. 내 걸음은 원래 이 속도야.',part:'난 여기 좀 더 있을래.',night:'난 자러 간다. 잘 자.'},
    dori:{join:'좋아, 같이 가자. 아, 물가 쪽으로 돌아가도 돼?',part:'난 배 좀 보고 갈게. 이따 봐!',night:'오늘 항해는 여기까지. 잘 자!'},
    tori:{join:'내 모자 따라와. 아, 내가 따라가는 거지.',part:'난 이쪽 조금 더 볼게.',night:'이제 들어가서 쉴게. 좋은 밤.'},
    nunu:{join:'응. 느리게 가도 되지.',part:'난 여기 좀 앉을게.',night:'나 누우러 가. 잘 자.'},
    bibi:{join:'가자.',part:'난 이쪽.',night:'들어갈게. 잘 자.'},
    dot:{join:'응. 가다가 뭐 보이면 말해 줄게.',part:'난 저거 좀 더 볼게.',night:'불빛이 물에 비칠 시간이네. 잘 자.'},
    podo:{join:'응, 같이.',part:'그럼 이따.',night:'책 덮을 시간이야. 잘 자.'},
    sori:{join:'옆에서 갈게.',part:'응. 이따 봐.',night:'슬슬 불 낮출 시간이야. 좋은 밤.'}
  };
  /* Where each neighbouring part of the island lies, for residents whose day takes them out of this stretch. */
  const wayOut={hill:'north',forest:'north',lake:'north',garden:'east',meadow:'south',cafe:'west',homes:'west',shore:'shore'};
  const stayLength={sit:[34,58],read:[34,58],sip:[30,52],tend:[26,48],look:[20,38],stand:[20,30]};

  /* ---------- zone maps: what scenery.js gives, with defaults for anything an older map does not have ---------- */
  function scanBounds(walk){
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
    for(let x=-48;x<=48;x+=.5)for(let z=-48;z<=48;z+=.5)if(walk(x,z)){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
    return Number.isFinite(minX)?{minX,maxX,minZ,maxZ}:{minX:-6,maxX:6,minZ:-6,maxZ:6};
  }
  function normalise(id,raw){
    const map=raw,indoor=id!=='village',walk=raw.canWalk;
    map.id=id;map.indoor=indoor;
    map.seats=(raw.seats||[]).map(s=>({...s,height:Number.isFinite(s.height)?s.height:.38,approach:s.approach||{x:s.x,z:s.z+.5}}));
    map.bounds=raw.bounds||scanBounds(walk);
    map.title=raw.title||roomTitle[id]||'';
    map.areas=Array.isArray(raw.areas)&&raw.areas.length?raw.areas:(indoor?[]:[{id:'brook',place:'brook',title:'물가 찻집',contains:()=>true}]);
    if(!Array.isArray(raw.doors)){
      map.doors=[];
      if(finite(raw.door)){
        if(indoor)map.doors.push({id:'out',to:'village',toDoor:id==='home'?'home':'cafe',at:raw.door,arrive:{...(raw.spawn||raw.door),heading:Math.PI},label:'문'});
        else{
          const out=Kkul3Paths.nearest({x:raw.door.x,z:raw.door.z+.45},walk)||raw.door;
          map.doors.push({id:'cafe',to:'cafe-room',toDoor:'out',at:raw.door,arrive:{...out,heading:0},label:'찻집 문'});
        }
      }
    }
    if(!Array.isArray(raw.exits)){
      map.exits=raw.gate?[{id:'shore',sign:raw.gate.sign,stand:raw.gate.stand,arrive:{...raw.gate.arrive,heading:Math.PI},to:{place:'shore'},label:'조약돌 물가 가는 길'}]:[];
    }
    if(!Array.isArray(raw.stations)){
      // An older map only knows two standing spots. They become stations so the same rules can run on it.
      const st=[];
      if(indoor){
        if(raw.spots?.sori)st.push({id:'counter',place:id,...raw.spots.sori,heading:Math.PI,pose:'tend',tags:'조리대 박하차 찻물 찻잔 찻잎 차 주전자 헹궈'});
        if(raw.spots?.tori)st.push({id:'window',place:id,...raw.spots.tori,heading:Math.PI*.75,pose:'look',tags:'창가 창틀 모자 도토리 창'});
        if(map.seats[1])st.push({id:'chair',place:id,x:map.seats[1].x,z:map.seats[1].z,pose:'sit',seat:1,tags:'의자 자리 창가'});
      }else{
        const p=raw.places||{};
        if(p.cafe?.tori)st.push({id:'terrace',place:'brook',...p.cafe.tori,heading:Math.PI/2,pose:'look',tags:'모자 물 물결 도토리 볕'});
        if(p.cafe?.sori)st.push({id:'porch',place:'brook',...p.cafe.sori,heading:0,pose:'tend',tags:'문 찻물 찻잔 찻집 화분'});
        if(p.shore?.tori)st.push({id:'landing',place:'brook',...p.shore.tori,heading:Math.PI/2,pose:'look',tags:'물 물결 배 물가'});
        if(map.seats[4])st.push({id:'bank-chair',place:'brook',x:map.seats[4].x,z:map.seats[4].z,pose:'sit',seat:4,tags:'의자 자리 구름 볕'});
      }
      map.stations=st;
    }
    if(!Array.isArray(raw.objects)){
      map.objects=id==='cafe-room'&&map.seats[0]?[{id:'table',label:'창가 찻상',at:{x:1.905,z:.04},stand:{x:1.9,z:.82,heading:Math.PI},action:'tea',seat:0}]:[];
    }
    map.light=raw.light||null;
    map.night=raw.night||(()=>{});
    return map;
  }

  class Village {
    constructor(T,how){
      this.T=T;this.alive=true;this.entry=how||{};this.pointers=new Map();this.keys=new Set();
      this.scenes=new Map();this.people={};this.selected=null;this.pending=null;this.joint=null;this.chat=null;this.speech=null;
      this.encounter=null;this.greeting=null;this.passage=null;this.timers=[];this.cleaners=[];
      this.state=read();this.zoom=clamp(Number(this.state.zoom)||1,ZOOM[0],ZOOM[1]);
      const met=this.state.met&&typeof this.state.met==='object'?this.state.met:{};
      this.met={};// older saves kept a plain timestamp per resident; it becomes the last greeting time
      for(const id of Object.keys(names)){const v=met[id];
        if(Number.isFinite(v))this.met[id]={at:v,next:v+meetGap[meetStyle[id]]};
        else if(v&&Number.isFinite(v.next))this.met[id]={at:Number(v.at)||0,next:v.next};}
      this.metNext=Number(this.state.metNext)||0;
      this.sim=0;this.last=0;this.lastPaint=0;this.repath=0;this.still=matchMedia('(prefers-reduced-motion:reduce)').matches;
      this.hudSignature='';this.lastWritten=0;this.latch={};this.busyAt=-9;this.frames=0;this.walked=0;this.seen2d={};this.logged=new Set();this.fx=null;
      this.world=worldNow();this.worldAt=Date.now();this.settleAt=rand(2.2,3);this.faceCost=0;this.faceAt=0;
      this.companion=this.adoptCompanion();
    }
    /* Who walks with me is one shared record. Without it (older village code) the last 3D companion is kept for ten minutes. */
    adoptCompanion(){
      const V=window.KkulVillage;let id='';
      if(typeof V?.setCompanion==='function'||this.entry.from){try{id=V?.companion?.()||'';}catch{}}
      if(!id&&!this.entry.from&&!(this.state.v>=2)&&Date.now()-(Number(this.state.companionAt)||0)<=10*60000){
        id=this.state.companion||'';
        if(Object.hasOwn(names,id)){try{V?.setCompanion?.(id);}catch{}}
      }
      return Object.hasOwn(names,id)&&!this.world.quiet?id:null;
    }
    shareCompanion(){try{window.KkulVillage?.setCompanion?.(this.companion||null);}catch{}}
    on(target,event,fn,options){target.addEventListener(event,fn,options);this.cleaners.push(()=>target.removeEventListener(event,fn,options));}
    /* Every delayed step runs on the scene clock and can be taken back by its tag. */
    after(seconds,fn,tag=''){this.timers.push({at:this.sim+seconds,fn,tag});}
    cancelTimers(tag){this.timers=this.timers.filter(t=>t.tag!==tag);}
    runTimers(){
      if(!this.timers.length)return;
      const due=this.timers.filter(t=>t.at<=this.sim);if(!due.length)return;
      this.timers=this.timers.filter(t=>t.at>this.sim);
      for(const t of due)if(this.alive)t.fn();
    }
    start(){
      const T=this.T;
      overlay.innerHTML='<header class="rv-bar"><button data-rv="back" aria-label="마을에서 나가기">‹ 나가기</button><h2></h2><button data-rv="rest">오늘은 이만</button></header>'+
        '<div class="rv-stage"><canvas id="rv-world" tabindex="0" aria-label="꿀잠마을. 길과 주민, 문을 누르거나 방향키로 걸으세요. 플러스, 마이너스, 0으로 크기를 바꿀 수 있어요."></canvas>'+
        '<div class="rv-bubble" role="status" hidden><small></small><span></span></div><div class="rv-veil" aria-hidden="true"></div>'+
        '<div class="rv-tools"><button data-rv="zoom-out" class="rv-minus" aria-label="축소"></button><button data-rv="zoom-reset" aria-label="기본 배율">기본</button><button data-rv="zoom-in" class="rv-plus" aria-label="확대"></button></div></div>'+
        '<footer class="rv-dock"><p class="rv-hint" role="status"></p>'+
        '<section class="rv-talk" hidden aria-label="대화"><canvas class="rv-face" width="176" height="176" aria-hidden="true"></canvas><p class="rv-who"></p><div class="rv-line" tabindex="0" role="log" aria-live="polite"></div></section>'+
        '<form class="rv-form" hidden><input maxlength="240" aria-label="주민에게 할 말" placeholder="작게 한마디" autocomplete="off" enterkeyhint="send"><button data-rv="send" type="submit">말하기</button></form>'+
        '<div class="rv-choices"></div></footer>';
      const q=s=>overlay.querySelector(s);
      this.canvas=q('canvas');this.stage=this.canvas.parentElement;this.bubble=q('.rv-bubble');this.form=q('form');this.veil=q('.rv-veil');
      this.talkPane=q('.rv-talk');this.faceCanvas=q('.rv-face');this.whoLine=q('.rv-who');this.sayLine=q('.rv-line');this.heading=q('h2');this.hintLine=q('.rv-hint');
      this.renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:true,alpha:false,powerPreference:'low-power'});
      this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
      this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.VSMShadowMap;
      /* A negative near plane keeps the ground in front of the camera plane, so the bottom edge is never cut. */
      this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-6,6,6,-6,-60,110);
      this.ray=new T.Raycaster();this.ground=new T.Plane(new T.Vector3(0,1,0),0);this.focus=new T.Vector3();
      this.hemi=new T.HemisphereLight(0xfff5db,0xabc2ae,1.72);
      this.sun=new T.DirectionalLight(0xffefd2,2.02);this.sun.position.set(-7,12,6);this.sun.castShadow=true;
      Object.assign(this.sun.shadow.camera,{left:-12,right:12,top:11,bottom:-11,near:1,far:40});
      this.sun.shadow.mapSize.set(1024,1024);this.sun.shadow.normalBias=.03;this.sun.shadow.bias=-.0004;this.sun.shadow.radius=7;this.sun.shadow.blurSamples=12;
      this.scene.add(this.hemi,this.sun,this.sun.target);
      // a device that needed an easier picture in the last few days starts with it
      try{const q=JSON.parse(localStorage.getItem(qualityKey)||'null');if(q&&Date.now()-q.at<3*86400000&&q.level>0){this.quality=Math.min(2,q.level|0);
        this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,[1.65,1.3,1][this.quality]));this.sun.shadow.mapSize.set(512,512);this.sun.castShadow=this.quality<2;}}catch{}
      this.lamps=[];
      this.bgDay=new T.Color(0xb5d6ca);this.bgNight=new T.Color(0x405a70);
      this.roomDay=new T.Color(0xdad6bf);this.roomNight=new T.Color(0x44434d);this.tint=new T.Color();
      this.cameraOffset=new T.Vector3(3.7,8.3,12);
      this.scene.background=this.bgDay.clone();this.scene.fog=new T.Fog(this.scene.background,30,85);
      this.modern=typeof Kkul3Actors.actions==='function';this.actsCache={};
      this.player=this.actor('player');
      for(const id of Object.keys(names))this.people[id]=this.actor(id);
      this.dark=darkFor(this.world);
      try{window.KkulRhythm?.enter?.(this.world,'village3d');}catch{}
      this.begin();this.bind();this.resize();this.interface();this.paint(0);
      this.raf=requestAnimationFrame(t=>this.loop(t));
    }
    actor(id){
      const body=Kkul3Actors.create(this.T,id,window.KkulAvatar?.get());
      const root=new this.T.Group();root.add(body);root.userData.resident=id;
      root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;}});
      // a small soft shadow under the feet; it is multiplied onto the ground layers only
      const blob=new this.T.Mesh(this.blobGeometry(),this.blobMaterial()),size=footprint[id]||[.3,.25];
      blob.scale.set(size[0],1,size[1]);blob.position.y=.02;blob.renderOrder=-1;blob.frustumCulled=false;root.add(blob);
      this.scene.add(root);root.visible=false;
      return {id,root,body,blob,x:0,z:0,heading:0,action:'idle',speed:0,path:[],arrive:null,lift:0,zone:null,away:true,sit:null,
        look:null,gesture:'',gestureAt:-9,face:'plain',faceUntil:0,mind:{what:'away',since:0},lastPath:null,station:null,lastStation:'',trip:null,pres:null,offroad:null};
    }
    acts(id){
      if(!this.actsCache[id]){let list=null;try{list=Kkul3Actors.actions?.(id);}catch{}
        this.actsCache[id]=Array.isArray(list)&&list.length?list:['idle','walk','sit','rise','sleep','wave'];}
      return this.actsCache[id];
    }
    /* What the rig will really play for a wanted pose. An unknown pose falls back to standing or sitting. */
    shownPose(a,pose,seated){
      if(pose==='stand')return seated?'sit':this.acts(a.id).includes('look')?'look':'idle';// nobody just stands: they look about
      if(pose==='sit')return 'sit';
      return this.acts(a.id).includes(pose)?pose:seated?'sit':'idle';
    }
    gestureNow(a,name){
      if(name!=='wave'&&!this.acts(a.id).includes(name))return false;
      a.gesture=name;a.gestureAt=this.sim;return true;
    }
    blobGeometry(){
      if(this.blobGeo)return this.blobGeo;
      const T=this.T,P=[0,0,0],C=[.70,.69,.66],I=[],n=22,rings=[[.5,.64],[.8,.25],[1,0]];
      for(const [r,k] of rings)for(let j=0;j<n;j++){const t=j*Math.PI*2/n;P.push(Math.sin(t)*r,0,Math.cos(t)*r);C.push(1-.30*k,1-.31*k,1-.34*k);}
      for(let j=0;j<n;j++)I.push(0,1+j,1+(j+1)%n);
      for(let r=0;r<rings.length-1;r++)for(let j=0;j<n;j++){const a=1+r*n+j,b=1+r*n+(j+1)%n,c=a+n,d=b+n;I.push(a,c,d,a,d,b);}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));
      g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);
      return this.blobGeo=g;
    }
    blobMaterial(){
      const T=this.T;
      return this.blobMat||(this.blobMat=new T.MeshBasicMaterial({vertexColors:true,blending:T.MultiplyBlending,depthTest:false,depthWrite:false,fog:false}));
    }
    setFeet(a,p){a.x=p.x;a.z=p.z;a.root.position.set(p.x,a.lift,p.z);}
    homeLook(){try{return config.home?.()||null;}catch{return null;}}

    /* ---------- zones ---------- */
    zoneMap(id){
      if(this.scenes.has(id))return this.scenes.get(id);
      let raw=null;
      try{raw=Kkul3Scenery.build(this.T,id,{season:this.world.season,home:this.homeLook()});}catch(e){console.error('꿀잠마을',id,e);}
      // An older scenery file answers any unknown name with the riverside. That is fine for 'village', wrong for a room.
      if(raw&&id!=='village'&&id!=='cafe-room'&&raw.id!==id){this.discard(raw.group);raw=null;}
      const map=raw?normalise(id,raw):null;
      this.scenes.set(id,map);return map;
    }
    discard(group){
      const mats=new Set();
      group?.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of [].concat(o.material))mats.add(m);});
      mats.forEach(m=>m.dispose());
    }
    areaAt(p){
      const map=this.map;if(!map)return null;
      if(map.indoor)return {id:map.id,place:map.id,title:map.title};
      for(const a of map.areas){try{if(a.contains(p.x,p.z))return a;}catch{}}
      return map.areas[map.areas.length-1]||{id:'brook',place:'brook',title:'물가 찻집'};
    }
    placeAt(p){return this.areaAt(p)?.place||'brook';}
    /* The doors to pass, in order, to get from one zone to another. */
    doorChain(from,to){
      if(from===to)return [];
      const seen=new Set([from]),queue=[[from,[]]];
      while(queue.length){
        const [zone,chain]=queue.shift(),map=this.zoneMap(zone);if(!map)continue;
        for(const door of map.doors){
          if(seen.has(door.to)||!this.zoneMap(door.to))continue;
          const next=[...chain,{zone,door}];
          if(door.to===to)return next;
          seen.add(door.to);queue.push([door.to,next]);
        }
      }
      return null;
    }
    otherSide(door){
      const map=this.zoneMap(door.to);if(!map)return null;
      return map.doors.find(d=>d.id===door.toDoor)||map.doors.find(d=>d.to===this.zoneOf(door))||map.doors[0]||null;
    }
    zoneOf(door){for(const [id,map] of this.scenes)if(map?.doors.includes(door))return id;return null;}
    /* Where this visit begins. */
    begin(){
      const s=this.state,e=this.entry,saved=zoneAlias[s.zone]||null;
      const known=finite(s.player)&&saved,recent=!Number.isFinite(s.at)||Date.now()-s.at<RESUME_MS;
      if(e.exit||e.from)this.setupZone('village',{exit:e.exit||'shore',initial:true});
      else if(e.at==='home'||!known||(e.at!=='last'&&!recent))this.setupZone('home',{home:true,initial:true});
      else this.setupZone(saved,{resume:true,initial:true});
    }
    setupZone(id,how={}){
      let map=this.zoneMap(id);
      if(!map){
        // That room is not built in this scenery: stand outside its door instead.
        const village=this.zoneMap('village'),door=village.doors.find(d=>d.to===id);
        how={initial:how.initial,door:door?.id};id='village';map=village;
      }
      const initial=!!how.initial,old=this.map;
      this.clearChat();this.say(null);this.selected=null;this.pending=null;this.passage=null;this.pinLocked=false;this.endEncounter();
      this.cancelTimers('joint');this.joint=null;
      if(old){
        for(const a of Object.values(this.people))if(!a.away&&a.zone===this.zone&&a.id!==this.companion)this.unwatch(a);
        this.scene.remove(old.group);
      }
      this.tempCompanion=null;
      this.world=worldNow();this.worldAt=Date.now();
      this.zone=id;this.map=map;this.scene.add(map.group);this.aim(map);
      const p=this.player;
      p.zone=id;p.away=false;p.root.visible=true;p.path=[];p.arrive=null;p.action='idle';p.lift=0;p.speed=0;p.sit=null;p.look=null;
      let spot=null,heading=null,seat=null,mate=null;
      if(how.resume&&finite(this.state.player)){
        const at=this.state.player;
        if(Number.isInteger(this.state.seat)){
          // an old save may hold a seat number from before the map grew: trust it only when it is where the player was
          seat=map.seats[this.state.seat]&&dist(map.seats[this.state.seat],at)<.7?map.seats[this.state.seat]:map.seats.find(s=>dist(s,at)<.45)||null;
          if(seat&&Number.isInteger(this.state.seatMate))mate=map.seats[this.state.seatMate]&&map.seats[this.state.seatMate].group===seat.group?map.seats[this.state.seatMate]:null;
        }
        spot=seat?seat.approach:Kkul3Paths.nearest(at,map.canWalk,1.6);
        heading=Number.isFinite(at.heading)?at.heading:null;
      }else if(how.exit){
        const ex=map.exits.find(x=>x.id===how.exit)||map.exits.find(x=>x.id==='shore')||map.exits[0];
        if(ex){spot=ex.arrive;heading=Number.isFinite(ex.arrive.heading)?ex.arrive.heading:toward(ex.stand,ex.arrive);}
      }else if(how.door||how.home){
        const d=how.door?map.doors.find(x=>x.id===how.door):map.doors.find(x=>x.id==='out')||map.doors[0];
        if(d){spot=d.arrive;heading=Number.isFinite(d.arrive.heading)?d.arrive.heading:toward(d.at,d.arrive);}
      }
      if(!finite(spot))spot=map.spawn||{x:(map.bounds.minX+map.bounds.maxX)/2,z:(map.bounds.minZ+map.bounds.maxZ)/2};
      spot=Kkul3Paths.nearest(spot,map.canWalk,2.4)||spot;
      this.setFeet(p,spot);p.heading=heading===null?(map.indoor?Math.PI:0):heading;
      // residents: whoever is in this zone is already at something; the one walking with me comes through after me
      for(const a of Object.values(this.people)){
        if(initial)this.place(a);
        if(a.id===this.companion){this.bringCompanion(a,how,spot);continue;}
        this.settle(a,initial);
      }
      if(seat){
        const pairs=[[p,seat]];
        const friend=this.companion&&this.people[this.companion];
        if(friend&&!friend.away&&friend.zone===id&&mate)pairs.push([friend,mate]);
        for(const [a,s] of pairs){this.stop(a);this.setFeet(a,s);a.heading=s.heading||0;a.lift=s.height*.75;a.action='sit';a.sit={seat:s,phase:'hold',since:-9,from:{x:s.approach.x,z:s.approach.z,lift:0}};
          if(a!==p){a.mind={what:'joint',since:this.sim,zone:id,pose:'sit',shown:'sit'};}}
        this.joint={kind:'sit',phase:'hold',since:0,actors:pairs.map(x=>x[0]),seats:pairs.map(x=>x[1])};
      }
      this.snapCamera();this.heading.textContent=this.areaAt(p)?.title||'';
      this.setupFx();this.setupLamps();
      this.repath=0;this.latch={};this.settleAt=this.sim+rand(2.2,3);this.resize();this.hudSignature='';this.interface();this.persist();
    }
    /* The player left this zone: whatever was half done there is finished without being drawn. */
    unwatch(a){
      const pace=paceOf[a.id]||1;
      if(a.sit&&a.sit.phase==='down'){const s=a.sit.seat;a.sit.phase='hold';a.x=s.x;a.z=s.z;a.lift=s.height*.75;a.heading=s.heading||0;a.action=a.mind.shown||'sit';}
      else if(a.sit&&a.sit.phase==='up'){const s=a.sit;a.sit=null;a.lift=0;a.x=s.seat.approach.x;a.z=s.seat.approach.z;a.action='idle';s.done?.();}
      if(a.offroad){const o=a.offroad;a.offroad=null;if(o.out){this.gone(a);return;}o.then?.();return;}
      if(['notice','come','wait','talk','joint','with'].includes(a.mind.what)){this.stop(a);a.held=null;this.free(a);return;}
      if(a.mind.what==='arrive'&&a.trip){const dest=a.trip.dest,last=a.path[a.path.length-1];this.stop(a);if(last){a.x=last.x;a.z=last.z;}this.travel(a,dest);return;}
      if(a.trip&&(a.path.length||a.arrive)){
        const leg=a.trip.legs[a.trip.i],goal=leg&&this.legGoal(a,leg);this.stop(a);
        if(goal)a.mind={...a.mind,unseen:true,since:this.sim,from:{x:a.x,z:a.z},to:{x:goal.x,z:goal.z},eta:this.sim+clamp(dist(a,goal)/pace,1,40)};
      }else if(a.path.length)this.stop(a);
      a.look=null;a.speed=0;if(a.action==='walk')a.action='idle';
    }
    bringCompanion(a,how,spot){
      const map=this.map;
      a.zone=this.zone;a.away=false;a.trip=null;a.sit=null;a.lift=0;a.station=null;this.stop(a);a.action='idle';
      a.mind={what:'with',since:this.sim,zone:this.zone,pose:'walk',shown:'walk'};
      const door=how.door&&map.doors.find(d=>d.id===how.door),ex=how.exit&&map.exits.find(x=>x.id===how.exit);
      let p=null;
      if(how.resume){const prev=this.state.people?.[a.id];if(prev&&zoneAlias[prev.zone]===this.zone&&finite(prev))p=Kkul3Paths.nearest(prev,map.canWalk,1.2);}
      if(!p&&door&&dist(door.at,spot)>.35)p=Kkul3Paths.nearest(door.at,map.canWalk,.6);
      if(!p&&ex)p=Kkul3Paths.nearest({x:2*spot.x-ex.stand.x+.3,z:2*spot.z-ex.stand.z},map.canWalk,1.2);
      if(!p)p=this.clearSpot(spot,spot)||Kkul3Paths.nearest({x:spot.x+.62,z:spot.z-.23},map.canWalk,1.2)||spot;
      this.setFeet(a,p);a.heading=this.player.heading;
      // a step behind through a door: they appear a moment after me
      a.hidden=!!door&&!how.initial;a.root.visible=!a.hidden;if(a.hidden)this.after(this.still?.05:.45,()=>{a.hidden=false;},'show');
    }

    /* ---------- saving ---------- */
    persist(){
      if(!this.map)return;
      const p=this.player,state={v:2,zone:this.zone,zoom:this.zoom,player:{x:p.x,z:p.z,heading:p.heading},at:Date.now(),companion:this.companion,
        people:{},met:this.met,metNext:this.metNext};
      if(this.companion)state.companionAt=Date.now();
      if(this.state.from)state.from=this.state.from;
      const j=this.joint;
      if(j&&j.seats?.length&&(j.phase==='hold'||j.phase==='sit')){
        state.seat=this.map.seats.indexOf(j.seats[0]);state.player={x:j.seats[0].x,z:j.seats[0].z,heading:j.seats[0].heading||0};
        if(j.seats[1])state.seatMate=this.map.seats.indexOf(j.seats[1]);
      }else if(j?.kind==='bed'&&j.back)state.player={x:j.back.x,z:j.back.z,heading:p.heading};
      for(const a of Object.values(this.people))if(!a.away&&a.zone)state.people[a.id]={x:a.x,z:a.z,zone:a.zone,where:a.mind.place||'',station:a.station?.id||'',at:Date.now()};
      this.state=state;const serialized=JSON.stringify(state);
      if(serialized!==this.lastSaved){try{localStorage.setItem(storage,serialized);this.lastSaved=serialized;}catch{}}
    }

    /* ---------- camera ---------- */
    resize(){
      if(!this.camera||!this.map)return;
      const w=this.stage.clientWidth,h=this.stage.clientHeight;if(!w||!h)return;
      this.renderer.setSize(w,h,false);
      const aspect=w/h,map=this.map,b=map.bounds;
      let basis;
      if(!map.indoor){
        /* Outside, a little over nine metres across a phone: paths, doors and whoever is near stay readable. */
        basis=9.4*Math.max(1,aspect*.72);
      }else{
        /* Inside, the room fills the stage. A tall phone shows the whole depth and follows the player sideways;
           a wide window shows the whole room. */
        const f=this.frame(map);
        basis=aspect<f.w/f.h?Math.min(Math.max(f.h*aspect,f.core*.9),f.w*1.02):f.h*aspect*1.02;
      }
      const span=basis/this.zoom,half=span/aspect/2;
      this.span=span;this.halfHeight=half;
      this.camera.left=-span/2;this.camera.right=span/2;this.camera.top=half;this.camera.bottom=-half;
      this.camera.updateProjectionMatrix();this.cameraAt();
      overlay.classList.toggle('rv-big',parseFloat(getComputedStyle(document.documentElement).fontSize)>=23||overlay.clientWidth<350);
      overlay.querySelector('[data-rv=zoom-reset]')?.setAttribute('aria-pressed',Math.abs(this.zoom-1)<.012?'true':'false');
      this.sizeFace();
    }
    cameraAt(){
      this.camera.position.copy(this.focus).add(this.cameraOffset);this.camera.lookAt(this.focus);this.camera.updateMatrixWorld();
      /* The shadow box travels with the view in whole metres, so shadows do not swim while walking. */
      const sx=Math.round(this.focus.x),sz=Math.round(this.focus.z);
      if(sx!==this.sunX||sz!==this.sunZ){this.sunX=sx;this.sunZ=sz;this.sun.position.set(sx-7,12,sz+6);this.sun.target.position.set(sx,0,sz);this.sun.target.updateMatrixWorld();}
    }
    /* The camera's own axes on the ground: right, and forward (away from the viewer). */
    /* Each map may ask for its own view angle: a wide room is seen more from the corner, so that its counter,
       seats and door fit a tall phone together. The height of the view and its distance stay the same. */
    aim(map){
      const yaw=Number.isFinite(map.cameraYaw)?map.cameraYaw:Math.atan2(3.7,12),flat=Math.hypot(3.7,12);
      this.cameraOffset.set(Math.sin(yaw)*flat,8.3,Math.cos(yaw)*flat);
    }
    axes(){
      const o=this.cameraOffset,flat=Math.hypot(o.x,o.z),len=Math.hypot(flat,o.y);
      return {rx:o.z/flat,rz:-o.x/flat,fx:-o.x/flat,fz:-o.z/flat,sin:o.y/len,cos:flat/len};
    }
    /* How large a room is on screen, in metres: the box everything in it is drawn in, seen from the camera. */
    frame(map){
      if(map.frame)return map.frame;
      const b=map.bounds,v=map.view||{minX:b.minX-.35,maxX:b.maxX+.35,minZ:b.minZ-.35,maxZ:b.maxZ+.35,maxY:2.6},A=this.axes();
      const cx=(v.minX+v.maxX)/2,cz=(v.minZ+v.maxZ)/2,cy=v.maxY/2;
      let w=0,h=0;
      for(const x of [v.minX,v.maxX])for(const z of [v.minZ,v.maxZ])for(const y of [0,v.maxY]){
        w=Math.max(w,Math.abs((x-cx)*A.rx+(z-cz)*A.rz));
        h=Math.max(h,Math.abs(((x-cx)*A.fx+(z-cz)*A.fz)*A.sin+(y-cy)*A.cos));
      }
      return map.frame={cx,cy,cz,w:2*w,h:2*h,core:(v.maxX-v.minX)*Math.abs(A.rx)};
    }
    /* Where the camera wants to look. Outside: at the player, inside the walkable bounds. Inside a room: the room
       centred, and when the view is smaller than the room it slides with the player and stops at the walls. */
    focusTarget(){
      const map=this.map,b=map.bounds,p=this.player;
      if(!map.indoor)return {x:clamp(p.x,b.minX,b.maxX),z:clamp(p.z,b.minZ,b.maxZ)};
      const f=this.frame(map),A=this.axes(),vw=this.span||f.w,vh=2*(this.halfHeight||f.h/2);
      const px=(p.x-f.cx)*A.rx+(p.z-f.cz)*A.rz,py=((p.x-f.cx)*A.fx+(p.z-f.cz)*A.fz)*A.sin+(.7-f.cy)*A.cos;
      let tx=px;
      const others=Object.values(this.people).filter(a=>!a.away&&a.zone===this.zone&&!a.hidden).map(a=>(a.x-f.cx)*A.rx+(a.z-f.cz)*A.rz);
      if(others.length){
        // the middle of everyone in the room, as long as the player keeps a comfortable margin from the edge
        const lo=Math.min(px,...others),hi=Math.max(px,...others),keep=Math.max(0,vw/2-.9);
        tx=clamp((lo+hi)/2,px-keep,px+keep);
      }
      const ox=f.w>vw?clamp(tx,-(f.w-vw)/2,(f.w-vw)/2):0,oy=f.h>vh?clamp(py,-(f.h-vh)/2,(f.h-vh)/2):0;
      // back from screen metres to a point on the floor plan
      return {x:f.cx+ox*A.rx+(oy/A.sin)*A.fx,z:f.cz+ox*A.rz+(oy/A.sin)*A.fz};
    }
    snapCamera(){const t=this.focusTarget();this.focus.set(t.x,this.map.indoor?this.frame(this.map).cy:.48,t.z);this.cameraAt();}
    /* The portrait canvas is as many device pixels as it is drawn. */
    sizeFace(){
      const c=this.faceCanvas;if(!c||!c.clientWidth)return;
      const px=Math.round(c.clientWidth*Math.min(devicePixelRatio||1,2));
      if(c.width!==px){c.width=px;c.height=px;this.faceAt=0;}
    }
    followFocus(dt){
      if(this.pinLocked||this.pinching)return;
      const t=this.focusTarget(),mix=1-Math.exp(-4.2*dt);
      this.focus.x+=(t.x-this.focus.x)*mix;this.focus.z+=(t.z-this.focus.z)*mix;
    }
    rayAt(x,y){
      const r=this.canvas.getBoundingClientRect();this.ray.setFromCamera({x:2*(x-r.left)/r.width-1,y:1-2*(y-r.top)/r.height},this.camera);return this.ray;
    }
    floor(x,y){return this.rayAt(x,y).ray.intersectPlane(this.ground,new this.T.Vector3());}
    project(x,z,y=0){const v=new this.T.Vector3(x,y,z).project(this.camera),r=this.canvas.getBoundingClientRect();return{x:r.x+(v.x+1)*r.width/2,y:r.y+(1-v.y)*r.height/2};}
    onScreen(p,margin=0){
      const s=this.project(p.x,p.z,.6),r=this.canvas.getBoundingClientRect();
      return s.x>r.left-margin&&s.x<r.right+margin&&s.y>r.top-margin&&s.y<r.bottom+margin;
    }
    /* The world point under the fingers stays under the fingers. The view may be carried to the edge of the map, not past it. */
    zoomAt(value,x,y,anchor=null){
      const old=anchor||this.floor(x,y);this.zoom=clamp(value,ZOOM[0],ZOOM[1]);this.resize();const next=this.floor(x,y);
      if(old&&next){
        const b=this.map.view||this.map.bounds;
        this.focus.x=clamp(this.focus.x+old.x-next.x,b.minX,b.maxX);this.focus.z=clamp(this.focus.z+old.z-next.z,b.minZ,b.maxZ);this.cameraAt();
      }
      this.pinLocked=true;
    }
    /* The buttons only change the size of the view. Where the camera looks stays with whatever it was doing:
       following the player, or resting where two fingers left it. */
    zoomStep(factor){
      this.zoom=clamp(this.zoom*factor,ZOOM[0],ZOOM[1]);this.resize();
      if(!this.pinLocked)this.snapCamera();
      this.persist();
    }
    zoomReset(){this.zoom=1;this.pinLocked=false;this.resize();this.snapCamera();this.persist();}

    /* ---------- walking ---------- */
    runPath(a,destination,arrive,options){
      const route=Kkul3Paths.plan(a,destination,this.zoneMap(a.zone||this.zone).canWalk,options);
      a.lastPath={at:this.sim,to:{x:+destination.x.toFixed(2),z:+destination.z.toFixed(2)},ok:!!route,n:route?route.length:0};
      if(!route){if(a===this.player)this.hint('그쪽은 길이 닿지 않아요.');return false;}
      a.path=route;a.arrive=arrive||null;return true;
    }
    step(a,dt,pace){
      let budget=dt*pace,travel=0;
      while(a.path.length&&budget>0){
        const p=a.path[0],d=dist(a,p);
        if(d>.003){
          const v=Math.min(budget,d);this.turn(a,toward(a,p),dt);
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
    turn(a,to,dt,rate=14){a.heading+=wrap(to-a.heading)*(1-Math.exp(-rate*dt));}
    stop(a){a.path=[];a.arrive=null;a.speed=0;a.offroad=null;}
    hint(text){this.hintLine.textContent=text;this.hintUntil=this.sim+3.2;this.hudSignature='';}
    say(id,text,seconds=4){
      this.speech=id&&text?{id,text,until:this.sim+seconds}:null;if(!this.bubble)return;
      this.bubble.hidden=!this.speech;if(this.speech){this.bubble.firstChild.textContent=names[id]||'';this.bubble.lastChild.textContent=text;}
    }
    /* Shared moments go to the same keepsake book the village uses. The source key keeps them from repeating. */
    keep(action,id,place,title,text,tag){
      const part=[tag,this.world.dayKey,place,id].join('/');
      if(this.logged.has(part))return;this.logged.add(part);
      try{
        const book=window.KkulKeepsakes;
        // the same moment saved earlier today under the older place names counts as kept
        const older=place==='brook'?['cafe','shore'].map(old=>[tag,this.world.dayKey,old,id].join('/')):[];
        if(older.length&&book?.items?.(id).some(i=>older.includes(i.source)))return;
        book?.add({kind:'moment',resident:id,place,title,text,action,from:'together',source:part});
        window.dispatchEvent(new CustomEvent('kkul:brook',{detail:{type:action,id,place,zone:this.zone}}));
      }catch{}
    }
    walkedTogether(travel){
      const id=this.companion,a=id&&this.people[id];
      if(!a||a.away||a.zone!==this.zone||this.joint||this.world.quiet||this.map.indoor)return;
      if(dist(a,this.player)>2.6)return;
      // a walk belongs to the place it was walked in: the count starts again on the other side of the lane
      const place=this.placeAt(this.player);
      if(place!==this.walkedIn){this.walkedIn=place;this.walked=0;}
      this.walked+=travel;
      if(this.walked>=9){this.walked=0;
        this.keep('walk',id,place,place==='square'?'광장 산책':'물가 산책',place==='square'?'마을 길을 나란히 걸었어요.':'물가를 나란히 걸었어요.','brook-walk');}
    }
    walk(p){
      if(this.joint){this.cancelJoint();return;}
      if(this.passage){this.cancelPending();return;}
      this.endSelection();this.stop(this.player);this.pending=null;this.pinLocked=false;
      this.runPath(this.player,p,null,{reach:2.4});this.interface();
    }
    cancelPending(){
      this.stop(this.player);this.pending=null;
      if(this.passage){this.passage=null;this.cancelTimers('pass');this.veil.classList.remove('on');}
      this.interface();
    }

    /* ---------- seats, shared by the player and the residents ---------- */
    seatBusy(seat,except){
      for(const a of [this.player,...Object.values(this.people)])if(a!==except&&!a.away&&a.zone===this.zone&&a.sit?.seat===seat)return true;
      if(this.joint?.seats?.includes(seat)&&!this.joint.actors.includes(except))return true;
      return Object.values(this.people).some(a=>a!==except&&!a.away&&a.zone===this.zone&&a.station&&this.map.stations.includes(a.station)&&a.station.seat!==undefined&&this.map.seats[a.station.seat]===seat);
    }
    mateSeat(seat){return this.map.seats.find(s=>s!==seat&&s.group===seat.group)||null;}
    sitDown(a,seat){a.sit={seat,phase:'down',since:this.sim,from:{x:a.x,z:a.z,lift:a.lift}};a.path=[];a.arrive=null;}
    standUp(a,done){if(!a.sit||a.sit.phase==='up')return;a.sit={...a.sit,phase:'up',since:this.sim,from:{x:a.x,z:a.z,lift:a.lift},done};}
    seatStep(a,dt){
      const s=a.sit;if(!s||s.phase==='hold')return;
      const up=s.phase==='up',raw=clamp((this.sim-s.since)/(this.still?.12:.6),0,1),mix=raw*raw*(3-2*raw),to=up?s.seat.approach:s.seat;
      a.x=s.from.x+(to.x-s.from.x)*mix;a.z=s.from.z+(to.z-s.from.z)*mix;
      a.lift=s.from.lift+((up?0:s.seat.height*.75)-s.from.lift)*mix;
      a.action=up?'rise':'sit';a.speed=0;this.turn(a,s.seat.heading||0,dt);
      if(raw===1){
        if(up){a.sit=null;a.action='idle';a.lift=0;s.done?.();}
        else{s.phase='hold';if(a!==this.player&&a.mind.what==='stay'&&a.mind.shown)a.action=a.mind.shown;}
      }
    }

    /* ---------- things the player does: sitting, tea, the bed, looking, picking ---------- */
    partner(id){
      const a=this.people[id||this.companion||this.tempCompanion];
      return a&&!a.away&&a.zone===this.zone&&!a.hidden?a:null;
    }
    nearestSeat(from,need=1){
      let best=null,gap=Infinity;
      for(const s of this.map.seats){
        if(this.seatBusy(s,this.player))continue;
        if(need>1){const m=this.mateSeat(s);if(!m||this.seatBusy(m,this.player))continue;}
        const d=dist(s,from);if(d<gap){gap=d;best=s;}
      }
      return best;
    }
    /* Sit on a seat (the pressed one or the nearest free one). Whoever walks with me, or the resident asked, takes the seat beside it. */
    sit(index=-1,withId=null,kind='sit',object=null){
      if(this.joint){this.cancelJoint();return false;}
      const map=this.map;if(!map.seats.length)return false;
      const friend=this.partner(withId);
      let seat=map.seats[index]||null,mate=null;
      if(friend?.sit&&friend.sit.phase!=='up'){
        // the resident already sits: I take the place beside them
        mate=friend.sit.seat;const mine=this.mateSeat(mate);
        if(!seat||seat===mate)seat=mine&&!this.seatBusy(mine,this.player)?mine:null;
        if(seat!==mine)mate=null;
      }
      if(seat&&this.seatBusy(seat,this.player)){
        const other=this.mateSeat(seat);
        if(other&&!this.seatBusy(other,this.player))seat=other;else{this.hint('그 자리는 주인이 있어요.');return false;}
      }
      if(!seat)seat=this.nearestSeat(this.player,friend?2:1)||this.nearestSeat(this.player,1);
      if(!seat){this.hint('지금은 빈자리가 없어요.');return false;}
      this.endSelection();this.stop(this.player);this.pending=null;this.pinLocked=false;
      const j={kind,phase:'approach',since:this.sim,actors:[this.player],seats:[seat],object:object?.id||null,place:this.placeAt(seat)};
      if(friend&&!mate){const m=this.mateSeat(seat);if(m&&!this.seatBusy(m,friend))mate=m;}
      if(friend&&mate){j.actors.push(friend);j.seats.push(mate);j.with=friend.id;}
      this.joint=j;
      for(let i=0;i<j.actors.length;i++){
        const a=j.actors[i];
        if(a.sit?.seat===j.seats[i])continue;
        this.release(a,'joint');this.stop(a);
        if(a!==this.player)a.mind={what:'joint',since:this.sim,zone:this.zone,pose:'sit',shown:'sit',why:'같이 앉기'};
        if(!this.runPath(a,j.seats[i].approach)){this.cancelJoint();this.hint('그 자리까지는 길이 닿지 않아요.');return false;}
      }
      this.interface();return true;
    }
    /* A resident who accepted something leaves what they were doing without a jump. */
    release(a,why){
      if(a===this.player)return;
      if(this.encounter?.id===a.id)this.endEncounter();
      a.trip=null;a.station=null;a.look=null;
      if(a.sit&&why!=='joint')this.standUp(a);
    }
    jointTick(){
      const j=this.joint;if(!j)return;
      if(j.kind==='sit'||j.kind==='tea'&&j.seats?.length){
        if(j.phase==='approach'&&j.actors.every((a,i)=>!a.path.length||a.sit?.seat===j.seats[i])){
          j.phase='sit';j.since=this.sim;
          j.actors.forEach((a,i)=>{if(a.sit?.seat!==j.seats[i])this.sitDown(a,j.seats[i]);});
        }else if(j.phase==='sit'&&j.actors.every(a=>a.sit?.phase==='hold')){
          j.phase='hold';j.since=this.sim;
          if(j.with){
            this.sharedSeat={id:j.with,zone:this.zone};
            const inside=this.map.indoor;
            if(j.kind==='tea')this.keep('tea',j.with,j.place,'같이 마신 차','찻잔을 사이에 두고 앉아 있었어요.','brook-tea');
            else this.keep('sit',j.with,j.place,inside?'창가의 두 자리':'바깥의 두 자리','잠깐 나란히 앉아 있었어요.','brook-seat');
          }
          if(j.kind==='tea')this.sipping(j);
          this.persist();this.interface();
        }else if(j.phase==='rise'&&(j.rising||j.actors).every(a=>!a.sit)){
          this.joint=null;this.repath=0;this.busyAt=this.sim;this.persist();this.interface();
        }
        return;
      }
      if(j.kind==='bed'){
        const p=this.player,raw=clamp((this.sim-j.since)/(this.still?.12:.7),0,1),mix=raw*raw*(3-2*raw);
        if(j.phase==='sit'||j.phase==='rise'){
          const down=j.phase==='sit',from=down?j.back:j.lie,to=down?j.lie:j.back;
          p.x=from.x+(to.x-from.x)*mix;p.z=from.z+(to.z-from.z)*mix;p.lift=(down?mix:1-mix)*j.lie.height;p.speed=0;
          p.action=down?(raw>.45?'sleep':'sit'):(raw<.5?'sit':'idle');this.turn(p,down?j.lie.heading:j.back.heading,.016,6);
          // laid back in the second half of going down, upright again in the first half of getting up
          const k=down?clamp((raw-.45)/.55,0,1):clamp(1-raw/.5,0,1);this.lying=k*k*(3-2*k);
          if(raw===1){
            if(down){j.phase='hold';p.action='sleep';p.heading=j.lie.heading;this.lying=1;}
            else{this.joint=null;p.action='idle';p.lift=0;this.busyAt=this.sim;this.lying=0;}
            this.persist();this.interface();
          }
        }
      }
    }
    /* A few sips, each one a gesture; in between the cup simply rests. */
    sipping(j){
      const sip=n=>{
        if(this.joint!==j||j.phase!=='hold')return;
        for(const a of j.actors){const seated=!!a.sit;
          if(this.acts(a.id).includes('sip')&&seated)a.action='sip';else this.gestureNow(a,'sip');}
        // The cup is finished after a few sips: at the cart I simply stand free again, at a table we stay seated.
        if(n<last)this.after(rand(5.5,8),()=>sip(n+1),'joint');
        else this.after(3.5,()=>{
          if(this.joint!==j||j.phase!=='hold')return;
          j.done=true;
          if(j.seats?.length){for(const a of j.actors)if(a.action==='sip')a.action='sit';}
          else this.cancelJoint();
          this.hint('잔을 비웠어요.');this.hudSignature='';this.interface();
        },'joint');
      };
      const last=j.seats?.length?5:2;
      this.after(.5,()=>sip(0),'joint');
    }
    cancelJoint(){
      const j=this.joint;if(!j)return false;
      if(this.chat?.seated)this.clearChat();
      this.cancelTimers('joint');this.pending=null;
      if(j.phase==='rise')return true;
      if(j.kind==='bed'){
        if(j.phase==='approach'){this.stop(this.player);this.joint=null;}
        else{j.lie={...j.lie,x:this.player.x,z:this.player.z,height:this.player.lift};j.phase='rise';j.since=this.sim;}
        this.interface();return true;
      }
      if(j.seats?.length){
        j.rising=[];
        for(const a of j.actors){
          const own=a!==this.player&&a.station&&a.mind.what==='stay';// was sitting there before I joined: stays seated
          if(!own)this.stop(a);
          if(a.sit&&!own){j.rising.push(a);this.standUp(a,()=>{if(a!==this.player)this.free(a);});}
          else if(a!==this.player&&!a.sit)this.free(a);
          if(a.action==='sip')a.action=own?a.mind.shown:'sit';
        }
        if(j.rising.length){j.phase='rise';j.since=this.sim;}else{this.joint=null;this.busyAt=this.sim;}
        this.interface();return true;
      }
      // standing things (a look, a cup at the cart): they simply end where everyone stands
      for(const a of j.actors){this.stop(a);if(a!==this.player)this.free(a);if(['look','sip','read','tend'].includes(a.action))a.action='idle';a.look=null;}
      this.joint=null;this.busyAt=this.sim;this.interface();return true;
    }
    /* Pressing an object walks there first, then does it. Pressing it again, or the ground, ends it from where you are. */
    use(id){
      const o=this.map.objects.find(x=>x.id===id);if(!o)return;
      if(this.joint){this.cancelJoint();return;}
      if(this.pending?.kind==='object'&&this.pending.id===id){this.cancelPending();return;}
      if(this.passage)this.cancelPending();
      if(o.action==='sit'&&this.map.seats[o.seat]){this.sit(o.seat);return;}
      if(o.action==='tea'&&this.map.seats[o.seat]&&!this.world.quiet){this.sit(o.seat,null,'tea',o);return;}
      this.endSelection();this.stop(this.player);this.pinLocked=false;this.pending={kind:'object',id};
      const stand=this.standAt(o),p=this.player;
      const there=()=>{
        if(this.pending?.kind!=='object'||this.pending.id!==id)return;
        this.pending=null;p.heading=Number.isFinite(stand.heading)?stand.heading:toward(p,o.at);this.perform(o);this.interface();
      };
      if(dist(p,stand)<.12)there();
      else if(!this.runPath(p,stand,there,{reach:1.4}))this.pending=null;
      this.interface();
    }
    perform(o){
      const p=this.player,friend=this.partner();
      switch(o.action){
        case 'sleep':{
          const lie=o.lie||{x:o.at.x,z:o.at.z+.28,heading:0,height:.47};
          this.joint={kind:'bed',phase:'sit',since:this.sim,actors:[p],object:o.id,back:{x:p.x,z:p.z,heading:p.heading},
            lie:{x:lie.x,z:lie.z,heading:Number.isFinite(lie.heading)?lie.heading:Number.isFinite(o.heading)?o.heading:p.heading+Math.PI,height:Number.isFinite(lie.height)?lie.height:Number.isFinite(o.height)?o.height:.42}};
          break;}
        case 'light':{
          const look=this.homeLook(),on=(look?.lamp||(this.lampOff?'off':'on'))!=='off';
          this.lampOff=on;try{config.setHome?.({lamp:on?'off':'on'});}catch{}
          this.gestureNow(p,'point');this.applyHome();this.hint(on?'스탠드를 껐어요.':'스탠드를 켰어요.');break;}
        case 'wardrobe':this.leaveFor('openWardrobe','옷장은 집 화면에서 열 수 있어요.');break;
        case 'mail':this.leaveFor('openMail','우체통은 집 화면에서 열 수 있어요.');break;
        case 'board':
          if(typeof config.openBoard==='function')this.leaveFor('openBoard','');
          else this.lookAt(o,friend);
          break;
        case 'pick':{
          this.gestureNow(p,'pick');
          let got=null;try{got=window.KkulVillage?.collect?.(o.item||o.id,{place:this.placeAt(p),resident:friend?.id,source:o.id});}catch{}
          this.hint(got?.ok?josa(o.label||'작은 것','을','를')+' 하나 주웠어요.':got?.already?'오늘은 여기서 이미 하나 챙겼어요.':'');
          if(got?.ok&&o.mesh)o.mesh.visible=false;break;}
        case 'tea':{
          if(this.world.quiet){this.hint('찻물은 내일 다시 올린대요.');break;}
          const j={kind:'tea',phase:'hold',since:this.sim,actors:[p],object:o.id,place:this.placeAt(p)};
          if(friend){
            const spot=this.clearSpot(friend,p)||friend;this.release(friend,'tea');this.stop(friend);
            friend.mind={what:'joint',since:this.sim,zone:this.zone,pose:'sip',shown:this.shownPose(friend,'sip'),why:'같이 차 마시기'};
            this.runPath(friend,spot,()=>{friend.heading=toward(friend,o.at);});j.actors.push(friend);j.with=friend.id;
            this.keep('tea',friend.id,j.place,'같이 마신 차','따뜻한 잔을 하나씩 들었어요.','brook-tea');
          }
          // whoever tends the pot here pours it
          const host=Object.values(this.people).find(a=>a!==friend&&!a.away&&a.zone===this.zone&&a.mind.what==='stay'&&a.mind.pose==='tend'&&dist(a,o.at)<2.2);
          if(host){this.gestureNow(host,'point');host.look={target:p};host.lookUntil=this.sim+2.2;this.hint(josa(names[host.id],'이','가')+' 한 잔 따라 줬어요.');}
          this.joint=j;this.sipping(j);break;}
        case 'wash':this.gestureNow(p,'pick');this.hint('손을 씻었어요.');break;
        default:this.lookAt(o,friend);
      }
    }
    /* Where to stand at a thing when somebody is already working on that very spot. */
    standAt(o){
      const stand=o.stand||o.at,walk=this.map.canWalk;
      const other=Object.values(this.people).find(a=>!a.away&&a.zone===this.zone&&dist(a,stand)<.62);
      if(!other)return stand;
      let best=null,gap=Infinity;
      for(let i=0;i<12;i++){
        const t=i*Math.PI/6,q={x:other.x+Math.sin(t)*.86,z:other.z+Math.cos(t)*.86};
        if(!walk(q.x,q.z)||this.map.seats.some(s=>dist(s,q)<.45))continue;
        const d=dist(q,this.player)+dist(q,o.at)*.6;if(d<gap){gap=d;best=q;}
      }
      return best?{...best,heading:toward(best,o.at)}:stand;
    }
    lookAt(o,friend){
      const p=this.player,j={kind:'look',phase:'hold',since:this.sim,actors:[p],object:o.id,place:this.placeAt(p)};
      p.action=this.shownPose(p,'look');
      if(friend){
        const spot=this.clearSpot(friend,p)||friend;this.release(friend,'look');this.stop(friend);
        friend.mind={what:'joint',since:this.sim,zone:this.zone,pose:'look',shown:this.shownPose(friend,'look'),why:'같이 구경하기'};
        this.runPath(friend,spot,()=>{friend.heading=toward(friend,o.at);friend.action=this.shownPose(friend,'look');});j.actors.push(friend);j.with=friend.id;
      }
      this.joint=j;
    }
    /* The mailbox, the wardrobe and the board are other screens. The spot is saved first; they bring the village back with at:'last'. */
    leaveFor(hook,sorry){
      if(typeof config[hook]!=='function'){if(sorry)this.hint(sorry);return;}
      this.persist();
      try{config[hook]();}catch(e){console.error('꿀잠마을',hook,e);}
    }
    /* My room is drawn from the saved choices: when one changes the room is built again and everyone keeps their place. */
    applyHome(){
      const look=this.homeLook();if(look)this.lampOff=look.lamp==='off';
      const old=this.scenes.get('home');if(!old)return;
      this.scenes.delete('home');
      const map=this.zoneMap('home');
      if(!map){this.scenes.set('home',old);return;}
      for(const a of Object.values(this.people)){
        if(a.station&&old.stations.includes(a.station))a.station=map.stations.find(s=>s.id===a.station.id)||null;
        if(a.sit&&old.seats.includes(a.sit.seat))a.sit.seat=map.seats[old.seats.indexOf(a.sit.seat)];
      }
      if(this.player.sit&&old.seats.includes(this.player.sit.seat))this.player.sit.seat=map.seats[old.seats.indexOf(this.player.sit.seat)];
      if(this.joint?.seats)this.joint.seats=this.joint.seats.map(s=>old.seats.includes(s)?map.seats[old.seats.indexOf(s)]:s);
      if(this.map===old){this.scene.remove(old.group);this.map=map;this.scene.add(map.group);this.setupLamps();}
      this.discard(old.group);
    }
    setupLamps(){
      const T=this.T,want=this.map.light?.lamps||[];
      for(const l of this.lamps)this.scene.remove(l);
      this.lamps=want.slice().sort((a,b)=>dist(a,this.player)-dist(b,this.player)).slice(0,3).map(p=>{const l=new T.PointLight(0xffc98a,0,6.5,1.7);l.position.set(p.x,Number.isFinite(p.y)?p.y:1.4,p.z);this.scene.add(l);return l;});
      const look=this.homeLook();if(look)this.lampOff=look.lamp==='off';
    }
    rest(){
      if(this.resting)return;this.endSelection();this.pending=null;this.passage=null;this.cancelTimers('joint');this.cancelTimers('pass');
      const lying=this.joint?.kind==='bed';if(!lying)this.joint=null;
      if(this.companion){const mate=this.people[this.companion];this.companion=null;if(mate){this.stop(mate);this.free(mate);}this.shareCompanion();}
      for(const a of [this.player,...Object.values(this.people)]){this.stop(a);if(!a.away&&a.zone===this.zone)a.action='sleep';}
      this.resting=true;this.persist();this.interface();
      this.after(this.still?.15:1.15,()=>{if(this.alive)config.rest();},'rest');
    }

    /* ---------- doors and the paths out ---------- */
    door(id){
      const map=this.map,d=map.doors.find(x=>x.id===id)||map.doors[0];if(!d)return;
      if(this.joint){this.cancelJoint();return;}
      if(this.pending?.kind==='door'&&this.pending.id===d.id){this.cancelPending();return;}
      if(this.passage)this.cancelPending();
      if(!this.zoneMap(d.to)){this.hint('그 문은 아직 잠겨 있어요.');return;}
      this.endSelection();this.stop(this.player);this.pinLocked=false;this.pending={kind:'door',id:d.id};
      const p=this.player;
      const threshold=()=>{
        if(this.pending?.kind!=='door'||this.pending.id!==d.id)return;
        // a short beat on the threshold: one step in, the view closes, the other side opens
        const dir=finite(d.inside)?toward(p,d.inside):p.heading,beat=this.still?.05:.34;
        this.passage={door:d,dir,until:this.sim+beat};this.veil.classList.add('on');
        this.after(beat,()=>{
          if(this.passage?.door!==d)return;
          const other=this.otherSide(d);this.passage=null;this.pending=null;
          this.setupZone(d.to,{door:other?.id});
          this.after(this.still?0:.08,()=>this.veil.classList.remove('on'),'veil');
        },'pass');
      };
      if(dist(p,d.at)<.1)threshold();
      else if(!this.runPath(p,d.at,threshold,{reach:1.2}))this.pending=null;
      this.interface();
    }
    /* A signpost at the edge of the map: the path goes on to the island. */
    exit(id){
      const ex=this.map.exits.find(x=>x.id===id);if(!ex)return;
      if(this.joint){this.cancelJoint();return;}
      if(this.pending?.kind==='exit'&&this.pending.id===id){this.cancelPending();return;}
      if(this.passage)this.cancelPending();
      this.endSelection();this.stop(this.player);this.pinLocked=false;
      const leave=()=>{
        if(this.pending?.kind!=='exit'||this.pending.id!==id||!this.alive||this.resting)return;
        this.pending=null;this.persist();
        if(typeof config.toIsland==='function'&&ex.to)config.toIsland(ex.to);else config.close();
      };
      this.pending={kind:'exit',id};
      if(dist(this.player,ex.stand)<.3)leave();
      else if(!this.runPath(this.player,ex.stand,leave,{reach:1.2}))this.pending=null;
      this.interface();
    }

    /* ---------- residents: where the day puts them ---------- */
    presence(id){
      const context=window.KkulWorldSocial?.context;
      if(typeof context!=='function')return id==='sori'?{place:'cafe-room',activity:'조리대에서 박하차를 우려요',work:'cafe-tea'}:{place:'brook',activity:'물결을 보고 있어요',work:''};
      let ctx=null;try{ctx=context.call(window.KkulWorldSocial,id);}catch{}
      const place=ctx?.placeId;this.seen2d[id]=place||null;
      if(!places3d.includes(place))return null;
      return {place,activity:String(ctx.activity||''),work:ctx.work||'',mood:ctx.emotion||'',partner:ctx.partner||''};
    }
    /* Stations a schedule place offers. The tea house and its riverside are one place in the schedule: what the
       resident is doing (and the rain) decides between the counter inside and the bank outside. */
    stationsFor(place){
      const out=[],add=(zone,want)=>{const map=this.zoneMap(zone);if(map)for(const st of map.stations)if(st.place===want)out.push({zone,st});};
      if(place==='brook'){add('village','brook');add('cafe-room','cafe-room');}
      else if(place==='square')add('village','square');
      else add(place,place);
      return out;
    }
    taken(st,except){return Object.values(this.people).some(a=>a!==except&&!a.away&&(a.station===st||a.trip?.dest?.station===st));}
    pickStation(a,pres,first){
      const options=this.stationsFor(pres.place);if(!options.length)return null;
      const wet=['비','눈'].includes(this.world.weather),text=pres.activity;
      let best=null,top=-Infinity;
      for(const o of options){
        const st=o.st,tags=String(st.tags||'').split(/\s+/).filter(Boolean);
        // a word of the schedule found in a station's tags; a single syllable (물, 차) counts for little
        let score=tags.reduce((n,t)=>n+(text.includes(t)?(t.length>1?3:1):0),0)+Math.random()*(first?1:2.4);
        if(st.id===a.lastStation)score-=first?0:3.5;
        if(this.taken(st,a))score-=100;
        if(st.seat!==undefined&&o.zone===this.zone&&this.map.seats[st.seat]&&this.seatBusy(this.map.seats[st.seat],a))score-=100;
        if(pres.place==='brook'&&wet&&o.zone==='village')score-=6;
        if(pres.work==='cafe-tea'&&st.pose==='tend'&&o.zone==='cafe-room')score+=4;// whoever keeps the tea house is mostly at the counter
        if(!first&&a.zone&&o.zone!==a.zone)score-=2.5;// stay on this side of the door unless the other side fits much better
        if(score>top){top=score;best=o;}
      }
      return top>-50?best:null;
    }
    /* First placement when the scene opens: everyone is already somewhere, in the middle of something. */
    place(a){
      a.pres=this.presence(a.id);a.trip=null;a.sit=null;a.lift=0;a.station=null;this.stop(a);a.action='idle';
      if(a.id===this.companion)return;
      const pres=a.pres;
      if(!pres||this.world.quiet){a.away=true;a.zone=null;a.mind={what:'away',since:this.sim,why:this.seen2d[a.id]||''};return;}
      const prev=this.state.people?.[a.id];
      let pick=null;
      if(prev&&Date.now()-(prev.at||0)<10*60000&&prev.where===pres.place&&prev.station){
        const zone=zoneAlias[prev.zone],st=zone&&this.zoneMap(zone)?.stations.find(s=>s.id===prev.station);
        if(st&&!this.taken(st,a))pick={zone,st};
      }
      pick=pick||this.pickStation(a,pres,true);
      if(!pick){a.away=true;a.zone=null;a.mind={what:'away',since:this.sim,why:'no station'};return;}
      a.away=false;a.zone=pick.zone;this.beginStay(a,pick.st,true);
      a.mind.until=this.sim+rand(8,34);
    }
    /* A zone was entered: whoever is in it stands (or sits) where their intent says. */
    settle(a,initial){
      a.root.visible=!a.away&&a.zone===this.zone;
      if(!a.root.visible)return;
      const st=a.station,map=this.map;
      if(a.mind.what==='stay'&&st){
        const seat=st.seat!==undefined?map.seats[st.seat]:null;
        if(seat){this.setFeet(a,seat);a.heading=seat.heading||0;a.lift=seat.height*.75;a.sit={seat,phase:'hold',since:-9,from:{x:seat.approach.x,z:seat.approach.z,lift:0}};}
        else{this.setFeet(a,Kkul3Paths.nearest(st,map.canWalk,1.2)||st);a.sit=null;a.lift=0;if(Number.isFinite(st.heading))a.heading=st.heading;}
        a.action=a.mind.shown;return;
      }
      // somewhere along a walk nobody was watching: put them on the way and let them finish it in view
      if(a.trip&&a.mind.unseen&&a.mind.from&&a.mind.to){
        const f=clamp(1-(a.mind.eta-this.sim)/Math.max(.1,a.mind.eta-a.mind.since),0,1);
        const p={x:a.mind.from.x+(a.mind.to.x-a.mind.from.x)*f,z:a.mind.from.z+(a.mind.to.z-a.mind.from.z)*f};
        this.setFeet(a,Kkul3Paths.nearest(p,map.canWalk,2.4)||a.mind.to);a.mind.unseen=false;this.runLeg(a);
      }
    }
    record(a,what,more){a.mind={what,since:this.sim,zone:a.zone,place:a.pres?.place||'',why:a.pres?.activity||'',path:a.lastPath,...more};}
    beginStay(a,st,instant){
      const map=this.zoneMap(a.zone),seat=st.seat!==undefined?map.seats[st.seat]:null,len=stayLength[st.pose]||stayLength.stand;
      a.station=st;a.lastStation=st.id;a.trip=null;
      const shown=this.shownPose(a,st.pose,!!seat);
      this.record(a,'stay',{place:st.place,station:st.id,until:this.sim+rand(len[0],len[1]),pose:st.pose,shown,next:null});
      if(a.zone!==this.zone||instant){
        if(seat){a.x=seat.x;a.z=seat.z;a.heading=seat.heading||0;a.lift=seat.height*.75;a.sit={seat,phase:'hold',since:-9,from:{x:seat.approach.x,z:seat.approach.z,lift:0}};}
        else{a.x=st.x;a.z=st.z;a.lift=0;a.sit=null;if(Number.isFinite(st.heading))a.heading=st.heading;}
        a.action=shown;return;
      }
      if(seat)this.sitDown(a,seat);else a.action=shown;
    }
    /* The schedule is asked again: stay, move on to the next thing here, walk to another part, or leave. */
    think(a){
      const m=a.mind,pres=a.pres;
      if(m.what==='away'){
        if(pres&&!this.world.quiet)this.comeIn(a,pres);
        return;
      }
      if(!pres||this.world.quiet){
        if(m.what!=='leave')this.leave(a);
        return;
      }
      if(m.what==='stay'){
        const moved=pres.place!==m.place&&!(a.station&&this.stationsFor(pres.place).some(o=>o.st===a.station));
        if(!m.next&&this.sim-m.since>2){const n=this.pickStation(a,pres,moved);m.next=n?{zone:n.zone,station:n.st.id}:null;m.pick=n;}
        if(moved||this.sim>=m.until){
          const n=moved?this.pickStation(a,pres,true):m.pick||this.pickStation(a,pres,false);
          if(!n){m.until=this.sim+rand(8,14);m.note='갈 곳이 없어 조금 더 머물러요';return;}
          this.depart(a,n);
        }
        return;
      }
      if(m.what==='free'){
        const n=this.pickStation(a,pres,true);
        if(n)this.depart(a,n);else this.record(a,'stay',{until:this.sim+rand(8,14),pose:'look',shown:this.shownPose(a,'look'),station:'',note:'갈 곳이 없어 서 있어요'});
      }
    }
    /* Stand up if seated, then set out. */
    depart(a,target){
      const go=()=>this.travel(a,{zone:target.zone,station:target.st});
      const from=a.station;a.station=null;
      if(a.sit&&a.zone===this.zone){this.record(a,'go',{place:target.st.place,station:target.st.id,pose:'rise',shown:'rise',fromStation:from?.id});this.standUp(a,go);}
      else{if(a.sit){a.sit=null;a.lift=0;}go();}
    }
    free(a){
      if(a.away)return;
      a.station=null;a.trip=null;a.look=null;
      this.record(a,'free',{pose:'stand',shown:'idle'});
    }
    travel(a,dest){
      const chain=this.doorChain(a.zone,dest.zone);
      if(!chain){this.record(a,'stay',{until:this.sim+rand(8,14),pose:'look',shown:this.shownPose(a,'look'),station:'',note:'그쪽으로 가는 문이 없어요'});return;}
      const legs=chain.map(c=>({kind:'door',door:c.door}));
      if(dest.station)legs.push({kind:'station',station:dest.station});else legs.push({kind:'exit',exit:dest.exit});
      a.trip={legs,i:0,dest};
      this.runLeg(a);
    }
    legGoal(a,leg){
      if(leg.kind==='door')return leg.door.at;
      if(leg.kind==='exit')return leg.exit.stand;
      const seat=leg.station.seat!==undefined?this.zoneMap(a.zone)?.seats[leg.station.seat]:null;
      return seat?seat.approach:leg.station;
    }
    runLeg(a){
      const trip=a.trip,leg=trip?.legs[trip.i];if(!leg){this.free(a);return;}
      const goal=this.legGoal(a,leg),pace=paceOf[a.id]||1,st=trip.dest.station;
      const what=trip.dest.exit?'leave':leg.kind==='door'?'door':'go';
      const more={place:st?st.place:'',station:st?st.id:'',exit:trip.dest.exit?.id,door:leg.kind==='door'?leg.door.id:undefined,pose:'walk',shown:'walk',to:{x:goal.x,z:goal.z},from:{x:a.x,z:a.z}};
      if(a.zone===this.zone){
        const ok=this.runPath(a,goal,()=>this.legDone(a),{reach:1.2});
        this.record(a,what,{...more,eta:this.sim+dist(a,goal)/pace});
        if(!ok)this.blocked(a);
      }else this.record(a,what,{...more,unseen:true,eta:this.sim+clamp(dist(a,goal)/pace,1.5,40)});
    }
    /* No way there. Try another station of the same place; if none works, wait and look around, then ask again. */
    blocked(a){
      const trip=a.trip;a.trip=null;
      a.tries=(a.tries||0)+1;
      if(a.tries<=3&&a.pres&&trip?.dest.station){
        a.lastStation=trip.dest.station.id;
        const n=this.pickStation(a,a.pres,false);
        if(n&&n.st!==trip.dest.station){this.travel(a,{zone:n.zone,station:n.st});return;}
      }
      a.tries=0;
      this.record(a,'stay',{until:this.sim+rand(7,11),pose:'look',shown:this.shownPose(a,'look'),station:'',note:'길이 막혀 잠깐 둘러봐요'});
      a.action=a.mind.shown;
    }
    legDone(a){
      const trip=a.trip,leg=trip?.legs[trip.i];if(!leg)return;
      a.tries=0;
      if(leg.kind==='station'){this.beginStay(a,leg.station);return;}
      if(leg.kind==='exit'){
        // past the sign the path leaves the map: keep walking until out of sight
        const ex=leg.exit,dir=toward(ex.arrive,ex.stand);
        if(a.zone===this.zone){a.offroad={dir,left:9,out:true};a.mind.shown='walk';}
        else this.gone(a);
        return;
      }
      const door=leg.door,other=this.otherSide(door);
      const through=()=>{
        if(a.trip!==trip)return;
        const wasSeen=a.zone===this.zone;
        a.zone=door.to;trip.i++;
        const spot=other?.arrive||this.zoneMap(door.to)?.spawn||{x:0,z:0};
        if(a.zone===this.zone){
          // coming out of a door in view: from the threshold to the step in front of it
          const sill=other&&finite(other.inside)?other.inside:other?.at||spot;
          this.setFeet(a,sill);a.heading=Number.isFinite(spot.heading)?spot.heading:toward(sill,spot);a.root.visible=true;a.hidden=false;
          a.path=[{x:spot.x,z:spot.z}];a.arrive=()=>this.runLeg(a);
          this.record(a,'door',{door:other?.id,pose:'walk',shown:'walk',note:'문으로 들어와요'});
        }else{a.x=spot.x;a.z=spot.z;a.root.visible=false;if(wasSeen)this.interface();this.runLeg(a);}
      };
      if(a.zone===this.zone&&!this.still){
        const dir=finite(door.inside)?toward(a,door.inside):a.heading;
        a.offroad={dir,left:.42,then:through};
      }else through();
    }
    gone(a){
      a.away=true;a.zone=null;a.root.visible=false;a.trip=null;a.station=null;a.offroad=null;this.stop(a);a.action='idle';
      a.mind={what:'away',since:this.sim,why:this.seen2d[a.id]||''};
      if(this.companion===a.id){this.companion=null;this.shareCompanion();}
      this.persist();this.hudSignature='';
    }
    exitFor(place2d,near){
      const village=this.zoneMap('village'),exits=village?.exits||[];if(!exits.length)return null;
      const base=String(place2d||'').split(':')[0];
      let ex=exits.find(x=>x.to?.place===base)||exits.find(x=>x.id===wayOut[base==='house'?'homes':base]);
      if(!ex&&near){let gap=Infinity;for(const x of exits){const d=dist(x.stand,near);if(d<gap){gap=d;ex=x;}}}
      return ex||exits[0];
    }
    /* The schedule sends them somewhere outside this stretch (or home for the night): out through a path, on foot. */
    leave(a){
      const village=this.zoneMap('village');
      const near=a.zone==='village'?a:village?.doors.find(d=>d.to===a.zone)?.at||a;
      const ex=this.exitFor(this.seen2d[a.id],near);
      if(this.encounter?.id===a.id)this.endEncounter();
      if(!ex){this.gone(a);return;}
      const go=()=>this.travel(a,{zone:'village',exit:ex});
      a.station=null;
      if(a.sit&&a.zone===this.zone){this.record(a,'leave',{exit:ex.id,pose:'rise',shown:'rise'});this.standUp(a,go);}
      else{if(a.sit){a.sit=null;a.lift=0;}go();}
    }
    /* The schedule brings them here: in through the path that leads from where they were. */
    comeIn(a,pres){
      const pick=this.pickStation(a,pres,true),village=this.zoneMap('village');
      if(!pick||!village){return;}
      const target=pick.zone==='village'?pick.st:village.doors.find(d=>d.to===pick.zone)?.at||pick.st;
      const ex=this.exitFor(a.came||'',target);
      a.away=false;a.zone='village';a.sit=null;a.lift=0;a.action='idle';
      if(!ex){a.x=target.x;a.z=target.z;this.travel(a,{zone:pick.zone,station:pick.st});a.root.visible=a.zone===this.zone;return;}
      if(this.zone==='village'){
        // start beyond the sign, out of sight, and walk in along the path
        const dir=toward(ex.arrive,ex.stand);let far=3;
        while(far<10&&this.onScreen({x:ex.stand.x+Math.sin(dir)*far,z:ex.stand.z+Math.cos(dir)*far},30))far+=1;
        this.setFeet(a,{x:ex.stand.x+Math.sin(dir)*far,z:ex.stand.z+Math.cos(dir)*far});a.heading=dir+Math.PI;a.root.visible=true;a.hidden=false;
        a.trip={legs:[],i:0,dest:{zone:pick.zone,station:pick.st}};
        a.path=[{x:ex.stand.x,z:ex.stand.z},{x:ex.arrive.x,z:ex.arrive.z}];
        a.arrive=()=>this.travel(a,{zone:pick.zone,station:pick.st});
        this.record(a,'arrive',{place:pick.st.place,station:pick.st.id,exit:ex.id,pose:'walk',shown:'walk'});
      }else{
        a.x=ex.arrive.x;a.z=ex.arrive.z;a.root.visible=false;
        this.travel(a,{zone:pick.zone,station:pick.st});
      }
      this.hudSignature='';
    }
    /* Legs nobody sees only take time. */
    unseen(a){
      const m=a.mind;if(!m.unseen||this.sim<m.eta)return;
      const trip=a.trip,leg=trip?.legs[trip.i];if(!leg){this.free(a);return;}
      const goal=this.legGoal(a,leg);a.x=goal.x;a.z=goal.z;
      this.legDone(a);
    }
    /* What a resident's own head does while staying: mostly the work in front of them, now and then whoever is near. */
    glance(a,dt){
      if(a.lookUntil&&this.sim<a.lookUntil)return;
      if(a.look){a.look=null;a.lookNext=this.sim+rand(6,13);return;}
      if(this.sim<(a.lookNext||0))return;
      const others=[...Object.values(this.people),this.player].filter(o=>o!==a&&!o.away&&o.zone===this.zone&&o.root.visible&&dist(o,a)<5.2);
      a.lookNext=this.sim+rand(6,13);
      // a small thing of their own now and then: a stretch, a yawn, a nod at the work
      if(this.sim>(a.fidgetNext||0)){
        a.fidgetNext=this.sim+rand(14,26);
        const own=a.sit?['nod','yawn']:a.id==='tori'?['stretch','cheer','nod']:['nod','stretch','yawn'];
        if(a.fidgetNext-this.sim<20||!others.length){this.gestureNow(a,own[Math.floor(Math.random()*own.length)]);return;}
      }
      if(!others.length)return;
      const o=others[Math.floor(Math.random()*others.length)];
      a.look={target:o};a.lookUntil=this.sim+rand(1.2,2.4);
    }
    lookStep(a){
      const l=a.look;if(!l)return null;
      const t=l.target||l;if(!finite(t))return null;
      const yaw=wrap(toward(a,t)-a.heading);
      return {yaw:clamp(yaw,-1.15,1.15),pitch:0};
    }

    /* ---------- noticing the player ---------- */
    busyPlayer(){return !!(this.resting||this.pending||this.selected||this.joint||this.chat||this.passage);}
    /* Can they see each other? Grass, trees, benches and carts hide nobody; a house between the two does. */
    sight(a,b){
      if(this.map.indoor)return true;
      if(this.houses===undefined){
        let plan=null;try{plan=Kkul3Scenery.layout?.();}catch{}
        this.houses=[];
        if(plan?.cafe)this.houses.push({x:(plan.cafe.minX+plan.cafe.maxX)/2,z:(plan.cafe.minZ+plan.cafe.maxZ)/2,yaw:0,hx:(plan.cafe.maxX-plan.cafe.minX)/2,hz:(plan.cafe.maxZ-plan.cafe.minZ)/2});
        if(plan?.home&&Number.isFinite(plan.home.halfX))this.houses.push({x:plan.home.x,z:plan.home.z,yaw:plan.home.yaw||0,hx:plan.home.halfX,hz:plan.home.halfZ});
      }
      const n=Math.max(2,Math.ceil(dist(a,b)/.3));
      for(const h of this.houses){
        const c=Math.cos(h.yaw),s=Math.sin(h.yaw);
        for(let i=1;i<n;i++){
          const dx=a.x+(b.x-a.x)*i/n-h.x,dz=a.z+(b.z-a.z)*i/n-h.z;
          if(Math.abs(dx*c-dz*s)<h.hx&&Math.abs(dx*s+dz*c)<h.hz)return false;
        }
      }
      return true;
    }
    aware(){
      const s=window.KkulRhythm?.settings?.awareness||{},ap=window.KkulRhythm?.settings?.approach||{};
      return {enter:(s.enter||100)/PX,exit:(s.exit||130)/PX,away:(s.awayMs||6500)/1000,afterBusy:(s.afterBusyMs||2600)/1000,min:(s.minApproach||42)/PX,
        look:(s.lookMs||[800,1500]).map(v=>v/1000),waitWave:(ap.waitMs?.wave||4800)/1000,waitTalk:(ap.waitMs?.talk||8200)/1000,
        walkAway:(ap.walkAwayPx||40)/PX,steps:ap.followSteps??2};
    }
    /* One decision per meeting, made by the village rules. Busy time is not a meeting and uses nothing up. */
    consider(a,d){
      const A=this.aware(),L=this.latch[a.id]||(this.latch[a.id]={near:false,left:0,n:0});
      if(L.near){
        if(d>=A.exit){if(!L.left)L.left=this.sim;else if(this.sim-L.left>=A.away){L.near=false;L.left=0;}}
        else L.left=0;
        return;
      }
      if(d>A.enter){L.why='far';return;}
      if(this.sim<this.settleAt){L.why='settling';return;}
      if(!this.sight(a,this.player)){L.why='no sight';return;}
      if(this.world.quiet||this.busyPlayer()||this.speech){this.busyAt=this.sim;L.why='player busy';return;}
      if(this.sim<this.busyAt+A.afterBusy||this.encounter){L.why='just after busy';return;}
      if(!['stay','go','free'].includes(a.mind.what)||a.offroad){L.why='resident busy';return;}
      L.near=true;L.left=0;L.n++;L.why='asked';
      const seated=!!a.sit,working=a.mind.what==='stay'&&(a.mind.pose==='tend'||a.pres?.work);
      const meet=this.decide(a,d,!seated&&!working,L.n);
      if(!meet||meet.mode==='keep'){this.greeting={id:a.id,at:this.sim,mode:meet?'keep':'none',line:''};return;}
      const lookFor=clamp(A.look[0]*.55+d*PX*.009,A.look[0]*.5,A.look[1])+Math.random()*.15;
      this.encounter={id:a.id,mode:meet.mode,line:meet.line,phase:'look',since:this.sim,next:this.sim+(meet.mode==='look'?rand(1.3,2.1):lookFor),
        deadline:this.sim+18,steps:0,resume:{mind:a.mind,trip:a.trip,station:a.station,hadPath:a.path.length>0},seated,working};
      this.greeting={id:a.id,at:this.sim,mode:meet.mode,line:meet.line||''};
      // first the head turns; a walker stops to look
      if(a.path.length&&meet.mode!=='look'){this.stop(a);}
      a.look={target:this.player};a.lookUntil=this.sim+30;
      a.mind={...a.mind,what:'notice',since:this.sim,mode:meet.mode,pose:'look',shown:a.sit?a.action:a.path.length?'walk':a.action};
    }
    decide(a,d,canApproach,n){
      const w=this.world,spec={place:this.placeAt(a),scene:'village3d',residentId:a.id,zone:this.zone,encounter:this.zone+'/'+a.id+'/'+n,distance:d,gap:d*PX,canApproach,
        weather:w.weather,hour:w.hour,slot:w.slot,season:w.season,quiet:w.quiet,playerBusy:false,outdoors:!this.map.indoor,reduced:this.still,name:avatarName(),now:Date.now()};
      const rhythm=window.KkulRhythm;let out;
      if(typeof rhythm?.meet==='function'){try{out=rhythm.meet(a.id,spec);}catch{out=null;}}
      else out=this.localMeet(a,spec);
      if(!out)return null;
      if(typeof out==='string')return {mode:'wave',line:out};
      if(out.ok===false||out.mode==='pass')return null;
      const mode={keep:'keep',look:'look',glance:'look',wave:'wave',call:'call',approach:'approach',follow:'follow'}[out.mode]||'wave';
      let line=String(out.line||out.text||out.say||'').slice(0,120);
      if(!canApproach&&(mode==='approach'||mode==='call'||mode==='follow'))return {mode:'wave',line};
      return {mode,line};
    }
    localMeet(a,spec){
      const style=meetStyle[a.id],now=spec.now,record=this.met[a.id]||{at:0,next:0};
      if(now<this.metNext||now<record.next)return null;
      const [pass,glance,wave]=meetChance[style],roll=Math.random();
      const mode=roll<pass?'keep':roll<glance?'look':roll<wave||a.id==='sori'?'wave':'call';
      this.met[a.id]={at:now,next:now+meetGap[style]};this.metNext=now+meetGlobal;this.persist();
      if(mode==='keep'||mode==='look')return {mode,line:''};
      const line=weatherLine[a.id]?.[spec.weather]||weatherLine[a.id]?.맑음||'';
      return {mode,line:mode==='call'?nameCall()+' '+line:line};
    }
    /* A place beside the player, on the side the resident comes from, never in the way the player is heading. */
    besideSpot(a){
      const p=this.player,walk=this.map.canWalk,ahead=p.path.length?toward(p,p.path[0]):p.heading,from=toward(p,a);
      let best=null,top=-Infinity;
      for(const r of [.86,1.05])for(let i=0;i<12;i++){
        const t=i*Math.PI/6,spot={x:p.x+Math.sin(t)*r,z:p.z+Math.cos(t)*r};
        if(!walk(spot.x,spot.z))continue;
        if(this.map.seats.some(s=>dist(s.approach,spot)<.6))continue;
        if(Object.values(this.people).some(o=>o!==a&&!o.away&&o.zone===this.zone&&dist(o,spot)<.6))continue;
        const front=Math.cos(wrap(t-ahead)),side=Math.cos(wrap(t-from));
        const score=side*1.2-(p.path.length&&front>.5?3:0)-(front>.85?.8:0)-(r-.86);
        if(score>top){top=score;best=spot;}
      }
      return best;
    }
    endEncounter(resume=true){
      const e=this.encounter;if(!e)return;
      this.encounter=null;
      const a=this.people[e.id];if(!a||a.away)return;
      a.look=null;a.lookUntil=0;
      if(!['notice','come','wait'].includes(a.mind.what))return;
      // carry on from here: the work in hand if they never left it, otherwise whatever comes next
      if(resume&&e.resume.station&&a.station===e.resume.station&&(a.sit||dist(a,e.resume.station)<.25)&&e.resume.mind.what==='stay'){
        a.mind={...e.resume.mind,until:Math.max(e.resume.mind.until,this.sim+rand(6,12))};a.action=a.sit?a.mind.shown:a.mind.shown;
        if(Number.isFinite(a.station.heading)&&!a.sit)a.headingBack=a.station.heading;
      }else if(a.trip&&a.path.length&&e.mode==='look'){a.mind={...e.resume.mind,path:a.lastPath};}
      else{this.stop(a);this.free(a);}
    }
    encounterTick(dt){
      const e=this.encounter;if(!e)return;
      const a=this.people[e.id],p=this.player,A=this.aware();
      if(!a||a.away||a.zone!==this.zone||this.world.quiet||this.sim>e.deadline||this.resting){this.endEncounter();return;}
      // the player started something of their own: the resident lets it be
      if(this.busyPlayer()&&this.selected!==a.id&&this.pending?.id!==a.id&&this.chat?.id!==a.id&&e.phase!=='look'){this.endEncounter();return;}
      const d=dist(a,p);
      if(e.phase==='look'){
        if(this.sim<e.next)return;
        if(e.mode==='look'){this.endEncounter();return;}
        if(d>A.exit*1.15){this.endEncounter();return;}
        const face=e.mode==='wave'?'happy':e.mode==='call'?'joy':'happy';
        a.face=face;a.faceUntil=this.sim+3.2;this.gestureNow(a,'wave');
        if(e.mode==='wave'){
          if(e.line)this.say(a.id,e.line,3.8);
          e.phase='wait';e.here={x:p.x,z:p.z};e.deadline=this.sim+A.waitWave;e.offer=!!e.line;
          a.mind={...a.mind,what:'wait',since:this.sim,pose:'stand',shown:a.sit?a.action:'idle'};this.hudSignature='';return;
        }
        if(e.line&&e.mode==='call')this.say(a.id,e.line,4.4);
        // a call takes a few steps; an approach walks all the way over
        let goal=null;
        if(e.mode==='call'){const t=toward(a,p),far=Math.min(1.5,Math.max(0,d-1.2));goal=far>.3?{x:a.x+Math.sin(t)*far,z:a.z+Math.cos(t)*far}:null;}
        else goal=d>1.15?this.besideSpot(a):null;
        e.target={x:p.x,z:p.z};
        if(a.sit){e.phase='wait';e.here={x:p.x,z:p.z};e.deadline=this.sim+A.waitTalk;e.offer=true;a.mind={...a.mind,what:'wait',since:this.sim};return;}
        a.station=null;
        if(goal&&this.runPath(a,goal,null,{reach:.9})){e.phase='walk';e.deadline=this.sim+16;a.mind={...a.mind,what:'come',since:this.sim,pose:'walk',shown:'walk',path:a.lastPath};}
        else{e.phase='arrived';}
      }
      if(e.phase==='walk'){
        const moved=dist(e.target,p)>A.walkAway;
        if(moved&&e.mode!=='call'){
          // only someone with something real to say walks a few more steps after a player who keeps going
          if(e.mode==='follow'&&e.steps<A.steps&&d<4.2){
            e.steps++;const goal=this.besideSpot(a);e.target={x:p.x,z:p.z};
            if(goal&&this.runPath(a,goal,null,{reach:.9})){a.mind.path=a.lastPath;return;}
          }
          this.stop(a);this.say(null);this.endEncounter(false);return;
        }
        if(a.path.length)return;
        if(d>(e.mode==='call'?A.exit:1.9)){this.say(null);this.endEncounter(false);return;}
        e.phase='arrived';
      }
      if(e.phase==='arrived'){
        if(e.mode!=='call'){this.gestureNow(a,'wave');if(e.line)this.say(a.id,e.line,5.2);}
        e.phase='wait';e.here={x:p.x,z:p.z};e.offer=true;e.deadline=this.sim+(e.mode==='call'?A.waitWave:A.waitTalk);
        a.mind={...a.mind,what:'wait',since:this.sim,pose:'stand',shown:'idle'};this.hudSignature='';
      }
      if(e.phase==='wait'){
        if(!a.sit)this.turn(a,toward(a,p),dt,6);
        if(dist(p,e.here)>.85&&d>1.85){this.say(null);this.endEncounter(false);}
      }
    }
    /* Answering a greeting: the same as walking up and starting to talk, with the greeting as the first line. */
    answer(){
      const e=this.encounter;if(!e||e.phase!=='wait')return;
      const id=e.id,line=e.line;this.encounter=null;
      const a=this.people[id];a.look=null;a.lookUntil=0;
      this.select(id,line||'');
    }

    /* ---------- pressing a resident, talking ---------- */
    endSelection(){
      const id=this.selected||this.pending?.kind==='resident'&&this.pending.id;
      this.clearChat();this.selected=null;if(this.pending?.kind==='resident')this.pending=null;this.say(null);
      const a=id&&this.people[id];
      if(a&&a.mind.what==='talk'){
        if(a.held&&a.held.station&&a.station===a.held.station&&a.held.mind.what==='stay'){a.mind={...a.held.mind,until:Math.max(a.held.mind.until,this.sim+rand(6,12))};a.action=a.mind.shown;}
        else if(this.companion===a.id)a.mind={what:'with',since:this.sim,zone:this.zone,pose:'walk',shown:'walk'};
        else this.free(a);
        a.held=null;a.look=null;a.lookUntil=0;
      }
      if(a)a.faceUntil=0;
    }
    clearChat(){
      if(this.chat?.seated){const a=this.people[this.chat.id];if(a){a.look=null;a.lookUntil=0;a.faceUntil=0;}}
      if(this.chat){
        // the talk itself is kept for this visit: sitting down or walking on does not make the resident forget it
        (this.talks||(this.talks={}))[this.chat.id]=this.chat.history.slice(-80);
        // kept only while the talk memory itself stands: forgetting something or changing where answers are written clears it
        this.talkEpoch=window.KkulDialogue?.memoryEpoch?.();
        try{const D=window.KkulDialogue;if(D?.pause)D.pause('field/'+this.chat.id);else D?.cancel('field/'+this.chat.id);}catch{}
        this.chat=null;
      }
      if(this.form){this.form.hidden=true;this.talkPane.hidden=true;overlay.classList.remove('rv-talking');}
      this.hudSignature='';
    }
    hold(a){
      if(a.mind.what==='talk')return;
      if(this.encounter?.id===a.id){this.encounter=null;a.lookUntil=0;}
      a.held={mind:a.mind,station:a.station};
      this.stop(a);a.trip=null;
      a.mind={what:'talk',since:this.sim,zone:this.zone,place:a.mind.place,pose:a.sit?a.mind.pose||'sit':'stand',shown:a.sit?a.action:'idle',why:'플레이어와 이야기'};
      if(!a.sit&&['tend','read','look','sip'].includes(a.action))a.action='idle';
      a.look={target:this.player};a.lookUntil=this.sim+1e6;
    }
    select(id,opening){
      const a=this.people[id];if(!a||a.away||a.zone!==this.zone||a.hidden||a.mind.what==='leave'&&a.offroad)return;
      if(this.joint&&this.seatMate()===a){if(this.chat?.id!==id)this.talkSeated(id);return;}
      if(this.joint){this.cancelJoint();return;}
      if(this.passage)this.cancelPending();
      if(this.pending?.kind==='resident'&&this.pending.id===id||this.selected===id){this.stop(this.player);this.endSelection();this.interface();return;}
      this.endSelection();this.stop(this.player);this.pinLocked=false;
      this.hold(a);this.pending={kind:'resident',id};
      const p=this.player,meet=()=>{
        if(this.pending?.kind!=='resident'||this.pending.id!==id)return;
        this.pending=null;this.selected=id;a.face='happy';a.faceUntil=this.sim+2.5;
        if(opening===undefined){this.gestureNow(a,'wave');this.say(id,this.opening(id),5);}
        else if(opening){this.say(id,opening,6);}
        this.hudSignature='';this.interface();
        if(opening!==undefined)this.talk();
      };
      const d=dist(a,p);
      // Standing between the viewer and the resident hides them, so I step to their side instead.
      const X=this.axes(),tc=Math.atan2(-X.fx,-X.fz),t0=toward(a,p),off=Math.atan2(Math.sin(t0-tc),Math.cos(t0-tc)),hides=Math.abs(off)<.75;
      if(d<1.25&&d>.55&&!hides){meet();return;}
      const spot=ang=>({x:a.x+Math.sin(ang)*.82,z:a.z+Math.cos(ang)*.82}),walk=this.zoneMap(this.zone).canWalk,side=off>=0?1:-1;
      const t=hides?([tc+side*1.15,tc-side*1.15].find(ang=>Kkul3Paths.plan(p,spot(ang),walk,{reach:.25}))??t0):t0,goal=spot(t);
      if(!this.runPath(p,goal,meet,{reach:1.3})){this.endSelection();}
      this.interface();
    }
    /* The first line fits what the resident is doing. */
    opening(id){
      const a=this.people[id];let line='';
      try{line=window.KkulNeighborTalk?.opening?.(id,{place:this.placeAt(a),visit:{residentActivity:this.activity(id)}})||'';}catch{}
      if(line)return line;
      const wet=this.world.weather;
      if(this.map.indoor){
        if(id==='tori')return '저 찻잔, 위에서 보면 딱 동그라미야.';
        if(id!=='sori')return wet==='비'?'비 오는 날엔 여기가 좋아.':'여기 창가가 좋네.';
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
    /* What the resident is doing, in the words the village schedule uses. */
    activity(id){
      const a=this.people[id],m=a.held?.mind||a.mind;
      if(this.joint?.actors.includes(a))return this.joint.kind==='tea'?'같이 차를 마셔요':this.joint.kind==='look'?'옆에서 같이 구경해요':'옆자리에 앉아 있어요';
      if(this.companion===id)return a.speed>.08?'옆에서 걸음을 맞춰요':'옆에 서 있어요';
      if(m.what==='stay'&&m.station&&a.pres?.activity)return a.pres.activity;
      if(a.speed>.08||m.what==='go')return a.pres?.activity||'길을 걷고 있어요';
      return a.pres?.activity||'잠깐 서 있어요';
    }
    toggleCompanion(id){
      id=id||this.selected||this.companion;if(!id)return;
      const a=this.people[id],part=this.companion===id;
      if(this.joint){this.cancelJoint();return;}
      if(!part&&(this.world.quiet||!a||a.away||a.zone!==this.zone))return;
      const prior=this.companion&&this.people[this.companion];
      this.endSelection();
      if(prior){this.stop(prior);this.free(prior);}
      this.companion=part?null:id;this.repath=0;this.walked=0;
      if(!part){this.release(a,'walk');this.stop(a);a.mind={what:'with',since:this.sim,zone:this.zone,pose:'walk',shown:'walk',why:'플레이어와 걷기'};}
      this.shareCompanion();this.persist();
      this.say(id,(sayings[id]||sayings.sori)[part?'part':'join'],3);
      this.gestureNow(a,part?'wave':'nod');this.busyAt=this.sim;this.interface();
    }
    /* The resident I am sitting with: the one who sat down with me, or one already seated right beside my seat. */
    seatMate(){
      const j=this.joint,p=this.player;
      if(!j||j.phase!=='hold'||!j.seats?.length||j.kind==='bed')return null;
      return j.actors.find(a=>a!==p)||Object.values(this.people).filter(a=>!a.away&&a.zone===this.zone&&!a.hidden&&a.sit&&a.sit.phase==='hold'&&dist(a,p)<1.9).sort((x,y)=>dist(x,p)-dist(y,p))[0]||null;
    }
    /* Talking from the seat: nobody gets up, the neighbour turns their head. */
    talkSeated(id){
      const a=this.people[id];if(!a||this.seatMate()!==a)return;
      this.clearChat();this.say(null);
      const line=this.speech?.id===id?this.speech.text:'응?';
      this.chat={id,history:[...(this.talkEpoch===window.KkulDialogue?.memoryEpoch?.()&&this.talks?.[id]||[]),{from:'pal',text:line}],busy:false,face:'plain',action:null,seated:true};
      a.look={target:this.player};a.lookUntil=this.sim+1e6;
      if(a.mind.what==='stay'&&Number.isFinite(a.mind.until))a.mind.until=Math.max(a.mind.until,this.sim+90);
      this.showLine(id,line,'plain');
      this.form.hidden=false;this.talkPane.hidden=false;overlay.classList.add('rv-talking');
      this.hudSignature='';this.interface();this.resize();
      if(matchMedia('(hover:hover)').matches)this.form.querySelector('input').focus({preventScroll:true});
    }
    talk(){
      if(!this.selected)return;this.clearChat();const id=this.selected;
      // Someone already walking with me does not introduce what they are doing again.
      const line=this.speech?.id===id?this.speech.text:this.companion===id?'응?':this.opening(id);
      this.chat={id,history:[...(this.talkEpoch===window.KkulDialogue?.memoryEpoch?.()&&this.talks?.[id]||[]),{from:'pal',text:line}],busy:false,face:'plain',action:null};
      this.say(null);this.showLine(id,line,'plain');
      this.form.hidden=false;this.talkPane.hidden=false;overlay.classList.add('rv-talking');
      this.hudSignature='';this.interface();this.resize();
      if(matchMedia('(hover:hover)').matches)this.form.querySelector('input').focus({preventScroll:true});
    }
    showLine(id,text,face){
      this.whoLine.textContent=names[id]||'';this.sayLine.textContent=text;this.sayLine.scrollTop=0;
      const a=this.people[id];if(a){a.face=face||'plain';a.faceUntil=this.sim+1e6;}
      if(this.chat)this.chat.face=face||'plain';
      this.portrait(true);
    }
    /* The same model, head and shoulders, with the face of the line being said. */
    portrait(force){
      const c=this.chat;if(!c||typeof Kkul3Actors.portrait!=='function'){this.talkPane?.classList.toggle('rv-noface',typeof Kkul3Actors.portrait!=='function');return;}
      if(!force&&this.sim<this.faceAt)return;
      this.sizeFace();
      let r=null;
      try{r=Kkul3Actors.portrait({THREE:this.T,renderer:this.renderer,id:c.id,appearance:window.KkulAvatar?.get?.(),emotion:c.face||'plain',time:this.sim,canvas:this.faceCanvas,blink:this.still?false:undefined});}
      catch(e){if(!this.faceFailed){this.faceFailed=true;console.warn('꿀잠마을 초상',e);}}
      this.talkPane.classList.toggle('rv-noface',!r||r.ok===false);
      // drawn again when the eyes close or open; an unchanged face costs next to nothing
      this.faceAt=this.sim+(this.still?30:clamp(Number(r?.next)||.5,.06,2.5));
    }
    /* Can this be done here, right now? The talk asks before a resident agrees to anything. */
    can(kind,hint){
      const quiet=!!worldNow().quiet,id=this.chat?.id||this.selected,a=id&&this.people[id],p=this.player,map=this.map;
      if(this.resting)return {ok:false,reason:'busy'};
      if(this.chat?.seated&&(kind==='sit'||kind==='walk'))return {ok:false,reason:'seated'};
      if(quiet&&kind!=='sit')return {ok:false,reason:'quiet'};
      if(kind==='sit'){
        const free=map.seats.map((s,i)=>({s,i,d:dist(s,p)})).filter(o=>!this.seatBusy(o.s,p)||a?.sit?.seat===o.s);
        const paired=free.filter(o=>{const m=this.mateSeat(o.s);return m&&(!this.seatBusy(m,p)||a?.sit?.seat===m);}).sort((x,y)=>x.d-y.d);
        const bench=o=>o.s.look==='bench'||/벤치/.test(o.s.label||'');
        const wanted=hint==='bench'?paired.filter(bench):paired;
        const hit=(wanted[0]||paired[0]);
        if(!hit||hit.d>14)return {ok:false,reason:'no-seat'};
        const label=hit.s.label||(bench(hit)?'벤치':'의자');
        return {ok:true,id:'seat-'+hit.i,where:'seat-'+hit.i,label,exact:hint!=='bench'||wanted.length>0};
      }
      if(kind==='tea'){
        const cup=map.objects.filter(o=>o.action==='tea').map(o=>({o,d:dist(o.at,p)})).sort((x,y)=>x.d-y.d)[0];
        if(!cup||cup.d>16)return {ok:false,reason:'no-tea'};
        return {ok:true,id:cup.o.id,where:cup.o.id,label:cup.o.label||'찻상'};
      }
      if(kind==='walk')return {ok:true,where:map.indoor?'door':'here',label:map.indoor?'문밖으로 같이 걷기':'같이 걷기'};
      if(kind==='look'){
        const o=map.objects.filter(x=>x.action==='look').map(x=>({o:x,d:dist(x.at,p)})).sort((x,y)=>x.d-y.d)[0];
        return o&&o.d<12?{ok:true,id:o.o.id,where:o.o.id,label:o.o.label}:{ok:false,reason:'nothing'};
      }
      return {ok:false,reason:'unsupported'};
    }
    async send(){
      const c=this.chat,input=this.form.querySelector('input');if(!c||c.busy||!input.value.trim())return;
      const msg=input.value.trim(),id=c.id,a=this.people[id],place=this.placeAt(a);
      if(c.seated&&a.mind.what==='stay'&&Number.isFinite(a.mind.until))a.mind.until=Math.max(a.mind.until,this.sim+90);
      c.busy=true;this.form.querySelector('button').disabled=true;input.value='';c.action=null;this.hudSignature='';this.interface();
      try{window.KkulRhythm?.setIntent?.(msg);}catch{}
      const shared=this.sharedSeat?.id===id&&this.sharedSeat.zone===this.zone,quiet=!!worldNow().quiet;
      const near=this.map.objects.filter(o=>o.label&&dist(o.at,a)<8).map(o=>({id:o.id,label:o.label}));
      const extra=this.map.indoor?[{label:'찻잔'},{label:'의자'}]:this.placeAt(a)==='brook'?[{label:'물가'},{label:'나무'}]:[{label:'느티나무'},{label:'길'}];
      const working=a.pres?.work==='cafe-tea'&&this.zone==='cafe-room'&&(a.held?.mind||a.mind).pose==='tend';
      const visit={scene:'village3d',residentId:id,place,quiet,residentActivity:this.activity(id),workerId:working?id:'',
        objects:[...near,...extra.filter(e=>!near.some(n=>n.label===e.label))],recent:shared?[{kind:'sit',label:'나란히 앉았어'}]:[],can:(kind,hint)=>this.can(kind,hint),
        // where the other residents really are in this village right now, so the one I talk to does not guess
        others:Object.values(this.people).filter(b=>b&&b.id!==id&&!b.away&&!b.hidden&&b.zone).map(b=>{const here=b.zone===this.zone;
          return {id:b.id,name:names[b.id],near:here&&dist(b,a)<9,place:here?this.placeAt(b):b.zone,placeName:here?(this.areaAt(b)?.title||''):(this.zoneMap(b.zone)?.title||''),activity:this.activity(b.id)};})};
      let reply;
      try{reply=await window.KkulNeighborTalk.field(id,msg,{place,history:c.history.slice(-80),visit});}catch(e){console.warn('꿀잠마을 대화',e);}
      if(this.chat!==c||!this.alive)return;c.busy=false;this.form.querySelector('button').disabled=false;
      const words=(typeof reply==='string'?reply:reply?.text)||'잠깐만. 방금 한마디만 다시 해 줄래?';
      c.history.push({from:'me',text:msg},{from:'pal',id,text:words});if(c.history.length>80)c.history.splice(0,c.history.length-80);
      this.showLine(id,words,faceOf(reply));
      const g={ponder:'nod',wave:'wave',laugh:'cheer',nod:'nod',startle:'',tears:'',hide:'',yawn:'yawn',stretching:'stretch',dancing:'cheer'}[reply?.gesture];
      if(g)this.gestureNow(a,g);
      // an action is offered only when it can really be done here
      const act=reply?.action,kind=act&&(typeof act==='string'?act:act.id);
      if(kind&&['sit','walk','tea','look'].includes(kind)&&this.can(kind,'').ok){
        c.action={kind,object:typeof act==='object'?act.object:null,label:(typeof act==='object'&&act.label)||{sit:'같이 앉기',tea:'차 마시기',walk:'같이 걷기',look:'같이 구경하기'}[kind]};
      }
      if(reply?.ending||reply?.closing||reply?.close){
        c.closing=true;this.after(2.6,()=>{if(this.chat===c){if(c.seated)this.clearChat();else this.endSelection();this.interface();}},'talk');
      }
      this.hudSignature='';this.interface();
    }
    /* The button under a reply: do what was just agreed. */
    doAction(){
      const c=this.chat,act=c?.action;if(!act)return;
      const id=c.id,a=this.people[id];
      this.clearChat();this.selected=null;this.say(null);a.held=null;
      if(act.kind==='walk'){a.mind={what:'free',since:this.sim};this.toggleCompanion(id);return;}
      if(act.kind==='sit'){
        const wanted=/^seat-(\d+)$/.exec(String(act.object||this.can('sit','').where||''));
        a.mind={what:'free',since:this.sim};
        if(!this.sit(wanted?Number(wanted[1]):-1,id))this.free(a);
        return;
      }
      const o=this.map.objects.find(x=>x.id===act.object)||this.map.objects.find(x=>x.action===act.kind);
      a.mind={what:'free',since:this.sim};
      if(!o){this.free(a);return;}
      if(act.kind==='tea'&&this.map.seats[o.seat]){if(!this.sit(o.seat,id,'tea',o))this.free(a);return;}
      // go there together: the resident walks along for this one thing
      if(this.companion!==id)this.tempCompanion=id;
      this.use(o.id);
      if(!this.pending&&!this.joint){this.tempCompanion=null;this.free(a);return;}
      a.mind={what:'with',since:this.sim,zone:this.zone,pose:'walk',shown:'walk',why:'같이 가기'};
    }

    bind(){
      const el=this.canvas;
      this.on(overlay,'click',e=>{const b=e.target.closest('button'),key=b?.dataset.rv;if(!key)return;
        const id=b.dataset.id;
        switch(key){
          case 'back':config.close();break;
          case 'rest':this.rest();break;
          case 'zoom-in':this.zoomStep(1.2);break;case 'zoom-out':this.zoomStep(1/1.2);break;
          case 'zoom-reset':this.zoomReset();break;
          case 'door':this.door(id);break;case 'exit':this.exit(id);break;case 'use':this.use(id);break;
          case 'sit':this.selected?this.sit(-1,this.selected):this.sit();break;
          case 'rise':this.cancelJoint();break;
          case 'sleep':this.rest();break;
          case 'follow':case 'part':this.toggleCompanion();break;case 'talk':this.talk();break;
          case 'answer':this.answer();break;case 'act':this.doAction();break;
          case 'end-talk':this.endSelection();this.interface();break;
          case 'talk-seat':this.talkSeated(id);break;
          case 'hush':this.clearChat();this.interface();break;
          case 'chat':this.select(id,'');break;
          case 'cancel':this.endSelection();this.cancelPending();break;
          case 'person':this.select(id);break;
        }
        if(key!=='send'&&this.alive&&document.activeElement===b&&!b.isConnected)el.focus({preventScroll:true});
      });
      this.on(this.form,'submit',e=>{e.preventDefault();this.send();});
      const pair=()=>{const [a,b]=[...this.pointers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};};
      this.on(el,'pointerdown',e=>{
        if(e.pointerType==='mouse'&&e.button!==0)return;
        try{el.setPointerCapture(e.pointerId);}catch{}
        this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,ax:e.clientX,ay:e.clientY});
        if(this.pointers.size>=2){
          // two fingers are a pinch from this moment on: nothing of this gesture may become a tap
          this.suppress=true;
          if(this.pointers.size===2){const p=pair();this.pinching={d:Math.max(1,p.d),zoom:this.zoom,anchor:this.floor(p.x,p.y)};}
        }
      });
      this.on(el,'pointermove',e=>{const p=this.pointers.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
        if(this.pinching&&this.pointers.size===2){const s=pair();this.zoomAt(this.pinching.zoom*s.d/this.pinching.d,s.x,s.y,this.pinching.anchor);}
      });
      const end=(e,abort)=>{const p=this.pointers.get(e.pointerId);if(!p)return;
        const tap=!abort&&!this.suppress&&Math.hypot(e.clientX-p.ax,e.clientY-p.ay)<9;
        this.pointers.delete(e.pointerId);if(this.pointers.size<2)this.pinching=null;
        if(!this.pointers.size){if(this.suppress)this.persist();this.suppress=false;}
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
        e.preventDefault();
        if(!this.keys.has(e.code)){if(this.joint)this.cancelJoint();else{this.endSelection();this.cancelPending();}}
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
      const still=matchMedia('(prefers-reduced-motion:reduce)');
      this.on(still,'change',()=>{this.still=still.matches;});
      this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(this.stage);
    }
    /* What was pressed: a resident, a door, a path sign, a seat, a thing, or the ground. */
    pick(x,y){
      const ray=this.rayAt(x,y),map=this.map;
      const actors=Object.values(this.people).filter(a=>a.root.visible).map(a=>a.root);
      const hit=ray.intersectObjects([map.group,...actors],true)[0];
      if(hit)for(let o=hit.object;o;o=o.parent){
        const u=o.userData;if(u.resident)return {kind:'resident',id:u.resident};
        const kind=u.interaction,name=o.name||'';
        if(kind==='door'||name==='door'||name.startsWith('door-')){
          const id=u.doorId||u.door||u.id||(name.startsWith('door-')?name.slice(5):null);
          const d=map.doors.find(d=>d.id===id)||this.nearest(map.doors,hit.point,d=>d.at,3);
          if(d)return {kind:'door',id:d.id};
        }
        if(kind==='gate'||kind==='exit'||name==='gate'||name.startsWith('exit-')){
          const id=u.exitId||u.exit||u.id||(name.startsWith('exit-')?name.slice(5):null);
          const ex=map.exits.find(e=>e.id===id)||this.nearest(map.exits,hit.point,e=>e.sign,3);
          if(ex)return {kind:'exit',id:ex.id};
        }
        if(kind==='seat'&&map.seats[u.seatIndex]){
          const thing=map.objects.find(ob=>ob.seat===u.seatIndex&&ob.action==='sit');
          return thing?{kind:'object',id:thing.id}:{kind:'seat',index:u.seatIndex};
        }
        if(kind==='object'||name.startsWith('object-')){
          const id=u.objectId||u.object||u.id||(name.startsWith('object-')?name.slice(7):null),ob=map.objects.find(ob=>ob.id===id);
          if(ob)return {kind:'object',id:ob.id};
        }
        const named=map.objects.find(ob=>ob.id===name);
        if(named)return {kind:'object',id:named.id};
      }
      const floor=this.floor(x,y),at=hit?.point||floor;
      if(at){
        // the thing itself was pressed (its body, not the floor behind it)
        const ob=this.nearest(map.objects,at,o=>o.at,o=>Number.isFinite(o.r)?o.r:.5);
        if(ob&&hit&&hit.point.y>.06)return {kind:'object',id:ob.id};
        const d=this.nearest(map.doors,floor||at,d=>d.at,.55);if(d)return {kind:'door',id:d.id};
        const ex=this.nearest(map.exits,floor||at,e=>e.sign,.6);if(ex)return {kind:'exit',id:ex.id};
      }
      return floor?{kind:'ground',point:floor}:null;
    }
    nearest(list,p,at,within){
      let best=null,gap=Infinity;
      for(const item of list||[]){const q=at(item);if(!finite(q))continue;const d=dist(q,p),lim=typeof within==='function'?within(item):within;if(d<lim&&d<gap){gap=d;best=item;}}
      return best;
    }
    tap(x,y){
      if(this.resting)return;
      const t=this.pick(x,y);if(!t)return;
      switch(t.kind){
        case 'resident':this.select(t.id);break;
        case 'door':this.door(t.id);break;
        case 'exit':this.exit(t.id);break;
        case 'seat':this.sit(t.index);break;
        case 'object':this.use(t.id);break;
        default:this.walk(t.point);
      }
    }
    moveKeys(dt){
      if(!this.keys.size||this.joint||this.resting||this.passage)return;
      const axis=(a,b)=>Number(this.keys.has(a)||this.keys.has(b));
      const x=axis('ArrowRight','KeyD')-axis('ArrowLeft','KeyA'),z=axis('ArrowDown','KeyS')-axis('ArrowUp','KeyW');
      if(!x&&!z)return;const h=Math.atan2(this.cameraOffset.x,this.cameraOffset.z),len=Math.hypot(x,z),v=(this.companion==='sori'?1.15:2.05)*dt/len,a=this.player;
      const dx=v*(x*Math.cos(h)+z*Math.sin(h)),dz=v*(-x*Math.sin(h)+z*Math.cos(h)),walk=this.map.canWalk;
      const next=walk(a.x+dx,a.z+dz)?{x:a.x+dx,z:a.z+dz}:walk(a.x+dx,a.z)?{x:a.x+dx,z:a.z}:walk(a.x,a.z+dz)?{x:a.x,z:a.z+dz}:null;
      if(next&&dist(a,next)>.0001){this.turn(a,toward(a,next),dt);a.speed=dist(a,next)/dt;this.walkedTogether(dist(a,next));a.x=next.x;a.z=next.z;a.action='walk';}
    }
    /* A step beside someone that is not on top of a chair's approach spot or another person. */
    clearSpot(from,around=this.player){
      const walk=this.map.canWalk,blocked=p=>this.map.seats.some(s=>dist(s.approach,p)<.78||dist(s,p)<.5)||
        [this.player,...Object.values(this.people)].some(o=>o!==from&&o!==around&&!o.away&&o.zone===this.zone&&dist(o,p)<.55);
      let best=null,gap=Infinity;
      for(const r of [.8,1.05,1.3])for(let i=0;i<12;i++){
        const t=i*Math.PI/6,p={x:around.x+Math.cos(t)*r,z:around.z+Math.sin(t)*r};
        if(!walk(p.x,p.z)||blocked(p))continue;
        const d=dist(from,p);if(d<gap){gap=d;best=p;}
      }
      return best;
    }
    /* Walking together: a step behind and beside, never inside the player, through doors and all. */
    follow(a,dt){
      const p=this.player,d=dist(a,p),map=this.map;
      if(a.hidden||a.sit)return;
      if(a.mind.what!=='with')a.mind={what:'with',since:this.sim,zone:this.zone,pose:'walk',shown:'walk',why:'플레이어와 걷기'};
      const crowded=map.seats.some(s=>dist(a,s.approach)<.7)||map.doors.some(dr=>dist(a,dr.at)<.5&&d<1.4&&!this.pending);
      if(this.sim>=this.repath&&(d>1.2||crowded)){
        this.repath=this.sim+.36;
        const direction=toward(p,a),goal={x:p.x+Math.sin(direction)*.79,z:p.z+Math.cos(direction)*.79};
        const blockedGoal=map.seats.some(s=>dist(s.approach,goal)<.78);
        this.runPath(a,blockedGoal||crowded?this.clearSpot(a)||goal:goal,null,{reach:1.2});
      }
      if(d<.76&&!crowded)this.stop(a);
      if(d<.5){
        const nx=d>.001?(a.x-p.x)/d:1,nz=d>.001?(a.z-p.z)/d:0,k=.55-d;
        const x=a.x+nx*k*.4,z=a.z+nz*k*.4;if(map.canWalk(x,z)){a.x=x;a.z=z;}
      }
      if(!a.path.length&&a.speed<.02&&d<2.2){
        // standing beside a standing player: look where they look, now and then at them
        if(this.sim>(a.lookNext||0)){a.lookNext=this.sim+rand(4,9);a.look=a.look?null:{target:p};}
      }else a.look=null;
    }
    residents(dt){
      for(const a of Object.values(this.people)){
        if(a.away){if(a.mind.what==='away'&&a.pres&&!this.world.quiet&&this.sim>(a.nextAsk||0)){a.nextAsk=this.sim+1;this.think(a);}continue;}
        const here=a.zone===this.zone;
        a.root.visible=here&&!a.hidden;
        if(a.id===this.companion||a.id===this.tempCompanion){
          if(a.id===this.tempCompanion&&!this.pending&&!this.joint){this.tempCompanion=null;this.free(a);continue;}
          if(here&&!this.joint?.actors.includes(a))this.follow(a,dt);
          continue;
        }
        if(this.joint?.actors.includes(a))continue;
        const m=a.mind;
        // held states always have a way out
        if(m.what==='talk'){
          if(this.selected!==a.id&&!(this.pending?.kind==='resident'&&this.pending.id===a.id)&&this.chat?.id!==a.id){a.held=null;this.free(a);}
          else if(here&&!a.sit)this.turn(a,toward(a,this.player),dt,7);
          continue;
        }
        if(m.what==='joint'||m.what==='with'){this.free(a);continue;}
        if(['notice','come','wait'].includes(m.what)){if(this.encounter?.id!==a.id)this.free(a);continue;}
        if(m.unseen)this.unseen(a);
        if(a.offroad)continue;
        if(here&&!a.sit||here&&a.sit?.phase==='hold')this.consider(a,dist(a,this.player));
        if(a.mind.what!==m.what)continue;
        if(m.what==='stay'){
          if(here){
            if(Number.isFinite(a.headingBack)){this.turn(a,a.headingBack,dt,5);if(Math.abs(wrap(a.headingBack-a.heading))<.05)a.headingBack=undefined;}
            else if(!a.sit&&a.station&&Number.isFinite(a.station.heading))this.turn(a,a.station.heading,dt,5);
            this.glance(a,dt);
          }
          this.think(a);
        }else if(m.what==='free')this.think(a);
        else if(['go','door','leave','arrive'].includes(m.what)){
          // a schedule change while walking is taken up at the next stop; a walk that lost its path is planned again
          if(here&&!a.path.length&&!a.arrive&&!a.sit&&!a.offroad&&this.sim-m.since>1.2){a.trip?this.runLeg(a):this.free(a);}
          if(!a.pres&&m.what!=='leave'&&m.what!=='door'&&!a.sit)this.leave(a);
        }
      }
    }
    /* Past a sign or over a threshold there is no walkable ground: a few straight steps. */
    offroadStep(a,dt){
      const o=a.offroad;if(!o)return;
      const v=Math.min(o.left,dt*(paceOf[a.id]||1));
      a.x+=Math.sin(o.dir)*v;a.z+=Math.cos(o.dir)*v;o.left-=v;a.speed=dt?v/dt:0;a.action='walk';this.turn(a,o.dir,dt);
      const out=o.out&&(o.left<=0||(9-o.left>1.2&&!this.onScreen(a,24)));
      if(out){this.gone(a);return;}
      if(!o.out&&o.left<=0){a.offroad=null;a.action='idle';o.then?.();}
    }
    /* Quiet hours begin while the scene is open: a goodnight, then everyone walks home by the paths. */
    nightfall(){
      let said=false;
      for(const a of Object.values(this.people)){
        if(a.away)continue;
        if(!said&&a.zone===this.zone&&!this.chat){said=true;this.say(a.id,(sayings[a.id]||sayings.sori).night,3.4);this.gestureNow(a,'wave');}
      }
      if(this.companion){const a=this.people[this.companion];this.companion=null;this.shareCompanion();if(a&&!a.away&&!this.joint?.actors.includes(a))this.free(a);}
      this.persist();this.interface();
    }
    refreshWorld(){
      const was=this.world;this.world=worldNow();this.worldAt=Date.now();
      for(const a of Object.values(this.people)){
        const before=this.seen2d[a.id];a.pres=this.presence(a.id);
        if(a.away&&before&&before!==this.seen2d[a.id])a.came=before;
        if(a.away&&!a.came)a.came=before||'';
      }
      if(this.world.quiet&&!was.quiet)this.nightfall();
      if(this.world.weather!==was.weather)this.setupFx();
    }
    /* Rain and snow are only drawn outside, around whatever the camera is looking at. */
    setupFx(){
      if(this.fx){this.scene.remove(this.fx.obj);this.fx.obj.geometry.dispose();this.fx.obj.material.dispose();this.fx=null;}
      const kind=this.map.indoor?null:this.world.weather==='비'?'rain':this.world.weather==='눈'?'snow':null;
      if(!kind)return;
      const T=this.T,n=kind==='rain'?240:180,seed=[];
      for(let i=0;i<n;i++)seed.push({x:(Math.random()-.5)*22,y:Math.random()*9,z:(Math.random()-.5)*22,v:kind==='rain'?11+Math.random()*4:.9+Math.random()*.8,s:Math.random()*6});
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
        if(p.y<0){p.y=9;p.x=(Math.random()-.5)*22;p.z=(Math.random()-.5)*22;}
        const x=f.x+p.x,z=f.z+p.z;
        if(rain){pos.setXYZ(2*i,x,p.y,z);pos.setXYZ(2*i+1,x-.07,p.y-.5,z);}
        else pos.setXYZ(i,x,p.y,z);
      });
      pos.needsUpdate=true;
    }

    /* ---------- what is on screen besides the world ---------- */
    interface(){
      if(!this.map||!this.alive)return;
      const p=this.player,area=this.areaAt(p),map=this.map,e=this.encounter,j=this.joint,c=this.chat;
      const near=(list,at,within)=>(list||[]).map(o=>({o,d:dist(at(o),p)})).filter(x=>x.d<within).sort((a,b)=>a.d-b.d);
      const doors=near(map.doors,d=>d.at,map.indoor?9:6).slice(0,1),exits=near(map.exits,x=>x.stand,4.5).slice(0,1);
      const things=near(map.objects.filter(o=>o.label&&o.action!=='sit'),o=>o.stand||o.at,2.6).slice(0,1);
      const folk=Object.values(this.people).filter(a=>!a.away&&a.zone===this.zone&&!a.hidden&&!a.offroad&&dist(a,p)<7).sort((x,y)=>dist(x,p)-dist(y,p));
      const seatNear=map.seats.some(s=>dist(s,p)<6);
      const key=[this.zone,area?.id,this.selected,this.companion,c?.id,c?.busy,c?.action?.kind,c?.closing,j?.kind,j?.phase,this.seatMate()?.id,JSON.stringify(this.pending),this.resting,this.world.quiet,
        e&&e.phase==='wait'&&e.offer?e.id:'',doors.map(x=>x.o.id).join(),exits.map(x=>x.o.id).join(),things.map(x=>x.o.id).join(),folk.map(a=>a.id).join(),seatNear,
        this.hintUntil&&this.sim<this.hintUntil].join('|');
      if(key===this.hudSignature)return;this.hudSignature=key;
      if(this.heading.textContent!==(area?.title||''))this.heading.textContent=area?.title||'';
      const choices=overlay.querySelector('.rv-choices');
      const had=document.activeElement&&choices.contains(document.activeElement)?document.activeElement.dataset:null;
      choices.replaceChildren();
      // what a button is for decides how it looks: the main thing to do here, a way to leave, or somewhere to go
      const role=k=>['talk','act','answer','sleep','talk-seat'].includes(k)?'rv-main':['end-talk','part','rise','cancel','hush'].includes(k)?'rv-leave':'rv-go';
      const button=(k,l,id)=>{const b=element('button',role(k),l);b.type='button';b.dataset.rv=k;if(id!==undefined)b.dataset.id=id;choices.append(b);return b;};
      let label='';
      if(this.resting)label='오늘은 여기까지.';
      else if(j){
        if(j.kind==='bed'){
          label=j.phase==='hold'?'이불 속이에요.':j.phase==='rise'?'':'';
          if(j.phase==='hold'){button('sleep','이대로 하루 마치기');button('rise','일어나기');}else if(j.phase!=='rise')button('rise','그만하기');
        }else if(j.seats?.length){
          label=j.phase==='hold'?(j.kind==='tea'&&!j.done?'차 한 잔.':'잠시 앉아서.'):j.phase==='rise'?'':'자리로 가는 중';
          const mate=this.seatMate();
          if(c?.seated)button('hush','이야기 그만하기');
          else if(mate)button('talk-seat',names[mate.id]+'에게 말 걸기',mate.id);
          if(j.phase!=='rise')button('rise',j.phase==='hold'?'일어나기':'그만하기');
        }else{label=j.kind==='tea'?'차 한 잔.':'';button('rise','그만하기');}
      }
      else if(c){
        if(c.action&&!c.busy)button('act',c.action.label);
        button('end-talk','인사하고 헤어지기');
      }
      else if(this.pending){label='걸어가는 중';button('cancel','그만 가기');}
      else if(this.selected){
        const id=this.selected,name=names[id];label=name+' 곁에서';
        button('talk','말 걸기');
        if(!this.world.quiet||id===this.companion)button(id===this.companion?'part':'follow',id===this.companion?'각자 걷기':'같이 걷기');
        if(seatNear)button('sit','같이 앉기');
        button('end-talk','인사하고 헤어지기');
      }else{
        if(this.companion)label=josa(names[this.companion],'과','와')+' 걷는 중';
        if(e&&e.phase==='wait'&&e.offer)button('answer',names[e.id]+'에게 대답하기');
        for(const x of doors)button('door',toward_(x.o.label||'문'),x.o.id);
        for(const x of exits)button('exit',x.o.label||'섬으로 가는 길',x.o.id);
        for(const x of things)button('use',x.o.label,x.o.id);
        if(map.id==='home'&&!things.some(x=>x.o.id==='bed')){const bed=map.objects.find(o=>o.id==='bed');if(bed)button('use','침대에 눕기',bed.id);}
        if(seatNear)button('sit',map.indoor?'앉기':'쉬어 가기');
        if(this.companion){
          if(this.people[this.companion]?.zone===this.zone)button('chat',names[this.companion]+'에게 말 걸기',this.companion);
          button('part','각자 걷기');
        }
        else for(const a of folk.slice(0,1))button('person',names[a.id]+'에게',a.id);
      }
      if(this.hintUntil&&this.sim<this.hintUntil)label=this.hintLine.textContent||label;
      this.hintLine.textContent=label;this.hintLine.hidden=!label;
      if(!c){this.form.hidden=true;this.talkPane.hidden=true;this.form.querySelector('button').disabled=false;overlay.classList.remove('rv-talking');}
      if(had){const again=[...choices.children].find(b=>b.dataset.rv===had.rv&&b.dataset.id===had.id)||choices.firstElementChild;(again||this.canvas).focus({preventScroll:true});}
    }
    emotion(a){
      if(this.resting)return 'sleepy';
      if(a.mind?.what==='leave'&&this.world.quiet)return 'sleepy';
      if(this.sim<a.faceUntil)return a.face;
      return this.modern?'plain':'neutral';
    }
    paint(dt){
      const map=this.map,target=Math.max(darkFor(this.world),this.resting?1:0);this.dark+=(target-this.dark)*(1-Math.exp(-dt*2.6));
      const indoors=map.indoor,look=indoors?clearSky:sky[this.world.weather]||clearSky;
      const winter=!indoors&&this.world.season==='겨울';
      const bg=this.scene.background.copy(indoors?this.roomDay:this.bgDay);
      if(look[1]){this.tint.set(look[0]);bg.lerp(this.tint,look[1]);}
      else if(winter){this.tint.set('#dbe6ea');bg.lerp(this.tint,.2);}
      bg.lerp(indoors?this.roomNight:this.bgNight,this.dark);
      this.scene.fog.color.copy(bg);this.scene.fog.near=indoors?80:look[4];this.scene.fog.far=indoors?240:look[5];
      this.sun.color.setRGB(1,.92-.23*this.dark,.77+.23*this.dark);
      this.sun.intensity=(1.52-this.dark*1.05)*look[2];this.hemi.intensity=(1.71-this.dark*.74)*look[3];
      this.hemi.color.setRGB(1-.64*this.dark,.96-.43*this.dark,.90+.10*this.dark);
      // what the ground throws back: warm boards indoors, soft green outside
      this.hemi.groundColor.set(indoors?0xdcc6a6:0xb6c9ad);
      for(const l of this.lamps)l.intensity=this.zone==='home'?(this.lampOff?0:.55+this.dark*1.9):this.dark*(indoors?1.5:2.1);
      map.night(this.dark,this.still?0:this.sim);overlay.classList.toggle('rv-dark',this.dark>.62);
      this.followFocus(dt);this.cameraAt();this.stepFx(this.still?0:dt);
      // In bed the body lies back with the head on the pillow, and the quilt is the pulled-up one.
      const lying=this.joint?.kind==='bed'?(this.lying||0):0;
      if(lying!==this.lyingShown||this.lyingGroup!==this.map.group){
        this.lyingShown=lying;this.lyingGroup=this.map.group;
        const cover=this.map.group.getObjectByName('bed-cover'),folded=this.map.group.getObjectByName('bed-quilt');
        if(cover)cover.visible=lying>.5;if(folded)folded.visible=!(lying>.5);
        this.player.root.rotation.x=-lying*Math.PI*.47;
      }
      for(const a of [this.player,...Object.values(this.people)]){
        if(!a.root.visible)continue;
        a.root.position.set(a.x,a.lift+(a===this.player?lying*.1:0),a.z);
        if(a.blob){a.blob.visible=a.lift<.05&&!(a===this.player&&lying>.5);a.blob.position.y=.02-a.root.position.y;}
        const wave=a.gesture==='wave'&&this.sim-a.gestureAt<1.3,recent=this.sim-a.gestureAt<2.6;
        const step={action:!this.modern&&wave&&!a.sit&&a.action!=='walk'?'wave':a.action,time:this.still&&a.action==='idle'&&!recent&&!a.look?0:this.sim,speed:a.speed,heading:a.heading,
          emotion:this.emotion(a),phase:a.sit?(a.sit.phase==='down'?'sit':a.sit.phase==='up'?'rise':'hold'):''};
        if(step.action==='sit'||step.action==='rise')step.progress=a.sit&&a.sit.phase!=='hold'?clamp((this.sim-a.sit.since)/.6,0,1):1;
        else if(['read','look','tend'].includes(step.action)&&a.sit)step.seated=true;
        else if(step.action==='sip')step.seated=!!a.sit;
        const turn=this.lookStep(a);if(turn)step.look=turn;
        if(a.gesture&&recent){step.gesture=a.gesture;step.gestureAt=a.gestureAt;}
        Kkul3Actors.pose(a.body,step);
      }
      if(this.speech){
        if(this.sim>this.speech.until)this.say(null);
        else{
          const a=this.people[this.speech.id];
          if(!a||!a.root.visible)this.say(null);
          else{
            const s=this.project(a.x,a.z,(headAt[a.id]||1.2)+a.lift),r=this.stage.getBoundingClientRect();
            const b=this.bubble,bw=b.offsetWidth,bh=b.offsetHeight;
            const left=Math.round(clamp(s.x-r.left-bw*.20,4,r.width-bw-4));b.style.setProperty('--tail',Math.round(clamp(s.x-r.left-left-3,10,Math.max(10,bw-16)))+'px');
            b.style.transform='translate('+left+'px,'+Math.round(clamp(s.y-r.top-bh-9,4,r.height-bh-4))+'px)';
          }
        }
      }
      this.renderer.render(this.scene,this.camera);this.frames++;
      if(this.chat)this.portrait(false);
    }
    easeQuality(){
      if((this.quality||0)>=2)return;
      this.quality=(this.quality||0)+1;this.applyQuality();
      try{localStorage.setItem(qualityKey,JSON.stringify({level:this.quality,at:Date.now()}));}catch{}
    }
    applyQuality(){
      // step 1: a little less sharp and a smaller shadow map; step 2: no cast shadows at all (the small shadows
      // under feet and furniture stay), which halves what is drawn each frame
      const q=this.quality||0,shadow=this.sun.shadow,size=q>=1?512:1024;
      this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,[1.65,1.3,1][q]));
      this.sun.castShadow=q<2;
      if(shadow.mapSize.x!==size){
        shadow.mapSize.set(size,size);
        if(shadow.map){shadow.map.dispose();shadow.map=null;}
        if(shadow.mapPass){shadow.mapPass.dispose();shadow.mapPass=null;}
      }
      this.resize();
    }
    /* A still scene is drawn a few times a second; anything moving gets every frame. */
    busy(){
      if(this.keys.size||this.pointers.size||this.pending||this.speech||this.pinching||this.passage||this.encounter)return true;
      if(this.joint&&this.joint.phase!=='hold')return true;
      for(const a of [this.player,...Object.values(this.people)]){
        if(!a.root.visible)continue;
        if(a.path.length||a.offroad||a.speed>.01||a.action==='walk'||a.action==='rise'||a.sit&&a.sit.phase!=='hold')return true;
        if(this.sim-a.gestureAt<2.6||a.look)return true;
      }
      const t=this.focusTarget();
      if(!this.pinLocked&&Math.hypot(t.x-this.focus.x,t.z-this.focus.z)>.01)return true;
      return Math.abs(Math.max(darkFor(this.world),this.resting?1:0)-this.dark)>.004;
    }
    /* Looping poses (tending, reading, sipping, looking about) are slow: fifteen frames a second show them fully. */
    ambient(){return Object.values(this.people).some(a=>a.root.visible&&a.action!=='idle'&&a.action!=='sit'&&a.action!=='sleep')||!!this.chat;}
    loop(t){
      if(!this.alive)return;this.raf=requestAnimationFrame(stamp=>this.loop(stamp));
      if(document.hidden){this.last=0;return;}
      const moving=this.busy();
      if(this.last&&!moving&&t-this.lastPaint<(this.still?240:this.fx?48:this.ambient()?66:100))return;
      const dt=this.last?clamp((t-this.last)/1000,0,.1):0;this.last=t;this.lastPaint=t;this.sim+=dt;
      // While something moves every frame is drawn. If those frames keep coming slowly on this device,
      // the picture is eased a step: first less sharp with a smaller shadow map, then without cast shadows.
      if(moving&&this.wasMoving&&dt>0&&dt<.09){
        this.slowN=(this.slowN||0)+1;this.slowSum=(this.slowSum||0)+dt;
        if(this.slowN>=48){const mean=this.slowSum/this.slowN;this.slowN=0;this.slowSum=0;this.slowRuns=mean>SLOW_FRAME?(this.slowRuns||0)+1:0;if(this.slowRuns>=2){this.slowRuns=0;this.easeQuality();}}
      }
      this.wasMoving=moving;
      if(Date.now()-this.worldAt>4000)this.refreshWorld();
      if(!this.resting){
        const p=this.player;
        if(this.passage){const v=dt*1.1;p.x+=Math.sin(this.passage.dir)*v;p.z+=Math.cos(this.passage.dir)*v;p.action='walk';p.speed=1.1;this.turn(p,this.passage.dir,dt);}
        else if(!p.sit&&this.joint?.kind!=='bed'){this.step(p,dt,this.companion==='sori'?1.15:2.18);this.moveKeys(dt);}
        this.residents(dt);
        for(const a of Object.values(this.people)){
          if(a.away||a.zone!==this.zone)continue;
          if(a.offroad)this.offroadStep(a,dt);
          else if(!a.sit)this.step(a,dt,a.id===this.companion||a.id===this.tempCompanion||a.mind.what==='come'?(besidePace[a.id]||besideDefault)*(a.mind.what==='come'?.62:1):paceOf[a.id]||1);
          this.seatStep(a,dt);
        }
        this.seatStep(p,dt);this.jointTick();this.encounterTick(dt);
        if(this.selected){const a=this.people[this.selected];if(a&&!this.joint)this.turn(p,toward(p,a),dt);}
        if(this.sim-this.lastWritten>2.5){this.lastWritten=this.sim;this.persist();}
      }
      this.runTimers();
      if(!this.alive)return;// a step may have left the scene (a path sign, the end of the day)
      this.paint(dt);this.interface();
    }
    inspect(){
      const data=a=>({x:a.x,z:a.z,action:a.action,heading:a.heading,visible:a.root.visible,zone:a.zone,lift:a.lift,gesture:this.sim-a.gestureAt<2.6?a.gesture:''});
      const intent=a=>{const m=a.mind||{};return {what:m.what,zone:m.zone||a.zone,place:m.place||'',station:m.station||'',since:+(this.sim-(m.since||0)).toFixed(1),
        until:Number.isFinite(m.until)?+(m.until-this.sim).toFixed(1):null,eta:Number.isFinite(m.eta)?+(m.eta-this.sim).toFixed(1):null,next:m.next||null,
        path:a.lastPath?{ok:a.lastPath.ok,n:a.lastPath.n,to:a.lastPath.to,ago:+(this.sim-a.lastPath.at).toFixed(1)}:null,left:a.path.length,
        pose:m.pose||'',shown:a.action,why:m.why||'',note:m.note||'',mode:m.mode||'',unseen:!!m.unseen,look:!!a.look,gesture:this.sim-a.gestureAt<2.6?a.gesture:''};};
      const map=this.map,p=this.player,area=this.areaAt(p),info=this.renderer.info.render;
      return {zone:this.zone,area:area?.id||null,place:area?.place||null,title:area?.title||'',player:data(p),
        people:Object.fromEntries(Object.entries(this.people).map(([id,a])=>[id,{...data(a),where:a.away?'away':a.mind.place||'',away:a.away,place2d:this.seen2d[id]||null,
          home:a.away,station:a.station?.id||'',intent:intent(a),notice:this.latch[id]?{near:this.latch[id].near,why:this.latch[id].why||'',asked:this.latch[id].n}:null}])),
        companion:this.companion,zoom:this.zoom,night:this.dark,greeting:this.greeting,encounter:this.encounter?{id:this.encounter.id,mode:this.encounter.mode,phase:this.encounter.phase}:null,
        selected:this.selected,chat:this.chat?.id||null,phase:this.joint?.phase||null,joint:this.joint?{kind:this.joint.kind,phase:this.joint.phase,with:this.joint.with||null,object:this.joint.object||null}:null,
        pending:this.pending?this.pending.kind==='resident'?this.pending.id:this.pending.kind:null,pendingTarget:this.pending,passage:!!this.passage,
        door:map.doors[0]?.at||null,doors:map.doors.map(d=>({id:d.id,to:d.to,toDoor:d.toDoor,at:d.at,arrive:d.arrive,label:d.label})),
        exits:map.exits.map(e=>({id:e.id,sign:e.sign,stand:e.stand,arrive:e.arrive,to:e.to,label:e.label})),
        objects:map.objects.map(o=>({id:o.id,label:o.label,action:o.action,at:o.at,stand:o.stand,seat:o.seat})),
        stations:map.stations.map(s=>({id:s.id,place:s.place,x:s.x,z:s.z,pose:s.pose,seat:s.seat})),
        seats:map.seats,bounds:map.bounds,camera:{x:this.focus.x,z:this.focus.z,span:this.span,locked:!!this.pinLocked},
        resting:!!this.resting,speech:this.speech?.text||null,line:this.chat?this.sayLine.textContent:null,action:this.chat?.action||null,
        world:{...this.world},fx:this.fx?.kind||null,from:this.state.from||null,met:this.met,modern:this.modern,
        stats:{calls:info.calls,triangles:info.triangles,frame:info.frame,painted:this.frames,sim:this.sim,quality:this.quality||0,ratio:this.renderer.getPixelRatio()}};
    }
    back(){
      if(this.resting)return false;
      if(this.joint)return this.cancelJoint();
      if(this.selected||this.pending||this.passage||this.chat){this.endSelection();this.cancelPending();return true;}
      return false;
    }
    dispose(){
      try{for(const id of Object.keys(this.people||{}))window.KkulDialogue?.cancel('field/'+id);}catch{}
      this.talks={};
      this.alive=false;this.timers=[];cancelAnimationFrame(this.raf);
      if(this.map)this.persist();
      this.clearChat();
      try{window.KkulRhythm?.leave?.();}catch{}
      this.observer?.disconnect();for(const op of this.cleaners)op();this.cleaners=[];
      if(this.fx){this.scene.remove(this.fx.obj);this.fx.obj.geometry.dispose();this.fx.obj.material.dispose();this.fx=null;}
      const materials=new Set(),geometries=new Set(),textures=new Set();
      const collect=o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);};
      for(const s of this.scenes.values())s?.group.traverse(collect);
      this.scene?.traverse(collect);
      for(const a of [this.player,...Object.values(this.people||{})])if(a)try{Kkul3Actors.dispose(a.body);}catch{}
      materials.forEach(m=>{for(const val of Object.values(m))if(val?.isTexture)textures.add(val);m.dispose();});
      geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());
      try{Kkul3Actors.releasePortraits?.(this.renderer);}catch{}
      this.sun?.shadow?.map?.dispose();this.renderer?.dispose();this.renderer?.forceContextLoss();
      overlay.classList.remove('rv-dark','rv-talking','rv-big');overlay.replaceChildren();
    }
  }
  function leave(){serial++;game?.dispose();game=null;}
  function reset(){try{localStorage.removeItem(storage);return true;}catch{return false;}}
  return {mount(c){config=c;overlay=document.querySelector('#threeVillageOv');},
    open,leave,reset,supported,residents:()=>VILLAGE_3D_ON?Object.keys(names):[],origin:()=>game?.state.from||read().from||null,
    back:()=>game?.back()||false,inspect:()=>game?.inspect()||null,project:(x,z,y=0)=>game?.project(x,z,y),walkable:(x,z)=>!!game?.map?.canWalk(x,z),
    /* what a press at this screen point would land on (for checks; it does nothing) */
    hit:(x,y)=>{const t=game?.pick(x,y),f=game?.floor(x,y);return t?{kind:t.kind,id:t.id??null,index:t.index??null,x:f?.x??null,z:f?.z??null}:null;}};
})();
