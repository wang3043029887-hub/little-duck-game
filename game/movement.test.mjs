import test from 'node:test'
import assert from 'node:assert/strict'
import {cameraMovement,facingAngle,angleDelta} from './movement.mjs'
import {createControls,dragAngles} from './controls.mjs'

test('W 和上箭头起步时取当前镜头方向，沿河看时沿 X 轴前进',()=>{
  for(const key of ['KeyW','ArrowUp']){
    const c=createControls()
    c.press(key)
    for(const [yaw,x,z] of [[0,0,-1],[-Math.PI/2,1,0],[Math.PI,0,1],[Math.PI/2,-1,0]]){
      const move=cameraMovement(c.sample(),yaw)
      assert.ok(Math.hypot(move.x-x,move.z-z)<1e-9)
    }
  }
})
test('侧移、后退、斜向快走的屏幕方向和速度保持一致',()=>{
  for(const key of ['KeyA','KeyS','KeyD','ArrowLeft','ArrowDown','ArrowRight']){
    const c=createControls()
    c.press(key,0)
    c.release(key,90)
    c.press(key,140)
    for(const diagonal of [false,true]){
      if(diagonal)c.press(key==='KeyS'||key==='ArrowDown'?'KeyD':'KeyW',200)
      const input=c.sample()
      assert.equal(input.gait,'FastWalk')
      for(const yaw of [-1.4,0,0.25,9.4]){
        const {x,z}=cameraMovement(input,yaw)
        assert.ok(Math.abs(Math.hypot(x,z)-1)<1e-9)
        assert.ok(Math.abs(x*Math.cos(yaw)-z*Math.sin(yaw)-input.x)<1e-9)
        assert.ok(Math.abs(x*Math.sin(yaw)+z*Math.cos(yaw)-input.z)<1e-9)
      }
    }
  }
})

test('方向键与 WASD 按住不放转一周，每一帧都按新画面方向走',()=>{
  for(const [key,x,z] of [
    ['KeyW',0,-1],['ArrowUp',0,-1],['KeyS',0,1],['ArrowDown',0,1],
    ['KeyA',-1,0],['ArrowLeft',-1,0],['KeyD',1,0],['ArrowRight',1,0]
  ]){
    const c=createControls()
    c.press(key)
    const delta=dragAngles(400,16,1200,800)
    let nextX=x,nextZ=z
    for(let i=0;i<=4;i++){
      const input=c.sample()
      const move=cameraMovement(input,input.yaw)
      assert.ok(Math.hypot(move.x-nextX,move.z-nextZ)<1e-10)
      c.orbit(delta.yaw,delta.pitch)
      const oldX=nextX
      nextX=-nextZ
      nextZ=oldX
    }
    c.release(key)
    const idle=c.sample()
    const still=cameraMovement(idle,idle.yaw)
    assert.equal(Math.hypot(still.x,still.z),0)
  }
})

test('正面镜头和斜走不锁住旧朝向，角色沿画面上方而行',()=>{
  const c=createControls()
  c.press('KeyW')
  c.front(Math.PI)
  const input=c.sample()
  const up=cameraMovement(input,input.yaw)
  assert.ok(Math.hypot(up.x,up.z-1)<1e-10)
  assert.ok(Math.abs(angleDelta(facingAngle(up),-Math.PI/2))<1e-10)
  c.press('KeyA')
  const diagonal=cameraMovement(c.sample(),input.yaw)
  assert.ok(Math.hypot(diagonal.x-Math.SQRT1_2,diagonal.z-Math.SQRT1_2)<1e-10)
  c.orbit(Math.PI/2,0)
  const next=cameraMovement(c.sample(),c.sample().yaw)
  assert.ok(Math.hypot(next.x-Math.SQRT1_2,next.z+Math.SQRT1_2)<1e-10)
})
