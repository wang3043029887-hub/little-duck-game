import test from 'node:test'
import assert from 'node:assert/strict'
import {shelfKey,shelfIds,readShelf,arrange,steps} from './home-shelf.mjs'
import {ownedSouvenirs,pairKey} from './souvenirs.mjs'
import {trialKey} from './hammer/trials.mjs'
import {lifeKey} from './town-life.mjs'

const base=readShelf(null)
const slots=layout=>shelfIds.map(id=>layout[id].slot).sort()
test('legacy and invalid shelf records open without a browser or a life save',()=>{
  assert.notEqual(shelfKey,lifeKey)
  for(const raw of [undefined,'','{','null','[]','[42]','true','{}'])assert.deepEqual(readShelf(raw),base)
  assert.deepEqual(slots(base),[0,1,2,3,4])
  assert.equal(base.cake.slot,3)
  assert.equal(base.flowers.slot,4)
  assert.deepEqual(base.aries,{slot:2,turn:0,size:100,hidden:false})
})
test('partial layout repairs duplicate slots, normalizes turns and drops foreign gifts, medals and keys',()=>{
  const partial=readShelf(JSON.stringify({lily:{slot:4,turn:-1,size:999},tide:{slot:4,turn:0.7},
    aries:{slot:'0',hidden:'false',size:'50',owned:true},cake:{slot:-1,size:-10,piping:[],hidden:true},
    flowers:{turn:77,size:98,slot:8,stems:[1,2]},wallet:{coins:123}}))
  assert.deepEqual(Object.keys(partial),shelfIds)
  assert.deepEqual(slots(partial),[0,1,2,3,4])
  assert.deepEqual(partial.lily,{slot:4,turn:23,size:110,hidden:false})
  assert.deepEqual(partial.cake,{slot:3,turn:0,size:75,hidden:true})
  assert.deepEqual(partial.aries,base.aries)
  assert.deepEqual(partial.flowers,{slot:0,turn:5,size:100,hidden:false})
  assert.deepEqual(readShelf(JSON.stringify(partial)),partial)
})
test('an edit never aliases the previous snapshot, duplicates a slot or changes an unrelated transform',()=>{
  let now=arrange(base,'lily','turn',-1)
  now=arrange(now,'flowers','hide')
  now=arrange(now,'lily','move',4)
  assert.deepEqual(now.flowers,{...base.flowers,slot:0,hidden:true})
  assert.deepEqual(now.lily,{...base.lily,turn:steps-1,slot:4})
  assert.deepEqual(arrange(now,'lily','move',9),now)
  assert.deepEqual(arrange(now,'toString','hide'),now)
  assert.deepEqual(base,readShelf(null))
  for(let n=0;n<127;n++){
    const id=shelfIds[n%5]
    now=arrange(now,id,'move',(n*3+1)%5)
    now=arrange(now,id,'turn',n%2?1:-1)
    now=arrange(now,id,'size',n%3?5:-5)
    assert.deepEqual(slots(now),[0,1,2,3,4])
    assert.deepEqual(readShelf(JSON.stringify(now)),now)
  }
})
test('an imported layout cannot grant prizes, previous solo and pair wins count just once',()=>{
  const earned={wins:1,tenths:90}
  const values={[shelfKey]:JSON.stringify(base)}
  const storage={getItem:key=>values[key]}
  assert.deepEqual(ownedSouvenirs(storage),[])
  values[trialKey]=JSON.stringify({medals:{'lily-elite-1':earned,'oak-boss-0':earned,'aries-elite-2':earned}})
  assert.deepEqual(ownedSouvenirs(storage),['lily','aries'])
  values[pairKey]=JSON.stringify({bests:{'lily-0':125,'tide-1':88}})
  assert.deepEqual(ownedSouvenirs(storage),['lily','tide','aries'])
})
