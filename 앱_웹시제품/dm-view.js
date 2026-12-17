/* A resident's handwriting stays in their bubbles; controls stay in the UI face. */
(function () {
  'use strict';

  const stickers = [
    {icon:'🌱',name:'새싹',word:'쑥!',pose:'happy',color:'#76a85e',shape:['...xx..','x.xxxx.','xx.xx..','.xxx...','..x....','..x....']},
    {icon:'🌙',name:'초승달',word:'잘 자',pose:'sleep',color:'#d9ac57',shape:['..xxx..','.xxx...','xxx....','xxx....','xxxx..x','.xxxxx.','..xxx..']},
    {icon:'🫶',name:'손하트',word:'꾸욱',pose:'happy',color:'#d68182',shape:['.xx.xx.','xxxxxxx','xxxxxxx','.xxxxx.','..xxx..','...x...']},
    {icon:'🍵',name:'따뜻한 차',word:'후후',pose:'happy',color:'#8aab84',shape:['.x.x...','..x....','xxxxxx.','xxxx.xx','xxxx.xx','.xxxx..','.xxxx..']},
    {icon:'🐾',name:'발도장',word:'콩콩',pose:'awake',color:'#bd916e',shape:['.x.x...','xx.xx.x','.....xx','..xx...','.xxxx..','.xxxx..']},
    {icon:'🧸',name:'곰 인형',word:'꼬옥',pose:'sleep',color:'#b58c67',shape:['xx...xx','xxxxxxx','.xxxxx.','.x.x.x.','.xxxxx.','..xxx..']}
  ];
  const feelings = [['💚','좋아'],['😂','웃겨'],['🥹','뭉클해'],['🌙','편안해']];
  const prompts = ['오늘 뭐 했어?', '요즘 뭐가 좋아?', '같이 놀자'];
  const names = new Map(window.KkuljamCompanions.list.map(pal => [pal.id, pal]));
  let config, body, panel, store, view = '', peer = '', quoted = '', selected = '';
  let tray = '', updating = false, historyKey = '', listKey = '', visibleCount = 24;
  let pendingTap, memoryScreen;
  const renderedMessages = new Map();
  const drafts = new Map();

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function action(label, className, click, id) {
    const b = node('button', className, label);
    b.type = 'button';
    if (id) b.id = id;
    b.addEventListener('click', click);
    return b;
  }
  function iconButton(label, mark, click, id) {
    const b = action('', 'dm-icon', click, id);
    b.setAttribute('aria-label', label);
    b.title = label;
    const icon = node('span', 'dm-mark', mark);
    icon.setAttribute('aria-hidden','true');
    b.append(icon);
    return b;
  }
  function title(text) {
    const h = node('h2','dm-title',text);
    h.tabIndex = -1;
    return h;
  }
  function avatar(id, large) {
    const wrap = node('span','dm-avatar');
    wrap.dataset.peer = id;
    wrap.setAttribute('aria-hidden','true');
    wrap.append(config.portrait(id,large));
    return wrap;
  }
  function stickerArt(id,sticker,appearance) {
    const card = node('span','dm-sticker-art');
    card.setAttribute('aria-hidden','true');
    const canvas = node('canvas');
    canvas.width = 49; canvas.height = 37;
    const ctx = canvas.getContext('2d');
    if(id==='player')KkulAvatar.draw(ctx,3,5,sticker.pose,{avatar:appearance});
    else window.KkuljamCompanions.draw(ctx,id,3,5,sticker.pose);
    ctx.fillStyle = sticker.color;
    sticker.shape.forEach((line,y)=>{
      for (let x=0; x<line.length; x++) if (line[x] === 'x') ctx.fillRect(31+x*2,2+y*2,2,2);
    });
    ctx.fillRect(2,9,1,5); ctx.fillRect(0,11,5,1);
    card.append(canvas,node('span','dm-sticker-word',sticker.word));
    return card;
  }
  function hour(at) {
    if (window.KkulText) return window.KkulText.time(at);
    const d = new Date(at), h = d.getHours();
    return (h<12?'오전 ':'오후 ')+(h%12||12)+':'+String(d.getMinutes()).padStart(2,'0');
  }
  function calendar(at) {
    return new Date(at).toLocaleDateString('ko-KR',{month:'long',day:'numeric'});
  }
  function stamp(at) {
    return new Date(at).toDateString() === new Date().toDateString() ? hour(at) : calendar(at);
  }
  function mount(options) {
    config = options;
    body = config.body;
    panel = body.closest('.ov');
    store = window.KkulDMStore;
  }
  function begin(next) {
    closePhoto(false);
    clearPendingTap();
    renderedMessages.clear();
    view = next;memoryScreen=null;
    selected = ''; quoted = ''; tray = ''; historyKey = ''; listKey = ''; visibleCount = 24;
    body.replaceChildren();
    body.classList.add('dm-body');
    panel.classList.add('dm-mode');
    panel.scrollTop = 0;
  }
  function leave() {
    store?.setOccupant(null);
    closePhoto(false);
    clearPendingTap();
    renderedMessages.clear();
    view = ''; peer = ''; selected = ''; quoted = ''; tray = '';memoryScreen=null;
    drafts.clear();
    if (body) body.classList.remove('dm-body');
    if (panel) panel.classList.remove('dm-mode');
  }
  function list() {
    store?.setOccupant(null);
    const last = peer;
    begin('list');
    peer = '';
    const h = title('주민 메시지');
    const head = node('header','dm-head');
    head.append(iconButton('방으로','◀',config.close,'dmClose'),h);
    const mail = action('편지와 택배','dm-mail',config.openMail,'dmMail');
    head.append(mail);
    const rows = node('div','dm-list');
    rows.id = 'dmList';
    const group=action('친구들과 단체 대화','dm-group-entry',config.openGroup,'dmGroup');
    body.append(head,group,rows);
    sync();
    const previous = [...rows.querySelectorAll('[data-dm-peer]')].find(b => b.dataset.dmPeer === last);
    (previous || h).focus({preventScroll:true});
    if (previous) previous.scrollIntoView({block:'nearest'});
    if (config.onList) config.onList();
  }
  function updateList() {
    const threads = store.inbox();
    const key = JSON.stringify(threads);
    if (listKey === key) return;
    listKey = key;
    const rows = body.querySelector('#dmList');
    const focusId = document.activeElement?.dataset.dmPeer;
    rows.replaceChildren();
    for (const item of threads) {
      const pal = names.get(item.id);
      if (!pal) continue;
      const row = action('','dm-row',()=>open(item.id));
      row.dataset.dmPeer = item.id;
      const copy = node('span','dm-row-copy');
      copy.append(node('strong','dm-peer-name',pal.name),node('span','dm-preview',(item.preview || pal.detail).replace(/^(사진|셀카|이모티콘) · /,'$1: ')));
      const aside = node('span','dm-row-aside');
      if (item.at) aside.append(node('time','dm-time',stamp(item.at)));
      if (item.unread) {
        row.classList.add('dm-unread');
        const dot = node('span','dm-dot');
        dot.setAttribute('role','img'); dot.setAttribute('aria-label','새 메시지');
        aside.append(dot);
      }
      row.append(avatar(item.id,true),copy,aside);
      rows.append(row);
      if (focusId === item.id) row.focus({preventScroll:true});
    }
  }
  function open(id) {
    if (!names.has(id)) return;
    store.setOccupant(id);
    begin('thread');
    peer = id;
    const pal = names.get(id);
    const head = node('header','dm-head dm-thread-head');
    const copy = node('div','dm-who');
    const h = title(pal.name);
    const bond = node('span','dm-bond'); bond.id = 'dmBond';
    copy.append(h,bond);
    const info = iconButton('대화 정보','…',()=>togglePanel('info'),'dmInfo');
    info.setAttribute('aria-expanded','false');
    info.setAttribute('aria-controls','dmDetails');
    head.append(iconButton('메시지 목록으로','◀',list,'dmBack'),avatar(id,true),copy,info);
    const details = node('aside','dm-details'); details.id = 'dmDetails'; details.hidden = true;
    details.setAttribute('aria-label','대화 정보');
    details.append(node('dl','room-data-info'));
    const anchor=node('div','dm-resident-card');
    anchor.append(avatar(id,false),node('span','',pal.species+' '+pal.name+', '+pal.signature));
    if(window.KkulKeepsakes) details.append(action('보관과 기억 설정','dm-text-link',()=>{
      begin('memory');
      memoryScreen=window.KkulKeepsakes.open(body,'settings',()=>{
        open(peer);togglePanel('info');body.querySelector('#dmMemorySettings').focus({preventScroll:true});
      });
      body.querySelector('h2')?.focus({preventScroll:true});
    },'dmMemorySettings'));
    details.append(anchor,action('밤 이야기하기','dm-text-link',()=>config.openNight(peer),'dmNight'));
    const history = node('div','dm-history'); history.id = 'dmHistory';
    history.setAttribute('role','region'); history.setAttribute('aria-label', window.KkulThings.josa(pal.name,'과','와')+' 나눈 메시지');
    const foot = node('div','dm-footer');
    const context = node('div','dm-context'); context.id = 'dmContext'; context.hidden = true;
    const extra = node('div','dm-tray'); extra.id = 'dmTray'; extra.hidden = true;
    foot.append(context,extra,composer(pal));
    const status = node('div','dm-sr'); status.id = 'dmStatus'; status.setAttribute('role','status');
    body.append(head,details,history,foot,status);
    if(window.KkulDialogue?.mode()==='device')window.KkulDialogue.phoneSetup(foot);
    sync();
    h.focus({preventScroll:true});
    history.scrollTop = history.scrollHeight;
  }
  function composer(pal) {
    const form = node('form','dm-compose');
    const add = iconButton('사진 부탁, 스티커와 대화 주제','＋',()=>togglePanel('extras'),'dmExtras');
    add.setAttribute('aria-controls','dmTray'); add.setAttribute('aria-expanded','false');
    const input = node('textarea','dm-input');
    input.id = 'dmInput'; input.rows = 1; input.maxLength = 240;
    input.placeholder = pal.name+'에게 메시지…';
    input.setAttribute('aria-label',pal.name+'에게 메시지'); input.enterKeyHint = 'send';
    input.value = drafts.get(peer) || '';
    const fitInput = ()=>{
      input.style.height = 'auto';
      input.style.height = input.scrollHeight+'px';
    };
    const send = node('button','dm-send','▲'); send.type = 'submit'; send.id = 'dmSend';
    send.setAttribute('aria-label','보내기'); send.title = '보내기'; send.disabled = !input.value.trim();
    input.addEventListener('input',()=>{
      drafts.set(peer,input.value);
      send.disabled = !input.value.trim();
      fitInput();
    });
    if (input.value) requestAnimationFrame(fitInput);
    input.addEventListener('keydown',e=>{
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        if (input.value.trim()) submit('text',input.value.trim());
      }
    });
    form.addEventListener('submit',e=>{e.preventDefault(); if (input.value.trim()) submit('text',input.value.trim());});
    form.append(add,input,send);
    return form;
  }
  function submit(kind,text) {
    if(window.KkulDialogue?.busy('dm/'+peer)){
      body.querySelector('#dmStatus').textContent=window.KkulThings.josa(names.get(peer).name,'이','가')+' 답장을 쓰고 있어요.';
      return;
    }
    if (store.send(peer,{kind,text,replyTo:quoted || undefined}) === false) {
      body.querySelector('#dmStatus').textContent = '메시지를 보내지 못했어요.';
      return;
    }
    if (kind === 'text') {
      drafts.delete(peer);
      const input = body.querySelector('#dmInput');
      input.value = ''; input.style.height = ''; input.focus({preventScroll:true});
      body.querySelector('#dmSend').disabled = true;
    }
    quoted = ''; selected = ''; tray = '';
    renderPanels();
    sync();
    const history = body.querySelector('#dmHistory');
    history.scrollTop = history.scrollHeight;
    const latest = store.thread(peer).messages.at(-1);
    body.querySelector('#dmStatus').textContent = latest?.from === 'pal' ? names.get(peer).name+'의 답장. '+latest.text : '보냈어요.';
    if (kind !== 'text') body.querySelector('#dmExtras').focus({preventScroll:true});
  }
  function togglePanel(which) {
    tray = tray === which ? '' : which;
    selected = '';
    renderPanels();
  }
  function clearPendingTap() {
    if (pendingTap) clearTimeout(pendingTap.timer);
    pendingTap = null;
  }
  function isPhoto(m) {
    return m.kind === 'photo' || m.kind === 'selfie';
  }
  function mediaName(m) {
    return m.kind === 'selfie' ? '셀카' : '사진';
  }
  function quoteText(m) {
    if (isPhoto(m)) return mediaName(m)+': '+m.text;
    if (m.kind === 'sticker' && m.text==='🥺') return '걱정하는 이모티콘';
    if (m.kind === 'sticker') return (stickers.find(s=>s.icon===m.text)?.name || m.text)+' 이모티콘';
    return m.text;
  }
  function keptItem(m) {
    return m.keep && window.KkulKeepsakes?.policy().keepsakes ? window.KkulKeepsakes.items(peer).find(i=>i.id===m.keep) : null;
  }
  function printLabel(m) {
    if (!m.keep) return window.KkulDMCamera.describe(peer,m.kind,m.shot,m.artVersion||1);
    const item = keptItem(m);
    return item?.image ? item.title || '같이 찍은 사진' : item?.media ? window.KkulDMCamera.describe(peer,item.media,item.shot,item.artVersion||1) : '추억에서 지운 사진';
  }
  function cameraPrint(m) {
    if (m.keep) {
      const item = keptItem(m);
      if (item?.image) {
        const img = node('img','dm-print dm-kept');
        img.src = item.image; img.alt = printLabel(m);
        return img;
      }
      if (!item?.media) return node('span','dm-print dm-gone','추억에서 지운 사진이에요');
      const print = node('canvas','dm-print');
      window.KkulDMCamera.draw(print,peer,item.media,item.shot,item.artVersion||1);
      print.setAttribute('role','img');
      print.setAttribute('aria-label',printLabel(m));
      return print;
    }
    const canvas = node('canvas','dm-print');
    window.KkulDMCamera.draw(canvas,peer,m.kind,m.shot,m.artVersion||1);
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',window.KkulDMCamera.describe(peer,m.kind,m.shot,m.artVersion||1));
    return canvas;
  }
  function closePhoto(restoreFocus = true) {
    const dialog = body?.querySelector('#dmPhotoViewer');
    if (!dialog) return;
    const id = dialog.dataset.message;
    dialog.close();
    dialog.remove();
    if (restoreFocus) focusMessage(id);
  }
  function openPhoto(m) {
    const who = names.get(peer).name;
    const dialog = node('dialog','dm-photo-viewer');
    dialog.id = 'dmPhotoViewer';
    dialog.dataset.message = m.id;
    dialog.setAttribute('aria-labelledby','dmPhotoTitle');
    const header = node('div','dm-photo-head'), title = node('h3','',who+'의 '+mediaName(m));
    title.id = 'dmPhotoTitle';
    header.append(title,iconButton('사진 닫기','×',()=>closePhoto(),'dmPhotoClose'));
    const figure = node('figure','dm-large-print');
    figure.append(cameraPrint(m),node('figcaption','',m.text));
    dialog.append(header,figure,reactionOptions(m,()=>closePhoto(false)));
    if(!m.keep && window.KkulKeepsakes?.policy().keepsakes){
      const saved=window.KkulKeepsakes.items(peer).some(i=>i.source===m.id);
      const keep=action(saved?'추억에 담긴 사진':'추억에 담기','dm-text-link',()=>{
        const item=window.KkulKeepsakes.add({resident:peer,kind:'photo',from:'friend',title:who+'의 '+mediaName(m),
          text:m.text,media:m.kind,shot:m.shot,artVersion:m.artVersion,source:m.id});
        keep.textContent=item?.saved?'추억에 담았어요':item?'이번 창에 담았어요':'사진 보관이 꺼져 있어요';
        keep.disabled=!!item;
      },'dmKeepPhoto');
      keep.disabled=saved;dialog.append(keep);
    }
    dialog.addEventListener('cancel',e=>{e.preventDefault();closePhoto();});
    dialog.addEventListener('keydown',e=>{
      if(e.key === 'Escape'){e.preventDefault();e.stopPropagation();closePhoto();}
    });
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)closePhoto();
    });
    body.append(dialog);
    dialog.showModal();
  }
  function tapBubble(e,m) {
    const show = ()=>isPhoto(m) ? openPhoto(m) : selectMessage(m);
    if (e.detail === 0) {
      clearPendingTap(); show(); return;
    }
    if (pendingTap?.id === m.id || e.detail === 2) {
      clearPendingTap(); react(m.id,'❤️'); return;
    }
    clearPendingTap();
    pendingTap = {id:m.id,timer:setTimeout(()=>{
      pendingTap = null;
      show();
    },260)};
  }
  function selectMessage(m) {
    selected = selected === m.id ? '' : m.id;
    tray = '';
    renderPanels();
    if (selected) body.querySelector('[data-dm-react]')?.focus({preventScroll:true});
  }
  function react(id,emoji) {
    const before = store.thread(peer).messages.at(-1)?.id;
    store.react(peer,id,emoji);
    selected = '';
    renderPanels();
    sync();
    const latest = store.thread(peer).messages.at(-1);
    if (latest && latest.id !== before && latest.replyTo === id) {
      const history = body.querySelector('#dmHistory');
      history.scrollTop = history.scrollHeight;
      body.querySelector('#dmStatus').textContent = names.get(peer).name+'의 답장. '+quoteText(latest);
      focusMessage(latest.id);
    } else focusMessage(id);
  }
  function focusMessage(id) {
    const target = [...body.querySelectorAll('[data-dm-message]')].find(b=>b.dataset.dmMessage === String(id));
    if (target) target.focus({preventScroll:true});
  }
  function reactionOptions(target,beforeReact) {
    const options = node('div','dm-emoji-row');
    options.setAttribute('role','group');
    options.setAttribute('aria-label','감정 남기기');
    for (const [icon,label] of feelings) {
      const btn = action(icon,'dm-emoji',()=>{
        if (beforeReact) beforeReact();
        react(target.id,icon);
      });
      btn.dataset.dmReact = icon;
      btn.setAttribute('aria-label',label+' 반응');
      btn.setAttribute('aria-pressed',String(target.meReaction === icon));
      options.append(btn);
    }
    return options;
  }
  function renderPanels() {
    const details = body.querySelector('#dmDetails'), palette = body.querySelector('#dmTray');
    const context = body.querySelector('#dmContext'), extras = body.querySelector('#dmExtras');
    details.hidden = tray !== 'info';
    if (!details.hidden) {
      window.KkulDialogue?.roomInfo(details.querySelector('dl'),[names.get(peer).name],store.isSessionOnly?.());
    }
    body.querySelector('#dmInfo').setAttribute('aria-expanded',String(!details.hidden));
    extras.setAttribute('aria-expanded',String(tray === 'extras'));
    palette.replaceChildren();
    palette.hidden = tray !== 'extras' && !selected;
    if (tray === 'extras') {
      const options = node('div','dm-sticker-grid');
      for (const sticker of stickers) {
        const b = action('','dm-sticker-option',()=>submit('sticker',sticker.icon));
        b.append(stickerArt('player',sticker));
        b.dataset.dmSticker = sticker.icon;
        b.setAttribute('aria-label',names.get(peer).name+' '+sticker.name+' 스티커 보내기'); b.title = sticker.name;
        options.append(b);
      }
      const topics = node('div','dm-topics');
      for (const prompt of prompts) {
        const b = action(prompt,'dm-topic',()=>submit('prompt',prompt)); b.dataset.dmPrompt = prompt; topics.append(b);
      }
      const requests = node('div','dm-media-requests');
      requests.setAttribute('role','group'); requests.setAttribute('aria-label','주민에게 부탁하기');
      for (const text of ['사진 보여줘','셀카 보내줘','이모티콘 보내줘']) {
        const button = action(text,'dm-topic',()=>submit('prompt',text));
        button.dataset.dmPrompt = text; requests.append(button);
      }
      palette.append(requests,options,topics);
    }
    const messages = store.thread(peer).messages;
    const target = selected && messages.find(m=>m.id === selected);
    if (target) {
      const options = reactionOptions(target);
      const reply = action('이 말에 답장','dm-text-link',()=>{
        quoted = target.id; selected = ''; renderPanels(); body.querySelector('#dmInput').focus();
      },'dmQuote');
      const dismiss = iconButton('메시지 메뉴 닫기','×',()=>{selected=''; renderPanels(); focusMessage(target.id);});
      options.append(dismiss); palette.append(options,reply);
      const book=window.KkulKeepsakes;
      if(target.from==='me' && book?.policy().personal && book.theme(target.text)){
        palette.append(action('이 이야기 기억해 줘','dm-text-link',()=>{
          const kept=book.remember(peer,target.text,target.id);
          if(kept){
            const note=node('p','dm-topic','‘'+kept.title+'’만 기억해 뒀어요.');
            note.setAttribute('role','status');palette.replaceChildren(note);
          }
        },'dmRemember'));
      }
    } else if (selected) {
      selected = ''; palette.hidden = true;
    }
    for (const btn of body.querySelectorAll('[data-dm-message]:not([aria-haspopup])')) btn.setAttribute('aria-expanded',String(btn.dataset.dmMessage === String(selected)));
    context.replaceChildren(); context.hidden = true;
    if (quoted) {
      const source = messages.find(m=>m.id === quoted);
      if (!source) { quoted = ''; return; }
      context.hidden = false;
      const text = node('div','dm-quote-copy');
      text.append(node('small','',source.from === 'me' ? '내 메시지에 답장' : names.get(peer).name+'에게 답장'),node('span','',quoteText(source)));
      context.append(text,iconButton('답장 인용 취소','×',()=>{quoted=''; renderPanels(); body.querySelector('#dmInput').focus();},'dmQuoteCancel'));
    }
  }
  function messageRow(m,byId,newestIncoming) {
    const outgoing = m.from === 'me';
    const who = outgoing ? '나' : names.get(peer).name;
    const row = node('div','dm-line '+(outgoing?'dm-out':'dm-in'));
    const quote = m.replyTo && byId.get(m.replyTo);
    if (m.replyTo) row.append(node('span','dm-citation','└ '+(quote ? quoteText(quote) : '이전 메시지')));
    const bubble = action(m.text,'dm-bubble',e=>tapBubble(e,m));
    bubble.dataset.dmMessage = m.id;
    if(m.from==='pal')bubble.dataset.dialogueSource=m.source || (m.worldHint?'world':'rules');
    bubble.setAttribute('aria-expanded',String(m.id === selected)); bubble.setAttribute('aria-controls','dmTray');
    const sentAt = calendar(m.at)+' '+hour(m.at);
    bubble.title = sentAt;
    bubble.setAttribute('aria-label',sentAt+' '+who+'의 '+(m.kind==='sticker'?'스티커':'메시지')+'. '+m.text+'. 반응 또는 답장');
    if (isPhoto(m)) {
      const label = who+'의 '+mediaName(m);
      bubble.classList.add('dm-photo');
      bubble.removeAttribute('aria-expanded');
      bubble.removeAttribute('aria-controls');
      bubble.setAttribute('aria-haspopup','dialog');
      bubble.setAttribute('aria-label',label+' 크게 보기. '+printLabel(m)+' '+m.text);
      const frame = node('span','dm-photo-frame'), stamp = node('span','dm-photo-stamp',mediaName(m));
      stamp.setAttribute('aria-hidden','true');
      frame.append(cameraPrint(m),stamp);
      bubble.replaceChildren(frame,node('span','dm-photo-caption',m.text));
    } else if (m.kind === 'sticker') {
      bubble.classList.add('dm-sticker');
      const sticker = stickers.find(s=>s.icon === m.text);
      if (!outgoing && peer==='jadu' && m.text==='🥺') {
        const card=node('span','dm-sticker-art'), face=node('canvas');
        face.width=face.height=64;
        window.KkuljamCompanions.drawConcern(face.getContext('2d'));
        bubble.classList.add('dm-concern');
        card.append(face);
        if(window.JaduStory) card.append(node('span','dm-sticker-word','걱정돼…'));
        bubble.replaceChildren(card);
        bubble.setAttribute('aria-label',sentAt+' '+who+'의 걱정스러운 표정 스티커. 반응 또는 답장');
      } else if (sticker) {
        bubble.replaceChildren(stickerArt(outgoing?'player':peer,sticker,m.avatar));
        bubble.setAttribute('aria-label',sentAt+' '+who+'의 '+sticker.name+' 스티커. '+sticker.word+'. 반응 또는 답장');
      }
    }
    row.append(bubble);
    const meta = node('div','dm-meta');
    if (m.meReaction || m.palReaction) {
      const chip = action('','dm-reactions',()=>selectMessage(m));
      const reactions = [m.meReaction,m.palReaction].filter(Boolean);
      chip.textContent = reactions[0] === reactions[1] ? reactions[0]+' 2' : reactions.join(' ');
      chip.setAttribute('aria-label',[m.meReaction && '내 반응 '+m.meReaction,m.palReaction && names.get(peer).name+'의 반응 '+m.palReaction].filter(Boolean).join(', ')+'. 반응 바꾸기');
      meta.append(chip);
    } else if (m === newestIncoming || isPhoto(m)) {
      meta.append(action('반응과 답장','dm-msg-menu',()=>selectMessage(m)));
    }
    if (meta.childElementCount) row.append(meta);
    return row;
  }
  function updateHistory() {
    const thread = store.thread(peer);
    const messages = thread.messages;
    const history = body.querySelector('#dmHistory');
    const scene=peer==='jadu'&&window.JaduStory;
    history.classList.toggle('dm-story',!!scene);
    const bond=body.querySelector('#dmBond');
    bond.hidden=!!scene;
    bond.textContent=scene?'':thread.label;
    const key = JSON.stringify([visibleCount,messages]);
    if (key === historyKey) return;
    const viewer = body.querySelector('#dmPhotoViewer');
    if (viewer) {
      const source = messages.find(m=>m.id === viewer.dataset.message);
      if (!source) closePhoto(false);
      else for (const choice of viewer.querySelectorAll('[data-dm-react]')) {
        choice.setAttribute('aria-pressed',String(choice.dataset.dmReact === source.meReaction));
      }
    }
    const first = !historyKey;
    history.classList.toggle('dm-evening',!!scene && first && messages.length===2 && !!scene.next(messages));
    historyKey = key;
    const focused = document.activeElement?.dataset.dmMessage;
    const scroll = history.scrollTop, nearBottom = history.scrollHeight - scroll - history.clientHeight < 32;
    const byId = new Map(messages.map(m=>[m.id,m]));
    const newestIncoming = [...messages].reverse().find(m=>m.from === 'pal');
    const items = messages.slice(-visibleCount);
    const content = document.createDocumentFragment();
    if (items.length < messages.length) {
      content.append(action('이전 메시지 보기','dm-older',()=>{
        const oldHeight = history.scrollHeight, oldTop = history.scrollTop, anchorId = items[0].id;
        visibleCount += 24; updateHistory();
        history.scrollTop = history.scrollHeight - oldHeight + oldTop;
        focusMessage(anchorId);
      }));
    }
    let previous;
    for (const m of items) {
      const newDay = !previous || new Date(m.at).toDateString() !== new Date(previous.at).toDateString();
      if (newDay || m.at - previous.at >= 15*60*1000) {
        const stamp=scene?scene.stamp(m.at):(newDay ? calendar(m.at)+' ' : '')+hour(m.at);
        const time = node('time','dm-date',stamp);
        time.dateTime = new Date(m.at).toISOString();
        content.append(time);
      }
      previous = m;
      const row = messageRow(m,byId,newestIncoming);
      const reaction = (m.meReaction || '')+'|'+(m.palReaction || '');
      if (!first && !renderedMessages.has(m.id) && nearBottom) row.classList.add('dm-fresh');
      if (renderedMessages.has(m.id) && renderedMessages.get(m.id) !== reaction) row.querySelector('.dm-reactions')?.classList.add('dm-felt');
      content.append(row);
    }
    const latest = messages.at(-1);
    if(latest?.from==='me' && window.KkulDialogue?.busy('dm/'+peer)){
      const typing=node('p','dm-older',window.KkulThings.josa(names.get(peer).name,'이','가')+' 답장을 쓰는 중…');
      typing.setAttribute('role','status');content.append(typing);
    }
    if(latest?.worldHint && window.KkulWorldSocial){
      const offer=KkulWorldSocial.offer(KkulWorldSocial.context(peer),latest.worldHint);
      if(offer){
        const next=action(offer.label,'dm-topic',()=>{
          const result=KkulWorldSocial.perform(peer,offer.id);
          if(!next.isConnected)return;
          next.disabled=true;next.textContent=result.label;
          if(result.ok && result.follow){
            const follow=action(result.follow.label,'dm-topic',()=>{
              const arrival=KkulWorldSocial.perform(peer,result.follow.id);
              if(!arrival.ok){follow.disabled=true;follow.textContent=arrival.label;}
            });
            follow.dataset.worldAction=result.follow.id;
            next.after(follow);
          }
        });
        next.dataset.worldAction=offer.id;content.append(next);
      }
    }
    // A reply about bedtime trouble comes with the way to the tool the room keeps for it.
    const tools={night:'밤 문자하기',phone:'수면과 휴대폰 보기',memo:'잠 노트 펼치기'};
    if(latest?.from==='pal' && tools[latest.tool] && config.openTool){
      const open=action(tools[latest.tool],'dm-topic',()=>config.openTool(latest.tool,peer));
      open.dataset.sleepTool=latest.tool;content.append(open);
    }
    const photo = latest?.reactionReply ? byId.get(latest.replyTo) : latest;
    const suggestions = photo?.from === 'pal' && isPhoto(photo) && photo.shot === 0
      ? [photo.kind === 'selfie' ? '다시 찍어줘' : '한 장 더 보여줘']
      : latest?.from === 'pal' && window.KkulDMVoice.suggestions?.(peer,latest.text);
    if (suggestions?.length) {
      const choices = node('div','dm-suggestions');
      choices.setAttribute('role','group');
      choices.setAttribute('aria-label',names.get(peer).name+'에게 빠른 답장');
      for (const text of suggestions.slice(0,2)) {
        const b = action(text,'dm-topic',()=>submit('prompt',text));
        b.dataset.dmSuggest = text; choices.append(b);
      }
      content.append(choices);
    }
    const recentUser=messages.slice(-3).reverse().find(m=>m.from==='me');
    if(window.KkulVillage && recentUser && /지친|지쳐|지쳤|피곤|힘들|잠이?\s*안|걱정|속상|연구|논문|불안|무서|안\s*풀|옆에|곁에|조용히/.test(recentUser.text) &&
        !/자살|자해|죽고\s*싶/.test(recentUser.text)){
      const company=action('말없이 곁에 있기','dm-topic',()=>{
        const resident=window.KkulKeepsakes?.world().state?.residents?.find(r=>r.id===peer);
        if(resident)window.KkulVillage.show(resident.place,resident.id,'sit');
      },'dmSitBeside');
      content.append(company);
    }
    if (!messages.length) {
      const empty = node('div','dm-hello');
      empty.append(avatar(peer,true),node('span','',names.get(peer).name+'에게 먼저 인사를 건네 보세요.'));
      content.append(empty);
    }
    if (messages.length <= 1 && !messages.some(m=>m.from==='me') && window.KkulKeepsakes?.policy().chat === false) {
      /* A fresh or reloaded room: say once, quietly, that this talk is not kept. */
      content.append(node('p','dm-keep-note','이 대화는 앱을 닫으면 지워져요.'));
    }
    if(scene){
      const next=scene.next(messages);
      if(next){
        const sticker=next[0]==='🧸';
        const send=action(sticker?'꼬옥 스티커 보내기':'답장  〉 '+next[0],'dm-topic dm-run',()=>submit(sticker?'sticker':'text',next[0]));
        send.dataset.demoReply='1';
        content.append(send);
      }
    }
    history.replaceChildren(content);
    renderedMessages.clear();
    for (const m of messages) renderedMessages.set(m.id,(m.meReaction || '')+'|'+(m.palReaction || ''));
    if (focused) focusMessage(focused);
    history.scrollTop = first || nearBottom ? history.scrollHeight : scroll;
  }
  function sync() {
    if (!view || updating) return;
    updating = true;
    try {
      if (view === 'list') updateList();
      else if(view==='thread'){
        if (store.inbox().some(item=>item.id === peer && item.unread)) store.markRead(peer);
        updateHistory();
      }
    } finally { updating = false; }
  }
  function back() {
    if(view==='memory'){memoryScreen?.back();return true;}
    if (view !== 'thread') return false;
    if (body.querySelector('#dmPhotoViewer')) {closePhoto();return true;}
    if (tray || selected) {
      const previous = selected, wasInfo = tray==='info';
      tray = ''; selected = ''; renderPanels();
      if (previous) focusMessage(previous);
      else if (wasInfo) body.querySelector('#dmInfo').focus({preventScroll:true});
    } else if (quoted) {
      quoted = ''; renderPanels();
    } else list();
    return true;
  }
  window.addEventListener('storage',e=>{
    if(view==='thread'&&tray==='info'&&(e.key===null||e.key==='kkuljam.dialogue.provider.v1'||e.key==='kkuljam.village.scrapbook.v1/policy'))renderPanels();
  });
  window.KkulDMView = {mount,list,open,sync,leave,back};
}());

