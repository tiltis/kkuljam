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
  // Meeting spots, nearest first: where they stand, then rings of open ground around it.
  const nearby=[[0,0]];
  for(const r of [12,22,32,44])for(let a=0;a<8;a++)nearby.push([Math.round(Math.cos(a*Math.PI/4)*r),Math.round(Math.sin(a*Math.PI/4)*r*.8)]);
  /* plan.seat: a seat from KkulIsland.seats, so everybody walks to its front and then onto it.
     plan.spot: where a shared cup or a photo belongs (the front of a cart, a table, a view). */
  function start(kind,place,player,peers,placement,anchor,bystanders=[],plan=null) {
    const people=[walker({...player,id:'player'}),...peers.map(walker)];
    const peer=people[1], lead=people[0], gap=kind==='hug'?13:kind==='photo'?21:25;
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
        spots=[{...onSeat(seat),x:seat.pair[0].x-6},{...onSeat(seat),x:seat.pair[0].x+6,y:seat.pair[0].y-1}];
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
    let state_seat=null;
    if(anchor?.companionSeat && peer){
      peer.steps=route(peer,anchor.companionSeat);
    }else if(plan?.seat&&toSeat(plan.seat,plan.mate)){
      // Seated: walking is already planned.
    }else if(peer){
      // Take a couple of steps to meet; an object interaction takes place at
      // the player's current feet, while a greeting can meet halfway.
      const spot=plan?.spot||null;
      const d=hypot(peer,lead),step=anchor||spot?0:Math.min(9,d*.25);
      const meet={x:peer.x+(lead.x-peer.x)*step/(d||1),y:peer.y+(lead.y-peer.y)*step/(d||1)};
      // Stand on the side the player came from unless a neighbour already
      // stands there; then try the other side or a step nearer the viewer.
      const options=[];
      for(const side of [near,-near])for(const [dx,dy] of nearby){
        const centre=spot?{x:spot.x+side*gap/2+dx,y:spot.y+dy}:anchor?{x:lead.x+side*gap/2+dx,y:lead.y+dy}:{x:meet.x-side*gap/2+dx,y:meet.y+dy};
        const goals=people.map((_,i)=>KkulWorld.walkPoint(place,centre.x+side*gap*(i-.5),centre.y+(i>1?3:0)));
        const room=Math.min(1,...goals.flatMap(goal=>bystanders.map(other=>apart(goal,other))));
        options.push({goals,score:room-Math.hypot(dx,dy)/70-(side===near?0:.1)});
      }
      options.sort((a,b)=>b.score-a.score);
      for(const {goals} of options.slice(0,12)){
        const paths=goals.map((goal,i)=>route(people[i],goal));
        // A goal inside a bench or a wall is moved aside by the route; skip those.
        if(paths.some((path,i)=>path.length?hypot(path.at(-1),goals[i])>1.5:hypot(people[i],goals[i])>.5))continue;
        paths.forEach((path,i)=>{people[i].steps=path;});
        break;
      }
    }
    const solo=plan?.only==='peer'&&!!state_seat;
    const state={kind,place,id:peer?.id||'',people,player:lead,peer,phase:'approach',committed:false,weight:0,age:0,seat:state_seat,only:solo?'peer':''};
    function next(phase){state.phase=phase;state.age=0;}
    function align(){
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
  window.KkulJoint=Object.freeze({start});
})();
