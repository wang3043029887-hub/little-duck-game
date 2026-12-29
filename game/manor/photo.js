// Preview and download the WebGL frame only. No world save, upload, or
// duplicated screenshot data in the browser's limited storage.
import {canvas,render} from './view.js'
import {icon} from './icons.js'
import {skies,weatherTypes} from './rules.mjs'
import {sound} from './feedback.js'

export function createPhoto(api){
 const {s,farm}=api,original=canvas.getAttribute('aria-label')
 const bar=document.createElement('div'),review=document.createElement('dialog')
 bar.id='photo-bar';bar.hidden=true
 bar.setAttribute('role','group');bar.ariaLabel='庄园取景'
 const control=(action,id,title,style='')=>'<button data-shot="'+action+'" class="'+style+'" title="'+title+'" aria-label="'+title+'">'+(id?icon(id,28):'')+'</button>'
 bar.innerHTML=control('back','close','退出取景 [Esc]')+control('sky',null,'切换光照')+
  control('snap','camera','拍下庄园 [P]','snap')+control('weather',null,'切换天气')+control('overview','map','切换全景 [M]')
 review.id='photo-review'
 review.ariaLabel='查看庄园照片'
 review.innerHTML='<img alt="刚拍下的庄园"><footer><button class="cta cream">'+icon('rotate',23)+'重拍</button>'+
  '<a class="cta lime" download>'+icon('camera',24)+'保存</a></footer>'
 document.body.append(bar,review)
 const button=id=>bar.querySelector('[data-shot="'+id+'"]')
 const img=review.querySelector('img'),save=review.querySelector('a')
 let preview='',generation=0
 function sync(){
  for(const [key,options,title] of [['sky',skies,'光照'],['weather',weatherTypes,'天气']]){
   const el=button(key)
   el.ariaLabel=el.title=title+' · '+options[s[key]]+'，点击切换'
   el.innerHTML=icon(s[key],30)
  }
 }
 function enter(){
  if(api.mode!=='farm'||api.net?.guest||farm.planning||!bar.hidden)return
  api.reset();farm.stop();farm.hideHover()
  api.ui.close()
  sync();bar.hidden=false;document.body.classList.add('framing')
  canvas.ariaLabel='拖动或用 Q、F 转动镜头，滚轮缩放，P 拍照，Esc 退出'
  canvas.focus({preventScroll:true})
 }
 function closeReview(){
  if(review.open)review.close()
  if(preview)URL.revokeObjectURL(preview)
  img.removeAttribute('src');save.removeAttribute('href')
  preview=''
  canvas.focus({preventScroll:true})
 }
 function exit(){
  if(bar.hidden)return
  generation++;closeReview();api.reset()
  bar.hidden=true;button('snap').disabled=false
  document.body.classList.remove('framing')
  canvas.setAttribute('aria-label',original)
 }
 function take(){
  if(bar.hidden||review.open||button('snap').disabled)return
  const token=++generation
  api.reset()
  button('snap').disabled=true
  function done(blob){
   if(token!==generation)return
   button('snap').disabled=false
   if(!blob){exit();api.toast('没有拍下来，请重试');return}
   img.src=save.href=preview=URL.createObjectURL(blob)
   save.download='小牙庄园-'+skies[s.sky]+'-'+weatherTypes[s.weather]+'-'+Date.now()+'.png'
   review.showModal()
   sound('tap')
  }
  // Render and start encoding in the same task, before the GPU buffer clears.
  try{render();canvas.toBlob(done,'image/png')}catch{done(null)}
 }
 function key(code){
  if(review.open){if(code==='Escape')closeReview();return}
  if(code==='Escape'||code==='KeyV')exit()
  else if(code==='KeyP')take()
  else if(code==='KeyM')farm.overview()
  else if(code==='KeyR')farm.resetCam()
 }
 bar.onclick=e=>{
  const id=e.target.closest('button')?.dataset.shot
  if(!id)return
  if(id==='back')return exit()
  if(id==='snap')return take()
  if(id==='overview')return farm.overview()
  if(id==='weather'||id==='sky'){
   const keys=Object.keys(id==='sky'?skies:weatherTypes)
   s[id]=keys[(keys.indexOf(s[id])+1)%keys.length]
   api.save();sync()
  }
 }
 review.querySelector('button').onclick=closeReview
 review.oncancel=e=>{e.preventDefault();closeReview()}
 return {enter,exit,key,sync,get active(){return !bar.hidden},get reviewing(){return review.open}}
}
