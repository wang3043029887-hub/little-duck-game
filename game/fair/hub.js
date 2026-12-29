import {fairStore,fairKey,games,zones,levels,scenes,skies,rewards,activity,earned,complete,parseInvite,
 trails,trailCount,stamped,stamps,suggestedTrail,medals} from './rules.mjs'
import {pic,btn,disc} from './art.js'
import {workbench} from './workbench.js'
import {createStudio} from './studio.js'
import {openFinder} from './finder.js'

const paths={town:'index.html',wild:'meadow.html',farm:'manor.html'}
const indoor=new Set(['pairs','stove','drawer','pipes','toss','targets'])
const main=(action,label,image='play')=>btn(action,label,pic(image)+label,'f-go')
const plate=(icon,text)=>'<div class="f-plate">'+pic(icon)+text+'</div>'
const ribbons=()=>'<div class="f-awning" aria-hidden="true"></div>'
const bar=(back,title,right)=>'<div class="f-top">'+back+'<strong>'+title+'</strong>'+right+'</div>'
const back=()=>disc('list','所有活动','back','Esc')
const close=()=>disc('close','回到游戏','close','Esc')
const tickets=state=>plate('ticket',earned(state)+' / '+games.length*3)
const stars=row=>'<span class="f-stars">'+levels.map((l,i)=>'<i class="'+(row?.[i]?'is-lit':'')+'">'+pic('star')+'</i>').join('')+'</span>'
const choose=(action,label,img,active,detail='')=>'<button type="button" class="f-choice" data-do="'+action+'" aria-pressed="'+active+'" title="'+label+(detail?' · '+detail:'')+'">'+pic(img)+label+(detail?'<small>'+detail+'</small>':'')+'</button>'
const create=(tag,id,hidden=false)=>{
 const el=document.createElement(tag)
 el.id=id;el.hidden=hidden;document.body.append(el)
 return el
}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches

// Only local, validated IDs enter the routing and markup below. Keep each
// play session in its own context so a late import cannot finish a second run.
export function createFair({zone,canOpen=()=>true,canPause=()=>true,freeze=()=>{},change=()=>{},leave=()=>true,world,sfx=()=>{},outside,preview,portrait,watch}){
 const open=create('button','fair-open'),modal=create('dialog','fair'),hud=create('div','fair-run',true)
 open.type='button';open.dataset.zone=zone;open.setAttribute('aria-haspopup','dialog');open.setAttribute('aria-keyshortcuts','Y')
 modal.setAttribute('aria-label','麦芽街游园会')
 if(parent!==window){
  // The title screen keeps a separate button above the iframe. Its visibility
  // must follow both the modal and outdoor rounds, including cross-page joins.
  const notify=()=>parent.postMessage({type:'heya-fair'},location.origin)
  const changes=new MutationObserver(notify)
  changes.observe(modal,{attributes:true,attributeFilter:['open']})
  changes.observe(document.body,{attributes:true,attributeFilter:['data-fair']})
 }
 hud.dataset.zone=zone
 let shelf=zone,g=null,tier=0,direct='',mode='idle',session=null,paused='',pageBefore='',af=0,clock=0,timer=0,delayed=null
 let editor=null,booklet=null
 const store=fairStore(()=>localStorage,state=>{
  paintButton();change(state)
 })
 function paintButton(){
  const item=activity(direct),name=item?.name||'麦芽街游园会'
  open.title=name+' (Y)';open.setAttribute('aria-label',name)
  open.dataset.spot=item?.place||''
  open.innerHTML=pic(item?.id||'fair')+'<strong>'+(item?.short||'游园')+'</strong>'
    +(earned(store.data)&&!item?'<span>'+earned(store.data)+'</span>':'')
 }
 function setDirect(id=''){
  if(id===direct)return
  direct=id;paintButton()
 }
 function focus(sel){modal.querySelector(sel)?.focus({preventScroll:true})}
 function show(name,html,first){
  mode=name;modal.dataset.screen=name
  modal.innerHTML='<div class="f-page">'+html+'</div><div class="f-note" role="status" hidden></div>'
  if(!modal.open){freeze(true);modal.showModal()}
  if(first)focus(first)
 }
 function hide(){
  if(modal.open){modal.close();freeze(false)}
  modal.replaceChildren()
  if(document.activeElement===open)open.blur()
 }
 function say(text){
  const note=(modal.open?modal:hud).querySelector('.f-note')
  if(!note)return
  clearTimeout(timer)
  note.hidden=false;note.textContent=text;timer=setTimeout(()=>note.hidden=true,2000)
 }
 function cleanup(){
  const old=session
  session=null;delayed=null;paused=''
  cancelAnimationFrame(af);clearTimeout(timer)
  hud.hidden=true;hud.replaceChildren()
  document.body.removeAttribute('data-fair')
  open.hidden=false
  old?.controller?.destroy?.()
 }
 function exit(){
  if(editor)return editor.cancel()
  cleanup();hide();booklet=null;mode='idle'
 }
 function list(tab=shelf){
  cleanup()
  booklet=null
  shelf=tab
  const data=store.data,next=rewards.find(([,,n])=>n>earned(data)),tasks=games.filter(x=>x.zone===shelf)
  show('list',ribbons()+bar(pic('fair'),'麦芽街游园会',close())+
   '<div class="f-tabs">'+Object.entries(zones).map(([z,l])=>choose('tab-'+z,l,z,shelf===z)).join('')+'</div>'+
   '<div class="f-tasks">'+tasks.map(x=>{
    const row=data.best[x.id]
    return btn('visit-'+x.id,x.name+' · '+(row?.filter(Boolean).length||0)+' 星',
     '<span class="f-mini">'+pic(x.id)+'</span><b>'+x.short+'</b>'+stars(row),'f-task')
   }).join('')+'</div>'+
   '<div class="f-bottom f-nav">'+tickets(data)+
   btn('decorate','小镇街景',pic(data.scene)+'街景'+(next?'<small>'+pic(next[0])+' '+earned(data)+'/'+next[2]+'</small>':''),'f-chip')+
   btn('trails','游园集章册',pic('album')+'集章<small>'+stamps(data).length+'/'+trails.length+'</small>','f-chip')+
   (complete(data)?plate('crown',complete(data)):'')+'</div>','[data-do="tab-'+shelf+'"]')
 }
 function trailPage(t=booklet||suggestedTrail(store.data)){
  const s=store.data
  booklet=t
  show('trails',bar(back(),'游园集章册',plate('album',stamps(s).length+' / '+trails.length))+
   '<div class="f-stamps">'+trails.map(mark=>
    '<button class="f-mark'+(stamped(s,mark)?' ready':'')+'" style="--mark:'+mark.color+';--wash:'+mark.tint+'" data-do="tour-'+mark.index+'" aria-pressed="'+(t===mark)+'" aria-label="'+mark.name+'，完成 '+trailCount(s,mark)+' 站">'+pic(mark.icon)+mark.title+'</button>').join('')+
   '</div><div class="f-itinerary" style="--mark:'+t.color+';--wash:'+t.tint+'"><strong>'+t.name+'</strong>'+
   '<div class="f-tasks">'+t.ids.map(id=>{
    const g=activity(id),done=medals(s,id)>0
    return btn('visit-'+id,g.name+(done?' · 已盖章':''),'<span class="f-mini">'+pic(id)+'</span>'+g.short+(done?'<i>'+pic('tick')+'</i>':''),'f-task')
   }).join(pic('right'))+'</div>'+
   (stamped(s,t)?'<p>已收集这款明信片边框</p>':'<p>任选难度，三站都过关就能用新相框</p>')+
   '</div><div class="f-bottom">'+main('snap',stamped(s,t)?'用相框':'合照','camera')+'</div>',
   '[data-do="tour-'+t.index+'"]')
 }
 function stylePage(focusOn){
  const s=store.data
  show('decorate',bar(back(),'小镇街景',tickets(s))+
   '<div class="f-tabs">'+skies.map(([id,l])=>choose('sky-'+id,l,id,s.sky===id)).join('')+'</div>'+
   '<div class="f-decor">'+scenes.map(([id,l,n])=>{
    const locked=n>earned(s)
    return '<button type="button" data-do="scene-'+id+'" class="f-choice" aria-pressed="'+(s.scene===id)+'" aria-disabled="'+locked+'" title="'+l+(locked?'，集齐 '+n+' 张星票解锁':'')+'">'+pic(id)+l+(locked?'<small>'+pic('lock')+n+'</small>':'')+'</button>'
   }).join('')+'</div><div class="f-bottom">'+btn('edit','布置街角',pic('tools')+'布置','f-chip')+
   disc('picture','和邻居合照','camera','P')+disc('visitors','街角访客图鉴','visitor','B')+(zone==='town'?main('street','看街景','walk'):main('street','去小镇','home'))+'</div>',
   focusOn?'[data-do="'+focusOn+'"]':'[aria-pressed="true"]')
 }
 function arrange(index=0){
  if(session||editor||(!modal.open&&!canOpen()))return
  if(zone!=='town')return go('town','edit')
  outside()
  editor=workbench({modal,store,say,show,index,preview,sfx,exit(saved){
   editor=null
   if(saved)exit()
   else stylePage('edit')
  }})
 }
 function photograph(frame,source='idle'){
  if(session||editor||(!modal.open&&!canOpen()))return
  if(zone!=='town')return go('town','photo'+(frame?.index??''))
  outside()
  editor=createStudio({store,modal,say,show,portrait,sfx,frame,exit(){
   editor=null
   if(source==='trails')trailPage()
   else if(source==='decorate')stylePage('picture')
   else exit()
  }})
 }
 function visitors(direct,source='idle'){
  if(session||editor||(!modal.open&&!canOpen()))return
  if(zone!=='town')return go('town','visitors')
  outside()
  editor=openFinder({show,watch,sfx,say,modal,direct,exit(){
   editor=null
   if(source==='decorate')stylePage('visitors')
   else exit()
  }})
 }
 function offer(id,level){
  if(session||!activity(id)||(!modal.open&&!canOpen()))return false
  g=activity(id)
  shelf=g.zone
  const row=store.data.best[id]||[0,0,0]
  tier=level??Math.max(0,row.findIndex(n=>!n))
  const remote=zone!==g.zone
  show('offer',ribbons()+bar(booklet?disc('trails','返回集章册','back','Esc'):back(),g.name,close())+
   '<div class="f-poster">'+pic(g.id)+'</div>'+
   '<div class="f-tiers">'+levels.map((l,i)=>
    choose('tier-'+i,l,row[i]?'star':'ticket',i===tier,row[i]?'最高 '+row[i]:'')).join('')+'</div>'+
   '<div class="f-goal">'+g.goals[tier]+'</div>'+
   '<div class="f-bottom">'+disc('rules','怎么玩','help','?')+main('start',remote?'去'+zones[g.zone]:'开玩',remote?'walk':'play')+'</div>',
   '[data-do="start"]')
  return true
 }
 function notice(){
  return '<div class="f-poster">'+pic(g.id)+'</div><b class="f-goal">'+g.goals[tier]+'</b><p>'+g.help+'</p><p class="f-keys">'+g.keys+'</p>'
 }
 function rules(){
  show('rules',bar(disc('againOffer','返回','back','Esc'),g.name,close())+notice()+'<div class="f-bottom">'+main('againOffer','知道了','tick')+'</div>',
   '[data-do="againOffer"]')
 }
 function go(z,invite){
  if(!leave(z))return
  const tour=booklet&&parseInvite(invite)?'&tour='+booklet.index:''
  location.assign(paths[z]+'?from='+zone+(invite?'&fair='+invite:'')+tour)
 }
 function hoop(time){
  if(!session||mode!=='play'||paused)return
  const dt=Math.min(.125,Math.max(0,(time-clock)/1000))
  clock=time
  if(!delayed)session.controller?.tick?.(dt)
  else{
   session.controller?.settle?.(dt)
   if((delayed.time-=dt)<=0)return finish(delayed.points,delayed.won)
  }
  af=requestAnimationFrame(hoop)
 }
 function finish(points,won=true){
  if(!session)return
  cleanup()
  sfx(won?'buy':'off')
  result(won,Math.max(won?1:0,Math.round(points)))
 }
 function result(won,score){
  const newStation=!medals(store.data,g.id)
  const run=won?store.finish(g.id,tier,score):null
  const unlock=run?.first&&rewards.find(([,,n])=>n===run.total)
  const card=run?.first&&newStation&&stamps(store.data).find(t=>t.ids.includes(g.id))
  const title=!won?'再试一次':!run?'星票待保存':run.first?'得到星票！':run.improved?'刷新纪录！':'挑战完成'
  const next=won&&run&&tier<2
  show('result',ribbons()+bar(back(),title,close())+
   '<div class="f-poster">'+pic(won?'ticket':g.id)+'</div>'+
   '<div class="f-goal">'+g.short+' · '+levels[tier]+'　'+score+' 分</div>'+
   (won&&!run?'<p>没能写入存档，请检查浏览器存储空间。</p>':
    '<div class="f-bottom">'+tickets(store.data)+(won?plate('crown',run.now):'')+'</div>')+
   (unlock||card?'<div class="f-bottom">'+
    (unlock?btn(scenes.includes(unlock)?'decorate':'edit','查看新街景',pic(unlock[0])+'解锁 · '+unlock[1],'f-chip'):'')+
    (card?btn('tour-'+card.index,'查看新相框',pic(card.icon)+'新相框','f-chip'):'')+'</div>':'')+
   '<div class="f-bottom">'+(won&&!run?main('save','重试保存','tick'):
     (next?disc('start','再来一局','replay')+main('next','下一档','right'):
     main('start','再玩','replay')))+btn('list','所有活动',pic('fair')+'游园','f-chip')+
    (booklet?disc('trails','返回集章册','album'):'')+'</div>',
   '[data-do="'+(won&&!run?'save':next?'next':'start')+'"]')
  const saveButton=modal.querySelector('[data-do="save"]')
  if(saveButton)saveButton.onclick=()=>result(true,score)
 }
 function pause(why='pause'){
  if(!session||paused||delayed||!session.controller||mode==='world'&&!canPause())return false
  paused=why;pageBefore=mode
  clearTimeout(timer)
  const note=(modal.open?modal:hud).querySelector('.f-note')
  if(note)note.hidden=true
  cancelAnimationFrame(af)
  session.controller.pause?.(true)
  if(mode==='world'){
   hud.hidden=true
   show('pause','','')
  }else{
   modal.querySelector('.f-page').inert=true
   modal.dataset.screen='pause';mode='pause'
  }
  modal.insertAdjacentHTML('beforeend','<div class="f-paused">'+bar(disc('list','退出本局，返回游园会','fair'),g.name,disc('resume','继续','play','Esc'))+
   notice()+'<div class="f-bottom">'+disc('quit','退出本局','close')+main('resume','继续')+disc('restart','本局重玩','replay')+'</div></div>')
  focus('[data-do="resume"]')
  return true
 }
 function resume(){
  paused=''
  mode=pageBefore
  if(mode==='world'){
   hide();hud.hidden=false
  }else{
   modal.querySelector('.f-paused')?.remove()
   modal.dataset.screen='play'
   modal.querySelector('.f-page').inert=false
   focus('.f-board')
   clock=performance.now()
   af=requestAnimationFrame(hoop)
  }
  session?.controller?.pause?.(false)
 }
 async function start(){
  if(zone!==g.zone)return go(g.zone,g.id+'.'+tier)
  cleanup()
  const local=indoor.has(g.id)
  const run=session={id:g.id,tier,controller:null}
  const end=(points,won=true)=>{
   if(session!==run||delayed)return
   if(local){
    delayed={points,won,time:reduced()?.18:.7}
    modal.querySelector('.f-page').inert=true
   }else finish(points,won)
  }
  const ctx={id:g.id,tier,end,say,slow:reduced(),sfx,active:()=>session===run&&!paused&&!delayed}
  try{
   if(local){
    open.hidden=true
    show('play',bar(disc('pause','暂停','pause','Esc'),g.name+' · '+levels[tier],disc('pause','怎么玩','help','?'))+
     '<div class="f-stats" role="status"></div><div class="f-board" tabindex="-1" data-kind="'+g.id+'" aria-label="'+g.name+'">'+pic(g.id)+'</div><div class="f-tools"></div>','.f-board')
    const make=['toss','targets'].includes(g.id)?(await import('./booth.js')).makeBooth:(await import('./table.js')).makeTable
    if(session!==run)return
    const [board,stats,tools]=['board','stats','tools'].map(k=>modal.querySelector('.f-'+k))
    run.controller=make({...ctx,board,stats,tools})
    if(!reduced())say(g.goals[tier])
    clock=performance.now()
    af=requestAnimationFrame(hoop)
   }else{
    mode='world';hide()
    open.hidden=true
    document.body.dataset.fair=g.id
    hud.hidden=false
    hud.innerHTML='<div class="f-progress">'+disc('pause','暂停挑战','pause','Y')+pic(g.id)+'<b role="status">'+g.goals[tier]+'</b></div><div class="f-live"></div><div class="f-note" role="status" hidden></div>'
    const live=hud.querySelector('.f-live'),meter=hud.querySelector('[role=status]')
    run.controller=world({...ctx,live,meter})
    if(!run.controller&&session===run){
     exit();offer(g.id,tier);say('请先结束当前活动')
    }
   }
  }catch(error){
   console.error('游园会',error);exit()
   offer(g.id,tier);say('这项活动未能加载，请再试一次')
  }
 }
 function route(cmd){
  if(editor)return editor.perform(cmd)
  const [action,id]=cmd.split('-')
  switch(action){
   case 'visit':return offer(id)
   case 'tier':offer(g.id,+id);focus('[data-do="'+cmd+'"]');break
   case 'tab':return list(id)
   case 'list':return list()
   case 'trails':return trailPage()
   case 'tour':return trailPage(trails[+id])
   case 'picture':return photograph(null,'decorate')
   case 'visitors':return visitors(null,'decorate')
   case 'snap':return photograph(stamped(store.data,booklet)?booklet:null,'trails')
   case 'close':case 'quit':return exit()
   case 'againOffer':return offer(g.id,tier)
   case 'rules':return rules()
   case 'next':return offer(g.id,tier+1)
   case 'start':case 'restart':return start()
   case 'street':if(zone!=='town')return go('town');outside();return exit()
   case 'edit':return arrange()
   case 'decorate':return stylePage()
   case 'scene':case 'sky':{
    const needed=scenes.find(([s])=>id===s)?.[2]||0
    if(needed>earned(store.data))return say('再集 '+(needed-earned(store.data))+' 张星票就能解锁')
    if(!store.set(action,id))return say('未能保存，请检查浏览器存储空间')
    stylePage(cmd);sfx('on');break
   }
   case 'pause':return pause()
   case 'resume':return resume()
  }
 }
 function escape(){
  if(editor)return editor.cancel()
  if(paused)return resume()
  if(session)return pause()
  if(mode==='offer'&&booklet)return trailPage()
  if(['offer','decorate','trails'].includes(mode))return list()
  if(mode==='rules')return offer(g.id,tier)
  exit()
 }
 modal.addEventListener('cancel',e=>{e.preventDefault();escape()})
 for(const root of [modal,hud])root.addEventListener('click',e=>{
  // Some commands replace their own DOM before a document-level listener
  // sees the click. Keep a removed Start button out of the manor controls.
  e.stopPropagation()
  const cmd=e.target.closest('button')?.dataset.do
  if(cmd)route(cmd)
 })
 function showList(){
  if(!modal.open&&!session&&canOpen())list(zone)
 }
 function trigger(){
  if(session)return pause()
  if(direct)offer(direct)
  else showList()
 }
 open.onclick=trigger
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
  if(!modal.open&&e.target.matches?.('input,textarea,[contenteditable]'))return
  const code=e.code,game=session?.controller
  if(modal.open){
   e.stopImmediatePropagation()
   if(code==='Tab')return
   if(['Escape','KeyY'].includes(code)){
    e.preventDefault();if(!e.repeat)escape();return
   }
   if(delayed){e.preventDefault();return}
   if(editor){
    if(e.repeat&&!code.startsWith('Arrow')&&!['Equal','Minus','KeyW','KeyA','KeyS','KeyD'].includes(code)){e.preventDefault();return}
    if(editor.key(code,e))e.preventDefault()
    return
   }
   if(code==='Slash'&&!e.repeat){
    if(mode==='offer')rules()
    else if(mode==='play')pause()
    return
   }
   if(mode!=='play')return
   const button=e.target.closest?.('button')
   if((code==='Space'||code==='Enter')&&button&&!button.classList.contains('f-cell')&&button.matches(':focus-visible'))return
   if(e.repeat&&!code.startsWith('Arrow')){e.preventDefault();return}
   if(game?.key?.(code,e))e.preventDefault()
  }else if(['KeyP','KeyB'].includes(code)&&zone==='town'&&!direct&&!session&&canOpen()){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)code==='KeyP'?photograph():visitors()
  }else if(code==='KeyY'||code==='Escape'&&session&&canPause()){
   if(code==='KeyY'&&(!session&&!canOpen()||session&&!canPause()))return
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)trigger()
  }else if(session&&game?.key?.(code,e)){
   e.stopImmediatePropagation();e.preventDefault()
  }
 },true)
 window.addEventListener('keyup',e=>{
  if(modal.open){session?.controller?.up?.(e.code);e.stopImmediatePropagation()}
 },true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)pause()})
 window.addEventListener('blur',()=>session?.controller?.blur?.())
 addEventListener('storage',e=>{if(e.key===fairKey||!e.key)store.sync()})
 addEventListener('pageshow',e=>{if(e.persisted)store.sync()})
 function invite(){
  const url=new URL(location.href),raw=url.searchParams.get('fair')
  if(!raw)return
  const entry=parseInvite(raw)
  const tour=trails.find(t=>String(t.index)===url.searchParams.get('tour'))
  if(tour?.ids.includes(entry?.id))booklet=tour
  url.searchParams.delete('tour')
  url.searchParams.delete('fair');history.replaceState(history.state,'',url)
  if(raw==='open')return showList()
  if(raw==='edit')return arrange()
  if(raw==='visitors')return visitors()
  if(/^photo[0-6]?$/.test(raw))return photograph(trails[raw[5]])
  if(!entry)return
  const game=activity(entry.id)
  if(game.zone!==zone)return offer(game.id,entry.tier)
  g=game;shelf=g.zone;tier=entry.tier;start()
 }
 paintButton();change(store.data)
 return {get open(){return modal.open},get active(){return session?.id},get run(){return mode==='world'?session?.controller:null},
  get data(){return store.data},setDirect,offer,showList,invite,pause,exit,arrange,visitors}
}
