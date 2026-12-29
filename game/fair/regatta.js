import * as T from 'three'
import {clay} from '../town-clay.js'
import {aqua,cream,wood,red,gold,star} from './models.js'
import {launchX,makeCourse} from './course.mjs'
import {pic} from './art.js'

function gate(width){
 const k=clay(),r=width+.47
 for(const d of [-1,1]){
  const buoy=k.at(r*d,0,0)
  buoy.ball(red,0,.116,0,.192,.224,.194)
  buoy.ring(cream,0,.12,0,.187,.033,Math.PI/2)
  buoy.cylinder(wood,0,.922,0,.043,1.53)
  for(let i=0;i<5;i++)buoy.cylinder(i%2?aqua:cream,0,.383+.26*i,0,.061,.26)
  buoy.bead(gold,0,1.673,0,.109)
  for(let j=0;j<7;j++){
   const len=7-j
   buoy.box(j<3?red:gold,d*(.083+j*.067),1.425,0,.082,.043*len,.038,.012,0,0,-d*.19)
  }
  buoy.ring(0xfff5de,0,.015,0,.33,.02,Math.PI/2)
 }
 k.bar(0x874a2a,[-r,1.717,0],[r,1.717,0],.021)
 for(let i=-3;i<=3;i++){
  const p=k.at(i*r*.24,1.625,0)
  p.box(i%2?0xf28161:cream,0,0,0,.211,.18,.043,.012)
 }
 const post=k.mesh()
 post.material=post.material.clone()
 post.material.transparent=true
 const coin=clay()
 coin.cylinder(wood,0,1.776,0,.298,.096,Math.PI/2)
 coin.cylinder(aqua,0,1.776,.077,.278,.103,Math.PI/2)
 coin.ring(cream,0,1.776,.121,.228,.02)
 star(coin.at(0,1.776,.131),0xffde74,.192)
 for(const d of [-1,1])coin.bar(gold,[d*.263,.065,.87],[0,.065,.46],.058)
 const token=coin.mesh()
 const group=new T.Group()
 group.add(post,token);group.rotation.y=Math.PI/2
 return {group,post,token}
}
export function regatta({tier,meter,say,sfx,end,slow},{scene,river,player,center,view,bank}){
 const course=makeCourse(tier)
 const models=course.gates.map(g=>{
  const model=gate(g.width),x=launchX-g.d
  model.group.position.set(x,0,center(x)-g.side)
  scene.add(model.group)
  return model
 })
 let last='',completed=false
 function labels(){
  const turn=course.steer
  const sec=Math.floor(course.time)
  const text=course.count+' / '+course.goal+'　'+sec+'s'
  const mark=text+turn+course.reverse
  if(mark===last)return
  last=mark
  const dir=turn?turn<0?'left':'right':course.reverse?'down':'up'
  meter.innerHTML=text+'<span class="f-heading '+dir+'">'+pic(dir==='left'?'left':'right')+'</span>'
  meter.setAttribute('aria-label',text+'，'+({left:'向左',right:'向右',up:'向前',down:'后退'})[dir])
 }
 function place(){
  const x=course.x,z=center(x)-course.side
  player.position.set(x,.39,z)
  player.rotation.y=Math.PI-Math.atan2(course.drift-.22*Math.cos(x*.39),4.15)
  for(const [i,m] of models.entries()){
   m.group.visible=i>=course.count
   m.token.visible=i===course.count
   // Keep a buoy in front of the camera from hiding the passenger on a miss.
   m.post.material.opacity=i===course.count&&x-m.group.position.x<.94?.33:1
   if(!slow)m.group.position.y=.025*Math.sin(2.8*course.time+i)
  }
  labels()
 }
 river.startAfloat(launchX)
 view(Math.PI/2,.64,1.09)
 place()
 return {
  paddle(input,dt){
   const event=course.tick(dt,input)
   place()
   input.x=input.z=0;input.yaw=Math.PI/2;input.pitch=.64;input.zoom=1.09;input.gait='idle'
   if(event==='gate')sfx('coin')
   if(event==='miss'){say('调好方向，往回划过彩门');sfx('off')}
   if(course.done)completed=true
  },
  step(){if(completed)end(course.points)},
  destroy(){
   for(const m of models){
    m.group.removeFromParent();m.post.material.dispose();m.post.geometry.dispose();m.token.geometry.dispose()
   }
   bank()
  }
 }
}
