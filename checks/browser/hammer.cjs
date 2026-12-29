// node checks/browser/run.cjs --hammer. Set HAMMER_ALL=1 for all three difficulties.
// Only simulated browser inputs change the game. Snapshots cannot change play state.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {setTimeout:delay}=require('node:timers/promises')
const site=process.env.SITE||'http://127.0.0.1:52992'
const dir=path.join(__dirname,'results','hammer')
const full=process.env.HAMMER_ALL==='1',errors=[]
fs.mkdirSync(dir,{recursive:true})
function pageTools(p){
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 const el=s=>p.locator(s)
 const key=k=>p.keyboard.press(k)
 const cmd=id=>el('[data-cmd="'+id+'"]:visible').last().click()
 const go=async()=>{
  await p.goto(site+'/hammer.html?check')
  await el('#load').waitFor({state:'hidden'})
  await el('#choice').waitFor({state:'visible'})
 }
 const shot=async(name,wait=160)=>{
  if(wait)await delay(wait)
  await p.screenshot({path:path.join(dir,name+'.jpg'),quality:92})
 }
 const size=(width,height)=>p.setViewportSize({width,height})
 return {el,key,cmd,go,shot,size}
}
async function practice(p){
 const {el,key,cmd,go,shot}=pageTools(p)
 const snap=()=>p.evaluate(()=>window.hammerStatus())
 const waitD=fn=>p.waitForFunction(fn,null,{timeout:7000})
 const pause=async()=>{
  await key('Escape');assert.equal((await snap()).mode,'pause')
 }
 await go();await key('ArrowRight');await key('Enter')
 assert.equal((await snap()).state.stage,1)
 await pause();await cmd('back');await cmd('prev')
 await cmd('mode-drill');await cmd('practice-still')
 await shot('still-menu')
 await key('Enter');await shot('still')
 const startZ=(await snap()).state.p.z
 await key('Shift+/')
 assert.equal((await snap()).mode,'pause')
 await key('Escape')
 // Reverse Tab from the very first element would focus the browser chrome,
 // which correctly pauses the trial. Keep focus inside the game here.
 await el('#sys [data-cmd=pause]').focus()
 await key('Shift+Tab')
 assert.equal((await snap()).mode,'play')
 assert.equal((await snap()).state.p.roll,0)
 assert.equal((await snap()).state.p.z,startZ)
 await el('#stage').focus()
 await cmd('sound');assert.equal(await el('#sys [data-cmd=sound]').getAttribute('aria-pressed'),'false')
 await cmd('sound')
 await p.mouse.move(531,314)
 await p.mouse.down({button:'left'})
 await waitD(()=>hammerStatus().state.p.link===1)
 await p.mouse.down({button:'right'})
 await p.mouse.up({button:'left'})
 await waitD(()=>hammerStatus().state.p.attack?.id==='rush')
 await shot('rush',115)
 await waitD(()=>!hammerStatus().state.p.attack)
 await delay(171)
 assert.equal((await snap()).state.hits,2)
 await p.mouse.up({button:'right'})
 assert.equal(await el('.act.held').count(),0)
 await p.keyboard.down('j');await waitD(()=>hammerStatus().state.p.link===2)
 await key('k');await waitD(()=>hammerStatus().state.p.attack?.id==='nova')
 await shot('nova',130)
 await p.keyboard.up('j')
 await waitD(()=>!hammerStatus().state.p.attack)
 await key('k')
 await waitD(()=>hammerStatus().state.p.attack?.time>.44)
 await key('j')
 await pause();const old=await snap()
 assert.equal(old.state.p.buffer,null)
 await delay(480);assert.deepEqual((await snap()).state,old.state)
 await cmd('resume');await delay(760)
 const m=await snap()
 assert.equal(m.state.p.attack,null);assert.equal(m.state.hits,old.state.hits)
 await p.keyboard.down('j');await waitD(()=>hammerStatus().state.hits>8)
 await key('Space');await waitD(()=>hammerStatus().state.p.dash>0)
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await p.keyboard.up('j')
 assert.equal((await snap()).mode,'pause')
 await cmd('back')
 await cmd('practice-phase');await cmd('next');await cmd('start')
 await waitD(()=>hammerStatus().state.hurt>0)
 const phase=await snap()
 assert.equal(phase.state.foes[0].kind,'coral');assert.equal(phase.state.foes[0].second,true);assert.equal(phase.state.p.hp,phase.state.p.max)
 await shot('half-menu',0);await pause();await cmd('back')
 await cmd('practice-coach');await cmd('start');await shot('coach')
 const end=Date.now()+26000
 while(Date.now()<end){
  const {state:s}=await snap(),{p:d,learned,marks}=s
  if(learned.length===5)break
  const haz=marks.find(h=>!h.done&&!h.used&&h.wind-h.elapsed<.16)
  if(haz&&!d.roll)await key('Space')
  else if(!d.buffer&&!d.stiff){
   if(d.charge===100)await key('l')
   else if(!learned.includes('rush')&&d.link===1||!learned.includes('nova')&&d.link===2)await key('k')
   else if(!d.attack||d.attack.time>d.attack.move.time-.125)await key('j')
  }
  await delay(33)
 }
 console.log('coach events',(await snap()).state.learned)
 await shot('coach-ok')
 assert.equal((await snap()).state.learned.length,5)
 assert.equal(await p.evaluate(()=>localStorage.getItem('little-duck-hammer-v1')),null)
 await pause();await cmd('trial')
 assert.equal((await snap()).state.mode,'journey')
 await pause();await cmd('back')
 console.log('Five lessons, mouse, keyboard and pause OK')
}
async function touchPage(p){
 const {el,go,shot,size}=pageTools(p)
 const session=await p.context().newCDPSession(p)
 const status=()=>p.evaluate(()=>window.hammerStatus())
 const point=async(id,n)=>{
  const q=await el('[data-cmd='+id+']:visible').last().boundingBox()
  return {x:Math.round(q.x+q.width*.5),y:Math.round(q.y+q.height*.5),id:n,radiusX:4,radiusY:4}
 }
 const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 const tap=id=>el('[data-cmd='+id+']:visible').last().tap()
 const start={id:1,x:70,y:707},ahead={...start,y:633}
 await go()
 await tap('mode-drill');await tap('practice-still');await tap('start')
 await p.waitForFunction(()=>hammerStatus().state?.phase==='play')
 const j=await point('light',2),dash=await point('dash',3)
 await touch('Start',start)
 await touch('Move',ahead)
 await touch('Start',ahead,j)
 await p.waitForFunction(()=>hammerStatus().state.hits>=3)
 await shot('touch-j',0)
 await touch('Start',ahead,j,dash)
 await p.waitForFunction(()=>hammerStatus().state.p.dash>0)
 await shot('touch-dash',40)
 await touch('End')
 assert.ok((await status()).state.p.roll>0)
 await p.waitForFunction(()=>!hammerStatus().state.p.attack&&!hammerStatus().state.p.dash)
 await delay(530)
 assert.equal((await status()).state.p.speed,0)
 await tap('heavy')
 await p.waitForFunction(()=>hammerStatus().state.p.attack?.move.heavy)
 await tap('pause')
 assert.equal((await status()).mode,'pause')
 await size(667,375)
 await shot('touch-pause')
 const getY=()=>el('.moves').evaluate(e=>e.scrollTop)
 const f=await el('.moves').boundingBox()
 const x=f.x+f.width*.61
 await touch('Start',{id:1,x,y:f.y+f.height*.87})
 for(let i=0;i<10;i++){
  await touch('Move',{id:1,x,y:f.y+f.height*(.86-.073*i)})
  await delay(19)
 }
 await touch('End')
 await delay(260)
 assert.ok(await getY()>20,'Help should scroll on a small screen')
 await tap('back')
 await tap('mode-boss');await tap('level-0')
 await tap('start')
 await shot('touch-charge',840)
 await tap('pause')
 await tap('back');await size(320,568)
 await tap('mode-elite');await tap('next');await shot('elite-xs')
 await tap('start');await el('#rival').waitFor();assert.equal((await status()).state.mode,'elite')
 await tap('pause');await tap('back')
 await tap('paints');await shot('paints-xs')
 await tap('close');await tap('mode-journey');await tap('prev');await shot('start-xs')
 await tap('start');await shot('journey-xs')
 await tap('pause');await tap('back')
 await tap('guide');await shot('guide-xs')
 await tap('practice');await shot('coach-xs');await tap('pause');await tap('trial')
 assert.equal((await status()).state.mode,'journey')
 console.log('Multi-touch, rotation and scrolling help OK')
}
async function fight(p){
 const {go,el,cmd,key,shot}=pageTools(p)
 const status=()=>p.evaluate(()=>window.hammerStatus())
 const root=path.resolve(__dirname,'../..')
 const {inside}=await import(require('node:url').pathToFileURL(path.join(root,'game/hammer/patterns.mjs')))
 const held=new Set()
 async function hold(keys=[]){
  const want=new Set(keys)
  for(const k of held)if(!want.has(k)){
   await p.keyboard.up(k);held.delete(k)
  }
  for(const k of want)if(!held.has(k)){
   await p.keyboard.down(k);held.add(k)
  }
 }
 const toward=(x,z)=>[
  ...(Math.abs(x)>.39?[x>0?'d':'a']:[]),
  ...(Math.abs(z)>.39?[z>0?'s':'w']:[])
 ]
 function imminent(h,p){
  if(h.elapsed<0||h.used||h.done)return false
  if(h.type==='wave')return h.elapsed>h.wind&&Math.abs(Math.hypot(p.x-h.x,p.z-h.z)-h.front)<1.21
  if(h.charge&&h.duration&&h.elapsed>=h.wind){
   const a=(h.elapsed-h.wind)/h.duration*h.length
   const x=p.x-h.x-h.dx*a,z=p.z-h.z-h.dz*a
   return x*h.dx+z*h.dz<2.8&&inside(h,p,.12)
  }
  return h.wind-h.elapsed<.145&&inside(h,p,.14)
 }
 async function duel(capture=async()=>{},limit=115,pieCheck=false){
  const t=Date.now()
  const seen=new Set()
  let last=0
  while(Date.now()-t<1000*limit){
   if(errors.length)throw Error(errors.join("\n"))
   const {state:s,mode}=await status()
   if(mode==='result'){
    await hold()
    console.log('FIN',s.mode,s.stage,s.level,s.phase,Math.round(s.elapsed*10)/10,'time',Math.round((Date.now()-t)/100)/10,'HP',s.p.hp,'combo',s.peak,'perfect',s.perfect,'broken',s.broken,'hits',s.hits,[...seen].join('/'))
    return s
   }
   if(mode==='choose'){
    await hold()
    await capture('choose',s)
    await key(pieCheck&&s.wave===0?'2':'1')
    continue
   }
   if(pieCheck&&s.wave===2){await hold();return s}
   if(mode!=='play')throw Error('Blocked '+mode)
   const {p:duck,foes,marks}=s
   if(duck.attack)seen.add(duck.attack.id)
   if(s.phase!=='play'){await hold();await delay(33);continue}
   const target=foes.sort((a,b)=>Math.hypot(a.x-duck.x,a.z-duck.z)-Math.hypot(b.x-duck.x,b.z-duck.z))[0]
   const d=Math.hypot(target.x-duck.x,target.z-duck.z)||1
   const x=(target.x-duck.x)/d,z=(target.z-duck.z)/d
   const danger=!duck.roll&&!duck.stiff&&!duck.dash&&marks.some(m=>imminent(m,duck))
   const dirs=danger?toward(z,-x):d>target.r+.786?toward(x,z):[]
   await hold(['j',...dirs])
   if(danger)await key('Space')
   else if(duck.charge===100&&!duck.dash&&!duck.buffer)await key('l')
   else if(duck.link===2&&!duck.dash&&!duck.buffer)await key('k')
   if(target.boss){
    if(target.z>duck.z&&Math.abs(target.x-duck.x)<.65&&d<=2.2)await capture('behind',s)
    if(s.slow)await capture('perfect',s)
    if(target.stun)await capture('break',s)
    if(target.stageTime)await capture('phase',s)
    if(duck.attack?.hit&&duck.attack?.id==='comet')await capture('comet',s)
    if(duck.attack?.hit&&duck.attack?.id==='nova')await capture('nova',s)
    if(duck.attack?.hit&&duck.attack?.id==='counter')await capture('counter',s)
    if(marks.some(m=>m.type==='wave'&&m.front>1.59&&!m.done))await capture('wave',s)
   } else {
    if(duck.chain>=5)await capture('crowd',s)
    if(duck.attack?.hit&&duck.attack.id==='nova')await capture('splash',s)
   }
   if(last!==s.wave){console.log('wave',s.wave,Date.now()-t);last=s.wave}
   await delay(18)
  }
  throw Error('Battle timed out')
 }
 const {stageKey,trialKey,readLog}=await import(require('node:url').pathToFileURL(path.join(root,'game/hammer/trials.mjs')))
 const rows=[]
 const getLog=async()=>readLog(await p.evaluate(k=>localStorage.getItem(k),trialKey))
 const saved=async()=>p.evaluate(k=>Object.fromEntries(Object.entries(localStorage).filter(([name])=>name!==k)),trialKey)
 await go()
 const original=await saved()
 const taken=new Set()
 await shot('start')
 await cmd('guide');await key('Escape')
 for(const level of full?[1,0,2]:[1]){
  await cmd('level-'+level)
  for(const mode of ['journey','boss','relay','elite']){
   await cmd('mode-'+mode)
   const count=mode==='relay'?1:3
   if(mode!=='relay')await key('1')
   if(mode==='relay'&&level===1)await shot('lineup')
   for(let i=0;i<count;i++){
    if(i===0)await cmd('start')
    else await cmd('forward')
    const s=await duel(async(n,s)=>{
     if(s.level!==1)return
     const tag=[mode,s.stage,n].join('-')
     if(taken.has(tag))return
     if(mode==='journey'&&!['crowd','choose','splash'].includes(n))return
     if(mode==='relay'&&n!=='phase')return
     if(mode==='elite'&&!['phase','perfect','comet'].includes(n))return
     taken.add(tag)
     await shot(tag,0)
    })
    const id=stageKey(i,mode,level)
    await shot(id)
    assert.equal(s.phase,'win',id)
    assert.equal(s.level,level)
    assert.equal(s.stage,mode==='relay'?2:i)
    assert.equal(s.mode,mode)
    if(mode==='journey')assert.deepEqual(s.picks,['strong','star'])
    if(mode==='relay')assert.equal(s.kills,3)
    if(mode==='elite'){assert.equal(s.kills,1);assert.deepEqual(s.picks,[])}
    const r=(await getLog()).medals[id]
    assert.equal(r.wins,1)
    assert.equal(r.tenths,Math.round(s.elapsed*10))
    assert.equal(r.chain,s.peak)
    assert.equal(r.perfect,s.perfect)
    rows.push({id,...r,breaks:s.broken,hearts:s.p.hp,hits:s.hits,kills:s.kills})
    fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify(rows,null,2))
   }
   await cmd('back')
  }
 }
 assert.equal(rows.length,full?30:10)
 assert.ok(rows.some(r=>r.perfect>0&&r.chain>=8&&r.breaks>0))
 await cmd('paints');await shot('colors');await cmd('paint-5')
 assert.equal((await getLog()).paint,5)
 await go();await cmd('mode-elite');await shot('elite-color')
 assert.equal((await getLog()).paint,5)
 await cmd('paints');await cmd('paint-4')
 const last=await getLog()
 assert.equal(last.paint,4)
 await go();await cmd('mode-relay')
 assert.deepEqual(await getLog(),last)
 await shot('restored')
 assert.deepEqual(await saved(),original)
 console.log(rows.length+' victories, saved times, paint and old progress OK')
 await cmd('mode-boss');await cmd('level-2');await key('3');await cmd('start')
 await el('[data-page=result][open]').waitFor({timeout:65000})
 assert.equal((await status()).state.phase,'lose')
 await shot('defeat')
 await cmd('restart')
 assert.equal((await status()).state.p.hp,6)
 await key('Escape');await cmd('back')
 assert.deepEqual(await getLog(),last)
 await cmd('level-0')
 await key('1')
 await p.evaluate(k=>{
  const set=Storage.prototype.setItem
  Storage.prototype.setItem=function(key,value){
   if(key===k)throw new DOMException('Full','QuotaExceededError')
   return set.call(this,key,value)
  }
  window.restoreStorage=()=>{Storage.prototype.setItem=set}
 },trialKey)
 await cmd('start')
 const complete=await duel()
 assert.equal(complete.phase,'win')
 await el('[data-cmd=save]').waitFor()
 await shot('retry-save')
 assert.deepEqual(await getLog(),last)
 await p.evaluate(()=>window.restoreStorage())
 await cmd('save')
 const newLog=await getLog(),id=stageKey(0,'boss',0)
 assert.equal(newLog.medals[id].wins,(last.medals[id]?.wins||0)+1)
 await cmd('back')
 assert.deepEqual(await saved(),original)
 console.log('Defeat, clean restart, quota and retry OK')
 await cmd('mode-journey');await cmd('start')
 const withPie=await duel(undefined,90,true)
 assert.equal(withPie.p.max,11)
 await key('Escape')
 for(const [width,height] of [[320,568],[480,320],[698,1024],[720,928],[744,1000],[901,600],[920,630],[922,1168],[948,632],[1024,768]]){
  await p.setViewportSize({width,height})
  const [avatar,boss]=await Promise.all([el('#face').boundingBox(),el('#foe').boundingBox()])
  assert.ok(avatar.x+avatar.width<=boss.x||avatar.y+avatar.height<=boss.y,'Overlapping status at '+width)
 }
 console.log('All 11 hearts fit beside the boss HUD')
}
async function portal(p){
 const {el,cmd,key,shot,size}=pageTools(p)
 await p.goto(site+'/manor.html?check')
 await el('#load').waitFor({state:'hidden'})
 await key('p')
 await el('[data-do=hammer]').waitFor()
 await shot('portal')
 // A temporarily inaccessible farm save must never discard the live scene.
 await p.evaluate(()=>{
  const read=Storage.prototype.getItem
  Storage.prototype.getItem=function(key){
   if(key==='heya.manor.1')throw new DOMException('Unavailable','SecurityError')
   return read.call(this,key)
  }
  window.restoreRead=()=>{Storage.prototype.getItem=read}
 })
 await el('[data-do=hammer]').click()
 await el('#save-state:visible').waitFor()
 assert.ok(p.url().includes('/manor.html'))
 await p.evaluate(()=>window.restoreRead())
 await size(360,740);await shot('portal-phone')
 await el('[data-do=hammer]').click()
 await p.waitForURL('**/hammer.html')
 await el('[data-cmd=start]').waitFor()
 assert.equal(await p.evaluate(()=>typeof window.hammerStatus),'undefined')
 await cmd('home')
 await p.waitForURL('**/manor.html')
 await el('#load').waitFor({state:'hidden'})
 await key('p')
 await el('[data-do=hammer]').waitFor()
 console.log('Manor entrance and return OK')
}
async function run(){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
 try{
  for(const suite of [portal,practice,touchPage,fight]){
   const mobile=suite===touchPage
   const page=await b.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:
    {viewport:{width:1152,height:648}})
   try{
    await suite(page)
    assert.deepEqual(errors,[])
   }catch(e){
    if(errors.length)console.error(errors)
    await page.screenshot({path:path.join(dir,'failed-'+suite.name+'.jpg')}).catch(()=>{})
    throw e
   }finally{await page.close()}
  }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
