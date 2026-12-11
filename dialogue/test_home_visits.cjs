// Exercise the shipping indoor/outdoor movement on a synthetic clock and an isolated local save.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const folder = path.join(__dirname, '..', '앱_웹시제품');
const actors = ['mugi','bami','nabi','dori','tori','nunu','bibi','dot','podo','sori','miyu','jadu'];

function village(hour, saved = new Map(), minute = 0) {
  const start = new Date(2026, 11, 8, hour, minute).getTime();
  let elapsed = 0, wallOffset = 0;
  let timerId = 0;
  const timers = new Map();
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [start + elapsed + wallOffset])); }
    static now() { return start + elapsed + wallOffset; }
  }
  const env = {
    Date: Clock, performance: {now: () => elapsed}, queueMicrotask,
    setTimeout(fn,delay) {timers.set(++timerId,{fn,due:elapsed+delay});return timerId;},
    clearTimeout(id) {timers.delete(id);}, setInterval:()=>1, addEventListener() {},
    document: {addEventListener() {},createElement:()=>({dataset:{},classList:{add(){}},addEventListener(){},setAttribute(){},append(){}})},
    localStorage: {getItem: k => saved.get(k) ?? null, setItem: (k,v) => saved.set(k,v)},
    KkuljamCompanions: {list: actors.map(id => ({id,name:id}))}
  };
  env.window = env;
  vm.createContext(env);
  for (const name of ['collection','village-island','village-things','village-world','village-journey','village-voices','village-joint','village-social']) {
    vm.runInContext(fs.readFileSync(path.join(folder, name + '.js'), 'utf8'), env, {filename:name});
  }
  const {KkulSocial:social,KkulWorld:land,KkulCollection:inbox,KkulThings:things} = env;
  const world = land.snapshot(new Clock()), placement = land.furniturePlan();
  const room = {things:[{id:'t1',kind:'snowflower',at:'home',x:120,y:88}], garden:[]};
  social.configure({roomObjects(place) {
    const out = land.layout(world,place,'left',placement).objects;
    if (place === 'home') for (const seat of things.homeSeats(placement)) out.find(o => o.id === seat.id).seats = seat.seats;
    return [...out, ...things.objects(place,world,room)];
  }});
  social.figures(world,'square',{},[]);
  return {social, inbox, saved, advanceWall(ms) {wallOffset+=ms;}, watchDoor() {
    social.draw({parentElement:{append(){}}},{world,place:'home',position:land.portal('home').inside,placement});
  }, tick(ms=100) {
    elapsed += ms;
    for(const [id,timer] of [...timers])if(timer.due<=elapsed){timers.delete(id);timer.fn();}
    social.sync(world);
  }};
}

const party = ['tori','podo','mugi'];
const v = village(10);
for (const id of party) assert(v.inbox.inviteGuest(id));
assert.equal(v.inbox.inviteGuest('bibi'), false);
const arrived = new Set(), actions = new Set(), outside = new Set();
let neighborsTalked = false, savedAfterArrival;
for (let i=0; i<1600; i++) {
  v.tick();
  const reservations = new Set();
  for (const id of party) {
    const a = v.social.state(id);
    if (id === 'tori' && a.visit === 'heading-home') outside.add(a.place);
    if (a.visit === 'inside') arrived.add(id);
    if (a.visit !== 'inside') continue;
    assert.equal(a.place, 'home');
    if (a.partner) neighborsTalked = true;
    if (a.using) {
      actions.add(a.using.action);
      if (a.using.objectId !== 'rug') {
        assert(!reservations.has(a.using.objectId), 'single-use furniture was double booked');
        reservations.add(a.using.objectId);
      }
    }
  }
  if (!savedAfterArrival && party.every(id => v.inbox.visits().find(r=>r.id===id)?.foot)) savedAfterArrival = new Map(v.saved);
}
assert.equal(arrived.size, 3);
assert([...outside].includes('square') && outside.size >= 2, 'visitor never walked to the doorstep');
assert(neighborsTalked && actions.has('read') && actions.size >= 3);
const reopened = village(10,savedAfterArrival);
reopened.tick();
for (const id of party) assert.equal(reopened.social.state(id).visit, 'inside');
v.inbox.endVisit();
for (let i=0; i<800; i++) v.tick();
for (const id of party) {
  assert.notEqual(v.social.state(id).place, 'home');
  assert.equal(v.social.state(id).visit, null);
}
// At 13:00 on this date, Tori's ordinary schedule already has him at our house.
// Seeing him out must not send him back through the same door on the following tick.
const regular = village(13);
assert.equal(regular.social.state('tori').place, 'home');
regular.inbox.inviteGuest('tori');regular.tick();
regular.inbox.endVisit('tori');
for (let i=0; i<1200; i++) regular.tick();
assert.notEqual(regular.social.state('tori').place, 'home');
assert.equal(regular.social.state('tori').visit, null);
const natural=village(13);
natural.inbox.inviteGuest('tori');
const beforeExpiry=new Map(natural.saved);
const route=[];
for(let seconds=0;seconds<900;seconds++){
  natural.tick(1000);
  const a=natural.social.state('tori'),state=(a.visit||'ordinary')+'@'+a.place;
  if(route.at(-1)?.state!==state)route.push({seconds:seconds+1,state});
}
assert(route.some(s=>s.state==='leaving@home'));
assert(route.some(s=>s.state==='ordinary@square'));
assert.equal(route.at(-1).state,'ordinary@house:tori');
const atDoor=village(13);
atDoor.inbox.inviteGuest('tori');atDoor.tick();
atDoor.social.release('tori','home',{x:80,y:102});atDoor.watchDoor();
atDoor.advanceWall(20*60000);
for(let n=0;n<50&&atDoor.social.physicalPlace('tori')==='home';n++)atDoor.tick();
assert.notEqual(atDoor.social.physicalPlace('tori'),'home','a player on the doorstep trapped an expiring visitor');
// Resume both a processed departure and an invitation whose deadline passed while the app was closed.
for(const save of [new Map(natural.saved),beforeExpiry]){
  const resumed=village(13,save,15);
  assert.equal(resumed.inbox.guests().length,0);
  assert(resumed.inbox.away('tori'));
  assert.notEqual(resumed.social.state('tori').place,'home');
  assert.equal(village(13,save,1).inbox.guests().length,0,'rewinding the clock revived an expired invitation');
}
console.log('Natural visit without further inputs:',JSON.stringify(route));
console.log('Outdoor arrival, visitor capacity, independent object use, guest conversation, resume and physical departure passed.');
