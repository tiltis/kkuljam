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
    const prev = list.at(-1);
    if (prev && prev.kind === row.kind && prev.place === row.place && prev.activity === row.activity && prev.object === row.object && prev.partner === row.partner) {
      if (row.line && !prev.line) { prev.line = row.line; save(); }
      return;
    }
    list.push(row);
    if (list.length > MAX) list.splice(0, list.length - MAX);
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
      if (looking && (e.object || /구경|들여다|살펴|바라|보고/.test(e.activity))) v += 3;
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
  function forget() { book = null; try { localStorage.removeItem(key); } catch (_) {} }
  W.KkulDay = Object.freeze({record, events, recount, planned, forget, today: dayOf});
}());
