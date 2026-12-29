// Compare an actual farm view and matched close-ups in an isolated Chrome profile.
// SITE=http://127.0.0.1:52992 RESULTS=<directory> node checks/browser/manor-art.cjs
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {SITE,RESULTS}=process.env
const site=new URL(SITE)
assert(['localhost','127.0.0.1'].includes(site.hostname),'Use a local test server')
const out=RESULTS||path.join(__dirname,'results','manor-art')
fs.mkdirSync(out,{recursive:true})

async function check(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  await p.goto(new URL('/manor.html?check',site).href)
  await p.waitForFunction(()=>window.manor?.api?.net)
  await p.screenshot({path:path.join(out,'01-庄园.jpg'),quality:95})
  const info=await p.evaluate(()=>{
   const {api:{farm},V}=manor
   function stats(){
    V.render()
    const {calls,triangles}=V.renderer.info.render
    return {calls,triangles}
   }
   const normal=stats()
   farm.overview()
   const wide=stats()
   const hits=farm.targets.filter(t=>['coop','tree'].includes(t.id)).map(t=>{
    const {x,y}=V.screen(t.pos[0],t.h*.52,t.pos[1])
    const hit=farm.pick(x,y)
    return [t.id,t.i,hit?.id,hit?.i]
   })
   return {normal,wide,hits}
  })
  assert.equal(info.hits.length,7)
  for(const [id,i,hit,j] of info.hits)assert.deepEqual([id,i],[hit,j])
  console.log(JSON.stringify(info))
  await p.screenshot({path:path.join(out,'02-全景.jpg'),quality:95})
  // Cameras are clones. Temporary lighting and egg state never leave this page.
  for(const [name,eye,aim,mode] of [
   ['03-鸡舍',[-2.64,1.72,10.55],[-2.22,.83,7.78]],
   ['04-鸡舍拾蛋',[-.93,1.96,10.09],[-2.22,.75,7.78],'eggs'],
   ['05-鸡舍喂食',[-3.32,2.9,9.14],[-2.32,.54,7.88],'grain'],
   ['06-果树',[-5.93,3.25,13.89],[-8.1,1.88,8.52]],
   ['07-花树',[8.37,3.99,16.13],[6.6,1.66,11.95]],
   ['08-雪景',[5.4,6.9,18.2],[7.65,1.62,10],'snow'],
   ['09-傍晚',[.68,2.84,11.63],[-2.22,1.09,7.78],'sunset']
  ]){
   const jpg=await p.evaluate(({eye,aim,mode})=>{
    const {api:{s,farm},V}=manor
    const camera=V.camera.clone()
    camera.position.set(...eye)
    camera.lookAt(...aim)
    camera.updateMatrixWorld(true)
    const restore={sky:s.sky,weather:s.weather,coopReady:s.coopReady}
    try{
     s.coopReady=mode==='eggs'?Date.now()-1:mode==='grain'?Date.now()+10000:0
     s.weather=mode==='snow'?'snow':'clear'
     s.sky=mode==='sunset'?'sunset':'day'
     farm.step(0,1,{x:0,z:0},true)
     V.renderer.render(V.scene,camera)
     return V.canvas.toDataURL('image/jpeg',.96).split(',')[1]
    }finally{Object.assign(s,restore)}
   },{eye,aim,mode})
   fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(jpg,'base64'))
  }
  // Play through with ordinary motion and real timers. This profile has only
  // the starting plots, no gifted inventory and no access to the player's save.
  const reload=async()=>{
   await p.emulateMedia({reducedMotion:'no-preference'})
   await p.reload()
   await p.waitForFunction(()=>window.manor?.api?.net)
  }
  const click=cmd=>p.locator('[data-do="'+cmd+'"]:visible').last().click()
  const target=async(id,i)=>{
   await p.waitForTimeout(700)
   const point=await p.evaluate(({id,i})=>{
    const {api:{farm},V}=manor
    const t=farm.targets.find(t=>t.id===id&&t.i===i)
    for(const fraction of [.54,.67,.35]){
     const {x,y}=V.screen(t.pos[0],t.h*fraction,t.pos[1])
     const q=farm.pick(x,y)
     if(q?.id===id&&q.i===i&&document.elementFromPoint(x,y)===V.canvas)return {x,y}
    }
   },{id,i})
   assert(point,id+' should be reachable on the canvas')
   await p.mouse.click(point.x,point.y)
  }
  await p.setViewportSize({width:390,height:844})
  await reload()
  await p.waitForFunction(()=>manor.V.camera.aspect<.5)
  await p.screenshot({path:path.join(out,'10-竖屏.jpg'),quality:95})
  await p.keyboard.press('c')
  await p.waitForSelector('.coop-tray:visible')
  await click('close')
  // Sample both neck motions in coop-local units, independent of the camera.
  const clearance=await p.evaluate(()=>{
   const {api:{s,farm},THREE:T}=manor
   const coop=farm.targets.find(t=>t.id==='coop').model
   const birds=coop.children.filter(m=>m.children.length)
   const v=new T.Vector3(),saved=s.coopReady
   const limits={heads:Infinity,lip:Infinity,wall:Infinity,fence:Infinity}
   try{
    for(const eating of [false,true]){
     s.coopReady=eating?Date.now()+18000:0
     for(let i=0;i<=160;i++){
      farm.step(0,1+i*.044,{x:0,z:0},true)
      const centers=birds.map(b=>{
       const head=b.children[0]
       b.updateMatrix();head.updateMatrix()
       const pose=b.matrix.clone().multiply(head.matrix)
       const p=head.geometry.attributes.position
       for(let j=0;j<p.count;j++){
        v.fromBufferAttribute(p,j).applyMatrix4(pose)
        if(v.z>-.268&&v.z<-.205)limits.lip=Math.min(limits.lip,v.y-.32)
        if(v.z<.18)limits.wall=Math.min(limits.wall,-.199-v.x)
        limits.fence=Math.min(limits.fence,v.x+1.22)
       }
       return new T.Vector3().applyMatrix4(pose)
      })
      limits.heads=Math.min(limits.heads,centers[0].distanceTo(centers[1])-2*.208*.921)
     }
    }
    return limits
   }finally{s.coopReady=saved}
  })
  assert(Object.values(clearance).every(x=>Number.isFinite(x)&&x>0),JSON.stringify(clearance))
  console.log('Clearance',JSON.stringify(clearance))
  await p.setViewportSize({width:1280,height:720})
  await reload()
  await click('field:1')
  await p.waitForFunction(()=>!manor.api.farm.busy&&manor.api.s.bag.wheat>=2)
  await target('coop')
  await click('feed')
  const deadline=await p.evaluate(()=>manor.api.s.coopReady)
  assert(deadline>0)
  await reload()
  assert.equal(await p.evaluate(()=>manor.api.s.coopReady),deadline)
  const before=await p.evaluate(()=>manor.api.s.bag.wood)
  await target('tree',0)
  await p.waitForFunction(()=>manor.api.s.logs[0]>Date.now())
  assert.equal(await p.evaluate(()=>manor.api.s.bag.wood),before+3)
  await p.keyboard.press('c')
  await click('eggs')
  assert.deepEqual(await p.evaluate(()=>[manor.api.s.bag.egg,manor.api.s.coopReady]),[2,0])
  console.log('Harvest, feed, reload, gather wood, collect two eggs OK')
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(out,'render.json'),JSON.stringify({...info,clearance,errors},null,2))
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
