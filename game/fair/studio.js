import {lots} from './lots.mjs'
import {stamped,stamps} from './rules.mjs'
import {pic,btn,disc,portrait as friend} from './art.js'

const bound=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
const cast=['独照','合照','绒绒','麦麦','梨梨','风景']
const actors=i=>[pic('duck'),pic('group'),friend(0),friend(1),friend(2),pic('noframe')][i]
const stopNames=['原地','游园车',...lots.map(l=>l.name),'拱门']
const date=()=>new Date().toLocaleDateString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'})

// Postcard graphics are painted in the game itself. No HUD pixels, profile
// data or remote images enter the final photograph.
function paper(canvas,style,image){
 const {width:w,height:h}=canvas,ctx=canvas.getContext('2d'),s=Math.min(w,h)/72
 ctx.clearRect(0,0,w,h)
 if(!style)return
 const {color,tint}=style
 ctx.save()
 ctx.strokeStyle='#fff8de';ctx.lineWidth=s*4;ctx.strokeRect(0,0,w,h)
 ctx.lineWidth=s*.46;ctx.strokeStyle=color;ctx.setLineDash([s*.98,s*.68])
 ctx.strokeRect(s,s,w-2*s,h-2*s)
 ctx.setLineDash([])
 ctx.translate(w-s*7.8,h-s*7.8)
 ctx.rotate(.126);ctx.scale(s,s)
 ctx.fillStyle='#fff7dc'
 ctx.shadowColor='#37203b42';ctx.shadowOffsetY=s*.44;ctx.shadowBlur=s*.62
 ctx.beginPath()
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24,r=i%2?5.84:6.4
  ctx.lineTo(r*Math.cos(a),r*Math.sin(a))
 }
 ctx.closePath();ctx.fill()
 ctx.shadowColor='transparent'
 ctx.fillStyle=tint;ctx.strokeStyle=color;ctx.lineWidth=.26
 ctx.beginPath();ctx.arc(0,0,5.24,0,Math.PI*2);ctx.fill();ctx.stroke()
 ctx.setLineDash([.13,.38]);ctx.lineWidth=.23
 ctx.beginPath();ctx.arc(0,0,4.61,0,Math.PI*2);ctx.stroke()
 if(image?.naturalWidth)ctx.drawImage(image,-3.53,-3.53,7.06,7.06)
 ctx.restore()
 ctx.save()
 ctx.translate(s*3.4,h-s*7);ctx.scale(s,s)
 ctx.font='bold 1.8px "Microsoft YaHei",system-ui'
 const label='麦芽街  /  '+style.name+'  ·  '+date(),length=ctx.measureText(label).width
 ctx.fillStyle='#fff9e6';ctx.beginPath();ctx.roundRect(0,0,length+2.9,3.95,1.98);ctx.fill()
 ctx.fillStyle=color;ctx.textBaseline='middle';ctx.fillText(label,1.45,2.06)
 ctx.restore()
}

export function createStudio({modal,store,show,say,portrait,sfx,frame,exit}){
 const designs=[null,...stamps(store.data)]
 let style=frame&&stamped(store.data,frame)?frame:null
 let index=0,who=style?1:0,angle=0,scale=1,tilt=0,drag=null,link='',active=true,taking=false,icon=null
 const camera=portrait()
 function position(){camera.pose({index,who,scale,angle,tilt})}
 function backdrop(){
  const overlay=modal.querySelector('.snap-frame')
  if(!overlay)return
  const {width,height}=camera.canvas
  if(overlay.width!==width||overlay.height!==height){
   overlay.width=width;overlay.height=height
  }
  paper(overlay,style,icon)
 }
 function cleanup(){
  if(link)URL.revokeObjectURL(link)
  link=''
 }
 function draw(first='shoot'){
  cleanup();drag=null
  const frame=btn('border',style?'相框 · '+style.name:'切换相框',pic(style?.icon||'album')+(style?.title||'相框'),'snap-border','F')
  show('snap','<canvas class="snap-frame" aria-hidden="true"></canvas><div class="lot-head">'+
   disc('leave','收起相机','close','Esc')+'<div class="lot-pos">'+
   disc('prev','上一处','left','←')+'<strong aria-live="polite">'+stopNames[index]+' <small>'+(index+1)+'/'+stopNames.length+'</small></strong>'+
   disc('after','下一处','right','→')+'</div>'+disc('reset','镜头回正','aim','R')+'</div>'+
   '<div class="lot-view" aria-label="拖动构图，滚轮缩放"></div>'+
   '<div class="snap-actions">'+btn('actor','邀请邻居 · '+cast[who],actors(who)+cast[who],'snap-actor','C')+
   disc('zoomout','拉远','minus','−')+btn('shoot','拍照',pic('camera'),'snap-shoot','P')+
   disc('zoomin','拉近','plus','+')+frame+'</div>','[data-do="'+first+'"]')
  const view=modal.querySelector('.lot-view')
  view.onpointerdown=e=>{
   if(e.button!==0)return
   view.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,tilt}
  }
  view.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   angle=bound(drag.angle-(e.clientX-drag.x)*1.3/innerWidth,-.55,.55)
   tilt=bound(drag.tilt+(e.clientY-drag.y)*1.5/innerHeight,-.38,.55)
   position()
  }
  view.onlostpointercapture=()=>drag=null
  view.onwheel=e=>{e.preventDefault();zoom(Math.exp(-.001*e.deltaY))}
  icon=null
  if(style){
   icon=new Image()
   icon.onload=backdrop
   icon.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(pic(style.icon).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" '))
  }
  camera.freeze(false)
  position();backdrop()
 }
 function zoom(factor){
  scale=bound(scale*factor,.76,1.68)
  position()
 }
 function capture(){
  if(taking)return
  if(icon&&!icon.naturalWidth)return say('相框准备中')
  taking=true
  try{
   camera.render(0)
   backdrop()
   const photo=document.createElement('canvas')
   photo.width=camera.canvas.width;photo.height=camera.canvas.height
   const pen=photo.getContext('2d')
   pen.drawImage(camera.canvas,0,0)
   pen.drawImage(modal.querySelector('.snap-frame'),0,0)
   sfx('on')
   photo.toBlob(blob=>{
    taking=false
    if(!active)return
    if(!blob)return say('照片没有保存，请再拍一次')
    link=URL.createObjectURL(blob)
    camera.freeze(true)
    show('review','<img alt="刚拍下的麦芽街照片"><div class="f-bottom">'+
     disc('leave','收起相机','close')+btn('again','重拍',pic('replay')+'重拍','f-chip')+
     btn('download','下载照片',pic('download')+'保存','f-go')+'</div>','[data-do="download"]')
    modal.querySelector('img').src=link
   },'image/png')
  }catch{
   taking=false;say('无法生成照片，请再拍一次')
  }
 }
 function cancel(){
  active=false;cleanup()
  window.removeEventListener('resize',backdrop)
  camera.destroy();exit()
 }
 function perform(cmd){
  if(cmd==='leave')return cancel()
  if(taking)return
  if(link){
   if(cmd==='again')return draw()
   if(cmd==='download'){
    const a=document.createElement('a')
    a.href=link;a.download='小牙-'+(style?.name||'麦芽街')+'-'+Date.now()+'.png'
    a.click()
   }
   return
  }
  if(cmd==='prev'||cmd==='after'){
   index=(index+(cmd==='after'?1:-1)+stopNames.length)%stopNames.length
   scale=1;angle=0;tilt=0
  }else if(cmd==='actor')who=(who+1)%cast.length
  else if(cmd==='border'){
   if(designs.length===1)return say('集章册里每完成一条路线，就有一款新相框')
   style=designs[(designs.indexOf(style)+1)%designs.length]
  }else if(cmd==='reset'){scale=1;angle=0;tilt=0}
  else if(cmd==='shoot')return capture()
  else if(cmd==='zoomin'||cmd==='zoomout')return zoom(cmd==='zoomin'?1.12:1/1.12)
  else return
  draw(cmd)
 }
 function key(code){
  if(link&&code==='KeyP'){perform('again');return true}
  const cmd={KeyP:'shoot',KeyC:'actor',KeyR:'reset',KeyF:'border',Equal:'zoomin',Minus:'zoomout',ArrowLeft:'prev',ArrowRight:'after'}[code]
  if(cmd){perform(cmd);return true}
  if(!['KeyW','KeyA','KeyS','KeyD'].includes(code)||link)return false
  angle=bound(angle+(code==='KeyA'?-.05:code==='KeyD'?.05:0),-.55,.55)
  tilt=bound(tilt+(code==='KeyW'?.05:code==='KeyS'?-.05:0),-.38,.55)
  position()
  return true
 }
 window.addEventListener('resize',backdrop)
 draw()
 return {perform,key,cancel}
}
