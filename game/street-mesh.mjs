// Build a distant index buffer for a static, textured, indexed surface. Every
// survivor still uses its original position, normal, UV and material. Keep
// vertices on open edges (including UV and normal seams) exactly where they are.
export function distantIndices({indices:src,pos,norm,uv,span}){
 const count=pos.length/3
 if(!count||!src.length||!span)return src
 const head=new Int32Array(count),links=new Int32Array(src.length)
 const edges=new Int32Array(count),sum=new Int32Array(count)
 const degree=new Uint16Array(count),busy=new Uint8Array(count),dest=new Int32Array(count)
 const seen=new Int32Array(count),candidates=new Uint32Array(count),cost=new Float32Array(count)
 const indices=new src.constructor(src)
 const next=i=>i%3===2?i-2:i+1
 const prev=i=>i%3===0?i+2:i-1
 let size=src.length,mark=0
 // Only shrink a short interior edge shared by two adjacent triangles. For
 // the other triangles in the fan, require a matching orientation and area.
 function fits(a,b){
  const i=a*3,j=b*3
  mark++
  let remove=0
  for(let h=head[a];h!==-1;h=links[h]){
   const u=indices[next(h)],v=indices[prev(h)]
   if(seen[u]===mark)return false
   seen[u]=mark
   if(u===b||v===b){remove++;continue}
   const m=u*3,n=v*3
   const dx=pos[n]-pos[m],dy=pos[n+1]-pos[m+1],dz=pos[n+2]-pos[m+2]
   const x=pos[i]-pos[m],y=pos[i+1]-pos[m+1],z=pos[i+2]-pos[m+2]
   const r=pos[j]-pos[m],s=pos[j+1]-pos[m+1],t=pos[j+2]-pos[m+2]
   const ax=dy*z-dz*y,ay=dz*x-dx*z,az=dx*y-dy*x
   const bx=dy*t-dz*s,by=dz*r-dx*t,bz=dx*s-dy*r
   const area=ax*ax+ay*ay+az*az,after=bx*bx+by*by+bz*bz,dot=ax*bx+ay*by+az*bz
   if(dot<=area*.095||after>area*25||dot*dot<area*after*.72)return false
   const du=uv[v*2]-uv[u*2],dv=uv[v*2+1]-uv[u*2+1]
   const p=du*(uv[a*2+1]-uv[u*2+1])-dv*(uv[a*2]-uv[u*2])
   const q=du*(uv[b*2+1]-uv[u*2+1])-dv*(uv[b*2]-uv[u*2])
   if(p*q<0)return false
  }
  if(remove!==2)return false
  for(let h=head[a];h!==-1;h=links[h])if(seen[indices[prev(h)]]!==mark)return false
  let common=0
  for(let h=head[b];h!==-1;h=links[h]){
   const u=indices[next(h)],v=indices[prev(h)]
   if(seen[u]===mark){common++;seen[u]=0}
   if(seen[v]===mark){common++;seen[v]=0}
  }
  return common===2
 }
 for(let pass=0;pass<6;pass++){
  head.fill(-1);edges.fill(0);sum.fill(0);degree.fill(0);busy.fill(0)
  for(let h=0;h<size;h++){
   const a=indices[h],b=indices[next(h)],c=indices[prev(h)]
   links[h]=head[a];head[a]=h
   edges[a]^=b^c;sum[a]+=b-c
   degree[a]++
  }
  const limit=span*(pass===0?.0095:pass===1?.014:.019)
  const sq=limit*limit
  let n=0
  for(let a=0;a<count;a++){
   dest[a]=a
   if(edges[a]||sum[a]||degree[a]<3||degree[a]>24)continue
   const i=a*3
   let best=sq,k=a
   for(let h=head[a];h!==-1;h=links[h]){
    const b=indices[next(h)],j=b*3
    const x=pos[j]-pos[i],y=pos[j+1]-pos[i+1],z=pos[j+2]-pos[i+2]
    const d=x*x+y*y+z*z
    if(d>=best)continue
    const turn=1-(norm[i]*norm[j]+norm[i+1]*norm[j+1]+norm[i+2]*norm[j+2])
    const shift=x*norm[i]+y*norm[i+1]+z*norm[i+2]
    const u=uv[b*2]-uv[a*2],v=uv[b*2+1]-uv[a*2+1]
    const error=d+shift*shift*21+sq*(turn*3.8+90*(u*u+v*v))
    if(error<best){best=error;k=b}
   }
   if(k!==a){dest[a]=k;cost[a]=best;candidates[n++]=a}
  }
  const active=candidates.subarray(0,n)
  active.sort((a,b)=>cost[a]-cost[b])
  let dropped=0
  for(let i=0;i<n;i++){
   const a=active[i],b=dest[a]
   if(busy[a]||busy[b]||degree[a]===3&&degree[b]===3||!fits(a,b)){dest[a]=a;continue}
   busy[a]=1
   for(let h=head[a];h!==-1;h=links[h])busy[indices[next(h)]]=1
   dropped++
  }
  if(!dropped&&pass>=2)break
  let used=0
  for(let i=0;i<size;i+=3){
   const a=dest[indices[i]],b=dest[indices[i+1]],c=dest[indices[i+2]]
   if(a===b||b===c||c===a)continue
   indices[used++]=a;indices[used++]=b;indices[used++]=c
  }
  size=used
  if(pass>=2&&(dropped*3<size*.012||size<src.length*.36))break
 }
 return indices.slice(0,size)
}

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=({data})=>{
  const result=distantIndices(data)
  self.postMessage(result,[result.buffer])
 }
}
