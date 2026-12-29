import * as T from 'three'
import {clay} from '../town-clay.js'
import {icon} from './icons.js'
import {screen,$,camera,player,burst} from './view.js'
import {sound,toast} from './feedback.js'
const crownGeo=()=>{
 const k=clay()
 k.cylinder(0xf8a629,0,0,0,.53,.27)
 k.ring(0xffe570,0,-.12,0,.54,.065,Math.PI/2)
 for(let i=0;i<6;i++){
  const b=k.at(0,0,0,Math.PI*i/3)
  b.box(0xffc132,0,.1,.408,.38,.38,.16,.035,.785)
  b.ball(0xffda51,0,.39,.414,.094)
  b.ball(i%2?0x42f0fa:0xff5286,0,.056,.536,.076,.088,.04)
 }
 return k.mesh()
}
export function crownQuest(parent){
 const root=new T.Group(),model=crownGeo()
 const light=new T.Mesh(new T.CylinderGeometry(.91,.91,.07,48),new T.MeshBasicMaterial({color:0xffeb70}))
 const halo=new T.Mesh(new T.TorusGeometry(1,.054,8,36),new T.MeshBasicMaterial({color:0xfffbac}))
 halo.rotation.x=Math.PI/2
 const trail=new T.Group()
 for(let i=0;i<12;i++){
  const part=new T.Mesh(new T.OctahedronGeometry(.086),light.material);trail.add(part)
 }
 const bubble=new T.Mesh(new T.SphereGeometry(1.97,32,16),new T.MeshStandardMaterial({color:0xfff6b7,transparent:true,opacity:.36,depthWrite:false}))
 const shield=new T.Mesh(new T.TorusGeometry(1.85,.065,8,56),light.material)
 shield.rotation.x=Math.PI/2
 root.add(model,halo,light)
 parent.add(root,trail,bubble,shield)
 let foe,button,goal
 function hide(){
  root.visible=trail.visible=bubble.visible=shield.visible=false
  button?.remove();button=null;foe=null;goal=null
 }
 function start(e,point){
  if(foe||e.crownLost)return
  e.crownLost=true;foe=e
  const p=player.position,side=p.x>0?-1:1
  if(point)root.position.set(point[0],.09,point[1])
  else root.position.set(side*4.8,.09,p.z>0?-1.8:1.8)
  root.visible=trail.visible=bubble.visible=shield.visible=true
  button=document.createElement('button');button.className='crown-guide';button.dataset.do='follow'
  button.ariaLabel='追上王冠 [C]';button.ariaKeyShortcuts='C';button.title=button.ariaLabel
  button.innerHTML=icon('trophy',32)+'<b>夺冠</b>'
  $('tags').append(button)
  update(0)
  toast(point?'帮队友夺冠 · 跑进金圈':'跑进金圈，夺回王冠')
 }
 function update(t){
  if(!foe)return
  const target=root.position,p=player.position
  model.position.y=1.04+Math.sin(t*3.8)*.15
  model.rotation.y=t*1.35
  halo.scale.setScalar(1.24+.14*Math.cos(t*5))
  halo.position.y=.08
  bubble.position.copy(foe.p);bubble.position.y+=1.31
  shield.position.copy(bubble.position);shield.position.y+=Math.sin(t*4)*.48
  for(let i=0;i<trail.children.length;i++){
   const part=trail.children[i]
   const a=((i+t*1.6)%12)/12
   part.position.lerpVectors(p,target,a)
   part.position.y=.19+.19*Math.sin(Math.PI*a)
   part.rotation.y=t*2;part.scale.setScalar(1.48-a*.56)
  }
  const projection=screen(target.x,2.12,target.z)
  let x=projection.x,y=projection.y
  const front=camera.getWorldDirection(new T.Vector3())
  if(!projection.visible||y<82||y>innerHeight-120){
   const sign=front.x*(target.z-p.z)-front.z*(target.x-p.x)>0?1:-1
   x=sign>0?innerWidth-63:63;y=innerHeight*.4
  }
  if(!button.isConnected)$('tags').append(button)
  button.style.left=Math.max(55,Math.min(innerWidth-55,x))+'px';button.style.top=y+'px'
 }
 function recover(){
  if(!foe)return
  const at=root.position
  burst(at.x,1,at.z,[0xffdb30,0xffec99,0xff8f3d],42)
  foe.stun=2.6
  hide();sound('up')
 }
 hide()
 return {start,hide,update,recover,follow(){if(foe)goal=root.position},cancel(){goal=null},get goal(){return goal},get foe(){return foe},get at(){return root.position}}
}
