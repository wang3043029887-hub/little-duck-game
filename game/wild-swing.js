import * as T from 'three'
import {sound} from './sound.js'
import {pendulum} from './wild-play.mjs?v=1'
import {carve,daisy,leaf,mould,tendril} from './wild-craft.js'

const {PI,sin,cos}=Math
const amber=0xd69653,cedar=0xb97649,bark=0x844e37,brass=0xd89b49,
  rim=0xffd687,rope=0xf8d99b,green=0x658a4e

function climbingFlowers(k,s){
  // One vine runs up the front leg and over the crosspiece at each joint.
  tendril(k,green,[[.045,2.23,.405],[-.085,2.46,.304],[.03,2.65,.245],
    [.085,2.9,.175],[-.03,3.09,.145],[-.28,3.02,.161],[-.59,3.12,.058]].map(([x,y,z])=>[x*s,y,z]),.018)
  for(const [x,y,z,a] of [[.082,2.26,.398,-.92],[-.14,2.48,.293,.94],[.068,2.58,.279,-2.22],
    [-.092,2.72,.228,1.08],[.167,2.9,.162,-1.95],[.098,3.112,.112,-.8],
    [-.136,3.134,.104,.76],[-.284,2.995,.164,1.95],[-.473,3.139,.077,.48],
    [-.574,3.087,.101,1.91]]){
    k.add(leaf,a>0?0x829f57:green,s*x,y,z,.082,.14,.089,0,.15,a*s)
  }
  daisy(k.at(s*.014,2.984,.206,s*.17,-.19,.25),.208)
  daisy(k.at(s*-.327,3.055,.195,s*-.15,-.28,.4),.128,0xf49886,6)
  daisy(k.at(s*.036,2.655,.279,0,.14),.102,0xf8ca71,6)
}

function buildSwing(frame,seat){
  const fixed=carve(frame,'花藤木架'),moving=carve(seat,'双股吊绳与坐垫')
  const beam=fixed.at(0,2.94,0,0,0,-PI/2)
  beam.lathe(cedar,[[0,-1.545],[.114,-1.545],[.148,-1.49],[.148,1.49],[.114,1.545],[0,1.545]],0,1,0,0,26)
  const loop=new T.TorusGeometry(.048,.014,6,16)
  for(const s of [-1,1]){
    const joint=fixed.at(s*1.23,0,0,s===1?0:PI)
    for(const d of [-1,1]){
      const leg=joint.at(0,1.39,d*.55,0,-d*.358)
      leg.lathe(cedar,[[.136,-1.42],[.126,.57],[.114,1.63]],0,1,0,0,20)
      leg.lathe(bark,[[0,-1.584],[.148,-1.584],[.166,-1.525],[.164,-1.36],
        [.148,-1.29],[.139,-1.241],[.126,-1.23]],0,1,0,0,18)
      leg.cylinder(brass,0,-1.296,0,.161,.039)
      leg.cylinder(amber,0,-1.469,0,.172,.023)
      const grain=[[-.069,-1.1],[-.083,-.79],[-.08,-.6],[-.057,-.29],[-.065,.04]]
      const bend=grain.map(([x,y])=>[x,y,d*Math.sqrt((.13-.005*y)**2-x*x)])
      tendril(leg,0xc48353,bend,.005,13,4)
      tendril(leg,0xa76640,[[.035,.21,d*.123],[.028,.62,d*.123],[.02,.81,d*.125],[.041,1.1,d*.114]],.004,9,4)
      leg.cylinder(bark,0,1.276,0,.128,.143)
      for(const h of [1.225,1.321])leg.cylinder(amber,0,h,0,.132,.028)
      // The cross pin goes through the brace into the outer face of each pole.
      leg.cylinder(bark,.123,-.337,0,.082,.033,0,PI/2)
      leg.bead(brass,.143,-.337,0,.043)
    }
    joint.cylinder(amber,0,1.07,0,.073,1.37,PI/2)
    joint.cylinder(bark,.214,2.94,0,.16,.066,0,PI/2)
    joint.cylinder(brass,.26,2.94,0,.157,.035,0,PI/2)
    joint.cylinder(amber,.309,2.94,0,.127,.032,0,PI/2)
    joint.cylinder(bark,.333,2.94,0,.053,.022,0,PI/2)
    joint.bead(rim,.35,2.94,0,.03)
    climbingFlowers(fixed.at(s*1.23,0,0),s)

    // Closed collars rotate concentrically with the original pendulum. The
    // short fork below each grip keeps the board from tipping fore and aft.
    const u=s*.427
    fixed.cylinder(bark,u,2.94,0,.159,.15,0,PI/2)
    fixed.cylinder(brass,u,2.94,0,.17,.088,0,PI/2)
    moving.add(loop,brass,u,2.218,0)
    moving.cylinder(rope,u,1.231,0,.029,1.832)
    const twist=[]
    for(let i=0;i<=144;i++){
      const a=i*PI*.25
      twist.push([u+.03*cos(a),.346+1.792*i/144,.03*sin(a)])
    }
    tendril(moving,0xdfb273,twist,.006,144,5)
    for(const h of [.319,2.139]){
      moving.cylinder(bark,u,h,0,.044,.097)
      for(const d of [-1,1])moving.cylinder(brass,u,h+d*.035,0,.047,.021)
    }
    for(const d of [-1,1]){
      const x=s*.512,z=d*.254
      moving.bar(rope,[u,.311,0],[x,.078,z],.022)
      moving.bead(brass,x,.085,z,.031)
      moving.add(loop,brass,x,.045,z,1,1,1,PI/2)
      moving.cylinder(bark,x,.003,z,.069,.031)
      moving.cylinder(brass,x,.018,z,.057,.021)
      moving.cylinder(brass,x,-.148,z,.047,.053)
      moving.cylinder(bark,s*.552,-.07,d*.413,.036,.019,PI/2)
      moving.bead(brass,s*.552,-.07,d*.422,.025)
    }
  }
  moving.box(amber,0,-.064,0,1.38,.144,.832,.059)
  moving.box(bark,0,-.132,0,1.296,.062,.762,.031)
  const soft=v=>Math.sign(v)*Math.abs(v)**.59
  const cushion=mould(24,12,(x,y,z)=>[soft(x),soft(y),soft(z)])
  moving.add(cushion,0xdb6d60,0,.037,0,.434,.049,.347)
  moving.add(cushion,0xffdda9,0,.054,0,.444,.016,.354)
  moving.add(cushion,0xf49580,0,.072,0,.434,.055,.344)
  fixed.finish()
  moving.finish()
}

export function makeSwing(scene,player,walks,ground,mixer,onKick){
  const frame=new T.Group(), pivot=new T.Group(), seat=new T.Group()
  const x=-4.9,z=-2.44,y=ground(x,z)
  frame.position.set(x,y,z)
  scene.add(frame)
  pivot.position.y=2.94
  seat.position.y=-2.41
  frame.add(pivot)
  pivot.add(seat)
  buildSwing(frame,seat)
  for(const side of [-1,1])for(const d of [-1,1])walks.block(x+side*1.23,z+d*1.03,.36)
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
    get angle(){return model.angle},get speed(){return model.speed},get streak(){return kicks}}
}
