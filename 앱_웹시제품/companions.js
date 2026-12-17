// Original 32 px sprites. Drawn at native resolution; the room and album share each pose.
(function () {
  'use strict';

  const size = 32;
  const ink = '#4b3a41';
  const blush = '#eea6a0';
  const light = '#fff5dd';
  // Cocoa in the light fur, muted plum in the shadows. Keep the much darker
  // eye ink for facial features, including when a paw crosses the silhouette.
  const lineTone = [.28, 53, 36, 37];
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

  function duck({oval, poly, line, rect, eyes}, pose) {
    // Dori's scarf wraps just under the cheeks. The two folded wings frame the knot.
    oval('#d68c63',8,26,7,3);oval('#d68c63',18,26,6,3);
    poly('#e8ad62',[22,21, 26,19, 29,17, 29,21, 25,25, 23,25]);
    oval('#eebe74',5,14,21,14);oval('#ffdd99',6,14,18,13);
    oval('#fff0c3',10,20,11,7);
    oval('#eab66a',4,18,7,7);oval('#ffdb88',4,18,6,6);
    oval('#eab66a',21,18,6,7);oval('#ffdb88',21,18,5,5);
    poly('#f8cc79',[11,9, 10,5, 12,5, 14,6, 16,4, 19,4, 17,9]);
    oval('#f6c678',3,7,24,15);oval('#ffde93',4,7,22,14);
    oval('#ffdf93',3,11,23,10);oval('#ffe7a9',4,10,21,11);
    line('#fff1be',[8,11,10,9,13,9]);
    poly('#659ba8',[6,19, 11,21, 18,21, 24,19, 23,22, 17,24, 11,24, 7,22]);
    line('#a9dcdb',[8,20,11,22,17,22,22,20]);
    poly('#6fa3b4',[17,22, 21,21, 22,25, 19,27]);
    rect('#c0e3d9',19,24,2);
    eyes(9,19,13,pose);
    for(const x of [6,20]){rect('#f5a18d',x,16,4);rect('#f7b796',x+1,17,2);}
    oval('#db8655',12,15,6,3);rect('#ffb568',13,15,4);
    if(pose==='happy'){rect('#ab5741',13,16,4);rect('#f9a081',14,17,2);}
    else rect('#c9794d',13,16,4);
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
  const otterFur={fur:'#dcae88',back:'#bc8f75',deep:'#a27865',cream:'#f6e3c6',pad:'#fff1da',rim:'#e9cdb0',dots:'#cfa98c',nose:'#5e4440',lid:'#6e5048'};
  // Blunt Bibi's eye: a dot with a flat lid across its top, the lid a little longer on the outer side.
  function otterEye({rect, eyes}, x, y, pose, out) {
    if (pose !== 'awake') { eyes(x, x, y, pose); return; }
    rect(otterFur.lid, out < 0 ? x - 1 : x, y, 3);
    rect(ink, x, y + 1, 2, 2);rect('#fff7e5', x + 1, y + 1);
    rect('#85554e', x, y + 3, 2);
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
    // Rounded temple and cheeks, a small coffee-coloured nose and a level gaze.
    oval(c.deep,2,9,5,5);oval(c.deep,25,9,5,5);
    oval('#e3a895',3,10,3,3);oval('#e3a895',26,10,3,3);
    oval(c.back,4,4,24,16);oval(c.fur,5,4,22,15);
    oval(c.fur,4,9,24,9);
    line('#f5caa3',[10,7,12,6,15,6]);
    oval(c.rim,8,13,16,7);
    oval(c.pad,8,13,9,6);oval(c.pad,15,13,9,6);
    for (const [x,y] of [[11,15],[12,16],[20,15],[19,16]]) rect(c.dots,x,y);
    rect(c.nose,14,13,4);rect(c.nose,15,14,2);rect('#ab7a68',15,13);
    if(pose==='happy'){rect('#8e5953',14,16,4);rect('#f4918b',15,17,2);}
    else{rect('#975e53',15,15,2);rect('#975e53',14,16);rect('#975e53',17,16);}
    otterEye(p,9,10,pose,-1);otterEye(p,21,10,pose,1);
    for(const x of [6,23]){rect('#e58d88',x,14,3);rect('#f2aa9a',x,15,2);}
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

  // The tips, shell and smile use the same colours from every direction.
  function snailShell({oval,line,rect}) {
    oval('#ad798d',2,9,17,17);oval('#ce8c9b',2,9,16,16);oval('#efb2af',3,10,14,13);
    line('#b77588',[5,20,4,17,5,14,8,12,12,12,15,15,15,18,13,21,10,22,7,21,6,19,6,16,8,15,11,15,12,17,11,18,9,18]);
    rect('#ffe0c9',7,11,4);rect('#ffe1d8',4,14,2);rect('#ffd0ba',13,19);
  }
  function snail(p, pose) {
    const {oval,poly,line,rect,eyes}=p;
    poly('#90ae9c',[1,24, 7,22, 22,18, 29,20, 28,24, 23,28, 7,28, 2,26]);
    oval('#bdd9b0',12,15,17,12);
    poly('#d3e5b4',[1,24, 6,24, 12,25, 20,23, 26,23, 23,26, 18,27, 6,27, 2,25]);
    snailShell(p);
    line('#a5c39a',[19,15,18,11,16,8]);oval('#b9d6a8',14,6,5,5);
    line('#a5c39a',[25,15,26,10,28,7]);oval('#b9d6a8',26,5,5,5);
    rect('#fff5c7',16,7,2);rect('#fff5c7',28,6,2);
    oval('#a1bc99',14,12,16,13);oval('#d5e6b2',15,12,15,12);
    oval('#e5edc0',15,15,14,9);
    eyes(17,25,16,pose);
    rect('#f0a799',16,19,3);rect('#f0a799',25,19,3);
    if(pose==='happy'){rect('#855c59',20,19,4);rect('#ee8987',21,20,2);}
    else{rect('#855c59',20,19);rect('#855c59',23,19);rect('#855c59',21,20,2);}
  }

  // jadu-art:start  Written by 아트원본/주민도트/자두/export_jadu.py from the hand-placed grids there; draw her there, not here.
  // Each frame carries its own outline. Rows are split by "/", a number repeats the next letter, "." is empty.
  const jaduInk={a:'#694d3f',b:'#a77d5f',c:'#c99c78',d:'#9a4a63',e:'#8a7a70',f:'#4a7a48',g:'#f48fb1',h:'#ffffff',i:'#ffd0e0',j:'#7fbf7a',k:'#ffd86a',l:'#774b42',m:'#e9ac86',n:'#ca856b',o:'#f7c6a2',p:'#ffdec1',q:'#f3a9b3',r:'#3a2626',s:'#2b1a1a',t:'#8a5236',u:'#c98a5a',v:'#fff1dc',w:'#f59aa6',x:'#7a4038',y:'#a0645a',z:'#f1d9bd',A:'#3e7a6a',B:'#c4efe3',C:'#8fd3c0',D:'#5fa894',E:'#8a6a52',F:'#6f4a3e',G:'#533938',H:'#ceeff4',I:'#82c2d4'};
  const jaduArt={
    front:{awake:'10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo3mr10mr3mn3qmnl/.lom2qo2mrhs8mrhs2mn2qmnl/2.2l2o3mr2s8mr2s3m2n2l/4.lo3mtut2m4v2mtut3mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vy2vy3v4mnl/6.lo3mz3v2x3vz3mnl/7.2lo2mz6vz2mn2l/9.2lAoz4vznA2l/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzmvmnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G',happy:'10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo18mn3qmnl/.lom2qo3mr10mr3mn2qmnl/2.2l2o3mrmr8mrmr3m2n2l/4.lo8m4v8mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vx2vx3v4mnl/6.lo3mz3v2y3vz3mnl/7.2lo2mz6vz2mn2l/9.2lAoz4vznA2l/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzmvmnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G',sleep:'10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo18mn3qmnl/.lom2qo18mn2qmnl/2.2l2o3mrmr8mrmr3m2n2l/4.lo4mr3m4v3mr4mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m10v4mnl/6.lo3mz3v2y3vz3mnl/7.2lo2mz6vz2mn2l/9.2lAoz4vznA2l/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzmvmnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G'},
    right:{awake:'14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo8mr6mnl/4.lo3qo7mrhs6mnl/5.lo2mo7mr2s6mnl/6.3lo7mtut6mxl/9.lo10m5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/8.lmnlmn3lmnlmnl/8.lmnlmnl.lmnlmnl/8.lmnlmnl.lmnlmnl/8.G2FG2FG.G2FG2FG/9.2G.2G3.2G.2G',happy:'14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo7m3r6mnl/6.3lo6mr3mr5mxl/9.lo10m5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/8.lmnlmn3lmnlmnl/8.lmnlmnl.lmnlmnl/8.lmnlmnl.lmnlmnl/8.G2FG2FG.G2FG2FG/9.2G.2G3.2G.2G',sleep:'14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo16mnl/6.3lo6mr3mr5mxl/9.lo6m3rm5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/8.lmnlmn3lmnlmnl/8.lmnlmnl.lmnlmnl/8.lmnlmnl.lmnlmnl/8.G2FG2FG.G2FG2FG/9.2G.2G3.2G.2G'},
    left:{awake:'14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo8mr6mnl/4.lo3qo7mrhs6mnl/5.lo2mo7mr2s6mnl/6.3lo7mtut6mxl/9.lo10m5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/8.lmnlmn3lmnlmnl/8.lmnlmnl.lmnlmnl/8.lmnlmnl.lmnlmnl/8.G2FG2FG.G2FG2FG/9.2G.2G3.2G.2G',happy:'14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo7m3r6mnl/6.3lo6mr3mr5mxl/9.lo10m5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/8.lmnlmn3lmnlmnl/8.lmnlmnl.lmnlmnl/8.lmnlmnl.lmnlmnl/8.G2FG2FG.G2FG2FG/9.2G.2G3.2G.2G',sleep:'14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo16mnl/6.3lo6mr3mr5mxl/9.lo6m3rm5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/8.lmnlmn3lmnlmnl/8.lmnlmnl.lmnlmnl/8.lmnlmnl.lmnlmnl/8.G2FG2FG.G2FG2FG/9.2G.2G3.2G.2G'},
    up:{awake:'10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3no18m4nmnl/.lom2no18m3nmnl/2.2l2o20m2n2l/4.lo20mnl/4.lo20mnl/5.lo18mnl/6.lo16mnl/7.2lo13n2l/9.2lAo6mnA2l/10.lB8CBl/9.loDvC4D2CDnl/8.lo4mD2mDmv2mnE/8.lo7mv4mvzE/8.lo12mzE/8.lo3mvm2v5mnl/9.lo4mvz4mnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G'},
    walk:{
      awake:{
        front:['10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo3mr10mr3mn3qmnl/.lom2qo2mrhs8mrhs2mn2qmnl/2.2l2o3mr2s8mr2s3m2n2l/4.lo3mtut2m4v2mtut3mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vy2vy3v4mnl/6.lo3mz3v2x3vz3mnl/7.2lo2mz6vz2mn2l/9.2lAoz4vznA2l/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.l2omnz2vzmvmnl/10.lomn4momnl/10.lmFn4lomnl/10.G3FG2.lmFnl/11.3G3.G3FG/18.3G','9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo3mr10mr3mn3qmnl/.lom2qo2mrhs8mrhs2mn2qmnl/2.2l2o3mr2s8mr2s3m2n2l/4.lo3mtut2m4v2mtut3mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vy2vy3v4mnl/6.lo3mz3v2x3vz3mnl/7.2lo2mz6vz2mn2l/9.3loz4vzn3l/11.10A/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzmvmnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G','10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo3mr10mr3mn3qmnl/.lom2qo2mrhs8mrhs2mn2qmnl/2.2l2o3mr2s8mr2s3m2n2l/4.lo3mtut2m4v2mtut3mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vy2vy3v4mnl/6.lo3mz3v2x3vz3mnl/7.2lo2mz6vz2mn2l/9.2lAoz4vznA2l/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzom2nl/10.lomn4momnl/10.lomn4lmFnl/10.lmFnl2.G3FG/10.G3FG3.3G/11.3G','9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo3mr10mr3mn3qmnl/.lom2qo2mrhs8mrhs2mn2qmnl/2.2l2o3mr2s8mr2s3m2n2l/4.lo3mtut2m4v2mtut3mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vy2vy3v4mnl/6.lo3mz3v2x3vz3mnl/7.2lo2mz6vz2mn2l/9.3loz4vzn3l/11.10A/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzmvmnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G'],
        right:['14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo8mr6mnl/4.lo3qo7mrhs6mnl/5.lo2mo7mr2s6mnl/6.3lo7mtut6mxl/9.lo10m5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/7.lmn12mnl/7.lmn3lmn3lmnlmnl/7.lmnl.lmnl.lmnlmnl/7.G2FG.lmnl.lmnG2FG/8.2G2.G2FG.G2F3G/13.2G3.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo8mr6mnl/4.lo3qo7mrhs6mnl/5.lo2mo7mr2s6mnl/6.3lo7mtut6mxl/9.lo10m5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G','14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo8mr6mnl/4.lo3qo7mrhs6mnl/5.lo2mo7mr2s6mnl/6.3lo7mtut6mxl/9.lo10m5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo2mn4mn3mnl/9.2lmn3lmnlmnl/10.lmnl.lmnlmnl/10.G2FG.G2Flmnl/11.2G3.3G2FG/19.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo8mr6mnl/4.lo3qo7mrhs6mnl/5.lo2mo7mr2s6mnl/6.3lo7mtut6mxl/9.lo10m5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G'],
        left:['14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo8mr6mnl/4.lo3qo7mrhs6mnl/5.lo2mo7mr2s6mnl/6.3lo7mtut6mxl/9.lo10m5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/7.lmn12mnl/7.lmn3lmn3lmnlmnl/7.lmnl.lmnl.lmnlmnl/7.G2FG.lmnl.lmnl2FG/8.2G2.G2FG.G2F3G/13.2G3.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo8mr6mnl/4.lo3qo7mrhs6mnl/5.lo2mo7mr2s6mnl/6.3lo7mtut6mxl/9.lo10m5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G','14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo8mr6mnl/4.lo3qo7mrhs6mnl/5.lo2mo7mr2s6mnl/6.3lo7mtut6mxl/9.lo10m5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo2mn4mn3mnl/9.2lmn3lmnlmnl/10.lmnl.lmnlmnl/10.G2FG.G2FGmnl/11.2G3.3G2FG/19.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo8mr6mnl/4.lo3qo7mrhs6mnl/5.lo2mo7mr2s6mnl/6.3lo7mtut6mxl/9.lo10m5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G'],
        up:['10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3no18m4nmnl/.lom2no18m3nmnl/2.2l2o20m2n2l/4.lo20mnl/4.lo20mnl/5.lo18mnl/6.lo16mnl/7.2lo13n2l/9.2lAo6mnA2l/10.lB8CBl/9.loDvC4D2CDnl/8.lo4mD2mDmv2mnE/8.lo7mv4mvzE/8.lo12mzE/8.lo3mvm2v5mnl/9.l2omnmvz4mnl/10.lomn4momnl/10.lmFn4lomnl/10.G3FG2.lmFnl/11.3G3.G3FG/18.3G','9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3no18m4nmnl/.lom2no18m3nmnl/2.2l2o20m2n2l/4.lo20mnl/4.lo20mnl/5.lo18mnl/6.lo16mnl/7.2lo13n2l/9.3lo6mn3l/11.10A/10.lB8CBl/9.loDvC4D2CDnl/8.lo4mD2mDmv2mnE/8.lo7mv4mvzE/8.lo12mzE/8.lo3mvm2v5mnl/9.lo4mvz4mnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G','10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3no18m4nmnl/.lom2no18m3nmnl/2.2l2o20m2n2l/4.lo20mnl/4.lo20mnl/5.lo18mnl/6.lo16mnl/7.2lo13n2l/9.2lAo6mnA2l/10.lB8CBl/9.loDvC4D2CDnl/8.lo4mD2mDmv2mnE/8.lo7mv4mvzE/8.lo12mzE/8.lo3mvm2v5mnl/9.lo4mvzmom2nl/10.lomn4momnl/10.lomn4lmFnl/10.lmFnl2.G3FG/10.G3FG3.3G/11.3G','9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3no18m4nmnl/.lom2no18m3nmnl/2.2l2o20m2n2l/4.lo20mnl/4.lo20mnl/5.lo18mnl/6.lo16mnl/7.2lo13n2l/9.3lo6mn3l/11.10A/10.lB8CBl/9.loDvC4D2CDnl/8.lo4mD2mDmv2mnE/8.lo7mv4mvzE/8.lo12mzE/8.lo3mvm2v5mnl/9.lo4mvz4mnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G'],
      },
      happy:{
        front:['10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo18mn3qmnl/.lom2qo3mr10mr3mn2qmnl/2.2l2o3mrmr8mrmr3m2n2l/4.lo8m4v8mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vx2vx3v4mnl/6.lo3mz3v2y3vz3mnl/7.2lo2mz6vz2mn2l/9.2lAoz4vznA2l/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.l2omnz2vzmvmnl/10.lomn4momnl/10.lmFn4lomnl/10.G3FG2.lmFnl/11.3G3.G3FG/18.3G','9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo18mn3qmnl/.lom2qo3mr10mr3mn2qmnl/2.2l2o3mrmr8mrmr3m2n2l/4.lo8m4v8mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vx2vx3v4mnl/6.lo3mz3v2y3vz3mnl/7.2lo2mz6vz2mn2l/9.3loz4vzn3l/11.10A/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzmvmnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G','10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo18mn3qmnl/.lom2qo3mr10mr3mn2qmnl/2.2l2o3mrmr8mrmr3m2n2l/4.lo8m4v8mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vx2vx3v4mnl/6.lo3mz3v2y3vz3mnl/7.2lo2mz6vz2mn2l/9.2lAoz4vznA2l/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzom2nl/10.lomn4momnl/10.lomn4lmFnl/10.lmFnl2.G3FG/10.G3FG3.3G/11.3G','9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo18mn3qmnl/.lom2qo3mr10mr3mn2qmnl/2.2l2o3mrmr8mrmr3m2n2l/4.lo8m4v8mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vx2vx3v4mnl/6.lo3mz3v2y3vz3mnl/7.2lo2mz6vz2mn2l/9.3loz4vzn3l/11.10A/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzmvmnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G'],
        right:['14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo7m3r6mnl/6.3lo6mr3mr5mxl/9.lo10m5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/7.lmn12mnl/7.lmn3lmn3lmnlmnl/7.lmnl.lmnl.lmnlmnl/7.G2FG.lmnl.lmnG2FG/8.2G2.G2FG.G2F3G/13.2G3.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo7m3r6mnl/6.3lo6mr3mr5mxl/9.lo10m5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G','14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo7m3r6mnl/6.3lo6mr3mr5mxl/9.lo10m5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo2mn4mn3mnl/9.2lmn3lmnlmnl/10.lmnl.lmnlmnl/10.G2FG.G2Flmnl/11.2G3.3G2FG/19.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo7m3r6mnl/6.3lo6mr3mr5mxl/9.lo10m5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G'],
        left:['14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo7m3r6mnl/6.3lo6mr3mr5mxl/9.lo10m5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/7.lmn12mnl/7.lmn3lmn3lmnlmnl/7.lmnl.lmnl.lmnlmnl/7.G2FG.lmnl.lmnl2FG/8.2G2.G2FG.G2F3G/13.2G3.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo7m3r6mnl/6.3lo6mr3mr5mxl/9.lo10m5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G','14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo7m3r6mnl/6.3lo6mr3mr5mxl/9.lo10m5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo2mn4mn3mnl/9.2lmn3lmnlmnl/10.lmnl.lmnlmnl/10.G2FG.G2FGmnl/11.2G3.3G2FG/19.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo7m3r6mnl/6.3lo6mr3mr5mxl/9.lo10m5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G'],
      },
      sleep:{
        front:['10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo18mn3qmnl/.lom2qo18mn2qmnl/2.2l2o3mrmr8mrmr3m2n2l/4.lo4mr3m4v3mr4mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m10v4mnl/6.lo3mz3v2y3vz3mnl/7.2lo2mz6vz2mn2l/9.2lAoz4vznA2l/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.l2omnz2vzmvmnl/10.lomn4momnl/10.lmFn4lomnl/10.G3FG2.lmFnl/11.3G3.G3FG/18.3G','9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo18mn3qmnl/.lom2qo18mn2qmnl/2.2l2o3mrmr8mrmr3m2n2l/4.lo4mr3m4v3mr4mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m10v4mnl/6.lo3mz3v2y3vz3mnl/7.2lo2mz6vz2mn2l/9.3loz4vzn3l/11.10A/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzmvmnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G','10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo18mn3qmnl/.lom2qo18mn2qmnl/2.2l2o3mrmr8mrmr3m2n2l/4.lo4mr3m4v3mr4mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m10v4mnl/6.lo3mz3v2y3vz3mnl/7.2lo2mz6vz2mn2l/9.2lAoz4vznA2l/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzom2nl/10.lomn4momnl/10.lomn4lmFnl/10.lmFnl2.G3FG/10.G3FG3.3G/11.3G','9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo18mn3qmnl/.lom2qo18mn2qmnl/2.2l2o3mrmr8mrmr3m2n2l/4.lo4mr3m4v3mr4mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m10v4mnl/6.lo3mz3v2y3vz3mnl/7.2lo2mz6vz2mn2l/9.3loz4vzn3l/11.10A/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mnE/8.lo3mz4vz3mvzE/8.lo3mz4vzmvmzE/8.lomvmz4vz3mnl/9.lo3mz2vzmvmnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G'],
        right:['14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo16mnl/6.3lo6mr3mr5mxl/9.lo6m3rm5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/7.lmn12mnl/7.lmn3lmn3lmnlmnl/7.lmnl.lmnl.lmnlmnl/7.G2FG.lmnl.lmnG2FG/8.2G2.G2FG.G2F3G/13.2G3.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo16mnl/6.3lo6mr3mr5mxl/9.lo6m3rm5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G','14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo16mnl/6.3lo6mr3mr5mxl/9.lo6m3rm5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo2mn4mn3mnl/9.2lmn3lmnlmnl/10.lmnl.lmnlmnl/10.G2FG.G2Flmnl/11.2G3.3G2FG/19.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo16mnl/6.3lo6mr3mr5mxl/9.lo6m3rm5vnl/9.lo5m2w2m6vl/10.lo8mz3v2yl/7.E3.lo8mn2E2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.lo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G'],
        left:['14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo16mnl/6.3lo6mr3mr5mxl/9.lo6m3rm5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/7.lmn12mnl/7.lmn3lmn3lmnlmnl/7.lmnl.lmnl.lmnlmnl/7.G2FG.lmnl.lmnl2FG/8.2G2.G2FG.G2F3G/13.2G3.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo16mnl/6.3lo6mr3mr5mxl/9.lo6m3rm5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G','14.a/13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo16mnl/6.3lo6mr3mr5mxl/9.lo6m3rm5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo2mn4mn3mnl/9.2lmn3lmnlmnl/10.lmnl.lmnlmnl/10.G2FG.G2FGmnl/11.2G3.3G2FG/19.2G','13.aba.a/12.abc2ab2e/11.fd2gdfb2he/10.ljg2kgjh2khl/9.lo2m2gm2j2hmnl/8.lo2m3p7mnl/6.3lo13mn2l/5.lo2mo15mnl/4.lo3qo16mnl/5.lo2mo16mnl/6.3lo6mr3mr5mxl/9.lo6m3rm5vnl/9.lo5m2w2m6vE/10.lo8mz3v2yl/7.E3.lo8mnlE2l/6.EvE5lo4mn2A/6.Evzo7mCBCBCl/7.Eo2mv6mD2CDnl/7.lo6mv3mD2mnl/7.lo3mv9mnl/7.lo6mz2vz3mnl/8.lo11mnl/9.13l/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.lmnmnl.lmnmnl/9.G4FG.G4FG/10.4G3.4G'],
      },
    },
    sway:'10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp14mn4l/.2lo3mo16mn3mn2l/lom3qo3mr10mr3mn3qmnl/.lom2qo2mrhs8mrhs2mn2qmnl/2.2l2o3mr2s8mr2s3m2n2l/4.lo3mtut2m4v2mtut3mnl/4.lom3w2m3v2x3v2m3wmnl/5.lo4m3vy2vy3v4mnl/6.lo3mz3v2x3vz3mnl/7.2lo2mz6vz2mn2l/9.2lAoz4vznA2l/10.lB2CB2DB2CBl/9.loD2CD2CD2CDnl/8.lomvmzD2vDz3mn2E/8.lo3mz4vz3m2vzE/8.lo3mz4vzmvmz2E/8.lomvmz4vz3mnl/9.lo3mz2vzmvmnl/10.lomn4momnl/10.lomn4lomnl/10.lmFnl2.lmFnl/10.G3FG2.G3FG/11.3G4.3G',
    concern:'//10.a10.a/9.ab2a6.2aba/8.abcdba.2e.abdcba/8.fd2gdfe2hefd2idf/7.fjg2kgjh2khji2kijf/8.lj2gjmj2h2jm2inl/7.lom2p11mnl/3.4lomp2mr6mr4mn4l/.2lo3mom3r8m3rmn3mn2l/lom3qo18mn3qmnl/.lom2qo2m3r8m3r2mn2qmnl/2.2l2o3mshr8mshr3m2n2l/4.lo3m2sr2m4v2m2sr3mnl/4.lom2wHIt3v2x3vtIH2wmnl/5.lomIHm10vmHImnl/6.loH2mz3v2y3vz2mHnl/7.2lo2mzvy2vyvz2mn2l/9.2lAoz4vznA2l/9.loB2C4D2CBnl/8.lo2nCD2CD2CD3nl/7.l2opomnC2DCnmop2nl/7.l2opoc2F2n2Fc2omnl/7.l2o2m3F2b3F2m2nl/7.lomnm2n4v2nmnmnl/8.lom2n6v2nmnl/9.lo2mz4vz2mnl/10.2lo6mn2l/12.8l'
  };
  // jadu-art:end
  // miyu-art:start  Written by 아트원본/주민도트/미유/export_miyu.py from the hand-placed grids there; draw her there, not here.
  // Each frame carries its own outline. Rows are split by "/", a number repeats the next letter, "." is empty.
  const miyuInk={a:'#53405c',b:'#958cc0',c:'#746c9f',d:'#574f79',e:'#643450',f:'#74265a',g:'#e682be',h:'#b2468a',i:'#ffc9be',j:'#fff4dc',k:'#c6b9e1',l:'#fffdf6',m:'#eddddf',n:'#fff6ea',o:'#4d3747',p:'#ffffff',q:'#1f1640',r:'#f2a1c4',s:'#ffd1c3',t:'#ffa9ae',u:'#9a7ff0',v:'#874955',w:'#895f62',x:'#d6bacf',y:'#3e3a70',z:'#d8dcf0',A:'#e6d0a6',B:'#e98ca4',C:'#6a4cc0'};
  // The bow colours (fill, light, shade, line); a ribbon she has been given replaces these four.
  const miyuBow=['#b2468a','#e682be','#74265a','#643450'];
  const miyuArt={
    front:{awake:'//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl4no9no4nmcda/2.abl4nopq7nopq4nmda/2.abl4no2q3nr3no2q4nmda/2.abls2tsnounvnvnv2nous2tsmda/3.ablts6nvnv6ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9xcda.ab3cya/7.a2bc2hg3zg2h2cd2adadcda/6.a2b2cdcljpAmcd3cd3abcda/6.ab3nyl2nA2nmy3nd2ab2cda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3cd2a/8.abc3m4n3mdb3cda/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w',happy:'//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl5no9no5nmda/2.abl4nono3nr3nono4nmda/2.abls2ts5n3v5ns2tsmda/3.ablts6nvtv6ntsmda/4.abl8nv8nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9xcda.ab3cya/7.a2bc2hg3zg2h2cd2adadcda/6.a2b2cdcljpAmcd3cd3abcda/6.ab3nyl2nA2nmy3nd2ab2cda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3cd2a/8.abc3m4n3mdb3cda/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w',sleep:'//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl21nmda/2.abl4nono3nr3nono4nmda/2.abls2tsno4nv4nons2tsmda/3.ablts15ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9xcda.ab3cya/7.a2bc2hg3zg2h2cd2adadcda/6.a2b2cdcljpAmcd3cd3abcda/6.ab3nyl2nA2nmy3nd2ab2cda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3cd2a/8.abc3m4n3mdb3cda/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w',shy:'//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl21nmda/2.abl4n3o3nr3n3o4nmda/2.abl4tnuq2nvnv2nqun4tmda/3.abBsBs6nv6nBsBsda/4.abl17nmda/5.ablm14nmd4a/6.2abm3y2m3y4mdw2a2kba/8.ay3n2y3nyxcda.ab3cya/7.abym2n2y2nmyh2cd2adadcda/6.a2bc3dlj3dcd3cd3abcda/6.ab3nyl2nA2nmy3nd2ab2cda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3cd2a/8.abc3m4n3mdb3cda/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w',surprised:'//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl3n3o7n3o3nmcda/2.abl4nopo7nopo4nmda/2.abl4noqo3nr3noqo4nmda/2.abls2ts3o3nv3n3os2tsmda/3.ablts7nv7ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2a3d11mdw2a2kba/6.ad3nd8xcda.ab3cya/6.admnmdhg3zg2h2cd2adadcda/6.ab4dcljpAmcd3cd3abcda/6.ab3nyl2nA2nmy3nd2ab2cda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3cd2a/8.abc3m4n3mdb3cda/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w',sad:'//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl5no7no5nmcda/2.abl5npq7nqp5nmda/2.abl5noq3nr3nqo5nmda/2.abls2tsnzu3nv3nuzns2tsmda/3.ablts6nvnv6ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9xcda.ab3cya/7.a2bc2hg3zg2h2cd2adadcda/6.a2b2cdcljpAmcd3cd3abcda/6.ab3nyl2nA2nmy3nd2ab2cda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3cd2a/8.abc3m4n3mdb3cda/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w',sulky:'//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl4n3o7n3o4nmda/2.abl4nouq3nr3nouq4nmda/2.abls2ts6n2v5ns2tsmda/3.ablts15ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9xcda.ab3cya/7.a2bc2hg3zg2h2cd2adadcda/6.a2b2cdcljpAmcd3cd3abcda/6.ab3nyl2nA2nmy3nd2ab2cda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3cd2a/8.abc3m4n3mdb3cda/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w'},
    right:{awake:'//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl3no8no3nmda/4.ab3cl3nopq6nopq3nmw/4.ab2cl4no2q3nr2no2q3nmw/3.2ab2cls2tsnounvnvnvnous2tmw/2.a2k2bclnts6nvnv5ntmw/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',happy:'//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl4no8no4nmw/4.ab2cl4nono3nr2nono3nmw/3.2ab2cls2ts5n3v4ns2tmw/2.a2k2bclnts6nvtv5ntmw/.ab3cybcl9nv6nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',sleep:'//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/4.ab2cl4nono3nr2nono3nmw/3.2ab2cls2tsno4nv3nons2tmw/2.a2k2bclnts14ntmw/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',shy:'//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/4.ab2cl4n3o3nr2n3o3nmw/3.2ab2cl4tnuq2nvnvnqun3tmw/2.a2k2bclBsBs6nv5nBsBw/.ab3cybcl16nma/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',surprised:'//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl2n3o6n3o2nmda/4.ab3cl3nopo6nopo3nmw/4.ab2cl4noqo3nr2noqo3nmw/3.2ab2cls2ts3o3nv2n3os2tmw/2.a2k2bclnts7nv6ntmw/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',sad:'//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl4no6no4nmda/4.ab3cl4npq6nqp4nmw/4.ab2cl5noq3nr2nqo4nmw/3.2ab2cls2tsnzu3nv2nuzns2tmw/2.a2k2bclnts6nvnv5ntmw/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',sulky:'//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl3n3o6n3o3nmw/4.ab2cl4nouq3nr2nouq3nmw/3.2ab2cls2ts6n2v4ns2tmw/2.a2k2bclnts14ntmw/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w'},
    left:{awake:'//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl3no8no3nmda/4.ab3cl3nopq6nopq3nmw/4.ab2cl4no2q3nr2no2q3nmw/3.2ab2cls2tsnounvnvnvnous2tmw/2.a2k2bclnts6nvnv5ntmw/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',happy:'//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl4no8no4nmw/4.ab2cl4nono3nr2nono3nmw/3.2ab2cls2ts5n3v4ns2tmw/2.a2k2bclnts6nvtv5ntmw/.ab3cybcl9nv6nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',sleep:'//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/4.ab2cl4nono3nr2nono3nmw/3.2ab2cls2tsno4nv3nons2tmw/2.a2k2bclnts14ntmw/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',shy:'//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/4.ab2cl4n3o3nr2n3o3nmw/3.2ab2cl4tnuq2nvnvnqun3tmw/2.a2k2bclBsBs6nv5nBsBa/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',surprised:'//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl2n3o6n3o2nmda/4.ab3cl3nopo6nopo3nmw/4.ab2cl4noqo3nr2noqo3nmw/3.2ab2cls2ts3o3nv2n3os2tmw/2.a2k2bclnts7nv6ntmw/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',sad:'//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl4no6no4nmda/4.ab3cl4npq6nqp4nmw/4.ab2cl5noq3nr2nqo4nmw/3.2ab2cls2tsnzu3nv2nuzns2tmw/2.a2k2bclnts6nvnv5ntmw/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w',sulky:'//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl3n3o6n3o3nmw/4.ab2cl4nouq3nr2nouq3nmw/3.2ab2cls2ts6n2v4ns2tmw/2.a2k2bclnts14ntmw/.ab3cybcl16nmw/.abca2dabcl14nmw/.abcd2a.a2b13m2w/.abcda2.ab3c9xaw/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w'},
    up:{awake:'//6.3a13.3a/3.3ebcda4e7.abcda/2.efh2g2cdh2gfe6ab3cda/2.ef3hgj3h2gf4cdb4cda/2.efhfhf2jf2hgf2b4cd3cda/3.ef2hfckf2hf9cdcda/4.e2f4c2f11c2da/4.ab19cda/3.ab21cda/3.ab21cda/2.ab23cda/2.ab23cda/2.ab23cda/2.ab23cda/3.ab21cda/4.ab20da/2.4abc15dcda/.ab2k3ab2c9y2cd2a/ay3cba.abcb7cdcda/adcdad2ab2c3zhjh3z2cda/adcb3ab15cda/ad2cb2ab15cda/ad3cbab15cda/.2ad3c2b13cda/3.ad3c2bc3d4c4da/4.a5d2b2c3d2b2cda/5.6a3d4a3da/11.3a4.3a'},
    walk:{
      awake:{
        front:['//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl4no9no4nmcda/2.abl4nopq7nopq4nmda/2.abl4no2q3nr3no2q4nmda/2.abls2tsnounvnvnv2nous2tsmda/3.ablts6nvnv6ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/7.a2bc9xcda.ab3cya/6.a2b2cdhg3zg2h2cd2adadcda/6.ab3nycljpAmcd3cd3abcda/6.abnmnyl2nA2nmy3nd2ab2cda/6.abc2dl7nynmndab3cda/7.ab2c3m5nm3db3cd2a/8.abl3nm3n3mdb3cda/9.ad3m3dl3nm4da/10.a3w3aw3mw4a/18.3w','/6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl4no9no4nmcda/2.abl4nopq7nopq4nmda/2.abl4no2q3nr3no2q4nmda/2.abls2tsnounvnvnv2nous2tsmda/3.ablts6nvnv6ntsmda/4.abl17nmda/5.ablm14nmda/6.2ab13mdwa/8.abc9xcda3.3a/8.ab11cda2.a2kba/7.a2bc2hg3zg2h2cd2ab3cya/6.a2b2cdcljpAmcd3cdadadcda/6.ab3nyl2nA2nmy3nd3abcda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3c2da/8.abc3m4n3mdb3cd2a/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w','//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl4no9no4nmcda/2.abl4nopq7nopq4nmda/2.abl4no2q3nr3no2q4nmda/2.abls2tsnounvnvnv2nous2tsmda/3.ablts6nvnv6ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9x2cd2ab3cya/7.a2bc2hg3zghd3cdadadcda/6.a2b2cdcljpAmcy3nd3abcda/6.ab3nyl2nA2nmynmnd2ab2cda/6.abnmny7nm2dcdab3cda/7.ab2dl6n3mcdb3cd2a/8.abc3m3nl3nmb3cda/9.wl3nm3d3m5da/10.w3mw3a3w5a/11.3w','/6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl4no9no4nmcda/2.abl4nopq7nopq4nmda/2.abl4no2q3nr3no2q4nmda/2.abls2tsnounvnvnv2nous2tsmda/3.ablts6nvnv6ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9xcda.ab3cya/8.ab11cda.adadcda/7.a2bc2hg3zg2h2cda.2abcda/6.a2b2cdcljpAmcd3cd2ab2cda/6.ab3nyl2nA2nmy3ndab2cda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3cd2a/8.abc3m4n3mdb3cda/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w'],
        right:['//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl3no8no3nmda/4.ab3cl3nopq6nopq3nmw/4.ab2cl4no2q3nr2no2q3nmw/4.ab2cls2tsnounvnvnvnous2tmw/3.3abclnts6nvnv5ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d2a2b13m2w/.abcd2a.ab3c9xaw/.abcd3ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/2.a2b2cb4cb3cdc4nmda/3.2abcb4cbc2nd5nmda/5.a2dbc3mdnmc4nmda/6.2awl3nm3c2n3mw/9.w3m5dl3nmw/10.3w5aw3mw/19.3w','/8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl3no8no3nmda/4.ab3cl3nopq6nopq3nmw/4.ab2cl4no2q3nr2no2q3nmw/4.ab2cls2tsnounvnvnvnous2tmw/3.3abclnts6nvnv5ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w','//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl3no8no3nmda/4.ab3cl3nopq6nopq3nmw/3.2ab2cl4no2q3nr2no2q3nmw/2.a2kb2cls2tsnounvnvnvnous2tmw/.ab3cbclnts6nvnv5ntmw/.abca2dbcl16nmw/.abcd3abcl14nmw/.abcda2.a2b13m2w/2.abcda.ab3c9xaw/2.ab2cdab8c3z2jda/3.ab2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc3mnmda/6.3ab2c3mcl3n2ma/9.adl3nmd3mdw/10.aw3mwa3wa/12.3w','/8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl3no8no3nmda/4.ab3cl3nopq6nopq3nmw/4.ab2cl4no2q3nr2no2q3nmw/4.ab2cls2tsnounvnvnvnous2tmw/3.3abclnts6nvnv5ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w'],
        left:['//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl3no8no3nmda/4.ab3cl3nopq6nopq3nmw/4.ab2cl4no2q3nr2no2q3nmw/4.ab2cls2tsnounvnvnvnous2tmw/3.3abclnts6nvnv5ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d2a2b13m2w/.abcd2a.ab3c9xaw/.abcd3ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/2.a2b2cb4cb3cdc4nmda/3.2abcb4cbc2nd5nmda/5.a2dbc3mdnmc4nmda/6.3al3nm3c2n3mw/9.w3m5dl3nmw/10.3w5aw3mw/19.3w','/8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl3no8no3nmda/4.ab3cl3nopq6nopq3nmw/4.ab2cl4no2q3nr2no2q3nmw/4.ab2cls2tsnounvnvnvnous2tmw/3.3abclnts6nvnv5ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w','//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl3no8no3nmda/4.ab3cl3nopq6nopq3nmw/3.2ab2cl4no2q3nr2no2q3nmw/2.a2kb2cls2tsnounvnvnvnous2tmw/.ab3cbclnts6nvnv5ntmw/.abca2dbcl16nmw/.abcd3abcl14nmw/.abcda2.a2b13m2w/2.abcda.ab3c9xaw/2.ab2cdab8c3z2jda/3.ab2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc3mnmda/6.3ab2c3mcl3n2mw/9.adl3nmd3mda/10.aw3mwa3wa/12.3w','/8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl3no8no3nmda/4.ab3cl3nopq6nopq3nmw/4.ab2cl4no2q3nr2no2q3nmw/4.ab2cls2tsnounvnvnvnous2tmw/3.3abclnts6nvnv5ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w'],
        up:['//6.3a13.3a/3.3ebcda4e7.abcda/2.efh2g2cdh2gfe6ab3cda/2.ef3hgj3h2gf4cdb4cda/2.efhfhf2jf2hgf2b4cd3cda/3.ef2hfckf2hf9cdcda/4.e2f4c2f11c2da/4.ab19cda/3.ab21cda/3.ab21cda/2.ab23cda/2.ab23cda/2.ab23cda/2.ab23cda/3.ab21cda/4.ab20da/2.4abc15dcda/.ab2k3ab2c9y2cd2a/ay3cba.abcb7cdcda/adcdad2ab2c3zhjh3z2cda/adcb3ab15cda/ad2cb2ab15cda/ad3cbab15cda/.2ad3c2b2c3d8cda/3.ad3c4b2cd3c4da/4.a12d2b2cda/5.13a3da/18.3a','/6.3a13.3a/3.3ebcda4e7.abcda/2.efh2g2cdh2gfe6ab3cda/2.ef3hgj3h2gf4cdb4cda/2.efhfhf2jf2hgf2b4cd3cda/3.ef2hfckf2hf9cdcda/4.e2f4c2f11c2da/4.ab19cda/3.ab21cda/3.ab21cda/2.ab23cda/2.ab23cda/2.ab23cda/2.ab23cda/3.ab21cda/4.ab20da/5.abc15dcda/6.2ab2c9y2cd2a/2.3a3.abcb7cdcda/.ab2ka2.ab11cda/ay3cb2ab2c3zhjh3z2cda/adcdadab15cda/adcb3ab15cda/ad3cbab15cda/.a2d3c2b13cda/2.2ad3c2bc3d4c4da/4.a5d2b2c3d2b2cda/5.6a3d4a3da/11.3a4.3a','//6.3a13.3a/3.3ebcda4e7.abcda/2.efh2g2cdh2gfe6ab3cda/2.ef3hgj3h2gf4cdb4cda/2.efhfhf2jf2hgf2b4cd3cda/3.ef2hfckf2hf9cdcda/4.e2f4c2f11c2da/4.ab19cda/3.ab21cda/3.ab21cda/2.ab23cda/2.ab23cda/2.ab23cda/2.ab23cda/3.ab21cda/4.ab20da/2.4abc15dcda/.ab2k3ab2c9y2cd2a/ay3cba.abcb7cdcda/adcdad2ab2c3zhjh3z2cda/adcb3ab15cda/ad2cb2ab15cda/ad3cbab15cda/.2ad3c2b9c3dcda/3.ad3c2bc3d3c2b2cda/4.a5d2b2c7da/5.6a3d7a/11.3a','/6.3a13.3a/3.3ebcda4e7.abcda/2.efh2g2cdh2gfe6ab3cda/2.ef3hgj3h2gf4cdb4cda/2.efhfhf2jf2hgf2b4cd3cda/3.ef2hfckf2hf9cdcda/4.e2f4c2f11c2da/4.ab19cda/3.ab21cda/3.ab21cda/2.ab23cda/2.ab23cda/2.ab23cda/2.ab23cda/3.ab21cda/4.ab20da/2.4abc15dcda/.ab2k3ab2c9y2cd2a/ay3cba.abcb7cdcda/adcdada.ab11cda/adcb2a.ab2c3zhjh3z2cda/ad2cb2ab15cda/.ad2cbab15cda/ad3cbab15cda/.2ad3c2b13cda/3.ad3c2bc3d4c4da/4.a5d2b2c3d2b2cda/5.6a3d4a3da/11.3a4.3a'],
      },
      happy:{
        front:['//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl5no9no5nmda/2.abl4nono3nr3nono4nmda/2.abls2ts5n3v5ns2tsmda/3.ablts6nvtv6ntsmda/4.abl8nv8nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/7.a2bc9xcda.ab3cya/6.a2b2cdhg3zg2h2cd2adadcda/6.ab3nycljpAmcd3cd3abcda/6.abnmnyl2nA2nmy3nd2ab2cda/6.abc2dl7nynmndab3cda/7.ab2c3m5nm3db3cd2a/8.abl3nm3n3mdb3cda/9.ad3m3dl3nm4da/10.a3w3aw3mw4a/18.3w','/6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl5no9no5nmda/2.abl4nono3nr3nono4nmda/2.abls2ts5n3v5ns2tsmda/3.ablts6nvtv6ntsmda/4.abl8nv8nmda/5.ablm14nmda/6.2ab13mdwa/8.abc9xcda3.3a/8.ab11cda2.a2kba/7.a2bc2hg3zg2h2cd2ab3cya/6.a2b2cdcljpAmcd3cdadadcda/6.ab3nyl2nA2nmy3nd3abcda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3c2da/8.abc3m4n3mdb3cd2a/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w','//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl5no9no5nmda/2.abl4nono3nr3nono4nmda/2.abls2ts5n3v5ns2tsmda/3.ablts6nvtv6ntsmda/4.abl8nv8nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9x2cd2ab3cya/7.a2bc2hg3zghd3cdadadcda/6.a2b2cdcljpAmcy3nd3abcda/6.ab3nyl2nA2nmynmnd2ab2cda/6.abnmny7nm2dcdab3cda/7.ab2dl6n3mcdb3cd2a/8.abc3m3nl3nmb3cda/9.wl3nm3d3m5da/10.w3mw3a3w5a/11.3w','/6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl5no9no5nmda/2.abl4nono3nr3nono4nmda/2.abls2ts5n3v5ns2tsmda/3.ablts6nvtv6ntsmda/4.abl8nv8nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9xcda.ab3cya/8.ab11cda.adadcda/7.a2bc2hg3zg2h2cda.2abcda/6.a2b2cdcljpAmcd3cd2ab2cda/6.ab3nyl2nA2nmy3ndab2cda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3cd2a/8.abc3m4n3mdb3cda/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w'],
        right:['//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl4no8no4nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2ts5n3v4ns2tmw/3.3abclnts6nvtv5ntmw/2.a2kbabcl9nv6nmw/.ab3cyabcl14nmw/.abca2d2a2b13m2w/.abcd2a.ab3c9xaw/.abcd3ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/2.a2b2cb4cb3cdc4nmda/3.2abcb4cbc2nd5nmda/5.a2dbc3mdnmc4nmda/6.2awl3nm3c2n3mw/9.w3m5dl3nmw/10.3w5aw3mw/19.3w','/8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl4no8no4nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2ts5n3v4ns2tmw/3.3abclnts6nvtv5ntmw/2.a2kbabcl9nv6nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w','//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl4no8no4nmw/3.2ab2cl4nono3nr2nono3nmw/2.a2kb2cls2ts5n3v4ns2tmw/.ab3cbclnts6nvtv5ntmw/.abca2dbcl9nv6nmw/.abcd3abcl14nmw/.abcda2.a2b13m2w/2.abcda.ab3c9xaw/2.ab2cdab8c3z2jda/3.ab2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc3mnmda/6.3ab2c3mcl3n2ma/9.adl3nmd3mdw/10.aw3mwa3wa/12.3w','/8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl4no8no4nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2ts5n3v4ns2tmw/3.3abclnts6nvtv5ntmw/2.a2kbabcl9nv6nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w'],
        left:['//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl4no8no4nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2ts5n3v4ns2tmw/3.3abclnts6nvtv5ntmw/2.a2kbabcl9nv6nmw/.ab3cyabcl14nmw/.abca2d2a2b13m2w/.abcd2a.ab3c9xaw/.abcd3ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/2.a2b2cb4cb3cdc4nmda/3.2abcb4cbc2nd5nmda/5.a2dbc3mdnmc4nmda/6.3al3nm3c2n3mw/9.w3m5dl3nmw/10.3w5aw3mw/19.3w','/8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl4no8no4nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2ts5n3v4ns2tmw/3.3abclnts6nvtv5ntmw/2.a2kbabcl9nv6nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w','//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl4no8no4nmw/3.2ab2cl4nono3nr2nono3nmw/2.a2kb2cls2ts5n3v4ns2tmw/.ab3cbclnts6nvtv5ntmw/.abca2dbcl9nv6nmw/.abcd3abcl14nmw/.abcda2.a2b13m2w/2.abcda.ab3c9xaw/2.ab2cdab8c3z2jda/3.ab2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc3mnmda/6.3ab2c3mcl3n2mw/9.adl3nmd3mda/10.aw3mwa3wa/12.3w','/8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl4no8no4nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2ts5n3v4ns2tmw/3.3abclnts6nvtv5ntmw/2.a2kbabcl9nv6nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w'],
      },
      sleep:{
        front:['//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl21nmda/2.abl4nono3nr3nono4nmda/2.abls2tsno4nv4nons2tsmda/3.ablts15ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/7.a2bc9xcda.ab3cya/6.a2b2cdhg3zg2h2cd2adadcda/6.ab3nycljpAmcd3cd3abcda/6.abnmnyl2nA2nmy3nd2ab2cda/6.abc2dl7nynmndab3cda/7.ab2c3m5nm3db3cd2a/8.abl3nm3n3mdb3cda/9.ad3m3dl3nm4da/10.a3w3aw3mw4a/18.3w','/6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl21nmda/2.abl4nono3nr3nono4nmda/2.abls2tsno4nv4nons2tsmda/3.ablts15ntsmda/4.abl17nmda/5.ablm14nmda/6.2ab13mdwa/8.abc9xcda3.3a/8.ab11cda2.a2kba/7.a2bc2hg3zg2h2cd2ab3cya/6.a2b2cdcljpAmcd3cdadadcda/6.ab3nyl2nA2nmy3nd3abcda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3c2da/8.abc3m4n3mdb3cd2a/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w','//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl21nmda/2.abl4nono3nr3nono4nmda/2.abls2tsno4nv4nons2tsmda/3.ablts15ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9x2cd2ab3cya/7.a2bc2hg3zghd3cdadadcda/6.a2b2cdcljpAmcy3nd3abcda/6.ab3nyl2nA2nmynmnd2ab2cda/6.abnmny7nm2dcdab3cda/7.ab2dl6n3mcdb3cd2a/8.abc3m3nl3nmb3cda/9.wl3nm3d3m5da/10.w3mw3a3w5a/11.3w','/6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl19nmcda/2.abl21nmda/2.abl4nono3nr3nono4nmda/2.abls2tsno4nv4nons2tsmda/3.ablts15ntsmda/4.abl17nmda/5.ablm14nmd4a/6.2ab13mdw2a2kba/8.abc9xcda.ab3cya/8.ab11cda.adadcda/7.a2bc2hg3zg2h2cda.2abcda/6.a2b2cdcljpAmcd3cd2ab2cda/6.ab3nyl2nA2nmy3ndab2cda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3cd2a/8.abc3m4n3mdb3cda/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w'],
        right:['//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2tsno4nv3nons2tmw/3.3abclnts14ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d2a2b13m2w/.abcd2a.ab3c9xaw/.abcd3ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/2.a2b2cb4cb3cdc4nmda/3.2abcb4cbc2nd5nmda/5.a2dbc3mdnmc4nmda/6.2awl3nm3c2n3mw/9.w3m5dl3nmw/10.3w5aw3mw/19.3w','/8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2tsno4nv3nons2tmw/3.3abclnts14ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w','//8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/3.2ab2cl4nono3nr2nono3nmw/2.a2kb2cls2tsno4nv3nons2tmw/.ab3cbclnts14ntmw/.abca2dbcl16nmw/.abcd3abcl14nmw/.abcda2.a2b13m2w/2.abcda.ab3c9xaw/2.ab2cdab8c3z2jda/3.ab2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc3mnmda/6.3ab2c3mcl3n2ma/9.adl3nmd3mdw/10.aw3mwa3wa/12.3w','/8.3a12.3a/7.abcda8.3ebcd2e/6.ab3cda.5ae2gh3cghe/6.abci2cdab4cfg3hjg2hfe/6.abc2ic3b2k2bf2hf2jfhfe/6.abcibkb7cfhfcdfhfe/6.a2b10clmf3cdfe/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2tsno4nv3nons2tmw/3.3abclnts14ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4ma/9.wl3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w'],
        left:['//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2tsno4nv3nons2tmw/3.3abclnts14ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d2a2b13m2w/.abcd2a.ab3c9xaw/.abcd3ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/2.a2b2cb4cb3cdc4nmda/3.2abcb4cbc2nd5nmda/5.a2dbc3mdnmc4nmda/6.3al3nm3c2n3mw/9.w3m5dl3nmw/10.3w5aw3mw/19.3w','/8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2tsno4nv3nons2tmw/3.3abclnts14ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w','//8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/3.2ab2cl4nono3nr2nono3nmw/2.a2kb2cls2tsno4nv3nons2tmw/.ab3cbclnts14ntmw/.abca2dbcl16nmw/.abcd3abcl14nmw/.abcda2.a2b13m2w/2.abcda.ab3c9xaw/2.ab2cdab8c3z2jda/3.ab2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc3mnmda/6.3ab2c3mcl3n2mw/9.adl3nmd3mda/10.aw3mwa3wa/12.3w','/8.3a12.3a/5.3ebcda4e6.abcda/4.efh2g2cdh2gfe5ab3cda/4.ef3hgj3h2gf4cd2cicda/4.efhfhf2jf2hgf2b4cdicda/5.ef2hfbkf2hf8cdcda/6.e2f4c2f4clm4c2da/6.ab9cl4nm3cda/5.ab7cl9nm2cda/5.ab5cl13nmda/4.ab4cl16nmda/4.ab3cl18nmw/4.ab2cl4nono3nr2nono3nmw/4.ab2cls2tsno4nv3nons2tmw/3.3abclnts14ntmw/2.a2kbabcl16nmw/.ab3cyabcl14nmw/.abca2d3ab13m2w/.abcd2a.ab3c9x2w/.abcda2.ab11cda/2.abcd2ab8c3z2jda/2.a2b2cb5c2b3c2njAmda/3.ab2cb4cb3cdc4nmda/4.abcb4cbc2nd5nmda/5.a2db4cdnmc4nmda/6.3abc3m3cn4mw/9.al3nm2dl3nmw/10.w3mw2aw3mw/11.3w4.3w'],
      },
    },
    sway:'//6.3a13.3a/5.abcda7.4eabcd3e/4.ab3cd6aef2ghb2c2ghfe/4.abci2cdb4cf2g3hjg3hfe/4.abc2ibc2b2kbfg2hf2jfhfhfe/4.abcbckb6cf2hf2cf2hfe/4.a2b7clm2c2f4c2fe/4.ab6cl4nm7cda/3.ab4cl10nm5cda/3.ab2cl15nm2cda/2.abcl4no9no4nmcda/2.abl4nopq7nopq4nmda/2.abl4no2q3nr3no2q4nmda/2.abls2tsnounvnvnv2nous2tsmda/3.ablts6nvnv6ntsmda/4.abl17nmda/5.ablm14nmda/6.2ab13mdwa.3a/8.abc9xcda2.a2kba/7.a2bc2hg3zg2h2cd2ab3cya/6.a2b2cdcljpAmcd3cdadadcda/6.ab3nyl2nA2nmy3nd3abcda/6.abnmny7nynmndab3cda/7.ab2dl7nm3db3c2da/8.abc3m4n3mdb3cd2a/9.wl3nm2dl3nm4da/10.w3mw2aw3mw4a/11.3w4.3w',
    portrait:{awake:'//7.4a26.4a/6.ab2cda17.4e3.eb2cda/6.ab3cda15.e3gheae3ghda/6.ab4cda13.e2g3hgj4hfda/5.ab2ci2Bcda2.11ag2hfhjA2hfhfcda/5.ab2ci3Bcd2ab10c4hfhfhf2hfcda/5.ab2ci4Bcb2c2b4k2b3chf2hcB3hf2cda/4.ab2ci4B2b2k13c2f2cdB2fBi2cda/4.ab2ciBb26cdBi2cda/4.ab2cb30cd2cda/3.ab2cb13clm17cd2cda/4.2ab13cl3nm16cd2a/4.ab13cl5nm16cda/4.ab11cl9nm14cda/3.ab11cl13nm12cda/3.ab9cl17nm10cda/2.ab8cl21nm9cda/2.ab6cl25nm7cda/.ab5cl29nm6cda/.ab4cl6n2o16n2o5nm5cda/.ab3cl6no2pq14no2pq5nm4cda/.ab2cl7nop2q14nop2q6nm3cda/.abcl8no3q14no3q7nm2cda/.abl9noCuq6n2r6noCuq8nmcda/.abl4ns2ts2n2u5nvn2vnv5n2uns2ts5nmda/2.wl3ns4ts9nv2nv8ns4ts4nma/2.wl4ns2ts23ns2ts5nmw/3.wl38nmw/3.wl38nmw/4.wl36nmw/5.wl34nmw/6.wl32nmw/7.2wl28nm2w/9.3wl23m3w/11.ab2c18m2cda/10.ab7c10x7cda/9.ab26cda/9.ab3c2z2j2z8j2z2j2z3cda/8.ab10cl2j2p2jm10cda/8.ab9cln5jAnm9cda/7.ab2c2b5cl3n4A3nm9cda/7.abc2b2cndcl12nmcdc2ncdcda/7.abcb3nmdl14nmd3ncdcda/7.abcb3nmdl14nmdm2nmdcda/7.ab2c4dl16nm4d2cda/7.ab6cl16nm6cda',happy:'//7.4a26.4a/6.ab2cda17.4e3.eb2cda/6.ab3cda15.e3gheae3ghda/6.ab4cda13.e2g3hgj4hfda/5.ab2ci2Bcda2.11ag2hfhjA2hfhfcda/5.ab2ci3Bcd2ab10c4hfhfhf2hfcda/5.ab2ci4Bcb2c2b4k2b3chf2hcB3hf2cda/4.ab2ci4B2b2k13c2f2cdB2fBi2cda/4.ab2ciBb26cdBi2cda/4.ab2cb30cd2cda/3.ab2cb13clm17cd2cda/4.2ab13cl3nm16cd2a/4.ab13cl5nm16cda/4.ab11cl9nm14cda/3.ab11cl13nm12cda/3.ab9cl17nm10cda/2.ab8cl21nm9cda/2.ab6cl25nm7cda/.ab5cl29nm6cda/.ab4cl31nm5cda/.ab3cl7n2o16n2o6nm4cda/.ab2cl7no2no14no2no6nm3cda/.abcl37nm2cda/.abl19n2r18nmcda/.abl4ns2ts9n6v8ns2ts5nmda/2.wl3ns4ts8nv4tv7ns4ts4nma/2.wl4ns2ts10nv2tv9ns2ts5nmw/3.wl18n2v18nmw/3.wl38nmw/4.wl36nmw/5.wl34nmw/6.wl32nmw/7.2wl28nm2w/9.3wl23m3w/11.ab2c18m2cda/10.ab7c10x7cda/9.ab26cda/9.ab3c2z2j2z8j2z2j2z3cda/8.ab10cl2j2p2jm10cda/8.ab9cln5jAnm9cda/7.ab2c2b5cl3n4A3nm9cda/7.abc2b2cndcl12nmcdc2ncdcda/7.abcb3nmdl14nmd3ncdcda/7.abcb3nmdl14nmdm2nmdcda/7.ab2c4dl16nm4d2cda/7.ab6cl16nm6cda',sleep:'//7.4a26.4a/6.ab2cda17.4e3.eb2cda/6.ab3cda15.e3gheae3ghda/6.ab4cda13.e2g3hgj4hfda/5.ab2ci2Bcda2.11ag2hfhjA2hfhfcda/5.ab2ci3Bcd2ab10c4hfhfhf2hfcda/5.ab2ci4Bcb2c2b4k2b3chf2hcB3hf2cda/4.ab2ci4B2b2k13c2f2cdB2fBi2cda/4.ab2ciBb26cdBi2cda/4.ab2cb30cd2cda/3.ab2cb13clm17cd2cda/4.2ab13cl3nm16cd2a/4.ab13cl5nm16cda/4.ab11cl9nm14cda/3.ab11cl13nm12cda/3.ab9cl17nm10cda/2.ab8cl21nm9cda/2.ab6cl25nm7cda/.ab5cl29nm6cda/.ab4cl31nm5cda/.ab3cl33nm4cda/.ab2cl7no2no14no2no6nm3cda/.abcl9n2o16n2o8nm2cda/.abl19n2r18nmcda/.abl4ns2ts23ns2ts5nmda/2.wl3ns4ts10n2v9ns4ts4nma/2.wl4ns2ts23ns2ts5nmw/3.wl38nmw/3.wl38nmw/4.wl36nmw/5.wl34nmw/6.wl32nmw/7.2wl28nm2w/9.3wl23m3w/11.ab2c18m2cda/10.ab7c10x7cda/9.ab26cda/9.ab3c2z2j2z8j2z2j2z3cda/8.ab10cl2j2p2jm10cda/8.ab9cln5jAnm9cda/7.ab2c2b5cl3n4A3nm9cda/7.abc2b2cndcl12nmcdc2ncdcda/7.abcb3nmdl14nmd3ncdcda/7.abcb3nmdl14nmdm2nmdcda/7.ab2c4dl16nm4d2cda/7.ab6cl16nm6cda',shy:'//7.4a26.4a/6.ab2cda17.4e3.eb2cda/6.ab3cda15.e3gheae3ghda/6.ab4cda13.e2g3hgj4hfda/5.ab2ci2Bcda2.11ag2hfhjA2hfhfcda/5.ab2ci3Bcd2ab10c4hfhfhf2hfcda/5.ab2ci4Bcb2c2b4k2b3chf2hcB3hf2cda/4.ab2ci4B2b2k13c2f2cdB2fBi2cda/4.ab2ciBb26cdBi2cda/4.ab2cb30cd2cda/3.ab2cb13clm17cd2cda/4.2ab13cl3nm16cd2a/4.ab13cl5nm16cda/4.ab11cl9nm14cda/3.ab11cl13nm12cda/3.ab9cl17nm10cda/2.ab8cl21nm9cda/2.ab6cl25nm7cda/.ab5cl29nm6cda/.ab4cl31nm5cda/.ab3cl33nm4cda/.ab2cl7n4o14n4o6nm3cda/.abcl8nopuq14nqupo7nm2cda/.abl10nuq7n2r7nqu9nmcda/.abl4n4t9nvn2vnv8n4t5nmda/2.wl3ntB2tBt9nv2nv8ntB2tBt4nma/2.wl3ntB2tBt21ntB2tBt4nmw/3.wl3n4t23n4t4nmw/3.wl38nmw/4.wl36nmw/5.wl34nmw/6.wl32nmw/7.2wl4n4d3n4d13nm2w/9.3wld3ln2mdmn2ld10m3w/11.abd3ln2mdmn2ld7m2cda/10.abcd4nmxdm3nd3x7cda/9.ab3c4m3c4m12cda/9.ab3c2z2j2z8j2z2j2z3cda/8.ab10cl2j2p2jm10cda/8.ab9cln5jAnm9cda/7.ab2c2b5cl3n4A3nm9cda/7.abc2b2cndcl12nmcdc2ncdcda/7.abcb3nmdl14nmd3ncdcda/7.abcb3nmdl14nmdm2nmdcda/7.ab2c4dl16nm4d2cda/7.ab6cl16nm6cda',surprised:'//7.4a26.4a/6.ab2cda17.4e3.eb2cda/6.ab3cda15.e3gheae3ghda/6.ab4cda13.e2g3hgj4hfda/5.ab2ci2Bcda2.11ag2hfhjA2hfhfcda/5.ab2ci3Bcd2ab10c4hfhfhf2hfcda/5.ab2ci4Bcb2c2b4k2b3chf2hcB3hf2cda/4.ab2ci4B2b2k13c2f2cdB2fBi2cda/4.ab2ciBb26cdBi2cda/4.ab2cb30cd2cda/3.ab2cb13clm17cd2cda/4.2ab13cl3nm16cd2a/4.ab13cl5nm16cda/4.ab11cl9nm14cda/3.ab11cl13nm12cda/3.ab9cl17nm10cda/2.ab8cl21nm9cda/2.ab6cl25nm7cda/.ab5cl29nm6cda/.ab4cl6n2o16n2o5nm5cda/.ab3cl6no2po14no2po5nm4cda/.ab2cl7nopqo14nopqo6nm3cda/.abcl8no2qo14no2qo7nm2cda/.abl9no2qo6n2r6no2qo8nmcda/.abl4ns2ts2n2o16n2ons2ts5nmda/2.wl3ns4ts10n2v9ns4ts4nma/2.wl4ns2ts10nv2tv9ns2ts5nmw/3.wl18n2v18nmw/3.wl38nmw/4.wl36nmw/5.wl34nmw/6.wl32nmw/7.2wl28nm2w/9.wa3d22m3w/9.ad3ld18m2cda/9.adl2nd4c10x7cda/9.ad2nmd22cda/9.ab2md2z2j2z8j2z2j2z3cda/8.ab10cl2j2p2jm10cda/8.ab9cln5jAnm9cda/7.ab2c2b5cl3n4A3nm9cda/7.abc2b2cndcl12nmcdc2ncdcda/7.abcb3nmdl14nmd3ncdcda/7.abcb3nmdl14nmdm2nmdcda/7.ab2c4dl16nm4d2cda/7.ab6cl16nm6cda',sad:'//7.4a26.4a/6.ab2cda17.4e3.eb2cda/6.ab3cda15.e3gheae3ghda/6.ab4cda13.e2g3hgj4hfda/5.ab2ci2Bcda2.11ag2hfhjA2hfhfcda/5.ab2ci3Bcd2ab10c4hfhfhf2hfcda/5.ab2ci4Bcb2c2b4k2b3chf2hcB3hf2cda/4.ab2ci4B2b2k13c2f2cdB2fBi2cda/4.ab2ciBb26cdBi2cda/4.ab2cb30cd2cda/3.ab2cb13clm17cd2cda/4.2ab13cl3nm16cd2a/4.ab13cl5nm16cda/4.ab11cl9nm14cda/3.ab11cl13nm12cda/3.ab9cl17nm10cda/2.ab8cl21nm9cda/2.ab6cl25nm7cda/.ab5cl29nm6cda/.ab4cl7n2o14n2o6nm5cda/.ab3cl7nopq14nqpo6nm4cda/.ab2cl8nopq14nqpo7nm3cda/.abcl9nouq14nquo8nm2cda/.abl11n2z6n2r6n2z10nmcda/.abl4ns2ts3n2p14n2p2ns2ts5nmda/2.wl3ns4ts10n2v9ns4ts4nma/2.wl4ns2ts10nv2nv9ns2ts5nmw/3.wl38nmw/3.wl38nmw/4.wl36nmw/5.wl34nmw/6.wl32nmw/7.2wl28nm2w/9.3wl23m3w/11.ab2c18m2cda/10.ab7c10x7cda/9.ab26cda/9.ab3c2z2j2z8j2z2j2z3cda/8.ab10cl2j2p2jm10cda/8.ab9cln5jAnm9cda/7.ab2c2b5cl3n4A3nm9cda/7.abc2b2cndcl12nmcdc2ncdcda/7.abcb3nmdl14nmd3ncdcda/7.abcb3nmdl14nmdm2nmdcda/7.ab2c4dl16nm4d2cda/7.ab6cl16nm6cda',sulky:'//7.4a26.4a/6.ab2cda17.4e3.eb2cda/6.ab3cda15.e3gheae3ghda/6.ab4cda13.e2g3hgj4hfda/5.ab2ci2Bcda2.11ag2hfhjA2hfhfcda/5.ab2ci3Bcd2ab10c4hfhfhf2hfcda/5.ab2ci4Bcb2c2b4k2b3chf2hcB3hf2cda/4.ab2ci4B2b2k13c2f2cdB2fBi2cda/4.ab2ciBb26cdBi2cda/4.ab2cb30cd2cda/3.ab2cb13clm17cd2cda/4.2ab13cl3nm16cd2a/4.ab13cl5nm16cda/4.ab11cl9nm14cda/3.ab11cl13nm12cda/3.ab9cl17nm10cda/2.ab8cl21nm9cda/2.ab6cl25nm7cda/.ab5cl29nm6cda/.ab4cl31nm5cda/.ab3cl6n4o14n4o5nm4cda/.ab2cl7nopuq14nopuq6nm3cda/.abcl9n2u16n2u8nm2cda/.abl19n2r18nmcda/.abl4ns2ts23ns2ts5nmda/2.wl3ns4ts11n3v7ns4ts4nma/2.wl4ns2ts23ns2ts5nmw/3.wl38nmw/3.wl38nmw/4.wl36nmw/5.wl34nmw/6.wl32nmw/7.2wl28nm2w/9.3wl23m3w/11.ab2c18m2cda/10.ab7c10x7cda/9.ab26cda/9.ab3c2z2j2z8j2z2j2z3cda/8.ab10cl2j2p2jm10cda/8.ab9cln5jAnm9cda/7.ab2c2b5cl3n4A3nm9cda/7.abc2b2cndcl12nmcdc2ncdcda/7.abcb3nmdl14nmd3ncdcda/7.abcb3nmdl14nmdm2nmdcda/7.ab2c4dl16nm4d2cda/7.ab6cl16nm6cda'}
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
    {id:'jadu',name:'디엉',detail:'친구가 곤란해지면 꽃관을 고쳐 쓰고 맨 먼저 나서요.',reaction:'두 앞발을 꼭 모으고 네 쪽으로 바짝 다가와요.'}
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
  // Transparent 64 px sticker. Keep each source pixel square, even in a scaled DM.
  function drawConcern(ctx) {
    const {rect}=brush(ctx);
    ctx.save();
    paintGrid((color,x,y,w=1)=>rect(color,x*2,y*2,w*2,2),jaduArt.concern,'',jaduInk);
    ctx.restore();
  }
  const artwork = {mugi:radish,bami:rabbit,nabi:cat,dori:duck,tori:acorn,nunu:sheep,bibi:otter,dot:mushroom,podo:penguin,sori:snail,miyu,jadu};
  const cast = {
    mugi:['무','#fff0d6','비대칭 무청 두 장','dot'],
    bami:['토끼','#f9cbb1','오른쪽으로 접힌 귀','podo'],
    nabi:['고양이','#958793','크림색 앞발과 꼬리 끝','tori'],
    dori:['오리','#ffe3a1','푸른 손수건','bibi'],
    tori:['도토리','#e5ae77','기울어진 갈색 모자','nabi'],
    nunu:['양','#fff1d4','이마에 내려온 곱슬 털','sori'],
    bibi:['수달','#dcae88','두 앞발에 쥔 초록 바다유리','dori'],
    dot:['버섯','#dc9186','크림색 점박이 갓과 작은 가방','mugi'],
    podo:['펭귄','#a39bad','하늘색 줄무늬가 있는 파란 목도리','bami'],
    sori:['달팽이','#d5e6b2','장밋빛 나선 껍데기','nunu'],
    miyu:['고양이','#746c9f','왼쪽 귀의 벨벳 리본과 목의 진주','jadu'],
    jadu:['꽃사슴','#e9ac86','작은 뿔에 감은 꽃관과 민트색 리본','miyu']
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
  if(atlas) atlas.src=new URL('resident-atlas.png',document.currentScript?.src||document.baseURI).href;
  // A canvas that will be read back pixel by pixel asks for a CPU backing up front (once per scene it is cheap).
  function surface(readable, w = size, h = size) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    if (readable) canvas.getContext('2d', {willReadFrequently: true});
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
        line('#a5c39a',back?[13,18,10,12,8,8]:[21,16,20,10,20,7]);oval('#b9d6a8',back?6:18,5,5,5);
        line('#a5c39a',back?[19,17,21,11,24,8]:[25,15,27,11,28,7]);oval('#b9d6a8',back?22:26,5,5,5);
        coat('#d3e5b4','#90ae9c',back?8:2,21,back?17:27,7);
        if(back){
          coat('#efb2af','#ad798d',6,10,21,17);
          oval('#ce8c9b',10,10,11,17);line('#ad798d',[15,12,19,15,20,20,18,23,15,24,12,21,12,16,15,15,17,17,17,20,15,21]);
          rect('#ffe0c9',12,11,4);
        }else{
          snailShell(p);coat('#e5edc0','#a1bc99',16,12,14,13);eye(25,16);
          rect('#f0a799',22,19,3);rect('#855c59',27,20,2);
          rect('#fff5c7',20,6,2);rect('#fff5c7',28,6,2);
        }
        break;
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
  function makeSprite(id,pose,view='front',drop=0,lean=0) {
    const paint=surface(true),p=brush(paint.getContext('2d'));
    if(gridArt[id])paintGrid(p.rect,gridStill(id,view,pose),id==='miyu'?worn():'',gridInk[id]);
    else if(view==='front')artwork[id](p,pose);
    else turned(p,id,pose,view);
    // Bend the clothes before tracing them. Resampling a finished outline
    // could skip a pixel along a curved hem, leaving the feet disconnected.
    const body=drop||lean?settle(paint,id,drop,lean):paint;
    return gridArt[id]?body:softEdge(body);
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
  const eyeRow={mugi:16,bami:16,nabi:15,dori:13,tori:17,nunu:17,bibi:10,dot:20,podo:14,sori:16,miyu:13,jadu:11};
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
  // The glint-only picture is read back once per distinct pose, not on every repaint: the key holds everything drawActor
  // branches on (pose, view, stride, seat, breath, tint, the posture hint and the frame classes that hint animates).
  function glowKey(id,pose,motion,hint){
    const frame=motion.frame||0;
    return [id,pose,worn(),motion.facing||'',motion.faceLeft?1:0,motion.stride??-1,motion.action||'',motion.breath?1:0,motion.quiet?1:0,
      motion.seat?1:0,motion.seatWeight??'',motion.fidget?1:0,hint?JSON.stringify(hint)+'@'+((frame>>2)&3)+'.'+((frame>>4)%6):'',
      ['wave','hug','gift','picnic'].includes(motion.action)?frame%4:''].join('|');
  }
  function glowTile(id,x,y,pose,motion,fresh){
    // the same picture as the scene drew: the pose hint is looked up at her real place, not the scratch canvas
    const hint=motion.pose||window.KkulSocial?.drawHint?.(id,x+16,y+30)||undefined;
    const key=glowKey(id,pose,motion,hint);
    if(!fresh&&glowTiles.has(key))return glowTiles.get(key);
    const off=surface(true,48,40);drawActor(off.getContext('2d'),id,8,4,pose,{...motion,pose:hint});
    const ctx=off.getContext('2d'),d=ctx.getImageData(0,0,48,40);
    for(let i=0;i<d.data.length;i+=4){
      if(!d.data[i+3])continue;
      const hex='#'+[d.data[i],d.data[i+1],d.data[i+2]].map(v=>v.toString(16).padStart(2,'0')).join('');
      if(!glints.has(hex))d.data[i+3]=0;
    }
    ctx.putImageData(d,0,0);
    if(!fresh){if(glowTiles.size>120)glowTiles.clear();glowTiles.set(key,off);}
    return off;
  }
  function drawGlow(ctx,id,x,y,pose,motion,alpha,fresh=false){
    if(id!=='miyu'||!(alpha>0))return;
    const off=glowTile(id,x,y,pose,motion,fresh);
    ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,alpha));ctx.drawImage(off,Math.round(x)-8,Math.round(y)-4);ctx.restore();
  }
  // Preserve the entire face, hem and outline of both feet. Only compress the
  // short band of cloth below the face. Keep both halves of the sole together,
  // including the single root on Mugi and the continuous foot on Sori.
  function settle(tile,id,drop,lean){
    const result=surface(),ctx=result.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    const waist=id==='dot'?24:22,heel=28;
    const forward=drop>=3&&id!=='mugi'?1:0;
    ctx.drawImage(tile,0,0,32,waist,lean,drop,32,waist);
    ctx.drawImage(tile,0,waist,32,heel-waist,0,waist+drop,32,heel-waist+forward-drop);
    ctx.drawImage(tile,0,heel,32,4-forward,0,heel+forward,32,4-forward);
    return result;
  }
  // One head, never a second copy tipped over the first. These integer
  // offsets are also handed back to the facial expression layer.
  function postureOffset(posture,view,frame){
    const side=view==='left'||view==='right';
    if(posture.body==='lean')return [1,-1];
    if(posture.body==='crouch')return [((frame>>2)&3)===0?4:3,side?1:0];
    const seated=posture.body==='seat'||posture.body==='ground';
    const turn=posture.look==='up'?-1:posture.look==='down'?1:0;
    const nod=(frame>>4)%6<4?turn:0;
    return [(seated?3:0)+nod,side?nod:0];
  }
  const pawInk=new Map(list.map(({id,color})=>{
    const rgb=parseInt(color.slice(1),16);
    const edge=[16,8,0].map((shift,i)=>Math.round(((rgb>>shift)&255)*lineTone[0]+lineTone[i+1]));
    return [id,'#'+edge.map(channel=>channel.toString(16).padStart(2,'0')).join('')];
  }));
  function paintProp(ctx,id,pose,lift,frame){
    const p=brush(ctx),fur=list[columns.get(id)]?.color||light,beat=(frame>>2)&3;
    const paw=(x,y)=>{p.oval(pawInk.get(id)||ink,x,y,5,5);p.oval(fur,x+1,y+1,3,3);};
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
    let tile=actorTiles.get(tileKey);
    const seated=['sit','loaf','picnic','tea','read','listen','fish'].includes(action);
    const stepping=stride>=0, breathing=!quiet && !!motion.breath;
    // A live resident at a stop brings its body pose, prop and gaze (see KkulSocial.drawHint).
    const posture=stepping||quiet?null:motion.pose||window.KkulSocial?.drawHint?.(id,x+16,y+30)||null;
    ctx.save();ctx.translate(Math.round(x)+(faceLeft?32:0),Math.round(y));if(faceLeft)ctx.scale(-1,1);
    ctx.imageSmoothingEnabled=false;
    let drop=0,lean=0;
    const working=posture&&(posture.prop||posture.look||posture.body&&posture.body!=='stand');
    if(working)[drop,lean]=postureOffset(posture,view,frame);
    else if(!stepping&&seated)drop=Math.round((motion.seat?3:2)*Math.max(0,Math.min(1,motion.seatWeight??1)));
    else if(!stepping&&breathing)drop=1;
    // Sori rests on a single foot already; a small nod is enough.
    if(id==='sori')drop=Math.min(drop,1);
    if(working||drop){
      // Keep the top ink of a leaf or an ear in the tile on an upward glance.
      const sink=Math.max(0,drop);
      if(sink||lean){
        const key=tileKey+'/bend/'+sink+'/'+lean;
        if(!actorTiles.has(key))actorTiles.set(key,makeSprite(id,pose,view,sink,lean));
        tile=actorTiles.get(key);
      }
      ctx.drawImage(tile,0,drop-sink);
      if(posture?.prop)paintProp(ctx,id,posture,drop,frame);
      if(working){ctx.restore();return drop;}
    }else if(stepping&&gridArt[id]){
      // Four drawn steps for each way they face; the left frames are stored mirrored, like every left-facing tile.
      // The face while walking is the face they have standing; from behind there is one set.
      const art=gridArt[id],f=((stride%4)+4)%4,set=art.walk[pose]||art.walk.awake,frames=set[view]||art.walk.awake[view];
      if(id==='jadu' && f%2===1)drop=-1; // The ears, eyes and face marks travel together.
      ctx.drawImage(gridTile(id,id+'/walk/'+(set[view]?pose:'awake')+'/'+view+'/'+f,frames[f]),0,0);
    }else if(motion.fidget&&gridArt[id]&&view==='front'&&(id!=='miyu'||pose==='awake')){
      ctx.drawImage(gridTile(id,id+'/sway',gridArt[id].sway),0,0);
    }else if(stepping&&id==='sori'){
      // A snail advances on one continuous foot; the shell stays level.
      const extend=stride===1||stride===2?1:0;
      ctx.drawImage(tile,0,0,32,23,0,0,32,23);
      ctx.drawImage(tile,0,23,32,9,0,23,32-extend,9);
    }else if(stepping){
      // Keep scarves and faces intact. One paw stays planted during the rise.
      const lift=stride===1||stride===3;
      if(lift)drop=-1;
      if(!lift||id==='mugi')ctx.drawImage(tile,0,lift?-1:0);
      else{
        ctx.drawImage(tile,0,0,32,27,0,-1,32,27);
        ctx.drawImage(tile,0,stride===1?27:26,16,5,0,26,16,5);
        ctx.drawImage(tile,16,stride===3?27:26,16,5,16,26,16,5);
      }
    }else if(motion.fidget&&['mugi','bami','nabi','tori','dot','sori'].includes(id)){
      // A leaf, one ear, the acorn stem, mushroom cap or a single feeler
      // settles for one tick. Only that resident's upper silhouette changes.
      const [left,right,cut]=({mugi:[2,17,8],bami:[5,15,9],nabi:[4,13,8],
        tori:[16,26,7],dot:[4,28,8],sori:[24,32,12]})[id];
      ctx.drawImage(tile,0,cut,32,32-cut,0,cut,32,32-cut);
      if(left)ctx.drawImage(tile,0,0,left,cut,0,0,left,cut);
      if(right<32)ctx.drawImage(tile,right,0,32-right,cut,right,0,32-right,cut);
      ctx.drawImage(tile,left,0,right-left,cut,left+1,1,right-left,cut);
    }else ctx.drawImage(tile,0,0);
    if(action==='wave'||action==='hug'||action==='gift'||action==='picnic'){
      const paw=brush(ctx),up=frame%4<2?1:0;
      const hand=action==='wave'?[24,15-up*2]:action==='hug'?[2,20]:[20,22-up+drop];
      paw.oval(pawInk.get(id)||ink,...hand,6,5);
      paw.oval(id==='miyu'?'#fff6ea':list[columns.get(id)]?.color||light,hand[0]+1,hand[1]+1,4,3);
      if(action==='picnic'){
        paw.oval('#a47e5c',18,20-up*2+drop,7,5);paw.oval('#e0b676',19,20-up*2+drop,5,3);
      }
    }
    ctx.restore();
    return drop;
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
  window.KkuljamCompanions = Object.freeze({width:size,height:size,list,draw,drawConcern,drawActor,hasModelPortrait,drawModelPortrait,pixelBrush:brush,softEdge,fitFace,pawInk:id=>pawInk.get(id),
    faces:id=>id==='miyu'?miyuFaces.slice():['awake','happy','sleep'],hasPortrait,drawPortrait,drawGlow,wear,ribbons:Object.keys(ribbons)});
}());
