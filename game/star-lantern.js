import * as T from 'three'
import {wirePoint} from './fair/street.js'
import {icon} from './town-icons.js'
import {pic} from './hammer/art.js'
import {sound} from './sound.js'
import {clay} from './town-clay.js'
import {charms,charm,hangCharm,lanternSources,lanternState} from './star-lantern.mjs'
import {makeStarLantern} from './star-lantern-model.js'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const paint=id=>id==='hammer'?pic('hammer',34):icon(id==='bloom'?'daisy':id,true)
const byName=(el,name)=>el.querySelector('[data-'+name+']')
const label='在麦芽街留下六段回忆。点挂件试色，完成对应的小事就能把它挂到街上。集齐后，灯顶会长出一圈星冠。'

// Only the book needs the close-up camera. One canvas is reused every time the book opens.
// The street is paused, so we can show exactly the same model and materials in both views.
function makeViewer(lamp){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','六瓣星灯，拖动或按左右方向键转动，按 Home 回正')
 canvas.tabIndex=0
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.1,20)
 const sun=new T.DirectionalLight(0xffebcf,2.21),rim=new T.DirectionalLight(0xffe6bd,1.98)
 sun.position.set(-3,4,4);rim.position.set(2,2,-4)
 scene.add(new T.HemisphereLight(0xfff7ed,0xffcaad,1.78),sun,rim)
 camera.position.set(0,.46,5.08);camera.lookAt(0,0,0)
 let angle=0,drag=null,offset=0,t=0,start=0,id=0
 function draw(){
  lamp.root.rotation.y=angle+(reduced.matches||drag!==null?0:Math.sin(t*.83)*.102)
  lamp.root.position.y=reduced.matches?0:Math.sin(t*1.49)*.021
  lamp.animate(t)
  renderer.render(scene,camera)
 }
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  camera.aspect=w/h
  camera.updateProjectionMatrix()
  renderer.setSize(w,h,false)
  draw()
 }
 const resize=new ResizeObserver(size)
 function tick(now){
  if(!canvas.isConnected||!canvas.closest('dialog[open]'))return
  if(reduced.matches){draw();return}
  if(now-start>=33){
   t+=Math.min(.1,(now-start)/1000)
   start=now;draw()
  }
  id=requestAnimationFrame(tick)
 }
 function updateMotion(){
  cancelAnimationFrame(id)
  if(canvas.isConnected)id=requestAnimationFrame(tick)
 }
 function rotate(by){
  angle=by?angle+by:0
  draw()
 }
 canvas.onpointerdown=e=>{
  if(drag!==null||e.button!==0)return
  drag=e.pointerId;offset=e.clientX
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==drag)return
  if(e.clientX!==offset)rotate((e.clientX-offset)*5/canvas.clientWidth)
  offset=e.clientX
 }
 canvas.onlostpointercapture=()=>drag=null
 canvas.onkeydown=e=>{
  if(!['ArrowRight','ArrowLeft','Home'].includes(e.code))return
  e.preventDefault();e.stopPropagation()
  rotate(e.code==='Home'?0:e.code==='ArrowRight'?.38:-.38)
 }
 return {rotate,
  open(holder){
   angle=t=start=0
   const old=lamp.root.parent
   scene.add(lamp.root)
   holder.prepend(canvas)
   resize.observe(canvas)
   reduced.addEventListener('change',updateMotion)
   updateMotion()
   return ()=>{
    cancelAnimationFrame(id)
    resize.disconnect();reduced.removeEventListener('change',updateMotion)
    drag=null
    canvas.remove();old.add(lamp.root)
    lamp.root.rotation.y=0;lamp.root.position.y=0
   }
  }}
}
const sparkle='<path d="M0-5Q0 0 3 0Q0 0 0 5Q0 0-3 0Q0 0 0-5" fill="#ffedbb" stroke="#ffedbb" stroke-width=".7"/>'
const sky='<svg viewBox="0 0 330 340" preserveAspectRatio="xMidYMid slice" class="lamp-sky" aria-hidden="true">'+
 [[44,68,1.2],[108,36,.7],[249,47,1.5],[302,115,.73],[65,210,1.5],[259,253,1.1],[237,180,.7],[34,139,.8],[97,123,.75],[221,93,.66],[288,202,.8],[28,238,.75]].map(([x,y,s])=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+sparkle+'</g>').join('')+
 '<path fill="#fde1b5" opacity=".25" d="M-20 249Q8 216 29 245Q65 213 85 256Q123 242 135 280Q190 286 214 262Q236 233 262 246Q278 206 303 227Q331 194 345 218V350H-20Z"/>'+
 '<path fill="#654964" opacity=".19" d="M-10 280Q9 249 37 270Q50 244 82 276Q117 255 134 295Q158 271 182 296Q197 277 220 278Q249 250 260 278Q288 232 310 271Q345 243 350 270V362H-10Z"/></svg>'
function spread(state){
 return '<div class="lamp-vitrine">'+sky+'<div class="lamp-canvas"></div>'+
  '<button data-turn="-1" title="向左转动" aria-label="向左转动">'+icon('left')+'</button>'+
  '<button data-turn="1" title="向右转动" aria-label="向右转动">'+icon('right')+'</button>'+
  '<small class="lamp-preview" hidden>试色</small></div>'+
  '<div class="lamp-shelf"><div class="lamp-title"><h2>六瓣星灯</h2><span>'+paint('star')+state.owned.length+' / '+charms.length+'</span></div>'+
  '<div class="lamp-pins">'+charms.map(c=>{
   const has=state.owned.includes(c.id)
   return '<button data-pin="'+c.id+'" title="'+c.name+' · '+(has?c.line:c.goal)+'" aria-label="'+c.name+'，'+(has?'已点亮':'待点亮，'+c.goal)+'" class="'+(has?'lit':'')+'">'+
    '<i>'+paint(c.id)+'</i>'+c.name+'<b>'+icon(has?'tick':'lock',!has)+'</b></button>'
  }).join('')+'</div><div class="lamp-choice"><p role="status" aria-live="polite"></p><button data-hang></button></div>'+
  '<small class="book-hint">'+label+'</small></div>'
}
export function townLantern(street){
 const anchor=new T.Group(),lamp=makeStarLantern(),pin=clay(),suspension=clay()
 const point=wirePoint(-2/9.5)
 anchor.position.set(...point)
 anchor.userData.lantern=true
 const cage=new T.Group()
 cage.position.y=-1.192
 cage.scale.setScalar(.644)
 cage.add(lamp.root)
 pin.bar(0xab6434,[0,0,0],[0,-.57,0],.015)
 pin.bead(0xffde74,0,-.462,0,.044)
 pin.ring(0xcb914b,0,-.527,0,.059,.014,0,Math.PI/2)
 anchor.add(cage,pin.mesh())
 for(let i=-9;i<=9;i++)suspension.bar(0x7d5442,wirePoint((i-.503)/9.5),wirePoint((i+.503)/9.5),.013)
 const cord=suspension.mesh()
 street.add(anchor,cord)
 let state,viewer,unmount,showing=false,time=0
 function refresh(data){
  state=lanternState(data)
  if(!showing)lamp.apply(state)
  return state.fresh
 }
 function mount(panel,data,depart){
  const el=panel.querySelector('.open-pages')
  const before=lanternState(data)
  let selected=charm(before.fresh)||charm(before.pick)||charms[0]
  if(before.fresh&&hangCharm(data,''))panel.querySelector('[data-light]')?.remove()
  // A storage event may have just closed a viewer with the previous book.
  // Always read this book before rebuilding the visible pins.
  refresh(data)
  el.classList.add('lamp-spread')
  el.innerHTML=spread(state)
  const act=byName(el,'hang'),msg=el.querySelector('.lamp-choice p')
  const status=el.querySelector('.lamp-preview'),buttons=[...el.querySelectorAll('[data-pin]')]
  const foot=panel.querySelector('.book-foot')
  foot.hidden=true
  try{
   viewer??=makeViewer(lamp)
   unmount=viewer.open(el.querySelector('.lamp-canvas'))
   showing=true
  }catch{
   el.querySelector('.lamp-canvas').innerHTML=paint('lantern')
   for(const b of el.querySelectorAll('[data-turn]'))b.hidden=true
  }
  function choose(c){
   selected=c
   const has=state.owned.includes(c.id),live=state.pick===c.id
   for(const b of buttons){
    b.setAttribute('aria-pressed',b.dataset.pin===c.id)
    b.classList.toggle('hanging',b.dataset.pin===state.pick)
   }
   status.hidden=live
   msg.textContent=has?c.line:c.goal
   act.disabled=live
   act.innerHTML=live?icon('tick')+'已挂':has?paint('lantern')+'挂上':c.place+icon('right')
   act.setAttribute('aria-label',live?c.name+'已挂在街上':has?'挂上'+c.name:'前往'+c.place)
   if(showing){
    lamp.apply({...state,pick:c.id},true)
    viewer.rotate(0)
   }
  }
  for(const b of buttons)b.onclick=()=>{choose(charm(b.dataset.pin));sound('off')}
  for(const b of el.querySelectorAll('[data-turn]'))b.onclick=()=>viewer.rotate(Number(b.dataset.turn)*Math.PI/3)
  act.onclick=()=>{
   if(!state.owned.includes(selected.id)){depart(selected.route);return}
   if(!hangCharm(data,selected.id)){
    msg.textContent='挂件没能保存，请检查浏览器存储空间。'
    return
   }
   refresh(data);choose(selected)
   msg.textContent='已挂在麦芽街，抬头看一看！'
   sound('buy')
  }
  choose(selected)
  return ()=>{
   foot.hidden=false
   unmount?.();unmount=null;showing=false
   refresh(data)
  }
 }
 return {refresh,mount,keys:lanternSources,
  decorate(s){
   cord.visible=s.scene==='classic'
  },
  tick(dt,isNight){
   if(showing)return
   if(!reduced.matches)time+=dt
   anchor.rotation.z=reduced.matches?0:.025*Math.sin(time*.81)
   cage.rotation.y=.025+(reduced.matches?0:.081*Math.sin(time*.6))
   lamp.animate(time,isNight)
  }}
}
