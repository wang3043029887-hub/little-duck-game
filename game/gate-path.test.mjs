import test from 'node:test'
import assert from 'node:assert/strict'
import {bend,gateX,gateZ,gateStep,localGate,yaw} from './gate-path.mjs'

function point(side,depth){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return {x:gateX+c*side+s*depth,z:gateZ-s*side+c*depth}
}
const move=(start,end)=>gateStep(start,end.x,end.z)

test('跨过门洞才传送，返回落点、停步和折返不触发',()=>{
  const back={x:bend(-28),z:-28}
  assert.ok(localGate(back.x,back.z).depth>2.8)
  assert.equal(move(back,back).crossed,false)
  const near=move(back,point(0,.1))
  assert.equal(near.crossed,false)
  assert.equal(move(near,back).crossed,false)
  const beyond=move(near,point(0,-.2))
  assert.equal(beyond.crossed,true)
  assert.equal(move(beyond,point(0,-.3)).crossed,false)
  assert.equal(move(beyond,near).crossed,false)
})

test('左右柱脚挡住直行，沿柱子向内侧移动后可以进入',()=>{
  for(const sign of [-1,1]){
    let p=point(2.5*sign,1.6)
    for(let i=0;i<4;i++){
      p=move(p,point(2.5*sign,1.2))
      assert.equal(p.crossed,false)
      assert.ok(localGate(p.x,p.z).depth>1.4)
    }
    p=move(p,point(1.65*sign,1.15))
    assert.ok(localGate(p.x,p.z).depth<1.2)
    const inside=move(p,point(2*sign,.23))
    assert.ok(Math.abs(localGate(inside.x,inside.z).side)<1.8)
    assert.equal(move(inside,point(sign*1.6,-.1)).crossed,true)
  }
})

test('沿弯路前进时，快走和慢走都只会穿过一次门槛',()=>{
  for(const speed of [2.65,4.6])for(const dt of [1/120,1/30,.08]){
    let p=point(0,3),entries=0
    for(let t=0;t<1.6;t+=dt){
      const z=p.z-speed*dt
      p=gateStep(p,bend(z),z)
      if(p.crossed)entries++
    }
    assert.equal(entries,1)
  }
})
