import {sceneAssets} from './startup.js'
import {createQuality} from './device-quality.mjs'
import {createStudio} from './studio.js?v=27'
import {accessories} from './outfit.js'
import {cameraMovement,facingAngle,angleDelta} from './movement.mjs?v=4'
import {createDuckExpression} from './jump-face.js?v=28-face1'
import {parkHeight,footContact} from './terrain.js?v=2'
import {createRiver,center} from './river.js?v=27'
import {createBook} from './outing-book.js'
import {taskFor,taskPage} from './outing.mjs'
import {festival} from './festival.js'
import {createFishingRig} from './fishing.js?v=2'
import {save,persist,placeCoins} from './world.js'
import * as T from 'three'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import {createControls,bindViewDrag,dragAngles,wheelPixels,mountTurnSpeed} from './controls.mjs?v=27'
import {createPuffs} from './puffs.js?v=8'

import {landscape,horizon,seeThrough} from './wild-land.js?v=1'
import {hillside,makeWalks} from './wild-trails.mjs?v=1'
import {makeSwing} from './wild-swing.js?v=28-face1'
import {scenery} from './wild-springs.js?v=27'
import {makeMap} from './wild-map.js?v=27'
import {garden} from './wild-garden.js?v=27'
import {flightGarden} from './wild-butterflies.js'
import {wildFair} from './fair/wild.js'

const canvas = document.querySelector('canvas')
// Limit the intrinsic width before Three.js first writes the high-DPR buffer.
canvas.style.maxWidth='100%'
const status = document.querySelector('#status')
const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true})
const quality = createQuality(renderer,'wild')
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(49,1,.04,215)
scene.fog = new T.Fog(0xc8e9db,10,84)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
let bookFrameDrawn=false
canvas.addEventListener('webglcontextrestored',()=>{bookFrameDrawn=false})
function resize(){
  camera.aspect = innerWidth/innerHeight
  camera.updateProjectionMatrix()
  quality.resize(1.6)
  renderer.setSize(innerWidth,innerHeight)
  bookFrameDrawn=false
}
resize()
addEventListener('resize',resize)
const sun = new T.DirectionalLight(0xfff1cc,2.05)
sun.castShadow = true
sun.shadow.mapSize.set(1536,1536)
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:40})
sun.shadow.normalBias = .012
scene.add(sun,sun.target,new T.HemisphereLight(0xfffaff,0xffe4ae,1.75))

const loader = new GLTFLoader()
// A second game window can briefly fill the local server's request queue.
async function loadAsset(source,url){
  for(let attempt=0;;attempt++){
    try{return await source.loadAsync(url)}
    catch(error){
      if(attempt>=2)throw error
      await new Promise(resolve=>setTimeout(resolve,180*(attempt+1)))
    }
  }
}
const [lawn,...models] = await sceneAssets([
  loadAsset(new T.TextureLoader(),'assets/lawn.png'),
  ...['duck','park','wide','daisy','purple','spin'].map(name=>{
    const version=name==='duck'||name==='spin'?'?v=24.2':''
    return loadAsset(loader,'./assets/'+name+'.glb'+version)
  })
]).catch(error => {
  document.documentElement.classList.remove('arriving')
  status.textContent = '模型加载失败，请刷新页面'
  throw error
})
const spin = models.pop()
const [duck,park,...flowers] = models
for(const model of models){
  model.scene.traverse(obj=>{
    if(!obj.isMesh) return
    obj.castShadow = true
    obj.receiveShadow = model === park
    obj.material.metalness = 0
    obj.material.roughness = .9
  })
}
park.scene.scale.setScalar(16)
park.scene.rotation.y = -Math.PI/2
park.scene.position.y = -.38
const player = new T.Group()
player.add(duck.scene)
scene.add(player,park.scene)
persist()
const dressed=[accessories(duck.scene),accessories(spin.scene)]
const face = createDuckExpression(duck.scene)
const starClips=dressed.map(look=>look.star)
const coins = new T.Group()
scene.add(coins)
const collect = placeCoins(coins,player)
const river = createRiver(scene,player,fish=>{
  face.celebrate()
  book.earn('fish',fish)
  carnival.run?.fish(fish)
},()=>book.earn('boat'))
const parkFloor=parkHeight(park.scene)
const ground=(x,z)=>Math.abs(x)<8&&Math.abs(z)<8?parkFloor(x,z):hillside(x,z)
const walks=makeWalks(center)
const nature=new T.Group()
scene.add(nature)
const viewDepth={value:5.4}
const land=landscape(scene,park.scene,lawn,viewDepth)
const skyline=horizon(scene)
const plants=garden(nature,walks,land.shade)
walks.block(3.46,-3.75,.84)
for(const x of [4.4,5.25,6.1])walks.block(x,-3.1,.72)
const animateWild=scenery(nature,walks)
const butterflies=flightGarden(scene,ground)
const materials=new Set()
nature.traverse(obj=>{
  const mat=obj.material
  if(!obj.userData.lowCover&&(mat?.isMeshLambertMaterial||mat?.isMeshStandardMaterial))materials.add(mat)
})
for(const mat of materials)seeThrough(mat,viewDepth)
const surfaceY=(x,z)=>Math.max(ground(x,z),river.bridgeHeight(x,z))
const stand=footContact(duck.scene,surfaceY)
const spinStand=footContact(spin.scene,surfaceY)
const mixer = new T.AnimationMixer(duck.scene)
const swing=makeSwing(scene,player,walks,ground,mixer,streak=>{
  face.celebrate(streak)
  book.earn('swing',{streak})
})
const hike=makeMap(walks,player,river,swing)
const fishingRig = createFishingRig(scene,player,mixer,center)
const actions = {}
for(const clip of duck.animations){
  actions[clip.name] = mixer.clipAction(clip)
}
const puffs = createPuffs(scene)
// Reuse the wing flap, skipping the grounded crouch on the second impulse.
// The original 24 fps clip leaves the ground at frame 6 and lands at 21.
const secondClip = actions.Jump.getClip().clone()
secondClip.name = 'DoubleJump'
const lift = secondClip.tracks.find(track=>track.name==='Root.position')
const base = lift.values.slice()
const launch = 6/24, rebound = 16/24, landing = 21/24
const root = duck.scene.getObjectByName('Root')
actions.DoubleJump = mixer.clipAction(secondClip)
for(const jump of [actions.Jump,actions.DoubleJump]){
  jump.setLoop(T.LoopOnce,1)
  jump.clampWhenFinished = true
}
let current, airborne = false, jumpMode = null
const leapDirection = new T.Vector3()
let leapStart = 0, leapProgress = 0
function play(action){
  if(action === current && !action?.paused) return
  current?.fadeOut(.12)
  current = action
  action?.reset().fadeIn(.12).play()
}
mixer.addEventListener('finished',({action})=>{
  if(action===current){
    airborne = false
    jumpMode = null
    controls.finishJump()
  }
})
function updateJump(input){
  if(input.jump && !airborne){
    resetGesture()
    airborne = true
    play(actions.Jump)
  }
  if(!airborne || current!==actions.Jump) return
  if(!jumpMode && input.jumpMode && current.time<landing){
    jumpMode = input.jumpMode
    leapStart = Math.max(launch,current.time)
    leapProgress = 0
    if(direction.lengthSq()) leapDirection.copy(direction)
    else leapDirection.set(Math.cos(player.rotation.y),0,-Math.sin(player.rotation.y))
  }
  // Wait for the first flap to crest before taking the second impulse.
  if(jumpMode!=='double' || current.time<rebound) return
  const height = root.position.y
  for(let i=0;i<lift.times.length;i++){
    const descent = T.MathUtils.smoothstep(lift.times[i],14/24,landing)
    lift.values[3*i+1] = base[3*i+1]+height*(1-descent)
  }
  play(actions.DoubleJump)
  current.time = launch
}

function advanceLeap(){
  if(jumpMode!=='long' && jumpMode!=='double') return
  // Treat both flaps as one continuous flight, even when the clip rewinds.
  const double = jumpMode==='double'
  const time = current===actions.DoubleJump ? rebound+current.time-launch : current.time
  const end = double ? rebound+landing-launch : landing
  const progress = Math.max(leapProgress,T.MathUtils.smoothstep(time,leapStart,end))
  if(progress>leapProgress){
    player.position.addScaledVector(leapDirection,(double ? 3.5 : 2.6)*(progress-leapProgress))
    leapProgress = progress
    updateField()
  }
}


function plant(parent,type,x,z,size,angle){
  const wx=x+parent.position.x,wz=z+parent.position.z
  if(Math.abs(wz-center(wx))<2.55)return
  const flower = flowers[type].scene.clone()
  flower.scale.setScalar(size)
  flower.rotation.y = angle
  if(parent===scene && type===0) flower.rotateOnWorldAxis(new T.Vector3(1,0,0),.28)
  flower.position.set(x,parent===scene ? .008 : hillside(wx,wz)-.015,z)
  parent.add(flower)
}
// Low daisies spill outwards. The taller lavender stays behind each clump.
const beds = [
  // left foreground
  [0,-1.22,2.84,1.03,1.22],[0,-1.94,2.46,1.22,1.03],
  [0,-1.55,2.06,.86,2.18],[2,-1.95,1.91,.54,.6],
  [2,-2.23,2.18,.38,1.3],[0,-.65,2.58,.52,1.8],
  [0,-2.85,1.64,.8,.88],[1,-2.58,1.94,.34,2.1],
  // across the lawn
  [0,-3.56,-1.3,1.24,1.68],[0,-2.89,-1.24,.77,.96],
  [2,-3.72,-1.74,.59,1.6],[0,-4.46,-1.09,.83,1.65],
  [0,-1.28,-4.6,1.13,1.4],[0,-.62,-4.85,.74,1.06],
  [0,-1.81,-4.33,.63,2],[2,-1.63,-5.11,.52,.8],
  // shaded roots and bench
  [2,3.01,-3.56,.75,.52],[2,3.42,-3.64,.46,.75],
  [0,3.36,-3.13,1.06,1.77],[0,2.65,-3.08,.83,1.26],
  [0,2.06,-3.36,.52,1.7],[0,6.61,-2.41,.93,1.44],
  // two broken groups at the pool, leaving the approach clear
  [0,3.17,3.21,.86,1.65],[0,3.73,3.08,.64,1.2],
  [2,3.41,2.84,.39,.27],[0,2.85,3.49,.45,1.14],
  [0,6.38,2.71,1.03,1.05],[2,6.77,2.36,.58,.9],
  [0,6.9,3.21,.7,1.95],[0,5.79,2.5,.61,.85]
]
for(const bed of beds) plant(scene,...bed)

// Rebuild only the nearby cells. The same coordinates always get the same plants.
const cells = new Map()
let lastX,lastZ
function updateField(){
  const cx = Math.round(player.position.x/16)
  const cz = Math.round(player.position.z/16)
  if(cx===lastX && cz===lastZ) return
  lastX=cx
  lastZ=cz
  const keep = new Set()
  for(let x=cx-5;x<=cx+5;x++) for(let z=cz-5;z<=cz+5;z++){
    if(x===0 && z===0) continue
    const id = x+','+z
    keep.add(id)
    if(cells.has(id))continue
    const cell = new T.Group()
    cell.position.set(x*16,0,z*16)
    cell.add(land.tile(x*16,z*16))
    let seed = Math.imul(x,15485863)^Math.imul(z,32452843)
    function random(){
      seed = (Math.imul(seed,1664525)+1013904223)>>>0
      return seed/4294967296
    }
    const clumps = Math.abs(x)<=2 && z>=-3 && z<=1 ? 0 : 2
    for(let i=0;i<clumps;i++){
      const px=random()*14-7, pz=random()*14-7
      if(random()<.7) plant(cell,0,px,pz,.6+random()*.8,random()*6)
      plant(cell,random()>.5?1:2,px+.52,pz-.3,.35+random()*.5,random()*6)
    }
    cells.set(id,cell)
    scene.add(cell)
  }
  for(const [id,cell] of cells) if(!keep.has(id)){
    cell.children[0].geometry.dispose()
    scene.remove(cell)
    cells.delete(id)
  }
  // Keep high-poly wildflowers local. The terrain and low hills still run to the horizon.
  for(const cell of cells.values()){
    const near=cell.position.distanceToSquared(player.position)<52**2
    for(let i=1;i<cell.children.length;i++)cell.children[i].visible=near
  }
}

const spinMixer = new T.AnimationMixer(spin.scene)
const tornado = spinMixer.clipAction(spin.animations[0])
tornado.setLoop(T.LoopOnce,1)
tornado.clampWhenFinished = true
player.add(spin.scene)
let controls, show, viewDrag, stroke, lastStroke
let cameraZoom = 1, freeTrail = false
const help = document.querySelector('#help')
const guide = document.querySelector('#guide')
mountTurnSpeed(guide.querySelector('.turn-speed'))
function displayGuide(open){
  guide.hidden = !open
  help.setAttribute('aria-expanded',String(open))
  viewDrag?.cancel()
}
help.onclick = event=>{
  displayGuide(guide.hidden)
  if(event.detail) help.blur()
}
document.addEventListener('click',event=>{
  if(!guide.hidden && !event.target.closest('aside')) displayGuide(false)
})
const frontButton = document.querySelector('#front')
let frontView = false
function setFrontView(on){
  frontView = on
  frontButton.setAttribute('aria-label',on ? '回到背后' : '看小牙正面')
  frontButton.title=frontButton.getAttribute('aria-label')+' (R)'
}
function front(toFront=!frontView){
  hike.cancel()
  if(show) return
  viewDrag?.cancel()
  // Frame the current pose once. Following the duck's rotation here would
  // feed its new walking direction back into the camera every frame.
  const forward = player.rotation.y - Math.PI/2
  setFrontView(toFront)
  const portrait = toFront && river.boating
  controls.front(toFront ? forward+Math.PI : forward,portrait ? .36 : toFront ? .4 : .3,portrait ? .74 : 1)
  resetGesture()
  setCharge(0)
}
frontButton.disabled=false
frontButton.onclick = e=>{front();e.currentTarget.blur()}
const recenter=document.querySelector('#recenter')
recenter.disabled=false
recenter.onclick=e=>{front(false);e.currentTarget.blur()}
let slope=0,fishingTilt=0
let charge = 0, lastCharge = 0, cameraYaw = 0, cameraPitch = .3
const meter = document.querySelector('#dizzy')
const percent = meter.querySelector('b')
const fill = document.querySelector('#fill')
const keyIds = {ArrowUp:'KeyW',ArrowLeft:'KeyA',ArrowDown:'KeyS',ArrowRight:'KeyD',Space:'space'}
function highlight(code,down){
  document.getElementById(keyIds[code] || code)?.classList.toggle('down',down)
}
function resetGesture(){
  stroke = lastStroke = null
}
function setCharge(value){
  charge = Math.max(0,Math.min(1,value))
  const amount = Math.floor(charge*100)
  meter.classList.toggle('active',charge>0)
  meter.setAttribute('aria-valuenow',amount)
  percent.textContent = amount+'%'
  fill.style.transform = 'scaleX('+charge+')'
}
// Count a fast stroke only after a distinct reversal, ignoring tiny hand jitter.
function shake(x,y,time){
  if(!stroke || time-stroke.time>280){
    stroke = {x,y,time}
    lastStroke = null
    return
  }
  const dx=x-stroke.x, dy=y-stroke.y
  const distance = Math.hypot(dx,dy)
  if(distance<Math.min(55,innerWidth*.075)) return
  const speed = distance/Math.max(1,time-stroke.time)
  stroke = {x,y,time}
  if(speed<.65){
    lastStroke = null
    return
  }
  const unit = {x:dx/distance,y:dy/distance}
  if(lastStroke && unit.x*lastStroke.x+unit.y*lastStroke.y<-.55){
    lastCharge = performance.now()
    setCharge(charge+.21)
    if(charge===1){
      show = {time:0,started:false}
      release()
      return
    }
  }
  lastStroke = unit
}
function home(){
  hike.cancel()
  slope=fishingTilt=0
  swing.reset()
  face.reset()
  river.dock()
  controls = createControls()
  player.position.set(.9,0,2.2)
  cameraYaw = 0
  player.rotation.y = Math.PI/2
  setFrontView(false)
  mixer.stopAllAction()
  tornado.stop()
  spin.scene.visible = false
  duck.scene.visible = true
  current = show = null
  airborne = false
  jumpMode = null
  puffs.reset()
  release()
  setCharge(0)
  cameraZoom = 1
  cameraPitch = .3
  updateField()
}
home()
if(new URLSearchParams(location.search).get('start')==='boat'){
  river.startAfloat()
  updateField()
  front(true)
  const input = controls.sample()
  cameraYaw = input.yaw
  cameraZoom = input.zoom
  cameraPitch = input.pitch
}
document.querySelector('#home').onclick = event=>{home();event.currentTarget.blur()}
function useSwing(){
  if(studio.active||show||airborne||river.boating||river.fishing||!swing.toggle())return false
  face.reset()
  release()
  hike.cancel()
  setFrontView(false)
  controls.front(swing.active?.16:0,.3,swing.active?1.19:1)
  setCharge(0)
  return true
}
for(const btn of swing.panel.querySelectorAll('button')){
  btn.onclick=()=>{if(btn.matches('.action'))swing.kick();else useSwing();btn.blur()}
}
function toggleMap(){
  if(studio.active||airborne||show)return
  displayGuide(false)
  release()
  setCharge(0)
  setFrontView(false)
  freeTrail=false
  controls.aim(cameraYaw,cameraPitch)
  hike.toggle()
}
document.querySelector('#hike').onclick=e=>{toggleMap();e.currentTarget.blur()}
addEventListener('keydown',e=>{
  if(e.code==='Escape')viewDrag.cancel()
  if(e.target.matches('input') && e.code!=='Escape')return
  if(fair.key(e))return
  if(e.code==='KeyJ'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){book.toggle();return}
  if(book.open)return
  if(e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){toggleMap();return}
  if(hike.open)return
  if(studio.key(e))return
  if(e.code==='KeyX' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !studio.active){front(false);return}
  if(['Escape','KeyE','KeyF','Space','KeyR'].includes(e.code))hike.cancel()
  if(e.code==='Escape' && !guide.hidden){displayGuide(false);return}
  if(e.code==='Escape'&&river.fishing){river.cancelFishing();release();return}
  if(e.code==='KeyE'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&guide.hidden&&fair.begin())return
  if((e.code==='KeyE'||(e.code==='Escape'&&swing.active))&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&guide.hidden&&useSwing())return
  if(swing.active){
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)swing.kick()}
    if(e.code==='KeyR'&&!e.repeat)front()
    return
  }
  if(e.code==='Space' && e.target.closest?.('button')) return
  if(e.metaKey || e.ctrlKey || e.altKey) return
  if(e.code==='Space'||e.code.startsWith('Arrow')) e.preventDefault()
  if(e.code==="KeyR" && !e.repeat) front()
  if(!show && (!e.repeat || /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code))){
    if(!airborne && guide.hidden && (e.code==='KeyE'||e.code==='KeyF')){
      release()
      river.interact(e.code)
      return
    }
    controls.press(e.code,e.timeStamp)
    highlight(e.code,true)
  }
})
addEventListener('keyup',e=>{
  if(e.code==='KeyF')river.releaseLine()
  controls.release(e.code,e.timeStamp)
  highlight(e.code,false)
})
function release(){
  river.releaseLine()
  viewDrag?.cancel()
  if(airborne && !jumpMode) jumpMode = 'single'
  controls.reset()
  resetGesture()
  document.querySelectorAll('kbd.down').forEach(key=>key.classList.remove('down'))
}
const fingers=new Map()
const separation=()=>{
  const [a,b]=fingers.values()
  return Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))
}
function loseFocus(){
  fingers.clear()
  hike.cancel()
  release()
}
addEventListener('blur',loseFocus)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)loseFocus()
  else bookFrameDrawn=false
})
function unlockView(){
  controls.aim(cameraYaw,cameraPitch)
  setFrontView(false)
}
const studio=createStudio(canvas,{
  focused:()=>butterflies.focused,
  visit(id){
    if(river.boating||river.fishing||swing.active||airborne||show)return '先靠岸、收竿或结束当前动作，再出发。'
    prepareTrip()
    return hike.travel(id)?'':'这里暂时走不过去，换个位置试试。'
  },
  enter(on){
    if(on)hike.cancel()
    displayGuide(false)
    setCharge(0)
    fingers.clear()
    if(!on)controls.look(0,0)
    river.poseMode(on)
    coins.visible=!on
    if(on && river.boating && !frontView)front(true)
  },
  face:()=>front(true),
  release,
  unlock(){
    const facing=frontView
    unlockView()
    return ()=>setFrontView(facing)
  },
  rotate:radians=>controls.orbit(-radians,0,true),
  canFish:()=>river.canFish()&&!airborne&&!show,
  fishing:()=>river.fishing,
  fish(){if(!airborne && !show){river.interact('KeyF');release()}}
})
function prepareTrip(){
  displayGuide(false)
  release()
  freeTrail=false
  setCharge(0)
  setFrontView(false)
  controls.aim(cameraYaw)
}
function goTrip(task,index){
  if(index===0){
    location.href='index.html?return&v=27&trip='+task.id
    return true
  }
  prepareTrip()
  if(task.id==='boat')river.dock()
  return hike.travel(task.place)
}
function equip(on){
  starClips.forEach(clip=>clip.visible=on)
  bookFrameDrawn=false
}
const book=createBook({
  area:'wild',go:goTrip,equip,
  prepare(){
    if(studio.active||hike.open||airborne||show||fair.active)return false
    prepareTrip()
  },
  obstacle:()=>river.fishing?'收起鱼竿就能出发':river.boating?'先把船停靠在岸边':swing.active?'先从秋千上下来':''
})
equip(book.data.star)
addEventListener('outfit-change',()=>{
  dressed.forEach(look=>look.apply(book.data))
  bookFrameDrawn=false
})
const fair=festival(scene,player,book,()=>{
  prepareTrip()
  hike.cancel()
  coins.visible=false
},()=>{
  coins.visible=true
  release()
  controls.front(cameraYaw,.3,1)
})
const carnival=wildFair({
  scene,player,river,center,swing,hike,festival:fair,release,prepare:prepareTrip,
  mount:useSwing,refresh:updateField,
  ready:()=>!studio.active&&!book.open&&!hike.open&&!show&&!airborne&&guide.hidden,
  view:(yaw,pitch,zoom)=>{
    controls.front(yaw,pitch,zoom)
    cameraYaw=yaw;cameraPitch=pitch;cameraZoom=zoom
  },
  bank(){
    river.dock()
    player.position.set(-3.5,0,-9.65)
    player.rotation.set(0,Math.PI/2,0)
    controls.front(0,.3,1)
    updateField()
  }
})
const arrivals=new URLSearchParams(location.search)
const fitting=arrivals.get('fitting')
const returnToShop=fitting&&/^[a-z0-9-]{1,24}$/i.test(fitting)
if(returnToShop){
  const back=document.getElementById('town')
  back.title='回衣铺继续试戴'
  back.setAttribute('aria-label',back.title)
  back.onclick=()=>location.href='index.html?visit=boutique&try='+encodeURIComponent(fitting)
}
const onward=taskFor(arrivals.get('trip'))
if(onward&&taskPage(onward.id)>0){
  arrivals.delete('trip')
  history.replaceState(null,'','meadow.html?'+arrivals)
  goTrip(onward,taskPage(onward.id))
}
// Leave the common drag handler in charge of one-finger orbit. Two fingers
// suspend it during a pinch, so the portrait doesn't rotate while zooming.
canvas.addEventListener('pointerdown',e=>{
  if(fair.active){fair.pointer(e,camera);return}
  if(!studio.active||e.pointerType!=='touch'||fingers.size===2)return
  if(fingers.size===1){
    viewDrag.cancel()
    studio.stopOrbit()
  }
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  for(const id of fingers.keys())canvas.setPointerCapture(id)
})
canvas.addEventListener('pointermove',e=>{
  if(!studio.active||!fingers.has(e.pointerId))return
  const previous=fingers.size===2?separation():0
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(previous)controls.scale(previous/separation())
})
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  canvas.addEventListener(event,e=>{if(!canvas.hasPointerCapture(e.pointerId))fingers.delete(e.pointerId)
    else if(event!=='lostpointercapture')fingers.delete(e.pointerId)})
}
viewDrag=bindViewDrag(canvas,{
  enabled:()=>!carnival.active && !fair.active && !book.open && fingers.size<2 && !show && guide.hidden && !hike.open,
  turn({dx,dy,first},e,button){
    if(first){
      studio.stopOrbit()
      unlockView()
      freeTrail=hike.walking
    }
    const delta=dragAngles(dx,dy,innerWidth,innerHeight)
    // Manual input has no queued rotation. R and the trail camera still ease.
    const pose=controls.orbit(delta.yaw,delta.pitch*(studio.active?1.62:1),studio.active)
    cameraYaw=pose.yaw
    cameraPitch=pose.pitch
    if(button===0 && !studio.active && !airborne && !river.boating && !river.fishing && !swing.active && !hike.walking){
      shake(e.clientX,e.clientY,e.timeStamp)
    }
  },
  end:resetGesture
})
canvas.onwheel = e=>{
  e.preventDefault()
  if(!carnival.active && !fair.active && !book.open && !show && guide.hidden && !hike.open)controls.scale(Math.exp(wheelPixels(e,innerHeight)*(e.ctrlKey?.01:.001)))
}
const clock = new T.Clock()
const direction = new T.Vector3()
const focus = new T.Vector3()
const swingPortrait = new T.Vector3()
const sunOffset = new T.Vector3(7,10,5)
const ease = T.MathUtils.smootherstep
function perform(dt){
  show.time += dt
  const lead = .95
  const end = lead+tornado.getClip().duration
  if(show.time<lead) return ease(show.time,0,lead)
  if(!show.started){
    show.started = true
    duck.scene.visible = false
    spin.scene.visible = true
    tornado.reset().play()
  }
  spinMixer.update(dt)
  if(show.time<end) return 1
  spin.scene.visible = false
  duck.scene.visible = true
  const weight = 1-ease(show.time,end,end+.95)
  if(!weight){
    tornado.stop()
    show = null
  }
  return weight
}
renderer.setAnimationLoop(now=>{
  const dt = Math.min(clock.getDelta(),.08)
  if(carnival.open)return
  carnival.tick(dt)
  if(carnival.open)return
  if(book.open){
    // The world is paused behind the journal. Keep the last frame until
    // something changes, including a rotation or a cross-tab outfit update.
    if(!bookFrameDrawn){
      renderer.render(scene,camera)
      bookFrameDrawn=true
    }
    return
  }
  bookFrameDrawn=false
  // Keep the source resolution stable while framing or recording a shot.
  if(!studio.active&&!hike.open)quality.tick(now)
  if(fair.active){
    const moving=fair.tick(dt)
    play(moving?actions.FastWalk:actions.idle)
    mixer.update(dt)
    face.update(dt)
    stand(player,0)
    fair.pose(camera,focus)
    viewDepth.value=camera.position.distanceTo(focus)
    skyline(camera.position)
    plants(player.position,true)
    animateWild(clock.elapsedTime,player.position,true)
    sun.target.position.copy(player.position)
    sun.position.copy(player.position).add(sunOffset)
    renderer.render(scene,camera)
    return
  }
  if(charge && performance.now()-lastCharge>450) setCharge(charge-dt*(show?3:.45))
  studio.advance()
  const input = controls.sample()
  if(!studio.active&&!show&&guide.hidden)river.paddleInput(input)
  if(carnival.active==='slalom'){carnival.run.paddle(input,dt);updateField()}
  const step=hike.update(input,dt)
  if(step && !freeTrail){
    controls.front(step.yaw,.3,1.02)
    input.yaw=step.yaw
    input.pitch=.3
    input.zoom=1.02
  }
  if(step)input.gait='FastWalk'
  cameraZoom = T.MathUtils.damp(cameraZoom,input.zoom,12,dt)
  cameraYaw = T.MathUtils.damp(cameraYaw,cameraYaw+angleDelta(cameraYaw,input.yaw),step?4:14,dt)
  cameraPitch = T.MathUtils.damp(cameraPitch,input.pitch,14,dt)
  const walking = !show && !river.fishing && !swing.active && !!(input.x || input.z)
  direction.set(0,0,0)
  if(step){
    direction.set(step.x,0,step.z)
    player.position.add(direction)
    direction.normalize()
    player.rotation.y+=angleDelta(player.rotation.y,facingAngle(direction))*(1-Math.exp(-10*dt))
    updateField()
  }else if(walking){
    const move = cameraMovement(input,cameraYaw)
    direction.set(move.x,0,move.z)
    player.position.addScaledVector(direction,dt*(input.gait==='FastWalk'?4.6:2.3))
    const angle = angleDelta(player.rotation.y,facingAngle(move))
    player.rotation.y += angle*(1-Math.exp(-16*dt))
    updateField()
  }
  if(!show && !river.boating && !river.fishing && !swing.active) updateJump(input)
  puffs.update(dt,(step || walking) && !airborne && !river.boating && input.gait==='FastWalk',player.position,direction)
  if(!airborne) play(swing.active ? swing.sit : river.fishing ? fishingRig.hold(river.boating,river.motion.pond) : river.boating ? null : actions[input.gait])
  mixer.update(dt)
  advanceLeap()
  if(!river.boating&&!swing.active)walks.slide(player.position)
  const blocked=show||airborne||!guide.hidden||hike.open||hike.walking
  river.update(clock.elapsedTime,blocked,input,dt)
  swing.update(dt,blocked||studio.active)
  face.update(dt,{swing,mode:jumpMode,clip:current?.time,second:current===actions.DoubleJump,
    bite:river.bite,photo:studio.active})
  fair.nearby(carnival.active||blocked||studio.active||swing.active||river.fishing||river.boating)
  const weight = show ? perform(dt) : 0
  if(!river.boating&&!swing.active){
    if(spin.scene.visible)spinStand(player,0)
    else stand(player,airborne ? root.position.y : 0)
  }
  fishingRig.update(clock.elapsedTime,river.fishing,river.bite,river.motion)
  if(!studio.active)collect(clock.elapsedTime)
  const yaw = cameraYaw + weight*angleDelta(cameraYaw,player.rotation.y+Math.PI/2)
  const distance = T.MathUtils.lerp(5.4*cameraZoom,5.4,weight)
  const {x,z}=player.position
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  const grade=(hillside(x+dx*3,z+dz*3)-hillside(x-dx*3,z-dz*3))/6
  fishingTilt=T.MathUtils.damp(fishingTilt,river.fishing&&!river.boating&&!studio.active?.16:0,6,dt)
  slope=T.MathUtils.damp(slope,Math.atan(grade),7,dt)
  const pitch=studio.active?T.MathUtils.clamp(cameraPitch-.164,-.344,Math.PI/2-.003):
    T.MathUtils.clamp(T.MathUtils.lerp(cameraPitch-.164+fishingTilt,.136,weight)+slope*.79,-.32,1.25)
  focus.copy(player.position)
  focus.y=river.boating ? .73 : 1.04+Math.max(0,hillside(x,z))
  if(studio.active)focus.y=player.position.y+.64
  if(swing.active){
    focus.copy(swing.pivot)
    focus.y+=1.48+.17*(player.position.y-swing.pivot.y)
    // Keep the fixed wide shot. At close range follow the seated duck so
    // its smile stays clear of the controls throughout the arc.
    if(cameraZoom<1){
      player.localToWorld(swingPortrait.set(0,.51,0))
      focus.lerp(swingPortrait,1-T.MathUtils.smoothstep(cameraZoom,.4,1))
    }
  }
  camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(focus)
  // Clear intervening ridges, even when looking back uphill at maximum zoom.
  for(let i=1;i<=12;i++){
    const t=i/12
    const u=T.MathUtils.lerp(x,camera.position.x,t),v=T.MathUtils.lerp(z,camera.position.z,t)
    const floor=studio.active?Math.max(hillside(u,v),river.bridgeHeight(u,v),ground(u,v))+.115:hillside(u,v)+.32
    camera.position.y=Math.max(camera.position.y,focus.y+(floor-focus.y)/t)
  }
  camera.lookAt(focus)
  viewDepth.value=swing.active?0:camera.position.distanceTo(focus)
  skyline(camera.position)
  plants(player.position)
  animateWild(clock.elapsedTime,player.position)
  butterflies.update(clock.elapsedTime,dt,player.position,camera,studio.active)
  river.clearView(camera.position,focus,dt)
  const skyHeight = Math.max(.22,.56-Math.tan(pitch)/.91)
  document.body.style.backgroundSize = '100% '+skyHeight*100+'vh'
  sun.target.position.copy(player.position)
  sun.position.copy(player.position).add(sunOffset)
  renderer.render(scene,camera)
  if(status.isConnected){
    status.remove()
    document.documentElement.classList.add('ready')
    carnival.invite()
  }
  studio.afterRender(skyHeight)
})
