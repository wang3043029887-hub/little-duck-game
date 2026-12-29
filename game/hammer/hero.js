import * as T from 'three'
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js'
import {createDuckExpression} from '../jump-face.js?v=28-face1'
import {dressPlayer} from '../manor/wardrobe.js'
import {group,grounding,pi,tau,weapon} from './sculpt.js'
import {clamp} from './patterns.mjs'

const lerp=T.MathUtils.lerp
function soften(t){
 t=clamp(t,0,1)
 return t*t*(3-2*t)
}
// Draw a mint silhouette only on pixels where a nearer enemy has already
// written depth. The visible duck and the silhouette use the same skeleton.
function throughEnemies(root){
 const paper=document.createElement('canvas')
 paper.width=paper.height=96
 const pen=paper.getContext('2d'),glow=pen.createRadialGradient(48,48,0,48,48,48)
 glow.addColorStop(0,'#30c5c9')
 glow.addColorStop(.67,'#34ddd4')
 glow.addColorStop(.89,'#f4ffcd')
 glow.addColorStop(.98,'#116278')
 pen.fillStyle=glow;pen.fillRect(0,0,96,96)
 const map=new T.CanvasTexture(paper)
 map.colorSpace=T.SRGBColorSpace
 const material=new T.MeshMatcapMaterial({matcap:map,depthFunc:T.GreaterDepth,depthWrite:false})
 const hints=[]
 function add(node){
  const guide=node.isSkinnedMesh?new T.SkinnedMesh(node.geometry,material):new T.Mesh(node.geometry,material)
  if(node.isSkinnedMesh)guide.bind(node.skeleton,node.bindMatrix)
  if(node.morphTargetInfluences)guide.morphTargetInfluences=node.morphTargetInfluences
  guide.frustumCulled=false
  guide.renderOrder=1
  node.renderOrder=2
  node.add(guide)
  hints.push(guide)
 }
 const parts=[]
 root.traverse(node=>{
  if(node.isGroup)node.renderOrder=1
  if(node.isMesh)parts.push(node)
 })
 for(const obj of parts)add(obj)
 return {add,show(value){for(const obj of hints)obj.visible=value}}
}
// Keep the original skinned duck, its face controller and any earned outfit.
// Anchor the mallet to the animated wing, even during the full-body roll.
export async function hero(scene,partner=false){
 const asset=await new GLTFLoader().loadAsync('assets/duck.glb?v=24.2')
 const root=group(scene),pivot=group(root),turn=group(pivot),body=group(turn),rig=asset.scene
 const shade=grounding(root,1.958,1.551,.62)
 pivot.position.y=.647
 body.position.y=-.647
 body.scale.setScalar(1.43)
 body.add(rig)
 root.visible=!partner
 if(!partner)dressPlayer(rig)
 const face=createDuckExpression(rig)
 const mats=new Set()
 rig.traverse(node=>{
  if(!node.isMesh)return
  node.castShadow=true;node.receiveShadow=true
  if(node.isSkinnedMesh){node.frustumCulled=false;mats.add(node.material)}
 })
 const mixer=new T.AnimationMixer(rig),run=mixer.clipAction(asset.animations.find(a=>a.name==='FastWalk'))
 run.play()
 const hand=rig.getObjectByName('R_Hand'),shoulder=rig.getObjectByName('R_UpperWing')
 const rest=shoulder.quaternion.clone()
 const tools=[],pos=new T.Vector3()
 const handle=group(body),hint=throughEnemies(body)
 let mallet,current=-1,yaw=0,wasActive=false
 const cue=new T.Mesh(new T.RingGeometry(.64,.708,56),new T.MeshBasicMaterial({color:0x00e5db,transparent:true,depthWrite:false}))
 cue.renderOrder=3
 const trim=new T.Mesh(new T.RingGeometry(.613,.732,56),new T.MeshBasicMaterial({color:0xfffcde,transparent:true,depthWrite:false}))
 trim.renderOrder=2
 cue.add(trim)
 cue.rotation.x=-pi/2;cue.position.y=.048;root.add(cue)
 function paint(id){
  if(current===id)return
  current=id
  if(mallet)mallet.removeFromParent()
  if(!tools[id]){
   tools[id]=weapon(id)
   hint.add(tools[id])
  }
  mallet=tools[id]
  mallet.rotation.y=1.04
  mallet.castShadow=true;handle.add(mallet)
 }
 function tick(p,t,dt,phase,opponents){
  root.visible=!!p
  if(!p)return
  if(p.slot!==undefined)paint(1+p.slot)
  const pose=p.attack,preview=!!p.select,win=phase==='win'||phase==='cleared'&&!pose
  const defeat=phase==='defeat'||phase==='lose'||p.hp===0&&!win
  const moving=p.speed>0&&!defeat&&!preview
  root.position.set(p.x,0,p.z)
  hint.show(!preview&&opponents.some(o=>o.z>=p.z-.84&&o.z-p.z<4&&Math.abs(o.x-p.x)<(o.boss?3.26:1.61)))
  const desired=preview?p.yaw:win||defeat?-pi/2:Math.atan2(-p.dz,p.dx)
  const diff=desired-yaw
  if(preview||!wasActive)yaw=desired
  else yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*(pose?39:21)))
  wasActive=!preview
  run.setEffectiveWeight(moving?.86:0)
  run.timeScale=clamp(p.speed/3.7,.59,1.42)
  shoulder.quaternion.copy(rest)
  mixer.update(dt)
  rest.copy(shoulder.quaternion)
  face.update(dt,{joy:win?.82:0,focus:pose?.7:0})
  const idle=Math.sin(t*3.44)
  let twist=0,tilt=.017*idle,hammerX=.72,hammerZ=-.19,lift=0,flip=0
  let raise=.31+.036*idle,stretch=1
  if(pose){
   const {id,time,move}=pose,ratio=time/move.time
   const hit=time/move.at
   const wind=soften(hit*1.59),drive=soften((hit-.44)/.56)
   const release=soften((time-move.at)/(move.time-move.at))
   const follow=1-release
   const stress=wind*follow
   if(id==='sweep'||id==='counter'){
    const swing=soften(ratio*1.287)
    twist=-tau*swing
    hammerX+=.725*Math.sin(pi*ratio)
    hammerZ=-.54*stress;raise+=.84*stress
    lift=.178*Math.sin(pi*ratio);tilt-=.11*stress
   }else if(move.heavy){
    const power=id==='comet'?1.74:id==='nova'?1.32:1
    lift=power*(id==='rush'?.18:.438)*Math.sin(pi*clamp(hit,0,1))**2
    tilt+=(.32*wind-.76*drive)*follow
    twist=(drive*1.06-.426*wind)*follow
    hammerX=lerp(.72,.243,stress)
    hammerZ=(.63*wind-2.144*drive)*follow
    raise+=(1.63*wind-1.26*drive)*follow
    stretch+=.058*stress-.142*drive*follow
   }else{
    const s=id==='back'?-1:1
    twist=s*(-.521*wind+drive*1.491)*follow
    hammerX=lerp(.72,s*1.21,stress)
    hammerZ=-.678*stress
    tilt-=.203*drive*follow
    raise+=1.06*stress
   }
  }
  if(p.dash>0){
   const frac=1-p.dash/.295
   const angle=Math.atan2(-p.dodge.dz,p.dodge.dx)
   pivot.rotation.y=angle
   flip=-tau*soften(frac);lift=.32*Math.sin(frac*pi)
   twist+=yaw-angle;raise+=.46;stretch-=.125*Math.sin(frac*pi)
  }else pivot.rotation.y=yaw
  if(win){lift=.211*Math.max(0,Math.sin(7*t));raise=1.62;hammerX=.38;hammerZ=-.48}
  if(defeat){tilt=-.32;stretch=.69;hammerX=1.87}
  if(p.flash){tilt+=.42*p.flash/.27;stretch-=.086}
  shoulder.rotation.z+=raise
  pivot.position.y=.647+lift
  pivot.rotation.order='YXZ'
  pivot.rotation.z=flip
  turn.rotation.set(0,twist,tilt,'YXZ')
  body.scale.y=1.43*stretch*(1+idle*.014)
  hand.getWorldPosition(pos)
  handle.position.copy(body.worldToLocal(pos))
  handle.rotation.set(hammerX,0,hammerZ,'ZXY')
  shade.scale.setScalar(1-lift*.235)
  for(const mat of mats){
   mat.emissive.setRGB(p.flash*1.86,p.counter>0?.165:0,p.invulnerable>0?.229:0)
  }
  cue.visible=!preview&&!defeat&&!win
  cue.material.color.set(p.counter>0?0xfff7a2:p.roll>0?0xd3eeeb:p.slot===1?0xee7364:0x16b8ad)
 }
 paint(0)
 return {tick,paint}
}
