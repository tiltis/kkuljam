/* Pocket objects belong to the existing village save. The scene and the pocket use the same art. */
(() => {
  'use strict';
  // Insects are caught and let go: they have a label but no parcel (the group itself is `bug` in KkulThings).
  const bugGoods={moth:'달무늬 나방',beetle:'꽃무지'};
  const wrapGoods={
    cone:'솔방울',pebble:'물결무늬 돌',mint:'박하 잎',paper:'다 쓴 포장지',
    chime:'솔방울 풍경',tea:'박하차',weight:'돌 문진',press:'꽃갈피',
    petal:'흩날린 꽃잎',melon:'참외',acorn:'도토리',cocoa:'카카오 조각',snowflower:'눈꽃송이',
    juice:'참외 주스',biscuit:'도토리 비스킷',cacao:'따뜻한 코코아',
    'ribbon-rose':'연분홍 공단 리본','ribbon-sky':'하늘색 리본','ribbon-cream':'크림 레이스 리본','frame-piece':'넝쿨무늬 테두리 조각',
    clover:'네잎 클로버',honeycomb:'벌집 조각','honey-tea':'꿀 박하차',maple:'단풍잎',bookmark:'단풍 책갈피',clothespin:'빨래집게',
    'star-shard':'별똥별 조각',stamp:'낡은 우표'
  };
  const goods={...wrapGoods,...bugGoods,strawberry:'밭딸기',jam:'딸기잼',milk:'딸기우유',cake:'딸기 케이크',tinySnail:'콩알달팽이',cap:'물방울버섯',barnacle:'빈 따개비 껍질'};
  const flowers={daisy:'데이지',violet:'제비꽃',poppy:'개양귀비'};
  const wraps={...wrapGoods,...flowers,cookie:'쿠키','paw-cookie':'앞발 쿠키'};
  const isBug=id=>window.KkulThings?.isBug?.(id)??Object.hasOwn(bugGoods,id);
  const wrappable=id=>Object.hasOwn(wraps,id)&&!isBug(id)&&id!=='paper';
  const labels={...goods};
  for(const id of Object.keys(wraps))if(wrappable(id))labels['parcel-'+id]=wraps[id]+' 꾸러미';
  const recipes={
    jam:{needs:['strawberry'],verb:'딸기잼 졸이기',at:'kitchen'},milk:{needs:['strawberry'],verb:'딸기우유 섞기',at:'kitchen'},cake:{needs:['strawberry'],verb:'케이크에 딸기 얹기',at:'kitchen'},
    chime:{needs:['cone','pebble'],verb:'실에 매달기',at:'bench'},weight:{needs:['pebble','paper'],verb:'문진 싸기',at:'bench'},
    press:{needs:['daisy','paper'],verb:'꽃갈피 누르기',at:'bench'},juice:{needs:['melon'],at:'kitchen'},biscuit:{needs:['acorn'],at:'kitchen'},cacao:{needs:['cocoa'],at:'kitchen'},tea:{needs:['mint'],verb:'박하차 우리기',at:'kitchen'},
    'honey-tea':{needs:['honeycomb','mint'],verb:'꿀 박하차 우리기',at:'kitchen'},bookmark:{needs:['maple','paper'],verb:'책갈피 누르기',at:'bench'},
    // The tailor folds a ribbon out of a sheet of used wrapping paper and a scrap from the sewing basket.
    'ribbon-rose':{needs:['paper'],verb:'리본 접기',at:'tailor'},'ribbon-sky':{needs:['paper'],verb:'리본 접기',at:'tailor'},'ribbon-cream':{needs:['paper'],verb:'리본 접기',at:'tailor'}
  };
  const facilities={
    market:{label:'느티나무 교환 수레',place:'square',x:141,y:45,start:9,end:18},
    bench:{label:'솔숲 작업대',place:'forest',x:90,y:60,start:0,end:24},
    library:{label:'버드나무 책방',place:'lake',x:71,y:48,start:10,end:19},
    florist:{label:'온실 꽃가게',place:'garden',x:20,y:38,start:8,end:18},
    tailor:{label:'찻집 옆 옷수선집',place:'cafe',x:109,y:72,start:10,end:19},
    kitchen:{label:'찻집 조리대',place:'cafe',x:67,y:54,start:8,end:20}
  };
  const sites={
    cone:{place:'forest',x:76,y:139},pebble:{place:'shore',x:55,y:193},
    mint:{place:'garden',x:76,y:87},beetle:{place:'garden',x:62,y:70},moth:{place:'hill',x:83,y:74}
  };
  const seasons={'봄':'petal','여름':'melon','가을':'acorn','겨울':'snowflower'};
  function gathering(world){const id=seasons[world.season];return id?{...sites,[id]:{place:'garden',x:84,y:104}}:sites;}
  const edible=['strawberry','jam','milk','cake','berry','cookie','paw-cookie','tea','mint','melon','juice','biscuit','cacao','cocoa','honey-tea','pear','sugar-cube','honeycomb'];
  const drinks=['milk','tea','juice','cacao','honey-tea'];
  const pages=[
    ['연못가에서 만난 것들','조약돌을 물에 적셔 보았다. 마른 돌에서는 안 보이던 흰 줄이 손바닥에 섬처럼 떠올랐다.'],
    ['작업대 옆 낙서','풍경을 달 때는 솔방울과 돌 사이를 조금 띄운다. 그래야 바람이 불 때마다 다른 데를 톡 친다.'],
    ['찻집의 접힌 종이','박하 잎은 손가락으로 살짝만 구긴다. 주전자가 식을 때까지 손에 향이 남았다.']
  ];
  const patterns={
    cone:['..xx...','.xocx..','xococx.','xcococx','.xcocx.','..xox..','...x...'],
    pebble:['.......','..xxx..','.xoocx.','xooccox','xccooox','.xxxxx.'],
    mint:['...xx..','.xxcocx','xcocox.','.xxox..','...x...','..x....'],
    beetle:['..x.x..','...x...','.xoocx.','xoxocox','.xocox.','x.x.x.x'],
    moth:['x....x.','xcxxocx','xocxocx','.cxxx..','.xo.ox.','..x.x..'],
    paper:['..xxxx.','.xcccxx','xoooocx','xcccocx','.xxxxx.'],
    chime:['..xxx..','...x...','..x.x..','.xo.ox.','.co.ox.','..x.x..'],
    weight:['.......','..xxx..','.xcccx.','xocoocx','xxxxxxx'],
    tea:['...x...','..x....','.xxxx..','.xocxx.','.xoc.x.','..xxx..'],
    press:['..xxx..','.xcoox.','.xocox.','.xooox.','.xoxox.','..x.x..'],
    petal:['..xx...','.xcox..','.xoocx.','..xocx.','...xx..'],melon:['..xx...','.xccx..','xococx.','xococx.','.xxxx..'],
    acorn:['..x....','.xxxx..','xcccxx.','.xoox..','..xx...'],cocoa:['.......','.xxxx..','xcocox.','xococx.','.xxxx..'],
    snowflower:['x..x..x','.x.x.x.','..xxx..','xxxxxxx','..xxx..','.x.x.x.','x..x..x'],
    parcel:['..x.x..','.xxcxx.','xocccox','xocccox','xxxxxxx'],
    ribbon:['xx...xx','xcx.xcx','xooxoox','.xoxox.','..xox..','.xo.ox.','.x...x.'],
    'frame-piece':['xxxxxx.','xocoox.','xoxcxox','.xocoox','..xxxx.'],
    clover:['.xx.xx.','xocxocx','xooxoox','.xxoxx.','xooxoox','xocxocx','.xx.xx.'],
    honeycomb:['..xxx..','.xcocx.','xcxoxcx','xoxcxox','xcxoxcx','.xcocx.','..xxx..'],
    'honey-tea':['...x...','..xcx..','.xxxxx.','xoooxxx','xoooxxx','.xooox.','..xxx..'],
    maple:['...x...','.x.o.x.','xxocoxx','.xooox.','xxocoxx','..xox..','...x...'],
    bookmark:['.xxxxx.','xcccccx','xcxoxcx','xcoooxx','xcxoxcx','xcccccx','.xxxxx.'],
    clothespin:['.cc.oo.','.cc.oo.','.xxxxx.','.ccoox.','.ccoox.','.cc.ox.','.xx.xx.'],
    'star-shard':['...x...','..xcx..','..xcx..','xxcooxx','..xox..','..xox..','...x...'],
    stamp:['x.x.x.x','xcccccx','xcxoxcx','xcooocx','xcxoxcx','xcccccx','x.x.x.x']
  };
  const colors={mint:['#485d43','#719857','#b2c77c'],beetle:['#413d32','#697c50','#c5ac66'],
    moth:['#66566c','#bf9da4','#f3dcad'],tea:['#664b3e','#a99267','#d8be85'],paper:['#795d43','#caad7c','#edd5aa'],
    clover:['#3f6b3a','#6ea64e','#c3e08a'],honeycomb:['#8a5a22','#d9a441','#f3d27a'],'honey-tea':['#8a5a22','#d9a441','#f3d27a'],
    maple:['#8a3a22','#d0562e','#f0a04a'],bookmark:['#8a6a48','#d0562e','#f2e2b8'],clothespin:['#8a6238','#efd9a8','#fff6dc'],
    'star-shard':['#2c3a6e','#5a6fb4','#f6e49a'],stamp:['#6b4d46','#4f86bd','#fbf3df']};
  // The seven pixel picture, for callers that need its outline (the pale edge of a rare find).
  const shape=id=>patterns[id]||null;
  function drawItem(ctx,id,x,y,scale=1){
    if(window.KkulOrchard?.sprite(ctx,id,x-scale,y-scale,9*scale))return;
    const key=id.startsWith('parcel-')?'parcel':id.startsWith('ribbon-')?'ribbon':({juice:'tea',biscuit:'cocoa',cacao:'tea'}[id]||id), pixels=patterns[key]||patterns.press;
    const [outline,body,light]=({petal:['#9a6d75','#c09699','#f0c9bb'],snowflower:['#78969c','#c1d4cb','#f0eddd'],melon:['#76824d','#bdac5e','#e9cd83'],
      'ribbon-rose':['#8a3d5e','#e98fb4','#ffc6dc'],'ribbon-sky':['#3f6c94','#7fb6e0','#c9e6fa'],'ribbon-cream':['#8a7656','#eadcbc','#fffaf0']}[id.startsWith('ribbon-')?id:key]||colors[key])||['#615143','#ab8359','#d0b27e'];
    ctx.save();ctx.imageSmoothingEnabled=false;
    pixels.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!=='.'){ctx.fillStyle=v==='x'?outline:v==='o'?body:light;ctx.fillRect(x+i*scale,y+j*scale,scale,scale);}}));
    ctx.restore();
  }
  function icon(id){
    const c=document.createElement('canvas');c.width=28;c.height=28;c.style.cssText='width:28px;height:28px;image-rendering:pixelated;vertical-align:middle;margin-inline-end:6px';
    c.setAttribute('aria-hidden','true');drawItem(c.getContext('2d'),id,3,3,3);return c;
  }
  function restore(s){
    const placed=Array.isArray(s?.placed)?s.placed.filter(p=>displayable(p?.id)&&Number.isFinite(p.x)&&Number.isFinite(p.y)).map(p=>{
      const area=p.area==='garden'?'garden':'home';
      return {id:p.id,area,...placementPoint(area,p.x,p.y)};
    }):[];
    const book=Number.isInteger(s?.book)&&s.book>=0&&s.book<pages.length?s.book:-1;
    return {placed,book};
  }
  const displayable=id=>['chime','weight','press','cone','pebble','tea'].includes(id);
  function placementPoint(area,x,y){
    if(area==='garden'){
      const px=Math.max(3,Math.min(188,x)),py=Math.max(8,Math.min(251,y));
      return KkulIsland.passable(area,px,py)?{x:px,y:py}:KkulIsland.stand(area,px,py);
    }
    return {x:Math.max(14,Math.min(178,x)),y:Math.max(73,Math.min(103,y))};
  }
  function facilityPoint(id,extended){
    const v=facilities[id];if(!v||!extended)return v;
    const f=KkulIsland.features(v.place).find(p=>p.id==='facility-'+id);
    return f?{...v,x:Math.round(f.x+f.width/2),y:Math.round(f.y+f.height*.7)}:v;
  }
  function props(place,world,opt={}){
    const rows=[];
    // The season's blooms are drawn by KkulThings (three of them, each with a stem and a stub once picked).
    for(const [id,v] of Object.entries(gathering(world)))if(v.place===place&&!opt.gathered?.has('find-'+id)&&!window.KkulThings?.draws(place,world,id))rows.push({id,x:v.x-3,y:v.y-4});
    if(place==='home'||place==='garden')for(const v of (opt.craft?.placed||[]).filter(item=>(item.area||'home')===place))rows.push({id:v.id,x:Math.round(v.x)-3,y:Math.round(v.y)-6});
    return rows.map(({id,x,y})=>({x,y,width:8,height:8,depth:y+6,paint:ctx=>drawItem(ctx,id,x,y)}));
  }
  function paint(ctx,place){
    const stamp=window.KkulVillageArt?.stamp;if(!stamp)return;
    if(place==='lake')stamp(ctx,'books',61,37,19,16);
    if(place==='forest'){stamp(ctx,'table',78,51,27,18);drawItem(ctx,'cone',86,51);}
    if(place==='cafe'){stamp(ctx,'tray',59,49,19,9);stamp(ctx,'wardrobe',102,55,17,23);}
  }
  function spots(place,world,extended=true){
    const list=[];
    for(const id of Object.keys(facilities)){const v=facilityPoint(id,extended);if(v.place===place)list.push({id:'craft-'+id,label:v.label,x:v.x,y:v.y,kind:'object',action:'craft',craft:id});}
    for(const [id,v] of Object.entries(gathering(world)))if(v.place===place)list.push({id:'find-'+id,label:goods[id],x:v.x,y:v.y,kind:'object',action:'craft',craft:id});
    return list;
  }
  // What the last change wrote into the book (a first find of any kind), as a sentence to follow the message.
  const pageNote=api=>{const n=api.takePage?.();return n?' '+n:'';};
  const has=(bag,needs)=>needs.every((id,i)=>bag.filter(s=>s===id).length>=needs.slice(0,i+1).filter(s=>s===id).length);
  function exchange(room,needs,adds){
    if(!has(room.bag,needs))return false;
    for(const id of needs)room.bag.splice(room.bag.indexOf(id),1);room.bag.push(...adds);return true;
  }
  const openAt=(f,w)=>w.hour>=f.start&&w.hour<f.end;
  function open(id,api,flash='',bookPage=0){
    const name=facilities[id]?.label||goods[id]||(id==='archive'?'마을 수첩':'내 방에 놓기');
    const panel=api.subpage('craft',name,'bag');
    const text=(what,cls='vv-guide')=>{const p=document.createElement('p');p.className=cls;p.textContent=what;panel.append(p);return p;};
    const btn=(key,label,fn,available=true)=>{const b=api.button('craft-'+key,label,fn,'vv-list-button');b.disabled=!available;panel.append(b);return b;};
    const tell=message=>{const p=text(message,'vv-memory-voice');p.setAttribute('role','status');};
    const world=api.world(),room=api.room();
    function act(label,change){const r=api.change(change);open(id,api,r?label+pageNote(api):'주머니에서 재료를 다시 확인해 주세요.',bookPage);}
    function recipe(kind){
      const r=recipes[kind],label=r.needs[0]==='strawberry'?r.verb+'  ·  밭딸기 1개':goods[kind]+': '+r.needs.map(k=>goods[k]||flowers[k]).join(' + ');
      const b=btn(kind,label,()=>act('주머니에 '+goods[kind]+' 한 개를 담았어요.',s=>exchange(s,r.needs,[kind])),has(room.bag,r.needs));b.prepend(icon(kind));
    }
    const point=facilityPoint(id,true)||gathering(world)[id];
    if(point){
      const picture=document.createElement('canvas');picture.width=96;picture.height=45;
      picture.style.cssText='display:block;width:100%;height:auto;max-height:120px;object-fit:cover;image-rendering:pixelated;margin-bottom:12px';picture.setAttribute('aria-hidden','true');
      const scene=document.createElement('canvas');scene.width=192;scene.height=112;api.preview(scene,point.place);
      picture.getContext('2d').drawImage(scene,Math.max(0,Math.min(96,point.x-48)),Math.max(0,Math.min(scene.height-45,point.y-28)),96,45,0,0,96,45);panel.append(picture);
    }
    if(flash)tell(flash);
    if(gathering(world)[id]){
      panel.prepend(icon(id));text(isBug(id)?'잎 끝에 잠깐 내려앉았어요.':'발치에 손이 닿는 곳이에요.');
      btn('collect',isBug(id)?'살며시 채집하기':'주머니에 담기',()=>{api.change(r=>{r.bag.push(id);return true;});api.finish('주머니에 '+goods[id]+' 한 개를 담았어요.'+pageNote(api));});
      btn('leave','그대로 두기',()=>api.finish(''));return;
    }
    if(id==='archive'){
      for(const [key,f] of Object.entries(facilities))text(f.label+', '+window.KkulWorld.places[f.place]+', '+(key==='bench'?'언제나':f.start+'시부터 '+f.end+'시까지'));
      btn('excerpt',pages[bookPage][0],()=>open('archive',api,pages[bookPage][1],(bookPage+1)%pages.length));
      for(const [key,r] of Object.entries(recipes))text(goods[key]+': '+r.needs.map(k=>goods[k]||flowers[k]).join(' + '));
      return;
    }
    const f=facilities[id],openNow=id==='bench'||openAt(f,world);
    if(!openNow){text(f.start+'시부터 '+f.end+'시까지 문을 열어요.');btn('closed-book','처마에 놓인 마을 수첩',()=>open('archive',api));}
    if(id==='library'){
      if(room.craft.book>=0){const ix=room.craft.book;text(pages[ix][0]);text(pages[ix][1]);btn('return','책 반납함에 넣기',()=>act('책을 반납함에 넣었어요.',s=>{s.craft.book=-1;return true;}));}
      else if(openNow)pages.forEach(([title],ix)=>btn('borrow-'+ix,title+' 빌리기',()=>act('책장을 펼쳤어요.',s=>{s.craft.book=ix;return true;})));
      return;
    }
    if(!openNow)return;
    if(id==='tailor'){btn('change','거울 앞에서 갈아입기',api.wardrobe);for(const key of Object.keys(recipes))if(recipes[key].at==='tailor')recipe(key);return;}
    if(id==='florist'){
      btn('sample','오늘의 꽃 한 송이 받기',()=>act('데이지 한 송이를 종이에 말아 주었어요.',s=>exchange(s,[],['daisy'])));
      btn('garden','옆 화단에 심기',api.garden);return;
    }
    if(id==='market'){
      btn('paper','남는 포장지 한 장 가져가기',()=>act('접어 둔 종이 한 장을 챙겼어요.',s=>exchange(s,[],['paper'])));
      if(world.season==='겨울')btn('cocoa','눈꽃송이를 카카오 조각과 바꾸기',()=>act('카카오 향이 종이 밖으로 새어 나와요.',s=>exchange(s,['snowflower'],['cocoa'])),has(room.bag,['snowflower']));
      btn('trade','조약돌 한 개를 박하 잎으로 바꾸기',()=>act('박하 잎을 건네받았어요.',s=>exchange(s,['pebble'],['mint'])),has(room.bag,['pebble']));
    }else for(const key of Object.keys(recipes))if(recipes[key].at===id)recipe(key);
  }
  function placement(id,api,index=-1,area='home'){
    if(index>=0)area=api.room().craft.placed[index].area||'home';
    const panel=api.subpage('craft',area==='garden'?'정원에 놓기':'내 방에 놓기','bag'),c=document.createElement('canvas');
    c.width=192;c.height=area==='garden'?256:112;c.tabIndex=0;c.setAttribute('aria-label',(area==='garden'?'정원':'내 방')+'에 놓을 자리. 방향키로 옮길 수 있어요.');c.className='vv-preview';c.style.cssText='touch-action:none;max-width:100%;width:100%;image-rendering:pixelated';
    let x=index>=0?api.room().craft.placed[index].x:96,y=index>=0?api.room().craft.placed[index].y:90;
    const base=document.createElement('canvas');base.width=c.width;base.height=c.height;api.previewPlacement(base,area,index);
    ({x,y}=placementPoint(area,x,y));
    const draw=()=>{const brush=c.getContext('2d');brush.clearRect(0,0,c.width,c.height);brush.drawImage(base,0,0);drawItem(brush,id,x-3,y-6);};draw();
    function set(nx,ny){({x,y}=placementPoint(area,Math.round(nx),Math.round(ny)));draw();}
    function move(e){const b=c.getBoundingClientRect();set((e.clientX-b.left)*192/b.width,(e.clientY-b.top)*c.height/b.height);}
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);move(e);};c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))move(e);};
    c.onkeydown=e=>{const delta={ArrowUp:[0,-2],ArrowDown:[0,2],ArrowLeft:[-2,0],ArrowRight:[2,0]}[e.key];if(delta){e.preventDefault();set(x+delta[0],y+delta[1]);}};
    const save=api.button('craft-place','이 자리에 놓기',()=>{const ok=api.change(s=>{if(index>=0){if(s.craft.placed[index]?.id!==id)return false;s.craft.placed[index]={id,x,y,area};}else{if(!exchange(s,[id],[]))return false;s.craft.placed.push({id,x,y,area});}return true;});if(ok)api.finish('');else api.bag();},'vv-soft');
    panel.append(c,save);
  }
  function pocket(row,id,api,showIcon=true){
    if(showIcon&&labels[id]&&!row.querySelector?.('.vv-item-tile'))row.prepend(icon(id));
    const push=(key,label,fn)=>row.append(api.button('craft-'+key+'-'+id,label,fn,'vv-chip'));
    if(wrappable(id)&&api.room().bag.includes('paper'))push('wrap','포장',()=>{api.bag(api.change(s=>exchange(s,[id,'paper'],['parcel-'+id]))?'parcel-'+id:'');});
    if(id.startsWith('parcel-'))push('unwrap','풀기',()=>{api.bag(api.change(s=>exchange(s,[id],[id.slice(7),'paper']))?id.slice(7):'');});
    if(displayable(id)){push('place','내 방에 놓기',()=>placement(id,api));push('garden','정원에 놓기',()=>placement(id,api,-1,'garden'));}
    if(isBug(id)||edible.includes(id))push('use',isBug(id)?'놓아주기':drinks.includes(id)?'마시기':'맛보기',()=>{
      const tasted={strawberry:'한 입 베어 물자 손끝까지 달큰해요.',jam:'병 바닥까지 싹싹. 반짝반짝!',milk:'마지막 한 모금에 딸기 한 조각이 딸려 왔어요.',cake:'코끝에 크림이 콕 묻었어요.',berry:'아우 셔! …어, 이제 좀 달다.',tea:'잔에서 박하 향이 올라와요.',juice:'쭈욱! 입술에 참외 거품이 묻었어요.',cacao:'한 모금 마시니 코끝까지 따끈해요.',mint:'입안이 싸아해요.',
        'honey-tea':'꿀이 먼저 오고 박하가 뒤따라와요.',pear:'한 입 베어 물자 단물이 턱까지 흘러요.','sugar-cube':'입에 넣었더니 사르르 녹아요.',honeycomb:'입안이 끈적하게 달아요.'};
      if(api.change(s=>exchange(s,[id],[])))api.finish(id==='tinySnail'?'손끝에서 풀잎으로 천천히 옮겨 갔어요.':isBug(id)?'펼친 손에서 날아올랐어요.':tasted[id]||'한입 베어 물었어요.');
    });
  }
  function bagFooter(list,api){
    list.append(api.button('craft-archive','마을 수첩',()=>open('archive',api),'vv-list-button'));
    const state=api.room().craft;
    if(state.book>=0)list.append(api.button('craft-read',pages[state.book][0]+' 펼치기',()=>open('archive',api,pages[state.book][1]),'vv-list-button'));
    state.placed.forEach((p,i)=>{list.append(api.button('craft-move-'+i,(p.area==='garden'?'정원의 ':'내 방의 ')+goods[p.id]+' 옮기기',()=>placement(p.id,api,i),'vv-list-button'),
      api.button('craft-reclaim-'+i,goods[p.id]+' 거두기',()=>{api.change(s=>{if(s.craft.placed[i]?.id!==p.id)return false;s.craft.placed.splice(i,1);s.bag.push(p.id);return true;});api.bag();},'vv-chip'));});
  }
  window.KkulVillageCraft=Object.freeze({labels,restore,props,paint,drawItem,shape,spots,gathering,pocket,bagFooter,open});
})();
