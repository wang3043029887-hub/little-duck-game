import * as T from 'three'
import {radius} from './patterns.mjs'
import {arbor,coral,moonSpire,millTrim,shellFlutes,distant} from './landmarks.js'
import {clay} from '../town-clay.js'
import {star} from '../fair/models.js'
import {group,piece,flower,gold,milk,light,brown,green,berry,pi,tau,signs} from './sculpt.js'

export const palettes=[
 {sky:0x9dcbda,far:0xfff4e3,ground:'#e3d8c2',core:'#b69d80',ring:'#81a79b',shade:'#496c63',edge:0x5a8979,
  trim:0xc57d66,wood:0x996e54,base:0xe8d5b3,grass:0x97b583,foliage:[0x639079,0x82ad86,0xaabb81],hills:0xa0c3b6},
 {sky:0xb0cfda,far:0xffe6d3,ground:'#d7e2df',core:'#87aeb5',ring:'#6399a4',shade:'#456e7d',edge:0x56828a,
  trim:0xd48d78,wood:0xa37965,base:0xf5decb,grass:0x9fc0b1,foliage:[0xb67a71,0xcf9384,0xe8baac],hills:0xdab8ab},
 {sky:0x555a80,far:0xc2b7d6,ground:'#c3c6db',core:'#868faa',ring:'#767fa6',shade:'#4b5279',edge:0x585e88,
  trim:0x8eb4b5,wood:0x726687,base:0xead7be,grass:0x918ca4,foliage:[0x585e82,0x727b9f,0xa19fb6],hills:0x858aac}
]
function floorMaterial(stage,p){
 const c=document.createElement('canvas')
 c.width=c.height=1536
 const b=c.getContext('2d')
 b.translate(768,768)
 function round(r,fill,sw=0){
  b.beginPath();b.arc(0,0,r,0,tau)
  if(sw){b.strokeStyle=fill;b.lineWidth=sw;b.stroke()}
  else {b.fillStyle=fill;b.fill()}
 }
 function repeat(n,fn){
  b.save()
  for(let j=0;j<n;j++){fn(j);b.rotate(tau/n)}
  b.restore()
 }
 function starPath(r,fill,n=5,scale=.56){
  b.fillStyle=fill;b.beginPath()
  for(let i=0;i<n*2;i++){
   const d=i%2?scale*r:r
   b.lineTo(d*Math.sin(pi*i/n),-d*Math.cos(pi*i/n))
  }
  b.closePath();b.fill()
 }
 round(782,p.shade)
 round(763,'#efdbb7');round(756,p.ring);round(708,'#f6e7cb');round(701,p.core)
 const wash=b.createRadialGradient(0,0,0,0,0,723)
 wash.addColorStop(0,p.ground);wash.addColorStop(.76,p.ground);wash.addColorStop(1,p.core)
 round(695,wash)
 // Quiet inlays define the edge without competing with the red attack tells.
 b.save()
 b.beginPath();b.arc(0,0,694,0,tau);b.clip()
 if(stage===0){
  for(let j=-11;j<=10;j++){
   const y=j*66
   b.fillStyle=j%2?'#88624809':'#fffcf220';b.fillRect(-700,y,1400,66)
   b.lineWidth=1.8;b.strokeStyle='#805c4133'
   b.beginPath();b.moveTo(-700,y);b.lineTo(700,y);b.stroke()
   for(let x=-820+((j+11)*131%370);x<700;x+=370){
    b.beginPath();b.moveTo(x,y);b.lineTo(x,y+66);b.stroke()
    for(const side of [-1,1]){
     b.fillStyle='#73564145';b.beginPath();b.arc(x+side*9,y+33,2,0,tau);b.fill()
    }
    for(let k=0;k<4;k++){
     const v=y+10+k*14
     b.beginPath();b.moveTo(x+20,v);b.bezierCurveTo(x+120,v+8,x+161,v-8,x+350,v)
     b.strokeStyle='#84593911';b.stroke();b.strokeStyle='#805c4133'
    }
   }
  }
 }else if(stage===1){
  // Scalloped wave bands around a shell mosaic.
  b.globalAlpha=.3
  repeat(36,()=>{
   for(const d of [612,626,640]){b.beginPath();b.arc(0,d,55,0,pi);b.strokeStyle=p.core;b.lineWidth=4;b.stroke()}
  })
  repeat(12,()=>{b.beginPath();b.moveTo(0,240);b.lineTo(0,598);b.lineWidth=2;b.strokeStyle=p.core;b.stroke()})
 }else{
  b.globalAlpha=.54
  repeat(8,()=>{
   b.beginPath()
   for(let i=0;i<6;i++)b.lineTo(52*Math.sin(i*4),324+58*i)
   b.strokeStyle='#f7ebd7';b.lineWidth=2;b.stroke()
   for(let i=0;i<6;i++){
    const x=52*Math.sin(i*4),y=324+58*i
    b.save();b.translate(x,y);starPath(i%2?8:13,'#fff4db',4,.32);b.restore()
   }
  })
 }
 b.restore()
 b.globalAlpha=.54
 for(const d of [240,246,594,600,679])round(d,p.core,3)
 repeat(16,j=>{
  b.save();b.translate(0,639)
  if(stage===0){
   for(const side of [-1,1]){
    b.beginPath();b.ellipse(13*side,0,9,19,-side*.72,0,tau);b.fillStyle=p.core;b.fill()
   }
  }else if(stage===2)starPath(j%2?11:22,'#fff4db',4,.4)
  b.restore()
 })
 b.globalAlpha=1
 repeat(48,j=>{
  b.save();b.translate(0,732)
  if(j%3){round(6,'#ffe7a9')}
  else {starPath(14,'#fff1d8',4,.52)}
  b.restore()
 })
 b.globalAlpha=.31
 repeat(12,()=>{
  b.beginPath();b.ellipse(0,210,10,21,0,0,tau);b.fillStyle=p.core;b.fill()
 })
 round(179,p.core);round(172,p.ground);round(164,p.core,4)
 starPath(144,p.core,stage===1?6:5);starPath(125,p.ground,stage===1?6:5)
 starPath(72,p.core,4,.35)
 b.globalAlpha=.072
 for(let i=0;i<13000;i++){
  const f=Math.sin(i*3199.26)*843.636,angle=i*2.4
  const d=761*Math.sqrt(Math.abs(f)%1)
  b.fillStyle=i%3?'#fff4ba':'#9c492f'
  b.beginPath();b.ellipse(d*Math.cos(angle),d*Math.sin(angle),1+i%5,1.3,i*.19,0,tau);b.fill()
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4
 return new T.MeshStandardMaterial({map:tex,color:0xf0ecf0,roughness:.96})
}
function hillside(k,p,stage){
 for(let i=0;i<22;i++){
  const x=i*3.8-40,z=-24-5*Math.cos(i*1.6)
  const h=(stage===1?.34:2.57)+1.41*Math.sin(i*1.9)
  distant(k,p.hills,x,-3.5,z,5.1,h+3.5,5.2)
  if(stage===2){
   k.cylinder(0xf8c883,x,h-.47,z,.07,2.19)
   k.bead(0xfff9d3,x,h+.61,z,.253)
  }
 }
 for(let i=0;i<14;i++){
  const x=i*4-27,z=-17+3*Math.sin(i*2.3)
  const tone=stage===2?0xe5c0ff:0xfffcde
  for(let j=-1;j<=1;j++)distant(k,tone,x+j*1.62,-1.04+Math.sin(i*1.68-1)+.44*Math.cos(j*2),z,2.22,1.39,1.57)
 }
}
function propeller(k,p){
 k.cylinder(p.trim,0,0,0,.29,.16,pi/2)
 for(let i=0;i<5;i++){
  const a=k.at(0,0,0,0,0,i*tau/5)
  a.box(milk,0,.768,0,.264,1.284,.091,.043)
  a.box(p.trim,.069,1.047,.06,.332,.54,.068,.027)
  a.bead(gold,0,.427,.052,.067)
  for(let j=0;j<3;j++)a.bar(p.base,[-.084,.875+j*.154,.103],[.197,.875+j*.154,.103],.014)
 }
 k.cylinder(gold,0,0,.17,.242,.214,pi/2)
 star(k.at(0,0,.324),milk,.158)
}
function place(scene,stage){
 const p=palettes[stage],root=group(scene),k=clay(),lower=clay(),spin=[]
 const deck=radius+.18,rail=radius+.68,posts=40
 const disc=new T.Mesh(new T.CircleGeometry(deck,144),floorMaterial(stage,p))
 disc.rotation.x=-pi*.5
 disc.receiveShadow=true
 root.add(disc)
 lower.cylinder(p.wood,0,-.31,0,deck+.09,.534)
 lower.cylinder(gold,0,-.093,0,deck+.1,.073)
 lower.cylinder(p.grass,0,-.322,0,radius+1.5,.46)
 lower.cylinder(p.wood,0,-1.131,0,radius+1.356,1.27)
 lower.ring(gold,0,-.982,0,radius+1.336,.111,pi/2)
 for(let i=0;i<posts;i++){
  const a=i*tau/posts,side=k.at(0,0,0,a),pot=side.at(0,-.086,-rail)
  const rear=Math.cos(a)>-.11
  if(rear){
   const tall=i%4===0,h=tall?1.265:.719
   pot.cylinder(p.wood,0,h*.5,0,.149,h)
   pot.cylinder(p.base,0,.133,0,.197,.21)
   pot.cylinder(gold,0,h,0,.17,.085)
   pot.bead(tall?gold:p.base,0,h+.123,0,tall?.21:.149)
   if(tall&&i!==0)star(pot.at(0,h+.392,0),light,.193)
   for(const y of [.322,.611]){
    pot.bar(p.wood,[0,y,0],[-rail*Math.sin(tau/posts),y,rail*(1-Math.cos(tau/posts))],.058)
   }
  }
  const bush=side.at(0,-.705,-rail-.445),rh=rear?.908:.716
  distant(bush,stage===2?0xada3d6:p.foliage[i%3],0,0,0,.972,rh,.841)
  if(i%2)for(let j=-1;j<=1;j++){
   const a=bush.at(.406*j,rh*(j?.846:.93),.334,0,-.87,.52*j)
   if(stage===2)star(a,j?milk:gold,.143)
   else if(stage===1)a.ball(j?milk:light,0,0,0,.116)
   else flower(a,j?milk:gold,.65)
  }
 }
 for(const s of signs){
  for(let i=0;i<5;i++){
   const x=(3.82+i*2.17)*s,z=-radius-2.57+Math.max(0,i-1)*2.65
   distant(lower,p.foliage[1],x,-1.69,z,2.573,1.382,2.032)
   distant(lower,p.foliage[0],x,-2.28,z,2.68,1.45,2.093)
   const base=k.at(x,-.531,z),size=.9+.268*Math.sin(i*1.31+s)
   if(!stage)arbor(base,i+s,size,p)
   else if(stage===1)coral(base,size*1.31,i+s)
   else moonSpire(base,size,i+s)
  }
  for(let j=0;j<3;j++){
   const a=k.at(s*(radius+.66+j*.53),-.31,1.9-j*2.77,pi/2*s)
   if(stage===2){
    for(let n=-1;n<=1;n++){
     const h=n?1.093:1.773
     a.box(n?0x96b6d8:0xa69dc5,.29*n,h*.5,0,.287,h,.4,.067,-n*.26)
     a.bead(light,n*.44,h-.063,0,.108)
    }
   }else a.ball(p.foliage[j],0,.34,0,.693,.534,.662)
  }
 }
 // Each arena has a different landmark on its far bank.
 const shift=stage===0?-2.53:stage===1?-1.96:-2.22
 const badge=k.at(shift,0,-radius-2.08)
 if(stage===0){
  badge.cylinder(p.wood,0,1.262,0,.917,3.747)
  badge.cylinder(p.base,0,1.452,0,.942,2.793)
  badge.lathe(p.trim,[[1.305,2.89],[1.26,3.13],[.554,4.32],[.17,4.681],[0,4.69]])
  badge.ring(light,0,2.936,0,1.294,.083,pi/2)
  badge.bead(gold,0,4.735,0,.209)
  millTrim(badge,p)
  const wheel=clay()
  propeller(wheel,p)
  spin.push(piece(root,wheel,shift,2.63,-radius-.624))
 }else if(stage===1){
  for(let j=-3;j<=3;j++){
   const ray=badge.at(0,.16,0,0,0,j*.351)
   ray.ball(0xf79684,0,1.57,0,.739,1.872,.443)
   ray.ball(j%2?0xffd099:0xffb184,0,1.57,.229,.599,1.764,.432)
   shellFlutes(ray,j)
  }
  badge.ball(milk,0,1.162,1.007,.92)
  star(badge.at(0,1.435,1.932),gold,.397)
  badge.ball(0xfffef1,-.363,1.669,1.602,.157,.184,.138)
  for(const s of signs)for(let j=0;j<3;j++)
   badge.ball(j%2?0xffe8bf:milk,s*(1+j*.448),.498+j*.081,.823,.274-j*.041)
 }else{
  badge.ring(p.edge,0,1.757,0,1.991,.28)
  badge.ring(light,0,1.757,.236,1.998,.116)
  badge.ring(gold,0,1.757,.082,1.566,.064)
  for(let j=0;j<12;j++)star(badge.at(0,1.757,.371,0,0,j*tau/12).at(0,1.971,0),milk,.146)
  badge.ball(0xffda65,0,1.875,0,1.197,1.197,.572)
  badge.ball(0x756ac9,.364,2.127,.319,1.052,1.052,.546)
  star(badge.at(.309,2.135,.858),light,.649)
 }
 for(const s of signs){
  const pole=k.at(s*(radius-.91),-.487,-radius+.53)
  pole.cylinder(p.wood,0,1.887,0,.091,4.752)
  pole.cylinder(gold,0,3.47,0,.133,.156)
  pole.bead(gold,0,4.32,0,.204)
  const strip=pole.at(-s*.08,4.126,0)
  for(let i=0;i<8;i++){
   const x=i*.61,z=-i*.282,y=-.231-.53*Math.sin(i*.463)
   strip.bar(p.wood,[x*s,y,z],[(x+.61)*s,-.231-.53*Math.sin((i+1)*.463),z-.282],.037)
   strip.ball([p.trim,milk,gold][i%3],(x+.31)*s,y-.229,z-.131,.203,.274,.198)
   strip.bead(gold,(x+.31)*s,y-.511,z-.134,.057)
  }
 }
 hillside(lower,p,stage)
 piece(root,lower)
 const stageSet=piece(root,k)
 stageSet.receiveShadow=true
 const floor=new T.Mesh(new T.PlaneGeometry(140,140),new T.MeshBasicMaterial({color:stage===2?0xaaa7ca:stage===1?0x8fbebe:0xb2d3c9}))
 floor.position.y=-2.5;floor.rotation.x=-pi*.5;root.add(floor)
 return {root,spin}
}
export function grove(scene,lightSource,sky){
 const cached=[]
 let active,index=-1
 const geom=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(80*3),3)
 geom.setAttribute('position',xyz)
 const sparkle=new T.Points(geom,new T.PointsMaterial({color:0xffefa5,size:.097,transparent:true,opacity:.68,depthWrite:false}))
 sparkle.frustumCulled=false;scene.add(sparkle)
 function change(i){
  if(index===i)return
  if(active)active.root.visible=false
  index=i
  active=cached[i]??=place(scene,i)
  active.root.visible=true
  const p=palettes[i]
  const night=i===2
  if(!active.dawn){
   const skyCanvas=document.createElement('canvas')
   skyCanvas.width=2;skyCanvas.height=384
   const ctx=skyCanvas.getContext('2d')
   const bg=ctx.createLinearGradient(0,0,0,384)
   bg.addColorStop(0,'#'+p.sky.toString(16))
   bg.addColorStop(.72,'#'+p.far.toString(16))
   ctx.fillStyle=bg;ctx.fillRect(0,0,2,384)
   active.dawn=new T.CanvasTexture(skyCanvas)
   active.dawn.colorSpace=T.SRGBColorSpace
  }
  scene.background=active.dawn
  scene.fog=new T.Fog(p.far,15,night?36:31)
  lightSource.color.set(night?0xf4f0ff:i?0xfff0df:0xfff6e8)
  lightSource.intensity=night?1.52:1.78
  sky.color.set(night?0xd6dbff:0xfffcf8)
  sky.groundColor.set(night?0xbcb5de:0xe3dbce)
  sparkle.material.color.set(night?0xffda6f:i?0xff8f78:0xfffae6)
 }
 function tick(t){
  for(const m of active.spin)m.rotation.z=t*.57
  for(let i=0;i<xyz.count;i++){
   const a=i*2.49+t*.025,r=radius+.18+(i%9)*.379
   xyz.setXYZ(i,Math.cos(a)*r,(i*1.117+t*.32)%5.23,Math.sin(a)*r)
  }
  xyz.needsUpdate=true
 }
 return {change,tick}
}
