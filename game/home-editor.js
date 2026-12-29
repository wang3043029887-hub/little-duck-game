import {icon} from './town-icons.js'
import {giftName} from './town-life.mjs'
import {sound} from './sound.js'
import {arrange,shelfIds,shelfKey,steps} from './home-shelf.mjs'

const path=d=>'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'
const shelf=path('<path fill="#eeac65" d="M3 21h26v5H3zM6 26v3m20-3v3"/><path fill="#ffc94e" d="m16 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>')
const move=path('<path d="M16 3v26M3 16h26M12 7l4-4 4 4m-8 18 4 4 4-4M7 12l-4 4 4 4m18-8 4 4-4 4"/>')
const eye=path('<path d="M2 16q14-20 28 0-14 20-28 0Z"/><circle cx="16" cy="16" r="4" fill="#85c9aa"/>')
const away=path('<path d="M2 16q14-20 28 0-14 20-28 0ZM5 4l22 24"/><circle cx="16" cy="16" r="4"/>')
const glass=path('<circle cx="13" cy="13" r="9" fill="#b7e6db"/><path d="m20 20 8 8m-19-15h8m-4-4v8"/>')
const left=path('<path d="M9 22c-10-3-6-12 7-12 17 0 17 14 0 14m-2-6-5 4 3 6"/><path fill="#f2ae62" d="M12 5h8v12h-8z"/>')
const right=left.replace('<path','<g transform="translate(32) scale(-1 1)"><path').replace('</svg>','</g></svg>')
const smaller=path('<path d="M8 16h16"/>'),bigger=path('<path d="M7 16h18M16 7v18"/>')
const button=(id,label,art)=>'<button type="button" data-action="'+id+'" title="'+label+'" aria-label="'+label+'">'+art+'</button>'
const help='点选或拖动换位 · 放大后左右滑动旋转 · 自动保存。1–5 选物，方向键移动，Q/E 转向，−/+ 缩放，Z 近看，H 帮助'
const islands={lily:'铃兰卫士',tide:'潮汐蜂后',aries:'星环角兽'}
const count=shelfIds.length
export const shelfEntry=n=>button('shelf','收藏室 · 岛屿纪念品 '+n+'/3',shelf+'收藏<small>'+n+'/3</small>')

export function editShelf({ui,display,state,owned,layout,panel,say,clearTip,home,start}){
  const names={...islands,cake:state.cake?giftName(state.cake):'茶杯',flowers:state.flowers?giftName(state.flowers):'雏菊花瓶'}
  const has=id=>!islands[id]||owned.includes(id)
  const field=id=>ui.querySelector('[data-action="'+id+'"]')
  const visible=id=>has(id)&&!layout[id].hidden
  const at=slot=>shelfIds.find(id=>layout[id].slot===slot&&visible(id))
  const history=[]
  let selected=start&&has(start)?start:shelfIds.find(visible)||'cake'
  let moving=false,zoom=false,drag=null
  const thumbs=shelfIds.map(id=>button('pick-'+id,names[id],
    '<canvas aria-hidden="true"></canvas><i>'+(has(id)?away:icon('lock'))+'</i>')).join('')
  const tools=button('move','换位置 · 再点一个位置',move)+button('ccw','向左转 15° · Q',left)+
    button('cw','向右转 15° · E',right)+button('smaller','缩小 · −',smaller)+button('larger','放大 · +',bigger)+
    button('hide','收起',away)+button('done','摆好了 · 返回小窝',icon('tick'))
  const title=button('undo','撤销上次摆放 · Ctrl Z',icon('undo'))+button('zoom','近看 · Z',glass)
  panel('收藏室',help,thumbs,tools,'<span class="shelf-readout" role="status"></span>',title)
  field('exit').title='返回小窝'
  field('exit').setAttribute('aria-label','返回小窝')
  display.thumbnails(ui).catch(()=>say('缩略图暂时无法显示，仍可点选摆件'))
  function sync(){
    const p=layout[selected]
    if(field('move').getAttribute('aria-pressed')!==null&&!moving)clearTip()
    if(p.hidden)zoom=false
    for(const id of shelfIds){
      const tile=field('pick-'+id)
      tile.dataset.locked=!has(id)
      tile.dataset.stowed=has(id)&&layout[id].hidden
      tile.setAttribute('aria-pressed',id===selected)
      const label=names[id]+(!has(id)?' · 击败对应精英解锁':layout[id].hidden?' · 已收起，点按摆回':'')
      tile.title=label
      tile.setAttribute('aria-label',label)
    }
    const name=p.hidden?'摆回':'收起'
    const stash=field('hide')
    stash.innerHTML=p.hidden?eye:away
    stash.title=name
    stash.setAttribute('aria-label',name)
    field('smaller').disabled=p.size<=75
    field('larger').disabled=p.size>=110
    field('undo').disabled=!history.length
    field('zoom').setAttribute('aria-pressed',zoom)
    field('move').setAttribute('aria-pressed',moving)
    const status=ui.querySelector('.shelf-readout')
    status.textContent=names[selected]+' · '+(p.hidden?'已收起':(p.slot<3?'架上 '+(p.slot+1):'桌上 '+(p.slot-2))+' · '+p.turn*15+'° · '+p.size+'%')
    display.update(layout,selected,zoom)
  }
  function save(next,undo=false){
    moving=false
    if(JSON.stringify(next)===JSON.stringify(layout)){sync();return}
    try{
      const raw=JSON.stringify(next)
      localStorage.setItem(shelfKey,raw)
      if(localStorage.getItem(shelfKey)!==raw)throw Error('未保存')
    }catch{
      sync()
      say('保存失败，已保留原摆放')
      return
    }
    if(undo)history.pop()
    else{
      history.push(layout)
      if(history.length>36)history.shift()
    }
    layout=next
    sync()
    sound('on')
  }
  function change(action,value){save(arrange(layout,selected,action,value))}
  function choose(id){
    if(moving){change('move',layout[id].slot);return}
    if(!has(id)){say('在星锤挑战击败'+names[id]+'即可收藏');return}
    selected=id
    if(layout[id].hidden)change('hide')
    else sync()
  }
  function click(action,id){
    if(action==='done'||action==='exit'){home();return}
    if(action==='pick'){choose(id);return}
    if(action==='undo'&&history.length)save(history.at(-1),true)
    if(action==='zoom'){
      moving=false
      zoom=!zoom
      if(layout[selected].hidden)change('hide')
      else sync()
    }
    if(action==='move'){
      zoom=false
      moving=!moving
      sync()
      if(moving)say('点选位置 · 有摆件就互换')
    }
    if(action==='hide')change('hide')
    if(action==='ccw'||action==='cw')change('turn',action==='cw'?1:-1)
    if(action==='larger'||action==='smaller')change('size',action==='larger'?5:-5)
  }
  function key(e){
    if(e.ctrlKey||e.metaKey){
      if(e.code==='KeyZ'){e.preventDefault();click('undo')}
      return
    }
    const keys={KeyZ:'zoom',KeyQ:'ccw',KeyE:'cw',KeyH:'help',Minus:'smaller',Equal:'larger',
      NumpadAdd:'larger',NumpadSubtract:'smaller',Backspace:'undo',Delete:'hide',KeyM:'move'}
    if(e.code==='Escape'){
      if(moving||zoom){moving=zoom=false;sync()}else home()
    }else if(/^Digit[1-5]$/.test(e.code))choose(shelfIds[Number(e.code[5])-1])
    else if(keys[e.code])field(keys[e.code]).click()
    else if(e.code.startsWith('Arrow')){
      const slot=layout[selected].slot
      const targets={ArrowLeft:(slot+count-1)%count,ArrowRight:(slot+1)%count,
        ArrowUp:slot>=3?slot-2:slot,ArrowDown:slot<3?Math.max(3,slot+2):slot}
      zoom=false
      change('move',targets[e.code])
    }else if(e.code==='Enter'&&!e.target.closest('button'))home()
    else if(e.code==='Space'&&!e.target.closest('button'))click('hide')
    else return
    e.preventDefault()
  }
  function down(e){
    if(drag)return
    const slot=display.slotAt(e)
    if(slot===null)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,slot,from:at(slot),moved:false}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function movePointer(e){
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x
    if(!drag.moved&&Math.hypot(dx,e.clientY-drag.y)<6)return
    drag.moved=true
    if(zoom){
      drag.angle=dx*2*Math.PI/Math.min(560,innerWidth)
      display.drag(null,drag.angle)
    }else if(moving||drag.from){
      if(!moving&&selected!==drag.from){selected=drag.from;sync()}
      display.drag(display.slotAt(e))
    }
  }
  function up(e){
    if(!drag||drag.id!==e.pointerId)return
    const {slot,from,moved,angle}=drag
    const target=display.slotAt(e)
    drag=null
    display.drag(null)
    if(zoom){
      if(moved)change('turn',Math.round(angle*steps/(2*Math.PI)))
      else click('zoom')
    }else if(target!==null&&(moving||moved&&from||!from&&!moved))change('move',target)
    else if(!moved&&target===slot&&from)choose(from)
  }
  function cancel(e){
    if(drag&&(!e||e.pointerId===drag.id)){
      drag=null
      display.drag(null)
    }
  }
  sync()
  return {click,key,down,move:movePointer,up,cancel,get current(){return selected}}
}
