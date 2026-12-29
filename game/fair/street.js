import * as T from 'three'
import {clay,bloom,softShadow} from '../town-clay.js'
import {bend} from '../gate-path.mjs'
import {daylight,games,medals,earned} from './rules.mjs'
import {streetLots} from './keepsakes.js'
import {toy,star,cream,gold,wood,red,aqua,colors,pinwheel} from './models.js'
const pi=Math.PI
const limited=matchMedia('(prefers-reduced-motion: reduce)')

function wagon(parent){
 const cart=new T.Group(),k=clay(),z=-3.5
 cart.position.set(bend(z)-3.68,.105,z);cart.rotation.y=1.016
 cart.userData.fair=true
 parent.add(cart)
 const shadow=softShadow(2.56,1.74,.65)
 cart.add(shadow)
 for(const dir of [-1,1]){
  for(const back of [-1,1]){
   const p=k.at(dir*.57,.221,back*.354)
   p.ring(wood,0,0,0,.212,.042)
   p.ring(gold,0,0,.019,.165,.018)
   p.cylinder(red,0,0,.02,.061,.119,pi/2)
   for(let j=0;j<6;j++){
    const a=j*pi/3
    p.bar(0xd9985f,[0,0,0],[Math.cos(a)*.197,Math.sin(a)*.197,0],.015)
   }
  }
  k.cylinder(wood,dir*.685,1.31,-.171,.044,1.62)
  k.cylinder(gold,dir*.685,1.25,-.171,.05,.088)
  k.bar(wood,[.718,.37,dir*.269],[.995,.548,dir*.269],.041)
 }
 k.bar(wood,[.996,.55,-.31],[.996,.55,.31],.043)
 k.box(wood,0,.351,0,1.51,.12,.68,.044)
 k.box(aqua,0,.574,0,1.464,.435,.636,.08)
 k.box(0x197e76,0,.518,.314,1.21,.215,.067,.035)
 k.box(cream,0,.768,0,1.6,.108,.777,.048)
 k.box(gold,0,.732,0,1.63,.068,.793,.023)
 k.box(red,0,.703,.326,1.28,.126,.049,.024)
 for(let i=-3;i<=3;i++){
  const x=i*.24,p=k.at(x,1.754,-.02)
  const c=(i+3)%2?cream:red
  for(const d of [-1,1]){
   p.box(c,0,0,d*.207,.244,.112,.596,.04,0,d*.366)
   p.ball(c,0,-.155,d*.456,.122,.138,.045)
   p.box(c,0,-.157,d*.451,.242,.142,.08,.043)
  }
 }
 k.bar(wood,[-.844,1.878,0],[.844,1.878,0],.03)
 for(const d of [-1,1]){
  k.bead(gold,d*.832,1.878,0,.055)
  const p=k.at(.556*d,.826,.035)
  p.cylinder(0xc96349,0,.117,0,.129,.217)
  p.cylinder(gold,0,.216,0,.148,.052)
  for(const i of [-1,0,1]){
   p.ball(0x5ca550,i*.078,.298,0,.081,.134,.06,-i*.75)
   bloom(p.at(i*.084,.38-Math.abs(i)*.06,.092,0,0,-i*.25),i?0:1,.092)
  }
 }
 k.cylinder(wood,0,1.937,.048,.292,.103,pi/2)
 k.cylinder(aqua,0,1.937,.121,.264,.07,pi/2)
 k.ring(cream,0,1.937,.167,.239,.023)
 star(k.at(0,1.937,.18,0,0,.16),0xffde74,.185)
 k.cylinder(0xe6a566,0,.85,.076,.308,.079)
 toy(k.at(0,1.093,.091,0,0,-.079,.382),0)
 for(let j=0;j<3;j++){
  const p=k.at(-.325,.866+j*.058,.161)
  p.cylinder([gold,aqua,red][j],0,0,0,.109,.05)
  p.ring(cream,0,.012,0,.115,.012,pi/2)
 }
 for(let j=0;j<3;j++){
  const p=k.at(.356,.902+j*.085,.136,-.18,0,-.036)
  p.box([red,cream,aqua][j],0,0,0,.214,.079,.15,.019)
  p.box(gold,0,0,.08,.041,.08,.015,.005)
 }
 cart.add(k.mesh())
 const wheel=pinwheel()
 wheel.position.set(-.791,1.487,.464);wheel.scale.setScalar(.77);cart.add(wheel)
 // Two rows of enamel lights, one for each booth. A full row of personal
 // bests turns the light gold. The cart itself remains a street shortcut.
 const pin=new T.InstancedMesh(new T.SphereGeometry(.041,10,8),new T.MeshStandardMaterial(),games.length)
 const pose=new T.Matrix4()
 games.forEach((_,i)=>pin.setMatrixAt(i,pose.makeTranslation((i%7-3)*.156,i<7?.56:.467,.36)))
 cart.add(pin)
 return {cart,wheel,paint(state){
  games.forEach(({id},i)=>pin.setColorAt(i,new T.Color([0x195a5b,0xfff7c8,0x80faff,0xffba33][medals(state,id)])))
  pin.instanceColor.needsUpdate=true
 }}
}

// The first wire also carries the town's keepsake lantern at the middle pennant.
export const mainWire=[-1.85,4.18,-.15]
export function wirePoint(t,[z,height,skew]=mainWire){
 return [bend(z)+t*4.47,height+.8*t*t,z+t*skew*4.47]
}
function garlands(parent){
 const k=clay(),bulbs=[],verts=[],tints=[],indices=[]
 const color=new T.Color()
 const spans=[mainWire,[-15.75,6.99,.19]]
 for(const [row,span] of spans.entries()){
  const loc=t=>wirePoint(t,span)
  for(let i=-9;i<=9;i++){
   const t=i/9.5,l=loc(t-.053),r=loc(t+.053)
   k.bar(0x794c37,l,r,.018)
   const a=loc(t-.043),b=loc(t+.043),[x,y,d]=loc(t)
   if(Math.abs(i)===7){
    k.bar(wood,[x,y,d],[x,y-.22,d],.024)
    const lantern=k.at(x,y-.424,d)
    lantern.ball(0xffba4d,0,0,0,.184,.258,.181)
    for(const j of [-1,1]){
     lantern.cylinder(red,0,j*.223,0,.12,.083)
     lantern.cylinder(gold,0,j*.264,0,.107,.031)
     lantern.ring(0xf57932,0,j*.119,0,.162,.013,pi/2)
    }
    lantern.cylinder(red,0,-.375,0,.023,.213)
    lantern.bead(gold,0,-.353,0,.05)
    bulbs.push([x,y-.424,d+.227])
   }else{
    const j=verts.length/3
    const low=y-.437-.083*Math.cos(i*4)
    verts.push(...a,...b,x+.071,low,d+.08,x,y-.116,d+.035)
    indices.push(j,j+3,j+1,j,j+2,j+3,j+1,j+3,j+2)
    color.set([red,0xffcd68,aqua,0xfff2cd,0xe67089][(i+10+row)%5])
    for(const s of [.96,1,.76,1.04])tints.push(color.r*s,color.g*s,color.b*s)
    k.bead(0xffde74,r[0],r[1]-.023,r[2],.042)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices)
 g.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 const flags=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 parent.add(flags,k.mesh())
 return bulbs
}

function balloon(){
 const k=clay(),steps=36,profile=[[.28,-.78],[.38,-.58],[.71,-.27],[.894,.08],[.89,.415],[.73,.776],[.43,1.014],[0,1.102]]
 for(let i=0;i<12;i++){
  const panel=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),steps/12,i*pi/6,pi/6+.003)
  k.add(panel,i%2?cream:[red,aqua,red,gold,aqua,red][i/2],0,0,0)
 }
 k.cylinder(gold,0,-.78,0,.303,.103)
 k.box(wood,0,-1.479,0,.56,.378,.53,.066)
 k.box(0xd4904c,0,-1.31,0,.61,.094,.557,.039)
 for(const x of [-.22,.22])for(const z of [-.21,.21])k.bar(wood,[x,-.76,z],[x,-1.312,z],.014)
 toy(k.at(0,-1.17,.02,0,0,0,.285),0)
 return k.mesh()
}

function colorsprite(dim){
 const c=document.createElement('canvas'),size=c.width=c.height=64
 const pen=c.getContext('2d')
 if(dim==='stars'){
  pen.fillStyle='#fff7b4';pen.beginPath()
  for(let i=0;i<8;i++){
   const a=i*pi/4,r=i%2?7:i%4?23:32
   pen.lineTo(32+Math.sin(a)*r,32+Math.cos(a)*r)
  }
  pen.fill()
 }else if(dim==='bloom'){
  pen.fillStyle='#ffe6ea'
  pen.beginPath();pen.moveTo(17,9);pen.quadraticCurveTo(22,2,26,6);pen.bezierCurveTo(59,19,60,54,44,57)
  pen.bezierCurveTo(21,64,2,30,11,6);pen.fill()
 }else{
  const glow=dim==='glow'
  const grad=pen.createRadialGradient(32,32,0,32,32,32)
  grad.addColorStop(0,'#fff');grad.addColorStop(glow?.13:.49,'#ffffffed')
  grad.addColorStop(glow?.26:.65,glow?'#ffffff6c':'#ffffffa0');grad.addColorStop(1,'#ffffff00')
  pen.fillStyle=grad;pen.fillRect(0,0,size,size)
 }
 return new T.CanvasTexture(c)
}
function weather(parent){
 const geo=new T.BufferGeometry(),count=220,coords=new T.BufferAttribute(new Float32Array(count*3),3)
 coords.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',coords)
 const texture=new Map(),mat=new T.PointsMaterial({transparent:true,depthWrite:false,opacity:.93,fog:false})
 const field=new T.Points(geo,mat)
 field.frustumCulled=false;parent.add(field)
 let type=''
 const random=i=>Math.abs((Math.sin(i*238.85)*23684.46)%1)
 const phases=Array.from({length:count},(_,i)=>[random(i*3),random(i*3+1),random(i*3+2)])
 function set(scene){
  type=scene
  field.visible=['glow','bloom','stars','snow'].includes(type)
  if(!field.visible)return
  if(!texture.has(type))texture.set(type,colorsprite(type))
  mat.map=texture.get(type)
  mat.blending=type==='glow'?T.AdditiveBlending:T.NormalBlending
  mat.size={glow:.63,bloom:.204,stars:.236,snow:.121}[type]
  mat.color.set({glow:0xffd050,bloom:0xffb4c9,snow:0xffffff,stars:0xffe975}[type])
  geo.setDrawRange(0,type==='snow'?220:type==='bloom'?153:76)
  mat.needsUpdate=true
 }
 function tick(t,p){
  if(!field.visible)return
  const drift=type==='glow'||type==='stars'
  for(let i=0;i<geo.drawRange.count;i++){
   const [a,b,c]=phases[i],phase=i+t*(.51+b)
   const z=6-b*38+.29*Math.sin(phase)
   const x=bend(z)+(a-.5)*8+.55*Math.sin(phase)
   const h=drift?(type==='stars'?1.6:0)+.31+c*3.92+.25*Math.sin(phase*1.49):
    ((c+1-(t*(.074+.056*a))%1)%1)*5.22
   // Keep the face and line of sight to the duck clear, even on a close zoom.
   coords.setXYZ(i,x,Math.abs(x-p.x)<.83&&z>p.z-.43&&h<1.58?-2:h,z)
  }
  coords.needsUpdate=true
 }
 return {set,tick}
}
function lampGlow(parent,points){
 const geo=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)))
 const mat=new T.PointsMaterial({size:2.68,map:colorsprite('glow'),color:0xffac43,opacity:.6,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const lights=new T.Points(geo,mat);parent.add(lights)
 return lights
}
export function dressStreet({plaza,street,hemi,key,rim,haze,horizon}){
 const festival=new T.Group()
 plaza.add(festival)
 const shop=wagon(street),bulbs=garlands(festival),lights=lampGlow(festival,bulbs)
 const air=balloon(),dust=weather(festival),corners=streetLots(street)
 festival.add(air)
 let t=0,state,sky='',inShop=false,checked=-1,editing=false
 function paint(){
  sky=daylight(state.sky)
  const day=sky==='day'&&!inShop,night=sky==='night'&&!inShop
  hemi.color.set(night?0x91b8ff:day?0xd2f2ff:0xfff9ef)
  hemi.groundColor.set(night?0xba8298:day?0xfff4dc:0xffd6b3)
  hemi.intensity=night?1.26:day?2.07:1.84
  key.color.set(night?0x9ebafa:day?0xfff6d1:0xffe4ae)
  key.intensity=inShop?2.1:night?1.09:day?1.65:.68
  rim.intensity=night?.94:day?1.04:2.35
  rim.color.set(night?0xf88f75:day?0xffebc6:0xffbe78)
  haze.color.set(night?0x665796:day?0xbce7eb:0xffc48a)
  haze.density=night?.031:day?.023:.027
  horizon.light(sky)
  street.getObjectByName('street-floor').material.uniforms.hour.value=night?1:day?-1:0
  lights.visible=night||sky==='evening'
  lights.material.opacity=night?.93:.54
 }
 function sync(s){
  state=s
  if(!editing)corners.sync(s.lots,s.scene!=='classic')
  festival.visible=s.scene!=='classic'
  if(!festival.visible)shop.cart.removeFromParent()
  else if(!shop.cart.parent)street.add(shop.cart)
  air.scale.setScalar(earned(state)>=14?1.23:.94)
  shop.paint(s);dust.set(s.scene);paint()
 }
 function tick(dt,p){
  if(state.sky==='auto'&&checked!==new Date().getHours()){
   checked=new Date().getHours();paint()
  }
  if(!festival.visible&&!editing)return
  if(!limited.matches)t+=dt
  corners.tick(t)
  shop.wheel.rotation.z=-t*1.26
  air.position.set(-7.05+Math.sin(t*.095)*2.3,9.9+Math.sin(t*.4)*.53,-43.6)
  air.rotation.z=.066*Math.sin(t*.72)
  lights.material.size=2.61+.22*Math.cos(t*2.1)
  dust.tick(t,p)
 }
 return {tick,sync,get night(){return sky==='night'},shop(active){inShop=active;paint()},
  preview(items,index){
   editing=!!items
   if(!editing){sync(state);return}
   corners.sync(items,true,index)
   return corners.get(index)
  }}
}
