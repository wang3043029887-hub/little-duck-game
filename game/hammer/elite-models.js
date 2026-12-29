import * as T from 'three'
import {clay} from '../town-clay.js'
import {star} from '../fair/models.js'
import {gold,light,milk,ink,flower,signs,tau,pi} from './sculpt.js'

const brass=0xd49a50,ivory=0xfff3d4,cedar=0x80613e,jade=0x487b65,meadow=0x81b57a,leaf=0xa6cc88,
 sky=0x84bdc7,foam=0xbce2de,marine=0x39697a,shell=0xf79781,pollen=0xffc867,
 dusk=0x505278,night=0x383750,lilac=0x9383bc,fleece=0xffe9c9,clayBrown=0x935344
const half=pi/2

const form=new T.SphereGeometry(1,32,22)
function oval(k,color,x,y,z,w,h,d){k.add(form,color,x,y,z,w,h,d)}
// Two strips on the same ellipsoid give the scalloped rim an unbroken edge.
function cap(k,color,trim,x,y,z,w,h,d,cut,dip){
 const n=48
 for(const edge of [false,true]){
  const vertices=[],normals=[],indices=[],rows=edge?2:13
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
   const a=i*tau/n,u=j/rows
   const hem=cut-dip*Math.cos(a)+.064*Math.cos(6*a)
   const b=edge?hem+u*.098:hem*u
   const r=edge?1+.018*Math.sin(u*pi):1
   const nx=Math.sin(a)*Math.sin(b),ny=Math.cos(b),nz=Math.cos(a)*Math.sin(b)
   vertices.push(nx*r,ny*r,nz*r);normals.push(nx,ny,nz)
   if(i&&j){
    const p=j*(n+1)+i,q=p-n-1
    indices.push(q-1,p-1,p,q-1,p,q)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setIndex(indices);k.add(g,edge?trim:color,x,y,z,w,h,d);g.dispose()
 }
}
// Continuous, tapered sweeps for curled horns, stems and inlaid patterns.
function sweep(k,color,points,base,tip=base,steps=14,sides=8){
 const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 const tube=new T.TubeGeometry(line,steps,base,sides,false)
 const positions=tube.attributes.position,u=new T.Vector3()
 for(let j=0;j<=steps;j++){
  const point=line.getPointAt(j/steps)
  for(let i=0;i<=sides;i++){
   const n=j*(sides+1)+i
   u.fromBufferAttribute(positions,n).sub(point).multiplyScalar(1+(tip/base-1)*j/steps).add(point)
   positions.setXYZ(n,u.x,u.y,u.z)
  }
 }
 k.add(tube,color,0,0,0)
 tube.dispose()
}
// A folded central vein and a slightly upturned tip, visible on either side.
function blade(k,color,w,h){
 const verts=[],indices=[]
 for(let row=0;row<=10;row++){
  const t=row/10,width=w*(.021+Math.sin(t*pi)**.72)
  for(let j=0;j<5;j++){
   const s=j*.5-1
   verts.push(width*s,t*h,h*(.13*Math.sin(t*pi)-.093*t**3)-Math.abs(s)*width*.226)
   if(row&&j){const a=row*5+j;indices.push(a-6,a-5,a,a-6,a,a-1)}
  }
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 mesh.setIndex(indices);mesh.computeVertexNormals()
 for(const sign of signs)k.add(mesh,color,0,0,0,1,1,1,sign<0?pi:0)
 mesh.dispose()
 sweep(k,leaf,[[0,0,0],[0,h*.29,h*.097],[0,h*.6,h*.105],[0,h*.91,-h*.033]],w*.079,w*.021,8,5)
}
function expression(k,add,dx,y,z,r,style){
 const eyes=clay(),brows=clay()
 for(const s of signs){
  const a=eyes.at(s*dx,0,0,s*.35,0,0,r)
  a.ball(ink,0,0,0,.113,.156,.077)
  a.ball(0x674351,0,-.063,.035,.089,.073,.043)
  a.bead(0xffffff,-.024,.056,.068,.037)
  a.bead(0xffdf9f,.032,-.069,.073,.015)
  const g=brows.at(s*dx,0,0,s*.31,0,s*(style==='queen'?.12:.31),r)
  g.ball(ink,0,0,0,.15,.033,.034)
  const cheek=k.at(s*(dx+.105*r),y-.126*r,z-.078*r,s*.55,0,0,r)
  cheek.ball(0xf69980,0,0,0,.117,.049,.025)
  if(style==='queen'){
   a.ball(ink,.075*s,.098,.012,.036,.085,.03,-s*.87)
   cheek.bead(milk,-s*.03,.004,.027,.014)
  }
 }
 const focus=add(eyes,0,y,z),brow=add(brows,0,y+.179*r,z-.028*r)
 return (t,load,slam,e)=>{
  const blink=Math.max(0,1-Math.abs((t+dx*11)%4.33-2.2)/.091)
  focus.scale.y=e.stun?.104:Math.max(.07,1-.92*blink-.21*load-.08*slam)
  brow.position.y=y+(.183-.057*load+(e.stun?.056:0))*r
  brow.rotation.z=.038*Math.sin(t*2.23)
 }
}
function bell(k){
 k.lathe(ivory,[[0,-.091],[.132,-.121],[.153,-.142],[.117,-.035],[.114,.052],[.068,.12],[0,.142]],0,1,0,0,18)
 for(let i=0;i<6;i++){
  const p=k.at(0,0,0,i*tau/6)
  p.ball(milk,0,-.111,.115,.069,.064,.051,0,-.55)
 }
 k.cylinder(brass,0,-.119,0,.012,.101)
 k.bead(gold,0,-.173,0,.036)
 k.ball(jade,0,.121,0,.072,.052,.069)
}
export function lily(k,add){
 const moss=0x325c50
 // Acorn boots, pleated leaf cape, single-piece seedling helmet.
 for(const s of signs){
  k.ball(moss,s*.349,.216,.123,.291,.218,.36,-s*.093)
  k.ball(jade,s*.351,.269,.167,.258,.181,.33,s*.15)
  k.bead(light,s*.37,.298,.473,.038)
 }
 k.ball(jade,0,.874,-.036,.772,.686,.656)
 for(let j=0;j<11;j++){
  const a=k.at(0,.75,0,j*tau/11)
  a.ball(j%2?0x428465:meadow,0,-.04,.55,.239,.387,.133,.18,-.55)
  a.bead(j%2?gold:light,0,-.302,.775,.034)
 }
 oval(k,0x637e4d,0,1.273,0,.845,.779,.754)
 oval(k,ivory,0,1.207,.224,.759,.674,.606)
 const eyes=expression(k,add,.256,1.226,.794,1.01,'knight')
 k.ball(0x844132,0,1.076,.816,.06,.051,.027)
 k.ball(shell,0,1.055,.838,.042,.019,.012)
 cap(k,meadow,jade,0,1.31,.018,.92,.909,.9,1.454,.339)
 for(const s of signs){
  const lock=k.at(.599*s,1.612,.482,s*.533,0,.54*s)
  lock.ball(jade,0,-.062,0,.198,.309,.145)
  lock.ball(leaf,0,0,.068,.18,.293,.124)
  lock.bead(gold,0,-.185,.163,.044)
 }
 const brooch=k.at(0,1.705,.839,0,.117)
 brooch.ring(brass,0,0,0,.165,.023)
 flower(brooch.at(0,0,.042),ivory,.748)
 const hat=clay()
 for(const s of signs)blade(hat.at(0,0,0,.18*s,-.04,-s*.99),s<0?jade:meadow,.174,.611)
 sweep(hat,moss,[[0,0,0],[.02,.236,0],[.261,.348,0],[.397,.268,.005]],.036,.012)
 bell(hat.at(.417,.191,.017,0,0,.316,.79))
 const leaves=add(hat,0,2.122,-.16)
 k.ring(0xbe573d,0,.751,.045,.661,.074,half)
 k.ball(0xde7854,0,.703,.68,.247,.108,.118)
 star(k.at(0,.693,.798),light,.103)
 // The little shield is hinged on the forearm.
 const shield=clay()
 shield.ball(moss,0,0,0,.266,.241,.255)
 const seal=shield.at(0,.071,.176,-.34,.029,.09)
 seal.cylinder(brass,0,0,0,.417,.168,half)
 seal.cylinder(jade,0,0,.086,.36,.062,half)
 seal.ring(light,0,0,.081,.385,.029)
 seal.ring(leaf,0,0,.116,.281,.012)
 for(let i=0;i<8;i++){
  const a=i*tau/8
  seal.bead(ivory,.323*Math.cos(a),.323*Math.sin(a),.118,.024)
 }
 star(seal.at(0,0,.154),gold,.212)
 const guard=add(shield,-.754,.755,.327)
 const weapon=clay()
 weapon.ball(moss,0,0,0,.177,.234,.185)
 const wand=weapon.at(.069,0,.062,0,0,-.092)
 wand.cylinder(cedar,0,.259,0,.046,1.752)
 wand.bead(brass,0,-.635,0,.077)
 for(const y of [-.166,.157,.873,1.091])wand.cylinder(gold,0,y,0,.067,.059)
 sweep(wand,jade,[[0,1.084,0],[.018,1.277,0],[.203,1.418,0],[.365,1.283,0]],.045,.017)
 blade(wand.at(.036,1.183,0,0,0,.85),jade,.12,.401)
 bell(wand.at(.372,1.059,.062,0,.19,.14,1.44))
 bell(wand.at(.173,.926,.139,0,.18,-.085,.91))
 const arm=add(weapon,.823,.795,.179)
 return (t,load,slam,e)=>{
  eyes(t,load,slam,e)
  leaves.rotation.z=.162*Math.sin(t*3.91)+.182*slam
  guard.rotation.x=-.14*load+.242*slam
  guard.position.y=.755+.163*load+.037*Math.sin(t*2)
  arm.rotation.z=-.084-.051*Math.cos(t*3.3)-.294*load
  arm.rotation.x=.11-.631*load+.863*slam
 }
}

function fin(k,size,under){
 const a=k.at(0,0,0,0,0,0,size)
 a.ball(marine,0,.593,-.074,.319,.747,.072)
 a.ball(under?0x92a6c9:sky,0,.609,-.036,.302,.707,.089)
 a.ball(under?0xb7c7dd:foam,0,.683,.042,.242,.597,.053)
 sweep(a,milk,[[0,0,.001],[-.083,.438,.077],[.024,1.003,.093],[.005,1.215,.055]],.016,.007,11,5)
 for(const s of signs){
  sweep(a,0x7fb9be,[[-.021,.451,.094],[s*.124,.616,.092],[s*.223,.796,.054]],.011,.005,6,5)
  a.bead(milk,.136*s,.86,.082,.038)
 }
 a.ball(milk,.058,1.058,.085,.052,.118,.019,.302)
}
export function tide(k,add){
 // A pearl-diving queen with an abdomen of overlapping honey bands.
 k.ball(marine,0,.709,-.121,.669,.602,.614)
 for(const s of signs)k.ball(marine,.252*s,.217,.051,.148,.216,.195,s*.48)
 k.ball(pollen,0,.64,-.009,.657,.412,.613)
 k.ball(marine,0,.818,.012,.714,.33,.684)
 oval(k,0xffeab5,0,1.232,.129,.811,.694,.718)
 cap(k,0xffc469,0xf1a04c,0,1.232,.129,.854,.799,.742,1.476,.406)
 const eyes=expression(k,add,.258,1.26,.807,.98,'queen')
 sweep(k,clayBrown,[[-.091,1.097,.83],[-.068,1.051,.842],[0,1.069,.848],[.057,1.046,.843],[.097,1.101,.826]],.017,.018,12,6)
 for(const s of signs){
  const stalk=k.at(0,1.657,0)
  sweep(stalk,marine,[[s*.298,.117,.05],[s*.476,.473,.064],[s*.76,.562,.047],[s*.829,.497,.047]],.036,.017)
  stalk.bead(brass,.805*s,.517,.047,.081)
  stalk.ball(foam,s*.855,.486,.05,.103,.131,.102,s*.491)
  stalk.bead(0xfffaf4,.845*s,.531,.137,.031)
  k.ball(0xe99453,.684*s,1.45,.26,.187,.239,.182,s*.341)
  k.ball(marine,.736*s,1.381,.301,.164,.191,.134,s*.514)
  k.bead(milk,.804*s,1.298,.394,.078)
  k.ring(brass,.8*s,1.178,.384,.082,.021,.11,s*.39)
  k.ball(0x70b6bd,.803*s,1.092,.39,.065,.103,.061)
 }
 const fan=k.at(0,1.826,.579,0,-.27)
 for(let j=-3;j<=3;j++){
  const ray=fan.at(0,0,0,0,0,j*.332)
  const length=.528-.026*Math.abs(j)
  ray.ball(brass,0,length*.54,-.012,.131,length*.532,.085)
  ray.ball(j%2?0xee8773:0xf7a08c,0,length*.574,.027,.116,length*.493,.082)
  ray.ball(0xffd4ac,0,length*.657,.103,.027,length*.313,.016)
 }
 fan.ring(gold,0,.102,.101,.153,.026)
 fan.ball(ivory,0,.114,.137,.134,.133,.095)
 fan.bead(0xffffff,-.046,.159,.22,.034)
 k.ring(marine,0,.846,.022,.62,.107,half)
 for(const s of signs){
  k.ball(sky,s*.303,.786,.646,.308,.134,.09,s*.223)
  k.ball(foam,s*.446,.748,.693,.071,.034,.03,s*.25)
 }
 const medal=k.at(0,.716,.716)
 medal.ball(brass,0,0,0,.164,.181,.064)
 medal.ball(shell,0,0,.059,.12,.15,.061)
 medal.bead(0xffd7c6,-.029,.044,.099,.036)
 const wings=signs.map(s=>{
  const a=clay()
  fin(a.at(s*.051,.095,-.033,0,-.18,-s*.914),1.09,false)
  fin(a.at(s*.146,-.059,.004,0,.071,-s*1.81),.849,true)
  a.ball(brass,0,.017,0,.1,.129,.117)
  return add(a,s*.571,1.186,-.341)
 })
 const arms=signs.map(s=>{
  const a=clay()
  a.ball(marine,s*.083,0,.007,.193,.251,.228,s*.377)
  a.ring(brass,s*.09,-.03,.023,.194,.042,half,.12,s*.616)
  a.ball(pollen,s*.156,-.137,.074,.158,.136,.164)
  if(s===1){
   const baton=a.at(.23,-.1,.105,0,0,-.224)
   baton.cylinder(marine,0,.114,0,.043,1.039)
   baton.bead(brass,0,-.406,0,.065)
   baton.ring(gold,0,.844,0,.245,.036)
   baton.ball(foam,0,.843,0,.13,.168,.109)
   baton.bead(0xffffff,-.04,.873,.096,.036)
   for(const sign of signs)baton.ball(shell,sign*.105,.561,0,.046,.146,.069,-sign*.871)
   star(baton.at(0,1.098,0),light,.093)
  }
  return add(a,s*.694,.903,.261)
 })
 return (t,load,slam,e)=>{
  eyes(t,load,slam,e)
  for(let j=0;j<2;j++){
   const s=signs[j]
   wings[j].rotation.y=s*(.273+.319*Math.sin(t*14))
   wings[j].rotation.z=s*(.149*Math.sin(t*9.6)+load*.322)
   arms[j].rotation.z=s*(.256*load-.133+.082*Math.sin(t*2.3+j))
   arms[j].rotation.x=-.17-load*.512+slam*.72
  }
 }
}

function horn(k,s){
 const coil=t=>{
  const a=t*1.46*pi-.52,r=.525-.311*t
  return [s*(.938+r*Math.sin(a)),1.598+r*Math.cos(a),.022+.587*t]
 }
 const pts=Array.from({length:16},(_,i)=>coil(i/15))
 sweep(k,0xb4794c,[[s*.354,1.787,-.041],[s*.491,1.953,-.017],pts[0],pts[1]],.232,.212,12,14)
 k.ball(0xe49a4e,s*.597,2.004,.018,.224,.246,.244,s*.26)
 k.ball(0xf4c988,s*.563,2.037,.008,.089,.236,.248,s*.386)
 sweep(k,0xba8259,pts,.215,.058,36,14)
 for(let i=0;i<6;i++){
  const t=i*.166+.071
  const strand=Array.from({length:5},(_,j)=>coil(t+j*.028))
  sweep(k,i<4?0xf6b954:0xffdd93,strand,.223-.156*t,.205-.156*t,6,12)
 }
 const tip=coil(1)
 k.bead(gold,...tip,.071)
}
export function aries(k,add){
 for(const s of signs){
  k.ball(night,s*.379,.219,.129,.266,.217,.338)
  k.ring(brass,s*.379,.281,.128,.223,.04,half)
  k.ball(dusk,s*.407,.298,.102,.299,.211,.306,-s*.19)
 }
 k.ball(night,0,.982,-.068,.93,.875,.807)
 k.ball(dusk,0,1.147,.026,.884,.864,.827)
 for(let j=0;j<13;j++){
  const band=k.at(0,0,0,j*tau/13)
  band.ball(j%2?lilac:dusk,0,.702,.681,.252,.427,.143,.146,-.317)
  band.bead(brass,0,.406,.873,.045)
 }
 oval(k,fleece,0,1.322,.077,.982,.955,.843)
 oval(k,0xf2bb95,0,1.223,.531,.748,.615,.521)
 for(const s of signs){
  k.ball(fleece,.894*s,1.172,.126,.377,.149,.191,-s*.396)
  k.ball(0xef998a,.942*s,1.148,.223,.292,.099,.119,-s*.396)
  for(let j=0;j<3;j++)k.ball(j%2?ivory:0xffe5c0,s*(.703+j*.031),1.023+j*.258,.427,.204,.221,.206)
  horn(k,s)
 }
 for(let j=-2;j<=2;j++){
  oval(k,ivory,.256*j,1.929-.063*Math.abs(j),.538-.026*Math.abs(j),.293,.296,.288)
  oval(k,fleece,.256*j,1.811-.064*Math.abs(j),.752-.036*Math.abs(j),.185,.173,.154)
 }
 k.ball(milk,0,1.976,.606,.284,.263,.249)
 k.ball(lilac,0,1.79,.799,.179,.187,.129)
 star(k.at(0,1.803,.928),light,.115)
 const eyes=expression(k,add,.299,1.38,1.0,1.144,'ram')
 k.ball(0xffdead,0,1.115,.955,.331,.234,.16)
 k.ball(0x8c5152,0,1.19,1.116,.107,.068,.045)
 for(const s of signs){
  sweep(k,clayBrown,[[0,1.154,1.106],[0,1.102,1.121],[s*.087,1.074,1.113],[s*.137,1.101,1.091]],.014,.014,8,5)
 }
 k.ring(night,0,.808,.056,.788,.11,half)
 k.ring(gold,0,.75,.05,.829,.039,half)
 const seal=k.at(0,.682,.907)
 seal.ball(night,0,0,0,.225,.226,.072)
 seal.ring(brass,0,0,.03,.193,.023)
 star(seal.at(0,0,.08),light,.16)
 const arms=signs.map(s=>{
  const shoulder=clay()
  shoulder.ball(dusk,.144*s,0,.016,.297,.316,.268,s*.37)
  shoulder.ball(lilac,.121*s,.058,.04,.284,.262,.271,s*.317)
  shoulder.ring(brass,.167*s,-.044,.146,.231,.043,half,0,s*.58)
  shoulder.ball(night,.221*s,-.193,.19,.213,.242,.208,s*.461)
  star(shoulder.at(.131*s,.065,.312,.182*s),gold,.121)
  return add(shoulder,.749*s,.873,.357)
 })
 // A wearable brass armillary. Both planets stay fixed to the orbit as it spins.
 const wheel=clay()
 wheel.ring(brass,0,0,0,1.447,.021)
 wheel.ring(light,0,0,0,1.386,.012)
 for(let j=0;j<12;j++){
  const a=wheel.at(0,0,0,0,0,j*tau/12)
  if(j%4===0)star(a.at(0,1.438,0),light,.133)
  else if(j%6===1){
   a.ball(lilac,0,1.447,0,.146)
   a.ring(gold,0,1.447,0,.203,.024,1.201,.06,.372)
  }else a.bead(milk,0,1.447,0,.041)
 }
 const orbit=add(wheel,0,1.397,-.533)
 orbit.rotation.order='YXZ'
 orbit.rotation.x=-.686
 return (t,load,slam,e)=>{
  eyes(t,load,slam,e)
  orbit.rotation.z=.194*t+.364*load
  orbit.rotation.x=-.667-.329*load-.046*Math.sin(t*1.73)
  for(let j=0;j<2;j++){
   arms[j].rotation.z=signs[j]*(.255+.74*load-.313*slam+.062*Math.sin(t*3.26+j))
   arms[j].rotation.x=-.147-.529*load+.48*slam
  }
 }
}
