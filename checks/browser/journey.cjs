const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const site=process.env.SITE||'http://127.0.0.1:52992'
const out=process.env.JOURNEY_OUT||path.join(__dirname,'results','journey')
fs.mkdirSync(out,{recursive:true})
async function main(){
 const opts={channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']}
 const a=await chromium.launch(opts),b=await chromium.launch(opts),errors=[]
 async function single(browser){
  const p=await browser.newPage({viewport:{width:1280,height:800},acceptDownloads:true,hasTouch:true})
  p.setDefaultTimeout(35000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  return p
 }
 const original=await single(a),copy=await single(b)
 const visit=async p=>{await p.goto(site+'/index.html');await p.waitForSelector('#outing-open')}
 async function open(p){
  await p.locator('#outing-open').click()
  await p.locator('[data-case]').click()
  await p.locator('[data-export]').waitFor()
 }
 const shot=(name,p=copy)=>p.screenshot({path:path.join(out,name+'.jpg'),quality:94})
 const put=async buffer=>{
  const wait=copy.waitForEvent('filechooser')
  await copy.locator('[data-import]').tap()
  await (await wait).setFiles({name:'小牙存档.json',mimeType:'application/json',buffer})
 }
 const apply=async()=>{
  await copy.click('[data-replace]')
  await copy.waitForSelector('#stamp-note:visible')
  await copy.waitForSelector('#outing-open')
 }
 const value=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k)
 const wallet='little-duck-v1',profile='heya.profile.1'
 try{
  await visit(original)
  await original.evaluate(async()=>{
   const db=localStorage
   const {slot,fresh}=await import('./manor/rules.mjs')
   const {trialKey,record,readLog}=await import('./hammer/trials.mjs')
   const {fairKey,readFair,scoreRound}=await import('./fair/rules.mjs')
   const {butterflyKey}=await import('./butterfly-photos.mjs')
   const {photoKey,visitors}=await import('./fair/visitors.mjs')
   const {freshCake}=await import('./cake-design.mjs')
   const fair=readFair(null),trial=readLog(null)
   scoreRound(fair,'pairs',0,20)
   record(trial,{stage:1,mode:'boss',level:1,won:true,seconds:100})
   const canvas=document.createElement('canvas');canvas.width=12;canvas.height=12
   canvas.getContext('2d').fillRect(2,2,7,7)
   const jpg=canvas.toDataURL('image/jpeg')
   db.setItem(butterflyKey(1),jpg)
   db.setItem(photoKey(visitors[0]),JSON.stringify({jpg,stars:3}))
   db.setItem('heya.profile.1','original-local-id');db.setItem('heya.friends.1','private-list')
   db.setItem('little-duck-v1',JSON.stringify({coins:12,found:[1,3],bowOwned:true,bowOn:true,owned:true,wearing:false,looks:[['bow'],null,null]}))
   db.setItem('little-duck-draft-v1-florist',JSON.stringify({step:'tie',work:{type:'flowers',stems:[1,2,0],ribbon:2}}))
   db.setItem('little-duck-draft-v1-bakery',JSON.stringify({step:'cake',mix:1,kind:3,work:freshCake()}))
   db.setItem('little-duck-outing-v1',JSON.stringify({stamps:['flowers','swing','mail']}))
   db.setItem('little-duck-town-life-v1',JSON.stringify({letters:[{to:1,msg:0,gift:{type:'flowers',ribbon:2,stems:[0,1]}}]}))
   db.setItem('little-duck-lantern-v1',JSON.stringify({pick:'hammer',seen:['hammer']}))
   db.setItem(slot,JSON.stringify({...fresh(),harvest:21}))
   db.setItem(trialKey,JSON.stringify(trial));db.setItem(fairKey,JSON.stringify(fair))
  })
  await original.reload();await open(original);await shot('01-旅行箱',original)
  const waiting=original.waitForEvent('download')
  await original.click('[data-export]')
  const download=await waiting
  assert.match(download.suggestedFilename(),/^小牙存档-\d{14}\.json$/)
  const buffer=fs.readFileSync(await download.path())
  assert(!buffer.toString().includes('original-local-id'));assert(!buffer.toString().includes('private-list'))
  await visit(copy);await copy.evaluate(()=>localStorage.setItem('heya.profile.1','kept-id'))
  await open(copy)
  const before=await value(copy,wallet)
  await put(Buffer.from('{"broken":"file"}'))
  await copy.waitForSelector('.journey-info.problem')
  assert.equal(await copy.locator('[data-replace]').count(),0)
  await put(buffer);await copy.waitForSelector('[data-replace]')
  assert.equal(await value(copy,wallet),before)
  await shot('02-替换前对照')
  await copy.click('[data-cancel]')
  assert.equal(await value(copy,wallet),before)
  await copy.setViewportSize({width:320,height:568})
  await put(buffer);await copy.waitForSelector('[data-replace]')
  await shot('03-手机确认')
  assert.equal(await copy.locator('[data-total=photos] strong').innerText(),'2')
  await apply()
  assert.equal(await copy.locator('#balance').innerText(),'12')
  assert.equal(await value(copy,profile),'kept-id')
  const data=JSON.parse(buffer.toString()).data
  const same=await copy.evaluate(data=>{
   const bad=[]
   for(const [k,v] of Object.entries(data)){
    const target=typeof v==='string'?v:JSON.stringify(v)
    if(localStorage.getItem(k)!==target)bad.push(k)
   }
   return bad
  },data)
  assert.deepEqual(same,[])
  await copy.click('#outing-open');await copy.click('[data-page="4"]')
  await copy.waitForSelector('[data-pin=hammer].hanging')
  assert.equal(await copy.locator('[data-pin].lit').count(),6)
  await copy.click('[data-case]');await copy.click('[data-previous]');await shot('04-撤回')
  await apply()
  assert.equal(await value(copy,wallet),before)
  assert.equal(await value(copy,profile),'kept-id')
  assert.equal(await value(copy,'heya.manor.1'),null)
  assert.equal(await value(copy,'little-duck-draft-v1-bakery'),null)
  assert.equal(await copy.locator('#balance').innerText(),'1')
  assert.equal(await value(original,profile),'original-local-id')
  assert.deepEqual(errors,[])
  console.log('Independent Chrome instances: download, reject, compare, cancel, import',Object.keys(data).length,'entries, six charms, undo, local IDs unchanged. PASS')
 }catch(e){await shot('failed');console.log(errors);throw e}
 finally{await a.close();await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
