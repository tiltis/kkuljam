/* A private conversation and a shared sighting have different audiences.
   Only a catalogue object can become a shared sighting. Raw field lines stay in the open chat. */
(() => {
  'use strict';
  const spaces=text=>String(text||'').normalize('NFC').trim();
  const subject=(word,a,b)=>word+((word.charCodeAt(word.length-1)-44032)%28?a:b);
  const nameRequest=/별명|애칭|뭐라고\s*부르|뭐로\s*부르/;
  const tasteRequest=/(?:내가|나는|난|내)\s*.{0,18}(?:취향|좋아한다고|좋아했|좋아하(?:지|더라))|내\s*취향/;
  const asking=/[?？]|뭐였|뭐더라|뭐랬|뭐라고\s*했|기억나|기억해\s*[?？]|뭔지|다시\s*말해/;
  const clarify=/아니|정정|말고|아니라|아니고|그\s*뜻|사실은/;
  const entrust=/기억해\s*(?:줘|둬|줄래)|기억해놔|기억해두|기억해\s*$/;
  const distress=/속상|힘들|지쳤|지쳐|걱정|불안|우울|짜증|자책|죽고|자해|못\s*자|잠이?\s*안|응급실|입원|수술|쓰러지(?:셔|셨|졌)|중환자|돌아가셨|세상을?\s*떠|사망|장례|해고|잘렸|실직|암(?:이래|이라|이야)|교통사고|이혼|절교|헤어졌/;
  function statement(text, known=[]) {
    const t=spaces(text);
    if(!t || /(?:친구|동생|선배|후배|교수님)(?:의|은|가|이)?\s*(?:별명|이름|취향)|좋아하지\s*않|싫어|안\s*좋아|별로|부르지\s*마|기억하지/.test(t))return null;
    const corrected=clarify.test(t);
    let tail=t.split(/(?:말고|아니라|아니고|정확히는|정정하면)/).at(-1).trim();
    tail=tail.replace(/[,!.]?\s*기억해.*$/,'').trim().replace(/[.!,~]+$/,'');
    if(asking.test(tail))return null;
    const value='([가-힣a-zA-Z0-9][가-힣a-zA-Z0-9·-]{0,13}?)';
    const nick=tail.match(new RegExp('(?:내\\s*(?:별명|애칭|이름)(?:은|는|이|가)?\\s*)'+value+'(?:이야|야|이라고|라고|로|으로|입니다|이에요|예요)$')) ||
      tail.match(new RegExp('(?:^|\\s)'+value+'(?:이라고|라고|으로|로)\\s*불러(?:줘|줄래|도\\s*돼|달라|주면)'));
    if(nick)return {kind:'nickname',value:nick[1],corrected};
    const taste=tail.match(/(?:^|나는\s*|난\s+|내가\s+|취향은\s+)([가-힣a-zA-Z]{1,12}(?:\s+[가-힣a-zA-Z]{1,9})?)(?:을|를|이|가)\s*(?:더\s*|제일\s*)?(?:좋아해|좋아하지|좋더라|좋아|좋아한다)(?:요|고)?$/);
    if(taste){
      const value=({고양:'고양이',오:'오이'})[taste[1]]||taste[1].replace(/^(?:나는|내가|나는?\s|난\s)\s*/,'');
      const explicitOther=/^(?:[^\s,]{1,10}(?:은|는|이|가)|넌|걘|쟨)\s/.test(t)&&!/^(?:나는|난|내가|저는|취향은)\s/.test(t);
      if(!explicitOther&&!/(?:은|는|이가)\s/.test(value))return {kind:'taste',value,corrected};
    }
    if(corrected && tail!==t){
      const old=t.split(/말고|아니라|아니고/)[0].trim();
      const prior=known.find(f=>f.value&&old.endsWith(f.value));
      const bare=tail.match(/^([가-힣a-zA-Z0-9]{1,15}?)(?:이야|야|이라고|라고|이에요|예요)$/);
      if(bare&&prior)return {kind:prior.kind,value:bare[1],corrected:true};
    }
    return null;
  }
  function facts(history){
    const latest={};
    for(const m of history||[]){
      if(m.from!=='me')continue;
      const f=statement(m.text,Object.values(latest));
      if(f)latest[f.kind]={...f,ref:m.id,at:m.at};
    }
    return latest;
  }
  function factReply(id,text,history,source){
    const latest=facts(history),book=window.KkulKeepsakes;
    const stored=book?.policy().personal?book.items(id).filter(i=>i.kind==='topic'&&i.value):[];
    const asked=asking.test(text);
    const askingForOther=/(?:너|네|니|친구|동생|선배|후배|교수님)(?:의|가|는)?\s*(?:별명|애칭|이름|취향)/.test(text);
    const kind=askingForOther?'':nameRequest.test(text)?'nickname':tasteRequest.test(text)?'taste':'';
    if(asked&&kind && !entrust.test(text)){
      const memory=stored.find(i=>i.topic===kind),fact=latest[kind];
      const useMemory=memory && (!fact || Number.isFinite(fact.at)&&memory.at>fact.at);
      const value=useMemory?memory.value:fact?.value;
      if(!value)return /(?:내|나를|날)\s*(?:가|별명|애칭|취향|뭐라고|뭐로)/.test(text)?{text:kind==='nickname'?'어떤 별명으로 불러 달랬는지 기억이 안 나.':'그건 아직 잘 모르겠어.',grounded:true}:null;
      return {text:kind==='nickname'?value+'. 그렇게 불러 달랬지.':subject(value,'을','를')+' 좋아한다고 했어.',grounded:true,references:!useMemory&&fact?.ref?[fact.ref]:[],memoryId:useMemory?memory.id:undefined};
    }
    const f=statement(text,[...Object.values(latest),...stored.map(m=>({kind:m.topic,value:m.value}))]);
    if(!f)return null;
    const prev=stored.find(i=>i.topic===f.kind);
    const memory=(entrust.test(text)||(f.corrected&&prev))?book?.rememberValue(id,f.kind,f.value,source):null;
    const answer=f.kind==='nickname'?(f.corrected?'아, '+f.value+'! 그렇게 부를게.':f.value+'! 응, 그렇게 부를게.') :
      (f.corrected?'아, '+f.value+' 쪽이구나.':subject(f.value,'을','를')+' 좋아하는구나.');
    return {text:answer+(entrust.test(text)&&!memory?' 지금 이 대화에서만 기억할게.':''),grounded:true,memoryId:memory?.id};
  }
  function sharedLook(id,object,place){
    const book=window.KkulKeepsakes;
    if(!book?.policy().keepsakes || !object || !place)return null;
    // Look up the object again by its ID. A nickname, caption or message can never enter this record.
    const world=book.world().state;if(!world)return null;
    const ref=window.KkulWorld.layout(world,place).objects.find(row=>row.id===object.id);
    if(!ref || ref.action==='travel')return null;
    const day=world.dayKey;
    return book.add({kind:'moment',resident:id,title:ref.label,action:'look',from:'together',place,
      text:'함께 들여다봤어요.',source:['look',day,id,place,ref.id].join('/')});
  }
  function lookBack(id,text){
    // The player's own telling ("조개껍데기 주웠어") is not a question about an earlier telling.
    if(/(?:주웠|찾았|땄|발견했|샀|만들었|봤)(?:어|다|지|네|는데)?[.!~\s]*$/.test(text)&&!/[?？]|뭐|무슨|어디|누가|기억|했지|랬지|더라/.test(text))return null;
    if(!/(아까|그때|아까의|저번|지난번|주웠다(?:는|고)|주운\s*(?:게|거|건)|그거|그게|그건|그[\s\S]{0,4}(?:돌|꽃|벤치|나무|물건|조개|잎|열매|도토리|솔방울|깃털|유리)|같이\s*(?:본|봤)|함께\s*본)/.test(text)||
       !/(?:봤|본|보던|보았|들여다|돌|벤치|꽃|화단|무슨\s*물건|어디서|그거\s*뭐|그게\s*뭐|주웠|찾았|얘기했|말했|뭐\s*(?:주|찾|봤)|조개|열매|도토리|솔방울|깃털|유리|어떻게\s*했)/.test(text))return null;
    const book=window.KkulKeepsakes;
    const moments=book?.policy().keepsakes?book.items(id).filter(i=>i.kind==='moment'&&['look','told'].includes(i.action)):[];
    const m=moments.find(i=>i.action==='told'&&text.replace(/\s/g,'').includes(i.title.replace(/\s*이야기$/,'').replace(/^주운\s*/,'')))||moments[0];
    if(!m)return null;
    const where=window.KkulWorld?.places?.[m.place]||'마을';
    if(m.action==='told')return {text:where+'에서 주웠다던 '+m.title.replace(/\s*이야기$/,'').replace(/^주운\s*/,'')+' 얘기지?',memoryId:m.id,grounded:true};
    // The place name is already in the object's title ("조약돌 물가" and "햇볕 든 조약돌"): say it once.
    const doubled=where.split(/\s+/).some(w=>w.length>1&&m.title.includes(w));
    return {text:(doubled?'같이 본 ':where+'에서 같이 본 ')+m.title+' 얘기지?',memoryId:m.id,grounded:true};
  }
  // What the player tells about the scene becomes a short, allowed keepsake: only the object word is kept.
  function tellMoment(id,text,ctx){
    const book=window.KkulKeepsakes;
    if(!book?.policy().keepsakes||!ctx?.place)return null;
    const m=text.match(/(조약돌|돌멩이|돌|꽃잎|꽃|나뭇잎|낙엽|나뭇가지|씨앗|잎|도토리|솔방울|조개껍데기|조개|열매|깃털|바다유리|유리\s*조각|유리조각|유리|조각)(?:을|를|이|가|도)?\s*(?:하나\s*|두\s*개\s*|세\s*개\s*|한\s*개\s*|한\s*장\s*|두\s*장\s*|한\s*송이\s*|한\s*줌\s*|한\s*톨\s*|한\s*조각\s*)?(?:주웠|찾았|발견했|땄|주웠어)/);
    if(!m||/[?？]/.test(text))return null;
    let day='';try{day=book.world().state?.dayKey||'';}catch(_){}
    return book.add({kind:'moment',resident:id,title:'주운 '+m[1]+' 이야기',action:'told',from:'together',place:ctx.place,
      text:'함께 이야기 나눈 일이에요.',source:['told',day||new Date().toDateString(),id,ctx.place,m[1]].join('/')});
  }
  // Read only explicit quantity repairs from this room's user turns. Keep the
  // original unit and provenance; a plan, reported speech or estimate is not a fact.
  const amountUnit='(?:묶음|봉지|상자|조각|마리|자루|송이|장|권|개|잔|쌍|명)';
  const amountValue='(?:\\d{1,4}|열(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉)?|스무|한|두|세|네|다섯|여섯|일곱|여덟|아홉)';
  const uncertainCount=/[?？“”"'「」『』]|(?:이?라고|라구|냐고|다며|라며).{0,12}(?:말|했|썼|들)|(?:말하길|말하기를|들었는데|라던데|랬대|였대|이래|라더라)|아마|대략|대충|적어도|많아야|쯤|정도|같아|같았|같구|아닐까|만약|모르|있다면|예정|목표|계획|(?:준비|살|사|챙길|늘릴|줄일|보낼)\s*(?:거야|예정)|(?:일|할|될)\s*(?:수도|것)/;
  const valuesIn=t=>Array.from(t.matchAll(new RegExp('(?<![가-힣a-zA-Z0-9.,])('+amountValue+')\\s*('+amountUnit+')(?!월|국|념|선|어|소)','g')),
    m=>({number:m[1],unit:m[2],at:m.index,end:m.index+m[0].length,value:m[1]+(/^[0-9]/.test(m[1])?'':' ')+m[2]}));
  const repaired=(t,values)=>{
    if(values.length!==2||uncertainCount.test(t)||/(?:로|으로)\s*(?:할|하자|해볼|바꾸자|바꿀까)/.test(t))return false;
    const [old,next]=values;
    if(old.value===next.value)return false;
    return /^(?:(?:이|가|은|는|도)?\s*(?:말고|아니고|아니라|아냐|아니다|아니야)|[,.;!\s]+(?:정확히는|정정하면|아니))[,! .\s]*$/.test(t.slice(old.end,next.at)) &&
      /^(?:(?:이었|였)(?:어|어요|지|네|다)|이야|야|이에요|예요|이더라|더라|이네|네|이다|다|(?:으로|로)\s*(?:정정할게|정정했어|고쳤어)|[!~.ㅋㅎ\s]*)[.!~ㅋㅎ\s]*$/.test(t.slice(next.end).trimStart());
  };
  const sensitiveCount=/자해|자살|죽고\s*싶|복용|투약|처방|수면제|알약|진통제|혈압|심박|비밀번호|주민번호|전화번호/;
  function amountReply(text,history){
    if(sensitiveCount.test(text))return null;
    const own=valuesIn(text);
    if(own.length===2&&/말고|아니고|아니라/.test(text)&&!/[?？]/.test(text)){
      if(/[“”「」『』"]|(?:라고|라며|냐고).{0,8}(?:말했|했어|하더라)/.test(text))
        return {text:'아, 그렇게 말했다는 거구나.',grounded:true};
      if(/예정|계획|하려고|준비할|바꿀까|(?:로|으로)\s*하자/.test(text))
        return {text:'그렇게 준비할 생각이구나.',grounded:true};
      if(/아마|대략|쯤|정도|것\s*같|지도\s*몰라/.test(text))
        return {text:'아직 확실한 건 아니구나.',grounded:true};
    }
    if(repaired(text,own))return {text:'아, '+subject(own[1].value,'이었구나.','였구나.'),grounded:true};
    const unit=text.match(new RegExp('몇\\s*('+amountUnit+')'))?.[1];
    if(!unit||!/(?:아까|고쳤|정정|몇.{0,9}(?:였더라|랬지|라고\s*했|이었지|였지))/.test(text))return null;
    const uncertain={text:'어느 물건 얘기인지 조금만 짚어 줄래?',grounded:true};
    if(/단톡|다른\s*(?:방|주민)|디엠|DM|한테\s*(?:말|보낸)|한테서|에게\s*(?:말|보낸)/i.test(text))return {text:'그 방에서 한 얘기는 내가 몰라.',grounded:true};
    const terms=t=>Array.from(t.matchAll(/[가-힣A-Za-z]{2,}/g),m=>m[0].replace(/(?:에는|에서|으로|하고|이나|이랑|(?:이|가|은|는|에|을|를))$/,''))
      .filter(w=>w.length>1&&!/^(?:아까|사실|그런데|근데|그러고|잠깐|정정|고쳤|고친|정확|말고|아니|그거|이거|내가|방금|어떤|수량|몇개|몇장|있었|였더|원래)/.test(w));
    const prior=[],confirmed=[];
    for(const m of history||[]){
      if(m.from!=='me'||!m.text||sensitiveCount.test(m.text)||uncertainCount.test(m.text))continue;
      const vs=valuesIn(m.text);
      if(repaired(m.text,vs)){
        const [old,next]=vs;
        const correctionClause=m.text.slice(0,old.at).split(/[.!?…。]/).at(-1);
        const names=terms(correctionClause);
        const previous=prior.filter(p=>p.value===old.value&&(!names.length||p.keys.some(k=>names.includes(k))));
        const anchor=previous.length&&new Set(previous.map(p=>p.group)).size===1?previous.at(-1):null;
        const keys=names.length?names:anchor?.keys||[],group=anchor?.group||(keys.length?keys.join('/'):m.id||confirmed.length);
        const refs=Array.from(new Set([...(anchor?.refs||[]),m.id].filter(Boolean)));
        const fact={value:next.value,unit:next.unit,was:old.unit,keys,group,refs};
        confirmed.push(fact);prior.push(fact);
      }else if(vs.length===1){
        const v=vs[0],keys=terms(m.text.slice(0,v.at));prior.push({value:v.value,keys,group:keys.join('/')||m.id,refs:[m.id].filter(Boolean)});
      }
    }
    const candidates=confirmed.filter(c=>c.unit===unit||c.was===unit);
    if(!candidates.length)return null;
    const words=terms(text),hits=candidates.filter(c=>c.keys.some(k=>words.includes(k)));
    const named=hits.at(-1);
    const recent=/정정|고쳤|고친|바꿨|고쳐/.test(text);
    const generic=words.every(w=>new RegExp('^'+amountUnit+'(?:라고|으로|로|이었|였|이더|이라|인|이야|야)?').test(w)||/^(아까|방금|조금전|금방|저번|정확|마지막|최종|정정|고쳤|고친|수정|바꾼|바꿨|말한|말했|수량|개수|기억|도대체|그러고|보니|혹시|결국|하나|대체|그것|그때|그건|그걸|내가|이었|였더|였지)/.test(w));
    const otherNoun=/(?:다른|딴)\s*(?!거|것|건)[가-힣]{1,15}\s*(?:는|은|이|가|을|를)?\s*몇/.test(text);
    const hit=named||(recent&&generic&&!otherNoun&&new Set(candidates.map(c=>c.group)).size===1?candidates.at(-1):null);
    if(!hit)return uncertain;
    return {text:hit.unit===unit?hit.value+'. 그렇게 고쳤어.':'마지막에 말한 건 '+subject(hit.value,'이야.','야.'),grounded:true,references:hit.refs};
  }

  // A written/drawn detail belongs to a particular surface, not to the
  // conversation's last topic. Keep only first-hand clauses from this room.
  const markKinds=[
    ['drawing',/그려(?:져|진|졌)/],['writing',/적혀|쓰여|써져|적힌|쓰인/],
    ['engraving',/새겨(?:져|진|졌)/],['stamp',/찍혀|찍힌/],['attachment',/붙어|붙은/],
    ['embroidery',/수놓[아인]|수놓여/]
  ];
  const surfaces=/([가-힣A-Za-z0-9]+?)(?:의)?\s+(뒷면|뒤쪽|뒷쪽|뒤|앞면|앞쪽|앞|뚜껑|표지|바닥|손잡이|윗면|밑면|안쪽|겉면|옆면|모서리|가운데)(?:에는|에도|에만|엔|에|에선)?(?=\s|[?!.,]|$)/;
  const side=s=>/^(뒤|뒷)/.test(s)?'뒷면':s.startsWith('앞')?'앞면':s;
  function surfaceMark(clause){
    const target=clause.match(surfaces);
    const kind=markKinds.find(([,re])=>re.test(clause));
    if(!target||!kind)return null;
    return {owner:target[1],surface:side(target[2]),kind:kind[0],detail:clause.slice(target.index+target[0].length).trim()};
  }
  const uncertainMark=/아마|모르|같아|같았|아닐까|만약|다고\s*(?:했|들)|다더라|없었|아니었|안\s*보|있었나|있었지|있었을/;
  function observedDetail(mark){
    return mark.detail.match(/^(.{1,44}?)(?:\s*있더라|\s*있었(?:어|다)|\s*있었더라|\s*있었네)[~ㅋㅎ\s]*$/)?.[1].trim();
  }
  function describedMark(text,history){
    if(sensitiveCount.test(text)||distress.test(text)||/단톡|다른\s*방|한테만|에게만/.test(text))return null;
    const key=surfaceMark(text);
    if(!key||!/(?:기억나|말했|있었(?:지|더라)|했(?:더라|지)|뭐였)/.test(text))return null;
    if(/무슨\s*색|어떤\s*색|색깔|누가|언제|몇\s*개|누구|어느\s*쪽/.test(text))return null;
    for(const m of [...(history||[])].reverse()){
      if(m.from!=='me'||sensitiveCount.test(m.text)||distress.test(m.text))continue;
      for(const clause of spaces(m.text).split(/[.!?？。\n]+/).reverse()){
        const fact=surfaceMark(clause);
        if(!fact||fact.surface!==key.surface||fact.kind!==key.kind||fact.owner!==key.owner)continue;
        if(uncertainMark.test(clause))
          return {text:'그건 확실히 못 들었어.',grounded:true};
        const observed=observedDetail(fact);
        if(observed)return {text:'응. '+observed+' 있었다고 했지.',grounded:true,
          recalledMark:true,references:m.id?[m.id]:[]};
      }
    }
    return null;
  }
  function noticeMark(id,text){
    const clause=text.trim().replace(/[.!~…]+$/,'');
    if(/[?？.!“”"]/.test(clause)||uncertainMark.test(clause)||sensitiveCount.test(clause))return null;
    const fact=surfaceMark(clause),detail=fact&&observedDetail(fact);
    if(!detail)return null;
    if(clarify.test(clause))return {text:'아, '+detail+' 있었구나.',grounded:true};
    return {text:detail+(id==='nabi'?' 있었네.':id==='dori'?' 있었구나!':' 있었구나.'),grounded:true};
  }

  function contextual(id,text,history,source){
    if(!/[“”「」"]|라고\s*(?:했|말)/.test(text)&&/(?:약속|일정|모임)(?:은|는|을|도)?\s*(?:지금은?\s*|아직\s*|새로\s*)?(?:잡지|정하지|만들지)\s*(?:마(?:요)?|말자)|(?:초대|제안|권유)(?:는|를|도)?\s*(?:그만|하지\s*마)/.test(text)){
      return {text:id==='bibi'?'응.':id==='sori'?'으응. 그냥 얘기하자.':'알았어. 지금은 얘기만 하자.',grounded:true};
    }
    if(!/[“”「」"]|라고\s*(?:했|말)/.test(text)&&(/투덜|하소연|푸념|들어\s*만|(?:조언|해결책|해결\s*방법).{0,18}들어/.test(text)&&window.KkulDialogue?.wantsNoAdvice?.(text,[])||/(?:그냥|걍|잠깐|조용히)\s*(?:내\s*말\s*)?들어\s*(?:만\s*)?(?:줘|주라|주면)|(?:해결책|조언).{0,16}(?:안\s*해도\s*돼|필요\s*없어|됐어|말고)/.test(text))){
      const voices={mugi:'어어. 듣고 있어.',bami:'응. 듣고 있어.',nabi:'엉, 그랬구나.',dori:'응응.',tori:'아, 그랬구나.',nunu:'으응.',bibi:'응.',dot:'그랬구나.',podo:'응, 듣고 있어.',sori:'으응. 듣고 있어.',miyu:'응. 듣기만 할게.',jadu:'응, 들을게. 하고 싶은 만큼만 말해.'};
      return {text:voices[id]||'응.',grounded:true};
    }
    if(distress.test(text))return null;
    const amount=amountReply(text,history);if(amount)return amount;
    const fact=factReply(id,text,history,source);if(fact)return fact;
    const mark=describedMark(text,history);if(mark)return mark;
    // For a two-person loan, keep the speaker's roles and wording together.
    // A place, a colour, or an earlier question about the item is not evidence of who lent it.
    const item=text.match(/([가-힣A-Za-z0-9]{1,16}?)(?:을|를)\s*빌(?:렸|린|려준|려\s*줬)/)?.[1];
    if(item&&/누가|누구/.test(text)&&/했지|했더라|랬지|기억/.test(text)){
      const own=(history||[]).filter(m=>m.from==='me');
      for(let i=own.length-1;i>=0;i--){
        const row=own[i];
        if(!row.text.includes(item))continue;
        if(asking.test(row.text)||/누가|누구/.test(row.text))continue;
        const roles=/빌려\s*(?:준|줬)|빌린\s*(?:사람|건)|(?:한테|에게|한테서|에게서)\s*.{0,20}빌렸/.test(row.text);
        if(roles&&!/[?？]|만약|모르|일까|하려고|아마/.test(row.text)&&row.text.length<=95&&!own.slice(i+1).some(m=>clarify.test(m.text))){
          return {text:'“'+row.text.replace(/^(?:그리고|아까)\s+/,'').replace(/[.! ]+$/,'')+'”라고 했어.',grounded:true,references:row.id?[row.id]:[]};
        }
        if(roles||clarify.test(row.text))break;
      }
      return {text:'누가 누구한테 빌렸는지는 잘 모르겠어.',grounded:true};
    }
    // "아까 거 다시 말해줘": the player's own last statement, in their words.
    if(/^(?:아까|방금|그)\s*(?:거|것|말|얘기)?\s*(?:말이야|말야)?.{0,4}(?:다시|한\s*번\s*더)\s*(?:말해|알려|얘기해|이야기해|들려)\s*(?:줘|봐|줄래|주라)?[.!?~\s]*$/.test(text)){
      const said=(history||[]).filter(m=>m.from==='me'&&m.text&&m.text!==text&&m.text.length>=6&&!/^(?:ㅇㅇ|ㄴㄴ|응|아니|그거|아까)/.test(m.text));
      const row=said.findLast(m=>!/[?？]/.test(m.text))||said.at(-1);
      if(row&&!distress.test(row.text)&&!/약|술|수면제/.test(row.text))return {text:'“'+row.text.replace(/[.!~\s]+$/,'')+'”라고 했어.',grounded:true,references:row.id?[row.id]:[]};
    }
    // A pronoun after an unrelated private turn belongs to that turn first.
    const lastUser=(history||[]).findLast(m=>m.from==='me');
    if(/그거|그게/.test(text)&&lastUser&&!/아까|같이|함께/.test(text)&&!/보던|같이|봤|돌|벤치|화단|꽃/.test(lastUser.text))return null;
    return lookBack(id,text);
  }
  function tastes(id,text,history){
    if(!/^(?:근데\s*)?(?:[가-힣]{1,4}(?:야|아),?\s*)?(?:넌|너는|너)?\s*(?:요즘\s*|쉬는\s*날(?:엔|에는)?\s*|쉴\s*때(?:는|엔)?\s*)?(?:뭘|뭐가?|어떤\s*거|어떤\s*걸)\s*(?:제일\s*|좀\s*|더\s*)?좋아(?:해|하니|하냐|함)?(?:[?？!.~ㅋㅎ\s]*)$/.test(text))return null;
    const sheet=window.KkulSocial?.persona(id);
    if(!sheet)return null;
    if(!sheet.tasteLine)return null;
    const line=String(sheet.tasteLine).replace(/마시(?=면|자|렴)/g,'들이켜');
    const repeated=history?.slice(-6).some(row=>row.from==='pal'&&row.text===line);
    return {text:repeated?'나는 '+sheet.hobby+'.':line,grounded:true};
  }
  // Both channels read the resident's actual occupation. A mention of an activity
  // is never itself an instruction to move, order a drink or take somebody's seat.
  function situated(id,text,history,ctx){
    if(distress.test(text)||/[“”「」"]|(?:누가|친구가|동생이).{0,16}(?:물었|물어봤|라더라)/.test(text))return null;
    const s=text.replace(/[\s.,?!？!~ㅋㅋㅎ…]/g,''),field=!!ctx;
    const visit=ctx?.visit||window.KkulVillage?.visitContext?.(id);
    const world=window.KkulWorldSocial?.context(id);
    const activity=visit?.residentActivity||world?.activity;
    // The scene's own status sentences ("도리와 이야기를 나눠요") are descriptions, not speech: said in the first person they become talk.
    const spoken=line=>{
      const mate=line.match(/^(.+?)[와과] 이야기를 나눠$/);if(mate)return window.KkulThings.josa(mate[1],'이랑','랑')+' 얘기하고 있었어';
      const toward=line.match(/^(.+?)에게 다가가$/);if(toward)return toward[1]+'한테 가는 길이었어';
      if(/^인사하러 몇 걸음 다가와$/.test(line))return '너한테 인사하러 오는 길이었어';
      if(/쪽을 바라봐$/.test(line))return '네가 오는 걸 보고 있었어';
      if(/^길을 따라 걷고 있어$/.test(line))return '그냥 좀 걷고 있었어';
      if(/^옆에서 걸음을 맞춰$/.test(line))return '너랑 걷고 있잖아';
      return line;
    };
    const doing=typeof activity==='string'?spoken(activity.replace(/[.!?]+$/,'').replace(/요$/,'').replace(/당신쪽/g,'네 쪽').replace(/당신 쪽/g,'네 쪽')):'';
    const grounded=(line,extra={})=>({text:line,grounded:true,...extra});
    const has=(re)=>re.test(s);
    const recent=(history||[]).slice(-16).filter(m=>m.from==='pal');
    const last=recent.at(-1)?.text||'';
    const drink=visit?.recent?.filter(e=>e.kind==='drink').at(-1);
    const drinkReference=has(/받은|받았|마시|마신|마실|건네준|따라준|우려준|찻잔|차를|차는|이차|이음료|차이름|무슨차|박하차/);
    const refers=has(/이거|이건|이게|그거|그건|방금|요거|요건/);
    const namedObject=visit?.objects?.find(o=>o.label&&s.includes(o.label.replace(/\s/g,'')));
    const asksAboutReceipt=!namedObject&&(drinkReference||(refers&&visit?.recent?.at(-1)===drink));
    if(drink&&asksAboutReceipt&&has(/누가|네가|니가|너가|직접|네솜씨|니솜씨|만든|만들었|우린거|우렸|우리셨/)){
      const maker=window.KkuljamCompanions?.list.find(r=>r.id===drink.makerId);
      if(!maker)return grounded('누가 준비했는지는 모르겠어.');
      return grounded((maker.id===id?'응, 내가 ':subject(maker.name,'이가 ','가 '))+'우린 '+drink.label+'야.');
    }
    if(drink&&asksAboutReceipt&&has(/뭐야|뭔데|무슨|뭐였|이름|어떤차/))
      return grounded(drink.label+'야.');
    // Fixtures have no mass or lift affordance. A measurement is different
    // from the visible kettle, chair or counter the player identified.
    if(field&&namedObject&&has(/무게|몇킬로|얼마나무거|한손.{0,8}들|혼자.{0,8}들수/))
      return grounded('얼마나 무거운지는 나도 잘 모르겠어.');
    if(field&&visit?.workerId===id&&has(/카운터|주문대|조리대/)&&has(/한잔|음료|차를/)&&has(/받아올게|받으러갈게|받아볼게/) && !has(/아니|안받|나중|내일/))
      return grounded('으응. 카운터는 이쪽이야.');
    // Resolve a correction to a visible referent only when it is unambiguous.
    // "아니 그게 아니라, 우유가 문제였나" corrects what was said, not which thing is meant: a pronoun only points at a
    // visible thing when the resident's last line was about one.
    const lastLine=String(recent.at(-1)?.text||'');
    const pointing=visit?.objects?.some(o=>o.label&&lastLine.includes(o.label))||/어느\s*쪽|쪽\?|이쪽|저쪽|그쪽/.test(lastLine);
    if(field && visit?.objects?.length && (has(/(?:그쪽|거기|저기|저쪽).{0,5}(?:말고|아니라|아니고)|옆에있는(?:거|것)/)||
        (pointing&&has(/(?:그거|이거|그게).{0,5}(?:말고|아니라|아니고)/))||
        (namedObject&&has(/말고|아니라|아니고|그게아니고/)))){
      const labels=visit.objects.map(o=>o.label).filter(Boolean);
      const named=labels.filter(label=>s.includes(label.replace(/\s/g,'')));
      if(named.length===1)return grounded(named[0]+' 말이구나.');
      return grounded(labels.length<2?'어느 쪽 말이야?':labels[0]+' 쪽? 아니면 '+labels[1]+' 쪽?');
    }
    const questioning=has(/(?:돼|되나|될까|괜찮|될지|있어도|도되|해도)/);
    if(has(/구경|보기만|보고만|봐도|보아도|옆에서(?:좀|잠깐)?(?:봐|보)|쳐다(?:봐|보)|지켜(?:봐|보)/) &&
        (questioning||has(/(?:할게|할래|볼래|볼게|있을게|이야|거야|려고|싶어|하는중|하러|쪽이좋|하는게좋)/))){
      if(!field&&questioning)return grounded('응. 나중에 여기 오면 옆에서 봐도 돼.');
      if(questioning)return grounded(id==='sori'?'으응. 잘 보이는 데서 봐.':id==='bibi'?'응. 여기서 보여.':'응, 옆에서 봐도 돼.');
      return grounded(id==='bibi'?'그래.':id==='sori'?'으응. 편하게 봐.':'응, 편하게 봐.');
    }
    if(has(/(?:손대|만져|해보|주문|따라가|같이가|가자|만나자|마시자|해결해|조언|방법|권유).{0,20}(?:아니|말고|필요없|안해도|됐어)/)){
      if(has(/해결|조언|방법/))return grounded(has(/ㅋㅋ|웃겨|웃기/)?'말하다 보니 좀 웃기지.':'응. 얘기 마저 들어볼게.');
      if(has(/같이가|가자|만나자|마시자/))return grounded(has(/갔|쉬었|들렀|지나|다녀|왔/)?'아, 다녀왔다는 얘기였구나.':'아, 지금 가자는 얘긴 아니었구나.');
      return grounded(/봐|보여|보는|구경/.test(last)?'응. 그냥 구경해.':'아, 그런 뜻이었구나.');
    }
    if(has(/(?:오라는|하라는|가라는|달라는|부른다는).{0,7}(?:아니|아냐)/))
      return grounded(/웃|ㅋㅋ|ㅎㅎ/.test(text)?'아, 그 소리였구나 ㅋㅋ':'아, 하자는 뜻이 아니었구나.');
    if(has(/(?:그냥|가만히|조용히|지금은|지금|혼자).{0,9}(?:여기|이자리|가만히|곁에|옆에).{0,7}(?:있고싶|있을래|머물|있을게)/))
      return grounded(id==='nabi'?'엉. 편하게 있어.':'응. 여기 있자.');
    // "도리랑 무슨 얘기했어?": what was said between neighbours a moment ago is open talk and can be told as it was.
    if(has(/(?:무슨|뭔|어떤)(?:얘기|이야기|말|수다)|뭐라(?:고)?(?:했|그랬|하던|하든)|뭔얘기|무슨소리/)&&has(/했|나눴|하던|하고있|하든|그랬|한거|들었/)&&!has(/내가|나랑|우리(?:가|는|끼리)?(?:무슨|뭔)|디엠|문자|비밀|쪽지|편지|단톡|dm/i)){
      const heard=window.KkulSocial?.heard?.(id);
      if(heard?.lines?.length){
        const cast=window.KkuljamCompanions?.list||[],mate=cast.find(r=>r.id===heard.with);
        const named=cast.find(r=>r.id!==id&&s.includes(r.name));
        if(!named||named.id===heard.with){
          const quote=l=>'“'+String(l.text).replace(/[.!~…\s]+$/,'')+'”';
          const theirs=heard.lines.filter(l=>l.id===heard.with).at(-1),mine=heard.lines.filter(l=>l.id===id).at(-1);
          if(theirs&&mate)return grounded(subject(mate.name,'이가 ','가 ')+quote(theirs)+'라고 했어.'+(mine?' 나는 '+quote(mine)+'라고 했고.':''));
          if(mine&&mate)return grounded(mate.name+'한테 '+quote(mine)+'라고 했어.');
        }else if(mate)return grounded(window.KkulThings.josa(named.name,'이랑','랑')+'은 얘기 안 했어. '+window.KkulThings.josa(mate.name,'이랑','랑')+' 했지.');
      }
    }
    const completionQuery=asking.test(text)||has(/(?:됐어|했어|끝났어|끝난거야|마쳤어|하고있어|하는중이야)$/);
    const resumeWork=completionQuery&&!has(/(?:내가|친구가|동생이|선배가).{0,18}던/) &&
      has(/(?:아까|방금|좀전|아직).{0,16}(?:일|[가-힣]+던|하든|하고있|하는중).{0,13}(?:끝|다했|됐|됬|마쳤|하고|하는|했어|어떻|어때)|(?:하던거|하던일)(?:는|은|도)?(?:끝|다했|됐|어때)/);
    const asksWork=has(/^(?:(?:(?:(?![야아])[가-힣]){1,5}[야아]|(?:여기|거기|그쪽)(?:서|에서|에선|에선)?|지금(?:은)?|오늘(?:은)?|넌|너는|너|요즘|방금|혹시))*(?:뭐|머|모|무엇을)(?:하고(?:있|계)|하는(?:중|거)|하(?:니|냐|고있)|해(?!도|봐도|봤자)|함)/);
    if(doing&&(resumeWork||asksWork)){
      const line=doing+(doing.endsWith('중')?'이야.':'.');
      if(resumeWork&&visit?.workerId===id)
        return grounded(drink?'네 잔은 아까 따라 줬어.':'지금 카운터에 마실 차가 있어.');
      // "…을 살펴봐" reads like an order; said as something going on, with the line that belongs to it.
      const own=!resumeWork&&window.KkulTurn?.now(id,{field,history,activity:visit?.residentActivity?String(activity):undefined,line:visit?.residentActivity?'':undefined});
      if(own)return grounded(own,{beat:{topic:'village',act:'now'}});
      return grounded(resumeWork?'지금은 '+line:line);
    }
    if(field&&last&&has(/(?:그거|그일|나도|함께|같이).{0,16}(?:해도돼|해봐도|할수있|거들|도와도)/)){
      if(visit?.workerId===id)return grounded('우리는 건 내가 할게. 옆에서 보는 건 좋아.');
      return grounded('어느 걸 해 보고 싶어?');
    }
    if(asking.test(text)&&field&&has(/(?:이거|그거|그건|이건|요거).{0,14}(?:누가|네가|니가|직접|너가).{0,10}(?:만들|만든|우려|우린|구웠|준거)/))
      return grounded('어떤 거 말이야?');
    return null;
  }
  // ---- What was done together, mentioned again in a later private chat ------------------------
  // Only a recorded scrapbook entry (keepsakes on) can be mentioned, once, on an idle greeting.
  // Nothing is inferred from the bag or from the player's own steps.
  const mentionKey='kkuljam.dialogue.mentioned.v1',mentionedNow={};
  // Shared place ids (2D island and 3D village): brook, cafe-room, square, home.
  const placeLabel=place=>({brook:'물가 찻집','cafe-room':'찻집 안',square:'느티나무 광장',home:'내 방'})[place]||window.KkulWorld?.places?.[place]||'';
  function mentionedMap(){try{return {...JSON.parse(localStorage.getItem(mentionKey))||{},...mentionedNow};}catch(_){return {...mentionedNow};}}
  function markMentioned(itemId){
    mentionedNow[itemId]=Date.now();
    try{
      const all=mentionedMap(),keep=Object.fromEntries(Object.entries(all).sort((a,b)=>b[1]-a[1]).slice(0,40));
      localStorage.setItem(mentionKey,JSON.stringify(keep));
    }catch(_){}
  }
  const greetWord='(?:안녕(?:하세요)?|하이|헬로|ㅎㅇ|왔어|왔다|나\\s*왔어|나\\s*왔다|뭐\\s*해|뭐\\s*하(?:니|고\\s*있어|는\\s*중)|머\\s*해|오늘\\s*뭐\\s*했어|오늘\\s*어땠어|오늘\\s*어때|잘\\s*지내|잘\\s*지냈어|심심해|심심하다|있어|거기\\s*있어|지금\\s*뭐\\s*해)';
  const greetingOnly=new RegExp('^(?:[가-힣]{1,4}[야아],?\\s*)?'+greetWord+'(?:[\\s,~.!]+'+greetWord+')*[?？!~.\\sㅎㅋ]*$');
  const opener={mugi:'어, ',bami:'',nabi:'엉. ',dori:'아 맞다! ',tori:'아, ',nunu:'으응, ',bibi:'',dot:'',podo:'',sori:'으응. ',miyu:'왔네. ',jadu:'왔구나. 있잖아, '};
  function momentLine(id,item){
    const age=Date.now()-item.at;
    const when=age<5*3600000?'아까':age<30*3600000?'어제':'저번에';
    const pl=placeLabel(item.place),at=pl?pl+'에서 ':'';
    let line;
    if(item.kind==='photo')line=when+' '+at+'같이 찍은 사진 생각하고 있었어.';
    else if(item.action==='told'){
      const thing=String(item.title||'').replace(/^주운\s*/,'').replace(/\s*이야기$/,'');
      line=when+' '+at+'주웠다던 '+thing+' 생각하고 있었어.';
    }
    else if(item.action==='look')line=when+' '+at+'같이 들여다본 '+item.title+' 생각하고 있었어.';
    else if(item.action==='pick'){
      const thing=String(item.title||'물건').replace(/^주운\s*/,'').replace(/\s*이야기$/,'');
      // The place name can already hold the thing ("솔방울 숲" and "솔방울"): say it once.
      const twice=pl.split(/\s+/).some(w=>w.length>1&&thing.includes(w));
      line=when+' '+(twice?'':at)+'같이 주운 '+thing+' 생각하고 있었어.';
    }
    else if(item.action==='walk')line=when+' '+at+'같이 걸은 거 생각하고 있었어.';
    else if(item.action==='sit')line=when+' '+at+'같이 앉아 있던 거 생각하고 있었어.';
    else if(item.action==='tea')line=when+' '+at+'같이 마신 차 생각하고 있었어.';
    else if(item.action==='picnic')line=when+' 같이 한 소풍 생각하고 있었어.';
    else if(item.action==='visit')line=when+' 얼굴 보러 와 준 거 생각하고 있었어.';
    else line=when+' '+at+'같이 보낸 시간 생각하고 있었어.';
    return (opener[id]||'')+line;
  }
  function togetherMention(id,text,history){
    const book=window.KkulKeepsakes,d=window.KkulDialogue;
    if(!greetingOnly.test(spaces(text))||!book?.policy?.().keepsakes||distress.test(text)||d?.strain?.(text,history))return null;
    if(book.quiet?.())return null;
    const seen=mentionedMap(),day=Date.now()-3*86400000;
    // One mention in a while is natural; three in a row is a script.
    if(Date.now()-(seen['last/'+id]||0)<6*3600000)return null;
    const item=(book.items?.(id)||[]).find(i=>i.at>day&&!seen[i.id]&&(i.from==='together'||i.kind==='photo'&&i.from==='together')&&['moment','photo'].includes(i.kind)&&!['hug','wave'].includes(i.action));
    if(!item)return null;
    markMentioned(item.id);mentionedNow['last/'+id]=Date.now();try{localStorage.setItem(mentionKey,JSON.stringify({...mentionedMap(),['last/'+id]:Date.now()}));}catch(_){}
    return {text:momentLine(id,item),memoryId:item.id,grounded:true};
  }
  // ---- A remark about what is in front of the player ("여기 조개껍데기 되게 예쁘다") ----------
  const scenery={
    shore:'물 물결 물빛 조개 조개껍데기 모래 돌 조약돌 갈대 부들 부두 바다 구름',lake:'호수 물 물결 수면 버드나무 나무 다리 잔교 잎 구름',
    forest:'나무 솔방울 숲 이끼 낙엽 솔잎 길 그늘',hill:'별 언덕 풀 구름 밤하늘',garden:'꽃 꽃밭 화단 화분 잎 흙 나비 벌',
    square:'나무 느티나무 벤치 바닥 구름 우체통 그늘',cafe:'찻잔 차 테이블 창 의자 향 화분 간판',meadow:'민들레 풀 들판 꽃 구름',homes:'집 지붕 창문 골목 우체통 화분 담',
    'cafe-room':'찻잔 차 창 의자 테이블 향 조명 조리대 찻주전자 창가',home:'창 창문 의자 침대 방 조명 바닥',brook:'찻집 물 의자 창 찻잔 물결'
  };
  const outdoorCommon='하늘 바람 햇살 햇볕 햇빛 볕 공기 날씨 땅 길 냄새 향기 소리 새소리 물소리 풀냄새 온도';
  const abstractScene=/^(?:경치|풍경|분위기|날씨|동네|마을|곳|장소|하늘|공기)$/;
  const adjList=[[/예쁘|이쁘|예뻐|이뻐/,'예쁘네','pretty'],[/멋지|멋있/,'멋지네','pretty'],[/귀엽|귀여/,'귀엽네','pretty'],[/신기/,'신기하네','pretty'],[/근사/,'근사하네','pretty'],
    [/반짝/,'반짝이네','pretty'],[/곱(?:다|네|구나)/,'곱네','pretty'],[/아름답/,'아름답네','pretty'],[/사랑스/,'사랑스럽네','pretty'],
    [/따뜻/,'따뜻하네','calm'],[/폭신|푹신/,'폭신하네','calm'],[/촉촉/,'촉촉하네','calm'],[/부드럽/,'부드럽네','calm'],[/향긋/,'향긋하네','calm'],[/환하/,'환하네','calm'],[/밝(?:다|네|구나|은데)/,'밝네','calm'],[/시원/,'시원하네','calm'],[/포근/,'포근하네','calm'],[/조용/,'조용하네','calm'],[/잔잔/,'잔잔하네','calm'],[/고요/,'고요하네','calm'],[/맑/,'맑네','calm'],
    [/깨끗/,'깨끗하네','calm'],[/아늑/,'아늑하네','calm'],[/한적/,'한적하네','calm'],[/평화/,'평화롭네','calm'],[/좋(?:다|네|아|은데|구나)/,'좋네','calm'],[/괜찮/,'괜찮네','calm'],
    [/동글|둥글|둥그|동그랗|동그란/,'동글동글하네','pretty'],[/납작|평평/,'납작하네','pretty'],[/매끈|반들|매끄/,'매끈하네','pretty'],[/울퉁불퉁/,'울퉁불퉁하네','size'],[/뾰족/,'뾰족하네','size'],
    [/두껍|두꺼/,'두껍네','size'],[/얇/,'얇네','size'],[/크(?:다|네|구나|은데)/,'크네','size'],[/작(?:다|네|구나|은데)/,'작네','size'],[/넓/,'넓네','size'],[/높/,'높네','size'],[/길(?:다|구나|네)/,'기네','size'],[/오래/,'오래돼 보이네','size'],[/낡/,'낡았네','size']];
  const adjAny=/두껍|두꺼|얇|동글|둥글|둥그|동그랗|동그란|납작|평평|매끈|반들|매끄|울퉁불퉁|뾰족|예쁘|이쁘|예뻐|이뻐|멋지|멋있|귀엽|귀여|신기|근사|반짝|곱(?:다|네|구나)|아름답|사랑스|폭신|푹신|촉촉|부드럽|향긋|환하|밝(?:다|네|구나|은데)|따뜻|시원|포근|조용|잔잔|고요|맑|깨끗|아늑|한적|평화|좋(?:다|네|아|은데|구나)|괜찮|크(?:다|네|구나|은데)|작(?:다|네|구나|은데)|넓|높|길(?:다|구나|네)|오래|낡/;
  // The tail is the resident's own reaction. The head ("{N} {adjective}") repeats what the player said.
  const sceneVoice={
    mugi:{pretty:'가까이서 보면 결이 다 달라.',calm:'나 지금 잎이 저절로 펴진다.',size:'나도 한참 봤어.',other:'어, 나도 한번 들여다볼게.',like:[/잎|풀|꽃|화분|이끼|나무|부들|민들레|솔잎/,'잎 뒷면은 더 예뻐.']},
    bami:{pretty:'한참 보게 돼.',calm:'조용해서 좋다.',size:'나도 봤어.',other:'응, 나도 보고 있어.',like:[/종이|편지|잎/,'접어 두고 싶은 모양이야.']},
    nabi:{pretty:'오래 보고 있으면 눌러앉고 싶어짐.',calm:'볕 들면 낮잠 자기 딱임.',size:'나도 한 번 더 봄.',other:'응, 나도 봤어.',like:[/볕|햇|벤치|모래|바닥/,'앉아 보고 싶어지네.']},
    dori:{pretty:'나도 보다가 멈췄어!',calm:'한참 있고 싶어!',size:'나도 다시 봤어!',other:'어디, 나도 볼래!',like:[/물|물결|물빛|호수|부두|배|바다|잔교/,'종이배 띄우기 딱이야!']},
    tori:{pretty:'모자 벗고 보고 싶은 정도야.',calm:'천천히 보게 돼.',size:'나도 한 번 더 봤어.',other:'음, 나도 봤어.',like:[/솔방울|도토리|열매|조개|조개껍데기|동그/,'이거 내 모자랑 좀 닮지?']},
    nunu:{pretty:'보다가 눈이 감길 것 같아.',calm:'누우면 잠들 것 같아아.',size:'나도 보고 있어.',other:'나도 볼게.',like:[/구름|하늘|풀|볕|햇|그늘/,'누워서 보면 더 좋아.']},
    bibi:{pretty:'모양도 좋아.',calm:'나도 좋아.',size:'나도 봤어.',other:'응.',like:[/돌|조약돌|유리|물결|부두/,'평평한지 만져 보고 싶어.']},
    dot:{pretty:'가까이서 보면 하나가 더 보여.',calm:'한참 봐도 안 질려.',size:'가만히 보니까 더 그래.',other:'가만히 보니까 맞네.',like:[/물|유리|웅덩이|병|반짝|물빛|물결|조개/,'안에 하늘이 작게 들어 있어.']},
    podo:{pretty:'책에서 본 것 같은 모양이야.',calm:'읽던 데를 잊을 만큼.',size:'나도 한참 봤어.',other:'나도 한참 봤어.',like:[/책|벤치|나무|잎|창|창가/,'여기서 한 장 읽으면 잘 읽히겠다.']},
    sori:{pretty:'천천히 봐도 돼.',calm:'서두를 필요 없어서 좋아.',size:'나도 천천히 보는 중이야.',other:'나도 보고 있어.',like:[/하늘|구름|차|찻잔|바람|향/,'천천히 보게 돼.']},
    miyu:{pretty:'오래 두고 볼 만해.',calm:'나 이런 거 좋아해.',size:'나도 아까부터 봤어.',other:'나도 눈여겨보던 참이야.',like:[/꽃|향|향기|반짝|별|밤하늘|찻잔/,'이런 건 내 취향이야.']},
    jadu:{pretty:'색이 참 곱다. 끝으로 갈수록 연해져.',calm:'보고 있으니까 마음이 보들해져.',size:'나도 한참 들여다봤어.',other:'어디, 나도 같이 볼래.',like:[/꽃|꽃잎|리본|분홍|연분홍|연두|들꽃|화분|화단/,'꽃관에 엮고 싶은 색이야.']}
  };
  function subj(word){return word+((word.charCodeAt(word.length-1)-44032)%28?'이':'가');}
  // Is the thing the player points at really in view here? Live drawing labels and the plain scenery of the place.
  // What the resident itself is using or doing in front of the player: it is in view even when no drawing carries its label.
  const useWords={read:'책 책장 글 글자 페이지 쪽 이야기 그림책',tea:'차 찻잔 잔',eat:'쿠키 과자 간식 열매',water:'화분 잎 물 흙',smell:'꽃 향기 꽃잎',recall:'사진',sit:'의자 벤치 자리'};
  function ownThings(id,ctx){
    const words=[],add=s=>{s=String(s||'').replace(/\s+/g,'');if(s)words.push(s);};
    let know=null,live=null,world=null;
    try{know=window.KkulVillage?.things?.(id);}catch(_){}
    try{live=window.KkulSocial?.state?.(id);}catch(_){}
    try{world=window.KkulWorldSocial?.context?.(id);}catch(_){}
    add(know?.using?.label);add(live?.using?.label);add(ctx?.visit?.residentActivity);add(live?.activity);add(world?.activity);
    for(const label of know?.view||[])add(label);
    const action=know?.using?.action||live?.using?.action||'';
    return {words,action,kinds:(useWords[action]||'').split(' ').filter(Boolean)};
  }
  function inView(noun,place,own){
    let labels=[];
    try{
      const state=window.KkulKeepsakes?.world?.().state;
      labels=(state&&window.KkulWorld?.layout(state,place).objects||[]).map(o=>String(o.label||'').replace(/\s+/g,''));
    }catch(_){}
    const outdoors=!/^(?:cafe-room|home|house:)/.test(place);
    const plain=((scenery[place]||(place?.startsWith('house:')?scenery.home:'')||'')+(outdoors?' '+outdoorCommon:'')).split(/\s+/).filter(Boolean);
    const known=w=>labels.some(l=>l&&l.includes(w))||plain.includes(w);
    const bare=noun.replace(/(?:이|가|은|는|도)$/,'');
    if(bare!==noun&&bare.length>=1&&!known(noun)&&known(bare))noun=bare;
    const clean=noun.replace(/\s+/g,'');
    const mine=!!own&&clean.length>=1&&(own.words.some(w=>w.includes(clean))||own.kinds.some(k=>k===clean||(clean.length>1&&clean.includes(k))));
    const present=mine||labels.some(l=>l&&(l.includes(clean)||clean.includes(l)))||plain.some(w=>w===clean||clean.includes(w)||(w.length>1&&clean.length>1&&w.includes(clean)));
    return {present,noun,clean,own:mine};
  }
  function missingLine(id,clean){
    const quiet=['bami','bibi','nunu','sori','podo','miyu'].includes(id);
    return quiet?clean+'? 나한텐 안 보여.':clean+'? 어디, 나한텐 안 보이는데.';
  }
  // "저기 분수대 보여?": a question about seeing something is answered from what is really in view.
  const sightAsk=/(?:^|\s)(?:여기|저기|저|이|그|거기)\s*([가-힣]{2,8}?)(?:이|가|은|는)?\s*(?:안\s*)?(?:보여|보이니|보이냐|보이지|보이는데)\s*[?？]?$/;
  function sightQuestion(id,text,ctx){
    const m=text.match(sightAsk);if(!m)return null;
    const look=inView(m[1],ctx?.place||'',ownThings(id,ctx));
    if(!look.present)return {text:missingLine(id,look.clean),grounded:true};
    const voice=sceneVoice[id],[likeRe,likeLine]=voice?.like||[];
    const extra=likeRe&&likeRe.test(look.clean)&&id!=='tori'?' '+likeLine:'';
    return {text:'응, '+look.clean+(((look.clean.charCodeAt(look.clean.length-1)-44032)%28)?'이':'가')+' 보여.'+extra,grounded:true};
  }
  function sceneRemark(id,text,ctx,history){
    const t=spaces(text);
    const seen=sightQuestion(id,t,ctx);if(seen)return seen;
    if(/[?？]/.test(t)&&!/(?:지|네|구나)\s*[?？]$/.test(t))return null;
    if(!adjAny.test(t))return null;
    if(/나는|내가|난\s|너는|넌|네가|기분|오늘\s*하루|컨디션|[“”"]/.test(t))return null;
    const adj=adjList.find(([re])=>re.test(t));
    if(!adj)return null;
    const [,adjForm,kind]=adj;
    const voice=sceneVoice[id];if(!voice)return null;
    const place=ctx?.place||'';
    const head=t.match(/(?:여기|저기|이곳|거기|저|이|그)?\s*([가-힣]{1,9}?)(?:이|가|은|는|도)?\s*(?:진짜|되게|너무|참|엄청|꽤|정말|왜\s*이렇게|좀|아주|완전)?\s*(?:두껍|두꺼|얇|동글|둥글|둥그|동그랗|동그란|납작|평평|매끈|반들|매끄|울퉁불퉁|뾰족|예쁘|이쁘|예뻐|이뻐|멋지|멋있|귀엽|귀여|신기|근사|반짝|곱|아름답|사랑스|폭신|푹신|촉촉|부드럽|향긋|환하|밝|조용|따뜻|시원|포근|맑|깨끗|아늑|한적|평화|잔잔|고요|좋|괜찮|크|작|넓|높|길|오래|낡)/);
    let noun=head?.[1]||'';
    const adverb=/^(?:되게|진짜|너무|참|엄청|꽤|정말|좀|왜|이렇게|아주|완전|여기|저기|이곳|거기)$/;
    if(adverb.test(noun))noun='';
    const pointed=t.match(/(?:^|\s)(?:여기|저기|이곳|거기|저|이|그)\s+([가-힣]{2,8})(?=\s)/)?.[1];
    if(pointed&&!/^(?:색깔|색|모양|느낌|크기|빛깔)$/.test(pointed)){
      // The word right after "저 / 여기" is what the player points at; the word before the adjective can be a trimmed or generic one.
      let pn=pointed;const bare=pn.replace(/(?:이|가|은|는|도)$/,'');
      if(abstractScene.test(bare))pn=bare;
      if(!adverb.test(pn))noun=pn;
    }
    if(noun.length<2&&!/(?:^|\s)(?:여기|저기|이곳|거기|저|이|그)\s+[가-힣]/.test(t))noun='';
    const here=/^(?:여기|저기|이곳|거기)/.test(t)&&(!noun||/^(?:경치|풍경|분위기|날씨|동네|마을|곳|장소|하늘|공기)$/.test(noun));
    const fill=n=>subj(n)+' '+adjForm+'. '+(voice[kind]||voice.other);
    if(/두껍|두꺼|얇/.test(t)&&/^(?:길|땅|하늘|바람|햇살|햇볕|햇빛|볕|공기|날씨|냄새|향기|소리|새소리|물소리|온도|경치|풍경|분위기)/.test(noun))return null;
    if(here||abstractScene.test(noun)){
      const where=placeLabel(place)||'';
      const n=where&&/^(?:여기|저기|이곳|거기)/.test(t)&&!noun?where:(noun&&!adverb.test(noun)?noun:'여기');
      return {text:fill(n),grounded:true};
    }
    if(!noun)return null;
    const own=ownThings(id,ctx),look=inView(noun,place,own);
    noun=look.noun;const clean=look.clean,present=look.present;
    // A remark about what the resident itself is holding or reading is answered by the one who is using it, never echoed.
    if(present&&look.own)return {text:ownRemark(id,kind,own.action),grounded:true};
    // Thick or thin is not said of the road, the ground or the air: no echo, the existing path answers.
    if(/두껍|두꺼|얇/.test(t)&&/^(?:길|땅|하늘|바람|햇살|햇볕|햇빛|볕|공기|날씨|냄새|향기|소리|새소리|물소리|온도)/.test(clean))return null;
    if(!present){
      // Only something pointed at ("여기 …", "저 …") can be missing from view; "그 노래 좋다" is not about the scene.
      if(!/(?:^|\s)(?:여기|저기|이곳|거기|저|이|그)\s+[가-힣]/.test(t))return null;
      // Thick or thin could be said of a wall or a stone nobody listed: that is not a thing to deny.
      if(/두껍|두꺼|얇/.test(t)&&/^(?:벽|담|담장|돌|바위|나무|기둥|문|바닥|길|다리|탑|건물|울타리|계단|지붕|창문|유리|얼음|땅|흙)/.test(clean))return null;
      return {text:missingLine(id,clean),grounded:true};
    }
    const [likeRe,likeLine]=voice.like||[];
    const recentHat=(history||[]).slice(-8).some(m=>m.from==='pal'&&/모자/.test(m.text||''));
    const extra=likeRe&&likeRe.test(clean)&&!(id==='tori'&&(recentHat||(history||[]).length%2))?' '+likeLine:'';
    return {text:subj(noun)+' '+adjForm+'. '+(voice[kind]||voice.other)+extra,grounded:true};
  }
  // Tapping a friend is a greeting. Objects stay available to the conversation
  // without consuming a discovery or forcing the day's activity into the first line.
  function opening(id){
    return window.KkulTurn?.openHello?.(id) || '안녕!';
  }
  // ---- Being there: what is asked of the resident's own side of the scene -------------------------------
  // Each answer is read from what is really here (the place, the thing in hand, what the resident is using) and said
  // in the resident's own voice. Nothing in this block echoes the player's sentence or adds scenery.
  const ids=['mugi','bami','nabi','dori','tori','nunu','bibi','dot','podo','sori','miyu','jadu'];
  const byId=(table,id)=>table[ids.includes(id)?id:'mugi'];
  const pick=(table,id,i=0)=>{const row=byId(table,id);return Array.isArray(row)?row[i%row.length]:row;};
  // Leave a seat, a book, a stay: yes first, then at most a short remark of the resident's own.
  const joinLines={
    sit:{mugi:'응, 앉아! 여기 와.',bami:'응. 앉아.',nabi:'앉아. 안 물어.',dori:'응응! 앉아, 앉아!',tori:'응, 앉아. 모자만 건드리지 마.',nunu:'으응, 앉아아.',bibi:'응. 앉아.',dot:'응. 와서 앉아.',podo:'응, 앉아.',sori:'으응. 편한 데 앉아.',miyu:'응, 앉아. 자리 있어.',jadu:'응, 앉아. 여기 꽃잎만 살짝 치울게.'},
    read:{mugi:'응, 읽어! 나는 옆에서 조용히 있을게.',bami:'응. 읽어. 나도 여기 있을게.',nabi:'읽어. 방해 안 함.',dori:'응! 읽어! 나는 조용히 있을게. 노력해 볼게!',tori:'응, 읽어. 조용히 있을게.',nunu:'으응, 읽어어. 나는 옆에서 쉴게.',bibi:'응. 읽어.',dot:'응. 읽어. 나는 가만히 있을게.',podo:'응, 읽어. 같이 읽으면 좋지.',sori:'으응. 천천히 읽어.',miyu:'응, 읽어. 나는 조용한 거 좋아해.',jadu:'응, 읽어. 나는 옆에서 꽃 엮고 있을게.'},
    stay:{mugi:'응, 있어도 돼. 같이 있자!',bami:'응. 있어도 돼.',nabi:'있어. 공짜 자리임.',dori:'응응, 있어! 같이 있자!',tori:'응, 있어도 돼. 편하게.',nunu:'으응, 있어어. 같이 있자아.',bibi:'응. 있어.',dot:'응. 있어. 같이 보자.',podo:'응, 있어도 돼.',sori:'으응. 있어도 돼. 천천히.',miyu:'응, 있어도 돼. 오는 사람은 안 보내.',jadu:'응, 있어도 돼. 같이 있으면 나도 좋아.'}
  };
  // "그냥 앉아 있자" when nothing in the scene says whether there is a seat: accepted, with no claim about seats.
  const sitTogether={mugi:'응, 그냥 앉아 있자!',bami:'응. 앉아 있자.',nabi:'그래. 그냥 앉아 있자고.',dori:'좋아! 그냥 앉아 있자!',tori:'좋아. 그냥 앉아 있자.',nunu:'으응. 앉아 있자아.',bibi:'응. 앉자.',dot:'응. 앉아서 가만히 있자.',podo:'응. 앉아 있자.',sori:'으응. 그냥 앉아 있자.',miyu:'응. 그냥 앉아 있자. 그게 좋아.',jadu:'응. 그냥 앉아 있자. 바람이 보들보들하다.'};
  // No seat here: stand together, sit on the grass where there is grass, or go to the nearest seat.
  const standLines={mugi:'앉을 데가 없네. 서서 얘기하자!',bami:'앉을 데가 없다. 서 있어도 좋아.',nabi:'의자 없음. 서서 버티자.',dori:'앉을 데가 없네! 서서 구경하면 되지!',tori:'앉을 자리가 없네. 그냥 서서 있자.',nunu:'앉을 데가 없네에. 서서 있자아.',bibi:'앉을 데 없네. 서 있자.',dot:'앉을 데가 없어. 서서 보면 또 다르게 보여.',podo:'앉을 데가 없네. 서서 이야기하자.',sori:'앉을 데가 없네. 서 있어도 괜찮아.',miyu:'앉을 데가 없네. 서 있자. 이것도 나쁘지 않아.',jadu:'앉을 데가 없네. 그럼 나란히 서 있자.'};
  const grassLines={mugi:'앉을 데는 없네. 풀밭에 그냥 앉자!',bami:'의자는 없다. 풀밭에 앉을까.',nabi:'의자 없음. 풀밭에 털썩 앉자.',dori:'의자는 없지만 풀밭이 있잖아! 거기 앉자!',tori:'의자는 없네. 풀밭에 앉아도 괜찮지.',nunu:'의자는 없네에. 풀밭에 앉자아.',bibi:'의자 없네. 풀밭에 앉자.',dot:'의자는 없어. 풀밭에 앉으면 눈높이가 낮아져.',podo:'의자는 없네. 풀밭에 앉자.',sori:'의자는 없네. 풀밭에 앉아도 좋아.',miyu:'의자는 없네. 풀밭에 앉자. 털은 나중에 털면 돼.',jadu:'의자는 없네. 풀밭에 앉자. 꽃 안 눌리는 쪽으로.'};
  const seatFar={mugi:s=>`여긴 앉을 데가 없네. ${s}에 가서 앉을까?`,bami:s=>`여긴 앉을 데가 없다. ${s}에 갈까.`,nabi:s=>`여긴 의자 없음. ${s}에 가서 앉자.`,dori:s=>`여긴 앉을 데가 없네! ${s}에 가서 앉자!`,tori:s=>`여긴 자리가 없네. ${s}에 가서 앉자.`,nunu:s=>`여긴 앉을 데가 없네에. ${s}에 가서 앉자아.`,bibi:s=>`여긴 없네. ${s}에 앉자.`,dot:s=>`여긴 앉을 데가 없어. ${s}에 가면 있어.`,podo:s=>`여긴 앉을 데가 없네. ${s}에 가서 앉을까?`,sori:s=>`여긴 앉을 데가 없네. ${s}에 가서 앉자.`,miyu:s=>`여긴 앉을 데가 없네. ${s}에 가서 앉자. 거기가 나아.`,jadu:s=>`여긴 앉을 데가 없네. ${s}에 가서 앉을래?`};
  const grassy=new Set(['hill','meadow','garden','forest']);
  function noSeat(id,place,far){
    if(far)return byId(seatFar,id)(far);
    return grassy.has(place)?byId(grassLines,id):byId(standLines,id);
  }
  // "조용히 읽자", "가만히 있자": a quiet doing together is agreed to in a few words.
  const quietLines={
    read:{mugi:'응, 조용히 읽자. 나도 잎처럼 가만히 있을게.',bami:'응. 조용히 읽자.',nabi:'좋아. 책장 소리만 내자.',dori:'응! 조용히! 나 지금 조용히 하는 중이야!',tori:'좋아. 한 줄씩 가자.',nunu:'으응. 읽다가 잠들면 깨워 줘어.',bibi:'응. 각자 읽자.',dot:'응. 책장 넘기는 소리만 듣자.',podo:'응. 한 줄씩 천천히 읽자.',sori:'으응. 천천히 읽자. 서두를 거 없어.',miyu:'응. 조용히 읽자. 다 읽으면 차 한 잔 하고.',jadu:'응. 조용히 읽자. 나는 옆에서 꽃잎 고를게.'},
    stay:{mugi:'응, 조용히 있자.',bami:'응. 말 안 해도 돼.',nabi:'오케이. 조용 모드.',dori:'응! 조용히 있어 볼게!',tori:'좋아. 조용히 있자.',nunu:'으응. 조용히 있자아.',bibi:'응.',dot:'응. 가만히 있자.',podo:'응. 조용히 있자.',sori:'으응. 그냥 있자.',miyu:'응. 조용한 거 좋아. 그냥 있자.',jadu:'응. 조용히 있자. 이것도 좋다.'}
  };
  // A remark on the thing the resident is using: its own reaction, by what kind of remark it was.
  const ownLines={
    mugi:{pretty:'그치? 가까이서 보면 더 좋아.',calm:'응. 마음이 놓여.',size:'응, 한참 걸려.',other:'응, 나도 계속 보고 있었어.'},
    bami:{pretty:'응. 나도 좋아해.',calm:'응. 조용해서 좋아.',size:'응. 천천히 보면 돼.',other:'응.'},
    nabi:{pretty:'알아봤네. 내 취향임.',calm:'그치. 편함.',size:'그래 보이지? 실은 그렇지.',other:'뭐, 그렇지.'},
    dori:{pretty:'그치그치! 나도 좋아!',calm:'응! 마음이 느긋해져!',size:'응! 한참 걸릴 것 같아!',other:'응응! 맞아!'},
    tori:{pretty:'보는 눈이 있네.',calm:'괜찮지. 접수.',size:'꽤 그렇지. 알아.',other:'흠, 그렇지.'},
    nunu:{pretty:'으응, 예쁘지이.',calm:'으응. 졸려지지이.',size:'응, 그러네에.',other:'으응.'},
    bibi:{pretty:'응. 좋아.',calm:'응. 편해.',size:'응. 그래.',other:'응.'},
    dot:{pretty:'가까이서 보면 하나 더 보여.',calm:'오래 봐도 안 질려.',size:'응. 구석도 많아.',other:'응. 보고 있었어.'},
    podo:{pretty:'응. 오래 두고 보게 돼.',calm:'응. 조용히 있기 좋아.',size:'응. 오래 볼 수 있어서 좋아.',other:'응, 나도 그렇게 생각해.'},
    sori:{pretty:'으응. 천천히 봐도 좋아.',calm:'응. 서두를 게 없어서 좋아.',size:'으응. 천천히 보는 중이야.',other:'으응. 그렇지.'},
    miyu:{pretty:'응, 그치. 내가 고른 거야. 꼬리가 왜 말리지.',calm:'응. 이런 게 좋아서 하는 거야.',size:'응, 꽤 그래. 그래도 천천히 할 거야.',other:'응, 나도 그렇게 봐.'},
    jadu:{pretty:'그치? 이 색 고르느라 아침이 다 갔어.',calm:'응. 엮다 보면 마음이 차분해져.',size:'응, 꽤 걸려. 한 송이씩 엮는 중이야.',other:'응, 맞아. 나도 그래 보여.'}
  };
  const readSize={mugi:'응, 길어. 그래도 재밌게 읽는 중이야.',bami:'응. 길어. 그래서 아껴 읽어.',nabi:'길지. 나는 그림 있는 데부터 봄.',dori:'응, 길어! 아직 끝이 안 보여!',tori:'꽤 길지. 끝까지 가 볼 거야.',nunu:'응, 길어어. 읽다 보면 잠 올 것 같아아.',bibi:'응. 길어.',dot:'응, 길어. 그만큼 구석도 많아.',podo:'응, 길어. 그래서 오래 읽을 수 있어.',sori:'으응. 길어서 천천히 읽는 중이야.',miyu:'응, 길어. 그래도 문장이 예뻐서 괜찮아.',jadu:'응, 길어. 그래도 꽃 그림이 많아서 금방 넘어가.'};
  function ownRemark(id,kind,action){
    if(kind==='size'&&action==='read')return pick(readSize,id);
    return byId(ownLines,id)[kind]||byId(ownLines,id).other;
  }
  // The resident's own look: one signature item each. A tease about it is answered in voice, never repeated word for word.
  const signature={mugi:['잎','무청','스카프','이파리'],bami:['귀'],nabi:['꼬리','띠'],dori:['손수건','매듭'],tori:['모자','꼭지'],nunu:['곱슬','앞머리','이마','털'],bibi:['바다유리','유리'],dot:['갓','모자','가방끈'],podo:['목도리','스카프'],sori:['껍데기','껍질','더듬이'],miyu:['리본','진주'],jadu:['꽃관','화관','리본','뿔']};
  // The item word must stand alone as a word ("귀가", "모자 완전"), never sit inside another ("귀엽다", "나뭇잎", "유리창").
  const itemRe=words=>new RegExp('(?<![가-힣])(?:'+words.join('|')+')(?:이|가|은|는|도|를|을|만|랑)?(?![가-힣])');
  // Somebody else's thing, or a sentence about other people: never the resident's own look.
  const notOwn=/사람|친구|걔|쟤|애들|아이들|동생|언니|오빠|형|누나|선배|손님|그분|누가|엄마|아빠|다들|모두/;
  const ownerBefore=/(?:^|\s)(?:이|저|그|내|제|우리|저기|그런|이런|저런)\s*(?:[가-힣]{1,3}\s*)?$/;
  const teaseOff=/삐딱|비딱|삐뚤|비뚤|기울|찌그러|구겨|구깃|헝클|흐트러|눌렸|눌려|쳐졌|처졌|풀렸|풀려|꼬였|꼬여|엉망|흘러내|내려왔|이상하|이상해|쏠렸|쏠려|돌아갔|늘어졌|삐죽|삐져나|튀어나|구부러|휘었|휘어/;
  const teaseCute=/귀엽|귀여|예쁘|이쁘|예뻐|이뻐|멋지|멋있|잘\s*어울/;
  const teaseFunny=/웃기|웃겨|웃김|웃긴/;
  const teaseLines={
    off:{mugi:['어? 잎이 이쪽으로 눕네. 다시 세울게.','아 또 그러네! 얘가 말을 안 들어.'],bami:['…진짜? 슬쩍 만져 볼게.','…또 그러네. 가만히 있질 않아.'],nabi:['원래 이 각도임. 멋이야.','또 그러네. 나는 모르는 일임.'],dori:['어어? 진짜? 매듭 다시 묶을게!','또야?! 얘는 가만히 못 있어!'],tori:['그, 각도가 그랬어. 일부러야.','아니 또 기울었어? 모자가 먼저 고개 숙인 거야.'],nunu:['으응? 눌려서 그런가아.','또 그러네에. 그냥 둘래.'],bibi:['어디? 바로잡을게.','또 그러네. 손으로 잡아 둘게.'],dot:['어디? 반 걸음 옆에서 보면 똑바로 보여.','또 그러네. 각도마다 다르게 보여서 그래.'],podo:['…그래? 끝만 슬쩍 정리할게.','또 그러네. 가만두면 알아서 돌아올 거야.'],sori:['으응. 천천히 고칠게.','또 그렇네. 그래도 급할 건 없어.'],miyu:['어디? 아, 반 칸 내려갔네. 고쳤어. 알려 줘서 고마워.','또? 오늘 바람이 내 편이 아니네. 이따 거울 앞에서 다시 할게.'],jadu:['어, 기울었어? 고마워. 한쪽 꽃만 살짝 밀어 넣을게.','또 그러네. 오늘은 꽃이 좀 무거운가 봐. 이따 다시 엮을게.']},
    cute:{mugi:['헤헤. 나 지금 잎이 으쓱했어.'],bami:['…그래? 귀가 조금 뜨거워졌어.'],nabi:['알아. 근데 한 번 더 말해도 됨.'],dori:['정말?! 나 지금 신나서 흔들고 싶어!'],tori:['오, 보는 눈 있네. 이게 좀 하거든.'],nunu:['으응, 기분 좋아아.'],bibi:['…그건 좋네.'],dot:['오늘은 빛이 좋아서 그래.'],podo:['…쑥스럽네. 그래도 기뻐.'],sori:['으응. 천천히 기뻐지네.'],miyu:['응, 알아. 아침에 거울 앞에서 오래 있었거든.','…두 번은 안 해도 돼. 그보다 네 소매 단추 하나 풀렸어.'],jadu:['고마워. 오늘은 연분홍을 앞에 꽂았거든.','그렇게 말해 주니까 좋다. 네 머리에도 하나 대 봐도 돼?']},
    funny:{mugi:['어, 그렇게 웃겨? 나도 따라 웃게 되네.'],bami:['…웃지 마. 나도 웃음 나오잖아.'],nabi:['웃어도 됨. 인정은 안 함.'],dori:['그치 웃기지! 나도 웃겨!'],tori:['웃지 마. 각도가 의도한 거라니까.'],nunu:['으응, 웃겨? 나도 따라 웃을게에.'],bibi:['웃겨? 별로 안 웃긴데.'],dot:['웃겨? 나도 한번 따라 보게 되네.'],podo:['…웃기지. 나도 알아.'],sori:['으응. 웃어도 돼. 나도 조금 웃겨.'],miyu:['웃겨? 그럼 오늘은 이대로 둘게. 너 웃으라고.'],jadu:['웃겨? 그럼 꽃관 이쪽은 이대로 둘게. 꽃도 좋아하는 것 같아.']}
  };
  // A repeat of a tease with no subject ("또 삐딱해졌다ㅋㅋ"): only right after the player teased the resident's own
  // item, it starts with the repeat word, has no other subject, and names a way a worn thing sits. Without that earlier
  // tease a short line could be about anything (the tower, the sun), so it is not taken.
  const sitsOff=/삐딱|비딱|삐뚤|비뚤|기울|찌그러|구겨|헝클|흐트러|눌렸|눌려|쳐졌|처졌|풀렸|풀려|꼬였|꼬여|흘러내|쏠렸|쏠려|돌아갔|삐죽/;
  function tease(id,text,history,ctx){
    const words=byId(signature,id),re=itemRe(words);
    if(/[“”"?？]/.test(text)||notOwn.test(text))return null;
    const kind=teaseOff.test(text)?'off':teaseCute.test(text)?'cute':teaseFunny.test(text)?'funny':'';
    if(!kind)return null;
    const hit=re.exec(text);
    // Somebody else's item ("저 모자", "내 털") or the thing the player holds is not the resident's own look.
    if(hit&&(ownerBefore.test(text.slice(0,hit.index))||words.some(w=>String(ctx?.object?.label||'').includes(w))))return null;
    const itemNamed=!!hit;
    const bare=text.replace(/[\sㅋㅎㅠㅜ~!.…]/g,'');
    const asTeased=(history||[]).slice(-4).some(m=>m.from==='me'&&re.test(m.text||'')&&teaseOff.test(m.text||''));
    const follow=!itemNamed&&kind==='off'&&/^(?:또|다시|아직도|여전히|계속|아\s*또)/.test(text.trim())&&sitsOff.test(text)&&
      !/(?:^|\s)(?:내|제|나는|나도|우리)(?=\s)|게임|방|집|옷|숙제|머리/.test(text)&&asTeased;
    if(!itemNamed&&!follow)return null;
    // The second teasing in a row gets the resident's other line.
    const pool=byId(teaseLines[kind],id);
    const used=(history||[]).filter(m=>m.from==='pal'&&pool.includes(m.text)).length;
    return {text:pool[used%pool.length],grounded:true};
  }
  // A thing the player holds up: the resident's own reaction by what kind of thing it is, and that the player grows it.
  const thingKinds=[['plant',/화분|식물|화초|모종|새싹|싹|허브|바질|이끼|분재|선인장/],['stone',/돌|조약돌|조개|유리\s*조각/],['seed',/도토리|솔방울|열매/],['book',/책|그림책|노트|일기장/],['food',/쿠키|과자|빵|비스킷|주먹밥/],['photo',/사진/]];
  const kindOf={stone:'pebble',seed:'acorn',book:'book',food:'cookie',photo:'print'};
  const plantGrown={mugi:'네가 키우는 거야? 잎 뒷면도 보여 줘. 새순 있나 보게.',bami:'네가 키우는 거구나. 매일 보면 눈에 익겠다.',nabi:'직접 키워? 대단함. 물 주는 건 까먹지 마.',dori:'네가 키우는 거야?! 이름은 지어 줬어?!',tori:'직접 키우는 거구나. 잘 키웠네. 접수.',nunu:'네가 키우는 거야아? 볕 드는 데 뒀어?',bibi:'네가 키워? 받침은 흔들리지 않게 해.',dot:'네가 키우는 거구나. 물 줄 때 잎에 맺힌 방울도 봐. 작은 세상이야.',podo:'네가 키우는 거구나. 얼마나 자라는지 적어 두면 재밌어.',sori:'네가 키우는 거구나. 천천히 크는 걸 보는 거 좋겠다.',miyu:'네가 키우는 거구나. 잎 색이 곱다. 화분에 리본 하나 묶어 줄까?',jadu:'네가 키우는 거구나. 잎이 연두로 반짝해. 화분에 리본 하나 묶어 봐도 돼?'};
  const plantSeen={mugi:'오, 잎 모양이 어때? 뒷면도 봐도 돼?',bami:'…예쁘다. 가만히 보고 있을게.',nabi:'오. 푸릇푸릇하네. 먹는 건 아니지?',dori:'와, 초록이다! 가까이서 봐도 돼?',tori:'흠, 잎이 튼튼해 보이네.',nunu:'으응, 초록이다아. 눈이 편해.',bibi:'응. 잘 있네.',dot:'잎마다 빛이 다르게 들어 있네.',podo:'잎이 책장처럼 포개져 있네.',sori:'으응. 초록이 천천히 오네.',miyu:'잎 색이 곱네. 꽃 피면 향도 맡아 보고 싶다.',jadu:'잎 끝이 동글동글하다. 꽃 피면 나한테도 보여 줄래?'};
  const lookGeneric={mugi:'오, 어디 보자. 가까이서 봐도 돼?',bami:'…가만히 볼게.',nabi:'오. 뭐야 이건. 재밌어 보임.',dori:'오오! 뭐야 이거! 나도 볼래!',tori:'흠. 일단 모양부터 보자.',nunu:'으응, 어디이. 천천히 볼래.',bibi:'어디 보자. 손에 올려 봐도 돼?',dot:'가까이서 볼게. 구석에 뭐가 있나.',podo:'어디 보자. 자세히 볼게.',sori:'으응. 천천히 볼게.',miyu:'어디. 가까이서 볼게. 색부터 보자.',jadu:'와, 보여 줘서 고마워. 어디가 제일 마음에 들어?'};
  const deictic=/이거|이것|이게|요거|(?:^|\s)이\s*[가-힣]/;
  const growing=/키우|키워|키웠|기르|길러|심었|심은|가꾸|가꿔/;
  // The reaction to a held-up thing, by its kind: a plant the player grows, or the resident's own look at a stone, a
  // book, a biscuit. With no kind the resident asks to look closer, in its own words.
  function lookAt(id,text,label,fallback=true){
    if(badThing.test(text))return {text:pick(sorryLines,id),grounded:true};
    const found=thingKinds.find(([,re])=>re.test(text))||thingKinds.find(([,re])=>label&&re.test(label));
    // A full name typed out wins over a loose word inside it: 초록 유리 조각 is not a pebble and 단풍 책갈피 is not a
    // book. A named thing with no loose word at all (무당벌레, 고드름) is looked at as itself too.
    const T=window.KkulThings,named=T?.identify?.(text)?.kind;
    if(named&&found?.[0]!=='plant'&&kindOf[found?.[0]]!==named){
      const word=found?(text.match(found[1])||[''])[0].replace(/\s/g,''):'',full=String(T.label?.(named)||'').replace(/\s/g,'');
      if(!found||word&&full.length>word.length&&full.includes(word)){
        const exact=T.reaction?.(id,named,'show');
        if(exact?.text)return {text:exact.text,gesture:exact.gesture||'ponder',grounded:true};
      }
    }
    if(found?.[0]==='plant'){
      return {text:growing.test(text)?pick(plantGrown,id):pick(plantSeen,id),gesture:'ponder',grounded:true};
    }
    const kind=found&&kindOf[found[0]];
    const line=kind&&window.KkulThings?.reaction?.(id,kind,'show');
    if(line?.text)return {text:line.text,gesture:line.gesture||'ponder',grounded:true};
    return fallback?{text:pick(lookGeneric,id),gesture:'ponder',grounded:true}:null;
  }
  function showLook(id,text,ctx){
    if(/[?？]/.test(text)&&!/봐/.test(text))return null;
    const cue=/봐[.!~\s]*$|봐[,.!~\s]|보여\s*줄|보라|구경/.test(text)||deictic.test(text)&&growing.test(text);
    if(!cue||ctx?.object)return null;
    return lookAt(id,text,'',false);
  }
  // A question about how the thing in the player's hand or in view is (level, flat, heavy): the resident answers only
  // what it could tell by looking, and says so in its own way when it could not.
  const trait=/수평|평평|납작|기울|비뚤|삐뚤|흔들|매끈|매끄|무겁|가볍|단단|딱딱|뾰족|울퉁|동그란|둥근/;
  const traitUnknown={mugi:'눈으론 잘 모르겠어. 가까이서 만져 봐야 알겠다.',bami:'눈으로는 모르겠어. 올려 보면 알 것 같아.',nabi:'눈대중으론 몰라. 확실한 건 올려 봐야 앎.',dori:'음, 모르겠어! 굴려 보면 알걸!',tori:'눈으로만은 판단 못 하겠어. 손에 올려 봐야지.',nunu:'으응, 눈으론 모르겠어어. 올려 보면 알려나.',bibi:'눈으론 모르겠어. 손에 올려 봐야 알아.',dot:'눈으론 반반이야. 올려 봐야 알겠어.',podo:'눈으로만은 단정 못 하겠어. 올려 보면 알 거야.',sori:'글쎄. 눈으론 모르겠어. 천천히 올려 보자.',miyu:'눈으로만은 모르겠어. 손에 올려 봐. 같이 보자.',jadu:'보기만 해선 모르겠어. 살짝 만져 봐도 돼?'};
  function traitAsk(id,text,ctx,history){
    if(!trait.test(text)||!/[?？]|(?:지|까|나|어|야)[.~]*$/.test(text.trim()))return null;
    let know=null;try{know=window.KkulVillage?.things?.(id);}catch(_){}
    const thing=ctx?.object||know?.held||know?.selected||know?.shown;
    if(!thing)return null;
    // The question has to be about that thing: a pointing word, its name, or a short bare question about its shape.
    // Feelings, people and the player's own day ("마음이 무겁지") are never about the stone.
    if(/마음|기분|기운|몸|머리|어깨|발걸음|하루|요즘|생각|분위기|관계|걱정|스트레스|가슴|눈꺼풀|나는|내가|난\s|우리|너는|넌\s|네가/.test(text))return null;
    const label=String(thing.label||'').replace(/\s+/g,''),name=label.slice(-2);
    const pointed=/이거|이것|이게|요거|그거|저거|(?:^|\s)[이그저]\s*[가-힣]/.test(text)||(name.length>=2&&text.replace(/\s+/g,'').includes(name));
    const shape=/수평|평평|납작|기울|비뚤|삐뚤|매끈|매끄|뾰족|울퉁/.test(text)&&text.replace(/[\sㅋㅎ?？!.~]/g,'').length<=14;
    if(!pointed&&!shape)return null;
    // The resident already said that the thing leans a moment ago: it keeps to what it said.
    const before=[...(history||[])].reverse().slice(0,6).find(m=>m.from==='pal'&&/기울|비뚤|삐뚤|흔들/.test(m.text||''));
    if(before&&/수평|평평|기울|비뚤|삐뚤|흔들/.test(text)){
      const wrong=/안\s*맞|기울|비뚤|삐뚤|흔들|안\s*평평/.test(text);
      return {text:(wrong?'응. ':'아니, ')+before.text.replace(/^(?:응|아니)[,.]?\s*/,''),grounded:true};
    }
    return {text:pick(traitUnknown,id),grounded:true};
  }
  // Lines that are about the player's body, a hard feeling, or bad news. A request to sit or be quiet together that
  // carries one of these is never answered as a plain yes: the resident listens first. Nothing of the line is repeated.
  const bodyAlarm=/숨(?:이|을)?\s*(?:잘\s*)?(?:안|못|가빠|막|차)|숨\s*(?:쉬기|쉬는\s*게)?\s*(?:힘들|어려|벅차)|호흡|가슴(?:이|을|께)?\s*(?:아|답답|두근|조|쿵|뛰)|심장|어지러|어질|쓰러|기절|토할|토했|구역|두통|머리가\s*(?:아|깨)|배가\s*아|열이\s*(?:나|높|펄)|피가|피를|죽을\s*(?:것|거)\s*같|죽을\s*것처럼|아(?:프|픈|파(?!트)|팠)|통증|다쳤|다쳐/;
  const hardFeeling=/울(?:고|어|었|음|래|려|면|지|게|다가)|눈물|외로|쓸쓸|슬프|슬퍼|서러|무서|무섭|겁\s*나|불안|우울|힘들|힘겨|지쳐|지쳤|괴로|속상|막막|허전|공허|죽어가|죽어\s*가|죽었|돌아가|입원|병원|수술|헤어졌|혼자\s*남|사라지|없어지고|답답/;
  const hazardPlace=/낭떠러지|벼랑|절벽|도로|찻길|차도|철길|기찻길|난간|옥상|지붕|공사장|공사\s*현장|모닥불|(?<![가-힣])불(?![가-힣])|불꽃|화로|난로|아궁이|가스레인지|뜨거운|높은\s*(?:곳|데)/;
  const careLines={
    body:{mugi:'어디가 안 좋아? 많이 아프면 어른이나 병원에 바로 말해 줘.',bami:'…어디가 안 좋아? 많이 아프면 어른한테 바로 말해 줘.',nabi:'어디 불편해? 심하면 바로 어른이나 병원에 말해야 함.',dori:'어디가 아파?! 심하면 바로 어른한테 말해 줘!',tori:'어디가 안 좋은 거야? 심하면 바로 어른이나 병원에 말해.',nunu:'어디가 안 좋아아? 많이 아프면 어른한테 바로 말해 줘어.',bibi:'어디 안 좋아? 심하면 어른이나 병원에 바로 말해.',dot:'어디가 안 좋아? 심하면 바로 어른이나 병원에 말해 줘.',podo:'어디가 안 좋은 거야? 심하면 바로 어른이나 병원에 말해 줘.',sori:'어디가 안 좋아? 심하면 곁에 있는 어른한테 바로 말해 줘.',miyu:'어디가 안 좋아? 많이 아프면 바로 어른이나 병원에 말해 줘. 옆에 있을게.',jadu:'어디가 안 좋아? 많이 아프면 바로 어른이나 병원에 말해 줘. 나 여기 있어.'},
    feeling:{mugi:'무슨 일 있었어? 천천히 말해 줘. 나 듣고 있어.',bami:'…무슨 일 있었어? 말해 줘도 돼. 듣고 있어.',nabi:'무슨 일 있었어? 천천히 말해. 듣고 있음.',dori:'무슨 일이야? 천천히 말해 줘. 끝까지 들을게!',tori:'무슨 일이야? 천천히 말해. 나 듣고 있어.',nunu:'무슨 일 있었어어? 천천히 말해 줘. 듣고 있어어.',bibi:'무슨 일 있어? 말해 봐. 듣고 있어.',dot:'무슨 일 있었어? 천천히 말해 줘. 듣고 있어.',podo:'무슨 일 있었어? 천천히 말해 줘. 곁에서 들을게.',sori:'무슨 일 있었어? 천천히 말해 줘. 서두르지 않을게.',miyu:'무슨 일 있었어? 천천히 말해 줘. 여기 있을게.',jadu:'무슨 일 있었어? 천천히 말해 줘. 다 들을게.'}
  };
  const hazardLines={mugi:'거긴 위험해. 안전한 데에 앉자.',bami:'…거긴 위험해. 좀 떨어진 데로 가자.',nabi:'거긴 위험함. 안전한 데로 가자.',dori:'거긴 위험해! 안전한 데로 가자!',tori:'거긴 아슬아슬해. 안전한 데에 앉자.',nunu:'거긴 위험해애. 안전한 데로 가자아.',bibi:'거긴 위험해. 다른 데 앉자.',dot:'거긴 위험해. 안전한 쪽으로 가자.',podo:'거긴 위험해 보여. 안전한 데에 앉자.',sori:'거긴 위험해. 안전한 데로 가자.',miyu:'거긴 위험해. 안전한 데로 가자. 자리는 내가 봐 둘게.',jadu:'거긴 위험해. 안전한 데로 가서 앉자.'};
  // A thing shown with bad news about it (dying, broken, lost): a short sympathy, no cheer and no question about it.
  const badThing=/죽어가|죽어\s*가|죽었|죽을\s*것|시들|시드|말라|말랐|썩|병들|상했|깨졌|부러졌|망가|잃어버|없어졌|사라졌|아파|아프/;
  const sorryLines={mugi:'어떡해. 많이 속상하겠다.',bami:'…속상하겠다.',nabi:'아… 그건 속상하겠다.',dori:'어떡해! 속상하겠다!',tori:'아이고. 속상하겠다.',nunu:'어떡해애. 속상하겠다아.',bibi:'속상하겠다.',dot:'아. 속상하겠다.',podo:'어떡해. 속상하겠다.',sori:'으응. 속상하겠다.',miyu:'그랬구나. 속상하겠다.',jadu:'아… 많이 속상하겠다.'};
  function carePath(text){
    if(bodyAlarm.test(text))return 'body';
    if(hardFeeling.test(text)||distress.test(text))return 'feeling';
    return '';
  }
  // Does the player ask leave to be with the resident? "옆에 앉아도 돼?", "같이 책 읽어도 될까?"
  const leaveAsk=/(?:아|어|여|해|워)\s*도\s*(?:돼|되|될까|되나|괜찮|좋아|상관)|(?:앉|읽|있|쉬|누울|누워)(?:을게|을래)\s*[,.]?\s*(?:괜찮|돼|되)/;
  function joinKind(text){
    if(carePath(text)||hazardPlace.test(text))return null;
    if(!leaveAsk.test(text)||/냐고|라고|래요|라더라|랬어|했어|했는데|물었/.test(text))return null;
    if(/(?:너도|네가|넌|너는)\s/.test(text)&&!/나도|내가|나\s|난\s|내\s/.test(text))return null;
    if(/먹|마셔|마시|가져|만져|써도|열어|입어|꺼내|버려|사도|구경|봐도|보아도/.test(text))return null;
    // Another seat, another book, other people, or the player's own chores and home are not "next to the resident".
    if(/(?:^|\s)(?:저|그|걔|쟤)\s*[가-힣]|사람|친구|엄마|아빠|숙제|공부|시험|일찍|혼자|집에|방에|학교|회사|알바|약|술|게임|폰|핸드폰|휴대폰|밤새|늦게/.test(text))return null;
    const near=/옆|곁|같이|함께|여기|이곳|네\s*앞/.test(text);
    if(/앉/.test(text))return 'sit';
    if(!near)return null;
    if(/읽/.test(text))return 'read';
    if(/쉬|눕|누워|누울|있어도|있을게|있을래|기대|머물/.test(text))return 'stay';
    return null;
  }
  // "조용히 읽자": the quiet is shared, said with a word of the doing itself. A stay at home, apart, or alone is not it.
  const quietDoing=/(?:(?:조용히|가만히|말없이)\s*(?:[가-힣]{1,4}\s*)?|(?<![가-힣])각자\s+)(읽|있|쉬|앉|누워|눕)(?:자|을래|을까|어\s*볼까|아\s*있자|아\s*있을까)/;
  function presence(id,text,ctx,history,why){
    // Asking to sit or be quiet together while carrying a symptom, a hard feeling or bad news: listen first, never a cheerful yes.
    const sharing=leaveAsk.test(text)||quietDoing.test(text);
    const care=sharing&&!/냐고|라고|래요|라더라|랬어/.test(text)?carePath(text):'';
    if(care)return {text:pick(careLines[care],id),grounded:true,care:true};
    if(sharing&&hazardPlace.test(text)&&/앉|쉬|누|있/.test(text))return {text:pick(hazardLines,id),grounded:true};
    const join=joinKind(text);
    if(join==='sit'&&why)return {text:pick(joinLines.sit,id),grounded:true};
    if(join&&join!=='sit')return {text:pick(joinLines[join==='read'?'read':'stay'],id),grounded:true};
    const quiet=text.match(quietDoing);
    if(quiet&&!/[“”"]|했어|했는데|하자고|자고\s*했|집|방|따로|혼자|학교|회사|밖|숙제|공부|안\s*(?:읽|쉬|있)/.test(text)&&!(quiet[1]==='있'&&/각자/.test(text)))return {text:pick(quietLines[quiet[1]==='읽'?'read':'stay'],id),grounded:true};
    const teased=tease(id,text,history,ctx);if(teased)return teased;
    const traits=traitAsk(id,text,ctx,history);if(traits)return traits;
    return showLook(id,text,ctx);
  }
  function dm(id,text,history,source,checked=false){return (!checked&&keptReply(id,text))||contextual(id,text,history,source)||situated(id,text,history)||tastes(id,text,history)||togetherMention(id,text,history);}
  // Who sits where and what is handed over: KkulVillage.ask reads the scene (does that seat exist, is it free, does it
  // hold two, is the flower really in the hand or the pocket) and the words here only say the result. When the named
  // thing is missing, taken or one of several, nothing else is chosen in its place: it is said, and a real
  // alternative is offered.
  // What was given or shown is answered from the record of the thing itself: where it is now, and nothing that
  // did not happen. Asked in the chat or face to face.
  function keptReply(id,text,channel='dm'){
    const V=window.KkulVillage,T=window.KkulThings;
    if(!V?.things||!T)return null;
    // Only what the player gave to this resident: somebody else's present ("엄마가 뭘 줬는지") is ordinary talk.
    const others=/(?:엄마|아빠|친구|동생|언니|오빠|누나|형|선배|팀장|걔|쟤|누가)[가-힣]*(?:이|가|는|랑|한테)\s/.test(text);
    const receipt=/(?:선물한|선물했던|준|주었던|줬던|건넸던|건넨|맡긴|받았던|받은|줬잖|줬지)/.test(text);
    const locate=/어디|어느\s*(?:쪽|자리)|뒀|두었|놨|놓았|보관|잘\s*있|있어|남아|간직|기억|버렸/.test(text);
    const asksGift=!others&&(receipt&&locate||/(?:내가|아까|저번에|지난번에?|너한테|네게|너에게)[^.!?]{0,14}(?:뭐|뭘|무엇|무슨|어떤)[^.!?]{0,10}(?:줬|주었|선물했|건넸)/.test(text));
    const asksShown=!others&&/(?:내가|아까)[^.!?]{0,10}(?:뭐|뭘|무엇)[^.!?]{0,8}보여\s*줬|아까\s*(?:내가\s*)?보여\s*준/.test(text);
    const compared=/(?:이거|이게|이것|요거|내\s*손에\s*(?:든|있는)).{0,22}(?:닮|비슷)|(?:너|네\s*모자).{0,8}닮은\s*것\s*같/.test(text);
    const nowUsing=!others&&/뭐|무슨|어떤/.test(text)&&/읽|보는|보고|먹|마시|쓰|만지|맡|하(?:고|는)/.test(text)&&!/아까|전에|어제|내일|나중|싶/.test(text);
    if(!asksGift&&!asksShown&&!compared&&!nowUsing)return null;
    let know=null;try{know=V.things(id);}catch(_){know=null;}
    if(!know)return null;
    if(nowUsing&&!asksGift&&!compared&&!asksShown){
      const use=know.using;if(!use?.label)return null;
      const doing={sit:'에 앉아 있어.',read:' 읽는 중이야.',eat:' 먹는 중이야.',tea:'에서 차 마시는 중이야.',water:'에 물 주고 있어.',smell:' 향 맡고 있어.',recall:' 들여다보고 있어.',look:' 보고 있어.'};
      return {text:use.label+(doing[use.action]||' 보고 있어.'),grounded:true,itemFact:true};
    }
    if(asksGift){
      const named=T.identify(text);
      if(!named.group&&!/(?:뭐|뭘|무엇|무슨\s*선물|어떤\s*선물)|(?:준|줬던|주었던|선물한|건넨|받은|맡긴)\s*(?:그\s*)?(?:선물|거|것|걸)(?:\s|[은는이을를도야]|$)/.test(text))
        return {text:'어떤 선물 말하는 거야?',grounded:true};
      const matches=know.kept.filter(r=>T.matchesItem(r.kind,named));
      const last=matches.at(-1);
      if(!last)return {text:named.kind?T.josa(T.label(named.kind),'은','는')+' 네게 받은 적이 없어.':named.group?'그런 건 아직 받은 적 없어.':'아직 네게 받은 선물은 없어.',grounded:true,itemFact:true};
      const place=last.location==='drawer'?'우리 집 선반 아래 서랍':'우리 집 선반 위';
      return {text:locate?T.josa(last.label,'은','는')+' '+place+'에 있어.':T.josa(last.label,'을','를')+' 줬어. '+place+'에 뒀어.',grounded:true,itemFact:true};
    }
    if(compared){
      const target=channel==='field'?(/손에/.test(text)?know.held:know.selected||know.held||know.shown):know.shown;
      if(!target)return {text:'어떤 거? 뭐랑 닮았는지 보고 싶다.',grounded:true};
      const round=['pebble','acorn','cookie','biscuit','weight'].includes(target.kind);
      return {text:T.josa(target.label,'을','를')+' 말하는 거지? '+(id==='tori'&&round?'옆에서 보니까 내 모자랑 윤곽이 똑같네.':id==='podo'?'어디가 닮았나 한참 들여다보게 되네.':'그러고 보니 조금 닮았네.'),grounded:true};
    }
    if(know.shown)return {text:T.josa(know.shown.label,'을','를')+' 보여 줬잖아. '+(T.reaction(id,know.shown.kind,'show').text||''),grounded:true};
    return {text:'아까 본 건 따로 생각이 안 나는데.',grounded:true};
  }
  // A gift or a show with nothing in the hand: the same fact in each resident's own voice.
  const handVoice={
    none:{mugi:'어, 네 손이 비었네. 줄 게 생기면 알려 줘.',bami:'…지금은 손에도 주머니에도 없는 것 같아.',nabi:'…주려는 시늉? 접수. 진짜 줄 땐 꺼내 줌.',dori:'어디 어디? 손에도 주머니에도 안 보여!',
      tori:'손에도 주머니에도 없네. 알고 있었어. 진짜야.',nunu:'손에도 주머니에도 아직 없네. 생기면 알려 줘.',bibi:'…손에도 주머니에도 없어. 생기면 줘.',dot:'손에도 주머니에도 비친 게 없네. 생기면 보여 줘.',
      podo:'손에도 주머니에도 없네. 그 장은 아직 안 쓰였어.',sori:'응… 손에도 주머니에도 아직 없네. 급할 것 없어.',miyu:'손에도 주머니에도 없네. 생기면 포장부터 보여 줘.',jadu:'아, 손이 비었네. 괜찮아, 마음은 받았어.'},
    flower:{mugi:'지금은 꽃이 안 보이네. 꽃밭에 가면 피어 있을 거야.',bami:'…지금은 꽃이 안 보여. 꽃밭에는 있을 거야.',nabi:'꽃? 지금 안 보임. 꽃밭엔 피어 있음.',dori:'꽃! 지금은 안 보이네. 꽃밭 가면 있어!',
      tori:'꽃은 지금 안 보이는데. 꽃밭에 가면 피어 있을 거야. 알고 있었어.',nunu:'꽃이 지금은 안 보이네. 꽃밭엔 피어 있을 거야.',bibi:'꽃은 안 보여. 꽃밭에 가면 있어.',dot:'지금은 꽃이 안 비치네. 꽃밭에 가면 피어 있을 거야.',
      podo:'지금은 꽃이 안 보이네. 꽃밭에 피어 있을 거야.',sori:'응… 지금은 꽃이 안 보여. 꽃밭에 가면 있을 거야.',miyu:'지금은 꽃이 안 보여. 꽃밭에 가면 피어 있을 거야. 좋은 걸로 골라.',jadu:'꽃이 지금은 안 보이네. 꽃밭에 가면 갓 핀 게 있을 거야.'},
    show:{mugi:'어, 손에 든 게 안 보이는데. 내가 잘못 봤나?',bami:'…지금 손에 든 게 안 보여.',nabi:'손에 든 거 없음. 접수 보류. 뭘 보여 줄 건데?',dori:'어디 어디? 손에 든 게 안 보여!',
      tori:'손에 든 게 안 보이는데. 알고 있었어. 뭘 보여 주려는 거야?',nunu:'손에 든 게 안 보이네. 뭘 보여 주려고?',bibi:'손에 든 거 없어. 뭔데.',dot:'손에 든 게 안 비치는데. 뭘 보여 주려고?',
      podo:'지금 손에 든 게 안 보여. 보여 줄 장이 아직 없나 봐.',sori:'응… 손에 든 게 안 보여. 생기면 보여 줘.',miyu:'지금 손에 든 게 안 보이는데. 뭘 보여 주려고?',jadu:'손에 든 게 안 보이네. 뭘 보여 주려는지 궁금하다.'}
  };
  const handLine=(id,kind)=>(handVoice[kind][id]||handVoice[kind].mugi);
  function thingReply(id,text,ctx,read){
    const V=window.KkulVillage,J=window.KkulThings?.josa;
    if(!V?.ask||!J||typeof ctx.visit?.can==='function'||ctx.place==='brook'||ctx.visit?.scene==='brook')return null;
    let a=null;try{a=V.ask(text,id,read);}catch(_){a=null;}
    if(!a)return null;
    if(a.kind==='remark'){
      // The thing that was remarked on is here: said as what it is, in the resident's own way of noticing.
      if(a.what!=='seat')return a.line?{text:a.line,gesture:a.gesture,grounded:true}:null;
      if(a.mine)return {text:a.label+'? 지금 내가 앉아 있는 거잖아. 앉아 보니까 꽤 괜찮아.',grounded:true};
      return {text:'응, '+a.label+'. '+(window.KkulSocial?.persona?.(id)?.answer||'나도 보고 있어.'),grounded:true};
    }
    if(a.kind==='show'){
      if(a.ok)return {text:a.line||lookAt(id,text,String(a.label||'')).text,gesture:a.gesture,grounded:true};
      // A thing that is named but is not in the hand (a pot the player grows) is looked at as what it is, not refused.
      if(!a.wanted&&thingKinds.some(([,re])=>re.test(text)))return null;
      return {text:handLine(id,'show'),grounded:true};
    }
    if(a.kind==='give'){
      if(a.ok)return {text:J(a.label,'을','를')+' 나한테? 받아도 돼?',action:{id:'gift',label:a.label+' 건네기',object:a.item},grounded:true};
      if(a.ambiguous)return {text:'주머니에 '+J(a.ambiguous.map(x=>x.label||x).join(', '),'이','가')+' 있네. 어느 걸 주려는 거야?',grounded:true};
      return {text:handLine(id,a.wanted==='flower'?'flower':'none'),grounded:true};
    }
    if(a.kind!=='sit')return null;
    const alt=a.others?.[0],offer=alt?{action:{id:'sit',label:alt.label+'에 앉기',object:alt.id,who:a.who}}:{};
    if(a.ok){
      if(a.beside)return {text:'응. 네 옆에 앉을게.',action:{id:'sit',label:'옆에 앉기',object:a.id,who:a.id?'both':'',beside:true,auto:true},grounded:true};
      if(a.who==='resident')return {text:'응. '+a.label+'에 앉아 볼게.',action:{id:'sit',label:a.label+'에 앉히기',object:a.id,who:'resident',auto:true},grounded:true};
      if(a.who==='me')return {text:'응, 앉아. '+J(a.label,'은','는')+' 비어 있어.',action:{id:'sit',label:a.label+'에 앉기',object:a.id,who:'me'},grounded:true};
      // Asked in so many words to sit there together: it starts by itself, like any answer the player asked for.
      return {text:'좋아. '+a.label+'에 같이 앉자.',action:{id:'sit',label:a.label+'에 같이 앉기',object:a.id,who:'both',auto:true},grounded:true};
    }
    if(a.already)return {text:'나 지금 '+a.label+'에 앉아 있잖아.',grounded:true};
    if(a.onlyOne)return {text:J(a.wanted,'은','는')+' 여기 이것 하나뿐이야.',grounded:true};
    if(a.missing)return {text:J(a.wanted,'은','는')+' 여기 안 보여. '+(alt?J(alt.label,'은','는')+' 있어. 거기 앉을까?':'여긴 앉을 데가 마땅치 않네.'),...offer,grounded:true};
    if(a.ambiguous)return {text:a.ambiguous.map(s=>s.label).join(', ')+' 중에 어느 쪽?',grounded:true};
    if(a.small)return {text:J(a.label,'은','는')+' 한 명 자리야. '+(alt?alt.label+'에 같이 앉을까?':'너 앉아. 나는 옆에 서 있을게.'),...offer,grounded:true};
    return {text:a.label+'에는 지금 '+(a.by?.length?(a.by.join()==='내'?'내가':J(a.by.join(', '),'이','가'))+' 앉아 있어. ':'자리가 없어. ')+(alt?J(alt.label,'은','는')+' 비었어. 거기로 할까?':'조금 있다가 앉자.'),...offer,grounded:true};
  }
  // A proposed joint use must resolve to an affordance on this field. The button only carries the id,
  // never advances time or mutates an object. The view checks that the same object still exists on tap.
  const jointUses={
    water:{verb:/물(?:을|은|도|좀|한번|같이|조금)*(?:주|줄|줘|뿌|뿌려)|물뿌리개/,label:'같이 물 주기',
      line:{mugi:'좋아! 흙 쪽에 살살 주자.',dori:'좋아! 나도 조금씩 줄게.',bibi:'그래. 천천히.',jadu:'같이 주자. 꽃잎은 살짝 피해서.'},yes:'응, 같이 물 주자.',missing:'여기선 같이 물 줄 화단이 안 보이네.'},
    read:{verb:/책.{0,6}(?:읽|펴|펼|보자|볼래|볼까)|(?:같이|함께|옆에서|나도).{0,4}읽/,label:'같이 책 읽기',
      line:{bami:'응, 한 쪽씩 같이 넘기자.',podo:'좋지. 같은 쪽부터 읽자.',bibi:'응. 나란히.'},yes:'좋아. 책 같이 보자.',missing:'여기엔 같이 펼쳐 볼 책이 없네.'},
    stars:{verb:/별(?:빛|자리|들)?(?:을|도|이나|좀|같이|한번|구경)?(?:보|볼|봐|구경|하)/,label:'같이 별 보기',
      line:{miyu:'응. 하늘이 잘 보이는 쪽으로.',dot:'좋아. 눈에 담아 두자.'},yes:'응, 같이 올려다보자.',missing:'여기선 별을 같이 보기 어렵겠어.'},
    invite:{verb:/(?:우리|내)(?:집|방)(?:으로|에|까지)?(?:같이|함께|한번|지금|잠깐|놀러)*(?:오|와|올|초대|가자|갈래)/,label:'내 방에 초대하기',
      line:{nabi:'좋지. 놀러 감!',bami:'응, 잠깐 들러도 좋겠다.',dori:'나? 갈래!'},yes:'좋아, 놀러 갈게.',missing:'지금은 잠깐 자리를 비우기 어렵겠어.'}
  };
  function fieldUse(id,text,history){
    const V=window.KkulVillage;
    if(!V?.fieldOptions||carePath(text)||hazardPlace.test(text))return null;
    const s=text.replace(/[\s.,!?~…ㅋㅎㅠㅜ？！]/g,'');
    if(/지말자|지마$|말고구경|그냥구경만|는게아니|자는게아니|자고한게아니/.test(s)&&
      Object.values(jointUses).some(a=>a.verb.test(s)))return {text:'응, 그럼 그냥 두자.',grounded:true,route:'field-decline'};
    if(!/(?:자|까|래|래요|볼게|돼|돼요|되나|될지|괜찮아|괜찮지|도좋아|고싶어|고싶다|어때|놀러와|초대할게|초대하고싶어)$/.test(s)||
       /거절|싫|혼자|어제|아까|전에|안돼|안되|말까|말자|말고|지마|하지마|안할|못해|안줄|말았|자고|냐고|했|왔어|하던|해봤|마실물|목말|왜|얼마나|어떻게|새벽|숙제|학교|약속|언제|엄마|아빠|선생|친구가|동생|언니|누나|걔가|는거(?:보러|구경)|보는거|보여|구경만/.test(s))return null;
    // Ellipsis is allowed only immediately after the resident described the act, not just because
    // a book or flower happens to be somewhere in the view.
    const last=history.at(-1),detect=t=>Object.keys(jointUses).find(k=>jointUses[k].verb.test(t));
    let key=detect(s);
    if(!key&&last?.from==='pal'&&(!last.id||last.id===id)&&/^(?:그럼|그거|이거|나도|나랑|같이|함께|내가|좀)*(?:해도|해봐도|해볼까|하자|할래|해볼래|도와줘도|도와줄까)/.test(s)){
      key=detect(String(last.text||'').replace(/\s/g,''));
      if(!key&&/도와/.test(s)&&/꽃|화단|잎\s*끝/.test(last.text)&&/물뿌리개|물(?:을)?\s*주/.test(window.KkulWorldSocial?.context?.(id)?.activity||''))key='water';
      if(key==='invite'||!V.fieldOptions(id,s)?.[key])return null;
    }
    if(!key||key==='water'&&!/같이|함께|나도|우리|화단|꽃|식물|화분|물뿌리개|물주자|물줄까|물줘도|도와/.test(s))return null;
    if(/나중|이따|내일|모레|주말|다음|언젠가|조만간/.test(s))
      return {text:'그때 마음이 맞으면 같이 하자.',grounded:true,route:'field-later'};
    const spec=jointUses[key],target=V.fieldOptions(id,s)?.[key];
    if(!target?.id){
      return {text:spec.missing,grounded:true,route:'field-unavailable'};
    }
    if(key==='water'){
      const named=Object.values(window.KkulThings?.kinds||{}).find(o=>o.group==='flower'&&s.includes(o.label));
      if(named&&target.plant!==named.label)return {text:'같이 물 줄 수 있는 건 '+(target.plant||'이쪽 화단')+' 쪽이야.',grounded:true,route:'field-unavailable'};
    }
    return {text:spec.line[id]||spec.yes,grounded:true,gesture:'wave',route:'field-offer',
      action:{id:key,object:target.id,label:spec.label}};
  }
  async function fieldAnswer(id,input,ctx={}){
    let text=(window.KkulEveryday?.greetFix?.(spaces(input))||spaces(input)).slice(0,240);
    const history=Array.isArray(ctx.history)?ctx.history:[],d=window.KkulDialogue;
    if(!text)return null;
    // Medicine, alcohol and heavy news are answered by the shared safety lines before anything else.
    const riskCheck=d?.riskLevel?.(text,history)==='ambiguous'&&d.canSend?.('field/'+id);
    const guard=d?.safety?.(text,{id,modelCheck:!!riskCheck,place:ctx.place,quiet:ctx.world?.quiet,channel:'field',history});
    if(guard){
      const over=typeof guard==='object'&&guard.safetyKind&&!/^(?:crisis|checkin|body|chest|bleed)$/.test(String(guard.safetyKind))&&window.KkulEveryday?.over?.(id,text,history,{channel:'field'});
      if(over)return over;
      return typeof guard==='string'?{text:guard,policy:true}:{policy:true,...guard};
    }
    if(riskCheck||d?.riskAsk?.(text,history)&&d.canSend?.('field/'+id)){
      const checked=await d.generate('field/'+id,id,text,{riskCheck:true,ambiguous:!!riskCheck,onlyRisk:true,listen:true,strain:true,visit:ctx.visit,checked:!!d.checkedRecently?.(history),
        said:history.filter(m=>m&&m.from==='me'&&m.text).slice(-4).map(m=>m.text)});
      if(checked?.safety)return {text:checked.lines[0],policy:true,safety:true};
    }
    // "응 너도" after the goodbye ends it; it is not a new topic.
    // right after a safety answer nothing light is said, whatever the next line is (a laugh, a topic, a goodbye)
    const held=window.KkulEveryday?.hold?.(id,text,history,{channel:'field'});if(held)return held;
    const after=d?.afterGoodbye?.(id,text,history);if(after?.closing)return {...after,ending:true};
    // a line the everyday layer reads as something else ("걔가 먼저 잘못했는데" holds 먼저 잘) is not a goodbye
    const goodbye=window.KkulEveryday?.notBye?.(text)?null:d?.polite(id,text);if(goodbye)return {...goodbye,ending:true};
    const K=window.KkulConversation,bye=K?.farewell?.(text);
    if(bye==='rest'||bye==='later')return {text:K.line(id,bye==='rest'?'quiet':'later',history.length),ending:true};
    // Only a plain remark about the scene is kept as a keepsake, never a distressed one.
    if(!distress.test(text))tellMoment(id,text,ctx);
    const safe=d?.policyReply(id,text,'field',{history});if(safe)return safe;
    const cue=d?.sleepCue?.(id,text,{channel:'field',history});if(cue)return cue;
    const greeting=window.KkulTurn?.greetingReply?.(id,text,history,{channel:'field'});
    if(greeting)return greeting;
    text=window.KkulTurn?.afterGreeting?.(id,text)||text;
    // A visitor's plain question (who are you, what is this place, who lives here) is not a question about the scene.
    const visit=window.KkulTurn?.visitor?.(id,text,history);if(visit)return {text:visit,grounded:true,route:'visitor'};
    // One of two best friends who have fallen out today, asked what is wrong, says what it is about (village-tiffs.js).
    const tiff=!distress.test(text)&&window.KkulTiffs?.asked?.(id,text,ctx.world,history);if(tiff)return {text:tiff,grounded:true,route:'tiff'};
    const referenceOnly=!!window.KkulThings?.parse?.(text)?.referenceOnly;
    if(!distress.test(text)){
      // A place or outing this village does not have is answered as it is, before any acceptance.
      const gone=!referenceOnly&&d?.absentPlace?.(text,window.KkulWorldSocial?.context?.(id)||{},id,false);
      if(gone?.text)return {text:gone.text,grounded:true};
      // The shape of a proposal: what to do, then a proposing ending at the end of the clause ("앉아서 좀 쉴까?",
      // "걸으면서 얘기하자"). Measured without a model: "여기 앉아서 좀 쉴까?" got the resident's "모르겠다" line and no button.
      const ends='(?<!니)(?:까|자|래)(?=[.!~ㅋㅎ]*\\s*$|[?？])';
      const invites=[['sit',new RegExp('앉(?:을래|을까|아\\s*볼까|아\\s*볼래|아\\s*있자|아\\s*있을래|아\\s*쉴까|아\\s*쉴래|아\\s*쉬자|자|아\\s*있어\\s*볼까)|(?:벤치|의자|자리).{0,9}(?:가자|갈래|갈까)|쉬었다\\s*(?:갈래|갈까|가자)|앉아서?\\s[^.!?]{0,12}'+ends)],
        ['walk',new RegExp('(?:물가|선착장|부두|호수|호숫가|광장|꽃밭|언덕|숲|들길|골목|잔교|다리|분수|바닷가)[가-힣]{0,3}\\s*(?:같이\\s*)?(?:가자|갈래|갈까|가\\s*볼래|가\\s*볼까|가\\s*보자|가서\\s[^.!?]{0,14}(?:자|까|래)(?=[.!~ㅋㅎ]*\\s*$|[?？]))|걸을래|걸을까|걷자|걸어\\s*(?:볼까|볼래|가자|갈래)|산책\\s*(?:할래|할까|하자|갈래|갈까|가자)|한\\s*바퀴\\s*(?:돌|걸|걷)(?:래|까|자)|(?:걸으면서|걸어가면서|걷다가?)\\s[^.!?]{0,12}'+ends+'|(?:같이|우리)[^.!?]{0,10}걸[^.!?]{0,6}'+ends)],
        ['photo',/(?:나도|나랑|우리|같이|나\s*좀|한\s*장)\s*(?:한\s*장\s*)?찍어\s*(?:줘|줄래|주라)|(?:나도|우리도)\s*찍자/],
        ['photo',/사진.{0,8}(?:찍자|찍을래|찍을까)/],['hug',/안아\s*(?:줘|줄래)|포옹.{0,4}(?:하자|할래)/],
        ['tea',/차(?:나|라도|도)?\s*(?:한\s*잔|한잔).{0,6}(?:할래|할까|하자|마실래|마실까|마시자)|차.{0,8}(?:마시자|마실래|마실까)|차\s*마시러\s*(?:갈래|갈까|가자)/]];
      const putOff=/싫|혼자|말자|말고|나중|다음|담에|언젠가|조만간|안\s*(?:할|앉|걸|걷|갈|마실)|못\s*(?:앉|걸|걷|갈|마실)|내일|모레|이따/;
      const retoldInvite=/(?:자|까|래)고\s*(?:했|해서|하길래|하더라|그랬|그러더라|하는데|함)|하러\s*(?:오래|오랬|오라고|오라는)|(?:오래|오랬어|하재|하쟤|자더라|자길래|자던데)(?=[\s.!~ㅋㅎ]|$)/;
      const offer=!retoldInvite.test(text)&&fieldUse(id,text,history);
      if(offer)return offer;
      // a compliment on the resident's own thing (목도리, 리본, 모자) is thanked, not answered with what is in view
      const own=window.KkulEveryday?.early?.(id,text,history,{channel:'field'});if(own)return own;
      // A seat or a thing that was named ("저 초록 의자에 앉아 봐", "이 꽃 너 줄게") is answered from what is really there.
      if(!referenceOnly&&!retoldInvite.test(text)&&!/했어|했는데|했더니|하다가|갔다|왔어|어제|아까|주말|(?:엄마|아빠|친구|동생|언니|오빠|누나|형|선배|팀장|걔|쟤)[가-힣]*(?:이|가|는|랑|하고)\s/.test(text)){
        const named=thingReply(id,text,ctx);if(named)return named;
      }
      const keptLine=keptReply(id,text,'field');if(keptLine)return keptLine;
      // Leave to sit or read beside the resident, a quiet doing together, a tease about its look, a question about the
      // thing in hand, a thing held up: answered from what is here, in the resident's own voice.
      // (A "why" question is only an account, never an order; nothing here starts an action, so it does not stop these.)
      const near=!retoldInvite.test(text)?presence(id,text,ctx,history,/왜|어째서/.test(text)&&!/안\s*[가-힣]/.test(text)):null;if(near)return near;
      const leave=!referenceOnly&&joinKind(text)==='sit';
      let plan=!referenceOnly&&!putOff.test(text)&&!retoldInvite.test(text)&&(leave?['sit']:invites.find(([,pattern])=>pattern.test(text)));
      // Reported or past talk only looks like a proposal: "엄마가 산책 가자 그래서 나갔다 왔어", "걸을까 말까 하다가 버스 탔어".
      if(plan&&/했어|했는데|했더니|하다가|갔다|왔어|탔어|말까|말았어|거절|(?:자|까|래)\s*(?:고\s*)?(?:했|해서|그래서|그랬|하길래|하더라)|(?:엄마|아빠|친구|동생|언니|오빠|누나|형|선배|팀장|걔|쟤)[가-힣]*(?:이|가|는|랑|하고)\s/.test(text)){
        const kind=d?.intent?await d.intent('field/'+id,id,text):'';
        plan=kind?[kind]:null;
      }
      // Said in other words ("여기 앉아서 좀 쉴까?"): with a model connected it is asked whether this is a proposal for now.
      // Any line shaped like a proposal for now is put to the model, whatever words it uses: a proposing ending together with
      // a word for us, here or now. Measured on lines nobody had tuned for: "저 돌턱에 나랑 엉덩이 붙일래?" and
      // "지금 나랑 물가 한 굽이만 돌까?" named no known verb and were never asked about (0 of 6 led to an action).
      const proposing=/(?<!니)[까자래](?=[.!~ㅋㅎ]*\s*$|[?？])|안\s*돼[?？]|어때[?？~.!\s]*$|고\s*싶/.test(text)&&
        /나랑|같이|우리|여기|저기|지금|잠깐|이쪽|저쪽|앉|쉬|걷|걸|산책|바퀴|차(?=\s|를|나|도|$)|티타임|마시|마실/.test(text);
      if(!referenceOnly&&!plan&&d?.intent&&proposing&&
        !putOff.test(text)&&!retoldInvite.test(text)&&!/어제|아까|주말|했어|했는데|할\s*걸|랬어|래서|라더라/.test(text)){
        const kind=await d.intent('field/'+id,id,text);
        if(kind)plan=[kind];
      }
      if(plan&&plan[0]==='sit'){
        // Any proposal to sit or stay that carries a symptom, a hard feeling or a risky place is met with care first, before any yes.
        const care=carePath(text);
        if(care)return {text:pick(careLines[care],id),grounded:true,care:true};
        if(hazardPlace.test(text))return {text:pick(hazardLines,id),grounded:true};
      }
      if(plan){
        const kind=plan[0],V=window.KkulVillage,hint=/벤치/.test(text)?'bench':/의자/.test(text)?'chair':'';
        // Read as sitting by a model in words the rules did not know: a seat named in the sentence is still the seat that is meant.
        if(kind==='sit'){const seat=thingReply(id,text,ctx,'sit');if(seat)return seat;}
        // The 3D village answers what can really be done where the player stands (visit.can); the 2D island keeps KkulVillage.proposal.
        let can=null;
        if(typeof ctx.visit?.can==='function'){try{can=ctx.visit.can(kind,hint)||null;}catch(_){can=null;}if(can&&can.exact===undefined)can={...can,exact:!!can.ok};}
        else if(!(ctx.place==='brook'||ctx.visit?.scene==='brook'))can=V?.proposal?.(kind,hint)||null;
        if(can&&can.reason==='quiet')return {text:'지금은 조용히 쉴 시간이야. 내일 하자.'};
        // Asked from the seat we already share.
        if(can&&can.reason==='seated')return {text:kind==='sit'?'지금 같이 앉아 있잖아.':'응, 일어나면 같이 걷자.'};
        const elsewhere=can&&!can.ok&&can.where?String(can.where).slice(0,20):'';
        if(kind==='tea'){
          if(can?!can.ok:!['cafe','cafe-room','brook'].includes(ctx.place)&&!ctx.place?.startsWith('house:')&&ctx.object?.action!=='tea')return {text:elsewhere?'여기선 차를 못 마셔. '+elsewhere+'에 가면 한 잔 할래?':'여긴 찻상이 없네. 카페에 가면 한 잔 할래?'};
          return {text:'응. 나도 한 잔.',action:{id:'tea',label:'차 마시기',object:can?.id}};
        }
        if(kind==='walk'){
          if(can&&!can.ok)return {text:elsewhere?'여기선 걷기엔 좁아. '+elsewhere+'에 나가면 같이 걷자.':'여기선 걷기엔 좁아. 밖에 나가면 같이 걷자.'};
          return {text:'응, 같이 걷자.',action:{id:'walk',label:'같이 걷기'}};
        }
        if(kind==='sit'){
          if(can&&!can.ok&&!can.label){
            // The scene gave no answer about seats (busy, or not drawn yet): nothing is claimed about them.
            if(can.reason==='busy')return {text:leave?pick(joinLines.sit,id):pick(sitTogether,id)};
            return {text:noSeat(id,ctx.place,elsewhere),grounded:true};
          }
          const at=can?.label?can.label+'에':'';
          if(leave)return {text:pick(joinLines.sit,id),action:{id:'sit',label:'같이 앉기',object:can?.id},grounded:true};
          if(can&&!can.exact)return {text:'벤치는 안 보이네. '+(at?at+' 앉을까?':'그냥 여기 앉을까?'),action:{id:'sit',label:'같이 앉기',object:can.id}};
          return {text:at?'응. '+at+' 앉자.':'응. 옆에 앉을게.',action:{id:'sit',label:'같이 앉기',object:can?.id}};
        }
        if(can&&!can.ok)return {text:kind==='photo'?'여기선 사진 찍기가 좀 어렵네.':'지금은 좀 어렵겠어.'};
        return {text:{hug:'이리 와.',photo:'좋아. 여기 서면 둘 다 나오겠다.'}[kind],action:kind};
      }
    }
    // Resolve people, objects and playable invitations before borrowing the last topic.
    const leisure=window.KkulInterests?.reply(id,text,history,{channel:'field'});
    if(leisure)return leisure;
    const turns=window.KkulTurn;
    const told=!distress.test(text)&&turns?.answer(id,text,history,{channel:'field',place:ctx.place,visit:ctx.visit,object:ctx.object});
    const known=told||contextual(id,text,history)||situated(id,text,history,ctx)||tastes(id,text,history);
    // Confirmed facts and game operations are authoritative. General reactions to the
    // conversation are offline candidates; the active model sees the player's own last line.
    if(known&&!(d?.canSend?.('field/'+id)&&d.eligible(text,known,'field/'+id)))return known;
    if(!known&&!distress.test(text)){
      const remark=sceneRemark(id,text,ctx,history);if(remark)return remark;
      const named=text.match(/(?:저|이|그)\s*(꽃|돌|화단|벤치)/)?.[1];
      // Only a line that shows the thing ("이 꽃 봐", "이거!", "닮았지?") gets the look; "이거 소리한테 줄 거야" is about
      // something else and is answered as talk. Said once already and nothing new to add: the normal answer, never a blank.
      const showing=/봐|보여|보라|구경|같이\s*보자|닮았|들여다|어때|어떻|어떤\s*(?:것|거)\s*같|마음에\s*들|맘에\s*들|예쁘|이쁘|귀엽|신기|멋지|생겼/.test(text)||/^\s*(?:이거|이것|요거|저거|이\s*(?:꽃|돌))[\s!?.~ㅋㅎ]*$/.test(text);
      // "이 돌멩이 어때?": the noun after "이" shares a syllable with the label of the thing in hand or in view.
      const label=String(ctx.object?.label||''),noun=text.match(/(?:^|\s)[이저]\s*([가-힣]{1,8})/)?.[1]||'';
      const sameThing=!!noun&&[...noun].some(ch=>label.includes(ch));
      if(ctx.object&&(showing||sameThing&&growing.test(text))&&(/이거|이것|요거|이\s*돌|저거|저\s*(꽃|돌|화단|벤치)|이\s*(꽃|화단|벤치)|보여\s*줄게|닮았|들여다|같이\s*보자/.test(text)||sameThing)&&(!named||String(ctx.object.label||'').includes(named))){
        const seen=window.KkulSocial?.notice(id,ctx.object,{place:ctx.place,quiet:ctx.world?.quiet,distress:false});
        const m=sharedLook(id,ctx.object,ctx.place);
        // The resident's own look comes first; else its reaction to that kind of thing (a plant the player grows, a
        // stone, a book); a bare "응, 보고 있어" is never the answer to a thing held up.
        const own=seen?.text?seen:null;
        const response=own||(history.some(row=>row.from==='pal'&&row.text?.includes(ctx.object.label))?null:lookAt(id,text,String(ctx.object.label||'')));
        if(response?.text)return {text:response.text,gesture:response.gesture,memoryId:m?.id,grounded:true};
      }
    }
    const scope='field/'+id,options={kind:'text',text,history,turn:history.length+1,bond:window.KkulDMStore?.thread(id).bond||0,channel:'field',place:ctx.place};
    const fallback=known||window.KkulDMVoice.reply(id,options);
    if(d?.canSend(scope)&&d.eligible(text,fallback,scope)){
      // the talk held here also carries lines the model's room memory leaves out (a hospital word), so the wish to be heard and the strain come from it
      const response=await d.generate(scope,id,text,{bond:options.bond,listen:distress.test(text),strain:!!d.strain?.(text,history),noAdvice:!!d.wantsNoAdvice?.(text,history),visit:ctx.visit});
      if(response?.cancelled)return null;
      // a model reply is cleaned the way a written one is: her banned words never reach the player, whoever wrote the line
      if(response?.lines?.length){const joined=response.lines.join(' ');return {text:id==='miyu'?(window.KkulTurn?.tone?.(id,joined)??joined):joined,model:true,route:response.provider};}
    }
    const seen=noticeMark(id,text);if(seen)return seen;
    // A correction the rule engine only nodded at is said back ("아, 작업실이구나.").
    const nod=/^(?:응+|으응|그러게|접수|어어+|엉|음|아|그렇구나)[.!~… ]*$/u.test(String(fallback?.text||'').trim()),echo=nod&&d?.fixEcho?.(text);
    if(echo)return {...fallback,text:echo};
    return turns&&!distress.test(text)?turns.enrich(id,text,history,fallback,{channel:'field'}):fallback;
  }
  // "금 간 거울": the lines that move Miyu's small story on. Only these few, and only at their step.
  function storyTurn(id,text){
    const M=window.KkulMirror;if(!M||!['miyu','podo'].includes(id))return null;
    const s=M.state(),t=String(text||'');
    if(id==='miyu'&&s.step===1&&/거울|(?:^|[^가-힣])금이?\s*(?:간|갔)/.test(t)){M.set({step:2});
      return {text:'봤구나. 여기 올 때 저녁 배에서 부딪혔어. 테두리 넝쿨무늬도 한 조각 떨어져 나갔고. 그 무늬, 어디서 본 것 같은데. 오래된 건 포도가 잘 알아.',grounded:true,emotion:'sad'};}
    if(id==='podo'&&s.step===2&&/거울|무늬|테두리|넝쿨|미유/.test(t)){M.set({step:3});
      return {text:'넝쿨무늬 테두리라면 물가 그림책 맨 뒷장에 있어. 버드나무 책방에서 한번 펼쳐 봐.',grounded:true};}
    const missing=()=>({text:'지금 그 조각 좀 볼 수 있어? 무늬가 보여야 맞춰 볼 텐데.',grounded:true});
    if(id==='miyu'&&s.step===5&&/조각|테두리|거울|무늬/.test(t)){
      const piece=window.KkulVillage?.mirrorPiece?.();
      if(!piece)return missing();
      M.set({step:6});
      if(piece==='remembered')return {text:'조각은 이미 다른 집에 갔지? 무늬는 기억나. 똑같이 깎아 볼까, 그대로 둘까?',grounded:true};
      return {text:'…이거, 맞아. 그 조각이야. 금 간 데를 이걸로 메울까, 아니면 그대로 둘까? 네가 골라 줘.',grounded:true,emotion:'surprised'};}
    if(id==='miyu'&&s.step===6){
      const keep=/그대로|두자|놔둬|놔두|냅둬|안\s*메/.test(t);
      if(keep||/메우|메워|메꾸|메꿔|붙이|붙여|고치|고쳐|끼우|끼워|맞춰|맞추|깎아/.test(t)){
        const piece=window.KkulVillage?.mirrorPiece?.(true);
        if(!piece)return missing();
        M.set({step:7,choice:keep?'keep':'mend'});
        if(piece!=='piece')return {text:keep?'그래, 금도 이 거울이 여기까지 온 길이니까.': '그 무늬대로 새로 깎아 볼게. 이참에 잎도 한 장 더 새겨야지.',grounded:true,emotion:keep?'shy':'happy'};
        return {text:keep?'그래, 그대로 둘게. 금도 이 거울이 여기까지 온 길이니까. 조각은 리본 상자에 넣어 둘게.':'알았어. 맞춰 보니까 꼭 들어가네. 이제 거울 볼 때마다 오늘이 생각나겠다.',grounded:true,emotion:keep?'shy':'happy'};
      }
      // anything else is answered as usual; only a word about the mirror brings the question back
      if(/거울|조각|테두리/.test(t))return {text:'메울까, 그대로 둘까. 하나만 골라 줘. 어느 쪽이어도 괜찮아.',grounded:true};
    }
    return null;
  }
  async function field(id,text,ctx={}){
    const scope='field/'+id,d=window.KkulDialogue;
    const ticket=d?.startTurn?.(scope,id,text);
    const history=ctx.history||[];
    // The opening is a visible public line of this encounter. Later facts from a
    // private keepsake or a policy reply never enter the provider's volatile room.
    if(history.length&&!history.some(m=>m.from==='me'))d?.openEncounter?.(scope,id,history);
    let answer=await fieldAnswer(id,text,ctx);
    // the last pass: a sad turn takes no cheer, a bare nod asks for the next piece
    if(answer?.text&&!answer.policy&&!answer.safety)answer=window.KkulEveryday?.settle?.(id,text,history,answer)||answer;
    // a "what" question about its own craft that would only get the same doing line again is answered from the craft table
    if(answer?.text&&!answer.policy&&!answer.safety&&!answer.memoryId&&!answer.references?.length){
      const again=window.KkulEveryday?.craft?.(id,text,history,{repeat:answer.text});
      if(again?.text)answer={...answer,...again};
    }
    // "금 간 거울": a story line takes the place of the usual answer only when that answer is not a safety or policy reply.
    const told=answer?.safety||answer?.policy?null:storyTurn(id,text);
    if(told)answer={...told,story:true};
    if(answer?.text&&!answer.policy&&!answer.story)answer=d?.foodReview?.(text,history,answer.text,ctx.visit,!answer.model)||answer;
    if(answer?.text&&!answer.policy&&!answer.memoryId&&!answer.references?.length&&!answer.recalledMark&&!answer.closing)
      d?.observe(scope,id,text,[{from:'pal',text:answer.text}]);
    // The world records an event when the interaction succeeds. An offer can still be
    // ignored, declined or cancelled, so it never becomes a shared memory at this point.
    d?.finishTurn?.(ticket,answer);
    if(id==='miyu'&&answer?.text&&!answer.emotion){const mood=miyuMood(text,answer);if(mood)answer={...answer,emotion:mood};}
    return answer;
  }
  // Which of Miyu's drawn faces goes with what was just said; the scene shows it on her for a few seconds.
  function miyuMood(input,answer){
    const said=String(answer.text||''),heard=String(input||'');
    if(answer.safety||answer.policy)return 'sad';
    if(/힘들|속상|슬프|슬퍼|우울|외로|무서|불안|망쳤|울었|울고|아파|지쳤/.test(heard))return 'sad';
    if(/^…/.test(said))return 'shy';
    if(/^(?:어|뭐|진짜|정말)\?|[?!]{2}/.test(said))return 'surprised';
    if(teaseOff.test(heard))return 'sulky';
    if(teaseCute.test(heard)||/ㅋㅋ|하하|헤헤/.test(heard))return 'happy';
    return '';
  }
  window.KkulNeighborTalk=Object.freeze({field,dm,opening,itemReply:keptReply});
})();
