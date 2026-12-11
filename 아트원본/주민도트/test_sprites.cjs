// Pixel residents and the player's stamp, checked without a browser: the baked sheet equals what the masters draw,
// the soft outline does what it says, every pose and view draws, and the faces keep their promise (level eyes set apart).
// Run with Node. The canvas below is a small stand-in that only knows whole-pixel drawing; a fractional
// coordinate fails the test, because a blurred edge is never wanted in these sprites.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),zlib=require('node:zlib');
const appDir=path.join(__dirname,'../../앱_웹시제품'),app=file=>fs.readFileSync(path.join(appDir,file),'utf8');

function Canvas(){this.width=300;this.height=150;this.px=null;this.ctx=null;}
Canvas.prototype.pixels=function(){
  if(!this.px||this.px.length!==this.width*this.height*4)this.px=new Uint8ClampedArray(this.width*this.height*4);
  return this.px;
};
Canvas.prototype.getContext=function(){return this.ctx||(this.ctx=new Pen(this));};
function Pen(canvas){this.canvas=canvas;this.fillStyle='#000000';this.at=[0,0,1];this.kept=[];this.imageSmoothingEnabled=true;}
const whole=(...n)=>{for(const v of n)assert.ok(Number.isInteger(v),'whole pixels only, got '+n.join(','));};
Pen.prototype.save=function(){this.kept.push(this.at.slice());};
Pen.prototype.restore=function(){if(this.kept.length)this.at=this.kept.pop();};
Pen.prototype.translate=function(x,y){whole(x,y);this.at[0]+=x*this.at[2];this.at[1]+=y;};
Pen.prototype.scale=function(x,y){assert.ok((x===1||x===-1)&&y===1,'only a mirror is used');this.at[2]*=x;};
Pen.prototype.dot=function(x,y,r,g,b){
  const c=this.canvas,X=this.at[2]===1?this.at[0]+x:this.at[0]-x-1,Y=this.at[1]+y;
  if(X<0||Y<0||X>=c.width||Y>=c.height)return;
  const i=(Y*c.width+X)*4,p=c.pixels();p[i]=r;p[i+1]=g;p[i+2]=b;p[i+3]=255;
};
Pen.prototype.fillRect=function(x,y,w,h){
  whole(x,y,w,h);
  if(w<0){x+=w;w=-w;}if(h<0){y+=h;h=-h;}
  const m=/^#([0-9a-f]{6})$/i.exec(this.fillStyle);assert.ok(m,'plain hex colours only, got '+this.fillStyle);
  const v=parseInt(m[1],16),r=v>>16,g=v>>8&255,b=v&255;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.dot(x+i,y+j,r,g,b);
};
Pen.prototype.drawImage=function(src,...a){
  const [sx,sy,sw,sh,dx,dy,dw,dh]=a.length===2?[0,0,src.width,src.height,a[0],a[1],src.width,src.height]:a;
  whole(sx,sy,sw,sh,dx,dy,dw,dh);
  const s=src.pixels();
  for(let j=0;j<dh;j++)for(let i=0;i<dw;i++){
    const u=sx+Math.floor(i*sw/dw),v=sy+Math.floor(j*sh/dh);
    if(u<0||v<0||u>=src.width||v>=src.height)continue;
    const k=(v*src.width+u)*4;if(s[k+3])this.dot(dx+i,dy+j,s[k],s[k+1],s[k+2]);
  }
};
Pen.prototype.getImageData=function(x,y,w,h){
  assert.ok(x===0&&y===0&&w===this.canvas.width&&h===this.canvas.height);
  return {width:w,height:h,data:new Uint8ClampedArray(this.canvas.pixels())};
};
Pen.prototype.createImageData=function(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};};
Pen.prototype.putImageData=function(img,x,y){assert.ok(x===0&&y===0&&img.width===this.canvas.width);this.canvas.pixels().set(img.data);};

const document={createElement:tag=>{assert.equal(tag,'canvas');return new Canvas();},addEventListener(){}};
const window={addEventListener(){},dispatchEvent(){}};
const context={window,document,localStorage:{getItem:()=>null,setItem(){},removeItem(){}},console,
  location:{protocol:'file:'},CustomEvent:function(){}};
vm.runInNewContext(app('companions.js'),context);
vm.runInNewContext(app('avatar.js'),context);
const C=window.KkuljamCompanions,A=window.KkulAvatar,ids=C.list.map(p=>p.id);
assert.equal(ids.length,12);
assert.equal(ids.slice(10).join(),'miyu,jadu','new residents only at the end');
assert.equal(ids.slice(0,10).join(),'mugi,bami,nabi,dori,tori,nunu,bibi,dot,podo,sori','earlier columns never move');

function tile(draw){const c=new Canvas();c.width=c.height=32;draw(c.getContext('2d'));return c.pixels();}
const front=(id,pose)=>tile(ctx=>C.draw(ctx,id,0,0,pose));
const turned=(id,facing)=>tile(ctx=>C.drawActor(ctx,id,0,0,'awake',{facing,quiet:true}));
const filled=p=>{let n=0;for(let i=3;i<p.length;i+=4)if(p[i])n++;return n;};
const same=(a,b)=>a.every((v,i)=>v===b[i]);
const hex=(p,i)=>'#'+[p[i],p[i+1],p[i+2]].map(v=>v.toString(16).padStart(2,'0')).join('');

// 1. The outline: paint stays as painted, each empty pixel beside it takes a deeper tone of that paint, corners stay empty.
{
  const c=new Canvas();c.width=c.height=32;const ctx=c.getContext('2d');
  ctx.fillStyle='#fff0d6';ctx.fillRect(10,10,2,2);
  const out=C.softEdge(c).pixels(),at=(x,y)=>(y*32+x)*4;
  for(const [x,y] of [[10,10],[11,10],[10,11],[11,11]])assert.equal(hex(out,at(x,y)),'#fff0d6');
  const edge=[[9,10],[9,11],[12,10],[12,11],[10,9],[11,9],[10,12],[11,12]];
  for(const [x,y] of edge){
    assert.equal(out[at(x,y)+3],255,'outline at '+x+','+y);
    assert.ok(out[at(x,y)]<0xff*.6&&out[at(x,y)]>out[at(x,y)+2],'a darker, warm line');
  }
  for(const [x,y] of [[9,9],[12,9],[9,12],[12,12]])assert.equal(out[at(x,y)+3],0,'corner stays empty');
  assert.equal(filled(out),4+edge.length);
}

// 2. Every resident draws in three faces and from the side and from behind, and the drawings are not the same picture.
// Eye colours. Most residents have small dark dot eyes (Bibi's under a flat lid); Miyu and Jadu have big drawn eyes.
// Bibi's dot sits under a flat lid line, so his eye is the dot ink and the lid brown.
const eyeInk={nabi:['#423649'],bibi:['#4b3a41','#6e5048'],miyu:['#6a4cc0','#9a7ff0','#cdbcff','#1f1640'],jadu:['#8a5236','#c98a5a','#2b1a1a']};
for(const id of ids){
  const awake=front(id,'awake'),happy=front(id,'happy'),sleep=front(id,'sleep'),right=turned(id,'right'),back=turned(id,'up');
  for(const [name,p] of [['awake',awake],['happy',happy],['sleep',sleep],['right',right],['back',back]])
    assert.ok(filled(p)>=200,id+' '+name+' is drawn ('+filled(p)+' pixels)');
  assert.ok(!same(awake,happy)&&!same(awake,sleep)&&!same(happy,sleep),id+' has three different faces');
  assert.ok(!same(awake,right)&&!same(awake,back)&&!same(right,back),id+' has a side and a back');
  // 3. The face promise (CHARACTER_BIBLE): the eye shape is each resident's own, but every face keeps two open eyes
  // on the same rows, set well apart, below the top of the figure. Only the dot-eyed residents are held to the dot.
  const ink=eyeInk[id]||['#4b3a41'],eye=[];
  let top=32;
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const i=(y*32+x)*4;if(!awake[i+3])continue;top=Math.min(top,y);
    if(ink.includes(hex(awake,i)))eye.push([x,y]);
  }
  // The two eyes are split at the widest empty column gap between eye pixels (a face need not be centred).
  const cols=[...new Set(eye.map(([x])=>x))].sort((a,b)=>a-b);
  let cut=cols[0],widest=-1;
  for(let k=1;k<cols.length;k++){const g=cols[k]-cols[k-1];if(g>widest){widest=g;cut=cols[k-1];}}
  const left=eye.filter(([x])=>x<=cut),right2=eye.filter(([x])=>x>cut);
  assert.ok(left.length&&right2.length,id+' has two open eyes');
  const rowsOf=e=>[...new Set(e.map(([,y])=>y))].sort((a,b)=>a-b).join();
  assert.equal(rowsOf(left),rowsOf(right2),id+' eyes are level');
  const gap=Math.min(...right2.map(([x])=>x))-Math.max(...left.map(([x])=>x))-1;
  assert.ok(gap>=4,id+' eyes are set apart ('+gap+' between)');
  const mid=[...left,...right2].reduce((s,[,y])=>s+y,0)/(left.length+right2.length);
  assert.ok(mid>=top+(32-top)/4,id+' eyes sit below the top quarter of the figure');
  if(!eyeInk[id]||id==='nabi'){
    assert.equal(left.length+right2.length,10,id+' has two dot eyes of five dark pixels each');
    assert.equal(new Set([...left,...right2].map(([x])=>x)).size,4,id+' dot eyes are two pixels wide');
  }
  // From behind no eye shows.
  let seen=0;for(let i=0;i<back.length;i+=4)if(back[i+3]&&ink.includes(hex(back,i)))seen++;
  assert.equal(seen,0,id+' shows no eye from behind');
}

// Miyu walks in her own drawn frames, four for each way she faces, and looks where she walks.
{
  for(const facing of ['down','left','right','up']){
    const frames=[0,1,2,3].map(stride=>tile(ctx=>C.drawActor(ctx,'miyu',0,0,'awake',{facing,stride})));
    frames.forEach((p,k)=>assert.ok(filled(p)>=200,'miyu walk '+facing+' '+k+' is drawn'));
    assert.ok(!same(frames[0],frames[1])&&!same(frames[0],frames[2]),'miyu steps change from frame to frame ('+facing+')');
  }
  const nose=p=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4;if(p[i+3]&&hex(p,i)==='#f2a1c4')return x;}return -1;};
  const r=turned('miyu','right'),l=turned('miyu','left');
  assert.ok(nose(r)>=16&&nose(l)>=0&&nose(l)<16,'miyu faces the way she turns (nose at '+nose(r)+' and '+nose(l)+')');
  for(const stride of [0,1,2,3])assert.ok(nose(tile(ctx=>C.drawActor(ctx,'miyu',0,0,'awake',{facing:'left',stride})))<16,'miyu walks left facing left');
  // She keeps the face she has standing while she walks: pleased or asleep eyes do not open on each step.
  const openEye=p=>{for(let i=0;i<p.length;i+=4)if(p[i+3]&&hex(p,i)==='#9a7ff0')return true;return false;};
  for(const pose of ['happy','sleep'])for(const facing of ['down','left','right'])for(const stride of [0,1,2,3])
    assert.ok(!openEye(tile(ctx=>C.drawActor(ctx,'miyu',0,0,pose,{facing,stride}))),'miyu walks '+facing+' with the '+pose+' face');
  assert.ok(openEye(tile(ctx=>C.drawActor(ctx,'miyu',0,0,'awake',{facing:'down',stride:1}))),'and with open eyes when awake');
  // Her bow stays on her own left ear, so facing left is its own drawing and not the right side flipped.
  const flip=p=>{const o=new Uint8ClampedArray(p.length);for(let y=0;y<32;y++)for(let x=0;x<32;x++)for(let k=0;k<4;k++)o[(y*32+x)*4+k]=p[(y*32+31-x)*4+k];return o;};
  assert.ok(!same(l,flip(r)),'miyu facing left is drawn for that side');
}

// Miyu's own faces, the ribbon she was given, her talk portrait and her eyes at night.
{
  assert.equal(C.faces('miyu').join(),'awake,happy,sleep,shy,surprised,sad,sulky');
  const faces=C.faces('miyu').map(f=>front('miyu',f));
  for(let a=0;a<faces.length;a++)for(let b=a+1;b<faces.length;b++)assert.ok(!same(faces[a],faces[b]),'miyu faces '+a+' and '+b+' differ');
  const has=(p,c)=>{for(let i=0;i<p.length;i+=4)if(p[i+3]&&hex(p,i)===c)return true;return false;};
  assert.ok(has(front('miyu','awake'),'#b2468a'),'the velvet bow by default');
  C.wear(id=>id==='miyu'?'sky':'');
  const blue=front('miyu','awake');
  assert.ok(has(blue,'#7fb6e0')&&!has(blue,'#b2468a'),'a given sky ribbon replaces the velvet bow');
  assert.ok(!same(blue,front('nabi','awake'))&&same(front('nabi','awake'),front('nabi','awake')),'others are untouched');
  C.wear(null);
  assert.ok(has(front('miyu','awake'),'#b2468a'),'and back to the velvet bow');
  assert.ok(C.hasPortrait('miyu')&&!C.hasPortrait('nabi'));
  const big=f=>{const c=new Canvas();c.width=c.height=48;C.drawPortrait(c.getContext('2d'),'miyu',0,0,f);return c.pixels();};
  assert.ok(filled(big('awake'))>900,'the portrait fills its 48 px');
  assert.ok(!same(big('awake'),big('shy'))&&!same(big('awake'),big('sulky')),'the portrait changes with her face');
  const glow=(()=>{const c=new Canvas();c.width=c.height=64;C.drawGlow(c.getContext('2d'),'miyu',16,16,'awake',{facing:'down'},1);return c.pixels();})();
  const glints=['#6a4cc0','#9a7ff0','#cdbcff','#ffffff','#fff4dc','#e6d0a6','#d8dcf0'];
  let lit=0;for(let i=0;i<glow.length;i+=4)if(glow[i+3]){lit++;assert.ok(glints.includes(hex(glow,i)),'only eyes, shine and pearls glow');}
  assert.ok(lit>=8,'her eyes glow at night ('+lit+')');
}

// 4. The baked sheet is exactly what the masters draw: a changed drawing without a new sheet fails here.
function png(buf){
  let at=8,w=0,h=0,kind=0;const parts=[];
  while(at<buf.length){
    const len=buf.readUInt32BE(at),type=buf.toString('ascii',at+4,at+8),body=buf.subarray(at+8,at+8+len);
    if(type==='IHDR'){w=body.readUInt32BE(0);h=body.readUInt32BE(4);assert.equal(body[8],8);kind=body[9];assert.equal(body[12],0);}
    if(type==='IDAT')parts.push(body);
    at+=12+len;
  }
  const bpp=kind===6?4:kind===2?3:0;assert.ok(bpp,'an 8-bit RGB or RGBA sheet');
  const raw=zlib.inflateSync(Buffer.concat(parts)),stride=w*bpp,out=new Uint8Array(w*h*4);let prev=new Uint8Array(stride);
  for(let y=0;y<h;y++){
    const f=raw[y*(stride+1)],line=Uint8Array.from(raw.subarray(y*(stride+1)+1,(y+1)*(stride+1)));
    for(let i=0;i<stride;i++){
      const a=i>=bpp?line[i-bpp]:0,b=prev[i],c=i>=bpp?prev[i-bpp]:0;let v=0;
      if(f===1)v=a;else if(f===2)v=b;else if(f===3)v=(a+b)>>1;
      else if(f===4){const pa=Math.abs(b-c),pb=Math.abs(a-c),pc=Math.abs(a+b-2*c);v=pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
      line[i]=(line[i]+v)&255;
    }
    for(let x=0;x<w;x++)for(let k=0;k<4;k++)out[(y*w+x)*4+k]=k<bpp?line[x*bpp+k]:255;
    prev=line;
  }
  return {w,h,data:out};
}
{
  const sheet=png(fs.readFileSync(path.join(appDir,'resident-atlas.png')));
  assert.equal(sheet.w,32*ids.length);assert.equal(sheet.h,96);
  let differing=0;
  ids.forEach((id,col)=>['awake','happy','sleep'].forEach((pose,row)=>{
    const p=front(id,pose);
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
      const i=(y*32+x)*4,j=((row*32+y)*sheet.w+col*32+x)*4;
      if(p[i+3]!==sheet.data[j+3]||p[i+3]&&(p[i]!==sheet.data[j]||p[i+1]!==sheet.data[j+1]||p[i+2]!==sheet.data[j+2]))differing++;
    }
  }));
  assert.equal(differing,0,'resident-atlas.png differs from the masters in '+differing+' pixels; bake it again with 원화표_굽기.cjs (or .html)');
}

// 5. The player's stamp draws for every animal, from the front, the side and behind, with the same soft line.
for(const species of ['rabbit','cat','bear','fox']){
  const shots=[['idle','down'],['happy','down'],['sleep','down'],['idle','right'],['idle','up'],['move','left']].map(([pose,facing])=>
    tile(ctx=>A.draw(ctx,0,0,pose,{avatar:{species,fur:'oat',outfit:'overalls'},facing,frame:1})));
  shots.forEach((p,k)=>assert.ok(filled(p)>=200,species+' stamp '+k+' is drawn'));
  assert.ok(!same(shots[0],shots[1])&&!same(shots[0],shots[3])&&!same(shots[0],shots[4]),species+' stamp changes with pose and view');
  // Turned to the side or walking sideways the face still has both eyes (a single eye read as a broken face).
  for(const k of [0,3,5]){
    const cols=new Set();let dark=0;
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4;if(shots[k][i+3]&&hex(shots[k],i)==='#4b3a41'){dark++;cols.add(x);}}
    assert.equal(dark,10,species+' stamp '+k+' has two eyes of five dark pixels each');
    assert.equal(cols.size,4,species+' stamp '+k+' eyes are two separate columns pairs');
  }
  // no pixel of the old flat outline colours remains
  for(let i=0;i<shots[0].length;i+=4)assert.ok(!shots[0][i+3]||!['#594a50','#46374a'].includes(hex(shots[0],i)),species+' keeps no flat ink line');
}
console.log('PASS pixel sprites: soft outline, '+ids.length+' residents in three faces and two turned views, level eyes set apart, Miyu walks in her own frames, sheet equals masters, player stamp for four animals');
