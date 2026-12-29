import * as T from 'three'
import {clay,bloom,softShadow} from '../town-clay.js'
import {bend} from '../gate-path.mjs'
import {cream,ink,wood,gold} from './models.js'
import {visitors,rateShot,limit} from './visitors.mjs'

const pi=Math.PI,pink=0xff9390,white=0xfffbeb
const colors={pip:0x4b9fce,nut:0xce713d,muffin:0xfaebc7,buzz:0xffc134,chestnut:0xffce9d,hoot:0xb77745}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function eyes(p,w=.078,z=.153,y=.253,size=.024){
 for(const d of [-1,1]){
  p.ball(ink,d*w,y,z,size,size*1.213,size*.826)
  p.bead(white,d*w-size*.284,y+size*.36,z+size*.784,.275*size)
  p.ball(pink,d*w*1.39,y-.046,z-size*.327,size*1.3,size*.672,size*.46)
 }
}
function feet(k,c){
 for(const d of [-1,1])k.ball(c,d*.073,.036,.051,.057,.036,.084)
}
function pip(k,c,attach){
 feet(k,0xe18737)
 k.ball(c,0,.162,0,.148,.149,.171)
 k.ball(cream,0,.149,.062,.126,.127,.141)
 k.ball(c,0,.332,.046,.181,.157,.159)
 eyes(k,.077,.19,.342,.024)
 k.ball(gold,0,.301,.214,.059,.035,.061)
 k.ball(0x2875a6,-.037,.486,0,.033,.086,.037,.62)
 k.ball(c,.019,.493,.012,.034,.068,.043,-.26)
 for(const s of [-1,1]){
  k.ball(0x2269a2,.041*s,.203,-.193,.052,.048,.167,.14,.34,s*.121)
  const b=clay()
  b.ball(0x246f9d,.054*s,-.02,-.04,.085,.119,.13,-.37*s,.51)
  for(let j=0;j<3;j++)b.ball(j===1?cream:0x8cdce4,s*.097,-.069-j*.028,-.141+j*.061,.04,.078,.043,-.18*s,.34)
  const wing=attach(b,(_t,a)=>{wing.rotation.z=s*(a*1.412+.14*Math.sin(_t*4))})
  wing.position.set(.116*s,.2,.012)
 }
 return (root,t,a)=>{root.rotation.x=-.12*a;root.position.y=.091*a}
}
function nut(k,c,attach){
 feet(k,c)
 k.ball(c,0,.221,0,.162,.211,.146)
 k.ball(cream,0,.217,.04,.144,.162,.142)
 k.ball(c,0,.49,.022,.204,.185,.179)
 for(const d of [-1,1]){
  k.ball(c,d*.134,.634,.02,.058,.109,.063,-.22*d)
  k.ball(0xffae91,d*.134,.651,.067,.039,.057,.029,-.19*d)
  k.ball(cream,d*.067,.439,.168,.086,.071,.049)
 }
 eyes(k,.082,.184,.517)
 k.ball(ink,0,.458,.218,.031,.023,.025)
 const tail=clay()
 tail.ball(0x9e5534,-.2,.243,-.141,.135,.298,.14,.74)
 tail.ball(c,-.343,.464,-.139,.195,.221,.161)
 tail.ball(0xffcb87,-.363,.514,-.045,.114,.131,.1)
 tail.ball(c,-.312,.471,.013,.074,.071,.048)
 const plume=attach(tail,(t,a)=>{plume.rotation.z=-.086*Math.sin(t*2)-.186*a})
 plume.position.z=-.06
 const arms=clay()
 arms.ball(0xb56d39,0,0,.216,.091,.104,.087)
 arms.ball(0x703826,0,.076,.207,.105,.049,.099)
 arms.bar(wood,[0,.093,.202],[.04,.152,.185],.017)
 arms.ball(0x88b453,-.033,.116,.196,.043,.019,.023,-.34)
 for(const s of [-1,1])arms.ball(c,.113*s,-.048,.154,.052,.059,.101,-.29*s,.38,-s*.461)
 const up=attach(arms,(t,a)=>{up.position.y=.19+.12*a+.009*Math.cos(t*3.4)})
}
function muffin(k,c,attach){
 const patch=0xe39648
 k.ball(c,0,.138,-.022,.242,.132,.174)
 k.ball(patch,-.147,.177,-.05,.12,.101,.121)
 k.ball(patch,.216,.12,-.132,.163,.067,.06,.35)
 const paws=clay()
 for(const d of [-1,1]){
  paws.ball(c,d*.111,.06,.14,.082,.059,.125)
  paws.bead(pink,d*.107,.081,.244,.02)
 }
 const stretch=attach(paws,(t,a)=>{stretch.position.z=a*.102})
 const head=clay()
 head.ball(c,0,0,0,.207,.169,.163)
 for(const s of [-1,1]){
  head.ball(s===-1?patch:c,s*.137,.124,.008,.07,.13,.066,-s*.397)
  head.ball(pink,s*.136,.14,.056,.045,.074,.042,-s*.397)
  head.ball(white,s*.035,-.044,.148,.05,.042,.028)
  for(const j of [-1,1])head.bar(wood,[s*.118,-.047,.116],[s*.229,-.041+j*.036,.14],.0054)
 }
 head.ball(patch,-.064,.103,.09,.072,.063,.059,.334)
 eyes(head,.085,.147,.01,.024)
 head.ball(0xcf7367,0,-.026,.177,.025,.016,.017)
 const face=attach(head,(t,a)=>{
  face.position.set(0,.286+.074*a+.01*Math.cos(t*2),.057+.032*a)
  face.rotation.set(-a*.32,.094*Math.sin(t*1.46),.098*Math.sin(t*1.75))
 })
}
function buzz(k,c,attach){
 k.ball(c,0,.012,-.038,.161,.154,.218)
 for(const [z,r] of [[-.125,.146],[.005,.16]]){
  k.ball(ink,0,.011,z,r+.006,r,.048)
 }
 k.ball(c,0,.053,.116,.191,.159,.126)
 eyes(k,.078,.231,.057,.023)
 k.ball(ink,0,.026,.246,.016,.012,.011)
 for(const d of [-1,1]){
  k.bar(ink,[d*.068,.137,.136],[d*.126,.273,.088],.011)
  k.bead(wood,d*.126,.27,.088,.029)
  k.bead(ink,.082*d,-.101,.084,.033)
  const b=clay()
  b.ball(0xbff8ff,.115*d,.127,-.054,.135,.164,.046,-d*.719,.262)
  b.ball(0xf1ffff,.109*d,.156,-.026,.061,.09,.03,-d*.719)
  const wing=attach(b,(t,a)=>{
   wing.rotation.z=d*(.372*Math.sin(t*17)-a*.6)
  })
  wing.position.set(d*.102,.09,-.051)
 }
 return (root,t,a)=>{
  root.position.set(.217*Math.cos(t*1.48),.08*Math.sin(t*3.4)-.102*a,.095*Math.cos(t*2))
  root.rotation.z=-.164*Math.cos(t*1.48)
 }
}
function chestnut(k,c,attach){
 feet(k,c)
 k.ball(0x894c35,0,.232,-.026,.231,.218,.216)
 for(let i=0;i<25;i++){
  const a=i*2.398,h=1-i/24,th=Math.acos(h)
  const angle=pi+a%4.88-2.44
  const p=k.at(0,.197,-.041,angle,th,0)
  p.ball(i%2?0x83402b:0xa35534,0,.225,0,.052,.076,.064,.074)
 }
 for(const d of [-1,1])k.ball(c,d*.159,.307,.079,.056,.056,.04)
 const f=clay()
 f.ball(c,0,0,.012,.195,.16,.162)
 f.ball(cream,0,-.031,.127,.077,.074,.097)
 f.ball(ink,0,.008,.224,.045,.032,.039)
 eyes(f,.089,.149,.041,.026)
 for(const d of [-1,1])f.ball(c,d*.092,-.14,.071,.037,.055,.041)
 const face=attach(f,(t,a)=>{
  face.position.set(0,.211+.045*a,.11)
  face.rotation.x=.147-.464*a
  face.rotation.y=.214*Math.sin(t*1.42)
 })
 k.bar(0x689042,[.162,0,.216],[.162,.262,.398],.009)
 bloom(k.at(.164,.257,.406,.17,-.68,.128),0,.099)
}
function hoot(k,c,attach){
 k.bar(wood,[-.157,.002,.004],[.15,.003,.019],.026)
 for(const s of [-1,1])k.ball(0x568845,.151*s,.017,.002,.065,.025,.042,s*.5)
 feet(k,0xda8845)
 k.ball(c,0,.211,0,.188,.205,.165)
 k.ball(cream,0,.187,.049,.16,.146,.146)
 for(const d of [-1,1]){
  k.ball(0x77442c,d*.168,.179,-.018,.074,.132,.113,d*.26)
  for(const j of [0,1])k.ball(0xdfad68,d*.044,.095+.056*j,.18,.018,.033,.012,d*.54)
 }
 const head=clay()
 head.ball(c,0,0,0,.245,.201,.184)
 for(const d of [-1,1]){
  head.ball(0x844d37,d*.147,.148,-.011,.068,.11,.058,-d*.541)
  head.ball(cream,d*.103,-.009,.11,.119,.142,.084,-d*.231)
  head.ball(gold,d*.092,0,.178,.067,.067,.043)
  head.ball(ink,d*.092,0,.206,.048,.05,.027)
  head.bead(white,d*.091-.009,.017,.231,.014)
  head.ball(pink,d*.134,-.073,.179,.044,.022,.017)
 }
 head.ball(gold,0,-.043,.199,.031,.046,.032)
 const face=attach(head,(t,a)=>{
  face.rotation.z=a*.596+.068*Math.sin(t*1.7)
  face.rotation.y=.246*Math.cos(t*1.34)
 })
 face.position.set(0,.432,.009)
}
const species={pip,nut,muffin,buzz,chestnut,hoot}
function character(guest){
 const root=new T.Group(),rig=new T.Group(),k=clay(),motions=[]
 root.position.set(bend(guest.z)+guest.x,guest.y,guest.z)
 root.rotation.y=guest.id==='nut'?1.25:-Math.sign(guest.x)*.925
 root.userData.visitor=guest.index
 root.add(rig)
 const attach=(data,move)=>{
  const mesh=data.mesh()
  rig.add(mesh);motions.push(move)
  return mesh
 }
 const action=species[guest.id](k,colors[guest.id],attach)
 rig.add(k.mesh())
 if(guest.id!=='buzz')root.add(softShadow(.779,.514,.45))
 const focus=new T.Vector3()
 let posing=false
 function tick(time){
  const t=time+guest.index*1.58
  const cycle=.5+.5*Math.sin(t*(1.344-.05*(guest.index%3)))
  const a=reduced.matches?1:T.MathUtils.smoothstep(cycle,.54,.89)
  posing=a>.77
  rig.rotation.y=.197*Math.sin(t*1.7)
  rig.scale.y=1+.023*Math.sin(t*3)
  for(const animate of motions)animate(t,a)
  action?.(rig,t,a)
  focus.copy(root.position).add(rig.position)
  if(guest.id!=='buzz')focus.y+=guest.height*.51
 }
 tick(0)
 return {root,focus,tick,guest,get posing(){return posing}}
}
export function wildlife(street){
 const herd=visitors.map(character)
 let visible=false,watching=false,time=0
 function show(all){
  for(const {root} of herd){
   if(!all)root.removeFromParent()
   else if(!root.parent)street.add(root)
  }
 }
 return {
  sync(state){
   visible=state.scene!=='classic'
   if(!watching)show(visible)
  },
  tick(dt){
   if(!visible&&!watching||reduced.matches)return
   time+=dt
   for(const animal of herd)animal.tick(time)
  },
  frame(index){return herd[index]},
  watch(on){watching=on;show(watching||visible)}
 }
}

// Screen-space focus is evaluated on a stable optical axis, independently of
// viewport shape. Pointer and keyboard movements both use short-edge units.
export function watchVisitor({scene,renderer,player,shadow,locals,wildlife,decor,updateGate,updateHorizon,close}){
 const camera=new T.PerspectiveCamera(32,1,.04,190)
 const aim=new T.Vector3(),vector=new T.Vector3()
 let subject,viewX=0,viewY=0,zoom=1,paused=false,evaluation=null
 const group=[player,shadow,...locals.cast.map(c=>c.root)],shown=group.map(p=>p.visible)
 for(const obj of group)obj.visible=false
 wildlife.watch(true)
 document.body.classList.add('town-preview')
 function position(index){
  subject=wildlife.frame(index)
  zoom=1
  viewX=index%2?-.235:.225
  viewY=[.109,-.087,.127,-.063,.077,-.116][index]
 }
 function render(dt){
  if(paused||!subject)return
  const {root,focus,guest}=subject
  wildlife.tick(dt)
  const dir=Math.sign(guest.x),yaw=guest.id==='nut'?1.35:-.91*dir
  const target=root.position
  aim.copy(target)
  if(guest.id!=='buzz')aim.y+=guest.height*.51
  const dist=2.71
  camera.position.set(aim.x+Math.sin(yaw)*dist,aim.y+Math.min(.62,guest.height*.92),aim.z+Math.cos(yaw)*dist)
  camera.lookAt(aim)
  const edge=Math.min(innerWidth,innerHeight),h=guest.range/zoom
  camera.fov=2*T.MathUtils.radToDeg(Math.atan((h*.5*innerHeight/edge)/camera.position.distanceTo(aim)))
  camera.setViewOffset(innerWidth,innerHeight,viewX*edge,viewY*edge,innerWidth,innerHeight)
  camera.updateMatrixWorld()
  vector.copy(focus).project(camera)
  const dx=vector.x*innerWidth/(2*edge),dy=-vector.y*innerHeight/(2*edge)
  const size=guest.height/h
  evaluation={dx,dy,size,...rateShot(dx,dy,size,subject.posing),posing:subject.posing}
  decor.tick(dt,aim)
  updateGate(dt,aim,camera);updateHorizon(dt)
  renderer.render(scene,camera)
  api.draw?.(evaluation)
 }
 const api={canvas:renderer.domElement,render,position,
  get current(){return evaluation},
  freeze(value){paused=value},
  get zoom(){return zoom},
  zoomBy(factor){
   const old=zoom
   zoom=limit(zoom*factor,.64,1.57)
   viewX=limit(viewX*zoom/old,-.435,.435)
   viewY=limit(viewY*zoom/old,-.415,.415)
  },
  move(dx,dy){
   viewX=limit(viewX+dx,-.435,.435)
   viewY=limit(viewY+dy,-.415,.415)
  },
  destroy(){
   document.body.classList.remove('town-preview')
   group.forEach((obj,i)=>obj.visible=shown[i])
   wildlife.watch(false);close()
  }
 }
 return api
}
