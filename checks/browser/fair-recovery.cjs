const check=require('./fair-support.cjs')
check('fair-recovery',async({p,assert,el,on,wait,cmd,key,menu,url,saved,shot,start})=>{
 // Simulate a browser that can read local storage but refuses further writes.
 await p.addInitScript(()=>{
  const original=Storage.prototype.setItem
  window.refuseSave=true
  Storage.prototype.setItem=function(key,value){
   if(window.refuseSave&&(key==='little-duck-fair-v1'||key.startsWith('little-duck-visitors-v1-'))){
    throw new DOMException('full','QuotaExceededError')
   }
   return original.call(this,key,value)
  }
 })
 await url('index.html')
 await key('b');await cmd('find-0')
 for(let i=0;i<5;i++)await key('ArrowLeft')
 for(let i=0;i<3;i++)await key('ArrowUp')
 await cmd('shoot')
 await on('.vf-printed')
 assert.match(await el('#fair strong').innerText(),/未能存档/)
 const [file]=await Promise.all([p.waitForEvent('download'),cmd('savephoto')])
 assert.equal(await file.failure(),null)
 await cmd('book');assert.equal(await el('.vf-entry img').count(),0)
 await key('Escape')
 await menu();await cmd('decorate')
 await cmd('sky-night');await on('.f-note:not([hidden])')
 assert.equal(await saved(),null)
 await key('Escape')
 await start('drawer',0)
 for(let i=0;i<9;i++){
  if(!await el('#fair[data-screen=play] .f-page:not([inert])').count())break
  await cmd('idea');await key('Space')
 }
 await on('[data-do=save]')
 await cmd('save')
 assert.equal(await saved(),null)
 await shot('fair-retry')
 await p.evaluate(()=>{window.refuseSave=false})
 await cmd('save')
 await on('[data-do=next]')
 const state=await saved()
 assert.equal(state.runs,1)
 assert.equal(Object.values(state.best).flat().filter(Boolean).length,1)
 await cmd('list');await cmd('decorate');await cmd('edit')
 await cmd('item-whirl');await cmd('tone-1')
 const other=await p.context().newPage()
 try{
  await other.goto(new URL('index.html?fair=edit',p.url()).href)
  const tap=id=>other.locator('[data-do="'+id+'"]').click({timeout:45000})
  await tap('item-whirl');await tap('tone-2');await tap('accept')
  await other.locator('#fair-open').waitFor({state:'visible'})
  const outside=await saved()
  assert.equal(outside.lots[0].paint,2)
  await p.bringToFront();await wait(100)
  await cmd('accept');await on('.f-note:not([hidden])')
  assert.deepEqual(await saved(),outside)
  await key('Escape');await cmd('edit');await cmd('after');await cmd('tone-3');await cmd('accept')
  const merged=await saved()
  assert.equal(merged.lots[0].paint,2)
  assert.equal(merged.lots[1].paint,3)
  assert.deepEqual(merged.best,state.best)
 }finally{await other.close()}
 console.log('quota, photo download, retry once and overlapping edits OK')
})
