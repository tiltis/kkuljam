/* The board is a finite pile of photographs from the residents' own day. */
(function () {
  'use strict';
  const stampPrefix = 'kkuljam.board.stamp.v1/';
  const sessionStamps = new Map();
  const cast = new Map(KkuljamCompanions.list.map(resident => [resident.id, resident]));
  const comments = {
    mugi:'이거 보려고 화분 뒤에서 고개 쏙 내밀었어.',
    bami:'사진 귀퉁이가 좋다. 책갈피로 써도 돼?',
    nabi:'오른쪽 아래 봐. 내 앞발인 줄 알았네 ㅋㅋ',
    dori:'살짝 기울여 봤어. 사진도 배처럼 뜨나 해서.',
    tori:'흠. 내 모자에 넣어 다니기 딱 좋은 크기.',
    nunu:'옆으로 누워서 봤더니 또 다르게 보여어.',
    bibi:'빛 잘 들었네.',
    dot:'사진 위에 빈 병을 놓아 봤어. 조그맣게 하나 더 보여.',
    podo:'이 장은 접어 두고 싶다.',
    sori:'이제 다 봤어. 작은 데까지 천천히.',
    miyu:'오른쪽이 조금 기울었어. 그래도 빛은 좋네. 이 장은 걸어 둘 만해.',
    jadu:'귀퉁이에 꽃잎 하나만 붙이면 딱이겠다. 붙여 봐도 돼?'
  };
  const marks = [['leaf','잎사귀'],['paw','발도장'],['star','작은 별']];
  const titles = {selfie:'셀카',food:'부엌 사진',landscape:'풍경 사진',scene:'마을 사진'};
  let panel, hooks, posts=[], chosen=0;
  const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  function button(text,action,cls) {
    const b=node('button',cls,text);b.type='button';b.onclick=action;return b;
  }
  function sprite(id) {
    const c=node('canvas','board-face');c.width=c.height=32;c.setAttribute('aria-hidden','true');
    KkuljamCompanions.draw(c.getContext('2d'),id,0,0,'awake');return c;
  }
  function stamp(id) {
    if(sessionStamps.has(id))return sessionStamps.get(id);
    try{return localStorage.getItem(stampPrefix+id)||'';}catch(_){return '';}
  }
  function remember(id,value) {
    sessionStamps.set(id,value);
    try{
      if(!value)localStorage.removeItem(stampPrefix+id);
      else if(KkulKeepsakes.policy().keepsakes)localStorage.setItem(stampPrefix+id,value);
    }catch(_){}
  }
  function reset() {
    sessionStamps.clear();
    try{Object.keys(localStorage).filter(k=>k.startsWith(stampPrefix)).forEach(k=>localStorage.removeItem(k));return true;}catch(_){return false;}
  }
  function drawPost(canvas,post,world) {
    const id=post.residentId;
    const backdrop=post.type==='selfie'?{...world,residents:world.residents.filter(r=>r.id!==id)}:world;
    KkulWorld.draw(canvas,{world:backdrop,place:post.placeId,player:false,frame:0});
    const c=canvas.getContext('2d');
    if(post.type==='selfie'){
      const side=cast.get(id).column%2===1?14:102;
      c.save();c.translate(side,16);c.scale(3,3);KkuljamCompanions.draw(c,id,0,0,'happy');c.restore();
    }else if(post.type==='food'){
      // Keep the background of the actual kitchen in the photo.
      const p=KkuljamCompanions.pixelBrush(c);
      p.oval('#79715d',40,81,110,20);p.oval('#e4dfbd',38,77,112,21);
      p.oval('#f4eccc',43,79,103,15);
      for(const [x,y] of [[56,80],[77,76],[99,81]]){
        p.oval('#9a7256',x,y,22,12);p.oval('#d8aa71',x,y-2,22,11);
        p.oval('#986945',x+8,y+3,6,3);p.rect('#a4754e',x+5,y+1,2,2);p.rect('#a4754e',x+11,y-1,2,2);p.rect('#a4754e',x+15,y+1,2,2);
      }
    }
  }
  function markIcon(key) {
    const c=node('canvas','board-mark');c.width=c.height=18;c.setAttribute('aria-hidden','true');
    const p=KkuljamCompanions.pixelBrush(c.getContext('2d'));
    if(key==='paw'){p.oval('#aa7968',5,8,8,6);[[3,6],[6,3],[10,3],[13,6]].forEach(([x,y])=>p.oval('#aa7968',x,y,3,4));}
    else if(key==='star'){p.poly('#b88d49',[9,1,11,6,17,7,13,10,14,16,9,13,4,16,5,10,1,7,7,6]);}
    else{p.oval('#81a17f',4,3,10,10);p.line('#4f7456',[3,15,8,10,12,6]);}
    return c;
  }
  function render(focus) {
    const nav=node('nav','board-nav');nav.setAttribute('aria-label','게시판 이동');
    nav.append(button('마을 어귀',hooks.close,'board-back'),node('h2','','마을 게시판'));
    panel.replaceChildren(nav);
    const post=posts[chosen];
    if(!post){panel.append(node('p','board-empty',KkulKeepsakes.quiet({shown:true})?'다들 불을 껐네. 게시판도 조용해.':'아직 걸어 둔 사진이 없네.'));return;}
    const world=KkulWorld.snapshot(new Date(post.time),{...hooks.worldOptions(),historical:true});
    const resident=world.residents.find(p=>p.id===post.residentId);
    if(!resident)return;
    const author=node('div','board-author'),by=node('div');
    const place=KkulWorld.places[post.placeId]||world.residents.find(p=>'house:'+p.id===post.placeId)?.homeName||'마을';
    const posted=new Date(post.time);
    const when=(posted.getMonth()+1)+'월 '+posted.getDate()+'일 '+(window.KkulText?window.KkulText.time(posted):posted.toTimeString().slice(0,5));
    by.append(node('strong','',resident.name),node('small','',when),node('small','board-place',place));
    author.append(sprite(resident.id),by);panel.append(author);
    const fig=node('figure','board-print'),art=node('canvas');art.width=192;art.height=112;art.setAttribute('role','img');
    art.setAttribute('aria-label',resident.name+'의 '+(titles[post.type]||'사진')+', '+place);
    drawPost(art,post,world);
    const caption=node('figcaption','',post.label||resident.line||post.activity);
    fig.append(art,caption);panel.append(fig);
    const discussion=node('div','board-discussion');
    const commenter=post.otherId||cast.get(resident.id).companion;
    const commentAt=new Date(post.time).getTime()+(6+cast.get(commenter).column*2)*60000;
    if(commentAt<=Date.now() && !KkulWorld.snapshot(new Date(commentAt),{...hooks.worldOptions(),historical:true}).quiet){
      const line=node('p','board-comment'),text=node('span');
      const seen=world.residents.find(r=>r.id===commenter);
      const remark=post.type==='food'&&commenter==='tori'?'왼쪽 거 내 모자랑 똑같다. 저건 남겨 줘.':comments[commenter];
      text.append(node('strong','',cast.get(commenter).name),document.createTextNode(' '+(((seen?.place===post.placeId&&seen?.partner===resident.id)?seen.line:'')||remark)));
      line.append(sprite(commenter),text);discussion.append(line);
    }
    const stamps=node('div','board-stamps');stamps.setAttribute('role','group');stamps.setAttribute('aria-label','이 사진에 도장 남기기');
    const selected=stamp(post.id);
    for(const [key,label] of marks){
      const b=button(label,()=>{remember(post.id,stamp(post.id)===key?'':key);render('stamp-'+key);},'board-stamp');
      b.id='board-stamp-'+key;b.prepend(markIcon(key));b.setAttribute('aria-pressed',String(selected===key));stamps.append(b);
    }
    discussion.append(stamps);panel.append(discussion);
    const pages=node('nav','board-pages');pages.setAttribute('aria-label','사진 넘기기');
    function step(delta){chosen+=delta;render('heading');}
    const prev=button('앞 사진',()=>step(-1),'');prev.disabled=chosen===0;
    const next=button('다음 사진',()=>step(1),'');next.disabled=chosen===posts.length-1;
    const visit=button(resident.name+' 만나러 가기',()=>{const here=KkulWorldSocial.context(resident.id);if(here)hooks.visit(here.placeId,resident.id);},'board-visit');
    pages.append(prev,visit,next);panel.append(pages);
    if(focus==='heading'){caption.tabIndex=-1;caption.focus({preventScroll:true});}
    else if(focus)document.getElementById('board-'+focus)?.focus({preventScroll:true});
  }
  function open() {
    hooks.open('boardOv');panel=document.getElementById('boardOv');
    posts=KkulWorldSocial.feed().filter(p=>cast.has(p.residentId) && Number.isFinite(Number(new Date(p.time)))).slice(0,6);chosen=0;render();
  }
  window.KkulBoard={mount(config){hooks=config;},open,reset};
}());
