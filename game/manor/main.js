import {measuringScene} from '../device-quality.mjs'
import * as T from 'three'
import * as R from './rules.mjs'
import {createFarm} from './farm.js'
import {createPhoto} from './photo.js'
import * as V from './view.js'
import {sound,toast,result,mute} from './feedback.js'
import {pointerDrag,wheelPixels} from '../controls.mjs?v=11'
import {isMuted,muteKey} from '../preferences.mjs'
import {farmFair} from '../fair/farm.js'
const {$,canvas}=V
let s,farm,ui,arena,net,photo,scene='farm',switching=false
let lastSaved=null
try{lastSaved=localStorage.getItem(R.slot)}catch{}
s=R.restore(lastSaved)
function saveNote(message=''){
 const note=$('save-state')
 note.textContent=message
 note.hidden=!message
}
function preferences(){
 s.sound=!isMuted(!s.sound)
 mute(!s.sound)
 V.resize(s.quality?1.6:1)
}
// Keep the single state object used by the farm, UI and arena. An active
// party owns a temporary copy of the host's fields and must never write it.
function syncFarm(){
 try{
  const raw=localStorage.getItem(R.slot)
  if(lastSaved===raw)return true
  if(!farm||scene!=='farm'||switching||net?.connected||farm.planning){
   saveNote('其他窗口有新进度 · 回庄园后同步')
   return false
  }
  lastSaved=raw
  farm.stop();farm.hideHover()
  Object.assign(s,R.restore(raw))
  preferences()
  farm.refresh()
  if(photo?.active)photo.sync()
  if(ui?.opened==='house'&&!s.build.house)ui.close()
  ui?.refresh()
  saveNote()
  toast('已同步另一窗口的庄园')
  return false
 }catch{saveNote('仅本次游玩 · 浏览器未允许存档');return false}
}
function save(){
 if(measuringScene)return false
 if(!syncFarm())return false
 try{
  const next=JSON.stringify(net?.saveData??s)
  if(next!==lastSaved)localStorage.setItem(R.slot,next)
  lastSaved=next;saveNote()
  return true
 }catch{saveNote('未存档 · 请检查浏览器可用空间');return false}
}
preferences()
if(lastSaved===null)save()
await V.duck()
$('load').querySelector('progress').value=1
const keys=new Set()
function reset(){
 keys.clear();resetPointer();arena?.release?.()
}
function commit(r,at,quiet=false){
 if(r.ok){save();ui?.refresh()}
 result(r,at,quiet)
 return r.ok
}
function travel(id){
 if(api.fair?.busy())return
 save()
 location.href=id==='town'?'index.html?return&from=manor':'meadow.html?from=manor'
}
const api={s,save,commit,sound,toast,travel,reset,syncFarm,get photo(){return photo},
 open:(id,data)=>ui?.open(id,data),redraw:()=>ui?.refresh(),
 get mode(){return scene},get farm(){return farm},get arena(){return arena},get ui(){return ui},get net(){return net},
 async play(area,food,support=false){
  if(api.fair?.busy())return
  if(scene!=='farm'||switching||!!net?.guest!==support)return
  switching=true
  try{
   if(!arena){const {createArena}=await import('./arena.js');arena=createArena(s,api)}
   if(!support&&!commit(R.enter(s,area,food),null,true))return
   if(support&&!net?.guest)return
   photo.exit();reset();farm.stop();ui.close();scene='arena'
   V.scenery.visible=false;V.battlefield.visible=true
   V.resetPose();V.clearBits();arena.start(area,food,support);ui.refresh();sound('start')
  }finally{switching=false}
 },
 home(){
  if(arena?.support&&net)net.ready=false
  reset();ui.close();arena?.stop();scene='farm'
  V.battlefield.visible=false;V.scenery.visible=true;V.lighting()
  V.clearBits();farm.back();syncFarm();ui.refresh()
 }}
farm=createFarm(s,api)
photo=createPhoto(api)
$('load').querySelector('progress').value=2
let fingers=new Map(),stick=null,touchX=0,touchY=0
function resetPointer(){
 for(const id of fingers.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
 fingers.clear();stick=null;touchX=touchY=0
 $('stick').classList.remove('on');farm?.hideHover()
 $('stick').firstElementChild.style.transform=''
 if(scene==='farm')canvas.style.cursor='grab'
}
const down=(...codes)=>codes.some(k=>keys.has(k))
function vector(){
 const x=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'))+touchX
 const z=Number(down('KeyS','ArrowDown'))-Number(down('KeyW','ArrowUp'))+touchY
 const n=Math.max(1,Math.hypot(x,z))
 return {x:x/n,z:z/n,fast:down('ShiftLeft','ShiftRight')||Math.hypot(touchX,touchY)>.9}
}
canvas.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('pointerdown',e=>{
 if(ui?.opened)return
 canvas.focus({preventScroll:true})
 const {clientX:x,clientY:y,pointerId:id}=e
 if(e.pointerType==='touch'&&x<innerWidth*.32&&y>innerHeight*.57&&!farm.planning&&stick==null){
  stick=id;const el=$('stick');el.classList.add('on');el.style.left=x+'px';el.style.top=y+'px'
 }
 try{canvas.setPointerCapture(id)}catch{}
 const a=pointerDrag(e)
 fingers.set(id,a)
 if(scene==='farm'){
  if(!photo.active&&e.button===0)a.pick=farm.pick(x,y)
  // A pinch never turns into a plot click when one finger is lifted.
  if(fingers.size===2&&stick===null&&e.pointerType==='touch'){
   for(const finger of fingers.values())finger.zoom=true
   farm.hideHover()
  }
 }
 if(scene==='arena'&&stick!==id)arena.pointerDown(e)
})
function moveFarm(a,e){
 const {clientX:x,clientY:y}=e
 if(a.zoom){
  const other=[...fingers.values()].find(o=>o!==a&&o.zoom)
  if(other)farm.wheel((Math.hypot(a.x-other.x,a.y-other.y)-Math.hypot(x-other.x,y-other.y))*.032)
  a.x=x;a.y=y
  return
 }
 const delta=a.move(e)
 if(!delta||(!delta.dx&&!delta.dy))return
 if(a.pick?.id==='plot'){
  if(delta.first){
   a.visited=new Set([a.pick.i]);farm.enqueue(a.pick)
   if(ui?.opened)return
  }
  const t=farm.pick(x,y)
  if(t?.id==='plot'&&!a.visited.has(t.i)){a.visited.add(t.i);farm.enqueue(t,true)}
 }else if(!farm.planning){
  if(delta.first){farm.hideHover();canvas.style.cursor='grabbing'}
  farm.drag(delta.dx,delta.dy)
 }
}
canvas.addEventListener('pointermove',e=>{
 if(ui?.opened)return
 const {clientX:x,clientY:y,pointerId:id}=e
 const a=fingers.get(id)
 if(id===stick&&a){
  const radius=Math.hypot(x-a.x,y-a.y),d=Math.max(47,radius)
  if(radius>6)a.dragging=true
  touchX=radius>6?(x-a.x)/d:0;touchY=radius>6?(y-a.y)/d:0
  $('stick').firstElementChild.style.transform=`translate(${touchX*34}px,${touchY*34}px)`;return
 }
 if(scene==='arena'){arena.pointerMove(e,!!a);return}
 if(!a){
  if(!photo.active&&e.pointerType!=='touch')farm.hoverAt(x,y)
  return
 }
 if(e.pointerType==='mouse'&&!a.held(e))return resetPointer()
 moveFarm(a,e)
})
function up(e){
 const a=fingers.get(e.pointerId)
 if(!a)return
 fingers.delete(e.pointerId)
 const released=e.type==='pointerup'&&!ui?.opened
 if(stick===e.pointerId){
  stick=null;touchX=touchY=0;$('stick').classList.remove('on')
  $('stick').firstElementChild.style.transform=''
  if(released&&!photo.active&&!a.dragging&&scene==='farm')farm.enqueue(a.pick)
  return
 }
 if(scene==='arena'){if(released)arena.pointerUp(e);else arena.release();return}
 if(released&&!a.zoom){
  moveFarm(a,e)
  if(!photo.active&&!a.dragging&&a.button===0&&e.button===0)farm.enqueue(a.pick)
 }
 if(a.dragging||a.zoom||!released)canvas.style.cursor='grab'
}
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up)
canvas.addEventListener('lostpointercapture',up)
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!ui?.opened&&scene==='farm')farm.wheel(wheelPixels(e,innerHeight)*.012)},{passive:false})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||(e.code!=='Escape'&&e.target.matches('input,textarea')))return
 if(photo.active){
  if(e.code==='Escape')e.preventDefault()
  if(!photo.reviewing)keys.add(e.code)
  if(!e.repeat)photo.key(e.code)
  return
 }
 if(e.code==='Escape'){
  resetPointer()
  if(ui?.opened)ui.escape()
  else if(scene==='arena')arena.pause()
  else if(farm.planning)farm.endPlan(false)
  else farm.stop()
  return
 }
 if(ui?.opened)return
 if(['Space','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 keys.add(e.code)
 if(e.repeat)return
 if(scene==='arena')return arena.key(e.code)
 if(farm.planning){
  if(e.code==='KeyR')farm.rotate()
  if(e.code==='Enter')farm.endPlan(true)
  return
 }
 if(e.code==='KeyV'&&ui&&!api.fair?.busy())return photo.enter()
 if(e.code==='Space')V.jump()
 if(e.code==='KeyR'){resetPointer();farm.resetCam()}
 if(e.code==='KeyE')farm.interact()
 const panel={KeyB:'build',KeyM:'map',KeyI:'barn',KeyP:'portal',KeyH:'guide',KeyO:'cart',KeyG:'party',KeyL:'air',KeyC:'coop'}[e.code]
 if(panel){if(e.code==='KeyP')farm.go('portal');else api.open(panel)}
 if(/^Digit[1-4]$/.test(e.code)){s.selected=Object.keys(R.crops)[+e.code[5]-1];save();ui?.refresh()}
})
window.addEventListener('blur',reset)
window.addEventListener('storage',e=>{
 if(!e.key||e.key===R.slot)syncFarm()
 if(!e.key||e.key===muteKey){preferences();if(ui?.opened==='settings')ui.showSheet()}
})
window.addEventListener('pageshow',e=>{if(e.persisted){syncFarm();preferences()}})
window.addEventListener('focus',syncFarm)
document.addEventListener('visibilitychange',()=>{if(document.hidden){reset();if(scene==='arena')arena.pause()}})
let prev=performance.now(),time=0
function frame(now){
 const dt=Math.min(.09,Math.max(0,(now-prev)*.001))
 prev=now
 if(api.fair?.open){requestAnimationFrame(frameFn);return}
 time+=dt
 const input=vector()
 let frame
 if(scene==='arena')frame=arena.step(dt,time,input,!!ui?.opened)
 else{
  if(!ui?.opened)farm.angle((Number(down('KeyQ'))-Number(down('KeyF')))*dt*1.8)
  frame=farm.step(dt,time,input,!!ui?.opened)
 }
 V.update(dt,time,frame.speed,frame.dir,frame.ground,frame.first)
 ui?.tick(time);net?.tick(time);api.fair?.tick(dt)
 V.render(ui?.opened==='pause'?undefined:now)
 requestAnimationFrame(frameFn)
}
const frameFn=frame
if(new URLSearchParams(location.search).has('check'))window.manor={api,V,THREE:T}
V.render()
$('load').hidden=true
requestAnimationFrame(frameFn)
if(!new URLSearchParams(location.search).has('bare')){
 const {createUI}=await import('./ui.js')
 ui=createUI(api)
 const {createFriends}=await import('./friends.js')
 net=createFriends(api);ui.refresh()
 api.fair=farmFair(api)
 api.fair.invite()
}
