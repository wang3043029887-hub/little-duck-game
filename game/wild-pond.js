import * as T from 'three'
import {carve,daisy,leaf,mould} from './wild-craft.js'
import {hillside} from './wild-trails.mjs?v=1'

const {sin,cos,PI}=Math
const tau=PI*2
const soften=x=>Math.sign(x)*Math.abs(x)**.642

// Flatten the top and shear the two sides differently. Turning a boulder
// changes which of its faces is undercut and where the next shelf can nest.
const crag=mould(13,8,(x,y,z)=>[
  soften(x)*(1-.129*y)+.124*y+.085*z,
  soften(y)+.165*x-.084*z+.121*x*z,
  soften(z)*(1-.091*y)-.062*x-.055*x*y+.052*sin(5*x+7*y)
])
const pebble=mould(10,6,(x,y,z)=>[x*(1-.12*y),y+.16*x*z+.085*x,z*(1-.22*x)])

function cliffs(k){
  const hues=[0x989487,0xb7afa0,0x8e928b,0xa19e90,0xc0b6a2,0x7d8b88]
  // The back wall closes the view from the trail above the spring. The two
  // flanks have different bedding planes, with wet ledges just above the pool.
  for(const [x,y,z,w,h,d,a,tint] of [
    [19,2.51,-34.52,2.15,1.76,.81,.06,2],
    [17.42,3.83,-34.58,.79,.77,.71,.22,1],
    [17.11,2.7,-34.01,1.15,.74,.83,-.18,0],
    [17.24,1.44,-33.73,1.21,.83,.96,.1,2],
    [16.1,2.84,-34.27,.74,.89,.76,-.38,3],
    [15.57,2.01,-34.09,.78,.74,.91,-.16,1],
    [16.26,1.42,-33.3,.93,.72,.71,.37,0],
    [16.16,1.04,-32.68,.61,.36,.51,-.38,3],
    [17.08,1.12,-32.69,.54,.43,.46,.25,5],
    [20.4,3.83,-34.64,.82,.9,.74,-.26,0],
    [20.98,2.9,-34.29,.97,.95,.87,-.32,1],
    [21.07,1.73,-33.81,1.13,.92,.83,.29,3],
    [21.57,1.1,-32.88,.87,.55,.56,.42,5],
    [22.27,2.64,-34.49,.91,.69,.76,-.26,2],
    [22.6,1.98,-34.04,.72,.62,.77,.11,4],
    [22.73,1.23,-33.55,.73,.52,.71,.06,3],
    [20.86,1.04,-32.78,.48,.35,.49,-.12,4]
  ])k.add(crag,hues[tint],x,y,z,w,h,d,a)
  for(let i=0;i<44;i++){
    const a=i*PI/22
    if(Math.abs(cos(a))<.41 || sin(a)<-.58)continue
    const x=19+4.91*cos(a),z=-30.5+3.78*sin(a)
    const r=.14+.2*(1+cos(i*3.64))
    k.add(pebble,hues[i%5],x,hillside(x,z)-.05,z,r,r*.63,r*.77,a)
    if(r>.39)k.add(pebble,hues[(i+2)%5],x-r*.77*sin(a),.94,z+r*.77*cos(a),r*.44,r*.27,r*.39,-a)
  }
  const wall=k.finish()
  const {position:p,normal:n,color:c}=wall.geometry.attributes
  const shade=new T.Color(),moss=new T.Color(0x7fa657),wet=new T.Color(0x628080)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const stripes=.14*sin(x*3+z*4)+.16*sin(x*7-y*2)
    const cap=T.MathUtils.smoothstep(n.getY(i)+stripes,.28,.681)
    shade.fromBufferAttribute(c,i)
    shade.lerp(wet,.61*(1-T.MathUtils.smoothstep(y,.96,1.89)))
    shade.lerp(moss,cap*T.MathUtils.smoothstep(y,1.22,1.65))
    shade.multiplyScalar(1+.042*sin(y*16+x*2-z))
    c.setXYZ(i,shade.r,shade.g,shade.b)
  }
  return wall
}

function fringe(k,wall){
  // Only at construction time, root the grasses in the actual sloped faces
  // and trace the front of the ledges for the little trailing ferns.
  const ray=new T.Raycaster()
  function ledge(x,z){
    ray.ray.origin.set(x,7,z)
    ray.ray.direction.set(0,-1,0)
    return ray.intersectObject(wall,false)[0]?.point.y
  }
  for(const [x,y,z,size] of [
    [17.13,4.33,-34.14,.69],[16.32,3.52,-34.03,.62],[15.49,2.57,-33.65,.75],
    [16.4,1.87,-32.93,.49],[17.05,1.3,-32.38,.81],[20.53,4.51,-34.18,.5],
    [21.3,3.55,-33.92,.75],[21.65,2.4,-33.59,.77],[22.57,2.45,-33.84,.54],
    [21.58,1.43,-32.47,.49],[22.05,.91,-32.15,.94],[15.5,.92,-31.57,1.04],
    [14.82,.95,-28.64,.64],[23.48,.91,-29.12,.79]
  ]){
    const base=y>1?(ledge(x,z)??y)-.029:y
    const cluster=k.at(x,base,z,x,0,0,size)
    for(let j=0;j<7;j++){
      const frond=cluster.at(0,0,0,j*2.4,.29+.19*(j%5))
      frond.add(leaf,[0x5c904e,0x8cae5e,0x629b68][j%3],0,.255,0,.126,.4,.102)
    }
  }
  for(const [x,z,count] of [[17.58,-34.31,6],[16.21,-34.18,5],[16.7,-33.23,4],
    [20.51,-34.31,7],[21.62,-34.02,6],[22.4,-34.19,4]]){
    const top=ledge(x,z)
    if(!top)continue
    let last
    for(let j=0;j<count;j++){
      const u=x+.089*sin(x+1.3*j),v=top-.096-j*.145
      ray.ray.origin.set(u,v,-31.1)
      ray.ray.direction.set(0,0,-1)
      const face=ray.intersectObject(wall,false)[0]?.point
      if(!face)continue
      const d=face.z+.022,s=j%2?1:-1
      if(last&&Math.abs(last[2]-d)<.31)k.bar(0x608444,last,[u,v,d],.017)
      k.add(leaf,j%2?0x5e9151:0x9bbd62,u+.065*s,v-.037,d,.079,.14,.104,0,-.27,-2.12*s)
      if(j===1)daisy(k.at(u-.075*s,v,d+.053,.13*s,-.28),.086,0xffefcc,5)
      last=[u,v,d]
    }
  }
  const rush=mould(8,6,(x,y,z)=>[x,soften(y),z])
  for(const [x,z] of [[15.46,-31.6],[22.14,-32.13],[23.45,-29.24]]){
    for(let i=0;i<3;i++){
      const stem=k.at(x+.15*(i-1),.905,z+.085*sin(i),0,0,(1-i)*.184)
      const h=.66+.098*cos(i*2.3+x)
      stem.cylinder(0x658d51,0,h*.5,0,.015,h)
      stem.add(rush,0xaf7141,0,h,0,.049,.145,.049)
      stem.cylinder(0xe5b574,0,h+.145,0,.011,.072)
    }
  }
}

function lilies(k){
  const pad=new T.LatheGeometry([[0,0],[.91,0],[1,.024],[.982,.055],[.68,.038],[0,.029]]
    .map(p=>new T.Vector2(...p)),28,.19,tau-.38)
  const p=pad.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),a=Math.atan2(x,z)
    const curl=(.021*sin(4*a)+.019*cos(7*a))*(x*x+z*z)
    p.setY(i,p.getY(i)+curl)
  }
  pad.computeVertexNormals()
  const petal=mould(9,6,(x,y,z)=>[x*(.84-.34*y),y,.52*z-.57*x*x-.36*y*y])
  for(const [x,z,r] of [[16.2,-30,.47],[15.53,-29.5,.29],[16.8,-29.53,.265],
    [21.8,-29.7,.52],[22.33,-30.44,.32],[21.25,-28.98,.294]]){
    const plant=k.at(x,.952,z,1.21*x,0,0,r)
    plant.add(pad,0x436f55,0,-.02,0,1.013,.57,1.013)
    plant.add(pad,r<.4?0x67a26b:0x4e946a,0,0,0)
    for(let j=0;j<7;j++){
      const a=.55+.84*j
      plant.bar(0x8cb56a,[0,.04,0],[.78*sin(a),.046,.78*cos(a)],.01)
    }
    if(r<.4)continue
    for(const [n,offset,radius,y,lean,w,h,colour] of [
      [9,0,.32,.203,1.09,.163,.332,0xffcabe],
      [7,.37,.216,.274,.691,.145,.294,0xfb8f9a]
    ]){
      for(let j=0;j<n;j++){
        const a=j*tau/n+offset
        plant.add(petal,colour,sin(a)*radius,y,cos(a)*radius,w,h,.135,a,lean+.067*sin(j*2))
      }
    }
    plant.bead(0xffc960,0,.326,0,.165)
    for(let j=0;j<7;j++)plant.bead(0xffdf86,.108*sin(j*tau/7),.435,.108*cos(j*tau/7),.041)
  }
}

export function springBank(group){
  const wall=cliffs(carve(group,'听泉潭 · 青苔石阶'))
  const plants=carve(group,'听泉潭 · 蒲草与睡莲')
  fringe(plants,wall)
  lilies(plants)
  const foliage=plants.finish()
  foliage.userData.lowCover=true
  return foliage
}
