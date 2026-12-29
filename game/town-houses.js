import * as T from 'three'
import {clay,bloom,sprig,softShadow} from './town-clay.js'
import {places} from './town-life.mjs'
import {townModel} from './town-models.js'
import {bend} from './gate-path.mjs'

const cream=0xffecc3,wood=0xa85e32,gold=0xfab54a,teal=0x316e64,red=0xd75042
const pale=0xffda9c,brass=0x9b5a28,sage=0x679052,glass=0xffba4d
const pi=Math.PI,half=pi/2,sides=[-1,1]
function around(k,r,y,a){
  return k.at(Math.sin(a)*r,y,Math.cos(a)*r,a)
}

function mail(k){
  k.box(0xbd6b32,0,0,0,1.46,.91,.2,.095)
  k.box(cream,0,0,.077,1.39,.83,.17,.08)
  for(const s of sides){
    k.bar(0xdfaa6e,[s*.64,.34,.161],[0,-.088,.17],.022)
    k.ball(red,s*.071,-.015,.18,.105,.17,.058,-s*.63)
  }
}
function light(k){
  k.ball(0xffde74,0,0,0,.26,.31,.26)
  for(let i=0;i<6;i++){
    const arm=around(k,.19,0,i*pi/3)
    arm.bar(0x7d4227,[0,-.23,-.035],[0,0,.07],.021)
    arm.bar(0x7d4227,[0,0,.07],[0,.22,.02],.021)
  }
  k.cylinder(brass,0,-.241,0,.194,.069)
  k.ring(gold,0,.216,0,.29,.021,half)
  k.lathe(teal,[[0,.197],[.322,.197],[.353,.23],[.32,.26],[.226,.297],[.11,.44],[0,.47]])
  k.bead(gold,0,.478,0,.078)
}
function windowRound(k,trim,r){
  k.cylinder(0x713e26,0,0,0,r+.07,.14,half)
  k.cylinder(glass,0,0,.074,r,.054,half)
  k.ring(trim,0,0,.111,r,.056)
  k.ring(gold,0,0,.102,r-.071,.013)
  k.box(trim,0,0,.12,r*2,.052,.042)
  k.box(trim,0,0,.12,.052,r*2,.042)
}
function arched(k,y,r,frame,inside){
  k.box(frame,0,y*.5,0,r*2+.16,y+.01,.24)
  k.cylinder(frame,0,y,0,r+.08,.24,half)
  k.box(inside,0,y*.5,.114,r*2-.076,y+.018,.054)
  k.cylinder(inside,0,y,.116,r-.036,.055,half)
  for(const side of sides)k.box(frame,side*r,y*.5,.086,.126,y+.01,.16,.035)
}
function beams(k,color){
  for(const s of sides){
    k.box(color,s*.715,.82,2.43,.15,1.72,.22)
    k.box(color,s*.733,.995,2.442,.219,.17,.256)
  }
}
function roof(k,id,roofColor){
  const garden=id==='florist'
  if(garden){
    k.lathe(roofColor,[[0,2.42],[2.81,2.42],[2.96,2.51],[2.95,2.65],[2.55,3.28],
      [1.9,3.93],[1.11,4.32],[.42,4.49],[0,4.52]])
    for(let i=0;i<12;i++){
      const tile=around(k,0,0,i*pi/6)
      tile.ball(0x75a46a,0,3.41,1.75,.122,.125,1.52,0,.697)
      tile.ball(roofColor,0,2.53,2.65,.732,.182,.396)
    }
  }else{
    const post=id==='post'
    for(let i=0;i<4;i++){
      const r=2.98-i*.64,y=2.39+i*(post?.4:.49)
      const c=[roofColor,new T.Color(roofColor).multiplyScalar(1.09),roofColor,roofColor][i]
      k.lathe(c,[[0,y-.05],[r-.15,y-.05],[r-.035,y+.005],[r,y+.085],
        [r-.045,y+.145],[r-.24,y+.218],[r-.68,y+.55],[r-.82,y+.58],[0,y+.58]])
      const count=26-i*5
      for(let j=0;j<count;j++){
        const tile=around(k,r-.082,y+.081,(j+i*.5)*pi*2/count)
        tile.ball(c,0,0,0,r*pi/count*1.01,.102,.149)
        tile.bar(new T.Color(c).multiplyScalar(.79),[0,.04,0],[0,.37,-.59],.021)
      }
    }
  }
  if(id==='post'){
    k.cylinder(0xffdaa0,0,4.18,0,.85,1.41)
    k.lathe(teal,[[0,4.8],[.87,4.8],[1.02,4.86],[.99,4.95],[.47,5.28],[.18,5.62],[0,5.68]])
    k.bead(gold,0,5.69,0,.151)
    for(let a=0;a<4;a++){
      const face=around(k,.835,4.234,a*half)
      face.cylinder(cream,0,0,0,.451,.126,half)
      face.ring(brass,0,0,.072,.46,.047)
      for(let i=0;i<12;i++)face.bead(wood,.36*Math.cos(i*pi/6),.36*Math.sin(i*pi/6),.08,.025)
      face.bar(0x55302a,[0,0,.09],[-.197,.152,.09],.031)
      face.bar(0x55302a,[0,0,.103],[.248,.182,.103],.028)
      face.bead(gold,0,0,.12,.057)
    }
  }else{
    k.ball(gold,0,4.48,0,.305,.196,.305)
    k.bead(gold,0,4.704,0,.158)
    if(!garden){
      k.cylinder(pale,1.56,3.42,-.3,.35,1.57)
      k.cylinder(0xca7350,1.56,4.18,-.3,.404,.185)
      k.cylinder(0x784431,1.56,4.278,-.3,.29,.035)
    }
  }
}
function shopSign(k,id){
  if(id==='bakery'){
    const sign=k.at(0,3.115,2.47,0,-.32)
    sign.ball(brass,0,0,0,.93,.665,.18)
    sign.ball(cream,0,.003,.068,.89,.62,.18)
    for(const y of [-.21,-.023])sign.box(0xf39746,0,y,.27,1.03,.17,.174,.071)
    for(const y of [-.12,.073])sign.box(0xfff8df,0,y,.294,1.08,.089,.21,.042)
    sign.ball(0xec4233,0,.243,.297,.173,.21,.158,-.46)
    sign.ball(sage,.106,.43,.32,.171,.058,.097,-.39)
    for(const s of sides)sign.bead(gold,s*.738,.01,.17,.046)
    for(let i=-5;i<=5;i++){
      const piece=around(k,2.58,2.28,i*.165)
      const c=i%2?cream:0xe66065
      piece.box(c,0,-.011,0,.47,.214,.87,.098,0,.53)
      piece.ball(c,0,-.24,.36,.243,.176,.085)
    }
  }else if(id==='florist'){
    const sign=k.at(0,2.96,2.885,0,-.22)
    for(const s of sides)sign.ball(sage,.635*s,-.074,0,.437,.2,.155,s*.4)
    bloom(sign,0,.599)
  }else if(id==='post'){
    mail(k.at(0,2.695,2.955,0,-.13))
  }else{
    k.ball(cream,0,3.022,2.25,.66,.676,.46)
    windowRound(k.at(0,3.01,2.646),wood,.427)
    k.ball(teal,0,3.56,2.384,.759,.21,.601,0,.418)
    k.ring(gold,0,.866,2.729,.115,.027)
    k.ball(gold,0,1.006,2.712,.155,.099,.077)
    k.bead(gold,-.088,1.095,2.728,.081)
    k.ball(0xe98b37,-.181,1.078,2.751,.048,.03,.029)
  }
}
export function cottagePreview(id){
  const k=clay()
  const garden=id==='florist',bakery=id==='bakery',post=id==='post'
  const trim=garden?0x719859:post?0xab4030:teal
  const roofColor=garden?0x5c986f:bakery?0xd44b3e:post?0x257977:0xeaa13d
  k.cylinder(0xffd9a4,0,1.28,0,2.41,2.5)
  k.cylinder(0xc88354,0,.238,0,2.45,.46)
  for(let j=0;j<2;j++)for(let i=0;i<23;i++){
    const brick=around(k,2.404,.127+j*.25,(i+j*.5)*pi*2/23)
    brick.box([0xf0af75,0xe29964,0xedb17c][(i+j)%3],0,0,0,.655,.249,.177,.045)
  }
  k.cylinder(0xbc7040,0,2.364,0,2.51,.163)
  k.cylinder(trim,0,2.29,0,2.48,.088)
  const door=k.at(0,0,2.426)
  arched(door,1.29,.644,trim,post?red:bakery?0xd98644:garden?0x8da357:0x457b6c)
  beams(k,trim)
  for(let i=-3;i<=3;i++){
    const h=1.268+Math.sqrt(.591**2-(.158*i)**2)
    door.box(post?0xa4372c:bakery?0xab612e:0x436548,.158*i,h/2,.147,.011,h,.014)
  }
  door.box(pale,0,.077,.136,1.417,.143,.424)
  door.bead(gold,.453,.78,.179,.084)
  windowRound(door.at(0,1.372,.147),brass,.237)
  if(post){
    door.box(gold,0,.82,.173,.523,.147,.074)
    door.box(0x68341f,0,.82,.216,.419,.068,.026)
  }
  for(const s of sides){
    for(let n=0;n<2;n++){
      const w=around(k,2.39,1.357,s*(.719+n*.791))
      if(garden || bakery){
        const frame=w.at(0,-.6,0)
        arched(frame,.733,.495,trim,glass)
        frame.box(trim,0,.651,.18,.055,1.239,.059)
        frame.box(trim,0,.67,.18,1.05,.064,.059)
        if(bakery)for(let m=-1;m<=1;m++)frame.ball(0xde8138,m*.281,.151,.199,.146,.133,.092)
      }else windowRound(w,trim,.466)
      w.box(trim,0,-.574,.084,1.137,.136,.273,.052)
      if(garden || (id==='home'&&s===1&&n===0)){
        w.box(0xca7046,0,-.564,.214,1.134,.276,.387,.078)
        for(let m=-2;m<=2;m++)sprig(w.at(.203*m,-.489,.226,0,0,-m*.098,.316+.079*Math.cos(m*3)),Math.abs(m%2))
      }
    }
  }
  const lamp=around(k,2.585,1.65,-.375)
  lamp.bar(brass,[0,.227,-.29],[0,.227,.115],.043)
  light(lamp.at(0,0,.119,0,0,0,.59))
  roof(k,id,roofColor)
  shopSign(k,id)
  return k.mesh()
}

function lampPost(k){
  k.lathe(teal,[[0,0],[.26,0],[.26,.082],[.231,.15],[.16,.19],[.092,.32],
    [.077,.56],[.055,2.086],[.151,2.238],[0,2.238]],0,1,0,0,20)
  for(const y of [.32,2.086])k.cylinder(gold,0,y,0,.103,.049)
  light(k.at(0,2.47,0))
}
function boxPost(k){
  k.cylinder(teal,0,.111,0,.371,.221)
  k.cylinder(red,0,.693,0,.326,1.001)
  k.ball(red,0,1.17,0,.384,.216,.384)
  k.bead(gold,0,1.4,0,.062)
  k.cylinder(gold,0,1.174,0,.398,.061)
  k.ring(gold,0,.23,0,.327,.027,half)
  k.box(gold,0,.967,.298,.446,.142,.094)
  k.box(0x452226,0,.968,.347,.354,.074,.044)
  mail(k.at(0,.649,.322,0,0,0,.264))
  k.bead(gold,0,.394,.329,.059)
}
function flowerCart(k){
  k.box(0x74ab89,0,.471,0,1.393,.464,.594,.072)
  k.box(wood,0,.691,0,1.448,.074,.643)
  for(let n=-1;n<=1;n++){
    k.cylinder(n===0?cream:0xc67641,n*.438,.779,0,.196,.286)
    k.cylinder(n===0?pale:0xde894a,n*.438,.905,0,.213,.066)
    for(let j=-1;j<=1;j++)sprig(k.at(n*.438,.894,0,n*.444,0,j*.41,.423-j*j*.078),n+1)
  }
  for(const s of sides){
    k.bar(wood,[-.64,.671,s*.21],[-.962,.671,s*.21],.057)
    for(const j of sides){
      k.cylinder(wood,s*.341,.235,j*.331,.227,.121,half)
      k.ring(0xe6a054,s*.341,.235,j*.4,.175,.048)
      k.bead(gold,s*.341,.235,j*.408,.059)
    }
  }
  bloom(k.at(0,.543,.317),0,.108)
}
function pastryCase(k){
  k.box(wood,0,.259,0,1.383,.487,.66,.073)
  k.box(0xf0bb79,0,.911,-.277,1.37,1,.139)
  for(const s of sides){
    k.box(0xea9962,s*.326,.267,.315,.625,.324,.079)
    k.bead(gold,s*.131,.259,.382,.048)
    k.box(cream,s*.65,.902,.255,.071,.912,.094)
  }
  for(const y of [.49,.923,1.391])k.box(y>1?wood:cream,0,y,0,1.454,.077,.721,.038)
  for(let i=-3;i<=3;i++)k.ball(i%2?cream:red,i*.199,1.322,.302,.115,.111,.064)
  for(let i=-2;i<=2;i++)k.ball(0xe58939,i*.231,.638,.11,.12,.104,.134)
  k.cylinder(0xf2b763,0,1.059,0,.291,.213)
  k.cylinder(cream,0,1.178,0,.307,.069)
  for(const x of [-.161,0,.161])k.bead(red,x,1.263,.009,.076)
}
function bench(k){
  for(let j=-1;j<=1;j++)k.box(0xd98a46,0,.39,j*.214,2.138,.123,.202)
  for(let j=0;j<2;j++)k.box(0xd98a46,0,.644+j*.263,-.28,2.138,.241,.114,.048)
  for(const s of sides){
    for(const j of sides)k.box(teal,s*.99,.196,j*.24,.132,.411,.127,.036)
    k.box(teal,s*.99,.689,-.255,.156,.763,.14,.049)
    k.box(teal,s*.99,.608,.006,.145,.128,.681)
    k.box(teal,s*.99,.499,.233,.126,.254,.113)
    k.bead(gold,s*.99,.604,.336,.043)
  }
  k.cylinder(brass,0,.913,-.217,.105,.059,half)
  for(const s of sides)k.ball(gold,s*.03,.929,-.169,.021,.041,.012,-s*.83)
}
const props={'pastry-case':pastryCase,'flower-cart':flowerCart,mailbox:boxPost,bench,streetlamp:lampPost}
export function propPreview(name){
  const k=clay()
  props[name](k)
  return k.mesh()
}

export const businessAt=(side,z)=>places.find(p=>Math.sign(p.x)===side && Math.abs(p.z-z)<.01)
export function makeShops(street){
  function install(model,side,z,offset,yaw,door,w,d){
    const x=bend(z)+side*offset
    model.position.set(x,.081,z)
    model.rotation.y=yaw
    if(door)model.userData.destination=door
    street.add(model)
    const shadow=softShadow(w,d,.67)
    shadow.position.set(x,.085,z)
    shadow.rotation.z=yaw
    street.add(shadow)
    if(!door)model.userData.lampSide=shadow.userData.lampSide=side
    return model
  }
  for(const place of places.filter(p=>p.model)){
    const {z,id,model}=place
    const side=Math.sign(place.x)
    const angle=Math.atan(-.262*Math.cos(z*.119))
    const house=townModel(model,()=>cottagePreview(id))
    const facing=angle-side*(half-.105)
    const depth={bakery:2.34,florist:2.4,post:2.02,home:2.12}[id]
    const houseZ=z-depth*Math.cos(facing)
    install(house,side,houseZ,4.54+depth,facing,id,7.34,7.82)
    house.position.y-={bakery:.014,florist:.079,post:.054,home:.058}[id]
    const extra={bakery:'pastry-case',florist:'flower-cart',post:'mailbox'}[id]
    if(extra){
      const item=townModel(extra,()=>propPreview(extra))
      install(item,side,z+1.94,id==='post'?4.16:4.35,angle-side*.94,id,
        id==='florist'?2.9:2.35,id==='florist'?1.95:1.82)
    }
  }
  const resting=install(townModel('bench',()=>propPreview('bench')),-1,-6.8,4.29,1.265,'bench',3.36,1.86)
  // Recess lamps beside shops to keep the cart, counter and mailbox visible.
  for(const [side,z,offset=4.012] of [[-1,3],[1,-4.95,4.91],[-1,-10.09,4.94],[1,-12.11],
    [-1,-17.025],[1,-18.8,4.77],[-1,-23.856],[1,-25.55]]){
    install(townModel('streetlamp',()=>propPreview('streetlamp')),side,z,offset,0,null,1.53,1.48)
  }
  return resting
}
