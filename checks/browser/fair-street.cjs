const check=require('./fair-support.cjs')
check('street',async({p,assert,el,on,wait,cmd,key,menu,url,saved,shot,size,journey})=>{
 await url('index.html?fair=open')
 await on('#fair[data-screen=list]')
 assert(!p.url().includes('fair='))
 if(journey){
  assert.equal(Object.values((await saved()).best).flat().filter(Boolean).length,42)
  await shot('all-42')
 }
 await cmd('decorate');await cmd('edit')
 await on('.lot-tray')
 const initial=await saved()
 const sample=name=>shot((journey?'fair-':'fresh-')+name)
 await key('1');await key('r');await key('c')
 await key('m');await key('ArrowRight');await key('m')
 await key('z')
 await key('Escape')
 assert.deepEqual(await saved(),initial)
 await cmd('edit')
 await key('9')
 if(journey){
  assert.equal(await el('[data-do=accept]').getAttribute('aria-disabled'),'false')
  await shot('fair-ferris')
 }else{
  await el('[data-do=accept]').focus()
  await key('Enter')
  assert(await el('.lot-view').isVisible())
  assert.deepEqual(await saved(),initial)
  await key('1')
 }
 for(const [w,h] of [[320,568],[390,844],[568,320],[844,390],[1024,600],[1366,768]]){
  await size(w,h);await wait(190)
  const clipped=await el('#fair button').evaluateAll(nodes=>nodes.filter(n=>{
   const b=n.getBoundingClientRect()
   return Math.round(b.left)<0||Math.round(b.top)<0||Math.round(b.right)>innerWidth||Math.round(b.bottom)>innerHeight
  }).map(n=>n.dataset.do))
  assert.deepEqual(clipped,[],'cropped at '+w+'x'+h)
  if(w===390)await sample('lot-phone')
  if(w===568)await sample('lot-wide')
 }
 const entries=['ferris','tea','float','books','soda','spring','luna','round']
 if(journey){
  for(const [i,id] of entries.entries()){
   if(i)await cmd('after')
   await cmd('item-'+id)
   await cmd('tone-'+[0,1,4,0,2,3,4,1][i])
   await shot('fair-lot-'+id)
  }
 }
 await cmd('accept')
 await on('#fair-open')
 let data=await saved()
 if(journey)assert.deepEqual(data.lots.map(v=>v.id),entries)
 assert.equal(data.lots[0].id,journey?'ferris':'whirl')
 await p.reload();await on('#fair-open')
 assert.deepEqual(await saved(),data)
 await sample('filled')
 await menu();await cmd('decorate')
 await cmd('scene-classic');await cmd('street');await wait(250)
 assert.deepEqual((await saved()).lots,data.lots)
 await sample('classic')
 await menu();await cmd('decorate');await cmd('scene-'+(journey?'bloom':'flags'));await cmd('sky-day')
 await cmd('edit')
 await cmd('swap');await cmd('after');await cmd('swap')
 await cmd('accept')
 assert.deepEqual((await saved()).lots.slice(0,2),[data.lots[1],data.lots[0]])
 await menu();await cmd('decorate');await cmd('edit')
 await key('Delete');await key('z')
 await key('m');await key('ArrowRight');await key('m');await cmd('accept')
 assert.deepEqual((await saved()).lots,data.lots)
 await sample('filled-day')
 await url('index.html?visit=boutique')
 await menu();await cmd('decorate');await cmd('street')
 await on('nav')
 await wait(180)
 assert(!await el('#shop').isVisible())
 console.log('street verified',journey?'42 tickets with 8 occupied locations':'fresh save')
})
