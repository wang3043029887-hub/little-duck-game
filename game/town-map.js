import {bend} from './lane.js?v=3'

// North is the meadow end of the street. Keep the pin on the same bend as the road.
const mapX=x=>200+x*10
const mapY=z=>95+(z+30)*7.25

function drawMap(){
  const street=Array.from({length:45},(_,i)=>{
    const z=i-31
    return (i?'L':'M')+mapX(bend(z))+' '+mapY(z)
  }).join(' ')
  const homes=[]
  for(let row=-4;row<=2;row++)for(const side of [-1,1]){
    const z=row*6.8+(side===1?-1.8:0)
    const x=mapX(bend(z))+side*59
    const boutique=row===0&&side===-1
    homes.push(`<use href="#${boutique?'bow-house':'round-house'}" transform="translate(${x} ${mapY(z)}) rotate(${side*(row%2?6:-5)})"/>`)
  }
  const trees=[[14,29],[46,45],[85,13],[4,80],[103,80],[25,107],[52,129],[98,118],
    [16,183],[98,219],[57,238],[12,255],[28,354],[75,370],[55,406],[17,431],
    [334,16],[387,32],[310,125],[363,131],[392,166],[332,189],[382,216],[317,253],
    [351,271],[390,293],[276,326],[289,374],[343,398],[386,381],[395,425],[274,410]]
  return `<svg viewBox="0 0 400 470" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
  <defs>
    <linearGradient id="paper" x2="0" y2="1">
      <stop stop-color="#ffefbc"/><stop offset=".28" stop-color="#cae194"/>
      <stop offset=".7" stop-color="#c3dc8b"/><stop offset="1" stop-color="#ffe5a8"/>
    </linearGradient>
    <linearGradient id="roof" x2=".35" y2="1">
      <stop stop-color="#9cd5b4"/><stop offset=".5" stop-color="#5dada1"/><stop offset="1" stop-color="#397a75"/>
    </linearGradient>
    <g id="tree">
      <ellipse cy="11" cx="3" rx="14" ry="7" fill="#648643" opacity=".34"/>
      <path d="M0 4v8" stroke="#906338" stroke-width="6" stroke-linecap="round"/>
      <path fill="#579665" stroke="#47855a" stroke-width="1.2" d="M-13-4Q-11-18 1-17Q13-16 13-6Q20 6 4 9Q-18 12-13-4Z"/>
      <ellipse cx="-3" cy="-5" rx="11" ry="12" fill="#8db850"/>
      <path d="M-10-7q2-6 7-6" stroke="#d6e675" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g>
    <g id="round-house" stroke-linejoin="round" stroke-width="1.7">
      <ellipse cy="16" cx="2" rx="18" ry="6" fill="#87633b" opacity=".26"/>
      <path d="M-15-5v17q15 8 30 0V-5Z" fill="#ffe5a3" stroke="#ab7844"/>
      <path d="M-4 16V9a4 4 0 018 0v7" fill="#9e5940" stroke="#985235"/>
      <path d="M-19-2Q-14-16 0-17Q15-15 19-2Q0 7-19-2Z" fill="url(#roof)" stroke="#296e66"/>
      <path d="M-10 0q3-13 10-16q8 6 10 16M0-16V1" fill="none" stroke="#285d5999" stroke-width="1.2"/>
      <circle r="3.2" cy="-17" fill="#ffc444" stroke="#a86f38"/>
      <path d="M-6 6Q0 3 6 6" stroke="#f5a332" stroke-width="4" stroke-linecap="round" fill="none"/>
    </g>
    <g id="bow-house">
      <use href="#round-house" transform="scale(1.28)"/>
      <path d="M-22 1h44v7q-3 6-7 0q-4 6-8 0q-4 6-8 0q-4 6-7 0q-4 6-7 0q-4 6-7 0Z" fill="#fff5d7" stroke="#a62d40" stroke-width="1.6"/>
      <path d="M-18 3v5M-4 3v5M11 3v5" stroke="#e05451" stroke-width="6"/>
      <path d="M0-7Q-22-23-16-3q0 7 16-1q19 12 17-2q2-15-17-1" fill="#f5545e" stroke="#98273a" stroke-width="2"/>
      <circle cy="-6" r="5" fill="#ffc43e" stroke="#9b3640" stroke-width="2"/>
    </g>
    <g id="unknown">
      <circle r="16" fill="#f6efc0" stroke="#698459" stroke-width="2" stroke-dasharray="5 3"/>
      <text y="8" text-anchor="middle" font-size="23" font-weight="900" fill="#526645">?</text>
    </g>
  </defs>
  <rect width="400" height="470" fill="url(#paper)"/>
  <path fill="#93be74" opacity=".52" d="M0 64Q130 31 119 149T110 353Q129 420 0 412ZM400 98Q289 87 302 169T267 313Q218 433 400 406Z"/>
  <path d="M-16 265Q122 234 49 162Q-8 108 74 109T145 46M346 454Q270 384 354 318T370 192Q305 150 429 100" fill="none" stroke="#9fb86c" stroke-width="34"/>
  <path d="M15 471Q-20 415 81 412Q161 408 205 428T309 414T409 428" fill="none" stroke="#fff2bb" stroke-width="29"/>
  <path d="M15 471Q-20 415 81 412Q161 408 205 428T309 414T409 428" fill="none" stroke="#87cfc7" stroke-width="22"/>
  <g fill="none" stroke="#fff2bf" stroke-width="13" stroke-linecap="round" stroke-dasharray="1 12">
    <path d="M202 175Q103 177 69 169M190 362Q276 384 333 337"/>
  </g>
  ${trees.map(([x,y],i)=>`<use href="#tree" transform="translate(${x} ${y}) scale(${.67+i%4*.19})"/>`).join('')}
  <g fill="none" stroke-linecap="round">
    <path d="${street}" stroke="#c39860" stroke-width="74"/>
    <path d="${street}" stroke="#fff1c4" stroke-width="70"/>
    <path d="${street}" stroke="#f2cb88" stroke-width="58"/>
    <path d="${street}" stroke="#fff4cf" stroke-width="4" stroke-dasharray="7 10"/>
  </g>
  ${homes.join('')}
  <use href="#unknown" x="65" y="170"/><use href="#unknown" x="334" y="339"/>
  <g transform="translate(190 83)">
    <path d="M-32 14V-2a32 32 0 0164 0v16H17V-2a17 17 0 00-34 0v16Z" fill="#ffdc94" stroke="#a86a3e" stroke-width="2.4"/>
    <path d="M-25-2a25 25 0 0150 0" fill="none" stroke="#cf945d" stroke-width="14" stroke-dasharray="2 10"/>
    <path d="M-38-7q6-18 19-20M24-22Q35-21 36-1" stroke="#669c48" stroke-width="11" stroke-linecap="round" fill="none"/>
    <g fill="#e0605a" stroke="#ffb675" stroke-width="2"><circle cx="-28" cy="-20" r="5"/><circle cx="31" cy="-15" r="5"/></g>
  </g>
  <path d="M73 470v-25q0-11 11-11h232q11 0 11 11v25" fill="#fff3cd"/>
  <g id="duck-pin">
    <ellipse cy="4" rx="8" ry="3" fill="#995224" opacity=".35"/>
    <path d="M0 1L-8-7a17 17 0 1 1 16 0Z" fill="#fffdf2" stroke="#87482a" stroke-width="2"/>
    <circle cy="-22" r="14" fill="#ffcb39"/>
    <g fill="#402516"><ellipse cx="-6" cy="-22" rx="2.3" ry="3.2"/><ellipse cx="6" cy="-22" rx="2.3" ry="3.2"/></g>
    <path d="M-6-16Q0-22 6-16Q0-11-6-16" fill="#fb792a" stroke="#af5226" stroke-width="1.4"/>
  </g>
  </svg>`
}

export function townMap(player,doors,visit,pause){
  const dialog=document.querySelector('#town-atlas')
  const trigger=document.querySelector('#town-map')
  dialog.querySelector('.atlas-art').innerHTML=drawMap()
  const pin=dialog.querySelector('#duck-pin')
  function toggle(){
    if(dialog.open){dialog.close();return}
    pause()
    const {x,z}=player.position
    pin.setAttribute('transform',`translate(${mapX(x)} ${mapY(z)})`)
    dialog.showModal()
  }
  trigger.onclick=toggle
  dialog.querySelector('.atlas-close').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  for(const door of doors){
    const label=dialog.querySelector('[data-door="'+door.button.id+'"]')
    label.onclick=()=>{
      dialog.close()
      visit(door)
    }
  }
  return {toggle,get open(){return dialog.open}}
}
