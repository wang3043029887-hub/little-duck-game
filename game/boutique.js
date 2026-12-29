import {icon} from './town-icons.js'
import {save,persist,grassPicked} from './world.js'
import {sound} from './sound.js'
import {article,isWorn,rails,purchase,toggleWear} from './wardrobe.mjs'
import {createShowcase,caseLayout,columns,pitch,shelfHeight} from './boutique-case.js'
import {createLooks} from './looks.js'

const coin='<i class="shop-coin" aria-hidden="true"></i>'
const featured=['bow','kitten','poppy','tabby','daisy','specs']
const priority=item=>featured.includes(item.id)?featured.indexOf(item.id):featured.length
const labels={store:'试戴',closet:'衣橱'}
const bays=Object.keys(labels)
const bay=id=>'<div class="bay" role="group" aria-label="'+labels[id]+'">'+
  '<header><button class="page prev" aria-label="'+labels[id]+'上一页">'+icon('left')+'</button>'+
  '<span>'+icon(id==='store'?'bag':'boutique',id==='store')+labels[id]+'<small></small></span>'+
  '<button class="page next" aria-label="'+labels[id]+'下一页">'+icon('right')+'</button></header>'+
  '<div class="rail" id="'+id+'" role="group" aria-label="'+labels[id]+'配饰"></div></div>'

// The scene owns all furniture, lighting and merchandise. Only the transparent
// hit regions and type on the brass nameplates belong to the accessibility UI.
export function boutique(root,outfit,book,motion,meadowURL,room){
  root.innerHTML=bay('store')+'<div class="trial" hidden>'+
    '<button id="try" aria-label="取消试戴" title="取消试戴">'+icon('close')+'</button>'+
    '<button id="buy"></button></div>'+bay('closet')+
    '<span class="boutique-status" role="status" aria-live="polite"></span>'
  const trial=root.querySelector('.trial'),buy=root.querySelector('#buy')
  const racks=Object.fromEntries(bays.map(id=>[id,root.querySelector('#'+id)]))
  const pages={store:0,closet:0},cabinets=new Map()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const looks=createLooks(root,book,()=>{
    preview=null;render()
    motion.react(true)
    say('已换上搭配')
  })
  let active='store',preview=null,hover=null,box,cabinet,items,visible
  const say=msg=>{root.querySelector('.boutique-status').textContent=msg}
  const unsaved=()=>book.note('没有存下，金币和衣橱未变。请检查浏览器空间')
  const capacity=id=>columns*(id==='store'?Math.max(1,box.rows):box.closetRows)
  const total=id=>Math.ceil(items[id].length/capacity(id))
  const price=item=>coin+item.price
  const focus=id=>root.querySelector('[data-item="'+id+'"]')?.focus({preventScroll:true})
  function meshes(){
    const selected=visible.closet.filter(id=>isWorn(article(id),save,book.data))
    if(preview)selected.push(preview)
    cabinet.setItems(visible,selected,hover,!reduced.matches)
  }
  function sync(){
    outfit.apply(book.data,preview)
    meshes()
    for(const id of bays){
      const own=id==='closet'
      for(const b of racks[id].querySelectorAll('[data-item]')){
        const item=article(b.dataset.item)
        const selected=own?isWorn(item,save,book.data):preview===item.id
        const action=own?(selected?'摘下':'戴上'):selected?'取消试戴':'试戴'
        b.setAttribute('aria-pressed',selected)
        b.title=action+item.name+(item.id==='star'?' · 散步手帐九枚印章':'')
        b.setAttribute('aria-label',b.title+(own?'，已拥有':'，'+item.price+'金币'))
      }
    }
    const item=article(preview)
    trial.hidden=!item
    if(!item)return
    const index=visible.store.indexOf(preview)
    const x=(index%columns-1)*pitch
    const y=box.store+(box.rows-1-Math.floor(index/columns))*shelfHeight+16
    trial.style.left=projectX(x,box.shelfDepth)+'px'
    trial.style.bottom=projectY(y,box.shelfDepth)+'px'
    const short=save.coins<item.price
    const fish=grassPicked()
    buy.title=short?'还差'+(item.price-save.coins)+'金币，'+(fish?'去池塘钓鱼赚金币':'去草坪捡金币'):'购买并戴上'+item.name+'，花费'+item.price+'金币'
    buy.setAttribute('aria-label',buy.title)
    buy.innerHTML=short?(fish?icon('rod')+'钓鱼':icon('gate')+'草坪'):price(item)+' 买'
  }
  function render(reveal){
    const focused=document.activeElement?.dataset.item
    items=rails(save,book.data)
    items.store.sort((a,b)=>priority(a)-priority(b))
    layout()
    visible={}
    hover=null
    for(const id of bays){
      const rail=racks[id],header=rail.previousElementSibling
      const n=capacity(id),count=items[id].length
      rail.parentElement.hidden=id==='store'&&!count
      const revealAt=items[id].findIndex(m=>m.id===reveal)
      if(revealAt>=0)pages[id]=Math.floor(revealAt/n)
      pages[id]=Math.max(0,Math.min(pages[id],total(id)-1))
      const start=pages[id]*n
      visible[id]=items[id].slice(start,start+n).map(i=>i.id)
      header.querySelector('small').textContent=total(id)>1?(pages[id]+1)+' / '+total(id):count
      header.title=labels[id]+' · '+count+' 件'
      for(const b of header.querySelectorAll('.page')){
        b.hidden=total(id)<2
        b.title=b.getAttribute('aria-label')
      }
      rail.innerHTML=visible[id].map(key=>{
        const item=article(key)
        return '<button class="piece" data-item="'+key+'">'+
          (id==='store'?'<small>'+price(item)+'</small>':'<i>'+icon('tick')+'</i>')+'</button>'
      }).join('')
      rail.title=count?'':id==='closet'?'买下配饰或集齐九枚印章可收入衣橱':'全部收入衣橱'
    }
    if(!visible.store.includes(preview))preview=null
    sync()
    if(focused)focus(focused)
  }
  function projectX(x,depth){
    return box.width/2+x*box.scale*depth+(box.x-innerWidth/2)*(depth-1)
  }
  function projectY(y,depth){
    return y*box.scale*depth+(innerHeight/2-box.bottom)*(depth-1)
  }
  function layout(){
    box=caseLayout(innerWidth,innerHeight,items.store.length)
    room.userData.caseLayout=box
    const signature=box.rows+'/'+box.closetRows
    if(!cabinets.has(signature)){
      const built=createShowcase(outfit,box.compact,items.store.length)
      room.add(built.group)
      cabinets.set(signature,built)
    }
    cabinet=cabinets.get(signature)
    for(const item of cabinets.values())item.group.visible=item===cabinet
    cabinet.group.position.set((box.x-innerWidth/2)/innerHeight,.5-box.bottom/innerHeight,0)
    cabinet.group.scale.setScalar(box.scale/innerHeight)
    Object.assign(root.style,{left:(box.x-box.width/2)+'px',top:(box.bottom-box.height)+'px',
      width:box.width+'px',height:box.height+'px'})
    root.style.setProperty('--mm',box.scale+'px')
    root.style.setProperty('--shelf',(box.scale*box.shelfDepth)+'px')
    for(const id of bays){
      const rail=racks[id],header=rail.previousElementSibling
      header.style.left=projectX(-pitch*1.5,box.headerDepth)+'px'
      header.style.width=columns*pitch*box.scale*box.headerDepth+'px'
      header.style.bottom=projectY(box[id+'Header'],box.headerDepth)+'px'
      rail.style.left=projectX(-pitch*1.5,box.shelfDepth)+'px'
      rail.style.width=columns*pitch*box.scale*box.shelfDepth+'px'
      rail.style.bottom=projectY(box[id],box.shelfDepth)+'px'
      rail.style.height=capacity(id)/columns*shelfHeight*box.scale*box.shelfDepth+'px'
    }
  }
  function resize(){
    if(!root.hidden)render(preview||document.activeElement?.dataset.item||visible?.store[0])
  }
  function choose(id,key){
    active=id
    if(id==='store'){
      preview=preview===key?null:key
      sync()
      say(preview?'试戴'+article(key).name:'已取消试戴')
      sound(preview?'on':'off')
      motion.react(!!preview)
    }else{
      const next={...save}
      if(!toggleWear(key,next,book.data))return
      if(key==='star'){if(!book.saveOutfit())return}
      else if(!persist(next))return unsaved()
      preview=null
      const wearing=isWorn(article(key),save,book.data)
      sync()
      say((wearing?'已戴上':'已摘下')+article(key).name)
      sound(wearing?'on':'off')
      motion.react(wearing)
    }
  }
  function page(id,delta){
    const n=total(id)
    if(n<=1)return
    active=id
    pages[id]=(pages[id]+delta+n)%n
    render()
    say(labels[id]+'，第'+(pages[id]+1)+'页，共'+n+'页')
    sound('chime0')
  }
  for(const id of bays){
    const rail=racks[id],header=rail.previousElementSibling
    header.querySelector('.prev').onclick=()=>page(id,-1)
    header.querySelector('.next').onclick=()=>page(id,1)
    let press=null,suppress=false,wait=0
    rail.onwheel=e=>{
      e.preventDefault()
      const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
      if(!delta||performance.now()<wait)return
      wait=performance.now()+290
      page(id,Math.sign(delta))
    }
    rail.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return
      press={x:e.clientX,y:e.clientY,id:e.pointerId}
      suppress=false
    }
    rail.onpointermove=e=>{
      if(!press||press.id!==e.pointerId)return
      if(!e.buttons){press=null;return}
      if(Math.abs(e.clientX-press.x)>9){
        suppress=true
        if(!rail.hasPointerCapture(e.pointerId))rail.setPointerCapture(e.pointerId)
      }
    }
    rail.onpointerup=e=>{
      if(!press||press.id!==e.pointerId)return
      const dx=e.clientX-press.x
      if(Math.abs(dx)>Math.max(26,Math.abs(e.clientY-press.y))){
        suppress=true
        page(id,dx>0?-1:1)
      }
      press=null
    }
    rail.onpointercancel=rail.onlostpointercapture=e=>{
      if(e.target===rail||!rail.hasPointerCapture(e.pointerId))press=null
    }
    rail.onpointerover=e=>{
      if(e.pointerType!=='mouse'||press)return
      hover=e.target.closest('[data-item]')?.dataset.item
      meshes()
    }
    rail.onpointerleave=()=>{hover=null;meshes()}
    rail.onclick=e=>{
      const b=e.target.closest('[data-item]')
      if(!b||(suppress&&e.detail>0))return
      choose(id,b.dataset.item)
    }
  }
  root.querySelector('#try').onclick=e=>{
    const key=preview
    if(key)choose('store',key)
    if(e.detail===0)focus(key)
  }
  buy.onclick=e=>{
    const item=article(preview)
    if(!item)return
    if(save.coins<item.price){
      const url=new URL(meadowURL,location.href)
      if(grassPicked())url.searchParams.set('trip','fish')
      url.searchParams.set('fitting',item.id)
      location.href=url.href
      return
    }
    const next={...save}
    if(!purchase(item.id,next,book.data))return
    if(!persist(next))return unsaved()
    active='closet'
    preview=null
    render(item.id)
    if(e.detail===0)focus(item.id)
    say('已买下并戴上'+item.name+'，收入衣橱')
    motion.react(true)
    sound('buy')
  }
  function key(event){
    const {code}=event
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(code))return
    event.preventDefault()
    const current=document.activeElement.closest('.rail')
    if(current)active=current.id
    if(!items[active].length)active=active==='store'?'closet':'store'
    const n=items[active].length
    if(!n)return
    const list=visible[active]
    let i=list.indexOf(document.activeElement.dataset.item)
    if(code.startsWith('Page')){
      page(active,code==='PageUp'?-1:1)
      i=0
    }else if(code==='ArrowUp'||code==='ArrowDown'){
      const dy=code==='ArrowUp'?-columns:columns
      if(i>=0&&i+dy>=0&&i+dy<list.length)i+=dy
      else{
        const next=dy>0?'closet':'store'
        if(visible[next].length)active=next
        i=Math.min(Math.max(i,0)%columns,visible[active].length-1)
      }
    }else{
      const delta=code==='ArrowLeft'?-1:1
      if(i===-1)i=0
      else{
        i+=delta
        if(i<0||i>=list.length){
          page(active,delta)
          i=delta>0?0:visible[active].length-1
        }
      }
    }
    const target=visible[active][i]
    focus(target)
    if(active==='store'&&preview!==target)choose('store',target)
  }
  addEventListener('resize',resize)
  return {
    open(){active='store';preview=null;visible=null;pages.store=pages.closet=0;resize()},
    tryOn(id){
      if(!items.store.some(item=>item.id===id))return
      preview=id;render(id)
    },
    refresh(){
      if(preview&&!rails(save,book.data).store.some(item=>item.id===preview))preview=null
      render(preview)
      looks.refresh()
    },
    update(dt){cabinet.update(dt)},
    close(){preview=null;hover=null;sync()},
    get choosing(){return looks.open},
    key(e){if(e.code==='KeyT')looks.show();else key(e)}
  }
}
