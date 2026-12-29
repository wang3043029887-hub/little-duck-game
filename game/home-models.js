import * as T from 'three'
import {clay,softShadow} from './town-clay.js'
import {lily,tide,aries} from './hammer/elite-models.js'
import {flower,piece} from './hammer/sculpt.js'
import {star} from './fair/models.js'

const porcelain=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.035})
const brass=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.36})
const gold=0xfab750,honey=0xffdd84,milk=0xfff6d8,half=Math.PI/2
const islands={
  lily:{make:lily,scale:1,base:0x267666,top:0x86c96d},
  tide:{make:tide,scale:.94,base:0x267998,top:0x6cd7d6},
  aries:{make:aries,scale:.99,base:0x64508c,top:0xab99dd}
}

// Freeze the original sculpt at a quiet pose, with no battle engine, reward
// logic or game clock. Each miniature has its own inlaid music-box foot.
export function keepsake(id){
  const {make,scale,base,top}=islands[id]
  const root=new T.Group(),figurine=new T.Group(),body=clay()
  const pose=make(body,(part,x,y,z)=>piece(figurine,part,x,y,z))
  figurine.add(body.mesh())
  pose(.32,0,0,{})
  figurine.position.y=.425
  figurine.scale.setScalar(scale)
  figurine.traverse(node=>{if(node.isMesh)node.material=porcelain})
  root.add(figurine,softShadow(3.42,3.28,.69))
  const foot=clay(),trim=clay()
  foot.lathe(base,[[0,.006],[1.04,.006],[1.14,.06],[1.135,.19],[1.102,.263],[1.17,.296],[1.15,.338],[0,.338]])
  foot.lathe(top,[[0,.33],[1.145,.33],[1.136,.38],[1.072,.443],[0,.443]])
  for(const [y,r,t] of [[.066,1.132,.045],[.286,1.133,.058],[.386,1.1,.029]])trim.ring(gold,0,y,0,r,t,half)
  for(let j=0;j<24;j++){
    const a=trim.at(0,0,0,j*Math.PI/12)
    if(j%6)a.bead(honey,0,.178,1.128,.036)
    else{
      a.ball(gold,0,.185,1.13,.194,.187,.059)
      a.ball(base,0,.185,1.175,.151,.144,.046)
      star(a.at(0,.187,1.227),milk,.109)
    }
  }
  // Grove with tiny blossoms, breaking waves with pink shells, lunar clouds.
  for(let j=0;j<12;j++){
    const a=foot.at(0,.434,0,j*Math.PI/6)
    if(id==='lily'){
      a.ball(0x3b9362,0,.017,.948,.252,.094,.119,.17)
      a.ball(0xb9de65,-.123,.06,.98,.136,.072,.082,-.247)
      if(j%3===0)flower(a.at(0,.085,1.018,0,-.57),milk,.485)
    }else if(id==='tide'){
      a.ball(j%2?0xa1efeb:0x4db4c9,0,.04,.931,.292,.112,.116,.227)
      a.bead(milk,.107,.127,.976,.054)
      if(j%3===0){
        for(let ray=-2;ray<=2;ray++)a.at(0,0,1.068,0,-.28,ray*.49)
          .ball(ray%2?0xff917d:0xffbaa2,0,.108,.024,.066,.145,.04)
        a.bead(milk,0,.052,1.122,.062)
      }
    }else{
      a.ball(0xd4cafa,0,.04,.898,.272,.133,.151)
      a.ball(0xffeddc,.163,.031,.991,.115,.107,.101)
      if(j%3===0)star(a.at(-.034,.126,1.056,0,-.24,.18),honey,.146)
    }
  }
  const band=trim.mesh()
  band.material=brass
  root.add(foot.mesh(),band)
  root.name=id
  return root
}

export const sockets=[
  [-2.11,1.75,-1.39],[0,1.75,-1.39],[2.11,1.75,-1.39],
  [0,.05,.79],[2.11,.05,.79]
]
export function sideboard(){
  const wood=clay(),oak=0xb9653c,edge=0xe69452,caramel=0x87432e
  // Turned columns, broad feet and a scalloped apron under the shelf.
  for(const s of [-1,1]){
    const p=wood.at(s*3,0,-1.4)
    p.box(oak,0,.096,0,.39,.154,1.63,.066)
    p.box(edge,0,.126,0,.404,.056,1.644,.022)
    p.bead(gold,0,.119,.833,.035)
    for(const z of [-.59,.59]){
      p.lathe(oak,[[0,.1],[.161,.1],[.171,.252],[.127,.292],[.092,1.15],
        [.147,1.23],[.148,1.54],[0,1.54]],0,1,0,z,20)
      for(const y of [.23,1.26,1.394])p.ring(edge,0,y,z,.165,.029,half)
    }
    p.bar(caramel,[0,.425,.54],[0,1.423,-.548],.078)
    const t=wood.at(s*3.101,1.721,-1.923)
    t.cylinder(oak,0,.16,0,.079,.3)
    t.ring(gold,0,.238,0,.087,.024,half)
    t.ball(gold,0,.343,0,.12,.134,.12)
    t.ball(honey,-.042,.398,.081,.033)
  }
  wood.box(caramel,0,1.431,-1.39,6.275,.25,1.405,.09)
  for(let n=-5;n<=5;n++){
    const p=wood.at(n*.555,1.379,-.677)
    p.ball(oak,0,0,0,.302,.166,.06)
    p.bead(gold,0,-.081,.05,.032)
  }
  wood.box(oak,0,1.575,-1.39,6.555,.21,1.74,.074)
  wood.box(edge,0,1.671,-1.39,6.65,.126,1.823,.063)
  wood.box(0xffcc7d,0,1.587,-.514,6.43,.026,.018,.009)
  // Small botanical inlays sit flush with the apron, clear of the duck's tuft.
  for(const x of [-1.055,1.055]){
    const inset=wood.at(x,1.585,-.5)
    inset.ball(caramel,0,0,0,.313,.099,.033)
    inset.bead(gold,0,0,.037,.047)
    for(const s of [-1,1]){
      inset.ball(honey,.131*s,.013,.03,.063,.023,.015,.378*s)
      inset.ball(gold,.131*s,-.02,.03,.052,.018,.015,-.336*s)
      inset.bead(gold,.236*s,0,.026,.019)
    }
  }
  for(const [x,y,z] of sockets.slice(0,3)){
    wood.cylinder(0xffdf9c,x,y-.014,z,.794,.024)
    wood.cylinder(0xf6bd7f,x,y-.006,z,.744,.018)
    wood.ring(milk,x,y,z,.711,.009,half)
  }
  const rack=new T.Group()
  const shade=softShadow(7.47,2.64,.59)
  shade.position.set(0,.018,-1.36)
  rack.add(wood.mesh(),shade)
  for(const x of [-3,3]){
    const foot=softShadow(.98,2.47,.75)
    foot.position.set(x,.012,-1.32)
    rack.add(foot)
  }
  return rack
}

export function selection(){
  const k=clay()
  k.ring(0x166956,0,0,0,.874,.049,half)
  k.ring(0x78ffe0,0,.035,0,.874,.03,half)
  for(const s of [-1,1])star(k.at(s*.913,.055,0),milk,.093)
  return k.mesh()
}
