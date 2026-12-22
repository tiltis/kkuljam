/* Shared artwork for the live village, printed photos and the porch. All placements
   are in world pixels. Backgrounds are assembled only when the renderer's cache changes. */
(() => {
  'use strict';
  const outdoor = ['square','garden','forest','cafe','shore','lake','hill'];
  const seasons = ['봄','여름','가을','겨울'];
  const outdoors = ['cottage','teashop','oak','fir','cart','glasshouse','bridge','shed','bench','mail','bush','stone'];
  const indoors = ['window','books','oven','bed','wardrobe','sink','chair','table','rug','light','tray','fern'];
  // Atlas rows 0 to 5 contain the canonical props, followed by seasons and textiles.
  // bake_atlas.py downsamples the art before upload and preserves its alpha mask.
  const leaves=['cottage','oak','fir','bush'],textiles=['chair','rug','light','bed'];
  const textileTones=['sage','clay','lake','plum','berry','sky'];
  const land=new Image(),outside=new Image(),inside=outside;
  let revision=0;
  function load(img,name,sources){
    img.onload=()=>{revision++;window.dispatchEvent(new Event('kkul-art-ready'));};
    img.src=sources?.[name]||'art/'+name+'.png';
  }
  function loadArtwork(sources){
    load(land,'village-land',sources);load(outside,'village-palettes',sources);
  }
  if(location.protocol==='file:'){
    // Direct file images have opaque origins. Decode identical embedded PNGs so
    // a joint photo remains exportable when index.html is opened from disk.
    const bundle=document.createElement('script');
    bundle.src='art/village-local.js';
    bundle.onload=()=>{loadArtwork(window.KkulLocalVillageImages);delete window.KkulLocalVillageImages;bundle.remove();};
    document.head.append(bundle);
  }else loadArtwork();
  const loaded=img=>img.complete&&img.naturalWidth>0;
  let glass;
  function greenhouse(){
    if(glass)return glass;
    glass=document.createElement('canvas');glass.width=56;glass.height=46;
    const ctx=glass.getContext('2d'),{rect,oval,line}=KkuljamCompanions.pixelBrush(ctx);
    const frame='#796759',timber='#ad8967',sun='#e2c69b';
    oval('#64776860',3,38,52,7);
    // The four panes look through to shaded pots. Broad, quiet reflections
    // keep the little glass house legible from across the path.
    rect(frame,4,20,47,21);rect('#9bbbad',6,20,28,18);rect('#a9c4b7',36,20,13,18);
    for(let x=4;x<51;x++){
      const top=x<18?20-(x-4):x<36?6:6+(x-36);
      rect(frame,x,top,1,21-top);
      if(top<19)rect(x<18?'#c7d9c6':'#bed0b9',x,top+1,1,20-top);
    }
    for(const [x,y,h] of [[8,32,6],[14,31,9],[25,30,8],[38,31,5],[44,29,8]]){
      rect('#728e71',x,y-h,1,h);oval('#829c78',x-2,y-h,4,3);oval('#68856b',x,y-4,3,3);
      rect('#c18c6d',x-2,y,4,4);rect('#9f795f',x-2,y+3,4,1);
    }
    for(const x of [4,17,33,49]){
      rect(frame,x,20,2,20);rect(timber,x,20,1,18);
    }
    line(frame,[3,20,17,6,36,6,51,20]);line(sun,[4,19,17,6,35,6]);
    line(frame,[17,7,32,20]);line(sun,[18,8,31,19]);line(timber,[27,7,40,19]);
    rect(frame,3,20,49,2);rect(sun,4,20,46,1);
    rect(timber,5,28,43,1);rect(sun,6,38,43,2);rect(frame,5,40,46,2);
    // One door is ajar; the pale handle reads against the dark interior.
    rect(frame,19,23,11,17);rect('#738777',21,25,7,14);rect('#afc9b3',21,25,6,6);
    rect('#b69776',19,24,2,15);rect(sun,26,33,2,1);
    line('#e2e5ce',[9,25,12,22]);line('#d9e0c7',[39,27,43,23]);
    line(frame,[25,7,28,3,37,3,34,7]);line(sun,[29,3,36,3]);
    oval('#9b785e',44,37,8,5);rect('#d4a47b',45,36,7,3);
    line('#697e62',[48,36,48,31]);oval('#91a577',45,32,4,3);oval('#a7b980',48,30,4,3);
    return glass;
  }
  // Looks: the same picture, mirrored, tinted or recoloured, so no two neighbours are twins.
  // Each house takes the roof and awning colours of the resident who lives in it.
  const houseLooks={
    mine:{roof:'#d6a95e',awning:['#e0b45f','#f8ecc8'],box:'#f2d06f',cap:'#8a5a3c',kind:'stripe'},
    mugi:{roof:'#79a06a',awning:['#8caa90','#eef3e0'],box:'#e4b9c8',cap:'#7d6a58',kind:'stripe'},
    bami:{roof:'#b98a8f',awning:['#c98f84','#f3e3d6'],box:'#f0e3c6',cap:'#a78278',kind:'plain'},
    nabi:{roof:'#bc7650',awning:['#d9a05a','#f4e7c5'],box:'#e8c27a',cap:'#8a5a3c',kind:'stripe'},
    dori:{roof:'#6f9aa7',awning:['#7fb0b3','#eef3ec'],box:'#cfe0e0',cap:'#5e6f78',kind:'stripe'},
    tori:{roof:'#8d6a47',awning:['#b79671','#f1e3c4'],box:'#d9b27c',cap:'#6d5340',kind:'none'},
    nunu:{roof:'#9391b2',awning:['#a4a4bb','#eeeaf3'],box:'#d7d2ea',cap:'#6e6c86',kind:'plain'},
    bibi:{roof:'#6aa393',awning:['#87a99d','#e8f1ea'],box:'#bddbd0',cap:'#58786e',kind:'none'},
    dot:{roof:'#6d7f93',awning:['#86a3b1','#eef2f1'],box:'#c9d8e3',cap:'#4f5c6a',kind:'none'},
    podo:{roof:'#86708f',awning:['#8d9ea8','#efe8f0'],box:'#d8c4dc',cap:'#5f4f67',kind:'plain'},
    sori:{roof:'#cc9d97',awning:['#c6a598','#fbeee6'],box:'#f3d1cb',cap:'#a07a74',kind:'stripe'},
    miyu:{roof:'#574d78',awning:['#a77ea3','#f4e8f0'],box:'#e3c7e8',cap:'#3e3753',kind:'stripe'},
    jadu:{roof:'#d98f8c',awning:['#8fd3c0','#f4fbf7'],box:'#ffd0e0',cap:'#9a5f4a',kind:'stripe'}
  };
  const treeLooks={a:{},b:{mirror:true,tint:[1.04,1.02,.95]},c:{tint:[.9,1.02,1.1]},young:{tint:[1.12,1.1,1.02]},flip:{mirror:true},tall:{tint:[.97,1,.96]}};
  const looked=new Map();
  const lum=(r,g,b)=>(r*.3+g*.59+b*.11)/255;
  function hexRgb(hex){return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];}
  function looksLike(col,row,look){
    const id=col+','+row+','+look;
    if(looked.has(id))return looked.get(id);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const c=canvas.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;
    c.drawImage(outside,col*64,row*64,64,64,0,0,64,64);
    const image=c.getImageData(0,0,64,64),d=image.data,roof=houseLooks[look]?.roof,tree=treeLooks[look];
    if(roof){
      // Recolour the roof by brightness: keep the thatch texture, change the hue; leave the flower dabs.
      const target=hexRgb(roof);let sum=0,count=0;
      for(let y=0;y<34;y++)for(let x=0;x<64;x++){const i=(y*64+x)*4;if(d[i+3]>200){sum+=lum(d[i],d[i+1],d[i+2]);count++;}}
      const mean=count?sum/count:.5;
      for(let y=0;y<34;y++)for(let x=0;x<64;x++){
        const i=(y*64+x)*4;if(d[i+3]<200||x>=46&&y<20)continue;
        const r=d[i],g=d[i+1],b=d[i+2];
        if(r>g+14&&b>g+6)continue;
        const k=Math.pow(lum(r,g,b)/mean,.85);
        d[i]=Math.max(0,Math.min(255,target[0]*k));d[i+1]=Math.max(0,Math.min(255,target[1]*k));d[i+2]=Math.max(0,Math.min(255,target[2]*k));
      }
    }else if(look==='rose'){
      // The cart's green awning becomes a rose one.
      for(let y=0;y<28;y++)for(let x=0;x<64;x++){
        const i=(y*64+x)*4;if(d[i+3]<200)continue;
        const r=d[i],g=d[i+1],b=d[i+2];
        if(g>r+6){d[i]=Math.min(255,g+30);d[i+1]=Math.round(r*.88);d[i+2]=Math.min(255,b+8);}
      }
    }else if(tree?.tint){
      for(let i=0;i<d.length;i+=4){d[i]=Math.min(255,d[i]*tree.tint[0]);d[i+1]=Math.min(255,d[i+1]*tree.tint[1]);d[i+2]=Math.min(255,d[i+2]*tree.tint[2]);}
    }
    c.putImageData(image,0,0);
    looked.set(id,canvas);return canvas;
  }
  // The weather of the scene being painted: props are baked one at a time, so set it before each.
  let snowing=false;
  function sprite(ctx,key,x,y,w,h,variant='',look=''){
    if(window.KkulDew?.object(ctx,{key,x,y,width:w,height:h,variant:look},{season:variant}))return true;
    if(!loaded(outside))return false;
    const a=outdoors.indexOf(key),b=indoors.indexOf(key),base=a>=0?a:b+12;
    if(a<0&&b<0)return false;
    let col=base%4,row=Math.floor(base/4);
    if(variant==='가을'||variant==='겨울'){
      const leaf=leaves.indexOf(key);
      if(leaf>=0){col=leaf;row=variant==='가을'?6:7;}
    }else if(variant){
      const fabric=textiles.indexOf(key),tone=textileTones.indexOf(variant);
      if(fabric>=0&&tone>=0){col=fabric;row=8+tone;}
    }
    if(look==='twin'&&key==='fir'){
      sprite(ctx,key,x,y+Math.round(h*.18),Math.round(w*.62),Math.round(h*.82),variant,'c');
      sprite(ctx,key,x+Math.round(w*.34),y,Math.round(w*.66),Math.round(h*.96),variant,'b');
      return true;
    }
    if(window.KkulGrove?.draw(ctx,key,x,y,w,h,variant,look,houseLooks[look],snowing))return true;
    ctx.save();
    ctx.imageSmoothingEnabled=a<0;
    if(key==='glasshouse'){
      ctx.drawImage(greenhouse(),x,y,w,h);
      if(variant==='겨울'){
        // Snow settles on the ridge and the two slopes of the glass roof.
        const deep=snowing?1:0,band=(px,py,i)=>{
          ctx.fillStyle='#f2f6f3';ctx.fillRect(px,py-1-deep,1,2+deep);
          if(i%3)ctx.fillStyle='#d3e1e6',ctx.fillRect(px,py+1,1,1);
        };
        for(let i=0;i<14;i++){band(x+4+i,y+19-i,i);band(x+37+i,y+7+i,i);}
        for(let px=x+17;px<x+37;px++)band(px,y+5,px);
      }
    }
    else{
      const processed=look&&(houseLooks[look]||treeLooks[look]||look==='rose')&&key!=='glasshouse'?looksLike(col,row,look):null;
      const mirror=!!treeLooks[look]?.mirror;
      if(mirror){ctx.translate(x+w,y);ctx.scale(-1,1);x=0;y=0;}
      if(processed)ctx.drawImage(processed,0,0,64,64,x,y,w,h);
      else ctx.drawImage(outside,col*64,row*64,64,64,x,y,w,h);
    }
    ctx.restore();
    return true;
  }
  function seasonal(key,w){
    return ['oak','fir','bush','cottage','teashop','shed','bench','cart','glasshouse'].includes(key)?w.season:'';
  }
  /* How far the day has gone toward evening and toward night, as two numbers between 0 and 1.
     The change takes an hour around 18:00, 22:00 and 06:00 instead of switching at once. */
  const ramp=(a,b,v)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
  function daylight(w){
    const hour=w.life?.hour??((w.hour??12)+.5);
    const early=hour<12;
    let night=early?1-ramp(5.5,6.5,hour):ramp(21.5,22.5,hour);
    // Dawn is a short warm hour; dusk begins at 18:00 and gives way to night after 22:00.
    let dusk=early?Math.max(0,1-Math.abs(hour-6.3)/1.1)*.6:ramp(17.5,18.5,hour)*(1-night);
    // A bedtime the player chose makes the evening quiet earlier: that stays a plain switch.
    const scheduled=w.hour>=22||w.hour<6;
    if(w.quiet&&!scheduled&&hour>=6.5&&hour<21.5){night=1;dusk=0;}
    return {night,dusk,hour};
  }
  const lerpRgb=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  function sky(ctx,w) {
    const grey=['눈','비','안개'].includes(w.weather),dusk=w.slot==='evening';
    const hour=w.life?.hour??12;
    const stops=[[0,[62,72,94]],[5,[67,78,99]],[6.5,[216,178,164]],[8,[177,206,204]],
      [13,grey?[181,199,196]:[164,204,204]],[16,[180,205,194]],[18.5,[230,183,151]],[20,[142,145,159]],[22,[66,77,98]],[24,[62,72,94]]];
    const at=stops.findIndex(v=>v[0]>=hour),a=stops[Math.max(0,at-1)],b=stops[Math.max(0,at)],mix=(hour-a[0])/(b[0]-a[0]||1);
    const rgb=a[1].map((n,i)=>Math.round(n+(b[1][i]-n)*mix));
    const color='rgb('+rgb.join(',')+')';
    ctx.fillStyle=color;ctx.fillRect(0,0,192,112);
    const dl=daylight(w);
    const band=lerpRgb(lerpRgb(grey?[201,212,202]:[192,217,207],[234,199,167],dl.dusk),[89,101,121],dl.night);
    ctx.fillStyle='rgb('+band.join(',')+')';ctx.fillRect(0,19,192,27);
    if(dl.night>=.5){
      const x=Math.round(20+((hour+4)%24)/10*115)%172,y=7+Math.round((1-Math.cos(hour*.35))*4);
      ctx.fillStyle='#e5d8ac';ctx.fillRect(x,y,4,5);ctx.fillRect(x+2,y+4,4,2);
      ctx.fillStyle='#abb0a0';for(const [x,y] of [[20,9],[48,17],[74,5],[114,12],[159,19],[180,5]])ctx.fillRect(x,y,1,1);
    }else{
      if(!grey){const x=Math.round(14+(hour-6)*11),y=Math.round(5+19*(1-Math.max(0,Math.sin((hour-6)*Math.PI/14))));
        ctx.fillStyle='#ebd4a2';ctx.fillRect(x,y,6,5);ctx.fillStyle='#f6e6af';ctx.fillRect(x+1,y-1,4,7);}
      ctx.fillStyle=dusk?'#efd2a9':'#e4e5cc';
      for(const [x,y] of [[23,14],[112,6],[160,20]]){
        ctx.fillRect(x,y+2,19,3);ctx.fillRect(x+4,y,8,5);ctx.fillRect(x+11,y+1,5,3);
      }
    }
  }
  // Back-to-front set dressing that stays behind every walking surface.
  const backs={
    square:[['fir',7,16,25,35],['shed',42,32,26,23],['mail',74,29,22,27],['oak',-13,2,70,59],['fir',167,14,29,44],['bush',119,46,19,12]],
    cafe:[['oak',-18,9,56,48],['teashop',12,3,90,64],['bush',0,51,19,13],['fir',110,22,23,37],['oak',139,10,57,51],['bush',94,51,17,13],['fern',151,56,25,23]],
    garden:[['fir',-8,19,28,39],['glasshouse',6,17,55,46],['shed',76,32,29,23],['oak',132,7,57,53],['bush',61,50,19,12]],
    forest:[['fir',-5,10,41,55],['fir',19,12,31,47],['oak',33,16,49,42],['fir',133,15,34,49],['fir',153,1,43,65],['stone',6,65,20,11]],
    lake:[['fir',-5,26,20,29],['shed',58,32,19,15],['oak',131,4,64,56],['bush',155,55,23,13],['stone',99,65,16,9],['bridge',20,61,50,20]],
    shore:[['fir',171,17,24,37],['oak',143,12,53,46],['bridge',28,61,58,24],['stone',128,73,18,9]],
    hill:[['fir',-7,20,35,46],['fir',15,25,23,32],['shed',96,31,22,17],['fir',153,12,31,44],['fir',174,24,24,35],['bush',113,55,15,9]]
  };
  backs.meadow=[['oak',17,3,50,57],['fir',125,6,39,51],['bench',141,71,29,17],['bush',9,78,23,13]];
  // Foreground props are baked into the background and reused for depth masking.
  const fronts={
    square:[['bench',8,58,31,19,76],['mail',38,48,12,23,70],['cart',132,26,43,41,66],['stone',171,95,17,8,103]],
    cafe:[['bush',2,98,20,13,110]],garden:[['bush',-4,87,24,17,103],['stone',163,97,18,10,106]],
    forest:[['bush',-7,83,27,18,100],['stone',144,81,15,8,89],['fir',172,54,32,48,100]],
    lake:[['bush',-6,99,25,17,111]],shore:[['bush',170,91,25,16,106]],hill:[['bench',120,57,32,19,75]]
  };
  function signpost(x,y,left){
    return {x,y,width:19,height:17,depth:y+15,paint(ctx){
      ctx.save();ctx.translate(x+(left?18:0),y);if(left)ctx.scale(-1,1);
      const {rect,poly,oval,line}=KkuljamCompanions.pixelBrush(ctx);
      oval('#68776355',4,13,13,3);rect('#726454',8,6,3,9);rect('#b39773',8,9,1,5);
      poly('#776554',[1,1,13,1,18,5,13,10,1,10,0,8,0,3]);
      poly('#bb9972',[1,2,13,2,16,5,12,8,1,8]);rect('#d7bb91',2,2,10,1);
      line('#f0e3c2',[4,5,12,5,10,3]);line('#f0e3c2',[12,5,10,7]);rect('#96785e',1,6);
      ctx.restore();
    }};
  }
  function props(place,w,garden=[],features=[]) {
    if(!loaded(outside)||!loaded(land))return [];
    if(place==='home'||place==='cafe-room')return roomLayers(place,w);
    // The walked island draws only what the plan lists; the postcard views keep their own set dressing.
    const view=!features.length&&window.KkulDew?.hasView(place);
    const layers=features.length||view?[]:(fronts[place]||[]).map(([key,x,y,width,height,depth])=>({
      x,y,width,height,depth,paint(ctx){snowing=w.weather==='눈';sprite(ctx,key,x,y,width,height,seasonal(key,w));}
    }));
    if(!features.length&&!view){
      if(!place.startsWith('house:'))layers.push(signpost(173,81,false),signpost(0,85,true));
    }
    if(place==='garden'){
      garden.forEach((flower,i)=>{
        // The title is a close-up of this plot. The walkable board still uses its world coordinates.
        if(view){
          if(!w.quiet){
            const x=86+i%2*17-Math.floor(i/2)*10,y=74+Math.floor(i/2)*11;
            layers.push({x,y,width:15,height:15,depth:y+13,paint(ctx){window.KkulDew.sprouts(ctx,x,y,flower);}});
          }
          return;
        }
        const x=108+i%2*26,y=70+Math.floor(i/2)*18;
        layers.push({x:x-1,y:y-7,width:26,height:18,depth:y+8,paint(ctx){flowerbed(ctx,x,y,flower);}});
      });
    }
    const doors=features.filter(f=>f.id.startsWith('door-'));
    for(const f of features){
      if(f.key==='spot')continue;
      layers.push({...f,paint(ctx){
        snowing=w.weather==='눈';
        if(window.KkulDew?.object(ctx,f,w,place))return;
        if(f.id==='teashop')teaFront(ctx,f,w);
        else if(f.key==='flowerBorder'||f.key==='herbBorder')border(ctx,f,w);
        else if(f.key==='trellis')climbingFrame(ctx,f,w);
        else if(f.key==='cottage')cottage(ctx,f,w,doors);
        else if(f.key==='rockGroup'){
          sprite(ctx,'stone',f.x,f.y+5,f.width*.71|0,f.height-5);
          sprite(ctx,'stone',f.x+Math.round(f.width*.56),f.y,Math.round(f.width*.44),f.height-3);
        }else if(f.key==='reeds')reedBed(ctx,f,w);
        else if(f.key==='bench'&&(f.variant==='left'||f.variant==='right'))KkulIsland.draw(ctx,f,w);
        else if(!sprite(ctx,f.key,f.x,f.y,f.width,f.height,seasonal(f.key,w),f.variant))KkulIsland.draw(ctx,f,w);
      }});
    }
    return layers;
  }
  const meadowTones={
    봄:['#b6cd8b','#d2df99','#a1bf81','#f9dba2','#dabc8b','#f7dba4'],
    여름:['#a9c781','#c4d88c','#93b47a','#f7d6a0','#d9ba85','#fadfaa'],
    가을:['#d0bf7e','#dfcf89','#bfb078','#f6d29a','#dbb283','#f5ce98'],
    겨울:['#a9c0a6','#c4d4b6','#97b3a2','#f8ddaf','#dbbc93','#f5dbad']
  };
  function paintIsland(ctx,place,world){
    // Land, water and roads come from the island plan, so every area joins its neighbours.
    KkulIsland.paint(ctx,place,meadowTones[world.season]||meadowTones.봄,{snow:world.weather==='눈',season:world.season});
    window.KkulDew?.surface(ctx,place,world);
  }
  function cottage(ctx,f,world,doors){
    const look=houseLooks[f.variant]?f.variant:'';
    sprite(ctx,'cottage',f.x,f.y,f.width,f.height,seasonal('cottage',world),look);
    const spec=houseLooks[look];
    if(spec&&!window.KkulGrove)dressHouse(ctx,f,spec,world);
    if(!window.KkulGrove&&f.id.startsWith('door-')){
      const hue=['#8caa90','#9c8999','#b58465','#839a9a','#a48965','#a59b7d','#85a9a4','#ae857a','#8a89a3','#b89e8c','#9a86b4','#e8a3a8'];
      const i=doors.indexOf(f);
      const {rect}=KkuljamCompanions.pixelBrush(ctx);
      const x=f.x+2,y=f.y+Math.round(f.height*.86);
      rect('#776557',x,y-7,2,8);rect('#826b57',x-3,y-10,8,5);rect(hue[i%hue.length],x-2,y-9,6,3);
    }
  }
  // What a resident has done to the house: chimney cap, an awning or a hanging sign, a flower box.
  function dressHouse(ctx,f,spec,world){
    const {rect,oval}=KkuljamCompanions.pixelBrush(ctx),w=f.width,h=f.height;
    const cx=f.x+Math.round(w*.72),cw=Math.round(w*.17)+2;
    rect(spec.cap,cx-1,f.y,cw,2);rect('#00000033',cx-1,f.y+1,cw,1);rect('#ffffff44',cx-1,f.y,cw,1);
    if(spec.kind==='stripe'||spec.kind==='plain'){
      const ax=f.x+Math.round(w*.42),ay=f.y+Math.round(h*.5),aw=Math.max(10,Math.round(w*.3));
      for(let i=0;i<aw;i++)rect(spec.kind==='stripe'?spec.awning[(i>>1)%2]:spec.awning[0],ax+i,ay,1,3);
      rect('#00000038',ax,ay+3,aw,1);rect('#ffffff30',ax,ay,aw,1);
      for(let i=0;i<aw;i+=3)rect(spec.kind==='stripe'?spec.awning[(i>>1)%2]:spec.awning[0],ax+i,ay+3,1,1);
    }else{
      const sx=f.x+Math.round(w*.42);
      rect('#6b5a46',sx,f.y+Math.round(h*.46),1,5);rect('#6b5a46',sx,f.y+Math.round(h*.46),5,1);
      rect(spec.awning[0],sx+1,f.y+Math.round(h*.46)+2,5,4);rect(spec.awning[1],sx+2,f.y+Math.round(h*.46)+3,3,2);
    }
    const bx=f.x+Math.round(w*.16),by=f.y+Math.round(h*.8),bw=Math.round(w*.26);
    rect('#8b6b54',bx,by,bw,2);rect('#6f5442',bx,by+2,bw,1);
    for(let i=1;i<bw-1;i+=3){rect('#7f966c',bx+i,by-1,2,1);rect(spec.box,bx+i,by-2,1,1);}
  }
  function border(ctx,f,world){
    const {oval,rect,line}=KkuljamCompanions.pixelBrush(ctx);
    const herb=f.key==='herbBorder',winter=world.season==='겨울';
    const x=f.x+2,y=f.y+12,width=f.width-4,height=f.height-14;
    // A low dry-stone wall: pale capstones sit above the warm, shaded joints.
    oval('#68746260',x+2,y+4,width,height);
    oval('#806d5c',x,y+1,width,height);oval('#b7aa8d',x,y-1,width,height);
    oval(herb?'#958165':'#a4876c',x+3,y+1,width-6,height-5);
    for(let j=0;j<5;j++){
      const dx=6+j*(width-13)/5|0,dy=height-3-Math.round(Math.pow((dx-width/2)/(width/2),2)*4);
      rect('#8f7c68',x+dx,y+dy,1,3);rect('#d4c7a5',x+dx+2,y+dy,4,1);
    }
    const flower=world.season==='봄'?'#d79891':world.season==='여름'?'#e8bd76':world.season==='가을'?'#ca9866':'#cfb8a8';
    for(const [u,v] of [[.23,.34],[.47,.22],[.70,.30],[.33,.64],[.58,.60],[.79,.57]]){
      const a=x+Math.round(width*u),b=y+Math.round(height*v),h=herb?8+(a%4):6+(a%3);
      line('#677c5d',[a,b,a-1,b-h]);oval('#83966c',a-4,b-4,4,2);oval('#9eae76',a,b-6,4,2);
      if(herb){oval(winter?'#ccd4b9':'#a6af92',a-3,b-h-2,4,5);rect('#758b72',a-2,b-h+1,2);}
      else{oval(flower,a-4,b-h-2,6,3);oval(winter?'#e3d7be':'#efdbb5',a-3,b-h-3,4,3);rect('#a98567',a-2,b-h);}
    }
  }
  function climbingFrame(ctx,f,world){
    const {rect,oval,line}=KkuljamCompanions.pixelBrush(ctx),x=f.x+2,y=f.y+3;
    oval('#66746166',x+4,y+24,30,6);
    for(const d of [2,28]){rect('#796854',x+d,y+2,3,27);rect('#c0a67d',x+d,y+2,1,25);}
    rect('#826e58',x,y+2,34,3);rect('#cfb892',x+1,y+1,32,2);
    for(const dx of [5,10,15,20]){
      line('#b59873',[x+dx,y+5,x+dx+7,y+16]);line('#b59873',[x+dx+7,y+5,x+dx,y+16]);
    }
    line('#748467',[x+2,y+27,x+5,y+19,x+4,y+14,x+9,y+8,x+11,y+4,x+18,y+3]);
    for(const [a,b] of [[4,19],[5,15],[8,11],[10,7],[14,5],[18,4],[25,6],[29,10]]){
      oval('#7d946f',x+a-3,y+b,6,3);rect('#a0ac82',x+a-2,y+b,3);
      if(world.season==='봄'||world.season==='여름')oval('#dda49b',x+a,y+b+1,3,3);
    }
  }
  function reedBed(ctx,f,world){
    const {oval,rect,line}=KkuljamCompanions.pixelBrush(ctx);
    oval('#7e897172',f.x+1,f.y+21,f.width-2,7);
    for(let i=0;i<8;i++){
      const x=f.x+3+i*3,y=f.y+24+(i%2)*2,h=10+(i*7)%13;
      line('#7c8869',[x,y,x-2,y-h]);line('#a2ab7f',[x,y-2,x+3,y-h+3]);
      rect(world.season==='겨울'?'#c7bf9e':'#ae9971',x-3,y-h-4,2,5);
    }
  }
  function plank(ctx,x,y,w,h) {
    ctx.fillStyle='#896b53';ctx.fillRect(x+2,y+2,2,h);ctx.fillRect(x+w-4,y+2,2,h);
    ctx.fillStyle='#98775d';ctx.fillRect(x,y,w,4);ctx.fillStyle='#caa57c';ctx.fillRect(x,y,w,2);
  }
  function flowerbed(ctx,x,y,flower){
    const {rect,oval}=KkuljamCompanions.pixelBrush(ctx);
    const colors={daisy:'#f9e5bc',poppy:'#d98a6d',violet:'#b29bb4'};
    oval('#6a785e55',x,y+5,24,5);
    if(!window.KkulDew?.accent(ctx,'living3',x,y-2,23,11)){
      rect('#756557',x,y+1,23,6);rect('#9b785e',x+1,y,21,6);rect('#c3a17a',x,y+5,22,2);
      rect('#ddbe94',x+1,y+5,9,1);rect('#977958',x+20,y+5,2,2);
    }
    for(let j=0;j<3;j++){
      const a=x+4+j*7,b=y+(j%2===0?1:-1);
      rect('#7e6755',a,b+1,3,1);
      if(!flower)continue;
      rect('#637d62',a,b-4,1,6);rect('#89a075',a-2,b-2,2,1);
      oval(colors[flower]||'#e8c594',a-2,b-6,5,3);rect('#a18968',a,b-5);
    }
  }
  function cupMark(p,x,y,cream){
    p.oval(cream,x,y+1,7,4);p.rect(cream,x+1,y+2,5,2);
    p.line(cream,[x+6,y+1,x+8,y+1,x+8,y+3,x+6,y+3]);
    p.rect(cream,x,y+5,8,1);
  }
  function roomPolygon(ctx,p,color,points){
    // The character brush clips its polygon scan to a 32-pixel sprite.
    const top=Math.min(...points.filter((_,i)=>i%2));
    ctx.save();ctx.translate(0,top);
    p.poly(color,points.map((n,i)=>i%2?n-top:n));ctx.restore();
  }
  function teaFront(ctx,f,world){
    sprite(ctx,'teashop',f.x,f.y,f.width,f.height,seasonal('teashop',world));
    if(window.KkulGrove)return;
    const p=KkuljamCompanions.pixelBrush(ctx),x=f.x+69,y=f.y+32;
    // The master illustration has a serving hatch across the front. The door
    // is cut into the side gable, leaving the original awning and hatch visible.
    roomPolygon(ctx,p,'#634f43',[x-2,y+4,x+9,y,x+13,y+2,x+13,y+22,x-2,y+27]);
    roomPolygon(ctx,p,'#8d7359',[x,y+4,x+9,y+2,x+11,y+3,x+11,y+21,x,y+25]);
    roomPolygon(ctx,p,'#799385',[x+2,y+6,x+9,y+4,x+9,y+19,x+2,y+22]);
    roomPolygon(ctx,p,'#bdd0b1',[x+3,y+7,x+8,y+5,x+8,y+11,x+3,y+13]);
    p.rect('#e4ce97',x+7,y+15,2,2);p.line('#dfc299',[x-2,y+26,x+12,y+21]);
    p.line('#655642',[x+12,y-3,x+21,y-3,x+21,y-1]);p.rect('#8f7d60',x+17,y-3,1,4);
    p.rect('#867054',x+13,y,12,10);p.rect('#637b69',x+14,y+1,10,8);cupMark(p,x+15,y+2,'#f1dbad');
  }
  function threshold(ctx,shop){
    const p=KkuljamCompanions.pixelBrush(ctx);
    const dark=shop?'#829181':'#aa8b79',light=shop?'#afbd9f':'#cbaa8c';
    roomPolygon(ctx,p,'#a18a70',[83,97,106,97,110,103,80,103]);roomPolygon(ctx,p,dark,[84,96,106,96,109,102,81,102]);
    p.line(light,[83,100,107,100]);p.line(light,[86,97,104,97]);
    p.rect('#715e4e',79,106,34,3);p.rect('#d1b186',79,105,34,1);
    for(const x of [76,111]){
      p.rect('#856c55',x,101,5,10);p.rect('#b59671',x+1,101,3,8);p.rect('#d7ba90',x,100,5,2);
    }
    p.rect('#a88e73',81,109,30,3);p.rect('#c3ab86',82,109,28,1);
  }
  function roomShell(ctx,shop,world){
    const p=KkuljamCompanions.pixelBrush(ctx),wall=shop?'#e3d7b8':'#e7d8bc',panel=shop?'#90a393':'#b8ab91';
    p.rect(wall,0,0,192,46);p.rect('#c9b695',0,0,192,3);
    for(let y=7;y<34;y+=7)for(let x=4+(y%3)*2;x<192;x+=12)p.rect('#d6c8aa',x,y,1,2);
    p.rect(panel,0,34,192,13);
    for(let x=4;x<192;x+=11){p.rect(shop?'#82978b':'#aa9a82',x,35,1,11);p.rect(shop?'#a6b49c':'#c7b89d',x+1,35,1,11);}
    p.rect('#7e6b56',0,32,192,2);p.rect('#c4a783',0,32,192,1);
    p.rect('#816f5b',0,46,192,3);p.rect('#a38c70',0,48,192,1);
    const planks=shop?['#c9ae8d','#d2b998','#cfb593']:['#d5bd9d','#d2b897','#dbc3a1'];
    for(let row=0;row<8;row++){
      const y=49+9*row,offset=(row*19)%50;
      for(let x=-offset,i=0;x<192;x+=49,i++){
        p.rect(planks[(i+2*row)%3],x,y,48,8);p.rect('#b79c80',x+48,y,1,9);p.rect('#bba185',x,y+8,48,1);
        p.rect('#dfc8a6',x+5,y+1,25,1);
        if((i+row)%3===0)p.rect('#c3a887',x+13,y+6,7,1);
      }
    }
    window.KkulDew?.wood(ctx,0,49,192,63,false,.48);
    p.rect('#8e7962',0,0,3,46);p.rect('#8e7962',189,0,3,46);
    if(world.slot==='morning'||world.slot==='day'){
      ctx.save();ctx.globalAlpha=.11;roomPolygon(ctx,p,'#fff5c9',shop?[129,49,158,49,175,70,145,70]:[10,49,40,49,55,65,27,65]);ctx.restore();
    }
  }
  function teaCounter(ctx){
    const p=KkuljamCompanions.pixelBrush(ctx);
    p.oval('#7c6c5850',13,64,82,7);
    p.rect('#796751',16,52,77,15);p.rect('#95a496',18,53,73,11);
    for(const x of [20,45,69]){p.rect('#7c9083',x,55,20,8);p.rect('#a6b19e',x+1,55,18,1);p.rect('#8ea294',x+2,57,16,5);}
    p.rect('#86705a',16,65,77,2);p.rect('#624f43',13,50,82,4);p.rect('#b7926c',13,47,82,5);p.rect('#e4c89b',14,47,80,1);
    const display=window.KkulDew?.accent(ctx,'living2',14,34,37,33);
    // A copper kettle and its enamel handle read against the two-tone service bar.
    if(!display){
      p.line('#675745',[23,42,24,36,30,35,34,38,34,42]);p.oval('#8c7257',21,40,17,9);p.oval('#b38f6a',22,40,15,7);
      p.rect('#ddbb84',24,41,4,1);p.line('#8d7159',[34,43,39,40,41,40]);p.oval('#957552',25,38,8,3);p.rect('#705e4c',28,37,2,2);
    }
    p.oval('#dac49e',61,49,12,2);p.oval('#ebe1c7',62,44,7,5);p.rect('#947451',63,44,5,1);
    p.line('#ead9b7',[69,45,71,45,71,47,69,47]);p.rect('#99ab95',80,46,8,4);p.rect('#c4cdb1',81,47,7,1);
  }
  function roomLayers(place){
    if(place!=='cafe-room')return [];
    const seat=(x,y)=>({x,y,width:24,height:25,depth:y+14,paint(ctx){
      sprite(ctx,'chair',x,y,24,25,'sage');
    }});
    return [
      {x:12,y:34,width:84,height:39,depth:67,paint:teaCounter},
      {x:147,y:47,width:24,height:19,depth:65,paint(ctx){sprite(ctx,'table',147,47,24,19);}},
      ...KkulIsland.roomChairs['cafe-room'].map(c=>seat(c.x,c.y))
    ];
  }
  function interior(ctx,place,world,baking,quilt,lamp,orchard){
    const home=place==='home',id=place.slice(6);
    if(place==='cafe-room'){
      roomShell(ctx,true,world);
      const p=KkuljamCompanions.pixelBrush(ctx);
      // Raised tea shelves. The small striped cloth and cup mark are repeated outside.
      for(const shelf of [13,24]){
        p.rect('#715b4c',11,shelf,69,3);p.rect('#cba37a',11,shelf,69,1);
        for(const [x,h,tint] of [[16,6,'#828d77'],[25,8,'#bf9275'],[42,6,'#99a7a0'],[53,7,'#c6af86'],[64,5,'#929978']]){
          const sx=x+(shelf===24?4:0);
          p.rect('#796652',sx,shelf-h,6,h);p.rect(tint,sx+1,shelf-h+1,4,h-2);
          p.rect('#e2d1b0',sx+2,shelf-3,3,1);p.rect('#8c7059',sx,shelf-h-1,6,1);
        }
      }
      window.KkulDew?.accent(ctx,'hearth3',1,20,18,20);
      sprite(ctx,'window',124,2,48,32);sprite(ctx,'fern',172,23,17,18);
      p.rect('#806c53',124,34,63,2);p.rect('#d1ad85',124,33,63,1);
      p.rect('#7e7158',96,10,2,4);p.rect('#977b61',89,14,17,13);p.rect('#546d62',90,15,15,10);
      cupMark(p,93,17,'#f5e4b9');
      window.KkulDew?.accent(ctx,'bedside2',37,4,39,29);
      // The inner end of the service counter stays open for the resident.
      sprite(ctx,'rug',121,74,66,16,'clay');threshold(ctx,true);
      return;
    }
    if(!home&&window.KkulInteriors?.paint(ctx,id,world,houseLooks[id],baking)){
      threshold(ctx,false);
      return;
    }
    if(home){roomShell(ctx,false,world);window.KkulOrchard?.skin(ctx,orchard);}
    sprite(ctx,'window',home?4:11,5,52,40);
    if(home)window.KkulOrchard?.drapes(ctx,orchard);
    if(home){
      const p=KkuljamCompanions.pixelBrush(ctx);
      // A basin stands under the light; glazed tiles keep the splashback distinct from the stove.
      for(let i=0;i<5;i++)for(let j=0;j<2;j++){
        p.rect('#a5b2a0',33+i*5,33+j*5,5,5);p.rect((i+j)%2?'#bfc8ae':'#d1d5b9',33+i*5,33+j*5,4,4);
      }
      p.rect('#94795d',109,24,1,9);p.rect('#937a66',106,33,7,5);p.rect('#b2947d',107,32,5,4);
      p.line('#88735b',[130,15,135,10,141,15]);p.rect('#947557',127,15,18,13);p.rect('#ead6b0',128,16,16,11);
      p.oval('#bd946b',138,17,3,3);roomPolygon(ctx,p,'#8ca492',[129,25,133,20,137,24,140,21,143,26,129,26]);
      p.rect('#8b745a',159,23,20,2);p.rect('#d3ba91',159,22,20,1);
      p.rect('#b38470',162,19,5,3);p.oval('#83996f',160,16,6,4);p.oval('#a4ae80',164,15,5,4);
      p.rect('#8f9e9b',172,18,3,4);p.rect('#bc947e',175,17,2,5);
      sprite(ctx,'wardrobe',76,10,30,52);sprite(ctx,'sink',32,40,24,24);
      // A wall tap over an enamel bowl and a towel separate the washstand from the oven.
      p.rect('#a7b4a1',33,39,21,7);p.line('#7c8981',[49,44,49,38,45,38,44,39,44,41]);
      p.line('#cfcec0',[50,42,50,38,49,37,46,37]);
      p.oval('#8c9890',33,44,20,9);p.oval('#ede6ce',33,42,20,7);p.oval('#89aaa9',35,43,16,4);
      p.oval('#b5cdc2',36,43,11,2);p.rect('#e9ead0',37,44,4,1);
      p.rect('#909d90',38,55,7,5);p.rect('#bfccc0',38,55,6,4);p.rect('#e2e3c8',38,57,6,1);
      sprite(ctx,'oven',55,41,20,24);sprite(ctx,'bed',119,30,57,42,quilt||'sage');
    }else{
      if(id==='nabi'){
        sprite(ctx,'oven',74,6,54,57);
        if(baking){ctx.fillStyle='#ab5839';ctx.fillRect(96,44,13,4);ctx.fillStyle='#edab59';ctx.fillRect(98,43,4,4);ctx.fillRect(104,42,3,5);}
        plank(ctx,52,54,27,11);if(baking)sprite(ctx,'tray',53,45,26,12);
      }else if(id==='miyu'){
        // Miyu keeps no bookcase: her old standing mirror (a fine crack at one corner, the frame newly polished,
        // a ribbon tied on it) and the accessory box on a low stool stand where the shelves would be.
        const b=KkuljamCompanions.pixelBrush(ctx);
        b.rect('#5f4a3c',86,18,22,44);b.oval('#5f4a3c',86,10,22,16);b.rect('#9b7a5c',87,19,20,42);b.oval('#9b7a5c',87,11,20,15);
        b.oval('#c4cfd8',90,14,14,12);b.rect('#c4cfd8',90,20,14,36);b.rect('#e6edf2',92,18,2,32);b.rect('#dbe4ea',95,16,1,4);
        b.line('#8a95a4',[101,15,98,22,100,27]);
        b.rect('#5f4a3c',88,60,3,5);b.rect('#5f4a3c',103,60,3,5);
        b.rect('#a2437f',104,30,4,3);b.rect('#d977ae',105,29,2,1);b.rect('#a2437f',105,33,2,6);
        b.rect('#6d5a4c',110,50,16,12);b.rect('#9b7a5c',111,50,14,10);
        b.rect('#3e3048',110,42,16,8);b.rect('#6d5677',111,43,14,6);b.rect('#cdb4d6',117,45,2,2);
        b.rect('#a2437f',113,49,2,6);b.rect('#fff2d8',121,49,2,2);
      }else sprite(ctx,'books',77,15,48,45);
      sprite(ctx,'table',16,47,34,23);sprite(ctx,'rug',50,79,86,21);
      sprite(ctx,'chair',147,45,32,29);sprite(ctx,'fern',132,38,17,23);
      // A resident leaves their signature by the window; this also distinguishes houses at night.
      const favorite={mugi:'fern',dori:'tray',bibi:'stone',dot:'fern',bami:'books',tori:'tray',sori:'bush',nunu:'rug',podo:'books',nabi:'tray',miyu:'tray',jadu:'fern'}[id];
      if(favorite)sprite(ctx,favorite,43,36,12,10);
      if(id==='jadu'){
        // Jadu's room: a finished flower crown hung on the wall and a jar of fresh flowers waiting to be woven.
        const b=KkuljamCompanions.pixelBrush(ctx);
        b.oval('#4a7a48',128,13,24,18);b.oval('#7fbf7a',129,14,22,16);b.oval('#e9dcc4',133,18,14,8);
        for(const [x,y,c] of [[129,16,'#f48fb1'],[134,13,'#ffffff'],[140,12,'#ffd86a'],[146,14,'#f48fb1'],[148,20,'#ffffff'],[143,26,'#ffd86a'],[136,27,'#f48fb1'],[130,23,'#ffd86a']]){b.oval(c,x,y,4,4);b.rect('#ffd86a',x+1,y+1,2,2);}
        b.rect('#8fd3c0',139,29,3,6);b.rect('#5fa894',140,30,1,5);
        b.rect('#9fc9c0',24,40,7,8);b.rect('#c4efe3',25,41,2,6);b.oval('#f48fb1',22,35,5,5);b.oval('#ffd86a',27,34,4,4);b.oval('#ffffff',25,32,4,4);b.rect('#7fbf7a',26,37,1,3);
      }
    }
    threshold(ctx,false);
    if(world.quiet){ctx.fillStyle='#f3ca7e';ctx.fillRect(home?21:28,16,3,2);}
  }
  function paint(ctx,{world,place,garden=[],baking=false,quilt,lamp,orchard}){
    const index=outdoor.indexOf(place),room=place==='home'||place==='cafe-room'||place.startsWith('house:');
    if(!room&&window.KkulDew?.postcard(ctx,place,world))return true;
    if(!loaded(land)||!loaded(outside)||room&&!loaded(inside)||index<0&&!room)return false;
    const season=Math.max(0,seasons.indexOf(world.season));
    ctx.save();ctx.imageSmoothingEnabled=false;
    sky(ctx,world);
    ctx.drawImage(land,(room?7:index)*192,season*112,192,112,0,0,192,112);
    if(room)interior(ctx,place,world,baking,quilt,lamp,orchard);
    else {
      snowing=world.weather==='눈';
      for(const [key,x,y,w,h] of backs[place])sprite(ctx,key,x,y,w,h,seasonal(key,world));
      if(place==='cafe'){plank(ctx,116,66,26,9);sprite(ctx,'tray',120,61,14,7);}
      if(place==='forest'){ctx.fillStyle='#836851';ctx.fillRect(23,68,17,8);ctx.fillStyle='#c6a77b';ctx.fillRect(22,66,19,4);}
      if(place==='hill'){
        ctx.fillStyle='#796e5c';ctx.fillRect(56,62,2,13);ctx.fillRect(60,68,2,7);
        ctx.fillStyle='#6b8582';for(let i=0;i<13;i++)ctx.fillRect(49+i,66-Math.floor(i*.6),3,4);
        ctx.fillStyle='#c3a179';ctx.fillRect(61,57,3,5);
      }
      if(world.event?.place==='square')sprite(ctx,'books',115,52,11,12);
      if(world.season==='봄'&&['garden','square','forest'].includes(place)){
        const base=place==='garden'?177:27;ctx.fillStyle='#e8bdb7';
        for(const [x,y] of [[-10,19],[-4,16],[6,23],[1,26],[-12,28],[9,17]])ctx.fillRect(base+x,y,3,2);
      }
      if(world.season==='겨울'&&place==='cafe'){
        ctx.fillStyle='#cbd6cc';ctx.fillRect(107,59,8,5);ctx.fillStyle='#e6e8d9';ctx.fillRect(108,54,5,6);ctx.fillRect(106,60,9,4);
        ctx.fillStyle='#7d7770';ctx.fillRect(111,56,1,1);ctx.fillStyle='#bd8b68';ctx.fillRect(113,57,2,1);
      }
      if(world.quiet&&['square','cafe'].includes(place)){
        const x=place==='cafe'?42:86;ctx.fillStyle='#dfb379';ctx.fillRect(x,37,4,5);ctx.fillStyle='#e5c58b';ctx.fillRect(x+6,37,3,5);
      }
    }
    ctx.restore();return true;
  }
  function furniture(ctx,id,f){
    if(!loaded(inside)||!['chair','rug','light'].includes(id))return false;
    const side=f.dir%2===1;
    const [w,h]=id==='rug'?(side?[34,29]:[65,20]):id==='chair'?(side?[23,29]:[30,29]):[17,35];
    ctx.save();ctx.translate(Math.round(f.x),Math.round(f.y));ctx.imageSmoothingEnabled=false;
    if(f.dir===2||f.dir===3)ctx.scale(-1,1);
    sprite(ctx,id,-Math.floor(w/2),id==='rug'?-Math.floor(h/2):-h,w,h,f.tone||'sage');
    ctx.restore();return true;
  }
  function dress(panel,world,place){
    panel.dataset.landscape=place.startsWith('house:')?'house':place;
    panel.dataset.light=world.quiet?'night':world.slot;
    // The page chrome follows the same light as the scene (see village.css).
    panel.dataset.dim=window.KkulVillageLight?.mood(world)||'day';
    const indoors=place==='home'||place==='cafe-room'||place.startsWith('house:');
    panel.dataset.sky=indoors?(world.quiet?'lamplight':'timber'):world.quiet?'stars':
      world.slot==='evening'?'dusk':['눈','비','안개'].includes(world.weather)?'mist':'clear';
    const tools=panel.querySelector('.vv-mat nav[aria-label="마을 물건"]');
    if(!tools||tools.querySelector('.vv-drawer'))return;
    const extra=[...tools.querySelectorAll('button')].filter(b=>!['dm','bag'].includes(b.dataset.v));
    if(!extra.length)return;
    const details=document.createElement('details'),summary=document.createElement('summary'),items=document.createElement('div');
    details.className='vv-drawer';summary.textContent='마을 서랍';items.append(...extra);details.append(summary,items);tools.append(details);
  }
  window.KkulVillageArt=Object.freeze({paint,paintIsland,props,furniture,dress,daylight,stamp:sprite,get revision(){return revision+(window.KkulDew?.revision||0);}});
})();
