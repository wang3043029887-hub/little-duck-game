import {stages,opponent,eliteCount,difficulties,styles,stageKey,canUse,finishes,stars,drills,restHearts} from './trials.mjs'
import {pic,button,disc,medallions} from './art.js'

export const switches=(items,what,active)=>'<div class="switch">'+items.map(([id,name,key])=>
 button(what+'-'+id,name,(key?pic(key,22):'')+name,'','aria-pressed="'+(active===id)+'"')).join('')+'</div>'
export function select(spot,opts,book,speaker,homeLabel){
 const {stage,level,mode,practice}=opts,relay=mode==='relay',s=stages[relay?0:stage],drill=mode==='drill'
 const best=book.data.medals[stageKey(stage,mode,level)]
 const ranks=difficulties.map(({name},i)=>[i,name])
 const modes=styles.map(([id,name])=>[id,name,({journey:'flags',boss:'trophy',elite:'elite',relay:'relay',drill:'practice'})[id]])
 const training={coach:'芽芽教招',still:'固定木桩',phase:s.boss+' Ⅱ'}
 const marker=drill?'<small>不掉心 · 不计分</small>':medallions(stars(best))+(best?'<small>'+Number(best.tenths*.1).toFixed(1)+'s</small>':'')
 const island=relay?'<div class="badge">'+pic('relay',22)+'三岛连战</div>':
  disc('prev','上一座岛 · ←','prev')+'<div class="badge"><span>0'+(stage+1)+'</span>'+s.name+'</div>'+disc('next','下一座岛 · →','next')
 const name=relay?'换岛 '+pic('heart',19)+' +'+restHearts[level]:drill?training[practice]:opponent(stage,mode).boss
 document.body.style.setProperty('--hue',s.tint)
 document.body.style.setProperty('--soft',s.light)
 spot.innerHTML='<header>'+disc('home',homeLabel,'back')+'<div class="mark">'+pic('hammer',39)+'<h1>星锤试炼</h1></div>'+
 '<div class="extras">'+disc('sound','声音',speaker)+disc('guide','招式表 · ？','help')+'</div></header>'+
 '<div id="island"><div class="selector">'+island+'</div></div>'+
 '<div id="stageinfo"><div class="stage-label"><div class="island-id"><b>'+name+'</b>'+marker+'</div>'+
 (mode==='elite'?button('pair','双人精英挑战',pic('friends',26)+'双人','pair-btn'):'')+'</div>'+
 '<div class="tray">'+switches(modes,'mode',mode)+(drill?switches(drills,'practice',practice):switches(ranks,'level',level))+
 button('paints','更换星锤颜色',pic('hammer',26)+'<i style="--paint:#'+finishes[book.data.paint][1].toString(16)+'"></i>','round swatch')+
 button('start','开始 · Enter',pic('play',24)+'出发','primary')+'</div></div>'
}
export function palette(book){
 return '<div class="paints">'+finishes.map(([name,c],i)=>{
  const ok=canUse(book.data,i)
  const condition=i===5?'精英 '+eliteCount(book.data)+'/3':i===4?'三岛连战':stages[i-1]?.boss
  const desc=ok?name:'通关'+condition+'后解锁'
  return button('paint-'+i,desc,'<i style="--paint:#'+c.toString(16)+'">'+pic(ok?'hammer':'trophy',44)+'</i>'+name+
   (ok?'':'<small>'+condition+'</small>'),'paint','aria-pressed="'+(book.data.paint===i)+'" aria-disabled="'+!ok+'"')
 }).join('')+'</div><p>连战获胜可得极光和三位首领的配色。三岛精英各胜一次可得星珀。</p>'
}
