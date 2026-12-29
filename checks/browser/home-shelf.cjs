// Local-only end-to-end test. Each run has a fresh Chrome profile and a
// temporary loopback server. No connection to a running game or saved profile.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const http=require('node:http')
const root=path.resolve(__dirname,'../../game')
const out=process.env.SHELF_OUT||path.join(__dirname,'results','home-shelf')
fs.mkdirSync(out,{recursive:true})
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary',
  '.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'}
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname))
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end()
  fs.readFile(file,(err,data)=>{
    if(err)return res.writeHead(404).end()
    res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream')
    res.end(data)
  })
})
const lifeKey='little-duck-town-life-v1',trialKey='little-duck-hammer-v1',pairKey='little-duck-pair-medals-v1'
const shelfKey='little-duck-home-shelf-v1'
const ring=(n,r,part)=>Array.from({length:n},(_,i)=>{
  const a=i*Math.PI*2/n+Math.PI/n
  return {...part(i),x:r*Math.sin(a),z:r*Math.cos(a)}
})
const cake={type:'cake',flavor:2,layers:2,cream:0,
  placed:[{kind:4,x:0,z:0},...ring(12,.777,i=>({kind:[0,2,0,1][i%4]}))],
  piping:ring(6,.426,()=>({kind:0,turn:0,cream:1}))}
const flowers={type:'flowers',stems:[0,2,1,1,2,0,1],ribbon:0}
const spare={...cake,flavor:1}
const medal={wins:1,tenths:682,chain:4,perfect:0}
const legacy={
  'little-duck-outing-v1':{seen:true,stamps:['cake','flowers','pond']},
  'little-duck-draft-v1-bakery':{step:'cake',kind:0,mix:1,work:cake},
  'little-duck-draft-v1-florist':{step:'tie',work:flowers},
  [lifeKey]:{cake,flowers,mat:1,extras:[spare,{...flowers,ribbon:3}],letters:[{gift:spare,to:1,msg:0}]},
  [trialKey]:{medals:{'lily-elite-0':medal,'tide-elite-1':medal,'aries-elite-2':medal}}
}
const errors=[],report={}
const read=(p,key)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
const frames=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
const action=(p,id)=>p.locator('#workroom [data-action="'+id+'"]')
const click=async(p,id)=>action(p,id).click()
const stage=async(p,id)=>p.locator('#workroom[data-step="'+id+'"]').waitFor({timeout:55000})
const thumbs=async p=>p.waitForFunction(()=>[...document.querySelectorAll('#workroom .ingredients canvas')].filter(c=>c.width===144).length===5)
const protectedKeys=[lifeKey,trialKey,'little-duck-draft-v1-bakery','little-duck-draft-v1-florist']
const originals=p=>p.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),protectedKeys)
const state=p=>read(p,shelfKey)
const drag=async(p,x,y,u,v)=>{
  await p.mouse.move(x,y)
  await p.mouse.down()
  await p.mouse.move(u,v,{steps:6})
  await p.mouse.up()
}
async function touches(p,x,y,u,v){
  const session=await p.context().newCDPSession(p)
  const input=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  await input('touchStart',[{x,y}])
  for(let j=1;j<=5;j++)await input('touchMove',[{x:x+(u-x)*j/5,y:y+(v-y)*j/5}])
  await input('touchEnd',[])
  await session.detach()
}
async function controls(p,id){
  await frames(p)
  const result=await p.evaluate(()=>{
    const buttons=[...document.querySelectorAll('#workroom button,#fair-open,#effects')].filter(b=>b.offsetWidth)
    const issues=[]
    const name=b=>b.dataset.action||b.id
    for(const [i,b] of buttons.entries()){
      const r=b.getBoundingClientRect()
      if(r.x<0||r.right>innerWidth+.1||r.y<0||r.bottom>innerHeight+.1)issues.push('clipped '+name(b))
      for(const other of buttons.slice(i+1)){
        const t=other.getBoundingClientRect()
        if(r.right>t.x+1&&t.right>r.x+1&&r.bottom>t.y+1&&t.bottom>r.y+1)issues.push(name(b)+' overlaps '+name(other))
      }
    }
    const tiles=[...document.querySelectorAll('#workroom .ingredients canvas')]
    const colors=tiles.map(c=>new Set(new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)).size)
    return {size:[innerWidth,innerHeight],buttons:buttons.length,colors,issues}
  })
  report[id]=result
  assert.deepEqual(result.issues,[],id+' '+result.issues.join(','))
  assert(result.colors.every(n=>n>80),id+' empty thumbnail')
}
async function shot(p,id){
  await frames(p)
  await p.screenshot({path:path.join(out,id+'.jpg'),quality:94})
  console.log('OK',id)
}
async function run(){
  await new Promise((resolve,reject)=>server.on('error',reject).listen(0,'127.0.0.1',resolve))
  const site='http://127.0.0.1:'+server.address().port
  assert.notEqual(server.address().port,52992)
  console.log('isolated',site)
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  const open=async(data,mobile=false)=>{
    const localStorage=Object.entries(data).map(([name,v])=>({name,value:JSON.stringify(v)}))
    const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile,
      reducedMotion:mobile?'reduce':'no-preference',storageState:{cookies:[],origins:[{origin:site,localStorage}]}})
    const page=await ctx.newPage()
    page.on('pageerror',e=>{errors.push(String(e));console.log(e.stack)})
    page.on('response',r=>{if(r.status()>=400){errors.push(r.url());console.log('http',r.status(),r.url())}})
    page.setDefaultTimeout(25000)
    await page.goto(site+'/index.html?visit=home',{waitUntil:'domcontentloaded'})
    await stage(page,'home')
    await page.evaluate(async()=>(await import('./town-models.js')).prepareRoom('home').then(()=>true))
    await page.waitForLoadState('networkidle')
    return page
  }
  try{
    const p=await open(legacy)
    const before=await originals(p)
    assert.deepEqual(before.map(s=>JSON.parse(s)),protectedKeys.map(key=>legacy[key]))
    assert.equal(await state(p),null)
    await controls(p,'legacy')
    await shot(p,'01-小窝收藏')
    await click(p,'shelf')
    await thumbs(p)
    await controls(p,'room')
    assert.equal(await p.locator('#workroom [data-locked=false]').count(),5)
    await shot(p,'02-摆放')
    await click(p,'zoom')
    await shot(p,'03-铃兰卫士')
    await click(p,'pick-tide')
    await shot(p,'04-潮汐蜂后')
    await click(p,'pick-aries')
    await shot(p,'05-星环角兽')
    await click(p,'zoom')
    assert.equal(await state(p),null)
    await drag(p,376,235,635,491)
    let saved=await state(p)
    assert.equal(saved.lily.slot,3)
    assert.equal(saved.cake.slot,0)
    await p.keyboard.press('e')
    await p.keyboard.press('Minus')
    await p.keyboard.press('ArrowRight')
    assert.deepEqual((await state(p)).lily,{slot:4,turn:1,size:95,hidden:false})
    await p.keyboard.press('Control+z')
    assert.equal((await state(p)).lily.slot,3)
    await p.keyboard.press('Digit2')
    await click(p,'move')
    await p.mouse.click(906,492)
    assert.equal((await state(p)).tide.slot,4)
    await click(p,'hide')
    assert.equal((await state(p)).tide.hidden,true)
    await click(p,'pick-tide')
    assert.equal((await state(p)).tide.hidden,false)
    await click(p,'pick-cake')
    await click(p,'cw')
    await click(p,'larger')
    await click(p,'pick-flowers')
    await click(p,'ccw')
    await click(p,'smaller')
    saved=await state(p)
    assert.deepEqual(saved.cake,{slot:0,turn:1,size:105,hidden:false})
    assert.deepEqual(saved.flowers,{slot:1,turn:23,size:95,hidden:false})
    await click(p,'done')
    await stage(p,'home')
    await p.reload({waitUntil:'domcontentloaded'})
    await stage(p,'home')
    await p.waitForLoadState('networkidle')
    assert.deepEqual(await state(p),saved)
    assert.deepEqual(await originals(p),before)
    await shot(p,'08-重进后')
    await p.mouse.click(355,233)
    await thumbs(p)
    assert.equal(await action(p,'pick-cake').getAttribute('aria-pressed'),'true')
    await p.keyboard.press('Escape')
    await stage(p,'home')
    await p.keyboard.press('Escape')
    await p.locator('#workroom').waitFor({state:'hidden'})
    await p.keyboard.press('e')
    await stage(p,'home')
    assert.deepEqual(await state(p),saved)
    assert.deepEqual(await originals(p),before)
    report.preservation='Reload and street re-entry. Life, extras, reply, solo wins, both drafts byte-identical.'
    await click(p,'next-cake')
    await click(p,'next-flowers')
    const swapped=await read(p,lifeKey)
    assert.deepEqual(swapped.cake,spare)
    assert.equal(swapped.flowers.ribbon,3)
    assert.deepEqual(swapped.extras,[cake,flowers])
    await click(p,'archive')
    await stage(p,'letter')
    await click(p,'back')
    await stage(p,'home')
    assert.deepEqual(await state(p),saved)
    await click(p,'shelf')
    await thumbs(p)
    await p.evaluate(k=>{
      const real=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,val){
        if(key===k)throw new DOMException('full','QuotaExceededError')
        return real.call(this,key,val)
      }
    },shelfKey)
    await click(p,'cw')
    assert.match(await p.locator('.room-sub').textContent(),/保存失败/)
    assert.deepEqual(await state(p),saved)
    await p.context().close()
    console.log('OK legacy, controls, re-entry, drafts, letters, full storage')

    const phone=await open({...legacy,[trialKey]:{medals:{'lily-elite-0':medal}},
      [pairKey]:{bests:{'lily-2':200,'tide-0':113,'aries-2':440}}},true)
    await controls(phone,'phone-home')
    await action(phone,'shelf').tap()
    await thumbs(phone)
    assert.equal(await phone.locator('#workroom [data-locked=false]').count(),5)
    await controls(phone,'phone-shelf')
    await shot(phone,'06-竖屏')
    await touches(phone,79,397,194,505)
    assert.equal((await state(phone)).lily.slot,3)
    await action(phone,'zoom').tap()
    assert.equal(await action(phone,'zoom').getAttribute('aria-pressed'),'true')
    await touches(phone,136,424,237,420)
    await shot(phone,'09-触屏近看')
    assert.equal((await state(phone)).lily.turn,6)
    await action(phone,'zoom').tap()
    await action(phone,'pick-aries').tap()
    await action(phone,'move').tap()
    await phone.touchscreen.tap(308,498)
    assert.equal((await state(phone)).aries.slot,4)
    await action(phone,'undo').tap()
    assert.equal((await state(phone)).aries.slot,2)
    await action(phone,'larger').tap()
    assert.equal((await state(phone)).aries.size,105)
    await action(phone,'cw').tap()
    assert.equal((await state(phone)).aries.turn,1)
    for(const [width,height,id] of [[667,320,'07-横屏'],[568,320,'10-小横屏'],[320,568,'11-小竖屏'],[844,390,'12-宽屏']]){
      await phone.setViewportSize({width,height})
      await controls(phone,id)
      await shot(phone,id)
    }
    await action(phone,'hide').tap()
    await action(phone,'done').tap()
    await phone.setViewportSize({width:320,height:568})
    await controls(phone,'tiny-home')
    await shot(phone,'15-小窝窄屏')
    await phone.reload({waitUntil:'domcontentloaded'})
    await stage(phone,'home')
    assert.equal((await state(phone)).aries.hidden,true)
    await phone.context().close()
    console.log('OK touch drag, inspection, swap, rotation, stow and mixed wins')

    const fresh=await open({})
    await shot(fresh,'13-新档')
    await click(fresh,'shelf')
    await thumbs(fresh)
    await controls(fresh,'fresh')
    assert.equal(await fresh.locator('#workroom [data-locked=true]').count(),3)
    await click(fresh,'pick-lily')
    assert.match(await fresh.locator('.room-sub').textContent(),/铃兰卫士/)
    assert.equal(await state(fresh),null)
    await shot(fresh,'14-获取提示')
    await fresh.mouse.click(376,205)
    assert.equal((await state(fresh)).cake.slot,0)
    assert.equal(await read(fresh,lifeKey),null)
    await fresh.keyboard.press('Digit4')
    await fresh.keyboard.press('q')
    await fresh.keyboard.press('Delete')
    await fresh.keyboard.press('Escape')
    await stage(fresh,'home')
    await click(fresh,'shelf')
    await thumbs(fresh)
    assert.equal(await action(fresh,'pick-cake').getAttribute('data-stowed'),'true')
    assert.equal(await fresh.locator('#workroom [data-locked=true]').count(),3)
    await fresh.context().close()
    const recovery=await open({...legacy,[trialKey]:{medals:{'tide-elite-0':medal}},
      [shelfKey]:{lily:{owned:true,slot:0},aries:{slot:0},flowers:{slot:61},cake:{slot:3,turn:23}}})
    await click(recovery,'shelf')
    await thumbs(recovery)
    assert.equal(await recovery.locator('#workroom [data-locked=true]').count(),2)
    await recovery.keyboard.press('Digit4')
    await recovery.keyboard.press('e')
    const fixed=await state(recovery)
    assert.equal(fixed.cake.turn,0)
    assert.deepEqual(Object.values(fixed).map(p=>p.slot).sort(),[0,1,2,3,4])
    assert.deepEqual(await read(recovery,lifeKey),legacy[lifeKey])
    await recovery.context().close()
    assert.deepEqual(errors,[])
    report.errors=errors
    report.transforms=saved
    report.passed=['old solo (all levels)','mixed solo/pair deduplication','new home without awards','actual WebGL thumbnails',
      'drag and tap to swap','touch drag inspection','keyboard rotation, scale, position, undo','stow, show, reload',
      'street exit and return','gift cycling and letter archive','storage full rollback','duplicate slots, bad ids and unearned displays']
    report.chrome=browser.version()
    fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(report,null,2))
    console.log('PASS home-shelf')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.close();server.closeAllConnections()})
