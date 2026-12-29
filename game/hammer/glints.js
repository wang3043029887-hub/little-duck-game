import * as T from 'three'
import {clay} from '../town-clay.js'
import {star} from '../fair/models.js'
import {pi,tau,group,gold,light,milk,mint,berry} from './sculpt.js'
import {clamp} from './patterns.mjs'
function trail(scene,tone,inner,outer,opacity){
 const geo=new T.BufferGeometry(),seg=43
 const attr=new T.BufferAttribute(new Float32Array((seg+1)*6),3)
 attr.setUsage(T.DynamicDrawUsage)
 const index=[]
 for(let i=0;i<seg;i++){const a=i*2;index.push(a,a+1,a+2,a+1,a+3,a+2)}
 geo.setIndex(index);geo.setAttribute('position',attr)
 const mat=new T.MeshBasicMaterial({color:tone,side:T.DoubleSide,transparent:true,opacity,depthWrite:false})
 const arc=new T.Mesh(geo,mat)
 arc.frustumCulled=false
 arc.renderOrder=6;scene.add(arc)
 return (p,show)=>{
  const a=p?.attack
  arc.visible=!!(a&&show&&a.time/a.move.at>.42&&a.time<a.move.at+.226)
  if(!arc.visible)return
  const {time,dir,move,id}=a
  const pos=clamp((time/move.at-.42)*1.07,0,1)
  const side=id==='back'?-1:1
  const span=move.arc
  const radius=move.reach*.96
  arc.position.set(p.x,0,p.z)
  arc.rotation.y=Math.atan2(dir.x,dir.z)
  mat.color.set(id==='counter'?0x8ffffc:id==='comet'?0xfface5:tone)
  mat.opacity=opacity*clamp(1-(time-move.at-.025)/.203,0,1)
  for(let i=0;i<=seg;i++){
   const t=i/seg,ramp=Math.sin(pi*t)**.47
   const turn=side*span*(1-2*t*pos)
   const x=Math.sin(turn),z=Math.cos(turn),y=.27+.378*Math.sin(turn)*side+.186*Math.sin(t*pi)
   const r1=radius*(outer-(outer-inner)*ramp)
   attr.setXYZ(2*i,x*r1,Math.max(.102,y),z*r1)
   attr.setXYZ(2*i+1,x*radius*outer,Math.max(.107,y+.124*ramp),z*radius*outer)
  }
  attr.needsUpdate=true
 }
}
function drops(scene){
 const k=clay();star(k,light,.292)
 const nut=clay(),honey=clay()
 nut.ball(0xffa838,0,-.05,0,.206,.263,.206)
 nut.ball(0x93432e,0,.105,0,.242,.143,.242)
 nut.bar(0x7d4c2d,[0,.192,0],[.063,.318,0],.046)
 nut.ball(0x92d854,.122,.257,0,.139,.057,.059,.284)
 honey.ball(0xffab25,0,0,0,.215)
 honey.ring(0xffdb4b,0,0,0,.203,.04,pi/2)
 honey.bead(milk,-.062,.089,.161,.054)
 const bud=clay(),gem=clay()
 for(let j=0;j<5;j++){
  bud.at(0,0,0,0,0,j*tau/5).ball(0xffefd3,0,.131,0,.082,.148,.061)
 }
 bud.ball(gold,0,0,.039,.099,.101,.065)
 gem.ball(0x60a9c0,0,0,0,.183,.201,.183)
 gem.ring(milk,0,0,0,.158,.031,pi/2)
 gem.bead(milk,-.044,.075,.162,.053)
 const seed=nut.mesh(),flower=bud.mesh(),spark=k.mesh()
 const items={rain:spark,seeds:seed,shot:honey.mesh(),bloom:flower,vine:seed,orbit:spark,surge:gem.mesh()}
 const group=[]
 return (marks,time)=>{
  let n=0
  for(const h of marks){
   const sample=items[h.move]
   if(!sample||h.type!=='disk'||h.done||h.elapsed<0)continue
   if(!group[n]){
    group[n]=sample.clone();scene.add(group[n])
   }
   const a=h.elapsed/h.wind,m=group[n++]
   m.geometry=sample.geometry
   m.visible=true;m.position.set(h.x,.12+4.45*(1-a*a),h.z)
   m.rotation.set(-.427,0,(h.move==='rain'||h.move==='orbit')?-time*6-h.id:Math.sin(time*6+h.id)*.84)
  }
  for(let i=n;i<group.length;i++)group[i].visible=false
 }
}
export function effects(scene,low){
 const partial=trail(scene,0xffba32,.731,.984,.63)
 const edge=trail(scene,0xfff8c1,.96,1,.94)
 let echo
 const stars=drops(scene)
 const root=group(scene),pool=[],pulses=[],bits=[],size=170
 const flecks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),size)
 flecks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 flecks.frustumCulled=false;flecks.count=0
 root.add(flecks)
 const unit=new T.Object3D(),tint=new T.Color()
 const ring=new T.RingGeometry(.905,1,56)
 function ripple(x,z,c,end,duration=.33,height=.081){
  const m=pool.pop()||new T.Mesh(ring,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false}))
  m.rotation.x=-pi/2;m.renderOrder=4;m.position.set(x,height,z);m.material.color.set(c)
  root.add(m)
  pulses.push({m,end,duration,t:0})
 }
 function burst(x,y,z,colors,count,kick=1){
  if(low.matches)count=Math.floor(count*.36)
  for(let i=0;i<count&&bits.length<size;i++){
   const a=tau*Math.random(),v=kick*(1.13+Math.random()*2.9)
   bits.push({x,y,z,vx:v*Math.cos(a),vz:v*Math.sin(a),vy:1.8+Math.random()*4,time:0,duration:.29+.28*Math.random(),
    tone:colors[i%colors.length],k:(.047+Math.random()*.058)*kick})
  }
 }
 function push(e){
  const {x,z,type}=e
  if(type==='impact'){
   if(e.id==='nova'||e.id==='comet'||e.id==='counter'){
    const r=e.id==='comet'?4.35:e.id==='nova'?2.58:2.12
    ripple(x,z,e.id==='counter'?0x71fff7:gold,r,.248)
    ripple(x,z,milk,r*.839,.31,.128)
    burst(x,.31,z,[light,milk,mint],26,1.65)
   }else if(e.id==='crush'||e.id==='rush'){
    ripple(x+1.3*e.dir.x,z+1.3*e.dir.z,light,1.27)
   }
  }
  if(type==='hit')burst(x,e.y*.54,z,[0xffad24,0xfff3bc,0xffffff],e.big?18:9,e.big?1.32:1)
  if(type==='hurt')burst(x,.73,z,[berry,0xff7a84,milk],16)
  if(type==='pop'){
   ripple(x,z,milk,e.boss?2.82:1.31,.55)
   burst(x,.77,z,[mint,0xff7583,light,milk,0xffbc32],e.boss?96:26,e.boss?1.91:1.16)
  }
  if(type==='blow'&&!e.charge){
   ripple(x,z,0xf86e40,e.r,.21)
   burst(x,.23,z,[0xfdbe61,0xff9146],8,.92)
  }
  if(type==='second'||type==='break'){
   ripple(x,z,type==='second'?0xff6243:0xffe88b,3.16,.4)
   burst(x,1.21,z,[light,milk],24,1.469)
  }
  if(type==='perfect')ripple(x,z,0x4efffb,2.28,.443)
  if(type==='link'||type==='rescue'){
   ripple(x,z,mint,2.41,.46)
   ripple(x,z,type==='link'?gold:milk,1.94,.58,.15)
   burst(x,.51,z,[light,mint,milk],37,1.47)
  }
  if(type==='puff')burst(x,.24,z,e.perfect?[0x18f0ee,0xffffff]:[milk,0xaefffa],3,.52)
 }
 function tick(state,t,dt){
  const show=!low.matches||state.p.attack?.hit
  partial(state.p,show);edge(state.p,show)
  if(state.mate&&!echo)echo=trail(scene,0x88edee,.755,1,.87)
  if(echo)echo(state.mate,!low.matches||state.mate?.attack?.hit)
  stars(state.marks,t)
  for(let i=pulses.length-1;i>=0;i--){
   const a=pulses[i]
   a.t+=dt
   const q=clamp(a.t/a.duration,0,1)
   a.m.scale.setScalar(a.end*(1-(1-q)**3))
   a.m.material.opacity=1-q
   if(q>=1){a.m.removeFromParent();pool.push(a.m);pulses.splice(i,1)}
  }
  for(let i=bits.length-1;i>=0;i--){
   const b=bits[i]
   b.time+=dt
   b.x+=dt*b.vx;b.y+=dt*b.vy;b.z+=dt*b.vz;b.vy-=dt*13
   if(b.time>=b.duration||b.y<0)bits.splice(i,1)
  }
  flecks.count=bits.length
  for(let i=0;i<bits.length;i++){
   const b=bits[i],s=b.k*(1-b.time/b.duration)
   unit.position.set(b.x,b.y,b.z);unit.rotation.set(t*4,i+t*4,i+t*7)
   unit.scale.set(s,s*2.36,s);unit.updateMatrix()
   flecks.setMatrixAt(i,unit.matrix);flecks.setColorAt(i,tint.set(b.tone))
  }
  if(bits.length){flecks.instanceMatrix.needsUpdate=flecks.instanceColor.needsUpdate=true}
 }
 function clear(){
  bits.length=0
  for(const a of pulses){a.m.removeFromParent();pool.push(a.m)}
  pulses.length=0
 }
 return {push,tick,clear}
}
