import {clay,softShadow} from './town-clay.js'
import {airship} from './duck-balloon.js'
import {bend} from './gate-path.mjs'
import {flights} from './manor/rules.mjs'

const {sin,cos,PI}=Math
const cream=0xffefcb,red=0xc94734
const motifs=[0xe3a34a,0x239d99,0xe05667]
function basket(k,i){
 const color=motifs[i]
 for(let j=0;j<3;j++){
  const r=.217+.014*j
  k.cylinder(j%2?0xb46932:0xd48b42,0,.078+.077*j,0,r,.079)
  k.ring(0xf0b964,0,.117+.076*j,0,r,.016,PI/2)
 }
 k.cylinder(0x914425,0,.256,0,.211,.014)
 for(let j=0;j<12;j++){
  const b=k.at(0,0,0,PI*j/6)
  b.box(0xf7bc67,0,.16,.227,.023,.223,.015,.005)
 }
 k.ring(color,0,.219,0,.24,.027,PI/2)
 k.ball(cream,0,.201,.253,.087,.086,.021)
 k.ball(0xffbe29,0,.212,.27,.046,.042,.012)
 k.ball(0xe76c27,0,.192,.285,.021,.009,.009)
 for(const d of [-1,1])k.bead(0x613321,d*.017,.22,.282,.006)
}
function loaf(k){
 k.ball(0xb24f20,0,0,0,.085,.204,.081)
 k.ball(0xf4a43a,0,.016,.012,.082,.193,.072)
 for(let j=-1;j<=1;j++)k.ball(cream,0,.049+j*.089,.077-j*j*.006,.061,.019,.012,.48)
}
function carrot(k){
 k.ball(0xee6b24,0,0,0,.071,.19,.074)
 k.ball(0xff9a21,0,.045,0,.078,.135,.079)
 for(let j=-1;j<=1;j++)k.ball(j?0x5fad45:0x85c539,j*.054,.21,0,.037,.106,.025,-j*.6)
}
function soda(k){
 k.cylinder(0x9cdaea,0,.041,0,.076,.243)
 k.ball(0x83ddd4,0,.144,0,.076,.063,.076)
 k.cylinder(0x97e4ed,0,.218,0,.036,.1)
 k.cylinder(red,0,.265,0,.044,.029)
 k.cylinder(cream,0,.065,0,.078,.1)
 k.ball(0xee9c23,0,.067,.08,.029,.035,.011)
 k.ball(0xfff4d2,.015,.147,.077,.01,.027,.008)
}
function jam(k){
 k.cylinder(0x972734,0,0,0,.102,.205)
 k.cylinder(0xdf374f,0,.005,0,.105,.177)
 k.cylinder(cream,0,.086,0,.121,.049)
 k.cylinder(red,0,.124,0,.113,.041)
 for(let j=0;j<12;j++)k.bead(j%2?0xffd27f:cream,.104*cos(j*PI/6),.067,.104*sin(j*PI/6),.026)
 k.ball(cream,0,0,.106,.062,.043,.009)
 k.ball(0xf55b5a,0,-.004,.113,.026,.021,.007)
}
function display(i){
 const k=clay()
 basket(k,i)
 if(i===0){
  loaf(k.at(-.087,.363,-.038,0,-.18,.38))
  for(const d of [-1,1])carrot(k.at(.074,.315,d*.08,d*.2,d*.5,-.48,.8))
 }else if(i===1){
  soda(k.at(-.113,.317,-.052,0,-.07,.17))
  const corn=k.at(.073,.374,-.04,0,0,-.51)
  corn.ball(0xf8a21c,0,0,0,.068,.143,.065)
  for(let j=0;j<5;j++)for(let a=-1;a<=1;a++)corn.bead(0xffdf48,a*.04,-.067+j*.041,.056-.016*a*a,.026)
  for(const d of [-1,1])corn.ball(0x7ab83e,d*.056,-.061,.025,.034,.135,.041,-d*.44)
  for(const d of [-1,1])k.ball(cream,d*.071,.295,.107,.066,.089,.064,d*.17)
 }else{
  loaf(k.at(-.055,.377,-.095,0,-.25,.38))
  jam(k.at(.068,.343,.061,0,0,-.16))
  k.ball(cream,-.112,.305,.084,.074,.1,.072,-.12)
 }
 const mesh=k.mesh()
 mesh.add(softShadow(.8,.57,.48))
 return mesh
}
export function makeFreight(street,friends,spots){
 const {group,packages}=airship()
 group.scale.setScalar(.73)
 group.name='小牙的运货气球'
 street.add(group)
 const recipients=[1,0,2]
 const baskets=recipients.map((who,i)=>{
  const [x,z]=spots[who],at=z+(who===0?-.85:.79)
  const o=display(i)
  o.name=flights[i].name
  o.position.set(bend(at)+x-Math.sign(x)*.09,.001,at)
  o.rotation.y=-Math.sign(x)*.38
  o.userData.neighbor=friends[who].goal
  street.add(o)
  return o
 })
 return {
  sync(count){
   group.visible=count>0
   packages.forEach((o,i)=>o.visible=i<count)
   baskets.forEach((o,i)=>o.visible=i<count)
  },
  tick(time){
   group.position.set(-1.88+3.71*sin(.12*time),6.15+.36*cos(.57*time),-22+.67*sin(.23*time))
   group.rotation.set(-.08,.29*sin(.27*time),.053*sin(time*.44))
  }
 }
}
