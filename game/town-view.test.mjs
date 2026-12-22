import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3,MathUtils} from './vendor/three.module.min.js'
import {bend,gateZ} from './gate-path.mjs'
import {createTownView,frameTown,wheelDistance} from './town-view.mjs'
import {cameraMovement} from './movement.mjs'

const street=side=>({x:bend(-10.45)+side,z:-10.45})
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`)

test('向右拖就看右侧，拖动结束后无惯性，滚轮仍然平滑缩放',()=>{
  const p=street(0)
  for(const fps of [30,60,90,120,144]){
    const view=createTownView()
    view.drag(p,.18)
    close(view.orbit,-1.08)
    view.wheel({deltaY:100,deltaMode:0},800)
    const endZoom=scroll(100)
    for(let i=0;i<fps;i++){
      const previous=view.zoom
      view.update(p,1/fps)
      close(view.orbit,-1.08)
      assert.ok(previous<=view.zoom && view.zoom<=endZoom)
      if(!i)assert.ok(view.zoom<endZoom)
    }
    close(view.zoom,endZoom)
    assert.equal(view.zooming,false)
  }
})

test('街边拉到尽头后，反向轻拖立即生效，过量位移不会积累',()=>{
  for(const edge of [-3.34,-2.58,2.58,3.34]){
    const p=street(edge)
    const view=createTownView()
    const sign=Math.sign(edge)
    view.drag(p,-sign)
    for(let i=0;i<60;i++)view.update(p,1/60)
    const limit=view.orbit
    close(limit+edge*.66,sign*2.3)
    view.drag(p,sign*8/1352)
    view.update(p,1/60)
    assert.ok((view.orbit-limit)*sign<0)
    for(let i=0;i<60;i++)view.update(p,1/60)
    close(view.orbit,limit-sign*8/1352*6)
  }
})

test('拖动分批输入保留总位移，R 平滑回正，再拖立即接管',()=>{
  const p=street(0)
  const view=createTownView()
  for(let i=0;i<8;i++)view.drag(p,.02)
  view.update(p,.04)
  close(view.orbit,-.96)
  const stopped=view.orbit
  view.update(p,.04)
  close(view.orbit,stopped)
  view.wheel({deltaMode:0,deltaY:-160},720)
  view.update(p,.04)
  const zoom=view.zoom
  view.reset()
  view.update(p,.04)
  assert.ok(stopped<view.orbit && view.orbit<0)
  assert.ok(zoom<view.zoom && view.zoom<1)
  const partial=view.orbit
  view.drag(p,-.01)
  view.update(p,.3)
  close(view.orbit,partial+.06)
  view.reset()
  for(let i=0;i<60;i++)view.update(p,1/60)
  close(view.orbit,0)
  close(view.zoom,1)
})

test('快速连续的等距往返拖动在任意松手间隔后都回到起点',()=>{
  for(const gap of [0,.016,.05,.2,.55])for(const side of [-1,1]){
    const view=createTownView()
    const p=street(side*2.58)
    // Start towards the open street. Beyond the wall travel is discarded.
    for(const direction of [side,-side]){
      for(let i=0;i<8;i++){
        view.drag(p,direction*26/1352)
        view.update(p,1/60)
      }
      view.update(p,gap)
    }
    for(let i=0;i<60;i++)view.update(p,1/60)
    close(view.orbit,0)
  }
})

function scroll(deltaY,deltaMode=0,count=1){
  let value=1
  while(count--)value=wheelDistance(value,{deltaY,deltaMode},800)
  return value
}

test('滚轮向上拉近，向下拉远，触控板和按行滚动都有限位',()=>{
  assert.equal(scroll(0),1)
  assert.ok(scroll(-1)<1 && scroll(1)>1)
  assert.equal(scroll(-48),scroll(-3,1))
  assert.equal(scroll(-1,2),scroll(-240))
  assert.equal(scroll(-100,0,80),.46)
  assert.equal(scroll(100,0,80),1.38)
})

test('重置后保持原来的街景和拱门构图',()=>{
  const camera=new PerspectiveCamera()
  for(const [z,approach] of [[-10.45,0],[-28,1]]){
    const p=new Vector3(bend(z)-2.58,0,z)
    frameTown(camera,p,0,approach,1)
    const distance=5.15+2.86*approach
    const original=new Vector3(bend(z+distance)-2.58*.66,1.52+.29*approach,z+distance)
    assert.ok(camera.position.distanceTo(original)<1e-8)
    const target=new Vector3(approach?bend(z):p.x*.82+bend(z)*.18-.65,.97+approach*1.39,z)
    target.project(camera)
    assert.ok(Math.hypot(target.x,target.y)<1e-8)
  }
})

test('弯道、拱门前和拉近后，按上沿真实视线走，按右沿画面右方走',()=>{
  const camera=new PerspectiveCamera(46,16/9,.05,190)
  for(const z of [-30,-21,-10.45,4])for(const side of [-2.58,0,2.58]){
    const p=new Vector3(bend(z)+side,.1,z)
    for(const zoom of [.46,1,1.38])for(const orbit of [-1.4,0,1.4]){
      const yaw=frameTown(camera,p,orbit,1-MathUtils.smoothstep(z-gateZ,3,16),zoom)
      const ahead=camera.getWorldDirection(new Vector3()).setY(0).normalize()
      const right=new Vector3(1,0,0).applyQuaternion(camera.quaternion)
      const w=cameraMovement({x:0,z:-1},yaw),d=cameraMovement({x:1,z:0},yaw)
      close(w.x,ahead.x);close(w.z,ahead.z)
      close(d.x,right.x);close(d.z,right.z)
    }
  }
})

test('缩放和环视时，小鸭的脚和跳起的顶羽都留在画面中',()=>{
  const camera=new PerspectiveCamera(46,16/9,.05,190)
  for(const zoom of [.46,.65,.85,1,1.38])for(const orbit of [-1.4,0,1.4]){
    for(let z=gateZ;z<=13;z++)for(const side of [-3.34,0,3.34]){
      const p=new Vector3(bend(z)+side,side ? .095 : 0,z)
      frameTown(camera,p,orbit,1-MathUtils.smoothstep(z-gateZ,3,16),zoom)
      for(const y of [0,1.31]){
        const projected=p.clone().add(new Vector3(0,y,0)).project(camera)
        assert.ok(Math.abs(projected.x)<.75 && Math.abs(projected.y)<.85)
      }
    }
  }
})
