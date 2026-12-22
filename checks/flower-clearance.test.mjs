// Check all species pairs at all neighbouring slots, independent of the other stems.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const three=new URL('../game/vendor/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:three,shortCircuit:true}:next(id,ctx)
}})
const T=await import('three')
const {flowerArrangement}=await import('../game/town-flowers.js')
const ray=new T.Ray(),hit=new T.Vector3()
function surface(obj,start=0,end=obj.geometry.index.count){
  obj.updateMatrixWorld()
  const vectors=[]
  const {attributes,index}=obj.geometry
  for(let i=0;i<attributes.position.count;i++)vectors.push(new T.Vector3().fromBufferAttribute(attributes.position,i).applyMatrix4(obj.matrixWorld))
  const bounds=new T.Box3()
  const triangles=[]
  const map=new Map()
  const cell=p=>Math.floor(p/.055)
  const visit=(a,b,c,cb)=>{
    const x1=cell(Math.min(a.x,b.x,c.x)),x2=cell(Math.max(a.x,b.x,c.x))
    const y1=cell(Math.min(a.y,b.y,c.y)),y2=cell(Math.max(a.y,b.y,c.y))
    const z1=cell(Math.min(a.z,b.z,c.z)),z2=cell(Math.max(a.z,b.z,c.z))
    for(let x=x1;x<=x2;x++)for(let y=y1;y<=y2;y++)for(let z=z1;z<=z2;z++)cb(x+y*128+z*16384)
  }
  for(let i=start;i<end;i+=3){
    const a=vectors[index.array[i]],b=vectors[index.array[i+1]],c=vectors[index.array[i+2]]
    const tri={a,b,c}
    bounds.expandByPoint(a).expandByPoint(b).expandByPoint(c)
    triangles.push(tri)
    visit(a,b,c,k=>{
      if(!map.has(k))map.set(k,[])
      map.get(k).push(tri)
    })
  }
  return {vectors,triangles,map,visit,bounds}
}
function edge(u,v,{a,b,c}){
  ray.origin.copy(u)
  ray.direction.subVectors(v,u)
  return ray.intersectTriangle(a,b,c,false,hit)&&hit.distanceToSquared(u)<=ray.direction.lengthSq()
}
function cut(t,s){
  return edge(t.a,t.b,s)||edge(t.b,t.c,s)||edge(t.c,t.a,s)
}
function overlap(a,b,at){
  if(!a.bounds.intersectsBox(b.bounds))return 0
  let n=0
  for(const t of a.triangles){
    let clipped=false
    a.visit(t.a,t.b,t.c,key=>{
      if(clipped)return
      const items=b.map.get(key)
      if(!items)return
      for(const s of items)if(cut(t,s)||cut(s,t)){n++;at?.expandByPoint(hit);clipped=true;break}
    })
  }
  return n
}
function stemsOf(group){
  const mesh=group.getObjectByName('foliage')
  const ix=mesh.geometry.index.array
  const parts=[]
  let last=-1
  for(let i=0;i<ix.length;i+=3){
    if(Math.min(ix[i],ix[i+1],ix[i+2])>last)parts.push(i)
    last=Math.max(last,ix[i],ix[i+1],ix[i+2])
  }
  parts.push(ix.length)
  return group.children.slice(0,-1).map((_,i)=>{
    const offset=3*i+Math.max(0,i-5)
    return {stem:surface(mesh,parts[offset],parts[offset+1]),
      leaves:surface(mesh,parts[offset+1],parts[offset+(i>4?4:3)])}
  })
}
let pairs=0,hits=0,foliage=0
for(let count=1;count<=7;count++){
  const groups=[0,1,2].map(k=>flowerArrangement(Array(count).fill(k)))
  const choices=groups.map(g=>g.children.slice(0,-1).map(obj=>surface(obj)))
  const branches=groups.map(stemsOf)
  for(let i=0;i<count;i++)for(let j=i+1;j<count;j++)for(let k=0;k<3;k++)for(let l=0;l<3;l++){
    const n=overlap(choices[k][i],choices[l][j])
    pairs++
    if(n){hits++;console.log('count',count,'slots',i,j,'kinds',k,l,'clipped',n)}
  }
  for(let i=0;i<count;i++)for(let j=0;j<count;j++)for(let k=0;k<3;k++)for(let l=0;l<3;l++){
    if(i===j&&k!==l)continue
    const a=choices[k][i],b=branches[l][j]
    const at=new T.Box3()
    const leaf=overlap(a,b.leaves,at)
    const stem=i!==j?overlap(a,b.stem,at):0
    if(leaf||stem){foliage++;console.log('count',count,'head',i,k,'branch',j,l,'leaf',leaf,'stem',stem,at.getCenter(new T.Vector3()).toArray().map(v=>v.toFixed(2)).join('/'))}
  }
}
console.log(pairs,'pairs,',hits,'intersections')
console.log(foliage,'contacts with foliage')
assert.equal(hits,0)
assert.equal(foliage,0)
