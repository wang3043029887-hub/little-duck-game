import {qualityKey} from './device-quality.mjs'

const modes=[
 ['auto','自动','在小屏设备上根据流畅度调整细节',
  '<path fill="#f8ce71" d="M2 16a10 10 0 0 1 20 0v2H2z"/><path d="M5 15a7 7 0 0 1 8-6" fill="none"/><path d="m12 16 5-7"/><circle cx="12" cy="16" r="2" fill="#fffbdb"/>'],
 ['eco','节电','降低绘制分辨率，适合长时间游玩',
  '<path d="M4 18Q1 7 11 6q6 0 9-3 2 15-8 17-5 1-8-2Z" fill="#a8d895"/><path d="M2 22 15 10m-7 6v-5m3 2h5" fill="none"/>'],
 ['clear','清晰','使用场景的原始画质上限',
  '<path fill="#98d1da" d="m2 12 5-8h10l5 8-10 9Z"/><path d="M2 12h20M12 4l-4 8 4 9 4-9Z" fill="none"/><path d="m19 1 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#ffe3a3"/>']
]
const normalize=v=>modes.some(item=>item[0]===v)?v:'auto'
let pageChoice
export function chosenQuality(){
 if(pageChoice)return pageChoice
 try{return normalize(localStorage.getItem(qualityKey))}catch{return 'auto'}
}
export function mountQuality(box){
 if(!box||box.dataset.ready)return
 box.dataset.ready='yes'
 box.setAttribute('role','group')
 box.setAttribute('aria-label','游戏画质')
 const desc=document.createElement('small')
 desc.setAttribute('role','status')
 const options=document.createElement('div')
 options.className='quality-choices'
 box.replaceChildren(options,desc)
 function show(value,once=false){
  const current=normalize(value)
  for(const btn of options.children)btn.setAttribute('aria-pressed',String(btn.dataset.render===current))
  desc.textContent=once?'这次调整只在当前页面有效':modes.find(item=>item[0]===current)[2]
 }
 for(const [id,label,title,content] of modes){
  const btn=document.createElement('button')
  btn.type='button'
  btn.title=title
  btn.dataset.render=id
  btn.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" stroke="#574226" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+content+'</svg>'+label
  btn.onclick=()=>{
   let saved=false
   try{localStorage.setItem(qualityKey,id);saved=localStorage.getItem(qualityKey)===id}catch{}
   pageChoice=saved?undefined:id
   window.dispatchEvent(new CustomEvent('heya-quality',{detail:id}))
   show(id,!saved)
  }
  options.append(btn)
 }
 options.addEventListener('keydown',e=>{
  const dir={ArrowLeft:-1,ArrowRight:1}[e.key]
  if(!dir)return
  e.preventDefault()
  e.stopPropagation()
  const next=options.children[([...options.children].indexOf(e.target)+dir+3)%3]
  next.focus()
  next.click()
 })
 window.addEventListener('storage',e=>{if(e.key===qualityKey||e.key===null){pageChoice=undefined;show(chosenQuality())}})
 window.addEventListener('pageshow',e=>{if(e.persisted)show(chosenQuality())})
 show(chosenQuality())
}
for(const box of document.querySelectorAll('[data-quality-choice]'))mountQuality(box)
