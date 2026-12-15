'use strict';
// Sessions are [start ms, end ms, package, display name], sleeps are [start ms, end ms, optional stage-derived asleep minutes].
const minute = 60000;
function localDay(time, offset=0) {
  const d=new Date(time); d.setHours(0,0,0,0); d.setDate(d.getDate()+offset); return +d;
}
function clip(rows,start,end) {
  return rows.filter(r=>r[0]<end && r[1]>start)
    .map(r=>[Math.max(start,r[0]),Math.min(end,r[1]),r[2],r[3]]).sort((a,b)=>a[0]-b[0]);
}
function merged(rows) {
  const ranges=[];
  for(const [a,b] of rows.slice().sort((x,y)=>x[0]-y[0])){
    const last=ranges[ranges.length-1];
    if(last && a<=last[1]) last[1]=Math.max(last[1],b); else ranges.push([a,b]);
  }
  return ranges;
}
function total(rows) { return merged(rows).reduce((n,r)=>n+r[1]-r[0],0); }
function byApp(rows) {
  const apps=new Map();
  for(const r of rows){
    if(!apps.has(r[2])) apps.set(r[2],{name:r[3],times:[]});
    apps.get(r[2]).times.push(r);
  }
  return Array.from(apps.values(),app=>({name:app.name,times:merged(app.times),ms:total(app.times)}))
    .sort((a,b)=>b.ms-a.ms);
}
function nightFor(data,day) {
  const next=localDay(day,1);
  const sleeps=data.sleeps.filter(r=>r[1]>=day && r[1]<next).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
  if(!sleeps.length)return null;
  const [start,end,asleepMinutes]=sleeps[0];
  return {start,end,asleepMinutes,count:sleeps.length,before:clip(data.sessions,start-60*minute,start),
    during:clip(data.sessions,start,end),after:clip(data.sessions,end,Math.min(end+30*minute,data.now))};
}
function sample(now) {
  const d=localDay(now);
  // Anchor the example on yesterday so early-morning visits never include future sessions.
  const at=(day,h,m)=>{const t=new Date(localDay(d,day));t.setHours(h,m,0,0);return +t};
  const sessions=[],sleeps=[];
  function app(day,h,m,len,id,name){const s=at(day,h,m);sessions.push([s,s+len*minute,id,name])}
  for(const [i,h,m] of [[-3,0,20],[-2,1,0],[-1,0,42]]){
    sleeps.push([at(i,h,m),at(i,7,40)]);
    app(i-1,23,52,15,'messenger','메신저');app(i,0,11,10,'reader','문서 뷰어');
    app(i,7,51,7,'map','지도');app(i,12,35,14,'news','뉴스');
  }
  app(-1,0,25,11,'video','동영상');app(-1,3,12,3,'messenger','메신저');
  const screens=merged(sessions.map(r=>[r[0]-minute,r[1]+minute]));
  return {now:at(-1,23,59),sleep:'ok',usage:'ok',sessions,screens,sleeps};
}
if(typeof module!=='undefined' && module.exports) module.exports={clip,merged,total,byApp,nightFor,localDay,sample};
if(typeof document!=='undefined') initReport();
function initReport(){
  const device=location.origin==='https://appassets.androidplatform.net';
  const connection=document.getElementById('connection'),report=document.getElementById('report');
  const tools=document.getElementById('tools'),select=document.getElementById('day');
  let example=!device && (location.hash==='#example'||!!window.KkulMode?.demo||!!window.KkulMode?.guest);
  let data=example?KkulNight.example():null;
  if(document.referrer && new URL(document.referrer).origin===location.origin &&
      new URL(document.referrer).pathname===new URL('index.html',location.href).pathname && history.length>1){
    document.querySelector('.back').onclick=e=>{e.preventDefault();history.back()};
  }
  const time=ms=>{const d=new Date(ms),h=d.getHours();return (h%12||12)+':'+String(d.getMinutes()).padStart(2,'0')+' '+(h<12?'AM':'PM')};
  const date=ms=>new Date(ms).toLocaleDateString('ko-KR',{month:'long',day:'numeric'});
  const duration=ms=>ms<minute?'1분 미만':Math.round(ms/minute)+'분';
  function el(tag,text,parent,cls){
    const node=document.createElement(tag);if(text!==null)node.textContent=text;
    if(cls)node.className=cls;parent.append(node);return node;
  }
  function action(parent,label,href){
    const a=el('a',label,parent,'control');a.href=href;return a;
  }
  function fold(label,parent){
    const d=el('details',null,parent);el('summary',label,d);return d;
  }
  function list(rows,parent){
    const items=byApp(rows).flatMap(a=>a.times.map(r=>({name:a.name,r}))).sort((a,b)=>a.r[0]-b.r[0]);
    for(const {name,r} of items){
      const row=el('div',null,parent,'row');el('span',name,row);el('time',time(r[0])+' ~ '+time(r[1]),row);
    }
  }
  function stat(dl,label,value){const box=el('div',null,dl);el('dt',label,box);el('dd',value,box)}
  function summarize(rows){return rows.length?duration(total(rows)):'확인된 구간 없음'}
  function linkSettings(parent){
    el('p','수면은 삼성 헬스가 Health Connect에 공유한 기록이에요. 걸음 수와 심박은 Health Connect에서 읽고, 화면 시간은 휴대폰 사용 정보에서 확인해요. 필요한 항목만 허용해 주세요.',parent,'muted');
    action(parent,'수면','kkuljam://sleep');action(parent,'걸음 수','kkuljam://steps');
    action(parent,'심박','kkuljam://heart');action(parent,'화면과 앱 사용','kkuljam://usage');
    el('p','수면 중 심박을 보려면 수면과 심박을 모두 연결해 주세요. 마을에서 주민이 안부를 물어도 좋다면 내 방의 기록 설정에서 따로 켤 수 있어요.',parent,'muted');
  }
  function draw(){
    connection.replaceChildren();report.replaceChildren();tools.hidden=true;
    const exampleControl=document.getElementById('exampleControl');exampleControl.replaceChildren();
    if(!device){
      el('p',example?'가상의 일주일이에요. 내 휴대폰 기록은 읽지 않아요.':'휴대폰 기록은 Android 앱에서 확인할 수 있어요. 여기서는 예시로 먼저 둘러보세요.',connection,'muted');
      const b=el('button',example?'예시 닫기':'예시로 살펴보기',example?exampleControl:connection);b.onclick=()=>{example=!example;data=example?KkulNight.example():null;select.replaceChildren();draw()};
    }
    if(!data){if(device)el('p','기기의 연결 상태를 확인하고 있어요.',connection,'muted');return}
    if(device){
      const status=x=>x==='ok'?'읽기 허용됨':x==='denied'?'접근 꺼짐':'지금 읽을 수 없음';
      const options=fold('기록 연결 설정',connection);
      const usable=data.sleep==='ok'||data.usage==='ok'||data.stepsStatus==='ok';
      options.open=!usable;
      el('p',['수면 '+status(data.sleep),'화면 '+status(data.usage),'걸음 '+status(data.stepsStatus),'심박 '+status(data.heartStatus)].join(' · '),options,'sources');
      linkSettings(options);
      if(!usable){select.replaceChildren();return}
    }
    tools.hidden=false;
    const days=Array.from({length:7},(_,i)=>localDay(data.now,-i)),old=Number(select.value);
    select.replaceChildren(...days.map(day=>new Option(date(day),String(day))));
    select.value=String(days.includes(old)?old:KkulNight.lastMorning(data.now));
    const day=Number(select.value),night=nightFor(data,day),phone=data.usage==='ok';
    const summary=renderNight(report,data,day,el,fold);
    const daily=clip(data.sessions,day,Math.min(localDay(day,1),data.now));
    if(phone){
      const nightApps=clip(data.sessions,summary.from,Math.min(summary.to,data.now));
      const appTime=Math.round(total(nightApps)/minute),hours=Math.floor(appTime/60),remain=appTime%60;
      const appLabel=hours?hours+'시간'+(remain?' '+remain+'분':''):summarize(nightApps);
      const apps=fold('밤 9시~아침 6시 앱 사용 · '+appLabel,report);
      el('p','잠금을 푼 뒤 앱이 화면에 있던 시간이에요. 동시에 열린 앱은 합계에서 한 번만 세요.',apps,'muted');
      for(const a of byApp(nightApps)){
        const f=fold(a.name+' · '+duration(a.ms),apps);list(a.times.map(r=>[...r,'',a.name]),f);
      }
    }
    const part=el('section',null,report);el('h2','수면 기록 앞뒤',part);
    if(!night){
      el('p',data.sleep==='ok'?'이 날짜에 끝난 삼성 수면 기록이 없어요. 삼성 헬스에서 Health Connect로 수면 공유를 켰는지 확인할 수 있어요.':'수면 읽기를 연결하면 휴대폰 사용과 함께 볼 수 있어요.',part);
    }else{
      const times=el('dl',null,part,'night');
      stat(times,'시작',date(night.start)+' '+time(night.start));
      stat(times,'종료',date(night.end)+' '+time(night.end));
      if(Number.isInteger(night.asleepMinutes) && night.asleepMinutes>=0)
        stat(times,'수면 단계로 집계한 시간',night.asleepMinutes+'분');
      else el('small','수면 단계가 충분하지 않아 시작과 끝만 표시해요.',part);
      if(night.count>1)el('small','이날 끝난 수면 '+night.count+'개 중 가장 긴 기록이에요.',part);
      if(phone){
        const dl=el('dl',null,part);stat(dl,'시작 전 60분',summarize(night.before));stat(dl,'수면 기록과 겹침',summarize(night.during));
        if(night.before.length){
          const last=night.before.reduce((a,b)=>a[1]>=b[1]?a:b);
          el('p',last[1]===night.start?'수면 시작 시각에 ‘'+last[3]+'’ 사용 구간이 맞닿아 있어요.':
            '직전 한 시간에 마지막으로 확인된 ‘'+last[3]+'’ 사용은 '+time(last[1])+'에 끝났어요. '+duration(night.start-last[1])+' 뒤 수면 기록이 시작됐어요.',part);
        }
        const afterLabel=data.now<night.end+30*minute?'종료 후 지금까지':'종료 후 30분';
        for(const [label,rows] of [['시작 전 60분',night.before],['수면 기록과 겹친 구간',night.during],[afterLabel,night.after]]){
          if(rows.length)list(rows,fold(label+', '+summarize(rows),part));
        }
        if(night.during.length)el('small','두 기록의 시간이 겹쳐요. 이 정보만으로 그때 깨어 있었는지, 무엇 때문에 잠들기 어려웠는지는 알 수 없어요.',part);
        const recent=days.map(d=>nightFor(data,d)).filter(n=>n && n.before.length);
        if(recent.length>1){
          const f=fold('최근 밤을 나란히 보기',part);
          el('p','수면 전 한 시간에 앱 사용이 확인된 밤이에요.',f,'muted');
          for(const n of recent)el('p',date(n.end)+' 종료, 시작 '+time(n.start)+', 직전 사용 '+summarize(n.before),f);
        }
      }else el('p','앱 사용 접근을 허용하면 수면 기록 전후에 어떤 앱이 화면에 있었는지 볼 수 있어요.',part,'muted');
    }
    if(phone){
      const phonePart=el('section',null,report);el('h2',date(day)+'의 휴대폰 사용',phonePart);
      el('p','자정부터 '+(day===days[0]?time(data.now)+'까지':'다음 자정까지'),phonePart,'muted');
      const phoneStats=el('dl',null,phonePart);
      stat(phoneStats,'화면 켜짐',summarize(clip(data.screens,day,Math.min(localDay(day,1),data.now))));
      stat(phoneStats,'앱 사용',summarize(daily));
      for(const a of byApp(daily)){
        const f=fold(a.name+', '+duration(a.ms),phonePart);list(a.times.map(r=>[...r,'',a.name]),f);
      }
      el('p','화면 켜짐에는 잠금 화면도 포함돼요. 앱 사용은 잠금이 풀린 화면에서 시작과 끝이 확인된 구간을 합쳤어요. 동시에 열린 앱은 하루 합계에서 한 번만 세요. 최근 이벤트에서 빠진 구간이 있을 수 있어요.',phonePart,'muted');
    }
  }
  select.onchange=draw;
  window.clearDevice=()=>{data=null;select.replaceChildren();draw()};
  window.acceptDevice=payload=>{if(device){
    data=payload&&{...payload,example:false,sessions:payload.usage==='ok'?payload.sessions||[]:[],
      screens:payload.usage==='ok'?payload.screens||[]:[],sleeps:payload.sleep==='ok'?payload.sleeps||[]:[]};
    draw();
  }};
  draw();
}
