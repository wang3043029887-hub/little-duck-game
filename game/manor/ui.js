import * as R from './rules.mjs'
import {icon as I} from './icons.js'
import {art} from './catalog.js'
import {screen,$,player,camera,resize,canvas,jump,burst} from './view.js'
import {toast,sound,mute} from './feedback.js'
import {mountTurnSpeed} from '../controls.mjs?v=11'
import {setMuted} from '../preferences.mjs'
const hud=$('hud'),panel=$('panel'),overlay=$('overlay'),tags=$('tags'),tip=$('tip')
const keys=Object.keys
const labels={...R.names,portal:'秘境',bag:'背包',build:'建造',house:'小屋',barn:'仓库',mill:'磨坊',workshop:'工坊',town:'小镇',cart:'订单',wild:'山野',party:'好友',settings:'设置',map:'地图',guide:'帮助',hero:'英雄',well:'水井',jump:'跳跃',close:'关闭'}
Object.assign(labels,{air:'空运',coop:'鸡舍'})
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const word=(v)=>`<strong>${v}</strong>`
export const btn=(cmd,title,inner,cls='',disabled=false)=>`<button data-do="${cmd}" data-tip="${esc(title)}" aria-label="${esc(title)}" class="${cls}" ${disabled?'disabled':''}>${inner}</button>`
const ib=(cmd,id,title,cl='orb',size=37,more='')=>btn(cmd,title,I(id,size)+more,cl)
const go=(cmd,label,id='check',type='lime',title=label)=>btn(cmd,title,I(id,24)+label,'cta '+type)
const row=a=>`<div class="row">${a}</div>`
const dot=`<i class="dot"></i>`
const badge=t=>`<span class="badge">${t}</span>`
const info=(k)=>`<span class="info">${k}</span>`
const close=()=>ib('close','close','关闭','shut',35)
const cost=(s,x,gain=false)=>`<span class="goods">${Object.entries(x).map(([k,n])=>`<span class="${!gain&&R.qty(s,k)<n?'lack':''}" data-tip="${R.names[k]}">${I(k,26)}${gain?'+':''}${n}</span>`).join('')}</span>`
const prompt=(cmd,id,title,ready=false,size=42)=>ib(cmd,id,title,'game-icon',size,ready?dot:'')
const shell=(id,name,html,can=true)=>`<div class="cap">${I(id,37)}<h2 id="heading">${name}</h2></div>${can?close():''}<div class="paper">${html}</div>`
const infoAction=(ico,label,desc)=>`<div class="line help-row">${I(ico,34)}<b>${label}</b><span>${desc}</span></div>`
const verbTip=(s,i,t)=>{
 const p=s.plots[i],a=R.fieldVerb(s,i,t)
 if(!p)return '开垦'
 if(!p.crop)return '播种 · '+R.names[s.selected]
 if(a==='sickle')return '收获 · '+R.names[p.crop]
 const wait=R.waterWait(p,t)
 const care=a==='water'?'可浇水':p.nextWater<p.ready?wait+'s 后可浇水':'已浇水'
 return R.names[p.crop]+' · '+R.seconds(p.ready,t)+'s 成熟 · '+care
}
export function createUI(api){
 const {s,farm}=api
 let current='',param=null,tab='',area=0,food='',lastTime=0,tagList=[],helpTime,touchHold,ignoreClick=0,touchView=matchMedia('(pointer:coarse)').matches
 const full=()=>R.occupied(s)>=R.capacity(s)
 const actionName=(type)=>labels[type]||type
 const iconId=id=>id==='wild'?'map':id==='well'?'water':id==='tree'?'wood':id
 function inventory(){
  const name=s.build.barn?'红枫仓库':'随身背包'
  const used=R.occupied(s),space=R.capacity(s)
  const cards=keys(R.goods).map(id=>{
   const n=R.qty(s,id)
   return `<div class="stock ${n?'':'empty'}"><div>${I(id,46)}<b>${R.names[id]}</b>${badge(n)}</div>
    <div>${btn('sell:'+id+':1','出售一份',I('coin',19)+R.goods[id].value,'small cream',!n)}
    ${btn('sell:'+id+':all','全部出售 · '+R.goods[id].value*n+' 金币','全卖','small gold',!n)}</div></div>`
  }).join('')
  return shell('barn',name,`<div class="line"><b>${I('bag',25)} ${used} / ${space}</b>${go('build:barn',s.build.barn?'扩仓':'建仓','build','sky')}</div><div class="tiles stock-list">${cards}</div>`)
 }
 const shortage=recipe=>keys(recipe).find(k=>R.qty(s,k)<recipe[k])
 function sourceButton(id,label='备货'){
  const kind=id==='egg'?'coop':R.products[id]?'mill':id
  return go('supply:'+id,label,kind,'cream','去准备'+R.names[id])
 }
 function supply(id){
  if(id==='egg')return open('coop')
  if(R.products[id])return open('mill',id)
  const crop=R.crops[id]
  if(!crop)return
  const now=Date.now()
  const row=s.plots.findIndex(p=>p?.crop===id&&p.ready<=now)
  if(row>=0){
   if(R.occupied(s)+crop.yield+(R.level(s,'house')===3?1:0)>R.capacity(s)){
    open('barn');return toast('仓库快满了，先出货')
   }
   closeSheet();return farm.go(row)
  }
  const growing=s.plots.findIndex((p,i)=>p?.crop===id&&R.fieldVerb(s,i,now)==='water')
  closeSheet()
  if(growing>=0)return farm.go(growing)
  s.selected=id;api.save();refresh()
  const next=s.plots.filter(p=>p?.crop===id).sort((a,b)=>a.ready-b.ready)[0]
  if(next)return toast(R.names[id]+' · '+R.seconds(next.ready,now)+'s 成熟')
  toast(R.names[id]+' · 点空田播种')
 }
 function orderPanel(){
  return shell('cart','小镇订单',`<div class="orders">${s.jobs.map((job,i)=>{
   const [who,title,recipe,coin,wood]=R.jobs[job],lack=R.missing(s,recipe)
   return `<div class="order"><div class="line"><b>${title}</b>${info(who)}</div>
   <div class="offer">${Object.entries(recipe).map(([k,n])=>`<div class="ingredient ${R.qty(s,k)<n?'lack':''}">${I(k,41)}${Math.min(n,R.qty(s,k))}/${n}</div>`).join('')}</div>
   ${cost(s,{coin,wood},true)}${lack?sourceButton(shortage(recipe)):go('order:'+i,'交货','cart')}</div>`
  }).join('')}</div>${row(go('open:barn','库存','bag','cream')+go('open:mill','加工','mill','sky')+go('open:coop','鸡舍','coop','cream')+go('open:air','空运','air','gold'))}`)
 }
 function airPanel(){
  const {air}=s,route=R.flight(s),cargo=R.manifest(s),wait=R.seconds(air.ready,Date.now())
  const arrived=air.ready&&!wait,ready=R.readyToFly(s)
  const crates=cargo.map(({id,need:n,have,packed})=>{
   const cmd=packed?'unpack:':'pack:'
   const label=packed?'取回':'装箱'
   const title=label+' '+n+' 份'+R.names[id]
   const action=air.ready?I('check',28):!packed&&have<n?sourceButton(id):
     go(cmd+id,label,packed?'bag':'check',packed?'cream':'lime',title)
   return `<div class="order crate ${packed?'packed':''}">
    <div class="parcel" data-tip="${R.names[id]}">${I(id,52)}${packed?I('check',22):''}</div>
    <b class="${have<n?'lack':''}">${R.names[id]} <span>${have}/${n}</span></b>
    ${action}</div>`
  }).join('')
  const trail=R.flights.map((r,i)=>`<span data-tip="${r.place}" class="${i<air.trips?'visited':i===air.trips?'next':''}">${I(r.icon,28)}${r.name}</span>`).join('')
  const reward=cost(s,{coin:route.coin,wood:route.wood},true)
  const fly=arrived?go('claim','收货','air','lime'):wait?
    `<span class="flight-time">${I('clock',25)}<b data-time="${air.ready}">${wait}s</b></span>`:
    btn('launch',ready?'出发去'+route.name:'装满所有箱子再出发',I('air',25)+'出发','cta '+(ready?'lime':'cream'),!ready)
  const gift=air.trips<R.flights.length?infoAction(route.icon,'首航',route.place):
    !s.starLight?btn('hang','挂起星晶灯',I('night',26)+cost(s,R.starLightCost)+'星灯','small gold'):info(I('night',25)+'星灯')
  const status=arrived?'已返航':wait?'运输中':air.packed.length+'/'+cargo.length+' 箱'
  const title=s.trackingAir?'取消追踪':'在庄园追踪这趟货物'
  const track='<button data-do="track" aria-pressed="'+s.trackingAir+'" aria-label="'+title+'" data-tip="'+title+'" class="track-flight">'+I('pin',21)+(s.trackingAir?'取消':'追踪')+'</button>'
  return shell('air','云朵空运',`<div class="route-stops">${trail}</div>
   <div class="route-line"><b>${route.name}</b>${badge(status)}${air.ready?'':info(route.seconds+'s')}${track}</div>
   <div class="orders cargo" style="--crates:${cargo.length}">${crates}</div>
   <div class="freight-pay">${reward}${fly}</div>
   <div class="flight-footer">${go('open:cart','集市','cart','cream')}${gift}</div>`)
 }
 function coopPanel(){
  const wait=R.seconds(s.coopReady,Date.now()),fed=!!s.coopReady
  const action=wait?`<span class="flight-time">${I('clock',28)}<b data-time="${s.coopReady}">${wait}s</b></span>`:
   fed?go('eggs','收蛋','egg'):R.lacking(s,R.feedCost)?sourceButton('wheat','小麦'):go('feed','喂食','wheat')
  return shell('coop','小麦鸡舍',`<div class="coop-tray">
   <div>${I('wheat',57)}<b>× 2</b></div>${I('arrow',26)}
   <div>${I('coop',77)}<b>${fed&&!wait?'已下蛋':R.henDelay/1000+'s'}</b></div>${I('arrow',26)}
   <div>${I('egg',57)}<b>× 2</b></div></div>
   <div class="freight-pay">${cost(s,{wheat:R.qty(s,'wheat'),egg:R.qty(s,'egg')})}${action}</div>
   ${row(go('open:barn','库存','bag','cream')+go('open:cart','集市','cart','sky')+go('open:air','空运','air','gold'))}`)
 }
 function buildPanel(){
  const k=R.buildings[param]?param:'barn',b=R.buildings[k],lv=R.level(s,k),price=R.buildPrice(s,k),have=!!lv
  const tabs=keys(R.buildings).map(id=>btn('build:'+id,R.buildings[id].name,I(id,36)+labels[id],'tab '+(id===k?'sel':''))).join('')
  return shell('build','布置庄园',`<div class="tabs">${tabs}</div>
   <div class="detail"><div class="showroom">${art(k,Math.min(3,lv+1))}</div><div class="spec">
   <h3>${b.name} ${lv?badge('Lv.'+lv):''}</h3>
   <p>${b.benefits[Math.min(lv,2)]}</p>
   ${price?cost(s,price):badge('已满级')}
   <div class="row">${price?go((have?'upgrade:':'place:')+k,have?'升级':'选址','build',R.lacking(s,price)?'cream':'lime',R.missing(s,price)||(have?'升级':'选址')):''}${have?ib('place:'+k,'move','搬迁或旋转','cream mini',28):''}</div>
   </div></div>
   ${row(ib('walk:wood','wood','去收集树枝','small cream',24,'木材')+ib('open:cart','coin','去交订单','small cream',24,'订单')+ib('walk:portal','gem','去秘境获得星晶','small cream',24,'秘境'))}`)
 }
 function millPanel(){
  const now=Date.now()
  const tasks=Array.from({length:R.level(s,'mill')},(_,i)=>{
   const q=s.queue[i]
   return q?btn('take:'+i,'领取'+R.names[q.id],I(q.id,37)+(q.ready<=now?I('check',25):`<span data-time="${q.ready}">${R.seconds(q.ready,now)}s</span>`),'slot '+(q.ready<=now?'lime':'cream')):`<div class="slot empty">${I('plus',27)}</div>`
  }).join('')
  const cards=keys(R.products).map(id=>{
   const p=R.products[id],m=R.missing(s,p.cost)
   return `<div class="order ${param===id?'wanted':''}">${I(id,50)}<b>${p.name}</b>${cost(s,p.cost)}${info(p.time+'s · '+p.buff)}${m?sourceButton(shortage(p.cost)):go('process:'+id,'加工','mill','lime','加工'+p.name)}</div>`
  }).join('')
  const race=api.net?.connected||api.fair?.active?'':go('fair:harvest','丰收','sickle','lime','丰收接力')
  return shell('mill','风车磨坊',`<div class="orders">${cards}</div>${row(tasks+ib('build:mill','build','扩建磨坊','small cream',27,'扩建'))}${row(go('open:cart','集市','cart','cream')+go('open:air','空运','air','gold')+race)}`)
 }
 function workshop(){
  const k=R.toys[tab]?tab:s.toy,t=R.toys[k],have=s.owned.includes(k)
  const tabs=keys(R.toys).map(id=>btn('toy:'+id,R.toys[id].name,I(id,32)+R.toys[id].name,'tab '+(id===k?'sel':''))).join('')
  const price=R.recipe(s,k)
  const buttons=have?(s.toy===k?badge('已装备'):go('equip:'+k,'装备')):row(
   btn('obtain:'+k+':buy',R.missing(s,{coin:t.buy})||'购买',cost(s,{coin:t.buy})+'买下',R.qty(s,'coin')>=t.buy?'cta gold':'cta cream')+
   btn('obtain:'+k+':make',R.missing(s,price)||'制作',cost(s,price)+'制作',R.lacking(s,price)?'cta cream':'cta lime'))
  return shell('workshop','泡泡工坊',`<div class="tabs">${tabs}</div><div class="detail">
  <div class="showroom">${art(k)}</div><div class="spec">
  <h3>${t.name}</h3><b>${t.style}</b><p>${t.note}</p>${badge('视野 × '+t.zoom)}</div></div>
  ${row(buttons)}${row(ib('build:workshop','build','升级工坊','small cream',22,'升级')+ib('walk:portal','portal','去秘境','small sky',24,'出发'))}`)
 }
 function heroes(){
  const h=R.heroes[s.hero]
  return shell('duck','小牙的技能',`<div class="orders">${keys(R.heroes).map(k=>{
   const a=R.heroes[k]
   return btn('hero:'+k,'选择'+a.name,I(k,75)+`<b>${a.name}</b>`+info(a.role),'order hero '+(s.hero===k?'sel':''))
  }).join('')}</div>
  <div class="facts">${infoAction('paw','天赋',h.passive)}${infoAction('pop',h.skill,h.desc+' · '+h.cd+'s')}${infoAction('star',h.ult,h.big)}</div>
  ${row(go('open:workshop','装备','workshop','cream')+go('walk:portal','出发','portal'))}`)
 }
 function portalPanel(){
  if(area>s.unlocked)area=Math.min(2,s.unlocked)
  const land=R.lands[area]
  const tabs=R.lands.map((l,i)=>btn('area:'+i,l.name,(i>s.unlocked?'◇ ':'')+l.name,'tab '+(i===area?'sel':''),i>s.unlocked)).join('')
  const meals=keys(R.products).map(k=>ib('food:'+k,k,R.names[k]+' · '+R.products[k].buff,'meal '+(food===k?'sel':'')+(!s.bag[k]?' empty':''),31,String(R.qty(s,k)))).join('')
  return shell('portal','云泡秘境',`<div class="tabs">${tabs}</div>
   <div class="detail"><div class="showroom arena-art area${area}">${art('king')}</div>
   <div class="spec"><h3>${land.name}</h3>${info(land.tip)}${cost(s,{coin:land.coin,gem:land.gem,wood:4},true)}
   ${s.record[area]?badge('最快 '+s.record[area]+'s'):info('3 波 · 果冻王')}</div></div>
   ${row(ib('open:hero',s.hero,'选择技能','slot cream',40)+ib('open:workshop',s.toy,'更换装备','slot cream',37)+meals)}
   ${row(go('open:combatGuide','操作','settings','cream')+(api.net?.connected||api.fair?.active?'':go('fair:targets','靶场','star','gold','泡泡飞靶场')+go('hammer','星锤','build','gold','星锤试炼 · 近战打怪'))+go('start','进入','portal'))}`)
 }
 function guide(combat=false){
  const list=combat?[['paw','走位','方向键或 WASD 按画面方向走，空格跳跃'],['pop','泡泡','点按啵啵豆，按住汽水鸭，星星镜松开释放'],['star','视角','中键拖动转向，F 锁定或释放鼠标。右键开镜，V 切换视角，数字键换装'],[s.hero,'技能','E 用技能，Q 用大招。命中积攒能量'],['heart','避让','避开果冻落点和波纹，闯过三波拿星晶'],['settings','触控','左侧滑动走位，右侧滑动转向。点右下角技能']]:
  [['paw','走动','点地面，或用方向键、WASD 按画面方向走。按住 Shift 快跑，空格跳跃'],['sickle','农田','点麦穗收割，点草格开垦，左键划过多格可连续干活'],['seed','种植','选种后点土畦，再点水滴，缩短 48% 的剩余时间'],['water','浇水','同一块田隔 12 秒可再浇。盖好小屋后，水井每 20 秒能浇整片'],['barn','经营','收集树枝、交订单、建仓库。磨坊做点心，工坊做装备'],['portal','出发','从紫色传送门去打怪。星晶能升级建筑'],['map','镜头','按住右键拖动，松开停住。空地也能用左键拖。滚轮缩放，R 复位。手机左下滑动走路']]
  if(combat)list.splice(5,0,['trophy','夺冠','点王冠或按 C 追上它。任一队友跑进金圈，全队大招充满'])
  else list.splice(5,0,['coop','鸡舍','用两份麦子喂鸡，18 秒后收两颗蛋。按 C 查看'],['air','空运','按 L 分箱备货。出发前能取回。气球返航后，收货解锁新风景'],['night','光照','设置里可选晴昼、晚霞或星夜。自动模式跟随设备时间，不影响收成'])
  if(!combat)list.push(['pin','追踪','在空运页点图钉。点缺货图标备货，点装好的货箱回到空运页'],['clear','天气','设置里选清风、细雨、初雪，只改变景色，浇水和收获时间照常'],['camera','取景','V 取景，拖动镜头或滚轮缩放，M 切换全景，P 拍照，Esc 退出'])
  list.push(['build','星锤','单人庄园按 P 选星锤。J 连击，K 重击，空格闪避，L 彗星锤。可以先到练习场试招'])
  return shell('map',combat?'秘境操作':'庄园指南',list.map(x=>infoAction(...x)).join('')+row(go(combat?'open:portal':'close','知道了')))
 }
 function mapPanel(){
  const items=['town','wild','mill','workshop','cart','portal','barn','house','well','coop','air']
  return shell('map','去哪里',`<div class="tiles map-list">${items.map(k=>btn(['town','wild'].includes(k)?'travel:'+k:'walk:'+k,actionName(k),I(iconId(k),43)+actionName(k),'tab')).join('')}</div>`)
 }
 function showSheet(){
  let html
  switch(current){
   case 'guide':html=guide();break
   case 'combatGuide':html=guide(true);break
   case 'map':html=mapPanel();break
   case 'hero':html=heroes();break
   case 'build':html=buildPanel();break
   case 'cart':html=orderPanel();break
   case 'air':html=airPanel();break
   case 'coop':html=coopPanel();break
   case 'mill':html=millPanel();break
   case 'barn':html=inventory();break
   case 'portal':html=portalPanel();break
   case 'workshop':html=workshop();break
   case 'house':html=shell('house','奶油小屋',`<div class="detail"><div class="showroom">${art('house',s.build.house.level)}</div><div class="spec"><h3>Lv. ${s.build.house.level}</h3>${info(R.buildings.house.benefits[s.build.house.level-1])}${btn('water','整片浇水 · 冷却 20 秒',I('water',24)+'<b data-well>全浇</b>','cta sky')}</div></div>`+row(go('build:house','改建','build','gold')+go('open:hero','技能',s.hero,'sky')));break
   case 'expand':html=shell('hoe','扩建农田',row(I('hoe',58)+cost(s,R.landPrice(param)))+row(go('expand','开垦','check')));break
   case 'settings':{
    const choices=(command,items,name)=>'<div class="tabs '+command+'-options" role="group" aria-label="'+name+'">'+keys(items).map(id=>{
     const on=id===s[command],tip=id==='auto'?'跟随设备时间':items[id]
     return '<button data-do="'+command+':'+id+'" data-tip="'+tip+'" aria-pressed="'+on+'" class="tab '+(on?'sel':'')+'">'+I(id,30)+items[id]+'</button>'
    }).join('')+'</div>'
    html=shell('settings','设置',choices('sky',R.skies,'庄园光照')+choices('weather',R.weatherTypes,'庄园天气')+
     row(go('sound',s.sound?'开':'关',s.sound?'sound':'mute','cream',s.sound?'关闭音效':'开启音效')+go('quality',s.quality?'精细':'轻量','settings','sky')+go('cam','复位','rotate','cream'))+
     '<label class="turn-speed"></label>'+row(go('open:guide','帮助','map','cream')+go('photo','拍照','camera','sky','庄园取景 [V]')+go('travel:town','回镇','town','gold')))
    break
   }
   case 'party':html=api.net?.panel()||shell('party','好友',info('联机服务未启动'));break
   default:html=api.arena?.sheet(current,param)
  }
  if(!html)return closeSheet()
  const active=document.activeElement
  const focus=panel.contains(active)?active.dataset.do:null
  const code=panel.querySelector('#room-code')
  // The party sheet has no crop timers. Keep its live input, including
  // IME composition, selection and mobile keyboard, across world redraws.
  if(code&&current==='party'&&!api.net?.connected)return
  const scroll=panel.querySelector('.paper')?.scrollTop||0
  panel.innerHTML=html
  if(current==='settings'||current==='pause')mountTurnSpeed(panel.querySelector('.turn-speed'))
  const paper=panel.querySelector('.paper')
  if(paper)paper.scrollTop=scroll
  const target=[...panel.querySelectorAll('[data-do]:enabled')].find(el=>el.dataset.do===focus)
  ;(target||panel.querySelector('button:enabled,input'))?.focus({preventScroll:true})
 }
 function open(id,data){
  if(!id)return
  if(['party','portal'].includes(id)&&api.fair?.busy())return
  if(api.net?.guest&&api.mode==='farm'&&!['party','hero','guide'].includes(id))id='party'
  api.reset()
  hideTip()
  // A just-collected item can cover the next panel's route or recipe on a phone.
  if(['air','cart','mill','coop'].includes(id))toast()
  if(api.mode==='farm'&&id==='portal'&&current!=='combatGuide'){
   food='';area=Math.min(s.unlocked,R.lands.length-1)
  }
  if(id==='workshop')tab=R.suggest(s)[1]==='workshop'?'soda':s.toy
  if(id==='build'&&!data)data=!s.build.barn?'barn':!s.build.house?'house':'barn'
  if(api.mode==='farm')farm.stop()
  else if(document.pointerLockElement)document.exitPointerLock()
  current=id;param=data
  for(const el of [hud,canvas,tags])el.inert=true
  panel.innerHTML='';overlay.hidden=false
  showSheet()
 }
 function closeSheet(){
  hideTip();current='';param=null;overlay.hidden=true;panel.innerHTML=''
  for(const el of [hud,canvas,tags])el.inert=false
  canvas.focus({preventScroll:true})
 }
 function escape(){
  if(api.mode==='arena')return api.arena.escape(current)
  if(current==='combatGuide')return open('portal')
  closeSheet()
 }
 function meter(){
  return `<div class="wallet">${['coin','wood','gem'].map(k=>btn('resource:'+k,R.names[k],I(k,36)+`<strong>${R.qty(s,k)}</strong>`,'cash')).join('')}</div>`
 }
 function tag(cmd,id,name,cl=''){
  const div=document.createElement('div')
  div.className='tag '+cl
  div.innerHTML=ib(cmd,id,name,'pin',cl==='ripe'?21:31)
  tags.append(div)
  return div
 }
 function addTag(cmd,id,name,x,y,z,cl){
  tagList.push({div:tag(cmd,id,name,cl),x,y,z})
 }
 function countdown(site,name,[x,z],y,until,total){
  const div=tag('walk:'+site,'clock',name,'irrigate resting timer-'+site)
  div.firstElementChild.innerHTML='<b></b>'
  tagList.push({div,x,y,z,until,total,name})
 }
 function flightList(now){
  if(!s.trackingAir)return ''
  const {air}=s,route=R.flight(s),wait=R.seconds(air.ready,now)
  const items=air.ready?btn('open:air',wait?'查看返航时间':'返航收货',wait?
   I('clock',23)+'<b data-arrival>'+wait+'s</b>':I('check',24)+'收货','arrival'):
   R.manifest(s).map(({id,have,need,packed,missing})=>{
    const label=R.names[id]+' · '+(packed?'已装箱':missing?'还缺 '+missing+' 份，去备货':'可装箱')
    return btn(missing?'supply:'+id:'open:air',label,I(id,25)+(packed?I('check',16):'<b>'+have+'/'+need+'</b>'),missing?'want':'enough')
   }).join('')
  return '<div class="flight-list" role="group" aria-label="'+route.name+'备货">'+ib('open:air','air',route.name+' [L]','',34)+items+ib('track','close','取消追踪','dismiss',20)+'</div>'
 }
 function overlayUI(){
  if(api.net?.guest){
   hud.innerHTML='<div class="top-left">'+prompt('open:party','friends','小队 [G]',api.net.notice,52)+btn('open:party','联机房间',word(api.net.code),'cash')+'</div><div class="top-right">'+prompt('net:like','heart','喜欢')+prompt('net:wave','paw','打招呼')+'</div><div class="belt">'+go('open:party','小队','friends','cream')+go('net:ready',api.net.ready?'取消':'就绪','check',api.net.ready?'sky':'lime',api.net.ready?'取消准备':'准备支援')+'</div>'
   for(let i=0;i<s.plots.length;i++)if(R.fieldVerb(s,i,Date.now())==='water'){
    const [x,z]=R.fieldPos(i)
    addTag('field:'+i,'water','帮忙浇水',x,.55,z,'irrigate')
   }
   ripeCode=code()
   return
  }
  const lv=R.rank(s),pct=(s.xp-R.xpToRank(lv-1))/(R.xpToRank(lv)-R.xpToRank(lv-1))
  const [quest,goal,num,max]=R.suggest(s)
  const qIcon={ripe:'sickle',soil:'hoe'}[goal]||goal
  const got=s.jobs.filter(i=>!R.lacking(s,R.jobs[i][2])).length
  const t=Date.now(),arrived=s.air.ready&&s.air.ready<=t,eggs=s.coopReady&&s.coopReady<=t
  const seeds=keys(R.crops).map((k,i)=>btn('seed:'+k,R.names[k]+' · '+R.crops[k].time+'s · '+(R.crops[k].cost?R.crops[k].cost+' 金币':'免费')+' ['+(i+1)+']',
    I(k,45)+`<b>${R.qty(s,k)}</b>`,'seed '+(s.selected===k?'sel':''))).join('')
  hud.innerHTML=`<div class="top-left">
    ${btn('open:hero','切换技能','<img src="manor/xiaoya.png" class="original-duck" alt="" draggable="false">'+`<span class="xp"><i style="width:${pct*100}%"></i></span><b>${lv}</b>`,'portrait')}
    ${meter()}</div>${flightList(t)}
   <div class="top-right">${prompt('open:map','map','地图 [M]')}${prompt('open:settings','settings','设置',false,36)}</div>
   <div class="actions-left">${btn('goal',quest,I(qIcon,34)+word(num+'/'+max)+I('arrow',19),'quest')}
    ${prompt('open:cart','cart','小镇订单 [O]',got>0||arrived||eggs)}
    ${prompt('open:mill','mill','磨坊',s.queue.some(q=>q.ready<=Date.now()))}
    ${api.net?prompt('open:party','friends','好友 [G]',api.net.notice):''}
   </div>
   <div class="actions-right">${prompt('walk:portal','portal','前往秘境 [P]',false,60)}${prompt('open:workshop','workshop','泡泡工坊') }${prompt('open:build','build','建造 [B]',!s.build.barn,48)}
    ${s.trackingAir?'':ib('open:air','air',arrived?'返航收货 [L]':'空运 [L]','game-icon air-shortcut',44,arrived?dot:'')}</div>
   <div class="belt">${ib('open:barn',s.build.barn?'barn':'bag','库存 [I]','storage',46,`<b>${R.occupied(s)}/${R.capacity(s)}</b>`)}
   <section>${seeds}</section>${ib('interact','paw','就近互动 [E]','context',42)}</div>
   <div class="tools">${ib('overview','map','庄园全景','mini glass',26)+btn('open:guide','庄园指南 [H]','?','mini glass')}${ib('cam','rotate','镜头复位 [R]','mini glass',26)}
   ${touchView?ib('jump','paw','跳跃','mini glass',26):''}</div>`
  if(full())hud.querySelector('.storage').classList.add('full')
  if(arrived)addTag('walk:air','air','返航收货 [L]',R.airfield[0],4.14,R.airfield[1],'site')
  else if(s.air.ready)countdown('air','气球返航',R.airfield,1.27,s.air.ready,R.flight(s).seconds*1000)
  if(eggs)addTag('walk:coop','egg','收鸡蛋 [C]',R.henhouse[0],1.64,R.henhouse[1],'ripe')
  else if(s.coopReady)countdown('coop','收鸡蛋',R.henhouse,1.84,s.coopReady,R.henDelay)
  if(s.queue.length){
   const site=farm.targets.find(p=>p.id==='mill')
   const q=s.queue.reduce((a,b)=>a.ready<=b.ready?a:b)
   if(site){
    const [x,z]=site.pos,front=[x+1.1,z+1.4]
    if(q.ready>t)countdown('mill',R.names[q.id]+'出炉',front,1.86,q.ready,R.products[q.id].time*1000)
    else addTag('walk:mill',q.id,'领取'+R.names[q.id],front[0],1.86,front[1],'site')
   }
  }
  for(let i=0;i<s.plots.length;i++)if(R.fullyGrown(s.plots[i],t)){
   const [x,z]=R.fieldPos(i)
   addTag('field:'+i,'sickle','收获'+R.names[s.plots[i].crop],x,s.plots[i].crop==='wheat'||s.plots[i].crop==='corn'?.94:.62,z,'ripe')
  }
  for(let i=0;i<s.plots.length;i++){
   const plot=s.plots[i]
   if(!plot?.crop||R.fullyGrown(plot,t))continue
   const [x,z]=R.fieldPos(i)
   const div=tag('field:'+i,'water',verbTip(s,i,t),'irrigate')
   tagList.push({x,y:plot.crop==='corn'?.67:.48,z,div,water:i})
  }
  if(s.build.house&&(R.wellWait(s,t)||s.plots.some((_,i)=>R.fieldVerb(s,i,t)==='water'))){
   const [x,z]=R.well
   const div=tag('walk:well','water','整片浇水','irrigate irrigate-well')
   tagList.push({x,y:2.01,z,div,water:'well'})
  }
  const next=R.suggest(s)[1]
  if(next==='barn'||next==='house'){
   const i=R.freeLot(s,next==='barn'?0:2)?next==='barn'?0:2:R.lots.findIndex((_,i)=>R.freeLot(s,i))
   if(i>=0){
    const [x,z]=R.lots[i]
    // The balloon stands in front of the first lot in the opening view.
    const [dx,y,dz]=i===0?[1.35,.56,-1.52]:[0,1.08,0]
    addTag('build:'+next,'build','建造'+R.buildings[next].name,x+dx,y,z+dz,'site')
   }
  }
  if(next==='soil'){
   const i=s.plots.findIndex((p,i)=>!p&&!keys(R.landPrice(i)).length)
   if(i>=0)addTag('field:'+i,'hoe','开垦',R.fieldPos(i)[0],.85,R.fieldPos(i)[1],'site')
  }
  const el=document.createElement('div')
  el.id='hover-field';el.className='floating-info';tags.append(el)
  lastAction='';ripeCode=code()
 }
 function planningUI(){
  const p=farm.planning
  hud.innerHTML=`<div class="top-left">${meter()}</div><div class="belt plan">
    ${ib('cancel','close','取消','orb',36)}${ib('rotate','rotate','旋转 [R]','orb',40)}
    ${btn('confirm','确认选址',I('check',34)+(p.move?'搬迁':'建造'),'cta lime')}</div>`
  R.lots.forEach(([x,z],i)=>{
   if(R.freeLot(s,i,p.id))addTag('lot:'+i,p.i===i?'check':'plus','地块 '+(i+1),x,p.i===i?4.65:.83,z,'site')
  })
 }
 let lastAction='',ripeCode=''
 const code=()=>{
  const t=Date.now()
  return s.plots.map((p,i)=>p?.crop?p.crop+R.fieldVerb(s,i,t):'-').join(',')+':'+s.queue.map(q=>Number(q.ready<=t)).join('')+':'+Number(!!api.net)+':'+Number(R.wellWait(s,t)>0)+':'+Number(s.air.ready>t)+':'+Number(s.coopReady>t)
 }
 function waterTick(t){
  const arrival=hud.querySelector('[data-arrival]')
  if(arrival)arrival.textContent=R.seconds(s.air.ready,t)+'s'
  for(const tag of tagList){
   const {div,water:i}=tag
   if(tag.until){
    const btn=div.firstElementChild,left=R.seconds(tag.until,t)
    btn.firstElementChild.textContent=left
    btn.dataset.tip=tag.name+' · '+left+'s';btn.ariaLabel=btn.dataset.tip
    btn.style.setProperty('--pct',Math.min(100,100*Math.max(0,tag.until-t)/tag.total)+'%')
    continue
   }
   if(i===undefined)continue
   const well=i==='well',field=well?null:s.plots[i]
   if(!well&&!field?.crop)continue
   const until=well?s.wellReady:Math.min(field.ready,field.nextWater||0)
   const wait=R.seconds(until,t),btn=div.firstElementChild
   const tip=well?(wait?'水井 · '+wait+'s':'整片浇水'):verbTip(s,i,t)
   btn.dataset.tip=tip;btn.ariaLabel=tip
   const mark=String(wait)
   if(div.dataset.wait!==mark){
    div.dataset.wait=mark
    div.classList.toggle('resting',!!wait)
    const isCrop=!well&&until===field.ready
    btn.innerHTML=wait?'<b>'+wait+'</b>':I('water',well?26:20)
    div.classList.toggle('growing',!!wait&&isCrop)
   }
   if(wait){
    const total=well?R.wellDelay:Math.min(R.waterDelay,field.ready-(field.nextWater-R.waterDelay))
    btn.style.setProperty('--pct',Math.min(100,100*(until-t)/Math.max(1,total))+'%')
   }
  }
  const label=panel.querySelector('[data-well]')
  if(label){
   const n=R.wellWait(s,t)
   label.textContent=n?n+'s':'全浇'
   label.parentElement.disabled=!!n
  }
 }
 function refresh(){
  tags.innerHTML='';tagList=[];lastAction='';hideTip()
  if(api.mode==='arena')api.arena.hud()
  else if(farm.planning)planningUI()
  else overlayUI()
  if(current)showSheet()
  if(api.mode==='farm')waterTick(Date.now())
 }
 function tick(time){
  if(api.mode==='arena')return api.arena.tickUI()
  if(time-lastTime>.3){
   lastTime=time
   if(!farm.planning&&code()!==ripeCode)refresh()
   waterTick(Date.now())
   if(current)for(const n of panel.querySelectorAll('[data-time]')){
    const left=R.seconds(+n.dataset.time,Date.now())+'s'
    if(n.textContent!==left)n.textContent=left
   }
  }
  tags.hidden=!!current||farm.showcasing
  $('toast').classList.toggle('scenic',farm.showcasing)
  if(current)return
  const duck=player.position
  const closeView=camera.position.distanceTo(duck)<8
  for(const {x,y,z,div} of tagList){
   const p=screen(x,y,z)
   const gutter=farm.planning?23:innerWidth<620?34:68
   const far=closeView&&!farm.planning&&Math.hypot(x-duck.x,z-duck.z)>3.5
   div.hidden=far||!p.visible||p.y<65||p.y>innerHeight-81||p.x<gutter||p.x>innerWidth-gutter
   div.style.transform=`translate3d(${p.x}px,${p.y}px,0) translate(-50%,-100%)`
  }
  if(farm.planning)return
  let next=farm.near()
  const context=hud.querySelector('.context')
  const t=Date.now(),hover=farm.hover
  if(context){
   let k=next?.id==='plot'?R.fieldVerb(s,next.i,t):iconId(next?.id)||'paw'
   if(k==='time')k='clock'
   const lab=next?.id==='plot'?verbTip(s,next.i,t):next?labels[next.id]||R.names[k]||'互动':'跳跃'
   context.dataset.tip=lab+' [E]';context.ariaLabel=lab
   if(k!==lastAction){context.innerHTML=I(k,41);lastAction=k}
  }
  const el=$('hover-field')
  if(!el)return
  const show=hover&&!farm.busy&&(hover.id==='plot'||hover.id!=='walk'&&!hover.hidden)
  el.hidden=!show
  if(show){
   const [x,z]=hover.pos,field=hover.id==='plot',p=screen(x,field?1.48:Math.min(3,hover.h||1.8),z)
   const title=field?verbTip(s,hover.i,t):hover.id==='tree'?(s.logs[hover.i]>t?'木材 · '+R.seconds(s.logs[hover.i],t)+'s':'木材 +3'):labels[hover.id]
   if(title&&el.textContent!==title)el.textContent=title
   el.style.transform=`translate(${p.x}px,${p.y}px) translate(-50%,-100%)`
  }
 }
 function run(cmd){
  if(!cmd)return
  const [op,k,f]=cmd.split(':')
  hideTip()
  if(api.mode==='arena')return api.arena.command(op,k)
  if(api.net?.guest&&!['field','close','open','net','hero'].includes(op))return open('party')
  if(op!=='seed')sound('tap')
  const action=(r,quiet=false)=>api.commit(r,null,quiet)
  switch(op){
   case 'open':return open(k)
   case 'fair':return api.fair?.seat(k)
   case 'hammer':
    if(!api.net?.connected&&!api.fair?.active&&current==='portal'){
     if(!api.save())return toast('请确认庄园已保存，再点星锤')
     location.assign('hammer.html')
    }
    return
   case 'photo':if(!api.fair?.busy())return api.photo.enter();return
   case 'close':return closeSheet()
   case 'seed':s.selected=k;api.save();refresh();sound('seed');return
   case 'interact':return farm.near()?farm.interact():jump()
   case 'jump':return jump()
   case 'overview':return farm.overview()
   case 'cam':closeSheet();farm.resetCam();return
   case 'goal':return farm.go(R.suggest(s)[1])
   case 'walk':closeSheet();return farm.go(k)
   case 'field':return farm.go(+k)
   case 'travel':return api.travel(k)
   case 'order':return action(R.order(s,+k))
   case 'supply':return supply(k)
   case 'track':s.trackingAir=!s.trackingAir;api.save();return refresh()
   case 'feed':if(action(R.feed(s))){closeSheet();sound('seed')}return
   case 'eggs':if(action(R.collectEggs(s)))sound('coin');return
   case 'pack':case 'unpack':if(action(R.pack(s,k,op==='unpack'),true))sound('seed');return
   case 'launch':if(action(R.dispatch(s),true)){closeSheet();farm.watchFlight();sound('start')}return
   case 'claim':{
    const r=R.unloadFlight(s)
    if(action(r)){
     closeSheet();sound('finish')
     const [x,z]=R.airfield
     burst(x,2,z,[0xf9c53e,0xffffff,0xff95aa],26)
     if(r.landmark){
      const route=R.flights[s.air.trips-1]
      toast(I(route.icon,32)+route.place+'　'+cost(s,r.reward,true),true)
      farm.showLandmark(s.air.trips)
     }
    }
    return
   }
   case 'hang':if(action(R.hangStars(s))){closeSheet();sound('up');farm.showLandmark(4)}return
   case 'sky':if(Object.hasOwn(R.skies,k)){s.sky=k;api.save();showSheet()}return
   case 'weather':if(Object.hasOwn(R.weatherTypes,k)){s.weather=k;api.save();showSheet()}return
   case 'sell':return action(R.sell(s,k,f==='all'?R.qty(s,k):1))
   case 'resource':if(k==='wood')return farm.go('wood');if(k==='gem')return farm.go('portal');return open('cart')
   case 'build':return open('build',k)
   case 'place':{
    const m=!s.build[k]&&R.missing(s,R.buildPrice(s,k))
    if(m)return toast(m)
    closeSheet();return farm.plan(k)
   }
   case 'lot':return farm.focus(+k)
   case 'expand':{const i=param;closeSheet();return farm.go(i,true)}
   case 'upgrade':if(action(R.upgrade(s,k))){farm.rebuild(k);sound('up')}return
   case 'confirm':return farm.endPlan(true)
   case 'rotate':return farm.rotate()
   case 'cancel':return farm.endPlan(false)
   case 'process':return action(R.processFood(s,k))
   case 'take':{
    const ok=action(R.takeFood(s,+k))
    if(ok)api.fair?.run?.count('mill')
    return ok
   }
   case 'water':if(farm.waterAll())closeSheet();return
   case 'toy':tab=k;return showSheet()
   case 'equip':case 'obtain':if(action(R.obtain(s,k,f)))sound('up');return
   case 'hero':s.hero=k;api.save();refresh();return
   case 'area':area=+k;return showSheet()
   case 'food':if(!s.bag[k])return toast('去磨坊做'+R.names[k]);food=food===k?'':k;return showSheet()
   case 'start':return api.play(area,food)
   case 'sound':s.sound=!s.sound;setMuted(!s.sound);mute(!s.sound);api.save();return showSheet()
   case 'quality':s.quality=!s.quality;resize(s.quality?1.6:1);api.save();return showSheet()
   case 'net':return api.net?.command(k,f)
  }
 }
 function hideTip(){clearTimeout(helpTime);clearTimeout(touchHold);tip.hidden=true}
 panel.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='room-code'&&!e.isComposing){e.preventDefault();run('net:join')}
  if(e.key!=='Tab')return
  const list=[...panel.querySelectorAll('button:enabled,input:enabled')].filter(el=>el.getClientRects().length)
  if(!list.length)return
  if(e.shiftKey?e.target===list[0]:e.target===list.at(-1)){
   e.preventDefault();(e.shiftKey?list.at(-1):list[0]).focus()
  }
 })
 function showTip(el){
  if(!el.isConnected||!el.dataset.tip)return
  const a=el.getBoundingClientRect()
  tip.textContent=el.dataset.tip;tip.hidden=false
  tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,a.left+(a.width-tip.offsetWidth)/2))+'px'
  tip.style.top=(a.top>tip.offsetHeight+19?a.top-tip.offsetHeight-10:a.bottom+9)+'px'
 }
 document.addEventListener('pointerover',e=>{
  const el=e.target.closest('[data-tip]')
  if(el&&e.pointerType!=='touch'){hideTip();helpTime=setTimeout(()=>showTip(el),410)}
 })
 document.addEventListener('pointerout',e=>{if(e.pointerType!=='touch'&&e.target.closest('[data-tip]'))hideTip()})
 document.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-tip]')
  hideTip()
  if(e.pointerType==='touch'&&el)touchHold=setTimeout(()=>{showTip(el);ignoreClick=performance.now()+1100},500)
 })
 document.addEventListener('pointerup',()=>clearTimeout(touchHold))
 document.addEventListener('click',e=>{
  if(e.target===overlay)return escape()
  const b=e.target.closest('[data-do]')
  if(!b||e.composedPath().some(node=>node.id==='fair'||node.id==='fair-run'))return
  if(performance.now()<ignoreClick){ignoreClick=0;return}
  run(b.dataset.do)
 })
 return {open,close:closeSheet,escape,tick,refresh,run,get opened(){return current},showSheet}
}
