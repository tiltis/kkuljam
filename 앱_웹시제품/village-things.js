/* Things: whatever the player can find, carry, put down, sit on or hand over is one record with one place.
   A flower was the first of them. A new kind is one line in `kinds` (and a picture if it needs one);
   picking, carrying, stowing, putting down and giving then work for it without new code.

   Where a thing can be (`at`): in the hand, in the pocket, put down at home or in the garden, or with a resident
   who keeps it in their house. Things still growing in a place are not stored; what was picked today is.
   The records live in the same saved room as the pocket and the furniture, so a move from one place to another is
   one write: a flower is never in two places and never lost between them.
   Seats (chair, rug, bench) are described here too: how many can sit, where, and in which colour, so that a
   sentence can name one of them. */
(function () {
  'use strict';
  const W = window;
  const hasFinal = w => {const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;};
  const josa = (w, a, b) => w + (hasFinal(w) ? a : b);

  // ---- kinds ---------------------------------------------------------------------------------------------
  // group: how residents and sentences see it.
  const kinds = {
    strawberry:{label:'밭딸기',group:'food'},jam:{label:'딸기잼',group:'food'},milk:{label:'딸기우유',group:'drink'},cake:{label:'딸기 케이크',group:'food'},
    tinySnail:{label:'콩알달팽이',group:'bug'},cap:{label:'물방울버섯',group:'wild'},barnacle:{label:'빈 따개비 껍질',group:'wild'},
    daisy:{label:'데이지', group:'flower'}, violet:{label:'제비꽃', group:'flower'}, poppy:{label:'개양귀비', group:'flower'},
    snowflower:{label:'눈꽃송이', group:'flower'}, petal:{label:'흩날린 꽃잎', group:'flower'}, press:{label:'꽃갈피', group:'flower'},
    pebble:{label:'물결무늬 돌', group:'stone'}, weight:{label:'돌 문진', group:'stone'}, shell:{label:'조개껍데기', group:'stone'},
    acorn:{label:'도토리', group:'seed'}, cone:{label:'솔방울', group:'seed'}, melon:{label:'참외', group:'food'},
    cookie:{label:'종이에 싼 쿠키', group:'food'}, 'paw-cookie':{label:'나비의 앞발 쿠키', group:'food'},
    mint:{label:'박하 잎', group:'leaf'}, tea:{label:'박하차', group:'drink'}, chime:{label:'솔방울 풍경', group:'craft'},
    book:{label:'물가 그림책',group:'book'}, berry:{label:'산딸기',group:'food'}, print:{label:'사진 액자',group:'photo'},
    biscuit:{label:'도토리 비스킷',group:'food'}, juice:{label:'참외 주스',group:'drink'}, cacao:{label:'따뜻한 코코아',group:'drink'},
    'ribbon-rose':{label:'연분홍 공단 리본',group:'ribbon'}, 'ribbon-sky':{label:'하늘색 리본',group:'ribbon'}, 'ribbon-cream':{label:'크림 레이스 리본',group:'ribbon'},
    'frame-piece':{label:'넝쿨무늬 테두리 조각',group:'thing'},
    // Insects (group bug) are caught and let go, never wrapped. Wild finds are group wild; small made or lost things are mark.
    moth:{label:'달무늬 나방',group:'bug'}, beetle:{label:'꽃무지',group:'bug'}, ladybug:{label:'무당벌레',group:'bug'},
    firefly:{label:'반딧불이',group:'bug'}, dragonfly:{label:'고추잠자리',group:'bug'},
    clover:{label:'네잎 클로버',group:'wild'}, dandelion:{label:'민들레 홀씨',group:'wild'}, maple:{label:'단풍잎',group:'wild'},
    'frost-leaf':{label:'서리 입은 잎',group:'wild'}, icicle:{label:'고드름',group:'wild'}, 'rain-bead':{label:'빗방울 유리알',group:'wild'},
    feather:{label:'바람 깃털',group:'wild'}, dewweb:{label:'이슬 거미줄',group:'wild'}, 'star-shard':{label:'별똥별 조각',group:'wild'},
    'moon-pebble':{label:'달빛 조약돌',group:'wild'}, 'sea-glass':{label:'초록 유리 조각',group:'wild'},
    honeycomb:{label:'벌집 조각',group:'food'}, 'honey-tea':{label:'꿀 박하차',group:'drink'}, pear:{label:'서양배',group:'food'}, 'sugar-cube':{label:'각설탕',group:'food'},
    bookmark:{label:'단풍 책갈피',group:'mark'}, clothespin:{label:'빨래집게',group:'mark'}, stamp:{label:'낡은 우표',group:'mark'},
    // Keepsakes are never found lying about: one for each kind of weather shared with a neighbour (village-skies.js),
    // one for each pair of best friends helped to make up (village-tiffs.js).
    'sky-button':{label:'눈사람 단추',group:'mark'}, 'sky-leaf':{label:'토란잎 우산',group:'mark'}, 'sky-lamp':{label:'꼬마 등불',group:'mark'},
    'sky-pinwheel':{label:'종이 바람개비',group:'mark'}, 'sky-pillow':{label:'볕 먹은 베개',group:'mark'}, 'sky-card':{label:'구름 그림 카드',group:'mark'},
    'tiff-knot':{label:'자주 리본 매듭',group:'mark'}, 'tiff-vial':{label:'이슬 받은 병',group:'mark'}, 'tiff-slip':{label:'마흔두 쪽 쪽지',group:'mark'},
    'tiff-hat':{label:'모자챙 도장',group:'mark'}, 'tiff-stone':{label:'부두 받침돌',group:'mark'}, 'tiff-cloud':{label:'구름 이름표',group:'mark'}
  };
  const label = kind => W.KkulVillageCraft?.labels?.[kind] || kinds[kind]?.label || kind;
  const group = kind => kinds[kind]?.group || 'thing';
  const actions = {book:['read','look'],flower:['smell','water','look'],food:['eat','look'],drink:['tea','look'],photo:['recall','look']};
  const uses = kind => (actions[group(kind)] || ['show','look']).slice();
  const known = kind => typeof kind === 'string' && (Object.hasOwn(kinds, kind) || !!W.KkulVillageCraft?.labels?.[kind]);
  // One test for every insect: the pocket tab, the verb, wrapping and letting go all ask here.
  const isBug = kind => group(kind) === 'bug';
  const pickVerb = kind => isBug(kind) ? '잡기' : ['berry','mint','melon','pear','clover','strawberry'].includes(kind) ? '따기' :
    group(kind) === 'flower' && kind !== 'petal' ? '꺾기' : '줍기';
  const pickWord = kind => ({'잡기':'잡아','따기':'따','꺾기':'꺾어','줍기':'주워'})[pickVerb(kind)];

  // ---- the records ----------------------------------------------------------------------------------------
  const spots = new Set(['hand', 'pocket', 'home', 'garden', 'with']);
  function restore(saved) {
    const out = [], seen = new Set();
    for (const r of Array.isArray(saved) ? saved : []) {
      if (!r || typeof r.id !== 'string' || !/^t\d+$/.test(r.id) || seen.has(r.id) || !known(r.kind) || !spots.has(r.at)) continue;
      const row = {id:r.id, kind:r.kind, at:r.at, owner:'player'};
      if (r.at === 'home' || r.at === 'garden') {if (!Number.isFinite(r.x) || !Number.isFinite(r.y)) continue; row.x = Math.round(r.x); row.y = Math.round(r.y);}
      if(r.at==='home'&&r.support==='home-tea')row.support=r.support;
      if (r.at === 'with') {const recipient=r.owner&&r.owner!=='player'?r.owner:r.to;
        if (typeof recipient!=='string' || !/^[a-z]{2,8}$/.test(recipient)) continue;
        row.owner=row.to=recipient;if(typeof r.day==='string')row.day=r.day.slice(0,12);
        if(Number.isSafeInteger(r.order)&&r.order>0)row.order=r.order;
      }
      if (r.from && typeof r.from.place === 'string') row.from = {place:r.from.place.slice(0, 24), day:String(r.from.day || '').slice(0, 12)};
      if (r.kind==='print' && typeof r.photoId==='string') row.photoId=r.photoId.slice(0,80);
      if (Array.isArray(r.seen)) row.seen = r.seen.filter(id => typeof id === 'string' && /^[a-z]{2,8}$/.test(id)).slice(0, 12);
      seen.add(r.id); out.push(row);
    }
    // only one thing fits in the hand; a second one found in a damaged save goes to the pocket
    let inHand = false;
    for (const r of out) if (r.at === 'hand') {if (inHand) {r.at = 'pocket'; r.recoveredHand = true;} inHand = true;}
    return out;
  }
  const list = room => Array.isArray(room.things) ? room.things : (room.things = []);
  function fresh(room, kind, at, extra = {}) {
    room.thingSerial=list(room).reduce((n,r)=>Math.max(n,Number(r.id.slice(1))||0),room.thingSerial||0)+1;
    const id='t'+room.thingSerial;
    // The book only opens a page for a kind that has been in the player's hands at least once.
    if (!Array.isArray(room.found)) room.found = [];
    if (!room.found.includes(kind)) room.found.push(kind);
    const row = {id, kind, at, owner:'player', ...extra}; list(room).push(row); return row;
  }
  // The pocket is also the old flat list of kinds (`room.bag`), which older code and the 3D village still push to and
  // take from. After every read and before every write the two are made to agree: the flat list says how many of a
  // kind, the records say which ones.
  function reconcile(room) {
    const things = list(room), bag = Array.isArray(room.bag) ? room.bag : (room.bag = []);
    // A second held record did not yet have a matching entry in the legacy flat bag.
    for (const row of things) if (row.recoveredHand) { bag.push(row.kind); delete row.recoveredHand; }
    const kindsSeen = new Set([...bag, ...things.filter(r => r.at === 'pocket').map(r => r.kind)]);
    for (const kind of kindsSeen) {
      const want = bag.filter(k => k === kind).length, have = things.filter(r => r.at === 'pocket' && r.kind === kind);
      for (let i = have.length; i < want; i++) fresh(room, kind, 'pocket');
      for (let i = 0; i < have.length - want; i++) things.splice(things.indexOf(have[i]), 1);
    }
    return room;
  }
  // ---- the book's rewards ------------------------------------------------------------------------------------
  // Small sets are never saved: a set is complete when every kind is in `room.found`, and it pays once, at the moment
  // the first find that completes it is made. The reward paper is not counted, or the next threshold would come early.
  const sets = [
    ['봄 네 장', ['petal','clover','dandelion','ladybug'], '봄 네 장이 다 모였어요.'],
    ['여름 네 장', ['melon','berry','firefly','honeycomb'], '여름 네 장이 다 모였어요.'],
    ['가을 네 장', ['acorn','maple','pear','dragonfly'], '가을 네 장이 다 모였어요.'],
    ['겨울 네 장', ['snowflower','cocoa','frost-leaf','icicle'], '겨울 네 장이 다 모였어요.'],
    ['밤새 놓고 간 것들', ['moon-pebble','star-shard','dewweb','sea-glass'], '밤새 놓고 간 것들이 다 모였어요.'],
    ['곤충 다섯', ['moth','beetle','ladybug','firefly','dragonfly'], '곤충 다섯이 다 모였어요.'],
    ['하늘 여섯 장', ['sky-button','sky-leaf','sky-lamp','sky-pinwheel','sky-pillow','sky-card'], '하늘 여섯 장이 다 모였어요.'],
    ['화해 여섯 번', ['tiff-knot','tiff-vial','tiff-slip','tiff-hat','tiff-stone','tiff-cloud'], '화해 여섯 번의 기념이 다 모였어요.']
  ];
  const thresholds = [5, 10, 20, 30, 40, 50, 60, 70];
  // What a first find prints, and what it pays. `before` is the found list from before the change; the change has
  // already been made to `room`. Any path that can add a kind (picking, crafting, cooking, trading, unwrapping, a gift)
  // calls this once and then saves. Returns '' when nothing new was found.
  function pages(room, before, total) {
    reconcile(room);
    const had = new Set(before || []), found = Array.isArray(room.found) ? room.found : [];
    const fresh = found.filter(k => !had.has(k) && k !== 'paper');
    if (!fresh.length) return '';
    const count = found.filter(k => k !== 'paper').length, was = count - fresh.length;
    const all = Number.isSafeInteger(total) ? total : Math.max(0, Object.keys(W.KkulPocketGuide?.entries || {}).length - 1);
    const text = ['도감에 새로 적었어요.' + (all ? ' (' + count + ' / ' + all + ')' : '')];
    let papers = 0;
    const crossed = [...thresholds, ...(all ? [all] : [])].filter((t, i, a) => a.indexOf(t) === i && was < t && count >= t).pop();
    if (crossed) {papers++; text.push(crossed === all ? '도감을 다 채워서 포장지 한 장을 받았어요.' : '도감 ' + crossed + '종째라 포장지 한 장을 받았어요.');}
    for (const [, members, line] of sets) {
      if (!members.some(k => fresh.includes(k)) || !members.every(k => found.includes(k))) continue;
      papers++; text.push(line + ' 포장지 한 장을 받았어요.');
    }
    for (let i = 0; i < papers; i++) room.bag.push('paper');
    return text.join(' ');
  }
  const held = room => list(room).find(r => r.at === 'hand') || null;
  const placedAt = (room, area) => list(room).filter(r => r.at === area);
  const keptBy = (room, resident) => list(room).filter(r => r.at === 'with' && r.owner === resident).sort((a,b)=>(a.order||0)-(b.order||0));
  const byId = (room, id) => list(room).find(r => r.id === id) || null;
  // Every move below changes one record (and the flat pocket list with it). The caller saves the room once.
  function pick(room, spawn, day) {
    if (held(room) || !spawn || !known(spawn.kind)) return null;
    return fresh(room, spawn.kind, 'hand', {from:{place:spawn.place || '', day:day || ''},...(spawn.photoId?{photoId:spawn.photoId}:{})});
  }
  function stow(room) {
    const r = held(room); if (!r) return null;
    r.at = 'pocket'; room.bag.push(r.kind); return r;
  }
  function take(room, kind, thingId = null) {
    if (held(room)) return null;
    reconcile(room);
    const i = room.bag.indexOf(kind), r = list(room).find(x => x.at === 'pocket' && x.kind === kind && (!thingId || x.id === thingId));
    if (i < 0 || !r) return null;
    room.bag.splice(i, 1); r.at = 'hand'; return r;
  }
  function put(room, area, x, y,support='') {
    const r = held(room); if (!r || !['home', 'garden'].includes(area)) return null;
    if(support){
      if(area!=='home'||support!=='home-tea'||!['food','drink'].includes(group(r.kind))||placedAt(room,area).some(x=>x.support===support))return null;
      r.support=support;
    }
    r.at = area; r.x = Math.round(x); r.y = Math.round(y); delete r.seen; return r;
  }
  function lift(room, id) {
    if (held(room)) return null;
    const r = list(room).find(x => x.id === id && (x.at === 'home' || x.at === 'garden')); if (!r) return null;
    r.at = 'hand';delete r.support;delete r.x;delete r.y;return r;
  }
  // Exchanges are world facts. Deleting a photo, conversation or scrapbook entry never changes them.
  function restoreExchanges(saved,things) {
    const records=new Map(things.map(r=>[r.id,r])),events=[],seen=new Set();
    function append(e) {
      const r=e&&records.get(e.item);
      if(!r||r.at!=='with'||e.to!==r.owner||seen.has(e.item))return;
      seen.add(e.item);r.order=events.length+1;
      events.push({item:r.id,kind:r.kind,from:'player',to:r.owner,day:typeof e.day==='string'?e.day.slice(0,12):''});
    }
    if(Array.isArray(saved))saved.forEach(append);
    for(const r of things)if(r.at==='with')append({item:r.id,to:r.owner,day:r.day});
    return events;
  }
  function give(room,resident,day,expectedId) {
    const r=held(room);
    if(!r||r.owner!=='player'||!resident||!expectedId||r.id!==expectedId)return null;
    const events=room.exchanges||(room.exchanges=restoreExchanges([],list(room)));
    r.at='with';r.owner=r.to=resident;r.day=day||'';r.order=events.length+1;delete r.seen;
    events.push({item:r.id,kind:r.kind,from:'player',to:resident,day:r.day});
    return r;
  }

  // Made things that were put down used to live in a list of their own (craft.placed). They become ordinary
  // records, each once, and the old list is emptied in the same step; nothing is dropped on the way.
  function adopt(room) {
    const placed = room.craft?.placed;
    if (!Array.isArray(placed) || !placed.length) return 0;
    const keep = [];
    for (const p of placed) {
      if (p && known(p.id) && Number.isFinite(p.x) && Number.isFinite(p.y)) fresh(room, p.id, p.area === 'garden' ? 'garden' : 'home', {x:Math.round(p.x), y:Math.round(p.y)});
      else keep.push(p);
    }
    room.craft.placed = keep;
    return placed.length - keep.length;
  }

  // ---- things growing in a place ---------------------------------------------------------------------------
  // The season's bloom grows in three spots of the garden, each one its own thing with its own id.
  // What was picked today is remembered by that id, so the bloom that was tapped is the one that is gone;
  // it grows back the next day. The beds the player planted are things as well, one per bed.
  const beds = {garden:[[84, 104, ''], [40, 132, '-b'], [150, 137, '-c']]};
  const roundBeds = {garden:['border-west', 'border-east']};
  const plotAt = i => ({x:119 + i % 2 * 26, y:70 + Math.floor(i / 2) * 18});
  // Where a find lies. Filters (all must hold; a row with a filter never shows when that world field is missing):
  //   seasons, slots (morning, afternoon, evening: nothing is ever kept for after bedtime), weather, odds:N (one day in N,
  //   decided by the day and the row alone, so there is nothing to keep up). `or` lists alternatives of the same kinds.
  //   halo marks the rare or gated ones with a pale one pixel edge on the ground.
  const warm = ['봄','여름'], fine = ['봄','여름','가을'], day3 = ['morning','afternoon','evening'];
  const verge = {
    forest:[{id:'find-cap',kind:'cap',x:68,y:162,weather:['비'],slots:day3},{id:'find-oak-acorn',kind:'acorn',x:82,y:144},{id:'find-berry',kind:'berry',x:91,y:145,seasons:['여름','가을','summer','autumn','fall']},
      {id:'find-frost-leaf',kind:'frost-leaf',x:40,y:172,seasons:['겨울'],slots:['morning'],halo:true}],
    shore:[{id:'find-barnacle',kind:'barnacle',x:94,y:170},{id:'find-shell',kind:'shell',x:67,y:188},
      {id:'find-firefly',kind:'firefly',x:138,y:118,seasons:['여름'],slots:['evening'],halo:true},
      {id:'find-moon-pebble',kind:'moon-pebble',x:80,y:172,slots:['morning'],halo:true},
      {id:'find-sea-glass',kind:'sea-glass',x:110,y:168,slots:['morning'],odds:4,halo:true}],
    lake:[{id:'find-book',kind:'book',x:82,y:57},
      {id:'find-dragonfly',kind:'dragonfly',x:60,y:150,seasons:['가을'],slots:['afternoon']},
      {id:'find-feather',kind:'feather',x:150,y:66,weather:['바람'],slots:day3,halo:true}],
    meadow:[{id:'find-clover',kind:'clover',x:70,y:150,seasons:warm,slots:['morning','afternoon'],odds:4,halo:true},
      {id:'find-dandelion',kind:'dandelion',x:110,y:160,seasons:warm,slots:['afternoon']},
      {id:'find-honeycomb',kind:'honeycomb',x:172,y:72}],
    garden:[{id:'find-snail',kind:'tinySnail',x:67,y:100,weather:['비'],slots:day3},{id:'find-ladybug',kind:'ladybug',x:58,y:136,seasons:fine,slots:['morning']},
      {id:'find-dewweb',kind:'dewweb',x:66,y:131,weather:['안개'],slots:['morning'],halo:true}],
    hill:[{id:'find-star-shard',kind:'star-shard',x:60,y:170,slots:['morning'],odds:5,halo:true}],
    cafe:[{id:'find-pear',kind:'pear',x:62,y:196,seasons:['가을'],slots:['afternoon']},
      {id:'find-icicle',kind:'icicle',x:40,y:74,or:[{weather:['눈'],slots:day3},{seasons:['겨울'],slots:['morning']}],halo:true},
      {id:'find-sugar-cube',kind:'sugar-cube',x:62,y:104}],
    square:[{id:'find-maple',kind:'maple',x:92,y:98,seasons:['가을']},{id:'find-stamp',kind:'stamp',x:36,y:58,halo:true}],
    homes:[{id:'find-rain-bead',kind:'rain-bead',x:118,y:226,weather:['비'],slots:day3,halo:true},{id:'find-clothespin',kind:'clothespin',x:150,y:136}]
  };
  // Luck belongs to the day and the row, nothing else: the same on every device, no streak to keep, nothing lost by staying away.
  function lucky(world, id, n) {
    if (typeof world?.dayKey !== 'string') return false;
    let h = 2166136261;
    for (const c of world.dayKey + '|' + id) {h ^= c.charCodeAt(0); h = Math.imul(h, 16777619);}
    return (h >>> 0) % n === 0;
  }
  function allows(row, world, id) {
    if (row.seasons && !row.seasons.includes(world?.season)) return false;
    if (row.slots && !row.slots.includes(world?.slot)) return false;
    if (row.weather && !row.weather.includes(world?.weather)) return false;
    if (row.odds && !lucky(world, id, row.odds)) return false;
    return true;
  }
  const shows = (s, world) => allows(s, world, s.id) && (!s.or || s.or.some(alt => allows(alt, world, s.id)));
  function wild(place, world) {
    const finds = W.KkulVillageCraft?.gathering?.(world) || {}, out = [], here = beds[place];
    for(const s of verge[place]||[]){
      if(!shows(s,world))continue;
      const p=W.KkulIsland?.stand?.(place,s.x,s.y)||s;
      out.push({id:s.id,kind:s.kind,place,x:p.x,y:p.y,extra:true,...(s.halo?{halo:true}:{})});
    }
    if (!here) return out;
    for (const [kind, v] of Object.entries(finds)) {
      if (v.place !== place || v.x !== here[0][0] || v.y !== here[0][1] || !known(kind)) continue;
      for (const [x, y, tail] of here) {
        const at = tail && W.KkulIsland?.passable && !W.KkulIsland.passable(place, x, y) ? W.KkulIsland.stand(place, x, y) : {x, y};
        out.push({id:'find-' + kind + tail, kind, place, x:at.x, y:at.y, extra:!!tail});
      }
      // One more stands at the front of each round bed. It is picked by touching the bed, and it is that bloom which goes.
      for (const id of roundBeds[place] || []) {
        const f = W.KkulIsland?.features?.(place).find(p => p.id === id);
        if (f) out.push({id:'find-' + id, kind, place, bed:id, x:f.x + 2 + Math.round((f.width - 4) * .5), y:f.y + 12 + Math.round((f.height - 14) * .86)});
      }
    }
    return out;
  }
  const draws = (place, world, kind) => wild(place, world).some(s => s.kind === kind);
  // Things as the scene's objects: the extra blooms, the planted beds, what was put down here, what a resident keeps.
  const defaultShelf = {x:150, y:82};
  const framed=new Map();
  let photoRevision=0;
  function forgetFrame(id){
    if(id&&!framed.has(id))return;
    if(id)framed.delete(id);else framed.clear();
    photoRevision++;
  }
  function miniature(r){
    if(!r.photoId||typeof Image!=='function')return null;
    if(framed.has(r.photoId))return framed.get(r.photoId);
    const photo=W.KkulKeepsakes?.photo?.(r.photoId);
    if(!photo?.image){framed.set(r.photoId,null);return null;}
    const img=new Image();framed.set(r.photoId,img);
    img.onload=()=>{if(framed.get(r.photoId)===img)photoRevision++;};
    img.src=photo.image;return img;
  }
  function display(ctx,r,x,y){
    if(r.kind!=='print'){vase(ctx,r.kind,x,y);return;}
    const img=miniature(r);
    rect(ctx,'#735d48',x-6,y-13,14,12);rect(ctx,'#e0c5a0',x-5,y-12,12,10);
    rect(ctx,'#ece9dc',x-4,y-11,10,8);rect(ctx,'#735d48',x-5,y-1,2,2);rect(ctx,'#735d48',x+5,y-1,2,2);
    if(img?.complete&&img.naturalWidth){ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(img,x-4,y-11,10,8);ctx.restore();}
  }
  function objects(place, world, room, gathered) {
    const out = [];
    for (const s of wild(place, world)) if (s.extra && !s.bed && !gathered?.has(s.id))
      out.push({id:s.id, label:label(s.kind), x:s.x, y:s.y, kind:'object', action:'craft', craft:s.kind});
    if (place === 'garden') (room.garden || []).forEach((kind, i) => {
      if (!kind) return; const p = plotAt(i);
      out.push({id:'plot-' + i, label:label(kind), x:p.x, y:p.y, kind:'object', action:'pluck', craft:kind, plot:i});
    });
    if (place === 'home' || place === 'garden') for (const r of placedAt(room, place))
      out.push({id:'thing-' + r.id, label:label(r.kind), x:r.x, y:r.y - 5, approach:r.support==='home-tea'?{x:166,y:98}:place === 'home' ? {x:r.x, y:Math.min(106, r.y + 8)} : undefined,
        kind:'object', action:'thing', craft:r.kind, thing:r.id, uses:uses(r.kind)});
    if (place.startsWith('house:')) {
      const shelf=window.KkulInteriors?.layout(place.slice(6))?.shelf||defaultShelf;
      const kept = keptBy(room, place.slice(6));
      if (kept.length) out.push({id:'kept', label:'선물 놓은 자리', x:shelf.x, y:shelf.y - 8, approach:{x:shelf.x, y:shelf.y + 10}, facing:'up',
        kind:'object', action:'thing', craft:kept.at(-1).kind, kept:kept.map(r => r.id)});
    }
    return out;
  }
  // what the cached picture of a place depends on
  function stamp(place, options = {}) {
    const rows = options.things || [], picked = [...(options.gathered || [])].filter(id => /^find-/.test(id)).sort().join(',');
    if (place === 'home' || place === 'garden') return picked + '|' + rows.filter(r => r.at === place).map(r => r.id + r.kind + r.x + ',' + r.y+(r.photoId?'/'+photoRevision:'')).join('/');
    if (place.startsWith('house:')) return keptBy({things:rows},place.slice(6)).slice(-3).map(r=>r.id+r.kind+(r.photoId?'/'+photoRevision:'')).join('/');
    return picked;
  }

  // ---- pictures -------------------------------------------------------------------------------------------
  // Flowers are seven pixels across with a light face and a shaded lower edge, so one bloom reads on grass,
  // on a floor and beside the player's cheek. Everything else uses the made things' own seven-pixel pictures.
  const blooms = {
    book:[['.ggggg.','gttttgg','gtllltg','gtllltg','gttttgg','gwwwgg.','.ggggg.'],{g:'#526653',t:'#7e9b72',l:'#d4e3bd',w:'#eee2cb'}],
    shell:[['...c...','..cpcc.','.cpcppc','cpcpcpc','cpppccc','.cwwcc.','..cc...'],{c:'#af8270',p:'#e8baac',w:'#f8dfcd'}],
    berry:[['..s.s..','..gssg.','.pprrp.','pprrppr','rprprpr','.rprpr.','..rrr..'],{s:'#49784f',g:'#8ba461',p:'#c66b78',r:'#994959'}],
    print:[['bbbbbbb','bwwwwwb','bwtwtwb','bwtttwb','bgwgggb','bgggggb','bbbbbbb'],{b:'#926c49',w:'#d9e1c8',g:'#8da581',t:'#b5c8d2'}],
    daisy:[['..w.w..', '.wwwww.', 'wwyyyww', '.wyyyw.', 'wsyyysw', '.sswss.', '..s.s..'], {w:'#fbf6e4', s:'#d9cfb4', y:'#e6b24a'}],
    violet:[['.vv.vv.', 'vvvvvvv', 'vvvyvvv', 'svvyvvs', '.svvvs.', '..sss..', '...s...'], {v:'#a48cc6', s:'#7d679f', y:'#f3dc8a'}],
    poppy:[['.rr.rr.', 'rrrrrrr', 'rrkkkrr', 'srrkrrs', 'srrrrrs', '.sssss.', '..sss..'], {r:'#e0806a', s:'#b65f52', k:'#5b4038'}],
    cookie:[['.......', '..ooo..', '.ocooo.', 'ooooooo', 'ooocoso', '.sosss.', '..sss..'], {o:'#d9ad7c', s:'#b78a5f', c:'#8a5d45'}],
    'paw-cookie':[['.......', '..ooo..', '.cocoo.', 'ooooooo', 'oocccso', '.socss.', '..sss..'], {o:'#d9ad7c', s:'#b78a5f', c:'#8a5d45'}],
    snowflower:[['...w...', '.w.w.w.', '..wbw..', 'wwbybww', '..sbs..', '.s.s.s.', '...s...'], {w:'#ffffff', s:'#c3d7dc', b:'#a7c6d1', y:'#f4e7a8'}],
    // Wild finds, in the same flat colours: an outline tone, a body and a light.
    dandelion:[['.w.w.w.', 'w.www.w', '.wwcww.', 'w.www.w', '.w.s.w.', '...s...', '..s.s..'], {w:'#f6f1de', c:'#d6cb9f', s:'#6f9a5a'}],
    firefly:[['.......', '.ww.ww.', 'wwwkwww', '.wkkkw.', '..kkk..', '..kyk..', '..yyy..'], {w:'#d9e6e0', k:'#4a4a30', y:'#e6e266'}],
    ladybug:[['..k.k..', '..kkk..', '.rrkrr.', 'rkrkrkr', 'rrrkrrr', '.rkrkr.', '..rrr..'], {r:'#c9402f', k:'#2c2a2a'}],
    dragonfly:[['b..k..b', 'bbbkbbb', 'bb.k.bb', '...r...', '...r...', '...r...', '...r...'], {b:'#eef7fa', k:'#3a3a3a', r:'#c9402f'}],
    pear:[['...s...', '..slll.', '..ggg..', '.ggygg.', '.gyyygg', '.ggyygg', '..ggg..'], {g:'#a3b445', y:'#d6d96e', s:'#6b4a2e', l:'#5f8a48'}],
    'frost-leaf':[['...w...', '..wgw..', '.wgggw.', 'wgwgwgw', '.wgggw.', '..wgw..', '...s...'], {g:'#5f8a6a', w:'#e8f2f4', s:'#4f6a52'}],
    icicle:[['ttttttt', 'bwbbwbb', 'bwb.bwb', '.b..bw.', '.b..b..', '.b.....', '.......'], {t:'#9a7650', b:'#9cc4dc', w:'#e9f6fb'}],
    'rain-bead':[['..bbb..', '.bwwbb.', 'bwbbbbb', 'bwbhbbb', 'bbbbbbb', '.bbbbb.', '..bbb..'], {b:'#9ec7e0', w:'#ffffff', h:'#6a7fa8'}],
    feather:[['.....ww', '....wcw', '...wcwc', '..wcwc.', '.wcwc..', 'wcwc...', 'kc.....'], {w:'#fffaf0', c:'#ddd0b4', k:'#7a6a50'}],
    dewweb:[['t..w..t', '.t.w.t.', 'w.twt.w', 'wwwdwww', 'w.tdt.w', '.t.w.t.', 't..w..t'], {t:'#8a7a60', w:'#cfdcde', d:'#ffffff'}],
    'moon-pebble':[['..ooo..', '.owwpo.', 'owwppco', 'owppcco', 'oppccco', '.occco.', '..ooo..'], {o:'#4d5a86', p:'#c9d6ea', w:'#fbfdff', c:'#8da0c4'}],
    'sea-glass':[['..ggg..', '.gwggg.', 'gggwggg', 'gwggggg', 'gggggdg', '.gggdg.', '..ggg..'], {g:'#7fbf9a', w:'#e4f6ec', d:'#4f8f6c'}],
    // A little cube seen from above and the front: a bright top, a pale face, a shaded side, and a soft outline so it
    // does not turn into a blank square on the pale paving of the terrace.
    'sugar-cube':[['..ooooo', '.otttoo', 'oooooso', 'owwwoso', 'owwwoso', 'owwwoo.', 'ooooo..'], {o:'#a3957c', t:'#ffffff', w:'#f7f1e3', s:'#d5cab2'}],
    // keepsakes of a shared day and of a mended falling-out: seen in the hand and on a shelf
    'sky-button':[['..ooo..', '.olllo.', 'olklkmo', 'olllmmo', 'olmmmmo', '.ommmo.', '..ooo..'], {o:'#2f3340', l:'#8e97ab', m:'#6b7489', k:'#2f3340'}],
    'sky-leaf':[['.gg.gg.', 'ghggggm', 'gghgmgm', 'ggggmmm', '.ggmmm.', '..gmm..', '...t...'], {g:'#6ea562', h:'#c4e09a', m:'#4a8052', t:'#2f5a3c'}],
    'sky-lamp':[['..bbb..', '.b...b.', '.bbbbb.', '.bywab.', '.byyab.', '.bbbbb.', '..bbb..'], {b:'#7a5a3a', y:'#ffe896', w:'#fff9e6', a:'#ebb44d'}],
    'sky-pinwheel':[['.pp..s.', '..p.ss.', '...k...', '.yy.g..', '.y..gg.', '...d...', '...d...'], {p:'#f1929b', s:'#7cbac4', y:'#f2c94c', g:'#78a665', k:'#593f3e', d:'#8c5543'}],
    'sky-pillow':[['.......', '.wwwww.', 'wwywyws', 'wwwwwws', 'wywywss', '.wssss.', '.......'], {w:'#fbf0d0', y:'#ebb44d', s:'#d8bf8a'}],
    'sky-card':[['ccccccc', 'cbbbbbc', 'cbwwbbc', 'cwwwwbc', 'cbbbbbc', 'ccddccs', 'sssssss'], {c:'#fbf6e8', b:'#7cbac4', w:'#ffffff', d:'#8c5543', s:'#d9cdb4'}],
    'tiff-knot':[['vv...vv', 'vvv.vvv', 'vdvyvdv', '.vyayv.', 'vdvyvdv', '.vd.dv.', '.d...d.'], {v:'#a488c8', d:'#5e4480', y:'#ffe896', a:'#ebb44d'}],
    'tiff-vial':[['..cc...', '..cc...', '.gggg..', '.g..g..', 'gbbbbg.', 'gbwbbg.', '.gggg..'], {c:'#bd7852', g:'#a9d3de', w:'#ffffff', b:'#7cbac4'}],
    'tiff-slip':[['.ppppp.', '.pkpkp.', '.pkkkp.', '.pppkp.', '.ppppp.', '.pdddp.', '.sssss.'], {p:'#fbf6e8', k:'#593f3e', d:'#b9a58a', s:'#d9cdb4'}],
    'tiff-hat':[['..www..', '..wdw..', '..wdw..', '.wwwww.', '.wdddw.', 'rrrrrrr', '.r...r.'], {w:'#dcae70', d:'#8a5a36', r:'#593f3e'}],
    'tiff-stone':[['...w...', '..www..', '.wwwww.', '.sssss.', 'sllllss', 'slllsss', '.sssss.'], {w:'#fff9e6', s:'#8a8880', l:'#c9c6b8'}],
    'tiff-cloud':[['.ww.w..', 'wwwwww.', 'wwwwwww', '.sssss.', '...d...', '..ppp..', '..pkp..'], {w:'#ffffff', s:'#c9dbe6', d:'#8c5543', p:'#fbf6e8', k:'#8c5543'}]
  };
  function drawItem(ctx, kind, x, y) {
    if(W.KkulOrchard?.sprite(ctx,kind,x-1,y-1,10))return;
    const b = blooms[kind];
    if (!b) {W.KkulVillageCraft?.drawItem(ctx, kind, x, y); return;}
    ctx.save(); ctx.imageSmoothingEnabled = false;
    b[0].forEach((row, j) => [...row].forEach((v, i) => {if (v !== '.') {ctx.fillStyle = b[1][v]; ctx.fillRect(x + i, y + j, 1, 1);}}));
    ctx.restore();
  }
  const pictured = kind => !!blooms[kind];
  // A rare or gated find carries a one pixel pale edge, flat and on the pixel grid, so it can be seen on grass and at dusk.
  function halo(ctx, kind, x, y) {
    const rows = blooms[kind]?.[0] || W.KkulVillageCraft?.shape?.(kind);
    if (!rows) return;
    const on = (i, j) => rows[j]?.[i] !== undefined && rows[j][i] !== '.';
    ctx.save(); ctx.fillStyle = '#f4f0cf';
    for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= 7; i++)
      if (!on(i, j) && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) ctx.fillRect(x + i, y + j, 1, 1);
    ctx.restore();
  }
  const rect = (ctx, c, x, y, w = 1, h = 1) => {ctx.fillStyle = c; ctx.fillRect(x, y, w, h);};
  const stem = (ctx, x, top, bottom) => {rect(ctx, '#4f7d57', x, top, 1, bottom - top + 1); rect(ctx, '#79a86c', x + 1, bottom - 2, 2, 1); rect(ctx, '#79a86c', x - 2, bottom - 1, 2, 1);};
  function bloom(ctx, kind, x, y) {
    if (group(kind) === 'flower') {stem(ctx, x, y - 4, y); drawItem(ctx, kind, x - 3, y - 11);}
    else drawItem(ctx, kind, x - 3, y - 5);
  }
  const stub = (ctx, x, y) => {rect(ctx, '#4f7d57', x, y - 2, 1, 3); rect(ctx, '#79a86c', x + 1, y - 1, 2, 1); rect(ctx, '#79a86c', x - 2, y, 2, 1); rect(ctx, '#d7e2b9', x, y - 3, 1, 1);};
  // A small clay pot with the flower standing well above it; other things lie on a little cloth.
  function vase(ctx, kind, x, y) {
    if (group(kind) === 'flower') {
      rect(ctx, '#6c715c52', x - 5, y, 11, 2);
      rect(ctx, '#7a5642', x - 4, y - 7, 9, 2); rect(ctx, '#d59a78', x - 4, y - 7, 9, 1);
      rect(ctx, '#7a5642', x - 3, y - 5, 7, 6); rect(ctx, '#c9906e', x - 3, y - 5, 6, 5); rect(ctx, '#e6b596', x - 2, y - 5, 1, 4);
      rect(ctx, '#4f7d57', x, y - 13, 1, 6); rect(ctx, '#79a86c', x + 1, y - 10, 2, 1); rect(ctx, '#79a86c', x - 2, y - 9, 2, 1);
      drawItem(ctx, kind, x - 3, y - 20);
    } else {
      rect(ctx, '#6c715c52', x - 5, y, 11, 2); rect(ctx, '#e9dcc0', x - 5, y - 1, 11, 2); rect(ctx, '#c9b894', x - 5, y, 11, 1);
      drawItem(ctx, kind, x - 3, y - 8);
    }
  }
  function props(place, world, options = {}) {
    const rows = [], things = options.things || [];
    for (const s of wild(place, world)) {
      const gone = options.gathered?.has(s.id);
      if(group(s.kind)==='flower')rows.push({x:s.x-4,y:s.y-12,width:9,height:14,depth:s.y+2,paint:ctx=>gone?stub(ctx,s.x,s.y):bloom(ctx,s.kind,s.x,s.y)});
      else if(!gone)rows.push({x:s.x-5,y:s.y-8,width:11,height:10,depth:s.y+1,paint:ctx=>{
        rect(ctx,'#46523c43',s.x-4,s.y,9,2);if(s.halo)halo(ctx,s.kind,s.x-3,s.y-6);drawItem(ctx,s.kind,s.x-3,s.y-6);
      }});
    }
    if (place === 'home' || place === 'garden') for (const r of things.filter(t => t.at === place))
      rows.push({x:r.x - 7, y:r.y - 21, width:16, height:24, depth:r.y + 1, paint:ctx => display(ctx,r,r.x,r.y)});
    if (place.startsWith('house:')) {
      const shelf=window.KkulInteriors?.layout(place.slice(6))?.shelf||defaultShelf;
      const kept = keptBy({things},place.slice(6)).slice(-3);
      if (kept.length) rows.push({x:shelf.x - 19, y:shelf.y - 25, width:38, height:33, depth:shelf.y + 2, paint:ctx => {
        rect(ctx, '#6c715c52', shelf.x - 16, shelf.y + 5, 32, 2);
        rect(ctx, '#6b4a3a', shelf.x - 18, shelf.y - 2, 36, 3); rect(ctx, '#b58a64', shelf.x - 17, shelf.y - 3, 34, 2); rect(ctx, '#d2aa80', shelf.x - 17, shelf.y - 3, 34, 1);
        rect(ctx, '#6b4a3a', shelf.x - 15, shelf.y + 1, 2, 5); rect(ctx, '#6b4a3a', shelf.x + 13, shelf.y + 1, 2, 5);
        kept.forEach((r, i) => display(ctx,r,shelf.x - 11 + i * 11,shelf.y - 3));
      }});
    }
    return rows;
  }
  // A bloom that can be picked catches the light for a moment, one bloom at a time, a few seconds apart.
  // Nothing else on the screen moves for it, and at night or with reduced motion it stays still.
  function glint(ctx, place, world, options = {}) {
    const frame = options.environmentFrame;
    if (!Number.isFinite(frame) || frame <= 0 || world?.quiet || options.wanderSeconds === null) return;
    wild(place, world).forEach((s, i) => {
      if (options.gathered?.has(s.id)) return;
      const t = (frame + i * 9) % 41, x = s.x + 4, y = s.y - 11;
      if (t === 0 || t === 3) rect(ctx, '#fffdf2', x, y);
      else if (t === 1 || t === 2) {rect(ctx, '#fffdf2', x - 1, y, 3, 1); rect(ctx, '#fffdf2', x, y - 1, 1, 3);}
    });
  }
  // In the player's paw, held up beside the cheek so it shows while walking.
  function drawHeld(ctx, kind, x, y, direction) {
    const hand = x + (direction < 0 ? -13 : 10);
    if (group(kind) === 'flower') {
      rect(ctx, '#4f7d57', hand + 1, y - 19, 1, 7); rect(ctx, '#79a86c', hand + (direction < 0 ? -1 : 2), y - 16, 2, 1);
      drawItem(ctx, kind, hand - 2, y - 26);
    } else drawItem(ctx, kind, hand - 2, y - 21);
    rect(ctx, '#8a7666', hand, y - 13, 4, 3); rect(ctx, '#efcfac', hand, y - 13, 3, 2);
  }

  // ---- what a resident makes of a thing -----------------------------------------------------------------------
  // Each resident has its own words for a flower shown, a flower received, a flower seen in the player's room and the
  // one it keeps at home. Other kinds fall to the resident's own noticing lines (KkulSocial.notice) or a short plain line.
  const flowerLines = {
    mugi:['꽃잎 끝이 내 잎보다 얇다. 흙냄새가 아직 묻어 있네.', '나 줘도 돼? 선반에 올려 둘게. 화분들이 샘낼지도 몰라.', '저 꽃, 물은 줬어? 잎이 생생하네.', '네가 준 꽃이야. 이 집에서 제일 키가 커.'],
    bami:['…예쁘다. 종이 사이에 끼우면 얇아질 텐데, 그대로가 더 좋겠다.', '…고마워. 선반에 올려 둘게. 볼 때마다 귀가 쫑긋할 것 같아.', '…꽃이 있네. 방이 조용히 환해졌어.', '네가 준 꽃. 편지 쓰다가 한 번씩 봐.'],
    nabi:['오, 꽃. 앞발로 건드리면 안 되겠지. 냄새만 맡을게.', '내 거야? 선반에 올려 둘게. 쿠키 냄새랑 섞이겠다.', '오, 꽃 꽂아 놨네. 향 좋다.', '네가 준 꽃, 아직 멀쩡해. 내가 안 건드렸거든. 대단하지.'],
    dori:['꽃이다! 종이배 돛대에 꽂으면 깃발 같겠다!', '와, 고마워! 선반 위에 올려 둘게. 제일 잘 보이는 데!', '꽃이다! 방에 깃발 단 것 같아!', '네가 준 꽃이야! 매일 방향을 조금씩 돌려 놔. 골고루 보라고.'],
    tori:['꽃받침이 모자 같네. 얘는 모자를 거꾸로 썼어.', '꽃 한 송이만 꽂아도 자리가 꽉 차네. 고마워.', '이쪽에서 보니까 꽃잎이 더 동그래.', '네가 준 꽃. 이 집에서 유일하게 모자를 안 쓴 것.'],
    nunu:['보고 있으니까 졸리다아. 하얀 게 구름 조각 같아.', '고마워어. 선반에 둘게. 누워서도 보이게.', '꽃 옆에 누우면 잠이 잘 오겠다아.', '네가 준 꽃이야아. 눈 뜨면 제일 먼저 보여.'],
    bibi:['물에 띄우면 뜨겠다. 예쁘네.', '고마워. 선반에 둘게.', '꽃 뒀구나. 좋네.', '네가 준 꽃. 선반에 잘 있어.'],
    dot:['꽃잎에 이슬이 한 방울 남았어. 병에 담으면 작은 창문 같겠다.', '고마워. 선반에서 빛 드는 쪽에 둘게.', '꽃병에 창문이 비쳐. 작은 방이 하나 더 있어.', '네가 준 꽃이야. 화분 그림자가 벽에 한 송이 더 그려 놨어.'],
    podo:['책갈피로 눌러도 되겠지만, 지금 모양이 한 쪽짜리 시 같아.', '고마워. 선반에 올려 둘게. 읽다가 눈 쉬는 자리야.', '꽃이 있으니 책 읽기 좋은 방이 됐네.', '네가 준 꽃. 한 장 넘길 때마다 한 번씩 봐.'],
    sori:['향이 천천히 와. 차 옆에 두면 좋겠다.', '고마워… 선반에 둘게. 천천히 오래 볼게.', '꽃 향이 차보다 먼저 왔어.', '네가 준 꽃이야. 내 걸음으로도 금방 닿는 데 뒀어.'],
    miyu:['색은 무난한데 향이 좋네. 그럼 됐어. 어디서 꺾었어?', '나 주는 거야? …향 좋은 건 머리맡에 둬. 거기 둘게.', '꽃병 자리 좋다. 창 쪽으로 반 뼘만 돌리면 더 좋고.', '네가 준 꽃이야. 머리맡에 뒀어. 자기 전에 한 번 맡아.'],
    jadu:['꽃잎 끝이 살짝 말린 게 예쁘다. 꽃관에 꽂으면 이게 제일 앞이야.', '나 주는 거야? 고마워. 내일 꽃관 한가운데에 꽂을게.', '꽃 하나로 방이 환해졌네. 옆에 리본 하나 묶어 볼까?', '네가 준 꽃, 말려서 꽃관에 엮었어. 오래 갈 거야.']
  };
  const plain = {
    mugi:['이거 어디서 났어? 잎으로 한번 만져 봐도 돼?', '고마워. 선반에 둘게.'], bami:['…처음 보는 거다. 조심히 볼게.', '…고마워. 잘 둘게.'],
    nabi:['오, 뭐야 이거. 앞발 대 봐도 돼?', '내 거야? 좋았어.'], dori:['와, 이게 뭐야! 손수건에 올려 봐도 돼?', '고마워! 잘 보이는 데 둘게!'],
    tori:['흠. 일단 모자랑 크기부터 비교해 봐야겠어.', '접수. 좋은 자리에 놓겠어.'], nunu:['으응, 뭐야아. 가까이서 볼래.', '고마워어. 선반에 둘게.'],
    bibi:['어디서 났어? 좋네.', '고마워. 둘게.'], dot:['빛에 비춰 봐도 돼? 안쪽이 궁금해.', '고마워. 선반에 둘게.'],
    podo:['이건 어느 쪽에 적어 둘까. 자세히 볼게.', '고마워. 선반에 올려 둘게.'], sori:['천천히 볼게. 어디서 왔을까.', '고마워… 오래 볼게.'],
    miyu:['모양은 괜찮다. 색은 좀 더 봐야겠어. 어디서 났어?', '고마워. 이건 선반 말고 상자에 넣을래. 아끼는 건 거기 둬.'],
    jadu:['우와, 이거 어디서 났어? 리본 하나 묶으면 더 예쁘겠다.', '고마워. 창가에 두고 리본으로 살짝 꾸며 둘게.']
  };
  const HOW = {show:0, give:1, home:2, kept:3};
  // The new finds each have one resident who is fond of them: [shown, given, seen at the player's home, kept on their own shelf].
  const treasured = {
    clover:{miyu:['네잎이네. 세 번 세어 봤어. 진짜 네 장이야.', '나 주는 거야? 알아, 행운 같은 거 안 믿어. 그래도 받을게.', '네잎 클로버 뒀네. 창 쪽에서 더 잘 보이겠어.', '네가 준 네잎 클로버야. 머리맡 상자에 넣어 뒀어.']},
    'moon-pebble':{miyu:['색은 괜찮네. 안쪽이 조금 하얗다. 어디서 났어?', '알아, 아끼라고 주는 거지. 그래도 이건 상자 맨 위에 둘게.', '달빛 조약돌이네. 자리 좋다. 반 뼘만 창 쪽으로.', '네가 준 달빛 조약돌이야. 아침마다 한 번 만져 봐.']},
    dandelion:{jadu:['크림색 솜털이 동그랗네. 꽃관에 꽂으면 날아가려나?', '나 주는 거야? 고마워. 날아가기 전에 바람 없는 데 둘게.', '민들레 홀씨네. 크림색이 방을 살짝 밝혀 주네.', '네가 준 민들레 홀씨, 유리병에 세워 뒀어. 아직 동그래.']},
    feather:{jadu:['크림빛 깃털이다. 끝이 살짝 휘었네. 리본 하나 묶어 볼까?', '고마워. 꽃관 옆에 꽂아 둘게. 바람 부는 날에도 안 잃어버리게.', '깃털 놓였네. 아이보리색이라 창가랑 잘 맞아.', '네가 준 바람 깃털, 꽃관 가장자리에 엮어 뒀어.']},
    firefly:{nunu:['으응, 깜빡깜빡하네. 보고 있으니까 눈이 감겨.', '나 주는 거야? 손바닥에 올려 두고 볼게.', '반딧불이다아. 방이 조금 깜빡이는 것 같아.', '네가 준 반딧불이야. 날아가기 전에 한 번 더 봤어.']},
    'sugar-cube':{nunu:['으응, 하얀 네모네. 구름 한 조각이 굳은 것 같아.', '고마워. 베개 옆에 두고 이름 붙여 줄래.', '각설탕이다. 작은 구름이 방에 앉았네.', '네가 준 각설탕이야아. 볕 드는 자리에 뒀어.']},
    ladybug:{mugi:['어, 점이 일곱 개네. 아니다, 여섯인가. 헤헤.', '고마워. 잎 위에 올려 둘게. 에고, 도망가려나.', '어, 무당벌레네. 화분 잎이랑 잘 어울려.', '네가 준 무당벌레야. 화분 잎 옆에서 한참 보다가 보내 줬어.']},
    'frost-leaf':{mugi:['어, 잎 가장자리에 서리가 붙었네. 레이스 같아.', '고마워. 녹기 전에 선반에 올릴게. 에고, 벌써 줄었네.', '서리 입은 잎이네. 잎맥이 하얗게 도드라져 보여.', '네가 준 서리 입은 잎이야. 가장자리가 하얗던 게 기억나.']},
    maple:{bami:['…단풍잎이다. 손바닥보다 작은데 환해.', '…고마워. 편지 사이에 끼워 둘게.', '…방에 단풍이 들었네.', '…네가 준 단풍잎. 편지 쓸 때 곁에 둬.']},
    stamp:{bami:['…우표다. 소인이 반만 찍혔네.', '…고마워. 편지에 붙이긴 아까워.', '…우표가 놓여 있네. 모서리가 귀여워.', '…네가 준 우표야. 서랍 맨 앞에 뒀어.']},
    honeycomb:{nabi:['벌집 조각이네. 쿠키에 넣으면 달 텐데, 접수.', '내 거야? 반죽 옆에 둘게. 장부엔 꿀 한 칸 추가.', '벌집 조각 놓였네. 꿀 냄새 알고 있음.', '네가 준 벌집 조각. 쿠키 선반 옆에 뒀어. 안 먹었어.']},
    icicle:{nabi:['오, 고드름. 앞발 시려 보이는데, 접수.', '내 거야? 녹기 전에 접시에 올려 둘게.', '고드름 놓여 있네. 방이 조금 시원해 보여.', '네가 준 고드름. 이미 짧아졌어. 알고 있음.']},
    dragonfly:{dori:['와, 고추잠자리다! 날개가 종이배 돛 같아!', '고마워! 손수건 위에 올려 놓고 볼게!', '에이, 고추잠자리네! 방에 가을이 왔다!', '네가 준 고추잠자리야! 손수건 옆에서 한참 보다가 보내 줬어.']},
    clothespin:{dori:['응응, 빨래집게네. 손수건 널기 딱 좋겠다!', '고마워! 종이배 돛 붙잡는 데 쓸래!', '빨래집게다! 방에 손수건 걸고 싶어졌어.', '네가 준 빨래집게야. 손수건을 꼭 물고 있어.']},
    pear:{tori:['흠, 서양배네. 모자랑 크기부터 재 봐야겠어.', '알고 있었어, 이게 맛있다는 거. 진짜야. 일단 모자 옆에 둘게.', '어이쿠, 서양배다. 모자 옆에 놓으면 한 쌍이겠어.', '네가 준 서양배야. 모자 곁에 두고 있어. 아직 안 먹었어.']},
    bookmark:{podo:['책갈피네. 단풍이 한 쪽을 대신 읽고 있어.', '고마워. 읽던 쪽에 끼워 둘게.', '책갈피가 있으니 책 읽기 좋은 방이네.', '네가 준 단풍 책갈피야. 지금 읽는 책에 끼웠어.']},
    'star-shard':{podo:['별똥별 조각이라. 한 쪽짜리 시처럼 생겼네.', '고마워. 선반에 올려 둘게. 책 옆이 어울려.', '별똥별 조각이네. 책장 옆이 어울리겠어.', '네가 준 별똥별 조각. 읽다가 한 번씩 봐.']},
    'rain-bead':{dot:['빗방울 유리알 안에 골목이 거꾸로 비쳐. 한 번 봐.', '고마워. 빛 드는 쪽에 둘게. 안쪽 골목이 환해질 거야.', '유리알에 이 방이 작게 들어 있네.', '네가 준 빗방울 유리알이야. 창문이 안에 비쳐.']},
    dewweb:{dot:['…이슬이 점점이 맺혔네. 한 방울씩 다른 풍경이 보여.', '고마워. 빛 닿는 데 둘게. 부서지지 않게.', '이슬 거미줄이 걸려 있네. 창가 빛이 비쳐.', '네가 준 이슬 거미줄이야. 아침 빛에 한 줄씩 반짝여.']},
    'sea-glass':{bibi:['초록 유리 조각이네. 모서리는 다 닳았어.', '…고마워. 닦아서 돌 옆에 둘게.', '유리 조각 놓였네. 괜찮은 자리야.', '네가 준 초록 유리 조각. 돌 옆에서 반짝여.']},
    'honey-tea':{sori:['응… 꿀 박하차네. 식을 때까지 기다려 볼게.', '응… 고마워. 식을 때까지 곁에 둘게.', '꿀 박하차 향이 방에 천천히 와.', '네가 준 꿀 박하차야. 잔이 식는 동안 바라봐.']}
  };
  // For the new groups, every resident has two lines of their own (shown, given) instead of the two-line plain set.
  const groupLines = {
    bug:{
      mugi:['어, 살아 있네. 잎 위로 올려 줄까? 헤헤.', '고마워. 잎 위에 올려 둘게. 에고, 도망가려나.'], bami:['…작다. 숨소리도 조심해야겠어.', '…고마워. 조심히 볼게.'],
      nabi:['오, 벌레다. 앞발 대 보고 싶은데 참았어.', '내 거야? 잡았으니 접수. 놓아주는 건 나중에.'], dori:['와, 날아다니는 거다! 손수건에 올려도 돼?', '고마워! 잘 보이는 데 앉혀 둘게!'],
      tori:['흠, 작은 손님이네. 모자 위에 앉으면 알려 줘.', '어이쿠, 곤충이네. 알고 있었어. 진짜야. 모자에 앉히진 마.'], nunu:['으응, 꼼지락거리네. 보고 있으면 졸려.', '고마워어. 손바닥에 올려 두고 볼게.'],
      bibi:['…움직이네. 돌 위에 앉히면 되나.', '고마워. 조심히 둘게.'], dot:['날개에 비친 빛이 달라. 한 번 더 봐도 돼?', '고마워. 빛 드는 쪽에서 볼게.'],
      podo:['이건 어느 책에 끼워야 하나. 일단 볼게.', '고마워. 놓아주기 전에 한참 볼게.'], sori:['응… 느리게 움직이네. 나랑 비슷해.', '고마워. 차 식는 동안 보고 있을게.'],
      miyu:['날개 색은 괜찮네. 어디서 잡았어?', '고마워. 알아, 오래 못 두는 거. 잠깐 볼게.'], jadu:['우와, 날개 색 예쁘다. 꽃 옆에 앉히면 더 예쁘겠어.', '고마워. 창가 꽃 옆에 앉혀 둘게.']
    },
    wild:{
      mugi:['어, 이건 밖에서 막 가져온 냄새네. 헤헤.', '고마워. 선반에 잎이랑 같이 둘게.'], bami:['…바깥 냄새가 난다. 조용히 볼게.', '…고마워. 책상 모서리에 둘게.'],
      nabi:['오, 주워 왔네. 앞발로 굴려 보고 싶어.', '내 거야? 접수. 선반 한쪽 비워 둘게.'], dori:['와, 어디서 났어! 종이배에 실으면 멋지겠다!', '고마워! 배 옆에 나란히 둘게!'],
      tori:['흠, 자연산이네. 모자 색이랑 맞춰 봐야겠어.', '음, 이 정도면 내 수집품 중 상급이야. 고마워.'], nunu:['바람 냄새가 나. 가까이서 볼래.', '고마워. 베개 옆에 두고 볼게.'],
      bibi:['…주운 거네. 어디서 났어.', '고마워. 돌 옆에 둘게.'], dot:['빛에 대 보면 다르게 보이려나. 비춰 봐도 돼?', '고마워. 창가에 두고 비친 걸 볼게.'],
      podo:['어디서 주웠는지 적어 두고 싶네. 자세히 볼게.', '고마워. 책 옆에 두고 볼게.'], sori:['응… 바깥에서 온 것 같아. 오래 볼게.', '고마워. 차 옆에 둘게.'],
      miyu:['모양은 괜찮네. 어디서 주웠어?', '알아, 아끼라는 거지. 상자 안쪽에 둘게.'], jadu:['우와, 어디서 주웠어? 꽃관에 달아 볼까?', '고마워. 내일 꽃관 옆에 놓아 볼게.']
    },
    mark:{
      mugi:['어, 사람이 쓰던 거네. 잎 사이에 끼워 볼까, 에고.', '고마워. 화분 옆에 둘게.'], bami:['…쓰던 흔적이 있다. 조용히 볼게.', '…고마워. 편지 옆에 둘게.'],
      nabi:['오, 쓸모 있어 보이는데. 쿠키 장부에 끼워도 돼?', '내 거야? 접수. 장부 옆에 둘게.'], dori:['와, 이거 어디에 쓰는 거야? 종이배 만들 때 쓸래!', '고마워! 손수건 옆에 둘게!'],
      tori:['흠, 모자 장식으로 쓸 수 있나. 재 봐야겠어.', '음, 이건 모자 옆에 두면 근사하겠어. 고마워.'], nunu:['작고 가볍네. 베개 밑에 끼우고 싶어어.', '고마워. 가까이 두고 볼게.'],
      bibi:['…쓸 만하네. 어디서 났어.', '고마워. 선착장 옆에 둘게.'], dot:['이거, 누가 두고 간 걸까. 비친 모양이 궁금해.', '고마워. 빛 드는 쪽에 둘게.'],
      podo:['쓰던 사람의 쪽수가 궁금해지네. 자세히 볼게.', '고마워. 책상 위에 올려 둘게.'], sori:['응… 누가 쓰던 걸까. 가만히 볼게.', '고마워. 찻잔 옆에 둘게.'],
      miyu:['모양은 괜찮네. 쓴 흔적은 좀 있다. 어디서 났어?', '알아, 주고 싶었던 거지. 상자에 넣어 둘게.'], jadu:['우와, 작은 소품이네. 리본 하나 묶으면 더 예쁘겠다.', '고마워. 포장할 때 곁들여 써 볼게.']
    }
  };
  // Miyu ties on a ribbon she was given, from the morning after (the day it came she only says she will).
  const ribbonLines = {jadu:['이 리본 결이 보들보들하다. 꽃관에 묶어도 예쁘겠어.', '고마워. 꽃관 엮을 때 쓸게. 어디에 맬지 고르는 것도 재밌겠다.', '리본 묶어 놨네. 끝을 둘로 갈라 두면 더 나풀거려.', '네가 준 리본, 제일 좋은 꽃관 엮을 때 쓰려고 아껴 뒀어.'],
    miyu:['색은 괜찮아. 매듭은 내가 다시 할래. 어디서 났어?', '…이 색, 생각 못 했는데 괜찮다. 내일 아침에 매고 나올게.',
    '리본 하나 걸어 뒀네. 끝을 조금만 더 길게 남겨 봐.', '네가 준 리본이야. 오늘 맨 게 그거야. 알아봤어?']};
  function worn(room, resident, today) {
    const r = keptBy(room, resident).filter(x => /^ribbon-(rose|sky|cream)$/.test(x.kind) && (!today || !x.day || x.day < today)).pop();
    return r ? r.kind.slice(7) : '';
  }
  const photoVoice={
    mugi:'우리 사진이다! 내 잎까지 쏙 들어갔네. 화분 옆에 둘래.',
    bami:'…이거, 우리 둘 나온 거지? 편지 쓸 때 보이는 데 둘게.',
    nabi:'잠깐, 나 이때 웃었나? ㅋㅋ 이건 내 방에 걸어야 돼.',
    dori:'우리 같이 찍은 거잖아! 나 이거 들고 한 바퀴 돌아도 돼?',
    tori:'같이 찍은 사진이네. 이상하다, 자꾸 네 쪽부터 보게 돼.',
    nunu:'우리 사진이다아. 졸릴 때도 잘 보이게 가까이 둘래.',
    bibi:'우리네. …좋다. 액자까지 딱이야.',
    dot:'어, 우리 둘 다 들어왔네! 다음엔 내가 찍어 줄래.',
    podo:'우리 사진이네. 그날 얘기 한 장을 통째로 받은 것 같아.',
    sori:'우리 같이 찍은 거구나. 차 식는 동안 가만히 들여다봐야지.',
    miyu:'…우리 사진, 꽤 잘 나왔잖아. 나 이걸로 할래.',
    jadu:'이거 우리 사진이지? 액자 귀퉁이에 꽃잎 하나 달까?'
  };
  function reaction(resident, kind, how, thing) {
    const line=W.KkulOrchard?.response(resident,kind,how);
    if(line)return {text:line,gesture:'happy'};
    if(kind==='tinySnail')return {text:how==='kept'?'이 잎사귀 뒷면, 조그만 길 보이지?':'앗, 더듬이가 나한테 인사했어.',gesture:'look'};
    if(kind==='print'){
      const shot=W.KkulKeepsakes?.sharedMoment?.(thing?.photoId,resident);
      if(shot?.kind==='photo'&&shot.image){
        if(how==='give')return {text:photoVoice[resident]||'우리 사진이네! 잘 간직할게.',gesture:'happy'};
        const place=W.KkulWorld?.places?.[shot.place];
        if(how==='kept')return {text:(place?place+'에서 ':'')+'같이 찍은 사진, 여기 두니까 잘 보이지?',gesture:'happy'};
        if(how==='show')return {text:'어, 우리 같이 찍은 사진이다!',gesture:'happy'};
      }
      if(how==='give')return {text:'액자 고마워. 선반 한쪽에 자리를 내야겠다.',gesture:'happy'};
    }
    if(how==='give'&&kind==='pebble')return {text:resident==='tori'?'만져 봐, 동글동글해. 모자 옆에 두면 한 쌍이겠다.':
      resident==='bibi'?'물결이 그대로 남았네. 이거, 내가 아끼는 돌 옆에 둘게.':'돌에 물결이 있네. 손에 쥐니까 매끈해.',gesture:'happy'};
    if(how==='give'&&kind==='acorn'&&resident==='tori')return {text:'이만한 건 처음이야. 내 모자 옆에 딱 맞겠어.',gesture:'happy'};
    const i = HOW[how] ?? 0, name = label(kind);
    // A keepsake of a day spent together was not found lying about: whoever was there remembers the day, and the
    // others ask after it instead of asking whose it was.
    if ((how === 'show' || how === 'give') && /^(sky|tiff)-/.test(kind)) {
      const was = how === 'show' && (W.KkulSkies?.recall?.(resident, kind) || W.KkulTiffs?.recall?.(resident, kind));
      if (was) return {text:was, gesture:'happy'};
      const told = W.KkulBonds?.memento?.(resident, how);
      if (told) return {text:told, gesture:how === 'give' ? 'happy' : 'ponder'};
    }
    const own = treasured[kind]?.[resident];
    if (own) return {text:own[i], gesture:i === 1 ? 'happy' : 'ponder'};
    if (group(kind) === 'ribbon' && ribbonLines[resident]) return {text:ribbonLines[resident][i], gesture:i === 1 ? 'happy' : 'ponder'};
    if (group(kind) === 'flower' && flowerLines[resident]) return {text:flowerLines[resident][i], gesture:i === 1 ? 'happy' : 'ponder'};
    if (how === 'show' || how === 'home') {
      const seen = W.KkulSocial?.notice?.(resident, {id:kind, label:name}, {quiet:false, distress:false});
      if (seen?.text) return seen;
    }
    // A live bug is let go, so a later line must not say it is still here.
    if (how === 'kept' && isBug(kind)) return {text:'네가 준 ' + name + (hasFinal(name) ? '이야.' : '야.') + ' 날아가기 전에 한 번 더 봤어.', gesture:'ponder'};
    if (how === 'kept') return {text:'네가 준 ' + name + (hasFinal(name) ? '이야.' : '야.') + ' 잘 두고 있어.', gesture:'ponder'};
    if (how === 'home') return {text:name + (hasFinal(name) ? '이' : '가') + ' 여기 있네.', gesture:'ponder'};
    const mine = groupLines[group(kind)]?.[resident] || plain[resident] || plain.mugi;
    return {text:mine[i === 1 ? 1 : 0], gesture:i === 1 ? 'happy' : 'ponder'};
  }
  // who walks over to look at what: by the resident's own taste, so not everyone crowds round a flower
  const fond = {flower:['mugi', 'sori', 'nunu', 'bami', 'dot', 'podo', 'miyu', 'jadu'], stone:['bibi', 'tori', 'dot'], seed:['tori', 'nabi'], food:['nabi', 'tori', 'nunu'], leaf:['mugi', 'sori'], drink:['sori', 'podo'], craft:['dot', 'dori', 'miyu', 'jadu'], ribbon:['miyu', 'tori', 'jadu'],book:['bami','podo','sori'],photo:['dot','dori','bami'],
    bug:['mugi', 'nunu', 'dori', 'dot'], wild:['miyu', 'jadu', 'bibi'], mark:['bami', 'podo', 'dori', 'miyu']};
  // Whoever treasures a kind walks over for it, besides those who like its group.
  const likes = (resident, kind) => Object.hasOwn(treasured[kind] || {}, resident) || (fond[group(kind)] || []).includes(resident);

  // ---- seats ------------------------------------------------------------------------------------------------
  // Furniture in the player's house becomes seats with real places: the chair holds one, the rug two.
  const faces = ['down', 'right', 'up', 'left'];
  function homeSeats(placement) {
    if (!placement) return [];
    const out = [], c = placement.chair, r = placement.rug;
    if (c) out.push({id:'chair', kind:'chair', tone:c.tone, x:c.x, y:c.y,
      seats:[{id:'chair', kind:'chair', x:c.x, y:c.y + 1, facing:faces[c.dir || 0] || 'down', pair:[{x:c.x, y:c.y + 1}], approach:{x:c.x, y:c.y + 8}}]});
    if (r) {
      const wide = !((r.dir || 0) % 2), dx = wide ? 13 : 0, dy = wide ? 0 : 7;
      out.push({id:'rug', kind:'rug', tone:r.tone, x:r.x, y:r.y,
        seats:[{id:'rug', kind:'rug', x:r.x, y:r.y, facing:'down', pair:[{x:r.x - dx, y:r.y - dy}, {x:r.x + dx, y:r.y + dy}], approach:{x:r.x, y:r.y + 7}}]});
    }
    return out;
  }
  const seatKind = {bench:'bench', stump:'stump', terraceChair:'chair', rockGroup:'rock', chair:'chair', rug:'rug'};
  // Every place to sit in the scene, in one shape: what it is, its colour, how many it holds and who is on it now.
  function seating(objects, figures = [], except = []) {
    const out = [];
    for (const o of objects) {
      if (!o.seats?.length) continue;
      const points = o.seats.flatMap(s => s.pair?.length ? s.pair : [s]);
      // Someone who only stands on a rug is not sitting on it: a figure the scene knows to be on its feet does not count.
      const sitters = figures.filter(f => !except.includes(f.id) && f.seat !== false && points.some(p => Math.hypot(f.x - p.x, f.y - p.y) < 9));
      out.push({id:o.id, kind:o.seatKind || seatKind[o.seats[0].kind] || 'seat', label:o.label || '', tone:o.tone || '', x:o.x, y:o.y,
        capacity:points.length, free:Math.max(0, points.length - sitters.length), sitters:sitters.map(f => f.id), object:o});
    }
    return out;
  }

  // ---- what a sentence asks for --------------------------------------------------------------------------------
  const seatWords = [['chair', /의자|소파/], ['rug', /깔개|러그|카펫|양탄자/], ['bench', /벤치/], ['stump', /그루터기/], ['rock', /바위/]];
  const seatNames = {chair:'의자', rug:'깔개', bench:'벤치', stump:'그루터기', rock:'바위', seat:'자리'};
  const thingWords = [['photo',/사진|액자/],['book',/그림책|책자|책(?!상)/],['flower', /꽃|송이|데이지|제비꽃|양귀비/], ['stone', /돌(?!아)|조약돌|조개/], ['seed', /도토리|솔방울/], ['drink', /박하차|찻잔|주스|코코아/],['food', /쿠키|참외|과자|열매|산딸기|비스킷/]];
  const itemAliases=[[/앞발쿠키/,['paw-cookie']],[/쿠키/,['cookie','paw-cookie']],[/비스킷/,['biscuit']],
    [/과자/,['cookie','paw-cookie','biscuit']],[/열매|딸기/,['berry']],[/조개/,['shell']],[/문진/,['weight']],
    [/조약돌|돌멩이/,['pebble']],[/돌(?!아)/,['pebble','weight']],[/주스/,['juice']],[/코코아/,['cacao']]];
  function identify(text){
    const compact=String(text).replace(/\s/g,'');
    const catalog=new Set([...Object.keys(kinds),...Object.keys(W.KkulVillageCraft?.labels||{})]);
    const match=[...catalog].sort((a,b)=>label(b).length-label(a).length).find(k=>compact.includes(label(k).replace(/\s/g,'')));
    const items=match?[match]:itemAliases.find(([pattern])=>pattern.test(compact))?.[1]||[];
    return {kind:items.length===1?items[0]:'',items,group:items.length?group(items[0]):thingWords.find(([,pattern])=>pattern.test(text))?.[0]||''};
  }
  const matchesItem=(kind,named)=>named.items?.length?named.items.includes(kind):!named.group||group(kind)===named.group;
  const tones = [['sage', /초록|녹색|연두|쑥빛|쑥색|풀빛/], ['clay', /빨간|빨강|빨갛|붉은|벽돌/], ['lake', /파란|파랑|푸른|하늘색|호수빛|물빛/], ['plum', /보라|보랏|자주색|자두/]];
  const toneName = {sage:'초록', clay:'벽돌빛', lake:'파란', plum:'보라'};
  function describe(part) {
    const d = {};
    d.kind = seatWords.find(([, re]) => re.test(part))?.[0] || '';
    const thing=identify(part);d.group=thing.group;d.item=thing.kind;d.items=thing.items;
    const tone = tones.find(([, re]) => re.test(part));
    d.tone = tone?.[0] || ''; d.toneWord = tone ? part.match(tone[1])[0] : '';
    d.beside = /(?:내|제)\s*(?:옆|곁)|나\s*옆/.test(part)||!d.kind&&/^(?:그냥\s*)?(?:옆|곁)에\s*(?:와|앉)/.test(part.trim());
    d.near = /이\s*(?:의자|깔개|벤치|꽃|돌)|이거|여기/.test(part) ? 'this' : /저\s*(?:쪽|기)?\s*(?:[가-힣]+\s)?(?:의자|깔개|벤치|꽃|돌)|그\s*(?:의자|깔개|벤치)|저거|저기|거기/.test(part) ? 'that' : '';
    d.words = (part.match(/창문|창가|분수|느티나무|꽃그늘|찻집|책방|물가|호수|난로|침대/g) || []).map(w => w.replace(/\s/g, ''));
    d.side = /왼쪽|왼편/.test(part) ? 'left' : /오른쪽|오른편/.test(part) ? 'right' : '';
    d.reference=/(?:말|얘기|이야기)(?:했|한|하던|했던)|언급/.test(part)?'topic':
      /고른|골랐|찍은|눌렀|짚|가리킨|선택/.test(part)?'tapped':'';
    return d;
  }
  function parse(text, ctx = {}) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    const residents = ctx.residents || W.KkuljamCompanions?.list || [];
    // In Korean '줄' may be an auxiliary: showing a book leaves the book in the same hands.
    const showing=/보여\s*(?:줄|주|줘)|이\s*(?:꽃|돌|거|것)[도은는을를]?\s*(?:좀\s*)?(?:봐|볼래|보여)|이것?\s*좀\s*봐|이거\s*봐|구경시켜/.test(raw);
    const giving=(identify(raw).group||/(?:이|그|저)\s*(?:거|것)|선물/.test(raw)) && /주고\s*싶|줄게|줄까|줄래|선물(?:로|하|할|이야)|받아(?:\s*줘)?[.!~\s]*$|받을래|가져(?:가|도)?[.!~\s]*$|너\s*(?:줄|가져)/.test(raw);
    const seatMention=seatWords.some(([,pattern])=>pattern.test(raw));
    const useSeat=seatMention&&/(?:써|쓰자|쓰렴|사용해|쉬어|쉬자|쉴래|쉬렴|자리\s*잡)[.!?？~ㅋㅎ\s]*$/.test(raw);
    const act = /앉/.test(raw)||useSeat?'sit':showing?'show':giving?'give':'';
    const said = /말고/.test(raw) ? raw.slice(raw.lastIndexOf('말고') + 2) : raw;
    const done = /앉았|앉던|앉아\s*있었|줬어|줬잖|줬지|보여\s*줬|주려다|주려고\s*했|앉지\s*(?:마|말)|안\s*앉|앉기\s*싫|못\s*앉|주지\s*(?:마|말)|안\s*(?:줄|줘)|(?:래|자|라)고\s*(?:했|해서|하길래|하더라)|누가|누구|언제|몇\s*명|왜\s/.test(said);
    const remark = /예쁘|이쁘|귀엽|멋지|멋있|좋다[.!~\s]*$|좋네|어때[?？]*\s*$|뭐야|누구\s*거|어디서\s*났|색이|편해\s*보|않아[?？]\s*$|같아[?？.!~\s]*$/.test(raw);
    const asking = act === 'sit' ? /앉아(?:\s*봐|\s*줘|\s*볼래|\s*줄래|\s*볼까)?[.!~?？\s]*$|앉자|앉을래|앉을까|앉아도\s*돼|앉고\s*싶|앉을게|앉아서|앉아\s*있(?:어|자|을래)|의자[.!~\s]*$|깔개[.!~\s]*$|벤치[.!~\s]*$/.test(raw) : !!act;
    const [before, after] = /말고/.test(raw) ? raw.split(/말고/).map(s => s.trim()) : ['', raw];
    const named = residents.find(r => raw.includes(r.name));
    const together = /우리|같이|함께|나란히|나랑|둘이/.test(raw)||describe(after).beside;
    const told = /앉아(?:\s*봐|\s*줘)?[.!~\s]*$|앉아\s*볼래|앉아\s*줄래|앉아\s*있어|앉아서\s*(?:좀\s*)?(?:쉬어|기다려|있어)/.test(raw);
    const mine = /앉아도\s*돼|내가\s*(?:좀\s*)?앉|나\s*(?:좀\s*)?앉(?:을게|아도|고)|앉고\s*싶|앉을게/.test(raw);
    // Two subjects in a sentence can be doing different things. Assign the seat
    // to the subject of the sitting clause, independent of who stands nearby.
    const clauses=raw.split(/[,，;.!?！？]|(?:테니까|테니|는\s*동안|을\s*동안|고\s*나서)\s*/).map(v=>v.trim()).filter(Boolean);
    const sitting=clauses.filter(c=>/앉/.test(c)&&!/앉지\s*말|안\s*앉/.test(c)).at(-1)||'';
    const ownSeat=/(?:내가|나는|난|나만)\s*[^,]{0,25}앉/.test(sitting);
    const peerSeat=/(?:네가|너는|넌|너만)\s*[^,]{0,25}앉/.test(sitting);
    const actor = act === 'give' || act === 'show' ? 'me' : ownSeat&&!/같이|함께/.test(sitting)?'me':peerSeat&&!/같이|함께/.test(sitting)?'resident':together ? 'both' : mine ? 'me' : told || /너는|네가|너도|너\s/.test(raw) || named && raw.indexOf(named.name) < 3 ? 'resident' : 'both';
    const target = describe(after), not = before ? describe(before) : null;
    // "이 의자 말고 창문 옆 의자": the kind carries over from the part that was turned down
    if (not && !target.kind && !target.group) {target.kind = not.kind; target.group = not.group;}
    const corrects = !!not && !act && !!target.kind;
    const report=/(?:다고|[라자냐]고|자는|라는)\s*(?:했|하더|했었|그러|들었|말|얘기|소리)|(?:앉|주|보)[가-힣]{0,5}(?:줄\s*알았|뻔했|적이|적\s*있)/.test(said);
    const declined=/지\s*(?:말(?:자|래|고|아)|마(?:라|세요)?|않을래)|(?:생각|뜻|얘기)[은는이가 ]*아니|(?:구경|보기)만\s*(?:할|하|해)/.test(said);
    const referenceOnly=done||report||declined;
    const request=!referenceOnly&&(corrects||!!act&&(asking||useSeat||act==='sit'&&(ownSeat||peerSeat)&&clauses.length>1));
    const speechAct=declined?'refusal':report||done?'account':request?(corrects?'correction':'request'):remark?'observation':/[?？]$/.test(raw)?'question':'chat';
    return {act:corrects?'sit':act,actor,resident:named?.id||ctx.resident||'',target,not,corrects,request,
      speechAct,referenceOnly,remark:remark&&!request,raw};
  }
  // Which of the things that are really here does the sentence mean. Never a guess between two.
  function resolve(intent, candidates, ctx = {}) {
    const t = intent.target, me = ctx.position || {x:0, y:0}, far = c => Math.hypot(c.x - me.x, c.y - me.y);
    const references=(t.reference?[ctx[t.reference]]:[ctx.tapped,ctx.topic,ctx.activity]).filter(Boolean);
    const nearest = list => list.slice().sort((a, b) => far(a) - far(b))[0];
    const byLandmark=(c,words)=>words.every(w=>((c.label||'')+(c.where||[]).join('')).replace(/\s/g,'').includes(w.replace(/창문|창가/g,'창')));
    let pool = candidates.slice();
    if (t.kind) pool = pool.filter(c => c.kind === t.kind);
    if (!pool.length) return {missing:true, wanted:t.kind, others:candidates};
    // "이 의자 말고 창문 옆 의자": the seat that is turned down is settled first, among every seat it could be
    // (the one just used, else the nearest), and only then is the new one looked for among the rest.
    const n = intent.not;
    if (n && (n.kind || n.tone || n.side || n.words.length)) {
      let same = candidates.filter(c => (!n.kind || c.kind === n.kind) && (!n.tone || c.tone === n.tone) && byLandmark(c,n.words));
      if(n.side&&same.length){
        const edge=(n.side==='left'?Math.min:Math.max)(...same.map(s=>s.x));
        same=same.filter(s=>s.x===edge);
      }
      const pointed=[...references,ctx.last].map(id=>same.find(c=>c.id===id)).find(Boolean)||nearest(same);
      const declined=n.side||n.words.length||n.tone?same:[pointed].filter(Boolean);
      if (declined.length) {
        const rest = pool.filter(c => !declined.includes(c));
        // when the one that was turned down is the only one, there is no other to go to
        if (!rest.length) return {missing:true, onlyOne:declined.length===1, wanted:t.kind, only:declined[0], others:[]};
        pool = rest;
      }
    }
    let exact = false;
    if (t.tone) {const hit = pool.filter(c => c.tone === t.tone); if (!hit.length) return {missing:true, wanted:t.kind, tone:t.tone, others:pool}; pool = hit; exact = true;}
    if (t.words.length) {
      const hit = pool.filter(c => byLandmark(c,t.words));
      if (!hit.length) return {missing:true, wanted:t.kind, word:t.words[0], others:pool}; pool = hit; exact = true;
    }
    if (t.side && pool.length > 1) {
      const xs = pool.map(c => c.x), edge = t.side === 'left' ? Math.min(...xs) : Math.max(...xs);
      pool = pool.filter(c => c.x === edge); exact = true;
    }
    if (t.beside && !t.kind) return {beside:true, thing:nearest(pool)};
    for(const id of references){const seat=pool.find(c=>c.id===id);if(seat)return {thing:seat,exact:true};}
    if(pool.length>1&&t.reference&&!t.kind&&!t.tone&&!t.words.length&&!t.side)return {ambiguous:pool};
    if(pool.length>1&&ctx.need){const usable=pool.filter(c=>c.free>=ctx.need);if(usable.length)pool=usable;}
    if(pool.length>1&&ctx.position&&t.near!=='that'){
      const ranked=pool.slice().sort((a,b)=>far(a)-far(b));
      if(far(ranked[0])<=42&&far(ranked[1])>Math.max(10,far(ranked[0])*1.7))pool=[ranked[0]];
    }
    if (pool.length > 1) return {ambiguous:pool};
    return {thing:pool[0], exact:exact || !!t.kind};
  }

  // ---- "금 간 거울", Miyu's small story --------------------------------------------------------------------
  // 0 not seen, 1 the crack seen, 2 Miyu told about it, 3 Podo named the picture book, 4 the book points to the star hut,
  // 5 the frame piece found, 6 Miyu asked to choose, 7 done (choice: mend or keep). One small record, read once.
  const mirrorKey = 'kkuljam.story.mirror.v1';
  let mirrorMemo = null;
  function mirrorState() {
    if (mirrorMemo) return mirrorMemo;
    let s = {};
    try { s = JSON.parse(localStorage.getItem(mirrorKey) || '{}') || {}; } catch (_) { s = {}; }
    mirrorMemo = {step:Number.isInteger(s.step) && s.step >= 0 && s.step <= 7 ? s.step : 0, choice:s.choice === 'mend' || s.choice === 'keep' ? s.choice : ''};
    return mirrorMemo;
  }
  function mirrorSet(next) {
    mirrorMemo = {...mirrorState(), ...next};
    try { localStorage.setItem(mirrorKey, JSON.stringify(mirrorMemo)); } catch (_) { /* the story still runs this session */ }
    return mirrorMemo;
  }
  W.KkulMirror = Object.freeze({state:mirrorState, set:mirrorSet, reset() { mirrorMemo = null; try { localStorage.removeItem(mirrorKey); } catch (_) {} }});
  W.KkulThings = Object.freeze({worn, kinds, label, group, uses, known, josa, pickWord, restore, restoreExchanges, reconcile, held, placedAt, keptBy, byId, pick, stow, take, put, lift, give, adopt,
    roundBeds, wild, draws, isBug, pickVerb, pages, sets, treasured, groupLines, objects, stamp, props, glint, drawItem, drawHeld, pictured, reaction, likes, homeSeats, seating, seatNames, identify, matchesItem, parse, resolve, toneName, shelf:defaultShelf, plotAt,forgetFrame});
}());
