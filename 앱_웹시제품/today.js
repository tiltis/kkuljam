/* Three small things to try in the village today. Nothing is lost by skipping them and no day is counted against
   the player; each new day simply starts with the three open again. */
(() => {
  'use strict';
  const KEY = 'kkuljam.village.today.v1';
  const goals = [['talk', '말 걸기'], ['find', '물건 줍기'], ['together', '같이 걷거나 앉기']];
  let memory = null;
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function read() {
    let saved = memory;
    if (!window.KkulMode?.guest) try { saved = JSON.parse(localStorage.getItem(KEY)) || saved; } catch (_) {}
    const day = dayKey();
    if (!saved || saved.day !== day || !Array.isArray(saved.done)) return {day, done:[], claimed:false};
    return {day, done:saved.done.filter(k => goals.some(g => g[0] === k)), claimed:saved.claimed === true};
  }
  function write(state) {
    memory = state;
    if (!window.KkulMode?.guest) try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
    document.querySelectorAll('[data-today]').forEach(paint);
    document.querySelectorAll('[data-today-chip]').forEach(paintChip);
  }
  function mark(kind) {
    const state = read();
    if (!goals.some(g => g[0] === kind) || state.done.includes(kind)) return false;
    state.done.push(kind); write(state);
    window.KkulSfx?.play(state.done.length === goals.length ? 'goal' : 'done');
    return true;
  }
  // True once a day, when all three are done: the caller hands over the small thank-you.
  function claim() {
    const state = read();
    if (state.claimed || state.done.length < goals.length) return false;
    state.claimed = true; write(state); return true;
  }
  function paint(box) {
    const state = read(), all = state.done.length === goals.length;
    box.replaceChildren();
    const head = document.createElement('strong'); head.textContent = all ? '오늘 해 볼 일을 다 했어요' : '오늘 해 볼 일';
    box.append(head);
    const list = document.createElement('ul');
    for (const [kind, label] of goals) {
      const row = document.createElement('li'), done = state.done.includes(kind);
      row.dataset.done = String(done); row.textContent = label;
      row.setAttribute('aria-label', label + (done ? ', 했음' : ', 아직'));
      list.append(row);
    }
    box.append(list);
  }
  // The same three as marks only, for a place with no room for a list.
  function paintChip(box) {
    const state = read();
    box.replaceChildren();
    const word = document.createElement('span'); word.textContent = '오늘'; box.append(word);
    for (const [kind] of goals) { const mark = document.createElement('i'); mark.dataset.done = String(state.done.includes(kind)); box.append(mark); }
    box.setAttribute('aria-label', '오늘 해 볼 일 ' + goals.length + '개 가운데 ' + state.done.length + '개 함');
  }
  function chip(onTap) {
    const box = document.createElement('button');
    box.type = 'button'; box.className = 'kt-chip'; box.dataset.todayChip = ''; box.dataset.v = 'today'; paintChip(box);
    if (onTap) box.addEventListener('click', onTap);
    return box;
  }
  function words() {
    const state = read();
    return goals.map(([kind, label]) => label + (state.done.includes(kind) ? '(했음)' : '')).join(', ');
  }
  function strip() {
    const box = document.createElement('div');
    box.className = 'kt-today'; box.dataset.today = ''; paint(box); return box;
  }
  window.KkulToday = Object.freeze({mark, claim, strip, chip, words, state:read});
})();
