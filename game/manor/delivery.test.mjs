import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as R from './rules.mjs'
import {makePath,dist} from './walk.mjs'

const t=1766734210000
const reopen=(s,dt=0)=>R.restore(JSON.stringify(s),t+dt)

test('legacy v1 farm starts at daylight without extra production, and keeps its possessions',()=>{
 const s=R.fresh(t)
 for(const field of ['air','coopReady','sky','weather','quality','starLight','trackingAir'])delete s[field]
 Object.assign(s.bag,{wood:13,wheat:4})
 const loaded=reopen(s)
 assert.deepEqual(loaded.air,{trips:0,packed:[],ready:0})
 assert.equal(loaded.coopReady,0)
 assert.equal(loaded.sky,'day')
 assert.equal(loaded.weather,'clear')
 assert.equal(loaded.trackingAir,false)
 assert.equal(loaded.quality,true)
 assert.equal(loaded.bag.egg,0)
 assert.equal(loaded.bag.wheat,4)
 assert.equal(loaded.bag.wood,13)
 assert.equal(loaded.plots[3].ready,s.plots[3].ready)
})

test('追踪货物区分已装箱和在库数量，换航线后不再追踪上一趟',()=>{
 const s=R.fresh(t)
 s.trackingAir=true
 Object.assign(s.bag,{carrot:1,bread:2})
 assert.deepEqual(R.manifest(s),[
  {id:'carrot',need:2,have:1,packed:false,missing:1},
  {id:'bread',need:1,have:1,packed:false,missing:0}
 ])
 s.bag.carrot++
 assert(R.pack(s,'carrot').ok)
 const loaded=reopen(s)
 assert.equal(loaded.trackingAir,true)
 assert.deepEqual(R.manifest(loaded)[0],{id:'carrot',need:2,have:2,packed:true,missing:0})
 assert(R.pack(loaded,'bread').ok)
 assert(R.dispatch(loaded,t).ok)
 assert(R.unloadFlight(loaded,t+18000).ok)
 assert.equal(loaded.trackingAir,false)
 assert.equal(R.manifest(loaded).length,3)
})
test('天气只改变景色，昼夜、等候时间和背包保持独立',()=>{
 const s=reopen(R.fresh(t))
 for(const weather of Object.keys(R.weatherTypes))for(const sky of Object.keys(R.skies)){
  const loaded=reopen({...s,weather,sky})
  assert.equal(loaded.weather,weather);assert.equal(loaded.sky,sky)
  assert.deepEqual(loaded.bag,s.bag)
  assert.deepEqual(loaded.plots,s.plots)
 }
})

test('one feeding gives one clutch, even across a reload and a full bag',()=>{
 const s=R.fresh(t)
 assert.equal(R.feed(s,t).ok,false)
 s.bag.wheat=4
 assert(R.feed(s,t).ok)
 assert(!R.feed(s,t+1).ok)
 assert(!R.collectEggs(s,t+17999).ok)
 const a=reopen(s,20000)
 a.bag.wheat=R.capacity(a)-1
 assert(!R.collectEggs(a,t+20000).ok)
 assert.equal(a.coopReady,t+18000)
 assert(R.sell(a,'wheat',1).ok)
 assert(R.collectEggs(a,t+20000).ok)
 assert.equal(a.bag.egg,2)
 assert.equal(R.occupied(a),R.capacity(a))
 assert(!R.collectEggs(a,t+21000).ok)
 assert(R.sell(a,'egg',2).ok)
 assert.equal(a.bag.egg,0)
})

test('packing and undo are atomic and cannot create stock or experience',()=>{
 const a=R.fresh(t)
 Object.assign(a.bag,{carrot:2,bread:1})
 assert(!R.pack(a,'wood').ok)
 assert(!R.pack(a,'constructor').ok)
 assert(!R.pack(a,'bread',true).ok)
 assert(R.pack(a,'bread').ok)
 assert(!R.pack(a,'bread').ok)
 assert(!R.dispatch(a,t).ok)
 const s=reopen(a)
 assert.equal(s.bag.bread,0)
 assert.deepEqual(s.air.packed,['bread'])
 s.bag.wheat=22
 assert(!R.pack(s,'bread',true).ok)
 assert(R.pack(s,'carrot').ok)
 assert(R.pack(s,'bread',true).ok)
 assert.equal(s.bag.bread,1)
 assert.equal(s.xp,0)
 assert(!R.readyToFly(s))
})

test('every route survives departure, pays once and gives permanent rewards on first delivery only',()=>{
 let s=R.fresh(t)
 const rewards=[]
 for(let i=0;i<6;i++){
  const f=R.flight(s)
  const now=t+i*120000
  assert.equal(f,R.flights[i%3])
  Object.assign(s.bag,f.boxes)
  for(const id of Object.keys(f.boxes))assert(R.pack(s,id).ok)
  assert.equal(R.occupied(s),0)
  assert(R.dispatch(s,now).ok)
  const expected=now+f.seconds*1000
  assert(!R.dispatch(s,now+1).ok)
  assert(!R.pack(s,Object.keys(f.boxes)[0],true).ok)
  assert(!R.unloadFlight(s,expected-1).ok)
  const previous=s.bag.coin
  s=R.restore(JSON.stringify(s),expected)
  const r=R.unloadFlight(s,expected)
  assert(r.ok)
  if(r.landmark)rewards.push(r.landmark)
  assert.equal(s.bag.coin,previous+f.coin)
  assert.equal(s.air.trips,i+1)
  assert.equal(s.air.ready,0)
  assert(!R.unloadFlight(s,expected+1).ok)
 }
 assert.deepEqual(rewards,R.flights.map(f=>f.place))
 assert.equal(s.bag.wood,48)
 assert.equal(s.bag.coin,658)
 assert(!R.hangStars(s).ok)
 s.bag.gem=2
 assert(R.hangStars(s).ok)
 assert(!R.hangStars(s).ok)
 assert.equal(s.bag.gem,0)
 assert.equal(reopen(s).starLight,true)
})

test('corrupted cargo cannot be claimed, duplicate boxes are ignored and timers bounded',()=>{
 const s=R.fresh(t)
 s.air={trips:-3,packed:['egg','bread','bread','__proto__'],ready:t-1}
 s.starLight=true;s.coopReady=t+86400000;s.sky='constructor';s.weather='constructor'
 let a=reopen(s)
 assert.deepEqual(a.air,{trips:0,packed:['bread'],ready:0})
 assert(!a.starLight)
 assert(!R.unloadFlight(a,t).ok)
 assert.equal(a.sky,'day')
 assert.equal(a.weather,'clear')
 assert.equal(a.coopReady,t+R.henDelay)
 s.air={trips:2,packed:['egg','jam','bread'],ready:t+86400000}
 a=reopen(s)
 assert.equal(a.air.ready,t+R.flight(a).seconds*1000)
})

test('manual lighting overrides local time, light changes do not move farm timers',()=>{
 const s=R.fresh(t);s.quality=false
 for(const [hour,mode] of [[0,'night'],[5,'night'],[6,'day'],[16,'day'],[17,'sunset'],[19,'sunset'],[20,'night']]){
  const d=new Date(2026,6,4,hour)
  assert.equal(R.daylight('auto',d),mode)
  assert.equal(R.daylight('sunset',d),'sunset')
  s.sky=mode
  const a=reopen(s)
  assert.equal(a.plots[3].ready,s.plots[3].ready)
  assert.equal(a.sky,mode);assert.equal(a.quality,false)
 }
})

test('the two new stops are reachable without crossing field walls in every lot combination',()=>{
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
  const state=R.fresh(t)
  state.build={mill:{lot:i,level:1,rot:0},workshop:{lot:j,level:1,rot:0}}
  const map=makePath(state)
  const destinations=[[R.airfield[0]+1.62,R.airfield[1]],[R.henhouse[0]+1.93,R.henhouse[1]],
   ...state.plots.map((_,idx)=>R.fieldPos(idx))]
  for(const dest of destinations){
   const path=map.route([.25,5.88],dest)
   assert(path.length&&dist(path.at(-1),dest)<.02)
   assert(path.every(point=>map.clear(...point)))
  }
 }
})
