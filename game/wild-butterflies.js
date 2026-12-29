import * as T from 'three'
import {clay} from './town-clay.js'
import {stops} from './wild-trails.mjs'

import {species} from './butterfly-photos.mjs'
export {species}
const {cos,sin}=Math
function insect(palette){
 const root=new T.Group(),body=clay(),wings=[]
 body.ball(0x4a2e1f,0,0,0,.014,.068,.016)
 body.bead(0x332023,0,.073,0,.021)
 for(const side of [-1,1]){
  body.bar(0x65472e,[0,.08,0],[side*.041,.135,0],.003)
  body.bead(palette.edge,side*.041,.135,0,.007)
  const k=clay()
  // The two pairs hinge at the thorax. Centres stay fixed on the wing.
  for(const [x,y,w,h,r] of [[.078,.043,.106,.065,.62],[.068,-.046,.068,.05,-.49]]){
   k.ball(palette.edge,side*x,y,0,w,h,.009,side*r)
   k.ball(palette.wing,side*x*.923,y,.001,w*.88,h*.81,.011,side*r)
   k.ball(palette.light,side*x*.75,y*.83,.002,w*.55,h*.49,.012,side*r)
   k.ball(palette.edge,side*x*1.57,y*1.27,0,.019,.019,.013)
   k.ball(0xfffddd,side*x*1.57,y*1.27,0,.011,.011,.014)
  }
  const wing=k.mesh()
  root.add(wing)
  wings.push(wing)
 }
 root.add(body.mesh())
 return {root,wings}
}
export function flightGarden(scene,ground){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const butterflies=species.flatMap((kind,i)=>{
  const place=stops[kind.id]
  return [0,1,2].map(j=>{
   const {root,wings}=insect(kind)
   const x=place.x+(j-1)*1.38,z=place.z-.91*j
   root.position.set(x,ground(x,z)+.87,z)
   root.scale.setScalar(j?.68:.88)
   root.name=kind.name
   scene.add(root)
   return {root,wings,place,i,j}
  })
 })
 const desired=new T.Vector3(),projected=new T.Vector3(),cameraSide=new T.Vector3()
 let focused=-1
 function update(t,dt,p,camera,posing){
  focused=-1
  if(reduced.matches)t=0
  if(posing){
   camera.updateMatrixWorld(true)
   cameraSide.setFromMatrixColumn(camera.matrixWorld,0)
  }
  for(const {root,wings,place,i,j} of butterflies){
   const d=Math.hypot(place.x-p.x,place.z-p.z)
   root.visible=d<18
   if(!root.visible)continue
   const close=d<5.45,portrait=posing&&close&&!j,phase=i*2.37+j*1.93
   const a=.79*t+phase
   if(portrait){
    // A curious butterfly can approach the shoulder without crossing the eyes.
    desired.copy(p).addScaledVector(cameraSide,Math.min(.68,camera.position.distanceTo(p)*camera.aspect*.28)+.065*sin(a))
    desired.y=p.y+.995+.097*sin(2*a)
   }else{
    desired.x=place.x+sin(a)*(2.16+.52*j)+(j-1)*1.17
    desired.z=place.z+sin(a*1.72+.59)*(1.58+j*.21)-1.14
    desired.y=ground(desired.x,desired.z)+.76+.27*cos(a*3.42)+.18*sin(a*1.67)
   }
   root.position.lerp(desired,reduced.matches?1:1-Math.exp(-dt*(portrait?7:3.86)))
   if(portrait){
    root.lookAt(camera.position)
    root.rotateZ(.19*sin(a*2))
   }else root.rotation.set(-.3+.35*sin(a),Math.atan2(cos(a),cos(a*1.72+.59)),.43*sin(a*.8),'YXZ')
   const beat=reduced.matches?.34:.57+.54*sin(t*(14+j)+phase)
   wings[0].rotation.y=beat
   wings[1].rotation.y=-beat
   if(!posing||!close||j)continue
   projected.copy(root.position).project(camera)
   if(Math.abs(projected.x)<.91&&Math.abs(projected.y)<.88&&Math.abs(projected.z)<1&&root.position.distanceTo(desired)<.23)focused=i
  }
 }
 return {update,get focused(){return focused}}
}
