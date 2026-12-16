/* Short game sounds made on the spot, without audio files: a tap, a neighbour's line, something picked up,
   a new page in the book, a small goal done. Quiet hours and the switch among the village tools silence them. */
(() => {
  'use strict';
  const KEY = 'kkuljam.village.sfx.v1';
  const tunes = {
    tap:[[523, .035]], talk:[[659, .045], [784, .055]], pick:[[659, .06], [880, .09]],
    found:[[659, .08], [880, .08], [1175, .17]], done:[[523, .08], [784, .14]], goal:[[784, .08], [988, .08], [1319, .2]]
  };
  let context = null, last = 0;
  function on() { try { return localStorage.getItem(KEY) !== 'off'; } catch (_) { return true; } }
  function set(value) { try { localStorage.setItem(KEY, value ? 'on' : 'off'); } catch (_) {} return on(); }
  function play(name) {
    const notes = tunes[name];
    if (!notes || !on() || window.KkulKeepsakes?.quiet?.()) return false;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    const stamp = performance.now();
    if (name === 'tap' && stamp - last < 90) return false;
    last = stamp;
    try {
      context = context && context.state !== 'closed' ? context : new C();
      if (context.state === 'suspended') context.resume().catch(() => {});
      let at = context.currentTime + .005;
      for (const [pitch, length] of notes) {
        const voice = context.createOscillator(), level = context.createGain();
        voice.type = 'triangle'; voice.frequency.value = pitch;
        level.gain.setValueAtTime(.0001, at);
        level.gain.exponentialRampToValueAtTime(name === 'tap' ? .028 : .05, at + .012);
        level.gain.exponentialRampToValueAtTime(.0001, at + length + .05);
        voice.connect(level); level.connect(context.destination);
        voice.start(at); voice.stop(at + length + .07);
        at += length;
      }
      return true;
    } catch (_) { return false; }
  }
  // Every button in the village and the message room answers a press with the same soft tap.
  document.addEventListener('click', event => {
    if (event.target?.closest?.('#villageOv button, #ovDM button, #villagePorch button, #homeMenu button, #homeMenu a')) play('tap');
  }, true);
  // A neighbour's new line in a speech bubble.
  let spoken = '';
  new MutationObserver(records => {
    for (const record of records) {
      const bubble = (record.target.nodeType === 1 ? record.target : record.target.parentElement)?.closest?.('.vs-bubble');
      if (!bubble || bubble.hidden) continue;
      const text = bubble.textContent;
      if (text && text !== spoken) { spoken = text; play('talk'); }
      return;
    }
  }).observe(document.documentElement, {subtree:true, childList:true, characterData:true});
  window.KkulSfx = Object.freeze({play, on, set});
})();
