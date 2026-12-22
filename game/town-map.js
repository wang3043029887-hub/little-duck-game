import {shortPlace} from './town-life.mjs'
import {icon} from './town-icons.js'
import {miniatures} from './town-miniatures.js?v=27.1'
import {W,H,stops,plot,pinPosition,track,crossing,roadX,route} from './atlas-layout.mjs'
import {gateZ} from './gate-path.mjs'

function drawMap(doors){
  const street=track(gateZ,13)+' L222 553'
  const trails=doors.map(door=>'M'+roadX(door.z)+' '+stops[door.id].dock+crossing(door)).join(' ')
  const bridge=Array.from({length:8},(_,i)=>'<rect x="196" y="'+(485+8*i)+'" width="52" height="8" rx="2.4" fill="url(#wood)" stroke="#a46335" stroke-width="1.1"/>').join('')
  const clay=doors.map(({id})=>{
    const {x,y}=stops[id]
    return '<ellipse cx="'+x+'" cy="'+(y+(id==='gate'?26:20))+'" rx="64" ry="17" fill="url(#plot)"/>'
  }).join('')
  return `<svg viewBox="0 0 480 540" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
    <defs>
      <radialGradient id="plot"><stop stop-color="#6e7030" stop-opacity=".44"/><stop offset="1" stop-color="#69802c" stop-opacity="0"/></radialGradient>
      <linearGradient id="wood" x2="0" y2="1">
        <stop stop-color="#ffe4a3"/><stop offset=".25" stop-color="#f4bb69"/><stop offset=".94" stop-color="#ca8443"/>
      </linearGradient>
      <linearGradient id="walk" x2=".3" y2="1">
        <stop stop-color="#ffe5a5"/><stop offset=".5" stop-color="#fbd594"/><stop offset="1" stop-color="#f7c57c"/>
      </linearGradient>
      <radialGradient id="yolk" cx=".32" cy=".22" r=".82">
        <stop stop-color="#fff490"/><stop offset=".52" stop-color="#ffcf34"/><stop offset="1" stop-color="#f6a61a"/>
      </radialGradient>
    </defs>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g stroke="#ad783d" opacity=".31"><path d="${street}" stroke-width="54"/><path d="${trails}" stroke-width="25"/></g>
      <g stroke="#ffedaf"><path d="${street}" stroke-width="49"/><path d="${trails}" stroke-width="22"/></g>
      <path d="${street}" stroke="url(#walk)" stroke-width="41"/>
      <path d="${trails}" stroke="url(#walk)" stroke-width="17"/>
      <path d="${trails}" stroke="#fff5d3" stroke-width="3.5" stroke-dasharray="4 9"/>
      <path d="${street}" stroke="#fff6d3" stroke-width="4.5" stroke-dasharray="2 13"/>
    </g>
    ${clay}
    ${bridge}
    <path d="M199 484V544M245 484V544" stroke="#8d4e2f" stroke-width="7" stroke-linecap="round"/>
    <path d="M198 484V544M244 484V544" stroke="#eda856" stroke-width="3" stroke-linecap="round"/>
    <path id="atlas-route" stroke="#d17735" stroke-width="6" stroke-linecap="round" stroke-dasharray=".5 13" fill="none"/>
    <g id="duck-pin">
      <ellipse cy="17" rx="10" ry="3" fill="#854824" opacity=".31"/>
      <path d="M0 17L-9 9a17 17 0 1 1 18 0Z" fill="#fffef0" stroke="#744128" stroke-width="1.7"/>
      <circle cy="-5" r="14" fill="url(#yolk)"/>
      <g fill="#3b2119"><ellipse cx="-6" cy="-6" rx="2.3" ry="3.1"/><ellipse cx="6" cy="-6" rx="2.3" ry="3.1"/></g>
      <path d="M-5 0Q0-4 5 0Q0 5-5 0" fill="#ff8229" stroke="#b25826" stroke-width="1.3"/>
      <path d="M-10 -11q2-3 5-4" stroke="#fffdbc" stroke-width="2" fill="none" stroke-linecap="round"/>
    </g>
  </svg>`
}

export function townMap(player,doors,visit,pause,models){
  const dialog=document.querySelector('#town-atlas')
  const trigger=document.querySelector('#town-map')
  const sheet=dialog.querySelector('.atlas-sheet')
  sheet.querySelector('.atlas-art').innerHTML=drawMap(doors)
  const pin=sheet.querySelector('#duck-pin')
  const path=sheet.querySelector('#atlas-route')
  const buttons=new Map()
  let loaded=false
  function toggle(){
    if(dialog.open){dialog.close();return}
    pause()
    const {x,y}=pinPosition(player.position)
    pin.setAttribute('transform','translate('+x+' '+y+')')
    path.removeAttribute('d')
    dialog.showModal()
    if(!loaded){
      try{miniatures(models,buttons);loaded=true}
      catch(error){console.warn('小镇地图已启用备用图标',error)}
    }
  }
  trigger.onclick=toggle
  sheet.querySelector('.atlas-close').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  for(const door of doors.slice().sort((a,b)=>a.z-b.z)){
    const label=document.createElement('button')
    const {id}=door
    label.className='atlas-place'
    label.dataset.door=id
    label.setAttribute('aria-label','自动前往'+door.name)
    label.title='自动前往'+door.name
    const name=id==='gate'?door.name:shortPlace[id]
    label.innerHTML='<span class="atlas-model" aria-hidden="true">'+icon(id,true)+'</span>'+
      '<span class="atlas-sign">'+icon(id)+'<span>'+name+'</span></span>'
    const {x,y,w,h}=plot(id)
    Object.assign(label.style,{left:x/W*100+'%',top:y/H*100+'%',width:w/W*100+'%',height:h/H*100+'%'})
    label.style.setProperty('--ink',stops[id].ink)
    label.onpointerenter=label.onfocus=()=>path.setAttribute('d',route(player.position,door))
    label.onpointerleave=label.onblur=()=>path.removeAttribute('d')
    label.onclick=()=>{
      dialog.close()
      visit(door)
    }
    sheet.append(label)
    buttons.set(door,label)
  }
  return {toggle,get open(){return dialog.open}}
}
