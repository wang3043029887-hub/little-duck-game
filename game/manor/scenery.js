import * as T from 'three'
import {clay} from '../town-clay.js'
import {setAt,shade,tex,generator} from './land.js'

const {PI,cos,sin}=Math
const honey=0xffb543,mint=0x218780,cream=0xffedbd,oak=0x894832
const glow=tex(96,c=>{
 const g=c.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'rgba(255,225,136,.94)')
 g.addColorStop(.27,'rgba(255,170,62,.57)')
 g.addColorStop(1,'rgba(255,139,35,0)')
 c.fillStyle=g;c.fillRect(0,0,96,96)
})
function addModel(parent,k,lit=false){
 const model=k.mesh()
 if(lit)model.material=new T.MeshBasicMaterial({vertexColors:true})
 model.castShadow=model.receiveShadow=!lit
 parent.add(model)
 return model
}
function lanterns(parent,spots,flowers){
 const posts=clay(),bulbs=clay()
 const pools=new T.InstancedMesh(new T.PlaneGeometry(3.28,3.28),
   new T.MeshBasicMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),spots.length)
 const base=new T.Matrix4().makeRotationX(-PI/2)
 spots.forEach(([x,z],i)=>{
  const h=flowers?.88:1.14
  const k=posts.at(x,0,z)
  k.cylinder(oak,0,h*.5,0,.066,h)
  k.cylinder(0xab6543,0,.107,0,.139,.214)
  k.cylinder(honey,0,.219,0,.143,.047)
  k.cylinder(mint,0,h,0,.191,.086)
  k.cylinder(mint,0,h+.39,0,.208,.084)
  k.ball(mint,0,h+.45,0,.22,.099,.22)
  k.bead(honey,0,h+.569,0,.066)
  for(const dx of [-1,1])for(const dz of [-1,1])k.cylinder(oak,.125*dx,h+.208,.125*dz,.021,.347)
  bulbs.ball(0xffdf84,x,h+.199,z,.177,.223,.177)
  pools.setMatrixAt(i,base.setPosition(x,.029,z))
  if(!flowers)return
  for(let j=0;j<5;j++){
   const p=k.at(.29*cos(j*1.26),.145,.29*sin(j*1.26),i+.5*j)
   p.ball(j%2?0x459653:0x71b259,0,0,0,.199,.178,.17)
   const col=[0xff8757,0xffd144,0xfff3dc,0xff91ae,0xff6e54][(i+j)%5]
   for(let a=0;a<5;a++)p.bead(col,.067*sin(1.256*a),.163+.059*cos(a*1.256),.119+.024*sin(a),.05)
   p.bead(0xffd044,0,.173,.141,.046)
  }
 })
 parent.add(pools)
 addModel(parent,posts);const lamps=addModel(parent,bulbs,true)
 return mode=>{
  pools.visible=mode!=='day'
  pools.material.opacity=mode==='night'?.87:.39
  lamps.material.color.set(mode==='day'?0xffe4a4:0xffffff)
 }
}
function bunting(parent){
 const posts=clay()
 const colors=[0xf95b55,0xffbd45,0x35bcbb,0xf98aac,0xa994f8]
 function line(k,a,b,n){
  const flag=new T.ConeGeometry(1,1,3)
  const point=u=>[a+(b-a)*u,2.84-.39*sin(PI*u),0]
  for(const x of [a,b]){
   k.cylinder(oak,x,1.416,0,.086,2.832)
   k.cylinder(mint,x,2.78,0,.134,.187)
   k.ball(honey,x,2.974,0,.147)
   k.cylinder(cream,x,1.79,0,.089,.238)
  }
  for(let i=0;i<n;i++){
   const [x,y]=point((i+.5)/n)
   k.bar(0x875639,point(i/n),point((i+1)/n),.02)
   k.add(flag,colors[i%5],x,y-.238,.022,.207,.492,.045,0,.16,PI)
   k.bead(cream,x,y,.011,.043)
  }
  flag.dispose()
 }
 line(posts.at(1.55,0,13.92),-1.25,1.25,6)
 line(posts.at(1.55,0,17.1),-1.25,1.25,6)
 // A second string on the way to the jetty is visible from the fields.
 line(posts.at(1.72,0,10.57,-.08),-1.39,1.39,7)
 for(const i of [-1,1]){
  const k=posts.at(1.57+i*1.42,.224,12.21)
  k.cylinder(0xb86b35,0,.067,0,.321,.55)
  k.ring(0xffd65e,0,.225,0,.318,.044,PI/2)
  k.ring(cream,0,-.067,0,.318,.033,PI/2)
  k.ball(0x4b9d59,0,.341,0,.382,.276,.363)
  for(let j=0;j<7;j++)k.bead(colors[j%5],sin(j*2.41)*.29,.516+.081*sin(j*2),cos(j*2.41)*.29,.106)
 }
 addModel(parent,posts)
}
function orchard(parent){
 const k=clay(),r=generator(424)
 for(const [x,z,a] of [[7.42,-7.63,.7],[10.85,-4.68,-.88]]){
  const tree=k.at(x,0,z,a)
  shade(parent,x,z,3.6,2.58)
  tree.bar(0x874831,[.08,0,.05],[-.165,1.46,0],.167)
  for(const [dx,h,d] of [[-.85,1.98,.15],[.83,2.18,.21],[-.26,2.57,-.43],[.25,2.95,.12]]){
   tree.bar(oak,[-.145,1.12,0],[dx,h,d],.101)
   tree.ball(0xec749c,dx,h,d,.894,.744,.849)
   for(let a=0;a<11;a++){
    const theta=a*2.4,height=r()*.69-.24,rad=.73-height*.43
    tree.ball([0xff94b2,0xffabc4,0xffccce,0xff87aa][a%4],
     dx+cos(theta)*rad,h+height,d+sin(theta)*rad,.432,.386,.439)
   }
   tree.ball(0xffbbcd,dx,h+.553,d,.72,.444,.728)
   for(let j=0;j<17;j++)tree.bead(j%2?cream:0xffe4ea,dx+.98*cos(j*2.4),h+r()*.73-.36,d+.986*sin(j*2.4),.063)
  }
  for(let i=0;i<45;i++){
   tree.ball(i%2?0xffebb4:0xffb6c0,sin(i*2.4)*r()*2.24,.024,cos(i*2.4)*r()*1.31,.099,.02,.054)
  }
 }
 addModel(parent,k)
}
function constellation(parent){
 const stars=clay()
 for(let i=0;i<13;i++){
  const a=i*2*PI/13
  const k=stars.at(cos(a)*2.93,sin(a)*.22,sin(a)*2.07,0,0,a)
  k.ball(i%3===0?0xffd36c:0xfff2b8,0,0,0,.052,.201,.069)
  k.ball(0xffed91,0,0,0,.158,.049,.069)
  k.bead(0xfffafa,0,0,0,.087)
  for(let j=1;j<=3;j++){
   const t=a+j*.119
   stars.bead(0xbcf8ff,cos(t)*2.93,sin(t)*.22,sin(t)*2.07,.03)
  }
 }
 return setAt(parent,addModel(parent,stars,true),3.15,-10.1,4.79)
}
function drift(parent,petal){
 const n=petal?38:70,rng=generator(petal?770:229)
 const geometry=petal?new T.SphereGeometry(1,6,4):new T.OctahedronGeometry(1)
 const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({color:petal?0xffc6ce:0xffef90}),n)
 mesh.frustumCulled=false
 parent.add(mesh)
 const p=new T.Object3D(),seeds=Array.from({length:n},()=>[rng(),rng(),rng()])
 return (time,show)=>{
  mesh.visible=show
  if(!show)return
  for(let j=0;j<n;j++){
   const [a,b,c]=seeds[j]
   if(petal){
    const h=(time*.168+c)%1
    p.position.set(6.1+a*6-2*h+.53*sin(3*time+j),.13+3.14*(1-h),-8.5+b*4.6+.36*cos(j+time))
    p.rotation.set(a+time,j+time*1.28,b*5+time)
    p.scale.set(.074,.033,.022)
   }else{
    p.position.set(a*27-13+.4*cos(time+b*6),.36+c*1.9+.27*sin(time*2.2+j),b*20-8.45+.58*sin(j+time*.87))
    p.scale.setScalar(.016+.041*(.5+.5*sin(time*2.03+j)))
   }
   p.updateMatrix();mesh.setMatrixAt(j,p.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
}
export function createScenery(root){
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 const glowMain=lanterns(root,[[5.81,-4.9],[-7.41,-6.99],[7.92,5.95],[-7.44,5.87],[1.97,-7.27],[4.4,-7.27]],false)
 const insects=drift(root,false)
 const gifts=[]
 let flowers,leaves,stars
 function unlock(i){
  const group=new T.Group()
  root.add(group);gifts[i]=group
  if(i===0)flowers=lanterns(group,[[-6.78,4.36],[-4.87,4.36],[.89,4.36],[2.85,4.36],[-6.73,-4.36],[2.77,-4.36]],true)
  if(i===1)bunting(group)
  if(i===2){orchard(group);leaves=drift(group,true)}
  if(i===3)stars=constellation(group)
 }
 let previous=''
 return (s,time,mode)=>{
  const count=s.starLight?4:Math.min(s.air.trips,3)
  const key=mode+count
  if(key!==previous){
   while(gifts.length<count)unlock(gifts.length)
   gifts.forEach((g,i)=>g.visible=i<count)
   glowMain(mode);flowers?.(mode)
   previous=key
  }
  const t=still.matches?0:time
  if(stars&&count===4)stars.rotation.y=t*.22
  if(count>=3)leaves(t,s.quality&&s.weather!=='snow')
  insects(t,mode!=='day'&&s.quality&&s.weather==='clear')
 }
}
