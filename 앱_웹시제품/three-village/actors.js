/* Characters come from the same glTF bytes as the editable GLBs in 아트원본/물가마을.
   Coordinates are metres; +Z is a character's front and the origin is between its feet.
   pose() rebuilds every joint each frame from its rest transform: base action clip, then the
   emotion stance, gaze and one-shot gesture on top, then a short crossfade when the action changes. */
(function () {
  'use strict';
  const resources = new WeakMap();
  const poses = new WeakMap();
  const palette = {
    oat:['dec4a0','bd9b79','f8e5c3'], chestnut:['b18265','8d6357','e4bc92'],
    peach:['eeb6a1','c28f81','ffdec0'], slate:['a0a0ac','76768a','d8d5d0'],
    mint:['a7ba9f','829784','dce4c7'], snow:['f2e9d7','c5bcae','fff3df']
  };
  const fabrics = {
    overalls:['668e9e','abc4bd'],knit:['ac785f','e1b286'],dress:['b78089','eed0ad'],
    raincoat:['799873','c1c992'],pajamas:['9791ad','d9cee0']
  };
  const stock = {species:'rabbit',fur:'oat',eyes:'dot',hair:'smooth',ears:'natural',
    face:'round',outfit:'overalls',accessory:'none',expression:'plain'};
  const types = {SCALAR:1,VEC3:3,VEC4:4};

  /* ---- names ---- */
  const EMOTIONS = ['plain','happy','joy','laugh','shy','surprised','sad','worried','thinking','sleepy'];
  const EMOTION_ALIAS = {neutral:'plain',calm:'plain',none:'plain',smile:'happy',glad:'happy',content:'happy',
    excited:'joy',delight:'joy',giggle:'laugh',embarrassed:'shy',blush:'shy',shock:'surprised',surprise:'surprised',
    unhappy:'sad',tired:'sleepy',drowsy:'sleepy',concern:'worried',anxious:'worried',curious:'thinking',think:'thinking'};
  const LOOPS = ['tend','read','sip','look'];
  const ACTIONS = ['idle','walk','sit','rise','sleep','wave',...LOOPS];
  const GESTURES = ['wave','nod','shake','point','pick','sip','stretch','yawn','cheer'];
  const ACTION_ALIAS = {run:'walk',move:'walk',follow:'walk',greet:'wave',hello:'wave',sitting:'sit',seat:'sit',
    stand:'idle',standup:'rise',nap:'sleep',rest:'sleep',talk:'idle',turn:'idle',wait:'idle',
    gaze:'look',watch:'look',garden:'tend',work:'tend',crouch:'tend',drink:'sip',tea:'sip',book:'read'};
  const GESTURE_INFO = {
    wave:{clip:'wave'}, nod:{}, shake:{}, point:{},
    pick:{prop:'Pebble',from:.45,to:.97},
    sip:{prop:'Cup',from:0,to:1,face:{eyes:'closed'},faceFrom:.3,faceTo:.68},
    stretch:{face:{eyes:'squeeze',mouth:'o'},faceFrom:.25,faceTo:.72},
    yawn:{face:{eyes:'closed',mouth:'o',mouthScale:1.45},faceFrom:.2,faceTo:.8},
    cheer:{face:{eyes:'arc',mouth:'open',blush:1},faceFrom:0,faceTo:1}
  };
  /* Face recipes: one eye shape, one mouth, optional brows, blush and drops. glance moves the eyes in eye-sizes. */
  const FACES = {
    plain:{eyes:'open'},
    happy:{eyes:'arc',mouth:'smile'},
    joy:{eyes:'arc',mouth:'open',blush:1},
    laugh:{eyes:'squeeze',mouth:'laugh',blush:1},
    shy:{eyes:'open',glance:[-.32,-.3],mouth:'wobble',blush:1,brow:'soft'},
    surprised:{eyes:'open',scale:[1.3,1.36],mouth:'o',brow:'up'},
    sad:{eyes:'open',scale:[1,.82],glance:[0,-.18],mouth:'frown',brow:'sad',tear:1},
    worried:{eyes:'open',scale:[.94,.94],mouth:'wobble',brow:'worry',sweat:1},
    thinking:{eyes:'open',glance:[.34,.36],mouth:'hmm',brow:'think'},
    sleepy:{eyes:'half',mouth:'small'}
  };
  /* Body language that carries the feeling at village distance. pitch>0 bows the head, roll tilts it,
     armUp raises both arms outward, armFwd brings them forward (negative), lean bows the body forward,
     ant lowers Sori's antennae, hop and shake are small rhythmic moves. */
  const STANCES = {
    plain:{},
    happy:{roll:-.07,ant:-.12,cap:.6},
    joy:{pitch:-.1,armUp:.38,ant:-.25,hop:.022,cap:1},
    laugh:{pitch:-.14,armFwd:-.25,shake:.06,ant:-.2,hop:.012,cap:.5},
    shy:{pitch:.2,roll:.16,yaw:-.18,armFwd:-.45,armIn:-.3,ant:.25},
    surprised:{pitch:-.14,lean:-.07,armUp:.5,ant:-.35},
    sad:{pitch:.27,lean:.07,armIn:-.12,ant:.55},
    worried:{pitch:.08,roll:-.09,armFwd:-.5,armIn:-.32,ant:.3},
    thinking:{pitch:-.15,roll:.17,yaw:.12,chin:1,ant:-.05},
    sleepy:{pitch:.22,roll:.11,lean:.03,ant:.5}
  };
  const STANCE_KEYS = ['pitch','roll','yaw','armUp','armFwd','armIn','lean','ant','hop','shake','chin','cap'];
  const MOTION = ['Actor','Body','Head','Face','Cap','Shell','Sole','ArmL','ArmR','FootL','FootR','AntennaL','AntennaR','Cup','Book','Pebble'];

  function emotionOf(name){
    const n=String(name||'').toLowerCase();
    return EMOTIONS.includes(n)?n:(EMOTION_ALIAS[n]||'plain');
  }

  function openAsset(THREE, id) {
    const b64 = window.Kkul3ActorGLB?.[id];
    if (!b64) throw new Error('Missing character GLB '+id);
    const raw = atob(b64), buffer = new ArrayBuffer(raw.length), bytes = new Uint8Array(buffer);
    for (let i=0;i<raw.length;i++) bytes[i] = raw.charCodeAt(i);
    const header = new DataView(buffer), jsonLength = header.getUint32(12,true);
    if(header.getUint32(0,true)!==0x46546c67 || header.getUint32(4,true)!==2) throw new Error('Invalid character GLB '+id);
    const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLength)));
    const base = 28+jsonLength;
    const arrays = doc.accessors.map(a=>{
      const view=doc.bufferViews[a.bufferView], n=a.count*types[a.type];
      const ctor=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:Uint8Array;
      return new ctor(buffer,base+(view.byteOffset||0)+(a.byteOffset||0),n);
    });
    const geometries=doc.meshes.map(mesh=>{
      const primitive=mesh.primitives[0], geo=new THREE.BufferGeometry();
      for (const [gltf,name] of [['POSITION','position'],['NORMAL','normal']]) {
        const i=primitive.attributes[gltf], a=doc.accessors[i];
        geo.setAttribute(name,new THREE.BufferAttribute(arrays[i],types[a.type],!!a.normalized));
      }
      // Colour bytes are pigment (r,g,b) and a baked soft shade (a): how open that spot is to the air around it.
      // The pigment is kept apart so the player's dyes can be matched exactly; what is drawn is pigment x shade.
      const ink=arrays[primitive.attributes.COLOR_0];
      geo.userData.ink=ink;
      geo.setAttribute('color',new THREE.BufferAttribute(shaded(ink),4,true));
      geo.setIndex(new THREE.BufferAttribute(arrays[primitive.indices],1));
      geo.computeBoundingSphere();
      return geo;
    });
    const animations={}, ends={};
    for (const clip of doc.animations) {
      let end=0;
      const tracks=clip.channels.map(c=>{
        const s=clip.samplers[c.sampler], times=arrays[s.input];
        end=Math.max(end,times[times.length-1]);
        return {node:doc.nodes[c.target.node].name,path:c.target.path,times,values:arrays[s.output]};
      });
      animations[clip.name]=tracks;ends[clip.name]=end||1;
    }
    return {doc,geometries,animations,ends,material:new THREE.MeshLambertMaterial({
      vertexColors:true,side:THREE.DoubleSide
    })};
  }
  function shared(THREE,id) {
    let cache=resources.get(THREE);
    if (!cache) {cache=new Map();resources.set(THREE,cache);}
    if (!cache.has(id)) cache.set(id,openAsset(THREE,id));
    return cache.get(id);
  }

  function linearBytes(hex) {
    return [0,2,4].map(i=>{
      const c=parseInt(hex.slice(i,i+2),16)/255;
      return Math.round(255*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4));
    });
  }
  function shaded(ink){
    const out=new Uint8Array(ink.length);
    for(let i=0;i<ink.length;i+=4){
      const k=ink[i+3]/255;
      out[i]=Math.round(ink[i]*k);out[i+1]=Math.round(ink[i+1]*k);out[i+2]=Math.round(ink[i+2]*k);out[i+3]=255;
    }
    return out;
  }
  function dye(geometry, replacements) {
    if(!replacements.size) return geometry;
    const attr=geometry.attributes.color, src=geometry.userData.ink||attr.array;
    let dest;
    for(let i=0;i<src.length;i+=4){
      const rgb=replacements.get((src[i]<<16)|(src[i+1]<<8)|src[i+2]);
      if(rgb){
        if(!dest)dest=attr.array.slice();
        const k=src[i+3]/255;
        dest[i]=Math.round(rgb[0]*k);dest[i+1]=Math.round(rgb[1]*k);dest[i+2]=Math.round(rgb[2]*k);
      }
    }
    if(!dest)return geometry;
    // Share positions, normals and indices. Only the player's pigment attribute is unique.
    const copy=new geometry.constructor();
    for(const [name,attribute] of Object.entries(geometry.attributes))copy.setAttribute(name,attribute);
    copy.setIndex(geometry.index);
    copy.setAttribute('color',new attr.constructor(dest,4,true));
    copy.boundingSphere=geometry.boundingSphere;
    return copy;
  }
  function create(THREE,id,appearance) {
    const asset=shared(THREE,id), avatar=id==='player'?{...stock,...(appearance||window.KkulAvatar?.get?.())}:stock;
    const replaces=new Map();
    if(id==='player'){
      const keys=[...palette.oat,...fabrics.overalls];
      const values=[...(palette[avatar.fur]||palette.oat),...(fabrics[avatar.outfit]||fabrics.overalls)];
      keys.forEach((k,i)=>{if(k!==values[i]){
        const [r,g,b]=linearBytes(k);replaces.set((r<<16)|(g<<8)|b,linearBytes(values[i]));
      }});
    }
    const by={}, personalGeometries=[], nodes=asset.doc.nodes.map(n=>{
      const original=asset.geometries[n.mesh],geometry=original?dye(original,replaces):null;
      if(geometry&&geometry!==original)personalGeometries.push(geometry);
      const obj=geometry?new THREE.Mesh(geometry,asset.material):new THREE.Group();
      obj.name=n.name;
      obj.position.fromArray(n.translation||[0,0,0]);obj.quaternion.fromArray(n.rotation||[0,0,0,1]);
      if(n.name==='Actor'&&n.scale)obj.scale.fromArray(n.scale);
      if(n.name.startsWith('Lid')) obj.visible=false;
      if(n.extras?.when) obj.visible=Object.entries(n.extras.when).every(([k,v])=>avatar[k]===v);
      // Expression parts and hand props start hidden; the plain mouth is the resting face.
      if(n.extras?.prop||(n.extras?.face&&n.name!=='Mouth_plain')) obj.visible=false;
      if(n.name.startsWith('Ear_')){
        if(avatar.ears==='small')obj.scale.set(.85,.56,.90);
        if(avatar.ears==='fold'&&n.name.endsWith('_R')) {obj.rotation.z=-1.12;obj.rotation.x=.42;}
      }
      // The eyelid shapes and iris size also follow the saved avatar, e.g. sleepy vs bright.
      if(id==='player'&&n.name.startsWith('Eye')&&avatar.eyes==='bright')obj.scale.set(1.16,1.17,1);
      if(id==='player'&&n.name==='Head'&&avatar.expression==='curious')obj.rotation.z=-.1;
      if(id==='player'&&n.name==='Face'&&avatar.expression==='blush')obj.scale.x=1.035;
      obj.castShadow=!!geometry;
      by[n.name]=obj;
      return obj;
    });
    asset.doc.nodes.forEach((n,i)=>{for(const child of n.children||[])nodes[i].add(nodes[child]);});
    const root=new THREE.Group();root.name=id;root.add(nodes[0]);
    // Every joint any clip moves, plus the ones the runtime turns, is rebuilt from rest each frame.
    const motionNames=new Set(MOTION);
    for(const tracks of Object.values(asset.animations))for(const t of tracks)motionNames.add(t.node);
    const base=new Map(), motion=[];
    for(const name of motionNames){
      const o=by[name];if(!o)continue;
      base.set(name,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()});
      motion.push({o,rest:base.get(name),sp:new THREE.Vector3(),sq:new THREE.Quaternion(),ss:new THREE.Vector3()});
    }
    const faceRest={};
    for(const name of Object.keys(by))if(/^(Eye|Lid|Brow|Arc|Squeeze)[LR]$/.test(name))
      faceRest[name]={p:by[name].position.clone(),s:by[name].scale.clone(),z:by[name].rotation.z};
    let eyeH=.05;
    const eyeGeo=by.EyeL?.geometry;
    if(eyeGeo){eyeGeo.computeBoundingBox();eyeH=eyeGeo.boundingBox.max.y-eyeGeo.boundingBox.min.y;}
    const kind=by.Shell?'snail':by.Cap?'acorn':'animal';
    const faceParts=Object.values(by).filter(o=>{const n=asset.doc.nodes.find(d=>d.name===o.name);return n?.extras?.face;});
    const props=['Cup','Book','Pebble'].map(n=>by[n]).filter(Boolean);
    const stance={};for(const k of STANCE_KEYS)stance[k]=0;
    poses.set(root,{THREE,id,avatar,asset,by,base,motion,faceRest,faceParts,props,eyeH,kind,personalGeometries,
      time:null,clock:0,started:0,startedClock:0,action:'idle',seated:false,gait:0,lastYaw:null,disposed:false,
      fade:1,fadeDur:.22,look:{yaw:0,pitch:0},stance,gesture:null,gestureClock:0,
      q:new THREE.Quaternion(),q2:new THREE.Quaternion(),qi:new THREE.Quaternion(),v:new THREE.Vector3(),v2:new THREE.Vector3(),
      e:new THREE.Euler(0,0,0,'YXZ')});
    return root;
  }

  /* ---- sampling ---- */
  function sample(st,track,t){
    const {times,values,path}=track,n=times.length;
    let i=0;
    while(i<n-2&&times[i+1]<t)i++;
    const span=times[i+1]-times[i],u=n<2||span<=0?0:Math.min(1,Math.max(0,(t-times[i])/span));
    if(path==='rotation'){
      st.q.fromArray(values,4*i);
      if(n>1){st.q2.fromArray(values,4*(i+1));st.q.slerp(st.q2,u);}
      return st.q;
    }
    st.v.fromArray(values,3*i);
    if(n>1)st.v.lerp(st.v2.fromArray(values,3*(i+1)),u);
    return st.v;
  }
  /* Absolute (replace) or additive (rest-relative, weighted) application of one clip. */
  function apply(st,clip,t,weight,additive){
    const tracks=st.asset.animations[clip];if(!tracks)return false;
    for(const track of tracks){
      const o=st.by[track.node],rest=st.base.get(track.node);
      if(!o||!rest)continue;
      const v=sample(st,track,t);
      if(track.path==='rotation'){
        if(additive){
          st.q2.copy(rest.q).invert().multiply(v);   // delta from rest
          st.qi.identity().slerp(st.q2,weight);
          o.quaternion.multiply(st.qi);
        }else if(weight>=1)o.quaternion.copy(v);
        else o.quaternion.slerp(v,weight);
      }else if(track.path==='scale'){
        if(additive)o.scale.set(o.scale.x*(1+(v.x/rest.s.x-1)*weight),o.scale.y*(1+(v.y/rest.s.y-1)*weight),o.scale.z*(1+(v.z/rest.s.z-1)*weight));
        else if(weight>=1)o.scale.copy(v);
        else o.scale.lerp(v,weight);
      }else{
        if(additive)o.position.addScaledVector(v.sub(rest.p),weight);
        else if(weight>=1)o.position.copy(v);
        else o.position.lerp(v,weight);
      }
    }
    return true;
  }
  /* Turn the head (Sori, the player) or, for Tori who is all body, bow and turn the body and slide the face. */
  function turnHead(st,pitch,yaw,roll){
    const {by,e,q}=st;
    if(!pitch&&!yaw&&!roll)return;
    if(by.Head){
      const hy=Math.max(-1,Math.min(1,yaw)),rest=yaw-hy;
      by.Head.quaternion.multiply(q.setFromEuler(e.set(pitch,hy,roll,'YXZ')));
      if(rest&&by.Body)by.Body.quaternion.multiply(q.setFromEuler(e.set(0,Math.max(-.45,Math.min(.45,rest)),0,'YXZ')));
      return;
    }
    if(by.Body)by.Body.quaternion.multiply(q.setFromEuler(e.set(
      Math.max(-.2,Math.min(.24,pitch*.5)),Math.max(-.62,Math.min(.62,yaw*.62)),roll*.7,'YXZ')));
    if(by.Face)by.Face.quaternion.multiply(q.setFromEuler(e.set(
      Math.max(-.14,Math.min(.16,pitch*.45)),Math.max(-.3,Math.min(.3,yaw*.36)),0,'YXZ')));
  }
  function armTurn(st,side,x,z){
    const o=st.by['Arm'+side];if(!o||(!x&&!z))return;
    o.quaternion.multiply(st.q.setFromEuler(st.e.set(x,0,side==='R'?z:-z,'XYZ')));
  }
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

  function pose(root,step={}) {
    const st=poses.get(root);if(!st||st.disposed)return;
    const {by,id,base,avatar,asset}=st, t=Number(step.time)||0;
    const dt=st.time===null||t===0?1/60:Math.min(.09,Math.max(0,t-st.time));st.time=t;
    st.clock+=dt;
    const snap=!!step.snap;
    // Action: aliases, then a gesture name used as an action plays once over idle.
    let requested=String(step.action||'idle');
    let clip=ACTION_ALIAS[requested]||requested, implicitGesture=null;
    if(!asset.animations[clip]||!ACTIONS.includes(clip)){
      if(GESTURE_INFO[clip]&&clip!=='wave'&&clip!=='sip')implicitGesture=clip;
      clip='idle';
    }
    const seated=clip==='sip'?step.seated!==false:!!step.seated&&clip!=='sit'&&clip!=='rise'&&clip!=='sleep'&&clip!=='walk';
    if(st.action!==clip||st.seated!==seated){
      for(const m of st.motion){m.sp.copy(m.o.position);m.sq.copy(m.o.quaternion);m.ss.copy(m.o.scale);}
      st.fade=snap||st.time===null?1:0;st.fadeDur=clip==='sit'||clip==='rise'?.14:.22;
      st.action=clip;st.seated=seated;st.started=t;st.startedClock=st.clock;
    }
    const elapsed=Math.max(0,st.clock-st.startedClock), speed=Number.isFinite(step.speed)?step.speed:1;
    st.gait+=dt*Math.min(2.0,Math.max(.63,speed));
    // 1. rest
    for(const m of st.motion){m.o.position.copy(m.rest.p);m.o.quaternion.copy(m.rest.q);m.o.scale.copy(m.rest.s);}
    // 2. base action
    const end=asset.ends[clip]||1;
    const progress=Number.isFinite(step.progress)?Math.max(0,Math.min(1,step.progress)):null;
    let moment;
    if(clip==='walk')moment=st.gait%end;
    else if(clip==='idle'||clip==='sleep')moment=t%end;
    else if(LOOPS.includes(clip)){const lt=t>0&&t>=st.started?t-st.started:elapsed;moment=lt%end;}
    else if(clip==='sit')moment=progress!==null?end*progress:Math.min(elapsed,end);
    else if(clip==='rise')moment=Math.min(progress!==null?end*progress:end,elapsed);
    else moment=Math.min(elapsed,end);
    if(seated&&asset.animations.sit)apply(st,'sit',asset.ends.sit,1,false);
    apply(st,clip,moment,1,false);
    // Feet that clearly swap and lift at walking pace; Sori stretches forward and gathers instead.
    if(clip==='walk'&&st.kind!=='snail'&&by.FootL){
      const phase=st.gait/.8*Math.PI*2;
      for(const [side,sign] of [['L',1],['R',-1]]){
        const foot=by['Foot'+side],r=base.get('Foot'+side),s=Math.sin(phase)*sign;
        foot.position.y=r.p.y+.062*Math.max(0,s);
        foot.position.z=r.p.z+.12*s;
      }
    }
    const crawl=clip==='walk'?Math.sin(st.gait*7.85):0;
    if(by.Sole){
      by.Sole.scale.z*=1+.13*crawl;by.Sole.scale.x*=1-.05*crawl;
      if(clip==='walk'&&st.kind==='snail'){
        by.Body.scale.multiply(st.v2.set(1-.025*crawl,1-.03*crawl,1+.06*crawl));
        if(by.Head)by.Head.position.z+=.03*crawl;
        if(by.Shell)by.Shell.position.z-=.015*crawl;
      }
    }
    // 3. feeling in the body (eased), 4. gaze (eased), 5. gesture (additive)
    const emotion=emotionOf(step.emotion);
    const resting=emotion==='plain'&&id==='player'&&avatar.expression==='grin'?'happy':emotion;
    const target=STANCES[resting]||{}, ease=snap?1:1-Math.exp(-dt*5);
    for(const k of STANCE_KEYS)st.stance[k]+=((target[k]||0)-st.stance[k])*ease;
    // Portraits (snap) hold still: no hop, shake or flutter, so blink frames line up exactly.
    const sv=st.stance, beat=snap?0:t||st.clock, calm=clip==='sleep';
    if(!calm){
      let pitch=(sv.pitch+sv.shake*Math.sin(beat*15))*(step.portrait?.5:1),roll=sv.roll;
      turnHead(st,pitch,sv.yaw,roll);
      if(clip==='idle'||clip==='look'){
        armTurn(st,'L',sv.armFwd,sv.armUp+sv.armIn);armTurn(st,'R',sv.armFwd-1.05*sv.chin,sv.armUp+sv.armIn-.35*sv.chin);
        if(sv.lean&&by.Body)by.Body.quaternion.multiply(st.q.setFromEuler(st.e.set(sv.lean,0,0,'YXZ')));
        if(sv.hop&&by.Actor)by.Actor.position.y+=sv.hop*Math.abs(Math.sin(beat*8.5));
      }
      // Tori lifts the brim of her cap when she is pleased.
      if(sv.cap&&by.Cap){
        by.Cap.quaternion.multiply(st.q.setFromEuler(st.e.set(-.2*sv.cap,0,-.1*sv.cap,'XYZ')));by.Cap.position.y+=.03*sv.cap;
      }
    }
    const want=step.look&&typeof step.look==='object'?step.look:null;
    // A target behind the back keeps the side the head is already turned to instead of swinging through the front.
    let ty=want&&Number.isFinite(+want.yaw)?wrap(+want.yaw):0;
    if(Math.abs(ty)>2.2)ty=(Math.sign(st.look.yaw)||Math.sign(ty))*1.4;
    ty=Math.max(-1.4,Math.min(1.4,ty));
    const tp=want&&Number.isFinite(+want.pitch)?Math.max(-.4,Math.min(.45,+want.pitch)):0;
    const lk=snap?1:1-Math.exp(-dt*7);
    st.look.yaw+=(ty-st.look.yaw)*lk;st.look.pitch+=(tp-st.look.pitch)*lk;
    if(!calm)turnHead(st,-st.look.pitch,st.look.yaw,0);
    // Gesture: step.gesture with step.gestureAt (sim time it started); without gestureAt it starts now.
    let g=step.gesture&&GESTURE_INFO[step.gesture]?step.gesture:implicitGesture;
    if(g!==st.gesture){st.gesture=g;st.gestureClock=implicitGesture?st.startedClock:st.clock;}
    let gFace=null;
    for(const p of st.props)p.visible=false;
    if(clip==='read'&&by.Book)by.Book.visible=true;
    if(clip==='sip'&&by.Cup){
      by.Cup.visible=true;
      const f=moment/end;if(f>.33&&f<.6)gFace={eyes:'closed'};
    }
    if(g&&!calm){
      const info=GESTURE_INFO[g],gclip=info.clip||'gesture_'+g,dur=asset.ends[gclip];
      if(dur){
        const gt=implicitGesture?elapsed:(t>0&&Number.isFinite(step.gestureAt)?t-step.gestureAt:st.clock-st.gestureClock);
        if(gt>=0&&gt<=dur){
          const w=smooth(gt/.16)*smooth((dur-gt)/.2);
          apply(st,gclip,gt,w,true);
          const f=gt/dur;
          if(info.prop&&by[info.prop]&&f>=info.from&&f<=info.to)by[info.prop].visible=true;
          if(info.face&&f>=info.faceFrom&&f<=info.faceTo)gFace=info.face;
        }
      }
    }
    // Antennae: flutter, droop when tired or sad, perk up when surprised.
    if(by.AntennaL){
      const flutter=clip==='sleep'?-.32:clip==='wave'||g==='wave'?.13*Math.sin(elapsed*8):.035*Math.sin(beat*1.7);
      const droop=clip==='sleep'?.4:sv.ant;
      by.AntennaL.quaternion.multiply(st.q.setFromEuler(st.e.set(droop,0,flutter,'XYZ')));
      by.AntennaR.quaternion.multiply(st.q.setFromEuler(st.e.set(droop,0,-flutter*.6,'XYZ')));
    }
    // Crossfade from the pose shown before the action changed.
    if(st.fade<1){
      st.fade=Math.min(1,st.fade+dt/st.fadeDur);
      const f=smooth(st.fade);
      for(const m of st.motion){
        m.o.position.lerpVectors(m.sp,m.o.position,f);m.o.scale.lerpVectors(m.ss,m.o.scale,f);
        st.q.copy(m.sq).slerp(m.o.quaternion,f);m.o.quaternion.copy(st.q);
      }
    }
    // Tori's face slides around a body that is wider than it is deep; keep it on the surface.
    if(st.kind==='acorn'&&by.Face){
      const yaw=2*Math.atan2(by.Face.quaternion.y,by.Face.quaternion.w);
      by.Face.scale.z=1+.2*Math.sin(yaw)**2;
    }
    face(st,resting,gFace,step,t,clip);
    if(Number.isFinite(step.heading)){
      const a=step.heading;
      if(st.lastYaw===null||snap)root.rotation.y=a;
      else root.rotation.y+=Math.atan2(Math.sin(a-root.rotation.y),Math.cos(a-root.rotation.y))*(1-Math.exp(-dt*15));
      st.lastYaw=a;
    }
  }

  function blinkAt(id,t){
    const phase=(t+(id==='sori'?1.9:id==='tori'?.42:.42))%4.1;
    return {closed:phase<.13,next:phase<.13?.13-phase:4.1-phase};
  }
  function face(st,emotion,override,step,t,clip){
    const {by,avatar,id,faceRest,eyeH}=st;
    const recipe={...(FACES[emotion]||FACES.plain),...(override||{})};
    const sleepyEyes=id==='player'&&avatar.eyes==='sleepy';
    let eyes=recipe.eyes;
    const blink=typeof step.blink==='boolean'?step.blink:blinkAt(id,t).closed;
    if(clip==='sleep')eyes='closed';
    else if((eyes==='open'||eyes==='half')&&blink)eyes='closed';
    else if(eyes==='open'&&sleepyEyes&&emotion!=='surprised')eyes='closed';
    // Older data without the parts: fall back to the eyelid trick.
    if(eyes==='squeeze'&&!by.SqueezeL)eyes='arc';
    for(const o of st.faceParts)o.visible=false;
    const legacyArc=eyes==='arc'&&!by.ArcL;
    for(const side of ['L','R']){
      const eye=by['Eye'+side],lid=by['Lid'+side],r=faceRest['Eye'+side],lr=faceRest['Lid'+side];
      if(!eye||!lid)continue;
      eye.visible=eyes==='open'||eyes==='half';
      lid.visible=eyes==='closed'||eyes==='half'||legacyArc;
      lid.rotation.z=legacyArc?(side==='L'?.17:-.17):lr?lr.z:0;
      if(r){
        const s=recipe.scale||[1,1],g=recipe.glance||[0,0],w=r.s.x;
        eye.scale.set(r.s.x*s[0],r.s.y*s[1]*(eyes==='half'?.5:1),r.s.z);
        eye.position.set(r.p.x+g[0]*eyeH*.8*w,r.p.y+g[1]*eyeH+(eyes==='half'?-eyeH*.2:0),r.p.z+(g[0]||g[1]?.003:0));
      }
      if(eyes==='arc'&&by['Arc'+side])by['Arc'+side].visible=true;
      if(eyes==='squeeze'&&by['Squeeze'+side])by['Squeeze'+side].visible=true;
      const brow=by['Brow'+side],br=faceRest['Brow'+side];
      if(brow&&br&&recipe.brow){
        const inner=side==='L'?1:-1;
        const [lift,tilt]=({up:[.45,0],sad:[.02,.38],worry:[.1,.46],soft:[0,.22],
          think:side==='R'?[.32,-.12*inner]:[-.05,.05]})[recipe.brow]||[0,0];
        brow.visible=true;brow.position.copy(br.p);brow.position.y+=lift*eyeH;brow.rotation.z=tilt*inner;
      }
    }
    const mouth=by['Mouth_'+(recipe.mouth||'plain')]||by.Mouth_plain;
    if(mouth){
      mouth.visible=true;
      const k=recipe.mouthScale||1;mouth.scale.set(k,k,1);
    }
    const blush=recipe.blush||(id==='player'&&avatar.expression==='blush'&&emotion!=='sad');
    if(blush){if(by.BlushL)by.BlushL.visible=true;if(by.BlushR)by.BlushR.visible=true;}
    if(recipe.tear&&by.Tear)by.Tear.visible=true;
    if(recipe.sweat&&by.Sweat)by.Sweat.visible=true;
  }

  function dispose(group) {
    const state=poses.get(group);if(!state||state.disposed)return;
    state.disposed=true;
    for(const g of state.personalGeometries)g.dispose();
    poses.delete(group);
  }

  /* ---- what each model supports ---- */
  const docs=new Map();
  function docOf(id){
    if(docs.has(id))return docs.get(id);
    let doc=null;
    try{
      const b64=window.Kkul3ActorGLB?.[id];
      if(b64){
        const head=atob(b64.slice(0,28)),jl=head.charCodeAt(12)|head.charCodeAt(13)<<8|head.charCodeAt(14)<<16|head.charCodeAt(15)<<24;
        const raw=atob(b64.slice(0,Math.ceil((20+jl)/3)*4)),bytes=new Uint8Array(20+jl);
        for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
        doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20)));
      }
    }catch{doc=null;}
    docs.set(id,doc);return doc;
  }
  /* actions(id) -> every supported action and gesture name; actions(id,'action'|'gesture'|'emotion') -> one list. */
  function actions(id,kind){
    const doc=docOf(id);if(!doc)return [];
    const clips=new Set((doc.animations||[]).map(a=>a.name));
    const acts=ACTIONS.filter(a=>clips.has(a)),gest=GESTURES.filter(g=>clips.has(GESTURE_INFO[g].clip||'gesture_'+g));
    const faces=doc.nodes.some(n=>n.name==='Mouth_smile')?EMOTIONS.slice():['plain','happy','sleepy'];
    if(kind==='action')return acts;
    if(kind==='gesture')return gest;
    if(kind==='emotion')return faces;
    return [...new Set([...acts,...gest])];
  }

  /* ---- portraits: the same model, head and shoulders, drawn into a 2D canvas through the main renderer ---- */
  const studios=new WeakMap();
  const FRAME={tori:{bottom:.13,height:.8},sori:{bottom:.14,height:.72},player:{bottom:null,height:.8},
    mugi:{bottom:.2,height:.96},dot:{bottom:.16,height:.86},bami:{bottom:null,height:.96}};
  function studioFor(T,renderer){
    let s=studios.get(renderer);
    if(s&&s.T===T)return s;
    s={T,scene:new T.Scene(),cam:new T.OrthographicCamera(-1,1,1,-1,.05,30),rt:null,buf:null,
      models:new Map(),cache:new Map(),material:null,scratch:null,frames:new Map(),
      color:new T.Color(),vp:new T.Vector4(),sc:new T.Vector4(),box:new T.Box3(),tmp:new T.Box3()};
    s.scene.add(new T.HemisphereLight(0xfff6df,0xb8b1a4,1.8));
    const key=new T.DirectionalLight(0xfff0da,2.0);key.position.set(-2.2,3.6,5);s.scene.add(key);
    const fill=new T.DirectionalLight(0xe5edf0,.65);fill.position.set(3.5,1.5,1);s.scene.add(fill);
    studios.set(renderer,s);
    return s;
  }
  function appearanceKey(id,appearance){
    if(id!=='player')return '';
    const a={...stock,...(appearance||window.KkulAvatar?.get?.()||{})};
    return [a.species,a.fur,a.hair,a.face,a.ears,a.eyes,a.outfit,a.accessory,a.expression].join('/');
  }
  function portraitModel(s,id,appearance,akey){
    const key=id+'|'+akey;
    let m=s.models.get(key);
    if(m){s.models.delete(key);s.models.set(key,m);return m;}
    const root=create(s.T,id,appearance);
    if(!s.material)s.material=shared(s.T,id).material.clone();
    root.traverse(o=>{if(o.isMesh){o.material=s.material;o.castShadow=false;}});
    m={root,frame:null};
    s.models.set(key,m);
    while(s.models.size>4){const [k,old]=s.models.entries().next().value;s.models.delete(k);dispose(old.root);}
    return m;
  }
  function frameOf(s,m,id){
    if(m.frame)return m.frame;
    const T=s.T,root=m.root,st=poses.get(root);
    root.updateMatrixWorld(true);
    const box=s.box.makeEmpty();
    const head=st.by.Head;
    const target=head||root;
    target.traverseVisible(o=>{if(o.isMesh){
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      box.union(s.tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    }});
    const f=FRAME[id]||{bottom:null,height:.85};
    const bottom=f.bottom!==null?f.bottom:box.min.y-.13;
    m.frame={bottom,height:f.height,cx:(box.min.x+box.max.x)/2};
    return m.frame;
  }
  function portrait(o){
    try{
      const {THREE:T,renderer,id,canvas}=o||{};
      if(!T||!renderer||!canvas||typeof canvas.getContext!=='function'||!window.Kkul3ActorGLB?.[id])return false;
      const gl=renderer.getContext?.();if(!gl||gl.isContextLost?.())return false;
      const W=canvas.width|0,H=canvas.height|0;if(W<8||H<8)return false;
      const emotion=emotionOf(o.emotion),time=Number(o.time)||0,b=blinkAt(id,time);
      const blink=typeof o.blink==='boolean'?o.blink:b.closed;
      const facing=o.facing==='left'?-1:1;
      const akey=appearanceKey(id,o.appearance);
      const s=studioFor(T,renderer);
      const key=[id,akey,emotion,blink?1:0,W,H,facing].join('|');
      const ctx=canvas.getContext('2d');if(!ctx)return false;
      let print=s.cache.get(key),fresh=false;
      if(print){s.cache.delete(key);s.cache.set(key,print);}
      else{
        fresh=true;
        const m=portraitModel(s,id,o.appearance,akey);
        pose(m.root,{action:'idle',time:0,emotion,blink,snap:true,heading:0,portrait:true});
        const fr=frameOf(s,m,id);
        s.scene.add(m.root);
        const ss=Math.max(1,Math.min(2,Math.floor(1100/Math.max(W,H)))),RW=W*ss,RH=H*ss;
        const half=fr.height/2,aspect=W/H,cam=s.cam;
        cam.top=half;cam.bottom=-half;cam.left=-half*aspect;cam.right=half*aspect;cam.updateProjectionMatrix();
        const az=.36*facing,el=.12,cy=fr.bottom+half;
        cam.position.set(fr.cx+6*Math.sin(az)*Math.cos(el),cy+6*Math.sin(el),6*Math.cos(az)*Math.cos(el));
        cam.lookAt(fr.cx,cy,0);cam.updateMatrixWorld();
        if(!s.rt||s.rt.width!==RW||s.rt.height!==RH){
          s.rt?.dispose();
          s.rt=new T.WebGLRenderTarget(RW,RH,{depthBuffer:true});
          s.srgb=renderer.capabilities?.isWebGL2!==false;
          if(s.srgb)s.rt.texture.colorSpace=T.SRGBColorSpace;
          s.buf=new Uint8ClampedArray(RW*RH*4);s.img=new ImageData(RW,RH);
          s.scratch=document.createElement('canvas');s.scratch.width=RW;s.scratch.height=RH;
        }
        // Save every renderer state touched here and put it back, whatever happens.
        const prevTarget=renderer.getRenderTarget(),prevAuto=renderer.autoClear,prevAlpha=renderer.getClearAlpha();
        renderer.getClearColor(s.color);renderer.getViewport(s.vp);renderer.getScissor(s.sc);
        const prevScissor=renderer.getScissorTest(),prevColor=s.color.getHex(T.LinearSRGBColorSpace);
        try{
          renderer.setRenderTarget(s.rt);renderer.setScissorTest(false);
          renderer.setClearColor(0x000000,0);renderer.autoClear=true;
          renderer.clear(true,true,true);renderer.render(s.scene,cam);
          renderer.readRenderTargetPixels(s.rt,0,0,RW,RH,s.buf);
        }finally{
          renderer.setRenderTarget(prevTarget);
          s.color.setHex(prevColor,T.LinearSRGBColorSpace);renderer.setClearColor(s.color,prevAlpha);
          renderer.autoClear=prevAuto;renderer.setViewport(s.vp);renderer.setScissor(s.sc);renderer.setScissorTest(prevScissor);
          s.scene.remove(m.root);
        }
        // Rows come back bottom-up; flip them, convert to sRGB if the target could not, and downsample.
        const img=s.img,src=s.buf,dst=img.data,row=RW*4;
        const lut=s.srgb?null:(s.lut||(s.lut=Uint8ClampedArray.from({length:256},(_,i)=>{const c=i/255;return 255*(c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055);})));
        for(let y=0;y<RH;y++){
          const a=(RH-1-y)*row,bb=y*row;
          if(lut)for(let x=0;x<row;x+=4){dst[bb+x]=lut[src[a+x]];dst[bb+x+1]=lut[src[a+x+1]];dst[bb+x+2]=lut[src[a+x+2]];dst[bb+x+3]=src[a+x+3];}
          else dst.set(src.subarray(a,a+row),bb);
        }
        s.scratch.getContext('2d').putImageData(img,0,0);
        print=document.createElement('canvas');print.width=W;print.height=H;
        const pc=print.getContext('2d');pc.imageSmoothingEnabled=true;pc.imageSmoothingQuality='high';
        pc.drawImage(s.scratch,0,0,RW,RH,0,0,W,H);
        s.cache.set(key,print);
        while(s.cache.size>40)s.cache.delete(s.cache.keys().next().value);
      }
      ctx.clearRect(0,0,W,H);ctx.drawImage(print,0,0);
      return {ok:true,emotion,blink,cached:!fresh,next:typeof o.blink==='boolean'?null:b.next};
    }catch(e){
      return false;
    }
  }
  /* Free the portrait target and models kept for a renderer (call when the 3D scene closes). */
  function releasePortraits(renderer){
    const s=studios.get(renderer);if(!s)return;
    for(const m of s.models.values())dispose(m.root);
    s.models.clear();s.cache.clear();s.rt?.dispose();s.material?.dispose();
    studios.delete(renderer);
  }
  window.Kkul3Actors=Object.freeze({create,pose,dispose,actions,portrait,releasePortraits,
    emotions:Object.freeze(EMOTIONS.slice()),gestures:Object.freeze(GESTURES.slice())});
}());
