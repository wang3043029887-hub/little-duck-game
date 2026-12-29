// Positions in the arena are horizontal distances from the island centre.
// The host already simulates every hit. A helper only sends their usual pose.
export const waveSpeed=4.3
export const waveReach=9.8
export const stormRadius=1.86
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function insideCrown(pos,at){return distance(pos,at)<1.42}
export function helperAtCrown(peers,run,at){
 if(!peers||run.over||run.support)return null
 for(const p of peers.values()){
  if(p.ready&&p.where==='arena'&&p.match===run.key&&p.wave===run.wave&&insideCrown(p.target,at))return p.id
 }
 return null
}
export function crownPoint(pair){
 return Array.isArray(pair)&&pair.length===2&&pair.every(Number.isFinite)&&Math.hypot(...pair)<=12.95
}
// Predict only danger on the player's current tile. Moving off a target,
// an invincibility window, or a foe frozen mid-jump can cancel the warning.
export function impactIn(pos,inv,foes,bursts,waves){
 let next=Infinity
 for(const foe of foes){
  const a=foe.aim
  if(!foe.dead&&a&&distance(pos,a.to)<a.r){
   const eta=a.ttl+Math.max(0,foe.stun||0)
   if(eta>=inv)next=Math.min(next,eta)
  }
 }
 for(const storm of bursts){
  if(storm.ttl>=inv&&distance(storm.m.position,pos)<stormRadius)next=Math.min(next,storm.ttl)
 }
 for(const wave of waves){
  if(wave.hit)continue
  const d=distance(pos,wave.m.position)
  const eta=(d-wave.r)/waveSpeed
  if(d<=waveReach&&eta>=inv)next=Math.min(next,eta)
 }
 return next
}
