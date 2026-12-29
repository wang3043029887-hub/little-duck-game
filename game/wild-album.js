import {species,butterflyKey as key,validButterfly} from './butterfly-photos.mjs'
import {stops} from './wild-trails.mjs'
import {icon} from './town-icons.js'

const byId=id=>document.getElementById(id)
const color=value=>'#'+value.toString(16).padStart(6,'0')
function badge(i){
 const kind=species[i]||species[0]
 const wing='<path d="M15 17C-1 -6 -4 20 9 18C0 27 10 34 15 20Z" fill="'+color(kind.wing)+'"/>'+
  '<ellipse cx="8" cy="12" rx="3" ry="4" fill="'+color(kind.light)+'" stroke="none"/><circle cx="10" cy="24" r="2" fill="#fff" stroke="none"/>'
 return '<svg viewBox="0 0 32 32" aria-hidden="true" style="stroke:'+color(kind.edge)+'">'+wing+
  '<g transform="translate(32,0) scale(-1,1)">'+wing+'</g><path d="M12 6Q16 9 16 16Q16 9 20 6M16 12V23" stroke-linecap="round" fill="none" stroke-width="2"/></svg>'
}
function read(i){
 try{
  const url=localStorage.getItem(key(i))
  if(validButterfly(url))return url
 }catch{}
 return null
}
function miniature(image){
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,360/Math.max(image.naturalWidth,image.naturalHeight))
 canvas.width=Math.max(1,Math.round(image.naturalWidth*scale))
 canvas.height=Math.max(1,Math.round(image.naturalHeight*scale))
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
 return canvas.toDataURL('image/jpeg',.82)
}

export function createAlbum(actions){
 const open=byId('field-book'),dialog=byId('butterflies'),keep=byId('keep-shot'),note=byId('keep-hint')
 let photos=species.map((_,i)=>read(i)),focus=-2,shot=-1,replacing=false
 const total=()=>photos.filter(Boolean).length
 function update(index,force=false){
  if(index===focus&&!force)return
  focus=index
  open.innerHTML=badge(index)+(index>=0&&photos[index]?icon('tick'):total()+'/4')
  open.classList.toggle('spotted',index>=0)
  open.title=(species[index]?.name||'寻蝶相册')+' · '+total()+'/4 (B)'
  open.setAttribute('aria-label',open.title)
 }
 function render(){
  const sheets=species.map((kind,i)=>{
   const place=stops[kind.id].name
   const found=!!photos[i]
   return '<article class="'+(found?'collected':'')+'">'+
    '<div class="sample">'+(found?'<img alt="'+kind.name+'合照">':badge(i))+'</div>'+
    '<button data-walk="'+kind.id+'" aria-label="去'+place+'找'+kind.name+'" title="去'+place+'">'+
    badge(i)+'<span>'+place+'</span>'+icon('right')+'</button></article>'
  })
  dialog.innerHTML='<header>'+badge(focus)+'<strong>寻蝶相册　'+total()+'/4</strong><button type="button" aria-label="收起相册">'+icon('back')+'</button></header>'+
   '<div class="specimens">'+sheets.join('')+'</div><p role="status">'+(total()===4?'四处都留下了合照。':'点地名前往，拍到蝴蝶后可入册。')+'缩略图仅存此浏览器。</p>'
  dialog.querySelectorAll('article').forEach((el,i)=>{if(photos[i])el.querySelector('img').src=photos[i]})
 }
 function show(){
  if(dialog.open||open.hidden)return
  actions.pause()
  render()
  dialog.showModal()
 }
 open.onclick=show
 dialog.onclick=e=>{
  const b=e.target.closest('button')
  if(!b&&e.target!==dialog)return
  if(b?.dataset.walk){
   const blocked=actions.walk(b.dataset.walk)
   if(blocked){dialog.querySelector('p').textContent=blocked;return}
  }
  dialog.close()
 }
 function present(i){
  shot=i;replacing=false;note.hidden=true
  keep.hidden=!species[i];keep.disabled=false
  if(keep.hidden)return
  keep.title=species[shot].name+' · 收藏此照片的缩略图'
  keep.innerHTML=badge(shot)+(photos[shot]?'换照':'入册')
 }
 keep.onclick=()=>{
  if(!species[shot])return
  if(photos[shot]&&!replacing){
   replacing=true;keep.innerHTML=badge(shot)+'替换'
   note.textContent='替换相册中这张合照？';note.hidden=false
   return
  }
  const image=byId('review').querySelector('img')
  if(!image.naturalWidth)return
  try{
   const url=miniature(image)
   localStorage.setItem(key(shot),url)
   photos[shot]=url;keep.disabled=true;keep.innerHTML=icon('tick')+'入册'
   note.hidden=false
   note.textContent=species[shot].name+'　'+total()+'/4'
   update(focus,true)
  }catch{
   note.textContent='相册没有存下，仍可保存原图。';note.hidden=false
  }
 }
 function reload(){photos=species.map((_,i)=>read(i));update(focus,true);if(dialog.open)render()}
 addEventListener('storage',e=>{if(!e.key||species.some((_,i)=>e.key===key(i)))reload()})
 addEventListener('pageshow',e=>{if(e.persisted)reload()})
 update(-1)
 return {show,present,update,get open(){return dialog.open},recording(on){open.hidden=on}}
}
