/* Outdoor pixel art. Draw at the final size in a cached scenery tile. The
   companion brush uses whole pixels, even on a fractional camera scale. */
(() => {
  'use strict';
  const round=Math.round;
  const blend=(a,b,t)=>'#'+[1,3,5].map(i=>round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  const timber='#835941',bark='#745444',grain='#a16e4e',sun='#da9b61',cream='#fff0c9',shade='#4c645741';
  // From the shade at the foot of the tree up to the sun on the left.
  const seasons={
    봄:['#607759','#849e61','#a4bb6d','#c3ce7b','#dee18c'],
    여름:['#496953','#658c58','#82ab5c','#abca69','#cddd7a'],
    가을:['#975840','#bc6a42','#dd8b4b','#f0ab56','#ffcf75'],
    겨울:['#55776a','#6d9480','#89ad8c','#afc691','#d1dba7']
  };
  // Settled snow: a lit tone, a cool shade for its lower rim. The argument 'snow' is 0 for none,
  // 1 for a clear winter day and 2 while it falls.
  const SN=['#f2f6f3','#c9d8df'],SN_EDGE='#9db5bf';
  // Snow on the top rows of a round mass, scanned like the oval brush so it follows the outline.
  function frost(p,x,y,w,h,snow,small){
    const {rect:r}=p,depth=Math.min(h-3,Math.max(2,Math.round(h*(small?.36:.3)))+(snow>1?2:0));
    for(let row=0;row<depth;row++){
      const dy=(row+.5)*2/h-1,radius=w*Math.sqrt(1-dy*dy)/2;
      const left=Math.ceil(x+w/2-radius-.5),right=Math.ceil(x+w/2+radius-.5);
      const a=left+(row?1:0),b=right-(row?1:0);
      if(b<=a)continue;
      if(row===depth-1){for(let k=a;k<b;k++)if((k*5+y)%7>1)r(SN[1],k,y+row);}
      else r(row?SN[0]:SN[1],a,y+row,b-a,1);
      // A darker cool pixel at both ends keeps the cap readable against settled snow on the ground.
      if(row&&b-a>3){r(SN_EDGE,a,y+row);r(SN_EDGE,b-1,y+row);}
    }
  }
  function foliage(variant,look){
    const p=seasons[variant]||seasons.봄;
    if(look==='young'||look==='b')return p.map(c=>blend(c,'#f3c267',look==='b' ? 0.11 : .21));
    return look==='c'||look==='flip'?p.map(c=>blend(c,'#41777a',.18)):p;
  }
  function tree(p,key,w,h,variant,look,snow=0){
    const {rect:r,oval:o,line:l}=p;
    const small=key==='bush',fir=key==='fir';
    const [rim,dark,mid,lit,tip]=foliage(variant,look);
    const cx=round(w*.51),root=h-4;
    o(shade,round(w*.12),h-7,round(w*.85),7);
    if(!small){
      const tw=round(w*(fir ? 0.15 : .205)),x=cx-Math.floor(tw/2);
      o('#695c4540',x-4,h-6,tw+9,5);
      for(let i=0;i<round(h*.48);i++){
        const flare=Math.max(0,4-i),a=x-flare,b=x+tw+flare;
        r(bark,a,root-i,b-a+1,1);
        r(grain,a+1,root-i,b-a-3,1);
        r(sun,a+1,root-i,round(tw*.26)+Math.min(1,flare),1);
      }
      if(!fir){
        const y=round(h*.70);
        l(timber,[cx,y+5,cx-2,y+1,cx-3,y-4]);
        l('#be8557',[cx+2,y+6,cx+2,y+9,cx+3,y+10]);
        l(bark,[cx+1,root-1,cx+3,root-3,cx+3,root-6]);
        r('#c48b5e',cx-4,root-4,2,2);
      }
    }
    if(fir){
      // Fir branches come down in tiers, the lower boughs curling up at the ends.
      for(let layer=2;layer>=0;layer--){
        const top=round(h*(.015+layer*.19)),span=round(h*.40);
        const radius=Math.floor((w-2)*(.29+layer*.10)),tops=[];
        for(let dx=-radius;dx<=radius;dx++){
          const u=Math.abs(dx)/radius,y=top+round((u**.78)*span*.78);
          tops.push([dx,y,u]);
          const base=top+span-round(u*span*.12)-Math.max(0,2-Math.abs(Math.abs(dx)-round(radius*.55)));
          r(rim,cx+dx,y,1,base-y+1);
          if(base-y<2)continue;
          r(dark,cx+dx,y+1,1,base-y-1);
          if(base-y<4)continue;
          const edge=base-2-(Math.abs(dx+layer)%5<2?1:0);
          r(dx<radius*.25?mid:dark,cx+dx,y+1,1,Math.max(1,edge-y));
          if(dx<=2)r(lit,cx+dx,y+1,1,Math.max(1,round((edge-y)*.48)));
          if(dx<0&&dx>-radius*.85&&dx%4!==0)r(tip,cx+dx,y+1);
        }
        // Snow rests on the upper edge of each tier and thins toward the drooping tips.
        if(snow)for(const [dx,y,u] of tops){
          // The drooping tips keep their dark outline, the rest gets a cool top pixel so the tier
          // does not melt into snow on the ground.
          if(u>=.7)continue;
          const d=3+(snow>1?1:0);
          r(SN_EDGE,cx+dx,y);r(SN[0],cx+dx,y+1,1,d);
          if((dx+layer*3)%3!==0)r(SN[1],cx+dx,y+d+1);
        }
      }
      r(snow?SN[0]:lit,cx,1,1,2);
      return;
    }
    const layers=small?
      [[.00,.36,.55,.53],[.44,.27,.55,.58],[.17,.04,.56,.66]]:
      [[.19,.21,.66,.51],[.01,.35,.39,.30],[.56,.31,.435,.36],[.13,.14,.38,.38],
       [.45,.12,.36,.37],[.295,.035,.34,.30],[.29,.36,.35,.28],[.72,.32,.21,.23],[.14,.43,.26,.23]];
    // Overlapping leafy masses. Only the silhouette gets a darker outline.
    for(const [i,[u,v,a,b]] of layers.entries()){
      const x=round((look==='flip'?1-u-a:u)*w),y=round(v*h),width=round(a*w),height=round(b*h);
      const cool=!small&&(i<3||i===7);
      o(i<3?rim:dark,x,y,width,height);
      o(cool?dark:mid,x+1,y+1,width-2,height-3);
      o(cool?mid:lit,x+1,y+2,round(width*.67),round(height*.53));
      o(cool?mid:lit,x+round(width*.32),y+1,round(width*.49),round(height*.6));
      o(cool?lit:tip,x+round(width*.22),y+2,round(width*.31),Math.max(2,round(height*.2)));
      if(small){if(snow)frost(p,x,y,width,height,snow,true);continue;}
      for(const [j,[a,b]] of [[.09,.48],[.26,.52],[.54,.47],[.61,.27],[.72,.66]].entries()){
        const xx=x+round(width*a),yy=y+round(height*b);
        const ink=j===3?mid:j===4?dark:cool?lit:tip;
        r(ink,xx,yy,2,1);r(ink,xx+2,yy-1,1,1);
      }
      if(snow)frost(p,x,y,width,height,snow,false);
    }
    if(small){
      for(const u of [.22,.48,.77])r(variant==='가을'?'#f8d887':'#fff0cf',round(u*w),round(h*(u===.48 ? 0.34 : .54)),2,1);
    }else if(variant==='봄'||variant==='가을'){
      for(const [u,v] of [[.25,.35],[.58,.18],[.71,.39],[.35,.54]]){
        const a=round(w*u),b=round(h*v);
        r(variant==='봄'?'#ea8c86':'#a2483a',a-1,b,3,2);r(variant==='봄'?'#fce0bd':'#f8894f',a,b-1,2,2);
      }
    }
    if(!small){
      // A tuft at one root, and two separate roots spreading into the grass.
      l(grain,[cx,root-4,cx-2,root,cx-6,root+1]);
      l(bark,[cx+4,root-4,cx+6,root-1,cx+10,root]);
      o(dark,cx-12,h-6,8,4);o(mid,cx-12,h-7,5,4);o(lit,cx-9,h-6,3,2);
      r(cream,cx-10,h-7,2,2);r('#fec987',cx-7,h-5,2,1);
    }
  }
  function bench(p,w,h,snow=0){
    const {rect:r,oval:o}=p;
    o(shade,0,h-6,w,6);
    for(const x of [3,w-6]){
      r(timber,x,4,3,h-6);r(sun,x,4,1,h-8);
    }
    for(const y of [3,8]){
      r(bark,2,y,w-4,5);r('#c88a57',3,y+1,w-6,3);r('#ecc188',3,y+1,w-6,1);
      r(grain,5,y+2);r(grain,w-6,y+2);
    }
    r(bark,1,13,w-2,4);r('#e5af70',2,13,w-4,2);r('#ffda95',2,13,w-4,1);
    r(timber,1,11,3,4);r(timber,w-4,11,3,4);
    r('#edc181',1,11,3,1);r('#edc181',w-4,11,3,1);
    if(snow){
      // A drift along the seat and the top rail, the arm rests keep a small cap.
      r(SN[0],2,12,w-4,2);r(SN[1],2,14,w-4,1);r(SN[0],2,2,w-4,2);r(SN[1],4,4,w-8,1);
      r(SN[0],1,10,3,1);r(SN[0],w-4,10,3,1);
    }
  }
  // Frames line up with the window and light apertures in village-light.
  function windowPane(p,x,y,w,h){
    const {rect:r}=p;
    r(timber,x-2,y-2,w+4,h+4);r('#ffe5a6',x-1,y-1,w+2,h+2);
    r('#87a6a0',x,y,w,h);r('#bed8c2',x,y,w,round(h*.43));
    r('#ffefd2',x+1,y+1,1,2);r('#ffefd2',x+2,y,1,2);
    r('#9d7049',x+round(w*.48),y,1,h);r(grain,x,y+round(h*.48),w,1);
    r('#a5714d',x-3,y+h+1,w+6,2);r('#efbd78',x-3,y+h+1,w+6,1);
  }
  function doorway(p,cx,bottom,w,h){
    const {rect:r,oval:o}=p,x=cx-(w>>1),top=bottom-h;
    for(const [i,c] of [bark,'#ffd997',timber,'#b77950'].entries()){
      o(c,x+i,top+i,w-i*2,w-i*2);r(c,x+i,top+(w>>1),w-i*2,h-(w>>1));
    }
    r('#986144',cx-1,top+5,1,h-5);r('#d8945d',x+3,top+6,1,h-6);
    o(timber,cx-3,top+3,6,6);o('#ffe3a4',cx-2,top+4,4,4);
    r(bark,x+w-5,bottom-5,3,3);r('#ffce65',x+w-5,bottom-5,2,2);
    r('#87583f',x-1,bottom,w+2,1);
  }
  function roof(p,w,h,c,snow=0){
    const {rect:r}=p,low=blend(c,'#5b3338',.43),lit=blend(c,'#ffefbd',.36),hi=blend(c,'#fff3c7',.6);
    const ridge=round(w*.26),end=round(w*.74),top=round(h*.13),eave=round(h*.51);
    const x=end-1;
    r(bark,x,2,7,top+6);r('#bf7856',x+1,2,5,top+5);
    r(bark,x-1,1,9,4);r('#f4be87',x,2,7,1);r('#e99a65',x+1,5,2,3);
    // Shingles follow the slope of the roof. A narrow, scalloped eave
    // casts one connected shadow across the front of the cottage.
    for(let y=top;y<=eave;y++){
      const t=(y-top)/(eave-top),a=round(ridge*(1-t)+1),b=w-1-a;
      const seam=round(end+(b-end)*.44);
      r(timber,a-1,y,b-a+3,1);
      r(y===top?low:y===top+1?hi:c,a,y,b-a+1,1);
      if(y>top+1){
        r(low,seam,y,b-seam+1,1);r(lit,a,y,Math.min(3,b-a),1);
        if((eave-y)%5===4)r(lit,a+2,y,seam-a-2,1);
        if((eave-y)%5===0)r(low,a,y+1,b-a+1,1);
        for(let i=a+4+(Math.floor(y/5)%2)*3;i<seam-2;i+=8){
          if((eave-y)%5===2)r(lit,i,y,3);
        }
      }
    }
    for(let i=1;i<w-2;i+=6){
      const len=Math.min(5,w-1-i);r(bark,i,eave+1,len,2);r(i<end?c:low,i,eave,len,2);
      r(i<end?lit:c,i,eave,len,1);
    }
    if(snow){
      // Snow along the ridge (the chimney stands above it) and in a drift along the eave.
      const rows=4+(snow>1?2:0);
      for(let y=top;y<top+rows;y++){
        const t=(y-top)/(eave-top),a=round(ridge*(1-t)+1),b=w-1-a;
        if(y===top+rows-1){for(let k=a;k<=b;k++)if((k*3+y)%5>0)r(SN[1],k,y);}
        else r(SN[0],a,y,b-a+1,1);
      }
      // A thin band of snow keeps to each rake edge of the upper roof.
      for(let y=top+rows;y<top+rows+(eave-top)*.4;y++){
        const t=(y-top)/(eave-top),a=round(ridge*(1-t)+1),b=w-1-a;
        r(SN[0],a,y,2,1);r(SN[0],b-1,y,2,1);
      }
      r(SN[0],x,1,7,1);
      for(let i=1;i<w-2;i+=6){
        const len=Math.min(5,w-1-i);
        if((i/6|0)%3===1)continue;
        r(SN[0],i,eave-1,len,2);r(SN[1],i,eave+1,len,1);
      }
    }
  }
  // The street, lights and doorway use these coordinates too. Only the shell
  // changes: a new roof must not move the threshold, or light a blank wall.
  function neighbour(p,w,h,spec,id,snow=0){
    const {rect:r,oval:o,line:l,poly:g}=p;
    const floor=round(h*.88),sill=round(h*.60),eave=sill-4;
    const wx=round(w*.23),ww=round(w*.21),wh=round(h*.17),dx=round(w*.62),mid=w>>1;
    const tile=spec.roof,edge=blend(tile,'#5b3433',.52),lit=blend(tile,'#fff2cb',.39),
      gleam=blend(tile,'#ffefbe',.78),linen=blend(tile,'#fff1ce',.81),shadow=blend(tile,edge,.39);
    const finish=spec.cap,deep='#674b42',leaf='#58774e',bud='#9db957';
    const sea=id==='bibi'||id==='dori',logs=id==='tori'||id==='podo';
    const creamWall=id==='jadu'||id==='miyu'||id==='sori'||id==='bami';
    const front=logs?'#e3a264':creamWall?'#fff1cf':sea?'#ecd2ac':linen;
    const apron=sea?edge:logs?'#a55f3d':grain;
    const x=round(w*.11),right=w-x-1;
    o(shade,1,floor-4,w-2,h-floor+4);
    r(timber,x,eave-3,right-x+1,floor-eave+5);
    r(front,x+1,eave,right-x-1,floor-eave);
    r(blend(front,finish,.34),right-4,eave,4,floor-eave);
    if(logs||sea||id==='dot'){
      const seam=blend(front,timber,.28),shine=blend(front,cream,.34);
      for(let y=eave+2;y<floor-2;y+=4){
        r(seam,x+1,y,right-x-1);
        r(shine,x+2,y+1,right-x-4);
        if(logs){
          o(bark,x-1,y-2,6,5);o(sun,x,y-2,4,4);r('#ffda9b',x+1,y-1,2);
          o(bark,right-3,y-2,5,5);o(grain,right-2,y-1,3,3);
        }
      }
    }else{
      for(const post of [x+1,right-2]){
        r(finish,post,eave,2,floor-eave);r(sun,post,eave,1,floor-eave);
      }
    }
    r(apron,x,eave,right-x+1,3);
    r(apron,x-1,floor-2,right-x+3,3);r(sea?lit:sun,x-1,floor-2,right-x+3);
    if(sea||id==='tori'||id==='sori'){
      const cx=wx+(ww>>1),cy=sill+(wh>>1),s=ww+4;
      o(deep,cx-(s>>1)-1,cy-(s>>1)-1,s+2,s+2);
      o('#ffdb94',cx-(s>>1),cy-(s>>1),s,s);
      o(finish,cx-(s>>1)+1,cy-(s>>1)+1,s-2,s-2);
      // Outset port frame, square casement within it. At dusk the light layer
      // illuminates these panes, keeping both the rim and sash in the shadow.
      r('#7ca7ab',wx,sill,ww,wh);r('#c6e3db',wx,sill,ww,3);
      l(cream,[wx+1,cy,wx+4,sill]);
      r(grain,cx,sill,1,wh);r(grain,wx,cy,ww);
    }else windowPane(p,wx,sill,ww,wh);
    if(creamWall||sea||id==='dot'){
      const y=eave+2,b=dx-5;
      r(deep,b-1,y-1,13,floor-y+2);r('#efbd7c',b,y,11,floor-y);
      r(edge,b+1,y+1,9,floor-y-2);r(tile,b+2,y+2,7,floor-y-3);
      r(lit,b+2,y+2,1,floor-y-3);r(gleam,b+3,y+3,5,4);r(finish,dx,y+3,1,4);
      r(deep,dx+2,floor-5,3,3);r('#ffc55c',dx+2,floor-5,2,2);
      r('#fcc486',b-2,floor-1,15);r(timber,b-2,floor,15);
    }else doorway(p,dx,floor-1,round(w*.26)|1,round(h*.35));

    // One-pixel outer rim, an upper-left light plane and a continuous shadow
    // under the eaves. The rise is defined by each resident's roofline.
    function cap(start,end,top,bottom,style='tile'){
      for(let a=start;a<=end;a++){
        const y=round(top(a)),b=typeof bottom==='number'?bottom:round(bottom(a));
        r(edge,a,y,1,b-y+2);
        if(a===start||a===end||b-y<2)continue;
        const rightSide=a>mid+7;
        r(rightSide?shadow:tile,a,y+1,1,b-y-1);
        r(rightSide?tile:lit,a,y+1,1,Math.min(b-y-1,3));
        if(!rightSide)r(gleam,a,y+1);
        if(style==='tile'){
          for(let row=b-4;row>y+3;row-=4){
            if((a+(row%8))%7<5)r(rightSide?tile:lit,a,row);
          }
        }
        if(snow&&b-y>5){
          // The cap sits on the roofline; a few flakes catch on the eave. Glass keeps only a thin film.
          const d=style==='glass'?1:2+(snow>1?1:0);
          r(SN[0],a,y+1,1,d);
          if(style!=='glass'&&(a*5)%7>1)r(SN[1],a,y+1+d);
          if(style!=='glass'&&(a*3)%7<3)r(SN[0],a,b-1);
        }
      }
    }
    function roundTop(extra=0){
      return a=>eave-2-(eave-extra-2)*Math.sqrt(Math.max(0,1-((a-mid)/(mid-1))**2));
    }
    function pot(a,b){
      r(timber,a-3,b-3,6,4);r('#de8350',a-2,b-2,4,3);
      r('#ffb474',a-4,b-4,8,2);
      o(leaf,a-5,b-8,5,5);o('#739644',a,b-10,5,7);o(bud,a-2,b-7,5,4);
    }
    function bottle(a,b,col){
      r(finish,a-1,b-8,3,4);r(col,a,b-7,1,4);
      r(finish,a-2,b-5,5,6);r(col,a-1,b-5,3,5);
      r(cream,a-1,b-4,1,2);r('#fab474',a-1,b-9,3,1);
    }
    function flower(a,b,c){
      o(leaf,a-4,b-1,9,4);r(c,a-3,b-1,7,3);r(c,a-1,b-3,3,7);
      r('#f9bb50',a-1,b-1,3,3);r('#fff4ad',a-1,b-1,2);
    }
    switch(id){
      case 'mugi': { // A glass basil house with sprung copper ribs.
        cap(1,w-1,roundTop(5),eave,'glass');
        const pane=roundTop(7);
        for(let a=4;a<w-4;a++){
          const y=round(pane(a))+1;
          if(y>=eave-2)continue;
          r(a>mid+6?'#82aca1':'#add2be',a,y,1,eave-y-2);
          r(a>mid+6?'#acccbc':'#d9eed3',a,y,1,2);
        }
        for(const a of [11,19,27,35])l('#e9f3d5',[a-2,16,a+1,13]);
        for(const a of [7,15,mid,31,39]){
          const y=round(pane(a));
          l('#648569',[mid+round((a-mid)*.76),y-2,a,eave-1]);
        }
        r('#689074',4,eave-6,w-7);r('#e1e6b0',4,eave-5,w-7);
        for(const [a,y] of [[12,19],[18,17],[27,18],[34,19]]){
          r(leaf,a,y,1,eave-y);o(leaf,a-4,y,5,3);o(bud,a,y-1,4,4);
        }
        r(finish,2,eave-1,w-3,2);r(lit,2,eave-1,w-3);
        l(leaf,[mid,6,mid,3,mid-2,3]);o(leaf,mid-7,1,7,4);o('#87ab4f',mid-6,1,5,2);
        o(leaf,mid,0,6,4);o('#a6c666',mid,0,5,3);
        pot(5,floor+1);
        r(timber,8,floor+1,6,4);r('#e89b66',9,floor+1,4,3);
        o(leaf,6,floor-2,6,4);o(bud,11,floor-3,5,5);
        break;
      }
      case 'dot': { // Sloped zinc roof draining into a rain collector.
        cap(0,w-1,a=>a<12?16-a:4+(a-12)*.34,eave,'metal');
        for(const a of [9,16,23,30]){
          const top=a<12?9:6+round((a-12)*.34);
          l(lit,[a,top,a-3,eave-2]);l(edge,[a+1,top,a-2,eave-2]);
        }
        r(finish,1,eave-2,w-1,4);r('#a0c7cf',1,eave-1,w-2,1);
        l(edge,[w-2,eave,w-2,eave+4,right+1,floor-7]);
        r('#8aaca9',right+1,eave+6,1,6);
        o(timber,w-8,floor-13,8,9);o('#88afa9',w-7,floor-12,6,7);
        r(cream,w-6,floor-11,1,3);r('#566e85',w-7,floor-14,6,2);
        r(cream,w-5,floor-11,2);r('#568e93',w-7,floor-8,6,2);
        r(timber,5,eave,1,5);bottle(5,eave+12,'#a2d8dd');
        l('#d4ded4',[10,8,8,11,8,13,10,14,12,13,12,11,10,8]);r('#92d6dd',9,11,3,2);r(cream,9,11);
        bottle(2,floor+2,'#80c7cc');bottle(7,floor+3,'#f1b877');
        break;
      }
      case 'bami': { // Two folded peaks, a sealed envelope in the dormer.
        cap(1,w-1,a=>Math.min(2+Math.abs(a-16)*1.15,6+Math.abs(a-32)*1.24),eave);
        g('#f6ce9a',[3,eave,16,5,29,eave]);
        l(cream,[3,eave+1,16,5,29,eave+1]);l(timber,[2,eave+1,16,4,30,eave+1]);
        r(grain,10,11,13,10);r(cream,11,12,11,8);l('#ce865a',[11,13,16,17,21,13]);r('#bf5250',15,16,3,3);
        r(timber,4,floor-6,2,9);r(edge,0,floor-9,10,8);r('#cd6256',1,floor-8,8,6);
        r('#ffad7f',1,floor-8,8);r(deep,2,floor-6,6);r(cream,4,floor-6,4,2);
        r('#974344',8,floor-14,1,7);r('#d64e41',6,floor-15,3,3);
        break;
      }
      case 'podo': { // A mansard reading room with a scarf over the rail.
        cap(1,w-1,a=>Math.max(3,4+(Math.abs(a-mid)-11)*1.57),eave);
        r(edge,11,2,25,4);r(lit,12,3,23);
        r(grain,9,8,25,13);r(deep,10,9,23,11);
        let x=11;
        for(const [j,c] of ['#e4b970','#709084','#c98374','#caaaa0','#8d9d70','#bb8a62','#d19077'].entries()){
          const y=10+j%3;
          r(c,x,y,2,20-y);r(cream,x,y+2,2);x+=3;
        }
        r(timber,6,eave-1,32,3);r('#efbe89',6,eave-1,32);
        r(finish,30,16,6,13);r('#b78597',31,16,4,13);r('#d49c92',31,16,1,13);
        r('#b78597',30,29,2,2);r('#b78597',33,29,2,2);
        for(const y of [18,23,27])r(linen,31,y,4);
        r(timber,1,floor-1,9,3);
        for(const [a,c] of [[2,'#b86e69'],[5,tile],[8,'#789582']]){
          r(c,a,floor-9,3,8);r(cream,a,floor-8,2);
        }
        break;
      }
      case 'nabi': { // Bread oven, brick chimney and a short canvas stall.
        r(bark,32,2,10,17);r('#ce7750',33,3,8,15);r(timber,31,1,12,4);
        r('#ffa874',32,2,10,2);r('#ec9965',34,6,4);r('#efac79',37,8,3);
        cap(0,w-1,a=>Math.max(7,6+(Math.abs(a-21)-9)*.9),eave);
        o(timber,10,4,18,15);o('#ffda90',11,5,16,13);o('#f4ad65',13,8,13,9);
        o('#a95a39',15,11,8,5);
        for(const [a,b] of [[13,9],[17,7],[21,7],[24,10]])o('#a95a39',a,b,3,3);
        r(timber,1,eave-3,25,6);
        for(let i=0;i<6;i++){
          const a=1+i*4;
          r(i%2?cream:'#d76850',a,eave-3,4,5);r(i%2?'#f6c685':'#984932',a,eave+2,4);
          r(i%2?'#e6b06d':'#ba4e32',a+1,eave+3,2);
        }
        r(deep,2,floor-2,22,6);r(sun,2,floor-1,22,4);r(cream,2,floor-2,22);
        for(const a of [4,12,19])r(grain,a,floor,1,3);
        for(const [a,b] of [[3,5],[9,7],[17,6]]){
          o('#a95637',a,floor-5,b,5);o('#e99847',a+1,floor-5,b-1,4);
          l('#ffe097',[a+1,floor-3,a+3,floor-5]);
        }
        break;
      }
      case 'tori': { // The whole roof is the cup of an acorn.
        l(bark,[mid-1,7,mid+1,2,mid+4,1]);
        l(timber,[mid,8,mid+2,3,mid+5,2]);l(sun,[mid-2,7,mid,2,mid+3,1]);
        cap(0,w-1,roundTop(5),eave,'acorn');
        for(let row=0;row<3;row++){
          const y=eave-10+4*row;
          for(let a=6-2*row;a<w-5+2*row;a+=6){
            l(lit,[a-2,y,a,y+2,a+2,y]);r(gleam,a-1,y,2);
          }
        }
        r(deep,0,eave-1,w,4);r('#b57842',1,eave-1,w-2,2);r('#e0a461',1,eave-1,w-3);
        o('#8a512e',0,floor-7,9,9);o('#d28445',1,floor-6,7,7);
        o('#ffbc69',3,floor-5,2,3);r(bark,0,floor-7,9,3);r(bark,3,floor-9,3,2);r(grain,1,floor-7,7);
        break;
      }
      case 'nunu': { // A folded quilt forms a scalloped cloud roof.
        cap(2,w-2,roundTop(7),eave,'puff');
        const puffs=[[1,10,17,13],[10,2,22,20],[25,6,15,17],[33,12,12,12]];
        for(const k of [0,1])for(const [a,b,u,v] of puffs)o(k?'#d3cce0':edge,a+k,b+k,u-k*2,v-k*2);
        for(const [a,b,u,v] of puffs)o('#ede6ec',a+2,b+1,u-5,v-6);
        o('#fff6da',14,4,12,5);o('#fff6da',4,12,8,4);
        for(let a=3;a<41;a+=8){
          o(edge,a-1,eave-3,10,7);o(tile,a,eave-3,8,6);o('#c3bbdc',a,eave-4,8,5);
        }
        r('#bcb6d3',4,eave-2,w-8,3);r('#d3cce0',14,eave-4,w-22,2);
        o(tile,1,floor-3,14,6);o(lit,2,floor-4,12,6);
        o(edge,0,floor-8,12,7);o('#e3dded',1,floor-8,10,6);r('#fffafa',3,floor-7,6);r(tile,6,floor-5,2);
        break;
      }
      case 'sori': { // A seaside tea room under a shell with five flutes.
        const ridges=[[2,10,12,14],[7,4,13,18],[15,1,14,21],[24,4,13,18],[31,10,11,13]];
        for(const [a,b,u,v] of ridges){
          o(edge,a,b,u,v);o(tile,a+1,b+1,u-2,v-2);o(lit,a+1,b+1,u-4,v-5);
          o('#ffe5b3',a+2,b+2,4,4);
        }
        g('#efa08b',[3,eave,7,12,22,8,w-7,12,w-3,eave]);
        // Snow rests on the crown of each flute of the shell.
        if(snow)for(const [a,b,u] of ridges){
          const k=Math.round(u*.28);r(SN[0],a+k,b,u-2*k,2+(snow>1?1:0));r(SN[1],a+k+1,b+2+(snow>1?1:0),u-2*k-2,1);
        }
        for(const a of [7,13,22,31,37]){
          const y=a===22?4:a===7||a===37?13:8;
          l(gleam,[a,y,mid+round((a-mid)*.41),eave]);l('#d88974',[a+1,y+2,mid+round((a-mid)*.41)+1,eave]);
        }
        r(edge,1,eave-1,w-2,4);r('#f7ce9e',2,eave-1,w-4,2);
        o(grain,18,eave-5,9,9);o('#ffedde',19,eave-4,7,7);o('#ffffff',20,eave-3,3,3);
        r(grain,1,floor-1,12,4);r('#f5b780',1,floor-1,12);
        o(edge,1,floor-8,9,7);o(cream,2,floor-7,7,5);r(edge,0,floor-8,3,3);r(cream,1,floor-7,1,2);
        r(edge,4,floor-9,5,2);r('#ef9b76',5,floor-10,2,2);
        r(cream,9,floor-6,3,4);r('#954f36',9,floor-5,2,2);r('#eeb588',5,floor-5,2,2);
        break;
      }
      case 'dori': { // Two folded sails and the handkerchief left to dry.
        r(bark,23,0,2,eave);r(sun,23,1,1,eave);
        g('#e35d50',[25,1,36,3,25,6]);r('#ffa886',25,2,4);
        g(edge,[1,eave,22,2,22,eave,25,eave,25,6,w-1,eave]);
        g('#fdf2cd',[4,eave-1,21,5,21,eave-1]);
        g('#b6cfc7',[26,eave-1,26,8,w-3,eave-1]);
        g('#e2cb9a',[4,eave-1,16,eave-1,21,5]);
        g('#fdf5d4',[26,9,32,eave-1,w-4,eave-1]);
        l(edge,[1,eave,22,2,22,eave]);l(edge,[25,eave,25,6,w-1,eave]);
        r(edge,1,eave-1,w-2,5);r('#7dbbc0',2,eave-1,w-4,3);r(cream,3,eave,w-6);
        l(timber,[1,eave-4,1,floor,7,floor]);r(sun,2,eave-4,1,floor-eave+3);
        l(grain,[2,eave-2,15,eave-1]);
        r('#4c7b94',2,eave-2,8,13);r('#84b8cf',2,eave-2,7,12);r(cream,2,eave+7,7,1);
        r('#bce0da',4,eave,2,7);r('#e7a063',5,eave-3,2,3);r('#e7a063',9,eave-3,2,3);
        break;
      }
      case 'bibi': { // A wheelhouse with sea-glass clerestory windows.
        r(edge,8,7,w-15,eave-7);r('#f5daab',9,8,w-17,13);
        r(edge,9,1,8,9);r('#e17c60',10,2,6,8);r(cream,10,4,6,2);
        r(finish,8,1,10,2);r(gleam,9,1,8);
        for(const a of [11,19,27]){
          r(finish,a-1,9,7,8);r('#7cbabb',a,10,5,6);r('#aee2d0',a,10,5,3);
          l('#f5f7cf',[a,14,a+3,11]);
        }
        for(const [a,b,u] of [[6,6,w-11],[1,eave-3,w-2]]){
          r(edge,a,b,u,5);r(tile,a+1,b+1,u-2,3);r(gleam,a+1,b+1,u-2);
          if(snow){r(SN[0],a+1,b-1,u-2,2);r(SN[1],a+2,b+1,u-4,1);}
        }
        r('#649882',4,eave+2,w-8,1);
        r('#e4ad70',5,eave+3,w-10,1);
        for(const a of [2,7,w-4]){
          r('#876745',a,floor-13,3,15);r('#bf9a62',a,floor-13,1,14);r('#f8e1aa',a,floor-10,3,2);
        }
        bottle(3,floor+1,'#70c99a');bottle(8,floor+4,'#72c5bf');
        break;
      }
      case 'miyu': { // Moonlit turret and ribboned oval mirror.
        cap(1,w-1,a=>8+Math.min(Math.abs(a-18)*1.05,10),eave);
        cap(15,w-4,a=>Math.min(eave-1,Math.max(8,3+Math.abs(a-26)*1.55)),eave,'silk');
        // The moon is drawn with open sky in its crescent.
        for(let j=0;j<9;j++){
          const outer=round(Math.sqrt(21-(j-4)**2)),inner=round(Math.sqrt(Math.max(0,16-(j-3)**2)));
          r('#ffdb8c',26-outer,j,Math.max(1,outer-inner+2));
        }
        r('#fff7bb',22,4,1,2);l(gleam,[24,12,19,18]);l(lit,[28,12,32,18]);
        r(edge,22,8,8,1);r('#efbb7a',24,9,4,1);
        o(finish,7,7,13,16);o('#e9bd8d',8,8,11,14);
        o('#867598',9,9,9,12);o('#deccdc',10,10,7,9);
        l(cream,[11,15,14,11]);r(cream,15,11,1,2);
        for(const a of [7,14]){o('#7b4762',a,17,6,6);o('#e29bc0',a+1,17,5,5);}
        r('#f8d887',12,18,3,4);
        pot(5,floor);flower(5,floor-9,cream);
        break;
      }
      case 'jadu': { // A flower crown woven around a trellised arch.
        cap(1,w-1,roundTop(5),eave,'garden');
        for(let i=0;i<2;i++){
          const arch=roundTop(6+i*5);
          for(let a=5;a<w-4;a++){
            const y=round(arch(a));
            r(i?leaf:'#628258',a,y,1,4);r('#a5b568',a,y);
          }
        }
        for(const [a,b,c] of [[5,15,cream],[10,10,'#ffbcad'],[17,6,cream],[23,5,'#eb8190'],[30,7,'#ffcab6'],[36,13,cream]]){
          flower(a,b,c);
        }
        l(leaf,[3,floor,3,eave+4,6,14]);l(leaf,[w-4,floor,w-4,eave+4,w-7,14]);
        for(const a of [4,w-6]){
          for(const b of [eave-2,eave+7,floor-3]){
            o('#689552',a-2,b,6,4);o('#93b560',a-1,b,4,2);
          }
          flower(a,eave+4,'#ffadac');flower(a+1,floor-4,cream);
        }
        break;
      }
    }
  }
  function building(p,key,w,h,spec,look,snow=0){
    if(key==='cottage'&&spec&&look!=='mine')return neighbour(p,w,h,spec,look,snow);
    const {rect:r,oval:o}=p,cafe=key==='teashop',house=key==='cottage';
    const eave=round(h*.51),floor=round(h*.88),left=round(w*.1),width=w-2*left;
    const tile=spec?.roof||(cafe?'#bd6d51':'#9c7455');
    const accent=spec?.box||'#e69273';
    o(shade,2,floor-4,w-3,h-floor+3);
    r(timber,left,eave-1,width,floor-eave+3);r('#ffe1ac',left+1,eave,width-2,floor-eave);
    r('#e1ad76',w-left-4,eave,3,floor-eave);r('#f3c88c',left+1,eave,width-2,5);
    r(grain,left+1,eave+1,2,floor-eave-1);r(grain,w-left-3,eave+1,2,floor-eave-1);
    r(grain,left,eave,width,3);r('#c78458',left,floor-2,width,2);
    roof(p,w,h,tile,snow);
    if(!house&&!cafe){
      r(grain,left+3,eave+3,round(w*.3),floor-eave-2);
      r(bark,left+4,eave+3,1,floor-eave-2);
      r(timber,round(w*.55),eave+3,6,4);r('#ffda94',round(w*.55)+1,eave+4,4,2);
      return;
    }
    const wx=round(w*(cafe ? 0.38 : .23)),wy=round(h*(cafe ? 0.50 : .60)),
      ww=round(w*(cafe ? 0.25 : .21)),wh=round(h*(cafe ? 0.20 : .17));
    const dx=round(w*(cafe ? 0.82 : look==='mine' ? 0.626 : .62));
    doorway(p,dx,floor-1,cafe?15:round(w*.26)|1,round(h*.35));
    windowPane(p,wx,wy,ww,wh);
    if(cafe){
      windowPane(p,14,wy,14,wh);
      const sage='#779984',top=wy-5;
      for(let x=9;x<65;x++){
        const n=(x-9)%8;
        r(bark,x,top,1,8);r(n<4?sage:cream,x,top+1,1,6);
        r(n<4?'#aace99':'#fffbdd',x,top+1,1,2);
        if(n%4>0)r(n<4?'#588776':'#f3cf92',x,top+6,1,2);
      }
      r(bark,9,floor-8,55,5);r('#f5c184',10,floor-8,53,2);
      for(const x of [16,28,55]){r('#ac684c',x,floor-11,5,3);o('#79975f',x-1,floor-14,7,4);}
      o(cream,21,43,7,5);r('#bc7745',23,43,4,1);r(cream,27,44,2,2);
      // A teacup sign hangs beside the door, a matching saucer above the hatch.
      r(timber,w-9,29,9,2);r(grain,w-5,31,1,4);r(timber,w-12,34,12,10);r('#5c7967',w-11,35,10,8);
      r(cream,w-10,37,6,3);r(cream,w-9,40,4,1);r(cream,w-4,37,2,2);
      o('#99583e',36,11,17,15);o('#ffd796',37,11,15,13);o('#76907c',38,12,13,11);
      r(cream,41,16,6,4);r(cream,40,20,8,1);r(cream,47,16,2,3);r(cream,43,14,1,1);
      return;
    }
    const cx=round(w*.39),cy=round(h*.30);
    o(timber,cx-5,cy-4,10,10);o(cream,cx-4,cy-3,8,8);o('#889f92',cx-3,cy-2,6,6);
    r(cream,cx-1,cy-2,1,6);r(cream,cx-3,cy,6,1);
    r(grain,wx-2,wy+wh+2,ww+4,3);
    const blooms=spec?.awning||['#f1a472',cream];
    for(let i=0;i<ww+2;i+=3){
      r('#708958',wx-1+i,wy+wh+1,3,2);r(i%2?accent:blooms[1],wx-1+i,wy+wh,2,2);
    }
  }
  function cart({rect:r,oval:o},w,h,look,snow=0){
    const rose=look==='rose',stripe=rose?'#ca7467':'#67957d',edge=rose?'#9a5c4b':'#517364';
    o(shade,2,h-7,w-3,7);
    r(bark,4,11,3,25);r(bark,35,11,3,25);r(sun,4,11,1,22);r(sun,35,11,1,22);
    for(let i=0;i<2;i++){
      const x=i?32:10;
      o(bark,x-5,29,11,11);o('#edba7e',x-4,30,9,9);o('#895c42',x-2,32,5,5);r(cream,x,34);
    }
    r(timber,4,22,34,10);r(sun,5,23,32,7);r(grain,5,26,32);
    r(timber,1,20,40,3);r('#f1bf77',2,20,38,1);
    for(let x=2;x<41;x++){
      const y=Math.max(1,5-Math.min(x-2,40-x)),creamBand=Math.floor(x/5)%2===0;
      r(creamBand?'#cd9b6a':edge,x,y,1,14-y);r(creamBand?cream:stripe,x,y+1,1,11-y);
      if(x%5!==0)r(creamBand?'#fff4d6':stripe,x,12,1,2);
    }
    for(let i=0;i<3;i++){
      const x=10+9*i;
      if(rose){
        r('#739155',x,16,4,4);o(['#e7a86b','#ed8272',cream][i],x-1,14,6,4);
      }else{
        o(i===1?'#a76440':'#cfa071',x-2,16,8,4);o(i===1?'#f3ae64':cream,x-2,15,7,4);r('#cd8f51',x,16,2);
      }
    }
    r('#996748',15,23,12,7);r(cream,16,24,10,5);o(stripe,19,25,4,3);
    if(snow){
      for(let x=2;x<41;x++){
        const y=Math.max(1,5-Math.min(x-2,40-x));
        r(SN[0],x,y,1,2);if((x*3)%5>0)r(SN[1],x,y+2);
      }
    }
  }
  function table({rect:r,oval:o},w,h){
    o(shade,0,h-5,w,5);
    for(const x of [4,w-7]){r(timber,x,8,3,h-10);r(sun,x,9,1,h-12);}
    o(timber,0,3,w,12);o('#d99258',0,2,w,11);o('#ffd08b',1,1,w-2,10);
    r('#fff3cc',w/2-6|0,2,12,10);r('#d28661',w/2-4|0,2,2,10);
    for(const x of [6,w-11]){
      o('#b7714d',x-1,5,8,3);r(cream,x,2,5,4);r(cream,x+5,3,1,2);r('#985b39',x+1,2,3,1);
    }
  }
  function draw(ctx,key,x,y,w,h,variant,look,spec,snowing){
    if(!['oak','fir','bush','bench','cottage','teashop','shed','cart'].includes(key)&&!(key==='table'&&w<=31&&h<=20))return false;
    ctx.save();ctx.translate(x,y);const p=KkuljamCompanions.pixelBrush(ctx);
    // Settled snow shows on every clear winter day; a thicker cover while it falls.
    const snow=variant==='겨울'?(snowing?2:1):0;
    if(key==='bench')bench(p,w,h,snow);
    else if(key==='cart')cart(p,w,h,look,snow);
    else if(key==='table')table(p,w,h);
    else if(key==='cottage'||key==='teashop'||key==='shed')building(p,key,w,h,spec,look,snow);
    else tree(p,key,w,h,variant,look,snow);
    ctx.restore();return true;
  }
  window.KkulGrove=Object.freeze({draw});
})();
