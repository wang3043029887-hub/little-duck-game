const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const site=process.env.SITE||'http://127.0.0.1:52992'
const dir=path.join(__dirname,'results','start')
fs.mkdirSync(dir,{recursive:true})
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
 const errors=[]
 p.setDefaultTimeout(35000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 const at=s=>p.frameLocator('#meadow').locator(s)
 const cmd=id=>at('[data-cmd="'+id+'"]:visible').last()
 const shot=name=>p.screenshot({path:path.join(dir,name+'.jpg'),quality:91})
 const street=async()=>{
  await at('#loading').waitFor({state:'detached'})
  await at('#hammer-trip').waitFor()
 }
 const home=async()=>{
  assert.equal(await cmd('home').getAttribute('aria-label'),'回到小镇')
  await cmd('home').click()
  await street()
  await p.locator('.back').waitFor()
 }
 const play=async()=>{
  await p.locator('.play:enabled').waitFor()
  assert.equal(await p.locator('.play').innerText(),'Play')
  assert.equal(await p.locator('.action button').count(),1)
  await p.locator('.play').click()
  await street()
 }
 try{
  await p.goto(site+'/heya.html')
  await p.locator('.skip').click()
  await p.locator('.play:enabled').waitFor()
  await p.waitForTimeout(650)
  await shot('play')
  await play()
  for(const [width,height] of [[1280,720],[681,450],[320,568],[568,320],[390,844]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(180)
   const hammer=await at('#hammer-trip').boundingBox()
   assert(hammer.x>=0&&hammer.y>=0&&hammer.x+hammer.width<=width&&hammer.y+hammer.height<=height)
   for(const id of ['body > .farm-trip','#fair-open','#outing-open','#effects','.purse']){
    const b=await at(id).boundingBox()
    assert(!b||b.x+b.width<=hammer.x||b.x>=hammer.x+hammer.width||b.y+b.height<=hammer.y||b.y>=hammer.y+hammer.height,id+' overlaps star hammer at '+width)
   }
   await shot('town-'+width)
  }
  await at('#hammer-trip').tap()
  await cmd('mode-drill').click()
  assert(await p.locator('.back').isHidden())
  await cmd('start').tap()
  await at('#combat').waitFor()
  await shot('town-drill')
  await p.keyboard.press('j')
  await p.keyboard.press('Escape')
  await cmd('back').click()
  await cmd('sound').click()
  await home()
  await p.locator('.back').click()
  await p.locator('.ready .play').waitFor()
  assert.equal(await p.locator('.sound').getAttribute('data-muted'),'true')
  await p.setViewportSize({width:1280,height:720})
  await play()
  await at('#hammer-trip').press('Enter')
  assert.equal(await cmd('sound').getAttribute('aria-pressed'),'false')
  await cmd('sound').click()
  await home()
  assert.equal(await p.evaluate(()=>localStorage.getItem('duck-muted')),'no')
  await at('body > .farm-trip').click()
  await at('.portrait').waitFor()
  await at('[data-do="seed:berry"]:visible').click()
  await p.keyboard.press('p')
  await at('[data-do=hammer]').click()
  assert.equal(await cmd('home').getAttribute('aria-label'),'回到庄园')
  await cmd('home').click()
  await at('.portrait').waitFor()
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('heya.manor.1')).selected),'berry')
  assert.deepEqual(errors,[])
  console.log('Play only, town shortcut, five layouts, touch practice, keyboard, mute, unmute, manor and farm save OK')
 }catch(e){console.error(errors);await shot('menu-error').catch(()=>{});throw e}
 finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
