/* A shared activity owns only the feet of the residents who accepted it.
   Local floor paths and a single clock drive both the approach and release. */
(() => {
  'use strict';
  const hypot=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const facing=(a,b)=>Math.abs(b.x-a.x)>=Math.abs(b.y-a.y)?(b.x<a.x?'left':'right'):(b.y<a.y?'up':'down');
  function walker(spot) {
    return {id:spot.id,x:spot.x,y:spot.y,facing:spot.facing||'down',steps:[],distance:0,stride:-1};
  }
  function advance(actor, budget, still) {
    actor.stride=-1;
    while (budget>0 && actor.steps.length) {
      const target=actor.steps[0], length=hypot(actor,target);
      if(length<.001){actor.steps.shift();continue;}
      const step=Math.min(budget,length);
      actor.facing=facing(actor,target);
      actor.x+=(target.x-actor.x)*step/length;actor.y+=(target.y-actor.y)*step/length;
      actor.distance+=step;budget-=step;
      actor.stride=still?-1:Math.floor(actor.distance/4)%4;
      if(step===length)actor.steps.shift();
    }
  }
  // Two figures overlap when they are closer than a body width and a body height.
  const apart=(a,b)=>Math.max(Math.abs(a.x-b.x)/21,Math.abs(a.y-b.y)/26);
  // Reserve the recipient's feet. Test entire walked segments, including the path around furniture.
  function passingRoute(place,giver,candidates,obstacles,placement,clearance) {
    function safe(start,path) {
      let a=start;
      for(const b of path){
        const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
        for(const other of obstacles){
          const t=len?Math.max(0,Math.min(1,((other.x-a.x)*dx+(other.y-a.y)*dy)/len)):0;
          // An old save can already contain touching figures. Let them move apart.
          if(Math.hypot(a.x+dx*t-other.x,a.y+dy*t-other.y)<Math.min(clearance,hypot(a,other))-.05)return false;
        }
        a=b;
      }
      return true;
    }
    const goals=candidates.filter(goal=>obstacles.every(other=>hypot(goal,other)>=clearance));
    function leg(a,b){
      const path=KkulWorld.walkRoute(place,a,b,placement);
      return hypot(path.at(-1)||a,b)<1.6&&safe(a,path)?path:null;
    }
    for(const goal of goals){const path=leg(giver,goal);if(path)return path;}
    // A bystander may stand in the aisle. Try the two sides of that aisle before giving up.
    for(const other of obstacles.slice().sort((a,b)=>hypot(a,giver)-hypot(b,giver))){
      for(const [dx,dy] of [[-27,0],[27,0],[0,-27],[0,27],[-21,21],[21,21],[-21,-21],[21,-21]]){
        const via={x:other.x+dx,y:other.y+dy},first=leg(giver,via);
        if(!first)continue;
        for(const goal of goals){const last=leg(via,goal);if(last)return [...first,...last];}
      }
    }
    return null;
  }
  // Keep both silhouettes inside the *island*, not inside each local map cell.
  function inFrame(place,p){
    const world=window.KkulJourney;
    if(!world?.outdoor?.(place)||!world.bounds)return true;
    const g=world.global(place,p.x,p.y);
    return g.x>=17&&g.x<=world.bounds.width-17&&g.y>=32&&g.y<=world.bounds.height-5;
  }
  function handoffPlan(place,giver,peer,neighbours,placement) {
    // Neighbours sometimes stand shoulder to shoulder before the player arrives.
    // The receiver can step a little way out of that cluster before holding out a paw.
    const offsets=[[0,0]];
    for(const radius of [12,20,28])for(let i=0;i<16;i++){
      const a=i*Math.PI/8;offsets.push([Math.round(radius*Math.cos(a)),Math.round(radius*Math.sin(a))]);
    }
    for(const [dx,dy] of offsets){
      const receive=dx||dy?{x:Math.round(peer.x+dx),y:Math.round(peer.y+dy)}:peer;
      if(!inFrame(place,receive)||neighbours.some(n=>hypot(n,receive)<22))continue;
      const theirs=dx||dy?passingRoute(place,peer,[receive],[giver,...neighbours],placement,18):[];
      if(!theirs)continue;
      const side=giver.x<receive.x?-1:1;
      const spots=[[side*26,0],[side*24,8],[side*24,-8],[-side*26,0],[-side*24,8],[-side*24,-8],[0,27],[0,-27]];
      const mine=passingRoute(place,giver,spots.map(([x,y])=>({x:receive.x+x,y:receive.y+y})).filter(p=>inFrame(place,p)),[receive,...neighbours],placement,18);
      if(mine&&clearApproach([giver,peer],[mine,theirs],18))return {mine,theirs};
    }
    return null;
  }
  function footpath(place,from,to,neighbours,placement){
    const near=neighbours.filter(f=>hypot(f,from)+hypot(f,to)<hypot(from,to)+58);
    if(!near.length)return null;
    const dx=from.x-to.x,dy=from.y-to.y,length=Math.hypot(dx,dy)||1;
    const goals=[to];
    if(near.some(other=>hypot(other,to)<15))goals.push({x:to.x+dx/length*18,y:to.y+dy/length*18});
    return passingRoute(place,from,goals,near,placement,15)||[];
  }
  function passStep(place,from,next,people,placement,space=15){
    const free=p=>people.every(f=>hypot(f,p)>=Math.min(space,hypot(f,from))-.015);
    if(free(next))return next;
    const dx=next.x-from.x,dy=next.y-from.y;
    for(const angle of [.65,-.65,1.15,-1.15,1.57,-1.57]){
      const c=Math.cos(angle),s=Math.sin(angle);
      const side=KkulWorld.walkStep(place,from,from.x+c*dx-s*dy,from.y+s*dx+c*dy,placement);
      if(free(side)&&hypot(side,from)>.02)return side;
    }
    return from;
  }
  // The shortest two paths can cross even if their endpoints are far enough apart.
  function clearApproach(people,paths,spacing){
    const feet=people.map((a,i)=>({...walker(a),steps:[...paths[i]]}));
    for(let n=0;n<500&&feet.some(p=>p.steps.length);n++){
      const before=feet.map(a=>feet.map(b=>hypot(a,b)));
      feet.forEach(a=>advance(a,2.5,true));
      for(let i=0;i<feet.length;i++)for(let j=i+1;j<feet.length;j++){
        if(hypot(feet[i],feet[j])<Math.min(spacing,before[i][j])-.08)return false;
      }
    }
    return true;
  }
  // Meeting spots, nearest first: where they stand, then rings of open ground around it.
  const nearby=[[0,0]];
  for(const r of [12,22,32,44])for(let a=0;a<8;a++)nearby.push([Math.round(Math.cos(a*Math.PI/4)*r),Math.round(Math.sin(a*Math.PI/4)*r*.8)]);
  /* plan.seat: a seat from KkulIsland.seats, so everybody walks to its front and then onto it.
     plan.spot: where a shared cup or a photo belongs (the front of a cart, a table, a view). */
  function start(kind,place,player,peers,placement,anchor,bystanders=[],plan=null) {
    const people=[walker({...player,id:'player'}),...peers.map(walker)];
    const peer=people[1], lead=people[0], gap=kind==='hug'?13:kind==='photo'?21:kind==='eat'&&plan?.fromHand?33:25;
    const near=peer&&peer.x<lead.x?-1:1;
    const route=(actor,goal)=>KkulWorld.walkRoute(place,actor,goal,placement);
    // Walk to the front of the seat, then step onto it. False when a route does not arrive.
    function toSeat(seat,mate){
      const onSeat=(s,i=0)=>({x:(s.pair?.[i]||s).x,y:(s.pair?.[i]||s).y,approach:s.approach,facing:s.facing});
      // plan.only 'peer': the resident was asked to sit there alone. The player stays where they stand.
      if(plan?.only==='peer'){
        if(!peer)return false;
        const taken=point=>bystanders.some(other=>Math.hypot(other.x-point.x,other.y-point.y)<9);
        const free=(seat.pair||[seat]).map((_,i)=>onSeat(seat,i)).filter(point=>!taken(point)).sort((a,b)=>hypot(peer,a)-hypot(peer,b))[0];
        if(!free)return false;
        const spot=KkulWorld.walkPoint(place,free.x,free.y),front=KkulWorld.walkPoint(place,spot.x,free.approach?.y??spot.y+6);
        const first=route(peer,front),last=route(first.at(-1)||peer,spot),path=[...first,...last],end=path.at(-1)||peer;
        if(hypot(end,spot)>1.5)return false;
        peer.steps=path;peer.seat=spot;peer.sitFacing=free.facing;state_seat=seat;return true;
      }
      let spots;
      if(mate&&people.length>1)spots=[onSeat(seat),onSeat(mate)];
      else if((seat.variant==='left'||seat.variant==='right')&&seat.pair?.length>1){
        // A bench seen from the side holds two figures one behind the other; spread them so both show.
        spots=[{...onSeat(seat),x:seat.pair[0].x-9},{...onSeat(seat),x:seat.pair[0].x+9,y:seat.pair[0].y-1}];
      }else spots=(seat.pair||[seat]).map((_,i)=>onSeat(seat,i));
      if(spots.length<people.length)return false;
      const sorted=people.length>1
        ?(hypot(lead,spots[0])+hypot(peer,spots[1])<=hypot(lead,spots[1])+hypot(peer,spots[0])?[spots[0],spots[1]]:[spots[1],spots[0]])
        :spots.slice().sort((a,b)=>hypot(lead,a)-hypot(lead,b));
      const plans=people.map((person,i)=>{
        const spot=KkulWorld.walkPoint(place,sorted[i].x,sorted[i].y),front=KkulWorld.walkPoint(place,spot.x,(sorted[i].approach?.y??spot.y+6)+(i?2:0));
        const first=route(person,front),last=route(first.at(-1)||person,spot);
        const path=[...first,...last],end=path.at(-1)||person;
        return hypot(end,spot)>1.5?null:{path,spot,facing:sorted[i].facing};
      });
      if(plans.some(entry=>!entry))return false;
      plans.forEach((entry,i)=>{people[i].steps=entry.path;people[i].seat=entry.spot;people[i].sitFacing=entry.facing;});
      state_seat=seat;return true;
    }
    let state_seat=null,reachable=true;
    if(kind==='gift'&&peer){
      const pair=handoffPlan(place,lead,peer,bystanders.filter(b=>b.id!==peer.id&&b.id!=='player'),placement);
      reachable=pair!==null;
      if(pair){lead.steps=pair.mine;peer.steps=pair.theirs;}
    }else if(anchor?.companionSeat && peer){
      peer.steps=route(peer,anchor.companionSeat);
    }else if(plan?.seat&&toSeat(plan.seat,plan.mate)){
      // Seated: walking is already planned.
    }else if(!peer&&plan?.spot){
      const path=route(lead,plan.spot);
      reachable=hypot(path.at(-1)||lead,plan.spot)<2;
      if(reachable)lead.steps=path;
    }else if(peer&&plan?.focus){
      // The book or cup stays on its surface. Leave the foreground in front of it open.
      const focus=plan.focus, foot=plan.spot;
      const candidates=[];
      const orders=people.length===2?[[0,1],[1,0]]:[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
      for(const spread of [18,22,26])for(const inset of [0,4,-4]){
        const anchors=[{x:focus.x-spread,y:foot.y+inset},{x:focus.x+spread,y:foot.y-3+inset},{x:focus.x,y:focus.y-5}];
        for(const order of orders){
          const slots=order.map(i=>anchors[i]);
          const goals=slots.map(g=>KkulWorld.walkPoint(place,g.x,g.y));
          if(goals.some((g,i)=>!inFrame(place,g)||hypot(g,slots[i])>5||goals.slice(i+1).some(q=>hypot(g,q)<22)||
            bystanders.some(b=>hypot(b,g)<17)))continue;
          const cost=goals.reduce((sum,g,i)=>sum+hypot(people[i],g),0);
          candidates.push({goals,cost});
        }
      }
      if(kind==='water'&&people.length===2){
        // A flower has no fixed chairs. The side of a bed, the path behind
        // it and its two corners can all be reached by the same short spout.
        // Keep the plant and both faces visible when another neighbour stops.
        const corners=[];
        for(const sign of [-1,1])for(const [dx,dy] of [[15,6],[18,1],[16,12],[19,-4],[21,9],[13,16],[24,3],[12,-6],[23,14],[14,21],[15,24],[17,-11],[10,21],[26,18]]){
          const target={x:focus.x+sign*dx,y:focus.y+dy};
          const p=KkulWorld.walkPoint(place,target.x,target.y);
          if(hypot(p,target)>4||!inFrame(place,p)||bystanders.some(b=>hypot(b,p)<18))continue;
          corners.push(p);
        }
        for(const a of corners)for(const b of corners){
          if((a.x-focus.x)*(b.x-focus.x)>=0||Math.abs(a.x-b.x)<23)continue;
          candidates.push({goals:[a,b],cost:hypot(a,lead)+hypot(b,peer)+.25*(hypot(a,focus)+hypot(b,focus))});
        }
      }
      reachable=false;
      const routes=people.map(()=>new Map());
      for(const {goals} of candidates.sort((a,b)=>a.cost-b.cost)){
        const paths=goals.map((g,i)=>{
          const k=g.x+','+g.y;
          if(!routes[i].has(k))routes[i].set(k,route(people[i],g));
          return routes[i].get(k);
        });
        if(paths.some((path,i)=>hypot(path.at(-1)||people[i],goals[i])>1.5))continue;
        if(!clearApproach(people,paths,15))continue;
        people.forEach((p,i)=>p.steps=paths[i]);reachable=true;break;
      }
    }else if(peer){
      // Take a couple of steps to meet; an object interaction takes place at
      // the player's current feet, while a greeting can meet halfway.
      const spot=plan?.spot||null;
      const d=hypot(peer,lead),step=anchor||spot?0:Math.min(9,d*.25);
      const meet={x:peer.x+(lead.x-peer.x)*step/(d||1),y:peer.y+(lead.y-peer.y)*step/(d||1)};
      // Stand on the side the player came from unless a neighbour already
      // stands there; then try the other side or a step nearer the viewer.
      const options=[];
      const tall=(KkulWorld.terrainFeatures?.(place)||[]).filter(f=>f.height>=20&&Number.isFinite(f.depth));
      for(const side of [near,-near])for(const [dx,dy] of nearby){
        const centre=spot?{x:spot.x+side*gap/2+dx,y:spot.y+dy}:anchor?{x:lead.x+side*gap/2+dx,y:lead.y+dy}:{x:meet.x-side*gap/2+dx,y:meet.y+dy};
        const goals=people.map((_,i)=>KkulWorld.walkPoint(place,centre.x+side*gap*(i-.5),centre.y+(i>1?3:0)));
        if((kind==='photo'||kind==='picnic')&&goals.some(g=>!inFrame(place,g)))continue;
        // A group approaches in the same left-to-right order it started in.
        if(people.length>2){
          const order=people.map((p,i)=>i).sort((i,j)=>people[i].x-people[j].x);
          const sorted=goals.slice().sort((a,b)=>a.x-b.x);
          order.forEach((slot,i)=>goals[slot]=sorted[i]);
        }
        const room=Math.min(1,...goals.flatMap(goal=>bystanders.map(other=>apart(goal,other))));
        if(goals.some((goal,i)=>goals.slice(i+1).some(b=>hypot(b,goal)<gap-3)))continue;
        // Ground behind a greenhouse or a tree is the last choice: nobody should settle where they cannot be seen.
        const unseen=goals.some(g=>tall.some(f=>f.depth>g.y+1&&g.x>f.x-3&&g.x<f.x+f.width+3&&g.y-8>f.y&&g.y-8<f.y+f.height));
        options.push({goals,score:room-Math.hypot(dx,dy)/70-(side===near?0:.1)-(unseen?2:0)});
      }
      options.sort((a,b)=>b.score-a.score);
      reachable=false;
      for(const {goals} of options.slice(0,28)){
        const paths=goals.map((goal,i)=>route(people[i],goal));
        // A goal inside a bench or a wall is moved aside by the route; skip those.
        if(paths.some((path,i)=>path.length?hypot(path.at(-1),goals[i])>1.5:hypot(people[i],goals[i])>.5))continue;
        if(!clearApproach(people,paths,kind==='hug'?11:17))continue;
        paths.forEach((path,i)=>{people[i].steps=path;});
        reachable=true;
        break;
      }
    }
    const solo=plan?.only==='peer'&&!!state_seat;
    const state={kind,place,id:peer?.id||'',people,player:lead,peer,reachable,phase:'approach',committed:false,weight:0,age:0,seat:state_seat,focus:plan?.focus||null,only:solo?'peer':''};
    function next(phase){state.phase=phase;state.age=0;}
    function align(){
      if(plan?.focus){for(const person of people)person.facing=facing(person,plan.focus);return;}
      // Alone on a seat: turned the way the seat faces, not the way the last step went.
      if(!peer){if(lead.sitFacing)lead.facing=lead.sitFacing;return;}
      const faceOut=['sit','loaf','read','fish','photo','picnic','stars'].includes(kind);
      const way=person=>person.sitFacing||state_seat?.facing||'down';
      if(solo){lead.facing=facing(lead,peer);peer.facing=way(peer);return;}
      lead.facing=faceOut?way(lead):facing(lead,peer);
      for(const person of people.slice(1))person.facing=faceOut?way(person):facing(person,lead);
    }
    // Halfway down onto a seat (or halfway up from it) the player is drawn crouched, and
    // seated while a sit holds. avatar.js reads a stride of 6.5 as the crouch and 7.5 as sitting.
    function bend(){
      if(solo||kind!=='sit'&&!state_seat)return;
      lead.stride=state.weight>=.5?(kind==='sit'?7.5:-1):state.weight>.12?6.5:-1;
    }
    function tick(dt,still) {
      const delta=Math.min(.08,Math.max(0,dt));state.age+=delta;
      switch(state.phase){
        case 'approach':
          for(const person of people)advance(person,delta*(still?140:72),still);
          if(people.every(person=>!person.steps.length)){
            for(const person of people)person.stride=-1;
            align();next('face');
          }
          break;
        case 'face': if(state.age>=(still?.08:.24))next('settle');break;
        case 'hold': bend();break;
        case 'settle':
          state.weight=Math.min(1,state.age/(still?.1:.38));
          bend();
          if(state.weight>=1){next('hold');state.committed=true;return 'commit';}
          break;
        case 'leave':
          state.weight=Math.max(0,state.exitWeight*(1-state.age/(still?.1:.34)));
          bend();
          if(state.age>=(still?.1:.34)){
            if(kind==='hug' && peer && state.committed){
              peer.steps=route(peer,{x:peer.x+(peer.x<lead.x?-6:6),y:peer.y});
              next('separate');
            }else return 'done';
          }
          break;
        case 'separate':
          advance(peer,delta*42,still);
          if(!peer.steps.length){peer.stride=-1;return 'done';}
      }
      return '';
    }
    function finish(){
      if(state.phase==='leave'||state.phase==='separate')return;
      for(const person of people){person.steps=[];person.stride=-1;}
      state.exitWeight=state.weight;
      next('leave');
    }
    return Object.assign(state,{tick,finish});
  }
  window.KkulJoint=Object.freeze({start,footpath,passStep});
})();
