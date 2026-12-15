import * as T from 'three'

// The eyes are baked into the face. Close the lids on the existing surface
// using the same rest-space centres and skin tones as the spiral-eye design.
function eyelids(source, blink){
  const material = source.clone()
  material.onBeforeCompile = shader=>{
    shader.uniforms.shopBlink = blink
    const varyings = 'varying vec3 facePoint, lidNormal;\n'
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <skinnormal_vertex>', `
      #include <skinnormal_vertex>
      facePoint = position;
      vec3 cheek = vec3(position.x+.045, (position.y-.56)*1.4, position.z*.86);
      lidNormal = normalMatrix * mat3(skinMatrix) * cheek;
    `)
    shader.fragmentShader = varyings + 'uniform float shopBlink;\n' +
      shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      if (shopBlink > 0. && facePoint.x > .10) {
        bool left = facePoint.z < 0.;
        vec3 p = facePoint - (left ? vec3(.206,.600,-.158) : vec3(.201,.604,.163));
        vec3 right = left ? vec3(.231,0.,.973) : vec3(-.479,0.,.878);
        vec3 up = left ? vec3(-.054,.998,.013) : vec3(-.148,.986,-.081);
        vec2 eye = vec2(dot(p,right),dot(p,up)) / vec2(.070,.073);
        float arc = eye.y + .14 - .27*eye.x*eye.x;
        float cover = 1.-smoothstep(1.02,1.38,length(eye));
        float edge = 1.5*(1.-shopBlink);
        float lid = cover * smoothstep(edge-.095,edge+.028,abs(arc)+.09);
        float line = (1.-smoothstep(.063,.115,length(vec2(max(abs(eye.x)-.66,0.),arc))))
                     * smoothstep(.82,.98,shopBlink);
        vec3 tint = vec3(.95,.61,.032) + eye.y*vec3(.01,.054,.012);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(tint,vec3(.062,.023,.012),line),lid);
        normal = normalize(mix(normal,normalize(lidNormal),lid));
        roughnessFactor = mix(roughnessFactor,.75,lid);
        metalnessFactor *= 1.-lid;
      }
    `)
  }
  return material
}

const rad = Math.PI/180
function pulse(t,start,peak,hold,end){
  return T.MathUtils.smoothstep(t,start,peak)*(1-T.MathUtils.smoothstep(t,hold,end))
}

export function createShopMotion(player){
  const body = player.getObjectByName('Xiaoya_Mesh')
  const original = body.material
  const blink = {value:0}
  const face = eyelids(original,blink)
  const chest = player.getObjectByName('Chest')
  const head = player.getObjectByName('Head')
  const wings = ['L_','R_'].map(prefix=>({
    upper:player.getObjectByName(prefix+'UpperWing'),
    fore:player.getObjectByName(prefix+'ForeWing')
  }))
  const joints = [chest,head,...wings.flatMap(w=>[w.upper,w.fore])]
  const rest = joints.map(bone=>bone.quaternion.clone())
  const chestY = chest.position.y
  let clock, reaction, wearing, nextBlink, nextTilt, side
  let lift, lean, wing, turn, nod, tilt

  function enter(){
    clock = 0
    reaction = Infinity
    nextTilt = 3.6
    nextBlink = 2.3
    side = 1
    lift = lean = wing = turn = nod = tilt = 0
    body.material = face
  }
  function react(on){
    wearing = on
    reaction = 0
    nextBlink = clock + 2.3 + Math.random()*1.7
    nextTilt = clock + 3.4 + Math.random()*1.4
  }
  function leave(){
    body.material = original
    blink.value = 0
    chest.position.y = chestY
    joints.forEach((bone,i)=>bone.quaternion.copy(rest[i]))
  }
  function update(dt){
    clock += dt
    reaction += dt
    const t = reaction
    if(clock > nextBlink+.23) nextBlink = clock+2.8+Math.random()*2.4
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
    const blinkTime = Math.max(pulse(clock-nextBlink,0,.075,.123,.225),
      wearing ? 0 : pulse(t,.025,.10,.18,.30))
    // Smooth from the current pose even if the user switches mid-reaction.
    const smooth = (value,target)=>T.MathUtils.damp(value,target,19,dt)
    blink.value = T.MathUtils.damp(blink.value,blinkTime,64,dt)
    if(blink.value<.001) blink.value=0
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
