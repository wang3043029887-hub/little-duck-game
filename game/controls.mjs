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

  function look(dx,dy) {
    yaw += dx * sensitivity
    pitch = clamp(pitch - dy * sensitivity, .16, 1.27)
  }
  function scale(factor) {
    zoom = clamp(zoom * factor, 0.4, 2.5) // multiplier for camera distance
  }
  function aim(angle) {
    yaw += Math.atan2(Math.sin(angle-yaw), Math.cos(angle-yaw))
  }
  function front(angle, elevation = .3, distance = 1) {
    aim(angle)
    pitch = elevation
    zoom = distance
  }
  return {press, release, sample, finishJump, reset, look, scale, aim, front}
}

// Mount only during gameplay. The browser handles Escape.
export function bindControls(canvas, controls = createControls(), onError = console.warn) {
  const scope = new AbortController()
  const listen = (target,type,fn) => target.addEventListener(type,fn,{signal:scope.signal,passive:false})
  const locked = () => document.pointerLockElement === canvas
  listen(canvas,'click',async () => {
    if (locked()) return
    try { await canvas.requestPointerLock() } catch (error) { onError(error) }
  })
  listen(document,'pointerlockchange',controls.reset)
  listen(window,'blur',controls.reset)
  listen(document,'visibilitychange',controls.reset)
  listen(window,'keydown',e => {
    if (!locked() || !keys.has(e.code) || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    if (!e.repeat) controls.press(e.code,e.timeStamp)
  })
  listen(window,'keyup',e => controls.release(e.code,e.timeStamp))
  listen(document,'mousemove',e => {
    if (locked()) controls.look(e.movementX,e.movementY)
  })
  listen(canvas,'wheel',e => {
    if (!locked()) return
    e.preventDefault()
    const unit = [1,16,window.innerHeight][e.deltaMode] ?? 1
    controls.scale(Math.exp(e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.001)))
  })
  // Safari pinch gestures
  let previous = 1
  listen(canvas,'gesturestart',e => {
    if (!locked()) return
    e.preventDefault()
    previous = 1
  })
  listen(canvas,'gesturechange',e => {
    if (!locked() || !(e.scale > 0)) return
    e.preventDefault()
    controls.scale(previous/e.scale)
    previous = e.scale
  })
  return {sample:controls.sample, finishJump:controls.finishJump, dispose() {
    scope.abort()
    controls.reset()
    if (locked()) document.exitPointerLock()
  }}
}
