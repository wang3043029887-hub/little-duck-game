import {bend,gateZ} from './gate-path.mjs'
import {places} from './town-life.mjs'

export const W=480,H=540
// Each landmark has a reserved illustration AND label box. Only the arch
// uses a horizontal pair so the path and the current position stay legible.
export const stops={
  gate:     {x:230,y:46, dock:110, ink:'#297550'},
  post:     {x:368,y:147,dock:156, ink:'#a33846'},
  florist:  {x:111,y:184,dock:206, ink:'#356a46'},
  bakery:   {x:371,y:276,dock:276, ink:'#a34326'},
  bench:    {x:104,y:311,dock:308, ink:'#774023'},
  home:     {x:359,y:407,dock:408, ink:'#1e6362'},
  boutique: {x:117,y:441,dock:441, ink:'#9e2951'}
}
const nodes=places.map(p=>({z:p.z,y:stops[p.id].dock})).sort((a,b)=>a.z-b.z)
nodes.push({z:13,y:495})
export const roadX=z=>240+bend(z)*8.15
export function roadY(z){
  if(z<=gateZ)return nodes[0].y
  for(let i=1;i<nodes.length;i++){
    const {z:start,y:above}=nodes[i-1],{z:end,y:below}=nodes[i]
    if(z<=end)return above+(below-above)*(z-start)/(end-start)
  }
  return nodes.at(-1).y
}
export function pinPosition({x,z}){
  return {x:roadX(z)+Math.max(-11,Math.min(11,(x-bend(z))*3.12)),y:roadY(z)}
}
export function plot(id){
  const {x,y}=stops[id]
  // All destination hit areas have room for an icon and two characters.
  if(id==='gate')return {x:x-49,y:y-39,w:188,h:78}
  return {x:x-68,y:y-58,w:136,h:116}
}
const round=n=>Math.round(n*10)/10
export function track(start,end){
  const count=Math.ceil(Math.abs(start-end)*3)||1
  let d=''
  for(let i=0;i<=count;i++){
    const z=start+(end-start)*i/count
    d+=(i?' L':'M')+round(roadX(z))+' '+round(roadY(z))
  }
  return d
}
export function crossing(door){
  const {x,y,dock}=stops[door.id]
  const middle=roadX(door.z)
  if(door.id==='gate')return ' Q'+round(middle)+' 87 '+x+' 70'
  const sign=Math.sign(door.x)
  return ' C'+round(middle+sign*50)+' '+dock+' '+(x-sign*67)+' '+(y+12)+' '+x+' '+(y+12)
}
export function route(position,door){
  const {x,y}=pinPosition(position)
  return 'M'+round(x)+' '+round(y)+' '+track(position.z,door.z).replace(/^M/,'L')+crossing(door)
}
