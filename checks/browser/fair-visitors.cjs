const check=require('./fair-support.cjs')
check('visitors',async({p,assert,el,on,wait,cmd,key,url,saved,shot,size})=>{
 await url('index.html?visit=bench')
 await shot('bench-squirrel')
 await key('Escape')
 await url('index.html')
 await shot('visitor-street')
 const before=await saved()
 // The blue bird is the first live subject near the front door.
 await p.mouse.click(1118,307)
 await on('#fair[data-screen=find]')
 await cmd('rules');await on('.vf-help');await key('Escape')
 await cmd('book');await shot('visitor-start')
 const ids=['pip','nut','muffin','buzz','chestnut','hoot']
 const origins=[.109,-.087,.127,-.063,.077,-.116]
 async function focus(i){
  const {width:w,height:h}=p.viewportSize(),r=Math.min(w,h)
  const x=w/2-(i%2?-.235:.225)*r,y=h/2-origins[i]*r
  if(i===0){
   for(let i=0;i<5;i++)await key('ArrowLeft')
   for(let i=0;i<4;i++)await key('ArrowUp')
  }else if(i===2){
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(w/2,h/2,{steps:5});await p.mouse.up()
  }else if(i===4)await p.touchscreen.tap(x,y)
  else await p.mouse.click(x,y)
  for(let j=0;j<(i===3?2:3);j++)await key('=')
 }
 for(let i=0;i<ids.length;i++){
  if(i===1)await size(960,620)
  if(i===2)await size(568,320)
  if(i===3)await size()
  if(i===4)await size(390,844)
  if(i===5)await size()
  await key(String(i+1))
  await on('.vf-ring')
  await focus(i)
  for(let tries=0;tries<5;tries++){
   await on('.vf-ring[data-stars="3"]')
   if(i===1||i===4)await shot('visitor-aim-'+ids[i])
   if(i===3||i===4)await cmd('shoot')
   else await key('Space')
   if(!await el('.vf-printed img').isVisible()){await wait(120);if(!await el('.vf-printed img').isVisible())continue}
   if(await el('.vf-printed i.lit').count()===3)break
   await cmd('again');await focus(i)
  }
  await on('.vf-printed img')
  assert.equal(await el('.vf-printed i.lit').count(),3,ids[i])
  await shot('visitor-'+ids[i])
  if(i===4){
   const [file]=await Promise.all([p.waitForEvent('download'),cmd('savephoto')])
   assert.equal(await file.failure(),null)
   assert(file.suggestedFilename().endsWith('.jpg'))
  }
  console.log('photographed',ids[i])
  await cmd('book')
 }
 await shot('visitor-book')
 const images=await el('.vf-entry img').evaluateAll(nodes=>nodes.map(n=>n.src))
 assert.equal(images.length,6);assert.equal(new Set(images).size,6)
 await p.reload();await on('#fair-open');await wait(300);await key('b')
 await on('.vf-entry img')
 assert.deepEqual(await el('.vf-entry img').evaluateAll(nodes=>nodes.map(n=>n.src)),images)
 assert.equal(await el('.vf-book i.lit').count(),18)
 // Reopen and export a favourite without the live camera after a reload.
 await cmd('find-2')
 await on('.vf-printed')
 assert.equal(await el('.vf-printed img').getAttribute('src'),images[2])
 await key('ArrowLeft')
 assert.equal(await el('.vf-printed img').getAttribute('src'),images[1])
 await cmd('next')
 const [savedFile]=await Promise.all([p.waitForEvent('download'),cmd('savephoto')])
 const bytes=require('node:fs').readFileSync(await savedFile.path())
 assert.equal('data:image/jpeg;base64,'+bytes.toString('base64'),images[2])
 await shot('visitor-kept')
 // A weaker shot never overwrites a favourite.
 await cmd('again')
 await p.mouse.click(511,287)
 await wait(150);await cmd('shoot')
 await on('.vf-printed')
 assert.match(await el('#fair .f-top strong').innerText(),/已留最佳/)
 await cmd('book')
 assert.deepEqual(await el('.vf-entry img').evaluateAll(nodes=>nodes.map(n=>n.src)),images)
 await key('Escape')
 assert.equal(await el('.town-preview').count(),0)
 assert.deepEqual(await saved(),before)
 await p.emulateMedia({reducedMotion:'reduce'})
 await key('y');await cmd('decorate');await cmd('visitors');await cmd('find-0');await cmd('again')
 await focus(0);await on('.vf-ring[data-stars="3"]')
 await key('Escape');await key('Escape');await cmd('street')
})
