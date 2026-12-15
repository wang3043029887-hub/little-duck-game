import * as T from 'three'

// Sample the park once in world space. Ignore the underside and vertical scenery.
export function parkHeight(park){
  const scale=64, size=16*scale+1
  const heights=new Float32Array(size*size).fill(-.045)
  park.updateMatrixWorld(true)
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3()
  park.traverse(mesh=>{
    if(!mesh.isMesh)return
    const {attributes,index}=mesh.geometry
    function point(v,i){
      v.fromBufferAttribute(attributes.position,index.getX(i)).applyMatrix4(mesh.matrixWorld)
      v.x=(v.x+8)*scale
      v.z=(v.z+8)*scale
    }
    for(let i=0;i<index.count;i+=3){
      point(a,i)
      point(b,i+1)
      point(c,i+2)
      // A sloping triangle can span both turf and a raised root. Clip individual samples.
      if(Math.min(a.y,b.y,c.y)>.45 || Math.max(a.y,b.y,c.y)<-.045)continue
      const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z
      const det=bx*cz-bz*cx
      if(det>=-1e-7)continue
      const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))), x1=Math.min(size-1,Math.floor(Math.max(a.x,b.x,c.x)))
      const z0=Math.max(0,Math.ceil(Math.min(a.z,b.z,c.z))), z1=Math.min(size-1,Math.floor(Math.max(a.z,b.z,c.z)))
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
        const u=((x-a.x)*cz-(z-a.z)*cx)/det
        const v=((z-a.z)*bx-(x-a.x)*bz)/det
        if(u<0||v<0||u+v>1)continue
        const y=a.y+u*(b.y-a.y)+v*(c.y-a.y)
        if(y>.45)continue
        const k=z*size+x
        heights[k]=Math.max(heights[k],Math.min(y,.32))
      }
    }
  })
  return (x,z)=>{
    if(Math.abs(x)>=8||Math.abs(z)>=8)return -.045
    const i=(x+8)*scale,j=(z+8)*scale
    const k=Math.floor(j)*size+Math.floor(i)
    return T.MathUtils.lerp(
      T.MathUtils.lerp(heights[k],heights[k+1],i%1),
      T.MathUtils.lerp(heights[k+size],heights[k+size+1],i%1),j%1)
  }
}

// Keep the lowest animated sole against the ground, preserving the jump's root lift.
export function footContact(model,getHeight){
  let mesh
  model.traverse(o=>{if(o.isSkinnedMesh && !mesh)mesh=o})
  const pos=mesh.geometry.attributes.position
  const samples=new Map()
  for(let i=0;i<pos.count;i++){
    if(pos.getY(i)>.05)continue
    const cell=Math.floor(pos.getX(i)*40)+64*Math.floor(pos.getZ(i)*40)
    if(!samples.has(cell)||pos.getY(i)<pos.getY(samples.get(cell)))samples.set(cell,i)
  }
  const v=new T.Vector3()
  return (player,lift)=>{
    player.updateMatrixWorld(true)
    let support=-Infinity
    for(const i of samples.values()){
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
      support=Math.max(support,getHeight(v.x,v.z)-v.y+player.position.y)
    }
    if(Number.isFinite(support))player.position.y=support+lift+.003
  }
}
