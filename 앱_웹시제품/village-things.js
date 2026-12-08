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
    daisy:{label:'데이지', group:'flower'}, violet:{label:'제비꽃', group:'flower'}, poppy:{label:'개양귀비', group:'flower'},
    snowflower:{label:'눈꽃송이', group:'flower'}, petal:{label:'흩날린 꽃잎', group:'flower'}, press:{label:'꽃갈피', group:'flower'},
    pebble:{label:'물결무늬 돌', group:'stone'}, weight:{label:'돌 문진', group:'stone'}, shell:{label:'조개껍데기', group:'stone'},
    acorn:{label:'도토리', group:'seed'}, cone:{label:'솔방울', group:'seed'}, melon:{label:'참외', group:'food'},
    cookie:{label:'종이에 싼 쿠키', group:'food'}, 'paw-cookie':{label:'나비의 앞발 쿠키', group:'food'},
    mint:{label:'박하 잎', group:'leaf'}, tea:{label:'박하차', group:'drink'}, chime:{label:'솔방울 풍경', group:'craft'}
  };
  const label = kind => W.KkulVillageCraft?.labels?.[kind] || kinds[kind]?.label || kind;
  const group = kind => kinds[kind]?.group || 'thing';
  const known = kind => typeof kind === 'string' && (Object.hasOwn(kinds, kind) || !!W.KkulVillageCraft?.labels?.[kind]);
  const pickWord = kind => group(kind) === 'flower' ? '꺾어' : '주워';

  // ---- the records ----------------------------------------------------------------------------------------
  const spots = new Set(['hand', 'pocket', 'home', 'garden', 'with']);
  function restore(saved) {
    const out = [], seen = new Set();
    for (const r of Array.isArray(saved) ? saved : []) {
      if (!r || typeof r.id !== 'string' || !/^t\d+$/.test(r.id) || seen.has(r.id) || !known(r.kind) || !spots.has(r.at)) continue;
      const row = {id:r.id, kind:r.kind, at:r.at};
      if (r.at === 'home' || r.at === 'garden') {if (!Number.isFinite(r.x) || !Number.isFinite(r.y)) continue; row.x = Math.round(r.x); row.y = Math.round(r.y);}
      if (r.at === 'with') {if (typeof r.to !== 'string' || !/^[a-z]{2,8}$/.test(r.to)) continue; row.to = r.to; if (typeof r.day === 'string') row.day = r.day.slice(0, 12);}
      if (r.from && typeof r.from.place === 'string') row.from = {place:r.from.place.slice(0, 24), day:String(r.from.day || '').slice(0, 12)};
      if (typeof r.memory === 'string' && r.memory) row.memory = r.memory.slice(0, 80);
      if (Array.isArray(r.seen)) row.seen = r.seen.filter(id => typeof id === 'string' && /^[a-z]{2,8}$/.test(id)).slice(0, 12);
      seen.add(r.id); out.push(row);
    }
    // only one thing fits in the hand; a second one found in a damaged save goes to the pocket
    let inHand = false;
    for (const r of out) if (r.at === 'hand') {if (inHand) r.at = 'pocket'; inHand = true;}
    return out;
  }
  const list = room => Array.isArray(room.things) ? room.things : (room.things = []);
  function fresh(room, kind, at, extra = {}) {
    const used = list(room).map(r => +r.id.slice(1)), id = 't' + ((used.length ? Math.max(...used) : 0) + 1);
    const row = {id, kind, at, ...extra}; list(room).push(row); return row;
  }
  // The pocket is also the old flat list of kinds (`room.bag`), which older code and the 3D village still push to and
  // take from. After every read and before every write the two are made to agree: the flat list says how many of a
  // kind, the records say which ones.
  function reconcile(room) {
    const things = list(room), bag = Array.isArray(room.bag) ? room.bag : (room.bag = []);
    const kindsSeen = new Set([...bag, ...things.filter(r => r.at === 'pocket').map(r => r.kind)]);
    for (const kind of kindsSeen) {
      const want = bag.filter(k => k === kind).length, have = things.filter(r => r.at === 'pocket' && r.kind === kind);
      for (let i = have.length; i < want; i++) fresh(room, kind, 'pocket');
      for (let i = 0; i < have.length - want; i++) things.splice(things.indexOf(have[i]), 1);
    }
    return room;
  }
  const held = room => list(room).find(r => r.at === 'hand') || null;
  const placedAt = (room, area) => list(room).filter(r => r.at === area);
  const keptBy = (room, resident) => list(room).filter(r => r.at === 'with' && r.to === resident);
  const byId = (room, id) => list(room).find(r => r.id === id) || null;
  // Every move below changes one record (and the flat pocket list with it). The caller saves the room once.
  function pick(room, spawn, day) {
    if (held(room) || !spawn || !known(spawn.kind)) return null;
    return fresh(room, spawn.kind, 'hand', {from:{place:spawn.place || '', day:day || ''}});
  }
  function stow(room) {
    const r = held(room); if (!r) return null;
    r.at = 'pocket'; room.bag.push(r.kind); return r;
  }
  function take(room, kind) {
    if (held(room)) return null;
    reconcile(room);
    const i = room.bag.indexOf(kind), r = list(room).find(x => x.at === 'pocket' && x.kind === kind);
    if (i < 0 || !r) return null;
    room.bag.splice(i, 1); r.at = 'hand'; return r;
  }
  function put(room, area, x, y) {
    const r = held(room); if (!r || !['home', 'garden'].includes(area)) return null;
    r.at = area; r.x = Math.round(x); r.y = Math.round(y); delete r.seen; return r;
  }
  function lift(room, id) {
    if (held(room)) return null;
    const r = list(room).find(x => x.id === id && (x.at === 'home' || x.at === 'garden')); if (!r) return null;
    r.at = 'hand'; delete r.x; delete r.y; return r;
  }
  function give(room, resident, day, memory) {
    const r = held(room); if (!r || !resident) return null;
    r.at = 'with'; r.to = resident; r.day = day || ''; delete r.seen; if (memory) r.memory = memory; else delete r.memory; return r;
  }
  // a gift taken back from the resident's house
  function reclaim(room, id) {
    if (held(room)) return null;
    const r = list(room).find(x => x.id === id && x.at === 'with'); if (!r) return null;
    r.at = 'hand'; delete r.to; delete r.day; delete r.memory; return r;
  }
  function drop(room, test) {
    const things = list(room), before = things.length;
    for (let i = things.length - 1; i >= 0; i--) if (test(things[i])) things.splice(i, 1);
    return before - things.length;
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
  function wild(place, world) {
    const finds = W.KkulVillageCraft?.gathering?.(world) || {}, out = [], here = beds[place];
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
  const shelf = {x:150, y:82};
  function objects(place, world, room, gathered) {
    const out = [];
    for (const s of wild(place, world)) if (s.extra && !s.bed && !gathered?.has(s.id))
      out.push({id:s.id, label:label(s.kind), x:s.x, y:s.y, kind:'object', action:'craft', craft:s.kind});
    if (place === 'garden') (room.garden || []).forEach((kind, i) => {
      if (!kind) return; const p = plotAt(i);
      out.push({id:'plot-' + i, label:label(kind), x:p.x, y:p.y, kind:'object', action:'pluck', craft:kind, plot:i});
    });
    if (place === 'home' || place === 'garden') for (const r of placedAt(room, place))
      out.push({id:'thing-' + r.id, label:label(r.kind), x:r.x, y:r.y - 5, approach:place === 'home' ? {x:r.x, y:Math.min(106, r.y + 8)} : undefined,
        kind:'object', action:'thing', craft:r.kind, thing:r.id});
    if (place.startsWith('house:')) {
      const kept = keptBy(room, place.slice(6));
      if (kept.length) out.push({id:'kept', label:'선물 놓은 자리', x:shelf.x, y:shelf.y - 8, approach:{x:shelf.x, y:shelf.y + 10}, facing:'up',
        kind:'object', action:'thing', craft:kept.at(-1).kind, kept:kept.map(r => r.id)});
    }
    return out;
  }
  // what the cached picture of a place depends on
  function stamp(place, options = {}) {
    const rows = options.things || [], picked = [...(options.gathered || [])].filter(id => /^find-/.test(id)).sort().join(',');
    if (place === 'home' || place === 'garden') return picked + '|' + rows.filter(r => r.at === place).map(r => r.id + r.kind + r.x + ',' + r.y).join('/');
    if (place.startsWith('house:')) return rows.filter(r => r.at === 'with' && r.to === place.slice(6)).map(r => r.id + r.kind).join('/');
    return picked;
  }

  // ---- pictures -------------------------------------------------------------------------------------------
  // Flowers are seven pixels across with a light face and a shaded lower edge, so one bloom reads on grass,
  // on a floor and beside the player's cheek. Everything else uses the made things' own seven-pixel pictures.
  const blooms = {
    daisy:[['..w.w..', '.wwwww.', 'wwyyyww', '.wyyyw.', 'wsyyysw', '.sswss.', '..s.s..'], {w:'#fbf6e4', s:'#d9cfb4', y:'#e6b24a'}],
    violet:[['.vv.vv.', 'vvvvvvv', 'vvvyvvv', 'svvyvvs', '.svvvs.', '..sss..', '...s...'], {v:'#a48cc6', s:'#7d679f', y:'#f3dc8a'}],
    poppy:[['.rr.rr.', 'rrrrrrr', 'rrkkkrr', 'srrkrrs', 'srrrrrs', '.sssss.', '..sss..'], {r:'#e0806a', s:'#b65f52', k:'#5b4038'}],
    cookie:[['.......', '..ooo..', '.ocooo.', 'ooooooo', 'ooocoso', '.sosss.', '..sss..'], {o:'#d9ad7c', s:'#b78a5f', c:'#8a5d45'}],
    'paw-cookie':[['.......', '..ooo..', '.cocoo.', 'ooooooo', 'oocccso', '.socss.', '..sss..'], {o:'#d9ad7c', s:'#b78a5f', c:'#8a5d45'}],
    snowflower:[['...w...', '.w.w.w.', '..wbw..', 'wwbybww', '..sbs..', '.s.s.s.', '...s...'], {w:'#ffffff', s:'#c3d7dc', b:'#a7c6d1', y:'#f4e7a8'}]
  };
  function drawItem(ctx, kind, x, y) {
    const b = blooms[kind];
    if (!b) {W.KkulVillageCraft?.drawItem(ctx, kind, x, y); return;}
    ctx.save(); ctx.imageSmoothingEnabled = false;
    b[0].forEach((row, j) => [...row].forEach((v, i) => {if (v !== '.') {ctx.fillStyle = b[1][v]; ctx.fillRect(x + i, y + j, 1, 1);}}));
    ctx.restore();
  }
  const pictured = kind => !!blooms[kind];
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
      rows.push({x:s.x - 4, y:s.y - 12, width:9, height:14, depth:s.y + 2, paint:ctx => gone ? stub(ctx, s.x, s.y) : bloom(ctx, s.kind, s.x, s.y)});
    }
    if (place === 'home' || place === 'garden') for (const r of things.filter(t => t.at === place))
      rows.push({x:r.x - 6, y:r.y - 21, width:13, height:24, depth:r.y + 1, paint:ctx => vase(ctx, r.kind, r.x, r.y)});
    if (place.startsWith('house:')) {
      const kept = things.filter(t => t.at === 'with' && t.to === place.slice(6)).slice(-3);
      if (kept.length) rows.push({x:shelf.x - 19, y:shelf.y - 25, width:38, height:33, depth:shelf.y + 2, paint:ctx => {
        rect(ctx, '#6c715c52', shelf.x - 16, shelf.y + 5, 32, 2);
        rect(ctx, '#6b4a3a', shelf.x - 18, shelf.y - 2, 36, 3); rect(ctx, '#b58a64', shelf.x - 17, shelf.y - 3, 34, 2); rect(ctx, '#d2aa80', shelf.x - 17, shelf.y - 3, 34, 1);
        rect(ctx, '#6b4a3a', shelf.x - 15, shelf.y + 1, 2, 5); rect(ctx, '#6b4a3a', shelf.x + 13, shelf.y + 1, 2, 5);
        kept.forEach((r, i) => vase(ctx, r.kind, shelf.x - 11 + i * 11, shelf.y - 3));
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
    tori:['꽃받침이 모자 같네. 얘는 모자를 거꾸로 썼어.', '접수. 선반 제일 좋은 자리에 놓겠어. 심사 결과는 합격.', '꽃 위치, 합격. 한 뼘만 왼쪽이면 만점.', '네가 준 꽃. 이 집에서 유일하게 모자를 안 쓴 것.'],
    nunu:['보고 있으니까 졸리다아. 하얀 게 구름 조각 같아.', '고마워어. 선반에 둘게. 누워서도 보이게.', '꽃 옆에 누우면 잠이 잘 오겠다아.', '네가 준 꽃이야아. 눈 뜨면 제일 먼저 보여.'],
    bibi:['물에 띄우면 뜨겠다. 예쁘네.', '고마워. 선반에 둘게.', '꽃 뒀구나. 좋네.', '네가 준 꽃. 선반에 잘 있어.'],
    dot:['꽃잎에 이슬이 한 방울 남았어. 병에 담으면 작은 창문 같겠다.', '고마워. 선반에서 빛 드는 쪽에 둘게.', '꽃병에 창문이 비쳐. 작은 방이 하나 더 있어.', '네가 준 꽃이야. 화분 그림자가 벽에 한 송이 더 그려 놨어.'],
    podo:['책갈피로 눌러도 되겠지만, 지금 모양이 한 쪽짜리 시 같아.', '고마워. 선반에 올려 둘게. 읽다가 눈 쉬는 자리야.', '꽃이 있으니 책 읽기 좋은 방이 됐네.', '네가 준 꽃. 한 장 넘길 때마다 한 번씩 봐.'],
    sori:['향이 천천히 와. 차 옆에 두면 좋겠다.', '고마워… 선반에 둘게. 천천히 오래 볼게.', '꽃 향이 차보다 먼저 왔어.', '네가 준 꽃이야. 내 걸음으로도 금방 닿는 데 뒀어.']
  };
  const plain = {
    mugi:['이거 어디서 났어? 잎으로 한번 만져 봐도 돼?', '고마워. 선반에 둘게.'], bami:['…처음 보는 거다. 조심히 볼게.', '…고마워. 잘 둘게.'],
    nabi:['오, 뭐야 이거. 앞발 대 봐도 돼?', '내 거야? 좋았어.'], dori:['와, 이게 뭐야! 손수건에 올려 봐도 돼?', '고마워! 잘 보이는 데 둘게!'],
    tori:['흠. 일단 모자랑 크기부터 비교해 봐야겠어.', '접수. 좋은 자리에 놓겠어.'], nunu:['으응, 뭐야아. 가까이서 볼래.', '고마워어. 선반에 둘게.'],
    bibi:['어디서 났어? 좋네.', '고마워. 둘게.'], dot:['빛에 비춰 봐도 돼? 안쪽이 궁금해.', '고마워. 선반에 둘게.'],
    podo:['이건 어느 쪽에 적어 둘까. 자세히 볼게.', '고마워. 선반에 올려 둘게.'], sori:['천천히 볼게. 어디서 왔을까.', '고마워… 오래 볼게.']
  };
  const HOW = {show:0, give:1, home:2, kept:3};
  function reaction(resident, kind, how) {
    const i = HOW[how] ?? 0, name = label(kind);
    if (group(kind) === 'flower' && flowerLines[resident]) return {text:flowerLines[resident][i], gesture:i === 1 ? 'happy' : 'ponder'};
    if (how === 'show' || how === 'home') {
      const seen = W.KkulSocial?.notice?.(resident, {id:kind, label:name}, {quiet:false, distress:false});
      if (seen?.text) return seen;
    }
    if (how === 'kept') return {text:'네가 준 ' + name + (hasFinal(name) ? '이야.' : '야.') + ' 잘 두고 있어.', gesture:'ponder'};
    if (how === 'home') return {text:name + (hasFinal(name) ? '이' : '가') + ' 여기 있네.', gesture:'ponder'};
    const mine = plain[resident] || plain.mugi;
    return {text:mine[i === 1 ? 1 : 0], gesture:i === 1 ? 'happy' : 'ponder'};
  }
  // who walks over to look at what: by the resident's own taste, so not everyone crowds round a flower
  const fond = {flower:['mugi', 'sori', 'nunu', 'bami', 'dot', 'podo'], stone:['bibi', 'tori', 'dot'], seed:['tori', 'nabi'], food:['nabi', 'tori', 'nunu'], leaf:['mugi', 'sori'], drink:['sori', 'podo'], craft:['dot', 'dori']};
  const likes = (resident, kind) => (fond[group(kind)] || []).includes(resident);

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
  const thingWords = [['flower', /꽃|송이|데이지|제비꽃|양귀비/], ['stone', /돌(?!아)|조약돌|조개/], ['seed', /도토리|솔방울/], ['food', /쿠키|참외|과자/], ['drink', /박하차|찻잔/]];
  const tones = [['sage', /초록|녹색|연두|쑥빛|쑥색|풀빛/], ['clay', /빨간|빨강|붉은|벽돌/], ['lake', /파란|파랑|하늘색|호수빛|물빛/], ['plum', /보라|자두/]];
  const toneName = {sage:'초록', clay:'벽돌빛', lake:'파란', plum:'보라'};
  function describe(part) {
    const d = {};
    d.kind = seatWords.find(([, re]) => re.test(part))?.[0] || '';
    d.group = thingWords.find(([, re]) => re.test(part))?.[0] || '';
    const tone = tones.find(([, re]) => re.test(part));
    d.tone = tone?.[0] || ''; d.toneWord = tone ? part.match(tone[1])[0] : '';
    d.beside = /(?:내|제)\s*(?:옆|곁)|나\s*옆|내\s*옆자리|옆에\s*(?:와|앉)|곁에\s*(?:와|앉)/.test(part);
    d.near = /이\s*(?:의자|깔개|벤치|꽃|돌)|이거|여기/.test(part) ? 'this' : /저\s*(?:쪽|기)?\s*(?:[가-힣]+\s)?(?:의자|깔개|벤치|꽃|돌)|그\s*(?:의자|깔개|벤치)|저거|저기|거기/.test(part) ? 'that' : '';
    d.words = (part.match(/창문|창가|분수|느티나무|꽃그늘|찻집|책방|물가|호수|난로|침대/g) || []).map(w => w.replace(/\s/g, ''));
    d.side = /왼쪽|왼편/.test(part) ? 'left' : /오른쪽|오른편/.test(part) ? 'right' : '';
    return d;
  }
  function parse(text, ctx = {}) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    const residents = ctx.residents || W.KkuljamCompanions?.list || [];
    const act = /앉/.test(raw) ? 'sit' : /(?:이|그|저)\s*(?:꽃|돌|거|것)|이거|꽃|돌|선물/.test(raw) && /주고\s*싶|줄게|줄까|줄래|선물(?:로|하|할|이야)|받아(?:\s*줘)?[.!~\s]*$|받을래|가져(?:가|도)?[.!~\s]*$|너\s*(?:줄|가져)/.test(raw) ? 'give' :
      /보여\s*줄|이\s*(?:꽃|돌|거|것)[도은는을를]?\s*(?:좀\s*)?(?:봐|볼래|보여)|이것?\s*좀\s*봐|이거\s*봐|구경시켜/.test(raw) ? 'show' : '';
    const said = /말고/.test(raw) ? raw.slice(raw.lastIndexOf('말고') + 2) : raw;
    const done = /앉았|앉던|앉아\s*있었|줬어|줬잖|줬지|보여\s*줬|주려다|주려고\s*했|앉지\s*(?:마|말)|안\s*앉|앉기\s*싫|못\s*앉|주지\s*(?:마|말)|안\s*(?:줄|줘)|(?:래|자|라)고\s*(?:했|해서|하길래|하더라)|누가|누구|언제|몇\s*명|왜\s/.test(said);
    const remark = /예쁘|이쁘|귀엽|멋지|멋있|좋다[.!~\s]*$|좋네|어때[?？]*\s*$|뭐야|누구\s*거|어디서\s*났|색이|편해\s*보|않아[?？]\s*$|같아[?？.!~\s]*$/.test(raw);
    const asking = act === 'sit' ? /앉아(?:\s*봐|\s*줘|\s*볼래|\s*줄래|\s*볼까)?[.!~?？\s]*$|앉자|앉을래|앉을까|앉아도\s*돼|앉고\s*싶|앉을게|앉아서|앉아\s*있(?:어|자|을래)|의자[.!~\s]*$|깔개[.!~\s]*$|벤치[.!~\s]*$/.test(raw) : !!act;
    const [before, after] = /말고/.test(raw) ? raw.split(/말고/).map(s => s.trim()) : ['', raw];
    const named = residents.find(r => raw.includes(r.name));
    const together = /우리|같이|함께|나란히|나랑|둘이|옆에|곁에/.test(raw);
    const told = /앉아(?:\s*봐|\s*줘)?[.!~\s]*$|앉아\s*볼래|앉아\s*줄래|앉아\s*있어|앉아서\s*(?:좀\s*)?(?:쉬어|기다려|있어)/.test(raw);
    const mine = /앉아도\s*돼|내가\s*(?:좀\s*)?앉|나\s*(?:좀\s*)?앉(?:을게|아도|고)|앉고\s*싶|앉을게/.test(raw);
    const actor = act === 'give' || act === 'show' ? 'me' : together ? 'both' : mine ? 'me' : told || /너는|네가|너도|너\s/.test(raw) || named && raw.indexOf(named.name) < 3 ? 'resident' : 'both';
    const target = describe(after), not = before ? describe(before) : null;
    // "이 의자 말고 창문 옆 의자": the kind carries over from the part that was turned down
    if (not && !target.kind && !target.group) {target.kind = not.kind; target.group = not.group;}
    const corrects = !!not && !act && !!target.kind;
    return {act:corrects ? 'sit' : act, actor, resident:named?.id || ctx.resident || '', target, not, corrects,
      request:corrects || !!act && asking && !done && !(remark && act === 'sit' && !/앉아|앉자|앉을/.test(raw)), remark:remark && !asking, raw};
  }
  // Which of the things that are really here does the sentence mean. Never a guess between two.
  function resolve(intent, candidates, ctx = {}) {
    const t = intent.target, me = ctx.position || {x:0, y:0}, far = c => Math.hypot(c.x - me.x, c.y - me.y);
    const nearest = list => list.slice().sort((a, b) => far(a) - far(b))[0];
    let pool = candidates.slice();
    if (t.kind) pool = pool.filter(c => c.kind === t.kind);
    if (!pool.length) return {missing:true, wanted:t.kind, others:candidates};
    // "이 의자 말고 창문 옆 의자": the seat that is turned down is settled first, among every seat it could be
    // (the one just used, else the nearest), and only then is the new one looked for among the rest.
    const n = intent.not;
    if (n && (n.kind || n.tone)) {
      const same = pool.filter(c => (!n.kind || c.kind === n.kind) && (!n.tone || c.tone === n.tone));
      const turned = same.find(c => c.id === ctx.last) || nearest(same);
      if (turned) {
        const rest = pool.filter(c => c !== turned);
        // when the one that was turned down is the only one, there is no other to go to
        if (!rest.length) return {missing:true, onlyOne:true, wanted:t.kind, only:turned, others:[]};
        pool = rest;
      }
    }
    let exact = false;
    if (t.tone) {const hit = pool.filter(c => c.tone === t.tone); if (!hit.length) return {missing:true, wanted:t.kind, tone:t.tone, others:pool}; pool = hit; exact = true;}
    if (t.words.length) {
      const told = c => ((c.label || '') + (c.where || []).join('')).replace(/\s/g, '');
      const hit = pool.filter(c => t.words.some(w => told(c).includes(w.replace('창문', '창').replace('창가', '창'))));
      if (!hit.length) return {missing:true, wanted:t.kind, word:t.words[0], others:pool}; pool = hit; exact = true;
    }
    if (t.side && pool.length > 1) {
      const xs = pool.map(c => c.x), edge = t.side === 'left' ? Math.min(...xs) : Math.max(...xs);
      pool = pool.filter(c => c.x === edge); exact = true;
    }
    if (t.beside && !t.kind) return {beside:true, thing:nearest(pool)};
    if (pool.length > 1 && t.near === 'this') pool = [nearest(pool)];
    if (pool.length > 1 && !t.kind && !exact) return {open:true, thing:nearest(pool)};
    if (pool.length > 1) return {ambiguous:pool};
    return {thing:pool[0], exact:exact || !!t.kind};
  }

  W.KkulThings = Object.freeze({kinds, label, group, known, josa, pickWord, restore, reconcile, held, placedAt, keptBy, byId, pick, stow, take, put, lift, give, reclaim, drop, adopt,
    roundBeds, wild, draws, objects, stamp, props, glint, drawItem, drawHeld, pictured, reaction, likes, homeSeats, seating, seatNames, parse, resolve, toneName, shelf, plotAt});
}());
