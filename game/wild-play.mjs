// Seconds, radians and world units. Timing is advanced by the game clock, never
// by DOM timeouts. Pausing the clock also pauses a bite or a fight in photo mode.
export const fishTypes=[
  {name:'蜜橘锦鲤',body:'#ff9b45',fin:'#ed5b39',spots:'#fff2ae',size:16,move:.06},
  {name:'薄荷青鳞',body:'#5ad5b4',fin:'#279d9d',spots:'#d4ffda',size:21,move:.11},
  {name:'桃花胖鲤',body:'#ff99ad',fin:'#dd587a',spots:'#fff0be',size:26,move:.14},
  {name:'星月蓝鳍',body:'#78baff',fin:'#676dd0',spots:'#ffeb90',size:31,move:.16}
]
export function fishingGame(random=Math.random){
  let phase='idle',elapsed=0,wait=0,held=false,strain=0,progress=0,danger=0
  let fish,catchInfo=null
  function reset(){
    phase='idle'
    catchInfo=null
    elapsed=progress=strain=danger=0
    held=false
  }
  const target=()=>.52+fish.move*Math.sin(elapsed*1.74)
  const inZone=()=>Math.abs(strain-target())<=.19
  function result(won){
    phase=won?'catch':'miss'
    if(won){
      const length=fish.size+Math.floor(random()*13)
      catchInfo={...fish,length,coins:length>=37?3:length>=26?2:1}
    }
    elapsed=0
    held=false
  }
  function press(pond=false){
    if(!active()){
      reset()
      phase='wait'
      wait=1.63+random()*1.45
      fish=fishTypes[(pond?2:0)+Math.floor(random()*2)]
    }else if(phase==='bite'){
      phase='reel'
      elapsed=0
      strain=.34
      progress=.1
      held=true
    }else if(phase==='reel')held=true
  }
  function tick(dt){
    elapsed+=dt
    if(phase==='wait'&&elapsed>=wait){
      phase='bite'
      elapsed=0
    }else if(phase==='bite'&&elapsed>2.65)result(false)
    else if(phase==='reel'){
      strain=Math.max(0,Math.min(1,strain+dt*(held?.57:-.43)))
      danger=strain<.03||strain>.97?danger+dt:0
      progress=Math.max(0,progress+dt*(inZone()?.43:-.074))
      if(progress>=1)result(true)
      else if(danger>2.6||elapsed>22)result(false)
    }else if((phase==='catch'||phase==='miss')&&elapsed>3.4)reset()
  }
  function active(){return ['wait','bite','reel'].includes(phase)}
  return {press,tick,reset,release(){held=false},get active(){return active()},
    get phase(){return phase},get held(){return held},get elapsed(){return elapsed},
    get fish(){return fish},get result(){return catchInfo},get progress(){return progress},
    get target(){return target()},get inZone(){return inZone()},get strain(){return strain}}
}

export function pendulum(){
  let angle=0,speed=0,ready=true
  function reset(){angle=speed=0;ready=true}
  function pump(){
    if(!ready)return
    if(Math.abs(angle)>.26)return false
    ready=false
    speed=(Math.sign(speed)||-1)*Math.min(1.55,Math.abs(speed)+.39)
    return true
  }
  function tick(dt){
    speed-=dt*(3.7*Math.sin(angle)+.19*speed)
    angle+=speed*dt
    if(Math.abs(angle)>.28||Math.abs(speed)<.18)ready=true
  }
  return {pump,tick,reset,get angle(){return angle},get speed(){return speed},
    get ready(){return ready&&Math.abs(angle)<=.26}}
}
