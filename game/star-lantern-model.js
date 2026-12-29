import * as T from 'three'
import {clay} from './town-clay.js'
import {star} from './fair/models.js'
import {charm,charms} from './star-lantern.mjs'

const pi=Math.PI,turn=2*pi,half=pi/2
const brass=0xe7a35c,gold=0xffd474,honey=0xffb64a,cream=0xffefc6,ink=0x4d2d37,pearl=0xfff6db
const enamel={color:0x62afac,shade:0x255a64}
const sides=[-1,1]
function moon(k){
 const path=new T.Shape()
 path.moveTo(-.105,.339)
 path.bezierCurveTo(-.56,.219,-.442,-.458,.025,-.419)
 path.bezierCurveTo(.194,-.405,.348,-.296,.381,-.094)
 path.bezierCurveTo(.075,-.407,-.377,-.033,-.105,.339)
 const geo=new T.ExtrudeGeometry(path,{depth:.133,bevelSize:.014,bevelThickness:.021,bevelSegments:3,curveSegments:19})
 geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
 k.add(geo,0xffd876,0,0,-.066)
 geo.dispose()
 const duck=k.at(.071,-.028,.051,0,.02,-.13)
 duck.ball(0xf5aa37,0,-.11,0,.174,.116,.139)
 duck.ball(0xffcd4e,0,.044,.033,.205,.175,.161)
 for(const s of sides){
  duck.ball(0xffd365,s*.159,-.114,.064,.058,.092,.081,-s*.65)
  duck.ball(0xff8770,s*.142,.004,.145,.034,.02,.016,0,0,s*.47)
  duck.ball(0xffd046,.02+s*.037,.219,.063,.031,.06,.031,-.43-s*.23)
  // Crescent eyelids follow the cheek, curving slightly away at the outside.
  const eye=duck.at(.078*s,.04,.182,.39*s)
  for(let j=-2;j<=2;j++){
   const p=j=>[j*.011,-.008+.002*j*j,.002-.00052*j*j]
   eye.bar(ink,p(j-.5),p(j+.5),.0068)
  }
 }
 duck.ball(0xe67534,0,-.011,.202,.068,.025,.047)
 duck.ball(0xff913f,0,.001,.203,.073,.023,.05)
 // Two small stars on unequal threads balance the crescent.
 for(const [x,y,r] of [[.29,.21,.07],[-.02,.319,.044]]){
  k.bar(brass,[x,.417,.014],[x,y,.014],.006)
  star(k.at(x,y,.014,0,0,-.25),gold,r)
 }
}
function symbol(id){
 const k=clay()
 if(id==='bloom'){
  for(let i=0;i<7;i++){
   const b=k.at(0,0,0,0,0,turn*i/7)
   b.ball(i%2?0xffe1c9:0xfff5d6,0,.54,0,.259,.478,.176,0,-.19)
  }
  k.ball(honey,0,0,.125,.404,.404,.232)
  k.bead(pearl,-.143,.146,.329,.065)
 }else if(id==='fish'){
  k.ball(0x66bdcf,-.09,0,0,.755,.538,.30)
  k.ball(0xb8e8d9,-.16,-.203,.086,.569,.304,.225)
  k.ball(0x438db1,-.026,.428,-.074,.282,.165,.104,-.21)
  for(const d of sides){
   k.ball(0x3685b3,.733,d*.2,0,.213,.352,.144,-d*.73)
   k.ball(0xfbc36f,.153,-.055,.29*d,.201,.139,.074,.36)
   k.bead(ink,-.455,.066,.261*d,.087)
  }
 }else if(id==='grain'){
  const ear=k.at(0,0,0,0,0,-.35)
  ear.cylinder(0x937039,0,-.075,0,.06,1.76)
  ear.ball(cream,0,.806,0,.148,.24,.11)
  for(const d of sides){
   for(let j=0;j<3;j++)ear.ball([0xfb9d35,0xffbf52,0xffdc78][j],d*.206,-.245+j*.335,0,.147,.292,.143,-d*.742)
   ear.ball(0x69a475,d*.195,-.54,0,.117,.385,.103,-d*.85)
  }
 }else if(id==='kite'){
  const t=k.at(0,.214,0,0,0,.14)
  t.box(0xef8874,0,0,0,.958,.958,.19,.085,pi/4)
  t.box(0xffce75,0,0,.093,.688,.688,.084,.039,pi/4)
  t.bar(pearl,[-.62,0,.152],[.62,0,.152],.036)
  t.bar(pearl,[0,.62,.152],[0,-.61,.152],.036)
  for(const d of sides)t.ball(0x8a649d,d*.182,-.768,0,.162,.25,.085,d*.74)
  t.bead(cream,0,-.751,.048,.124)
 }else if(id==='hammer'){
  const m=k.at(0,-.064,0,0,0,-.48)
  m.cylinder(0x8a4636,0,-.25,0,.132,1.37)
  m.cylinder(honey,0,-.87,0,.177,.164)
  m.box(0x6381b0,0,.378,0,1.412,.801,.697,.147)
  for(const d of sides){
   m.box(gold,d*.607,.378,0,.224,.865,.766,.094)
   star(m.at(0,.378,d*.375,d<0?pi:0),gold,.335)
  }
 }else{
  for(const d of sides){
   const wing=k.at(d*.631,.15,0,0,0,d*.52)
   wing.ball(cream,d*.17,.165,0,.19,.523,.096)
   wing.ball(cream,d*.29,-.077,0,.157,.323,.096)
  }
  k.box(0xd88560,0,-.072,0,1.466,1.13,.222,.125)
  k.box(0xffefc8,0,-.072,.06,1.372,1.015,.196,.068)
  for(const d of sides)k.bar(brass,[0,-.198,.167],[d*.649,.354,.16],.038)
  k.ball(0xcf5153,0,-.15,.197,.214,.223,.076)
 }
 return k.mesh()
}
function makeCage(){
 const filigree=clay(),roof=clay(),trim=clay()
 const {ring,lathe,bar,bead}=filigree
 // Turned cap, enamel roof and double rolled lip.
 ring(brass,0,1.012,0,.104,.023)
 ring(gold,0,1.012,.007,.096,.012)
 lathe(brass,[[0,.746],[.153,.752],[.124,.799],[.097,.832],[.051,.867],[.065,.911],[0,.935]])
 roof.lathe(0xffffff,[[0,.53],[.573,.53],[.557,.569],[.493,.59],[.401,.624],[.262,.711],[.228,.747],[.118,.793],[0,.793]])
 trim.lathe(0xffffff,[[0,.397],[.465,.397],[.483,.446],[.572,.508],[.586,.544],[0,.544]])
 for(const [y,r,t] of [[.772,.153,.022],[.54,.573,.024],[.409,.477,.018],[-.438,.485,.018],[-.526,.525,.021],[-.595,.388,.015]])
  ring(y===.409?brass:gold,0,y,0,r,t,half)
 trim.lathe(0xffffff,[[0,-.62],[.332,-.619],[.425,-.582],[.52,-.536],[.488,-.442],[0,-.442]])
 roof.lathe(0xffffff,[[0,-.518],[.508,-.518],[.495,-.456],[0,-.456]])
 lathe(brass,[[0,-.702],[.128,-.632],[.189,-.604],[0,-.6]])
 for(let i=0;i<6;i++){
  const a=i*turn/6,t=filigree.at(0,0,0,a)
  const rib=t.at(0,0,0,pi/6+(i===0?.246:i===5?-.246:0))
  rib.bar(brass,[0,.424,.461],[0,-.436,.472],.019)
  for(const d of sides){
   rib.bead(gold,0,d*.366,.465,.039)
   rib.cylinder(brass,0,d*.411,.464,.045,.087)
  }
  rib.bar(brass,[0,.759,.177],[0,.62,.396],.009)
  rib.bar(brass,[0,.62,.396],[0,.548,.562],.009)
  t.ball(gold,0,.654,.372,.043,.053,.021,0,-.58)
  for(const d of sides)t.ball(0xffedb1,.073*d,.625,.407,.019,.047,.018,-d*.96,-.35)
  star(t.at(0,.464,.538,0,-.41,.09),gold,.063)
  t.bead(cream,0,-.489,.507,.029)
  for(const d of sides)t.bead(gold,d*.077,-.489,.5,.013)
 }
 for(const d of sides){
  bar(brass,[0,-.64,0],[.055*d,-.762,0],.011)
  bead(gold,.055*d,-.765,0,.027)
 }
 moon(filigree.at(0,.001,0))
 return [filigree.mesh(),roof.mesh(),trim.mesh()]
}
function glass(){
 // A faint Fresnel rim keeps the face legible without a screen-space refraction pass.
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{lit:{value:0}},
  vertexShader:`varying float rim;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    rim=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz))),2.8);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying float rim;uniform float lit;
   void main(){
    gl_FragColor=vec4(mix(vec3(.87,.98,1.),vec3(1.,.76,.39),lit),.024+.26*rim+.026*lit);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 return new T.Mesh(new T.CylinderGeometry(.448,.457,.833,48,1,true),material)
}
function makeHalo(){
 const c=document.createElement('canvas')
 c.width=c.height=96
 const brush=c.getContext('2d'),g=brush.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'#ffdfa9c9')
 g.addColorStop(.46,'#ffc87d66')
 g.addColorStop(1,'#ffb14300')
 brush.fillStyle=g;brush.fillRect(0,0,96,96)
 const m=new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const sprite=new T.Sprite(m)
 sprite.scale.setScalar(2.38)
 return sprite
}
function makeCrown(){
 const crown=clay()
 for(let i=0;i<12;i++){
  const t=crown.at(0,0,0,turn*i/12)
  const y=i%2?.849:.918
  t.bar(brass,[0,.717,.235],[0,y,.266],.011)
  if(i%2)t.bead(cream,0,y,.266,.038)
  else star(t.at(0,y,.266),gold,.063)
 }
 crown.ring(brass,0,.755,0,.245,.014,half)
 return crown.mesh()
}

export function makeStarLantern(){
 const root=new T.Group(),carousel=new T.Group(),crown=makeCrown()
 const [frame,roof,trim]=makeCage(),shade=glass(),glow=makeHalo()
 for(const part of [roof,trim,frame]){
  part.material=part.material.clone()
  part.material.roughness=.44
  part.material.metalness=part===frame?.135:.08
 }
 const strings=clay()
 const pendants=charms.map(({id},i)=>{
  const t=strings.at(0,0,0,turn*i/6)
  t.bar(brass,[0,-.533,.448],[0,-.777,.448],.009)
  t.bead(gold,0,-.608,.448,.027)
  t.bead(cream,0,-.702,.448,.033)
  t.ring(brass,0,-.768,.448,.03,.01)
  const bit=symbol(id)
  const link=new T.Group()
  link.rotation.y=i*turn/6
  link.add(bit)
  carousel.add(link)
  bit.position.set(0,-.911,.449)
  return bit
 })
 carousel.add(strings.mesh())
 root.add(frame,roof,trim,shade,glow,carousel,crown)
 root.name='麦芽街 · 六瓣星灯'
 let light=0,t=0
 function apply({owned,pick},sample=false){
  const theme=charm(pick)||enamel
  roof.material.color.set(theme.color)
  trim.material.color.set(theme.shade)
  crown.visible=owned.length===charms.length
  light=owned.length/charms.length
  shade.material.uniforms.lit.value=.23+light*.77
  const front=charms.findIndex(c=>c.id===pick)
  carousel.rotation.y=-Math.max(0,front)*turn/6
  pendants.forEach((p,i)=>{
   p.visible=owned.includes(charms[i].id)||i===front&&sample
   p.scale.setScalar(i===front?.208:.129)
  })
 }
 function animate(time,night=false){
  t=time
  const pulse=Math.sin(t*1.68)
  glow.material.opacity=(night?.31:.125)+light*(night?.41:.15)+.027*pulse
  frame.material.emissive.setHex(0xffb363).multiplyScalar((night?.148:.03)+light*(night?.25:.04))
  crown.rotation.y=.17*t
  pendants.forEach((p,i)=>p.rotation.z=.091*Math.sin(t*2.21+i*.85))
 }
 return {root,apply,animate}
}
