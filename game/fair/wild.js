import {sound} from '../sound.js'
import {stops} from '../wild-trails.mjs?v=1'
import {createFair} from './hub.js'
import {activity} from './rules.mjs'
import {regatta} from './regatta.js'
import {pic,btn} from './art.js'

export function wildFair(env){
 const {hike,river,swing,festival,prepare,release,player,bank,view}=env
 const p=player.position
 const ready=()=>env.ready()&&!festival.active&&!river.fishing
 const hub=createFair({
  zone:'wild',canOpen:ready,freeze(){release();river.dropPaddle()},
  sfx:sound,world:session
 })
 const button=document.getElementById('fair-open')
 function session(ctx){
  const {id,tier,live,meter,end,say}=ctx
  const game=activity(id),goal=stops[game.place],garden=id==='petals'||id==='echo'
  const needed=({swing:[3,5,8],angler:[1,45,90]})[id]?.[tier]
  let arrived=false,seconds=0,n=0,fish=0,race=null,miss=0,tips=0,won=false,lastText='',requestWalk=false
  function message(text){
   if(lastText===text)return
   lastText=text;meter.textContent=text
  }
  function track(){
   if(id==='swing'||id==='angler'){
    message(n+' / '+needed+(id==='angler'&&tier?' cm':''))
   }
  }
  function destination(){
   if(arrived)return
   hike.cancel();release();live.replaceChildren()
   arrived=true
   if(id==='slalom'){
    race=regatta(ctx,env)
   }else if(id==='swing'){
    if(!swing.active)env.mount()
    view(.16,.3,1.19);track()
   }else if(id==='angler'){
    view(.13,.44,1)
    track()
   }else if(garden){
    message(game.goals[tier])
    if(!festival.challenge({id,tier,pause:hub.pause,complete(){won=true},miss(){miss++},help(){tips++}})){
     arrived=false;travel()
    }
   }
   document.body.classList.toggle('f-arrived',arrived)
  }
  function shortHop(){
   hike.cancel()
   p.set(goal.x,0,goal.z)
   env.refresh()
   destination()
  }
  function travel(){
   message(goal.name)
   live.innerHTML=btn('arrive','直接到'+goal.name,pic('walk')+'直达','f-pick','E')
   live.firstElementChild.onclick=shortHop
   if(!hike.travel(game.place))requestWalk=true
  }
  prepare()
  if(swing.active)env.mount()
  if(river.boating)bank()
  if(id==='slalom'||Math.hypot(p.x-goal.x,p.z-goal.z)<.82||id==='angler'&&river.canFish())destination()
  else travel()
  return {
   paddle(input,dt){race?.paddle(input,dt)},
   fish(catchInfo){
    if(id!=='angler'||!arrived)return
    fish+=catchInfo.length
    n+=tier?catchInfo.length:1
    if(n>=needed)won=true
    track()
   },
   step(dt){
    if(!arrived){
     if(!hike.walking){
      if(Math.hypot(p.x-goal.x,p.z-goal.z)<.82)destination()
      else if(requestWalk)shortHop()
      else if(!document.hidden){requestWalk=true;hike.travel(game.place)}
     }
     return
    }
    if(race)return race.step()
    if(id==='swing'){
     if(swing.streak<n)miss++
     n=swing.streak
     if(n>=needed)won=true
     track()
    }
    if(won)return end(Math.max(10,400+tier*300+fish-40*miss-20*tips-Math.floor(seconds)))
    seconds+=dt
   },
   key(code,e){
    if(!arrived){
     if(!e.repeat&&code==='KeyE')shortHop()
     return code!=='Tab'&&code!=='Enter'
    }
    if(code==='KeyE'){if(!e.repeat)hub.pause();return true}
    if(code==='Tab'||code==='Enter'||code==='Space'&&e.target.closest?.('button')&&!festival.active)return false
    if(garden)return festival.key(e)
    if(race)return !/^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(code)
    if(id==='swing'&&code==='Space'){if(!e.repeat)swing.kick();return true}
    if(id==='angler'&&code==='KeyF')return false
    return true
   },
   destroy(){
    document.body.classList.remove('f-arrived')
    hike.cancel();release()
    if(race)race.destroy()
    if(festival.active)festival.finish()
    if(swing.active)env.mount()
    if(id==='angler')river.cancelFishing()
   }
  }
 }
 return {get open(){return hub.open},get active(){return hub.active},get run(){return hub.run},invite:hub.invite,
  tick(dt){
   const hidden=!ready()||!!hub.active
   if(button.hidden!==hidden)button.hidden=hidden
   if(!hidden){
    const by=(name,r)=>Math.hypot(p.x-stops[name].x,p.z-stops[name].z)<r
    const local=river.boating?'slalom':swing.active||by('swing',2.2)?'swing':
     by('grove',4.4)?'petals':by('peak',5.9)?'echo':river.canFish()?'angler':''
    hub.setDirect(local)
   }
   hub.run?.step(dt)
  }
 }
}
