import * as T from 'three'
import {clay} from '../town-clay.js'
import {star} from '../fair/models.js'
import {group,grounding,piece,eyes,leaf,flower,halo,pi,tau,signs,ink,brown,gold,light,milk,navy,mint,green,pink,berry,lilac} from './sculpt.js'
import {clamp} from './patterns.mjs'
import {lily,tide,aries} from './elite-models.js'
import {elites} from './trials.mjs'

function sprout(k,add){
 k.ball(0x52ac64,0,.466,0,.47,.45,.437)
 k.ball(0x9ce555,0,.48,.027,.447,.442,.446)
 k.ball(milk,0,.433,.212,.389,.375,.277)
 eyes(k,.147,.49,.457,.64,true)
 k.ball(0x78392f,0,.383,.489,.037,.037,.021)
 for(const s of signs){
  k.ball(0x357d53,.224*s,.135,.03,.156,.12,.187)
  k.ball(green,.399*s,.352,.077,.112,.145,.11,s*.37)
 }
 const top=clay()
 for(const s of signs)leaf(top.at(0,0,0,0,0,s*.84),s>0?0x1d9364:green,.78)
 flower(top.at(.016,.069,.119),milk,.51)
 const sprig=add(top,0,.861,0)
 return t=>{sprig.rotation.z=.19*Math.sin(t*4)}
}
function bee(k,add){
 k.ball(0xe3983f,0,.67,-.17,.361,.31,.375)
 k.ball(0x6d4536,0,.661,-.274,.362,.32,.168)
 k.ball(gold,0,.732,.042,.427,.392,.429)
 for(const s of signs){
  k.bar(brown,[s*.136,.988,.06],[s*.264,1.227,.069],.026)
  k.bead(gold,s*.264,1.23,.069,.063)
  k.bead(0x7d432f,s*.184,.382,.137,.1)
 }
 k.ball(0xffefb6,0,.649,.228,.389,.283,.274)
 eyes(k,.156,.718,.46,.62,true)
 k.ball(pink,0,.606,.495,.058,.031,.042)
 const wings=signs.map(s=>{
  const part=clay()
  part.ball(0xacf5ff,s*.249,.145,-.02,.31,.158,.081,s*.56)
  part.ball(milk,s*.285,.197,.03,.223,.084,.041,s*.49)
  return add(part,s*.24,.78,-.204)
 })
 return t=>wings.forEach((m,i)=>{m.rotation.z=signs[i]*Math.sin(20*t)*.57})
}
function ram(k){
 k.ball(0x9863b4,0,.534,0,.582,.492,.569)
 k.ball(0xf5ac99,0,.423,.263,.508,.368,.357)
 for(const s of signs){
  k.ball(navy,s*.26,.136,.062,.168,.136,.21)
  k.ball(0xdf78af,s*.476,.734,0,.174,.139,.134,s*.61)
  k.ball(0xffc161,s*.344,.807,.19,.188,.236,.137,s*-.27)
  k.bead(milk,s*.39,.979,.17,.105)
 }
 k.ball(navy,0,.745,-.057,.585,.369,.558)
 k.ball(lilac,0,.799,-.056,.575,.346,.548)
 k.box(gold,0,.882,.45,.146,.359,.074,.039)
 star(k.at(0,.86,.503),light,.095)
 eyes(k,.207,.56,.547,.726,true)
 k.ball(0xe47088,0,.394,.609,.215,.14,.092)
 for(const s of signs)k.ball(brown,s*.09,.401,.691,.034,.048,.019)
}
function oak(k,add){
 k.ball(0xb96134,0,1.09,-.063,1.018,.977,.91)
 k.ball(0xe99946,0,1.077,.036,.978,.976,.905)
 k.ball(0xffdc8a,0,.991,.352,.892,.78,.662)
 for(const s of signs){
  k.ball(0x6c3931,s*.47,.273,.148,.359,.25,.418)
  k.ball(0x994322,s*.932,1.175,-.017,.232,.253,.23)
  k.ball(0xe4773e,s*.929,1.192,.119,.167,.162,.161)
  k.ball(milk,.177*s,.856,.896,.204,.176,.139)
 }
 eyes(k,.367,1.148,.955,1.32,true)
 k.ball(ink,0,.933,1.02,.142,.088,.081)
 k.box(milk,0,.717,.971,.175,.167,.076,.034)
 k.ring(0xb8443e,0,.591,.016,.802,.121,pi/2)
 k.ball(berry,0,.564,.788,.36,.152,.128)
 star(k.at(0,.535,.917),light,.164)
 const cap=k.at(0,1.735,0,0,.067,-.097)
 cap.ball(0x6b392b,0,0,-.04,1.101,.571,1.025)
 cap.ball(0xaa562d,0,.096,-.046,1.067,.511,.996)
 for(let j=0;j<16;j++){
  const p=cap.at(0,0,-.037,j*tau/16)
  p.ball(j%2?0x844125:0x99502b,0,.03,.936,.252,.235,.164,.42)
  p.bead(0xffbc60,0,.007,1.104,.052)
  p.ball(0xd77735,0,.326,.708,.118,.212,.087,-.46,-.613)
 }
 cap.ring(0x6b3327,0,-.135,-.035,1.001,.076,pi/2)
 cap.ring(gold,0,-.161,-.035,1.038,.035,pi/2)
 cap.cylinder(0x6f3927,0,.657,0,.119,.393,0,-.17)
 leaf(cap.at(0,.625,0,.15,0,-1.046),green,1.47)
 leaf(cap.at(-.042,.524,.005,0,.08,1.232),mint,1.14)
 flower(cap.at(-.634,.436,.511,-.53,-.293,.24),milk,.984)
 star(cap.at(0,-.08,1.094),gold,.242)
 const arms=signs.map(s=>{
  const hand=clay()
  hand.ball(0xae5026,s*.107,-.258,0,.223,.364,.222,-s*.28)
  hand.cylinder(gold,.17*s,-.342,.014,.307,.183,0,s*.34)
  const glove=hand.at(s*.24,-.601,.18)
  glove.ball(0x78432c,0,0,0,.364,.379,.406)
  for(let i=-1;i<=1;i++)glove.ball(0xa65930,i*.159,-.028,.197,.13,.238,.186)
  glove.ring(gold,0,.16,0,.349,.046,pi/2)
  star(glove.at(0,.02,.379),gold,.154)
  return add(hand,.91*s,1.353,0)
 })
 return (t,load,slam)=>arms.forEach((a,i)=>{
  a.rotation.x=-.72-.11*Math.sin(t*2+i*pi)-load*1.82+slam*.96
  a.rotation.z=signs[i]*(.22+load*.17)
 })
}
function coral(k,add){
 k.ball(berry,0,.955,0,1.12,.814,.917)
 k.ball(0xfa6962,0,1.069,.009,1.119,.817,.941)
 k.ball(0xffb48b,0,.716,.302,.971,.578,.689)
 for(const s of signs){
  for(let j=0;j<3;j++){
   const a=k.at(.953*s,.54,.43-.436*j,s*(.4-.43*j))
   a.ball(0xb9394c,.158*s,-.129,0,.163,.311,.135,.77*s)
   a.ball(0xff7766,.352*s,-.288,0,.144,.257,.131,.13*s)
  }
  k.ball(0xdb4855,s*.532,1.485,.389,.278,.36,.242,-.19*s)
  k.ball(milk,s*.532,1.509,.564,.25,.269,.177)
  k.ball(ink,s*.514,1.488,.716,.117,.167,.075)
  k.bead(0xffffff,s*.514-.034,1.548,.779,.04)
  k.ball(ink,s*.514,1.651,.677,.206,.045,.05,s*.41)
  k.ball(0xef5063,s*.608,1.082,.8,.177,.075,.04)
  k.ball(milk,s*.111,.839,.971,.085,.131,.044)
  k.ball(0xffae77,s*.534,1.676,-.291,.217,.214,.21)
 }
 k.ball(brown,0,.905,.971,.25,.101,.066)
 k.ring(milk,0,1.774,-.13,.392,.078,pi/2)
 const hat=k.at(0,1.961,-.13)
 hat.ball(0xffa0b2,0,0,0,.457,.333,.374)
 for(const s of signs){
  hat.ball(0xffc1a9,.168*s,0,.063,.248,.343,.336,-.206*s)
  leaf(hat.at(s*.052,.206,0,0,.31,s*1.144),green,.86)
 }
 flower(k.at(-.788,1.477,.398,-.728,0,.232),milk,1.11)
 star(k.at(0,1.486,.825),gold,.186)
 const arms=signs.map(s=>{
  const hand=clay()
  hand.ball(berry,.242*s,.008,.15,.354,.196,.273)
  hand.ring(gold,.357*s,.074,.224,.207,.061,0,pi/2)
  const claw=hand.at(.574*s,.248,.384,0,0,s*-.22)
  claw.ball(0xd93951,0,0,0,.512,.459,.388)
  claw.ball(0xff785e,0,.119,.004,.506,.457,.391)
  claw.ball(0xff917c,s*.287,.372,0,.227,.433,.244,-.026*s)
  claw.ball(0xff6a6a,-s*.276,.349,.046,.209,.298,.224,-s*.355)
  claw.ball(milk,s*.247,.695,0,.151,.176,.129,s*.278)
  claw.ball(milk,-s*.19,.567,.03,.122,.123,.099)
  star(claw.at(0,.128,.415),light,.18)
  return add(hand,.87*s,.976,.157)
 })
 return (t,load,slam)=>arms.forEach((a,i)=>{
  a.rotation.z=signs[i]*(.12+load*.76-slam*.64+.16*Math.cos(t*3+i))
  a.rotation.y=-signs[i]*(load*.57-slam*1.18)
 })
}
function luna(k,add){
 k.ball(0x373062,0,1.214,0,1.004,1.13,.86)
 k.ball(0x9590e4,0,1.03,.106,.901,.965,.856)
 k.ball(milk,0,.959,.41,.678,.755,.594)
 for(let row=0;row<3;row++)for(let i=0;i<3;i++)
  k.ball(row%2?0xe89f5b:0xeec091,.31*(i-1),.552+row*.18,.911-.078*Math.abs(i-1),.098,.115,.043)
 for(const s of signs){
  const t=k.at(s*.393,.204,.246)
  for(let i=-1;i<=1;i++)t.ball(gold,i*.152,0,0,.11,.135,.215)
 }
 const h=k.at(0,1.896,0)
 h.ball(0x49427d,0,0,0,1.107,.854,.921)
 for(const s of signs){
  h.ball(0x544b8f,s*.787,.439,.105,.281,.583,.26,-s*.551)
  h.ball(0x9e81ea,s*.807,.475,.229,.185,.462,.165,-s*.548)
  h.ball(milk,s*.432,.008,.548,.56,.552,.37)
  const eye=h.at(s*.456,.05,.86,.363*s)
  eye.cylinder(0xffbb40,0,0,0,.327,.076,pi/2)
  eye.ring(0x965336,0,0,.044,.306,.035)
  eye.ball(ink,0,.005,.033,.22,.257,.097)
  eye.bead(milk,-.076,.091,.117,.058)
  eye.ball(0xf6a167,0,-.357,-.014,.148,.052,.048)
  eye.ball(navy,0,.281,.038,.414,.108,.101,.358*s)
 }
 h.ball(gold,0,-.063,.997,.145,.186,.137)
 h.ball(0xff8c2b,0,-.145,.984,.108,.142,.107)
 star(h.at(0,.504,.811),gold,.187)
 halo(h.at(0,.873,-.046,.02,0,.03,1.37))
 k.ring(gold,0,1.39,.047,.94,.061,pi/2)
 star(k.at(0,1.31,1.014),gold,.247)
 const wings=signs.map(s=>{
  const a=clay()
  for(let j=0;j<5;j++){
   const f=a.at(s*.218,-.15,.018,s*.078*j,0,s*(1.265-.227*j))
   f.ball(j%2?0x7365b6:0x4c4990,0,-.55,.085*j,.204,.812,.149)
   f.ball(lilac,0,-.883,.085*j+.066,.156,.33,.112)
   f.bead(light,0,-1.078,.085*j+.164,.047)
  }
  a.ball(navy,s*.26,-.296,.28,.381,.524,.218,s*.58)
  a.ring(gold,s*.28,-.26,.46,.206,.042)
  star(a.at(s*.28,-.26,.47),light,.143)
  return add(a,.746*s,1.498,0)
 })
 return (t,load,slam)=>wings.forEach((w,i)=>{
  w.rotation.z=signs[i]*(.2*Math.sin(t*4)-.218+load*.99-slam*.82)
  w.rotation.y=signs[i]*(.12+load*.23-slam*.53)
 })
}
function log(k){
 k.cylinder(0x924934,0,.28,0,.223,.56)
 k.cylinder(0x834629,0,.111,0,.43,.213)
 k.ring(gold,0,.195,0,.424,.024,pi/2)
 for(const s of signs){
  const a=k.at(0,.44,0,0,0,s*.95)
  a.cylinder(brown,0,.35,0,.082,.58)
  leaf(a.at(0,.632,0),green,.58)
 }
 k.cylinder(0xbd7340,0,.82,0,.493,.52,pi/2)
 for(const s of signs){
  const f=k.at(0,.82,s*.276,s<0?pi:0)
  f.cylinder(milk,0,0,0,.443,.09,pi/2)
  f.ring(0xda5839,0,0,.054,.348,.049)
  f.cylinder(0xdd503d,0,0,.065,.232,.065,pi/2)
  star(f.at(0,0,.104),light,.172)
 }
 flower(k.at(.175,1.277,.181),milk,.51)
}
const makers={bud:sprout,log,bee,ram,oak,coral,luna,lily,tide,aries}
function model(kind){
 const root=group(),rig=group(root),k=clay(),parts=[]
 const add=(shape,x,y,z)=>{const obj=piece(rig,shape,x,y,z);parts.push(obj);return obj}
 const animate=makers[kind](k,add)
 add(k,0,0,0)
 const elite=elites.some(o=>o.id===kind)
 const boss=elite||['oak','coral','luna'].includes(kind)
 const w=boss?3.79:1.85
 const shade=grounding(root,w,w*.8,.59)
 // One material instance per creature, shared by all of its moving parts.
 const paint=parts[0].material.clone()
 for(const m of parts){m.material=paint;m.castShadow=m.receiveShadow=true}
 const stars=group(root,0,boss?2.748:1.3,0)
 for(let i=0;i<3;i++){
  const a=i*tau/3,f=clay()
  star(f,light,.201)
  piece(stars,f,Math.cos(a)*.93,0,Math.sin(a)*.93)
 }
 const pos=new T.Color()
 let yaw=0,was=false
 function tick(e,t,dt){
  if(!e){root.visible=false;was=false;return}
  root.visible=true
  root.position.set(e.x,0,e.z)
  const face=Math.atan2(e.dx,e.dz)
  if(!was||e.select)yaw=face
  else yaw+=Math.atan2(Math.sin(face-yaw),Math.cos(face-yaw))*(1-Math.exp(-17*dt))
  was=true
  rig.rotation.y=yaw
  const pulse=kind==='log'?0:Math.sin(t*3+e.id),float=kind==='luna'||kind==='bee'||kind==='tide',amplitude=boss?.042:.065
  const prepare=e.wait?clamp(1-e.wait/e.wind,0,1):0,load=e.wait?.17+.83*Math.sqrt(prepare):0
  const slam=e.slide?1:clamp(e.recover*2.13-.32,0,1)
  let h=e.speed?Math.abs(Math.sin(t*8.7+e.id))*amplitude:0
  if(float)h+=.113+.092*pulse
  rig.position.y=h+(e.stageTime?Math.sin(pi*e.stageTime/1.05)*.421:0)
  shade.scale.setScalar(1-h*.46)
  rig.rotation.x=e.stun?.31+Math.sin(t*5)*.056:-load*.094+slam*.193
  rig.rotation.z=e.stun?-.169:e.speed?.064*Math.cos(8.7*t+e.id):e.stageTime?.104*Math.cos(t*18):.018*pulse
  const sx=1+.088*load+(e.flash?.065:0)+(e.stun?.112:0)
  rig.scale.set(sx,(1+.026*pulse)/sx**1.37,sx)
  stars.visible=!!e.stun
  stars.position.y=elite?2.63:kind==='luna'?2.778:kind==='oak'?2.49:2.22
  stars.rotation.y=t*2.7
  for(const item of stars.children)item.rotation.y=-stars.rotation.y
  if(e.flash)pos.setRGB(1,.715,.365).multiplyScalar(e.flash*6)
  else if(e.wait)pos.setRGB(.52,.048,.008).multiplyScalar(load)
  else if(e.stageTime)pos.setRGB(.83,.185,.031).multiplyScalar(e.stageTime)
  else if(e.second)pos.setRGB(.089,.012,.002)
  else pos.setRGB(0,0,0)
  paint.emissive.copy(pos)
  animate?.(t,load,slam,e)
 }
 return {root,tick}
}
// Reuse characters even on repeated trips between the trial and the menu.
export function creatures(scene){
 const cache=new Map()
 function tick(enemies,t,dt){
  const used=new Map()
  for(const e of enemies){
   const kind=e.kind,index=used.get(kind)||0
   if(!cache.has(kind))cache.set(kind,[])
   const pool=cache.get(kind)
   if(!pool[index]){
    pool.push(model(kind))
    scene.add(pool[index].root)
   }
   pool[index].tick(e,t,dt)
   used.set(kind,index+1)
  }
  for(const [kind,pool] of cache)for(let i=used.get(kind)||0;i<pool.length;i++)pool[i].tick(null)
 }
 return tick
}
