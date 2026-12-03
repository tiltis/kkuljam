/* Feet lie in XZ, with dimensions in metres. The same footprint predicate governs
   taps, path edges and the final few centimetres at doors and seats.
   plan() searches a quarter metre grid with A* (binary heap, cached cells), so a walk from one end of the
   village to the other is found in a few milliseconds; the result is pulled straight wherever the way is clear. */
window.Kkul3Paths = (() => {
  const step = .25, dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  function clear(a,b,walk){
    const n = Math.max(1,Math.ceil(dist(a,b)/.09));
    for(let i=1;i<=n;i++) if(!walk(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
    return true;
  }
  function nearest(point,walk,limit=.85){
    if(walk(point.x,point.z))return {x:point.x,z:point.z};
    for(let r=.12;r<=limit;r+=.12)for(let i=0;i<20;i++){
      const a=i*Math.PI/10,x=point.x+Math.cos(a)*r,z=point.z+Math.sin(a)*r;
      if(walk(x,z))return {x,z};
    }
    return null;
  }
  /* A small binary heap keyed on cost. */
  function heap(){
    const h=[];
    return {
      get size(){return h.length;},
      push(n){h.push(n);let i=h.length-1;while(i>0){const p=(i-1)>>1;if(h[p].cost<=n.cost)break;h[i]=h[p];i=p;}h[i]=n;},
      pop(){
        const top=h[0],last=h.pop();
        if(h.length){let i=0;for(;;){let c=2*i+1;if(c>=h.length)break;if(c+1<h.length&&h[c+1].cost<h[c].cost)c++;if(h[c].cost>=last.cost)break;h[i]=h[c];i=c;}h[i]=last;}
        return top;
      }
    };
  }
  const directions=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
  /* options: reach = how far from the wish a walkable end may be looked for (default .85 m),
              limit = how many grid cells may be opened before giving up (default 60000). */
  function plan(from,wish,walk,options){
    const reach=options?.reach??.85,limit=options?.limit??60000;
    if(!from||!wish||!Number.isFinite(from.x+from.z+wish.x+wish.z))return null;
    const end=nearest(wish,walk,reach);if(!end)return null;
    if(clear(from,end,walk))return [end];
    const key=(ix,iz)=>(ix+8192)*16384+(iz+8192),known=new Map(),open=heap(),cells=new Map();
    const free=(ix,iz)=>{const k=key(ix,iz);let v=cells.get(k);if(v===undefined){v=walk(ix*step,iz*step);cells.set(k,v);}return v;};
    const add=(ix,iz,g,parent)=>{
      const k=key(ix,iz),prior=known.get(k);if(prior&&prior.g<=g)return;
      const n={ix,iz,x:ix*step,z:iz*step,g,cost:g+Math.hypot(ix*step-end.x,iz*step-end.z),parent};known.set(k,n);open.push(n);
    };
    const ox=Math.round(from.x/step),oz=Math.round(from.z/step);
    // Feet may stand a little off the walkable area (a doorway, a nudge): look two cells out before giving up.
    for(const r of [1,2]){
      for(let x=ox-r;x<=ox+r;x++)for(let z=oz-r;z<=oz+r;z++){
        const p={x:x*step,z:z*step};if(free(x,z)&&(r>1||clear(from,p,walk)))add(x,z,dist(from,p),null);
      }
      if(open.size)break;
    }
    let opened=0;
    while(open.size&&opened<limit){
      const n=open.pop();if(known.get(key(n.ix,n.iz))!==n)continue;
      opened++;
      if(dist(n,end)<.7&&clear(n,end,walk)){
        const raw=[end];for(let a=n;a;a=a.parent)raw.unshift({x:a.x,z:a.z});
        const result=[];let start=from;
        for(let j=0;j<raw.length;){let last=j;while(last+1<raw.length&&last-j<48&&clear(start,raw[last+1],walk))last++;
          result.push(raw[last]);start=raw[last];j=last+1;}
        return result;
      }
      for(const [dx,dz] of directions){
        const ix=n.ix+dx,iz=n.iz+dz;if(!free(ix,iz))continue;
        // a diagonal step may not cut the corner of something solid; half way along a straight step is checked too
        if(dx&&dz){if(!free(n.ix+dx,n.iz)||!free(n.ix,n.iz+dz))continue;}
        if(!walk(n.x+dx*step*.5,n.z+dz*step*.5))continue;
        add(ix,iz,n.g+step*Math.hypot(dx,dz),n);
      }
    }
    return null;
  }
  return {plan,nearest,dist,clear};
})();
