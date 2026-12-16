/* Sleep records that come in from a health app.
   A web page cannot read Samsung Health or Apple Health by itself, so there are two real ways in:
   1) Galaxy: the Android app reads Health Connect after the system permission window and hands the nights
      back in the address fragment. A fragment stays on the phone and is never sent to a server.
   2) iPhone: the file the Health app exports (the whole zip, or the xml inside it) is read here, on this device. */
(function(){
'use strict';
var SLEEP='HKCategoryTypeIdentifierSleepAnalysis';
var PENDING='kkuljam.health.link.pending.v1';

/* ---------- zip, read in place without unpacking the whole file ---------- */
function u16(v,o){return v.getUint16(o,true)}
function u32(v,o){return v.getUint32(o,true)}
function u64(v,o){return v.getUint32(o,true)+v.getUint32(o+4,true)*4294967296}
function view(file,from,to){return file.slice(from,to).arrayBuffer().then(function(b){return new DataView(b)})}

async function zipEntries(file){
  var tailFrom=Math.max(0,file.size-66000),tail=await view(file,tailFrom,file.size),at=-1;
  for(var i=tail.byteLength-22;i>=0;i--)if(u32(tail,i)===0x06054b50){at=i;break}
  if(at<0)throw new Error('zip');
  var count=u16(tail,at+10),size=u32(tail,at+12),start=u32(tail,at+16);
  if(at>=20&&u32(tail,at-20)===0x07064b50){
    var where=u64(tail,at-12),big=await view(file,where,where+56);
    if(big.byteLength>=56&&u32(big,0)===0x06064b50){count=u64(big,32);size=u64(big,40);start=u64(big,48)}
  }
  var dir=await view(file,start,start+size),out=[],p=0,utf=new TextDecoder('utf-8');
  for(var n=0;n<count&&p+46<=dir.byteLength;n++){
    if(u32(dir,p)!==0x02014b50)break;
    var method=u16(dir,p+10),packed=u32(dir,p+20),plain=u32(dir,p+24),nameLen=u16(dir,p+28),
        extraLen=u16(dir,p+30),noteLen=u16(dir,p+32),offset=u32(dir,p+42);
    var name=utf.decode(new Uint8Array(dir.buffer,dir.byteOffset+p+46,nameLen));
    var q=p+46+nameLen,end=q+extraLen;
    while(q+4<=end){
      var id=u16(dir,q),len=u16(dir,q+2),r=q+4;
      if(id===1){
        if(plain===0xffffffff){plain=u64(dir,r);r+=8}
        if(packed===0xffffffff){packed=u64(dir,r);r+=8}
        if(offset===0xffffffff){offset=u64(dir,r)}
      }
      q+=4+len;
    }
    out.push({name:name,method:method,packed:packed,plain:plain,offset:offset});
    p=end+noteLen;
  }
  return out;
}
async function entryStream(file,entry){
  var head=await view(file,entry.offset,entry.offset+30);
  if(head.byteLength<30||u32(head,0)!==0x04034b50)throw new Error('zip');
  var from=entry.offset+30+u16(head,26)+u16(head,28),body=file.slice(from,from+entry.packed);
  if(entry.method===0)return body.stream();
  if(entry.method!==8)throw new Error('zip');
  if(typeof DecompressionStream!=='function')throw new Error('inflate');
  var inflate;
  try{inflate=new DecompressionStream('deflate-raw')}catch(e){throw new Error('inflate')}
  return body.stream().pipeThrough(inflate);
}
/* The record file is export.xml; a phone set to Korean names it 내보내기.xml. The clinical file (_cda) is not it. */
function recordFile(entries){
  var xml=entries.filter(function(e){return /\.xml$/i.test(e.name)&&!/_cda\.xml$/i.test(e.name)});
  var named=xml.filter(function(e){return /(^|\/)(export|내보내기)\.xml$/i.test(e.name.normalize('NFC'))});
  return (named.length?named:xml).sort(function(a,b){return b.plain-a.plain})[0]||null;
}

/* ---------- Apple Health records ---------- */
function attr(tag,name){
  var at=tag.indexOf(' '+name+'="');
  if(at<0)return '';
  var from=at+name.length+3,to=tag.indexOf('"',from);
  return to<0?'':tag.slice(from,to);
}
// the clock as it was written on the phone, kept as it reads
function wall(text){
  var m=/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(text);
  return m?Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]):null;
}
function keep(tag,rows,since){
  if(attr(tag,'type')!==SLEEP)return;
  var value=attr(tag,'value'),kind=/Asleep/.test(value)?'asleep':/InBed/.test(value)?'bed':'';
  if(!kind)return;
  var from=wall(attr(tag,'startDate')),to=wall(attr(tag,'endDate'));
  if(from===null||to===null||to<=from||to<since)return;
  rows.push([from,to,kind]);
}
async function scan(stream,total,progress,since){
  var reader=stream.getReader(),decoder=new TextDecoder('utf-8'),carry='',rows=[],seen=0,shown=-1;
  for(;;){
    var step=await reader.read();
    if(step.done)break;
    seen+=step.value.byteLength;
    var text=carry+decoder.decode(step.value,{stream:true}),from=0;
    for(;;){
      var hit=text.indexOf(SLEEP,from);
      if(hit<0)break;
      var close=text.indexOf('>',hit);
      if(close<0)break;
      var open=text.lastIndexOf('<Record',hit);
      if(open>=from)keep(text.slice(open,close+1),rows,since);
      from=close+1;
    }
    // a tag cut in half by the chunk edge waits for the rest
    var last=text.lastIndexOf('<');
    carry=last>=0&&text.indexOf('>',last)<0?text.slice(last):'';
    if(progress&&total){
      var part=Math.min(99,Math.floor(seen/total*100));
      if(part!==shown){shown=part;progress(part)}
    }
  }
  return rows;
}
function joined(list){
  var out=[];
  list.sort(function(a,b){return a[0]-b[0]}).forEach(function(x){
    var l=out[out.length-1];
    if(l&&x[0]<=l[1])l[1]=Math.max(l[1],x[1]);else out.push([x[0],x[1]]);
  });
  return out;
}
// pieces less than an hour apart belong to one night
function sessions(list){
  var out=[];
  joined(list).forEach(function(x){
    var l=out[out.length-1];
    if(l&&x[0]-l.to<=3600000){l.to=x[1];l.asleep+=x[1]-x[0]}
    else out.push({from:x[0],to:x[1],asleep:x[1]-x[0]});
  });
  return out;
}
/* One night per morning: the longest stretch that ends on that date. A night with sleep stages counts the time
   asleep; a phone without a watch only knows the time in bed, so that night has no asleep minutes. */
function nightsFrom(rows,today){
  var byDate={};
  function take(kind,staged){
    sessions(rows.filter(function(r){return r[2]===kind})).forEach(function(s){
      var length=s.to-s.from;
      if(length<30*60000||length>20*3600000)return;
      var end=new Date(s.to),day0=Date.UTC(end.getUTCFullYear(),end.getUTCMonth(),end.getUTCDate());
      var key=end.toISOString().slice(0,10),old=byDate[key];
      if(key>today||old&&(old.staged&&!staged||old.staged===staged&&old.length>=length))return;
      byDate[key]={date:key,onset:Math.round((s.from-day0)/60000),wake:end.getUTCHours()*60+end.getUTCMinutes(),awake:null,
        asleepMinutes:staged?Math.round(s.asleep/60000):null,from:'apple',length:length,staged:staged};
    });
  }
  take('asleep',true);take('bed',false);
  return Object.keys(byDate).sort().slice(-60).map(function(key){
    var night=byDate[key];delete night.length;delete night.staged;return night;
  });
}
function dayKey(date){
  return date.getFullYear()+'-'+('0'+(date.getMonth()+1)).slice(-2)+'-'+('0'+date.getDate()).slice(-2);
}
/* Reads the export on this device and gives back the nights of the last 90 days. Errors carry one word:
   zip (not a readable export), inflate (this browser cannot unpack), none (no sleep record inside). */
async function appleFile(file,progress){
  var now=new Date(),today=dayKey(now),since=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-90*86400000;
  var stream,total;
  if(/\.xml$/i.test(file.name)){stream=file.stream();total=file.size}
  else{
    var entry=recordFile(await zipEntries(file));
    if(!entry)throw new Error('zip');
    stream=await entryStream(file,entry);total=entry.plain;
  }
  var nights=nightsFrom(await scan(stream,total,progress,since),today);
  if(!nights.length)throw new Error('none');
  return nights;
}

/* ---------- nights handed back by the Android app ---------- */
function onGalaxy(){return /Android/i.test(navigator.userAgent)}
function word(){
  var bytes=new Uint8Array(12),out='';
  crypto.getRandomValues(bytes);
  bytes.forEach(function(b){out+='abcdefghijklmnopqrstuvwxyz0123456789'[b%36]});
  return out;
}
/* The address that opens the app. The word is remembered so that only an answer to this request is taken
   without asking; the page comes back to this same address when the app is not on the phone. */
function appAddress(){
  var code=word(),back=location.href.split('#')[0]+'#health=noapp';
  try{localStorage.setItem(PENDING,JSON.stringify({code:code,at:Date.now()}))}catch(e){}
  return 'intent://link?n='+code+'#Intent;scheme=kkuljam;package=kr.kkuljam;S.browser_fallback_url='+encodeURIComponent(back)+';end';
}
function asked(code){
  try{
    var kept=JSON.parse(localStorage.getItem(PENDING));
    return !!kept&&typeof code==='string'&&kept.code===code&&Date.now()-kept.at<30*60000;
  }catch(e){return false}
}
function settled(){try{localStorage.removeItem(PENDING)}catch(e){}}
/* Takes what the app left in the address and wipes it from the address bar and the history entry.
   Gives null when there is nothing, or {kind:'noapp'|'empty'|'nights', nights, asked}. */
function arrival(today){
  var m=/^#health=([A-Za-z0-9_-]+)$/.exec(location.hash);
  if(!m)return null;
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  if(m[1]==='noapp'||m[1]==='empty')return {kind:m[1]};
  try{
    var bin=atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),bytes=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    var data=JSON.parse(new TextDecoder('utf-8').decode(bytes));
    if(!data||data.v!==1||!Array.isArray(data.nights))return null;
    var seen={},nights=[];
    data.nights.slice(-60).forEach(function(row){
      if(!Array.isArray(row))return;
      var date=row[0],onset=row[1],wake=row[2],asleep=row[3];
      if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today||seen[date])return;
      var parsed=new Date(date+'T12:00:00Z');
      if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date)return;
      if(!Number.isInteger(onset)||onset< -1440||onset>=1440||!Number.isInteger(wake)||wake<0||wake>=1440||wake<=onset)return;
      seen[date]=true;
      nights.push({date:date,onset:onset,wake:wake,awake:null,
        asleepMinutes:Number.isInteger(asleep)&&asleep>=0&&asleep<=wake-onset?asleep:null,from:'samsung'});
    });
    nights.sort(function(a,b){return a.date.localeCompare(b.date)});
    return nights.length?{kind:'nights',nights:nights,asked:asked(data.n)}:{kind:'empty'};
  }catch(e){return null}
}

window.KkulHealthLink={appleFile:appleFile,nightsFrom:nightsFrom,onGalaxy:onGalaxy,appAddress:appAddress,arrival:arrival,settled:settled};
})();
