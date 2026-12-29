const {chromium}=require('playwright'),assert=require('node:assert/strict')
const site=process.env.SITE
if(!['127.0.0.1','localhost'].includes(new URL(site).hostname))throw Error('Local server required')
const fs=require('node:fs'),path=require('node:path')
const out=process.env.RESULTS||path.join(__dirname,'results','journal')
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:960,height:610},reducedMotion:'reduce'})
 p.setDefaultTimeout(52000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const key=k=>p.keyboard.press(k),click=s=>p.click(s),wait=t=>p.waitForTimeout(t),sel=s=>p.waitForSelector(s)
 const shot=async name=>{await wait(180);await p.screenshot({path:path.join(out,name+'.jpg'),quality:91})}
 const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('little-duck-outing-v1')))
 const mark=async k=>{const s=await save();console.log(k,s.stamps.join(','));assert(s.stamps.includes(k))}
 const trip=async (n,id)=>{
   await key('j');await click('#outing [data-page="'+n+'"]');await click('#outing [data-trip="'+id+'"]')
   if(n===0)return
   await sel('html.ready #hike');await wait(320);await sel('#hike:not(.walking)');await wait(360)
   console.log('landed',id,await p.locator('#hike').getAttribute('title'))
 }
 const act=s=>click('#workroom [data-action="'+s+'"]')
 const fish=async name=>{
  await sel('.river-hud:visible');await key('f');await sel('.fishing[data-phase=bite]')
  await p.keyboard.down('f');await sel('.fishing[data-phase=reel]');let hold=true
  for(let i=0;i<220;i++){
   const [phase,gap]=await p.evaluate(()=>{const panel=document.querySelector('.fishing');return [panel.dataset.phase,parseFloat(panel.querySelector('.line-track i').style.left)+19-parseFloat(panel.querySelector('.line-track b').style.left)]})
   if(phase!=='reel')break
   if(gap>4&&!hold){await p.keyboard.down('f');hold=true}
   if(gap< -4&&hold){await p.keyboard.up('f');hold=false}
   await wait(65)
  }
  await p.keyboard.up('f')
  await sel('.fishing[data-phase=catch]');await mark(name);await shot(name)
 }
 try{
  await p.goto(site+'/index.html')
  await sel('#outing-open')
  await trip(0,'cake')
  for(let i=0;i<4;i++)await act('stir')
  await act('oven');await act('tab-things');await act('topping-4');await act('sprinkle');await act('finish');await mark('cake')
  await act('go-post');await act('who-2');await act('send');await mark('mail');await shot('小猫回信');await act('exit')
  await trip(0,'flowers')
  for(let i of [0,1,2,1,0])await act('stem-'+i)
  await act('tie');await act('ribbon-1');await act('finish');await mark('flowers')
  await shot('花束');await act('exit')
  await trip(1,'swing')
  await sel('.swing .mount');await key('e')
  for(let i=0;i<20 && (await save()).swings<3;i++){
    await sel('.swing.riding.ready');await key('Space');await wait(300)
  }
  await mark('swing');await shot('秋千');await key('Escape')
  await trip(1,'boat')
  await sel('.river-hud[data-state=board]');await key('e');await sel('.river-hud[data-state=row]')
  await p.keyboard.down('a')
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('little-duck-outing-v1')).stamps.includes('boat'),null,{timeout:13000})
  await p.keyboard.up('a');await mark('boat');await shot('划船')
  await fish('fish')
  await key('e');await wait(500)
  await trip(2,'peach');await click('#festival-play');await sel('#festival[data-game=peach]')
  const mapping=[]
  const active=async()=>p.evaluate(()=>document.querySelector('.festival-keys button.aim')?.dataset.tap??null)
  for(let j=1;j<=3;j++){await key(String(j));await wait(60);mapping.push([j,Number(await active())+1]);if(j===1)await shot('接花数字1')}
  assert.deepEqual(mapping,[[1,1],[2,2],[3,3]])
  for(let i=0;i<700;i++){
   const which=await p.evaluate(()=>document.querySelector('.festival-keys button.falling:not(.aim)')?.dataset.tap)
   if(which!==undefined)await click('#festival .festival-keys [data-tap="'+which+'"]')
   if((await save()).stamps.includes('peach'))break
   if(i===12)await shot('接花')
   await wait(100)
  }
  await mark('peach');await sel('#festival [data-tap=again]');await key('Escape')
  await trip(2,'pond');await fish('pond')
  await trip(2,'bells');await click('#festival-play')
  await sel('#festival[data-game=bells]');await shot('风铃')
  await sel('#festival .festival-keys button:enabled')
  await key('3');await wait(90)
  assert.equal(await active(),'2')
  await key('1');await wait(90)
  assert.equal(await active(),'0');await shot('风铃数字1')
  await click('#festival [data-tap=repeat]')
  for(let i=0;i<7;i++){
    await sel('#festival .festival-keys button:enabled')
    await click('#festival [data-tap=hint]')
    const next=await sel('#festival .festival-keys button.next')
    await next.click()
    await wait(170)
  }
  await mark('bells');await sel('#festival [data-tap=again]');await key('Escape')
  await key('j');await sel('#outing [data-equip]');await shot('九章');await click('#outing [data-equip]')
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('little-duck-outing-v1')).star)
  await key('c');await sel('#shutter');await key('p')
  await sel('#review[open] img')
  const photo=await p.locator('#review img').evaluate(i=>[i.naturalWidth,i.naturalHeight])
  await shot('山顶照');await click('#again');await key('Escape')
  await click('#town');await sel('#outing-open')
  await trip(0,'cake')
  for(let i=0;i<4;i++)await act('stir')
  await act('oven');await act('tab-things');await sel('[data-action="topping-7"]')
  assert.equal(await p.locator('#workroom [data-action^=topping-]').count(),8)
  await shot('山野糖饰')
  await act('exit')
  await p.reload();await sel('#outing-open')
  const book=await save()
  assert.equal(book.stamps.length,9);assert(book.star);assert(photo.every(v=>v>0))
  console.log('fresh, all stamps + star + reload + photo',photo,JSON.stringify(book),errors)
  assert.deepEqual(errors,[])
 }catch(e){
  console.error(e,errors)
  console.log(await save(),await p.locator('body').innerText().catch(()=>null))
  await shot('出游中断')
  process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
