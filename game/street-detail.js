import * as T from 'three'

// Only street exteriors opt in. Build short index buffers on a worker after the
// first frame. The full geometry stays available for close-ups and hit testing.
export function streetDetail(plaza){
 const work=new Map(),parts=[]
 plaza.traverse(mesh=>{
  if(!mesh.userData.streetExterior||!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh)return
  const g=mesh.geometry
  const {position,normal,uv}=g.attributes
  if(!g.index||!position||!normal||!uv||g.groups.length||position.count<1000||
   [position,normal,uv].some(a=>a.isInterleavedBufferAttribute||a.normalized))return
  if(!work.has(g)){
   if(!g.boundingBox)g.computeBoundingBox()
   const size=g.boundingBox.getSize(new T.Vector3())
   const span=Math.max(size.x,size.y,size.z)
   work.set(g,{original:g,span,center:g.boundingBox.getCenter(new T.Vector3()),low:null})
  }
  parts.push({mesh,item:work.get(g),far:false})
 })
 const queue=[...work.values()].sort((a,b)=>b.original.index.count-a.original.index.count)
 function begin(){
  if(!queue.length||!globalThis.Worker)return
  let worker
  try{worker=new Worker(new URL('./street-mesh.mjs',import.meta.url),{type:'module'})}
  catch{return}
  let current
  const finish=()=>worker.terminate()
  worker.onerror=e=>{e.preventDefault();finish()}
  function next(){
   current=queue.shift()
   if(!current)return finish()
   const {original:g,span}=current
   const indices=g.index.array.slice(),pos=g.attributes.position.array.slice()
   const norm=g.attributes.normal.array.slice(),uv=g.attributes.uv.array.slice()
   worker.postMessage({indices,pos,norm,uv,span},[indices.buffer,pos.buffer,norm.buffer,uv.buffer])
  }
  worker.onmessage=({data:index})=>{
   const {original:g}=current
   if(index.length>0&&index.length<g.index.count*.88){
    const low=new T.BufferGeometry()
    for(const key in g.attributes)low.setAttribute(key,g.attributes[key])
    low.setIndex(new T.BufferAttribute(index,1))
    low.boundingBox=g.boundingBox
    if(!g.boundingSphere)g.computeBoundingSphere()
    low.boundingSphere=g.boundingSphere
    current.low=low
   }
   next()
  }
  next()
 }
 requestAnimationFrame(()=>requestAnimationFrame(begin))
 const point=new T.Vector3()
 return {
  show(camera,pixels){
   for(const part of parts){
    const {mesh,item}=part
    if(!item.low||!mesh.visible)continue
    const extent=item.span*mesh.matrixWorld.getMaxScaleOnAxis()
    point.copy(item.center).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    // Use two thresholds to prevent visible switching at the boundary.
    const depth=-point.z
    part.far=depth>Math.max(8,extent*2.5)&&extent*pixels<depth*(part.far?364:312)
    if(part.far)mesh.geometry=item.low
   }
  },
  restore(){
   for(const {mesh,item,far} of parts)if(far)mesh.geometry=item.original
  }
 }
}
