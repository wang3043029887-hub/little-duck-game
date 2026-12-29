import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readLife,finishGift,deliver,favorite,memoryLine,wishes} from './town-life.mjs'
import {wearLook,saveLook,lookAt,outfit,purchase,toggleWear} from './wardrobe.mjs'
import {readBook,tasks} from './outing.mjs'

test('all three neighbours remember the exact flower or flavour across reload',()=>{
 const s=readLife(null)
 for(const [i,wish] of wishes.entries()){
  for(const gift of [{type:'cake',flavor:wish.flavor,placed:[]},{type:'flowers',ribbon:i,stems:[wish.stem]}]){
   assert(favorite(i,gift))
   assert(!favorite((i+1)%3,gift))
   assert(finishGift(s,gift))
   const letter=deliver(s,gift.type,i,0)
   assert(letter)
   const read=readLife(JSON.stringify(s)).letters[0]
   assert.deepEqual(read,letter)
   assert.equal(memoryLine(read),memoryLine(letter))
   assert(!memoryLine(read).includes('undefined'))
  }
 }
 assert.equal(s.letters.length,6)
})

test('a less familiar present still earns a letter and a specific memory',()=>{
 const s=readLife(null)
 assert(finishGift(s,{type:'flowers',ribbon:2,stems:[2]}))
 const letter=deliver(s,'flowers',0,0)
 assert.match(memoryLine(letter),/蜂蜜黄/)
 assert.equal(s.letters.length,1)
})

test('look cards keep purchase, trial and the nine-stamp star separate',()=>{
 const b=readBook(null),s={coins:10,found:[1]}
 assert.equal(lookAt(s,b,0),null)
 assert(saveLook(s,b,0))
 assert(purchase('kitten',s,b))
 assert(purchase('bow',s,b))
 assert(saveLook(s,b,1))
 assert(outfit(s,b,'mint').includes('mint'))
 assert(purchase('daisy',s,b))
 b.stamps=tasks.map(t=>t.id)
 assert(toggleWear('star',s,b))
 assert(saveLook(s,b,2))
 const back=JSON.parse(JSON.stringify(s))
 assert(wearLook(back,b,0))
 assert.deepEqual(outfit(back,b),[])
 assert(wearLook(back,b,1))
 assert.deepEqual(outfit(back,b),['kitten','bow'])
 assert(wearLook(back,b,2))
 assert.deepEqual(outfit(back,b),['kitten','bow','daisy','star'])
 assert.equal(back.coins,3)
 assert.deepEqual(back.found,[1])
 assert(!back.mintOwned)
})

test('invalid looks never grant goods or erase valid selections',()=>{
 const b=readBook(null),s={coins:10,looks:[['star'],['kitten','mint'],['bow','__proto__']]}
 assert(purchase('kitten',s,b))
 assert(purchase('mint',s,b))
 for(const i of [0,1,2,3,-1]){
  assert.equal(lookAt(s,b,i),null)
  assert(!wearLook(s,b,i))
 }
 assert.deepEqual(outfit(s,b),['mint'])
 assert(!saveLook(s,b,7))
})
