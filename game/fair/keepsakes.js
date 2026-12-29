import * as T from 'three'
import {clay,bloom,softShadow} from '../town-clay.js'
import {bend} from '../gate-path.mjs'
import {toy,star,pinwheel,cream,gold,wood,red,aqua,colors} from './models.js'
import {lots,paints} from './lots.mjs'
const pi=Math.PI,ring=pi*2,orange=0xff8f27,light=0xffde74
const base=(k,c,d,r=.52)=>{
 k.cylinder(d,0,.06,0,r,.12)
 k.cylinder(c,0,.136,0,r-.03,.12)
 k.ring(gold,0,.115,0,r-.008,.017,pi/2)
 k.ring(cream,0,.19,0,r-.043,.025,pi/2)
}
function flowers(k,c,d){
 k.lathe(c,[[0,0],[.33,0],[.39,.04],[.445,.29],[.427,.35],[.388,.32],[0,.31]])
 k.cylinder(0x824530,0,.34,0,.4,.025)
 for(const y of [.055,.29])k.ring(d,0,y,0,.38+.19*y,.024,pi/2)
 for(let j=0;j<7;j++){
  const p=k.at(0,.31,0,j*ring/7)
  p.ball(0x599c48,.08,.158,.23,.14,.237,.12,-.5,.5)
  p.ball(0x89bc52,-.097,.137,.3,.116,.196,.097,.54,.78)
  bloom(p.at(.05,.295+(j%2)*.057,.335,0,-.45,.18),j%2,.128)
 }
}
function whirl(k,c,d,part){
 flowers(k,c,d)
 k.cylinder(wood,0,.87,0,.038,1.18)
 const wheel=part(pinwheel(),t=>wheel.rotation.z=-t*1.6)
 wheel.position.set(0,1.29,.1);wheel.scale.setScalar(1.55)
 for(const s of [-1,1])k.ball(c,s*.083,.803,.016,.067,.134,.031,-s*.87)
 k.bead(gold,0,.802,.072,.063)
}
function tea(k,c,d){
 for(const s of [-1,1])for(const b of [-1,1]){
  k.bar(wood,[s*.296,.015,b*.26],[s*.196,.65,b*.171],.037)
  k.bead(d,s*.296,.063,b*.26,.055)
 }
 k.cylinder(d,0,.647,0,.496,.083)
 k.cylinder(c,0,.711,0,.521,.068)
 k.ring(cream,0,.742,0,.486,.017,pi/2)
 for(let i=0;i<20;i++){
  const p=k.at(0,.666,0,i*ring/20)
  p.ball(i%2?cream:c,0,0,.49,.09,.089,.041)
 }
 const tray=k.at(-.132,.753,-.018,-.375)
 tray.cylinder(cream,0,.043,0,.242,.056)
 tray.cylinder(wood,0,.059,0,.205,.066)
 for(let i=0;i<3;i++){
  tray.cylinder(0xf6b65d,0,.12+.1*i,0,.198,.088)
  tray.cylinder(i===2?cream:0xff9693,0,.176+.1*i,0,.21,.054)
 }
 for(let i=0;i<6;i++){
  const p=tray.at(0,.443,0,i*ring/6)
  p.ball(red,0,0,.141,.064,.079,.052,0,.21)
  p.ball(0x669648,0,.069,.141,.045,.024,.055)
 }
 toy(tray.at(0,.471,0,0,0,0,.144))
 const p=k.at(.231,.756,.146,-.26)
 p.cylinder(cream,0,.02,0,.146,.04)
 p.lathe(cream,[[0,0],[.05,0],[.097,.067],[.105,.17],[.09,.17],[.088,.126],[0,.12]],.038)
 p.ring(d,.112,.138,0,.055,.019)
 p.cylinder(0xa75d32,0,.187,0,.09,.02)
 p.ring(gold,0,.212,0,.103,.011,pi/2)
 k.cylinder(c,.23,.901,-.219,.086,.312)
 for(const j of [-1,0,1]){
  k.bar(0x5e903e,[.23,.93,-.219],[.23+j*.088,1.267-Math.abs(j)*.101,-.213],.012)
  bloom(k.at(.23+j*.088,1.276-Math.abs(j)*.101,-.208,0,-.4,j*-.34),j?1:0,.092)
 }
}
function float(k,c,d,part){
 base(k,c,d,.331)
 k.box(c,0,.359,0,.55,.373,.466,.057)
 k.box(d,0,.507,0,.6,.13,.501,.032)
 k.box(cream,0,.43,0,.568,.045,.48,.018)
 star(k.at(0,.346,.254),gold,.123)
 const b=clay()
 const bunch=[[0,1.38,-.06,c],[-.29,1.126,-.122,red],[.29,1.153,-.118,gold],[.171,.873,.121,aqua],[-.135,.94,.176,0xfda1c8]]
 for(const [i,[x,y,z,tint]] of bunch.entries()){
  b.bar(0xf6dc95,[0,0,0],[x,y-.213,z],.01)
  const p=b.at(x,y,z,0,0,-x*.75)
  p.cylinder(tint,0,-.251,0,.04,.062)
  p.ball(tint,0,0,0,.218,.263,.217)
  p.ball(0xfffadf,-.085,.109,.165,.032,.057,.019,-.33)
  if(!i)star(p.at(0,.006,.219),cream,.09)
 }
 const lift=part(b.mesh(),t=>{
  lift.rotation.z=.095*Math.sin(t*1.5)
  lift.rotation.x=.042*Math.cos(t*1.9)
 })
 lift.position.y=.5
}
function books(k,c,d){
 k.box(d,0,.093,0,.86,.169,.492,.054)
 k.box(wood,0,.377,0,.239,.565,.244,.04)
 for(const j of [-1,1]){
  k.bar(wood,[0,.234,0],[j*.317,.576,0],.048)
  k.box(c,j*.406,.937,0,.085,.74,.486,.033)
 }
 k.box(d,0,.951,-.208,.819,.74,.068,.02)
 for(let i=0;i<3;i++){
  const y=.563+i*.348
  k.box(c,0,y,0,.91,.078,.512,.028)
  if(i===2)break
  for(let j=0;j<(i?5:6);j++){
   const h=.186+.034*((i+j)%3)
   const p=k.at(-.3+.097*j,y+.035+h/2,.012,0,0,j===5?-.271:0)
   p.box(colors[(j+i*2)%6],0,0,0,.084,h,.302,.016)
   p.box(cream,0,.051,.151,.077,.021,.017,.004)
  }
 }
 const hood=k.at(0,1.316,0)
 for(const s of [-1,1])hood.box(d,s*.249,.094,0,.583,.111,.639,.044,-s*.396)
 toy(k.at(0,1.704,.112,0,0,0,.346),1)
 star(k.at(.251,1.047,.146,0,0,-.16),gold,.1)
}
function canopy(k,c,y,r){
 const profile=[[0,.298],[.18,.224],[.412,.142],[.55,.038],[.598,-.01],[.598,-.073],[.567,-.077],[.519,-.01],[.2,.174],[0,.22]]
 for(let i=0;i<12;i++){
  const p=k.at(0,y,0,(i-.5)*pi/6,0,0,r/.6)
  const geo=new T.LatheGeometry(profile.map(([x,h])=>new T.Vector2(x,h)),4,0,pi/6+.002)
  p.add(geo,i%2?cream:c,0,0,0)
  p.ball(i%2?cream:c,.153,-.087,.569,.145,.068,.043,0,0,pi/12)
 }
 k.bead(gold,0,y+.298*r/.6,0,.064)
}
function soda(k,c,d){
 for(const i of [-1,1]){
  k.cylinder(wood,i*.36,.822,0,.034,1.565)
  k.cylinder(d,i*.36,.107,0,.063,.161)
 }
 k.box(d,0,.383,0,.901,.523,.537,.058)
 for(let j=-3;j<=3;j++)k.box(j%2?cream:c,j*.118,.4,.259,.12,.469,.069,.021)
 k.box(wood,0,.671,0,1.02,.127,.61,.042)
 k.box(cream,0,.722,0,1.047,.069,.624,.03)
 canopy(k,c,1.557,.624)
 const slice=k.at(0,.409,.342)
 slice.cylinder(orange,0,0,0,.219,.089,pi/2)
 slice.ring(cream,0,0,.045,.178,.015)
 for(let i=0;i<6;i++)slice.at(0,0,.048,0,0,pi*i/3).box(cream,0,.089,0,.014,.182,.013,.005)
 for(const i of [-1,0,1]){
  const p=k.at(i*.172-.112,.76,.099)
  p.lathe([c,orange,red][i+1],[[0,0],[.065,0],[.078,.227],[0,.227]])
  p.cylinder(cream,0,.232,0,.086,.035)
  p.bar(d,[0,.232,0],[.039,.374,-.027],.014)
  p.ball(gold,-.049,.252,.048,.046,.048,.023)
 }
 for(let i=0;i<3;i++)k.bead(orange,.316+.081*(i-1),.84+(i%2)*.117,.126,.086)
 k.ball(0x58994b,.353,1.032,.153,.065,.036,.037,.651)
}
function spring(k,c,d,part){
 base(k,c,d,.541)
 k.cylinder(c,0,.256,0,.594,.16)
 k.ring(cream,0,.343,0,.558,.041,pi/2)
 k.cylinder(0x62cedd,0,.343,0,.53,.022)
 k.lathe(d,[[0,0],[.23,0],[.148,.114],[.108,.38],[.227,.45],[.217,.524],[0,.524]],.345)
 k.ring(gold,0,.796,0,.207,.019,pi/2)
 const head=k.at(0,1.096,0,0,0,-.072,.428)
 toy(head)
 head.ring(c,0,-.362,0,.532,.106,pi/2)
 for(let i=0;i<7;i++){
  const p=k.at(0,0,0,(i+.5)*ring/7)
  p.bead(gold,0,.795,.218,.046)
  p.ball(0xc5fbff,0,.362,.428,.075,.017,.067)
  p.ring(0x9df0f9,0,.358,.429,.086,.009,pi/2)
 }
 const water=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({color:0x7be8f5,roughness:.21}),7*10)
 water.instanceMatrix.setUsage(T.DynamicDrawUsage)
 water.frustumCulled=false
 const obj=new T.Object3D()
 part(water,t=>{
  for(let i=0;i<7;i++){
   const a=(i+.5)*ring/7
   for(let j=0;j<10;j++){
    const u=(j+t*16+i*1.13)%10*.1,h=.798+.35*u-.789*u*u,r=.223+.207*u
    obj.position.set(Math.sin(a)*r,h,Math.cos(a)*r)
    obj.scale.setScalar(.026-.007*u+.002*Math.cos(a*2+t))
    obj.updateMatrix()
    water.setMatrixAt(i*10+j,obj.matrix)
   }
  }
  water.instanceMatrix.needsUpdate=true
 })
}
function luna(k,c,d,part){
 flowers(k,c,d)
 k.cylinder(d,0,.846,-.068,.046,1.06)
 k.cylinder(gold,0,1.236,-.068,.085,.342)
 const moon=new T.Shape()
 moon.moveTo(.177,.514)
 moon.bezierCurveTo(-.34,.727,-.792,-.021,-.341,-.42)
 moon.bezierCurveTo(-.034,-.681,.445,-.535,.527,-.136)
 moon.bezierCurveTo(.18,-.434,-.374,.113,.177,.514)
 const geo=new T.ExtrudeGeometry(moon,{depth:.14,bevelSize:.026,bevelThickness:.026,bevelSegments:3,curveSegments:14})
 geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
 k.add(geo,light,0,1.403,-.07)
 for(let i=0;i<16;i++){
  const a=(i/15*1.35-.049)*pi
  k.bead(gold,-.48*Math.sin(a),1.403+.478*Math.cos(a),.108,.019)
 }
 const glint=clay()
 star(glint.at(0,0,0,0,0,.2),c,.164)
 star(glint.at(.28,-.107,0,0,0,-.23),light,.062)
 const stars=part(glint.mesh(),t=>{
  stars.position.y=1.518+.086*Math.sin(t*2);stars.rotation.y=.52*Math.sin(t*.83)
 })
 stars.position.set(.203,1.54,.077)
}
function round(k,c,d,part){
 base(k,c,d)
 k.cylinder(wood,0,.898,0,.084,1.48)
 k.ring(gold,0,.794,0,.093,.024,pi/2)
 const roof=clay()
 roof.cylinder(c,0,.228,0,.492,.092)
 roof.ring(gold,0,.253,0,.49,.02,pi/2)
 canopy(roof,c,1.458,.609)
 star(roof.at(0,1.903,0),light,.119)
 const rotor=part(roof.mesh(),t=>rotor.rotation.y=t*.73)
 for(let i=0;i<4;i++){
  const a=i*ring/4
  const ride=clay()
  const p=ride.at(0,0,0,a)
  p.cylinder(gold,0,0,.373,.019,1.09)
  const horse=p.at(0,0,.373,pi/2,0,0,.8)
  horse.ball(cream,0,-.029,0,.11,.114,.199)
  for(const s of [-1,1])for(const b of [-1,1])horse.ball(wood,s*.069,-.129,b*.101,.03,.102,.038,0,-b*.34)
  horse.ball(colors[i],0,.055,-.038,.129,.057,.144)
  toy(horse.at(0,.099,.144,0,0,0,.208),i)
  const seat=ride.mesh()
  rotor.add(seat)
  part(null,t=>seat.position.y=.85+.072*Math.sin(t*2.19+a))
 }
}
function ferris(k,c,d,part){
 base(k,c,d,.48)
 const y=1.205
 for(const z of [-.127,.127]){
  for(const s of [-1,1]){
   k.bar(d,[s*.358,.208,z],[0,y,z],.048)
   k.bar(cream,[s*.344,.246,z+.033],[0,y,z+.031],.016)
  }
  k.cylinder(gold,0,y,z,.089,.229,pi/2)
 }
 const rim=clay()
 for(const z of [-.066,.066]){
  rim.ring(c,0,0,z,.635,.037)
  rim.ring(cream,0,0,z,.546,.019)
  for(let i=0;i<8;i++){
   const p=rim.at(0,0,z,0,0,i*pi/4)
   p.cylinder(d,0,.322,0,.018,.64)
   for(let j=0;j<3;j++){
    const a=j*pi/12
    p.bead(light,.632*Math.sin(a),.632*Math.cos(a),.023,.031)
   }
  }
 }
 star(rim.at(0,0,.284),light,.199)
 const wheel=part(rim.mesh(),t=>wheel.rotation.z=-t*.47)
 wheel.position.y=y
 for(let i=0;i<8;i++){
  const a=i*pi/4
  const box=clay(),hue=[red,aqua,gold,0x9c86ef][i%4]
  box.cylinder(gold,0,0,0,.029,.323,pi/2)
  box.box(hue,0,-.134,.198,.268,.152,.219,.063)
  box.box(cream,0,-.094,.198,.285,.05,.227,.024)
  box.ball(hue,0,.068,.195,.145,.058,.138)
  for(const s of [-1,1])box.bar(wood,[s*.108,-.116,.184],[s*.108,.067,.193],.011)
  toy(box.at(0,-.021,.205,0,0,0,.109),i%6)
  const car=box.mesh()
  car.position.set(Math.sin(a)*.634,Math.cos(a)*.634,0)
  wheel.add(car)
  part(null,t=>car.rotation.z=t*.47)
 }
}
const shapes={whirl,tea,float,books,soda,spring,luna,round,ferris}
function model({id,paint}){
 const root=new T.Group(),k=clay(),motions=[]
 const [,color,dark]=paints[paint]
 function part(obj,tick){
  if(obj)root.add(obj)
  motions.push(tick)
  return obj
 }
 shapes[id](k,color,dark,part)
 const shadow=softShadow(1.64,1.52,.72)
 root.add(k.mesh(),shadow)
 const tick=t=>{for(const update of motions)update(t)}
 tick(0)
 return {root,tick,id,paint,dispose(){
  root.removeFromParent()
  root.traverse(o=>{
   if(o.geometry)o.geometry.dispose()
   if(o.isInstancedMesh){o.dispose();o.material.dispose()}
  })
  // All other clay meshes share a material. The soft shadow also shares its texture.
  shadow.material.dispose()
 }}
}

export function streetLots(street){
 const pads=lots.map(({side,z,index})=>{
  const root=new T.Group()
  const lamps=street.children.filter(o=>o.userData.lampSide===side&&Math.abs(o.position.z-z)<.41)
  root.position.set(bend(z)+side*3.86,.084,z)
  root.userData.corner=index
  return {root,lamps,side}
 })
 const accent=clay()
 for(let i=0;i<8;i++){
  const a=i*pi/4
  const spot=accent.at(0,.012,0,a)
  spot.ball(i%2?cream:gold,0,0,.639,.17,.021,.027)
 }
 const cursor=accent.mesh()
 cursor.add(softShadow(1.41,1.41,.31))
 function sync(items,enabled,index=-1){
  cursor.removeFromParent()
  pads.forEach((p,i)=>{
   const value=enabled?items[i]:null
   if(p.item&&(p.item.id!==value?.id||p.item.paint!==value?.paint)){
    p.item.dispose();p.item=null
   }
   if(value){
    if(!p.item){p.item=model(value);p.root.add(p.item.root)}
    p.item.root.rotation.y=-p.side*1.067+value.turn*pi/4
   }
   const active=value||i===index
   if(active){
    if(!p.root.parent)street.add(p.root)
    for(const lamp of p.lamps)lamp.removeFromParent()
   }else{
    p.root.removeFromParent()
    for(const lamp of p.lamps)if(!lamp.parent)street.add(lamp)
   }
   if(i===index)p.root.add(cursor)
  })
 }
 return {sync,get:i=>pads[i].root.position,tick(t){
  for(const [i,p] of pads.entries())p.item?.tick(t+.32*i)
 }}
}
