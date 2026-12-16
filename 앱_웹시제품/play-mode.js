// Opt-in browser showcase. Its saves, memories and clock live only in this tab.
// The installed app always uses the user's own village and the normal consent flow.
(() => {
  'use strict';
  const mode = location.origin === 'https://appassets.androidplatform.net'
    ? '' : new URLSearchParams(location.search).get('mode');
  const demo = mode === 'demo', dev = mode === 'dev', guest = mode === 'guest';
  window.KkulMode = Object.freeze({demo, dev, guest});
  if (!demo && !dev && !guest) return;
  const story = demo && new URLSearchParams(location.search).get('story');
  const prefix = 'kkuljam/' + mode + (['jadu','village','care'].includes(story) ? '/scene12-'+story : '') + '/';
  let backing;
  // Guest play and one-off poster visits are in memory only. A shared tablet
  // must never restore a previous visitor's chat when the next person scans.
  const once=guest || new URLSearchParams(location.search).get('visit')==='once';
  if(!once) try { backing = window.sessionStorage; } catch (_) {}
  function sandbox(type) {
    const scope = prefix + type + '/', data = new Map();
    if (backing) for (let i=0; i<backing.length; ++i) {
      const k = backing.key(i);
      if (k.startsWith(scope)) data.set(k.slice(scope.length), backing.getItem(k));
    }
    return {
      get length(){ return data.size; },
      key(i){ return [...data.keys()][i] ?? null; },
      getItem(k){ return data.get(String(k)) ?? null; },
      setItem(k, v){ backing?.setItem(scope + k, String(v)); data.set(String(k), String(v)); },
      removeItem(k){ backing?.removeItem(scope + k); data.delete(String(k)); },
      clear(){ for(const k of data.keys()) this.removeItem(k); }
    };
  }
  Object.defineProperties(window, {
    localStorage:{value:sandbox('save')}, sessionStorage:{value:sandbox('session')}
  });
  window.addEventListener('storage', e => e.stopImmediatePropagation(), true);
  document.documentElement.dataset.mode = mode;
  if(guest){
    // Try choosing, wrapping or giving something straight away. Never written to the real room.
    localStorage.setItem('kkuljam.village.home.v1',JSON.stringify({
      bag:['acorn','daisy','pebble','tea','book','paper','paper','cone','paw-cookie','berry','ribbon-sky']
    }));
  }
  document.addEventListener('DOMContentLoaded', () => {
    for (const link of document.querySelectorAll('a[href="phone.html"],a[href="index.html"]')) {
      link.search = '?mode=' + mode + (once?'&visit=once':'') + (story==='care'?'&story=care&t=morning':'');
    }
    if(guest){document.title='잠깐 놀러 온 마을 · 꿀잠';return;}
    if(story==='care'){document.title='어젯밤 돌아보기 | 꿀잠 마을';return;}
    if(story==='jadu'){document.title='디엉과 문자 | 꿀잠 마을';return;}
    if(story==='village'){document.title='아침 인사 | 꿀잠 마을';return;}
    document.title = (demo ? '시연 · ' : '개발 · ') + document.title;
  });
})();
