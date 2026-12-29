// Continue the shipping test from its actual farm. The helper never fires.
// The crown alone must count as a contribution and pay out just once.
const assert=require('node:assert/strict')
module.exports=async function flightParty(host,guest,click,shot){
 const select=async(page,hero)=>{
  await click('open:hero',page);await click('hero:'+hero,page);await click('close',page)
 }
 await select(host,'frost')
 await select(guest,'bloom')
 await click('open:workshop');await click('toy:soda');await click('obtain:soda:buy');await click('close')
 await host.keyboard.press('g');await click('net:create')
 await host.waitForFunction(()=>manor.api.net.code)
 const code=await host.evaluate(()=>manor.api.net.code)
 await guest.keyboard.press('g');await guest.fill('#room-code',code)
 await click('net:join',guest)
 await guest.waitForFunction(()=>manor.api.net.guest&&manor.api.s.weather==='snow')
 await click('net:ready',guest);await click('close',guest)
 await host.waitForFunction(()=>[...manor.api.net.peers.values()].some(p=>p.ready))
 await click('close')
 await host.keyboard.press('p')
 await host.waitForFunction(()=>manor.api.ui.opened==='portal')
 await click('start')
 await guest.waitForFunction(()=>manor.api.arena?.stats?.synced)
 const aim=()=>host.evaluate(()=>{
  const {api,V}=manor
  const enemies=api.arena.enemies.filter(e=>!e.dead)
  enemies.sort((a,b)=>a.p.distanceTo(V.player.position)-b.p.distanceTo(V.player.position))
  return enemies.map(e=>V.screen(e.p.x,e.p.y+e.rad*.88,e.p.z))
    .find(p=>p.visible&&p.x>6&&p.y>6&&p.x<innerWidth-6&&p.y<innerHeight-6)
 })
 let firing=false
 const release=async()=>{if(firing){await host.mouse.up();firing=false}}
 for(let i=0;i<380;i++){
  const [sheet,wave,skill,energy]=await host.evaluate(()=>{
   const {api}=manor,s=api.arena.stats
   return [api.ui.opened,s.wave,s.cool,s.special]
  })
  if(sheet==='prize')break
  if(sheet==='perk'){
   await release()
   await click('perk:'+(wave===1?'quicker':'big'))
   await guest.waitForFunction(w=>manor.api.arena.stats.wave===w,wave+1)
   continue
  }
  if(await host.locator('.crown-guide:visible').count()){
   await release()
   await guest.waitForSelector('.crown-guide:visible')
   await shot('协同夺冠',guest)
   await guest.keyboard.press('c')
   await host.waitForFunction(()=>manor.api.arena.stats.crowns.length>0)
   assert.equal(await host.evaluate(()=>manor.api.arena.stats.crowns[0]),await guest.evaluate(()=>manor.api.net.id))
   await guest.waitForFunction(()=>manor.api.arena.stats.contributed&&manor.api.arena.stats.special===100)
   continue
  }
  if(energy>=100)await host.keyboard.press('q')
  if(skill<=0)await host.keyboard.press('e')
  const target=await aim()
  if(target){
   await host.mouse.move(target.x,target.y)
   if(!firing){await host.mouse.down();firing=true}
  }else{
   await release();await host.mouse.down({button:'middle'})
   await host.mouse.move(810,330,{steps:3});await host.mouse.up({button:'middle'})
  }
  await host.waitForTimeout(85)
 }
 await release()
 await guest.waitForFunction(()=>manor.api.ui.opened==='prize')
 assert(await host.evaluate(()=>manor.api.arena.stats.won&&manor.api.s.bag.gem===2))
 assert(await guest.evaluate(()=>manor.api.arena.stats.balls===0&&manor.api.s.bag.gem===1))
 await shot('夺冠奖励',guest)
 await click('home',guest);await click('home')
 await guest.keyboard.press('g');await click('net:leave',guest)
 await guest.waitForFunction(()=>!manor.api.net.connected&&manor.api.s.weather==='clear')
 await host.keyboard.press('g');await click('net:leave')
 await guest.reload();await guest.waitForFunction(()=>window.manor?.api.net)
 assert(await guest.evaluate(()=>manor.api.s.bag.gem===1&&manor.api.s.air.trips===0&&manor.api.s.weather==='clear'))
 console.log('A guest with no shots recovered the crown, broke the shield and collected one prize')
}
