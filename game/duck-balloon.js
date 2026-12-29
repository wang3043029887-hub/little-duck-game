import * as T from 'three'
import {clay} from './town-clay.js'

const {PI}=Math
const teal=0x219e9c,honey=0xf4b942,cream=0xffedbd,red=0xf35942
const finish=k=>{
 const mesh=k.mesh()
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
// The same small craft visits both the landing pad and the town skyline.
export function airship(){
 const basket=clay()
 basket.box(0x9f5731,0,.23,0,1.07,.48,.84,.12)
 for(let j=0;j<4;j++){
  basket.box(j%2?0xcb7535:0xdf9645,0,.12+j*.102,0,1.104,.095,.878,.047)
 }
 basket.box(teal,0,.483,0,1.2,.13,.96,.06)
 for(const sign of [-1,1]){
  for(const back of [-1,1]){
   const x=.46*sign,z=back*.35
   basket.bar(0x965229,[x,.05,z],[x*1.45,1.89,z*1.47],.033)
   basket.ball(honey,x,.482,z*1.22,.075)
  }
  basket.box(0x985235,sign*.37,.25,.45,.074,.46,.05)
 }
 basket.ball(cream,0,.28,.464,.2,.154,.05)
 basket.box(red,0,.277,.508,.2,.135,.03,.015,.2)
 const group=new T.Group()
 group.add(finish(basket))
 const head=clay()
 // The rounded silk envelope has stitched sides and a scarf at its neck.
 const silk=new T.SphereGeometry(1,96,32)
 const pos=silk.attributes.position
 for(let j=0;j<pos.count;j++){
  const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
  const seam=(1-Math.cos(12*Math.atan2(x,z)))*.5
  const radius=(1-.034*seam**2)*(1+.064*y)
  pos.setXYZ(j,x*radius,y,z*radius)
 }
 silk.computeVertexNormals()
 head.add(silk,0xffce26,0,.034,0,1.125,1.134,1.114)
 silk.dispose()
 head.ball(0xffb21c,-.092,1.113,0,.128,.272,.12,.42)
 head.ball(0xffc72d,.094,1.118,0,.123,.213,.102,-.76)
 for(const i of [-1,1]){
  const eye=head.at(i*.43,.196,1.04,i*.39)
  eye.ball(0x3b2227,0,0,0,.121,.155,.097)
  eye.ball(0xffffff,-.034,.062,.087,.041)
  eye.ball(0xff8a50,i*.2,-.218,-.025,.145,.071,.064,0,0,i*.18)
  const wing=head.at(i*1.051,-.288,0,0,0,i*.4)
  wing.ball(0xf2a30c,0,0,0,.193,.41,.47)
  wing.ball(0xffda50,0,.06,.012,.207,.378,.44)
 }
 head.ball(0xd96424,0,-.184,1.147,.293,.1,.196)
 head.ball(0xff8f20,0,-.103,1.171,.33,.107,.217)
 head.ball(0xffc364,-.101,-.044,1.303,.088,.022,.046)
 head.ring(teal,0,-.956,0,.648,.137,PI/2)
 head.ring(cream,0,-.988,0,.774,.027,PI/2)
 for(const i of [-1,1])head.ball(red,i*.18,-.953,.814,.224,.157,.099,i*.38)
 head.ball(honey,0,-.957,.873,.105)
 const envelope=finish(head)
 envelope.position.y=2.46
 envelope.rotation.x=-.27
 group.add(envelope)
 const packages=[]
 for(let i=0;i<3;i++){
  const b=clay()
  b.box([0xfe7651,0xffc437,0x67cb8a][i],0,0,0,.33,.32,.42,.046)
  b.box(cream,0,0,0,.068,.33,.424,.02)
  b.box(cream,0,0,0,.337,.332,.06,.02)
  const parcel=finish(b)
  parcel.position.set((i-1)*.34,.634,.11);parcel.rotation.y=i*.09
  group.add(parcel);packages.push(parcel)
 }
 return {group,packages}
}
