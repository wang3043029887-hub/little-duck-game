import {shelfRoute} from '../souvenirs.mjs'
import {theatre} from './theatre.js'
import {createDuel} from './duel.mjs'
import {stages,trialBook,trialKey} from './trials.mjs'
import {hud,el,trainingNotes,choices,summary,go} from './hud.js'
import {select,palette} from './lobby.js'
import {button,disc,pic} from './art.js'
import {controls} from './input.js'
import {isMuted,muteKey,setMuted} from '../preferences.mjs'
import {sound} from './sound.js'
import {pairPlay} from './pair.js'

const canvas=el('stage'),lobby=el('choice'),layer=el('combat'),sheet=document.querySelector('dialog')
const book=trialBook()
const fromTown=new URLSearchParams(location.search).get('from')==='town'
const view=await theatre(canvas),panel=hud(view)
el('load').querySelector('progress').value=2
const opts={stage:0,level:1,mode:'journey',practice:'coach'}
let battle=null,mode='lobby',screen='',lastResult=null,lastSave=null,queued='',previous=performance.now()
let returnTo=null
const inputs=controls(canvas,()=>mode==='pair'?duo.active():mode==='play'&&battle?.state.phase==='play',
 (kind,v)=>mode==='pair'?duo.tap(kind,v):battle.ready(kind,v),command)
const speaker=()=>isMuted()?'mute':'sound'
const duo=pairPlay({view,panel,canvas,inputs,opts,lobby,layer,sheet,open,dismiss,menu,draw,
 activate(){inputs.reset();mode='pair';battle=null;queued=''},updateSound,speaker})
const target=cmd=>document.querySelector('[data-cmd="'+cmd+'"]')
const focus=cmd=>{if(cmd)target(cmd)?.focus({preventScroll:true})}
function frameLayout(){
 if(mode!=='lobby'&&(mode!=='pair'||lobby.hidden))return
 const top=el('island').getBoundingClientRect().bottom,bottom=innerHeight-el('stageinfo').getBoundingClientRect().top
 view.show(opts.stage,book.data.paint,top,bottom,opts.mode==='drill'?opts.practice:'',opts.mode)
}
function draw(cmd){
 select(lobby,opts,book,speaker(),fromTown?'回到小镇':'回到庄园')
 updateSound()
 frameLayout()
 focus(cmd)
}
function dismiss(){
 if(sheet.open)sheet.close()
 sheet.replaceChildren()
 screen=''
 previous=performance.now()
}
function menu(){
 dismiss();inputs.reset()
 mode='lobby';battle=null;queued=''
 document.body.classList.remove('slow','ouch')
 book.refresh()
 layer.hidden=true;lobby.hidden=false
 draw('start')
}
function open(name,title,body,foot,first){
 if(!sheet.open)returnTo=document.activeElement?.dataset.cmd||''
 screen=name
 inputs.reset()
 sheet.dataset.page=name
 sheet.innerHTML='<h2 id="sheet-title">'+title+'</h2>'+body+(foot?'<div class="row">'+foot+'</div>':'')
 if(!sheet.open)sheet.showModal()
 focus(first)
}
function resume(){
 dismiss()
 mode='play'
 canvas.focus({preventScroll:true})
}
function pause(){
 if(mode!=='play'||battle.state.phase!=='play')return
 mode='pause'
 battle.release()
 const trial=opts.mode==='drill'
 open('pause',trial?'自由练习':'暂停',trainingNotes(battle.state.stage,opts.mode),
  button('back','回到选关',pic('back',22)+'选关')+go('resume','继续')+
  (trial?button('trial','正式闯关',pic('flags',23)+'闯关'):disc('restart','重新开始','replay')),'resume')
}
function close(){
 if(mode==='pair')return duo.escape()
 if(screen==='pause')return resume()
 if(screen==='guide'||screen==='paints'){
  dismiss();focus(returnTo);return
 }
 if(screen==='result')return menu()
 if(!screen&&mode==='play')pause()
}
function choose(){
 mode='choose'
 open('choose','挑一份礼物',choices(battle.state),'','pick-'+battle.state.choices[0])
}
function result(){
 mode='result'
 const r=lastResult,won=r.won
 const next=won&&opts.mode!=='relay'&&opts.stage<stages.length-1
 open('result',won?'挑战成功':'再来一次',summary(r,lastSave),
  button('back','回到选关',pic('back',22)+'选关')+
  (next?disc('restart','再战','replay')+go('forward','下一岛','next'):go('restart','再战','replay'))+
  (!won?button('practice','练习',pic('practice',23)+'练习'):''),
  won&&!lastSave?'save':next?'forward':'restart')
}
function notify(evt){
 view.event(evt);panel.event(evt);sound(evt)
 if(['win','lose','choose'].includes(evt.type))queued=evt.type
}
function start(){
 dismiss();layer.hidden=false;lobby.hidden=true
 inputs.reset();mode='play';queued=''
 lastResult=lastSave=null
 battle=createDuel({...opts,event:notify})
 panel.setup(battle.state,speaker())
 updateSound()
 canvas.focus({preventScroll:true})
}
function updateSound(){
 for(const b of document.querySelectorAll('[data-cmd="sound"]')){
  b.innerHTML=pic(speaker(),26)
  b.setAttribute('aria-pressed',!isMuted())
  b.title=b.ariaLabel=isMuted()?'打开音效':'关闭音效'
 }
}
function keyboard(code){
 if(code==='Escape'||code==='KeyP')return close()
 if(code==='Slash'){
  if(screen)return close()
  if(mode==='lobby')return command('guide')
  return pause()
 }
 if(mode==='choose'&&/^Digit[1-3]$/.test(code))return command('pick-'+battle.state.choices[Number(code[5])-1])
 if(mode!=='lobby'||screen)return
 if(code==='Enter')return command('start')
 if(opts.mode==='relay')return
 if(/^Digit[1-3]$/.test(code)){opts.stage=Number(code[5])-1;draw('start')}
 if(['ArrowRight','KeyD'].includes(code))command('next',true)
 if(['ArrowLeft','KeyA'].includes(code))command('prev',true)
}
function command(cmd,focusStart=false){
 if(!cmd)return
 const [act,value]=cmd.split('-')
 if(mode==='pair'&&cmd!=='sound'){
  if(act!=='key')sound({type:'tap'})
  return duo.command(cmd)
 }
 if(act==='key')return keyboard(value)
 if(act==='sound'){setMuted(!isMuted());updateSound();if(mode==='play'||mode==='pair')canvas.focus({preventScroll:true});return}
 sound({type:'tap'})
 if(act==='close')return close()
 if(act==='collect'&&screen==='result'&&lastResult?.mode==='elite'&&lastResult.won&&lastSave){
  location.assign(shelfRoute(lastResult.stage))
  return
 }
 if(act==='home'&&mode==='lobby'){
  location.assign(fromTown?'index.html?from=hammer':'manor.html')
  return
 }
 if(act==='pause')return pause()
 if(act==='resume'&&mode==='pause')return resume()
 if(act==='back')return menu()
 if(cmd==='practice'||cmd==='trial'){
  if(cmd==='practice'){
   if(screen==='result')opts.stage=battle.state.stage
   opts.practice=screen==='result'&&opts.mode!=='elite'&&battle.state.wave===2?'phase':'coach'
  }
  opts.mode=act==='trial'?'journey':'drill'
  return start()
 }
 if(act==='restart')return start()
 if(act==='forward'){opts.stage=(opts.stage+1)%3;return start()}
 if(act==='save'&&lastResult?.won&&!lastSave){
  lastSave=book.win(lastResult);return result()
 }
 if(act==='pick'&&mode==='choose'&&battle.pick(value)){
  panel.setup(battle.state,speaker());updateSound();return resume()
 }
 if(mode!=='lobby')return
 switch(act){
  case 'pair':return duo.enter()
  case 'next':case 'prev':opts.stage=(opts.stage+(act==='next'?1:2))%3;break
  case 'mode':opts.mode=value;break
  case 'level':opts.level=+value;break
  case 'practice':opts.practice=value;break
  case 'guide':return open('guide','星锤招式',trainingNotes(opts.mode==='relay'?0:opts.stage,opts.mode),button('close','返回',pic('back',23)+'返回')+go('practice','练习','practice'),'close')
  case 'paints':return open('paints','星锤配色',palette(book),button('close','返回',pic('back',23)+'返回'),'paint-'+book.data.paint)
  case 'paint':
   if(target(cmd)?.getAttribute('aria-disabled')==='true')return
   if(book.paint(+value)){dismiss();draw(focusStart?'start':'paints')}
   else sheet.querySelector('p').textContent='没有保存成功，请检查浏览器存储空间'
   return
  case 'start':return start()
  default:return
 }
 draw(focusStart?'start':cmd)
}
sheet.addEventListener('cancel',e=>{e.preventDefault();close()})
function blur(){
 inputs.reset()
 if(mode==='pair')return duo.suspend()
 if(mode==='play')pause()
}
addEventListener('blur',blur)
document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();else if(mode==='pair')duo.suspend()})
let redraw=false
addEventListener('resize',()=>{
 inputs.reset();battle?.release()
 view.resize();frameLayout()
 redraw=true
})
addEventListener('storage',e=>{
 if(e.key===muteKey||!e.key)updateSound()
 if(e.key===trialKey||!e.key){
  book.refresh()
  if(mode==='lobby'&&!screen)draw()
 }
})
function frame(t){
 const dt=Math.max(0,Math.min(.084,(t-previous)*.001))
 previous=t
 if(mode==='pair'){
  duo.frame(dt)
  requestAnimationFrame(frame)
  return
 }
 const play=mode==='play'
 if(play)battle.step(dt,inputs.read())
 if(play||mode==='lobby'||redraw){
  view.render(battle?.state,play||mode==='lobby'?dt:0)
  if(play||redraw&&battle)panel.tick(battle.state,play?dt:0)
  redraw=false
 }
 if(queued){
  const message=queued
  queued=''
  if(message==='choose')choose()
  else{
   lastResult=battle.result()
   lastSave=lastResult.won?book.win(lastResult):null
   result()
  }
 }
 requestAnimationFrame(frame)
}
menu()
duo.init()
el('load').hidden=true
if(new URLSearchParams(location.search).has('check')){
 // Read-only snapshots for the local regression suite. Play state is never injected.
 window.hammerStatus=()=>({mode,screen,opts:{...opts},state:structuredClone(battle?.state??(mode==='pair'?duo.screenState():null))})
}
requestAnimationFrame(frame)
