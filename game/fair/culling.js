import {streetDetail} from '../street-detail.js'
import * as T from 'three'

// A batch may span the whole street. Keep original transforms and bounds
// so camera changes (including photos) can reveal every instance again.
function output(mesh,src){
 const indices=new Int32Array(mesh.count).fill(-1)
 const attrs=[mesh.instanceMatrix,mesh.instanceColor].filter(Boolean)
 for(const attr of attrs)attr.setUsage(T.DynamicDrawUsage)
 let next,dirty
 return {
  start(){next=0;dirty=false},
  add(i){
   const slot=next++
   if(indices[slot]===i)return
   indices[slot]=i
   dirty=true
   for(let b=0;b<attrs.length;b++){
    const {array,itemSize:n}=attrs[b],full=src[b]
    for(let j=0;j<n;j++)array[slot*n+j]=full[i*n+j]
   }
  },
  flush(){
   mesh.count=next
   if(dirty)for(const attr of attrs)attr.needsUpdate=true
  }
 }
}
function batch(mesh,small){
 const count=mesh.count,geometry=mesh.geometry
 if(!geometry.boundingBox)geometry.computeBoundingBox()
 mesh.computeBoundingSphere()
 const box=new T.Box3(),m=new T.Matrix4(),bounds=new Float32Array(count*6)
 const src=[mesh.instanceMatrix,mesh.instanceColor].filter(Boolean).map(a=>a.array.slice())
 const near=output(mesh,src)
 let far
 // Only unmodified unit spheres (leaves, petals and picket caps) qualify.
 if(mesh.userData.foliage){
  const low=new T.InstancedMesh(small,mesh.material,count)
  if(mesh.instanceColor)low.setColorAt(0,new T.Color())
  low.boundingSphere=mesh.boundingSphere.clone()
  mesh.parent.add(low)
  far=output(low,src)
 }
 for(let i=0;i<count;i++){
  mesh.getMatrixAt(i,m)
  box.copy(geometry.boundingBox).applyMatrix4(m)
  box.min.toArray(bounds,6*i)
  box.max.toArray(bounds,6*i+3)
 }
 return (frustum,projection,pixels)=>{
  near.start()
  far?.start()
  for(let i=0;i<count;i++){
   const a=box.min.fromArray(bounds,6*i),b=box.max.fromArray(bounds,6*i+3)
   if(!frustum.intersectsBox(box))continue
   if(far){
    // Half the larger side in pixels. Both sides of the comparison are
    // doubled to avoid a divide at the camera's near plane.
    const w2=projection[3]*(a.x+b.x)+projection[7]*(a.y+b.y)+projection[11]*(a.z+b.z)+2*projection[15]
    if(Math.max(b.x-a.x,b.y-a.y,b.z-a.z)*pixels<9*w2){
     far.add(i)
     continue
    }
   }
   near.add(i)
  }
  near.flush()
  far?.flush()
 }
}
export function cullTown(scene,plaza){
 const meshes=[],frustum=new T.Frustum(),small=new T.SphereGeometry(1,6,4)
 const last=new T.Matrix4(),matrix=new T.Matrix4()
 let size
 // Only marked, non-moving meshes with transforms already in world space.
 plaza.traverse(mesh=>{if(mesh.isInstancedMesh&&mesh.userData.fixed)meshes.push(mesh)})
 const batches=meshes.map(mesh=>batch(mesh,small))
 const detail=streetDetail(plaza),after=scene.onAfterRender
 scene.onAfterRender=function(...args){
  detail.restore()
  after.apply(this,args)
 }
 scene.onBeforeRender=(renderer,_scene,camera)=>{
  if(!plaza.visible)return
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const height=renderer.domElement.height
  detail.show(camera,camera.projectionMatrix.elements[5]*height*.5)
  if(height===size&&matrix.equals(last))return
  size=height
  last.copy(matrix)
  frustum.setFromProjectionMatrix(matrix)
  const pixels=camera.projectionMatrix.elements[5]*height*.5
  for(const update of batches)update(frustum,matrix.elements,pixels)
 }
}
