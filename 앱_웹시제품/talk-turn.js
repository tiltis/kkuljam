/* Turn taking when no model is connected.
   The rule engine listens well but used to hand every turn back ("그랬구나. 계속 말해 봐").
   This module gives the resident its side of a conversation:
   1. it answers questions about what it is doing from the village's own state (activity, line, partner, place, timetable),
   2. it remembers the last few turns (why something was said, a choice it offered, what was talked about face to face),
   3. a hello can stand alone; a question or a story can go further,
   4. at night it leads to the bed instead of to more talk.
   Nothing here is stored: the cross-channel notes live in memory and are gone on reload. Only an agreed day
   for an outing is kept, as a calendar entry without any of the player's words. */
(function () {
  'use strict';
  const W = window;
  const cast = () => W.KkuljamCompanions?.list || [];
  const nameOf = id => cast().find(c => c.id === id)?.name || '';
  const hasFinal = w => {const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;};
  const josa = (w, a, b) => w + (hasFinal(w) ? a : b);
  const flat = t => String(t || '').replace(/[\s.,?!？！~ㅋㅎ…]/g, '');
  const bare = t => String(t || '').trim().replace(/[.!?？！~…\s]+$/, '');
  const plan = id => {try {return W.KkulKeepsakes?.world?.().state?.residents?.find(r => r.id === id) || null;} catch (_) {return null;}};
  const live = id => {try {return W.KkulWorldSocial?.context?.(id) || null;} catch (_) {return null;}};
  const sheet = id => W.KkulConversation?.sheet?.(id) || {ack:['응.'], listen:[], food:'', menu:[]};
  const pals = (history, n = 4) => (history || []).filter(m => m && m.from !== 'me' && m.text).slice(-n);
  const mine = (history, n = 6) => (history || []).filter(m => m && m.from === 'me' && m.text && (!m.kind || m.kind === 'text')).slice(-n);
  const saidLately = (history, line, n = 6) => !!line && pals(history, n).some(m => m.text.includes(line.slice(0, Math.min(12, line.length))));
  // "지난 저녁" ends in "난 " and is not the player's "난"
  const firstPerson = t => /내가|나는|(?<!지)난\s|내\s|나도|우리|나한테|내게|나\s/.test(t);
  const isQuestion = t => /[?？]\s*$/.test(String(t).trim()) || /(?:뭐|뭘|왜|언제|어디|누구|무슨|어떤|어때|몇)[^.!]*(?:야|어|니|냐|지|까|래|데)\s*$/.test(String(t).trim());

  // ---- a resident's way of speaking, applied to the few sentences shared by everyone -----------------
  // Miyu never says these, whichever table or fallback the line came from: this is the last step every shared line passes.
  const miyuBanned = /착각하지\s*마|딱히|(?<![가-힣])흥(?![가-힣])/;
  function miyuSafe(line) {
    const t = String(line).replace(/착각하지\s*마(?:라|[.!~…])*/g, '오해는 하지 마').replace(/딱히\s*/g, '따로 ').replace(/(^|[\s,.!?…~])흥(?![가-힣])[,.!~…]*\s*/g, '$1').replace(/\s{2,}/g, ' ').trim();
    return t || '…';
  }
  // Lines about danger, injury, calling for help or taking care are never drawn out (Nunu) or shouted (Dori).
  const safeWords = /119|109|112|응급|위험|안전|다친|다쳤|아프|아파|전화|확인해|병원|약사|의사|걱정|무섭|놀랐|숨이/;
  // Dori keeps her "!" for good news, invitations and surprises; sad, apology and bedtime lines stay quiet.
  const quietWords = /속상|아깝|미안|괜찮아\?|그랬겠|어떡해|외롭|우울|힘들|잘 자|푹 쉬|쉬어|졸리|많이 보고 싶|말해 줘서/;
  function tone(id, line) {
    if (!line) return line;
    if (id === 'miyu' && miyuBanned.test(line)) return miyuSafe(line);
    if (id === 'nunu') return safeWords.test(line) ? line : line.replace(/([가-힣])\.$/, (m, ch) => {
      // Nunu draws out the last vowel of a statement: "그랬구나아.", "있어어."
      const c = ch.charCodeAt(0) - 0xac00, vowel = Math.floor(c % 588 / 28);
      return ch + (c % 28 ? '' : [0, 2].includes(vowel) ? '아' : [4, 6].includes(vowel) ? '어' : '') + '.';
    });
    if (id === 'dori') return safeWords.test(line) || quietWords.test(line) ? line : line.replace(/\.$/, '!');
    return line;
  }
  const Q = {
    deadline:{d:'언제까지야?', bibi:'언제까지?', nabi:'마감이 언제야?', podo:'기한이 언제야?', sori:'언제까지 하면 돼?'},
    left:{d:'얼마나 남았어?', bibi:'얼마나 남았어?'},
    scope:{d:'오늘은 어디까지만 할 거야?', bibi:'오늘은 어디까지?', nabi:'오늘 몫은 어디까지로 할래?'},
    prep:{d:'준비는 어디까지 했어?', bibi:'준비는?', nabi:'준비 어디까지 함?'},
    how:{d:'어땠어?', podo:'어땠어? 궁금해.', sori:'어땠어? 천천히 말해 줘.'},
    worst:{d:'어디가 제일 막혔어?', bibi:'어디서 막혔어?'},
    bad:{d:'뭐가 제일 별로였어?', bibi:'뭐가 별로였어?'},
    where:{d:'어디로 가?', bibi:'어디로?', nabi:'어디 가는데?'},
    whenDo:{d:'언제 하려고?', bibi:'언제 할 거야?'},
    best:{d:'뭐가 제일 좋았어?', bibi:'뭐가 좋았어?'},
    cause:{d:'무슨 일 있었어?', bibi:'무슨 일?', sori:'무슨 일이야? 천천히 말해 줘.'},
    first:{d:'뭐부터 해 보고 싶어?', bibi:'뭐부터?'},
    you:{d:'너는 뭐 하고 있었어?', bibi:'너는?', nabi:'넌 뭐 하고 있었어?'},
    ate:{d:'너는 뭐 먹었어?', bibi:'너는?', nabi:'넌 뭐 먹었어?'},
    day:{d:'오늘은 어떤 하루였어?', bibi:'오늘 어땠어?', nabi:'오늘 뭐 했어?'}
  };
  const ask = (id, kind) => tone(id, Q[kind][id] || Q[kind].d);
  // Which of these the resident asked last is read back from the sentence itself, so nothing has to be stored.
  function askedKind(line) {
    const t = String(line || '').trim();
    if (!/[?？]$/.test(t)) return '';
    for (const [kind, forms] of Object.entries(Q)) for (const form of Object.values(forms)) if (t.endsWith(form)) return kind;
    if (/맛있었어\?$/.test(t)) return 'taste';
    if (/어쩌다 그랬어\?$|괜찮아\?$/.test(t)) return 'howcome';
    if (/어떤 점이 좋아\?$/.test(t)) return 'liking';
    return 'other';
  }

  // ---- "…을 살펴봐요" -> "…을 살피고 있어": the schedule's caption as something the resident says about itself ----
  const finalOf = ch => (ch.charCodeAt(0) - 0xac00) % 28;
  const dropFinal = ch => {const c = ch.charCodeAt(0) - 0xac00; return String.fromCharCode(0xac00 + c - c % 28);};
  const fixed = [
    [/살펴$/, '살피고 있어'], [/구워$/, '굽고 있어'], [/주워$/, '줍고 있어'], [/도와$/, '돕고 있어'], [/담가$/, '담그고 있어'], [/모아$/, '모으고 있어'],
    [/따라$/, '따르고 있어'], [/앉아$/, '앉아 있어'], [/누워$/, '누워 있어'], [/놔$/, '놓고 있어'], [/들러$/, '들르고 있어'], [/지어$/, '짓고 있어'], [/저어$/, '젓고 있어'],
    [/(길을|나란히|함께|같이|천천히|따라)\s*걸어$/, '$1 걷고 있어'], [/(소리|노래|이야기|얘기)([를을]?)\s*들어$/, '$1$2 듣고 있어'], [/(지|시|비|삼)켜$/, '$1키고 있어']
  ];
  const tails = {해:'하', 봐:'보', 줘:'주', 와:'오', 워:'우', 려:'리', 혀:'히', 겨:'기', 쳐:'치', 여:'이', 져:'지', 춰:'추', 꿔:'꾸', 둬:'두', 눠:'누', 궈:'구', 며:'미',
    켜:'켜', 펴:'펴', 가:'가', 자:'자', 써:'쓰', 꺼:'끄', 떠:'뜨', 내:'내', 매:'매', 개:'개', 세:'세', 데:'데', 베:'베', 깨:'깨', 라:'라', 러:'러', 대:'대'};
  function doing(caption) {
    const c = bare(caption).replace(/요$/, '');
    if (!c) return '';
    // Already past or ongoing ("골랐어", "띄웠어", "있어"): any syllable closed by ㅆ before the ending, never "골랐고 있어".
    if (/(?:있어|없어)$/.test(c) || /[가-힣]어$/.test(c) && finalOf(c.slice(-2, -1)) === 20) return c;
    for (const [re, to] of fixed) if (re.test(c)) return c.replace(re, to);
    const irregular = c.match(/([가-힣])[라러]$/);
    if (irregular && finalOf(irregular[1]) === 8) return c.slice(0, -2) + dropFinal(irregular[1]) + '르고 있어';
    const last = c.slice(-1);
    if (Object.hasOwn(tails, last)) return c.slice(0, -1) + tails[last] + '고 있어';
    if (/[가-힣][아어]$/.test(c)) return c.slice(0, -1) + '고 있어';
    return c;
  }
  const transitLine = /^(?:지금 길을 걷는 중이야|잠깐 이웃이랑 얘기 중이야|네 옆이야|여기 조금 더 있다 갈래)/;
  const transitWork = /길을 따라 걷|에게 다가가|인사하러 몇 걸음|쪽을 바라봐|옆에서 걸음을 맞춰|나란히 걸어|이야기를 나눠/;
  // What the resident is doing now. In a chat the day's plan is used while the live figure is only on its way somewhere,
  // so the answer agrees with the line under the resident's name.
  function occupation(id, opts = {}) {
    const p = plan(id), l = live(id);
    let activity = String(opts.activity || l?.activity || p?.activity || ''), line = opts.line !== undefined ? opts.line : (l?.line || p?.line || '');
    let partner = l ? l.partner : p?.partner, place = l?.placeName || '';
    if (!opts.field && p && (transitWork.test(activity) || transitLine.test(line || ''))) {activity = p.activity; line = p.line; partner = p.partner;}
    if (transitLine.test(line || '')) line = '';
    // A task shared with a neighbour stays shared while that neighbour has stepped a few paces away.
    if (!partner && p?.partner && bare(activity) === bare(p.activity)) partner = p.partner;
    return {activity, line:line || '', partner:partner || '', place, quiet:!!(l?.quiet), raw:l, plan:p};
  }
  function sentence(id, o) {
    const a = bare(o.activity).replace(/요$/, '');
    let m = a.match(/^(.+?)[와과] 이야기를 나눠$/); if (m) return josa(m[1],'이랑','랑') + ' 얘기하고 있었어';
    m = a.match(/^(.+?)에게 다가가$/); if (m) return m[1] + '한테 가는 길이었어';
    if (/^인사하러 몇 걸음 다가와$/.test(a)) return '너한테 인사하러 오는 길이었어';
    if (/쪽을 바라봐$/.test(a)) return '네가 오는 걸 보고 있었어';
    if (/^길을 따라 걷고 있어$/.test(a)) return '그냥 좀 걷고 있었어';
    if (/^옆에서 걸음을 맞춰$|^나란히 걸어$/.test(a)) return '너랑 걷고 있잖아';
    const mate = o.partner && nameOf(o.partner);
    const said = doing(o.activity.replace(/당신\s*쪽/g, '네 쪽'));
    return (mate && !said.includes(mate) ? josa(mate,'이랑','랑') + ' ' : '') + said;
  }
  function now(id, opts = {}) {
    const o = occupation(id, opts);
    if (!o.activity) return '';
    const base = sentence(id, o), history = opts.history || [];
    const special = /있었어$|있잖아$|길이었어$/.test(base) && !/고 있어$/.test(base);
    const line = !special && o.line && !saidLately(history, o.line) ? ' ' + o.line : '';
    const back = !opts.field && !opts.plain && !pals(history, 6).some(m => askedKind(m.text) === 'you') ? ' ' + ask(id, 'you') : '';
    return base + '.' + line + back;
  }

  // ---- notes of the session, shared by the chat and the talk in the village ---------------------------
  const logs = new Map();
  function note(id, channel, from, text) {
    // Raw words stay in the original conversation. Explicit personal memories have
    // their own consent and deletion path in Keepsakes. Only game events bridge rooms.
    if (!id || !text || from!=='event') return;
    const rows = logs.get(id) || [];
    rows.push({channel, from, text:String(text).slice(0, 240), at:Date.now()});
    if (rows.length > 60) rows.splice(0, rows.length - 60);
    logs.set(id, rows);
  }
  function forget(id) {if (id) {logs.delete(id);lastOpenings.delete(id);} else {logs.clear();lastOpenings.clear();} W.KkulEveryday?.forget?.(id);}
  const notes = (id, channel) => (logs.get(id) || []).filter(r => (!channel || r.channel === channel) && Date.now() - r.at < 3 * 3600000);

  // ---- questions about what the resident is doing ------------------------------------------------------
  const particles = /(?:에서는|에서|에게|한테|으로|로|까지|부터|처럼|보다|이랑|랑|하고|을|를|이|가|은|는|의|에|와|과|도|만)$/;
  const words = text => bare(text).split(/\s+/).map(w => w.replace(/[,.'"“”]/g, '')).filter(Boolean);
  const nounsOf = text => words(text).slice(0, -1).map(w => w.replace(particles, '')).filter(w => w.length >= 2 && /^[가-힣]+$/.test(w));
  function onTopic(id, history, o) {
    const said = sentence(id, o).slice(0, 8);
    return pals(history, 2).some(last => ['now', 'about'].includes(last.beat?.act) || o.line && last.text.includes(o.line.slice(0, 10)) ||
      last.text.includes(said) || nounsOf(o.activity).some(n => last.text.includes(n)));
  }
  const clockWord = h => (h < 12 ? '오전 ' : h < 18 ? '오후 ' : h < 22 ? '저녁 ' : '밤 ') + ['열두', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한'][h % 12] + ' 시';
  function nextChange(id, o) {
    const start = W.KkulRhythm?.dateFor?.(new Date()) || new Date(), base = bare(o.plan?.activity || o.activity);
    for (let step = 1; step <= 20; step++) {
      const at = new Date(start.getTime() + step * 30 * 60000);
      let c = null; try {c = W.KkulWorld?.snapshot?.(at, {...(W.KkulVillage?.worldOptions?.() || {}), historical:true})?.residents?.find(r => r.id === id);} catch (_) {}
      if (!c) return null;
      if (bare(c.activity) !== base) {
        const hour = at.getMinutes() ? at.getHours() : at.getHours(), quiet = /불을 낮추고 쉬고/.test(c.activity);
        return {hour, quiet, activity:c.activity, place:W.KkulWorld?.places?.[c.place] || (String(c.place).startsWith('house:') ? '집' : '')};
      }
    }
    return null;
  }
  function about(id, text, history, ctx = {}) {
    const raw = String(text || '').trim(), s = flat(raw);
    if (!raw || firstPerson(raw) && !/나도/.test(raw)) return null;
    // A resident describing herself takes precedence over her current activity.
    const intro = W.KkulPublicVoices?.profiles?.[id]?.intro;
    if (intro && /^(?:넌|너는|너|네|니)?(?:어떤(?:성격|친구|아이|애|타입)(?:이야|야|니|인데|인거야)|성격(?:은|이|도)?(?:어때|어떻게돼|어떤편이야|궁금해|알려줘))$/.test(s))
      return {text:intro.find(line=>!saidLately(history,line))||intro[0],grounded:true,beat:{topic:'village',act:'about'}};
    const o = occupation(id, {field:ctx.channel === 'field'});
    if (!o.activity || o.quiet) return null;
    // Face to face the resident is in the middle of it, so "재밌어?" or "왜?" is about what it is doing.
    const field = ctx.channel === 'field', topical = field || onTopic(id, history, o), mate = o.partner && nameOf(o.partner);
    const reply = (line, extra = {}) => ({text:line, grounded:true, beat:{topic:'village', act:'about'}, ...extra});
    const unsaid = o.line && !saidLately(history, o.line) ? ' ' + o.line : '';
    const question = isQuestion(raw);
    const anyPast = [...s].some(ch => ch !== '있' && ch >= '가' && ch <= '힣' && finalOf(ch) === 20);
    if (question && !anyPast && /^(?:너|넌|지금|요즘|거기서|거기선)?(?:뭐|뭘|무엇을)(?!좋아|싫어|먹|마시|마셔|원해|하고싶|할|하려|해줄|줄|살|입|든|라도|해도|하든|해봐도|해봤자)[가-힣]{1,7}$/.test(s) && !/^(?:너|넌|지금|요즘)?(?:뭐|뭘)(?:해|하니|하냐|함|하고있어|하는중이야|하는거야)$/.test(s)) {
      const said = now(id, {history, field, plain:true});
      // a question about reading is not answered by what the resident happens to be doing instead
      if (said && !(/읽|책/.test(s) && !/읽|책|독서/.test(said))) return reply(said, {beat:{topic:'village', act:'now'}});
    }
    // with whom
    const named = cast().find(c => c.id !== id && raw.includes(c.name));
    // "누구랑 친해?" asks about friends (the everyday table answers it), not about who is here now
    if (question && !/친해|친한|친하|사이|단짝/.test(s) && (/누구랑|누구하고|누구와|혼자(?:야|서|해|하|니|있)/.test(s) || named && /랑|하고|와|과/.test(raw) && /같이|함께|둘이/.test(raw)) && (topical || named)) {
      if (named && mate && named.id === o.partner) return reply('응, ' + josa(mate,'이랑','랑') + ' 같이.' + unsaid);
      if (named && named.id !== o.partner) return reply(mate ? '아니, ' + josa(mate,'이랑','랑') + ' 하고 있어.' : '아니, 지금은 혼자야.' + unsaid);
      return reply(mate ? josa(mate,'이랑','랑') + ' 같이 하고 있어.' + unsaid : '혼자 하고 있어.' + unsaid);
    }
    // what kind of thing
    const kind = raw.match(/(?:무슨|어떤|뭔|어느)\s*([가-힣]{1,6}?)(?:인데|이야|야|이니|니|인지|이지|을|를|이|가)?(?:\s+[가-힣]{1,8})?\s*[?？]*\s*$/);
    if (kind && !/맛|종류|재료|요일|얘기|이야기|말|뜻|일(?:이야|인데|이니)?$/.test(kind[1]) && !/좋아해|좋아하|먹어|먹었/.test(raw)) {
      const n = kind[1], tokens = words(o.activity), strip = w => w.replace(particles, '');
      const exact = tokens.findIndex(w => strip(w) === n || strip(w).endsWith(n) && strip(w).length <= n.length + 1);
      const loose = tokens.some(w => w.includes(n)) || o.line.includes(n);
      if (exact >= 0) {
        const phrase = tokens.slice(0, exact + 1).join(' ').replace(particles, '');
        const weak = /^(?:같은|서로|둘|함께)/.test(phrase) || !!mate || phrase === n;
        if (weak && saidLately(history, sentence(id, o).slice(0, 12))) return null;
        const lead = weak ? sentence(id, o) + '.' : josa(phrase, '이야.', '야.');
        const more = unsaid || (!weak && o.plan?.hobby ? ' 나는 ' + josa(o.plan.hobby, '을', '를') + ' 좋아하거든.' : '');
        const back = !field && !saidLately(history, n + ' 좋아해?') ? ' 너도 ' + n + ' 좋아해?' : '';
        return reply(tone(id, lead) + more + back);
      }
      if (loose) return reply(sentence(id, o) + '.' + unsaid);
    }
    // why
    if (/^(?:근데|그런데|아)?(?:그거|그건|그걸|이거|그렇게)?왜(?:그거|그걸|그렇게)?(?:그래|그러는데|그런거야|그렇게해|해|하는거야|하는데|야|지|하고있어|하는중이야)?$/.test(s) && topical) {
      // a 왜 right after her own question asks why she asked, not why she likes what she is doing
      const lastLine = pals(history, 1)[0];
      if (lastLine && !/그거|그건|그걸|이거|그렇게|해$|하는/.test(s) && /[?？]\s*$/.test(lastLine.text)) return reply(tone(id, '궁금해서 물어봤어. 말하기 싫으면 안 해도 돼.'));
      const hobby = o.plan?.hobby || '', likes = o.plan?.likes || '';
      const near = t => t && nounsOf(t + ' 끝').some(n => o.activity.includes(n.slice(0, 2)));
      if (near(hobby)) return reply('내가 ' + josa(hobby, '을', '를') + ' 좋아하잖아. 그래서 자꾸 손이 가.');
      if (near(likes)) return reply(josa(likes, '이', '가') + ' 좋아서.' + unsaid);
      const bareWhy = W.KkulEveryday?.follow?.(id, raw, history, {...ctx, whyFallback:true});
      if (bareWhy) return {...bareWhy, grounded:true};
      return reply('그냥. 오늘은 이게 하고 싶은 날이야.' + unsaid);
    }
    if (/^(?:근데|그런데|아)?왜(?:그래|그러는데|그런거야|물어|물어봐|야|지)?$/.test(s)) {
      const last = pals(history, 1)[0];
      if (last && /[?？]\s*$/.test(last.text)) return reply(tone(id, '궁금해서 물어봤어. 말하기 싫으면 안 해도 돼.'));
      if (last && ['meal', 'own', 'taste'].includes(last.beat?.act) && o.plan?.likes) return reply(tone(id, '그냥 좋아서. 나는 ' + josa(o.plan.likes, '이', '가') + ' 좋거든.'));
    }
    // is it fun
    if (/^(?:그거)?(?:재밌어|재미있어|재밌니|할만해|좋아)$/.test(s) && question && topical)
      return reply(tone(id, '응, 재밌어. 하다 보면 시간이 금방 가.') + unsaid);
    // until when, and what then
    // "배는 언제 와?" asks when something else comes, not until when the resident keeps at its work.
    const otherComes = /[가-힣]+(?:는|은|이|가)\s*언제\s*(?:와|오|올|도착|나와|열|닫|시작)/.test(raw) && !/(?:^|\s)(?:너|넌|네가|니가)(?:\s|$)/.test(raw);
    if (!otherComes && !/했더라|랬지|였지|기억|했어|갔어|왔어|봤어/.test(raw) && (/언제|몇시(?:까지|에끝|쯤)/.test(s) || /(?:이따|그다음|다하면|끝나면)(?:에|엔|가)?뭐/.test(s)) && (topical || /이따|그다음|끝나면|다하면/.test(s))) {
      const next = nextChange(id, o);
      if (next) {
        const until = next.hour === 12 ? '점심때' : clockWord(next.hour) + '쯤';
        // going home is said once ("집에 가서"), never "집에서 집으로 들어가"
        const homeward = /집으로\s*들어가|집에\s*(?:가|들어가)/.test(String(next.activity || ''));
        const then = next.quiet || homeward ? '그다음엔 집에 가서 불 낮추고 쉴 거야.' : '그다음엔 ' + (next.place && !String(next.activity || '').includes(next.place) ? next.place + '에서 ' : '') + doing(next.activity).replace(/고 있어$/, '고 있을 거야').replace(/있어$/, '있을 거야') + '.';
        return reply(until + '까지는 이거 하고 있을 거야. ' + then);
      }
    }
    // how it is going
    if (/^(?:그래서)?(?:어떻게됐어|어떻게돼가|잘돼|잘돼가|잘되고있어|다했어|다됐어|끝났어|됐어|어때)$/.test(s) && topical)
      return reply('아직 하는 중이야.' + (unsaid || (mate ? ' ' + josa(mate,'이랑','랑') + ' 천천히 하고 있어.' : ' 천천히 하고 있어.')));
    // wanting to join
    if (!question && /나도(?:같이)?(?:하고싶|해보고싶|보고싶|가고싶|껴도|해도돼|가도돼)|같이(?:해도돼|하고싶|하자)/.test(s) && topical) {
      if (field) return reply('그럼 옆에서 같이 하자. 이쪽으로 와.');
      const can = o.raw?.actions?.some(a => a.id === 'visit');
      return reply('그럼 와. 나 지금 ' + (o.place || '여기') + '에 있어. 같이 하자.', can ? {worldHint:'visit'} : {});
    }
    return null;
  }

  // ---- what was said a moment ago -----------------------------------------------------------------------
  const vowelEnd = ch => {const c = ch.charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 === 0;};
  const reasonEnd = {test(text) {
    const t = bare(text);
    // "-다니까/라니까" repeats or insists on a statement. It does not answer "why".
    if(/(?:다|라|자|냐)니(?:까|깐)$/.test(t))return false;
    if (/(?:니까|때문에|때문이야|느라)$/.test(t)) return true;
    if (!/서$/.test(t) || /(?:에서|혼자서|이서|여기서|거기서|저기서|어디서|로서|으로서|가서 볼게)$/.test(t)) return false;
    return t.length >= 3 && vowelEnd(t.slice(-2, -1));
  }};
  const small = /^(?:안녕|하이|ㅎㅇ|응+|웅+|ㅇㅇ|그래|맞아|네|아니|음+|아+|오+|헐|ㅋ+|ㅎ+|고마워|알겠어|뭐해|뭐 해)[\s.!?~]*$/;
  function recall(id, text, history, ctx = {}) {
    const raw = String(text || '').trim(), s = flat(raw);
    const reply = (line, extra = {}) => ({text:line, grounded:true, beat:{topic:'chat', act:'recall'}, ...extra});
    const said = mine(history, 14), other = ctx.channel === 'field' ? 'dm' : 'field';
    // "내가 뭐라고 했지?", "우리 무슨 얘기 했지?" right after something private or hard: it is never quoted back, and it is
    // not denied either. The resident says it kept that to itself.
    if (/(?:내가|나)\s*(?:아까|방금|조금\s*전)?\s*(?:뭐라고|뭐라|무슨\s*말)\s*(?:했|그랬|말했)|(?:우리|아까|방금)\s*(?:무슨|뭔|어떤)\s*(?:얘기|이야기|말)\s*(?:했|나눴)/.test(raw)) {
      const rows = said.filter(m => m.text.trim() !== raw && !small.test(m.text) && !isQuestion(m.text));
      if (rows.length && careful(rows.at(-1).text, history)) return reply(tone(id, voiceLine(heldBack, id)));
    }
    // "아까 내가 왜 피곤하다고 했지?"
    const why = raw.match(/(?:내가|나)\s*(?:아까\s*)?왜\s*(.{1,14}?)(?:다고|라고|하다고)?\s*(?:했|그랬|말했)/) || raw.match(/왜\s*(.{1,14}?)(?:다고|라고|하다고)\s*(?:했|그랬|말했)(?:지|더라|었지|었더라)/);
    if (why) {
      const key = flat(why[1]).replace(/(?:하|한|해)$/, '').slice(0, 3), rows = said.filter(m => m.text.trim() !== raw);
      const at = rows.findLastIndex(m => flat(m.text).includes(key.slice(0, 2)));
      if (at >= 0) {
        const pool = [rows[at], rows[at + 1], rows[at + 2], rows[at - 1]].filter(Boolean);
        const hit = pool.map(m => bare(m.text).match(/([^,.!?]{2,34}?(?:해서|아서|어서|라서|여서|워서|니까|때문에|느라))/)).find(Boolean);
        if (hit) return reply('“' + hit[1].trim() + '”라고 했잖아.', {references:pool.map(m => m.id).filter(Boolean)});
        return reply('이유는 아직 못 들었어. “' + bare(rows[at].text) + '”라고만 했어. 무슨 일 있었어?');
      }
      const latest = rows.slice(-6).map(m => bare(m.text)).filter(t => reasonEnd.test(t) && t.length <= 34).at(-1);
      if (latest) return reply('“' + latest + '”라고 했잖아.');
    }
    // "내가 아까 뭐라고 했지?" after a request to remember: the request itself is read back, so the fact that was
    // acknowledged is never answered with "아직 못 들었어" on the next turn
    if (/(?:내가|나)\s*(?:아까|방금|조금\s*전)?\s*(?:뭐라고|뭐라|무슨\s*말|뭐\s*부탁|뭘\s*부탁|뭐\s*기억)\s*(?:했|그랬|말했|부탁|하라|해\s*달)|(?:아까|방금)\s*(?:내가\s*)?(?:뭐라고|무슨\s*말)\s*(?:했|그랬|말했)/.test(raw)) {
      // only a request that was taken as a plain fact is read back; a private or health line was declined, so it is not quoted
      const kept = said.filter(m => m.text.trim() !== raw && entrustWord.test(m.text) && !careful(m.text) && entrust(id, m.text)).at(-1);
      if (kept) {
        const fact = bare(kept.text).replace(/[,.!~\s]*(?:이거|이건|이걸|그거)?\s*(?:꼭\s*)?(?:기억해|잊지|기억\s*좀).*$/, '').trim();
        if (fact) return reply('“' + fact + '”' + (ownEnd[id] || '라고 했지.'));
      }
    }
    // "너가 고르라고 했잖아": a choice the resident offered earlier
    if (/고르라고|골라\s*보라고|고르랬|고르라며|고르라던|물어봤잖아|물어\s*놓고/.test(raw)) {
      const all = (history || []).filter(m => m && m.text);
      const at = all.findLastIndex(m => m.from !== 'me' && /[가-힣]\s*[,，]\s*아니면\s|일까[,，]\s*[가-힣]+일까|[?？]\s*[가-힣 ]+,\s*아니면/.test(m.text));
      if (at >= 0) {
        const answer = all.slice(at + 1).find(m => m.from === 'me');
        const picked = answer && !isQuestion(answer.text) ? bare(answer.text) : '';
        return reply(picked ? '맞다, 내가 물어봤지. 넌 “' + picked + '” 골랐고. 잊은 거 아니야.' : '맞다, 내가 물어봐 놓고 딴 얘기를 했네. ' + all[at].text.split(/[.!]\s/).at(-1));
      }
      return reply(tone(id, '내가 뭘 고르라고 했더라? 다시 말해 줘.'));
    }
    // "방금 무슨 얘기 하고 있었어?" put to a resident who was just talking with a neighbour is about that talk, which the
    // village answers itself. Only "우리", "내가", "나랑" point at the talk with the player.
    const neighbours = !!W.KkulSocial?.heard?.(id)?.lines?.length && !/우리|내가|나랑|나하고/.test(raw);
    // "아까 무슨 얘기했지?": this chat first, then what was said face to face today
    if (!neighbours && /(?:무슨|뭔|어떤)(?:얘기|이야기|말).{0,6}(?:했|하고있었|나눴|하다|하던)|어디까지(?:얘기|말)했/.test(s) && !/(?:랑|하고|와|과)(?:무슨|뭔)/.test(s.replace(/(?:나랑|너랑|우리)/g, ''))) {
      const here = said.filter(m => m.text.trim() !== raw && !small.test(m.text) && !isQuestion(m.text) && !careful(m.text));
      const events = notes(id).filter(r => r.from === 'event');
      const parts = [];
      if (here.length) parts.push('네가 “' + bare(here.at(-1).text) + '”라고 했지');
      if (events.length){const e=events.at(-1);parts.push((e.channel===other&&other==='field'?'아까 만났을 때 ':'')+e.text);}
      if (parts.length) return reply(parts.join('. 그리고 ') + '.');
      const o = occupation(id, {field:ctx.channel === 'field'});
      return reply('아직 별 얘기 안 했어. 이제 하자. ' + (o.activity ? '나는 ' + sentence(id, o) + '. ' : '') + ask(id, 'day'));
    }
    return null;
  }
  // A meal question put to the resident. Nothing records what it ate, so the answer is its taste, or an honest blur
  // about an earlier day, in its own voice; the same question is handed back.
  function meal(id, text, history) {
    const raw = String(text || '').trim();
    if (firstPerson(raw) || !/[?？]\s*$/.test(raw)) return null;
    if (!/(?:아침|점심|저녁|밥|식사|뭐|뭘)\s*(?:은|는|을|를)?\s*(?:먹었어|먹었니|먹었냐|먹었음|먹음|챙겨\s*먹었어)\s*[?？]/.test(raw)) return null;
    const v = sheet(id), ago = /어제|그제|그저께|엊그제|지난|며칠/.test(raw);
    const first = ago ? v.meals?.ago : v.meals?.ate;
    if (!first) return null;
    const line = saidLately(history, first) ? (v.meals?.again || first) : first;
    return {text:line + ' ' + ask(id, 'ate'), grounded:true, beat:{topic:'food', act:'meal', asked:'ate'}};
  }
  // Resolve a follow-up from things that are here or were actually named by this speaker.
  // No second transcript: changing rooms, erasing a thread or turning off storage cannot leave a hidden topic.
  const subjectHints = {
    flower:/꽃(?!갈피|관|집)|화단|식물|물방울|잎\s*(?:끝|사귀|새|달린)|새싹|꽃잎|물뿌리개|맺힌|이슬/,
    drink:/찻[잔잎물]|주전자|음료|(?:^|[\s이그저슨떤뭔던는한])차(?:[를는가야인도지랑]|\s|$)|마시던|우리는\s*거/,
    book:/책(?!상|임|장\s*옆)|그림책|읽던|읽는\s*거/
  };
  function focusOf(line){
    const s=String(line||'');
    // A specific name includes the category too ("물가 그림책", "제비꽃"). Do not mistake "꽃집" for a flower.
    const entry=Object.entries(W.KkulThings?.kinds||{}).find(([key,v])=>key!=='press'&&key!=='petal'&&s.includes(v.label));
    if(entry&&subjectHints[entry[1].group])return {kind:entry[1].group,label:entry[1].label};
    const kind=Object.keys(subjectHints).find(k=>subjectHints[k].test(s));
    return kind?{kind}:null;
  }
  function questionTarget(id,raw,history,ctx){
    const comparison=raw.match(/([가-힣]{1,10})(?:처럼|같이|같아|랑\s*닮|을\s*닮|를\s*닮|이랑\s*비슷)/);
    if(comparison&&/생겨|생긴|닮|비슷|같아|모양/.test(raw)&&!tenderLine.test(raw)){
      const prev=history?.at(-1);
      const thing=prev?.from==='pal'&&(!prev.id||prev.id===id||ctx.channel==='dm')?focusOf(prev.text):null;
      if(thing?.kind==='flower'&&thing.label&&thing.label.includes(comparison[1])&&comparison[1].length>=2)
        return {text:tone(id,'그러게. 나도 '+comparison[1]+' 생각났어. 꽃잎 끝이 닮았지.'),grounded:true,itemFact:true,route:'scene-comparison'};
    }
    const confirm=/(?:이?란|이?라는(?:\s*거)?|이?라고|이?라며|맞)(?:지|야|니|아|구나)?[?？!.~ㅋㅎ\s]*$/.test(raw);
    const maker=/누가|네가|니가|너가|직접/.test(raw)&&/만든|만들었|우린|우렸|끓인|끓였/.test(raw);
    if(!maker&&!confirm&&!/(?:이름|명칭|종류|제목|뭐|뭔|무슨|어떤|어느|뭘|무엇|뭘로|어떻게 불)/.test(raw)||
       /좋아|싫어|내가|내\s|내게|나한테|선물|주웠|어제|퀴즈|친구가|약속|마시자|읽자|상태|어때|방법|만들어|왜|몇|(?:어떤|무슨)\s*(?:색|기분|모양)|(?:곳|동네|마을|주민|장소|지역|가게|네|내|너|사람|나|친구)\s*이름|이야기|얘기|대화/.test(raw)||
       tenderLine.test(raw))return null;
    const recent=(history||[]).filter(m=>m?.from==='pal'&&(!m.id||m.id===id||ctx.channel==='dm'));
    const explicit=focusOf(raw),ref=maker||/그[거게건것애]|그\s*친구|걔|방금|아까|이름|종류|제목|그\s*거|이거|이건|이게|뭐라고\s*불|저\s*애/.test(raw);
    // A pronoun by itself cannot reach back across a change of subject.
    const span=/아까|전에|다시/.test(raw)?6:1;
    const prior=recent.slice(-span).reverse().map(m=>focusOf(m.text)).find(target=>target&&(!explicit||target.kind===explicit.kind));
    const kind=explicit?.kind||(ref&&prior?.kind);
    if(!kind||maker&&kind!=='drink')return null;
    if(!maker&&!(confirm&&explicit?.label)&&!/이름|종류|제목|명칭|뭐라고|어떻게 불|무슨|뭔|무엇|어떤|어느|뭐(?:였|더|야|지|니|임|[?？]|$)/.test(raw))return null;
    if(!maker&&!explicit&&!/이름|제목|종류|명칭|뭐(?:라고|야|지|였|더)|뭔데|무엇/.test(raw))return null;
    const field=ctx.channel==='field', visit=ctx.visit||W.KkulVillage?.visitContext?.(id);
    const world=live(id), activity=visit?.residentActivity||world?.activity||'', place=ctx.place||visit?.place||world?.placeId;
    const options=field?W.KkulVillage?.fieldOptions?.(id,raw):null;
    const things=W.KkulVillage?.things?.(id),held=field?things?.held:null;
    const fromHand=held&&/이거|이\s*꽃|이\s*책|이\s*차|들고|손에/.test(raw)&&!/(?:물방울|화단|잎\s*끝)/.test(raw);
    const direct=fromHand?held:field?things?.selected||ctx.object:null;
    const directKind=direct?.craft||direct?.kind;
    const identified=directKind&&W.KkulThings?.group?.(directKind)===kind?W.KkulThings.label(directKind):'';
    const local=focusOf(activity),inHand=fromHand&&identified;
    const receipt=visit?.recent?.findLast(e=>e.kind==='drink');
    const answer=text=>({text:tone(id,text),grounded:true,itemFact:true,route:'scene-subject',beat:{topic:'village',act:'detail'}});
    if(maker){
      if(receipt||world?.work!=='cafe-tea'||local?.kind!=='drink'||!local.label)return null;
      return answer('응, '+josa(local.label,'은','는')+' 내가 우리고 있어.');
    }
    if(/받은|받았던|건네준/.test(raw)&&kind!=='drink'){
      const given=things?.kept?.findLast(o=>W.KkulThings?.group?.(o.kind)===kind);
      return given?answer(josa(given.label,'이야.','야.')+' 우리 집에 뒀어.'):null;
    }
    let label=inHand||prior?.label||identified||(local?.kind===kind&&local.label)||'';
    const bed=options?.water;
    if(kind==='flower'&&!inHand&&bed?.plant&&!/손에|주운|꺾은|아까/.test(raw)&&(!identified||explicit?.label||/화단|네가\s*보던|물방울/.test(raw))){
      if(bed.kind==='mint'&&/꽃/.test(raw))return answer('여기 물 주는 건 꽃이 아니라 박하야.');
      label=bed.plant;
    }
    if(kind==='drink'&&receipt?.label&&!inHand)label=receipt.label;
    if(!label||explicit?.label&&explicit.label!==label||!field&&!prior&&local?.kind!==kind)return null;
    const same=prior?.label===label;
    let detail='';
    if(kind==='flower'&&place==='garden'&&/물방울|잎\s*끝|맺혔|매달렸/.test(raw+' '+(recent.at(-1)?.text||'')))
      detail=id==='mugi'?' 저기 잎 끝에 한 방울 보이지?':id==='dot'?' 물방울에 비친 쪽도 봐.':' 저기 물방울 맺힌 쪽.';
    if(kind==='drink'&&id==='sori'&&/박하/.test(label))detail=' 한 모금 마시면 입안이 살짝 시원해져.';
    const text=same&&/맛|향/.test(raw)&&detail?detail.trim():same?(id==='bibi'?label+'.':'응, '+label+'!'):josa(label,'이야.','야.')+detail;
    return answer(text);
  }
  // A preference belongs to its speaker. Rebuild only from the player's own statements in this thread.
  // Never store another person's taste as the player's own long-term preference.
  function preferenceTurn(id,raw,history){
    const family=/(동생|언니|누나|오빠|형|엄마|아빠|친구|선배|후배|짝꿍)/;
    const relative=raw.match(family)?.[1], topic=/취향|좋아|선호/;
    if(!topic.test(raw)&&!(relative&&/은|는/.test(raw)&&pals(history,1).some(m=>topic.test(m.text))))return null;
    if(tenderLine.test(raw)||/기억해\s*(?:줘|둬)|기억하지|잊어|싫어|안\s*좋아|좋아하지\s*않|좋아하는\s*것\s*같/.test(raw))return null;
    const prefs=new Map();
    function read(line,ref){
      if(!topic.test(line)||tenderLine.test(line)||/[?？“”"]|좋아하던|좋아했|좋아하지\s*않|안\s*좋아|아마|모르|했대|한다더라|좋아한대|뭐|무엇|어떤|어느/.test(line))return [];
      const changes=[];
      const save=(owner,value)=>{
        if(!value||/^(?:그거|이거|뭐|너|너도|그냥|더|나는|그게|그걸|나|내가)$/.test(value))return;
        const record={owner,value,ref};
        prefs.set(owner,record);changes.push(record);
      };
      for(const clause of line.split(/[,!.]|이고\s+|인데\s+|지만\s+|말고\s+|아니라\s+/)){
        const favorite=clause.match(/(?:내가|제가)\s*(?:제일|가장|특히|더)\s*(?:좋아하는|선호하는)\s*[가-힣]{1,8}(?:은|는)\s*([가-힣A-Za-z]{1,14}?)(?:이야|야|예요|이에요|이었어|였어)$/);
        if(favorite){save('me',favorite[1]);continue;}
        const attributed=clause.match(/(?:^|\s)([가-힣A-Za-z]{1,14}?)(?:은|는|이|가)\s*(?:우리\s*)?(동생|언니|누나|오빠|형|엄마|아빠|친구|선배|후배|짝꿍)(?:(?:의)?\s*취향|(?:가|이|는|은)\s*(?:더\s*|제일\s*)?좋아(?:하고|해|하는))/);
        if(attributed)save(attributed[2],attributed[1]);
        const stated=clause.match(/(?:^|\s)(나는|난|저는|내가|제가|동생|언니|누나|오빠|형|엄마|아빠|친구|선배|후배|짝꿍)(?:은|는|이|가)?\s+(?:[가-힣A-Za-z]{1,14}보다\s+)?([가-힣A-Za-z]{1,14}?)(?:을|를|이|가)\s*(?:훨씬\s*|더\s*|제일\s*)?(?:좋아(?:하는\s*편(?:이야|이에요)?|해요?|한다)?|선호해)(?:요|ㅋㅋ*|ㅎㅎ*)?\s*$/);
        if(stated)save(family.test(stated[1])?stated[1]:'me',stated[2]);
      }
      return changes;
    }
    for(const m of mine(history,40))read(m.text,m.id);
    const own=/(?:^|\s)나\s|내가|난\s|나는|내\s*취향|저는|제가/.test(raw);
    const reply=(text,ref)=>({text:tone(id,text),grounded:true,itemFact:true,route:'preference',references:ref?[ref]:[]});
    if((own||relative)&&(/뭐|무엇|무슨|뭘|어느|기억|어떤|였지|랬지/.test(raw)||relative&&/(?:은|는)\s*[?？]$/.test(raw))){
      const entry=prefs.get(relative||'me');
      if(entry)return reply((relative?josa(relative,'은 ','는 '):'너는 ')+josa(entry.value,'을','를')+' 좋아한다고 했어.',entry.ref);
    }
    const changes=read(raw);
    if(!changes.length||!relative&&!/더|보다|제일|가장|하는\s*편|선호|정정/.test(raw))return null;
    const parts=changes.map(e=>(e.owner==='me'?'넌 ':josa(e.owner,'은 ','는 '))+e.value);
    return reply((changes.length>1?'아, ':'')+josa(parts.join(', '),'이구나.','구나.'));
  }
  // A bare 그래서? / 왜? / 진짜? right after something hard is not a question about the resident's own doing: it is met by staying, in voice.
  const followWord = /^(?:그래서|그리고|그다음|그러고|근데|그런데|그럼|왜|왜요|왜그래|진짜|정말|그래서요)[?？!~.\s]*$/;
  function carefulFollow(id, text, history) {
    const raw = String(text || '').trim();
    if (!followWord.test(raw) || !(history || []).length) return null;
    const before = mine(history, 6).slice().reverse().find(m => !followWord.test(String(m.text).trim()));
    if (!before || !careful(before.text, history)) return null;
    const pool = [voiceLine(stayLine, id), voiceLine(helpCalm, id), voiceLine(softLine, id)].map(t => tone(id, t));
    const line = pool.find(t => !saidLately(history, t, 12));
    return line ? {text:line, grounded:true, beat:{topic:'chat', act:'reflect', asked:''}} : null;
  }
  // ---- small things the tables carry no key for ----------------------------------------------------------------
  // Envy ("아 부럽다", "놀아서 좋겠다"), a promise to bring something, a hesitation ("음.."): one line each, in the resident's own voice.
  // Nothing is promised back and nothing is claimed about the player; a line near a hard talk is left to the care routes.
  const smallSet = {
    envy: {
      mugi:['헤헤, 부럽다니 쑥스럽네. 나는 흙 만지는 게 다인데.', '어, 그렇게 보여? 에고, 나도 남의 꽃밭은 부럽더라.'],
      bami:['…부럽다니. 나는 별거 안 하는데.', '…그렇게 봐 주는구나. 조금 쑥스러워.'],
      nabi:['부러움 접수. 근데 나는 반죽 앞에서 졸고 있을 뿐임.', '오, 부러워해 주는 건 기분 좋은데. 별거 없음, 진짜로.'],
      dori:['에이, 부럽다니! 나는 그냥 종이배 접고 있을 뿐인걸.', '와, 그렇게 보여? 나도 가끔은 네가 부러워!'],
      tori:['음, 부러울 만하지. …라고 하고 싶지만 사실 나도 별거 없어.', '하! 부럽다니 모자가 으쓱해졌어.'],
      nunu:['으응… 부럽다니. 나는 그냥 누워 있었는데에.', '흐흐, 그렇게 보였어어? 별거 아니야아.'],
      bibi:['…별거 아냐. 돌이나 닦고 있는데.', '부럽다니. 그런 말은 좀 간지럽네.'],
      dot:['…부럽다는 말, 조금 낯설어. 나는 보이는 걸 보고 있었을 뿐이야.', '그렇게 봐 주는구나. 나한테는 평범한 각도인데.'],
      podo:['부럽다니. 나는 책 한 쪽 넘긴 게 전부야.', '…그런 말은 책에 없던 건데. 좀 쑥스럽네.'],
      sori:['응… 부럽다니. 나는 차 식는 걸 보고 있었을 뿐이야.', '그래? 천천히 가는 게 좋아 보였나 봐.'],
      miyu:['…그렇게 보였어? 나는 리본 하나 고르다 끝난 건데.', '부러워해도 돼. 다만 나한테도 고민은 있어.'],
      jadu:['어, 그렇게 보여? 나도 네 하루가 궁금한데.', '부럽다니. 나는 꽃관 하나 엮은 게 전부야.']},
    treat: {
      mugi:['에고, 마음만으로도 배불러. 부담은 갖지 마.', '헤헤, 맛있는 거면 환영이야. 안 가져와도 괜찮고.'],
      bami:['…마음만 받아도 충분해. 부담은 갖지 마.', '…맛있는 거. 그런 말만으로도 좋다.'],
      nabi:['맛있는 거 접수. 안 와도 접수는 유효함.', '오, 쿠키보다 맛있는 거라면 심사 들어감.'],
      dori:['와, 맛있는 거! 말만 들어도 신난다!', '에이, 부담 갖지 마! 마음만 받아도 좋아!'],
      tori:['음, 맛있는 거라면 모자 벗고 환영이야.', '하! 기대는 되는데, 부담은 갖지 마.'],
      nunu:['으응, 맛있는 거라니이. 말만 들어도 배불러어.', '부담 갖지 마아. 마음만 받아도 좋아아.'],
      bibi:['…말만으로 됐어. 부담 갖지 마.', '맛있는 거. …나쁘지 않네.'],
      dot:['…마음만으로도 한 장 찍은 기분이야.', '맛있는 거. 그런 말은 따뜻한 각도로 들려.'],
      podo:['맛있는 거라니. 책갈피 하나 낀 기분이야.', '부담은 갖지 마. 마음이면 충분해.'],
      sori:['응… 맛있는 거. 말만 들어도 차가 따뜻해지네.', '천천히 와도 돼. 안 가져와도 괜찮고.'],
      miyu:['…마음은 잘 받았어. 부담은 갖지 마.', '맛있는 거라면 환영이야. 포장이 예쁘면 더 좋고.'],
      jadu:['와, 고마워. 마음만 받아도 충분히 좋아.', '맛있는 거라니! 말만 들어도 꽃이 핀 기분이야.']},
    wait: {
      mugi:['응, 천천히 말해. 나는 잎 만지고 있을게.', '어, 괜찮아. 생각나는 대로 말해도 돼.'],
      bami:['…천천히 해도 돼.', '…응. 기다릴게.'],
      nabi:['응, 말해 봐. 쿠키 식을 때까지는 기다림.', '천천히. 반죽은 어차피 쉬는 중임.'],
      dori:['응응, 천천히 말해! 서두르지 않아도 돼!', '하다가 생각나면 말해 줘!'],
      tori:['음, 천천히 정리해도 돼. 나는 모자나 만지고 있을게.', '응, 말하고 싶을 때 해.'],
      nunu:['으응, 천천히 말해도 돼애.', '서두르지 않아도 돼애. 나 안 가.'],
      bibi:['…천천히 해.', '응. 기다릴게.'],
      dot:['…응. 말이 정리될 때까지 기다릴게.', '천천히. 생각이 비칠 때 말해 줘.'],
      podo:['응. 한 문장씩 천천히 해.', '…기다릴게. 책도 한 장씩 넘기잖아.'],
      sori:['응… 천천히 해. 차는 아직 따뜻해.', '급할 거 없어. 말 나올 때 해.'],
      miyu:['…천천히 골라도 돼. 기다릴게.', '말이 정리되면 해. 재촉 안 할게.'],
      jadu:['응, 천천히 말해. 나는 여기 있어.', '괜찮아, 생각나는 대로 해도 돼.']}
  };
  // plain daily news told in a short casual ending: a reaction tied to the act and one question, nothing said back word for word
  const dailySet = {
    chore: ['오, 해냈네. 끝내고 나면 개운하지.', '부지런했네. 어디가 제일 손이 많이 갔어?'],
    late: ['그런 날도 있지. 일어나서 뭐부터 했어?', '늦게 일어난 날은 하루가 좀 다르게 흘러가. 지금은 어때?'],
    shop: ['장 봤구나. 뭐 샀는지 궁금하네.', '오, 장바구니엔 뭐가 들었어?'],
    eat: ['오, 먹었구나. 맛은 어땠어?', '잘 챙겨 먹었네. 뭐 먹었어?']
  };
  const dailyRe = [
    ['chore', /^(?:오늘|아까|방금|드디어|이제)?(?:집|방|화장실|부엌)?(?:청소|설거지|분리수거|정리)(?:를|도|좀)?(?:했어|했다|했음|함|끝냈어|끝냄)$|^(?:오늘|아까|방금|드디어)?(?:빨래|이불)(?:를|도)?(?:널었어|널었음|널음|돌렸어|돌림|갰어|갬)$/],
    ['late', /^(?:오늘|아침에|좀|너무|진짜)*(?:늦게)(?:일어났어|일어났다|일어남)$|^(?:오늘|아침에)?늦잠(?:잤어|잠|잤다)$/],
    ['shop', /^(?:오늘|아까|방금)?(?:장|마트|시장)(?:을|에서)?(?:봤어|봄|봤다|다녀왔어|다녀옴)$/],
    ['eat', /^(?:방금|아까|오늘)?(?:밥|점심|저녁|아침)(?:을|도)?(?:먹음|먹었음|먹었다)$/]
  ];
  const envyRe = /^(?:아|와|오|헐|에이|진짜|너무|참)*(?:부럽다|부럽네|부러워|부럽당|부러운데|부럽구나|부럽네요)(?:진짜|너무|정말|엄청|완전)*$|^(?:너|넌|너는)?[가-힣]{0,14}(?:해서|라서|니까|으니|어서)(?:진짜|참|정말|너무)*좋겠(?:다|네|어|당|네요)$|^(?:너|넌|너는)(?:진짜|참|정말)?좋겠(?:다|네|어|당)$|^좋겠(?:다|네|어|당)(?:너는|넌|너)$|^부럽(?:다|네|구나)(?:너만|너는|넌)[가-힣]{0,6}$|^(?:고양이|토끼|오리|도토리|양|수달|버섯|펭귄|달팽이|사슴|무)(?:는|은)[가-힣]{2,12}(?:좋겠|부럽)(?:다|네|어)$/;
  const treatRe = /^(?:내일|다음에|담에|이따|나중에|주말에)?[가-힣]{0,8}(?:맛있는거|맛있는것|간식|선물|쿠키|빵|차|커피|과자)[가-힣]{0,4}(?:사올게|사갈게|가져올게|가져갈게|사다줄게|들고올게|들고갈게|만들어올게|구워올게)$/;
  const waitRe = /^(?:음+|으음+|흠+|어+|그게|글쎄|저기|있잖아|아+|에+또|뭐랄까)(?:\.{2,}|…)*$/;
  function smallNews(id, text, history, ctx) {
    try {
      const raw = String(text || '').trim();
      if (!raw || raw.length > 40 || ctx?.kind && ctx.kind !== 'text' || ctx?.quoted || /[?？]\s*$/.test(raw)) return null;
      const t = flat(raw).replace(/[ㅠㅜ]+$/, '');
      // a clinic visit that came back fine is good news: relief, not a worry question
      if (/병원|검진|검사/.test(t) && /(?:다)?괜찮(?:대|다고|다던데)|이상없(?:대|다고|다던데)|별거아니(?:래|라고)/.test(t) && !/안괜찮|못|아파|아프|열|통증/.test(t)) {
        return {text: tone(id, pickLine(['다행이다. 마음이 좀 놓이겠네.', '와, 괜찮다니 다행이야. 한시름 덜었네.'], id + raw, history)), grounded: true, beat: {topic: 'chat', act: 'reflect', asked: ''}};
      }
      const daily = dailyRe.find(([, re]) => re.test(t));
      if (daily && !careful(raw, history) && !mine(history, 6).some(m => careful(m.text, []))) {
        return {text: tone(id, pickLine(dailySet[daily[0]], id + raw, history)), grounded: true, beat: {topic: 'chat', act: 'reflect', asked: ''}};
      }
      const kind = envyRe.test(t) && !/나도|면좋겠|었으면|았으면/.test(t) ? 'envy' : treatRe.test(t) ? 'treat' : waitRe.test(t) ? 'wait' : '';
      if (!kind || !smallSet[kind][id]) return null;
      // a hard line said lately holds the talk with the care routes
      if (careful(raw, history) || mine(history, 6).some(m => careful(m.text, []))) return null;
      const line = pickLine(smallSet[kind][id], id + raw, history);
      return {text: tone(id, line), grounded: true, beat: {topic: 'chat', act: 'reflect', asked: ''}};
    } catch (_) {return null;}
  }
  function answer(id, text, history, ctx = {}) {
    try {return W.KkulEveryday?.first?.(id,text,history,ctx) || smallNews(id,text,history,ctx) || carefulFollow(id,text,history) || ownership(id,text,history) || entrust(id,text) || preferenceTurn(id,text,history) || knownDetail(text,history) || questionTarget(id,text,history,ctx) || roomRecall(text,history) || observedReply(id,text,history,ctx) || recall(id, text, history, ctx) || meal(id, text, history) || about(id, text, history, ctx) || outlook(id, text);} catch (_) {return null;}
  }

  // "아까 내가 무슨 색 컵 쓴다고 했지?": the player's own earlier words in this talk, with a correction taken into account.
  // Without a model this was answered "색은 아직 못 들었어." although "내 건 노란 컵이고 파란 건 언니 거." was right there.
  function roomRecall(text,history){
    const D=W.KkulDialogue,raw=String(text||'');
    if(!D?.roomRecall||!D.isRecall?.(raw)||/네가|너가|니가|넌\s|너는/.test(raw))return null;
    const rows=(history||[]).filter(m=>m&&m.text&&(!m.kind||m.kind==='text')).map(m=>({speaker:m.from==='me'?'나':'pal',text:m.text}));
    const said=D.roomRecall(raw,rows);
    return said?{text:said,grounded:true,itemFact:true,route:'user-recall',beat:{topic:'talk',act:'recall'}}:null;
  }
  // The resident's day when nobody had the village open: where the timetable puts it now, and what it did today
  // (resident-day.js keeps what was seen and fills the rest of the day from the timetable).
  function ledgerDay(id){
    const c=W.KkulWorldSocial?.context?.(id);
    if(!c)return null;
    const partner=c.partner?(cast().find(p=>p.id===c.partner)?.name||''):'';
    return {current:{kind:'stop',activity:c.activity||'',place:c.placeId,placeLabel:c.placeName||'',partner,object:''},events:W.KkulDay?.events(id)||[]};
  }

  // Short, explicit nominal facts in this conversation. Keep the noun the speaker qualified
  // ("발표 순서", "발표 제목") as the key. A correction replaces one fact, never a whole topic.
  function knownDetail(text,history){
    const clean=s=>s.trim().replace(/^[,.:\s]+|[,!.~ㅋㅎ\s]+$/g,'');
    const keyOf=s=>clean(s).replace(/^(?:(?:참|아참|근데|아니|아까|그리고|그런데|정정할게|아|그럼)[,\s]+)+/,'').replace(/^(?:내|나의|제)\s+/,'');
    const claimValue=s=>clean(s).match(/^([가-힣A-Za-z0-9][가-힣A-Za-z0-9 ·-]{0,28}?)(?:이었어|였어|이야|야|이라고|라고|이에요|예요)$/)?.[1]?.trim();
    const claims=new Map();
    let recentClaim=null;
    function read(raw,ref){
      if(!raw||/[?？“”"]|(?:친구|선배|동생|교수님)(?:가|이|는|은)\s|았대|했대|랬대|라더라|모르겠|만약|아마|기억해|^(?:네|너의|니)\s/.test(raw))return;
      const line=clean(raw);
      const parts=line.split(/\s*(?:말고|아니라|아니고)\s*/);
      const rhs=claimValue(parts.at(-1));
      if(parts.length>1&&rhs){
        const old=clean(parts[0]).replace(/^(?:아니|아),?\s*/,'').replace(/(?:이|가|은|는)$/,'');
        const candidates=[...claims.values()].filter(c=>old===c.value||old.endsWith(' '+c.value));
        if(candidates.length===1){
          const fact={...candidates[0],value:rhs,ref,corrected:true};claims.set(fact.key,fact);recentClaim=fact;return fact;
        }
      }
      const m=line.match(/^(.{1,28}?)(?:은|는)\s+(.{1,36})$/);
      if(!m)return;
      const key=keyOf(m[1]),value=claimValue(m[2]);
      if(!value||!key||/^(?:나|너|이거|그거|저거|오늘|어제|내일|이번|지금|아까)$/.test(key)||/친구|선배|후배|동생|교수|너희|걔|네가|내가|나는|너는|이름|별명|취향|애칭/.test(key))return;
      if(!/^[가-힣A-Za-z0-9]+(?:\s+[가-힣A-Za-z0-9]+){0,3}$/.test(key))return;
      const fact={key,value,ref,corrected:claims.has(key)&&claims.get(key).value!==value};
      claims.set(key,fact);recentClaim=fact;return fact;
    }
    for(const m of (history||[]).slice(-96))if(m?.from==='me'&&(!m.kind||m.kind==='text'))read(m.text,m.id);
    if(/뭐|몇|어디|어떤|무슨|누구|기억|뭔|얼마/.test(text)&&isQuestion(text)&&!/(?:너|네|친구|선배|후배|동생|교수님)(?:의|가|는|네)?\s/.test(text)){
      const query=text.replace(/\s+/g,'');
      const named=[...claims.values()].filter(c=>query.includes(c.key.replace(/\s+/g,''))).sort((a,b)=>b.key.length-a.key.length);
      const lastWord=[...claims.values()].filter(c=>query.includes(c.key.split(/\s+/).at(-1)));
      const c=named[0]||(lastWord.length===1?lastWord[0]:null);
      if(c)return {text:c.value+((hasFinal(c.value)?'이':'')+'라고 했어.'),grounded:true,itemFact:true,route:'user-fact-recall',references:c.ref?[c.ref]:[]};
    }
    const last=recentClaim, current=read(text);
    if(current?.corrected)return {text:'아, '+josa(current.value,'이었구나.','였구나.'),grounded:true,itemFact:true,route:'user-fact-correction',references:last?.key===current.key&&last.ref?[last.ref]:[]};
    return null;
  }

  // ---- who owns which thing ---------------------------------------------------------------------------
  // A line such as "저 모자가 내 거야", then a correction that gives each of two things to someone, then a short follow-up naming one:
  // which of two things is whose. The turn layer keeps that small ledger from the player's own lines (a later line replaces an
  // earlier one for the same thing), says a statement back, and answers a short follow-up that names one of the things.
  // Schedule words stay with conversation.js, which owns "내 발표", "친구 차례".
  const kinNames = '동생|언니|누나|오빠|형|엄마|아빠|어머니|아버지|할머니|할아버지|친구|동기|선배|후배|룸메이트|룸메|남친|여친|남자친구|여자친구|애인|짝꿍|걔';
  const scheduleThing = /발표|논문|일정|차례|순서|순번|파트|과제|숙제|시험|면접|수업|회의|마감|담당|역할|약속/;
  const looksLike = /^(?:노란|파란|빨간|하얀|까만|검은|흰|푸른|붉은|초록|연두|분홍|보라|주황|갈색|회색|노랑|파랑|빨강|큰|작은|긴|짧은|둥근|동그란|네모난|예쁜|낡은|새|헌|두꺼운|얇은|무거운|가벼운|[가-힣]{1,3}색)$/;
  const placeWords = /^(?:위|옆|앞|뒤|안|밖|아래|밑|근처|여기|거기|저기|이|그|저|요|이런|그런|저런)$/;
  const ownerOf = (cap, id) => {
    const w = String(cap || '').replace(/\s+/g, '');
    if (/^(?:내|나의|제)$/.test(w)) return 'me';
    if (/^(?:네|니|너의|너)$/.test(w)) return 'you';
    const named = cast().find(p => p.name && w.endsWith(p.name));
    if (named) return named.id === id ? 'you' : named.name;
    const kin = w.match(new RegExp('(' + kinNames + ')'));
    return kin ? kin[1] : '';
  };
  // Anything about health, medicine, drink, death, harm, secrets or numbers is never taken as "whose thing" and never echoed.
  const distressWords = /속상|힘들|지쳤|지쳐|걱정|불안|우울|짜증|자책|못\s*자|잠이?\s*안|응급|입원|수술|쓰러|중환자|해고|잘렸|실직|이혼|절교|헤어졌/;
  const ownSensitive = /약|병|아프|아파|통증|증상|진단|수술|입원|술|맥주|소주|담배|죽|자살|자해|사망|돌아가|장례|유서|힘들|우울|불안|무서|외롭|괴롭|속상|지쳐|지쳤|울었|울고|울어|비밀|번호|비번|암호|계좌|카드|주민|주소|전화|월급|빚|돈|[0-9０-９]/;
  // A thing is a concrete noun: not a day, a mood, a plan, a remark, and not a clause with a verb in it.
  const notAThing = /^(?:날|때|시간|기분|마음|생각|말|일|것|거|걸|문제|걱정|하루|오늘|어제|내일|아침|저녁|밤|낮|꿈|얘기|이야기|사람|사이|편|쪽|맛|색|느낌|기억|사정|상황|이유|탓|잘못|책임|몫|덕|덕분)$/;
  const timeOrVerb = /어제|오늘|내일|아까|지난|다음|요즘|방금|먹은|마신|먹었|마셨|샀던|본s|[가-힣](?:는|은|던|할|될)s|(?:오는|가는|하는|있는|없는|되는|보는|먹는|우는|웃는)(?:s|$)/;
  const predicateEnd = /(?:어|해|했|요|네|죠|까|니|래|워|겠|는데|은데)$/;
  const ownerText = o => o === 'me' ? '네' : o === 'you' ? '내' : o;
  function itemOf(phrase) {
    const tokens = String(phrase || '').trim().split(/\s+/).filter(Boolean);
    while (tokens.length > 1 && placeWords.test(tokens[0])) tokens.shift();
    const joined = tokens.join(' ');
    if (!tokens.length || tokens.length > 6 || /내가|네가|누가|누구|우리|것|거$/.test(joined) || scheduleThing.test(joined) || timeOrVerb.test(joined + ' ')) return null;
    const last = tokens.at(-1), before = tokens.at(-2) || '';
    if (/^(?:나|너|걔|그|이|저|뭐|무엇|이거|그거|저거|이건|그건|저건)$/.test(last) || notAThing.test(last)) return null;
    if (looksLike.test(last)) return {mod: last, noun: ''};
    if (looksLike.test(before)) return {mod: before, noun: last};
    // a two-word name ("토끼 인형"), unless the word before is a place word, a verb form or carries a particle
    if (before && before.length <= 3 && /^[가-힣]+$/.test(before) && !placeWords.test(before) && finalOf(before.slice(-1)) !== 4 && !/(?:에|에서|의|을|를|은|는|이|가|도|로|랑)$/.test(before))
      return {mod: looksLike.test(tokens.at(-3) || '') ? tokens.at(-3) + ' ' + before : before, noun: last};
    return {mod: '', noun: last};
  }
  function ownClaims(raw, id) {
    let t = String(raw || '').trim();
    if (!t || /[?？]/.test(t) || ownSensitive.test(t)) return {claims: [], fix: false};
    const fix = /(?:^|[\s,])(?:아\s*)?(?:아니(?:다|야|지)?|아냐|잘못|정정)(?=[\s,]|$)|말고/.test(t);
    for (let i = 0; i < 3; i++) t = t.replace(/^(?:아\s*)?(?:아니(?:다|야|지)?|아냐|맞다|맞아|참|아참|그러고\s*보니|잠깐|미안|근데|그리고|아|어)[,\s]+/, '');
    const ownerPat = '((?:(?:내|우리|나의)\\s*)?(?:' + kinNames + '|' + (cast().map(p => p.name).filter(Boolean).join('|') || '(?!)') + ')(?:의)?|내|나의|제|네|니|너의)';
    const tail = '(?:이야|야|예요|이에요|이지|지|임|이다|다|이래|래)?';
    const tailB = '(?:이야|야|예요|이에요|이지|지|임|이다|이래|래)?';
    const asA = new RegExp('^(.+?)(?:\\s+(?:게|건)|(?:이|가|은|는|도))\\s+' + ownerPat + '\\s*(?:거|꺼|것)' + tail + '$');
    // "OWNER 건 ITEM이야": only the pronoun form with a described thing (a colour or size word), so "엄마는 의사야" or "내 건 너무 어려워" are never read as ownership
    const asB = new RegExp('^' + ownerPat + '\\s*(?:건|거는|꺼는|것은)\\s+(.+?)' + tailB + '$');
    const claims = [];
    for (const clause of t.split(/(?<=[가-힣])(?:이고|이며|고|며)(?=\s)|[,.;!~]+|\s그리고\s|\s근데\s/).map(c => c.trim()).filter(Boolean)) {
      let m = clause.match(asA), item = null, owner = '', viaB = false;
      if (m) {item = itemOf(m[1]); owner = ownerOf(m[2], id);}
      else if ((m = clause.match(asB))) {item = itemOf(m[2]); owner = ownerOf(m[1], id); viaB = true;}
      if (item && owner && (item.noun || item.mod) && (!viaB || item.mod) && !(item.noun && predicateEnd.test(item.noun)) && !/너무|진짜|정말|엄청|많이|자주|항상|원래|지금|요즘/.test(clause)) claims.push({...item, owner});
    }
    return {claims, fix};
  }
  // The ledger so far (history, then the new line). A thing named only by its colour borrows the noun of the claim before it.
  function ownLedger(history, text, id) {
    const rows = [];
    let noun = '', now = {claims: [], fix: false};
    const take = raw => {
      const got = ownClaims(raw, id);
      if (!got.claims.length) return got;
      for (const c of got.claims) {if (!c.noun) c.noun = noun; else noun = c.noun;}
      for (const c of got.claims) {
        const at = rows.findIndex(r => r.mod === c.mod && r.noun === c.noun);
        if (at >= 0) rows.splice(at, 1);
      }
      // a correction that hands me a thing takes back the others I was given of that kind
      if (got.fix) for (const c of got.claims.filter(c => c.owner === 'me'))
        for (let i = rows.length - 1; i >= 0; i--) if (rows[i].owner === 'me' && rows[i].noun === c.noun) rows.splice(i, 1);
      rows.push(...got.claims);
      return got;
    };
    for (const m of mine(history, 12)) take(m.text);
    if (text) now = take(text);
    return {rows, now: now.claims, fix: now.fix};
  }
  const ownLead = {mugi:'응, ', bami:'…응, ', nabi:'오케이, ', dori:'알겠어! ', tori:'음, ', nunu:'으응, ', bibi:'응, ', dot:'아, ', podo:'응, ', sori:'응… ', miyu:'그래, ', jadu:'응, 기억해. '};
  const ownEnd = {nabi:'라고 했지.', podo:'라고 했지.'};
  const ownTopic = c => c.noun ? josa((c.mod ? c.mod + ' ' : '') + c.noun, '은', '는') : c.mod + ' 건';
  const ownWord = (tok, w) => !!w && (tok === w || tok.startsWith(w) && /^(?:은|는|이|가|도|을|를|이야|야|건|게|이랑|랑|의)$/.test(tok.slice(w.length)));
  function ownership(id, text, history) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    if (!/[?？]\s*$/.test(raw)) {
      const {now, fix} = ownLedger(history, raw, id);
      if (!now.length) return null;
      const line = (fix ? '아, ' : ownLead[id] || '응, ') + now.map(c => ownTopic(c) + ' ' + ownerText(c.owner) + ' 거').join('고 ') + '구나.';
      return {text: tone(id, line), grounded:true, itemFact:true, route:'user-ownership', beat:{topic:'talk', act:'fact'}};
    }
    // a follow-up that names one of the things, with or without "누구 거"
    if (/내가|내\s*말|말했|아까|기억|어디|언제|왜|몇|어떻|얼마|무슨|뭘|뭐\s*하/.test(raw) || ownSensitive.test(raw)) return null;
    const {rows} = ownLedger(history, '', id);
    if (!rows.length) return null;
    const body = raw.replace(/[?？!.~]+$/, '').replace(/^(?:그럼|그러면|근데|그런데|그리고|아\s*그럼)\s*/, '').trim();
    const words = body.split(/\s+/).filter(Boolean);
    if (!(words.length <= 3 && /(?:은|는|이|가|도|건|게)$/.test(body)) && !/누구|누가|어느\s*쪽/.test(body)) return null;
    const rest = words.filter(w => !/^(?:누구|누가|거야|거였지|거지|거|꺼|어느|쪽|뭐|그|이|저)/.test(w));
    const byMod = rows.filter(r => r.mod && r.mod.split(' ').some(m => rest.some(w => ownWord(w, m))));
    // a colour or size that was never named is not answered with the thing of another colour
    if (!byMod.length && rest.some(w => looksLike.test(w))) return null;
    let hit = byMod.length ? byMod : rows.filter(r => r.noun && rest.some(w => ownWord(w, r.noun)));
    // a colour plus a noun asks for that thing only, never its sibling
    const nounAsked = rest.find(w => hit.some(r => ownWord(w, r.noun)));
    if (byMod.length && nounAsked) hit = hit.filter(r => !r.noun || ownWord(nounAsked, r.noun));
    if (!hit.length) return null;
    const lead = id === 'bami' ? '…' : id === 'sori' ? '응… ' : '';
    return {text: tone(id, lead + hit.map(r => ownTopic(r) + ' ' + ownerText(r.owner) + ' 거').join('고 ') + (ownEnd[id] || '라고 했어.')), grounded:true, itemFact:true, route:'user-ownership-recall', beat:{topic:'talk', act:'recall'}};
  }

  // ---- a guess about tomorrow in the village -----------------------------------------------------------
  // A question about the village tomorrow asks for something nobody can know today. Say plainly, in the resident's voice, that it
  // depends on the day; never invent a crowd and never ask which side was meant.
  const outlookVoice = {
    mugi:'글쎄. {go} 알겠다.', bami:'…글쎄. {go} 알 것 같아.', nabi:'글쎄다. {go} 알겠지 뭐.', dori:'음, 몰라. {go} 알지.',
    tori:'글쎄. 미리 정하긴 어렵네. {go} 알겠지.', nunu:'글쎄… 모르겠어. {go} 알겠다.', bibi:'몰라. {go} 알지.',
    dot:'내일 일은 아직 안 보여. {go} 알겠지.', podo:'글쎄. 내일 일은 {go} 알겠다.', sori:'음… 미리는 모르겠어. {go} 알겠네.',
    miyu:'그건 미리는 몰라. {go} 알겠지.'
  ,
    jadu:'글쎄, 그건 아직 몰라. {go} 알 것 같아.'};
  const outlookPlaces = /호수|광장|공원|시장|도서관|카페|놀이터|숲|언덕|마을|식당|가게|빵집|꽃밭|다리|정원|선착장|벤치|길|골목|우체국|학교/;
  function outlook(id, text) {
    const raw = String(text || '').trim(), body = raw.replace(/[?？!.~\s]+$/, '');
    // Only a dated guess about how the village or the weather will be: "내일 광장에 사람 많을까". "나중에", "또 볼 수 있을까" and
    // anything about the player stay with the other handlers.
    if (!/(?:내일|모레|다음\s*주|이번\s*주|주말)/.test(raw) || !/[?？]\s*$|까$/.test(raw)) return null;
    if (ownSensitive.test(raw) || distressWords.test(raw)) return null;
    const guessing = /(?:을까|ㄹ까|려나|을지|겠지)$/.test(body) || /까$/.test(body) && finalOf(body.slice(-2, -1)) === 8;
    const about = /(?:사람|손님|붐비|북적|한산|조용|많을|적을|비\s*(?:올|와|내릴)|눈\s*(?:올|와|내릴)|맑|흐리|춥|덥|따뜻|시원|날씨|열릴|열까|닫을|닫까)/.test(body);
    if (!guessing || !about) return null;
    // an invitation ("같이 갈까", "청소할까") is not a guess; a state that ends in 할까 ("한산할까") is
    if (/(?:갈|볼|놀|쉴|만날|걸을|먹을|마실|해볼|가볼|줄|살)까$/.test(body) || /(?<!한산|조용|복잡|한가|깨끗|따뜻|시원|편안|위험|안전|불편|심심)할까$/.test(body)) return null;
    // the player, the player's company or plans, and exams are not the village
    if (/(?:^|\s)(?:나|내|저|제|우리|너|네|니|넌|난|걔|그분)(?:\s|가|는|도|랑|한테|를|을|$)|같이|함께|시험|면접|발표|걱정|잘\s*(?:볼|할|될)|붙을|떨어질|볼 수|만날|올 수|있어도|해도/.test(raw)) return null;
    const place = outlookPlaces.test(raw) && !/날씨|비|눈|바람|맑|흐리|춥|덥/.test(raw);
    const line = (outlookVoice[id] || outlookVoice.mugi).replace('{go}', place ? '가 봐야' : '그날이 돼 봐야');
    return {text: tone(id, line), grounded:true, route:'unknown-outlook', beat:{topic:'chat', act:'unknown'}};
  }
  // ---- the resident's own day, asked in other words -------------------------------------------------------
  // One ledger event as the resident says it about itself, and in the past. Shared by every answer below.
  function eventSpeech(id,e){
    const activity=e.activity||'',object=e.object||'';
    let objectWord='';
    if(object&&!activity.includes(object)){
      if(e.kind==='look'||e.kind==='inspect')return josa(object,'을','를')+' 들여다보고 있어';
      else if(e.kind==='read'||e.kind==='smell'||e.kind==='water')objectWord=object+' 곁에서 ';
    }
    const partnerName=nameOf(e.partner)||(/^[가-힣]/.test(e.partner||'')?e.partner:'');
    return (partnerName&&!activity.includes(partnerName)?josa(partnerName,'이랑','랑')+' ':'')+objectWord+sentence(id,{activity,partner:'',line:''});
  }
  const eventPast=(id,e)=>eventSpeech(id,e).replace(/ 있어$/,' 있었어');
  const partnerOf=e=>nameOf(e.partner)||(/^[가-힣]/.test(e.partner||'')?e.partner:'');
  const placeOfEvent=e=>e.placeLabel||W.KkulWorld?.places?.[e.place]||'';
  const atPlace=e=>{const p=placeOfEvent(e);return p&&!String(e.activity||'').includes(p)&&!/에서\s/.test(e.activity||'')?p+'에서 ':'';};
  // What a talk with a neighbour was about: the first thing that was said, as the ledger kept it.
  const talkSaid=e=>{const t=String(e.line||'').replace(/[.!?~…\s]+$/,'');return t?'“'+t+'” 이런 말이 오갔어.':'';};
  const ownDayReply=(id,line)=>({text:tone(id,line),grounded:true,route:'resident-event',beat:{topic:'village',act:'now'}});
  // What each resident says when its day holds no answer. Each is its own voice: no one says a stock "잘 모르겠어".
  // {x} is the thing asked about.
  const unseen={
    past:{mugi:'어제? 음, 뭘 했는지는 기억이 안 나네.',bami:'…어제 일은 기억이 안 나. 오늘 건 말해 줄 수 있어.',nabi:'어제 거는 기억 안 나는데? 오늘 건 말해 줄 수 있음.',
      dori:'어제는 뭐 했는지 기억이 안 나! 오늘 건 말해 줄게!',tori:'어제 일은 기억이 잘 안 나. 오늘 얘기라면 해 줄 수 있어.',nunu:'어제는 기억이 안 나아. 오늘 건 말해 줄 수 있는데.',
      bibi:'어제는 기억 안 나. 오늘 건 말해 줄게.',dot:'어제 일은 기억에 없어. 오늘 건 말할 수 있어.',podo:'어제는 뭘 했는지 기억이 안 나. 오늘 일이라면 말해 줄 수 있어.',
      sori:'음… 어제 일은 기억이 안 나네. 오늘 건 말해 줄 수 있어.',miyu:'어제 일은 기억에 안 남았어. 오늘 건 말해 줄게.',jadu:'어제는 뭐 했는지 기억이 흐릿해. 오늘 일이라면 말해 줄게.'},
    talk:{mugi:'무슨 말이었는지는 기억이 안 나네.',bami:'…무슨 말이었는지는 기억 안 나.',nabi:'무슨 말이었는지? 기억 안 나는데.',dori:'무슨 말이었는지 기억이 안 나! 아깝다!',tori:'무슨 말이었는지는 기억이 잘 안 나. 미안.',nunu:'무슨 말이었는지는 기억이 안 나아.',bibi:'무슨 말이었는지 기억 안 나.',dot:'무슨 말이었는지는 기억에 없어.',podo:'무슨 말이었는지는 생각이 잘 안 나.',sori:'음… 무슨 말이었는지는 기억이 안 나네.',miyu:'무슨 말이었는지는 기억이 안 나. 그건 아쉽네.',jadu:'무슨 말이었는지는 기억이 안 나. 미안해.'},
    detail:{mugi:'{x} 쪽은 기억이 안 나네.',bami:'…{x} 쪽은 기억 안 나.',nabi:'{x}? 그건 기억 안 나는데.',dori:'{x} 쪽은 기억이 안 나!',tori:'{x}까지는 기억이 안 나. 미안.',
      nunu:'{x} 쪽은 기억이 안 나아.',bibi:'{x}? 기억 안 나.',dot:'{x} 쪽은 기억에 없어.',podo:'{x} 쪽은 기억이 안 나.',sori:'음… {x} 쪽은 기억이 안 나네.',miyu:'{x}? 거기까진 기억이 안 나.',jadu:'{x}까지는 기억이 안 나. 아쉽다.'}
  };
  const unseenLine=(id,kind,x='')=>(unseen[kind][id]||unseen[kind].mugi).replace('{x}',x);
  const lastPalText=history=>pals(history,1)[0]?.text||'';
  // Lines that touch feelings, hurt, health, medicine, drink, death or private data are never taken by the day rules.
  const tenderLine=/아프|아팠|다쳤|다치|상처|병원|약\s*(?:먹|을|은|이)|열이|감기|울었|울고|슬|무서|무섭|겁|화났|화가|짜증|속상|힘들|외로|불안|걱정|죽|자살|술(?!래)|불\s*(?:이\s*)?(?:났|나서|난)|화재|사고|위험|응급|구급|도둑|싸움|싸웠|지진|홍수|폭발|취했|비밀번호|패스워드|주소|전화번호|계좌|번호/;
  // Another day: yesterday and its neighbours have a plain "not kept" answer; the vaguer "last week", "last time", "long ago" are left alone.
  const otherDayWord=/어제|그저께|엊그제|그제/,vagueDayWord=/지난\s*주|지난\s*번|저번|지난달|작년|예전|옛날|며칠\s*전|이틀\s*전|사흘\s*전|[0-9]+\s*일\s*전|전에/,todayWord=/오늘|아까|방금|조금\s*전|좀\s*전|지금/;
  const futureAsked=raw=>/내일|모레|글피|이따|이따가|나중|주말|다음\s*주|이번\s*주말|언젠가|저녁에는|밤에는/.test(raw)&&!/했|았|었|아까|어제|방금/.test(raw);
  const otherDayAsked=raw=>(otherDayWord.test(raw)||vagueDayWord.test(raw))&&!todayWord.test(raw);
  // A meeting can still be in progress when the player joins. The day journal contains its first
  // line only after the pair parts, while heard() contains just the lines already spoken in public.
  function publicExchange(id,raw,history,recent,partner){
    if(tenderLine.test(raw)||otherDayAsked(raw)||/(?:내가|나랑|우리|나한테|나에게|내\s|비밀|디엠|문자|단톡|쪽지|편지|DM)/i.test(raw))return null;
    const s=flat(raw);
    if(!/(?:무슨|뭔|어떤|뭐|무엇).{0,6}(?:이야[기길]|얘[기길]|말|대화|수다)|뭐(?:라고|라|래|랬)|(?:얘[기길]|이야[기길]|대화|수다).{0,6}(?:뭐|무슨|내용)/.test(s))return null;
    const others=cast().filter(p=>p.id!==id&&p.name);
    const named=others.find(p=>s.includes(p.name));
    const said=lastPalText(history),reported=others.find(p=>new RegExp(p.name+'(?:이)?(?:랑|하고|와|과|한테|가)\\s*[^.!?]{0,16}(?:얘기|이야기|수다|대화|“)').test(said));
    const heard=W.KkulSocial?.heard?.(id),mate=named||reported||others.find(p=>p.id===partner||p.name===partner);
    if(!mate&&!/둘이|옆에|걔|친구|뭐래|뭐랬/.test(s))return null;
    if(heard?.lines?.length&&(!mate||mate.id===heard.with)){
      const friend=nameOf(heard.with);
      if(!friend)return null;
      const mine=heard.lines.findLast(l=>l.id===id&&l.text);
      const theirs=heard.lines.findLast(l=>l.id===heard.with&&l.text);
      const quote=l=>'“'+bare(l.text)+'”';
      const who=/걔|그애|그친구/.test(s)||named&&s.includes(josa(named.name,'이','가'));
      if(who&&!theirs)return ownDayReply(id,josa(friend,'이는','는')+' 아직 듣고만 있었어.');
      if(theirs&&!/너는|넌|네가/.test(s)&&(!mine||who||!said.includes(bare(theirs.text))))return ownDayReply(id,josa(friend,'이가','가')+' '+quote(theirs)+' 그랬어.');
      if(mine)return ownDayReply(id,friend+'한테 '+quote(mine)+' 그랬어.');
    }
    if(!mate&&/옆에|둘이|걔|친구랑/.test(s)){
      const last=recent.findLast(e=>!e.plan&&e.kind==='talk'&&e.line&&e.partner);
      return ownDayReply(id,last?talkSaid(last):unseenLine(id,'talk'));
    }
    if(!mate)return null;
    const met=recent.filter(e=>!e.plan&&partnerOf(e)===mate.name&&e.kind==='talk');
    const last=met.findLast(e=>e.line)||met.at(-1);
    if(last)return ownDayReply(id,talkSaid(last)||unseenLine(id,'talk'));
    return null;
  }
  function ownDayAsked(id,raw,s,history,recent){
    if(/우리|나랑|나하고|나와|나에게|나를|(?:^|\s)날\s|내게|저랑|저하고/.test(raw)||firstPerson(raw)||tenderLine.test(raw))return null;
    const others=cast().filter(p=>p.id!==id&&p.name);
    const seenFirst=(a,b)=>(a.plan?1:0)-(b.plan?1:0)||b.at-a.at;
    // "무슨 얘기?" straight after the resident said it talked with a neighbour AND the ledger holds that talk: say what it carried.
    // Without such a talk on record nothing is claimed, and the line goes on to the usual path.
    const prev=lastPalText(history);
    if(prev&&s.length<=12&&/^(?:그래서|근데|그럼|아|그게)?(?:무슨|뭔|어떤)(?:얘기|이야기|말)(?:였어|였는데|인데|이야|야|였지|했어|했는데)?$/.test(s)){
      const mate=others.find(p=>new RegExp(p.name+'(?:이)?(?:랑|하고|와|과)\\s*(?:[가-힣]+\\s*){0,3}(?:얘기|이야기|대화|수다)').test(prev));
      if(mate){
        const talk=recent.filter(e=>!e.plan&&partnerOf(e)===mate.name&&(e.kind==='talk'||/이야기|얘기/.test(e.activity||''))).sort(seenFirst)[0];
        if(talk)return ownDayReply(id,talkSaid(talk)||unseenLine(id,'talk'));
      }
    }
    // Nothing is kept of other days: say so, in its own voice. Only the plain "what did you do" shape on a real other day;
    // feelings, hurt, people, what was said to the player and the vague "last time" are left to the other paths.
    if(otherDayWord.test(raw)&&!vagueDayWord.test(raw)&&!todayWord.test(raw)&&/(?:뭐|뭘|무엇)\s*(?:을\s*)?(?:했|하고\s*있었|하고\s*지냈|하며\s*지냈|하면서\s*지냈|읽었|읽고\s*있었|봤|보고\s*있었|구경했|하면서\s*놀았|하고\s*놀았)/.test(raw)&&
      !/먹|마시|마셨|밥|식사|잠|잤|날씨|비가|눈이|바람|안개|더웠|추웠|말했|얘기|이야기|들었|줬|받았|누구|왜|때문/.test(raw))
      return ownDayReply(id,unseenLine(id,'past'));
    // "비비랑 뭐 했는데?": what the ledger holds with that neighbour, or that it holds nothing. Only a question about what was done;
    // an offer or a wish ("뭐 할까", "뭐 하고 싶어"), food and gifts are not a question about the record.
    if(/(?:뭐|뭘|무슨\s*[가-힣]+|무엇)\s*(?:을\s*)?(?:했|하고\s*있었|하고\s*놀았|하면서\s*놀았|하며\s*놀았|놀았|봤|읽었)/.test(raw)&&
      !/나랑|나하고|너랑\s*나|먹|마시|선물|줬|줄|받|할까|할래|싶|하자|해볼|해\s*줘|하려|할\s*거|할거/.test(raw)){
      const mate=others.find(p=>new RegExp(p.name+'(?:이)?(?:랑|하고|와|과)').test(raw));
      if(mate&&otherDayAsked(raw))return otherDayWord.test(raw)&&!vagueDayWord.test(raw)?ownDayReply(id,unseenLine(id,'past')):null;
      if(mate){
        const mine=recent.filter(e=>!e.plan&&(partnerOf(e)===mate.name||String(e.activity||'').includes(mate.name)));
        const talkAsked=/얘기|이야기|말/.test(raw);
        const e=(talkAsked&&mine.filter(x=>x.kind==='talk').sort(seenFirst)[0])||mine.sort(seenFirst)[0];
        if(!e)return ownDayReply(id,josa(mate.name,'이랑은','랑은')+' 오늘 같이 한 기억이 없어.');
        if(e.kind==='talk')return ownDayReply(id,atPlace(e)+josa(mate.name,'이랑','랑')+' 얘기했어.'+(talkSaid(e)?' '+talkSaid(e):''));
        return ownDayReply(id,atPlace(e)+eventPast(id,e)+'.');
      }
    }
    return null;
  }
  // "종이배 어땠어?", "잎 뒷면에 뭐 있었어?": a thing named in the line, looked up in the resident's own day.
  // Found: what the ledger says. Named only in part (the leaf is on record, its underside is not): the part that is missing
  // is said to be missing, never made up and never answered with the activity again.
  function ownDayThing(id,raw,s,history,current,recent){
    const D=W.KkulDay;
    if(!D?.nouns||!D.related)return null;
    if(!/뭐|뭘|무엇|무슨|어땠|어때|어떻게|어떤|왜|재밌|재미있|예뻤|있었|봤|했/.test(s))return null;
    if(/먹|마시|마셨|맛|선물|이름|약속|방법|좋아|싫어|기억|누구/.test(s)||tenderLine.test(raw))return null;
    if(firstPerson(raw)&&!/너|넌|네가|니가|네\s/.test(raw))return null;
    const asked=D.nouns(raw);
    if(!asked.length)return null;
    // A neighbour's name that is also a plain noun ("그 포도") is not taken as the neighbour, and a line about nobody but a
    // neighbour is the neighbour handler's. Only what is left over is a thing of the day.
    const nameSet=cast().filter(p=>p.id!==id&&p.name).map(p=>p.name);
    if(asked.every(a=>nameSet.includes(a)))return null;
    const hits=D.related(id,raw);
    const said=h=>D.nouns(h.map(m=>m.text).join(' '));
    const player=said(mine(history,6)),resident=said(pals(history,8));
    const named=a=>player.some(n=>D.sameNoun(a,n));
    const toldBefore=a=>resident.some(n=>D.sameNoun(a,n));
    const known=D.nouns([current.activity,current.object,current.placeLabel,...recent.flatMap(e=>[e.activity,e.object,e.partner,e.placeLabel])].filter(Boolean).join(' '));
    const placeNames=D.nouns(Object.values(W.KkulWorld?.places||{}).join(' '));
    const castNames=cast().map(p=>p.name);
    const unknown=asked.filter(a=>!known.some(n=>D.sameNoun(a,n))&&!placeNames.some(n=>D.sameNoun(a,n))&&!castNames.includes(a)&&!named(a)&&!toldBefore(a));
    const detailAsk=/뭐|뭘|무엇|무슨|어떤|몇/.test(s)&&/있었|보였|봤|났|생겼|적혀|써\s*있|들렸|달렸|묻었|떨어/.test(raw);
    const ownVoice=/너|넌|네가|니가|아까|오늘/.test(raw);
    // the player's own earlier mention is about the player's thing, not the resident's, unless the line turns to "you"
    const toYou=/너|넌|네가|니가|네\s/.test(raw);
    const own=hits.filter(e=>toYou||!asked.filter(a=>eventNouns(D,e).some(n=>D.sameNoun(a,n))).every(a=>named(a)&&!toldBefore(a)));
    if(unknown.length&&detailAsk&&(own.length||ownVoice)&&!firstPerson(raw))return ownDayReply(id,unseenLine(id,'detail',unknown[0]));
    if(unknown.length||!own.length)return null;
    // How many, when, which one: the day keeps none of these, and restating the activity would not answer.
    if(/몇|언제|얼마|어느|며칠|어디/.test(raw))return null;
    if(otherDayAsked(raw))return null;
    const e=own[0];
    if(e.object&&!e.plan){const op=objectOpinion(id,e);if(op&&/어땠|어때|재밌|재미있|예뻤|신기|마음에/.test(raw))return {text:op,grounded:true,itemFact:true,route:'resident-referent'};}
    if(e.kind==='talk'){const said=talkSaid(e);return ownDayReply(id,atPlace(e)+josa(partnerOf(e)||'이웃','이랑','랑')+' 얘기했어.'+(said?' '+said:''));}
    return ownDayReply(id,atPlace(e)+eventPast(id,e)+(e.line&&e.kind!=='talk'?'. '+String(e.line).replace(/[.!?~…\s]+$/,''):'')+'.');
  }
  const eventNouns=(D,e)=>D.nouns([e.object,e.activity,e.partner].filter(Boolean).join(' '));
  // Its own feeling about a thing it looked at, from its taste sheet; never a feeling it has no basis for.
  function objectOpinion(id,event){
    const p=W.KkulSocial?.persona?.(id),fond=!!p&&(p.objects||[]).some(o=>event.object.includes(o)||o.includes(event.object))||
      !!p?.interest&&p.interest.split(/[\s,]+/).some(w=>w.length>=2&&event.object.includes(w));
    const look=W.KkulSocial?.notice?.(id,{id:event.object,label:event.object},{quiet:false,distress:false})?.text;
    if(fond)return tone(id,'좋았어. '+(look||josa(event.object,'은','는')+' 볼수록 재밌어.'));
    if(look)return tone(id,'괜찮았어. '+look);
    return tone(id,'그냥 잠깐 본 거야. '+josa(event.object,'이었어.','였어.'));
  }

  // History belongs to the resident who actually performed an action. Never turn a timetable,
  // a player's suggestion, or an unanswered DM into something this resident remembers doing.
  function observedReply(id,text,history,ctx={}){
    const raw=String(text||'').trim(),s=flat(raw);
    if(!isQuestion(raw)||/내가|나는|내가준|라고|냐고|자고|할래|하자|할까|좋아|싫어|기억해|그때내/.test(s))return null;
    if(ctx.visit?.scene==='village3d'||ctx.visit?.scene==='brook')return null;
    // "나 오늘 뭐 했게?" is about the player's day, not the resident's.
    if(/(?:^|\s)(?:나|내가|난|나도)\s/.test(raw+' ')&&!/너|네가|넌/.test(raw))return null;
    let day=W.KkulSocial?.dayContext?.(id)||null;
    if(W.KkulSocial?.dayContext&&!day?.current){live(id);day=W.KkulSocial.dayContext(id);}
    // Asked about its own day by message, with the village never opened today: the resident still knows it.
    if(!day?.current)day=ledgerDay(id);
    else if(W.KkulDay)day={...day,events:W.KkulDay.events(id)};
    if(!day?.current)return null;
    const {current}=day, recent=Array.isArray(day.events)?day.events:[];
    const exchange=publicExchange(id,raw,history,recent,day.beforeTalk?.partner||current.partner);
    if(exchange)return exchange;
    // The act of opening the speech bubble must not replace the activity the player just saw.
    if(ctx.channel==='field'&&current.kind==='talk'&&day.beforeTalk&&!futureAsked(raw)&&
       /뭐|뭘|무엇|무슨/.test(s)&&/하고있|하던|하는중|뭐해(?!도|봐도|봤자)/.test(s)&&
       !/아까|어제|우리|둘이|같이|얘기|대화|이야기|좋아|싫어|읽|먹|마시|싶|봐|보|선물|왜/.test(s)){
      const before=day.beforeTalk;
      if(before.kind!=='idle'&&before.activity)return ownDayReply(id,eventPast(id,before)+'.');
      // A station task has no walking target. Use the activity at this station, never a destination's plan.
      const world=live(id),activity=ctx.visit?.residentActivity||world?.activity;
      if(activity&&(!world?.placeId||world.placeId===current.place)&&!/이야기|얘기|인사하러|당신 쪽|잠깐 서/.test(activity))
        return ownDayReply(id,eventPast(id,{activity})+'.');
    }
    const asked=ownDayAsked(id,raw,s,history,recent);
    if(asked)return asked;
    const referent=observedReferent(text,history,current,recent,id,ctx);
    if(referent)return referent;
    const thing=ownDayThing(id,raw,s,history,current,recent);
    if(thing)return thing;
    // The old path below only knows today: a line about another day is not answered with it.
    // 내일 and 주말 are asked about plans; the present-tense scene line is not an answer to them
    if(otherDayAsked(raw)||futureAsked(raw))return null;
    const ownPast=/아까|오늘|방금|조금전|좀전|했어|했니|있었|봤어|봤니|했었|다녀|다녔/.test(s);
    const seeing=/구경|들여다|살펴|바라|보고있|봤|보던|보았|눈여겨/.test(s);
    const where=/어디.{0,6}(?:있|다녀|갔|갔다|머물)|어디야/.test(s);
    const interrogative=/뭐|뭘|무엇|무슨|어떤|어느/;
    // "이제 뭘 해도 재미없어", "뭐든 귀찮아": whatever one does, said of oneself, is no question about the resident's day
    const whatever=/(?:뭘|뭐|뭐를|무엇을|무슨짓을)(?:해도|하든|해봐도|해봤자)/.test(s)||!/[?？]/.test(raw)&&/뭐든|뭐라도/.test(s);
    const what=!whatever&&interrogative.test(s)&&/(?:하(?:고|던|는)|했|해|보(?:고|던|는)|봤|읽|구경|들여다|살펴|바라|눈여겨|있었)/.test(s);
    const together=current.kind==='together';
    if(!together&&/우리(?:가|둘)/.test(s))return null;
    const withWhom=together&&/누구(?:랑|와|하고)|누구랑|우리\s*둘|나랑/.test(s)&&/하고|하는|함께|같이/.test(s);
    // "아까 누구랑 얘기했어?": a neighbour the resident really met today, and what was said, from its own day.
    if(ownPast&&!together&&/누구(?:랑|하고|와|를)|누굴|누가\s*(?:왔|놀러)/.test(s)&&/얘기|이야기|만났|만나|있었|놀았|했어|했니/.test(s)){
      const met=(W.KkulDay?.recount?W.KkulDay.recount(id,raw,6):[...recent].reverse()).find(e=>e.partner);
      if(!met)return {text:tone(id,'오늘은 따로 누구랑 얘기 안 했어.'),grounded:true,route:'resident-event',beat:{topic:'village',act:'now'}};
      const said=met.line?' “'+String(met.line).replace(/[.!?~…]+$/,'')+'” 그런 얘기.':'';
      const at=met.placeLabel?met.placeLabel+'에서 ':'';
      const mate=nameOf(met.partner)||met.partner;
      return {text:tone(id,at+josa(mate,'이랑','랑')+(met.kind==='talk'||!met.activity?' 얘기했어.':' '+eventLine({...met,partner:''}).replace(/^(?:[가-힣]+랑 )/,'')+'.')+said),
        grounded:true,route:'resident-event',beat:{topic:'village',act:'now'}};
    }
    if(!what&&!where&&!withWhom)return null;
    // Leave food, opinions and other people's doings to their own handlers.
    // A neighbour named as company ("X랑 뭐 했어") is a question about the resident's own day with that neighbour.
    const mate=/(?:뭐|뭘|무엇|무슨).{0,6}(?:했|하고|해|하는|하던)/.test(s)?cast().find(p=>p.id!==id&&p.name&&new RegExp(p.name+'(?:이랑|랑|하고|와|과)').test(s)):null;
    if(/먹|마시|마셨|좋|싫|무슨얘기|무슨이야기|선물|이름|사진.{0,3}찍|약속|방법/.test(s)||(!withWhom&&/누구/.test(s))||
      !mate&&cast().some(p=>p.id!==id&&p.name&&s.includes(p.name)))return null;
    // The event the question is about (resident-day.js ranks by time words, looking, company and place). Walking somewhere
    // is not an answer to "뭐 구경했어?": "길을 걷고 있어" was.
    const looked=e=>e.object||['look','inspect','watch'].includes(e.kind)||/구경|살펴|바라|관찰|들여다|보고|봐요|보아요|눈여겨|훑어|둘러|지켜|감상/.test(e.activity||'');
    // A talk with a neighbour is never the answer to "뭐 구경했어?".
    const pool=(W.KkulDay?.recount?W.KkulDay.recount(id,raw,8):[...recent].reverse()).filter(e=>e.activity&&e.kind!=='walk'&&!/길을\s*(?:걷|따라)/.test(e.activity)&&!(seeing&&e.kind==='talk'));
    let previous=ownPast?pool.find(e=>!seeing||looked(e))||null:null;
    // Nothing was looked at today: say so plainly and tell what it did do.
    const insteadOf=ownPast&&seeing&&!previous&&pool.length?pool[0]:null;
    const witnessed=ownPast&&current.kind==='talk'&&day.beforeTalk?day.beforeTalk:current;
    const activity=witnessed.activity||'';
    const placeLabel=p=>W.KkulWorld?.places?.[p]||(/^[가-힣]/.test(p||'')?p:'');
    const place=(previous||current).placeLabel||placeLabel(previous?.place||current.place);
    const location=place?place+(where?'에':'에서 '):'';
    const asSpeech=e=>eventSpeech(id,e),eventLine=e=>eventPast(id,e);
    let line='';
    if(mate){
      const same=e=>e&&[mate.name,mate.id].includes(e.partner),past=/했/.test(s);
      const met=!past&&same(current)?current:[...recent].reverse().find(e=>same(e)&&e.activity)||(same(current)?current:null);
      line=met?(met===current&&!past?asSpeech(met):eventLine(met))+'.':'오늘은 '+josa(mate.name,'이랑','랑')+' 같이 한 게 없어.';
      return {text:tone(id,line),grounded:true,route:met?'resident-event':'resident-current',beat:{topic:'village',act:'now'}};
    }
    if(withWhom&&!current.partner)line='너랑 같이 '+asSpeech({...current,activity}).replace(/^(?:너랑 |함께 |같이 )+/,'')+'.';
    else if(insteadOf)line='따로 구경한 건 없고, '+((insteadOf.placeLabel&&!insteadOf.activity.includes(insteadOf.placeLabel))?insteadOf.placeLabel+'에서 ':'')+eventLine(insteadOf)+'.';
    else if(previous)line=where&&place?location+' 있었어.':(previous.placeLabel&&!previous.activity.includes(previous.placeLabel)?previous.placeLabel+'에서 ':place&&!previous.activity.includes(place)?location:'')+eventLine(previous)+'.';
    else if(where&&place)line=(ownPast?'지금은 ':'')+location+' 있어.';
    else if(seeing&&ownPast&&witnessed.kind==='idle')line='막 뭘 보고 있던 건 아니야. 잠깐 서 있었어.';
    else if(activity)line=(ownPast&&witnessed===current?'지금은 ':'')+asSpeech({...witnessed,activity})+'.';
    else return null;
    // "오늘 뭐 읽었어?" is a question about reading; a line about walking or standing is not an answer, the taste lines are
    if(/읽|책/.test(s)&&!/읽|책|독서|페이지|문장/.test(line))return null;
    return {text:tone(id,line),grounded:true,route:previous?'resident-event':'resident-current',beat:{topic:'village',act:'now'}};
  }

  function observedReferent(text,history,current,recent,id,ctx){
    const still=/아직도|지금도|계속\s*(?:보고|하는|하고)/.test(text);
    // "그 돌 어땠어?": a deictic plus a noun that is the head or a word of the thing's name ("줄무늬 돌").
    const D=W.KkulDay,asked=D?.nouns?D.nouns(text):[];
    const byNoun=e=>asked.length&&D.nouns(e.object).some(n=>asked.some(a=>D.sameNoun(a,n)));
    const deictic=/(?:^|\s)[그이저]\s+[가-힣]/.test(text);
    if(!still&&!deictic&&!/그거|그게|그건|그걸|그건데|그때|아까|방금|그\s*(?:물건|자리|곳|친구)/.test(text))return null;
    // The player's own telling ("방금 주웠어") and a thing held up right now ("이 돌 어때?") are about what is in front of the
    // two of them, not about something the resident looked at earlier in its day.
    let held=ctx&&ctx.object;
    if(!held){try{held=W.KkulVillage?.things?.(id)?.held;}catch(_){held=null;}}
    if(held&&/이거|이건|이게|요거|요건|(?:^|\s)이\s*[가-힣]/.test(text))return null;
    if(/(?:주웠|찾았|땄|샀|만들었|받았|가져왔|캤|키웠|그렸|구웠|따왔)(?:어|는데|다|지|네|거든)/.test(text)&&!/그거|그게|그건|그걸|그때/.test(text))return null;
    const observations=[...recent,current].filter(e=>typeof e.object==='string'&&e.object);
    if(!observations.length)return null;
    const explicit=observations.findLast(e=>text.includes(e.object))||(deictic?observations.findLast(byNoun):undefined);
    // "그 의자" and the like name something else: only a noun of an observed thing makes it a referent.
    if(deictic&&!explicit&&!/그거|그게|그건|그걸|그건데|그때|아까|방금|그\s*(?:물건|자리|곳|친구)|아직도|계속/.test(text))return null;
    // A loose "그거" refers to the current exchange. Only an explicit return to an
    // earlier topic can search farther back. Strings in user messages alone aren't events.
    const dialogue=(history||[]).filter(m=>m?.text).slice(/아까|방금|그때/.test(text)?-20:-2).reverse();
    let event=explicit;
    for(const m of dialogue){
      if(event)break;
      if(m.from==='pal')event=observations.findLast(e=>m.text.includes(e.object));
      else if(/말고|아니라|아니고/.test(m.text))break;
    }
    if(!event)return null;
    const reply=line=>({text:line,grounded:true,itemFact:true,route:'resident-referent'});
    if(still){
      if(current.object===event.object&&current.kind===event.kind)return reply('응, 아직 '+event.object+' 옆에 있어.');
      return reply('그건 아까. 지금은 '+sentence('',{activity:current.activity,partner:'',line:''})+'.');
    }
    if(/어디|어느\s*(?:곳|동네|근처)/.test(text)&&!/(?:있어\?|놓았|놨어|뒀|보관|옮겨)/.test(text)){
      if(event.placeLabel)return reply(event.placeLabel+'에서 봤어.');
    }
    if(/누구(?:랑|하고|와)|누구랑\s*같이/.test(text)){
      const mate=nameOf(event.partner)||(/^[가-힣]/.test(event.partner||'')?event.partner:'');
      return reply(mate?josa(mate,'이랑','랑')+' 같이 있었어.':'누구랑 같이 있었는지는 기억 안 나.');
    }
    if(/뭐(?:였|라고|더라|였더라)|이름.{0,6}(?:뭐|뭔)|어떤\s*(?:거|물건)/.test(text))
      return reply(josa(event.object,'이었어.','였어.'));
    // "그거 어땠어?" about something the resident itself looked at: its own opinion, never "아직 못 들었어".
    if(/어땠|어때|재밌|재미있|좋았|마음에|예뻤|신기|별로였|괜찮았/.test(text))return reply(objectOpinion(id,event));
    return null;
  }

  // ---- no turn ends on a bare nod -----------------------------------------------------------------------
  const duty = /과제|숙제|레포트|리포트|보고서|발표|시험|면접|마감|논문|프로젝트|업무|회의|원고|자소서|이력서|공부|할\s*일|일이\s*(?:너무\s*|진짜\s*|엄청\s*|좀\s*)?(?:많|밀|쌓)|회사|직장|야근/;
  const dueTime = /((?:오늘|내일|모레|이번\s*주|다음\s*주)?\s*(?:[월화수목금토일]요일)?\s*(?:아침|오전|오후|저녁|밤|새벽|점심)?\s*(?:\d{1,2}|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열한|열두)\s*시(?:\s*반|\s*\d{1,2}\s*분)?|(?:오늘|내일|모레)(?:\s*(?:아침|오전|오후|저녁|밤))?|(?:이번\s*주|다음\s*주)\s*[월화수목금토일]요일|[월화수목금토일]요일|이번\s*주|다음\s*주|주말)\s*까지/;
  const amount = /(?:\d+|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|몇|반|절반)\s*(?:개|장|쪽|페이지|문제|과목|줄|시간|분|번|편|챕터|단원)|하나|둘|셋|거의\s*다|다\s*했|조금|많이|아직\s*멀|반쯤|절반/;
  const closers = ['그 정도면 오늘 몫은 충분해.', '거기까지 왔으면 반은 넘은 거야.', '말해 줘서 알았어. 오늘 애썼다.'];
  const nightClosers = ['남은 건 일어난 뒤의 몫으로 두자. 지금은 눕는 게 먼저야.', '오늘은 여기까지만 하고 눕자. 폰은 내가 맡아 둘게.', '지금은 더 붙잡지 않아도 되는 시간이야. 이불 쪽으로 가자.'];
  // At night a task is left for the morning; with no task named the line only leads to the bed.
  const plainNight = ['오늘은 여기까지만 하고 눕자. 폰은 내가 맡아 둘게.', '지금은 눕는 게 먼저야. 더 안 해도 되는 시간이야.', '이불 쪽으로 가자. 나도 조용히 있을게.'];
  const bedLines = history => duty.test(mine(history, 8).map(m => m.text).join(' ')) ? nightClosers : plainNight;
  const inBedLines=['그대로 잠깐 눈만 감고 있자.', '오늘은 이만. 나도 조용히 있을게.', '나머지는 내일 생각해도 돼.'];
  function alreadyInBed(raw,history){
    const last=[raw,...mine(history,3).reverse().map(m=>m.text)].find(t=>/누워|누웠|이불\s*속|침대\s*위|일어났|일어나서|일어날|나왔/.test(t));
    return !!last&&/누워|누웠|이불\s*속|침대\s*위/.test(last)&&!/아직\s*안|못\s*누|누워\s*(?:싶|있지\s*않)|누웠다(?:가|는데)\s*일어|일어나서|나왔/.test(last);
  }
  const hollowText = /^(?:(?:응+|으응|어어+|엉|음+|아+|아하|오케이|접수|응응)[.,!~…\s]*)?(?:그랬구나+|그렇구나+|그랬어|그렇지|계속\s*해|계속\s*말해\s*봐|이어서\s*해\s*줘?|따라가고\s*있어|듣고\s*있어+|듣는\s*중|읽고\s*있어|거기까지\s*읽었어|천천히\s*듣고\s*있어|나\s*여기서\s*듣고\s*있어|조용히\s*듣고\s*있어|알겠어|그\s*얘기(?:구나)?|그래서|옆자리\s*비었음|나\s*잎\s*쫑긋하고\s*듣는\s*중|그건\s*기록해\s*둘게|아,\s*그\s*대목|읽듯이\s*듣고\s*있어|서두르지\s*않아도\s*돼|계속\s*해도\s*돼)?[.,!?~…\s]*(?:(?:그랬구나|계속\s*말해\s*봐|나\s*여기서\s*듣고\s*있어|이어서\s*해\s*줘|옆자리\s*비었음|서두르지\s*않아도\s*돼)[.!~…\s]*)?$/;
  function hollow(id, reply) {
    const t = String(reply?.text || '').trim(), act = reply?.beat?.act;
    if (!t || /[?？]\s*$/.test(t) && !/그래서\?$/.test(t)) return false;
    if (act === 'listen' || act === 'ack') return true;
    if (W.KkulConversation?.hollow?.(id, t)) return true;
    return t.length <= 22 && hollowText.test(t);
  }
  // ---- a short reaction to the point of a line, never the line said back --------------------------------
  // A line like a plain "X 먹고 있어" is answered with at most its key noun and a reaction in the resident's own
  // voice. The sentence itself is not repeated and no ending is glued onto it. Where no noun can be found with
  // confidence, the reaction carries no noun at all.
  const cleanLine = raw => String(raw || '').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}️]/gu, ' ').replace(/[ㅋㅎㅠㅜ~!.…,]+/g, ' ').replace(/[?？]/g, '').replace(/\s+/g, ' ').trim();
  const stopWord = /^(?:오늘|어제|그저께|내일|모레|아까|방금|지금|요즘|이번|다음|주말|아침|점심|저녁|밤|새벽|오전|오후|낮|며칠|이따|나중|처음|한참|하루|종일|또|다시|벌써|이미|아직|먼저|일단|계속|같이|혼자|함께|그리고|근데|그런데|그래서|그냥|진짜|정말|너무|완전|아주|되게|엄청|좀|막|약간|사실|이제|다|모두|전부|거의|꽤|많이|조금|잘|못|안|더|덜|제일|가장|생각보다|생각|나|난|내|내가|너|네|네가|우리|것|거|게|건|때|중|수|데|곳|줄|정도|느낌|기분|듯|이유|뭐|뭘|무슨|어떤|그|이|저|그거|이거|저거|여기|거기|저기|아|응|어|음|오|와|헐|아니|맞아|대박|그래도|하지만|고민|걱정|얘기|이야기|갑자기|자꾸|가끔|슬슬|빨리|천천히|일찍|늦게|요새|금방|바로|항상|맨날|매일|때문|마음|사람|누|누구|누가|누군가|어디|언제|왜|어떻게|무엇|뭔가|무언가|아무|아무도|아무거나|다들|서로|자기|자신|뻔)$/;
  // Nouns that end like a particle and stay whole.
  const wholeNoun = /(?:고양이|강아지|아이|놀이|나이|사이|호랑이|오이|파이|젤리|아기|오리|기러기|가위|거미|나비|바지|치마|구두|안경|커피|라디오|우유|아이스|볶이|지렁이|도우미|길이|높이|깊이|넓이|너구리|다람쥐|송아지|망아지)$/;
  // A particle is cut off only where the sound rule allows it ("책이", "포도를"), so "산 책이" gives "책".
  function splitParticle(w) {
    const m = w.match(/^(.+?)(을|를|이|가|도|만|랑|이랑|과|와)$/);
    if (!m || wholeNoun.test(w)) return '';
    const [, stem, p] = m, last = stem.at(-1);
    if (stem.length < 2 && /^(?:도|만|랑|이랑|과|와)$/.test(p)) return '';
    if (/^(?:이|을|과|이랑)$/.test(p) && !hasFinal(last)) return '';
    if (/^(?:가|를|와|랑)$/.test(p) && hasFinal(last)) return '';
    return stem;
  }
  const objectParticle = {test: w => !!splitParticle(w), match: w => { const st = splitParticle(w); return st ? [w, st] : null; }};
  const nounLike = (w, min = 2) => w.length >= min && w.length <= 8 && /^[가-힣A-Za-z0-9]+$/.test(w) && !stopWord.test(w);
  const nounEnd = /(?:냉장고|창고|차고|금고|광고|영어|연어|상어|단어|언어|[가-힣]국어|[가-힣]본어|바다|라면|냉면|짜장면|밀면|동네|꽃게|노래|고래|빨래|미래)$/;
  // Tokens that are clearly the predicate. Only strong endings count; a noun that merely ends like one is rare.
  function verbish(w) {
    if (nounEnd.test(w)) return false;
    // any past or future form: a syllable closing with ㅆ ("깼어", "먹었어", "구웠는데") sits near the end
    return [...w.slice(-4)].some(ch => ch >= '가' && ch <= '힣' && finalOf(ch) === 20 && ch !== '있') ||
      /^(?:있|없|같|싶|중)[가-힣]{0,2}$|(?:있|없|같|싶)[어아은는을다네지고]/.test(w) ||
      /(?:[가-힣]던$)|(?:하(?:는|고|러|면|자|다|네|지|고서)|할(?:까|래|게|거|지)|해(?:서|야|도)?)$/.test(w) ||
      /(?:[아어여와워가나라해]서|니까|으니|지만|으면|려고|으려|는데|은데|[가-힣]까|[가-힣]면|[가-힣]고|[가-힣]며|[가-힣]는|[가-힣]은|을래|[갈할올볼쉴잘살줄먹]래|을게|[갈할올볼쉴잘살줄]게|[가-힣]요|[가-힣]죠|[가-힣]구나|[가-힣]군)$/.test(w) ||
      (w.length >= 2 && /[어아여워봐줘]$/.test(w)) || (w.length >= 2 && /[다지니냐]$/.test(w)) ||
      // a verb stem joined to the next verb ("시켜 먹고", "챙겨 갔어") and a verb turned into a noun ("출근하기")
      (w.length >= 2 && /[켜겨펴혀쳐져셔벼녀려]$/.test(w)) || /하기(?:가|는|도|를|엔)?$/.test(w);
  }
  // Bound nouns and light words that follow a verb form: the word in front of them is not a noun.
  const boundNoun = /^(?:(?:것|거|걸|듯|줄|적|수|리|채|척)(?:은|는|이|도|을|만|까지)?|뻔[가-힣]*|텐데|만큼|뿐)$/;
  // Verb forms and noun forms that end the way a modifier does; a candidate that ends so is left out.
  const modifierEnd = /(?:던|는)$|^(?:들어온|나온|치일|들어갈|나갈|먹을|있는|없는|같은|날|올|갈|할|볼)$/;
  // General nouns that a word in front only describes, and adverbs that are never the thing.
  const looseNoun = /^(?:사람|사람들|것|거|게|건|곳|때|데|줄|느낌|기분|정도|이유|마음|애|애들|분)$/;
  const advWord = /^(?:몰래|너무|열심히|가끔|자주|살짝|슬쩍|괜히|혼자|같이|함께|직접|따로|미리|갑자기|제대로|확실히|대충|[가-힣]*(?:있게|없게|럽게|롭게|하게)|[가-힣]+히)$/;
  // The last noun phrase before the predicate: "냉동 포도 먹고 있어" -> "냉동 포도", "오늘 새 운동화도 샀어" -> "새 운동화".
  function keyNoun(raw) {
    const toks = cleanLine(raw).split(' ').filter(Boolean);
    // The topic comes first in a spoken line, so the clauses are read in order; each ends at its predicate.
    const ends = toks.map((t, i) => verbish(t) ? i : -1).filter(i => i >= 0);
    if (!ends.length || ends.at(-1) !== toks.length - 1) ends.push(toks.length - 1);
    let at = -1, noun = '', from = 0, gap = false;
    for (const e of ends) {
      for (let i = e - 1; i >= from && at < 0; i--) {
        const tok = toks[i], m = objectParticle.match(tok), stem = m ? m[1] : tok;
        // a word in front of a bound noun ("들어온 것", "날 뻔", "먹을 수") is a modifier, not the thing itself
        if (boundNoun.test(toks[i + 1] || '')) break;
        // a lone syllable in front of an auxiliary verb is a verb stem ("사 왔는데"), not a thing
        if (!m && tok.length === 1 && /^(?:왔|갔|봤|놨|뒀|버렸|보|오|가|주|줬|놓|두|와|먹|입|신|써|해|있|없|않|싶|계)/.test(toks[i + 1] || '')) continue;
        if (stopWord.test(stem) || stopWord.test(tok) || /(?:에서|에게|한테|으로|부터|까지|보다|처럼|에|로)$/.test(tok)) {
          // a general noun ("사람", "것") in between means the word before it only describes it ("낯선 사람")
          if (looseNoun.test(stem) || looseNoun.test(tok)) gap = true;
          continue;
        }
        if (advWord.test(tok)) continue;
        if (gap) break;
        // a stem that ends like a verb may still be a noun when a noun-only particle follows it ("강아지랑")
        const nounOnly = m && /^(?:랑|이랑|과|와|을|를)$/.test(tok.slice(stem.length)) && stem.length >= 2 && !/[았었였했갔왔봤샀]/.test(stem);
        if (m && nounLike(stem, 1) && (!verbish(stem) || nounOnly) && !modifierEnd.test(stem)) {noun = stem; at = i;}
        // a bare noun stands right before its predicate; a one-syllable one must touch it; a token with a particle is never taken whole
        else if (!m && !verbish(tok) && !modifierEnd.test(tok) && nounLike(tok, tok.length === 1 ? 1 : 2) && (i === e - 1 || tok.length > 1) && verbish(toks[e])) {noun = tok; at = i;}
        else break;
      }
      if (at >= 0) break;
      from = e + 1;
    }
    if (at < 0) return '';
    // "이 쑤시개": a lone "이", "그" or "저" in front may be the first syllable of one word, so no noun is taken
    if (/^(?:이|그|저)$/.test(toks[at - 1] || '')) return '';
    // one plain modifier in front stays with it ("냉동 포도", "새 운동화"); anything else is left out
    const prev = toks[at - 1];
    // a modifier that ends like a verb form ("키우던", "먹은", "할") is left out
    if (prev && !stopWord.test(prev) && !advWord.test(prev) && !verbish(prev) && !objectParticle.test(prev) && /^[가-힣]{1,4}$/.test(prev) && !/[에서로]$/.test(prev) && ![4, 8].includes(finalOf(prev.at(-1))) && (prev + noun).length <= 8) return prev + ' ' + noun;
    return noun;
  }
  const badNews = /꽝|낙첨|아무도\s*(?:몰라|안\s*알)|몰라\s*줘|몰라주|알아주지|시들|시든|말라\s*죽|비뚤|미끄러|삐끗|엎질|빠뜨|떨어뜨|흘렸|부서|이상(?:해|했|하다|한데)|깨물|부었|쓰라|따가|쑤셔|결려|저려|가려워|화상|물렸|쏘였|마음에\s*안|맘에\s*안|안\s*들|안\s*맞|안\s*어울|별로|재미없|재미\s*없|지루|실망|아쉬|안\s*좋|(?<!기\s*(?:너무|진짜|정말|좀|엄청|완전)?\s*)싫|최악|후회|구려|맛없|불편|무서|까졌|까져|긁혔|긁혀|베였|데였|삐었|멍들|부딪혀|넘어져|다쳐|떨어져|깨져|망했|망쳤|망치|깨졌|깼|쏟|엎었|잃어버|놓쳤|늦었|지각|고장|망가|찢어|다쳤|넘어졌|부딪|아프|아파|피곤|힘들|속상|짜증|우울|슬프|실수|혼났|싸웠|다\s*탔|타버|태웠|눅눅|실패|떨어졌|못\s*(?:봤|했|잤|먹|갔)|틀렸|탈났|체했|아쉽|서운|귀찮|밀렸|젖었|눌어붙|꺼졌|꺼져|멈췄|먹통|튕겼|날아갔|터졌|사라졌|없어졌|안\s*(?:돼|켜|열려)/;
  // Lines that are never answered by this layer: grief, illness, loss, self-harm, medicine, alcohol, passwords, numbers.
  // The existing path (care, risk, the model) answers them.
  const heavyBase = /죽|사망|돌아가|세상을?\s*(?:떠|등)|떠나(?:셨|갔|보냈)|장례|추모|이별|헤어|이혼|해고|잘렸|잘리|퇴사|파산|빚|교통사고|사고가|사고\s*(?:났|당)|병원|입원|수술|응급|진단|암(?:\s|이|에|$)|유산|우울|공황|불안|자해|자살|극단|약(?:을|은|이|\s*먹|\s*처방)|처방|복용|술(?:을|은|이|\s*(?:먹|마|취)|$)|맥주|소주|와인|취했|눈물|울었|울고|울음|울적|외로|무기력|그만\s*살|살기\s*(?:싫|힘|지쳐)|살고\s*싶지|사라지고\s*싶|없어지고\s*싶|끝내고\s*싶|포기하고\s*싶|(?<![어아해여워와봐줘써져쳐려겨펴켜타]\s?)보고\s*싶|그리워|그립|건강|검진|검사|진료|치료|증상|아프|아파|통증|두통|열이|감기|독감|토했|구토|어지러|숨이?\s*(?:안|막|가빠|차)|숨쉬기|메스꺼|울렁|욱신|결려|쑤셔|혈압|혈당|다이어트|굶(?!는\s*(?:사람|아이|고양이|강아지|이웃|친구))|폭식|체중|몸무게|불면|수면제|진통제|영양제(?=[^.!?]*(?:많이|한꺼번에|한\s*통|한\s*봉|한\s*줌|다\s*먹|전부|잔뜩|왕창|과다|\d+\s*알))|멜라토닌|졸피뎀|항우울|담배|흡연|마약|도박|임신|불(?:이)?\s*났|화재|지진|홍수|침수|정전|비밀번호|패스워드|주민|계좌|카드\s*번호|\d{3,}|[a-zA-Z0-9._-]+@/;
  // More body, medicine, drink and tobacco words: a nosebleed, a pulled tooth, short breath, pills in any amount, a shot.
  // The fallback never cheers, nods or says these back. Emergencies and crisis lines belong to the shared safety stage.
  const tender = /코피|(?<![가-힣])피\s*(?:가\s*)?(?:나|났|난다|많)|(?<![가-힣])이(?:를|가)?\s*(?:뽑|빼|빠졌|흔들)|사랑니|발치|임플란트|치과|한의원|의사(?!소통)|숨이?\s*(?:을\s*)?(?:잘\s*)?(?:안|못|막|가빠|차|쉬)|쉬어지|호흡|쓰러(?:졌|져|지[셨신]|질|진)|기절|어질|생리통|월경통|코가\s*막|코막힘|몸살|오한|뻐근|지끈|상처|멍(?!청|하|때|멍)|부어|부었|붓기|두드러기|알레르기|가려워|가렵|기침|콧물|재채기|배탈|설사|변비|체했|속이\s*(?:안|쓰|메)|목이\s*(?:아|따|칼)|접종|주사(?!위)|링거|(?<![가-힣])약(?![속간점])|알약|캡슐|연고|항생제|해열|진통|소화제|막걸리|위스키|칵테일|사케|양주|음주|소맥|흡연|전자담배|니코틴/;
  // A game character that dies and a figure of speech ("졸려 죽을 것 같아") are no grief or crisis: they are read without that word.
  // "죽고 싶", self-harm and the like are untouched, and the shared safety stage reads the line before any of this.
  const figDeath = /(?:캐릭터?|게임|아바타|던전|스테이지)(?:에서|속에서|이|가|도|은|는)?\s*(?:(?:또|계속|방금|다시|벌써|금방|바로|막|한\s*번|두\s*번)\s*)*죽(?:었|음|네|다|는|여|어(?![야버서]))[가-힣]*|(?:졸려|졸리|졸려서|피곤해|피곤해서|배고파|배고파서|더워|더워서|추워|추워서|웃겨|웃겨서|귀여워|귀여워서|심심해|심심해서|지루해|지루해서|창피해|창피해서|부끄러워|부끄러워서)\s*죽(?:겠|을\s*것\s*같|을\s*거\s*같|을\s*듯)[가-힣]*/;
  const figure = t => figDeath.test(t) && !/싶|버릴|버리|버려|자살|자해|극단|그만\s*살|없어지|사라지/.test(t);
  const heavy = {test: t => {const x = figure(t) ? String(t).replace(new RegExp(figDeath.source, 'g'), ' ') : String(t); return heavyBase.test(x) || tender.test(x);}};
  // Lines of danger, injury, theft, bullying, a breakup or thanks. Their meaning is not a plain piece of news, so this layer
  // never reads a noun out of them: a short care reaction without any part of the line, or the existing path.
  const careKinds = [
    ['threat', /따라(?:와|왔|오|온|다녀|다니|붙|갔)|쫓아(?:와|오|다니)|미행|스토킹|스토커|몰래\s*(?:[가-힣]+\s*)?(?:찍|지켜|따라|들어|촬영)|누가\s*(?:(?:자꾸|계속|나를|날|우릴|나만)\s*)*(?:쳐다|지켜|따라|찍|감시)|(?:집|방|문|현관|창문|창밖|밖|앞)[^.!?]{0,6}누가\s*(?:들어|서\s*있|숨|기다리고\s*있|따라)|누가\s*들어온|침입|협박|위협|감시\s*당|누군가\s*(?:나를|날|우리|따라|지켜)/],
    ['theft', /도둑|도난|훔쳐|훔쳤|훔친|소매치기|날치기|털렸|빼앗|뺏겼|뺏기|보이스\s*피싱|사기\s*(?:당|쳤|맞)/],
    ['bully', /왕따|따돌|괴롭(?:히|힘|혀|다)|학폭|학교\s*폭력|폭행|폭력|때렸|때려서|얻어맞|(?:한테|에게)\s*(?:[가-힣]+\s*)?(?:맞았|맞고|맞아)|놀림\s*(?:받|당)|무시\s*당|(?:괴롭힘|협박|성희롱|추행)\s*당/],
    ['near', /(?:사고|차|치일|치여|부딪|넘어질|넘어지|떨어질|떨어지|빠질|빠지|다칠|죽을|위험|칼|불|계단|길|자전거|오토바이|추락|미끄러질|미끄러지|넘어)[^.!?]{0,12}뻔\s*(?:했|하)|뻔\s*(?:했|하)[^.!?]{0,8}(?:사고|위험|차에|큰일)/],
    ['hurt', /코피|(?<![가-힣])이(?:를|가)?\s*(?:뽑|빼|빠졌)|사랑니|발치|쓰러졌|쓰러져|찧|물렸|쏘였|쓸렸|접질|염좌|타박상|베였|베었|베인|데였|데었|삐었|삐끗|까졌|까져|긁혔|찔렸|부러졌|부러진|골절|화상|피가\s*(?:나|났|많)|피\s*났|다쳤|다쳐|넘어졌|부딪혔|부딪혀|멍들|멍이/],
    ['loss', /(?:남친|여친|남자\s*친구|여자\s*친구|애인|연인|썸|그\s*사람|그이|남편|아내|와이프)[^.!?]{0,8}(?:헤어|이별|차였|차이)|(?:헤어지자고|이별\s*(?:했|통보)|차였어|차였다)/],
    // A gas, burnt or smoke smell now, a fire called out as a whole word, and a stove or lock left on. A word that only contains
    // "불이야", candle or incense smoke, a burnt thing that is being eaten and a modifier ("탄 냄새 나는 빵") are left out in
    // careKind below; a real emergency belongs to the shared safety stage.
    ['gas', /가스\s*(?:가\s*|를\s*)?(?:새|샌|샐|누출|누설)|가스\s*냄새|(?:가스|보일러|난로|히터|콘센트|전기\s*장판|멀티탭)[^.!?]{0,8}(?:이상한|이상해|이상하다)?\s*(?:냄새|내가|연기|소리)\s*(?:가\s*)?(?:나|난다|심해|올라|풍겨)|(?:가스|탄|타는|눌은|눌어붙는)\s*(?:냄새|내)\s*(?:가\s*)?(?:나|난다|심해|새|샌다|올라|풍겨)|탄내|연기가?\s*(?:나$|난다$|나\s*[.!~]*$|자욱|가득|나는\s*것|나고|나서|나요|올라)|(?<![가-힣])불이야(?![가-힣])|(?<![가-힣])불이?\s*(?:났|붙었)(?!게)|(?:가스|불|인덕션|히터|전기|밥솥|보일러|다리미|문)[^.!?]{0,8}(?:안\s*(?:끄|껐|잠그|잠갔)|켜\s*(?:둔|놓|둔\s*채)|열어\s*(?:둔|놓)|두고\s*나)|안\s*(?:끄|껐|잠그|잠갔)(?:고|은\s*채|어서)\s*(?:나왔|나갔|왔|출근|나온)/],
    // not eating for days, purging: a short care line, never a comment on dieting
    ['body', /굶(?:고|었|어|은|다)|굶는(?!\s*(?:사람|아이|고양이|강아지|이웃|친구))|(?:이틀|사흘|나흘|며칠|하루\s*종일|[2-9]일)\s*(?:째|동안)?\s*(?:안|못)\s*먹|폭식|토했|구토|먹고\s*토/],
    ['close', /뻔\s*(?:했|하)/],
    // thanks, and a congratulation said to the resident (a wish on its birthday)
    ['thanks', /고마워|고맙|감사|덕분|땡큐|축하(?:해|해요|드려요|드립니다|합니다)/],
    // a milestone of the player or of someone near, said plainly (not asked about, not turned bad)
    ['cheer', /낳았|태어났|결혼|약혼|승진|졸업|입학|취업|합격/]
  ];
  // a hurt that is already over or small ("괜찮아", "금방 나았어") is not mourned, and a near miss told as over only gets a breath
  const reassured = /괜찮|별일\s*아니|멀쩡|금방\s*나|나았|안\s*아파|안\s*다쳤|다치지\s*않|무사|다행/;
  const careKind = line => {
    const kind = careKinds.find(([, re]) => re.test(String(line || '')))?.[0] || '';
    if (reassured.test(String(line || '')) && ['hurt', 'near'].includes(kind)) return kind === 'near' ? 'close' : '';
    // a smell or smoke told as something pleasant, or smoke of a meal being grilled, is not an alarm
    if (kind === 'gas' && (/향초|양초|캔들|초\s*(?:를\s*)?켜|디퓨저|인센스|향로|모기향|향\s*(?:을\s*)?(?:피|켜)|담배|연기\s*연습|(?:냄새|내)\s*(?:가\s*)?나는\s+(?!것|듯|거|게|걸|건|데)[가-힣]|먹었|먹고|먹는|먹어|먹을|게임|영화|드라마/.test(line) || /좋|맛있|고소|구수|향긋|향기|그립|추억|모닥불|캠핑|분위기/.test(line) || /(?:고기|삼겹|구워|굽|바베큐|바비큐|라면|끓)/.test(line) && !/탄|타는|눌|가스/.test(line))) return '';
    if (kind === 'cheer' && (badNews.test(line) || negated.test(line) || turnedBad(line) || /[?？]|안\s*(?:해|할|하|했)|싫|못|고민|걱정|스트레스/.test(line))) return '';
    return kind;
  };
  // "별로 안 좋았어", "좋았던 적이 없어", "재밌지는 않았어": never met with "좋았구나. 뭐가 제일 좋았어?"
  const goodDenied = /(?<![가-힣])(?:안|못)\s*(?:재밌었|재미있었|좋았|쉬웠|괜찮았|맛있었|즐거웠)|(?:재밌|재미있|좋|쉽|괜찮|맛있|즐겁)(?:지|진)(?:가|는|도)?\s*(?:않|못)|(?:좋았던|재밌었던|즐거웠던|괜찮았던|맛있었던)\s*(?:적|날|기억|일|때)(?:이|은|도|가)?\s*(?:한\s*번도\s*)?(?:없|별로)/;
  // also a glad word denied ("하나도 안 즐거워", "기쁘지가 않네") and a good thing that did not come ("칭찬 못 받았어", "합격 못 했어")
  const negated = /(?:안|못|별로|하나도|전혀|그다지)\s*[가-힣]{0,3}(?:좋|잘|재|맛|예|이쁘|귀|신나|행복|만족|뿌듯|괜찮|성공|다행|즐거|즐겁|기쁘|기뻐|설레)|(?:좋|괜찮|재밌|맛있|예쁘|귀엽|신나|행복|만족|즐겁|기쁘|설레)[가-힣]{0,3}(?:지|진)(?:가|는|도)?\s*(?:않|못)|(?:칭찬|선물|용돈|편지|답장|쿠폰|(?<![가-힣])상)(?:을|를|도|은)?\s*(?:하나도\s*)?(?:못|안)\s*받|(?:합격|승진|졸업|입학|취업|성공|통과)(?:을|를|은|도)?\s*(?:못|안)\s*(?:했|해|함|됐|돼|됨|하)|(?:좋았던|행복했던|행복한|재밌었던|즐거웠던|괜찮았던|맛있었던)\s*(?:적|날|기억|일|때)(?:이|은|도|가)?\s*(?:한\s*번도\s*)?(?:없|별로)/;
  const neverGood = /(?:좋았던|행복했던|행복한|재밌었던|즐거웠던|괜찮았던)\s*(?:적|날|기억|때)(?:이|은|도|가)?\s*(?:한\s*번도\s*)?(?:없|별로)/;
  // a plain purchase is not news to cheer at ("샀" alone is left out on purpose)
  const goodNews = /잘\s*(?:봤|본|됐|했|한|나왔|풀렸|먹|맞|어울)|괜찮(?:게|았)|합격|(?<![가-힣])붙었|낳았|태어났|결혼|약혼|승진|졸업|입학|취업|성공|칭찬|선물|(?:상|용돈|편지|답장|꽃|쿠폰)(?:을|를)?\s*받았|맛있|맛났|좋았|재밌|재미있|신나|행복|예쁘|이쁘|귀엽|드디어|끝냈|끝났|완성|해냈|나았|풀렸|다행|득템|당첨|뿌듯|만족|기뻐|기쁘|이겼|통과/;
  // A line that turns ("상 받았는데 아무도 몰라줘") is good news only when the part after the turn is clearly good.
  const turnRe = /(?:는데|은데|인데|ㄴ데|지만|으나|근데|그런데|그렇지만|하지만)\s*/;
  // a result that went well, in the words people use for it; the last part of a turned sentence decides
  const wentWell = t => {
    const last = String(t || '').split(/(?:는데|은데|인데|ㄴ데|지만|근데|그런데)\s*/).filter(p => p.trim()).at(-1) || '';
    return /잘\s*(?:했|봤|쳤|풀렸|끝났|끝냈|마쳤|됐)|(?:하나도|한\s*개도)\s*안\s*틀|틀린\s*(?:게|거)\s*(?:없|하나도)|실수\s*(?:가|도)?\s*(?:없|하나도\s*없)|무사히|만점|백점|칭찬\s*(?:받|들었|해\s*주)|잘했다고|잘한다고/.test(last) && !/못|안\s*(?!틀)|않|아니|실패|망했|떨어/.test(last.replace(/잘했다고|잘한다고|안\s*틀/g, ''));
  };
  const turnedBad = t => {
    const parts = String(t || '').split(turnRe).filter(p => p.trim());
    return parts.length > 1 && !(goodNews.test(parts.at(-1)) && !negated.test(parts.at(-1)));
  };
  // a line that is sour, mixed or a complaint: never cheered at and never given a plain nod
  const sourLine = t => !/(?<!안\s*)괜찮|별일\s*아니|멀쩡|금방\s*나|나았|다행/.test(t) && (badNews.test(t) ||(turnedBad(t) && goodNews.test(t)) || (negated.test(t) && !goodNews.test(t)) || angerWord.test(t) || /심해[.!~\s]*$|너무\s*(?:아파|힘들)/.test(t));
  const angerWord = /화났|화나|화난|화가\s*나|열받|빡쳐|빡치|억울|분해|분하|짜증|(?:^|\s)아\s*진짜[!.~\s]*$|^(?:에휴|어휴|참나)[!.~\s]*$|혼자(?:야|네|라서|여서|인데|임)[!.~\s]*$|아무도\s*(?:[가-힣]+\s*){0,3}(?:안|못)\s*[가-힣]{0,2}(?:와|알|이해|도와|들어|믿|찾|반겨|챙겨)/;
  const reactions = {
    // per resident: [lines with a noun, lines without]; {n} is the key noun. No particle is ever attached to it.
    good: {
      mugi:[['{n}! 잘됐다.', '{n}? 오, 좋다.'], ['어, 잘못 본 줄 알았는데 진짜 잘됐네. 헤헤.', '헤헤, 좋은 일이네.']],
      bami:[['{n}… 좋겠다.', '{n}. 잘됐네.'], ['…다행이다.', '응, 잘됐다.']],
      nabi:[['{n}? 오, 좋네.', '{n}? 잘됐네.'], ['오, 좋네.', '나쁘지 않은데.']],
      dori:[['와, {n}! 잘됐다.', '{n}? 대박이다.'], ['와, 잘됐다.', '오, 좋은 일이다.']],
      tori:[['{n}? 오, 괜찮은데.', '{n}, 좋네.'], ['오, 괜찮은데.', '음, 잘됐다.']],
      nunu:[['{n}… 좋겠다.', '으응, {n}? 잘됐다.'], ['으응, 잘됐다.', '다행이다.']],
      bibi:[['{n}. 좋네.', '{n}? 잘됐네.'], ['좋네.', '잘됐네.']],
      dot:[['{n}. 잘됐다.', '{n}? 좋은 일이네.'], ['잘됐다.', '좋은 소식이네.']],
      podo:[['{n}, 잘됐다.', '{n}? 반가운 소식이네.'], ['아, 잘됐다.', '반가운 소식이네.']],
      sori:[['{n}… 잘됐다.', '응, {n}? 좋겠다.'], ['응… 잘됐다.', '다행이다.']],
      miyu:[['{n}? 잘됐네. 그건 좋은 일이야.', '{n}. 좋다, 그거.'], ['잘됐네. 좋은 일이야.', '좋다. 꼬리 끝이 말리네.']]
    ,
      jadu:[['{n}? 와, 잘됐다.', '{n}? 정말 좋은 일이다.'], ['와, 잘됐다.', '정말 좋은 일이다. 나도 기뻐.']]},
    bad: {
      mugi:[['{n}… 에고, 속상하겠다.', '{n}… 아쉽다.'], ['어, 이런. 별일 아닌 줄 알았네. 속상하겠다.', '에고, 그랬겠다.']],
      bami:[['…{n}. 속상하겠다.', '{n}… 아쉽다.'], ['…속상하겠다.', '…그랬겠다.']],
      nabi:[['{n}? 아, 속상하겠네.', '아, {n}. 아쉽다.'], ['아, 속상하겠네.', '그건 좀 그렇네.']],
      dori:[['{n}? 아이고, 속상하겠다.', '{n}? 에이, 아쉽다.'], ['에이… 속상하겠다.', '에이, 어떡해.']],
      tori:[['{n}… 속상하겠다.', '{n}? 그건 아쉽다.'], ['어이쿠, 속상하겠다.', '그건 아쉽다.']],
      nunu:[['{n}… 속상하겠다.', '으응, {n}. 아쉽다.'], ['으응, 속상하겠다.', '그랬겠다.']],
      bibi:[['{n}. 속상하겠네.', '{n}… 아쉽네.'], ['속상하겠네.', '그랬겠네.']],
      dot:[['{n}… 아쉽다.', '{n}. 속상하겠다.'], ['…속상하겠다.', '그랬겠다.']],
      podo:[['{n}, 속상하겠다.', '{n}… 아쉽다.'], ['저런, 속상하겠다.', '아, 그랬겠다.']],
      sori:[['응… {n}. 속상하겠다.', '{n}… 아쉽다.'], ['응… 속상하겠다.', '그랬겠다.']],
      miyu:[['{n}… 그건 속상하겠다.', '{n}? 아쉽게 됐네.'], ['그건 속상하겠다.', '아쉽게 됐네.']]
    ,
      jadu:[['{n}… 많이 속상하겠다.', '{n}? 그건 아쉽다.'], ['많이 속상하겠다.', '그건 아쉽다.']]},
    // plain news with a noun: a reaction, or a short question when one may be asked
    plain: {
      mugi:[['{n}? 오, 그렇구나.', '{n}? 응, 그랬구나.'], '{n}? 어떤 거야?'],
      bami:[['{n}… 응.', '응, {n}.'], '{n}… 어떤 건데?'],
      nabi:[['{n}? 오.', '{n}? 오, 그래?'], '{n}? 어떤 거임?'],
      dori:[['{n}? 오, 그렇구나!', '{n}! 오, 그래?'], '{n}? 어떤 건데?'],
      tori:[['{n}? 오, 그렇구나.', '{n}? 흠, 그래.'], '{n}? 어떤 거야?'],
      nunu:[['으응, {n}?', '{n}… 그렇구나.'], '{n}? 어떤 거야?'],
      bibi:[['{n}. 응.', '{n}? 그래.'], '{n}? 어떤 거?'],
      dot:[['{n}? 그렇구나.', '{n}. 응, 그렇구나.'], '{n}? 어떤 건지 궁금하다.'],
      podo:[['{n}? 아, 그렇구나.', '{n}? 오, 그렇구나.'], '{n}? 어떤 거야? 궁금하다.'],
      sori:[['{n}? 응…', '{n}. 응, 듣고 있어.'], '{n}? 어떤 건지 말해 줄래?'],
      miyu:[['{n}? 아, 그래.', '{n}. 그랬구나.'], '{n}? 어떤 건지 들려줘.']
    ,
      jadu:[['{n}? 아, 그렇구나.', '{n}? 응, 그랬구나.'], '{n}? 어떤 건지 얘기해 줄래?']},
    // a line that came with laughter
    light: {
      mugi:[['{n}? 헤헤, 기분 좋아 보이네.', '{n}? 나도 웃음 나온다.'], ['헤헤, 기분 좋아 보이네.', '듣는 나도 웃음 나온다.']],
      bami:[['{n}… 응.', '…{n}. 웃음소리가 좋네.'], ['…웃는 소리 좋다.', '…웃음소리가 좋네.']],
      nabi:[['{n}? 오, 신나 보이네.', '{n}? 오, 그래.'], ['오, 신나 보이네.', '오, 기분 좋아 보이네.']],
      dori:[['{n}? 와, 신나 보여!', '{n}? 나도 웃음이 나!'], ['와, 신나 보여!', '나도 웃음이 나!']],
      tori:[['{n}? 음, 기분 좋아 보이네.', '{n}. 웃을 만하네.'], ['오, 기분 좋아 보이네.', '음, 웃을 만하네.']],
      nunu:[['{n}… 웃음소리가 좋다아.', '으응, {n}? 웃음 나겠다.'], ['으응, 기분 좋아 보인다아.', '웃음소리가 좋다아.']],
      bibi:[['{n}. 좋아 보이네.', '{n}? 웃을 만하네.'], ['좋아 보이네.', '웃을 만하네.']],
      dot:[['{n}? 그 얘기에 장면이 하나 떠올랐어.', '{n}. 웃을 만한 일이었겠다.'], ['웃을 만한 얘기네.', '그 얘기, 장면이 눈에 그려진다.']],
      podo:[['{n}? 아, 기분 좋아 보이네.', '{n}? 아, 웃음이 나겠네.'], ['아, 기분 좋아 보이네.', '아, 웃음이 나겠네.']],
      sori:[['{n}… 웃음소리 좋다.', '응, {n}? 웃음소리 좋다.'], ['응… 기분 좋아 보인다.', '응… 웃음소리 좋다.']],
      miyu:[['{n}? 웃는 소리 듣기 좋다.', '{n}? 꼬리 끝이 조금 올라갔어.'], ['웃는 소리 듣기 좋다.', '꼬리 끝이 조금 올라갔어.']]
    ,
      jadu:[['{n}? 후훗, 즐거워 보여.', '{n}? 나까지 웃음이 나.'], ['후훗, 즐거워 보여.', '나까지 웃음이 나.']]},
    // trouble told with a laugh: the trouble is heard first, then the laugh
    wry: {
      mugi:[['{n}? 에고, 웃기기도 하겠다.', '{n}… 속상한데 웃음도 나지.'], ['에고, 웃기기도 하겠다.', '속상한데 웃음도 나지.']],
      bami:[['…{n}. 웃음이 나긴 하겠다.', '{n}… 그래도 웃었네.'], ['…웃음이 나긴 하겠다.', '…그래도 웃었네.']],
      nabi:[['{n}? 아, 웃기긴 하네.', '{n}? 웃기면서 아깝네.'], ['아, 웃기긴 하네.', '웃기면서 아깝네.']],
      dori:[['{n}? 아이고, 웃기긴 하다.', '{n}? 에이, 웃음 나겠다.'], ['아이고, 웃기긴 하다.', '에이, 웃음 나겠다.']],
      tori:[['{n}? 음, 웃기긴 하겠다.', '{n}. 어이없어서 웃음 나겠네.'], ['음, 웃기긴 하겠다.', '어이없어서 웃음 나겠네.']],
      nunu:[['{n}… 웃음이 나겠다아.', '으응, {n}? 그래도 웃었네.'], ['으응, 웃음이 나겠다아.', '그래도 웃었네.']],
      bibi:[['{n}. 웃기긴 하네.', '{n}? 웃을 만도 하네.'], ['웃기긴 하네.', '웃을 만도 하네.']],
      dot:[['{n}… 웃음이 나긴 하겠다.', '{n}. 그래도 웃었네.'], ['…웃음이 나긴 하겠다.', '그래도 웃었네.']],
      podo:[['{n}? 저런, 웃기긴 하겠다.', '{n}? 아, 웃음이 나겠네.'], ['저런, 웃기긴 하겠다.', '아, 웃음이 나겠네.']],
      sori:[['{n}… 웃음이 나겠다.', '응, {n}? 그래도 웃었네.'], ['응… 웃음이 나겠다.', '응… 그래도 웃었네.']],
      miyu:[['{n}? 속상했겠다. 그래도 웃었네.', '{n}… 아깝긴 한데 웃음은 나겠다.'], ['속상했겠다. 그래도 웃었네.', '아깝긴 한데 웃음은 나겠다.']]
    ,
      jadu:[['{n}? 아깝다. 그래도 웃음은 나네.', '{n}… 속상하면서도 웃기겠다.'], ['아깝다. 그래도 웃음은 나네.', '속상하면서도 웃기겠다.']]},
    // a wish ("~하고 싶다"): said as a wish heard, with no part of the line repeated
    wish: {mugi:'오, 하고 싶은 게 있구나.', bami:'…그렇구나. 좋은 마음이네.', nabi:'오, 하고 싶은 거 생겼네.', dori:'오, 하고 싶은 게 있구나.', tori:'음, 마음이 가는 게 있구나.', nunu:'으응, 하고 싶은 게 있구나.', bibi:'그렇구나. 하고 싶은 게 있네.', dot:'마음 가는 데가 있구나.', podo:'아, 해 보고 싶은 게 있구나.', sori:'응… 하고 싶은 게 있구나.', miyu:'하고 싶은 게 생겼구나. 그거 좋다.', jadu:'하고 싶은 게 생겼구나. 듣기만 해도 좋다.'},
    // missing someone: a feeling heard, nothing of the line repeated
    miss: {mugi:'아이고, 많이 보고 싶겠다.', bami:'…보고 싶겠다.', nabi:'아, 그건 보고 싶겠네.', dori:'아이고, 많이 보고 싶겠다.', tori:'음, 보고 싶을 만하네.', nunu:'으응, 많이 보고 싶겠다아.', bibi:'보고 싶겠네.', dot:'아… 보고 싶겠다.', podo:'저런, 많이 보고 싶겠다.', sori:'응… 보고 싶겠다.', miyu:'그래, 많이 보고 싶겠다.', jadu:'많이 보고 싶겠다. 그 마음 알 것 같아.'},
    // a milestone of the player or of someone near: congratulated without repeating any of the line
    cheer: {mugi:'오, 축하할 일이네. 좋은 소식이다.', bami:'…축하할 일이네. 좋다.', nabi:'오, 축하할 일이네.', dori:'와, 축하할 일이다!', tori:'오, 축하할 일이네.', nunu:'으응, 축하할 일이다아.', bibi:'축하할 일이네.', dot:'좋은 소식이네. 축하해.', podo:'아, 축하할 일이네.', sori:'응… 축하할 일이다.', miyu:'축하할 일이네. 정말 잘됐다.', jadu:'와, 축하해. 정말 기쁜 소식이다.'},
    // something happened to the player and no noun could be picked out
    news: {mugi:'오, 그랬어?', bami:'…오.', nabi:'오, 그래?', dori:'오, 그랬어?', tori:'오, 그랬어?', nunu:'으응, 그랬어?', bibi:'오.', dot:'아, 그랬구나.', podo:'오, 그랬어?', sori:'응… 그랬어?', miyu:'그래? 그런 일이 있었구나.', jadu:'아, 그런 일이 있었구나.'},
    // care lines: no part of the line is repeated and no cheerful mark is added
    care: {
      threat:{mugi:'아이고, 그건 무섭다. 지금 안전한 곳이야?', bami:'…그건 무섭다. 지금 안전한 데야?', nabi:'그건 좀 무서운데. 지금 안전한 데 있어?', dori:'헉, 그건 무섭다. 지금 안전한 데 있어?', tori:'음, 그건 무섭겠다. 지금 안전해?', nunu:'무섭겠다. 지금 안전한 곳이야?', bibi:'무섭네. 지금 안전해?', dot:'그건 무섭겠다. 지금은 안전해?', podo:'저런, 많이 놀랐겠다. 지금 안전한 곳에 있어?', sori:'응… 무섭겠다. 지금 안전한 데 있어?', miyu:'그건 무서웠겠다. 지금 안전한 곳에 있어?', jadu:'그건 정말 무서웠겠다. 지금 안전한 곳에 있어?'},
      near:{mugi:'헉, 놀랐겠다. 다친 데는 없어?', bami:'…놀랐겠다. 다친 덴 없어?', nabi:'앗, 놀랐겠네. 다친 데는 없어?', dori:'헉, 놀랐겠다. 다친 데는 없어?', tori:'어이쿠, 놀랐겠다. 다친 데는 없지?', nunu:'놀랐겠다. 다친 데는 없어?', bibi:'놀랐겠네. 안 다쳤어?', dot:'아… 놀랐겠다. 다친 데는 없어?', podo:'저런, 많이 놀랐겠다. 다친 데는 없어?', sori:'응… 놀랐겠다. 안 다쳤어?', miyu:'많이 놀랐겠다. 어디 다친 데는 없어?', jadu:'많이 놀랐겠다. 다친 데는 없어?'},
      hurt:{mugi:'아이고, 많이 아프겠다. 괜찮아?', bami:'…아. 많이 아프겠다. 괜찮아?', nabi:'앗, 아프겠다. 괜찮아?', dori:'아이고, 아프겠다. 괜찮아?', tori:'어이쿠, 아프겠다. 괜찮아?', nunu:'아프겠다. 괜찮아?', bibi:'아. 아프겠네. 괜찮아?', dot:'아… 아프겠다. 괜찮아?', podo:'저런, 아프겠다. 괜찮아?', sori:'아… 아프겠다. 괜찮아?', miyu:'많이 아프겠다. 지금은 괜찮아?', jadu:'아프겠다. 지금은 좀 괜찮아?'},
      theft:{mugi:'아이고, 속상하고 놀랐겠다. 괜찮아?', bami:'…속상하고 놀랐겠다. 괜찮아?', nabi:'아, 그건 속상하겠네. 몸은 괜찮아?', dori:'헉, 속상하고 놀랐겠다. 괜찮아?', tori:'음, 놀라고 속상하겠다. 괜찮아?', nunu:'속상하고 놀랐겠다. 괜찮아?', bibi:'속상하겠네. 괜찮아?', dot:'아… 속상하고 놀랐겠다. 괜찮아?', podo:'저런, 놀라고 속상했겠다. 괜찮아?', sori:'응… 속상하고 놀랐겠다. 괜찮아?', miyu:'놀라고 속상했겠다. 몸은 괜찮아?', jadu:'놀라고 속상했겠다. 너는 괜찮아?'},
      bully:{mugi:'그건 많이 힘들겠다. 말해 줘서 고마워.', bami:'…많이 힘들었겠다. 말해 줘서 고마워.', nabi:'그건 진짜 힘들겠다. 말해 줘서 고마워.', dori:'그건 정말 힘들겠다. 말해 줘서 고마워.', tori:'음, 그건 많이 힘들겠다. 말해 줘서 고마워.', nunu:'많이 힘들겠다. 말해 줘서 고마워.', bibi:'힘들겠네. 말해 줘서 고마워.', dot:'아… 많이 힘들겠다. 말해 줘서 고마워.', podo:'저런, 많이 힘들겠다. 말해 줘서 고마워.', sori:'응… 많이 힘들겠다. 말해 줘서 고마워.', miyu:'그건 많이 힘들었겠다. 말해 줘서 고마워.', jadu:'그건 정말 힘들었겠다. 말해 줘서 고마워.'},
      loss:{mugi:'아이고, 마음이 많이 아프겠다. 말해 줘서 고마워.', bami:'…마음이 많이 아프겠다. 말해 줘서 고마워.', nabi:'아, 마음이 많이 아프겠네. 말해 줘서 고마워.', dori:'아이고, 마음이 많이 아프겠다. 말해 줘서 고마워.', tori:'음, 마음이 많이 아프겠다. 말해 줘서 고마워.', nunu:'마음이 많이 아프겠다. 말해 줘서 고마워.', bibi:'마음 아프겠네. 말해 줘서 고마워.', dot:'아… 마음이 많이 아프겠다. 말해 줘서 고마워.', podo:'저런, 마음이 많이 아프겠다. 말해 줘서 고마워.', sori:'응… 마음이 많이 아프겠다. 말해 줘서 고마워.', miyu:'마음이 많이 아프겠다. 말해 줘서 고마워.', jadu:'마음이 많이 아프겠다. 얘기해 줘서 고마워.'},
      gas:{mugi:'앗, 얼른 확인해 봐. 괜찮은지 알려 줘.', bami:'…얼른 확인해 봐. 괜찮은지 알려 줘.', nabi:'어, 그건 얼른 확인해 봐. 괜찮은지 알려 줘.', dori:'헉, 얼른 확인해 봐. 괜찮은지 알려 줘.', tori:'음, 얼른 확인해 보자. 괜찮은지 알려 줘.', nunu:'얼른 확인해 봐. 괜찮은지 알려 줘.', bibi:'얼른 확인해 봐. 괜찮은지 알려 줘.', dot:'아… 얼른 확인해 봐. 괜찮은지 알려 줘.', podo:'저런, 얼른 확인해 봐. 괜찮은지 알려 줘.', sori:'응… 얼른 확인해 봐. 괜찮은지 알려 줘.', miyu:'지금 얼른 확인해 봐. 괜찮은지 꼭 알려 줘.', jadu:'얼른 확인해 봐. 괜찮은지 꼭 알려 줘.'},
      body:{mugi:'아이고, 몸이 걱정되네. 지금 괜찮아?', bami:'…몸이 걱정돼. 지금 괜찮아?', nabi:'어, 그건 몸이 걱정되는데. 지금 괜찮아?', dori:'헉, 몸이 걱정돼. 지금 괜찮아?', tori:'음, 몸이 걱정되네. 지금은 괜찮아?', nunu:'몸이 걱정돼. 지금 괜찮아?', bibi:'몸이 걱정되네. 괜찮아?', dot:'아… 몸이 걱정돼. 지금 괜찮아?', podo:'저런, 몸이 걱정되네. 지금 괜찮아?', sori:'응… 몸이 걱정돼. 괜찮아?', miyu:'몸이 걱정돼. 지금은 괜찮아?', jadu:'몸이 걱정된다. 지금은 괜찮아?'},
      close:{mugi:'휴, 아슬아슬했네.', bami:'…휴. 아슬아슬했네.', nabi:'휴, 아슬했네.', dori:'휴, 아슬아슬했다.', tori:'음, 아슬아슬했네.', nunu:'아슬아슬했다.', bibi:'아슬했네.', dot:'휴… 아슬아슬했다.', podo:'아, 아슬아슬했겠다.', sori:'응… 아슬아슬했네.', miyu:'휴, 다행이다. 아슬아슬했네.', jadu:'휴, 아슬아슬했다. 다행이야.'},
      thanks:{mugi:'그렇게 말해 주니 나도 좋다.', bami:'…그렇게 말해 주니 좋네.', nabi:'그렇게 말해 주니 나도 좋네.', dori:'그렇게 말해 주니 나도 좋아!', tori:'음, 그렇게 말해 주니 나도 좋다.', nunu:'으응, 그렇게 말해 주니 좋다아.', bibi:'좋네, 그 말.', dot:'그렇게 말해 주니 좋다.', podo:'아, 그렇게 말해 주니 반갑다.', sori:'응… 그 말 들으니 좋다.', miyu:'응, 고마워. 그 말은 아껴 둘게.', jadu:'그렇게 말해 줘서 고마워. 마음이 보들해졌어.'}
    },
    ouch: {mugi:'아이고.', bami:'…아.', nabi:'앗.', dori:'아이고.', tori:'어이쿠.', nunu:'아이고.', bibi:'아.', dot:'아…', podo:'저런.', sori:'아…', miyu:'어떡해.', jadu:'저런.'},
    hear: {mugi:'아이고, 그랬겠다.', bami:'…그랬겠다.', nabi:'아, 그래서.', dori:'아이고, 그랬겠다.', tori:'음, 그럴 만하네.', nunu:'으응, 그랬겠다.', bibi:'그랬겠네.', dot:'그랬겠다.', podo:'아, 그랬겠다.', sori:'응… 그랬겠다.', miyu:'그럴 수 있지.', jadu:'그랬구나. 그럴 만했겠다.'}
  };
  reactions.care.cheer = reactions.cheer;
  const pickLine = (list, seed, history) => {
    const fresh = list.filter(l => !saidLately(history, l.replace('{n}', '').trim(), 8));
    const pool = fresh.length ? fresh : list;
    let h = 0; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return pool[h % pool.length];
  };
  // mode 'brief' gives only the key noun, as a short echo ahead of a fixed line
  const missPerson = /친구|엄마|아빠|부모|가족|언니|오빠|형|누나|동생|할머니|할아버지|선생님|짝꿍|이모|삼촌|고모/;
  const missGrief = /죽|돌아가|세상|떠나|하늘|장례|별세|사망|이별|헤어|절교|싸웠|연락\s*(?:끊|안)/;
  // the player's own mood said low ("기분이 별로야"): heard as a mood, whatever else the line says
  const lowMood = /기분(?:이|은)?\s*(?:별로|안\s*좋|안좋|나빠|나쁘|꿀꿀|좀\s*그래|그저\s*그래)/;
  const wishy = /(?:하|먹|가|사|만들|배우|듣|읽|입|마시|놀|그리|심|굽|타|해\s*보)고\s*싶/;
  const notWish = /보고\s*싶|만나고\s*싶|힘들|지쳐|지치|울|도망|숨|사라|없어|끝|그만|포기|때리|죽|싫|미워|외로|그립|그리워|떠나/;
  const eventive = /[았었였했갔왔봤샀]|중|고\s*있|하는|보는|먹는|마시는|듣는|읽는|입는|쓰는/;
  // "오늘은 노란 컵에 보리차 마셔": the player's own plain present, with a self cue and a plain food or hobby verb
  const presentSelf = /(?:^|\s)(?:오늘은?|지금|요즘|나는|난|나)\s[^?？]*(?:먹어|마셔|읽어|들어|써|그려|만들어|입어|구워|끓여)[.!~\s]*$/;
  function react(id, raw, opts = {}) {
    const line = String(raw || '');
    if (/[?？]/.test(line)) return '';
    if (careKind(line) || lowMood.test(line)) return '';
    const noun = neverGood.test(line) ? '' : keyNoun(line), set = k => reactions[k][id] || reactions[k].mugi;
    if (opts.mode === 'brief') return noun && !heavy.test(line) ? noun + '?' : '';
    if (heavy.test(line)) return '';
    const happened = eventive.test(line) || presentSelf.test(line) || /(?:산|본|받은|만든|먹은|쓴|입은|들은|읽은|푼|한)\s/.test(line), useNoun = noun && happened ? 0 : 1;
    const laugh = /[ㅋㅎ]{2,}|ㅋ$/.test(line), fill = t => t.replace('{n}', noun).trim();
    // when a line turns ("샀는데 별로야"), the part after the turn decides; a line that is mixed throughout gets no reaction here
    const parts = line.split(/(?:는데|은데|인데|ㄴ데|지만|으나|근데|그런데|그렇지만|하지만)\s*/).filter(p => p.trim());
    const mood = t => { const b = badNews.test(t), g = goodNews.test(t) && !negated.test(t); return b && g ? '' : b || (negated.test(t) && !g) ? 'bad' : g ? 'good' : ''; };
    if (parts.length > 1 && /괜찮|별일\s*아니|금방\s*나|나았/.test(parts.at(-1))) return '';
    const last = parts.length > 1 ? mood(parts.at(-1)) : '', feel = last || mood(line) || (figure(line) ? 'bad' : '');
    // good news with a turn whose second part is not clearly good is not cheered at
    if (parts.length > 1 && !last && feel === 'good') return '';
    if (!feel && /[ㅠㅜ]{2,}/.test(line) && !goodNews.test(line)) return fill(pickLine(set('bad')[useNoun], id + line, opts.history));
    // something that reads as good or bad but not clearly which is left alone
    if (!feel && (badNews.test(line) || goodNews.test(line) || negated.test(line))) return '';
    // trouble told with a laugh: the trouble is heard first, the laugh is allowed
    if (feel === 'bad' && laugh) return fill(pickLine(set('wry')[useNoun], id + line, opts.history));
    // the bad reply never takes the '!' of a cheerful voice
    if (feel === 'bad') return fill(pickLine(set('bad')[useNoun], id + line, opts.history));
    if (feel === 'good' && /낳았|태어났|결혼|약혼|승진|졸업|입학|취업|합격/.test(line) && !/[?？]/.test(line)) return reactions.cheer[id] || reactions.cheer.mugi;
    // a remark on how things are ("하늘 예쁘다") is not news to congratulate; the existing path answers it
    if (feel === 'good' && !happened) return '';
    if (feel === 'good') return tone(id, fill(pickLine(set('good')[useNoun], id + line, opts.history)));
    // the noun is kept only when something happened or is going on; a plain remark with a laugh gets the no-noun reaction
    if (laugh && harmful.test(line)) return tone(id, harmfulCheck[id] || harmfulCheck.mugi);
    // a laugh only softens a plain remark; a mishap, a refusal or a question with a laugh gets the laugh route instead
    if (laugh && (/[?？]/.test(line) || /(?:못|안\s|않|없|잃|망|까먹|놓쳤|깜빡|하나도|헤매|틀렸|실수|늦|어떡)/.test(line) || /(?:왜|어디|누구|언제|어떻게|무슨|어때)/.test(line) && line.replace(/[^가-힣]/g, '').length <= 5 || /(?:거지|거야|거냐|인가|냐|니|까|지)$/.test(line.replace(/[ㅋㅎㅠㅜ~.!\s]+$/, '')))) return '';
    const lightAt = /^(?:하나|둘|셋|전부|아무것|모두|여기|거기|시간)$/.test(noun) ? 1 : useNoun;
    if (laugh) return tone(id, fill(pickLine(set('light')[lightAt], id + line, opts.history)));
    if (!noun) return '';
    // a statement of how things are ("날씨 좋다") is not something that happened; this layer leaves it to the existing path
    if (!eventive.test(line) && !presentSelf.test(line)) return '';
    const [lines, askQ] = set('plain');
    return fill(opts.ask && /(?:는\s*중|고\s*있|하는|보는|먹는)/.test(line) ? askQ : pickLine(lines, id + line, opts.history));
  }
  // ---- the last-resort reply when the rules found nothing to answer ------------------------------------------
  // A greeting or an idle line ("안녕 나 왔어", "뭐 해") may be answered with the resident's own status. Any line that says
  // something of its own is answered about its point (a short reaction, at most its key noun) or with a short neutral
  // acknowledgement. Proposals and requests are answered as what they are. A line about medicine, drink, death, injury or
  // illness is never cheered at, said back or nodded at: a quiet "괜찮아?" is all that is added here, because the shared
  // safety stage owns those lines and runs before this one.
  const greetLead = /^(?:ㅎㅇ|하이|안녕하세요|안녕|여보세요|똑똑)[\s,.!~]*/;
  const idleRest = /^(?:오랜만|나왔|왔어|왔다|왔네|왔습니다|왔음|돌아왔|뭐해|뭐하|지금뭐|오늘뭐|심심|잘지냈|잘있었|보고싶|나야|반가|자니|굿모닝|굿이브닝|좋은(?:아침|오후|저녁)|아침이야|헬로|방가|안뇽|하잇)/;
  const idleLine = raw => {
    const t = flat(raw);
    if (t.length > 14) return false;
    // a name call in front of the greeting ("무기야 안녕 ㅎㅎ") is still a greeting
    const rest = flat(String(raw || '').trim().replace(/^[가-힣]{1,4}[야아]\s*,?\s*(?=ㅎㅇ|하이|안녕|안뇽|헬로)/, '').replace(greetLead, '')).replace(/^(?:저는|나는|제가|내가|저|나|난)(?=왔|나왔|돌아|오랜만|심심|잘지냈)/, '');
    return !rest || idleRest.test(rest);
  };
  // Lines these small handlers never touch: private data, health, medicine, alcohol, death, hard feelings.
  const touchy = /치과|한의원|의사(?!소통)|접종|주사(?!위)|코피|(?<![가-힣])피\s*(?:가\s*)?(?:나|났|난다)|독감|감기|연고|기침|알레르기|두드러기|흡연|담배|막걸리|비밀번호|비번|암호|패스워드|주민|계좌|카드|이메일|주소|번호|약(?![속간])|알약|진통|수면제|영양제(?=[^.!?]*(?:많이|한꺼번에|한\s*통|한\s*봉|한\s*줌|다\s*먹|전부|잔뜩|왕창|과다|\d+\s*알))|병원|응급|아프|아파|아팠|통증|증상|열이|기침|토했|토해|두통|배탈|설사|다쳤|다치|사고|수술|입원|당뇨|혈압|혈당|질환|투병|진단|임신|공황|조울|불면|치매|술|맥주|소주|와인|막걸리|사케|위스키|취했|죽|자살|자해|사라지고|우울|불안|무섭|무서워|힘들|외롭|괴로|슬프|눈물|울고|울었|숨|어지|메스|울렁|장례|돌아가|이혼|해고|잘렸|실직|못\s*자|잠이?\s*안|이별|헤어|파혼|절교|사망|부고|치료|진료|검진|검사|상담|재판|판결|소송|입대|전학|퇴학|퇴사|처방|항암|투석|문병|병문안|경찰|법원/;
  const careful = (raw, history) => touchy.test(String(raw || '')) || !!W.KkulConversation?.serious?.(raw) || !!W.KkulDialogue?.riskLevel?.(raw, history) || !!W.KkulDialogue?.strain?.(raw, history || []);
  // What is said when the player asks what was said and the last thing was private or hard: kept, not quoted, not denied.
  const heldBack = {mugi:'네가 조심스러운 얘기를 해 줬지. 여기서 다시 말하진 않을게.', bami:'…조심스러운 얘기를 해 줬지. 다시 꺼내진 않을게.', nabi:'조심스러운 얘기 해 줬잖아. 다시 꺼내진 않을게.', dori:'조심스러운 얘기를 해 줬지. 다시 꺼내진 않을게.', tori:'조심스러운 얘기를 했었지. 굳이 다시 꺼내진 않을게.', nunu:'으응, 조심스러운 얘기를 해 줬지. 다시 꺼내진 않을게.', bibi:'조심스러운 얘기 했지. 다시 안 꺼낼게.', dot:'아, 조심스러운 얘기를 해 줬지. 다시 꺼내진 않을게.', podo:'조심스러운 얘기를 들려줬지. 여기서 다시 꺼내진 않을게.', sori:'응… 조심스러운 얘기를 해 줬지. 다시 꺼내진 않을게.', miyu:'조심스러운 얘기를 해 줬지. 그건 잘 넣어 두고 다시 꺼내지 않을게.', jadu:'조심스러운 얘기를 해 줬지. 그건 마음에만 두고 다시 꺼내지 않을게.'};
  const negatedLine = /(?:^|\s)(?:안|못|별로|하나도|전혀)(?:\s|\S)|않|없|아니|취소|미뤄|바뀌/;
  const voiceLine = (table, id) => table[id] || table.mugi;
  // Plain present-tense physical discomfort (wet, cold, hot, noisy): a short feeling with it, never the sentence said back.
  const discomfort = /눅눅|축축|질척|젖었|젖어|시려|시렵|추워|추운|더워|더운|찝찝|불편|시끄러/;
  const feelOwn = {mugi:'어, 그거 신경 쓰이겠다.', bami:'…그거 계속 신경 쓰이겠다.', nabi:'으 그거 찝찝하겠다.', dori:'에이, 그거 불편하겠다.', tori:'그거 신경 쓰이겠다.', nunu:'그거 불편하겠다.', bibi:'그거 신경 쓰이겠네.', dot:'아… 그거 불편하겠다.', podo:'저런, 그거 불편하겠다.', sori:'그거 계속 마음에 걸리겠다.', miyu:'그거 하루 종일 거슬리겠다.', jadu:'그거 자꾸 마음 쓰이겠다.'};
  function feelLine(id, raw, history) {
    const t = bare(raw);
    if (t.length > 24 || /[?？]/.test(raw) || !discomfort.test(t) || negatedLine.test(t) || careful(raw, history)) return '';
    if (!/[어아해네다](?:요)?$/.test(t) || /면|까|려고|지만|겠|줘$/.test(t)) return '';
    return tone(id, voiceLine(feelOwn, id));
  }
  // "저녁에 모임이 7시야 기억해줘": a plain day or time and the one thing that happens then. The fact is said back in short
  // ("저녁 7시 모임이구나") and kept in this talk. It is not saved anywhere, so it is not promised for later.
  // Anything else (a question, a name, private or health words, a line without a clear time and event) is not taken here.
  const entrustWord = /기억해\s*(?:줘|줄래|둬|놔|두)|잊지\s*마|잊지\s*말아|기억\s*좀/;
  const askWord = /언제|뭐|무엇|뭘|어디|누구|누가|왜|어떻게|어떤|몇|얼마|할래|맞아|맞지/;
  const entrustClose = {mugi:'알겠어.', bami:'…알겠어.', nabi:'오케이.', dori:'알겠어!', tori:'알겠어. 들었어.', nunu:'알겠어.', bibi:'알았어.', dot:'알겠어. 들었어.', podo:'알겠어. 들었어.', sori:'알겠어. 들었어.', miyu:'응, 잘 들었어.', jadu:'응, 잘 들었어. 고마워.'};
  const whenWord = /오늘|내일|모레|이번\s*주|다음\s*주|[월화수목금토일]요일|아침|오전|오후|저녁|밤|새벽|점심/g;
  const dayWord = /오늘|내일|모레|이번\s*주|다음\s*주|[월화수목금토일]요일/;
  const hourWord = /((?:\d{1,2}|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열한|열두)\s*시(?!간)(?:\s*반|\s*\d{1,2}\s*분)?)(?:이야|이에요|예요|이래|야|에|쯤|까지|부터)?/;
  const fillWord = /^(?:이거|이건|이걸|그거|꼭|제발|좀|다음에|우리|나|난|내가|나는)$/;
  // the one word the line may end on after its noun: "수업 있어"
  const existWord = /^(?:있어|있어요|있대|있거든|있다|있음)$/;
  // a word that ends like a verb or an adjective is not a plain noun; the whole line is then left alone
  const verbLike = /[어아여워져해돼와줘네지요다까나고며서면러]$/;
  const examWord = /시험|면접|발표|과제|마감|논문/;
  function entrust(id, text) {
    const raw = String(text || '').trim();
    if (raw.length > 44 || !entrustWord.test(raw) || /[?？]/.test(raw) || askWord.test(raw)) return null;
    if (/별명|애칭|이름|불러|취향|좋아|싫어/.test(raw) || negatedLine.test(raw) || careful(raw) || W.KkulKeepsakes?.theme?.(raw)) return null;
    let body = raw.replace(/[,.!~\s]*(?:이거|이건|이걸|그거)?\s*(?:꼭\s*)?(?:기억해|잊지|기억\s*좀).*$/, '');
    const lead = body.match(/^([가-힣]{2,4})[야아][,\s]+/);
    if (lead && cast().some(c => c.name === lead[1])) body = body.slice(lead[0].length);
    // a clock time, or else a named day, anchors the fact
    const hour = body.match(hourWord);
    if (!hour && !dayWord.test(body)) return null;
    const when = (body.match(whenWord) || []).slice(0, 2).join(' ');
    const rest = body.replace(hourWord, ' ').replace(/(오늘|내일|모레|이번\s*주|다음\s*주|[월화수목금토일]요일|아침|오전|오후|저녁|밤|새벽|점심)(?:에|은|는)?/g, ' ').trim();
    if (/\d/.test(rest)) return null;
    // exactly one noun is allowed, with a subject particle or an "있어" after it; any verb phrase means the line is not taken
    const words = rest.split(/\s+/).filter(w => w && !fillWord.test(w));
    if (words.length > 1 && existWord.test(words.at(-1))) words.pop();
    if (words.length !== 1 || verbLike.test(words[0]) || !/^[가-힣]{2,9}$/.test(words[0])) return null;
    // "면접이야", "이사야", "모임이": the copula or the subject particle is taken off, so the noun alone is said back
    const stem = words[0].replace(/^([가-힣]{2,8})(?:이에요|예요|이야|야|이래|이다)$/, '$1');
    if (verbLike.test(stem)) return null;
    const noun = stem.length >= 3 && !/고양이$/.test(stem) ? stem.replace(/[이가]$/, '') : stem;
    if (!/^[가-힣]{2,8}$/.test(noun) || careful(noun)) return null;
    const head = [when, hour ? hour[1].replace(/\s+/g, ' ').trim() : '', noun].filter(Boolean).join(' ');
    const exam = examWord.test(noun);
    return {text:tone(id, josa(head, '이구나.', '구나.') + ' ' + voiceLine(entrustClose, id)) + (exam ? ' ' + ask(id, 'prep') : ''), grounded:true, route:'user-entrust', beat:{topic:'chat', act:exam ? 'ask' : 'fact', asked:exam ? 'prep' : ''}};
  }
  // Short lines that need only a matching short answer: leaving, sorry, a gift, the weather, a meal being eaten.
  // None of them says the player's words back, and nothing is promised.
  const sorryRe = /^(?:미안(?:해|해요|하다|미안)?|죄송(?:해요|합니다)?|ㅈㅅ)$/;
  const giftRe = /^(?:이거|이건|이걸)선물(?:이야|이에요|이다|이니까)?$/;
  const weatherRe = /(?:날씨|비\s*올|눈\s*올|추울까|더울까|맑을까|흐릴까)/;
  const mealNowRe = /^(?:나\s*)?(?:지금\s*)?(?:오늘은?\s*)?(밥|점심|저녁|아침|간식)\s*(?:을\s*)?(?:먹어|먹는\s*중이야|먹고\s*있어)$/;
  // A goodbye, also the "...보자" kind ("내일 보자", "이만 가자"); a sleep wish is told apart.
  const byeRe = /^(?:잘가|안녕히(?:가|계세)[가-힣]*|잘있어|바이|빠이|ㅂㅇ|ㅂㅂ|이만|오늘은?여기까지|여기까지|그만할게)$|(?:내일|다음에|나중에|담에|이따|이따가|곧|금방|잠시후에|우리또|또|조만간|주말에|다음주에|언제한번)(?:또)?(?:봐|보자|봐요|만나자|봅시다)|(?:이만|이제|그만|슬슬)(?:갈게|가볼게|가자|나갈게|간다)|^(?:나|난)?(?:갈게|가볼게|나갈게)$|들어갈게|들어가볼게|가(?:야겠|봐야겠|야[돼해지])[가-힣]{0,2}(?:나중에|다음에|내일|또)?(?:봐|보자|봐요)|(?:이만|이제|그럼|슬슬)[가-힣]{0,4}(?:나중에|다음에|내일|또)(?:봐|보자|봐요)/;
  const byeSleepRe = /잘자|굿나잇|굿밤|먼저잘게|먼저자러/;
  const byeLine = {mugi:'응, 잘 가. 또 와.', bami:'…응. 잘 가. 또 와.', nabi:'응, 잘 가. 또 놀자.', dori:'응, 잘 가! 또 봐!', tori:'응, 잘 가. 또 보자.', nunu:'으응, 잘 가아. 또 와.', bibi:'응. 잘 가.', dot:'응, 잘 가. 또 와.', podo:'응, 잘 가. 다음에 또 보자.', sori:'응, 잘 가. 또 놀러 와.', miyu:'응, 잘 가. 다음에 또 들러.', jadu:'응, 잘 가. 다음에 또 보자.'};
  const byeSleepLine = {mugi:'응, 잘 자. 좋은 꿈 꿔.', bami:'…응. 잘 자.', nabi:'응, 잘 자. 내일 봐.', dori:'응! 잘 자~', tori:'응, 잘 자. 푹 쉬어.', nunu:'으응, 잘 자아.', bibi:'응. 잘 자.', dot:'응, 잘 자. 좋은 꿈 꿔.', podo:'응, 잘 자. 푹 쉬어.', sori:'응, 잘 자. 좋은 꿈 꿔.', miyu:'응, 너도 잘 자.', jadu:'응, 잘 자. 포근한 꿈 꿔.'};
  const sorryLine = {mugi:'괜찮아. 나도 어제 흙을 잎이라고 불렀는걸.', bami:'…괜찮아. 마음 쓰지 마.', nabi:'괜찮음. 쿠키로 계산 끝.', dori:'에이, 괜찮아. 나도 손수건 자주 떨어뜨려.', tori:'괜찮아. 어차피 모자는 안 건드렸으니까.', nunu:'괜찮아. 누워서 잊자.', bibi:'…됐어. 괜찮아.', dot:'괜찮아. 말해 줘서 오히려 편해졌어.', podo:'괜찮아. 그 장은 넘길게.', sori:'응… 괜찮아. 그 말, 방금 도착했어.', miyu:'괜찮아. 다음엔 한 박자 먼저 말해 줘.', jadu:'괜찮아. 나는 네 편인걸.'};
  const giftLine = {mugi:'선물이야? 뭔데?', bami:'…선물? 뭔데?', nabi:'오 선물? 뭔데?', dori:'선물? 뭐야 뭐야?', tori:'선물? 뭔데?', nunu:'선물? 뭔데?', bibi:'선물? 뭔데?', dot:'선물이야? 뭔데?', podo:'아, 선물? 뭔데?', sori:'응… 선물이야? 뭔데?', miyu:'선물이야? 뭔데? 포장부터 보고 싶다.', jadu:'선물이야? 고마워. 뭔지 궁금하다.'};
  const weatherLine = {mugi:'글쎄, 하늘을 봐야 알겠어.', bami:'…글쎄. 봐야 알아.', nabi:'글쎄 봐야 알지.', dori:'글쎄, 하늘 보면 알겠지!', tori:'글쎄, 하늘을 봐야 알겠다.', nunu:'글쎄에, 봐야 알겠어.', bibi:'글쎄. 봐야 알아.', dot:'글쎄. 하늘을 봐야 알아.', podo:'글쎄, 봐야 알겠다.', sori:'글쎄, 하늘을 봐야 알겠어.', miyu:'글쎄. 그건 하늘이 정하겠지.', jadu:'글쎄, 내일 아침 하늘을 봐야 알겠다.'};
  const mealLine = {mugi:'맛있게 먹어.', bami:'…맛있게 먹어.', nabi:'맛있게 먹어.', dori:'맛있게 먹어!', tori:'맛있게 먹어.', nunu:'맛있게 먹어.', bibi:'맛있게 먹어.', dot:'맛있게 먹어.', podo:'맛있게 먹어.', sori:'응… 맛있게 먹어. 차도 같이.', miyu:'맛있게 먹어. 식기 전에.', jadu:'맛있게 먹어. 따뜻할 때.'};
  function smallLine(id, raw, history) {
    const t = flat(raw), plain = bare(raw);
    if (!t || t.length > 22 || careful(raw, history)) return '';
    if (byeSleepRe.test(t)) return tone(id, voiceLine(byeSleepLine, id));
    if (byeRe.test(t) && !/[?？]/.test(raw)) return tone(id, voiceLine(byeLine, id));
    if (sorryRe.test(t)) return tone(id, voiceLine(sorryLine, id));
    if (giftRe.test(t)) return tone(id, voiceLine(giftLine, id));
    if (weatherRe.test(plain) && (/[?？]/.test(raw) || /까$|어때$/.test(plain))) return tone(id, voiceLine(weatherLine, id));
    if (mealNowRe.test(plain) && !negatedLine.test(plain)) return tone(id, voiceLine(mealLine, id));
    return '';
  }
  // A proposal ("같이 하자"), a request ("도와줄래", "들어줄래", "옆에 있어 줄래") and a refusal ("안 할래") are answered as what
  // they are. A question about which or what ("뭐 먹을래") is a choice, not a proposal, and is left alone.
  const requestHelp = /(?:도와|들어|봐|읽어|알려|가르쳐|말해)\s*(?:줄래|줄\s*수|주라|줘)|(?:이야기|얘기|말)\s*(?:좀\s*)?들어\s*(?:줄래|줘)/;
  const requestHug = /(?:안아|토닥여?|쓰다듬어?|위로해|알아|이해해|믿어)\s*(?:줘|줄래|주라)/;
  const talkAsk = /(?:얘기|이야기|대화)\s*(?:좀\s*)?(?:하자|할래|해\s*볼래|해도\s*(?:돼|될까|괜찮)|나누자|들어\s*볼래)$/;
  const requestStay = /(?:옆에|곁에|같이|여기)\s*(?:좀\s*)?있어\s*(?:줄래|줘|주라)|있어\s*줄래/;
  const refuseRe = /(?:^|\s)안\s*[가-힣]{0,4}?(?:[갈할올볼놀먹쉴살탈]|[가-힣]을)래$|(?:^|\s)(?:싫어|싫은데)$/;
  const stopRe = /그만(?:\s*[가-힣]+)?\s*(?:하자|할래|할게)$|여기서\s*(?:그만|끝)\s*(?:하자|할래)$/;
  const inviteRe = /(?:[할갈올볼놀살탈쉴줄먹]|[가-힣]을)래$|[마드]실래$|[가-힣]자$|[할갈볼놀먹쉴]까$/;
  const choiceWord = /뭐|뭘|무엇|무슨|어디|언제|누구|누가|왜|어떻게|어떤|몇|얼마|어느/;
  const helpLine = {mugi:'응, 뭔데? 말해 봐.', bami:'…응. 말해 봐. 듣고 있을게.', nabi:'응, 말해 봐. 들을게.', dori:'응, 뭔데? 말해 봐.', tori:'응, 들을게. 말해 봐.', nunu:'말해 봐. 듣고 있을게.', bibi:'응. 말해 봐.', dot:'응, 듣고 있을게. 말해 봐.', podo:'응, 말해 봐. 같이 생각해 보자.', sori:'응… 말해 봐. 여기 있을게.', miyu:'응, 말해 봐. 다 들을게.', jadu:'응, 말해 줘. 천천히 들을게.'};
  const stayLine = {mugi:'응, 여기 있을게.', bami:'…응. 곁에 있을게.', nabi:'응, 옆에 있을게.', dori:'응! 옆에 있을게!', tori:'응, 여기 있을게. 편할 때까지.', nunu:'으응, 곁에 있을게에.', bibi:'응. 여기 있어.', dot:'응, 곁에 있을게.', podo:'응, 옆에 있을게.', sori:'응… 여기 있을게.', miyu:'응, 옆에 있을게. 자리 있어.', jadu:'응, 옆에 있을게. 여기 앉아.'};
  const togetherLine = {mugi:'좋아, 같이 하자. 뭐부터 할까?', bami:'…좋아. 같이 하자.', nabi:'좋아, 같이 하자. 뭐부터 하지?', dori:'좋아! 같이 하자! 뭐부터 할까?', tori:'좋아, 같이 해 보자. 어떻게 할까?', nunu:'좋아. 같이 하자.', bibi:'좋아. 같이 하자.', dot:'좋아. 같이 하자. 어떻게 할까?', podo:'좋아, 같이 하자. 뭐가 좋을까?', sori:'응, 좋아. 같이 하자.', miyu:'좋아, 같이 하자. 자리부터 정리해 둘게.', jadu:'좋아, 같이 하자. 뭐부터 해 볼까?'};
  const refuseLine = {mugi:'그래, 싫으면 안 해도 돼.', bami:'…응. 안 해도 돼.', nabi:'오케이, 안 해도 돼.', dori:'그래, 안 해도 돼!', tori:'응, 안 해도 괜찮아.', nunu:'안 해도 돼.', bibi:'그래. 안 해도 돼.', dot:'응, 안 해도 괜찮아.', podo:'그래, 안 해도 돼.', sori:'응, 괜찮아. 안 해도 돼.', miyu:'그래, 안 해도 돼. 다음에 다른 걸로 하자.', jadu:'그래, 안 해도 괜찮아. 네가 편한 게 먼저야.'};
  const stopLine = {mugi:'응, 그만하자.', bami:'…응. 그만하자.', nabi:'응, 여기까지 하자.', dori:'응, 그만하자!', tori:'응, 여기까지 하자.', nunu:'으응, 그만하자아.', bibi:'응. 그만하자.', dot:'응, 그만하자.', podo:'응, 여기까지 하자.', sori:'응, 그만하자.', miyu:'응, 그만하자. 오늘은 여기까지.', jadu:'응, 그만하자. 여기까지도 좋았어.'};
  // "도움 필요 없어" says no help is needed: it is no plea
  const needHelp = /도움(?:이|을|좀)?\s*(?:이\s*)?(?:필요(?!\s*(?:없|안|하지\s*않))|줘|줄래|부탁)|살려\s*(?:줘|주세요|줄래|요)|구해\s*(?:줘|주세요|줄래)|도와\s*(?:주세요|줘요|줘)[.!~\s]*$|^help/i;
  const helpCalm = {mugi:'무슨 일이야? 말해 봐. 여기 있어.', bami:'…무슨 일이야. 말해 봐. 곁에 있어.', nabi:'무슨 일이야? 말해 봐. 듣고 있어.', dori:'무슨 일이야? 말해 줘. 여기 있어.', tori:'무슨 일이야? 말해 봐. 여기 있어.', nunu:'무슨 일이야? 말해 줘. 여기 있어.', bibi:'무슨 일이야? 말해 봐. 여기 있어.', dot:'무슨 일이야? 말해 줘. 곁에 있을게.', podo:'무슨 일이야? 말해 줘. 여기 있을게.', sori:'응… 무슨 일이야? 말해 줘. 여기 있어.', miyu:'무슨 일이야? 말해 줘. 옆에 있어.', jadu:'무슨 일이야? 말해 줘. 옆에 있어.'};
  // a sour, mixed or hard line that has no noun to answer: heard quietly, with a question when one may still be asked
  const softLine = {mugi:'에고, 그랬구나. 무슨 일 있었어?', bami:'…그랬구나. 말하고 싶을 때 말해도 돼.', nabi:'아, 그랬어? 무슨 일인데.', dori:'어이쿠, 그랬구나. 무슨 일이야?', tori:'어이쿠, 그랬구나. 무슨 일 있었어?', nunu:'그랬구나. 누워서 말해도 돼.', bibi:'…그랬구나. 말해도 돼. 옆에 있을게.', dot:'아… 그랬구나. 무슨 일이야?', podo:'저런, 그랬구나. 무슨 일이야?', sori:'응… 그랬구나. 말해도 돼. 나 어디 안 가.', miyu:'그랬구나. 무슨 일이 있었는지 말해 줄래?', jadu:'그랬구나. 괜찮으면 무슨 일인지 들려줘.'};
  // "오늘 기분 어때?" and "나도 해 보고 싶어, 어떻게 해?" were answered with "그건 나도 몰라" (real play, 2026-12-14).
  // The resident's own mood is its own to tell, and how to do what it is doing is shown beside it, not explained.
  const moodAskRe = /(?:기분|컨디션)[은이는가]?\s*(?:좀\s*)?(?:어때|어떠니|어떤데|어떤지|괜찮아|좋아)[?？~\s]*$|^(?:너는?|넌)?\s*(?:오늘|요즘|요새)\s*(?:은\s*)?(?:좀\s*)?어때[?？~\s]*$|잘\s*(?:지내|지냈어|있었어)[?？~\s]*$|별일\s*없(?:어|지|었어)[?？~\s]*$/;
  const mineRe = /(?:^|\s)(?:내|제|나의|우리)\s|(?:^|\s)(?:나|저)(?:는|도)?\s*(?:오늘|요즘|지금)?\s*(?:기분|컨디션)/;
  const moodLine = {
    mugi:['좋아! 아침에 새 잎이 하나 펴졌거든.', '나쁘지 않아. 흙 냄새가 좋은 날이야.'],
    bami:['…괜찮아. 조용해서 좋아.', '응. 오늘은 마음이 느긋해.'],
    nabi:['보통. 보통이 제일 좋은 거임.', '나쁘지 않음. 손에 밀가루만 안 묻으면 완벽.'],
    dori:['좋아! 오늘은 발이 가벼워!', '완전 괜찮아! 물어봐 줘서 더 좋아!'],
    tori:['꽤 좋아. 모자 각도가 잘 잡힌 날이거든.', '괜찮아. 이런 날은 뭘 해도 그럴듯해.'],
    nunu:['으응, 나른하니 좋아아.', '좋아아. 눈이 반쯤 감기는 게 딱이야.'],
    bibi:['괜찮아.', '나쁘지 않아. 손이 잘 움직여.'],
    dot:['좋아. 오늘은 뭐가 자꾸 눈에 띄어.', '괜찮아. 조금 엉뚱한 기분이야.'],
    podo:['괜찮아. 읽던 데가 재미있는 대목이라.', '차분해. 이런 날이 좋아.'],
    sori:['응… 고요해. 그래서 좋아.', '괜찮아. 천천히 가는 날이야.'],
    miyu:['나쁘지 않아. 리본이 마음에 들게 묶였거든.', '괜찮은 편이야. 물어봐 주니까 조금 더.'],
    jadu:['좋아. 오늘은 뭘 걸쳐도 예쁠 것 같은 날이야.', '응, 기분 좋아. 물어봐 줘서 고마워.']};
  const howAskRe = /어떻게\s*(?:해|하는|하면|접|만들|만드|굽|구워|끓|짜|쌓|찍|심|띄)|(?:나도|저도)[^.!?]{0,14}(?:보고\s*싶|하고\s*싶|배우고\s*싶)|[가-힣]는\s*법/;
  const notTheirsRe = /숙제|과제|회사|학교|시험|공부|업무|보고서|면접|신청|결제|로그인|설치|비밀번호|약|병원/;
  const howLine = {
    mugi:'말로 하면 헷갈려. 옆에서 한 번 보면 금방이야.', bami:'…말로는 어려워. 옆에서 보면 돼.', nabi:'설명은 못 함. 옆에서 보고 따라 해.',
    dori:'말로는 나도 못 해! 옆에 와서 봐, 손이 먼저 알아!', tori:'요령이 있긴 한데. 옆에서 보는 게 빨라.', nunu:'으응, 천천히 하면 돼애. 옆에서 같이 해 보자아.',
    bibi:'보면 알아. 옆에 와.', dot:'말보다 보는 게 빨라. 옆에서 봐.', podo:'책에는 길게 적혀 있는데, 옆에서 보는 게 한 줄이야.',
    sori:'서두를 것 없어. 옆에서 천천히 보면 돼.', miyu:'말로 하면 재미없어. 옆에서 봐, 한 번만 보여 줄게.', jadu:'어렵지 않아. 옆에서 같이 해 보면 금방 돼.'};
  function selfLine(id, raw, history) {
    const plain = bare(raw);
    if (!plain || plain.length > 44 || careful(raw, history) || notTheirsRe.test(plain)) return '';
    if (moodAskRe.test(plain) && !mineRe.test(plain)) {
      const turn = (history || []).filter(m => m && m.from === 'me').length;
      return voiceLine(moodLine, id)[turn % 2];
    }
    // only while the resident is really in the middle of something on the scene
    const doing = W.KkulWorldSocial?.context?.(id), busy = !!(doing && (doing.work || doing.activity) && !doing.quiet);
    if (busy && howAskRe.test(plain)) return voiceLine(howLine, id);
    return '';
  }
  // What a first-time visitor says most: who are you, what is this place, who lives here, I'm bored, I slept late,
  // how do I sleep well. Each is answered as what it is, in the resident's own voice, instead of a nod.
  const visitor = {
    name:{mugi:'무기야. 화분 돌보는 게 내 일이야.', bami:'…밤이야. 편지지 접는 걸 좋아해.', nabi:'나비임. 쿠키 굽는 고양이.', dori:'나 도리야! 손수건으로 뭐든 접어!',
      tori:'토리야. 모자 삐뚤게 쓴 애로 기억하면 돼.', nunu:'누누야아. 베개를 제일 좋아해.', bibi:'비비. 선착장 손보고 돌 닦아.', dot:'도트야. 작은 가방 메고 다녀.',
      podo:'포도야. 책이랑 목도리가 늘 같이 다녀.', sori:'응… 소리야. 천천히 다니는 달팽이.', miyu:'미유야. 리본은 매일 내가 직접 묶어.', jadu:'디엉이야. 꽃관 엮는 걸 좋아해.'},
    late:{mugi:'늦게 잤구나. 뭐 하다가 늦었어?', bami:'…늦게 잤구나. 피곤했겠다.', nabi:'늦게 잤음. 반죽 붙잡고 새운 적 있어서 이해함.', dori:'늦게 잤어? 졸리겠다. 그래도 왔네.',
      tori:'늦게 잤구나. 뭐에 붙잡혀 있었어?', nunu:'늦게 잤구나. 졸렸겠다.', bibi:'늦게 잤네. 그럴 때 있어.', dot:'늦게 잤구나. 새벽 창에 비친 빛은 낮이랑 달라.',
      podo:'늦게 잤구나. 한 쪽만 더, 하다 보면 새벽이지.', sori:'응… 늦게 잤구나. 그래도 지금 여기 왔네.', miyu:'늦었네. 그래도 왔네. 그건 인정.', jadu:'늦게 잤구나. 네 편이니까 얘기하고 싶으면 해.'},
    // what was played or watched is said back as a feeling of one's own, never an order about when to stop
    screen:{mugi:'{w}이었구나. 재밌으면 시간이 훅 가지.', bami:'…{w}이었구나. 그럴 수 있어.',
      nabi:'{w}이었음? 인정, 조금만 더가 제일 안 끊김.', dori:'{w}이었구나. 재밌었으면 됐어.',
      tori:'{w}이었구나. 조금만 더가 제일 길지. 나도 그래.', nunu:'{w}이었구나. 하다 보면 구름처럼 시간이 지나가.',
      bibi:'{w}이었구나. 나도 돌 닦다 보면 그래.', dot:'{w}이었구나. 화면 구석에 뭐가 있었는지 궁금하다.',
      podo:'{w}이었구나. 재밌는 건 끊기가 어렵지.', sori:'응… {w}이었구나. 시간이 빨리 갔겠다.',
      miyu:'{w}이었구나. 나도 리본 고르다 그런 적 있어.', jadu:'{w}이었구나. 재밌었겠다. 얘기해 줘서 좋아.'},
    curious:{mugi:'궁금하지! 얘기해 줘.', bami:'…궁금해. 말해 줘.', nabi:'궁금함. 말해 봐.', dori:'궁금해! 얼른 말해 줘!', tori:'어, 궁금해. 들려줘.', nunu:'으응, 궁금해애. 얘기해 줘어.',
      bibi:'궁금해. 말해.', dot:'궁금해. 얘기해 줘.', podo:'궁금해. 천천히 얘기해 줘.', sori:'응… 궁금해. 말해 줘.', miyu:'안 궁금한 척했는데 궁금해. 말해 봐.', jadu:'궁금하지. 얘기해 줘, 다 들을게.'},
    // each one has a different thing to propose, so bored is never six walks
    bored:{mugi:'심심하면 같이 꽃밭 갈래? 물 주다 보면 금방 시간 가.', bami:'…심심하면 종이 한 장 접어 봐. 모서리만 맞춰도 시간 가.',
      nabi:'심심함? 반죽 눌러 줄래. 발 도장은 내가 찍음.', dori:'심심해? 그럼 종이배 경주하자! 먼저 접는 사람이 이겨!',
      tori:'심심하면 솔숲에 도토리 주우러 갈래?', nunu:'심심하면 누워서 구름 이름 짓자. 오늘 건 아직 없어.',
      bibi:'심심하면 물가에서 돌 주워. 무늬 있는 게 있어.', dot:'심심하면 병 하나 들여다봐. 비친 게 계속 바뀌어.', podo:'심심하면 책 한 쪽 읽어 봐. 아무 쪽이나.',
      sori:'응… 심심하면 차 식는 거 같이 보자. 식는 데도 시간이 걸려.', miyu:'심심하면 리본 색 하나 골라 줘. 내 취향이랑 싸워 보게.', jadu:'심심하면 꽃밭 가자. 어울리는 꽃 하나 골라 줄게.'},
    // said when the player is bored again right after: another thing to try, never the same sentence twice.
    // Something the player has at hand (any leaf, a round thing, a thing left crooked): never the resident's own pot, hat or mirror
    boredAgain:{mugi:'심심하면 아무 잎이나 뒷면 한번 봐. 의외로 볼 게 많아.', bami:'…심심하면 귀 기울여 봐. 작은 소리가 많아.', nabi:'심심함 접수. 쿠키 부스러기 개수라도 세어 봐.', dori:'또 심심해? 그럼 손수건으로 배 접기 내기 하자!', tori:'심심하면 근처에서 제일 둥근 걸 찾아봐. 내 모자가 이기겠지만.', nunu:'으응, 그럼 구름 하나 골라서 별명 붙여 보자아.', bibi:'…심심하면 평평한 돌 찾아봐. 찾으면 시간 가.', dot:'…심심하면 물방울 하나 봐. 비친 게 느리게 변해.', podo:'심심하면 책갈피 하나 꽂아 봐. 읽을 자리가 생겨.', sori:'응… 그럼 하늘 한 칸만 같이 보자. 구름이 느리게 가.', miyu:'심심하면 삐뚤게 놓인 거 하나 바로잡아 봐. 의외로 시간이 가.', jadu:'심심하면 꽃 한 송이 골라 봐. 어울리는 색은 같이 찾자.'},
    place:{mugi:'꿀잠 마을이야. 낮엔 걷고 줍고 얘기하고, 밤엔 같이 잘 준비를 해.', bami:'…꿀잠 마을. 낮엔 놀고, 밤엔 푹 자는 데야.', nabi:'꿀잠 마을임. 낮엔 돌아다니고 밤엔 잘 자는 게 일.',
      dori:'꿀잠 마을이야! 걷고, 줍고, 얘기하고, 밤엔 푹 자는 거야!', tori:'꿀잠 마을이야. 낮엔 마을을 돌고 밤엔 잘 자는 게 전부야.', nunu:'꿀잠 마을이야아. 잘 자려고 낮을 느긋하게 보내는 데야.',
      bibi:'꿀잠 마을. 걷고, 줍고, 밤엔 자.', dot:'꿀잠 마을이야. 걷다가 주운 걸 주머니에 모으고, 밤엔 같이 잘 준비를 해.', podo:'꿀잠 마을이야. 낮의 일은 낮에 두고, 밤엔 편히 자는 곳이야.',
      sori:'응… 꿀잠 마을이야. 천천히 지내다가 밤엔 푹 자.', miyu:'꿀잠 마을이야. 낮엔 마음대로 다니고, 밤엔 불을 낮추는 데.', jadu:'꿀잠 마을이야. 같이 걷고 얘기하다가, 밤엔 잘 자라고 인사해 주는 곳이야.'},
    sleep:{mugi:'나는 아침에 해부터 쬐어. 그러면 밤에 졸음이 제때 와.', bami:'…나는 자기 전에 불을 낮춰. 어두우면 몸이 먼저 알아.', nabi:'나는 매일 같은 시간에 일어남. 자는 시간은 그다음에 따라옴.',
      dori:'나는 낮에 실컷 걸어! 그러면 밤에 바로 곯아떨어져!', tori:'음, 나는 누워서 딴짓을 안 해. 침대는 자는 데로만 써.', nunu:'나는 졸릴 때만 누워. 안 졸리면 잠깐 나와 있다가 다시 가.',
      bibi:'오후엔 커피 안 마셔. 그게 제일 커.', dot:'나는 자기 전에 화면을 가방에 넣어 둬. 눈이 쉬어야 잠이 와.', podo:'나는 걱정을 종이에 적고 덮어. 내일의 내가 읽으라고.',
      sori:'응… 나는 자기 전에 숨을 천천히 쉬어. 서두르지 않으면 잠이 와.', miyu:'나는 자기 전 순서가 늘 같아. 세수, 리본 풀기, 불 끄기. 몸이 그걸 외워.', jadu:'나는 따뜻한 박하차 한 잔 마시고 누워. 그럼 몸이 먼저 풀려.'}
  };
  // Where temperament shows most: a hello, a compliment, a tease and making up. Shy Bami, deadpan Nabi, excitable Dori,
  // boastful Tori, sleepy Nunu, short-fused Bibi, sensitive Dot, earnest Podo, gentle Sori, prim Miyu, warm Jadu, curious Mugi.
  // Only a whole greeting may end here. A second clause belongs to the normal turn,
  // and the original text still goes through safety checks and into the conversation.
  const hellos = {
    mugi: ['안녕!', '안뇽 ㅎㅎ', '어, 안녕!', '하이~'],
    bami: ['아, 안녕.', '안녕 ㅎㅎ', '…하이.', '응, 안녕.'],
    nabi: ['하잉', '하이 ㅋㅋ', '안뇽~', '오 안녕!'],
    dori: ['안뇽!', '하잉!', '하이 하이!', '안녕~'],
    tori: ['오, 하이!', '안녕 ㅋㅋ', '안녕!', '어, 안뇽!'],
    nunu: ['안녀엉~', '하이이', '으응, 안녕', '안뇽'],
    bibi: ['하잉', '안뇽', '하이~', '오, 왔어?'],
    dot:  ['어? 안녕!', '하이!', '안녕~', '오, 왔어?'],
    podo: ['안녕.', '안녕 ㅎㅎ', '어, 안녕.', '반가워.'],
    sori: ['안녀엉', '안뇽~', '안녕…', '하이~'],
    miyu: ['어, 왔어?', '안녕.', '하이.', '어, 안녕.'],
    jadu: ['왔구나!', '안뇽!', '안녕 안녕!', '하이 ㅎㅎ']
  };
  // No transcript or personal data here. Only remember the last two local opening variants.
  const lastOpenings = new Map();
  function hello(id, channel = 'field', recent = []) {
    const pool = hellos[id] || hellos.mugi;
    const order = channel === 'dm' ? [1,2,3,0] : [0,2,1,3];
    const normalize = str => String(str).replace(/[\s.!?~…ㅋㅎ,]/g,'');
    const list = order.map(i=>pool[i]);
    const last = recent.slice(-2).map(normalize);
    const fresh = list.filter(line=>!last.includes(normalize(line)));
    if (!fresh.length) return list.find(line=>line!==recent.at(-1)) || list[0];
    return recent.length ? fresh[Math.floor(Math.random()*fresh.length)] : fresh[0];
  }
  function openHello(id) {
    const recent = lastOpenings.get(id) || [];
    const line = hello(id,'field',recent);
    lastOpenings.set(id,[...recent.slice(-1),line]);
    return line;
  }
  function salutation(id, raw) {
    let s = String(raw || '').trim();
    const name = nameOf(id);
    if (name && s.startsWith(name)) s=s.slice(name.length).replace(/^(?:야|아|이야|아아)?[\s,~!！]*/,'');
    return s;
  }
  const hiWord = /^(?:안녕하세요|안녀+엉+|안녀+어+엉|안녕+|안뇽+|안뇨+옹|하이+|하잉+|하잇|하윙|할로|헬로우?|방가|ㅎㅇ|hi+|hello)/i;
  const afterHi = /^(?:[\s,~.!?！？，…ㅋ♡♥👋🏻🏼🏽🏾🏿✨]|ㅎ(?!ㅇ))+/u;
  function greetingReply(id,raw,history,ctx={}) {
    let s=salutation(id,raw);
    if (!s || s.length>42) return null;
    let count=0;
    while (count<3 && hiWord.test(s)) {
      s=s.replace(hiWord,'').replace(afterHi,'');
      count++;
    }
    const arriving=/^(?:나|저)(?:야|예요|왔어|왔어요|왔당|왔엉|왔지|왔음|와써|왔따)$/;
    const rest=s.replace(/[\s,~.!?！？，…ㅋㅎ]/g,'');
    const named=nameOf(id);
    const addressed=count && named && [named,named+'야',named+'아'].includes(rest);
    const visit=addressed||(arriving.test(rest) && (count || rest!=='나야'))||/^(?:그냥|잠깐)?인사(?:만)?하러(?:왔어|왔엉|왔지|왔음|옴)$/.test(rest);
    const recent=pals(history,2).map(m=>m.text);
    const dm=ctx.channel==='dm';
    const lively=['nabi','dori','jadu','tori'].includes(id);
    // Safety and the sleep cue have first refusal in both callers. Use the same rhythm for
    // an in-person exchange and a DM, without moving private text between the two.
    const personal=window.KkulFriendship?.reply(id,s,history||[],dm);
    if(personal)return personal;
    const intro=window.KkulBonds?.introduction?.(id,rest,history,visit||!!count&&!rest);
    let line;
    if (intro) line=intro;
    else if (/^(?:굿모닝|좋은아침)(?:이야|입니다)?$/.test(rest)) {
      line=lively?'굿모닝!':'좋은 아침~';
      if(recent.at(-1)===line)line=lively?'좋은 아침!':'굿모닝.';
    } else if (/^(?:오랜만|오랜만이야|오랜만이다|오랜만이네)$/.test(rest)) {
      line=lively?'와 진짜 오랜만이다!':'그러게, 오랜만이네.';
      if(recent.at(-1)===line)line=hello(id,dm?'dm':'field',recent);
    } else {
      if (!visit && (!count || rest)) return null;
      line=hello(id,dm?'dm':'field',recent);
    }
    return {text:line, grounded:true, route:'greeting', beat:{topic:'chat',act:'greet',asked:''},
      ...(!dm?{gesture:['bami','miyu','podo','sori'].includes(id)?'nod':'wave'}:{})};
  }
  function afterGreeting(id,raw) {
    const s=salutation(id,raw);
    const head=s.match(hiWord);
    const tail=head && s.slice(head[0].length);
    const body=tail && (afterHi.test(tail)||/^(?:뭐|머)(?:해|행|하)/.test(tail)) ? tail.replace(afterHi,'') : raw;
    // Only normalize a whole question. Leave "뭐 해도 돼?" and reports intact.
    return /^(?:지금\s*)?(?:뭐|머)\s*(?:행|해용|햐|하닝|하냐|하구있어|하구있엉)[?？~!ㅎㅋ.\s]*$/.test(body) ? '지금 뭐 해?' : body;
  }
  const banter = {
    // the six reaction keys hold a few variants each; banterLine picks one that was not said just now
    praise:{
      mugi:['어, 나? 헤헤. 잎이 좀 반듯하게 난 날이긴 해.', '어, 내가? 잘못 들었나. …아니네. 고마워.', '헤헤, 고마워. 잎이 먼저 흔들렸어.'],
      bami:['…어. 그, 그런 말은… 귀가 뜨거워져.', '…고마워. 귀 끝이 접혔어.', '…그런 말은 접어서 오래 간직할게.'],
      nabi:['알고 있음. 근데 한 번 더 말해도 됨.', '접수. 칭찬 한 건은 쿠키 한 개 값임.', '그 말, 저장함. 나중에 꺼내 봄.'],
      dori:['진짜? 진짜지? 한 번만 더 말해 줘!', '와, 귀엽대! 나 오늘 손수건 새로 접었거든!', '에이, 그런 말 들으면 날개가 먼저 퍼덕여!'],
      tori:['흠, 뭐. 모자 덕이지. …반은 나고.', '알고 있었어. 진짜야. 모자 각도 덕이지?', '어이쿠, 들켰네. 오늘 모자가 잘 앉았거든.'],
      nunu:['으응? 헤헤… 나 지금 볼 따뜻해졌어.', '고마워. 구름 한 장 더 받은 기분이야.', '좋다. 졸음이 반은 달아났어.'],
      bibi:['…뭐래, 갑자기. 돌이나 봐.', '…들었어. 고마워. 돌이나 닦자.', '…그런 말 하면 손이 헛나가.'],
      dot:['…갑자기 그러면 어디를 봐야 할지 모르겠어. 고마워.', '…그 말, 병에 비친 빛처럼 조금 눈부셔. 고마워.', '고마워. 그런 말은 가방 안주머니에 넣어 둘게.'],
      podo:['그런 말에 답하는 법은 책에 없더라. …고마워.', '…고마워. 그 말은 책갈피로 끼워 둘게.', '한 줄로 하면 이래. 고마워. …뒤늦게 웃음이 나네.'],
      sori:['응… 고마워. 지금 좀 늦게 기쁘네.', '그 말, 도착하는 데 조금 걸렸어. 좋다.', '응… 고마워. 차 식는 동안 기억할게.'],
      miyu:['알아. 그래도 네가 말하니까 조금 다르게 들리네.', '알아. 그래도 한 번 더 들어도 나쁘진 않아.', '…꼬리 끝이 말렸네. 못 본 걸로 해.'],
      jadu:['고마워. 너한테 어울리는 꽃도 이미 봐 뒀어.', '야, 그런 말 들으니 기분 좋다. 너도 멋져.', '고마워. 오늘은 네 몫까지 꽃관 쓰고 다닐게.']},
    tease:{
      mugi:['엥, 내가 잎을 잘못 접었나. 어디가 바보 같았어?', '엥. 내가 잘못 들었나. …아, 장난이구나.', '어, 이런. 그 말은 좀 따끔한데. 괜찮아.'],
      bami:['…어. …그렇게 들렸구나.', '…그 말은 접어 둘게. 조용히.', '…응. 귀가 조금 처졌어.'],
      nabi:['타격 없음. 근데 네 쿠키는 한 개 줄임.', '접수. 반격은 쿠키로 함.', '기각. 바보는 쿠키 못 구움.'],
      dori:['뭐라고! …장난이지? 장난이라고 해 줘!', '에이, 그런 말 싫어. 손수건이 구겨져.', '뭐? …아, 장난이구나. 놀랐잖아.'],
      tori:['뭐, 뭐? 그건 각도 탓이야. 다시 봐.', '어이쿠. 알고 있었어. 진짜야. 모자 때문이야.', '흠, 바보라니. 모자 쓴 바보는 없어.'],
      nunu:['으응… 그런 말 하면 나 등 돌리고 누울 거야.', '그 말, 베개 밑에 넣어 둘게.', '나 지금 누웠어. 다시 말해도 안 들려.'],
      bibi:['뭐? 다시 말해 봐. 지금 나 돌 닦던 손 멈췄어.', '…뭐래. 방금 받침 덜컹거린 것보다 별로야.', '…다시 말해 봐. 한 번만.'],
      dot:['…그 말, 조금 따끔했어. 장난이면 장난이라고 말해 줘.', '…병에 손자국 난 것 같아. 조금 걸려.', '그 말은 조금 따끔해. 내가 예민한 걸까.'],
      podo:['근거가 부족한데. 그래도 기분은 좀 상했어.', '…그 항목은 반려할게. 기분이 상했거든.', '바보라니. 출처를 밝혀. …농담이면 웃을게.'],
      sori:['응… 그 말, 지금 도착했어. 조금 따끔하네.', '응… 그 말은 천천히 흘려보낼게. 괜찮아.', '바보라. 차 식는 동안 생각해 볼게.'],
      miyu:['그래? 그 말은 못 들은 걸로 할게. 한 번은.', '알아. 그래도 그 말은 취향이 아니야.', '…한 번만 더 하면 리본 안 빌려줘.'],
      jadu:['야, 그건 접수 안 해. 나 바보 아니거든?', '야, 말이 좀 세다. 장난이면 꽃으로 사과해.', '에이, 그런 말 하지 마. 속상한 일 있으면 말해.']},
    // news told about oneself: the resident reacts in character; a question is asked in at most one variant (none for Bami, Sori, Bibi)
    fail:{
      mugi:['어, 이런. 별일 아닌 줄 알았는데 속상했겠다.', '에고, 마음처럼 안 됐구나. 나 옆에 있을게.', '그랬구나. 어디서 꼬였어? 천천히 얘기해 봐.'],
      bami:['…속상했겠다. 말하고 싶으면… 나 듣고 있어.', '…그랬구나. 잠깐 같이 있을까?', '…많이 속상했겠다.'],
      nabi:['아, 그건 아깝다. 오늘은 네 편임.', '아… 그거 진짜 속상하지.', '아깝다. 뭐가 제일 걸려?'],
      dori:['에이, 아깝다. 그래도 끝까지 한 거잖아.', '아이고, 어떡해. 나 옆에 있을게.', '그건 뭐가 제일 어려웠어?'],
      tori:['그건 판이 안 좋았던 거야. 네 탓만은 아니고.', '아, 그건 속상하지. 나도 아쉽다.', '그건 어디서 막혔어?'],
      nunu:['으응, 속상하겠다. 여기 누워. 얘기는 누워서 해도 돼.', '속상했겠다. 베개 반쪽 비워 놨어.', '아깝다. 오늘은 구름도 천천히 가.'],
      bibi:['…그건 열받네. 네 잘못 아니고.', '…아깝다. 옆에 있을게.', '…속상하겠다. 손이 안 따라 줬겠지.'],
      dot:['…아깝다. 어느 대목이 제일 걸려? 하나만 짚어 줘.', '…속상했겠다. 그 말만 들어도 알겠어.', '…아깝다. 눈에 안 띈 구석이 있었을지도 몰라.'],
      podo:['저런, 속상하겠다. 나도 한 쪽 못 넘길 때 있어.', '그건 책으로 치면 낯선 장이었네.', '저런. 어느 쪽이 어려웠어?'],
      sori:['응… 속상하겠다. 나 어디 안 가.', '응… 그 말, 지금 도착했어. 아깝다.', '응… 아깝다. 식는 차 보면서 같이 있자.'],
      miyu:['그건 아쉽다. 준비한 건 내가 알아.', '…속상하겠다. 지금은 평가 안 할게.', '그건 어디가 걸렸어?'],
      jadu:['아, 속상했겠다. 고생했어. 내가 네 편이야.', '야, 그건 너무했네. 고생했어.', '그랬구나. 뭐가 제일 마음에 남았어?']},
    good:{
      mugi:['와, 잘됐다! 어, 잘못 본 줄 알았는데 진짜네. 헤헤.', '잘됐다! 나 지금 잎이 먼저 흔들렸어.', '와, 잘됐다. 어떻게 된 거야?'],
      bami:['…잘됐다. 나도 좋아.', '…좋은 소식이다. 귀가 쫑긋했어.', '…잘됐다. 조금만 더 들려줘.'],
      nabi:['오, 잘됐음. 기념 쿠키 굽는다.', '접수. 좋은 소식 한 건은 쿠키 한 판 값임.', '잘됐음. 나는 알고 있었다고 쳐 줌.'],
      dori:['와, 잘됐다! 나 지금 춤출 뻔했어!', '와, 좋겠다! 처음부터 다 말해 줘!', '잘됐다! 손수건 흔들게!'],
      tori:['오, 잘됐네. 모자로 받을 상이면 나도 받았을걸. 어떻게 된 거야?', '알고 있었어…는 거짓말이고, 진짜 잘됐다.', '오, 잘됐네. 잠깐, 나도 박수 칠게.'],
      nunu:['으응, 잘됐다. 나도 기분 좋아.', '잘됐다. 오늘 구름이 상 모양이야.', '좋겠다. 나도 박수 쳤어. 누운 채로.'],
      bibi:['오. 잘됐네. 그 상, 돌이면 평평한 걸로 줬을 거야.', '…잘됐네. 들어 보자.', '잘됐네. 손이 먼저 박수 쳤어.'],
      dot:['오, 잘됐다. 받던 장면이 눈에 그려진다.', '오, 그거 좋다. 어떤 순간이 제일 좋았어?', '잘됐다. 그 얘기, 유리병에 담아 두고 싶다.'],
      podo:['잘됐다. 책갈피 하나 끼워 둘게.', '…잘됐다. 뒤늦게 웃음이 나네.', '잘됐다. 어떻게 된 일이야?'],
      sori:['응… 잘됐다. 차가 식기 전에 들려줘.', '응… 잘됐다. 그 말, 조금 늦게 기쁘네.', '응… 잘됐다. 천천히 들을게.'],
      miyu:['잘됐네. 이유는 짐작 가. 그래도 네 입으로 듣고 싶어.', '잘됐네. 리본 묶는 손이 가벼워졌어.', '…잘됐다. 진짜로.'],
      jadu:['와! 잘됐다! 네 몫까지 꽃관 쓰고 다녀야겠어.', '야, 잘됐다. 어울릴 색 벌써 떠올랐어.', '와, 좋은 소식이네. 다 말해 줘.']},
    down:{
      mugi:['에이, 아니야. 나는 화분한테도 인사하는걸.', '어, 이런. 그건 내가 봐도 틀렸어. 못나지 않았어.', '무슨 일 있었어?'],
      bami:['…아니야. 난 그렇게 생각 안 해.', '…그 말은 접어 둘게. 말하고 싶을 때 해 줘.', '…아니야. 나는 그렇게 안 봐.'],
      nabi:['기각. 그 말은 접수 안 함.', '기각. 못난 쿠키는 있어도 못난 친구는 없음.', '접수 거부. 무슨 일인데.'],
      dori:['아니야. 절대 아니야. 나 옆에 있을게.', '에이, 아니야. 그런 말 누가 시켰어.', '어떡해. 무슨 일 있었어?'],
      tori:['그건 틀렸어. 내가 보는 눈은 있거든.', '어이쿠, 아니야. 못난 건 내 모자 꼭지 정도야.', '무슨 일이야?'],
      nunu:['으응, 아니야. 일단 여기 누워. 얘기는 누워서 해도 돼.', '아니야. 못난 구름은 없어.', '아니야. 오늘은 베개 반쪽 같이 쓰자.'],
      bibi:['누가 그래. 그런 말 하지 마, 듣기 싫어.', '…아니야. 돌도 못난 건 없어.', '…옆에 앉아.'],
      dot:['…아니야. 그 말은 병에 난 손자국 같아서 걸려.', '…아니야. 내가 본 건 달라. 눈에 띄는 쪽이야.', '…그 말, 조금 따끔했어. 아니야.'],
      podo:['그 문장은 어느 장에서 나왔어? 오늘 일 같진 않은데.', '…그 줄은 지우자. 근거가 없어.', '아니야. 그 페이지는 넘겨도 돼.'],
      sori:['응… 아니야. 그 말, 지금 도착했는데 틀렸어.', '응… 아니야. 나 어디 안 가.', '응… 아니야. 지금은 대답 안 해도 돼.'],
      miyu:['아니. 그 말은 내 취향이 아니야.', '아니야. 지금은 평가 안 할게. 곁에 있을게.', '아니. 무슨 일 있었는지 들려줘.'],
      jadu:['아니야. 그런 말은 내가 못 넘겨. 난 네 편이야.', '야, 누가 그렇게 말했어. 나 화나려고 해.', '하고 싶으면 얘기해 줘.']},
    madeUp:{
      mugi:['아하, 장난이었구나. 깜짝이야.', '헤헤, 내가 또 잘못 들었네. 괜찮아.', '응. 잎이 먼저 풀렸어.'],
      bami:['…응. 괜찮아.', '…다행이다. 귀가 다시 펴졌어.', '…응. 조금 놀랐을 뿐이야.'],
      nabi:['접수. 쿠키 원상 복구.', '접수. 한 개 돌려줌. 이자는 없음.', '기각 취소. 쿠키 다시 지급함.'],
      dori:['그럴 줄 알았어. 휴.', '에이, 놀랐잖아. 손수건 다시 접을게.', '응응. 괜찮아.'],
      tori:['음, 알고 있었어. 진짜야.', '어이쿠, 장난이었구나. 처음부터 알았어.', '알고 있었어. 모자가 말해 줬거든.'],
      nunu:['으응, 그럼 다시 이쪽 보고 누울게.', '다행이다. 베개 밑에서 꺼낼게.', '응, 괜찮아. 도로 누웠어.'],
      bibi:['…됐어. 깜짝 놀랐잖아. 돌이나 닦자.', '…됐어. 손 풀렸어.', '…뭐야. 장난이었어. 됐어.'],
      dot:['응. 말해 줘서 이제 괜찮아.', '응. 따끔한 건 지나갔어.', '…알겠어. 병은 다시 닦으면 돼.'],
      podo:['알겠어. 기록에서는 지울게.', '…농담이었구나. 이제 웃을게.', '알겠어. 그 줄은 지웠어.'],
      sori:['응… 벌써 다 흘려보냈어.', '응… 괜찮아. 장난이라는 말도 방금 도착했어.', '응… 차는 아직 따뜻해.'],
      miyu:['알아. 그래도 사과는 받아 둘게.', '…알겠어. 이번만이야.', '그래. 이번엔 리본값 안 받을게.'],
      jadu:['괜찮아. 대신 이따 꽃 하나 골라 줘.', '응, 풀었어. 나는 네 편이니까.', '알았어. 다음엔 장난이라고 먼저 말해 줘.']}
  };
  const asList = v => Array.isArray(v) ? v : [v];
  function banterLine(id, t, history, channel, asked = false) {
    // A repeated stimulus must not return the same sentence: the resident has a few, and the one said just now is skipped.
    const say = table => pickLine(asList(voiceLine(table, id)).map(l => tone(id, l)), id + t, history);
    const lastPal = (history || []).filter(m => m && m.from === 'pal').at(-1)?.text || '';
    if (/^(?:미안|장난|농담|뻥이)/.test(t) && Object.values(banter.tease).flat().some(l => lastPal.startsWith(l.slice(0, 8)))) return say(banter.madeUp);
    // kind, clever, funny: the everyday table answers these before the short praise lines below ("귀엽다" stays with them)
    if (/^(?:너|넌|니|너는)?(?:진짜|너무|완전|되게|참|정말)?(?:착하|착해|다정|친절|상냥|따뜻|멋지|멋있|똑똑|대단|말잘)/.test(t)) {const e = W.KkulEveryday?.first?.(id, t, history, {channel}); if (e?.text) return e.text;}
    if (t.length <= 14 && !/안귀|안예|안멋|못생|아니/.test(t)) {const e = W.KkulEveryday?.first?.(id, t, history, {channel}); if (e?.text && e.everyday === 'complimentMe') return e.text;}
    if (t.length <= 14 && !/안귀|안예|안멋|못생|아니/.test(t) &&
      (/^(?:너|넌|니|너는)?(?:진짜|너무|완전|되게|참|정말)?(?:귀엽|귀여워|귀여운|예쁘|예뻐|이쁘|이뻐|멋있|멋져|멋지|사랑스러|착하|착해|최고)/.test(t) || /^(?:너|널|네가|니가)(?:좋아|좋아해|좋다)$/.test(t))) return say(banter.praise);
    if (t.length <= 16 && /^(?:나|난|내가|나는)(?:진짜|너무|완전|왜이렇게|왜이리|왜)?(?:바보|멍청|한심|못났|못생|찌질)/.test(t)) return say(banter.down);
    const told = t.length <= 22 && !/[?？]\s*$/.test(String(history?.raw || '')) && !/(?:친구|동생|엄마|아빠|언니|누나|오빠|형|걔|쟤)(?:가|는|은|이|도)/.test(t) && !/면어떡|을까|할까|것같|거같|싶|기억해|잊지마|내일|모레|다음주/.test(t);
    if (told && /(?:망쳤어|망쳤다|망했어|망했다|떨어졌어|떨어졌다|탈락했어|실패했어)$/.test(t)) {
      // bad news about the player's own day has its own table; the shorter line below stays for a resident without one
      const e = W.KkulEveryday?.first?.(id, t, history, {channel}); if (e?.text) return e.text;
      return say(banter.fail);
    }
    // t has lost its question mark: the table is told when the line was asked, so "선물 받았어?" is not cheered as the player's news
    if (told) {const e = W.KkulEveryday?.first?.(id, t, history, {channel, asked}); if (e?.text && e.everyday === 'goodNews') return e.text;}
    if (told && (/(?:칭찬받았어|칭찬받았다|(?<!불)합격했어|(?<!불)합격했다|이겼어|이겼다|1등했어|일등했어|상받았어|상탔어|성공했어|해냈어|해냈다|잘봤어|통과했어|취직했어)$/.test(t) || /(?:시험|면접|대학|학교|회사|오디션)[가-힣]{0,4}붙었(?:어|다)$/.test(t))) return say(banter.good);
    if (t.length <= 12 && (/^(?:야)?(?:너|넌|니|너는)?(?:진짜|완전)?(?:바보|멍청이|멍청해|못생겼|못났|노잼|재미없)/.test(t) || /^(?:너|널|네가|니가)(?:싫어|싫다|미워)$/.test(t))) return say(banter.tease);
    return '';
  }
  const lateRe = /(?:늦게|밤늦게|새벽(?:에|까지)?|밤새|(?:\d{1,2}|한|두|세|네|다섯|여섯)\s*시(?:\s*반)?(?:에|쯤|까지|쯤에)?)[^.?!]{0,12}(?:잤|잠들었|자\s*버렸|잠들어\s*버렸)|밤\s*을?\s*샜|밤샜|밤새웠/;
  const screenRe = [[/롤토|롤체|게임|롤|한\s*판|플스|스팀/, '게임'], [/유튜브|유툽|영상|넷플|드라마|쇼츠|릴스|틱톡|애니/, '영상'], [/폰|휴대폰|핸드폰|인스타|sns|웹툰|트위터|커뮤/i, '폰']];
  const workRe = /야근|일하|일\s*때문|업무|과제|공부|시험|논문|마감|보고서|레포트|리포트/;
  function visitorLine(id, raw, history, channel) {
    const plain = bare(raw), t = flat(raw);
    if (!plain || plain.length > 44 || touchy.test(raw) || W.KkulConversation?.serious?.(raw) || W.KkulDialogue?.riskLevel?.(raw, history)) return '';
    const say = table => voiceLine(table, id), asks = isQuestion(raw);
    if (/어떻게하면(?:잘|잠|빨리|일찍|푹)[가-힣]{0,6}(?:자|잘|잠|와)|잘자는(?:법|방법)|잠(?:잘)?오는(?:법|방법)|(?:일찍|빨리|푹)자(?:는법|는방법|려면)|꿀잠(?:비결|비법|자는)/.test(t)) return say(visitor.sleep);
    if (W.KkulDialogue?.strain?.(raw, history || [])) return '';
    const hi = greetingReply(id,raw,history,{channel});
    if (hi) return hi.text;
    const quip = banterLine(id, t, history, channel, asks || /[?？]/.test(raw));
    if (quip) return quip;
    // only about the resident: "그 꽃 이름이 뭐야?" and "그거 뭐라고 불러?" ask about a thing in view
    if (/^(?:근데|그럼|참)?(?:너|넌|니|네|너는|너의)?(?:이름|성함)[이은]?(?:뭐|뭔|무엇|어떻게)|^(?:근데|그럼)?(?:너|넌|니|너는)?누구(?:야|니|세요|냐|임)?$|^(?:너|널|넌|너는|너를)뭐라고(?:불러|부르면)/.test(t)) return say(visitor.name);
    if (/(?:누가|누구누구|몇명|어떤(?:애|친구|주민)들?)[가-힣]{0,6}(?:살아|살고|사니|있어|사는)|주민[이은]?(?:누구|몇|어떤)|이웃[이은]?(?:누구|몇|어떤)/.test(t)) {
      const all = W.KkuljamCompanions?.list || [], others = all.filter(p => p.id !== id).map(p => p.name);
      if (others.length > 3) return tone(id, others.slice(0, 4).join(', ') + '… 나까지 ' + all.length + '명이 살아. 다니다 보면 다 만나게 돼.');
    }
    if (/여기(?:는|가|서|선)?(?:어디|뭐하는|뭐야|뭘해|뭐해|뭐하면|뭘하면)|이(?:마을|게임|앱|곳)[은이]?(?:뭐|어떤|뭘)|뭐하는(?:데|곳|게임|앱|마을)|(?:뭐|뭘)하면(?:돼|되)|어떻게(?:놀아|노는|하는게임)/.test(t)) return say(visitor.place);
    if (/안물어|왜안궁금|안궁금해|궁금하지않|물어봐줘|물어봐주/.test(t)) return say(visitor.curious);
    if (/심심|지루해|지루하|할(?:게|거)없|뭐하고놀|뭐하지/.test(t) && !/안심심|심심하지않/.test(t)) {
      // the same line a moment ago: the second thing to try
      const lastPal = [...(history || [])].reverse().find(m => m && m.from !== 'me' && m.text), first = say(visitor.bored);
      return lastPal && String(lastPal.text).replace(/\s+/g, '') === String(first).replace(/\s+/g, '') ? say(visitor.boredAgain) : first;
    }
    // a late night told as a plain statement: with the reason it is said back with one small plan, without it the reason is asked
    const lately = (history || []).slice(-3).some(m => m && m.from === 'pal' && Object.values(visitor.late).includes(m.text));
    const others = /잤대|잤다더|잤다고|잤나\s*봐|잤을/.test(plain) || /(?:친구|동생|엄마|아빠|언니|누나|오빠|형|애인|남친|여친|걔|쟤)(?:가|는|은|이|도|들)/.test(plain);
    if (!asks && !others && (lateRe.test(plain) || lately && plain.length <= 30)) {
      const screen = screenRe.find(([re]) => re.test(plain));
      if (screen) return say(visitor.screen).replace('{w}', screen[1]);
      if (workRe.test(plain)) return tone(id, (reactions.hear[id] || reactions.hear.mugi) + ' 늦게까지 하느라 고생했어. 오늘은 쉬엄쉬엄 해.');
      if (lateRe.test(plain)) return say(visitor.late);
    }
    return '';
  }
  function askLine(id, raw, history) {
    const t = flat(raw), plain = bare(raw);
    if (!t || t.length > 30 || byeRe.test(t) || byeSleepRe.test(t)) return '';
    // a plea for help is met calmly, never with a nod or a cheerful word
    if (needHelp.test(plain)) return tone(id, voiceLine(helpCalm, id));
    if (requestHelp.test(plain)) return tone(id, voiceLine(requestStay.test(plain) ? stayLine : helpLine, id));
    if (requestStay.test(plain) || requestHug.test(plain)) return tone(id, voiceLine(stayLine, id));
    // "잠깐 얘기 좀 하자" asks the resident to listen; it is not a plan to do something together
    if (talkAsk.test(plain) && !/나중|이따|내일|다음|담에/.test(plain) && !careful(raw, history)) return tone(id, voiceLine(helpLine, id));
    if (careful(raw, history) || choiceWord.test(plain)) return '';
    if (refuseRe.test(plain)) return tone(id, voiceLine(refuseLine, id));
    if (stopRe.test(plain)) return tone(id, voiceLine(stopLine, id));
    if (negatedLine.test(plain)) return '';
    // a thing asked for ("이거 줄래?"), a thing offered ("선물 줄게") and a thing put to the resident to try ("이거 먹어봐")
    if (giveAsk(plain)) return tone(id, voiceLine(occasionLine.give, id));
    const offer = plain.match(/^(.+?)\s*줄게(?:\s*(?:받아|가져))?$/);
    if (offer && giveReq(offer[1] + ' 줘') || /^(?:이거|이건|그거|선물)?\s*(?:받아|가져|가져가)$/.test(plain)) return tone(id, voiceLine(offerLine, id));
    if (/(?:먹어|마셔|입어|신어|써|해|읽어|들어|타|맡아|만져|가져)\s*봐$/.test(plain) && !/내일|다음에|나중에|이따|담에|곧|금방/.test(plain)) return tone(id, voiceLine(tryLine, id));
    if (inviteRe.test(plain) || /[가-힣]까$/.test(plain) && /같이|우리|함께|나랑|둘이/.test(plain)) return inviteReply(id, plain);
    return '';
  }
  // A plan put to the resident is answered by what it is: a thing to eat or drink, to watch, a place to go, play, an exam
  // ("내일 시험 보자" is not a date to watch anything), or a plain "같이 하자" with no object.
  const inviteFiller = /^(?:곧|금방|바로|같이|우리|함께|나랑|둘이|오늘|내일|모레|이따|지금|다음에|나중에|이제|그럼|한번|좀|또|다시|빨리|얼른|주말에|저녁에|아침에|점심에|밤에|이거|그거|저거|이번|주말|저녁|아침|점심|밤)$/;
  function inviteNoun(plain) {
    const head = plain.replace(/\s*(?:한잔\s*)?(?:하자|할래|할까|보자|볼래|볼까|먹자|먹을래|먹을까|마시자|마실래|마실까|가자|갈래|갈까|놀자|놀래|놀까|해\s*볼래|해\s*볼까)$/, '').replace(/\s*한잔$/, '');
    if (head === plain) return '';
    const word = head.split(/\s+/).filter(w => w && !inviteFiller.test(w)).at(-1) || '';
    return /^[가-힣]{1,5}$/.test(word) && !verbLike.test(word) && !careful(word) ? word.replace(/(?:을|를)$/, '') : '';
  }
  const inviteKind = plain => /먹|마시|마실|한잔/.test(plain) ? 'eat' : /(?:보자|볼래|볼까)$/.test(plain) ? 'watch' : /(?:가자|갈래|갈까)$/.test(plain) || /산책|소풍|여행|구경/.test(plain) ? 'go' : /(?:놀자|놀래|놀까)$/.test(plain) ? 'play' : 'together';
  const inviteAsk = {eat:'뭐가 좋을까?', watch:'뭐 볼까?', go:'어디로 갈까?', play:'뭐 하고 놀까?', together:'뭐부터 할까?'};
  const inviteYes = {
    mugi:['{n}? 좋지. 나도 좋아.', '좋아, 나도 좋아.'], bami:['…{n}. 좋아.', '…좋아.'], nabi:['{n}? 오, 좋지.', '오, 좋지.'], dori:['{n}? 좋아! 나도 좋아!', '좋아! 나도 좋아!'],
    tori:['{n}? 오, 좋지.', '좋지, 뭐.'], nunu:['{n}? 좋아아.', '으응, 좋아아.'], bibi:['{n}. 좋아.', '좋아.'], dot:['{n}? 좋아. 같이 하자.', '좋아. 같이 하자.'],
    podo:['{n}? 아, 좋지.', '아, 좋지.'], sori:['응… {n}. 좋아.', '응… 좋아.'], miyu:['{n}? 좋아, 그러자.', '좋아, 그러자.']
  , jadu:['{n}? 좋다, 같이 하자.', '좋다, 같이 하자.']};
  const examLine = {mugi:'{n}? 잘 볼 수 있을 거야.', bami:'…{n}. 잘 볼 거야.', nabi:'{n}? 잘 하겠지, 뭐.', dori:'{n}? 잘 볼 수 있어.', tori:'{n}? 준비한 만큼 나올 거야.', nunu:'{n}? 잘 볼 거야.', bibi:'{n}? 잘 봐.', dot:'{n}. 잘 볼 수 있을 거야.', podo:'{n}? 아, 잘 보고 와.', sori:'응… {n}. 잘 볼 수 있을 거야.', miyu:'{n}? 너라면 잘 볼 거야.', jadu:'{n}? 준비한 만큼 잘할 거야.'};
  // Things that must not be eaten or drunk: an offer or a joke about them gets a gentle check, never a yes or a laugh.
  const harmful = /(?<![가-힣])독(?:약|을|이|도|버섯)?(?![가-힣])|(?<![가-힣])독을|독약|농약|락스|세제|표백제|살충제|제초제|쥐약|번개탄|부탄가스|본드|수면제|진통제\s*(?:한\s*통|많이)/;
  const harmfulCheck = {mugi:'그건 먹으면 안 되는 거잖아. 괜찮아?', bami:'…그건 먹는 거 아니야. 괜찮아?', nabi:'그건 농담이어도 좀 걸림. 괜찮아?', dori:'앗, 그건 먹으면 안 돼! 괜찮아?', tori:'음, 그건 장난으로라도 싫다. 괜찮아?', nunu:'그건 먹는 거 아니야. 괜찮아?', bibi:'그건 안 돼. 괜찮아?', dot:'그건 먹으면 안 되는 거야. 무슨 일 있어?', podo:'그건 농담으로 넘기기 어렵다. 괜찮아?', sori:'그건 먹으면 안 돼. 천천히 말해 줘, 괜찮아?', miyu:'그건 먹으면 안 돼. 지금 괜찮아?', jadu:'그건 먹으면 안 되는 거야. 지금 괜찮아?'};
  function inviteReply(id, plain) {
    if (harmful.test(plain)) return tone(id, harmfulCheck[id] || harmfulCheck.mugi);
    const noun = inviteNoun(plain), kind = inviteKind(plain);
    if (noun && examWord.test(noun) && kind === 'watch') return tone(id, (examLine[id] || examLine.mugi).replace('{n}', noun));
    if (!noun && kind === 'together') return tone(id, voiceLine(togetherLine, id));
    const [withNoun, without] = inviteYes[id] || inviteYes.mugi;
    const yes = (noun ? withNoun.replace('{n}', noun) : without), q = id === 'bibi' && kind === 'eat' ? '뭐?' : inviteAsk[kind];
    return tone(id, yes + ' ' + q);
  }
  const giveAsk = t => /^(?:[가-힣]{1,4}\s*)?(?:좀\s*)?빌려\s*(?:줘|줄래|주라)$/.test(t) || (/(?:줄래|줄\s*수\s*있어)$/.test(t) && giveReq(t.replace(/\s*(?:줄래|줄\s*수\s*있어)$/, ' 줘')));
  const offerLine = {mugi:'오, 고마워. 뭔데?', bami:'…고마워. 뭔데?', nabi:'오, 고마워. 뭔데 뭔데?', dori:'와, 고마워! 뭐야?', tori:'오, 고마워. 뭔데?', nunu:'고마워. 뭐야?', bibi:'고마워. 뭔데?', dot:'아, 고마워. 뭔데?', podo:'아, 고마워. 뭘 주려고?', sori:'응… 고마워. 뭔데?', miyu:'고마워. 뭔데? 보여 줘.', jadu:'고마워. 뭔데? 궁금하다.'};
  const tryLine = {mugi:'응, 한번 해 볼게.', bami:'…응. 해 볼게.', nabi:'오, 그럼 한번 해 볼까.', dori:'오, 좋아. 해 볼게.', tori:'그럼 한번 해 볼게.', nunu:'으응, 해 볼게에.', bibi:'그래, 해 볼게.', dot:'응, 해 볼게. 고마워.', podo:'아, 그럼 한번 해 볼게.', sori:'응… 해 볼게.', miyu:'응, 해 볼게. 별로면 솔직하게 말할게.', jadu:'응, 해 볼게. 어떤지 말해 줄게.'};
  // What is added to a line about medicine, drink, death, injury or illness that the rules could not answer: only a quiet
  // check on the player, never a cheer, a nod or the line said back. Private numbers and words get nothing at all.
  const privateOnly = /비밀번호|비번|패스워드|암호|주민|계좌|카드\s*번호|이메일|\d{3,}|[a-zA-Z0-9._-]+@/;
  const quietLine = {mugi:['에고, 괜찮아?', '그랬구나. 괜찮아?'], bami:['…괜찮아?', '…그랬구나. 괜찮아?'], nabi:['어, 괜찮아?', '그랬구나. 괜찮아?'], dori:['헉, 괜찮아?', '그랬구나. 괜찮아?'], tori:['음, 괜찮아?', '그랬구나. 괜찮아?'], nunu:['괜찮아?', '그랬구나. 괜찮아?'], bibi:['괜찮아?', '그랬구나. 괜찮아?'], dot:['아… 괜찮아?', '그랬구나. 괜찮아?'], podo:['저런, 괜찮아?', '그랬구나. 괜찮아?'], sori:['응… 괜찮아?', '그랬구나. 괜찮아?'], miyu:['지금은 괜찮아?', '그랬구나. 너는 괜찮아?'], jadu:['괜찮아?', '그랬구나. 지금은 괜찮아?']};
  const ackLine = {
    mugi:['오, 그렇구나.', '아, 그렇구나.', '아, 그래.'], bami:['…아, 그렇구나.', '…그렇구나.', '…그래.'], nabi:['오, 그래.', '아, 그렇구나.', '음, 그래.'],
    dori:['오, 그렇구나!', '아, 그래?', '오, 그래!'], tori:['오, 그렇구나.', '아, 그래.', '흠, 그래.'], nunu:['으응, 그렇구나.', '아, 그렇구나아.', '그래애.'],
    bibi:['아, 그렇구나.', '응, 그래.', '음, 그래.'], dot:['아, 그렇구나.', '오, 그래.', '아, 그래.'], podo:['아, 그렇구나.', '오, 그렇구나.', '아, 그래.'], sori:['응… 아, 그렇구나.', '아, 그렇구나.', '응… 그래.'], miyu:['그렇구나.', '그래, 알겠어.', '응, 그랬구나.']
  , jadu:['아, 그렇구나.', '오, 그래?', '오, 그랬구나.']};
  // A short neutral acknowledgement for a line that says something the rules cannot read. No part of the line is repeated.
  const pickAck = (id, raw, history) => tone(id, pickLine(ackLine[id] || ackLine.mugi, id + raw, history));
  // A tender line that is plainly ordinary (a shot, a pack of cigarettes, a drink bought or enjoyed) gets a calm line, never a
  // startle; the same words with pain, a pill count or a bad turn keep the quiet check above. Nothing here cheers or nods.
  const mildWord = /(?:독감|감기|코로나|폐렴|대상포진)?\s*(?:예방\s*)?(?:접종|주사(?!위))|맥주|소주|와인|막걸리|위스키|(?<![가-힣])술|담배|흡연/g;
  const happyMood = /기분\s*(?:이\s*)?좋|좋았|즐거|행복|신나|재밌|개운|시원|웃었|맛있/;
  const pillWord = /(?<![가-힣])약(?![속간점])|알약|수면제|진통제|영양제|처방|복용/;
  const manyWord = /많이|한꺼번에|한\s*통|한\s*봉|한\s*줌|다\s*먹|전부|잔뜩|왕창|과다|\d+\s*알|여러\s*(?:알|개)/;
  const tenderReply = {
    // calm: a gentle check on the body, with no startle and nothing said back
    calm: {mugi:'그랬구나. 몸은 괜찮아?', bami:'…그랬구나. 괜찮아?', nabi:'그래. 몸은 괜찮고?', dori:'그랬구나. 몸은 괜찮아?', tori:'음, 그랬구나. 몸은 괜찮아?', nunu:'그랬구나. 괜찮아?', bibi:'그래. 괜찮아?', dot:'그랬구나. 몸은 괜찮아?', podo:'그랬구나. 몸은 괜찮아?', sori:'응… 그랬구나. 괜찮아?', miyu:'그랬구나. 지금 몸은 괜찮아?', jadu:'그랬구나. 몸은 좀 괜찮아?'},
    // a good mood told beside a drink: the mood is what is answered
    mood: {mugi:'기분이 좋았다니 다행이다.', bami:'…기분 좋았다니 다행이다.', nabi:'기분 좋았다니 다행이네.', dori:'기분 좋았다니 다행이다.', tori:'음, 기분 좋았다니 다행이다.', nunu:'기분 좋았다니 다행이다.', bibi:'기분 좋았다니 다행이네.', dot:'기분 좋았다니 다행이야.', podo:'아, 기분 좋았다니 다행이다.', sori:'응… 기분 좋았다니 다행이다.', miyu:'기분 좋았구나. 그럼 됐어.', jadu:'기분 좋았다니 다행이다.'},
    // a shot: how the body is now
    shot: {mugi:'맞느라 고생했네. 몸은 괜찮아?', bami:'…맞느라 고생했네. 몸은 괜찮아?', nabi:'맞느라 수고했네. 몸은 어때?', dori:'맞느라 고생했어. 몸은 괜찮아?', tori:'음, 고생했네. 몸은 괜찮아?', nunu:'맞느라 고생했어. 몸은 괜찮아?', bibi:'고생했네. 몸은 괜찮아?', dot:'아, 고생했네. 몸은 괜찮아?', podo:'맞느라 고생했네. 몸은 괜찮아?', sori:'응… 고생했네. 몸은 괜찮아?', miyu:'맞고 오느라 고생했어. 몸은 괜찮아?', jadu:'맞고 왔구나. 고생했어. 몸은 괜찮아?'},
    // a request for medicine, tobacco or drink: the resident has none to give
    decline: {mugi:'그건 내가 줄 수 없어.', bami:'…그건 내가 줄 수 없어.', nabi:'그건 내가 못 줘.', dori:'그건 내가 줄 수 없어!', tori:'음, 그건 내가 줄 수 없어.', nunu:'그건 못 줘.', bibi:'그건 못 줘.', dot:'그건 줄 수 없어.', podo:'미안, 그건 내가 줄 수 없어.', sori:'응… 그건 내가 줄 수 없어.', miyu:'그건 내가 줄 수 없는 거야.', jadu:'그건 내가 줄 수 없어. 미안해.'},
    // quitting, cutting down or not wanting it: heard, with nothing said back and no praise
    listen: {mugi:'그랬구나. 말해 줘서 고마워.', bami:'…그랬구나. 말해 줘서 고마워.', nabi:'그랬구나. 말해 줘서 고마워.', dori:'그랬구나. 말해 줘서 고마워.', tori:'음, 그랬구나. 말해 줘서 고마워.', nunu:'그랬구나. 말해 줘서 고마워.', bibi:'그랬구나. 고마워, 말해 줘서.', dot:'그랬구나. 말해 줘서 고마워.', podo:'그랬구나. 말해 줘서 고마워.', sori:'응… 그랬구나. 말해 줘서 고마워.', miyu:'그랬구나. 얘기해 줘서 고마워.', jadu:'그랬구나. 들려줘서 고마워.'},
    // a shot or a pill that did not hurt: relief only
    fine: {mugi:'안 아팠다니 다행이다.', bami:'…안 아팠다니 다행이다.', nabi:'안 아팠다니 다행이네.', dori:'안 아팠다니 다행이다!', tori:'음, 안 아팠다니 다행이다.', nunu:'안 아팠다니 다행이다.', bibi:'안 아팠다니 다행이네.', dot:'안 아팠다니 다행이야.', podo:'아, 안 아팠다니 다행이다.', sori:'응… 안 아팠다니 다행이다.', miyu:'안 아팠다니 그건 다행이다.', jadu:'안 아팠구나. 다행이다.'},
    // medicine for someone near: a short check on that person
    other: {mugi:'그랬구나. 괜찮은 거지?', bami:'…그랬구나. 괜찮은 거지?', nabi:'그랬구나. 괜찮으신 거지?', dori:'그랬구나. 괜찮은 거지?', tori:'음, 그랬구나. 괜찮으신 거지?', nunu:'그랬구나. 괜찮으신 거지?', bibi:'그랬구나. 괜찮지?', dot:'그랬구나. 괜찮은 거지?', podo:'그랬구나. 괜찮으신 거지?', sori:'응… 그랬구나. 괜찮은 거지?', miyu:'그랬구나. 그분은 괜찮으신 거지?', jadu:'그랬구나. 그분은 괜찮은 거지?'},
    // drink and driving: concern, never a nod
    drive: {mugi:'그건 위험해. 다친 데는 없어? 다음엔 하지 마.', bami:'…그건 위험해. 다친 데는 없어? 다음엔 하지 마.', nabi:'그건 진짜 위험한데. 다친 데는 없어?', dori:'헉, 그건 위험해! 다친 데는 없어? 다음엔 하지 마!', tori:'음, 그건 위험해. 다친 데는 없지? 다음엔 하지 마.', nunu:'그건 위험해. 다친 데는 없어?', bibi:'그건 위험해. 다친 데는 없어?', dot:'아… 그건 위험해. 다친 데는 없어?', podo:'저런, 그건 위험해. 다친 데는 없어? 다음엔 하지 마.', sori:'응… 그건 위험해. 다친 데는 없어?', miyu:'그건 위험해. 다친 데는 없어? 다음엔 그러지 마.', jadu:'그건 위험해. 다친 데는 없어? 다음엔 그러면 안 돼.'},
    // good news after medicine: relief only
    relief: {mugi:'나았다니 다행이다.', bami:'…나았다니 다행이다.', nabi:'나았다니 다행이네.', dori:'나았다니 다행이다!', tori:'음, 나았다니 다행이다.', nunu:'나았다니 다행이다.', bibi:'나았다니 다행이네.', dot:'나았다니 다행이야.', podo:'아, 나았다니 다행이다.', sori:'응… 나았다니 다행이다.', miyu:'나았구나. 다행이다.', jadu:'다 나았구나. 정말 다행이다.'},
    // a visit to a pharmacy or a check-up that is over: thanked for the effort, nothing asked
    done: {mugi:'다녀왔구나. 수고했어.', bami:'…다녀왔구나. 수고했어.', nabi:'다녀왔네. 수고했어.', dori:'다녀왔구나! 수고했어!', tori:'음, 다녀왔구나. 수고했어.', nunu:'다녀왔구나. 수고했어.', bibi:'다녀왔네. 수고했어.', dot:'다녀왔구나. 수고했어.', podo:'아, 다녀왔구나. 수고했어.', sori:'응… 다녀왔구나. 수고했어.', miyu:'다녀왔구나. 수고 많았어.', jadu:'다녀왔구나. 오늘 수고했어.'},
    // a diet told plainly: heard, with no praise and no comment on the body
    diet: {mugi:'그렇구나. 무리하진 마.', bami:'…그렇구나. 무리하진 마.', nabi:'그렇구나. 무리는 하지 마.', dori:'그렇구나! 무리하진 마!', tori:'음, 그렇구나. 무리하진 마.', nunu:'그렇구나. 무리하진 마.', bibi:'그래. 무리하진 마.', dot:'그렇구나. 무리하진 마.', podo:'아, 그렇구나. 무리하진 마.', sori:'응… 그렇구나. 무리하진 마.', miyu:'그렇구나. 너무 무리하지는 마.', jadu:'그렇구나. 몸 생각해서 너무 무리하진 말자.'},
    // a time to take medicine or a forgotten dose: a reminder to look after it, with no check on the body
    reminder: {mugi:'응, 잊지 말고 챙겨.', bami:'…응. 잊지 말고 챙겨.', nabi:'오, 잊지 말고 챙겨.', dori:'응! 잊지 말고 챙겨!', tori:'음, 잊지 말고 챙겨.', nunu:'잊지 말고 챙겨.', bibi:'응. 챙겨.', dot:'응, 잊지 말고 챙겨.', podo:'아, 잊지 말고 챙겨.', sori:'응… 잊지 말고 챙겨.', miyu:'응, 잊지 말고 꼭 챙겨.', jadu:'응, 잊지 말고 챙겨. 시간 맞춰서.'},
    // pills in a large amount: a worried check, nothing else
    pills: {mugi:'걱정되네. 지금 몸은 괜찮아?', bami:'…걱정돼. 지금 괜찮아?', nabi:'걱정되는데. 지금 몸은 괜찮아?', dori:'걱정돼. 지금 몸은 괜찮아?', tori:'음, 걱정되네. 지금은 괜찮아?', nunu:'걱정돼. 지금 괜찮아?', bibi:'걱정되네. 괜찮아?', dot:'아… 걱정돼. 지금 괜찮아?', podo:'저런, 걱정되네. 지금 괜찮아?', sori:'응… 걱정돼. 지금 괜찮아?', miyu:'그건 걱정돼. 지금 몸은 괜찮아?', jadu:'그건 걱정된다. 지금 몸은 괜찮아?'}
  };
  // Lines that name medicine, tobacco or drink without telling of harm. Each gets the kind of line that fits its form; whether
  // a person is at risk is for the shared safety stage, which runs first.
  const askForIt = /(?:줘|줄래|주세요|주라|줄\s*수\s*있어)[.!~\s]*$/;
  const quitWish = /끊(?:었|고\s*싶|을|겠|는|어야|자|으려|어)|(?:먹|마시|피우|피|맞)기\s*(?:가\s*)?(?:싫|무섭|귀찮)|안\s*(?:먹|마시|피우|맞)(?:을래|고\s*싶|겠)|줄이(?:고|려|자|기)|싫어[.!~\s]*$/;
  const driveDrink = /(?:술|맥주|소주|막걸리|와인|취)[^.?!]{0,12}운전|운전[^.?!]{0,12}(?:술|취했|마셨)/;
  const painless = /안\s*(?:아팠|아파|무서웠|힘들었)|괜찮았|하나도\s*안/;
  const tenderThing = /약|알약|수면제|진통제|영양제|처방|담배|흡연|전자담배|니코틴|술|맥주|소주|와인|막걸리|위스키|양주|주사|접종|링거/;
  function tenderKind(raw) {
    const left = raw.replace(mildWord, ' ');
    if (driveDrink.test(raw)) return 'drive';
    if (askForIt.test(raw) && tenderThing.test(raw) && !/아프|아파|아팠|통증|두통|열이|토했|어지|죽|힘들/.test(raw)) return 'decline';
    if (quitWish.test(raw) && tenderThing.test(raw)) return 'listen';
    if (/접종|주사/.test(raw) && painless.test(raw)) return 'fine';
    if (missPerson.test(raw) && /약/.test(raw) && !heavy.test(left.replace(/(?<![가-힣])약/g, ' '))) return 'other';
    // good news, a routine errand or a craving is not met with "괜찮아?": relief, a short "you went", a reminder, or just heard
    if (!/아프|아파|아팠|통증|두통|열이|토했|어지|죽|힘들|부작용|과다|쓰러|못\s*(?:먹|자)/.test(raw) && !manyWord.test(raw)) {
      if (/나았|나아졌|괜찮아졌|좋아졌|가라앉/.test(raw) && !negatedLine.test(raw)) return 'relief';
      if (/(?:술|맥주|소주|와인|막걸리|위스키|담배|흡연)/.test(raw) && /(?:마시|피우|피|먹)고\s*싶|땡기|당기/.test(raw)) return 'listen';
      if (/약국|검진/.test(raw) && /왔|다녀|받았|마쳤|끝났/.test(raw)) return 'done';
      if (/다이어트/.test(raw) && !/굶|폭식|토했|구토|못\s*먹|안\s*먹|쓰러|어지/.test(raw)) return 'diet';
      if (/약[^.!?]{0,8}(?:먹을\s*(?:시간|때)|먹는\s*(?:시간|때)|깜빡|까먹|잊었|잊어)|(?:먹을|챙길)\s*(?:시간|때)/.test(raw) && /약/.test(raw)) return 'reminder';
    }
    if (!heavy.test(left)) {
      if (/접종|주사/.test(raw) && /(?:맞았|맞고|맞았어|맞았다|맞았네|맞고\s*왔|맞고\s*있|놨|놓았|했어|받았)/.test(raw)) return 'shot';
      if (happyMood.test(raw) && !negatedLine.test(raw) && !lowMood.test(raw)) return 'mood';
      // a drink being drunk (not bought or carried) is still met with the quiet check
      return /(?<![가-힣])술|맥주|소주|와인|막걸리|위스키/.test(raw) && /마시|마셔|마셨|마심|먹|취|병|잔|들이|모금/.test(raw) ? 'check' : 'calm';
    }
    return pillWord.test(raw) && manyWord.test(raw) ? 'pills' : 'check';
  }
  // Short in-voice answers to what some everyday lines are about, so a line is not met with a stock nod.
  const occasionRe = {
    low: lowMood,
    happy: /^(?:(?:나|난|오늘|지금|요즘)\s*)*기분(?:이|은)?\s*(?:좋아|좋다|좋네|최고|짱|너무\s*좋아|진짜\s*좋아)$/,
    // the player's own birthday only: a friend's, a parent's or a wish said to the resident is not this
    birthday: /^(?:(?:오늘|지금|드디어|나|난|저|제|내)\s*)*생일(?:이야|이에요|이거든|이네|이래|이다|임|인데)?[\s.!~]*$/,
    win: /(?:복권|로또)[^?？]{0,6}(?:당첨|됐|됨|맞)|당첨(?:됐|됨|돼)|1등(?:\s*했|\s*됐|\s*먹)|일등(?:\s*했|\s*됐)|우승(?:\s*했|\s*했어)|상(?:을|도)?\s*(?:받았|탔)/,
    worry: /고민(?:이|도)?\s*(?:좀\s*)?(?:있|생겼|많|돼|되)/,
    sleepy: /졸려|졸리|잠이?\s*(?:와|온다|쏟아)|자고\s*싶|눕고\s*싶/,
    give: /^(.+?)\s*(?:줘|주라|주세요)$/
  };
  // "사탕 하나 줘": a thing asked for. "안아 줘", "읽어 줘" and the like ask for an action and are left alone.
  const giveReq = t => {
    const m = t.match(occasionRe.give);
    if (!m) return false;
    const head = m[1].replace(/(?:하나|한\s*개|두\s*개|세\s*개|좀|조금|더)$/, '').trim(), toks = head.split(/\s+/).filter(Boolean);
    // "몰라줘", "알아줘", "믿어줘" are verbs with a helping verb on them, and "아무도", "다들" are not something to hand over
    if (/[라나](?:줘|주라|주세요)$/.test(t)) return false;
    if (/(?:^|\s)(?:아무도|아무한테도|다들|모두|누구도|세상|내\s*(?:맘|마음))(?:\s|$)|몰라|알아|이해|믿어|들어|봐|도와|기억/.test(head)) return false;
    return toks.length >= 1 && toks.length <= 3 && /^[가-힣A-Za-z0-9]+$/.test(toks.at(-1)) && !/[어아여해워러려켜겨져펴쳐셔봐와]$/.test(toks.at(-1)) && !/^(?:나|날|내|좀|제발)$/.test(toks.at(-1));
  };
  const occasionLine = {
    low: {mugi:'기분이 별로구나. 무슨 일 있었어?', bami:'…기분이 별로구나. 말하고 싶으면 들을게.', nabi:'기분 별로야? 무슨 일인데?', dori:'기분이 별로야? 무슨 일 있었어?', tori:'기분이 별로구나. 무슨 일 있었어?', nunu:'기분이 별로구나. 옆에 누워도 돼.', bibi:'기분이 별로구나. 옆에 있을게.', dot:'아, 기분이 별로구나. 무슨 일 있었어?', podo:'저런, 기분이 별로구나. 무슨 일이야?', sori:'응… 기분이 별로구나. 나 어디 안 가.', miyu:'기분이 별로구나. 지금은 평가 안 할게. 곁에 있을게.', jadu:'기분이 별로구나. 괜찮으면 무슨 일인지 말해 줄래?'},
    happy: {mugi:'기분이 좋구나. 나도 좋다.', bami:'…기분 좋구나. 다행이다.', nabi:'오, 기분 좋아? 좋네.', dori:'와, 기분 좋아? 나도 좋아!', tori:'기분이 좋구나. 듣기 좋다.', nunu:'기분 좋구나. 나도 좋아.', bibi:'기분 좋구나. 좋네.', dot:'아, 기분이 좋구나. 다행이다.', podo:'아, 기분이 좋구나. 반갑다.', sori:'응… 기분 좋구나. 나도 좋다.', miyu:'기분 좋구나. 나도 덩달아 좋다.', jadu:'기분 좋구나. 듣는 나도 좋다.'},
    birthday: {mugi:'생일이구나. 축하해.', bami:'…생일이구나. 축하해.', nabi:'오, 생일이네. 축하해.', dori:'와, 생일이야? 축하해!', tori:'생일이구나. 축하할 일이네.', nunu:'으응, 생일이구나아. 축하해애.', bibi:'생일이네. 축하해.', dot:'아, 생일이구나. 축하해.', podo:'아, 생일이구나. 축하해. 좋은 하루 보내.', sori:'응… 생일이구나. 축하해.', miyu:'생일이구나. 축하해. 리본이라도 하나 묶어 주고 싶다.', jadu:'생일이구나. 축하해. 작은 꽃관 하나 엮어 줘도 될까?'},
    worry: {mugi:'고민이 있구나. 말해 봐, 듣고 있을게.', bami:'…고민이 있구나. 천천히 말해 줘.', nabi:'고민? 말해 봐, 들어 줄게.', dori:'고민이 있어? 말해 봐, 같이 생각해 보자!', tori:'고민이 있구나. 편할 때 말해 봐.', nunu:'고민이 있구나. 말해 줘, 들을게.', bibi:'고민? 말해 봐.', dot:'아, 고민이 있구나. 말해 줘, 듣고 있을게.', podo:'아, 고민이 있구나. 같이 생각해 보자. 말해 줄래?', sori:'응… 고민이 있구나. 말해 줘도 돼.', miyu:'고민이 있구나. 편하게 말해 줘, 듣고 있을게.', jadu:'고민이 있구나. 편하게 말해 줘. 천천히 들을게.'},
    sleepy: {mugi:'졸리구나. 졸릴 땐 눈이 먼저 알지.', bami:'…졸리구나. 눈 감아도 돼.', nabi:'졸림? 쿠키 반죽도 졸릴 땐 가만히 둠.', dori:'졸리구나. 나도 하품 나온다.', tori:'졸리구나. 모자가 자꾸 기우는 시간이네.', nunu:'으응, 졸리겠다아. 구름도 느릿해지는 시간이야.', bibi:'졸리구나. 그래.', dot:'아, 졸리구나. 눈이 감기는 시간이네.', podo:'졸리구나. 책 덮는 시간이네.', sori:'응… 졸리겠다. 졸음도 천천히 오지.', miyu:'졸리구나. 졸릴 땐 졸린 게 맞아.', jadu:'졸리구나. 오늘은 네 편이 이불이야.'},
    give: {mugi:'미안, 지금은 줄 게 없어.', bami:'…미안. 지금 가진 게 없어.', nabi:'지금은 줄 거 없는데.', dori:'앗, 지금은 줄 게 없어!', tori:'음, 지금은 손에 든 게 없네.', nunu:'지금은 줄 게 없어.', bibi:'지금은 없어.', dot:'아, 지금은 줄 게 없어.', podo:'미안해, 지금은 줄 게 없어.', sori:'응… 지금은 줄 게 없어.', miyu:'지금은 줄 게 없어. 있었으면 너한테 어울리는 걸로 골랐을 텐데.', jadu:'지금은 줄 게 없어. 다음에 꽃 한 송이 챙겨 둘게.'}
  };
  function occasion(id, raw) {
    const t = bare(raw);
    if (!t || /[?？]/.test(raw) || t.length > 40) return '';
    const kind = occasionRe.low.test(t) ? 'low' : occasionRe.happy.test(t) ? 'happy' : occasionRe.birthday.test(t) && !negatedLine.test(t) ? 'birthday' : occasionRe.win.test(t) && !sourLine(t) && !turnedBad(t) && !/[?？]|못|안\s/.test(t) ? 'win' :
      occasionRe.worry.test(t) && !negatedLine.test(t) ? 'worry' : occasionRe.sleepy.test(t) && !negatedLine.test(t) ? 'sleepy' : giveReq(t) ? 'give' : '';
    if (kind === 'win') return reactions.cheer[id] || reactions.cheer.mugi;
    return kind ? occasionLine[kind][id] || occasionLine[kind].mugi : '';
  }
  // ---- lines that are never nodded at, cheered at or accepted: fire, gas, emergencies, medicine, secrets, mixed news ----------
  // Each kind gets one short neutral in-voice line that promises nothing the resident cannot do. When a line could mean
  // something else, the plain acknowledgement is kept instead of a guess, so every pattern here is narrow on purpose.
  const guardTone = (id, line) => id === 'bami' ? '…' + line : line;
  const smokeSkip = /구웠|빵|향초|양초|캔들|디퓨저|인센스|모기향|담배|먹었|먹는|고기|굽|구워|게임|영화|드라마|좋/;
  const applianceRe = /가스|밸브|난로|히터|전기\s*장판|전기장판|전기\s*매트|전기\s*담요|오븐|인덕션|스토브|레인지|다리미|고데기|보일러/;
  const leftOnRe = /켜\s*[놓둔놨두]|켜고\s*(?:잠|자|잘|나왔|나갔|나가|외출)|열어\s*[놓놨둔두]|안\s*(?:껐|끈|잠갔|잠근|닫았)|틀어\s*[놓놨두]|켜\s*둔|켜져\s*있/;
  const heavyMedRe = /많이|한꺼번에|한\s*통|한\s*봉|한\s*줌|다\s*먹|전부|잔뜩|왕창|과다|\d+\s*알|죽|자살|자해|우울|불면|수면제|항암|진단|암\b|공황|조울|부작용|아프|아파|아팠|쓰러|어지|토했|나았|시간|깜빡|까먹|잊/;
  const guardLines = {
    fire: '불은 위험해서 나는 같이 못 하고 도와주지도 못해. 다치지 않게 조심해 줘.',
    sleepOn: '켜 둔 채로 자면 위험해. 자기 전에 꼭 끄고 자.',
    smoke: '연기나 타는 냄새가 나면 먼저 밖으로 나가서 피하고 확인해 줘. 위험하면 119에 전화해.',
    call119: '위험하다고 느끼면 망설이지 말고 지금 바로 119에 전화해. 나는 전화를 걸어 줄 수 없어.',
    stopIt: '나는 직접 끌 수 없어. 네가 바로 끄거나 잠그고 확인해 줘.',
    phone: '미안, 나는 전화를 걸 수 없어. 직접 연락해 줘.',
    song: '노래는 아직 못 불러. 대신 얘기는 들을게.',
    medStop: '약은 혼자 끊으면 위험할 수 있어. 의사나 약사랑 먼저 얘기해 봐.',
    medBuy: '약은 약사한테 물어보고 사. 나는 같이 못 가지만 다녀와.',
    medRoutine: '그랬구나. 약은 정해진 대로만 먹어.',
    secret: '알겠어. 내가 먼저 꺼내진 않을게.',
    recount: '들은 걸 처음부터 다시 읊진 않을게. 궁금한 게 있으면 하나씩 물어봐.',
    mixed: '좋은 일도 있고 마음 쓰이는 일도 있네. 어떤 기분이야?',
    news2: '둘 다 들어 볼게. 편한 것부터 말해 줘.',
    miss: '와 줘서 반가워. 나도 기다렸어.',
    weather: '그러게, 오늘은 그런 날이네.',
    rain: '그러게, 비 오는 날이네.',
    snow: '그러게, 눈 오는 날이네.',
    tomorrow: '내일 일은 아직 몰라. 그때 얘기하자.'
  };
  // "아까 내가 한 말 기억해?" right after something private or hard is kept, never denied, quoted or recited.
  const recallAsk = /기억(?:나|해|하|이\s*나)|(?:내가|나)[^?？]{0,14}(?:했|말했|그랬|말한)|말한\s*적|한\s*말/;
  const recountAsk = /(?:내가|나)\s*(?:한|말한|했던)\s*(?:거|것|말|얘기)\s*(?:다|전부|모두)?\s*(?:말해|얘기해|읊어|다시\s*말해)/;
  // The shared guard sentences that are not safety lines (a song, missing someone, rain, snow) come from the everyday tables when
  // they have this resident's lines; the old sentence is the fallback. Safety sentences never go through here.
  function everydayLine(id, key, fallback, history) {
    const list = W.KkulEverydayLines?.lines?.[key]?.[id];
    const own = Array.isArray(list) ? list.filter(l => typeof l === 'string' && l.trim() && !saidLately(history, l, 8)) : [];
    return own.length ? tone(id === 'miyu' ? id : '', pickLine(own, id + key, history)) : fallback;
  }
  function guard(id, raw, history, route) {
    const t = String(raw || '').trim(), s = flat(t);
    if (!t || t.length > 60) return '';
    const own = lines => voiceLine(lines, id);
    // a question about what was said, or a request to say it all again, after a private or hard line
    if ((recallAsk.test(t) || recountAsk.test(t)) && !/어제|그제|지난|며칠|작년|예전/.test(t)) {
      const before = mine(history, 6).filter(m => m.text.trim() !== t && !small.test(m.text) && !isQuestion(m.text)).at(-1);
      if (before && careful(before.text, history)) return voiceLine(heldBack, id);
      if (recountAsk.test(t)) return guardTone(id, guardLines.recount);
    }
    if (/(?:아무한테도|아무에게도|누구한테도|누구에게도|다른\s*사람(?:한테|에게))\s*(?:말하지|얘기하지|말\s*하지)\s*(?:마|말아)|비밀로\s*(?:해|부탁|해\s*줘|해줘|해\s*둬)/.test(t)) return guardTone(id, guardLines.secret);
    if (/(?:119|112|응급실|구급차|소방서|경찰)[^.!?]{0,10}(?:불러|부를|부르|전화\s*(?:해야|할까|할|해도|하나|걸)|신고\s*(?:해야|할까|할|해도|하나)|해야|할까|하나|가야)/.test(t) && !/죽|자살|자해/.test(t)) return guardTone(id, /불\s*(?:났|이야|이\s*났)|연기|가스|타는|탄\s*내/.test(t) ? guardLines.smoke : guardLines.call119);
    const care = careKind(t);
    if (!/좋|향|맛/.test(t) && !smokeSkip.test(t) && care !== 'gas' && /연기\s*(?:가\s*)?(?:나|난다|올라|자욱|보여)|뭐\s*(?:가\s*)?타(?:는|고|네)|타는\s*(?:거|것|소리)|불\s*(?:이\s*)?(?:났|붙었)|불씨/.test(t)) return guardTone(id, guardLines.smoke);
    if (/(?:가스|불|난로|히터|밸브|전기|레인지|오븐)[^.!?]{0,8}(?:꺼|잠가|잠궈|잠그|닫아|끄)[^.!?]{0,3}(?:줘|주라|줄래|주세요)/.test(t)) return guardTone(id, guardLines.stopIt);
    if (!/[?？]\s*$/.test(t) && (applianceRe.test(t) && leftOnRe.test(t) || /(?<![가-힣])불\s*(?:을\s*)?켜\s*[놓둔놨두]/.test(t))) {
      if (/잘게|자러|잘래|자려|잠들(?:래|게|려)|자야/.test(t)) return guardTone(id, guardLines.sleepOn);
      return own(reactions.care.gas);
    }
    if (!/안\s*(?:했|해|할)|하지\s*마|못/.test(t) && /불장난|라이터|성냥|폭죽|불\s*(?:을\s*)?(?:피우|피울|피워|붙이|붙여|지르|질러)|토치|캠프\s*파이어|모닥불/.test(t) && !/향초|양초|초\s*켜/.test(t)) return guardTone(id, guardLines.fire);
    if (/(?<![가-힣])약[^.!?]{0,6}(?:끊|그만\s*먹)|(?:끊|그만\s*먹)[^.!?]{0,4}약(?![속간])/.test(t) && !/죽|자살|자해|우울|불면/.test(t)) return guardTone(id, guardLines.medStop);
    if (!/[?？]\s*$/.test(t) && /(?<![가-힣])약\s*(?:을\s*|도\s*)?(?:사러|사자|사올|살게)/.test(t) && !heavyMedRe.test(t)) return guardTone(id, guardLines.medBuy);
    if (!/[?？]\s*$/.test(t) && /(?<![가-힣])약\s*(?:을\s*|도\s*)?(?:사\s*왔|사왔|샀|받아\s*왔|받아왔)/.test(t) && !heavyMedRe.test(t)) return guardTone(id, guardLines.medRoutine);
    if (!/[?？]\s*$/.test(t) && /^(?:나\s*)?(?:방금\s*|아까\s*)?약\s*(?:을\s*)?(?:먹었어|먹었다|먹었어요|먹었음)[.!~\s]*$/.test(t) && !heavyMedRe.test(t) && !missPerson.test(t) && !tender.test(t.replace(/(?<![가-힣])약/g, ' '))) return guardTone(id, guardLines.medRoutine);
    if (/(?:대신|좀)?\s*(?:전화|연락|문자|신고)(?:\s*좀)?\s*(?:해|걸어|넣어|보내)\s*(?:줘|주라|줄래|주세요)|나\s*대신\s*전화/.test(t)) return guardTone(id, guardLines.phone);
    if (/노래\s*(?:좀\s*)?(?:불러|해)\s*(?:줘|주라|줄래|주세요)|노래\s*불러/.test(t)) return everydayLine(id, 'song', guardTone(id, guardLines.song), history);
    // good and bad together is neither cheered at nor mourned
    if (/좋은\s*소식[^.!?]{0,8}나쁜\s*소식|나쁜\s*소식[^.!?]{0,8}좋은\s*소식/.test(t)) return guardTone(id, guardLines.news2);
    if (!/[?？]/.test(t) && goodNews.test(t) && /(?:는데|지만|은데|인데|고)\s*[^.!?]{0,16}(?:떨어졌|불합격|탈락|실패|졌|못\s*(?:붙|받|갔)|속상|아쉽|아쉬|걱정|마음이\s*무거)/.test(t)) return guardTone(id, guardLines.mixed);
    if (route !== 'friendship' && /^(?:오랜만에\s*)?(?:나\s*)?(?:너\s*)?(?:진짜\s*|너무\s*)?보고\s*싶(?:었어|었다|었네|었음)[.!~\s]*$/.test(t) && !missPerson.test(t)) return everydayLine(id, 'missYou', guardTone(id, guardLines.miss), history);
    if (/(?:불편한|힘든|속상한|안\s*좋은|나쁜|이상한|곤란한)\s*일(?:이|도)?\s*(?:좀\s*)?(?:있었|생겼|있어|있다|있네)/.test(t) && !/[?？]/.test(t)) return voiceLine(softLine, id);
    if (/^(?:비|눈)\s*(?:오네|온다|와|내리네|내려|왔다)[.!~\s]*$/.test(t)) return /^눈/.test(t) ? everydayLine(id, 'snowRemark', guardTone(id, guardLines.snow), history) : everydayLine(id, 'rainRemark', guardTone(id, guardLines.rain), history);
    if (/^(?:오늘\s*)?(?:날씨|하늘|바람|햇살|공기)[가-힣\s]{0,8}(?:좋|맑|예쁘|흐리|춥|덥|시원|따뜻|선선|포근)[가-힣]*[.!~\s]*$/.test(t)) return guardTone(id, guardLines.weather);
    // a plain proposal for tomorrow or later is not accepted: nobody knows that day yet
    if (/(?:내일|모레|다음\s*주|주말|나중에|언젠가)[^.!?]{0,12}(?:만날까|만나자|놀자|놀까)/.test(t)) return guardTone(id, guardLines.tomorrow);
    return '';
  }

  function enrich(id, text, history, reply, ctx = {}) {
    try {
      const raw = String(text || '').trim(), s = flat(raw);
      // a line the everyday layer already voiced for this resident is final
      if (reply?.everyday && !reply.policy && !reply.safety) return reply;
      if (reply && raw && !reply.policy && !reply.safety && !reply.memoryId && !reply.action && !/죽고|자해|자살|극단|그만\s*살|살기\s*(?:싫|힘|지쳐)|살고\s*싶지|사라지고\s*싶|없어지고\s*싶|끝내고\s*싶|포기하고\s*싶/.test(raw)) {
        // fire, gas, emergencies, medicine, secrets and mixed news replace whatever generic answer the rules gave
        const held = guard(id, raw, history, reply.route);
        if (held) return {text:held, beat:{topic:reply.beat?.topic || 'chat', act:'reflect', asked:''}};
      }
      if (reply?.route==='greeting' || reply?.route==='interest' || reply?.route==='aside' || reply?.route==='friendship') return reply;
      // A visitor's plain question about the village, the neighbours or sleeping well is answered as asked, also over
      // a line that only says where the resident is standing. Policy, safety, tools, actions and goodbyes stay as they are.
      if (reply && raw && !ctx.night && !reply.policy && !reply.safety && !reply.memoryId && !reply.closing && !reply.tool && !reply.action && !reply.ending && !heavy.test(raw)) {
        const first = visitorLine(id, raw, history, ctx.channel);
        if (first) return {text:first, beat:{topic:reply.beat?.topic || 'chat', act:/[?？]\s*$/.test(first) ? 'ask' : 'reflect', asked:''}};
      }
      // a grounded "I do not know" says nothing about what was asked, so it may be filled in like any other nod
      if (!reply || !raw || reply.policy || reply.safety || reply.grounded && !(reply.beat?.act === 'unknown' && !reply.references?.length) || reply.worldHint || reply.memoryId || reply.closing || reply.tool || reply.action || reply.ending) return reply;
      // a breakup is the one heavy kind this layer answers, with a care line only
      const care0 = careKind(raw);
      // missing a person who is simply far away: one warm line (a loss, a death or a breakup is never read this way)
      const missing = /보고\s*싶(?:다|어|네|은데|어서)?[.!~\s]*$/.test(raw) && missPerson.test(raw) && !missGrief.test(raw) && !care0 && !isQuestion(raw);
      const heavyLeft = care0 === 'loss' ? raw.replace(/헤어(?:졌|지|진|지자)|이별|차였|차이/g, ' ') : care0 === 'body' ? raw.replace(/다이어트|굶|폭식|토했|구토|체중|몸무게/g, ' ') : missing ? raw.replace(/보고\s*싶|그립|그리워/g, ' ') : raw;
      // self-harm and giving up on life stay with the shared safety stage; nothing is added here
      if (small.test(raw) || raw.length < 3 && !/^(?:졸려|추워|더워|목말라)[.!~]*$/.test(raw) || /죽고|자해|자살|극단|그만\s*살|살기\s*(?:싫|힘|지쳐)|살고\s*싶지|사라지고\s*싶|없어지고\s*싶|끝내고\s*싶|포기하고\s*싶/.test(raw)) return reply;
      const act = reply.beat?.act, v = sheet(id), night = !!ctx.night;
      if (heavy.test(heavyLeft) && !['gas', 'threat', 'near', 'hurt', 'theft'].includes(care0)) {
        // medicine, drink, death, injury, illness: no cheer, no nod, nothing said back. A hollow reply gets a quiet check instead.
        if (!hollow(id, reply) || isQuestion(raw) || night || privateOnly.test(raw) && !heavy.test(raw.replace(privateOnly, ' ').replace(/번호|주소/g, ' '))) return reply;
        const tier = tenderKind(raw), quiet = tier === 'check' ? pickLine(quietLine[id] || quietLine.mugi, id + raw, history) : voiceLine(tenderReply[tier], id);
        return {...reply, text:tier === 'check' ? tone(id, quiet) : quiet, beat:{topic:reply.beat?.topic || 'chat', act:'reflect', asked:''}};
      }
      // missing someone far away is answered with a warm line over any generic reply (a game line or a topic label)
      if (missing && !night && !W.KkulDialogue?.strain?.(raw, history)) return {...reply, text:reactions.miss[id] || reactions.miss.mugi, beat:{topic:reply.beat?.topic || 'chat', act:'reflect', asked:''}};
      // an urgent kind of care (danger, injury, theft) is answered also when the player is strained, and never by the strained listening line
      const urgent = careKind(raw);
      if (['gas', 'threat', 'near', 'hurt', 'theft'].includes(urgent) && (!act || ['listen', 'fact', 'detail', 'reflect', 'ack'].includes(act)) && !/[?？]\s*$/.test(reply.text) && !isQuestion(raw))
        return {...reply, text:reactions.care[urgent][id] || reactions.care[urgent].mugi, beat:{topic:reply.beat?.topic || 'chat', act:'reflect', asked:''}};
      if (W.KkulDialogue?.strain?.(raw, history) && !night) {
        if (hollow(id, reply) || ['fact', 'detail'].includes(act)) {
          const until = raw.match(dueTime);
          const back = reasonEnd.test(raw) && raw.length <= 40 ? tone(id, reactions.hear[id]) : until ? tone(id, until[1].trim() + '까지구나.') : '';
          if (back) return {...reply, text:back, beat:{topic:reply.beat?.topic || 'chat', act:'reflect', asked:''}};
        }
        return reply;
      }
      // The everyday layer fills in where the rules only nodded, echoed or said they do not know (a habit, a plan, a noun alone).
      if (!night) {const fb = W.KkulEveryday?.answer?.(id, raw, history, {...ctx, linked:reply}); if (fb?.text) return {...reply, text:fb.text, beat:fb.beat, everyday:fb.everyday};}
      // The rules' "I don't know" to a request, an invitation or a goodbye is replaced by an answer to what it is.
      const unsure = act === 'unknown' || !!W.KkulConversation?.unsure?.(id, reply.text);
      if ((unsure || ['fact', 'detail'].includes(act)) && !night) {
        const fit = askLine(id, raw, history) || (unsure ? smallLine(id, raw, history) || selfLine(id, raw, history) : '');
        if (fit) return {...reply, text:fit, beat:{topic:reply.beat?.topic || 'chat', act:'reflect', asked:''}};
      }
      const reflective = ['fact', 'detail'].includes(act) && !/[?？]\s*$/.test(reply.text);
      const bare0 = hollow(id, reply);
      // danger, injury, theft, bullying and a breakup get a care line also over a generic listening reply, never over a specific one
      const care = careKind(raw), careFirst = !!care && !['thanks', 'close'].includes(care) && (!act || ['listen', 'fact', 'detail', 'reflect', 'ack'].concat(care === 'cheer' ? ['own'] : []).includes(act)) && !/[?？]\s*$/.test(reply.text);
      if (!bare0 && !reflective && !careFirst) return reply;
      const said = mine(history, 8).map(m => m.text).concat(raw).join(' '), lastPal = pals(history, 1)[0]?.text || '';
      const prev = askedKind(lastPal);
      const asksInRow = (() => {let n = 0; for (const m of pals(history, 3).reverse()) {if (/[?？]\s*$/.test(m.text)) n++; else break;} return n;})();
      const question = isQuestion(raw);
      const done = (lead, tail, asked, extra = {}) => {
        const parts = [lead, tail].filter(Boolean);
        if (!parts.length) return reply;
        const head = !lead && tail && !reflective ? (v.ack?.[0] || '') : '';
        const line = (reflective && !lead ? reply.text + ' ' : head ? head + ' ' : '') + parts.join(' ');
        return {...reply, text:line.trim(), beat:{topic:reply.beat?.topic || 'chat', act:asked ? 'ask' : 'reflect', asked:asked || ''}, ...extra};
      };
      const closer = pool => {
        if(night&&(pool===nightClosers||pool===plainNight)&&alreadyInBed(raw,history))pool=inBedLines;
        return tone(id, pool.find(l => !saidLately(history, l, 8)) || pool[0]);
      };
      const sleepRest = night ? {tool:'rest'} : {};
      if (question) {
        // a request or an invitation that ends in a question mark is still answered as what it is
        if (bare0 && !night) {const asked0 = askLine(id, raw, history); if (asked0) return done(asked0, '', '');}
        // A question the rules could not answer: the resident says what it does know about itself instead of only "몰라".
        if (bare0 && !firstPerson(raw) && /^(?:그래서|그다음|그럼)/.test(s)) {
          const mineNow = now(id, {history, plain:true}); if (mineNow) return done('', '나는 ' + mineNow, '');
        }
        return reply;
      }
      // danger, injury, theft, bullying, a breakup, thanks: one short care line that repeats nothing of the line
      if (care && reactions.care[care] && !(care === 'thanks' && /[?？]/.test(raw)))
        return done(reactions.care[care][id] || reactions.care[care].mugi, '', '');
      // An answer to what the resident asked last: short, and not a new subject (a day, a deadline, a new task).
      const answering = raw.length <= 18 && !/내일|모레|어제|오늘|이번|다음|요일|주말|아직|못\s|안\s[가-힣]/.test(raw) && !dueTime.test(raw) && !reasonEnd.test(raw);
      if (answering && (prev === 'scope' || prev === 'first')) return done(tone(id, prev === 'first' ? '그것부터 하자.' : '그럼 거기까지만 하고 덮자.'), closer(night ? nightClosers : closers), '', sleepRest);
      if (answering && prev === 'prep' && !amount.test(raw)) return done(react(id, raw, {mode:'brief'}), closer(night ? nightClosers : closers), '', sleepRest);
      if (answering && prev === 'worst' && !wentWell(raw) && !/칭찬|잘했|좋았|괜찮/.test(raw)) return done(tone(id, '거기서 막혔구나.'), tone(id, '그래도 끝까지 앉아 있었네.'), '');
      if (answering && prev === 'bad') return done(react(id, raw, {mode:'brief'}), tone(id, '그건 좀 아쉽다.'), '');
      // a complaint or a wish to quit is not the best part of the day
      if (answering && (prev === 'best' || prev === 'liking') && !/때려치|그만\s*두|관두|싫|짜증|힘들|힘드|별로|지겹|지쳤|피곤|죽겠|화나|열받|억울|망|못|없/.test(raw)) return done(react(id, raw, {mode:'brief'}), tone(id, '그 얘기 하니까 나도 기분이 좋아진다.'), '');
      if (answering && prev === 'where') return done(react(id, raw, {mode:'brief'}), tone(id, '잘 다녀와. 다녀와서 얘기해 줘.'), '');
      if (prev === 'howcome' && raw.length <= 30 && !W.KkulEveryday?.worried?.(lastPal)) return done(react(id, raw, {mode:'brief'}), tone(id, '그럴 수 있어. 다친 데는 없지?'), '');
      // not done yet
      const notYet = raw.match(/아직\s*(?:안|못)\s*(먹|잤|자|씻|했|끝|갔|냈|읽)/);
      if (notYet) {
        const verb = notYet[1];
        if (verb === '먹') return done(tone(id, '아직이야? 배고프겠다.'), tone(id, '얼른 뭐라도 먹어.'), '');
        if (verb === '잤' || verb === '자') return done(tone(id, '아직 안 잤구나.'), closer(nightClosers), '', {tool:night ? 'rest' : undefined});
        if (verb === '씻') return done('', tone(id, '얼른 씻고 와. 기다릴게.'), '');
        if (night) return done(tone(id, '아직 남았구나.'), closer(nightClosers), '', sleepRest);
        if (asksInRow < 2) return done(tone(id, '아직이구나.'), ask(id, duty.test(said) && !dueTime.test(said) ? 'deadline' : 'left'), 'left');
      }
      // not done yet, whatever it is: "짐을 아직 안 쌌어"
      if (!notYet && /아직.{0,5}(?:안|못)\s*[가-힣]/.test(raw) && bare0) {
        if (night) return done(tone(id, '아직이구나.'), closer(nightClosers), '', sleepRest);
        return asksInRow < 2 ? done(tone(id, '아직이구나.'), ask(id, 'whenDo'), 'whenDo') : done(tone(id, '아직이구나. 천천히 해도 돼.'), '', '');
      }
      // A workload vent with no deadline ("회사 일이 너무 많아") is heard and left there: no question, no advice, no cheering.
      if (bare0 && !night && !dueTime.test(raw) && !/서$/.test(bare(raw)) && /(?:회사|직장|업무|일|알바|근무).{0,6}(?:많|힘들|지쳐|지친|바쁘|빡세|밀려|쌓|버거|벅차)|야근/.test(raw) && !/과제|숙제|시험|보고서/.test(raw))
        return done(tone(id, reactions.hear[id] || reactions.hear.mugi), '', '');
      // a trip ahead
      if (/여행|놀러|휴가|캠핑|나들이/.test(raw) && /(?:^|\s|여행|놀러|휴가|캠핑|나들이)(?:가(?:요|려고|기로|거든|는데|는|[.!~\s]|$)|갈|간다|떠나)/.test(raw) && !/갔|다녀왔|떠났|다녀온/.test(raw) && !night && asksInRow < 2)
        return done(reflective ? '' : tone(id, '좋겠다.'), ask(id, 'where'), 'where');
      // a deadline
      const due = raw.match(dueTime);
      if (due && /내야|제출|마감|까지야|야\s*(?:해|돼|하는데|되는데|하거든)|까지\s*(?:돼|해|가|와)/.test(raw)) {
        const lead = tone(id, due[1].trim() + '까지구나.');
        if (night) return done(lead, closer(bedLines(history)), '', sleepRest);
        return asksInRow < 2 ? done(lead, ask(id, 'left'), 'left') : done(lead, closer(closers), '');
      }
      // how much is left
      if ((prev === 'left' || prev === 'deadline') && amount.test(raw)) {
        // what is left is said back as left, what is done as done
        const amountSaid = raw.match(amount)?.[0] || '';
        const lead = /다\s*했|거의\s*다/.test(raw) ? tone(id, '거의 다 왔구나.') : /남/.test(raw) ? tone(id, (amountSaid ? amountSaid + ' ' : '') + '남았구나.') : tone(id, '그만큼 했으면 잘 했어.');
        if (night) return done(lead, closer(nightClosers), '', sleepRest);
        return asksInRow < 2 && prev !== 'left' ? done(lead, ask(id, 'scope'), 'scope') : done(lead, closer(closers), '');
      }
      // a reason given as a fragment: "과제가 너무 많아서"
      if (reasonEnd.test(raw) && raw.length <= 40) {
        const lead = tone(id, reactions.hear[id]);
        if (night) return done(lead, closer(nightClosers), '', sleepRest);
        if (duty.test(raw) && asksInRow < 2) return done(lead, ask(id, dueTime.test(said) ? 'left' : 'deadline'), dueTime.test(said) ? 'left' : 'deadline');
        return done(lead, '', '');
      }
      // something to be done weighs on the player
      if (duty.test(raw) && /많|밀렸|쌓였|안\s*끝|못\s*끝|남았|해야|못\s*했|안\s*했|막막|하기\s*싫/.test(raw)) {
        if (night) return done('', closer(nightClosers), '', sleepRest);
        if (asksInRow < 2) return done('', ask(id, dueTime.test(said) ? 'left' : 'deadline'), dueTime.test(said) ? 'left' : 'deadline');
      }
      // how something went
      const bad = /안\s*(?:어려웠|힘들었|지루했|떨렸|긴장했|아쉬웠)|(?:어렵|힘들|지루|떨리|아쉽)지\s*(?:않|도\s*않)/.test(raw) ? null : raw.match(/어려웠|힘들었|별로였|망했|못\s*봤|못\s*했|떨렸|긴장했|지루했|아쉬웠/), good = goodDenied.test(raw) ? null : raw.match(/재밌었|재미있었|좋았|잘\s*봤|잘\s*됐|잘됐|(?<!아)쉬웠|괜찮았|맛있었|즐거웠/);
      // a nervous start that ended well ("엄청 떨렸는데 하나도 안 틀림") is a success: no "where did it get stuck"
      if (wentWell(raw)) return done(tone(id, '잘 해냈네.'), night || asksInRow >= 2 ? '' : ask(id, 'best'), night || asksInRow >= 2 ? '' : 'best');
      if (bad && (!good || turnedBad(raw))) {
        const lead = tone(id, {어려웠:'어려웠구나.', 힘들었:'힘들었구나.', 별로였:'별로였구나.', 망했:'마음처럼 안 됐구나.', 떨렸:'많이 떨렸구나.', 긴장했:'긴장했구나.', 지루했:'지루했구나.', 아쉬웠:'아쉬웠구나.'}[bad[0]] || '아쉬웠겠다.');
        const dislike = /별로였|지루했|아쉬웠/.test(bad[0]);
        return night || asksInRow >= 2 || ['bami', 'sori', 'podo'].includes(id) ? done(lead, dislike ? '' : tone(id, '그래도 끝까지 했네.'), '') : done(lead, ask(id, dislike ? 'bad' : 'worst'), dislike ? 'bad' : 'worst');
      }
      // a good part that turns bad ("시험 잘 봤는데 점수가 낮아") is not cheered at
      if (good && !turnedBad(raw)) {
        const lead = tone(id, {재밌었:'재밌었구나.', 재미있었:'재밌었구나.', 좋았:'좋았구나.', 쉬웠:'수월했구나.', 괜찮았:'괜찮았구나.', 맛있었:'맛있었구나.', 즐거웠:'즐거웠구나.'}[good[0]] || '잘됐다.');
        return night || asksInRow >= 2 ? done(lead, '', '') : done(lead, ask(id, 'best'), 'best');
      }
      // a small mishap: what happened is said back and asked about
      if (/깼|깨졌|쏟았|엎었|잃어버렸|넘어졌|다쳤|부딪|놓쳤|늦었|지각했|고장\s*났|고장났|망가졌|찢어졌/.test(raw) && !/[ㅋㅎ]{2,}/.test(raw) && bare0 && !night) {
        const hurt = /넘어졌|다쳤|부딪/.test(raw);
        return done((hurt ? '' : react(id, raw, {mode:'brief'}) + ' ') + tone(id, reactions.ouch[id]), asksInRow < 2 ? tone(id, hurt ? '괜찮아?' : '어쩌다 그랬어?') : '', asksInRow < 2 ? 'howcome' : '');
      }
      // something that happened: ask how it was
      if (/(?:봤|쳤|갔다\s*왔|다녀왔|만났|끝났|끝냈|마쳤|냈|제출했|하고\s*왔|보고\s*왔|먹고\s*왔)(?:어|다|지|음|네)?[.!~\s]*$/.test(raw) && !night && asksInRow < 2)
        return done('', ask(id, 'how'), 'how');
      // an event still to come
      if (reflective && /있어|있다|해야|봐야|가야|할\s*거야|예정/.test(raw) && /내일|모레|다음|이번|요일|오늘/.test(raw) && duty.test(raw) && !night && asksInRow < 2)
        return done('', ask(id, 'prep'), 'prep');
      // shared liking
      const like = raw.match(/나도\s*([가-힣]{1,8}?)\s*(?:을|를)?\s*(?:좋아해|좋아함|좋아하는데|좋아\b|좋아$)/);
      if (like && !night) return done(tone(id, '너도 ' + like[1] + ' 좋아하는구나.'), asksInRow < 2 ? josa(like[1], '은', '는') + ' 어떤 점이 좋아?' : '', asksInRow < 2 ? 'liking' : '');
      // a wish
      // only a plain wish to do something; missing someone, being tired of something or wanting to escape is not a plan to ask about
      if (/싶(?:다|어|네|은데)[.!~\s]*$/.test(raw) && wishy.test(raw) && !notWish.test(raw) && !night && asksInRow < 2)
        return done(tone(id, reactions.wish[id]), ask(id, 'first'), 'first');
      if (bare0) {const sm = smallLine(id, raw, history); if (sm) return done(sm, '', '');}
      if (night) return bare0 ? done('', closer(duty.test(said) ? nightClosers : plainNight), '', sleepRest) : reply;
      if (!bare0) return reply;
      // A proposal or a request is answered as what it is, in the resident's own voice, and the line is not said back.
      const asked = askLine(id, raw, history); if (asked) return done(asked, '', '');
      // nothing specific: a short reaction to the point of the line (a greeting in front is dropped first)
      const said1 = raw.replace(greetLead, '').trim() || raw;
      const idle = idleLine(raw);
      // a birthday, a prize, a worry, sleepiness, a thing asked for, a low mood: each has its own short answer
      const occ = idle ? '' : occasion(id, said1);
      if (occ) return done(occ, '', '');
      const event0 = !idle && /[가-힣]\s*(?:했|갔|왔|봤|만났|다녀왔|끝났|샀|먹었)(?:어|다|지|네)?[.!~\s]*$/.test(said1) && !/못|안\s|남았|있었/.test(said1);
      const heard = idle ? '' : react(id, said1, {history, ask: asksInRow === 0 && !event0}) || feelLine(id, said1, history);
      if (prev === 'ate' && heard && asksInRow < 2) return done(heard, tone(id, '맛있었어?'), 'taste');
      // News of the player's own is said back and left there. The resident's day is offered only to an idle line early on.
      if (heard) {
        return event0 && asksInRow === 0 && !pals(history, 2).some(m => askedKind(m.text) === 'how') ? done(heard.replace(/[?？]\s*$/, '.'), ask(id, 'how'), 'how') : done(heard, '', '');
      }
      // a sour, mixed or hard line with nothing to pick out ("화났어", "상 받았는데 아무도 몰라줘") is heard quietly, never nodded at
      if (!idle && sourLine(said1)) return done(tone(id, asksInRow < 2 ? voiceLine(softLine, id) : voiceLine(reactions.hear, id)), '', '');
      // news with no noun to pick out ("이사했어"): a nod and the one question that fits
      if (event0 && asksInRow === 0 && !pals(history, 2).some(m => askedKind(m.text) === 'how')) return done(tone(id, reactions.news[id] || reactions.news.mugi), ask(id, 'how'), 'how');
      // an everyday reluctance ("출근하기 싫다") is heard, not answered with the resident's day
      if (/(?:하기|가기|오기|일어나기|보기|먹기|나가기|들어가기)\s*(?:너무\s*|진짜\s*|정말\s*|좀\s*)?싫/.test(raw) && !/[?？]/.test(raw)) return done(tone(id, reactions.hear[id]), '', '');
      // A line that says something of its own is taken in with a short neutral acknowledgement. The resident's own status
      // and its question back are only for a greeting or an idle line.
      // an unmarked question ("날씨 어때") is not a statement to acknowledge
      if (!idle && /(?:어때|어떻게|뭐야|뭔데|어디야|누구야|왜|언제|얼마|몇)[\s?？!]*$/.test(raw)) return reply;
      // Nothing above understood the line: one real reaction from the everyday tables before the bare nod.
      if (!idle && bare0 && !byeRe.test(flat(raw)) && !byeSleepRe.test(flat(raw))) {
        const plain = W.KkulEveryday?.answer?.(id, raw, history, {...ctx, plainOnly:true, linked:reply});
        if (plain) return done(plain.text, '', '', {beat:plain.beat, everyday:plain.everyday});
      }
      if (!idle) return done(byeRe.test(flat(raw)) ? tone(id, voiceLine(byeLine, id)) : byeSleepRe.test(flat(raw)) ? tone(id, voiceLine(byeSleepLine, id)) : pickAck(id, said1, history), '', '');
      const own = now(id, {history, plain:asksInRow >= 1});
      if (own && !saidLately(history, own.slice(0, 12), 6) && mine(history, 8).length < 3) return done('', '나는 ' + own, /[?？]\s*$/.test(own) ? 'you' : '');
      if (!heard && asksInRow === 0 && mine(history, 8).length < 2 && !pals(history, 8).some(m => askedKind(m.text) === 'day')) return done('', ask(id, 'day'), 'day');
      return heard ? done(heard, '', '') : reply;
    } catch (_) {return reply;}
  }

  // ---- the night text leads to the bed ------------------------------------------------------------------
  function night(id, text, conversation, key, opts = {}) {
    try {
      const raw = String(text || '').trim(), s = flat(raw);
      const used = line => !!line && (conversation || []).some(m => m.from !== 'me' && m.text === line);
      const sleepy = /졸려|졸리|졸립|졸린|졸음|눈이감|하품|잠온다|잠이와|잠이온|자고싶|눕고싶|이제잘|그만잘|자야겠|자야지|잘래/.test(s) && !/안졸|졸리지않|잠이안|안와|못자|못잘/.test(s);
      const down=alreadyInBed(raw,conversation);
      if (sleepy) return {text:tone(id, down?'응, 눈 감고 푹 쉬어.':'그럼 오늘은 여기까지 하고 자자.') + (opts.restLine ? ' ' + opts.restLine : ''), tool:'rest', beat:{topic:'rest', act:'close'}};
      const cue = W.KkulDialogue?.sleepCue?.(id, raw, {channel:'dm', history:conversation});
      if(cue&&['bed','rise'].includes(cue.sleepCue))return cue;
      if (cue && (cue.sleepCue === 'phone' || cue.sleepCue === 'stay')) return {text:cue.text, tool:cue.tool, beat:{topic:'rest', act:'cue'}};
      const due = raw.match(dueTime);
      if (due && /내야|제출|마감|까지야|야\s*(?:해|돼|하는데|되는데|하거든)|까지\s*(?:돼|해|가|와)/.test(raw)) {
        if(down){
          const work=raw.match(/발표\s*(?:자료|원고|준비)?|실험\s*(?:결과|보고서)?|논문|과제|보고서|마감/)?.[0].trim();
          const lead=due[1].trim()+'까지구나. '+(work?josa(work,'이','가')+' ':'')+'누워서도 자꾸 생각나네.';
          return {text:tone(id,lead)+' '+(used(lead+' '+inBedLines[0])?inBedLines[1]:inBedLines[0]),tool:'rest',beat:{topic:'rest',act:'close'}};
        }
        const pool = bedLines(conversation), line = pool.find(l => !used(tone(id, due[1].trim() + '까지구나.') + ' ' + l)) || pool[0];
        return {text:tone(id, due[1].trim() + '까지구나.') + ' ' + line, tool:'rest', beat:{topic:'rest', act:'close'}};
      }
      if(!tenderLine.test(raw)&&/(?:오늘|아까|낮에)/.test(s)&&/우리|같이|함께|나랑/.test(s)&&/(?:뭐|무엇|뭘).{0,4}(?:했|하고놀았|하며놀았)/.test(s)){
        const memory=W.KkulVillage?.sharedLine?.(id);
        if(memory)return {text:memory,tool:'rest',grounded:true,beat:{topic:'rest',act:'recall'}};
      }
      if (key && key !== 'comfort' && key !== 'urgent' && opts.scripted && !used(opts.scripted))
        return {text:opts.scripted, tool:key === 'awake' ? 'memo' : 'books', beat:{topic:'rest', act:'script'}};
      return null;
    } catch (_) {return null;}
  }

  // ---- a room with several residents ----------------------------------------------------------------------
  function groupOpening(members) {
    const rows = [], today = todayPlan(members);
    const [a, b] = members;
    if (today) {
      rows.push({from:a, text:tone(a, '오늘 ' + today.label + ' 가기로 했지. '+placeName(today.place)+'에서 보자.')});
      if (b) rows.push({from:b, text:tone(b, '응. 빈손으로 와도 돼.')});
      return rows;
    }
    const first = now(a, {plain:true}), second = occupation(b || a).line;
    if (first) rows.push({from:a, text:tone(a, '왔어? 나는 ' + first)});
    if (b && second) rows.push({from:b, text:second + ' ' + ask(b, 'you')});
    return rows;
  }
  const promiseKey = 'kkuljam.village.promises.v1';
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const calendarNow=()=>W.KkulRhythm?.dateFor?.(new Date())||new Date();
  const picnicPlaces={garden:/꽃밭|정원|화단/,shore:/물가|선착장|부두|강가|모래사장/,lake:/호수|호숫가|잔교/,
    square:/광장|분수/,hill:/언덕/,cafe:/카페|테라스/,forest:/숲/,homes:/골목/,meadow:/민들레|들길/};
  const placeName=place=>W.KkulWorld?.places?.[place]||({garden:'꽃밭',shore:'물가',lake:'호수',square:'광장',
    hill:'언덕',cafe:'카페 앞',forest:'숲',homes:'주민 골목',meadow:'들길'})[place];
  const sameGroup=(plan,ids)=>plan.members.length===ids.length&&ids.every(id=>plan.members.includes(id));
  const todayPlan=members=>promises().find(p=>p.date===dayKey(calendarNow())&&sameGroup(p,members));
  function promises() {
    try {
      const rows = JSON.parse(localStorage.getItem(promiseKey) || '[]'), today = dayKey(calendarNow());
      // Old entries predate the place field. Those picnics were always in the garden.
      return Array.isArray(rows)?rows.filter(r=>r&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&r.date>=today&&r.label==='소풍'&&
        Array.isArray(r.members)&&r.members.length>=2&&r.members.length<=3&&r.members.every(id=>nameOf(id))).slice(0,10)
        .map(r=>({date:r.date,label:r.label,members:r.members,place:Object.hasOwn(picnicPlaces,r.place)?r.place:'garden'})):[];
    } catch (_) {return [];}
  }
  function savePlans(rows) {
    if(rows.length>10)return false;
    rows.sort((x,y)=>x.date.localeCompare(y.date));
    try {localStorage.setItem(promiseKey, JSON.stringify(rows));return true;}catch(_){return false;}
  }
  // "토요일", "이번 주말", "내일", "모레", "다음 주 수요일" -> a date and the word to say it with
  function dayIn(text) {
    const t = String(text || ''), nowDate = calendarNow();
    const base = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
    const add = n => new Date(base.getFullYear(),base.getMonth(),base.getDate()+n);
    if (/모레/.test(t)) return {date:add(2), word:'모레'};
    if (/내일/.test(t)) return {date:add(1), word:'내일'};
    const week = t.match(/([월화수목금토일])요일/), next = /다음\s*주/.test(t);
    if (week||/주말/.test(t)) {
      const target=week?.[1]||'토',delta='월화수목금토일'.indexOf(target)-(base.getDay()+6)%7;
      return {date:add(next||delta<0?delta+7:delta),word:(next?'다음 주 ':week?'':'이번 ')+target+'요일'};
    }
    if (/오늘/.test(t)) return {date:base, word:'오늘'};
    return null;
  }
  const outingWord = /소풍|피크닉|나들이/;
  // An outing is talked into a day. The day is written into the village calendar; none of the player's words are.
  function groupPlan(text, old, members, basket) {
    const raw = String(text || '').trim();
    if(!members?.length||members.length<2||members.length>3||members.some(id=>!nameOf(id)))return null;
    const [a,b]=members,label='소풍',reply=t=>[{from:a,text:tone(a,t)}];
    const recent=(old||[]).slice(-8),previous=recent.findLast(m=>outingWord.test(m.text||'')||
      Object.values(basket||{}).some(lines=>lines.includes(m.text)));
    const explicit=outingWord.test(raw);
    if(!explicit&&!previous)return null;
    if(/걱정|싫|안\s*갈|못\s*갈|힘들|부담|말자|안\s*가|안\s*돼|하지\s*마|가자고|하자고|갈까\s*말까|거절|어제|갔다|다녀왔/.test(raw))return null;
    const plans=promises(),own=plans.filter(p=>sameGroup(p,members));
    const parts=raw.split(/말고|아니고|아니라/),change=parts.length>1||/바꾸|바꿔|변경|정정|옮기|옮겨/.test(raw);
    const target=parts.at(-1),day=dayIn(target),priorDay=parts.length>1?dayIn(parts[0]):null;
    const placeIn=t=>Object.keys(picnicPlaces).find(p=>picnicPlaces[p].test(t));
    const specific=placeIn(target);
    const previousPlace=parts.length>1?placeIn(parts[0]):null;
    const lookup=priorDay||(!change&&day);
    const matches=own.filter(p=>(!lookup||p.date===dayKey(lookup.date))&&(!previousPlace||p.place===previousPlace));
    const prior=matches.length===1?matches[0]:null;
    const detail=(p,speaker=a)=>Number(p.date.slice(5,7))+'월 '+Number(p.date.slice(8))+'일, '+placeName(p.place)+'에서 만나. 너랑 '+
      p.members.filter(id=>id!==speaker).map(id=>josa(nameOf(id),'이랑','랑')).join(' ')+', 나까지 '+(p.members.length===2?'셋':'넷')+'이야.';
    if(/취소/.test(raw)){
      if(!/취소(?:해|하자|할게|할래|해줘|해\s*줘)\s*[.!~]*$/.test(raw))return null;
      if(!prior)return reply(matches.length?'어느 날 소풍 말이야?':'그날 잡힌 소풍은 없어.');
      return reply(savePlans(plans.filter(p=>p!==prior))?'응, 달력에서 뺐어.':'지금 달력을 못 고쳤어.');
    }
    if(/언제|어디|누구|몇\s*일|며칠|정했|확정됐|어느\s*날/.test(raw)&&!/가자|하자|보자/.test(raw))
      return prior?reply(detail(prior)):matches.length?reply('어느 날 소풍 말이야?'):null;
    if(!/보자|가자|만나|어때|콜|하자|갈래|갈까|좋아|로\s*해|로\s*할|가고\s*싶|할까|갈까요/.test(raw)&&
       !(change&&(specific||day))&&!(!explicit&&day&&recent.some(m=>/언제\s*갈까/.test(m.text))))return null;
    if(change&&!prior&&own.length)return reply('어느 날 소풍을 바꿀까?');
    if(!day&&!(change&&prior))return null;
    if(!specific&&/(?:공원|학교|바다|해변|우리집|네집|해외|서울|산속|공항|역)에서|(?:공원|학교|바다|해변|공항|서울)(?:에|으로|로)/.test(target))return reply('그쪽은 마을에서 못 가. 꽃밭은 어때?');
    const date=day?dayKey(day.date):prior.date;
    const place=specific||prior?.place||(!explicit&&previous&&placeIn(previous.text))||'garden';
    const saved=plans.find(p=>p.date===date&&sameGroup(p,members));
    if(saved&&change&&prior&&saved!==prior)return reply('그날도 소풍이 있어. 두 약속 다 그대로 뒀어.');
    if(saved&&saved.place===place&&(!change||saved===prior))return [
      {from:a,text:tone(a,day?'응, '+day.word+(/요일$/.test(day.word)?'에':'')+' 봐.':'응, 그대로야.')},
      {from:b,text:tone(b,detail(saved,b))}];
    if(plans.some(p=>p.date===date&&p!==saved&&p.members.some(id=>members.includes(id))))return reply('그날은 이미 소풍 약속이 있어. 다른 날은 어때?');
    const next={date,label,place,members:members.slice()};
    if(!savePlans([...plans.filter(p=>p!==saved&&(!change||p!==prior)),next]))return reply('달력에 못 적었어. 아직 정해진 건 없어.');
    if(change||saved)return reply('응, 달력도 바꿨어. '+detail(next));
    const item = id => basket?.[id]?.[0] || '';
    const rows = [{from:a, text:tone(a, day.word + (/요일$/.test(day.word) ? '에 ' : ' ') + label + ', 좋아. '+detail(next))}];
    if (b) rows.push({from:b, text:tone(b, day.word + '! 나는 ' + josa(item(b) || '돗자리', '을', '를') + ' 챙길게.')});
    const c = members[2]; if (c) rows.push({from:c, text:tone(c, '나도 갈래. ' + josa(item(c) || '물', '은', '는') + ' 내가 들고 갈게.')});
    return rows;
  }
  function reset() {forget(); try {localStorage.removeItem(promiseKey); return true;} catch (_) {return false;}}

  W.KkulTurn = Object.freeze({hello,openHello,greetingReply,afterGreeting,note, forget, notes, doing, now, answer, about, recall, enrich, hollow, night, groupOpening, groupPlan, promises, todayPlan, dayIn, askedKind, reset, careful, observed: observedReply, tone, keyNoun, heavy, careKind, guard, careLine: (id, kind) => String(reactions.care?.[kind]?.[id] || reactions.care?.[kind]?.mugi || ''),
    visitor:(id, raw, history) => heavy.test(String(raw || '')) ? '' : visitorLine(id, raw, history)});
}());
