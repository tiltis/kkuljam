/* Stand-alone PC demonstration. The times and shared background in this scene
 * are fictional. Only the listed exchanges use the script. */
(() => {
  'use strict';
  if (!window.KkulMode?.demo) return;
  const story = new URLSearchParams(location.search).get('story');
  if (!['jadu','village','care'].includes(story)) return;
  const profile = {version:1,id:'player',name:'성현',species:'rabbit'};
  if (!localStorage.getItem('kkuljam.village.avatar.v1'))
    localStorage.setItem('kkuljam.village.avatar.v1',JSON.stringify(profile));
  if (story === 'care') return;
  if (story === 'village') {
    if(new URLSearchParams(location.search).get('o')!=='village') window.MorningWalk=true;
    return;
  }
  const initial = '성현아 나 쿠키 만들었는데 먹을랭?';
  const goodnight = '자나보넹 ㅠ 잘자~!!';
  const lines = [
    ['새벽 3시인데 잠이 안 와 미치겠어 ㅠㅠ', '어제 일찍 일어났던데… 요새 폰 게임도\n더 오래 하더라. 신경 쓰이는 일 있어?'],
    ['나도 모르겠어. 피곤한데 잠이 안 온다', '아… 답답하겠다', '🥺', '너 학회 준비하느라 커피 자주 마신댔지?\n저녁부터는 커피 안 마셔 보는 건 어때?'],
    ['이미 저녁부터는 안 마시고 있음..', '아 그래? 흠 그럼 뭐 때문일까~~\n혹시 짚이는 거 있어?'],
    ['사람 때매 스트레스;;', '누가 힘들게 해 ㅡㅡ?? 나한테 얘기해 봐'],
    ['🧸','🫶']
  ];
  const today = new Date();
  const at = (yesterday,h,m) => new Date(today.getFullYear(),today.getMonth(),today.getDate()-(yesterday?1:0),h,m,0).getTime();
  function next(history){
    if (history[0]?.from !== 'pal' || history[0].text !== initial ||
        history[1]?.from !== 'pal' || history[1].text !== goodnight) return null;
    let offset = 2;
    for (const turn of lines) {
      if (offset === history.length) return turn;
      if (history[offset++]?.from !== 'me') return null;
      for (const line of turn.slice(1)) {
        const m = history[offset++];
        if (m?.from !== 'pal' || m.text !== line) return null;
      }
    }
    return null;
  }
  const clean=t=>t.normalize('NFC').replace(/[ .?!,…;~ㅠㅜ]+/gu,'').replace('때문에','때매').replace('땜에','때매');
  function reply(input,history){
    const pair=next(history);
    if(!pair||input.replyTo||input.kind!==(pair[0]==='🧸'?'sticker':'text')||clean(input.text)!==clean(pair[0]))return null;
    return {text:pair[1],kind:input.kind,grounded:true,after:pair.slice(2)};
  }
  function stamp(time) {
    const when=new Date(time), h=when.getHours();
    const period=h<6?'새벽':h<12?'오전':'오후';
    return period+' '+(h%12||12)+':'+String(when.getMinutes()).padStart(2,'0');
  }
  window.JaduStory=Object.freeze({initial,goodnight,next,reply,stamp,
    greetingAt:at(true,21,0),goodnightAt:at(true,23,0),textAt:at(false,3,0)});
  document.documentElement.classList.add('jadu-demo');
})();
