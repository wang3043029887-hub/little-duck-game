import {paths,stops,locationName} from './wild-trails.mjs?v=1'
import {icon} from './town-icons.js'

const nicknames={'午后草坪':'草坪','桃花谷':'桃谷','花朵秋千':'秋千','听泉潭':'听泉','钓鱼湾':'鱼湾','鸭鸭桥':'小桥','风铃山':'山顶','小鸭河':'小河','山间小径':'山径'}
const symbols={lawn:'gate',grove:'peach',swing:'swing',pool:'drop',bank:'fish',bridge:'boat',peak:'chime'}

const px=x=>239+x*7.4, py=z=>347+z*5.8
const point=([x,z])=>px(x)+','+py(z)
const labels={peak:[246,38],grove:[90,127],pool:[386,142],bridge:[311,264],lawn:[252,326],swing:[116,349],bank:[151,268]}

function illustration(){
  const stamps=(id,spots)=>spots.map(([x,y,s])=>`<use href="#${id}" transform="translate(${x} ${y}) scale(${s})"/>`).join('')
  return `<svg viewBox="0 0 480 400" aria-hidden="true">
    <defs>
      <linearGradient id="meadow" x2="0" y2="1"><stop stop-color="#bfe5d0"/><stop offset="1" stop-color="#f9ef9c"/></linearGradient>
      <g id="fir" stroke-linejoin="round"><path d="M0 0v-14" stroke="#a56439" stroke-width="5"/><path d="M-11-9Q-17-10 0-40Q17-10 11-9Q0-4-11-9" fill="#4ca26a"/><path d="M-9-18Q-11-21 0-40Q11-21 9-18Q0-13-9-18" fill="#81c861"/></g>
      <g id="peach"><path d="M0 0v-19" stroke="#a56439" stroke-width="5"/><path d="M-13-13C-24-19-14-32-9-32C-6-45 11-43 12-31C26-27 19-9 9-11Q0-5-13-13" fill="#f79580"/><circle cx="-5" cy="-28" r="11" fill="#ffb7a0"/><circle cx="4" cy="-30" r="7" fill="#ffd2b8"/></g>
      <g id="summit"><path d="M-40 0Q-34-14-15-44Q1-70 15-44L40 0Z" fill="#72b9a6"/><path d="M-21-35L-15-44Q1-70 15-44L21-34Q11-30 5-35Q1-27-7-35Q-16-29-21-35" fill="#fffdea"/></g>
      <g id="grass" stroke="#95bf59" stroke-width="3.3" stroke-linecap="round"><path d="m-5-2-3-5m8 4v-8m5 9 4-5"/></g>
    </defs>
    <rect width="480" height="400" fill="url(#meadow)"/>
    ${stamps('summit',[[134,75,1.5],[303,80,1.9],[389,72,1.3],[30,99,1.5]])}
    <path d="M0 104Q75 31 165 79Q249 4 316 72Q401 46 480 99V241H0" fill="#b2db78"/>
    <path d="M0 142Q155 20 295 145Q403 105 480 147V252Q409 284 307 242Q108 194 0 262" fill="#d6e989"/>
    <path d="M0 358Q91 269 170 338T480 312V400H0" fill="#c5df76"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${paths.map(line=>`<polyline points="${line.map(point).join(' ')}" stroke="#f8c879" stroke-width="12"/><polyline points="${line.map(point).join(' ')}" stroke="#fff4bc" stroke-width="8"/>`).join('')}
      <path id="stream" d="M-12 290Q83 244 166 273T329 275T492 259" stroke="#80cfc3" stroke-width="36"/>
      <use href="#stream" stroke="#83dce9" stroke-width="28"/>
      <path d="M24 286l27-10m237 9 13-3m66-13 36-10M72 263l11 1" stroke="white" stroke-width="4"/>
    </g>
    <ellipse cx="379" cy="179" rx="36" ry="14" fill="#70d0e2"/>
    <path d="M250 265h-13v41h20v-41Z" fill="#db9049" stroke="#975d31" stroke-width="2"/>
    <path d="M238 274h18m-18 8h18m-18 8h18m-18 8h18" stroke="#ffe2a2" stroke-width="4"/>
    ${stamps('fir',[[31,211,1.3],[47,222,.9],[422,69,1],[438,77,1.4],[142,93,1.2],[164,100,.9],[180,162,1],[310,155,1.2],[338,175,.86],[434,193,1.36],[452,200,.95],[85,335,1.6],[110,350,1.1],[387,343,1.35],[409,341,.8]])}
    ${stamps('peach',[[122,193,1.1],[72,182,1.17],[91,174,1],[61,190,.72],[51,89,1.05],[28,99,.86]])}
    ${stamps('grass',[[51,233,.9],[162,217,1.2],[148,181,.75],[323,237,.9],[391,222,1.1],[302,94,.72],[225,183,.9],[152,337,1.14],[320,370,1.14],[50,371,.9],[450,312,.86]])}
    <g id="here" stroke="#754729" stroke-width="1.8"><circle r="14" fill="#ffce39" stroke="#fffef5" stroke-width="4"/><path d="M-5-2v2M5-2v2" stroke-width="3" stroke-linecap="round"/><ellipse rx="5" ry="2.7" cy="4" fill="#ff872d" stroke="#ea7027"/></g>
  </svg>`
}

export function makeMap(walks,player,river,swing){
  const button=document.querySelector('#hike'), label=button.querySelector('span')
  const panel=document.querySelector('#trail-map'), map=panel.querySelector('.drawing')
  const hint=panel.querySelector('p')
  map.innerHTML=illustration()
  const here=map.querySelector('#here')
  let goal=null,way=[],index=0,last=Infinity,stuck=0
  function cancel(){
    goal=null
    button.classList.remove('walking')
  }
  function travel(id){
    const stop=stops[id]
    if(!stop||river.boating||river.fishing||swing.active)return false
    way=walks.route(player.position,stop)
    if(!way.length){hint.textContent='这里走不过去，换个地方试试吧';return false}
    index=0
    last=Infinity
    stuck=0
    goal=stop
    if(panel.open)panel.close()
    button.classList.add('walking')
    return true
  }
  for(const [id,[x,y]] of Object.entries(labels)){
    const destination=document.createElement('button')
    const stop=stops[id]
    destination.setAttribute('aria-label',stop.name)
    destination.title=stop.name
    destination.innerHTML=icon(symbols[id],true)+nicknames[stop.name]
    destination.style.left=x/4.8+'%'
    destination.style.top=y/4+'%'
    destination.onclick=()=>travel(id)
    map.append(destination)
  }
  function mark(){
    const {x,z}=player.position
    here.setAttribute('transform','translate('+Math.max(18,Math.min(462,px(x)))+' '+Math.max(19,Math.min(382,py(z)))+')')
  }
  function toggle(){
    if(panel.open){panel.close();return}
    if(goal){cancel();return}
    const blocked=river.fishing||river.boating||swing.active
    for(const b of map.querySelectorAll('button'))b.disabled=blocked
    hint.textContent=swing.active?'下来':river.fishing?'收竿':river.boating?'靠岸':'Esc　停步'
    hint.title=blocked?'先结束当前活动，再出发':'点地名出发，按方向键接管，Esc 停步'
    mark()
    panel.showModal()
  }
  panel.querySelector('.close-map').onclick=()=>panel.close()
  panel.onclick=e=>{if(e.target===panel)panel.close()}
  panel.onclose=()=>button.blur()
  function update(input,dt){
    const p=player.position
    if(panel.open)mark()
    const name=goal?.name??locationName(p.x,p.z)
    const text=nicknames[name]||'山野'
    if(label.textContent!==text||label.dataset.walk!==String(!!goal)){
      label.dataset.walk=String(!!goal)
      label.innerHTML=text+(goal?icon('pause'):'')
      button.title=name+(goal?' · 停步 (Esc)':' · 山野散步图 (M)')
    }
    if(!goal)return null
    if(input.x||input.z||input.jump||river.fishing||river.boating||swing.active){cancel();return null}
    while(index<way.length){
      const [x,z]=way[index]
      const d=Math.hypot(x-p.x,z-p.z)
      if(d<.15){index++;last=Infinity;continue}
      stuck=d>=last-.0001?stuck+dt:0
      last=d
      if(stuck>.65){cancel();return null}
      const [a,b]=way[Math.min(index+5,way.length-1)]
      const final=0
      const heading=Math.atan2(p.x-a,p.z-b)
      const remain=Math.hypot(goal.x-p.x,goal.z-p.z)
      const turn=Math.atan2(Math.sin(final-heading),Math.cos(final-heading))
      const yaw=heading+turn*Math.max(0,1-remain/3.6)
      const step=Math.min(d,dt*4.6)/d
      return {x:(x-p.x)*step,z:(z-p.z)*step,yaw}
    }
    cancel()
    return null
  }
  return {cancel,update,toggle,travel,get open(){return panel.open},get walking(){return !!goal}}
}
