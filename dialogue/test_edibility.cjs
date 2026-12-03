// Replay the actual rejected answer on each provider path without calling a model.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../앱_웹시제품/village-dialogue.js'), 'utf8');
const original = '레몬 달 모양이라니, 그거 먹으면 입안이 새콤달콤할 거야.';
async function verify(mode) {
  const device = mode === 'device';
  const resident = {id:'nabi',name:'나비',species:'고양이'};
  const window = {location:new URL(device?'https://appassets.androidplatform.net/':'http://localhost:48795/'),
    KkuljamCompanions:{list:[resident]}};
  let bubbles, requests=0, native=0;
  if(device)window.KkulPhoneModel={status:()=>'available',cancel(){},reply(id){
    native++;queueMicrotask(()=>window.receivePhoneDialogue(id,bubbles.join('\n')));}};
  vm.runInNewContext(src,{window,localStorage:{getItem:()=>device?null:mode},URL,AbortController,setTimeout,clearTimeout,
    fetch:async()=>{requests++;assert(!device);return {ok:true,json:async()=>({bubbles})};}});
  const d=window.KkulDialogue, room='dm/nabi', another='group/bami/nabi';
  const gen=async(words,lines,opts={},scope=room)=>{
    bubbles=lines;return d.generate(scope,'nabi',words,opts);
  };
  d.observe(room,'nabi','주방 집게에 냉장고 자석 세 개가 따라왔어.',[{from:'pal',text:'어, 줄 섰네.'}]);
  for(let i=0;i<8;i++)d.observe(room,'nabi','잠깐 다른 얘기 해도 돼?',[{from:'pal',text:'으응.'}]);
  const shape='두 개. 하나는 레몬 모양이고 하나는 달 모양이야.';
  let r=await gen(shape,[original]);
  assert.equal(r.provider,'object-grounded');assert.match(r.lines[0],/냉장고 자석/);assert(!r.lines.includes(original));
  r=await gen('도넛 모양 장난감이 하나 있어.',['한입 베어','물면 달겠다.']);
  assert.equal(r.provider,'object-grounded');assert.match(r.lines[0],/장난감/);
  r=await gen('색만 보면 꼭 레몬 같아.',['한 입 먹어 봐.']);
  assert.equal(r.provider,'object-grounded');assert.match(r.lines[0],/자석/);
  r=await gen('주황색 알갱이가 떨어져 있어.',['먹어 봐.']);assert.equal(r.provider,'object-grounded');
  r=await gen(shape,[original],{},another);assert(!r.lines.join(' ').includes('자석'));
  r=await gen('달 모양 쿠키를 구웠어.',['한 입 먹어 봐.']);assert.equal(r.provider,mode);
  const visit={workerId:'sori',recent:[{item:'tea',kind:'drink',makerId:'sori'}]};
  r=await gen('카운터에서 방금 받은 이 차 어때?',['한 모금 마셔 봐.'],{visit});assert.equal(r.provider,mode);
  r=await gen('자석으로 시간표를 붙였어.',['칠판 한쪽에 붙이니까 잘 보이겠다.']);assert.equal(r.provider,mode);
  r=await gen('차랑 같이 먹을 간식 추천해 줘.',['그 건전지도 먹어 봐.']);assert.equal(r.provider,'object-grounded');
  r=await gen('차랑 같이 먹을 간식 추천해 줘.',['뭔지 몰라도 그걸 한입 먹어 보자.']);assert.equal(r.provider,'object-grounded');
  assert(!d.foodReview('레몬 무늬 장난감이야.',[],'손잡이가 동그랗네.'));
  const offline=d.foodReview(shape,[{from:'me',text:'냉장고 자석 붙이고 있어.',id:'synthetic'}],original);
  assert.equal(offline.references[0],'synthetic');
  assert.equal(d.foodReview(shape,[{from:'pal',text:'냉장고 자석이야.'}],original).text.includes('자석'),false);
  if(device)assert(native>0&&requests===0);else assert(requests>0&&native===0);
  console.log('PASS', mode, 'magnet draft, toy across bubbles, unknown object, room isolation, verified tea, actual cookies, ordinary handling, candidate hazard, offline replacement provenance.');
}
(async()=>{for(const mode of ['local','cloud','device'])await verify(mode);})().catch(e=>{console.error(e);process.exitCode=1;});
