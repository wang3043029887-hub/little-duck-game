import * as T from 'three'
import {createQuality} from '../device-quality.mjs'
import {dressPlayer} from './wardrobe.js'
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js'
import {createDuckExpression} from '../jump-face.js?v=28-face1'

import {shade,sky} from './land.js'
import {angleDelta} from '../movement.mjs'
export const $=id=>document.getElementById(id)
export const canvas=$('world')
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.045,210)
export const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
const quality=createQuality(renderer,'manor')
scene.add(camera)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.setClearColor(0x91e3fa)
export const sun=new T.DirectionalLight(0xfff2d2,2.14)
sun.position.set(-13,22,10);sun.castShadow=true
sun.shadow.mapSize.set(1536,1536)
Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:.1,far:63})
sun.shadow.normalBias=.021;sun.shadow.bias=-.00028
const dome=sky(scene)
const ambient=new T.HemisphereLight(0xfffaff,0xffdfa9,1.77)
scene.fog=new T.Fog(0xd5f7ee,22,66)
scene.add(sun,ambient,sun.target)
export const scenery=new T.Group(),battlefield=new T.Group(),player=new T.Group(),sparkles=new T.Group(),guestGroup=new T.Group()
scene.add(scenery,battlefield,player,sparkles,guestGroup);battlefield.visible=false
export const body=new T.Group();player.add(body)
const contact=shade(scene,0,0,1.36,1.04)
const glow=new T.PointLight(0xffe4ab,0,4.5,1.6)
scene.add(glow)
let skyMode='day',weather='clear',stage=-1
export function lighting(i=-1,mode='day',air='clear'){
 scene.fog.near=22;scene.fog.far=66
 stage=i
 weather=i<0?air:'clear'
 skyMode=i<0?mode:i===2?'night':i===1?'sunset':'day'
 const night=skyMode==='night',peach=skyMode==='sunset',home=i<0
 sun.intensity=night?(home?1.28:1.5):peach&&home?2.34:2.14
 sun.position.set(...(home&&peach?[-18,13,-9]:home&&night?[9,20,-9]:[-13,22,10]))
 sun.color.set(night?(home?0x9bafff:0xb7d3ff):peach?(home?0xffb373:0xffd3b5):0xfff2d2)
 ambient.intensity=night&&home?1.43:peach&&home?1.49:1.77
 ambient.color.set(night?(home?0x9ba9fb:0xc1c0ff):peach?0xffe3f0:0xfffaff)
 ambient.groundColor.set(night&&home?0x816aae:peach&&home?0xffb380:0xffdfa9)
 scene.fog.color.set(night?(home?0x555499:0x8675cb):peach?0xffdecf:0xd5f7ee)
 if(weather!=='clear'){
  const rain=weather==='rain'
  scene.fog.near=rain?16:20;scene.fog.far=rain?41:49
  scene.fog.color.lerp(new T.Color(night?0x434f80:rain?0xb3cee1:0xf4faff),.74)
  sun.intensity*=rain?.54:.73
  const tint=new T.Color(night?0x97aeed:rain?0xd4e7ff:0xecfdff)
  ambient.color.lerp(tint,.38)
  ambient.groundColor.lerp(tint,rain?.39:.57)
  if(!rain)ambient.intensity+=.15
 }
}
export function farmLight(mode,air){if(stage!==-1||skyMode!==mode||weather!==air)lighting(-1,mode,air)}
let pixelLimit=1.6
export function resize(limit=pixelLimit){
 pixelLimit=typeof limit==='number'?limit:pixelLimit
 quality.resize(pixelLimit)
 renderer.shadowMap.enabled=pixelLimit>1
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
}
resize()
window.addEventListener('resize',resize)
// Use the original GLB for every skill set. Its authored skin and hierarchy stay intact.
let mixer,idle,run,current,face
export async function duck(){
 const model=await new GLTFLoader().loadAsync('assets/duck.glb?v=24.2',e=>{
  if(e.total)$('load').querySelector('progress').value=10+45*e.loaded/e.total
 })
 const source=model.scene
 dressPlayer(source)
 source.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material.metalness=0;o.material.roughness=.8}})
 source.updateMatrixWorld(true)
 face=createDuckExpression(source)

 mixer=new T.AnimationMixer(source)
 const anim=n=>mixer.clipAction(model.animations.find(a=>a.name===n))
 idle=anim('Walk');run=anim('FastWalk')
 body.add(source)

 return model
}
const geo=new T.IcosahedronGeometry(.065,0)
const mats=new Map(),bits=[]
function paint(c){
 if(!mats.has(c))mats.set(c,new T.MeshBasicMaterial({color:c}))
 return mats.get(c)
}
export function burst(x,y,z,col,n=12,speed=1){
 for(let i=0;i<n&&bits.length<230;i++){
  const part=new T.Mesh(geo,paint(Array.isArray(col)?col[i%col.length]:col))
  const a=Math.random()*6.28,r=(.6+Math.random()*1.3)*speed
  const v=new T.Vector3(Math.cos(a)*r,(1.6+Math.random()*2.4)*speed,Math.sin(a)*r)
  part.position.set(x,y,z);sparkles.add(part)
  bits.push({part,v,life:.3+Math.random()*.35})
 }
}
export function clearBits(){for(const {part} of bits)part.removeFromParent();bits.length=0}
let action=0,actionTime=0,tool,leap=0
export function gesture(kind,model){
 action=.46;actionTime=.46
 if(kind==='sickle'||kind==='tree')face.celebrate()
 if(tool)tool.removeFromParent()
 tool=model
 if(tool)body.add(tool)
}
export function jump(){
 if(!leap)leap=.54
}
export function resetPose(){action=0;leap=0;tool?.removeFromParent();tool=null;player.position.y=0;body.rotation.z=0;face.reset()}
const av=new T.Vector3()
export function screen(x,y,z){
 av.set(x,y,z).project(camera)
 return {x:Math.round((av.x+1)*innerWidth*.5),y:Math.round((1-av.y)*innerHeight*.5),visible:av.z<1&&av.z> -1&&Math.abs(av.x)<1.05&&Math.abs(av.y)<1.06}
}
export function update(dt,time,speed,dir,ground=0,first=false){
 const next=speed>3?run:speed>.01?idle:null
 if(next!==current){current?.fadeOut(.12);next?.reset().fadeIn(.12).play();current=next}
 if(current)current.timeScale=Math.min(2.4,speed/(current===run?3.7:1.8))
 mixer.update(dt)
 if(dir!=null)player.rotation.y+=angleDelta(player.rotation.y,dir)*(1-Math.exp(-dt*20))
 if(leap>0)leap=Math.max(0,leap-dt)
 face.update(dt,{joy:Math.sin(leap/.54*Math.PI)**2})
 action=Math.max(0,action-dt)
 const press=action?Math.sin(Math.PI*action/actionTime):0
 if(tool){
  tool.position.set(.38,.45+.06*press,.34);tool.rotation.z=.52-press*1.5
  if(!action){tool.removeFromParent();tool=null}
 }
 body.rotation.z=-.31*press
 body.scale.y=1-.09*press+(current?0:.012*Math.sin(time*3.1))
 player.position.y=ground+Math.sin(leap/.54*Math.PI)*.83
 contact.visible=player.visible&&!first
 contact.position.set(player.position.x,ground+.017,player.position.z)
 player.visible=!first
 glow.visible=stage<0&&skyMode!=='day'&&pixelLimit>1
 if(glow.visible){
  glow.position.copy(player.position)
  glow.position.y+=2.1;glow.position.z+=.54
  glow.intensity=skyMode==='night'?3.5:1.45
 }
 for(let i=bits.length-1;i>=0;i--){
  const b=bits[i];b.life-=dt;b.v.y-=dt*8
  b.part.position.addScaledVector(b.v,dt)
  b.part.scale.setScalar(Math.min(1,b.life*4))
  if(b.life<=0){b.part.removeFromParent();bits.splice(i,1)}
 }
 dome(time,camera,skyMode,weather)
}
export function fov(next){
 if(Math.abs(next-camera.fov)>.001){camera.fov=next;camera.updateProjectionMatrix()}
}
export function render(now){
 // Initial assembly and still photos also call render(), outside the frame loop.
 if(now!==undefined)quality.tick(now)
 renderer.render(scene,camera)
}
