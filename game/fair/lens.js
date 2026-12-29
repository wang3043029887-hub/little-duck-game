import * as T from 'three'
import {bend} from '../gate-path.mjs'
import {lots} from './lots.mjs'

const limited=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=T.MathUtils.clamp
// A portrait temporarily uses the live rigs and the actual clothes. Snapshot
// the transforms that are touched, and put everyone back before street input
// can resume. The normal camera, zoom and walking destinations stay separate.
export function makeLens({renderer,scene,player,shadow,neighbors,mixer,decor,updateGate,updateHorizon,close}){
 const camera=new T.PerspectiveCamera(42,1,.05,190)
 const saved=[player,shadow,...neighbors.flatMap(({root,sleeve,face})=>[root,sleeve,face])]
   .map(object=>({object,position:object.position.clone(),rotation:object.rotation.clone(),visible:object.visible}))
 const origin=saved[0].position
 const center=new T.Vector3()
 let plan,time=0,paused=false
 document.body.classList.add('town-preview')
 function render(dt){
  if(paused||!plan)return
  if(!limited.matches)time+=dt
  const {index,who,scale,angle,tilt}=plan
  const group=who===1,solo=who===0,empty=who===5
  const n=group?4:solo||empty?1:2
  const corner=lots[index-2]
  const side=index===1?-1:corner?.side||0
  const z=index===0?clamp(origin.z,-27,5):index===1?-3.14:corner?corner.z+.31:-26.75
  const offset=index===0?clamp(origin.x-bend(origin.z),group?-1.2:-2.4,group?1.2:2.4):
    side*(empty?3.36:group?1.24:1.93)
  const aim=-side*.735+angle+(index===0?-offset*.155:0)
  const dist=3.86
  const midX=bend(z)+offset
  center.set(midX,tilt+(side?.827:.794),z)
  const c=Math.cos(aim),s=Math.sin(aim)
  camera.position.set(clamp(midX+s*dist,bend(z+c*dist)-2.9,bend(z+c*dist)+2.9),1.35,z+c*dist)
  const yaw=Math.atan2(camera.position.x-midX,camera.position.z-z)
  camera.aspect=innerWidth/innerHeight
  const height=Math.max(2.78,(group?4.56:!side&&solo?1.83:3.22)/camera.aspect)
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(height/(2*scale*center.distanceTo(camera.position))))
  camera.updateProjectionMatrix()
  camera.lookAt(center)
  camera.updateMatrixWorld()
  const right=Math.cos(yaw),front=Math.sin(yaw)
  const centerBias=side&&!empty?-side*(group?.14:.42):0
  function place(actor,i,duck){
   const along=(i-(n-1)*.5)*(group?.906:1.02)+centerBias
   const toward=duck&&group?.24:0
   const x=midX+along*right+toward*front,d=z-along*front+toward*right
   actor.position.set(x,Math.abs(x-bend(d))>3?.088:0,d)
   actor.rotation.y=Math.atan2(camera.position.x-x,camera.position.z-d)-(duck?Math.PI/2:0)
  }
  player.visible=shadow.visible=!empty
  place(player,group?1:(side===1?n-1:0),true)
  shadow.position.copy(player.position);shadow.position.y+=.009
  for(const [i,f] of neighbors.entries()){
   f.root.visible=group||i===who-2
   if(!f.root.visible)continue
   place(f.root,group?[0,2,3][i]:(side===1?0:1),false)
   const phase=time*2.14+i*1.67
   f.sleeve.rotation.z=2.14+.32*Math.cos(phase*3)
   f.face.rotation.set(-.091,0,.101*Math.sin(phase))
   f.face.position.y=.704+.014*Math.sin(phase)
  }
  if(!limited.matches)mixer.update(dt)
  decor.tick(dt,player.position)
  updateGate(dt,player.position,camera)
  updateHorizon(dt)
  renderer.render(scene,camera)
 }
 return {canvas:renderer.domElement,render,pose(value){plan=value},freeze(on){paused=on},destroy(){
  for(const {object,position,rotation,visible} of saved){
   object.position.copy(position);object.rotation.copy(rotation);object.visible=visible
  }
  document.body.classList.remove('town-preview')
  close()
 }}
}
