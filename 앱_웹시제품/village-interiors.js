/* Resident studios. The room is painted once into the 192×112 background cache.
   Keep the same walking floor, window, tea, books, chair and special work points
   as KkulWorld.layout. The player's real gifts are composed later by KkulThings. */
(function(){
  'use strict';
  const finishes={
    // plaster, dado, floor, rug, chair
    mugi:['#eee2ba','#92aa7c','#d3aa81','tiles','leaf'],
    bami:['#f2d8bf','#c58f79','#d5aa82','weave','wing'],
    nabi:['#ffe2b3','#ce8f65','#e2bc8e','tiles','cane'],
    dori:['#f8e7c4','#80a7aa','#c8af8d','runner','slat'],
    tori:['#d7a06d','#a5704e','#d3a070','rings','stump'],
    nunu:['#ddd6e6','#a6accb','#dfc6b0','cloud','pillow'],
    bibi:['#c3ddce','#7da398','#d4c198','pool','port'],
    dot:['#ebdcc3','#91a2aa','#be9c81','rain','cane'],
    podo:['#d2ad88','#976f63','#c49268','weave','wing'],
    sori:['#f5dfc9','#d3958a','#e3c198','pool','shell'],
    miyu:['#c5adc8','#897293','#cfac9e','velvet','wing'],
    jadu:['#fff0c9','#aab790','#d9b483','woven','flower']
  };
  const has=id=>Object.prototype.hasOwnProperty.call(finishes,id);
  const ink='#79513f',wood='#b27a54',glint='#e9b679',cream='#fff0cf',leaf='#618256',mint='#90b467',gold='#f5bb57',rose='#dc7664',shade='#6a42382d';
  // Anchors on the 192px floor. Art, seats and the gift display use the same plan.
  const plans={
    mugi:[32,163], bami:[35,69], nabi:[32,163], dori:[160,39],
    tori:[33,68], nunu:[56,21], bibi:[163,31], dot:[36,161],
    podo:[30,66], sori:[162,44], miyu:[32,163], jadu:[53,20]
  };
  function layout(id){
    if(!has(id))return null;
    const [cup,chair]=plans[id];
    return {cup,chair,shelf:Math.max(cup,chair)>140?{x:129,y:88}:{x:157,y:79}};
  }
  function paint(ctx,id,world,spec,baking){
    if(!has(id)||!spec)return false;
    const [wall,panel,floor,mat,seat]=finishes[id],accent=spec.roof,light=spec.awning[1];
    const {rect:r,oval:o,line:l}=KkuljamCompanions.pixelBrush(ctx);
    const night=world.quiet||window.KkulVillageArt.daylight(world).night>.48;
    const wet=world.weather==='비'||world.weather==='눈';
    const sky=night?'#42547c':wet?'#b2c7c8':'#9cd4dc';
    const horizon=night?'#4e7080':world.season==='겨울'?'#eae8d5':world.season==='가을'?'#dc9b56':'#8ab47e';
    const scenes={
      mugi:conservatory,bami:attic,nabi:bakery,dori:loft,tori:oak,nunu:clouds,
      bibi:cabin,dot:rainWorks,podo:library,sori:teahouse,miyu:vanity,jadu:florist
    };
    function box(x,y,w,h,c,edge=ink){
      r(edge,x,y,w,h);r(c,x+1,y+1,w-2,h-2);
    }
    function disc(x,y,w,h,c,edge=ink){
      o(edge,x,y,w,h);o(c,x+1,y+1,w-2,h-2);
    }
    function beam(x,y,w){
      r(ink,x,y,w,4);r(wood,x+1,y+1,w-2,2);r(glint,x+1,y,w-2);
    }
    function floorboards(){
      r(wall,0,0,192,112);r(panel,0,35,192,14);
      for(let x=2;x<192;x+=10){r('#673c3024',x,35,1,12);r('#fff7df26',x+1,35,1,12);}
      beam(0,32,192);beam(0,46,192);
      for(const x of [0,186]){box(x,0,6,48,wood);r(glint,x+1,0,1,46);}
      beam(0,0,192);r(floor,0,50,192,62);
      const tiles=mat==='tiles',height=tiles?11:9,step=tiles?20:57;
      for(let j=0,y=50;y<112;y+=height,j++){
        for(let i=0,x=tiles?0:-((j*23)%step);x<192;x+=step,i++){
          if((i+j)%2)r(tiles?'#fff8e849':'#fff8e821',x,y,step,height);
          r('#70493127',x,y,1,height);r('#70493127',x,y,step);
          r('#fff5cf49',x+1,y+1,step-1);
          if(!tiles&&(i+j)%3===0)r('#70493119',x+14,y+6,10);
        }
      }
      window.KkulDew?.wood(ctx,0,50,192,62,tiles,tiles?.29:.4);
      r('#7d483326',0,50,192,3);r('#78432d12',0,53,192,2);
    }
    function windowFrame(x,y,w,h,style='arch'){
      const round=style==='round',arch=style==='arch';
      function pane(k,c){
        if(round)o(c,x+k,y+k,w-2*k,h-2*k);
        else if(arch){o(c,x+k,y+k,w-2*k,21-2*k);r(c,x+k,y+10,w-2*k,h-k-10);}
        else r(c,x+k,y+k,w-2*k,h-2*k);
      }
      [ink,wood,glint,cream,sky].forEach((c,i)=>pane(i,c));
      const mid=x+(w>>1),base=y+h-10;
      if(night){
        if(x<60){o('#ffeab1',mid-6,y+6,6,6);o(sky,mid-4,y+5,5,5);}
        for(const [dx,dy] of [[-9,14],[5,10],[3,15]])r(cream,mid+dx,y+dy);
      }else{
        const dx=x<60?-8:0;
        o('#fff6d9',mid+dx,y+8,7,4);o('#fff6d9',mid+dx-3,y+10,12,2);
      }
      if(!round){
        r(horizon,x+4,base,w-8,6);
        o(horizon,x+5,base-4,w>>1,7);
        o(horizon,mid-1,base-2,(w>>1)-3,5);
        beam(x-2,y+h-1,w+4);
        r(wood,mid-1,y+3,2,h-6);r(cream,mid-1,y+3,1,h-6);
        r(wood,x+3,y+(h>>1),w-6,2);r(cream,x+3,y+(h>>1),w-6);
      }else{
        o(horizon,mid-9,y+h-11,18,6);o(sky,mid-9,y+h-12,14,3);
        l('#fff6d9',[mid+4,y+6,mid+8,y+10,mid+9,y+13]);
        for(const t of [-4,4])r('#fcf1d5',mid+t,y+h-4);
      }
      if(!night&&!wet&&['bami','sori','jadu','nabi'].includes(id)&&!round){
        window.KkulDew?.accent(ctx,'hearth0',x-1,y-1,w+2,h+2);
      }
      if(wet)for(const [dx,dy] of [[5,9],[-7,16],[7,18]])r('#ebf3ee',mid+dx,y+dy,1,world.weather==='비'?3:1);
    }
    function crock(x,y,c){
      disc(x-5,y-7,10,8,c);box(x-6,y-8,12,4,c);r(cream,x-4,y-7,5);
    }
    function herb(x,y){
      if(window.KkulDew?.accent(ctx,'hearth3',x-9,y-22,19,23))return;
      for(const [dx,dy] of [[-4,-14],[3,-17],[6,-10],[-5,-8],[0,-11]]){
        o(leaf,x+dx-4,y+dy-2,8,6);o(mint,x+dx-3,y+dy-2,6,4);
        r('#cbdc89',x+dx-1,y+dy-1,2);
      }
      crock(x,y,'#d68555');
    }
    function flower(x,y,c){
      for(const [a,b] of [[0,-2],[2,0],[0,2],[-2,0]])o(c,x+a-1,y+b-1,3,3);
      r(gold,x,y,2,2);
    }
    function bottle(x,y,c,h=10){
      const top=y-h;
      box(x-2,top,5,h-1,c);disc(x-4,top+3,9,h-2,c);
      r(c,x-1,top+2,3,4);r(cream,x-2,top+5,1,3);
      r(wood,x-1,top-1,3,2);r('#fff0cf88',x-2,y-2,5);
    }
    function acorn(x,y){
      disc(x-5,y-9,11,10,'#d78a48');disc(x-6,y-11,13,6,'#976045');
      r('#805242',x,y-13,2,3);r(glint,x-3,y-9,4);r('#ffe4a6',x-2,y-5,1,2);
    }
    function letter(x,y,c=cream){
      box(x-6,y-8,13,9,c);l('#b28165',[x-5,y-7,x,y-3,x+5,y-7]);r(rose,x-1,y-4,3,2);
    }
    function boat(x,y){
      for(let i=0;i<6;i++){r('#a27558',x-9+i,y-5+i,19-2*i);r(cream,x-7+i,y-5+i,15-2*i);}
      for(let i=0;i<7;i++)r('#fff8df',x-i,y-11+i,1+i*2);
      l('#bb987d',[x,y-11,x,y-3,x+8,y-5]);r('#e3ae76',x-3,y-1,8);
    }
    function bow(x,y,c){
      disc(x-7,y-3,7,6,c);disc(x+1,y-3,7,6,c);box(x-1,y-2,4,5,c);
      l(c,[x-1,y+2,x-4,y+7]);l(c,[x+1,y+2,x+3,y+6]);r(cream,x-5,y-2,2);
    }
    function books(x,y,n){
      for(let i=0;i<n;i++){
        const h=[10,13,12,9,13,11][i%6],u=x+4*i;
        r([accent,'#9c534c','#db9c57','#619384','#8b7996','#818652'][i%6],u,y-h,4,h);
        r('#623b372e',u+3,y-h,1,h);r(cream,u+1,y-h+2,2);r(cream,u+1,y-3,2);
      }
    }
    function desk(x,y,w){
      o(shade,x,y+6,w,5);
      for(const u of [x+3,x+w-6])box(u,y,4,10,wood);
      box(x+2,y-4,w-4,9,wood);r(glint,x+4,y,w-8);
      box(x,y-7,w,7,'#e4ab71');beam(x,y-2,w);
    }
    function cubby(x=82,y=9,w=42){
      box(x,y,w,51-y,wood);box(x+2,y+2,w-4,19,'#98674d');
      beam(x-1,y-1,w+2);books(x+4,y+19,Math.min(8,Math.floor((w-6)/4)));beam(x,y+19,w);
    }
    function rug(){
      const cloth=spec.awning[0],tape='#fbdfac';
      if(mat==='tiles')return;
      if(mat==='woven'){
        disc(57,74,76,21,'#b7b889','#879970');
        for(let i=0;i<5;i++)r('#e2d9a8',67,78+i*3,54,1);
        for(const x of [69,81,93,105,117])flower(x,84,x%3?cream:'#f5ba94');
      }else if(mat==='velvet'){
        disc(58,74,76,21,accent,'#735570');disc(62,76,68,17,'#a77299','#ffc590');
        for(const x of [75,93,111]){
          r(tape,x,81,1,7);r(tape,x-2,84,5);
        }
      }else if(mat==='rain'){
        for(const x of [30,49,118,137])disc(x,79,17,9,'#8b9daa','#537486');
      }else if(mat==='runner'||mat==='weave'){
        const x=mat==='runner'?44:62;
        for(let i=0;i<19;i+=3)r(cream,x-3,75+i,198-2*x,2);
        box(x,75,192-2*x,20,cloth,accent);r(light,x+2,77,188-2*x,16);r(cloth,x+5,78,182-2*x,14);
        for(let i=x+10;i<185-x;i+=10){
          for(const y of [80,89])r(tape,i,y,3,2);
          if(mat==='weave')l(light,[i-3,85,i,83,i+3,85,i,87,i-3,85]);
        }
      }else if(mat==='cloud'){
        for(let i=0;i<2;i++)for(const [x,y,w,h] of [[53,77,40,15],[70,72,50,21],[101,76,37,18],[120,80,22,11]]){
          o(i?light:'#c9adc0',x,y-i*2,w,h);
        }
      }else{
        disc(58,74,76,23,cloth,accent);disc(62,76,68,19,cloth,tape);
        if(mat==='rings'){disc(68,78,56,15,cloth,accent);disc(75,80,42,11,cloth,tape);}
        else for(const x of [73,89,105])l(light,[x,85,x+4,83,x+8,85,x+12,83,x+16,85]);
      }
    }
    function chair(){
      o(shade,147,70,34,6);
      for(const x of [152,171])box(x,64,4,10,wood);
      if(seat==='stump'){
        r(ink,150,56,26,16);r(wood,151,56,24,15);for(const x of [153,156,162,168,173])r(ink,x,61,1,8);
        disc(149,53,28,13,glint);disc(153,55,20,8,'#fac581','#b57b56');disc(158,57,10,4,'#fac581','#b57b56');
      }else if(seat==='pillow'){
        for(let i=0;i<3;i++)disc(148+i,60-i*5,31-i,13,i%2?accent:light,'#927e93');
        bow(162,56,'#ecb1b5');
      }else{
        if(seat==='leaf'||seat==='flower'){
          box(151,50,24,12,wood);disc(151,42,24,20,seat==='leaf'?leaf:'#cc8072');
          if(seat==='leaf'){
            l('#c6d888',[163,45,163,59]);l('#c6d888',[155,49,163,55,170,49]);
          }else for(const x of [157,163,169])flower(x,50+Math.abs(163-x)/2,cream);
        }else if(seat==='port'){
          disc(150,42,26,23,'#579188');disc(154,45,18,16,'#83b4a4',cream);
          l('#e9ffdf',[157,54,160,50,163,52,167,49]);
        }else if(seat==='shell'){
          for(let i=0;i<5;i++)disc(147+i*6,44+Math.abs(i-2)*2,9,17,'#ffccbe','#b17567');
        }else if(seat==='wing'){
          disc(149,42,28,23,accent);
          if(id==='miyu')bow(162,48,'#e395b0');
          else if(id==='podo')for(let x=154;x<173;x+=4)r('#bb87a3',x,48,1,12);
          else for(const x of [156,162,168])r(light,x,49,2,2);
          for(const x of [147,172])disc(x,54,7,14,accent);
        }else{
          box(151,43,24,22,seat==='slat'?wood:'#dfb172');
          for(let x=154;x<174;x+=4)r(seat==='slat'?glint:wood,x,45,2,13);
          beam(150,43,26);
        }
        disc(149,58,28,11,accent);o(light,151,59,24,6);
      }
    }
    function tea(){
      if(id==='nabi'||id==='bami'||id==='dori'||id==='podo'){
        desk(16,60,34);r(light,21,54,10,9);r(accent,23,61,6);
        if(id==='nabi'){
          for(let i=0;i<5;i++)for(let j=0;j<3;j++)r((i+j)%2?'#e99878':cream,20+i*5,54+j*3,5,3);
        }else if(id==='bami')letter(42,55);
        else if(id==='podo'){books(39,54,2);r(rose,38,57,7,9);r(cream,38,63,7);}
        else boat(42,55);
      }else if(id==='tori'){
        box(17,52,32,17,wood);
        for(let i=0;i<7;i++)r('#8a593e',19+4*i,53,1,14);
        disc(14,45,38,15,glint);disc(18,47,30,11,glint,'#a87644');acorn(44,52);
      }else{
        o(shade,16,66,34,5);box(29,56,8,13,wood);beam(23,66,20);
        disc(14,47,38,16,wood);disc(14,45,38,15,light);o('#ffedb558',19,47,27,6);
        if(id==='jadu')flower(43,52,rose);
        if(id==='dot')bottle(43,52,'#a5c7c0',12);
        if(id==='sori')disc(39,47,9,7,'#f6b7a4','#ab7448');
      }
      const x=27,y=54;
      disc(x-2,y-1,15,4,'#e3c28e');disc(x+8,y-5,6,5,cream);
      disc(x,y-7,10,9,accent);o(cream,x,y-7,10,4);o('#ac673e',x+1,y-6,8,2);r(cream,x+2,y-3,2);
    }
    // Each room has its own silhouette and collection at eye level.
    function conservatory(){
      for(let i=0;i<3;i++)windowFrame(6+i*60,3,58,35,'square');
      beam(5,39,181);
      for(const x of [14,33,52,134,153,174])herb(x,42);
      if(!window.KkulDew?.accent(ctx,'keepsakes-a0',76,15,51,42)){
        desk(78,51,47);herb(89,44);books(102,35,5);beam(100,35,24);
        r('#b9cdb4',109,40,9,4);l('#728e76',[111,40,111,36,116,36,116,40]);
        l('#728e76',[118,42,125,38,127,38]);
      }
      for(const x of [76,127,184]){r(leaf,x,2,1,19);for(let i=0;i<5;i++)o(i%2?leaf:mint,x-2+(i%2?-2:2),2+4*i,5,6);}
    }
    function attic(){
      windowFrame(16,8,44,34);
      for(let i=0;i<5;i++){
        l(wood,[0,32+i,36,3+i,150,3+i,191,32+i]);l(wood,[70+i,4,70+i,45]);
      }
      if(!window.KkulDew?.accent(ctx,'keepsakes-a1',75,12,54,47)){
        books(89,26,7);beam(83,26,39);desk(76,50,53);letter(89,43);letter(108,42,'#f6cfab');
      }
      l(ink,[127,8,146,14,165,13]);letter(136,18);letter(153,21,'#efbbad');
      box(130,30,17,22,'#c76d59');disc(130,26,17,10,'#c76d59');r(ink,133,32,11,3);letter(138,46);
    }
    function bakery(){
      windowFrame(12,5,50,35,'square');
      for(let x=10;x<64;x+=6){const c=x%12===10?rose:cream;r(c,x,3,6,8);o(c,x,8,6,6);}
      box(89,0,24,37,wood);disc(74,7,54,47,'#c86e48');box(74,31,54,28,'#c86e48');
      for(let j=0;j<4;j++)for(let x=79+(j%2)*4;x<119;x+=11)r('#e9925a',x,23+j*8,8,5);
      disc(84,22,34,32,'#603e37');r('#603e37',85,37,32,14);
      disc(92,36,18,8,baking?'#ee8b3c':'#9d5b39');if(baking)for(const x of [93,101,106])o('#ffcc53',x,33,5,9);
      beam(75,46,52);beam(75,56,52);
      desk(52,56,27);box(52,46,26,8,'#8a6960');
      if(baking)for(const x of [56,63,70]){o(glint,x,47,6,5);r(ink,x+2,48);r(ink,x+4,50);}
      if(!window.KkulDew?.accent(ctx,'keepsakes-a2',131,4,53,43)){
        for(const y of [21,36]){
          beam(133,y,48);
          for(const x of [135,150,165]){disc(x,y-8,14,9,glint);l(cream,[x+6,y-6,x+4,y-3]);r(cream,x+9,y-5,1,3);}
        }
      }
    }
    function loft(){
      for(let i=0;i<5;i++)r('#bf926b',4,i*7,183);
      windowFrame(19,4,36,36,'round');boat(40,44);
      desk(80,53,43);
      if(!window.KkulDew?.accent(ctx,'keepsakes-a3',83,9,35,37)){cubby(84,10,34);boat(101,44);}
      l(ink,[122,3,142,8,175,7,186,3]);
      for(const [i,c] of [accent,cream,rose,accent].entries()){
        const x=130+13*i,y=i?8:6;for(let j=0;j<8;j++)r(c,x+(j>>1),y+j,9-j);
      }
      disc(135,21,20,20,rose);disc(138,24,14,14,panel,cream);disc(140,26,10,10,wall,cream);
      r(cream,143,22,4,5);r(cream,143,35,4,5);r(light,118,31,9,23);r(accent,118,44,9,8);
    }
    function oak(){
      for(let x=6;x<185;x+=13){r('#85533642',x,3,2,29);r('#ffe4a858',x+2,3,1,29);}
      for(const x of [10,72,131,179]){box(x,0,8,48,wood);r(glint,x+1,1,1,46);}
      windowFrame(23,4,36,36,'round');
      disc(81,1,48,34,'#945c3a');r('#945c3a',82,19,46,27);books(91,29,7);beam(81,29,48);
      desk(84,52,42);acorn(96,44);acorn(112,44);
      if(!window.KkulDew?.accent(ctx,'keepsakes-a4',142,3,33,33)){
        disc(145,6,28,25,'#eab569');disc(142,3,34,13,accent);r(ink,156,1,4,4);
        for(let i=0;i<3;i++)l(wood,[150+i*7,23,153+i*7,20,156+i*7,23]);
      }
    }
    function clouds(){
      windowFrame(13,4,46,35);
      for(const [x,y] of [[74,14],[118,6],[156,9],[8,33]]){
        for(const [a,b,c] of [[-4,0,10],[2,-4,15],[12,1,10]])o(cream,x+a,y+b,c,9);
      }
      for(const [x,y] of [[12,12],[77,27],[146,23],[174,14]]){
        r(wood,x,0,1,y);r(gold,x-1,y-2,3,7);r(gold,x-3,y,7,2);
      }
      if(!window.KkulDew?.accent(ctx,'keepsakes-a5',82,2,44,42)){books(90,32,7);beam(86,32,36);}
      for(const [i,x] of [63,81,105,125].entries())disc(x,40-x%3,25,16,i%2?'#f4e8d5':'#c2b9e1','#947b91');
      disc(80,35,35,17,'#b4a9d2','#947b91');o(light,84,36,23,8);
    }
    function cabin(){
      for(const x of [7,69,128,181]){box(x,0,5,48,wood);for(let y=5;y<47;y+=10)r(glint,x+1,y,2,2);}
      windowFrame(16,1,39,39,'round');windowFrame(140,3,34,34,'round');
      if(!window.KkulDew?.accent(ctx,'keepsakes-b0',77,4,48,54)){
        cubby(82,6,40);desk(78,54,46);
        for(const [x,c,h] of [[87,'#63b197',12],[100,'#9bc7ca',16],[114,'#68afa4',10]])bottle(x,46,c,h);
      }
      beam(12,43,50);for(const x of [17,29,39,52])disc(x-2,38,9,6,x%3?'#7ec4a7':'#5b9daa','#54837c');
    }
    function rainWorks(){
      windowFrame(9,3,49,36,'square');
      if(!window.KkulDew?.accent(ctx,'keepsakes-b1',75,10,55,48)){
        box(77,6,51,43,'#806155');books(91,22,7);beam(76,22,53);
        for(let x=84;x<127;x+=11)bottle(x,44,x%2?'#7da4a9':'#c4cda8',12+x%5);
        beam(75,45,54);desk(76,56,50);
      }
      for(let i=0;i<3;i++)l('#9a7557',[82,3+i,164-i,3+i,164-i,19,152+i,19-i,152+i,25]);
      bottle(152,41,'#7cb0ae',13);
      for(const x of [134,177]){r(ink,x,2,1,10);bottle(x,22,'#84afc6',10);}
      beam(141,42,31);
    }
    function library(){
      windowFrame(13,5,46,34);
      for(const [x,w] of [[76,53],[130,52]]){
        if(window.KkulDew?.accent(ctx,'keepsakes-b2',x,3,w,52,x>100))continue;
        box(x,3,w,50,'#825342');beam(x-1,3,w+2);
        for(const y of [21,39]){books(x+4,y,11);beam(x,y,w);}
        beam(x-1,49,w+2);
      }
      r('#ad5e67',134,18,11,39);r('#8a4a54',134,18,2,39);
      for(const y of [22,28,46,50])r('#f8cd96',135,y,10,2);
      for(const x of [135,138,141,144])r(rose,x,56,1,4);
      desk(78,54,49);disc(91,35,15,12,'#bf7774');l(cream,[92,31,99,41,111,32]);
      l('#b25857',[101,43,111,45,118,41,124,45]);
    }
    function teahouse(){
      windowFrame(15,4,43,34);
      for(const x of [9,51]){r(rose,x,4,8,32);r('#f9b199',x+2,6,3,28);bow(x+4,26,cream);}
      if(!window.KkulDew?.accent(ctx,'keepsakes-b3',78,7,50,50)){
        cubby();desk(78,51,50);
        for(const x of [89,103,117]){disc(x-4,36,10,8,light);r(rose,x-2,37,6);r(cream,x+5,38,2,4);}
      }
      for(let i=0;i<7;i++)disc(137+5*i,9+Math.abs(i-3)*3,9,18,'#f5b399','#bf7465');
      disc(148,24,19,9,light,'#bf7465');o(cream,154,22,6,6);
    }
    function vanity(){
      windowFrame(16,3,43,36);
      for(const x of [10,51]){r(accent,x,0,10,40);r('#876a91',x+1,0,3,39);bow(x+5,24,'#e695ae');}
      if(!window.KkulDew?.accent(ctx,'keepsakes-b4',72,4,42,58)){
        disc(83,5,28,40,'#d79253');box(83,25,28,37,'#d79253');
        disc(86,9,22,32,'#bad0d3');r('#bad0d3',87,24,20,33);r('#f6edd7',90,18,2,35);
        l('#8d8ca3',[102,12,99,18,102,22,100,26]);bow(107,29,'#dd7ba4');
        beam(82,60,30);
      }
      desk(112,55,24);box(113,40,19,10,accent);bow(122,43,'#e5839f');
      o('#ffe8b8',141,6,20,20);o(wall,148,4,17,17);beam(136,36,42);
      bottle(144,35,'#eba896',9);bottle(159,35,'#d4bdd8',12);bottle(171,35,'#be9ee3',8);
    }
    function florist(){
      windowFrame(13,4,46,35);
      for(const x of [6,60,127,181]){
        r(leaf,x,2,1,30);for(let i=0;i<5;i++)o(i%2?leaf:mint,x-2+(i%2?-2:2),3+5*i,5,6);
      }
      if(!window.KkulDew?.accent(ctx,'keepsakes-b5',74,11,54,48)){
        cubby();desk(76,52,53);crock(91,45,'#8ea89e');crock(113,45,wood);
        for(const x of [88,94,110,117])flower(x,35-(x%4),x%2?cream:rose);
      }
      disc(136,4,34,31,leaf,'#52683b');o(wall,141,9,24,21);bow(153,33,'#769f83');
      for(let i=0;i<12;i++){
        const t=i*Math.PI/6;
        flower(153+Math.round(14*Math.cos(t)),19+Math.round(13*Math.sin(t)),[cream,'#f39488','#fbb75b'][i%3]);
      }
      for(const x of [9,20,30,47,58])flower(x,6,x%2?cream:rose);
    }
    floorboards();rug();scenes[id]();
    const plan=layout(id);
    ctx.save();ctx.translate(plan.cup-32,0);tea();ctx.restore();
    ctx.save();ctx.translate(plan.chair-163,0);chair();ctx.restore();
    return true;
  }
  window.KkulInteriors=Object.freeze({has,paint,layout});
})();
