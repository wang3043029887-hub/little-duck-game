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
  let wing=null
  function hold(afloat){
    if(wing)return wing.action
    const {x,z}=player.position,yaw=player.rotation.y
    const inward=z>center(x)?-1:1
    // The duck faces +X. Pick once at cast time so the rod cannot swap hands mid-shot.
    wing=wings[inward*Math.cos(yaw)<0?0:1]
    wing.hand.add(rod)
    rod.position.set(.014,-.017,wing.sign*.017)
    rod.visible=waterGear.visible=true
    aim.set(afloat?.55:-1.25*inward*Math.sin(yaw),0,wing.sign*(afloat?.88:.74+.4*Math.abs(Math.cos(yaw))))
    aim.applyQuaternion(player.quaternion)
    const fx=x+aim.x*1.38
    const fz=afloat ? z+aim.z*1.56 : z+inward*2.28
    bobber.position.set(fx,0,T.MathUtils.clamp(fz,center(fx)-1.94,center(fx)+1.94))
    return wing.action
  }
  // Run after the mixer, the boat's bob and the feet's terrain adjustment.
  function update(time,cast,bite){
    if(!wing)return
    if(!cast){
      rod.removeFromParent()
      rod.visible=waterGear.visible=false
      wing=null
      return
    }
    const bob=.019*Math.sin(time*6)
    aim.y=.81+bob+(bite?.045*Math.sin(time*17):0)
    // Local +Y points along the rod, +Z points down toward the reel.
    tip.copy(aim).normalize()
    across.crossVectors(up,tip).normalize()
    basis.makeBasis(across,tip,down.crossVectors(across,tip))
    wing.hand.getWorldQuaternion(rotation)
    rod.quaternion.setFromRotationMatrix(basis).premultiply(rotation.invert())
    rod.localToWorld(tip.set(0,length,0))
    const f=bobber.position
    f.y=bite?-.032+.009*Math.sin(time*17):.065+bob
    ripple.position.set(f.x,.013,f.z)
    ripple.scale.setScalar(.17+.25*(time%1))
    ripple.material.opacity=.7*(1-time%1)
    const vertices=line.geometry.attributes.position
    vertices.setXYZ(0,tip.x,tip.y,tip.z)
    vertices.setXYZ(1,f.x,f.y+.129,f.z)
    vertices.needsUpdate=true
  }
  return {hold,update}
}
