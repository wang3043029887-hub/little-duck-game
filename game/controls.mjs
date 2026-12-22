// World coordinates: forward = -Z. Camera angles are in radians.
const keys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'])
const clamp = (x, min, max) => Math.min(max, Math.max(min, x))

export function createControls({doubleTapMs = 300, sensitivity = 0.003} = {}) {
  const held = new Set()
  const fastKeys = new Set()
  let lastKey, lastTime, space
  // Keep the first press as the only reference until the jump ends.
  // Late taps must not form a new pair while the duck is still airborne.
  function finishJump() {
    space = null
  }
  function checkHold(time) {
    if(space && !space.released && !space.mode && time-space.start >= doubleTapMs){
      space.mode = 'long'
    }
  }
  let yaw = 0, pitch = 0.3, zoom = 1

  function reset() {
    held.clear()
    fastKeys.clear()
    lastKey = null
    finishJump()
  }

  function press(code, time = performance.now()) {
    if (!keys.has(code) || held.has(code)) return
    held.add(code)
    if (code === 'Space') {
      if(!space){
        space = {start:time, fresh:true, released:false, mode:null}
      } else if(!space.mode && time-space.start<=doubleTapMs){
        space.mode = 'double'
      }
      return
    }
    if (lastKey === code && time - lastTime <= doubleTapMs) {
      fastKeys.add(code)
      lastKey = null
    } else {
      lastKey = code
      lastTime = time
    }
  }

  function release(code, time = performance.now()) {
    if(code==='Space' && space){
      checkHold(time)
      space.released = true
    }
    held.delete(code)
    fastKeys.delete(code)
  }

  const quick = (a,b) => fastKeys.has(a) || fastKeys.has(b)
  const down = (a,b) => Number(held.has(a) || held.has(b))
  // Read once per simulation tick. The game decides whether a jump is allowed.
  function sample(time = performance.now()) {
    checkHold(time)
    const x = down('KeyD','ArrowRight') - down('KeyA','ArrowLeft')
    const z = down('KeyS','ArrowDown') - down('KeyW','ArrowUp')
    const length = Math.hypot(x,z) || 1
    const fast = (x && (quick('KeyA','ArrowLeft') || quick('KeyD','ArrowRight'))) ||
                 (z && (quick('KeyW','ArrowUp') || quick('KeyS','ArrowDown')))
    const gait = !x && !z ? 'idle' : fast ? 'FastWalk' : 'Walk'
    const state = {
      x:x/length, z:z/length, gait, yaw, pitch, zoom,
      jump:!!space?.fresh, jumpMode:space?.mode ?? null
    }
    if(space) space.fresh = false
    return state
  }

  function orbit(horizontal,vertical,photo=false) {
    yaw += horizontal
    // In photo mode the spring arm subtracts .164 rad. Leave a small margin
    // from vertical so lookAt keeps a stable up direction directly overhead.
    pitch = photo?clamp(pitch+vertical,-.18,Math.PI/2+.164-.003):clamp(pitch+vertical,.16,1.27)
    return {yaw,pitch}
  }
  function look(dx,dy,photo=false) {
    return orbit(dx*sensitivity,-dy*sensitivity,photo)
  }
  function scale(factor) {
    zoom = clamp(zoom * factor, 0.4, 2.5) // multiplier for camera distance
  }
  function aim(angle,elevation=pitch) {
    yaw += Math.atan2(Math.sin(angle-yaw), Math.cos(angle-yaw))
    pitch = elevation
  }
  function front(angle, elevation = .3, distance = 1) {
    aim(angle,elevation)
    zoom = distance
  }
  return {press, release, sample, finishJump, reset, look, orbit, scale, aim, front}
}

// Keep local camera preferences separate from character and shared farm saves.
const speedKey='heya.turnSpeed'
export let turnSpeed=1
if(typeof window!=='undefined'){
  try{
    const value=Number(window.localStorage.getItem(speedKey))
    if(value>=50 && value<=150 && value%10===0)turnSpeed=value/100
  }catch{}
}

export function mountTurnSpeed(label) {
  label.innerHTML='<span>转速</span><input type="range" min="50" max="150" step="10" aria-label="镜头转速"><span aria-hidden="true"></span>'
  const slider=label.querySelector('input')
  slider.value=Math.round(turnSpeed*100)
  function display(){
    const text=slider.value+'%'
    slider.setAttribute('aria-valuetext',text)
    slider.nextElementSibling.textContent=text
  }
  display()
  slider.oninput=()=>{
    turnSpeed=slider.valueAsNumber/100
    display()
  }
  slider.onchange=()=>{
    try{window.localStorage.setItem(speedKey,slider.value)}catch{}
  }
}

// By default a third of the view turns 90 degrees. Limit sensitivity on narrow phones
// and wide monitors. Positive screen Y looks down towards the ground.
export function dragAngles(dx,dy,width,height) {
  return {yaw:-dx*turnSpeed*1.5*Math.PI/clamp(width,640,1800),pitch:dy*turnSpeed*1.35/clamp(height,480,1080)}
}

export function wheelPixels(event,height) {
  const unit=event.deltaMode===1?16:event.deltaMode===2?height:1
  return clamp(event.deltaY*unit,-240,240)
}

// A tap may wobble a few pixels. Once it becomes a drag it cannot click,
// even if the pointer returns to the starting point before release.
export function pointerDrag(e) {
  const {clientX:x,clientY:y,button=0,pointerId:id}=e
  const radius=e.pointerType==='touch'?10:5
  const mask=button===2?2:button===1?4:1
  return {
    id,button,x,y,dragging:false,
    held(event){return !!(event.buttons&mask)},
    move(event){
      const px=event.clientX,py=event.clientY
      const first=!this.dragging
      if(first && Math.hypot(px-x,py-y)<=radius)return null
      const delta={dx:px-this.x,dy:py-this.y,first}
      this.x=px
      this.y=py
      this.dragging=true
      return delta
    }
  }
}

// Only a held button can turn the view. Lost focus, capture and button
// chords must never leave it following the cursor or synthesize a tap.
export function bindViewDrag(canvas,{enabled,turn,tap,end}) {
  let drag=null
  function cancel() {
    if(!drag)return
    const {id}=drag
    drag=null
    canvas.classList.remove('dragging')
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
    end?.()
  }
  function move(e){
    if(drag?.id!==e.pointerId)return
    if(!enabled() || (e.type==='pointermove' && !drag.held(e)))return cancel()
    const delta=drag.move(e)
    if(!delta)return
    if(delta.first)canvas.classList.add('dragging')
    if(delta.dx || delta.dy)turn(delta,e,drag.button)
  }
  canvas.addEventListener('contextmenu',e=>{if(enabled())e.preventDefault()})
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || (e.button!==0 && e.button!==2) || drag || !enabled())return
    drag=pointerDrag(e)
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return
    move(e)
    const clicked=drag?.button===0 && !drag.dragging && e.button===0
    cancel()
    if(clicked)tap?.(e)
  })
  const lost=e=>{if(e.pointerId===drag?.id)cancel()}
  canvas.addEventListener('pointercancel',lost)
  canvas.addEventListener('lostpointercapture',lost)
  return {cancel,get active(){return !!drag}}
}
