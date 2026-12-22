/* A strawberry bed lives in the village save. Elapsed time is sampled on use.
   No alarms, background clocks, penalties, or duplicated inventory. */
(() => {
  'use strict';
  const pals={drop:'여울',leaf:'한잎',cloud:'뭉실',star:'별콩'};
  const foods={strawberry:'밭딸기',jam:'딸기잼',milk:'딸기우유',cake:'딸기 케이크'};
  const styles={plain:'우윳빛',meadow:'풀잎',berry:'산딸기',moon:'달밤'};
  const floor={plain:'참나무',maple:'꿀단풍',ash:'자작나무'};
  const known=(set,v,otherwise='')=>typeof v==='string'&&Object.hasOwn(set,v)?v:otherwise;
  const isFood=id=>!!known(foods,id);
  const minutes=60000, bloom=8*minutes, ripe=20*minutes;
  function restore(raw){
    const t=raw?.plot;
    const when=Number.isSafeInteger(t?.when)&&t.when>0?t.when:0;
    const plot={when,amount:Number.isInteger(t?.amount)&&t.amount>=0&&t.amount<=3?t.amount:3,water:t?.water===true};
    return {plot,pal:known(pals,raw?.pal),wall:known(styles,raw?.wall,'plain'),floor:known(floor,raw?.floor,'plain'),drape:known(styles,raw?.drape,'plain')};
  }
  function stage(state,now=Date.now()){
    const b=state?.plot;
    if(!b)return 'fruit3';
    if(!b.amount)return 'soil';
    const age=b.when?Math.max(0,now-b.when)+(b.water?bloom:0):ripe;
    return age<bloom?'seed':age<ripe?'flower':'fruit'+b.amount;
  }
  function grow(room,action,now=Date.now()){
    const data=room.orchard??=restore(), b=data.plot,phase=stage(data,now);
    if(action==='plant'&&phase==='soil'){
      data.plot={when:now,amount:3,water:data.pal==='drop'};return true;
    }
    if(action==='water'&&!b.water&&['seed','flower'].includes(phase)){b.water=true;return true;}
    return false;
  }
  function snapshot(room){
    const s=room.orchard||restore();
    return [s.plot.when,stage(s)].join('/');
  }
  function harvest(room,expected,place,day){
    if(place!=='cafe'||snapshot(room)!==expected||!stage(room.orchard).startsWith('fruit'))return null;
    const t=window.KkulThings;
    const previous=t.stow(room),fruit=t.pick(room,{kind:'strawberry',place},day);
    if(!fruit)return null;
    (room.orchard??=restore()).plot.amount--;
    return {previous,fruit};
  }
  // At commit the original item must still belong to the player and be in the hand or on that table.
  function eat(room,id,place,inHand){
    const r=window.KkulThings.byId(room,id);
    if(!r||r.owner!=='player'||r.at!==(inHand?'hand':place))return null;
    if(!isFood(r.kind)&&window.KkulThings.group(r.kind)!=='food')return null;
    room.things=room.things.filter(x=>x!==r);
    return r;
  }
  const berryLines={
    tori:['꼭지 봐. 얘도 모자를 썼어.','내 쪽이 좀 더 동그랗다. 바꿔 줄까?','이 꼭지, 말려서 모자에 달아도 돼?'],
    mugi:['잎 아래 보이지? 끝까지 빨갛게 익었어.','꼭지 쪽부터 먹어 봐. 끝이 제일 달아.','냄새부터 맡아 봐야지. 음, 봄 냄새.'],
    miyu:['내가 한 입 먹을까 봐 그래? …조금은 그래.','난 한 입만. …그 한 입이 조금 컸지?','잎 끝 하나까지 반듯하네. 어디서 골랐어?'],
    jadu:['많이 셔? 내가 먼저 먹어 볼까?','신 쪽은 내가 맡을게. …으으, 눈이 안 떠져!','제일 좋은 걸 나한테 줬네. 반은 네 거야.'],
    sori:['여기까지 향이 먼저 왔어.','천천히 먹으니까… 씨 하나까지 씹힌다.','들고 가는 길에 향이 다 날아갈까 봐 걱정이야.'],
    bibi:['반짝반짝. 물에서 건진 것 같아!','앗, 혀 빨개졌다! 너도 봐 봐.','파도 모양 그릇에 담아야지!'],
    dot:['씨가 바깥에 있어. 안 간지러울까?','씨는 세다가 그만뒀어. 맛있어서.','이만한 딸기엔 씨가 몇 개나 될까?'],
    nabi:['여기다 생크림 한 점만 올리면…','마지막 한 입은 네 거. 난 부스러기 담당!','케이크에 올릴까? 그때까지 남아 있으면.'],
    bami:['편지에 이 향도 넣고 싶어.','…우리 입가에 똑같이 묻었어.','고마워. 꼭지 모양을 그려 둬야지.'],
    podo:['그림책에서 본 딸기랑 똑같아.','딱 반씩이네. 마지막 장도 반씩 읽을까?','책 덮고 먹어야겠다. 한 방울만 떨어져도 큰일이야.'],
    nunu:['통통하다. 살짝 기대면… 안 되겠지?','음… 한 입 먹자마자 잠이 다 깼어.','이거 베고 자면 베개가 분홍색 되겠다.'],
    dori:['초록색 돛이 달렸잖아!','우리 동시에 먹자. 하나 둘… 벌써 먹었어?','내 주머니에 쏙 들어가! 찌그러지기 전에 꺼내야지.']
  };
  const tasting={
    jam:['숟가락에 비친 우리 얼굴 봐. 빨개.','빵 끝에까지 듬뿍 발랐어.','뚜껑까지 핥을 뻔했네.'],
    cake:['딸기 한 알을 정확히 반으로 자르다니.','어, 코끝에 크림 묻었어. 거기 말고 옆!','크림이 콧수염처럼 붙었잖아.'],
    milk:['잔 밑에 딸기가 쏙 가라앉았네.','우유 수염 생겼다! 내 얼굴도 그래?','마지막 한 모금에 딸기가 제일 많아.']
  };
  function response(who,kind,how){
    if(!isFood(kind)||!berryLines[who])return '';
    const name=foods[kind],taste=tasting[kind];
    if(how==='home'&&kind==='milk')return '잔 밑에 빨갛게 가라앉은 거 봐. 한 번 저어 줄까?';
    if(how==='kept')return kind==='strawberry'?'네가 고른 거야. 꼭지가 별 모양이지?':'네가 준 '+name+' 여기 있어. 꺼내 줄까?';
    if(kind==='strawberry')return berryLines[who][how==='give'?2:how==='eat'?1:0];
    const choice=['tori','dot','podo','sori'].includes(who)?0:['miyu','bami','nunu','mugi'].includes(who)?2:1;
    if(how==='eat')return taste[choice];
    if(how==='give')return kind==='cake'?['와, 딸기 한 알이 꼭 왕관 같아.','나… 초부터 꽂아도 돼?','크림 안 무너지게 살살 가져갈게.'][choice]:
      kind==='jam'?['잼병 뚜껑이 내 손에 딱 맞네.','내일 아침 빵은 두 장이다!','고마워. 한 숟갈씩 아껴 먹어야지.'][choice]:
      ['흔드니까 딸기가 눈처럼 내려.','오! 분홍 수염 만들어 볼까?','두 손으로 감싸니까 시원해.'][choice];
    return ['저 딸기 조각 좀 봐. 하트 모양이야.','딸기 냄새가 여기까지 나!','어느새 이렇게 맛있는 걸 만들었대.'][choice];
  }
  function night(who,kind,gift){
    if(!isFood(kind))return '';
    if(gift)return '아까 네가 준 '+foods[kind]+' 생각나서 웃었어. 고마워. 잘 자.';
    if(kind==='strawberry'&&who==='jadu')return '우리 딸기 나눠 먹을 때 내 표정 봤지. 그래도 신 쪽은 내가 맡을게. 잘 자.';
    if(kind==='strawberry'&&who==='tori')return '아까 딸기 꼭지, 꼭 조그만 모자 같았지. 잘 자.';
    return ({strawberry:'아까 딸기 나눠 먹은 거 생각났어. 손끝에 아직 달콤한 냄새 나.',jam:'아까 같이 먹은 잼 생각나. 달콤했지.',milk:'우리 딸기우유 마시던 거 생각났어. 분홍 수염도.',cake:'케이크 나눠 먹을 때 묻은 크림, 생각하니까 또 웃겨.'})[kind]+' 잘 자.';
  }
  // Hand-drawn 24px sprites. Graphics are stored as rows to work offline in a WebView and file://.
  const palette={"o":"#593846","b":"#ab4251","r":"#df4552","p":"#ff7271","c":"#ffaba2","q":"#ffe2bd","w":"#fffcef","u":"#ffe267","y":"#f6ac43","d":"#ac603b","t":"#e28c58","h":"#f7c477","s":"#9461a3","v":"#ca9dc9","l":"#f4d6f7","g":"#39735a","m":"#68ae58","n":"#b8e875","k":"#446183","a":"#50a6b9","i":"#81e1ed","e":"#c3f6f6","z":"#c8c3e0","j":"#826058"};
  const sprites={"strawberry":["........................","........................","............oooo........","...........ogmnno.......",".......oooogmngo.oo.....","......onmmogmgooonno....","......ognnmmgmmmnmgo....","......ooggmmmgmggoo.....",".....ocppgngrgnpppro....","....ocppppgrrrgppprro...","....oppwwppprrrurrrro...","...oppwwwpurprrrrrurbo..","...oppwppprrrrurrrrrbo..","...opppuprrurrrrrruubo..","....oprrrrrrrrrurrrbo...","....oprurrurrrrrrrrbo...",".....orrrurrurrrurbo....","......orrprrrrrrrbo.....",".......orrrurrurbo......","........orrprrbbo.......",".........orbbboo........","..........obbo..........","...........oo...........","........................"],"jam":["........................","........................",".......oooooooooooo.....","......orrccrrccrrcco....",".....orrccrrccrrccrro...",".....occwwccwwccwwcco...",".....orrccrrccrrccrro...","....orrccrrccrrccrrcco..",".....obbrrbbrrbbrrbbo...","......oddddddddddddo....",".....ocwwpppppppprrro...","....ocwwrrrrrrrrrrrbbo..","....ocwrrrrqqqqqrrrrbo..","....ocprrqqwwwwwqqrrbo..","....ocprqwwwmgmwwwqrbo..","....ocprqwwprrrbwwqrbo..","....ocprqwwwrrrwwwqrbo..","....ocprrqqwwrwwqqrrbo..","....ocrbrbrqqqqqrrrbbo..","....ocbrrrrrrrrrrrbbbo..",".....oppbbbbbbbbbbbbo...","......occccccccccrbo....",".......oooooooooooo.....","........................"],"cake":["........................","........................","........................",".............ooo........","...........oommno.......","..........ogmgoo........",".........ocpppro........","........opwuprrbo.......",".......owpprrubwwo......","......owwwrrrbwqwwo.....",".....owwwwwwwwwwqqqo....","....owwqqwwqqwwqqwwqo...","...owwwwwwwwwwwwwwwwqo..","...ohhwutthwuthhwuttto..","...ohuwuuhhuuuhhhuuhdo..","...owwwwccwwwwccwwwwqo..","...owppprrrpprrrprrpqo..","...ohwwwwwwwwwwwwwwwdo..","...ohhuuhhhuuuhhuhhhdo..","...ohuhhhhhhhhhhhhhtdo..","....oqqwwwwwwwwwwwqqo...",".....ozzzzzzzzzzzzzo....","......ooooooooooooo.....","........................"],"milk":["........................","...............oo.......","..............orro......","..............oqwo......",".........oooooorpo......","........oeeeeeerreo.....",".......owiwwwwwwieao....",".......oaiiiaiiieaao....","........oeewwwwwaao.....","........oewpcccceao.....",".......oewwcwwwqqeao....","......oewwwwwwwwqqeao...","......oewccpcccpcceao...","......oewcccpccpcceao...","......oewccccmgccceao...","......oewccprrrbpcaao...","......oewccprurbccaao...","......oewcpcrrbpccaao...","......oewcccpccpccaao...","......oeicppppcppcaao...","......oeiiiieeeeiaaao...",".......owaaaaaaaaiio....","........ooooooooooo.....","........................"],"cap":["........................","........................","........................","........................","........................","........................","...........oooo.........","..........otttho........","........oohwwhhtoo......",".......othwwhhhttdo.....","......ohhhhhhtttttdo....",".....otuhthttdtttttdo...","....otuhhhtttddtttttdo..","....ottttttddddddjdddo..",".....oddjjjqqqjjjjjdo...","......ooohqwwwqdoooo....","........otqwwwqto.......",".......ohqwwwwqtdo......",".......ohqwwwwqqdo......",".......otqwwwwwqdo......","........ohhqqqtdo.......",".........ohhttto........","..........ooooo.........","........................"],"tinySnail":["........................","........................","........................","........................","........................","........................","........................","........................","........................",".................o...o..",".......oooo.....odo.odo.",".....oottthoo...oho.oho.","....oqhhttthto..ohooho..","...othtddddtttooqwwwqo..","...ohhddhhhtdtoqwwwwwqo.","..othdtqddhtdtqwwowwoqo.","..othdthhdhtdtqqwcpwcqo.","..othddttthddtqqqwwqqto.","...otdddddddtqqqqqqqto..","....ottttttqqqqqqqqto...","...oqqqqqqqqqqqqqhto....","..oqhhhhtttttttttoo.....","...oooooooooooooo.......","........................"],"barnacle":["........................","........................","........................","........................","........................","........................","........................","........................","........................",".............ooo........","............ohwwo.......","........ooooqodhho......",".......oqwwhwodqqto.....","......oqoddqhwwwhhto....","......ohdddqwqwqhhto....",".....owqhhwhqwqhwwhto...",".....ohqwwqhqwhhqqtto...","....owhwqhhqwhthqtthto..","....oaajjtttjjttttjjao..","...oaeeaakkkkaaaakaak...","....oeeeaaaaaaiiiaak....",".....ooieeeaaiaaaao.....",".......ooooooooooo......","........................"],"pal-leaf":["........................","........................","........................","...........kk......k....","......kkkkkggk..kkknk...",".....knnnmkkmgkknnmgk...",".....kgmnnmmgmnnmmgk....","......kkggmmgmgggkk.....","........kkkkgkkkk.......",".......kknnnnnnnkk......","......knnwwwnnnnmmk.....",".....knnwnnnnnnnnmmk....",".....knnnnnnnnnnnnmk....","....knnnnnnnnnnnnnmmk...","....knnnwwwwwwwwwnmmk...","....knwwowwwwwwowwwmk...","....knwwowwwwwwowwwmk...","...kmmwccwwwdwwwccwmnk..","....kmnwwwwwwwwwwwnmk...",".....kmmnwwwwwwwnmmk....","......kkmmmnnnmmmkk.....",".......kmmgkkkgmmk......","........kkk...kkk.......","........................"],"pal-cloud":["........................","........................","........................","........................","........................","........................","........................","........................","..........kkkkk.........",".........kqwwwwk........",".....kkkkqwwwwwqkk......","....kwwwwwwwwwwwwwk.....","...kwwwwwwwwwwwwwwwk....","...kqwwwwwwwwwwwwwqwk...","...kkwwwwwwwwwwwwwwkk...","..kwwwwowwwwwwwowwwwwk..","..kwwwwoowwwwwoowwwwwk..","..kqwwccwwwdwwwwccwwqk..","...kqwwwwwwwwwwwwwwqk...","....kqwqqwwwwwwqqwwqk...",".....kqzzzqqqqzzzzqk....","......kkkzqqqzkkkkk.....",".........kkkkk..........","........................"],"pal-star":["........................","........................","........................","........................","........................","...........kk...........","..........kuuk..........",".........kuwwuk.........",".........kuwwuk.........","........kuwwwuyk........",".....kkkkuwwwuykkkk.....","....kuuuuuuuuuuyuuuk....","...kuwuwuuuuuuuuuuyyk...","..kuuwwuuuuuuuuuuuuyyk..","...kyuuuouuuuuuouuuyk...","....kyuuouuuuuuouuyk....",".....kyuccuuduuccyk.....","......kyuuuuuuuuuk......","......kyuuuuuuuuuyk.....","......kyuuyyyyyuuyk.....",".....kuuuyykkyyuyyk.....",".....kuyyyk..kyyyyk.....","......kkkk....kkkk......","........................"],"pal-drop":["........................","........................","........................","........................","............k...........","...........kek..........","..........keik..........",".........kewiik.........","........kewwiiik........",".......kewweiiiak.......","......kewweiiiiiak......",".....keweiiiiiiiiak.....","....keweiiiiiiiiiaak....","....keiiieeeeeeeiiak....","...keeiewwwwwwwwweiak...","...keiewowwwwwwoweiak...","...kiiwwowwwwwwowwiak...","..kaiiwccwwddwwccwiaak..","...kiiewwwwwwwwwweiak...","....kiaieewwwwweiaak....",".....kiaaiiiiiiaaak.....","......kkaaaaaaaakk......","........kkkkkkkk........","........................"],"pal-cat":["........................","........................","........................","........................","........................",".....kk..........kk.....","....kqqk........khhk....","....kqpqkkkkkkkkhphk....","....kqppqwwwwwwhpphk....","....kqppwwwwwwhhphhk....","....kwwwwwwwwwhhhhhk....","...kwwwwwwwwwwwhhhhtk...","...kwwowwwwwwwwowhhtk...","...kwwowwwwwwwwowwwqk...","...kwwccwwddwwwwccwqk...","....kwwwwwwwwwwwwwqkk...",".....kqhwwwwwwwwhqkktk..","....khhthhwwwwhhhtkkhhk.","....khhhtthhhhthhtkkhtk.","....kthhwwwqqwwhhtthhtk.",".....khqwqwqqwqqhttttk..","......kqqqqkkqqqkkkkk...",".......kkkk..kkk........","........................"]};
  const cache=new Map();
  function sprite(ctx,id,x,y,size,shut=false,flip=false){
    if(!Object.hasOwn(sprites,id))return false;
    const key=id+(shut?'!':'');
    let img=cache.get(key);
    if(!img){
      img=document.createElement('canvas');img.width=img.height=24;
      const b=img.getContext('2d');
      sprites[id].forEach((row,j)=>{
        for(let i=0;i<24;i++){
          const v=row[i];if(v==='.')continue;
          const eye=shut&&v==='o'&&id.startsWith('pal-');
          b.fillStyle=palette[eye&&sprites[id][j+1]?.[i]==='o'?(id==='pal-star'?'u':'w'):v];
          b.fillRect(i,j,eye&&sprites[id][j+1]?.[i]!=='o'?2:1,1);
        }
      });
      cache.set(key,img);
    }
    ctx.save();ctx.imageSmoothingEnabled=false;
    if(flip){ctx.translate(2*x+size,0);ctx.scale(-1,1);}
    ctx.drawImage(img,x,y,size,size);ctx.restore();return true;
  }
    // The hanging fruit is also its tap target. One fruit per day, at the same tree.
  function branch(world,found){
    if(world.season==='겨울'||found?.has('find-branch-pear'))return;
    const tree=window.KkulIsland?.features('cafe')?.find(f=>f.id==='pear-tree');
    if(!tree)return;
    const x=tree.x+tree.width-9,y=tree.y+26;
    return {id:'find-branch-pear',kind:'object',label:'배나무',action:'shake',craft:'pear',x,y,
      facing:'left',approach:KkulIsland.stand('cafe',x+10,y+13)};
  }
  function drawPear(ctx,world,tick,options){
    const o=branch(world,options.gathered);if(!o)return;
    const t=options.shaking?Math.max(0,Math.min(1,(performance.now()-options.shaking)/460)):0;
    const sway=Math.round(Math.sin(t*Math.PI*5)*2);
    ctx.fillStyle='#5b6f36';ctx.fillRect(o.x-4,o.y-9,5+sway,2);
    ctx.fillStyle='#a0d760';ctx.fillRect(o.x-3+sway,o.y-10,3,2);
    ctx.fillStyle='#885138';ctx.fillRect(o.x+sway,o.y-8,1,5);
    const drop=t>.4?Math.round((t-.4)*18):0;
    window.KkulThings?.drawItem(ctx,'pear',o.x-3+sway,o.y-4+drop);
    if(t>0&&t<1){
      ctx.fillStyle='#b3c856';ctx.fillRect(o.x-5-sway,o.y-6+Math.round(t*20),3,1);
      ctx.fillRect(o.x-10+sway,o.y-8+Math.round(t*11),2,2);
    }
  }
  // Sit on a real bloom, including the white flowers that precede fruit.
  function flutter(ctx,place,world,tick,options){
    if(!tick||world.quiet||!['봄','여름'].includes(world.season)||world.weather!=='맑음'||!['garden','cafe'].includes(place))return;
    const farm=place==='cafe',b=farm?bed():window.KkulThings?.wild(place,world).find(p=>!options.gathered?.has(p.id)&&window.KkulThings.group(p.kind)==='flower');
    if(!b||farm&&stage(options.orchard)!=='flower')return;
    const phase=tick%126,rest=phase<27,angle=rest?0:(phase-27)/99*Math.PI*2;
    const x=b.x+(farm?20:0)+Math.round(Math.sin(angle)*21),y=b.y-(farm?1:13)-Math.round((1-Math.cos(angle))*12+Math.sin(angle*4)*3);
    const w=rest?(phase%17===0?2:1):tick%2+1;
    ctx.fillStyle='#9c5b3a';ctx.fillRect(x,y,1,3);
    ctx.fillStyle='#ffcf60';ctx.fillRect(x-w,y-1,w,3);ctx.fillRect(x+1,y-1,w,3);
    ctx.fillStyle='#fffab3';ctx.fillRect(x-1,y,1,1);ctx.fillRect(x+1,y,1,1);
  }
  const tricks={drop:'여울이가 딸기밭에 물을 줘요.',leaf:'한잎이는 풀숲에 숨은 물건을 찾아요.',cloud:'뭉실이가 비 오는 날 작은 우산을 펴요.',star:'별콩은 해가 지면 길을 밝혀요.'};
  function bed(){
    return window.KkulIsland?.features('cafe').find(x=>x.id==='veg-patch');
  }
  function spot(room){
    const b=bed();if(!b)return;
    const x=b.x+(b.width>>1), y=b.y+(b.height>>1);
    return {kind:'object',label:'여울이네 딸기밭',id:'berry-bed',action:'farm',x,y,facing:'down',
      approach:KkulIsland.stand('cafe',x+3,b.y-7)};
  }
  function drawBed(ctx,place,world,tick,options){
    if(place!=='cafe')return;
    drawPear(ctx,world,tick,options);
    const b=bed();if(!b)return;
    const {x,y}=b,phase=stage(options.orchard);
    const amount=phase.startsWith('fruit')?Number(phase.at(-1)):0;
    function rect(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
    const panel=(dx,dy,w,h,c)=>rect(c,x+dx,y+dy,w,h);
    panel(1,4,40,9,'#693b31');panel(2,4,38,8,'#a25537');
    for(let i=0;i<8;i++)panel(3+i*5,6+i%3,2,1,'#d9894c');
    if(phase==='soil'){
      for(let i=0;i<3;i++)panel(5+13*i,8,6,2,'#72382d');
      return;
    }
    for(let i=0;i<3;i++){
      const bx=x+7+i*13,by=y+(i===1?8:9);
      rect('#285338',bx-5,by-2,10,3);rect('#48843e',bx-5,by-4,4,3);
      rect('#b5de5b',bx-4,by-4,3,1);rect('#3b7938',bx+1,by-6,5,4);
      rect('#9cd75c',bx+2,by-6,4,2);rect('#648f3a',bx,by-3,1,3);
      if(i<amount)sprite(ctx,'strawberry',bx-7,by-11,14);
      else if(phase==='flower'){
        rect('#fffdeb',bx-1,by-8,3,6);rect('#fffdeb',bx-3,by-6,7,2);
        rect('#efad32',bx-1,by-6,3,2);
      }
    }
    if(tick>0&&amount&&tick%52<7&&!world.quiet){
      const bx=x+8+13*(Math.floor(tick/52)%amount);
      rect('#fff7a9',bx-1,y-4,3,1);rect('#fffce5',bx,y-6,1,5);
    }
  }
  // A follower takes its path from actual foot positions; no separate NPC or second collision body.
  let trail=[],lastStep=0,sequence=0,here='',follower=null;
  function trace(place,pos,state,walking,quiet,reduced,others=[]){
    const J=window.KkulJourney;if(!J)return null;
    const outdoor=J.outdoor(place),zone=outdoor?'island':place,feet=J.global(place,pos.x,pos.y);
    const t=performance.now(),pal=state?.pal||'';
    if(zone!==here||Math.hypot((trail[0]?.x??feet.x)-feet.x,(trail[0]?.y??feet.y)-feet.y)>36){
      trail=[];follower=null;here=zone;
    }
    if(!trail.length||Math.hypot(trail[0].x-feet.x,trail[0].y-feet.y)>3){
      lastStep=t;
      trail.unshift({...feet,t,step:sequence++});trail.length=Math.min(trail.length,28);
    }
    if(!pal)follower=null;
    else{
      const pt=trail.find(p=>Math.hypot(p.x-feet.x,p.y-feet.y)>=19);
      let target=pt;
      if(!target||!walking&&t-lastStep>550){
        const dx=(follower?.x??feet.x-1)<feet.x?-20:20;
        for(const [x,y] of [[dx,4],[-dx,4],[dx,-10],[-dx,-10],[0,17],[0,-27]]){
          if(others.some(p=>Math.abs(p.x-pos.x-x)<20&&Math.abs(p.y-pos.y-y)<20))continue;
          const local=outdoor?J.locate(feet.x+x,feet.y+y):{place,x:feet.x+x,y:feet.y+y};
          if(outdoor?!KkulIsland.passable(local.place,local.x,local.y):local.x<9||local.x>182||local.y<50||local.y>109)continue;
          target={x:feet.x+x,y:feet.y+y};break;
        }
      }
      const to=target||{x:feet.x-16,y:feet.y+8};
      const gain=!follower||reduced?1:Math.min(1,1-Math.exp(-(t-follower.t)/85));
      const fx=follower?.x??to.x,fy=follower?.y??to.y;
      follower={x:fx+(to.x-fx)*gain,y:fy+(to.y-fy)*gain,t,pal};
    }
    return {trail,follower,t,rest:quiet||reduced,walking};
  }
  function tracks(ctx,place,options,world,tick,actors){
    const state=options.traces,J=window.KkulJourney;if(!state||!J)return;
    const origin=J.global(place,0,0),out=J.outdoor(place),cold=world.season==='겨울'||world.weather==='눈';
    const I=window.KkulIsland,map=out&&I.terrain(place),T=I.kinds;
    function dot(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
    if(out)flutter(ctx,place,world,tick,options);
    if(out&&!state.rest){
      ctx.save();
      for(let i=2;i<state.trail.length;i++){
        const mark=state.trail[i],age=state.t-mark.t;
        const x=Math.round(mark.x-origin.x),y=Math.round(mark.y-origin.y);
        if(x<0||x>=I.width||y<0||y>=I.height||age>4000)continue;
        const terrain=map[x+I.width*y];
        if(cold&&!(mark.step%2)){
          const side=((mark.step>>1)%2)*4-2;
          ctx.globalAlpha=(1-age/4000)*.58;
          dot('#779298',x+side,y,2,2);dot('#eff9ed',x+side,y+2,2,1);
        }else if(!cold&&age<560&&(terrain===T.grass||terrain===T.light||terrain===T.tall)){
          ctx.globalAlpha=.93-age/700;
          const sway=Math.round(age/90),dir=mark.step%2?1:-1;
          dot('#608836',x+dir*(5+sway),y-2,2,1);dot('#c3df5f',x+dir*(5+sway),y-3,1,1);
        }
      }
      ctx.restore();
    }
    // Reflections are clipped to the local water mask, never to a path or dock.
    if((place==='lake'||place==='shore')&&options.player!==false){
      const px=Math.round(options.position.x),py=Math.round(options.position.y);
      for(let j=1;j<19;j++){
        const x=px+Math.round(Math.sin((tick+j)*.65)),y=py+j;
        const width=j<6?6:j<15?10:7;
        for(let i=-width;i<=width;i++){
          if(x+i<0||x+i>=192||y<0||y>=256)continue;
          const k=map[y*192+x+i];
          if(k===T.water||k===T.sea||k===T.deep)dot(j%5===0?'#eafdeb61':'#283d5360',x+i,y,1,1);
        }
      }
    }
    if(place==='homes'){
      const nap=world.quiet||world.weather==='비';
      sprite(ctx,'pal-cat',47,58,18,nap||tick%48===28);
    }
    const f=state.follower;if(!f)return;
    const x=Math.round(f.x-origin.x),y=Math.round(f.y-origin.y),h=out?256:112;
    if(x<-10||x>202||y<0||y>h+20)return;
    const sleeping=world.quiet||options.action==='sleep';
    const hop=state.rest||sleeping?0:Math.round(Math.sin(tick*(state.walking ? .87 : .37))*(state.walking?2:1));
    const spriteSize=19;
    if(f.pal==='star'&&(world.quiet||world.slot==='evening')){
      ctx.save();ctx.fillStyle='#ffe29322';
      for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(x,y-7,12+i*6,0,2*Math.PI);ctx.fill();}
      ctx.restore();
    }
    if(f.pal==='leaf'&&out&&tick&&!world.quiet){
      const find=window.KkulThings?.wild(place,world).find(p=>!options.gathered?.has(p.id)&&Math.hypot(p.x-x,p.y-y)<44);
      if(find){
        const dy=tick%12<6?0:1;
        dot('#fff398',find.x-2,find.y-13+dy,5,1);
        dot('#fffbd5',find.x,find.y-15+dy,1,5);
      }
    }
    actors.push({y:y-.5,paint:()=>{
      dot('#62494448',x-6,y-1,12,2);dot('#62494435',x-4,y+1,8,1);
      sprite(ctx,'pal-'+f.pal,x-10,y-spriteSize+hop+(sleeping?1:-1),spriteSize,sleeping||tick%38===26,x>options.position.x);
      if(out&&f.pal==='cloud'&&world.weather==='비'){
        dot('#6b5154',x-8,y-18+hop,1,13);dot('#b2564d',x-10,y-18+hop,20,2);
        dot('#f68266',x-8,y-21+hop,16,3);dot('#ffd466',x-4,y-23+hop,8,6);
        dot('#fdf0a6',x-6,y-20+hop,2,1);
      }
    }});
  }
  const fabrics={meadow:['#bbd69a','#598765','#fff4ba'],berry:['#f5baba','#b75c5b','#fff0cf'],moon:['#979dc9','#59587d','#ffe8a1']};
  function skin(ctx,state,close=false){
    if(!state)return;
    const start=close?15:3,end=close?105:189,bottom=close?78:32,plank=close?90:49;
    const color=fabrics[state.wall];
    if(color){
      ctx.save();ctx.globalAlpha=.72;ctx.fillStyle=color[0];ctx.fillRect(start,0,end-start,bottom);
      ctx.globalAlpha=.64;
      for(let y=4;y<bottom-3;y+=10){
        for(let x=start+4+y%4*3;x<end-2;x+=14){
          ctx.fillStyle=color[1];ctx.fillRect(x,y,2,2);
          ctx.fillStyle=color[2];ctx.fillRect(x-1,y,1,2);ctx.fillRect(x,y-1,2,1);
          if(state.wall==='moon')ctx.fillRect(x,y+2,1,1);
          if(state.wall==='meadow'){ctx.fillStyle=color[1];ctx.fillRect(x+1,y+2,1,2);ctx.fillRect(x-1,y+2,2,1);}
        }
      }
      ctx.restore();
    }
    if(state.floor!=='plain'){
      ctx.save();ctx.beginPath();
      ctx.moveTo(start,plank);ctx.lineTo(end,plank);ctx.lineTo(close?120:192,close?150:112);ctx.lineTo(0,close?150:112);ctx.clip();
      ctx.fillStyle=state.floor==='maple'?'#ac532354':'#ffffe47a';ctx.fillRect(0,plank,192,70);ctx.restore();
    }
  }
  function drapes(ctx,state,close=false){
    const fabric=fabrics[state?.drape];if(!fabric)return;
    const y=close?10:6,h=close?51:35;
    for(const x of (close?[16,59]:[5,48])){
      for(let j=0;j<h;j++){
        const w=(close?9:7)-Math.round(Math.sin(j/h*Math.PI)*3);
        const l=x+(x>40?(close?9:7)-w:0);
        ctx.fillStyle=fabric[1];ctx.fillRect(l,y+j,w,1);
        ctx.fillStyle=fabric[0];ctx.fillRect(l+1,y+j,w-2,1);
        ctx.fillStyle=fabric[2];ctx.fillRect(l+2,y+j,1,1);
        if(j%10===3){ctx.fillRect(l+1,y+j,w-2,1);ctx.fillRect(l+2,y+j+1,1,1);}
        if(j===h-3||j===Math.floor(h*.58)){ctx.fillStyle='#ffe096';ctx.fillRect(l-1,y+j,w+2,2);}
      }
    }
  }
  let frame=null;
  function bedside(ctx,look){
    if(!look)return;
    const os=look.ornaments||[];
    if(look.orchard?.pal)sprite(ctx,'pal-'+look.orchard.pal,46,93,18,true);
    const flower=os.find(r=>KkulThings.group(r.kind)==='flower');
    if(flower){
      ctx.fillStyle='#805145';ctx.fillRect(96,85,7,8);ctx.fillStyle='#acd4c7';ctx.fillRect(97,85,5,7);
      ctx.fillStyle='#557346';ctx.fillRect(99,80,1,6);
      KkulThings.drawItem(ctx,flower.kind,96,75);
    }
    const photo=os.find(r=>r.kind==='print'&&r.photoId);
    const source=photo&&window.KkulKeepsakes?.photo?.(photo.photoId)?.image;
    if(!source?.startsWith('data:image/')){frame=null;return;}
    if(!frame||frame.src!==source){
      const cur=frame=new Image();
      cur.onload=()=>{if(cur===frame)window.refreshScene?.(false);};cur.src=source;
    }
    if(frame.complete&&frame.naturalWidth)ctx.drawImage(frame,81,11,20,12);
  }
  window.KkulOrchard=Object.freeze({pals,tricks,branch,foods,styles,floor,isFood,restore,stage,snapshot,grow,harvest,eat,response,night,sprite,spot,drawBed,trace,tracks,skin,drapes,bedside});
})();
