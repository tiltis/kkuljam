// Lines from real play on 2026-12-14 that were answered "그건 나도 몰라" or accepted with nothing to do.
// The patterns are read out of the app files themselves. Run: node dialogue/test_play_1214.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const app=file=>fs.readFileSync(path.join(__dirname,'../앱_웹시제품',file),'utf8');
const turn=app('talk-turn.js'),talk=app('neighbor-talk.js');
const literal=name=>{const m=turn.match(new RegExp('const '+name+' = (/.*/[a-z]*);'));assert.ok(m,name+' is in talk-turn.js');return eval(m[1]);};

// 1. wanting to try something is not missing someone
const heavy=literal('heavyBase');
for(const line of ['나도 배 접어보고 싶어, 어떻게 해?','해 보고 싶어','먹어 보고 싶다','나도 만들어 보고 싶어'])assert.ok(!heavy.test(line),'not a heavy line: '+line);
for(const line of ['엄마 보고 싶어','네가 보고 싶어','너무 보고 싶다','할머니가 보고 싶어서 울었어'])assert.ok(heavy.test(line),'still a heavy line: '+line);

// 2. asked how it feels, the resident tells; said about the player's own mood, it is left to the listening path
const mood=literal('moodAskRe'),mine=literal('mineRe');
for(const line of ['오늘 기분 어때','기분은 좀 어때','요즘 어때','잘 지냈어','별일 없지'])assert.ok(mood.test(line)&&!mine.test(line),'a question about the resident: '+line);
for(const line of ['나 오늘 기분 좋아','내 기분 어때 보여','기분이 안 좋아','기분 좋다'])assert.ok(!mood.test(line)||mine.test(line),'not a question about the resident: '+line);

// 3. asked how to do what the resident is doing
const how=literal('howAskRe'),notTheirs=literal('notTheirsRe');
for(const line of ['나도 배 접어보고 싶어, 어떻게 해','종이배 어떻게 접어','이거 어떻게 하는 거야','쿠키 굽는 법 궁금해'])assert.ok(how.test(line)&&!notTheirs.test(line),'how to: '+line);
for(const line of ['숙제 어떻게 해','회사에서 어떻게 하면 좋을까','비밀번호 어떻게 바꿔'])assert.ok(notTheirs.test(line),'the player\'s own matter: '+line);
// every resident has its own lines
const ids=['mugi','bami','nabi','dori','tori','nunu','bibi','dot','podo','sori','miyu','jadu'];
for(const table of ['moodLine','howLine']){
  const at=turn.indexOf('const '+table+' = {'),block=turn.slice(at,turn.indexOf('};',at));
  for(const id of ids)assert.ok(new RegExp('\\b'+id+':').test(block),table+' has '+id);
}

// 4. going somewhere in the village together is a walk that can really be started
const m=talk.match(/\['walk',new RegExp\('((?:[^'\\]|\\.)*)'/);assert.ok(m,'the walk pattern is in neighbor-talk.js');
const ends='(?<!니)(?:까|자|래)(?=[.!~ㅋㅎ]*\\s*$|[?？])';
const walk=new RegExp(eval("'"+m[1]+"'").replace(/'\+ends\+'/g,ends));
for(const line of ['같이 선착장 가서 배 띄우자','호수 가 볼래?','광장 같이 가자','꽃밭에 갈까?'])assert.ok(walk.test(line),'a walk together: '+line);
for(const line of ['집에 갈래','학교 가자','회사 가야 해'])assert.ok(!walk.test(line),'not a walk in the village: '+line);
console.log('PASS play 1214: trying is not missing, mood and how-to are answered by all twelve, going somewhere together is a walk');
