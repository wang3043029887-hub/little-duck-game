import * as T from 'three'

// Bake the two webbed prints once, including the soft pool of light at the heel.
function footprintTexture(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=288
  const ctx=canvas.getContext('2d')
  ctx.scale(4,4)
  ctx.save()
  ctx.translate(36,58)
  ctx.scale(1,.21)
  const pool=ctx.createRadialGradient(0,0,0,0,0,35)
  pool.addColorStop(0,'#fff8cbeb')
  pool.addColorStop(.42,'#ffc25891')
  pool.addColorStop(1,'#ff962600')
  ctx.fillStyle=pool
  ctx.fillRect(-36,-36,72,72)
  ctx.restore()
  const foot=new Path2D('M-6 9 Q-8 4 -12 -1 C-16 -7 -11 -11 -7 -7 Q-4 -4 -4 -9 C-3 -17 3 -17 4 -9 Q4 -4 7 -7 C11 -11 16 -7 12 -1 Q8 4 6 9 C4 15 -4 15 -6 9Z')
  for(const [x,y,angle] of [[21,38,-.34],[50,24,.24]]){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.lineJoin='round'
    ctx.translate(0,2)
    ctx.strokeStyle='#743516ac'
    ctx.lineWidth=7
    ctx.stroke(foot)
    ctx.translate(0,-2)
    ctx.strokeStyle='#fff7d8'
    ctx.lineWidth=5
    ctx.stroke(foot)
    const honey=ctx.createLinearGradient(0,-12,0,14)
    honey.addColorStop(0,'#ffe475')
    honey.addColorStop(.6,'#ffad30')
    honey.addColorStop(1,'#f57723')
    ctx.fillStyle=honey
    ctx.fill(foot)
    ctx.restore()
  }
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

export function walkMarker(plaza){
  const group=new T.Group()
  group.visible=false
  plaza.add(group)
  const ink=new T.SpriteMaterial({map:footprintTexture(),depthWrite:false,fog:false})
  const prints=new T.Sprite(ink)
  prints.center.set(.5,14/72)
  const wave=new T.Mesh(new T.RingGeometry(.44,.5,64),new T.MeshBasicMaterial({
    color:0xffe3a0,transparent:true,depthWrite:false,fog:false
  }))
  wave.rotation.x=-Math.PI/2
  group.add(prints,wave)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const screenPoint=new T.Vector3()
  let time=0
  return {
    set(point){
      group.visible=!!point
      if(point)group.position.set(point.x,point.y+.025,point.z)
      time=0
    },
    update(camera,dt,player){
      if(!group.visible)return
      time+=dt
      const point=group.position
      // Anchor at street level, but keep the toes readable at shallow camera angles.
      const depth=-screenPoint.copy(point).applyMatrix4(camera.matrixWorldInverse).z
      const pixels=T.MathUtils.clamp(48-depth*.64,32,44)*T.MathUtils.clamp(innerWidth/480,.8,1)
      const size=pixels*2*depth/(camera.projectionMatrix.elements[5]*innerHeight)
      const arrival=T.MathUtils.smoothstep(Math.hypot(point.x-player.x,point.z-player.z),.16,.78)
      const t=reduced.matches?1:Math.min(1,time/.62)
      ink.opacity=arrival
      prints.scale.setScalar(size*(.78+.22*T.MathUtils.smoothstep(t,0,.22)))
      wave.visible=t<1
      wave.scale.setScalar(size*(.68+1.18*(1-(1-t)**3)))
      wave.material.opacity=.82*arrival*(1-t)**2
      screenPoint.copy(point).project(camera)
      screenPoint.y+=pixels*.6/innerHeight
      return screenPoint
    }
  }
}
