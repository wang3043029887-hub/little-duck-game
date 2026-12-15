import * as T from 'three'

// FastWalk alternates feet every five frames at 24 fps. Leave each pair
// in world space so turning doesn't drag the old bubbles around the duck.
const step = 5/24
const lifetime = .41
function puffMap(){
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  const shade = ctx.createRadialGradient(25,19,3,32,32,30)
  shade.addColorStop(0,'#fffef5')
  shade.addColorStop(.6,'#fff8e1ed')
  shade.addColorStop(.9,'#ffefd3bc')
  shade.addColorStop(1,'#fff9eb00')
  ctx.fillStyle = shade
  ctx.fillRect(0,0,64,64)
  ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.ellipse(21,17,6,3,-.65,0,2*Math.PI)
  ctx.fill()
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function createPuffs(scene){
  const map = puffMap()
  const pool = Array.from({length:6},()=>{
    const sprite = new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
    sprite.name = 'FootstepPuff'
    sprite.visible = false
    scene.add(sprite)
    return {sprite,age:lifetime,velocity:new T.Vector3()}
  })
  let next = 0, foot = 1, untilStep = 0
  function reset(){
    untilStep = 0
    foot = 1
    for(const p of pool){
      p.age = lifetime
      p.sprite.visible = false
    }
  }
  function update(dt,fast,position,dir){
    if(!fast) {
      untilStep = 0
      foot = 1
    } else {
      untilStep -= dt
      if(untilStep<=0){
        for(const small of [false,true]){
          const p = pool[next]
          next = (next+1)%pool.length
          const side = foot*(small ? .24 : .14)
          p.sprite.position.copy(position).addScaledVector(dir,small ? -.35 : -.19)
          p.sprite.position.x += dir.z*side
          p.sprite.position.z -= dir.x*side
          p.sprite.position.y += small ? .105 : .065
          p.velocity.set(.25*foot*dir.z,small ? .52 : .31,-.25*foot*dir.x)
          p.velocity.addScaledVector(dir,1.7)
          p.age = 0
          p.size = small ? .105 : .175
        }
        untilStep += step
        foot *= -1
      }
    }
    for(const p of pool){
      if(p.age>=lifetime) continue
      p.age += dt
      const t = Math.min(1,p.age/lifetime)
      p.sprite.visible = t<1
      p.sprite.position.addScaledVector(p.velocity,dt)
      p.sprite.scale.setScalar(p.size*Math.min(1,.35+t*5)*(1-.55*t*t))
      p.sprite.material.opacity = 1-T.MathUtils.smoothstep(t,.38,1)
    }
  }
  return {update,reset}
}
