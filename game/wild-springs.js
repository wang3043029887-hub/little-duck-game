import * as T from 'three'
import {hillside,poolRadius} from './wild-trails.mjs?v=1'
import {sound} from './sound.js'

const {sin,cos,PI}=Math
const ball=new T.SphereGeometry(1,14,10)
const cord=new T.CylinderGeometry(1,1,1,9)
const paint=new Map()
function add(parent,c,x,y,z,w,h,d,shape=ball){
  if(!paint.has(c))paint.set(c,new T.MeshStandardMaterial({color:c,roughness:.68}))
  const mesh=new T.Mesh(shape,paint.get(c))
  mesh.scale.set(w,h,d)
  mesh.position.set(x,y,z)
  mesh.castShadow=true
  mesh.receiveShadow=true
  parent.add(mesh)
  return mesh
}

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
    vec3 col=mix(vec3(.021,.36,.52),vec3(.19,.81,.68),smoothstep(.18,.97,r));
    float ripple=length((p-vec2(0.,.5))*vec2(1.,1.42));
    col+=.019*wave+.46*glitter+.34*smoothstep(.9,.99,r);
    col+=.29*(1.-smoothstep(.1,.85,ripple))*smoothstep(.77,1.,sin(ripple*34.-time*4.));
  `)
  pond.position.set(19,.937,-30.5)
  group.add(pond)

  for(let i=0;i<44;i++){
    const a=i*PI/22, x=19+4.93*cos(a),z=-30.5+3.78*sin(a)
    if(Math.abs(cos(a))<.41)continue
    const size=.14+.22*(1+cos(i*3.64))
    add(group,i%2?0x9b9981:0xc0b398,x,hillside(x,z)-.05,z,size,size*.65,size*.72).rotation.y=a
  }

  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const x=19+side*(1.66+i*.93),z=-34-i*.17,y=1.8-i*.28+side*.16*cos(i*3)
      add(group,i%2?0x928976:0xaba494,x,2.01,z,1.06,y,1.14)
      add(group,0x91bb47,x,1.94+y,z,.79,.24,.8)
      add(group,0x96a770,x+.24,1,z+1,.72,.64,.61)
      add(group,0xbbc45d,x+.57,1.14,z+.85,.58,.54,.5)
      walks.block(x,z,.98)
    }
  }
  walks.block(19,-33.78,1.82)
  add(group,0x918d78,19,2.56,-34.74,2.35,1.64,1.12)
  const fall=new T.PlaneGeometry(1,1,28,30)
  const pos=fall.attributes.position
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)*2, v=pos.getY(i)+.5
    pos.setXYZ(i,u*(1.21+.086*sin(v*5+u)+.37*(1-v)),.86+3.71*v,
      1.09*(1-v)-1.52*v**9+.062*sin(u*13))
  }
  const cascade=water(fall,time,`
    float x=v.x,y=v.y;
    float stream=sin(53.*x+1.1*sin(18.*x+y*3.))*.5+.5;
    float foam=smoothstep(.83,1.,sin(97.*x))*.38+smoothstep(.67,.99,stream)*.26;
    float streak=smoothstep(.76,.99,sin(13.*y+time*5.+12.*sin(5.*x)));
    vec3 col=mix(vec3(.12,.59,.81),vec3(.52,.91,1.),.25+.48*stream+.2*cos(x*32.));
    col+=foam+.27*streak*stream+.33*pow(abs(2.*x-1.),6.)+.48*pow(abs(2.*y-1.),5.);
  `)
  cascade.position.set(19,0,-33.35)
  group.add(cascade)

  const froth=new T.InstancedMesh(ball,new T.MeshLambertMaterial({color:0xdffffc}),48)
  froth.frustumCulled=false
  group.add(froth)
  const pose=new T.Object3D()
  const pad=new T.CylinderGeometry(1,1,.04,24,1,false,0,5.8)
  for(const [x,z,r] of [[16.2,-30,.44],[15.55,-29.5,.28],[16.75,-29.56,.25],[21.8,-29.7,.5],[22.3,-30.44,.28],[21.3,-28.97,.26]]){
    add(group,0x50ae6b,x,.965,z,r,1,r,pad).rotation.y=x
    if(r<.4)continue
    for(let i=0;i<7;i++){
      const a=i*PI*2/7
      const petal=add(group,i%2?0xff95aa:0xffc3ba,x+.11*cos(a),1.06,z+.11*sin(a),.081,.16,.072)
      petal.rotation.set(.73,PI/2-a,0,'YXZ')
    }
    add(group,0xffbe2e,x,1.105,z,.09,.08,.09)
  }
  const ripple=new T.Mesh(new T.RingGeometry(.93,1,44),new T.MeshBasicMaterial({color:0xfffee7,transparent:true,depthWrite:false}))
  ripple.rotation.x=-PI/2
  group.add(ripple)
  return (t,p)=>{
    group.visible=(p.x-19)**2+(p.z+30)**2<55**2
    if(!group.visible)return
    time.value=t
    for(let i=0;i<48;i++){
      const a=i*2.4,f=(i*.627+t*1.32)%1
      const bubble=i<21
      if(bubble){
        pose.position.set(19+1.56*cos(a),1+.051*sin(a+t*4),-32.16+.29*sin(a))
        pose.scale.setScalar(.27+.085*cos(i*7+t*3))
      }else{
        pose.position.set(19+sin(a)*(1.3+f*.45),1+f*(1-f)*2.17,-32.24+f*(.5+.48*cos(a)))
        pose.scale.setScalar(.065*(1-f))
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
  const bell=new T.LatheGeometry([[.015,.175],[.085,.15],[.145,.084],[.166,-.045],[.2,-.11],[.18,-.135],[.01,-.135]].map(([a,b])=>new T.Vector2(a,b)),28)
  const band=new T.TorusGeometry(.188,.021,8,22)
  const chimes=[]
  for(const [x,z,y,c] of [[-1.38,1.16,1.95,0xff8370],[1.26,1.69,2.14,0x65ced5],[2.46,.4,1.82,0xff8961],[.52,-1.76,1.84,0x78cfd2],[-1.65,-.88,2.32,0xffbc42]]){
    const chime=new T.Group()
    chime.position.set(x,y,z)
    group.add(chime)
    add(chime,0xb24d29,0,1.06,0,.015,2.12,.015,cord)
    add(chime,c,0,0,0,1,1,1,bell)
    add(chime,0xffe595,0,-.116,0,1,1,1,band).rotation.x=PI/2
    add(chime,0xffbe2a,0,.21,0,.054,.054,.054)
    add(chime,0xffb529,0,-.18,0,.053,.052,.053)
    add(chime,0xb44c2f,0,-.27,0,.009,.16,.009,cord)
    const tag=new T.Group()
    tag.position.y=-.335
    chime.add(tag)
    add(tag,0xffefbd,0,-.166,0,.147,.33,.025,new T.BoxGeometry())
    add(tag,c,0,-.132,0,.049,.05,.025)
    add(tag,c,0,-.275,0,.069,.015,.021)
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
