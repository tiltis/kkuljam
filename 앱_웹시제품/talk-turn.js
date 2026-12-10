/* Turn taking when no model is connected.
   The rule engine listens well but used to hand every turn back ("그랬구나. 계속 말해 봐").
   This module gives the resident its side of a conversation:
   1. it answers questions about what it is doing from the village's own state (activity, line, partner, place, timetable),
   2. it remembers the last few turns (why something was said, a choice it offered, what was talked about face to face),
   3. it never ends on a bare nod: it says back what it heard and asks one thing, or tells something of its own,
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
  function tone(id, line) {
    if (!line) return line;
    if (id === 'nunu') return line.replace(/([가-힣])\.$/, (m, ch) => {
      // Nunu draws out the last vowel of a statement: "그랬구나아.", "있어어."
      const c = ch.charCodeAt(0) - 0xac00, vowel = Math.floor(c % 588 / 28);
      return ch + (c % 28 ? '' : [0, 2].includes(vowel) ? '아' : [4, 6].includes(vowel) ? '어' : '') + '.';
    });
    if (id === 'dori') return line.replace(/\.$/, '!');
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
    let m = a.match(/^(.+?)[와과] 이야기를 나눠$/); if (m) return m[1] + '랑 얘기하고 있었어';
    m = a.match(/^(.+?)에게 다가가$/); if (m) return m[1] + '한테 가는 길이었어';
    if (/^인사하러 몇 걸음 다가와$/.test(a)) return '너한테 인사하러 오는 길이었어';
    if (/쪽을 바라봐$/.test(a)) return '네가 오는 걸 보고 있었어';
    if (/^길을 따라 걷고 있어$/.test(a)) return '그냥 좀 걷고 있었어';
    if (/^옆에서 걸음을 맞춰$|^나란히 걸어$/.test(a)) return '너랑 걷고 있잖아';
    const mate = o.partner && nameOf(o.partner);
    const said = doing(o.activity.replace(/당신\s*쪽/g, '네 쪽'));
    return (mate && !said.includes(mate) ? mate + '랑 ' : '') + said;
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
  function forget(id) {if (id) logs.delete(id); else logs.clear();}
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
    const o = occupation(id, {field:ctx.channel === 'field'});
    if (!o.activity || o.quiet) return null;
    // Face to face the resident is in the middle of it, so "재밌어?" or "왜?" is about what it is doing.
    const field = ctx.channel === 'field', topical = field || onTopic(id, history, o), mate = o.partner && nameOf(o.partner);
    const reply = (line, extra = {}) => ({text:line, grounded:true, beat:{topic:'village', act:'about'}, ...extra});
    const unsaid = o.line && !saidLately(history, o.line) ? ' ' + o.line : '';
    const question = isQuestion(raw);
    const anyPast = [...s].some(ch => ch !== '있' && ch >= '가' && ch <= '힣' && finalOf(ch) === 20);
    if (question && !anyPast && /^(?:너|넌|지금|요즘|거기서|거기선)?(?:뭐|뭘|무엇을)(?!좋아|싫어|먹|마시|마셔|원해|하고싶|할|하려|해줄|줄|살|입)[가-힣]{1,7}$/.test(s) && !/^(?:너|넌|지금|요즘)?(?:뭐|뭘)(?:해|하니|하냐|함|하고있어|하는중이야|하는거야)$/.test(s)) {
      const said = now(id, {history, field, plain:true});
      if (said) return reply(said, {beat:{topic:'village', act:'now'}});
    }
    // with whom
    const named = cast().find(c => c.id !== id && raw.includes(c.name));
    if (question && (/누구랑|누구하고|누구와|혼자(?:야|서|해|하|니|있)/.test(s) || named && /랑|하고|와|과/.test(raw) && /같이|함께|둘이/.test(raw)) && (topical || named)) {
      if (named && mate && named.id === o.partner) return reply('응, ' + mate + '랑 같이.' + unsaid);
      if (named && named.id !== o.partner) return reply(mate ? '아니, ' + mate + '랑 하고 있어.' : '아니, 지금은 혼자야.' + unsaid);
      return reply(mate ? mate + '랑 같이 하고 있어.' + unsaid : '혼자 하고 있어.' + unsaid);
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
      const hobby = o.plan?.hobby || '', likes = o.plan?.likes || '';
      const near = t => t && nounsOf(t + ' 끝').some(n => o.activity.includes(n.slice(0, 2)));
      if (near(hobby)) return reply('내가 ' + josa(hobby, '을', '를') + ' 좋아하잖아. 그래서 자꾸 손이 가.');
      if (near(likes)) return reply(josa(likes, '이', '가') + ' 좋아서.' + unsaid);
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
    if (!/했더라|랬지|였지|기억|했어|갔어|왔어|봤어/.test(raw) && (/언제|몇시(?:까지|에끝|쯤)/.test(s) || /(?:이따|그다음|다하면|끝나면)(?:에|엔|가)?뭐/.test(s)) && (topical || /이따|그다음|끝나면|다하면/.test(s))) {
      const next = nextChange(id, o);
      if (next) {
        const until = next.hour === 12 ? '점심때' : clockWord(next.hour) + '쯤';
        const then = next.quiet ? '그다음엔 집에 가서 불 낮추고 쉴 거야.' : '그다음엔 ' + (next.place ? next.place + '에서 ' : '') + doing(next.activity).replace(/고 있어$/, '고 있을 거야').replace(/있어$/, '있을 거야') + '.';
        return reply(until + '까지는 이거 하고 있을 거야. ' + then);
      }
    }
    // how it is going
    if (/^(?:그래서)?(?:어떻게됐어|어떻게돼가|잘돼|잘돼가|잘되고있어|다했어|다됐어|끝났어|됐어|어때)$/.test(s) && topical)
      return reply('아직 하는 중이야.' + (unsaid || (mate ? ' ' + mate + '랑 천천히 하고 있어.' : ' 천천히 하고 있어.')));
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
      const here = said.filter(m => m.text.trim() !== raw && !small.test(m.text) && !isQuestion(m.text));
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
  function answer(id, text, history, ctx = {}) {
    try {return ownership(id,text,history) || knownDetail(text,history) || roomRecall(text,history) || observedReply(id,text,history,ctx) || recall(id, text, history, ctx) || meal(id, text, history) || about(id, text, history, ctx) || outlook(id, text);} catch (_) {return null;}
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
  const ownLead = {mugi:'응, ', bami:'…응, ', nabi:'오케이, ', dori:'알겠어! ', tori:'음, ', nunu:'으응, ', bibi:'응, ', dot:'아, ', podo:'응, ', sori:'응… '};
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
    tori:'글쎄. 미리 정하긴 어렵네. {go} 알겠지.', nunu:'으응… 모르겠어. {go} 알겠다.', bibi:'몰라. {go} 알지.',
    dot:'내일 일은 아직 안 보여. {go} 알겠지.', podo:'글쎄. 내일 일은 {go} 알겠다.', sori:'음… 미리는 모르겠어. {go} 알겠네.'
  };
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
    return (partnerName&&!activity.includes(partnerName)?partnerName+'랑 ':'')+objectWord+sentence(id,{activity,partner:'',line:''});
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
      sori:'음… 어제 일은 기억이 안 나네. 오늘 건 말해 줄 수 있어.'},
    talk:{mugi:'무슨 말이었는지는 기억이 안 나네.',bami:'…무슨 말이었는지는 기억 안 나.',nabi:'무슨 말이었는지? 기억 안 나는데.',dori:'무슨 말이었는지 기억이 안 나! 아깝다!',tori:'무슨 말이었는지는 기억이 잘 안 나. 미안.',nunu:'무슨 말이었는지는 기억이 안 나아.',bibi:'무슨 말이었는지 기억 안 나.',dot:'무슨 말이었는지는 기억에 없어.',podo:'무슨 말이었는지는 생각이 잘 안 나.',sori:'음… 무슨 말이었는지는 기억이 안 나네.'},
    detail:{mugi:'{x} 쪽은 기억이 안 나네.',bami:'…{x} 쪽은 기억 안 나.',nabi:'{x}? 그건 기억 안 나는데.',dori:'{x} 쪽은 기억이 안 나!',tori:'{x}까지는 기억이 안 나. 미안.',
      nunu:'{x} 쪽은 기억이 안 나아.',bibi:'{x}? 기억 안 나.',dot:'{x} 쪽은 기억에 없어.',podo:'{x} 쪽은 기억이 안 나.',sori:'음… {x} 쪽은 기억이 안 나네.'}
  };
  const unseenLine=(id,kind,x='')=>(unseen[kind][id]||unseen[kind].mugi).replace('{x}',x);
  const lastPalText=history=>pals(history,1)[0]?.text||'';
  // Lines that touch feelings, hurt, health, medicine, drink, death or private data are never taken by the day rules.
  const tenderLine=/아프|아팠|다쳤|다치|상처|병원|약\s*(?:먹|을|은|이)|열이|감기|울었|울고|슬|무서|무섭|겁|화났|화가|짜증|속상|힘들|외로|불안|걱정|죽|자살|술(?!래)|불\s*(?:이\s*)?(?:났|나서|난)|화재|사고|위험|응급|구급|도둑|싸움|싸웠|지진|홍수|폭발|취했|비밀번호|패스워드|주소|전화번호|계좌|번호/;
  // Another day: yesterday and its neighbours have a plain "not kept" answer; the vaguer "last week", "last time", "long ago" are left alone.
  const otherDayWord=/어제|그저께|엊그제|그제/,vagueDayWord=/지난\s*주|지난\s*번|저번|지난달|작년|예전|옛날|며칠\s*전|이틀\s*전|사흘\s*전|[0-9]+\s*일\s*전|전에/,todayWord=/오늘|아까|방금|조금\s*전|좀\s*전|지금/;
  const otherDayAsked=raw=>(otherDayWord.test(raw)||vagueDayWord.test(raw))&&!todayWord.test(raw);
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
    const asked=ownDayAsked(id,raw,s,history,recent);
    if(asked)return asked;
    const referent=observedReferent(text,history,current,recent,id,ctx);
    if(referent)return referent;
    const thing=ownDayThing(id,raw,s,history,current,recent);
    if(thing)return thing;
    // The old path below only knows today: a line about another day is not answered with it.
    if(otherDayAsked(raw))return null;
    const ownPast=/아까|오늘|방금|조금전|좀전|했어|했니|있었|봤어|봤니|했었|다녀|다녔/.test(s);
    const seeing=/구경|들여다|살펴|바라|보고있|봤|보던|보았|눈여겨/.test(s);
    const where=/어디.{0,6}(?:있|다녀|갔|갔다|머물)|어디야/.test(s);
    const interrogative=/뭐|뭘|무엇|무슨|어떤|어느/;
    const what=interrogative.test(s)&&/(?:하(?:고|던|는)|했|해|보(?:고|던|는)|봤|읽|구경|들여다|살펴|바라|눈여겨|있었)/.test(s);
    const together=current.kind==='together';
    if(!together&&/우리(?:가|둘)/.test(s))return null;
    const withWhom=together&&/누구(?:랑|와|하고)|누구랑|우리\s*둘|나랑/.test(s)&&/하고|하는|함께|같이/.test(s);
    // "아까 누구랑 얘기했어?": a neighbour the resident really met today, and what was said, from its own day.
    if(ownPast&&!together&&/누구(?:랑|하고|와|를)|누굴|누가\s*(?:왔|놀러)/.test(s)&&/얘기|이야기|만났|만나|있었|놀았|했어|했니/.test(s)){
      const met=(W.KkulDay?.recount?W.KkulDay.recount(id,raw,6):[...recent].reverse()).find(e=>e.partner);
      if(!met)return {text:tone(id,'오늘은 딱히 누구랑 얘기 안 했어.'),grounded:true,route:'resident-event',beat:{topic:'village',act:'now'}};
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
    else if(insteadOf)line='딱히 구경한 건 없고, '+((insteadOf.placeLabel&&!insteadOf.activity.includes(insteadOf.placeLabel))?insteadOf.placeLabel+'에서 ':'')+eventLine(insteadOf)+'.';
    else if(previous)line=where&&place?location+' 있었어.':(previous.placeLabel&&!previous.activity.includes(previous.placeLabel)?previous.placeLabel+'에서 ':place&&!previous.activity.includes(place)?location:'')+eventLine(previous)+'.';
    else if(where&&place)line=(ownPast?'지금은 ':'')+location+' 있어.';
    else if(seeing&&ownPast&&witnessed.kind==='idle')line='막 뭘 보고 있던 건 아니야. 잠깐 서 있었어.';
    else if(activity)line=(ownPast&&witnessed===current?'지금은 ':'')+asSpeech({...witnessed,activity})+'.';
    else return null;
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
      return reply(mate?mate+'랑 같이 있었어.':'누구랑 같이 있었는지는 기억 안 나.');
    }
    if(/뭐(?:였|라고|더라|였더라)|이름.{0,6}(?:뭐|뭔)|어떤\s*(?:거|물건)/.test(text))
      return reply(josa(event.object,'이었어.','였어.'));
    // "그거 어땠어?" about something the resident itself looked at: its own opinion, never "아직 못 들었어".
    if(/어땠|어때|재밌|재미있|좋았|마음에|예뻤|신기|별로였|괜찮았/.test(text))return reply(objectOpinion(id,event));
    return null;
  }

  // ---- no turn ends on a bare nod -----------------------------------------------------------------------
  const duty = /과제|숙제|레포트|리포트|보고서|발표|시험|면접|마감|논문|프로젝트|업무|회의|원고|자소서|이력서|공부|할\s*일|일이\s*(?:많|밀|쌓)/;
  const dueTime = /((?:오늘|내일|모레|이번\s*주|다음\s*주)?\s*(?:[월화수목금토일]요일)?\s*(?:아침|오전|오후|저녁|밤|새벽|점심)?\s*(?:\d{1,2}|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열한|열두)\s*시(?:\s*반|\s*\d{1,2}\s*분)?|(?:오늘|내일|모레)(?:\s*(?:아침|오전|오후|저녁|밤))?|(?:이번\s*주|다음\s*주)\s*[월화수목금토일]요일|[월화수목금토일]요일|이번\s*주|다음\s*주|주말)\s*까지/;
  const amount = /(?:\d+|한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|몇|반|절반)\s*(?:개|장|쪽|페이지|문제|과목|줄|시간|분|번|편|챕터|단원)|하나|둘|셋|거의\s*다|다\s*했|조금|많이|아직\s*멀|반쯤|절반/;
  const closers = ['그 정도면 오늘 몫은 충분해.', '거기까지 왔으면 반은 넘은 거야.', '말해 줘서 알았어. 오늘 애썼다.'];
  const nightClosers = ['남은 건 일어난 뒤의 몫으로 두자. 지금은 눕는 게 먼저야.', '오늘은 여기까지만 하고 눕자. 폰은 내가 맡아 둘게.', '지금 더 붙잡아도 머리가 안 돌 시간이야. 이불 쪽으로 가자.'];
  // At night a task is left for the morning; with no task named the line only leads to the bed.
  const plainNight = ['오늘은 여기까지만 하고 눕자. 폰은 내가 맡아 둘게.', '지금은 눕는 게 먼저야. 내일 일은 내일의 네가 해 줄 거야.', '이불 쪽으로 가자. 나도 조용히 있을게.'];
  const bedLines = history => duty.test(mine(history, 8).map(m => m.text).join(' ')) ? nightClosers : plainNight;
  const hollowText = /^(?:(?:응+|으응|어어+|엉|음+|아+|아하|오케이|접수|응응)[.,!~…\s]*)?(?:그랬구나+|그렇구나+|그랬어|그렇지|계속\s*해|계속\s*말해\s*봐|이어서\s*해\s*줘?|따라가고\s*있어|듣고\s*있어+|듣는\s*중|읽고\s*있어|거기까지\s*읽었어|천천히\s*듣고\s*있어|나\s*여기서\s*듣고\s*있어|조용히\s*듣고\s*있어|알겠어|그\s*얘기(?:구나)?|그래서|옆자리\s*비었음|나\s*잎\s*쫑긋하고\s*듣는\s*중|그건\s*기록해\s*둘게|아,\s*그\s*대목|읽듯이\s*듣고\s*있어|서두르지\s*않아도\s*돼|계속\s*해도\s*돼)?[.,!?~…\s]*(?:(?:그랬구나|계속\s*말해\s*봐|나\s*여기서\s*듣고\s*있어|이어서\s*해\s*줘|옆자리\s*비었음|서두르지\s*않아도\s*돼)[.!~…\s]*)?$/;
  function hollow(id, reply) {
    const t = String(reply?.text || '').trim(), act = reply?.beat?.act;
    if (!t || /[?？]\s*$/.test(t) && !/그래서\?$/.test(t)) return false;
    if (act === 'listen' || act === 'ack') return true;
    if (W.KkulConversation?.hollow?.(id, t)) return true;
    return t.length <= 22 && hollowText.test(t);
  }
  // "집에서 쉬고 있었어" -> "집에서 쉬고 있었구나.": only where the ending is certain.
  function echo(id, raw) {
    const t = bare(raw).replace(/^(?:응|어|아니|음|그냥|근데|아)[,\s]+/, '').replace(/^(?:나는|난|나도|나|내가|저는|전)\s+/, '');
    if (t.length < 2 || t.length > 30 || /[?？]/.test(raw)) return '';
    // any past form: the syllable before the ending closes with ㅆ ("깼어", "먹었어", "다녀왔어")
    let m = t.match(/^(.*[가-힣])(?:어|다|지|네|음|는데|거든)$/);
    if (m && finalOf(m[1].slice(-1)) === 20) return tone(id, m[1] + '구나.');
    m = t.match(/^(.*(?:있|없|싶|같|좋|많|적|작|덥|춥|맵|쉽))(?:어|아|다|네|음)$/);
    if (m) return tone(id, m[1] + '구나.');
    if (/^(?:[가-힣]+\s){0,3}[가-힣]*(?:하나|둘|셋|넷|개|번|장|쪽|중|것|거|때|날|곳|집|책|밥|일|색|쪽이|편)$/.test(t)) return tone(id, josa(t, '이구나.', '구나.'));
    return '';
  }
  function enrich(id, text, history, reply, ctx = {}) {
    try {
      const raw = String(text || '').trim(), s = flat(raw);
      if (!reply || !raw || reply.policy || reply.safety || reply.grounded || reply.worldHint || reply.memoryId || reply.closing || reply.tool || reply.action || reply.ending) return reply;
      if (small.test(raw) || raw.length < 3 || /죽고|자해|자살/.test(s)) return reply;
      const act = reply.beat?.act, v = sheet(id), night = !!ctx.night;
      if (W.KkulDialogue?.strain?.(raw, history) && !night) {
        if (hollow(id, reply) || ['fact', 'detail'].includes(act)) {
          const until = raw.match(dueTime);
          const back = reasonEnd.test(raw) && raw.length <= 40 ? tone(id, bare(raw) + ' 그랬구나.') : until ? tone(id, until[1].trim() + '까지구나.') : '';
          if (back) return {...reply, text:back, beat:{topic:reply.beat?.topic || 'chat', act:'reflect', asked:''}};
        }
        return reply;
      }
      const reflective = ['fact', 'detail'].includes(act) && !/[?？]\s*$/.test(reply.text);
      const bare0 = hollow(id, reply);
      if (!bare0 && !reflective) return reply;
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
      const closer = pool => tone(id, pool.find(l => !saidLately(history, l, 8)) || pool[0]);
      const sleepRest = night ? {tool:'rest'} : {};
      if (question) {
        // A question the rules could not answer: the resident says what it does know about itself instead of only "몰라".
        if (bare0 && !firstPerson(raw) && /^(?:그래서|그다음|그럼)/.test(s)) {
          const mineNow = now(id, {history, plain:true}); if (mineNow) return done('', '나는 ' + mineNow, '');
        }
        return reply;
      }
      // An answer to what the resident asked last: short, and not a new subject (a day, a deadline, a new task).
      const answering = raw.length <= 18 && !/내일|모레|어제|오늘|이번|다음|요일|주말|아직|못\s|안\s[가-힣]/.test(raw) && !dueTime.test(raw) && !reasonEnd.test(raw);
      if (answering && (prev === 'scope' || prev === 'first')) return done(tone(id, prev === 'first' ? '그것부터 하자.' : '그럼 거기까지만 하고 덮자.'), closer(night ? nightClosers : closers), '', sleepRest);
      if (answering && prev === 'prep' && !amount.test(raw)) return done(echo(id, raw), closer(night ? nightClosers : closers), '', sleepRest);
      if (answering && prev === 'worst') return done(tone(id, '거기서 막혔구나.'), tone(id, '그래도 끝까지 앉아 있었네.'), '');
      if (answering && prev === 'bad') return done(echo(id, raw), tone(id, '그건 좀 아쉽다.'), '');
      if (answering && (prev === 'best' || prev === 'liking')) return done(echo(id, raw), tone(id, '그 얘기 하니까 목소리가 밝다.'), '');
      if (answering && prev === 'where') return done(echo(id, raw), tone(id, '잘 다녀와. 다녀와서 얘기해 줘.'), '');
      if (prev === 'howcome' && raw.length <= 30) return done(echo(id, raw), tone(id, '그럴 수 있어. 다친 데는 없지?'), '');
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
      // a trip ahead
      if (/여행|놀러|휴가|캠핑|나들이/.test(raw) && /가|갈|간다|떠나/.test(raw) && !/갔|다녀왔|갔다/.test(raw) && !night && asksInRow < 2)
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
        const back = /남/.test(raw) ? '' : echo(id, raw);
        const lead = /다\s*했|거의\s*다/.test(raw) ? tone(id, '거의 다 왔구나.') : back || tone(id, bare(raw).replace(/(?:남았어|남았음|남음|정도|쯤)$/, '').trim() + ' 남았구나.');
        if (night) return done(lead, closer(nightClosers), '', sleepRest);
        return asksInRow < 2 && prev !== 'left' ? done(lead, ask(id, 'scope'), 'scope') : done(lead, closer(closers), '');
      }
      // a reason given as a fragment: "과제가 너무 많아서"
      if (reasonEnd.test(raw) && raw.length <= 40) {
        const lead = tone(id, bare(raw) + ' 그랬구나.');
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
      const bad = raw.match(/어려웠|힘들었|별로였|망했|못\s*봤|못\s*했|떨렸|긴장했|지루했|아쉬웠/), good = raw.match(/재밌었|재미있었|좋았|잘\s*봤|잘\s*됐|잘됐|쉬웠|괜찮았|맛있었|즐거웠/);
      if (bad && !good) {
        const lead = tone(id, {어려웠:'어려웠구나.', 힘들었:'힘들었구나.', 별로였:'별로였구나.', 망했:'마음처럼 안 됐구나.', 떨렸:'많이 떨렸구나.', 긴장했:'긴장했구나.', 지루했:'지루했구나.', 아쉬웠:'아쉬웠구나.'}[bad[0]] || '아쉬웠겠다.');
        const dislike = /별로였|지루했|아쉬웠/.test(bad[0]);
        return night || asksInRow >= 2 ? done(lead, dislike ? '' : tone(id, '그래도 끝까지 했네.'), '') : done(lead, ask(id, dislike ? 'bad' : 'worst'), dislike ? 'bad' : 'worst');
      }
      if (good) {
        const lead = tone(id, {재밌었:'재밌었구나.', 재미있었:'재밌었구나.', 좋았:'좋았구나.', 쉬웠:'수월했구나.', 괜찮았:'괜찮았구나.', 맛있었:'맛있었구나.', 즐거웠:'즐거웠구나.'}[good[0]] || '잘됐다.');
        return night || asksInRow >= 2 ? done(lead, '', '') : done(lead, ask(id, 'best'), 'best');
      }
      // a small mishap: what happened is said back and asked about
      if (/깼|깨졌|쏟았|엎었|잃어버렸|넘어졌|다쳤|부딪|놓쳤|늦었|지각했|고장\s*났|고장났|망가졌|찢어졌/.test(raw) && bare0 && !night) {
        const hurt = /넘어졌|다쳤|부딪/.test(raw);
        return done(echo(id, raw) || tone(id, '아이고.'), asksInRow < 2 ? tone(id, hurt ? '괜찮아?' : '어쩌다 그랬어?') : '', asksInRow < 2 ? 'howcome' : '');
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
      if (/싶(?:다|어|네|은데)[.!~\s]*$/.test(raw) && !night && asksInRow < 2)
        return done(tone(id, bare(raw).replace(/^나도\s*/, '너도 ').replace(/^나는\s*|^난\s*/, '').replace(/싶(?:다|어|네|은데)?$/, '싶구나.')), ask(id, 'first'), 'first');
      if (night) return bare0 ? done('', closer(duty.test(said) ? nightClosers : plainNight), '', sleepRest) : reply;
      if (!bare0) return reply;
      // nothing specific: what was heard is said back, and the resident tells something of its own, so there is something to answer
      const heard = echo(id, raw);
      if (prev === 'ate' && heard && asksInRow < 2) return done(heard, tone(id, '맛있었어?'), 'taste');
      // News of the player's own is said back and left there. The resident's day is offered only to an idle line early on.
      if (heard) {
        const event = /[가-힣]\s*(?:했|갔|왔|봤|만났|다녀왔|끝났|샀|먹었)(?:어|다|지|네)?[.!~\s]*$/.test(raw) && !/못|안\s|남았|있었/.test(raw);
        return event && asksInRow === 0 && !pals(history, 2).some(m => askedKind(m.text) === 'how') ? done(heard, ask(id, 'how'), 'how') : done(heard, '', '');
      }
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
      if (sleepy) return {text:tone(id, '졸릴 때 눕는 게 제일이야. 그럼 오늘은 여기까지 하고 자자.') + (opts.restLine ? ' ' + opts.restLine : ''), tool:'rest', beat:{topic:'rest', act:'close'}};
      const cue = W.KkulDialogue?.sleepCue?.(id, raw, {channel:'dm', history:conversation});
      if (cue && (cue.sleepCue === 'phone' || cue.sleepCue === 'stay')) return {text:cue.text, tool:cue.tool, beat:{topic:'rest', act:'cue'}};
      const due = raw.match(dueTime);
      if (due && /내야|제출|마감|까지야|야\s*(?:해|돼|하는데|되는데|하거든)|까지\s*(?:돼|해|가|와)/.test(raw)) {
        const pool = bedLines(conversation), line = pool.find(l => !used(tone(id, due[1].trim() + '까지구나.') + ' ' + l)) || pool[0];
        return {text:tone(id, due[1].trim() + '까지구나.') + ' ' + line, tool:'rest', beat:{topic:'rest', act:'close'}};
      }
      if (key && key !== 'comfort' && key !== 'urgent' && opts.scripted && !used(opts.scripted))
        return {text:opts.scripted, tool:key === 'awake' ? 'memo' : 'books', beat:{topic:'rest', act:'script'}};
      return null;
    } catch (_) {return null;}
  }

  // ---- a room with several residents ----------------------------------------------------------------------
  function groupOpening(members) {
    const rows = [], today = promises().find(p => p.date === dayKey(new Date()) && members.some(id => p.members.includes(id)));
    const [a, b] = members;
    if (today) {
      rows.push({from:a, text:tone(a, '오늘 ' + today.label + ' 가기로 한 날이야. 꽃밭에서 보자.')});
      if (b) rows.push({from:b, text:tone(b, '나 준비 다 했어. 너는?')});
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
  function promises() {
    try {
      const rows = JSON.parse(localStorage.getItem(promiseKey) || '[]'), today = dayKey(W.KkulRhythm?.dateFor?.(new Date()) || new Date());
      return Array.isArray(rows) ? rows.filter(r => r && typeof r.date === 'string' && r.date >= today && Array.isArray(r.members)).slice(0, 10) : [];
    } catch (_) {return [];}
  }
  function promise(date, label, members) {
    const rows = promises().filter(r => !(r.date === date && r.label === label));
    rows.push({date, label, members:members.slice(0, 3)});
    rows.sort((x, y) => x.date < y.date ? -1 : 1);
    try {localStorage.setItem(promiseKey, JSON.stringify(rows.slice(0, 10))); return true;} catch (_) {return false;}
  }
  // "토요일", "이번 주말", "내일", "모레", "다음 주 수요일" -> a date and the word to say it with
  function dayIn(text) {
    const t = String(text || ''), nowDate = W.KkulRhythm?.dateFor?.(new Date()) || new Date();
    const base = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
    const add = n => new Date(base.getTime() + n * 86400000);
    if (/모레/.test(t)) return {date:add(2), word:'모레'};
    if (/내일/.test(t)) return {date:add(1), word:'내일'};
    const week = t.match(/([월화수목금토일])요일/), next = /다음\s*주/.test(t);
    if (week) {
      const want = '일월화수목금토'.indexOf(week[1]); let ahead = (want - base.getDay() + 7) % 7; if (ahead === 0) ahead = 7;
      return {date:add(next ? ahead + 7 : ahead), word:(next ? '다음 주 ' : '') + week[1] + '요일'};
    }
    if (/주말/.test(t)) {let ahead = (6 - base.getDay() + 7) % 7; if (ahead === 0) ahead = 7; return {date:add(ahead + (next ? 7 : 0)), word:(next ? '다음 주 ' : '이번 ') + '토요일'};}
    if (/오늘/.test(t)) return {date:base, word:'오늘'};
    return null;
  }
  const outingWord = /소풍|피크닉|나들이/;
  // An outing is talked into a day. The day is written into the village calendar; none of the player's words are.
  function groupPlan(text, old, members, basket) {
    const raw = String(text || '').trim();
    if (/걱정|싫|안\s*갈|못\s*갈|힘들|부담|취소|말자|아니/.test(raw)) return null;
    const recent = (old || []).slice(-8), talked = outingWord.test(raw) || recent.some(m => outingWord.test(m.text || '') || Object.values(basket || {}).some(b => b.includes(m.text)));
    const day = dayIn(raw);
    if (!talked || !day || !/보자|가자|만나|어때|콜|하자|갈래|갈까|좋아|로\s*해|로\s*할/.test(raw)) return null;
    const [a, b] = members, label = '소풍';
    if (promises().some(r => r.date === dayKey(day.date) && r.label === label)) {
      const again = [{from:a, text:tone(a, '응, ' + day.word + '에 봐.')}];
      if (b) again.push({from:b, text:tone(b, '달력에 적어 놨어. 늦지 마.')});
      return again;
    }
    promise(dayKey(day.date), label, members);
    const item = id => basket?.[id]?.[0] || '';
    const rows = [{from:a, text:tone(a, day.word + (/요일$/.test(day.word) ? '에 ' : ' ') + label + ', 좋아. 마을 달력에 적어 둘게.')}];
    if (b) rows.push({from:b, text:tone(b, day.word + '! 나는 ' + josa(item(b) || '돗자리', '을', '를') + ' 챙길게.')});
    const c = members[2]; if (c) rows.push({from:c, text:tone(c, '나도 갈래. ' + josa(item(c) || '물', '은', '는') + ' 내가 들고 갈게.')});
    return rows;
  }
  function reset() {forget(); try {localStorage.removeItem(promiseKey); return true;} catch (_) {return false;}}

  W.KkulTurn = Object.freeze({note, forget, notes, doing, now, answer, about, recall, enrich, hollow, night, groupOpening, groupPlan, promises, dayIn, askedKind, reset, observed: observedReply});
}());
