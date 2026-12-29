import test from 'node:test'
import assert from 'node:assert/strict'
import {createDuel,kit,coachDodgeCue} from './hammer/duel.mjs'
import {face,inside,len,plan,radius,names} from './hammer/patterns.mjs'
import {canUse,readLog,record,stars,trialBook,trialKey,stageKey,stages,elites,eliteCount,restHearts} from './hammer/trials.mjs'

const still=()=>createDuel({mode:'drill',practice:'still'})
const atRest={x:0,z:0}
function runUntil(b,goal,limit=6,hz=60,move=atRest){
 for(let i=0;i<limit*hz&&!goal(b.state);i++)b.step(1/hz,move)
 assert.ok(goal(b.state),'Timed out near '+b.state.elapsed.toFixed(2)+'s in '+b.state.phase)
}
function strike(b,key,hz=60){
 const {p}=b.state
 assert.equal(b.ready(key),true)
 b.step(1/hz)
 const id=p.attack.id
 runUntil(b,()=>!p.attack,2,hz)
 return id
}
for(const hz of [20,30,60,120])test('All attack branches have a single impact at '+hz+' Hz',()=>{
 for(const [presses,expected] of [
  [['light','light','light'],['tap','back','sweep']],
  [['light','heavy'],['tap','rush']],
  [['light','light','heavy'],['tap','back','nova']],
  [['heavy'],['crush']]
 ]){
  const b=still()
  assert.deepEqual(presses.map(key=>strike(b,key,hz)),expected)
  assert.equal(b.state.hits,presses.length)
  assert.equal(b.state.p.chain,presses.length)
  assert.equal(b.state.foes[0].hp,240-expected.reduce((hp,id)=>hp+kit[id].power,0))
 }
})
test('Holding light chains. Misses do not charge or open finishers. Timeouts reset the combo.',()=>{
 const b=still(),{p}=b.state
 runUntil(b,s=>s.hits===6,5,60,{x:0,z:0,light:true})
 assert.equal(p.charge,54)
 runUntil(b,()=>p.chain===0,3)
 assert.equal(p.link,0)
 runUntil(b,()=>p.z>5,1.5,60,{x:0,z:1})
 assert.equal(strike(b,'light'),'tap')
 assert.equal(p.link,0)
 assert.equal(p.charge,54)
 assert.equal(strike(b,'heavy'),'crush')
 assert.equal(b.state.hits,6)
})
test('Dodge cancels ordinary attacks. Pause discards a pending move. Comet spends charge once.',()=>{
 const b=still(),{p}=b.state
 assert.equal(b.ready('comet'),false)
 b.ready('heavy');b.step(.09)
 assert.equal(b.ready('dash',{x:1,z:0}),true)
 assert.equal(p.attack,null)
 assert.equal(b.ready('dash'),false)
 assert.equal(b.ready('light'),true)
 b.release()
 runUntil(b,()=>p.roll===0)
 assert.equal(b.state.hits,0)
 assert.ok(p.x>2.4)
 runUntil(b,()=>p.x<.25,1,60,{x:-1,z:0})
 runUntil(b,()=>p.charge===100,8,60,{x:0,z:0,light:true})
 runUntil(b,()=>!p.attack)
 b.ready('comet');b.step(.09)
 assert.equal(p.charge,0)
 assert.equal(b.ready('dash'),false)
 assert.equal(b.ready('comet'),false)
 runUntil(b,()=>!p.attack)
 assert.equal(p.charge,0)
})
test('One L on the first full-charge frame survives sweep recovery but not release or dodge',()=>{
 for(const hz of [20,30,60,120])for(const cancel of ['none','release','dodge']){
  const b=still(),{p}=b.state
  runUntil(b,()=>p.charge===100,8,hz,{x:0,z:0,light:true})
  assert.equal(b.state.hits,12)
  assert.equal(p.attack.id,'sweep')
  assert.ok(b.ready('comet'))
  if(cancel==='release')b.release()
  if(cancel==='dodge')assert.ok(b.ready('dash'))
  for(let i=0;i<hz*2;i++)b.step(1/hz)
  assert.equal(p.charge,cancel==='none'?0:100)
  assert.equal(b.state.hits,cancel==='none'?13:12)
  assert.equal(p.attack,null)
 }
})
test('Rolling on the first coach cue gives a perfect dodge; walking to safety gives no cue',()=>{
 for(const hz of [20,30,60,120]){
  const b=createDuel({mode:'drill'}),s=b.state
  runUntil(b,()=>coachDodgeCue(s),4,hz)
  assert.equal(s.hits,0)
  assert.ok(b.ready('dash',{x:1,z:0}))
  assert.equal(coachDodgeCue(s),false)
  runUntil(b,()=>!s.p.dash,1,hz)
  assert.equal(s.perfect,1)
  assert.ok(s.p.counter>0)
  assert.equal(s.hits,0)
  const safe=createDuel({mode:'drill'})
  runUntil(safe,state=>state.marks.length,4,hz)
  const mark=safe.state.marks[0]
  for(let i=0;i<hz;i++){
   safe.step(1/hz,{x:1,z:0})
   assert.equal(coachDodgeCue(safe.state),false)
  }
  assert.ok(mark.done)
  assert.equal(safe.state.hurt,0)
  assert.equal(safe.state.hits,0)
 }
})
test('Only a late dodge in actual danger opens a counter, even when the roll clears the circle',()=>{
 for(const when of [.14,.46]){
  const b=createDuel({stage:2,mode:'boss'}),s=b.state,p=s.p
  runUntil(b,()=>s.marks.length&&s.marks[0].wind-s.marks[0].elapsed<when)
  b.ready('dash',{x:1,z:0})
  runUntil(b,()=>!p.dash&&s.marks[0].done)
  assert.equal(s.perfect,when===.14?1:0)
  assert.equal(s.hurt,0)
  if(when===.14){
   assert.ok(s.slow>0)
   assert.ok(p.counter>0)
   b.ready('heavy');b.step(.02)
   assert.equal(p.attack.id,'counter')
   assert.equal(p.counter,0)
  }
 }
 const safe=createDuel({stage:2,mode:'boss'})
 runUntil(safe,s=>s.marks.length&&s.marks[0].wind-s.marks[0].elapsed<.13,3,60,{x:-1,z:0})
 safe.ready('dash',{x:0,z:1})
 runUntil(safe,s=>!s.p.dash)
 assert.equal(safe.state.perfect,0)
})
test('Shared hazard shapes have round caps, a hollow wave, and fixed delayed targeting',()=>{
 const e={x:0,z:0,r:.95,boss:true},p={x:0,z:2.42}
 const [line]=plan('rush',e,p,1,0)
 assert.ok(inside(line,{x:0,z:line.length+.89}))
 assert.ok(!inside(line,{x:.99,z:1.8}))
 assert.ok(!inside(line,{x:.88,z:line.length+.91}))
 assert.ok(Math.abs(line.length-(radius-e.r))<1e-6)
 const [wave]=plan('quake',e,p,1,0)
 wave.front=2.48
 assert.equal(inside(wave,p),true)
 assert.equal(inside(wave,e),false)
 assert.equal(inside(wave,{x:0,z:2.91}),false)
 assert.equal(plan('ripple',e,p,1,1).length,2)
 for(const boss of stages)for(const [round,order] of boss.plans.entries())for(const attack of order){
  assert.ok(names[attack])
  const marks=plan(attack,e,p,.86,round)
  assert.ok(marks.length)
  for(const h of marks)assert.ok(h.wind>0&&h.delay>=0&&h.r>0&&Number.isFinite(h.x+h.z))
 }
 const b=createDuel({stage:2,mode:'boss'})
 runUntil(b,s=>s.marks.length)
 const [a,c]=b.state.marks,first=a.x
 runUntil(b,()=>c.aimed,2,60,{x:1,z:0})
 assert.notEqual(c.x,a.x)
 assert.equal(a.x,first)
 const lock=c.x
 b.step(.1,{x:1,z:0})
 assert.equal(c.x,lock)
})
test('Half-health practice, coaching and the fixed target never spend hearts or issue prizes',()=>{
 for(const practice of ['coach','still','phase']){
  const b=createDuel({practice,mode:'drill'})
  const s=b.state
  assert.equal(s.foes[0].second,practice==='phase')
  if(practice!=='still')runUntil(b,()=>s.hurt>2,14)
  runUntil(b,()=>s.hits>=40,55,60,{x:0,z:0,light:true})
  assert.equal(s.p.hp,s.p.max)
  assert.equal(s.phase,'play')
  assert.equal(s.kills,0)
  if(practice==='coach')assert.ok(s.learned.includes('sweep'))
  if(practice==='still')assert.equal(s.hurt,0)
  assert.equal(record(readLog(null),b.result()),undefined)
 }
})
test('Being knocked out blocks inputs and never grants a win',()=>{
 const b=createDuel({mode:'boss',stage:1,level:2})
 runUntil(b,s=>s.phase==='lose',32)
 const done=b.result()
 assert.equal(done.won,false)
 assert.equal(done.hurt,6)
 assert.equal(b.ready('light'),false)
 assert.equal(b.ready('dash'),false)
 assert.equal(b.pick('pie'),false)
 b.step(.12,{x:0,z:-1,light:true})
 assert.deepEqual(b.result(),done)
})
// Play using the same moves and visible hazards as the player. No health,
// victory, unlocks, or positions are injected into a run.
function play(settings,hz=60,gifts=['strong','star']){
 const events=[],order=[],swaps=[]
 const b=createDuel({...settings,event:e=>{
  events.push(e)
  if(e.type==='wave')order.push(e.stage)
 }})
 const s=b.state,p=s.p
 let pending=null
 for(let i=0;i<hz*135;i++){
  if(['lose','win'].includes(s.phase))break
  if(s.phase==='choose'){
   assert.equal(b.pick('absent'),false)
   const id=gifts[s.wave],charge=p.charge,hp=p.hp,max=p.max
   assert.ok(b.pick(id))
   assert.equal(b.pick(id),false)
   assert.equal(p.hp,id==='pie'?max+2:Math.min(max,hp+1))
   assert.equal(p.charge,id==='star'?100:charge)
  }
  if(s.mode==='relay'){
   if(s.phase==='cleared')pending={hp:p.hp,charge:p.charge,stage:s.stage}
   if(pending&&s.stage!==pending.stage){
    assert.equal(p.hp,Math.min(p.max,pending.hp+restHearts[s.level]))
    assert.equal(p.charge,pending.charge)
    assert.equal(p.chain,0)
    swaps.push(pending)
    pending=null
   }
  }
  const target=s.foes.reduce((a,e)=>!a||len(p,e)<len(p,a)?e:a,null)
  const input={x:0,z:0,light:true}
  if(target&&len(p,target)>target.r+.76)Object.assign(input,face(target.x-p.x,target.z-p.z))
  if(s.marks.some(h=>!h.done&&!h.used&&h.elapsed>=0&&(h.type==='wave'?
    h.elapsed>h.wind&&Math.abs(len(p,h)-h.front)<1.14:inside(h,p)&&h.wind-h.elapsed<.115))){
   b.ready('dash',{x:input.z,z:-input.x})
  }
  if(p.charge===100)b.ready('comet')
  else if(p.link===2)b.ready('heavy')
  b.step(1/hz,input)
  for(const a of [p,...s.foes]){
   assert.ok(Number.isFinite(a.x+a.z+a.hp))
   assert.ok(Math.hypot(a.x,a.z)<=radius-a.r+1e-6)
  }
 }
 return {s,events,order,swaps,out:b.result()}
}
for(const [i,stage] of stages.entries())for(const mode of ['journey','boss']){
 for(let level=0;level<3;level++)test(stage.name+' '+mode+' level '+level+' completes both phases',()=>{
  const {s,out,events}=play({mode,stage:i,level},[30,60,120][level])
  assert.ok(out.won)
  assert.equal(out.kills,mode==='boss'?1:1+stage.waves.flat().length)
  assert.equal(events.filter(e=>e.type==='second').length,1)
  assert.equal(events.filter(e=>e.type==='choose').length,mode==='boss'?0:2)
  assert.equal(events.filter(e=>e.type==='win').length,1)
  assert.ok(s.peak>=8)
  assert.ok(s.perfect>0)
  assert.ok(s.broken>0)
 })
}
for(let level=0;level<3;level++)test('Relay carries resources and times all three bosses at level '+level,()=>{
 const {order,swaps,out,events}=play({mode:'relay',stage:2,level})
 assert.ok(out.won)
 assert.deepEqual(order,[0,1,2])
 assert.equal(swaps.length,2)
 assert.equal(events.filter(e=>e.type==='second').length,3)
 assert.equal(out.kills,3)
 assert.equal(out.stage,2)
 assert.ok(out.seconds>22)
 const rec=readLog(null)
 assert.equal(record(rec,out).color,4)
 assert.deepEqual(Object.keys(rec.medals),['relay-'+level])
 for(let i=1;i<=4;i++)assert.ok(canUse(rec,i))
})
for(const pair of [['pie','shock'],['feather','bell']])test('Optional upgrades '+pair.join(' and '),()=>{
 const {s,out}=play({stage:2},60,pair)
 assert.ok(out.won)
 assert.deepEqual(s.picks,pair)
})
const round={won:true,mode:'journey',stage:0,level:1,chain:4,perfect:1,seconds:21.43}
test('Best time, chain, perfect and paint persist independently across runs and modes',()=>{
 const book=readLog('not JSON'),key=stageKey(0,'journey',1)
 assert.equal(stars(book.medals[key]),0)
 assert.equal(canUse(book,1),false)
 assert.equal(record(book,{...round,won:false}),undefined)
 assert.equal(record(book,round).unlocked,true)
 assert.equal(stars(book.medals[key]),2)
 const saved=record(book,{...round,chain:9,perfect:0,seconds:26})
 assert.equal(saved.faster,false)
 assert.equal(saved.unlocked,false)
 assert.equal(stars(saved.next),3)
 assert.equal(saved.next.tenths,214)
 record(book,{...round,mode:'boss'})
 record(book,{...round,level:2})
 assert.equal(Object.keys(book.medals).length,3)
 assert.equal(canUse(book,1),true)
 assert.equal(canUse(book,2),false)
 assert.equal(canUse(book,4),false)
 book.paint=4
 assert.equal(readLog(JSON.stringify(book)).paint,0)
 book.paint=1
 assert.deepEqual(readLog(JSON.stringify(book)),book)
})
test('Corrupt and unavailable storage never invent medals or wipe the farm. Retrying is safe.',()=>{
 const m=new Map([['farm','unchanged']])
 let refuse=true
 const storage={getItem:k=>m.get(k),setItem(k,v){if(refuse)throw Error('Quota');m.set(k,v)}}
 const a=trialBook(()=>storage),b=trialBook(()=>storage)
 assert.equal(a.win(round),null)
 assert.equal(canUse(a.data,1),false)
 refuse=false
 assert.ok(a.win(round))
 assert.equal(a.paint(4),null)
 assert.ok(b.win({...round,stage:2}))
 assert.ok(a.paint(1))
 b.refresh()
 assert.equal(b.data.paint,1)
 assert.equal(Object.keys(b.data.medals).length,2)
 assert.deepEqual([...m.keys()],['farm',trialKey])
 const off=trialBook(()=>{throw Error('private')})
 assert.equal(off.win(round),null)
 assert.deepEqual(off.data,readLog(null))
 assert.deepEqual(readLog('{"medals":{"oak-boss-0":{"wins":-3}},"paint":-1}'),readLog(null))
})

test('The enlarged rim is reachable, and attacks mark the new outer lane',()=>{
 for(let i=0;i<8;i++){
  const b=still(),p=b.state.p,angle=i*Math.PI/4
  const move={x:Math.cos(angle),z:Math.sin(angle)}
  // The stationary practice log is directly north of the spawn.
  if(i===6)for(let j=0;j<20;j++)b.step(1/60,{x:1,z:0})
  for(let j=0;j<240;j++)b.step(1/60,move)
  assert.ok(Math.hypot(p.x,p.z)>7.9)
  assert.ok(Math.abs(Math.hypot(p.x,p.z)+p.r-radius)<1e-5)
  const boss={x:0,z:0,r:.956,boss:true}
  const [rush]=plan('rush',boss,p,1,0)
  assert.ok(inside(rush,p))
  const seeds=plan('seeds',boss,p,1,0)
  assert.ok(seeds.slice(1).some(h=>Math.hypot(h.x,h.z)>7.7))
  assert.ok(seeds.every(h=>Math.hypot(h.x,h.z)<=radius))
 }
})

for(const [stage,rival] of elites.entries()){
 for(const level of [0,1,2])test(rival.boss+' elite duel clears both phases at '+level,()=>{
  const {out,events,s}=play({mode:'elite',stage,level},[30,60,120][level])
  assert.ok(out.won)
  assert.equal(out.kills,1)
  assert.deepEqual(s.picks,[])
  assert.equal(events.filter(e=>e.type==='second').length,1)
  assert.equal(events.find(e=>e.type==='warn')?.move,rival.plans[0][0])
  assert.ok(!events.some(e=>e.type==='choose'))
 })
}
test('Each elite has an aimed opening, its own second phase and readable warnings at the rim',()=>{
 for(const f of elites)for(const [round,order] of f.plans.entries()){
  for(const attack of order){
   assert(names[attack])
   for(let n=0;n<8;n++){
    const angle=n*Math.PI/4
    const e={x:-.7,z:2,boss:true,r:f.r},p={x:8.19*Math.cos(angle),z:8.19*Math.sin(angle)}
    const list=plan(attack,e,p,.86,round)
    assert.ok(list.length)
    for(const h of list){
     assert.ok(h.r>0&&h.wind>.5&&h.delay>=0&&Number.isFinite(h.x+h.z))
     if(h.type==='line'){
      assert.ok(h.length>0&&Math.hypot(h.x,h.z)<=radius+.0001)
      assert.ok(Math.hypot(h.x+h.dx*h.length,h.z+h.dz*h.length)<=radius+.0001)
     }
    }
   }
  }
 }
})
test('A player can switch to the first safe lane and move back once the delayed set lights up',()=>{
 const e={x:0,z:-3,boss:true,r:.8},p={x:0,z:0}
 for(const id of ['bloom','tide','axes']){
  const list=plan(id,e,p,1,0),a=list.filter(h=>!h.delay),b=list.filter(h=>h.delay)
  assert.ok(a.some(h=>inside(h,p)))
  assert.ok(!b.some(h=>inside(h,p,.22))||id==='axes')
  const lane=id==='axes'?{x:1.6,z:1.6}:id==='bloom'?{x:0,z:2.44}:{x:1.33,z:0}
  assert.ok(!a.some(h=>inside(h,lane,.22)))
  assert.ok(b.some(h=>inside(h,lane)))
  assert.ok(!b.some(h=>inside(h,{x:.1,z:id==='axes'?2.4:0},.19)))
  assert.ok(Math.min(...b.map(h=>h.delay+h.wind))>Math.max(...a.map(h=>h.wind))+.4)
 }
})
test('Elite paint requires three distinct islands. It never overwrites old boss or relay medals.',()=>{
 const log=readLog(null)
 record(log,{...round,stage:2,mode:'relay'})
 assert(!canUse(log,5))
 const elite={...round,mode:'elite'}
 for(const level of [0,1,2])assert.equal(record(log,{...elite,level}).unlocked,false)
 assert.equal(eliteCount(log),1)
 record(log,{...elite,stage:1})
 assert.equal(record(log,{...elite,stage:2,won:false}),undefined)
 assert.equal(canUse(log,5),false)
 const earned=record(log,{...elite,stage:2})
 assert.equal(earned.unlocked,true);assert.equal(earned.color,5)
 assert.equal(canUse(log,5),true)
 log.paint=5
 assert.deepEqual(readLog(JSON.stringify(log)),log)
 assert(!record(log,{...elite,stage:2}).unlocked)
 const only=readLog(null)
 record(only,elite)
 for(let i=1;i<=5;i++)assert(!canUse(only,i))
})
