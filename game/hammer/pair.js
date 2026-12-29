import {measuringScene} from '../device-quality.mjs'
import {SameScreen,startSeat} from './same-screen.mjs'
import {PairMatch} from './pair-match.mjs'
import {connect,enterRoom,leaveRoom,forgetRoom,savedRoom,validCode} from './pair-room.mjs'
import {awardPair,shelfRoute} from '../souvenirs.mjs'
import {pairHud} from './pair-hud.js'
import {el} from './hud.js'
import {sound} from './sound.js'
import {entry,deck,result,guide,stopped,action,primary,closedRoom,sharedDeck} from './pair-panels.js'

export function pairPlay({view,panel,canvas,inputs,opts,lobby,layer,sheet,open,dismiss,menu,draw,activate,updateSound,speaker}){
 const hud=pairHud(view,panel)
 let identity,game,channel,seats
 let pane='',showing='',key='',receipt='',prize=null,code='',busy=false,epoch=0
 let backdrop='',collectedStage=null
 // A room panel is opaque enough that a static scene is sufficient. Keep
 // polling the room, but do not render a second 3D world behind each modal.
 function still(name){
  const tag=name+'-'+innerWidth+'-'+innerHeight
  if(backdrop===tag)return true
  backdrop=tag
  return false
 }
 window.addEventListener('resize',()=>{backdrop=''})
 function dialog(name,...rest){
  pane=name;open(name,...rest)
 }
 function entryPage(message=''){
  collectedStage=null
  dialog(...entry(opts))
  const box=el('pair-code')
  box.value=code
  box.addEventListener('input',()=>{box.value=code=box.value.replace(/\D/g,'').slice(0,6)})
  el('pair-form').onsubmit=e=>{e.preventDefault();command('pair-join')}
  if(code||message)box.focus()
  if(message){
   el('pair-error').textContent=message
   el('pair-error').hidden=false
  }
 }
 function enter(){
  backdrop=''
  activate()
  opts.mode='elite'
  draw()
  entryPage()
 }
 function screenLobby(focus,error=''){
  seats=[false,false]
  dialog(...sharedDeck(opts,seats,focus,error))
 }
 function prepareSeat(slot){
  if(busy||pane!=='pair-shared')return
  seats[slot]=!seats[slot]
  if(seats.every(Boolean))return playTogether()
  const focus=seats[slot]?1-slot:slot
  dialog(...sharedDeck(opts,seats,'pair-seat'+focus))
 }
 async function playTogether(){
  busy=true
  const ticket=++epoch
  dialog('pair-loading','同屏双人','<p>正在进入场地…</p>',action('leave','取消','back'),'')
  try{
   await view.preparePair()
   if(ticket!==epoch)return
   game=new SameScreen(opts,effect)
   if(document.hidden)game.paused=true
   busy=false
  }catch{
   if(ticket!==epoch)return
   busy=false
   screenLobby(undefined,'场景未加载，请重新准备。')
  }
 }
 inputs.routeKeys((code,down,repeat)=>{
  if(!code){if(game?.local)game.resetInput();return false}
  const slot=startSeat(code)
  if(pane==='pair-shared'&&slot>=0){
   if(down&&!repeat)prepareSeat(slot)
   return true
  }
  return game?.local&&!pane&&game.keyboard(code,down,repeat)
 })
 function closePane(){
  if(sheet.open)dismiss()
  key=pane=''
  canvas.focus({preventScroll:true})
 }
 function detach(leave){
  epoch++
  channel?.stop()
  channel=null
  if(leave&&identity)leaveRoom(identity)
  if(!game?.local)forgetRoom()
  game=null;identity=null;busy=false
  pane=showing=key=receipt=code=''
  prize=null;collectedStage=null
  hud.hide()
  inputs.reset()
  document.body.classList.remove('slow','ouch')
 }
 function end(){
  detach(true)
  menu()
  document.querySelector('[data-cmd=pair]')?.focus({preventScroll:true})
 }
 function failure(message){
  // A disconnected partner must be able to retry their own pending save.
  if(game?.done&&game.committed&&game.state.phase==='win'&&!prize?.ok){
   channel?.stop();channel=null
   forgetRoom()
   dialog('pair-expired','房间已关闭','<p>纪念品尚未保存。</p>',action('leave','选关','back')+primary('retry','重试保存','check'),'pair-retry')
   return
  }
  // The host may go straight home while the other player is still reading
  // the result. Preserve the route to an already saved win, never a room token.
  const stage=game?.committed&&game.done&&game.state.phase==='win'&&prize?.ok&&receipt===game.world.id?game.world.stage:null
  detach(false)
  collectedStage=stage
  layer.hidden=true;lobby.hidden=false
  draw()
  dialog(...closedRoom(message,stage))
 }
 function effect(e){
  view.event(e)
  hud.event(e,game?.host?0:1)
  sound(e)
 }
 async function join(value='',saved=null){
  if(busy||channel)return
  busy=true
  const ticket=++epoch
  dialog('pair-loading',saved?'正在重连':value?'正在加入':'正在建房','<p>正在集合小牙…</p>',action('leave','取消','back'),'')
  let credentials
  try{
   await view.preparePair()
   if(ticket!==epoch)return
   credentials=saved||await enterRoom(value)
   if(ticket!==epoch){if(!saved)leaveRoom(credentials);return}
   identity=credentials
   game=new PairMatch(identity,saved?null:opts,effect)
   game.away=document.hidden
   channel=connect(identity,{
    packet:()=>game.packet(inputs.read()),
    accept:reply=>game.accept(reply),
    playing:()=>!!game?.state&&!game.done,
    failed:failure
   })
   busy=false
  }catch(e){
   if(ticket!==epoch)return
   busy=false
   if(credentials&&!saved)leaveRoom(credentials)
   if(e.status)entryPage(e.message)
   else entryPage('未能连接，请确认两人使用同一游戏地址。')
  }
 }
 function init(){
  // The phone check only observes the idle selection screen. It never joins a room.
  if(measuringScene)return
  const url=new URL(location.href),invitation=url.searchParams.get('pair')
  if(validCode(invitation)){
   code=invitation
   url.searchParams.delete('pair')
   history.replaceState(null,'',url)
   enter()
   return
  }
  const saved=savedRoom()
  if(invitation==='open'){
   url.searchParams.delete('pair')
   history.replaceState(null,'',url)
   if(!saved){enter();return}
  }
  if(saved){
   enter()
   join('',saved)
  }
 }
 function invite(){
  const url=new URL('hammer.html',location.href)
  if(new URL(location.href).searchParams.get('from')==='town')url.searchParams.set('from','town')
  url.searchParams.set('pair',identity.code)
  window.open(url,'_blank','popup,noopener,width=920,height=670')
 }
 async function copyCode(){
  const pin=el('pair-pin'),msg=el('pair-message')
  if(!pin)return
  try{
   await navigator.clipboard.writeText(pin.textContent)
   msg.textContent='房间码已复制'
  }catch{
   const range=document.createRange()
   range.selectNodeContents(pin)
   const selection=window.getSelection()
   selection.removeAllRanges();selection.addRange(range)
   msg.textContent='房间码已选中，可长按或按 Ctrl+C 复制'
  }
 }
 function settle(){
  if(game.state.phase!=='win')return
  receipt=game.world.id
  prize=awardPair(game.outcome)
  key=''
 }
 function stopInput(){
  inputs.reset()
  game?.resetInput()
 }
 function pause(value){
  if(!game?.state||game.done)return
  game.paused=value
  stopInput()
  if(value&&game.host)game.world.countdown=Math.max(game.world.countdown,1.2)
  channel?.wake()
 }
 function escape(){
  if(!pane)return pause(true)
  if(pane==='pair-guide'||pane==='pair-shared')return entryPage()
  if(pane==='pair-pause'){if(game.paused)pause(false);return}
  if(pane==='pair-room'||pane==='pair-result')return confirmLeave()
  if(pane==='pair-confirm')return cancelLeave()
  if(pane==='pair-expired')return
  end()
 }
 function confirmLeave(){
  if(game?.local){
   if(game.done&&(game.state.phase!=='win'||prize?.ok))return end()
   if(!game.done)pause(true)
   const note=game.done?'纪念品还没保存，退出后无法重试。':'两位玩家都会回到选关页。'
   return dialog('pair-confirm','结束同屏挑战？','<p>'+note+'</p>',
    action('confirm','选关','back')+primary('cancel','取消','replay'),'pair-cancel')
  }
  if(!game||!identity)return end()
  const owner=game.host
  if(game.state&&!game.done)pause(true)
  const note=game.needsDelivery?'队友还没收到结算，请等队友重连。现在解散会让队友错过纪念品。':
   game.done&&game.state.phase==='win'&&!prize?.ok?'纪念品还没保存，退出后无法重试。':
   game.state&&!game.done?'本局将结束，双方可重新组队。':owner?'伙伴也会离开这个房间。':'可用房间码再次加入。'
  dialog('pair-confirm',owner?'解散房间？':'离开房间？','<p>'+note+'</p>',
   action('confirm',owner?'解散':'离开','back')+primary('cancel','取消','replay'),'pair-cancel')
 }
 function cancelLeave(){closePane()}
 function command(cmd){
  if(cmd==='key-Escape'||cmd==='key-KeyP'||cmd==='key-Slash')return escape()
  if(cmd==='pause')return pause(true)
  if(!cmd.startsWith('pair-'))return
  const act=cmd.slice(5)
  if(act==='back')return escape()
  if(act==='screen'&&pane==='pair-entry')return screenLobby()
  if(pane==='pair-shared'){
   if(act==='seat0'||act==='seat1')return prepareSeat(act==='seat0'?0:1)
   if(act==='sleft'||act==='sright')opts.stage=(opts.stage+(act==='sleft'?2:1))%3
   else if(act==='slevel')opts.level=(opts.level+1)%3
   else return
   draw()
   return screenLobby('pair-'+act)
  }
  if(act==='leave'){
   if(['pair-room','pair-pause','pair-result'].includes(pane))return confirmLeave()
   return end()
  }
  if(act==='follow'&&pane==='pair-ended'&&collectedStage!==null){
   location.assign(shelfRoute(collectedStage))
   return
  }
  if(act==='collect'&&pane==='pair-result'&&game?.done&&game.committed&&prize?.ok&&!game.needsDelivery&&!game.again){
   if(game.local){
    const route=shelfRoute(game.world.stage)
    detach(false)
    location.assign(route)
    return
   }
   const reason=game.host?'回家会解散房间，已领取的纪念品会保留。':'回家会离开房间，纪念品已经收好。'
   return dialog('pair-confirm','去小窝摆放？','<p>'+reason+'</p>',
    action('visit','去小窝','cabinet')+primary('cancel','取消','replay'),'pair-cancel')
  }
  if(act==='visit'&&pane==='pair-confirm'&&game?.done&&game.committed&&prize?.ok&&!game.needsDelivery){
   const destination=shelfRoute(game.world.stage)
   detach(true)
   location.assign(destination)
   return
  }
  if(act==='confirm')return end()
  if(act==='cancel')return cancelLeave()
  if(act==='new')return entryPage()
  if(act==='guide')return dialog(...guide())
  if(act==='create')return join()
  if(act==='join'){
   code=el('pair-code')?.value.trim()||''
   if(!validCode(code))return entryPage('请输入六位数字')
   return join(code)
  }
  if(!game?.world)return
  const w=game.world
  if(act==='retry'&&game.done&&game.committed){
   settle()
   if(!game.local&&!channel&&prize?.ok)failure('纪念品已保存')
   return
  }
  if(act==='again'&&game.done&&game.committed){
   if(game.local){
    if(game.state.phase==='win'&&!prize?.ok)return
    detach(false)
    layer.hidden=true;lobby.hidden=false
    draw()
    return screenLobby()
   }
   game.again=true
  }else if(act==='resume')return pause(false)
  else if(pane==='pair-room'){
   if(act==='copy')return copyCode()
   if(act==='window')return invite()
   if(act==='ready')game.ready=!game.ready
   if(game.host){
    if(act==='prev'||act==='next')game.choose((w.stage+(act==='next'?1:2))%3,w.level)
    if(act==='level')game.choose(w.stage,(w.level+1)%3)
   }
  }
  channel?.wake()
 }
 function refresh(id,make){
  if(key===id)return
  key=id
  dialog(...make())
 }
 function frame(dt){
  if(!game||(!game.local&&!channel)){
   if(!lobby.hidden&&!still('entry'))view.render(null,0)
   return
  }
  game.tick(dt,inputs.read(),channel?.lost)
  const w=game.world
  if(!w){
   if(game.lost||game.netWait)refresh('joining',()=>['pair-loading','正在重连','<p>等待房主回应</p>',action('leave','退出','back'),''])
   return
  }
  if(!game.state){
   if(showing||opts.stage!==w.stage||opts.level!==w.level){
    showing=''
    hud.hide();layer.hidden=true;lobby.hidden=false
    opts.stage=w.stage;opts.level=w.level
    draw()
    document.body.classList.remove('slow','ouch')
   }
   if(pane!=='pair-confirm'){
    if(game.waiting)refresh('wait-'+game.waiting,()=>stopped(game))
    else refresh(['room',w.id,game.ready,game.peerReady,game.peerId,game.notice].join('/'),()=>deck(game,identity.code))
   }
   if(!still('room'+w.stage))view.render(null,0)
   return
  }
  const s=game.view()
  if(showing!==w.id){
   closePane()
   showing=w.id;receipt='';prize=null
   lobby.hidden=true;layer.hidden=false
   inputs.reset()
   panel.setup(s,speaker());hud.show(s,game.local);updateSound()
   view.event({type:'wave'})
   canvas.focus({preventScroll:true})
  }
  if(game.done&&game.committed){
   if(receipt!==w.id)settle()
   if(pane!=='pair-confirm')refresh(['result',w.id,prize?.ok,game.again,game.next,game.needsDelivery].join('/'),()=>result(game,prize))
  }else if(pane!=='pair-confirm'){
   if(game.waiting){
    if(pane!=='pair-pause')stopInput()
    refresh('pause-'+game.waiting+game.paused,()=>stopped(game))
   }else if(pane)closePane()
  }
  const tick=game.waiting||game.done?0:dt
  if(!tick&&still(s.phase+game.waiting+w.id))return
  if(tick)backdrop=''
  view.render(s,tick);panel.tick(s,tick);hud.tick(s,w.countdown)
 }
 function suspend(){
  stopInput()
  if(game?.local){if(document.hidden||!document.hasFocus())pause(true);return}
  if(game){
   game.away=document.hidden
   channel?.wake()
  }
 }
 window.addEventListener('pagehide',()=>channel?.stop())
 window.addEventListener('pageshow',e=>{if(e.persisted&&identity)location.reload()})
 return {init,enter,command,frame,escape,suspend,
  screenState:()=>game?.local?{...game.view(),countdown:game.world.countdown}:null,
  active:()=>!!(game?.driving&&!pane&&game.mine.hp),
  tap(kind,input){game?.tap(kind,input);if(!game?.host)channel?.wake()}}
}
