import * as T from 'three'
import {hillside,onTrail,paths,poolRadius} from './wild-trails.mjs?v=1'

const {sin,cos,PI}=Math, tau=PI*2
function crown(pine){
  const geo=new T.SphereGeometry(1,18,12)
  const pos=geo.attributes.position, colors=[]
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const a=Math.atan2(z,x), t=(y+1)*.5
    const lobe=(1-y*y)*(.058*cos(7*a+.4*y)+.045*sin(a*4-y*5)+.032*sin(11*a+y*7))
    const s=(pine?1-y*.63:1-y*.17)*(1+lobe)
    pos.setXYZ(i,x*s,y+lobe*(pine?1.36:.55),z*s)
    const c=new T.Color(pine?0x72959b:0xa88c74).lerp(new T.Color(0xfffceb),Math.min(1,t*1.28+lobe))
    colors.push(c.r,c.g,c.b)
  }
  geo.computeVertexNormals()
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geo
}

// A curled petal rolls up at the edges and fans out at the outer tip. Its
// warmer root stays underneath the pollen dome even on a tilted blossom.
function bloom(near){
  const geo=new T.BufferGeometry(),vertices=[],colors=[],indices=[]
  function fan(angle,centre=false){
    const base=vertices.length/3,steps=near?10:6
    const ca=cos(angle),sa=sin(angle)
    for(let i=0;i<steps+Number(centre);i++){
      const rim=i<steps
      const u=rim?cos(i*tau/steps):0,v=rim?sin(i*tau/steps):0
      const x=centre?.346*u:.567+.54*u
      const z=centre?.346*v:.336*v*(1+.25*u)
      const y=centre?(rim?.147:.413):.074+.085*u+.091*u*u+.107*v*v+.014*sa
      vertices.push(x*ca-z*sa,y,x*sa+z*ca)
      if(centre)colors.push(1,rim?.409:.697,rim?.046:.113)
      else colors.push(1,.901+.086*u,.797+.167*u)
      if(centre&&rim)indices.push(base+steps,base+(i+1)%steps,base+i)
    }
    // Join opposing sides with a strip, keeping the extra dome vertex only
    // on the pollen. A close blossom now needs 58 triangles, a distant one 30.
    if(!centre)for(let i=0;i<steps/2;i++){
      if(i)indices.push(base+i,base+steps-i,base+steps-i-1)
      if(i+1<steps/2)indices.push(base+i,base+steps-i-1,base+i+1)
    }
  }
  for(let j=0;j<6;j++)fan(j*PI/3)
  fan(0,true)
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// A folded ribbon with a raised vein makes the flower beds less spiky. The
// eight triangles up close have the same cost as the old octahedral leaves.
function blade(near){
  const g=new T.BufferGeometry(),p=[0,-.12,-.26],indices=[]
  const sides=near?8:6
  for(let i=0;i<sides;i++){
    const a=tau*i/sides,y=-cos(a)
    p.push(-sin(a)*(.953-.136*y),y,.217+.449*y+.567*y*y)
    indices.push(0,i+1,1+(i+1)%sides)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function garden(scene,walks,shade){
  let seed=93843
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const pick=values=>values[Math.floor(random()*values.length)]
  const shapes={
    crown:crown(false),pine:crown(true),twig:new T.CylinderGeometry(.68,1,1,9),
    rock:new T.IcosahedronGeometry(1,1), berry:new T.SphereGeometry(1,8,6),
    leaf:blade(true),flower:bloom(true)
  }
  const distant={leaf:blade(false),flower:bloom(false),berry:new T.SphereGeometry(1,7,4)}
  // Group by region as well as shape, so distant flower beds can be culled in one go.
  // Softer shading across the tapered trunks and a little colour in the bark.
  const bark=shapes.twig.attributes.position, tint=[]
  for(let i=0;i<bark.count;i++){
    const a=Math.atan2(bark.getZ(i),bark.getX(i))
    const k=.95+.12*cos(a*4)+.08*sin(a*3)
    tint.push(k,k*.97,k*.88)
  }
  shapes.twig.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  const batches=new Map(), pose=new T.Object3D()
  // Keep the two near peach trees together, including their attached flowers.
  // When looking across the three lanes we can hide only those foreground trees.
  let foreground=false
  function part(type,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const key=type+':'+Math.floor((x+8)/20)+','+Math.floor((z+8)/20)+(foreground?':near':'')
    if(!batches.has(key))batches.set(key,{type,parts:[],foreground})
    pose.position.set(x,y,z)
    pose.scale.set(w,h,d)
    pose.rotation.set(rx,ry,rz,'YXZ')
    pose.updateMatrix()
    batches.get(key).parts.push([pose.matrix.clone(),new T.Color(c)])
  }
  function limb(c,r,x,y,z,dx,dy,dz){
    const length=Math.hypot(dx,dy,dz)
    part('twig',c,x+dx*.5,y+dy*.5,z+dz*.5,r,length,r,0,Math.atan2(-dz,dx),-Math.acos(dy/length))
  }
  const leaves=[0x80aa4e,0xa8bf58,0x669452,0x94bb55,0xc2ce69]
  const blush=[0xff9294,0xffb6af,0xffd4bc,0xfb858e,0xffb4a0]
  const stone=[0xa29a85,0xa6a08d,0xb8ad95,0xd7c5a9,0x939787]
  function bush(x,z,r,pink=false){
    const y=hillside(x,z)
    shade(x,z,r*1.5)
    const c=pink?blush:leaves
    part('crown',pick(c),x,y+.29*r,z,r,.81*r,r,0,x)
    for(let i=0;i<3;i++){
      const a=i*2.11+z
      part('berry',pick(c),x+r*.7*cos(a),y+.14*r,z+r*.73*sin(a),r*.54,r*.55,r*.55)
    }
    for(let j=0;j<6;j++){
      const a=random()*tau,d=random()*.65+.32
      part('berry',pink?0xfff3cb:pick([0xffae49,0xffdf79,0xffecb4]),x+cos(a)*r*d,y+r*(.3+Math.sqrt(1-d*d)*.82),z+sin(a)*r*d,.058*r,.074*r,.064*r)
    }
  }
  function rocks(x,z,r){
    const y=hillside(x,z)
    shade(x,z,r*1.43)
    part('rock',pick(stone),x,y+.06*r,z,r,r*(.46+.34*random()),r*.91,0,x,.08)
    if(r>.83)walks.block(x,z,r*.88+.19)
    for(let i=0;i<3;i++){
      const a=i*2.2+x
      const px=x+r*.83*cos(a),pz=z+r*.83*sin(a)
      part('rock',pick(stone),px,hillside(px,pz),pz,r*.38,r*.3,r*.38,0,a,.2)
    }
  }
  function tree(x,z,h,type='green'){
    foreground=Math.abs(x+18)<6&&z> -27&&z< -10
    const y=hillside(x,z), pine=type==='pine',pink=type==='pink',hero=type==='bell'
    const r=h*(pine?.213:hero?.41:.375)
    const trunk=hero?0xac673f:pink?0xa85e44:0xa6653d
    walks.block(x,z,h*.057+.24)
    shade(x-r*.34,z-r*.17,r*1.49,.62)
    shade(x,z,h*.18,.8)
    limb(trunk,h*.061,x,y-.42,z,.04*h,.62*h+.42,0)
    for(let i=0;i<4;i++){
      const a=i*1.57+x
      limb(trunk,h*.039,x,y+.15*h,z,cos(a)*.113*h,-.181*h,sin(a)*.113*h)
    }
    if(pine){
      const green=pick([[0x296e52,0x479950,0x7dbc56],[0x377e68,0x57a76d,0x8bc268],[0x4f8f39,0x7cb439,0xb6ce44]])
      for(let j=0;j<3;j++){
        const w=r*(1-j*.196)
        part('pine',green[j],x,y+h*(.44+.177*j),z,w,h*.221,w,0,x+j)
      }
    }else{
      const palette=pink?blush:hero?[0xefac27,0xffc740,0xffce4c,0xf49e17,0xffdc67]:leaves
      part('crown',palette[2],x+.015*h,y+.805*h,z,r*.78,h*.24,r*.72,0,x)
      for(let i=0;i<6;i++){
        const a=i*tau/6+x, dx=cos(a)*r*.62,dz=sin(a)*r*.62
        const lift=h*(.62+.14*random())
        limb(trunk,h*.037,x+.02*h,y+.35*h,z,dx,lift-h*.35,dz)
        const w=r*(.54+.19*random())
        part('crown',pick(palette),x+dx,y+lift,z+dz,w,w*.85,w*.92,0,a)
        for(let j=0;j<4;j++){
          const b=a-1.52+j*.91, u=w*(.22+.25*random())
          part('berry',pick(palette),x+dx+.75*w*cos(b),y+lift+w*(random()-.54),z+dz+.75*w*sin(b),u,.93*u,u)
        }
        if(pink||hero)for(let j=0;j<10;j++){
          const b=a+random()*2-1,t=random()*1.35-.86
          part('flower',hero?0xfff490:0xfffaf5,x+dx+w*cos(b)*cos(t)*1.09,y+lift+w*.87*sin(t),z+dz+w*sin(b)*cos(t),w*.09,w*.09,w*.09,PI*.5-t,PI*.5-b,j)
        }
      }
    }
    if(h>3.8)bush(x+h*.064,z-.33,.45+random()*.34)
    foreground=false
  }

  function patch(x,z,r,colour){
    if(onTrail(x,z,1.15)||poolRadius(x,z)<1.03)return
    shade(x,z,r*1.3,.34)
    for(let j=0;j<8;j++){
      const a=j*2.4,d=r*.27*Math.sqrt(j)
      const u=x+d*sin(a),v=z+d*cos(a),y=hillside(u,v),s=r*(.46+.53*random())
      for(let k=0;k<3;k++){
        part('leaf',pick(leaves),u,y+s*.13,v,s*.09,s*.39,s*.076,.56+k*.21,a+k*2)
      }
      if(j>4)continue
      const h=s*(.39+.33*random()),w=s*(.13+.12*random())
      part('leaf',0x649832,u,y+h*.46,v,.018,h*.55,.018)
      part('flower',colour,u,y+h,v,w,w,w,.58+random()*.68,a*.82-1.6,.3*random())
    }
  }
  // Leave a continuous sight line from the lawn through the open saddle.
  for(const [x,z,h,t] of [
    [-7,-17.8,4.8],[-10.1,-17.1,3.4],[-13.3,-20,5.1,'pink'],
    [7.1,-17,4.7],[10,-16.8,3.2],[13.7,-19,5.6,'pine'],
    [-5.1,-25,5,'pine'],[-6.8,-26,3.7,'pine'],[7.4,-27,4.4,'pine'],
    [-7.8,-32,5.1,'pine'],[5.3,-34,4.9,'pine'],[7.9,-35,3.5,'pine'],
    [-6.8,-38,3.6,'pine'],[8,-40,3.9,'pine'],[-2.1,-48.8,6.1,'bell'],
    [-12,-28,4.8,'pink'],[-15,-30.8,5.5,'pink'],[-18.8,-35.3,4.8,'pink'],
    [-21,-31,6.2,'pink'],[-23.6,-27,4.9,'pink'],[-19.9,-22.8,4.7,'pink'],
    [-16.4,-21.6,3.4,'pink'],[-24,-19,5.2],[-27,-31,5.3,'pink'],
    [12,-29,5.7,'pine'],[10.4,-31.3,4.1,'pine'],[24,-21,4.5],
    [22.7,-34.6,4.7,'pine'],[15.5,-35.7,4.1,'pine'],[18.4,-36.6,4.9,'pine'],
    [24.6,-34.2,3.6,'pine'],[11,-18,3.8,'pine'],
    [-10,1,5],[-12,-3.5,3.4],[-15,4,5.3],[11,3,4.7],[14,-6,4.5],
    [-8,12,5],[8.2,15,5.4],[-13,13,5],[-20,12,4.4,'pine'],[17,11,4.5]
  ])tree(x,z,h,t)

  for(let i=0;i<90;i++){
    const a=random()*tau, d=30+random()*17
    const x=cos(a)*d,z=-19+sin(a)*d
    if(Math.abs(z+12)<5||onTrail(x,z,4)||Math.abs(x)<10&&z<-39||poolRadius(x,z)<1.8)continue
    tree(x,z,3.2+random()*4,z<-30||random()>.55?'pine':'green')
  }
  for(let i=0;i<245;i++){
    const x=random()*76-38,z=random()*70-53
    if(Math.abs(z+12)<3.7||onTrail(x,z,2.25)||poolRadius(x,z)<1.3||Math.abs(x)<8&&Math.abs(z)<9)continue
    if(random()<0.28)rocks(x,z,.34+random()*.92)
    else bush(x,z,.31+random()*.78)
  }
  for(const x of [-13,-9,-6,-4.5,-2.4,3.6,5.2,8.7,12.3,14]){
    rocks(x,-15.32,.42+random()*.36)
    bush(x-.29,-15.89,.74+random()*.4)
    patch(x+.5,-15.42,.9,0xfffbe3)
  }
  for(const [x,z,r] of [[-3.3,-22,.89],[4.6,-23.3,.74],[2.6,-31,.78],[-4.3,-34,1.1],
    [5,-39,.8],[3.8,-49,.61],[-16,-33,.72],[-21,-29,.7],[14.4,-30,.8],[23.8,-29,.62]]){
    rocks(x,z,r)
    bush(x-.35,z-.42,r*.74)
  }
  for(const line of paths){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i]
      if(z>-14.6)continue
      const a=Math.atan2(z-line[i-1][1],x-line[i-1][0])
      const side=i%2?1:-1
      const d=side*(1.48+random()*1.15)
      if(random()<.7)patch(x-sin(a)*d,z+cos(a)*d,.31+random()*.58,pick([0xffffeb,0xffcf38,0xff97a0,0xfffaf0,0xceb0ff]))
      if(random()<.44){
        const px=x+random()*1.57-.78,pz=z+.33*random(), s=.045+.08*random()
        part('rock',0xffdd99,px,hillside(px,pz),pz,s,.021,s*.67,0,x)
      }
    }
  }
  for(let i=0;i<605;i++){
    const x=random()*56-28,z=random()*56-51
    if(Math.abs(z+12)<3.3||Math.abs(x)<8&&Math.abs(z)<8)continue
    patch(x,z,.28+.63*random(),pick([0xffed76,0xfffdef,0xfffdef,0xff998c,0xe8bdff]))
  }
  for(let i=0;i<430;i++){
    const x=-18+random()*15-7.5,z=-27+random()*12-6
    part('leaf',pick(blush),x,hillside(x,z)+.014,z,.052,.018,.09,0,i)
  }
  const plants=[], mats=new Map()
  for(const {type,parts,foreground} of batches.values()){
    const detail=['flower','leaf','berry'].includes(type)
    if(!mats.has(type)){
      const material=new T.MeshLambertMaterial({
        vertexColors:!!shapes[type].attributes.color,side:type==='flower'||type==='leaf'?T.DoubleSide:T.FrontSide
      })
      mats.set(type,material)
    }
    const batch=new T.InstancedMesh(shapes[type],mats.get(type),parts.length)
    parts.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)})
    batch.castShadow=!detail
    batch.userData.lowCover=type==='flower'||type==='leaf'||type==='rock'
    batch.receiveShadow=true
    batch.computeBoundingSphere()
    plants.push({batch,foreground,range:detail?35:67,close:shapes[type],far:distant[type]})
    scene.add(batch)
  }
  return (player,clearLanes=false)=>{
    for(const {batch,range,foreground,close,far} of plants){
      const bounds=batch.boundingSphere
      const d2=player.distanceToSquared(bounds.center)
      batch.visible=!(clearLanes&&foreground)&&d2<(bounds.radius+range)**2
      if(batch.visible&&far){
        // Switch whole beds at once, with a little hysteresis at the boundary.
        const edge=bounds.radius+(batch.geometry===close?6:4)
        batch.geometry=d2<edge*edge?close:far
      }
    }
  }
}
