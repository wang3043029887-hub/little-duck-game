const check=require('./fair-support.cjs')
check('town',async({p,assert,el,on,wait,cmd,key,menu,url,saved,shot,size,start,result})=>{
 await url('index.html')
 await shot('fair-street')
 await p.mouse.click(481,349)
 await on('#fair[open]')
 await shot('fair-lobby')
 await cmd('decorate')
 await el('[data-do=scene-stars]').focus()
 await key('Enter')
 assert.equal(await saved(),null)
 await cmd('sky-day');await cmd('street');await shot('fair-day')
 await key('y')
 await cmd('visit-pairs');await cmd('rules');await shot('pair-help')
 await key('Escape');await key('Escape')
 await size(390,844);await shot('phone-menu');await size()
 async function flip(){
  const cards=el('#fair .f-cell')
  const n=await cards.count(),known=new Map(),found=new Set()
  const next=()=>Array.from({length:n},(_,i)=>i).find(i=>!known.has(i))
  async function turn(i){
   assert(Number.isInteger(i))
   await cards.nth(i).click()
   const s=await cards.nth(i).getAttribute('aria-label')
   assert(!s.includes('未翻开'))
   known.set(i,s.split('，')[1])
   return known.get(i)
  }
  function twin(i){return [...known.keys()].find(j=>j!==i&&known.get(j)===known.get(i)&&!found.has(j))}
  while(found.size<n){
   const i=[...known.keys()].find(j=>!found.has(j)&&twin(j)!=null)??next()
   const a=await turn(i),j=twin(i)??next()
   const b=await turn(j)
   if(a===b){found.add(i);found.add(j)}
   else await p.waitForFunction(()=>!document.querySelector('.f-up:not(.f-found)'))
  }
 }
 async function water(){
  for(let k=0;k<30;k++){
   if(!await el('#fair[data-screen=play] .f-page:not([inert])').count())return
   await cmd('idea')
   const count=Number((await el('#fair .f-note').innerText()).match(/\d+/)?.[0])
   assert(count>0&&count<4)
   for(let j=0;j<count;j++)await key('Space')
  }
  assert.fail('water hint stuck')
 }
 async function pack(){
  await cmd('rotate');await cmd('undo')
  for(let k=0;k<10;k++){
   if(!await el('#fair[data-screen=play] .f-page:not([inert])').count())return
   await cmd('idea');assert(await el('.f-corner').count())
   await key('Space')
  }
  assert.fail('drawer hint stuck')
 }
 async function cook(tier){
  const pan=el('.f-pan').first()
  const total=2*tier+2
  // Start multiple pans together on the last round of each shift.
  let served=0
  while(served<total){
   const batch=Math.min(total-served,1+tier)
   for(let i=1;i<=batch;i++)await key(String(i))
   for(let side=1;side<=2;side++){
    await p.waitForSelector('.f-pan[data-stage="'+side+'"].f-ready')
    for(let i=1;i<=batch;i++){
     await p.waitForSelector('[data-do="pan-'+(i-1)+'"].f-ready')
     await key(String(i))
    }
    if(side===1&&served===0)await shot('stove-cooking-'+tier)
   }
   for(let i=1;i<=batch;i++){
    const taste=await el('.f-diners').getAttribute('aria-label')
    await key(taste.includes('可可')?'e':taste.includes('蜂蜜')?'q':'w')
    if(served===0)await shot('stove-topping-'+tier)
    await key(String(i));served++
   }
  }
 }
 for(const [id,solve] of [['pairs',flip],['drawer',pack],['pipes',water],['stove',cook]]){
  for(const level of [0,1,2]){
   if(id!=='stove'&&level===1)await size(390,844)
   await start(id,level)
   await key('Escape');await on('#fair[data-screen=pause]');await key('Escape')
   await shot(id+'-'+level)
   await solve(level)
   await result(id,level);await size()
  }
 }
 for(const level of [0,1,2]){
  await start('mail',level)
  for(let k=0;k<[2,3,6][level];k++){
   await el('#fair-run .f-friend:enabled').first().click()
   await on('#fair-run .f-ask')
   const want=(await el('#fair-run .f-ask').getAttribute('aria-label')).split('要').at(-1).split('的')[0]
   const letter=el('#fair-run .f-letter[aria-label="'+want+'信"]')
   if(!k){
    await shot('mail-'+level)
    await el('#fair-run .f-letter:not([aria-label="'+want+'信"])').first().click()
    assert(await el('.f-ask').isVisible())
   }
   await letter.click()
  }
  await result('mail',level)
  await start('seek',level)
  for(let k=0;k<3+level*2;k++){
   const prize=el('#fair-run .f-egg:enabled').first()
   if(!await el('[data-do=collect]').count()){
    await prize.click()
    if(!await el('[data-do=collect]').count())await cmd('hint-walk')
   }
   await on('[data-do=collect]')
   if(!k)await shot('seek-'+level)
   await key('e')
  }
  await result('seek',level)
 }
 await cmd('decorate');await cmd('sky-night');await cmd('scene-glow')
 await cmd('street');await shot('fair-lanterns')
 await url('index.html')
 const save=await saved()
 assert.equal(save.scene,'glow');assert.equal(save.sky,'night')
 assert.equal(Object.values(save.best).flat().filter(Boolean).length,18)
 await shot('fair-glow')
})
