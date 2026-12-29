import {pic} from './art.js'
import {el} from './hud.js'
import {clamp,len} from './patterns.mjs'

export function pairHud(view,panel){
 const box=el('pair-hud'),pal=el('pair-pal'),invite=el('pair-link'),count=el('pair-count')
 const mine=el('pair-local'),other=el('pair-ally')
 let hint='',health='',lastCount='',shared=false
 const rail=document.createElement('div'),canvas=el('stage'),standard=canvas.getAttribute('aria-label')
 rail.id='screen-keys'
 rail.setAttribute('aria-hidden','true')
 const keys=(slot,movement,actions)=>'<div data-slot="'+slot+'"><b>'+slot+'P</b><strong>'+movement+'</strong>'+
  ['hammer','smash','dash','star'].map((name,i)=>'<span>'+pic(name,22)+actions[i]+'</span>').join('')+'</div>'
 rail.innerHTML=keys(1,'WASD',['F','G','空格','H'])+keys(2,'↑↓←→',['J','K','回车','L'])
 box.append(rail)
 function hide(){
  box.hidden=true
  el('combat').classList.remove('together','shared-play')
  canvas.setAttribute('aria-label',standard)
  el('face').removeAttribute('data-slot')
  document.querySelector('[data-cmd=heavy]')?.classList.remove('answer')
 }
 function show({p,mate},same=false){
  shared=same
  el('combat').classList.toggle('shared-play',same)
  canvas.setAttribute('aria-label',same?'同屏双人。1P 用 WASD 和 F、G、空格、H。2P 用方向键和 J、K、回车、L。按 Escape 暂停。':standard)
  hint=health=lastCount=''
  box.hidden=false
  el('combat').classList.add('together')
  el('face').dataset.slot=p.slot+1
  pal.dataset.slot=mate.slot+1
  pal.innerHTML='<b>'+(mate.slot+1)+'P</b>'+pic('heart',16)+'<span></span><i><em></em></i>'
  invite.hidden=count.hidden=true
  for(const [tag,duck] of [[mine,p],[other,mate]]){
   tag.dataset.slot=duck.slot+1
   tag.innerHTML='<span>'+(duck.slot+1)+'P'+(tag===mine&&!same?' · 我':'')+'</span><i></i>'
  }
 }
 function tag(node,duck,win,{x,y}){
  const down=!duck.hp&&!win
  node.style.transform='translate('+Math.round(clamp(x,32,innerWidth-32))+'px,'+
    Math.round(clamp(y,36,innerHeight-21))+'px) translate(-50%,-100%)'
  node.classList.toggle('fallen',down)
  if(down)node.lastChild.style.width=duck.revive*100+'%'
 }
 function tick(s,delay){
  const {p,mate}=s,win=s.phase==='win'||s.phase==='cleared'
  const pos=q=>view.project(q.x,!q.hp&&!win?1.23:1.87,q.z)
  const a=pos(p),b=pos(mate)
  // Keep the two identity markers legible when the partners stand together,
  // especially while one is trying to fill the rescue meter.
  if(Math.abs(a.y-b.y)<29&&Math.abs(a.x-b.x)<61){
   const centre=clamp((a.x+b.x)/2,64,innerWidth-64)
   const shift=a.x<=b.x?-31:31
   a.x=centre+shift;b.x=centre-shift
  }
  tag(mine,p,win,a);tag(other,mate,win,b)
  const healthKey=mate.hp+' '+mate.charge
  if(health!==healthKey){
   health=healthKey
   pal.querySelector('span').textContent=mate.hp+'/'+mate.max
   pal.querySelector('em').style.width=mate.charge+'%'
   pal.setAttribute('aria-label','队友体力 '+mate.hp+'/'+mate.max+'，星能 '+mate.charge+'%')
  }
  const cue=delay?String(Math.ceil(delay)):''
  if(lastCount!==cue){
   count.textContent=lastCount=cue
   count.hidden=!cue
  }
  const answer=s.linkTime>0&&s.linker===mate.slot
  const near=len(p,mate)<=1.94
  const warning=s.phase!=='play'||delay?'':!p.hp?shared&&near?'reviving':'wait':!mate.hp?near?'help':'near':
   s.linkTime?answer?'answer':'sent':''
  if(hint!==warning){
   hint=warning;invite.hidden=!hint
   const touch=matchMedia('(pointer:coarse)').matches
   const msg={wait:'等待救援',help:'救援中',near:'靠近队友救援',answer:touch?'点重锤合击':'按 K 合击',sent:'等队友接锤'}
   if(shared){
    msg.wait='2P 靠近 1P'
    msg.reviving='2P 救援中'
    msg.near='1P 靠近 2P'
    msg.help='1P 救援中'
    msg.answer='1P 按 G 合击'
    msg.sent='2P 按 K 合击'
   }
   invite.innerHTML=hint?pic(answer?'smash':hint==='sent'?'friends':'heart',23)+msg[hint]+'<i></i>':''
   document.querySelector('#actions .heavy').classList.toggle('answer',hint==='answer')
  }
  if(shared){
   for(const [i,duck] of [p,mate].entries()){
    const bar=rail.children[i]
    bar.classList.toggle('answer',hint===(i?'sent':'answer'))
    bar.classList.toggle('down',!duck.hp)
    bar.classList.toggle('lit',duck.charge===100)
   }
  }
  if(hint)invite.lastChild.style.width=(hint==='wait'||hint==='reviving'||hint==='help'||hint==='near'?
    (!p.hp?p:mate).revive:s.linkTime/2)*100+'%'
 }
 function event(e,slot){
  if(e.type==='link')panel.note('双星合击！',1.08,'gold')
  if(e.type==='rescue')panel.note(shared?'救援成功！':e.slot===slot?'重新上阵！':'救援成功！',1.14,'aqua')
  if(!shared&&['hurt','perfect','empty'].includes(e.type)&&e.slot!==slot)return
  panel.event(e)
 }
 return {show,hide,tick,event}
}
