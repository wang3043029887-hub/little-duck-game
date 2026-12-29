import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games,levels,parseInvite,readFair,scoreRound,fairStore,medals,earned,complete,daylight,scenes} from './fair/rules.mjs'
import {makeDrawer,makePipes,makePairs,spin,wetTiles,rotated} from './fair/puzzles.mjs'
import {griddle,hoopGame,bubbleGame,airtime} from './fair/arcade.mjs'
import {relay} from './fair/relay.mjs'
import {makeCourse} from './fair/course.mjs'
import {petalGame,melodyGame} from './wild-festival.mjs'
import {places} from './town-life.mjs'
import {trails,trailCount,stamps,suggestedTrail,activity,rewards} from './fair/rules.mjs'
import {lots,trinkets,paints,readLot,readLots,putLots} from './fair/lots.mjs'
import {visitors,rateShot,bestShot,keepShot,photoKey} from './fair/visitors.mjs'

const random=seed=>()=>((seed=seed*16807%2147483647)/2147483647)
const range=n=>Array.from({length:n},(_,i)=>i)
const options=[0,1,2]
test('the fair covers every street stop, including the bench and the gate',()=>{
 assert.deepEqual(games.filter(x=>x.zone==='town').map(x=>x.place),places.map(p=>p.id))
 assert.equal(games.length,14)
 assert.equal(new Set(games.map(x=>x.id)).size,14)
 for(const g of games){
  assert.equal(g.goals.length,levels.length)
  for(const tier of options)assert.deepEqual(parseInvite(g.id+'.'+tier),{id:g.id,tier})
  assert(g.short.length<=2&&g.help&&g.keys)
 }
 for(const raw of ['x','../game','swing','swing.','swing.-1','swing.3','swing.00','swing.1.go','toString.0',null,{}]){
  assert.equal(parseInvite(raw),undefined)
 }
})
test('every ticket is unique, repeated wins improve only personal bests',()=>{
 const s=readFair(null)
 assert.equal(earned(s),0)
 for(const g of games){
  for(const tier of options){
   const count=earned(s)
   assert.equal(scoreRound(s,g.id,tier,400).first,true)
   assert.equal(scoreRound(s,g.id,tier,401).first,false)
   assert.equal(scoreRound(s,g.id,tier,7).improved,false)
   assert.equal(earned(s),count+1)
   assert.equal(s.best[g.id][tier],401)
  }
  assert.equal(medals(s,g.id),3)
 }
 assert.equal(complete(s),14)
 assert.equal(earned(s),42)
 assert.equal(s.runs,126)
 assert.deepEqual(readFair(JSON.stringify(s)),s)
})
test('invalid saves do not unlock a scene or inject a score',()=>{
 for(const raw of ['','{','null','true','[]'])assert.deepEqual(readFair(raw),readFair(null))
 const s=readFair(JSON.stringify({best:{other:[10,30],pairs:['5',6,-1,8],echo:9},sky:'now',scene:'stars',runs:8.5}))
 assert.equal(earned(s),1);assert.equal(s.runs,0)
 assert.equal(s.scene,'flags');assert.equal(s.sky,'evening')
 for(const [id,tier,value] of [['other',0,2],['pairs',3,10],['echo',0,0],['echo',0,NaN],['echo',0,1.5]]){
  assert.equal(scoreRound(s,id,tier,value),null)
 }
 assert.equal(earned(s),1)
})
test('saves merge across windows, rejected writes are recoverable and charge nothing',()=>{
 let raw=null,full=false
 const db=()=>({getItem(){return raw},setItem(k,v){if(full)throw Error('quota');raw=v}})
 const a=fairStore(db),b=fairStore(db)
 assert.equal(a.set('scene','bloom'),null)
 assert(a.finish('pairs',0,99));assert(a.set('sky','day'))
 assert(b.finish('stove',1,42));assert(b.set('scene','bloom'))
 a.sync()
 assert.deepEqual(b.data,a.data);assert.equal(earned(b.data),2)
 assert.equal(b.data.sky,'day')
 full=true
 assert.equal(a.finish('pairs',1,91),null)
 assert.equal(earned(a.data),2);assert.equal(a.data.runs,2)
 full=false
 assert(a.finish('pairs',1,91));assert.equal(earned(a.data),3)
 for(const [scene,,n] of scenes)assert.equal(!!a.set('scene',scene),n<=3)
 assert.equal(fairStore(()=>{throw Error('no storage')}).finish('pairs',0,400),null)
})
test('auto lighting at midnight, dawn, evening and night',()=>{
 assert.deepEqual([0,5,6,16,17,19,20,23].map(h=>daylight('auto',h)),['night','night','day','day','evening','evening','night','night'])
 assert.equal(daylight('day',1),'day')
})
test('individual stops and complete photo routes carry across existing saves and difficulty choices',()=>{
 assert.equal(trails.length,7)
 assert.deepEqual(new Set(trails.flatMap(t=>t.ids)),new Set(games.map(g=>g.id)))
 for(const trail of trails){
  const state=readFair(null)
  assert.deepEqual(trail.ids.map(id=>activity(id).zone),['town','wild','farm'])
  for(const i of [2,0,1]){
   scoreRound(state,trail.ids[i],i,3)
   scoreRound(state,trail.ids[i],i,9)
   if(i===0)assert.equal(suggestedTrail(state),trail)
   if(i!==1)assert.equal(stamps(state).length,0)
  }
  const migrated=readFair(JSON.stringify({best:state.best}))
  assert.deepEqual(stamps(migrated),[trail])
  assert.equal(trailCount(migrated,trail),3)
 }
 const state=readFair(null)
 for(const g of games)scoreRound(state,g.id,0,1)
 assert.equal(stamps(state).length,7)
})
test('trinkets occupy safe pockets instead of covering door targets',()=>{
 assert.equal(lots.length,8)
 for(const spot of lots){
  for(const door of places){
   if(Math.sign(door.x)===spot.side)assert(Math.abs(door.z-spot.z)>2.8)
  }
 }
 const stops=rewards.map(([,,n])=>n)
 assert.deepEqual([...new Set(stops)].sort((a,b)=>a-b),stops)
 assert.equal(stops.at(-1),games.length*3)
 assert.equal(paints.length,5)
 for(const {id,need} of trinkets){
  const item={id,paint:4,turn:7}
  assert.equal(readLot(item,need-1),null)
  assert.deepEqual(readLot(item,need),item)
  assert.deepEqual(readLot({id,paint:-1,turn:8},need),{id,paint:0,turn:0})
 }
 assert.deepEqual(readLots(Array(20).fill({id:'constructor',paint:4,turn:0}),42),lots.map(()=>null))
})
test('rearrangements cannot spend tickets, smuggle locked props or corrupt other locations',()=>{
 const state=readFair(null),initial=structuredClone(state.lots)
 const draft=structuredClone(initial)
 draft[0]={id:'whirl',paint:1,turn:0}
 draft[7]={id:'ferris',paint:1,turn:0}
 assert.equal(putLots(state,initial,draft,0),null)
 assert.deepEqual(state.lots,initial)
 draft[7]=null
 state.scene='classic'
 assert(putLots(state,initial,draft,0))
 assert.equal(state.scene,'flags')
 assert.deepEqual(state.lots,draft)
 draft[0].turn=9
 assert.equal(putLots(state,state.lots,draft,0),null)
 assert.equal(state.lots[0].turn,0)
 assert.equal(earned(state),0)
 assert.deepEqual(readFair(JSON.stringify(state)),state)
 assert.equal(putLots(state,initial,[],0),null)
})
test('two editors can save separate lots while overlapping edits require a fresh preview',()=>{
 let raw=null
 const storage=()=>({getItem(){return raw},setItem(k,v){raw=v}})
 const a=fairStore(storage),b=fairStore(storage)
 const old=a.data.lots
 const x=old.slice(),y=old.slice()
 x[0]={id:'whirl',paint:4,turn:3}
 y[6]={id:'whirl',paint:2,turn:0}
 assert(a.place(old,x))
 assert(b.finish('pairs',0,100))
 assert(b.place(old,y))
 assert.deepEqual(b.data.lots[0],x[0])
 assert.deepEqual(b.data.lots[6],y[6])
 const overlap=old.slice()
 overlap[6]={id:'whirl',paint:0,turn:0}
 assert.equal(a.place(old,overlap),null)
 a.sync()
 assert.deepEqual(a.data,b.data)
 assert.equal(earned(a.data),1)
})
test('all six visitors fit in a three-star crop at a reachable zoom',()=>{
 assert.equal(new Set(visitors.map(photoKey)).size,6)
 for(const v of visitors){
  assert(v.name&&v.place&&v.pose)
  const h=1.3*v.height/v.range
  assert.equal(rateShot(.05,-.03,h,true).stars,3,v.id)
  assert.equal(rateShot(.05,-.03,h,false).stars,2,v.id)
  assert.equal(rateShot(.1,.02,h,true).stars,1,v.id)
  assert.equal(rateShot(0,.28,h,true).stars,0,v.id)
 }
 for(const v of [NaN,Infinity,-Infinity,0,1])assert.equal(rateShot(0,0,v,true).stars,0)
})
test('album protects the best photo and accepts only bounded local JPEG thumbnails',()=>{
 const db=new Map(),v=visitors[0]
 const storage=()=>({getItem:k=>db.get(k),setItem:(k,d)=>db.set(k,d)})
 const url='data:image/jpeg;base64,/9j/ABCD'
 for(const jpg of ['https://example.com/bad','data:image/svg+xml;base64,/9j/ABCD',url+'"',url.repeat(9000),null]){
  assert.equal(keepShot(storage,v,3,jpg),'failed')
  db.set(photoKey(v),JSON.stringify({stars:3,jpg}))
  assert.equal(bestShot(storage,v),null)
 }
 assert.equal(keepShot(storage,v,2,url),'new')
 assert.equal(keepShot(storage,v,3,url+'ABCD'),'improved')
 assert.equal(keepShot(storage,v,2,url),'kept')
 assert.equal(keepShot(storage,v,3,url),'kept')
 assert.deepEqual(bestShot(storage,v),{stars:3,jpg:url+'ABCD'})
 assert.equal(keepShot(()=>{throw Error('denied')},v,3,url),'failed')
 assert.equal(bestShot(storage,visitors[1]),null)
})
for(const level of options){
 test('shuffled memory and input lock '+level,()=>{
  const g=makePairs(level,random(12))
  const wrong=g.cards.findIndex(k=>k!==g.cards[0])
  assert.equal(g.tap(0),'flip');assert(!g.tap(0));assert.equal(g.tap(wrong),'miss')
  assert(!g.tap(2));g.tick(.91);assert.equal(g.turned.length,0)
  for(const name of new Set(g.cards)){
   g.tap(g.cards.indexOf(name));g.tap(g.cards.lastIndexOf(name))
  }
  assert(g.done&&g.points>0);assert.equal(g.combos,[3,6,8][level])
 })
 test('1000 solvable, initially unfinished gardens '+level,()=>{
  for(let i=0;i<1000;i++){
   const g=makePipes(level,i<3?()=>[0,.5,.99][i]:random(i+1001))
   assert.equal(g.tips.length,level+2);assert(!g.done)
   assert.equal(wetTiles(g.answer,g.n,g.root).size,g.tiles.length)
   assert(!g.turn(g.root));assert(!g.turn(g.tips[0]))
   const k=g.clue(),tile=g.tiles[k]
   assert(g.turn(k,-1))
   if(!g.done){assert(g.undo());assert.equal(g.tiles[k],tile)}
   for(let m=0;m<g.tiles.length*3&&!g.done;m++){
    const j=g.clue()
    assert.equal(spin(g.tiles[j],4),g.tiles[j])
    assert(g.turn(j))
   }
   assert(g.done&&g.points>0)
  }
 })
 test('1000 connected, exactly fillable drawer sets with reversible hints '+level,()=>{
  for(let i=0;i<1000;i++){
   const g=makeDrawer(level,random(i+7))
   for(const p of g.pieces){
    let cells=p.cells
    for(let r=0;r<4;r++)cells=rotated(cells)
    assert.deepEqual(cells,p.cells)
    const seen=new Set([cells[0]])
    for(const [x,z] of seen)for(const v of cells)if(Math.abs(x-v[0])+Math.abs(z-v[1])===1)seen.add(v)
    assert.equal(seen.size,cells.length)
   }
   assert(!g.place(-1,-1))
   const old=JSON.stringify(g.board)
   g.place(...g.clue());g.undo()
   assert.equal(JSON.stringify(g.board),old)
   for(let j=0;j<g.pieces.length&&!g.done;j++){
    const hint=g.clue()
    assert(g.place(...hint))
   }
   assert(g.done&&g.points>0);assert.equal(g.count,g.pieces.length)
  }
 })
 test('each pan burns, recovers, flips and accepts only the right sauce '+level,()=>{
  const g=griddle(level,random(4))
  for(const i of range(g.pans.length))assert.equal(g.tap(i),'pour')
  assert.equal(g.tap(0),'wait')
  assert.equal(g.tick(g.seconds+.01).length,g.pans.length)
  for(let i=0;i<g.count;i++){
   const index=i%g.pans.length
   g.tap(index);g.tick(g.seconds*.6)
   assert.equal(g.tap(index),'flip');g.tick(g.seconds*.6)
   assert.equal(g.tap(index),'plate');g.pick((g.order+1)%3)
   assert.equal(g.tap(index),'sauce');g.pick(g.order)
   assert.equal(g.tap(index),'serve')
  }
  assert(g.done&&g.points>0&&!g.tap(0))
 })
 test('hoops score at landing time with a coarse or fine frame clock '+level,()=>{
  const score=dt=>{
   const g=hoopGame(level,random(22))
   for(const p of g.pegs.slice(0,g.goal)){
    assert(g.fire(g.at(p,g.time+airtime(p.z)),p.z))
    assert(!g.fire(0,0))
    assert.equal(g.flying.flight,airtime(p.z))
    while(g.flying)g.tick(dt)
    assert(p.ring);g.tick(.3)
   }
   assert(g.ended&&g.won)
   return g.points
  }
  assert.equal(score(.01),score(.2))
  const f=hoopGame(level)
  while(f.left){assert(f.fire(0,0));f.tick(1.2);f.tick(.4)}
  assert(f.ended&&!f.won&&!f.fire(0,0))
 })
 test('star targets respawn and duck targets break the streak '+level,()=>{
  const g=bubbleGame(level,random(78))
  const duck=g.boards.find(b=>b.friend),star=g.boards.find(b=>!b.friend)
  assert.equal(g.fire(...g.at(duck)),'duck')
  assert.equal(g.fire(...g.at(star)),'center')
  assert.equal(g.fire(...g.at(star)),'miss')
  assert.equal(g.combo,0)
  while(!g.ended){g.tick(1);assert.equal(g.fire(...g.at(star)),'center')}
  assert(g.won);assert(!g.fire(0,0))
 })
 test('pass gates in order, recover after an overshoot and steer to the finish '+level,()=>{
  for(let k=0;k<18;k++){
   const g=makeCourse(level,random(k+1))
   for(let j=0;j<250;j++)g.tick(.016,{x:0,z:0})
   assert.equal(g.time,0)
   for(let j=0;j<260;j++)g.tick(.016,{x:0,z:-1})
   assert.equal(g.count,1);assert(g.reverse)
   for(let i=0;i<4200&&!g.done;i++)g.tick(.016,{x:g.steer,z:g.steer?0:g.reverse?1:-1})
   assert(g.done&&g.points>0)
  }
 })
 test('relay scores only fresh harvest and mill events '+level,()=>{
  const s=relay(level)
  assert(!s.count('guest'));assert(!s.count('feed'))
  for(let i=0;i<s.products;i++)assert(s.count('mill'))
  assert(!s.count('mill'))
  for(let i=0;i<s.fields;i++){assert(!s.done);s.tick(3);assert(s.count('sickle'))}
  assert(s.done&&s.points>0&&!s.count('sickle'))
 })
 test('petal and echo challenge lengths, wrong notes and replay '+level,()=>{
  const p=petalGame(random(18),false,0,level)
  for(let i=0;i<6000&&!p.done;i++){p.aim(p.lane);p.tick(.02)}
  assert(p.done);assert.equal(p.count,[5,8,12][level])
  const g=melodyGame(random(89),false,level)
  for(let r=0;r<level+2;r++){
   const seq=g.sequence
   assert.equal(seq.length,3+level+r)
   g.listen()
   for(let t=0;t<900&&!g.manual;t++)g.tick(.02)
   assert(g.manual)
   assert.equal(g.tap((seq[0]+1)%3),'hint')
   assert.equal(g.next,seq[0])
   for(const i of seq)g.tap(i)
  }
  assert(g.done&&g.rounds===level+2)
 })
}
