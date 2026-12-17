/* An avatar is a set of choices, not a randomly rolled portrait. Every scene uses this stamp. */
(function(){
  'use strict';
  const key='kkuljam.village.avatar.v1';
  const base=Object.freeze({version:1,id:'player',name:'모리',species:'rabbit',fur:'oat',hair:'smooth',face:'round',ears:'natural',eyes:'dot',outfit:'overalls',accessory:'none',expression:'plain'});
  const choices={
    species:{rabbit:'토끼',cat:'고양이',bear:'곰',fox:'여우'},
    fur:{oat:'귀리',chestnut:'밤색',peach:'살구',slate:'잿빛',mint:'쑥빛',snow:'우유'},
    hair:{smooth:'매끈한 털',tuft:'삐죽한 앞머리',wave:'옆으로 넘긴 털'},
    face:{round:'동그란 볼',freckle:'주근깨',patch:'얼룩무늬'},
    ears:{natural:'그대로',fold:'한쪽 접기',small:'작은 귀'},
    eyes:{dot:'콩눈',sleepy:'나른한 눈',bright:'초롱눈'},
    outfit:{overalls:'청멜빵',knit:'보리 니트',dress:'들꽃 원피스',raincoat:'풀잎 우비',pajamas:'줄무늬 잠옷'},
    accessory:{none:'맨머리',ribbon:'딸기 리본',acorn:'도토리 가방',sprig:'새싹 핀'},
    expression:{plain:'평소 얼굴',grin:'싱긋',blush:'발그레',curious:'갸웃'}
  };
  const groups={body:['species','fur'],face:['face','hair','ears','eyes','expression'],clothes:['outfit','accessory']};
  const labels={body:'모습',face:'얼굴',clothes:'옷',species:'어떤 동물?',fur:'털빛',hair:'머리 모양',eyes:'눈매',ears:'귀 모양',outfit:'차림새',accessory:'작은 소품',expression:'평소 표정'};
  const palette={
    oat:['#dec4a0','#bd9b79','#f8e5c3'],chestnut:['#b18265','#8d6357','#e4bc92'],
    peach:['#eeb6a1','#c28f81','#ffdec0'],slate:['#a0a0ac','#76768a','#d8d5d0'],
    mint:['#a7ba9f','#829784','#dce4c7'],snow:['#f2e9d7','#c5bcae','#fff3df']
  };
  const fabric={overalls:['#668e9e','#abc4bd'],knit:['#ac785f','#e1b286'],dress:['#b78089','#eed0ad'],raincoat:['#799873','#c1c992'],pajamas:['#9791ad','#d9cee0']};
  let profile,known=false,hooks,overlay,finishEdit,draft,tab,preview,sheet,tiles=[];
  function sanitize(value){
    const src=value&&typeof value==='object'?value:{},clean={...base};
    for(const field of Object.keys(choices))if(Object.hasOwn(choices[field],src[field]))clean[field]=src[field];
    if(typeof src.name==='string'){
      const name=Array.from(src.name.trim().replace(/[\u0000-\u001f\u007f]/g,'')).slice(0,12).join('');
      if(name)clean.name=name;
    }
    return clean;
  }
  function read(){
    profile={...base};known=false;
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(data&&data.version===base.version&&data.id===base.id){profile=sanitize(data);known=true;}
    }catch(_){}
  }
  function get(){if(!profile)read();return {...profile};}
  function save(data){
    profile=sanitize(data);known=true;
    try{localStorage.setItem(key,JSON.stringify(profile));}catch(_){return false;}
    return true;
  }
  function reset(){
    profile={...base};known=false;
    try{localStorage.removeItem(key);return true;}catch(_){return false;}
  }
  function isNew(){if(!profile)read();return !known;}
  function paint(c,p,pose,step,view){
    const {rect,oval,poly,line}=window.KkuljamCompanions.pixelBrush(c);
    const [fur,shade,cream]=palette[p.fur], ink='#4b3a41', pink='#dda59b', lip='#8f6468';
    const [cloth,trim]=fabric[p.outfit], sleeping=['sleep','bed','lying','nap','loaf'].includes(pose);
    const walking=['move','walk','run'].includes(pose), seated=['sit','seat','crouch','tea','read','picnic','fish','listen','rain'].includes(pose);
    // 'seat' is a lap and knees on a seat; 'crouch' is the moment between standing and sitting.
    // Plain 'sit' (holding a cup, picking something up) keeps its small drop.
    const deep=pose==='seat', half=pose==='crouch';
    const buzz=walking&&(step===1||step===3)?1:0;
    const away=view==='up',side=view==='side';
    const drop=sleeping?2:deep?3:half?2:seated?1:0;
    c.translate(0,drop-buzz);
    // The tail and ear contour remain visible even with the same coat and face markings.
    if(p.species==='fox'){
      poly(shade,[19,23,24,23,28,19,30,15,31,20,30,24,27,27,21,28]);
      poly(cream,[27,20,30,15,31,20,30,22]);
    }else if(p.species==='cat'){
      line(shade,[18,27,23,deep?27:28,27,26,28,21,26,19]);rect(cream,25,19,3,2);
    }else{
      oval(shade,22,23,6,5);oval(p.species==='rabbit'?cream:fur,22,22,5,5);
    }
    // Feet, then clothing, so a walking step survives beneath even a long raincoat.
    // The shared one-pixel contour needs one free row at the edge of the
    // stamp, even when both knees bend or a stride lifts the ear tips.
    const footY=28-drop;
    oval(shade,8-(seated?2:0)-(deep?3:0),footY-(walking&&step===1?2:0),6,3);
    oval(shade,18+(seated?2:0)+(deep?3:0),footY-(walking&&step===3?2:0),6,3);
    oval(fur,8,17,16,deep?10:11);
    if(p.outfit==='dress'||p.outfit==='raincoat'){
      poly(cloth,[10,19,22,19,26,27,24,28,7,28,6,27]);
      if(p.outfit==='dress'){rect(trim,12,23,2);rect(trim,19,26,2);rect('#f5d08a',13,22);}
      else{line(trim,[16,20,16,27]);rect('#e5d397',17,23,1,2);rect(trim,8,26,5);}
    }else{
      oval(cloth,8,18,16,deep?10:11);
      if(p.outfit==='overalls'){
        rect('#e9d6b5',10,19,11,3);rect(cloth,11,19,2,4);rect(cloth,19,19,2,4);
        rect(trim,13,23,6,3);rect(cloth,14,23,4,2);rect('#e4c590',11,22);rect('#e4c590',19,22);
      }else if(p.outfit==='pajamas'){
        rect(trim,9,22,14);rect(trim,9,25,14);rect('#f4d9a6',15,23);rect('#f4d9a6',15,26);
      }else{
        line(trim,[10,20,13,22,17,22,20,20]);rect(trim,10,26,12);
      }
    }
    if(deep||half){
      // Thighs run toward the viewer, so the lap reads wider than a standing body.
      const lap=p.outfit==='dress'||p.outfit==='raincoat'?cloth:p.outfit==='overalls'?trim:cloth;
      oval(lap,6,footY-2,20,5);
      for(const x of deep?[4,21]:[6,19]){
        oval(shade,x,footY-2,7,5);
        oval(fur,x+1,footY-2,5,4);
        rect(cream,x+2,footY,3);
      }
    }
    // Species controls the base silhouette. Ear choices modify those same ears.
    const small=p.ears==='small', fold=p.ears==='fold';
    if(p.species==='rabbit'){
      oval(shade,7,small?5:2,6,small?7:11);oval(fur,8,small?5:2,4,small?6:10);rect(pink,9,small?7:4,2,small?2:5);
      if(fold){oval(shade,19,7,9,6);oval(fur,19,6,8,5);rect(pink,23,9,3);}
      else{oval(shade,18,small?5:1+buzz,6,small?7:12-buzz);oval(fur,19,small?5:1+buzz,4,small?6:11-buzz);rect(pink,20,small?7:3+buzz,2,small?2:6-buzz);}
    }else if(p.species==='bear'){
      oval(shade,small?7:5,small?8:6,small?6:8,7);oval(fur,small?8:6,small?8:6,5,5);rect(pink,small?9:7,9,2,2);
      oval(shade,19,fold?9:small?8:6,small?6:8,6);oval(fur,20,fold?9:small?8:6,5,5);rect(pink,21,fold?11:9,2,2);
    }else{
      const y=small?7:p.species==='fox'?1+buzz:3;
      poly(shade,[5,15,5,y+2,7,y,14,10]);poly(fur,[7,13,6,y+2,8,y+2,12,10]);poly(pink,[7,11,7,y+4,11,10]);
      if(fold){poly(shade,[17,10,24,5,28,11,25,14]);poly(fur,[18,10,24,7,27,11]);}
      else{poly(shade,[17,10,24,y,26,y+1,26,15]);poly(fur,[19,10,24,y+2,24,13]);poly(pink,[21,10,23,y+4,24,11]);}
    }
    oval(shade,4,8,23,14);oval(fur,4,8,22,13);oval(fur,6,7,18,12);
    if(p.hair==='tuft'){
      poly(shade,[10,10,10,6,13,7,13,3,16,6,19,3,19,8,17,11]);
      poly(fur,[11,8,13,8,14,5,16,8,18,5,17,9,14,10]);
    }else if(p.hair==='wave'){
      poly(shade,[7,10,10,7,17,5,23,6,21,9,16,11,13,12,15,9,10,11]);
      line(cream,[10,8,15,6,20,6]);
    }
    c.save();if(side)c.translate(2,0);
    if(!away){
    if(p.face==='patch'){oval(shade,side?7:5,11,8,7);rect(cream,side?9:7,11,2);}
    if(p.species==='fox'){poly(cream,[4,15,9,16,13,18,16,20,19,17,25,15,23,19,18,21,13,21,7,19]);}
    else oval(cream,9,16,13,5);
    function eye(x){
      if(sleeping||pose==='wash'){line(ink,[x-1,15,x,16,x+1,16,x+2,15]);}
      else if(pose==='blink')line(ink,[x-1,15,x+2,15]);
      else if(glad){line(ink,[x-1,16,x,15,x+1,15,x+2,16]);}
      else if(p.eyes==='sleepy'){rect(ink,x-1,14,4);rect(ink,x+1,15);}
      else if(p.eyes==='bright'){oval(ink,x-1,13,4,4);rect('#fff6df',x,13);}
      else {rect(ink,x,14,2,3);rect('#fff5dd',x+1,14);}
    }
    // Eyes low and wide, round cheeks under them, and a small mouth between: the residents' face.
    const glad=pose==='happy'||pose==='hug'||pose==='photo'||p.expression==='grin';
    // Turned to the side the face keeps both eyes. The near eye moves in toward the nose and its cheek narrows,
    // so the head reads as turned a little and never as a face that lost an eye.
    eye(side?10:8);eye(20);rect(pink,side?8:6,17,side?2:3,2);rect(pink,21,17,3,2);
    if(p.expression==='blush'){rect('#d8948a',side?8:5,17,side?3:5,2);rect('#d8948a',20,17,5,2);}
    if(p.face==='freckle'){rect('#946f62',side?8:6,17);rect('#946f62',side?9:8,18);rect('#946f62',21,18);rect('#946f62',23,17);}
    if(p.expression==='curious'&&!sleeping){line(shade,[19,11,22,10]);rect(lip,15,18,2,2);}
    else if(glad&&!sleeping){rect(lip,14,18,3);rect('#e9938d',15,19);}
    else{rect(lip,14,18);rect(lip,16,18);rect(lip,15,19);}
    if(p.species==='cat'){rect(shade,2,16,4);rect(shade,25,17,4);}
    }else{
      line(shade,[8,16,10,18,13,19]);rect(shade,21,17,2);
      if(p.species==='rabbit'||p.species==='bear')oval(cream,12,23,7,5);
      if(p.outfit==='overalls'){line(trim,[11,20,19,24]);line(trim,[19,20,11,24]);}
    }
    c.restore();
    let left=[7,21],right=[21,21];
    if(walking){left[1]+=step===1?-1:0;right[1]+=step===3?-1:0;}
    if(pose==='wave'){right=[24,step?12:14];}
    if(['hug','gift','tea','photo','cook','fish','picnic'].includes(pose)){left=[10,21];right=[23,19];}
    if(pose==='wash'){left=[7,15];right=[20,15];}
    if(sleeping){left=[9,21];right=[17,21];}
    for(const [x,y] of [left,right]){oval(shade,x,y+1,5,4);oval(fur,x,y,5,4);}
    if(p.accessory==='ribbon'){poly('#a86368',[18,8,19,5,23,7,26,4,28,8,24,10,24,12,21,10]);rect('#e7a59a',22,7,3,3);}
    if(p.accessory==='sprig'){line('#577961',[20,11,22,8,25,6]);oval('#819e69',23,4,6,3);oval('#a2bd77',19,5,4,4);}
    if(p.accessory==='acorn'){
      const y=deep?22:23;
      line('#927359',[10,19,19,y+3]);oval('#9d765a',17,y,8,6);rect('#6f5c49',16,y,9,2);rect('#d7aa77',20,y+3,2,2);
    }
    if(pose==='gift'){rect('#ac7a61',22,20,7,5);rect('#edce93',22,19,7,2);rect('#f1d9a6',25,20,1,5);}
    if(pose==='wash'){rect('#eff4e4',6,14,3,2);rect('#acd7d6',22,16,3,2);rect('#eff4e4',24,13,2,2);}
    if(pose==='tea'){rect('#bf8973',22,19,5,4);rect('#f5dfae',23,19,3);}
    if(sleeping){poly('#b9c8b2',[2,24,8,22,21,23,27,25,27,29,4,29]);line('#eef0d3',[4,25,10,24,18,25,25,26]);}
  }
  // The same soft, fill-tinted outline as the residents.
  function outlined(paint){return window.KkuljamCompanions.softEdge(paint);}
  let lastAppearance='',stamps=new Map();
  function draw(ctx,x,y,pose='idle',options={}){
    const p=options.avatar?sanitize(options.avatar):get();
    if(options.pajamas || pose==='pajamas' || options.outfit==='pajamas')p.outfit='pajamas';
    const appearance=[p.species,p.fur,p.hair,p.face,p.ears,p.eyes,p.outfit,p.accessory,p.expression].join('/');
    if(appearance!==lastAppearance){stamps.clear();lastAppearance=appearance;}
    // A shared sit sends the walking pose with a fractional frame: 6.5 is the crouch between
    // standing and sitting, 7.5 is seated. Walking frames are always whole numbers.
    const sent=Number(options.frame);
    if(pose==='move'&&sent>=6&&sent%1!==0)pose=sent>=7?'seat':'crouch';
    const walking=pose==='move'||pose==='walk';
    const step=Math.floor(Number(options.frame)||0)%(walking?4:2);
    const view=options.facing==='up'?'up':['left','right'].includes(options.facing)?'side':'front';
    const key=pose+'/'+step+'/'+view;
    let stamp=stamps.get(key);
    if(!stamp){
      stamp=document.createElement('canvas');stamp.width=stamp.height=32;
      paint(stamp.getContext('2d'),p,pose,step,view);stamp=outlined(stamp);stamps.set(key,stamp);
    }
    const mirror=options.facing?options.facing==='left':options.direction===-1||options.direction==='left';
    ctx.save();ctx.translate(Math.round(x)+(mirror?32:0),Math.round(y));if(mirror)ctx.scale(-1,1);
    ctx.imageSmoothingEnabled=false;ctx.drawImage(stamp,0,0);ctx.restore();
  }
  function el(tag,cls,text){
    const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
  }
  function btn(text,action,cls){const b=el('button',cls,text);b.type='button';b.onclick=action;return b;}
  // The animal choices show the real sprite head in the current coat, so they follow every change.
  function paintTiles(){
    for(const [value,canvas] of tiles){
      const c=canvas.getContext('2d');c.clearRect(0,0,32,22);draw(c,0,0,'idle',{avatar:{...draft,species:value}});
    }
  }
  function stampPreview(){
    paintTiles();
    if(!preview)return;
    const c=preview.getContext('2d');c.clearRect(0,0,32,32);draw(c,0,0,'idle',{avatar:draft});
    preview.setAttribute('aria-label',[draft.name||base.name,choices.species[draft.species],choices.fur[draft.fur],choices.outfit[draft.outfit],choices.accessory[draft.accessory],choices.expression[draft.expression]].join(', '));
  }
  function fittingRoom(){
    const bg=el('canvas','av-room');bg.width=144;bg.height=52;bg.setAttribute('aria-hidden','true');
    const {rect,oval,line}=window.KkuljamCompanions.pixelBrush(bg.getContext('2d'));
    rect('#e6ddbc',0,0,144,39);
    for(let x=3;x<144;x+=12)rect('#e1d7b6',x,0,1,38);
    rect('#ae9379',0,36,144,3);rect('#d3b596',0,39,144,13);
    for(let y=42;y<52;y+=5){rect('#bea382',0,y,144);rect('#bea382',(y*7)%45,y,1,5);rect('#bea382',80+(y*7)%45,y,1,5);}
    // A low clothes rail, a standing mirror, and the mat the animal stands on.
    rect('#826a59',13,12,24,2);rect('#ac8c70',13,14,2,24);rect('#ac8c70',35,14,2,24);
    for(const [x,jacket,hem] of [[17,'#a4b39e','#83988b'],[25,'#c5a1a1','#a78189']]){
      line('#876d5c',[x+3,12,x+3,15,x,18,x+6,18,x+3,15]);
      rect(jacket,x,18,7,8);rect(jacket,x-2,19,11,3);rect(hem,x,25,7);
    }
    rect('#957e66',53,2,38,35);rect('#c3a47e',54,2,36,34);
    rect('#bdd1c9',56,4,32,30);rect('#cfddd1',58,5,19,4);rect('#c8dbd2',56,9,8,7);
    rect('#9b8270',53,37,2,4);rect('#9b8270',89,37,2,4);
    oval('#a88d7d',47,41,50,9);oval('#8daba0',48,40,48,9);oval('#b5c6af',51,41,42,6);
    rect('#c1a484',109,27,18,3);rect('#92765f',110,30,2,10);rect('#92765f',124,30,2,10);
    rect('#a57660',115,21,8,6);rect('#c29175',114,20,10,2);line('#658778',[119,20,118,12,120,8]);
    oval('#809977',111,11,7,4);oval('#90a77e',119,6,7,4);oval('#90a77e',119,13,7,4);
    return bg;
  }
  function renderFields(){
    sheet.replaceChildren();tiles=[];
    for(const field of groups[tab]){
      const group=el('fieldset','av-field'),legend=el('legend','',field==='face'?'얼굴 무늬':labels[field]);
      group.append(legend);
      const row=el('div','av-choices'+(field==='species'?' av-tiles':field==='fur'?' av-swatches':''));
      const current=field==='fur'?el('span','av-current',choices.fur[draft.fur]):null;
      if(current)legend.append(current);
      for(const [value,label] of Object.entries(choices[field])){
        const option=btn(label,()=>{
          draft[field]=value;row.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===option)));
          if(current)current.textContent=label;stampPreview();
        },'av-option');
        option.dataset.avatarField=field;option.dataset.avatarValue=value;option.setAttribute('aria-pressed',String(draft[field]===value));
        if(field==='fur'){
          // A 24 px swatch inside a 44 px press area; the name is read out, not drawn.
          option.classList.add('av-chip');option.textContent='';
          option.setAttribute('aria-label',label+' 털빛');option.title=label;
          const sw=el('i','av-swatch');sw.style.backgroundColor=palette[value][0];sw.style.setProperty('--hi',palette[value][2]);
          option.append(sw);
        }else if(field==='species'){
          option.classList.add('av-tile');option.textContent='';
          const head=el('canvas','av-head-cv');head.width=32;head.height=22;head.setAttribute('aria-hidden','true');
          tiles.push([value,head]);option.append(head,el('span','',label));
        }
        row.append(option);
      }
      group.append(row);sheet.append(group);
    }
    paintTiles();
  }
  function finish(data){
    const ok=data?save(data):true;
    const cb=finishEdit;finishEdit=null;
    if(data)window.dispatchEvent(new CustomEvent('kkul-avatar-change'));
    hooks.close();if(cb)cb(get(),!!data);
    if(!ok)window.dispatchEvent(new CustomEvent('kkul-avatar-session'));
  }
  function back(){
    if(!overlay?.classList.contains('on'))return false;
    finish(isNew()?{...base}:null);
    return true;
  }
  function open(onDone){
    if(!overlay||!hooks)return;
    const first=isNew();draft=get();tab='body';finishEdit=typeof onDone==='function'?onDone:null;
    hooks.open('avatarOv');overlay.replaceChildren();
    // The first-run title belongs to a player who has never saved a look: a saved one reads as the wardrobe.
    const head=el('div','av-head');const title=el('h2','',first?'마을에 이사 오는 날':'내 옷장');
    const cancel=btn(first?'나중에 꾸밀래':'돌아가기',back,'av-back');
    cancel.dataset.avatarDismiss='';head.append(cancel,title);overlay.append(head);
    const mirror=el('div','av-mirror');const frame=el('span','av-frame');
    preview=el('canvas','av-preview');preview.width=preview.height=32;preview.setAttribute('role','img');frame.append(fittingRoom(),preview);mirror.append(frame);
    const form=el('form','av-form');form.noValidate=true;
    const nameLabel=el('label','av-name','마을에서 부를 이름');const input=el('input','');
    input.id='avatarName';input.maxLength=24;input.autocomplete='off';input.value=draft.name;
    input.addEventListener('input',()=>{draft.name=input.value;stampPreview();});nameLabel.append(input);
    const tabs=el('div','av-tabs');tabs.setAttribute('aria-label','옷장 서랍');
    for(const part of Object.keys(groups)){
      const b=btn(labels[part],()=>{tab=part;tabs.querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));renderFields();},'');
      b.dataset.avatarTab=part;b.setAttribute('aria-pressed',String(tab===part));tabs.append(b);
    }
    sheet=el('div','av-sheet');const submit=el('button','av-save',first?'이 모습으로 이사하기':'갈아입기');submit.type='submit';submit.id='avatarSave';
    form.onsubmit=e=>{e.preventDefault();finish(draft);};
    form.append(nameLabel,tabs,sheet,submit);overlay.append(mirror,form);stampPreview();renderFields();
  }
  function mount(config){hooks=config;overlay=document.getElementById('avatarOv');get();}
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null){read();window.dispatchEvent(new CustomEvent('kkul-avatar-change'));}});
  window.KkulAvatar=Object.freeze({mount,open,back,get,draw,reset,isNew});
}());
