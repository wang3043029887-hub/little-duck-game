// Isolated workbench review. SITE points at the local game. CRAFTS_OUT is optional.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const site=new URL(process.env.SITE||'http://127.0.0.1:52992')
assert(site.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(site.hostname))
const out=process.env.CRAFTS_OUT||path.join(__dirname,'results','crafts-art')
fs.mkdirSync(out,{recursive:true})
const baseline=process.argv.includes('--before')
const file=name=>path.join(out,(baseline?'before-':'after-')+name+'.jpg')
function circle(n,r,part){
  return Array.from({length:n},(_,i)=>{
    const a=i*Math.PI*2/n+Math.PI/n
    return {...part(i),x:r*Math.sin(a),z:r*Math.cos(a)}
  })
}
const cake={type:'cake',flavor:2,layers:2,cream:0,
  placed:[{kind:4,x:0,z:0},...circle(12,.777,i=>({kind:[0,2,0,1][i%4]}))],
  piping:circle(6,.426,()=>({kind:0,turn:0,cream:1}))}
const flowers={type:'flowers',stems:[0,2,1,1,2,0,1],ribbon:0}
const storage={
  'little-duck-outing-v1':{seen:true,stamps:['cake','flowers','pond']},
  'little-duck-draft-v1-bakery':{step:'cake',kind:0,mix:1,work:cake},
  'little-duck-draft-v1-florist':{step:'tie',work:flowers}
}
const localStorage=Object.entries(storage).map(([name,v])=>({name,value:JSON.stringify(v)}))

// Same local models, lights and camera poses for both sets of close-ups.
async function inspect(cake){
  const T=await import('three')
  const {topping,bouquet,cake:makeCake,cakeBase}=await import('./town-crafts.js')
  const {puff}=await import('./town-icing.js')
  const {surfaceHeight}=await import('./cake-design.mjs')
  const {prepareRoom}=await import('./town-models.js')
  await prepareRoom('florist')
  const models=Array.from({length:8},(_,kind)=>topping(kind))
  const bases=[1,2,3].map(n=>cakeBase(cake.flavor,n,cake.cream))
  const triangles=m=>m.geometry.index.count/3
  const valid=m=>['position','normal','color'].every(k=>m.geometry.attributes[k].array.every(Number.isFinite))
  const box=m=>new T.Box3().setFromObject(m,true)
  const seated=models.every(m=>Math.abs(box(m).min.y)<.006)
  const heights=bases.every((m,i)=>Math.abs(box(m).max.y-surfaceHeight(i+1))<.00001)
  const fresh=topping(0)
  const shared=fresh.geometry===models[0].geometry&&fresh.userData!==models[0].userData&&
    fresh!==models[0]&&fresh.userData.sharedTownModel===true
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  function testHits(design){
    const work=makeCake(design)
    return design.placed.map(({x,z})=>{
      ray.ray.origin.set(x,4,z)
      work.group.localToWorld(ray.ray.origin)
      return work.hit(ray)?.index
    })
  }
  const hits=testHits(cake)
  const allKinds=testHits({...cake,piping:[],rotation:.79,
    placed:models.map((_,i)=>({kind:i,x:.713*Math.sin(i*Math.PI/4),z:.713*Math.cos(i*Math.PI/4)}))})
  const bounds=models.map(m=>box(m).getSize(new T.Vector3()).toArray())
  const renderer=new T.WebGLRenderer({antialias:true})
  const scene=new T.Scene(),rack=new T.Group()
  scene.background=new T.Color(0xfff4e3)
  const key=new T.DirectionalLight(0xffebca,2.08),rim=new T.DirectionalLight(0xffce86,1.76)
  key.position.set(-4,6,3)
  rim.position.set(3,3,-5)
  scene.add(rack,key,rim,new T.HemisphereLight(0xfffaf4,0xffceb0,1.77))
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20)
  camera.position.set(0,0,5)
  function shoot(w,h,width){
    renderer.setSize(w,h)
    camera.left=-(camera.right=width/2)
    camera.bottom=-(camera.top=h/w*width/2)
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    return renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]
  }
  for(const [i,m] of models.entries()){
    const nest=new T.Group()
    m.position.y=-bounds[i][1]/2
    nest.add(m)
    nest.rotation.set(.433,-.203,0)
    nest.position.set((i%4-1.5)*.485,i<4?.237:-.248,0)
    rack.add(nest)
  }
  const sweets=shoot(1200,678,1.94)
  rack.clear()
  const pipes=[]
  for(const [i,kind] of [0,1,2,2].entries()){
    const pipe=puff({x:0,z:0,kind,cream:[3,2,1,1][i],turn:0})
    pipes.push(pipe)
    pipe.rotation.x=i===3?Math.PI/2:.589
    pipe.position.set((i-1.5)*.314,[-.066,-.046,-.046,.003][i],0)
    rack.add(pipe)
  }
  const tips=shoot(1100,290,1.256)
  rack.clear()
  for(const [i,ribbon] of [0,1,2,3].entries()){
    const vase=bouquet({stems:[0],ribbon})
    vase.position.set((i-1.5)*1.09,-.661,0)
    vase.rotation.y=[0,.61,-.37,0][i]
    rack.add(vase)
  }
  const ribbons=shoot(1440,274,4.36)
  const foliage=rack.children[0].getObjectByName('foliage')
  renderer.dispose()
  return {sweets,ribbons,tips,summary:{hits,allKinds,shared,seated,heights,valid:[...models,...bases,...pipes,foliage].every(valid),
    triangles:models.map(triangles),bases:bases.map(triangles),pipes:pipes.slice(0,3).map(triangles),foliage:triangles(foliage)}}
}

async function run(){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
  const errors=[]
  try{
    const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:980,height:1110},
      storageState:{cookies:[],origins:[{origin:site.origin,localStorage}]}})
    const page=await context.newPage()
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    const click=id=>page.locator('#workroom [data-action="'+id+'"]').click()
    const step=s=>page.locator('#workroom[data-step="'+s+'"]').waitFor()
    const open=async (room,stage)=>{
      await page.goto(new URL('/index.html?visit='+room,site).href)
      await step(stage)
      await page.evaluate(async id=>(await import('./town-models.js')).prepareRoom(id).then(()=>true),room)
    }
    const shot=async name=>{
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
      await page.screenshot({path:file(name),quality:95})
    }
    await open('bakery','cake')
    const {sweets,ribbons,tips,summary}=await page.evaluate(inspect,cake)
    console.log(JSON.stringify(summary))
    fs.writeFileSync(file('sweets'),Buffer.from(sweets,'base64'))
    fs.writeFileSync(file('ribbons'),Buffer.from(ribbons,'base64'))
    fs.writeFileSync(file('tips'),Buffer.from(tips,'base64'))
    assert(summary.valid)
    assert.deepEqual(summary.hits,cake.placed.map((_,i)=>i))
    assert.deepEqual(summary.allKinds,[0,1,2,3,4,5,6,7])
    if(!baseline)assert(summary.shared&&summary.seated&&summary.heights)
    await shot('cake')
    const work=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('little-duck-draft-v1-bakery')).work)
    // The near strawberry at this fixed camera pose has five identical siblings.
    await page.mouse.move(540,490)
    await page.mouse.down()
    await page.mouse.move(554,490,{steps:3})
    await page.mouse.up()
    const moved=await work()
    assert(moved.placed[1].x>cake.placed[1].x+.04)
    assert.deepEqual(moved.placed.slice(2),cake.placed.slice(2))
    await click('undo')
    await click('erase')
    await page.mouse.click(540,490)
    assert.equal((await work()).placed.length,12)
    await click('undo')
    await click('tab-pipe')
    await click('face-foot')
    await click('cream-1')
    await click('nozzle-2')
    await click('ring')
    assert((await work()).piping.filter(p=>p.face==='foot').length>10)
    await shot('foot')
    await click('undo')
    assert.deepEqual(await work(),cake)
    await click('finish')
    await step('ready')
    await shot('display')
    await open('florist','tie')
    for(const ribbon of [1,2,3,0])await click('ribbon-'+ribbon)
    await shot('flowers')
    await click('finish')
    await step('ready')
    await page.setViewportSize({width:1280,height:800})
    await open('home','home')
    await shot('home')
    const life=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-duck-town-life-v1')))
    assert.deepEqual(life.cake,{...cake,rotation:0})
    assert.deepEqual(life.flowers,flowers)
    assert.deepEqual(errors,[])
    console.log('OK • eight shapes, drag, erase, foot icing, undo, ribbons, finished gifts and home')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
