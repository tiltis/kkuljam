// Things: one record and one place for whatever the player picks, carries, puts down or gives away,
// and which seat or thing a sentence means. Run with Node. All input is synthetic.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const cast=[['mugi','무기'],['nabi','나비'],['dori','도리'],['bami','밤이'],['podo','포도'],['bibi','비비'],['nunu','누누'],['tori','토리'],['dot','도트'],['sori','소리'],['miyu','미유'],['jadu','자두']].map(([id,name])=>({id,name}));
const labels={cone:'솔방울',pebble:'물결무늬 돌',mint:'박하 잎',snowflower:'눈꽃송이',petal:'흩날린 꽃잎',acorn:'도토리',melon:'참외',tea:'박하차',press:'꽃갈피'};
const window={
  KkuljamCompanions:{list:cast},
  KkulVillageCraft:{labels,gathering:world=>({mint:{place:'garden',x:76,y:87},cone:{place:'forest',x:76,y:139},[world.find]:{place:'garden',x:84,y:104}}),drawItem(){}},
  KkulIsland:{passable:()=>true,stand:(p,x,y)=>({x,y}),features:p=>p==='garden'?[{id:'border-west',x:8,y:150,width:58,height:34},{id:'border-east',x:122,y:140,width:56,height:36}]:[]}
};
vm.runInNewContext(app('village-things.js'),{window,console});
const T=window.KkulThings;
// values made inside the module belong to another realm; compare them by content
const same=(a,b,m)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b,m);
let n=0;const ok=(name,fn)=>{fn();n++;};
const room=()=>({bag:[],things:[],garden:['daisy',null,'violet',null]});
const places=r=>r.things.map(t=>t.id+':'+t.at+(t.to?'>'+t.to:'')).join(' ');
const once=r=>{const ids=r.things.map(t=>t.id);assert.equal(new Set(ids).size,ids.length,'a record appears twice');};

ok('one flower, one place: picked, carried, put down, taken up, given',()=>{
  const r=room();
  const a=T.pick(r,{kind:'snowflower',place:'garden'},'2026-12-08');
  assert.equal(a.at,'hand');same(r.bag,[]);assert.equal(T.held(r),a);
  assert.equal(T.pick(r,{kind:'snowflower',place:'garden'},'2026-12-08'),null,'the hand holds one thing');
  T.put(r,'home',120,96);assert.equal(places(r),'t1:home');assert.equal(T.held(r),null);same(r.bag,[]);
  T.lift(r,'t1');assert.equal(places(r),'t1:hand');
  T.give(r,'tori','2026-12-08','t1');assert.equal(places(r),'t1:with>tori');assert.equal(T.keptBy(r,'tori').length,1);assert.equal(T.keptBy(r,'bami').length,0);
  assert.equal(T.placedAt(r,'home').length,0,'given away means no longer in my room');once(r);
});
ok('the pocket list and the records agree after every move',()=>{
  const r=room();
  T.pick(r,{kind:'snowflower',place:'garden'},'d');T.stow(r);
  same(r.bag,['snowflower']);assert.equal(places(r),'t1:pocket');
  T.pick(r,{kind:'acorn',place:'garden'},'d');T.stow(r);
  same(r.bag,['snowflower','acorn']);
  const out=T.take(r,'snowflower');assert.equal(out.id,'t1');same(r.bag,['acorn']);assert.equal(places(r),'t1:hand t2:pocket');
  assert.equal(T.take(r,'acorn'),null,'cannot take a second thing into a full hand');once(r);
});
ok('older code that only knows the flat pocket list stays consistent',()=>{
  const r=room();
  r.bag.push('cookie','cookie','mint');T.reconcile(r);            // pushed by the oven, the 3D village, a resident
  assert.equal(r.things.filter(t=>t.at==='pocket').length,3);
  r.bag.splice(r.bag.indexOf('cookie'),1);T.reconcile(r);          // eaten or spent at a workbench
  assert.equal(r.things.filter(t=>t.kind==='cookie').length,1);assert.equal(r.things.filter(t=>t.kind==='mint').length,1);
  T.reconcile(r);T.reconcile(r);assert.equal(r.things.length,2,'reconciling twice changes nothing');once(r);
});
ok('a saved room comes back as it was, and a damaged one is tidied, never doubled',()=>{
  const r=room();
  T.pick(r,{kind:'snowflower',place:'garden'},'2026-12-08');T.put(r,'home',120,96);
  T.pick(r,{kind:'snowflower',place:'garden'},'2026-12-08');T.give(r,'bami','2026-12-08','t2');
  T.pick(r,{kind:'acorn',place:'garden'},'2026-12-08');
  const back=T.restore(JSON.parse(JSON.stringify(r.things)));
  same(back.map(t=>[t.id,t.kind,t.at,t.to||'',t.x||0]),[['t1','snowflower','home','',120],['t2','snowflower','with','bami',0],['t3','acorn','hand','',0]]);
  const bad=T.restore([{id:'t1',kind:'snowflower',at:'hand'},{id:'t1',kind:'snowflower',at:'home',x:1,y:1},{id:'t2',kind:'acorn',at:'hand'},
    {id:'x',kind:'acorn',at:'hand'},{id:'t3',kind:'nothing',at:'pocket'},{id:'t4',kind:'acorn',at:'home'},{id:'t5',kind:'acorn',at:'with',to:'../x'},null]);
  same(bad.map(t=>t.id+':'+t.at),['t1:hand','t2:pocket'],'same id twice, two in the hand, unknown kinds and broken places are dropped or moved');
});
ok('a transfer survives scrapbook deletion and cannot be reclaimed, replayed or applied to a different item',()=>{
  const r=room();
  for(const kind of ['snowflower','acorn','pebble','book']){
    const item=T.pick(r,{kind,place:'garden'},'d');
    assert.equal(T.give(r,'tori','d','wrong'),null);assert.equal(T.held(r).owner,'player');
    assert.equal(T.give(r,'tori','d',item.id).owner,'tori');
    assert.equal(T.give(r,'tori','d',item.id),null);assert.equal(T.lift(r,item.id),null);
  }
  assert.equal(r.exchanges.length,4);assert.equal(T.reclaim,undefined);
  const back={things:T.restore(r.things.map(x=>({...x,owner:undefined,memory:'deleted-entry'})))};
  back.exchanges=T.restoreExchanges([],back.things);
  same(T.keptBy(back,'tori').map(x=>x.kind),['snowflower','acorn','pebble','book']);
  assert.equal(back.exchanges.length,4);assert.equal(T.keptBy(back,'tori')[0].memory,undefined);
});
ok('made things kept in the old list of their own become ordinary records, each once',()=>{
  const r={bag:['cone'],things:[],craft:{placed:[{id:'cone',area:'home',x:90,y:95},{id:'pebble',area:'garden',x:60,y:150},{id:'nothing',x:1,y:1}],book:-1}};
  assert.equal(T.adopt(r),2);T.reconcile(r);
  same(r.things.map(t=>[t.kind,t.at,t.x||0]).sort(),[['cone','home',90],['cone','pocket',0],['pebble','garden',60]]);
  same(r.craft.placed.map(p=>p.id),['nothing'],'what is not a known thing is left where it was');
  assert.equal(T.adopt(r),0,'adopting again adds nothing');once(r);
});
ok('three blooms in the garden, each its own thing; mint and the forest find are not multiplied',()=>{
  const w=T.wild('garden',{find:'snowflower'});
  same(w.map(s=>s.id),['find-snowflower','find-snowflower-b','find-snowflower-c','find-border-west','find-border-east'],'three on the grass and one at the front of each round bed');
  assert.ok(w.every(s=>/^(find|hello)-[a-z-]+$/.test(s.id)),'ids survive the saved list of today\'s picks');
  assert.equal(new Set(w.map(s=>s.x+','+s.y)).size,5);same(w.filter(s=>s.bed).map(s=>[s.bed,s.x,s.y]),[['border-west',37,179],['border-east',150,171]]);
  same(T.wild('forest',{season:'겨울'}).map(s=>s.kind),['acorn']);
  same(T.wild('forest',{season:'여름'}).map(s=>s.kind),['acorn','berry']);
  assert.ok(T.wild('shore',{}).some(s=>s.kind==='shell'));
  const r=room(),gone=new Set(['find-snowflower-b']);
  const objs=T.objects('garden',{find:'snowflower'},r,gone);
  same(objs.map(o=>o.id),['find-snowflower-c','plot-0','plot-2'],'the picked bloom is gone, the first one stays with the craft list, a bed bloom is reached through its bed, planted beds are things');
  assert.equal(T.draws('garden',{find:'snowflower'},'snowflower'),true);assert.equal(T.draws('garden',{find:'snowflower'},'mint'),false);
});
ok('what was put down or given shows up as an object where it is, and nowhere else',()=>{
  const r=room();
  T.pick(r,{kind:'snowflower',place:'garden'},'d');T.put(r,'home',120,96);
  T.pick(r,{kind:'snowflower',place:'garden'},'d');T.give(r,'tori','d','t2');
  same(T.objects('home',{find:'x'},r,new Set()).map(o=>o.id),['thing-t1']);
  same(T.objects('house:tori',{find:'x'},r,new Set()).map(o=>o.id),['kept']);
  same(T.objects('house:bami',{find:'x'},r,new Set()),[]);
  assert.notEqual(T.stamp('home',{things:r.things}),T.stamp('home',{things:[]}),'the cached picture of the room is redrawn');
});
ok('every resident has its own words for a flower, and they differ by occasion',()=>{
  const seen=new Set();
  for(const {id} of cast)for(const how of ['show','give','home','kept']){
    const line=T.reaction(id,'snowflower',how).text;assert.ok(line&&line.length>3,id+' '+how);seen.add(line);
  }
  assert.equal(seen.size,48);
  assert.ok(T.reaction('tori','acorn','give').text);assert.ok(T.reaction('bibi','pebble','kept').text.includes('물결무늬 돌'));
  assert.ok(T.likes('mugi','snowflower')&&!T.likes('tori','snowflower')&&T.likes('tori','acorn'),'by taste, not everyone');
});

// ---- sentences ----------------------------------------------------------------------------------------------
const P=text=>T.parse(text,{resident:'tori'});
ok('who is asked to do what',()=>{
  let i=P('토리야, 저 초록 의자에 앉아 봐.');
  assert.equal(i.act,'sit');assert.equal(i.actor,'resident');assert.equal(i.target.kind,'chair');assert.equal(i.target.tone,'sage');assert.equal(i.request,true);
  i=P('우리 깔개에 같이 앉자.');assert.equal(i.actor,'both');assert.equal(i.target.kind,'rug');assert.equal(i.request,true);
  i=P('토리야, 내 옆에 앉아.');assert.equal(i.target.beside,true);assert.equal(i.request,true);
  i=P('저 의자에 앉아도 돼?');assert.equal(i.actor,'me');assert.equal(i.request,true);
  i=P('이 의자 말고 창문 옆 의자.');assert.equal(i.corrects,true);assert.equal(i.target.kind,'chair');same([...i.target.words],['창문']);assert.equal(i.not.kind,'chair');assert.equal(i.request,true);
  i=P('이 꽃 토리한테 주고 싶어.');assert.equal(i.act,'give');assert.equal(i.target.group,'flower');assert.equal(i.request,true);
  i=P('이 꽃 좀 봐.');assert.equal(i.act,'show');
  for(const text of ['이 책 보여 줄게','사진 보여 줄래?','이 도토리 보여줘'])assert.equal(P(text).act,'show');
  // shapes an unseen set showed were misread
  i=P('나 의자에 앉을게.');assert.deepEqual([i.act,i.actor,i.request],['sit','me',true]);
  i=P('의자에 앉아서 쉬어.');assert.deepEqual([i.act,i.actor,i.request],['sit','resident',true]);
  i=P('이 꽃 받아.');assert.deepEqual([i.act,i.request],['give',true]);
  i=P('의자에 앉지 말고 깔개에 앉아.');assert.deepEqual([i.act,i.target.kind,i.not.kind,i.request],['sit','rug','chair',true]);
});
ok('a remark, a refusal and a past event are not requests',()=>{
  for(const text of ['그 의자 예쁘지 않아?','저 의자 색이 예쁘다','저 의자 앉기 편해 보여','아까 저 의자에 앉았어','거기 앉지 마','나 안 앉을래','어제 밤이한테 꽃 줬어','엄마가 여기 앉으라고 했어',
    '저 의자엔 보통 누가 앉아?','의자에 앉는 거 좋아해?','저 벤치는 앉는 사람이 없네','이 꽃 누가 줬어?'])
    assert.equal(!!P(text)?.request,false,text);
  assert.equal(P('그 의자 예쁘지 않아?').act,'');
});
const seats=[{id:'chair',kind:'chair',tone:'sage',label:'읽는 의자',where:['창','창문','창가'],x:20,y:67,capacity:1,free:1},
  {id:'rug',kind:'rug',tone:'sage',label:'짠 깔개',x:96,y:89,capacity:2,free:2}];
const R=(text,list=seats,ctx={position:{x:90,y:95}})=>T.resolve(P(text),list,ctx);
ok('the seat that was named is the seat that is meant',()=>{
  assert.equal(R('토리야, 저 초록 의자에 앉아 봐.').thing.id,'chair');
  assert.equal(R('우리 깔개에 같이 앉자.').thing.id,'rug','the rug is nearer, the chair was not asked for');
  assert.equal(R('토리야, 저 의자에 앉아 봐.',seats,{position:{x:96,y:95}}).thing.id,'chair','standing on the rug does not turn a chair into the rug');
  assert.equal(R('창문 옆 의자에 앉아 봐.').thing.id,'chair');
});
ok('missing, one of several, and the only one: nothing else is picked in its place',()=>{
  const red=R('저 빨간 의자에 앉아 봐.');assert.equal(red.missing,true);assert.equal(red.thing,undefined);assert.equal(P('저 빨간 의자에 앉아 봐.').target.toneWord,'빨간');
  assert.equal(R('벤치에 앉자.').missing,true);
  const two=[{id:'b1',kind:'bench',label:'벤치',x:40,y:80,free:2,capacity:2},{id:'b2',kind:'bench',label:'벤치',x:150,y:80,free:2,capacity:2}];
  const which=R('우리 벤치에 앉자.',two);assert.equal(which.ambiguous.length,2);assert.equal(which.thing,undefined);
  assert.equal(R('왼쪽 벤치에 앉자.',two).thing.id,'b1');assert.equal(R('오른쪽 벤치에 앉자.',two).thing.id,'b2');
  assert.equal(R('이 벤치 말고 저 벤치에 앉자.',two,{position:{x:50,y:90}}).thing.id,'b2','the near one was turned down');
  assert.equal(R('이 벤치 말고 저 벤치에 앉자.',two,{position:{x:50,y:90},last:'b2'}).thing.id,'b1','the one just used was turned down');
  assert.equal(R('이 의자 말고 창문 옆 의자.').onlyOne,true,'the chair that was turned down is the only chair');
  assert.equal(R('여기 말고 저 의자에 앉자.').thing.id,'chair','a place that was turned down takes no seat away');
  // two chairs, the one by the door was just used: turning it down leaves the one by the window, which is then named
  const pair=[{id:'door',kind:'chair',label:'문 옆 의자',x:90,y:100,free:1,capacity:1},{id:'window',kind:'chair',label:'창가 의자',where:['창'],x:20,y:67,free:1,capacity:1}];
  assert.equal(R('이 의자 말고 창문 옆 의자에 앉아 줘.',pair,{position:{x:90,y:95},last:'door'}).thing.id,'window');
  for(const rejected of ['왼쪽','창가'])assert.equal(R(rejected+' 의자 말고 다른 의자에 앉아.',pair,{tapped:'door'}).thing.id,'door');
  assert.equal(R('이 의자 말고 창문 옆 의자에 앉아 줘.',pair,{position:{x:90,y:95}}).thing.id,'window','without a seat just used, the nearest one is the one turned down');
  assert.equal(R('이 의자 말고 저 의자에 앉아 줘.',pair,{position:{x:25,y:70},last:'window'}).thing.id,'door');
  assert.equal(R('의자에 앉지 말고 깔개에 앉아.').thing.id,'rug');
  const tones=[{id:'c1',kind:'chair',tone:'sage',label:'의자',x:40,y:80,free:1,capacity:1},{id:'c2',kind:'chair',tone:'plum',label:'의자',x:60,y:80,free:1,capacity:1}];
  assert.equal(R('보라색 의자에 앉아 봐.',tones).thing.id,'c2');assert.equal(R('초록 의자에 앉아 봐.',tones).thing.id,'c1');
});
ok('who is on a seat is read from where the figures really are',()=>{
  const objects=[{id:'chair',label:'읽는 의자',tone:'sage',seatKind:'chair',x:20,y:67,seats:[{kind:'chair',x:20,y:81,pair:[{x:20,y:81}]}]},
    {id:'rug',label:'짠 깔개',tone:'sage',seatKind:'rug',x:96,y:89,seats:[{kind:'rug',x:96,y:89,pair:[{x:83,y:89},{x:109,y:89}]}]},{id:'lamp',label:'독서등',x:180,y:51}];
  const s=T.seating(objects,[{id:'bami',x:21,y:80},{id:'tori',x:84,y:90}],['tori']);
  same(s.map(x=>[x.id,x.kind,x.capacity,x.free,x.sitters.join()]),[['chair','chair',1,0,'bami'],['rug','rug',2,2,'']],'the one who is being asked does not block its own seat');
  same(T.seating(objects,[{id:'tori',x:108,y:88,seat:false}])[1].sitters,[],'standing on the rug is not sitting on it');
  same(T.seating(objects,[{id:'tori',x:108,y:88,seat:true}])[1].sitters,['tori']);
  const home=T.homeSeats({chair:{x:160,y:80,dir:0,tone:'plum'},rug:{x:96,y:89,dir:0,tone:'sage'}});
  same(home.map(h=>[h.id,h.tone,h.seats[0].pair.length,h.seats[0].x]),[['chair','plum',1,160],['rug','sage',2,96]],'a moved chair is a seat where it now stands');
});
console.log('things: '+n+' groups passed');
