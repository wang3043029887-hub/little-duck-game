import {createStudio} from './studio.js?v=3'
import {hairBow} from './bows.js'
import {cameraMovement,travelHeading,facingAngle,angleDelta} from './movement.mjs?v=3'
import {createJumpFace} from './jump-face.js'
import {parkHeight,footContact} from './terrain.js?v=2'
import {createRiver,center} from './river.js?v=9'
import {createFishingRig} from './fishing.js?v=1'
import {save,persist,glasses,placeCoins} from './world.js'
import * as T from 'three'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'
import {createControls} from './controls.mjs?v=10'
import {createPuffs} from './puffs.js?v=8'

const canvas = document.querySelector('canvas')
const status = document.querySelector('#status')
const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true})
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(49,1,.04,120)
scene.fog = new T.Fog(0xc9ecf7,12,49)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
function resize(){
  camera.aspect = innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
  renderer.setSize(innerWidth,innerHeight)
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
const models = await Promise.all(['duck','park','wide','daisy','purple','spin'].map(name =>
  loader.loadAsync('./assets/'+name+'.glb')
)).catch(error => {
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
glasses(duck.scene)
hairBow(duck.scene)
const updateJumpFace = createJumpFace(duck.scene)
glasses(spin.scene)
hairBow(spin.scene)
const coins = new T.Group()
scene.add(coins)
const collect = placeCoins(coins,player)
const river = createRiver(scene,player)
const ground=parkHeight(park.scene)
const surfaceY=(x,z)=>Math.max(ground(x,z),river.bridgeHeight(x,z))
const stand=footContact(duck.scene,surfaceY)
const spinStand=footContact(spin.scene,surfaceY)
const mixer = new T.AnimationMixer(duck.scene)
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

const lawn = new T.TextureLoader().load('assets/lawn.png')
lawn.colorSpace = T.SRGBColorSpace
lawn.wrapS = lawn.wrapT = T.MirroredRepeatWrapping
lawn.anisotropy = 8
const grass = new T.MeshStandardMaterial()
// Project a continuous grass texture across both the scanned park and the surrounding tiles.
function coverGround(material,parkModel){
  material.onBeforeCompile = shader=>{
    shader.uniforms.lawn = {value:lawn}
    shader.vertexShader = 'varying vec3 terrainPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nterrainPos=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader = 'varying vec3 terrainPos; uniform sampler2D lawn;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 p=terrainPos.xz;
      vec3 turf=texture2D(lawn,p/4.6).rgb;
      turf=mix(turf,texture2D(lawn,p.yx/11.).rgb,.34)*vec3(1.42,1.04,.96);
      float mask=${parkModel?'(1.-smoothstep(.085,.21,terrainPos.y))*smoothstep(.01,.09,diffuseColor.g-diffuseColor.b)':'1.'};
      diffuseColor.rgb=mix(diffuseColor.rgb,turf,mask);
    `)
  }
  material.customProgramCacheKey=()=>parkModel?'park-lawn':'outer-lawn'
}
coverGround(grass,false)
park.scene.traverse(o=>{if(o.isMesh)coverGround(o.material,true)})
const tile = new T.PlaneGeometry(16,16)
const rim = new T.Shape()
rim.moveTo(-8,-8).lineTo(-8,8).lineTo(8,8).lineTo(8,-8).closePath()
const opening = new T.Path()
opening.moveTo(-7.45,-7.45).lineTo(7.45,-7.45).lineTo(7.45,7.45).lineTo(-7.45,7.45).closePath()
rim.holes.push(opening)
const border = new T.ShapeGeometry(rim)
const uv = border.attributes.uv
for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/16+.5,uv.getY(i)/16+.5)
function addGrass(parent,geometry){
  const patch = new T.Mesh(geometry,grass)
  patch.rotation.x = -Math.PI/2
  patch.position.y = -.045
  patch.receiveShadow = true
  parent.add(patch)
}
addGrass(scene,border)

function plant(parent,type,x,z,size,angle){
  if(Math.abs(z+parent.position.z-center(x+parent.position.x))<2.55)return
  const flower = flowers[type].scene.clone()
  flower.scale.setScalar(size)
  flower.rotation.y = angle
  if(parent===scene && type===0) flower.rotateOnWorldAxis(new T.Vector3(1,0,0),.28)
  flower.position.set(x,parent===scene ? .008 : -.06,z)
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
  for(let x=cx-4;x<=cx+4;x++) for(let z=cz-4;z<=cz+4;z++){
    if(x===0 && z===0) continue
    const id = x+','+z
    keep.add(id)
    if(cells.has(id)) continue
    const cell = new T.Group()
    cell.position.set(x*16,0,z*16)
    addGrass(cell,tile)
    let seed = Math.imul(x,15485863)^Math.imul(z,32452843)
    function random(){
      seed = (Math.imul(seed,1664525)+1013904223)>>>0
      return seed/4294967296
    }
    const clumps = 2+Math.floor(random()*5)
    for(let i=0;i<clumps;i++){
      const px=random()*14-7, pz=random()*14-7
      if(random()<.7) plant(cell,0,px,pz,.6+random()*.8,random()*6)
      plant(cell,random()>.5?1:2,px+.52,pz-.3,.35+random()*.5,random()*6)
    }
    cells.set(id,cell)
    scene.add(cell)
  }
  for(const [id,cell] of cells) if(!keep.has(id)){
    scene.remove(cell)
    cells.delete(id)
  }
}

const spinMixer = new T.AnimationMixer(spin.scene)
const tornado = spinMixer.clipAction(spin.animations[0])
tornado.setLoop(T.LoopOnce,1)
tornado.clampWhenFinished = true
player.add(spin.scene)
let controls, show, pointer, stroke, lastStroke
let orbitEnabled = true, cameraZoom = 1
const orbitSwitch = document.querySelector('#orbit')
const help = document.querySelector('#help')
const guide = document.querySelector('#guide')
function displayGuide(open){
  guide.hidden = !open
  help.setAttribute('aria-expanded',String(open))
  resetGesture()
}
help.onclick = event=>{
  displayGuide(guide.hidden)
  if(event.detail) help.blur()
}
document.addEventListener('click',event=>{
  if(!guide.hidden && !event.target.closest('aside')) displayGuide(false)
})
function displayOrbit(){
  orbitSwitch.disabled = Boolean(show)
  orbitSwitch.checked = orbitEnabled && !show
}
orbitSwitch.onchange = ()=>{
  orbitEnabled = orbitSwitch.checked
  resetGesture()
  orbitSwitch.blur()
}
const frontButton = document.querySelector('#front')
let frontHeading = null, heldHeading = null
let drag = null, dragged = false
function setFrontView(bearing){
  frontHeading = bearing
  frontButton.setAttribute('aria-label',bearing === null ? '看小牙正面' : '回到背后')
  frontButton.querySelector('.view-name').textContent=bearing === null ? '正面' : '背面'
}
function front(toFront=frontHeading===null){
  if(show) return
  const facing = heldHeading === null ? player.rotation.y : facingAngle(direction)
  const forward = facing - Math.PI/2
  setFrontView(toFront ? forward : null)
  const portrait = toFront && river.boating
  controls.front(toFront ? forward+Math.PI : forward,portrait ? .36 : toFront ? .4 : .3,portrait ? .74 : 1)
  resetGesture()
  setCharge(0)
}
frontButton.disabled=false
frontButton.onclick = e=>{front();e.currentTarget.blur()}
canvas.onclick = ()=>{
  if(show || !guide.hidden || dragged || studio.active) return
  orbitEnabled = !orbitEnabled
  resetGesture()
  displayOrbit()
}
let charge = 0, lastCharge = 0, cameraYaw = 0, cameraPitch = .3
const meter = document.querySelector('#dizzy')
const percent = meter.querySelector('b')
const fill = document.querySelector('#fill')
const keyIds = {ArrowUp:'KeyW',ArrowLeft:'KeyA',ArrowDown:'KeyS',ArrowRight:'KeyD',Space:'space'}
function highlight(code,down){
  document.getElementById(keyIds[code] || code)?.classList.toggle('down',down)
}
function resetGesture(){
  pointer = stroke = lastStroke = null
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
      displayOrbit()
      release()
      return
    }
  }
  lastStroke = unit
}
function home(){
  river.dock()
  controls = createControls({sensitivity:.005})
  player.position.set(.9,0,2.2)
  cameraYaw = 0
  player.rotation.y = Math.PI/2
  setFrontView(null)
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
  displayOrbit()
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
addEventListener('keydown',e=>{
  if(studio.key(e))return
  if(e.code==='Escape' && !guide.hidden) displayGuide(false)
  if(e.code==='Space' && (e.target===orbitSwitch || e.target.closest?.('button'))) return
  if(e.metaKey || e.ctrlKey || e.altKey) return
  if(e.code==='Space'||e.code.startsWith('Arrow')) e.preventDefault()
  if(e.code==="KeyR" && !e.repeat) front()
  if(!e.repeat && !show){
    if(!airborne && guide.hidden && (e.code==='KeyE'||e.code==='KeyF')){
      river.interact(e.code)
      release()
      return
    }
    controls.press(e.code,e.timeStamp)
    highlight(e.code,true)
  }
})
addEventListener('keyup',e=>{
  controls.release(e.code,e.timeStamp)
  highlight(e.code,false)
})
function release(){
  heldHeading = null
  if(airborne && !jumpMode) jumpMode = 'single'
  controls.reset()
  resetGesture()
  document.querySelectorAll('kbd.down').forEach(key=>key.classList.remove('down'))
}
addEventListener('blur',release)
let shootBearing=null
function unlockView(){
  controls.aim(cameraYaw)
  setFrontView(null)
}
const studio=createStudio(canvas,{
  enter(on){
    displayGuide(false)
    setCharge(0)
    drag=null
    river.poseMode(on)
    coins.visible=!on
    shootBearing=on ? heldHeading ?? frontHeading ?? (player.rotation.y-Math.PI/2) : null
    if(on && river.boating && frontHeading===null)front(true)
  },
  face:()=>front(true),
  release,
  unlock(){
    const facing=frontHeading
    unlockView()
    return ()=>setFrontView(facing)
  },
  rotate:radians=>controls.look(-radians/.005,0),
  canFish:()=>river.canFish()&&!airborne&&!show,
  fishing:()=>river.fishing,
  fish(){if(!airborne && !show){river.interact('KeyF');release()}}
})
canvas.onpointerdown=e=>{
  dragged=false
  if(!e.isPrimary || e.button!==0 || show || !guide.hidden)return
  if(studio.active || frontHeading!==null){
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    canvas.setPointerCapture(e.pointerId)
  }
}
canvas.onlostpointercapture=()=>{drag=null;resetGesture()}
canvas.onpointerup=()=>{drag=null;resetGesture()}
canvas.onpointercancel=()=>{drag=null;resetGesture()}
canvas.onpointerleave = resetGesture
canvas.onpointermove = e=>{
  if(show || !guide.hidden || !e.isPrimary)return
  const x=e.clientX, y=e.clientY
  // Keep the portrait still while the pointer travels to a button.
  if(drag && e.pointerId===drag.id){
    if(!dragged){
      if(Math.hypot(x-drag.x,y-drag.y)<3)return
      dragged=true
      studio.stopOrbit()
      unlockView()
    }
    controls.look((drag.x-x)*Math.PI*2/(innerWidth*.005),(y-drag.y)*1.3/(innerHeight*.005))
    drag.x=x
    drag.y=y
    return
  }
  if(studio.active || frontHeading!==null || !orbitEnabled)return
  if(pointer){
    const dx = (x-pointer.x)*Math.PI*2/innerWidth
    const dy = (y-pointer.y)*1.3/innerHeight
    controls.look(-dx/.005,dy/.005)
  }
  pointer = {x,y}
  if(!airborne && !river.boating && !river.fishing) shake(x,y,e.timeStamp)
}
canvas.onwheel = e=>{
  e.preventDefault()
  if(!show) controls.scale(Math.exp(e.deltaY*(e.ctrlKey?.01:.001)))
}
const clock = new T.Clock()
const direction = new T.Vector3()
const focus = new T.Vector3()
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
    displayOrbit()
  }
  return weight
}
status.remove()
renderer.setAnimationLoop(()=>{
  const dt = Math.min(clock.getDelta(),.08)
  if(charge && performance.now()-lastCharge>450) setCharge(charge-dt*(show?3:.45))
  studio.advance()
  const input = controls.sample()
  cameraZoom = T.MathUtils.damp(cameraZoom,input.zoom,12,dt)
  const targetYaw = frontHeading === null ? input.yaw :
    cameraYaw+angleDelta(cameraYaw,player.rotation.y+Math.PI/2)
  cameraYaw = T.MathUtils.damp(cameraYaw,targetYaw,14,dt)
  cameraPitch = T.MathUtils.damp(cameraPitch,input.pitch,14,dt)
  heldHeading = show || river.fishing ? null : travelHeading(input,heldHeading,shootBearing ?? frontHeading)
  direction.set(0,0,0)
  if(heldHeading !== null){
    const move = cameraMovement(input,heldHeading)
    direction.set(move.x,0,move.z)
    player.position.addScaledVector(direction,dt*(input.gait==='FastWalk'?4.6:2.3))
    const angle = angleDelta(player.rotation.y,facingAngle(move))
    player.rotation.y += angle*(1-Math.exp(-16*dt))
    updateField()
  }
  if(!show && !river.boating && !river.fishing) updateJump(input)
  puffs.update(dt,heldHeading !== null && !airborne && !river.boating && input.gait==='FastWalk',player.position,direction)
  if(!airborne) play(river.fishing ? fishingRig.hold(river.boating) : river.boating ? null : actions[input.gait])
  mixer.update(dt)
  updateJumpFace(jumpMode,current?.time ?? 0,current===actions.DoubleJump)
  advanceLeap()
  river.update(clock.elapsedTime,show || airborne || !guide.hidden,input)
  const weight = show ? perform(dt) : 0
  if(!river.boating){
    if(spin.scene.visible)spinStand(player,0)
    else stand(player,airborne ? root.position.y : 0)
  }
  fishingRig.update(clock.elapsedTime,river.fishing,river.bite)
  if(!studio.active)collect(clock.elapsedTime)
  const yaw = cameraYaw + weight*angleDelta(cameraYaw,player.rotation.y+Math.PI/2)
  const distance = T.MathUtils.lerp(5.4*cameraZoom,5.4,weight)
  const pitch = T.MathUtils.lerp(T.MathUtils.clamp(cameraPitch-.12,.04,1.15),.18,weight)
  focus.copy(player.position)
  focus.y = river.boating ? .73 : 1.04
  camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(focus)
  camera.lookAt(focus)
  river.clearView(camera.position,focus,dt)
  const skyHeight = Math.max(.22,.56-Math.tan(pitch)/.91)
  document.body.style.backgroundSize = '100% '+skyHeight*100+'vh'
  sun.target.position.copy(player.position)
  sun.position.copy(player.position).add(sunOffset)
  renderer.render(scene,camera)
  studio.afterRender(skyHeight)
})
