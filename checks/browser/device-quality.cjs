// From little-duck-game: node checks/browser/device-quality.cjs [--software] [--hammer]
// Optional SITE must be a separate test server. No existing browser profile is used.
// --software is an additional short mobile stress pass, not a phone benchmark.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const net=require('node:net')
const {setTimeout:delay}=require('node:timers/promises')
const {chromium}=require('playwright')

const root=path.resolve(__dirname,'../..')
const software=process.argv.includes('--software')
const out=path.resolve(process.env.QUALITY_OUT||path.join(__dirname,'results','device-quality'),software?'swiftshader':'default')
fs.mkdirSync(out,{recursive:true})
const key='little-duck-quality-v1'
const scenes=[
  ['town','index.html',2],
  ['wild','meadow.html?from=gate',1.6],
  ['manor','manor.html?check',1.6]
]
if(process.argv.includes('--hammer'))scenes.push(['hammer','hammer.html',1.55])
const result={started:new Date().toISOString(),softwareRequested:software,runs:[],checks:[]}
const write=()=>fs.writeFileSync(path.join(out,'measurements.json'),JSON.stringify(result,null,2)+'\n')

async function local(run){
  if(process.env.SITE){
    const site=new URL(process.env.SITE)
    assert(['127.0.0.1','localhost','[::1]'].includes(site.hostname)&&site.port&&site.port!=='52992','Use a separate loopback port')
    return run(site.origin)
  }
  const probe=net.createServer().listen(0,'127.0.0.1')
  await once(probe,'listening')
  const {port}=probe.address()
  await new Promise(resolve=>probe.close(resolve))
  assert.notEqual(port,52992)
  const site='http://127.0.0.1:'+port
  const python=process.platform==='win32'?path.join(root,'runtime','python.exe'):'python3'
  const child=spawn(python,['-I','-B','-X','utf8','launch.py','--no-browser','--port',String(port)],{
    cwd:root,windowsHide:true,stdio:['ignore','ignore','inherit']
  })
  const stop=()=>{if(child.exitCode===null&&!child.killed)child.kill()}
  process.once('exit',stop)
  try{
    for(let i=0;i<100;i++){
      if(child.exitCode!==null)throw Error('Test server stopped')
      const version=await fetch(site+'/api/manor').then(r=>r.text()).catch(()=>'')
      if(version.startsWith('heya-complete-')){
        result.serverVersion=version.trim()
        return await run(site)
      }
      await delay(100)
    }
    throw Error('Test server did not start')
  }finally{stop()}
}

async function graphics(browser){
  const p=await browser.newPage()
  const data=await p.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    if(!gl)return {webgl2:false}
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    return {webgl2:true,renderer:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),maxTexture:gl.getParameter(gl.MAX_TEXTURE_SIZE)}
  })
  await p.close()
  const client=await browser.newBrowserCDPSession()
  const {gpu}=await client.send('SystemInfo.getInfo')
  await client.detach()
  const soft=/swiftshader|software|basic render|llvmpipe|warp\b/i.test(data.renderer)
  const accelerated=soft?false:gpu.featureStatus.webgl==='enabled'&&/NVIDIA|GeForce|Intel|AMD|Radeon|Apple GPU/i.test(data.renderer)?true:null
  return {browser:browser.version(),...data,webgl:gpu.featureStatus.webgl,compositing:gpu.featureStatus.gpu_compositing,accelerated}
}

const state=p=>p.evaluate(measure,0)
function checkSize(s,expected){
  assert.deepEqual(s.css,s.viewport)
  assert.deepEqual(s.buffer,s.css.map(x=>Math.floor(x*s.ratio)))
  if(expected!==undefined)assert.equal(s.ratio,expected,JSON.stringify(s))
}
async function waitMode(p,mode){
  await p.waitForFunction(mode=>document.querySelector('canvas[data-quality-scene]')?.dataset.qualityMode===mode,mode)
}
async function select(p,mode){
  await p.evaluate(([key,mode])=>{
    localStorage.setItem(key,mode)
    dispatchEvent(new CustomEvent('heya-quality',{detail:mode}))
  },[key,mode])
  await waitMode(p,mode)
}
async function load(p,site,[scene,route]){
  await p.goto(site+'/'+route,{waitUntil:'domcontentloaded'})
  const ready=await p.waitForFunction(scene=>{
    const cover=document.querySelector('.arrival')
    if(cover&&!cover.hidden||!document.querySelector('canvas[data-quality-scene="'+scene+'"]'))return false
    if(scene==='manor'&&!window.manor?.api.net)return false
    return Math.round(performance.now())
  },scene)
  return ready.jsonValue()
}

// Keep the whole measurement in one page evaluation, including slow software
// frames. These are Chrome rAF intervals, not physical phone measurements.
function measure(ms){
  const canvas=document.querySelector('canvas[data-quality-scene]')
  const gl=canvas.getContext('webgl2')
  function read(){
    const rect=canvas.getBoundingClientRect(),data=canvas.dataset
    return {scene:data.qualityScene,mode:data.qualityMode,level:+data.qualityLevel,ratio:+data.qualityRatio,
      dpr:devicePixelRatio,css:[rect.width,rect.height],viewport:[innerWidth,innerHeight],
      buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],pixels:gl.drawingBufferWidth*gl.drawingBufferHeight}
  }
  if(!ms)return read()
  const initialRatio=+canvas.dataset.qualityRatio
  return new Promise(resolve=>{
    const times=[],changes=[]
    function frame(t){
      times.push(t)
      const ratio=+canvas.dataset.qualityRatio
      if(changes.at(-1)?.ratio!==ratio)changes.push({afterMs:Math.round(t-times[0]),ratio})
      if(t-times[0]<ms)return requestAnimationFrame(frame)
      const intervals=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
      const n=intervals.length,duration=t-times[0],round=n=>Math.round(n*100)/100
      resolve({...read(),initialRatio,n,changes,history:window.testRatios.slice(),durationMs:round(duration),fps:round(n*1000/duration),medianMs:round(intervals[Math.floor(n/2)]),
        p95Ms:round(intervals[Math.ceil(.95*n)-1]),over33ms:intervals.filter(d=>d>33.5).length})
    }
    requestAnimationFrame(frame)
  })
}
async function sample(p,ms){
  await p.waitForTimeout(500)
  const end=await p.evaluate(measure,ms)
  checkSize(end)
  return end
}

async function frameProbe(p){
  // Temporary reference to the unmodified scene and camera. No script rewriting.
  await p.evaluate(async()=>{
    const {Mesh}=await import('three')
    await new Promise(resolve=>{
      const after=Mesh.prototype.onAfterRender
      Mesh.prototype.onAfterRender=function(r,s,c){
        after.apply(this,arguments)
        if(!r.domElement.dataset.qualityScene||!s.isScene||!c.isPerspectiveCamera)return
        Mesh.prototype.onAfterRender=after
        const duck=s.children.find(o=>o.getObjectByName('Head'))
        window.deviceProbe={r,s,c,duck}
        resolve()
      }
    })
  })
}
const heading=p=>p.evaluate(()=>{const e=deviceProbe.c.matrixWorld.elements;return Math.atan2(e[8],e[10])})
async function swipe(p,point){
  const client=await p.context().newCDPSession(p)
  const send=(type,...points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],i)=>({x,y,id:i+1}))})
  const [x,y]=point
  await send('touchStart',point)
  for(const dx of [6,18,50,82])await send('touchMove',[x+dx,y])
  await send('touchEnd')
  await client.detach()
}

async function touchChecks(p,name){
  await frameProbe(p)
  // Probe the actual 3D ray target in CSS pixels at the lowest forced setting.
  if(name==='town'){
    const pt=await p.evaluate(()=>{
      const {duck,c}=deviceProbe,v=duck.position.clone()
      v.y+=.64;v.project(c)
      return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
    })
    await p.touchscreen.tap(...pt)
    await p.locator('#duck-reply').waitFor()
    await p.keyboard.press('m')
    await p.locator('#town-atlas[open]').waitFor()
    // Switching preferences while paused may not clear the last street frame.
    await p.evaluate(()=>dispatchEvent(new CustomEvent('heya-quality',{detail:'clear'})))
    await p.waitForTimeout(180)
    checkSize(await state(p),.9)
    await p.keyboard.press('Escape')
    await p.locator('#town-atlas').waitFor({state:'hidden'})
    await waitMode(p,'clear')
    await select(p,'eco')
    result.checks.push('town: tapped 3D duck and reopened street from map')
  }
  if(name==='manor'){
    const hit=await p.evaluate(()=>{
      const {x,y}=manor.V.screen(-4,0,-3)
      const plot=manor.api.farm.pick(x,y)
      return {x,y,id:plot?.id,index:plot?.i,canvas:document.elementFromPoint(x,y)===manor.V.canvas}
    })
    assert.ok(hit.id==='plot'&&hit.index===1&&hit.canvas,JSON.stringify(hit))
    await p.touchscreen.tap(hit.x,hit.y)
    await p.waitForFunction(()=>manor.api.s.harvest===1&&!manor.api.farm.busy)
    await p.evaluate(()=>manor.V.resize(1))
    await select(p,'clear')
    checkSize(await state(p),1)
    assert.equal(await p.evaluate(()=>manor.V.renderer.shadowMap.enabled),false)
    await p.evaluate(()=>manor.V.resize(1.6))
    checkSize(await state(p),1.6)
    await select(p,'eco')
    result.checks.push('manor: tapped projected plot, harvested, preserved original low cap and shadows')
  }
  if(name==='wild'){
    const frames=()=>p.evaluate(()=>deviceProbe.r.info.render.frame)
    await p.keyboard.press('j')
    await p.locator('#outing[open]').waitFor()
    await p.waitForTimeout(220)
    const paused=await frames()
    await p.waitForTimeout(900)
    assert.equal(await frames(),paused)
    await rotate(p,.9)
    await p.waitForFunction(n=>deviceProbe.r.info.render.frame>n,paused)
    const rotated=await frames()
    await p.keyboard.press('Escape')
    await p.locator('#outing').waitFor({state:'hidden'})
    await p.waitForFunction(n=>deviceProbe.r.info.render.frame>n+2,rotated)
    result.checks.push('wild: no repeat draws behind journal, repainted on resize and resumed')
    await p.locator('#camera').tap()
    await p.locator('#shutter').tap()
    await p.locator('#review[open] img').waitFor()
    const [w,h]=await p.locator('#review img').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]})
    assert.deepEqual([w,h],(await state(p)).buffer)
    await p.locator('#again').tap()
    await p.locator('#leave').tap()
    await p.locator('#studio').waitFor({state:'hidden'})
    result.checks.push('wild: photo capture and preview at eco resolution')
  }
  const point=await p.evaluate(name=>{
    for(let y=280;y<610;y+=18)for(let x=132;x<290;x+=18){
      if(document.elementFromPoint(x,y)!==deviceProbe.r.domElement)continue
      if(name!=='manor'||manor.api.farm.pick(x,y)?.id==='walk')return [x,y]
    }
    throw Error('No free touch target')
  },name)
  const before=await heading(p)
  await swipe(p,point)
  await p.waitForTimeout(200)
  const change=await heading(p)-before
  assert.ok(Math.abs(change)>.025,name+' did not respond to touch: '+change)
  result.checks.push(name+': touch drag at eco')
}

async function rotate(p,ratio){
  for(const [width,height] of [[844,390],[320,568],[390,844]]){
    await p.setViewportSize({width,height})
    await p.waitForFunction(([w,h])=>{
      const c=document.querySelector('canvas[data-quality-scene]')
      return c.clientWidth===w&&c.clientHeight===h&&c.width===Math.floor(w*+c.dataset.qualityRatio)&&c.height===Math.floor(h*+c.dataset.qualityRatio)
    },[width,height])
    const s=await state(p)
    checkSize(s,ratio)
    assert.deepEqual(s.viewport,[width,height])
    assert.equal(await p.evaluate(()=>visualViewport.scale),1)
  }
}

async function menu(p){
  const box=p.locator('#turn-settings [data-quality-choice]')
  await p.locator('.drag-view').tap()
  const option=id=>box.locator('[data-render="'+id+'"]')
  await option('eco').tap()
  await waitMode(p,'eco')
  checkSize(await state(p),.9)
  const pose=()=>p.evaluate(()=>deviceProbe.duck.position.toArray())
  const before=await pose()
  for(const [from,to] of [['eco','clear'],['clear','auto']]){
    await option(from).press('ArrowRight')
    await waitMode(p,to)
    assert.equal(await option(to).getAttribute('aria-pressed'),'true')
    assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),to)
  }
  assert.deepEqual(await pose(),before)
  await p.keyboard.press('Escape')
  await box.waitFor({state:'hidden'})
  result.checks.push('town: actual preference menu by touch and keyboard, no movement')
}

// Deliberately delay callbacks only after the unmodified performance samples.
// This is a controlled hysteresis check, not a hardware measurement.
async function pressure(p){
  await select(p,'auto')
  await p.evaluate(()=>{
    const native=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>native(()=>setTimeout(()=>native(fn),35))
    window.restoreCadence=()=>{window.requestAnimationFrame=native}
  })
  await p.waitForFunction(()=>+document.querySelector('canvas[data-quality-scene]').dataset.qualityLevel>0,null,{timeout:15000})
  await p.evaluate(()=>window.restoreCadence())
  const low=await state(p)
  checkSize(low)
  assert.ok(low.ratio<1.35)
  await p.keyboard.press('m')
  await p.locator('#town-atlas[open]').waitFor()
  await p.waitForTimeout(960)
  assert.equal((await state(p)).ratio,low.ratio)
  await p.keyboard.press('Escape')
  // If the host itself is slow the controller correctly stays low. Never
  // claim a recovery without enough actual fast frames to observe it.
  const recovery=await sample(p,8000)
  result.pressure={delayed:low,recovery}
  if(recovery.p95Ms<=21)assert.equal(recovery.ratio,1.35)
  assert.ok(recovery.ratio>=low.ratio)
  console.log('controlled cadence',low.ratio,'->',recovery.ratio,'p95 ms',recovery.p95Ms)
}

async function check(browser,site,scene,mobile){
  const [name,,cap]=scene
  const viewport=mobile?{width:390,height:844}:{width:1280,height:800}
  const context=await browser.newContext({viewport,deviceScaleFactor:mobile?3:2,hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference'})
  const p=await context.newPage()
  p.setDefaultTimeout(software?90000:30000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const label=name+(mobile?'-mobile':'-desktop')
  try{
    // Under severe software load multiple real frames may elapse before
    // Playwright can perform its first read. Record transitions from launch.
    await p.addInitScript(()=>{
      const history=window.testRatios=[]
      new MutationObserver(records=>{
        const c=records.at(-1).target
        const {qualityRatio,qualityLevel,qualityMode}=c.dataset
        history.push({ms:Math.round(performance.now()),ratio:+qualityRatio,level:+qualityLevel,mode:qualityMode})
      }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-quality-ratio']})
    })
    const ready=await load(p,site,scene)
    const first=await state(p)
    const original=mobile?1.35:name==='hammer'?1.65:cap
    checkSize(first,mobile?[1.35,1.1,.9][first.level]:original)
    assert.deepEqual(first.viewport,[viewport.width,viewport.height])
    assert.equal(first.mode,'auto')
    const row={label,readyMs:ready,first,samples:[]}
    result.runs.push(row)
    write()
    const modes=mobile&&!software?['auto','clear','eco']:['auto']
    for(const mode of modes){
      if(mode!=='auto')await select(p,mode)
      const sampleMs=software?11000:mobile?2500:2000
      const s=await sample(p,sampleMs)
      assert.equal(s.history[0].ratio,original)
      assert.equal(s.history[0].level,0)
      assert.equal(s.mode,mode)
      if(!mobile)assert.equal(s.ratio,first.ratio)
      if(mode==='clear')assert.equal(s.ratio,cap)
      if(mode==='eco')assert.equal(s.ratio,.9)
      if(mobile&&mode==='auto')assert.ok(s.ratio<=1.35&&s.ratio>=.9)
      row.samples.push(s)
      console.log(label,mode,s.buffer.join('x'),s.fps+' fps','p95 '+s.p95Ms+' ms','level '+s.level)
      if(!software)await p.screenshot({path:path.join(out,label+'-'+mode+'.jpg'),quality:92,scale:'css'})
      write()
    }
    if(software){
      const [sample]=row.samples
      if(sample.n>=9&&sample.medianMs>=35&&sample.p95Ms<2000)assert.ok(sample.ratio<original,label+' did not lower quality')
    }else if(mobile){
      const [auto,clear,eco]=row.samples
      assert.ok(eco.pixels<=auto.pixels&&auto.pixels<clear.pixels)
      row.savingPct=+(100*(1-auto.pixels/clear.pixels)).toFixed(1)
      await rotate(p,.9)
      if(name!=='hammer')await touchChecks(p,name)
      if(name==='town'){
        const peer=await context.newPage()
        await peer.route(site+'/quality-peer',route=>route.fulfill({
          contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,">'
        }))
        await peer.goto(site+'/quality-peer')
        await peer.evaluate(key=>localStorage.setItem(key,'clear'),key)
        await peer.close()
        await p.bringToFront()
        await waitMode(p,'clear')
        checkSize(await state(p),2)
        result.checks.push('town: cross-tab storage change')
        // A just-closed peer tab can still suppress the synthesized click
        // for the first touch in Chromium. Let the tab switch finish first,
        // then require a single real tap to open the menu.
        await p.waitForFunction(()=>!document.hidden&&document.hasFocus())
        await p.waitForTimeout(430)
        await menu(p)
        await pressure(p)
      }
    }else{
      await select(p,'clear')
      assert.deepEqual((await state(p)).buffer,first.buffer)
    }
    assert.deepEqual(errors,[])
    row.passed=true
    write()
  }finally{await context.close()}
}

async function run(site){
  const args=software?['--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']:[]
  const browser=await chromium.launch({channel:'chrome',headless:true,args})
  try{
    result.graphics=await graphics(browser)
    write()
    console.log(result.graphics)
    assert.ok(result.graphics.webgl2)
    if(software)assert.match(result.graphics.renderer,/SwiftShader/i)
    for(const mobile of software?[true]:[true,false])for(const scene of scenes)await check(browser,site,scene,mobile)
    result.passed=true
    result.finished=new Date().toISOString()
    write()
    console.log('Rendering checks passed:',out)
  }finally{await browser.close()}
}
local(run).catch(e=>{console.error(e);process.exitCode=1})
