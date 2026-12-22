/* The walking island, photos and porch share the same offline pixel sheets.
   Every coordinate below is a drawing coordinate. KkulIsland owns movement and hit tests. */
(() => {
  'use strict';
  const sheets=window.KkulDewSheets;
  if(!sheets||!window.Image||!document.createElement)return;
  delete window.KkulDewSheets;
  const sprites=new Map(), colours=new Map(), raw=new Map();
  let materials=null, version=0;
  function raster(w,h,read=false){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:read});
  }
  // Measure the silhouette once, excluding the transparent gutter between atlas cells.
  function unpack(name,img){
    if(['berries','yeoul','views','berry-cove'].includes(name)){raw.set(name,img);return;}
    const w=img.width/3,h=img.height/2;
    if(!Number.isInteger(w)||!Number.isInteger(h))return;
    for(let i=0;i<6;i++){
      const c=raster(w,h,true);
      c.drawImage(img,(i%3)*w,(i/3|0)*h,w,h,0,0,w,h);
      const im=c.getImageData(0,0,w,h),d=im.data;
      if(name==='ground'){
        if(!materials)materials=[];
        materials.push(d);
        const material=raster(64,64);
        material.drawImage(c.canvas,1,1,w-2,h-2,0,0,64,64);
        sprites.set('mat'+i,material.canvas);
        continue;
      }
      let x0=w,y0=h,x1=0,y1=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const k=(x+w*y)*4+3;
        if(d[k]<100){d[k]=0;continue;}
        d[k]=255;
        if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y;
      }
      if(x1<=x0||y1<=y0)continue;
      const cut=raster(x1-x0+1,y1-y0+1);
      cut.putImageData(im,-x0,-y0);
      sprites.set(name+i,cut.canvas);
    }
  }
  const jobs=Object.entries(sheets).map(([name,data])=>new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{try{unpack(name,img);}catch(e){console.warn('Village art',name,e);}finally{resolve();}};
    img.onerror=()=>resolve();
    img.src=data;
  }));
  const ready=Promise.all(jobs).then(()=>{
    if(materials?.length!==6)materials=null;
    version=1;
    window.dispatchEvent(new Event('kkul-art-ready'));
  });
  // Front door centre and chimney (in local sprite space). A house does not change identity with its district.
  const homes={
    mugi:['cottage-a0',.642,.29,.043],bami:['cottage-a1',.556,.22,.037],
    nabi:['cottage-a2',.693,.24,.04],dori:['cottage-a3',.651,.267,.036],
    tori:['cottage-a4',.595],nunu:['cottage-a5',.633,.235,.055],
    bibi:['cottage-b0',.616,.21,.025],dot:['cottage-b1',.573],
    podo:['cottage-b2',.503],sori:['cottage-b3',.657],
    miyu:['cottage-b4',.612,.33,.015],jadu:['cottage-b5',.592,.27,.095],
    cafe:['market0',.803,.257,.01]
  };
  const building=f=>f.key==='teashop'?homes.cafe:homes[f.who||f.variant]||homes.bami;
  // A warm point falls on each pane rather than on the middle of the old facade.
  const panes={
    mugi:[.27,.63],bami:[.26,.61],nabi:[.19,.67],dori:[.25,.62],tori:[.23,.6],nunu:[.22,.61],
    bibi:[.23,.61],dot:[.226,.63],podo:[.22,.61],sori:[.28,.65],miyu:[.23,.62],jadu:[.23,.63]
  };
  function windows(f){
    if(!version||!sprites.has(f.key==='glasshouse'?'market1':building(f)[0]))return null;
    if(f.key==='glasshouse')return [[.176,.498,.082,.15],[.736,.498,.082,.15]];
    if(f.key==='teashop')return [[.178,.613,.158,.1],[.382,.613,.16,.1]];
    return panes[f.who]?[[...panes[f.who],.13,.1]]:null;
  }
  function chimney(f){
    const [key,,x,y]=building(f);
    if(!version||!sprites.has(key))return undefined;
    return x?[Math.round(f.x+x*f.width),Math.round(f.y+y*f.height)]:null;
  }
  function seasonal(key,season){
    const src=sprites.get(key);
    if(!src||season!=='가을'&&season!=='겨울')return src;
    const k=key+season;
    if(colours.has(k))return colours.get(k);
    const w=src.width,h=src.height,c=raster(w,h,true);
    c.drawImage(src,0,0);
    const im=c.getImageData(0,0,w,h),d=im.data,winter=season==='겨울';
    // Change the leaf masses, leaving fruit, bark and deep outline colours intact.
    for(let i=0;i<d.length;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2];
      if(!d[i+3]||g<59||g<b+9||g<r*.88)continue;
      if(winter){
        const l=.45*r+.55*g;
        d[i]=l*.83;d[i+1]=g*.89+15;d[i+2]=g*.8+14;
        if(l>171){d[i]=l*.86+44;d[i+1]=l*.83+58;d[i+2]=l*.75+77;}
      }else if(key!=='canopy2'){
        d[i]=g*1.08+27;d[i+1]=r*.79+12;d[i+2]=b*.64+11;
      }
    }
    c.putImageData(im,0,0);colours.set(k,c.canvas);return c.canvas;
  }
  function stamp(ctx,key,x,y,w,h,season='',flip=false){
    const src=seasonal(key,season);
    if(!src||w<1||h<1)return false;
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';
    if(flip){ctx.translate(2*x+w,0);ctx.scale(-1,1);}
    ctx.drawImage(src,x,y,w,h);
    ctx.restore();
    return true;
  }
  const objects={cart:'market2',glasshouse:'market1',fountain:'market3',postArbor:'market4',shed:'market5',
    stone:'garden1',rockGroup:'garden1',reeds:'garden3',trellis:'garden4',bench:'garden5',
    lamp:'lane1',pump:'lane2',boat:'lane3',scarecrow:'lane4',barrow:'lane5',
    counter:'living2',basket:'living4',crateStack:'living5',marketCrate:'living5',
    log:'trails0',stump:'trails1',thread:'trails2',signBoard:'trails3',stoop:'trails4',seedCart:'trails5',
    bookRack:'hearth1',planter:'hearth3',herbPots:'hearth3',potStack:'trails5',
    flowerBox:'living3',
    fern:'hearth3',wardrobe:'hearth4',oven:'hearth2',window:'hearth0',books:'hearth1',table:'hearth5'};
  const trees=new Set(['oak','fir','bush','fruitTree']);
  function object(ctx,f,world={},place=''){
    if(!version)return false;
    const {key,x,y,width:w,height:h,variant:v}=f,s=world.season;
    if(key==='cottage'||key==='teashop'){
      const [id,door]=building(f);
      // Centre the visible door on the existing doorstep, without changing the foot or collision mesh.
      const centre=key==='teashop'?.815:.62;
      const shrink=Math.min(.13,Math.abs(door-centre)/Math.max(door,1-door));
      const width=Math.round(w*(1-shrink)),dx=Math.min(w-width,Math.max(0,Math.round(w*centre-door*width)));
      return stamp(ctx,id,x+dx,y,width,h);
    }
    if(trees.has(key)){
      if(key==='fir'&&v==='twin')return false;
      const tree=key==='fir'?2:key==='bush'?5:key==='fruitTree'||f.id==='pear-tree'?3:
        place==='lake'?4:f.id==='village-oak'||place==='forest'||place==='hill'?1:0;
      return stamp(ctx,'canopy'+tree,x,y,w,h,s,v==='flip');
    }
    if(key==='terraceChair'||key==='bench'&&(v==='left'||v==='right'))
      return stamp(ctx,'lane0',x,y,w,h,'',v==='left');
    if(key==='chair'&&s==='sage')return stamp(ctx,'living1',x,y,w,h);
    if(key==='rug'&&s==='clay')return stamp(ctx,'living0',x,y,w,h);
    if(key==='fenceRow'){
      const n=Math.max(1,Math.round(w/(h*1.62)));
      for(let i=0;i<n;i++){
        const start=Math.round(i*w/n),end=Math.round((i+1)*w/n);
        if(!stamp(ctx,'garden2',x+start-(i?2:0),y,end-start+(i?2:0),h))return false;
      }
      return true;
    }
    if(key==='flowerBorder'||key==='herbBorder'){
      if(!sprites.has('garden0'))return false;
      const herb=key==='herbBorder';
      // Two planting rows, slightly staggered. The actual planted boxes are painted by flowerbed().
      const rows=herb?
        [[.24,.04,.52,.6,5],[.02,.32,.45,.53,0],[.60,.26,.4,.52,0],[.33,.49,.42,.49,5]]:
        [[.36,.02,.53,.61,0],[.035,.12,.45,.65,5],[.46,.4,.53,.57,5],[.09,.53,.45,.42,0]];
      for(const [dx,dy,rw,rh,pink] of rows){
        stamp(ctx,pink?'canopy5':'garden0',x+Math.round(dx*w),y+Math.round(dy*h),Math.round(rw*w),Math.round(rh*h),s,dx<.3);
      }
      return true;
    }
    if(key==='vegBed'&&raw.has('berries')){
      const art=raw.get('berries');
      stamp(ctx,'living3',x,y+3,w,h-3);
      if(window.KkulOrchard)return true;
      for(let i=0;i<4;i++){
        const frame=s==='겨울'?0:[3,1,2,3][i];
        ctx.drawImage(art,frame*24,0,24,24,x+i*10,y+(i%2),12,13);
      }
      return true;
    }
    if(key==='books'&&w<18)return false;
    return !!objects[key]&&stamp(ctx,objects[key],x,y,w,h);
  }
  function wood(ctx,x,y,w,h,tiles=false,opacity=.4){
    const mat=sprites.get(tiles?'mat2':'mat4');
    if(!version||!mat)return;
    ctx.save();ctx.globalAlpha=opacity;
    ctx.fillStyle=ctx.createPattern(mat,'repeat');ctx.fillRect(x,y,w,h);
    ctx.restore();
  }
  // All districts sample the same continuous texture space. Terrain is the authoritative
  // island mask, including tiny inlets, curved lanes, blanket edges and the bridge.
  function surface(ctx,place,world){
    const I=window.KkulIsland;
    if(!version||!materials||!I?.origin[place])return;
    const map=I.terrain(place),T=I.kinds,o=I.origin[place];
    const w=I.width,h=I.height,im=ctx.getImageData(0,0,w,h),d=im.data;
    const grass=[T.grass,T.light,T.shade,T.glade,T.tall,T.rise,T.rise+1,T.rise+2],
      path=[T.road,T.trail,T.lane,T.sandy,T.sand,T.duff],sea=[T.water,T.deep,T.sea,T.far],
      stone=[T.cobble,T.pave,T.flag];
    const type=new Uint8Array(64);
    for(const [i,kinds] of [grass,path,stone,sea,[T.plank,T.soil]].entries())for(const k of kinds)type[k]=i+1;
    const winter=world.season==='겨울',autumn=world.season==='가을';
    const basis=world.season==='봄'?[178,206,104]:winter?[145,186,142]:autumn?[212,179,87]:[160,192,82];
    const stride=128;
    const grassTone=winter?[154,186,154]:basis;
    const snow=new Set(Object.values(I.snow).map(c=>parseInt(c.slice(1),16)));
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const n=x+y*w,k=map[n],i=n*4,kind=type[k];
      if(!kind){
        if(k===T.edge){d[i]=211;d[i+1]=145;d[i+2]=86;}
        if(k===T.rim){d[i]=253;d[i+1]=215;d[i+2]=149;}
        if(k===T.rimShade){d[i]=184;d[i+1]=119;d[i+2]=86;}
        if(k===T.foam){d[i]=241;d[i+1]=255;d[i+2]=245;}
        continue;
      }
      const gx=x+o.x,gy=y+o.y;
      let r=d[i],g=d[i+1],b=d[i+2];
      if(k===T.soil&&place==='garden'&&y<130){
        // Light falls across the raised beds. Round each dirt edge into the lawn;
        // the open strip below the planters remains the player's working aisle.
        const nx=Math.min(x-102,167-x),ny=Math.min(y-58,125-y);
        const edge=Math.min(nx,ny,Math.floor((nx+ny-7)*.72));
        const bit=(Math.imul(x>>1,176329397)^Math.imul(y>>1,381830047))>>>30;
        const grit=materials[1][4*((gx*3%122+3)+(gy*3%122+3)*stride)]-206;
        const lip=edge-bit;
        if(lip<0){
          for(let c=0;c<3;c++)d[i+c]=grassTone[c]+grit*.33;
        }else if(lip===0){
          d[i]=243;d[i+1]=190;d[i+2]=115;
        }else{
          const grain=(Math.imul(x,382751)^Math.imul(y,73457))>>>0;
          const gain=grit*.75+(lip===1?-19:lip===2?12:grain%43===0?23:grain%23===0?-11:0);
          d[i]=188+gain;d[i+1]=117+gain*.91;d[i+2]=74+gain*.74;
        }
        continue;
      }
      if(kind===1){
        if((winter||world.weather==='눈')&&snow.has((r<<16)|(g<<8)|b))continue;
        if(r>222&&g<202||b>g+14)continue;
        // Retain the garden's existing blades, wild flowers and slope shade.
        const micro=materials[0][4*((2*gx&127)+(2*gy&127)*stride)]-190;
        const shade=(g-(winter?192:autumn?191:world.season==='봄'?205:199))*1.3;
        const light=shade+micro*.56;
        d[i]=basis[0]+light;d[i+1]=basis[1]+light*.8;d[i+2]=basis[2]+light*.44;
      }else{
        const scale=kind===4?2:kind===2?1:3;
        const a=materials[kind-1],u=4*((gx*scale%124+2)+(gy*scale%124+2)*stride);
        let mix=kind===4?.84:kind===3?.8:kind===5?.44:.85;
        if(k===T.sand||k===T.sandy||k===T.duff||k===T.trail)mix=.51;
        const deep=k===T.deep||k===T.far;
        if(deep){r-=50;g-=59;b-=46;mix=.63;}
        const q=1-mix;
        d[i]=a[u]*mix+r*q;
        d[i+1]=a[u+1]*mix+g*q+(kind===4?11:0);
        d[i+2]=a[u+2]*mix+b*q-(kind===4?15:0);
      }
    }
    ctx.putImageData(im,0,0);
  }

  const shadeKeys=new Set(['cottage','teashop','glasshouse','bench','postArbor','shed','cart','fountain','trellis','rockGroup','flowerBorder','herbBorder']);
  function oval(c,x,y,rx,ry,colour){
    c.fillStyle=colour;
    for(let i=-ry;i<=ry;i++){
      const half=Math.round(rx*Math.sqrt(1-(i/(ry+.3))**2));
      c.fillRect(x-half,y+i,2*half,1);
    }
  }
  function edging(c,place,world,props){
    if(!version||!materials)return;
    const I=KkulIsland,T=I.kinds,map=I.terrain(place),w=I.width,h=I.height;
    const grass=new Set([T.grass,T.light,T.shade,T.glade,T.tall]);
    const lane=new Set([T.road,T.pave,T.cobble,T.trail,T.edge,T.lane,T.sandy]);
    const cold=world.season==='겨울',autumn=world.season==='가을';
    const accents=autumn?['#ac6338','#dc8c3f','#f8ce61']:cold?['#517d69','#87ad83','#d5eac7']:['#729542','#9eba41','#e8e769'];
    // One tiny strip of leafy verge, never a new solid obstacle.
    for(let y=4;y<h-3;y++)for(let x=3;x<w-3;x++){
      const i=y*w+x;
      if(map[i]===T.rim&&map[i-1]!==T.rim&&map[i+1]!==T.rim&&y%11===0&&x>7&&x<w-7){
        if(map[i-1]===T.water||map[i+1]===T.water)stamp(c,'garden1',x-5,y-4,10,6);
      }
      if(!grass.has(map[i]))continue;
      const noise=(Math.imul(x+I.origin[place].x,524287)^Math.imul(y+I.origin[place].y,877321))>>>0;
      if(noise%8||!lane.has(map[i-2])&&!lane.has(map[i+2])&&!lane.has(map[i-2*w])&&!lane.has(map[i+2*w]))continue;
      c.fillStyle=accents[0];c.fillRect(x-2,y,4,1);
      c.fillStyle=accents[1];c.fillRect(x-1,y-1,3,1);c.fillRect(x-2,y-2,1,1);
      c.fillStyle=accents[2];c.fillRect(x+1,y-2,1,1);c.fillRect(x-1,y-2,1,1);
    }
    // Short cut pilings hug the existing plank edges, leaving the middle free.
    const moorings=place==='lake'?[[81,63],[91,63],[81,81],[91,81],[81,99],[91,99]]:
      place==='shore'?[[85,175],[93,167],[98,187],[106,179],[112,201],[126,198],[122,210],[130,202]]:[];
    for(const [x,y] of moorings){
      oval(c,x,y+1,4,1,'#4d363458');
      c.fillStyle='#673731';c.fillRect(x-2,y-6,5,7);
      c.fillStyle='#a35332';c.fillRect(x-1,y-4,3,5);
      c.fillStyle='#dd8043';c.fillRect(x-1,y-4,1,4);
      oval(c,x,y-6,3,2,'#693931');oval(c,x,y-6,2,1,'#ffcf85');
      c.fillStyle='#b37449';c.fillRect(x-1,y-6,2,1);
      if(y%3===0){c.fillStyle='#ffe9a6';c.fillRect(x-2,y-2,5,1);}
    }
    if(place==='lake'){
      for(const [x,y,r] of [[46,133,6],[56,137,4],[103,148,7],[116,143,5],[95,153,4],[78,110,4]]){
        if(map[y*w+x]!==T.water&&map[y*w+x]!==T.deep)continue;
        oval(c,x,y+1,r,3,'#16786e');oval(c,x,y,r,3,'#7baa47');
        oval(c,x-1,y-1,r-1,2,'#bcd953');
        if(r>5){
          oval(c,x,y-3,3,2,'#dd6d84');oval(c,x,y-4,3,1,'#ffbdc4');
          c.fillStyle='#ffffdb';c.fillRect(x-1,y-5,2,2);
        }
      }
    }
    for(const f of props){
      const tree=trees.has(f.key);
      if(!tree&&!shadeKeys.has(f.key))continue;
      const rx=Math.round(f.width*.5),ry=Math.max(2,Math.round(f.height*.126));
      const x=f.x+rx,y=f.y+f.height-2;
      oval(c,x+2,y,rx,ry,'#4a32352d');
      oval(c,x,y,Math.round(rx*(tree?.54:.84)),Math.max(1,ry-2),'#48283444');
      if(f.width<32||!tree&&f.key!=='cottage'&&f.key!=='teashop'&&f.key!=='glasshouse')continue;
      for(const side of [-1,1]){
        const left=Math.round(x+side*rx*.83)-6;
        if(left<0||left+13>w||y<10||y>=h-3)continue;
        if(!grass.has(map[left+6+w*y])&&!grass.has(map[left+1+w*y])&&map[left+6+w*y]!==T.duff)continue;
        stamp(c,side===1&&tree?'canopy5':'garden0',left,y-6,14,8,world.season);
      }
    }
  }
  // Keep the original low-resolution ground for postcards and the existing camera.
  // The walking pass samples the scenery on the same grid as the resident sprites.
  function detail(back,place,world,props){
    if(!version||!materials||back.height!==256)return null;
    edging(back.getContext('2d'),place,world,props);
    const ctx = raster(back.width*2,back.height*2);
    ctx.scale(2,2);ctx.imageSmoothingEnabled=false;ctx.drawImage(back,0,0);
    return ctx;
  }

  // A quiet watering loop on the vegetable patch. It never creates items or advances a crop.
  function water(ctx,place,world,tick){
    if(!version||place!=='cafe'||!raw.has('yeoul'))return;
    const bed=KkulIsland.features(place).find(f=>f.id==='veg-patch');
    if(!bed)return;
    const x=bed.x+11,y=bed.y-2;
    const asleep=world.quiet||world.slot==='night',rain=world.weather==='비'||world.weather==='눈';
    const t=tick%96,working=t>4&&t<48&&!asleep&&!rain&&world.season!=='겨울';
    const frame=asleep||t>81&&t<84?1:working?2:t>56&&t<66?3:0;
    const bob=asleep?0:Math.round(Math.sin(t*.13));
    oval(ctx,x,y+5,7,2,'#49382f47');
    ctx.drawImage(raw.get('yeoul'),frame*32,0,32,32,x-10,y-15+bob,20,20);
    if(!working)return;
    for(let j=0;j<12;j++){
      const u=((t*3+j*4)%48)/48;
      ctx.fillStyle=j%3?'#f7ffff':'#5cc9ea';
      ctx.fillRect(x+8+Math.round(13*u),Math.round(y-4+bob+18*u-33*u*(1-u)),1,2);
    }
  }
  // Postcards have their own clear centre for the live actors. Never use them for walkable terrain.
  function hasView(place){
    return !!(version&&raw.has('views')&&window.KkulIsland?.origin[place]);
  }
  function postcard(ctx,place,world){
    if(!hasView(place))return false;
    const I=KkulIsland,o=I.origin[place],first=place==='garden'&&!world.quiet&&raw.has('berry-cove');
    const src=raw.get(first?'berry-cove':'views');
    const w=first?src.width:src.width/3,h=first?src.height:src.height/3;
    const sx=first?0:Math.round(o.x/I.width*w),sy=first?0:Math.round(o.y/I.height*h);
    const crop=Math.round((w-6)*112/192);
    ctx.save();
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(src,sx+3,sy+Math.round((h-crop)*.64),w-6,crop,0,0,192,112);
    ctx.restore();
    const season=world.season;
    if(season==='겨울'||season==='가을'){
      const c=ctx.canvas,im=ctx.getImageData(0,0,c.width,c.height),d=im.data;
      const cold=season==='겨울';
      for(let i=0;i<d.length;i+=4){
        const r=d[i],g=d[i+1],b=d[i+2];
        if(g<b+18||g<r*.91||g<64)continue;
        if(cold){
          const caps=(r+g)>365;
          d[i]=caps?g*.76+68:r*.81+4;
          d[i+1]=caps?g*.73+80:g*.89+6;
          d[i+2]=caps?g*.57+117:g*.72+19;
        }else{d[i]=g+37;d[i+1]=r*.74+16;d[i+2]=b*.75+14;}
      }
      ctx.putImageData(im,0,0);
    }
    return true;
  }
  function sprouts(ctx,x,y,flower){
    const fruit=raw.get('berries');
    if(!fruit)return;
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.drawImage(fruit,flower?48:0,0,24,24,x,y,15,15);
    if(flower&&flower!=='daisy'){
      ctx.fillStyle=flower==='violet'?'#aa75d1':'#ff7958';
      ctx.fillRect(x+7,y+5,3,3);
      ctx.fillStyle='#ffe391';ctx.fillRect(x+8,y+6,1,1);
    }
    ctx.restore();
  }
  function accent(ctx,id,x,y,w,h,flip=false){
    return version&&stamp(ctx,id,x,y,w,h,'',flip);
  }
  window.KkulDew=Object.freeze({ready,postcard,hasView,sprouts,accent,object,wood,windows,chimney,surface,detail,water,
    get revision(){return version;},get count(){return sprites.size+raw.size;}});
})();
