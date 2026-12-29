const {chromium}=require('playwright'), assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const site=process.env.SITE
if(!['127.0.0.1','localhost'].includes(new URL(site).hostname))throw Error('Local server required')
const out=process.env.RESULTS||path.join(__dirname,'results','explore')
fs.mkdirSync(out,{recursive:true})
function picture(page){
 return async name=>{
  await page.waitForTimeout(450)
  await page.screenshot({path:path.join(out,name+'.jpg'),quality:93})
 }
}
async function gifts(browser){
 const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'})
 p.setDefaultTimeout(26000)
 const errors=[]
 const shot=picture(p)
 const act=id=>p.click('[data-action="'+id+'"]')
 const go=async url=>{await p.goto(site+'/index.html'+url);await p.locator('#loading').waitFor({state:'detached'});await p.waitForSelector('#town-map',{state:'attached'})}
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))})
 try{
  await go('');await shot('镇上邻居')
  await p.keyboard.press('n');await p.waitForSelector('#neighbor[open]');assert.equal(await p.innerText('#friend-name'),'小兔绒绒')
  await shot('绒绒')
  await p.click('#neighbor [data-trip=florist]')
  await p.waitForSelector('#workroom[data-step=flowers]')
  assert(await p.isVisible('[data-action=stem-1] .favorite'));await shot('选花')
  await act('stem-1');await act('stem-2');await act('tie');await act('ribbon-2');await act('finish')
  await act('go-post');await p.waitForSelector('[data-action=send]');await shot('寄花')
  assert.equal(await p.getAttribute('[data-action=who-0]','aria-pressed'),'true')
  await act('send')
  await p.waitForSelector('.mail-card.reply')
  assert.match(await p.innerText('.reply'),/郁金香/)
  await shot('花束回信')
  await go('');await shot('收到花束')
  await p.keyboard.press('n');await p.waitForSelector('#neighbor[open]');await shot('认出礼物')
  assert.match(await p.innerText('#neighbor p'),/郁金香/)
  await p.keyboard.press('Escape')
  await go('?visit=bakery');await act('exit')
  await p.keyboard.press('n');await p.waitForSelector('#neighbor[open]');assert.equal(await p.innerText('#friend-name'),'小熊麦麦')
  await shot('麦麦')
  await p.click('#neighbor [data-trip=bakery]');await p.waitForSelector('#workroom[data-step=mix]')
  await shot('想要的味道');await act('exit')
  await go('?visit=post');await act('exit')
  await p.keyboard.press('n');await p.waitForSelector('#neighbor[open]');await shot('梨梨');assert.equal(await p.innerText('#friend-name'),'小猫梨梨')
  await p.setViewportSize({width:320,height:568});await shot('邻居竖屏')
  assert.deepEqual(errors,[])
 }catch(e){await shot('邻居异常');throw e}finally{await p.context().close()}
}
async function wardrobe(b){
 const wallet='little-duck-v1',journal='little-duck-outing-v1'
 // A returning player with owned pieces and a completed journal.
 const initWallet={coins:3,found:[0,1,2],bowOwned:true,kittenOwned:true,daisyOwned:true,bowOn:true,kittenOn:true,daisyOn:true}
 const c=await b.newContext({viewport:{width:1150,height:742},storageState:{cookies:[],origins:[{origin:site,localStorage:[{name:wallet,value:JSON.stringify(initWallet)},{name:journal,value:JSON.stringify({stamps:['cake','flowers','mail','swing','boat','fish','peach','pond','bells'],star:true})}]}]}})
 const p=await c.newPage(),errors=[]
 p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
 p.on('console',m=>{if(!m.text().includes('ReadPixels'))console.log(m.type(),m.text().slice(0,180))});p.on('response',r=>{if(r.url().includes('/fitting'))console.log(r.status(),r.url())});const state=(key=wallet)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
 const shot=picture(p)
 const click=id=>p.click(id)
 const load=async()=>{await p.goto(site+'/index.html?visit=boutique');await p.waitForSelector('#store [data-item]')}
 try{
  await load();await click('#store [data-item=poppy]');await click('#looks-open')
  await click('[data-write="0"]')
  const s=await state();assert.deepEqual(s.looks[0],['kitten','bow','daisy','star'])
  await p.keyboard.press('Escape');await click('#try')
  await click('#closet [data-item=kitten]');await click('#closet [data-item=bow]')
  if(!await p.locator('#closet [data-item=star]').count())await click('.bay:has(#closet) .next')
  await click('#closet [data-item=star]')
  assert.equal((await state(journal)).star,false)
  await p.keyboard.press('t');await click('[data-write="1"]')
  assert.deepEqual((await state()).looks[1],['daisy'])
  await shot('保存搭配')
  await click('[data-wear="0"]')
  assert.equal((await state(journal)).star,true);assert((await state()).kittenOn)
  await load();await p.waitForTimeout(1200);await shot('换装重进')
  await p.setViewportSize({width:320,height:618});await p.waitForTimeout(560)
  await click('#looks-open');await shot('搭配小屏')
  await click('[data-wear="1"]')
  const w=await state()
  assert.equal(w.coins,3);assert(!w.poppyOwned);assert(!w.kittenOn)
  assert.equal((await state(journal)).star,false)
  await click('#looks-open');await click('[data-write="0"]')
  assert.deepEqual((await state()).looks[0],s.looks[0])
  await p.keyboard.press('Escape')
  await p.goto(site+'/manor.html?check');await p.waitForSelector('.portrait')
  console.log('Owned looks, preview isolation, re-entry and mobile fit OK')
  assert.deepEqual(errors,[])
 }catch(e){await shot('搭配异常');throw e}finally{await p.context().close()}
}
async function butterflies(b){
 const p=await b.newPage({viewport:{width:1180,height:740},reducedMotion:'no-preference'})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,160))})
 p.setDefaultTimeout(27000)
 const click=s=>p.locator(s).click(),key=k=>p.keyboard.press(k)
 const shot=picture(p)
 const load=async()=>{await p.goto(site+'/meadow.html');await p.waitForSelector('html.ready')}
 try{
  await load();await shot('蝶谷起点')
  await key('c')
  for(const id of ['lawn','grove','pool','peak']){
   if(id!=='lawn'){
    await click('#field-book');await click('[data-walk="'+id+'"]')
    await p.waitForSelector('#studio',{state:'hidden'})
    await p.waitForFunction(()=>!document.querySelector('#hike').classList.contains('walking'),null,{timeout:100000})
    console.log(id,'at',await p.getAttribute('#hike','title'))
    await key('c')
   }
   await p.waitForSelector('#field-book.spotted')
   await shot('合照-'+id)
   await key('p');await p.waitForSelector('#review img');await p.waitForSelector('#keep-shot')
   assert.match(await p.innerText('#keep-shot'),/入册/)
   await click('#keep-shot');await p.waitForSelector('#keep-shot:disabled')
   const data=await p.evaluate(id=>localStorage.getItem('little-duck-butterflies-v1-'+id),id)
   assert(data?.startsWith('data:image/jpeg;base64,'))
   console.log(id,data.length,await p.innerText('#keep-hint'))
   await shot('入册-'+id)
   await click('#again')
  }
  await load();await key('c');await key('b')
  await p.waitForSelector('#butterflies[open]')
  await p.waitForFunction(()=>[...document.querySelectorAll('#butterflies img')].filter(i=>i.naturalWidth).length===4)
  await shot('寻蝶集齐')
  await p.setViewportSize({width:320,height:610});await shot('寻蝶竖屏')
  await key('Escape')
  await p.waitForSelector('#field-book.spotted')
  await key('p');await p.waitForSelector('#keep-shot')
  await shot('合照竖屏')
  await click('#keep-shot')
  await p.waitForSelector('#keep-hint')
  assert.match(await p.innerText('#keep-shot'),/替换/)
  await click('#again');await key('Escape')
  await p.waitForSelector('#studio',{state:'hidden'})
  assert.deepEqual(errors,[])
 }catch(e){await shot('蝶谷异常');throw e}finally{await p.context().close()}
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  await gifts(browser)
  await wardrobe(browser)
  await butterflies(browser)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
