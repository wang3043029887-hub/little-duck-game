import {unlock} from './sound.js'
const keys={KeyJ:'light',KeyK:'heavy',KeyL:'comet',KeyQ:'comet',Space:'dash'}
const mouseButtons={light:1,heavy:2}
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
export function controls(canvas,active,action,command){
 const held=new Set(),presses=new Map(),stick=document.getElementById('stick')
 let joystick=null,tx=0,tz=0,shift='',keyLayer
 const down=(a,b)=>held.has(a)||held.has(b)
 function pressed(kind){
  for(const p of presses.values())if(p.kind===kind||(p.buttons&mouseButtons[kind]))return true
  return false
 }
 function showPresses(){
  for(const button of document.querySelectorAll('[data-attack]')){
   button.classList.toggle('held',pressed(button.dataset.attack))
  }
 }
 function read(){
  const x=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))+tx
  const z=Number(down('KeyS','ArrowDown'))-Number(down('KeyW','ArrowUp'))+tz
  const scale=Math.max(1,Math.hypot(x,z))
  return {x:x/scale,z:z/scale,light:held.has('KeyJ')||pressed('light')}
 }
 function restore(){
  tx=tz=0;joystick=null
  stick.classList.remove('moving')
  stick.style.left=stick.style.top=stick.firstChild.style.transform=''
 }
 function reset(){
  keyLayer?.(null,false)
  held.clear();shift=''
  if(joystick&&canvas.hasPointerCapture(joystick.id))canvas.releasePointerCapture(joystick.id)
  for(const [id,{owner}] of presses){
   if(owner.hasPointerCapture(id))owner.releasePointerCapture(id)
  }
  presses.clear();showPresses();restore()
 }
 function pad(e){
  const dx=e.clientX-joystick.x,dz=e.clientY-joystick.y,n=Math.hypot(dx,dz)
  const range=Math.max(stick.offsetWidth*.385,32),r=Math.max(range,n)
  tx=n<5?0:dx/r;tz=n<5?0:dz/r
  stick.firstChild.style.transform='translate('+tx*range+'px,'+tz*range+'px)'
 }
 // A second mouse button changes the existing pointer rather than creating
 // another one. Track its rising edge separately from the left-button hold.
 function move(e){
  if(joystick?.id===e.pointerId)pad(e)
  const pointer=presses.get(e.pointerId)
  if(pointer?.buttons===undefined||pointer.buttons===e.buttons)return
  const added=e.buttons&~pointer.buttons
  pointer.buttons=e.buttons
  showPresses()
  if(active()){
   if(added&1)action('light',read())
   if(added&2)action('heavy',read())
  }
 }
 function up(e){
  if(joystick?.id===e.pointerId)restore()
  if(presses.delete(e.pointerId))showPresses()
 }
 document.addEventListener('pointerdown',e=>{
  unlock()
  if(!active())return
  const button=e.target.closest('[data-attack]')
  if(!button&&e.target!==canvas)return
  e.preventDefault()
  if(!button&&e.pointerType!=='mouse'&&e.clientX<innerWidth*.52){
   if(!joystick){
    joystick={id:e.pointerId,x:e.clientX,y:e.clientY}
    stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px'
    stick.classList.add('moving')
    canvas.setPointerCapture(e.pointerId)
   }
   return
  }
  const kind=button?.dataset.attack||({0:'light',2:'heavy'}[e.button])
  if(!kind)return
  const owner=button||canvas
  const mouse=e.pointerType==='mouse'&&(!button||button.dataset.attack==='light')
  presses.set(e.pointerId,mouse?{owner,buttons:0}:{kind,owner})
  owner.setPointerCapture(e.pointerId)
  if(mouse)return move(e)
  showPresses()
  action(kind,read())
 })
 document.addEventListener('pointermove',move)
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,up)
 document.addEventListener('contextmenu',e=>e.preventDefault())
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-cmd]')
  if(!b)return
  if(b.dataset.attack){
   if(!e.detail&&active())action(b.dataset.attack,read())
   return
  }
  command(b.dataset.cmd,e.detail>0)
 })
 window.addEventListener('keydown',e=>{
  const code=e.code,btn=e.target.closest?.('button')
  if(e.target.closest?.('input,textarea')){
   if(code==='Escape'){e.preventDefault();command('key-Escape')}
   return
  }
  const isShift=code==='ShiftLeft'||code==='ShiftRight'
  if(!isShift&&!movement.includes(code)&&!e.repeat)shift=''
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
  // Shift is also used by ? and reverse Tab. Commit a standalone tap only
  // on release. Space and the onscreen button always dodge on press.
  if(isShift&&active()&&!e.repeat){shift=code;unlock();return}
  if(code==='Tab')return
  if((code==='Space'||code==='Enter')&&btn?.matches(':focus-visible'))return
  if(document.querySelector('dialog[open]')&&movement.includes(code))return
  if(!e.repeat)unlock()
  if(keyLayer?.(code,true,e.repeat)){e.preventDefault();return}
  if(active()&&(keys[code]||movement.includes(code))){
   e.preventDefault()
   if(!e.repeat){
    held.add(code)
    if(keys[code])action(keys[code],read())
   }
   return
  }
  if(code==='Escape'||code==='KeyP'||code==='Slash'||code==='Enter'||movement.includes(code)||/^Digit[1-3]$/.test(code)){
   e.preventDefault()
   if(!e.repeat)command('key-'+code)
  }
 })
 window.addEventListener('keyup',e=>{
  keyLayer?.(e.code,false)
  held.delete(e.code)
  if(shift&&shift===e.code){
   shift=''
   if(active())action('dash',read())
  }
 })
 return {read,reset,routeKeys(fn){keyLayer=fn}}
}
