import test from 'node:test'
import assert from 'node:assert/strict'
import {draftKey,readDraft} from './town-drafts.mjs'
import {readBook} from './outing.mjs'
import {cakeHistory,freshCake,wreath} from './cake-design.mjs'

const read=(obj,room='bakery',book=readBook(null))=>readDraft(room,JSON.stringify(obj),book)
const cake={step:'mix',work:{type:'cake',flavor:1,placed:[]},mix:.42,kind:0}
const flowers={step:'tie',work:{type:'flowers',stems:[0,2,1],ribbon:1}}
test('花房和蛋糕有独立的抽屉，保留混合、烘烤、裱花、扎花进度',()=>{
  assert.notEqual(draftKey('bakery'),draftKey('florist'))
  for(const stage of [cake,{...cake,mix:1,step:'bake'},{...cake,mix:1,step:'cake',kind:4}])assert.deepEqual(read(stage),stage)
  assert.deepEqual(read(flowers,'florist'),flowers)
  assert.equal(read(flowers),null)
  assert.equal(read(cake,'florist'),null)
})
test('拒绝损坏、阶段不匹配和超出蛋糕范围的数据',()=>{
  assert.equal(readDraft('bakery','broken'),null)
  for(const d of [null,{}, {...cake,step:'cake'},{...cake,mix:-1},{...cake,work:{...cake.work,placed:[{kind:2,x:1.5,z:0}]}}])assert.equal(read(d),null)
})
test('旧草稿不允许提前拿到山野的装饰',()=>{
  const saved={...cake,mix:1,step:'cake',kind:6,work:{...cake.work,placed:[{kind:5,x:-.3,z:0}]}}
  const book=readBook(null)
  assert.equal(read(saved),null)
  book.stamps.push('peach')
  assert.equal(read(saved,'bakery',book).kind,0)
  book.stamps.push('bells')
  assert.deepEqual(read(saved,'bakery',book),saved)
})
test('装饰台重开保留花嘴、颜色、俯视和完整一圈的撤回与重做',()=>{
  const initial=freshCake(),work=freshCake(),tools={mode:'pipe',tip:2,shade:3,top:true}
  work.piping=wreath(work,tools.tip,tools.shade)
  const history=cakeHistory()
  history.keep(initial)
  const draft=read({step:'cake',mix:1,kind:4,work,tools:{...tools,...history.checkpoint()}})
  assert.deepEqual(draft.tools,{...tools,before:initial})
  const restored=cakeHistory(draft.tools)
  const clear=restored.back(draft.work)
  assert.deepEqual(clear,initial)
  const again=read({...draft,work:clear,tools:{...tools,...restored.checkpoint()}})
  const h=cakeHistory(again.tools)
  assert.equal(h.next,true)
  assert.deepEqual(h.forward(again.work),work)
})
test('错误的工具和未解锁装饰的历史会被忽略，不损坏有效作品',()=>{
  const saved={...cake,step:'cake',mix:1}
  const tools={mode:'things',tip:0,shade:0,top:false}
  for(const bad of [{mode:'test'},{tip:3},{shade:-1},{shade:'0'},{top:1}]){
    assert.deepEqual(read({...saved,tools:{...tools,...bad}}),saved)
  }
  const before={...saved.work,placed:[{kind:5,x:.4,z:0}]}
  const after={...saved.work,placed:[{kind:0,x:3,z:0}]}
  assert.deepEqual(read({...saved,tools:{...tools,before,after}}),{...saved,tools})
})
