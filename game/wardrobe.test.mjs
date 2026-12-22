import {test} from 'node:test'
import assert from 'node:assert/strict'
import {rack,rails,purchase,toggleWear,outfit} from './wardrobe.mjs'
import {readBook,tasks} from './outing.mjs'

const golden=()=>readBook(JSON.stringify({stamps:tasks.map(t=>t.id),star:true}))
test('商店与衣橱互斥，星星为九章专属，旧眼镜也会入柜',()=>{
  const w={owned:true,wearing:true,coins:99},empty=readBook(null)
  assert.deepEqual(rails(w,empty).closet.map(i=>i.id),['specs'])
  assert.equal(purchase('star',w,empty),false)
  assert.equal(toggleWear('star',w,empty),false)
  const {store,closet}=rails(w,golden())
  assert.deepEqual(closet.map(i=>i.id),['specs','star'])
  assert.ok(!store.some(i=>closet.includes(i)))
  assert.equal(store.length+closet.length,rack.length)
})
test('试戴不改动旧搭配，购买扣费一次，放进衣橱后可随意组合',()=>{
  const w={coins:12,bowOwned:true,bowOn:true},b=golden()
  assert.deepEqual(outfit(w,b,'poppy'),['poppy','star'])
  assert.deepEqual(outfit(w,b),['bow','star'])
  assert.ok(purchase('poppy',w,b))
  assert.equal(purchase('poppy',w,b),false)
  assert.equal(w.coins,10)
  assert.ok(purchase('mint',w,b))
  assert.ok(purchase('daisy',w,b))
  assert.deepEqual(outfit(w,b),['poppy','daisy','mint','star'])
  assert.ok(toggleWear('bow',w,b))
  assert.deepEqual(outfit(w,b),['bow','daisy','mint','star'])
  assert.ok(toggleWear('star',w,b))
  assert.equal(b.star,false)
  assert.equal(w.coins,6)
  assert.ok(toggleWear('bow',w,b))
  assert.deepEqual(outfit(w,b),['daisy','mint'])
})
test('余额不足或物品无效时不改变金币和搭配',()=>{
  for(const coins of [undefined,0,1,-2,'8',Infinity]){
    const wallet={coins},book=golden()
    for(const id of ['poppy','specs','bad','star'])assert.equal(purchase(id,wallet,book),false)
    assert.deepEqual(wallet,{coins})
    assert.equal(book.star,true)
  }
})
