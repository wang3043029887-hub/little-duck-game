import test from 'node:test'
import assert from 'node:assert/strict'
import {cameraMovement,travelHeading,facingAngle,angleDelta} from './movement.mjs'
import {createControls} from './controls.mjs'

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

test('原地环视不移动，持续按 W 环视一周不偏航，松开再走才重新取向',()=>{
  const c=createControls({sensitivity:1})
  c.look(-Math.PI/2,0)
  assert.equal(travelHeading(c.sample(),null,null),null)
  c.press('KeyW')
  let held=null
  for(let i=0;i<=72;i++){
    const input=c.sample()
    held=travelHeading(input,held,null)
    const move=cameraMovement(input,held)
    assert.ok(Math.hypot(move.x-1,move.z)<1e-10)
    assert.ok(Math.abs(facingAngle(move))<1e-10)
    c.look(Math.PI/36,0)
  }
  c.release('KeyW')
  held=travelHeading(c.sample(),held,null)
  c.look(Math.PI/2-Math.PI/36,0)
  c.press('KeyW')
  const input=c.sample()
  const move=cameraMovement(input,travelHeading(input,held,null))
  assert.ok(Math.hypot(move.x,move.z+1)<1e-10)
})

test('R 后起步、停下再走和双击快走时都朝镜头走',()=>{
  for(const angle of [0,Math.PI/2,-Math.PI,10.53]){
    const c=createControls()
    c.front(angle+Math.PI)
    let held=null
    for(const t of [0,170,750]){
      c.press('ArrowUp',t)
      const input=c.sample(t)
      held=travelHeading(input,held,angle)
      const face=facingAngle(cameraMovement(input,held))
      assert.ok(Math.abs(angleDelta(face+Math.PI/2,input.yaw))<1e-10)
      assert.equal(input.gait,t===170?'FastWalk':'Walk')
      c.release('ArrowUp',t+80)
      held=travelHeading(c.sample(t+80),held,angle)
      assert.equal(held,null)
    }
  }
})

test('走动中切换 R、组合方向键时不重设起步方向',()=>{
  const c=createControls({sensitivity:1})
  c.press('KeyW')
  const held=travelHeading(c.sample(),null,null)
  c.look(2.6,0)
  c.front(Math.PI)
  c.press('KeyA')
  assert.equal(travelHeading(c.sample(),held,0),0)
  c.release('KeyA')
  c.front(0)
  assert.equal(travelHeading(c.sample(),held,null),0)
})
