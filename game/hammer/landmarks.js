import * as T from 'three'
import {star} from '../fair/models.js'
import {pi,tau,signs,milk,light,gold} from './sculpt.js'

// Stamped into the static scenery mesh. Reserve the dense curves for the fighters.
function form(fn,w=9,h=6){
 const g=new T.SphereGeometry(1,w,h),a=g.attributes.position
 if(fn){
  for(let i=0;i<a.count;i++){
   const [x,y,z]=fn(a.getX(i),a.getY(i),a.getZ(i))
   a.setXYZ(i,x,y,z)
  }
  g.computeVertexNormals()
 }
 return g
}
const leaf=form((x,y,z)=>[x*(1-.43*Math.abs(y)),y,z+1.18*(1-y*y)],7,5)
const apple=form((x,y,z)=>[x*(.97+y*.187),y*(1-.168*Math.pow(y,8)),z*(.97+y*.187)],11,8)
const cloud=form((x,y,z)=>{
 const r=.985+.042*Math.cos(6*x+1)*Math.sin(4*y+3)*Math.cos(4*z)
 return [x*r,y*r,z*r]
},14,9)
const pebble=form(null,8,6),dot=form(null,6,4),rod=new T.CylinderGeometry(1,1,1,8)
const half=pi/2
const circle=new T.TorusGeometry(1,.093,6,18)
const seed=(k,c,x,y,z,r)=>k.add(dot,c,x,y,z,r,r,r)
const back=form(null,11,7)
export function distant(k,c,x,y,z,w,h,d){k.add(back,c,x,y,z,w,h,d)}
function coralStem(k,tint,points,radii){
 const path=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)))
 const steps=points.length*3,g=new T.TubeGeometry(path,steps,1,8,false)
 const attr=g.attributes.position,tmp=new T.Vector3()
 for(let j=0;j<=steps;j++){
  const u=j/steps,a=u*(radii.length-1),i=Math.floor(a),c=path.getPointAt(u)
  const r=T.MathUtils.lerp(radii[i],radii[i+1]??radii[i],a-i)
  for(let n=0;n<=8;n++){
   const idx=j*9+n
   tmp.fromBufferAttribute(attr,idx).sub(c).multiplyScalar(r).add(c)
   attr.setXYZ(idx,tmp.x,tmp.y,tmp.z)
  }
 }
 k.add(g,tint,0,0,0)
 g.dispose()
 const [x,y]=points.at(-1),r=radii.at(-1)
 k.add(pebble,tint,x,y,0,r*1.03,r*.92,r*1.03)
}
function branch(k,tint,points,radii){
 for(let j=1;j<points.length;j++){
  const a=points[j-1],b=points[j],u=b[0]-a[0],v=b[1]-a[1],r=radii[j-1]
  k.add(rod,tint,(a[0]+b[0])/2,(a[1]+b[1])/2,0,r,Math.hypot(u,v),r,0,0,-Math.atan2(u,v))
  k.add(pebble,tint,b[0],b[1],0,r,r,r)
 }
}
function twig(k,s,colors){
 k.add(leaf,colors[0],s*.113,.087,.012,.062,.162,.037,0,.203,-s*.917)
 k.add(leaf,colors[1],s*-.069,.103,0,.05,.112,.034,0,.543,s*.537)
}
function bloom(k,size){
 for(let j=0;j<5;j++){
  const a=tau*j/5
  k.add(dot,milk,size*Math.sin(a),size*Math.cos(a),0,size*.72,size,size*.61,0,0,-a)
 }
 seed(k,gold,0,0,size*.46,size*.76)
}
export function arbor(k,i,scale,p){
 const tree=k.at(0,0,0,0,0,.091*Math.cos(i*2.81),scale)
 tree.lathe(p.wood,[[.31,-.61],[.217,.18],[.18,1.06],[.115,1.83],[0,2.31]],0,1,0,0,10)
 for(const s of signs)branch(tree,p.wood,[[0,.96],[s*.391,1.351],[s*.69,1.653]],[.129,.092])
 const clouds=[
  [-.827,2.011,.006,.811,.816,.725],[.741,2.227,.059,.936,1.064,.801],
  [-.123,3.08,-.129,.945,.959,.949],[-.098,2.21,.577,.947,1.025,.717]
 ]
 for(const [j,[x,y,z,w,h,d]] of clouds.entries())tree.add(cloud,p.foliage[[1,0,2,0][j]],x,y,z,w,h,d)
 // Place each stem on the foremost bough instead of hiding fruit in a neighbour.
 function outer(x,y){
  let z=-1
  for(const [cx,cy,cz,w,h,d] of clouds){
   const a=1-((x-cx)/w)**2-((y-cy)/h)**2
   if(a>0)z=Math.max(z,cz+d*Math.sqrt(a))
  }
  return z
 }
 const s=i%2?1:-1
 for(const [j,[x,y]] of [[-.423,1.861],[.318,2.322],[.983,2.088],[-.288,3.26]].entries()){
  const u=x+.108*Math.sin(i*2.76+j),v=y+.13*Math.sin(j+i)
  const fruit=tree.at(u,v,outer(u,v)+.071,0,.076,.267*Math.sin(j+i),.93+.134*Math.cos(3*i+j))
  fruit.add(apple,j%3?0xda8061:0xe99a61,0,0,0,.186,.202,.19)
  fruit.add(rod,0x724e36,0,.192,0,.015,.125,.015,0,0,-.261*s)
  twig(fruit.at(.01,.195,0),s,[0x447956,0x99b975])
  fruit.add(dot,0xffc596,-.061,.067,.169,.032,.041,.018,0,.36,-.559)
 }
 for(const [j,[x,y]] of [[-1.11,2.03],[.447,2.94],[-.741,2.697],[.202,1.552],[.971,2.705]].entries()){
  const a=tree.at(x,y,outer(x,y)+.02,0,.051,.465*Math.sin(i+j),.79+(i+j)%3*.136)
  twig(a,s,[p.foliage[2],0x72a071])
  if(j%2===0)bloom(a,.056)
 }
}
export function coral(k,size,i){
 const c=k.at(0,0,0,.54*Math.sin(i*1.42),0,.137*Math.cos(3*i),size)
 const tint=[0xc87775,0xe5a188,0x72a99e][Math.abs(i)%3]
 coralStem(c,tint,[[0,-.44],[.028,.604],[-.092,1.409],[.034,1.77],[.17,2.046],[.172,2.347]],[.231,.209,.153,.118,.089])

 for(const s of signs){
  const y=1.14+s*.175+.16*Math.cos(4.74*i+s),t=c.at(0,0,0,s*.267)
  coralStem(t,tint,[[0,y-.619],[s*.464,y-.236],[s*.712,y+.12],[s*.651,y+.51],[s*.789,y+.786]],[.163,.132,.105,.091])
  coralStem(t,tint,[[s*.68,y+.111],[s*1.039,y+.296],[s*1.211,y+.531],[s*1.173,y+.791]],[.119,.103,.071])
  coralStem(t,tint,[[s*.48,y-.294],[s*.856,y-.215],[s*.991,y-.102]],[.081,.063])
  for(const [x,h,r] of [[s*.789,y+.786,.091],[s*1.173,y+.791,.071],[s*.991,y-.102,.063]])
   t.add(pebble,0xffdfad,x,h+.001,0,r*1.03,r*1.117,r*1.03)
  for(let j=0;j<4;j++)seed(t,0xffd2ab,(.179+.134*j)*s,y-.47+.118*j,.136,.027)
  const weed=c.at(s*.326,-.147,.151)
  for(let j=0;j<3;j++)weed.add(leaf,[0x538b87,0x7faf9b,0x8cb3a6][j],s*.226*j,.435,.132*j,.122,.531+.194*(1-j),.084,0,.26,-s*(.291+j*.269))
  const bubble=c.at(s*.529,2.23+.184*Math.sin(i+s),0)
  bubble.add(circle,0xfdf8df,0,0,0,.092,.092,.092)
  seed(bubble,milk,-.034,.047,0,.026)
  seed(bubble,0xffdfae,.18*s,.216,.032,.056)
 }
 c.add(pebble,0xffdfad,.172,2.368,0,.088,.089,.088)
 const jewel=c.at(.096,.661,.369,0,0,.5)
 star(jewel,0xfab369,.221)
 for(let n=0;n<5;n++)seed(jewel,milk,.116*Math.sin(n*tau/5),.116*Math.cos(n*tau/5),.041,.024)
}
export function moonSpire(k,size,i){
 const a=k.at(0,0,0,.409*Math.sin(i*2.18),0,0,size)
 for(let j=-1;j<=1;j++){
  const h=(j?1.96:3.11)+Math.cos(i*2+j)*.397
  const shard=a.at(.566*j,-.54,-.145*j,0,0,-j*(.25+.102*Math.cos(i)))
  shard.lathe(j===0?0x827cae:0x79a7bf,[[0,-.1],[.512,0],[.425,h*.726],[.26,h*.82],[0,h]],0,1,0,0,7)
  shard.lathe(j?0xb8d9dc:0xaaa1d8,[[.43,h*.72],[.273,h*.817],[0,h+.013]],0,1,0,0,7)
  shard.lathe(0xe8ba7a,[[.437,h*.68],[.463,h*.709],[.437,h*.737]],0,1,0,0,14)
  if(!j){
   star(shard.at(0,h+.209,0),light,.208)
   const window=shard.at(0,h*.496,.419)
   window.add(pebble,0x53587c,0,0,0,.175,.328,.049)
   window.add(pebble,0xffe0ad,0,0,.029,.126,.27,.042)
   window.add(rod,0xc17e56,0,0,.074,.021,.419,.021)
   window.add(rod,0xd79361,0,.035,.076,.021,.292,.021,0,0,half)
  }else seed(shard,light,0,h+.051,0,.067)
 }
 for(let j=-2;j<=2;j++)a.add(cloud,0xd9d2e7,j*.548,.058,.682,.697,.491+.183*Math.cos(4.61*j),.72)
}
export function millTrim(k,p){
 const arch=k.at(0,.787,.908)
 arch.add(pebble,p.wood,0,0,0,.366,.436,.103)
 arch.box(p.wood,0,-.349,0,.701,.736,.163,.051)
 arch.add(pebble,0x668f85,0,0,.037,.301,.364,.122)
 arch.box(0x668f85,0,-.349,.087,.589,.733,.116,.036)
 arch.bead(gold,.174,-.213,.156,.053)
 for(const s of signs){
  const a=k.at(0,0,0,s*.686)
  const w=a.at(0,1.538,.934)
  w.cylinder(p.wood,0,0,0,.242,.117,half)
  w.cylinder(light,0,0,.052,.197,.113,half)
  for(const angle of [0,half])w.add(rod,p.wood,0,0,.121,.023,.431,.023,0,0,angle)
  const pot=a.at(0,1.233,1.008)
  pot.box(p.wood,0,0,0,.663,.148,.316,.039)
  for(let i=-1;i<=1;i++){
   twig(pot.at(.182*i,.079,.081),s,p.foliage)
   bloom(pot.at(.182*i,.123,.151),.043)
  }
 }
 k.cylinder(p.trim,0,.129,0,.982,.139)
 k.cylinder(p.wood,0,2.443,0,.974,.083)
 k.cylinder(p.wood,0,2.61,1.031,.182,.702,half)
 for(let j=0;j<9;j++){
  const beam=k.at(0,0,0,pi*(j-4)/8)
  beam.add(rod,p.wood,0,2.644,.95,.026,.424,.036)
 }
}
export function shellFlutes(ray,j){
 const r=ray.at(0,0,.201)
 for(const s of signs){
  for(let i=1;i<=3;i++){
   const y=1.11+i*.466
   const z=.446*Math.sqrt(1-((y-1.57)/1.764)**2-(.243/.599)**2)
   r.add(pebble,0xffd9ae,.243*s,y,z+.036,.024,.248,.028,0,-(y-1.57)*.16)
  }
 }
 seed(ray,milk,0,3.098,.475,.066)
 if(j%2===0)seed(ray,milk,0,2.871,.552,.039)
}
