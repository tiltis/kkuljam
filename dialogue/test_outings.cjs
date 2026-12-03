// Exercise public DM and world APIs together against a synthetic local save.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const values = new Map();
let now = new Date(2026, 7, 7, 14, 10).getTime();
let scene = null;
class WorldDate extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
  static now() { return now; }
}
const sandbox = vm.createContext({
  Date: WorldDate, URL, location:new URL('http://localhost'),
  addEventListener(){}, document:{addEventListener(){},hidden:false}, localStorage:{
    get length(){return values.size;}, key:i=>[...values.keys()][i],
    getItem:key=>values.get(key)??null, setItem:(key,value)=>values.set(key,value), removeItem:key=>values.delete(key)
  }
});
sandbox.window=sandbox;
const load = file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file+'.js'),'utf8'),sandbox,{filename:file});
['companions','village-island','village-world','village-memory','village-rhythm','village-life','village-dialogue'].forEach(load);
sandbox.KkulVillage={presence:()=>scene, refresh(){}, show(place,residentId){scene={place,residentId,action:'idle'};},
  joinActivity(id,activity){assert.equal(scene.residentId,id);scene.action=activity;return {ok:true};}};
const {KkulDialogue:dialogue,KkulWorldSocial:social,KkulKeepsakes:book,KkulWorld:world,KkulRhythm:rhythm}=sandbox;
const openCafe=world.snapshot();
assert.equal(openCafe.residents.find(r=>r.id==='sori').work,'cafe-tea');
const closedCafe=world.snapshot(new Date(2026,7,7,19,10));
assert(!closedCafe.residents.some(r=>r.work==='cafe-tea'));
for(const inside of ['cafe-room','home',...openCafe.residents.map(r=>'house:'+r.id)]){
  const gate=world.portal(inside);
  const door=world.layout(openCafe,gate.exterior).objects.find(o=>o.dest===inside);
  const exit=world.layout(openCafe,inside).objects.find(o=>o.id==='path');
  assert.deepEqual(door.approach,gate.outside,inside+' entrance');
  assert.equal(exit.dest,gate.exterior,inside+' exit');
  const path=world.walkRoute(inside,gate.inside,exit.approach);
  assert.deepEqual(path.at(-1),exit.approach,inside+' walk to exit');
}
const invitations=[
  ['같이 카페에 가서 차 마실래?','tea'],['커피 한 잔?','tea'],['우리 카페 갈랭 ㅎㅎ','tea'],['카페 ㄱㄱ?','tea'],
  ['커피 말고 홍차 마실까?','tea'],['차라도 한 잔 할까요?','tea'],['가만있기 뻐근한데, 한 바퀴 돌까?','walk'],
  ['같이 산책하자','walk'],['숲길로 같이 걸을래?','walk@forest'],['언덕에서 바람 좀 쐴까?','walk@hill'],
  ['같이 책방 갈래?','read'],['솔숲에서 책 한 쪽 같이 읽을까?','read@forest'],
  ['광장에서 우리 둘이 사진 찍자','photo@square'],['카페에서 셀카 한 컷 어때?','photo@cafe'],['꽃밭에서 같이 사진 찍고 싶어','photo']
];
for(const [line,key] of invitations)assert.equal(dialogue.grounding('bami',line)?.worldHint,key,line);
const controls=['카페 근처를 걸었었지','커피 냄새 좋다','동생이 같이 카페 가자고 했어',
  '친구가 산책하자고 했는데 나는 집에 왔어','산책 가지 말자','혼자 카페 갈래','오늘 커피는 안 마실래',
  '내일 만나서 커피 마실까?','만약 꽃밭에서 사진 찍자고 하면?','사진 좀 보여줘','우리 사진 볼래?',
  '읽을 책 하나 추천해볼래?','그 카페 사진집 어때?','사진 찍지 않을래','바쁜데 지금은 못 갈래'];
for(const line of controls)assert.equal(dialogue.grounding('bami',line)?.worldHint,undefined,line);
const previous={from:'me',kind:'text',id:'old/1',text:'아까 찻잔 카페를 지나쳤어.'};
const follow=dialogue.grounding('bami','그럼 거기서 한잔할까?',previous);
assert.equal(follow.worldHint,'tea');assert.equal(follow.references[0],previous.id);
assert.equal(dialogue.grounding('bami','그럼 거기서 한잔할까?')?.worldHint,undefined);
assert.equal(values.has('kkuljam.village.walk.v1'),false,'talk alone never books an outing');
for(const [resident,activity,place] of [['bami','tea','cafe'],['mugi','photo@square','square'],['podo','read@forest','forest'],['tori','walk','lake']]){
  const result=social.perform(resident,activity);assert.equal(result.ok,true);
  const state=social.context(resident);assert.equal(state.placeId,place);assert.equal(state.appointment,activity);
  const action=activity.split('@')[0];
  assert.equal(social.perform(resident,action+'-together').ok,false,'scene and resident must match');
  assert.equal(social.perform(resident,result.follow.id).ok,true);assert.equal(scene.place,place);
  assert.equal(social.perform(resident,action+'-together').ok,true);assert.equal(scene.action,action);
  assert.equal(social.perform(resident,action+'-together').ok,false,'an active activity has no duplicate join action');
}
assert.equal(social.perform('bami','meet@tea').ok,false,'an old invite cannot travel to a different meeting');
now+=46*60000;assert.equal(social.context('tori').appointment,undefined);
values.set('kkuljam.village.walk.v1',JSON.stringify({residentId:'bibi',start:now,end:now+45*60000}));
assert.equal(social.context('bibi').appointment,'walk','old saved walks keep their destination');
social.reset();rhythm.previewAt('2026-12-01T23:25:00','눈');
assert.equal(dialogue.grounding('bami',invitations[0][0]).worldHint,undefined);
assert.equal(social.perform('bami','tea').ok,false,'a stale offer must not create a nighttime meeting');
rhythm.previewAt('2026-12-01T14:10:00','맑음');assert(social.perform('bami','tea').ok);
assert.equal(social.context('bami').placeId,'cafe','season preview and wall-clock plan agree');
const moment=book.add({kind:'moment',resident:'bami',action:'tea',place:'cafe',from:'together'});
const other=book.add({kind:'photo',resident:'nabi',place:'cafe',from:'together'});
assert.equal(book.sharedMoment(other.id,'bami'),null);
now+=3000;
const day=world.snapshot(),pos=world.layout(day,'cafe').npcs.find(p=>p.id==='bami');
// The recall branch applies to an approaching, available resident. Exercise
// that encounter specifically instead of relying on a lucky random greeting.
day.residents.find(p=>p.id==='bami').work=null;
sandbox.KkulSocial={state:id=>id==='bami'?{...pos,id,place:'cafe'}:null,greet:()=>true,finishGreeting(){},closeField(){}};
sandbox.KkulJourney={outdoor:()=>true,project:()=>({visible:true})};
vm.runInContext('Math.random=()=>0.99',sandbox);
rhythm.enter(day,'cafe');
now+=3000;rhythm.tick(day,'cafe',pos,0,true,false);
now+=800;rhythm.tick(day,'cafe',pos,.8,true,false);
assert.equal(rhythm.notice.id,'bami');
assert.match(rhythm.notice.line,/같이 차 마셨/);
book.setPolicy({keepsakes:false});assert.doesNotMatch(rhythm.notice.line,/같이 차 마셨/);
book.setPolicy({keepsakes:true});book.forget(moment.id);assert.doesNotMatch(rhythm.notice.line,/같이 차 마셨/);
console.log('PASS '+invitations.length+' invitations, '+controls.length+' non-invitations, same-room reference, four checked meetings, stale/legacy/quiet/preview clocks, actual shared memory and consent/deletion.');
