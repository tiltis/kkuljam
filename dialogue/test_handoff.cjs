// Exercise the shared-activity clock, including cancellation on either side of delivery.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const window = {};
const world = { walkRoute: (_place, _start, goal) => [goal] };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../앱_웹시제품/village-joint.js'), 'utf8'),
  { window, KkulWorld: world });

const receiver = {id:'tori', x:100, y:90};
function approach(x, y, neighbours = []) {
  return window.KkulJoint.start('gift', 'home', {x, y}, [receiver], {}, false, neighbours);
}
function advanceUntil(session, phase, check = () => {}) {
  let commits = 0;
  for (let n = 0; n < 600; n++) {
    const event = session.tick(1 / 60, false);
    check(session);
    if (event === 'commit') commits++;
    if (session.phase === phase || event === phase) return commits;
  }
  assert.fail('Never reached ' + phase);
}
for (const [x,y] of [[28,90],[160,92],[100,48],[95,147]]) {
  const neighbour = {id:'nabi',x:(x+receiver.x)/2,y:(y+receiver.y)/2};
  const clustered = Math.hypot(neighbour.x-receiver.x,neighbour.y-receiver.y)<22;
  const session = approach(x,y,[neighbour]);
  assert.ok(session.reachable);
  const check = ({player,peer}) => {
    if(!clustered){assert.equal(peer.x,receiver.x);assert.equal(peer.y,receiver.y);}
    for (const actor of [peer,neighbour]) assert.ok(Math.hypot(player.x-actor.x,player.y-actor.y)>=17.94);
  };
  assert.equal(advanceUntil(session,'hold',check),1);
  assert.ok(Math.hypot(session.peer.x-neighbour.x,session.peer.y-neighbour.y)>=22);
  for(let n=0;n<20;n++) assert.notEqual(session.tick(.04,false),'commit');
  const end = [session.player.x,session.player.y];
  session.finish(); session.finish();
  assert.equal(advanceUntil(session,'done',check),0);
  assert.deepEqual([session.player.x,session.player.y],end);
}
for (const phase of ['approach','face','settle']) {
  const session=approach(35,95);
  advanceUntil(session,phase);
  session.finish();
  assert.equal(advanceUntil(session,'done'),0);
  assert.equal(session.committed,false);
}
world.walkRoute = () => [];
assert.equal(approach(35,95).reachable,false);
// Three actual feet at the home table. The resident who was reading should
// be able to make room without another reader passing through their body.
const roomWorld={console};
roomWorld.window=roomWorld;
vm.createContext(roomWorld);
for(const name of ['village-island','village-world','village-joint']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../앱_웹시제품',name+'.js'),'utf8'),roomWorld);
}
const focus={x:146,y:78};
const book=roomWorld.KkulJoint.start('read','home',{x:132,y:96},[
  {id:'podo',x:110.5,y:103},{id:'tori',x:146,y:98}
],{},true,[],{focus,spot:{x:146,y:98}});
assert.equal(book.reachable,true);
assert.equal(advanceUntil(book,'hold'),1);
for(const [i,a] of book.people.entries()){
  for(const b of book.people.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=22);
}
const directionVectors={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
for(const actor of book.people){
  const [dx,dy]=directionVectors[actor.facing];
  assert.ok(dx*(focus.x-actor.x)+dy*(focus.y-actor.y)>0);
}
book.finish();assert.equal(advanceUntil(book,'done'),0);
console.log('Gift approach, sidestep, blocked route and cancellation passed.');
