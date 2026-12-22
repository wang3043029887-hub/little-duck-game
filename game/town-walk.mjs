import {bend,gateStep,localGate} from './gate-path.mjs'

export const laneWidth=3.34, townEnd=13

// All destinations use lateral distance from the winding centre line.
export function streetPoint({x,z}){
  const offset=x-bend(z)
  if(Math.abs(offset)>laneWidth || z>townEnd || localGate(x,z).depth<=0)return null
  const safe=gateStep({x,z:townEnd},x,z)
  if(Math.hypot(safe.x-x,safe.z-z)>1e-5)return null
  return {x:offset,z}
}

// Interpolate the side offset while steering two metres ahead on the curve.
// Clip the last stride even on a slow frame so the duck never circles a point.
export function toward(p,goal,stride){
  const dz=goal.z-p.z
  const t=2/Math.max(2,Math.abs(dz))
  const dx=bend(p.z+dz*t)+(p.x-bend(p.z))*(1-t)+goal.x*t-p.x
  const distance=Math.hypot(dx,dz*t)
  const scale=Math.min(1,stride/(distance || 1))
  return {x:dx*scale,z:dz*t*scale,arrived:t===1 && distance<=stride}
}

export function streetStep(p,dx,dz){
  const z=Math.min(townEnd,p.z+dz)
  const center=bend(z)
  const x=center+Math.max(-laneWidth,Math.min(laneWidth,p.x+dx-center))
  return gateStep(p,x,z)
}
