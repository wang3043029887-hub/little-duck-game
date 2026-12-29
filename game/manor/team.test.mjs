import test from 'node:test'
import assert from 'node:assert/strict'
import {insideCrown,helperAtCrown,crownPoint,impactIn,waveSpeed,waveReach} from './team.mjs'

test('同一波实际踏入光圈的队友才能夺冠，旧位置和旁观者无效',()=>{
 const run={key:782,wave:3,support:false,over:false},at={x:-4.8,z:1.8}
 const player={id:'pal',where:'arena',ready:true,match:run.key,wave:3,target:{x:-4.7,y:.7,z:1.77}}
 const who=(p,r=run)=>helperAtCrown(new Map([[player.id,{...player,...p}]]),r,at)
 assert.equal(who({}),'pal')
 for(const p of [{match:781},{wave:2},{where:'farm'},{ready:false},{target:{x:-2.7,z:1.8}}])assert.equal(who(p),null)
 assert.equal(who({},{...run,over:true}),null)
 assert.equal(who({},{...run,support:true}),null)
 assert.equal(insideCrown({x:-4.8,z:3.2},at),true)
})
test('王冠只接受岛内有效坐标',()=>{
 assert.equal(crownPoint([4.8,-1.8]),true)
 for(const v of [null,{},[2],['2',2],[NaN,0],[Infinity,-Infinity],[2,3,4],[12,12]])assert.equal(crownPoint(v),false)
})
test('避让提示只计算当前落点、暴风和扩散波，单位为秒',()=>{
 const here={x:0,z:0},far={x:20,z:3}
 const aim={to:here,ttl:.37,r:1.57}
 const storm={m:{position:here},ttl:.71}
 const wave={m:{position:{x:waveSpeed,z:0}},r:waveSpeed/2}
 const scan=(p,inv,enemy)=>impactIn(p,inv,[{aim,...enemy}],[storm],[wave])
 assert.equal(scan(here,0,{}),.37)
 assert.equal(scan(here,.45,{}),.5)
 assert.equal(scan(here,.6,{}),.71)
 assert.equal(scan(here,1,{}),Infinity)
 assert.equal(scan(here,0,{stun:.6}),.5)
 assert.equal(scan(here,0,{dead:true}),.5)
 assert.equal(scan(far,0,{}),Infinity)
 assert.equal(impactIn(here,0,[],[],[{...wave,hit:true},{...wave,r:waveReach}]),Infinity)
})
