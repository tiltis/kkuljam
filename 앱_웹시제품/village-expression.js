/* Registered expressions drawn over the same face landmarks as each 32px
   resident master. All props occupy a hand, shoulder, head or foot. */
(() => {
  'use strict';
  const faces={player:[9,19,13],mugi:[10,19,15],bami:[9,17,15],nabi:[9,18,14],dori:[9,17,12],
    tori:[10,19,17],nunu:[10,19,16],bibi:[9,19,10],dot:[12,18,20],podo:[10,19,13],sori:[20,25,16],miyu:[7,21,10],jadu:[10,19,10]};
  const profile={player:[21,13],mugi:[22,15],bami:[23,14],nabi:[23,13],dori:[23,12],podo:[23,13],tori:[23,17],nunu:[24,15],bibi:[19,7],dot:[21,20],sori:[26,16],miyu:[20,10],jadu:[18,9]};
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
  function paint(ctx,{id,x,y,emotion,gesture,frame=0,quiet=false,facing,player=false,world}){
    if(!emotion&&!gesture)return;
    const actor=player?'player':id;
    const hand=player?(furs[KkulAvatar.get().fur]||furs.oat):KkuljamCompanions.list.find(n=>n.id===id)?.color||cream;
    const k=quiet?0:Math.floor(frame/3)%4,beat=k===1||k===2?1:0;
    const side=facing==='right'||facing==='left',back=facing==='up';
    const [l,r,eyeY]=faces[actor]||faces.player, [ex,ey]=profile[actor]||profile.player;
    const browY=side?ey:eyeY,eye=side?ex:r,mouth=side?Math.min(29,ex+3):Math.round((l+r)/2);
    ctx.save();ctx.translate(Math.round(x)-16+(facing==='left'?32:0),Math.round(y)-30);
    if(facing==='left')ctx.scale(-1,1);
    const {rect,oval,line,poly}=KkuljamCompanions.pixelBrush(ctx);
    const paw=(px,py)=>{oval(ink,px,py,5,4);oval(hand,px+1,py,3,3);};
    const brow=(tilt)=>{line(ink,[eye-2,browY-2+tilt,eye+1,browY-2]);if(!side)line(ink,[l-1,browY-2,l+2,browY-2+tilt]);};
    // On Miyu's dark fur a brown line vanishes; her face marks take the light tone of her own lids.
    const faceInk=actor==='miyu'?'#b9b2e6':ink;
    if(!back&&!ownFaces[actor])switch(emotion){
      case 'happy':oval(rose,eye+1,browY+3,4,2);line(faceInk,[mouth-1,browY+5,mouth,browY+6,mouth+2,browY+5]);break;
      case 'excited':brow(-1);oval('#a96865',mouth,browY+4,4,4);rect('#f1b3a1',mouth+1,browY+6,2);break;
      case 'amused':oval('#a66d68',mouth-1,browY+4,5,3);rect('#f0c393',mouth,browY+5,3);break;
      case 'sad':brow(-1);rect('#9ab9c0',eye,browY+3,2,3+beat);rect('#cfdddd',eye,browY+4);break;
      case 'blue':line('#9a7b76',[eye-2,browY+4,eye+2,browY+4]);line(faceInk,[mouth,browY+6,mouth+2,browY+6]);break;
      case 'angry':brow(2);line(faceInk,[mouth-1,browY+6,mouth+1,browY+5,mouth+3,browY+6]);break;
      case 'sulky':brow(1);oval(rose,eye+1,browY+3,4,3);rect(faceInk,mouth+2,browY+5,3);break;
      case 'shy':for(const dx of [0,2,4])rect(rose,eye-1+dx,browY+4,1,2);break;
      case 'surprised':brow(-2);oval(faceInk,mouth,browY+4,4,5);oval('#d89987',mouth+1,browY+6,2,2);break;
      case 'embarrassed':rect('#9cbcc4',eye+4,browY-3,2,4);rect('#dce5d1',eye+4,browY-3);rect(rose,eye-1,browY+4,3);break;
      case 'thoughtful':line(faceInk,[eye-2,browY-3,eye+1,browY-4]);rect(faceInk,mouth,browY+5,3);break;
      case 'bored':rect('#8f7873',eye-1,browY,4);rect(faceInk,mouth+1,browY+6,3);break;
      case 'tired':rect('#aa9285',eye-1,browY+4,4);oval(faceInk,mouth,browY+4,3,3);break;
      case 'sleepy':oval('#aa7c73',mouth,browY+4,3,4);break;
      case 'calm':line('#9e7971',[mouth,browY+5,mouth+2,browY+5]);break;
      case 'relaxed':rect('#dfaaa0',eye+2,browY+3,3);line('#ac8376',[mouth-1,browY+5,mouth,browY+6,mouth+2,browY+5]);break;
    }
    // An item in use takes precedence over the hands' emotional gesture.
    const g=gesture||window.KkulRhythm?.gestures[emotion];
    switch(g){
      case 'wave':{
        // The elbow stays planted while the paw sweeps out and comes home.
        const px=[23,26,28,25][k],py=[16,12,13,16][k];
        line(hand,[22,21,24,18,px+1,py+2]);paw(px,py);break;
      }
      case 'dancing':paw(4,14+beat*2);paw(23,15-beat*2);oval(hand,beat?8:19,26,6,2);break;
      case 'laugh':paw(17,18+beat);break;
      case 'tears':paw(9,18+beat);break;
      case 'huddle':case 'cold':
        poly(sea,[5,20,11,22,20,22,25,19,25,23,19,26,11,25,6,23]);line(cream,[7,21,13,24,19,24,23,22]);
        rect('#739298',20,24,4,5);paw(8,22);paw(17,22);break;
      case 'stamp':paw(4,21);paw(23,20);oval(ink,19,27-beat,6,2);break;
      case 'turn':paw(8,21);paw(15,21);line(deep,[10,23,17,22]);break;
      case 'hide':paw(8,18+beat);paw(18,18+beat);break;
      case 'startle':paw(3,16);paw(24,15);break;
      case 'ponder':paw(mouth-1,browY+6);break;
      case 'stretching':paw(3,12-beat);paw(24,11-beat);break;
      case 'yawn':paw(mouth+1,browY+6);break;
      case 'nod':case 'breathe':paw(11,23+beat);break;
      case 'watering':
        oval('#a78566',18,24,11,6);rect('#b5c7a8',17,21,10,7);rect('#87a38c',18,22,7,4);
        poly('#91b09a',[25,23,30,20,31,20,28,25,25,26]);line(deep,[18,23,15,22,15,20,19,20]);paw(14,21);
        rect('#a2c9c4',30,24+beat*2,1,2);break;
      case 'reading':
        poly('#967766',[7,20,14,20,17,22,24,19,26,20,25,27,18,29,15,27,8,26]);
        poly('#ecdfb9',[8,20,15,21,17,23,17,27,14,25,8,25]);poly('#fff0cb',[18,23,24,20,25,20,24,25,18,27]);
        line('#ae9c80',[10,22,14,23]);line('#ab987d',[20,23,23,22]);paw(6,23);paw(23,23);break;
      case 'cooking':rect('#8ba39b',10,21,11,7);rect('#e6d3ad',13,23,5,3);line(deep,[19,24,26,16-beat]);oval('#bf9973',24,13-beat,5,6);paw(18,22);break;
      case 'fishing':line(deep,[19,25,29,7,34,4]);line('#dddbc2',[34,4,36,25]);rect('#c99577',35,25,3,2);paw(18,23);break;
      case 'tea':{
        const lift=[0,2,4,1][k],cx=side?22:17,cy=22-lift;
        rect('#715d56',cx,cy+1,7,6);rect('#ae8870',cx+1,cy+1,6,5);
        rect('#c6a58a',cx+7,cy+1,3,4);rect('#715d56',cx+7,cy+2,2,1);
        rect('#f1dfbf',cx,cy,7,2);rect('#98735d',cx+1,cy,4);
        if(!lift&&!quiet){line('#ede6d2',[cx+2,cy-3,cx+3,cy-4,cx+3,cy-5]);}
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
