const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const site=process.env.SITE
async function run(){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1100,height:700},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  p.setDefaultTimeout(35000)
  const at=s=>p.locator(s)
  await p.goto(site+'/index.html')
  const go=async id=>{
    await at('body > .farm-trip').waitFor()
    await at('#town-map').click()
    await at('#town-atlas [data-door="'+id+'"]').click()
  }
  await go('boutique')
  await at('#store [data-item]').first().waitFor()
  for(let i=0;i<6&&!await at('#store [data-item="duckpin"]').count();i++)
    await at('#shop .bay:has(#store) .next').click()
  await at('#store [data-item="duckpin"]').click()
  await at('#buy').click()
  await at('#closet [data-item="duckpin"][aria-pressed="true"]').waitFor()
  await at('#exit').click()
  console.log('boutique OK')
  for(const id of ['home','bench','bakery','florist','post']){
    await go(id)
    if(id==='bench')await at('#stand-up').click()
    else await at('#workroom[data-room="'+id+'"] [data-action="exit"]').click()
    console.log(id,'OK')
  }
  await go('gate')
  await at('html.ready #town').waitFor()
  console.log('gate OK')
  await at('#town').click()
  await at('body > .farm-trip').click()
  await at('.portrait').waitFor()
  await p.goto(site+'/manor.html?check')
  await p.waitForFunction(()=>window.manor?.api.net)
  const worn=await p.evaluate(()=>{
    let worn=false
    manor.V.body.traverseVisible(o=>{if(o.name==='黄鸭金扣')worn=true})
    return worn
  })
  assert(worn,'Equipped glasses should remain visible in the manor')
  await p.mouse.move(780,380)
  for(let i=0;i<7;i++)await p.mouse.wheel(0,-240)
  await p.waitForTimeout(650)
  await p.screenshot({path:path.join(__dirname,'results','start','衣橱到庄园.jpg'),quality:92})
  assert.deepEqual(errors,[])
  console.log('Manor wardrobe continuity OK')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
