import * as T from 'three'
import {airship} from '../duck-balloon.js'
import {clay} from '../town-clay.js'
import {setAt,shade} from './land.js'
import {airfield,henhouse,flight} from './rules.mjs'

const {PI,cos,sin}=Math
const teal=0x219e9c,dark=0x6e402d,honey=0xf4b942,cream=0xffedbd,red=0xf35942
const finish=k=>{
 const mesh=k.mesh()
 mesh.castShadow=true
 mesh.receiveShadow=true
 return mesh
}
function dock(){
 const k=clay()
 k.cylinder(0x8f4f33,0,.096,0,1.13,.18)
 for(let i=-4;i<=4;i++){
  const x=i*.24
  k.box(i%2?0xd9934e:0xeab16b,x,.196,0,.237,.116,2*Math.sqrt(1.1**2-x*x),.035)
 }
 k.ring(0xffdf80,0,.27,0,.78,.042,PI/2)
 for(const i of [-1,1])for(const j of [-1,1]){
  const p=k.at(i*.89,0,j*.6)
  p.cylinder(0x915132,0,.28,0,.112,.54)
  p.cylinder(cream,0,.54,0,.12,.072)
  p.ring(teal,0,.4,0,.111,.034,PI/2)
 }
 // A striped windsock still marks the dock during a flight.
 const pole=k.at(-.81,0,-.74)
 pole.cylinder(dark,0,.98,0,.048,1.96)
 pole.ball(honey,0,2,0,.114)
 pole.bar(cream,[0,1.87,0],[-.29,1.93,0],.023)
 for(let j=0;j<5;j++)pole.bar(j%2?cream:red,[-.21-j*.145,1.86-.04*j,0],[-.36-j*.145,1.82-.04*j,0],.159-j*.024)
 return finish(k)
}
// Keep the working parts separate (heads, feed and eggs), bake all the
// woodwork, tile overlaps and straw into the one existing house draw call.
const grainGeo=new T.SphereGeometry(1,6,4),detail=new T.SphereGeometry(1,9,6)
const board=new T.BoxGeometry(),binding=new T.TorusGeometry(1,.094,6,26),contact=new T.CircleGeometry(1,18)
const fir=0x306b66,ochre=0xb37444,butter=0xffe6ac
function cutout(shape,depth,bevel){
 const g=new T.ExtrudeGeometry(shape,{depth,curveSegments:5,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1})
 g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
 return g
}
function arch(r){
 const s=new T.Shape()
 s.moveTo(-r,.048);s.lineTo(-r,.529);s.absarc(0,.529,r,PI,0,true);s.lineTo(r,.048)
 return cutout(s,.042,.012)
}
function cottage(k){
 const house=k.at(.462,.125,-.302)
 const wall=new T.Shape()
 wall.moveTo(-.645,0);wall.lineTo(-.645,1.017);wall.lineTo(0,1.375)
 wall.lineTo(.645,1.017);wall.lineTo(.645,0)
 house.add(cutout(wall,.885,.016),0xb14f39,0,0,-.443)
 // Shingles have round tails and overlap like fish scales. The ridge caps
 // and the cream verge sit on the same rotated basis as each roof plane.
 const tile=new T.Shape()
 tile.moveTo(0,-.096);tile.lineTo(.236,-.096)
 tile.absarc(.236,0,.096,-PI/2,PI/2,false);tile.lineTo(0,.096)
 const shingle=cutout(tile,.029,.009).rotateX(-PI/2).rotateZ(.098)
 const siding=Array.from({length:7},(_,j)=>{
  const plank=board.clone(),p=plank.attributes.position
  for(let i=0;i<p.count;i++)if(p.getY(i)>0){
   p.setY(i,.856-Math.abs((j-3)*.177+p.getX(i)*.169)*.546)
  }
  return plank
 })
 for(const d of [-1,1]){
  const roof=house.at(0,1.418,0,d>0?0:PI,0,-.5)
  roof.box(fir,.48,0,0,1,.104,1.337,.042)
  for(const side of [-1,1]){
   roof.box(butter,.477,-.018,side*.654,.997,.091,.077,.027)
   roof.add(detail,ochre,.893,-.024,side*.699,.022,.022,.013)
  }
  for(let row=0;row<3;row++)for(let j=0;j<6;j++){
   const blue=[0x629f94,0x529488,0x509489,0x6eab9b][(row*3+j)%4]
   roof.add(shingle,blue,.021+row*.306,.048,(j-2.5)*.215)
  }
  const front=house.at(0,0,0,d>0?0:PI)
  for(let j=-3;j<=3;j++)front.add(siding[j+3],j%2?0xda7050:0xd2654b,j*.177,.5,.467,.169,1,.044)
  front.box(butter,0,.063,.486,1.284,.128,.088,.025)
  for(const i of [-1,1])front.box(butter,i*.61,.533,.487,.092,1.074,.084,.027)
  const side=house.at(.652*d,0,0,d*PI/2)
  for(let j=-2;j<=2;j++)side.add(board,j%2?0xc36147:0xd36c4f,j*.174,.496,0,.167,.971,.04)
  side.add(board,butter,0,.086,.005,.97,.13,.064)
  const window=side.at(0,.594,.034)
  window.cylinder(dark,0,0,0,.239,.059,PI/2)
  window.cylinder(0x5b9d9e,0,0,.032,.19,.016,PI/2)
  window.add(binding,butter,0,0,.037,.206,.206,.206)
  for(let j=0;j<2;j++)window.add(board,butter,0,0,.051,.399,.035,.027,0,0,j*PI/2)
  window.add(board,dark,0,-.236,.013,.55,.049,.097)
 }
 house.bar(fir,[0,1.514,-.675],[0,1.514,.675],.109)
 for(const d of [-1,1]){
  house.cylinder(ochre,0,1.514,d*.645,.114,.045,PI/2)
  house.add(detail,0xf2b557,0,1.514,d*.673,.078,.078,.037)
 }
 house.add(arch(.287),butter,0,0,.494)
 house.add(arch(.215),0x552f25,0,0,.518)
 house.add(arch(.177),0x41272a,0,0,.525)
 house.box(dark,0,.051,.623,.559,.113,.249,.034)
 house.box(0xeab575,0,.12,.627,.572,.055,.265,.029)
 for(const i of [-1,1]){
  house.add(detail,ochre,i*.259,.218,.552,.017,.017,.009)
  house.add(detail,ochre,i*.259,.512,.552,.017,.017,.009)
 }
 const round=house.at(0,1.073,.515)
 round.cylinder(ochre,0,0,0,.177,.069,PI/2)
 round.cylinder(fir,0,0,.041,.127,.037,PI/2)
 round.add(binding,cream,0,0,.052,.155,.155,.155)
 // A tiny chick relief instead of the old plus sign over the door.
 round.add(detail,0xffc15e,0,-.018,.065,.093,.077,.035)
 round.add(detail,red,0,.061,.063,.025,.037,.021)
 for(const d of [-1,1])round.add(grainGeo,0x442434,.044*d,0,.095,.009,.012,.008)
 round.add(grainGeo,0xec742f,0,-.025,.101,.03,.017,.019)
}
function hutch(){
 const k=clay()
 k.box(0x985839,0,.039,0,2.658,.094,1.738,.045)
 k.box(0xe1bb79,0,.09,0,2.594,.067,1.679,.033)
 cottage(k)
 for(let j=-2;j<=2;j++){
  const post=k.at(-1.266,.112,.318*j)
  post.box(cream,0,.2,0,.084,.427,.118,.026)
  post.add(detail,cream,0,.412,0,.043,.064,.061)
  post.add(detail,ochre,-.045,.251,0,.012,.014,.014)
 }
 k.box(ochre,-1.296,.36,0,.07,.095,1.526,.026)
 const feeder=k.at(-.724,.128,-.447)
 feeder.box(0x965034,0,.073,0,.979,.149,.472,.034)
 feeder.add(board,0x633722,0,.144,0,.896,.023,.406)
 for(const i of [-1,1]){
  feeder.box(0xcb854b,i*.463,.157,0,.069,.146,.468,.024)
  feeder.box(0xe5a761,0,.14,i*.21,.888,.103,.061,.018)
  feeder.add(detail,0x97522d,i*.377,.143,.237,.019,.019,.012)
 }
 // A deep woven cup gives both uncollected eggs a visible support.
 const nest=k.at(.981,.115,.479)
 nest.lathe(0xb46b37,[[0,0],[.244,0],[.296,.094],[.306,.162],[.245,.17],[.216,.09],[0,.085]],0,1,0,0,24)
 nest.add(binding,0xe2a350,0,.165,0,.288,.288,.288,0,PI/2)
 nest.add(binding,0xdb9149,0,.075,0,.272,.272,.272,0,PI/2)
 nest.add(detail,0xba7533,0,.093,0,.248,.048,.248)
 for(let j=0;j<14;j++){
  const w=nest.at(0,0,0,j*PI/7)
  w.add(detail,j%2?0xeec06e:0xfbd17b,0,.181,.27,.097,.029,.041,.42,.11,.24)
  w.add(grainGeo,0xedad51,0,.129,.188,.079,.024,.022,.52,0,.09)
 }
 for(let i=0;i<17;i++)k.add(grainGeo,i%2?0xc99552:0xffdf91,-1.16+i*.097,.126,.752-.069*sin(i*7),.043,.006,.013,i*.8)
 return finish(k)
}
function hen(golden=false){
 const k=clay(),base=golden?0xffcb86:0xfff1d7,wing=golden?0xd88246:0xf7c679
 k.ball(base,0,.304,0,.224,.221,.268)
 for(const i of [-1,0,1])k.add(detail,i===0?wing:base,i*.073,.433,-.228,.072,.159,.067,0,-.568,-i*.39)
 for(const i of [-1,1]){
  const w=k.at(i*.181,.316,-.029,i*.19)
  w.add(detail,wing,0,0,0,.076,.14,.171,0,-.26)
  for(let j=0;j<3;j++)w.add(detail,golden?0xe99b52:0xffda92,i*.039,-.063+j*.039,-.004-j*.052,.03,.052,.085,0,-.35)
  const foot=k.at(i*.085,0,.026)
  foot.add(contact,0xc79f61,0,.005,.031,.081,.096,1,0,-PI/2)
  foot.cylinder(0xd57832,0,.105,0,.034,.126)
  for(const j of [-1,0,1])foot.add(detail,0xf39836,j*.037,.041,.033,.032,.04,.086,i*.073+j*.39)
 }
 const body=finish(k),head=clay()
 head.ball(golden?0xffdea5:0xfff6e9,0,0,0,.208,.198,.201)
 for(let j=-1;j<=1;j++)head.add(detail,j?0xd94c39:0xe55945,0,j?.175:.196,j*.072,.053,j?.075:.098,.055,0,j*.29)
 head.add(detail,0xda4d40,0,-.116,.159,.048,.07,.048)
 head.add(detail,0xd87a29,0,-.058,.202,.064,.031,.074)
 head.add(detail,0xffab32,0,-.034,.212,.079,.038,.082)
 for(const i of [-1,1]){
  const eye=head.at(i*.111,.019,.165,i*.572)
  eye.add(detail,0x3b2730,0,0,0,.027,.037,.022)
  eye.add(grainGeo,0xfff6d7,-.007,.012,.019,.008,.009,.006)
  eye.add(detail,0xf2937b,i*.024,-.058,-.01,.032,.017,.015)
 }
 const face=setAt(body,finish(head),0,.154,.508)
 return {body,face}
}
export function createHarbor(parent){
 const air=setAt(parent,dock(),...airfield,0,.49)
 const {group,packages}=airship()
 air.add(group)
 shade(parent,...airfield,3.1,2.45)
 const coop=setAt(parent,hutch(),...henhouse,0,.21)
 shade(parent,...henhouse,3.7,2.21)
 const hens=[hen(),hen(true)]
 for(const h of hens){h.body.scale.setScalar(.921);coop.add(h.body)}
 const shell=clay(),grain=clay()
 for(const i of [-1,1]){
  shell.add(detail,0x935132,.981+i*.112,.235,.479+i*.044,.107,.032,.119)
  const egg=shell.at(.981+i*.119,.381,.479+i*.044,0,0,-i*.179)
  egg.lathe(i>0?0xfff0cb:0xfffbdf,[[0,-.168],[.073,-.144],[.114,-.078],[.119,-.014],[.101,.07],[.066,.133],[.037,.152],[0,.161]],0,1,0,0,16)
 }
 const wheat=[0xf0af48,0xfdd679,0xfbe598]
 for(let row=0;row<4;row++)for(let j=0;j<12;j++){
  const x=-.724+(j-5.5)*.071+.009*sin(j*row)
  grain.add(grainGeo,wheat[(row+j)%3],x,.309+.009*cos(j*3+row),-.447+(row-1.5)*.081,.033,.026,.055,j*.69+row)
 }
 const eggs=finish(shell),feed=finish(grain)
 coop.add(eggs,feed)
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 function animate(s,clock,now){
  const t=still.matches?0:clock,ready=s.air.ready,wait=(ready-now)*.001
  const travel=wait<=0?0:still.matches?1:Math.min(1,wait/2.7,Math.max(0,(flight(s).seconds-wait)/2.7))
  const lift=travel*travel
  group.visible=travel<1
  group.position.set(-lift*7,.473+.093*sin(t*1.776)+lift*14,-lift*9)
  group.rotation.set(.018*sin(t*1.34),.16*sin(t*.74),-.04*sin(t*1.62)+lift*.17)
  packages.forEach((p,i)=>{p.visible=i<s.air.packed.length})
  eggs.visible=!!s.coopReady&&s.coopReady<=now
  feed.visible=s.coopReady>now
  for(const [i,h] of hens.entries()){
   const eating=feed.visible,a=t*1.5+i*3.1+(eating?.43:0)
   const peck=Math.max(0,sin(a*3.3))**3
   // The trough has room for two lanes. During pecks the head reaches
   // forward independently, keeping both feet on the floor and out of the wall.
   h.body.position.set(eating?-.964+i*.493:-.92+i*.666+.031*cos(a*.93),
    .123+.005*Math.abs(sin(3*a)),eating?.064+.011*sin(a):.355+.053*sin(a*.74))
   h.body.rotation.y=eating?PI-.114+i*.23+.065*cos(a):.136-i*.247+.19*cos(a)
   h.body.rotation.x=peck*.063
   h.face.rotation.x=.085+peck*.766
   h.face.position.y=.508-peck*(eating?.057:.203)
   h.face.position.z=.154+peck*(eating?.126:.139)
  }
 }
 return {air,coop,animate}
}
