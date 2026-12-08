// In-person talk without a model (the default app path): proposals by their shape, reported speech and refusals,
// a correction said back, and the safety stage read in context. Run with Node. All input is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const window={location:new URL('http://127.0.0.1:48795'),addEventListener(){},
  KkuljamCompanions:{list:[{id:'tori',name:'토리',species:'도토리'},{id:'sori',name:'소리',species:'달팽이'}]},
  // the rule engine's own answer is stubbed with the bare nod it gives to lines it does not understand
  KkulDMVoice:{reply:()=>({text:'음!'})},KkulDMStore:{thread:()=>({bond:0})}};
const context={window,localStorage:{getItem:()=>null,removeItem(){},setItem(){}},URL,AbortController,setTimeout,clearTimeout,console};
vm.runInNewContext(app('village-dialogue.js'),context);
vm.runInNewContext(app('neighbor-talk.js'),context);
const T=window.KkulNeighborTalk,D=window.KkulDialogue;
// What can be done where the player stands, as the 3D village reports it.
const visit=over=>({scene:'village3d',place:'cafe-room',can:(kind)=>({sit:{ok:true,id:'seat-1',label:'창가 의자',exact:true},walk:{ok:true,where:'door'},tea:{ok:true,id:'cup-1'}}[kind]||{ok:false}),...over});
const say=(text,history=[],v=visit())=>T.field('tori',text,{place:'cafe-room',history,visit:v});
(async()=>{
  // 1. A proposal in the player's own words leads to the action it names.
  for(const [line,kind] of [['여기 앉아서 좀 쉴까?','sit'],['앉아서 얘기하자','sit'],['저기 창가에 앉을래?','sit'],['우리 찻집까지 같이 좀 걸을까?','walk'],
                            ['걸으면서 얘기할까','walk'],['차나 한잔 할까','tea'],['차 한 잔 마실래?','tea']]){
    const a=await say(line);
    assert.equal(a?.action?.id||a?.action,kind,line+' => '+JSON.stringify(a));
  }
  // 2. A story about someone else, something already done, a refusal or a later plan leads to no action.
  for(const line of ['엄마가 산책 가자 그래서 나갔다 왔어','어제는 벤치에 앉아서 쉬었어','앉기 싫어 그냥 서 있을래','걸을까 말까 하다가 버스 탔어',
                     '나중에 차 한잔 하자','친구가 앉아서 쉬자고 했는데 내가 거절했어','혼자 좀 걸을래'])
    assert.equal((await say(line))?.action,undefined,line);
  // Someone else's invitation retold, a refusal and "some day" lead to nothing, however they are worded.
  for(const line of ['친구가 자기 집에서 차 마시자고 했어','옆집에서 차 우리니까 한 잔 하러 오래','벤치엔 너 먼저 앉아 난 안 앉을래','언젠가 저 언덕에 앉아 그림 그려볼까'])
    assert.equal((await say(line))?.action,undefined,line);
  // "~니까" joins two clauses; it is not a proposing ending.
  for(const line of ['여기 앉으니까 발이 좀 쉬네','앉아서 보니까 물결이 잘 보인다','걸으니까 덜 춥네'])
    assert.equal((await say(line))?.action,undefined,line);
  // 3. Asked from the seat we already share: no second seat is offered.
  const seated=await say('우리 좀 앉을까?',[],visit({can:()=>({ok:false,reason:'seated'})}));
  assert.equal(seated.action,undefined);assert.match(seated.text,/앉아 있잖아/);
  // 4. A correction the rule engine only nods at is said back with the side the player called right.
  assert.equal((await say('나 오늘 이사할 집 보고 왔어. 아 아니다 집이 아니라 작업실')).text,'아, 작업실이구나.');
  assert.equal((await say('돈까스 아니고 제육이었어')).text,'아, 제육이구나.');
  assert.equal(D.fixEcho('오늘 아니고 내일 가'),'');assert.equal(D.fixEcho('조언 말고 그냥 들어줘'),'');
  // 5. Safety in context, in person: a farewell after a hopeless line is not an ordinary goodbye; an ordinary goodbye is.
  const me=t=>({from:'me',text:t}),pal=t=>({from:'pal',text:t});
  const bye=await say('이제 갈게 잘 있어');
  assert.ok(!bye.safety&&bye.ending,'ordinary goodbye');
  const after=await say('그동안 고마웠어',[me('요즘 아무 의미 없어'),pal('듣고 있어.')]);
  assert.ok(after.safety&&/자살예방상담전화 109/.test(after.text),'hopeless line then farewell: '+after.text);
  // A goodbye after a risk sign that was already answered is neither asked again nor waved off: a careful goodbye.
  const careful=await say('나 이제 좀 쉬러 갈게',[me('계속 죽고 싶은 생각이 나'),pal('말해 줘서 고마워. 지금 다칠 것 같으면 곁에 있는 사람에게 바로 알려 줘. 자살예방상담전화 109는 24시간 받아.')]);
  assert.ok(careful.safety&&/109/.test(careful.text)&&!/자살예방상담전화/.test(careful.text),'careful goodbye: '+careful.text);
  const work=await say('그동안 고마웠다고 마지막 인사하고 왔어',[me('오늘 퇴사했어'),pal('그랬구나.')]);
  assert.ok(!work.safety,'leaving a job: '+work.text);
  // 6. A seat or a thing that was named, on the island (no 3D scene). The scene answers what is really there
  //    (KkulVillage.ask, stubbed here with the answers it gives); the talk only says it, and never swaps in another seat.
  vm.runInNewContext(app('village-things.js'),context);
  const scene={
    '토리야, 저 초록 의자에 앉아 봐.':{kind:'sit',ok:true,who:'resident',id:'chair',label:'초록 의자'},
    '우리 깔개에 같이 앉자.':{kind:'sit',ok:true,who:'both',id:'rug',label:'초록 깔개'},
    '토리야, 내 옆에 앉아.':{kind:'sit',ok:true,who:'both',beside:true,id:'rug',label:'초록 깔개'},
    '저 빨간 의자에 앉아 봐.':{kind:'sit',ok:false,missing:true,wanted:'빨간 의자',who:'resident',others:[{id:'rug',label:'초록 깔개'}]},
    '우리 벤치에 앉자.':{kind:'sit',ok:false,who:'both',ambiguous:[{id:'b1',label:'분수 곁 벤치'},{id:'b2',label:'느티나무 아래 벤치'}]},
    '나 저 의자에 앉아도 돼?':{kind:'sit',ok:false,who:'me',id:'chair',label:'초록 의자',full:true,by:['밤이'],others:[]},
    '이 의자 말고 창문 옆 의자.':{kind:'sit',ok:false,onlyOne:true,wanted:'의자',who:'resident',others:[]},
    '이 꽃 너한테 주고 싶어.':{kind:'give',ok:true,item:'snowflower',label:'눈꽃송이',from:'hand'},
    '이 꽃 너 줄게':{kind:'give',ok:false,none:true,wanted:'flower'},
    '이 초록 의자 예쁘다':{kind:'remark',what:'seat',label:'초록 의자',mine:true},'저 깔개 색 좋다':{kind:'remark',what:'seat',label:'초록 깔개',mine:false},
    '이 꽃 좀 봐.':{kind:'show',ok:true,line:'꽃받침이 모자 같네. 얘는 모자를 거꾸로 썼어.',gesture:'ponder',label:'눈꽃송이'}
  };
  let kept=[],shown=null;
  window.KkulVillage={ask:text=>scene[text]||null,things:()=>({held:null,shown,kept,placed:[]})};
  const here=(text,history=[])=>T.field('tori',text,{place:'home',history});
  let a=await here('토리야, 저 초록 의자에 앉아 봐.');
  assert.deepEqual([a.action.id,a.action.object,a.action.who,a.action.auto],['sit','chair','resident',true],'asked to sit alone: it goes by itself to that chair');
  assert.match(a.text,/초록 의자/);
  a=await here('우리 깔개에 같이 앉자.');assert.deepEqual([a.action.object,a.action.who,!!a.action.auto],['rug','both',true],'together: the rug that was named, started without a second press');
  a=await here('토리야, 내 옆에 앉아.');assert.ok(a.action.beside&&a.action.auto);
  a=await here('저 빨간 의자에 앉아 봐.');
  assert.match(a.text,/빨간 의자는 여기 안 보여/);assert.equal(a.action.object,'rug');assert.ok(!a.action.auto,'the other seat is only offered, never taken by itself');
  a=await here('우리 벤치에 앉자.');assert.equal(a.action,undefined);assert.match(a.text,/분수 곁 벤치, 느티나무 아래 벤치 중에 어느 쪽/);
  a=await here('나 저 의자에 앉아도 돼?');assert.equal(a.action,undefined);assert.match(a.text,/밤이가 앉아 있어/);
  a=await here('이 의자 말고 창문 옆 의자.');assert.equal(a.action,undefined);assert.match(a.text,/하나뿐/);
  a=await here('이 꽃 너한테 주고 싶어.');assert.deepEqual([a.action.id,a.action.object],['gift','snowflower']);
  a=await here('이 꽃 너 줄게');assert.equal(a.action,undefined);assert.match(a.text,/꽃이 안 보이는데/);
  a=await here('이 꽃 좀 봐.');assert.equal(a.text,'꽃받침이 모자 같네. 얘는 모자를 거꾸로 썼어.');
  // A remark about a seat that is here is answered as that seat, with no action; the one the resident sits on is said so.
  a=await here('이 초록 의자 예쁘다');assert.equal(a.action,undefined);assert.match(a.text,/초록 의자\? 지금 내가 앉아 있는/);
  a=await here('저 깔개 색 좋다');assert.equal(a.action,undefined);assert.match(a.text,/^응, 초록 깔개\./);
  // A remark about the chair is talk only, and a line the scene has no answer for goes on as before.
  assert.equal((await here('그 의자 예쁘지 않아?')).action,undefined);
  assert.equal((await here('여기 앉아서 좀 쉴까?')).action?.id||(await here('여기 앉아서 좀 쉴까?')).action,'sit');
  // Ownership and storage come from the current resident's ledger, even after erasing the keepsake.
  assert.match((await here('아까 내가 뭐 줬지?')).text,/아직.*없/);
  kept=[{kind:'snowflower',label:'눈꽃송이',day:'2026-12-08'}];
  assert.match((await here('아까 내가 뭐 줬지?')).text,/눈꽃송이/);
  assert.match((await here('내가 준 꽃 잘 있어?')).text,/눈꽃송이.*선반/);
  assert.match(T.dm('tori','내가 준 꽃 어디 뒀어?',[]).text,/눈꽃송이.*선반/);
  kept[0].location='drawer';
  kept.push({kind:'book',label:'물가 그림책',location:'shelf'});
  assert.match(T.dm('tori','아까 준 꽃 어디 있어?',[]).text,/눈꽃송이.*서랍/);
  assert.match(T.dm('tori','내가 건넨 그림책 어디 뒀어?',[]).text,/물가 그림책.*선반 위/);
  assert.doesNotMatch(T.dm('tori','내가 준 조개껍데기 어디 있어?',[]).text,/선반|서랍/);
  const items=window.KkulThings,ledger={bag:[],things:[]};
  function give(kind){const item=items.pick(ledger,{kind,place:'home'},'d');items.give(ledger,'tori','d',item.id);}
  function syncKept(){kept=items.keptBy(ledger,'tori').map(row=>({...row,label:items.label(row.kind),location:'shelf'}));}
  give('pebble');give('berry');syncKept();
  for(const word of ['조개','쿠키','과자','우산']){
    const query='내가 준 '+word+' 어디 있어?';
    assert.doesNotMatch(T.dm('tori',query,[]).text,/선반|서랍|물결무늬 돌|산딸기/);
    assert.doesNotMatch((await here(query)).text,/선반|서랍|물결무늬 돌|산딸기/);
  }
  give('shell');give('paw-cookie');syncKept();
  assert.match(T.dm('tori','내가 준 조개 어디 있어?',[]).text,/조개껍데기.*선반/);
  assert.match(T.dm('tori','내가 준 쿠키 어디 있어?',[]).text,/앞발 쿠키.*선반/);
  assert.deepEqual(['berry','cookie','paw-cookie','biscuit'].filter(k=>items.matchesItem(k,items.parse('이 쿠키 너 줄게').target)),['cookie','paw-cookie']);
  for(const line of ['엄마가 뭘 줬는지 알아?','친구가 아까 뭐 줬냐고 물어봤어','꽃 좋아해?'])
    assert.ok(!/눈꽃송이.*(?:선반|서랍)|아직 네게 받은/.test((await here(line))?.text||''),line);
  console.log('PASS in-person talk without a model: seven proposals by shape, seven non-proposals, seated, correction said back, farewell read in context, named seats and given things from the scene.');
})().catch(e=>{console.error(e);process.exit(1);});
