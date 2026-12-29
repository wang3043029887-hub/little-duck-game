import {pic,btn,disc,portrait,names} from './art.js'
import {makePairs,makePipes,makeDrawer,ends,spin} from './puzzles.mjs'
import {sauces,griddle} from './arcade.mjs'

const list=n=>Array.from({length:n},(_,i)=>i)
function mark(el,text){el.setAttribute('aria-label',text);el.title=text}
export const score=(icon,current,total,extra='')=>pic(icon)+'<b>'+current+' / '+total+'</b>'+extra
function grid(board,n,size,kind,act){
 board.innerHTML='<div class="f-grid '+kind+'" style="--n:'+n+'">'+list(size).map(i=>btn('cell-'+i,'第 '+(i+1)+' 格','','f-cell')).join('')+'</div>'
 const root=board.firstElementChild,cells=[...root.children]
 let pos=0
 const set=(i,focus=false)=>{
  if(!cells[i])return
  cells[pos].tabIndex=-1
  pos=i;cells[pos].tabIndex=0
  if(focus)cells[pos].focus({preventScroll:true})
 }
 cells.forEach((cell,i)=>{
  cell.tabIndex=i?-1:0
  cell.onfocus=()=>set(i)
  cell.onclick=()=>{set(i);act(i)}
 })
 function key(code){
  if(['Space','Enter'].includes(code))act(pos)
  else if(code==='ArrowLeft')set(pos%n?pos-1:pos,true)
  else if(code==='ArrowRight')set(pos%n<n-1?pos+1:pos,true)
  else if(code==='ArrowUp')set(pos-n,true)
  else if(code==='ArrowDown')set(pos+n,true)
  else return false
  return true
 }
 return {root,cells,key,set,get cursor(){return pos}}
}
function pairs({tier,board,stats,tools,say,end,sfx}){
 const s=makePairs(tier),g=grid(board,tier===0?3:4,s.cards.length,'f-quilt',flip)
 const matches=()=>s.matched.size/2
 tools.innerHTML=pic('bow')+'<span></span>'
 g.cells.forEach((cell,i)=>{
  cell.innerHTML='<span class="f-faces"><span class="f-back">'+pic('boutique')+'</span><span class="f-front">'+pic(s.cards[i])+'<i>'+pic('tick')+'</i></span></span>'
 })
 function draw(){
  g.cells.forEach((cell,i)=>{
   const done=s.matched.has(i),up=done||s.turned.includes(i)
   cell.classList.toggle('f-up',up);cell.classList.toggle('f-found',done)
   mark(cell,'第 '+(i+1)+' 张'+(up?'，'+names[s.cards[i]]:'，未翻开')+(done?'，已配对':''))
  })
  stats.innerHTML=score('heart',matches(),s.cards.length/2)
  tools.lastElementChild.textContent=s.turns+' 次 · '+s.combos+' 连对'
 }
 function flip(i){
  const action=s.tap(i)
  if(!action)return
  sfx(action==='pair'?'coin':action==='flip'?'on':'off')
  if(action==='pair'&&s.combos>=2)say(s.combos+' 连对！')
  draw()
  if(s.done)end(s.points)
 }
 draw()
 return {key:g.key,tick(dt){if(s.tick(dt))draw()}}
}
function water(mask,wet){
 const path=ends.map((d,i)=>(d&mask)?'M50 50L'+['50 -1','101 50','50 101','-1 50'][i]:'').join('')
 return '<svg viewBox="0 0 100 100" aria-hidden="true" class="f-tube" fill="none">'+
  ['#81533e','#f7bd78',wet?'#188da9':'#aa7549',wet?'#63e8f2':'#cf9359'].map((color,j)=>
   '<path d="'+path+'" stroke-linecap="round" stroke="'+color+'" stroke-width="'+[40,34,24,18][j]+'"/>').join('')+
  (wet?'<path class="f-flow" stroke="#fffef3" opacity=".85" stroke-width="4" stroke-dasharray="6 22" stroke-linecap="round" d="'+path+'"/>':'')+
  '<circle cx="50" cy="50" r="10" fill="none" stroke="#ffffff70" stroke-width="2"/></svg>'
}
function pipes({tier,board,stats,tools,say,end,sfx}){
 const s=makePipes(tier),g=grid(board,s.n,s.n*s.n,'f-water',turn)
 tools.innerHTML=disc('undo','撤回','undo','Z')+disc('reverse','逆转','left','R')+disc('idea','提示','idea')+'<b></b>'
 const [undo,reverse,idea,steps]=tools.children
 let hint=-1
 g.cells.forEach((cell,i)=>{cell.oncontextmenu=e=>{e.preventDefault();g.set(i);turn(i,-1)}})
 function draw(){
  g.cells.forEach((cell,i)=>{
   const wet=s.wet.has(i),plant=s.tips.includes(i),lock=s.locked(i)
   const lines=ends.map((d,j)=>s.tiles[i]&d?'上右下左'[j]:'').join('')
   mark(cell,(i===s.root?'水源':plant?(wet?'已开花':'待浇花'):'水管')+' · '+lines+(lock?' · 固定':'')+(wet?' · 通水':''))
   cell.dataset.wet=wet?'1':'0'
   cell.classList.toggle('f-static',lock)
   cell.classList.toggle('f-suggest',hint===i)
   cell.innerHTML=water(s.tiles[i],wet)+
    (i===s.root?'<span class="f-source">'+pic('drop')+'</span>':plant?'<span class="f-bud">'+pic(wet?'flower':'tulip')+'</span>':'')
  })
  undo.disabled=!s.history.length
  steps.textContent=s.moves+' 步'
  stats.innerHTML=score('flower',s.count,s.tips.length)
 }
 function turn(i,dir=1){
  const n=s.count
  if(!s.turn(i,dir)){if(s.locked(i))say('这格固定，转一转旁边的管子');return}
  if(hint===i&&s.tiles[i]===s.answer[i])hint=-1
  draw()
  sfx(s.count>n?'coin':'on')
  if(s.done)end(s.points)
 }
 undo.onclick=()=>{if(s.undo()){hint=-1;draw();sfx('off')}}
 reverse.onclick=()=>turn(g.cursor,-1)
 idea.onclick=()=>{
  hint=s.clue();g.set(hint,true)
  let n=1
  while(n<4&&spin(s.tiles[hint],n)!==s.answer[hint])n++
  say('闪光这格，顺转 '+n+' 次');draw()
 }
 draw()
 return {key(code){
  if(code==='KeyR')reverse.click()
  else if(code==='KeyZ')undo.click()
  else return g.key(code)
  return true
 }}
}

const colors=['#f98980','#fbc059','#77cdb5','#82bde3','#c49be4','#efabcf','#abd172','#f69f61','#f3dd86']
const items=['bow','star','shell','berry','violet','heart','tulip','crown','daisy']
function miniature(p){
 const w=Math.max(...p.cells.map(v=>v[0]))+1,h=Math.max(...p.cells.map(v=>v[1]))+1
 return '<svg viewBox="0 0 '+w*32+' '+h*32+'" aria-hidden="true">'+p.cells.map(([x,z])=>
  '<rect x="'+(x*32+1)+'" y="'+(z*32+1)+'" width="30" height="30" rx="6" fill="'+colors[p.i]+'" stroke="#955a3b" stroke-width="2"/>').join('')+'</svg>'
}
function drawer({tier,board,stats,tools,say,end,sfx}){
 const s=makeDrawer(tier),n=s.n,g=grid(board,n,n*n,'f-drawer',put)
 board.insertAdjacentHTML('beforeend','<div class="f-tray">'+s.pieces.map(p=>btn('box-'+p.i,'盒子 '+(p.i+1),'','f-box',p.i+1)).join('')+'</div>')
 const tray=[...board.lastElementChild.children]
 tools.innerHTML=disc('undo','撤回','undo','Z')+btn('rotate','旋转盒子',pic('redo')+'转','f-chip','R')+disc('idea','提示','idea')+'<b></b>'
 const [undo,rotate,idea,steps]=tools.children
 let at=-1,drag=null,tip=-1
 const clear=()=>{tip=at=-1}
 function preview(i){
  for(const el of g.cells)el.classList.remove('f-ghost','f-block','f-corner')
  at=i
  const p=s.pieces[s.pick]
  if(i<0||!p||p.at)return
  const x=i%n,z=Math.floor(i/n),cls=s.fits(p,x,z)?'f-ghost':'f-block'
  g.cells[i]?.classList.add('f-corner')
  for(const [a,b] of p.cells)if(x+a<n&&z+b<n){
   const cell=g.cells[i+b*n+a]
   cell.style.setProperty('--shade',colors[p.i]);cell.classList.add(cls)
  }
 }
 function draw(){
  g.cells.forEach((el,i)=>{
   const j=s.board[i],p=s.pieces[j],item=p&&p.at[0]+p.at[1]*n+p.cells[0][0]+p.cells[0][1]*n===i
   el.style.setProperty('--box',colors[j]||'transparent')
   el.classList.toggle('f-full',!!p)
   el.innerHTML=item?pic(items[j]):''
   mark(el,(Math.floor(i/n)+1)+' 行 '+(i%n+1)+' 列'+(p?' · 取回 '+(j+1)+' 号盒':' · 放下'))
  })
  tray.forEach((el,i)=>{
   const p=s.pieces[i]
   el.innerHTML=miniature(p)+'<b>'+(i+1)+'</b>'+(p.at?'<i>'+pic('tick')+'</i>':'')
   el.setAttribute('aria-pressed',s.pick===i)
   el.classList.toggle('f-placed',!!p.at)
   mark(el,(p.at?'取回':'选择')+(i+1)+' 号盒')
  })
  undo.disabled=!s.history.length
  steps.textContent=s.moves+' 步'
  stats.innerHTML=score('drawer',s.count,s.pieces.length)
  preview(at)
 }
 function choose(i){
  if(!s.pieces[i]||s.done)return
  if(!s.take(i))s.select(i)
  clear();draw();sfx('on')
 }
 function put(i,drop=false){
  if(i<0||s.done)return
  if(!s.place(i%n,Math.floor(i/n))){
   if(!drop&&s.board[i]>=0){choose(s.board[i]);return}
   say('换个位置，或转一下盒子');preview(i);sfx('off');return
  }
  sfx('coin');clear();draw()
  if(s.done)end(s.points)
 }
 g.cells.forEach((cell,i)=>{
  cell.onpointerenter=e=>{if(e.pointerType==='mouse'&&!drag)preview(i)}
  cell.addEventListener('focus',()=>preview(i))
 })
 g.root.onpointerleave=()=>preview(tip)
 tray.forEach((el,i)=>{
  el.onclick=e=>{if(!e.detail)choose(i)}
  el.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   choose(i);el.setPointerCapture(e.pointerId);drag=e.pointerId
  }
  const over=e=>g.cells.indexOf(document.elementFromPoint(e.clientX,e.clientY)?.closest('.f-cell'))
  el.onpointermove=e=>{if(e.pointerId===drag)preview(over(e))}
  el.onpointerup=e=>{if(drag===e.pointerId){drag=null;put(over(e),true)}}
  el.onlostpointercapture=()=>{drag=null}
 })
 undo.onclick=()=>{if(s.undo()){clear();draw();sfx('off')}}
 rotate.onclick=()=>{s.rotate();tip=-1;draw();sfx('on')}
 idea.onclick=()=>{
  const spot=s.clue()
  if(!spot)return
  tip=spot[1]*n+spot[0];g.set(tip,true);at=tip;say('对准小圆点放下');draw()
 }
 draw()
 return {key(code){
  if(code==='KeyR')rotate.click()
  else if(code==='KeyZ')undo.click()
  else if(/^Digit[1-9]$/.test(code))choose(+code.at(-1)-1)
  else return g.key(code)
  return true
 }}
}

const toppings=['honey','berry','cocoa']
function stove({tier,board,stats,tools,say,end,slow,sfx}){
 const s=griddle(tier,Math.random,slow)
 board.innerHTML='<div class="f-diners"></div><div class="f-burners" style="--n:'+s.pans.length+'">'+s.pans.map((p,i)=>btn('pan-'+i,'锅 '+(i+1),
   '<span class="f-griddle"><i class="f-cake"></i><i class="f-garnish"></i></span><span class="f-flame"><i></i><b></b></span><span class="f-act"></span>','f-pan',i+1)).join('')+'</div>'
 const diners=board.firstElementChild,pans=[...board.lastElementChild.children]
 tools.innerHTML=toppings.map((name,i)=>btn('sauce-'+i,sauces[i],pic(name)+sauces[i],'f-chip','QWE'[i])).join('')
 const jars=[...tools.children]
 const acts=['倒入','翻面','装盘','交单']
 function draw(){
  const line=s.orders.slice(s.served,s.count).slice(0,3)
  if(diners.dataset.first!==String(s.served)){
   diners.dataset.first=s.served
   diners.innerHTML=line.map((j,i)=>{
    const who=(s.served+i+1)%3
    const body='<path d="M8 63v-6q0-18 16-18t16 18v6" fill="'+['#f98279','#4cab94','#6598d2'][who]+'"/>'+
     '<path d="M17 45q7 7 14 0l1 5h-6l-2 5-2-5h-6Z" fill="#ffe3a0"/>'+
     '<ellipse cx="12" cy="59" rx="6" ry="5" fill="#ffedc8"/><ellipse cx="36" cy="59" rx="6" ry="5" fill="#ffedc8"/>'
    const friend=portrait(who).replace('0 0 48 48','0 0 48 65').replace('</svg>',body+'</svg>')
    return '<span class="f-diner" title="'+(i?'下一份':'本单')+' · '+sauces[j]+'">'+friend+'<i>'+pic(toppings[j])+'</i></span>'
   }).join('')
  }
  diners.setAttribute('aria-label',s.done?'已完成':'这一份要'+sauces[s.order])
  pans.forEach((el,i)=>{
   const p=s.pans[i]
   el.dataset.stage=p.stage
   el.querySelector('.f-garnish').innerHTML=p.stage===3?pic(toppings[s.topping]):''
   el.querySelector('.f-act').textContent=(i+1)+' · '+acts[p.stage]
   mark(el,(i+1)+' 号锅 '+acts[p.stage]+(p.stage===3?' · '+sauces[s.topping]:''))
  })
  jars.forEach((el,i)=>el.setAttribute('aria-pressed',i===s.topping))
  stats.innerHTML=score('stove',s.served,s.count)
  heat()
 }
 function tap(i){
  const act=s.tap(i)
  if(!act)return
  if(act==='wait')say('等指针进绿区')
  if(act==='burn')say('煎焦啦，点锅重来')
  if(act==='sauce')say('客人想要'+sauces[s.order]+'酱')
  if(act==='plate')say('选好酱，再点熟饼')
  if(act==='serve'&&s.combo>1)say('连续 '+s.combo+' 份！')
  sfx(act==='serve'?'coin':['sauce','wait','burn'].includes(act)?'off':'on')
  draw();if(s.done)end(s.points)
 }
 function heat(){
  pans.forEach((el,i)=>{
   const p=s.pans[i]
   el.style.setProperty('--time',Math.min(p.t,1)*100+'%')
   el.classList.toggle('f-ready',s.ready(p))
  })
 }
 pans.forEach((el,i)=>{el.onclick=()=>tap(i);el.style.setProperty('--band',s.band*100+'%')})
 jars.forEach((el,i)=>el.onclick=()=>{s.pick(i);sfx('on');draw()})
 draw()
 return {key(code){
  const i=['KeyQ','KeyW','KeyE'].indexOf(code)
  if(i>=0)jars[i].click()
  else if(/^Digit[123]$/.test(code))tap(+code.at(-1)-1)
  else return false
  return true
 },tick(dt){
  const burnt=s.tick(dt)
  if(burnt.length){
   say(burnt.map(i=>i+1).join('、')+' 号锅煎焦了，再试一次');draw();sfx('off')
  }
  heat()
 }}
}

export const makeTable=ctx=>({pairs,drawer,pipes,stove})[ctx.id](ctx)
