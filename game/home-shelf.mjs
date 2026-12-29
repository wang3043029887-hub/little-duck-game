// Only transforms live here. The active gifts, solo wins and pair wins remain
// the single sources for the objects. An empty slot can receive a future win.
export const shelfKey='little-duck-home-shelf-v1'
export const shelfIds=Object.freeze(['lily','tide','aries','cake','flowers'])
export const steps=24
const slotInRange=n=>Number.isInteger(n)&&n>=0&&n<shelfIds.length
const wrap=(n,m)=>(n%m+m)%m
const turn=n=>Number.isSafeInteger(n)?wrap(n,steps):0
const size=n=>Number.isFinite(n)?Math.min(110,Math.max(75,Math.round(n/5)*5)):100

export function readShelf(raw){
  let source
  try{source=JSON.parse(raw)}catch{}
  const layout={},used=new Set()
  for(const id of shelfIds){
    const p=source?.[id]
    const slot=slotInRange(p?.slot)&&!used.has(p.slot)?p.slot:null
    if(slot!==null)used.add(slot)
    layout[id]={slot,turn:turn(p?.turn),size:size(p?.size),hidden:p?.hidden===true}
  }
  // Give valid placements priority, then prefer the original place of each
  // missing entry. This also repairs partial imports and duplicate positions.
  const free=shelfIds.map((_,i)=>i).filter(i=>!used.has(i))
  for(const [i,id] of shelfIds.entries()){
    if(layout[id].slot===null&&free.includes(i))layout[id].slot=free.splice(free.indexOf(i),1)[0]
  }
  for(const id of shelfIds)if(layout[id].slot===null)layout[id].slot=free.shift()
  return layout
}

export function arrange(layout,id,action,value){
  if(!shelfIds.includes(id))return layout
  const old=layout[id],p={...old},next={...layout,[id]:p}
  if(action==='move'){
    if(!slotInRange(value))return layout
    const other=shelfIds.find(key=>layout[key].slot===value)
    if(other!==id)next[other]={...layout[other],slot:old.slot}
    p.slot=value
  }else if(action==='turn')p.turn=turn(p.turn+value)
  else if(action==='size')p.size=size(p.size+value)
  else if(action==='hide'){p.hidden=!p.hidden;return next}
  else if(action==='reset')return readShelf(null)
  else return layout
  p.hidden=false
  return next
}
