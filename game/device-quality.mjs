// Change the drawing buffer only. Projection, UI and input all use CSS pixels.
// Benchmark frames must never initialise a profile or migrate a saved game.
// Capture at module start so the rule also covers iframe teardown.
export const measuringScene=typeof window!=='undefined'&&typeof window.frameElement?.heyaMeasure==='function'
export const qualityKey='little-duck-quality-v1'
const modeOf=value=>value==='eco'||value==='clear'?value:'auto'

function levels(view,cap,mode){
  const w=view.innerWidth||1280,h=view.innerHeight||720
  const dpr=view.devicePixelRatio||1,original=Math.min(cap,dpr)
  const short=Math.min(w,h)
  const coarse=view.matchMedia?.('(pointer: coarse)').matches
  const compact=(coarse&&short<=960)||(short<=540&&Math.max(w,h)<=1080&&dpr>=1.5)
  if(mode==='eco')return [Math.min(original,compact||original<=1 ? .9 : 1)]
  if(mode==='clear'||!compact)return [original]

  // Fit a phone into roughly 600k pixels even in landscape. Keep a legible
  // minimum on larger touch screens. Never supersample past the scene cap.
  const budget=Math.floor(20*Math.sqrt(600000/(w*h)))/20
  const top=Math.min(original,1.35,Math.max(1.05,budget))
  const steps=[top]
  for(const ratio of [1.1,.9]){
    if(steps.at(-1)-ratio>=.12)steps.push(ratio)
  }
  return steps
}

export function createQuality(renderer,scene){
  const canvas=renderer.domElement
  const view=canvas?.ownerDocument?.defaultView??globalThis.window??globalThis
  const doc=view.document
  const sample=view.frameElement?.heyaMeasure
  function readMode(){
    if(sample&&view.frameElement.heyaQuality)return modeOf(view.frameElement.heyaQuality)
    try{return modeOf(view.localStorage.getItem(qualityKey))}catch{return 'auto'}
  }
  let mode=readMode(),cap,steps=[],level=0,ratio
  let pending=false,disposed=false,lost=false
  let last,start,count=0,total=0,slow=0,fast=0,settleUntil=0
  const held=new Set()
  let active=false

  function reset(){
    last=undefined
    count=total=slow=fast=0
  }
  function apply(){
    const next=steps[level]
    // Three.js clears and reallocates the backing canvas even for equal ratios.
    if(next!==ratio){
      renderer.setPixelRatio(next)
      ratio=next
    }
    if(canvas?.dataset)Object.assign(canvas.dataset,{
      qualityScene:scene,qualityMode:mode,qualityRatio:String(ratio),qualityLevel:String(level)
    })
  }
  function resize(limit=cap){
    if(disposed||!Number.isFinite(limit)||limit<=0)return
    cap=limit
    const next=levels(view,cap,mode)
    if(!pending&&steps.length===next.length&&next.every((v,i)=>v===steps[i]))return
    level=pending?0:Math.min(level,next.length-1)
    steps=next
    pending=false
    reset()
    apply()
  }
  function select(value){
    const next=modeOf(value)
    if(next===mode)return
    mode=next
    // Do not erase a paused scene from inside a settings/storage callback.
    pending=true
  }

  // Optional, same-origin frame timing for phone.html. No global game data
  // is exposed and a standalone game never allocates a sampling loop.
  function tick(now=performance.now()){
    if(disposed||!cap||doc?.hidden||lost)return
    if(pending)resize()
    if(sample)sample(scene,now,canvas)
    if(steps.length<2)return
    const dt=now-last
    last=now
    // Ignore initial loading, background tabs, pauses and the resize itself.
    // Short freezes are clipped below. A software renderer can genuinely
    // take 500–1000 ms per frame, so don't discard every sample in that case.
    if(!Number.isFinite(dt)||dt<0||dt>2000){
      count=total=slow=fast=0
      start=settleUntil=now+800
      return
    }
    if(!dt||now<settleUntil)return
    total+=Math.min(dt,100)
    count++
    if(now-start<1000||count<3)return

    // Two slow windows down, five fast and input-free windows up. A single
    // shader compilation, tap or burst of work must not oscillate the scale.
    const mean=total/count
    slow=mean>=29?slow+1:0
    fast=mean<=21&&!active&&!held.size?fast+1:0
    active=false
    start=now
    count=total=0
    if(slow>=2&&level<steps.length-1)level++
    else if(fast>=5&&level>0)level--
    else return
    reset()
    apply()
  }

  const remove=[]
  function listen(target,name,fn){
    if(!target?.addEventListener)return
    target.addEventListener(name,fn,{capture:true,passive:true})
    remove.push(()=>target.removeEventListener(name,fn,true))
  }
  function resume(){
    held.clear()
    active=false
    reset()
  }
  function down(e){held.add(e.pointerId??e.code);active=true}
  function up(e){held.delete(e.pointerId??e.code);active=true}
  listen(view,'heya-quality',e=>select(e.detail?.mode??e.detail??readMode()))
  listen(view,'storage',e=>{
    if(sample)return
    if(e.key===qualityKey)select(e.newValue)
    else if(e.key===null)select(readMode())
  })
  listen(view,'keydown',down)
  listen(view,'keyup',up)
  listen(view,'pointerdown',down)
  listen(view,'pointerup',up)
  listen(view,'pointercancel',up)
  listen(view,'wheel',()=>{active=true})
  listen(view,'blur',resume)
  listen(doc,'visibilitychange',resume)
  listen(view,'pageshow',e=>{if(e.persisted){select(readMode());resume()}})
  listen(canvas,'webglcontextlost',()=>{lost=true;resume()})
  listen(canvas,'webglcontextrestored',()=>{lost=false;resume()})
  function dispose(){
    disposed=true
    for(const off of remove)off()
    remove.length=0
    held.clear()
  }
  listen(view,'pagehide',e=>{if(!e.persisted)dispose()})
  return {resize,tick,dispose}
}
