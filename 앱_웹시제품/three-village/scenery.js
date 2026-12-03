/* Editable, metre-scale models for the riverside tea shop. X/Z are ground coordinates. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const moss = ['#8aab79','#73996d','#97af79','#658970'];
  const soil = '#b88d63';
  const tile = ['#954f58','#aa6366','#b96f70','#c47d75'];
  const cedar = '#805442', darkWood = '#614b43', gold = '#daaf71';
  const paint = '#537f78', trim = '#f7e0ac', glass = '#84afa2';
  // Four pairs of outdoor seats: two chairs at the terrace table, two at the bank and a bench on the landing.
  const outside = {
    spawn:{x:.20,z:2.25}, door:{x:-3,z:-.73},
    seats:[
      {x:-.32,z:-.43,heading:-Math.PI/2,height:.31,group:'terrace',look:'terrace'},
      {x:-1.47,z:-.56,heading:Math.PI/2,height:.31,group:'terrace',look:'terrace'},
      {x:4.12,z:1.93,heading:Math.PI,height:.26,group:'landing',look:'bench',approach:{x:4.12,z:1.50}},
      {x:4.78,z:1.93,heading:Math.PI,height:.26,group:'landing',look:'bench',approach:{x:4.78,z:1.50}},
      {x:1.43,z:-1.74,heading:Math.PI/2,height:.31,group:'bank',look:'bank'},
      {x:1.43,z:-1.12,heading:Math.PI/2,height:.31,group:'bank',look:'bank',approach:{x:.86,z:-1.12}}
    ],
    spots:{tori:{x:-.85,z:1.05},sori:{x:-2.26,z:.22}},
    places:{cafe:{tori:{x:-.85,z:1.05},sori:{x:-2.26,z:.22}},shore:{tori:{x:3.3,z:1.45},sori:{x:2.85,z:1.5}}},
    shore:{x:4.95,z:1.72},
    // the signpost at the south end of the path leads back to the village
    gate:{sign:{x:-1.42,z:4.95},stand:{x:-.98,z:5.15},arrive:{x:-.45,z:4.55}}
  };
  const room = {
    spawn:{x:.05,z:2.02}, door:{x:.05,z:2.26},
    seats:[{x:1.37,z:.04,heading:Math.PI/2,height:.31,group:'window'},{x:2.44,z:.04,heading:-Math.PI/2,height:.31,group:'window'}],
    spots:{tori:{x:.20,z:.64},sori:{x:-1.68,z:-.80}}
  };
  const edge = [[-64,-.7],[-42,2.8],[-28,3.4],[-22,4.9],[-17,5.1],[-14,4.8],[-9,4.5],[-7,4.9],[-5.3,4.45],[-3.85,3.73],[-2.8,3.58],[-1.5,3.92],[-.5,3.81],[.7,3.45],[1.8,3.50],[2.8,3.79],[4.1,3.49],[5.15,3.04],[6.7,2.88],[9,3.33],[12,3.26],[15,2.44],[19,1.6],[26,2.22],[39,5.29],[64,3.05]];
  const farBank=z=>10.1+1.23*Math.sin(z*.19)+.81*Math.cos(z*.11);
  function bank(z) {
    const i=edge.findIndex(p=>p[0]>=z);
    if(i<=0)return i===0?edge[0][1]:edge.at(-1)[1];
    const [a,b]=edge.slice(i-1,i+1);
    return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0]);
  }
  function gardenWalk(x,z) {
    if(!Number.isFinite(x+z)||x < -7.2 || x>5.21 || z < -6.45 || z>6.2)return false;
    if(x>bank(z)-.19 && !(x<5.22 && z>1.2 && z<2.24))return false;
    if(x>-4.56 && x<-.29 && z>-3.93 && z<-.99)return false;
    if(x>4.86 && z>1.2 && z<2.24)return false;
    if(Math.hypot(x+1.42,z-4.95)<.2)return false;
    if(x>3.84 && x<5.04 && z>1.76 && z<2.24)return false;
    if(Math.hypot(x+.91,z+.51)<.36 || Math.hypot(x+.30,z+.38)<.25)return false;
    if(Math.hypot(x-1.43,z+1.74)<.42 || Math.hypot(x+4.65,z-2.22)<.42)return false;
    return !grove.some(([tx,tz,r])=> Math.hypot(x-tx,z-tz)<r*.33+.12);
  }
  function indoorWalk(x,z) {
    if(!Number.isFinite(x+z)||x< -2.83 || x>2.87 || z < -2.23 || z>2.28)return false;
    if(x<-.71 && z < -1.18 || x>-.1 && x<.65 && z < -1.95)return false;
    if(room.seats.some(s=>Math.abs(x-s.x)<.253 && Math.abs(z-s.z)<.25))return false;
    return Math.hypot((x-1.905)*1.12,z-.04)>.34;
  }
  const grove=[
    [-5.43,-2.21,1.04,0],[-4.97,-4.68,1.23,1],[-3.75,-5.45,.96,2],
    [-1.70,-5.37,1.13,1],[.14,-5.69,1.29,0],[1.82,-5.45,.98,2],
    [2.37,-3.87,1.15,1],[-6.23,1.03,1.12,0],[-6.55,3.98,.80,2],
    [-4.97,5.58,.68,2]
  ];
  const tracks=[
    [[-3,-.96],[-2.99,-.35],[-2.80,.23],[-2.32,.58],[-1.66,.78],[-.85,1.05],[.00,1.50],[.38,2.24],[.28,3.23],[-.10,4.28],[-.59,5.20],[-.85,5.60]],
    [[-.85,1.05],[-.12,.94],[.66,.74],[1.55,.68],[2.18,.91],[2.75,1.43],[3.64,1.70]],
    [[.62,.74],[1.05,.04],[1.25,-.71],[1.58,-1.10],[2.44,-1.03],[3.06,-.56]],
    [[-2.54,.42],[-3.19,.73],[-3.86,1.22],[-4.43,1.97],[-5.26,2.65],[-6.32,2.84],[-7.28,2.76]]
  ];
  let gradeSeason='여름';
  function mixHex(a,b,t){
    const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),c=k=>Math.round(((x>>k)&255)*(1-t)+((y>>k)&255)*t);
    return '#'+((c(16)<<16)|(c(8)<<8)|c(0)).toString(16).padStart(6,'0');
  }
  // The same ground and leaves, shifted by the season. Only greenish colours move; wood, tile and water stay.
  function seasonal(hex){
    if(gradeSeason==='여름'||typeof hex!=='string'||hex[0]!=='#'||hex.length!==7)return hex;
    const n=parseInt(hex.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;
    if(!(g>=r&&g>=b&&g-Math.min(r,b)>=10))return hex;
    if(gradeSeason==='겨울'){
      // Cooler and quieter, not whiter: keep each colour's own lightness so grass, path, leaves and water stay apart.
      // Open ground (light greens) gets a thin frost; dark leaves only lose colour.
      const lum=Math.round(.299*r+.587*g+.114*b),grey='#'+lum.toString(16).padStart(2,'0').repeat(3);
      const cool=mixHex(mixHex(hex,grey,.40),'#8fa9c4',.14);
      return lum>138?mixHex(cool,'#f2f6f6',.14):mixHex(cool,'#34505e',.22);
    }
    if(gradeSeason==='가을')return mixHex(hex,'#c99d4c',.58);
    return mixHex(hex,'#c3dba5',.26);
  }
  function rng(seed){let a=seed>>>0;return()=>((a=(Math.imul(a,1664525)+1013904223)>>>0)/4294967296);}
  function painter(T) {
    const group=new T.Group(), batches=new Map(), shared=new Map();
    const positions=new T.Vector3(), direction=new T.Vector3(), up=new T.Vector3(0,1,0);
    const colors=new Map(), node=new T.Object3D(), normalMatrix=new T.Matrix3();
    const unitBox=new T.BoxGeometry(1,1,1), cache=new Map();
    function cached(key,make){if(!cache.has(key))cache.set(key,make());return cache.get(key);}
    let tag='terrain', ink='surface';
    function scoped(t,fn,style='surface'){const a=tag,b=ink;tag=t;ink=style;fn();tag=a;ink=b;}
    function color(v){if(!colors.has(v))colors.set(v,new T.Color(seasonal(v)));return colors.get(v);}
    function put(g,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,q=null){
      const key=tag+'|'+ink;
      if(!batches.has(key))batches.set(key,{tag,ink,p:[],n:[],c:[],idx:[]});
      const m=batches.get(key), p=g.attributes.position,n=g.attributes.normal, cc=color(c);
      node.position.set(x,y,z);node.scale.set(sx,sy,sz);
      if(q)node.quaternion.copy(q);else node.rotation.set(rx,ry,rz);
      node.updateMatrix();normalMatrix.getNormalMatrix(node.matrix);
      const off=m.p.length/3;
      for(let i=0;i<p.count;i++){
        positions.fromBufferAttribute(p,i).applyMatrix4(node.matrix);m.p.push(positions.x,positions.y,positions.z);
        direction.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();m.n.push(direction.x,direction.y,direction.z);
        m.c.push(cc.r,cc.g,cc.b);
      }
      if(g.index)for(let i=0;i<g.index.count;i++)m.idx.push(off+g.index.getX(i));
      else for(let i=0;i<p.count;i++)m.idx.push(off+i);
    }
    function box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){put(unitBox,c,x,y,z,w,h,d,rx,ry,rz);}
    function orb(x,y,z,w,h,d,c,rot=0,steps=9){
      const g=cached('orb'+steps,()=>new T.SphereGeometry(1,steps,6));
      put(g,c,x,y,z,w,h,d,0,rot,0);
    }
    function post(x,y,z,rb,rt,h,c,n=8,ry=0){
      const key=['post',rb,rt,h,n].join(':');
      put(cached(key,()=>new T.CylinderGeometry(rt,rb,h,n)),c,x,y,z,1,1,1,0,ry);
    }
    function beam(a,b,r,c,rt=r,n=6){
      const av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av);
      const len=v.length();if(!len)return;const mid=av.add(bv).multiplyScalar(.5);
      const q=new T.Quaternion().setFromUnitVectors(up,v.normalize());
      put(cached('stick'+[r,rt,n],()=>new T.CylinderGeometry(rt,r,1,n)),c,mid.x,mid.y,mid.z,1,len,1,0,0,0,q);
    }
    function face(points,c) {
      const coords=[];
      for(let k=2;k<points.length;k++)coords.push(...points[0],...points[k-1],...points[k]);
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.computeVertexNormals();
      put(g,c,0,0,0);g.dispose();
    }
    function path(points,width,c,y){
      const rails=points.map((v,i)=>{
        const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)];
        const dx=next[0]-prev[0],dz=next[1]-prev[1],k=width/2/Math.hypot(dx,dz);
        return [[v[0]-dz*k,y,v[1]+dx*k],[v[0]+dz*k,y,v[1]-dx*k]];
      });
      rails.forEach((r,i)=>{if(i)face([rails[i-1][0],r[0],r[1],rails[i-1][1]],c);});
      for(const v of [points[0],points[points.length-1]])post(v[0],y-.004,v[1],width/2,width/2,.008,c,12);
    }
    function finalize(){
      for(const b of batches.values()){
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.idx);g.computeBoundingSphere();
        if(!shared.has(b.ink))shared.set(b.ink,new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,
          emissive: b.ink==='glow'?0xffb46c:0x000000,emissiveIntensity:0}));
        const mesh=new T.Mesh(g,shared.get(b.ink));
        mesh.name=b.tag;mesh.userData.kind=b.tag;mesh.receiveShadow=true;
        mesh.castShadow=!['terrain','distant','water','ripples','path','floor','small-plants','reed-bed','shadows'].includes(b.tag);
        group.add(mesh);
      }
      unitBox.dispose();for(const g of cache.values())g.dispose();
      return {group,shared};
    }
    return {T,box,orb,post,beam,face,path,put,scoped,finalize};
  }
  function ellipse(p,x,z,rx,rz,color,y=.012){
    const points=[];
    for(let i=0;i<12;i++){
      const a=-i*TAU/12, wiggle=1+.06*Math.sin(a*3+x);
      points.push([x+Math.cos(a)*rx*wiggle,y,z+Math.sin(a)*rz*wiggle]);
    }
    p.face(points,color);
  }
  function bush(p,x,z,r,c,h=.64){p.orb(x,h*r,z,r,h*r,r*.76,c,.27);}
  function leaf(p,x,y,z,l,w,ang,c){
    const dx=Math.cos(ang),dz=Math.sin(ang);
    const end=[x+dx*l,y+l*.63,z+dz*l],mid=[x+dx*l*.47,y+l*.48,z+dz*l*.47];
    p.face([[x,y,z],[mid[0]-dz*w,mid[1]-.025,mid[2]+dx*w],end,mid],c);
    p.face([[x,y,z],mid,end,[mid[0]+dz*w,mid[1]-.025,mid[2]-dx*w]],c);
  }
  function foliage(p,x,y,z,rx,ry,rz,seed,pal){
    const k=rng(seed),rings=[],n=9,angle=k()*.4;
    const sg=Array.from({length:n},()=>.91+k()*.17);
    for(const [h,r,twist] of [[0,.36,0],[.14,.76,.08],[.39,1,0],[.66,.88,.17],[.89,.48,.08],[1,.10,.1]]){
      const ring=[];
      for(let i=0;i<n;i++){const t=i*TAU/n+twist+angle,dr=r*(sg[i]+.045*k());
        ring.push([x+rx*dr*Math.cos(t)+rx*.105*h,y+(h+(i%2?.015:0))*ry,z+rz*dr*Math.sin(t)]);}
      rings.push(ring);
    }
    for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
      const a=rings[j-1],b=rings[j],ix=(i+1)%n;const f=Math.cos(i*TAU/n+angle)*-.4+Math.sin(i*TAU/n+angle)*.25+j*.21;
      const pi=f<.13?0:f<.57?1:f<.99?2:3;p.face([a[ix],a[i],b[i],b[ix]],pal[pi]);
    }
    p.face(rings.at(-1),pal[3]);
  }
  const leaves=[['#607f71','#709579','#88a57d','#a4b687'],['#63866b','#75966e','#8faa77','#aab883'],['#788b69','#8e9c6c','#a7ac70','#b8b77c']];
  function tree(p,x,z,r,kind,seed){
    const h=(kind===2?2.34:2.95)*r, bark=kind===2?'#98775a':'#84664e';
    ellipse(p,x+.19*r,z+.06*r,1.05*r,.57*r,'#7f9d72');
    p.beam([x,.02,z],[x-.04*r,h*.63,z],r*.17,bark,r*.096,7);
    p.beam([x,h*.36,z],[x-.48*r,h*.70,z+.12*r],.091*r,bark,.058*r);
    p.beam([x-.02,h*.4,z],[x+.43*r,h*.68,z-.13*r],.091*r,bark,.05*r);
    p.beam([x-.09*r,h*.18,z+.07*r],[x-.22*r,h*.32,z+.095*r],.048*r,bark,.032*r);
    const pal=leaves[kind];
    foliage(p,x-.34*r,h*.45,z+.13*r,r*.82,r*1.36,r*.72,seed,pal);
    foliage(p,x+.37*r,h*.49,z-.10*r,r*.79,r*1.45,r*.72,seed+11,pal);
    foliage(p,x-.11*r,h*.67,z-.06*r,r*.84,r*1.27,r*.77,seed+23,pal);
    if(kind===2)for(const [dx,dy,dz] of [[-.45,1.7,.58],[.39,1.76,.48],[-.12,2.12,.60]]){
      p.orb(x+dx*r,dy*r,z+dz*r,.094*r,.104*r,.088*r,'#ce9861',0,7);
    }
  }
  function flowerBed(p,x,z,r,seed){
    const rand=rng(seed);
    for(let i=0;i<11;i++){const a=rand()*TAU,rr=Math.sqrt(rand())*r,px=x+Math.cos(a)*rr,pz=z+Math.sin(a)*rr*.66;
      for(let j=0;j<3;j++)leaf(p,px,.015,pz,.14+rand()*.18,.042,j*TAU/3+rand(),moss[(i+j)%4]);
      if(i%3!==1){const yy=.16+rand()*.18;
        p.beam([px,.03,pz],[px+.015,yy,pz],.012,'#728960');
        p.orb(px,yy,pz,.059,.042,.06,i%3?'#f4d18e':'#eac0a6',0,6);
      }}
  }
  function fence(p,a,b,n){
    for(const h of [.27,.49])p.beam([a[0],h,a[1]],[b[0],h,b[1]],.049,'#b29972',.049,4);
    for(let i=0;i<=n;i++){const t=i/n,x=a[0]*(1-t)+b[0]*t,z=a[1]*(1-t)+b[1]*t;
      p.box(x,.30,z,.109,.60,.114,'#b79b74');
      p.post(x,.63,z,.078,.018,.09,'#cfb68d',4,Math.PI/4);}
  }
  function mug(p,x,y,z,s,c,angle=0){
    p.post(x,y+s*.47,z,.34*s,.44*s,s*.86,c,10);p.post(x,y+s*.91,z,.37*s,.39*s,.037*s,'#795743',10);
    const g=new p.T.TorusGeometry(s*.30,s*.095,5,9);p.put(g,c,x+Math.cos(angle)*s*.41,y+s*.48,z-Math.sin(angle)*s*.41,1,1,1,0,angle);g.dispose();
  }
  function tabletop(p,x,z,sz=.56){
    p.post(x,.41,z,.051,.075,.70,'#87684f',7);
    p.post(x,.088,z,.22,.09,.09,'#76624e',8);
    p.post(x,.76,z,sz,sz,.072,'#c79d72',10);p.post(x,.806,z,sz*.91,sz*.91,.022,'#dfb788',10);
  }
  function chair(p,x,z,heading,c=paint){
    const d=[Math.sin(heading),Math.cos(heading)],r=[d[1],-d[0]],pt=(a,b)=>[x+r[0]*a+d[0]*b,z+r[1]*a+d[1]*b];
    for(const a of [-.15,.15])for(const b of [-.135,.135]){
      const c1=pt(a,b),c2=pt(a*1.16,b*1.16);
      p.beam([c2[0],.015,c2[1]],[c1[0],.34,c1[1]],.036,'#866a56',.031);
    }
    p.box(x,.31,z,.44,.067,.40,'#a07d61',0,heading);
    p.box(x,.37,z,.413,.079,.374,c,0,heading);
    for(const a of [-.169,.169]){
      const f=pt(a,-.162),t=pt(a*1.10,-.244);
      p.beam([f[0],.31,f[1]],[t[0],.71,t[1]],.032,'#8e755a');}
    const b=pt(0,-.236);p.box(b[0],.656,b[1],.440,.165,.056,c,0,heading);
  }
  function pot(p,x,z,r,kind=0){
    p.post(x,r*.71,z,r*.61,r*.86,r*1.41,kind?'#b68561':'#b67860',9);
    p.post(x,r*1.43,z,r*.9,r*.91,r*.18,kind?'#d9a479':'#cc9072',9);
    p.post(x,r*1.53,z,r*.76,r*.76,.012,'#67584a',9);
    for(let i=0;i<9;i++){
      const a=i*2.39,h=(1.7+(i%3)*.38)*r;
      leaf(p,x+Math.cos(a)*r*.13,h,z+Math.sin(a)*r*.13,r*(i%2===0?1.6:1.15),r*.28,a,moss[i%4]);}
  }
  function windowPaned(p,x,y,z,w,h,frames=2){
    p.box(x,y,z,w+.115,h+.115,.096,darkWood);
    p.scoped('window-glass',()=>p.box(x,y,z+.054,w,h,.035,glass),'glow');
    p.box(x,y+h*.04,z+.082,w,.039,.035,trim);
    for(let i=1;i<frames;i++)p.box(x-w/2+w*i/frames,y,z+.077,.046,h,.04,'#f1cea0');
    p.box(x,y-h/2-.048,z+.085,w+.22,.083,.17,'#a17c5e');
  }
  function cafe(p){
    const x=-2.42,z=-2.42,front=-1.16;
    p.scoped('cafe',()=>{
      p.box(x,.14,z,4.08,.28,2.64,'#ac8c70');p.box(x,1.15,z,3.93,1.98,2.50,'#e5c895');
      p.box(x,.39,z,3.99,.30,2.53,'#b9aa83');
      for(const xx of [-4.34,-.50])p.box(xx,1.16,front+.035,.104,1.87,.115,cedar);
      p.box(x,2.08,front+.03,3.91,.14,.12,cedar);
      for(const zz of [-3.59,-2.55,-1.23])p.box(-.444,1.16,zz,.105,1.78,.108,'#a58060');
      const l=-4.64,rr=-.19,near=-.94,far=-3.90,ap=-2.55,eave=2.06,tip=3.15;
      for(const zz of [front,-3.68])p.face([[l+.22,eave,zz],[ap,tip-.09,zz],[rr-.23,eave,zz]],'#ead1a0');
      for(const [lo,hi] of [[l,ap],[ap,rr]]){
        const ly=lo===ap?tip:eave,hy=hi===ap?tip:eave;
        p.face([[lo,ly,near],[hi,hy,near],[hi,hy,far],[lo,ly,far]],tile[1]);
        p.face([[lo,ly,near],[hi,hy,near],[hi,hy-.12,near],[lo,ly-.12,near]],tile[0]);
        p.face([[lo,ly,near],[lo,ly,far],[lo,ly-.12,far],[lo,ly-.12,near]],tile[0]);
        const count=5;
        for(let i=0;i<count;i++){
          const f=i/count,g=(i+1)/count,px=lo+(hi-lo)*f,qx=lo+(hi-lo)*g,py=ly+(hy-ly)*f,qy=ly+(hy-ly)*g;
          for(let j=0;j<6;j++){
            const zz=near-(near-far)*j/6, next=near-(near-far)*(j+1)/6;
            p.face([[px,py+.018,zz-.014],[qx,qy+.018,zz-.014],[qx,qy+.018,next+.015],[px,py+.018,next+.015]],tile[1+((i*2+j+Math.floor(j/2))%3)]);
          }
          const e=lo===ap?g:f;p.beam([lo+(hi-lo)*e,ly+(hy-ly)*e+.024,far],[lo+(hi-lo)*e,ly+(hy-ly)*e+.024,near],.023,tile[1],.023,5);
        }
      }
      p.beam([ap,tip+.035,near],[ap,tip+.035,far],.105,'#a45f5f',.105,7);
      p.beam([l,2.01,near],[ap,3.105,near],.065,'#765345',.065,4);
      p.beam([ap,3.105,near],[rr,2.01,near],.065,'#765345',.065,4);
      for(const s of [-1,1])p.beam([ap,2.13,front+.06],[ap+s*.68,2.65,front+.06],.042,cedar,.042,4);
      p.box(ap,2.58,front+.07,.075,.77,.07,cedar);
      p.box(-1.18,2.81,-3.19,.42,.97,.41,'#ac7c68');p.box(-1.18,3.31,-3.19,.51,.12,.51,'#d09d83');
      p.box(-1.18,3.379,-3.19,.34,.017,.32,'#76594d');
      windowPaned(p,-1.52,1.13,front+.03,1.41,.86,3);
      windowPaned(p,-3.94,1.13,front+.03,.36,.73,1);
      for(const [xx,yy] of [[-2.07,1.38],[-2.01,1.43],[-1.51,.97],[-1.45,1.02],[-1.08,1.33]]){
        p.box(xx,yy,front+.106,.09,.042,.009,'#b9cec0');
      }
      for(const [xx,yy] of [[-4.12,.68],[-3.61,.80],[-3.52,.74],[-2.30,.54],[-.70,1.66],[-3.93,1.80]]){
        p.box(xx,yy,front+.044,.093,.030,.016,'#d4b78c');
      }
      // The street-side awning has stretched linen panels, a rolled hem and two forged brackets.
      for(let i=0;i<9;i++){
        const ax=-2.325+i*.175,bx=ax+.175,col=i%2?'#91a998':'#f4dfb7';
        p.face([[ax,1.82,front+.06],[bx,1.82,front+.06],[bx,1.62,front+.52],[ax,1.62,front+.52]],col);
        p.face([[ax,1.62,front+.52],[bx,1.62,front+.52],[bx,1.54,front+.52],[(ax+bx)/2,1.51,front+.52],[ax,1.54,front+.52]],col);
      }
      for(const xx of [-2.32,-.75])p.beam([xx,1.41,front+.03],[xx,1.61,front+.51],.027,'#81725d');
      for(let i=0;i<3;i++)p.box(-.415,1.28,-2.80+i*.31,.058,.68,.26,glass);
      p.box(-.39,.89,-2.48,.13,.08,1.10,cedar);
    });
    p.scoped('door',()=>{
      archFront(p,-3,front+.11,.87,1.69,'#765c4b');
      archFront(p,-3,front+.136,.71,1.58,paint);
      for(let i=0;i<4;i++)p.box(-3.27+i*.18,.60,front+.168,.012,.77,.02,'#466e69');
      archFront(p,-3,front+.17,.47,.59,'#c4ac85',.82);
      archFront(p,-3,front+.19,.38,.49,'#a5c4af',.86);
      p.box(-3,1.14,front+.21,.025,.31,.018,'#f0d6a7');
      p.orb(-2.776,.716,front+.214,.044,.045,.035,'#edc87d');
      p.box(-3,.054,-.934,.93,.108,.41,'#c3a88a');
      p.box(-3,.035,-.71,1.01,.07,.17,'#d6bb97');
    });
    p.scoped('cafe-sign',()=>{
      // Hand-painted cup and leaf, readable while walking towards the doorway.
      p.beam([-3.55,1.82,front+.03],[-3.55,1.82,front+.55],.033,darkWood);
      for(const xx of [-3.73,-3.37])p.beam([xx,1.81,front+.45],[xx,1.62,front+.45],.015,'#907d5f');
      p.box(-3.55,1.42,front+.45,.55,.38,.073,'#a47854');p.box(-3.55,1.43,front+.499,.47,.31,.018,'#e9cea0');
      p.face([[-3.69,1.47,front+.514],[-3.46,1.47,front+.514],[-3.50,1.36,front+.514],[-3.66,1.36,front+.514]],paint);
      p.box(-3.57,1.325,front+.517,.27,.023,.011,paint);
      p.orb(-3.448,1.443,front+.521,.047,.041,.009,paint,0,8);p.orb(-3.448,1.443,front+.529,.025,.020,.005,'#e9cea0',0,8);
    });
  }
  function archFront(p,x,z,w,h,c,y=.14){
    const r=w/2,n=10,shape=[[x-r,y,z],[x+r,y,z],[x+r,y+h-r,z]];
    for(let i=1;i<=n;i++){const a=Math.PI*i/n;shape.push([x+r*Math.cos(a),y+h-r+r*Math.sin(a),z]);}
    p.face(shape,c);
  }

  function landscape(p){
    const random=rng(419);
    p.scoped('terrain',()=>{
      const shore=[...edge.map(([z,x])=>[x,z])];
      for(let i=1;i<shore.length;i++){
        const [x,z]=shore[i-1],[xx,zz]=shore[i];
        p.face([[-65,0,z],[x,0,z],[xx,0,zz],[-65,0,zz]],'#9bb57e');
        p.face([[x,0,z],[xx,0,zz],[xx+.22,-.18,zz],[x+.22,-.18,z]],'#a4ae7d');
        p.face([[x+.22,-.18,z],[xx+.22,-.18,zz],[xx+.52,-.40,zz],[x+.52,-.40,z]],'#c7b489');
        const f=farBank(z),ff=farBank(zz);
        p.face([[f,.03,z],[65,.03,z],[65,.03,zz],[ff,.03,zz]],'#9cb38a');
        p.face([[f,.03,z],[ff,.03,zz],[ff-.24,-.24,zz],[f-.24,-.24,z]],'#acb598');
        p.face([[f-.24,-.24,z],[ff-.24,-.24,zz],[ff-.48,-.40,zz],[f-.48,-.40,z]],'#c2b693');
      }
      for(let i=0;i<105;i++){
        const x=random()*20-13,z=random()*19-10;
        if(x>bank(z)-.6||tracks.some(row=>row.some(([px,pz])=>Math.hypot(x-px,z-pz)<.75)))continue;
        const c=i%3?'#8fa977':'#abc28b';
        p.box(x,.010,z,.074,.013,.054,c,0,.12);
        p.box(x+.070,.010,z-.034,.061,.013,.045,c,0,.12);
        if(i%5===0)leaf(p,x-.03,.012,z,.110,.021,2.1,'#8ca674');
      }
    });
    p.scoped('distant',()=>{
      // The far skyline is an open meadow. A few rounded hills remain well behind the tea garden.
      for(const [x,z,rx,h,rz] of [[-15,-18,9,1.15,4.5],[-3.0,-18.6,5.4,.97,3.7],[15.9,-18.2,5.2,.94,4.0]])
        p.orb(x,-.61,z,rx,h,rz,'#98b49d',.19,20);
      for(const [x,z,r] of [[-9.3,-8.5,1.1],[-8,-9.3,.93],[-2.7,-10.3,.70],[1.9,-9.4,1.03],[-6.4,-11.7,.79]]){
        p.orb(x,.10,z,r*1.03,r*.66,r*.81,'#91aa89',.32,12);
      }
      for(let i=0;i<10;i++){
        const z=-12+i*3.25,x=farBank(z)+.93+Math.sin(i)*.27;
        p.orb(x,.05,z,1.15+random()*.43,.62+random()*.31,1.33,'#96ae92',i,12);
      }
    });
    p.scoped('water',()=>{
      p.box(2,-.61,0,131,.55,130,'#61aeb0');
      for(let i=1;i<edge.length;i++){
        const [az,ax]=edge[i-1],[bz,bx]=edge[i];
        p.face([[ax+.22,-.328,az],[bx+.22,-.328,bz],[bx+1.13,-.328,bz],[ax+1.13,-.328,az]],'#82bcb1');
        p.face([[ax+.23,-.323,az],[bx+.23,-.323,bz],[bx+.43,-.323,bz],[ax+.43,-.323,az]],'#abc7ae');
      }
    });
    p.scoped('ripples',()=>{
      for(let i=0;i<105;i++){
        const z=random()*25-13,x=bank(z)+.60+random()*9.2,sz=.13+random()*.42;
        p.box(x,-.307,z,sz,.014,.030,'#a6cec0',0,.04);
        if(i%4===1)p.box(x-sz*.39,-.305,z+.066,sz*.54,.012,.025,'#9fc9b9');
        if(i%9===2)p.box(x+.04,-.31,z+.15,sz*.77,.01,.14,'#599fa4');
      }
    });
    p.scoped('path',()=>{
      tracks.forEach((points,i)=>p.path(points,[1.25,.96,.68,.61][i],['#d7be92','#ddc69a','#cdbc91','#c3b68b'][i],.032+i*.003));
      const terrace=[[-4.02,-1.12],[-.44,-1.12],[-.25,-.64],[-.53,-.18],[-1.28,.12],[-2.52,.06],[-3.13,-.06],[-3.76,-.32]];
      p.face(terrace.map(([x,z])=>[x,.055,z]),'#d3b899');
      for(let i=0;i<23;i++){
        const x=-4+(i%8)*.46+Math.floor(i/8)%2*.2,z=-.95+Math.floor(i/8)*.25;
        p.box(x,.058,z,.265,.012,.021,'#bea98c',0,(random()-.5)*.18);
      }
      for(const [ri,road] of tracks.entries())for(let i=1;i<road.length;i++){
        const [ax,az]=road[i-1],[bx,bz]=road[i];
        for(let j=0;j<4;j++){
          const t=random(),xx=ax+(bx-ax)*t,zz=az+(bz-az)*t;
          p.box(xx+(random()-.5)*.44,.047+ri*.003,zz+(random()-.5)*.29,.065+random()*.09,.011,.031,'#c8b18c',0,random()*.62-.2);
        }
      }
      ellipse(p,-.93,5.62,.96,.55,'#d7be92',.045);
      for(const [xx,zz,s] of [[-1.88,5.46,.26],[-1.56,5.89,.23],[.02,5.71,.17]])
        p.orb(xx,.055,zz,s,.13,s*.70,'#b4ad91',.22,7);
    });
    p.scoped('grove',()=>grove.forEach(([x,z,r,k],i)=>tree(p,x,z,r,k,i*33+4)));
    p.scoped('waterfront',()=>{
      // A short landing crosses the shallow shelf; the walkable strip ends at its last board.
      for(const x of [3.55,5.03])for(const z of [1.2,2.24]){
        p.post(x,-.16,z,.09,.087,.94,'#8b755b',8);p.post(x,.323,z,.084,.083,.045,'#c8a87a',8);
      }
      for(let i=0;i<11;i++)p.box(3.23+i*.192,.030,1.72,.186,.106,1.08,['#bd9770','#c9a47b','#c19d72'][i%3]);
      p.beam([3.48,-.12,1.21],[5.18,-.12,1.21],.087,cedar,.087,4);
      p.beam([3.48,-.12,2.23],[5.18,-.12,2.23],.084,cedar,.084,4);
      for(const [x,z,r] of [[3.86,-.34,.23],[4.23,-1.95,.32],[3.49,3.83,.22],[4.29,2.97,.29],[3.66,-3.61,.28]]){
        p.orb(x,-.22,z,r,r*.70,r*.67,'#9ca89b',.56,7);
        p.orb(x+.15,-.265,z+.19,r*.5,r*.34,r*.4,'#bec1ac',.3,7);
      }
      for(const [z,s] of [[-.32,1],[-2.04,.8],[2.92,.68],[4.00,.72]]){
        const x=bank(z)+.07;
        for(let i=0;i<5;i++){
          const px=x+(i%2)*.08,pz=z+i*.056;
          leaf(p,px,-.08,pz,.23+.05*(i%2),.027,1.1+i,'#73976f');
          if(i%2===0){p.beam([px,-.15,pz],[px+.05,.35*s,pz],.012,'#84986b');
            p.orb(px+.05,.35*s,pz,.026,.085*s,.027,'#a98461',0,6);}
        }
      }
    });
    p.scoped('terrace',()=>{
      tabletop(p,-.89,-.51,.35);
      mug(p,-.90,.819,-.49,.17,trim,.16);
      pot(p,-4.07,-.77,.20);pot(p,-.34,-1.16,.19,1);
      fence(p,[-4.33,-.73],[-4.91,.50],2);
      fence(p,[1.1,-2.48],[2.0,-2.64],2);
      // A slow place to watch water and boats, looking out across the bank.
      pot(p,-4.65,2.22,.21,1);
    });
    // Each outdoor seat is its own mesh so a tap lands on the exact chair or bench board.
    outside.seats.forEach((s,i)=>p.scoped('seat-'+i,()=>{
      if(s.look==='bench'){
        // a plank bench along the north rail of the landing, two people side by side looking out at the water
        const x=s.x,z=s.z;
        p.box(x,.24,z+.02,.60,.07,.40,'#b79b74');p.box(x,.275,z+.02,.56,.02,.36,'#cdb48b');
        p.box(x,.46,z+.22,.60,.34,.07,'#a98a62');
        for(const dx of [-.23,.23])p.box(x+dx,.11,z+.02,.06,.22,.06,'#866a56');
      }else chair(p,s.x,s.z,s.heading,s.look==='bank'?'#8e9a79':paint);
    }));
    p.scoped('gate',()=>{
      const {x,z}=outside.gate.sign;
      p.post(x,.64,z,.058,.064,1.28,'#6f5444',7);
      p.orb(x,1.30,z,.075,.05,.075,'#8b6b4f',0,7);
      // one board points back up the path to the village, one along the water
      p.box(x-.20,1.08,z+.05,.62,.15,.045,'#cfaa80',0,.1);p.box(x-.55,1.08,z+.07,.13,.15,.045,'#cfaa80',0,.1+Math.PI/4);
      p.box(x+.14,.80,z+.05,.50,.13,.04,'#bd946b',0,-.14);p.box(x+.43,.80,z+.04,.11,.13,.04,'#bd946b',0,-.14+Math.PI/4);
      p.box(x-.20,1.08,z+.075,.46,.02,.012,'#8a6a4e',0,.1);p.box(x+.14,.80,z+.072,.34,.02,.012,'#8a6a4e',0,-.14);
    });
    p.scoped('small-plants',()=>{
      [[-3.88,-.01,.41],[-4.79,.82,.45],[-1.70,-.06,.25],[2.06,-2.05,.42],[2.86,.21,.32],[-2.54,2.12,.44],[-3.72,1.87,.35]].forEach(([x,z,r],i)=>flowerBed(p,x,z,r,628+i));
      [[1.62,4.28,.5],[-2.55,4.55,.46],[2.35,5.2,.4]].forEach(([x,z,r],i)=>flowerBed(p,x,z,r,731+i));
      for(const [x,z] of [[-4.85,-1.27],[-5.0,-.75],[1.26,-3.56],[1.71,-3.41],[-4.41,-3.92],[2.9,4.9],[-3.4,4.9]]){
        bush(p,x,z,.55,'#8ca574');bush(p,x+.32,z+.14,.35,'#a8b576');
      }
    });
    cafe(p);
  }
  function teapot(p,x,y,z,s){
    p.orb(x,y+s*.44,z,s*.62,s*.47,s*.53,'#82a393',0,10);
    p.post(x,y+s*.88,z,s*.37,s*.25,s*.10,'#9ab49c',9);
    p.orb(x,y+s*.99,z,s*.117,s*.091,s*.117,paint);
    p.beam([x-s*.29,y+s*.35,z],[x-s*.78,y+s*.73,z],s*.17,paint,s*.095,8);
    const g=new p.T.TorusGeometry(s*.34,s*.082,5,10);
    p.put(g,paint,x+s*.54,y+s*.54,z,1,1,1);g.dispose();
  }
  function roomInterior(p){
    const floorY=.0,back=-2.52,left=-3.14;
    p.scoped('floor',()=>{
      p.box(0,-.13,0,6.55,.26,5.26,'#91715f');
      for(let i=0;i<13;i++){
        const z=-2.39+i*.397;
        p.box(0,-.009,z,6.22,.045,.389,['#d9bb95','#dfc19c','#ddbd96','#d3b58e'][i%4]);
        const sx=i%2?-.61:.57;
        for(const x of [sx-1.48,sx+1.34])p.box(x,.018,z,.018,.007,.38,'#b69a7c');
      }
      p.box(.02,.024,1.78,1.00,.025,.43,'#9ca693');
      p.box(.02,.042,1.78,.86,.011,.33,'#b6bca3');
      for(const xx of [-.31,-.25,.27,.33])p.box(xx,.05,1.78,.017,.012,.32,paint);
      p.box(1.90,.030,.05,1.98,.026,1.38,'#b5ab84');
      p.box(1.90,.048,.05,1.86,.020,1.26,'#d2bf94');
      for(const zz of [-.48,.55])p.box(1.90,.065,zz,1.80,.009,.026,'#af9d7c');
    });
    p.scoped('room-walls',()=>{
      p.box(0,1.27,back,6.40,2.54,.16,'#e9d3a4');
      p.box(left,1.20,0,.17,2.40,5.13,'#e2c99a');
      p.box(0,.44,back+.092,6.30,.88,.11,'#9ba895');
      p.box(left+.08,.44,0,.13,.88,5.04,'#9aa795');
      p.box(0,.88,back+.15,6.32,.077,.12,'#b2926e');
      p.box(left+.14,.89,0,.10,.072,5.04,'#ac906e');
      for(const xx of [-3.0,-2.51,-1.99,-1.45,-.91,-.39,.17,.72,1.25,1.80,2.31,2.87])
        p.box(xx,.43,back+.16,.018,.80,.019,'#879985');
      p.box(0,2.50,back+.12,6.49,.15,.18,'#a67f5e');p.box(left+.05,2.34,0,.18,.13,5.05,'#a67f5e');
      for(const xx of [-3,0,3.04])p.box(xx,1.35,back+.127,.11,2.29,.14,'#b08a65');
      p.box(3.10,.19,-.61,.12,.38,3.8,'#b6a483');
      for(const xx of [-1.91,1.68])p.box(xx,.075,2.48,2.68,.149,.11,'#bda281');
      windowPaned(p,1.63,1.65,back+.13,2.07,1.04,3);
      // Reflection of distant trees, cut across the lower window panes.
      for(let i=0;i<6;i++){
        const x=.79+i*.31;const zz=back+.204;
        p.face([[x-.13,1.30,zz],[x,1.49+(i%2)*.09,zz],[x+.16,1.30,zz]],'#90aa8e');
      }
      for(const xx of [.50,2.77]){p.box(xx,1.67,back+.28,.16,1.18,.046,'#e9c59b');p.box(xx,1.62,back+.31,.19,.05,.057,'#ab966e');}
      p.beam([.41,2.29,back+.22],[2.87,2.29,back+.22],.034,cedar);
    });
    p.scoped('counter',()=>{
      p.box(-1.87,.43,-1.68,2.19,.84,.65,'#97aa92');
      for(let i=0;i<3;i++){
        const x=-2.59+i*.72;
        p.box(x,.49,-1.345,.65,.57,.037,'#b5b79a');
        p.box(x,.48,-1.317,.55,.44,.026,'#9cae95');
      }
      p.box(-1.87,.881,-1.68,2.28,.098,.74,'#ad8564');
      p.box(-1.87,.943,-1.68,2.28,.033,.74,'#d8b791');
      teapot(p,-2.03,.965,-1.57,.43);mug(p,-1.57,.97,-1.57,.22,trim);
      for(let i=0;i<3;i++)p.post(-2.62,.978+i*.041,-1.56,.19,.22,.04,'#ead4a9',11);
      p.box(-1.89,1.67,back+.26,1.84,.066,.34,'#a98969');
      for(let i=0;i<4;i++){
        const x=-2.53+i*.43,cc=['#b79471','#90a79b','#c4957c','#a8aa7e'][i];
        p.post(x,1.85,back+.28,.116,.12,.28,cc,9);
        p.post(x,2.012,back+.28,.125,.12,.052,'#91765b',9);
        p.box(x,1.86,back+.399,.12,.08,.012,'#eadcbb');
      }
      for(const xx of [-2.63,-1.28])p.beam([xx,1.45,back+.15],[xx,1.66,back+.38],.029,cedar);
    });
    p.scoped('table',()=>{
      tabletop(p,1.905,.04,.302);mug(p,1.86,.83,-.022,.16,'#eee0ba',Math.PI*.2);
      p.post(2.01,.876,.10,.046,.039,.14,'#9bb5a0',7);
      p.beam([2.01,.926,.10],[2.02,1.05,.11],.009,'#7a9069');
      p.orb(2.02,1.05,.11,.040,.028,.04,'#e1b381',0,6);
    });
    room.seats.forEach((s,i)=>p.scoped('seat-'+i,()=>chair(p,s.x,s.z,s.heading)));
    p.scoped('door',()=>{
      p.box(.05,.036,2.47,.91,.072,.22,'#a77f5b');
      for(const x of [-.45,.55]){p.box(x,.37,2.46,.086,.74,.14,cedar);p.box(x,.769,2.46,.106,.059,.16,gold);}
    });
    p.scoped('room-props',()=>{
      pot(p,2.66,-1.90,.25,1);pot(p,-2.63,1.73,.20);
      for(const xx of [-1.16,.68]){
        p.beam([xx,2.45,back+.19],[xx,2.45,-1.65],.037,cedar);
        p.beam([xx,2.45,-1.65],[xx,2.14,-1.65],.014,'#787466');
        p.post(xx,2.055,-1.65,.211,.075,.18,paint,9);
      }
      p.scoped('lamps',()=>{for(const x of [-1.16,.68])p.post(x,1.959,-1.65,.173,.155,.027,'#f8dba1',9);},'glow');
      // A small framed enamel drawing of a pot; the wood brings the outdoor sign inside.
      p.box(-3.015,1.59,.42,.07,.61,.49,'#a17e61');
      p.box(-2.97,1.59,.42,.02,.51,.40,'#e4cba6');
      p.orb(-2.947,1.55,.42,.012,.086,.116,paint);
      p.box(-2.94,1.649,.42,.017,.026,.13,paint);
    });
  }
  function roomContact(T){
    const g=new T.BufferGeometry(),pos=[],colors=[],ix=[];
    const ranges=[[3.06,2.51,.27],[3.27,2.65,.235],[3.44,2.84,.12],[3.79,3.15,0]];
    for(let k=0;k<ranges.length;k++){
      const [x,z,alpha]=ranges[k];
      for(const [sx,sz] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
        pos.push(x*sx+.061,-.274,z*sz-.036);
        colors.push(.15,.12,.09,alpha);
      }
      if(k)for(let i=0;i<4;i++){const j=(i+1)%4,a=4*k,b=a-4;ix.push(b+i,a+i,a+j,b+i,a+j,b+j);}
    }
    ix.push(0,1,2,0,2,3);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,4));g.setIndex(ix);
    const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false}));
    m.name='room-contact';m.renderOrder=-2;return m;
  }
  function build(T,zone='outside',options={}){
    gradeSeason=['봄','여름','가을','겨울'].includes(options.season)?options.season:'여름';
    const isRoom=zone==='cafe-room',def=isRoom?room:outside,p=painter(T);
    if(isRoom)roomInterior(p);else landscape(p);
    const {group,shared}=p.finalize();group.name=isRoom?'찻잔 카페 · 실내':'찻잔 카페 · 물가';
    if(isRoom)group.add(roomContact(T));
    for(const mesh of group.children){
      if(mesh.name==='door')mesh.userData.interaction='door';
      if(mesh.name==='gate')mesh.userData.interaction='gate';
      if(mesh.name.startsWith('seat-')){mesh.userData.interaction='seat';mesh.userData.seatIndex=Number(mesh.name.slice(5));}
    }
    const ripples=group.getObjectByName('ripples'),glow=shared.get('glow');
    function night(t,seconds=0){
      if(glow)glow.emissiveIntensity=Math.max(0,Math.min(1,Number(t)||0))*.87;
      if(ripples)ripples.position.x=Math.sin(seconds*.38)*.054;
    }
    gradeSeason='여름';
    return {...def,seats:def.seats.map(s=>({...s,height:s.look==='bench'?.34:.38,approach:s.approach||{x:s.x,z:s.z+.5}})),
      canWalk:isRoom?indoorWalk:gardenWalk,group,night};
  }
  window.Kkul3Scenery={build};
})();
