import * as T from 'three'
import {clay} from './town-clay.js'

// Batch each rigid part. Each gets its own finish because the foliage clipping
// shader and the two drawbridge fades must never affect neighbouring pieces.
export function carve(parent,name,roughness=.7){
  const k=clay()
  k.finish=()=>{
    const mesh=k.mesh()
    mesh.name=name
    mesh.material=mesh.material.clone()
    mesh.material.roughness=roughness
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
  return k
}

// Keep the seam and poles smooth after reshaping the latitude rings.
export function mould(cols,rows,shape){
  const g=new T.SphereGeometry(1,cols,rows),p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,...shape(p.getX(i),p.getY(i),p.getZ(i)))
  g.computeVertexNormals()
  const n=g.attributes.normal,normal=new T.Vector3(),tmp=new T.Vector3()
  for(let row=0;row<=rows;row++){
    const from=row*(cols+1),step=row===0||row===rows?1:cols
    normal.set(0,0,0)
    for(let i=from;i<=from+cols;i+=step)normal.add(tmp.fromBufferAttribute(n,i))
    normal.normalize()
    for(let i=from;i<=from+cols;i+=step)n.setXYZ(i,normal.x,normal.y,normal.z)
  }
  return g
}

export function tendril(k,c,points,r,steps=points.length*2,sides=5){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  k.add(new T.TubeGeometry(path,steps,r,sides),c,0,0,0)
}

// Local +Y points towards the tip of a leaf or petal. The midrib curls
// forward while the two edges fold back, giving the petals real depth.
export const leaf=mould(8,6,(x,y,z)=>[x*(.89-.29*y),y,z*.34+.41*y*y-.34*x*x])
export const petal=mould(8,6,(x,y,z)=>[x*(.86+.31*y),y,z*.48+.28*y*y+.39*x*x])
export function daisy(k,r,c=0xfff4d8,n=7){
  for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n
    k.add(petal,c,.55*r*Math.sin(a),.55*r*Math.cos(a),0,r*2.64/n,.56*r,.32*r,0,.14,-a)
  }
  k.bead(0xe2a148,0,0,.12*r,.363*r)
  k.bead(0xffce66,0,0,.24*r,.288*r)
}
