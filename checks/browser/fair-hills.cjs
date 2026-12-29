const check=require('./fair-support.cjs')
check('hills',async({p,assert,el,on,wait,cmd,key,menu,url,saved,shot,size,start,result})=>{
 await url('meadow.html')
 await menu()
 const live=()=>el('#fair-run:not([hidden])').count()
 const count=()=>el('#fair-run .f-progress b').innerText().then(s=>Number(s.split('/')[0]))
 async function sweep(what){
  if(await el('[data-do=arrive]').isVisible())await cmd('arrive')
  await on('body.f-arrived[data-fair='+what+']')
 }
 async function boat(level){
  await sweep('slalom')
  let holding='',last=-1
  if(!level)await shot('slalom')
  for(let k=0;k<1060;k++){
   const s=await el('#fair-run').evaluate(el=>el.hidden?null:el.querySelector('.f-heading')?.className)
   if(!s)break
   const need=s.split(' ').at(-1),control=({up:'w',left:'a',right:'d',down:'s'})[need]
   assert(control)
   if(holding!==control){
    if(holding)await p.keyboard.up(holding)
    holding=control;await p.keyboard.down(control)
   }
   await wait(41)
  }
  if(holding)await p.keyboard.up(holding)
 }
 async function catchFish(level){
  if(level>0)await sweep('angler')
  await on('body.f-arrived .river-hud [aria-label="钓鱼 F"]')
  const f='.play-panel.fishing'
  let turns=0
  while(await live()&&turns++<9){
   await key('f')
   await on(f+'[data-phase=bite]')
   await p.keyboard.down('f')
   await on(f+'[data-phase=reel]')
   let held=true
   if(turns===1)await shot('fishing-'+level)
   for(let i=0;i<320;i++){
    const phase=await el(f).evaluate(el=>{
     if(el.hidden||el.dataset.phase!=='reel')return null
     const n=k=>parseFloat(el.querySelector('.line-track '+k).style.left)
     return n('b')-n('i')-19
    })
    if(phase===null)break
    if(held&&phase>3.1){await p.keyboard.up('f');held=false}
    else if(!held&&phase< -3.1){await p.keyboard.down('f');held=true}
    await wait(68)
   }
   if(held)await p.keyboard.up('f')
   await wait(520)
  }
 }
 async function ride(level){
  await sweep('swing')
  const n=[3,5,8][level]
  for(let j=0;j<32&&await live();j++){
   await on('.play-panel.swing.ready')
   await key('Space')
   if(j===0)await shot('swing-'+level)
   await wait(280)
  }
 }
 async function gather(level){
  await sweep('petals')
  await on('#festival[data-game=peach]')
  const goal=[5,8,12][level]
  assert.equal(Number(await el('#festival .progress-line').getAttribute('aria-valuemax')),goal)
  if(level===2)await size(390,844)
  for(let k=0;k<goal+4;k++){
   const place=el('#festival .falling')
   await place.waitFor()
   await place.click()
   if(k===0)await shot('gather-'+level)
   await place.waitFor({state:'hidden'})
   const n=Number(await el('#festival .progress-line').getAttribute('aria-valuenow'))
   if(n===goal)break
  }
  await size()
 }
 async function chimes(level){
  await sweep('echo')
  await on('#festival[data-game=bells]')
  const btn=k=>el('#festival [data-tap="'+k+'"]')
  for(const len of [[3,4],[4,5,6],[5,6,7,8]][level]){
   await btn('0').waitFor()
   await p.waitForFunction(()=>document.querySelector('#festival [data-tap="0"]:enabled'))
   await btn('hint').click()
   if(len===level+3)await shot('echo-'+level)
   for(let j=0;j<len;j++){
    const ix=await el('#festival .next').getAttribute('data-tap')
    assert(ix)
    await key(String(+ix+1))
   }
  }
 }
 for(const [id,solve] of [['slalom',boat],['angler',catchFish],['swing',ride],['petals',gather],['echo',chimes]]){
  for(const level of [0,1,2]){
   await start(id,level)
   await solve(level)
   await result(id,level)
  }
 }
 const scores=(await saved()).best
 assert.equal(['slalom','angler','swing','petals','echo'].flatMap(id=>scores[id]).filter(Boolean).length,15)
 await cmd('close')
 await key('m');await on('#trail-map[open]')
})
