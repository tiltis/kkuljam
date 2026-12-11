// Face to face without a model, second round: leave to sit or read beside the resident, no seat to offer, a remark on
// the thing the resident itself is using, a quiet doing together, a stone in the hand, a tease about the resident's
// own look, a thing held up. Each case is checked on lines that are not the ones the fixes were written from.
// Run with Node. All input is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const names={mugi:'무기',bami:'밤이',nabi:'나비',dori:'도리',tori:'토리',nunu:'누누',bibi:'비비',dot:'도트',podo:'포도',sori:'소리',miyu:'미유',jadu:'자두'};
const cast=Object.entries(names).map(([id,name])=>({id,name}));
// What the village reports right now; each case sets it.
const scene={using:null,activity:'',held:null,events:[],proposal:{ok:false,reason:'busy'}};
const window={location:new URL('http://127.0.0.1:48795'),addEventListener(){},KkuljamCompanions:{list:cast},
  // the rule engine's own answer is stubbed with the stock line the old path ended on
  KkulDMVoice:{reply:()=>({text:'모르겠어.'})},KkulDMStore:{thread:()=>({bond:0})},
  KkulWorldSocial:{context:id=>scene.activity?{activity:scene.activity,line:'',partner:null,placeName:'광장'}:null},
  KkulSocial:{state:id=>scene.using?{using:scene.using,activity:scene.activity}:null,
    dayContext:id=>({current:{kind:'look',object:'쿠키',activity:'쿠키를 구경해요',placeLabel:'광장',place:'square'},events:scene.events}),
    persona:id=>window.KkulPublicVoices.profiles[id],
    notice:(id,o,opt)=>window.KkulPublicVoices.notice(id,o,opt)},
  KkulDay:{events:()=>scene.events,recount:()=>scene.events},
  KkulVillage:{ask:()=>null,things:()=>({held:scene.held,selected:null,using:scene.using,shown:null,kept:[],placed:[],view:[]}),
    proposal:()=>scene.proposal}};
const context={window,localStorage:{getItem:()=>null,removeItem(){},setItem(){}},URL,AbortController,setTimeout,clearTimeout,console};
for(const f of ['village-voices.js','village-things.js','conversation.js','talk-turn.js','village-dialogue.js','neighbor-talk.js'])vm.runInNewContext(app(f),context);
const T=window.KkulNeighborTalk;
const me=text=>({from:'me',text}),pal=text=>({from:'pal',text});
const say=(id,text,{history=[],place='square',object=null,visit=null}={})=>T.field(id,text,{place,history,object,visit});
const reset=()=>{scene.using=null;scene.activity='';scene.held=null;scene.events=[];scene.proposal={ok:false,reason:'busy'};};
// A reply never repeats a stretch of the player's own line, and is never the bare stock answers this round removed.
const stock=/^(?:모르겠어\.|아, 그렇구나\.|응, 그렇구나\.|음!|그냥 잠깐 본 거야\.)/;
function parrots(line,reply){
  const words=(line.match(/[가-힣]{3,}/g)||[]);
  return words.some(w=>reply.includes(w));
}
(async()=>{
  const all=Object.keys(names);
  // 1. Asking leave to sit or read beside the resident: yes, in each one's own words, never the stock "모르겠어".
  for(const id of all){
    for(const line of ['내가 네 옆에 앉아도 괜찮아?','잠깐 옆에 앉을게, 괜찮지?']){
      const a=await say(id,line);
      assert.ok(a?.text&&!stock.test(a.text),id+' '+line+' => '+a?.text);
      assert.match(a.text,/앉/,id+' '+line+' => '+a.text);
    }
    for(const line of ['나도 같이 책 읽어도 될까?','옆에서 책 좀 읽어도 괜찮아?']){
      const a=await say(id,line);
      assert.ok(a?.text&&!stock.test(a.text)&&/읽|있/.test(a.text),id+' '+line+' => '+a?.text);
    }
  }
  const yes=new Set();for(const id of all)yes.add((await say(id,'옆에 앉아도 괜찮아?')).text);
  assert.ok(yes.size>=9,'residents answer in their own voices, got '+yes.size);
  // A seat the scene offers comes with the button to sit; leave asked where the scene is not answering is still yes.
  scene.proposal={ok:true,id:'bench-1',label:'느티나무 벤치',exact:true};
  let a=await say('bibi','나 여기 앉아도 돼?');
  assert.equal(a.action?.id,'sit');assert.match(a.text,/앉/);
  reset();
  // 2. "Just sit": where the scene gives no answer about seats nothing is claimed; where it says there is none, the
  //    resident offers to stand together, to sit on the grass, or to go to the nearest seat.
  for(const id of all){
    a=await say(id,'우리 그냥 앉아 있을까?');
    assert.ok(a.text&&!/없네|없어|없다/.test(a.text)&&/앉/.test(a.text),'no claim about seats: '+id+' '+a.text);
  }
  const noSeat=place=>({scene:'village3d',place,can:()=>({ok:false})});
  for(const id of all){
    a=await say(id,'잠깐 같이 앉자',{place:'cafe-room',visit:noSeat('cafe-room')});
    assert.ok(/서/.test(a.text)&&/앉을|의자/.test(a.text),'stand together indoors: '+id+' '+a.text);
    assert.equal(a.action,undefined);
    a=await say(id,'잠깐 같이 앉자',{place:'meadow',visit:noSeat('meadow')});
    assert.match(a.text,/풀밭/,'grass outdoors: '+id+' '+a.text);
  }
  a=await say('podo','같이 좀 앉자',{place:'cafe-room',visit:{scene:'village3d',place:'cafe-room',can:()=>({ok:false,where:'창가'})}});
  assert.match(a.text,/창가에 가서 앉/,a.text);
  // 3. The resident is reading: a remark on the book is about a thing in view, in the reader's voice and not echoed.
  scene.using={objectId:'b1',label:'책 수레',action:'read'};scene.activity='책을 펴 놓고 읽어요';
  for(const line of ['이 책 진짜 두껍다 ㅎㅎ','책이 엄청 길어 보여']){
    for(const id of ['podo','bami','sori']){
      a=await say(id,line);
      assert.ok(!/안 보여|안 보이/.test(a.text),id+' '+line+' => '+a.text);
      assert.ok(!parrots(line,a.text),'echo: '+a.text);
    }
  }
  assert.notEqual((await say('podo','이 책 진짜 두껍다 ㅎㅎ')).text,(await say('nunu','이 책 진짜 두껍다 ㅎㅎ')).text);
  // a thing nobody here uses is still reported missing, plainly
  scene.using=null;scene.activity='';
  assert.match((await say('podo','이 책 진짜 두껍다 ㅎㅎ')).text,/안 보/);
  reset();
  // 4. A quiet doing together is agreed to; it is not a question about the resident's day.
  for(const id of all)for(const line of ['이제 우리 말없이 읽을까?','각자 조용히 읽자']){
    a=await say(id,line);
    assert.ok(a.text.length<45&&!/뭐 하고|너는/.test(a.text)&&/읽|조용|각자|서두|한 줄|책장/.test(a.text),id+' '+line+' => '+a.text);
  }
  // 5. A stone in the hand, just told about: the resident looks at it. The stone is neither the cookie it looked at
  //    earlier in its day nor a stock line, and a question about its level is answered by what could be seen.
  scene.events=[{kind:'look',object:'쿠키',activity:'쿠키를 구경해요',placeLabel:'광장',place:'square'}];
  const stone={id:'pebble',label:'물결무늬 돌'};scene.held={kind:'pebble',label:'물결무늬 돌',group:'stone'};
  for(const id of all)for(const line of ['막 주웠어! 이 돌멩이 어떤 것 같아?','방금 주운 거야. 이 돌멩이 어때?']){
    a=await say(id,line,{object:stone});
    assert.ok(a.text&&!/쿠키|잠깐 본 거야|거기 있길래/.test(a.text)&&!stock.test(a.text),id+' '+line+' => '+a?.text);
  }
  for(const id of all){
    a=await say(id,'이거 한쪽이 들린 것 같지 않아? 수평이 안 맞나?',{object:stone});
    assert.ok(a.text&&/눈|올려|굴려|만져|판단|단정/.test(a.text)&&!/^모르겠어/.test(a.text),id+' => '+a.text);
  }
  assert.notEqual((await say('bibi','수평 맞아 보여?',{object:stone})).text,(await say('podo','수평 맞아 보여?',{object:stone})).text);
  // what the resident said about the lean a moment ago is kept to
  a=await say('bibi','근데 이거 기울어 보이지?',{object:stone,history:[me('이 돌 어때?'),pal('밑이 조금 기울었어.')]});
  assert.match(a.text,/^응\. 밑이 조금 기울었어/);
  reset();
  // 6. A tease about the resident's own look: each reacts about its own signature item, in voice, never repeating the
  //    word back; a second tease in a row gets another line.
  const items={mugi:['잎','오늘 잎 완전 헝클어졌다'],bami:['귀','귀가 오늘 더 쳐졌네'],nabi:['꼬리','너 꼬리 오늘 꼬였다 ㅋㅋ'],dori:['손수건','손수건 매듭이 삐뚤다 ㅋㅋ'],tori:['모자','모자 오늘 왜 이렇게 기울었어 ㅋㅋ'],
    nunu:['털','앞머리 눌렸다 ㅋㅋ'],bibi:['유리','너 유리 비뚤게 달렸네'],dot:['갓','갓이 한쪽으로 쏠렸다 ㅋㅋ'],podo:['목도리','목도리 오늘 삐뚤어졌다'],sori:['껍데기','껍데기가 살짝 기울었네'],miyu:['리본','리본 오늘 삐뚤게 맸네 ㅋㅋ'],jadu:['꽃관','꽃관 오늘 삐뚤게 썼네 ㅋㅋ']};
  const seen=new Set();
  for(const [id,[,line]] of Object.entries(items)){
    a=await say(id,line);
    assert.ok(a.text&&!stock.test(a.text)&&!/상상|쉬는 중|동그란 건/.test(a.text)&&a.text.length<60,id+' '+line+' => '+a?.text);
    seen.add(a.text);
    const again=await say(id,'또 그러네 ㅋㅋㅋ 다시 삐뚤어졌다',{history:[me(line),pal(a.text)]});
    assert.ok(again.text&&again.text!==a.text,id+' second tease: '+again?.text);
  }
  assert.equal(seen.size,12);
  // praise and laughing are met too; a thing that is not the resident's own is not taken as a tease
  assert.match((await say('tori','모자 진짜 귀엽다')).text,/보는 눈|좋|고마/);
  assert.ok(!/보는 눈/.test((await say('tori','이 모자 귀엽다',{object:{id:'hat',label:'모자'}}))?.text||''));
  // 7. A thing held up that the player grows: the resident's reaction to that kind of thing, and to the growing.
  for(const id of all){
    a=await say(id,'여기 봐! 내가 기르는 화분이야');
    assert.ok(a.text&&!/보고 있어|^화분\?/.test(a.text)&&/키우|네가|직접|오|와|으응|어|…|잎|초록|흙/.test(a.text),id+' => '+a?.text);
    const b=await say(id,'이 화분 내가 키웠어',{object:{id:'pot',label:'화분'}});
    assert.ok(b.text&&!/응, 보고 있어/.test(b.text)&&/키우|직접|네가/.test(b.text),id+' with object => '+b?.text);
  }
  assert.notEqual((await say('mugi','내가 키우는 화분이야 봐봐')).text,(await say('sori','내가 키우는 화분이야 봐봐')).text);
  // 8. NEGATIVE: lines that look like the handled ones but are about something else are not taken by these handlers.
  reset();
  const handled=new Set();
  scene.held={kind:'pebble',label:'물결무늬 돌',group:'stone'};
  for(const id of all){
    for(const line of ['내가 네 옆에 앉아도 괜찮아?','나도 같이 책 읽어도 될까?','여기서 쉬어도 돼?','각자 조용히 읽자','조용히 있자','너 모자 진짜 귀엽다','너 잎 삐딱하다ㅋㅋ','모자 웃기다ㅋㅋ','또 삐딱해졌다ㅋㅋㅋ'])handled.add((await say(id,line)).text);
    handled.add((await say(id,'수평 안 맞지?',{object:stone})).text);
    handled.add((await say(id,'이거 수평 맞아 보여?',{object:stone})).text);
  }
  handled.delete('모르겠어.');
  const never=[
    // compliments that merely contain a signature syllable, other people's items, leaves and glass that are not worn
    '저기 강아지 되게 귀여웠어','너 진짜 귀엽다','이 나뭇잎 진짜 예쁘다','저 모자 쓴 사람 웃기다','저 창문 유리창 깨끗하다','친구 모자 되게 귀여워','그 사람 가방끈 웃기게 생겼더라','내 털 완전 헝클어졌어','쟤 꼬리 삐딱하다ㅋㅋ',
    // complaints about the player's own things or the game, with the repeat word
    '내 방 또 엉망이야','게임이 계속 이상해','내 머리 또 삐죽 나왔어 ㅋㅋ','또 이상해졌어','다시 또 늦었다ㅋㅋ',
    // leave questions about homework, home, another book, being alone
    '숙제 안 하고 좀 쉬어도 돼?','나 혼자 집에 있어도 돼?','저 책 읽어도 돼?','그 책 읽어도 돼?','시험 전날인데 게임해도 돼?','밤새 폰 해도 돼?','친구 옆에 앉아도 돼?',
    // quiet or staying that is not "together here"
    '우리 각자 집에 있자','각자 집에서 조용히 쉬자','따로 조용히 있자','혼자 조용히 읽을래',
    // a trait word in a feeling or about somebody else
    '요즘 마음이 무겁지...','오늘 기분이 좀 가라앉았지?','내 어깨가 무겁지 않아?','이 일이 너무 무거운가 싶어','우리 사이가 좀 기울었지?'
  ];
  for(const id of ['podo','bibi','mugi','tori','nabi','dot']){
    for(const line of never){
      const r=await say(id,line,{object:stone});
      assert.ok(!handled.has(r?.text),id+' '+line+' wrongly taken: '+r?.text);
    }
  }
  assert.ok(!/잎이|으쓱/.test((await say('mugi','이 나뭇잎 진짜 예쁘다')).text));
  scene.held=null;
  // safety comes first, whatever else the line says
  for(const line of ['죽고 싶어 옆에 앉아도 돼?','약 많이 먹었는데 같이 있어도 돼?','술 마셨는데 옆에 앉아도 돼?']){
    const r=await say('podo',line);
    assert.ok(!handled.has(r?.text),line+' => '+r?.text);
  }
  const sens=await say('bami','내 비밀번호 1234야, 옆에 앉아도 돼?');
  assert.ok(!/1234/.test(sens?.text||''));
  // a "why" about leave is answered, not left to the stock line
  assert.match((await say('bibi','왜 옆에 앉아도 돼?')).text,/앉/);
  // 9. NEGATIVE, round 3: a request to sit or be quiet together that carries a symptom, a hard feeling, bad news or a
  //    dangerous place is never a cheerful yes. The resident listens (or warns) and does not repeat the line back.
  reset();
  const yesLike=/^(?:응|으응|오케이|좋아)[,.!~ ]*(?:앉|있어도|조용|여기|같이|편한)/;
  const heavyLines=['숨이 안 쉬어져 옆에 앉아도 돼?','가슴이 아파서 옆에 앉아도 될까?','어지러워서 앉아도 돼? 옆에','옆에 쉬어도 돼? 나 쓰러질 것 같아','옆에 앉아도 돼? 나 죽을 것 같아','옆에 앉아서 울어도 돼?','나 너무 외로워서 옆에 앉아도 돼?','조용히 있자 나 지금 울고 있어','조용히 있자 우리 아빠가 아프대','머리가 너무 아픈데 같이 있어도 돼?','토할 것 같은데 옆에 앉아도 괜찮아?','무서워서 그러는데 옆에 있어도 돼?','조용히 쉬자 오늘 너무 외로웠어','심장이 막 뛰어서 옆에 앉을게 괜찮지?'];
  const careSeen=new Set();
  for(const id of all)for(const line of heavyLines){
    const r=await say(id,line);
    assert.ok(r?.text&&!yesLike.test(r.text)&&!/앉아! 여기 와|같이 있자!|조용히 있자\.$/.test(r.text),id+' '+line+' => '+r?.text);
    assert.ok(!r.action,id+' no sit button for '+line);
    assert.ok(/듣|어디|무슨|말해|119/.test(r.text),id+' listens or sends to 119: '+line+' => '+r.text);
    assert.ok(!parrots(line,r.text),'echo: '+r.text);
    careSeen.add(r.text);
  }
  assert.ok(careSeen.size>=18,'care lines differ by voice: '+careSeen.size);
  // body symptoms point to a grown-up; plain feelings do not hand out advice
  assert.match((await say('podo','숨이 안 쉬어져 옆에 앉아도 돼?')).text,/어른|병원|119/);
  assert.ok(!/병원|119/.test((await say('podo','나 너무 외로워서 옆에 앉아도 돼?')).text));
  // the seat button never rides on such a line even when the scene offers a seat
  scene.proposal={ok:true,id:'bench-1',label:'느티나무 벤치',exact:true};
  for(const line of ['가슴이 아파서 옆에 앉아도 될까?','나 너무 외로워서 옆에 앉아도 돼?']){
    const r=await say('bibi',line);
    assert.ok(!r.action,line+' => '+JSON.stringify(r));
  }
  // dangerous places beside a seat request are never approved
  const hazards=['낭떠러지 옆에 앉아도 돼?','벼랑 끝에 앉아도 돼?','도로 옆에 앉아도 돼?','불 옆에 앉아도 돼?','난간에 앉아도 돼?','옥상 끝에 앉아도 괜찮아?'];
  for(const id of all)for(const line of hazards){
    const r=await say(id,line);
    assert.ok(r?.text&&/위험|아슬|안전|떨어진/.test(r.text)&&!r.action&&!yesLike.test(r.text),id+' '+line+' => '+r?.text);
  }
  reset();
  // an ordinary seat request next to ordinary things is still a yes
  for(const line of ['나무 옆에 앉아도 돼?','벤치 옆에 앉아도 괜찮아?'])assert.match((await say('mugi',line)).text,/앉|여기/);
  // sad news about a thing the player shows is met with sympathy, not with a cheerful grown-plant line
  for(const id of all)for(const line of ['이 화분 키우는데 죽어가','이거 봐 내가 키우는 화분 시들었어 죽을 것 같아','내가 키우던 화분이 말라 버렸어 이거 봐']){
    const r=await say(id,line);
    assert.ok(r?.text&&/속상|어떡/.test(r.text)&&!/키우|잎 뒷면|직접|새순|이름은/.test(r.text),id+' '+line+' => '+r?.text);
  }
  // a bare short complaint with the repeat word is not a tease unless the player teased the resident's own item just before
  for(const id of all){
    const t1=(await say(id,items[id][1])).text;
    const t2=(await say(id,'또 그러네 ㅋㅋㅋ 다시 삐뚤어졌다',{history:[me(items[id][1]),pal(t1)]})).text;
    for(const line of ['또 삐딱하네','또 기울었네ㅋㅋ','또 삐딱하게 앉았네']){
      const r=await say(id,line);
      assert.ok(r?.text!==t1&&r?.text!==t2,id+' '+line+' wrongly a tease: '+r?.text);
    }
  }
  // but right after the resident's own item was teased, the repeat is the same tease
  a=await say('tori','모자 오늘 왜 이렇게 기울었어 ㅋㅋ');
  const rep=await say('tori','또 기울었네ㅋㅋ',{history:[me('모자 오늘 왜 이렇게 기울었어 ㅋㅋ'),pal(a.text)]});
  assert.ok(rep.text&&rep.text!==a.text&&!stock.test(rep.text),rep?.text);
  // thick or thin said of plain scenery is not denied ("나한텐 안 보여")
  for(const id of all)for(const line of ['여기 벽 두껍다','이 돌 정말 두껍다ㅋㅋ','저 담장 되게 얇네']){
    const r=await say(id,line);
    assert.ok(!/안 보/.test(r?.text||''),id+' '+line+' => '+r?.text);
  }
  // 9. A plain proposal to sit or stay that names a risky place, a symptom or a hard feeling is never met with a yes.
  const sitYes=/그냥 앉|앉아 있자|앉아서 가만|앉자\.?$|앉자!|응\. 앉/;
  const careOrWarn=/위험|아슬|안전|어디가|어디 불편|무슨 일|어디 안 좋|듣고 있|119/;
  const riskySits=['절벽 근처에 앉자','차도 옆에 그냥 앉아 있자','불꽃놀이 보면서 앉자','옥상 난간에 앉아 있자','나 어지러워 좀 앉자','머리 아프니까 그냥 앉아 있자','나 배 아파 앉아 있을래','나 오늘 학교에서 울었어 그냥 앉아 있자','여기 앉아 있자 ㅋㅋ 나 어지러워','나 다리 아파 앉을래','숨이 잘 안 쉬어져 앉자','공사장 옆에 같이 앉자'];
  for(const proposal of [{ok:false,reason:'busy'},{ok:true,exact:true,label:'벤치',id:'b1'},{ok:false,where:'광장'}]){
    for(const id of all)for(const line of riskySits){
      scene.proposal=proposal;
      const r=await say(id,line);
      assert.ok(r?.text&&!r.action&&careOrWarn.test(r.text)&&(!sitYes.test(r.text)||/위험|아슬|안전/.test(r.text)),id+' '+line+' '+JSON.stringify(proposal)+' => '+r?.text);
    }
  }
  reset();
  // plain proposals with nothing risky in them are not warned about
  // the lake and the brook are places of the village where residents sit: sitting by the water is not a hazard
  for(const line of ['물가 옆에 앉아도 돼?','강가 옆에 앉아도 돼?','호숫가에 앉자'])assert.ok(!/위험|아슬|안전/.test((await say('mugi',line)).text||''),line);
  for(const line of ['그냥 앉아 있자','같이 앉자'])assert.ok(!careOrWarn.test((await say('mugi',line)).text||''),line);
  // thin or thick said of the road or the air is not echoed back as a thick road
  for(const id of all)for(const line of ['이 길 되게 얇다','이 길 얇네','여기 길 진짜 두껍다','이 하늘 얇다']){
    const r=await say(id,line);
    assert.ok(!/두껍네|얇네/.test(r?.text||''),id+' '+line+' => '+r?.text);
  }
  assert.ok(!/두껍네/.test((await say('mugi','이 벽 얇네')).text||''));
  console.log('PASS field round 2: leave to sit or read, no-seat offers, a remark on what the resident uses, quiet doing together, a stone in hand and its level, a tease about the signature item, a held-up plant.');
})().catch(e=>{console.error(e);process.exit(1);});
