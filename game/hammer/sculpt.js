import * as T from 'three'
import {clay,softShadow} from '../town-clay.js'
import {star} from '../fair/models.js'
import {finishes} from './trials.mjs'
export const pi=Math.PI,tau=pi*2,gold=0xffb643,light=0xffe793,milk=0xfff4d5,ink=0x301c36,
 brown=0x793528,green=0x469e63,mint=0x68cfa9,pink=0xf77a79,berry=0xc13753,navy=0x393965,lilac=0xab89ef
export const signs=[-1,1]
export function group(parent,x=0,y=0,z=0){
 const node=new T.Group()
 node.position.set(x,y,z)
 parent?.add(node)
 return node
}
export function piece(parent,k,x=0,y=0,z=0){
 const m=k.mesh();parent.add(m);m.position.set(x,y,z);return m
}
export function grounding(parent,w,d,opacity=.52){
 const mesh=softShadow(w,d,opacity)
 mesh.position.y=.016
 parent.add(mesh)
 return mesh
}
export function leaf(k,tone,r=1){
 const a=k.at(0,0,0,0,0,0,r)
 a.ball(tone,0,.25,0,.15,.316,.076)
 a.bar(0xa4d76b,[0,0,.058],[0,.407,.068],.015)
}
export function eyes(k,x,y,z,r,serious=false){
 for(const s of signs){
  const a=k.at(s*x,y,z,s*.31,0,0,r)
  a.ball(ink,0,0,0,.093,.132,.058)
  a.bead(0xffffff,-.023,.058,.05,.027)
  if(serious)a.ball(ink,0,.127,.016,.144,.038,.036,s*.46)
  a.ball(0xff8c7a,.097*s,-.115,-.028,.096,.046,.016)
 }
}
export function flower(k,c=milk,size=1){
 const a=k.at(0,0,0,0,0,0,size)
 for(let j=0;j<5;j++)a.at(0,0,0,0,0,j*tau/5).ball(c,0,.132,0,.087,.139,.054)
 a.ball(gold,0,0,.048,.098,.098,.065)
}
export function weapon(id){
 const [,base,trim]=finishes[id],k=clay()
 k.cylinder(brown,0,.28,0,.051,.965)
 k.cylinder(0x99714a,0,.446,0,.058,.35)
 for(let i=0;i<4;i++)k.ring(0xe9974e,0,.1+.09*i,0,.053,.009,pi/2)
 k.cylinder(trim,0,-.132,0,.077,.106)
 k.ball(gold,0,-.193,0,.075,.069,.075)
 k.ring(light,0,.49,0,.08,.022,pi/2)
 k.cylinder(trim,0,.588,0,.111,.145)
 const head=k.at(0,.827,0)
 head.box(base,0,0,0,.726,.482,.463,.122)
 for(const s of signs){
  head.cylinder(trim,.302*s,0,0,.294,.122,0,pi/2)
  head.cylinder(gold,.353*s,0,0,.281,.09,0,pi/2)
  head.cylinder(milk,.411*s,0,0,.273,.055,0,pi/2)
  head.ball(light,.436*s,0,0,.056,.253,.253)
  head.ring(light,.233*s,0,0,.267,.025,0,pi/2)
  const badge=head.at(0,0,s*.231,s<0?pi:0)
  badge.cylinder(trim,0,0,0,.193,.036,pi/2)
  badge.ring(light,0,0,.022,.177,.018)
  if(id===5){
   badge.ring(base,0,0,.04,.144,.009)
   star(badge.at(0,0,.059),light,.134)
   badge.bead(0x57afb4,0,0,.094,.049)
   for(const sign of signs){
    const plume=head.at(sign*.19,.212,.037*s,0,0,-sign*.31)
    plume.ball(trim,0,.038,0,.063,.086,.032)
    plume.ball(light,0,.064,.02*s,.034,.057,.02)
   }
  }else star(badge.at(0,0,.049),milk,.132)
 }
 head.ball(trim,0,.233,0,.106,.076,.106)
 head.bead(light,0,.291,0,.063)
 const ribbon=k.at(0,.424,0)
 ribbon.ball(mint,0,0,.065,.067,.058,.06)
 for(const s of signs)ribbon.ball(mint,.099*s,.028,.043,.109,.065,.049,s*.38)
 const result=k.mesh()
 result.scale.setScalar(.83)
 return result
}
export function halo(k,c=gold){
 const top=k.at(0,0,0,.15)
 top.cylinder(c,0,0,0,.256,.141)
 top.ring(light,0,-.068,0,.252,.035,pi/2)
 for(let j=0;j<6;j++){
  const p=top.at(0,0,0,j*tau/6)
  p.ball(c,0,.094,.211,.112,.158,.051,0,.21)
  p.bead(light,0,.242,.244,.045)
 }
 star(top.at(0,.06,.275),milk,.098)
}
