import {townMap} from './town-map.js?v=2'
import {makeLane,bend,curb} from './lane.js?v=3'
import {hairBow,fittingRoom} from './bows.js?v=2'
import {cameraMovement} from './movement.mjs'
import {createShopMotion} from './shop-motion.js'
import {sound} from './sound.js'
import * as T from 'three'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import {createControls} from './controls.mjs'
import {save,persist,glasses} from './world.js'

const $ = selector=>document.querySelector(selector)
const canvas = $('canvas')
const renderer = new T.WebGLRenderer({canvas,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(46,16/9,.05,80)
const texture = new T.TextureLoader()
const [street,shop,duck,boutique,cottage,sky,arch,seat] = await Promise.all([
  texture.loadAsync('assets/garden.png'),texture.loadAsync('assets/fitting.png'),
  new GLTFLoader().loadAsync('assets/duck.glb'),
  ...['boutique','cottage'].map(name=>new GLTFLoader().loadAsync('assets/'+name+'.glb')),
  ...['sunset','fitting-arch','fitting-seat'].map(name=>texture.loadAsync('assets/'+name+'.png'))
]).catch(error=>{
  $('#loading').textContent='小镇加载失败，请刷新页面重试'
  throw error
})
for(const image of [street,shop,sky,arch,seat])image.colorSpace=T.SRGBColorSpace
street.anisotropy = 8
street.wrapS = street.wrapT = T.MirroredRepeatWrapping
sky.repeat.set(.42,.38)
sky.offset.set(.39,.62)
const haze=new T.FogExp2(0xffc48a,.027)
scene.fog=haze
scene.background = sky
scene.add(new T.HemisphereLight(0xfff9ef,0xffd6b3,1.84))
const light = new T.DirectionalLight(0xffe4ae,2.1)
light.position.set(-4,7,4)
scene.add(light)
const plaza = new T.Group()
scene.add(plaza)
makeLane(plaza,boutique,cottage,street)
const evening=new T.DirectionalLight(0xffbe78,2.35)
evening.position.set(5,3,-6)
plaza.add(evening)
light.intensity=.68
const player = duck.scene
const specs = glasses(player)
const bow=hairBow(player)
const {room,layout}=fittingRoom(scene,bow,specs,{shop,arch,seat})
const shopMotion = createShopMotion(player)
scene.add(player)
const mixer = new T.AnimationMixer(player)
const actions = Object.fromEntries(duck.animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
const shadow = new T.Mesh(new T.CircleGeometry(.42,48),new T.MeshBasicMaterial({color:0x491a08,transparent:true,opacity:.28}))
shadow.rotation.x=-Math.PI/2
plaza.add(shadow)
const controls = createControls()
const meadowURL='meadow.html?v=1214i'
const doors = [{x:-3.22,z:0,button:$('#boutique')},{x:0,z:-30,button:$('#gate')}]
const home = new T.Vector3(0,0,3.5)
if(location.search.includes('return')) home.set(bend(-28),0,-28)
player.position.copy(home)
player.rotation.y=-Math.PI/2
let preview=false, shopping=false, target=null, action=null, orbit=0, drag=null, turn=0
function resize(){
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(.4245*Math.max(1,16/9/camera.aspect)))
  camera.updateProjectionMatrix()
}
resize()
addEventListener('resize',()=>{
  resize()
  // While the map pauses animation, resizing still clears the WebGL canvas.
  if(map.open)renderer.render(scene,camera)
})
persist()
const items=[
  {mesh:bow,owned:'bowOwned',on:'bowOn',label:'黑缎蝴蝶结'},
  {mesh:specs,owned:'owned',on:'wearing',label:'可可圆框眼镜'}
]
let selected=0
const slots=[...document.querySelectorAll('#rail button')]
function updateShop(){
  const item=items[selected]
  items.forEach((a,i)=>{
    a.mesh.visible=i===selected?preview:!!save[a.on]
    slots[i].setAttribute('aria-pressed',i===selected)
    slots[i].classList.toggle('worn',!!save[a.on])
  })
  $('#rail').style.setProperty('--slot',selected)
  $('#try').hidden=!!save[item.owned]
  $('#try').textContent=preview?'摘下看看':'试戴'
  $('#buy').textContent=save[item.owned]?(save[item.on]?'摘下':'戴上'):
    (save.coins<3?'去草坪捡金币':'购买并戴上')
  $('#detail').hidden=!!save[item.owned]
  $('#detail').textContent=save.coins<3?'还差 '+(3-save.coins)+' 枚金币':'3 枚金币'
}
function select(i){
  selected=i
  const a=items[i]
  preview=!save[a.owned]||!!save[a.on]
  updateShop()
  shopMotion.react(preview)
}
slots.forEach((button,i)=>button.onclick=()=>{
  if(i===selected && !save[items[i].owned])return $('#try').click()
  if(i===selected)return
  select(i)
  sound(preview?'on':'off')
})
const rail=$('#rail')
let start=null
rail.onpointerdown=e=>{start=e.clientX}
rail.onpointercancel=()=>start=null
rail.onpointerup=e=>{
  if(start!==null && Math.abs(e.clientX-start)>12){
    const i=Number(e.clientX>start)
    if(i!==selected)slots[i].click()
  }
  start=null
}
rail.onwheel=e=>{
  const i=Number((e.deltaX||e.deltaY)>0)
  if(i!==selected)slots[i].click()
}
function changeShop(open){
  sound(open?'door':'leave')
  shopping=open
  room.visible=open
  drag=null
  target=null
  controls.reset()
  plaza.visible=!open
  $('nav').hidden=open
  $('.guide').hidden=open
  $('.help').hidden=true
  $('#shop').hidden=$('#exit').hidden=!open
  scene.background=open?shop:sky
  scene.fog=open?null:haze
  light.intensity=open?2.1:.68
  if(open){
    mixer.stopAllAction()
    action=null
    shopMotion.enter()
    home.copy(player.position)
    turn=0
    select(selected)
  }else{
    shopMotion.leave()
    items.forEach(a=>a.mesh.visible=!!save[a.on])
    player.scale.setScalar(1)
    player.position.copy(home)
    player.rotation.y=-Math.PI/2
  }
}
function changeAccessory(on){
  preview=on
  updateShop()
  shopMotion.react(on)
}
$('#try').onclick=()=>{
  sound(preview?'off':'on')
  changeAccessory(!preview)
}
$('#buy').onclick=()=>{
  const {owned,on}=items[selected]
  if(!save[owned]){
    if(save.coins<3){location.href=meadowURL;return}
    sound('buy')
    save.coins-=3
    save[owned]=true
  }else sound(save[on]?'off':'on')
  save[on]=!save[on]
  persist()
  changeAccessory(save[on])
}
$('#exit').onclick=()=>changeShop(false)
function nearDoor(){
  return doors.find(d=>Math.hypot(player.position.x-bend(d.z)-d.x,player.position.z-d.z)<1.24)
}
function enter(door){
  if(door===doors[0]) changeShop(true)
  if(door===doors[1]) location.href=meadowURL
}
function visit(door){
  if(nearDoor()===door) enter(door)
  else target=door
}
for(const door of doors) door.button.onclick=()=>visit(door)

const keys=document.querySelectorAll('.pad kbd')
const map=townMap(player,doors,visit,()=>{
  drag=null
  controls.reset()
  keys.forEach(key=>key.classList.remove('lit'))
})
addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
  if(shopping){
    if(e.code==='ArrowRight'||e.code==='ArrowLeft')slots[1-selected].click()
    if(e.code==='Escape')changeShop(false)
    return
  }
  if(e.code==='KeyM'){map.toggle();return}
  if(map.open)return
  if(e.code==='KeyE'){enter(nearDoor());return}
  if(e.code==='KeyR')orbit=0
  if(e.code.startsWith('Arrow')||/^Key[WASD]$/.test(e.code)){
    e.preventDefault()
    target=null
    controls.press(e.code,e.timeStamp)
  }
})
addEventListener('keyup',e=>controls.release(e.code))
addEventListener('blur',()=>controls.reset())
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{
  if(drag===null)return
  const dx=(e.clientX-drag)/innerWidth
  if(shopping)turn+=dx*7
  else orbit=T.MathUtils.clamp(orbit+dx*6,-1.4,1.4)
  drag=e.clientX
}
const clock=new T.Clock()
const projected=new T.Vector3()
function walk(dt){
  const input=controls.sample()
  let {x,z}=cameraMovement(input,camera.rotation.y)
  if(target){
    const p=player.position
    const dz=target.z-p.z
    const dx=bend(p.z+T.MathUtils.clamp(dz,-2,2))+target.x*Math.max(0,1-Math.abs(dz)/5)-p.x
    const length=Math.hypot(dx,dz)
    if(length<.19){enter(target);target=null;return}
    x=dx/length
    z=dz/length
  }
  const gait=target?'Walk':input.gait
  const next=actions[gait]
  if(next!==action){
    action?.fadeOut(.12)
    action=next
    action?.reset().fadeIn(.12).play()
  }
  if(x||z){
    const speed=dt*(gait==='FastWalk'?4.6:2.65)
    const p=player.position
    p.z=T.MathUtils.clamp(p.z+speed*z,-30.3,13)
    p.x=bend(p.z)+T.MathUtils.clamp(p.x+speed*x-bend(p.z),-3.34,3.34)
    p.y=curb(p.x-bend(p.z))
    const delta=Math.atan2(x,z)-Math.PI/2-player.rotation.y
    player.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-16*dt))
  }
  shadow.position.copy(player.position)
  shadow.position.y+=.009
  const near=nearDoor()
  $('.help').hidden=!near
  if(near) $('.help').textContent=near===doors[0]?'E　蝴蝶结衣铺':'E　草坪副本'
  const active=[input.z<0,input.x<0,input.z>0,input.x>0]
  keys.forEach((key,i)=>key.classList.toggle('lit',active[i]))
  for(const door of doors){
    projected.set(door.x+bend(door.z),.27,door.z).project(camera)
    if(door.z>player.position.z+3)projected.set(-.86,-.45,0)
    door.button.style.left=T.MathUtils.clamp((projected.x+1)*50,5,95)+'%'
    door.button.style.top=T.MathUtils.clamp((1-projected.y)*50,16,82)+'%'
    door.button.classList.toggle('near',near===door)
  }
}
$('#loading').remove()
renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.08)
  if(map.open)return
  if(!shopping){
    const p=player.position
    const offset=p.x-bend(p.z)
    const cx=bend(p.z+5.15)+T.MathUtils.clamp(offset*.66+orbit,-2.3,2.3)
    camera.position.set(cx,1.52,p.z+5.15)
    camera.lookAt(p.x*.82+bend(p.z)*.18-.65,.97,p.z)
    camera.updateMatrixWorld()
    walk(dt)
  }
  if(shopping){
    shopMotion.update(dt)
    camera.position.set(0,0,5)
    camera.rotation.set(0,0,0)
    const h=10*Math.tan(T.MathUtils.degToRad(camera.fov/2))
    layout(h,camera.aspect,player)
    player.rotation.y=-Math.PI/2+Math.atan2(-player.position.x,5)+turn

  }else player.scale.setScalar(1)
  if(!shopping)mixer.update(dt)
  renderer.render(scene,camera)
})
