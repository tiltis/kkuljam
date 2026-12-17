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
      // Moods that had no face mark of their own: glints for joy, soft bags under the eyes for tiredness.
      case 'excited':brow(-1);if(!side){rect('#fffbe8',l-1,browY-1);rect('#fffbe8',r+1,browY-1);}break;
      case 'happy':case 'amused':if(!side){rect('#fffbe8',l-1,browY-1);rect('#fffbe8',r+1,browY-1);}break;
      case 'sad':brow(-1);rect('#9ab9c0',eye,browY+3,2,3+beat);rect('#cfdddd',eye,browY+4);break;
      case 'blue':case 'tired':brow(-1);if(!side){rect('#b9a4b4',l-1,browY+2,2);rect('#b9a4b4',r-1,browY+2,2);}break;
      case 'sleepy':if(!side){rect('#b9a4b4',l-1,browY+2,2);rect('#b9a4b4',r-1,browY+2,2);}break;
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
  /* Small floating marks beside a head, one per personality, shown now and then while the resident is idle.
     Every mark is whole pixels in six-digit colours; the caller decides when none may show (a bubble, a tap mark, a conversation). */
  const feels={mugi:'spark',bami:'heart',nabi:'tilde',dori:'note',tori:'spark',nunu:'z',bibi:'anger',dot:'sweat',podo:'dots',sori:'tilde',miyu:'note',jadu:'heart'};
  // Some feelings come less often than others: bibi flares now and then, not all day.
  const rarity={bibi:3,bami:2,dot:2};
  const byMood={sleepy:'z',tired:'z',sad:'sweat',blue:'sweat',angry:'anger',sulky:'anger'};
  function moment(id,tick,index,emotion){
    if(!(tick>0)||!feels[id])return null;
    const period=84+(index%3)*8,t=tick+index*29,age=t%period;
    if(age>=20||Math.floor(t/period)%(rarity[id]||1))return null;
    let kind=byMood[emotion]||feels[id];
    // Miyu keeps to a quiet note: a sulk or a z would read as a huff, which she never does.
    if(id==='miyu'&&kind==='anger')kind='note';
    return {kind,age};
  }
  const marks={
    heart:{w:5,h:5,draw:(r,x,y)=>{r('#dd6f7f',x+1,y,1);r('#dd6f7f',x+3,y);r('#dd6f7f',x,y+1,5,2);r('#dd6f7f',x+1,y+3,3);r('#dd6f7f',x+2,y+4);r('#f8c7cc',x+1,y+1);}},
    note:{w:6,h:7,draw:(r,x,y)=>{
      const c='#4f628c';
      r(c,x+3,y,1,6);r(c,x+4,y,1);r(c,x+5,y+1,1,2);
      r(c,x,y+5,4,2);r('#7f93bd',x+1,y+5);
    }},
    z:{w:9,h:11,draw:(r,x,y,age)=>{
      // Two rows taller than a note's head so it cannot be taken for one.
      const zed=(zx,zy,n)=>{
        r('#5f75a6',zx,zy,n);r('#5f75a6',zx,zy+n-1,n);
        for(let i=1;i<n-1;i++)r('#5f75a6',zx+n-1-i,zy+i);
      };
      zed(x,y+5,5);if(age>=6)zed(x+3,y,6);
    }},
    sweat:{w:3,h:5,draw:(r,x,y)=>{r('#6fb0cc',x+1,y,1,2);r('#6fb0cc',x,y+2,3,2);r('#6fb0cc',x+1,y+4);r('#e3f3f8',x+1,y+2);}},
    // Four short strokes that meet in a bold centre: a pop mark, not a target.
    anger:{w:6,h:6,draw:(r,x,y)=>{
      const red='#d8584c';
      for(const [dx,dy] of [[0,0],[5,0],[1,1],[4,1],[2,2],[3,2],[2,3],[3,3],[1,4],[4,4],[0,5],[5,5]])r(red,x+dx,y+dy);
      r('#f0a79c',x+2,y+2);
    }},
    tilde:{w:5,h:3,draw:(r,x,y,age)=>{const s=Math.floor(age/3)%2;for(const [dx,dy] of [[0,1],[1,0],[2,1],[3,2],[4,1]])r('#8a86b0',x+dx,y+((dy+s)%3));}},
    spark:{w:5,h:5,draw:(r,x,y,age)=>{r('#e9b93d',x+2,y,1,5);r('#e9b93d',x,y+2,5);r('#fff7cf',x+2,y+2);if(age%6>2){r('#fff7cf',x+1,y+1);r('#fff7cf',x+3,y+3);}}},
    dots:{w:8,h:2,draw:(r,x,y,age)=>{const n=1+Math.floor(age/5)%3;for(let i=0;i<n;i++)r('#6f6682',x+i*3,y,2,2);}}
  };
  // Right edge of each resident's head (front view, then facing right) and its top row, measured from the drawn sprites.
  const edge={mugi:[27,28],bami:[30,28],nabi:[27,30],dori:[28,30],tori:[29,29],nunu:[29,29],bibi:[31,29],dot:[31,31],podo:[27,29],sori:[32,32],miyu:[29,30],jadu:[32,28],player:[27,28]};
  const crown={mugi:0,bami:0,nabi:3,dori:3,tori:1,nunu:4,bibi:3,dot:2,podo:3,sori:4,miyu:2,jadu:0,player:0};
  function emote(ctx,{id,x,y,kind,age=0,facing,faceDrop=0}){
    const mark=marks[kind];
    if(!mark)return;
    // The last frames blink out; the mark drifts up a pixel at a time, from the corner above the head.
    if(age>=16&&age%2)return;
    const side=facing==='right'||facing==='left',mirror=facing==='left';
    const ox=(edge[id]||edge.player)[side?1:0]-mark.w-1,oy=(crown[id]??0)+faceDrop-mark.h-Math.floor(age/5);
    ctx.save();ctx.translate(Math.round(x)-16,Math.round(y)-30);
    const {rect}=KkuljamCompanions.pixelBrush(ctx);
    mark.draw(rect,mirror?32-ox-mark.w:ox,oy,age);
    ctx.restore();
  }
  // A cold-day breath: a pale puff past the muzzle that grows a little and thins away.
  function breath(ctx,{id,x,y,t,facing,faceDrop=0}){
    const age=t%26;
    if(!(t>0)||age>9)return;
    const [,r,eyeY]=faces[id]||faces.player,[,ey]=profile[id]||profile.player;
    const side=facing==='right'||facing==='left',mirror=facing==='left';
    const my=(side?ey:eyeY)+6+faceDrop,step=Math.floor(age/3),start=(edge[id]||edge.player)[side?1:0];
    ctx.save();ctx.translate(Math.round(x)-16,Math.round(y)-30);
    const {rect}=KkuljamCompanions.pixelBrush(ctx);
    const put=(color,dx,dy,w=1)=>rect(color,mirror?32-start-dx-w:start+dx,my+dy,w,1);
    const lit='#fbfdfb',shade='#8fa6b4';
    // The puff is drawn twice: a cool outline above, below and past the end (never over the face), then the white on top, so it still shows on snow.
    const shapes=step===0?[[0,0,2]]:step===1?[[0,-1,3],[0,0,3]]:step===2?[[1,-2,3],[0,-1,4],[0,0,3]]:[[3,-2,1],[4,-3,1],[2,-1,2]];
    for(const [dx,dy,w] of shapes){put(shade,dx+w,dy);put(shade,dx,dy-1,w);put(shade,dx,dy+1,w);}
    for(const [dx,dy,w] of shapes)put(lit,dx,dy,w);
    ctx.restore();
  }
  window.KkulVillageExpression=Object.freeze({pose,paint,moment,emote,breath});
})();
