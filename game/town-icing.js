import * as T from 'three'
import {creams,pipePose,surfaceHeight} from './cake-design.mjs'
import {clay} from './town-clay.js'

const tau=Math.PI*2
const shapes=new Map(),paints=new Map()
function glaze(index){
  if(!paints.has(index))paints.set(index,new T.MeshStandardMaterial({color:creams[index].color,roughness:.64,
    vertexColors:true,side:T.DoubleSide}))
  return paints.get(index)
}
// Each closed section is one turn of the nozzle. Wavy radii form actual
// flutes. Rotating successive sections leaves an unbroken spiral highlight.
function surface(rows,sides,profile){
  const xyz=[],paint=[],indices=[]
  for(let i=0;i<=rows;i++){
    for(let j=0;j<sides;j++){
      const [x,y,z,shade]=profile(i/rows,j*tau/sides)
      xyz.push(x,y,z)
      paint.push(shade,shade,shade)
      if(i===rows)continue
      const a=i*sides+j,b=i*sides+(j+1)%sides
      indices.push(a,a+sides,b,b,a+sides,b+sides)
    }
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(paint,3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  shape.computeBoundingSphere()
  return shape
}
function star(){
  return surface(17,42,(t,a)=>{
    const flute=Math.cos(7*a)
    const body=Math.pow(1-t,.61)*(.091+.017*Math.sin(t*6))*(1-.24*Math.exp(-t*43))
    const r=body*(1+.154*flute-.033*Math.cos(14*a))
    const spin=a+1.28*t
    return [r*Math.cos(spin)+.033*t**4,.179*t-.005,r*Math.sin(spin)-.017*t**3,.86+.11*flute+.07*t]
  })
}
function shell(){
  return surface(18,36,(t,a)=>{
    const wave=Math.cos(9*a)
    const r=.104*Math.pow(Math.sin(Math.PI*t),.52)*(1.12-.94*t)*(1+.126*wave)
    return [r*Math.cos(a),r*(.7+.94*Math.sin(a))+.003,-.101+.219*t,.88+.11*wave+.045*t]
  })
}
// A spiral ribbon: a plump foot, a folded rim and a tucked centre.
function rose(){
  return surface(70,12,(t,a)=>{
    const spin=t*tau*2.48
    const rim=Math.sin(a)
    const ease=Math.min(1,Math.sin(Math.PI*t)**.5*3.2)
    const u=(.095-.091*t)+.005*Math.cos(spin*5)*ease
    const radius=u+(.032*Math.cos(a)+.012*rim)*ease
    const lip=.047+.007*Math.sin(spin*5+.75)
    const y=.038+(.011+.057*t)*ease+rim*lip*ease-.051*(1-ease)*(1-t)
    return [radius*Math.cos(spin),y,radius*Math.sin(spin),.84+.135*rim+.06*Math.cos(a)]
  })
}
// +Y is the local nozzle normal. Tilt it away from the wall first, and
// orient each shell along the actual stroke within that tangent plane.
export function setPuff(mesh,p,layers=2,lift=false){
  const pose=pipePose(p,layers)
  mesh.position.set(pose.x,pose.y-surfaceHeight(layers),pose.z)
  mesh.rotation.set(pose.tilt,pose.yaw,0,'YXZ')
  mesh.rotateY(p.turn)
  mesh.scale.setScalar(pose.scale)
  if(lift)mesh.translateY(.055)
}
export function puff(p,layers=2){
  if(!shapes.has(p.kind))shapes.set(p.kind,[star,shell,rose][p.kind]())
  const mesh=new T.Mesh(shapes.get(p.kind),glaze(p.cream))
  mesh.userData.sharedTownModel=true
  setPuff(mesh,p,layers)
  return mesh
}
export function pipingBag(index){
  const k=clay()
  const color=creams[index].color
  k.lathe(0xaebbbe,[[.015,.01],[.025,.015],[.081,.151],[.081,.18],[.061,.196]],0,1,0,0,28)
  k.ring(0xffd169,0,.147,0,.079,.009,Math.PI/2)
  k.lathe(0xfff5da,[[.073,.165],[.106,.223],[.16,.45],[.148,.51],[.061,.617],[.037,.642],[0,.642]],0,1,0,0,32)
  k.lathe(color,[[.086,.18],[.114,.241],[.157,.401]],0,1,0,0,32)
  k.ring(0xca6d5c,0,.611,0,.056,.021,Math.PI/2)
  for(let i=-1;i<=1;i++)k.ball(0xffecd4,i*.042,.675,0,.047,.073,.027,-.35*i)
  const mesh=k.mesh()
  mesh.rotation.z=-.62
  mesh.rotation.x=-.34
  return mesh
}
