import {bend} from './gate-path.mjs'
import {wheelPixels} from './controls.mjs?v=27'

const clamp=(value,min,max)=>Math.max(min,Math.min(value,max))

// WheelEvent can report pixels, lines or pages. Keep a single large notch
// from moving straight from the widest shot to a close-up.
export function wheelDistance(distance,event,height){
  const pixels=wheelPixels(event,height)
  return clamp(distance*Math.exp(pixels*.0014),.46,1.38)
}

const follow=offset=>offset*.66
const cameraLimit=2.3

// The camera can hit the edge of the street before the drag reaches its
// normal limit. Discard that excess input so reversing works immediately.
function limitOrbit(p,value){
  const base=follow(p.x-bend(p.z))
  return clamp(value,Math.max(-1.4,-cameraLimit-base),Math.min(1.4,cameraLimit-base))
}

function ease(value,goal,dt,rate=12){
  const remaining=(value-goal)*Math.exp(-rate*dt)
  return Math.abs(remaining)<.0005 ? goal : goal+remaining
}

export function createTownView(){
  let orbit=0,resetting=false,zoom=1,zoomGoal=1
  return {
    drag(p,dx){
      // Move the camera left of the duck to look right. Apply each delta
      // once, including a quick flick that starts and ends between frames.
      resetting=false
      orbit=limitOrbit(p,orbit-dx*6)
    },
    wheel(event,height){zoomGoal=wheelDistance(zoomGoal,event,height)},
    reset(){resetting=true;zoomGoal=1},
    update(p,dt){
      orbit=limitOrbit(p,resetting?ease(orbit,0,dt):orbit)
      if(!orbit)resetting=false
      zoom=ease(zoom,zoomGoal,dt)
    },
    get orbit(){return orbit},
    get zoom(){return zoom},
    get zooming(){return zoom!==zoomGoal}
  }
}

export function frameTown(camera,p,orbit,approach,zoom){
  const distance=5.15+2.86*approach
  const offset=p.x-bend(p.z)
  const side=clamp(follow(offset)+orbit,-cameraLimit,cameraLimit)
  // Dolly towards the duck on the original sightline. Pulling back follows
  // the lane instead, so the camera stays clear of houses on a bend.
  const x=zoom<1?p.x+(bend(p.z+distance)+side-p.x)*zoom:bend(p.z+distance*zoom)+side
  const pivot=p.y+.61
  const height=1.52+.29*approach
  camera.position.set(x,pivot+(height-pivot)*zoom,p.z+distance*zoom)
  // The wide shot centres the arch. At close range keep both feet in frame.
  const framing=Math.min(1,zoom*zoom*zoom)
  const aimX=bend(p.z)+(offset*.82-.65)*(1-approach)
  const targetX=p.x+(aimX-p.x)*framing
  camera.lookAt(targetX,pivot+(.97+approach*1.39-pivot)*framing,p.z)
  camera.updateMatrixWorld()
  // The street bends. Use the actual horizontal sightline, independent of tilt.
  return Math.atan2(x-targetX,camera.position.z-p.z)
}
