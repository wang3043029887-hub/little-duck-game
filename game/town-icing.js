import * as T from 'three'
import {creams,pipePose,surfaceHeight} from './cake-design.mjs'
import {clay} from './town-clay.js'
import {sculpture,colour} from './town-sculpture.js'

const {cos,sin,sqrt,pow,PI}=Math,tau=PI*2
const white=colour(0xffffff),point=(...xyz)=>new T.Vector3(...xyz)
const shapes=new Map(),paints=new Map()
function glaze(index){
  if(!paints.has(index))paints.set(index,new T.MeshStandardMaterial({color:creams[index].color,roughness:.64,
    vertexColors:true}))
  return paints.get(index)
}
// Each tip produces one closed mesh. Grayscale vertex shading leaves the
// same geometry reusable for all cream colours and every wall orientation.
function star(){
  const s=sculpture()
  s.loft(18,42,(t,u,v,a,add)=>{
    const flute=cos(7*a),foot=pow(T.MathUtils.smoothstep(t,0,.125),.245)
    const body=pow(1-t,.61)*(.091+.017*sin(t*6))*foot
    const r=body*(1+.154*flute-.033*cos(14*a)),spin=1.28*t-a
    add(point(r*cos(spin)+.033*t**4,.179*t-.005,r*sin(spin)-.017*t**3),white,.86+.11*flute+.07*t)
  })
  return s.geometry()
}
function shell(){
  const s=sculpture()
  s.loft(15,45,(t,u,v,a,add)=>{
    const wave=cos(9*a),width=pow(sin(PI*t),.49)*(1.115-.948*t)
    const r=.104*width*(1+.117*wave)
    add(point(r*u,r*(.72+.933*v)+.003,-.101+.219*t+.008*width*v),white,.873+.108*wave+.05*t)
  })
  return s.geometry()
}
function rose(){
  const s=sculpture()
  // Overlapping petals with a taller, tightly gathered heart. The outer
  // petals turn down at the corners and curl back along the illuminated rim.
  function petals(n,phase,radius,width,height,thickness,rows){
    for(let i=0;i<n;i++){
      const angle=phase+i*tau/n
      s.loft(rows,10,(t,u,v,a,add)=>{
        const w=pow(4*t*(1-t),.428),spin=angle+.43*t
        const cross=u*w*width
        const r=radius*(.61+.47*t)+w*(.15*u*width-.49*w*u*u*width-thickness*v)
        const y=.001+t*height+w*(.011*v+.007*u-.017*w*u*u)
        const p=point(sin(spin)*r+cos(spin)*cross,y,cos(spin)*r-sin(spin)*cross)
        add(p,white,.71+.29*t-.094*v+.053*u)
      })
    }
  }
  petals(5,.17,.104,.076,.081,.02,8)
  petals(4,.91,.059,.055,.103,.018,7)
  petals(3,.038,.024,.037,.114,.016,7)
  s.loft(5,8,(t,u,v,a,add)=>{
    const r=.018*sqrt(4*t*(1-t))
    add(point(v*r,.109*t,r*u),white,.62+.134*t)
  })
  return s.geometry()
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
