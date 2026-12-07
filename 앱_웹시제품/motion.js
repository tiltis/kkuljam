/* Hand-drawn pixel sequences for the quiet corner. */
(function () {
  'use strict';

  const sessions = new WeakMap();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cream = '#fff5db';
  const ochre = '#bc805f';
  const wood = '#967761';

  function rect(c, x, y, w, h, color) {
    c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function line(c, x0, y0, x1, y1, color) {
    x0=Math.round(x0); y0=Math.round(y0); x1=Math.round(x1); y1=Math.round(y1);
    const dx=Math.abs(x1-x0), dy=-Math.abs(y1-y0);
    const sx=x0<x1?1:-1, sy=y0<y1?1:-1;
    let err=dx+dy;
    for (;;) {
      rect(c,x0,y0,1,1,color);
      if (x0===x1 && y0===y1) return;
      const twice=2*err;
      if (twice>=dy) {err+=dy; x0+=sx;}
      if (twice<=dx) {err+=dx; y0+=sy;}
    }
  }
  function fraction(t, from, to) {return Math.min(1,Math.max(0,(t-from)/(to-from)));}
  function ease(t) {return t*t*(3-2*t);}

  function stop(canvas) {
    const s=canvas && sessions.get(canvas);
    if (!s || !s.frame) return;
    cancelAnimationFrame(s.frame); s.frame=0; s.paint(1);
  }
  function run(canvas, key, duration, paint, skip) {
    stop(canvas);
    const s={key,paint,frame:0};
    sessions.set(canvas,s);
    if (skip || reduced.matches || document.hidden) {paint(1); return;}
    const start=performance.now();
    paint(0);
    function tick(now) {
      const finished=!canvas.isConnected || !canvas.getClientRects().length || reduced.matches || document.hidden;
      const t=finished?1:Math.max(0,Math.min(1,(now-start)/duration));
      paint(t); s.frame=t<1?requestAnimationFrame(tick):0;
    }
    s.frame=requestAnimationFrame(tick);
  }

  function nook(c) {
    // A print pinned to the plaster, a sash window and a low skirting board.
    rect(c,0,0,152,62,'#efe6d4'); rect(c,0,47,152,15,'#d9c6ae');
    rect(c,0,44,152,2,'#bea78b'); rect(c,0,46,152,1,'#a68e76');
    rect(c,12,10,15,19,'#c1a88e'); rect(c,11,9,15,19,'#a3836b');
    rect(c,12,10,13,17,'#faf2df'); rect(c,17,14,3,3,'#e1b47e');
    line(c,14,23,18,19,'#829482'); line(c,18,19,22,23,'#829482');
    line(c,14,24,22,24,'#b9bba1'); rect(c,17,8,3,2,'#d6b591');
    rect(c,89,0,52,27,'#c6af94'); rect(c,91,0,48,25,'#f7e8cf');
    rect(c,93,0,44,23,'#909daa'); rect(c,93,12,44,11,'#aaaab1');
    rect(c,103,5,4,4,'#ffebba'); rect(c,104,4,3,1,'#ffebba');
    rect(c,105,4,3,3,'#909daa');
    [[94,17,5],[100,19,7],[108,14,4],[113,17,7],[123,15,7],[131,18,6]].forEach(([x,y,w])=>{
      rect(c,x,y,w,23-y,'#7b8b91');
    });
    rect(c,109,17,1,2,'#f5d594'); rect(c,125,17,2,1,'#ebd0a0');
    rect(c,116,0,2,23,'#e7d6bd'); rect(c,88,25,54,2,'#f9e9cc'); rect(c,89,27,52,1,wood);
    // An oval rag rug under a low bed: the residents write from under their quilts ("이불 속에 잎만 쏙 내놓고 있어"),
    // so the corner shows a bed, a pillow against the headboard and the frame on short feet.
    rect(c,10,56,83,3,'#b8ad95'); rect(c,16,54,71,2,'#b8ad95');
    rect(c,19,56,68,2,'#e1cfaf'); rect(c,23,56,55,1,'#c2af93');
    rect(c,20,52,3,4,wood); rect(c,67,52,3,4,wood);
    rect(c,15,30,4,23,'#8a6c58'); rect(c,15,30,4,2,'#b08c70');
    rect(c,18,48,54,5,wood); rect(c,18,48,54,1,'#b79a7c');
    rect(c,19,41,52,7,'#e9dcc4'); rect(c,19,41,52,1,'#f8eeda');
    rect(c,21,35,14,7,cream); rect(c,22,34,12,1,cream); rect(c,21,41,14,1,'#d8c8ad');
    // The lamp is already quietly lit. Nothing in the scene flashes or pulses.
    rect(c,128,36,2,17,'#806f62'); rect(c,125,53,8,1,wood);
    rect(c,123,54,12,1,'#887562');
    for (let y=0;y<9;y++) {
      const w=8+2*Math.floor(y/3);
      rect(c,129-w/2,28+y,w,1,y<7?'#dba679':'#c08d69');
    }
    rect(c,122,36,14,1,'#aa8066'); rect(c,126,36,6,1,'#fae6bb');
    rect(c,133,37,1,4,'#af9274');
    // The near leg crosses in front of the back leg of the small side table.
    rect(c,72,43,37,3,wood); rect(c,73,42,35,1,'#be9a77');
    rect(c,75,46,2,8,'#9b7d65'); rect(c,104,46,2,7,'#9b7d65');
  }

  function friend(c, id, leaned) {
    // Propped against the pillow with the quilt up to the chest; sitting up a little when the book comes out.
    window.KkuljamCompanions.draw(c,id,26+leaned,leaned?11:13,'awake');
    rect(c,24,39,47,9,'#6d8a80'); rect(c,24,39,47,2,'#a6b8a4'); rect(c,25,41,45,5,'#8ea596');
    // A narrow rust throw lies across the foot of the bed.
    rect(c,60,39,6,9,'#c89478'); rect(c,61,39,1,9,'#e1b794');
  }

  function foldedNote(c,t) {
    // A loose square travels in a low arc and creases down onto the saucer.
    const travel=ease(fraction(t,.09,.72)), fold=ease(fraction(t,.64,.94));
    const x=Math.round(56+30*travel), y=Math.round(24+11*travel-11*Math.sin(travel*Math.PI));
    rect(c,82,41,22,1,'#849283'); rect(c,84,42,18,1,'#718375');
    const h=11-Math.round(5*fold);
    rect(c,x+1,y+1,14,h,'#ae936d'); rect(c,x,y,14,h,'#ebc58e');
    rect(c,x+1,y,12,h-1,'#f8daa4');
    if(fold<.75) {
      rect(c,x+3,y+3,7,1,'#ba946b');
      if(h>7) rect(c,x+3,y+6,5,1,'#c29f76');
      rect(c,x+10,y,3,2,'#fff1c3');
    }
    const flap=Math.round(6*fold);
    if(flap) {
      for(let j=0;j<flap;j++) rect(c,x+1+j,y+j,12-2*j,1,'#efc68c');
      line(c,x+1,y,x+flap,y+flap-1,'#b9936f');
      line(c,x+12,y,x+13-flap,y+flap-1,'#b9936f');
    }
    // The final card sits flush with the top edge of the saucer.
    if(fold===1) rect(c,x+5,y+3,3,2,'#b97964');
  }

  function book(c,t) {
    // The left cover opens on a hinge, then a single page crosses the spine.
    const open=ease(fraction(t,.10,.70)), page=fraction(t,.46,.96);
    const spine=90, lift=9*Math.sin(open*Math.PI);
    for(let i=0;i<=13;i++) {
      const edge=i/13, right=spine+i;
      const top=34+Math.round(2*(1-edge)), bottom=40-Math.round(edge);
      rect(c,right,top,1,bottom-top+1,cream); rect(c,right,bottom+1,1,1,'#a46e59');
      const left=spine+Math.round(i*(1-2*open));
      const rise=Math.round(edge*lift);
      rect(c,left,top-rise,1,bottom-top+1,open<.5?'#bd866e':'#f2dfbb');
      rect(c,left,bottom+1-rise,1,1,'#a46e59');
    }
    if(open===0){rect(c,95,35,5,2,'#e4c79a');}
    if(open>.55) {
      rect(c,spine+4,36,6,1,'#c5a786'); rect(c,spine+4,38,4,1,'#d1b99a');
      if(open>.86){rect(c,spine-10,36,5,1,'#c4a98a');rect(c,spine-9,38,5,1,'#d2b99a');}
      rect(c,spine,36,1,5,'#b49b7e');
    }
    if(page>0&&page<1) {
      const tip=Math.round(spine+9*Math.cos(Math.PI*page));
      const top=Math.round(36-6*Math.sin(Math.PI*page));
      line(c,spine,39,tip,top,'#c6ab89'); line(c,spine,38,tip,top-1,'#fff4d8');
      line(c,spine,37,tip,top-2,'#fff4d8');
    }
    if(page===1) rect(c,spine+6,39,2,3,'#a77e75');
  }

  const descriptions={
    home:'작은 스탠드가 켜진 방, 친구가 침대에서 이불을 가슴까지 덮고 있어요.',
    thought:'침대 곁 탁자에 작은 쪽지가 접혀 놓여요.',
    awake:'친구가 침대에서 조금 일어나 앉고 곁 탁자에 책 한 권이 펼쳐져요.'
  };
  function settle(canvas,id,step,replay=false) {
    if(!canvas) return;
    const previous=sessions.get(canvas);
    const scene=step==='rest'?(previous?.scene||'home'):
      (step==='thought'||step==='awake'?step:'home');
    const key=id+'/'+step+'/'+scene;
    if(previous?.key===key&&!replay)return;
    if(canvas.width!==152||canvas.height!==62){canvas.width=152;canvas.height=62;}
    canvas.setAttribute('aria-label',descriptions[scene]);
    const c=canvas.getContext('2d');
    run(canvas,key,1650,t=>{
      nook(c);
      friend(c,id,scene==='awake'&&t>.4?1:0);
      if(scene==='thought')foldedNote(c,t);else book(c,scene==='home'?0:t);
    },step==='home'||step==='rest');
    sessions.get(canvas).scene=scene;
  }

  window.KkulMotion={settle,stop};
}());
