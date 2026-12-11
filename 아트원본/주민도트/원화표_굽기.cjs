// Bakes 앱_웹시제품/resident-atlas.png from the pixel masters in companions.js, without a browser.
// One column per resident in list order, rows awake, happy, asleep. Same result as 원화표_굽기.html opened from a file.
// Run with Node: node 아트원본/주민도트/원화표_굽기.cjs   then check with test_sprites.cjs.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),zlib=require('node:zlib');
const appDir=path.join(__dirname,'../../앱_웹시제품');

// A canvas that only knows whole-pixel drawing, enough for the masters (fillRect, drawImage, image data).
function Canvas(){this.width=300;this.height=150;this.px=null;this.ctx=null;}
Canvas.prototype.pixels=function(){
  if(!this.px||this.px.length!==this.width*this.height*4)this.px=new Uint8ClampedArray(this.width*this.height*4);
  return this.px;
};
Canvas.prototype.getContext=function(){return this.ctx||(this.ctx=new Pen(this));};
function Pen(canvas){this.canvas=canvas;this.fillStyle='#000000';this.at=[0,0,1];this.kept=[];this.imageSmoothingEnabled=true;}
Pen.prototype.save=function(){this.kept.push(this.at.slice());};
Pen.prototype.restore=function(){if(this.kept.length)this.at=this.kept.pop();};
Pen.prototype.translate=function(x,y){this.at[0]+=x*this.at[2];this.at[1]+=y;};
Pen.prototype.scale=function(x){this.at[2]*=x;};
Pen.prototype.dot=function(x,y,r,g,b){
  const c=this.canvas,X=this.at[2]===1?this.at[0]+x:this.at[0]-x-1,Y=this.at[1]+y;
  if(X<0||Y<0||X>=c.width||Y>=c.height)return;
  const i=(Y*c.width+X)*4,p=c.pixels();p[i]=r;p[i+1]=g;p[i+2]=b;p[i+3]=255;
};
Pen.prototype.fillRect=function(x,y,w,h){
  if(w<0){x+=w;w=-w;}if(h<0){y+=h;h=-h;}
  const v=parseInt(/^#([0-9a-f]{6})$/i.exec(this.fillStyle)[1],16),r=v>>16,g=v>>8&255,b=v&255;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.dot(x+i,y+j,r,g,b);
};
Pen.prototype.drawImage=function(src,...a){
  const [sx,sy,sw,sh,dx,dy,dw,dh]=a.length===2?[0,0,src.width,src.height,a[0],a[1],src.width,src.height]:a;
  const s=src.pixels();
  for(let j=0;j<dh;j++)for(let i=0;i<dw;i++){
    const u=sx+Math.floor(i*sw/dw),v=sy+Math.floor(j*sh/dh);
    if(u<0||v<0||u>=src.width||v>=src.height)continue;
    const k=(v*src.width+u)*4;if(s[k+3])this.dot(dx+i,dy+j,s[k],s[k+1],s[k+2]);
  }
};
Pen.prototype.getImageData=function(x,y,w,h){return {width:w,height:h,data:new Uint8ClampedArray(this.canvas.pixels())};};
Pen.prototype.createImageData=function(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};};
Pen.prototype.putImageData=function(img){this.canvas.pixels().set(img.data);};

const document={createElement:()=>new Canvas(),addEventListener(){}};
const window={addEventListener(){},dispatchEvent(){}};
vm.runInNewContext(fs.readFileSync(path.join(appDir,'companions.js'),'utf8'),{window,document,console,location:{protocol:'file:'}});
const C=window.KkuljamCompanions,sheet=new Canvas();
sheet.width=32*C.list.length;sheet.height=96;
C.list.forEach((pal,col)=>['awake','happy','sleep'].forEach((pose,row)=>C.draw(sheet.getContext('2d'),pal.id,col*32,row*32,pose)));

// RGBA PNG, no filter on any row.
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
const crc=buf=>{let c=0xffffffff;for(const b of buf)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
function chunk(type,body){
  const len=Buffer.alloc(4);len.writeUInt32BE(body.length);
  const tb=Buffer.concat([Buffer.from(type,'ascii'),body]),sum=Buffer.alloc(4);sum.writeUInt32BE(crc(tb));
  return Buffer.concat([len,tb,sum]);
}
const {width:w,height:h}=sheet,px=sheet.pixels(),raw=Buffer.alloc((w*4+1)*h);
for(let y=0;y<h;y++){raw[y*(w*4+1)]=0;Buffer.from(px.buffer,y*w*4,w*4).copy(raw,y*(w*4+1)+1);}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6;ihdr[10]=0;ihdr[11]=0;ihdr[12]=0;
const out=path.join(appDir,'resident-atlas.png');
fs.writeFileSync(out,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));
console.log('baked',out,w+'x'+h,C.list.map(p=>p.id).join(' '));
