import * as T from 'three'
import {gateX,gateZ,yaw,scale,localGate} from './gate-path.mjs'

// A folded blade with a bright midrib. A single instanced draw animates the breeze.
function makeLeaves(group){
  const vertices=[],colors=[],faces=[]
  for(let row=0;row<=6;row++){
    const t=row/6, width=Math.sin(Math.PI*t)**.8
    for(const col of [-1,0,1]){
      vertices.push(col*.42*width,t*2-1,.32*t*t+Math.abs(col)*width*.18)
      const color=new T.Color(col===0?0xf3ff9d:col<0?0x83bc2e:0xc3dc48)
      colors.push(color.r,color.g,color.b)
    }
    if(row)for(let i=3*row-3;i<3*row-1;i++)faces.push(i,i+1,i+3,i+3,i+1,i+4)
  }
  const leaf=new T.BufferGeometry()
  leaf.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  leaf.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  leaf.setIndex(faces)
  const leaves=new T.InstancedMesh(leaf,new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide
  }),12)
  leaves.raycast=()=>{}
  leaves.frustumCulled=false
  group.add(leaves)
  const pose=new T.Object3D()
  return (time,strength)=>{
    leaves.visible=strength>0
    if(!leaves.visible)return
    for(let i=0;i<leaves.count;i++){
      const t=(time*(.18+.013*(i%5))+i*.618)%1
      const phase=i*2.41+time*1.9
      const x=1.74*Math.sin(i*4.1)+.48*Math.sin(phase*.65)+.28*Math.sin(phase)
      const height=(1-t)*(3.1+1.7*Math.cos(i*1.8))+.15*Math.sin(phase*1.8)
      pose.position.set(x,Math.max(.035,height),.24+t*(3.7+(i%4)*.92))
      pose.rotation.set(.5*Math.sin(phase)+.3,phase*1.1,i+.87*Math.sin(phase))
      pose.scale.setScalar((.116+.018*(i%4))*strength*Math.min(1,t*7,(1-t)*6))
      pose.updateMatrix()
      leaves.setMatrixAt(i,pose.matrix)
    }
    leaves.instanceMatrix.needsUpdate=true
  }
}

export function makeMeadowGate(plaza,model,view){
  const group=new T.Group()
  group.position.set(gateX,-.01,gateZ)
  group.rotation.y=yaw
  group.scale.setScalar(scale)
  plaza.add(group)
  model.traverse(o=>{
    if(!o.isMesh)return
    o.userData.streetExterior=true
    o.material.roughness=.92
    o.material.emissiveMap=o.material.map
    o.material.emissive.set(0x685547)
    o.material.map.anisotropy=4
  })
  group.add(model)

  // Inset the view halfway into the arch. The corners stay buried inside the stone
  // even from an oblique angle. The amber edge follows the intrados, not the screen.
  const uniforms={...T.UniformsUtils.clone(T.UniformsLib.fog),
    vista:{value:view},light:{value:0},shift:{value:0}}
  const scenery=new T.Mesh(new T.PlaneGeometry(6.6,6.84),new T.ShaderMaterial({
    uniforms,fog:true,
    vertexShader:`varying vec2 p;
      #include <fog_pars_vertex>
      void main(){
        p=position.xy+vec2(0.,3.4);
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
        #ifdef USE_FOG
          // The painted valley already has its own haze. Add only the approach.
          vFogDepth *= .52;
        #endif
      }`,
    fragmentShader:`varying vec2 p;
      uniform sampler2D vista;
      uniform float light,shift;
      #include <fog_pars_fragment>
      void main(){
        float r=length(vec2(p.x-.03,max(0.,p.y-3.58)));
        if(r>3.25)discard;
        vec2 uv=vec2(.5+(p.x+shift)/7.2,clamp(p.y/6.52,0.,1.));
        vec3 field=texture2D(vista,uv).rgb;
        float edge=min(2.55-r,p.y);
        float glow=exp(-abs(edge)*4.)*.38+exp(-abs(edge)*36.);
        gl_FragColor=vec4(field+vec3(1.,.68,.32)*light*glow,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  }))
  scenery.position.set(0,3.4,-.42)
  scenery.userData.portal=true
  group.add(scenery)

  const glow=document.createElement('canvas')
  glow.width=glow.height=96
  const ctx=glow.getContext('2d')
  const gradient=ctx.createRadialGradient(48,48,0,48,48,48)
  gradient.addColorStop(0,'#fffcefee')
  gradient.addColorStop(.26,'#ffdc8e88')
  gradient.addColorStop(1,'#ffc14700')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,96,96)
  const halo=new T.SpriteMaterial({map:new T.CanvasTexture(glow),blending:T.AdditiveBlending,depthWrite:false})
  for(const [x,y,z] of [[-3.4,4.07,1.96],[3.44,4.07,1.96],[.09,6.90,1.55]]){
    const lamp=new T.Sprite(halo)
    lamp.position.set(x,y,z)
    lamp.scale.setScalar(1.6)
    group.add(lamp)
  }
  const breeze=makeLeaves(group)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const eye=new T.Vector3()
  let time=0
  return (dt,player,camera)=>{
    time+=dt
    const distance=localGate(player.x,player.z).depth
    const wake=1-T.MathUtils.smoothstep(distance,1,9)
    const pulse=reduced.matches?1:.93+.07*Math.sin(time*2.6)
    halo.opacity=(.24+.7*wake)*pulse
    uniforms.light.value=(.16+.73*wake)*pulse
    group.worldToLocal(eye.copy(camera.position))
    uniforms.shift.value=T.MathUtils.clamp(eye.x*.13,-.45,.45)
    breeze(time,reduced.matches?0:wake)
  }
}
