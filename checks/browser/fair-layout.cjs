const check=require('./fair-support.cjs')
check('layout',async({p,assert,el,on,wait,cmd,key,menu,url,saved,shot,size,start})=>{
 const report={}
 const screen=async(name,ms)=>{if(['size-seek-568','size-drawer-390','size-stove-320','size-echo-568','size-harvest-568'].includes(name)){await wait(ms);await shot(name)}}
 const dimensions=[[320,568],[390,844],[568,320],[667,375],[844,390],[800,520],[768,1024],[1024,600],[1366,768]]
 async function scan(name,selector="#fair button",screens=[]){
  for(const [w,h] of dimensions){
   await size(w,h)
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const metrics=await p.evaluate(selector=>{
    const fit=n=>n.getBoundingClientRect()
    const visible=n=>n.checkVisibility({checkVisibilityCSS:true})&&fit(n).width>0
    const nodes=[...document.querySelectorAll(selector)].filter(visible)
    const problems=[]
    for(const el of nodes){
      const rect=fit(el),label=el.dataset.do||el.id||el.className
      const x=rect.left+rect.width*.5,y=rect.top+rect.height*.5
      if(rect.left<-1||rect.top<-1||rect.right>innerWidth+1||rect.bottom>innerHeight+1)problems.push(label+':edge')
      else if(!el.contains(document.elementFromPoint(x,y))&&!el.matches(':disabled')&&!el.closest('[inert]'))problems.push(label+':behind')
      if(rect.width<28||rect.height<28)problems.push(label+':tiny')
    }
    const page=document.querySelector('#fair[open] .f-page:not([inert])')
    if(page&&page.scrollHeight-page.clientHeight>2)problems.push('page:+'+(page.scrollHeight-page.clientHeight))
    if(page&&page.scrollWidth-page.clientWidth>2)problems.push('page:x+'+(page.scrollWidth-page.clientWidth))
    return problems
   },selector)
   if(metrics.length){
    const msg=name+' '+w+' '+[...new Set(metrics.map(x=>x.replace(/(cell|item|tone|card)-\w+/,'$1')))].slice(0,5).join(',')
    console.log(msg)
    report[name+'-'+w]=metrics
   }
   if(screens.includes(w))await screen('size-'+name+'-'+w,30)
  }
  await size(1366,768)
 }

 await url('index.html')
 await scan('outside','#fair-open',[320,568])
 await key('y')
 await scan('list',undefined,[320,568])
 await cmd('trails');await scan('trails',undefined,[320])
 await key('Escape')
 await cmd('decorate');await scan('decorate',undefined,[320,568])
 await cmd('edit');await cmd('item-round');await scan('edit',undefined,[568])
 await key('Escape');await cmd('visitors');await scan('visitors')
 await cmd('find-0');await scan('find')
 for(let i=0;i<5;i++)await key('ArrowLeft')
 for(let i=0;i<3;i++)await key('ArrowUp')
 await key('Space');await on('.vf-printed');await scan('caught')
 await key('Escape');await key('Escape');await cmd('picture')
 await scan('camera',undefined,[320,568])
 await key('Escape');await key('Escape')
 for(const id of ['stove','pairs','pipes','drawer','toss']){
  await start(id,2)
  await el('#fair .f-tools>*').first().waitFor()
  await scan(id,undefined,[320,390,568])
  await key('Escape')
  if(id==='drawer'){await scan('help','#fair .f-paused button',[320,568])}
  await cmd('list')
 }
 for(const id of ['seek','mail']){
  await start(id,2);if(id==='seek')await cmd('egg-0')
  await scan(id,'#fair-run button',[320,390,568])
  await key('y');await cmd('list')
 }
 for(const filename of ["meadow.html","manor.html"]){
  await url(filename)
  await el('#fair-open').waitFor({state:'visible',timeout:60000})
  await scan(filename.slice(0,4),'#fair-open',[320,390,568,800])
  await key('y');if(await el('#fair[data-screen=offer]').count())await cmd("list")
  await scan(filename.slice(0,4)+'list',undefined,[320,568])
  for(const id of filename.startsWith('me')?['slalom','angler','swing','echo','petals']:['harvest','targets']){
   await start(id,2)
   if(await el('#fair-run [data-do=arrive]').isVisible())await cmd('arrive')
   if(filename.startsWith('me'))await el('.f-arrived').waitFor()
   await wait(300)
   if(id==='harvest')assert(!/丰收接力中/.test(await el('#toast').innerText()))
   await scan(id,id==='targets'?'#fair button':'#fair-run button,.river-pad button,#festival button,.river-hud button,.play-panel button',[320,390,568,844])
   await key('y');await cmd('list')
  }
 }
 console.log("metrics",Object.keys(report).length)

 assert.deepEqual(report,{})
 await size(390,844)
 await url('index.html')
 await el('#fair-open').tap()
 await el('[data-do=visit-pairs]').tap()
 await el('[data-do=start]').tap()
 await el('#fair .f-cell').first().tap()
 await wait(180)
 await shot('touch-card')
 assert.equal(await el('#fair .f-cell.f-up').count(),1)
 await el('#fair [data-do=pause]').first().tap()
 await el('[data-do=quit]').tap()
 assert.equal(await saved(),null)
})
