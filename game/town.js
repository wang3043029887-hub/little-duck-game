import {sceneAssets} from './startup.js'
import {createQuality} from './device-quality.mjs'
import {townMap} from './town-map.js?v=27.1'
import {makeLane,bend,curb} from './lane.js?v=6'
import {gateZ} from './gate-path.mjs'
import {places,nearby,shortPlace} from './town-life.mjs'
import {prepareStreet,prepareRoom} from './town-models.js'
import {icon,portrait} from './town-icons.js'
import {createNeighbors} from './town-neighbors.js'
import {createFair} from './fair/hub.js'
import {errands} from './fair/errands.js'
import {dressStreet} from './fair/street.js'
import {lots} from './fair/lots.mjs'
import {makeLens} from './fair/lens.js'
import {wildlife,watchVisitor} from './fair/guests.js'
import {cullTown} from './fair/culling.js'
import {softShadow} from './town-clay.js'
import {createWorkrooms} from './town-rooms.js'
import {createBook} from './outing-book.js'
import {townLantern} from './star-lantern.js'
import {openCase} from './journey-case.js'
import {taskFor} from './outing.mjs'
import {accessories} from './outfit.js'
import {boutique as buildBoutique} from './boutique.js'
import {makeMeadowGate} from './meadow-gate.js?v=3'
import {makeHorizon} from './town-horizon.js?v=2'
import {streetPoint,streetStep,toward} from './town-walk.mjs'
import {walkMarker} from './town-marker.js?v=2'
import {townReaction} from './town-reaction.js?v=28-face1'
import {createDuckExpression} from './jump-face.js?v=28-face1'
import {createTownView,frameTown} from './town-view.mjs?v=3'
import {fittingRoom} from './bows.js'
import {cameraMovement} from './movement.mjs'
import {createShopMotion} from './shop-motion.js?v=28-face1'
import {sound} from './sound.js'
import * as T from 'three'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import {createControls,bindViewDrag,mountTurnSpeed,turnSpeed} from './controls.mjs?v=27'
import {persist} from './world.js'

const $ = selector=>document.querySelector(selector)
const canvas = $('canvas')
// Keep a previous landscape buffer from widening the mobile layout on rotation.
canvas.style.maxWidth='100%'
const renderer = new T.WebGLRenderer({canvas,antialias:true})
const quality = createQuality(renderer,'town')
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(46,16/9,.05,190)
// The street widens for portrait play. The fitting room keeps a portrait lens
// so a frame in front of the eyes stays aligned at any screen aspect.
const mirror = new T.PerspectiveCamera(32,16/9,.05,190)
mirror.position.z=5
const texture = new T.TextureLoader()
const [gateModel,view,duck,boutique,cottage,tree,sky] = await sceneAssets([
  new GLTFLoader().loadAsync('assets/meadow-arch.glb'),
  texture.loadAsync('assets/meadow-evening.png'),
  new GLTFLoader().loadAsync('assets/duck.glb?v=24.2'),
  ...['boutique','cottage','town-tree'].map(name=>new GLTFLoader().loadAsync('assets/'+name+'.glb')),
  texture.loadAsync('assets/town-evening.png'),
  prepareStreet(),prepareRoom(new URLSearchParams(location.search).get('visit'))
]).catch(error=>{
  $('#loading').textContent='小镇加载失败，请刷新页面重试'
  throw error
})
for(const image of [view,sky])image.colorSpace=T.SRGBColorSpace
const haze=new T.FogExp2(0xffc48a,.027)
scene.fog=haze
const hemi=new T.HemisphereLight(0xfff9ef,0xffd6b3,1.84)
scene.add(hemi)
const light = new T.DirectionalLight(0xffe4ae,2.1)
light.position.set(-4,7,4)
scene.add(light)
const plaza = new T.Group()
scene.add(plaza)
const street=new T.Group()
plaza.add(street)
const bench=makeLane(street,boutique,cottage)
const updateGate=makeMeadowGate(street,gateModel.scene,view)
const updateHorizon=makeHorizon(plaza,sky,cottage.scene,tree.scene)
const marker=walkMarker(plaza)
const evening=new T.DirectionalLight(0xffbe78,2.35)
evening.position.set(5,3,-6)
plaza.add(evening)
light.intensity=.68
const decor=dressStreet({plaza,street,hemi,key:light,rim:evening,haze,horizon:updateHorizon})
const lantern=townLantern(street)
const animals=wildlife(street)
cullTown(scene,plaza)
const player = duck.scene
const dressed=accessories(player)
const {star}=dressed
const {room,layout,shop,loadScenery}=fittingRoom(scene)
scene.add(player)
const mixer = new T.AnimationMixer(player)
const actions = Object.fromEntries(duck.animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
const shadow = new T.Mesh(new T.CircleGeometry(.42,48),new T.MeshBasicMaterial({color:0x491a08,transparent:true,opacity:.28}))
shadow.rotation.x=-Math.PI/2
plaza.add(shadow)
const face=createDuckExpression(player)
const reaction=townReaction(player,actions.Jump,shadow,face)
const shopMotion=createShopMotion(player,face)
const controls = createControls()
const meadowURL='meadow.html?v=27'
let meadowTask=''
const toManor=new URLSearchParams(location.search).get('v')==='manor'
function preloadMeadow(){
  for(const path of ['park.glb','wide.glb','daisy.glb','purple.glb','spin.glb?v=24.2','lawn.png']){
    const link=document.createElement('link')
    link.rel='prefetch'
    link.href='assets/'+path
    document.head.append(link)
  }
}
let prefetched=false
const doors=places.map(place=>{
  if(toManor && place.id==='gate')place={...place,name:'庄园'}
  const button=document.createElement('button')
  button.id=place.id
  button.setAttribute('aria-label',place.name)
  button.dataset.title=place.name
  button.innerHTML=icon(place.id)
  $('nav').append(button)
  return {...place,button}
})
const placeById=id=>doors.find(d=>d.id===id)
const gate=placeById('gate')
const home = new T.Vector3(0,0,3.5)
const params=new URLSearchParams(location.search)
const streetView=params.get('view')==='street' && !params.has('return')
if(params.has('return'))home.set(bend(-28),0,-28)
if(streetView)home.set(bend(-10.45)-2.58,0,-10.45)
if(params.get('view')==='shops' && !params.has('return'))home.set(bend(-1.45)+.09,0,-1.45)
const firstDoor=!params.has('return') && placeById(params.get('visit'))
if(firstDoor && firstDoor!==gate)home.set(bend(firstDoor.z)+firstDoor.x,curb(firstDoor.x),firstDoor.z)
// Keep the return point in this tab only, independent of saved progress.
const trialReturn='heya.hammer.townPoint'
if(params.get('from')==='hammer'){
  try{
    const pos=JSON.parse(sessionStorage.getItem(trialReturn))
    sessionStorage.removeItem(trialReturn)
    if(Number.isFinite(pos?.x)&&Number.isFinite(pos.z)&&streetPoint(pos)){
      home.set(pos.x,curb(pos.x-bend(pos.z)),pos.z)
    }
  }catch{}
}
$('#hammer-trip').onclick=()=>{
  if(crossing||shopping||rooms.open||resting||locals.open||map.open||book.open||fair.active)return
  const {x,z}=player.position
  try{sessionStorage.setItem(trialReturn,JSON.stringify({x,z}))}catch{}
  location.assign('hammer.html?from=town')
}
player.position.copy(home)
player.rotation.y=streetView || params.get('view')==='shops'?Math.PI/2:-Math.PI/2
let shopping=false, target=null, action=null, turn=0
const clickHint=$('.click-walk'),dragHint=$('.drag-view')
const zoomHint=$('.zoom-view')
const townView=createTownView()
const turnPanel=$('#turn-settings')
mountTurnSpeed(turnPanel.querySelector('.turn-speed'))
let adjusting=false
turnPanel.addEventListener('beforetoggle',e=>{
  adjusting=e.newState==='open'
  if(adjusting){endGesture();controls.reset()}
})
const walkingTo=$('#walking-to')
walkingTo.lastElementChild.innerHTML=icon('pause')
$('#stand-up').innerHTML=icon('walk',true)
$('#exit').innerHTML=icon('back')
let routeLength=0
walkingTo.onclick=()=>{destination(null);walkingTo.blur()}
function destination(goal,surface=null){
  reaction.clear()
  if(goal!==gate)meadowTask=''
  target=goal
  walkingTo.hidden=!goal?.id
  if(goal?.id){
    const meeting=goal.id==='neighbor'
    if(!meeting)prepareRoom(goal.id)
    const p=player.position
    routeLength=Math.hypot(p.x-bend(p.z)-goal.x,p.z-goal.z)||1
    const task=taskFor(meadowTask)
    walkingTo.title='前往'+(task?.name??goal.name)+' · 停下 (Esc)'
    walkingTo.firstElementChild.innerHTML=meeting?portrait(goal.who)+goal.name.slice(2):
      icon(goal.id)+(goal===gate&&!task?goal.name:shortPlace[goal.id])+(task?icon('right')+icon(task.icon,true):'')
    walkingTo.style.setProperty('--walk','0%')
  }
  marker.set(surface)
  clickHint.classList.toggle('active',!!surface)
}
function endGesture(){
  viewDrag.cancel()
  canvas.classList.remove('over-duck')
}
function resize(){
  quality.resize(2)
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(.4245*Math.max(1,16/9/camera.aspect)))
  camera.updateProjectionMatrix()
  mirror.aspect=camera.aspect
  mirror.updateProjectionMatrix()
}
resize()
addEventListener('resize',()=>{
  resize()
  // While the map pauses animation, resizing still clears the WebGL canvas.
  if(map.open||book.open||fair.open&&!previewing&&!lens&&!rooms.open)renderer.render(scene,shopping?mirror:camera)
})
persist()
function changeShop(open){
  sound(open?'door':'leave')
  book.hidden=open
  shopping=open
  fair.setDirect(open?'pairs':'')
  if(parent!==window)parent.postMessage({type:'heya-studio',active:open},location.origin)
  room.visible=open
  endGesture()
  destination(null)
  controls.reset()
  plaza.visible=!open
  $('nav').hidden=open
  $('.guide').hidden=open
  $('.help').hidden=true
  $('#shop').hidden=$('#exit').hidden=!open
  scene.background=open?shop:null
  scene.fog=open?null:haze
  decor.shop(open)
  if(open){
    loadScenery()
    mixer.stopAllAction()
    action=null
    shopMotion.enter()
    home.copy(player.position)
    turn=0
    wardrobe.open()
  }else{
    shopMotion.leave()
    wardrobe.close()
    player.scale.setScalar(1)
    player.position.copy(home)
    player.rotation.y=-Math.PI/2
  }
}
$('#exit').onclick=()=>changeShop(false)
function nearDoor(){
  return nearby(doors,player.position)||locals.near(player.position)
}
let crossing=false
function crossGate(){
  if(crossing)return
  crossing=true
  const onward=meadowTask?'&trip='+meadowTask:''
  destination(null)
  endGesture()
  controls.reset()
  sound('door')
  document.body.inert=true
  document.documentElement.classList.add('crossing')
  setTimeout(()=>location.href=(toManor&&!onward?'manor.html?from=gate':meadowURL+'&from=gate'+onward),matchMedia('(prefers-reduced-motion: reduce)').matches?0:360)
}
addEventListener('pageshow',e=>{
  if(!e.persisted || !crossing)return
  crossing=false
  document.body.inert=false
  document.documentElement.classList.remove('crossing')
  player.position.set(bend(-28),0,-28)
})
let resting=false
const seatShadow=softShadow(.92,.31,.86)
seatShadow.visible=false
bench.add(seatShadow)
seatShadow.position.set(0,.515,.284)
seatShadow.rotation.x+=.11
const pose=['L_','R_'].map(side=>['Thigh','Shin','Foot'].map(name=>{
  const joint=player.getObjectByName(side+name)
  return {joint,rest:joint.quaternion.clone()}
}))
function streetUI(visible){
  book.hidden=!visible
  destination(null)
  endGesture()
  controls.reset()
  $('nav').hidden=$('.guide').hidden=!visible
  $('.help').hidden=true
}
const book=createBook({
  area:'town',lantern,openCase,
  travel(route){
    if(route==='fair')fair.showList()
    if(route==='hammer')$('#hammer-trip').click()
    if(route==='manor')$('a.farm-trip').click()
  },
  prepare(){
    if(crossing||rooms.open||resting||shopping||map.open||locals.open||fair?.active)return false
    endGesture()
    controls.reset()
    reaction.clear()
    keys.forEach(k=>k.classList.remove('lit'))
  },
  go(task,index){
    if(index===0)visit(placeById(task.place))
    else{meadowTask=task.id;visit(gate)}
    return true
  },
  equip:on=>{
    star.visible=on
    if(shopping)wardrobe.refresh()
  }
})
dressed.apply(book.data)
const wardrobe=buildBoutique($('#shop'),dressed,book,shopMotion,meadowURL,room)
addEventListener('outfit-change',()=>{
  if(shopping)wardrobe.refresh()
  else dressed.apply(book.data)
})
const rooms=createWorkrooms(renderer,canvas,player,shopMotion,id=>{
  fair.setDirect()
  streetUI(true)
  sound('leave')
  if(id)visit(placeById(id))
},book)
const locals=createNeighbors(street,rooms,id=>visit(placeById(id)))
function stand(){
  fair.setDirect()
  resting=false
  seatShadow.visible=false
  shadow.visible=true
  for(const leg of pose)for(const {joint,rest} of leg)joint.quaternion.copy(rest)
  $('#stand-up').hidden=true
  shopMotion.leave()
  player.position.copy(home)
  player.rotation.y=-Math.PI/2
  streetUI(true)
}
$('#stand-up').onclick=stand
function enter(door){
  if(door.id==='neighbor'){
    destination(null);endGesture();controls.reset()
    keys.forEach(k=>k.classList.remove('lit'))
    if(fair.run)fair.run.meet?.(door)
    else locals.welcome(door)
    return
  }
  if(door.id==='boutique')return changeShop(true)
  fair.setDirect(({home:'drawer',bench:'toss',bakery:'stove',florist:'pipes',post:'mail'})[door.id])
  streetUI(false)
  if(door.id==='bench'){
    resting=true
    home.copy(player.position)
    mixer.stopAllAction()
    action=null
    shopMotion.enter()
    player.position.copy(bench.localToWorld(new T.Vector3(0,.423,.412)))
    player.rotation.y=bench.rotation.y-Math.PI/2-.19
    shadow.visible=false
    seatShadow.visible=true
    $('#stand-up').hidden=false
    sound('on')
  }else{
    sound('door')
    mixer.stopAllAction()
    action=null
    rooms.enter(door.id)
  }
}
function visit(door){
  if(!door || crossing || shopping || resting || rooms.open || locals.open)return
  if(fair.run){
    if(door.id==='neighbor')fair.run.meet?.(door)
    return
  }
  if(door!==gate && nearDoor()===door)enter(door)
  else destination(door)
}
$('.help').onclick=()=>visit(nearDoor())
for(const door of doors) door.button.onclick=()=>visit(door)

const keys=document.querySelectorAll('.pad kbd')
const map=townMap(player,doors,visit,()=>{
  reaction.clear()
  endGesture()
  controls.reset()
  keys.forEach(key=>key.classList.remove('lit'))
},{renderer,gate:gateModel.scene,boutique:boutique.scene})
addEventListener('keydown',e=>{
  if(crossing||adjusting||locals.open||wardrobe.choosing||e.repeat)return
  if(fair.run&&['KeyN','KeyJ','KeyM','KeyE'].includes(e.code))return
  if((e.metaKey||e.ctrlKey||e.altKey)&&!(rooms.open&&(e.ctrlKey||e.metaKey)&&['KeyZ','KeyY'].includes(e.code)))return
  if(rooms.open){rooms.key(e);return}
  if(e.code==='KeyJ'){book.toggle();return}
  if(book.open)return
  if(resting){
    if(['Escape','KeyE','KeyW','KeyA','KeyS','KeyD'].includes(e.code)||e.code.startsWith('Arrow'))stand()
    return
  }
  if(shopping){
    wardrobe.key(e)
    if(e.code==='KeyA'||e.code==='KeyD')turn+=e.code==='KeyA'?-.44:.44
    if(e.code==='KeyR')turn=0
    if(e.code==='Escape')changeShop(false)
    return
  }
  if(e.code==='KeyM'){map.toggle();return}
  if(map.open)return
  if(e.code==='Escape'){destination(null);endGesture();return}
  if(e.code==='KeyE'){visit(nearDoor());return}
  if(e.code==='KeyN'){visit(locals.closest(player.position));return}
  if(e.code==='KeyR'){endGesture();townView.reset()}
  if(e.code.startsWith('Arrow')||/^Key[WASD]$/.test(e.code)){
    e.preventDefault()
    destination(null)
    controls.press(e.code,e.timeStamp)
  }
})
addEventListener('keyup',e=>controls.release(e.code))
function loseFocus(){endGesture();controls.reset();destination(null)}
addEventListener('blur',loseFocus)
document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus()})
const ray=new T.Raycaster()
function clickStreet(e){
  const box=canvas.getBoundingClientRect()
  const x=2*(e.clientX-box.left)/box.width-1,y=1-2*(e.clientY-box.top)/box.height
  if(Math.abs(x)>1 || Math.abs(y)>1)return
  ray.setFromCamera({x,y},camera)
  // Only the first solid surface counts. Don't send the duck behind a shop or pillar.
  const hit=ray.intersectObject(street,true).find(h=>!h.object.material.transparent)
  if(hit?.object.userData.egg!=null)return fair.run?.touch?.(hit.object.userData.egg)
  if(reaction.hit(ray,hit)){
    if(reaction.busy)return
    destination(null)
    mixer.stopAllAction()
    action=null
    reaction.greet()
    return
  }
  if(hit?.object.userData.portal)return visit(gate)
  for(let part=hit?.object;part && part!==street;part=part.parent){
    if(part.userData.lantern&&!fair.active)return book.toggle(4)
    if(part.userData.visitor!=null&&!fair.active)return fair.visitors(part.userData.visitor)
    if(part.userData.corner!=null&&!fair.active)return fair.arrange(part.userData.corner)
    if(part.userData.fair)return fair.showList()
    if(part.userData.neighbor)return visit(part.userData.neighbor)
    if(part.userData.destination)return visit(placeById(part.userData.destination))
  }
  if(!hit?.object.userData.walkable)return
  if(hit.object.isInstancedMesh && hit.face.normal.y<.5)return
  const point=streetPoint(hit.point)
  if(point)destination(point,hit.point)
}
canvas.addEventListener('wheel',e=>{
  if(shopping || book.open || map.open || resting || rooms.open || crossing || e.ctrlKey || e.metaKey || !e.deltaY)return
  e.preventDefault()
  townView.wheel(e,innerHeight)
},{passive:false})
const viewDrag=bindViewDrag(canvas,{
  enabled:()=>!adjusting && !book.open && !map.open && !crossing && !resting && !rooms.open,
  turn({dx}){
    dragHint.classList.toggle('active',!shopping)
    if(shopping)turn+=dx/innerWidth*7
    else townView.drag(player.position,dx*turnSpeed/innerWidth)
  },
  tap(e){if(!shopping)clickStreet(e)},
  end(){
    dragHint.classList.remove('active')
    canvas.classList.remove('over-duck')
  }
})
canvas.addEventListener('pointermove',e=>{
  if(!viewDrag.active && !shopping && !rooms.open && !resting && e.pointerType==='mouse'){
    const dy=(e.clientY-crown.y)/duckHeight
    canvas.classList.toggle('over-duck',dy>.03 && dy<.96 &&
      Math.abs(e.clientX-crown.x)<duckHeight*(dy<.62 ? .32 : .28))
  }
})
const clock=new T.Clock()
const projected=new T.Vector3()
const crown=new T.Vector3()
let duckHeight=0
function walk(dt,yaw){
  const input=controls.sample()
  const p=player.position
  if((target || reaction.active) && (input.x || input.z))destination(null)
  const gait=target?.id&&routeLength>6?'FastWalk':target?'Walk':input.gait
  const stride=dt*(gait==='FastWalk'?4.6:2.65)
  // Aim past the sill so a click on the meadow and a manual step cross the same plane.
  const goal=target===gate?{x:0,z:gateZ-.65}:target
  const move=goal?toward(p,goal,stride):cameraMovement(input,yaw)
  const x=goal?move.x:move.x*stride,z=goal?move.z:move.z*stride
  const next=actions[gait]
  if(next!==action){
    action?.fadeOut(.12)
    action=next
    action?.reset().fadeIn(.12).play()
  }
  if(x||z){
    const step=streetStep(p,x,z)
    if(!step.crossed||!fair.run){p.z=step.z;p.x=step.x}
    if(step.crossed&&!fair.run)crossGate()
    p.y=curb(p.x-bend(p.z))
    const delta=Math.atan2(x,z)-Math.PI/2-player.rotation.y
    player.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-16*dt))
  }
  if(move.arrived && !crossing){
    if(target?.id){enter(target);return}
    destination(null)
  }
  if(target?.id){
    const left=Math.hypot(p.x-bend(p.z)-target.x,p.z-target.z)
    walkingTo.style.setProperty('--walk',Math.round(100*(1-Math.min(1,left/routeLength)))+'%')
  }
  const landing=marker.update(camera,dt,p)
  shadow.position.copy(player.position)
  shadow.position.y+=.009
  const near=nearDoor()
  $('.help').hidden=!near || !!target || crossing || reaction.active || locals.open
  $('.help').classList.toggle('gate-hint',near===gate)
  const hint=$('.help')
  if(near&&hint.dataset.place!==near.name){
    hint.dataset.place=near.name
    hint.title=near===gate?(toManor?'穿门去庄园':'穿门去草坪'):near.id==='bench'?'坐一会儿':near.name
    hint.setAttribute('aria-label','E '+hint.title)
    hint.innerHTML='<kbd>E</kbd>'+(near.id==='neighbor'?portrait(near.who)+near.name.slice(2):
     icon(near.id)+(near===gate&&toManor?'庄园':shortPlace[near.id]))
  }
  const active=[input.z<0,input.x<0,input.z>0,input.x>0]
  keys.forEach((key,i)=>key.classList.toggle('lit',active[i]))
  // Keep door shortcuts clear of the duck, even at the closest zoom.
  crown.set(p.x,p.y+1.02,p.z).project(camera)
  crown.x=(1+crown.x)*.5*innerWidth
  crown.y=(1-crown.y)*.5*innerHeight
  duckHeight=(1-projected.copy(p).project(camera).y)*.5*innerHeight-crown.y
  const pins=[]
  const neighbors=locals.silhouettes(camera)
  const spacing=T.MathUtils.clamp(innerWidth*.036,36,48)+7
  for(const door of doors){
    const ahead=p.z-door.z
    const hidden=door!==gate && (ahead<-.65 || ahead>12 || door===near)
    door.button.hidden=hidden
    if(hidden)continue
    const atGate=door===gate && player.position.z-gateZ<10
    door.button.classList.toggle('at-gate',atGate)
    projected.set(door.x+bend(door.z),atGate?2.35:door===gate?.27:.57,door.z).project(camera)
    if(projected.z< -1 || projected.z>1 || Math.abs(projected.x)>1.14 || Math.abs(projected.y)>1.14){
      door.button.hidden=true
      continue
    }
    const left=T.MathUtils.clamp((projected.x+1)*50,8,92)
    const dx=Math.abs(left*.01*innerWidth-crown.x)
    let top=T.MathUtils.clamp((1-projected.y)*50,16,82)
    // Ease the shortcut around the crown as it moves sideways. A hard
    // overlap check makes it jump by a whole button's height in close-ups.
    const clearance=duckHeight*.4+28
    const gap=top*.01*innerHeight-crown.y
    const side=T.MathUtils.smoothstep(dx,clearance,clearance*1.85)
    const below=T.MathUtils.smoothstep(gap,duckHeight+24,duckHeight+24+clearance)
    top-=Math.max(0,gap+38)*(1-side)*(1-below)*100/innerHeight
    // Separate the far gate and shop shortcuts when the street turns.
    let pinY=top*.01*innerHeight
    let pinX=left*.01*innerWidth
    for(const f of neighbors){
      if(Math.abs(pinX-f.x)>=f.w||Math.abs(pinY-f.y)>=f.h)continue
      const edge=f.x+Math.sign(door.x||1)*f.w
      if(edge>26&&edge<innerWidth-26)pinX=edge
      else pinY=f.y-f.h
    }
    for(const pin of pins){
      const horizontal=Math.abs(pinX-pin.x)
      if(horizontal>=spacing)continue
      const separation=Math.sqrt(spacing*spacing-horizontal*horizontal)
      if(Math.abs(pinY-pin.y)<separation)pinY=pin.y-separation
    }
    pins.push({x:pinX,y:pinY})
    top=pinY*100/innerHeight
    const dy=top*.01*innerHeight-crown.y
    door.button.classList.toggle('behind-reply',reaction.active &&
      dx<Math.max(148,duckHeight*.48+28) && dy>-.36*duckHeight-110 && dy<32)
    door.button.style.left=(pinX*100/innerWidth)+'%'
    door.button.style.top=top+'%'
    const overlap=landing && Math.hypot(pinX-(landing.x+1)/2*innerWidth,
      (top/100-(1-landing.y)/2)*innerHeight)<48
    door.button.classList.toggle('by-marker',!!overlap)
    door.button.classList.toggle('near',near===door)
  }
}
function outside(){
  if(rooms.open)rooms.leave()
  if(shopping)changeShop(false)
  if(resting)stand()
  reaction.clear();destination(null)
}
const displayCamera=new T.PerspectiveCamera(44,1,.05,190)
let previewing=null,lens=null
function preview(items,index,view){
  const at=decor.preview(items,index)
  previewing=at?{at,view,side:lots[index].side}:null
  document.body.classList.toggle('town-preview',!!at)
  player.visible=shadow.visible=!at
  if(!at)renderer.render(scene,camera)
}
function frameDisplay(dt){
  const {at,side,view}=previewing
  const {width,height,top,left}=view.getBoundingClientRect()
  const distance=Math.max(3.65,2.32*height/Math.max(1,width))
  // Centre the preview in the unoccupied space above the tools, even on
  // a phone turned sideways. Keep the regular walking camera independent.
  const cam=displayCamera
  cam.fov=2*T.MathUtils.radToDeg(Math.atan(1.44*innerHeight/(distance*Math.max(1,height))))
  cam.setViewOffset(innerWidth,innerHeight,(innerWidth-width)/2-left,(innerHeight-height)/2-top,innerWidth,innerHeight)
  cam.position.set(at.x-side*distance*.844,2.11,at.z+distance*.535)
  cam.lookAt(at.x,at.y+1,at.z)
  decor.tick(dt,player.position)
  updateGate(dt,player.position,cam)
  updateHorizon(dt)
  renderer.render(scene,cam)
}
const fair=createFair({
  zone:'town',sfx:sound,change(s){decor.sync(s);animals.sync(s);lantern.decorate(s);book.refresh()},
  outside,preview,
  watch(){
    lens=watchVisitor({scene,renderer,player,shadow,locals,wildlife:animals,decor,updateGate,updateHorizon,close(){
      lens=null
      renderer.render(scene,camera)
    }})
    return lens
  },
  portrait(){
    mixer.stopAllAction()
    action=actions.idle
    action?.reset().play()
    mixer.update(0)
    lens=makeLens({renderer,scene,player,shadow,neighbors:locals.cast,mixer,decor,updateGate,updateHorizon,close(){
      lens=null
      renderer.render(scene,camera)
    }})
    return lens
  },
  canOpen:()=>!crossing&&!adjusting&&!map.open&&!book.open&&!locals.open&&!wardrobe.choosing,
  freeze(){
    endGesture();controls.reset()
    keys.forEach(k=>k.classList.remove('lit'))
  },
  world(ctx){
    outside()
    return errands(ctx,{street,position:player.position,walk:destination,locals})
  }
})
$('#loading').remove()
if(params.has('journey')){
  const restored=params.get('journey')==='undo'
  history.replaceState(null,'','index.html')
  book.note(icon('suitcase',true)+(restored?'已恢复上一次进度':'已导入存档'))
}
if(firstDoor && firstDoor!==gate)enter(firstDoor)
if(shopping&&params.has('try'))wardrobe.tryOn(params.get('try'))
const requested=taskFor(params.get('trip'))
if(params.has('return')&&requested&&placeById(requested.place)){
  history.replaceState(null,'','index.html?return&v=27')
  visit(placeById(requested.place))
}
let mapOnStart=params.has('map')&&!firstDoor&&!requested
let openFair=params.has('fair')
renderer.setAnimationLoop(now=>{
  const dt=Math.min(clock.getDelta(),.08)
  if(previewing)return frameDisplay(dt)
  if(lens)return lens.render(dt)
  if(map.open || book.open || crossing || fair.open)return
  quality.tick(now)
  if(rooms.open){rooms.render(dt);return}
  if(!shopping){decor.tick(dt,player.position);animals.tick(dt);lantern.tick(dt,decor.night)}
  if(!shopping)locals.update(dt,player.position)
  if(resting){
    const p=player.position
    shopMotion.update(dt)
    camera.position.set(p.x+2.28,p.y+1.03,p.z+1.894)
    camera.lookAt(p.x,p.y+.475,p.z)
    // The rig faces +X. Fold the short legs forward over the seat edge.
    for(const [i,leg] of pose.entries()){
      leg[0].joint.rotation.z=1.32
      leg[1].joint.rotation.z=-.77
      leg[2].joint.rotation.z=-.82+.115*Math.sin(clock.elapsedTime*3+i*Math.PI)
    }
    updateGate(dt,p,camera)
    updateHorizon(dt)
    renderer.render(scene,camera)
    return
  }
  if(!shopping){
    const p=player.position
    const approach=1-T.MathUtils.smoothstep(p.z-gateZ,3,16)
    if(approach>0 && !prefetched){
      prefetched=true
      if(!navigator.connection?.saveData)preloadMeadow()
    }
    townView.update(p,dt)
    zoomHint.classList.toggle('active',townView.zooming)
    const yaw=frameTown(camera,p,townView.orbit,approach,townView.zoom)
    walk(dt,yaw)
    fair.run?.step(dt)
    if(shopping || resting || rooms.open)return
    updateGate(dt,p,camera)
    updateHorizon(dt)
  }
  if(shopping){
    shopMotion.update(dt)
    wardrobe.update(dt)
    const h=10*Math.tan(T.MathUtils.degToRad(mirror.fov/2))
    layout(h,mirror.aspect,player)
    player.rotation.y=-Math.PI/2+Math.atan2(-player.position.x,5)+turn

  }else player.scale.setScalar(1)
  if(!shopping){
    mixer.update(dt)
    reaction.update(dt,camera)
  }
  renderer.render(scene,shopping?mirror:camera)
  if(openFair){openFair=false;fair.invite()}
  if(mapOnStart){
    mapOnStart=false
    if(!map.open&&!shopping&&!rooms.open&&!resting&&!book.open)map.toggle()
  }
})
