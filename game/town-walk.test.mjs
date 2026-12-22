import test from 'node:test'
import assert from 'node:assert/strict'
import {gateZ,bend} from './gate-path.mjs'
import {toward,streetPoint,streetStep} from './town-walk.mjs'

const position=(offset,z)=>({x:bend(z)+offset,z})
function follow(start,goal,dt){
  let p=start
  for(let i=0;i<4000;i++){
    const step=toward(p,goal,dt*2.65)
    assert.ok(Math.hypot(step.x,step.z)<=dt*2.65+1e-8)
    p=streetStep(p,step.x,step.z)
    assert.ok(Math.abs(p.x-bend(p.z))<=3.340001)
    if(p.crossed || step.arrived)return p
  }
  assert.fail('行走超时')
}
test('点击弯道、近处、原地和身后都能准确停下',()=>{
  for(const dt of [.08,1/30,1/120]){
    const start=position(-2.95,3.5)
    for(const end of [start,position(-2.92,3.48),position(3.32,-27),position(-3.15,10),position(0,-30.7)]){
      const p=follow(start,streetPoint(end),dt)
      assert.equal(p.crossed,false)
      assert.ok(Math.hypot(p.x-end.x,p.z-end.z)<1e-7)
    }
  }
})
test('街外、柱脚和门后都不能设为普通落点',()=>{
  for(const p of [position(-4,1),position(4,1),position(0,15),position(0,-32),position(3,-30.7),position(-3,-30)]){
    assert.equal(streetPoint(p),null)
  }
})
test('从街边或门柱旁点击门内能穿过门洞，也能点回衣铺',()=>{
  for(const side of [-1,1])for(const z of [13,3.5,-28,-29.43]){
    const start=position(side*3.3,z)
    assert.equal(follow(start,{x:0,z:gateZ-.65},.08).crossed,true)
    const shop=follow(start,{x:-3.22,z:0},.08)
    assert.ok(Math.hypot(shop.x+3.22,shop.z)<1e-7)
  }
})
