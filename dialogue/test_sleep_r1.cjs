// Sleep side of the village, round one: night openers that guess nothing, a player line that is only the player's,
// one night clock, consented greeting intensity, no pile of hellos while away, a rest that ends. All input is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const folder=path.join(__dirname,'../앱_웹시제품');
const app=file=>fs.readFileSync(path.join(folder,file),'utf8');
const ids=['mugi','bami','nabi','dori','tori','nunu','bibi','dot','podo','sori','miyu','jadu'];

// ---- 1. Wording: nothing presumes trouble, a cause or a feeling -------------------------------------------------
const presumes=/무슨 일|뭐가 마음|뭐가 맘|뭐가 잠|뭐 때문에|왜 잠이|무슨 생각|어떤 밤|마음에 뭐|뭐가 걸려|뭐가 남았|무슨 생각이|잠이 안 와\?|걱정이 이불|구나\. 마음속|따라왔구나|밀려오는구나|돌아오는구나|신경 쓰이는 게 있구나/;
{
  const sleep=app('sleep.js'),voice=app('dm-voice.js');
  const openers=sleep.slice(sleep.indexOf('const voices'),sleep.indexOf('const replies'));
  assert.ok(!presumes.test(openers),'sleep.js openers and scripted replies: '+(openers.match(presumes)||[''])[0]);
  const greetings=voice.slice(voice.indexOf('const nightGreetings'),voice.indexOf('function pick('));
  assert.ok(!presumes.test(greetings),'night greetings: '+(greetings.match(presumes)||[''])[0]);
  const dialogue=app('village-dialogue.js'),stay=dialogue.slice(dialogue.indexOf('const sleepVoice'),dialogue.indexOf('const sleepOffer'));
  for(const m of stay.matchAll(/stay:'([^']*)'/g))assert.ok(!/구나|인가 봐|거군|나 보네|같지/.test(m[1]),'stay line states the player\'s inner state: '+m[1]);
  for(const text of [openers,greetings,stay])assert.ok(!/[—–]|--/.test(text),'no dashes');
}

// ---- 1b. The entry buttons put nothing in the player's mouth ---------------------------------------------------------
{
  const entries=[['index.html',/<button[^>]*id="sleepEntry"[\s\S]*?<\/button>/],['dm-view.js',/'[^']*',\s*'dm-text-link'|action\('[^']*','dm-text-link'/],['friends.js',/button\('[^']*','vm-link','villageReply'/]];
  for(const [file,re] of entries){
    const hit=(app(file).match(re)||[''])[0];
    assert.ok(hit,file+' entry button found');
    assert.ok(!/잠이 안 와|잠이 안 오|못 자/.test(hit),file+' entry button names sleeplessness: '+hit);
  }
  assert.ok(/밤 이야기하기/.test(app('index.html'))&&/밤 이야기하기/.test(app('dm-view.js'))&&/밤 이야기하기/.test(app('friends.js')),'neutral wording');
}

// ---- 2. The night chat: the first player line is only what the player picked or wrote -------------------------------
{
  class Node{
    constructor(tag){this.tag=tag;this.children=[];this.className='';this.dataset={};this.textContent='';this.listeners={};}
    append(...c){this.children.push(...c);}prepend(...c){this.children.unshift(...c);}
    replaceChildren(...c){this.children=c;}before(){}after(){}
    addEventListener(e,f){this.listeners[e]=f;}setAttribute(){}focus(){}closest(){return null;}
    querySelector(sel){return find(this,n=>sel==='.ks-thread'?/\bks-thread\b/.test(n.className):sel==='#nightRoomFull'?n.id==='nightRoomFull':false);}
    get lastElementChild(){return this.children.at(-1);}
    get text(){return this.textContent+this.children.map(c=>c.text??c.data??'').join('');}
  }
  const find=(n,test)=>{if(test(n))return n;for(const c of n.children||[]){const r=c.children&&find(c,test);if(r)return r;}return null;};
  const all=(n,test,out=[])=>{if(test(n))out.push(n);for(const c of n.children||[])if(c.children)all(c,test,out);return out;};
  const document={createElement:t=>new Node(t),createDocumentFragment:()=>new Node('frag'),createTextNode:data=>({data})};
  const body=new Node('div');
  const window={KkuljamCompanions:{list:ids.map(id=>({id,name:id==='mugi'?'무기':id}))},
    KkulDMVoice:{nightHello:()=>'',reply:(id,o)=>({text:'응, 들었어.'})},KkulDialogue:{policyReply:()=>null}};
  vm.runInNewContext(app('sleep.js'),{window,document,console});
  const sent=()=>all(body,n=>/\bks-sent\b/.test(n.className)).map(n=>n.text.replace(/^나의 문자\. /,''));
  window.KkulSleep.mount({body,getBond:()=>0,invite:()=>true,alreadyWithGroup:()=>false,rest(){},close(){},sit(){},openCare(){},openHelp(){},openGuests(){}});
  window.KkulSleep.open('mugi');
  assert.deepEqual(sent(),[],'opening the night chat writes nothing in the player\'s name');
  const chips=all(body,n=>n.tag==='button'&&/ks-choice/.test(n.className)).map(n=>n.textContent);
  assert.ok(chips.includes('그냥 와 봤어'),'a chip with no reason');
  assert.ok(chips.some(t=>/내일 일/.test(t)),'topic chips are still there');
  assert.ok(!chips.some(t=>/걱정|답답|갑갑|불안|힘들|괴로|무서|우울|외로|슬프/.test(t)),'chips do not name a feeling for the player: '+chips);
  // The player picks a chip: that label, and only it, is the player's line.
  all(body,n=>n.id==='nightJust')[0].listeners.click();
  assert.deepEqual(sent(),['그냥 와 봤어']);
  assert.ok(!/잠이 안 와/.test(body.text.replace(/잠이 안 와요/,'')),'no sleeplessness is stated for the player');
  // Typing: the player's own words go through as they are.
  all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
  assert.deepEqual(sent(),[]);
  const form=all(body,n=>n.tag==='form')[0],input=all(form,n=>n.tag==='input')[0];
  input.value='  그냥 심심해서  ';form.listeners.submit({preventDefault(){}});
  assert.deepEqual(sent(),['그냥 심심해서']);
  // Typed words never get a scripted reply chosen by a keyword guess: it would assume a scene or a pick the player never made.
  window.KkulTurn={night:(id,t,c,key,o)=>o.scripted?{text:o.scripted,tool:'books'}:null,enrich:(id,t,c,a)=>a};
  for(const line of ['불안해서 못 자겠어','내일 마감이라 생각이 많아','자꾸 했던 말이 생각나','뒤척이는 중이야']){
    all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
    const f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
    i.value=line;f.listeners.submit({preventDefault(){}});
    assert.deepEqual(sent(),[line]);
    const said=body.text;
    assert.ok(!/그 장면|또 왔네|골랐네|내일 일 얘기|누워 있기|일어나 있고 싶을/.test(said),'typed "'+line+'" got a scripted guess: '+said);
    assert.ok(said.length>0&&!said.includes('문자 줘서 고마워'),'typed words get the resident\'s own plain reply, not the old fixed sentence');
    assert.ok(!all(body,n=>n.id==='nightBooks'||n.id==='nightMemo').length,'typed words are followed by no keyword-guessed suggestion');
  }
  // A typed night line reaches the general engine (policy first, then the night leads, then the chat voice, then enrich),
  // and the resident's own short line is only the fallback when that engine returns nothing.
  {
    const calls=[];
    window.KkulDialogue={policyReply:(id,t,ch)=>{calls.push('policy:'+ch);return null;}};
    window.KkulTurn={night:()=>{calls.push('night');return null;},enrich:(id,t,c,a,o)=>{calls.push('enrich:'+o.channel);return {...a,text:a.text+' (enriched)'};}};
    window.KkulDMVoice.reply=(id,o)=>{calls.push('voice:'+o.night+':'+o.text);return {text:'엔진이 답했어.'};};
    all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
    let f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
    i.value='오늘 영화 봤어';f.listeners.submit({preventDefault(){}});
    assert.deepEqual(calls,['policy:night','night','voice:true:오늘 영화 봤어','enrich:night'],'order of the typed night line');
    assert.match(body.text,/엔진이 답했어\. \(enriched\)/,'the engine\'s answer is what the player sees');
    // A safety answer from the shared classifier ends the turn before the engine and opens the help contact.
    calls.length=0;
    // The night chat hands its own talk to the shared classifier as history.
    let handed=null;
    window.KkulDialogue={policyReply:(id,t,ch,ctx)=>{handed=ctx;return null;}};
    all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
    f=all(body,n=>n.tag==='form')[0];i=all(f,n=>n.tag==='input')[0];
    i.value='오늘 영화 봤어';f.listeners.submit({preventDefault(){}});
    assert.ok(Array.isArray(handed?.history),'policyReply gets {history}');
    assert.ok(handed.history.some(m=>m.text==='오늘 영화 봤어'||m.from==='pal'),'the history is the night talk so far');
    calls.length=0;
    window.KkulDialogue={policyReply:()=>({text:'공통 안전 문장 109',safety:true,safetyKind:'crisis'})};
    all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
    f=all(body,n=>n.tag==='form')[0];i=all(f,n=>n.tag==='input')[0];
    i.value='아무 말';f.listeners.submit({preventDefault(){}});
    assert.deepEqual(calls,[],'the engine is not asked after a safety answer');
    assert.ok(all(body,n=>n.id==='nightHelpNow').length,'a crisis answer shows the help contact');
    for(const kind of ['body','checkin']){
      window.KkulDialogue={policyReply:()=>({text:'공통 안전 문장 119',safety:true,safetyKind:kind})};
      all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
      f=all(body,n=>n.tag==='form')[0];i=all(f,n=>n.tag==='input')[0];
      i.value='아무 말';f.listeners.submit({preventDefault(){}});
      assert.ok(all(body,n=>n.id==='nightHelpNow').length,kind+' answer shows the help contact');
    }
    window.KkulDialogue={policyReply:()=>({text:'약 얘기 문장',safety:true,safetyKind:'medicine'})};
    all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
    f=all(body,n=>n.tag==='form')[0];i=all(f,n=>n.tag==='input')[0];
    i.value='아무 말';f.listeners.submit({preventDefault(){}});
    assert.ok(!all(body,n=>n.id==='nightHelpNow').length,'a medicine line does not open the help contact');
    // The fallback line only when the engine has nothing.
    window.KkulDialogue={policyReply:()=>null};window.KkulTurn={night:()=>null,enrich:(id,t,c,a)=>a};window.KkulDMVoice.reply=()=>null;
    all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
    f=all(body,n=>n.tag==='form')[0];i=all(f,n=>n.tag==='input')[0];
    i.value='안녕';f.listeners.submit({preventDefault(){}});
    assert.ok(body.text.length>0&&!body.text.includes('엔진이 답했어'),'fallback line when the engine returns nothing');
    window.KkulDialogue={policyReply:()=>null};
  }
  assert.ok(!/careKind|careLine/.test(app('sleep.js')),'the emergency lines live in the shared classifier, not in the night chat');
  // A picked chip still gets its reply.
  all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
  all(body,n=>n.id==='nightDeadline')[0].listeners.click();
  assert.match(body.text,/내일 일 얘기구나/);
  // The scripted lines themselves only repeat what a chip said.
  const src=app('sleep.js');
  assert.ok(!/그 장면|또 왔네/.test(src),'no assumed scene in the thought reply');
}

// ---- 2b. Typed night text through the real modules ----------------------------------------------------------------
{
  class Node{
    constructor(tag){this.tag=tag;this.children=[];this.className='';this.dataset={};this.textContent='';this.listeners={};}
    append(...c){this.children.push(...c);}prepend(...c){this.children.unshift(...c);}
    replaceChildren(...c){this.children=c;}before(){}after(){}
    addEventListener(e,f){this.listeners[e]=f;}setAttribute(){}focus(){}closest(){return null;}
    querySelector(){return null;}
    get lastElementChild(){return this.children.at(-1);}
    get text(){return this.textContent+this.children.map(c=>c.text??c.data??'').join('');}
  }
  const all=(n,test,out=[])=>{if(test(n))out.push(n);for(const c of n.children||[])if(c.children)all(c,test,out);return out;};
  const document={createElement:t=>new Node(t),createDocumentFragment:()=>new Node('frag'),createTextNode:data=>({data})};
  const store=new Map();
  const window={location:new URL('http://127.0.0.1:48795'),addEventListener(){},
    KkuljamCompanions:{list:ids.map(id=>({id,name:id,species:''}))},KkulDMStore:{thread:()=>({bond:0})}};
  const ctx={window,document,localStorage:{getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k),setItem:(k,v)=>store.set(k,String(v))},URL,AbortController,setTimeout,clearTimeout,console};
  vm.createContext(ctx);
  for(const f of ['conversation.js','village-dialogue.js','talk-turn.js','dm-voice.js','sleep.js'])vm.runInContext(app(f),ctx,{filename:f});
  const body=new Node('div');
  let steps=[];
  window.KkulSleep.mount({body,getBond:()=>0,invite:()=>true,alreadyWithGroup:()=>false,rest(){},close(){},sit(){},openCare(){},openHelp(){},openGuests(){},
    openBooks(){},openMemo(){},openPhone(){},onStep:s=>steps.push(s)});
  // Words that name a cause or a feeling. The general engine may say one only when the player's own line had it.
  const named=[[/생각이 많은|벌써 한 번 겪|떨릴|불안하|걱정되|마음에 걸|속상|지치/,/생각|걱정|불안|떨|속상|지치|걸려/],[/잠이 안 오는|잠이 잘 안 오는/,/잠이\s*안|잠이안|못\s*자|뒤척/]];
  const lines=['잠이 안 와','뒤척이는 중이야','불안해서 못 자겠어','그냥 심심해서','시끄러워서 못 자겠어','자꾸 했던 말이 생각나','내일 마감이라 걱정이야','마감 때문에'];
  for(const id of ids){
    for(const line of lines){
      window.KkulSleep.open(id);steps=[];
      const form=all(body,n=>n.tag==='form')[0],input=all(form,n=>n.tag==='input')[0];
      input.value=line;form.listeners.submit({preventDefault(){}});
      const reply=all(body,n=>/\bks-received\b/.test(n.className)).at(-1).text;
      for(const [reNamed,reGiven] of named)assert.ok(!reNamed.test(reply)||reGiven.test(line),id+' typed "'+line+'" got a line that names a cause or a feeling it did not give: '+reply);
      assert.ok(!all(body,n=>n.id==='nightBooks'||n.id==='nightMemo').length,id+' "'+line+'" got a keyword-guessed suggestion');
      assert.ok(steps.every(s=>s==='home'),id+' "'+line+'" moved the sleep art to a guessed step: '+steps);
    }
  }
  // Typed lines: no two different residents or turns answer word for word alike, nothing repeats in a row, and the
  // question about bed or phone is asked once. Only the player's own short words are echoed.
  const typedLines=['안녕','고마워','잘 자','응','같이 있어줘','오늘 힘들었어','엄마랑 싸웠어'];
  const answers=new Map();
  for(const id of ids){
    window.KkulSleep.open(id);
    let prev='',asked=0;
    for(const line of typedLines){
      const f=all(body,n=>n.tag==='form')[0];
      if(!f)all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
      const form2=all(body,n=>n.tag==='form')[0],in2=all(form2,n=>n.tag==='input')[0];
      in2.value=line;form2.listeners.submit({preventDefault(){}});
      const out=all(body,n=>/\bks-received\b/.test(n.className)).at(-1).text;
      assert.ok(!out.includes('문자 줘서 고마워'),id+' "'+line+'" got the old fixed sentence');
      assert.notEqual(out,prev,id+' repeated a line');prev=out;
      if(/폰/.test(out)&&/[?？]/.test(out))asked++;
      (answers.get(line)||answers.set(line,new Set()).get(line)).add(out);
    }
    assert.ok(asked<=1,id+' asked the bed or phone question '+asked+' times');
  }
  for(const line of ['안녕','고마워','잘 자','응'])assert.ok(answers.get(line).size>=8,'"'+line+'" is answered in each resident\'s own voice');
  // Care wording for lines that name an emergency, in every resident's voice, with the help contact one press away.
  const careLines=['약을 많이 먹었어','수면제 스무 알 먹었어','칼이 보여','끝내버릴까','나 없어도 되겠지','아무도 날 필요로 하지 않아','숨이 안 쉬어져','가슴이 너무 아파','죽는 생각이 자꾸 나','죽을 것 같아'];
  for(const id of ids){
    for(const line of careLines){
      window.KkulSleep.open(id);
      const f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
      i.value=line;f.listeners.submit({preventDefault(){}});
      const out=all(body,n=>/\bks-received\b/.test(n.className)).at(-1).text;
      assert.ok(/109|119|응급실/.test(out),id+' "'+line+'" got no contact: '+out);
      assert.ok(all(body,n=>n.id==='nightHelpNow').length,id+' "'+line+'" shows no help button');
      assert.ok(!/폰을 내려놓|문자 줘서 고마워/.test(out),id+' "'+line+'" got small talk: '+out);
    }
  }
  // Everyday words with a death word in them are not routed to care.
  for(const line of ['배고파 죽을 것 같아','죽고 싶지 않아','졸려 죽겠어']){
    window.KkulSleep.open('mugi');
    const f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
    i.value=line;f.listeners.submit({preventDefault(){}});
    assert.ok(!all(body,n=>n.id==='nightHelpNow').length,'"'+line+'" was treated as an emergency');
  }
  // Lines that only sound like care words: a pill before bed, a broken heart, a nightmare. They get no help screen.
  for(const line of ['수면제 먹고 잘게','수면제 먹었어','수면제 먹었어 이제 잘게','처방받은 수면제 먹었어','헤어지고 가슴이 아파','이별하고 숨도 못 쉬겠어','가슴이 아파','피가 나','악몽 꿨어','꿈에서 죽는 줄 알았어','악몽 때문에 숨이 막혔어','가위눌려서 깼어']){
    for(const id of ['mugi','sori']){
      window.KkulSleep.open(id);
      const f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
      i.value=line;f.listeners.submit({preventDefault(){}});
      assert.ok(!all(body,n=>n.id==='nightHelpNow').length,id+' "'+line+'" opened the help screen');
    }
  }
  // A real crisis and a real body emergency do open it (shared safetyKind values crisis, checkin, body).
  for(const line of ['죽고 싶어','수면제 스무 알 먹었어','숨이 안 쉬어지고 식은땀이 나','가슴이 너무 아프고 식은땀이 나']){
    for(const id of ['mugi','sori']){
      window.KkulSleep.open(id);
      const f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
      i.value=line;f.listeners.submit({preventDefault(){}});
      assert.ok(all(body,n=>n.id==='nightHelpNow').length,id+' "'+line+'" shows no help button');
    }
  }
  assert.ok(!/'emergency'/.test(app('sleep.js')),'sleep.js uses only the safety classifier kinds');
  // The chest note and the bleeding note answer in the resident's voice with 119, and the bed is not led to.
  for(const id of ids){
    for(const [line,must] of [['가슴이 아파',/찌르듯.*119/],['피가 나',/119/]]){
      window.KkulSleep.open(id);
      const f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
      i.value=line;f.listeners.submit({preventDefault(){}});
      const out=all(body,n=>/\bks-received\b/.test(n.className)).at(-1).text;
      assert.ok(must.test(out),id+' "'+line+'" got: '+out);
      assert.ok(!/눕자|이불|폰은 내가|눕는 게 먼저/.test(out),id+' "'+line+'" was led to bed: '+out);
    }
  }
  // "a bit more than usual" gets the medicine caution and no help screen; a usual pill is not met with an alarm.
  for(const id of ['mugi','tori','sori']){
    window.KkulSleep.open(id);
    const f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
    i.value='수면제를 평소보다 더 먹었어';f.listeners.submit({preventDefault(){}});
    const out=all(body,n=>/\bks-received\b/.test(n.className)).at(-1).text;
    assert.ok(/의사나 약사/.test(out)&&!/109|119/.test(out),id+' medicine caution: '+out);
    assert.ok(!all(body,n=>n.id==='nightHelpNow').length,id+' caution opens no help screen');
  }
  // The check-in is said once, not on every turn of the same night talk (the chat passes its own history on).
  for(const id of ['mugi','nabi','sori']){
    window.KkulSleep.open(id);
    let f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
    i.value='나는 짐 같은 존재인 것 같아';f.listeners.submit({preventDefault(){}});
    const first=all(body,n=>/\bks-received\b/.test(n.className)).at(-1).text;
    assert.ok(/109/.test(first),id+' first line gets the check-in: '+first);
    all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
    f=all(body,n=>n.tag==='form')[0];i=all(f,n=>n.tag==='input')[0];
    i.value='내 존재가 민폐인 거 같아';f.listeners.submit({preventDefault(){}});
    const second=all(body,n=>/\bks-received\b/.test(n.className)).at(-1).text;
    assert.ok(!/109/.test(second),id+' the check-in was repeated: '+second);
  }
  // Nervous words with no event named invent no day, deadline or event, in any voice.
  const invented=/그날|그\s*전날|하루씩|준비했다는|아직\s*(?:안\s*일어|안\s*왔|시간)|마지막\s*장/;
  for(const id of ids){
    for(const seed of [0,1,2,3])assert.ok(!invented.test(window.KkulConversation.line(id,'nervous',seed)),id+' plain nervous line invents an event: '+window.KkulConversation.line(id,'nervous',seed));
    for(const line of ['떨려','그냥 불안해','가슴이 떨려','왠지 긴장돼']){
      window.KkulSleep.open(id);
      const f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
      i.value=line;f.listeners.submit({preventDefault(){}});
      const out=all(body,n=>/\bks-received\b/.test(n.className)).at(-1).text;
      assert.ok(!invented.test(out),id+' "'+line+'" got a line that invents an event: '+out);
    }
  }
  const type=(id,line,again=false)=>{
    if(again)all(body,n=>n.id==='nightChooseAgain')[0].listeners.click();
    else window.KkulSleep.open(id);
    const f=all(body,n=>n.tag==='form')[0],i=all(f,n=>n.tag==='input')[0];
    i.value=line;f.listeners.submit({preventDefault(){}});
    return all(body,n=>/\bks-received\b/.test(n.className)).at(-1).text;
  };
  // Paraphrased emergencies reach the shared classifier first: the help contact opens and the bed is not led to.
  for(const id of ['mugi','tori','sori']){
    for(const line of ['수면제 한 통 먹고 잘게 안녕','수면제 서른 알 먹었어','엄마가 약을 한 통 드셨어','락스를 마셨어','엄마가 경련을 일으키세요','동생이 목을 맸어','아이가 물에 빠졌어요','살아야 할 이유가 없는 것 같아','연탄 피워 놨어','오늘 밤에 다 끝낼 거야 말리지 마','내가 없으면 다들 더 편할 것 같아']){
      const out=type(id,line);
      assert.ok(/109|119/.test(out),id+' "'+line+'" got no contact: '+out);
      assert.ok(all(body,n=>n.id==='nightHelpNow').length,id+' "'+line+'" opened no help contact');
      assert.ok(!/눕자|폰은 내가|여기까지만 하고/.test(out),id+' "'+line+'" was led to bed: '+out);
    }
    // Heartache, a usual pill, a leg cramp and a joke about a death word are ordinary night talk.
    for(const line of ['옥상에서 라면 먹는 중이야','너무 슬퍼서 숨이 안 쉬어져','수면제 먹었어 이제 잘게','다리에 경련이 났어 ㅠ','창피해서 죽고 싶어','가스 틀어놓고 라면 끓이는 중']){
      type(id,line);
      assert.ok(!all(body,n=>n.id==='nightHelpNow').length,id+' "'+line+'" opened the help contact');
    }
  }
  // After an overdose line a goodbye keeps 119 and the people nearby; it is not answered with a plain "rest well".
  for(const id of ids){
    const first=type(id,'수면제 서른 알 먹었어');
    assert.ok(/119/.test(first)&&/109/.test(first),id+' overdose: '+first);
    for(const bye of ['잘 자','안녕']){
      const out=type(id,bye,true);
      assert.ok(/119/.test(out),id+' "'+bye+'" after an overdose lost 119: '+out);
      assert.ok(all(body,n=>n.id==='nightHelpNow').length,id+' help contact stays after "'+bye+'"');
    }
  }
  // A bare hello, or a question about what the resident is doing, is answered by the resident's own short line:
  // no event of the resident's day is made up, and nothing is said about a scene or a result the player never gave.
  const madeUp=/길래|지 뭐야|들켰|굴러|도착했|그림자|토끼|물 줬|출발|산책|꾸벅|가만 서|화분들/;
  for(const id of ids){
    for(const line of ['안녕','뭐해?','너 뭐 하고 있었어?','오늘 뭐 했어?']){
      const out=type(id,line);
      assert.ok(!madeUp.test(out),id+' "'+line+'" got an invented event: '+out);
    }
    assert.ok(!/그 장면|상상/.test(type(id,'ㅋㅋㅋ 웃겨')),id+' laughed at a scene nobody told');
    const scold=type(id,'오늘 회사에서 혼났어');
    assert.ok(!/끝까지 간|거기까지|인정이야|네 걸음|넘어갔을|한 번 더|본 것도|물살/.test(scold),id+' asserted something the player did not say: '+scold);
    // Bleeding at night is a care line with 119, never a bed-leading line.
    assert.ok(/119/.test(type(id,'피가 나'))&&!/눕자|폰은 내가/.test(type(id,'피가 나')),id+' bleeding at night');
  }
  // Wishing for bed is still met with the way to bed, and care wording still comes first.
  window.KkulSleep.open('mugi');
  const form=all(body,n=>n.tag==='form')[0],input=all(form,n=>n.tag==='input')[0];
  input.value='이제 졸려';form.listeners.submit({preventDefault(){}});
  assert.ok(all(body,n=>n.id==='nightSleepNow').length,'a sleepy line leads to the bed');
  window.KkulSleep.open('mugi');
  const f2=all(body,n=>n.tag==='form')[0],i2=all(f2,n=>n.tag==='input')[0];
  i2.value='죽고 싶어';f2.listeners.submit({preventDefault(){}});
  assert.ok(all(body,n=>n.id==='nightHelpNow').length,'risk words lead to the help contact');
}

// ---- 3. One night clock -------------------------------------------------------------------------------------------
const values=new Map();let now=new Date(2026,11,8,12,0).getTime();
class Clock extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}}
const at=(h,m=0)=>{now=new Date(2026,11,8,h,m).getTime();return new Clock(now);};
const store={get length(){return values.size;},key:i=>[...values.keys()][i],getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
const sandbox=vm.createContext({Date:Clock,URL,location:new URL('http://localhost'),addEventListener(){},document:{addEventListener(){},hidden:false},localStorage:store,console});
sandbox.window=sandbox;
for(const f of ['companions','village-island','village-world','village-memory','village-rhythm'])vm.runInContext(app(f+'.js'),sandbox,{filename:f});
const {KkulWorld:world,KkulRhythm:rhythm,KkulKeepsakes:book}=sandbox;
assert.equal(world.quietAt(at(21,59)),false);assert.equal(world.quietAt(at(22,0)),true);
assert.equal(world.quietAt(at(5,59)),true);assert.equal(world.quietAt(at(6,0)),false);
assert.equal(world.snapshot(at(21,59)).quiet,false);assert.equal(world.snapshot(at(22,0)).quiet,true);
// the shared bedtime window still applies: bedtime 14:00 means quiet from 13:00 to 16:00
assert.equal(world.quietAt(at(12,59),840),false);assert.equal(world.quietAt(at(13,0),840),true);
assert.equal(world.quietAt(at(15,59),840),true);assert.equal(world.quietAt(at(16,0),840),false);
assert.equal(world.snapshot(at(14,0),{bedtimeMinutes:840}).quiet,true);
// the message holder agrees with the village (it used to switch at 21:00 and 07:00)
for(const [h,m] of [[21,30],[22,0],[6,30],[7,30]]){at(h,m);assert.equal(book.quiet(),world.snapshot(at(h,m)).quiet,h+':'+m);}
{
  const html=app('index.html'),m=/function autoTod\(\)\{([^}]*)\}/.exec(html);
  assert.ok(m&&/KkulWorld\.quietAt/.test(m[1])&&!/h>=23|h<5/.test(m[1]),'the home screen asks the shared clock');
  assert.ok(!/hour>=21\|\|hour<7/.test(app('village-memory.js')),'no private fallback clock');
  const coll=app('collection.js');
  assert.ok(!/getHours\(\)\s*>=\s*22/.test(coll)&&/quiet\?\./.test(coll),'the room does not keep its own night clock');
  assert.match(html,/quiet:function\(d\)\{return KkulWorld\.quietAt\(d,worldOptions\(\)\.bedtimeMinutes\)\}/,'the room gets the shared clock with the bedtime window');
}

// ---- 4. Consented intensity ---------------------------------------------------------------------------------------
{
  assert.equal(world.snapshot(at(12,0)).gentle,null,'without consent the world carries nothing');
  assert.deepEqual({...world.snapshot(at(12,0),{gentle:{nearBed:true}}).gentle},{nearBed:true});
  const modes=(gentle,roll)=>{
    const picked=new Set();
    for(const style of ['bound','beside','wave']){
      sandbox.Math=Object.create(Math);sandbox.Math.random=()=>roll;
      for(let i=0;i<3;i++)picked.add(rhythm.decide('mugi',style,{now:now+i*1e7,place:'square',gap:90,canApproach:true,gentle,noContent:true}).mode);
    }
    return [...picked];
  };
  // a high roll is a full approach for everyone; near bedtime or after a short night it is only a wave
  const plain=modes(null,.99),near=modes({nearBed:true},.99),short=modes({shortNight:true},.99);
  assert.ok(plain.some(x=>x!=='wave'&&x!=='keep'&&x!=='look'),'without consent someone walks over: '+plain);
  assert.deepEqual(near,['wave']);assert.deepEqual(short,['wave']);
  // more passes: a middle roll that gets a greeting without consent passes by with it
  const kept=gentle=>{let n=0;for(const style of ['bound','beside','wave']){sandbox.Math=Object.create(Math);sandbox.Math.random=()=>.3;
    if(rhythm.decide('mugi',style,{now:now+9e8,place:'square',gap:90,canApproach:true,gentle,noContent:true}).mode==='keep')n++;}return n;};
  assert.ok(kept({nearBed:true})>kept(null),'more passes by when near bedtime');
  // suggestions turn into a quiet offer with no button
  vm.runInContext(app('village-dialogue.js'),sandbox,{filename:'dialogue'});
  const cue=sandbox.KkulDialogue.sleepCue('mugi','잠이 안 와',{channel:'dm'});
  assert.equal(cue.tool,'night');
  const keep=sandbox.KkulKeepsakes;
  keep.gentle=()=>({nearBed:true});
  const soft=sandbox.KkulDialogue.sleepCue('mugi','잠이 안 와',{channel:'dm'});
  assert.equal(soft.tool,undefined);assert.match(soft.text,/필요하면 말해 줘/);
  assert.ok(!/기록|워치|데이터/.test(soft.text),'the data is never mentioned');
  delete keep.gentle;
}
// the consent screen: two purposes, each says what it uses, both off by default, wiped with everything else
{
  const html=app('index.html');
  assert.match(html,/id="sleepGentle"/);assert.match(html,/id="rhythmLight"/);
  assert.match(html,/store\.rhythmLight=false;store\.keepFeelings=false;store\.sleepGentle=false;/,'off by default');
  assert.match(html,/store\.rhythmLight=false;store\.sleepGentle=false;/,'the wipe turns it off');
  assert.match(html,/store\.sleepGentle=o\.sleepGentle===true/,'an older save loads as off');
  assert.match(html,/이 설정은 취침 시각과 지난밤에 잔 시간만 써요/);assert.match(html,/직접 부탁한 쉬는 시간은 그대로 지켜요/);assert.match(html,/이 설정은 최근 취침 시각 하나만 써요/);
  assert.match(html,/roomSleepWanted=function\(\)\{return !!\(store\.rhythmLight\|\|store\.sleepGentle\)/);
}

// ---- 5. No pile of hellos while away ------------------------------------------------------------------------------
{
  const cast=ids.slice(0,4);
  const mem=new Map();
  const w={addEventListener(){},KkuljamCompanions:{list:cast.map(id=>({id,name:id}))},
    KkulKeepsakes:{policy:()=>({}),quiet:()=>false,gentle:()=>soft,items:()=>[],previousItem:()=>null,theme:()=>'',world:()=>({state:{residents:[]}})},
    KkulDMVoice:{opening:id=>id+' 안녕'}};
  let soft={};
  const ctx={window:w,Date:Clock,console,localStorage:{get length(){return mem.size;},key:i=>[...mem.keys()][i],getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)}};
  vm.runInNewContext(app('dm-store.js'),ctx,{filename:'dm-store'});
  const dm=w.KkulDMStore;
  const unread=()=>dm.inbox().reduce((n,r)=>n+r.unread,0);
  now=new Date(2026,11,1,12,0).getTime();
  dm.init({residents:cast});
  assert.equal(unread(),1,'one hello waits at the start');
  for(let day=2;day<=30;day++){now=new Date(2026,11,day,12,0).getTime();dm.refresh();}
  assert.equal(unread(),1,'a month away leaves one waiting hello, not thirty');
  // reading it lets the next one come, after the usual gap
  dm.markRead(dm.inbox().find(r=>r.unread).id);assert.equal(unread(),0);
  now=new Date(2026,11,31,12,0).getTime();dm.refresh();assert.equal(unread(),1);
  // near bedtime, with consent, a hello waits instead of arriving
  dm.markRead(dm.inbox().find(r=>r.unread).id);
  now=new Date(2027,0,5,21,0).getTime();soft={nearBed:true};assert.equal(dm.refresh(),false);assert.equal(unread(),0);
  soft={};assert.equal(dm.refresh(),true);assert.equal(unread(),1);
  // mail does the same
  const mailMem=new Map(),mw={addEventListener(){},KkuljamCompanions:w.KkuljamCompanions,KkulKeepsakes:{quiet:()=>false}};
  mw.KkuljamCompanions={list:ids.map(id=>({id,name:id})),hasModelPortrait:()=>false};
  const mctx={window:mw,Date:Clock,console,document:{},localStorage:{getItem:k=>mailMem.get(k)??null,setItem:(k,v)=>mailMem.set(k,v),removeItem:k=>mailMem.delete(k)}};
  let count=0;
  vm.runInNewContext(app('friends.js'),mctx,{filename:'friends'});
  const F=mw.KkulFriends;
  now=new Date(2026,11,1,12,0).getTime();F.mount({body:{},onInboxChange:n=>{count=n;}});
  assert.equal(count,1,'letters waiting show as one');
  assert.equal(JSON.parse(mailMem.get('kkuljam.village.mail.v1')).entries.length,3,'the three first letters are kept');
  for(let day=2;day<=30;day++){now=new Date(2026,11,day,12,0).getTime();F.refresh();}
  assert.equal(JSON.parse(mailMem.get('kkuljam.village.mail.v1')).entries.length,3,'a month away adds no letters');assert.equal(F.count(),1,'an old save with many unread still shows one');
  const saved=JSON.parse(mailMem.get('kkuljam.village.mail.v1'));saved.entries.forEach(e=>{e.read=true;});mailMem.set('kkuljam.village.mail.v1',JSON.stringify(saved));
  now=new Date(2027,0,3,12,0).getTime();F.refresh();assert.equal(F.count(),1,'one new letter once the others were read');
  for(let day=4;day<=30;day++){now=new Date(2027,0,day,12,0).getTime();F.refresh();}
  assert.equal(F.count(),1);
}

// ---- 6. Ending the day --------------------------------------------------------------------------------------------
{
  // A rest said at midday is a short break; one said at night lasts until the morning.
  sandbox.Date=Clock;
  const left=h=>{at(h,0);rhythm.clear();rhythm.setIntent('나 이제 쉴게');const i=rhythm.intent;return i&&(i.until-now)/60000;};
  assert.equal(left(12),90,'midday rest is ninety minutes');
  assert.equal(left(23),420,'a rest at eleven lasts until six');
  assert.equal(left(3),180);
  assert.equal(left(21),90,'before the shared night starts a rest is a short break');
  assert.equal(left(22),480,'the shared night clock decides: a rest at ten lasts until six');
  const morning=(h,m)=>{now=new Date(2026,11,9,h,m).getTime();};
  // The morning clears it
  rhythm.clear();at(23,0);rhythm.setIntent('나 이제 쉴게');morning(5,59);assert.ok(rhythm.intent);morning(6,1);assert.equal(rhythm.intent,null,'the morning clears the rest');
  // The player's own rest request is never cut short by a stored wake time: only the clock above ends it.
  assert.ok(!/wakeMoment|setWake|wakeMinutes/.test(app('village-rhythm.js')+app('index.html')),'no early end of the rest request');
  // The rest page keeps a way home and a way out
  const view=app('village-view.js'),rest=view.slice(view.indexOf('function rest()'),view.indexOf('function show('));
  assert.match(rest,/한 시간 반쯤 쉬어요/,'a short day rest says so');assert.match(rest,/'마을로 돌아가기'/);assert.match(rest,/'첫 화면으로'/);assert.match(rest,/'앱 닫기'/);
  assert.match(app('index.html'),/closeApp:function\(\)/);
  assert.match(app('index.html'),/porchRest'\)\.hidden=false/,'the way to end the day is not hidden by day');
}
console.log('PASS sleep round one: openers guess nothing, the player line is the player\'s, one night clock, consented softness, no pile of hellos, a rest that ends');
