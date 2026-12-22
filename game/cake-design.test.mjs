import test from 'node:test'
import assert from 'node:assert/strict'
import {freshCake,surfaceHeight,creams,tips,canPipe,movable,wreath,pipingStroke,cakeHistory,completeCake} from './cake-design.mjs'
import {validGift,readLife,finishGift,deliver} from './town-life.mjs'
import {readDraft} from './town-drafts.mjs'
import {readBook} from './outing.mjs'

test('三种蛋糕高度和四种奶油均可保存，兼容老蛋糕',()=>{
  for(const layers of [1,2,3])for(let cream=0;cream<creams.length;cream++){
    const cake={...freshCake(),layers,cream}
    assert.ok(validGift(cake))
    assert.ok(surfaceHeight(layers)>0)
  }
  assert.ok(surfaceHeight(3)>surfaceHeight(2)&&surfaceHeight(2)>surfaceHeight(1))
  const old={type:'cake',placed:[],flavor:0}
  assert.ok(validGift(old))
  assert.deepEqual(completeCake(old),freshCake())
  for(const extra of [{layers:0},{layers:4},{cream:4},{cream:-1},{piping:null},{piping:[{x:'2'}]}])assert.ok(!validGift({...old,...extra}))
})
test('星花、贝壳、玫瑰按弧长均匀挤花，速度不影响花距',()=>{
  for(let tip=0;tip<tips.length;tip++){
    const slow=pipingStroke(tip,2),fast=pipingStroke(tip,2)
    const series=Array.from({length:101},(_,i)=>slow({x:1.6*i/100-.8,z:0})).flat()
    const batch=[...fast({x:-.8,z:0}),...fast({x:.8,z:0})]
    assert.equal(series.length,batch.length)
    const cake=freshCake()
    for(const [i,p] of series.entries()){
      assert.ok(Math.abs(p.x-batch[i].x)<1e-6)
      assert.ok(canPipe(cake,p))
      cake.piping.push(p)
    }
    assert.ok(validGift(cake))
    assert.deepEqual(slow(null),[])
    assert.equal(slow({x:0,z:.6}).length,1)
  }
})
test('一整圈裱花避开已有水果，一笔一撤，下一笔会清空重做',()=>{
  const cake=freshCake(),history=cakeHistory()
  cake.placed.push({x:0,z:.85,kind:0})
  const circle=wreath(cake,2,1)
  assert.ok(circle.length>15&&circle.length<tips[2].count)
  history.keep(cake)
  cake.piping.push(...circle)
  assert.ok(validGift(cake))
  const plain=history.back(cake)
  assert.equal(plain.piping.length,0)
  assert.deepEqual(history.forward(plain),cake)
  history.back(cake)
  history.keep(plain)
  assert.equal(history.next,false)
})
test('移动时限制边界、不穿过相邻装饰，也能移动单朵奶油',()=>{
  const cake=freshCake(),target={index:0,layer:'placed'}
  cake.placed=[{x:.7,z:0,kind:1},{x:0,z:0,kind:4}]
  cake.piping=[{x:0,z:.66,kind:0,cream:1,turn:1}]
  assert.equal(movable(cake,target,{x:.06,z:0}),null)
  assert.equal(movable(cake,target,{x:.03,z:.62}),null)
  assert.equal(movable(cake,target,{x:9,z:0}).x,.86)
  assert.ok(movable(cake,{index:0,layer:'piping'},{x:-.18,z:.33}))
  assert.equal(movable(cake,target,{x:NaN,z:0}),null)
})
test('多层蛋糕跨场景、装盘、寄出、重读后保留所有位置与花色',()=>{
  const cake={...freshCake(),cream:3,layers:3,flavor:2,placed:[{kind:4,x:.25,z:.1}]}
  for(let i=0;i<3;i++)cake.piping.push(...wreath(cake,i,i))
  assert.ok(validGift(cake))
  const draft=readDraft('bakery',JSON.stringify({work:cake,mix:1,step:'cake',kind:4}),readBook(null))
  assert.deepEqual(draft.work,cake)
  const life=readLife(null)
  assert.ok(finishGift(life,cake))
  assert.ok(deliver(life,'cake',1,2))
  assert.deepEqual(readLife(JSON.stringify(life)).letters[0].gift,cake)
  for(const bad of [null,{kind:0,x:.25,z:.1,turn:0,cream:0},{kind:2,cream:3,x:1.2,z:0,turn:.6},cake.piping[0]]){
    assert.ok(!validGift({...cake,piping:[...cake.piping,bad]}))
  }
})
