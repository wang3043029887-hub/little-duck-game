// Run 'node checks/browser/hammer-pair.cjs' on a disposable local server.
// Optional SITE and PAIR_OUT let the integration suite provide its own port
// and evidence directory. Two clean Chrome profiles use the ordinary page.
// The only observations outside the visible UI are existing room replies
// and saved results. Never inject combat state or write a score.
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const fs=require('node:fs')
const path=require('node:path')
const net=require('node:net')
const {setTimeout:delay}=require('node:timers/promises')
const root=path.resolve(__dirname,'../..')
const out=path.resolve(process.env.PAIR_OUT||path.join(__dirname,'results/hammer-pair'))
const solo='little-duck-hammer-v1',pair='little-duck-pair-medals-v1'
const storageKey='little-duck-hammer-session-v1'
let site,server,browser
const errors=[],details=[]
const both=(a,b,fn)=>Promise.all([fn(a),fn(b)])
async function wait(fn,message,ms=30000){
 const start=Date.now()
 while(Date.now()-start<ms){
  if(await fn())return
  if(errors.length)throw Error(errors.join('\n'))
  await delay(80)
 }
 throw Error(message+' timed out ('+ms+' ms)')
}
async function setupSite(){
 if(process.env.SITE)return process.env.SITE.replace(/\/+$/,'')
 const s=net.createServer().listen(0,'127.0.0.1')
 await once(s,'listening')
 const port=s.address().port
 await new Promise(resolve=>s.close(resolve))
 server=spawn(process.platform==='win32'?path.join(root,'runtime/python.exe'):'python3',
  ['-I','-B','-X','utf8','launch.py','--port',String(port),'--no-browser'],{cwd:root,windowsHide:true,stdio:'ignore'})
 const url='http://127.0.0.1:'+port
 await wait(()=>fetch(url+'/api/manor').then(r=>r.ok).catch(()=>false),'isolated server')
 return url
}
async function user(name,mobile=false,guest=false){
 const c=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:960,height:580},
  hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1})
 const p=await c.newPage()
 const el=s=>p.locator(s)
 const btn=id=>el('[data-cmd="'+id+'"]:visible').last()
 const cmd=id=>mobile?btn(id).tap():btn(id).click()
 const room=id=>cmd('pair-'+id)
 const store=k=>p.evaluate(k=>localStorage.getItem(k),k)
 const modal=n=>el('dialog[open][data-page=pair-'+n+']')
 const u={name,p,c,el,btn,cmd,room,store,modal,mobile,guest,received:0,bytes:0}
 p.setDefaultTimeout(45000)
 p.on('pageerror',e=>errors.push(name+' '+e.stack))
 p.on('response',async r=>{
  if(!r.url().endsWith('/api/room')){
   if(r.status()>=400)errors.push(name+' '+r.status()+' '+r.url())
   return
  }
  if(r.status()>=400)return
  try{
   const response=await r.json()
   if(!response.players)return
   u.received++
   if(!response.world)return
   u.world=response.world
   u.bytes=Math.max(u.bytes,Buffer.byteLength(JSON.stringify(u.world)))
  }catch{}
 })
 u.shot=async title=>{await delay(140);await p.screenshot({path:path.join(out,title+'.jpg'),quality:92});console.log('captured',title)}
 u.go=async()=>{
  await p.goto(site+'/hammer.html'+(guest?'':'?from=town'))
  await btn('mode-elite').waitFor()
  assert.equal(await p.evaluate(()=>typeof window.hammerStatus),'undefined')
  u.before=await store(solo)
  await cmd('mode-elite')
  await cmd('pair')
 }
 return u
}
async function make(a,b){
 await both(a,b,u=>u.go())
 await a.shot('01-组队')
 await a.room('create')
 const code=await a.el('#pair-pin').textContent()
 assert.match(code,/^\d{6}$/)
 await a.shot('02-建房')
 await b.el('#pair-code').fill('011')
 await b.p.keyboard.press('Enter')
 await b.el('#pair-error').waitFor()
 await b.el('#pair-code').fill(code)
 await b.room('join')
 await b.el('#pair-pin').waitFor()
 await wait(()=>a.world?.guest,'waiting for both members')
 const check=u=>u.p.evaluate(key=>{
  const s=JSON.parse(sessionStorage.getItem(key))
  return {id:s.id,role:s.host===s.id,private:!location.href.includes(s.token)&&!JSON.stringify(localStorage).includes(s.token)}
 },storageKey)
 const [mine,theirs]=await both(a,b,check)
 assert.ok(mine.private&&theirs.private&&mine.role&&!theirs.role&&mine.id!==theirs.id)
 console.log('Two distinct profiles, no credentials in URLs or localStorage')
 return code
}
async function launch(a,b,stage){
 await b.room('ready')
 await a.el('.pair-seat[data-slot="2"][data-ready=true]').waitFor()
 if(!stage)await a.shot('03-准备')
 assert.equal(await b.el('#combat').isVisible(),false)
 await a.room('ready')
 await both(a,b,u=>u.el('#rival').waitFor())
 await wait(()=>[a,b].every(u=>u.world?.fight?.stage===stage&&!u.world.hold&&u.world.countdown===0),'both in arena',90000)
 assert.equal(await a.el('#rival').textContent(),['铃兰卫士','潮汐蜂后','星环角兽'][stage])
 assert.equal(await b.el('#pair-local').getAttribute('data-slot'),'2')
 assert.equal(await a.el('#pair-local').getAttribute('data-slot'),'1')
 console.log('Fight',stage,'started')
}
async function reconnect(a,b){
 await a.p.keyboard.press('Escape')
 await both(a,b,u=>u.modal('pause').waitFor())
 const t=a.world.fight.elapsed
 await delay(640)
 assert.ok(Math.abs(a.world.fight.elapsed-t)<.42)
 await a.room('resume')
 await wait(()=>!a.world.hold&&!a.world.countdown&&a.world.fight.elapsed>t,'resume')
 const id=a.world.id
 await b.c.setOffline(true)
 try{
  await a.modal('pause').waitFor()
  await a.shot('04-短断网')
  await delay(460)
  const frozen=a.world.fight.elapsed
  await delay(530)
  assert.equal(a.world.fight.elapsed,frozen)
 }finally{await b.c.setOffline(false)}
 await wait(()=>a.world.id===id&&!a.world.hold&&!a.world.countdown&&a.world.fight.elapsed>t,'recover',60000)
 await both(a,b,u=>u.modal('pause').waitFor({state:'hidden'}))
 // Recover the host after a reload with no local snapshot injection.
 const elapsed=a.world.fight.elapsed
 await a.p.reload()
 await a.el('#rival').waitFor()
 await wait(()=>a.world.id===id&&!a.world.hold&&a.world.fight.elapsed>elapsed,'host restored published world',60000)
 console.log('Manual pause, interrupted Wi-Fi and host page reload restored the same battle')
}
async function driver(u,stage){
 const keyboard=u.p.keyboard
 const arrows=new Set()
 let coord=null,lastSkill=0,contact=false,lastTime=0
 const fingers=u.mobile?await u.c.newCDPSession(u.p):null
 const send=(type,points)=>fingers.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points})
 const toward=async(dx,dz)=>{
  if(u.mobile){
   const start={x:75,y:670,id:1}
   if(!dx&&!dz){
    if(contact)await send('End',[])
    contact=false;coord=null;return
   }
   if(!contact){await send('Start',[start]);contact=true}
   coord={x:75+dx*51,y:670+dz*51,id:1}
   return send('Move',[coord])
  }
  const want=new Set([...(Math.abs(dx)>.42?[dx>0?'d':'a']:[]),...(Math.abs(dz)>.42?[dz>0?'s':'w']:[])])
  for(const key of arrows)if(!want.has(key)){await keyboard.up(key);arrows.delete(key)}
  for(const key of want)if(!arrows.has(key)){await keyboard.down(key);arrows.add(key)}
 }
 const press=async kind=>{
  if(!u.mobile)return keyboard.press({dash:'Space',heavy:'k',comet:'l',light:'j'}[kind])
  const r=await u.btn(kind).boundingBox()
  if(!r)return
  const existing=coord?[coord]:[]
  await send('Start',[...existing,{x:r.x+r.width/2,y:r.y+r.height/2,id:2}])
  await send('End',[])
  coord=null;contact=false
 }
 async function tick(){
  const s=u.world.fight
  if(!s||s.phase!=='play'||s.elapsed===lastTime||u.world.countdown||u.world.hold)return
  lastTime=s.elapsed
  const me=u.guest?s.mate:s.p,friend=u.guest?s.p:s.mate
  if(me.hp<=0)return toward(0,0)
  const f=friend.hp?s.foes[0]:friend
  if(!f)return
  const x=f.x-me.x,z=f.z-me.z,d=Math.hypot(x,z)||1
  if(d>(friend.hp?1.95:1.31))await toward(x/d,z/d)
  else await toward(0,0)
  if(lastSkill===0&&stage===1&&!me.roll){await press('dash');lastSkill=s.elapsed;return}
  if(s.elapsed-lastSkill>.14&&(!me.attack||me.attack.time>=me.attack.move.time-.20)){
   await press(me.charge>=100?'comet':'heavy')
   lastSkill=s.elapsed
  }
 }
 return {tick,end:()=>toward(0,0)}
}
async function fight(a,b,stage){
 const [one,two]=await both(a,b,u=>driver(u,stage))
 let event=false,middle=false,last=-100
 const start=Date.now()
 while(Date.now()-start<200000){
  if(errors.length)throw Error(errors.join('\n'))
  const s=a.world.fight
  if(s.phase==='win'||s.phase==='lose')break
  if(s.elapsed-last>5){
   last=s.elapsed
   console.log('Fighting',s.stage,s.elapsed.toFixed(1),s.foes[0]?.hp||0,s.p.hp,s.mate.hp,s.links,'hits',s.p.hits,s.mate.hits,'ack',a.world.ack)
  }
  await Promise.all([one.tick(),two.tick()])
  if(!event&&s.links>0){
   event=true
   await a.shot('05-合击-'+stage)
  }
  if(!middle&&s.foes[0]?.second){
   middle=true
   await b.shot('06-队友视角-'+stage)
  }
  await delay(77)
 }
 await Promise.all([one.end(),two.end()])
 await both(a,b,u=>u.modal('result').waitFor())
 const s=a.world.fight
 assert.equal(s.phase,'win')
 assert.equal(b.world.fight.phase,'win')
 assert.ok(s.p.hits>0&&s.mate.hits>0&&s.links>0)
 assert.equal(a.world.id,b.world.id)
 assert.equal(s.elapsed,b.world.fight.elapsed)
 assert.ok(a.bytes<25*1024&&b.bytes<25*1024)
 details.push({stage,level:s.level,seconds:+s.elapsed.toFixed(1),host:s.p.hits,partner:s.mate.hits,
  assists:s.links,perfect:s.perfect,breaks:s.broken,maxBytes:Math.max(a.bytes,b.bytes)})
 console.log('Defeated',JSON.stringify(details.at(-1)))
}
async function awards(a,b,stage){
 if(!stage){
  await b.btn('pair-retry').waitFor()
  await b.shot('07-保存失败')
  await b.p.evaluate(()=>{Storage.prototype.setItem=window.allowPairSave})
  await b.room('retry')
 }
 await both(a,b,u=>u.btn('pair-again').waitFor())
 await a.shot('08-双人结算-'+stage)
 const id=a.world.id
 for(const u of [a,b]){
  const log=JSON.parse(await u.store(pair))
  assert.equal(log.recent.filter(k=>k===id).length,1)
  assert.ok(log.bests[['lily','tide','aries'][stage]+'-1'])
  assert.equal(await u.store(solo),u.before)
 }
 if(!stage){
  const before=await b.store(pair)
  await b.p.reload()
  await b.modal('result').waitFor()
  assert.match(await b.modal('result').innerText(),/已领取/)
  assert.equal(await b.store(pair),before)
  await b.shot('09-重新打开结算')
  console.log('Storage failure, retry, repeated completion and original single-player saves verified')
 }
}
async function leave(u){
 await u.room('leave')
 await u.room('confirm')
 await u.btn('pair').waitFor()
 assert.equal(await u.p.evaluate(k=>sessionStorage.getItem(k),storageKey),null)
}
async function sessions(a,b){
 const code=await make(a,b)
 for(let stage=0;stage<3;stage++){
  if(stage){
   const id=a.world.id
   await both(a,b,u=>u.room('again'))
   await both(a,b,u=>u.modal('room').waitFor())
   await a.room('next')
   await wait(()=>b.world?.stage===stage&&a.world?.stage===stage,'stage changed')
   assert.notEqual(a.world.id,id)
  }
  await launch(a,b,stage)
  if(!stage){
   await reconnect(a,b)
   // Deny precisely the reward write. Only the game creates the save.
   await b.p.evaluate(k=>{
    const original=Storage.prototype.setItem
    window.allowPairSave=original
    Storage.prototype.setItem=function(name,data){
     if(name===k)throw new DOMException('Quota','QuotaExceededError')
     return original.call(this,name,data)
    }
   },pair)
  }
  await fight(a,b,stage)
  await awards(a,b,stage)
 }
 await leave(b)
 await a.room('again')
 await a.modal('room').waitFor()
 await b.cmd('pair')
 await b.el('#pair-code').fill(code)
 await b.room('join')
 await b.modal('room').waitFor()
 await leave(a)
 await b.modal('ended').waitFor()
 await b.shot('10-房间解散')
 await b.room('leave')
 await both(a,b,u=>u.cmd('home'))
 await a.p.waitForURL('**/index.html?from=hammer')
 await b.p.waitForURL('**/manor.html')
 console.log('Guest left, rejoined, host closed room and both returned to correct entrance')
}
async function main(){
 fs.mkdirSync(out,{recursive:true})
 site=await setupSite()
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding',
  '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
 const a=await user('host'),b=await user('partner',true,true)
 try{
  await sessions(a,b)
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(out,'matches.json'),JSON.stringify(details,null,2)+'\n')
  console.log('PASS 3 standard pair challenges, separate profiles, keyboard and touch')
 }catch(e){
  console.log('Errors',errors)
  for(const u of [a,b]){
   console.log(u.name,'responses',u.received,'phase',u.world?.fight?.phase,'hold',u.world?.hold,'timer',u.world?.countdown)
   console.log((await u.p.locator('body').innerText({timeout:3000}).catch(()=>'')).slice(-380))
   await u.shot('failed-'+u.name).catch(()=>{})
  }
  throw e
 }
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
 await browser?.close()
 if(server?.exitCode===null)server.kill()
})
