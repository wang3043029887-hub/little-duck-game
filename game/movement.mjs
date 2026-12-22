// Rotate screen input around the vertical axis, ignoring camera pitch.
export function cameraMovement({x,z}, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  return {x:x*c+z*s, z:z*c-x*s}
}

// Models face local +X. The camera at yaw zero looks down -Z.
export function facingAngle({x,z}) {
  return Math.atan2(-z,x)
}

export function angleDelta(from,to) {
  return Math.atan2(Math.sin(to-from),Math.cos(to-from))
}
