import {decorator} from './cake-workbench.js'
import {freshCake,completeCake} from './cake-design.mjs'
import {draftKey,readDraft} from './town-drafts.mjs'
import {createTable} from './town-table.js'
import {icon,portrait} from './town-icons.js'
import {places,flavors,blooms,ribbons,ribbonColors,neighbors,messages,
  lifeKey,readLife,finishGift,deliver,cycleGift,giftName,maxBlooms,wishes,favorite,memoryLine} from './town-life.mjs'
import {sound} from './sound.js'
import {unlocked,matChoices} from './outing.mjs'
import {ownedSouvenirs,pairKey} from './souvenirs.mjs'
import {trialKey} from './hammer/trials.mjs'
import {readShelf,shelfKey,shelfIds} from './home-shelf.mjs'
import {editShelf,shelfEntry} from './home-editor.js'

const flavorIcons=['honey','berry','cocoa']
const flowerIcons=['daisy','tulip','violet']
const tau=Math.PI*2
const limitedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const img=name=>icon(name,true)
const artwork={
  exit:['back'],help:['help'],undo:['undo'],stir:['bowl','搅拌'],oven:['oven','烘烤'],sprinkle:['dropper','点缀'],
  finish:['tick','完成'],tie:['bow','丝带'],flowers:['tulip'],again:['replay'],
  'go-home':['home'],'go-post':['letter','送礼'],'go-bakery':['cake'],'go-florist':['tulip'],
  cloth:['mat'],'next-cake':['cake','换'],'next-flowers':['tulip','换'],archive:['book'],
  message:['replay'],send:['send','寄出'],prev:['left'],next:['right'],back:['back']
}
function button(action,label,style='',disabled=false,extra=''){
  const [image,word='']=artwork[action]
  return '<button data-action="'+action+'" class="'+style+'" aria-label="'+label+'" title="'+label+'"'+(disabled?' disabled':'')+'>'+
    img(image)+word+extra+'</button>'
}
function pick(action,label,art,chosen,style=''){
  return '<button class="ingredient" data-action="'+action+'" style="'+style+'" aria-label="'+label+'" title="'+label+'"'+
    (chosen===null?'':' aria-pressed="'+chosen+'"')+'>'+art+'</button>'
}
const main=(action,label,disabled=false)=>button(action,label,'room-cta',disabled)
const undo=off=>button('undo','撤回','secondary',off)
const go=(place,label)=>button('go-'+place,label,'trip')
function steps(room,stage){
  const group=room==='bakery'?[['mix','bowl','搅拌'],['bake','oven','烘烤'],['cake','cake','装饰']]:
    room==='florist'?[['flowers','tulip','选花'],['tie','bow','丝带']]:[]
  const pos=group.findIndex(([id])=>id===stage)
  if(pos<0)return img(stage==='ready'?'tick':stage==='letter'?'letter':room)
  return group.map(([,image,label],i)=>'<i title="'+label+'" class="'+(i===pos?'current':i<pos?'done':'')+'">'+img(image)+'</i>').join(icon('right'))
}
const field=selector=>document.querySelector('#workroom '+selector)
const newCake=freshCake
const newFlowers=()=>({type:'flowers',stems:[],ribbon:0})

export function createWorkrooms(renderer,canvas,player,motion,onLeave,book){
  const ui=document.querySelector('#workroom')
  const table=createTable(renderer,canvas,player,motion)
  let state=readLife(null),room='',step='',tip='',tipUntil=0,explain=false
  try{state=readLife(localStorage.getItem(lifeKey))}catch{}
  let cake=newCake(),flowers=newFlowers(),kind=0,mix=0,angle=0,baked=0
  let recipient=0,msg=0,giftType='cake',page=0,drag=null,failed=false
  let request=null
  let editor=null,display=null,homeItems=[]
  const like='<span class="favorite">'+img('heart')+'</span>'
  const clue=(key,i)=>request!=null&&wishes[request]?.[key]===i?like:''
  let cakeStage='mix',flowerStage='flowers',bench=null,cakeTools
  function persist(){
    if(!['bakery','florist'].includes(room))return
    try{
      if(step==='ready'||room==='florist'&&!flowers.stems.length||room==='bakery'&&step==='mix'&&!mix&&!cake.flavor)
        localStorage.removeItem(draftKey(room))
      else localStorage.setItem(draftKey(room),JSON.stringify(room==='bakery'?
        {work:bench?.stable()??cake,step,mix,kind,tools:cakeTools}:{work:flowers,step}))
    }catch{failed=true}
  }
  function restore(){
    if(!['bakery','florist'].includes(room))return
    try{
      const draft=readDraft(room,localStorage.getItem(draftKey(room)),book.data)
      if(room==='bakery'){
        cake=draft?completeCake(draft.work):newCake()
        cakeStage=draft?.step??'mix'
        mix=draft?.mix??0
        kind=draft?.kind??0
        cakeTools=draft?.tools
        angle=mix*tau*2
      }else{
        flowers=draft?.work??newFlowers()
        flowerStage=draft?.step??'flowers'
      }
    }catch{failed=true}
  }
  addEventListener('pagehide',persist)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()})
  function save(change){
    // Only publish a gift, letter or change of display after its complete
    // next state has been written. A failed write leaves the editor intact.
    const next=structuredClone(state)
    if(!change(next))return false
    try{
      localStorage.setItem(lifeKey,JSON.stringify(next))
      state=next;failed=false
      return true
    }catch{
      failed=true
      say('没有存下，请检查浏览器空间后重试')
      return false
    }
  }
  function say(text){
    const hint=field('.room-sub')
    if(!hint)return
    hint.hidden=false
    hint.textContent=text
    tipUntil=performance.now()+2050
  }
  function clearTip(){
    field('.room-sub').textContent=tip
    field('.room-sub').hidden=!explain
    tipUntil=0
  }
  function panel(title,description,tools='',actions='',card='',tabs=''){
    const focus=ui.contains(document.activeElement)?document.activeElement.dataset.action:null
    tip=description
    tipUntil=0
    const name=places.find(p=>p.id===room).name
    ui.dataset.step=step
    ui.setAttribute('aria-label',name+' · '+title)
    ui.innerHTML=button('exit','回到小镇','room-exit')+button('help','操作提示','room-help')+
      '<header class="room-title" aria-label="'+title+'" title="'+name+' · '+title+'">'+(tabs||steps(room,step))+'</header>'+
      card+'<div class="work-menu"><div class="room-sub" role="status"'+(explain?'':' hidden')+'>'+description+'</div>'+
      (tools?'<div class="ingredients">'+tools+'</div>':'')+
      (actions?'<div class="work-actions">'+actions+'</div>':'')+'</div>'
    field('.room-help').setAttribute('aria-pressed',explain)
    if(focus)field('button[data-action="'+focus+'"]')?.focus({preventScroll:true})
    if(failed)say('浏览器无法保存，本次作品仅保留到关闭页面')
  }
  function enter(id){
    room=id
    explain=false
    restore()
    if(parent!==window)parent.postMessage({type:'heya-studio',active:true},location.origin)
    document.body.classList.add('crafting')
    ui.dataset.room=room
    ui.hidden=false
    table.enter(room)
    if(room==='bakery')bakery(cakeStage)
    if(room==='florist')florist(flowerStage)
    if(room==='post')post()
    if(room==='home'){
      const url=new URL(location.href)
      const prize=url.searchParams.get('keepsake')
      if(prize){
        url.searchParams.delete('keepsake')
        history.replaceState(history.state,'',url)
      }
      if(prize&&ownedSouvenirs().includes(prize))home(true,prize)
      else home()
    }
  }
  function leave(id){
    editor=display=null
    bench?.abort()
    bench=null
    drag=null
    if(parent!==window)parent.postMessage({type:'heya-studio',active:false},location.origin)
    persist()
    room=''
    ui.hidden=true
    ui.replaceChildren()
    table.leave()
    document.body.classList.remove('crafting')
    onLeave(id)
  }
  function bakery(stage){
    bench=null
    step=cakeStage=stage
    table.show(step,cake)
    if(step==='mix'){
      const choices=flavors.map((f,i)=>pick('flavor-'+i,f.name+(clue('flavor',i)?' · '+neighbors[request].name+'喜欢':''),img(flavorIcons[i])+clue('flavor',i),i===cake.flavor))
      panel('拌一碗甜甜的面糊','选口味，在碗里画圈或轻点搅拌',choices.join(''),
        '<div class="mix-track" role="progressbar" aria-label="搅拌进度" aria-valuemin="0" aria-valuemax="100"><i></i></div>'+
        main('stir','搅一搅'))
      progress(0)
    }else if(step==='bake'){
      baked=0
      panel('小蛋糕正在长高','闻到香味了吗？')
    }else{
      bench=decorator({ui,table,cake,book,panel,say,firstKind:kind,firstTools:cakeTools,persist(selected,tools){
        kind=selected
        cakeTools=tools
        persist()
      }})
    }
  }
  function progress(amount){
    const prev=mix
    mix=Math.min(1,mix+amount)
    const percent=Math.round(mix*100)
    const track=field('.mix-track')
    track.setAttribute('aria-valuenow',percent)
    track.firstElementChild.style.width=percent+'%'
    if(mix===1){
      tip='面糊拌好啦，可以放进烤箱了'
      field('.room-sub').textContent=tip
      const start=field('[data-action="stir"]')
      if(start){
        const focus=document.activeElement===start
        start.outerHTML=main('oven','送进烤箱')
        if(focus)field('[data-action="oven"]').focus({preventScroll:true})
      }
      if(prev<1){sound('coin');table.react()}
    }else if(Math.floor(mix*4)>Math.floor(prev*4))sound('off')
  }
  function florist(stage){
    step=flowerStage=stage
    table.show(step,flowers)
    if(step==='flowers'){
      const choices=blooms.map((t,i)=>pick('stem-'+i,t+(clue('stem',i)?' · '+neighbors[request].name+'喜欢':''),img(flowerIcons[i])+clue('stem',i),null))
      const n=flowers.stems.length
      panel('挑几枝喜欢的花',n===0?'轻点花朵，把第一枝插进花瓶':
        n===maxBlooms?'花瓶满啦，挑一条丝带吧':'瓶里有 '+n+' 枝花，还能再放 '+(maxBlooms-n)+' 枝',choices.join(''),
        undo(!n)+'<span class="stem-count">'+n+' / '+maxBlooms+'</span>'+main('tie','选丝带',!n))
      if(n===maxBlooms)for(const b of ui.querySelectorAll('.ingredient'))b.disabled=true
    }else{
      const choices=ribbons.map((t,i)=>i===3&&!unlocked(book.data,'pond')?'':pick('ribbon-'+i,t,img('bow'),flowers.ribbon===i,
        '--ribbon:#'+ribbonColors[i].toString(16).padStart(6,'0')))
      panel('系上蝴蝶结','挑一条和花朵相配的丝带',choices.join(''),
        button('flowers','再挑几枝','secondary')+main('finish','扎好花束'))
    }
  }
  function finish(){
    bench?.abort()
    if(room==='bakery')cake.rotation=table.yaw
    const made=room==='bakery'?cake:flowers
    if(!save(next=>finishGift(next,made))){persist();return}
    bench=null
    book.earn(made.type)
    step='ready'
    persist()
    giftType=made.type
    const edible=made.type==='cake'
    table.show(edible?'display':'tie',made)
    table.react()
    sound('buy')
    panel(giftName(made)+(edible?'出炉啦':'扎好啦'),'已经摆在家里了，也可以寄给小镇邻居','',
      button('again',edible?'再做一个':'再扎一束','secondary')+go('home','回家看看')+main('go-post','去邮局送礼'))
    if(edible){
      cake=newCake()
      cakeTools=undefined
      mix=angle=kind=0
      cakeStage='mix'
    }else{
      flowers=newFlowers()
      flowerStage='flowers'
    }
  }
  function home(editing=false,start){
    const back=!!editor&&!editing
    editor=display=drag=null
    step=editing?'shelf':'home'
    const owned=ownedSouvenirs()
    let raw=null
    try{raw=localStorage.getItem(shelfKey)}catch{}
    const layout=readShelf(raw)
    // Keep the original close tabletop framing for homes without a collection.
    if(editing||owned.length||raw){
      display=table.show('shelf',{state,owned,layout,editing})
      homeItems=shelfIds.filter(id=>!layout[id].hidden&&(id==='cake'||id==='flowers'||owned.includes(id)))
        .map(id=>({id,slot:layout[id].slot}))
    }else table.show('home',state)
    if(editing){
      editor=editShelf({ui,display,state,owned,layout,panel,say,clearTip,home,start})
      return
    }
    const choices=shelfEntry(owned.length)+button('cloth','换桌垫','trip')+
      (state.extras.some(g=>g.type==='cake')?button('next-cake','换蛋糕','secondary'):'')+
      (state.extras.some(g=>g.type==='flowers')?button('next-flowers','换花束','secondary'):'')+
      (state.letters.length?button('archive','回信 · '+state.letters.length,'trip',false,'<small>'+state.letters.length+'</small>'):'')
    const gifts=[state.cake,state.flowers].filter(Boolean)
    const note=(gifts.length?'家里有你的'+gifts.map(giftName).join('和'):'做一份蛋糕，或带束花回来吧')+' · 点收藏摆放'
    panel('欢迎回家',note,choices,go('bakery','做蛋糕')+go('florist','扎花束')+
      (gifts.length?main('go-post','去送礼'):''))
    if(back)field('[data-action="shelf"]').focus({preventScroll:true})
  }
  function post(){
    step='post'
    const available=['cake','flowers'].filter(t=>state[t])
    const archive=state.letters.length?button('archive','翻看回信','trip'):''
    if(!available.length){
      table.show('letter',null)
      panel('有一份心意想寄出','先准备一份礼物，再来找小邮差吧','',
        go('bakery','做蛋糕')+go('florist','扎花束')+archive,
        '<div class="mail-card empty-mail" aria-label="做一份蛋糕或花束，寄给邻居，收一封回信">'+img('cake')+img('tulip')+icon('right')+img('letter')+'</div>')
      return
    }
    if(!available.includes(giftType))giftType=available[0]
    const gift=state[giftType]
    table.show('letter',gift)
    const options=available.map(t=>pick('gift-'+t,giftName(state[t]),img(t==='cake'?'cake':'tulip'),giftType===t)).join('')
    const who=neighbors.map((n,i)=>pick('who-'+i,n.name+(favorite(i,gift)?' · 喜欢这份礼物':''),portrait(i)+(favorite(i,gift)?like:''),i===recipient)).join('')
    const next=state.extras.some(g=>g.type===giftType)?button('next-'+giftType,'换一份','secondary'):''
    const letter='<div class="mail-card"><div class="address"><span>寄给 '+neighbors[recipient].name+'</span>'+
      portrait(recipient)+'</div><p>'+messages[msg]+'</p>'+button('message','换一句祝福','new-note')+
      '<small>随信附上　'+giftName(gift)+'</small></div>'
    panel('今天寄给谁呢','选一份礼物和一位邻居',options+'<i></i>'+who,
      next+archive+main('send','寄出礼物'),letter)
  }
  function reply(index,arrived=false){
    if(!state.letters.length)return
    step='letter'
    page=(index+state.letters.length)%state.letters.length
    const {to,gift,msg:sent}=state.letters[page]
    const friend=neighbors[to]
    table.show('letter',gift)
    const card='<div class="mail-card reply"><div class="address"><span>亲爱的小牙</span>'+portrait(to)+
      '</div><p>'+memoryLine({to,gift})+'<br>'+friend[gift.type].replace('\n','<br>')+'</p><strong>'+friend.name+'　·　'+friend.place+'</strong></div>'
    const arrows=state.letters.length>1?
      button('prev','上一封','secondary')+'<span>'+(page+1)+' / '+state.letters.length+'</span>'+button('next','下一封','secondary'):''
    const back=button('back',room==='home'?'放回信匣':'回到柜台','secondary')
    panel(arrived?'收到一封回信':'小鸭的信匣','你寄出了'+giftName(gift)+'　「'+messages[sent]+'」',arrows,
      back+(room==='post'?main('go-home','回家看看'):''),card)
  }
  function leaveOrBack(){
    if(step==='letter'){if(room==='home')home();else post()}
    else leave()
  }
  // Chrome may suppress the synthetic click immediately after a touch drag.
  // Complete a single-finger tap on the original button exactly once instead.
  let tap=null
  ui.addEventListener('touchstart',e=>{
    const b=e.target.closest('button')
    tap=editor&&b&&!b.disabled&&e.touches.length===1?{b,t:e.touches[0]}:null
  },{passive:true})
  ui.addEventListener('touchcancel',()=>{tap=null})
  ui.addEventListener('touchend',e=>{
    const end=e.changedTouches[0],start=tap
    tap=null
    if(!editor||!start||e.touches.length||!e.cancelable||end.identifier!==start.t.identifier)return
    e.preventDefault()
    const {clientX:x,clientY:y}=end
    if(Math.hypot(x-start.t.clientX,y-start.t.clientY)<12&&
       start.b.contains(document.elementFromPoint(x,y)))start.b.click()
  },{passive:false})
  ui.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||b.disabled)return
    const [action,value]=b.dataset.action.split('-'),i=Number(value)
    if(action==='help'){
      explain=!explain
      b.setAttribute('aria-pressed',explain)
      clearTip()
      return
    }
    if(step==='cake'&&bench.click(b))return
    if(editor)return editor.click(action,value)
    if(action==='shelf')return home(true)
    if(action==='exit')return leave()
    if(action==='go')return leave(value)
    if(action==='finish')return finish()
    if(action==='send'){
      if(!state[giftType])return post()
      if(!save(next=>deliver(next,giftType,recipient,msg)))return
      request=null
      book.earn('mail')
      sound('buy')
      reply(0,true)
      return
    }
    if(action==='stir'||action==='oven'){
      if(mix===1){sound('door');bakery('bake')}
      else progress(.25)
      return
    }
    if(action==='undo'){
      if(step==='flowers'){
        flowers.stems.pop()
        florist('flowers')
      }
      sound('off')
      return
    }
    sound('on')
    if(action==='flavor'){cake.flavor=i;bakery('mix')}
    if(action==='again'){if(room==='bakery')bakery('mix');else florist('flowers')}
    if(action==='stem' && flowers.stems.length<maxBlooms){flowers.stems.push(i);florist('flowers')}
    if(action==='tie' && flowers.stems.length)florist('tie')
    if(action==='ribbon'){flowers.ribbon=i;florist('tie')}
    if(action==='flowers')florist('flowers')
    if(action==='cloth'){
      if(!save(next=>{next.mat=(state.mat+1)%matChoices(book.data);return true}))return
      home()
      if(state.mat===3)say('蜂蜜格桌垫 · 来自小镇的礼物')
    }
    if(action==='gift'){giftType=value;post()}
    if(action==='who'){recipient=i;post()}
    if(action==='message'){msg=(msg+1)%messages.length;post()}
    if(action==='archive')reply(0)
    if(action==='next' && value){
      if(!save(next=>cycleGift(next,value)))return
      if(room==='home')home()
      else post()
    }
    if(action==='prev')reply(page-1)
    if(action==='next' && !value)reply(page+1)
    if(action==='back')leaveOrBack()
  }
  function key(e){
    if(editor)return editor.key(e)
    if(e.code==='Escape'){e.preventDefault();leaveOrBack();return}
    if(step==='cake')bench.key(e)
    if(e.metaKey||e.ctrlKey||e.altKey)return
    const digit=/^Digit([1-8])$/.exec(e.code)
    if(digit)ui.querySelectorAll('.ingredient')[Number(digit[1])-1]?.click()
    if(e.code==='KeyH')field('.room-help')?.click()
    if(e.code==='Backspace'){e.preventDefault();field('[data-action="undo"]')?.click()}
    if(e.code==='Space' && !e.target.closest('button')){
      e.preventDefault()
      if(step==='mix')field('.room-cta')?.click()
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!room || !e.isPrimary || e.button!==0 || drag)return
    if(editor)return editor.down(e)
    if(step==='cake'){
      canvas.setPointerCapture(e.pointerId)
      bench.down(e)
      return
    }
    const p=table.point(e)
    if(step==='mix' && (!p || Math.hypot(p.x,p.z)>1.54))return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,p,moved:false}
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    if(editor)return editor.move(e)
    if(room&&step==='cake'){bench.move(e);return}
    if(!drag || drag.id!==e.pointerId)return
    const dx=e.clientX-drag.lastX
    drag.lastX=e.clientX
    drag.moved ||= Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6
    if(!drag.moved)return
    if(step==='mix'){
      const p=table.point(e)
      if(p && drag.p && Math.hypot(p.x,p.z)<1.75){
        progress(Math.min(.09,Math.hypot(p.x-drag.p.x,p.z-drag.p.z)/7.5))
      }
      drag.p=p
    }else if(['ready','tie'].includes(step))table.spin(dx*6/Math.min(innerWidth,innerHeight))
  })
  canvas.addEventListener('pointerup',e=>{
    if(editor)return editor.up(e)
    if(room&&step==='cake'){bench.up(e);return}
    if(!drag || drag.id!==e.pointerId)return
    if(!drag.moved){
      if(step==='mix')progress(.25)
      if(step==='home'){
        const slot=display?.slotAt(e)
        const item=display&&homeItems.find(item=>item.slot===slot)
        if(item)home(true,item.id)
        else table.react()
      }
    }
    drag=null
  })
  canvas.addEventListener('pointerleave',()=>bench?.leave())
  const release=e=>{if(e.pointerId===drag?.id)drag=null;bench?.abort(e);editor?.cancel(e)}
  canvas.addEventListener('pointercancel',release)
  canvas.addEventListener('lostpointercapture',release)
  addEventListener('blur',()=>{drag=null;bench?.abort();editor?.cancel()})
  addEventListener('storage',e=>{
    if(e.key===lifeKey||e.key===null){
      state=readLife(e.newValue)
      if(room==='post')post()
    }else if(![shelfKey,trialKey,pairKey].includes(e.key))return
    if(room==='home'&&(step!=='letter'||e.key===lifeKey||e.key===null))home(!!editor,editor?.current)
  })
  function render(dt){
    if(tipUntil && performance.now()>=tipUntil)clearTip()
    if(step==='mix'){
      const goal=mix*tau*2
      angle=limitedMotion.matches?goal:Math.min(goal,angle+dt*10)
      table.stir(angle)
    }else if(step==='bake'){
      baked+=dt
      if(baked>=(limitedMotion.matches?.33:1.91)){
        sound('coin')
        bakery('cake')
      }
    }
    table.render(dt)
  }
  return {enter,render,key,leave,get open(){return !!room},get life(){return state},
    prepareGift(i,type){
      if(!neighbors[i])return
      request=recipient=i
      if(type)giftType=type
    }}
}
