/* Light for the pixel village: the colour of the hour, and lamp and window glow.
   The glow is baked once per cached scene (see KkulWorld.draw) as stepped pixel rings
   with three flat alpha levels. Each frame only composites that finished layer, scaled by
   how far the evening has gone, so no per-pixel work happens while the village is running:
   one multiply fill and one drawImage. Everything is in world pixels and is scaled by
   whole numbers, so it stays crisp at any device pixel ratio. */
(() => {
  'use strict';
  const W = 192;
  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
  const ramp = (a, b, v) => clamp((v - a) / (b - a));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  // Colours that multiply the picture. Multiplying keeps the hue of the art and only
  // cools and darkens it, where a grey wash would drain it. Early dusk is a rosy peach
  // (an orange multiply turns grass olive); late dusk slides toward the blue of night.
  const MORNING = [214, 232, 255];
  const GOLD_OUT = [255, 208, 196], DEEP_OUT = [158, 146, 204], NIGHT_OUT = [90, 108, 176];
  const GOLD_IN = [255, 226, 208], DEEP_IN = [168, 150, 188], NIGHT_IN = [112, 112, 164];
  // Lamp and window light is a deep amber lifted over the multiply, so lit spots keep their colour.
  const WARM = [255, 154, 58];
  // Alpha of each ring step, from the outer ring to the centre.
  const WARM_STEPS = [0, .18, .30, .44], ROOM_STEPS = [0, .20, .34, .50], FLOOR_STEPS = [0, .12, .20, .30];

  // The hour is read again only when the clock inputs change; draw, apply and mood all ask for it.
  // One entry per world object, so two worlds used in turn do not push each other out.
  const memos = new WeakMap();
  function amounts(world) {
    const sig = (world.life?.hour ?? '') + '|' + (world.hour ?? '') + '|' + world.quiet + '|' + world.slot;
    const hit = memos.get(world);
    if (hit && hit.sig === sig) return hit.value;
    const value = measure(world);
    memos.set(world, {sig, value});
    return value;
  }
  // The glow only exists from late afternoon to dawn, so a daytime scene bakes nothing at all.
  function glowPossible(world) {
    const hour = window.KkulVillageArt?.daylight?.(world)?.hour ?? 12;
    return world.quiet || hour < 7.5 || hour >= 17;
  }
  function measure(world) {
    const dl = window.KkulVillageArt?.daylight?.(world) || {night: world.quiet ? 1 : 0, dusk: world.slot === 'evening' ? 1 : 0, hour: 12};
    const hour = dl.hour, evening = hour >= 12;
    // The early hours look cooler and a little brighter than noon.
    const morning = hour >= 6 && hour < 11.5 ? ramp(6, 7.5, hour) * (1 - ramp(9.5, 11.5, hour)) * (1 - dl.night) : 0;
    const dusk = dl.dusk * (1 - dl.night);
    // Early dusk is golden; from about 19:30 it cools toward night, so 18:30 and 21:30 differ.
    const late = evening ? ramp(19.2, 21.8, hour) : 0;
    // Lamps come on as the light starts to go and are fully lit before it is dark.
    const lit = evening ? ramp(17.6, 18.7, hour) : .6;
    const glow = clamp(dl.night + dusk * lit);
    return {night: dl.night, dusk, late, morning, glow};
  }
  const active = world => {
    const a = amounts(world);
    return a.night > .004 || a.dusk > .004 || a.morning > .004;
  };
  /* The label the page chrome uses to follow the same light. */
  function mood(world) {
    const a = amounts(world);
    return a.night >= .5 || (a.dusk > .3 && a.late > .5) ? 'night' : a.night > .004 || a.dusk > .15 ? 'dusk' : 'day';
  }

  function layer(height) {
    const c = document.createElement('canvas');
    c.width = W; c.height = height;
    return c;
  }
  /* A level map holds 0 to 3 for every pixel; the highest level wins where rings overlap.
     The bands are flat on purpose: a checker dither between them reads as stripes when the
     picture is scaled up, so the steps are kept soft by their low alpha instead. */
  function ring(map, height, cx, cy, rx, ry) {
    for (let y = Math.max(0, Math.floor(cy - ry) - 1); y < Math.min(height, Math.ceil(cy + ry) + 1); y++) {
      for (let x = Math.max(0, Math.floor(cx - rx) - 1); x < Math.min(W, Math.ceil(cx + rx) + 1); x++) {
        const d = Math.hypot((x + .5 - cx) / rx, (y + .5 - cy) / ry);
        // The outer rim thins out on a checker, so the halo has no hard edge against what it lights.
        const level = d < .38 ? 3 : d < .68 ? 2 : d < .86 ? 1 : d < 1 && ((x + y) & 1) ? 1 : 0;
        if (level > map[y * W + x]) map[y * W + x] = level;
      }
    }
  }
  // Light around a rectangle such as a window pane: levels fall off with the distance to its edge.
  function frame(map, height, x0, y0, w, h, reach) {
    for (let y = Math.max(0, y0 - reach - 1); y < Math.min(height, y0 + h + reach + 1); y++) {
      for (let x = Math.max(0, x0 - reach - 1); x < Math.min(W, x0 + w + reach + 1); x++) {
        const dx = Math.max(x0 - x, 0, x - (x0 + w - 1)), dy = Math.max(y0 - y, 0, y - (y0 + h - 1));
        const d = Math.hypot(dx, dy) / reach;
        const level = d < .35 ? 3 : d < .7 ? 2 : d < 1 ? 1 : 0;
        if (level > map[y * W + x]) map[y * W + x] = level;
      }
    }
  }
  function paintMap(map, height, color, steps) {
    const c = layer(height), ctx = c.getContext('2d');
    const image = ctx.createImageData(W, height), d = image.data;
    for (let i = 0; i < map.length; i++) {
      const level = map[i];
      if (!level) continue;
      d[i * 4] = color[0]; d[i * 4 + 1] = color[1]; d[i * 4 + 2] = color[2]; d[i * 4 + 3] = Math.round(steps[level] * 255);
    }
    ctx.putImageData(image, 0, 0);
    return c;
  }
  // A lit window pane: warm glass with a darker cross so the sash still reads.
  function pane(ctx, x, y, w, h, base, core) {
    ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = core; ctx.fillRect(x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2));
    if (w >= 8) { ctx.clearRect(x + (w >> 1), y, 1, h); }
    if (h >= 6) { ctx.clearRect(x, y + (h >> 1), w, 1); }
  }

  // Window glass as fractions of the picture, found by reading the sprites in art/village-palettes.png.
  const windowsOf = {
    cottage: [[.23, .60, .21, .17]],
    teashop: [[.38, .50, .25, .20]],
    glasshouse: [[.11, .46, .20, .35], [.59, .46, .29, .35]]
  };
  // The glass of the indoor window sprite sits inside its frame and curtains.
  const roomGlass = (x, y, w, h) => [Math.round(x + w * .21), Math.round(y + h * .21), Math.round(w * .58), Math.round(h * .53)];

  /* Where a lit wall lamp hangs in each indoor room; drawn into the room by fixtures(). */
  const sconces = {home: [[66, 17]], 'cafe-room': [[114, 14]], house: [[66, 17]]};
  function fixtures(ctx, place) {
    const list = sconces[place.startsWith('house:') ? 'house' : place];
    if (!list) return;
    ctx.save();
    for (const [x, y] of list) {
      ctx.fillStyle = '#5c4b3d'; ctx.fillRect(x + 2, y, 1, 3); ctx.fillRect(x, y + 3, 5, 1);
      ctx.fillStyle = '#d9c89a'; ctx.fillRect(x, y + 4, 5, 5);
      ctx.fillStyle = '#efe1b4'; ctx.fillRect(x + 1, y + 5, 3, 3);
      ctx.fillStyle = '#5c4b3d'; ctx.fillRect(x + 1, y + 9, 3, 1);
    }
    ctx.restore();
  }

  /* Bake the light for one cached scene into a single layer. The cache key of the scene
     already holds the hour band, the lamp switch and the furniture, so nothing here goes stale. */
  function bake({place, props = [], inside, height, placement, lamp, world}) {
    if (world && !glowPossible(world)) return null;
    const warm = new Uint8Array(W * height), floor = new Uint8Array(W * height), solids = [];
    if (!inside) {
      for (const f of props) {
        if (f.key === 'lamp') {
          const bx = f.x + 5, by = f.y + 7;
          const rx = 13 + (f.x * 7 + f.y * 3) % 4;
          ring(warm, height, bx, by, rx, Math.round(rx * .82));
          // A small pool right under the post, so the light lands where the lamp stands.
          ring(floor, height, f.x + 4.5, f.y + f.height - 1, 13, 4.5);
          solids.push([f.x + 2, f.y + 5, 6, 5, '#ffd57e'], [f.x + 3, f.y + 6, 4, 3, '#fff2c4']);
        } else if (windowsOf[f.key]) {
          for (const [fx, fy, fw, fh] of windowsOf[f.key]) {
            const x = Math.round(f.x + f.width * fx), y = Math.round(f.y + f.height * fy);
            const w = Math.max(4, Math.round(f.width * fw)), h = Math.max(4, Math.round(f.height * fh));
            frame(warm, height, x, y, w, h, f.key === 'glasshouse' ? 7 : 8);
            solids.push([x, y, w, h, f.key === 'glasshouse' ? '#f0cf86' : '#ffc66e', '#ffe9b0']);
          }
        }
      }
    } else {
      const lit = lamp !== 'off';
      const wall = sconces[place.startsWith('house:') ? 'house' : place];
      if (wall && lit) for (const [x, y] of wall) {
        ring(warm, height, x + 2.5, y + 7, 21, 17);
        solids.push([x + 1, y + 5, 3, 3, '#fff0bb']);
      }
      const bulb = placement?.light;
      if (bulb && lit) {
        // Keep the whole halo inside the picture so the right edge never clips it.
        const rx = 22, cx = Math.min(bulb.x, W - rx - 1);
        ring(warm, height, cx, bulb.y - 26, rx, 18);
        ring(floor, height, cx, bulb.y - 1, 22, 5);
        solids.push([bulb.x - 5, bulb.y - 33, 11, 9, '#ffd98a'], [bulb.x - 3, bulb.y - 31, 7, 5, '#fff3c8']);
      }
    }
    const out = paintMap(warm, height, WARM, inside ? ROOM_STEPS : WARM_STEPS), oc = out.getContext('2d');
    // The floor pool is kept under the main glow, so it reads as light on the ground.
    oc.globalCompositeOperation = 'destination-over';
    oc.drawImage(paintMap(floor, height, WARM, FLOOR_STEPS), 0, 0);
    oc.globalCompositeOperation = 'source-over';
    for (const [x, y, w, h, base, core] of solids) {
      if (core) pane(oc, x, y, w, h, base, core);
      else { oc.fillStyle = base; oc.fillRect(x, y, w, h); }
    }
    // Night glass of the indoor window: a deep blue pane laid over the daylit one before the tint.
    let glassLayer = null;
    if (inside && !(place.startsWith('house:') && window.KkulInteriors?.has(place.slice(6)))) {
      glassLayer = layer(height);
      const gc = glassLayer.getContext('2d');
      const glass = place === 'cafe-room' ? [roomGlass(124, 2, 48, 32)] : [roomGlass(place === 'home' ? 4 : 11, 5, 52, 40)];
      for (const [x, y, w, h] of glass) {
        pane(gc, x, y, w, h, '#1d2748', '#2c3d72');
        gc.fillStyle = '#e8dcae';
        for (const [sx, sy] of [[.2, .25], [.7, .18], [.45, .6]]) gc.fillRect(x + Math.round(w * sx), y + Math.round(h * sy), 1, 1);
      }
    }
    return {warm: out, glass: glassLayer};
  }

  /* Lay the hour's light over a finished scene. The scene must be opaque whenever
     active(world) is true, because the tint multiplies what is already there. */
  function apply(ctx, world, light, {inside, height}) {
    const a = amounts(world);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const white = [255, 255, 255];
    let tone = white;
    if (a.morning > .004) tone = mix(white, MORNING, a.morning);
    if (a.dusk > .004) {
      const edge = mix(inside ? GOLD_IN : GOLD_OUT, inside ? DEEP_IN : DEEP_OUT, a.late);
      tone = mix(tone, edge, a.dusk);
    }
    if (a.night > .004) tone = mix(tone, inside ? NIGHT_IN : NIGHT_OUT, a.night);
    if (light?.glass && a.night > .01) {
      ctx.globalAlpha = a.night;
      ctx.drawImage(light.glass, 0, 0);
      ctx.globalAlpha = 1;
    }
    if (tone !== white) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgb(' + tone.join(',') + ')';
      ctx.fillRect(0, 0, W, height);
    }
    if (light?.warm && a.glow > .01) {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = a.glow;
      ctx.drawImage(light.warm, 0, 0);
    }
    ctx.restore();
  }

  window.KkulVillageLight = Object.freeze({amounts, active, mood, bake, apply, fixtures});
})();
