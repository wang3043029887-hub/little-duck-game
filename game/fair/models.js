import * as T from 'three'
import {clay} from '../town-clay.js'

export const cream=0xfff5d5,wood=0x985534,gold=0xffb545,aqua=0x40b6a0,red=0xeb5a56,ink=0x47271f
export const colors=[red,gold,aqua,0x89b2ed,0xe790b9,0xbca1f1]
export function star(k,c=gold,r=.25){
 const s=new T.Shape()
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,x=Math.sin(a)*(i%2?.54:1),y=Math.cos(a)*(i%2?.54:1)
  if(i)s.lineTo(x,y)
  else s.moveTo(x,y)
 }
 s.closePath()
 const geo=new T.ExtrudeGeometry(s,{depth:.22,bevelSize:.068,bevelThickness:.06,bevelSegments:2})
 // clay takes indexed buffers. The extruded face normals are already separated.
 geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
 k.add(geo,c,0,0,-.11*r,r,r,r)
}
export function toy(k,kind=0){
 const c=[0xffc032,0xfff7e2,0xc98a5c,0xffa348,0x85c99a,0xf78886][kind]
 k.ball(c,0,.03,0,.68,.58,.56)
 for(const dir of [-1,1]){
  k.ball(ink,dir*.235,.093,.524,.067,.088,.044)
  k.bead(0xffffff,dir*.235-.017,.12,.564,.019)
  k.ball(0xf48276,dir*.395,-.04,.445,.085,.053,.039)
  if(kind===1){
   k.ball(c,dir*.207,.743,0,.151,.332,.145,-dir*.18)
   k.ball(0xffb0a6,dir*.207,.774,.096,.084,.227,.075,-dir*.18)
  }else if(kind===2){
   k.ball(c,dir*.43,.47,0,.22,.23,.16)
   k.ball(0x874636,dir*.43,.474,.086,.122,.144,.102)
  }else if(kind===3){
   k.ball(c,dir*.392,.497,0,.212,.314,.169,-dir*.34)
   k.ball(0xff998c,dir*.392,.52,.076,.133,.195,.113,-dir*.36)
   k.bar(wood,[dir*.304,-.08,.494],[dir*.73,.015,.52],.018)
   k.bar(wood,[dir*.311,-.14,.499],[dir*.712,-.191,.5],.015)
  }else if(kind===4){
   k.ball(c,dir*.33,.47,0,.251,.235,.17)
   k.ball(cream,dir*.33,.49,.11,.177,.182,.106)
   k.ball(ink,dir*.33,.48,.226,.084)
  }
 }
 if(kind===0){
  k.ball(0xff8423,0,-.083,.557,.224,.097,.17)
  k.ball(0xff9a29,0,-.135,.53,.177,.068,.155)
  k.ball(0xffcb45,0,.613,0,.102,.196,.098,-.41)
 }else if(kind===5){
  k.ball(0xffb79d,0,-.046,.53,.226,.132,.091)
  for(const d of [-1,1]){
   k.bead(0xb7484e,d*.074,-.04,.62,.034)
   k.ball(c,d*.45,.436,0,.201,.247,.128,-d*.34)
  }
 }else{
  k.ball(cream,0,-.126,.482,.213,.17,.135)
  k.ball(ink,0,-.05,.617,.075,.047,.039)
 }
}

export function pinwheel(){
 const k=clay()
 for(let i=0;i<4;i++){
  const p=k.at(0,0,0,0,0,Math.PI/2*i)
  p.ball(colors[i],.093,.149,-.005,.1,.18,.033,-.58,.22)
  p.ball(cream,.021,.122,.01,.048,.133,.022,-.12)
 }
 k.bead(gold,0,0,.054,.062)
 return k.mesh()
}

export function ticker(k,x,y,z,n){
 for(let i=0;i<n;i++){
  const a=i/n*Math.PI*2
  k.bead(i%2?0xffde74:cream,x+Math.cos(a)*.24,y+Math.sin(a)*.24,z,.036)
 }
}
