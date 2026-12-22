import {test} from 'node:test'
import assert from 'node:assert/strict'
import {places,nearby,readLife,validGift,finishGift,deliver,cycleGift,giftName,canPlace,maxToppings,maxBlooms} from './town-life.mjs'
import {toward,streetStep,streetPoint} from './town-walk.mjs'
import {bend,gateZ} from './gate-path.mjs'

const example={type:'cake',flavor:1,placed:[{kind:0,x:0,z:-.6},{kind:4,x:.4,z:.1}]}
const bouquet={type:'flowers',stems:[0,2,0,1],ribbon:1}
const empty=()=>readLife(null)
const pos=door=>({x:bend(door.z)+door.x,z:door.z})
test('each door and the bench has a unique walkable destination',()=>{
  assert.equal(new Set(places.map(d=>d.id)).size,places.length)
  for(const d of places){
    const p=pos(d)
    assert.equal(nearby(places,p),d)
    if(d.id!=='gate')assert.ok(streetPoint(p))
  }
})
test('every route from each doorstep and spawn point can arrive or cross the arch at low and high frame rates',()=>{
  const start=places.filter(d=>d.id!=='gate').map(pos)
  start.push({x:bend(-28),z:-28},{x:0,z:3.5},{x:bend(13)+3.34,z:13})
  for(const origin of start)for(const dest of places)for(const dt of [.08,1/60,1/120]){
    let p=origin
    const goal=dest.id==='gate'?{x:0,z:gateZ-.65}:dest
    for(let i=0;i<23/dt;i++){
      const move=toward(p,goal,dt*2.65)
      p=streetStep(p,move.x,move.z)
      if(p.crossed || move.arrived)break
    }
    if(dest.id==='gate')assert.equal(p.crossed,true)
    else {
      assert.ok(!p.crossed)
      assert.ok(Math.hypot(p.x-pos(dest).x,p.z-dest.z)<1e-5,dest.name)
    }
  }
})
test('cake decoration rejects overlaps, outside clicks, NaN and overfilling',()=>{
  assert.ok(validGift(example))
  assert.ok(canPlace([],{kind:1,x:.86,z:0}))
  assert.ok(!canPlace(example.placed,{kind:2,x:.42,z:.11}))
  for(const p of [{kind:20,x:0,z:0},{kind:0,x:Infinity,z:0},{kind:0,x:.64,z:.65},{kind:0,x:NaN,z:1}])assert.ok(!canPlace([],p))
  const full=Array.from({length:maxToppings},(_,n)=>({kind:n%4,x:n%4*.28-.42,z:Math.floor(n/4)*.28-.42}))
  assert.ok(validGift({...example,placed:full}))
  assert.ok(!canPlace(full,{kind:1,x:0,z:.85}))
})
test('a bouquet needs one to seven flowers and a ribbon',()=>{
  assert.ok(validGift(bouquet))
  assert.equal(giftName(bouquet),'缤纷花束')
  assert.equal(giftName({...bouquet,stems:[1,1]}),'郁金香花束')
  assert.equal(giftName(example),'草莓小蛋糕')
  for(const changes of [{stems:[]},{stems:new Array(maxBlooms+1).fill(0)},{stems:[-1]},{ribbon:4}])assert.ok(!validGift({...bouquet,...changes}))
})
test('decorations, flowers and tablecloth survive a reload independently of the wallet',()=>{
  const data=empty(),cake=structuredClone(example)
  assert.ok(finishGift(data,cake))
  assert.ok(finishGift(data,bouquet))
  cake.placed[0].x=.35
  assert.deepEqual(data.cake,example)
  data.mat=2
  assert.deepEqual(readLife(JSON.stringify(data)),data)
  assert.equal('coins' in data,false)
})
test('selecting a previous design and sending it exactly once preserves the other items',()=>{
  const data=empty()
  finishGift(data,example)
  finishGift(data,bouquet)
  finishGift(data,{...example,flavor:2})
  assert.ok(cycleGift(data,'cake'))
  assert.deepEqual(data.cake,example)
  assert.equal(deliver(data,'cake',100,1),null)
  assert.equal(deliver(data,'cake',0,-1),null)
  const mail=deliver(data,'cake',2,1)
  assert.deepEqual(mail,{to:2,msg:1,gift:example})
  assert.equal(data.cake.flavor,2)
  assert.deepEqual(data.flowers,bouquet)
  deliver(data,'flowers',1,0)
  assert.equal(deliver(data,'flowers',1,0),null)
  assert.equal(data.letters.length,2)
  assert.deepEqual(readLife(JSON.stringify(data)),data)
})
test('malformed parts of a save do not prevent loading good items',()=>{
  for(const s of ['','{}','{',null,'[]','"test"'])assert.deepEqual(readLife(s),empty())
  const broken={cake:example,flowers:{type:'flowers',ribbon:-2,stems:[0]},letters:[{},null],extras:[null,bouquet],mat:-1}
  assert.deepEqual(readLife(JSON.stringify(broken)),{...empty(),cake:example,extras:[bouquet]})
})
test('a long session has a bounded archive of 24 extra designs and 24 letters',()=>{
  const data=empty()
  for(let i=0;i<50;i++)finishGift(data,{...example,flavor:i%3})
  assert.equal(data.extras.length,24)
  for(let i=0;i<25;i++)assert.ok(deliver(data,'cake',i%3,0))
  assert.equal(data.letters.length,24)
  assert.equal(data.cake,null)
  assert.equal(data.extras.length,0)
})
