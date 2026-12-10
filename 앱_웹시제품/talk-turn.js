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
  const firstPerson = t => /내가|나는|난\s|내\s|나도|우리|나한테|내게|나\s/.test(t);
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
    if (/(?:있어|없어|[았었였했]어)$/.test(c)) return c;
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
  // A meal question put to the resident is answered with its own dish, and handed back.
  function meal(id, text, history) {
    const raw = String(text || '').trim();
    if (firstPerson(raw) || !/[?？]\s*$/.test(raw)) return null;
    if (!/(?:아침|점심|저녁|밥|식사|뭐|뭘)\s*(?:은|는|을|를)?\s*(?:먹었어|먹었니|먹었냐|먹었음|먹음|챙겨\s*먹었어)\s*[?？]/.test(raw)) return null;
    const v = sheet(id), line = v.food && !saidLately(history, v.food) ? v.food : (v.menu?.[2] || v.food);
    if (!line) return null;
    return {text:line + ' ' + ask(id, 'ate'), grounded:true, beat:{topic:'food', act:'meal', asked:'ate'}};
  }
  function answer(id, text, history, ctx = {}) {
    try {return knownDetail(text,history) || roomRecall(text,history) || observedReply(id,text,history,ctx) || recall(id, text, history, ctx) || meal(id, text, history) || about(id, text, history, ctx);} catch (_) {return null;}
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
    const referent=observedReferent(text,history,current,recent,id);
    if(referent)return referent;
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
    if(/먹|마시|마셨|좋|싫|무슨얘기|무슨이야기|선물|이름|사진.{0,3}찍|약속|방법/.test(s)||(!withWhom&&/누구/.test(s))||
      cast().some(p=>p.id!==id&&p.name&&s.includes(p.name)))return null;
    // The event the question is about (resident-day.js ranks by time words, looking, company and place). Walking somewhere
    // is not an answer to "뭐 구경했어?": "길을 걷고 있어" was.
    const looked=e=>e.object||/구경|살펴|바라|관찰|들여다|보고|봐요/.test(e.activity||'');
    const pool=(W.KkulDay?.recount?W.KkulDay.recount(id,raw,8):[...recent].reverse()).filter(e=>e.activity&&e.kind!=='walk'&&!/길을\s*(?:걷|따라)/.test(e.activity));
    let previous=ownPast?pool.find(e=>!seeing||looked(e))||null:null;
    // Nothing was looked at today: say so plainly and tell what it did do.
    const insteadOf=ownPast&&seeing&&!previous&&pool.length?pool[0]:null;
    const witnessed=ownPast&&current.kind==='talk'&&day.beforeTalk?day.beforeTalk:current;
    const activity=witnessed.activity||'';
    const placeLabel=p=>W.KkulWorld?.places?.[p]||(/^[가-힣]/.test(p||'')?p:'');
    const place=(previous||current).placeLabel||placeLabel(previous?.place||current.place);
    const location=place?place+(where?'에':'에서 '):'';
    const asSpeech=e=>{
      const activity=e.activity||'',object=e.object||'';
      let objectWord='';
      if(object&&!activity.includes(object)){
        if(e.kind==='look'||e.kind==='inspect')return josa(object,'을','를')+' 들여다보고 있어';
        else if(e.kind==='read'||e.kind==='smell'||e.kind==='water')objectWord=object+' 곁에서 ';
      }
      const partnerName=nameOf(e.partner)||(/^[가-힣]/.test(e.partner||'')?e.partner:'');
      return (partnerName&&!activity.includes(partnerName)?partnerName+'랑 ':'')+objectWord+sentence(id,{activity,partner:'',line:''});
    };
    const eventLine=e=>asSpeech(e).replace(/ 있어$/,' 있었어');
    let line='';
    if(withWhom&&!current.partner)line='너랑 같이 '+asSpeech({...current,activity}).replace(/^(?:너랑 |함께 |같이 )+/,'')+'.';
    else if(insteadOf)line='딱히 구경한 건 없고, '+((insteadOf.placeLabel&&!insteadOf.activity.includes(insteadOf.placeLabel))?insteadOf.placeLabel+'에서 ':'')+eventLine(insteadOf)+'.';
    else if(previous)line=where&&place?location+' 있었어.':(previous.placeLabel&&!previous.activity.includes(previous.placeLabel)?previous.placeLabel+'에서 ':place&&!previous.activity.includes(place)?location:'')+eventLine(previous)+'.';
    else if(where&&place)line=(ownPast?'지금은 ':'')+location+' 있어.';
    else if(seeing&&ownPast&&witnessed.kind==='idle')line='막 뭘 보고 있던 건 아니야. 잠깐 서 있었어.';
    else if(activity)line=(ownPast&&witnessed===current?'지금은 ':'')+asSpeech({...witnessed,activity})+'.';
    else return null;
    return {text:tone(id,line),grounded:true,route:previous?'resident-event':'resident-current',beat:{topic:'village',act:'now'}};
  }

  function observedReferent(text,history,current,recent,id){
    const still=/아직도|지금도|계속\s*(?:보고|하는|하고)/.test(text);
    if(!still&&!/그거|그게|그건|그걸|그건데|그때|아까|방금|그\s*(?:물건|자리|곳|친구)/.test(text))return null;
    const observations=[...recent,current].filter(e=>typeof e.object==='string'&&e.object);
    if(!observations.length)return null;
    const explicit=observations.findLast(e=>text.includes(e.object));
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
    if(/어땠|어때|재밌|재미있|좋았|마음에|예뻤|신기|별로였|괜찮았/.test(text)){
      const p=W.KkulSocial?.persona?.(id),fond=!!p&&(p.objects||[]).some(o=>event.object.includes(o)||o.includes(event.object))||
        !!p?.interest&&p.interest.split(/[\s,]+/).some(w=>w.length>=2&&event.object.includes(w));
      const look=W.KkulSocial?.notice?.(id,{id:event.object,label:event.object},{quiet:false,distress:false})?.text;
      if(fond)return reply(tone(id,'좋았어. '+(look||josa(event.object,'은','는')+' 볼수록 재밌어.')));
      if(look)return reply(tone(id,'괜찮았어. '+look));
      return reply(tone(id,'그냥 잠깐 본 거야. '+josa(event.object,'이','가')+' 거기 있길래.'));
    }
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
