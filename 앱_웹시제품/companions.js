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

  function otter({oval, poly, line, rect, eyes, cheeks, mouth}, pose) {
    poly('#a78371',[19,25, 24,24, 28,20, 29,19, 30,20, 29,24, 26,27, 22,28]);
    oval('#b08c76',7,15,18,14);oval('#ccaa8a',8,16,16,12);
    oval('#a88272',5,8,6,6);oval('#a88272',21,7,6,6);
    oval('#d9b293',7,10,3,3);oval('#d9b293',22,9,3,3);
    oval('#bb967e',4,9,23,14);oval('#d3af90',5,9,20,12);
    oval('#e8c8a5',9,15,7,6);oval('#e8c8a5',15,15,7,6);
    eyes(9,20,14,pose);cheeks(7,22,17,'#cf9a8c',2,2);
    rect('#765957',14,16,3);rect('#765957',15,17);
    if(pose==='happy'){rect('#8e6a63',14,18,3);rect('#e9938d',15,19);}
    else{rect('#977970',14,18);rect('#977970',16,18);}
    // Beach glass kept between its little paws.
    poly('#82aaa1',[11,24, 13,21, 17,20, 20,22, 19,25, 16,27, 12,26]);
    poly('#b6d2b7',[12,24, 14,21, 17,21, 15,24]);
    oval('#d5b18f',8,21,5,4);oval('#c9a489',18,22,5,4);
    oval('#af8b75',8,26,5,3);oval('#af8b75',18,26,5,3);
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

  // miyu-art:start  Written by 아트원본/주민도트/미유/export_miyu.py from the hand-placed grids there; draw her there, not here.
  // Each frame carries its own outline. Rows are split by "/", a number repeats the next letter, "." is empty.
  const miyuInk={a:'#15122a',b:'#8983bd',c:'#5d5890',d:'#4a1c3c',e:'#3b3660',f:'#d977ae',g:'#8a7460',h:'#a2437f',i:'#b56a9c',j:'#fff2d8',k:'#6f2c58',l:'#29253f',m:'#e6dcff',n:'#ffffff',o:'#1a1630',p:'#b79cf5',q:'#a85a8c',r:'#f0a3c0',s:'#c9b3d6',t:'#e3cfa8'};
  const miyuArt={
    front:{awake:'/10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.abcb12eb2la/6.ab2emnom4eno2me2la/6.ac2e2pop4epo2pe2la/6.ac3e2p6e2p2e2la/6.ac2q5e2r5e2qla/7.ac8es4e2la2.3a/8.2ac8e3l2a2.ab2ea/10.2a8l2a3.abeaela/12.df4hka5.al2aela/12.acejtela6.2acela/12.ac4ela7.aela/12.ac4ela6.acela/11.ac6ela5.aela/11.ac6ela4.acela/11.ac2e2l2ela4.aela/11.ac2e2l2ela3.aela/10.ac3e2l2e2l3aela/10.ac3e2l2e2la2ela/10.al3e2l2e2lel2a/11.acel2a2el3a/11.alel2alela/12.3a2.3a',happy:'/10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.ab2c13e2la/6.ab3e2b6e2b2e2la/6.ac2eb2eb4eb2ebe2la/6.ac15e2la/6.ac2q5e2r5e2qla/7.ac5es2es4e2la2.3a/8.2ac4e2s2e3l2a2.ab2ea/10.2a8l2a3.abeaela/12.df4hka5.al2aela/12.acejtela6.2acela/12.ac4ela7.aela/12.ac4ela6.acela/11.ac6ela5.aela/11.ac6ela4.acela/11.ac2e2l2ela4.aela/11.ac2e2l2ela3.aela/10.ac3e2l2e2l3aela/10.ac3e2l2e2la2ela/10.al3e2l2e2lel2a/11.acel2a2el3a/11.alel2alela/12.3a2.3a',sleep:'/10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.ab2c13e2la/6.ab15e2la/6.ac2eb2eb4eb2ebe2la/6.ac3e2b6e2b2e2la/6.ac2q5e2r5e2qla/7.ac6e2s5e2la2.3a/8.2ac8e3l2a2.ab2ea/10.2a8l2a3.abeaela/12.df4hka5.al2aela/12.acejtela6.2acela/12.ac4ela7.aela/12.ac4ela6.acela/11.ac6ela5.aela/11.ac6ela4.acela/11.ac2e2l2ela4.aela/11.ac2e2l2ela3.aela/10.ac3e2l2e2l3aela/10.ac3e2l2e2la2ela/10.al3e2l2e2lel2a/11.acel2a2el3a/11.alel2alela/12.3a2.3a'},
    right:{awake:'/15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c5eb5ela/9.ab8emnomela/9.ac8e2popela/9.ac9e2p3era/9.ac5e2q7ela/4.3a3.ac11esla/3.ab2ea3.ac7e3l2a/2.abeaela3.2a7l2a/2.ace2ala4.df4hkg/3.abe2a5.ac5ejg/3.acea6.ac5ela/4.abea4.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.alel3acela/11.alela.alela/12.3a3.3a',happy:'/15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab9e2b2ela/9.ac8eb2ebela/9.ac14era/9.ac5e2q7ela/4.3a3.ac11esla/3.ab2ea3.ac7e3l2a/2.abeaela3.2a7l2a/2.ace2ala4.df4hkg/3.abe2a5.ac5ejg/3.acea6.ac5ela/4.abea4.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.alel3acela/11.alela.alela/12.3a3.3a',sleep:'/15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab13ela/9.ac8eb2ebela/9.ac9e2b3era/9.ac5e2q7ela/4.3a3.ac11esla/3.ab2ea3.ac7e3l2a/2.abeaela3.2a7l2a/2.ace2ala4.df4hkg/3.abe2a5.ac5ejg/3.acea6.ac5ela/4.abea4.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.alel3acela/11.alela.alela/12.3a3.3a'},
    left:{awake:'/10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c5eb5ela/9.ab8emnomela/9.ac8e2popela/9.ac9e2p3era/9.ac5e2q7ela/4.3a3.ac11esla/3.ab2ea3.ac7e3l2a/2.abeaela3.2a7l2a/2.ace2ala4.df4hkg/3.abe2a5.ac5ejg/3.acea6.ac5ela/4.abea4.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.alel3acela/11.alela.alela/12.3a3.3a',happy:'/10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab9e2b2ela/9.ac8eb2ebela/9.ac14era/9.ac5e2q7ela/4.3a3.ac11esla/3.ab2ea3.ac7e3l2a/2.abeaela3.2a7l2a/2.ace2ala4.df4hkg/3.abe2a5.ac5ejg/3.acea6.ac5ela/4.abea4.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.alel3acela/11.alela.alela/12.3a3.3a',sleep:'/10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab13ela/9.ac8eb2ebela/9.ac9e2b3era/9.ac5e2q7ela/4.3a3.ac11esla/3.ab2ea3.ac7e3l2a/2.abeaela3.2a7l2a/2.ace2ala4.df4hkg/3.abe2a5.ac5ejg/3.acea6.ac5ela/4.abea4.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.alel3acela/11.alela.alela/12.3a3.3a'},
    up:{awake:'/10.a10.a/6.2d.dba8.aca/5.d2hg2fea6.acela/5.dkhjhflea4.aelela/5.dkhbkhle6ae2lela/6.2da2b11ela/7.abe3c10ela/6.ab2c13e2la/6.ab15e2la/6.ac15e2la/6.ac15e2la/6.ac15e2la/2.3a2.ac13e2la/.a2eba2.2ac8e3l2a/aleaeba3.2a8l2a/ale2ala5.df4hka/alec2a6.acehkela/.alea7.ach2ekla/.aleca6.ac4ela/2.alea5.ac6ela/2.aleca4.ac6ela/3.alea4.ac6ela/4.alea3.ac6ela/5.ale3ac7e2la/6.al2ea8e2la/7.2alelec5e2la/9.3acel2a2ela/11.alel2alela/12.3a2.3a'},
    walk:{
      awake:{
        front:['/10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.abcb12eb2la/6.ab2emnom4eno2me2la/6.ac2e2pop4epo2pe2la/6.ac3e2p6e2p2e2la/6.ac2q5e2r5e2qla/7.ac8es4e2la2.3a/8.2ac8e3l2a2.ab2ea/10.2a8l2a3.abeaela/12.df4hka5.al2aela/12.acejtela6.2acela/12.ac4ela7.aela/12.ac4ela6.acela/11.ac6ela5.aela/11.ac6ela4.acela/11.ac2e2l2ela4.aela/11.ac2e2l2ela3.aela/10.ac3e2l2e2l3aela/10.ac3e2l2e2la2ela/10.al3e2l2e2lel2a/11.acel2a2el3a/12.3a.alela/17.3a','10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.abcb12eb2la/6.ab2emnom4eno2me2la/6.ac2e2pop4epo2pe2la/6.ac3e2p6e2p2e2la/6.ac2q5e2r5e2qla/7.ac8es4e2la/8.2ac8e3l2a4.3a/10.2a8l2a5.ab2ea/12.df4hka6.abeael/12.acejtela6.al2ael/12.ac4ela7.2acel/12.ac4ela8.aela/11.ac6ela6.acela/11.ac6ela5.ael2a/11.ac2e2l2ela4.acela/11.ac2e2l2ela4.aela/10.ac3e2l2e2la2.aela/10.ac3e2l2e2l3aela/10.al3e2l2e2la2ela/11.10ael2a/11.acel2a2el3a/11.alel2alela/12.3a2.3a','/10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.abcb12eb2la/6.ab2emnom4eno2me2la/6.ac2e2pop4epo2pe2la/6.ac3e2p6e2p2e2la/6.ac2q5e2r5e2qla/7.ac8es4e2la2.3a/8.2ac8e3l2a2.ab2ea/10.2a8l2a3.abeaela/12.df4hka5.al2aela/12.acejtela6.2acela/12.ac4ela7.aela/12.ac4ela6.acela/11.ac6ela5.aela/11.ac6ela4.acela/11.ac2e2l2ela4.aela/11.ac2e2l2ela3.aela/10.ac3e2l2e2l3aela/10.ac3e2l2e2la2ela/10.al3e2l2e2lel2a/11.acel2a2el3a/11.alela.3a/12.3a','10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.abcb12eb2la/6.ab2emnom4eno2me2la/6.ac2e2pop4epo2pe2la/6.ac3e2p6e2p2e2la/6.ac2q5e2r5e2qla/7.ac8es4e2la/8.2ac8e3l2a2.3a/10.2a8l2a3.ab2ea/12.df4hka4.abeaela/12.acejtela4.al2aela/12.ac4ela5.2acela/12.ac4ela6.aela/11.ac6ela4.acela/11.ac6ela5.aela/11.ac2e2l2ela4.acela/11.ac2e2l2ela4.aela/10.ac3e2l2e2la2.aela/10.ac3e2l2e2l3aela/10.al3e2l2e2la2ela/11.10ael2a/11.acel2a2el3a/11.alel2alela/12.3a2.3a'],
        right:['/15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c5eb5ela/9.ab8emnomela/9.ac8e2popela/9.ac9e2p3era/9.ac5e2q7ela/5.3a2.ac11esla/4.ab2ea2.ac7e3l2a/3.abeaela2.2a7l2a/3.ace2ala3.df4hkg/4.abe2a4.ac5ejg/4.acea5.ac5ela/5.abea3.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.9acela/19.alela/20.3a','15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c5eb5ela/9.ab8emnomela/9.ac8e2popela/9.ac9e2p3era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a','/15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c5eb5ela/9.ab8emnomela/9.ac8e2popela/9.ac9e2p3era/9.ac5e2q7ela/3.3a4.ac11esla/2.ab2ea4.ac7e3l2a/.abeaela4.2a7l2a/.ace2ala5.df4hkg/2.abe2a6.ac5ejg/2.acea7.ac5ela/3.abea5.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5ele3la/11.3alel5a/13.alela/14.3a','15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c5eb5ela/9.ab8emnomela/9.ac8e2popela/9.ac9e2p3era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a'],
        left:['/10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c5eb5ela/9.ab8emnomela/9.ac8e2popela/9.ac9e2p3era/9.ac5e2q7ela/5.3a2.ac11esla/4.ab2ea2.ac7e3l2a/3.abeaela2.2a7l2a/3.ace2ala3.df4hkg/4.abe2a4.ac5ejg/4.acea5.ac5ela/5.abea3.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.9acela/19.alela/20.3a','10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c5eb5ela/9.ab8emnomela/9.ac8e2popela/9.ac9e2p3era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a','/10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c5eb5ela/9.ab8emnomela/9.ac8e2popela/9.ac9e2p3era/9.ac5e2q7ela/3.3a4.ac11esla/2.ab2ea4.ac7e3l2a/.abeaela4.2a7l2a/.ace2ala5.df4hkg/2.abe2a6.ac5ejg/2.acea7.ac5ela/3.abea5.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5ele3la/11.3alel5a/13.alela/14.3a','10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c5eb5ela/9.ab8emnomela/9.ac8e2popela/9.ac9e2p3era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a'],
        up:['/10.a10.a/6.2d.dba8.aca/5.d2hg2fea6.acela/5.dkhjhflea4.aelela/5.dkhbkhle6ae2lela/6.2da2b11ela/7.abe3c10ela/6.ab2c13e2la/6.ab15e2la/6.ac15e2la/6.ac15e2la/6.ac15e2la/2.3a2.ac13e2la/.a2eba2.2ac8e3l2a/aleaeba3.2a8l2a/ale2ala5.df4hka/alec2a6.acehkela/.alea7.ach2ekla/.aleca6.ac4ela/2.alea5.ac6ela/2.aleca4.ac6ela/3.alea4.ac6ela/4.alea3.ac6ela/5.ale3ac7e2la/6.al2ea8e2la/7.2alelec5e2la/9.3acel2a2ela/12.3a.alela/17.3a','10.a10.a/6.2d.dba8.aca/5.d2hg2fea6.acela/5.dkhjhflea4.aelela/5.dkhbkhle6ae2lela/6.2da2b11ela/7.abe3c10ela/6.ab2c13e2la/6.ab15e2la/6.ac15e2la/6.ac15e2la/6.ac15e2la/7.ac13e2la/.3a4.2ac8e3l2a/a2eba5.2a8l2a/leaeba6.df4hka/le2ala6.acehkela/lec2a7.ach2ekla/alea8.ac4ela/aleca6.ac6ela/.2alea5.ac6ela/2.aleca4.ac6ela/3.alea4.ac6ela/4.alea2.ac7e2la/5.ale3ac7e2la/6.al2ea8e2la/7.2ale2ac2e5a/9.3acel2a2ela/11.alel2alela/12.3a2.3a','/10.a10.a/6.2d.dba8.aca/5.d2hg2fea6.acela/5.dkhjhflea4.aelela/5.dkhbkhle6ae2lela/6.2da2b11ela/7.abe3c10ela/6.ab2c13e2la/6.ab15e2la/6.ac15e2la/6.ac15e2la/6.ac15e2la/2.3a2.ac13e2la/.a2eba2.2ac8e3l2a/aleaeba3.2a8l2a/ale2ala5.df4hka/alec2a6.acehkela/.alea7.ach2ekla/.aleca6.ac4ela/2.alea5.ac6ela/2.aleca4.ac6ela/3.alea4.ac6ela/4.alea3.ac6ela/5.ale3ac7e2la/6.al2ea8e2la/7.2alelec5e2la/9.3acel2a2ela/11.alela.3a/12.3a','10.a10.a/6.2d.dba8.aca/5.d2hg2fea6.acela/5.dkhjhflea4.aelela/5.dkhbkhle6ae2lela/6.2da2b11ela/7.abe3c10ela/6.ab2c13e2la/6.ab15e2la/6.ac15e2la/6.ac15e2la/6.ac15e2la/7.ac13e2la/3.3a2.2ac8e3l2a/2.a2eba3.2a8l2a/.aleaeba4.df4hka/.ale2ala4.acehkela/.alec2a5.ach2ekla/2.alea6.ac4ela/2.aleca4.ac6ela/2.alea5.ac6ela/2.aleca4.ac6ela/3.alea4.ac6ela/4.alea2.ac7e2la/5.ale3ac7e2la/6.al2ea8e2la/7.2ale2ac2e5a/9.3acel2a2ela/11.alel2alela/12.3a2.3a'],
      },
      happy:{
        front:['/10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.ab2c13e2la/6.ab3e2b6e2b2e2la/6.ac2eb2eb4eb2ebe2la/6.ac15e2la/6.ac2q5e2r5e2qla/7.ac5es2es4e2la2.3a/8.2ac4e2s2e3l2a2.ab2ea/10.2a8l2a3.abeaela/12.df4hka5.al2aela/12.acejtela6.2acela/12.ac4ela7.aela/12.ac4ela6.acela/11.ac6ela5.aela/11.ac6ela4.acela/11.ac2e2l2ela4.aela/11.ac2e2l2ela3.aela/10.ac3e2l2e2l3aela/10.ac3e2l2e2la2ela/10.al3e2l2e2lel2a/11.acel2a2el3a/12.3a.alela/17.3a','10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.ab2c13e2la/6.ab3e2b6e2b2e2la/6.ac2eb2eb4eb2ebe2la/6.ac15e2la/6.ac2q5e2r5e2qla/7.ac5es2es4e2la/8.2ac4e2s2e3l2a4.3a/10.2a8l2a5.ab2ea/12.df4hka6.abeael/12.acejtela6.al2ael/12.ac4ela7.2acel/12.ac4ela8.aela/11.ac6ela6.acela/11.ac6ela5.ael2a/11.ac2e2l2ela4.acela/11.ac2e2l2ela4.aela/10.ac3e2l2e2la2.aela/10.ac3e2l2e2l3aela/10.al3e2l2e2la2ela/11.10ael2a/11.acel2a2el3a/11.alel2alela/12.3a2.3a','/10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.ab2c13e2la/6.ab3e2b6e2b2e2la/6.ac2eb2eb4eb2ebe2la/6.ac15e2la/6.ac2q5e2r5e2qla/7.ac5es2es4e2la2.3a/8.2ac4e2s2e3l2a2.ab2ea/10.2a8l2a3.abeaela/12.df4hka5.al2aela/12.acejtela6.2acela/12.ac4ela7.aela/12.ac4ela6.acela/11.ac6ela5.aela/11.ac6ela4.acela/11.ac2e2l2ela4.aela/11.ac2e2l2ela3.aela/10.ac3e2l2e2l3aela/10.ac3e2l2e2la2ela/10.al3e2l2e2lel2a/11.acel2a2el3a/11.alela.3a/12.3a','10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.ab2c13e2la/6.ab3e2b6e2b2e2la/6.ac2eb2eb4eb2ebe2la/6.ac15e2la/6.ac2q5e2r5e2qla/7.ac5es2es4e2la/8.2ac4e2s2e3l2a2.3a/10.2a8l2a3.ab2ea/12.df4hka4.abeaela/12.acejtela4.al2aela/12.ac4ela5.2acela/12.ac4ela6.aela/11.ac6ela4.acela/11.ac6ela5.aela/11.ac2e2l2ela4.acela/11.ac2e2l2ela4.aela/10.ac3e2l2e2la2.aela/10.ac3e2l2e2l3aela/10.al3e2l2e2la2ela/11.10ael2a/11.acel2a2el3a/11.alel2alela/12.3a2.3a'],
        right:['/15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab9e2b2ela/9.ac8eb2ebela/9.ac14era/9.ac5e2q7ela/5.3a2.ac11esla/4.ab2ea2.ac7e3l2a/3.abeaela2.2a7l2a/3.ace2ala3.df4hkg/4.abe2a4.ac5ejg/4.acea5.ac5ela/5.abea3.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.9acela/19.alela/20.3a','15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab9e2b2ela/9.ac8eb2ebela/9.ac14era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a','/15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab9e2b2ela/9.ac8eb2ebela/9.ac14era/9.ac5e2q7ela/3.3a4.ac11esla/2.ab2ea4.ac7e3l2a/.abeaela4.2a7l2a/.ace2ala5.df4hkg/2.abe2a6.ac5ejg/2.acea7.ac5ela/3.abea5.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5ele3la/11.3alel5a/13.alela/14.3a','15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab9e2b2ela/9.ac8eb2ebela/9.ac14era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a'],
        left:['/10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab9e2b2ela/9.ac8eb2ebela/9.ac14era/9.ac5e2q7ela/5.3a2.ac11esla/4.ab2ea2.ac7e3l2a/3.abeaela2.2a7l2a/3.ace2ala3.df4hkg/4.abe2a4.ac5ejg/4.acea5.ac5ela/5.abea3.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.9acela/19.alela/20.3a','10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab9e2b2ela/9.ac8eb2ebela/9.ac14era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a','/10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab9e2b2ela/9.ac8eb2ebela/9.ac14era/9.ac5e2q7ela/3.3a4.ac11esla/2.ab2ea4.ac7e3l2a/.abeaela4.2a7l2a/.ace2ala5.df4hkg/2.abe2a6.ac5ejg/2.acea7.ac5ela/3.abea5.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5ele3la/11.3alel5a/13.alela/14.3a','10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab9e2b2ela/9.ac8eb2ebela/9.ac14era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a'],
      },
      sleep:{
        front:['/10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.ab2c13e2la/6.ab15e2la/6.ac2eb2eb4eb2ebe2la/6.ac3e2b6e2b2e2la/6.ac2q5e2r5e2qla/7.ac6e2s5e2la2.3a/8.2ac8e3l2a2.ab2ea/10.2a8l2a3.abeaela/12.df4hka5.al2aela/12.acejtela6.2acela/12.ac4ela7.aela/12.ac4ela6.acela/11.ac6ela5.aela/11.ac6ela4.acela/11.ac2e2l2ela4.aela/11.ac2e2l2ela3.aela/10.ac3e2l2e2l3aela/10.ac3e2l2e2la2ela/10.al3e2l2e2lel2a/11.acel2a2el3a/12.3a.alela/17.3a','10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.ab2c13e2la/6.ab15e2la/6.ac2eb2eb4eb2ebe2la/6.ac3e2b6e2b2e2la/6.ac2q5e2r5e2qla/7.ac6e2s5e2la/8.2ac8e3l2a4.3a/10.2a8l2a5.ab2ea/12.df4hka6.abeael/12.acejtela6.al2ael/12.ac4ela7.2acel/12.ac4ela8.aela/11.ac6ela6.acela/11.ac6ela5.ael2a/11.ac2e2l2ela4.acela/11.ac2e2l2ela4.aela/10.ac3e2l2e2la2.aela/10.ac3e2l2e2l3aela/10.al3e2l2e2la2ela/11.10ael2a/11.acel2a2el3a/11.alel2alela/12.3a2.3a','/10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.ab2c13e2la/6.ab15e2la/6.ac2eb2eb4eb2ebe2la/6.ac3e2b6e2b2e2la/6.ac2q5e2r5e2qla/7.ac6e2s5e2la2.3a/8.2ac8e3l2a2.ab2ea/10.2a8l2a3.abeaela/12.df4hka5.al2aela/12.acejtela6.2acela/12.ac4ela7.aela/12.ac4ela6.acela/11.ac6ela5.aela/11.ac6ela4.acela/11.ac2e2l2ela4.aela/11.ac2e2l2ela3.aela/10.ac3e2l2e2l3aela/10.ac3e2l2e2la2ela/10.al3e2l2e2lel2a/11.acel2a2el3a/11.alela.3a/12.3a','10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.ab2c13e2la/6.ab15e2la/6.ac2eb2eb4eb2ebe2la/6.ac3e2b6e2b2e2la/6.ac2q5e2r5e2qla/7.ac6e2s5e2la/8.2ac8e3l2a2.3a/10.2a8l2a3.ab2ea/12.df4hka4.abeaela/12.acejtela4.al2aela/12.ac4ela5.2acela/12.ac4ela6.aela/11.ac6ela4.acela/11.ac6ela5.aela/11.ac2e2l2ela4.acela/11.ac2e2l2ela4.aela/10.ac3e2l2e2la2.aela/10.ac3e2l2e2l3aela/10.al3e2l2e2la2ela/11.10ael2a/11.acel2a2el3a/11.alel2alela/12.3a2.3a'],
        right:['/15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab13ela/9.ac8eb2ebela/9.ac9e2b3era/9.ac5e2q7ela/5.3a2.ac11esla/4.ab2ea2.ac7e3l2a/3.abeaela2.2a7l2a/3.ace2ala3.df4hkg/4.abe2a4.ac5ejg/4.acea5.ac5ela/5.abea3.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.9acela/19.alela/20.3a','15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab13ela/9.ac8eb2ebela/9.ac9e2b3era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a','/15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab13ela/9.ac8eb2ebela/9.ac9e2b3era/9.ac5e2q7ela/3.3a4.ac11esla/2.ab2ea4.ac7e3l2a/.abeaela4.2a7l2a/.ace2ala5.df4hkg/2.abe2a6.ac5ejg/2.acea7.ac5ela/3.abea5.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5ele3la/11.3alel5a/13.alela/14.3a','15.a5.2d/14.aba3.afhd/13.ab2ea.aljhkd/12.aceie2a3lhkd/12.abe2iea4ld/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab13ela/9.ac8eb2ebela/9.ac9e2b3era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a'],
        left:['/10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab13ela/9.ac8eb2ebela/9.ac9e2b3era/9.ac5e2q7ela/5.3a2.ac11esla/4.ab2ea2.ac7e3l2a/3.abeaela2.2a7l2a/3.ace2ala3.df4hkg/4.abe2a4.ac5ejg/4.acea5.ac5ela/5.abea3.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5el2e2la/11.9acela/19.alela/20.3a','10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab13ela/9.ac8eb2ebela/9.ac9e2b3era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a','/10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab13ela/9.ac8eb2ebela/9.ac9e2b3era/9.ac5e2q7ela/3.3a4.ac11esla/2.ab2ea4.ac7e3l2a/.abeaela4.2a7l2a/.ace2ala5.df4hkg/2.abe2a6.ac5ejg/2.acea7.ac5ela/3.abea5.2ac5ela/4.acea3.ac8ela/5.acea2.ac8ela/5.acea2.ac4el3ela/6.acea.ac4el3ela/7.aceac5el2e2la/8.a2ec5el2e2la/9.2ac5ele3la/11.3alel5a/13.alela/14.3a','10.2d.2da/9.d2fgfhba3.a/9.dfhjhk2ea.ala/9.dhkdhkie2a3la/10.2dabe2iea4la/11.a2b8ela/10.abe3c7ela/9.ab2c11ela/9.ab13ela/9.ac8eb2ebela/9.ac9e2b3era/9.ac5e2q7ela/10.ac11esla/4.3a4.ac7e3l2a/3.ab2ea4.2a7l2a/2.abeaela4.df4hkg/2.ace2ala4.ac5ejg/3.abe2a5.ac5ela/3.acea5.2ac5ela/4.abea3.ac8ela/4.acea3.ac8ela/5.acea2.ac4el3ela/5.acea2.ac4el3ela/6.ace2ac5el2e2la/7.aceac5el2e2la/8.a2ec5el2e2la/9.13a/12.alel2acela/12.alel2alela/13.3a2.3a'],
      },
    },
    sway:'/10.a10.a/9.aba8.acd.2d/8.ab2ea6.ac2fg2hd/8.aceiea4.aeifhjhkd/7.abe2ie6aeihklhkd/8.abi10eila2d/7.abe3c10ela/6.abcb12eb2la/6.ab2emnom4eno2me2la/6.ac2e2pop4epo2pe2la/6.ac3e2p6e2p2e2la/6.ac2q5e2r5e2qla/7.ac8es4e2la3.3a/8.2ac8e3l2a3.ab2ea/10.2a8l2a4.abeael/12.df4hka6.al2ael/12.acejtela7.2acel/12.ac4ela8.aela/12.ac4ela7.acela/11.ac6ela5.ael2a/11.ac6ela4.acela/11.ac2e2l2ela4.aela/11.ac2e2l2ela3.aela/10.ac3e2l2e2l3aela/10.ac3e2l2e2la2ela/10.al3e2l2e2lel2a/11.acel2a2el3a/11.alel2alela/12.3a2.3a'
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
    {id:'miyu',name:'미유',detail:'나가기 전에 거울 앞에서 귀의 리본 각도를 한 번 더 고쳐요.',reaction:'꼬리 끝이 천천히 한 번 말려요.'}
  ];
  // Miyu is painted from her finished grids (miyu-art above) with her own outline, from every side.
  function paintGrid(rect,code){
    code.split('/').forEach((row,y)=>{
      let x=0;
      for(const m of row.matchAll(/(\d*)(.)/g)){const n=+m[1]||1;if(m[2]!=='.')rect(miyuInk[m[2]],x,y,n);x+=n;}
    });
  }
  const miyuStill=(view,pose)=>{const set=miyuArt[view]||miyuArt.front;return set[pose]||set.awake;};
  function miyu(p,pose){paintGrid(p.rect,miyuStill('front',pose));}
  const artwork = {mugi:radish,bami:rabbit,nabi:cat,dori:duck,tori:acorn,nunu:sheep,bibi:otter,dot:mushroom,podo:penguin,sori:snail,miyu};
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
    miyu:['고양이','#3b3660','왼쪽 귀의 벨벳 리본과 목의 진주','bami']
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
      case 'bibi':
        feet('#af8b75');poly('#a78371',back?[14,24,18,23,23,25,27,25,25,28,19,29,14,27]:[15,24,10,23,5,19,2,18,2,21,7,26,13,28]);coat('#ccaa8a','#b08c76',back?7:8,16,18,12);
        coat('#bb967e','#a88272',back?5:9,8,6,6);coat('#bb967e','#a88272',22,7,6,6);coat('#d3af90','#bb967e',back?5:8,9,21,14);
        if(back){line('#b18c77',[10,17,15,19,19,18]);rect('#82aaa1',24,21,2,3);oval('#d5b18f',22,23,4,3);}
        else{oval('#e8c8a5',21,15,9,6);eye(24,13);rect('#765957',28,16,3);rect('#765957',29,17);rect('#cf9a8c',21,17,2,2);poly('#82aaa1',[20,23,23,20,27,20,28,23,25,26,21,26]);rect('#b6d2b7',23,21,3,2);oval('#d5b18f',18,22,6,4);}break;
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
    if(id==='miyu'){paintGrid(p.rect,miyuStill(view,pose));return paint;}
    if(view==='front')artwork[id](p,pose);
    else turned(p,id,pose,view);
    return softEdge(paint);
  }
  function draw(ctx, id, x, y, pose = 'awake') {
    if (!Object.prototype.hasOwnProperty.call(artwork,id)) id = list[0].id;
    if (pose !== 'sleep' && pose !== 'happy') pose = 'awake';
    if(atlas?.complete && atlas.naturalWidth===size*list.length && atlas.naturalHeight===size*3){
      const row=pose==='happy'?1:pose==='sleep'?2:0;
      ctx.drawImage(atlas,columns.get(id)*size,row*size,size,size,Math.round(x),Math.round(y),size,size);
      return;
    }
    const key = id + '/' + pose;
    if (!sprites.has(key)) sprites.set(key,makeSprite(id,pose));
    ctx.drawImage(sprites.get(key),Math.round(x),Math.round(y));
  }
  const actorTiles=new Map();
  // Readable resting and working poses: {body:'seat'|'ground'|'crouch'|'lean'|'stand', prop, look}.
  const eyeRow={mugi:16,bami:16,nabi:15,dori:13,tori:17,nunu:17,bibi:14,dot:20,podo:14,sori:16,miyu:10};
  // Miyu walks and swings her tail in frames drawn for it, not in slices of the standing picture.
  function miyuTile(key,code){
    if(!actorTiles.has(key)){const t=surface();paintGrid(brush(t.getContext('2d')).rect,code);actorTiles.set(key,t);}
    return actorTiles.get(key);
  }
  function posedBody(ctx,tile,id,pose,view,frame){
    const side=view==='left'||view==='right',beat=(frame>>2)&3;
    switch(pose.body){
      case 'seat':case 'ground':{
        // Seated: the body settles four pixels and the feet come out to both sides and forward.
        const out=id==='sori'||id==='miyu'?0:side?2:3;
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
    const tileKey=id+'/'+pose+'/'+view;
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
    if(stepping&&id==='miyu'){
      // Four drawn steps for each way she faces; the left frames are stored mirrored, like every left-facing tile.
      // Her face while walking is the face she has standing; from behind there is one set.
      const f=((stride%4)+4)%4,set=miyuArt.walk[pose]||miyuArt.walk.awake,frames=set[view]||miyuArt.walk.awake[view];
      ctx.drawImage(miyuTile('miyu/walk/'+(set[view]?pose:'awake')+'/'+view+'/'+f,frames[f]),0,0);
    }else if(motion.fidget&&id==='miyu'&&view==='front'){
      ctx.drawImage(miyuTile('miyu/sway',miyuArt.sway),0,0);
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
      const w=Math.max(0,Math.min(1,motion.seatWeight??1)),drop=Math.round(4*w),out=id==='sori'||id==='miyu'?0:Math.round((view==='front'?3:2)*w);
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
  window.KkuljamCompanions = Object.freeze({width:size,height:size,list,draw,drawActor,hasModelPortrait,drawModelPortrait,pixelBrush:brush,softEdge,fitFace});
}());
