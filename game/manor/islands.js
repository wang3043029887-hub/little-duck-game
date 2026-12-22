import * as T from 'three'
import {clay} from '../town-clay.js'
import {generator,setAt,tex} from './land.js'
import {battlefield} from './view.js'
const {PI,sin,cos}=Math
const portals=[
 ['#b9f597','#64cca5','#eaffad',0x4ec2ad,0xffca5c,0x97e078,0xffb1b7,0xb5edff],
 ['#ffd396','#ff9689','#ffefb3',0xf28679,0xbba7ff,0xffcd71,0xf894ba,0xffe8d7],
 ['#938fed','#6851b1','#aecfff',0x6ccfee,0xc4d9ff,0x80cfff,0xd698ed,0x7163b9]
]
const stages=[]
const tau=2*PI
export function getIsland(area){
 if(stages[area]){
  stages[area].root.visible=true
  return stages[area]
 }
 const r=generator(901+area)
 const root=new T.Group();battlefield.add(root)
 const colors=portals[area],k=clay(),isNight=area===2
 const sky=new T.Mesh(new T.SphereGeometry(76,32,18),new T.MeshBasicMaterial({color:colors[7],side:T.BackSide,fog:false}))
 root.add(sky)
 const map=tex(1024,(c,w)=>{
  const fill=c.createRadialGradient(500,472,30,512,512,530)
  fill.addColorStop(0,colors[0]);fill.addColorStop(1,colors[1])
  c.fillStyle=fill;c.fillRect(0,0,w,w)
  c.translate(512,512);c.strokeStyle=colors[2]
  for(let n of [0,1,2,3]){
   c.beginPath();c.arc(0,0,[122,380,453,474][n],0,tau)
   c.globalAlpha=[.36,.2,.55,.29][n];c.lineWidth=[8,18,7,27][n];c.stroke()
  }
  c.fillStyle=colors[2]
  for(let i=0;i<1400;i++){
   c.globalAlpha=.14+r()*.38
   c.beginPath();c.ellipse(r()*1024-512,r()*1024-512,r()*3+1,r()*2+1,0,0,tau);c.fill()
  }
  c.globalAlpha=.47
  for(let j=0;j<6;j++){
   c.rotate(PI/3)
   c.beginPath();c.roundRect(-3,143,6,211,3);c.fill()
   c.save();c.translate(0,412);c.rotate(PI/4);c.fillRect(-13,-13,26,26);c.restore()
  }
  c.globalAlpha=.55
  for(let [x,y,rx,ry] of [[0,30,46,30],[0,-18,35,31],[-44,-40,17,22],[44,-40,17,22]]){
   c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill()
  }
 })
 const disc=new T.Mesh(new T.CircleGeometry(14.5,96),new T.MeshLambertMaterial({map}))
 disc.rotation.x=-PI/2;disc.receiveShadow=true;root.add(disc)
 k.cylinder(colors[3],0,-.66,0,14.35,1.25)
 k.ring(0xffedbf,0,-.09,0,14.46,.155,PI/2)
 k.ring(colors[4],0,-.69,0,14.24,.26,PI/2)
 for(let i=0;i<35;i++){
  const b=k.at(0,0,0,i*tau/35)
  b.ball(i%2?colors[4]:0xffeda4,0,.063,14.21,.23,.17,.28)
  for(let j=-1;j<=1;j++)b.ball(isNight?0xd6ccff:0xfffcf5,j*.98,-1.14+r()*.35,15+r(),1.8,1+r()*.7,1.78)
 }
 for(let i=0;i<18;i++){
  const b=k.at(0,0,0,tau*i/18),d=20+r()*11,h=r()*5-.8
  for(let j=-1;j<=1;j++)b.ball(isNight?0xb1b8ff:0xfff4e9,j*1.9,h-.7-r()*.6,d,2.6,1+r(),2.68)
  if(i%3!==1){
   b.cylinder(colors[3],0,h+.7,d,2.48,.48)
   for(let j=0;j<4;j++)b.ball(j%2?colors[5]:colors[6],r()*2-1,h+1.65,d+r()*1.3-.65,.76,.85+r()*1.55,.87)
   b.bar(0xfff8c4,[-1.53,h+.8,d],[-1.53,h+4,d],.078)
   b.ball(colors[4],-1.53,h+4.1,d,.46,.64,.46)
  }
  if(i%2===0){
   const top=b.at(0,3.6+(i%5)*1.65,22)
   top.ball(0xffebe7,0,0,0,1.32,1.68,1.32)
   for(let j=0;j<6;j++)top.at(0,0,0,j*PI/3).ball(j%2?colors[6]:colors[4],.79,.21,0,.7,1.57,.61)
   for(const s of [-1,1])top.bar(0x905543,[s*.63,-.94,0],[s*.41,-2.45,0],.05)
   top.box(0xd79552,0,-2.58,0,1.04,.73,.88,.11)
  }
 }
 const mesh=k.mesh();mesh.receiveShadow=true;root.add(mesh)
 const sprites=new T.Group();root.add(sprites)
 const stars=clay()
 for(let j=0;j<80;j++){
  const a=tau*r(),d=r()*28+14
  stars.bead(j%2?0xfffdde:0xffdf70,cos(a)*d,1+r()*19,sin(a)*d,.04+r()*.085)
 }
 const motes=stars.mesh();motes.material=new T.MeshBasicMaterial({vertexColors:true});sprites.add(motes)
 const out={root,tick(t){sprites.rotation.y=t*.023;sprites.position.y=.4*sin(t*.6)}}
 stages[area]=out;return out
}
