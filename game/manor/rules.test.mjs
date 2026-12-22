import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as R from './rules.mjs'
import {makePath,dist} from './walk.mjs'
const t=1700000000000
test('plant water mature collect and preserve offline progress',()=>{
 const a=R.fresh(t)
 assert(R.farm(a,17,t).ok)
 assert(R.farm(a,17,t,'carrot').ok)
 assert(R.farm(a,17,t+1000).ok)
 assert.equal(R.farm(a,17,t+2000).ok,false)
 const b=R.restore(JSON.stringify(a),t+17000)
 assert.equal(R.stage(b.plots[17],t+17000),3)
 assert.equal(R.farm(b,17,t+17000).ok,true)
 assert.equal(b.bag.carrot,3)
 assert.equal(R.farm(b,17,t+17000,'carrot','sickle').ok,false)
 assert.equal(b.bag.coin,88)
})
test('full bag and missing costs leave the crop and currency intact',()=>{
 const a=R.fresh(t)
 a.bag.wheat=23
 const old=JSON.stringify(a)
 assert(!R.farm(a,1,t).ok)
 assert(!R.place(a,'barn',1).ok)
 assert(!R.obtain(a,'star','buy').ok)
 assert(!R.obtain(a,'soda','make').ok)
 assert.equal(JSON.stringify(a),old)
 assert(R.place(a,'barn',0).ok)
 assert.equal(R.capacity(a),60)
 assert(R.farm(a,1,t).ok)
 assert(R.place(a,'barn',3,1,true).ok)
 assert.equal(a.bag.coin,45)
})
test('start to victory via crops, mill and workshop with no grant',()=>{
 const a=R.fresh(t)
 for(const i of [1,2,6,8])assert(R.farm(a,i,t).ok)
 assert(R.place(a,'barn',0).ok)
 assert(R.order(a,0).ok)
 assert(R.processFood(a,'bread',t).ok)
 assert(!R.takeFood(a,0,t+2).ok)
 assert(R.takeFood(a,0,t+16500).ok)
 assert(R.obtain(a,'soda','buy').ok)
 assert(!R.enter(a,2).ok)
 assert(R.enter(a,0,'bread').ok)
 const ticket={area:0}
 assert(R.finish(a,ticket,true,52.2).ok)
 assert(!R.finish(a,ticket,true,3).ok)
 assert.equal(a.bag.gem,2)
 assert.equal(a.unlocked,1)
 assert(R.sell(a,'wheat',3).ok)
 assert(R.place(a,'house',2).ok)
 assert(R.sprinkle(a,t).ok)
 assert.equal(R.restore(JSON.stringify(a),t).toy,'soda')
})
test('permanent free seeds and renewable wood even after spending everything',()=>{
 const a=R.fresh(t)
 a.bag.coin=0;a.bag.wood=0
 assert(R.chop(a,0,t).ok);assert(!R.chop(a,0,t+1).ok)
 assert(R.chop(a,0,t+33000).ok)
 assert(R.farm(a,12,t,'wheat').ok)
 assert(R.farm(a,12,t+15000).ok)
 assert(R.sell(a,'wheat',3).ok)
 assert.equal(a.bag.coin,9)
})
test('all six lots, twenty fields and portal remain reachable',()=>{
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
  const a=R.fresh(t)
  if([i,j].some(n=>n===1||n===4))continue
  a.bag.coin=800;a.bag.wood=50
  R.place(a,'house',i);R.place(a,'barn',j)
  const m=makePath(a)
  for(const p of [...a.plots.map((_,i)=>R.fieldPos(i)),...R.lots.map(([x,z])=>[x,z+2.9]),[R.portal[0],R.portal[1]+1.64],[R.wagon[0]-.2,R.wagon[1]+1.34],R.wild,[R.well[0]+1.1,R.well[1]]]){
   const path=m.route([.8,5],p)
   assert(path.length&&dist(path.at(-1),p)<.6,JSON.stringify({i,j,p,path}))
  }
 }
})

test('watering shortens only the remaining growth time and resets on a new crop',()=>{
 const s=R.fresh(t)
 assert(R.farm(s,12,t,'berry').ok)
 const r=R.farm(s,12,t+1000)
 assert(r.ok)
 assert.equal(s.plots[12].ready,t+1000+Math.round(63000*.52))
 assert.equal(R.waterWait(s.plots[12],t+1000),12)
 assert.equal(R.fieldVerb(s,12,t+12999),'time')
 assert(!R.farm(s,12,t+12999).ok)
 assert.equal(R.fieldVerb(s,12,t+13000),'water')
 assert(R.farm(s,12,t+13000).ok)
 assert.equal(R.fieldVerb(s,12,t+24000),'sickle')
 assert(R.farm(s,12,t+24000).ok)
 assert(R.farm(s,12,t+24100,'wheat').ok)
 assert.equal(R.fieldVerb(s,12,t+24100),'water')
 assert(R.farm(s,12,t+24100).ok)
 assert.equal(R.fieldVerb(s,12,t+31380),'sickle')
})
test('a second plot is independent, saved cooldown and well never water twice',()=>{
 const s=R.fresh(t)
 assert(R.place(s,'house',2).ok)
 assert(R.farm(s,12,t,'berry').ok)
 assert(R.farm(s,12,t+5).ok)
 const target=s.plots[12].ready
 const r=R.sprinkle(s,t+100)
 assert(r.ok&&r.watered.length===3&&!r.watered.includes(12))
 assert.equal(s.plots[12].ready,target)
 assert.equal(R.wellWait(s,t+100),20)
 assert(R.farm(s,13,t+120,'carrot').ok)
 assert(R.farm(s,13,t+400).ok)
 const b=R.restore(JSON.stringify(s),t+2100)
 assert.equal(R.wellWait(b,t+2100),18)
 assert.equal(R.waterWait(b.plots[12],t+2100),10)
 assert(!R.sprinkle(b,t+20099).ok)
 assert(R.sprinkle(b,t+20100).ok)
 const empty=R.fresh(t)
 empty.plots.fill(null)
 assert(R.place(empty,'house',2).ok)
 assert(!R.sprinkle(empty,t).ok)
 assert.equal(R.wellWait(empty,t),0)
})
