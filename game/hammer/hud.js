import {stages,opponent,gifts,stars,finishes,lessons} from './trials.mjs'
import {clamp,names} from './patterns.mjs'
import {coachDodgeCue} from './duel.mjs'
import {pic,button,disc,medallions,shelfButton} from './art.js'
export const el=id=>document.getElementById(id)
const glyphs={strong:'smash',pie:'bread',feather:'feather',star:'star',shock:'crack',bell:'heart'}
export const go=(cmd,title,icon='play')=>button(cmd,title,pic(icon,23)+title,'primary')
const hot=(key,label,icon,keycap)=>button(key,label+' · '+keycap,
 '<span class="glyph">'+pic(icon,45)+'</span><small>'+keycap+'</small>','act '+key,'data-attack="'+key+'"')
const meter=(id,value)=>'<div class="meter"><i id="'+id+'" style="width:'+value+'%"></i></div>'
const clock=t=>(Math.round(t*10)/10).toFixed(1)+'s'
const slots=['light','heavy','dash','comet']
const symbols={light:'hammer',heavy:'smash',dash:'dash',comet:'star'}
const caps={light:'J',heavy:'K',dash:'空格',comet:'L'}
function goal(s){
 const lesson=lessons.find(m=>!s.learned.includes(m.id))
 if(!lesson)return '<span class="wave-name">'+pic('star',23)+'全部掌握</span>'
 return '<span class="wave-name coach"><small>'+s.learned.length+' / '+lessons.length+'</small>'+
  lesson.name+'<span>'+lesson.keys.map(k=>'<kbd>'+pic(symbols[k],20)+'<small>'+caps[k]+'</small></kbd>').join('')+'</span></span>'
}
export function hud(view){
 const layer=el('combat'),bars=el('foe'),banner=el('caption'),tags=el('floaters'),chain=el('stack')
 const life=el('life'),energy=el('energy')
 let memo={},tipTimer=0,fade=0,messages=[],actors=new Map(),hint='',hp='',air=''
 function setup(s,speaker){
  memo={};tags.replaceChildren();messages=[];actors.clear();tipTimer=fade=0
  banner.hidden=chain.hidden=true
  document.body.classList.remove('slow','ouch')
  layer.hidden=false
  el('sys').innerHTML=disc('sound','声音',speaker)+disc('pause','暂停 · Esc','pause')
  el('actions').innerHTML=hot('dash','闪避','dash','空格')+hot('light','连击','hammer','J')+hot('heavy','重击','smash','K')+hot('comet','彗星锤','star','L')
  for(const id of slots)memo[id]=el('actions').querySelector('[data-cmd='+id+']')
  energy.innerHTML=meter('spark',0)
  bars.classList.remove('stunned')
  bars.innerHTML=s.wave===2?
   '<div class="boss"><div><strong id="rival">'+opponent(s.stage,s.mode).boss+'</strong><small id="verb"></small><span id="percent"></span></div>'+
   meter('red',100)+meter('armor',0)+'</div>':s.mode==='drill'?'<span class="wave-name">'+pic('practice',23)+'木桩</span>':
   '<div class="wave-name">'+pic('flags',24)+(s.wave+1)+' / 3　'+pic('paw',24)+'<b id="alive"></b></div>'
  if(s.mode==='drill'&&s.practice==='coach')memo.coach=-1
  hp=air=hint=''
  if(s.mode==='drill')note(s.practice==='phase'?'半血练习 · 不掉心':'练习 · 不掉心',1.35)
  else if(s.wave===0)note(matchMedia('(pointer:coarse)').matches?'按住星锤连击':'按住 J 连击',1.6)
 }
 function note(msg,period=.86,tone=''){
  memo.warned=false
  banner.className=tone
  banner.textContent=msg
  tipTimer=period;banner.hidden=false
 }
 function event(e){
  if(e.type==='hurt')fade=.22
  if(e.type==='perfect')note('完美闪避 · 反击！',1.09,'aqua')
  if(e.type==='break')note('失衡 · 追击！',.88,'gold')
  if(e.type==='second')note('第二阶段',.93,'rose')
  if(e.type==='empty')note('命中积攒星能',.74)
  if(e.type==='learn')note(e.complete?'五招全中！':lessons.find(l=>l.id===e.id).name+' ✓',.78,'gold')
  if(e.type==='hit'){
   const span=document.createElement('b')
   span.className='numbers'+(e.big?' heavy':'')
   span.textContent=e.n
   tags.append(span)
   // Two simultaneous heavy hits can each have three digits. Keep one
   // column per player. No DOM measurements in the render loop.
   if(e.slot===0||e.slot===1){
    span.dataset.slot=e.slot+1
    messages.push({el:span,x:e.x,z:e.z,y:e.y,t:0,slot:e.slot})
    return
   }
   // Separate hits in the same flurry so the numbers don't cover each other.
   const group=messages.filter(m=>m.t<.45&&Math.hypot(m.x-e.x,m.z-e.z)<1.6)
   const lane=group.length?(group.at(-1).lane+1)%3:0
   messages.push({el:span,x:e.x,z:e.z,y:e.y,t:0,lane})
  }
 }
 function labels(s,dt){
  for(const [id,tag] of actors)if(!s.foes.some(m=>m.id===id)){
   tag.remove();actors.delete(id)
  }
  for(const f of s.foes){
   let tag=actors.get(f.id)
   if(!tag){
    tag=document.createElement('div');tag.className='health'
    tag.innerHTML='<i></i><b>➤</b>'
    tags.append(tag);actors.set(f.id,tag)
   }
   const {x,y}=view.project(f.x,f.boss?1.52:1.49,f.z)
   const outside=x<16||x>innerWidth-16||y<6||y>innerHeight-16
   tag.hidden=f.boss&&!outside
   if(tag.hidden)continue
   const y0=innerWidth<690?102:80
   tag.style.left=clamp(x,31,innerWidth-31)+'px'
   tag.style.top=clamp(y,y0,innerHeight-28)+'px'
   tag.classList.toggle('off',outside)
   if(outside)tag.lastChild.style.rotate=Math.atan2(y-innerHeight/2,x-innerWidth/2)+'rad'
   else tag.firstChild.style.width=f.hp/f.max*100+'%'
  }
  for(let i=messages.length-1;i>=0;i--){
   const m=messages[i];m.t+=dt
   if(m.t>.628){m.el.remove();messages.splice(i,1);continue}
   const {x,y}=view.project(m.x,m.y,m.z)
   let left=x
   if(m.slot===undefined)left+=[0,-32,32][m.lane]
   else{
    const gap=clamp(Math.min(innerWidth,innerHeight)*.0455,24,39)*1.14
    left=clamp(x,gap*2,innerWidth-gap*2)+(m.slot?gap:-gap)
   }
   m.el.style.transform='translate(-50%, -100%) translate('+Math.round(left)+'px,'+Math.round(y-12-74*m.t)+'px)'
   m.el.style.opacity=Math.min(1,(.628-m.t)*3.45)
  }
 }
 function tick(s,dt){
  const {p}=s
  if(memo.coach!==undefined&&memo.coach!==s.learned.length){
   memo.coach=s.learned.length
   memo.goal=lessons.find(l=>!s.learned.includes(l.id))?.id
   bars.innerHTML=goal(s)
  }
  if(memo.goal==='counter'&&coachDodgeCue(s)){
   if(!memo.warned)note('现在闪！',0,'aqua')
   memo.warned=true
  }else if(memo.warned){
   memo.warned=false
   banner.hidden=true
  }
  const hearts=p.hp+'/'+p.max
  if(hp!==hearts){
   hp=hearts
   life.innerHTML=Array.from({length:p.max},(_,i)=>'<i class="'+(i<p.hp?'':'spent')+'">'+pic('heart',21)+'</i>').join('')
   life.setAttribute('aria-label','体力 '+hearts)
  }
  if(air!==p.charge){
   air=p.charge
   el('spark').style.width=p.charge+'%'
   memo.comet.classList.toggle('charged',p.charge===100)
   memo.comet.setAttribute('aria-disabled',p.charge<100)
   memo.comet.style.setProperty('--load',p.charge+'%')
   energy.setAttribute('aria-label','星能 '+p.charge+'%')
  }
  const boss=s.foes.find(e=>e.boss)
  if(el('red')){
   if(s.mode==='relay'&&memo.island!==s.stage){
    memo.island=s.stage
    el('rival').textContent=(s.stage+1)+'/3 '+stages[s.stage].boss
    if(s.stage>0)note(stages[s.stage].name,1.03)
   }
   el('red').style.width=(boss?boss.hp/boss.max*100:0)+'%'
   el('percent').textContent=(boss?Math.ceil(100*boss.hp/boss.max):0)+'%'
   el('armor').style.width=(boss?boss.stun?boss.stun/(s.picks.includes('shock')?2.82:1.82)*100:boss.guard/boss.limit*100:0)+'%'
   const verb=!boss?'':boss.stun?'失衡':boss.stageTime?'蓄力':boss.wait||boss.slide?names[boss.move]:boss.second?'Ⅱ':'Ⅰ'
   if(hint!==verb){el('verb').textContent=verb;hint=verb}
   bars.classList.toggle('stunned',!!boss?.stun)
  }else if(el('alive'))el('alive').textContent=s.foes.length
  chain.hidden=p.chain<2
  if(p.chain>=2){
   chain.firstChild.textContent=p.chain
   chain.lastChild.style.width=p.combo/1.86*100+'%'
  }
  memo.dash.classList.toggle('cool',p.roll>0)
  memo.dash.style.setProperty('--load',(1-p.roll/(s.picks.includes('feather')?.56:.864))*100+'%')
  memo.light.classList.toggle('counter',p.counter>0)
  memo.heavy.classList.toggle('combo',p.link>0)
  memo.heavy.classList.toggle('finisher',p.link===2)
  document.body.classList.toggle('slow',s.slow>0)
  document.body.classList.toggle('ouch',fade>0)
  fade=Math.max(0,fade-dt)
  if(tipTimer>0){
   tipTimer=Math.max(0,tipTimer-dt)
   if(!tipTimer)banner.hidden=true
  }
  labels(s,dt)
 }
 return {setup,tick,event,note}
}

export function trainingNotes(stage,mode){
 const rival=opponent(stage,mode)
 const line=(icon,name,copy)=>'<li>'+pic(icon,30)+'<div><b>'+name+'</b><p>'+copy+'</p></div></li>'
 return '<ul class="moves">'+
  line('paw','走位','WASD、方向键或拖动左侧摇杆。按下攻击时，小牙会自动朝向附近的敌人。')+
  line('hammer','连击　J','轻点三下或按住 J、左键或星锤。第三下回旋。两次命中相隔太久或掉心会断连。')+
  line('smash','重击　K','右键或 K。命中一下轻击接重击会追击，两下接重击会砸出星落。')+
  line('dash','闪避　空格 / Shift','按空格或轻点 Shift（松开时翻滚）。带方向翻滚，没给方向就后撤。红色预警快打中时闪开，出现慢动作，再按轻击或重击反打。')+
  line('star','彗星锤　L','命中攒满星能，按 L 或点亮起的星星。首领金条满时短暂失衡，受到更多伤害。')+
  line(mode==='elite'?'elite':'trophy',rival.boss,rival.tip)+
  line('elite','精英','每岛一位对手。单人击败三位精英可解锁星珀锤色。可选任意难度。')+
  line('friends','双人精英','选精英后点双人。用同一游戏地址建房或输入房间码，两人准备就开战。两秒内先后重击合击，靠近倒下的队友救援。双人成绩单独保存。')+
  line('practice','自由练习','陪练会提示五个招式，打中就算学会。木桩不会还手，半血练习从首领第二阶段开始。练习不会掉心，暂停可退出。')+
  line('relay','三岛连战','一口气挑战三个首领，体力和星能带到下一岛。换岛时轻松补两颗心、标准补一颗、高手不补。失败后从第一岛重新开始。')+
  line('flags','闯关与星级','闯关先打两波小怪，每波后选强化并回一颗心。首领模式直接开战。胜利得一星，连击达到 8、完美闪避各加一星。记录可分次达成。')+'</ul>'
}
export function choices(s){
 return '<div class="picks">'+s.choices.map((id,i)=>{
  const g=gifts.find(g=>g.id===id)
  return button('pick-'+id,g.name+' · '+g.hint,pic(glyphs[id],52)+'<b>'+g.name+'</b><small>'+g.hint+'</small><kbd>'+(i+1)+'</kbd>','pick')
 }).join('')+'</div><p class="hint">选一个强化，回复一颗心</p>'
}
export function summary(r,saved){
 const stat=(ic,name,value)=>'<div>'+pic(ic,29)+'<b>'+value+'</b><small>'+name+'</small></div>'
 let prize=''
 if(r.won){
  if(!saved)prize='<div class="row">未能存档 '+button('save','重试保存','重试保存')+'</div>'
  else{
   const {next,unlocked,faster}=saved
   prize='<p class="record">'+(unlocked?'新锤色 · '+finishes[saved.color][0]+'　':faster?'新纪录　':'')+'最快 '+clock(next.tenths/10)+(r.mode==='elite'&&saved.eliteWins<3?'　星珀 '+saved.eliteWins+'/3':'')+'</p>'
   if(r.mode==='elite')prize='<div class="shelf-award">'+prize+shelfButton('collect')+'</div>'
  }
 }
 return (r.won?medallions(stars(r)):'<p>'+opponent(r.stage,r.mode).tip+'</p>')+
  '<div class="stat">'+stat('flags','用时',clock(r.seconds))+stat('hammer','连击',r.chain)+stat('dash','完闪',r.perfect)+stat('crack','失衡',r.broken)+'</div>'+prize
}
