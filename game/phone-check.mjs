// Local-only sampling, invoked by the real render loop in the four scenes.
// A sample uses that loop's clock, not a timer or the host page's refresh rate.
export const routes=[
 ['town','小镇','index.html'],
 ['wild','山野','meadow.html?from=gate'],
 ['manor','庄园','manor.html'],
 ['hammer','星锤','hammer.html']
]
const meanTime=value=>Math.round(value*10)/10
export function measureFrames({warmup=1800,duration=6500}={}){
 let first,start,last,elapsed=0,deltas=[],prevSize=null,changes=0,done=false
 let w=0,h=0,mode='',level=0
 function reset(){
  first=start=last=undefined
  elapsed=changes=0
  deltas=[]
  prevSize=null
 }
 function next(timestamp,canvas){
  if(done||!canvas||!(canvas.width>0&&canvas.height>0)||!Number.isFinite(timestamp))return
  if(last>timestamp||first>timestamp)reset()
  first??=timestamp
  const size=canvas.width+'×'+canvas.height
  if(timestamp-first<warmup)return {warming:true,progress:0}
  if(prevSize&&prevSize!==size)changes++
  prevSize=size
  w=canvas.width;h=canvas.height
  mode=canvas.dataset.qualityMode
  level=Number(canvas.dataset.qualityLevel)||0
  start??=timestamp
  if(timestamp>last)deltas.push(timestamp-last)
  last=timestamp
  elapsed=timestamp-start
  const avg=elapsed?meanTime(deltas.length*1000/elapsed):0
  const progress=Math.min(elapsed/duration,1)
  if(progress<1||deltas.length<2)return {progress,avg}
  done=true
  const ordered=deltas.slice().sort((a,b)=>a-b)
  const p95=meanTime(ordered[Math.ceil(ordered.length*.95)-1])
  const slow=deltas.filter(d=>d>50).length
  const trend=[]
  let from=0,ms=0
  for(let i=0;i<deltas.length;i++){
   ms+=deltas[i]
   if(ms>=500||i===deltas.length-1){
    trend.push(meanTime((i+1-from)*1000/ms))
    from=i+1;ms=0
   }
  }
  return {progress,avg,done:true,stats:{avg,p95,slow,frames:deltas.length,ms:Math.round(elapsed),w,h,mode,level,changes,trend}}
 }
 return {reset,next}
}
