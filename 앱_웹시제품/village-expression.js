/* Registered expressions drawn over the same face landmarks as each 32px
   resident master. All props occupy a hand, shoulder, head or foot. */
(() => {
  'use strict';
  const faces={player:[8,20,14],mugi:[9,20,16],bami:[9,20,16],nabi:[8,19,15],dori:[9,19,13],
    tori:[9,20,17],nunu:[9,20,17],bibi:[9,21,10],dot:[10,19,20],podo:[9,20,14],sori:[17,25,16],miyu:[7,21,10],jadu:[9,20,10]};
  const profile={player:[22,14],mugi:[22,16],bami:[23,15],nabi:[23,14],dori:[23,13],podo:[23,14],tori:[23,17],nunu:[24,16],bibi:[19,8],dot:[21,20],sori:[25,16],miyu:[20,10],jadu:[18,9]};
  const ink='#634e53',rose='#da9690',cream='#f4dfb8',deep='#76675b',sea='#829e9b';
  const furs={oat:'#dec4a0',chestnut:'#b18265',peach:'#eeb6a1',slate:'#a0a0ac',mint:'#a7ba9f',snow:'#f2e9d7'};
  // Miyu has drawn faces for more feelings than the shared three; for her these replace the face marks below.
  const ownFaces={miyu:{happy:'happy',amused:'happy',excited:'happy',relaxed:'happy',tired:'sleep',sleepy:'sleep',
    sad:'sad',blue:'sad',shy:'shy',embarrassed:'shy',surprised:'surprised',sulky:'sulky',angry:'sulky'}};
  function pose(emotion,id){
    if(ownFaces[id])return ownFaces[id][emotion]||'awake';
    if(['happy','amused','excited','relaxed'].includes(emotion))return 'happy';
    if(['tired','sleepy','blue'].includes(emotion))return 'sleep';
    return 'awake';
  }
  function paint(ctx,{id,x,y,emotion,gesture,frame=0,quiet=false,facing,player=false,world,faceDrop=0}){
    if(!emotion&&!gesture)return;
    const actor=player?'player':id;
    const hand=player?(furs[KkulAvatar.get().fur]||furs.oat):KkuljamCompanions.list.find(n=>n.id===id)?.color||cream;
    const k=quiet?0:Math.floor(frame/3)%4,beat=k===1||k===2?1:0;
    const side=facing==='right'||facing==='left',back=facing==='up';
    const [l,r,eyeY]=faces[actor]||faces.player, [ex,ey]=profile[actor]||profile.player;
    const browY=(side?ey:eyeY)+faceDrop,eye=side?ex:r,mouth=side?Math.min(29,ex+3):Math.round((l+r)/2);
    ctx.save();ctx.translate(Math.round(x)-16+(facing==='left'?32:0),Math.round(y)-30);
    if(facing==='left')ctx.scale(-1,1);
    const {rect,oval,line,poly}=KkuljamCompanions.pixelBrush(ctx);
    const contour=KkuljamCompanions.pawInk?.(actor)||ink;
    const paw=(px,py)=>{
      const top=Math.min(py,27);
      rect(contour,px+1,top,3,5);rect(contour,px,top+1,5,3);
      rect(hand,px+1,top+1,3,3);
    };
    const brow=(tilt)=>{line(ink,[eye-2,browY-2+tilt,eye+1,browY-2]);if(!side)line(ink,[l-1,browY-2,l+2,browY-2+tilt]);};
    // The face in the master already smiles, opens its mouth or sleeps.
    // Accent it with brows and cheeks rather than drawing a second mouth.
    if(!back&&!ownFaces[actor])switch(emotion){
      case 'excited':brow(-1);break;
      case 'sad':brow(-1);rect('#9ab9c0',eye,browY+3,2,3+beat);rect('#cfdddd',eye,browY+4);break;
      case 'blue':case 'tired':brow(-1);break;
      case 'angry':brow(2);break;
      case 'sulky':brow(1);oval(rose,eye+1,browY+3,4,2);break;
      case 'shy':for(const dx of [0,2,4])rect(rose,eye-1+dx,browY+4,1,2);break;
      case 'surprised':brow(-2);break;
      case 'embarrassed':rect('#9cbcc4',eye+4,browY-3,2,4);rect('#dce5d1',eye+4,browY-3);rect(rose,eye-1,browY+4,3);break;
      case 'thoughtful':line(ink,[eye-2,browY-3,eye+1,browY-4]);break;
      case 'bored':rect('#8f7873',eye-1,browY,4);break;
    }
    // An item in use takes precedence over the hands' emotional gesture.
    const g=gesture||window.KkulRhythm?.gestures[emotion];
    switch(g){
      case 'wave':{
        // The elbow stays planted while the paw sweeps out and comes home.
        const near=side||id==='sori';
        const hx=near?[12,14,13,11][k]:[24,26,27,25][k],py=[17,13,14,17][k]+faceDrop;
        const elbowX=near?14:21,elbowY=22+faceDrop;
        for(const dx of [-1,2])line(contour,[elbowX+dx,elbowY,hx+1+dx,py+2]);
        for(const dx of [0,1])line(hand,[elbowX+dx,elbowY,hx+1+dx,py+2]);
        paw(hx,py);break;
      }
      case 'dancing':paw(4,14+beat*2);paw(side?14:23,15-beat*2);oval(hand,beat?8:19,26,6,2);break;
      case 'laugh':paw(mouth-2,browY+3+beat);break;
      case 'tears':paw(side?16:9,browY+3+beat);break;
      case 'huddle':case 'cold':
        poly(sea,[5,20,11,22,20,22,25,19,25,23,19,26,11,25,6,23]);line(cream,[7,21,13,24,19,24,23,22]);
        rect('#739298',20,24,4,5);paw(8,22);paw(17,22);break;
      case 'stamp':paw(4,21);paw(23,20);oval(ink,19,27-beat,6,2);break;
      case 'turn':paw(8,Math.max(21,browY+3));paw(15,Math.max(21,browY+3));break;
      case 'hide':paw(8,18+beat);paw(18,18+beat);break;
      case 'startle':paw(3,16);paw(24,15);break;
      case 'ponder':paw(mouth-1,browY+6);break;
      case 'stretching':paw(3,12-beat);paw(24,11-beat);break;
      case 'yawn':paw(mouth+1,browY+6);break;
      case 'nod':case 'breathe':paw(11,Math.max(browY+3,23+beat));break;
      case 'watering':
        oval('#a78566',18,24,11,6);rect('#b5c7a8',17,21,10,7);rect('#87a38c',18,22,7,4);
        poly('#91b09a',[25,23,30,20,31,20,28,25,25,26]);line(deep,[18,23,15,22,15,20,19,20]);paw(14,21);
        rect('#a2c9c4',30,24+beat*2,1,2);break;
      case 'reading':{
        // Tilt the book toward the reader. Even Dot's low-set eyes stay
        // above the pages while seated, with the spine over the lap.
        const bx=side?11:7,by=Math.min(27,Math.max(browY+3,19+faceDrop));
        const h=Math.min(9,32-by);
        ctx.save();ctx.translate(bx,by);
        poly('#93715e',[0,0,6,0,9,2,15,0,19,0,18,h-2,10,h,8,h,1,h-2]);
        poly('#ecdfb9',[1,0,6,1,9,2,9,h-1,2,h-3]);poly('#fff0cb',[10,2,16,0,18,0,17,h-3,10,h-1]);
        if(h>=7){
          line('#ae9c80',[3,2,7,3]);line('#ab987d',[12,3,16,2]);
          if(k===2)line('#fffcdb',[9,h-2,11,1,13,0]);
        }
        ctx.restore();
        paw(bx-2,by+3);paw(bx+16,by+3);break;
      }
      case 'cooking':rect('#8ba39b',10,21,11,7);rect('#e6d3ad',13,23,5,3);line(deep,[19,24,26,16-beat]);oval('#bf9973',24,13-beat,5,6);paw(18,22);break;
      case 'fishing':line(deep,[19,25,29,7,34,4]);line('#dddbc2',[34,4,36,25]);rect('#c99577',35,25,3,2);paw(18,23);break;
      case 'tea':{
        const lift=[0,2,4,1][k],cx=side?22:17,cy=Math.max(22-lift+faceDrop,browY+3);
        const h=Math.min(6,31-cy);
        rect('#715d56',cx,cy+1,7,h);rect('#ae8870',cx+1,cy+1,6,h-1);
        rect('#c6a58a',cx+7,cy+1,3,4);rect('#715d56',cx+7,cy+2,2,1);
        rect('#f1dfbf',cx,cy,7,2);rect('#98735d',cx+1,cy,4);
        if(!lift&&!quiet&&cy>browY+7)line('#ede6d2',[cx+2,cy-3,cx+3,cy-4,cx+3,cy-5]);
        paw(cx-3,cy+3);break;
      }
      case 'eat':oval('#9c7458',17,20-beat,8,6);oval('#dfbd85',18,20-beat,6,4);rect('#986d52',20,21-beat);paw(17,23-beat);break;
      case 'photo':rect('#6f847d',13,19,12,8);rect('#be9f76',15,17,4,3);oval('#d0d4b5',17,20,6,6);oval('#687d7f',18,21,4,4);paw(11,22);break;
      case 'umbrella':
        line(deep,[23,23,23,0,21,-5]);for(let i=0;i<8;i++){const half=3+i*2;rect(i<2?'#b79d8b':'#9cb6a6',19-half,-8+i,half*2,1);}
        line('#dbd1b5',[17,-7,13,-4,10,-1]);rect('#718f85',2,0,33,1);paw(21,22);break;
      case 'wind':line('#829b92',[6,20,0,17,-3,18,-6,16]);rect('#bccabb',-5,16,3);paw(7,11);break;
      case 'sing':oval('#a16f6b',mouth,browY+4,3,4);paw(6,21+beat);break;
      case 'sleep':
        poly('#a9b6a1',[5,22,11,20,22,20,26,23,26,28,6,28]);line('#dce0c9',[7,22,15,22,23,24]);
        for(const xx of [10,16,22])rect('#d5d8bd',xx,25,2);break;
    }
    ctx.restore();
  }
  window.KkulVillageExpression=Object.freeze({pose,paint});
})();
