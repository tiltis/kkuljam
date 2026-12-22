/* All outdoor actors, paths, artwork and hit tests use the same island coordinates. */
(() => {
  'use strict';
  const W=192,H=112,D=256;
  const rows=KkulIsland.rows;
  const order=Object.freeze(rows.flat()),columns=rows[0].length;
  const bounds=Object.freeze({width:columns*W,height:rows.length*D});
  const cells=new Map(order.map((id,i)=>[id,{x:i%columns*W,y:Math.floor(i/columns)*D}]));
  const outdoor=id=>cells.has(id);
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
  function global(id,x,y){const cell=cells.get(id);return cell?{x:cell.x+x,y:cell.y+y}:{x,y};}
  function locate(gx,gy){
    const x=clamp(gx,0,bounds.width-.001),y=clamp(gy,0,bounds.height-.001);
    const col=Math.floor(x/W),row=Math.floor(y/D);
    return {place:rows[row][col],x:x-col*W,y:y-row*D};
  }
  function neighbours(id){
    const cell=cells.get(id);if(!cell)return [];
    const col=cell.x/W,row=cell.y/D;
    return [[0,-1,'north'],[1,0,'east'],[0,1,'south'],[-1,0,'west']]
      .map(([dx,dy,direction])=>({place:rows[row+dy]?.[col+dx],direction})).filter(n=>n.place&&KkulIsland.gates(id,n.direction).length);
  }
  const minZoom=.54,maxZoom=1.68,defaultZoom=.80;
  let zoom=defaultZoom;
  try{const stored=Number(localStorage.getItem('kkuljam.village.lens.v1'));if(stored>=minZoom&&stored<=maxZoom)zoom=stored;}catch(_){}
  let cameraX=0,cameraY=0,viewWidth=W,viewHeight=H,backingHeight=H,frameWidth=W;
  let activePlace='',out=false,frozen=false,lastFoot=null,pendingFrame=true;
  const views=new WeakMap();
  function camera(){return {x:cameraX,y:cameraY,width:viewWidth,height:viewHeight,zoom:out?zoom:1};}
  function boundCamera(x,y){
    cameraX=clamp(x,0,Math.max(0,(out?bounds.width:W)-viewWidth));
    cameraY=clamp(y,0,Math.max(0,(out?bounds.height:H)-viewHeight));
  }
  // Outdoors the walker stays near the middle of the view, so there is as much
  // ground ahead as behind. The camera eases there instead of snapping.
  let following=false,easedAt=0;
  const restX=()=>lastFoot.x-viewWidth/2,restY=()=>lastFoot.y-viewHeight*.52;
  function reset(id,x=57,y=101){
    activePlace=id;out=outdoor(id);lastFoot=global(id,x,y);pendingFrame=true;following=false;
    if(out)boundCamera(restX(),restY());
    else boundCamera(x-viewWidth/2,0);
  }
  function track(id,x,y=101){
    const foot=global(id,x,y);
    if(frozen){lastFoot=foot;activePlace=id;return;}
    if(lastFoot&&foot.x===lastFoot.x&&foot.y===lastFoot.y)return;
    const leap=!lastFoot||Math.hypot(foot.x-lastFoot.x,foot.y-lastFoot.y)>48;
    lastFoot=foot;activePlace=id;
    if(out){
      if(leap){boundCamera(restX(),restY());following=false;}
      else following=true;
      return;
    }
    const mx=Math.min(29,viewWidth*.22);
    const dx=foot.x-cameraX;
    const step=(v,n,margin)=>v<margin?Math.floor(v-margin):v>n-margin?Math.ceil(v-n+margin):0;
    boundCamera(cameraX+step(dx,viewWidth,mx),0);
  }
  // One easing step per painted frame. Returns true while the view is still moving.
  function ease(now=performance.now()){
    const dt=clamp((now-easedAt)/1000,0,.1);easedAt=now;
    if(!out||!following||frozen||!lastFoot)return false;
    const tx=clamp(restX(),0,Math.max(0,bounds.width-viewWidth)),ty=clamp(restY(),0,Math.max(0,bounds.height-viewHeight));
    const dx=tx-cameraX,dy=ty-cameraY;
    if(Math.abs(dx)<.26&&Math.abs(dy)<.26){boundCamera(tx,ty);following=false;return false;}
    const k=1-Math.exp(-dt/.17);
    boundCamera(cameraX+dx*k,cameraY+dy*k);
    return true;
  }
  // A phone frame is about 88 wide for 112 tall. A wider frame (a desktop window) shows
  // more ground sideways, not a thinner strip, so the view is as tall as on a phone.
  // A short landscape phone keeps its own wide strip and is not widened.
  const phoneFrame=92;
  let widen=1;
  // Whole pixels. The view is painted at two canvas pixels for each world pixel and stretched to the figure.
  // Unless one world pixel covers a whole number of screen pixels, neighbouring columns come out one and two
  // screen pixels wide (or three and four) and a resident's two eyes look unequal. So at rest the view is as
  // many world pixels wide as gives a whole number. While two fingers pinch it moves freely and settles on release.
  let screenWidth=0,sized=null,talkAspect=0;
  function crisp(width){
    if(!screenWidth||frozen)return width;
    const per=Math.max(1,Math.round(screenWidth/width));
    return Math.max(1,Math.round(screenWidth/per));
  }
  const reach=()=>Math.min(bounds.width,crisp(Math.round(W/zoom*widen)));
  function size(canvas){
    sized=canvas;
    viewWidth=out?reach():frameWidth;
    viewHeight=Math.min(bounds.height,viewWidth*(talkAspect||H/frameWidth));
    backingHeight=2*Math.ceil(viewHeight/2);
    for(const layer of [canvas,canvas.previousElementSibling]){
      if(layer.width!==viewWidth*2)layer.width=viewWidth*2;
      if(layer.height!==backingHeight*2)layer.height=backingHeight*2;
      layer.style.objectFit='cover';layer.style.objectPosition='center';
    }
    const view=views.get(canvas);if(view)view.signature='';
  }
  function frame(canvas,id,x,y=101){
    const figure=canvas.parentElement,available=figure.clientWidth;
    if(!available||!canvas.previousElementSibling)return;
    const screenH=figure.closest('#villageOv').clientHeight;
    const targetHeight=window.innerWidth>window.innerHeight&&screenH<530?available*H/W:screenH*(screenH<800?.575:.6);
    // A room is shown at a whole number of screen pixels per world pixel: on a tall phone a cropped, taller view of it that follows the walker.
    const roomPer=screenH>=700&&available>=300?3:2;
    const isOut=outdoor(id),next=isOut?clamp(Math.round(available*H/targetHeight),84,W):Math.min(W,Math.round(available/roomPer));
    const shortLandscape=window.innerWidth>window.innerHeight&&screenH<530;
    const spread=isOut&&!shortLandscape?Math.max(1,next/phoneFrame):1;
    screenWidth=available*(window.devicePixelRatio||1);
    const width=isOut?Math.min(bounds.width,crisp(Math.round(W/zoom*spread))):next;
    const aspect=next+' / '+H;
    // The field composer replaces the action tray. Keep the screen pitch and
    // reveal only the extra ground below the characters when space opens up.
    const talk=isOut&&!shortLandscape&&figure.nextElementSibling?.classList.contains('vs-room-compose');
    const ratio=talk&&figure.clientHeight?figure.clientHeight/available:0;
    if(!pendingFrame&&frameWidth===next&&out===isOut&&canvas.width===width*2&&figure.style.aspectRatio===aspect&&talkAspect===ratio)return;
    const refitTalk=(ratio||talkAspect)&&frameWidth===next&&out===isOut&&canvas.width===width*2;
    talkAspect=ratio;
    const centre={x:cameraX+viewWidth/2,y:cameraY+viewHeight/2};
    const changedMode=out!==isOut||!activePlace;
    out=isOut;frameWidth=next;widen=spread;figure.style.aspectRatio=aspect;size(canvas);
    if(changedMode||pendingFrame)reset(id,x,y);
    else if(refitTalk&&viewHeight>lastFoot.y-cameraY+6)boundCamera(cameraX,cameraY);
    else boundCamera(centre.x-viewWidth/2,centre.y-viewHeight/2);
    pendingFrame=false;canvas.dataset.framed=id;
  }
  function worldPoint(u,v){return {x:cameraX+viewWidth*u,y:cameraY+viewHeight*v};}
  function project(place,x,y){
    const p=global(place,x,y),u=(p.x-cameraX)/viewWidth,v=(p.y-cameraY)/viewHeight;
    return {u,v,visible:u>=0&&u<=1&&v>=0&&v<=1};
  }
  function lens(canvas,value,u,v,anchor=worldPoint(u,v)){
    if(!out)return;
    following=false; // the view the fingers chose stays until the walker moves again
    zoom=clamp(value,minZoom,maxZoom);
    if(viewWidth!==reach())size(canvas);
    boundCamera(anchor.x-u*viewWidth,anchor.y-v*viewHeight);
  }
  // After the fingers let go, a walker left near or beyond the edge is followed back gently.
  function offscreen(){
    if(!out||!lastFoot)return false;
    const mx=viewWidth*.1,top=viewHeight*.12,bottom=viewHeight*.1;
    return lastFoot.x<cameraX+mx||lastFoot.x>cameraX+viewWidth-mx||lastFoot.y<cameraY+top||lastFoot.y>cameraY+viewHeight-bottom;
  }
  function holdLens(hold){
    frozen=hold;
    if(!hold){
      // The fingers let go: settle on the nearest width with whole pixels, around the same centre,
      // and remember that width as the zoom so the next pinch starts from what is on screen.
      if(out&&sized?.isConnected&&viewWidth!==reach()){
        const centre={x:cameraX+viewWidth/2,y:cameraY+viewHeight/2};
        size(sized);boundCamera(centre.x-viewWidth/2,centre.y-viewHeight/2);
      }
      if(out&&screenWidth&&viewWidth<bounds.width)zoom=clamp(W*widen/viewWidth,minZoom,maxZoom);
      try{localStorage.setItem('kkuljam.village.lens.v1',String(zoom));}catch(_){}
      if(offscreen())following=true;
    }
  }
  // One step closer (1) or farther (-1) for buttons, keys and the wheel: the next width with whole pixels.
  function stepLens(canvas,dir,u=.5,v=.5){
    if(!out)return;
    const anchor=worldPoint(u,v);
    if(screenWidth){
      const per=Math.max(1,Math.round(screenWidth/viewWidth)+dir);
      zoom=clamp(W*widen/(screenWidth/per),minZoom,maxZoom);
    }else zoom=clamp(zoom*(dir>0?1.25:.8),minZoom,maxZoom);
    following=false;
    if(viewWidth!==reach())size(canvas);
    boundCamera(anchor.x-u*viewWidth,anchor.y-v*viewHeight);
    try{localStorage.setItem('kkuljam.village.lens.v1',String(zoom));}catch(_){}
    if(offscreen())following=true;
  }
  // Is the view at its usual size? (The zoom number itself differs a little once it is snapped to whole pixels.)
  const usualLens=()=>!out||viewWidth===Math.min(bounds.width,crisp(Math.round(W/defaultZoom*widen)));
  // Back to the usual size, with the walker in the middle again.
  function resetLens(canvas){
    if(!out)return;
    zoom=defaultZoom;
    if(viewWidth!==reach())size(canvas);
    if(lastFoot)boundCamera(restX(),restY());
    following=offscreen();
    try{localStorage.setItem('kkuljam.village.lens.v1',String(zoom));}catch(_){}
  }
  function layer(width,height){const c=document.createElement('canvas');c.width=width;c.height=height;return c;}
  function makeTrail(id,place,friend,player,placement){
    let {x,y}=global(place,friend.x,friend.y),heading=friend.facing||'down',walked=0,stride=-1;
    let previous={x,y},remaining=0,last=performance.now();
    const steps=[];
    function append(px,py){
      const length=Math.hypot(px-previous.x,py-previous.y);if(length<.005)return;
      const point={x:px,y:py};steps.push(point);remaining+=length;previous=point;
    }
    for(const pt of KkulWorld.walkRoute(place,friend,player,placement)){const q=global(place,pt.x,pt.y);append(q.x,q.y);}
    const foot=global(place,player.x,player.y);append(foot.x,foot.y);
    // blocked(nextX,nextY,x,y) may hold the follower where it is, for example short of a neighbour in the way.
    function advance(gap,reduced,blocked){
      const now=performance.now(),dt=clamp((now-last)/1000,0,.15);last=now;
      const excess=Math.max(0,remaining-gap);let budget=reduced?excess:Math.min(excess,112*dt);stride=-1;
      while(budget>.001&&steps.length){
        const p=steps[0],dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);
        if(d<.001){steps.shift();continue;}
        const step=Math.min(d,budget);
        if(blocked?.(x+dx/d*step,y+dy/d*step,x,y))break;
        x+=dx/d*step;y+=dy/d*step;
        budget-=step;remaining-=step;walked+=step;stride=Math.floor(walked/5)%4;
        heading=Math.abs(dx)>=Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';
        if(step===d)steps.shift();
      }
    }
    return {id,append,advance,read:()=>({id,x,y,facing:heading,stride})};
  }
  function paint(canvas,options,id){
    const ground=options.ground;if(!ground)return false;
    ease();
    let view=views.get(canvas);if(!view){view={tiles:new Map(),signature:''};views.set(canvas,view);}
    const outside=outdoor(id),height=outside?D:H;
    const visible=outside?order.filter(name=>{
      const p=cells.get(name);
      return p.x<cameraX+viewWidth&&p.x+W>cameraX&&p.y<cameraY+viewHeight&&p.y+D>cameraY;
    }):[id];
    for(const old of view.tiles.keys())if(!visible.includes(old))view.tiles.delete(old);
    const foot=global(id,options.position.x,options.position.y);
    const top=Math.round((cameraY-(backingHeight-viewHeight)/2)*2),left=Math.round(cameraX*2);
    const signatures=[left,top,viewWidth,backingHeight];
    for(const place of visible){
      let tile=view.tiles.get(place);
      if(!tile||tile.ground.height!==height){tile={ground:layer(W,height),actors:layer(W*2,height*2)};view.tiles.set(place,tile);}
      const p=global(place,0,0),x=foot.x-p.x,y=foot.y-p.y,own=place===id;
      const player=x>=-18&&x<=W+18&&y>=-3&&y<=height+36;
      let goal=own?options.destination:null;
      if(Number.isFinite(options.destination?.worldX)){
        const point={x:options.destination.worldX-p.x,y:options.destination.worldY-p.y};
        goal=point.x>=0&&point.x<W&&point.y>=0&&point.y<height?point:null;
      }
      const scene={...options,place,tileHeight:height,ground:tile.ground,position:{x,y},
        escort:options.escort?{...options.escort,x:options.escort.x-p.x,y:options.escort.y-p.y}:null,
        resident:own?options.resident:'',party:own?options.party:[],engaged:own?options.engaged:null,
        action:own||player?options.action:'idle',player:own||player,destination:goal};
      signatures.push(place,KkulWorld.draw(tile.actors,scene));
    }
    const signature=signatures.join('|');
    if(view.signature!==signature){
      const ctx=ground.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,ground.width,ground.height);
      for(const place of visible){
        const p=global(place,0,0),tile=view.tiles.get(place);
        ctx.drawImage(KkulWorld.sceneryFor?.(tile.actors)||tile.ground,p.x*2-left,p.y*2-top,W*2,height*2);
      }
      // object-fit crops fractional raster rows; extend the last painted texel at
      // hard island limits as well so a fractional device scale cannot show a fringe.
      const start=Math.max(0,-top),end=Math.max(0,top+ground.height-(outside?bounds.height:H)*2);
      if(start)ctx.drawImage(ground,0,start,ground.width,1,0,0,ground.width,start);
      if(end)ctx.drawImage(ground,0,ground.height-end-1,ground.width,1,0,ground.height-end,ground.width,end);
      view.signature=signature;
    }
    const a=canvas.getContext('2d');a.setTransform(1,0,0,1,0,0);a.clearRect(0,0,canvas.width,canvas.height);a.imageSmoothingEnabled=false;
    for(const place of visible){const p=global(place,0,0);a.drawImage(view.tiles.get(place).actors,p.x*2-left,p.y*2-top);}
    return true;
  }
  // The inter-area nodes are real intersections between painted roads and the
  // area's edge. Preserve their distinct entrance coordinates for return loops.
  function route(startPlace,start,target,end){
    if(startPlace===target)return KkulWorld.walkRoute(startPlace,start,end).map(p=>global(startPlace,p.x,p.y));
    if(!outdoor(startPlace)||!outdoor(target))return [];
    const pending=[{place:startPlace,at:start,cost:0,via:null}],best=new Map(),final=global(target,end.x,end.y);
    let winner=null;
    while(pending.length){
      pending.sort((a,b)=>b.rank-a.rank);const here=pending.pop();
      if(here.place===target){winner=here;break;}
      for(const {place,direction} of neighbours(here.place))for(const gate of KkulIsland.gates(here.place,direction)){
        const world=global(here.place,gate.x,gate.y),base=cells.get(place);
        const at={x:world.x-base.x,y:world.y-base.y},key=place+'/'+at.x+'/'+at.y;
        if(!KkulIsland.passable(here.place,gate.x,gate.y)||!KkulIsland.passable(place,at.x,at.y))continue;
        const cost=here.cost+Math.hypot(gate.x-here.at.x,gate.y-here.at.y)+1;
        if((best.get(key)??Infinity)<=cost)continue;
        best.set(key,cost);pending.push({place,at,cost,rank:cost+Math.hypot(world.x-final.x,world.y-final.y),via:here,gate});
      }
    }
    if(!winner)return [];
    const hops=[];for(let p=winner;p.via;p=p.via)hops.unshift({place:p.via.place,from:p.via.at,to:p.gate});
    hops.push({place:target,from:winner.at,to:end});
    const route=[];
    for(const hop of hops){
      const leg=KkulWorld.walkRoute(hop.place,hop.from,hop.to);if(!leg.length)return [];
      for(const p of leg)route.push(global(hop.place,p.x,p.y));
    }
    return route;
  }
  // The player's own way across the island. Residents keep to the road crossings (route above); the player walks
  // wherever the ground allows, as the arrow keys do, so one search runs over the whole island at once. A point that
  // cannot be stood on (the middle of the lake) or cannot be reached ends at the nearest ground with room to stand,
  // never on a plank one foot wide and never by stepping over water.
  const GW=bounds.width,GH=bounds.height,cellG=4,colsG=GW/cellG+1,rowsG=GH/cellG+1;
  // Two masks in the island's own texels: where a sole can be (plain), and where the player's feet have room (roomy).
  let plainMask=null,roomyMask=null;
  function masks(){
    if(plainMask)return;
    plainMask=new Uint8Array(GW*GH);roomyMask=new Uint8Array(GW*GH);
    rows.forEach((row,j)=>row.forEach((id,i)=>{
      for(let y=0;y<D;y++)for(let x=0;x<W;x++){
        const k=(j*D+y)*GW+i*W+x;
        if(KkulIsland.passable(id,x+.5,y+.5))plainMask[k]=1;
        if(KkulIsland.roomy(id,x+.5,y+.5))roomyMask[k]=1;
      }
    }));
  }
  const openOn=(mask,x,y)=>x>=0&&y>=0&&x<GW&&y<GH&&!!mask[Math.floor(y)*GW+Math.floor(x)];
  const openG=(x,y)=>{masks();return openOn(roomyMask,x,y);};
  const openPlain=(x,y)=>{masks();return openOn(plainMask,x,y);};
  function clearG(a,b,open=openG){
    let x=Math.floor(a.x),y=Math.floor(a.y);
    if(!open(x,y)||!open(b.x,b.y))return false;
    const dx=b.x-a.x,dy=b.y-a.y,sx=Math.sign(dx),sy=Math.sign(dy);
    const strideX=dx?1/Math.abs(dx):Infinity,strideY=dy?1/Math.abs(dy):Infinity;
    let tx=dx?((sx>0?x+1:x)-a.x)/dx:Infinity,ty=dy?((sy>0?y+1:y)-a.y)/dy:Infinity;
    // every texel the sole crosses, and both neighbours of an exact corner
    while(Math.min(tx,ty)<1){
      if(Math.abs(tx-ty)<1e-9){if(!open(x+sx,y)||!open(x,y+sy))return false;x+=sx;y+=sy;tx+=strideX;ty+=strideY;}
      else if(tx<ty){x+=sx;tx+=strideX;}else{y+=sy;ty+=strideY;}
      if(!open(x,y))return false;
    }
    return true;
  }
  function clearStep(x,y,dx,dy){
    // Position is global, including on a step across a district boundary.
    return clearG({x,y},{x:x+dx,y:y+dy},openPlain);
  }
  function openNear(p,reach,open=openG){
    const x=Math.round(p.x),y=Math.round(p.y);
    if(open(p.x,p.y))return {x:p.x,y:p.y};
    let best=Infinity,point=null;
    for(let r=1;r<=reach&&r*r<=best;r++)for(let i=-r;i<=r;i++)for(const [nx,ny] of [[x+i,y-r],[x+i,y+r],[x-r,y+i],[x+r,y+i]]){
      const d=(nx-x)**2+(ny-y)**2;if(d<best&&d<=reach*reach&&open(nx,ny)){best=d;point={x:nx,y:ny};}
    }
    return point;
  }
  // Room for both feet: a pier or a plank narrower than the walker is crossed, not stopped on.
  const footing=p=>openG(p.x-6,p.y)&&openG(p.x+6,p.y)&&openG(p.x,p.y-3)&&openG(p.x,p.y+3);
  const dirsG=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
  function roam(startPlace,start,targetPlace,end,exact=false,avoid=[]){
    if(!outdoor(startPlace)||!outdoor(targetPlace))return [];
    const s=openNear(global(startPlace,start.x,start.y),5,openPlain),tap=global(targetPlace,end.x,end.y);
    if(!s)return [];
    const far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    // Only a stalled walker takes a snapshot of moving neighbours. Leave the
    // starting cell open even when a neighbour has stepped up next to us.
    const originCell={x:Math.floor(s.x)+.5,y:Math.floor(s.y)+.5};
    const people=avoid.map(p=>({...p,r:Math.min(17,far(originCell,p)-.01)}));
    const free=(x,y)=>people.every(p=>(Math.floor(x)+.5-p.x)**2+(Math.floor(y)+.5-p.y)**2>=p.r**2);
    const road=people.length?(x,y)=>openG(x,y)&&free(x,y):openG;
    const sole=people.length?(x,y)=>openPlain(x,y)&&free(x,y):openPlain;
    // The walker may have been set down on a rim; from there the first stretch only needs a sole's width.
    const fromRim=!road(s.x,s.y),leave=(a,b)=>fromRim?clearG(a,b,sole)&&road(b.x,b.y):clearG(a,b,road);
    // A tap a few pixels inside a trunk or a bank means the ground right beside it. A place asked for by name (a door,
    // the spot beside a bench) is stood on exactly, even on a rim: the last stretch to it needs a sole's width only.
    const rim=exact&&sole(tap.x,tap.y)&&!openG(tap.x,tap.y);
    const goal=rim?{x:tap.x,y:tap.y}:openNear(tap,8,road),aim=goal||tap;
    const reachGoal=p=>rim?clearG(p,goal,sole):clearG(p,goal,road);
    if(goal&&(rim?far(s,goal)<=14&&clearG(s,goal,sole):leave(s,goal)))return [goal];
    const total=colsG*rowsG,cost=new Float32Array(total).fill(Infinity),parent=new Int32Array(total).fill(-1),closed=new Uint8Array(total);
    const heapF=[],heapN=[];
    function push(node,f){
      let i=heapF.length;heapF.push(f);heapN.push(node);
      while(i>0){const up=(i-1)>>1;if(heapF[up]<=f)break;heapF[i]=heapF[up];heapN[i]=heapN[up];i=up;}
      heapF[i]=f;heapN[i]=node;
    }
    function pop(){
      const top=heapN[0],f=heapF.pop(),node=heapN.pop(),n=heapF.length;
      if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&heapF[c+1]<heapF[c])c++;if(heapF[c]>=f)break;heapF[i]=heapF[c];heapN[i]=heapN[c];i=c;}heapF[i]=f;heapN[i]=node;}
      return top;
    }
    const at=node=>({x:node%colsG*cellG,y:Math.floor(node/colsG)*cellG});
    const cx=Math.round(s.x/cellG),cy=Math.round(s.y/cellG);
    for(let j=Math.max(0,cy-2);j<=Math.min(rowsG-1,cy+2);j++)for(let i=Math.max(0,cx-2);i<=Math.min(colsG-1,cx+2);i++){
      const node=j*colsG+i,p=at(node);
      if(!leave(s,p))continue;
      cost[node]=far(s,p);push(node,cost[node]+far(p,aim));
    }
    // Staying put competes with every reachable spot when the tapped point itself cannot be reached.
    let last=-1,best=-1,bestScore=far(s,tap);
    while(heapF.length){
      const node=pop();if(closed[node])continue;closed[node]=1;
      const p=at(node);
      if(goal&&far(p,goal)<=cellG*3&&reachGoal(p)){last=node;break;}
      const score=far(p,tap)+cost[node]*.2;
      if(score<bestScore&&footing(p)){best=node;bestScore=score;}
      for(const [dx,dy] of dirsG){
        const next={x:p.x+dx*cellG,y:p.y+dy*cellG};
        if(next.x<0||next.x>GW||next.y<0||next.y>GH)continue;
        const k=node+dx+dy*colsG,d=cost[node]+(dx&&dy?cellG*Math.SQRT2:cellG);
        if(closed[k]||d>=cost[k]||!clearG(p,next,road))continue;
        cost[k]=d;parent[k]=node;push(k,d+far(next,aim));
      }
    }
    const tail=last>=0?last:best;
    if(tail<0)return [];
    const points=[];for(let n=tail;n>=0;n=parent[n])points.push(at(n));points.reverse();
    if(last>=0)points.push(goal);
    // Straighten the way: skip lattice points wherever the walk between two of them is clear.
    const body=last>=0&&rim?points.length-1:points.length,way=[];let from=s,first=true;
    for(let i=0;i<body;){
      let j=i;while(j+1<body&&(first?leave(from,points[j+1]):clearG(from,points[j+1],road)))j++;
      from=points[j];way.push(from);i=j+1;first=false;
    }
    if(body<points.length)way.push(goal);
    return way;
  }
  window.KkulJourney=Object.freeze({order,rows,bounds,outdoor,neighbours,global,project,locate,worldPoint,reset,track,paint,route,roam,clearStep,canStand:(place,x,y)=>{const g=global(place,x,y);return openPlain(g.x,g.y);},hasRoom:(place,x,y)=>{const g=global(place,x,y);return openG(g.x,g.y);},makeTrail,frame,
    origin:id=>global(id,0,0).x,camera,lens,holdLens,resetLens,stepLens,usualLens,defaultZoom,minZoom,maxZoom,settling:()=>out&&following&&!frozen});
})();
