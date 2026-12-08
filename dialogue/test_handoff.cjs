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
console.log('Gift approach, sidestep, blocked route and cancellation passed.');
