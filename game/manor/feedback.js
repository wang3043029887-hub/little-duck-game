import {icon} from './icons.js'
import {$,screen} from './view.js'
let ctx,silent=false,timer
export function mute(on){silent=on}
const notes={
 seed:[431,614],water:[760,965,1180],sickle:[523,659,784,1047],hoe:[196,240],build:[392,523,659,784],up:[523,784,988,1046],coin:[770,1110],
 tap:[618],no:[250,190],pop:[458],soda:[740],star:[392,790],hit:[875],start:[392,493,587,784],finish:[392,523,660,784,1047,1320],wave:[393,493,698],bump:[160,122]
}
export function sound(id='tap'){
 if(silent||!window.AudioContext||!navigator.userActivation.hasBeenActive)return
 ctx??=new AudioContext()
 if(ctx.state==='suspended')ctx.resume()
 const shots=['pop','soda','hit','bump'].includes(id)
 ;(notes[id]||notes.tap).forEach((hz,i)=>{
  const a=ctx.currentTime+i*(shots?.045:.073),o=ctx.createOscillator(),g=ctx.createGain()
  o.type=shots?'sine':'triangle'
  o.frequency.setValueAtTime(hz,a)
  o.frequency.exponentialRampToValueAtTime(shots?hz*.52:hz*1.01,a+.115)
  g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(shots?.049:.072,a+.01)
  g.gain.exponentialRampToValueAtTime(.0001,a+(shots?.124:.26))
  o.connect(g).connect(ctx.destination);o.start(a);o.stop(a+.28)
 })
}
export function toast(msg,html=false){
 const el=$('toast')
 clearTimeout(timer)
 if(!msg){el.classList.remove('on');return}
 if(html)el.innerHTML=msg;else el.textContent=msg
 el.classList.add('on')
 timer=setTimeout(()=>el.classList.remove('on'),1850)
}
export function popup(p,html,bad=false){
 const xy=screen(...p);if(!xy.visible)return
 const el=document.createElement('div')
 el.className='float'+(bad?' bad':'')
 el.innerHTML=html;el.style.left=xy.x+'px';el.style.top=xy.y+'px'
 document.body.appendChild(el)
 setTimeout(()=>el.remove(),bad?720:1220)
}
export const rewardRow=items=>Object.entries(items).map(([k,v])=>icon(k,29)+'+'+v).join(' ')
export function result(r,point,quiet){
 const row=r.reward?rewardRow(r.reward):''
 if(!r.ok){toast(r.msg);sound('no')}
 else if(r.saved&&point)popup(point,icon('water',28)+'−'+r.saved+'s')
 else if(row&&point)popup(point,row)
 else if(row)toast(row,true)
 else if(!quiet&&r.msg)toast(r.msg)
}
