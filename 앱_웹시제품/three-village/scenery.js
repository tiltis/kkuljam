/* Editable, metre-scale models for the village: the riverside tea house, the lane, the zelkova square and my home.
   X/Z are ground coordinates (+x east, +z south toward the camera). */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const moss = ['#8cb47c','#72a26e','#9dbd7f','#649272'];
  const tile = ['#a85f4b','#bd7358','#cc8565','#d99672'];
  const cedar = '#996a49', darkWood = '#77594a', gold = '#daaf71';
  const paint = '#537f78', trim = '#f7e0ac', glass = '#84afa2';
  const straw = ['#e9bf63','#dcaa4c','#f1cf7f','#c99541'];
  const stone = ['#cbbfa5','#bdb197','#d9cdb2','#b3a68d','#c6b8a0'];

  // ---------- village layout (shared by drawing, walking and metadata) ----------
  // The cottage stands in its own frame, turned so the front door looks south-east toward the square.
  const HOME={x:-25.3,z:-2.6,yaw:.5};
  const SQ={x:-18,z:1.7,rx:4.4,rz:4.2,px:3.9,pz:3.6};      // walkable ellipse and paving ellipse
  const FOUNTAIN={x:-17.4,z:2.3,r:1.05};
  const ZELKOVA={x:-19.6,z:-1.2,ring:.9};
  const CART={x:-14.5,z:.2,yaw:-.4};
  const BOARD={x:-18.0,z:-2.4,yaw:.15};
  const MAILBOX=(()=>{const c=Math.cos(.5),s=Math.sin(.5);return {x:+(-25.3+1.95*c+4.05*s).toFixed(3),z:+(-2.6-1.95*s+4.05*c).toFixed(3)};})();
  function local(o,lx,lz){const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return {x:o.x+lx*c+lz*s,z:o.z-lx*s+lz*c};}
  function toLocal(o,x,z){const c=Math.cos(o.yaw),s=Math.sin(o.yaw),dx=x-o.x,dz=z-o.z;return {x:dx*c-dz*s,z:dx*s+dz*c};}
  const hp=(lx,lz)=>{const p=local(HOME,lx,lz);return [p.x,p.z];};
  const LANE=[[-7.0,2.78],[-8.4,3.05],[-9.8,3.25],[-11.2,3.12],[-12.6,2.8],[-14.6,2.3]];
  const EASTP=[[-10.9,3.1],[-10.5,1.6],[-9.95,0],[-9.55,-1.8],[-9.3,-3.45]];
  const NORTHP=[[-16.8,-1.5],[-16.5,-3.2],[-16.8,-5.0],[-16.4,-6.85]];
  const SOUTHP=[[-18.6,5.2],[-18.9,6.9],[-18.5,8.5],[-18.75,9.85]];
  const WESTP=[[-21.9,2.6],[-23.6,3.55],[-25.8,3.95],[-28.2,3.6],[-30.4,2.9]];
  const YARDP=[hp(.55,1.75),hp(.9,2.7),hp(1.05,3.6),hp(1.2,4.6)];
  // walk half widths of each corridor; drawn widths are narrower so every drawn path lies inside
  const corridors=[[LANE,.8],[EASTP,.7],[NORTHP,.7],[SOUTHP,.7],[WESTP,.75],[YARDP.slice(2),.6]].map(([pts,hw])=>{
    const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
    return {pts,hw,minX:Math.min(...xs)-hw,maxX:Math.max(...xs)+hw,minZ:Math.min(...zs)-hw,maxZ:Math.max(...zs)+hw};
  });
  function segDist(x,z,pts){
    let best=1e9;
    for(let i=1;i<pts.length;i++){
      const [ax,az]=pts[i-1],[bx,bz]=pts[i],dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz;
      const t=L?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/L)):0,ex=ax+dx*t-x,ez=az+dz*t-z,d=ex*ex+ez*ez;
      if(d<best)best=d;
    }
    return Math.sqrt(best);
  }
  // Seats. Indices 0 to 5 are the tea house seats saved by older builds; new seats are only appended.
  function pair(cx,cz,h,pitch,extra){
    const rx=Math.cos(h)*pitch/2,rz=-Math.sin(h)*pitch/2;
    return [-1,1].map(k=>({x:+(cx+rx*k).toFixed(3),z:+(cz+rz*k).toFixed(3),heading:h,...extra}));
  }
  const benchA={x:-19.6,z:.02,h:.1}, benchB={x:-16.17,z:4.75,h:.25};
  const outside = {
    spawn:{x:.20,z:2.25}, door:{x:-3,z:-.73},
    seats:[
      {x:-.32,z:-.43,heading:-Math.PI/2,height:.31,group:'terrace',look:'terrace'},
      {x:-1.47,z:-.56,heading:Math.PI/2,height:.31,group:'terrace',look:'terrace'},
      // the landing bench: two halves .86 m apart so two sitters stay apart from the fixed camera
      {x:3.92,z:1.93,heading:Math.PI,height:.26,group:'landing',look:'bench',approach:{x:3.92,z:1.50}},
      {x:4.78,z:1.93,heading:Math.PI,height:.26,group:'landing',look:'bench',approach:{x:4.78,z:1.50}},
      // the two bank chairs stand a step apart sideways, so two sitters are both seen from the fixed camera
      {x:1.74,z:-1.62,heading:Math.PI/2,height:.31,group:'bank',look:'bank',approach:{x:1.74,z:-1.08}},
      {x:1.0,z:-1.04,heading:Math.PI/2,height:.31,group:'bank',look:'bank',approach:{x:.45,z:-1.04}},
      ...pair(benchA.x,benchA.z,benchA.h,.9,{height:.26,group:'zelkova',look:'bench',label:'느티나무 아래 의자'}),
      ...pair(benchB.x,benchB.z,benchB.h,.9,{height:.26,group:'view',look:'bench',label:'들판 보는 의자'})
    ],
    spots:{tori:{x:-.85,z:1.05},sori:{x:-2.26,z:.22}},
    places:{cafe:{tori:{x:-.85,z:1.05},sori:{x:-2.26,z:.22}},shore:{tori:{x:3.3,z:1.45},sori:{x:2.85,z:1.5}},
      square:{tori:{x:-16.05,z:1.85},sori:{x:-15.75,z:-.15}}},
    shore:{x:4.95,z:1.72},
    // the signpost at the south end of the path leads back to the village
    gate:{sign:{x:-1.42,z:4.95},stand:{x:-.98,z:5.15},arrive:{x:-.45,z:4.55}}
  };
  const room = {
    spawn:{x:.05,z:2.02}, door:{x:.05,z:2.26},
    // the window table for two, and a long seat by the wall so two can still sit together when the window is taken
    seats:[{x:1.37,z:.04,heading:Math.PI/2,height:.31,group:'window'},{x:2.44,z:.04,heading:-Math.PI/2,height:.31,group:'window'},
      ...pair(-2.66,.1,Math.PI/2,.8,{height:.27,group:'wall',look:'bench',label:'벽 쪽 긴 의자'})],
    spots:{tori:{x:.20,z:.64},sori:{x:-1.68,z:-.80}}
  };
  // My room: narrow and deep so it fills a portrait phone, door on the front (south) edge like the tea house room.
  const den = {
    spawn:{x:.9,z:2.85}, door:{x:.9,z:3.05},
    seats:[
      ...pair(.25,-2.86,0,.86,{height:.27,group:'window',look:'bench',label:'창가 의자'}),
      {x:.72,z:.32,heading:-.5,height:.36,group:'hearth',look:'armchair',label:'안락의자'}
    ],
    spots:{tori:{x:.15,z:.95},sori:{x:-.3,z:1.6}}
  };
  // The shore as surveyed, and the same shore as a curve: every stretch is rounded between its points.
  const edge = (pts=>{
    const m=pts.map((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];return (b[1]-a[1])/(b[0]-a[0]);}),out=[];
    for(let i=0;i<pts.length-1;i++){
      const [z0,x0]=pts[i],[z1,x1]=pts[i+1],h=z1-z0,n=Math.max(1,Math.min(10,Math.ceil(h/.3)));
      for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;
        out.push([z0+h*t,(2*t3-3*t2+1)*x0+(t3-2*t2+t)*h*m[i]+(3*t2-2*t3)*x1+(t3-t2)*h*m[i+1]]);}
    }
    out.push(pts[pts.length-1]);return out;
  })([[-64,-.7],[-42,2.8],[-28,3.4],[-22,4.9],[-17,5.1],[-14,4.8],[-9,4.5],[-7,4.9],[-5.3,4.45],[-3.85,3.73],[-2.8,3.58],[-1.5,3.92],[-.5,3.81],[.7,3.45],[1.8,3.50],[2.8,3.79],[4.1,3.49],[5.15,3.04],[6.7,2.88],[9,3.33],[12,3.26],[15,2.44],[19,1.6],[26,2.22],[39,5.29],[64,3.05]]);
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
    if(x>3.48 && x<5.22 && z>1.71 && z<2.24)return false;
    if(Math.hypot(x+.91,z+.51)<.36 || Math.hypot(x+.30,z+.38)<.25)return false;
    if(Math.hypot(x-1.43,z+1.74)<.42 || Math.hypot(x+4.15,z-2.72)<.42)return false;
    return !grove.some(([tx,tz,r])=> Math.hypot(x-tx,z-tz)<r*.33+.12);
  }
  // Trees that stand close to the west paths; their trunks block like the grove's.
  const westTrees=[
    [-22.0,-5.3,1.1,0],[-24.9,-5.8,1.3,1],[-20.2,-6.1,.95,2],[-13.1,-4.3,1.05,1],[-12.7,-6.7,1.25,0],
    [-19.0,-7.8,1.2,1],[-14.5,-8.5,1.0,2],[-29.9,-1.5,1.2,0],[-31.7,.9,.9,2],[-31.6,8.6,1.1,1],[-33.2,5.4,1.25,0],
    [-22.6,12.6,1.3,0],[-15.9,11.7,1.1,1],[-12.5,-1.4,1.0,2],
    [-7.6,-1.6,.9,0],[-27.6,-5.0,1.0,2],[-11.0,-4.6,.9,1]
  ];
  // Round solids in the west part: [x,z,radius]
  const westRound=[
    [ZELKOVA.x,ZELKOVA.z,ZELKOVA.ring+.12],[FOUNTAIN.x,FOUNTAIN.z,FOUNTAIN.r+.15],[MAILBOX.x,MAILBOX.z,.24]
  ];
  const lamps=[[-14.3,3.75],[-21.6,4.45],[-21.15,-1.85],[-9.0,4.2],[...hp(1.78,3.62)],[-9.95,-3.0]];
  const signs={north:[-15.75,-7.05],east:[-8.65,-3.3],south:[-17.95,10.15],west:[-30.85,3.75],fork:[-11.75,1.85]};
  // Solids described in a local frame: [frame, halfX, halfZ, centre offset along local z]
  const westBoxes=[
    [CART,1.02,.68,-.15],[BOARD,.78,.42,-.2],
    [{x:benchA.x,z:benchA.z,yaw:benchA.h},.95,.28],[{x:benchB.x,z:benchB.z,yaw:benchB.h},.95,.28],
    [HOME,1.95,1.62]
  ];
  // the low yard fence: posts along these lines, a gate gap between local x .6 and 1.5 on the front
  const fenceRuns=[[[-2.3,1.3],[-2.3,3.6]],[[-2.3,3.6],[.55,3.6]],[[1.55,3.6],[2.4,3.6]],[[2.4,3.6],[2.4,1.3]]].map(r=>r.map(([a,b])=>hp(a,b)));
  function inYard(x,z){const q=toLocal(HOME,x,z);return q.x>-2.08&&q.x<2.18&&q.z>1.45&&q.z<3.38;}
  function westWalk(x,z){
    if(!Number.isFinite(x+z)||x>-7.0||x< -31.3||z< -7.7||z>10.7)return false;
    let ok=((x-SQ.x)/SQ.rx)**2+((z-SQ.z)/SQ.rz)**2<1||inYard(x,z);
    if(!ok)for(const c of corridors){
      if(x<c.minX||x>c.maxX||z<c.minZ||z>c.maxZ)continue;
      if(segDist(x,z,c.pts)<c.hw){ok=true;break;}
    }
    if(!ok)return false;
    for(const [cx,cz,r] of westRound)if((x-cx)**2+(z-cz)**2<r*r)return false;
    for(const [lx,lz] of lamps)if((x-lx)**2+(z-lz)**2<.05)return false;
    for(const s of Object.values(signs))if((x-s[0])**2+(z-s[1])**2<.05)return false;
    for(const [tx,tz,r] of westTrees){const rr=r*.33+.12;if((x-tx)**2+(z-tz)**2<rr*rr)return false;}
    for(const [o,hx,hz,oz=0] of westBoxes){const q=toLocal(o,x,z);if(Math.abs(q.x)<hx&&Math.abs(q.z-oz)<hz)return false;}
    for(const [a,b] of fenceRuns)if(segDist(x,z,[a,b])<.2)return false;
    // the yard planting and pots
    const q=toLocal(HOME,x,z);
    if(q.x>-2.2&&q.x<-.75&&q.z>2.12&&q.z<3.45)return false;   // vegetable bed
    if(q.x>1.25&&q.x<1.95&&q.z>1.35&&q.z<1.95)return false;  // pots by the door
    if(q.x>-1.95&&q.x<-1.2&&q.z>1.35&&q.z<1.95)return false;  // woodpile
    return true;
  }
  function villageWalk(x,z){return gardenWalk(x,z)||westWalk(x,z);}
  function indoorWalk(x,z) {
    if(!Number.isFinite(x+z)||x< -2.83 || x>2.87 || z < -2.23 || z>2.28)return false;
    if(x<-.71 && z < -1.18 || x>-.1 && x<.65 && z < -1.95)return false;
    if(room.seats.some(s=>Math.abs(x-s.x)<.253 && Math.abs(z-s.z)<.25))return false;
    return Math.hypot((x-1.905)*1.12,z-.04)>.34;
  }
  function denWalk(x,z){
    if(!Number.isFinite(x+z)||x< -1.72||x>1.74||z< -3.0||z>3.12)return false;
    if(x< -.6&&z< -.98)return false;                    // bed
    if(x> -.7&&x<1.2&&z< -2.56)return false;           // window bench
    if(x>1.12&&z< -2.36)return false;                   // stove
    if(x< -1.2&&z> -.72&&z<.66)return false;           // wardrobe
    if(x< -1.28&&z>.86&&z<1.9)return false;            // washstand
    if((x-.72)**2+(z-.32)**2<.46*.46)return false;     // armchair
    if((x-1.45)**2+(z+.38)**2<.22*.22)return false;    // floor lamp
    return true;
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
  // drawn west paths: [points, drawn width, colour]
  const westTracks=[[LANE,.95,'#d3bb8f'],[EASTP,.7,'#cdb98d'],[NORTHP,.78,'#c9b48a'],[SOUTHP,.78,'#cdb88e'],[WESTP,.82,'#cbb68b']];
  let gradeSeason='여름';
  function mixHex(a,b,t){
    const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),c=k=>Math.round(((x>>k)&255)*(1-t)+((y>>k)&255)*t);
    return '#'+((c(16)<<16)|(c(8)<<8)|c(0)).toString(16).padStart(6,'0');
  }
  // The same ground and leaves, shifted by the season. Only greenish colours move; wood, tile and water stay.
  // A colour written as '=#rrggbb' is the player's own choice and is never graded.
  function seasonal(hex){
    if(typeof hex==='string'&&hex[0]==='=')return hex.slice(1);
    if(gradeSeason==='여름'||typeof hex!=='string'||hex[0]!=='#'||hex.length!==7)return hex;
    const n=parseInt(hex.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;
    if(!(g>=r&&g>=b&&g-Math.min(r,b)>=10))return hex;
    if(gradeSeason==='겨울'){
      // Cooler and quieter, not whiter: keep each colour's own lightness so grass, path, leaves and water stay apart.
      // Open ground (light greens) gets a thin frost; dark leaves only lose colour.
      const lum=Math.round(.299*r+.587*g+.114*b),grey='#'+lum.toString(16).padStart(2,'0').repeat(3);
      const cool=mixHex(mixHex(hex,grey,.15),'#a5c2d2',.10);
      return lum>150?mixHex(cool,'#f4f8f4',.08):mixHex(cool,'#3f6468',.08);
    }
    if(gradeSeason==='가을')return mixHex(hex,'#d0a552',.36);
    return mixHex(hex,'#c9e0aa',.18);
  }
  // A curve through the points (open), and a closed outline through the points.
  function curve(pts,per=5,closed=false){
    const n=pts.length,at=i=>closed?pts[(i%n+n)%n]:pts[Math.max(0,Math.min(n-1,i))],out=[],last=closed?n:n-1;
    for(let i=0;i<last;i++){
      const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
      for(let k=0;k<per;k++){const t=k/per,t2=t*t,t3=t2*t;
        out.push(b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3)));}
    }
    if(!closed)out.push(pts[n-1].slice());
    return out;
  }
  function rng(seed){let a=seed>>>0;return()=>((a=(Math.imul(a,1664525)+1013904223)>>>0)/4294967296);}
  const GROUND=['terrain','distant','water','ripples','path','floor','paving','meadow','rug'];
  function painter(T,inks={}) {
    const group=new T.Group(), batches=new Map(), shared=new Map();
    const positions=new T.Vector3(), direction=new T.Vector3(), up=new T.Vector3(0,1,0);
    const colors=new Map(), node=new T.Object3D(), normalMatrix=new T.Matrix3();
    const unitBox=new T.BoxGeometry(1,1,1), cache=new Map();
    function cached(key,make){if(!cache.has(key))cache.set(key,make());return cache.get(key);}
    let tag='terrain', ink='surface', frame=null;
    function scoped(t,fn,style='surface'){const a=tag,b=ink;tag=t;ink=style;fn();tag=a;ink=b;}
    // Draw in a turned local frame (a building, a cart); everything stays in the same merged batches.
    function place(x,z,yaw,fn){const old=frame,m=new T.Matrix4().makeRotationY(yaw).setPosition(x,0,z);frame=old?old.clone().multiply(m):m;fn();frame=old;}
    function color(v){if(!colors.has(v))colors.set(v,new T.Color(seasonal(v)));return colors.get(v);}
    // A colour may be one ink, or [low, high]: the low ink where the surface faces down, the high ink where it faces up,
    // so a round form carries its own soft light (leaves, bushes, cushions).
    const tone=new T.Color();
    function put(g,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,q=null){
      const key=tag+'|'+ink;
      if(!batches.has(key))batches.set(key,{tag,ink,p:[],n:[],c:[],idx:[]});
      const m=batches.get(key), p=g.attributes.position,n=g.attributes.normal;
      const own=g.attributes.color, two=!own&&Array.isArray(c), cc=own?null:two?color(c[0]):color(c), hi=two?color(c[1]):null;
      node.position.set(x,y,z);node.scale.set(sx,sy,sz);
      if(q)node.quaternion.copy(q);else node.rotation.set(rx,ry,rz);
      node.updateMatrix();if(frame)node.matrix.premultiply(frame);normalMatrix.getNormalMatrix(node.matrix);
      const off=m.p.length/3;
      for(let i=0;i<p.count;i++){
        positions.fromBufferAttribute(p,i).applyMatrix4(node.matrix);m.p.push(positions.x,positions.y,positions.z);
        direction.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();m.n.push(direction.x,direction.y,direction.z);
        if(own)m.c.push(own.getX(i),own.getY(i),own.getZ(i));
        else if(two){const t=Math.min(1,Math.max(0,.46+.62*direction.y));tone.copy(cc).lerp(hi,t*t*(3-2*t));m.c.push(tone.r,tone.g,tone.b);}
        else m.c.push(cc.r,cc.g,cc.b);
      }
      if(g.index)for(let i=0;i<g.index.count;i++)m.idx.push(off+g.index.getX(i));
      else for(let i=0;i<p.count;i++)m.idx.push(off+i);
    }
    // A box whose edges are eased. Each face keeps its own flat normal and the narrow strips between faces blend
    // them, so the edge catches light as a rounded edge does. Thin plates and tiny bits stay plain.
    function easedBox(w,h,d,r){
      const half=[w/2,h/2,d/2],P=[],N=[],I=[],id=(a,s,su,sv)=>a*8+(s>0?4:0)+(su>0?2:0)+(sv>0?1:0);
      for(let a=0;a<3;a++)for(const s of [-1,1])for(const su of [-1,1])for(const sv of [-1,1]){
        const u=(a+1)%3,v=(a+2)%3,q=[0,0,0],n=[0,0,0];
        q[a]=s*half[a];q[u]=su*(half[u]-r);q[v]=sv*(half[v]-r);n[a]=s;
        const k=id(a,s,su,sv)*3;P[k]=q[0];P[k+1]=q[1];P[k+2]=q[2];N[k]=n[0];N[k+1]=n[1];N[k+2]=n[2];
      }
      const tri=(i,j,k)=>{
        // wind every triangle so that it faces the way its corners' normals point
        const ax=P[j*3]-P[i*3],ay=P[j*3+1]-P[i*3+1],az=P[j*3+2]-P[i*3+2],bx=P[k*3]-P[i*3],by=P[k*3+1]-P[i*3+1],bz=P[k*3+2]-P[i*3+2];
        const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
        const sx=N[i*3]+N[j*3]+N[k*3],sy=N[i*3+1]+N[j*3+1]+N[k*3+1],sz=N[i*3+2]+N[j*3+2]+N[k*3+2];
        if(nx*sx+ny*sy+nz*sz>=0)I.push(i,j,k);else I.push(i,k,j);
      };
      const quad=(a,b,c,e)=>{tri(a,b,c);tri(a,c,e);};
      for(let a=0;a<3;a++)for(const s of [-1,1])quad(id(a,s,-1,-1),id(a,s,1,-1),id(a,s,1,1),id(a,s,-1,1));
      // the corner of face a that lies towards sign sb on axis b and sign sc on axis c
      const at=(a,sa,b,sb,c,sc)=>{const u=(a+1)%3;return u===b?id(a,sa,sb,sc):id(a,sa,sc,sb);};
      for(let a=0;a<3;a++)for(let b=a+1;b<3;b++){const c=3-a-b;
        for(const sa of [-1,1])for(const sb of [-1,1])quad(at(a,sa,b,sb,c,-1),at(a,sa,b,sb,c,1),at(b,sb,a,sa,c,1),at(b,sb,a,sa,c,-1));}
      for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1])tri(at(0,sx,1,sy,2,sz),at(1,sy,0,sx,2,sz),at(2,sz,0,sx,1,sy));
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);
      return g;
    }
    // Boards cut from different planks are never quite the same colour: a wooden box as large as a board is
    // nudged a little lighter or darker by where it lies. Small bits and anything that is not wood stay as written.
    function woody(c,x,y,z,w,h,d){
      if(typeof c!=='string'||c[0]!=='#'||c.length!==7||Math.max(w,h,d)<.25)return c;
      const n=parseInt(c.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;
      if(!(r>g&&g>b&&r-b>=38&&r-b<=135&&r<226&&r>95))return c;
      const k=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453,t=(k-Math.floor(k))-.5;
      return mixHex(c,t>0?'#fff0d2':'#4a3324',Math.abs(t)*.13);
    }
    function box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,ease,q=null){
      c=woody(c,x,y,z,w,h,d);
      const least=Math.min(w,h,d);
      const r=ease===undefined?(least<.045?0:Math.min(.026,least*.17)):Math.min(ease,least*.49);
      if(!(r>0)){put(unitBox,c,x,y,z,w,h,d,rx,ry,rz,q);return;}
      const g=easedBox(w,h,d,r);put(g,c,x,y,z,1,1,1,rx,ry,rz,q);g.dispose();
    }
    // A plastered wall: one colour, a touch deeper toward the ground and lighter under the eave.
    function wall(x,y,z,w,h,d,c,ry=0){
      const g=new T.BoxGeometry(w,h,d,1,5,1),pos=g.attributes.position,low=new T.Color(seasonal(mixHex(c,'#8a6f55',.11))),high=new T.Color(seasonal(mixHex(c,'#fffaf0',.20))),C=[];
      for(let i=0;i<pos.count;i++){const t=pos.getY(i)/h+.5,k=t*t*(3-2*t);C.push(low.r+(high.r-low.r)*k,low.g+(high.g-low.g)*k,low.b+(high.b-low.b)*k);}
      g.setAttribute('color',new T.Float32BufferAttribute(C,3));put(g,null,x,y,z,1,1,1,0,ry,0);g.dispose();
    }
    // Draw with another answer to light (see finalize): 'glaze' for cups and teapots.
    function styled(style,fn){const b=ink;ink=style;fn();ink=b;}
    // Roof tiles on a slope. a to b is the eave, d the ridge end above a. Each course is tipped so its lower
    // edge rides on the course below, courses are laid half a tile apart, and every tile has its own thickness.
    function tiles(a,b,d,rows,cols,inks,thick=.062){
      const A=new T.Vector3(...a),u=new T.Vector3(...b).sub(A),v=new T.Vector3(...d).sub(A);
      const w=u.length()/cols,l=v.length()/rows;u.normalize();v.normalize();
      const n=new T.Vector3().crossVectors(u,v).normalize();if(n.y<0)n.negate();
      const tip=Math.atan2(thick*.8,l),vt=v.clone().multiplyScalar(Math.cos(tip)).addScaledVector(n,-Math.sin(tip));
      const nt=n.clone().multiplyScalar(Math.cos(tip)).addScaledVector(v,Math.sin(tip));
      const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(u,nt,new T.Vector3().crossVectors(u,nt)));
      const c=new T.Vector3();
      for(let i=0;i<rows;i++){
        const odd=i%2,count=cols+odd;
        for(let j=0;j<count;j++){
          // an odd course starts and ends with a half tile
          let lo=odd?j-.5:j,hi=lo+1;lo=Math.max(0,lo);hi=Math.min(cols,hi);
          const mid=(lo+hi)/2,wide=(hi-lo)*w;
          c.copy(A).addScaledVector(u,mid*w).addScaledVector(v,(i+.46)*l).addScaledVector(n,thick*.62);
          box(c.x,c.y,c.z,wide-.012,thick,l*1.2,inks[(i*2+j+Math.floor(j/2)+odd)%inks.length],0,0,0,.019,q);
        }
      }
    }
    // Round forms get as many segments as their size on screen needs.
    function orb(x,y,z,w,h,d,c,rot=0,steps=9){
      const size=Math.max(w,h,d),seg=size<.07?[7,5]:size<.3?[12,8]:size<1.2?[18,10]:[26,10];
      const g=cached('orb'+seg[0],()=>new T.SphereGeometry(1,seg[0],seg[1]));
      put(g,c,x,y,z,w,h,d,0,rot,0);
    }
    function dome(x,y,z,w,h,d,c,rot=0){
      const g=cached('dome',()=>new T.SphereGeometry(1,24,10,0,TAU,0,Math.PI/2));
      put(g,c,x,y,z,w,h,d,0,rot,0);
    }
    function post(x,y,z,rb,rt,h,c,n=8,ry=0){
      // four and three sided posts are meant to be square or pointed; anything rounder is made really round
      const wide=Math.max(rb,rt);
      if(n>=5)n=Math.max(n,wide<.04?8:wide<.16?16:wide<.5?28:36);
      const key=['post',rb,rt,h,n].join(':');
      put(cached(key,()=>new T.CylinderGeometry(rt,rb,h,n)),c,x,y,z,1,1,1,0,ry);
    }
    function disc(x,y,z,rx,rz,h,c,n=16,ry=0){n=Math.max(n,24);put(cached('disc'+n,()=>new T.CylinderGeometry(1,1,1,n)),c,x,y,z,rx,h,rz,0,ry);}
    function beam(a,b,r,c,rt=r,n=6){
      const av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av);
      const len=v.length();if(!len)return;const mid=av.add(bv).multiplyScalar(.5);
      const q=new T.Quaternion().setFromUnitVectors(up,v.normalize());
      if(n>=5)n=Math.max(n,Math.max(r,rt)<.03?7:Math.max(r,rt)<.12?10:16);
      put(cached('stick'+[r,rt,n],()=>new T.CylinderGeometry(rt,r,1,n)),c,mid.x,mid.y,mid.z,1,len,1,0,0,0,q);
    }
    // A turned shape (table top, pot, basin): a profile [[radius, height], ...] spun round, smooth along the profile.
    // A profile point may carry a third value 1 to keep a crisp edge there.
    function turned(x,y,z,profile,c,n=24,sx=1,sz=1,ry=0){
      const key='turn'+n+JSON.stringify(profile);
      const g=cached(key,()=>{
        const pts=[],rows=[];
        profile.forEach(([r,h,crisp],i)=>{rows.push(i);if(crisp&&i>0&&i<profile.length-1)rows.push(i);});
        const P=[],N=[],I=[];
        rows.forEach((pi,row)=>{
          const [r,h]=profile[pi],prev=profile[Math.max(0,pi-1)],next=profile[Math.min(profile.length-1,pi+1)];
          const dup=rows[row-1]===pi?1:rows[row+1]===pi?-1:0;
          // slope from the neighbours on the side this row belongs to
          const a=dup===1?profile[pi]:prev,b=dup===-1?profile[pi]:next;
          let dr=b[0]-a[0],dh=b[1]-a[1];const len=Math.hypot(dr,dh)||1;const nr=dh/len,nh=-dr/len;
          for(let j=0;j<=n;j++){const t=j/n*TAU;P.push(r*Math.sin(t),h,r*Math.cos(t));N.push(nr*Math.sin(t),nh,nr*Math.cos(t));}
        });
        for(let row=0;row<rows.length-1;row++){
          if(rows[row]===rows[row+1])continue;
          for(let j=0;j<n;j++){const a=row*(n+1)+j,b=a+1,cc=a+n+1,d=cc+1;I.push(a,b,d,a,d,cc);}
        }
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));geo.setIndex(I);
        return geo;
      });
      put(g,c,x,y,z,sx,1,sz,0,ry,0);
    }
    // A soft lump: a ball with a few slow swells, smooth all over. Leaves, bushes, clouds of flowers.
    const lumps=new Map();
    function lumpGeometry(detail,variant,swell,squareness){
      const key=[detail,variant,swell,squareness].join(':');
      if(lumps.has(key))return lumps.get(key);
      const base=new T.IcosahedronGeometry(1,detail),src=base.attributes.position,P=[],N=[];
      const f=[1.7+variant*.37,2.3+variant*.21,2.9-variant*.17,1.3+variant*.29],ph=[variant*1.7,variant*2.9+1,variant*.83+2,variant*2.1];
      const shape=(x,y,z)=>{
        if(squareness){const e=1-squareness;x=Math.sign(x)*Math.abs(x)**e;y=Math.sign(y)*Math.abs(y)**e;z=Math.sign(z)*Math.abs(z)**e;const l=Math.hypot(x,y,z);x/=l;y/=l;z/=l;}
        const k=1+swell*(Math.sin(f[0]*x+ph[0])*Math.sin(f[1]*y+ph[1])+.6*Math.sin(f[2]*z+ph[2])*Math.cos(f[3]*x+f[1]*y+ph[3]));
        return [x*k,y*k,z*k];
      };
      const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),e=.004;
      for(let i=0;i<src.count;i++){
        a.fromBufferAttribute(src,i).normalize();
        // two directions on the sphere next to this one give the true normal of the swollen surface
        u.set(a.y,-a.x,0);if(u.lengthSq()<.01)u.set(0,a.z,-a.y);u.normalize();v.crossVectors(a,u);
        const p0=shape(a.x,a.y,a.z);
        b.copy(a).addScaledVector(u,e).normalize();c.copy(a).addScaledVector(v,e).normalize();
        const p1=shape(b.x,b.y,b.z),p2=shape(c.x,c.y,c.z);
        u.set(p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]);v.set(p2[0]-p0[0],p2[1]-p0[1],p2[2]-p0[2]);
        b.crossVectors(u,v).normalize();if(b.dot(a)<0)b.negate();
        P.push(p0[0],p0[1],p0[2]);N.push(b.x,b.y,b.z);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
      base.dispose();lumps.set(key,g);return g;
    }
    function lump(x,y,z,rx,ry,rz,c,seed=0,detail,swell=.085){
      const size=Math.max(rx,ry,rz);if(detail===undefined)detail=size<.2?1:size<.75?2:3;
      put(lumpGeometry(detail,Math.abs(Math.round(seed))%7,swell,0),c,x,y,z,rx,ry,rz,0,(seed*1.37)%TAU,0);
    }
    // A stone: rounded but firm, squarer than a lump and without swells that read as soft.
    function stone(x,y,z,rx,ry,rz,c,seed=0){
      put(lumpGeometry(Math.max(rx,ry,rz)<.14?1:2,Math.abs(Math.round(seed))%7,.035,.28),c,x,y,z,rx,ry,rz,0,(seed*2.11)%TAU,0);
    }
    // A cushion or mattress: a box blown up from inside, with round corners and a fuller middle.
    function pillow(x,y,z,w,h,d,c,ry=0,puff=.5,rx=0,rz=0){
      const key='pillow'+puff;
      const g=cached(key,()=>{
        const src=new T.SphereGeometry(1,26,16),a=src.attributes.position,P=[],N=[],e=2/(2+puff*5);
        const shape=(x,y,z)=>{const pw=t=>Math.sign(t)*Math.abs(t)**e;return [pw(x),Math.sign(y)*Math.abs(y)**(e*1.25+.2),pw(z)];};
        const q=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),b=new T.Vector3(),c2=new T.Vector3(),d=.01;
        for(let i=0;i<a.count;i++){
          q.fromBufferAttribute(a,i).normalize();
          u.set(q.z,0,-q.x);if(u.lengthSq()<.0004)u.set(1,0,0);u.normalize();v.crossVectors(q,u);
          const p0=shape(q.x,q.y,q.z);b.copy(q).addScaledVector(u,d).normalize();c2.copy(q).addScaledVector(v,d).normalize();
          const p1=shape(b.x,b.y,b.z),p2=shape(c2.x,c2.y,c2.z);
          u.set(p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]);v.set(p2[0]-p0[0],p2[1]-p0[1],p2[2]-p0[2]);
          b.crossVectors(u,v);if(b.lengthSq()<1e-12)b.copy(q);b.normalize();if(b.dot(q)<0)b.negate();
          P.push(p0[0],p0[1],p0[2]);N.push(b.x,b.y,b.z);
        }
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(src.index.clone());
        src.dispose();return g;
      });
      put(g,c,x,y,z,w/2,h/2,d/2,rx,ry,rz);
    }
    // A small soft shadow where something stands on the ground: darkest in the middle, gone at the rim.
    // It is multiplied onto the ground layers only (see finalize), so it never darkens what stands on it.
    function contact(x,z,rx,rz,ry=0,dark=.26,y=.02){
      const g=cached('contact'+dark,()=>{
        const P=[0,0,0],C=[1-dark,1-dark*1.04,1-dark*1.1],I=[],n=16,rings=[[.5,.62],[.8,.24],[1,0]];
        rings.forEach(([r,k])=>{for(let j=0;j<n;j++){const t=j*TAU/n;P.push(Math.sin(t)*r,0,Math.cos(t)*r);C.push(1-dark*k,1-dark*1.04*k,1-dark*1.1*k);}});
        for(let j=0;j<n;j++)I.push(0,1+j,1+(j+1)%n);
        for(let r=0;r<rings.length-1;r++)for(let j=0;j<n;j++){const a=1+r*n+j,b=1+r*n+(j+1)%n,c2=a+n,d=b+n;I.push(a,c2,d,a,d,b);}
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
        geo.setAttribute('normal',new T.Float32BufferAttribute(P.map((v,i)=>i%3===1?1:0),3));
        geo.setAttribute('color',new T.Float32BufferAttribute(C,3));geo.setIndex(I);return geo;
      });
      const a=tag,b=ink;tag='contact';ink='contact';put(g,null,x,y,z,rx,1,rz,0,ry,0);tag=a;ink=b;
    }
    function face(points,c) {
      const coords=[];
      for(let k=2;k<points.length;k++)coords.push(...points[0],...points[k-1],...points[k]);
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.computeVertexNormals();
      put(g,c,0,0,0);g.dispose();
    }
    function path(points,width,c,y){
      points=curve(points,6);
      const rails=points.map((v,i)=>{
        const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)];
        const dx=next[0]-prev[0],dz=next[1]-prev[1],k=width/2/Math.hypot(dx,dz);
        return [[v[0]-dz*k,y,v[1]+dx*k],[v[0]+dz*k,y,v[1]-dx*k]];
      });
      rails.forEach((r,i)=>{if(i)face([rails[i-1][0],r[0],r[1],rails[i-1][1]],c);});
      for(const v of [points[0],points[points.length-1]])post(v[0],y-.004,v[1],width/2,width/2,.008,c,28);
    }
    function finalize(){
      for(const g of lumps.values())g.dispose();
      for(const b of batches.values()){
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.idx);g.computeBoundingSphere();
        if(!shared.has(b.ink))shared.set(b.ink,b.ink==='contact'
          ?new T.MeshBasicMaterial({vertexColors:true,blending:T.MultiplyBlending,depthTest:false,depthWrite:false,fog:false})
          :b.ink==='glaze'?new T.MeshPhongMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,shininess:42,specular:0x2c2a26})
          :new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,
          emissive: b.ink==='glow'?0xffb46c:b.ink==='lamp'?(inks.lamp||0xffc46b):0x000000,emissiveIntensity:0}));
        const mesh=new T.Mesh(g,shared.get(b.ink));
        mesh.name=b.tag;mesh.userData.kind=b.tag;mesh.receiveShadow=b.ink!=='contact';
        // the ground is drawn first, contact shadows next, everything that stands on the ground after them
        mesh.renderOrder=GROUND.includes(b.tag)?-3:b.ink==='contact'?-1:0;
        mesh.castShadow=!['terrain','distant','water','ripples','path','floor','small-plants','reed-bed','shadows','paving','meadow','far-trees','fountain-water','rug','contact'].includes(b.tag);
        group.add(mesh);
      }
      unitBox.dispose();for(const g of cache.values())g.dispose();
      return {group,shared};
    }
    return {T,box,orb,dome,post,disc,beam,face,path,put,scoped,place,finalize,turned,lump,stone,pillow,tiles,contact,wall,styled};
  }
  function ellipse(p,x,z,rx,rz,color,y=.012,n=30){
    const points=[];
    for(let i=0;i<n;i++){
      const a=-i*TAU/n, wiggle=1+.06*Math.sin(a*3+x);
      points.push([x+Math.cos(a)*rx*wiggle,y,z+Math.sin(a)*rz*wiggle]);
    }
    p.face(points,color);
  }
  function bush(p,x,z,r,c,h=.64){
    p.contact(x+.04,z+.05,r*1.25,r*.9,0,.2);
    // two or three lumps that lean on each other
    const k=Math.round(x*7+z*13);
    p.lump(x,h*r*.92,z,r,h*r,r*.8,c,k,2);
    p.lump(x+r*.52,h*r*.62,z+r*.2,r*.56,h*r*.66,r*.5,c,k+3,1);
    p.lump(x-r*.46,h*r*.55,z-r*.24,r*.5,h*r*.58,r*.46,c,k+5,1);
  }
  function leaf(p,x,y,z,l,w,ang,c){
    const dx=Math.cos(ang),dz=Math.sin(ang);
    const end=[x+dx*l,y+l*.63,z+dz*l],mid=[x+dx*l*.47,y+l*.48,z+dz*l*.47];
    p.face([[x,y,z],[mid[0]-dz*w,mid[1]-.025,mid[2]+dx*w],end,mid],c);
    p.face([[x,y,z],mid,end,[mid[0]+dz*w,mid[1]-.025,mid[2]-dx*w]],c);
  }
  // A crown is a handful of soft lumps of different sizes leaning on each other; each is deeper underneath and paler on top.
  function foliage(p,x,y,z,rx,ry,rz,seed,pal){
    const k=rng(seed),low=pal[0],mid=pal[1],hi=pal[2],top=pal[3];
    p.lump(x,y+ry*.50,z,rx*.98,ry*.52,rz*.98,[low,hi],seed,2);
    const n=3;
    for(let i=0;i<n;i++){
      const a=i*TAU/n+k()*1.4,d=.50+k()*.2,s=.50+k()*.18,up=.30+k()*.40;
      p.lump(x+Math.cos(a)*rx*d,y+ry*up,z+Math.sin(a)*rz*d,rx*s,ry*s*.56,rz*s,[i%2?low:mid,i%3?hi:top],seed+i*5+1,rx>1.1?2:1);
    }
    p.lump(x+rx*.10,y+ry*.86,z-rz*.06,rx*.56,ry*.30,rz*.56,[mid,top],seed+31,rx>1.1?2:1);
  }
  const leaves=[['#5a8b6c','#6c9f74','#86b47f','#a6c98d'],['#5f9066','#72a26b','#8eb876','#acca86'],['#7c9862','#93aa64','#afbe6c','#c4cb7c']];
  // A trunk that is thicker at the foot, with a slight lean, and two boughs.
  function trunk(p,x,z,r,h,bark){
    p.contact(x,z+.04,r*.62,r*.5,0,.3);
    p.turned(x,0,z,[[r*.34,0],[r*.25,r*.08],[r*.19,r*.30],[r*.165,r*.9]],bark,14);
    p.beam([x,r*.8,z],[x-.04*r,h*.66,z],r*.168,bark,r*.10,10);
    p.beam([x,h*.36,z],[x-.48*r,h*.70,z+.12*r],.091*r,bark,.058*r,8);
    p.beam([x-.02,h*.4,z],[x+.43*r,h*.68,z-.13*r],.091*r,bark,.05*r,8);
    p.beam([x-.09*r,h*.18,z+.07*r],[x-.22*r,h*.32,z+.095*r],.048*r,bark,.032*r,7);
  }
  function tree(p,x,z,r,kind,seed){
    const h=(kind===2?2.34:2.95)*r, bark=kind===2?'#98775a':'#84664e';
    ellipse(p,x+.19*r,z+.06*r,1.05*r,.57*r,'#94b680');
    trunk(p,x,z,r,h,bark);
    const pal=leaves[kind];
    foliage(p,x-.34*r,h*.45,z+.13*r,r*.82,r*1.36,r*.72,seed,pal);
    foliage(p,x+.37*r,h*.49,z-.10*r,r*.79,r*1.45,r*.72,seed+11,pal);
    foliage(p,x-.11*r,h*.67,z-.06*r,r*.84,r*1.27,r*.77,seed+23,pal);
    if(kind===2)for(const [dx,dy,dz] of [[-.45,1.7,.58],[.39,1.76,.48],[-.12,2.12,.60]]){
      p.orb(x+dx*r,dy*r,z+dz*r,.094*r,.104*r,.088*r,'#ce9861',0,7);
    }
  }
  // A cheap tree for the far ring: one trunk and two or three rounded crowns.
  function farTree(p,x,z,s,kind,rand,close){
    const pal=leaves[kind%3],d=close?2:1;
    p.post(x,.5*s,z,.13*s,.09*s,1.0*s,kind===2?'#98775a':'#84664e',4);
    if(kind===1){conifer(p,x,z,s,pal,close?16:10);return;}
    // two draws, as before, so every later tree of the wood keeps its place and kind
    const k=Math.round(rand()*40+rand()*3);
    p.lump(x,1.55*s,z,.95*s,.9*s,.85*s,[pal[0],pal[1]],k,d);
    p.lump(x+.42*s,1.95*s,z-.18*s,.62*s,.62*s,.6*s,[pal[1],kind===2?pal[3]:pal[2]],k+3,d);
    if(close)p.lump(x-.46*s,1.32*s,z+.2*s,.56*s,.5*s,.52*s,[pal[0],pal[1]],k+5,1);
  }
  // A conifer: three soft skirts, each rounded at the hem and drawn in a little under the one above.
  function conifer(p,x,z,s,pal,n=16){
    const tier=(y,r,h,c)=>p.turned(x,y*s,z,n<12?[[.02*s,h*s],[r*.5*s,h*.5*s],[r*s,h*.05*s],[r*.7*s,-.04*s]]:[[.02*s,h*s],[r*.22*s,h*.82*s],[r*.55*s,h*.46*s],[r*.86*s,h*.16*s],[r*s,h*.04*s],[r*.94*s,-.03*s],[r*.62*s,-.05*s]],c,n);
    tier(.62,.98,1.36,pal[0]);tier(1.38,.76,1.2,pal[1]);tier(2.06,.5,1.0,pal[2]);
  }
  function i2c(pal,y){return y<1?pal[0]:y<2?pal[1]:pal[2];}
  function flowerBed(p,x,z,r,seed,count=11,tint,cheap=false){
    const rand=rng(seed);
    for(let i=0;i<count;i++){const a=rand()*TAU,rr=Math.sqrt(rand())*r,px=x+Math.cos(a)*rr,pz=z+Math.sin(a)*rr*.66;
      for(let j=0;j<3;j++)leaf(p,px,.015,pz,.14+rand()*.18,.042,j*TAU/3+rand(),moss[(i+j)%4]);
      if(i%3!==1){const yy=.16+rand()*.18;
        p.beam([px,.03,pz],[px+.015,yy,pz],.012,'#728960',.012,4);
        const fc=tint?tint[i%tint.length]:i%3?'#f4d18e':'#eac0a6';
        if(cheap)p.box(px,yy,pz,.1,.05,.1,fc,0,rand()*2);else p.lump(px,yy,pz,.059,.042,.06,fc,i,0,.04);
      }}
  }
  function fence(p,a,b,n){
    for(const h of [.27,.49])p.beam([a[0],h,a[1]],[b[0],h,b[1]],.049,'#b29972',.049,4);
    for(let i=0;i<=n;i++){const t=i/n,x=a[0]*(1-t)+b[0]*t,z=a[1]*(1-t)+b[1]*t;
      p.box(x,.30,z,.109,.60,.114,'#b79b74');
      p.post(x,.63,z,.078,.018,.09,'#cfb68d',4,Math.PI/4);}
  }
  // A knee-high picket fence for the yard
  function lowFence(p,a,b){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(len/.3)),ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
    p.beam([a[0],.3,a[1]],[b[0],.3,b[1]],.03,'#c7ab82',.03,4);
    p.beam([a[0],.14,a[1]],[b[0],.14,b[1]],.03,'#b99d75',.03,4);
    for(let i=0;i<=n;i++){const t=i/n,x=a[0]*(1-t)+b[0]*t,z=a[1]*(1-t)+b[1]*t;
      p.box(x,.21,z,.075,.42,.05,i%2?'#e1cda6':'#d8c29b',0,ang+Math.PI/2);
      p.post(x,.44,z,.045,.004,.06,'#e6d4b0',4,ang);}
  }
  function mug(p,x,y,z,s,c,angle=0){
    p.styled('glaze',()=>{
      p.turned(x,y,z,[[.30*s,.04*s],[.34*s,.10*s],[.40*s,.5*s],[.44*s,.88*s],[.425*s,.905*s],[.39*s,.89*s]],c,18);
      const g=new p.T.TorusGeometry(s*.30,s*.095,8,14);p.put(g,c,x+Math.cos(angle)*s*.41,y+s*.48,z-Math.sin(angle)*s*.41,1,1,1,0,angle);g.dispose();
    });
    p.post(x,y+s*.86,z,.385*s,.385*s,.02*s,'#795743',14);
  }
  function tabletop(p,x,z,sz=.56){
    p.contact(x,z+.03,.36,.3,0,.3);
    // a turned pedestal that swells at the foot, and a top whose rim is rounded where a hand rests on it
    p.turned(x,0,z,[[.215,0],[.225,.03],[.20,.07],[.10,.115],[.062,.18],[.052,.44],[.062,.66],[.10,.725]],'#87684f',18);
    p.turned(x,0,z,[[0,.724],[sz*.9,.724],[sz*.985,.74],[sz,.762],[sz*.985,.786],[sz*.93,.797],[0,.797]],'#c79d72',30);
    p.turned(x,0,z,[[0,.798],[sz*.86,.798],[sz*.90,.806],[sz*.86,.816],[0,.816]],'#dfb788',30);
  }
  function chair(p,x,z,heading,c=paint){
    p.contact(x,z+.02,.32,.3,0,.26);
    const d=[Math.sin(heading),Math.cos(heading)],r=[d[1],-d[0]],pt=(a,b)=>[x+r[0]*a+d[0]*b,z+r[1]*a+d[1]*b];
    for(const a of [-.15,.15])for(const b of [-.135,.135]){
      const c1=pt(a,b),c2=pt(a*1.16,b*1.16);
      p.beam([c2[0],.015,c2[1]],[c1[0],.34,c1[1]],.036,'#866a56',.031);
    }
    p.box(x,.31,z,.44,.067,.40,'#a07d61',0,heading);
    p.pillow(x,.372,z,.42,.095,.38,c,heading,.6);
    for(const a of [-.169,.169]){
      const f=pt(a,-.162),t=pt(a*1.10,-.244);
      p.beam([f[0],.31,f[1]],[t[0],.71,t[1]],.032,'#8e755a');}
    const b=pt(0,-.236);p.box(b[0],.656,b[1],.440,.165,.056,c,0,heading);
  }
  // One half of a plank bench, drawn in the seat's own frame (local +z is where the sitter looks).
  function benchHalf(p,s,width,wood=['#b79b74','#cdb48b','#a98a62','#866a56'],side=0){
    p.place(s.x,s.z,s.heading,()=>{
      p.contact(0,-.02,width*.62,.34,0,.26);
      p.box(0,.24,-.02,width,.07,.40,wood[0]);
      for(let k=0;k<3;k++)p.box(0,.278,-.14+k*.12,width-.03,.026,.108,mixHex(wood[1],k===1?'#fff2d6':'#7a5a40',k===1?.10:.06));
      p.box(0,.46,-.22,width,.34,.07,wood[2]);
      for(const dx of [-width/2+.07,width/2-.07])p.box(dx,.11,-.02,.06,.22,.06,wood[3]);
      if(side)p.box(side*(width/2+.02),.36,-.04,.06,.06,.42,wood[2]);
    });
  }
  function pot(p,x,z,r,kind=0){
    p.contact(x,z+.02,r*1.25,r*1.05,0,.28);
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
  function signpost(p,x,z,boards){
    p.contact(x,z+.02,.16,.13,0,.3);
    p.post(x,.64,z,.058,.064,1.28,'#6f5444',7);
    p.orb(x,1.30,z,.075,.05,.075,'#8b6b4f',0,7);
    boards.forEach(([ang,y,c],i)=>{
      // each board points along ang (a heading), its tip cut at 45 degrees
      const dx=Math.sin(ang),dz=Math.cos(ang),ry=ang-Math.PI/2;
      p.box(x+dx*.25,y,z+dz*.25,.56,.14,.045,c||(i%2?'#bd946b':'#cfaa80'),0,ry);
      p.box(x+dx*.55,y,z+dz*.55,.11,.14,.045,c||(i%2?'#bd946b':'#cfaa80'),0,ry+Math.PI/4);
      p.box(x+dx*.25-dz*.026,y,z+dz*.25+dx*.026,.40,.02,.012,'#8a6a4e',0,ry);
    });
  }
  function lampPost(p,x,z,h=1.72){
    p.contact(x,z+.03,.26,.21,0,.3);
    p.post(x,.06,z,.14,.16,.12,'#6f6457',8);
    p.post(x,h/2,z,.045,.055,h,'#5b5550',7);
    p.box(x,h+.02,z,.26,.04,.26,'#5b5550',0,Math.PI/4);
    p.scoped('lamps',()=>p.post(x,h+.17,z,.10,.12,.26,'#f8dba1',6),'glow');
    p.post(x,h+.34,z,.02,.17,.1,'#5b5550',6);
    p.orb(x,h+.41,z,.035,.035,.035,'#5b5550',0,5);
  }
  function cafe(p){
    const x=-2.42,z=-2.42,front=-1.16;
    p.scoped('cafe',()=>{
      p.box(x,.14,z,4.08,.28,2.64,'#b99a7b');p.wall(x,1.15,z,3.93,1.98,2.50,'#f2e2c0');
      p.box(x,.39,z,3.99,.30,2.53,'#cfbe99');
      for(const xx of [-4.34,-.50])p.box(xx,1.16,front+.035,.104,1.87,.115,cedar);
      p.box(x,2.08,front+.03,3.91,.14,.12,cedar);
      for(const zz of [-3.59,-2.55,-1.23])p.box(-.444,1.16,zz,.105,1.78,.108,'#b08a66');
      const l=-4.64,rr=-.19,near=-.94,far=-3.90,ap=-2.55,eave=2.06,tip=3.15;
      for(const zz of [front,-3.68])p.face([[l+.22,eave,zz],[ap,tip-.09,zz],[rr-.23,eave,zz]],'#f5e7c8');
      for(const [lo,hi] of [[l,ap],[ap,rr]]){
        const ly=lo===ap?tip:eave,hy=hi===ap?tip:eave;
        p.face([[lo,ly,near],[hi,hy,near],[hi,hy,far],[lo,ly,far]],tile[1]);
        p.face([[lo,ly,near],[hi,hy,near],[hi,hy-.12,near],[lo,ly-.12,near]],tile[0]);
        p.face([[lo,ly,near],[lo,ly,far],[lo,ly-.12,far],[lo,ly-.12,near]],tile[0]);
        // the eave end of this slope, and the ridge end above it
        const ex=lo===ap?hi:lo,ey=lo===ap?hy:ly;
        p.tiles([ex,ey,near],[ex,ey,far],[ap,tip,near],5,6,tile.slice(1));
        p.beam([ex,ey-.035,near+.02],[ex,ey-.035,far-.02],.05,tile[0],.05,8);
      }
      p.beam([ap,tip+.05,near+.03],[ap,tip+.05,far-.03],.115,'#b46a51',.115,7);
      for(const zz of [near+.03,far-.03])p.orb(ap,tip+.05,zz,.115,.115,.115,'#b46a51');
      p.beam([l,2.01,near],[ap,3.105,near],.065,'#8a5d47',.065,4);
      p.beam([ap,3.105,near],[rr,2.01,near],.065,'#8a5d47',.065,4);
      for(const s of [-1,1])p.beam([ap,2.13,front+.06],[ap+s*.68,2.65,front+.06],.042,cedar,.042,4);
      p.box(ap,2.58,front+.07,.075,.77,.07,cedar);
      p.box(-1.18,2.81,-3.19,.42,.97,.41,'#bb8a6c');p.box(-1.18,3.31,-3.19,.51,.12,.51,'#e0b592');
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
      archTrim(p,-3,front+.125,.84,1.675,.04,'#765c4b');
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
    const r=w/2,n=22,shape=[[x-r,y,z],[x+r,y,z],[x+r,y+h-r,z]];
    for(let i=1;i<=n;i++){const a=Math.PI*i/n;shape.push([x+r*Math.cos(a),y+h-r+r*Math.sin(a),z]);}
    p.face(shape,c);
  }
  // A rounded moulding that follows the same arch: two jambs and the curve over them.
  function archTrim(p,x,z,w,h,thick,c,y=.14){
    const r=w/2,n=14,pts=[[x+r,y,z],[x+r,y+h-r,z]];
    for(let i=1;i<=n;i++){const a=Math.PI*i/n;pts.push([x+r*Math.cos(a),y+h-r+r*Math.sin(a),z]);}
    pts.push([x-r,y,z]);
    for(let i=1;i<pts.length;i++)p.beam(pts[i-1],pts[i],thick,c,thick,8);
    for(const q of pts.slice(1,-1))p.orb(q[0],q[1],q[2],thick,thick,thick,c);
  }

  function landscape(p){
    const random=rng(419);
    p.scoped('terrain',()=>{
      const shore=[...edge.map(([z,x])=>[x,z])];
      for(let i=1;i<shore.length;i++){
        const [x,z]=shore[i-1],[xx,zz]=shore[i];
        p.face([[-65,0,z],[x,0,z],[xx,0,zz],[-65,0,zz]],'#a8c78e');
        p.face([[x,0,z],[xx,0,zz],[xx+.22,-.18,zz],[x+.22,-.18,z]],'#b5bf8f');
        p.face([[x+.22,-.18,z],[xx+.22,-.18,zz],[xx+.52,-.40,zz],[x+.52,-.40,z]],'#d8c69a');
        const f=farBank(z),ff=farBank(zz);
        p.face([[f,.03,z],[65,.03,z],[65,.03,zz],[ff,.03,zz]],'#a6c596');
        p.face([[f,.03,z],[ff,.03,zz],[ff-.24,-.24,zz],[f-.24,-.24,z]],'#b6c3a3');
        p.face([[f-.24,-.24,z],[ff-.24,-.24,zz],[ff-.48,-.40,zz],[f-.48,-.40,z]],'#d2c6a2');
      }
      for(let i=0;i<105;i++){
        const x=random()*20-13,z=random()*19-10;
        if(x>bank(z)-.6||tracks.some(row=>row.some(([px,pz])=>Math.hypot(x-px,z-pz)<.75)))continue;
        const c=i%3?'#96b87c':'#bcd49b';
        p.box(x,.010,z,.074,.013,.054,c,0,.12);
        p.box(x+.070,.010,z-.034,.061,.013,.045,c,0,.12);
        if(i%5===0)leaf(p,x-.03,.012,z,.110,.021,2.1,'#8ca674');
      }
    });
    p.scoped('distant',()=>{
      // The far skyline is an open meadow. A few rounded hills remain well behind the tea garden.
      for(const [x,z,rx,h,rz] of [[-15,-18,9,1.15,4.5],[-3.0,-18.6,5.4,.97,3.7],[15.9,-18.2,5.2,.94,4.0]])
        p.orb(x,-.61,z,rx,h,rz,'#a6c9a8',.19,20);
      for(const [x,z,r] of [[-9.3,-8.5,1.1],[-8,-9.3,.93],[-2.7,-10.3,.70],[1.9,-9.4,1.03],[-6.4,-11.7,.79]]){
        p.orb(x,.10,z,r*1.03,r*.66,r*.81,'#9cc09a',.32,12);
      }
      for(let i=0;i<10;i++){
        const z=-12+i*3.25,x=farBank(z)+.93+Math.sin(i)*.27;
        p.orb(x,.05,z,1.15+random()*.43,.62+random()*.31,1.33,'#a3c5a1',i,12);
      }
    });
    p.scoped('water',()=>{
      p.box(2,-.61,0,131,.55,130,'#57b4ba');
      // from the shore outwards the water goes from pale and clear to deep teal, without a line between
      const T=p.T,ramp=[[.20,'#cdebd9'],[.50,'#aee0cf'],[1.05,'#8cd1c8'],[2.2,'#6fc3c2'],[4.6,'#57b4ba']].map(([d,c])=>[d,new T.Color(c)]);
      {const P=[],N=[],C=[],I=[],m=ramp.length;
        edge.forEach(([z,x],i)=>{
          for(const [d,c] of ramp){P.push(x+d,-.326,z);N.push(0,1,0);C.push(c.r,c.g,c.b);}
          if(i)for(let k=0;k<m-1;k++){const a=(i-1)*m+k,b=a+1,c2=a+m,d2=c2+1;I.push(a,c2,d2,a,d2,b);}
        });
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
        g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);p.put(g,null,0,0,0);g.dispose();}
      // a few long calm reflections of the sky, brightest in the middle and fading into the water round them
      {const deep=new T.Color('#57b4ba'),lit=new T.Color('#86d2cc'),n=20,P=[0,0,0],N=[0,1,0],C=[lit.r,lit.g,lit.b],I=[];
        for(const [r,k] of [[.55,.55],[1,0]])for(let j=0;j<n;j++){const t=j*TAU/n;P.push(Math.sin(t)*r,0,Math.cos(t)*r);N.push(0,1,0);
          C.push(deep.r+(lit.r-deep.r)*k,deep.g+(lit.g-deep.g)*k,deep.b+(lit.b-deep.b)*k);}
        for(let j=0;j<n;j++){I.push(0,1+j,1+(j+1)%n);const a=1+j,b=1+(j+1)%n;I.push(a,a+n,b+n,a,b+n,b);}
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
        g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);
        const calm=rng(77);
        for(let i=0;i<9;i++){const z=-9+i*2.3+calm()*1.2,x=bank(z)+5.2+calm()*3.4;p.put(g,null,x,-.3245,z,.34+calm()*.3,1,1.5+calm()*1.6,0,.12*(calm()-.5));}
        g.dispose();}
    });
    p.scoped('ripples',()=>{
      for(let i=0;i<105;i++){
        const z=random()*25-13,x=bank(z)+.60+random()*9.2,sz=.13+random()*.42;
        p.box(x,-.307,z,sz,.014,.030,'#b4e0d4',0,.04);
        if(i%4===1)p.box(x-sz*.39,-.305,z+.066,sz*.54,.012,.025,'#a9dccf');
        if(i%9===2)p.box(x+.04,-.31,z+.15,sz*.77,.01,.14,'#4ba3ab');
      }
    });
    p.scoped('path',()=>{
      tracks.forEach((points,i)=>p.path(points,[1.25,.96,.68,.61][i],['#e2c896','#e7cf9f','#d9c596','#d0c090'][i],.032+i*.003));
      const terrace=[[-4.02,-1.12],[-.44,-1.12],[-.25,-.64],[-.53,-.18],[-1.28,.12],[-2.52,.06],[-3.13,-.06],[-3.76,-.32]];
      p.face(curve([[-4.02,-1.12],[-.44,-1.12]],1).concat(curve(terrace.slice(1),5)).map(([x,z])=>[x,.055,z]),'#dcc3a0');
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
      ellipse(p,-.93,5.62,.96,.55,'#e2c896',.045);
      for(const [xx,zz,s] of [[-1.88,5.46,.26],[-1.56,5.89,.23],[.02,5.71,.17]])
        p.stone(xx,.055,zz,s,.13,s*.70,'#b4ad91',xx*9);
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
        p.stone(x,-.22,z,r,r*.70,r*.67,'#9ca89b',x*7);
        p.stone(x+.15,-.265,z+.19,r*.5,r*.34,r*.4,'#bec1ac',z*5);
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
      pot(p,-4.15,2.72,.21,1);
    });
    // Each outdoor seat is its own mesh so a tap lands on the exact chair or bench board.
    outside.seats.forEach((s,i)=>p.scoped('seat-'+i,()=>{
      if(s.look==='bench'){
        const first=i%2===0;
        benchHalf(p,s,s.group==='landing'?.86:.8,s.group==='landing'?undefined:['#a98866','#c4a57c','#977656','#7b604d'],first?-1:1);
      }else chair(p,s.x,s.z,s.heading,s.look==='bank'?'#8e9a79':paint);
    }));
    p.scoped('gate',()=>{
      const {x,z}=outside.gate.sign;p.contact(x,z+.02,.16,.13,0,.3);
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
        bush(p,x,z,.55,'#8fb277');bush(p,x+.32,z+.14,.35,'#afc47c');
      }
    });
    cafe(p);
    westVillage(p);
  }

  // ---------- the west part: lane, square, my home, exits and the far ring ----------
  function westVillage(p){
    const random=rng(9071);
    p.scoped('meadow',()=>{
      // broad tone patches so the open ground is not one flat sheet
      for(const [x,z,rx,rz,c] of [[-17.5,8.8,6.5,3.2,'#a3bb84'],[-26.5,7.5,4.5,2.6,'#94af7a'],[-12,-3.2,3.6,2.4,'#a1b983'],
        [-23.5,-7.2,6,2.6,'#93ae79'],[-34,1,3.5,5,'#a0b883'],[-9.5,8.6,3.2,1.8,'#97b17c'],[-27.5,12.5,6,3,'#a3ba86'],
        [-17,-11.5,7,2.8,'#a2b984'],[-4.5,10.5,4,2.2,'#a0b883']])ellipse(p,x,z,rx,rz,c,.006);
      // a slightly warmer lawn ring around the paving
      ellipse(p,SQ.x,SQ.z,SQ.rx+.2,SQ.rz+.2,'#a7bd87',.009,20);
      // grass tufts, kept off the paths
      for(let i=0;i<85;i++){
        const x=-31+random()*24,z=-9+random()*19;
        if(villageWalk(x,z)&&random()<.6)continue;
        const c=i%3?'#96b87c':'#bcd49b';
        p.box(x,.010,z,.074,.013,.054,c,0,.12);p.box(x+.070,.010,z-.034,.061,.013,.045,c,0,.12);
        if(i%4===0)leaf(p,x-.03,.012,z,.13,.022,2.1,'#8ca674');
      }
      // the dandelion field that the south path leads into, thinning toward the square
      for(let i=0;i<90;i++){
        const x=-24+random()*13,z=5.6+random()*7.5;
        if(villageWalk(x,z)||random()*7.5<(9-z))continue;
        leaf(p,x,.01,z,.12,.03,random()*6,'#7f9f6c');
        p.box(x+.04,.09,z,.075,.04,.075,random()<.8?'#f2c94f':'#f7efd6',0,random());
      }
    });
    p.scoped('path',()=>{
      westTracks.forEach(([pts,w,c],i)=>p.path(pts,w,c,.034+i*.002));
      for(const [pts] of westTracks)for(let i=1;i<pts.length;i++){
        const [ax,az]=pts[i-1],[bx,bz]=pts[i];
        for(let j=0;j<3;j++){const t=random(),xx=ax+(bx-ax)*t,zz=az+(bz-az)*t;
          p.box(xx+(random()-.5)*.36,.05,zz+(random()-.5)*.24,.06+random()*.08,.011,.03,'#c4ad88',0,random()*.6);}
      }
      // the yard: stepping stones from the door to the gate, then a short gravel tongue to the square
      p.path(YARDP.slice(2),.5,'#cfba90',.036);ellipse(p,...YARDP[3],.5,.4,'#cfba90',.037);
      for(let i=0;i<5;i++){const t=i/4,[x,z]=hp(.55+(1.05-.55)*t,1.85+(3.55-1.85)*t);
        p.disc(x,.03,z,.24+(i%2)*.04,.19,.05,stone[i%5],8,i);}
      // path ends: a worn round patch where each exit path stops
      for(const pts of [EASTP,NORTHP,SOUTHP,WESTP]){const [x,z]=pts.at(-1);ellipse(p,x,z,.55,.42,'#c9b58c',.03);}
    });
    p.scoped('paving',()=>{
      // the square: warm flagstones in rings, a darker ring around the fountain basin (as in the island square)
      ellipse(p,SQ.x,SQ.z,SQ.px,SQ.pz,'#cdbf9f',.04,24);
      for(let ring=0;ring<4;ring++){
        const rr=1.55+ring*.62,n=10+ring*5;
        for(let i=0;i<n;i++){
          const a=i*TAU/n+ring*.37+random()*.06,x=FOUNTAIN.x+Math.cos(a)*rr,z=FOUNTAIN.z+Math.sin(a)*rr*.94;
          if(((x-SQ.x)/(SQ.px-.25))**2+((z-SQ.z)/(SQ.pz-.25))**2>1)continue;
          const len=.38+random()*.12;
          p.box(x,.047,z,len,.016,.27+random()*.06,ring===0?['#a99d86','#b2a68e'][i%2]:stone[(i+ring)%5],0,-a+Math.PI/2+(random()-.5)*.12);
        }
      }
      // a kerb of upright stones round the paving
      for(let i=0;i<44;i++){
        const a=i*TAU/44,x=SQ.x+Math.cos(a)*SQ.px,z=SQ.z+Math.sin(a)*SQ.pz;
        if(Math.hypot(x+16.8,z+1.5)<.8||Math.hypot(x+18.6,z-5.2)<.8||Math.hypot(x+21.9,z-2.4)<1.1||Math.hypot(x+14.6,z-2.3)<1.1||Math.hypot(x+21.6,z-1.6)<1)continue;
        p.box(x,.06,z,.24,.06,.14,i%2?'#b9ad94':'#c9bda3',0,-a+Math.PI/2);
      }
    });
    zelkova(p);fountain(p);teaCart(p);noticeBoard(p);mailbox(p);
    cottage(p);
    p.scoped('lamps-posts',()=>lamps.forEach(([x,z])=>lampPost(p,x,z)));
    // exits and the fork
    p.scoped('exit-north',()=>{signpost(p,...signs.north,[[Math.PI+.15,1.08],[Math.PI*.5+.4,.82]]);
      for(let i=0;i<3;i++)p.box(-16.35+i*.03,.05+i*.07,-7.75-i*.38,.95,.1+i*.14,.36,stone[i+1]);});
    p.scoped('exit-east',()=>{signpost(p,...signs.east,[[-.2,1.08],[Math.PI-.1,.82]]);
      // a rose arch over the end of the garden path, hedges either side
      const [ex,ez]=[-9.25,-4.05];
      for(const dx of [-.62,.62]){p.post(ex+dx,.85,ez,.05,.05,1.7,'#9b7a5a',6);}
      for(let i=0;i<=8;i++){const a=Math.PI*i/8;p.orb(ex-Math.cos(a)*.62,1.7+Math.sin(a)*.42,ez,.13,.11,.11,i%2?'#7f9c6f':'#6e8f68',0,6);
        if(i%2===0)p.orb(ex-Math.cos(a)*.62,1.72+Math.sin(a)*.42,ez+.09,.05,.05,.05,'#e6a3a0',0,5);}
      for(const [x,w] of [[-10.6,1.6],[-7.95,1.4]])p.box(x,.35,ez-.05,w,.7,.5,'#7d9a6d');
    });
    p.scoped('exit-south',()=>{signpost(p,...signs.south,[[0,1.08],[Math.PI*.5,.82]]);
      fence(p,[-20.6,10.45],[-19.5,10.4],2);fence(p,[-18.0,10.45],[-16.8,10.6],2);});
    p.scoped('exit-west',()=>{signpost(p,...signs.west,[[-Math.PI/2,1.08],[Math.PI-.3,.82]]);
      fence(p,[-31.3,1.6],[-31.4,2.35],1);fence(p,[-31.4,3.5],[-31.2,4.3],1);});
    p.scoped('fork-sign',()=>signpost(p,...signs.fork,[[Math.PI/2+.1,1.08],[Math.PI+.25,.86],[-Math.PI/2-.1,.64]]));
    p.scoped('lane-fence',()=>{
      // a split-rail fence along the north side of the lane, broken where the garden path leaves
      fence(p,[-7.9,2.0],[-9.9,2.22],3);fence(p,[-12.25,1.75],[-13.55,1.45],2);
      fence(p,[-25.2,4.95],[-28.2,4.75],4);
    });
    p.scoped('small-plants',()=>{
      const warm=['#f4d18e','#eac0a6','#e9a98f'],cool=['#c9b8e0','#f2ead2','#b9cbe6'],sun=['#f2c45a','#f6dc8a'];
      for(const [x,z,r,s,t] of [[-8.7,4.25,.5,1,warm],[-12.2,4.05,.45,2,cool],[-10.1,4.45,.35,3,sun],[-9.0,1.35,.45,4,cool],[-12.9,1.0,.5,5,warm],
        [-14.0,4.95,.55,6,sun],[-21.9,5.25,.5,7,warm],[-20.9,-2.85,.45,8,cool],[-15.0,-3.1,.4,9,warm],[-23.0,5.0,.35,10,cool],
        [-8.6,-4.95,.55,11,warm],[-9.9,-5.2,.5,12,cool]])flowerBed(p,x,z,r,900+s,7,t,true);
      // hedges and bushes that mark the edge of the square and the lane, never in a straight row
      for(const [x,z,r] of [[-13.7,5.4,.6],[-13.1,4.9,.42],[-21.7,-2.75,.4],[-13.4,-2.4,.6],[-12.8,-1.9,.42],
        [-22.8,5.9,.5],[-20.2,6.4,.48],[-15.7,6.6,.55],[-16.6,7.0,.4],[-11.0,5.1,.5],[-8.0,5.3,.45],[-17.4,-3.6,.5],[-19.0,-3.4,.42],
        [-28.6,2.0,.5],[-27.3,5.4,.45],[-30.2,5.3,.55],[-19.9,9.2,.5],[-17.4,9.6,.42],[-15.2,-6.0,.5],[-17.9,-6.4,.55]]){
        p.orb(x,.64*r,z,r,.64*r,r*.76,'#86a170',.27,7);p.orb(x+r*.6,.4*r,z+r*.3,r*.62,.4*r,r*.47,'#a3b375',.27,7);
      }
    });
    p.scoped('west-trees',()=>westTrees.forEach(([x,z,r,k],i)=>tree(p,x,z,r,k,i*41+17)));
    farRing(p);
  }
  function zelkova(p){
    const {x,z}=ZELKOVA;
    p.scoped('zelkova',()=>{
      // a raised stone ring round the old tree, roots spilling over it
      p.post(x,.13,z,ZELKOVA.ring,ZELKOVA.ring-.04,.26,'#b5a88f',14);
      p.post(x,.27,z,ZELKOVA.ring-.05,ZELKOVA.ring-.06,.03,'#cbbfa6',14);
      p.post(x,.28,z,ZELKOVA.ring-.15,ZELKOVA.ring-.15,.02,'#7f6a55',14);
      const bark='#7d6450',bark2='#8e735c';
      p.beam([x,.2,z],[x+.05,1.75,z-.02],.34,bark,.25,9);
      for(let i=0;i<5;i++){const a=i*TAU/5+.3;p.beam([x+Math.cos(a)*.22,.3,z+Math.sin(a)*.2],[x+Math.cos(a)*.5,.29,z+Math.sin(a)*.46],.09,bark2,.04,5);}
      // the vase shape: limbs rise and spread from one short trunk
      const limbs=[[-1.55,3.4,.35],[1.45,3.55,-.25],[-.35,3.9,-1.1],[.55,3.7,.9],[-.9,3.6,1.05],[1.1,3.95,-1.0]];
      for(const [dx,dy,dz] of limbs){p.beam([x+.03,1.6,z],[x+dx*.55,dy*.72,z+dz*.55],.16,bark,.1,6);
        p.beam([x+dx*.55,dy*.72,z+dz*.55],[x+dx,dy,z+dz],.1,bark2,.05,5);}
      const pal=['#5f7d63','#6f8f6a','#86a473','#9db47e'];
      for(const [dx,dy,dz,rx,ry,rz,s] of [[0,3.05,0,2.25,2.15,1.95,3],[-1.6,2.7,.4,1.45,1.6,1.35,7],[1.55,2.8,-.2,1.5,1.65,1.4,11],
        [-.3,2.95,-1.4,1.5,1.5,1.2,17],[.6,2.6,1.1,1.35,1.45,1.15,23],[-1.1,2.75,1.2,1.15,1.35,1.0,29]])
        foliage(p,x+dx,dy,z+dz,rx,ry,rz,s+500,pal);
      // a few fallen acorn caps on the ring for tori
      for(const [dx,dz] of [[-.6,.55],[-.45,.7],[.62,.45],[-.75,.3]])p.orb(x+dx,.3,z+dz,.035,.025,.035,'#a77d4e',0,5);
    });
  }
  function fountain(p){
    const {x,z,r}=FOUNTAIN;
    p.scoped('fountain',()=>{
      p.contact(x,z+.08,r*1.22,r*1.06,0,.2);
      p.post(x,.17,z,r,r-.04,.34,'#c5b79c',18);
      {const g=new p.T.TorusGeometry(r-.03,.08,5,22);p.put(g,'#dcd0b4',x,.4,z,1,1,1,Math.PI/2,0,0);g.dispose();}
      for(let i=0;i<12;i++){const a=i*TAU/12;p.box(x+Math.cos(a)*(r+.005),.18,z+Math.sin(a)*(r+.005),.03,.3,.25,'#b4a68b',0,-a+Math.PI/2);}
      p.post(x,.62,z,.13,.11,.62,'#c9bca1',10);
      p.post(x,.95,z,.38,.18,.14,'#d2c6aa',12);
      p.post(x,1.04,z,.36,.36,.03,'#cfc2a6',12);
      p.post(x,1.13,z,.07,.04,.16,'#c9bca1',8);p.orb(x,1.24,z,.065,.07,.065,'#d9cdb1',0,7);
    });
    p.scoped('fountain-water',()=>{
      p.post(x,.39,z,r-.06,r-.06,.02,'#7db8c2',18);
      p.post(x,1.045,z,.3,.3,.012,'#8ac2cb',12);
      for(let i=0;i<8;i++){const a=i*TAU/8+.2;p.beam([x+Math.cos(a)*.36,1.0,z+Math.sin(a)*.36],[x+Math.cos(a)*.5,.4,z+Math.sin(a)*.5],.018,'#b6d9e0',.012,4);}
      for(let i=0;i<7;i++){const a=i*2.1;p.box(x+Math.cos(a)*.65,.405,z+Math.sin(a)*.55,.16,.008,.03,'#b4d6de',0,a);}
    });
  }
  function teaCart(p){
    p.scoped('cart',()=>p.place(CART.x,CART.z,CART.yaw,()=>{
      p.contact(0,.08,.95,.62,0,.24);
      p.box(0,.62,0,1.25,.48,.62,'#a7805e');p.box(0,.62,.315,1.17,.4,.02,'#c79f74');
      for(let i=0;i<4;i++)p.box(-.44+i*.29,.62,.33,.02,.36,.01,'#8f6b4e');
      p.box(0,.88,0,1.35,.06,.7,'#d6b48a');
      for(const s of [-1,1]){
        const g=new p.T.TorusGeometry(.3,.045,5,12);p.put(g,'#6f5444',-.2,.32,s*.37,1,1,1,0,0,0);g.dispose();
        p.post(-.2,.32,s*.37,.05,.05,.08,'#8b6b4f',6);
        for(let k=0;k<4;k++)p.box(-.2,.32,s*.37,.035,.56,.02,'#7a5e49',0,0,k*Math.PI/4);
      }
      p.box(.42,.22,0,.06,.42,.06,'#7a5e49');
      for(const s of [-1,1])p.beam([.62,.8,s*.24],[1.02,.72,s*.28],.025,'#8b6b4f');
      for(const [dx,dz] of [[-.6,-.3],[.6,-.3],[-.6,.3],[.6,.3]])p.beam([dx,.9,dz],[dx,1.62,dz],.022,'#7a5e49');
      // striped canopy in the tea house colours
      for(let i=0;i<8;i++){const ax=-.72+i*.18,bx=ax+.18,c=i%2?'#91a998':'#f4dfb7';
        p.face([[ax,1.7,-.18],[bx,1.7,-.18],[bx,1.6,.42],[ax,1.6,.42]],c);
        p.face([[ax,1.7,-.18],[bx,1.7,-.18],[bx,1.62,-.42],[ax,1.62,-.42]],c);
        p.face([[ax,1.6,.42],[bx,1.6,.42],[bx,1.52,.42],[(ax+bx)/2,1.49,.42],[ax,1.52,.42]],c);}
      p.beam([-.74,1.71,-.18],[.74,1.71,-.18],.03,'#7a5e49');
      // kettle, cups and a lidded tea jar
      teapot(p,-.25,.91,-.05,.32);
      for(const [dx,dz,c] of [[.12,.15,'#eee0ba'],[.3,.12,'#c9dccf'],[.22,-.12,'#efd1c0']])mug(p,dx,.91,dz,.12,c,.6);
      p.post(.48,1.0,-.1,.08,.08,.18,'#90a79b',8);p.post(.48,1.1,-.1,.085,.07,.03,'#7f6a55',8);
      p.box(0,1.38,.43,.5,.18,.02,'#e9cea0');p.box(0,1.38,.425,.56,.23,.015,'#a47854');
      p.orb(-.12,1.38,.444,.04,.035,.006,paint,0,6);p.box(.08,1.38,.444,.18,.02,.004,paint);
    }));
  }
  function noticeBoard(p){
    p.scoped('board',()=>p.place(BOARD.x,BOARD.z,BOARD.yaw,()=>{
      p.contact(0,.04,.82,.2,0,.24);
      for(const dx of [-.62,.62])p.box(dx,.75,0,.09,1.5,.09,'#7c5f49');
      p.box(0,1.02,0,1.28,.82,.06,'#9c7a5b');p.box(0,1.02,.035,1.16,.72,.02,'#c9a77c');
      // little roof
      p.face([[-.78,1.62,-.22],[.78,1.62,-.22],[.78,1.5,.24],[-.78,1.5,.24]],'#8a5d52');
      p.face([[-.78,1.62,-.22],[.78,1.62,-.22],[.78,1.52,-.3],[-.78,1.52,-.3]],'#7b5148');
      for(const [dx,dy,w,h,c] of [[-.32,1.14,.34,.42,'#f2e8d0'],[.12,1.2,.3,.26,'#e7d6b5'],[.38,.94,.28,.34,'#f5ecd8'],[-.05,.86,.26,.22,'#d9e3d4'],[-.42,.78,.2,.16,'#f0d7c8']]){
        p.box(dx,dy,.05,w,h,.01,c);p.orb(dx,dy+h/2-.03,.06,.018,.018,.01,'#b8615a',0,5);
        p.box(dx,dy+.03,.056,w*.7,.012,.004,'#9a9384');p.box(dx-.02,dy-.03,.056,w*.55,.012,.004,'#9a9384');
      }
    }));
  }
  function mailbox(p){
    const {x,z}=MAILBOX;
    p.scoped('mailbox',()=>p.place(x,z,.35,()=>{
      p.contact(0,.03,.16,.13,0,.3);
      p.box(0,.5,0,.09,1.0,.09,'#6f5444');
      p.box(0,1.08,0,.46,.3,.36,'#b8615a');
      const g=new p.T.CylinderGeometry(.18,.18,.46,10,1,false,0,Math.PI);p.put(g,'#c46f66',0,1.23,0,1,1,1,0,0,Math.PI/2);g.dispose();
      p.box(0,1.12,.185,.22,.035,.01,'#3d3330');p.box(.25,1.2,-.05,.02,.2,.05,'#e8c56d');
    }));
  }
  function cottage(p){
    const front=1.4,back=-1.4,left=-1.75,right=1.75,eave=1.85;
    p.scoped('home',()=>p.place(HOME.x,HOME.z,HOME.yaw,()=>{
      // stone plinth, plaster walls, timber corners
      p.box(0,.15,0,3.66,.3,2.96,'#b1a48b');
      p.wall(0,1.07,0,3.5,1.6,2.8,'#f6e9cf');
      for(const [x,z] of [[left,front],[right,front],[left,back],[right,back]])p.box(x,1.03,z,.16,1.66,.16,'#8a6a50');
      p.box(0,1.82,front+.01,3.62,.12,.12,'#8a6a50');p.box(left-.01,1.82,0,.12,.12,2.9,'#8a6a50');
      p.box(-.62,1.05,front+.01,.1,1.5,.1,'#9a785b');
      // the door, wood planks under a little lintel, facing the square
      p.box(.55,.95,front+.02,.98,1.4,.06,'#7c5a45');
      windowPaned(p,-1.15,1.12,front+.02,.66,.56,2);
      p.place(left-.02,-.3,-Math.PI/2,()=>windowPaned(p,0,1.12,0,.6,.5,2));
      // flower box under the front window
      p.box(-1.15,.72,front+.17,.78,.16,.2,'#a0785a');
      for(let i=0;i<5;i++)p.orb(-1.45+i*.15,.84,front+.18,.07,.06,.06,i%2?'#e9a98f':'#f4d18e',0,5);
      // the thatch: a soft loaf of warm straw on a thick eave roll, roped down, as in the island
      p.disc(0,eave-.12,0,2.42,2.06,.1,'#9c6f33',18);
      p.disc(0,eave,0,2.4,2.04,.24,straw[1],18);
      p.dome(0,eave+.1,0,2.3,.85,1.95,straw[0]);
      p.disc(0,eave+.62,0,1.78,1.5,.16,straw[3],16,.2);
      p.dome(0,eave+.66,0,1.75,.8,1.48,straw[2],.2);
      for(let i=0;i<3;i++){const lx=-1.2+i*1.2,k=Math.sqrt(Math.max(0,1-(lx/2.3)**2));
        const pts=[];for(let j=0;j<=8;j++){const a=-Math.PI/2+Math.PI*j/8;pts.push([lx,eave+.04+Math.cos(a)*1.4*k,Math.sin(a)*2.0*k]);}
        for(let j=1;j<pts.length;j++)p.beam(pts[j-1],pts[j],.014,'#cf9d48',.014,4);}
      for(let i=0;i<3;i++){const lz=-1.0+i*1.0,k=Math.sqrt(Math.max(0,1-(lz/1.95)**2));
        const pts=[];for(let j=0;j<=8;j++){const a=-Math.PI/2+Math.PI*j/8;pts.push([Math.sin(a)*2.35*k,eave+.04+Math.cos(a)*1.4*k,lz]);}
        for(let j=1;j<pts.length;j++)p.beam(pts[j-1],pts[j],.014,'#cf9d48',.014,4);}
      p.orb(0,eave+1.38,0,.22,.12,.22,straw[3],0,7);
      // short stone chimney at the back
      p.box(1.0,2.75,-.85,.34,1.1,.34,'#a8977f');p.box(1.0,3.32,-.85,.42,.08,.42,'#c1b198');
      // doorstep, pots and a lantern beside the door
      p.box(.55,.05,front+.28,1.0,.1,.42,'#c8bba0');
      pot(p,1.45,1.6,.17,1);pot(p,1.75,1.72,.13,0);pot(p,1.58,1.85,.1,1);
      // woodpile by the front left corner
      for(let r=0;r<3;r++)for(let c=0;c<4-r;c++)p.beam([-1.85+c*.17+r*.085,.08+r*.14,1.4],[-1.85+c*.17+r*.085,.08+r*.14,1.9],.07,c%2?'#a5825f':'#b8946e',.07,6);
      // vegetable and flower bed in the yard
      p.box(-1.48,.07,2.78,1.4,.14,1.2,'#8c6c52');p.box(-1.48,.12,2.78,1.3,.06,1.1,'#7a5c47');
      for(let i=0;i<10;i++){const lx=-2.0+(i%5)*.26,lz=2.45+Math.floor(i/5)*.6;
        for(let j=0;j<3;j++)leaf(p,lx,.15,lz,.18,.045,j*2.1+i,moss[(i+j)%4]);}
      // a watering can by the bed
      p.post(-.5,.14,3.1,.12,.11,.26,'#7f9c9a',9);p.beam([-.4,.18,3.1],[-.23,.3,3.12],.02,'#7f9c9a');
    }));
    p.scoped('door-home',()=>p.place(HOME.x,HOME.z,HOME.yaw,()=>{
      p.box(.55,.9,front+.06,.84,1.3,.04,'#9a6c4e');
      for(let i=0;i<4;i++)p.box(.27+i*.19,.9,front+.085,.012,1.22,.012,'#7c5a45');
      p.box(.55,1.6,front+.09,1.06,.1,.1,'#8a6a50');
      p.orb(.85,.9,front+.1,.04,.04,.03,'#e8c56d',0,6);
      p.box(.55,1.42,front+.09,.26,.12,.015,'#efe2c4');
    }));
    p.scoped('yard-fence',()=>fenceRuns.forEach(([a,b])=>lowFence(p,a,b)));
  }
  // A tall thing at (x,z) covers ground behind it (smaller z) on screen: point (x-.31d, z-d) for d up to ~1.6 h.
  function hidesWalk(x,z,r,reach){
    for(let dx=-r;dx<=r;dx+=r/2)for(let dz=-r;dz<=r*.6;dz+=r/2)if(villageWalk(x+dx,z+dz))return true;
    for(let d=0;d<=reach;d+=.5)for(const o of [-r*.8,0,r*.8])if(villageWalk(x-.31*d+o,z-d))return true;
    return false;
  }
  function farRing(p){
    const random=rng(2207);
    p.scoped('distant',()=>{
      // rolling hills behind the north wood, west of the village and south past the meadow
      for(const [x,z,rx,h,rz,c] of [[-30,-24,12,3.2,6,'#a1c5a3'],[-12,-26,10,2.6,5.5,'#a6c9a8'],[-44,-6,6,2.6,12,'#a1c3a1'],
        [-44,14,7,2.2,10,'#a6c9a8'],[-26,27,11,2.4,5.5,'#a8caa8'],[-6,26,9,2.0,5,'#aaccaa'],[-38,-18,7,3.4,6,'#9cc09e']])
        p.orb(x,-.4,z,rx,h,rz,c,random(),16);
    });
    p.scoped('far-trees',()=>{
      // a loose wood all round the village: clusters, not rows; nothing within reach of a path
      const clusters=[[-24,-10.5,6,9],[-15,-11.5,5,8],[-33,-8,4,6],[-36,-1,3,7],[-35,7,4,6],[-29,13.5,5,7],[-19,17,6,8],
        [-10,14.5,4,5],[-6.5,-9.5,3,4],[-11,-8.6,2.5,4],[-3,13.5,3,4],[-24,19,4,5],[-12,20,4,4],[-31,16,4,5],[-21,-15,5,6],[-38,-12,3,4]];
      for(const [cx,cz,r,n] of clusters)for(let i=0;i<n;i++){
        const a=random()*TAU,d=Math.sqrt(random())*r,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d*.75;
        if(x>bank(z)-2.2)continue;
        if(hidesWalk(x,z,1.25,5.5))continue;
        // trees that stand next to where one can walk are seen large: they get rounder crowns
        const size=.85+random()*.6,kind=Math.floor(random()*3);
        const close=corridors.some(c=>segDist(x,z,c.pts)<9.5)||(x>-10.5&&x<8.5&&z>-10.5&&z<13)||Math.hypot(x-HOME.x,z-HOME.z)<8;
        farTree(p,x,z,size,kind,random,close);
      }
    });
  }
  function teapot(p,x,y,z,s){p.styled('glaze',()=>teapotBody(p,x,y,z,s));}
  function teapotBody(p,x,y,z,s){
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
        p.box(0,-.009,z,6.22,.045,.389,['#dfbd8d','#e8c89a','#dab482','#d2ae7e'][i%4]);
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
      p.wall(0,1.27,back,6.40,2.54,.16,'#f1dfb9');
      p.wall(left,1.20,0,.17,2.40,5.13,'#ead6ad');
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
      p.contact(-1.84,-1.42,1.28,.5,0,.24);p.contact(0,back+.42,3.1,.34,0,.13);p.contact(left+.42,.1,.34,2.4,0,.13);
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
    room.seats.forEach((s,i)=>p.scoped('seat-'+i,()=>{
      if(s.look==='bench')benchHalf(p,s,.8,['#a98866','#c4a57c','#977656','#7b604d'],room.seats.findIndex(o=>o.group===s.group)===i?-1:1);
      else chair(p,s.x,s.z,s.heading);
    }));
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
  // ---------- my room ----------
  const quilts={sage:'#93aa96',berry:'#bd8f98',sky:'#88a7bd'};
  const glows={honey:0xffc46b,peach:0xffa984,moon:0xc9d8ff};
  const hexOr=(v,d)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:d;
  function homeLook(h={}){
    const quilt=quilts[h.quilt]||hexOr(h.quilt,quilts.sage);
    const glow=h.glow||(h.lamp&&h.lamp!=='on'&&h.lamp!=='off'?h.lamp:'honey');
    const on=!(h.lamp==='off'||h.glow==='off');
    const t=h.tones||{};
    return {quilt:'='+quilt,lampOn:on,glow:glows[glow]||glows.honey,
      chair:'='+hexOr(t.chair,'#c98f6e'),rug:'='+hexOr(t.rug,'#c9a27e'),shade:'='+hexOr(t.light,'#f3d9a4')};
  }
  function homeInterior(p,look){
    const back=-3.2,left=-1.9,right=1.9,front=3.2,peak=3.75,wall=2.6;
    p.scoped('floor',()=>{
      // a deep stone footing under the boards keeps the cutaway from floating on the stage
      p.box(0,-.28,0,4.1,.56,6.75,'#a8987f');
      p.box(0,-.07,0,3.98,.14,6.62,'#91715f');
      for(let i=0;i<11;i++){const x=left+.18+i*.35;
        p.box(x,-.009,-.02,.34,.045,6.5,['#deb988','#e7c698','#d6b080','#dcba8c'][i%4]);
        for(const z of [i%2?-1.4:-.6, i%2?1.5:2.2])p.box(x,.018,z,.33,.007,.018,'#b6977a');}
      for(let i=0;i<9;i++)p.box(left+.25+i*.45,-.33,front+.38,.4,.3,.04,stone[i%5]);
    });
    p.scoped('rug',()=>{
      ellipse(p,.45,.78,1.15,.85,look.rug,.03,34);
      ellipse(p,.45,.78,.95,.68,'#efe0c2',.034,34);
      ellipse(p,.45,.78,.82,.57,look.rug,.038,34);
    });
    p.scoped('room-walls',()=>{
      // back wall with a gable that rises into the roof, left wall at full height
      p.wall(0,wall/2,back-.08,4.06,wall,.16,'#f4e7cb');
      p.face([[left-.03,wall,back-.005],[right+.03,wall,back-.005],[0,peak,back-.005]],'#f6ecd4');
      p.face([[left-.03,wall,back-.16],[right+.03,wall,back-.16],[0,peak,back-.16]],'#f6ecd4');
      p.wall(left-.08,wall/2,0,.16,wall,6.56,'#eedfbf');
      // warm wood wainscot and a rail
      p.box(0,.45,back+.05,3.98,.9,.06,'#b98f68');p.box(left+.05,.45,0,.06,.9,6.4,'#b38a63');
      p.box(0,.92,back+.09,4.0,.07,.1,'#9b7454');p.box(left+.09,.92,0,.1,.07,6.4,'#9b7454');
      for(let i=0;i<10;i++)p.box(left+.2+i*.4,.45,back+.085,.016,.82,.012,'#a17a57');
      // exposed timbers: posts, a tie beam and the rafters of the gable
      for(const x of [left+.04,right-.04])p.box(x,wall/2,back+.04,.14,wall,.14,'#8a6a50');
      p.box(0,wall-.02,back+.06,4.0,.16,.16,'#8a6a50');
      p.beam([left,wall,back+.06],[0,peak,back+.06],.08,'#8a6a50',.08,5);
      p.beam([right,wall,back+.06],[0,peak,back+.06],.08,'#8a6a50',.08,5);
      p.box(0,(wall+peak)/2-.06,back+.06,.11,peak-wall-.1,.12,'#8a6a50');
      p.box(left+.04,wall-.02,0,.16,.16,6.5,'#8a6a50');
      for(const z of [-1.6,0,1.6])p.box(left+.04,wall/2,z,.12,wall,.12,'#9a785b');
      // a round window high in the gable
      {const g=new p.T.CylinderGeometry(.26,.26,.06,12);p.put(g,'#8a6a50',0,3.08,back+.04,1,1,1,Math.PI/2,0,0);g.dispose();}
      p.scoped('window-glass',()=>{const g=new p.T.CylinderGeometry(.2,.2,.03,12);p.put(g,glass,0,3.08,back+.08,1,1,1,Math.PI/2,0,0);g.dispose();},'glow');
      // the main window over the window bench, with curtains
      windowPaned(p,.25,1.55,back+.02,1.25,.92,2);
      for(const x of [-.55,1.05]){p.box(x,1.58,back+.16,.26,1.2,.05,'#e9c9a0');p.box(x,1.06,back+.17,.2,.06,.06,'#c99c74');}
      p.beam([-.75,2.2,back+.15],[1.25,2.2,back+.15],.025,'#7c5a45');
      // the front threshold, as in the tea house
      p.box(-.9,.075,front-.03,1.98,.15,.11,'#bda281');p.box(1.75,.075,front-.03,.3,.15,.11,'#bda281');
    });
    p.scoped('bed',()=>{
      const x=-1.33,z=-2.15;
      p.contact(x+.12,z+.14,.74,1.16,0,.24);
      p.box(x,.2,z,1.1,.3,2.0,'#9b7454');
      // a mattress with a soft edge, and a pillow full enough to hold a head
      p.pillow(x,.43,z+.02,1.03,.21,1.93,'#f4ead2',0,.82);
      p.box(x,.8,back+.06,1.16,.9,.08,'#8a6a50');p.box(x,1.27,back+.06,1.22,.06,.1,'#a7805e');
      p.box(x,.36,z+1.0,1.16,.5,.07,'#8a6a50');
      p.pillow(x,.575,back+.40,.74,.17,.40,'#fbf3e0',0,.52);
      // the quilt folded back, the player's chosen colour (its own piece: it is hidden while someone lies under the pulled-up one)
      p.scoped('bed-quilt',()=>{
        p.pillow(x,.545,z+.47,1.06,.13,1.16,look.quilt,0,.78);
        p.pillow(x,.61,z-.13,1.07,.13,.24,look.quilt,0,.45);
        p.pillow(x,.555,z-.30,1.0,.07,.16,'#f4ead2',0,.6);
        for(let i=0;i<3;i++)p.box(x,.612,z+.2+i*.33,1.0,.006,.035,'#f4ead2');
      });
      // the same quilt pulled up to the chin: it rises over the body, dips at the sides and folds back white under the chin
      p.scoped('bed-cover',()=>{
        p.pillow(x,.545,z+.36,1.06,.13,1.42,look.quilt,0,.78);
        p.pillow(x,.64,z+.20,.70,.34,.98,look.quilt,0,.22);
        p.pillow(x,.60,z+.56,.52,.26,.50,look.quilt,0,.2);
        p.pillow(x,.705,z-.04,.62,.27,.38,look.quilt,0,.3);
        p.pillow(x,.775,z-.01,.60,.085,.15,'#f4ead2',0,.42);
        for(let i=0;i<2;i++)p.box(x,.612,z+.72+i*.26,1.0,.006,.035,'#f4ead2');
      });
      // a wall shelf over the bed: books, a jar and a little plant
      p.box(x,1.75,back+.14,1.0,.05,.24,'#a7805e');
      for(let i=0;i<6;i++)p.box(x-.4+i*.075,1.86,back+.14,.06,.18+(i%3)*.03,.16,['#8d6f8c','#6d8c8a','#c18e6f','#9aa86f','#c9b38a','#7a7f9c'][i]);
      p.post(x+.15,1.84,back+.14,.06,.06,.13,'#9fb4a6',8);
      pot(p,x+.38,back+.14,.07,1);
    });
    p.scoped('wardrobe',()=>{
      const x=-1.62,z=-.03;
      p.contact(x+.16,z+.08,.46,.72,0,.24);
      p.box(x,1.0,z,.56,1.96,1.18,'#a07a59');
      p.box(x+.29,1.0,z,.02,1.82,1.08,'#b58c68');
      p.box(x+.3,1.0,z,.025,1.8,.02,'#7c5a45');
      for(const dz of [-.08,.08])p.orb(x+.31,1.02,z+dz,.025,.03,.03,'#e8c56d',0,5);
      p.box(x,2.02,z,.64,.08,1.26,'#8a6a50');p.box(x,.06,z,.6,.12,1.22,'#8a6a50');
      for(const dz of [-.32,.32])p.box(x+.3,1.32,z+dz,.012,.35,.3,'#c79f74');
    });
    p.scoped('washstand',()=>{
      const x=-1.62,z=1.38;
      p.contact(x+.14,z+.06,.42,.54,0,.22);
      p.box(x,.38,z,.5,.76,.82,'#b38a63');p.box(x,.78,z,.56,.05,.9,'#d6b48a');
      p.post(x+.02,.84,z,.25,.18,.1,'#e9ecdf',12);p.post(x+.02,.885,z,.2,.2,.01,'#9cc3c0',12);
      p.box(x-.22,1.35,z,.04,.62,.46,'#8a6a50');p.box(x-.2,1.35,z,.02,.52,.36,'#c7dcd6');
      p.beam([x-.2,1.0,z+.35],[x+.05,.98,z+.36],.012,'#8a6a50');p.box(x+.03,.86,z+.36,.04,.24,.18,'#efe0c2');
      for(let i=0;i<3;i++)p.box(x-.22,.94,z-.25+i*.06,.02,.05,.05,'#c8d7cf');
    });
    p.scoped('stove',()=>{
      const x=1.52,z=-2.78;
      p.contact(x-.03,z+.14,.48,.44,0,.26);
      p.box(x,.38,z,.62,.76,.62,'#5f6a68');p.box(x,.79,z,.68,.06,.68,'#4c5553');
      p.box(x,.38,z+.32,.32,.24,.02,'#3c4342');
      p.scoped('stove-fire',()=>p.box(x,.36,z+.33,.24,.14,.012,'#f0a868'),'glow');
      p.post(x+.1,1.45,z-.12,.07,.07,1.3,'#4c5553',8);p.post(x+.1,2.62,z-.12,.07,.07,1.05,'#4c5553',8);
      // the kettle and two cups ready on the stove top
      teapot(p,x-.08,.82,z+.05,.3);
      for(const [dx,c] of [[.2,'#eee0ba'],[.26,'#c9dccf']])mug(p,x+dx,.82,z+.18-dx*.4,.1,c,.6);
      p.box(x,1.32,back+.08,.72,.04,.2,'#a7805e');
      for(let i=0;i<3;i++)p.post(x-.22+i*.22,1.42,back+.1,.06,.06,.16,['#c79f74','#90a79b','#d9b28a'][i],8);
    });
    // window bench pair and the armchair are separate meshes for taps
    den.seats.forEach((s,i)=>p.scoped('seat-'+i,()=>{
      if(s.look==='bench'){benchHalf(p,s,.86,['#a98866','#e9d7b4','#977656','#7b604d'],i===0?-1:1);
        p.place(s.x,s.z,s.heading,()=>p.pillow(0,.325,-.02,.76,.1,.33,i?'#c9a77c':'#b9c3a6',0,.62));}
      else p.place(s.x,s.z,s.heading,()=>{
        // an armchair made of cushions: a low base, a seat pad, a back that rounds over the top and two rolled arms
        p.contact(0,.05,.52,.5,0,.26);
        p.pillow(0,.23,0,.74,.3,.70,look.chair,0,.72);p.pillow(0,.40,.035,.56,.15,.52,'#efe0c2',0,.5);
        p.pillow(0,.68,-.275,.74,.66,.22,look.chair,0,.6);
        for(const s2 of [-1,1])p.pillow(s2*.335,.47,.0,.17,.34,.66,look.chair,0,.5);
        for(const [dx,dz] of [[-.28,-.26],[.28,-.26],[-.28,.26],[.28,.26]])p.post(dx,.05,dz,.03,.025,.1,'#7b604d',5);
        p.pillow(.05,.515,.09,.32,.13,.28,'#e8b48c',.3,.34);
      });
    }));
    p.scoped('floor-lamp',()=>{
      const x=1.45,z=-.38;
      p.contact(x,z+.03,.27,.21,0,.28);
      p.post(x,.03,z,.17,.19,.06,'#6f5444',10);p.post(x,.8,z,.025,.025,1.5,'#6f5444',6);
      p.post(x,1.6,z,.16,.27,.32,look.shade,10);
      p.post(x,1.43,z,.04,.04,.04,'#6f5444',6);
    });
    if(look.lampOn)p.scoped('lamp-light',()=>p.post(1.45,1.465,-.38,.24,.24,.015,'#fff2cc',10),'lamp');
    p.scoped('door',()=>{
      p.box(.9,.036,front+.02,.95,.072,.22,'#a77f5b');
      for(const x of [.4,1.4]){p.box(x,.4,front-.02,.09,.8,.14,'#8a6a50');p.box(x,.82,front-.02,.11,.06,.16,gold);}
      p.box(.9,.05,front+.28,.7,.03,.36,'#b9a27f');
    });
    p.scoped('room-props',()=>{
      pot(p,-1.6,2.65,.22,1);pot(p,1.62,2.7,.16,0);
      // a framed drawing of the zelkova on the left wall, a wall clock by the window
      p.box(left+.02,1.62,-1.15,.04,.5,.62,'#9a785b');p.box(left+.05,1.62,-1.15,.02,.42,.54,'#efe2c4');
      p.orb(left+.065,1.68,-1.15,.01,.14,.2,'#86a473',0,7);p.box(left+.065,1.5,-1.15,.01,.12,.035,'#7d6450');
      {const g=new p.T.CylinderGeometry(.17,.17,.05,12);p.put(g,'#8a6a50',1.45,2.2,back+.02,1,1,1,Math.PI/2,0,0);g.dispose();p.box(1.45,2.2,back+.05,.018,.11,.01,'#3d3330');p.box(1.48,2.2,back+.05,.07,.016,.01,'#3d3330');}
      // a small side table by the armchair with a mug
      p.contact(-.05,-.17,.2,.16,0,.26);
      p.post(-.05,.3,-.2,.03,.04,.58,'#7b604d',6);p.post(-.05,.6,-.2,.24,.24,.04,'#b38a63',10);
      mug(p,-.05,.62,-.2,.11,'#efd1c0',.4);
      // hanging dried herbs on the beam
      for(let i=0;i<4;i++){p.beam([-1.0+i*.22,wall-.1,back+.12],[-1.0+i*.22,wall-.4,back+.14],.008,'#7b604d',.008,3);
        p.orb(-1.0+i*.22,wall-.46,back+.14,.05,.09,.04,['#9aab78','#b5a36c','#8ca58a','#c49c8a'][i],0,5);}
    });
  }
  function homeContact(T){return roomContact(T,[[2.3,3.62,.27],[2.5,3.8,.22],[2.7,4.0,.11],[3.1,4.4,0]],-.56);}
  function roomContact(T,ranges=[[3.06,2.51,.27],[3.27,2.65,.235],[3.44,2.84,.12],[3.79,3.15,0]],y=-.274){
    const g=new T.BufferGeometry(),pos=[],colors=[],ix=[];
    for(let k=0;k<ranges.length;k++){
      const [x,z,alpha]=ranges[k];
      for(const [sx,sz] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
        pos.push(x*sx+.061,y,z*sz-.036);
        colors.push(.15,.12,.09,alpha);
      }
      if(k)for(let i=0;i<4;i++){const j=(i+1)%4,a=4*k,b=a-4;ix.push(b+i,a+i,a+j,b+i,a+j,b+j);}
    }
    ix.push(0,1,2,0,2,3);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,4));g.setIndex(ix);
    const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false}));
    m.name='room-contact';m.renderOrder=-2;return m;
  }

  // ---------- metadata ----------
  const pt=(x,z,heading)=>heading===undefined?{x:+x.toFixed(3),z:+z.toFixed(3)}:{x:+x.toFixed(3),z:+z.toFixed(3),heading:+heading.toFixed(3)};
  const face2=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
  function exitOf(id,pts,sign,to,label){
    const end=pts.at(-1),prev=pts.at(-2),dx=prev[0]-end[0],dz=prev[1]-end[1],L=Math.hypot(dx,dz);
    const stand=pt(end[0]+dx/L*.1,end[1]+dz/L*.1),arrive=pt(end[0]+dx/L*.75,end[1]+dz/L*.75,Math.atan2(dx,dz));
    return {id,sign:pt(sign[0],sign[1]),stand,arrive,to,label};
  }
  function villageMeta(seats){
    const homeAt=local(HOME,.55,1.9),homeIn=local(HOME,.55,1.66),homeOut=local(HOME,.55,2.25);
    const cartWest=local(CART,-1.32,-.05),boardFront=local(BOARD,0,.62),boardSide=local(BOARD,.85,.75);
    const stations=[
      {id:'brook-ripples',place:'brook',x:3.3,z:1.45,heading:Math.PI/2,pose:'look',tags:'물 물결 모자 잔교'},
      {id:'brook-path',place:'brook',x:-.85,z:1.05,heading:.4,pose:'stand',tags:'길 찻집 앞'},
      {id:'brook-terrace',place:'brook',x:-1.75,z:.35,heading:Math.PI*.85,pose:'tend',tags:'화분 테라스 찻잎 가게 열기',prop:'kettle'},
      {id:'brook-landing',place:'brook',x:2.0,z:1.15,heading:Math.PI/2,pose:'look',tags:'물 잔교 바람'},
      {id:'brook-bank-cup',place:'brook',x:seats[5].x,z:seats[5].z,heading:seats[5].heading,pose:'sip',seat:5,prop:'cup',tags:'찻잔 물가 의자'},
      {id:'brook-bench',place:'brook',x:seats[3].x,z:seats[3].z,heading:seats[3].heading,pose:'sit',seat:3,tags:'잔교 의자 물'},
      {id:'square-acorns',place:'square',x:-18.45,z:-1.75,heading:face2({x:-18.45,z:-1.75},ZELKOVA),pose:'tend',tags:'도토리 모자 느티나무 줍기'},
      {id:'square-fountain',place:'square',x:-16.05,z:1.85,heading:face2({x:-16.05,z:1.85},FOUNTAIN),pose:'look',tags:'분수 물 물결 동전'},
      {id:'square-board',place:'square',...pt(boardFront.x,boardFront.z),heading:BOARD.yaw+Math.PI,pose:'read',tags:'게시판 소식 종이'},
      {id:'square-cart',place:'square',...pt(cartWest.x,cartWest.z),heading:face2(cartWest,CART),pose:'tend',prop:'kettle',tags:'수레 찻주전자 차 따르기'},
      {id:'square-bench-cup',place:'square',x:seats[7].x,z:seats[7].z,heading:seats[7].heading,pose:'sip',seat:7,prop:'cup',tags:'느티나무 의자 찻잔 그늘'},
      {id:'square-view',place:'square',x:seats[9].x,z:seats[9].z,heading:seats[9].heading,pose:'sit',seat:9,tags:'들판 의자 바람 구름'},
      {id:'lane-flowers',place:'square',x:-12.2,z:3.45,heading:Math.PI*.95+.2,pose:'tend',tags:'꽃 길가 울타리'},
      {id:'yard-pots',place:'square',...pt(local(HOME,1.5,2.45).x,local(HOME,1.5,2.45).z),heading:HOME.yaw+Math.PI,pose:'tend',tags:'화분 집 앞 물주기'}
    ];
    const objects=[
      {id:'fountain',label:'분수',at:pt(FOUNTAIN.x,FOUNTAIN.z),stand:pt(-18.75,2.05,face2({x:-18.75,z:2.05},FOUNTAIN)),action:'look'},
      {id:'cart',label:'찻수레',at:pt(CART.x,CART.z),stand:{...pt(local(CART,.55,.95).x,local(CART,.55,.95).z),heading:+(CART.yaw+Math.PI).toFixed(3)},action:'tea'},
      {id:'mailbox',label:'우체통',at:pt(MAILBOX.x,MAILBOX.z),stand:pt(MAILBOX.x+.19,MAILBOX.z+.52,.35+Math.PI),action:'mail'},
      {id:'board',label:'게시판',at:pt(BOARD.x,BOARD.z),stand:pt(boardSide.x,boardSide.z,face2(boardSide,local(BOARD,.3,0))),action:'board'},
      {id:'zelkova',label:'느티나무',at:pt(ZELKOVA.x,ZELKOVA.z),stand:pt(-20.75,-.95,face2({x:-20.75,z:-.95},ZELKOVA)),action:'look'},
      {id:'bench-zelkova',label:'느티나무 아래 의자',at:pt(benchA.x,benchA.z),stand:{...seats[6].approach},action:'sit',seat:6},
      {id:'bench-view',label:'들판 보는 의자',at:pt(benchB.x,benchB.z),stand:{...seats[8].approach},action:'sit',seat:8},
      {id:'landing-bench',label:'잔교 의자',at:pt(4.35,1.93),stand:{...seats[2].approach},action:'sit',seat:2}
    ];
    for(const o of objects)if(o.stand&&o.stand.heading===undefined)o.stand.heading=0;
    const doors=[
      {id:'cafe',to:'cafe-room',toDoor:'out',at:{x:-3,z:-.73},inside:{x:-3,z:-.96},arrive:{x:-3,z:-.28,heading:0},label:'찻집 문'},
      {id:'home',to:'home',toDoor:'out',at:pt(homeAt.x,homeAt.z),inside:pt(homeIn.x,homeIn.z),arrive:pt(homeOut.x,homeOut.z,HOME.yaw),label:'우리 집 문'}
    ];
    const exits=[
      {id:'shore',sign:{...outside.gate.sign},stand:{...outside.gate.stand},arrive:{...outside.gate.arrive,heading:Math.PI},to:{place:'shore',x:67,y:166},label:'조약돌 물가 가는 길'},
      exitOf('north',NORTHP,signs.north,{place:'hill',x:134,y:216},'별언덕 가는 길'),
      exitOf('east',EASTP,signs.east,{place:'garden',x:66,y:116},'꽃밭 가는 길'),
      exitOf('south',SOUTHP,signs.south,{place:'meadow',x:96,y:40},'민들레 들길 가는 길'),
      exitOf('west',WESTP,signs.west,{place:'cafe',x:150,y:128},'찻잔 카페 가는 길')
    ];
    const areas=[
      {id:'brook',place:'brook',title:'물가 찻집',contains:(x,z)=>x>=-7.4},
      {id:'yard',place:'square',title:'집 앞',contains:(x,z)=>inYard(x,z)||segDist(x,z,YARDP.slice(0,3))<.7||x< -22.4},
      {id:'square',place:'square',title:'느티나무 광장',contains:(x,z)=>x<=-13.4&&!(x>-14.6&&z>1.4&&z<4.0)},
      {id:'lane',place:'square',title:'찻집 가는 길',contains:()=>true}
    ];
    return {id:'village',bounds:{minX:-31.3,maxX:5.21,minZ:-7.7,maxZ:10.7},areas,doors,exits,stations,objects,
      light:{lamps:[...lamps.map(([x,z])=>({x,y:1.89,z})),{x:-1.52,y:1.13,z:-1.0},...[[-1.15,1.12]].map(([lx])=>{const q=local(HOME,lx,1.5);return {x:+q.x.toFixed(3),y:1.12,z:+q.z.toFixed(3)};})]},
      canWalk:villageWalk};
  }
  function cafeMeta(){
    // the room is wider than it is deep: seen from nearer the corner, counter, seats and door fit a tall phone
    return {id:'cafe-room',cameraYaw:.70,bounds:{minX:-2.83,maxX:2.87,minZ:-2.23,maxZ:2.28},areas:[],
      doors:[{id:'out',to:'village',toDoor:'cafe',at:{x:.05,z:2.2},inside:{x:.05,z:2.27},arrive:{x:.05,z:2.02,heading:Math.PI},label:'물가로 나가는 문'}],
      exits:[],
      stations:[
        {id:'cafe-counter',place:'cafe-room',x:-1.68,z:-.80,heading:.35,pose:'tend',prop:'kettle',tags:'카운터 찻주전자 찻잔 손님'},
        {id:'cafe-shelf',place:'cafe-room',x:-2.45,z:-.9,heading:Math.PI,pose:'look',tags:'찻잎 통 선반 정리'},
        {id:'cafe-window-seat',place:'cafe-room',x:room.seats[1].x,z:room.seats[1].z,heading:room.seats[1].heading,pose:'sip',seat:1,prop:'cup',tags:'창가 찻잔 볕'},
        {id:'cafe-plant',place:'cafe-room',x:2.25,z:-1.45,heading:Math.PI*.8,pose:'look',tags:'화분 창 바깥 구경'},
        {id:'cafe-middle',place:'cafe-room',x:.20,z:.64,heading:0,pose:'stand',tags:'찻집 한가운데'}
      ],
      objects:[
        {id:'counter',label:'카운터',at:{x:-1.87,z:-1.68},stand:{x:-.95,z:-1.0,heading:face2({x:-.95,z:-1},{x:-1.3,z:-1.68})},action:'tea'},
        {id:'window-table',label:'창가 탁자',at:{x:1.905,z:.04},stand:{x:1.37,z:.54,heading:Math.PI/2},action:'sit',seat:0},
        {id:'window',label:'창',at:{x:1.63,z:-2.5},stand:{x:1.63,z:-1.75,heading:Math.PI},action:'look'}
      ],
      light:{lamps:[{x:-1.16,y:1.96,z:-1.65},{x:.68,y:1.96,z:-1.65}]},canWalk:indoorWalk};
  }
  function homeMeta(seats){
    return {id:'home',bounds:{minX:-1.72,maxX:1.74,minZ:-3.0,maxZ:3.12},areas:[],
      // the frame CLIENT may use for the cutaway: everything drawn lies in this box (metres)
      view:{minX:-2.05,maxX:2.05,minZ:-3.3,maxZ:3.6,maxY:3.8},
      doors:[{id:'out',to:'village',toDoor:'home',at:{x:.9,z:3.05},inside:{x:.9,z:3.11},arrive:{x:.9,z:2.8,heading:Math.PI},label:'마당으로 나가는 문'}],
      exits:[],
      stations:[
        {id:'home-window-seat',place:'home',x:seats[1].x,z:seats[1].z,heading:0,pose:'sit',seat:1,tags:'창가 의자 손님'},
        {id:'home-stove',place:'home',x:.75,z:-1.95,heading:face2({x:.75,z:-1.95},{x:1.52,z:-2.78}),pose:'look',prop:'kettle',tags:'난로 주전자 손 녹이기'},
        {id:'home-rug',place:'home',x:.15,z:.95,heading:.3,pose:'stand',tags:'러그 방 구경'},
        {id:'home-shelf',place:'home',x:-.5,z:-.7,heading:face2({x:-.5,z:-.7},{x:-1.33,z:-3.1}),pose:'read',tags:'선반 책'}
      ],
      objects:[
        {id:'bed',label:'침대',at:{x:-1.33,z:-2.15},stand:{x:-.42,z:-2.0,heading:-Math.PI/2},action:'sleep'},
        {id:'armchair',label:'안락의자',at:{x:seats[2].x,z:seats[2].z},stand:{...seats[2].approach,heading:seats[2].heading+Math.PI},action:'sit',seat:2},
        {id:'lamp',label:'스탠드',at:{x:1.45,z:-.38},stand:{x:1.18,z:.12,heading:face2({x:1.18,z:.12},{x:1.45,z:-.38})},action:'light'},
        {id:'wardrobe',label:'옷장',at:{x:-1.62,z:-.03},stand:{x:-.95,z:-.03,heading:-Math.PI/2},action:'wardrobe'},
        {id:'washstand',label:'세면대',at:{x:-1.62,z:1.38},stand:{x:-1.05,z:1.38,heading:-Math.PI/2},action:'wash'},
        {id:'stove',label:'난로',at:{x:1.52,z:-2.78},stand:{x:1.6,z:-1.85,heading:face2({x:1.6,z:-1.85},{x:1.52,z:-2.78})},action:'tea'},
        {id:'window',label:'창',at:{x:.25,z:-3.2},stand:{x:.25,z:-2.3,heading:Math.PI},action:'look'},
        {id:'window-bench',label:'창가 의자',at:{x:.25,z:-2.86},stand:{...seats[0].approach,heading:Math.PI},action:'sit',seat:0},
        {id:'shelf',label:'선반',at:{x:-1.33,z:-3.06},stand:{x:.2,z:-1.15,heading:face2({x:.2,z:-1.15},{x:-1.33,z:-3.1})},action:'look'}
      ],
      light:{lamps:[{x:1.45,y:1.5,z:-.38}]},canWalk:denWalk};
  }
  function seatList(def,legacy){
    // seats that older builds already had keep their old approach rule (half a metre toward the camera)
    return def.seats.map((s,i)=>{
      const height=s.look==='bench'?.34:s.look==='armchair'?.4:.38;
      const approach=s.approach||(i<legacy?{x:s.x,z:s.z+.5}:{x:+(s.x+Math.sin(s.heading)*.5).toFixed(3),z:+(s.z+Math.cos(s.heading)*.5).toFixed(3)});
      return {...s,height,approach};
    });
  }
  function build(T,zone='outside',options={}){
    const kind=zone==='cafe-room'?'cafe-room':zone==='home'?'home':'village';
    gradeSeason=kind!=='home'&&['봄','여름','가을','겨울'].includes(options.season)?options.season:'여름';
    const look=kind==='home'?homeLook(options.home||{}):null;
    const def=kind==='cafe-room'?room:kind==='home'?den:outside;
    const p=painter(T,{lamp:look?.glow});
    // seats are computed first so the drawing and the metadata agree
    if(kind==='cafe-room')roomInterior(p);else if(kind==='home')homeInterior(p,look);else landscape(p);
    const {group,shared}=p.finalize();group.name=kind==='cafe-room'?'찻잔 카페 실내':kind==='home'?'내 방':'꿀잠마을';
    if(kind==='cafe-room')group.add(roomContact(T));
    if(kind==='home')group.add(homeContact(T));
    const exitMesh={'gate':'shore','exit-north':'north','exit-east':'east','exit-south':'south','exit-west':'west'};
    const objectMesh={fountain:'fountain','fountain-water':'fountain',cart:'cart',mailbox:'mailbox',board:'board',zelkova:'zelkova',
      bed:'bed',wardrobe:'wardrobe',washstand:'washstand',stove:'stove','floor-lamp':'lamp','lamp-light':'lamp'};
    for(const mesh of group.children){
      if(mesh.name==='door'){mesh.userData.interaction='door';mesh.userData.doorId=kind==='village'?'cafe':'out';}
      if(mesh.name==='door-home'){mesh.userData.interaction='door';mesh.userData.doorId='home';}
      if(exitMesh[mesh.name]){mesh.userData.interaction=mesh.name==='gate'?'gate':'exit';mesh.userData.exitId=exitMesh[mesh.name];}
      if(objectMesh[mesh.name]){mesh.userData.interaction='object';mesh.userData.objectId=objectMesh[mesh.name];}
      if(mesh.name.startsWith('seat-')){mesh.userData.interaction='seat';mesh.userData.seatIndex=Number(mesh.name.slice(5));}
    }
    const ripples=group.getObjectByName('ripples'),glow=shared.get('glow'),lamp=shared.get('lamp');
    function night(t,seconds=0){
      const k=Math.max(0,Math.min(1,Number(t)||0));
      if(glow)glow.emissiveIntensity=k*.87;
      // my own lamp: lit a little by day when it is on, fully at night
      if(lamp)lamp.emissiveIntensity=.45+.55*k;
      if(ripples)ripples.position.x=Math.sin(seconds*.38)*.054;
    }
    gradeSeason='여름';
    const seats=seatList(def,kind==='cafe-room'?2:kind==='village'?6:0);
    const meta=kind==='cafe-room'?cafeMeta():kind==='home'?homeMeta(seats):villageMeta(seats);
    return {...def,...meta,seats,group,night,lampOn:look?look.lampOn:undefined};
  }
  // Plain data about the drawn layout, for tools that check the map against the picture.
  function layout(){
    return {tracks:[...tracks.map((t,i)=>({pts:t,width:[1.25,.96,.68,.61][i]})),...westTracks.map(([pts,w])=>({pts,width:w})),{pts:YARDP.slice(2),width:.5}],
      home:{...HOME,halfX:1.83,halfZ:1.48},cafe:{minX:-4.46,maxX:-.38,minZ:-3.74,maxZ:-1.1},fountain:FOUNTAIN,zelkova:ZELKOVA,cart:{...CART,halfX:.68,halfZ:.42},
      bank,landing:{minX:3.23,maxX:5.21,minZ:1.2,maxZ:2.24},square:SQ};
  }
  window.Kkul3Scenery={build,layout};
})();
