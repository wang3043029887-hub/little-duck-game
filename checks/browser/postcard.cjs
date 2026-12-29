const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {SITE}=process.env
if(!['127.0.0.1','localhost'].includes(new URL(SITE).hostname))throw Error('Local server required')
const out=process.env.RESULTS||path.join(__dirname,'results','postcard')
fs.mkdirSync(out,{recursive:true})
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
  for(const mobile of [false,true]){
   const viewport=mobile?{width:320,height:642}:{width:1366,height:768}
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,acceptDownloads:true})
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(22000)
   const click=selector=>mobile?page.tap(selector):page.click(selector)
   const file=name=>path.join(out,name+'-'+viewport.width)
   const shot=async name=>{
    await page.waitForTimeout(375)
    await page.screenshot({path:file(name)+'.jpg',quality:92})
   }
   await page.goto(SITE+'/manor.html?check')
   await page.waitForFunction(()=>window.manor?.api.net)
   const before=await page.evaluate(()=>manor.api.s.plots)
   assert.equal(await page.isVisible('.air-shortcut'),mobile)
   if(mobile){
    await shot('竖屏气球')
    await click('.air-shortcut')
    await click('#panel [data-do="track"]');await click('#panel [data-do="close"]')
    assert(await page.isVisible('.flight-list'))
    assert(!await page.isVisible('.air-shortcut'))
    await click('.flight-list [data-do="open:air"]')
    await click('#panel [data-do="track"]');await click('#panel [data-do="close"]')
    assert(await page.isVisible('.air-shortcut'))
   }
   await click('[data-do="open:settings"]')
   await click('[data-do="weather:rain"]')
   await shot('天气设置')
   if(mobile)await click('[data-do="photo"]')
   else{await page.keyboard.press('Escape');await page.keyboard.press('v')}
   await page.waitForSelector('#photo-bar:visible')
   assert(!await page.isVisible('#hud'))
   const position=await page.evaluate(()=>{
    const {x,y}=manor.V.screen(-4,.52,-3)
    return {x,y}
   })
   if(!mobile)await page.mouse.click(position.x,position.y)
   await click('[data-shot=weather]')
   await click('[data-shot=sky]')
   assert(await page.evaluate(()=>!manor.api.farm.busy&&manor.api.s.weather==='snow'&&manor.api.s.sky==='sunset'))
   if(!mobile){
    const yaw=await page.evaluate(()=>manor.api.farm.heading)
    await page.mouse.move(630,346);await page.mouse.down()
    await page.mouse.move(830,278,{steps:6});await page.mouse.up()
    assert.notEqual(await page.evaluate(()=>manor.api.farm.heading),yaw)
    await page.keyboard.press('r')
   }
   await shot('取景')
   if(mobile)await click('[data-shot="snap"]')
   else await page.keyboard.press('p')
   await page.waitForSelector('#photo-review[open] img')
   await shot('预览')
   const [photo]=await Promise.all([page.waitForEvent('download'),click('#photo-review a')])
   const target=file('庄园照片')+'.png'
   await photo.saveAs(target)
   const image=fs.readFileSync(target)
   assert(image.length>10000)
   assert.equal(image.readUInt32BE(16),viewport.width)
   assert.equal(image.readUInt32BE(20),viewport.height)
   if(mobile){
    await click('#photo-review button');await click('[data-shot=back]')
   }else{
    await page.keyboard.press('Escape');await page.keyboard.press('Escape')
   }
   assert(await page.isVisible('#hud'))
   assert.deepEqual(await page.evaluate(()=>manor.api.s.plots),before)
   await page.reload()
   await page.waitForFunction(()=>window.manor?.api.net)
   assert(await page.evaluate(()=>manor.api.s.weather==='snow'&&manor.api.s.sky==='sunset'&&!manor.api.photo.active))
   console.log('PNG download, fields untouched, saved environment',viewport)
   await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
