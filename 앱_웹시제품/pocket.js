/* A view of the room's actual objects. No separate inventory; the room keeps the list of kinds found so far. */
(() => {
  'use strict';
  const guide=window.KkulPocketGuide;
  const keys=Object.keys(guide.entries).sort((a,b)=>Number(a.startsWith('parcel-'))-Number(b.startsWith('parcel-')));
  // New tabs are only ever appended: the saved choice and the other tabs keep their numbers.
  const cats=['전체','자연','먹거리','소품','꾸러미','곤충'];
  function category(kind){
    if(kind.startsWith('parcel-'))return 4;
    if(['press','weight'].includes(kind))return 3;
    if(KkulThings.isBug(kind))return 5;
    switch(KkulThings.group(kind)){
      case 'seed':case 'flower':case 'leaf':case 'stone':case 'wild':return 1;
      case 'drink':case 'food':return 2;
      default:return kind==='cocoa'?2:3;
    }
  }
  const collectVerb=kind=>KkulThings.pickVerb(kind);
  function open(panel,room,api){
    const {button,el}=api,T=KkulThings;
    const owned=room.things.filter(r=>r.owner==='player'&&(r.at==='pocket'||r.at==='hand'));
    const hand=T.held(room),piles=new Map();
    for(const r of owned){
      // A frame has a particular photo, even when another frame is already in hand.
      const key=r.at==='hand'||r.kind==='print'?r.id:r.kind;
      if(!piles.has(key))piles.set(key,{kind:r.kind,row:r,count:0});
      piles.get(key).count++;
    }
    const objects=[...piles.values()].sort((a,b)=>Number(b.row===hand)-Number(a.row===hand));
    const found=new Set([...(room.found||[]),...owned.map(r=>r.kind)]);
    const catalogue=keys.map(kind=>({kind,count:owned.filter(r=>r.kind===kind).length,unknown:!found.has(kind)}));
    const root=el('section','kp'),heading=panel.previousElementSibling;
    const toggle=button('book-toggle','물건 도감',()=>{
      book=!book;filter=0;render();toggle.focus({preventScroll:true});
    },'kp-toggle');
    heading.classList.add('kp-heading');
    const title=el('span');heading.replaceChildren(title,toggle);
    panel.classList.add('kp-panel');panel.append(root);
    let book=false,filter=0;
    const sprite=(kind,size)=>{
      const art=el('canvas');art.width=art.height=size;
      art.setAttribute('aria-hidden','true');KkulPocketArt.draw(art.getContext('2d'),kind);
      return art;
    };
    function picture(row,size){
      const snap=row?.photoId&&window.KkulKeepsakes?.photo(row.photoId);
      if(!snap?.image||!/^data:image\/(png|jpeg|webp);base64,/.test(snap.image))return;
      const img=el('img','kp-photo');img.alt=snap.title||'함께 찍은 사진';
      img.height=img.width=size;img.src=snap.image;return img;
    }
    function details(target,slot){
      const {kind,row,count}=slot,copy=guide.describe(kind),name=T.label(kind);
      const label=el('div','kp-caption');
      const number=keys.indexOf(kind)+1;
      if(book&&slot.unknown){
        // Not found yet: no name, no story, no way there. Only the outline and where it might be.
        label.append(el('small','','No. '+String(number).padStart(2,'0')+'  ·  '+cats[category(kind)]),el('h3','','???'),el('span','','아직 못 찾음'));
        const shade=el('div','kp-face kp-shade');shade.append(sprite(kind,96),label);
        const clue=el('p','kp-hint',guide.hint(kind));clue.dataset.pocketHint='';
        target.replaceChildren(shade,clue);return;
      }
      label.append(el('small','','No. '+String(number).padStart(2,'0')+'  ·  '+cats[category(kind)]),
        el('h3','',name),el('span','',row&&row===hand?'손에 듦':count?count+'개':'미소지'));
      const face=el('div','kp-face');face.append(picture(row,96)||sprite(kind,96),label);
      const prose=el('p','kp-story',copy?.story||name);prose.dataset.pocketStory='';
      target.replaceChildren(face,prose);
      if(!book){
        const controls=el('div','kp-act');
        if(row===hand)controls.append(button('hand-stow','주머니에 넣기',()=>api.stow(row.id)));
        else controls.append(button('hold-'+kind,'손에 들기',()=>api.take(kind,row.id)));
        if(api.friend)controls.append(button('offer-'+kind,api.friend.name+'에게 주기',()=>api.give(kind,row.id)));
        if(row!==hand)KkulVillageCraft.pocket(controls,kind,api.craftAPI,false);
        target.append(controls);
      }
      if(book&&api.finds.has(kind)){
        const actions=el('div','kp-act');
        actions.append(button('find-'+kind,api.finds.get(kind).where+'에 가서 '+collectVerb(kind),()=>api.seek(kind)));
        target.append(actions);
      }
      if(copy){
        const notes=el('dl','kp-notes');
        notes.append(el('dt','','얻는 곳'),el('dd','',copy.source));
        target.append(notes);
      }
    }
    function render(){
      title.textContent=book?'물건 도감':'내 주머니';
      toggle.textContent=book?'내 주머니':'물건 도감';
      toggle.setAttribute('aria-pressed',String(book));
      root.replaceChildren();
      if(window.KkulMode?.guest)root.append(el('small','kp-guest','놀러 온 동안만 쓸 수 있는 주머니예요.'));
      // A first find made by wrapping or unwrapping is told here, where the player is standing.
      if(api.notice){const line=el('p','vv-memory-voice',api.notice);line.setAttribute('role','status');root.append(line);}
      const all=book?catalogue:objects;
      if(!all.length){
        const empty=el('div','kp-empty');
        const trio=el('div');for(const id of ['pebble','daisy','acorn'])trio.append(sprite(id,id==='daisy'?72:48));
        empty.append(trio,el('h3','','첫 칸엔 뭘 넣을까?'),el('p','','꽃밭에서 꽃을 한 송이 꺾어 봐. 손에 든 꽃은 주머니에 넣어 뒀다가 친구한테 줄 수 있어.'),
          button('empty-guide','어떤 물건이 있을까?',()=>toggle.click()));
        const first=[...api.finds.keys()].find(k=>T.group(k)==='flower')||api.finds.keys().next().value;
        if(first){
          const get=el('div','kp-act');
          get.append(button('first-find',api.finds.get(first).where+'에서 '+T.label(first)+' '+collectVerb(first),()=>api.seek(first)));
          empty.append(get);
        }
        root.append(empty);return;
      }
      const tabs=el('nav','kp-tabs');tabs.setAttribute('aria-label','물건 종류');
      cats.forEach((word,index)=>{
        if(index&&!all.some(s=>category(s.kind)===index))return;
        const b=button('kp-cat-'+index,word,()=>{
          filter=index;render();root.querySelector('[aria-pressed=true]').focus({preventScroll:true});
        },'kp-cat');
        b.setAttribute('aria-pressed',String(index===filter));tabs.append(b);
      });
      const visible=all.filter(o=>!filter||category(o.kind)===filter);
      const grid=el('div','kp-grid'),info=el('section','kp-info');
      info.setAttribute('aria-live','polite');
      let current;
      function choose(b,item){
        current?.setAttribute('aria-pressed','false');current=b;
        b.setAttribute('aria-pressed','true');details(info,item);
      }
      for(const item of visible){
        const {row,kind,count}=item,carried=!!row&&row===hand;
        const b=button('slot-'+(row?.id||kind),'',()=>choose(b,item),'kp-slot');
        b.dataset.pocketKind=kind;if(row)b.dataset.thing=row.id;
        b.setAttribute('aria-pressed','false');
        const hidden=book&&item.unknown;
        if(hidden)b.classList.add('kp-unknown');
        b.title=hidden?'아직 못 찾은 물건':T.label(kind);b.setAttribute('aria-label',b.title+(hidden?'':carried?' 손에 듦':count?' '+count+'개':' 미소지'));
        b.append(picture(row,48)||sprite(kind,48));
        if(carried)b.append(el('span','kp-carry','손'));
        else if(count>1||book&&count)b.append(el('span','kp-count','×'+count));
        grid.append(b);
      }
      for(let i=visible.length;i<5;i++)grid.append(el('span','kp-hole'));
      // The reward paper is not a find: the book counts the same way the new page note does.
      const counted=visible.filter(i=>i.kind!=='paper');
      const bar=el('div','kp-bar');bar.append(tabs,el('span','kp-total',book?'찾은 것 '+counted.filter(i=>!i.unknown).length+' / '+counted.length:visible.reduce((n,i)=>n+i.count,0)+'개'));
      root.append(bar,grid,info);
      const index=Math.max(0,visible.findIndex(s=>s.kind===api.prefer));
      api.prefer=null;
      choose(grid.children[index],visible[index]);
      if(index)grid.scrollTop=grid.children[index].offsetTop-grid.children[0].offsetTop;
    }
    render();
  }
  window.KkulPocket=Object.freeze({open});
})();
