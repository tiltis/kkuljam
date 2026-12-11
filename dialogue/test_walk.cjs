// The player's way across the island: never over water, round by the bridge, and to ground with room for both feet
// when the tapped point is water. Run: node dialogue/test_walk.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const store={};
const context={addEventListener(){},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);}},console,Math,Map,Set,performance:{now:()=>0}};
context.window=context;context.globalThis=context;vm.createContext(context);
for(const file of ['village-island.js','village-journey.js'])vm.runInContext(app(file),context,{filename:file});
const window=context,I=context.KkulIsland,J=context.KkulJourney;
assert.ok(I&&J,'island and journey load without a page');
// the journey asks the world for a walk inside one area only through KkulWorld.walkRoute; give it the island's own
window.KkulWorld={walkRoute:(place,a,b)=>I.path(place,a,b)};
const local=p=>J.locate(p.x,p.y);
const dry=route=>route.every(p=>{const q=local(p);return I.passable(q.place,q.x,q.y);});
const roomy=p=>{const q=local(p);return I.roomy(q.place,q.x,q.y);};
const start=I.stand('lake',...I.arrival('lake'));

// 1. the middle of the lake: the walker ends on the bank with room for both feet, not on the tip of the narrow pier
let deep=null;
for(let y=60;y<200&&!deep;y+=2)for(let x=20;x<170&&!deep;x+=2){
  if([[0,0],[-14,0],[14,0],[0,-14],[0,14]].every(([dx,dy])=>!I.passable('lake',x+dx,y+dy)))deep={x,y};
}
assert.ok(deep,'the lake has open water');
const toWater=J.roam('lake',start,'lake',deep);
assert.ok(toWater.length,'a tap on the water still walks somewhere');
assert.ok(dry(toWater),'never a point on the water');
const shore=toWater.at(-1);
assert.ok(roomy(shore),'ends where both feet fit: '+JSON.stringify(local(shore)));
for(const d of [-6,6])assert.ok(I.passable(local(shore).place,local(shore).x+d,local(shore).y),'not on a plank narrower than the walker');
// asked again from there, the walker stays (nothing nearer to go to)
const again=J.roam('lake',local(shore),'lake',deep);
assert.ok(again.length===0||Math.hypot(again.at(-1).x-shore.x,again.at(-1).y-shore.y)<24,'no wandering round the lake for the same tap');

// 2. the far bank of the stream is reached by the bridge, every step on dry ground
let bank=null;
for(let y=200;y<236&&!bank;y+=2)for(let x=20;x<60&&!bank;x+=2)if(I.roomy('lake',x,y))bank={x,y};
assert.ok(bank,'there is ground beyond the stream');
const across=J.roam('lake',start,'lake',bank);
assert.ok(across.length>1,'a way round exists');
assert.ok(dry(across),'the way round stays dry');
const end=local(across.at(-1));
assert.ok(Math.hypot(end.x-bank.x,end.y-bank.y)<2,'and arrives');
// each stretch is walkable in a straight line by a sole
let from=J.global('lake',start.x,start.y);
for(const p of across){
  const n=Math.ceil(Math.hypot(p.x-from.x,p.y-from.y)*2);
  for(let i=0;i<=n;i++){const q=local({x:from.x+(p.x-from.x)*i/n,y:from.y+(p.y-from.y)*i/n});assert.ok(I.passable(q.place,q.x,q.y),'stretch crosses water at '+JSON.stringify(q));}
  from=p;
}

// 3. from one corner of the island to another, across areas
const far=J.roam('forest',I.stand('forest',...I.arrival('forest')),'shore',I.stand('shore',...I.arrival('shore')));
assert.ok(far.length&&dry(far),'forest to shore');
assert.equal(local(far.at(-1)).place,'shore');

// 4. the player's own step keeps to roomy ground: walking straight at the lake stops short of the water's edge
let at={...start};
for(let n=0;n<400;n++){const next=I.stepRoomy('lake',at,at.x+(deep.x-at.x)/Math.hypot(deep.x-at.x,deep.y-at.y),at.y+(deep.y-at.y)/Math.hypot(deep.x-at.x,deep.y-at.y));if(next.x===at.x&&next.y===at.y)break;at=next;}
assert.ok(I.passable('lake',at.x,at.y)&&I.roomy('lake',at.x,at.y),'stopped on the bank: '+JSON.stringify(at));

// 5. a place asked for by name may be a rim (a doorstep against a wall): the route ends exactly there
let rim=null;
for(const place of ['square','homes','cafe']){for(let y=20;y<240&&!rim;y+=1)for(let x=20;x<170&&!rim;x+=1)if(I.passable(place,x,y)&&!I.roomy(place,x,y)&&I.roomy(place,x,y+6))rim={place,x,y};if(rim)break;}
assert.ok(rim,'some rim exists');
const exact=J.roam(rim.place,I.stand(rim.place,...I.arrival(rim.place)),rim.place,rim,true);
assert.ok(exact.length&&Math.hypot(local(exact.at(-1)).x-rim.x,local(exact.at(-1)).y-rim.y)<1.5,'exact arrival on a rim');
const loose=J.roam(rim.place,I.stand(rim.place,...I.arrival(rim.place)),rim.place,rim,false);
assert.ok(loose.length&&roomy(loose.at(-1)),'a plain tap on a rim ends beside it, with room');
console.log('PASS walk: water taps end on the bank with room, the far bank by the bridge, across areas, steps keep off the edge, exact arrival on a rim');
