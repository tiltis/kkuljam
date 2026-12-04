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
  console.log('PASS in-person talk without a model: seven proposals by shape, seven non-proposals, seated, correction said back, farewell read in context.');
})().catch(e=>{console.error(e);process.exit(1);});
