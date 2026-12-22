import * as T from './vendor/three.module.min.js'

// Keep the handle in the animated palm. Only the float belongs to the water.
export function createFishingRig(scene,player,mixer,center){
  const rod=new T.Group(), waterGear=new T.Group(), bobber=new T.Group()
  rod.name='FishingRod'
  rod.visible=waterGear.visible=false
  scene.add(waterGear)
  waterGear.add(bobber)

  const wood=0xab5c2f,grip=0x4b3028,brass=0xffb440,red=0xeb473b,cream=0xfff4cf
  const materials=new Map()
  function part(parent,geometry,color,x,y,z){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.52}))
    const mesh=new T.Mesh(geometry,materials.get(color))
    mesh.position.set(x,y,z)
    mesh.castShadow=true
    parent.add(mesh)
    return mesh
  }
  const length=1.34
  function section(start,end,r1,r2,color){
    part(rod,new T.CylinderGeometry(r2,r1,end-start,12),color,0,(start+end)/2,0)
  }
  section(-.145,.245,.03,.028,grip)
  section(.245,length,.022,.009,wood)
  for(const h of [-.14,.111,.229])section(h,h+.018,.033,.033,brass)
  section(.75,.778,.02,.02,brass)
  section(length-.044,length,.013,.013,red)
  // Reel and hub just beyond the wing, underneath the shaft.
  part(rod,new T.CylinderGeometry(.054,.054,.05,20),grip,0,.172,.062).rotation.z=Math.PI/2
  part(rod,new T.CylinderGeometry(.037,.037,.055,20),brass,0,.172,.062).rotation.z=Math.PI/2
  const top=new T.SphereGeometry(.078,20,12,0,2*Math.PI,0,Math.PI/2)
  part(bobber,top,red,0,0,0)
  part(bobber,top,cream,0,0,0).rotation.x=Math.PI
  part(bobber,new T.CylinderGeometry(.01,.012,.066,10),grip,0,.096,0)
  const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),
    new T.LineBasicMaterial({color:0xfff9df}))
  line.frustumCulled=false
  const ripple=new T.Mesh(new T.RingGeometry(.92,1,36),
    new T.MeshBasicMaterial({color:0xfff9db,transparent:true,depthWrite:false}))
  ripple.rotation.x=-Math.PI/2
  waterGear.add(line,ripple)

  // A darting silhouette just below the float, drawn over the opaque water.
  const fish=new T.Group()
  const ink=new T.MeshBasicMaterial({color:0x105963,transparent:true,opacity:.53,depthWrite:false})
  const body=new T.Mesh(new T.SphereGeometry(1,14,8),ink)
  body.scale.set(.24,.009,.093)
  const tail=new T.Mesh(new T.ConeGeometry(.096,.16,3),ink)
  tail.rotation.z=-Math.PI/2
  tail.scale.set(.05,1,1)
  tail.position.x=-.274
  fish.add(body,tail)
  const spray=new T.Group()
  const bead=new T.SphereGeometry(.027,8,6),foam=new T.MeshBasicMaterial({color:0xe7fffc})
  for(let i=0;i<9;i++)spray.add(new T.Mesh(bead,foam))
  waterGear.add(fish,spray)
  const wings=[-1,1].map(sign=>{
    const side=sign<0?'L':'R'
    const hand=player.getObjectByName(side+'_Hand')
    function lift(bone,tilt,angle){
      const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,0,angle))
      return new T.QuaternionKeyframeTrack(side+'_'+bone+'.quaternion',[0],q.toArray())
    }
    const clip=new T.AnimationClip('Fish'+side,1,[
      lift('UpperWing',-sign*.30,.72),lift('ForeWing',0,.42)
    ])
    return {hand,sign,action:mixer.clipAction(clip)}
  })
  const up=new T.Vector3(0,1,0),aim=new T.Vector3(),tip=new T.Vector3()
  const rotation=new T.Quaternion(),across=new T.Vector3(),down=new T.Vector3(),basis=new T.Matrix4()
  const target=new T.Vector3(), origin=new T.Vector3()
  let wing=null
  function hold(afloat,pond){
    if(wing)return wing.action
    const {x,z}=player.position
    const inward=z>center(x)?-1:1
    // Cast diagonally so the float stays to one side of the duck in the shore view.
    if(afloat){
      const yaw=player.rotation.y
      wing=wings[inward*Math.cos(yaw)<0?0:1]
      aim.set(.55,0,wing.sign*.88).applyQuaternion(player.quaternion)
      const fx=x+aim.x*1.38
      target.set(fx,0,T.MathUtils.clamp(z+aim.z*1.56,center(fx)-1.94,center(fx)+1.94))
    }else{
      if(pond){
        const a=Math.atan2(z+30.5,x-19)+.77
        target.set(19+2.72*Math.cos(a),.937,-30.5+1.75*Math.sin(a))
      }else{
        const fx=x+(x>.9?1:-1)*2
        target.set(fx,0,T.MathUtils.clamp(z+inward*2.71,center(fx)-1.83,center(fx)+1.83))
      }
      aim.set(target.x-x,0,target.z-z)
      if(aim.lengthSq()<.1)aim.x=1
      aim.normalize().multiplyScalar(1.36)
      const side=aim.x*aim.z>0?-1:1
      player.rotation.y=Math.atan2(-aim.z,aim.x)-side*.46
      wing=wings[side<0?0:1]
    }
    wing.hand.add(rod)
    rod.position.set(.014,-.017,wing.sign*.017)
    rod.visible=waterGear.visible=true
    origin.set(x,target.y,z)
    return wing.action
  }
  // Run after the mixer, the boat's bob and the feet's terrain adjustment.
  function update(time,cast,bite,motion){
    if(!wing)return
    if(!cast){
      rod.removeFromParent()
      rod.visible=waterGear.visible=false
      wing=null
      return
    }
    const bob=.019*Math.sin(time*6)
    aim.y=.81+bob+(bite?.096*Math.sin(time*17):0)+motion.strain*.34+(1-motion.cast)*.85
    // Local +Y points along the rod, +Z points down toward the reel.
    tip.copy(aim).normalize()
    across.crossVectors(up,tip).normalize()
    basis.makeBasis(across,tip,down.crossVectors(across,tip))
    wing.hand.getWorldQuaternion(rotation)
    rod.quaternion.setFromRotationMatrix(basis).premultiply(rotation.invert())
    rod.localToWorld(tip.set(0,length,0))
    const f=bobber.position
    f.lerpVectors(origin,target,motion.cast*(1-motion.pull*.44))
    if(bite)f.x+=Math.sin(time*5)*.13
    f.y=target.y+(bite?-.032+.009*Math.sin(time*17):.065+bob)
    f.y+=(1-motion.cast)*(.83+2.8*motion.cast)
    ripple.visible=motion.cast===1
    ripple.position.set(f.x,target.y+.013,f.z)
    ripple.scale.setScalar(.17+.25*(time%1))
    ripple.material.opacity=.7*(1-time%1)
    fish.visible=motion.swim&&motion.cast===1
    spray.visible=motion.swim&&bite
    if(fish.visible){
      const a=time*(bite?4:2.2),r=bite?.136:.48
      const x=f.x+r*Math.sin(a),z=f.z+r*.72*Math.cos(a)
      fish.position.set(x,target.y+.011,motion.pond?z:T.MathUtils.clamp(z,center(x)-2.04,center(x)+2.04))
      fish.rotation.y=a+.17*Math.sin(time*13)
      tail.rotation.y=.38*Math.sin(time*18)
    }
    if(spray.visible){
      spray.position.set(f.x,target.y,f.z)
      spray.children.forEach((drop,i)=>{
        const t=(time*1.86+i*.39)%1
        drop.position.set(.36*t*Math.sin(i*2.4),1.14*t*(1-t),.29*t*Math.cos(i*2.4))
        drop.scale.setScalar(1-t*t)
      })
    }
    const vertices=line.geometry.attributes.position
    vertices.setXYZ(0,tip.x,tip.y,tip.z)
    vertices.setXYZ(1,f.x,f.y+.129,f.z)
    vertices.needsUpdate=true
  }
  return {hold,update}
}
