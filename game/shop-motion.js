import * as T from 'three'

const rad = Math.PI/180
function pulse(t,start,peak,hold,end){
  return T.MathUtils.smoothstep(t,start,peak)*(1-T.MathUtils.smoothstep(t,hold,end))
}

export function createShopMotion(player,face){
  const chest = player.getObjectByName('Chest')
  const head = player.getObjectByName('Head')
  const wings = ['L_','R_'].map(prefix=>({
    upper:player.getObjectByName(prefix+'UpperWing'),
    fore:player.getObjectByName(prefix+'ForeWing')
  }))
  const joints = [chest,head,...wings.flatMap(w=>[w.upper,w.fore])]
  const rest = joints.map(bone=>bone.quaternion.clone())
  const chestY = chest.position.y
  let clock, reaction, wearing, nextTilt, side
  let lift, lean, wing, turn, nod, tilt

  function enter(){
    clock = 0
    reaction = Infinity
    nextTilt = 3.6
    side = 1
    lift = lean = wing = turn = nod = tilt = 0
    face.reset()
  }
  function react(on){
    wearing = on
    reaction = 0
    nextTilt = clock + 3.4 + Math.random()*1.4
  }
  function leave(){
    face.reset()
    chest.position.y = chestY
    joints.forEach((bone,i)=>bone.quaternion.copy(rest[i]))
  }
  function update(dt){
    clock += dt
    reaction += dt
    const t = reaction
    if(clock > nextTilt+1.7){
      nextTilt = clock+3.6+Math.random()*3
      side *= -1
    }
    const curious = side*pulse(clock-nextTilt,0,.48,.95,1.7)
    const breath = Math.sin(clock*2.45)
    const dip = pulse(t,0,.105,.145,.34)
    const pose = wearing ? pulse(t,.10,.34,.5,1.04) : 0
    const relax = wearing ? 0 : pulse(t,.03,.25,.31,.76)
    const bow = wearing ? pulse(t,.27,.425,.45,.66) : 0
    face.update(dt,{joy:wearing?pulse(t,.11,.25,.46,.68):0,
      blink:wearing?0:pulse(t,.025,.10,.18,.30),gleam:.42*pose})
    // Smooth from the current pose even if the user switches mid-reaction.
    const smooth = (value,target)=>T.MathUtils.damp(value,target,19,dt)
    lift = smooth(lift,.005*breath-.012*dip+.012*pose-.009*relax)
    lean = smooth(lean,.6*breath-3*dip+3.4*pose-2*relax)
    wing = smooth(wing,1.1+breath+13*pose+3*dip)
    turn = smooth(turn,5*pose-2*relax+2*curious)
    nod = smooth(nod,3*pose-10*bow-4*relax-2*dip)
    tilt = smooth(tilt,6*curious+4*pose-4*relax+.6*Math.sin(clock*1.8))

    // +X is forward. Only the upper body moves; the feet keep their stance.
    chest.position.y = chestY+lift
    chest.rotation.set(-.24*tilt*rad,turn*rad,lean*rad)
    head.rotation.set(tilt*rad,-.72*turn*rad,nod*rad)
    for(let i=0;i<2;i++){
      const sign = i===0 ? 1 : -1
      wings[i].upper.rotation.set(sign*wing*rad,0,.30*wing*rad)
      wings[i].fore.rotation.set(sign*.22*wing*rad,0,.16*wing*rad)
    }
  }
  return {enter,react,update,leave}
}
