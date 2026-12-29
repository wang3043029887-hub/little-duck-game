// Fresh Playwright context only. Pass SITE and RESULTS to compare two local builds.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const site=process.env.SITE || 'http://127.0.0.1:52992'
assert(['127.0.0.1','localhost'].includes(new URL(site).hostname))
const out=process.env.RESULTS || path.join(__dirname,'results','wild-art')
fs.mkdirSync(out,{recursive:true})

async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1296,height:810},reducedMotion:'reduce'})
 page.setDefaultTimeout(120000)
 const errors=[],stats={}
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const key=k=>page.keyboard.press(k),vis=s=>page.locator(s).waitFor()
 const frames=n=>page.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)},n)
 const collected=id=>page.evaluate(id=>JSON.parse(localStorage.getItem('little-duck-outing-v1'))?.stamps.includes(id),id)
 async function reel(){
  await page.keyboard.down('f')
  await vis('.fishing[data-phase=reel]')
  let held=true
  for(let i=0;i<330;i++){
   const gap=await page.locator('.fishing').evaluate(panel=>{
    if(panel.dataset.phase!=='reel')return null
    const x=k=>parseFloat(panel.querySelector('.line-track '+k).style.left)
    return x('b')-x('i')-19
   })
   if(gap===null)break
   if(held&&gap>3){await page.keyboard.up('f');held=false}
   if(!held&&gap< -3){await page.keyboard.down('f');held=true}
   await page.waitForTimeout(65)
  }
  await page.keyboard.up('f')
  await vis('.fishing[data-phase=catch]')
 }
 async function zoom(n){
  await page.mouse.move(520,370)
  for(let i=0;i<n;i++)await page.mouse.wheel(0,-226)
  await frames(8)
 }
 async function snap(name){
  await frames(3)
  await page.screenshot({path:path.join(out,name+'.jpg'),quality:95})
  stats[name]=await page.evaluate(()=>window.frameCounts)
  console.log(name,JSON.stringify(stats[name]))
 }
 async function arrive(id,place){
  await page.goto(site+'/meadow.html?trip='+id)
  await vis('html.ready #hike:not(.walking)')
  // Read the renderer's own counters for the real game camera without moving it.
  await page.evaluate(async()=>{
   const {Scene}=await import('three')
   const after=Scene.prototype.onAfterRender
   Scene.prototype.onAfterRender=function(renderer,...args){
    after.call(this,renderer,...args)
    const {calls,triangles}=renderer.info.render
    window.frameCounts={calls,triangles}
    const {x,z}=this.children.find(o=>o.isDirectionalLight).target.position
    window.visitor={x,z}
   }
  })
  await frames(10)
  assert.match(await page.locator('#hike').getAttribute('title'),place)
  console.log('landed',id)
 }
 try{
  const only=process.argv.slice(2)
  const check=id=>!only.length || only.includes(id)
  if(check('swing')){
   await arrive('swing',/秋千/)
   await vis('.swing .mount')
   await page.click('.swing .mount')
   await vis('.swing.riding.ready')
   await key('Space')
   await snap('01-秋千')
   await zoom(3)
   await snap('02-秋千近景')
   for(let n=0;n<14&&!await collected('swing');n++){
    await vis('.swing.riding.ready');await key('Space');await frames(3)
   }
   assert(await collected('swing'))
   await key('Escape')
   await vis('.swing .mount')
  }
  if(check('boat')){
   await arrive('boat',/钓鱼湾/)
   await vis('.river-hud[data-state=board]')
   await snap('03a-岸边小桥')
   await key('e')
   await vis('.river-hud[data-state=row]')
   await frames(5)
   await snap('03-鸭鸭船')
   await zoom(3)
   await snap('04-船舷近景')
   await page.keyboard.down('d')
   await vis('.river-hud[data-state=bridge]')
   await vis('.river-hud[data-state=row]')
   await page.keyboard.up('d')
   assert(await collected('boat'))
   await key('e')
   await vis('.river-hud[data-state=board]')
  }
  if(check('pond')){
   await arrive('pond',/听泉潭/)
   await vis('.river-hud[data-state=bank]')
   await snap('05-听泉潭')
   await key('f')
   await vis('.fishing[data-phase=wait]')
   await frames(5)
   await snap('06-投竿')
   await vis('.fishing[data-phase=bite]')
   await reel()
   assert(await collected('pond'))
   await vis('.river-hud[data-state=bank]')
   await page.keyboard.down('w')
   await page.waitForFunction(()=>window.visitor.z< -29.2,null,{timeout:15000})
   await page.keyboard.up('w')
   await zoom(1)
   await snap('07-潭中近景')
  }
  if(check('bells')){
   await arrive('bells',/风铃山/)
   await vis('#festival-play')
   await snap('08-风铃山')
   await page.keyboard.down('a')
   await page.waitForFunction(()=>window.visitor.x< -1.93,null,{timeout:15000})
   await page.keyboard.up('a')
   await zoom(2)
   await snap('09-风铃近景')
   await page.click('#festival-play')
   await vis('#festival[data-game=bells]')
   for(const count of [3,4]){
    await vis('#festival .festival-keys [data-tap="0"]:enabled')
    await page.click('#festival [data-tap=hint]')
    for(let j=0;j<count;j++){
     const n=await page.locator('#festival .festival-keys .next').getAttribute('data-tap')
     await key(String(Number(n)+1))
    }
   }
   await vis('#festival [data-tap=again]')
   assert(await collected('bells'))
   await key('Escape')
   await vis('#festival-play')
   await page.setViewportSize({width:390,height:844})
   await snap('10-风铃竖屏')
   await key('c');await vis('#shutter');await key('p')
   await vis('#review[open] img')
   await page.waitForFunction(()=>document.querySelector('#review img').naturalWidth>0)
   await snap('11-山顶合照')
   await page.click('#again');await key('Escape')
  }
  assert.deepEqual(errors,[])
  assert(Object.keys(stats).length>0)
  for(const sample of Object.values(stats))assert(sample.calls>0 && sample.triangles>0)
  fs.writeFileSync(path.join(out,'render.json'),JSON.stringify(stats,null,2)+'\n')
  console.log('Stamps:',await page.evaluate(()=>JSON.parse(localStorage.getItem('little-duck-outing-v1')).stamps))
 }catch(e){
  console.error(errors)
  await page.screenshot({path:path.join(out,'error.jpg')})
  throw e
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
