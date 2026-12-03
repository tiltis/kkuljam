/* Feet lie in XZ, with dimensions in metres. The same footprint predicate governs
   taps, path edges and the final few centimetres at doors and seats. */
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
  function plan(from,wish,walk){
    const end=nearest(wish,walk);if(!end)return null;
    if(clear(from,end,walk))return [end];
    const key=(x,z)=>x+','+z,open=[],known=new Map();
    const add=(p,g,parent)=>{const k=key(p.x,p.z),prior=known.get(k);if(prior&&prior.g<=g)return;
      const n={...p,g,cost:g+dist(p,end),parent};known.set(k,n);open.push(n);};
    const ox=Math.round(from.x/step),oz=Math.round(from.z/step);
    for(let x=ox-1;x<=ox+1;x++)for(let z=oz-1;z<=oz+1;z++){
      const p={x:x*step,z:z*step};if(clear(from,p,walk))add(p,dist(from,p),null);
    }
    const directions=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
    while(open.length&&known.size<4500){
      let i=0;for(let j=1;j<open.length;j++)if(open[j].cost<open[i].cost)i=j;
      const n=open.splice(i,1)[0];if(known.get(key(n.x,n.z))!==n)continue;
      if(dist(n,end)<.7&&clear(n,end,walk)){
        const raw=[end];for(let a=n;a;a=a.parent)raw.unshift({x:a.x,z:a.z});
        const result=[];let start=from;
        for(let j=0;j<raw.length;){let last=j;while(last+1<raw.length&&clear(start,raw[last+1],walk))last++;
          result.push(raw[last]);start=raw[last];j=last+1;}
        return result;
      }
      for(const [dx,dz] of directions){const p={x:n.x+dx*step,z:n.z+dz*step};if(clear(n,p,walk))add(p,n.g+step*Math.hypot(dx,dz),n);}
    }
    return null;
  }
  return {plan,nearest,dist};
})();