import * as T from 'three'

// The clip is fitted to the forehead beside the optional bow, following the head bone.
export function morningStar(duck){
  const group=new T.Group(),face=new T.Shape()
  const metal=new T.MeshStandardMaterial({color:0xffa63a,metalness:.24,roughness:.37})
  const enamel=new T.MeshStandardMaterial({color:0xffec81,roughness:.44,emissive:0x412009})
  const glint=new T.MeshBasicMaterial({color:0xfffbed})
  const points=Array.from({length:10},(_,i)=>{
    const a=Math.PI*.5+Math.PI*i/5,r=i%2?.039:.073
    return new T.Vector2(Math.cos(a)*r,Math.sin(a)*r)
  })
  for(const [i,p] of points.entries()){
    const prev=points[(i+9)%10],next=points[(i+1)%10]
    const a=p.clone().lerp(prev,.25),b=p.clone().lerp(next,.25)
    if(!i)face.moveTo(a.x,a.y)
    else face.lineTo(a.x,a.y)
    face.quadraticCurveTo(p.x,p.y,b.x,b.y)
  }
  face.closePath()
  const geometry=new T.ExtrudeGeometry(face,{depth:.013,bevelSize:.005,bevelThickness:.004,bevelSegments:2,curveSegments:5})
  const base=new T.Mesh(geometry,metal)
  const front=new T.Mesh(geometry,enamel)
  front.position.z=.013
  front.scale.setScalar(.82)
  const dot=new T.Mesh(new T.SphereGeometry(.008,10,6),glint)
  dot.position.set(-.012,.01,.032)
  group.add(base,front,dot)
  group.name='晨星发夹'
  group.visible=false
  group.position.set(.136,.747,.179)
  group.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(.63,.62,.46).normalize())
  group.rotateZ(.21)
  duck.updateMatrixWorld(true)
  duck.getObjectByName('Head').attach(group)
  return group
}
