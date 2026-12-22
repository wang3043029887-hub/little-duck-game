import test from 'node:test'
import assert from 'node:assert/strict'
import {createControls,pointerDrag,bindViewDrag,dragAngles,wheelPixels} from './controls.mjs'

const point=(clientX,clientY,pointerType='mouse')=>({clientX,clientY,pointerType})
test('微动保留点击，竖向拖动、拖出又拖回都不触发点击',()=>{
  const drag=pointerDrag(point(0,0))
  assert.equal(drag.move(point(2,1)),null)
  assert.equal(drag.dragging,false)
  assert.deepEqual(drag.move(point(0,10)),{dx:0,dy:10,first:true})
  assert.equal(drag.dragging,true)
  assert.deepEqual(drag.move(point(21,0)),{dx:21,dy:-10,first:false})
  assert.equal(drag.move(point(0,0)).dx,-21)
  assert.equal(drag.dragging,true)
  const touch=pointerDrag(point(0,0,'touch'))
  assert.equal(touch.move(point(7,0)),null)
  assert.equal(touch.dragging,false)
})

test('左右键只在按住时转向；单击、悬停、中断与失去捕获不会粘住镜头',()=>{
  const canvas=new EventTarget()
  const ids=new Set(),classes=new Set()
  canvas.classList={add:c=>classes.add(c),remove:c=>classes.delete(c)}
  canvas.setPointerCapture=id=>ids.add(id)
  canvas.hasPointerCapture=id=>ids.has(id)
  canvas.releasePointerCapture=id=>ids.delete(id)
  let enabled=true,taps=0,travel=0
  const drag=bindViewDrag(canvas,{enabled:()=>enabled,tap:()=>taps++,turn:({dx})=>travel+=dx})
  const emit=(type,x,buttons=0,button=0,pointerId=1)=>canvas.dispatchEvent(
    Object.assign(new Event(type),point(x,100),{button,buttons,isPrimary:true,pointerId}))
  emit('pointermove',100)
  emit('pointerdown',100,1)
  emit('pointerup',103)
  emit('pointermove',280)
  emit('pointerdown',280,2,2)
  emit('pointerup',280,0,2)
  assert.deepEqual([travel,taps],[0,1])
  emit('pointerdown',100,2,2)
  emit('pointermove',165,2)
  assert.ok(classes.has('dragging'))
  emit('pointerup',200,0,2)
  emit('pointermove',700)
  assert.deepEqual([travel,taps],[100,1])
  for(const lost of ['pointercancel','lostpointercapture','pointermove']){
    emit('pointerdown',100,1)
    emit('pointermove',990,1,0,2)
    emit(lost,400)
    emit('pointerup',105)
    assert.equal(drag.active,false)
  }
  emit('pointerdown',100,1)
  enabled=false
  emit('pointerup',101)
  enabled=true
  emit('pointerdown',100,1)
  emit('pointerup',160)
  assert.deepEqual([travel,taps,ids.size,classes.size],[160,1,0,0])
})

test('右拖看右、下拖俯视，横竖屏有灵敏度上限，滚轮兼容按行滚动',()=>{
  for(const [width,height] of [[390,844],[844,390],[1366,768],[2560,1440]]){
    const {yaw,pitch}=dragAngles(100,100,width,height)
    assert.ok(yaw<0 && yaw>-.75 && pitch>0 && pitch<.29)
  }
  assert.equal(wheelPixels({deltaMode:1,deltaY:3},768),48)
  assert.equal(wheelPixels({deltaMode:2,deltaY:-1},768),-240)
})

test('拍照可在整圈里停在任意方向，从低角度转到近乎垂直，退出恢复走路限制',()=>{
  const view=createControls({sensitivity:.005})
  view.look(2*Math.PI/.005,-1600,true)
  const top=view.sample()
  assert.ok(Math.abs(top.yaw-2*Math.PI)<1e-6)
  assert.ok(top.pitch-.164>Math.PI*.495&&top.pitch-.164<Math.PI/2)
  view.look(37,0,true)
  assert.equal(view.sample().pitch,top.pitch)
  view.look(0,1000,true)
  assert.ok(view.sample().pitch-.164<0)
  view.look(0,0)
  assert.equal(view.sample().pitch,.16)
  view.look(0,-3000)
  assert.equal(view.sample().pitch,1.27)
})

test('长按不会加速，300ms 双击保持快走，松开后恢复',()=>{
  const c = createControls()
  c.press('KeyW',0)
  c.press('KeyW',120)
  assert.equal(c.sample().gait,'Walk')
  c.release('KeyW')
  c.press('KeyW',300)
  assert.equal(c.sample().gait,'FastWalk')
  c.release('KeyW')
  assert.equal(c.sample().gait,'idle')
  c.press('KeyW',340)
  assert.equal(c.sample().gait,'Walk')
  c.release('KeyW')
  c.press('KeyW',641)
  assert.equal(c.sample().gait,'Walk')
})

test('方向键和 WASD 可混用，斜走不加速，转动镜头不改变按键输入',()=>{
  const c = createControls()
  c.press('ArrowUp')
  c.press('KeyD')
  const a = c.sample()
  assert.ok(Math.abs(Math.hypot(a.x,a.z)-1)<1e-9)
  c.look(3000,-800)
  c.scale(0.8)
  const b = c.sample()
  assert.ok(b.yaw>2*Math.PI && b.pitch>a.pitch && b.zoom<a.zoom)
  assert.deepEqual([a.x,a.z],[b.x,b.z])
  c.press('KeyS')
  c.press('ArrowLeft')
  assert.equal(c.sample().gait,'idle')
})

test('跳跃只触发一次，失焦清除按键和未消费的跳跃',()=>{
  const c = createControls()
  c.press('Space')
  assert.equal(c.sample().jump,true)
  c.press('Space')
  assert.equal(c.sample().jump,false)
  c.release('Space')
  c.press('Space')
  c.press('KeyW',0)
  c.reset()
  assert.equal(c.sample().jump,false)
  assert.equal(c.sample().gait,'idle')
  c.press('KeyW',100)
  assert.equal(c.sample().gait,'Walk')
})

test('四向和两套键位都在第二次按住时快走',()=>{
  for(const key of ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']){
    const c = createControls()
    c.press(key,0)
    assert.equal(c.sample().gait,'Walk')
    c.release(key)
    c.press(key,120)
    assert.equal(c.sample().gait,'FastWalk')
    c.release(key)
    assert.equal(c.sample().gait,'idle')
  }
})

test('空格与快走的双击窗口同为 300 毫秒，不能在空中重新配对',()=>{
  for(const gap of [120,300,301,480]){
    const c=createControls()
    c.press('Space',0)
    assert.equal(c.sample(10).jump,true)
    c.release('Space',70)
    c.press('Space',gap)
    c.release('Space',gap+25)
    c.press('Space',gap+80)
    assert.equal(c.sample(gap+90).jumpMode,gap<=300?'double':null)
  }
})

test('同一帧双击有效，按住第二下仍是二连跳',()=>{
  const c=createControls()
  c.press('Space',0)
  c.release('Space',30)
  c.press('Space',60)
  const input=c.sample(65)
  assert.equal(input.jump,true)
  assert.equal(input.jumpMode,'double')
  assert.equal(c.sample(480).jumpMode,'double')
  assert.equal(c.sample(500).jump,false)
})

test('单次长按只跳远一次，落地后必须先松开才能再跳',()=>{
  const c=createControls()
  c.press('Space',0)
  assert.equal(c.sample(299).jumpMode,null)
  assert.equal(c.sample(300).jumpMode,'long')
  c.finishJump()
  c.press('Space',1300)
  assert.equal(c.sample(1400).jump,false)
  c.release('Space',1410)
  c.press('Space',1500)
  c.release('Space',1810)
  assert.equal(c.sample(1820).jumpMode,'long')
  c.reset()
  assert.equal(c.sample(2000).jumpMode,null)
})

test('R 切到正面后仍可自由调节俯仰和缩放，方向键输入不变',()=>{
  const c=createControls()
  c.press('KeyW')
  c.front(Math.PI,.4)
  const portrait=c.sample()
  assert.equal(portrait.pitch,.4)
  assert.equal(portrait.z,-1)
  c.look(30,30)
  c.scale(.75)
  const moved=c.sample()
  assert.ok(moved.yaw>portrait.yaw && moved.pitch<portrait.pitch)
  assert.equal(moved.zoom,.75)
  assert.equal(moved.z,-1)
})
