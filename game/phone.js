import {showPhoneCode} from './phone-code.mjs'
import {routes,measureFrames} from './phone-check.mjs'
import {chosenQuality} from './quality-choice.js'
const el=id=>document.getElementById(id)
const qualityName={auto:'自动',clear:'清晰',eco:'节电'}
const small=matchMedia('(max-width:730px)')
const link=showPhoneCode(el('code'),location.origin)
if(link){
 el('connection').textContent='同网试玩'
 el('address').textContent=link
 el('code').removeAttribute('hidden')
 el('invite').hidden=false
 el('sample').hidden=true
 el('qrtitle').textContent='扫码一起玩'
 el('how').textContent='连同一个 Wi-Fi，用手机相机扫码。试玩时请保持电脑上的启动窗口开启。'
 el('foot').textContent='仅在可信网络内使用。原存档与这个地址分开。测量结果只留在本页。'
 const expand=el('expand')
 function share(open){
  el('post').hidden=!open
  expand.setAttribute('aria-expanded',String(open))
  expand.textContent=open?'收起二维码':'显示二维码'
 }
 function adjust(){
  expand.hidden=!small.matches
  share(!small.matches)
 }
 expand.onclick=()=>share(el('post').hidden)
 small.addEventListener('change',adjust)
 adjust()
 const copy=el('copy'),icon=copy.innerHTML
 let timer
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(link)}
  catch{
   const range=document.createRange()
   range.selectNodeContents(el('address'))
   const selection=getSelection()
   selection.removeAllRanges()
   selection.addRange(range)
   let copied=false
   try{copied=document.execCommand('copy')}catch{}
   if(!copied){
    el('how').textContent='地址已选中，请长按复制，或让朋友直接扫码。'
    return
   }
   selection.removeAllRanges()
  }
  clearTimeout(timer)
  copy.textContent='已复制'
  timer=setTimeout(()=>copy.innerHTML=icon,1600)
 }
}else{
 el('room-guide').textContent='一台电脑可选「双人精英 → 同屏」共用键盘。想试联机，可以建房后点「双窗」。'
}

let running=null,report=null
function finish(){
 const run=running
 if(!run)return
 running=null
 clearInterval(run.timer)
 el('field').replaceChildren()
 el('test').hidden=true
 el('lobby').hidden=false
 document.body.classList.remove('running')
 el('measure').focus({preventScroll:true})
}
function card(row){
 const result=document.createElement('article')
 result.className='result'
 const title=document.createElement('b')
 title.textContent=row.name
 result.append(title)
 const line=text=>{
  const p=document.createElement('p')
  p.textContent=text;result.append(p)
 }
 if(row.error){line(row.error);return result}
 const speed=document.createElement('h3')
 speed.textContent=String(row.avg)
 const suffix=document.createElement('i')
 suffix.textContent='帧/秒'
 speed.append(suffix)
 result.append(speed)
 const chart=document.createElementNS('http://www.w3.org/2000/svg','svg')
 chart.setAttribute('viewBox','0 0 126 24')
 chart.setAttribute('aria-hidden','true')
 chart.setAttribute('preserveAspectRatio','none')
 const max=Math.max(60,...row.trend)
 const points=row.trend.map((fps,i)=>(i*126/Math.max(row.trend.length-1,1)).toFixed(1)+','+(22-20*fps/max).toFixed(1)).join(' ')
 const trace=document.createElementNS(chart.namespaceURI,'polyline')
 trace.setAttribute('points',points);trace.setAttribute('stroke','#499782')
 trace.setAttribute('stroke-width','2.5');trace.setAttribute('fill','none')
 chart.append(trace);result.append(chart)
 line('首帧 '+(row.load/1000).toFixed(2)+' 秒')
 line('慢帧 '+row.p95+' 毫秒')
 line('绘制 '+row.w+' × '+row.h)
 return result
}
function summarize(){
 const rows=running.rows
 const ok=rows.filter(r=>!r.error)
 report={game:'Heya',release:document.documentElement.dataset.release,time:new Date().toISOString(),...running.device,rows}
 finish()
 const label=qualityName[report.mode]+'画质 · '+report.width+' × '+report.height
 el('results').replaceChildren(...rows.map(card))
 const advice=ok.some(r=>r.avg<30||r.p95>50)?(report.mode==='eco'?'偏慢时可关闭其他应用再试。':'可切到「节电」后再测一次。'):''
 el('summary').textContent=label+' · '+ok.length+' / '+rows.length+' 完成。'+advice
 el('report').hidden=false
 el('measure').querySelector('span').textContent='再测一次'
 el('report').focus({preventScroll:true})
 el('report').scrollIntoView({block:'nearest'})
}
function next(){
 const run=running
 if(!run)return
 const i=run.rows.length
 if(i>=routes.length){summarize();return}
 const [key,name,url]=routes[i]
 const frame=document.createElement('iframe')
 frame.title=name+'实测'
 frame.heyaQuality=run.device.mode
 frame.inert=true
 frame.setAttribute('allow',"autoplay 'none'")
 const sample=measureFrames()
 run.frame=frame
 let since=performance.now(),load,over=false,noted=0,paused=document.hidden
 const step=(message,progress=0)=>{
  el('measure-note').textContent=message
  el('meter').value=i+progress
 }
 el('stage').textContent=(i+1)+'/4 '+name
 step('读取场景…')
 function end(result){
  if(over||running!==run||run.frame!==frame)return
  over=true
  run.rows.push({scene:key,name,...result})
  frame.heyaMeasure=null
  // Let the scene finish its current frame before unloading its renderer.
  setTimeout(()=>{
   if(running!==run||run.frame!==frame)return
   frame.remove()
   next()
  },35)
 }
 run.retry=()=>{
  if(over)return
  sample.reset()
  paused=document.hidden
  since=performance.now();load=undefined
  step(paused?'已暂停':'重新采样…')
 }
 run.watch=()=>{
  if(paused||over)return
  if(performance.now()-since>60000)return end({error:'场景超时，请检查连接再试。'})
  const doc=frame.contentDocument
  const retry=doc?.querySelector('#load button,#loading button,#status button')
  if(retry?.textContent==='重试'&&retry.offsetHeight)end({error:'场景未加载，请重试。'})
 }
 frame.heyaMeasure=(scene,now,canvas)=>{
  if(over||paused||scene!==key||running!==run||document.hidden)return
  if(!load){
   const cover=canvas.ownerDocument.querySelector('.arrival')
   if(cover&&!cover.hidden&&cover.offsetHeight)return
   load=Math.max(1,Math.round(performance.now()-since))
  }
  const tick=sample.next(now,canvas)
  if(!tick)return
  if(tick.done)return end({load,...tick.stats})
  if(performance.now()-noted>160){
   noted=performance.now()
   step(tick.warming||!tick.avg?'画面预热…':tick.avg+' 帧/秒',tick.progress)
  }
 }
 frame.src=url
 el('field').replaceChildren(frame)
}
el('measure').onclick=()=>{
 if(running)return
 const device={width:innerWidth,height:innerHeight,dpr:devicePixelRatio,mode:chosenQuality()}
 running={device,rows:[],timer:setInterval(()=>running?.watch?.(),600)}
 el('lobby').hidden=true
 el('test').hidden=false
 el('stop').focus()
 document.body.classList.add('running')
 next()
}
el('stop').onclick=finish
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&running)finish()})
window.addEventListener('pagehide',finish)
document.addEventListener('visibilitychange',()=>running?.retry?.())
let resizeTimer
window.addEventListener('resize',()=>{
 clearTimeout(resizeTimer)
 if(!running)return
 resizeTimer=setTimeout(()=>{
  if(!running)return
  if(running.device.width!==innerWidth||running.device.height!==innerHeight){
   running.device.width=innerWidth;running.device.height=innerHeight
   running.rows.length=0
   running.frame.heyaMeasure=null
   next()
  }
 },240)
})
el('download').onclick=()=>{
 if(!report)return
 const file=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
 const a=document.createElement('a')
 a.href=file
 a.download='小牙实测-'+qualityName[report.mode]+'-'+report.time.replace(/\D/g,'').slice(0,14)+'.json'
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(file),30000)
}
