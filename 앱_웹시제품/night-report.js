// Private report UI. Never interpolate app labels or records into HTML.
(function(){
  'use strict';
  const numbers=new Intl.NumberFormat('ko-KR');
  const stamp=t=>new Date(t).toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'});
  function duration(m){return m>=60?Math.floor(m/60)+'시간'+(m%60?' '+m%60+'분':''):m+'분'}
  const metrics=[
    ['screen','화면 켜짐','분',duration,'#975173'],
    ['steps','걸음 수','걸음',n=>numbers.format(n)+'걸음','#397054'],
    ['heart','수면 중 심박','bpm',n=>n+' bpm','#ae4f40'],
    ['sleep','수면 시간','분',duration,'#635897']
  ];
  window.renderNight=function(report,data,day,el,fold){
    const night=KkulNight.summarize(data,day);
    const paper=el('div',null,report,'night-summary');
    const title=el('div',null,paper,'night-heading');
    el('strong',day===KkulNight.lastMorning(data.now)?'어젯밤 돌아보기':stamp(day)+' 돌아보기',title);
    el('span',data.example?'예시 기록':'기기 기록',title);
    const head=el('div',null,paper,'nm-row nm-labels');
    for(const s of ['기록',stamp(day)+' 기준','최근 7일','평소보다'])el('span',s,head);
    for(const [key,label,unit,format,color] of metrics){
      const item=night[key],v=item.value;
      const row=el('div',null,paper,'nm-row');row.style.setProperty('--metric',color);
      el('span',label,row);el('strong',v==null?'기록 없음':format(v),row);
      const chart=el('span',null,row,'nm-chart');
      const peak=Math.max(1,...item.series.filter(Number.isFinite));
      chart.setAttribute('role','img');
      chart.setAttribute('aria-label',item.series.map((n,i)=>stamp(key==='steps'?KkulNight.at(night.days[i],-1):night.days[i])+' '+(n==null?'기록 없음':format(n))).join(', '));
      for(const n of item.series){
        const bar=el('i',null,chart,n==null?'empty':'');
        if(n!=null)bar.style.height=Math.max(1,Math.round(n/peak*20))+'px';
      }
      const diff=item.diff;
      el('span',diff==null?'–':diff===0?'같음':(diff>0?'+':'−')+numbers.format(Math.abs(diff))+(key==='heart'?' ':'')+unit,row);
    }
    const note=el('p',null,report,'nm-note');
    const parts=[];
    if(night.screen.value!=null)parts.push('밤 9시부터 아침 6시까지 화면이 '+duration(night.screen.value)+' 동안 켜져 있었어요.');
    if(night.heart.value!=null)parts.push('수면 기록 중 평균 심박은 '+night.heart.value+' bpm이에요. 측정 '+numbers.format(night.heart.count)+'회의 범위는 '+night.heart.min+'~'+night.heart.max+' bpm이에요.');
    note.textContent=parts.join(' ')||'기록이 들어온 항목부터 보여 드려요.';
    const info=fold('지난 7일의 수치와 비교 기준',report);
    el('p','화면 시간은 전날 밤 9시부터 당일 아침 6시까지예요. 잠금 화면도 포함해요. 걸음 수는 전날 하루, 심박은 이날 끝난 가장 긴 수면 기록 안에서 잰 평균이에요. 수면 시간은 수면 단계가 있을 때만 표시해요.',info);
    el('p','평소는 직전 6일 중 기록이 있는 날의 중앙값이에요. 3일 미만이면 비교하지 않아요. 막대는 항목별로 가장 큰 값을 기준으로 그려요. 빈칸은 확인할 수 없는 기록이에요.',info,'muted');
    for(const [key,label,unit,format] of metrics){
      const item=night[key];
      const f=fold(label+(item.baseline!=null?' · '+item.n+'일치 중앙값 '+numbers.format(item.baseline)+' '+unit:''),info);
      item.series.forEach((n,i)=>{
        const row=el('div',null,f,'row');
        el('span',stamp(key==='steps'?KkulNight.at(night.days[i],-1):night.days[i])+(key==='steps'?' 하루':''),row);
        el('span',n==null?'기록 없음':format(n),row);
      });
    }
    return night;
  };
})();
