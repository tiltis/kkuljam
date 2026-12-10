/* A resident's own day: what it did, looked at, and whom it talked with, today. This is the resident's knowledge about
   itself, kept apart from anything the player said. Two sources make it up:
   - what was seen to happen in the village (KkulSocial records looks, uses, talks with neighbours, things done with the
     player), kept for the rest of the day across reloads;
   - the village timetable for the hours that already passed, for the times nobody was watching.
   Nothing here is sent anywhere whole: recount() picks the few events a question is about. Player words, health data and
   private topics never enter this ledger. */
(function () {
  'use strict';
  const W = window;
  const key = 'kkuljam.village.days.v1';
  const MAX = 16;
  let book = null;
  const dayOf = date => {
    const d = W.KkulRhythm?.dateFor?.(date || new Date()) || date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const nowDate = () => W.KkulRhythm?.dateFor?.(new Date()) || new Date();
  function load() {
    const day = dayOf();
    if (book && book.day === day) return book;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch (_) { saved = null; }
    book = saved && saved.day === day && saved.events && typeof saved.events === 'object' ? {day, events: saved.events} : {day, events: {}};
    return book;
  }
  function save() { try { localStorage.setItem(key, JSON.stringify(book)); } catch (_) {} }
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  // One event that really happened to this resident. Consecutive repeats of the same thing are one event.
  function record(id, e) {
    if (!id || !e || !e.activity && !e.object) return;
    const b = load(), list = b.events[id] || (b.events[id] = []);
    const row = {at: e.at || nowDate().getTime(), kind: clip(e.kind, 16) || 'stop', place: clip(e.place, 24), placeLabel: clip(e.placeLabel, 24),
      activity: clip(e.activity, 60), object: clip(e.object, 24), partner: clip(e.partner, 12), line: clip(e.line, 60), withPlayer: !!e.withPlayer};
    // A call or the use of a gift is told once a day however often it is seen.
    if ((row.kind === 'visit' || row.kind === 'use') && list.some(e => e.kind === row.kind && e.place === row.place && e.activity === row.activity && e.object === row.object && e.partner === row.partner)) return;
    const prev = list.at(-1);
    if (prev && prev.kind === row.kind && prev.place === row.place && prev.activity === row.activity && prev.object === row.object && prev.partner === row.partner) {
      if (row.line && !prev.line) { prev.line = row.line; save(); }
      return;
    }
    list.push(row);
    // The oldest ordinary event goes first: a call on a friend or a use of a gift stays in the day longer.
    // At most six of them are kept, so that talks and stops still find room.
    const told = e => e.kind === 'visit' || e.kind === 'use';
    while (list.filter(told).length > 6) list.splice(list.findIndex(told), 1);
    while (list.length > MAX) {
      const old = list.findIndex(e => !told(e));
      list.splice(old < 0 ? 0 : old, 1);
    }
    save();
  }
  // The timetable for the hours of today that already passed: where the resident was and what it did, slot by slot.
  // Marked as 'plan' so that something actually seen always comes first.
  function planned(id) {
    const out = [], world = W.KkulWorld;
    if (!world?.snapshot) return out;
    const now = nowDate(), start = new Date(now); start.setHours(7, 0, 0, 0);
    let last = '';
    for (let t = start.getTime(); t < now.getTime() - 20 * 60000; t += 60 * 60000) {
      let snap = null;
      try { snap = world.snapshot(new Date(t), {historical: true}); } catch (_) { snap = null; }
      const r = snap?.residents?.find(p => p.id === id);
      if (!r || !r.activity || snap.quiet) continue;
      const sig = r.place + '|' + r.activity;
      if (sig === last) continue;
      last = sig;
      out.push({at: t, kind: 'plan', place: r.place, placeLabel: world.places?.[r.place] || '', activity: clip(r.activity, 60), object: '',
        partner: r.partner ? (W.KkuljamCompanions?.list?.find(p => p.id === r.partner)?.name || '') : '', line: '', plan: true});
    }
    return out;
  }
  // Everything known about the resident's day so far, oldest first. Seen events replace the timetable for their hour.
  function events(id) {
    const seen = (load().events[id] || []).map(e => ({...e}));
    const plan = planned(id).filter(p => !seen.some(s => Math.abs(s.at - p.at) < 50 * 60000));
    return [...plan, ...seen].sort((a, b) => a.at - b.at);
  }
  // The events a question is about, best first. The words decide: a time of day, looking at something, someone it was
  // with, a place. Without such a word the most recent interesting thing comes first.
  function recount(id, text, n = 3) {
    const s = String(text || '').replace(/\s+/g, ''), all = events(id), now = nowDate();
    if (!all.length) return [];
    const hourOf = e => new Date(e.at).getHours();
    const morning = /아침|오전|일어나서/.test(s), noon = /점심|낮에|오후/.test(s), evening = /저녁|해질|노을/.test(s), recent = /아까|방금|조금전|좀전/.test(s);
    const looking = /구경|봤|보던|보고|들여다|살펴|발견|찾았|주웠/.test(s), withWho = /누구|누구랑|같이|얘기|이야기|만났/.test(s), where = /어디/.test(s);
    const score = e => {
      let v = e.plan ? 0 : 2;
      if (e.object) v += 1;
      if (e.partner) v += 0.5;
      if (looking && (e.object || ['look', 'inspect', 'watch'].includes(e.kind) || /구경|들여다|살펴|바라|보고|관찰|눈여겨/.test(e.activity))) v += 3;
      if (looking && e.kind === 'talk') v -= 2;
      if (withWho && (e.partner || e.kind === 'talk')) v += 3;
      if (where && e.placeLabel) v += 1;
      const h = hourOf(e);
      if (morning) v += h < 12 ? 3 : -2;
      if (noon) v += h >= 11 && h < 17 ? 3 : -2;
      if (evening) v += h >= 17 ? 3 : -2;
      if (recent) v += Math.max(0, 3 - (now.getTime() - e.at) / 3600000);
      return v + e.at / 1e13;
    };
    return all.slice().sort((a, b) => score(b) - score(a)).slice(0, n);
  }
  // Content nouns of a line, particles stripped, for asking which events a line is about. Words every day has are left out,
  // and so are verb endings, so that only a thing, a place or a name can make an event "the one asked about".
  const STOP = new Set(['오늘', '아까', '어제', '지금', '방금', '그제', '뭐', '뭘', '뭔', '무슨', '몇', '어느', '얼마', '며칠', '개', '명', '마리', '어떤', '어디', '어떻게', '누구', '언제', '왜', '거기', '여기', '저기',
    '그거', '이거', '저거', '그게', '이게', '그건', '이건', '구경', '얘기', '이야기', '같이', '함께', '그냥', '조금', '정말', '진짜', '다시', '계속', '잠깐',
    '가까이', '천천히', '아주', '너무', '우리', '혹시', '그럼', '근데', '그래서', '그리고', '하나', '이제', '요즘', '내가', '네가', '니가', '너는', '나는',
    '정도', '하루', '오후', '오전', '아침', '점심', '저녁', '그', '이', '저', '것', '거', '게', '건', '때', '번', '쪽', '너', '나', '난', '넌']);
  const PARTICLE = /(?:에서는|에서도|에서|으로는|으로|이랑|하고|한테|에게|까지|부터|처럼|보다|에는|에도|이는|이가|랑|이|가|은|는|을|를|도|로|에|의|와|과|만|야|아)$/;
  const VERBISH = /(?:[었았였했겠]어|[었았였했]다|해요|했나|있어|없어|있었|없었|봐|줘|할래|할까|이야|인데|이었|였어)$/;
  // Two-syllable nouns that end like a particle.
  const KEEP = new Set(['포도', '아이', '오이', '나이', '우유', '다리', '머리']);
  // A past verb: the syllable before the ending closes with ㅆ ("골랐어", "갔다", "봤는데").
  const pastVerb = t => {
    const m = t.match(/^(.*?)(?:어|다|요|죠|지|네|는데|던|는|고)$/);
    if (!m || !m[1]) return false;
    const c = m[1].charCodeAt(m[1].length - 1) - 0xac00;
    return c >= 0 && c < 11172 && c % 28 === 20;
  };
  function nouns(text) {
    const out = [];
    for (const w of String(text || '').match(/[가-힣]+/g) || []) {
      let t = w;
      if (STOP.has(t) || VERBISH.test(t) || pastVerb(t)) continue;
      const cut = KEEP.has(t) ? t : t.replace(PARTICLE, '');
      if (cut.length >= 2 || (cut.length === 1 && t.length === 2 && !KEEP.has(t) && /[이가은는을를]$/.test(t))) t = cut;
      if (!t || STOP.has(t) || VERBISH.test(t)) continue;
      out.push(t);
    }
    return out;
  }
  // The same thing said two ways: equal, or a one-syllable head noun of a compound ("돌" in "줄무늬 돌", "조약돌").
  const sameNoun = (a, b) => a === b || (a.length === 1 && b.length > 1 && b.endsWith(a)) || (b.length === 1 && a.length > 1 && a.endsWith(b));
  const eventNouns = e => nouns([e.object, e.activity, e.partner].filter(Boolean).join(' '));
  // The events of today whose object, activity or partner shares a noun with any of the given lines: seen events first,
  // then the latest. Used for "종이배 어땠어?" and to decide what the model is told about the resident's day.
  function related(id, ...texts) {
    const asked = texts.flatMap(t => nouns(t));
    if (!asked.length) return [];
    return events(id).filter(e => eventNouns(e).some(n => asked.some(a => sameNoun(a, n))))
      .sort((a, b) => (b.plan ? 0 : 1) - (a.plan ? 0 : 1) || b.at - a.at);
  }
  function forget() { book = null; try { localStorage.removeItem(key); } catch (_) {} }
  W.KkulDay = Object.freeze({record, events, recount, related, nouns, sameNoun, planned, forget, today: dayOf});
}());
