// Locate toy bases and red target rims in the pixels that Playwright captures.
// No renderer state, collision data, or game clock is available to this check.
const check=require('./fair-support.cjs')
check('arcade',async({p,assert,el,on,wait,cmd,key,menu,url,saved,shot,size,start,result})=>{
 const canvas=el('#fair .f-board canvas')
 const data=async(toss,cell)=>{
  const png=(await canvas.screenshot()).toString('base64')
  return p.evaluate(async({png,toss,cell})=>{
   const frame=new Image()
   frame.src='data:image/png;base64,'+png
   await frame.decode()
   const w=frame.width,h=frame.height,b=document.createElement('canvas')
   b.width=w;b.height=h
   const ctx=b.getContext('2d')
   ctx.drawImage(frame,0,0)
   const d=ctx.getImageData(0,0,w,h).data
   function pixel(x,y){return ((Math.round(y)*w+Math.round(x))*4)}
   if(toss){
    const row=cell<3?-.71:.71
    const u=Math.min(h/4.37,w/7.05),v=Math.hypot(8.2,7)
    const cx=w/2+(cell%3-1)*1.78*u,cy=h/2+u*(.49*7+row*8.2)/v
    let sum=0,n=0
    for(let x=cx-u*.89;x<cx+u*.89;x+=2)for(let y=cy-u*.068;y<cy+u*.21;y+=2){
     const i=pixel(x,y)
     if(d[i]>139&&d[i+2]<182){n++;sum+=x}
    }
    const dx=n?(sum/n-cx)/u:0
    return {x:cx,y:h/2+u*(.11*7+row*8.2)/v,dx,n,u}
   }
   const u=Math.min(w/7.05,h/4.58)
   let best=0,point=null
   for(let x=w/2-2.64*u;x<w/2+2.64*u;x+=4)for(let y=h/2-1.1*u;y<h/2+1.1*u;y+=4){
    const c=pixel(x,y)
    if(d[c]<220||d[c+1]<119||d[c+2]>150)continue
    let s=0
    for(let i=0;i<24;i++){
     const a=i*Math.PI/12,k=pixel(x+u*.403*Math.cos(a),y+u*.403*Math.sin(a))
     if(d[k]>158&&d[k+1]<148&&d[k+2]<139&&d[k]-d[k+1]>66)s++
    }
    if(s>best){best=s;point={x,y,best}}
   }
   return point
  },{png,toss,cell})
 }
 async function aim(point){
  const box=await canvas.boundingBox()
  await p.mouse.click(box.x+point.x,box.y+point.y)
 }
 async function shots(id,tier){
  const tossing=id==='toss'
  for(let retry=0;retry<4;retry++){
   if(retry){await cmd('start');await on('#fair .f-board canvas')}
   await wait(450)
   await shot(id+'-'+tier)
   const max=tossing?[6,6,7][tier]:[8,12,16][tier]
   let i=0
   for(let k=0;k<max&&await el('#fair[data-screen=play]').count();k++){
    const before=await el('#fair .f-stats').innerText()
    if(tossing){
     let target,prev
     for(let f=0;f<42;f++){
      target=await data(true,i)
      if(tier<2)break
      // Lead the toy as it crosses the centre of its sweep.
      if(prev&&Math.abs(target.dx)<.14&&Math.abs(target.dx-prev.dx)>.018){
       target.x+=Math.sign(target.dx-prev.dx)*target.u*.58
       break
      }
      prev=target
     }
     if(!tier&&!k){
      const box=await canvas.boundingBox()
      await p.mouse.move(box.x+box.width*.5,box.y+box.height*.5)
      await p.mouse.down()
      await p.mouse.move(box.x+target.x,box.y+target.y,{steps:6})
      await p.mouse.up()
      await shot('toss-flight')
     }else await aim(target)
     await wait(1350)
    }else{
     let point=null
     for(let f=0;f<20;f++){point=await data(false);if(point?.best>=14)break}
     assert(point,'visible star')
     await aim(point)
     await wait(220)
    }
    if(!await el('#fair[data-screen=play] .f-page:not([inert])').count())break
    if(before!==await el('#fair .f-stats').innerText())i++
   }
   await on('#fair[data-screen=result]')
   if((await saved())?.best?.[id]?.[tier]>0)return
  }
  assert.fail('Could not beat '+id+' '+tier)
 }
 await url('index.html?visit=bench')
 await el('#fair-open').click()
 await cmd('list')
 for(const level of [0,1,2]){
  await start('toss',level)
  await shots('toss',level)
  await result('toss',level)
 }
 await cmd('tab-farm')
 await start('targets',0)
 await p.waitForURL(/manor.html/)
 await shots('targets',0);await result('targets',0)
 for(const level of [1,2]){
  await start('targets',level);await shots('targets',level);await result('targets',level)
 }
 const scores=(await saved()).best
 assert.equal(['toss','targets'].flatMap(id=>scores[id]).filter(Boolean).length,6)
 await cmd('tab-town');await start('drawer',0)
 await p.waitForURL(/index.html/)
 await on('#fair .f-drawer')
 await key('Escape');await cmd('quit')
 await p.reload();await on('#fair-open');assert(!await el('#fair').isVisible())
})
