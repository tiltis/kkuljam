// A short, playable scene for the PC copy. Characters, map, walking poses
// and bubbles use the same renderer and artwork as the main village.
(() => {
  'use strict';
  if (!window.MorningWalk) return;
  const lines=[
    [['dori','어제 잘 잤어?',14,6],['bibi','꿀잠 잤어~!',176,15]],
    [['bibi','누구…?',12,7],['player','',144,8]],
    [['dori','난 도리! 반가워!',20,7],['player','반가워~',205,9]],
    [['sori','얘들아 머해~',8,5]]
  ];
  // Positions on the village ground in the camera window. The two who approach
  // the group arrive at different times. Keep their paths clear of the pair.
  const feet=[
    [[90,125,'right'],[211,129,'left'],[362,130,'left'],[-42,97,'right']],
    [[83,124,'down'],[145,130,'down'],[252,131,'down'],[28,107,'right']],
    [[103,127,'right'],[161,119,'down'],[243,132,'down'],[43,111,'right']],
    [[125,122,'left'],[188,125,'left'],[259,129,'left'],[62,126,'right']]
  ];
  let raf=0, scene=null;
  const node=(tag,cls,text)=>{
    const el=document.createElement(tag); if(cls)el.className=cls;
    if(text)el.textContent=text;return el;
  };
  function stop(){cancelAnimationFrame(raf);scene=null}
  function start(walk,done){
    stop();
    const wrap=document.querySelector('#morningOv');
    const head=node('header','morning-head'),title=node('h2','','느티나무 광장'),time=node('span','','아침');
    const figure=node('figure','vv-figure'),canvas=node('canvas','morning-scene');
    const lineBox=node('div','morning-words');
    lineBox.setAttribute('aria-live','polite');
    const label=node('span','morning-page'),row=node('nav','morning-nav');
    const btn=(label,fn)=>{const b=node('button','primary',label);b.type='button';b.onclick=fn;return b};
    let index=0, last=0, since=0;
    const now=new Date();now.setHours(10,45,0,0);KkulRhythm.previewAt(now,'맑음');
    const world=KkulWorld.snapshot(new Date(),{fixedWeather:'맑음'});
    const ids=['dori','bibi','player','sori'];
    const names=Object.fromEntries(KkuljamCompanions.list.map(n=>[n.id,n.name]));
    names.player=KkulAvatar.get().name;
    lines[1][1][1]='안녕! 난 '+KkulThings.josa(names.player,'이야','야')+'.';
    const back=btn('이전',()=>go(index-1)), next=btn('다음',()=>go((index+1)%lines.length));
    next.id='morningNext';back.id='morningPrev';
    function go(i){
      if(i<0 || i>=lines.length || since)return;
      last=index;index=i;since=performance.now();
      if(!i)last=i;
      back.disabled=next.disabled=true;
      figure.dataset.state='walking';lineBox.replaceChildren();
      label.textContent=(index+1)+' / '+lines.length;
    }
    function words(){
      const items=lines[index].map(([id,text,left,top])=>{
        const box=node('div','vs-bubble');
        box.dataset.speaker=id;box.dataset.channel=id==='player'?'field':'public';
        box.style.left=left+'px';box.style.top=top+'px';
        box.style.setProperty('--speaker-offset',(feet[index][ids.indexOf(id)][0]-left)+'px');
        box.append(node('b','vs-speaker',names[id]),node('span','vs-line',text));return box;
      });
      if(index===1||index===2)window.KkulBonds?.notice?.(index===1?'bibi':'dori');
      lineBox.replaceChildren(...items);
      next.textContent=index===3?'다시 보기':'다음';
      next.disabled=false;back.disabled=index===0;
      figure.dataset.state='ready';figure.dataset.frame=String(index+1);
    }
    canvas.width=192;canvas.height=112;canvas.setAttribute('aria-hidden','true');
    head.append(title,time);row.append(back,label,next);
    const panel=node('div','morning-panel'),tray=node('div','morning-actions');
    const exit=btn('마을 산책하기',walk);exit.id='morningWalk';
    tray.append(exit,btn('내 방으로',done));
    figure.append(canvas,lineBox);panel.append(head,figure,row,tray);wrap.replaceChildren(panel);
    const fit=()=>{const z=Math.min(1,Math.max(.5,(wrap.clientWidth-12)/320));panel.style.zoom=z};
    fit();scene={fit};go(0);
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let drawn=-100;
    function frame(t){
      if(!scene||!figure.isConnected)return;
      raf=requestAnimationFrame(frame);
      if(!since&&reduce||t-drawn<65)return;drawn=t;
      const sec=since?Math.max(0,t-since):9999;
      const progress=reduce||index===last?1:Math.min(1,sec/(index===3?1350:920));
      const q=progress*progress*(3-2*progress);
      const moving=progress<1;
      const tick=Math.floor(t/145);
      const actor=feet[index].map(([x,y,face],k)=>{
        const [a,b]=feet[last][k];const stepping=moving&&Math.abs(x-a)>3;
        return {id:ids[k],x:Math.round((a+(x-a)*q+32)/2),y:Math.round((b+(y-b)*q+58)/2),
          facing:stepping?(x>a?'right':'left'):face,stride:stepping?tick%4:-1,
          distanceScale:k===3?0.58+0.42*Math.max(0,Math.min(1,(b+(y-b)*q-107)/15)):1,
          emotion:k===1||k===3||index===1?'happy':'calm',poseGesture:k===1&&index===1?'wave':'still'};
      });
      if(moving||since)canvas.dataset.snail=[actor[3].x,actor[3].y,actor[3].distanceScale.toFixed(2)].join(',');
      KkulWorld.draw(canvas,{world,place:'square',frame:reduce?0:tick,environmentFrame:0,
        greetingActors:[actor[0],actor[1],actor[3]],position:actor[2],facing:actor[2].facing,
        player:actor[2].x<190,playerMood:index===2?'relaxed':'',action:actor[2].stride>=0?'move':index===1?'wave':'idle'});
      if(!moving&&since){since=0;words()}
    }
    raf=requestAnimationFrame(frame);
  }
  window.addEventListener('resize',()=>scene?.fit());
  window.KkulMorning=Object.freeze({start,stop});
})();
