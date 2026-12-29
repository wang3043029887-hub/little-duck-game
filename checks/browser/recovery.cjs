// Run only against the temporary test server and fresh, isolated contexts.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE
if(!['127.0.0.1','localhost'].includes(new URL(site).hostname))throw Error('Local server required')
const farm='heya.manor.1',wallet='little-duck-v1',life='little-duck-town-life-v1'
const draft='little-duck-draft-v1-florist',outing='little-duck-outing-v1'
const read=(p,k)=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),k)
const open=async(p,route)=>{
 await p.goto(site+'/'+route)
 await p.waitForSelector(route.startsWith('manor')?'.portrait':route.startsWith('meadow')?'html.ready':'#outing-open',{state:'attached'})
 if(route.startsWith('index'))await p.locator('#loading').waitFor({state:'detached'})
}
const click=(p,id)=>p.locator('[data-do="'+id+'"]:visible').last().click()
async function full(p,key){
 await p.evaluate(key=>{
  const write=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){
   if(k===key)throw new DOMException('Full','QuotaExceededError')
   return write.call(this,k,v)
  }
 },key)
}
async function simultaneous(p,ctx){
 const second=await ctx.newPage()
 await open(p,'manor.html?check')
 await open(second,'manor.html?check')
 await click(p,'goal')
 await second.waitForFunction(()=>manor.api.s.harvest===1)
 await click(second,'seed:berry')
 await p.waitForFunction(()=>manor.api.s.selected==='berry')
 const s=await read(p,farm)
 assert.equal(s.harvest,1);assert.equal(s.bag.wheat,3)
 await p.reload();await p.waitForSelector('.portrait')
 assert.equal((await read(p,farm)).selected,'berry')
 await second.close()
 await p.keyboard.press('m')
 for(let i=0;i<19;i++){
  await p.keyboard.press(i<15?'Tab':'Shift+Tab')
  assert(await p.evaluate(()=>document.getElementById('panel').contains(document.activeElement)))
 }
 await p.keyboard.press('Escape')
 await click(p,'open:party')
 await p.fill('#room-code','12345')
 const room=await p.locator('#room-code').elementHandle()
 // A pending timer invalidates the farm labels and rebuilds the HUD.
 await p.evaluate(()=>manor.api.redraw())
 assert(await room.evaluate(el=>el===document.activeElement&&el.isConnected&&el.value==='12345'))
 await click(p,'close')
 await full(p,farm)
 await click(p,'seed:corn')
 await p.waitForSelector('#save-state:visible')
 assert.equal((await read(p,farm)).selected,'berry')
}
async function failedGift(p){
 await open(p,'index.html?visit=florist')
 const act=id=>p.click('#workroom [data-action="'+id+'"]')
 await act('stem-1');await act('stem-2');await act('tie')
 await p.reload();await p.waitForSelector('[data-action=finish]')
 const state=await read(p,draft)
 await full(p,life);await act('finish')
 assert.match(await p.innerText('.room-sub'),/没有存下/)
 assert.equal(await read(p,life),null)
 assert.deepEqual(await read(p,draft),state)
 assert(!(await read(p,outing))?.stamps.includes('flowers'))
 await p.reload();await p.waitForSelector('#workroom[data-step=tie]')
 await act('finish')
 assert.equal((await read(p,life)).flowers.stems.length,2)
}
async function failedPurchase(p){
 await open(p,'index.html?visit=boutique')
 await p.waitForSelector('#store [data-item]')
 for(let i=0;i<6&&!await p.locator('#store [data-item=duckpin]').count();i++){
  await p.click('#shop .bay:has(#store) .next')
 }
 await p.click('#store [data-item=duckpin]')
 const before=await read(p,wallet)
 await full(p,wallet)
 await p.click('#buy')
 assert.deepEqual(await read(p,wallet),before)
 assert.equal(await p.innerText('#balance'),String(before.coins))
 await p.reload();await p.waitForSelector('#store [data-item]')
 assert.equal(await p.locator('#closet [data-item=duckpin]').count(),0)
}
async function noStorage(p){
 await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Denied','SecurityError')}}))
 for(const route of ['index.html','meadow.html','manor.html'])await open(p,route)
 await p.waitForSelector('#save-state:visible')
}
async function noGraphics(p){
 await p.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   return type.startsWith('webgl')?null:get.call(this,type,...args)
  }
 })
 for(const route of ['index.html','meadow.html','manor.html']){
  await p.goto(site+'/'+route)
  await p.getByRole('button',{name:'重试'}).waitFor()
 }
}
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding']})
 try{
  for(const verify of [simultaneous,failedGift,failedPurchase,noStorage,noGraphics]){
   const context=await browser.newContext({viewport:{width:1080,height:700},reducedMotion:'reduce'})
   const errors=[]
   context.on('page',page=>page.on('pageerror',e=>errors.push(e.message)))
   try{
    await verify(await context.newPage(),context)
    assert.deepEqual(errors,[])
    console.log(verify.name+' OK')
   }finally{await context.close()}
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
