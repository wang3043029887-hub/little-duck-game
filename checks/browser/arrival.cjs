// Hold only the character request in an isolated test tab. The game, animation
// clock and scene initialization all run normally when the request is released.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs')
const base=process.env.SITE||'http://127.0.0.1:52992'
async function check(browser){
 const assert=require('node:assert/strict')
 const errors=[]
 const target=process.env.ARRIVAL_OUT||path.join(__dirname,'results','arrival')
 fs.mkdirSync(target,{recursive:true})
 for(const [route,name] of [['index.html','麦芽街'],['meadow.html?from=gate','山野'],['manor.html','庄园'],['hammer.html','星锤']]){
  const q=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
  q.on('pageerror',e=>errors.push(e.message))
  q.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  let open,seen
  const gate=new Promise(resolve=>open=resolve),pending=new Promise(resolve=>seen=resolve)
  await q.route('**/assets/duck.glb*',async r=>{seen(true);await gate;await r.continue()})
  await q.goto(base+'/'+route,{waitUntil:'domcontentloaded'})
  assert(await Promise.race([pending,q.waitForTimeout(14000).then(()=>false)]),route)
  const screen=q.locator('.arrival')
  await screen.waitFor()
  await q.waitForTimeout(420)
  const shot=tag=>q.screenshot({path:path.join(target,tag+'.jpg'),quality:93})
  const one=async(width,height)=>{
   await q.setViewportSize({width,height});await q.waitForTimeout(90)
   const ok=await screen.evaluate(el=>{
    const {width,height}=el.getBoundingClientRect()
    const p=el.querySelector('progress')
    return {fit:Math.abs(width-innerWidth)<1&&Math.abs(height-innerHeight)<1&&p.getBoundingClientRect().bottom<innerHeight&&el.querySelector('img').getBoundingClientRect().top>=0,
    anim:el.getAnimations({subtree:true}).length,value:p.value,max:p.max,src:el.querySelector('img').naturalWidth,
    label:el.getAttribute('aria-label')}
   })
   assert(ok.fit&&ok.src&&ok.label&&ok.anim===0,route+JSON.stringify(ok))
   if(width===1280){
    console.log(route,ok.value,ok.max)
    if(['index.html','meadow.html?from=gate'].includes(route))assert(ok.value>0&&ok.value<ok.max)
   }
   if([1280,390].includes(width))await shot(name+'-'+width)
  }
  try{for(const [w,h] of [[1280,800],[320,568],[390,844],[568,320]])await one(w,h)}
  finally{open()}
  await screen.waitFor({state:'hidden'})
  await q.waitForTimeout(180)
  await q.close()
 }
 assert.deepEqual(errors,[])
 console.log('Four entry screens, four sizes each, progress, reduced motion, GLB restored and scene entered without errors')
 for(const [route,asset] of [['index.html','town.js'],['meadow.html?from=gate','game.js'],['manor.html','manor/main.js'],['hammer.html','hammer/play.js']]){
  const page=await browser.newPage({viewport:{width:320,height:568}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/'+asset+'*',r=>r.abort('failed'),{times:1})
  await page.goto(base+'/'+route)
  const retry=page.getByRole('button',{name:'重试'})
  await retry.waitFor()
  assert.equal(await page.locator('.arrival').count(),0)
  assert.equal(await page.locator('[role=alert]').count(),1)
  await retry.click()
  await page.waitForLoadState()
  await page.locator('.arrival').waitFor({state:'hidden'})
  await page.waitForSelector('canvas',{state:'visible'})
  assert.equal(await retry.count(),0)
  await page.close()
 }
 assert.deepEqual(errors,[])
 console.log('Four interrupted scene loads recovered with the retry button')
}
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{await check(browser)}finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
