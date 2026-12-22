import * as T from 'three'
import {createFaceMotion} from './face-motion.mjs'

// The GLB has a single textured face. Use the shop's eye centres and tangent
// planes in rest space, so the expression follows the skinned head at any yaw.
export function createDuckExpression(duck){
  const body = duck.getObjectByName('Xiaoya_Mesh')
  const motion = createFaceMotion()
  const expression = new T.Vector3() // focus, smile, catchlight
  const lids = new T.Vector3() // relaxed blink, happy squint, open bill
  const material = body.material.clone()
  body.material = material
  material.onBeforeCompile = shader=>{
    shader.uniforms.jumpFace = {value:expression}
    shader.uniforms.duckLids = {value:lids}
    const vars = 'uniform vec3 jumpFace, duckLids;\nvarying vec3 restPoint, lidNormal;\n'
    shader.vertexShader = vars + shader.vertexShader
      .replace('#include <skinnormal_vertex>',`
        #include <skinnormal_vertex>
        restPoint = position;
        // Fit the curvature of the yellow skin surrounding the baked eyes.
        vec3 cheek = vec3(position.x+.064,(position.y-.55)*.87,position.z*.876);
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
        float laugh = duckLids.z * (1.-smoothstep(.04,.105,width));
        transformed.y += bill * (jumpFace.y * (.023*corner - .014*lower)
                                + laugh * (.012 - .035*lower)
                                + jumpFace.x * (.007*lower - .007*corner));
      `)
    shader.fragmentShader = vars + shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        if(restPoint.x>.09 && restPoint.y>.41 && restPoint.y<.74){
          float focus = jumpFace.x, smile = jumpFace.y;
          float joy = duckLids.y, closed = max(duckLids.x,joy);
          bool left = restPoint.z < 0.;
          vec3 p = restPoint - (left ? vec3(.206,.600,-.158) : vec3(.201,.604,.163));
          vec3 right = left ? vec3(.231,0.,.973) : vec3(-.479,0.,.878);
          vec3 up = left ? vec3(-.054,.998,.013) : vec3(-.148,.986,-.081);
          vec2 eye = vec2(dot(p,right),dot(p,up)) / vec2(.070,.073);
          float r = length(eye);
          float mask = 1.-smoothstep(1.01,1.44,r);
          // Taper the upper lids inward for the long jump.
          float slope = (left ? -eye.x : eye.x)*.23;
          float effort = eye.y - slope - mix(1.55,.40,focus);
          float lid = smoothstep(-.04,.04,effort);
          float ink = (1.-smoothstep(.045,.105,abs(effort)))*(1.-smoothstep(.83,1.02,r))*focus;
          // The baked eyes bulge outwards. Centre the closed lashes on the
          // face, clear of the steep outer rim where a rounded tip would pinch.
          vec2 lash = vec2((abs(restPoint.z)-.154)/.063,(restPoint.y-.601)/.073);
          float happy = smoothstep(.0,.70,joy);
          float u = min(abs(lash.x),.68);
          float arc = lash.y - mix(-.14+.27*u*u,.19-.81*u*u,happy);
          // Distance to a circular arc, including its rounded ends.
          float radius = mix(1.95,.85,happy);
          vec2 a = vec2(abs(lash.x),radius+(joy>.4 ? lash.y-.19 : -lash.y-.14));
          vec2 endPoint = vec2(.67,sqrt(radius*radius-.67*.67));
          float edge = a.x*endPoint.y < a.y*endPoint.x ? abs(length(a)-radius) : length(a-endPoint);
          float thick = mix(.095,.132,happy);
          float aa = clamp(.54*fwidth(edge),.026,.13);
          float gap = (1.-closed)*1.58;
          lid = max(lid,smoothstep(gap-.09,gap+.02,abs(arc)+.032));
          ink = max(ink,(1.-smoothstep(thick-aa,thick+aa,edge))*smoothstep(.77,.97,closed));
          lid = max(lid,smoothstep(.77,.96,closed))*mask;
          // Match the two slightly different colour gradients on the GLB.
          vec3 skin = left
            ? vec3(.955,.629,.037)+eye.y*vec3(.005,.042,.010)+eye.x*vec3(.012,.031,.002)
            : vec3(.960,.662,.045)+eye.y*vec3(.009,.077,.019)-eye.x*vec3(.000,.010,.002);
          diffuseColor.rgb = mix(diffuseColor.rgb,skin,lid);
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.035,.012,.009),ink);
          normal = normalize(mix(normal,normalize(lidNormal),lid));
          roughnessFactor = mix(roughnessFactor,.75,lid);
          metalnessFactor *= 1.-lid;
          float blush = length((vec2(abs(restPoint.z),restPoint.y)-vec2(.248,.508))/vec2(.047,.054));
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(1.,.12,.105),.73*smile*(1.-smoothstep(.48,1.1,blush)));
          vec2 glint = eye - mix(vec2(-.30,-.28),vec2(.23,.06),focus);
          // The animated catchlight belongs on the exposed iris only.
          float visibleIris = (1.-lid)*(1.-smoothstep(.28,.67,closed));
          totalEmissiveRadiance += vec3(1.,.96,.86)*(jumpFace.z+focus*.85)
                                  *visibleIris*(1.-smoothstep(.10,.20,length(glint)));
        }
      `)
  }

  function update(dt,cues){
    const p=motion.update(dt,cues)
    expression.set(p.focus,p.smile,p.gleam)
    lids.set(p.blink,p.joy,p.laugh)
  }
  function reset(){
    motion.reset()
    expression.set(0,0,0)
    lids.set(0,0,0)
  }
  return {update,reset,celebrate:motion.celebrate}
}
