import * as T from 'three'
import {clay} from '../town-clay.js'
import {trees,lots,portal,wagon,well,fieldPos,wild} from './rules.mjs'
import {propModel} from './farm-art.js'
import {portalModel} from './party-art.js'
const {PI,sin,cos}=Math
const tau=PI*2
export function generator(seed=81){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
const r=generator()
const pick=a=>a[Math.floor(r()*a.length)]
const v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),scale=new T.Vector3()
const m4=new T.Matrix4()
const lmat=new T.MeshLambertMaterial({vertexColors:false})
const ballGeo=new T.SphereGeometry(1,12,8),dotGeo=new T.SphereGeometry(1,6,4),boxGeo=new T.BoxGeometry(1,1,1)
const TAU=2*Math.PI
function fill(parent,geo,shadows=false,mat=lmat){
 const pieces=[]
 function put(color,x,y,z,a,b=a,c=a,rz=0,ry=0,rx=0){
  q.setFromEuler(e.set(rx,ry,rz,'YXZ'))
  pieces.push([m4.compose(v.set(x,y,z),q,scale.set(a,b,c)).clone(),new T.Color(color)])
 }
 function finish(){
  const mesh=new T.InstancedMesh(geo,mat,pieces.length)
  pieces.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.castShadow=shadows
  mesh.receiveShadow=shadows
  parent.add(mesh);return mesh
 }
 return {put,finish}
}
export function setAt(parent,obj,x,z,y=0,rot=0,s=1){
 obj.position.set(x,y,z);obj.rotation.y=rot;obj.scale.setScalar(s)
 parent.add(obj);return obj
}
export function tex(w,fn){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=w;fn(canvas.getContext('2d'),w)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
const shadowMap=tex(64,c=>{
 const g=c.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'rgba(44,45,22,.55)');g.addColorStop(.55,'rgba(50,66,21,.25)');g.addColorStop(1,'rgba(45,80,23,0)')
 c.fillStyle=g;c.fillRect(0,0,64,64)
})
const shadowGeo=new T.PlaneGeometry(1,1)
const shadowMaterial=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false})
export function shade(parent,x,z,w,h,y=.014){
 const sh=new T.Mesh(shadowGeo,shadowMaterial)
 sh.rotation.x=-PI/2;sh.position.set(x,y,z);sh.scale.set(w,h,1)
 parent.add(sh);return sh
}
export function sky(scene){
 const g=new T.SphereGeometry(160,40,25)
 const pos=g.attributes.position,shade=[]
 for(let i=0;i<pos.count;i++){
  const c=new T.Color(0xfff9da).lerp(new T.Color(0x7edafa),Math.min(1,Math.max(0,pos.getY(i)/45)))
  c.lerp(new T.Color(0x4b9ee8),Math.max(0,pos.getY(i)-30)/130)
  shade.push(c.r,c.g,c.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
 const dome=new T.Mesh(g,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,fog:false}))
 scene.add(dome)
 const skyClouds=fill(scene,ballGeo,false,new T.MeshBasicMaterial({fog:false}))
 for(let i=0;i<21;i++){
  const a=i*2.4,d=71+r()*14,y=6+r()*24
  for(let j=-2;j<=2;j++)skyClouds.put(0xfffdf4,d*sin(a)+cos(a)*j*2.5,y+r(),d*cos(a)-sin(a)*j*2.5,3.8,1.35+(2-Math.abs(j))*1.1,3.8)
 }
 const clouds=skyClouds.finish()
 return (time,cam)=>{clouds.rotation.y=time*.0024;dome.position.copy(cam.position)}
}
function grassMap(){
 const rr=generator(498)
 return tex(1536,(c,w)=>{
  c.translate(w/2,w/2);c.scale(w/40,w/40)
  const green=c.createLinearGradient(-12,-10,10,15)
  green.addColorStop(0,'#9bce61');green.addColorStop(.55,'#badd6d');green.addColorStop(1,'#7abc61')
  c.fillStyle=green;c.fillRect(-20,-20,40,40)
  function circle(x,z,a,b,col){
   c.fillStyle=col;c.beginPath();c.ellipse(x,z,a,b,0,0,TAU);c.fill()
  }
  for(let i=0;i<320;i++)circle(rr()*40-20,rr()*40-20,.5+rr()*2.5,.4+rr()*2,pick(['#4cbb5e18','#ffed671d','#7aad4112']))
  c.lineCap=c.lineJoin='round'
  // Keep a clear loop between the field edges and all the building lots.
  const roads=[
   [[-16.3,-12.5],[-16.25,-8.25],[-14.4,-6.25],[-9.1,-6.05],[-4.1,-6],[3.2,-6],[10,-6.1],[11.55,-7.55]],
   [[-12.25,-8.75],[-12.25,-6.15]],[[-4.15,-8.5],[-4.15,-6]],[[3.15,-10.1],[3.15,-6]],
   [[4.55,-6],[4.7,-1.2],[4.76,4.86],[3.35,6.83],[1.2,9.68],[1.55,16]],
   [[4.68,1.15],[9,1.15]],[[4.35,5.85],[0,5.85],[-6.15,5.85],[-8.2,4.05],[-8.4,-.6],[-8.4,-6.05]],
   [[4.15,5.86],[6.64,6.12]],[[-8.35,1.6],[-12.25,1.65]],[[-12.25,9.5],[-8.18,10.03],[-4.6,9.27],[1.28,9.34]]
  ]
  for(const [width,color] of [[2.05,'#95bf56'],[1.91,'#dfba70'],[1.78,'#f7dca0']]){
   c.lineWidth=width;c.strokeStyle=color
   for(const path of roads){
    c.beginPath()
    for(const [x,z] of path)c.lineTo(x,z)
    c.stroke()
   }
  }
  for(let i=0;i<20000;i++){
   const x=rr()*40-20,z=rr()*40-20
   circle(x,z,.01+rr()*.055,.012+rr()*.028,pick(['#4d612911','#fff5954f','#eefd901c','#5392471f']))
  }
  for(const [x,z] of [...lots,[...portal]]){
   const glow=c.createRadialGradient(x,z,1,x,z,3.4)
   glow.addColorStop(0,'#628f357a');glow.addColorStop(1,'#63762000')
   circle(x,z,3.5,3.5,glow)
  }
  for(let i=0;i<20;i++){
   const [x,z]=fieldPos(i)
   c.beginPath();c.roundRect(x-.94,z-.94,1.88,1.88,.24)
   c.fillStyle='#748d3727';c.fill();c.strokeStyle='#ffffb998';c.lineWidth=.035;c.stroke()
  }
 })
}
function island(parent){
 const geometry=new T.BoxGeometry(39.2,1.6,31.6,60,8,56)
 const p=geometry.attributes.position,uv=geometry.attributes.uv
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
  v.set(Math.sign(x)*Math.max(Math.abs(x)-17.6,0),Math.max(0,y+.32)*.8,Math.sign(z)*Math.max(Math.abs(z)-13.8,0))
  const l=Math.hypot(v.x,v.z),factor=(y+.8)/1.6
  if(l>0){
   const a=.35*sin(x*.6+z*.94)+.18*sin(z*2-x)
   const shrink=(2+a-.55*factor**5)/Math.max(l,2)
   v.x*=shrink;v.z*=shrink
  }
  const xx=Math.min(17.6,Math.max(-17.6,x))+v.x,zz=Math.min(13.8,Math.max(-13.8,z))+v.z
  p.setXYZ(i,xx,y-.8,zz);uv.setXY(i,.5+xx/40,.5-zz/40)
 }
 geometry.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({map:grassMap()})
 const earth=new T.MeshLambertMaterial({color:0xd2995a})
 const g=new T.Mesh(geometry,[earth,earth,mat,earth,earth,earth])
 g.receiveShadow=true;parent.add(g)
 const sea=new T.Mesh(new T.CircleGeometry(100,64),new T.MeshBasicMaterial({color:0x68d7dc}))
 sea.rotation.x=-PI/2;sea.position.y=-.59;parent.add(sea)
 const coast=fill(parent,ballGeo,false,new T.MeshBasicMaterial())
 for(let i=0;i<510;i++){
  const x=r()*66-33,z=r()*66-33
  if(Math.abs(x)>19.25||Math.abs(z)>15.42)coast.put(pick([0x98eded,0xc4fcf4,0x4fcfd9]),x,-.576,z,.06+r()*.52,.008,.015+r()*.044)
 }
 const waves=coast.finish()
 return time=>{waves.position.x=.3*sin(time*.58);waves.position.z=.13*cos(time*.9)}
}
const green=[0x669f42,0x8bb940,0x5eb667,0xb0cb4e]
export function sapling(index=0){
 const k=clay(),bark=0x985237
 k.bar(bark,[0,0,0],[0,1.85,.08],.19)
 k.bar(bark,[0,.8,0],[.57,1.59,0],.105)
 k.bar(bark,[0,1,0],[-.45,1.47,-.22],.119)
 for(let i=0;i<4;i++){const a=i*1.57;k.bar(bark,[0,.45,0],[cos(a)*.34,.05,sin(a)*.34],.085)}
 const color=index%3===2?[0xe56584,0xf99799,0xffbcab]:[0x438b46,0x71b740,0xadcf44]
 for(let i=0;i<7;i++)k.ball(color[i%2],cos(i*.9)*.7,1.95+.14*sin(i*3),sin(i*.9)*.71,.82,.7,.84)
 k.ball(color[1],0,2.55,0,1.2,1.09,1.18)
 k.ball(color[2],-.19,3.09,.12,.88,.62,.82)
 for(let i=0;i<17;i++){
  const a=i*2.4,h=i%4
  const radius=h===3?.88:1.32
  const b=k.at(cos(a)*radius,1.85+h*.4,sin(a)*radius,-a)
  b.ball(color[2],0,0,0,.135,.077,.23,.6)
  if(i%2===0)b.ball(index%3===2?0xffe1ca:0xff8d37,.03,-.17,0,.142,.167,.142)
 }
 const result=k.mesh();result.castShadow=true;result.receiveShadow=true;return result
}
function border(parent){
 const hills=fill(parent,ballGeo),garden=fill(parent,ballGeo,true),sprig=fill(parent,dotGeo)
 for(let i=0;i<70;i++){
  const a=i*2.399,d=31+r()*15,h=3+r()*13
  hills.put(pick([0x5fbd9a,0x71c294,0x86ceaf,0x4eb5a9]),d*cos(a),-5,d*sin(a),6+r()*5,h+4,6+r()*5)
 }
 for(let i=0;i<130;i++){
  const a=i*2.41,d=r()*4+24,x=d*cos(a),z=d*sin(a)
  hills.put(pick(green),x,-.7,z,2.7,2+r()*4.5,2.7)
 }
 const smallTree=(x,z,h,c)=>{
  garden.put(0x995f39,x,.65,z,.14,.89,.14)
  garden.put(c,x,h*.6,z,h*.32,h*.49,h*.32)
  garden.put(c,x-h*.18,h*.7,z+.24,h*.25,h*.33,h*.23)
  garden.put(c,x+h*.18,h*.56,z+.14,h*.28,h*.35,h*.26)
 }
 function flowers(x,z){
  for(let j=0;j<6;j++){
   const dx=x+r()*.75-.375,dz=z+r()*.72-.36
   const size=.55+r()*.68
   sprig.put(0x529639,dx,.1,dz,.067,.165,.032,-.75)
   sprig.put(0x609f38,dx-.07,.1,dz,.05,.15,.043,.5)
   if(j%2){
    const col=pick([0xff8e85,0xfff8d7,0xfff8db,0xffd039])
    for(let n=0;n<5;n++)sprig.put(col,dx+cos(n*1.257)*.052*size,.245+sin(n*1.257)*.032,dz+sin(n*1.257)*.046,.053*size,.048*size,.056*size)
    sprig.put(0xfaa322,dx,.278,dz+.025,.045,.039,.049)
   }
  }
 }
 for(let i=0;i<270;i++){
  const x=r()*37.2-18.6,z=r()*30.4-15.2
  if(Math.abs(x)<15.55&&Math.abs(z)<13.18)continue
  if((z>13.18&&Math.abs(x-1.5)<1.6)||(z< -9&&x< -14))continue
  if(i%4===0&&z<6)smallTree(x,z,2.5+r()*3,pick([0x449854,0x82b638,0x84b638,0xf49e9a]))
  else if(i%3===0)garden.put(pick(green),x,.18,z,.42+r()*.5,.5+r()*.32,.56+r()*.37)
  else flowers(x,z)
 }
 for(let i=0;i<230;i++){
  const x=r()*34-17,z=r()*26.8-13.4
  if(x> -9.45&&x<5.8&&z> -7&&z<6.92||Math.abs(z+6)<1.18||Math.abs(x-1.5)<1.35&&z>7||Math.abs(z-9.7)<1&&x<2)continue
  if(i%5===0)flowers(x,z)
  else for(let j=0;j<4;j++)sprig.put(pick([0x8cb639,0x6cad45,0xd9e66e]),x+j*.06,.07,z,.039,.09+r()*.07,.028,(1.5-j)*.45)
 }
 for(let i=0;i<28;i++){
  const x=i%2?-7.28:3.2,z=(i%14)*.57-3.8
  if(i%4===0)flowers(x,z)
 }
 for(const [x,z] of lots)for(const side of [-1,1]){
  for(let j=0;j<3;j++)garden.put(pick(green),x+side*(2.25+r()*.23),.22,z-1.8+j*.48,.42,.5+r()*.28,.5)
  flowers(x+2.12*side,z+1.98)
 }
 for(const [x,z] of trees)flowers(x+.34,z+.25)
 for(let i=0;i<44;i++){
  const x=r()*39-19.5,z=r()*31.6-15.8
  if(Math.abs(x)<18.3&&Math.abs(z)<14.52)continue
  garden.put(0xaca794,x,-.43,z,.75,.74,.65)
 }
 hills.finish();garden.finish();sprig.finish()
}
export function farmLand(parent){
 const waves=island(parent)
 border(parent)
 const spin=[]
 const shrub=trees.map(([x,z],i)=>{
  const m=setAt(parent,sapling(i),x,z,0,r()*TAU,.8+r()*.26)
  shade(parent,x,z,3.3,2.8)
  return m
 })
 const prop=(id,[x,z],rot=0,sz=1)=>setAt(parent,propModel(id),x,z,0,rot,sz)
 const arch=setAt(parent,portalModel(),...portal)
 const swirl=arch.getObjectByName('Swirl')
 if(swirl)spin.push(swirl)
 shade(parent,...portal,5,2.1)
 const cart=prop('cart',wagon,-.45,1.08)
 const spring=prop('well',well)
 const crate=prop('crate',[wagon[0]+1.1,wagon[1]+.74],.25)
 shade(parent,...wagon,3,2)
 shade(parent,...well,2.6,2.3)
 const gate=clay()
 for(const s of [-1,1]){
  gate.cylinder(0x9b6944,s*.95,1,0,.12,2)
  gate.ball(0xffc150,s*.95,2.02,0,.188)
 }
 gate.box(0xc67641,0,1.73,0,2.4,.54,.24,.09)
 gate.box(0xffecad,-.08,1.73,.136,1.26,.09,.047)
 for(const s of [-1,1])gate.box(0xffecad,-.46,1.73+s*.1,.133,.39,.085,.056,.025,-s*.5)
 const trail=setAt(parent,gate.mesh(),...wild,0,.8)
 const fencing=propModel('fence')
 for(let i=0;i<15;i++)setAt(parent,fencing.clone(),-13+i*2,-13.56)
 for(let i=0;i<10;i++)setAt(parent,fencing.clone(),-17.25,-7.7+i*2,0,PI/2)
 for(const [x,z,y] of [[-6,4.32,0],[1.75,4.32,0],[-5.8,-4.36,0],[-3.8,-4.36,0],[1.74,-4.36,0],[12.6,2.2,PI/2],[12.6,.2,PI/2],[12.6,-1.8,PI/2]])setAt(parent,fencing.clone(),x,z,0,y,.96)
 const deck=clay()
 for(let i=0;i<12;i++)deck.box(i%2?0xcc8549:0xd59852,1.55,.01,14.2+i*.36,2.66,.15,.345,.036)
 for(let s of [-1,1])for(let z of [14.4,16.15,18]){
  deck.cylinder(0x905029,1.55+s*1.25,-.22,z,.12,1.55)
  deck.cylinder(0xf4c174,1.55+s*1.25,.52,z,.14,.11)
 }
 const dock=deck.mesh();dock.castShadow=true;dock.receiveShadow=true;parent.add(dock)
 const motes=fill(parent,dotGeo,false,new T.MeshBasicMaterial())
 for(let i=0;i<65;i++)motes.put(pick([0xfff184,0xfffdf9]),r()*30-15,r()*2.4+.4,r()*19-10,.021,.024,.021)
 const float=motes.finish()
 return {shrub,cart,arch,spring,trail,crate,animate(time){
  for(const k of spin)k.rotation.z=time*.43
  float.position.set(.6*cos(time*.33),.19*sin(time*1.9),sin(time*.59))
  waves(time)
 }}
}
