/* Device-local village conversations. Each exchange has its own storage key so
   two windows sending at once never replace one another's conversation. */
(function () {
  'use strict';

  const prefix = 'kkuljam.village.dm.v1/';
  const turnLimit = 40;
  const sessionTurnLimit = 64;
  const stickers = new Set(['🌱','🌙','🫶','🍵','🐾','🧸']);
  const cache = new Map(), pending = new Map(), ephemeral = new Map();
  let residents = [], settings, listening = false, sequence = 0, readBlocked = false, occupant = '';
  const tab = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);

  function localDay(stamp) {
    const date = new Date(stamp);
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  }
  function validText(text, limit) {
    return typeof text === 'string' && text.trim() !== '' && Array.from(text).length <= limit;
  }
  function validContent(message) {
    if (!message || !validText(message.text, 1500)) return false;
    if (message.kind === 'text') return true;
    if (message.kind === 'sticker') return message.from === 'me' || stickers.has(message.text) || message.text==='🥺';
    return message.from === 'pal' && (message.kind === 'photo' || message.kind === 'selfie') &&
      (message.shot === 0 || message.shot === 1 || message.kind === 'photo' && validText(message.keep, 80));
  }
  function incoming(id, at, answer) {
    if (!answer) return null;
    const kind = answer.kind || 'text';
    const message = {id, at, from:'pal', kind, text:typeof answer === 'string' ? answer : answer.text};
    if (answer.beat) message.beat = answer.beat;
    if (answer.safety) {message.source = 'safety'; message.safetyKind = answer.safetyKind;}
    else if (answer.policy) message.source = 'settings';
    if (answer.worldHint) message.worldHint = answer.worldHint;
    if (answer.tool) message.tool = answer.tool;
    if (kind === 'photo' && answer.keep) message.keep = answer.keep;
    else if (kind === 'photo' || kind === 'selfie') message.shot = answer.shot;
    if (kind === 'selfie') message.artVersion = 3;
    return validContent(message) ? message : null;
  }
  function chatSaved() {return window.KkulKeepsakes?.policy().chat === true;}
  function save(key, value) {
    // Authored village deliveries and their read flags contain no user's words.
    // A privacy setting change must never promote an earlier private exchange.
    const publicMail = key.startsWith('hello/') || key.startsWith('read/hello/');
    if(value!==null && (ephemeral.has(key) || (!publicMail && !chatSaved()))){
      ephemeral.set(key,value);cache.set(key,value);return true;
    }
    ephemeral.delete(key);
    if (value === null) cache.delete(key);
    else cache.set(key, value);
    try {
      if (value === null) localStorage.removeItem(prefix + key);
      else localStorage.setItem(prefix + key, JSON.stringify(value));
      pending.delete(key);
      return true;
    } catch (_) {
      pending.set(key, value);
      return false;
    }
  }
  function storedRecords() {
    const stored = new Map();
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      const raw = localStorage.getItem(key);
      try { stored.set(key.slice(prefix.length), JSON.parse(raw)); }
      catch (_) { stored.set(key.slice(prefix.length), null); } // reset() can still remove a damaged record.
    }
    return stored;
  }
  function sync() {
    try {
      const fresh = storedRecords();
      cache.clear();
      fresh.forEach((value, key) => cache.set(key, value));
      for (const [key, value] of Array.from(pending)) {
        pending.delete(key); save(key,value);
      }
      ephemeral.forEach((value,key)=>cache.set(key,value));
      readBlocked = false;
      return true;
    } catch (_) { readBlocked = true; return false; }
  }
  function isSessionOnly() { return readBlocked || pending.size > 0; }
  function notify() { settings?.onChange?.(); }
  function storageChanged(event) {
    if (event.key !== null && !event.key?.startsWith(prefix)) return;
    // A reset from another window also drops any unsaved session-only changes.
    if (event.key === null) {pending.clear();ephemeral.clear();}
    else if(event.newValue===null){pending.delete(event.key.slice(prefix.length));ephemeral.delete(event.key.slice(prefix.length));}
    sync();
    notify();
  }
  function records(id, source=cache) {
    const rows = [];
    for (const [key, value] of source) {
      const reaction = key.startsWith('reaction/');
      if (!reaction && !key.startsWith('send/') && !key.startsWith('hello/')) continue;
      const row = reaction ? value?.ack : value;
      if (!row || !residents.includes(row.pal) || (id && row.pal !== id)) continue;
      if (!Number.isSafeInteger(row.at) || !Number.isSafeInteger(row.turn) || !Number.isInteger(row.day)) continue;
      if (!Array.isArray(row.messages)) continue;
      if (!row.messages.every(m => validContent(m) && typeof m.id === 'string' &&
        ['me', 'pal'].includes(m.from))) continue;
      rows.push({key, row});
    }
    return rows.sort((a,b) => a.row.at - b.row.at || a.row.turn - b.row.turn || a.key.localeCompare(b.key));
  }
  function creditKeys(rows) {
    const earned = new Set(), byDay = new Map();
    for (const {key, row} of rows) {
      if (!key.startsWith('send/')) continue;
      const count = byDay.get(row.day) || 0;
      if (count >= 2) continue;
      earned.add(key);
      byDay.set(row.day, count + 1);
      if (earned.size === 5) break;
    }
    return earned;
  }
  function bond(rows,id) {
    const remembered = window.KkulKeepsakes?.policy().keepsakes ? window.KkulKeepsakes.items(id)
      .filter(i=>i.from!=='friend' && i.kind!=='topic') : [];
    const credits = Math.max(creditKeys(rows).size, new Set(remembered.map(i=>i.kind+'/'+i.action)).size);
    return credits >= 5 ? 2 : credits >= 2 ? 1 : 0;
  }
  function trim(id) {
    const all = records(), own = all.filter(item => item.row.pal === id);
    const credits = creditKeys(own);
    const latestHello = all.filter(item => item.key.startsWith('hello/')).at(-1)?.key;
    const exchanges=own.filter(item=>item.row.messages.length);
    const keep = new Set(exchanges.slice(-turnLimit).map(item=>item.key));
    const session = new Set(exchanges.slice(-sessionTurnLimit).map(item=>item.key));
    for (const {key,row} of own) {
      if (keep.has(key)) continue;
      if (session.has(key)&&ephemeral.has(key)) continue;
      for (const message of row.messages) {
        for (const extra of ['reaction/' + message.id, 'read/' + message.id]) {
          // A recent reply to an old photo can outlive that photo in the thread.
          if (cache.has(extra) && !keep.has(extra)) save(extra, null);
        }
      }
      // Keep only the date and turn of the first five credited exchanges.
      // The most recent greeting date also survives a very busy thread.
      if (credits.has(key) || key === latestHello) {
        if (row.messages.length) save(key, {...row, messages: []});
      } else save(key, null);
      // Extend an open conversation without extending the on-disk retention window.
      // Existing deletion and derived-reply handling already include these session rows.
      if(session.has(key)){ephemeral.set(key,row);cache.set(key,row);}
    }
  }
  function messages(rows, source=cache) {
    const lateHearts = new Set(rows.map(({row}) => row.liked).filter(Boolean));
    return rows.flatMap(({row}) => row.messages.map(m => {
      const copy = {...m};
      const value = source.get('reaction/' + m.id);
      const reaction = typeof value === 'string' ? value : value?.emoji;
      if (validText(reaction, 16)) copy.meReaction = reaction;
      if (lateHearts.has(m.id)) copy.palReaction = '💚';
      return copy;
    }));
  }
  // A live thread can include private, temporary turns. The archive only reads
  // the bytes on this device, even when an unsaved reaction shadows a saved one.
  function archivedThreads() {
    let stored;
    try { stored=storedRecords(); } catch (_) { return []; }
    const rows=records(null,stored);
    return residents.map(id=>({id,messages:messages(rows.filter(item=>item.row.pal===id),stored)}))
      .filter(item=>item.messages.length)
      .sort((a,b)=>b.messages.at(-1).at-a.messages.at(-1).at);
  }
  function thread(id) {
    const rows = residents.includes(id) ? records(id) : [], level = bond(rows,id);
    const life=window.KkulKeepsakes?.world().state?.residents?.find(p=>p.id===id);
    return {messages: messages(rows), bond:level, label:life?.activity || '마을 주민'};
  }
  function unread(rows) {
    return rows.filter(({key,row}) => key.startsWith('hello/') && row.messages.length &&
      !cache.has('read/' + row.messages[0].id));
  }
  function inbox() {
    const all = records();
    return residents.map(id => {
      const rows = all.filter(item => item.row.pal === id);
      const last = rows.filter(item => item.row.messages.length).at(-1)?.row.messages.at(-1);
      const media = {photo:'사진',selfie:'셀카',sticker:'이모티콘'};
      const preview = last && media[last.kind] ? media[last.kind]+' · '+last.text : last?.text || '';
      return {id, unread: unread(rows).length, preview, at:last?.at || 0};
    }).sort((a,b) => b.at - a.at);
  }
  function markRead(id) {
    sync();
    if (!residents.includes(id)) return false;
    const incoming = unread(records(id));
    incoming.forEach(({row}) => save('read/' + row.messages[0].id, true));
    if (incoming.length) notify();
    return incoming.length > 0;
  }
  function voiceContext(id, rows) {
    const history = messages(rows).filter(m => m.from === 'pal');
    const last = history.at(-1);
    const subject = last?.reactionReply ? history.find(m => m.id === last.replyTo) : last;
    // A picture brought back out of the scrapbook is not one of the resident's own album shots.
    const photo = subject && !subject.keep && (subject.kind === 'photo' || subject.kind === 'selfie') ? subject : null;
    const sentMediaCount = {photo:0, selfie:0, sticker:0};
    for (const m of history) if (!m.keep && Object.hasOwn(sentMediaCount, m.kind)) sentMediaCount[m.kind]++;
    return {
      bond: bond(rows,id), turn: rows.reduce((n, {row}) => Math.max(n, row.turn), 0) + 1,
      memory: settings.getMemory?.(id) || '',
      shared:window.KkulKeepsakes?.policy().keepsakes?window.KkulKeepsakes.items(id).filter(i=>i.kind!=='topic'):[],
      routine:window.KkulKeepsakes?.world().state?.residents?.find(p=>p.id===id)?.line || '',
      previous:last?.text || '', lastIncomingKind:last?.keep ? 'text' : last?.kind, lastIncomingShot:last?.shot,
      lastPhotoKind:photo?.kind, lastPhotoShot:photo?.shot, sentMediaCount
    };
  }
  function pickSender(all, last) {
    const active = settings.active?.();
    if (!last) return {id: residents.includes(active) ? active : residents[0], source:'welcome'};
    const previous = last.row.pal;
    if (last.row.source !== 'familiar') {
      const recent = all.filter(item => item.key.startsWith('send/')).at(-1)?.row.pal;
      const visitor = residents.find(id => id !== previous && settings.getMemory?.(id));
      const id = recent || visitor || (active !== previous && residents.includes(active) ? active : '');
      if (id) return {id, source:'familiar'};
    }
    // Give a neighbour who hasn't written (or wrote longest ago) a turn.
    const lastHello = new Map(all.filter(item => item.key.startsWith('hello/')).map(({row}) => [row.pal,row.day]));
    const next = residents.indexOf(previous) + 1;
    const order = [...residents.slice(next), ...residents.slice(0,next)];
    const id = order.sort((a,b) => (lastHello.get(a) ?? Number.MIN_SAFE_INTEGER) -
                                   (lastHello.get(b) ?? Number.MIN_SAFE_INTEGER))[0];
    return {id, source:'neighbour'};
  }
  function refresh() {
    const before = isSessionOnly();
    sync();
    if (!residents.length || occupant || window.KkulRhythm?.intent?.mode==='quiet' || window.KkulKeepsakes?.quiet() || window.KkulFriendship?.quiet()) return false;
    // With the player's agreement, a hello waits near the usual bedtime and through the morning after a short night.
    const soft = window.KkulKeepsakes?.gentle?.() || {};
    if (soft.nearBed || soft.shortNight) return false;
    const scene=window.JaduStory;
    const now = scene?.greetingAt ?? Date.now(), day = localDay(now), all = records();
    const last = all.filter(item => item.key.startsWith('hello/')).at(-1);
    // Being away never stacks hellos: while one still waits unread, no second one is written.
    if (all.some(item => item.key.startsWith('hello/') && item.row.messages.length && !cache.has('read/' + item.row.messages[0].id))) {
      if (before !== isSessionOnly()) notify();
      return false;
    }
    if (last && day - last.row.day < 2) {
      if (before !== isSessionOnly()) notify();
      return false;
    }
    const {id, source} = scene ? {id:'jadu',source:'welcome'} : pickSender(all, last);
    const own = all.filter(item => item.row.pal === id);
    const context = voiceContext(id, own);
    const key = 'hello/' + day;
    const voice = window.KkulDMVoice;
    const book=window.KkulKeepsakes, memory=last && book?.previousItem(id);
    // An opening can follow up on a shared moment, or be a small glimpse of
    // what the resident would have been doing even if the player stayed away.
    const earlier=memory && !own.some(({row})=>row.memoryId===memory.id);
    const followup=earlier?book.callback(memory,id):'';
    const first=!own.length && !scene && !followup && window.KkulBonds?.met?.(id)===false;
    const opening=scene?.initial || followup || (first && window.KkulBonds.opening(id)) || window.KkulFriendship?.spontaneous(id,'dm') || (own.length && voice.attachment?.(id,context,'opening')) || voice.opening(id,context);
    const message=incoming(key,now,opening);
    if (!message) return false;
    const row = {pal:id, at:now, day, turn:context.turn, source, messages:[message]};
    if (scene) {
      // Preserve the two times and independent message IDs in the demonstration thread.
      const later=incoming(key+'/goodnight',scene.goodnightAt,scene.goodnight);
      if(!later) return false;
      row.messages.push(later);
    }
    if(followup)row.memoryId=memory.id;
    if (source === 'familiar' && context.bond > 0) {
      const warm = /^(고마워|나도 좋아|좋아|반가워|잘 ?자|안녕|같이 놀자|오늘 뭐 했어)[\s~.!?♡♥]*$/u;
      const like = messages(own).reverse().find(m => m.from === 'me' && !m.palReaction &&
        (m.kind === 'sticker' || warm.test(m.text)));
      if (like) row.liked = like.id;
    }
    save(key, row);
    trim(id);
    if (last && last.row.pal !== id) trim(last.row.pal);
    notify();
    return true;
  }
  function send(id, input) {
    if (!residents.includes(id) || !input || !['text','prompt','sticker'].includes(input.kind)) return false;
    if (!validText(input.text, 240) || (input.kind === 'sticker' && !stickers.has(input.text))) return false;
    const dialogue=window.KkulDialogue, scope='dm/'+id;
    if(dialogue?.busy(scope))return false;
    if(input.kind==='text')window.KkulRhythm?.setIntent(input.text);
    sync();
    const rows = records(id), history = messages(rows);
    const quoted = history.find(m => m.id === input.replyTo), text = input.text.trim();
    const ticket=input.kind==='text'&&dialogue?.startTurn?.(scope,id,text);
    const context = {...voiceContext(id, rows), channel:'dm', kind:input.kind, text:window.KkulEveryday?.greetFix?.(text) || text, quoted:quoted?.text || '',
      quotedKind:quoted?.keep ? 'text' : quoted?.kind, quotedShot:quoted?.shot, quotedId:quoted?.id, history};
    // The reply may already use the warmer voice of the stage reached this turn.
    const scene=id==='jadu' && window.JaduStory;
    const now = scene ? scene.textAt+Math.max(0,history.length-2)*1000 : Date.now(), day = localDay(now);
    const key = 'send/' + id + '/' + tab + '-' + (++sequence) + '-' + now;
    const row = {pal:id, at:now, day, turn:context.turn, messages:[]};
    context.bond = bond([...rows, {key,row}],id);
    const voice = window.KkulDMVoice, palId = key + '/pal';
    const book=window.KkulKeepsakes;
    // Medicine, alcohol, crisis wording and serious events are answered first, by a
    // fixed line, before any rule or model stage (and also when the line quotes another).
    const riskCheck=input.kind==='text' && dialogue?.riskLevel?.(text,history)==='ambiguous' && dialogue.canSend?.(scope);
    const safeAnswer=input.kind==='text' && dialogue?.safety?.(text,{id,modelCheck:!!riskCheck,place:window.KkulKeepsakes?.world?.().state?.residents?.find(p=>p.id===id)?.place,
      quiet:!!window.KkulKeepsakes?.quiet?.(),channel:'dm',history});
    const strained=input.kind==='text' && !!dialogue?.strain?.(text,history);
    // right after a safety answer nothing light is said, whatever the next line is (a laugh, a topic, a goodbye)
    const held=!safeAnswer && input.kind==='text' && (!quoted || quoted.source==='safety') && window.KkulEveryday?.hold?.(id,text,history,{channel:'dm'});
    const over=safeAnswer && typeof safeAnswer==='object' && safeAnswer.safetyKind && !/^(?:crisis|checkin|body|chest|bleed)$/.test(String(safeAnswer.safetyKind)) && !quoted && window.KkulEveryday?.over?.(id,text,history,{channel:'dm'});
    // "칼 샀어", "무서워", "그냥" right after a crisis answer: no goodbye, so not answered with "rest well"
    const rest=safeAnswer && typeof safeAnswer==='object' && /^(?:crisis|checkin)$/.test(String(safeAnswer.safetyKind)) && !quoted && window.KkulEveryday?.notRest?.(id,text,history,safeAnswer,{channel:'dm'});
    const policyAnswer=over || rest || safeAnswer || held || input.kind==='text' && dialogue?.policyReply(id,text,'dm',{modelCheck:!!riskCheck,history});
    const scripted=!policyAnswer && scene && scene.reply(input,history);
    // Bedtime trouble comes before small talk: it is answered in the resident's voice with the way to the room's tool.
    const cue = scripted || !policyAnswer && input.kind==='text' && !quoted && dialogue?.sleepCue?.(id,text,{channel:'dm',history});
    const turns=window.KkulTurn;
    // "보여줘" after a line about a photo in the scrapbook brings out that very photo, not a nod.
    const about=quoted ? rows.find(item=>item.row.messages.some(m=>m.id===quoted.id))?.row : rows.findLast(item=>item.row.messages.length)?.row;
    const said=quoted || about?.messages.at(-1);
    const shown=!policyAnswer && !cue && input.kind==='text' && about?.memoryId && said?.from==='pal' && !said.keep &&
      /보여|보고\s*싶|볼래|보자|봐도\s*돼|나도\s*(?:볼|봐)|꺼내\s*(?:줘|봐\s*줘)|(?:어떤|무슨|어느)\s*사진/.test(text) &&
      !/안\s*(?:봐|볼|보고)|보여\s*주지\s*마|됐어|싫|괜찮아/.test(text) && voice.keptPhoto?.(id,about.memoryId) || null;
    // Read a greeting only after safety, explicit goodbyes and quoted messages have been handled.
    let contextual=null;
    if(!policyAnswer&&!cue&&!shown&&input.kind==='text'&&!quoted){
      contextual=dialogue?.afterGoodbye?.(id,text,history)||(window.KkulEveryday?.notBye?.(text)?null:dialogue?.polite(id,text,history))
        ||turns?.greetingReply?.(id,text,history,{channel:'dm'});
      if(!contextual){
        const topic=turns?.afterGreeting?.(id,text)||text;
        // one of two best friends who have fallen out today, asked what is wrong, says what it is about (village-tiffs.js)
        const tiff=window.KkulTiffs?.asked?.(id,topic,null,history);
        contextual=(tiff?{text:tiff,grounded:true}:null)||window.KkulNeighborTalk?.itemReply?.(id,topic)
          ||window.KkulInterests?.reply(id,topic,history,{channel:'dm'})||turns?.answer(id,topic,history,{channel:'dm'})
          ||window.KkulNeighborTalk?.dm(id,topic,history,key+'/me',true);
      }
    }
    const wantsMemory=!policyAnswer && !contextual && input.kind==='text' && /기억(?:해|해\s*둬|해\s*줘)|기억해\s*줄래/.test(text) && book?.theme(text);
    const remembered=wantsMemory && book.remember(id,text,key+'/me');
    let answer = policyAnswer || cue || shown || contextual || (remembered ? {text:'응. ‘'+remembered.title+'’로 기억해 둘게.'} :
      wantsMemory ? {text:'이 이야기를 남기고 싶으면 대화 정보에서 기억 설정을 열 수 있어. 지금은 그냥 여기서 들을게.'} :
      (input.kind==='text' && dialogue?.grounding(id,text,history.findLast(message=>message.from==='me'),history)) || voice.attachment?.(id,context,'reply'));
    let pal = incoming(palId,now,answer);
    if (!pal) {
      answer = voice.reply(id,context);
      pal = incoming(palId,now,answer);
    }
    if (!pal) return false;
    if(input.kind==='text'&&!policyAnswer&&!scripted&&!answer.keep){
      const check=dialogue?.foodReview?.(text,history,pal.text,window.KkulVillage?.visitContext?.(id),true);
      if(check){answer=check;pal=incoming(palId,now,answer);}
    }
    // A correction the rule engine only nodded at is said back ("아, 작업실이구나."); with a model connected the model answers it.
    if(input.kind==='text'&&!policyAnswer&&!answer.closing&&!answer.grounded&&!answer.worldHint&&!answer.memoryId&&/^(?:응+|으응|그러게|접수|어어+|엉|음|아|그렇구나)[.!~… ]*$/u.test(pal.text.trim())){
      const echo=dialogue?.fixEcho?.(text);
      if(echo){answer={...answer,text:echo};pal=incoming(palId,now,answer)||pal;}
    }
    if(input.kind==='text'&&!policyAnswer&&strained&&!answer.closing&&!answer.grounded&&!answer.worldHint&&!answer.memoryId){
      // Someone who is struggling gets no hobby prop line from the rule engine either.
      const quiet=dialogue?.calm?.(id,text,history,pal.text);
      if(quiet){answer={text:quiet};pal=incoming(palId,now,answer);}
    }
    if(input.kind==='text'&&!quoted&&!wantsMemory&&!answer.memoryId&&!answer.policy&&!answer.grounded&&!answer.worldHint&&dialogue?.missingRecall?.(scope,text)){
      answer={text:'잠깐, 그건 이 방에서 무슨 얘기였는지 잘 모르겠어.'};
      pal=incoming(palId,now,answer);
    }
    // An ordinary hello is a complete reply. The turn stage may expand an empty fallback.
    if(input.kind==='text'&&!quoted&&!policyAnswer&&!cue&&turns){
      const fuller=turns.enrich(id,text,history,answer,{channel:'dm'});
      if(fuller&&fuller.text!==answer.text){const next=incoming(palId,now,fuller);if(next){answer=fuller;pal=next;}}
    }
    // the last pass: a sad turn takes no cheer, a bare nod asks for the next piece
    if(input.kind==='text'&&!quoted&&!policyAnswer&&!cue){
      const settled=window.KkulEveryday?.settle?.(id,text,history,answer,{channel:'dm'});
      if(settled&&settled.text!==answer.text){const next=incoming(palId,now,settled);if(next){answer=settled;pal=next;}}
    }
    const refs = Array.from(new Set([...(answer.references || []),quoted?.id].filter(Boolean)));
    if(refs.length)row.references=refs;
    const me = {id:key + '/me', from:'me', kind:input.kind === 'sticker' ? 'sticker':'text', text, at:now};
    if(me.kind==='sticker' && window.KkulAvatar){
      const {name, ...appearance}=window.KkulAvatar.get();
      me.avatar=appearance;
    }
    if (quoted) me.replyTo = quoted.id;
    if (validText(answer.reaction, 16)) me.palReaction = answer.reaction;
    // Extra bubbles belong to the same turn for privacy, deletion and ordering.
    const after = scripted?.after || [];
    const concern = id==='jadu' && answer.sleepCue==='cant' && !answer.policy &&
      !history.slice(-12).some(m=>m.from==='pal' && m.text==='🥺');
    function delivered(replies) {
      const extra = concern ? ['🥺'] : after;
      return replies.concat(extra.map((line,i)=>incoming(palId+'/extra/'+i,now,
        {text:line,kind:line==='🥺'?'sticker':'text',tool:concern?answer.tool:undefined})));
    }
    row.messages = [me,...delivered([pal])];
    if(remembered || answer.memoryId)row.memoryId=remembered?.id || answer.memoryId;
    // A later opt-in cannot promote facts from a private earlier turn into a saved reply.
    const privateRows=Array.from(ephemeral.values());
    if(refs.length && privateRows.some(value=>value?.messages?.some(m=>refs.includes(m.id))))ephemeral.set(key,row);
    const modelTurn=!scripted && input.kind==='text' && !quoted && !wantsMemory && !answer.memoryId && !answer.worldHint && !answer.sleepCue &&
      dialogue?.eligible(text,answer,scope) && dialogue.canSend(scope) && !held;
    // With a model connected, every real message is asked about risk first, also when the rule engine answers it.
    const askRisk=input.kind==='text' && !safeAnswer && !!dialogue?.riskAsk?.(text,history) && !!dialogue.canSend?.(scope);
    // a held answer stays, but the model's risk-only pass still runs on the line: it may turn the hold into a safety answer, nothing else
    const generate=(riskCheck||askRisk) && (!policyAnswer || !!held) || modelTurn;
    if(generate)row.messages=[me];
    save(key, row);
    window.KkulBonds?.mark(id,'dm');
    // the same two pages of the shelf, said in a message (village-skills.js): kept without a word here
    if(input.kind==='text')try{window.KkulSkills?.said?.(id,text,{channel:'dm',care:!!policyAnswer});}catch(_){}
    if(generate){
      const entryPolicy=chatSaved();
      // After a reload the model's room buffer is empty; the stored thread gives it the recent turns again.
      if(chatSaved()){
        const restorable=rows.filter(({key,row})=>!ephemeral.has(key)&&!row.memoryId&&!row.messages.some(m=>m.source==='settings'||m.source==='safety'||dialogue.privateLine?.(m.text)));
        dialogue.seed?.(scope,id,messages(restorable));
      }
      dialogue.generate(scope,id,text,{bond:context.bond,listen:answer.beat?.act==='emotion'||strained,strain:strained,noAdvice:!!dialogue.wantsNoAdvice?.(text,history),riskCheck:!!(riskCheck||askRisk),ambiguous:!!riskCheck,onlyRisk:!modelTurn&&(!riskCheck||!!answer.closing||!!held),checked:!!dialogue.checkedRecently?.(history),
        said:history.filter(m=>m.from==='me'&&m.kind!=='sticker').slice(-4).map(m=>m.text)}).then(result=>{
        sync();
        const stored=cache.get(key);
        if(!stored || stored.messages?.length!==1 || result?.cancelled || entryPolicy!==chatSaved())return;
        // A risk-only pass preserves the authoritative on-device action. Failed free
        // generation can never expose the speculative character answer prepared earlier.
        const recovery=!result?.lines?.length&&modelTurn&&result?.fallback!=='rules'?dialogue.recovery(id,text,history,result,scope):null;
        const replies=result?.lines?.length?result.lines.map((line,i)=>incoming(palId+(i?'/'+i:''),now,{text:id==='miyu'&&!result.safety?(window.KkulTurn?.tone?.(id,line)??line):line})):
          [recovery?incoming(palId,now,{text:recovery.text}):pal];
        if(replies.some(item=>!item))return;
        const heldKept=!!held&&!result?.lines?.length&&!recovery;
        for(const line of replies){if(!heldKept)line.source=result?.provider || result?.fallback || 'rules';if(result?.safety)line.safetyKind=result.safetyKind||'crisis';}
        // A generated answer may paraphrase any recent source from this interaction.
        // Forgetting one of those sources must also remove its derived answers.
        const dependencies=result?.lines ? dialogue.sources(scope) : [];
        if(dependencies.length)stored.references=Array.from(new Set([...refs,...dependencies]));
        stored.messages=[me,...(result?.safety || result?.lines?.length ? replies : delivered(replies))];
        if(dependencies.some(ref=>Array.from(ephemeral.values()).some(r=>r?.messages?.some(m=>m.id===ref))))ephemeral.set(key,stored);
        if(!heldKept)dialogue.observe(scope,id,text,replies,me.id);
        save(key,stored);
        dialogue.finishTurn?.(ticket,{...answer,recovery:recovery?.kind,text:replies.map(r=>r.text).join(' ')},result?.provider||result?.fallback);
        trim(id);notify();
      });
    }else if(input.kind==='text' && !quoted && !wantsMemory && !answer.memoryId && !answer.policy && dialogue){
      const allowed=dialogue.sources(scope);
      if(!refs.length || refs.every(ref=>allowed.includes(ref)))dialogue.observe(scope,id,text,row.messages.slice(1).filter(m=>m.kind==='text'),me.id);
    }
    if(!generate)dialogue?.finishTurn?.(ticket,answer);
    trim(id);
    notify();
    return true;
  }
  function react(id, messageId, emoji) {
    if (!residents.includes(id) || !validText(emoji,16)) return false;
    sync();
    const rows = records(id), message = messages(rows).find(m => m.id === messageId);
    if (!message) return false;
    const key = 'reaction/' + messageId;
    const next = message.meReaction === emoji ? null : emoji;
    let ack = cache.get(key)?.ack;
    if (next && !message.meReaction && !ack && message.from === 'pal' && !message.reactionReply) {
      const context = voiceContext(id, rows);
      const response = window.KkulDMVoice.onReaction?.(id,{emoji,message,bond:context.bond,turn:context.turn});
      const at = Math.max(Date.now(), rows.at(-1)?.row.at || 0);
      const reply = incoming('ack/' + messageId,at,response);
      if (reply && (reply.kind === 'text' || reply.kind === 'sticker')) {
        reply.replyTo = messageId;
        reply.reactionReply = true;
        ack = {pal:id, at, day:localDay(at), turn:context.turn, messages:[reply]};
      }
    }
    // One stable key holds the selected emoji and its one-time acknowledgement.
    // Old v1 entries contain only the emoji. Removing it never retracts a reply.
    save(key, ack ? {emoji:next, ack} : next);
    if (ack) trim(id);
    notify();
    return true;
  }
  function init(config) {
    settings = config;
    residents = Array.from(new Set(config.residents)).filter(id => typeof id === 'string' && id.length);
    if (!listening) { window.addEventListener('storage', storageChanged); listening = true; }
    refresh();
  }
  function eraseRow(key,row){
    let ok=save(key,null);
    for(const m of row.messages){
      for(const related of ['reaction/'+m.id,'read/'+m.id]){
        if(cache.has(related) && !save(related,null))ok=false;
      }
    }
    return ok;
  }
  function forgetMemory(memory){
    window.KkulDialogue?.cancel();
    let ok=sync();
    const relatedKeys=new Set();
    for(const {key,row} of records(memory.resident)){
      if(row.memoryId===memory.id || (memory.kind==='topic' && row.messages.some(m=>
        m.from==='me' && (memory.sources||[memory.source]).includes(m.id)))){
        for(const msg of row.messages)relatedKeys.add(msg.id);
        if(!eraseRow(key,row))ok=false;
      }
    }
    // Follow later reminders and quoted replies in chronological order. Their
    // resident lines may contain the exact date or name the user asked to forget.
    for(const {key,row} of records(memory.resident)){
      if((row.references||[]).some(id=>relatedKeys.has(id)) || row.messages.some(m=>relatedKeys.has(m.replyTo))){
        for(const m of row.messages)relatedKeys.add(m.id);
        if(!eraseRow(key,row))ok=false;
      }
    }
    notify();return ok;
  }
  function reset(id) {
    window.KkulTurn?.forget(id);
    window.KkulDialogue?.cancel(id?'dm/'+id:undefined);
    let ok = sync();
    if(id){
      if(!residents.includes(id))return false;
      for(const {key,row} of records(id))if(!eraseRow(key,row))ok=false;
    }else for (const key of Array.from(cache.keys())) if (!save(key, null)) ok=false;
    notify();
    return ok;
  }
  function setOccupant(id){
    const next=residents.includes(id)?id:'';
    if(occupant && next!==occupant)window.KkulDialogue?.cancel('dm/'+occupant);
    occupant=next;
  }
  window.KkulDMStore = {init, inbox, thread, hasSpoken:id=>records(id).some(r=>r.key.startsWith('send/')), bondFor:id=>bond(records(id),id), archivedThreads, markRead, send, react, refresh, reset, forgetMemory, isSessionOnly,setOccupant};
})();
