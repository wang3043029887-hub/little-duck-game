import * as T from 'three'
import {generator} from './land.js'
import {clay} from '../town-clay.js'
const {sin,cos,PI}=Math
const pose=new T.Object3D()
const layer=(g,mat,count)=>{
 const m=new T.InstancedMesh(g,mat,count)
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 m.frustumCulled=false
 return m
}
// Rain lives in world space. Roofs and foliage hide the drops behind them.
// Reuse the same buffers for each frame, even when switching quality.
function shower(root){
 const rng=generator(320)
 const drops=Array.from({length:1220},()=>[rng()*42-21,rng()*36-18,rng()*9,7.2+rng()*2.6,.12+rng()*.19])
 const lines=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(drops.length*6),3).setUsage(T.DynamicDrawUsage)
 lines.setAttribute('position',pos)
 const rain=new T.LineSegments(lines,new T.LineBasicMaterial({color:0xc9f7ff,transparent:true,opacity:.52,depthWrite:false}))
 rain.frustumCulled=false
 const rings=layer(new T.RingGeometry(.86,1,20),new T.MeshBasicMaterial({color:0xd4f5ff,transparent:true,opacity:.54,depthWrite:false}),106)
 const spray=Array.from({length:rings.count},(_,i)=>{
  // Leave the fields and roofs clear. Rings hug the roads and the sea.
  const d=rng()-.5
  if(i%5===0)return [rng()*20-8,.026,5.82+d]
  if(i%5===1)return [4.6+d,.026,rng()*10-5]
  if(i%5===2)return [rng()*19-11,.026,-6+d]
  return [rng()*48-24,-.565,(i%2?1:-1)*(16.2+rng()*6)]
 })
 root.add(rain,rings)
 return (t,full,still)=>{
  rain.visible=rings.visible=!still
  if(still)return
  const n=full?drops.length:420
  for(let i=0;i<n;i++){
   const [x,z,start,speed,len]=drops[i]
   const y=9-(t*speed+start)%9.67
   pos.setXYZ(2*i,x-y*.19,y,z)
   pos.setXYZ(2*i+1,x-(y+len)*.19,y+len,z-.022)
  }
  lines.setDrawRange(0,n*2)
  pos.needsUpdate=true
  rings.count=full?spray.length:34
  pose.rotation.set(-PI/2,0,0)
  for(let i=0;i<rings.count;i++){
   const [x,y,z]=spray[i],a=(i*.1618+t*(1.03+i%7*.067))%1
   pose.position.set(x,y,z)
   pose.scale.setScalar(a>.82?0:a*(y<0?.34:.165))
   pose.updateMatrix();rings.setMatrixAt(i,pose.matrix)
  }
  rings.instanceMatrix.needsUpdate=true
 }
}
function firstSnow(root,trees){
 const r=generator(781)
 const white=0xf8ffff,ice=0xdaf3ff
 const snow=clay()
 // A little snow duck beside the front fence, with buttons and a scarf.
 const duck=snow.at(2.84,.014,4.61,-.27)
 duck.ball(ice,0,.34,0,.44,.398,.406)
 duck.ball(white,0,.81,0,.38,.348,.363)
 duck.ring(0xdf3b53,0,.587,0,.318,.073,PI/2)
 duck.box(0xde2049,-.194,.411,.352,.143,.384,.071,.033,-.22)
 for(const d of [-1,1]){
  duck.bead(0x372940,d*.144,.849,.323,.041)
  duck.ball(0xffa48e,d*.231,.782,.28,.057,.029,.015)
  duck.ball(white,.4*d,.423,0,.112,.167,.204,-.29*d)
  duck.bead(0x4c475d,0,.31+.089*d,.404,.036)
 }
 duck.ball(0xff9622,0,.749,.36,.119,.055,.109)
 duck.ball(0xd83753,0,1.071,0,.328,.177,.31)
 duck.ring(0xffefca,0,1.035,0,.318,.048,PI/2)
 duck.bead(white,0,1.267,0,.096)
 for(let j=0;j<68;j++){
  const edge=j<14
  const x=edge?r()*10-6:(j%2?1:-1)*(12.6+4*r())
  const z=edge?(j%2?1:-1)*4.32:r()*24-12
  snow.ball(j%3?white:ice,x,.016,z,.23+r()*.62,.09+r()*.12,.21+r()*.19)
 }
 for(const d of [-1,1])for(let j=0;j<16;j++){
  snow.ball(white,j*1.92-14.6,.02,d*13.68,.66+r()*.68,.19+r()*.16,.44+r()*.31)
 }
 for(let i=0;i<8;i++)snow.ball(white,2.96+.48*cos(i*.8),.01,4.57+.4*sin(i*.8),.27,.087,.28)
 const ground=snow.mesh();ground.receiveShadow=true;root.add(ground)
 const cap=clay()
 cap.ball(white,-.159,3.436,.12,.795,.324,.723)
 for(let i=0;i<5;i++)cap.ball(ice,.94*sin(1.25*i),2.51,.94*cos(1.25*i),.404,.154,.36)
 const topping=cap.mesh()
 const caps=trees.map(tree=>{const o=topping.clone();o.receiveShadow=true;tree.add(o);return o})
 const seeds=Array.from({length:620},()=>[r()*40-20,r()*32-16,r()*10,.63+r()*.61,.019+r()*.032])
 const flakes=layer(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xf7fdff,transparent:true,opacity:.88,depthWrite:false}),seeds.length)
 root.add(flakes)
 function tick(t,full,still){
  flakes.visible=!still
  if(still)return
  flakes.count=full?seeds.length:200
  pose.rotation.set(.23,.42,.15)
  for(let i=0;i<flakes.count;i++){
   const [x,z,start,v,size]=seeds[i],y=9.88-(start+v*t)%10
   pose.position.set(x+.47*sin(t*.81+start)+.16*sin(i+t*1.8),y,z+.39*sin(i+t*.8))
   pose.scale.setScalar(size*Math.min(1,Math.max(0,y*3)))
   pose.updateMatrix();flakes.setMatrixAt(i,pose.matrix)
  }
  flakes.instanceMatrix.needsUpdate=true
 }
 tick.caps=caps
 return tick
}
export function createWeather(parent,trees){
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const layers=new Map()
 let shown=''
 return (type,t,full)=>{
  if(type!==shown){
   shown=type
   if(type!=='clear'&&!layers.has(type)){
    const root=new T.Group()
    root.name=type
    const tick=type==='snow'?firstSnow(root,trees):shower(root)
    parent.add(root);layers.set(type,{root,tick})
   }
   for(const [id,{root,tick}] of layers){
    root.visible=id===type
    if(tick.caps)for(const o of tick.caps)o.visible=root.visible
   }
  }
  layers.get(type)?.tick(t,full,reduced.matches)
 }
}
