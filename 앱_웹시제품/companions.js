// Original 32 px sprites. Drawn at native resolution; the room and album share each pose.
(function () {
  'use strict';

  const size = 32;
  const ink = '#4b3a41';
  const blush = '#eea6a0';
  const light = '#fff5dd';
  const lineTone = [.21, 46, 32, 31];
  const sprites = new Map();

  function brush(ctx) {
    function rect(color, x, y, width = 1, height = 1) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
    }
    function oval(color, x, y, width, height) {
      for (let row = 0; row < height; row++) {
        const dy = (row + 0.5) * 2 / height - 1;
        const radius = width * Math.sqrt(1 - dy * dy) / 2;
        const left = Math.ceil(x + width / 2 - radius - 0.5);
        const right = Math.ceil(x + width / 2 + radius - 0.5);
        rect(color, left, y + row, right - left);
      }
    }
    // Scan-convert a hand-drawn contour on pixel centres, without antialiasing.
    function poly(color, points) {
      for (let y = 0; y < size; y++) {
        const ends = [];
        for (let i = 0; i < points.length; i += 2) {
          const next = (i + 2) % points.length;
          const x1 = points[i], y1 = points[i + 1], x2 = points[next], y2 = points[next + 1];
          if ((y1 > y + 0.5) !== (y2 > y + 0.5)) {
            ends.push(x1 + (x2 - x1) * (y + 0.5 - y1) / (y2 - y1));
          }
        }
        ends.sort((a, b) => a - b);
        for (let i = 0; i + 1 < ends.length; i += 2) {
          const left = Math.ceil(ends[i] - 0.5);
          rect(color, left, y, Math.ceil(ends[i + 1] - 0.5) - left);
        }
      }
    }
    // Continuous pixel strokes for leaf veins, whiskers and the snail's spiral.
    function line(color, points) {
      for (let i = 2; i < points.length; i += 2) {
        const x = points[i - 2], y = points[i - 1];
        const dx = points[i] - x, dy = points[i + 1] - y;
        const steps = Math.max(Math.abs(dx), Math.abs(dy));
        for (let j = 0; j <= steps; j++) {
          rect(color, x + Math.round(dx * j / steps), y + Math.round(dy * j / steps));
        }
      }
    }
    function eyes(left, right, y, pose, color = ink) {
      for (const x of [left, right]) {
        if (pose === 'sleep') {
          line(color, [x - 1, y + 1, x, y + 2, x + 1, y + 2, x + 2, y + 1]);
        } else if (pose === 'happy') {
          line(color, [x - 1, y + 1, x, y, x + 1, y, x + 2, y + 1]);
        } else {
          rect(color, x, y, 2, 3);
          rect('#fff4de', x + 1, y);
        }
      }
    }
    // Round cheeks sit just under the eyes, a little to the outside.
    function cheeks(left, right, y, color, width = 3, height = 2) {
      rect(color, left, y, width, height);
      rect(color, right, y, width, height);
    }
    // A tiny mouth tucked between the eyes: a small v, opening when the resident is glad.
    function mouth(x, y, pose, color = '#9a6468') {
      if (pose === 'happy') { rect(color, x - 1, y, 3); rect('#e9938d', x, y + 1); }
      else { rect(color, x - 1, y); rect(color, x + 1, y); rect(color, x, y + 1); }
    }
    return {rect, oval, poly, line, eyes, cheeks, mouth};
  }

  function radish({oval, poly, line, rect, eyes, cheeks, mouth}, pose) {
    // One drooping leaf, one upright leaf, and a little crooked taproot.
    poly('#4f8b77', [14,11, 10,9, 7,9, 4,6, 3,3, 7,3, 10,5, 14,5, 17,10]);
    poly('#9fc391', [4,3, 8,4, 13,6, 15,9, 10,7, 7,7]);
    poly('#487b72', [15,10, 16,6, 18,3, 23,1, 25,2, 24,6, 20,9, 18,11]);
    poly('#b9d690', [17,8, 19,4, 24,2, 23,4, 21,5, 19,8]);
    line('#577b6c', [12,8, 15,9, 17,11]);
    poly('#c7bfad', [14,26, 18,25, 19,28, 18,30, 15,31, 16,28]);
    oval('#c9c2b4', 5,10,22,18);
    oval('#f0e2c9', 5,9,21,18);
    oval('#fff0d6', 6,10,16,13);
    rect('#dfc6af', 7,13,3); rect('#e6d6bd', 8,15,2);
    // Small kerchief with an off-centre knot.
    poly('#508e83', [6,21, 13,24, 23,21, 25,20, 24,23, 16,27, 10,25]);
    poly('#8ec2a5', [7,21, 13,23, 24,20, 20,23, 13,25, 9,23]);
    poly('#598f80', [19,24, 23,22, 25,25, 24,27, 21,25]);
    oval('#e8d9be', 6,23,4,3); oval('#fff0d6', 6,22,3,2);
    eyes(9,20,16,pose);cheeks(7,21,19,blush);mouth(15,18,pose);
  }

  function rabbit({oval, poly, line, rect, eyes, cheeks, mouth}, pose) {
    oval('#d79d88',8,23,16,6);
    oval('#f4c4ae',8,25,6,4); oval('#edb49f',18,25,6,4);
    poly('#e3a78e',[8,13, 7,7, 6,3, 7,1, 10,1, 12,4, 14,12]);
    poly('#ffd6b6',[8,12, 8,5, 7,3, 9,2, 11,5, 12,11]);
    line('#d88988',[9,4, 10,7, 11,10]);
    // The other ear stands halfway and then folds over to the side.
    poly('#e3a78e',[17,13, 18,7, 19,5, 23,5, 24,8, 24,13]);
    poly('#ffd6b6',[19,12, 20,8, 22,8, 22,12]);
    oval('#edb49b',5,10,22,16);oval('#f9cbb1',5,10,20,15);
    oval('#fbd6b9',7,11,16,11);
    poly('#d69887',[19,5, 22,3, 25,3, 28,6, 29,10, 27,13, 25,12, 23,8, 20,7]);
    poly('#efb29b',[21,5, 23,4, 25,4, 27,7, 28,10, 27,11, 25,10, 24,7]);
    oval('#fff0cf',10,19,11,6);
    eyes(9,20,16,pose);cheeks(7,21,19,'#e79d9a');mouth(15,19,pose,'#a9686a');
    line('#c79c8d',[11,24,13,25,14,25]);line('#c79c8d',[19,25,21,24]);
  }

  function cat({oval, poly, line, rect, eyes, cheeks, mouth}, pose) {
    // Tail is behind the body; a warm band distinguishes its curled tip.
    poly('#6b6274',[22,24, 25,21, 26,17, 28,16, 30,17, 30,21, 28,25, 25,27, 22,27]);
    rect('#f4c9a6',27,17,3,2);
    oval('#746a7b',6,17,20,12);oval('#91818a',7,18,17,9);
    poly('#776b7a',[5,15, 5,5, 7,4, 13,8, 18,8, 23,4, 25,5, 25,15]);
    poly('#dda6a3',[7,7, 11,10, 7,12]);poly('#ce99a2',[23,7, 23,12, 20,10]);
    oval('#877a87',4,9,22,15);oval('#958793',5,9,18,11);
    poly('#fae1c2',[5,19, 10,18, 13,17, 15,15, 17,17, 19,18, 23,19, 23,21, 18,24, 10,24, 6,22]);
    oval('#ffebce',10,22,10,5);oval('#ebd3b9',6,26,6,3);oval('#ebd3b9',18,26,5,3);
    eyes(8,19,15,pose,'#423649');cheeks(6,20,20,'#f1b5aa',2,2);rect('#c7868c',14,18,2);
    if(pose==='happy'){rect('#8d6468',13,19,4);rect('#e9938d',14,20,2);}
    else{rect('#9a7377',12,19);rect('#9a7377',17,19);rect('#9a7377',13,20);rect('#9a7377',16,20);rect('#9a7377',14,19,2);}
    rect('#d6baa9',3,17,3); rect('#c3a5a4',24,18,3);
  }

  function duck({oval, poly, line, rect, eyes, cheeks, mouth}, pose) {
    oval('#d78d66',8,26,7,3);oval('#d78d66',18,26,6,3);
    poly('#e4b36e',[20,21, 25,19, 29,16, 29,20, 26,24, 23,25]);
    oval('#eabf79',5,14,21,14);oval('#ffdd99',5,14,18,12);
    poly('#f8ce85',[11,8, 10,5, 12,5, 14,7, 16,4, 18,5, 17,9]);
    oval('#f8d18a',4,7,22,16);oval('#ffe3a1',4,7,20,14);
    oval('#ffeabb',6,9,13,10);
    poly('#709fa9',[6,19, 11,21, 17,21, 23,18, 22,22, 17,24, 10,24, 6,22]);
    poly('#acced0',[8,20, 13,22, 22,19, 18,22, 12,23]);
    poly('#78a4ae',[16,23, 20,21, 20,25, 18,27]);
    oval('#f5ce87',19,21,6,4);line('#dcaa71',[20,24,22,24,24,22]);
    eyes(8,18,13,pose);cheeks(5,20,16,'#f4b08f');
    oval('#d88b62',11,15,6,3);rect('#f5b578',12,15,4);
  }

  function acorn({oval, poly, line, rect, eyes, cheeks, mouth}, pose) {
    oval('#a57866',9,25,5,4);oval('#a57866',18,25,5,4);
    poly('#bc8564',[5,13, 26,11, 26,17, 24,22, 20,25, 16,28, 12,26, 8,24, 6,20]);
    poly('#e5ae77',[5,13, 24,12, 24,18, 21,23, 16,26, 11,24, 8,21, 6,18]);
    oval('#f4c88b',7,13,13,10);
    poly('#87615a',[17,9, 17,6, 19,3, 23,2, 24,4, 21,5, 19,9]);
    rect('#b68a6e',20,4,3);
    oval('#95685a',3,6,25,11);oval('#b68365',4,6,22,8);
    poly('#9b6d5d',[3,13, 8,13, 16,12, 25,10, 27,11, 27,14, 16,16, 9,17, 4,16]);
    for (const [x,y] of [[7,10],[10,8],[14,9],[17,7],[20,9]]) {
      rect('#d9a37a',x,y,2);rect('#956858',x+2,y+1);
    }
    eyes(9,20,17,pose);cheeks(8,21,20,'#e09f88',2,2);mouth(15,19,pose,'#885b58');
    poly('#82a786',[6,22, 10,22, 13,24, 13,26, 9,25]);
    line('#668c77',[8,23,11,25]);
  }

  function sheep({oval, rect, line, eyes, cheeks, mouth}, pose) {
    oval('#897275',8,24,5,5);oval('#897275',19,24,5,5);
    oval('#ded3c5',5,14,22,14);oval('#f8eccf',6,14,18,12);
    for (const [x,y,w,h] of [[4,13,6,7],[4,9,8,7],[8,6,8,6],[13,5,8,7],[19,7,7,6],[23,10,5,7],[22,16,6,7]]) {
      oval('#dfd3c2',x,y,w,h);oval('#fff1d4',x,y,w-1,h-1);
    }
    oval('#ad9690',3,15,6,4);oval('#ad9690',23,15,6,4);
    rect('#d9af9b',4,16,3);rect('#d9af9b',25,16,3);
    oval('#b89e92',7,12,18,13);oval('#d6b8a1',7,12,17,12);
    oval('#ffeecd',7,10,6,5);oval('#ffeecd',11,8,7,7);oval('#f1e3c9',16,10,6,5);
    eyes(9,20,17,pose);cheeks(8,21,20,'#ecaa9d',2,2);mouth(15,19,pose,'#8c6b69');
    line('#d1bfae',[10,24,12,25,14,24]);line('#d1bfae',[18,25,21,24]);
  }

  // A river otter standing up: a long body, a broad flat head with small ears low on its sides,
  // a big pale whisker pad under a dark nose, a cream throat and chest, and a thick tail that ends in a point.
  const otterFur={fur:'#d3af90',back:'#b08c76',deep:'#9c7966',cream:'#f6e3c6',pad:'#fff1da',rim:'#e9cdb0',dots:'#cfa98c',nose:'#5e4440',lid:'#6e5048'};
  // Blunt Bibi's eye: a dot with a flat lid across its top, the lid a little longer on the outer side.
  function otterEye({rect, eyes}, x, y, pose, out) {
    if (pose !== 'awake') { eyes(x, x, y, pose); return; }
    rect(otterFur.lid, out < 0 ? x - 1 : x, y, 3);
    rect(ink, x, y + 1, 2, 2); rect('#fff4de', x + 1, y + 1);
  }
  // The green beach glass with a frosted streak, held up at the chest, above the hips so it stays whole while he walks.
  function otterGlass({rect}, x, y) {
    for (const [dx,dy,w] of [[3,0,4],[1,1,7],[0,2,8],[1,3,6]]) rect('#82aaa1',x+dx,y+dy,w);
    rect('#b6d2b7',x+2,y+1,2);rect('#b6d2b7',x+1,y+2);rect('#e4f0e0',x+3,y+1);rect('#6f978f',x+4,y+3,2);
  }
  function otter(p, pose) {
    const {oval, poly, line, rect, cheeks} = p, c = otterFur;
    // Tail behind the right foot: thick at the root, thinning to a tip that curls up.
    poly(c.deep,[19,22, 24,23, 27,23, 29,21, 30,18, 30.5,22, 29,25, 26,28, 22,29, 19,28]);
    line('#b99580',[21,25, 25,26, 28,23]);
    // Long body: darker along the sides, cream down the chest, short hind feet.
    poly(c.back,[7.5,14, 24.5,14, 24.5,23, 22,27.5, 10,27.5, 7.5,23]);poly(c.fur,[8.5,14, 22.5,14, 22.5,22, 20.5,26.5, 10.5,26.5, 8.5,22]);
    oval(c.cream,11,16,10,11);
    oval(c.deep,9,26,5,4);oval(c.deep,18,26,5,4);
    // Ears: small and round, low on the sides of the head.
    oval(c.deep,3,9,4,4);oval(c.deep,25,9,4,4);rect('#c99f86',4,10);rect('#c99f86',27,10);
    // Broad, flat head.
    oval(c.back,5,4,22,15);oval(c.fur,6,4,19,13);
    // The whisker pad: two round lobes with whisker dots, and the wide dark nose on top.
    oval(c.rim,9,14,14,6);
    oval(c.pad,9,13,8,6);oval(c.pad,15,13,8,6);
    for (const [x,y] of [[11,15],[12,16],[11,17],[20,15],[19,16],[20,17]]) rect(c.dots,x,y);
    rect(c.nose,14,13,4);rect(c.nose,15,14,2);rect('#9b7a74',15,13);
    if(pose==='happy'){rect('#8e6a63',14,16,4);rect('#e9938d',15,17,2);}
    else{rect('#a07f76',15,15,2);rect('#a07f76',14,16);rect('#a07f76',17,16);}
    otterEye(p,9,11,pose,-1);otterEye(p,20,11,pose,1);
    cheeks(7,22,14,'#e3a092',2,2);
    // Both front paws hold the glass at the chest.
    otterGlass(p,12,19);
    oval(c.back,9,19,4,4);oval(c.fur,10,19,2,3);
    oval(c.back,19,19,4,4);oval(c.fur,20,19,2,3);
  }

  function mushroom({oval, poly, line, rect, eyes, cheeks, mouth}, pose) {
    oval('#d4c7b7',9,15,15,14);oval('#fff0d1',9,15,13,12);
    oval('#e0cbb4',8,26,6,3);oval('#e0cbb4',18,26,6,3);
    poly('#bd7978',[2,14, 5,9, 9,5, 14,3, 18,3, 23,6, 27,10, 30,14, 29,17, 24,19, 8,19, 3,17]);
    poly('#dc9186',[3,14, 7,8, 13,4, 18,4, 23,7, 27,12, 28,15, 21,16, 10,17, 4,16]);
    poly('#edac95',[5,13, 10,7, 14,5, 18,5, 18,7, 12,9, 9,13]);
    oval('#fff0cf',7,10,4,3);oval('#ffe5bd',13,5,4,3);oval('#ffe6c5',20,9,5,4);
    rect('#f4d0ac',16,14,2,2);rect('#f5d4ad',4,14,2);
    line('#a76f70',[5,17,10,18,20,18,26,17]);
    eyes(10,19,20,pose);cheeks(10,19,23,'#eeaca2',2,1);mouth(15,22,pose,'#91696c');
    line('#9c8ba6',[21,23,16,26,13,27]);rect('#a08eac',11,26,4,2);
  }

  function penguin({oval, poly, line, rect, eyes, cheeks, mouth}, pose) {
    oval('#d49777',8,26,7,3);oval('#d49777',18,26,6,3);
    poly('#827d96',[6,17, 8,18, 9,23, 6,26, 3,26, 4,21]);
    poly('#78748c',[22,17, 25,18, 28,22, 28,25, 25,24, 22,22]);
    oval('#89849e',6,6,20,22);oval('#a39bad',7,6,17,18);
    poly('#9690aa',[11,8, 12,5, 14,4, 15,5, 16,7, 18,5, 20,6, 19,9]);
    oval('#f2dfcd',8,10,10,12);oval('#f2dfcd',15,10,9,12);
    oval('#fae9d6',9,18,14,9);
    eyes(9,20,14,pose);cheeks(8,21,17,'#eab0b0',2,2);
    rect('#edb27c',14,16,3);rect('#ce926e',15,17);
    poly('#6d94b5',[6,20, 11,21, 18,22, 25,19, 24,22, 19,24, 10,24, 7,23]);
    line('#9fc3d1',[8,21,14,23,19,22,23,21]);
    poly('#749cb7',[20,22, 24,21, 25,26, 23,28, 21,27]);rect('#acc8cf',22,26,2);
  }

  function snail({oval, poly, line, rect, eyes, cheeks, mouth}, pose) {
    poly('#a3b3a7',[2,24, 6,23, 10,23, 21,19, 28,18, 29,22, 26,26, 20,28, 7,28, 3,26]);
    oval('#c6cbad',13,16,16,11);
    poly('#d4d7b7',[2,24, 6,25, 12,25, 20,23, 25,23, 23,26, 18,27, 7,27, 3,26]);
    line('#9baa98',[19,15,18,11,17,8]);oval('#b9c8a8',15,6,5,5);
    line('#9baa98',[25,15,26,10,28,7]);oval('#b9c8a8',26,5,5,5);
    oval('#715f70',4,10,16,16);oval('#b68d99',4,9,16,16);oval('#d6abb0',5,10,13,13);
    line('#9a788a',[7,20,6,17,7,14,10,12,14,12,17,15,17,18,15,21,12,22,9,21,8,19,8,16,10,15,13,15,14,17,13,18,11,18]);
    rect('#f1cabe',9,11,4);rect('#eed0bd',6,14,2);
    oval('#ced4b5',18,13,12,11);oval('#dfdfbf',19,13,10,9);
    eyes(20,26,16,pose);rect('#e2aaa2',19,19,2);rect('#e2aaa2',27,19,2);
    if(pose==='happy'){rect('#877778',22,19,4);rect('#e9938d',23,20,2);}
    else{rect('#877778',22,19);rect('#877778',25,19);rect('#877778',23,20,2);}
    rect('#edd4bd',17,7,2);rect('#edd4bd',28,6,2);
  }

  // jadu-art:start  Written by 아트원본/주민도트/자두/export_jadu.py from the hand-placed grids there; draw her there, not here.
  // Each frame carries its own outline. Rows are split by "/", a number repeats the next letter, "." is empty.
  const jaduInk={a:'#5a3e2e',b:'#a77d5f',c:'#c99c78',d:'#9a4a63',e:'#8a7a70',f:'#9a7a30',g:'#4a7a48',h:'#ffd0e0',i:'#f48fb1',j:'#ffffff',k:'#ffd86a',l:'#7fbf7a',m:'#5a3428',n:'#d99a78',o:'#b9775c',p:'#ebb594',q:'#f6d2b4',r:'#3a2626',s:'#f3a9b3',t:'#8a5236',u:'#2b1a1a',v:'#c98a5a',w:'#fff1dc',x:'#7a4038',y:'#f59aa6',z:'#f1d9bd',A:'#a0645a',B:'#3e7a6a',C:'#8fd3c0',D:'#c4efe3',E:'#5fa894',F:'#8a6a52',G:'#6f4a3e',H:'#3a2420'};
  const jaduArt={
    front:{awake:'10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3nr16nr3no2m/mpn4sprn3r6n3rnro4snom/.mpn3spnrj2tr4nrj2trno3snom/2.2mp2npnrj2ur4nrj2urno2no2m/4.3mpnt3ut4nt3utno3m/7.mpv2tjv4nv2tjvom/7.mpn3v2w2x2n3vnom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mBz2wzno2m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp7nwom/10.mpno4mpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H',happy:'10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4sp16no4snom/.mpn3spr14nro3snom/2.2mp2np2n3r6n3r2no2no2m/4.3mpnr3nr4nr3nrno3m/7.mp14nom/7.mp4n2w2x6nom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mBz2wzno2m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp7nwom/10.mpno4mpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H',sleep:'10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4sp16no4snom/.mpn3sp16no3snom/2.2mp2np16no2no2m/4.3mp2r3nr4nr3n2ro3m/7.mpn3r6n3rnom/7.mp4n2w2x6nom/7.m3ynz5w3n3ym/8.3mpz2w2Az2no3m/11.mBz2wzno2m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp7nwom/10.mpno4mpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H'},
    right:{awake:'14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp10nr2no2m/5.mp2np8n3r4nom/4.mp3sp7nrjtr5nom/5.mp2np7nr2ur5nom/6.3mp7nv2uv5nxm/9.mp7n2vn5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/8.mnomno3mnomnom/8.mnomnom.mnomnom/8.mnomnom.mnomnom/8.H2GH2GH.H2GH2GH/9.2H.2H3.2H.2H',happy:'14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np7n3r6nom/6.3mp6nr3nr5nxm/9.mp10n5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/8.mnomno3mnomnom/8.mnomnom.mnomnom/8.mnomnom.mnomnom/8.H2GH2GH.H2GH2GH/9.2H.2H3.2H.2H',sleep:'14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np16nom/6.3mp6nr3nr5nxm/9.mp6n3rn5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/8.mnomno3mnomnom/8.mnomnom.mnomnom/8.mnomnom.mnomnom/8.H2GH2GH.H2GH2GH/9.2H.2H3.2H.2H'},
    left:{awake:'14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp10nr2no2m/5.mp2np8n3r4nom/4.mp3sp7nrjtr5nom/5.mp2np7nr2ur5nom/6.3mp7nv2uv5nxm/9.mp7n2vn5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/8.mnomno3mnomnom/8.mnomnom.mnomnom/8.mnomnom.mnomnom/8.H2GH2GH.H2GH2GH/9.2H.2H3.2H.2H',happy:'14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np7n3r6nom/6.3mp6nr3nr5nxm/9.mp10n5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/8.mnomno3mnomnom/8.mnomnom.mnomnom/8.mnomnom.mnomnom/8.H2GH2GH.H2GH2GH/9.2H.2H3.2H.2H',sleep:'14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np16nom/6.3mp6nr3nr5nxm/9.mp6n3rn5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/8.mnomno3mnomnom/8.mnomnom.mnomnom/8.mnomnom.mnomnom/8.H2GH2GH.H2GH2GH/9.2H.2H3.2H.2H'},
    up:{awake:'10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4op16n5onom/.mpn3op16n4onom/2.2mp2np16no2no2m/4.3mp16no3m/7.mp14nom/7.mp14nom/7.mn14onm/8.3mp8no3m/11.mB5no2m/10.mp6C2nom/9.mpnwnC2E4nom/9.mp3nCnC2nwno2F/9.mp6nw3nowzF/9.mp10nozF/10.m2nwn2w3nomF/10.mp3nwz3nom/10.mpnom2Fmpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H'},
    walk:{
      awake:{
        front:['10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3nr16nr3no2m/mpn4sprn3r6n3rnro4snom/.mpn3spnrj2tr4nrj2trno3snom/2.2mp2npnrj2ur4nrj2urno2no2m/4.3mpnt3ut4nt3utno3m/7.mpv2tjv4nv2tjvom/7.mpn3v2w2x2n3vnom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mBz2wzno2m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mpno5nwom/10.mpno4mpnom/10.mnGom2.mpnom/10.H3GH2.mnGom/11.3H3.H3GH/18.3H','9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3nr16nr3no2m/mpn4sprn3r6n3rnro4snom/.mpn3spnrj2tr4nrj2trno3snom/2.2mp2npnrj2ur4nrj2urno2no2m/4.3mpnt3ut4nt3utno3m/7.mpv2tjv4nv2tjvom/7.mpn3v2w2x2n3vnom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mFz2wzno2m/11.m6B3m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp7nwom/10.mpno4mpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H','10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3nr16nr3no2m/mpn4sprn3r6n3rnro4snom/.mpn3spnrj2tr4nrj2trno3snom/2.2mp2npnrj2ur4nrj2urno2no2m/4.3mpnt3ut4nt3utno3m/7.mpv2tjv4nv2tjvom/7.mpn3v2w2x2n3vnom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mBz2wzno2m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp6npnom/10.mpno4mpnom/10.mpnom2.mnGom/10.mnGom2.H3GH/10.H3GH3.3H/11.3H','9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3nr16nr3no2m/mpn4sprn3r6n3rnro4snom/.mpn3spnrj2tr4nrj2trno3snom/2.2mp2npnrj2ur4nrj2urno2no2m/4.3mpnt3ut4nt3utno3m/7.mpv2tjv4nv2tjvom/7.mpn3v2w2x2n3vnom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mFz2wzno2m/11.m6B3m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp7nwom/10.mpno4mpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H'],
        right:['14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp10nr2no2m/5.mp2np8n3r4nom/4.mp3sp7nrjtr5nom/5.mp2np7nr2ur5nom/6.3mp7nv2uv5nxm/9.mp7n2vn5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/7.mno12nom/7.mno3mno3mnomnom/7.mnom.mnom.mnomnom/7.H2GH.mnom.mnoH2GH/8.2H2.H2GH.H2G3H/13.2H3.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp10nr2no2m/5.mp2np8n3r4nom/4.mp3sp7nrjtr5nom/5.mp2np7nr2ur5nom/6.3mp7nv2uv5nxm/9.mp7n2vn5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H','14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp10nr2no2m/5.mp2np8n3r4nom/4.mp3sp7nrjtr5nom/5.mp2np7nr2ur5nom/6.3mp7nv2uv5nxm/9.mp7n2vn5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp2no4no3nom/9.2mno3mnomnom/10.mnom.mnomnom/10.H2GH.H2Gmnom/11.2H3.3H2GH/19.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp10nr2no2m/5.mp2np8n3r4nom/4.mp3sp7nrjtr5nom/5.mp2np7nr2ur5nom/6.3mp7nv2uv5nxm/9.mp7n2vn5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H'],
        left:['14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp10nr2no2m/5.mp2np8n3r4nom/4.mp3sp7nrjtr5nom/5.mp2np7nr2ur5nom/6.3mp7nv2uv5nxm/9.mp7n2vn5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/7.mno12nom/7.mno3mno3mnomnom/7.mnom.mnom.mnomnom/7.H2GH.mnom.mnom2GH/8.2H2.H2GH.H2G3H/13.2H3.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp10nr2no2m/5.mp2np8n3r4nom/4.mp3sp7nrjtr5nom/5.mp2np7nr2ur5nom/6.3mp7nv2uv5nxm/9.mp7n2vn5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H','14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp10nr2no2m/5.mp2np8n3r4nom/4.mp3sp7nrjtr5nom/5.mp2np7nr2ur5nom/6.3mp7nv2uv5nxm/9.mp7n2vn5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp2no4no3nom/9.2mno3mnomnom/10.mnom.mnomnom/10.H2GH.H2GHnom/11.2H3.3H2GH/19.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp10nr2no2m/5.mp2np8n3r4nom/4.mp3sp7nrjtr5nom/5.mp2np7nr2ur5nom/6.3mp7nv2uv5nxm/9.mp7n2vn5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H'],
        up:['10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4op16n5onom/.mpn3op16n4onom/2.2mp2np16no2no2m/4.3mp16no3m/7.mp14nom/7.mp14nom/7.mn14onm/8.3mp8no3m/11.mB5no2m/10.mp6C2nom/9.mpnwnC2E4nom/9.mp3nCnC2nwno2F/9.mp6nw3nowzF/9.mp10nozF/10.m2nwn2w3nomF/10.mpnonwz3nom/10.mpnom2Fmpnom/10.mnGom2.mpnom/10.H3GH2.mnGom/11.3H3.H3GH/18.3H','9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4op16n5onom/.mpn3op16n4onom/2.2mp2np16no2no2m/4.3mp16no3m/7.mp14nom/7.mp14nom/7.mn14onm/8.3mp8no3m/11.2m5no2m/11.m6B3m/10.mp6C2nom/9.mpnwnC2E4nom/9.mp3nCnC2nwno2F/9.mp6nw3nowzF/9.mp10nozF/10.m2nwn2w3nomF/10.mp3nwz3nom/10.mpnom2Fmpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H','10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4op16n5onom/.mpn3op16n4onom/2.2mp2np16no2no2m/4.3mp16no3m/7.mp14nom/7.mp14nom/7.mn14onm/8.3mp8no3m/11.mB5no2m/10.mp6C2nom/9.mpnwnC2E4nom/9.mp3nCnC2nwno2F/9.mp6nw3nowzF/9.mp10nozF/10.m2nwn2w3nomF/10.mp3nwznpnom/10.mpnom2Fmpnom/10.mpnom2.mnGom/10.mnGom2.H3GH/10.H3GH3.3H/11.3H','9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4op16n5onom/.mpn3op16n4onom/2.2mp2np16no2no2m/4.3mp16no3m/7.mp14nom/7.mp14nom/7.mn14onm/8.3mp8no3m/11.2m5no2m/11.m6B3m/10.mp6C2nom/9.mpnwnC2E4nom/9.mp3nCnC2nwno2F/9.mp6nw3nowzF/9.mp10nozF/10.m2nwn2w3nomF/10.mp3nwz3nom/10.mpnom2Fmpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H'],
      },
      happy:{
        front:['10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4sp16no4snom/.mpn3spr14nro3snom/2.2mp2np2n3r6n3r2no2no2m/4.3mpnr3nr4nr3nrno3m/7.mp14nom/7.mp4n2w2x6nom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mBz2wzno2m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mpno5nwom/10.mpno4mpnom/10.mnGom2.mpnom/10.H3GH2.mnGom/11.3H3.H3GH/18.3H','9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4sp16no4snom/.mpn3spr14nro3snom/2.2mp2np2n3r6n3r2no2no2m/4.3mpnr3nr4nr3nrno3m/7.mp14nom/7.mp4n2w2x6nom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mFz2wzno2m/11.m6B3m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp7nwom/10.mpno4mpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H','10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4sp16no4snom/.mpn3spr14nro3snom/2.2mp2np2n3r6n3r2no2no2m/4.3mpnr3nr4nr3nrno3m/7.mp14nom/7.mp4n2w2x6nom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mBz2wzno2m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp6npnom/10.mpno4mpnom/10.mpnom2.mnGom/10.mnGom2.H3GH/10.H3GH3.3H/11.3H','9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4sp16no4snom/.mpn3spr14nro3snom/2.2mp2np2n3r6n3r2no2no2m/4.3mpnr3nr4nr3nrno3m/7.mp14nom/7.mp4n2w2x6nom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mFz2wzno2m/11.m6B3m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp7nwom/10.mpno4mpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H'],
        right:['14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np7n3r6nom/6.3mp6nr3nr5nxm/9.mp10n5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/7.mno12nom/7.mno3mno3mnomnom/7.mnom.mnom.mnomnom/7.H2GH.mnom.mnoH2GH/8.2H2.H2GH.H2G3H/13.2H3.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np7n3r6nom/6.3mp6nr3nr5nxm/9.mp10n5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H','14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np7n3r6nom/6.3mp6nr3nr5nxm/9.mp10n5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp2no4no3nom/9.2mno3mnomnom/10.mnom.mnomnom/10.H2GH.H2Gmnom/11.2H3.3H2GH/19.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np7n3r6nom/6.3mp6nr3nr5nxm/9.mp10n5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H'],
        left:['14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np7n3r6nom/6.3mp6nr3nr5nxm/9.mp10n5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/7.mno12nom/7.mno3mno3mnomnom/7.mnom.mnom.mnomnom/7.H2GH.mnom.mnom2GH/8.2H2.H2GH.H2G3H/13.2H3.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np7n3r6nom/6.3mp6nr3nr5nxm/9.mp10n5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H','14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np7n3r6nom/6.3mp6nr3nr5nxm/9.mp10n5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp2no4no3nom/9.2mno3mnomnom/10.mnom.mnomnom/10.H2GH.H2GHnom/11.2H3.3H2GH/19.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np7n3r6nom/6.3mp6nr3nr5nxm/9.mp10n5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H'],
      },
      sleep:{
        front:['10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4sp16no4snom/.mpn3sp16no3snom/2.2mp2np16no2no2m/4.3mp2r3nr4nr3n2ro3m/7.mpn3r6n3rnom/7.mp4n2w2x6nom/7.m3ynz5w3n3ym/8.3mpz2w2Az2no3m/11.mBz2wzno2m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mpno5nwom/10.mpno4mpnom/10.mnGom2.mpnom/10.H3GH2.mnGom/11.3H3.H3GH/18.3H','9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4sp16no4snom/.mpn3sp16no3snom/2.2mp2np16no2no2m/4.3mp2r3nr4nr3n2ro3m/7.mpn3r6n3rnom/7.mp4n2w2x6nom/7.m3ynz5w3n3ym/8.3mpz2w2Az2no3m/11.mFz2wzno2m/11.m6B3m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp7nwom/10.mpno4mpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H','10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4sp16no4snom/.mpn3sp16no3snom/2.2mp2np16no2no2m/4.3mp2r3nr4nr3n2ro3m/7.mpn3r6n3rnom/7.mp4n2w2x6nom/7.m3ynz5w3n3ym/8.3mpz2w2Az2no3m/11.mBz2wzno2m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp6npnom/10.mpno4mpnom/10.mpnom2.mnGom/10.mnGom2.H3GH/10.H3GH3.3H/11.3H','9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3np16no3no2m/mpn4sp16no4snom/.mpn3sp16no3snom/2.2mp2np16no2no2m/4.3mp2r3nr4nr3n2ro3m/7.mpn3r6n3rnom/7.mp4n2w2x6nom/7.m3ynz5w3n3ym/8.3mpz2w2Az2no3m/11.mFz2wzno2m/11.m6B3m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no2F/9.mp2n4w4nowzF/9.mp3n2w4nwozF/10.Fw8nomF/10.mp7nwom/10.mpno4mpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H'],
        right:['14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np16nom/6.3mp6nr3nr5nxm/9.mp6n3rn5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/7.mno12nom/7.mno3mno3mnomnom/7.mnom.mnom.mnomnom/7.H2GH.mnom.mnoH2GH/8.2H2.H2GH.H2G3H/13.2H3.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np16nom/6.3mp6nr3nr5nxm/9.mp6n3rn5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H','14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np16nom/6.3mp6nr3nr5nxm/9.mp6n3rn5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp2no4no3nom/9.2mno3mnomnom/10.mnom.mnomnom/10.H2GH.H2Gmnom/11.2H3.3H2GH/19.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np16nom/6.3mp6nr3nr5nxm/9.mp6n3rn5wom/9.mp5n2y2n6wm/10.mp8nz3w2Am/7.F3.mp8no2F2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.mp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H'],
        left:['14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np16nom/6.3mp6nr3nr5nxm/9.mp6n3rn5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/7.mno12nom/7.mno3mno3mnomnom/7.mnom.mnom.mnomnom/7.H2GH.mnom.mnom2GH/8.2H2.H2GH.H2G3H/13.2H3.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np16nom/6.3mp6nr3nr5nxm/9.mp6n3rn5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H','14.a/13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np16nom/6.3mp6nr3nr5nxm/9.mp6n3rn5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp2no4no3nom/9.2mno3mnomnom/10.mnom.mnomnom/10.H2GH.H2GHnom/11.2H3.3H2GH/19.2H','13.aba.a/12.abcgabe/12.ghilgkjm/10.2mljk2lklo2m/9.mp10nom/8.mp2n3q7nom/6.3mp13no2m/5.mp2np15nom/4.mp3sp16nom/5.mp2np16nom/6.3mp6nr3nr5nxm/9.mp6n3rn5wom/9.mp5n2y2n6wF/10.mp8nz3w2Am/7.F3.mp8nomF2m/6.FwF5mp4noBm/6.Fwzp8nCDCom/7.Fp2nw6nwnEnom/7.mp6nw6nom/7.mp3nw9nom/7.mp6nz2wz3nom/8.mp11nom/9.13m/9.mnonom.mnonom/9.mnonom.mnonom/9.mnonom.mnonom/9.H4GH.H4GH/10.4H3.4H'],
      },
    },
    sway:'10.a10.a/9.ab2a6.2aba/8.abcdba2e2.fbacba/9.ghi2g2jeg2kcba/8.gl2i2ljkjl2klim/8.ml2nl3nl3nlnom/7.mpn3q10nom/3.4mpn2q13no4m/.2mp3nr16nr3no2m/mpn4sprn3r6n3rnro4snom/.mpn3spnrj2tr4nrj2trno3snom/2.2mp2npnrj2ur4nrj2urno2no2m/4.3mpnt3ut4nt3utno3m/7.mpv2tjv4nv2tjvom/7.mpn3v2w2x2n3vnom/7.m3ynzwA2wA3n3ym/8.3mpz2w2Az2no3m/11.mBz2wzno2m/10.mp2CD3C2nom/9.mpw2nCEC4nom/9.mp2nzCwC4no3F/9.mp2n4w4no2wzF/9.mp3n2w4nwoz2F/10.Fw8nomF/10.mp7nwom/10.mpno4mpnom/10.mpnom2.mpnom/10.mnGom2.mnGom/10.H3GH2.H3GH/11.3H4.3H'
  };
  // jadu-art:end
  // miyu-art:start  Written by 아트원본/주민도트/미유/export_miyu.py from the hand-placed grids there; draw her there, not here.
  // Each frame carries its own outline. Rows are split by "/", a number repeats the next letter, "." is empty.
  const miyuInk={a:'#13102a',b:'#8a84cc',c:'#4a1638',d:'#2a2650',e:'#3e3a70',f:'#e682be',g:'#7a6650',h:'#b2468a',i:'#c07ab0',j:'#fff4dc',k:'#74265a',l:'#e3a3cf',m:'#5c57a0',n:'#1b1633',o:'#ffffff',p:'#6a4cc0',q:'#1f1640',r:'#9a7ff0',s:'#cdbcff',t:'#f2a1c4',u:'#e47fb0',v:'#cdb7e8',w:'#d8dcf0',x:'#e6d0a6',y:'#3a1f38'};
  // The bow colours (fill, light, shade, line); a ribbon she has been given replaces these four.
  const miyuBow=['#b2468a','#e682be','#74265a','#4a1638'];
  const miyuArt={
    front:{awake:'6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.amne2b18enameda/2.amne5n9e5nenameda/2.amen2o3pn7en2o3pndameda/2.amen2op2qn7en2op2qndameda/2.amep2r3qp7ep2r3qpdameda/2.amep2r2qop7ep2r2qopdameda/3.ams5rs7es5rs2ameda/4.am5s4et4e5s3ameda/3.a3um7evev4eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',happy:'6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.am2e2b18edameda/2.am22edameda/2.am22edameda/2.amn21enameda/2.am2e5n9e5nedameda/2.amen5en7en5endameda/3.am20ed2ameda/4.am9et8ed3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',sleep:'6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.am2e2b18edameda/2.am22edameda/2.am22edameda/2.am22edameda/2.am22edameda/2.amen5en7en5endameda/3.ame5n9e5nd2ameda/4.am9et8ed3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',shy:'6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.am2e2b18edameda/2.amn21enameda/2.amne5n9e5nenameda/2.amen5pn7en5pndameda/2.amepo4rp7epo4rpdameda/2.amepr2q2rp7epr2q2rpdameda/3.ams3q3s7es3q3s2ameda/3.aym5s4et4e5sy2ameda/2.aul2um6evev5edaul2umeda/3.a3u3am4ev3ed4a3uameda/4.3a3.am7eda3.3ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',surprised:'6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.am2e2b18edameda/2.am2e5n9e5nedameda/2.amen2o3pn7en2o3pndameda/2.amen2o3rn7en2o3rndameda/2.amep2r2qrp7ep2r2qrpdameda/2.amep2r2qrp7ep2r2qrpdameda/3.ams5rs7es5rs2ameda/4.am5s4et4e5s3ameda/3.a3um7en6eda3uameda/4.6am4en3ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',sad:'6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.am2e2b18edameda/2.am22edameda/2.am6e2n7e2n5edameda/2.am4e2non7eno2n3edameda/2.am2e2n2pon7eno2p2nedameda/2.amep2r2qrp7epr2q2rpdameda/3.ams2r2ors7esr2o2rs2ameda/4.am5s4et4e5s3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',sulky:'6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.am2e2b18edameda/2.am22edameda/2.am22edameda/2.amn21enameda/2.am8n7e8nameda/2.amep2op2qp7ep2op2qpdameda/3.ams3r2qs7es3r2qs2ameda/4.am5s4et4e5s3ameda/3.a3um8e2v4eda3uameda/4.6am8ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a'},
    right:{awake:'9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b9en6eda/.abedm12ene4n2eda/.abedm13en2opn3eda/.amedm13enop2q3eda/.amedm13epr3q3eda/.amedm13ep2rqo2eda/.amedam12es3rsedata/.amed2am8e3ue3sevava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',happy:'9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm20eda/.abedm21eda/.amedm12en8eda/.amedm13e4n4eda/.amedm12en4en2eda/.amedam18edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',sleep:'9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm20eda/.abedm21eda/.amedm21eda/.amedm21eda/.amedm12en4en2eda/.amedam12e4n2edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',shy:'9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm12en7eda/.abedm12ene4n3eda/.amedm13en3pn3eda/.amedm13epo2rp3eda/.amedm13epr2qr2eda/.amedam12es2q2sedata/.amed2am7e4ue3sedava/.ameda.2am6e3u3ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',surprised:'9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm14e4n2eda/.abedm13en2opn3eda/.amedm13eno2rn3eda/.amedm13ep2rqr3eda/.amedm13ep2rqr2eda/.amedam12es3rsedata/.amed2am8e3ue3sedava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',sad:'9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm20eda/.abedm13e2n6eda/.amedm13eno2n4eda/.amedm13eno2pn3eda/.amedm13ep2rqr2eda/.amedam12esr2osedata/.amed2am8e3ue3sedava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',sulky:'9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm20eda/.abedm21eda/.amedm12en8eda/.amedm12e6n3eda/.amedm13ep2o2q2eda/.amedam12es2rqsedata/.amed2am8e3ue3sedava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a'},
    left:{awake:'8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b9en6eda/.abedm12ene4n2eda/.abedm13en2opn3eda/.amedm13enop2q3eda/.amedm13epr3q3eda/.amedm13ep2rqo2eda/.amedam12es3rsedata/.amed2am8e3ue3sevava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',happy:'8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm20eda/.abedm21eda/.amedm12en8eda/.amedm13e4n4eda/.amedm12en4en2eda/.amedam18edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',sleep:'8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm20eda/.abedm21eda/.amedm21eda/.amedm21eda/.amedm12en4en2eda/.amedam12e4n2edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',shy:'8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm12en7eda/.abedm12ene4n3eda/.amedm13en3pn3eda/.amedm13epo2rp3eda/.amedm13epr2qr2eda/.amedam12es2q2sedata/.amed2am7e4ue3sedava/.ameda.2am6e3u3ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',surprised:'8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm14e4n2eda/.abedm13en2opn3eda/.amedm13eno2rn3eda/.amedm13ep2rqr3eda/.amedm13ep2rqr2eda/.amedam12es3rsedata/.amed2am8e3ue3sedava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',sad:'8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm20eda/.abedm13e2n6eda/.amedm13eno2n4eda/.amedm13eno2pn3eda/.amedm13ep2rqr2eda/.amedam12esr2osedata/.amed2am8e3ue3sedava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',sulky:'8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/4.3abe3i2e3a6da/3.a2beam13ed2a/2.a2bdm3e3b11eda/.abedme2b16eda/.abedm20eda/.abedm21eda/.amedm12en8eda/.amedm12e6n3eda/.amedm13ep2o2q2eda/.amedam12es2rqsedata/.amed2am8e3ue3sedava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am8eda/10.amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a'},
    up:{awake:'6.a17.a/5.aba.2c.2c9.ada/.4ab2ea2hg2fc7.a2eda/ae4b3ekhjhfc6.a3eda/de4b3ekhckhc5.a4eda/debab6e9a6eda/deb3am17ed2a/debam4e4b5e2b6eda/de2m2e2b18eda/de2m22eda/de2m22eda/de2m22eda/de2m22eda/de2m22eda/demam20eda/dem2am19da/dema.2am15d2a/dema3.3am8ed3a/adema5.am2e3w2eda/ad2ema3.am4eh4eda/.ad2ema2.am9eda/2.ad2ema.am9eda/3.ad2em2ame2m6eda/4.ad3eamem7eda/5.2ad2eam8eda/7.ad2em8eda/8.3amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a'},
    walk:{
      awake:{
        front:['6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.amne2b18enameda/2.amne5n9e5nenameda/2.amen2o3pn7en2o3pndameda/2.amen2op2qn7en2op2qndameda/2.amep2r3qp7ep2r3qpdameda/2.amep2r2qop7ep2r2qopdameda/3.ams5rs7es5rs2ameda/4.am5s4et4e5s3ameda/3.a3um7evev4eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.amed6ededa/10.amed3amed3a/10.a3da.ameda/11.3a2.a3da/17.3a','5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2eda/4.abi2ea6.cfhjhk2eid5a/4.abli2ea5.chkchkeilda3bea/3.abe3i2e9a2e3ied3bed/4.2am17ed4abed/3.am4e4b5e2b6ed2abed/2.amne2b18en2abed/2.amne5n9e5nen2amed/2.amen2o3pn7en2o3pnd2amed/2.amen2op2qn7en2op2qndameda/2.amep2r3qp7ep2r3qpdameda/2.amep2r2qop7ep2r2qopdameda/3.ams5rs7es5rs2ameda/4.am5s4et4e5s3ameda/3.a3um7evev4eda3uameda/4.6am3evev2ed3a.4ameda/10.10a7.ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a','6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.amne2b18enameda/2.amne5n9e5nenameda/2.amen2o3pn7en2o3pndameda/2.amen2op2qn7en2op2qndameda/2.amep2r3qp7ep2r3qpdameda/2.amep2r2qop7ep2r2qopdameda/3.ams5rs7es5rs2ameda/4.am5s4et4e5s3ameda/3.a3um7evev4eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am5eme2deda/10.amed3amed3a/10.ameda.a3da/10.a3da2.3a/11.3a','5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2eda/4.abi2ea6.cfhjhk2eid3a/4.abli2ea5.chkchkeild2bea/3.abe3i2e9a2e3iedbeda/4.2am17ed2abeda/3.am4e4b5e2b6edbeda/2.amne2b18enbeda/2.amne5n9e5nenmeda/2.amen2o3pn7en2o3pndmeda/2.amen2op2qn7en2op2qndameda/2.amep2r3qp7ep2r3qpdameda/2.amep2r2qop7ep2r2qopdameda/3.ams5rs7es5rs2ameda/4.am5s4et4e5s3ameda/3.a3um7evev4eda3uameda/4.6am3evev2ed3a.4ameda/10.10a7.ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a'],
        right:['9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/5.2abe3i2e3a6da/4.a2bem13ed2a/3.a2bm3e3b11eda/2.abeme2b9en6eda/2.abem12ene4n2eda/2.abem13en2opn3eda/2.amem13enop2q3eda/.amedm13epr3q3eda/.amedm13ep2rqo2eda/.amedam12es3rsedata/.amed2am8e3ue3sevava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.2amed7eda/9.amed6ameda/9.a3da4.ameda/10.3a5.a3da/19.3a','8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b9en6eda/.abedm12ene4n2eda/.abedm13en2opn3eda/.abedm13enop2q3eda/.amedm13epr3q3eda/.amedm13ep2rqo2eda/.amedam12es3rsedata/.amed2am8e3ue3sevava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a','9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/3.4abe3i2e3a6da/2.a2be2am13ed2a/.a2bdbm3e3b11eda/abedame2b9en6eda/abedam12ene4n2eda/abedam13en2opn3eda/amedam13enop2q3eda/.amedm13epr3q3eda/.amedm13ep2rqo2eda/.amedam12es3rsedata/.amed2am8e3ue3sevava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am4emededa/11.2am2amed2a/12.am2a3da/12.a3d3a/13.3a','8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b9en6eda/.abedm12ene4n2eda/.abedm13en2opn3eda/.abedm13enop2q3eda/.amedm13epr3q3eda/.amedm13ep2rqo2eda/.amedam12es3rsedata/.amed2am8e3ue3sevava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a'],
        left:['8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/5.2abe3i2e3a6da/4.a2bem13ed2a/3.a2bm3e3b11eda/2.abeme2b9en6eda/2.abem12ene4n2eda/2.abem13en2opn3eda/2.amem13enop2q3eda/.amedm13epr3q3eda/.amedm13ep2rqo2eda/.amedam12es3rsedata/.amed2am8e3ue3sevava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.2amed7eda/9.amed6ameda/9.a3da4.ameda/10.3a5.a3da/19.3a','8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b9en6eda/.abedm12ene4n2eda/.abedm13en2opn3eda/.abedm13enop2q3eda/.amedm13epr3q3eda/.amedm13ep2rqo2eda/.amedam12es3rsedata/.amed2am8e3ue3sevava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a','8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/3.4abe3i2e3a6da/2.a2be2am13ed2a/.a2bdbm3e3b11eda/abedame2b9en6eda/abedam12ene4n2eda/abedam13en2opn3eda/amedam13enop2q3eda/.amedm13epr3q3eda/.amedm13ep2rqo2eda/.amedam12es3rsedata/.amed2am8e3ue3sevava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am4emededa/11.2am2amed2a/12.am2a3da/12.a3d3a/13.3a','8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b9en6eda/.abedm12ene4n2eda/.abedm13en2opn3eda/.abedm13enop2q3eda/.amedm13epr3q3eda/.amedm13ep2rqo2eda/.amedam12es3rsedata/.amed2am8e3ue3sevava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a'],
        up:['6.a17.a/5.aba.2c.2c9.ada/.4ab2ea2hg2fc7.a2eda/ae4b3ekhjhfc6.a3eda/de4b3ekhckhc5.a4eda/debab6e9a6eda/deb3am17ed2a/debam4e4b5e2b6eda/de2m2e2b18eda/de2m22eda/de2m22eda/de2m22eda/de2m22eda/de2m22eda/demam20eda/dem2am19da/dema.2am15d2a/dema3.3am8ed3a/adema5.am2e3w2eda/ad2ema3.am4eh4eda/.ad2ema2.am9eda/2.ad2ema.am9eda/3.ad2em2ame2m6eda/4.ad3eamem7eda/5.2ad2eam8eda/7.ad2emed6eda/8.3amed3ameda/10.a3da.ameda/11.3a2.a3da/17.3a','5.aba.2c.2c9.ada/4.ab2ea2hg2fc7.a2eda/5ab3ekhjhfc6.a3eda/e3bab3ekhckhc5.a4eda/e4b6e9a6eda/eb4am17ed2a/eb2am4e4b5e2b6eda/ebam2e2b18eda/emam22eda/emam22eda/de2m22eda/de2m22eda/de2m22eda/demam20eda/dem2am19da/dema.2am15d2a/dema3.3am8ed3a/dema6.10a/adema5.am2e3w2eda/ad2ema3.am4eh4eda/.ad2ema2.am9eda/2.ad2ema.am9eda/3.ad2em2ame2m6eda/4.ad3eamem7eda/5.2ad2eam8eda/7.ad2em8eda/8.3amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a','6.a17.a/5.aba.2c.2c9.ada/.4ab2ea2hg2fc7.a2eda/ae4b3ekhjhfc6.a3eda/de4b3ekhckhc5.a4eda/debab6e9a6eda/deb3am17ed2a/debam4e4b5e2b6eda/de2m2e2b18eda/de2m22eda/de2m22eda/de2m22eda/de2m22eda/de2m22eda/demam20eda/dem2am19da/dema.2am15d2a/dema3.3am8ed3a/adema5.am2e3w2eda/ad2ema3.am4eh4eda/.ad2ema2.am9eda/2.ad2ema.am9eda/3.ad2em2ame2m6eda/4.ad3eamem7eda/5.2ad2eam8eda/7.ad2em5eme2da/8.3amed3ameda/10.ameda.a3da/10.a3da2.3a/11.3a','5.aba.2c.2c9.ada/4.ab2ea2hg2fc7.a2eda/2.3ab3ekhjhfc6.a3eda/.ae3b3ekhckhc5.a4eda/ade2b6e9a6eda/adeb2am17ed2a/adebm4e4b5e2b6eda/adem2e2b18eda/adem22eda/adem22eda/de2m22eda/de2m22eda/de2m22eda/demam20eda/dem2am19da/dema.2am15d2a/dema3.3am8ed3a/dema6.10a/adema5.am2e3w2eda/ad2ema3.am4eh4eda/.ad2ema2.am9eda/2.ad2ema.am9eda/3.ad2em2ame2m6eda/4.ad3eamem7eda/5.2ad2eam8eda/7.ad2em8eda/8.3amed3ameda/10.ameda.ameda/10.a3da.a3da/11.3a3.3a'],
      },
      happy:{
        front:['6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.am2e2b18edameda/2.am22edameda/2.am22edameda/2.amn21enameda/2.am2e5n9e5nedameda/2.amen5en7en5endameda/3.am20ed2ameda/4.am9et8ed3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.amed6ededa/10.amed3amed3a/10.a3da.ameda/11.3a2.a3da/17.3a','5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2eda/4.abi2ea6.cfhjhk2eid5a/4.abli2ea5.chkchkeilda3bea/3.abe3i2e9a2e3ied3bed/4.2am17ed4abed/3.am4e4b5e2b6ed2abed/2.am2e2b18ed2abed/2.am22ed2amed/2.am22ed2amed/2.amn21enameda/2.am2e5n9e5nedameda/2.amen5en7en5endameda/3.am20ed2ameda/4.am9et8ed3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.10a7.ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a','6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.am2e2b18edameda/2.am22edameda/2.am22edameda/2.amn21enameda/2.am2e5n9e5nedameda/2.amen5en7en5endameda/3.am20ed2ameda/4.am9et8ed3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am5eme2deda/10.amed3amed3a/10.ameda.a3da/10.a3da2.3a/11.3a','5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2eda/4.abi2ea6.cfhjhk2eid3a/4.abli2ea5.chkchkeild2bea/3.abe3i2e9a2e3iedbeda/4.2am17ed2abeda/3.am4e4b5e2b6edbeda/2.am2e2b18edbeda/2.am22edmeda/2.am22edmeda/2.amn21enameda/2.am2e5n9e5nedameda/2.amen5en7en5endameda/3.am20ed2ameda/4.am9et8ed3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.10a7.ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a'],
        right:['9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/5.2abe3i2e3a6da/4.a2bem13ed2a/3.a2bm3e3b11eda/2.abeme2b16eda/2.abem20eda/2.abem21eda/2.amem12en8eda/.amedm13e4n4eda/.amedm12en4en2eda/.amedam18edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.2amed7eda/9.amed6ameda/9.a3da4.ameda/10.3a5.a3da/19.3a','8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b16eda/.abedm20eda/.abedm21eda/.abedm12en8eda/.amedm13e4n4eda/.amedm12en4en2eda/.amedam18edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a','9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/3.4abe3i2e3a6da/2.a2be2am13ed2a/.a2bdbm3e3b11eda/abedame2b16eda/abedam20eda/abedam21eda/amedam12en8eda/.amedm13e4n4eda/.amedm12en4en2eda/.amedam18edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am4emededa/11.2am2amed2a/12.am2a3da/12.a3d3a/13.3a','8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b16eda/.abedm20eda/.abedm21eda/.abedm12en8eda/.amedm13e4n4eda/.amedm12en4en2eda/.amedam18edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a'],
        left:['8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/5.2abe3i2e3a6da/4.a2bem13ed2a/3.a2bm3e3b11eda/2.abeme2b16eda/2.abem20eda/2.abem21eda/2.amem12en8eda/.amedm13e4n4eda/.amedm12en4en2eda/.amedam18edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.2amed7eda/9.amed6ameda/9.a3da4.ameda/10.3a5.a3da/19.3a','8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b16eda/.abedm20eda/.abedm21eda/.abedm12en8eda/.amedm13e4n4eda/.amedm12en4en2eda/.amedam18edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a','8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/3.4abe3i2e3a6da/2.a2be2am13ed2a/.a2bdbm3e3b11eda/abedame2b16eda/abedam20eda/abedam21eda/amedam12en8eda/.amedm13e4n4eda/.amedm12en4en2eda/.amedam18edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am4emededa/11.2am2amed2a/12.am2a3da/12.a3d3a/13.3a','8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b16eda/.abedm20eda/.abedm21eda/.abedm12en8eda/.amedm13e4n4eda/.amedm12en4en2eda/.amedam18edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a'],
      },
      sleep:{
        front:['6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.am2e2b18edameda/2.am22edameda/2.am22edameda/2.am22edameda/2.am22edameda/2.amen5en7en5endameda/3.ame5n9e5nd2ameda/4.am9et8ed3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.amed6ededa/10.amed3amed3a/10.a3da.ameda/11.3a2.a3da/17.3a','5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2eda/4.abi2ea6.cfhjhk2eid5a/4.abli2ea5.chkchkeilda3bea/3.abe3i2e9a2e3ied3bed/4.2am17ed4abed/3.am4e4b5e2b6ed2abed/2.am2e2b18ed2abed/2.am22ed2amed/2.am22ed2amed/2.am22edameda/2.am22edameda/2.amen5en7en5endameda/3.ame5n9e5nd2ameda/4.am9et8ed3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.10a7.ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a','6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed4a/4.abi2ea6.cfhjhk2eid3bea/4.abli2ea5.chkchkeild3beda/3.abe3i2e9a2e3iedabeda/4.2am17ed3abeda/3.am4e4b5e2b6edabeda/2.am2e2b18edameda/2.am22edameda/2.am22edameda/2.am22edameda/2.am22edameda/2.amen5en7en5endameda/3.ame5n9e5nd2ameda/4.am9et8ed3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am5eme2deda/10.amed3amed3a/10.ameda.a3da/10.a3da2.3a/11.3a','5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2eda/4.abi2ea6.cfhjhk2eid3a/4.abli2ea5.chkchkeild2bea/3.abe3i2e9a2e3iedbeda/4.2am17ed2abeda/3.am4e4b5e2b6edbeda/2.am2e2b18edbeda/2.am22edmeda/2.am22edmeda/2.am22edameda/2.am22edameda/2.amen5en7en5endameda/3.ame5n9e5nd2ameda/4.am9et8ed3ameda/3.a3um7ev6eda3uameda/4.6am3evev2ed3a.4ameda/10.10a7.ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a'],
        right:['9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/5.2abe3i2e3a6da/4.a2bem13ed2a/3.a2bm3e3b11eda/2.abeme2b16eda/2.abem20eda/2.abem21eda/2.amem21eda/.amedm21eda/.amedm12en4en2eda/.amedam12e4n2edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.2amed7eda/9.amed6ameda/9.a3da4.ameda/10.3a5.a3da/19.3a','8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b16eda/.abedm20eda/.abedm21eda/.abedm21eda/.amedm21eda/.amedm12en4en2eda/.amedam12e4n2edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a','9.a9.2c/8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/3.4abe3i2e3a6da/2.a2be2am13ed2a/.a2bdbm3e3b11eda/abedame2b16eda/abedam20eda/abedam21eda/amedam21eda/.amedm21eda/.amedm12en4en2eda/.amedam12e4n2edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am4emededa/11.2am2amed2a/12.am2a3da/12.a3d3a/13.3a','8.aba7.cfh2c/7.ab2ea6.adjhkc/7.abi2ea4.a3dac/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b16eda/.abedm20eda/.abedm21eda/.abedm21eda/.amedm21eda/.amedm12en4en2eda/.amedam12e4n2edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a'],
        left:['8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/5.2abe3i2e3a6da/4.a2bem13ed2a/3.a2bm3e3b11eda/2.abeme2b16eda/2.abem20eda/2.abem21eda/2.amem21eda/.amedm21eda/.amedm12en4en2eda/.amedam12e4n2edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.2amed7eda/9.amed6ameda/9.a3da4.ameda/10.3a5.a3da/19.3a','8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b16eda/.abedm20eda/.abedm21eda/.abedm21eda/.amedm21eda/.amedm12en4en2eda/.amedam12e4n2edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a','8.c2hg2fc/8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/3.4abe3i2e3a6da/2.a2be2am13ed2a/.a2bdbm3e3b11eda/abedame2b16eda/abedam20eda/abedam21eda/amedam21eda/.amedm21eda/.amedm12en4en2eda/.amedam12e4n2edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/2.ameda3.am8eda/2.ameda2.am4e4w2eda/3.am2ea.am7ej2eda/4.am2e2am10eda/5.am2eam10eda/6.am2em10eda/7.a3em8eda/8.3am4emededa/11.2am2amed2a/12.am2a3da/12.a3d3a/13.3a','8.akhjhfc4.a/7.abkhakhc3.ada/7.abi2eac3.a3da/7.ab2i2ea3.a4da/6.abe3i2e3a6da/4.4am13ed2a/3.a2bm3e3b11eda/2.a2bme2b16eda/.abedm20eda/.abedm21eda/.abedm21eda/.amedm21eda/.amedm12en4en2eda/.amedam12e4n2edata/.amed2am8e3u5edava/.ameda.2am12ed2ava/.ameda3.3am6ed3a2.a/.ameda4.am8eda/2.ameda2.am4e4w2eda/2.ameda2.am7ej2eda/3.am2ea.am10eda/4.am2e2am10eda/5.am2eam10eda/6.am2eam8eda/7.a3em8eda/8.13a/11.amea.ameda/11.amea.ameda/11.a3d2a3da/12.3a2.3a'],
      },
    },
    sway:'6.a17.a/5.aba9.2c.2c.ada/4.ab2ea7.c2fg2ha2ed5a/4.abi2ea6.cfhjhk2eida3bea/4.abli2ea5.chkchkeilda3bed/3.abe3i2e9a2e3ied2abed/4.2am17ed2a.abed/3.am4e4b5e2b6ed2abed/2.amne2b18en2amed/2.amne5n9e5nen2amed/2.amen2o3pn7en2o3pndameda/2.amen2op2qn7en2op2qndameda/2.amep2r3qp7ep2r3qpdameda/2.amep2r2qop7ep2r2qopdameda/3.ams5rs7es5rs2ameda/4.am5s4et4e5s3ameda/3.a3um7evev4eda3uameda/4.6am3evev2ed3a.4ameda/10.am7eda5.ameda/9.am2e4w3eda3.am2eda/9.am3ejx4eda2.am2eda/9.am9eda.am2eda/9.ame2m6ed2am2eda/9.amem7eda3eda/10.am8ed2ed2a/10.am8ededa/10.amed3amed3a/10.ameda.ameda/10.a3da.a3da/11.3a3.3a',
    portrait:{awake:'24.4c.4c/7.2a14.c3fhg3hkc2a/6.abea12.c2f3hj3hkaeda/6.abea12.cf4h2j2hkaeda/6.ab2ea12.c3hkckhka2eda/5.ab3ea13.chkc.ckca3eda/5.abei2ea13.2c3.ca2eieda/5.abe2i2ea17.a2e2ieda/4.abe3i2ea3.10a4.a2e3ieda/4.abe4i2e3a2m6e2d4a2e4ieda/4.abe5i2m14e2de5ieda/3.ab5e2m3b15e2d6eda/4.4a2m3b19e2d5a/6.am3b22e2da/4.2a3b25e2d2a/3.an2me6n14e6ne2dna/3.amne2n4p2n12e2n4p2nenda/2.a2men3o5pn10en3o5pne2da/2.a2men3o2p3qn10en3o2p3qne2da/.a2m2ep2orp4qp10ep2orp4qp2e2da/.a2m2ep4r4qp10ep4r4qp2e2da/.a2m2ep4r3qop10ep4r3qop2e2da/.a2m2es5r2qrs10es5r2qrs2e2da/.a2m3e2s4r2s12e2s4r2s3e2da/.a2m4e6s14e6s4e2da/.a2m34e2da/.a2m16e2t16e2da/2.am5u11e2v2ev8e5uda/2.a2m14ev2e2v13e2da/3.a2m12ev4ev12e2da/4.a2m28e2da/5.a2m26e2da/6.a2m24e2da/7.a2m22e2da/8.2a2m18e2d2a/10.2a2m14e2d2a/12.4a2m6e2d4a/16.10a//17.8a/14.3am6ed3a/12.2am12ed2a/10.2am2e12w2ed2a/9.am9ejx9eda/8.am10ejx10eda/7.am24eda/7.am24eda/6.am26eda',happy:'24.4c.4c/7.2a14.c3fhg3hkc2a/6.abea12.c2f3hj3hkaeda/6.abea12.cf4h2j2hkaeda/6.ab2ea12.c3hkckhka2eda/5.ab3ea13.chkc.ckca3eda/5.abei2ea13.2c3.ca2eieda/5.abe2i2ea17.a2e2ieda/4.abe3i2ea3.10a4.a2e3ieda/4.abe4i2e3a2m6e2d4a2e4ieda/4.abe5i2m14e2de5ieda/3.ab5e2m3b15e2d6eda/4.4a2m3b19e2d5a/6.am3b22e2da/5.a3b25e2da/4.a2m28e2da/3.a2m30e2da/2.a2m32e2da/2.a2mn30en2da/.a2m4e6n14e6n4e2da/.a2m3en6en12en6en3e2da/.a2m2en8en10en8en2e2da/.a2m34e2da/.a2m34e2da/.a2m34e2da/.a2m34e2da/.a2m16e2t16e2da/2.am5u11e2v11e5uda/2.a2m14ev2ev14e2da/3.a2m12ev4ev12e2da/4.a2m28e2da/5.a2m26e2da/6.a2m24e2da/7.a2m22e2da/8.2a2m18e2d2a/10.2a2m14e2d2a/12.4a2m6e2d4a/16.10a//17.8a/14.3am6ed3a/12.2am12ed2a/10.2am2e12w2ed2a/9.am9ejx9eda/8.am10ejx10eda/7.am24eda/7.am24eda/6.am26eda',sleep:'24.4c.4c/7.2a14.c3fhg3hkc2a/6.abea12.c2f3hj3hkaeda/6.abea12.cf4h2j2hkaeda/6.ab2ea12.c3hkckhka2eda/5.ab3ea13.chkc.ckca3eda/5.abei2ea13.2c3.ca2eieda/5.abe2i2ea17.a2e2ieda/4.abe3i2ea3.10a4.a2e3ieda/4.abe4i2e3a2m6e2d4a2e4ieda/4.abe5i2m14e2de5ieda/3.ab5e2m3b15e2d6eda/4.4a2m3b19e2d5a/6.am3b22e2da/5.a3b25e2da/4.a2m28e2da/3.a2m30e2da/2.a2m32e2da/2.a2m32e2da/.a2m34e2da/.a2m2en8en10en8en2e2da/.a2m3en6en12en6en3e2da/.a2m4e6n14e6n4e2da/.a2m34e2da/.a2m34e2da/.a2m34e2da/.a2m16e2t16e2da/2.am5u11e2v11e5uda/2.a2m14ev2ev14e2da/3.a2m12ev4ev12e2da/4.a2m28e2da/5.a2m26e2da/6.a2m24e2da/7.a2m22e2da/8.2a2m18e2d2a/10.2a2m14e2d2a/12.4a2m6e2d4a/16.10a//17.8a/14.3am6ed3a/12.2am12ed2a/10.2am2e12w2ed2a/9.am9ejx9eda/8.am10ejx10eda/7.am24eda/7.am24eda/6.am26eda',shy:'24.4c.4c/7.2a14.c3fhg3hkc2a/6.abea12.c2f3hj3hkaeda/6.abea12.cf4h2j2hkaeda/6.ab2ea12.c3hkckhka2eda/5.ab3ea13.chkc.ckca3eda/5.abei2ea13.2c3.ca2eieda/5.abe2i2ea17.a2e2ieda/4.abe3i2ea3.10a4.a2e3ieda/4.abe4i2e3a2m6e2d4a2e4ieda/4.abe5i2m14e2de5ieda/3.ab5e2m3b15e2d6eda/4.4a2m3b19e2d5a/6.am3b22e2da/5.a3b25e2da/4.a2m28e2da/3.a2m30e2da/2.amn3e6n14e6n3enda/2.a2mne2n4p2n12e2n4p2nen2da/.a2m2en3o5pn10en3o5pn2e2da/.a2m2epo3q4rp10epo3q4rp2e2da/.a2m2es4q4rs10es4q4rs2e2da/.a2m3e8s12e8s3e2da/.a2m4e6s14e6s4e2da/.a2m34e2da/.a2m34e2da/.amulul2u11e2t11eulul2uda/2.a6u24e6ua/2.a6u8eve2ve2v9e6ua/3.a2m12ev2ev2ev11e2da/4.a2m28e2da/5.a2m26e2da/6.a2m24e2da/7.a2m22e2da/8.2a2m18e2d2a/10.2a2m14e2d2a/12.4a2m6e2d4a/16.10a//17.8a/14.3am6ed3a/12.2am12ed2a/10.2am2e12w2ed2a/9.am9ejx9eda/8.am10ejx10eda/7.am24eda/7.am24eda/6.am26eda',surprised:'24.4c.4c/7.2a14.c3fhg3hkc2a/6.abea12.c2f3hj3hkaeda/6.abea12.cf4h2j2hkaeda/6.ab2ea12.c3hkckhka2eda/5.ab3ea13.chkc.ckca3eda/5.abei2ea13.2c3.ca2eieda/5.abe2i2ea17.a2e2ieda/4.abe3i2ea3.10a4.a2e3ieda/4.abe4i2e3a2m6e2d4a2e4ieda/4.abe5i2m14e2de5ieda/3.ab5e2m3b15e2d6eda/4.4a2m3b19e2d5a/6.am3b22e2da/5.a3b25e2da/4.a2me6n14e6ne2da/3.a2me2n4p2n12e2n4p2ne2da/2.a2men3o5pn10en3o5pne2da/2.a2men3o5rn10en3o5rne2da/.a2m2ep2o2r2q2rp10ep2o2r2q2rp2e2da/.a2m2ep3r3q2rp10ep3r3q2rp2e2da/.a2m2ep4r2q2rp10ep4r2q2rp2e2da/.a2m2es8rs10es8rs2e2da/.a2m3e2s4r2s12e2s4r2s3e2da/.a2m4e6s14e6s4e2da/.a2m34e2da/.a2m16e2t16e2da/2.am5u24e5uda/2.a2m14e4n14e2da/3.a2m13en2vn13e2da/4.a2m12e4n12e2da/5.a2m26e2da/6.a2m24e2da/7.a2m22e2da/8.2a2m18e2d2a/10.2a2m14e2d2a/12.4a2m6e2d4a/16.10a//17.8a/14.3am6ed3a/12.2am12ed2a/10.2am2e12w2ed2a/9.am9ejx9eda/8.am10ejx10eda/7.am24eda/7.am24eda/6.am26eda',sad:'24.4c.4c/7.2a14.c3fhg3hkc2a/6.abea12.c2f3hj3hkaeda/6.abea12.cf4h2j2hkaeda/6.ab2ea12.c3hkckhka2eda/5.ab3ea13.chkc.ckca3eda/5.abei2ea13.2c3.ca2eieda/5.abe2i2ea17.a2e2ieda/4.abe3i2ea3.10a4.a2e3ieda/4.abe4i2e3a2m6e2d4a2e4ieda/4.abe5i2m14e2de5ieda/3.ab5e2m3b15e2d6eda/4.4a2m3b19e2d5a/6.am3b22e2da/5.a3b25e2da/4.a2m28e2da/3.a2m8e2n10e2n8e2da/2.a2m7e2non10eno2n7e2da/2.a2m5e2n2pon10eno2p2n5e2da/.a2m4e2n5pn10en5p2n4e2da/.a2m2epo2rp4qp10ep4qp2rop2e2da/.a2m2ep4r4qp10ep4q4rp2e2da/.a2m2es5r2qrs10esr2q5rs2e2da/.a2m3e2sro2r2s12e2s2ror2s3e2da/.a2m4e3so2s14e2so3s4e2da/.a2m34e2da/.a2m16e2t16e2da/2.am5u24e5uda/2.a2m14e4v14e2da/3.a2m12ev4ev12e2da/4.a2m28e2da/5.a2m26e2da/6.a2m24e2da/7.a2m22e2da/8.2a2m18e2d2a/10.2a2m14e2d2a/12.4a2m6e2d4a/16.10a//17.8a/14.3am6ed3a/12.2am12ed2a/10.2am2e12w2ed2a/9.am9ejx9eda/8.am10ejx10eda/7.am24eda/7.am24eda/6.am26eda',sulky:'24.4c.4c/7.2a14.c3fhg3hkc2a/6.abea12.c2f3hj3hkaeda/6.abea12.cf4h2j2hkaeda/6.ab2ea12.c3hkckhka2eda/5.ab3ea13.chkc.ckca3eda/5.abei2ea13.2c3.ca2eieda/5.abe2i2ea17.a2e2ieda/4.abe3i2ea3.10a4.a2e3ieda/4.abe4i2e3a2m6e2d4a2e4ieda/4.abe5i2m14e2de5ieda/3.ab5e2m3b15e2d6eda/4.4a2m3b19e2d5a/6.am3b22e2da/5.a3b25e2da/4.a2m28e2da/3.a2m30e2da/2.a2m32e2da/2.amn32enda/.a2me11n10e11ne2da/.a2m2ep3op4qp10ep3op4qp2e2da/.a2m2es4r3qrs10es4r3qrs2e2da/.a2m3e8s12e8s3e2da/.a2m34e2da/.a2m34e2da/.a2m34e2da/.a2m16e2t16e2da/2.am5u15ev8e5uda/2.a2m16e3v13e2da/3.a2m30e2da/4.a2m28e2da/5.a2m26e2da/6.a2m24e2da/7.a2m22e2da/8.2a2m18e2d2a/10.2a2m14e2d2a/12.4a2m6e2d4a/16.10a//17.8a/14.3am6ed3a/12.2am12ed2a/10.2am2e12w2ed2a/9.am9ejx9eda/8.am10ejx10eda/7.am24eda/7.am24eda/6.am26eda'}
  };
  // miyu-art:end
  const list = [
    {id:'mugi',name:'무기',detail:'고개를 끄덕일 때마다 무청이 반 박자 늦게 따라와요.',reaction:'잎사귀 두 장이 번갈아 까딱거려요.'},
    {id:'bami',name:'밤이',detail:'한쪽 귀가 자꾸 접혀요. 오늘도 그냥 두기로 했어요.',reaction:'접힌 귀가 잠깐 쫑긋 섰어요.'},
    {id:'nabi',name:'나비',detail:'양말 신은 앞발로 이불 귀퉁이를 꾹꾹 눌러요.',reaction:'앞발 하나가 손등을 꾹 눌러요.'},
    {id:'dori',name:'도리',detail:'베개 밑에서 파란 손수건을 찾아 목에 둘렀어요.',reaction:'날개로 손수건 매듭을 고쳐요.'},
    {id:'tori',name:'토리',detail:'도토리 모자가 삐뚤어져도 꽤 마음에 드나 봐요.',reaction:'모자를 슬쩍 들어 인사해요.'},
    {id:'nunu',name:'누누',detail:'곱슬 이마에 베개 자국이 하나 더 생겼어요.',reaction:'이마 털이 손끝에 폭 닿아요.'},
    {id:'bibi',name:'비비',detail:'바닷가에서 주운 초록 유리 조각을 꼭 쥐고 있어요.',reaction:'손바닥에 초록 유리를 올려줘요.'},
    {id:'dot',name:'도트',detail:'작은 가방에 버섯 갓에서 떨어진 빗방울을 담아요.',reaction:'갓 끝에서 빗방울이 톡 떨어져요.'},
    {id:'podo',name:'포도',detail:'목도리가 조금 길어서 날개 끝까지 덮여요.',reaction:'목도리 밖으로 한쪽 날개가 쏙 나와요.'},
    {id:'sori',name:'소리',detail:'한가한 날에는 베개 한쪽을 건너는 데 오후를 다 써요.',reaction:'더듬이 두 개가 천천히 이쪽을 봐요.'},
    // New residents are only ever added at the end, so every earlier column, save and photo keeps its place.
    {id:'miyu',name:'미유',detail:'나가기 전에 거울 앞에서 귀의 리본 각도를 한 번 더 고쳐요.',reaction:'꼬리 끝이 천천히 한 번 말려요.'},
    {id:'jadu',name:'자두',detail:'꽃관에 꽂을 꽃을 고르느라 아침 산책이 자꾸 길어져요.',reaction:'꽃관에서 꽃잎 하나가 살랑 떨어져요.'}
  ];
  // Miyu is painted from her finished grids (miyu-art above) with her own outline, from every side.
  // The ribbon she wears can be one she was given (KkulThings.worn): its four colours replace the velvet bow's.
  const ribbons={rose:['#e98fb4','#ffc6dc','#b8577f','#6e2d4a'],sky:['#7fb6e0','#c9e6fa','#4d7fae','#24405e'],cream:['#eadcbc','#fffaf0','#c4ad86','#6e5c44']};
  let wearing=()=>'';
  function worn(){let k='';try{k=wearing('miyu')||'';}catch(_){k='';}return Object.hasOwn(ribbons,k)?k:'';}
  function paintGrid(rect,code,tint='',ink=miyuInk){
    const swap=tint?new Map(miyuBow.map((c,i)=>[c,ribbons[tint][i]])):null;
    code.split('/').forEach((row,y)=>{
      let x=0;
      for(const m of row.matchAll(/(\d*)(.)/g)){const n=+m[1]||1;if(m[2]!=='.'){const c=ink[m[2]];rect(swap?.get(c)||c,x,y,n);}x+=n;}
    });
  }
  // Her own faces: the shared awake, happy and sleep, and shy, surprised, sad and sulky, which only she has.
  const miyuFaces=['awake','happy','sleep','shy','surprised','sad','sulky'];
  // Residents drawn from finished grids, each with its own palette: Miyu and Jadu.
  const gridArt={miyu:miyuArt,jadu:jaduArt},gridInk={miyu:miyuInk,jadu:jaduInk};
  const gridStill=(id,view,pose)=>{const art=gridArt[id],set=art[view]||art.front;return set[pose]||set.awake;};
  const miyuStill=(view,pose)=>gridStill('miyu',view,pose);
  function miyu(p,pose){paintGrid(p.rect,miyuStill('front',pose),worn());}
  function jadu(p,pose){paintGrid(p.rect,gridStill('jadu','front',pose),'',jaduInk);}
  const artwork = {mugi:radish,bami:rabbit,nabi:cat,dori:duck,tori:acorn,nunu:sheep,bibi:otter,dot:mushroom,podo:penguin,sori:snail,miyu,jadu};
  const cast = {
    mugi:['무','#fff0d6','비대칭 무청 두 장','dot'],
    bami:['토끼','#f9cbb1','오른쪽으로 접힌 귀','podo'],
    nabi:['고양이','#958793','크림색 앞발과 꼬리 끝','tori'],
    dori:['오리','#ffe3a1','푸른 손수건','bibi'],
    tori:['도토리','#e5ae77','기울어진 갈색 모자','nabi'],
    nunu:['양','#fff1d4','이마에 내려온 곱슬 털','sori'],
    bibi:['수달','#d3af90','두 앞발에 쥔 초록 바다유리','dori'],
    dot:['버섯','#dc9186','크림색 점박이 갓과 작은 가방','mugi'],
    podo:['펭귄','#a39bad','하늘색 줄무늬가 있는 파란 목도리','bami'],
    sori:['달팽이','#c6cbad','장밋빛 나선 껍데기','nunu'],
    // Her own friend in the pairs is the flower deer still to come; until then the board asks 밤이, whom she greets first.
    miyu:['고양이','#3e3a70','왼쪽 귀의 벨벳 리본과 목의 진주','jadu'],
    jadu:['꽃사슴','#d99a78','작은 뿔에 감은 꽃관과 민트색 리본','miyu']
  };
  const columns=new Map();
  list.forEach((pal,col)=>{
    const [species,color,signature,companion]=cast[pal.id];
    Object.assign(pal,{species,color,signature,companion,assetId:'resident/'+pal.id+'/v1',column:col});
    Object.freeze(pal);
    columns.set(pal.id,col);
  });
  Object.freeze(list);
  // The PNG ships in the WebView bundle. The original pixel masters below draw the
  // exact same tile synchronously while the image is decoding or if decoding fails.
  // Local file URLs have opaque origins in Chromium. Drawing a file image can
  // taint a shared photo canvas; the native commands keep those photos exportable.
  const atlas=typeof Image==='function' && typeof location!=='undefined' && /^https?:$/.test(location.protocol) ? new Image() : null;
  if(atlas) atlas.src='resident-atlas.png';
  function surface() {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    return canvas;
  }
  // Registered turnarounds share the original 32px sole and markings. The
  // muzzle, far limb, visible cheek and rear scarf knot rotate with the body.
  function turned(p,id,pose,view){
    const {oval,rect,line,poly,eyes}=p, back=view==='up',left=view==='left';
    const eye=(x,y)=>eyes(x,x,y,pose);
    function coat(base,shade,x,y,w,h){oval(shade,x,y,w,h);oval(base,x+1,y,w-3,h-2);}
    function feet(color){oval(color,back?8:7,25,6,4);oval(color,19,25,6,4);}
    function scarf(main,trim,y){
      poly(main,[6,y,12,y+2,20,y+2,25,y,24,y+3,17,y+5,10,y+4,6,y+2]);
      line(trim,[8,y+1,13,y+3,19,y+3,22,y+2]);
      const k=back?17:8;poly(main,[k,y+3,k+4,y+2,k+5,y+7,k+2,y+8,k,y+5]);rect(trim,k+2,y+6,2);
    }
    switch(id){
      case 'mugi':
        poly('#508c77',[16,12,10,9,4,7,4,3,9,4,14,6,17,10]);line('#a4c998',[5,4,10,6,15,10]);
        poly('#4f8575',[15,11,17,6,21,2,26,1,24,6,19,10]);line('#bdd492',[18,8,21,5,24,3]);
        poly('#c7bfad',[13,24,19,25,18,29,15,31,16,28]);coat('#f0e2c9','#c9c2b4',back?5:6,9,22,19);oval('#fff0d6',7,10,14,11);
        scarf('#508e83','#8ec2a5',21);rect('#d6bba4',8,14,2);rect('#dfc6af',9,16,3);
        if(!back){eye(22,16);rect(blush,19,19,3,2);rect('#9a6468',26,19);}break;
      case 'bami': {
        // One ear stands, the other folds over halfway. From the right the folded ear is the far one,
        // from the left it is the near one, and from behind it changes sides.
        const tall=back?19:left?18:13;
        feet('#edb49f');
        if(!back&&!left)coat('#efb29b','#d69887',19,5,8,9);
        coat('#ffd6b6','#d79d88',tall,1,6,14);line('#d88988',[tall+3,3,tall+3,9]);
        if(back)poly('#f1b9a0',[14,13,13,7,12,5,9,5,8,8,8,13]);
        coat('#f9cbb1','#e3a78e',back?5:7,10,21,16);
        if(back){
          poly('#d69887',[13,5,10,3,7,3,4,6,4,10,6,12,8,11,9,8,12,7]);poly('#efb29b',[11,5,9,4,7,4,5,7,5,10,6,11,7,10,8,7]);
          oval('#fff0cf',12,22,8,5);line('#dca78e',[18,18,21,17]);
        }else{
          if(left){poly('#d69887',[11,13,11,7,13,4,16,4,18,7,18,13]);poly('#efb29b',[12,12,12,7,13,5,16,5,17,7,17,12]);line('#d69887',[12,8,17,8]);}
          oval('#fff0cf',21,18,8,5);eye(23,15);rect('#e79d9a',19,19,3,2);rect('#a9686a',27,19,2);oval('#f4c4ae',13,22,6,4);
        }
        break;
      }
      case 'nabi':
        feet('#ebd3b9');poly('#756a7a',back?[16,26,20,20,21,16,25,15,27,18,24,24,20,28]:[13,24,8,22,5,18,4,14,2,13,1,16,3,23,9,27]);
        rect('#f4c9a6',back?22:2,back?16:14,3,2);coat('#91818a','#746a7b',back?7:6,17,19,11);
        poly('#776b7a',back?[5,15,6,5,8,4,13,9,18,9,24,4,26,5,26,15]:[9,16,9,5,11,4,16,9,21,9,25,6,26,8,26,16]);coat('#958793','#877a87',back?5:8,9,21,14);
        if(back){line('#776b7a',[10,12,13,13,15,13]);line('#776b7a',[15,17,18,17,21,15]);oval('#746a7b',15,22,6,5);rect('#f4c9a6',17,21,3,2);}
        else{poly('#dda6a3',[11,7,14,10,11,12]);oval('#fae1c2',21,17,9,5);eye(23,14);rect('#c7868c',28,17,2);rect('#f1b5aa',21,19,2,2);rect('#d6baa9',25,21,4);oval('#ebd3b9',17,22,6,4);}break;
      case 'dori':
      case 'podo': {
        const duck=id==='dori',body=duck?'#ffe3a1':'#a39bad',shade=duck?'#eabf79':'#827d96';feet(duck?'#d78d66':'#d49777');
        if(!back)poly(shade,[10,25,6,24,2,18,4,18,10,21,14,21]);
        coat(body,shade,back?6:7,duck?14:7,20,duck?14:21);if(duck)coat(body,'#f8d18a',back?5:9,7,20,15);
        poly(shade,[13,9,11,5,13,4,15,7,18,4,20,5,18,9]);
        if(back){oval(shade,4,17,4,8);oval(shade,23,17,4,8);oval(shade,13,23,7,5);}
        else{if(!duck)oval('#f2dfcd',18,10,10,12);eye(23,duck?13:14);rect(duck?'#f4b08f':'#eab0b0',19,duck?16:17,3,2);
          poly(duck?'#d88b62':'#ce926e',[26,16,29,16,30,17,27,19,25,18]);rect(duck?'#f5b578':'#edb27c',26,16,3);}
        scarf(duck?'#709fa9':'#6d94b5',duck?'#acced0':'#9fc3d1',19);
        if(!back){oval(shade,9,21,7,5);line(duck?'#dcaa71':'#78748c',[10,23,12,25,15,24]);}break;
      }
      case 'tori':
        feet('#a57866');poly('#bc8564',[5,13,26,12,26,18,23,24,16,28,9,25,6,21]);
        poly('#e5ae77',[6,13,24,13,24,18,21,23,16,26,11,24,7,20]);oval('#f4c88b',8,16,10,5);
        poly('#87615a',[16,10,16,6,19,3,24,2,24,4,20,6,19,10]);coat('#b68365','#95685a',4,6,23,11);
        poly('#9b6d5d',[3,13,13,12,24,10,28,11,27,15,17,16,7,17,3,16]);
        for(const [x,y] of [[7,10],[11,8],[16,9],[19,7],[22,10]]){rect('#d9a37a',x,y,2);rect('#956858',x+2,y+1);}
        poly('#82a786',[7,21,12,22,15,24,12,25,7,23]);line('#668c77',[8,22,12,24]);
        if(!back){eye(23,17);rect('#e09f88',20,20,2,2);rect('#885b58',26,20);}else line('#c48f6c',[14,24,16,25,19,23]);break;
      case 'nunu':
        feet('#897275');coat('#f8eccf','#ded3c5',5,14,22,14);
        for(const [x,y,w,h] of [[4,14,6,7],[4,9,8,7],[8,6,8,7],[13,5,8,7],[19,7,7,7],[23,10,5,8],[21,16,7,7]])coat('#fff1d4','#dfd3c2',x,y,w,h);
        if(back){for(const [x,y] of [[8,15],[14,11],[16,18],[11,23]])line('#ddcdbc',[x,y,x+2,y+1,x+4,y]);
          oval('#fff1d4',12,23,7,5);oval('#ad9690',4,16,5,3);oval('#ad9690',24,16,5,3);}
        else{coat('#d6b8a1','#b89e92',16,13,13,10);oval('#fff1d4',14,10,10,6);oval('#ad9690',11,15,6,4);
          rect('#d9af9b',13,16,3);eye(24,16);rect('#ecaa9d',21,19,2,2);rect('#8c6b69',28,18,2);}break;
      case 'bibi': {
        // From the side the flat head leans forward and the blunt whisker pad ends in the nose;
        // the thick tail lies along the ground behind. From behind: the darker back, the ears low on the sides.
        const c=otterFur;
        if(back){
          poly(c.deep,[7.5,14, 24.5,14, 24.5,23, 22,27.5, 10,27.5, 7.5,23]);poly(c.back,[8.5,14, 22.5,14, 22.5,22, 20.5,26.5, 10.5,26.5, 8.5,22]);
          oval(c.deep,9,26,5,4);oval(c.deep,18,26,5,4);
          oval(c.deep,3,9,4,4);oval(c.deep,25,9,4,4);
          oval(c.deep,5,4,22,15);oval(c.back,6,4,19,13);oval('#bb977f',8,5,12,4);
          line(c.deep,[9,18, 12,19, 20,19, 23,18]);rect('#82aaa1',23,20,2,2);
          // The thick tail starts at the base of the back and sweeps out to the right.
          poly('#8d6c5b',[12.5,26, 14,22.5, 17,22, 20,24, 24,25, 27,24.5, 29.5,22, 29.5,26.5, 26,28.5, 20,29.5, 14,29]);
          poly(c.deep,[13.5,26, 15,23.5, 17,23, 20,25, 24,26, 27,25.5, 28.5,24.5, 28.5,26, 26,27.5, 20,28.5, 15,28]);line('#b18d77',[16,24, 19,26, 23,27, 26,26]);
        }else{
          poly(c.deep,[14,22, 10,23, 6,24, 3,23, 1.5,21, 2,25, 5,28, 9,29, 14,28]);
          oval(c.back,8,11,15,17);oval(c.fur,10,11,12,15);oval(c.cream,17,14,6,12);
          oval(c.deep,9,26,6,4);oval(c.deep,17,26,6,4);
          oval(c.back,6,4,21,14);oval(c.fur,8,4,18,12);
          oval(c.deep,9,8,4,4);rect('#c99f86',10,9);
          oval(c.cream,18,13,7,5);oval(c.rim,19,11,9,6);oval(c.pad,20,10,8,6);
          for (const [x,y] of [[23,13],[25,13],[24,14]]) rect(c.dots,x,y);
          rect(c.nose,26,9,2,2);rect(c.nose,27,11);rect('#9b7a74',26,9);rect('#a07f76',26,14,2);
          otterEye(p,19,8,pose,-1);rect('#e3a092',16,12,2,2);
          otterGlass(p,19,18);
          oval(c.back,17,18,4,4);oval(c.fur,18,18,2,3);
        }
        break;
      }
      case 'dot':
        feet('#e0cbb4');coat('#fff0d1','#d4c7b7',10,15,13,14);poly('#bd7978',[2,14,5,9,10,5,15,3,19,3,25,7,30,14,29,17,24,19,8,19,3,17]);
        poly('#dc9186',[3,14,7,8,14,4,19,4,24,8,28,14,23,16,9,17,4,16]);
        for(const [x,y,w] of (back?[[7,11,5],[17,5,4],[22,11,4]]:[[6,12,4],[13,6,4],[21,9,5]]))oval('#fff0cf',x,y,w,3);
        line('#a76f70',[5,17,11,18,21,18,26,17]);line('#9c8ba6',[back?11:19,20,back?19:14,26]);rect('#a08eac',back?17:11,25,5,3);
        if(!back){eye(21,20);rect('#eeaca2',19,23,2);rect('#91696c',23,23);}break;
      case 'sori':
        line('#9baa98',back?[13,18,10,12,8,8]:[21,16,20,10,20,7]);oval('#b9c8a8',back?6:18,5,5,5);
        line('#9baa98',back?[19,17,21,11,24,8]:[25,15,27,11,28,7]);oval('#b9c8a8',back?22:26,5,5,5);
        coat('#d4d7b7','#a3b3a7',back?8:2,21,back?17:27,7);
        if(!back){coat('#dfdfbf','#ced4b5',18,13,12,11);eye(26,16);rect('#e2aaa2',23,19,2);rect('#877778',29,20);}
        coat('#d6abb0','#9a788a',back?6:4,back?10:9,back?21:16,back?17:16);
        if(back){oval('#b68d99',10,10,11,17);line('#9a788a',[15,12,19,15,20,20,18,23,15,24,12,21,12,16,15,15,17,17,17,20,15,21]);}
        else line('#9a788a',[7,20,6,17,7,14,10,12,14,12,17,15,17,18,15,21,12,22,9,21,8,19,8,16,11,15,14,17,13,18,11,18]);
        rect('#f1cabe',back?12:9,11,4);break;
    }
  }
  // The outline is not one flat ink. Each edge pixel takes a deeper, warmer tone of the fill beside it,
  // so a pale radish gets a soft brown line and a grey cat a dusky one. The player's stamp uses it too.
  function softEdge(paint) {
    const d=paint.getContext('2d').getImageData(0,0,size,size).data;
    const result = surface(), ctx = result.getContext('2d'), out=ctx.createImageData(size,size), o=out.data;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=(y*size+x)*4;
      if(d[i+3]){o[i]=d[i];o[i+1]=d[i+1];o[i+2]=d[i+2];o[i+3]=255;continue;}
      let r=0,g=0,b=0,n=0;
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
        const nx=x+dx,ny=y+dy;
        if(nx<0||ny<0||nx>=size||ny>=size)continue;
        const j=(ny*size+nx)*4;
        if(d[j+3]){r+=d[j];g+=d[j+1];b+=d[j+2];n++;}
      }
      if(!n)continue;
      o[i]=Math.round(r/n*lineTone[0]+lineTone[1]);o[i+1]=Math.round(g/n*lineTone[0]+lineTone[2]);
      o[i+2]=Math.round(b/n*lineTone[0]+lineTone[3]);o[i+3]=255;
    }
    ctx.putImageData(out,0,0);
    return result;
  }
  function makeSprite(id,pose,view='front') {
    const paint=surface(),p=brush(paint.getContext('2d'));
    if(gridArt[id]){paintGrid(p.rect,gridStill(id,view,pose),id==='miyu'?worn():'',gridInk[id]);return paint;}
    if(view==='front')artwork[id](p,pose);
    else turned(p,id,pose,view);
    return softEdge(paint);
  }
  function draw(ctx, id, x, y, pose = 'awake') {
    if (!Object.prototype.hasOwnProperty.call(artwork,id)) id = list[0].id;
    const own=id==='miyu'&&miyuFaces.includes(pose)&&pose!=='awake'&&pose!=='happy'&&pose!=='sleep';
    if (pose !== 'sleep' && pose !== 'happy' && !own) pose = 'awake';
    const tint=id==='miyu'?worn():'';
    if(!own&&!tint&&atlas?.complete && atlas.naturalWidth===size*list.length && atlas.naturalHeight===size*3){
      const row=pose==='happy'?1:pose==='sleep'?2:0;
      ctx.drawImage(atlas,columns.get(id)*size,row*size,size,size,Math.round(x),Math.round(y),size,size);
      return;
    }
    const key = id + '/' + pose + (tint ? '/' + tint : '');
    if (!sprites.has(key)) sprites.set(key,makeSprite(id,pose));
    ctx.drawImage(sprites.get(key),Math.round(x),Math.round(y));
  }
  const actorTiles=new Map();
  // Readable resting and working poses: {body:'seat'|'ground'|'crouch'|'lean'|'stand', prop, look}.
  const eyeRow={mugi:16,bami:16,nabi:15,dori:13,tori:17,nunu:17,bibi:11,dot:20,podo:14,sori:16,miyu:13,jadu:11};
  // Miyu walks and swings her tail in frames drawn for it, not in slices of the standing picture.
  function miyuTile(key,code){return gridTile('miyu',key,code);}
  function gridTile(id,key,code){
    const tint=id==='miyu'?worn():'';key+=tint?'/'+tint:'';
    if(!actorTiles.has(key)){const t=surface();paintGrid(brush(t.getContext('2d')).rect,code,tint,gridInk[id]);actorTiles.set(key,t);}
    return actorTiles.get(key);
  }
  // The talk portrait, 48 px: only Miyu has one so far. Returns false when there is none, so callers keep the 32 px face.
  const hasPortrait=id=>id==='miyu';
  function drawPortrait(ctx,id,x,y,pose='awake'){
    if(!hasPortrait(id))return false;
    const set=miyuArt.portrait,tint=worn();
    const b=brush(ctx),rect=(c,px,py,w=1,h=1)=>b.rect(c,Math.round(x)+px,Math.round(y)+py,w,h);
    paintGrid(rect,set[pose]||set.awake,tint);return true;
  }
  // At night the scene is multiplied dark. Her eyes, their shine and the pearls are laid back over it, partly,
  // so in the dark the first thing seen is a pair of eyes (the rest of her stays as dark as the night makes it).
  const glints=new Set(['#6a4cc0','#9a7ff0','#cdbcff','#ffffff','#fff4dc','#e6d0a6','#d8dcf0']);
  const glowTiles=new Map();
  function drawGlow(ctx,id,x,y,pose,motion,alpha){
    if(id!=='miyu'||!(alpha>0))return;
    // the same picture as the scene drew: the pose hint is looked up at her real place, not the scratch canvas
    const hint=motion.pose||window.KkulSocial?.drawHint?.(id,x+16,y+30)||undefined;
    const off=surface();off.width=48;off.height=40;drawActor(off.getContext('2d'),id,8,4,pose,{...motion,pose:hint});
    const d=off.getContext('2d').getImageData(0,0,48,40);
    for(let i=0;i<d.data.length;i+=4){
      if(!d.data[i+3])continue;
      const hex='#'+[d.data[i],d.data[i+1],d.data[i+2]].map(v=>v.toString(16).padStart(2,'0')).join('');
      if(!glints.has(hex))d.data[i+3]=0;
    }
    off.getContext('2d').putImageData(d,0,0);
    ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,alpha));ctx.drawImage(off,Math.round(x)-8,Math.round(y)-4);ctx.restore();
  }
  function posedBody(ctx,tile,id,pose,view,frame){
    const side=view==='left'||view==='right',beat=(frame>>2)&3;
    switch(pose.body){
      case 'seat':case 'ground':{
        // Seated: the body settles four pixels and the feet come out to both sides and forward.
        const out=id==='sori'||gridArt[id]?0:side?2:3;
        if(out){ctx.drawImage(tile,0,0,32,26,0,4,32,26);ctx.drawImage(tile,0,26,16,6,-out,30,16,6);ctx.drawImage(tile,16,26,16,6,out,30,16,6);}
        else{ctx.drawImage(tile,0,0,32,23,0,4,32,23);ctx.drawImage(tile,0,23,32,9,0,27,32,5);}
        if(pose.look)lookOverlay(ctx,tile,pose.look,side,frame,4);
        return 4;
      }
      case 'crouch':{
        // Crouched over the work: legs fold under, the upper body comes down and forward,
        // and the head dips now and then as the hands work.
        const dip=beat===0?1:0;
        ctx.drawImage(tile,0,23,32,9,0,26,32,6);
        ctx.drawImage(tile,0,0,32,23,side?1:0,3+dip,32,23);
        return 3;
      }
      case 'lean':{
        // Leaning back on a trunk or a wall: the top tips two pixels back, the feet stay planted.
        ctx.drawImage(tile,0,18,32,14,0,18,32,14);
        ctx.drawImage(tile,0,9,32,9,-1,10,32,9);
        ctx.drawImage(tile,0,0,32,9,-2,1,32,9);
        return 1;
      }
    }
    return null;
  }
  function lookOverlay(ctx,tile,look,side,frame,drop){
    // Redraw only the head, tipped toward what is watched, over the already drawn body.
    const slow=(frame>>4)%6<4?1:0;
    if(look==='down')ctx.drawImage(tile,0,0,32,15,side?1:0,drop+slow,32,15);
    else if(look==='up')ctx.drawImage(tile,0,0,32,15,side?-1:0,drop-slow,32,15);
  }
  function lookingHead(ctx,tile,look,view,frame){
    // Standing and watching: the head tips down into water or flowers, up to fruit and sky.
    const side=view==='left'||view==='right',slow=(frame>>4)%6<4?1:0;
    if(look==='down'){ctx.drawImage(tile,0,15,32,17,0,15,32,17);ctx.drawImage(tile,0,0,32,16,side?1:0,slow,32,16);return true;}
    if(look==='up'){ctx.drawImage(tile,0,14,32,18,0,14,32,18);ctx.drawImage(tile,0,0,32,16,side?-1:0,-slow,32,16);return true;}
    return false;
  }
  function paintProp(ctx,id,pose,lift,frame){
    const p=brush(ctx),fur=list[columns.get(id)]?.color||light,beat=(frame>>2)&3;
    const paw=(x,y)=>{p.oval(ink,x,y,5,4);p.oval(fur,x+1,y,3,3);};
    switch(pose.prop){
      case 'broom':{
        // The broom head swings along the ground; a little dust rises at each turn.
        const bx=[25,28,25,22][beat];
        p.line(ink,[18,12+lift,bx-1,28]);p.line('#8a6446',[19,12+lift,bx,28]);p.line('#b48a5e',[20,12+lift,bx+1,28]);
        p.poly(ink,[bx-5,27,bx+6,27,bx+7,33,bx-6,33]);p.poly('#c9a24f',[bx-4,28,bx+5,28,bx+6,32,bx-5,32]);p.line('#f0d27a',[bx-3,29,bx+4,29]);
        if(beat===1)p.rect('#e2d8bf',bx+6,28,2,1);if(beat===3)p.rect('#e2d8bf',bx-7,28,2,1);
        paw(16,12+lift);paw(19,18+lift);break;
      }
      case 'basket':
        p.oval(ink,8,17+lift,16,10);p.oval('#c99a62',9,18+lift,14,8);p.line('#a9784b',[10,21+lift,21,21+lift]);p.line('#a9784b',[10,23+lift,21,23+lift]);
        p.rect('#efe0b4',11,16+lift,5,2);p.rect('#b5c49a',17,16+lift,4,2);
        paw(5,19+lift);paw(22,19+lift);break;
      case 'stone':{
        const up=beat<2?0:2;
        p.oval(ink,11,19+lift-up,10,7);p.oval('#b7b3a4',12,19+lift-up,8,5);p.rect('#e1ddcd',13,20+lift-up,3,1);
        paw(8,21+lift-up);paw(19,21+lift-up);break;
      }
      case 'bottle':{
        // A small glass bottle turned toward the light, a glint moving on it.
        const g=beat;p.rect(ink,13,15+lift,6,9);p.rect('#cfe3dc',14,16+lift,4,7);p.rect('#9cc1b6',14,21+lift,4,2);p.rect(ink,14,14+lift,4,1);
        p.rect('#ffffff',14+(g&1),17+lift,1,2);paw(10,19+lift);paw(17,19+lift);break;
      }
      case 'ripple':{
        // Rings spreading on the water just in front of the one who is watching it.
        const r=beat+2;p.line('#e8f2ee',[26-r,30,26-r+1,29,26+r-1,29,26+r,30,26+r-1,31,26-r+1,31,26-r,30]);
        if(beat>1)p.rect('#ffffff',25,30,2,1);break;
      }
      case 'soil':{
        // A small mound of turned earth with a sprout in front, and drops falling on it.
        p.oval(ink,22,27,11,5);p.oval('#8a6a50',23,28,9,3);p.line('#6f9a5d',[27,28,27,25]);p.rect('#9cc47e',25,24,2,1);p.rect('#9cc47e',28,25,2,1);
        if(beat<2)p.rect('#a6d2cf',29,22+beat*2,1,2);break;
      }
      case 'shade':{
        // A paw held flat above the eyes, looking out over the water.
        const eye=(eyeRow[id]||15)+lift;
        p.line(fur,[20,eye+7,22,eye+2]);paw(18,eye-5+(beat===2?1:0));break;
      }
    }
  }
  function drawActor(ctx,id,x,y,pose,motion={}) {
    const {stride=-1,action='idle',frame=0,quiet=false}=motion;
    const facing=motion.facing||(motion.faceLeft?'left':'down'),faceLeft=facing==='left';
    const view=['up','left','right'].includes(facing)?facing:'front';
    const tileKey=id+'/'+pose+'/'+view+(id==='miyu'&&worn()?'/'+worn():'');
    if(!actorTiles.has(tileKey)){
      if(view==='front'){
        const tile=surface();draw(tile.getContext('2d'),id,0,0,pose);actorTiles.set(tileKey,tile);
      }else actorTiles.set(tileKey,makeSprite(id,pose,view));
    }
    const tile=actorTiles.get(tileKey);
    const seated=['sit','loaf','picnic','tea','read','listen','fish'].includes(action);
    const stepping=stride>=0, breathing=!quiet && !!motion.breath;
    // A live resident at a stop brings its body pose, prop and gaze (see KkulSocial.drawHint).
    const posture=stepping||quiet?null:motion.pose||window.KkulSocial?.drawHint?.(id,x+16,y+30)||null;
    ctx.save();ctx.translate(Math.round(x)+(faceLeft?32:0),Math.round(y));if(faceLeft)ctx.scale(-1,1);
    ctx.imageSmoothingEnabled=false;
    if(posture&&(posture.body&&posture.body!=='stand'||posture.look)){
      const lift=posedBody(ctx,tile,id,posture,view,frame);
      if(lift===null&&!lookingHead(ctx,tile,posture.look,view,frame))ctx.drawImage(tile,0,0);
      if(posture.prop)paintProp(ctx,id,posture,lift||0,frame);
      ctx.restore();return;
    }
    if(posture?.prop){ctx.drawImage(tile,0,0);paintProp(ctx,id,posture,0,frame);ctx.restore();return;}
    if(stepping&&gridArt[id]){
      // Four drawn steps for each way they face; the left frames are stored mirrored, like every left-facing tile.
      // The face while walking is the face they have standing; from behind there is one set.
      const art=gridArt[id],f=((stride%4)+4)%4,set=art.walk[pose]||art.walk.awake,frames=set[view]||art.walk.awake[view];
      ctx.drawImage(gridTile(id,id+'/walk/'+(set[view]?pose:'awake')+'/'+view+'/'+f,frames[f]),0,0);
    }else if(motion.fidget&&gridArt[id]&&view==='front'){
      ctx.drawImage(gridTile(id,id+'/sway',gridArt[id].sway),0,0);
    }else if(stepping&&id==='sori'){
      // A snail advances on one continuous foot; the shell stays level.
      const extend=stride===1||stride===2?1:0;
      ctx.drawImage(tile,0,0,32,23,0,0,32,23);
      ctx.drawImage(tile,0,23,32,9,0,23,32-extend,9);
    }else if(stepping){
      // The feet alternate contact with the path. The upper body stays level
      // during a planted step, and weight transfers by one pixel on the other.
      // The upper slice takes one more row with it when it rises, so no gap opens above the planted foot.
      const lift=stride===1||stride===3?1:0;
      ctx.drawImage(tile,0,0,32,23+lift,0,-lift,32,23+lift);
      ctx.drawImage(tile,0,23,16,9,0,23-(stride===1?2:0),16,9);
      ctx.drawImage(tile,16,23,16,9,16,23-(stride===3?2:0),16,9);
    }else if(motion.fidget&&['mugi','bami','nabi','tori','dot','sori'].includes(id)){
      // A leaf, one ear, the acorn stem, mushroom cap or a single feeler
      // settles for one tick. Only that resident's upper silhouette changes.
      const [left,right,cut]=({mugi:[2,17,8],bami:[5,15,9],nabi:[4,13,8],
        tori:[16,26,7],dot:[4,28,8],sori:[24,32,12]})[id];
      ctx.drawImage(tile,0,cut,32,32-cut,0,cut,32,32-cut);
      if(left)ctx.drawImage(tile,0,0,left,cut,0,0,left,cut);
      if(right<32)ctx.drawImage(tile,right,0,32-right,cut,right,0,32-right,cut);
      ctx.drawImage(tile,left,0,right-left,cut,left+1,1,right-left,cut);
    }else if(motion.seat&&seated){
      // On a real seat: the body settles three pixels, the feet swing out to both sides and a little
      // forward, like the player's seated pose. The snail has no legs and only settles.
      const w=Math.max(0,Math.min(1,motion.seatWeight??1)),drop=Math.round(4*w),out=id==='sori'||gridArt[id]?0:Math.round((view==='front'?3:2)*w);
      if(out){
        ctx.drawImage(tile,0,0,32,26,0,drop,32,26);
        ctx.drawImage(tile,0,26,16,6,-out,26+drop,16,6);
        ctx.drawImage(tile,16,26,16,6,out,26+drop,16,6);
      }else{ctx.drawImage(tile,0,0,32,23,0,drop,32,23);ctx.drawImage(tile,0,23,32,9,0,23+drop,32,9-drop);}
    }else if(seated||breathing){
      const lower=seated?Math.round(2*(motion.seatWeight??1)):1;
      ctx.drawImage(tile,0,0,32,23,0,lower,32,23);
      ctx.drawImage(tile,0,23,32,9,0,23+lower,32,9-lower);
    }else ctx.drawImage(tile,0,0);
    if(action==='wave'||action==='hug'||action==='gift'||action==='picnic'){
      const paw=brush(ctx),up=frame%4<2?1:0;
      const hand=action==='wave'?[24,13-up*2]:action==='hug'?[1,19]:[20,20-up];
      paw.oval(ink,...hand,6,5);
      paw.oval(list[columns.get(id)]?.color||light,hand[0]+1,hand[1],4,4);
      if(action==='picnic'){
        paw.oval('#a47e5c',18,18-up*2,7,5);paw.oval('#e0b676',19,18-up*2,5,3);
      }
    }
    ctx.restore();
  }
  // Printed from the same GLBs as the residents who walk the village. Keep a print
  // accessible even when the WebView cannot create another WebGL context.
  // One row for each resident (awake, happy, asleep); new rows are only added at the end.
  let clayPrint;
  const clayRows=['tori','sori','mugi','bami','nabi','dori','nunu','bibi','dot','podo'];
  function hasModelPortrait(id){return window.Kkul3Village?.supported?.()===true&&clayRows.includes(id);}
  function drawModelPortrait(ctx,id,x,y,w,h,pose='awake',onReady){
    if(!hasModelPortrait(id)||typeof Image!=='function')return false;
    if(!clayPrint){
      clayPrint=new Image();
      clayPrint.src='three-village/actor-portraits.png';
    }
    if(!clayPrint.complete){
      if(onReady)clayPrint.addEventListener('load',onReady,{once:true});
      return false;
    }
    const col=pose==='happy'?1:pose==='sleep'?2:0,row=clayRows.indexOf(id);
    if(clayPrint.naturalWidth!==384||clayPrint.naturalHeight<128*(row+1))return false;
    ctx.drawImage(clayPrint,col*128,row*128,128,128,x,y,w,h);
    return true;
  }
  // Small faces on the page. A 32 pixel face stretched to 36, 38 or 44 pixels gets pixel columns of unequal
  // width and its two eyes stop matching. Every face canvas is therefore shown at the nearest size where one
  // drawn pixel covers a whole number of screen pixels: 32 px on an ordinary screen, a little more or less on
  // screens with another pixel density. data-pixel-fit="off" leaves a canvas alone.
  function fitFace(c) {
    if (c.width !== size || c.height !== size || !c.isConnected || c.dataset.pixelFit === 'off') return;
    const fitted = c.dataset.pixelFit === 'on';
    // What the stylesheet asks for is read once, before the first fit; after that only the pixel density can change the answer.
    if (!fitted) {
      const cs = getComputedStyle(c);
      if (cs.display === 'none' || !/pixelated|crisp/.test(cs.imageRendering)) return;
      const border = cs.boxSizing === 'border-box';
      const frame = ['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth'].reduce((sum, k) => sum + (parseFloat(cs[k]) || 0), 0);
      const want = (parseFloat(cs.width) || 0) - (border ? frame : 0);
      if (want < 8) return; // not laid out yet: the size observer calls again when it is
      c.dataset.pixelWant = String(want); c.dataset.pixelFrame = String(border ? frame : 0);
    }
    const want = Number(c.dataset.pixelWant), frame = Number(c.dataset.pixelFrame) || 0, density = window.devicePixelRatio || 1;
    const each = Math.max(1, Math.round(want * density / size)), side = each * size / density + frame;
    c.dataset.pixelFit = 'on';
    if (Math.abs(side - want - frame) < .01) return;
    c.style.width = c.style.height = side + 'px';
  }
  if (typeof MutationObserver === 'function' && typeof ResizeObserver === 'function' && typeof document !== 'undefined') {
    const sized = new ResizeObserver(entries => { for (const entry of entries) fitFace(entry.target); });
    const watch = node => {
      if (node.nodeType !== 1) return;
      for (const c of node.tagName === 'CANVAS' ? [node] : node.querySelectorAll('canvas')) sized.observe(c);
    };
    const begin = () => {
      watch(document.body);
      new MutationObserver(changes => { for (const change of changes) for (const node of change.addedNodes) watch(node); })
        .observe(document.body, {childList: true, subtree: true});
      // Moving to another monitor or changing the browser zoom changes the density.
      window.addEventListener('resize', () => { for (const c of document.querySelectorAll('canvas[data-pixel-fit="on"]')) fitFace(c); });
    };
    if (document.body) begin(); else document.addEventListener('DOMContentLoaded', begin, {once: true});
  }
  // wear(fn): where the game says which ribbon a resident wears today (fn(id) returns rose, sky, cream or '').
  function wear(fn){wearing=typeof fn==='function'?fn:()=>'';}
  window.KkuljamCompanions = Object.freeze({width:size,height:size,list,draw,drawActor,hasModelPortrait,drawModelPortrait,pixelBrush:brush,softEdge,fitFace,
    faces:id=>id==='miyu'?miyuFaces.slice():['awake','happy','sleep'],hasPortrait,drawPortrait,drawGlow,wear,ribbons:Object.keys(ribbons)});
}());
