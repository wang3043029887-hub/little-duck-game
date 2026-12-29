import {icon} from './town-icons.js'
import {frameIcon} from './frame-icons.js'
import {article,lookAt,saveLook,wearLook,outfit} from './wardrobe.mjs'
import {save,persist} from './world.js'
import {sound} from './sound.js'

function thumbnail(id){
 const item=article(id)
 if(item.slot==='eyes')return frameIcon(item.id,item.color)
 if(item.slot==='bow')return '<span style="--ribbon:'+item.color+'">'+icon('bow',true)+'</span>'
 return icon(id,true)
}
const strip=ids=>ids.length?ids.map(thumbnail).join(''):icon('duck',true)
const names=ids=>ids.length?ids.map(id=>article(id).name).join('、'):'原装小牙'

export function createLooks(root,book,wear){
 const button=document.createElement('button')
 button.type='button';button.id='looks-open'
 button.setAttribute('aria-label','我的搭配')
 button.setAttribute('aria-keyshortcuts','T')
 button.title='我的搭配 (T)'
 button.innerHTML=icon('boutique',true)+icon('heart',true)
 button.setAttribute('aria-haspopup','dialog')
 root.append(button)
 const dialog=document.createElement('dialog')
 dialog.id='looks';dialog.setAttribute('aria-labelledby','looks-title');document.body.append(dialog)
 let confirm=-1
 function render(){
  const current=outfit(save,book.data)
  const cards=[0,1,2].map(i=>{
   const ids=lookAt(save,book.data,i)
   const label=(i+1)+' 号搭配'
   const action=confirm===i?'替换':ids?'改存':'保存'
   const here=ids&&ids.length===current.length&&current.every(id=>ids.includes(id))
   return '<div class="look-card"><b>'+(i+1)+'</b>'+
    (ids?'<button class="accessories" data-wear="'+i+'" aria-pressed="'+here+'" aria-label="换上'+label+'，'+names(ids)+'">'+strip(ids)+'<em>'+(here?icon('tick'):'穿')+'</em></button>':
      '<span class="accessories blank" aria-label="空位">'+icon('boutique')+'</span>')+
    '<button class="write" data-write="'+i+'" aria-label="'+action+label+'">'+action+'</button></div>'
  }).join('')
  dialog.innerHTML='<header><strong id="looks-title">我的搭配</strong><button aria-label="关闭搭配" class="close-looks">'+icon('back')+'</button></header>'+
   '<div class="wearing"><span>已穿</span><div class="accessories" role="img" aria-label="'+names(current)+'">'+strip(current)+'</div></div>'+
   cards+'<div class="look-alert" role="status" hidden></div>'
 }
 function error(){
  const note=dialog.querySelector('.look-alert')
  note.hidden=false;note.textContent='保存失败，请检查浏览器空间'
 }
 function show(){
  if(dialog.open)return
  confirm=-1;render();dialog.showModal()
 }
 button.onclick=show
 dialog.onclick=e=>{
  if(e.target===dialog||e.target.closest('.close-looks')){dialog.close();return}
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.write!==undefined){
   const i=Number(b.dataset.write)
   const replace=lookAt(save,book.data,i)!==null&&confirm!==i
   if(!replace){
    const next={...save}
    if(!saveLook(next,book.data,i)||!persist(next))return error()
    sound('on')
   }
   confirm=replace?i:-1;render()
   dialog.querySelector('[data-'+(replace?'write':'wear')+'="'+i+'"]')?.focus()
   return
  }
  if(b.dataset.wear!==undefined){
   const prior={...save},next={...save},journal={...book.data}
   if(!wearLook(next,journal,Number(b.dataset.wear)))return
   if(!persist(next))return error()
   if(journal.star!==book.data.star){
    book.data.star=journal.star
    if(!book.saveOutfit()){persist(prior);return error()}
   }
   dialog.close();sound('on');wear()
  }
 }
 return {show,refresh(){if(dialog.open){confirm=-1;render()}},get open(){return dialog.open}}
}
