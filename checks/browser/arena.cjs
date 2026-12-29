const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const site=process.env.SITE||'http://127.0.0.1:52992'
const out=process.env.ARENA_OUT||path.join(__dirname,'results','arena')
fs.mkdirSync(out,{recursive:true})
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,reducedMotion:'reduce'})
 const errors=[],stats={}
 const tap=cmd=>p.locator('[data-cmd="'+cmd+'"]:visible').last().tap()
 const frames=n=>p.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)},n)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 p.setDefaultTimeout(28000)
 const shot=async tag=>{
  await frames(4)
  stats[tag]=await p.evaluate(()=>window.viewCounts)
  await p.screenshot({path:path.join(out,tag+'.jpg'),quality:95})
 }
 try{
  await p.goto(site+'/hammer.html?check')
  await p.waitForSelector('#choice:visible')
  await p.evaluate(async()=>{
   const {Scene}=await import('three')
   const after=Scene.prototype.onAfterRender
   Scene.prototype.onAfterRender=function(renderer,...args){
    after.call(this,renderer,...args)
    const {calls,triangles}=renderer.info.render
    window.viewCounts={calls,triangles}
   }
  })
  for(const mode of ['journey','elite']){
   await tap('mode-'+mode)
   for(let i=1;i<=3;i++){
    await p.keyboard.press(String(i))
    const name=await p.locator('.island-id b').innerText()
    await shot(name)
    console.log(name,stats[name])
   }
  }
  fs.writeFileSync(path.join(out,'render.json'),JSON.stringify(stats,null,2)+'\n')
  if(process.env.ARENA_BEFORE)return
  for(const [width,height] of [[320,568],[352,700],[390,844],[430,932],[540,860],[568,320],[649,760],[680,435],[768,1024],[820,390],[1024,650],[1280,800]]){
   await p.setViewportSize({width,height});await frames(4)
   const layout=await p.evaluate(()=>{
    const tray=document.querySelector('.tray').getBoundingClientRect()
    const list=[...document.querySelectorAll('.tray button')].map(b=>b.getBoundingClientRect())
    return {contained:list.every(b=>b.x>=tray.x-1&&b.y>=tray.y-1&&b.right<=tray.right+1&&b.bottom<=tray.bottom+1&&b.right<=innerWidth&&b.bottom<=innerHeight),
     distinct:list.every((b,i)=>list.slice(i+1).every(c=>b.right<=c.x+1||c.right<=b.x+1||b.bottom<=c.y+1||c.bottom<=b.y+1))}
   })
   assert(layout.contained&&layout.distinct,width+' controls '+JSON.stringify(layout))
   if([320,390,568].includes(width))await shot('精英-'+width)
  }
  for(const [i,name] of ['铃兰卫士','潮汐蜂后','星环角兽'].entries()){
   await p.keyboard.press(String(i+1))
   await tap('guide')
   assert((await p.locator('dialog[open]').innerText()).includes(name))
   await tap('close');await tap('start')
   await p.waitForFunction(()=>hammerStatus().state?.marks.some(h=>!h.done&&h.elapsed>=0))
   assert.equal(await p.locator('#rival').innerText(),name)
   await shot('预警-'+name)
   // Let the enemy's second attack play through without interrupting it. The
   // delayed pearl needs a fresh pool slot even when the preceding tide hit.
   const second=['vine','surge','orbit'][i]
   await p.waitForFunction(move=>hammerStatus().state.marks.some(h=>h.type==='disk'&&h.move===move&&h.elapsed>.08&&!h.done),second)
   const elapsed=await p.evaluate(()=>hammerStatus().state.elapsed)
   await shot('二式-'+name)
   await p.waitForFunction(t=>hammerStatus().state.elapsed>t+1.2,elapsed)
   assert.deepEqual(errors,[])
   await tap('pause')
   await tap('back')
  }
  assert.deepEqual(errors,[])
  console.log('All five modes fit 12 layouts. Three elite rivals, their warnings, second attacks, tips and pause/return verified.')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
