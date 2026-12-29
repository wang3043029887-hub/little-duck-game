// SITE points to a complete local game. Use --full for all six hardware runs.
// The portrait runs emulate touch and a 3x screen, never a physical handset.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const base=process.env.SITE||'http://127.0.0.1:52992'
const out=path.resolve(process.env.PHONE_OUT||path.join(__dirname,'results','phone'))
fs.mkdirSync(out,{recursive:true})
const all=process.argv.includes('--full')
const failures=[]
function observe(page){
 page.setDefaultTimeout(40000)
 page.on('pageerror',e=>failures.push(e.message))
 page.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url())})
}
async function checkShare(browser){
 // Every URL, including icons and modules, is intercepted and fulfilled
 // from the local server. Do not listen on a LAN or touch the OS clipboard.
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 observe(page)
 const origin='http://192.168.38.22:52993'
 await page.route('**/*',async route=>{
  const req=new URL(route.request().url())
  if(req.origin!==origin){await route.abort();throw Error('unexpected origin')}
  const res=await page.request.get(base+req.pathname+req.search)
  await route.fulfill({response:res})
 })
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{async writeText(value){window.lastCopied=value}}})
  document.execCommand=()=>false
 })
 const url=origin+'/phone.html',find=s=>page.locator(s)
 await page.goto(url+'?pair=123456#ignored')
 await find('#code').waitFor()
 assert.equal(await find('#address').textContent(),url)
 assert.equal(await find('#connection').textContent(),'同网试玩')
 assert.equal(await find('#code').getAttribute('viewBox'),'0 0 37 37')
 assert((await find('#code path').getAttribute('d')).split('M').length>300)
 assert.equal(await find('#expand').isVisible(),false)
 assert.equal(await find('#sample').isVisible(),false)
 await find('#copy').click()
 assert.equal(await page.evaluate(()=>window.lastCopied),url)
 await page.setViewportSize({width:320,height:568})
 await find('#expand').waitFor()
 assert.equal(await find('#code').isVisible(),false)
 await find('#expand').click()
 assert.equal(await find('#code').isVisible(),true)
 assert.equal(await find('#expand').getAttribute('aria-expanded'),'true')
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320)
 await page.evaluate(()=>{navigator.clipboard.writeText=()=>Promise.reject(new Error('blocked'))})
 await find('#copy').click()
 assert.equal(await page.evaluate(()=>getSelection().toString()),url)
 await find('#expand').click()
 assert.equal(await find('#code').isVisible(),false)
 await page.setViewportSize({width:844,height:390})
 await find('#code').waitFor()
 assert.equal(await find('#expand').isVisible(),false)
 await page.close()
 console.log('Intercepted private address on loopback only: QR, copy fallback, fold and rotate OK')
}
async function checkHub(browser){
 const page=await browser.newPage()
 observe(page)
 const el=s=>page.locator(s)
 const snapshot=name=>page.screenshot({path:path.join(out,name+'.jpg'),quality:92})
 await page.goto(base+'/phone.html')
 await el('[data-render=auto]').waitFor()
 for(const [width,height] of [[320,568],[390,844],[667,375],[768,820],[1024,690],[1280,800]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(120)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.equal(await el('.links a').count(),2)
  if([390,1280].includes(width))await snapshot('入口-'+width)
 }
 assert(!await el('#code').isVisible())
 await el('[data-render=auto]').press('ArrowRight')
 assert.equal(await el('[aria-pressed=true]').getAttribute('data-render'),'eco')
 await page.evaluate(()=>{
  const set=Storage.prototype.setItem
  Storage.prototype.setItem=function(key,v){
   if(key==='little-duck-quality-v1')throw Error('storage disabled')
   return set.call(this,key,v)
  }
 })
 await el('[data-render=clear]').click()
 await el('#measure').click()
 await page.frameLocator('#field iframe').locator('canvas[data-quality-scene=town][data-quality-mode=clear]').first().waitFor()
 await page.keyboard.press('Escape')
 assert.equal(await el('#field iframe').count(),0)
 await el('#duo').click()
 await el('[data-cmd=pair-create]').waitFor()
 assert.equal(await el('[data-cmd=mode-elite]').count(),1)
 assert.equal(await el('#stage').getAttribute('data-quality-mode'),'eco')
 await snapshot('双人入口')
 await page.goto(base+'/index.html')
 await el('#loading').waitFor({state:'hidden'})
 await el('.drag-view').click()
 await el('[data-render=clear]').click()
 await el('canvas[data-quality-mode="clear"]').first().waitFor()
 assert.equal(await el('[data-render=clear]').getAttribute('aria-pressed'),'true')
 await snapshot('小镇画质')
 await page.setViewportSize({width:320,height:568})
 await el('.drag-view').click().catch(()=>{})
 if(!await el('#turn-settings').isVisible())await el('.drag-view').click()
 await el('[data-render=auto]').click()
 await el('canvas[data-quality-mode=auto]').first().waitFor()
 const bounds=await el('#turn-settings').boundingBox()
 assert(bounds.x>=0&&bounds.y>=0&&bounds.width+bounds.x<=321&&bounds.y+bounds.height<=569,JSON.stringify(bounds))
 await snapshot('小镇画质-竖屏')
 await page.close()
 console.log('Hub, cancellation, duo shortcut, six layouts and in-game quality controls OK')
}
async function sample(browser,type,mode){
 const touch=type==='模拟触屏'
 const viewport=touch?{width:390,height:844}:{width:1280,height:800}
 const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?3:1,acceptDownloads:true})
 observe(page)
 const tag=type+'-'+mode,el=s=>page.locator(s)
 await page.goto(base+'/phone.html')
 const driver=await page.evaluate(()=>{
  const gl=document.createElement('canvas').getContext('webgl2')
  if(!gl)return ''
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  const name=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return name
 })
 assert(driver)
 const press=async s=>touch?el(s).tap():el(s).click()
 await press('[data-render='+mode+']')
 const snapshot=()=>page.evaluate(()=>[Object.entries(localStorage).sort(),Object.entries(sessionStorage).sort()])
 if(mode==='auto')await page.evaluate(()=>{
  // A legacy stamp will normally be upgraded on entry. A measurement must
  // neither upgrade it nor delete the tab's pending, deliberately invalid room.
  localStorage.setItem('little-duck-outing-v1','{"stamps":["cake"]}')
  sessionStorage.setItem('little-duck-hammer-session-v1','expired')
 })
 const previous=await snapshot()
 await press('#measure')
 await el('#report:visible').waitFor({timeout:270000})
 assert.deepEqual(await snapshot(),previous,tag+' wrote to the save during measurement')
 const result=await el('.result h3').count()
 assert.equal(result,4,await el('#report').innerText())
 assert.equal(await el('#field iframe').count(),0)
 await page.screenshot({path:path.join(out,tag+'.jpg'),quality:94,scale:'css'})
 const pending=page.waitForEvent('download')
 await press('#download')
 const item=await pending,raw=fs.readFileSync(await item.path(),'utf8')
 const sample=JSON.parse(raw)
 assert(!/profile|token|address|userAgent|nickname|secret|room|code|http:/i.test(raw))
 assert.equal(sample.mode,mode)
 assert.equal(sample.release,(await page.evaluate(()=>document.documentElement.dataset.release)))
 assert.equal(sample.width,viewport.width)
 assert.deepEqual(sample.rows.map(s=>s.scene),['town','wild','manor','hammer'])
 for(const row of sample.rows){
  assert(row.avg>0&&row.frames>0&&row.p95>=0&&row.w>0&&row.h>0&&row.ms>=6500&&row.load>0&&row.trend.length>0,JSON.stringify(row))
  assert.equal(row.mode,mode)
 }
 fs.writeFileSync(path.join(out,tag+'.json'),raw)
 console.log(tag,driver,sample.rows.map(row=>[row.name,row.avg,row.p95,row.w,row.h]))
 await page.close()
 return {type,mode,driver,rows:sample.rows}
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='win32'?['--enable-gpu','--use-angle=d3d11']:[]})
 try{
  if(!process.argv.includes('--measure-only')){await checkShare(browser);await checkHub(browser)}
  if(!process.argv.includes('--layout-only')){
   const log=[]
   for(const type of all?['电脑','模拟触屏']:['电脑']){
    for(const mode of all?['auto','clear','eco']:['auto'])log.push(await sample(browser,type,mode))
   }
   if(all)for(const a of log.find(s=>s.type==='模拟触屏'&&s.mode==='auto').rows){
    const pixels=mode=>{
     const r=log.find(s=>s.type==='模拟触屏'&&s.mode===mode).rows.find(s=>s.scene===a.scene)
     return r.w*r.h
    }
    assert(pixels('auto')<=pixels('clear')&&pixels('eco')<=pixels('auto'),a.scene)
   }
   fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(log,null,2))
  }
  assert.deepEqual(failures,[])
  console.log('Phone entry passed')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
