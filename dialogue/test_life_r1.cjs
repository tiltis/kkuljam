// Residents live on their own: nobody stands a whole slot, staggered departures, calls on friends, gifts used at home,
// a break for the two who work, and a catch up after a pause that does not finish paths in one frame.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const folder = path.join(__dirname, '..', '앱_웹시제품');
const actors = ['mugi','bami','nabi','dori','tori','nunu','bibi','dot','podo','sori','miyu','jadu'];

function village(date, hour, minute = 0, gifts = []) {
  const start = new Date(date[0], date[1] - 1, date[2], hour, minute).getTime();
  let elapsed = 0;
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [start + elapsed])); }
    static now() { return start + elapsed; }
  }
  const store = new Map(), records = [];
  const env = {
    Date: Clock, performance: {now: () => elapsed}, queueMicrotask,
    setTimeout() { return 1; }, clearTimeout() {}, setInterval: () => 1, clearInterval() {}, addEventListener() {},
    document: {addEventListener() {}, createElement: () => ({dataset:{}, classList:{add(){}}, addEventListener(){}, setAttribute(){}, append(){}})},
    localStorage: {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k)},
    KkuljamCompanions: {list: actors.map(id => ({id, name: id}))},
    Kkul3Village: {supported: () => false},
    KkulDay: {record: (id, e) => records.push({at: elapsed, id, ...e}), events: () => [], recount: () => [], forget() {}}
  };
  env.window = env;
  vm.createContext(env);
  for (const name of ['collection','village-island','village-things','village-world','village-life','village-journey','village-voices','village-joint','village-social']) {
    let src = fs.readFileSync(path.join(folder, name + '.js'), 'utf8');
    if (name === 'village-social') src = src.replace('window.KkulSocial=Object.freeze({', 'window.__people=people;window.KkulSocial=Object.freeze({');
    vm.runInContext(src, env, {filename: name});
  }
  const {KkulSocial: social, KkulWorld: land, KkulThings: things, KkulJourney: journey} = env;
  const placement = land.furniturePlan();
  const room = {things: gifts.map(([kind, owner], i) => ({id: 't' + (i + 1), kind, at: 'with', owner, to: owner, order: i + 1})), garden: []};
  let world = land.snapshot(new Clock());
  social.configure({roomObjects(place) {
    const out = land.layout(world, place, 'left', placement).objects;
    return [...out, ...things.objects(place, world, room)];
  }});
  social.figures(world, 'square', {}, []);
  const people = env.__people;
  const api = {
    social, land, journey, people, records, Clock,
    now: () => start + elapsed,
    refresh() { world = land.snapshot(new Clock()); },
    // Some time passes with the village not running (overlay closed): the clock moves, nothing ticks.
    pause(ms) { elapsed += ms; api.refresh(); },
    tick(ms = 250) {
      elapsed += ms;
      if (Math.floor((start + elapsed) / 60000) !== Math.floor((start + elapsed - ms) / 60000)) api.refresh();
      social.sync(world);
    },
    run(minutes, each) { for (let i = 0; i < minutes * 240; i++) { api.tick(); if (each && i % 4 === 0) each(); } }
  };
  return api;
}

const gpos = (v, a) => v.journey.outdoor(a.place) ? v.journey.global(a.place, a.x, a.y) : {x: a.x, y: a.y};
const day = [2026, 4, 6];

// 1. The schedule: departures at the hour are spread over several minutes, pairs stay symmetric.
{
  const v = village(day, 11, 50);
  const at = (h, m) => v.land.snapshot(new Date(day[0], day[1] - 1, day[2], h, m)).residents;
  const placeAt = (h, m) => Object.fromEntries(at(h, m).map(r => [r.id, r.place]));
  const before = placeAt(11, 59), settled = placeAt(12, 12);
  const changing = actors.filter(id => before[id] !== settled[id]);
  assert(changing.length >= 4, 'something changes at noon');
  const left = [];
  for (let m = 0; m <= 10; m++) {
    const now = placeAt(12, m);
    left.push(changing.filter(id => now[id] !== before[id]).length);
    for (const r of at(12, m)) {
      if (!r.partner) continue;
      const friend = at(12, m).find(x => x.id === r.partner);
      assert(friend && friend.partner === r.id && friend.place === r.place, 'a pair stands together or not at all: ' + r.id + ' at 12:0' + m);
    }
  }
  assert(left[0] <= Math.ceil(changing.length / 2), 'not everyone leaves in the first minute: ' + left.join(','));
  assert(left[10] === changing.length, 'everyone has left after ten minutes');
  assert(new Set(left).size >= 3, 'departures come over several different minutes: ' + left.join(','));
  // a past day is still read in one piece (the day book and the board use it)
  const past = v.land.snapshot(new Date(2026, 3, 6, 12, 0), {historical: true}).residents;
  assert(past.filter(r => r.place !== before[r.id]).length >= left[0], 'historical rows are not held over');
}

// 2. Calls on friends: who, where, what they say, and the timetable around them.
{
  const v = village(day, 9);
  let calls = 0;
  for (let d = 1; d <= 30; d++) for (let m = 9 * 60; m < 18 * 60; m += 3) {
    const rows = v.land.snapshot(new Date(2026, 3, d, Math.floor(m / 60), m % 60)).residents.filter(r => r.joint);
    if (!rows.length) continue;
    calls++;
    assert.equal(rows.length, 2, 'a call has a guest and a host');
    const [one, two] = rows;
    assert(one.partner === two.id && two.partner === one.id && one.place === two.place, 'guest and host share the place');
    assert(!['home', 'brook', 'cafe-room'].includes(one.place));
    assert(rows.every(r => !['sori', 'nabi'].includes(r.id)), 'the two who work are not called on');
    assert(rows.every(r => /요$/.test(r.activity) && r.activity.length <= 24), 'activity is a short sentence ending in 요: ' + rows.map(r => r.activity));
  }
  assert(calls >= 100, 'calls happen most days: ' + calls);
}

// 3. Sori and Nabi step out of work for part of their shift, and the cookie stays at the oven otherwise.
{
  const v = village(day, 9);
  const row = (id, h, m) => v.land.snapshot(new Date(2026, 3, 6, h, m)).residents.find(r => r.id === id);
  assert.equal(row('sori', 10, 0).place, 'cafe-room');
  assert.notEqual(row('sori', 12, 0).place, 'cafe-room');
  assert.notEqual(row('sori', 15, 40).place, 'cafe-room');
  assert.equal(row('sori', 13, 0).place, 'cafe-room');
  assert.equal(row('nabi', 9, 30).work, 'cookie');
  assert.notEqual(row('nabi', 10, 45).place, 'house:nabi');
  assert.equal(row('nabi', 10, 15).work, 'cookie');
  assert.equal(row('nabi', 15, 10).work, 'cookie');
}

// 4. A live morning: nobody stands on one spot for minutes, a gift is used and told, Nunu does not lie still.
{
  const v = village(day, 7, 0, [['daisy', 'nabi']]);
  const anchor = new Map(), longest = new Map();
  let used = 0;
  v.run(120, () => {
    for (const id of actors) {
      const a = v.people.get(id), g = gpos(v, a), at = v.now();
      const was = anchor.get(id);
      if (!was || was.place !== a.place || Math.hypot(was.x - g.x, was.y - g.y) > 8) anchor.set(id, {...g, place: a.place, at});
      longest.set(id, Math.max(longest.get(id) || 0, at - anchor.get(id).at));
    }
  });
  for (const id of actors) assert(longest.get(id) <= 6 * 60000, id + ' stood still for ' + Math.round(longest.get(id) / 60000) + ' minutes');
  const gift = v.records.filter(r => r.kind === 'use' && r.id === 'nabi' && /받은/.test(r.activity));
  assert(gift.length >= 1, 'nabi uses the gift it was given');
  assert(gift.every(r => r.place === 'house:nabi' && r.object === '데이지' && /요$/.test(r.activity)), JSON.stringify(gift[0]));
  assert(v.records.some(r => r.kind === 'look' && /내다봐요|바깥 공기/.test(r.activity)), 'looking out of the window is told');
}

// 5. Nunu at the player's home (the resting visitor) is up now and then.
{
  const v = village(day, 14, 0);
  const world = v.land.snapshot(new Date(2026, 3, 6, 14, 30));
  const nunu = world.residents.find(r => r.id === 'nunu');
  assert.equal(nunu.place, 'home');
  assert(nunu.resting, 'the visitor is resting');
  const anchor = {g: null, at: 0};
  let longest = 0;
  v.run(20, () => {
    const a = v.people.get('nunu'), g = gpos(v, a);
    if (!anchor.g || Math.hypot(g.x - anchor.g.x, g.y - anchor.g.y) > 8) {anchor.g = g; anchor.at = v.now();}
    longest = Math.max(longest, v.now() - anchor.at);
  });
  assert(longest <= 8 * 60000, 'nunu stayed on one spot for ' + Math.round(longest / 60000) + ' minutes');
}

// 6. A friend of someone held by the player keeps living on its own.
{
  const v = village(day, 10, 30);
  v.run(2);
  const dot = v.people.get('dot'), mugi = v.people.get('mugi');
  v.social.hold('dot', dot.place, {x: dot.x, y: dot.y});
  const at = {x: dot.x, y: dot.y};
  const anchor = {g: null, at: 0};
  let longest = 0, moved = false;
  v.run(6, () => {
    assert.equal(Math.hypot(dot.x - at.x, dot.y - at.y), 0, 'the held one stays where the player keeps it');
    const g = gpos(v, mugi);
    if (!anchor.g || Math.hypot(g.x - anchor.g.x, g.y - anchor.g.y) > 8) {anchor.g = g; anchor.at = v.now(); moved = true;}
    longest = Math.max(longest, v.now() - anchor.at);
  });
  assert(moved && longest <= 4 * 60000, 'the friend goes on with its day while dot is held');
  v.social.release('dot', dot.place, {x: dot.x, y: dot.y});
  v.run(2);
}

// 7. After a pause the change of place is walked for the time that really passed, not finished in one frame.
{
  const v = village(day, 11, 59);
  v.run(0.5);
  const still = actors.filter(id => !v.people.get(id).path.length && !v.people.get(id).held && v.journey.outdoor(v.people.get(id).place));
  const before = new Map(actors.map(id => [id, gpos(v, v.people.get(id))]));
  v.pause(45000);
  v.social.sync(v.land.snapshot(new v.Clock()));
  const clock = new v.Clock(), sinceHour = clock.getMinutes() * 60 + clock.getSeconds();
  assert(sinceHour >= 10 && sinceHour <= 20, 'the pause ends a little after noon');
  let leaving = 0;
  for (const id of still) {
    const a = v.people.get(id), g = gpos(v, a), speed = v.social.persona(id).speed;
    if (!v.journey.outdoor(a.place)) continue;
    const moved = Math.hypot(g.x - before.get(id).x, g.y - before.get(id).y);
    assert(moved <= speed * sinceHour + 2, id + ' jumped ' + Math.round(moved) + ' px after a pause of ' + sinceHour + ' seconds into the hour');
    if (a.path.length && a.trip === 'transfer') leaving++;
  }
  assert(leaving >= 1, 'somebody is on the way to the new place');
}
// 8. The day book keeps a call and the use of a gift when ordinary events crowd it.
{
  const store = new Map(), env = {localStorage: {getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k)}, Date};
  env.window = env;
  vm.createContext(env);
  vm.runInContext(fs.readFileSync(path.join(folder, 'resident-day.js'), 'utf8'), env);
  const book = env.KkulDay;
  book.record('podo', {kind: 'visit', place: 'house:dot', placeLabel: '도트네 집', activity: '도트네 집에 놀러 와 차를 나눠 마셔요', partner: '도트'});
  book.record('podo', {kind: 'use', place: 'house:podo', placeLabel: '포도네 집', activity: '받은 데이지의 향기를 맡아요', object: '데이지'});
  for (let i = 0; i < 30; i++) book.record('podo', {kind: 'stop', place: 'square', placeLabel: '느티나무 광장', activity: '벤치에 앉아 숨을 돌려요 ' + i});
  const kept = book.events('podo').filter(e => !e.plan);
  assert(kept.length <= 16);
  assert(kept.some(e => e.kind === 'visit' && e.partner === '도트'), 'the call is still in the day');
  assert(kept.some(e => e.kind === 'use' && e.object === '데이지'), 'the gift use is still in the day');
  // told once, and never more than six of them, so that talks and stops still find room
  book.record('podo', {kind: 'visit', place: 'house:dot', placeLabel: '도트네 집', activity: '도트네 집에서 차를 나눠 마셔요', partner: '도트'});
  book.record('podo', {kind: 'visit', place: 'house:dot', placeLabel: '도트네 집', activity: '도트네 집에서 차를 나눠 마셔요', partner: '도트'});
  for (let i = 0; i < 10; i++) book.record('podo', {kind: 'visit', place: 'square', placeLabel: '광장', activity: '나란히 앉아 같은 책을 읽어요 ' + i, partner: '도트'});
  book.record('podo', {kind: 'talk', place: 'square', placeLabel: '광장', activity: '이야기를 나눠요', partner: '밤이'});
  const day = book.events('podo').filter(e => !e.plan);
  assert(day.filter(e => e.kind === 'visit' || e.kind === 'use').length <= 6, 'at most six told events');
  assert(day.some(e => e.kind === 'talk'), 'a talk still finds room');
  assert.equal(day.filter(e => e.activity === '도트네 집에서 차를 나눠 마셔요').length <= 1, true);
}
console.log('life r1 ok');
