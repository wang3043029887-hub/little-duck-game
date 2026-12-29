import * as T from 'three'
import {clay,bloom,softShadow} from './town-clay.js'
import {icon} from './town-icons.js'
import {hillside,stops} from './wild-trails.mjs?v=1'
import {melodyGame,petalGame,lanes,notes} from './wild-festival.mjs'
import {sound} from './sound.js'

const colors=[0xff716a,0x3ebcae,0xffba37],tau=2*Math.PI
const still=matchMedia('(prefers-reduced-motion: reduce)')
const smallButton=(name,content,label)=>'<button type="button" aria-label="'+label+'" title="'+label+'" data-tap="'+name+'">'+content+'</button>'
function sculptedBell(color,i){
  const g=new T.Group(),k=clay()
  const cord=i===1?.3:.39
  k.cylinder(0xa06036,0,cord/2,0,.016,cord)
  k.bead(0xf9ac29,0,.044,0,.09)
  k.lathe(color,[[0,0],[.16,-.033],[.278,-.117],[.349,-.254],[.372,-.42],
    [.407,-.515],[.363,-.556],[.33,-.47],[.29,-.29],[0,-.105]])
  k.ring(0xffcb6c,0,-.509,0,.397,.03,Math.PI/2)
  k.ring(0xffe094,0,-.096,0,.252,.023,Math.PI/2)
  k.bead(0xfab236,0,-.612,0,.086)
  k.cylinder(0xb8592b,0,-.75,0,.014,.244)
  k.ball(0xfff6cd,-.22,-.202,.232,.043,.098,.028,-.52,0,-.56)
  if(i===0)bloom(k.at(0,-.325,.349),0,.127)
  else if(i===1){
    for(const s of [-1,1])k.ball(0xecffce,.052*s,-.309,.357,.046,.109,.021,-s*.63)
  }else k.ball(0xfff2bc,0,-.318,.363,.094,.094,.034)
  const m=k.mesh()
  m.material=m.material.clone()
  m.material.emissive.set(color)
  m.material.emissiveIntensity=0
  g.add(m)
  const tail=clay()
  tail.box(0xffedb3,0,-.24,0,.224,.48,.029,.012)
  tail.box(color,0,-.40,.019,.188,.046,.014,.006)
  tail.bead(color,0,-.205,.015,.065)
  const tag=tail.mesh()
  tag.position.y=-.867
  g.add(tag)
  return {g,m,tag}
}
function bells(){
  const group=new T.Group(),timber=clay()
  timber.bar(0xa45528,[-2.23,3.33,-.48],[2.23,3.33,-.48],.097)
  for(const sign of [-1,1]){
    const x=sign*2.119
    timber.bar(0xb66d3c,[x,-.43,-.48],[x,3.351,-.48],.091)
    timber.cylinder(0xffbe56,x,3.18,-.48,.117,.165)
    timber.bead(0xe48e42,x,3.368,-.48,.142)
    for(let i=0;i<6;i++){
      const p=timber.at(x-sign*i*.095,3.347-.058*i,-.44)
      p.ball(i%2?0x57934a:0x7ba947,0,0,.067,.107,.233,.046,sign*(i%2?.85:-.72))
    }
    bloom(timber.at(x-sign*.137,3.27,-.29),0,.17)
  }
  group.add(timber.mesh())
  const pieces=colors.map((color,i)=>{
    const el=sculptedBell(color,i)
    el.g.position.set(lanes[i]*.926,2.94+(i===1?.09:0),-.479)
    group.add(el.g)
    return el
  })
  const light=new T.PointLight(0xffcd83,0,3)
  group.add(light)
  return {group,update(model,t){
    light.intensity=0
    pieces.forEach(({g,m,tag},i)=>{
      const lit=model.lit===i,glow=lit?model.light/.47:0
      g.rotation.z=still.matches?0:Math.sin(t*2+i)*.041+Math.sin(glow*8.8)*glow*.19
      tag.rotation.set(.13*Math.sin(t*3+i),.36*Math.cos(t+i),.26*Math.sin(t*3+i))
      m.material.emissiveIntensity=glow*.92
      if(lit){light.position.copy(g.position);light.position.z+=.78;light.intensity=glow*2.1}
    })
  }}
}
function flowerBasket(){
  const k=clay()
  k.lathe(0xc77735,[[0,0],[.29,0],[.31,.03],[.366,.225],[.372,.30],[.315,.30],[.264,.065],[0,.065]])
  for(let i=0;i<25;i++)k.at(0,0,0,i*tau/25).ball(0xf2b561,0,.157,.331,.028,.132,.018,0,.27)
  for(let i=0;i<4;i++)k.ring(0xea9c43,0,.029+.081*i,0,.303+.0217*i,.019,Math.PI/2)
  k.ring(0xffc66c,0,.293,0,.357,.038,Math.PI/2)
  k.ball(0xe85956,0,.183,.342,.062,.07,.058)
  for(const s of [-1,1])k.ball(0xf57867,s*.082,.197,.334,.096,.056,.041,s*.252)
  return k.mesh()
}
function blossom(){
  const k=clay()
  for(let i=0;i<5;i++){
    const p=k.at(0,0,0,0,0,tau*i/5)
    for(const s of [-1,1])p.ball(0xff98a5,.036*s,.109,0,.074,.11,.044,-s*.2)
  }
  k.bead(0xffcd52,0,0,.042,.065)
  return k.mesh()
}
function peach(){
  const group=new T.Group(),basket=flowerBasket(),petal=blossom()
  const blooms=Array.from({length:5},(_,i)=>{
    const piece=petal.clone()
    piece.scale.setScalar(.58)
    piece.position.set(Math.sin(i*2.4)*.204,.238+.03*i,Math.cos(i*2.4)*.17)
    piece.rotation.set(-.82,i*.34,.27)
    basket.add(piece)
    return piece
  })
  const spots=lanes.map((x,i)=>{
    const ring=new T.Mesh(new T.RingGeometry(.455,.502,40),
      new T.MeshBasicMaterial({color:0xfffae1,transparent:true,depthWrite:false}))
    ring.rotation.x=-Math.PI/2
    const h=hillside(stops.grove.x+x,stops.grove.z+.35)-hillside(stops.grove.x,stops.grove.z)
    ring.position.set(x,h+.088,.267)
    const shadow=softShadow(1.167,.95,.51)
    shadow.position.set(x,h+.074,.33)
    group.add(ring,shadow)
    return {ring,shadow,h}
  })
  group.add(basket,petal)
  return {group,update(model,t,duckY){
    const dest=spots[model.lane]
    const u=model.t
    const sway=still.matches?0:Math.sin(u*Math.PI)
    petal.visible=!model.landed
    petal.position.set(lanes[model.lane]+Math.sin(8*u)*sway*.32,
      3.46-(3.46-.565-dest.h)*u,.52+.063*Math.cos(t))
    petal.rotation.set(sway*.46,sway*.47*Math.sin(5*u),sway*1.56)
    petal.scale.setScalar(1.17+.17*sway)
    basket.scale.setScalar(.864)
    basket.position.set(model.x,duckY+.114+.085*model.sparkle,.413)
    basket.rotation.set(-.092,model.face*.115,-model.face*.074)
    blooms.forEach((b,i)=>b.visible=model.count>i)
    spots.forEach(({ring,shadow},i)=>{
      const lit=i===model.lane&&!model.landed
      ring.material.color.set(lit?0xffeca4:0xfffce1)
      ring.material.opacity=lit?.97:.33
      ring.scale.setScalar(lit?1+.065*sway:1)
      shadow.visible=i===model.place
    })
  }}
}

export function festival(scene,player,book,prepare,leave){
  const trigger=document.createElement('button'),panel=document.createElement('section')
  trigger.id='festival-play'
  panel.id='festival'
  trigger.hidden=panel.hidden=true
  panel.setAttribute('aria-label','山野小游戏')
  document.body.append(trigger,panel)
  const props={}
  let active='',offered='',game,model,place,floor,elapsed=0,ended=false,finishing=0,previous,lastText=''
  let meter,subtitle,buttons=[],frozen=false,contest=null
  function nearby(blocked){
    const p=player.position
    const near=(target,r)=>Math.hypot(p.x-target.x,p.z-target.z)<r
    const name=blocked||active?'':near(stops.grove,4.4)?'peach':near(stops.peak,5.9)?'bells':''
    if(name===offered)return
    offered=name
    trigger.hidden=!name
    if(name){
      trigger.title=name==='peach'?'接住桃花雨':'和山风合奏'
      trigger.setAttribute('aria-label',trigger.title+' E')
      trigger.innerHTML=icon(name==='peach'?'peach':'chime',true)+(name==='peach'?'接花':'合奏')+'<kbd>E</kbd>'
    }
  }
  function message(text,mark,brief=''){
    if(text===lastText)return
    subtitle.setAttribute('aria-label',text)
    subtitle.innerHTML=icon(mark,true)+brief
    lastText=text
  }
  function round(){
    elapsed=finishing=0
    ended=frozen=false
    lastText=''
    const fruit=active==='peach'
    const start=!contest&&book.data.petals<5?book.data.petals:0
    game=fruit?petalGame(Math.random,still.matches,start,contest?.tier):melodyGame(Math.random,still.matches,contest?.tier)
    panel.innerHTML=smallButton('end',icon('back'),'结束游戏')+
      '<div class="festival-title"><h2 aria-label="'+(fruit?'接住桃花雨':'和山风合奏')+'">'+icon(fruit?'peach':'chime',true)+'</h2>'+
      '<div class="progress-line" role="progressbar"></div></div><div class="festival-tray"><p role="status"></p>'+
      '<div class="festival-keys">'+lanes.map((_,i)=>smallButton(String(i),
        (fruit?icon(['left','pin','right'][i],i===1):icon('chime',true))+' <kbd>'+(i+1)+'</kbd>',
        (fruit?['向左','中间','向右'][i]:notes[i])+' '+(i+1))).join('')+'</div>'+
      (fruit?'':'<div class="festival-help">'+smallButton('repeat',icon('replay'),'再听一次')+smallButton('hint',icon('help'),'给我提示')+'</div>')+'</div>'
    panel.dataset.game=active
    meter=panel.querySelector('.progress-line')
    subtitle=panel.querySelector('p')
    buttons=[...panel.querySelectorAll('.festival-keys button')]
    buttons.forEach((b,i)=>{
      b.style.setProperty('--note','#'+colors[i].toString(16))
      b.style.setProperty('--bell','var(--note)')
    })
    updateInfo()
  }
  function begin(){
    if(!offered||active)return false
    active=offered
    previous={position:player.position.clone(),rotation:player.rotation.clone()}
    prepare()
    // Stand slightly downhill so all three playable chimes clear the tree canopy.
    place=active==='peach'?stops.grove:{x:stops.peak.x+1.56,z:stops.peak.z+1.12}
    floor=hillside(place.x,place.z)
    model=props[active]??=(active==='peach'?peach():bells())
    model.group.position.set(place.x,floor,place.z)
    model.group.visible=true
    if(!model.group.parent)scene.add(model.group)
    player.position.set(place.x,floor,place.z)
    player.rotation.set(0,active==='peach'?-Math.PI/2:Math.PI/2,0)
    nearby(true)
    panel.hidden=false
    document.body.classList.add('festival-mode')
    if(parent!==window)parent.postMessage({type:'heya-studio',active:true},location.origin)
    sound('on')
    round()
    return true
  }
  function challenge(config){
    if(active)return false
    nearby(false)
    if(offered!==(config.id==='petals'?'peach':'bells'))return false
    contest=config
    return begin()
  }
  function finish(){
    if(!active)return
    model.group.visible=false
    player.position.copy(previous.position)
    player.rotation.copy(previous.rotation)
    panel.hidden=true
    panel.replaceChildren()
    document.body.classList.remove('festival-mode')
    if(parent!==window)parent.postMessage({type:'heya-studio',active:false},location.origin)
    active=''
    contest=null
    leave()
  }
  function result(){
    ended=true
    if(contest){contest.complete();return}
    const fruit=active==='peach'
    const prize=fruit?'桃花糖':'风铃糖'
    panel.querySelector('.festival-tray').innerHTML='<p role="status" aria-label="回烘焙屋就能用'+prize+'装饰蛋糕">'+
      icon(fruit?'peach':'chime',true)+icon('right')+icon('cake',true)+'</p>'+
      '<div class="festival-keys">'+smallButton('again',icon('replay'),'再玩一次')+smallButton('end',icon('walk',true),'继续散步')+
      smallButton('book',icon('book',true),'看手帐')+'</div>'
    sound('buy')
  }
  function updateInfo(){
    if(ended)return
    const fruit=active==='peach'
    const mark=fruit?'已接住 '+game.count+' / '+game.full+' 朵':'第 '+(game.round+1)+' 轮　'+game.position+' / '+game.sequence.length+' 音'
    if(meter.getAttribute('aria-label')!==mark){
      const max=fruit?game.full:game.sequence.length,n=fruit?game.count:game.position
      meter.setAttribute('aria-label',mark)
      meter.setAttribute('aria-valuenow',n)
      meter.setAttribute('aria-valuemax',max)
      meter.innerHTML=(fruit?'':'<b>'+(game.round+1)+' / '+game.rounds+'</b>')+
        Array.from({length:max},(_,i)=>'<i class="'+(i<n?'on':'')+'"></i>').join('')
    }
    for(const [i,b] of buttons.entries()){
      b.classList.toggle('aim',fruit?game.place===i:game.lit===i)
      b.classList.toggle('next',!fruit&&game.next===i)
      if(!fruit){
        const text=notes[i]+' '+(i+1)+(game.next===i?' · 下一音':'')
        if(b.getAttribute('aria-label')!==text)b.setAttribute('aria-label',text)
      }
      if(fruit){
        const target=!game.landed&&game.lane===i
        b.classList.toggle('falling',target)
        const label=['向左','中间','向右'][i]+' '+(i+1)+(target?' · 花朵落点':'')
        if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label)
      }
      b.disabled=game.done||(!fruit&&!game.manual)
    }
    if(game.done){message(fruit?'花篮装满啦！':'山风听见啦！','tick');return}
    if(fruit){
      if(game.landed)message(game.sparkle>0?'接住啦！':'下一片来啦',game.sparkle>0?'heart':'peach')
      else message('按 ← → 移动，或点带小花的位置','hand','接花')
    }else{
      if(!game.manual)message('先看风铃亮起的顺序','ear','听')
      else if(game.next!==-1)message('下一音是 '+notes[game.next]+' · '+(game.next+1),'hand',' '+(game.next+1))
      else message('轮到你啦，按刚才的顺序轻点风铃','hand','敲')
    }
  }
  function input(tap){
    if(!active)return
    if(tap==='end')return contest?contest.pause():finish()
    if(tap==='book'){finish();book.toggle(2);return}
    if(tap==='again'){round();return}
    if(ended||game.done)return
    if(tap==='hint'){contest?.help();game.assist();updateInfo();return}
    if(tap==='repeat'){contest?.help();game.listen();updateInfo();return}
    const i=Number(tap)
    if(active==='peach')game.aim(i)
    else {
      const action=game.tap(i)
      if(!action)return
      if(action==='hint')contest?.miss()
      sound(action==='hint'?'off':'chime'+i)
      if(action==='win')book.earn('bells')
    }
    updateInfo()
  }
  function key(e){
    if(!active)return false
    if(e.ctrlKey||e.metaKey||e.altKey)return true
    if(e.repeat){if(e.code!=='Tab')e.preventDefault();return true}
    const key=e.code
    if(key==='Escape'||key==='KeyE')input('end')
    else if(/^(?:Digit|Numpad)[123]$/.test(key))input(Number(key.slice(-1))-1)
    else if(active==='peach'){
      if(key==='KeyA'||key==='ArrowLeft')input(game.place-1)
      if(key==='KeyD'||key==='ArrowRight')input(game.place+1)
    }else if(key==='KeyR')input('repeat')
    return true
  }
  function tick(dt){
    if(frozen||document.hidden)dt=0
    elapsed+=dt
    const fruit=active==='peach'
    if(game.done&&!ended){
      finishing+=dt
      if(finishing>.7)result()
    }
    if(!game.done){
      const event=game.tick(dt)
      if(event==='caught'){
        sound('petal')
        book.earn('peach')
      }else if(event==='miss')contest?.miss()
      else if(typeof event==='number')sound('chime'+event)
      updateInfo()
    }
    if(fruit){
      player.position.x=place.x+game.x
      player.rotation.y=-Math.PI/2+game.face*.591
    }
    return fruit && game.moving
  }
  function pose(camera,focus){
    const fruit=active==='peach'
    model.update(game,still.matches?0:elapsed,player.position.y-floor)
    const d=Math.max(6.01,5.53/camera.aspect)
    const rise=fruit?1.29:1.41
    focus.set(place.x,floor+rise,place.z)
    camera.position.set(place.x,floor+rise+d*.174,place.z+d)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
  }
  trigger.onclick=begin
  panel.onclick=e=>{
    const b=e.target.closest('[data-tap]')
    if(!b||b.disabled)return
    input(b.dataset.tap)
    b.blur()
  }
  addEventListener('blur',()=>frozen=true)
  addEventListener('focus',()=>frozen=false)
  return {begin,challenge,nearby,finish,key,tick,pose,get active(){return !!active},
    pointer(e,camera){
      if(!active||ended||game.done||e.button!==0||!e.isPrimary)return
      // Use the actual projected positions in both portrait and landscape.
      const x=e.clientX/innerWidth*2-1,y=1-e.clientY/innerHeight*2
      let lane=0,closest=Infinity
      for(let i=0;i<3;i++){
        const point=new T.Vector3(place.x+lanes[i]*(active==='peach'?1:.926),floor+(active==='peach'?.3:2.54),place.z).project(camera)
        const d=Math.abs(point.x-x)
        if(closest>d){lane=i;closest=d}
      }
      if(active==='peach'||(y>-.18&&y<.76))input(lane)
    }}
}
