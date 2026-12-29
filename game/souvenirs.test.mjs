import test from 'node:test'
import assert from 'node:assert/strict'
import {trialKey,readLog,record,canUse} from './hammer/trials.mjs'
import {pairKey,readPair,ownedSouvenirs,awardPair,shelfRoute} from './souvenirs.mjs'
import {lanternState} from './star-lantern.mjs'
import {readBook} from './outing.mjs'

function memory(){
 const data=new Map()
 return {data,getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,v)}
}
const first={id:'f12087aabb12dd66',stage:0,level:1,seconds:11.234}

test('Solo wins on earlier releases grant each island once, without writing back',()=>{
 const db=memory(),log=readLog(null)
 for(const [mode,stage] of [['boss',1],['relay',2],['journey',0],['drill',1]]){
  record(log,{stage,level:1,mode,won:true,seconds:10})
 }
 db.setItem(trialKey,JSON.stringify(log))
 assert.deepEqual(ownedSouvenirs(db),[])
 for(const [stage,level] of [[2,2],[1,0],[0,1],[1,2]])
  record(log,{stage,level,mode:'elite',won:true,seconds:10})
 const saved=JSON.stringify(log)
 db.setItem(trialKey,saved)
 assert.deepEqual(ownedSouvenirs(db),['lily','tide','aries'])
 assert.equal(db.data.size,1)
 assert.equal(db.getItem(trialKey),saved)
})
test('Two co-op players receive one item and a lantern pin each, never a solo time or solo paint',()=>{
 for(const db of [memory(),memory()]){
  assert.deepEqual(awardPair(first,db),{ok:true,duplicate:false})
  assert.deepEqual(awardPair(first,db),{ok:true,duplicate:true})
  assert.deepEqual(ownedSouvenirs(db),['lily'])
  assert.deepEqual(lanternState(readBook(null),()=>db).owned,['hammer'])
  assert.equal(db.getItem(trialKey),null)
  assert.deepEqual(readPair(db.getItem(pairKey)).bests,{'lily-1':112})
  for(const n of [1,2])awardPair({...first,id:first.id+n,stage:n},db)
  assert.deepEqual(ownedSouvenirs(db),['lily','tide','aries'])
  assert(!canUse(readLog(db.getItem(trialKey)),5))
 }
})
test('Mixed play shares keepsakes but different island and difficulty records remain separate',()=>{
 const db=memory(),log=readLog(null)
 record(log,{stage:1,level:1,mode:'elite',seconds:30,won:true})
 db.setItem(trialKey,JSON.stringify(log))
 for(let i=0;i<70;i++)awardPair({...first,id:first.id+i,level:i%3,seconds:10+i},db)
 awardPair({...first,id:'88aaccee',stage:1,seconds:9.61},db)
 assert.deepEqual(ownedSouvenirs(db),['lily','tide'])
 const pair=readPair(db.getItem(pairKey))
 assert.equal(pair.recent.length,32)
 assert.deepEqual(pair.bests,{'lily-0':100,'lily-1':110,'lily-2':120,'tide-1':96})
 assert.deepEqual(readLog(db.getItem(trialKey)),log)
})
test('Quota problems are retryable and incomplete results never unlock medals',()=>{
 const db=memory(),write=db.setItem
 for(const bad of [{seconds:NaN},{seconds:0},{seconds:-1},{seconds:86401},{stage:4},{level:1.5},{stage:'1'},{id:''},{id:3},{id:'x'.repeat(70)}]){
  assert.deepEqual(awardPair({...first,...bad},db),{ok:false})
 }
 assert.equal(db.data.size,0)
 db.setItem=()=>{throw Error('quota')}
 assert.deepEqual(awardPair(first,db),{ok:false})
 assert.deepEqual(ownedSouvenirs(db),[])
 db.setItem=write
 assert.deepEqual(awardPair(first,db),{ok:true,duplicate:false})
 assert.deepEqual(readPair('{"bests":{"lily-0":0,"aries-1":"1","tide-3":10},"recent":["",123]}'),{bests:{},recent:[]})
 assert.deepEqual(ownedSouvenirs({getItem(){throw Error('storage')}}),[])
})

test('Post-win shortcuts use known islands only and do not issue a reward',()=>{
 for(const [i,id] of ['lily','tide','aries'].entries())
  assert.equal(shelfRoute(i),'index.html?visit=home&keepsake='+id)
 for(const bad of [null,3,0.5,'__proto__','tide','../'])assert.equal(shelfRoute(bad),'index.html?visit=home')
 assert.deepEqual(ownedSouvenirs(memory()),[])
})
