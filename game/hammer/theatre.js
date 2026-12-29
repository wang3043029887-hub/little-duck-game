import * as T from 'three'
import {createQuality} from '../device-quality.mjs'
import {hero} from './hero.js'
import {creatures} from './creatures.js'
import {grove} from './grove.js'
import {effects} from './glints.js'
import {warnings} from './warnings.js'
import {stages,opponent} from './trials.mjs'
import {clamp,len,radius} from './patterns.mjs'

export async function theatre(canvas){
 const low=matchMedia('(prefers-reduced-motion:reduce)')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const quality=createQuality(renderer,'hammer')
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.05,100)
 const sun=new T.DirectionalLight(0xfff8ed,1.85)
 sun.position.set(-6.21,11.15,4.1);sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:26})
 sun.shadow.normalBias=.019;sun.shadow.bias=-.00051
 const ambient=new T.HemisphereLight(0xfffbf3,0xe1d9d1,1.45)
 const rim=new T.DirectionalLight(0xfff3eb,1.04)
 rim.position.set(3,4,-5)
 scene.add(ambient,sun,rim)
 const garden=grove(scene,sun,ambient)
 const me=await hero(scene)
 let partner=null,loadingPartner
 // The second independent skeleton and mixer are only allocated for co-op.
 function preparePair(){
  if(!loadingPartner)loadingPartner=hero(scene,true).then(value=>{partner=value}).catch(error=>{
   loadingPartner=null
   throw error
  })
  return loadingPartner
 }
 const others=creatures(scene),danger=warnings(scene),fx=effects(scene,low)
 const aim=new T.Vector3(),v=new T.Vector3()
 const sample={p:{select:true,x:-1.43,z:1.19,yaw:-1.354,flash:0,speed:0},foes:[],marks:[],phase:'menu'}
 let onMenu=false,shake=0,time=0,cx=0,cz=0,first=true,lastStage=-1,lastWave=-1
 let w=0,h=0,layout={top:90,bottom:128},pairDistance=0
 function resize(){
  pairDistance=0
  w=innerWidth;h=innerHeight
  quality.resize(w<720?1.55:1.65)
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  camera.updateProjectionMatrix()
 }
 function show(index,paint,top,bottom,practice,mode){
  const relay=mode==='relay'
  layout={top,bottom}
  me.paint(paint)
  const stage=opponent(relay?0:index,mode)
  const drill=practice&&practice!=='phase'
  const kind=practice==='still'?'log':drill?'bud':stage.id
  sample.foes=[{kind,id:0,boss:!drill,x:drill?1.032:1.049,z:drill?1.24:.041,dx:-.312,dz:1,select:true,recover:0}]
  sample.p.x=drill?-.54:['coral','tide'].includes(stage.id)?-1.75:-1.493
  sample.p.z=relay?2.17:1.19
  if(relay){
   sample.p.x=.14
   sample.foes=stages.map((s,i)=>({...sample.foes[0],id:i,kind:s.id,x:(i-1)*2.846,z:i===1?-1.69:-.315,dx:(1-i)*.3}))
  }
  sample.p.yaw=-1.29
  garden.change(relay?0:index)
 }
 function project(x,y,z){
  v.set(x,y,z).project(camera)
  return {x:(v.x*.5+.5)*w,y:(.5-.5*v.y)*h,on:v.z<1&&v.z> -1}
 }
 function event(e){
  fx.push(e)
  if(e.type==='wave'){first=true;fx.clear()}
  if(!low.matches){
   if(e.type==='hurt')shake=.126
   if(e.type==='impact'&&e.n)shake=['crush','nova','counter','comet'].includes(e.id)?.116:.037
   if(e.type==='break')shake=.152
  }
 }
 function compose(st,dt){
  if(st===sample){
   const usable=Math.max(124,h-layout.top-layout.bottom)
   // Leave room for the hammer head on square screens and tall phones.
   const distance=Math.max(6.18*h/usable,11.1*h/w)
   const wide=['coral','tide'].includes(st.foes[0].kind)
   const relay=st.foes.length>1
   const z=relay?Math.max(6.73*h/usable,15.93*h/w):distance*(wide?1.05:st.foes[0].boss?1:.77)
   const y=relay?.96:st.foes[0].boss?1.24:.924
   camera.fov=37
   camera.position.set(0,y+z*.256,z*.967+.571)
   aim.set(0,y,.571)
   camera.lookAt(aim)
   camera.setViewOffset(w,h,0,(layout.bottom-layout.top)/2,w,h)
   return
  }
  const {p,foes}=st
  const nearest=foes.reduce((near,f)=>!near||len(f,p)<len(near,p)?f:near,null)
  const target=nearest||p
  const narrow=w/h<.93
  const blend=target.boss?.425:.24
  let px=p.x+clamp((target.x-p.x)*blend,-1.41,1.41)
  let pz=p.z+clamp((target.z-p.z)*blend,-1.68,1.68)
  // Give the wider ring more breathing room while keeping the duck readable.
  let distance=Math.max(14.85,12.6*h/w)
  if(st.mate){
   const xs=[p.x,target.x,st.mate.x],zs=[p.z,target.z,st.mate.z]
   const left=Math.min(...xs),right=Math.max(...xs),front=Math.max(...zs),back=Math.min(...zs)
   px=(left+right)/2;pz=(front+back)/2
   distance=Math.max(distance,(right-left+4.5)*1.78*h/w,(front-back+4.2)*1.91)
   if(!pairDistance||first)pairDistance=distance
   else pairDistance+=(distance-pairDistance)*(1-Math.exp(-dt*(distance>pairDistance?8:3.7)))
   distance=pairDistance
  }
  const travelX=radius-(narrow?2.1:Math.min(3.9,2.6*w/h))
  const travelZ=radius-(narrow?3.15:2.12)
  const x=clamp(px,-travelX,travelX)
  const z=clamp(pz,-travelZ,travelZ)
  const a=first?1:1-Math.exp(-dt*(p.dash?12.1:6.8))
  cx+=(x-cx)*a;cz+=(z-cz)*a
  first=false
  aim.set(cx,.709,cz)
  const tilt=narrow?.936:.858
  camera.position.set(cx,.709+distance*Math.sin(tilt),cz+distance*Math.cos(tilt))
  camera.lookAt(aim)
  camera.fov=37+(st.slow?-.81*clamp(st.slow*4,0,1):0)
  camera.far=Math.max(100,distance+25)
  camera.setViewOffset(w,h,0,narrow?.038*h:0,w,h)
  if(shake>0){camera.position.x+=Math.sin(time*153)*shake;camera.position.y+=Math.cos(time*178)*shake*.49}
 }
 function render(live,dt){
  const state=live||sample
  if(w!==innerWidth||h!==innerHeight)resize()
  if(onMenu===!!live||live&&(lastStage!==live.stage||lastWave!==live.wave)){
   onMenu=!live;first=true;shake=0;fx.clear()
   if(live){lastStage=live.stage;lastWave=live.wave;garden.change(live.stage)}
  }
  let step=dt
  if(state.freeze>0)step=0
  if(onMenu&&low.matches)step=0
  time+=step
  compose(state,dt)
  // Portrait framing pulls the camera back. Keep mist beyond the fighters.
  scene.fog.near=camera.position.distanceTo(aim)+4.3
  scene.fog.far=scene.fog.near+25
  shake=Math.max(0,shake-dt*.86)
  me.tick(state.p,time,step,state.phase,state.foes)
  partner?.tick(state.mate,time,step,state.phase,state.foes)
  others(state.foes,time,state.slow?step*.23:step)
  garden.tick(low.matches?0:time)
  danger(state.marks)
  fx.tick(state,time,state.freeze?dt*.12:step)
  quality.tick(performance.now())
  renderer.render(scene,camera)
 }
 resize()
 return {show,render,event,project,resize,preparePair}
}
