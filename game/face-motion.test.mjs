import test from 'node:test'
import assert from 'node:assert/strict'
import {createFaceMotion} from './face-motion.mjs'
import {pendulum} from './wild-play.mjs'

const clock=()=>createFaceMotion(()=>.5)
const sample=p=>({swing:{angle:p.angle,speed:p.speed,active:true}})
const neutral={blink:0,joy:0,smile:0,laugh:0,gleam:0,focus:0}

test('待机时轻轻微笑，短眨眼能完全闭合与睁开，暂停不会继续计时',()=>{
  for(const fps of [13,30,60,120]){
    const face=clock()
    let closed=0,started=false
    for(let i=0;i<fps*4;i++){
      const p=face.update(1/fps)
      assert.ok(p.smile>0&&p.smile<.12)
      assert.equal(p.joy,0)
      if(p.blink===1){
        started=true
        closed++
        assert.deepEqual(face.update(0),{...p,blink:1})
      }
    }
    assert.ok(started&&closed/fps<.16)
    assert.equal(face.pose.blink,0)
  }
})

test('秋千轻荡的前向顶点有笑眼，回落、向后和停稳都会睁眼',()=>{
  for(const fps of [13,30,60,120]){
    const swing=pendulum(),face=clock()
    swing.pump()
    let crest=0,returned=false
    for(let i=0;i<fps*4;i++){
      swing.tick(1/fps)
      const p=face.update(1/fps,sample(swing))
      if(p.joy===1){
        assert.ok(swing.angle<-.1&&p.laugh>.3&&p.laugh<.5)
        assert.equal(p.blink,0)
        crest++
      }
      if(swing.angle>0){
        assert.equal(p.joy,0)
        returned=true
      }
    }
    assert.ok(crest/fps>.18&&returned)
    swing.reset()
    assert.equal(face.update(.04,sample(swing)).joy,0)
  }
})

test('在第一个可蹬时刻按下时，已有的笑眼不会突然睁开',()=>{
  const swing=pendulum(),face=clock()
  swing.pump()
  for(let i=0;i<100&&!swing.ready;i++){
    swing.tick(1/60)
    face.update(1/60,sample(swing))
  }
  const before=face.pose.joy
  assert.ok(before>.8)
  assert.ok(swing.pump())
  face.celebrate()
  for(let i=0;i<12;i++){
    swing.tick(1/60)
    assert.ok(face.update(1/60,sample(swing)).joy>=before)
  }
})

test('蹬准有大笑，连续三次更久，重置和再次上座不会继承上一轮',()=>{
  for(const streak of [1,2,3,8]){
    const face=clock()
    face.celebrate(streak)
    const p=face.update(.18)
    assert.equal(p.joy,1)
    assert.ok(p.laugh>.8)
    assert.equal(p.blink,0)
    assert.equal(face.update(.33).joy===1,streak>=3)
    assert.equal(face.update(.68).joy,0)
    assert.equal(face.pose.laugh,0)
    assert.equal(face.pose.gleam,0)
    face.celebrate(3)
    face.update(.21)
    face.reset()
    assert.deepEqual(face.pose,neutral)
    assert.equal(face.update(.05).joy,0)
  }
})

test('拍照避开随机眨眼，主动笑眼、长跳、二段跳、鱼咬钩各自响应',()=>{
  const face=clock()
  for(let i=0;i<420;i++)assert.equal(face.update(.04,{photo:true}).blink,0)
  assert.equal(face.update(.02,{photo:true,swing:{active:true,angle:-.6,speed:0}}).joy,1)
  assert.equal(face.update(.02,{mode:'long',clip:.48}).focus,1)
  assert.equal(face.update(.02,{mode:'double',clip:.47}).gleam,1)
  assert.equal(face.update(.02,{mode:'double',second:true,clip:.51}).joy,1)
  assert.equal(face.update(.02,{mode:'double',second:true,clip:.84}).joy,0)
  assert.ok(face.update(.02,{bite:true}).focus>.5)
  assert.equal(face.update(.02).focus,0)
  assert.equal(face.update(.02,{blink:1}).blink,1)
  assert.equal(face.update(.02).blink,0)
})

test('持续蹬腿和不规则帧间隔下，表情有界，不会改变摆动轨迹',()=>{
  const face=clock(),swing=pendulum(),reference=pendulum()
  for(let i=0;i<3000;i++){
    const dt=[.008,.016,.025,.049,.08][i%5]
    if(swing.ready){
      assert.ok(reference.pump())
      assert.ok(swing.pump())
      face.celebrate(4)
    }
    swing.tick(dt)
    reference.tick(dt)
    const p=face.update(dt,sample(swing))
    for(const weight of Object.values(p))assert.ok(weight>=0&&weight<=1)
    assert.equal(swing.angle,reference.angle)
    assert.equal(swing.speed,reference.speed)
  }
})
