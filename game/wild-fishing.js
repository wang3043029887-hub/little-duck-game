import {save,persist} from './world.js'
import {icon} from './town-icons.js'
import {sound} from './sound.js'
import {fishingGame} from './wild-play.mjs?v=1'

function fishArt({body,fin,spots}){
  return `<svg class="catch-fish" viewBox="0 0 84 62" fill="none" stroke="#624128" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
    <path d="M56 29Q65 17 79 17Q79 27 74 33Q81 42 77 48Q64 48 56 38Z" fill="${fin}"/>
    <path d="M22 17Q27 2 51 9L48 21M25 49Q38 62 46 49" fill="${fin}"/>
    <path d="M5 34Q8 12 30 13Q55 12 65 34Q55 52 30 52Q7 51 5 34Z" fill="${body}"/>
    <path d="M8 38Q25 47 57 40Q44 53 23 50Q12 48 8 38" fill="${spots}" stroke="none"/>
    <path d="M19 20Q22 18 28 18" stroke="white" stroke-width="3" stroke-linecap="round"/>
    <circle cx="19" cy="31" r="3" fill="#593325"/><path d="M7 36q4 3 7-1" stroke-linecap="round"/>
    <path d="M34 35Q49 25 47 39Q44 46 34 35" fill="${fin}"/>
    <path d="M37 22v2m7-1v2m6 1v2" stroke="${spots}" stroke-linecap="round" stroke-width="4"/>
  </svg>`
}

export function makeFishing(onCatch){
  const game=fishingGame()
  const panel=document.createElement('section')
  panel.className='play-panel fishing'
  panel.hidden=true
  panel.setAttribute('aria-label','钓鱼')
  document.body.append(panel)
  panel.innerHTML=`<div class="play-info">
    <div class="play-top"><strong aria-live="polite"></strong><span></span></div>
    <div class="line-track"><i></i><b></b></div>
    <div class="catch-progress"><i></i></div>
    <div class="play-actions"><button class="action" title="咬钩时提竿，按住收线，松开放线">${icon('rod',true)}<span></span><kbd>F</kbd></button><button class="stop" title="收起鱼竿" aria-label="收起鱼竿">${icon('close')}</button></div>
    </div><div class="catch-card" role="status"></div>`
  const q=s=>panel.querySelector(s)
  const press=q('.action'), title=q('strong'), assist=q('.play-top span')
  const tag=q('.action span'), track=q('.line-track'), fill=q('.catch-progress i')
  const message=q('.catch-card')
  q('.stop').onclick=()=>{game.reset();panel.hidden=true}
  press.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    press.setPointerCapture(e.pointerId)
    game.press()
  }
  press.onpointerup=press.onlostpointercapture=press.onpointercancel=game.release
  press.onclick=e=>{if(e.detail===0){game.press();game.release()}press.blur()}
  let last='',pose=false,pond=false,paused=false
  function interact(isPond){
    if(paused){
      if(game.active){game.reset();last='idle'}
      else{pose=!pose;pond=isPond}
      return
    }
    pond=isPond
    game.press(pond)
  }
  function poseMode(on){
    paused=on
    game.release()
    if(!on&&pose){
      pose=false
      game.press(pond)
    }
  }
  function update(dt,blocked,near){
    if(!near){game.reset();pose=false}
    if(!paused&&!blocked)game.tick(dt)
    panel.hidden=blocked||paused||game.phase==='idle'
    if(last!==game.phase){
      last=game.phase
      panel.dataset.phase=last
      press.disabled=last==='wait'
      message.replaceChildren()
      if(last==='wait'){
        title.textContent='等候'
        assist.textContent='…'
        tag.textContent='…'
      }else if(last==='bite'){
        sound('on')
        title.textContent='咬钩'
        assist.textContent='!'
        tag.textContent='提竿'
      }else if(last==='reel'){
        tag.textContent='收线'
      }else if(last==='catch'){
        const f=game.result
        save.coins+=f.coins
        persist()
        onCatch?.(f)
        sound('coin')
        message.innerHTML=fishArt(f)+`<div title="${f.name}"><strong>${f.name.slice(0,2)}</strong><small>${f.length} cm</small></div><b aria-label="金币加${f.coins}">+${f.coins}</b>`
      }else if(last==='miss'){
        message.innerHTML='<strong>溜了</strong><span>'+icon('replay')+'<kbd>F</kbd></span>'
      }
    }
    if(last==='reel'){
      const action=game.inZone?'保持':game.strain>game.target?'松开':'按住'
      if(title.textContent!==action)title.textContent=action
      assist.textContent=Math.floor(100*game.progress)+'%'
      track.querySelector('i').style.left=(game.target-.19)*100+'%'
      track.querySelector('b').style.left=game.strain*100+'%'
      fill.style.width=game.progress*100+'%'
      press.classList.toggle('pressed',game.held)
      press.setAttribute('aria-pressed',String(game.held))
    }else{
      press.classList.remove('pressed')
      press.removeAttribute('aria-pressed')
    }
  }
  return {interact,update,poseMode,release:game.release,
    reset(){game.reset();pose=false;panel.hidden=true},
    get active(){return game.active||pose},get panel(){return !panel.hidden},
    get bite(){return !paused&&(game.phase==='bite'||game.phase==='reel')},
    get motion(){return {pond,swim:!paused&&!pose&&game.active,cast:pose||paused?1:game.phase==='wait'?Math.min(1,game.elapsed/.42):1,
      pull:game.phase==='reel'?game.progress:0,strain:game.strain}}}
}
