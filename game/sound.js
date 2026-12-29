import {isMuted,setMuted,muteKey} from './preferences.mjs'
let audio
const notes = {
  chime0:[[523.25,0,.78],[1046.5,0,.31],[1569.75,.022,.14]],
  chime1:[[659.25,0,.78],[1318.5,0,.31],[1977.75,.022,.14]],
  chime2:[[784,0,.78],[1568,0,.31],[2352,.022,.14]],
  petal:[[880,0,.17,1047],[1319,.075,.26,1568]],
  hello:[[720,0,.13,1110],[960,.12,.16,1340]],
  tickle:[[980,0,.12,1270],[1050,.095,.15,1400],[995,.205,.17,870]],
  hop:[[680,0,.14,900],[1020,.18,.22,1440]],
  door:[[1047,0,.43],[1568,.095,.55],[1319,.21,.46]],
  leave:[[880,0,.23],[659,.11,.34]],
  on:[[1450,0,.055],[1900,.065,.09],[2349,.1,.18]],
  off:[[1250,0,.06],[810,.055,.09]],
  buy:[[784,0,.16],[988,.09,.2],[1175,.18,.26],[1568,.29,.42]],
  coin:[[1397,0,.1],[2093,.07,.29]]
}
const toggle = document.createElement('button')
toggle.id='effects'
toggle.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="waves" d="M16 8q4 4 0 8M19 5q7 7 0 14"/><path class="mute" d="m16 9 6 6m0-6-6 6"/></svg>'
toggle.style.cssText='position:fixed;display:grid;place-items:center;top:18px;right:118px;width:42px;height:42px;padding:0;cursor:pointer;color:#51321d'
if(document.querySelector('#town')) toggle.style.right='202px'

function refresh(){
  const muted=isMuted()
  toggle.title=muted?'开启音效':'关闭音效'
  toggle.setAttribute('aria-label',toggle.title)
  toggle.querySelector('.waves').style.display=muted?'none':''
  toggle.querySelector('.mute').style.display=muted?'':'none'
  return muted
}
function unlock(){
  if(!window.AudioContext) return
  audio ??= new AudioContext()
  if(audio.state==='suspended')audio.resume()
}
if(document.querySelector('#balance')){
  document.body.append(toggle)
  refresh()
  addEventListener('storage',e=>{if(e.key===muteKey||e.key===null)refresh()})
  addEventListener('pageshow',refresh)
  addEventListener('pointerdown',unlock)
  addEventListener('keydown',unlock)
}
toggle.onclick=()=>{
  setMuted(!refresh())
  refresh()
  toggle.blur()
  sound('on')
}
export function sound(name){
  if(!audio || refresh())return
  for(const [hz,delay,length,endHz] of notes[name]){
    const osc=audio.createOscillator(), gain=audio.createGain()
    const t=audio.currentTime+delay
    osc.frequency.value=hz
    gain.gain.setValueAtTime(0,t)
    if(endHz)osc.frequency.exponentialRampToValueAtTime(endHz,t+length*.75)
    gain.gain.linearRampToValueAtTime(endHz ? .038 : .064,t+.006)
    gain.gain.exponentialRampToValueAtTime(.0001,t+length)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t+length+.01)
  }
}
