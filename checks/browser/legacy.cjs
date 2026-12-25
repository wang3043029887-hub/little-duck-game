// Run with SITE=http://127.0.0.1:<port> and Playwright on NODE_PATH.
// Fixtures are deliberately literal v1 data, never produced by the candidate build.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')
const site = new URL(process.env.SITE)
assert(site.protocol==='http:' && ['127.0.0.1','localhost','[::1]'].includes(site.hostname), 'Local game only')
const out = path.join(__dirname,'results','legacy')
fs.mkdirSync(out,{recursive:true})
const keys = {
  life:'little-duck-town-life-v1', book:'little-duck-outing-v1', wallet:'little-duck-v1',
  cake:'little-duck-draft-v1-bakery', flowers:'little-duck-draft-v1-florist'
}
const savedCake = {type:'cake',flavor:1,placed:[{kind:0,x:0,z:0}]} // before layers and piping
const savedFlowers = {type:'flowers',stems:[0,1,2,0,2,1,0],ribbon:2}
const oldLetter = {to:1,msg:2,gift:{type:'flowers',stems:[2,1,0],ribbon:1}}
const v1 = {
  life:{cake:savedCake,flowers:savedFlowers,extras:[],letters:[oldLetter],mat:3},
  book:{stamps:['cake','flowers','mail','pond'],seen:true},
  wallet:{coins:7,found:[0,1,3],owned:true,wearing:true,bowOwned:true,bowOn:true},
  // The released build had no saved tool selection. Its piping has no surface field.
  cake:{step:'cake',mix:1,kind:4,work:{
    type:'cake',flavor:2,cream:0,layers:2,
    placed:[{kind:4,x:0,z:0},{kind:0,x:.7,z:0},{kind:0,x:-.7,z:0}],
    piping:[{kind:0,cream:1,x:0,z:.52,turn:0},{kind:1,cream:1,x:0,z:-.52,turn:1.2}]
  }},
  flowers:{step:'flowers',work:{type:'flowers',stems:[0,2,1,1],ribbon:1}}
}
const localStorage = Object.entries(v1).map(([key,value])=>({name:keys[key],value:JSON.stringify(value)}))
function checkOriginal(design) {
  const old = v1.cake.work
  for (const key of ['type','flavor','cream','layers','placed']) assert.deepEqual(design[key],old[key])
  for (const [i,piece] of old.piping.entries()) {
    const actual=design.piping[i]
    for (const key of Object.keys(piece)) assert.equal(actual[key],piece[key],'legacy icing '+i+' '+key)
  }
}

async function run(){
  const browser=await chromium.launch({channel:'chrome', headless:true, args:['--enable-unsafe-swiftshader']})
  const errors=[]
  try {
    // Seed once in a disposable context, so no reload can accidentally reset the test.
    const context=await browser.newContext({
      viewport:{width:1280,height:790},reducedMotion:'reduce',
      storageState:{cookies:[],origins:[{origin:site.origin,localStorage}]}
    })
    const page=await context.newPage()
    page.setDefaultTimeout(30000)
    page.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
    const read=key=>page.evaluate(k=>JSON.parse(window.localStorage.getItem(k)),keys[key])
    const shot=async name=>{
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
      await page.screenshot({path:path.join(out,name+'.jpg'),quality:92})
    }
    const get=selector=>page.locator(selector)
    const button=id=>get('#workroom [data-action="'+id+'"]')
    const click=id=>button(id).click()
    const step=id=>get('#workroom[data-step="'+id+'"]').waitFor()
    const open=async (room,stage)=>{
      await page.goto(new URL('/index.html?visit='+room,site).href,{waitUntil:'domcontentloaded'})
      if(stage)await step(stage)
      else await get('#shop').waitFor()
    }
    const reload=async stage=>{
      await page.reload({waitUntil:'domcontentloaded'})
      if(stage)await step(stage)
      else await get('#shop').waitFor()
    }
    try {
      await open('home','home')
      await click('help')
      const note=await get('#workroom .room-sub').innerText()
      assert.match(note,/草莓/)
      assert.match(note,/花束/)
      await click('help')
      await shot('01-original-table')
      await click('archive')
      await step('letter')
      assert.match(await get('.mail-card.reply').innerText(),/小熊麦麦/)
      await click('back')
      await step('home')
      console.log('Original cake without layers, seven mixed flowers and archived gift loaded')

      await open('bakery','cake')
      await click('tab-pipe')
      await click('nozzle-2')
      await click('cream-3')
      await click('ring')
      const edited=(await read('cake')).work
      checkOriginal(edited)
      assert(edited.piping.length>4)
      assert(edited.piping.slice(2).every(p=>p.kind===2&&p.cream===3))
      await click('undo')
      const undone=(await read('cake')).work
      checkOriginal(undone)
      assert.equal(undone.piping.length,2)
      await click('redo')
      assert.deepEqual((await read('cake')).work,edited)
      await reload('cake')
      await shot('02-resumed-cake')
      edited.rotation=0
      await click('finish')
      await step('ready')
      assert.equal(await read('cake'),null)
      assert.deepEqual((await read('life')).cake,edited)
      assert.deepEqual(await read('flowers'),v1.flowers)
      console.log('Legacy cake draft resumed, ring undo/redo, reload, finish and independent flower draft OK')

      await open('florist','flowers')
      await click('stem-0')
      await click('undo')
      for (const id of [2,0,1]) await click('stem-'+id)
      await click('tie')
      await click('ribbon-3')
      await reload('tie')
      assert.equal(await button('ribbon-3').getAttribute('aria-pressed'),'true')
      await shot('03-resumed-flowers')
      await click('finish')
      await step('ready')
      const tied={type:'flowers',stems:[0,2,1,1,2,0,1],ribbon:3}
      assert.equal(await read('flowers'),null)
      assert.deepEqual((await read('life')).flowers,tied)
      console.log('Legacy bouquet draft resumed, edited, tied with unlocked ribbon and saved')

      await open('home','home')
      await shot('04-new-table')
      await click('next-cake')
      await click('next-flowers')
      await reload('home')
      const earlier=await read('life')
      assert.deepEqual(earlier.cake,savedCake)
      assert.deepEqual(earlier.flowers,savedFlowers)
      assert.deepEqual(earlier.letters,[oldLetter])
      assert.equal(earlier.mat,3)
      await click('next-flowers')
      await click('next-cake')
      const current=await read('life')
      assert.deepEqual(current.cake,edited)
      assert.deepEqual(current.flowers,tied)
      assert.deepEqual(current.letters,[oldLetter])
      console.log('Both old and new pairs of gifts can be displayed after reload. Mat and letter retained')

      await open('boutique')
      const item=id=>get('#closet [data-item="'+id+'"]')
      async function closet(){
        if(await item('bow').isVisible())return
        const tab=page.getByRole('button',{name:/衣橱|已拥有/}).first()
        if(await tab.isVisible())await tab.click()
        await item('bow').waitFor()
      }
      async function worn(flag){
        await closet()
        for(const id of ['bow','specs']){
          assert.equal(await item(id).getAttribute('aria-pressed'),String(flag),id)
        }
        const wallet=await read('wallet')
        assert.equal(wallet.wearing,flag)
        assert.equal(wallet.bowOn,flag)
        for(const k of ['coins','found','owned','bowOwned'])assert.deepEqual(wallet[k],v1.wallet[k])
      }
      await worn(true)
      await shot('05-equipped')
      await item('bow').click()
      await item('specs').click()
      await reload()
      await worn(false)
      await shot('06-removed')
      await item('specs').press('Enter')
      await item('bow').press('Enter')
      await reload()
      await worn(true)
      assert.deepEqual(await read('life'),current)
      assert.deepEqual((await read('book')).stamps,v1.book.stamps)
      assert.deepEqual(errors,[])
      console.log('Original glasses and bow equipped, removed, keyboard re-equipped and reloaded. No coins or progress lost')
    } catch(e) {
      console.error(page.url(),errors)
      await shot('failed').catch(()=>{})
      throw e
    } finally {await context.close()}
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
