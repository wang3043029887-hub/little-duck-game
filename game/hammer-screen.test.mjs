import {test} from 'node:test'
import assert from 'node:assert/strict'
import {SameScreen,seats,startSeat} from './hammer/same-screen.mjs'
import {inside} from './hammer/patterns.mjs'
import {elites,readLog,record} from './hammer/trials.mjs'
import {awardPair,readPair,pairKey} from './souvenirs.mjs'

const start=(stage=0,level=1)=>{
 const game=new SameScreen({stage,level})
 for(let i=0;i<30&&game.world.countdown>0;i++)game.tick(.1)
 assert.ok(game.driving)
 return game
}
test('Shared keyboard directions and held attacks remain on their side',()=>{
 const g=start()
 assert.equal(startSeat('KeyF'),0)
 assert.equal(startSeat('KeyJ'),1)
 assert.equal(startSeat('Escape'),-1)
 assert.equal(new Set(seats.flatMap(row=>Object.values(row))).size,16)
 for(const code of ['KeyW','KeyA','ArrowDown','ArrowRight','KeyJ'])g.keyboard(code,true)
 const a=g.read(0),b=g.read(1)
 assert.equal(a.x,-b.x);assert.equal(a.z,-b.z)
 assert.ok(Math.abs(Math.hypot(a.x,a.z)-1)<1e-6)
 assert.ok(a.z<0&&b.z>0&&!a.light&&b.light)
 assert.equal(g.keyboard('KeyP',true),false)
 g.resetInput()
 assert.deepEqual(g.read(0),{x:0,z:0,light:false})
 assert.deepEqual(g.read(1),g.read(0))
 assert.equal(g.state.mate.buffer,null)
})
test('Independent dodges, pause and no stale key after focus loss',()=>{
 const g=start()
 g.keyboard('Space',true)
 assert.ok(g.state.p.dash&&!g.state.mate.dash)
 g.keyboard('NumpadEnter',true)
 assert.ok(g.state.mate.dash)
 g.resetInput();g.paused=true
 const prev=JSON.stringify(g.state)
 for(let i=0;i<150;i++){g.keyboard('KeyF',true);g.tick(.04)}
 assert.equal(JSON.stringify(g.state),prev)
 g.paused=false
 g.keyboard('KeyF',true,true)
 assert.equal(g.read(0).light,false)
 assert.equal(g.read(1).light,false)
})
test('Shared countdown ignores taps and leaves room membership alone',()=>{
 const g=new SameScreen({stage:0,level:0})
 g.keyboard('KeyG',true);g.keyboard('KeyK',true)
 assert.equal(g.state.p.buffer,null)
 assert.equal(g.state.mate.buffer,null)
 g.paused=true;g.tick(.06);assert.equal(g.world.countdown,2.4)
 assert.equal(g.committed,false)
 assert.equal(g.local,true)
})
function steer(game,slot,q,enemy){
 const map=seats[slot]
 const dx=enemy.x-q.x,dz=enemy.z-q.z
 const moving=Math.hypot(dx,dz)>1.78
 for(const [dir,delta] of Object.entries({left:-dx,right:dx,up:-dz,down:dz})){
  game.keyboard(map[dir],moving&&delta>.48)
 }
 const warning=game.state.marks.some(h=>!h.done&&h.wind-h.elapsed>0&&h.wind-h.elapsed<.15&&inside(h,q,.1))
 if(warning&&q.hp&&!q.roll&&!q.dash&&!q.stiff){
  game.keyboard(map.dash,true);game.keyboard(map.dash,false)
 }
 if(!q.attack&&!q.dash&&q.hp){
  const key=q.charge>=100?map.comet:map.heavy
  game.keyboard(key,true);game.keyboard(key,false)
 }
}
for(const [stage,boss] of elites.entries())for(const level of [0,1,2]){
 test(boss.boss+' shared keyboard '+level+' · assisted win, one souvenir and no single-player score',()=>{
  const g=start(stage,level)
  for(let t=0;t<1680&&!g.done;t++){
   const s=g.state
   if(s.foes[0]){steer(g,0,s.p,s.foes[0]);steer(g,1,s.mate,s.foes[0])}
   g.tick(.04)
  }
  assert.equal(g.state.phase,'win')
  assert.ok(g.committed&&g.state.links>0&&g.state.p.hits>0&&g.state.mate.hits>0)
  const solo=readLog(null)
  record(solo,g.duel.result())
  assert.deepEqual(solo.medals,{})
  const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
  assert.deepEqual(awardPair(g.outcome,storage),{ok:true,duplicate:false})
  assert.deepEqual(awardPair(g.outcome,storage),{ok:true,duplicate:true})
  const best=readPair(map.get(pairKey))
  assert.equal(best.bests[boss.id+'-'+level],Math.round(10*g.state.elapsed))
  assert.deepEqual(best.recent,[g.world.id])
 })
}
