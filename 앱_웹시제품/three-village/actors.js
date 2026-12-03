/* Characters come from the same glTF bytes as the editable GLBs in 아트원본/물가마을.
   Coordinates are metres; +Z is a character's front and the origin is between its feet. */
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
      for (const [gltf,name] of [['POSITION','position'],['NORMAL','normal'],['COLOR_0','color']]) {
        const i=primitive.attributes[gltf], a=doc.accessors[i];
        geo.setAttribute(name,new THREE.BufferAttribute(arrays[i],types[a.type],!!a.normalized));
      }
      geo.setIndex(new THREE.BufferAttribute(arrays[primitive.indices],1));
      geo.computeBoundingSphere();
      return geo;
    });
    const animations={};
    for (const clip of doc.animations) {
      const tracks=clip.channels.map(c=>{
        const s=clip.samplers[c.sampler];
        return {node:doc.nodes[c.target.node].name,path:c.target.path,times:arrays[s.input],values:arrays[s.output]};
      });
      animations[clip.name]=tracks;
    }
    return {doc,geometries,animations,material:new THREE.MeshLambertMaterial({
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
  function dye(geometry, replacements) {
    if(!replacements.size) return geometry;
    const attr=geometry.attributes.color, src=attr.array;
    let dest;
    for(let i=0;i<src.length;i+=4){
      const rgb=replacements.get((src[i]<<16)|(src[i+1]<<8)|src[i+2]);
      if(rgb){
        if(!dest)dest=src.slice();
        dest.set(rgb,i);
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
    const base=new Map();
    const keys=['Body','FootL','FootR','ArmL','ArmR','Cap','Shell','Head','AntennaL','AntennaR'];
    for(const name of keys){const o=by[name];if(o)base.set(name,{p:o.position.clone(),q:o.quaternion.clone()});}
    poses.set(root,{THREE,id,avatar,asset,by,base,personalGeometries,time:null,started:0,action:'idle',gait:0,
      phase:0,delta:0,lastYaw:null,disposed:false,workQ:new THREE.Quaternion(),targetQ:new THREE.Quaternion(),workP:new THREE.Vector3(),targetP:new THREE.Vector3()});
    return root;
  }
  function filePose(state,clip,t,transition){
    // Blend authored glTF node transforms on the same hierarchy used to export the clips.
    const {by,asset,base,workQ,targetQ,workP,targetP}=state;
    for(const track of asset.animations[clip]||[]){
      const o=by[track.node],rest=base.get(track.node);
      if(!o||!rest)continue;
      const {times,values,path}=track, n=times.length;
      let i=0;
      while(i<n-2 && times[i+1]<t)i++;
      const u=Math.min(1,Math.max(0,(t-times[i])/(times[i+1]-times[i])));
      if(path==='rotation'){
        workQ.fromArray(values,4*i);
        targetQ.fromArray(values,4*(i+1));
        workQ.slerp(targetQ,u);
        o.quaternion.slerp(workQ,transition);
      }else{
        workP.fromArray(values,3*i);targetP.fromArray(values,3*(i+1));
        workP.lerp(targetP,u);o.position.lerp(workP,transition);
      }
    }
  }
  function pose(root,step={}) {
    const st=poses.get(root);if(!st||st.disposed)return;
    const {by,id,base,avatar}=st, t=Number(step.time)||0;
    const dt=st.time===null||t===0?1/60:Math.min(.09,Math.max(0,t-st.time));st.time=t;
    const requested=step.action||'idle';
    const clip=({run:'walk',move:'walk',follow:'walk',greet:'wave',hello:'wave',sitting:'sit',seat:'sit',
      stand:'rise',standup:'rise',nap:'sleep',rest:'sleep',talk:'idle',turn:'idle',wait:'idle'})[requested]||requested;
    if(st.action!==clip){st.action=clip;st.started=t;}
    const elapsed=Math.max(0,t-st.started), speed=Number.isFinite(step.speed)?step.speed:1;
    st.gait+=dt*Math.min(2.0,Math.max(.63,speed));
    const smooth=1-Math.exp(-dt*15);
    // Non participants in a new action settle into their rest transforms. Each rig is independent.
    for(const [name,rest] of base){const o=by[name];o.position.lerp(rest.p,smooth*.68);o.quaternion.slerp(rest.q,smooth*.68);}
    const written=st.asset.animations[clip]?clip:'idle';
    const period=st.asset.animations[written][0].times;
    const end=period[period.length-1];
    const moment=written==='walk'?st.gait%end:written==='idle'||written==='sleep'?t%end:
      written==='wave'?Math.min(elapsed,end):Number.isFinite(step.progress)?end*Math.max(0,Math.min(1,step.progress)):Math.min(elapsed,end);
    filePose(st,written,moment,st.delta===0?1:1-Math.exp(-dt*30));
    st.delta+=dt;
    if(written==='walk'&&id!=='sori'){
      const phase=st.gait/.8*Math.PI*2;
      for(const [side,sign] of [['L',1],['R',-1]]){
        const foot=by['Foot'+side],r=base.get('Foot'+side),s=Math.sin(phase)*sign;
        foot.position.y=r.p.y+.045*Math.max(0,s);
        foot.position.z=r.p.z+.102*s;
      }
    }
    if(written==='sit'&&id!=='sori'){
      const f=Math.min(1,(step.progress??elapsed/.52));
      for(const side of ['L','R']){
        const foot=by['Foot'+side],r=base.get('Foot'+side);
        foot.position.z=r.p.z+.106*f;foot.rotation.x=-.36*f;
      }
    }
    if(by.AntennaL) {
      const flutter=written==='sleep'?-.32:written==='wave'?.13*Math.sin(elapsed*8):.035*Math.sin(t*1.7);
      by.AntennaL.rotation.z=flutter;by.AntennaR.rotation.z=-flutter*.60;
      const crawl=written==='walk'?Math.sin(st.gait*7.85):0;
      by.Sole.scale.z+=((1+.089*crawl)-by.Sole.scale.z)*smooth;
      by.Sole.scale.x+=((1-.038*crawl)-by.Sole.scale.x)*smooth;
    }
    const blink=((t+(id==='sori'?1.9:.42))%4.1)<.13;
    const closed=written==='sleep'||blink||step.emotion==='sleepy'||(id==='player'&&avatar.eyes==='sleepy');
    const bright=step.emotion==='joy'||step.emotion==='happy'||(id==='player'&&avatar.expression==='grin');
    for(const side of ['L','R']){
      const lid=by['Lid'+side];
      by['Eye'+side].visible=!closed&&!bright;lid.visible=closed||bright;
      lid.rotation.z=bright?(side==='L'?.17:-.17):0;
    }
    if(Number.isFinite(step.heading)){
      const a=step.heading;
      if(st.lastYaw===null)root.rotation.y=a;
      else root.rotation.y+=Math.atan2(Math.sin(a-root.rotation.y),Math.cos(a-root.rotation.y))*(1-Math.exp(-dt*15));
      st.lastYaw=a;
    }
  }
  function dispose(group) {
    const state=poses.get(group);if(!state||state.disposed)return;
    state.disposed=true;
    for(const g of state.personalGeometries)g.dispose();
    poses.delete(group);
  }
  window.Kkul3Actors=Object.freeze({create,pose,dispose});
}());
