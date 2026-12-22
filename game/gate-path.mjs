// The model faces +Z. Measure the doorway in its own frame on the last bend.
export const bend=z=>2.2*Math.sin(-z*.119)
export const gateZ=-31, gateX=bend(gateZ), yaw=Math.atan(-.2618*Math.cos(gateZ*.119))
const c=Math.cos(yaw), s=Math.sin(yaw)
export const scale=.88
// The measured inner half-width is 2.35, the pillar projects 1.24 ahead.
const clearance=2.35*scale-.32, front=1.24*scale+.32

export function localGate(x,z){
  return {side:c*(x-gateX)-s*(z-gateZ),depth:s*(x-gateX)+c*(z-gateZ)}
}
export function gateStep(p,x,z){
  let {side,depth}=localGate(x,z)
  if(depth>=front)return {x,z,crossed:false}
  const previous=localGate(p.x,p.z)
  if(Math.abs(side)>clearance){
    // Block on the front of a foot, or slide along its inside after entering.
    if(previous.depth>=front-1e-6) depth=front
    else side=Math.sign(side)*clearance
  }
  const crossed=previous.depth>0 && depth<=0 && Math.abs(side)<=clearance
  return {x:gateX+c*side+s*depth,z:gateZ-s*side+c*depth,crossed}
}
