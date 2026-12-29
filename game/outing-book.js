import {measuringScene} from './device-quality.mjs'
import {icon} from './town-icons.js'
import {fishTypes} from './wild-play.mjs?v=1'
import {bookKey,chapters,tasks,taskFor,taskPage,nextPage,chapterDone,allDone,unlocked,
  getBook,storeBook,record,readBook} from './outing.mjs'
import {sound} from './sound.js'

const paint=id=>icon(id,true)
const pageNames=[...chapters.map(ch=>ch.name),'鱼册']
const chapterMarks=['home','gate','mountain','fish']
const badges=[
  [['mat','蜂蜜格桌垫']],
  [['fish','小鱼糖']],
  [['peach','桃花糖','peach'],['bow','晴空蓝丝带','pond'],['chime','风铃糖','bells']]
]
const routes={
  cake:['烘焙','bowl','oven','cake'],flowers:['花束','daisy','tulip','bow'],mail:['送礼','cake','send','letter'],
  swing:['秋千','swing','star'],boat:['划船','walk','boat'],fish:['河钓','rod','fish'],
  peach:['桃花','peach','cake'],pond:['潭钓','rod','bow'],bells:['风铃','ear','chime']
}
const symbols=list=>list.map(paint).join(icon('right'))
function progress(data,id){
  if(id==='swing')return Math.min(3,data.swings)+' / 3'
  if(id==='boat')return '3 m'
  if(id==='peach')return Math.min(5,data.petals)+' / 5'
  if(id==='bells'&&data.songs>1)return '× '+data.songs
  return ''
}
function chapter(data,index){
  const c=chapters[index],done=chapterDone(data,index)
  const gold=c.tasks.filter(t=>unlocked(data,t.id)).length+' / 3'
  const rows=c.tasks.map(t=>{
    const marked=unlocked(data,t.id),count=progress(data,t.id)
    const [short,...list]=routes[t.id]
    const tip=t.name+' · '+t.note+(t.prize?'  '+t.prize:'')
    return '<button data-trip="'+t.id+'" aria-label="'+t.name+'" title="'+tip+'" class="page-route'+(marked?' stamped':'')+'">'+
      '<span class="seal">'+paint(t.icon)+(marked?'<b>'+icon('tick')+'</b>':'')+'</span>'+
      '<span class="route-title"><strong>'+short+'</strong>'+(count?'<small>'+count+'</small>':'')+'</span>'+
      '<i class="route-pics">'+symbols(list)+'</i><small class="book-hint">'+t.note+'</small>'+
      '<span class="trip-arrow">'+icon('right')+'</span></button>'
  }).join('')
  const prizes=badges[index].map(([id,label,key])=>{
    const earned=key?unlocked(data,key):done
    return '<i class="token'+(earned?' collected':'')+'" title="'+label+'" aria-label="'+label+'">'+paint(id)+'</i>'
  }).join('')
  return '<div class="postcard"><div class="paper-photo" title="'+c.line+'"><img src="assets/letters/'+c.id+'.png" alt="'+c.title+'">'+
    '<span class="photo-seal">'+(done?icon('tick'):gold)+'</span></div>'+
    '<div class="book-gift">'+prizes+
    (done?'<a class="print-card" aria-label="保存明信片" title="保存明信片" href="assets/letters/'+c.id+'.png" download="小牙-'+c.title+'.png">'+icon('download')+'</a>':
      '<span class="locked" title="集齐三枚印章，保存明信片">'+paint('lock')+'</span>')+'</div>'+
    '</div><div class="book-list">'+rows+'</div>'
}
function fishPage(data){
  const kinds=data.fish.filter(f=>f.count).length
  return '<div class="fish-sheet"><h2>鱼册　<small>'+kinds+' / 4</small></h2><div>'+
    fishTypes.map((f,i)=>{
      const r=data.fish[i]
      return '<button aria-label="'+f.name+'" title="'+f.name+' · '+(i<2?'钓鱼湾':'听泉潭')+'" data-trip="'+(i<2?'fish':'pond')+'"><span class="fish-spot" style="--pond:'+f.body+'">'+
        '<svg viewBox="0 0 90 58" aria-hidden="true" stroke="#784633" stroke-width="2" stroke-linejoin="round">'+
        '<path fill="'+f.fin+'" d="M61 26q10-12 24-13l-3 17 3 14q-12-1-24-11M24 17Q35 1 53 10l-4 12M28 44l18 10 9-13"/>'+
        '<path d="M5 31C8 8 52 5 66 30 52 56 9 50 5 31Z" fill="'+f.body+'"/>'+
        '<path d="M11 36Q31 42 56 39 29 55 11 36" fill="'+f.spots+'" stroke="none"/>'+
        '<path d="M33 33q17-14 15 2t-15-2Z" fill="'+f.fin+'"/><path d="M38 21v1m8 1v1m7 2v1" stroke="'+f.spots+'" stroke-width="5" stroke-linecap="round"/>'+
        '<circle cx="19" cy="28" r="3" fill="#543626"/></svg></span>'+
        '<span><strong>'+f.name.slice(0,2)+'</strong><span>'+(r.count?r.best+' cm　× '+r.count:'—')+
        '</span><em>'+paint(i<2?'gate':'mountain')+icon('right')+'</em></span></button>'
    }).join('')+'</div><p class="book-hint">咬钩时按 F 提竿。按住收线，松开放线，让指针留在绿区。</p></div>'
}
export function createBook({area,prepare,go,obstacle=()=>'',equip,lantern,travel,openCase}){
  const pages=lantern?[...pageNames,'星灯']:pageNames
  let stopPreview,lightNew=false
  let data=getBook(),page=nextPage(data),fresh=false,timer,explain=false
  if(!measuringScene&&data.stamps.length)storeBook(data)
  const open=document.createElement('button'),panel=document.createElement('dialog')
  open.type='button'
  open.id='outing-open'
  open.className=area
  open.setAttribute('aria-label','打开散步手帐')
  open.setAttribute('aria-keyshortcuts','J')
  open.setAttribute('aria-haspopup','dialog')
  open.title='散步手帐 (J)'
  panel.id='outing'
  panel.setAttribute('aria-labelledby','book-title')
  const notice=document.createElement('div')
  notice.id='stamp-note'
  notice.hidden=true
  notice.setAttribute('role','status')
  document.body.append(open,panel,notice)
  function update(){
    lightNew=!!lantern?.refresh(data)
    open.innerHTML=paint('book')+'<kbd>J</kbd>'
    open.classList.toggle('fresh',!data.seen || fresh || lightNew)
  }
  update()
  function render(){
    stopPreview?.();stopPreview=null
    const focus=panel.contains(document.activeElement)?document.activeElement.dataset.page:undefined
    const stop=obstacle()
    const full=allDone(data)
    const equipName=data.star?'摘下晨星发夹':'戴上晨星发夹'
    const hint='点图标就能出发。集齐每页的印章可以保存明信片，集齐九枚还会获得晨星发夹。'
    panel.classList.toggle('explain',explain)
    panel.innerHTML='<div class="notebook"><div class="book-head"><h1 id="book-title" aria-label="散步手帐">'+paint('book')+'手帐</h1>'+
      '<span title="印章">'+data.stamps.length+' / '+tasks.length+'</span>'+
      (openCase?'<button data-case aria-label="旅行箱，导出或导入存档" title="旅行箱 · 存档">'+paint('suitcase')+'<small>存档</small></button>':'')+
      '<button data-help aria-label="手帐说明" title="手帐说明" aria-pressed="'+explain+'">'+icon('help')+'</button>'+
      '<button data-close aria-label="收起手帐" title="收起手帐 (Esc)">'+icon('close')+'</button></div>'+
      '<div class="book-tabs">'+pages.map((label,i)=>'<button data-page="'+i+'" aria-label="'+label+'" aria-pressed="'+(page===i)+'">'+paint(chapterMarks[i]||'lantern')+label+
      (chapterDone(data,i)?'<b>'+icon('tick')+'</b>':i===4&&lightNew?'<i data-light></i>':'')+'</button>').join('')+'</div>'+
      '<section class="open-pages">'+(page===4?'':page===3?fishPage(data):chapter(data,page))+'</section>'+
      '<div class="book-foot">'+(stop?'<small>'+stop+'</small>':full?
        '<button data-equip title="'+equipName+'" aria-label="'+equipName+'">'+paint('star')+(data.star?'摘下':'戴上')+'</button>':
        '<div class="stars" title="'+hint+'">'+tasks.map(t=>'<i class="'+(unlocked(data,t.id)?'lit':'')+'"></i>').join('')+paint('star')+'</div>')+
      '<small class="book-hint">'+hint+'</small></div></div>'
    if(page===4){
      stopPreview=lantern.mount(panel,data,route=>{
        panel.close()
        const task=taskFor(route)
        if(task)go(task,taskPage(task.id))
        else travel(route)
        sound('on')
      })
      update()
    }
    if(stop)for(const b of panel.querySelectorAll('[data-trip]'))b.disabled=true
    if(focus!==undefined)panel.querySelector('[data-page="'+page+'"]')?.focus({preventScroll:true})
  }
  function note(html){
    clearTimeout(timer)
    notice.innerHTML=html
    notice.hidden=false
    timer=setTimeout(()=>notice.hidden=true,3900)
  }
  function earn(id,info){
    const win=record(data,id,info)
    const stored=storeBook(data)
    if(!stored)note('暂时无法保存手帐，这次记录只留在当前页')
    if(!win)return
    page=win.index
    fresh=true
    update()
    const prize=badges[win.index].find(([,label])=>label===win.prize)
    const news=win.full?'晨星发夹':win.finished?'新明信片':win.entry.name
    if(stored)note('<span aria-label="盖章 · '+news+'">'+paint(win.entry.icon)+'</span>'+icon('tick')+'<b>'+data.stamps.length+' / '+tasks.length+'</b>'+
      (prize?paint(prize[0]):'')+(win.full?paint('star'):win.finished?paint('letter'):''))
    return win
  }
  function toggle(index){
    if(panel.open){panel.close();return}
    if(prepare()===false)return
    if(Number.isInteger(index)&&pages[index])page=index
    else if(!fresh && !data.seen && area==='wild')page=1
    fresh=false
    data.seen=true
    storeBook(data)
    update()
    notice.hidden=true
    render()
    panel.showModal()
    if(parent!==window)parent.postMessage({type:'heya-studio',active:true},location.origin)
  }
  open.onclick=()=>toggle()
  // The town's renderer can resume as soon as the dialog starts closing.
  panel.addEventListener('beforetoggle',e=>{
    if(e.newState==='closed'){stopPreview?.();stopPreview=null}
  })
  panel.onclose=()=>{
    if(panel.open)return
    stopPreview?.();stopPreview=null
    open.blur()
    if(parent!==window)parent.postMessage({type:'heya-studio',active:false},location.origin)
  }
  panel.onclick=e=>{
    if(e.target===panel||e.target.closest('[data-close]')){panel.close();return}
    const b=e.target.closest('button')
    if(!b||b.disabled)return
    if(b.hasAttribute('data-case')){
      stopPreview?.();stopPreview=null
      openCase(panel,()=>{
        render()
        panel.querySelector('[data-case]').focus({preventScroll:true})
      })
      return
    }
    if(b.hasAttribute('data-help')){
      explain=!explain
      panel.classList.toggle('explain',explain)
      b.setAttribute('aria-pressed',explain)
      return
    }
    if(b.dataset.page!=null){
      page=Number(b.dataset.page)
      render()
      sound('off')
    }
    if(b.dataset.trip){
      const task=taskFor(b.dataset.trip)
      if(!task||obstacle())return
      panel.close()
      if(!go(task,taskPage(task.id)))note('小鸭暂时走不过去，换个地方试试吧')
      else sound('on')
    }
    if(b.hasAttribute('data-equip')&&allDone(data)){
      data.star=!data.star
      if(!saveOutfit())return
      sound(data.star?'buy':'off')
      panel.close()
    }
  }
  addEventListener('storage',e=>{
    if(e.key!==bookKey&&!lantern?.keys.includes(e.key))return
    if(e.key===bookKey){
      data=getBook()
      equip(data.star)
    }
    update()
    if(panel.open&&!panel.querySelector('.journey'))render()
  })
  addEventListener('pageshow',e=>{
    if(e.persisted){
      data=getBook()
      equip(data.star)
      update()
    }
  })
  function saveOutfit(){
    if(!storeBook(data)){
      data.star=!data.star
      note('浏览器无法保存发夹状态')
      return false
    }
    equip(data.star)
    return true
  }
  return {toggle,earn,note,saveOutfit,refresh:update,get open(){return panel.open},get data(){return data},
    set hidden(v){open.hidden=v}}
}
