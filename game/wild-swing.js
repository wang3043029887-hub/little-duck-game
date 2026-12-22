import * as T from 'three'
import {sound} from './sound.js'
import {pendulum} from './wild-play.mjs?v=1'

export function makeSwing(scene,player,walks,ground,mixer,onKick){
  const frame=new T.Group(), pivot=new T.Group(), seat=new T.Group()
  const x=-4.9,z=-2.44,y=ground(x,z)
  frame.position.set(x,y,z)
  scene.add(frame)
  pivot.position.y=2.94
  seat.position.y=-2.41
  frame.add(pivot)
  pivot.add(seat)
  const ball=new T.SphereGeometry(1,14,10)
  const log=new T.CylinderGeometry(1,1,1,16)
  const paints=new Map()
  function part(parent,shape,c,x,y,z,w,h,d){
    if(!paints.has(c))paints.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}))
    const m=new T.Mesh(shape,paints.get(c))
    m.scale.set(w,h,d)
    m.position.set(x,y,z)
    m.castShadow=m.receiveShadow=true
    parent.add(m)
    return m
  }
  function flower(px,py,pz,size,c){
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4
      part(frame,ball,c,px-size*.67*Math.sin(a),py+size*.67*Math.cos(a),pz,size*.41,size*.62,size*.31).rotation.z=a
    }
    part(frame,ball,0xffa823,px,py,pz+size*.25,size*.47,size*.47,size*.35)
  }
  const wood=0xbe703a, honey=0xffad50
  for(const s of [-1,1]){
    for(const d of [-1,1]){
      part(frame,log,wood,s*1.23,1.39,d*.55,.127,3.38,.127).rotation.x=-d*.358
      part(frame,ball,0x925033,s*1.23,.098,d*1.03,.165,.2,.19)
      walks.block(x+s*1.23,z+d*1.03,.36)
    }
    part(frame,log,honey,s*1.23,1.07,0,.083,1.41,.083).rotation.x=Math.PI/2
    part(frame,ball,0xd48a44,s*1.23,2.98,.01,.2,.23,.19)
    part(frame,ball,0xfad083,s*1.52,2.94,0,.094,.145,.145)
    part(frame,new T.TorusGeometry(.164,.04,10,24),0xf6b127,s*.427,2.92,0,1,1,1).rotation.y=Math.PI/2
    part(seat,log,0xffd47c,s*.427,1.16,0,.032,2.23,.032)
    for(const h of [.07,.152,.23,2.12,2.2])part(seat,ball,0xc07c36,s*.427,h,0,.058,.05,.058)
    for(let i=0;i<7;i++){
      const u=i*.17
      part(frame,ball,i%2?0x639a32:0x94c943,s*(1.25-u*.57),3.1-.11*Math.sin(i),.137,.092,.164,.061).rotation.z=.96*s*(i%2?1:-1)
    }
    flower(1.27*s,2.99,.223,.175,0xfff9d6)
    flower(.91*s,3.075,.207,.119,0xff8e89)
    flower(1.23*s,2.71,.224,.088,0xffd249)
  }
  part(frame,log,wood,0,2.94,0,.146,3.04,.146).rotation.z=Math.PI/2
  for(let i=-2;i<=2;i++){
    const u=i*.19
    part(seat,log,i%2?0xd98944:0xe89c50,0,-.048,u,.099,1.36,.099).rotation.z=Math.PI/2
  }
  part(seat,ball,0xff9174,0,.026,0,.6,.103,.42)
  const tracks=[]
  for(const side of ['L','R']){
    const sign=side==='L'?-1:1
    for(const [part,x,z] of [['Thigh',0,1.18],['Foot',0,-.52],['UpperWing',-1.15*sign,.13],['ForeWing',-.53*sign,.41]]){
      const q=new T.Quaternion().setFromEuler(new T.Euler(x,0,z))
      tracks.push(new T.QuaternionKeyframeTrack(side+'_'+part+'.quaternion',[0],q.toArray()))
    }
  }
  const sit=mixer.clipAction(new T.AnimationClip('Swing',1,tracks))
  const model=pendulum()
  const panel=document.createElement('section')
  panel.hidden=true
  panel.className='play-panel swing'
  panel.innerHTML=`<button class="mount" aria-label="荡秋千 E" title="荡秋千"><svg width="31" height="29" viewBox="0 0 32 30" fill="none" stroke="#81502a" stroke-width="2.2" stroke-linecap="round"><path d="M3 4h26M6 4 2 26M26 4l4 22M10 5v15M22 5v15"/><rect x="7" y="18" width="18" height="6" rx="3" fill="#ff9972"/><circle cx="6" cy="4" r="3" fill="#ffcd49"/></svg>秋千<kbd>E</kbd></button>
    <div class="play-info"><div class="play-top"><strong title="在绿色区域蹬腿">等候</strong><span></span></div>
    <div class="line-track"><i></i><b></b></div>
    <div class="play-actions"><button class="action" aria-label="蹬一下 空格" title="指针回到绿区时蹬腿">蹬腿<kbd>空格</kbd></button><button class="stop">下来 <kbd>E</kbd></button></div></div>`
  document.body.append(panel)
  const move=panel.querySelector('.line-track b'), title=panel.querySelector('strong')
  const counter=panel.querySelector('span')
  let active=false,kicks=0
  const close=()=>Math.hypot(player.position.x-x,player.position.z-z)<2.18
  function reset(){
    active=false
    kicks=0
    model.reset()
    pivot.rotation.x=0
    player.rotation.x=0
    panel.hidden=true
  }
  function toggle(){
    if(active){
      reset()
      player.position.set(x,y,z+1.35)
      return true
    }
    if(!close())return false
    active=true
    model.reset()
    model.pump()
    sound('on')
    return true
  }
  function kick(){
    if(!active)return
    const hit=model.pump()
    if(hit===false)kicks=0
    if(hit){
      kicks++
      onKick?.(kicks)
      sound(kicks%5===0?'buy':'on')
    }
  }
  function update(dt,blocked){
    panel.hidden=blocked||(!active&&!close())
    panel.classList.toggle('riding',active)
    if(!active)return
    model.tick(dt)
    const a=model.angle
    pivot.rotation.x=a
    player.position.set(x,y+2.94-2.396*Math.cos(a),z-2.396*Math.sin(a))
    player.rotation.set(a*.82,-Math.PI/2,0,'XYZ')
    move.style.left=(50+Math.min(48,Math.max(-48,a*54)))+'%'
    panel.classList.toggle('ready',model.ready)
    const text=model.ready?'蹬腿':'等候'
    if(title.textContent!==text)title.textContent=text
    counter.textContent='× '+kicks
  }
  // Read-only samples for the face. The pendulum remains the only clock
  // for the seat and for the smile at the top of each forward arc.
  return {toggle,kick,reset,update,sit,pivot:frame.position,get active(){return active},panel,
    get angle(){return model.angle},get speed(){return model.speed}}
}
