// Run on a disposable service or the local launcher. No test flags, injected
// victories, preloaded souvenirs or writes to the user's browser profile.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const {setTimeout:delay}=require('node:timers/promises')
const site=process.env.SITE||'http://127.0.0.1:52992'
const out=path.resolve(process.env.KEEP_OUT||path.join(__dirname,'results','keepsake-trip'))
const capture=process.env.KEEP_MOVIE==='1'
const pair='little-duck-pair-medals-v1',solo='little-duck-hammer-v1',layout='little-duck-home-shelf-v1'
const errors=[]
fs.mkdirSync(out,{recursive:true})
async function guest(browser,kind){
 const phone=kind==='portrait'
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:800},hasTouch:phone,isMobile:phone,deviceScaleFactor:phone?2:1})
 p.setDefaultTimeout(50000)
 p.on('pageerror',e=>errors.push(kind+' '+e.message))
 const game=kind==='host'?p.frameLocator('#meadow'):p
 const loc=s=>game.locator(s)
 const cmd=id=>loc('[data-cmd="'+id+'"]:visible').last()
 const tap=id=>phone?cmd(id).tap():cmd(id).click()
 const item=id=>loc('#workroom [data-action="'+id+'"]')
 const store=key=>p.evaluate(name=>JSON.parse(localStorage.getItem(name)||'null'),key)
 const shot=async name=>{await delay(370);await p.screenshot({path:path.join(out,name+'.jpg'),quality:93,scale:'css'});console.log(name)}
 const u={p,game,loc,cmd,tap,item,store,shot,state:null}
 p.on('response',async response=>{
  // Exactly one expired-room response is the expected receipt when the
  // host has just disbanded. All other network errors remain failures.
  if(u.awaitingClosure&&response.status()===404&&response.url()===site+'/api/room'&&
     response.request().postDataJSON()?.op==='sync'){
   u.awaitingClosure=false
   u.closed=response.json().catch(()=>null)
   return
  }
  if(response.status()>=400)errors.push([kind,response.url(),response.status()].join(' '))
  if(!response.url().endsWith('/api/room')||response.status()!==200)return
  try{
   const world=(await response.json()).world
   if(world?.fight)u.state=world
  }catch{}
 })
 return u
}
async function town(u){
 await u.loc('#loading').waitFor({state:'hidden'})
 await u.loc('#hammer-trip').waitFor()
}
async function home(u){
 await town(u)
 await u.loc('#town-map').click()
 await u.loc('#town-atlas [data-door=home]').click()
 await u.item('shelf').waitFor()
}
async function setup(browser){
 const a=await guest(browser,'host'),b=await guest(browser,'portrait')
 await a.p.goto(site+'/heya.html')
 await a.p.locator('.skip').click()
 assert.equal(await a.p.locator('.action button').count(),1)
 assert.equal(await a.p.locator('.play').innerText(),'Play')
 await a.p.locator('.play').click()
 await town(a)
 await a.loc('#hammer-trip').click()
 await a.tap('mode-elite')
 await a.tap('level-0')
 await a.shot('01-进镇选精英')
 await a.tap('pair')
 await b.p.goto(site+'/phone.html')
 await b.p.locator('#duo').tap()
 await b.cmd('pair-create').waitFor()
 await a.tap('pair-create')
 const pin=await a.loc('#pair-pin').innerText()
 assert.match(pin,/^[0-9]{6}$/)
 await b.loc('#pair-code').fill(pin)
 await b.tap('pair-join')
 await b.loc('#pair-pin').waitFor()
 await b.tap('pair-ready')
 await a.loc('.pair-seat[data-slot="2"][data-ready=true]').waitFor()
 await a.shot('02-队友已准备')
 assert(!await a.loc('#combat').isVisible())
 await a.tap('pair-ready')
 await Promise.all([a.loc('#rival').waitFor(),b.loc('#rival').waitFor()])
 return [a,b]
}
async function movie(u){
 if(!capture)return ()=>{}
 const file=path.join(out,'双人合击.mp4')
 fs.writeFileSync(file,'')
 let total=0
 await u.p.exposeFunction('keepClip',data=>{
  const buffer=Buffer.from(data,'base64')
  total+=buffer.length
  fs.appendFileSync(file,buffer)
 })
 const frame=u.p.frames().find(f=>f.url().includes('/hammer.html'))
 await frame.evaluate(()=>{
  const stream=document.querySelector('#stage').captureStream(30)
  const recorder=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.4d401f',videoBitsPerSecond:5200000})
  let pending=Promise.resolve()
  recorder.ondataavailable=e=>{
   if(!e.data.size)return
   pending=pending.then(async()=>{
    let bytes=new Uint8Array(await e.data.arrayBuffer()),s=''
    for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
    await window.keepClip(btoa(s))
   })
  }
  const ended=new Promise((resolve,reject)=>{
   recorder.onerror=e=>reject(e.error)
   recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());pending.then(resolve,reject)}
  })
  window.stopClip=()=>{recorder.stop();return ended}
  recorder.start(800)
 })
 return async()=>{
  await frame.evaluate(()=>window.stopClip())
  assert(total>100000)
  console.log('Video bytes',total)
 }
}
async function fight(a,b){
 const both=[a,b]
 const held=[new Set(),new Set()],pressed=[0,0],last=[-1,-1]
 const until=Date.now()+170000
 async function play(u,i){
  const w=u.state,s=w?.fight
  if(!s||s.phase!=='play'||w.hold||w.countdown||s.elapsed===last[i])return
  last[i]=s.elapsed
  const self=i?s.mate:s.p,mate=i?s.p:s.mate
  const foe=mate.hp?s.foes[0]:mate
  if(!foe||!self.hp)return
  const x=foe.x-self.x,z=foe.z-self.z,d=Math.hypot(x,z)
  const keys=u.p.keyboard,wanted=[]
  if(d>(mate.hp?1.82:1.21)){
   if(Math.abs(x)>.38*d)wanted.push(x>0?'d':'a')
   if(Math.abs(z)>.38*d)wanted.push(z>0?'s':'w')
  }
  for(const k of held[i])if(!wanted.includes(k)){await keys.up(k);held[i].delete(k)}
  for(const k of wanted)if(!held[i].has(k)){await keys.down(k);held[i].add(k)}
  if(s.elapsed-pressed[i]>.21&&(!self.attack||self.attack.time>=self.attack.move.time-.2)){
   // The second player uses touch for skills and keyboard movement in this test.
   if(i){
    // Tap the moving button at its current screen position. Waiting for the
    // charged comet animation to become still would block the other player.
    const skill=u.cmd(self.charge>=100?'comet':'heavy')
    if(await skill.isVisible()&&await skill.isEnabled({timeout:250}).catch(()=>false)){
     const box=await skill.boundingBox({timeout:250}).catch(()=>null)
     if(box)await u.p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
    }
   }else await keys.press(self.charge>=100?'l':'k')
   pressed[i]=s.elapsed
  }
 }
 const stop=await movie(a)
 let linked=false,half=false
 while(Date.now()<until){
  assert(!errors.length,errors.join('\n'))
  const s=a.state?.fight
  if(s&&['win','lose'].includes(s.phase))break
  await Promise.all(both.map(play))
  if(!linked&&s?.links){linked=true;await a.shot('03-双星合击')}
  if(!half&&s?.foes[0]?.second){half=true;await b.shot('04-同场竖屏')}
  await delay(72)
 }
 for(const [i,u] of both.entries())for(const k of held[i])await u.p.keyboard.up(k)
 await stop()
 await Promise.all(both.map(u=>u.loc('dialog[open][data-page=pair-result]').waitFor()))
 const s=a.state.fight
 console.log('Same round',s.phase,s.elapsed.toFixed(1),'seconds',s.links,'links',s.p.hits,s.mate.hits,'hits')
 assert.equal(s.phase,'win')
 assert(s.p.hits>0&&s.mate.hits>0&&s.links>0)
 assert.equal(a.state.id,b.state.id)
 const medal=await a.store(pair)
 assert.deepEqual(medal,await b.store(pair))
 assert.equal(medal.recent.length,1)
 assert.equal(medal.bests['lily-0'],Math.round(s.elapsed*10))
 for(const u of both)assert.equal(await u.store(solo),null)
 await a.cmd('pair-collect').waitFor()
 await a.shot('05-双方首胜')
 await b.shot('06-竖屏奖励')
 await delay(650)
}
async function showAndSave(a,b){
 // Both players can visit the saved prize. Cancelling keeps the room alive.
 await a.tap('pair-collect')
 await a.cmd('pair-visit').waitFor()
 await a.tap('pair-cancel')
 await a.cmd('pair-collect').waitFor()
 const hostFirst=process.env.KEEP_HOST_FIRST==='1'
 if(hostFirst){
  // If the host goes home before the guest, the room closes but the guest
  // should still be able to take their own saved prize straight home.
  await a.tap('pair-collect')
  b.awaitingClosure=true
  await a.tap('pair-visit')
  await b.loc('dialog[open][data-page=pair-ended]').waitFor()
  assert.deepEqual(await b.closed,{error:'房间不存在或已解散'})
  assert.equal(await b.p.evaluate(()=>sessionStorage.getItem('little-duck-hammer-session-v1')),null)
  console.log('Host left first, guest received one expired-room reply and released the room')
  await b.shot('06a-房主先离开')
  assert.equal(await b.cmd('pair-follow').count(),1,'missing guest shortcut after a committed win')
  await b.tap('pair-follow')
 }else{
  await b.tap('pair-collect')
  await b.tap('pair-visit')
 }
 await b.item('pick-lily').waitFor()
 assert.equal(await b.item('pick-lily').getAttribute('aria-pressed'),'true')
 await b.shot('06b-队友直达收藏')
 const guestMedal=await b.store(pair)
 assert.equal(guestMedal.recent.length,1)
 assert.equal(await b.store(solo),null)
 await b.p.close()
 if(!hostFirst){
  await a.tap('pair-collect')
  await a.tap('pair-visit')
 }
 await a.item('pick-lily').waitFor()
 assert.equal(await a.item('pick-lily').getAttribute('aria-pressed'),'true')
 await a.shot('07-小窝收到纪念品')
 await a.item('cw').click()
 await a.item('smaller').click()
 await a.p.keyboard.press('ArrowRight')
 const saved=await a.store(layout)
 assert.equal(saved.lily.slot,1)
 assert.equal(saved.lily.turn,1)
 assert.equal(saved.lily.size,95)
 await a.shot('08-换位与转动')
 await a.item('done').click()
 await a.item('exit').click()
 await a.loc('#outing-open').click()
 await a.loc('[data-page="4"]').click()
 await a.loc('[data-pin=hammer].hanging').waitFor()
 await a.loc('[data-case]').click()
 for(const [label,num] of Object.entries({pairs:1,wins:0,keepsakes:1,placed:1}))
  assert.equal(await a.loc('[data-total="'+label+'"] b').innerText(),String(num))
 await a.shot('09-旅行箱')
 const file=a.p.waitForEvent('download')
 await a.loc('[data-export]').click()
 const bytes=fs.readFileSync(await (await file).path())
 assert(!/room|token|recent|heya\.profile|hammer-session|quality-v1/.test(bytes.toString()))
 return {bytes,saved}
}
async function importFresh(browser,{bytes,saved}){
 const c=await guest(browser,'copy')
 await c.p.goto(site+'/index.html')
 await town(c)
 await c.loc('#outing-open').click()
 await c.loc('[data-case]').click()
 const file=c.p.waitForEvent('filechooser')
 await c.loc('[data-import]').click()
 await (await file).setFiles({name:'小牙存档.json',mimeType:'application/json',buffer:bytes})
 await c.loc('[data-replace]').waitFor()
 await c.shot('10-新浏览器核对')
 await c.loc('[data-replace]').click()
 await c.loc('#stamp-note:visible').waitFor()
 await home(c)
 assert.deepEqual(await c.store(layout),saved)
 assert.equal(await c.store(solo),null)
 await c.shot('11-新浏览器小窝')
 await c.item('exit').click()
 await c.loc('#outing-open').click()
 await c.loc('[data-case]').click()
 await c.loc('[data-previous]').click()
 await c.loc('[data-replace]').click()
 await c.loc('#stamp-note:visible').waitFor()
 await town(c)
 assert.equal(await c.store(layout),null)
 assert.equal(await c.store(pair),null)
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='win32'?['--enable-gpu','--use-angle=d3d11']:[]})
 try{
  const [a,b]=await setup(browser)
  await fight(a,b)
  const copy=await showAndSave(a,b)
  await importFresh(browser,copy)
  assert.deepEqual(errors,[])
  console.log('Play, dual win, separate solo record, home shelf, transfer, restore passed')
 }catch(e){
  for(const [i,context] of browser.contexts().entries())for(const page of context.pages()){
   await page.screenshot({path:path.join(out,'failure-'+i+'.jpg'),quality:86,timeout:5000}).catch(()=>{})
  }
  throw e
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
