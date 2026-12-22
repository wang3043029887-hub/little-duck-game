import * as T from 'three'
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js'

function paint(geometry,hex){
  const color=new T.Color(hex)
  const data=new Float32Array(geometry.attributes.position.count*3)
  for(let i=0;i<data.length;i+=3)color.toArray(data,i)
  geometry.setAttribute('color',new T.BufferAttribute(data,3))
  return geometry
}

const timber=0x823e24, gold=0xffae37, teal=0x238481
const box=(w,h,d)=>new T.BoxGeometry(w,h,d)
const disk=(r,d)=>new T.CylinderGeometry(r,r,d,24).rotateX(Math.PI/2)
const profile=points=>new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),32)

// The lane is lit from behind. Give the plaster a warm edge and a soft band
// of shade beneath the overhang, baked into the shared tower geometry.
function plaster(){
  const wall=paint(new T.CylinderGeometry(1.3,2,8,40,20),0xffebc2)
  const {position,normal,color}=wall.attributes
  const shade=new T.Color(0xb56441),sun=new T.Color(0xffefc2)
  for(let i=0;i<position.count;i++){
    const y=position.getY(i)+4
    const overhang=T.MathUtils.smoothstep(y,6.85,7.82)
    const sideLight=T.MathUtils.smoothstep(normal.getX(i),-.91,.86)
    const tint=shade.clone().lerp(sun,(.28+.72*sideLight)*(1-.78*overhang))
    color.setXYZ(i,tint.r,tint.g,tint.b)
  }
  return wall.translate(0,4,0)
}

function tower(){
  const parts=[
    plaster(),
    paint(new T.CylinderGeometry(2.04,2.16,.74,32),0xc57b59).translate(0,.29,0),
    paint(new T.CylinderGeometry(1.75,1.78,.15,32),teal).translate(0,3.86,0),
    paint(new T.CylinderGeometry(1.71,1.74,.09,32),gold).translate(0,4.02,0),
    paint(new T.CylinderGeometry(1.42,1.42,.38,32),timber).translate(0,7.8,0),
    paint(profile([[1.32,7.86],[1.98,7.9],[2.02,8.02],[1.88,8.1],[1.42,8.4],
      [1.17,8.86],[.92,9.19],[.49,9.52],[.18,9.92],[0,10]]),teal),
    paint(new T.TorusGeometry(1.96,.065,5,32).rotateX(Math.PI/2),gold).translate(0,8.02,0),
    paint(new T.SphereGeometry(.26,12,8),gold).translate(0,10.03,0),
    paint(disk(.22,1.32),timber).translate(0,8.3,1.68)
  ]
  const window=mergeGeometries([
    paint(disk(.54,.19),0xd58a4b),
    paint(disk(.47,.21),timber),
    paint(disk(.38,.05),0xffbf46).translate(0,0,.11),
    paint(box(.075,.8,.055),timber).translate(0,0,.15),
    paint(box(.8,.075,.055),timber).translate(0,0,.15)
  ])
  for(const a of [-1.2,0,1.2]){
    parts.push(window.clone().translate(0,5.95,1.47).rotateY(a))
  }
  for(const a of [-.77,.77]){
    parts.push(window.clone().translate(0,2.35,1.8).rotateY(a))
  }
  for(let i=0;i<9;i++){
    const y=4.23+(i*.83)%3
    parts.push(paint(box(.23+.14*(i%2),.13,.07),0xd99363)
      .translate(0,y,2-.0875*y).rotateY(i*2.42))
  }
  return mergeGeometries(parts)
}

function wheel(){
  // Give the cloth a little belly between the two tapered frame rails.
  const cloth=new T.PlaneGeometry(1,1,6,5)
  const p=cloth.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)+.5,v=p.getY(i)+.5
    p.setXYZ(i,u*(.48+.5*v),1.05+2.6*v,.11*Math.sin(u*Math.PI)*Math.sin(v*Math.PI))
  }
  cloth.computeVertexNormals()
  const sail=mergeGeometries([
    paint(cloth,0xfff5cf),
    paint(box(.15,3.76,.14),timber).translate(0,1.88,0),
    paint(box(.08,2.66,.09).rotateZ(-Math.atan2(.5,2.6)),timber).translate(.73,2.35,0),
    paint(box(.54,.09,.09),timber).translate(.25,1.05,0),
    ...[1.7,2.35,3].map(y=>{
      const w=.48+.5*(y-1.05)/2.6
      return paint(box(w,.061,.07),0xdb9e5e).translate(w/2,y,.107)
    }),
    paint(box(1.08,.12,.11),timber).translate(.48,3.65,0)
  ])
  return mergeGeometries([
    ...[0,1,2,3].map(i=>sail.clone().rotateZ(i*Math.PI/2)),
    paint(disk(.45,.32),timber),
    paint(new T.SphereGeometry(.32,16,8),gold).translate(0,0,.16)
  ])
}

export function makeMill(group,x,y,z){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  // Keep the hilltop silhouette legible through the street's denser ground haze.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <fog_vertex>',
      '#include <fog_vertex>\n#ifdef USE_FOG\nvFogDepth *= .62;\n#endif')
  }
  const mill=new T.Mesh(tower(),mat)
  mill.position.set(x,y,z)
  mill.rotation.y=Math.atan2(-x,-z)
  group.add(mill)
  const rotor=new T.Mesh(wheel(),mat)
  rotor.position.set(0,8.3,2.34)
  rotor.rotation.z=.69
  mill.add(rotor)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  return dt=>{
    if(!reduced.matches)rotor.rotation.z-=dt*.24
  }
}
