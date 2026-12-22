// Coordinates are local to the cake, independent of camera angle and platter yaw.
// Plain x/z records are the original top design. Wall records use a bottom-up
// layer index and height fraction. The foot is a separate circular track.
export const creams=[
  {name:'原味',color:0xfff8e2,edge:0xf9ddad},
  {name:'草莓',color:0xffafbf,edge:0xe96680},
  {name:'可可',color:0x914932,edge:0x552217},
  {name:'抹茶',color:0xb2d581,edge:0x618941}
]
export const tips=[
  {name:'星花',radius:.094,count:28,spacing:.179},
  {name:'贝壳',radius:.084,count:30,spacing:.166},
  {name:'玫瑰',radius:.123,count:22,spacing:.234}
]
export const maxPipes=280
export const layerHeight=.322
export const surfaceHeight=layers=>.408+((layers??2)-1)*layerHeight
export const icingOf=cake=>cake.cream??(cake.flavor===1?1:cake.flavor===2?2:0)
export const freshCake=()=>({type:'cake',flavor:0,layers:2,cream:0,placed:[],piping:[]})
export const completeCake=cake=>({...cake,layers:cake.layers??2,cream:icingOf(cake),piping:cake.piping??[]})
const inside=(p,r)=>Number.isFinite(p?.x)&&Number.isFinite(p.z)&&p.x*p.x+p.z*p.z<=r*r+1e-6
const valid=(i,list)=>Number.isInteger(i)&&i>=0&&i<list.length
const delta=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const tau=Math.PI*2
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Keep the released 2026.12.16.2 records intact in existing drafts, gifts
// and letters. Only a deliberately repositioned flower needs new coordinates.
export const faceFromBand=n=>n===-1?'top':n===0?'foot':Number.isInteger(n)&&n>0?n:null
export const faceOf=p=>p?.face!==undefined?p.face:p?.band===undefined?'top':faceFromBand(p.band)
export const validFace=(f,layers=2)=>f==='top'||f==='foot'||(Number.isInteger(f)&&f>=1&&f<=layers)
const bandLo=f=>layerHeight*(f-1)+(f===1?.104:.032)
const bandHi=f=>layerHeight*(f-1)+.285
const bandHeight=f=>bandHi(f)-bandLo(f)
const bandY=(f,v)=>bandLo(f)+v*bandHeight(f)
export function sidePoint(a,y,face,layers){
  if(!Number.isFinite(a)||!Number.isFinite(y)||!validFace(face,layers)||face==='top')return null
  if(face==='foot')return {face,a:wrap(a)}
  return {face,a:wrap(a),v:clamp((y-bandLo(face))/bandHeight(face),0,1)}
}
// Work on the front wall of a cylinder, never on the back through the cake.
// Intersect the analytic surface instead of raycasting sugar decorations.
export function wallPoint(o,d,layers,target='auto'){
  const r=target==='foot'?1.065:1.016
  const q=d.x*d.x+d.z*d.z
  if(q<1e-7)return null
  const b=o.x*d.x+o.z*d.z,c=o.x*o.x+o.z*o.z-r*r
  const disc=b*b-q*c
  if(disc<0)return null
  const t=(-b-Math.sqrt(disc))/q
  if(t<0)return null
  const y=o.y+t*d.y
  if(y<-.13||y>surfaceHeight(layers)+.07)return null
  const face=target==='auto'?(y<.097?'foot':clamp(1+Math.floor(y/layerHeight),1,layers)):target
  return sidePoint(Math.atan2(o.x+t*d.x,o.z+t*d.z),y,face,layers)
}
const scaleFor=face=>face==='top'?1:face==='foot'?.76:.81
const radiusAt=(y,layers)=>{
  const u=y%layerHeight
  // The fondant cap and filling project farther out than the sponge.
  if(surfaceHeight(layers)-y<.19)return 1.029
  return .991+.029*clamp((u-.225)/.055,0,1)
}
export function pipePose(p,layers=2){
  const face=faceOf(p),scale=scaleFor(face)
  if(face==='top')return {x:p.x,y:surfaceHeight(layers)-.002,z:p.z,scale,tilt:0,yaw:0}
  if(p.band!==undefined){
    const foot=face==='foot',yaw=Math.atan2(p.x,p.z),tilt=foot?.39:Math.PI/2
    const y=foot?.027:(face-1)*layerHeight+.14+p.offset
    const shift=.002*Math.sin(tilt)
    return {x:p.x-shift*Math.sin(yaw),y:y-.002*Math.cos(tilt),z:p.z-shift*Math.cos(yaw),scale:foot?.88:.81,tilt,yaw}
  }
  const foot=face==='foot',y=foot?.052:bandY(face,p.v)
  const r=foot?1.048:radiusAt(y,layers)
  return {x:r*Math.sin(p.a),y,z:r*Math.cos(p.a),scale,tilt:foot?.815:Math.PI/2,yaw:p.a}
}
const margin=(decor,pipe)=>(decor.kind===4?.149:.119)+tips[pipe.kind].radius*.83
export function clearOfPipes(cake,decor){
  return (cake.piping??[]).every(p=>faceOf(p)!=='top'||delta(p,decor)>=margin(decor,p))
}
function validPipe(p,layers){
  if(!p||!valid(p.kind,tips)||!valid(p.cream,creams)||!Number.isFinite(p.turn)||Math.abs(p.turn)>tau*2)return false
  const f=faceOf(p)
  if(p.band!==undefined){
    if(p.face!==undefined||!validFace(f,layers))return false
    if(f==='top')return inside(p,.891)
    const radius=f==='foot'?1.079:.993
    return Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(Math.hypot(p.x,p.z)-radius)<=1e-6&&
      Number.isFinite(p.offset)&&p.offset>=-.046&&p.offset<=.064&&(f!=='foot'||p.offset===0)
  }
  if(f==='top')return inside(p,.891)
  if(!validFace(f,layers)||!Number.isFinite(p.a)||Math.abs(p.a)>Math.PI+1e-7)return false
  return f==='foot'||Number.isFinite(p.v)&&p.v>=0&&p.v<=1
}
function feasible(placed,p,layers){
  if(!validPipe(p,layers))return false
  return faceOf(p)!=='top'||placed.every(item=>delta(p,item)>=margin(item,p))
}
function separate(a,b){
  if(a.legacy&&b.legacy&&a.face!==b.face)return true
  const dx=a.x-b.x,dy=a.y-b.y,dz=a.z-b.z
  const min=(a.radius+b.radius)*(a.face===b.face?.79:.61)
  return dx*dx+dy*dy+dz*dz>=min*min-1e-12
}
function envelope(p,layers){
  const pos=pipePose(p,layers)
  pos.legacy=p.face===undefined
  if(p.band>=0){pos.x=p.x;pos.z=p.z}
  pos.radius=pos.scale*tips[p.kind].radius
  pos.face=faceOf(p)
  return pos
}
export function canPipe(cake,p,ignore=-1){
  const pipes=cake.piping??[]
  if(ignore<0&&pipes.length>=maxPipes||!feasible(cake.placed,p,cake.layers))return false
  const center=envelope(p,cake.layers)
  return pipes.every((item,i)=>i===ignore||separate(center,envelope(item,cake.layers)))
}
export function validDesign(cake){
  if(cake.layers!==undefined&&![1,2,3].includes(cake.layers))return false
  if(cake.cream!==undefined&&!valid(cake.cream,creams))return false
  if(cake.rotation!==undefined&&(!Number.isFinite(cake.rotation)||Math.abs(cake.rotation)>Math.PI+1e-6))return false
  if(cake.piping===undefined)return true
  if(!Array.isArray(cake.piping)||cake.piping.length>maxPipes)return false
  const seen=[]
  for(const p of cake.piping){
    if(!feasible(cake.placed,p,cake.layers))return false
    const center=envelope(p,cake.layers)
    if(!seen.every(other=>separate(center,other)))return false
    seen.push(center)
  }
  return true
}
// Preserve occupied rows on a layer change. If a smaller cake cannot hold
// every puff, reject the edit rather than silently discarding the design.
export function resizeCake(cake,layers){
  if(![1,2,3].includes(layers))return false
  const old=cake.layers??2
  let piping=cake.piping??[]
  if(piping.some(p=>Number.isInteger(faceOf(p))&&faceOf(p)>layers)){
    piping=piping.map(p=>{
      const row=faceOf(p)
      if(!Number.isInteger(row))return p
      const pose=pipePose(p,old)
      const v=p.band===undefined?p.v:sidePoint(pose.yaw,pose.y,row,old).v
      const u=(row-1+v)*layers/old
      const face=Math.min(layers,1+Math.floor(u))
      return {kind:p.kind,cream:p.cream,turn:p.turn,a:pose.yaw,face,v:clamp(u-face+1,0,1)}
    })
  }
  if(!validDesign({...cake,layers,piping}))return false
  Object.assign(cake,{layers,piping})
  return true
}
export function clampSurface(p,edge=.86){
  if(!Number.isFinite(p?.x)||!Number.isFinite(p.z))return null
  const s=Math.max(1,Math.hypot(p.x,p.z)/edge)
  return {x:p.x/s,z:p.z/s}
}
export function movable(cake,ref,point){
  const {layer,index}=ref
  if(!['placed','piping'].includes(layer)||!cake[layer]?.[index])return null
  const origin=cake[layer][index]
  if(faceOf(origin)!=='top'){
    if(faceOf(origin)!==faceOf(point))return null
    const item={kind:origin.kind,cream:origin.cream,turn:origin.turn,face:faceOf(origin),a:point.a}
    if(item.face!=='foot')item.v=point.v
    return canPipe(cake,item,index)?item:null
  }
  const position=clampSurface(point,layer==='piping'?.891:.86)
  if(!position)return null
  const item={...origin,...position}
  if(layer==='piping')return canPipe(cake,item,index)?item:null
  return clearOfPipes(cake,item)&&cake.placed.every((p,i)=>i===index||delta(item,p)>=.235)?item:null
}
// Sample by arc length on the selected surface. Unwrap the shorter arc when
// the pointer crosses the rear seam after turning the cake.
export function pipingStroke(kind,cream){
  let last=null,carry=0
  return function sample(point){
    const face=faceOf(point),top=face==='top',foot=face==='foot'
    if(top?!inside(point,1.07):!validPipe({...point,kind,cream,turn:0},3)){
      last=null;carry=0;return []
    }
    const next=top?clampSurface(point,.89):point
    const spacing=tips[kind].spacing*scaleFor(face)
    if(!last||faceOf(last)!==face){
      last=next;carry=0
      return [{...next,kind,cream,turn:top?0:Math.PI/2}]
    }
    const da=top?0:wrap(next.a-last.a)
    const dx=top?next.x-last.x:da*(foot?1.048:1)
    const dz=top?next.z-last.z:foot?0:(last.v-next.v)*bandHeight(face)
    const d=Math.hypot(dx,dz)
    if(d<1e-6)return []
    const turn=Math.atan2(dx,dz),result=[]
    for(let u=spacing-carry;u<=d+1e-7;u+=spacing){
      const t=Math.min(1,u/d)
      const pos=top?{x:last.x+dx*t,z:last.z+dz*t}:{face,a:wrap(last.a+da*t)}
      if(!top&&!foot)pos.v=clamp(last.v+(next.v-last.v)*t,0,1)
      result.push({...pos,kind,cream,turn})
    }
    carry=Math.max(0,d+carry-result.length*spacing)
    last=next
    return result
  }
}
export function wreath(cake,kind,cream,face='top'){
  const ring=[]
  if(!validFace(face,cake.layers)||!valid(kind,tips)||!valid(cream,creams))return ring
  const trial={...cake,piping:[...(cake.piping??[])]}
  const top=face==='top',foot=face==='foot'
  for(const radius of top?[.864,.586,.312]:[foot?1.048:1]){
    const count=top?Math.round(tips[kind].count*radius/.864):Math.round(tau*radius/(tips[kind].spacing*scaleFor(face)))
    for(let i=0;i<count;i++){
      const a=i*tau/count
      const pos=top?{x:radius*Math.sin(a),z:radius*Math.cos(a)}:sidePoint(a,foot?.052:bandY(face,.5),face,cake.layers)
      const piece={...pos,kind,cream,turn:(top?a:0)+Math.PI/2}
      if(canPipe(trial,piece)){
        ring.push(piece)
        trial.piping.push(piece)
      }
    }
    if(ring.length)break
  }
  return ring
}
// An entire squeeze or drag is one change, regardless of how many samples it made.
export function cakeHistory(checkpoint){
  const undo=checkpoint?.before?[completeCake(checkpoint.before)]:[]
  const redo=checkpoint?.after?[completeCake(checkpoint.after)]:[]
  function transfer(from,to,now){
    if(!from.length)return now
    to.push(structuredClone(now))
    return from.pop()
  }
  return {
    keep(before){
      undo.push(structuredClone(before))
      if(undo.length>36)undo.shift()
      redo.length=0
    },
    back:now=>transfer(undo,redo,now),forward:now=>transfer(redo,undo,now),
    // Only one step each way is saved. Restoring an entire squeeze or ring
    // must not depend on the number of cream shapes sampled from the stroke.
    checkpoint:()=>({before:undo.at(-1),after:redo.at(-1)}),
    get prev(){return undo.length>0},get next(){return redo.length>0}
  }
}
