// Meals in the rule engine and the model checks that touch them: a favourite dish told as a meal that was eaten,
// a choice problem answered with the resident's own dish, an offer or a cooking line taken for something else, and a
// follow-up question lost to the question check while a bare nod won. Run with Node. All input is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const same=(a,b,m)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b,m);
const cast=[['mugi','무기','무'],['nabi','나비','고양이'],['dori','도리','오리'],['bami','밤이','토끼'],['podo','포도','펭귄'],['bibi','비비','비버'],
  ['nunu','누누','양'],['tori','토리','도토리'],['dot','도트','버섯'],['sori','소리','달팽이']].map(([id,name,species])=>({id,name,species}));
const clock=new Date(2026,11,10,15,0,0);
const store={'kkuljam.dialogue.provider.v1':'local'};
let captured=[];let reply=()=>({bubbles:[]});
// the village timetable: Tori at the forest stream in the morning, with Nabi at noon, in the square now
const slot=d=>d.getHours()<12?{place:'forest',activity:'개울가에서 동그란 돌을 들여다봐요'}:d.getHours()<14?{place:'square',activity:'모자 모양 반죽을 빚어요',partner:'nabi'}:{place:'square',activity:'벤치 밑으로 굴러간 모자를 찾아요'};
const window={location:new URL('http://localhost:7777'),addEventListener(){},
  KkuljamCompanions:{list:cast},
  KkulRhythm:{dateFor:()=>new Date(clock)},
  KkulWorld:{places:{forest:'솔숲 길',square:'느티나무 광장'},snapshot:(d)=>({quiet:false,residents:[{id:'tori',...slot(d)}]})},
  KkulWorldSocial:{context:id=>id==='tori'?{activity:'벤치 밑으로 굴러간 모자를 찾아요',placeId:'square',placeName:'느티나무 광장',partner:'',slot:'afternoon',weather:'안개',quiet:false,events:[]}:null},
  KkulSocial:{persona:id=>id==='tori'?{objects:['acorn','pebble','돌'],interest:'갈색 알맹이와 둥근 윤곽'}:{objects:[],interest:''},notice:()=>null}};
const context={window,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}},URL,AbortController,setTimeout,clearTimeout,console,Date,JSON,
  fetch:async(url,init)=>{const body=JSON.parse(init.body);captured.push(body);return {ok:true,status:200,json:async()=>reply(body.scene)};}};
for(const f of ['resident-day.js','village-dialogue.js','conversation.js','talk-turn.js'])vm.runInNewContext(app(f),context);
const D=window.KkulDialogue,T=window.KkulTurn,K=window.KkulDay;
const me=text=>({from:'me',kind:'text',text}),pal=text=>({from:'pal',kind:'text',text});
const vet=(lines,sc,id='tori')=>D.postFilter({bubbles:lines},sc,id,false);

const K2=window.KkulConversation;
const ids=cast.map(c=>c.id);
// the app's own order for a typed line: the turn-taking answer, else the rule engine's reply made fuller
const say=(id,text,history=[],ctx={channel:'dm'})=>T.answer(id,text,history,ctx)||T.enrich(id,text,history,K2.reply(id,{text,history,kind:'text'})||{text:'응.',beat:{act:'listen'}},ctx);

// 1. "Did you eat?" is not answered with the favourite dish told as a meal that was eaten: nothing records a meal.
//    Today's question and an earlier day's get a taste or an honest blur, and the question goes back.
for(const id of ids){
  const sheet=K2.sheet(id);
  for(const [line,ago] of [['아침은 챙겨 먹었어?',false],['방금 뭐 먹었어?',false],['지난 저녁엔 뭐 먹었어?',true],['그제 점심 뭐 먹었어?',true]]){
    const r=say(id,line);
    assert.ok(!r.text.includes(sheet.food),id+' '+line+' tells the favourite dish as a meal: '+r.text);
    assert.ok(!r.text.includes(sheet.menu[2])&&!r.text.includes(sheet.menu[1]),id+' '+line+' tells the dish story as a meal: '+r.text);
    assert.match(r.text,/기억|흐릿|가물|증발|떠올라/,id+' '+line+' says plainly it does not remember: '+r.text);
    assert.match(r.text,/좋아하|좋은 건|좋아해/,id+" says what it likes: "+r.text);
    assert.match(r.text,/[?？]$/,id+' hands the question back: '+r.text);
    assert.equal(r.beat.asked,'ate');
    if(ago)assert.doesNotMatch(r.text,/^(?:오늘|방금)/,r.text);
  }
}
assert.notEqual(say('mugi','아침은 챙겨 먹었어?').text,say('bibi','아침은 챙겨 먹었어?').text,'residents differ');
assert.ok(say('bibi','방금 뭐 먹었어?').text.length<say('dori','방금 뭐 먹었어?').text.length+20&&say('bibi','방금 뭐 먹었어?').text.length<40,'bibi keeps it short');
// asked twice in a row it is not the same words again
{const h=[];const a=say('dori','아침은 챙겨 먹었어?',h);h.push(me('아침은 챙겨 먹었어?'),pal(a.text,a.beat));
 const b=say('dori','저녁은 뭐 먹었어?',h);assert.notEqual(a.text,b.text,'the second answer is not a copy of the first');assert.doesNotMatch(b.text,/^먹은 건 기억이 안 나/);}
// in the field, face to face, the same
for(const id of ['nabi','sori'])assert.match(say(id,'점심은 뭐 먹었어?',[],{channel:'field'}).text,/기억|흐릿|가물|증발|떠올라/);

// 2. The player is wondering what to eat: the resident meets the problem, with at most one light idea, and does not recite its own dish.
for(const id of ids){
  const sheet=K2.sheet(id);
  for(const line of ['저녁 뭐 먹을까','야식 뭐 먹을지 모르겠다','그런데 점심 뭘 먹어야 하나']){
    const r=say(id,line);
    assert.ok(sheet.meals.choose.includes(r.text),id+' '+line+' => '+r.text);
    assert.ok(!r.text.includes(sheet.food),id+' does not recite its dish story: '+r.text);
  }
}
// a question put to the resident ("너는 뭐 먹을래?") is still about the resident
assert.doesNotMatch(say('dori','넌 뭐 먹을래?').text,/고민이구나|어렵지/);

// 3. An offer or a pick with "먹을래" gets an answer to the offer, not the resident's day.
for(const id of ids){
  const sheet=K2.sheet(id);
  for(const line of ['순대 먹을래','너 짜장면 먹을래?','치킨 먹을래!'])assert.equal(say(id,line).text,sheet.meals.offer,id+' '+line);
  assert.match(say(id,'나 짜장면 먹을래').text,/맛있게|먹고 와/,id+' wishes the player well');
  assert.doesNotMatch(say(id,'순대 먹을래').text,/하고 있어|너는 뭐 하고 있었어/);
}

// 4. What the player is cooking right now: the dish is met, with the resident's own small line, never the player's sentence read back.
for(const id of ids){
  const sheet=K2.sheet(id);
  for(const [line,dish] of [['지금 수제비 끓이는 중이야ㅎㅎ','수제비'],['나 계란말이 굽는 중ㅋㅋ','계란말이'],['라볶이 볶는 중이야','라볶이'],['나는 지금 라면 끓이는 중ㅋㅋ','라면']]){
    const r=say(id,line);
    assert.ok(r.text.startsWith(dish)&&r.text.endsWith(sheet.meals.cook),id+' '+line+' => '+r.text);
    assert.ok(!/중이/.test(r.text),'does not read the sentence back: '+r.text);
  }
  assert.ok(say(id,'김치찌개 먹는 중이야').text.endsWith('맛있게 먹어.'));
}
// a hurt line about food is not met with a cooking joke
assert.doesNotMatch(say('nabi','요리하다가 손 데었어 ㅠㅠ 지금 칼국수 끓이는 중인데 너무 아파').text,/한 입만/);
// the offer needs food: a drink, a drug or a thing is not answered with a yes, and "enough" is not a dish
for(const line of ['소주 먹을래?','수면제 먹을래','자석 먹을래?','나 그만 먹을래','이제 더 못 먹을래'])for(const id of ['mugi','nabi','bibi'])assert.notEqual(say(id,line).text,K2.sheet(id).meals.offer,id+' '+line);
// a line of hurt about what to eat is not met with a menu idea
for(const id of ['mugi','sori'])assert.ok(!K2.sheet(id).meals.choose.includes(say(id,'너무 속상해서 아무것도 못 하겠어. 저녁은 뭐 먹을지도 모르겠고').text),id+' vents');

// 4b. Negatives: the same phrases in another meaning are not taken. Every line goes through the rule engine for all ten
//     residents. None may get the choice, offer or cooking answer. (Safety, distress and medicine are answered by the
//     store before this engine runs; the lines about medicine, drink and hurt are here to show the engine does not take them either.)
{
  const taken=(id,r)=>{const m=K2.sheet(id).meals;return [...m.choose,m.offer,m.cook].some(x=>r.text.includes(x))||/구나\. /.test(r.text)&&/(?:맛있게 돼라|한 입만|식기 전에|다 되면|천천히 해)/.test(r.text);};
  const lines=['뭐 먹을래?','우리 뭐 먹을래?','뭐 먹을래','저녁 뭐 먹지 하다가 잠들었어','어제 뭐 먹지 고민하다가 굶었어','뭐 먹을지 고민하다 라면 먹었어',
    '엄마가 찌개 끓이는 중이래','친구가 케이크 만들고 있어','동생이 라면 먹고 있어','할머니가 만두 빚는 중이야','엄마가 찌개 끓이는 중',
    '배고파서 라면 먹을래','피곤해서 빵 먹을래','오늘은 그냥 치킨 먹을래 기분이 안 좋아서','수면제 먹을래','약 먹고 있어','소주 먹는 중이야','영양제 먹고 있어',
    '밥 먹을 기분이 아니야 뭐 먹지도 모르겠어','죽고 싶어서 뭐 먹지도 않았어'];
  for(const id of ids)for(const line of lines){const r=say(id,line);assert.ok(!taken(id,r),id+' took '+line+' => '+r.text);}
}
// the repeat answer is the resident's own and reads cleanly
for(const id of ids){
  const m=K2.sheet(id).meals;
  for(const k of ['ate','ago','again'])assert.match(m[k],/[.!]$/,id+' '+k);
  assert.doesNotMatch(m.ate+m.ago+m.again,/(?:고|인데|는데|하고|지만)\.(?:\s|$)/,id+' no dangling connective');
  const h=[me('점심은 뭐 먹었어?'),pal(say(id,'점심은 뭐 먹었어?').text)];
  const again=say(id,'점심은 뭐 먹었어?',h);
  assert.ok(again.text.startsWith(m.again),id+' repeat: '+again.text);
}
// the "지난" fix keeps the player's own "나 " and "내 " readings
assert.doesNotMatch(say('mugi','지난 저녁에 뭐 먹었어?').text,/바질빵이구나/);
assert.doesNotMatch(say('mugi','그나저나 요즘 너무 힘들어서 오늘 저녁 뭐 먹지').text,/국물 쪽/);

// 5. The player answers the resident's meal question: the answer is met (not a bare nod), and a question goes with it at most once.
for(const id of ['mugi','dori','sori']){
  const h=[me('안녕'),pal('안녕. 점심은 뭐 먹었어?',{topic:'food',act:'meal',asked:'ate'})];
  const r=say(id,'점심은 칼국수 먹었어',h);
  assert.ok(r.text.length>4&&!/^응[.]?$/.test(r.text),id+' '+r.text);
}


// 6. The model path. A draft that only failed the question check is not replaced by a bare nod, in the first pass, behind
//    another draft, or after the regeneration that asked it not to ask. Two questions in a row are still held back.
const sc=(over={})=>({v:1,resident:'토리',channel:'개인 DM',world:{},history:[],player:'',...over});
const ate=[{speaker:'나',text:'안녕'},{speaker:'토리',text:'왔네. 점심은 뭐 먹었어?'}];
const held=r=>!r.lines.some(l=>/[?？]/.test(l));
assert.ok(held(D.postFilter({bubbles:['칼국수구나. 국물은 뜨끈했어?']},sc({history:ate,player:'너는 뭐 먹었어?'}),'tori',false)),'question held back');
const chain=[{speaker:'토리',text:'점심은 뭐 먹었어?'},{speaker:'나',text:'칼국수 먹었어'},{speaker:'토리',text:'칼국수구나. 국물은 뜨끈했어?'}];
assert.ok(held(D.postFilter({bubbles:['뜨끈한 게 최고지. 김치도 같이 먹었어?']},sc({history:chain,player:'응 뜨끈했어 김치랑 먹었어'}),'tori',false)),'second question in a row held back');
// the repair that takes the question off leaves the opening sentence, never a lone nod
const fixed=D.postFilter({bubbles:['칼국수 좋지. 국물은 뜨끈했어?']},sc({history:ate,player:'낮에 칼국수 한 그릇 먹었어'}),'tori',false);
assert.deepEqual(JSON.parse(JSON.stringify(fixed.lines)),['칼국수 좋지.']);
assert.equal(D.postFilter({bubbles:['응. 칼국수 어디서 먹었어?']},sc({history:ate,player:'낮에 칼국수 한 그릇 먹었어'}),'tori',false).lines.length,0,'a nod is not what is left when the question goes');

(async()=>{
  const rows=[{from:'me',text:'안녕',kind:'text'},{from:'pal',text:'왔네. 점심은 뭐 먹었어?',kind:'text'}];
  const say2='낮에 칼국수 한 그릇 먹었어';
  const run=async(scope,first,retry)=>{
    D.seed(scope,'tori',rows);captured=[];reply=s=>s.retry&&retry?retry:first;
    return D.generate(scope,'tori',say2,{});
  };
  const asks=out=>out.lines?.length&&/[?？]/.test(out.lines.join(' '));
  // the question draft with the nod behind it as an alternative: the nod does not win
  let out=await run('dm/tori-m1',{bubbles:['응. 칼국수는 어디서 먹었어?'],alternatives:[['응.']]});
  assert.ok(asks(out),'question kept over the nod: '+JSON.stringify(out));
  // the nod first, the question draft behind it
  out=await run('dm/tori-m2',{bubbles:['응.'],alternatives:[['응. 칼국수는 면이 굵었어?']]});
  assert.ok(asks(out),'question kept behind the nod: '+JSON.stringify(out));
  // the regeneration that was told not to ask comes back with the nod: the first draft's question stands
  out=await run('dm/tori-m3',{bubbles:['응.','칼국수에 뭐 넣었어?']},{bubbles:['응.']});
  assert.ok(asks(out),'question kept over the regenerated nod: '+JSON.stringify(out));
  assert.ok(captured.some(b=>b.scene?.retry),'the draft was sent back once');
  // a nod alone, with nothing else to show, is still the last resort
  out=await run('dm/tori-m4',{bubbles:['응.']});
  assert.deepEqual(JSON.parse(JSON.stringify(out.lines)),['응.']);
  console.log('PASS meals: no meal told that was not eaten (ten residents, today and earlier days, in DM and face to face), the choice problem met, an offer answered, the dish being cooked met, a question draft kept over a bare nod');
})().catch(e=>{console.error(e);process.exitCode=1;});
