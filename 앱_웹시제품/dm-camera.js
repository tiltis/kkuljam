/* The village camera photographs the same residents that appear in the room.
   Draw at the film's native resolution so the offline WebView and web agree. */
(function () {
  'use strict';
  const W = 160, H = 120;
  const ink = '#625955', cream = '#fff1cd';
  const residents = {
    mugi:{scene:'window',face:'초록 잎', shots:['창가에서 새잎이 난 바질 화분','노란 햇빛 속에 나란히 비친 두 잎의 그림자']},
    bami:{scene:'bed',face:'접힌 귀', shots:['누빔 이불 위의 분홍 베개','접힌 귀 모양대로 오목해진 분홍 베개']},
    nabi:{scene:'bed',face:'도톰한 앞발', shots:['네모 조각을 이어 만든 누빔 이불','폭신한 이불에 찍힌 앞발 자국']},
    dori:{scene:'shore',face:'납작한 부리', shots:['포구 난간에 반듯하게 접어 둔 파란 손수건','세모로 접은 파란 손수건']},
    tori:{scene:'garden',face:'도토리 모자', shots:['풀밭에 떨어진 꼭지 달린 도토리','잔디에 벗어 놓은 도토리 모자']},
    nunu:{scene:'bed',face:'곱슬한 이마', shots:['이불 위의 하늘빛 베개','곱슬한 양털 한 줌이 붙은 하늘빛 베개']},
    bibi:{scene:'shore',face:'동그란 코', shots:['포구 물가에 띄운 빨간 종이배','물가에서 반짝이는 납작한 초록 바다유리']},
    dot:{scene:'garden',face:'버섯 갓', shots:['비 온 뒤 풀밭에 놓인 작은 갈색 가방','가방 뚜껑에 맺힌 커다란 빗방울']},
    podo:{scene:'window',face:'목도리에 폭 감긴 볼', shots:['창틀을 가로질러 길게 늘어진 줄무늬 목도리','목도리 한쪽을 폭신하게 묶은 매듭']},
    sori:{scene:'window',face:'두 더듬이', shots:['창틀에 놓인 부채 모양 분홍 조개','뒤집은 조개 안쪽에 고인 진줏빛']},
    miyu:{scene:'window',face:'귀의 벨벳 리본', shots:['창틀에 반듯하게 놓인 자주색 벨벳 리본','리본 가운데 진주에 맺힌 창문 빛']},
    jadu:{scene:'garden',face:'꽃관을 얹은 작은 뿔', shots:['풀밭에 놓인 연분홍과 노란 꽃관','꽃관 끝에 묶인 민트색 리본']}
  };

  // Integer scan lines keep the stitched outlines and stepped hills crisp.
  function pencil(ctx) {
    function rect(c,x,y,w=1,h=1){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
    function line(c,x,y,ex,ey) {
      const steps=Math.max(1,Math.abs(ex-x),Math.abs(ey-y));
      for(let i=0;i<=steps;i++)rect(c,Math.round(x+(ex-x)*i/steps),Math.round(y+(ey-y)*i/steps));
    }
    function oval(c,x,y,w,h) {
      for(let i=0;i<h;i++){
        const radius=Math.sqrt(1-((i+.5)*2/h-1)**2)*w/2;
        const left=Math.ceil(w/2-radius-.5),right=Math.ceil(w/2+radius-.5);
        rect(c,x+left,y+i,right-left);
      }
    }
    function poly(c,points) {
      const ys=points.filter((_,i)=>i%2===1);
      for(let y=Math.min(...ys);y<Math.max(...ys);y++){
        const cuts=[];
        for(let i=0;i<points.length;i+=2){
          const j=(i+2)%points.length,x1=points[i],y1=points[i+1],x2=points[j],y2=points[j+1];
          if((y1>y+.5)!==(y2>y+.5))cuts.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1));
        }
        cuts.sort((a,b)=>a-b);
        for(let i=0;i+1<cuts.length;i+=2){
          const start=Math.ceil(cuts[i]-.5);rect(c,start,y,Math.ceil(cuts[i+1]-.5)-start);
        }
      }
    }
    return {rect,line,oval,poly};
  }
  function clouds(p,x,y){
    p.oval('#fff1d9',x,y,18,5);p.oval('#fff1d9',x+5,y-3,10,7);p.rect('#f3e3cc',x+2,y+4,16);
  }
  function outdoors(p,scene,late) {
    const {rect,oval,poly,line}=p;
    rect(late?'#efd1ad':'#b9dce1',0,0,W,H);
    oval(late?'#ffe8ae':'#fff0bd',late?106:30,late?16:9,18,18);
    clouds(p,late?20:100,15);clouds(p,late?58:9,32);
    poly(late?'#c4b9a2':'#aec7b7',[0,50,24,42,45,46,72,35,91,42,113,30,160,41,160,68,0,68]);
    poly(late?'#99a992':'#83aaa0',[0,54,27,49,47,53,75,43,101,48,123,42,160,47,160,73,0,73]);
    if(scene==='shore'){
      rect(late?'#a0bfc0':'#8fb9be',0,54,W,66);
      for(let i=0;i<38;i++){const x=(i*61+9)%160,y=57+(i*17)%61;rect(i%4?'#c3dad0':'#f6dfb0',x,y,3+(i%6));}
      for(const x of [123,143]){rect('#8d7569',x,48,3,13);rect('#b4997e',x,48,1,13);}
      rect('#a18871',118,47,42,3);rect('#d8bd96',118,46,42);
      poly('#edd8af',[0,92,15,88,39,96,60,93,82,102,111,103,137,114,160,111,160,120,0,120]);
      for(let i=0;i<20;i++)rect('#c6aa8f',(i*37)%86,104+i%14,2);
    } else {
      rect(late?'#a5b998':'#a1bc8f',0,55,W,65);
      poly('#bbc699',[0,90,31,75,54,78,78,68,99,75,129,66,160,70,160,120,0,120]);
      for(let i=0;i<37;i++){
        const x=(i*37+7)%160,y=60+(i*17)%58;
        line('#829d75',x,y,x-2,y-3);rect('#829d75',x+1,y-2,1,3);
        if(i%3===0){rect('#fff1c7',x-2,y-4,3);rect('#d8ad74',x-1,y-5);}
      }
    }
  }
  function room(p,scene,late) {
    const {rect,poly,line}=p;
    rect(late?'#e3ccb2':'#edddbd',0,0,W,H);
    for(let x=4;x<W;x+=10)rect(late?'#dfc5aa':'#e7d4b8',x,0,1,79);
    const x=late?69:13;
    rect('#aa917a',x,6,74,54);rect('#f9e9cb',x+2,8,70,50);
    rect(late?'#e8bdab':'#b9d9d5',x+5,11,64,43);
    clouds(p,x+10,26);poly('#a0b8a1',[x+5,41,x+19,35,x+28,39,x+44,32,x+58,37,x+69,33,x+69,54,x+5,54]);
    rect('#e9d2ad',x+34,10,3,45);rect('#e9d2ad',x+4,31,66,2);
    rect('#a98d77',x-4,58,82,4);rect('#f1ddbd',x-4,57,82);
    if(scene==='bed'){
      rect('#ac927e',0,72,W,48);rect('#e4cdb0',0,74,W,46);
      poly(late?'#c4a5a1':'#a4b6a9',[0,89,55,70,99,75,160,66,160,120,0,120]);
      for(let i=-22;i<180;i+=17)line('#daced0',i,120,i+25,81);
      for(let y=91;y<120;y+=12)line('#daced0',0,y,159,y-10);
    }else{
      rect('#a68a72',0,77,W,43);rect('#d5b693',0,79,W,41);
      for(let y=88;y<120;y+=11){rect('#c4a485',0,y,W);rect('#ddc09e',(y*3)%65,y-2,27);}
      poly('#eed9ac',[x+3,79,x+63,79,x+43,103,x-18,103]);
      line('#cfb994',x+20,79,x,103);
    }
  }
  function pillow(p,c,shade){
    p.poly(ink,[2,5,7,6,12,3,26,4,30,2,30,8,32,13,29,18,30,20,24,19,8,21,4,19,1,20,2,15,0,10]);
    p.poly(shade,[3,7,8,7,14,4,24,5,29,4,28,9,30,13,28,17,23,18,8,19,4,17,3,18,4,14,2,10]);
    p.oval(c,4,6,24,11);p.line(cream,7,9,14,7);p.rect(cream,15,7,5);p.line(shade,22,14,26,12);
  }
  const objects={
    mugi(p,v){
      const {rect,oval,poly,line}=p;const leaf=v?'#a49b77':'#639a70', light=v?'#b3a680':'#9ab882';
      if(!v){poly('#a97b62',[9,13,23,13,21,22,12,22]);rect('#d39672',10,14,12,3);rect('#e8b090',9,12,15,3);rect('#866d59',11,12,11);}
      line(v?'#968f72':'#688263',16,15,16,4);oval(leaf,4,3,11,6);oval(light,6,3,8,3);line(leaf,11,7,16,10);
      oval(leaf,17,0,9,6);oval(light,19,0,6,3);line(leaf,16,8,21,4);oval(leaf,17,8,7,4);
    },
    bami(p,v){pillow(p,'#efd4c3','#d9acaa');if(v){p.oval('#d3a5a3',14,7,4,6);p.oval('#d3a5a3',19,6,3,6);p.oval('#e0b7af',14,11,8,4);}},
    nabi(p,v){
      const {rect,oval,line,poly}=p;
      poly('#a48c7c',[0,8,3,5,27,2,31,4,32,17,29,20,3,23,0,21]);
      for(let y=0;y<2;y++)for(let x=0;x<5;x++){
        const left=1+x*6,top=7+y*7-Math.floor(x/2);
        rect((x+y)%2?'#e8c3a6':'#b5c2a6',left,top,6,7);
        rect(cream,left+1,top+1,2);rect(cream,left+1,top+4);
      }
      line('#f0d9b9',1,20,29,17);line('#c2a28b',2,22,29,19);
      if(v){for(const [x,y] of [[11,10],[14,7],[18,7],[21,10]])oval('#a38177',x,y,3,3);oval('#a38177',13,12,8,5);}
    },
    dori(p,v){
      const q=v?[1,20,27,2,31,21]:[1,8,21,3,31,15,10,21];
      p.poly('#638697',q);p.poly('#9fcad1',v?[3,19,27,4,28,19]:[3,8,20,5,28,14,10,18]);
      p.line(cream,6,v?18:9,22,v?8:6);p.line('#e2e6ce',9,17,25,v?17:13);
      p.line('#80aab5',v?14:12,12,v?19:22,v?19:16);p.line('#80aab5',v?18:17,10,v?24:26,v?18:15);
    },
    tori(p,v){
      if(!v){p.oval('#87694d',7,6,18,16);p.oval('#cca575',8,6,15,15);p.line('#e5c08a',11,13,11,16);}
      p.oval('#775b49',v?3:6,v?7:4,v?25:21,10);p.oval('#9e7958',v?3:6,v?6:3,v?25:21,9);
      p.line('#79654f',16,v?7:5,19,1);for(let i=0;i<5;i++)p.rect('#bea077',8+i*3,v?9+i%2:6+i%2,2);
    },
    nunu(p,v){pillow(p,'#c8dcde','#9cbac0');if(v){p.oval('#c5bab0',14,7,9,7);p.oval('#f7e9cf',13,7,6,5);p.oval('#fff2d7',17,6,6,5);p.rect('#cabeae',16,10,3);}},
    bibi(p,v){
      if(v){p.poly('#547d76',[4,14,9,8,23,5,29,11,26,16,10,19]);p.poly('#81b4a5',[5,14,12,8,23,6,26,10,16,16,10,17]);p.line('#c0ddbd',10,12,18,8);p.rect(cream,22,7,3);}
      else{p.poly('#925f58',[0,10,31,9,25,17,8,18]);p.poly('#df907b',[1,10,14,13,27,10,24,15,9,16]);p.poly('#bf7164',[6,10,13,3,21,11]);p.poly('#edaf8c',[9,10,13,4,15,12]);}
    },
    dot(p,v){
      p.oval('#866750',8,1,15,13);p.oval('#b9c19b',11,3,9,8);p.rect('#786452',4,8,25,14);p.rect('#b68c64',5,9,23,12);p.poly('#d1a878',[4,8,28,8,27,14,15,17,5,13]);p.rect('#ac845c',15,12,4,7);p.rect('#f2d499',15,14,4,2);
      if(v){p.poly('#689aa6',[13,12,17,5,18,2,21,8,22,13,19,16,15,15]);p.oval('#bdd9cd',15,9,6,6);p.rect(cream,17,8,2,3);}
    },
    podo(p,v){
      const {rect,poly,line}=p;poly('#526e87',[0,9,10,8,20,11,30,8,32,14,21,18,9,16,1,16]);
      poly('#6d94b5',[1,10,11,9,20,12,29,9,30,13,21,16,10,14,2,15]);for(let x=4;x<29;x+=6)line('#9fc3d1',x,10+(x%3),x+1,14+(x%3));
      poly('#749cb7',[25,11,30,10,30,19,27,21,24,19]);
      rect('#acc8cf',25,17,5);for(let x=25;x<30;x+=2)rect('#526e87',x,19,1,3);
      for(let y=11;y<17;y+=2)rect('#526e87',0,y,2);if(v){poly('#6688a2',[12,9,17,5,22,8,19,15,24,19,21,22,14,16]);rect('#9fc3d1',15,8,5,3);}
    },
    sori(p,v){
      const {poly,line,oval}=p;poly('#ad8581',[2,11,2,7,7,6,8,3,13,4,16,2,20,4,25,4,28,8,29,12,19,19,18,21,12,20,11,18]);
      oval(v?'#f0d1be':'#dfa9a3',4,5,23,12);poly('#e3b3a8',[4,11,26,11,17,19,13,18]);
      if(v){oval('#f5ddc9',8,7,16,8);oval(cream,13,8,8,5);}
      else for(const x of [6,11,16,21,25])line('#f2c9b2',x,6,15,17);
    },
    miyu(p,v){
      // The velvet bow from her ear, laid straight: two loops, the knot with its pearl, two tails.
      const {poly,oval,rect,line}=p;
      poly('#6f2c58',[15,9,3,2,0,6,1,14,4,17,15,12]);poly('#a2437f',[14,9,4,4,2,7,3,13,5,15,14,11]);
      poly('#6f2c58',[17,9,29,2,32,6,31,14,28,17,17,12]);poly('#a2437f',[18,9,28,4,30,7,29,13,27,15,18,11]);
      line('#d977ae',5,6,12,9);line('#d977ae',20,8,27,5);
      poly('#6f2c58',[14,12,10,22,13,23,16,14]);poly('#6f2c58',[18,12,22,22,19,23,16,14]);
      oval('#8a2f68',13,7,7,7);oval(v?'#fff2d8':'#e3cfa8',14,8,5,5);rect('#ffffff',15,9,v?2:1,v?2:1);
    },
    jadu(p,v){
      // A ring of flowers on leaves; close up, the mint ribbon tied at one side.
      const {oval,rect}=p;
      oval('#4a7a48',2,6,28,14);oval('#7fbf7a',3,7,26,12);oval('#a9d28f',8,10,16,6);
      for(const [x,y,c] of [[4,9,'#f48fb1'],[10,6,'#ffffff'],[16,5,'#ffd86a'],[22,6,'#f48fb1'],[26,10,'#ffffff'],[22,15,'#ffd86a'],[14,16,'#f48fb1'],[6,14,'#ffd86a']]){oval(c,x,y,4,4);rect('#ffd86a',x+1,y+1,2,2);}
      if(v){oval('#5fa894',22,14,8,6);oval('#8fd3c0',23,14,6,4);rect('#8fd3c0',25,19,2,5);rect('#c4efe3',24,15,2,1);}
    }
  };
  function draw(canvas,id,kind,shot,artVersion=2){
    if(!Object.hasOwn(residents,id))id='mugi';
    const info=residents[id], next=shot===1, ctx=canvas.getContext('2d');
    canvas.width=W;canvas.height=H;ctx.imageSmoothingEnabled=false;const p=pencil(ctx);
    if(info.scene==='shore'||info.scene==='garden')outdoors(p,info.scene,next);else room(p,info.scene,next);
    if(id==='dot'){
      for(let i=0;i<17;i++){
        const x=(i*41+8)%160,y=(i*17+2)%80;
        p.line('#d9dfce',x,y,x-1,y+3);
      }
    }
    if(id==='dori'&&kind!=='selfie'){
      p.poly('#b79779',[0,86,160,62,160,104,0,128]);
      for(let y=88;y<123;y+=8)p.line('#947960',0,y,159,y-24);
      for(let i=0;i<11;i++){
        const x=i*19%148,y=89-(x>>3)+i%3*8;p.rect('#ceb192',x,y,i%5+3);p.rect('#8a725e',x+5,y+1);
      }
    }
    if(id==='mugi'&&next&&kind==='photo'){
      p.poly('#ead7b4',[0,17,67,36,67,71,0,55]);
      p.line('#d2bfa1',0,37,67,57);p.line('#d2bfa1',39,29,39,64);
    }
    if(kind==='selfie'){
      // Art version 3 draws the resident at 2 canvas px per art px, the game's own grid, centred with air around the head.
      // Versions 1 and 2 keep their larger framing, so photos already stored look as they did.
      const calm=artVersion>=3;
      const mugiMiss=!calm&&id==='mugi'&&!next, scale=calm?2:next?3:4;
      const x=calm?(W-32*scale)/2:next?32:(['bami','nunu','sori'].includes(id)?20:10),y=calm?(next?40:44):mugiMiss?27:next?13:0;
      const expression=next?'happy':'awake';
      if(artVersion<2||!window.KkuljamCompanions.drawModelPortrait(ctx,id,x,y,32*scale,32*scale,expression,()=>draw(canvas,id,kind,shot,artVersion))){
        ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
        window.KkuljamCompanions.draw(ctx,id,0,0,expression);ctx.restore();
      }
    }else{
      const shadow=id==='mugi'&&next;
      const x=shadow?0:next?27:46,y=shadow?28:next?41:43,scale=3;
      if(!shadow){
        const shade=id==='dori'?'#a1846c':info.scene==='shore'?'#88a69d':'#a69980';
        p.oval(shade,x+10,y+53,74,9);
      }
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);objects[id](p,next);ctx.restore();
      if(shadow){
        ctx.save();ctx.translate(117,65);ctx.scale(2,2);objects.mugi(p,false);ctx.restore();
      }
    }
  }
  function describe(id,kind,shot,artVersion){
    if(!Object.hasOwn(residents,id))id='mugi';
    const info=residents[id], pal=window.KkuljamCompanions.list.find(p=>p.id===id);
    if(kind!=='selfie')return info.shots[shot===1?1:0]+' 사진';
    if(id==='mugi'&&shot!==1&&!(artVersion>=3))return '사진 아래에 얼굴이 살짝 걸치고 초록 잎 두 장이 화면을 채운 무기의 셀카';
    return shot===1? '웃는 '+pal.name+'의 얼굴이 가운데 담긴 셀카' : pal.name+'의 셀카. '+info.face+' 부분을 가까이 찍었다.';
  }
  window.KkulDMCamera={draw,describe};
}());
