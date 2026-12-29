import test from 'node:test'
import assert from 'node:assert/strict'
import {readBook,stamp} from './outing.mjs'
import {readLife} from './town-life.mjs'
import {slot,fresh} from './manor/rules.mjs'
import {fairKey,readFair,scoreRound} from './fair/rules.mjs'
import {trialKey,readLog,record} from './hammer/trials.mjs'
import {lanternKey,lanternState,readLantern,hangCharm,charms} from './star-lantern.mjs'

function setup(){
 const data=new Map()
 const store=()=>({getItem:key=>data.get(key)??null,setItem:(key,raw)=>data.set(key,raw)})
 const write=(k,s)=>data.set(k,JSON.stringify(s))
 const book=readBook(null)
 return {book,write,data,state:()=>lanternState(book,store),select:id=>hangCharm(book,id,store)}
}
test('Town lantern reads earlier cakes, letters and both wilderness chapters',()=>{
 const book=readBook(null,readLife(JSON.stringify({letters:[{to:0,msg:1,gift:{type:'flowers',ribbon:0,stems:[0]}}]})))
 const empty=()=>({getItem:()=>null})
 assert.deepEqual(lanternState(book,empty).owned,['bloom','letter'])
 for(const task of ['boat','fish','swing','peach','pond','bells']){
  const b=readBook(null)
  stamp(b,task)
  assert.deepEqual(lanternState(b,empty).owned,['fish'])
 }
})
test('No lamp progress or cost from buying lights, playing a drill, losing or just entering a fair',()=>{
 const {state,write,select,data}=setup(),m=fresh(),trials=readLog(null)
 record(trials,{stage:0,level:1,mode:'drill',won:true,seconds:82})
 record(trials,{stage:2,level:0,mode:'boss',won:false,seconds:40})
 m.air.trips=3;m.starLight=true
 write(slot,m);write(trialKey,trials);write(fairKey,{scene:'flags',runs:39})
 assert.deepEqual(state(),{owned:[],pick:'',fresh:''})
 assert.equal(select('grain'),false)
 assert.equal(data.has(lanternKey),false)
})
test('Each of the six keepsakes uses the source result, selection never spends it',()=>{
 const {book,state,select,write,data}=setup(),fair=readFair(null),log=readLog(null)
 stamp(book,'cake')
 assert.equal(state().fresh,'bloom')
 assert(select('bloom'))
 assert(!state().fresh)
 stamp(book,'pond');stamp(book,'mail')
 write(slot,{...fresh(),harvest:1})
 scoreRound(fair,'pairs',0,18);write(fairKey,fair)
 record(log,{stage:1,level:2,mode:'boss',won:true,seconds:30});write(trialKey,log)
 assert.deepEqual(state().owned,charms.map(c=>c.id))
 assert.equal(state().fresh,'fish')
 const source=new Map(data);source.delete(lanternKey)
 assert(select('hammer'))
 assert.equal(state().pick,'hammer')
 assert(!state().fresh)
 for(const [key,raw] of source)assert.equal(data.get(key),raw)
 assert(select('grain'));write(slot,null)
 assert.equal(state().pick,'bloom')
 assert(!select('grain'))
})
test('Damaged lamps and inaccessible storage never block play or unlock a keepsake',()=>{
 const {state,write,data}=setup()
 for(const key of [fairKey,slot,trialKey])data.set(key,'{')
 write(lanternKey,{pick:'hammer',seen:['fish','hammer']})
 assert.deepEqual(state(),{owned:[],pick:'',fresh:''})
 assert.deepEqual(readLantern('{"pick":"__proto__","seen":[0,"a"]}'),{pick:'',seen:[]})
 const book=readBook(null),unavailable=()=>{throw Error('disabled')}
 stamp(book,'flowers')
 assert.equal(lanternState(book,unavailable).fresh,'bloom')
 assert.equal(hangCharm(book,'bloom',unavailable),false)
})
