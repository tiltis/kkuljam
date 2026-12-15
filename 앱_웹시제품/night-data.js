// One local calendar for the resident's cue and the private device report.
// Never persist the records or expose numeric data to a resident or dialogue model.
(function (root) {
  'use strict';
  const min=60000, valid=Number.isFinite;
  function at(day,offset,h=0,m=0) {
    const d=new Date(day);d.setDate(d.getDate()+offset);d.setHours(h,m,0,0);return +d;
  }
  function dateKey(day){
    const d=new Date(day);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  const lastMorning=now=>at(now,new Date(now).getHours()<6?-1:0);
  const rows=xs=>Array.isArray(xs)?xs.filter(Array.isArray):[];
  function screenMinutes(data,from,to){
    if(data.usage!=='ok'||data.now<to)return null;
    let end=from,ms=0;
    for(const [a,b] of rows(data.screens).filter(r=>valid(r[0])&&valid(r[1])&&r[0]<r[1]&&r[0]<to&&r[1]>from)
      .sort((l,r)=>l[0]-r[0])){
      ms+=Math.max(0,Math.min(b,to)-Math.max(end,a));
      end=Math.max(end,b);
    }
    // An empty UsageEvents result cannot establish zero use.
    return ms?Math.round(ms/min):null;
  }
  function read(data,day){
    const from=at(day,-1,21),to=at(day,0,6),previous=at(day,-1),next=at(day,1);
    const sleep=data.sleep==='ok'&&rows(data.sleeps).filter(([a,b])=>valid(a)&&valid(b)&&a<b&&b>=day&&b<next&&b<=data.now)
      .sort((l,r)=>(r[1]-r[0])-(l[1]-l[0]))[0];
    const beats=sleep&&data.heartStatus==='ok'&&rows(data.sleepHeart).find(([a,b,avg,lo,hi,n])=>
      a===sleep[0]&&b===sleep[1]&&[avg,lo,hi].every(valid)&&lo>0&&lo<=avg&&avg<=hi&&Number.isInteger(n)&&n>0);
    const steps=data.stepsStatus==='ok'&&data.now>=day&&rows(data.steps).find(([d,n])=>d===previous&&Number.isInteger(n)&&n>=0);
    return {from,to,previous,screen:screenMinutes(data,from,to),steps:steps?steps[1]:null,
      heart:beats?Math.round(beats[2]):null,range:beats?beats.slice(3,6):null,
      sleep:sleep&&Number.isInteger(sleep[2])&&sleep[2]>0&&sleep[2]<=Math.ceil((sleep[1]-sleep[0])/min)?sleep[2]:null,
      start:sleep?sleep[0]:null,end:sleep?sleep[1]:null,
      onset:sleep&&sleep[0]>=at(day,-1,12)&&sleep[0]<at(day,0,6)?(sleep[0]-day)/min:null};
  }
  function summarize(data,day=lastMorning(data.now)){
    day=at(day,0);
    const week=Array.from({length:7},(_,i)=>read(data,at(day,i-6))),today=week[6];
    const out={date:dateKey(day),example:data.example===true,from:today.from,to:today.to,previous:today.previous,
      start:today.start,end:today.end,days:week.map((_,i)=>at(day,i-6))};
    for(const name of ['screen','steps','heart','sleep','onset']){
      const series=week.map(d=>d[name]),value=series[6],past=series.slice(0,6).filter(valid).sort((a,b)=>a-b);
      const n=past.length,baseline=n<3?null:(past[(n-1)>>1]+past[n>>1])/2;
      const delta=value==null||baseline==null?null:value-baseline;
      out[name]={value,baseline,series,n,diff:delta==null?null:Math.sign(delta)*Math.round(Math.abs(delta))};
    }
    if(today.range)[out.heart.min,out.heart.max,out.heart.count]=today.range;
    // Salience for a gentle greeting only. These are not health thresholds.
    out.kind=out.screen.diff>=30?'screen':out.onset.diff>=40?'late':out.sleep.diff<=-40?'sleep':
      out.steps.diff>=2000?'steps':out.heart.value!=null?'heart':
      [today.steps,today.screen,today.sleep,today.start].some(valid)?'steady':null;
    return out;
  }
  function example(now=Date.now()){
    const data={example:true,now:at(now,-1,23,59),sleep:'ok',usage:'ok',stepsStatus:'ok',heartStatus:'ok',
      sleeps:[],sleepHeart:[],steps:[],sessions:[],screens:[]};
    // Only fictional, completed days. The detail view uses these same intervals.
    for(let i=0;i<7;i++){
      const d=at(data.now,i-6),start=at(d,0,0,[12,34,15,29,47,18,74][i]),end=at(d,0,7,[51,52,34,58,42,46,58][i]);
      const bpm=[59,62,57,60,64,60,61][i];
      data.sleeps.push([start,end,Math.round((end-start)/min)-[17,27,24,19,24,26,27][i]]);
      data.sleepHeart.push([start,end,bpm,bpm-7,bpm+15,354+i*7]);
      data.steps.push([at(d,-1),[6214,4890,8741,5130,6826,7400,8274][i]]);
      function use(start,len,id,name){
        data.sessions.push([start,start+len*min,id,name]);
        data.screens.push([start-min,start+(len+1)*min]);
      }
      use(at(d,-1,21,26),[18,37,14,28,24,40,49][i],'messenger','메신저');
      use(at(d,-1,23,36),[17,14,23,31,36,18,42][i],'reader','문서 뷰어');
      if(i===6){
        use(at(d,0,0,29),28,'video','동영상');
        use(at(d,0,3,12),3,'messenger','메신저');
      }
      use(end+11*min,7,'map','지도');
    }
    return data;
  }
  let cue=null;
  const api={summarize,example,lastMorning,at,dateKey,
    update(data){
      cue=null;
      if(!data||!valid(data.now))return;
      const {kind,date,example}=summarize(data);
      if(kind)cue=Object.freeze({kind,date,example});
    },
    current:()=>cue&&(cue.example||cue.date===dateKey(lastMorning(Date.now())))?cue:null,
    open(){
      const link=document.getElementById('sleepPhone');
      if(link)location.assign(link.href+(cue?.example?'#example':''));
    }
  };
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.KkulNight=Object.freeze(api);
})(globalThis);
