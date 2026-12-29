// The browser suites only talk to a fresh, ephemeral game server. No game
// state or production save is injected. Operate controls and read the UI.
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const site=process.env.SITE
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(site).hostname))
const out=process.env.RESULTS||path.join(__dirname,'results','fair')
fs.mkdirSync(out,{recursive:true})

// A single shared browser context lets the full walk-through verify all
// unlocks from actual play. Each standalone check still starts with a clean save.
let queue=null
module.exports=function check(name,run){
 if(queue)queue.push({name,run})
 else verify([{name,run}]).catch(fail)
}
module.exports.journey=names=>{
 queue=[]
 for(const name of names)require('./fair-'+name+'.cjs')
 const itinerary=queue
 queue=null
 verify(itinerary).catch(fail)
}
function fail(e){console.error(e.stack);process.exitCode=1}
async function verify(tests){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
 try{
  const context=await b.newContext({viewport:{width:1366,height:768},hasTouch:['layout','visitors'].includes(tests[0].name)})
  for(const test of tests)await visit(context,test,tests.length>1)
 }finally{await b.close()}
}
async function visit(context,{name,run},journey){
 const p=await context.newPage()
 const bad=[]
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>{bad.push(String(e.stack));console.error(e.message)})
 p.on('response',r=>{if(r.status()>=400)bad.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')bad.push(m.text().slice(0,260))})
 const el=s=>p.locator(s),on=s=>el(s).first().waitFor({state:'visible',timeout:55000})
 const wait=ms=>p.waitForTimeout(ms)
 const cmd=id=>el('[data-do="'+id+'"]:visible').last().click()
 const key=k=>p.keyboard.press(k)
 const url=async file=>{
  await p.goto(site+'/'+file)
  await el('#fair-open').waitFor({state:'attached',timeout:60000})
  await wait(450)
 }
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('little-duck-fair-v1')))
 const shot=async tag=>{
  await wait(230)
  await p.screenshot({path:path.join(out,tag+'.jpg'),quality:93})
 }
 const size=(width=1366,height=768)=>p.setViewportSize({width,height})
 const start=async(id,tier)=>{
  console.log('start',id,tier)
  await cmd('visit-'+id)
  await cmd('tier-'+tier)
  await cmd('start')
  if(['pairs','pipes','drawer','stove','toss','targets'].includes(id)){
   await on('#fair .f-tools>*')
  }else await on('body[data-fair="'+id+'"] #fair-run')
 }
 const result=async(id,tier)=>{
  await on('#fair[open][data-screen=result]')
  const s=await saved()
  assert(s?.best?.[id]?.[tier]>0,'Not won: '+id+'.'+tier)
  console.log('passed',id,tier,s.best[id][tier])
  await shot(id+'-'+tier+'-win')
  await cmd('list')
 }
 const menu=async()=>{
  await el('#fair-open').click()
  if(await el('#fair[data-screen=offer]').isVisible())await cmd('list')
  await on('#fair[data-screen=list]')
 }
 try{
  await run({p,assert,el,on,wait,cmd,key,menu,url,saved,shot,size,start,result,journey})
  assert.deepEqual(bad,[])
  console.log('verified',name)
 }catch(e){
  await shot('error-'+name).catch(()=>{})
  console.log('context',p.url(),(await el('#fair,#fair-run').allInnerTexts()).join(' ').slice(-600),bad)
  throw e
 }finally{await p.close()}
}
