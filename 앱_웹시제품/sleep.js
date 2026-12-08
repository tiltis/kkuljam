/* Optional scripted, on-device conversations. Thought naming and refocusing follow
 * WHO, Doing What Matters (2020). The awake route draws on AASM stimulus control
 * (Edinger et al., 2021, doi:10.5664/jcsm.8986). No transcript is persisted. */
(function () {
  'use strict';

  const voices = {
    mugi: ['나도 이불 속에 잎만 쏙 내놓고 있어. 무슨 일로 잠이 안 와?', '잎사귀는 접어 놓을게. 잘 자라는 말도 아껴 둘게.'],
    bami: ['응, 듣고 있어. 귀 하나는 네 쪽으로 쫑긋. 뭐가 마음에 걸려?', '귀 한쪽 접고 나도 좀 쉴게.'],
    nabi: ['나 여기 있어. 이불 한쪽 꾹꾹 누르는 중이야. 무슨 생각 해?', '여기 이불 한 귀퉁이, 네 몫으로 남겨 놨어.'],
    dori: ['손수건 베고 막 누웠어. 오늘 밤엔 뭐가 잠을 깨워?', '파란 손수건은 베개 옆에 둘게. 편히 쉬어.'],
    tori: ['도토리 모자 벗고 누웠는데 톡이 왔네. 뭐가 마음에 남았어?', '모자도 나도 오늘은 여기까지. 너도 편히 쉬어.'],
    nunu: ['베개 자국이 아직 이마에 있어. 넌 뭐 때문에 잠이 안 와?', '이불을 턱까지 올렸어. 답장은 내일 해도 돼.'],
    bibi: ['유리 조각 내려놓고 네 문자부터 봤어. 무슨 일 있어?', '내가 주운 초록빛은 내일 보여 줄게.'],
    dot: ['가방에서 빗방울 떨어지는 소리가 나. 넌 무슨 생각 중이야?', '가방은 문 옆에 살며시 놓을게.'],
    podo: ['목도리 끝을 베개 밑에 넣고 있었어. 뭐가 잠을 붙잡고 있어?', '목도리 반은 네 쪽에 덮어 둘게.'],
    sori: ['응, 문자 봤어. 천천히 말해도 돼. 오늘은 왜 잠이 안 와?', '나는 느릿느릿 쉴게. 너도 네 속도로 쉬어.']
  };
  const tomorrow = {
    mugi:'내일 걱정이 이불 속까지 따라왔구나. 오늘 할 몫은 여기까지만 두자. 난 잎 한 장만 삐죽 내놓고 옆에 있을게.',
    bami:'한쪽 귀가 자꾸 내일로 쫑긋하나 봐. “아, 내일 생각이네” 하고 귀를 이불 쪽으로 살짝 접어 볼까?',
    nabi:'내일 할 일이 자꾸 발끝에 걸리네. 지금은 이불 한 귀퉁이만 꾹 눌러 봐. 내일 일은 아침에 같이 생각하자.',
    dori:'손수건 한 칸 접고, 내일 생각도 거기 잠깐 둘까? 지금 다 정해 두지 않아도 돼.',
    tori:'내일이 벌써 문 앞에 왔어? 내 도토리 모자 밑에 잠깐 숨겨 두자. 오늘 밤은 여기까지 해도 돼.',
    nunu:'내일 일까지 안고 누우면 베개가 좁지. 걱정이 돌아와도 괜찮아. 넌 편한 쪽으로 조금 돌아누워.',
    bibi:'내일 생각이 자꾸 밀려오는구나. 물결은 내가 좀 보고 있을게. 넌 손끝에 닿는 이불만 가만 느껴 봐.',
    dot:'내일 일을 전부 작은 가방 하나에 담으려면 무겁겠다. 지금은 가방을 옆에 내려둬도 돼.',
    podo:'내일 생각이 목도리처럼 길어졌네. 끝까지 풀려고 안 해도 돼. 네 쪽에 폭신한 끝을 놓아둘게.',
    sori:'내일이 먼저 와서 기다리고 있나 봐. 먼저 가 있으라고 하자. 넌 지금 속도로 쉬어도 돼.'
  };
  const replies = {
    deadline: {label:'내일 할 일이 걱정돼', id:'nightDeadline', step:'thought'},
    thought: {label:'했던 말이 자꾸 생각나', id:'nightWorry', step:'thought',
      words:'누웠는데 그 장면이 또 돌아오는구나. 마음속으로 “또 그 생각이 왔네” 해 봐. 그러고는 폰을 내려놓고 손끝에 닿는 이불 감촉을 느껴 봐.'},
    awake: {label:'누워 있기 답답해', id:'nightAwake', step:'awake',
      words:'누워 있기가 더 답답할 때도 있지. 안전하게 움직일 수 있으면 가까운 의자에서 종이책을 좀 보다가 졸릴 때 침대로 돌아와. 어지러우면 지금 자리에서 편한 자세로 쉬어.'},
    noise: {step:'home', words:'주변에서 신경 쓰이는 게 있구나. 줄일 수 있는 불빛이나 소리가 있으면 딱 하나만 편하게 바꿔 봐. 그대로 쉬어도 괜찮아.'},
    comfort: {step:'home', words:'그랬구나. 어떤 밤인지 한마디 건네줘서 고마워. 내가 옆에서 같이 쉴까, 아니면 지금은 폰을 내려놓고 싶어?'},
    urgent: {step:'home', words:'문자해 줘서 고마워. 지금 곁에 있어 줄 사람에게 연락해 줘. 당장 다칠 것 같다면 아래에서 바로 도움받을 연락처를 볼 수 있어.'}
  };
  let options;
  let resident;
  let message = '';
  let conversation = [];

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function button(id, text, action, cls = 'ks-link') {
    const item = el('button', cls, text);
    item.id = id;
    item.type = 'button';
    item.addEventListener('click', action);
    return item;
  }
  function bubble(name, words, outgoing) {
    const p = el('p', 'ks-bubble' + (outgoing ? ' ks-sent' : ' ks-received'));
    p.append(el('span','ks-sr',name + '의 문자. '),document.createTextNode(words));
    return p;
  }
  function actions() {
    const links = el('div','ks-support');
    links.append(button('nightCare','잠 문제가 계속돼요',options.openCare),
      button('nightCrisis','지금 위기 도움을 받고 싶어요',options.openHelp));
    return links;
  }
  function visit() {
    if (options.invite(resident.id)) return;
    let full = options.body.querySelector('#nightRoomFull');
    if (!full) {
      full = el('div','ks-room-full');
      full.id = 'nightRoomFull';
      full.append(el('p','ks-note','방에 세 친구가 먼저 와 있어. 한 친구를 배웅하면 자리가 나.'),
        button('nightSeats','방 자리 보기',options.openGuests,'ks-link'));
      options.body.querySelector('.ks-thread').after(full);
    }
    full.querySelector('button').focus();
  }
  function reply(key, words, typed=false) {
    message = words;
    const before=conversation.at(-1);
    const explicit=key==='urgent' || !typed || (key==='awake' && conversation.length<=2);
    const scripted=key==='deadline'?tomorrow[resident.id]:replies[key].words, T=window.KkulTurn;
    let answer=explicit?null:window.KkulDialogue?.policyReply(resident.id,words,'night');
    if(!explicit&&!answer){
      // Sleepiness, the phone and a deadline are led towards the bed; a named worry gets the reply written for it once.
      answer=T?.night(resident.id,words,conversation,key,{scripted,restLine:voices[resident.id][1]}) ||
        window.KkulDMVoice.reply(resident.id,{kind:'text',text:words,history:conversation,
        bond:options.getBond(resident.id),night:true,previous:before?.text||''});
      if(answer&&T&&!answer.tool)answer=T.enrich(resident.id,words,conversation,answer,{channel:'night',night:true});
    }
    const wordsBack=answer?.text || scripted;
    conversation.push({from:'me',kind:'text',text:words},{from:'pal',kind:'text',text:wordsBack,beat:answer?.beat,tool:answer?.tool});
    if(conversation.length>82)conversation.splice(2,2);
    show(key);
  }

  function theme(text) {
    // Use a specific scripted reply only when the message points to a single theme.
    // A general "잠이 안 와" adds no information about the reason.
    const clauses = text.replace(/\s/g,'').split(/[.!?。…,\n]|하지만|그런데|근데|대신/);
    const matches = new Set();
    for (const part of clauses) {
      const immediateRisk = /(?:죽고|자해하고|자살하고)싶|(?:목숨을끊|자해하|자살하)(?:려해|려고해|고싶)/.test(part);
      if (immediateRisk) {
        if (!/싶(?:지|진|는건아|은건아|은게아)|생각.{0,3}(없|아니)/.test(part)) return 'urgent';
        continue;
      }
      if (/아니|아닌|아냐|않|걱정.{0,3}(안|없)|안시끄|소음.{0,3}없/.test(part)) continue;
      if (/시끄|소음|층간|불빛|밝아서/.test(part)) matches.add('noise');
      else if (/마감|논문|발표|시험|과제|면접|내일.{0,5}(걱정|일정|출근)|할일/.test(part)) matches.add('deadline');
      else if (/생각|걱정|후회|불안|싸웠|싸워|다퉜|실수|했던말/.test(part)) matches.add('thought');
      else if (/말똥|뒤척|눈이떠|잠이깨|누워있기|정신이또렷/.test(part)) matches.add('awake');
    }
    return matches.size === 1 ? matches.values().next().value : 'comfort';
  }

  function composer() {
    const details = el('details','ks-compose');
    const summary = el('summary',null,'직접 답장 쓰기');
    const form = el('form','ks-form');
    const label = el('label','ks-sr','주민에게 보낼 답장');
    label.htmlFor = 'nightDraft';
    const input = el('input');
    input.id = 'nightDraft';
    input.type = 'text';
    input.placeholder = '한 줄만 보내도 돼';
    input.maxLength = 120;
    input.autocomplete = 'off';
    input.enterKeyHint = 'send';
    const send = el('button','ks-send','보내기');
    send.id = 'nightSend';
    send.type = 'submit';
    send.disabled = true;
    input.addEventListener('input',()=>{send.disabled = !input.value.trim();});
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const text = input.value.trim();
      if (text) reply(theme(text),text,true);
    });
    form.append(label,input,send);
    details.append(summary,form,el('p','ks-note','이 밤 문자는 창을 닫으면 사라져요.'));
    return details;
  }

  function show(key) {
    const body = options.body;
    const voice = voices[resident.id];
    const greeting = window.KkulDMVoice.nightHello(resident.id,options.getBond(resident.id)) || voice[0];
    const visitText = options.alreadyWithGroup(resident.id) ? '방에서 같이 쉴래?' : '우리 방에 와 줄래?';
    const ending=(resident.name.charCodeAt(resident.name.length-1)-44032)%28?'과':'와';
    const title = el('h2','ks-title',resident.name+ending+' 문자');
    title.tabIndex = -1;
    const fragment = document.createDocumentFragment();
    fragment.append(title);
    const thread = el('div','ks-thread');
    fragment.append(thread);
    if (key === 'rest') {
      thread.append(bubble(resident.name,voice[1],false));
      fragment.append(button('restBack','방으로 돌아가기',options.close,'ks-primary'));
    } else if (key === 'home') {
      thread.append(bubble('나','잠이 안 와.',true),bubble(resident.name,greeting,false));
      const choices = el('div','ks-choices');
      choices.setAttribute('role','group');
      choices.setAttribute('aria-label','빠른 답장');
      for (const k of ['deadline','thought','awake']) {
        const line = replies[k];
        choices.append(button(line.id,line.label,()=>reply(k,line.label),'ks-choice'));
      }
      choices.prepend(button('nightSilent','말없이 옆에 앉을래',()=>options.sit(resident.id),'ks-choice'));
      choices.append(button('nightCompany',visitText,visit,'ks-choice'));
      fragment.append(choices,composer(),button('restDone','오늘은 이만 쉴게',()=>options.rest()),actions());
    } else {
      const answer = replies[key];
      const history = el('details','ks-history');
      history.append(el('summary',null,'이전 문자 보기'));
      for(const m of conversation.slice(0,-2))history.append(bubble(m.from==='me'?'나':resident.name,m.text,m.from==='me'));
      thread.before(history);
      thread.append(bubble('나',message,true),bubble(resident.name,conversation.at(-1)?.text||answer.words,false));
      if (key === 'urgent') {
        fragment.append(button('nightHelpNow','지금 도움받을 연락처 보기',options.openHelp,'ks-primary'));
      } else {
        // The talk hands over to something to try now: the techniques on the shelf for a head that will not stop,
        // the week's note for a bed that feels like a cage.
        const next = el('div','ks-nav'), tool = conversation.at(-1)?.tool;
        next.append(button('nightInvite',visitText,visit,'ks-link'));
        if (tool === 'phone' && options.openPhone) next.append(button('nightPhone','수면과 휴대폰 보기',options.openPhone,'ks-link'));
        if ((tool === 'memo' || !tool && key === 'awake') && options.openMemo) next.append(button('nightMemo','이번 주에 해 볼 것 보기',options.openMemo,'ks-link'));
        else if ((tool === 'books' || !tool && (key === 'deadline' || key === 'thought' || key === 'comfort')) && options.openBooks) next.append(button('nightBooks','잠 안 올 때 쓰는 기술 보기',options.openBooks,'ks-link'));
        // When the talk has come to "자자", the way to bed is the first thing to press.
        if (tool === 'rest' || tool === 'phone') fragment.append(button('nightSleepNow','폰 내려놓고 잘게',()=>options.rest(),'ks-primary'),button('nightSilent','말없이 옆에 앉을래',()=>options.sit(resident.id),'ks-link'),next);
        else fragment.append(button('nightSilent','말없이 옆에 앉을래',()=>options.sit(resident.id),'ks-primary'),next);
        fragment.append(composer());
      }
      const nav = el('div','ks-nav');
      // the way to bed is already the first button when the talk has led there
      if (!['rest','phone'].includes(conversation.at(-1)?.tool) || key === 'urgent') nav.append(button('restDone','폰 내려놓고 쉴게',()=>options.rest()));
      nav.append(button('nightChooseAgain','다른 말 보내기',()=>{message='';show('home');}));
      fragment.append(nav,actions());
    }
    body.dataset.step = key;
    body.replaceChildren(fragment);
    const panel = body.closest('.ov');
    if (panel) panel.scrollTop = 0;
    if (options.onStep) options.onStep(replies[key]?.step || key,resident.id);
    const focus = key === 'home' ? title : thread.lastElementChild;
    focus.tabIndex = -1;
    focus.focus({preventScroll:true});
  }
  function clear() {
    message = '';
    conversation=[];
    if (options) options.body.replaceChildren();
    resident = null;
  }
  function open(id) {
    const list = window.KkuljamCompanions.list;
    const selected = id || options.getCompanion?.();
    resident = list.find(friend => friend.id === selected) || list[0];
    message = '';
    conversation=[{from:'me',kind:'text',text:'잠이 안 와.'},{from:'pal',kind:'text',
      text:window.KkulDMVoice.nightHello(resident.id,options.getBond(resident.id))||voices[resident.id][0]}];
    show('home');
  }
  window.KkulSleep = {mount(config){options=config;},open,clear};
}());
