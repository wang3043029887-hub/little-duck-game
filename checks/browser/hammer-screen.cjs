// Exercise both players with real keydown/keyup events, no room or saved profile.
// The read-only ?check hook supplies positions, never actions or scores.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const site=process.env.SITE||'http://127.0.0.1:52992'
const out=path.resolve(process.env.SCREEN_OUT||path.join(__dirname,'results','hammer-screen'))
const pairKey='little-duck-pair-medals-v1',soloKey='little-duck-hammer-v1'
const ids=['lily','tide','aries']
const seats=[
 ['a','d','w','s','g','h'],
 ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','k','l']
]
async function play(browser){
 fs.mkdirSync(out,{recursive:true})
 const p=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[],rooms=[],wins=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/room'))rooms.push(r.method())})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 const loc=q=>p.locator(q),cmd=a=>loc('[data-cmd="pair-'+a+'"]:visible').last()
 const tap=a=>cmd(a).click(),press=k=>p.keyboard.press(k),status=()=>p.evaluate(()=>window.hammerStatus().state)
 const snap=name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:92})
 const logs=()=>p.evaluate(([k,s])=>({pair:JSON.parse(localStorage.getItem(k)),solo:localStorage.getItem(s)}),[pairKey,soloKey])
 const held=new Set()
 async function hold(key,on){
  if(held.has(key)===on)return
  if(on){held.add(key);await p.keyboard.down(key)}
  else{held.delete(key);await p.keyboard.up(key)}
 }
 async function fight(stage){
  await press('f')
  assert.equal(await cmd('seat0').getAttribute('aria-pressed'),'true')
  if(!stage)await snap('01-同屏准备')
  await press('j')
  await loc('#combat.shared-play:visible #screen-keys:visible').waitFor()
  await loc('#pair-count').waitFor({state:'hidden'})
  if(!stage){
   await press('Escape')
   await cmd('resume').waitFor()
   const before=(await status()).elapsed
   for(const [width,height] of [[320,355],[320,568],[412,344],[580,360],[768,460],[1280,800]]){
    await p.setViewportSize({width,height})
    const keys=await loc('#screen-keys>div').evaluateAll(bars=>bars.map(el=>{
     const {x,right,y,bottom}=el.getBoundingClientRect()
     return {x,right,y,bottom,overflow:el.scrollWidth-el.clientWidth}
    }))
    assert.equal(keys.length,2)
    assert.ok(keys.every(r=>r.x>=0&&r.right<=width&&r.y>=0&&r.bottom<=height&&!r.overflow))
    assert.ok(keys[0].right<=keys[1].x||keys[0].bottom<=keys[1].y)
   }
   await tap('leave');await tap('cancel')
   await cmd('resume').waitFor()
   assert.equal((await status()).elapsed,before)
   await tap('resume')
   await loc('dialog[open]').waitFor({state:'hidden'})
   await loc('#pair-count').waitFor({state:'hidden'})
  }
  const end=Date.now()+110000,previous=[-1,-1]
  let s,taken=false
  while(Date.now()<end){
   s=await status()
   if(s.phase==='win'||s.phase==='lose')break
   if(s.countdown||!s.foes.length){await p.waitForTimeout(40);continue}
   for(const [i,q] of [s.p,s.mate].entries()){
    const keys=seats[i],ally=i?s.p:s.mate
    const target=ally.hp?s.foes[0]:ally
    const dx=target.x-q.x,dz=target.z-q.z
    const moving=!!q.hp&&Math.hypot(dx,dz)>(ally.hp?1.78:1.2)
    for(const [n,d] of [-dx,dx,-dz,dz].entries())await hold(keys[n],moving&&d>.48)
    if(q.hp&&!q.dash&&!q.attack&&s.elapsed-previous[i]>.1){
     previous[i]=s.elapsed
     await press(keys[q.charge>=100?5:4])
    }
   }
   if(!taken&&s.links>0){
    taken=true
    await snap('0'+(stage*2+2)+'-'+ids[stage]+'-合击')
   }
   await p.waitForTimeout(26)
  }
  for(const k of [...held])await hold(k,false)
  assert.equal(s?.phase,'win','Final phase on '+ids[stage])
  assert.ok(s.links&&s.p.hits&&s.mate.hits)
  await loc('dialog[open][data-page="pair-result"]').waitFor()
  if(stage===2){
   await cmd('retry').waitFor()
   assert.equal((await logs()).pair.recent.length,2)
   await tap('leave');await tap('cancel');await tap('retry')
  }
  await cmd('collect').waitFor()
  const {pair,solo}=await logs()
  assert.equal(solo,null)
  assert.equal(pair.recent.length,stage+1)
  assert.equal(pair.bests[ids[stage]+'-1'],Math.round(s.elapsed*10))
  wins.push({island:ids[stage],seconds:+s.elapsed.toFixed(1),links:s.links,hits:[s.p.hits,s.mate.hits]})
  console.log('Shared keyboard',wins.at(-1))
  await snap('0'+(stage*2+3)+'-'+ids[stage]+'-胜利')
 }
 try{
  await p.goto(site+'/hammer.html?from=town&pair=open&check')
  await tap('screen')
  await tap('seat1')
  assert.equal(await cmd('seat1').getAttribute('aria-pressed'),'true')
  await tap('sright')
  assert.equal(await cmd('seat1').getAttribute('aria-pressed'),'false')
  await tap('sleft')
  await press('f')
  await tap('slevel')
  assert.equal(await cmd('seat0').getAttribute('aria-pressed'),'false')
  await tap('slevel');await tap('slevel')
  for(let i=0;i<3;i++){
   if(i){await tap('again');await tap('sright')}
   if(i===2)await p.evaluate(key=>{
    const write=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
     if(k===key){
      Storage.prototype.setItem=write
      throw new DOMException('Storage full','QuotaExceededError')
     }
     return write.call(this,k,v)
    }
   },pairKey)
   await fight(i)
  }
  await tap('collect')
  await loc('#workroom[data-step="shelf"]').waitFor()
  for(const id of ids){
   const item=loc('#workroom [data-action="pick-'+id+'"]')
   await item.waitFor()
   assert.equal(await item.isEnabled(),true)
   if(id==='aries')assert.equal(await item.getAttribute('aria-pressed'),'true')
  }
  await snap('08-三岛收藏')
  assert.deepEqual(rooms,[])
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(out,'wins.json'),JSON.stringify(wins,null,2)+'\n')
  console.log('Shared keyboard, pause, retry, shelf and separate solo save passed')
 }catch(e){
  await snap('diagnostic').catch(()=>{})
  console.error('Errors',errors,'room requests',rooms)
  throw e
 }finally{await p.context().close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11']})
 try{await play(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
