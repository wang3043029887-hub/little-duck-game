const {chromium}=require('playwright'),assert=require('node:assert/strict')
const site=process.env.SITE,draft='little-duck-draft-v1-bakery'
const placed=[{kind:4,x:0,z:0},{kind:0,x:.7,z:0}]
const saved={step:'cake',mix:1,kind:0,work:{type:'cake',flavor:1,cream:1,layers:3,placed,piping:[{band:0,offset:0,x:0,z:1.079,kind:2,cream:1,turn:0},{band:1,offset:0,x:0,z:.993,kind:1,cream:2,turn:1.5}]},tools:{mode:'pipe',tip:1,shade:3,top:false,band:0,turn:.3}}
;(async()=>{
const b=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1055,height:1261},storageState:{cookies:[],origins:[{origin:site,localStorage:[{name:draft,value:JSON.stringify(saved)}]}]}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const action=id=>p.locator('#workroom [data-action="'+id+'"]'),click=id=>action(id).click()
const read=(k=draft)=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),k)
await p.goto(site+'/index.html?visit=bakery')
assert.equal(await action('face-foot').getAttribute('aria-pressed'),'true')
for(const f of ['foot',1,2,3]){
await click('face-'+f)
await click('ring')
const {work}=await read()
assert(work.piping.filter(x=>x.face===f).length>10)
assert.deepEqual(work.placed,placed)
assert.deepEqual(work.piping.slice(0,2),saved.work.piping)
}
await click('twist')
const updated=await read()
assert(Math.abs(updated.tools.yaw-.3)>0.2)
await p.reload()
await action('face-3').waitFor()
assert.equal(await action('face-3').getAttribute('aria-pressed'),'true')
await click('undo')
assert.equal((await read()).work.piping.filter(x=>x.face===3).length,0)
await click('redo')
assert.deepEqual((await read()).work,updated.work)
await click('finish')
await action('go-post').waitFor()
const ready={...updated.work,rotation:updated.tools.yaw}
assert.deepEqual((await read('little-duck-town-life-v1')).cake,ready)
await click('go-post')
await click('who-1')
await click('send')
await p.locator('.mail-card.reply').waitFor()
assert.deepEqual((await read('little-duck-town-life-v1')).letters[0].gift,ready)
assert.deepEqual(errors,[])
console.log('16.2 -> 22.1 side and base, rotation, undo, reload, delivery OK',ready.piping.length)
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
