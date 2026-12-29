// Render the exact same pose twice without advancing the simulation. Only this
// isolated browser test switches the distant index buffers off for comparison.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs')
const base=process.env.SITE||'http://127.0.0.1:52992'
const root=process.env.DETAIL_OUT||path.join(__dirname,'results','street-detail')
fs.mkdirSync(root,{recursive:true})
const out=root+path.sep
async function check(page){
 const assert=require('node:assert/strict')
 const measure=async opts=>page.evaluate(async({tag,write})=>{
  const {Mesh}=await import('three')
  const {r,s,c}=await new Promise(resolve=>{
   const after=Mesh.prototype.onAfterRender
   Mesh.prototype.onAfterRender=function(r,s,c){
    after.apply(this,arguments)
    if(!c.isPerspectiveCamera||s.type!=='Scene')return
    Mesh.prototype.onAfterRender=after
    resolve({r,s,c})
   }
  })
  const before=s.onBeforeRender
  const full=new Map()
  s.traverse(o=>{if(o.userData.streetExterior)full.set(o,o.geometry)})
  let hi=true,active=[]
  const detail=o=>{
   let n=o
   while(!n.name&&n.parent)n=n.parent
   return n.name||'unknown'
  }
  s.onBeforeRender=function(...args){
   before.apply(this,args)
   for(const [o,g] of full){
    if(o.geometry!==g){
     if(hi)o.geometry=g
     else active.push([detail(o),o.geometry.index.count/3,g.index.count/3])
    }
   }
  }
  const gl=r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  function capture(){
   r.render(s,c)
   const px=new Uint8Array(w*h*4)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px)
   const data=write?r.domElement.toDataURL('image/jpeg',.95).split(',')[1]:null
   return {px,data,calls:r.info.render.calls,triangles:r.info.render.triangles}
  }
  try{
   const a=capture()
   hi=false
   const b=capture()
   let delta=0,strong=0,sharp=0
   for(let i=0;i<a.px.length;i+=4){
    const dif=(Math.abs(a.px[i]-b.px[i])+Math.abs(a.px[i+1]-b.px[i+1])+Math.abs(a.px[i+2]-b.px[i+2]))/3
    delta+=dif;if(dif>24)strong++;if(dif>80)sharp++
   }
   const restored=[...full].every(([o,g])=>o.geometry===g)
   return {tag,full:full.size,swapped:active.length,restored,calls:[a.calls,b.calls],triangles:[a.triangles,b.triangles],mean:+(delta/w/h).toFixed(3),strongPct:+(strong*100/w/h).toFixed(4),sharp,active,prior:a.data,after:b.data}
  }finally{s.onBeforeRender=before}
 },opts)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const waitForMesh=()=>{
  const task=page.waitForEvent('worker',{predicate:w=>w.url().includes('/street-mesh.mjs')})
  return task.then(w=>new Promise(resolve=>w.on('close',resolve)))
 }
 page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Worker'))console.log(m.text())})
 let rows=[]
 for(const [tag,url,w,h] of [['入口','',1280,800],['拱门','?return',1280,800],['竖屏','',390,844]]){
  await page.setViewportSize({width:w,height:h})
  const work=waitForMesh()
  await page.goto(base+'/index.html'+url)
  await page.locator('#loading').waitFor({state:'detached'})
  let timer
  try{await Promise.race([work,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Background mesh work stalled')),18000))])}
  finally{clearTimeout(timer)}
  await page.waitForTimeout(200)
  const {prior,after,...data}=await measure({tag,write:true})
  fs.writeFileSync(out+tag+'-原.jpg',Buffer.from(prior,'base64'))
  fs.writeFileSync(out+tag+'-后.jpg',Buffer.from(after,'base64'))
  const {active,...details}=data
  console.log(JSON.stringify(details))
  assert(data.full>0&&data.restored&&data.calls[0]===data.calls[1])
  assert(data.mean<.45&&data.strongPct<.15,tag+' visible difference')
  if(tag==='拱门'){
   assert.equal(data.mean,0)
   assert(!active.some(([name])=>name==='MeadowArch'))
  }else assert(data.triangles[1]<data.triangles[0]*.85,tag+' did not reduce distant geometry')
  rows.push(data)
 }
 assert.deepEqual(errors,[])
 fs.writeFileSync(out+'street-detail.json',JSON.stringify(rows,null,2))

 await page.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined}))
 await page.goto(base+'/index.html')
 await page.locator('#loading').waitFor({state:'detached'})
 const original=await measure({tag:'no worker',write:false})
 assert(original.restored&&original.swapped===0&&original.mean===0)
 assert.equal(original.triangles[0],original.triangles[1])
 await page.locator('#hammer-trip').click()
 await page.locator('[data-cmd=mode-elite]').waitFor()
 assert.deepEqual(errors,[])
 console.log('Full meshes still work without background workers')
}
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{await check(await browser.newPage({viewport:{width:1280,height:800}}))}finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
