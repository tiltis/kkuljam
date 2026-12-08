// Integration of the shipped field dialogue modules. Only world events and storage are fixtures.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const storage=new Map();
const window={location:new URL('http://localhost:48123'),addEventListener(){},
  KkuljamCompanions:{list:[{id:'tori',name:'토리',species:'도토리'},{id:'bami',name:'밤이',species:'토끼'}]}};
const context={window,URL,AbortController,setTimeout,clearTimeout,console,
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
const modules=['village-things.js','village-voices.js','conversation.js','talk-turn.js','dm-voice.js','village-dialogue.js','neighbor-talk.js'];
for(const file of modules)vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8'),context,{filename:file});
const current={activity:'잠깐 서 있어요',place:'square',placeLabel:'광장',kind:'idle'};
const events=[{activity:'고개를 기울여 들여다봐요',object:'줄무늬 돌',place:'shore',placeLabel:'물가',kind:'look'}];
window.KkulSocial={persona:id=>window.KkulPublicVoices.profiles[id],dayContext:()=>({current,events})};
const D=window.KkulDialogue,T=window.KkulTurn;
const history=[];
async function say(text){
  const answer=await window.KkulNeighborTalk.field('tori',text,{place:'square',history:history.slice()});
  history.push({from:'me',text},{from:'pal',text:answer.text});
  return answer;
}
(async()=>{
  assert.match((await say('오늘은 뭐 구경하고 있었어?')).text,/물가에서 줄무늬 돌/);
  assert.equal(D.lastTurn(),null);
  D.setDiagnostics(true);
  assert.match((await say('그거 어디서 봤는데?')).text,/물가에서 봤어/);
  assert.equal(D.lastTurn().route,'resident-referent');
  await say('어디 있었어?');
  assert.equal(D.lastTurn().route,'resident-event');
  assert.equal(D.lastTurn().model.length,0);
  assert.equal((await say('어제 누가 녹색 의자에서 졸았대. 지금 앉자는 소리는 아니야.')).action,undefined);
  events.length=0;
  assert.match((await say('아까 뭐 했어?')).text,/지금은 잠깐 서 있어/);
  current.kind='together';current.activity='책장을 같이 넘겨요';
  assert.match((await say('지금 같이 하는 건 어떤 거야?')).text,/책장/);
  current.kind='idle';current.activity='잠깐 서 있어요';
  const ventScene={resident:'토리',channel:'개인 DM',player:'오늘은 푸념만 할게',noAdvice:true,history:[],world:{}};
  for(const mode of [0,1]){
    const judge=line=>D.postFilter({bubbles:[line]},{...ventScene,v:mode},'tori',false);
    assert.equal(judge('투덜거리기만 해도 실은 좀 더 질릴 거야.').drop.code,'devalue');
    assert.equal(judge('실이 너한테 질렸나 봐.').drop.code,'devalue');
    assert.equal(judge('너도 사실 그 일을 즐기는 거잖아.').drop.code,'devalue');
    assert.ok(judge('그 말은 웃겼어 ㅋㅋ').lines.length);
  }
  assert.ok(D.wantsNoAdvice('투덜거리기만 할게',[]));
  const button=await say('그건 둘 다 내 코트 단추였어 ㅠ');
  assert.doesNotMatch(button.text,/모자|심사/);
  assert.doesNotMatch((await say('어제 거기서 단추만 두 개 찾았다니까')).text,/다니까 그랬구나/);
  await say('발표 순서는 두 번째야');
  await say('발표 제목은 맑은 하늘이야');
  await say('두 번째 말고 네 번째야');
  await say('오늘은 자전거 타고 왔어');
  assert.match((await say('발표 순서가 뭐였지?')).text,/네 번째/);
  assert.match((await say('발표 제목이 뭐였지?')).text,/맑은 하늘/);
  assert.equal(T.answer('bami','발표 제목이 뭐였지?',[])?.route,undefined);
  const other=[{from:'me',text:'친구가 바닐라를 좋아해'}];
  assert.doesNotMatch(window.KkulNeighborTalk.dm('tori','내 취향 기억나?',other)?.text||'',/바닐라/);
  T.note('tori','dm','me','등교길엔 혼자 있고 싶어');
  assert.equal(T.notes('tori','dm').length,0);
  assert.ok(!JSON.stringify([...storage]).includes('맑은 하늘'));
  D.cancel('field/tori');assert.equal(D.lastTurn(),null);
  D.setDiagnostics(false);assert.equal(D.trace(),null);
  await testRejectedDM();
  console.log('PASS observed daily life, empty evidence, shared reading, corrected distinct facts, speaker/channel isolation, opt-in memory-only trace.');
})().catch(e=>{console.error(e);process.exitCode=1;});

async function testRejectedDM(){
  const cast=[['tori','토리'],['sori','소리'],['podo','포도']].map(([id,name])=>({id,name}));
  const w={location:new URL('http://localhost:48123'),addEventListener(){},KkuljamCompanions:{list:cast},
    KkulWorldSocial:{outing:()=>null,context:id=>({placeId:id,placeName:'광장',activity:'잠깐 쉬어요',actions:[],events:[]})},
    KkulKeepsakes:{policy:()=>({}),quiet:()=>true,theme:()=>'',world:()=>({state:{residents:[]}})},
    KkulDMVoice:{reply:()=>({text:'동그란 건 옆에서 보면 달라.'})}};
  let draft='넌 고작 실패자야.';
  const bodies=[];
  const ctx={...context,window:w,localStorage:{length:0,getItem:k=>k==='kkuljam.dialogue.provider.v1'?'local':null},
    fetch:async(url,init)=>{const {scene}=JSON.parse(init.body);bodies.push(scene);return {ok:true,json:async()=>scene.riskOnly?{risk:false,level:'N'}:{bubbles:[draft]}};}};
  for(const file of ['village-dialogue.js','dm-store.js'])
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8'),ctx,{filename:file});
  const d=w.KkulDialogue,dm=w.KkulDMStore;
  d.setDiagnostics(true);dm.init({residents:['tori']});
  async function send(input){
    assert.ok(dm.send('tori',{kind:'text',text:input}));
    for(let i=0;i<60&&d.lastTurn()?.player!==input;i++)await new Promise(resolve=>setTimeout(resolve,5));
    const turn=d.lastTurn();
    assert.equal(turn.player,input);
    assert.equal(dm.thread('tori').messages.at(-1).text,turn.final);return turn;
  }
  const unknown=await send('내가 지난달 누구랑 친해졌는지 알아?');
  assert.equal(unknown.route,'filtered');assert.equal(unknown.recovery,'unconfirmed');assert.match(unknown.final,/잘 모르겠어/);
  assert.ok(unknown.model.some(t=>t.response?.bubbles?.includes(draft)));
  const ordinary=await send('오늘 길에 줄이 길더라');assert.equal(ordinary.recovery,'listen');assert.doesNotMatch(ordinary.final,/동그란|실패자/);
  draft='악기 소리가 컸구나.';
  const kept=await send('오늘 악기 소리가 컸어.');assert.equal(kept.final,draft);assert.equal(kept.route,'local');
  async function names(words,visit){
    await d.generate('dm/tori','tori',words,{visit});
    return Array.from(bodies.at(-1).world.others,x=>x.name);
  }
  assert.deepEqual(await names('옆에서 바람 소리랑 포도 주스 얘기가 들렸어.'),[]);
  assert.deepEqual(await names('이게 무슨 소리야 갑자기? 잘 익은 포도야 맛있어.'),[]);
  assert.deepEqual(await names('주민 포도는 어디 있어?'),['포도']);
  assert.deepEqual(await names('소리한테 안부 전했어?'),['소리']);
  const near={scene:'village3d',place:'square',others:[{id:'sori',name:'소리',near:true}]};
  assert.deepEqual(await names('저기서 시냇물 소리가 들려.',near),[]);
  assert.deepEqual(await names('저 친구는 누굴까?',near),['소리']);
}
