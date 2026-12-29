import * as T from 'three'
import {hillside,poolRadius} from './wild-trails.mjs?v=1'
import {sound} from './sound.js'
import {springBank} from './wild-pond.js'
import {carve,daisy,leaf} from './wild-craft.js'

const {sin,cos,PI}=Math
const ball=new T.SphereGeometry(1,10,7)
const bellLoop=new T.TorusGeometry(.052,.013,6,16)

function water(geometry,time,fragment){
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{time},fog:true,
    vertexShader:`varying vec2 v;
      #include <fog_pars_vertex>
      void main(){
        v=uv;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`varying vec2 v; uniform float time;
      #include <fog_pars_fragment>
      void main(){
        ${fragment}
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  Object.assign(material.uniforms,T.UniformsUtils.clone(T.UniformsLib.fog))
  return new T.Mesh(geometry,material)
}

function spring(scene,walks){
  const group=new T.Group()
  scene.add(group)
  const time={value:0}
  const pond=water(new T.PlaneGeometry(10.5,8.2).rotateX(-PI/2),time,`
    vec2 p=v*2.-1.;
    float r=length(p)+.008*sin(p.x*19.+time)*cos(24.*p.y);
    if(r>1.)discard;
    float wave=sin(p.y*78.+time*1.5+2.*sin(p.x*8.+time));
    float glitter=smoothstep(.92,1.,wave)*smoothstep(.5,.94,cos(14.*p.x+time+10.*p.y));
    vec3 col=mix(vec3(.048,.325,.426),vec3(.261,.672,.56),smoothstep(.18,.97,r));
    float ripple=length((p-vec2(0.,.5))*vec2(1.,1.42));
    col+=.012*wave+.31*glitter+.24*smoothstep(.91,.99,r);
    col+=.244*(1.-smoothstep(.1,.85,ripple))*smoothstep(.77,1.,sin(ripple*34.-time*4.));
    col+=vec3(.071,.106,.116)*(1.-smoothstep(.25,.52,ripple));
  `)
  pond.position.set(19,.937,-30.5)
  group.add(pond)

  const shore=springBank(group)
  for(const side of [-1,1])for(let i=0;i<3;i++){
    walks.block(19+side*(1.66+i*.93),-34-i*.17,.98)
  }
  walks.block(19,-33.78,1.82)
  const fall=new T.PlaneGeometry(1,1,28,30)
  const pos=fall.attributes.position
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)*2, v=pos.getY(i)+.5
    pos.setXYZ(i,u*(1.12+.059*sin(v*5+u)+.36*(1-v))+.094*sin(4*v),.86+3.71*v,
      1.09*(1-v)-1.81*v**8+.071*sin(u*12+v)+.038*cos(u*21))
  }
  const cascade=water(fall,time,`
    float y=v.y,x=v.x+.007*sin(6.*y+2.*time+18.*v.x);
    float phase=13.*y+time*5.;
    float streak=smoothstep(.6,.99,sin(phase+9.*sin(7.*x)));
    float stream=.5+.5*sin(33.*x+1.2*sin(18.*x+y*3.));
    float spray=smoothstep(.86,1.,sin(91.*x+sin(3.*y+phase*.27)));
    vec3 col=mix(vec3(.102,.44,.571),vec3(.516,.808,.861),.25+.54*stream+.145*cos(x*27.));
    col+=(.16+.19*streak)*spray+.156*streak*stream;
    col=mix(col,vec3(.82,.978,.976),.81*pow(abs(2.*v.x-1.),8.)+.72*pow(abs(2.*y-1.),5.));
  `)
  cascade.position.set(19,0,-33.35)
  group.add(cascade)

  const froth=new T.InstancedMesh(ball,new T.MeshLambertMaterial({color:0xd8f5f5}),64)
  froth.frustumCulled=false
  group.add(froth)
  const pose=new T.Object3D()
  // The player ripple stays independent of the static lily pads.
  const ripple=new T.Mesh(new T.RingGeometry(.93,1,44),new T.MeshBasicMaterial({color:0xfffee7,transparent:true,depthWrite:false}))
  ripple.rotation.x=-PI/2
  group.add(ripple)
  return (t,p)=>{
    const distance2=(p.x-19)**2+(p.z+30)**2
    group.visible=distance2<55**2
    if(!group.visible)return
    shore.visible=distance2<28**2
    time.value=t
    for(let i=0;i<froth.count;i++){
      const a=i*2.4,f=(i*.627+t*1.32)%1
      const bubble=i<32
      if(bubble){
        const r=.169+.114*cos(i*7+t*3)
        pose.position.set(19+1.43*cos(a),.975+.055*sin(a+t*4),-32.18+.207*sin(a))
        pose.scale.set(r*1.46,r*(.64+.24*sin(7*a)),r)
      }else{
        pose.position.set(19+sin(a)*(1.22+f*.5),1+f*(1-f)*(1.52+.85*cos(a*3)),-32.24+f*(.51+.44*cos(a)))
        pose.scale.setScalar(.057*(1-f))
      }
      pose.updateMatrix()
      froth.setMatrixAt(i,pose.matrix)
    }
    froth.instanceMatrix.needsUpdate=true
    ripple.visible=poolRadius(p.x,p.z)<.9&&p.y<1
    ripple.position.set(p.x,.955,p.z)
    ripple.scale.setScalar(.34+.54*(t%1))
    ripple.material.opacity=.84*(1-t%1)
  }
}

// Small enamel bells with a paper wish suspended from each clapper.
function bells(scene){
  const group=new T.Group()
  scene.add(group)
  group.position.set(-2.1,hillside(-2.1,-48.8),-48.8)
  const chimes=[]
  const colours=[0xe88677,0x5bbcb0,0xf1b351]
  for(const [x,z,y,note] of [[-1.38,1.16,1.95,0],[1.26,1.69,1.967,1],
    [2.46,.4,1.82,0],[.83,-1.76,1.84,1],[-2.25,-.88,2.18,2]]){
    const chime=new T.Group(),tag=new T.Group(),c=colours[note]
    const length=2.12,gold=0xfcd384
    // The cord hinges at the branch, not at the bell. Outer wall and inner
    // cup have opposite winding so the suspension cord never shows through.
    chime.position.set(x,y+length,z)
    group.add(chime)
    const brass=carve(chime,'风铃 · 珐琅铃身',.37)
    const body=brass.at(0,-length,0)
    body.bar(0x995438,[0,.264,0],[0,length,0],.012)
    body.add(bellLoop,gold,0,.232,0)
    body.cylinder(0xc68038,0,.182,0,.058,.046)
    body.lathe(c,[[0,.136],[.086,.095],[.144,.018],[.177,-.109],[.197,-.129],
      [.214,-.101],[.192,-.059],[.174,.035],[.15,.112],[.092,.166],[0,.19]],0,1,0,0,24)
    body.lathe(gold,[[.181,-.136],[.207,-.138],[.223,-.126],[.225,-.104],[.21,-.088],[.2,-.087]],0,1,0,0,24)
    body.lathe(gold,[[.144,.122],[.14,.136],[.122,.148]],0,1,0,0,24)
    body.bar(0x9a5034,[0,.139,0],[0,-.361,0],.011)
    body.bead(0xf2ac4c,0,-.198,0,.059)
    body.ball(0xfff4ce,-.103,.058,.124,.019,.037,.016,-.46,0,-.59)
    // Match the flower, paired leaves and sun on the three playable chimes.
    if(note===0)daisy(body.at(0,.008,.184),.068,0xfffae5,6)
    else if(note===1){
      for(const d of [-1,1])body.add(leaf,0xf2ffc5,d*.029,.003,.181,.029,.068,.029,0,-.12,-d*.6)
    }else body.bead(0xfff4c9,0,.012,.172,.049)
    brass.finish()

    tag.position.y=-length-.336
    chime.add(tag)
    const strip=carve(tag,'风铃 · 许愿笺')
    strip.box(0xffefc8,0,-.179,0,.158,.354,.018,.008)
    strip.cylinder(0xb97743,0,-.028,0,.016,.026,PI/2)
    strip.cylinder(c,0,-.159,0,.047,.023,PI/2)
    strip.cylinder(gold,0,-.159,0,.021,.028,PI/2)
    strip.box(c,0,-.306,0,.146,.026,.021,.006)
    strip.finish()
    chimes.push({chime,tag})
  }
  let near=false
  return (t,p,playing)=>{
    const d=Math.hypot(p.x+2.1,p.z+48.8)
    group.visible=d<32&&!playing
    if(!near&&d<4.8){sound('door');near=true}
    if(d>7)near=false
    chimes.forEach(({chime,tag},i)=>{
      chime.rotation.z=.064*sin(t*2+i)
      tag.rotation.set(.24*sin(3*t+i),.37*cos(t+i),.35*sin(3*t+i))
    })
  }
}

function petals(scene,x,z,colour){
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,7,4),new T.MeshLambertMaterial({color:colour}),74)
  mesh.frustumCulled=false
  scene.add(mesh)
  const pose=new T.Object3D()
  return (t,p)=>{
    mesh.visible=Math.abs(p.x-x)<21&&Math.abs(p.z-z)<21
    if(!mesh.visible)return
    for(let i=0;i<mesh.count;i++){
      const f=(i*.74+t*(.137+i%5*.015))%1, a=i*2.57+t
      const u=x+5.9*sin(i*6.41)+.43*sin(a)+1.72*f,v=z+5.4*cos(i*2.47)+.37*sin(a+1)
      pose.position.set(u,hillside(u,v)+4*(1-f),v)
      pose.rotation.set(a*.7,a*1.45,i+cos(t))
      pose.scale.set(.048,.012,.081).multiplyScalar(Math.min(1,f*8,(1-f)*7))
      pose.updateMatrix()
      mesh.setMatrixAt(i,pose.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

export function scenery(scene,walks){
  const pool=spring(scene,walks),chimes=bells(scene)
  const peach=petals(scene,-18,-28,0xffadbb),gold=petals(scene,-2,-47,0xffce48)
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  return (time,p,playing=false)=>{
    const t=still.matches?0:time
    pool(t,p)
    chimes(t,p,playing)
    peach(t,p)
    gold(t,p)
  }
}
