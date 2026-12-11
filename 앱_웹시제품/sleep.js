/* Optional scripted, on-device conversations. Thought naming and refocusing follow
 * WHO, Doing What Matters (2020). The awake route draws on AASM stimulus control
 * (Edinger et al., 2021, doi:10.5664/jcsm.8986). No transcript is persisted. */
(function () {
  'use strict';

  const voices = {
    // The first line only says the resident is here. It asks for no reason and guesses no feeling.
    mugi: ['나도 이불 속에 잎만 쏙 내놓고 있어. 얘기하고 싶으면 해도 되고, 그냥 있어도 돼.', '잎사귀는 접어 놓을게. 잘 자라는 말도 아껴 둘게.'],
    bami: ['응, 듣고 있어. 귀 하나는 네 쪽으로 쫑긋. 천천히 해도 돼.', '귀 한쪽 접고 나도 좀 쉴게.'],
    nabi: ['나 여기 있어. 이불 한쪽 꾹꾹 누르는 중이야. 하고 싶은 말 있으면 해.', '여기 이불 한 귀퉁이, 네 몫으로 남겨 놨어.'],
    dori: ['손수건 베고 막 누웠어. 와 줘서 반가워. 아무 얘기나 해도 돼.', '파란 손수건은 베개 옆에 둘게. 편히 쉬어.'],
    tori: ['도토리 모자 벗고 누웠는데 톡이 왔네. 반가워. 편한 대로 해.', '모자도 나도 오늘은 여기까지. 너도 편히 쉬어.'],
    nunu: ['베개 자국이 아직 이마에 있어. 문자 왔네. 하고 싶은 얘기 하면 돼.', '이불을 턱까지 올렸어. 답장은 내일 해도 돼.'],
    bibi: ['유리 조각 내려놓고 네 문자부터 봤어. 편할 때 말해 줘.', '내가 주운 초록빛은 내일 보여 줄게.'],
    dot: ['가방에서 빗방울 떨어지는 소리가 나. 문자 왔네. 뭐든 편하게 말해.', '가방은 문 옆에 살며시 놓을게.'],
    podo: ['목도리 끝을 베개 밑에 넣고 있었어. 와 줘서 좋아. 편한 만큼만 말해.', '목도리 반은 네 쪽에 덮어 둘게.'],
    sori: ['응, 문자 봤어. 천천히 말해도 돼. 말 안 해도 돼.', '나는 느릿느릿 쉴게. 너도 네 속도로 쉬어.'],
    miyu: ['리본 풀어서 머리맡에 반듯하게 놓던 참이야. 문자 왔네. 하고 싶은 말 있으면 해.', '리본은 내일 아침에 다시 묶을게. 너도 편히 쉬어.'],
    jadu: ['꽃관은 물컵에 꽂아 두고 막 누웠어. 문자 반가워. 얘기해도 되고, 그냥 있어도 돼.', '꽃관은 아침에 다시 쓸게. 오늘은 여기까지, 편히 쉬어.']
  };
  // Replies to a picked line. They say back what the player picked and never name a feeling the player did not.
  const tomorrow = {
    mugi:'내일 일 얘기구나. 오늘 할 몫은 여기까지만 두자. 난 잎 한 장만 삐죽 내놓고 옆에 있을게.',
    bami:'내일 일을 골랐네. 귀를 이불 쪽으로 살짝 접어 놓고 같이 있어 볼까? 안 해도 돼.',
    nabi:'내일 일 얘기 들었어. 내일 일은 아침에 같이 생각하자. 지금은 이불 한 귀퉁이만 꾹 눌러 봐도 돼.',
    dori:'손수건 한 칸 접고, 내일 일은 거기 잠깐 둘까? 지금 다 정해 두지 않아도 돼.',
    tori:'내일 일이구나. 내 도토리 모자 밑에 잠깐 놔 두자. 오늘 밤은 여기까지 해도 돼.',
    nunu:'내일 일 얘기 잘 들었어. 베개는 넓어. 편한 쪽으로 조금 돌아누워도 돼.',
    bibi:'내일 일 얘기 받았어. 물결은 내가 좀 보고 있을게. 손끝에 닿는 이불만 가만 느껴 봐도 돼.',
    dot:'내일 일은 작은 가방에 넣어서 옆에 내려둬도 돼. 지금 안 꺼내도 돼.',
    podo:'내일 일 얘기 들었어. 끝까지 안 풀어도 돼. 네 쪽에 폭신한 끝을 놓아둘게.',
    sori:'내일 일 얘기구나. 내일은 내일 와도 돼. 넌 지금 속도로 쉬어도 돼.',
    miyu:'내일 일 얘기구나. 내 리본 상자에 잠깐 넣어 두자. 뚜껑은 아침에 열어도 돼.',
    jadu:'내일 일을 골랐구나. 리본으로 살짝 묶어서 머리맡에 두자. 푸는 건 아침에 해도 돼.'
  };
  const replies = {
    just: {label:'그냥 와 봤어', id:'nightJust', step:'home',
      words:'와 줘서 반가워. 이야기해도 되고, 말없이 같이 있어도 돼. 내가 옆에서 같이 쉴까, 아니면 지금은 폰을 내려놓고 싶어?'},
    deadline: {label:'내일 일이 떠올라', id:'nightDeadline', step:'thought'},
    thought: {label:'했던 말이 떠올라', id:'nightWorry', step:'thought',
      words:'했던 말 얘기구나. 더 풀어 놓아도 되고, 여기까지만 해도 돼. 폰을 내려놓고 손끝에 닿는 이불 감촉을 느껴 봐도 좋아.'},
    awake: {label:'잠깐 일어나 있을래', id:'nightAwake', step:'awake',
      words:'일어나 있고 싶을 때도 있지. 안전하게 움직일 수 있으면 가까운 의자에서 종이책을 좀 보다가 졸릴 때 침대로 돌아와. 어지러우면 지금 자리에서 편한 자세로 쉬어.'},
    noise: {step:'home', words:'불빛이나 소리 얘기구나. 줄일 수 있는 게 있으면 딱 하나만 편하게 바꿔 봐. 그대로 쉬어도 괜찮아.'},
    comfort: {step:'home', words:'문자 줘서 고마워. 더 얘기해도 되고, 여기까지만 해도 돼. 내가 옆에서 같이 쉴까, 아니면 지금은 폰을 내려놓고 싶어?'},
    urgent: {step:'home', words:'문자해 줘서 고마워. 지금 곁에 있어 줄 사람에게 연락해 줘. 당장 다칠 것 같다면 아래에서 바로 도움받을 연락처를 볼 수 있어.'}
  };
  // What each resident says by the bed to a typed line. None of it names a feeling or a cause: it greets, thanks,
  // wishes good night, keeps company, or says it heard, and it asks about bed or phone at most once per talk.
  const chat = {
    mugi:{greet:'안녕. 와 줘서 반가워. 잎사귀 살짝 흔들었어.',thanks:'나야말로. 잎 한 장 더 내밀게.',bye:'응, 잘 자. 잎사귀는 접어 놓을게.',
      here:'응, 옆에 있어. 말은 안 해도 돼.',heard:['잎 한 장 쫑긋 세우고 들었어. 더 얘기해도 되고, 여기서 멈춰도 돼.','들었어. 이불 속에서 잎만 살짝 끄덕였어. 천천히 해도 돼.'],
      ask:'나랑 같이 쉴래, 아니면 폰은 내려놓고 싶어?'},
    bami:{greet:'응, 안녕. 귀 쫑긋 했어.',thanks:'별말을. 귀 하나 더 기울일게.',bye:'응, 잘 자. 귀 접고 나도 쉴게.',
      here:'여기 있어. 귀는 네 쪽으로 열어 둘게.',heard:['들었어. 귀 한쪽은 계속 네 쪽이야. 더 말해도 되고 안 해도 돼.','응, 잘 들었어. 천천히 이어도 돼.'],
      ask:'같이 쉴까? 아니면 폰 내려놓을래?'},
    nabi:{greet:'왔어? 이불 꾹꾹 누르다 인사한다. 안녕.',thanks:'뭘. 나도 좋은데.',bye:'그래, 잘 자. 이불 덮어 줄게.',
      here:'나 여기 있어. 이불 한쪽 비워 둘게.',heard:['들었어. 이불 꾹꾹 누르면서 듣는 중이야. 더 해도 돼.','응, 알겠어. 하고 싶으면 더 말해. 안 해도 되고.'],
      ask:'옆에서 같이 쉴래, 폰 내려놓을래?'},
    dori:{greet:'안녕. 손수건 베고 인사해.',thanks:'나도 고마워. 와 줘서 좋았어.',bye:'잘 자. 손수건 한 귀퉁이 덮어 둘게.',
      here:'응, 같이 있을게. 말 안 해도 괜찮아.',heard:['잘 들었어. 손수건 접어 놓고 있었어. 더 해도 되고, 여기서 쉬어도 돼.','응, 듣고 있어. 천천히 해.'],
      ask:'같이 쉴까, 아니면 폰은 내려놓을래?'},
    tori:{greet:'어, 안녕. 모자 살짝 들었어.',thanks:'에이, 뭘. 나도 반가웠어.',bye:'잘 자. 모자 이불 삼아 쉴게.',
      here:'여기 있어. 모자 쓰고 옆에 앉을게.',heard:['들었어. 도토리 모자 고쳐 쓰고 듣는 중이야. 더 말해도 돼.','응, 알겠어. 이어 말해도 되고 여기서 쉬어도 돼.'],
      ask:'같이 쉴래, 폰 내려놓을래?'},
    nunu:{greet:'안녕. 베개에 얼굴 반쯤 묻고 인사해.',thanks:'나도 고마워. 천천히 쉬어.',bye:'잘 자. 이불 턱까지 올려 줄게.',
      here:'응, 있을게. 베개 반 쪽 비워 놨어.',heard:['들었어. 베개에 기대서 듣는 중이야. 이어 말해도 되고 쉬어도 돼.','응, 천천히 해. 서두르지 않아도 돼.'],
      ask:'같이 쉴까, 아니면 폰 내려놓을래?'},
    bibi:{greet:'안녕. 왔네.',thanks:'그래. 나도.',bye:'잘 자. 내일 봐.',
      here:'여기 있어. 말 안 해도 돼.',heard:['들었어. 유리 조각 내려놓고 들었어. 더 해도 돼.','응, 알았어. 이어도 되고 멈춰도 돼.'],
      ask:'같이 쉴래, 폰 내려놓을래?'},
    dot:{greet:'안녕. 가방 문 옆에 놓고 인사해.',thanks:'나도 고마워. 와 줘서 좋았어.',bye:'잘 자. 가방은 살며시 내려놓을게.',
      here:'응, 곁에 있을게. 빗소리만 작게 날 거야.',heard:['들었어. 가방 속 빗방울 소리랑 같이 듣고 있어. 더 말해도 돼.','응, 알겠어. 천천히 이어도 되고 쉬어도 돼.'],
      ask:'같이 쉴까, 폰 내려놓을래?'},
    podo:{greet:'안녕. 목도리 끝 살짝 흔들었어.',thanks:'나도 와 줘서 좋았어. 고마워.',bye:'잘 자. 목도리 반은 네 쪽에 덮어 둘게.',
      here:'응, 여기 있어. 목도리 반 쪽 나눠 줄게.',heard:['들었어. 목도리에 턱 묻고 잘 들었어. 더 해도 되고 쉬어도 돼.','응, 천천히. 여기까지만 해도 괜찮아.'],
      ask:'같이 쉴까, 폰 내려놓을래?'},
    sori:{greet:'응, 안녕. 천천히 왔네.',thanks:'응, 나도 고마워. 천천히 쉬자.',bye:'응, 잘 자. 느릿느릿 쉴게.',
      here:'응. 여기 있어. 서두르지 않아도 돼.',heard:['응, 들었어. 느릿느릿 듣고 있어. 이어도 되고 쉬어도 돼.','응, 알겠어. 네 속도대로 해.'],
      ask:'같이 쉴까, 폰 내려놓을래?'},
    miyu:{greet:'왔네. 안녕. 리본은 벌써 풀어 놨어.',thanks:'응. 나도 와 줘서 좋았어.',bye:'잘 자. 베개 모서리는 내가 반듯하게 펴 둘게.',
      here:'여기 있어. 꼬리 끝만 네 쪽에 둘게.',heard:['들었어. 꼬리 끝을 말고 가만히 듣고 있었어. 더 해도 되고, 여기서 멈춰도 돼.','응, 알았어. 이어도 되고 거기까지만 해도 돼.'],
      ask:'같이 쉴래? 아니면 폰은 내려놓을래?'},
    jadu:{greet:'안녕, 왔구나. 꽃관은 물컵에 꽂아 뒀어.',thanks:'나도 고마워. 와 줘서 마음이 보들해졌어.',bye:'응, 잘 자. 나도 꽃관 옆에서 쉴게.',
      here:'응, 옆에 있을게. 조용히 있어도 좋아.',heard:['들었어. 꽃관 끝을 만지작거리면서 듣고 있었어. 더 해도 되고, 여기서 쉬어도 돼.','응, 알았어. 천천히 이어도 되고 멈춰도 돼.'],
      ask:'같이 쉴까? 아니면 폰은 내려놓고 싶어?'}
  };
  const stay = {mugi:'나는 여기서 들을게.',bami:'여기 있어.',nabi:'옆에 앉아 있을게.',dori:'끝까지 들을게.',tori:'나 여기 있어.',
    nunu:'천천히 해. 기다릴게.',bibi:'듣고 있어.',dot:'곁에 있을게.',podo:'조용히 들을게.',sori:'천천히. 나는 서두르지 않아.',miyu:'여기 있을게. 네가 다 말할 때까지.',jadu:'옆에 있을게. 천천히 해도 돼.'};
  // A typed line that no other part answered. It only echoes the player's own short words (quoted, never read into),
  // says the resident is here, and asks about bed or phone once, so no line comes back word for word.
  // A bare hello, or a question about what the resident is doing: the resident's own short line answers it. The general
  // chat voice would invent an event of the resident's day here, and the player never asked for a story at night.
  const askingAfter = s => /^(?:너)?(?:지금)?(?:뭐해|뭐하고있(?:어|었어|니)|뭐하는중|오늘뭐했어|뭐했어|뭐하고있었어)[?？.!~]*$/.test(s);
  function bareSocial(text) {
    const s = String(text || '').replace(/\s/g,'').toLowerCase();
    return /^(?:안녕|하이|ㅎㅇ|헬로|왔어|나왔어)[.!~]*$/.test(s) || askingAfter(s);
  }
  function plainReply(id, text, conversation) {
    const v = chat[id] || chat.sori, t = String(text || '').trim(), s = t.replace(/\s/g,'').toLowerCase();
    const prior = (conversation || []).filter(m => m.from !== 'me').map(m => m.text);
    const said = line => prior.includes(line);
    const asked = prior.some(line => line.includes(v.ask));
    let lead = [], tool;
    if (/^(?:안녕|하이|ㅎㅇ|헬로|왔어|나왔어)[.!~]*$/.test(s)) lead = [v.greet];
    else if (askingAfter(s)) lead = [v.here];
    else if (/^(?:고마워|고맙|감사|땡큐|ㄱㅅ)/.test(s)) lead = [v.thanks];
    else if (/^(?:잘자|굿나잇|굿밤|안녕히|좋은밤|내일봐)/.test(s)) {lead = [v.bye]; tool = 'rest';}
    else if (/^(?:응|어|웅|네|넵|예|그래|좋아|알겠어|오케이|ㅇㅇ|옹)[.!~]*$|(?:같이|옆에|곁에)있어|있어줘/.test(s)) lead = [v.here];
    else if (/[?？]/.test(t)) lead = ['물어봐 줘서 좋아. 오늘 밤에 답을 다 못 찾아도 괜찮아. ' + (stay[id] || stay.sori)];
    let line = lead.find(l => !said(l));
    if (!line) {
      const bare = t.replace(/[.!~…\s]+$/,''), quote = bare.replace(/[^가-힣]/g,'').length >= 3 && t.length <= 18 && !/[?？]/.test(t) ? '“' + bare + '”라고 했구나. ' : '';
      const options = [];
      for (const h of v.heard) options.push(quote + h, h);
      line = options.find(l => !said(l)) || v.heard[prior.length % v.heard.length];
      if (!asked && !tool) line += ' ' + v.ask;
    }
    return tool ? {text:line, tool} : {text:line};
  }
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
    // A scripted reply belongs to a picked chip only. Typed words never get a reply that assumes a topic
    // from a keyword guess.
    const scripted=typed?'':key==='deadline'?tomorrow[resident.id]:replies[key].words, T=window.KkulTurn;
    const before=conversation.at(-1);
    let answer=null;
    if(typed){
      // Safety first: the shared classifier covers crisis, check-ins and body emergencies for every typed line.
      answer=window.KkulDialogue?.policyReply(resident.id,words,'night',{history:conversation})||null;
      if(['crisis','checkin','body'].includes(answer?.safetyKind))key='urgent';
      // The word guess in theme() is only a fallback for when the shared classifier is missing. When the classifier ran
      // and let the line pass (a figure of speech like "창피해서 죽고 싶어"), the line is ordinary night talk.
      else if(!answer&&key==='urgent'){
        if(window.KkulDialogue?.policyReply)key='comfort';
        else answer={text:replies.urgent.words};
      }
      if(!answer&&bareSocial(words))answer=plainReply(resident.id,words,conversation);
      if(!answer){
        // Then the general chat engine, so a typed line gets a natural answer that follows what was said.
        // Sleepiness, the phone and a due time are led towards the bed first.
        answer=T?.night(resident.id,words,conversation,key,{scripted,restLine:voices[resident.id][1]}) ||
          window.KkulDMVoice?.reply(resident.id,{kind:'text',text:words,history:conversation,
          bond:options.getBond(resident.id),night:true,previous:before?.text||''}) || null;
        if(answer&&T&&!answer.tool)answer=T.enrich(resident.id,words,conversation,answer,{channel:'night',night:true});
      }
      // Only when that engine returns nothing: the resident's own short line.
      if(!answer)answer=plainReply(resident.id,words,conversation);
    }
    const wordsBack=answer?.text || scripted || replies.comfort.words;
    conversation.push({from:'me',kind:'text',text:words,at:Date.now()},{from:'pal',kind:'text',text:wordsBack,beat:answer?.beat,tool:answer?.tool,source:answer?.safety?'safety':undefined,safetyKind:answer?.safety?answer.safetyKind:undefined,at:Date.now()});
    if(conversation.length>82)conversation.splice(1,2);
    show(key);
  }

  function theme(text) {
    // Typed words are never sorted into a topic. Only an immediate risk statement is routed, and the shared classifier answers it.
    const clauses = text.replace(/\s/g,'').split(/[.!?。…,\n]|하지만|그런데|근데|대신/);
    for (const part of clauses) {
      const immediateRisk = /(?:죽고|자해하고|자살하고)싶|(?:목숨을끊|자해하|자살하)(?:려해|려고해|고싶)/.test(part);
      if (immediateRisk && !/싶(?:지|진|는건아|은건아|은게아)|생각.{0,3}(없|아니)/.test(part)) return 'urgent';
    }
    return 'comfort';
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
      // Only the resident has spoken here. What the player says is what the player picks or types below.
      thread.append(bubble(resident.name,greeting,false));
      fragment.append(el('p','ks-note','한마디 골라도 되고, 안 골라도 돼.'));
      const choices = el('div','ks-choices');
      choices.setAttribute('role','group');
      choices.setAttribute('aria-label','빠른 답장');
      for (const k of ['just','deadline','thought','awake']) {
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
        else if ((tool === 'books' || !tool && (key === 'deadline' || key === 'thought')) && options.openBooks) next.append(button('nightBooks','잠 안 올 때 쓰는 기술 보기',options.openBooks,'ks-link'));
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
    conversation=[{from:'pal',kind:'text',
      text:window.KkulDMVoice.nightHello(resident.id,options.getBond(resident.id))||voices[resident.id][0]}];
    show('home');
  }
  window.KkulSleep = {mount(config){options=config;},open,clear};
}());
