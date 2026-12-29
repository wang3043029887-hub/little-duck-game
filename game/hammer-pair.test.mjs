import test from 'node:test'
import assert from 'node:assert/strict'
import {PairMatch,isRoomWorld} from './hammer/pair-match.mjs'
import {createDuel} from './hammer/duel.mjs'
import {newId,validCode,connect} from './hammer/pair-room.mjs'
import {record,readLog,elites} from './hammer/trials.mjs'
import {awardPair,readPair,pairKey} from './souvenirs.mjs'

const copy=v=>JSON.parse(JSON.stringify(v))
const hostId={id:'host',host:'host'},guestId={id:'guest',host:'host'}
const zero={x:0,z:0,light:false}
function setup(stage=0,level=1){
 const a=new PairMatch(hostId,{stage,level}),b=new PairMatch(guestId)
 let frame,peak=0
 function sync(u=zero,v=zero){
  const host=copy(a.packet(u)),guest=copy(b.packet(v))
  frame={world:host.world,players:[{id:a.id,state:host.state},{id:b.id,state:guest.state}]}
  const worldSize=Buffer.byteLength(JSON.stringify(frame.world))
  peak=Math.max(peak,worldSize)
  assert.ok(worldSize<25*1024)
  assert.ok(Buffer.byteLength(JSON.stringify(guest))<16*1024)
  assert.equal(guest.world,undefined)
  a.accept(copy(frame));b.accept(copy(frame))
 }
 function step(u=zero,v=zero){
  sync(u,v)
  for(let i=0;i<4;i++){a.tick(1/60,u,false);b.tick(1/60,v,false)}
 }
 function go(){
  sync();sync();a.ready=true;b.ready=true
  for(let i=0;i<46;i++)step()
  assert.ok(a.driving&&b.driving)
 }
 return {a,b,sync,step,go,get packet(){return frame},get peak(){return peak}}
}
test('Both have to confirm the current island and difficulty',()=>{
 const {a,b,step}=setup()
 assert.ok(validCode('001234')&&!validCode('12345')&&!validCode(123456))
 assert.ok(/^[0-9a-f]{32}$/.test(newId()))
 step();step();b.ready=true;step()
 assert.equal(a.state,null)
 a.choose(1,2);step()
 assert.equal(b.ready,false)
 a.ready=true;step()
 assert.equal(a.state,null)
 b.ready=true;step()
 assert.equal(a.state.foes[0].kind,'tide')
 assert.notEqual(a.state.p,a.state.mate)
 assert.equal(a.state.p.max,6)
 assert.equal(a.driving,false)
})
test('Numbered guest inputs, pause, stale heartbeat and reconnect',()=>{
 const {a,b,step,go,sync}=setup()
 go()
 const left={x:-1,z:0},right={x:1,z:0}
 step(left,right);step(left,right)
 assert.ok(a.state.p.x<-1&&a.state.mate.x>1)
 assert.ok(b.view().p.slot===1&&a.view().p.slot===0)
 b.tap('dash',right);sync();sync();sync()
 assert.equal(a.world.ack,1)
 assert.equal(a.world.fx.filter(e=>e.type==='dash').length,1)
 assert.ok(a.state.mate.dash>0&&!a.state.p.dash)
 b.paused=true;step()
 const time=a.state.elapsed
 for(let i=0;i<20;i++)step()
 assert.equal(a.state.elapsed,time)
 b.paused=false;step()
 assert.ok(a.world.countdown>0)
 for(let i=0;i<30;i++)step()
 const before=a.state.elapsed
 a.tick(.05,zero,false,a.seen+1700)
 assert.equal(a.waiting,'peer')
 assert.equal(a.state.elapsed,before)
 a.tick(.05,zero,true)
 assert.equal(a.waiting,'offline')
 for(let i=0;i<46;i++)step()
 assert.ok(a.state.elapsed>before)
})
test('A single telegraph hits each duck once. Staying nearby brings a friend back',()=>{
 const d=createDuel({pair:true,mode:'elite'}),s=d.state
 s.p.hp=1;s.foes[0].delay=80
 s.marks.push({type:'disk',x:0,z:2,r:4,elapsed:0,wind:.01,used:false,mask:0})
 d.step(.06)
 assert.equal(s.mate.hp,6);assert.equal(s.p.hp,0)
 assert.equal(d.ready('light'),false)
 assert.equal(s.phase,'play')
 for(let i=0;i<30;i++)d.step(.05)
 assert.equal(s.p.hp,0)
 s.mate.x=s.p.x+.7
 for(let i=0;i<30;i++)d.step(.05)
 assert.equal(s.p.hp,3)
 assert.equal(s.mate.rescues,1)
 assert.ok(s.p.invulnerable>0&&d.ready('light'))
 s.p.hp=s.mate.hp=1;s.p.invulnerable=s.mate.invulnerable=0
 s.marks.push({type:'disk',x:0,z:2,r:4,elapsed:0,wind:.01})
 for(let i=0;i<28;i++)d.step(.05)
 assert.equal(s.phase,'lose')
})
test('Dodge, damage and aim resolve separately for each player',()=>{
 const d=createDuel({pair:true,mode:'elite'}),s=d.state
 d.ready('dash',zero,1)
 s.marks.push({type:'disk',x:0,z:2,r:4,elapsed:0,wind:.01})
 d.step(.055)
 assert.equal(s.mate.hp,7)
 assert.equal(s.p.hp,6)
 assert.equal(s.mate.perfect,1)
 const aimed=new Set()
 for(let i=0;i<300;i++){
  d.step(.04)
  for(const mark of s.marks)aimed.add(mark.target)
 }
 assert.ok(aimed.has(0)&&aimed.has(1))
})
test('Host reload restores a live charge and its collision timing without duplicating an attack',()=>{
 const a=createDuel({mode:'elite',pair:true,stage:1}),s=a.state
 s.foes[0].pattern=2
 for(let i=0;i<80&&!s.foes[0].slide;i++)a.step(.03)
 assert.ok(s.foes[0].slide)
 const b=createDuel({mode:'elite',pair:true,stage:1,snapshot:copy(s)})
 assert.equal(b.state.foes[0].slide,b.state.marks.find(m=>m.charge))
 for(let i=0;i<120;i++){a.step(.02);b.step(.02)}
 assert.deepEqual(copy(a.state),copy(b.state))
})
function attack(engine,p,enemy){
 const dx=enemy.x-p.x,dz=enemy.z-p.z,r=Math.hypot(dx,dz)
 if(!p.attack&&!p.dash&&p.hp)engine.tap(p.charge>=100?'comet':'heavy',zero)
 return r>1.83?{x:dx/r,z:dz/r}:zero
}
for(const [stage,enemy] of elites.entries())for(const level of [0,1,2]){
 test(enemy.boss+' · duo '+level+' · damage, joint finish, no solo progress and clean rematch',()=>{
  const game=setup(stage,level),{a,b,step,go}=game
  go()
  const old=a.world.id
  for(let i=0;i<1050&&!a.done;i++){
   const f=a.state.foes[0]
   step(f?attack(a,a.state.p,f):zero,f?attack(b,b.state.mate,f):zero)
  }
  step()
  assert.ok(a.committed&&b.committed&&a.state.phase==='win')
  assert.equal(a.state.phase,b.state.phase)
  assert.deepEqual(a.outcome,b.outcome)
  assert.ok(a.state.p.hits>0&&a.state.mate.hits>0&&a.state.links>0)
  const save=readLog(null)
  record(save,a.duel.result())
  assert.deepEqual(save.medals,{})
  const memo=new Map(),store={getItem:k=>memo.get(k),setItem:(k,v)=>memo.set(k,v)}
  assert.deepEqual(awardPair(a.outcome,store),{ok:true,duplicate:false})
  assert.deepEqual(awardPair(b.outcome,store),{ok:true,duplicate:true})
  assert.deepEqual(readPair(memo.get(pairKey)).recent,[old])
  const reloaded=new PairMatch(hostId)
  reloaded.accept(copy(game.packet))
  assert.deepEqual(reloaded.outcome,a.outcome)
  a.again=true;step()
  assert.equal(a.world.id,old)
  b.again=true;step();step()
  assert.notEqual(a.world.id,old)
  assert.equal(b.world.id,a.world.id)
  assert.equal(a.state,null)
  assert.equal(b.state,null)
  assert.ok(game.peak<18000)
 })
}
test('A new guest cannot inherit an abandoned match or the former guest’s prize',()=>{
 const {a,go}=setup()
 go()
 const old=a.world.id
 const c=new PairMatch({id:'new',host:'host'})
 const reply={world:copy(a.world),players:[{id:'host',state:{}},{id:'new',state:{}}]}
 c.accept(reply)
 assert.equal(c.world,null)
 a.accept(reply)
 assert.notEqual(a.world.id,old)
 assert.equal(a.state,null)
 assert.ok(!isRoomWorld({})&&!isRoomWorld({...a.world,stage:3}))
})
test('An expired room stops polling before the consumer releases the battle',async t=>{
 const previous=globalThis.fetch
 let calls=0,active=true
 t.after(()=>{globalThis.fetch=previous})
 globalThis.fetch=async()=>{
  calls++
  return {ok:false,status:404,json:async()=>({error:'closed'})}
 }
 const message=await new Promise(resolve=>connect(hostId,{
  packet:()=>({state:{}}),accept:()=>assert.fail('unexpected packet'),playing(){assert.ok(active);return true},
  failed(reason){active=false;resolve(reason)}
 }))
 assert.match(message,/解散|过期/)
 assert.equal(calls,1)
})
test('Stopping an in-flight poll ignores its reply and subsequent callbacks',async t=>{
 const previous=globalThis.fetch
 let start,finish,callbacks=0
 const started=new Promise(resolve=>{start=resolve})
 t.after(()=>{globalThis.fetch=previous})
 globalThis.fetch=()=>new Promise(resolve=>{finish=resolve;start()})
 const count=()=>{callbacks++}
 const channel=connect(hostId,{packet:()=>({state:{}}),accept:count,playing:count,failed:count})
 await started
 channel.stop()
 finish({ok:true,json:async()=>({cursor:0,players:[]})})
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(callbacks,0)
})
test('A host checks receipt before closing a victorious room',()=>{
 const {a,b,go,sync}=setup()
 go()
 const s=a.state
 s.phase='win';s.foes=[];s.kills=1;s.hits=10
 sync()
 assert.ok(a.committed&&b.committed&&a.needsDelivery)
 sync()
 assert.equal(a.needsDelivery,false)
 assert.equal(isRoomWorld({...a.world,fight:{...s,links:'not-a-count'}}),false)
})
test('Repeated heavy attacks by the same duck cannot start a linked hit alone',()=>{
 const d=createDuel({mode:'elite',pair:true}),s=d.state
 s.foes[0].delay=30
 s.p.z=0;s.p.x=0
 for(let i=0;i<65;i++){
  if(!s.p.attack)d.ready('heavy')
  d.step(.04)
 }
 assert.ok(s.p.hits>2)
 assert.equal(s.mate.hits,0)
 assert.equal(s.links,0)
})
