// Continuous coordinates with half-unit pathfinding around the current buildings.
import {lots,trees,well,wagon,portal,airfield,henhouse} from './rules.mjs'
export const bounds=[-17.5,17.5,-14,14]
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const within=(x,a,b)=>Math.min(b,Math.max(a,x))
export function makePath(s){
 const walls=[...Object.values(s.build).map(b=>[...lots[b.lot],2.63,2.46]),
 ...trees.map(t=>[...t,.57,.57]),[...well,.85,.83],[...wagon,1.13,.85],[...portal,2.1,.5],
 [...airfield,1.18,1.01],[...henhouse,1.5,1.05]]
 const [l,r,n,d]=bounds
 const clear=(x,z)=>x>=l&&x<=r&&z>=n&&z<=d&&!walls.some(([a,b,w,h])=>Math.abs(x-a)<w&&Math.abs(z-b)<h)
 const neighbors=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
 const W=1+Math.floor((r-l)*2),H=1+Math.floor((d-n)*2)
 const xy=k=>[l+(k%W)*.5,n+Math.floor(k/W)*.5]
 const map=Array.from({length:W*H},(_,i)=>clear(...xy(i)))
 function nearest(p){
  let best=Infinity,index=-1
  for(let i=0;i<map.length;i++)if(map[i]){
   const a=dist(xy(i),p)
   if(a<best){best=a;index=i;if(a<.19)break}
  }
  return index
 }
 function visible(a,b){
  const steps=Math.ceil(dist(a,b)/.115)
  for(let i=1;i<=steps;i++)if(!clear(a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps))return false
  return true
 }
 function route(start,end){
  if(visible(start,end))return [end]
  const a=nearest(start),b=nearest(end)
  const prev=new Int32Array(map.length).fill(-1),q=[a]
  prev[a]=a
  for(let j=0;j<q.length&&prev[b]<0;j++){
   const i=q[j]
   for(const [dx,dz] of neighbors){
    const to=i+dx+dz*W
    if(prev[to]!==-1||!map[to]||Math.abs(i%W-to%W)>1)continue
    if(dx&&dz&&(!map[i+dx]||!map[i+dz*W]))continue
    prev[to]=i;q.push(to)
   }
  }
  if(prev[b]<0)return []
  const result=[]
  for(let k=b;k!==a;k=prev[k])result.push(xy(k))
  result.push(xy(a));result.reverse()
  if(visible(result.at(-1),end))result.push(end)
  const path=[]
  let cur=start
  for(let i=0;i<result.length;){
   let j=result.length-1
   while(j>i&&!visible(cur,result[j]))j--
   path.push(result[j]);cur=result[j];i=j+1
  }
  return path
 }
 return {route,clear,walls,nearest:p=>xy(nearest(p))}
}
