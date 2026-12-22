import * as T from 'three'
import * as R from './rules.mjs'
import {createFarm} from './farm.js'
import * as V from './view.js'
import {sound,toast,result,mute} from './feedback.js'
import {pointerDrag,wheelPixels} from '../controls.mjs?v=11'
const {$,canvas}=V
let s,farm,ui,arena,net,scene='farm',switching=false
try{s=R.restore(localStorage.getItem(R.slot))}catch{s=R.fresh()}
function save(){
 try{localStorage.setItem(R.slot,JSON.stringify(net?.saveData??s))}
 catch{toast('浏览器未允许存档')}
}
mute(!s.sound);save()
await V.duck()
$('load').querySelector('progress').value=63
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
 save()
 location.href=id==='town'?'index.html?return&from=manor':'meadow.html?from=manor'
}
const api={s,save,commit,sound,toast,travel,reset,
 open:(id,data)=>ui?.open(id,data),redraw:()=>ui?.refresh(),
 get mode(){return scene},get farm(){return farm},get arena(){return arena},get ui(){return ui},get net(){return net},
 async play(area,food,support=false){
  if(scene!=='farm'||switching||!!net?.guest!==support)return
  switching=true
  try{
   if(!arena){const {createArena}=await import('./arena.js');arena=createArena(s,api)}
   if(!support&&!commit(R.enter(s,area,food),null,true))return
   if(support&&!net?.guest)return
   reset();farm.stop();ui.close();scene='arena'
   V.scenery.visible=false;V.battlefield.visible=true
   V.resetPose();V.clearBits();arena.start(area,food,support);ui.refresh();sound('start')
  }finally{switching=false}
 },
 home(){
  if(arena?.support&&net)net.ready=false
  reset();ui.close();arena?.stop();scene='farm'
  V.battlefield.visible=false;V.scenery.visible=true;V.lighting()
  V.clearBits();farm.back();ui.refresh()
 }}
farm=createFarm(s,api)
$('load').querySelector('progress').value=91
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
  if(e.button===0)a.pick=farm.pick(x,y)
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
  if(e.pointerType!=='touch')farm.hoverAt(x,y)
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
  if(released&&!a.dragging&&scene==='farm')farm.enqueue(a.pick)
  return
 }
 if(scene==='arena'){if(released)arena.pointerUp(e);else arena.release();return}
 if(released&&!a.zoom){
  moveFarm(a,e)
  if(!a.dragging&&a.button===0&&e.button===0)farm.enqueue(a.pick)
 }
 if(a.dragging||a.zoom||!released)canvas.style.cursor='grab'
}
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up)
canvas.addEventListener('lostpointercapture',up)
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!ui?.opened&&scene==='farm')farm.wheel(wheelPixels(e,innerHeight)*.012)},{passive:false})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||(e.code!=='Escape'&&e.target.matches('input,textarea')))return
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
 if(e.code==='Space')V.jump()
 if(e.code==='KeyR'){resetPointer();farm.resetCam()}
 if(e.code==='KeyE')farm.interact()
 const panel={KeyB:'build',KeyM:'map',KeyI:'barn',KeyP:'portal',KeyH:'guide',KeyO:'cart',KeyG:'party'}[e.code]
 if(panel){if(e.code==='KeyP')farm.go('portal');else api.open(panel)}
 if(/^Digit[1-4]$/.test(e.code)){s.selected=Object.keys(R.crops)[+e.code[5]-1];save();ui?.refresh()}
})
window.addEventListener('blur',reset)
document.addEventListener('visibilitychange',()=>{if(document.hidden){reset();if(scene==='arena')arena.pause()}})
let prev=performance.now(),time=0
function frame(now){
 const dt=Math.min(.09,Math.max(0,(now-prev)*.001))
 prev=now;time+=dt
 const input=vector()
 let frame
 if(scene==='arena')frame=arena.step(dt,time,input,!!ui?.opened)
 else{
  if(!ui?.opened)farm.angle((Number(down('KeyQ'))-Number(down('KeyF')))*dt*1.8)
  frame=farm.step(dt,time,input,!!ui?.opened)
 }
 V.update(dt,time,frame.speed,frame.dir,frame.ground,frame.first)
 ui?.tick(time);net?.tick(time)
 V.render()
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
}
