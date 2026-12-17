/* The village scrapbook. The only personal topics a resident can remember are
   labels the player explicitly asks them to keep. No device data enters here. */
(function () {
  'use strict';

  const prefix = 'kkuljam.village.scrapbook.v1/';
  const defaults = {keepsakes:true, personal:false, chat:false};
  const kinds = {photo:'사진', letter:'편지', gift:'선물', moment:'함께한 날', topic:'기억해 둔 이야기'};
  const placeNames = {square:'마을 광장',garden:'정원',shore:'포구',hill:'언덕',home:'내 방'};
  const topicNames = {talk:'발표 이야기',paper:'논문 이야기',talkDone:'마친 발표',paperDone:'제출한 논문',
    tea:'차를 좋아함',sea:'바다를 좋아함',rain:'빗소리를 좋아함'};
  const topicLines = {
    talk:'저번에 네가 해 준 발표 이야기, 문득 생각났어.', paper:'지난번 논문 얘기 듣던 때가 생각났어.',
    talkDone:'발표 마쳤다고 알려 준 날이 생각났어.', paperDone:'논문 냈다고 했었지. 오늘 종이 넘기다가 네 생각이 났어.',
    tea:'네가 차 좋아한다고 한 게 생각났어.', sea:'네가 바다 좋아한다고 했잖아. 오늘 물빛이 참 예쁘더라.',
    rain:'빗소리 좋아한다고 했지. 오늘은 창가 자리를 남겨 뒀어.'
  };
  const voices = {
    mugi:['화분 사이에 앉아 네 편지를 폈어. 잎 그림자가 글자 위에서 자꾸 흔들려.','내 왼쪽 잎이 먼저 알아봤어. 화분 옆에 둘래.','햇빛 드는 창틀에 우리 자리도 조금 있어.'],
    bami:['편지지 접힌 데를 귀에 대 보니 사각 소리가 나. 네 글씨도 천천히 읽었어.','내 귀에 대 보니까 좋은 소리가 나는 것 같아.','찻잔 받침 두 개 꺼냈어.'],
    nabi:['답장 쓰다가 앞발 자국 하나 찍었어. 저 동그란 점은 마침표가 아니라 내 발이야.','내가 좋아하는 자리에 둘게. 거긴 햇볕이 제일 오래 있거든.','지금 내 옆자리 폭신함이 딱 좋아.'],
    dori:['네 편지를 폈더니 내 손수건하고 꼭 같은 크기야. 잘 펴서 읽었어.','파란 손수건으로 받칠게. 잘 어울리지?','손수건 두 번 접으면 작은 방석이 돼. 여기.'],
    tori:['모자를 벗고 딱 앉아서 읽었어. 편지 읽는 나, 제법 근사했을걸.','기울어진 모자도 바로 썼어. 두 손으로 받을게!','내 모자는 오늘도 좀 삐뚤어졌어.'],
    nunu:['베개에 편지를 기대 놓고 천천히 읽었어. 종이 냄새가 좋더라아.','머리맡에 살짝 둘래. 깼을 때 또 보게.','푹신한 쪽 남겨 뒀어.'],
    bibi:['네 편지 다 읽고 종이배 옆에 세워 뒀어. 오늘 포구에 작은 돛이 하나 더 생겼네.','창문 옆 평평한 자리가 좋겠다. 고마워.','옆자리 비어 있어.'],
    dot:['가방 안주머니에 넣어 두고 오래 읽고 싶어. 오늘은 내 가방도 우체통이네.','내 작은 가방에 네 자리가 하나 생겼어.','가방 내려놓고 여기 앉아 있을게.'],
    podo:['끝까지 읽고 창밖을 한 번 봤어. 이렇게 네 글씨가 우리 집까지 왔구나.','책장 한 칸을 비워 볼게. 꺼내 보기에 딱 좋은 높이야.','잠깐 창밖을 같이 봐도 좋아.'],
    sori:['첫 줄부터 천천히 따라갔어. 마지막 줄까지 걸어오니 네 옆에 온 것 같아.','내 걸음으로 천천히, 소중히 옮길게.','천천히 와도 좋은 자리야.'],
    miyu:['네 편지는 거울 앞에 세워 두고 읽었어. 글씨가 반듯해서 좋더라.','거울 옆 선반에 반듯하게 세워 둘게. 매일 보이게.','창가 의자 하나 비워 뒀어.'],
    jadu:['네 편지는 꽃밭 옆에 앉아서 읽었어. 다 읽고 나니까 종이에서 꽃 냄새가 나더라.','고마워. 리본 상자 맨 위 칸에 둘게. 열 때마다 보이게.','네 자리 옆에 작은 꽃 한 송이 놓아 뒀어.']
  };
  const fallback = new Map();
  let getOptions = () => ({}), openRecords;
  const isResident = id => Object.hasOwn(voices,id);
  const name = id => window.KkuljamCompanions?.list.find(p=>p.id===id)?.name || '마을';
  const cut = (v,n) => typeof v==='string' ? v.trim().slice(0,n) : '';
  const stamp = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  function read(key) {
    if (fallback.has(key)) return fallback.get(key);
    try {return JSON.parse(localStorage.getItem(prefix+key));} catch (_) {return null;}
  }
  function write(key,value) {
    try {
      if (value===null) localStorage.removeItem(prefix+key);
      else localStorage.setItem(prefix+key,JSON.stringify(value));
      fallback.delete(key);
      return true;
    } catch (_) {fallback.set(key,value);return false;}
  }
  function keys() {
    const result=new Set(fallback.keys());
    try {
      for(let i=0;i<localStorage.length;i++) {
        const key=localStorage.key(i);
        if(key?.startsWith(prefix))result.add(key.slice(prefix.length));
      }
    } catch (_) {}
    return Array.from(result);
  }
  function policy(){
    const flags=read('policy')||{};
    return Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,typeof flags[k]==='boolean'?flags[k]:v]));
  }
  function setPolicy(changes){
    window.KkulDialogue?.cancel();
    window.KkulSocial?.closeField();
    const next=policy();
    for(const k of Object.keys(next)) if(typeof changes?.[k]==='boolean') next[k]=changes[k];
    return write('policy',next);
  }
  function participants(item){
    if(!isResident(item.resident))return [];
    const shared=item.from==='together' && ['photo','moment'].includes(item.kind) && Array.isArray(item.participants);
    return shared ? [...new Set([item.resident,...item.participants.filter(id=>typeof id==='string' && isResident(id))])] : [item.resident];
  }
  function items(resident){
    return keys().filter(k=>k.startsWith('item/')).map(read)
      .filter(i=>i && (isResident(i.resident)||i.resident==='') && Object.hasOwn(kinds,i.kind) && (!resident || participants(i).includes(resident)))
      .sort((a,b)=>b.at-a.at||b.id.localeCompare(a.id));
  }
  function entered(item){
    const key='item/'+item.id, saved=write(key,item);
    return {...item,saved};
  }
  function add(info){
    if(!info || !Object.hasOwn(kinds,info.kind) || info.kind==='topic' || !policy().keepsakes)return null;
    const resident=info.resident||'';
    if(resident && !isResident(resident))return null;
    const source=cut(info.source,220);
    if(source){
      const match=items(resident).find(i=>i.source===source);
      if(match)return {...match,saved:!fallback.has('item/'+match.id)};
    }
    const item={id:stamp(),resident,at:Date.now(),kind:info.kind,title:cut(info.title,90)||kinds[info.kind],
      text:cut(info.text,600),place:cut(info.place,48),action:cut(info.action,60),
      from:['me','friend','together'].includes(info.from)?info.from:'together'};
    const group=participants(info);
    if(group.length>1)item.participants=group;
    if(source)item.source=source;
    if(typeof info.image==='string' && info.image.length<=160000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(info.image))item.image=info.image;
    if(info.shot===0 || info.shot===1){item.shot=info.shot;item.media=info.media==='selfie'?'selfie':'photo';}
    if(item.media==='selfie' && info.artVersion>=2)item.artVersion=Math.min(info.artVersion|0,9);
    if(info.reply)item.reply=cut(info.reply,400);
    return entered(item);
  }
  function theme(text){
    if(typeof text!=='string'||/자해|자살|죽고|싶지\s*않|기억하지|잊어|대신|친구[가의]|동료[가의]|동생[이의]|싫어|안\s*좋아|좋아하지\s*않/.test(text))return '';
    if(/발표.{0,8}(?:마쳤|마치고|끝냈|끝났)/.test(text))return 'talkDone';
    if(/논문.{0,8}(?:제출했|제출하고|냈어|냈다)/.test(text))return 'paperDone';
    if(/발표/.test(text))return 'talk';
    if(/논문/.test(text))return 'paper';
    if(/(?:빗소리|빗물 소리).{0,8}좋아/.test(text))return 'rain';
    if(/바다.{0,8}좋아/.test(text))return 'sea';
    if(/(?:홍차|녹차|허브차|따뜻한 차|차를|차가).{0,8}좋아/.test(text))return 'tea';
    return '';
  }
  function remember(id,text,source){
    const topic=theme(text);
    if(!policy().personal || !isResident(id) || !topic)return null;
    const previous=items(id).find(i=>i.kind==='topic'&&i.topic===topic);
    // Only the messages intentionally entrusted to the resident belong here.
    const sources=Array.from(new Set([...(previous?.sources||[]),previous?.source,cut(source,220)].filter(Boolean)));
    return entered({id:previous?.id||stamp(),resident:id,kind:'topic',topic,title:topicNames[topic],
      from:'me',text:'',at:Date.now(),sources});
  }
  function previousItem(resident,personal=true){
    const options=policy(), today=new Date().toDateString();
    const older=items(resident).filter(i=>new Date(i.at).toDateString()!==today);
    return (personal && options.personal && older.find(i=>i.kind==='topic')) ||
      (options.keepsakes && older.find(i=>['photo','moment','gift'].includes(i.kind))) || null;
  }
  function rememberValue(resident,topic,value,source){
    if(!policy().personal || !isResident(resident) || !['nickname','taste'].includes(topic))return null;
    if(typeof value!=='string'||!value.length||value.length>28)return null;
    const prior=items(resident).find(i=>i.kind==='topic'&&i.topic===topic);
    const sources=[...new Set([...(prior?.sources||[]),cut(source,220)].filter(Boolean))];
    return entered({id:prior?.id||stamp(),resident,kind:'topic',topic,value,
      title:(topic==='nickname'?'불러 줄 이름: ':'좋아하는 것: ')+value,text:'',from:'me',at:Date.now(),sources});
  }
  function callback(item,resident=item?.resident){
    if(!item || !participants(item).includes(resident))return '';
    if(item.kind==='topic'&&item.value)return item.topic==='nickname'?item.value+'! 그냥 한번 불러 봤어.':item.value+' 좋아한다고 했지.';
    if(item.kind==='topic')return (topicLines[item.topic] || '')+' '+voices[resident][2];
    const place=placeNames[item.place] || (item.place?.startsWith('house:')?'집':'마을');
    if(item.kind==='photo')return item.from==='friend'?'지난번에 네게 보낸 사진이 문득 생각났어.':place+'에서 같이 찍은 사진, 나도 가끔 꺼내 봐.';
    if(item.kind==='gift')return item.from==='friend'?'저번에 네게 건넨 '+item.title+' 생각이 났어.':'네가 건네준 '+item.title+', 볼 때마다 네 생각이 나.';
    return place+'에서 같이 있던 날 생각나? '+voices[resident][2];
  }
  function recall(id){return isResident(id)?callback(previousItem(id),id):'';}
  function sharedMoment(key,resident){
    if(!policy().keepsakes||!isResident(resident)||!key)return null;
    const item=read('item/'+key);
    return item?.from==='together'&&['photo','moment'].includes(item.kind)&&participants(item).includes(resident)?item:null;
  }
  function give(resident,title,place){
    if(!isResident(resident))return '';
    const reply=voices[resident][1];
    add({resident,title,text:reply,kind:'gift',from:'me',place});
    return reply;
  }
  function sendLetter(resident,value){
    const text=cut(value,400);
    if(!isResident(resident)||!text)return '';
    const addressed=/발표|논문|연구|잠이|힘들|걱정|지쳐|불안|고마워|죽고|자살|자해/.test(text);
    const reply=addressed?window.KkulDMVoice?.reply(resident,{kind:'text',text})?.text:undefined;
    const answer=reply||voices[resident][0];
    add({resident,kind:'letter',title:name(resident)+'에게 쓴 편지',text,reply:answer,from:'me'});
    return answer;
  }
  function world(){
    const options=getOptions()||{};
    /* While a watch reading is still on its way the village keeps its normal timetable. */
    return {pending:!!options.pending,state:window.KkulWorld?.snapshot(new Date(),{...options,pending:false})};
  }
  /* quiet() answers "is it a quiet hour". New messages wait (hold) while a reading is pending, but nothing is shown as quiet for it. */
  function quiet(options){
    const {pending,state}=world(), hour=new Date().getHours();
    const hours=state ? state.quiet : window.KkulWorld?.quietAt ? window.KkulWorld.quietAt(new Date()) : hour>=22||hour<6;
    return hours || (pending && options?.shown!==true);
  }
  /* gentle() is what the player agreed to let sleep records soften: near the usual bedtime, or the morning after a
     short night. It is empty without that consent, and nothing in it is ever shown or said to the player. */
  function gentle(){return world().state?.gentle||{};}
  function forget(id){
    window.KkulDialogue?.cancel();
    window.KkulSocial?.closeField();
    const item=read('item/'+id);
    if(!item)return true;
    let cleared=true;
    for(const resident of participants(item)){
      if(window.KkulDMStore?.forgetMemory?.({...item,resident})===false)cleared=false;
    }
    const removed=write('item/'+id,null);
    window.KkulThings?.forgetFrame?.(id);
    return removed && cleared;
  }
  function reset(){
    window.KkulDialogue?.cancel();
    let ok=true;
    for(const key of keys()) if(!write(key,null))ok=false;
    window.KkulThings?.forgetFrame?.();
    return ok;
  }
  const node=(tag,cls,text)=>{
    const n=document.createElement(tag);if(cls)n.className=cls;
    if(text!=null)n.textContent=text;return n;
  };
  function button(label,fn,cls='km-link'){
    const b=node('button',cls,label); b.type='button';b.onclick=fn;return b;
  }
  function open(panel,initial='album',onBack=()=>{},worldView={}){
    let selected=worldView.photoId||'',screen=selected?'detail':initial,filter='',confirming=false,message='';
    function go(next){
      screen=next;confirming=false;message='';render();
      panel.querySelector('h2')?.focus({preventScroll:true});
    }
    function back(){
      if(screen==='detail')go('album');
      else if(screen==='chats')go('settings');
      else if(screen==='settings'&&initial!=='settings')go('album');
      else onBack();
      return true;
    }
    function render(){
      const wrap=node('section','km-book');
      const tools=node('div','km-tools');
      tools.append(button('◀ 돌아가기',back));
      if(screen==='album')tools.append(button('기억 설정',()=>go('settings')));
      const item=selected && read('item/'+selected);
      const title=node('h2','km-title',screen==='settings'?'기억 설정':screen==='chats'?'대화 보관함':screen==='detail'&&item?item.title:'추억 서랍');
      title.tabIndex=-1;wrap.append(tools,title);
      const status=node('p','km-message',message);status.setAttribute('role','status');
      if(screen==='settings'){
        const choices=[
          ['keepsakes','함께한 날을 추억에 보관','함께한 활동과 사진, 주고받은 편지와 선물을 이 기기에 간직해요.'],
          ['personal','부탁한 이야기를 주민이 기억','문자에서 내가 보낸 말을 눌러 맡길 수 있어요. 발표나 논문 준비, 취향처럼 내가 고른 주제만 기억해요.'],
          ['chat','일대일과 단체 대화 보관','켜 둔 동안 친구와 주고받은 메시지와 반응을 이 기기에 남겨요. 밤 문자는 창을 닫으면 사라져요.']
        ];
        const settings=policy();
        for(const [key,label,hint] of choices){
          const row=node('label','km-switch'), copy=node('span','');
          copy.append(node('strong','',label),node('small','',hint));
          const input=node('input','');input.type='checkbox';input.checked=settings[key];input.dataset.memorySetting=key;
          input.onchange=()=>{
            const ok=setPolicy({[key]:input.checked});
            status.textContent=!ok?'저장 공간을 쓸 수 없어 이번 창에만 적용했어요.':input.checked?'앞으로 여기에 남길게요.':'새로 남기지 않을게요. 전에 남긴 것은 아래에서 볼 수 있어요.';
          };
          row.append(copy,input);wrap.append(row);
        }
        wrap.append(button('보관한 대화 열기',()=>go('chats'),'km-rowlink'));
        if(openRecords)wrap.append(button('이전에 남긴 기분과 걱정 보기',openRecords,'km-rowlink'));
        const topics=items().filter(i=>i.kind==='topic');
        const section=node('div','km-topics');section.append(node('h3','','주민에게 맡긴 이야기'));
        if(topics.length)section.append(node('p','km-muted','잊어주기를 누르면 그 이야기를 맡긴 문자와 주민의 관련 안부도 함께 지워요.'));
        if(!topics.length)section.append(node('p','km-muted','아직 맡긴 이야기가 없어요.'));
        for(const topic of topics){
          const row=node('div','km-topic');row.append(node('span','',name(topic.resident)+', '+topic.title.replace(' · ',': ')),
            button('잊어주기',()=>{const ok=forget(topic.id);message=ok?'이 이야기를 지웠어요.':'이 기기의 삭제를 확인하지 못했어요.';render();}));
          section.append(row);
        }
        wrap.append(section);
        if(window.KkulDialogue){const settings=node('div','km-dialogue');wrap.append(settings);window.KkulDialogue.settings(settings);}
      }else if(screen==='chats'){
        const threads=window.KkulDMStore?.archivedThreads()||[];
        for(const thread of threads){
          const group=node('details','km-thread');group.append(node('summary','',window.KkulThings.josa(name(thread.id),'과','와')+' 나눈 문자'));
          for(const m of thread.messages)group.append(node('p','', (m.from==='me'?'나':name(thread.id))+': '+m.text));
          group.append(button('이 대화 지우기',()=>{const ok=window.KkulDMStore.reset(thread.id);message=ok?'이 대화를 지웠어요.':'삭제 상태를 확인하지 못했어요.';render();}));
          wrap.append(group);
        }
        const circles=window.KkulGroup?.rooms(true)||[];
        for(const circle of circles){
          const section=node('details','km-thread');section.append(node('summary','',circle.label+' 단체 대화'));
          for(const m of KkulGroup.history(circle.id,true))section.append(node('p','',(m.from==='me'?'나':name(m.from))+': '+m.text));
          section.append(button('이 단체 대화 지우기',()=>{message=KkulGroup.reset(circle.id)?'단체 대화를 지웠어요.':'삭제 상태를 확인하지 못했어요.';render();}));
          wrap.append(section);
        }
        if(!circles.length&&!threads.length)wrap.append(node('p','km-muted','보관한 대화가 없어요.'));
      }else if(screen==='detail'&&item){
        if(item.image){const img=node('img','km-image');img.src=item.image;img.alt=item.title;wrap.append(img);}
        else if(item.media && window.KkulDMCamera){const c=node('canvas','km-image');window.KkulDMCamera.draw(c,item.resident,item.media,item.shot,item.artVersion||1);c.role='img';c.setAttribute('aria-label',item.title);wrap.append(c);}
        const names=participants(item).map(name).join(', ') || name(item.resident);
        wrap.append(node('p','km-date',dateLabel(item.at)+', '+names));
        if(item.text)wrap.append(node('p','km-letter',item.text));
        if(item.reply)wrap.append(node('p','km-reply',name(item.resident)+'의 답장\n'+item.reply));
        if(item.kind==='photo'&&item.from==='together'&&item.image&&worldView.frame)wrap.append(button('이 사진을 액자에 담기',()=>{message=worldView.frame(item.id);render();}));
        const del=button(confirming?'이 추억 지우기':'추억에서 지우기',()=>{
          if(!confirming){confirming=true;render();return;}
          const ok=forget(item.id);screen='album';selected='';message=ok?'추억에서 지웠어요.':'삭제 상태를 확인하지 못했어요.';render();
        });wrap.append(del);
      }else{
        const filters=node('div','km-filters');filters.setAttribute('aria-label','추억 종류');
        for(const [key,label] of [['','모두'],['photo','사진'],['letter','편지'],['gift','선물'],['moment','함께한 날']]){
          const b=button(label,()=>{filter=key;render();},'km-filter');b.setAttribute('aria-pressed',String(filter===key));filters.append(b);
        }
        wrap.append(filters);
        const grid=node('div','km-grid');const rows=items().filter(i=>i.kind!=='topic'&&(!filter||i.kind===filter));
        for(const row of rows){
          const b=button('',()=>{selected=row.id;go('detail');},'km-card');
          if(row.image){const img=node('img','');img.src=row.image;img.alt='';img.loading='lazy';b.append(img);}
          else if(row.media && window.KkulDMCamera){const c=node('canvas','');window.KkulDMCamera.draw(c,row.resident,row.media,row.shot,row.artVersion||1);b.append(c);}
          else if(row.resident && window.KkulFriends?.portrait)b.append(window.KkulFriends.portrait(row.resident,false));
          b.append(node('small','',dateLabel(row.at)+'\n'+kinds[row.kind]),node('strong','',row.title.replace(' · ',': ')));grid.append(b);
        }
        if(!rows.length)wrap.append(node('p','km-empty',filter?'아직 없어요.':'아직 추억이 없어요.'));
        wrap.append(grid);
      }
      wrap.append(status);panel.replaceChildren(wrap);
    }
    render();return {back};
  }
  function dateLabel(at){return new Date(at).toLocaleDateString('ko-KR',{year:'numeric',month:'short',day:'numeric'});}
  window.addEventListener('storage',e=>{if(e.key===null){fallback.clear();window.KkulThings?.forgetFrame?.();}
    else if(e.key?.startsWith(prefix)){const key=e.key.slice(prefix.length);fallback.delete(key);if(key.startsWith('item/'))window.KkulThings?.forgetFrame?.(key.slice(5));}});
  window.KkulKeepsakes={add,append:add,items,policy,setPolicy,remember,rememberValue,theme,previousItem,callback,recall,sharedMoment,give,sendLetter,forget,quiet,gentle,world,open,reset,
    photo:id=>{const m=read('item/'+id);return m?.kind==='photo'&&m.from==='together'?m:null;},
    placeName:item=>placeNames[item?.place] || (item?.place?.startsWith('house:')?'집':'마을'),
    setWorldOptions:fn=>{getOptions=fn;},setOpenRecords:fn=>{openRecords=fn;}};
}());
