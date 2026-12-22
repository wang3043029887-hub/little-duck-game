import * as T from 'three'
import {sound} from './sound.js'

const greetings=[
  {pose:'hello',text:'嗯？叫我呀？'},
  {pose:'tickle',text:'嘿嘿，好痒呀！'},
  {pose:'hop',text:'嘎嘎！起飞咯！'},
  {pose:'hello',text:'一起逛逛呀？'},
  {pose:'tickle',text:'再摸摸嘛～'},
  {pose:'hop',text:'嘿咻！跳高高！'}
]
const smooth=T.MathUtils.smoothstep
const pulse=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d))

export function townReaction(player,jump,shadow,face){
  const head=player.getObjectByName('Head')
  const left=player.getObjectByName('L_UpperWing')
  const right=player.getObjectByName('R_UpperWing')
  const root=player.getObjectByName('Root')
  const bubble=document.querySelector('#duck-reply')
  const text=bubble.querySelector('span')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const point=new T.Vector3()
  let next=0,pose=null,time=0

  function hit(ray,streetHit){
    // Only worn accessories are clickable. Refresh the skinned bounds on a
    // tap because the previous tap might have been at the top of a jump.
    const meshes=[]
    player.traverseVisible(node=>{
      if(node.isSkinnedMesh)node.computeBoundingSphere()
      if(node.isMesh)meshes.push(node)
    })
    const duck=ray.intersectObjects(meshes,false)[0]
    return !!duck && (!streetHit || duck.distance<streetHit.distance)
  }

  function clear(){
    if(!pose)return
    if(pose==='hop')jump.stop()
    head.rotation.set(0,0,0)
    left.rotation.set(0,0,0)
    right.rotation.set(0,0,0)
    root.position.y=0
    face.reset()
    shadow.scale.setScalar(1)
    shadow.material.opacity=.28
    bubble.hidden=true
    text.textContent=''
    pose=null
  }

  function greet(){
    clear()
    const line=greetings[next]
    next=(next+1)%greetings.length
    pose=line.pose
    time=0
    bubble.dataset.pose=pose
    text.textContent=line.text
    bubble.hidden=false
    sound(pose)
    if(pose==='hop' && !reduced.matches){
      jump.reset().setLoop(T.LoopOnce,1).setEffectiveTimeScale(1.14).play()
    }
  }

  // Called after the animation mixer. Walking and fittings take ownership
  // of the same bones only after clear() has released the greeting pose.
  function update(dt,camera){
    if(!pose){face.update(dt);return}
    time+=dt
    if(time>=2.65){clear();return}
    const p=player.position
    const yaw=Math.atan2(camera.position.x-p.x,camera.position.z-p.z)-Math.PI/2
    const delta=yaw-player.rotation.y
    player.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*
      (reduced.matches?1:1-Math.exp(-12*dt))
    const t=time
    const hold=pulse(t,.22,.55,1.36,1.95)
    const tickle=pose==='tickle'
    const smile=tickle?pulse(t,.25,.45,1.15,1.39):pulse(t,.31,.43,.74,.92)
    face.update(dt,{joy:smile,gleam:.5*hold,laugh:smile*(tickle?.76:.24)})
    if(!reduced.matches && pose!=='hop'){
      const bounce=Math.max(0,1-((t-.37)/.18)**2)
      const wiggle=Math.sin((t-.3)*14)
      root.position.y=tickle?0:.105*bounce
      head.rotation.x=hold*(tickle?-.29+.085*wiggle:.18)
      head.rotation.z=.13*hold-.12*pulse(t,.06,.15,.19,.32)
      left.rotation.x=hold*(tickle?.32+.16*wiggle:.93+.32*wiggle)
      right.rotation.x=-hold*(tickle?.32+.16*wiggle:.18)
    }
    shadow.scale.setScalar(1-.52*root.position.y)
    shadow.material.opacity=.28-.36*root.position.y

    // Reserve room for the crown and the jump. The bubble stays legible
    // while the head tilts, the window changes size or the user zooms.
    point.copy(p)
    point.y+=1.04+Math.max(root.position.y,pose==='hello' ? .09 : 0)
    point.project(camera)
    bubble.style.left=(point.x+1)*50+'%'
    bubble.style.top=Math.max(64,(1-point.y)*.5*innerHeight)+'px'
    const reveal=reduced.matches?1:pulse(t,.05,.25,2.30,2.64)
    bubble.style.opacity=reveal
    bubble.style.scale=.84+.16*reveal+(reduced.matches?0:.07*pulse(t,.15,.25,.26,.42))
  }
  return {hit,greet,clear,update,get active(){return !!pose},get busy(){return !!pose && time<.38}}
}
