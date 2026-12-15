import * as T from 'three'

function pulse(t, start, full, release, end){
  return T.MathUtils.smoothstep(t,start,full)*(1-T.MathUtils.smoothstep(t,release,end))
}

// The GLB has a single textured face. Use the shop's eye centres and tangent
// planes in rest space, so the expression follows the skinned head at any yaw.
export function createJumpFace(duck){
  const body = duck.getObjectByName('Xiaoya_Mesh')
  const expression = new T.Vector3() // focus, smile, catchlight
  const material = body.material.clone()
  body.material = material
  material.onBeforeCompile = shader=>{
    shader.uniforms.jumpFace = {value:expression}
    const vars = 'uniform vec3 jumpFace;\nvarying vec3 restPoint, lidNormal;\n'
    shader.vertexShader = vars + shader.vertexShader
      .replace('#include <skinnormal_vertex>',`
        #include <skinnormal_vertex>
        restPoint = position;
        vec3 cheek = vec3(position.x+.045,(position.y-.56)*1.4,position.z*.86);
        lidNormal = normalMatrix * mat3(skinMatrix) * cheek;
      `)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        // Flex the actual bill at its corners and lower lip.
        float width = abs(position.z);
        float bill = smoothstep(.216,.265,position.x) *
          (1.-smoothstep(.105,.14,width)) * (1.-smoothstep(.555,.594,position.y));
        float lower = 1.-smoothstep(.478,.503,position.y);
        float corner = smoothstep(.035,.105,width);
        transformed.y += bill * (jumpFace.y * (.020*corner - .018*lower)
                                + jumpFace.x * (.007*lower - .007*corner));
      `)
    shader.fragmentShader = vars + shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        if(restPoint.x>.10 && restPoint.y>.41 && restPoint.y<.74 && any(greaterThan(jumpFace,vec3(0.)))){
          float focus = jumpFace.x, smile = jumpFace.y;
          bool left = restPoint.z < 0.;
          vec3 p = restPoint - (left ? vec3(.206,.600,-.158) : vec3(.201,.604,.163));
          vec3 right = left ? vec3(.231,0.,.973) : vec3(-.479,0.,.878);
          vec3 up = left ? vec3(-.054,.998,.013) : vec3(-.148,.986,-.081);
          vec2 eye = vec2(dot(p,right),dot(p,up)) / vec2(.070,.073);
          float r = length(eye);
          float mask = 1.-smoothstep(1.02,1.36,r);
          // Taper the upper lids inward for the long jump.
          float slope = (left ? -eye.x : eye.x)*.23;
          float effort = eye.y - slope - mix(1.55,.40,focus);
          float lid = smoothstep(-.04,.04,effort);
          float ink = (1.-smoothstep(.045,.105,abs(effort)))*(1.-smoothstep(.83,1.02,r))*focus;
          // Both lids meet on an upward arch on the second flap.
          float arc = eye.y - .14 + .66*eye.x*eye.x;
          float stroke = length(vec2(max(abs(eye.x)-.65,0.),arc));
          lid = max(lid,smoothstep(-.10,.02,abs(arc)+.08-2.1*(1.-smile)));
          ink = max(ink,(1.-smoothstep(.098,.17,stroke))*smoothstep(.80,.97,smile));
          lid *= mask;
          vec3 skin = vec3(.95,.61,.032)+eye.y*vec3(.01,.054,.012);
          diffuseColor.rgb = mix(diffuseColor.rgb,skin,lid);
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.05,.018,.009),ink);
          normal = normalize(mix(normal,normalize(lidNormal),lid));
          roughnessFactor = mix(roughnessFactor,.75,lid);
          metalnessFactor *= 1.-lid;
          float blush = length((vec2(abs(restPoint.z),restPoint.y)-vec2(.248,.508))/vec2(.047,.054));
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(1.,.14,.12),.65*smile*(1.-smoothstep(.48,1.1,blush)));
          vec2 glint = eye - mix(vec2(-.30,-.28),vec2(.23,.06),focus);
          totalEmissiveRadiance += vec3(1.,.96,.86)*(jumpFace.z+focus*.85)*(1.-smoothstep(.10,.20,length(glint)));
        }
      `)
  }

  // Sample clip time, not wall time. The second flap rewinds to frame 6.
  return function update(mode,t,second){
    const focus = mode==='long' ? pulse(t,.29,.41,.59,.80) : 0
    const smile = second ? pulse(t,.29,.43,.66,.82) : 0
    const gleam = mode==='double' && !second ? pulse(t,.29,.42,.55,.66) : 0
    expression.set(focus,smile,gleam)
  }
}
