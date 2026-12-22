import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pendulum,fishingGame,fishTypes} from './wild-play.mjs'
import {elevation,hillside,paths,stops,makeWalks} from './wild-trails.mjs'

function advance(game,seconds){
  for(let i=0;i<seconds*60;i++)game.tick(1/60)
}

test('a bite needs a fresh press, then alternating tension and slack',()=>{
  for(const pond of [false,true])for(const roll of [.1,.9]){
    const game=fishingGame(()=>roll)
    game.press(pond)
    advance(game,1)
    game.press(pond)
    assert.equal(game.phase,'wait')
    advance(game,2)
    assert.equal(game.phase,'bite')
    game.press(pond)
    for(let i=0;i<55&&game.active;i++){
      if(game.strain<game.target)game.press(pond)
      else game.release()
      advance(game,.1)
    }
    assert.equal(game.phase,'catch')
    assert.equal(game.result.name,fishTypes[(pond?2:0)+(roll>.5?1:0)].name)
    assert.ok(game.result.coins>=1&&game.result.coins<=3)
    assert.equal(game.active,false)
    advance(game,4)
    assert.equal(game.result,null)
  }
})
test('missed bites and continuous pulling give no reward, retry is possible',()=>{
  const game=fishingGame(()=>.2)
  game.press()
  advance(game,5)
  assert.equal(game.phase,'miss')
  game.press()
  advance(game,2)
  game.press()
  advance(game,4)
  assert.equal(game.phase,'miss')
  assert.equal(game.result,null)
  game.press()
  game.reset()
  assert.equal(game.active,false)
})
test('pumping near the centre increases the amplitude with a safe limit',()=>{
  const swing=pendulum()
  swing.pump()
  const v=swing.speed
  swing.pump()
  assert.equal(swing.speed,v)
  let high=0
  for(let i=0;i<1200;i++){
    if(swing.ready)swing.pump()
    swing.tick(1/60)
    high=Math.max(high,Math.abs(swing.angle))
  }
  assert.ok(high>.65&&high<1)
  advance(swing,30)
  assert.ok(Math.abs(swing.angle)<.12)
})
test('flat park and river edges, walkable rising paths, connected stops',()=>{
  const center=x=>-12+.65*Math.sin(x*.39)
  for(let x=-40;x<40;x+=.5)assert.equal(elevation(x,center(x)),-.045)
  assert.equal(hillside(.9,2),-.045)
  assert.ok(hillside(.9,-46)>8)
  for(const path of paths)for(let i=1;i<path.length;i++){
    const [u,v]=path[i-1], [x,z]=path[i]
    assert.ok(Math.abs(hillside(x,z)-hillside(u,v))<Math.hypot(x-u,z-v)*.95)
  }
  const walks=makeWalks(center)
  walks.block(3.46,-3.75,.84)
  for(const a of Object.values(stops))for(const b of Object.values(stops)){
    const route=walks.route(a,b)
    assert.deepEqual(route.at(-1),[b.x,b.z])
    for(const [x,z] of route)if(Math.abs(z-center(x))<2.43)assert.ok(Math.abs(x-.9)<.81)
  }
})
