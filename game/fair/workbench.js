import {lots,paints,trinket,trinkets,turns,sameLot} from './lots.mjs'
import {earned} from './rules.mjs'
import {pic,btn,disc} from './art.js'

const tone=n=>'#'+n.toString(16).padStart(6,'0')
const only=(cmd,label,icon,key,off)=>disc(cmd,label,icon,key).replace('<button',off?'<button disabled':'<button')

// Live, multi-spot draft. Only the checkmark persists. A locked sample is a
// temporary preview at one location; changing spots restores the real draft.
export function workbench({modal,store,say,show,exit,preview,sfx,index=0}){
 const original=store.data.lots,history=[]
 let draft=original.slice(),sample=null,swap=-1,drag=null
 const picked=()=>sample||draft[index]
 const changed=()=>draft.some((v,i)=>!sameLot(original[i],v))
 const needed=()=>Math.max(0,(trinket(sample?.id)?.need||0)-earned(store.data))
 function draw(focus){
  const choice=picked(),credits=earned(store.data)
  const item=trinket(choice?.id),hint=needed()
  const colorButtons=paints.map(([name,c],i)=>
    '<button class="lot-tone" style="--tone:'+tone(c)+'" data-do="tone-'+i+'" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(choice?.paint===i)+'" '+(!choice?'disabled':'')+'>'+(choice?.paint===i?pic('tick'):'')+'</button>').join('')
  const tray=trinkets.map(({id,title,name,need},i)=>{
   const locked=need>credits
   return '<button data-do="item-'+id+'" class="lot-item" title="'+name+(locked?' · 还需 '+(need-credits)+' 张星票':'')+' ('+(i+1)+')" aria-label="'+name+(locked?'，'+need+' 张星票可用':'')+'" aria-pressed="'+(choice?.id===id)+'">'+pic(id)+
   (locked?'<small>'+pic('lock')+need+'</small>':'<b>'+title+'</b>')+'</button>'
  }).join('')
  const home=lots[index].name
  show('edit','<div class="lot-head">'+disc('cancel','放弃更改','close','Esc')+
   '<div class="lot-pos">'+disc('prev','上一处','left','←')+'<strong aria-live="polite">'+home+' <small>'+(index+1)+'/'+lots.length+'</small></strong>'+disc('after','下一处','right','→')+'</div>'+
   btn('accept',hint?'还需 '+hint+' 张星票':'保存布置',hint?pic('lock')+hint:pic('tick')+'保存','lot-yes')+'</div>'+
   '<div class="lot-view" aria-label="左右拖动转向" tabindex="-1"></div>'+
   '<div class="lot-foot"><div class="lot-row">'+
   only('revert','撤销上一步','undo','Z',!history.length&&!sample&&swap<0)+
   '<div class="lot-tones">'+colorButtons+'</div>'+
   only('turn','转动','rightway','R',!choice)+
   only('swap',swap<0?'移动或交换两处布置':'此处交换','swap','M',swap<0?!choice||!!sample:false)+
   only('clear','收回摆件','clearspot','Del',!choice)+'</div>'+
   '<div class="lot-tray">'+tray+'</div></div>','[data-do="'+(focus||'after')+'"]')
  modal.querySelector('[data-do=accept]').setAttribute('aria-disabled',!!hint)
  modal.querySelector('[data-do=swap]').setAttribute('aria-pressed',swap>=0)
  const view=modal.querySelector('.lot-view')
  if(swap>=0||hint||!item||store.data.scene==='classic'){
   const info=swap>=0?(swap===index?'用箭头选位置，再点交换':'与'+lots[swap].name+'交换'):
     hint?item.name+' · 还需 '+hint+' 张星票':!item?'选一件摆在这里':changed()?'保存后启用彩旗街景':'原街暂时隐藏摆件'
   view.innerHTML='<span class="lot-tip" role="status">'+info+'</span>'
  }
  view.onpointerdown=e=>{
   if(e.button!==0||!picked()||swap>=0)return
   drag={x:e.clientX,id:e.pointerId};view.setPointerCapture(e.pointerId)
  }
  view.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return
    const diff=e.clientX-drag.x
   drag=null
   if(Math.abs(diff)>18)modify({turn:(choice.turn+turns+Math.sign(diff))%turns},'turn')
  }
  const next=draft.slice();next[index]=choice
  preview(next,index,view)
 }
 function remember(){
  if(history.length>=64)history.shift()
  history.push({index,draft:draft.slice()})
 }
 function modify(value,cmd){
  if(swap>=0)return say('先用箭头选位置，再点交换。撤回可取消。')
  const next=value?{...picked(),...value}:null
  if(trinket(next?.id)?.need>earned(store.data))sample=next
  else{
   sample=null
   if(!sameLot(draft[index],next)){
    remember();draft[index]=next
   }
  }
  draw(cmd);sfx('on')
 }
 function close(saved){
  preview(null)
  exit(saved)
 }
 function perform(cmd){
  const [action,id]=cmd.split('-')
  const current=picked()
  switch(action){
   case 'prev':case 'after':
    sample=null;index=(index+(action==='after'?1:-1)+lots.length)%lots.length
    return draw(cmd)
   case 'item':return modify({id,paint:current?.paint||0,turn:current?.turn||0},cmd)
   case 'clear':if(current)modify(null,'item-whirl');break
   case 'tone':if(current)modify({paint:+id},cmd);break
   case 'turn':if(current)modify({turn:(current.turn+1)%turns},cmd);break
   case 'swap':
    if(swap<0){
     if(!current||sample)return
     swap=index
    }else{
     if(swap!==index){
      remember()
      const old=draft[index]
      draft[index]=draft[swap];draft[swap]=old
     }
     swap=-1
    }
    sample=null
    return draw(swap>=0?'after':'swap')
   case 'revert':
    if(swap>=0)swap=-1
    else if(sample)sample=null
    else if(history.length){
     const last=history.pop()
     draft=last.draft;index=last.index
    }
    return draw('after')
   case 'cancel':return close(false)
   case 'accept':
    if(swap>=0)return say('点交换放在这里，或撤回')
    if(needed())return say('暂时只能试看，点撤回恢复原样')
    if(changed()&&!store.place(original,draft))return say('未保存，请检查存储空间或其他窗口的布置')
    sfx('buy');return close(true)
  }
 }
 draw()
 return {perform,key(code){
  const cmd={ArrowLeft:'prev',ArrowRight:'after',KeyR:'turn',KeyM:'swap',KeyZ:'revert',Delete:'clear',
    KeyC:'tone-'+(((picked()?.paint||0)+1)%paints.length)}[code]||(/^Digit[1-9]$/.test(code)?'item-'+trinkets[Number(code.slice(-1))-1].id:'')
  if(!cmd)return false
  perform(cmd);return true
 },cancel(){close(false)}}
}
