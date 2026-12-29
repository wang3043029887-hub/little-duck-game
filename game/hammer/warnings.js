import * as T from 'three'
import {pi,tau} from './sculpt.js'
import {clamp,radius} from './patterns.mjs'

// The marker is painted on the ground, in world units. Stripes are exactly
// two body radii wide and the ring has a genuinely safe hollow centre.
export function warnings(scene){
 const canvas=document.createElement('canvas')
 const span=2*(radius+.2),size=768
 canvas.width=canvas.height=size
 const pen=canvas.getContext('2d')
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.minFilter=T.LinearFilter;map.generateMipmaps=false
 const plane=new T.Mesh(new T.PlaneGeometry(span,span),
  new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
 plane.rotation.x=-pi/2;plane.position.y=.027;plane.renderOrder=2
 scene.add(plane)
 const arc=(r,a=0,b=tau)=>{pen.beginPath();pen.arc(0,0,r,a,b)}
 const fill=c=>{pen.fillStyle=c;pen.fill()}
 const line=(w,c)=>{pen.lineWidth=w;pen.strokeStyle=c;pen.stroke()}
 const chalk='#fff8ce',red='#cf2146',fire='#ff553a'
 function marker(h){
  if(h.elapsed<0)return
  pen.save();pen.translate(h.x,h.z)
  const ratio=clamp(h.elapsed/h.wind,0,1),r=h.r
  const color=ratio>.73?red:fire
  const bright=ratio>.73?chalk:'#ffebad'
  pen.globalAlpha=h.done?Math.max(0,1-(h.elapsed-h.end)/.219):1
  pen.lineJoin='round'
  if(h.type==='line'){
   pen.rotate(Math.atan2(h.dz,h.dx))
   pen.beginPath();pen.roundRect(-r,-r,h.length+2*r,r*2,r)
   fill(color+'66');line(.117,red);line(.042,bright)
   pen.clip()
   pen.fillStyle=color+'8c';pen.fillRect(-r,-r,(h.length+2*r)*ratio,2*r)
   for(let x=.21;x<h.length+.13;x+=1.05){
    pen.beginPath();pen.moveTo(x-.24,-r*.43);pen.lineTo(x+.084,0);pen.lineTo(x-.24,r*.43)
    line(.16,red);line(.087,bright)
   }
  }else if(h.type==='wave'){
   const front=ratio<1?.5+1.52*(1-ratio):h.front
   arc(front);line(2*r+.09,red);line(2*r,color)
   line(.089,bright)
   arc(front+r);line(.052,bright)
   if(ratio<1){
    arc(2.38);line(.06,red)
    arc(2.38,-pi/2,tau*ratio-pi/2);line(.125,bright)
   }
  }else{
   arc(r);fill(color+'54');line(.126,red);line(.05,bright)
   arc(r*ratio);fill(color+'6b');line(.052,chalk)
   arc(r,-pi/2,tau*ratio-pi/2);line(.126,chalk)
   pen.beginPath();pen.moveTo(0,-.353);pen.lineTo(0,.094)
   pen.lineCap='round';line(.225,red);line(.124,bright)
   pen.beginPath();pen.arc(0,.312,.091,0,tau);fill(bright)
  }
  pen.restore()
 }
 return marks=>{
  plane.visible=!!marks.length
  if(!plane.visible)return
  pen.clearRect(0,0,size,size)
  pen.save();pen.translate(size/2,size/2);pen.scale(size/span,size/span)
  arc(radius+.1);pen.clip()
  for(const h of marks)marker(h)
  pen.restore()
  map.needsUpdate=true
 }
}
