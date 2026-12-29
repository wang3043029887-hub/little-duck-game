// Crop growth uses the wall clock, including time on the other maps.
export const slot='heya.manor.1'
export const waterDelay=12000,wellDelay=20000
export const waterWait=(p,t)=>p?.crop&&!fullyGrown(p,t)?seconds(Math.min(p.ready,p.nextWater||0),t):0
export const wellWait=(s,t)=>seconds(s.wellReady||0,t)
export const crops={
 wheat:{name:'小麦',cost:0,time:14,yield:3,value:3},
 carrot:{name:'胡萝卜',cost:2,time:26,yield:3,value:6},
 corn:{name:'玉米',cost:3,time:42,yield:4,value:7},
 berry:{name:'草莓',cost:5,time:64,yield:4,value:10}
}
export const products={
 bread:{name:'麦香面包',cost:{wheat:3},time:16,value:20,buff:'多 2 点体力'},
 jam:{name:'草莓果酱',cost:{berry:2,carrot:1},time:25,value:48,buff:'技能恢复更快'},
 soda:{name:'玉米汽水',cost:{corn:2,wheat:1},time:22,value:36,buff:'开局大招充满'}
}
export const goods={...crops,...products,egg:{name:'鲜鸡蛋',value:9}}
// The cart pays straight away. Air freight can be filled one crate at a
// time and brings back permanent scenery on each route's first visit.
export const flights=[
 {name:'麦穗街',place:'花灯小径',icon:'lantern',seconds:18,boxes:{carrot:2,bread:1},coin:54,wood:5},
 {name:'风铃湾',place:'彩旗栈桥',icon:'flags',seconds:28,boxes:{egg:2,corn:2,soda:1},coin:96,wood:7},
 {name:'蜜桃谷',place:'桃花庭院',icon:'blossom',seconds:40,boxes:{jam:1,bread:1,egg:2},coin:134,wood:9}
]
export const flight=s=>flights[s.air.trips%flights.length]
export function manifest(s){
 return Object.entries(flight(s).boxes).map(([id,need])=>{
  const packed=s.air.packed.includes(id),have=packed?need:Math.min(need,qty(s,id))
  return {id,need,have,packed,missing:need-have}
 })
}
export const henDelay=18000,feedCost={wheat:2},lay={egg:2}
export const starLightCost={gem:2,wood:4}
export const airfield=[-10.05,2.93],henhouse=[-2.22,7.78]
export const skies={day:'晴昼',sunset:'晚霞',night:'星夜',auto:'自动'}
export const weatherTypes={clear:'清风',rain:'细雨',snow:'初雪'}
export function daylight(mode,date=new Date()){
 if(mode!=='auto')return Object.hasOwn(skies,mode)?mode:'day'
 const h=date.getHours()
 return h<6||h>=20?'night':h>=17?'sunset':'day'
}
export const names=Object.fromEntries(Object.entries(goods).map(([k,g])=>[k,g.name]))
Object.assign(names,{coin:'金币',wood:'木材',gem:'星晶'})
export const buildings={
 barn:{name:'红枫仓库',verb:'仓库',costs:[{coin:45,wood:4},{coin:95,wood:6},{coin:180,wood:9,gem:2}],benefits:['收纳上限 60','收纳上限 120','收纳上限 240']},
 house:{name:'奶油小屋',verb:'回家',costs:[{coin:65,wood:6},{coin:150,wood:8},{coin:240,wood:12,gem:3}],benefits:['解锁整片浇水','新种的作物自动浇水','每块田多收 1 份']},
 mill:{name:'风车磨坊',verb:'加工',costs:[{}, {coin:70,wood:4},{coin:160,wood:8,gem:2}],benefits:['做点心 · 1 个工位','可同时加工 2 份','可同时加工 3 份']},
 workshop:{name:'泡泡工坊',verb:'工坊',costs:[{}, {coin:80,wood:5},{coin:155,wood:7,gem:2}],benefits:['制作泡泡装备','制作少用 2 份原料','泡泡威力提升 15%']}
}
export const heroes={
 dash:{name:'小牙',role:'突进',color:'#ffbd45',passive:'脚步轻快，跑得更快',skill:'飞扑',desc:'向前冲刺，推开沿途果冻',cd:4,ult:'金羽旋风',big:'卷起旋风，迸出三圈金羽'},
 bloom:{name:'芽芽',role:'治愈',color:'#87d189',passive:'每清一波，回复 2 点体力',skill:'花田',desc:'开出一片花田，持续回复体力',cd:9,ult:'向日葵',big:'召来向日葵帮手，自动发射花种'},
 frost:{name:'冰团',role:'控场',color:'#78c9f0',passive:'泡泡自带短暂减速',skill:'雪花圈',desc:'用脚下的冰圈冻住附近果冻',cd:6,ult:'冰糖雨',big:'全场降下冰糖，冻住所有果冻'}
}
export const toys={
 pop:{name:'啵啵豆',style:'轻巧 · 点发',note:'轻点一下，弹出水滴泡泡',color:0x44ded2,power:25,wait:.32,zoom:1.65},
 soda:{name:'汽水鸭',style:'连发 · 追逐',note:'按住不放，喷出一串汽水泡',color:0xffb043,power:12,wait:.115,zoom:1.85,buy:65,make:{wheat:5,carrot:2}},
 star:{name:'星星镜',style:'蓄力 · 远望',note:'按住聚星，松开绽放一片星光',color:0xe699ff,power:105,wait:.62,zoom:3.25,buy:110,make:{berry:4,corn:4}}
}
export const lands=[
 {name:'云朵牧场',tip:'穿过泡泡雨，找到果冻王',gem:2,coin:42,scale:1},
 {name:'蜜桃暮湾',tip:'跃过涟漪，拦住分裂果冻',gem:4,coin:78,scale:1.42},
 {name:'极光浮岛',tip:'躲开星雨，迎战双王',gem:7,coin:130,scale:1.84}
]
export const lots=[[-12.25,-1.25],[-12.25,-10.2],[-4.15,-10.2],[11.55,-10.2],[8.95,-1.45],[-12.25,7.15]]
export const trees=[[-8.1,8.52],[10.45,7.52],[14.24,-4.38],[-16.12,-5.25],[-3.9,12.34],[6.6,11.95]]
export const portal=[3.15,-10.1],wagon=[6.65,4.65],well=[-5.85,6.7],wild=[-16.18,-11.91]
export const fieldPos=i=>[-6+2*(i%5),-3+2*Math.floor(i/5)]
export const landPrice=i=>(i%5===0||i%5===4)?{coin:14,wood:1}:{}
export const jobs=[
 ['绒绒','早餐篮',{wheat:3,carrot:2},34,3],['麦麦','新麦上市',{wheat:5},25,2],['梨梨','郊游午餐',{bread:1,carrot:2},48,4],
 ['绒绒','春日花市',{berry:3,corn:2},65,4],['麦麦','甜点拼盘',{jam:1,bread:1},90,6],['梨梨','河岸野餐',{soda:1,carrot:2},72,5],
 ['麦麦','金黄玉米',{corn:4},44,3],['绒绒','草莓派对',{berry:4},57,4],['梨梨','小镇集市',{bread:2,jam:1,soda:1},175,9],
 ['绒绒','蛋花汤',{egg:2,corn:1},35,3],['麦麦','麦香蛋卷',{egg:2,wheat:3},39,3],['梨梨','晨光拼盘',{egg:2,bread:1,berry:2},82,5]
]
export const qty=(s,k)=>s.bag[k]||0
export const occupied=s=>Object.keys(goods).reduce((a,k)=>a+qty(s,k),0)
export const level=(s,id)=>s.build[id]?.level||0
export const capacity=s=>[24,60,120,240][level(s,'barn')]
export const rank=s=>1+Math.floor(Math.sqrt(s.xp/45))
export const xpToRank=n=>45*n*n
export const fullyGrown=(p,t)=>!!p?.crop&&p.ready<=t
export const stage=(p,t)=>!p?.crop?0:fullyGrown(p,t)?3:t-p.sown>=(p.ready-p.sown)*.45?2:1
export const seconds=(ready,t)=>Math.max(0,Math.ceil((ready-t)/1000))
const has=(dict,k)=>Object.hasOwn(dict,k)
const inRange=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const count=(n,max=99999999)=>inRange(n,0,max)?n:0
const pick=(dict,id,alt)=>has(dict,id)?id:alt
const at=i=>({lot:i,level:1,rot:0})
const newPlot=(id,ready,wet=false)=>({crop:id,sown:ready-crops[id].time*1000,ready,wet,nextWater:0})
export function fresh(t=Date.now()){
 const plots=Array(20).fill(null)
 for(const i of [1,2,3,6,7,8,11,12,13,16])plots[i]={}
 for(const i of [1,2,6])plots[i]=newPlot('wheat',t-1000)
 plots[3]=newPlot('berry',t+25000)
 plots[7]=newPlot('corn',t+18000)
 plots[8]=newPlot('carrot',t-500)
 plots[11]=newPlot('carrot',t+19000)
 return {bag:{coin:90,wood:6,gem:0},wellReady:0,coopReady:0,air:{trips:0,packed:[],ready:0},trackingAir:false,sky:'day',weather:'clear',starLight:false,
 xp:0,plots,build:{mill:at(1),workshop:at(4)},logs:trees.map(()=>0),
 jobs:[0,1,2],queue:[],selected:'wheat',hero:'dash',toy:'pop',owned:['pop'],harvest:0,cleared:0,runs:0,
 delivered:0,crafted:0,unlocked:0,record:[0,0,0],sound:true,quality:true,seen:false,view:'third',v:1}
}
export function restore(raw,t=Date.now()){
 let d
 try{d=JSON.parse(raw)}catch{}
 if(d?.v!==1||!Array.isArray(d.plots)||d.plots.length!==20||!d.bag||!d.build)return fresh(t)
 const s=fresh(t)
 for(const k of Object.keys(names))s.bag[k]=count(d.bag[k])
 for(const k of ['xp','harvest','cleared','runs','delivered','crafted'])s[k]=count(d[k])
 s.wellReady=Math.min(t+wellDelay,count(d.wellReady,1e14))
 s.coopReady=Math.min(t+henDelay,count(d.coopReady,1e14))
 s.sky=pick(skies,d.sky,'day')
 s.weather=pick(weatherTypes,d.weather,'clear')
 s.air.trips=count(d.air?.trips)
 s.trackingAir=d.trackingAir===true
 s.starLight=d.starLight===true&&s.air.trips>=flights.length
 const route=flight(s),ids=Object.keys(route.boxes)
 if(Array.isArray(d.air?.packed))s.air.packed=ids.filter(id=>d.air.packed.includes(id))
 if(s.air.packed.length===ids.length)s.air.ready=Math.min(t+route.seconds*1000,count(d.air?.ready,1e14))
 s.unlocked=count(d.unlocked,lands.length)
 s.record=s.record.map((_,i)=>count(d.record?.[i]))
 s.logs=trees.map((_,i)=>Math.min(t+55000,count(d.logs?.[i],1e14)))
 s.plots=d.plots.map(p=>!p?null:has(crops,p.crop)&&Number.isFinite(p.ready)&&Number.isFinite(p.sown)?
 {crop:p.crop,ready:Math.min(t+100000,p.ready),sown:p.sown,wet:!!p.wet,nextWater:Math.min(t+waterDelay,count(p.nextWater,1e14))}:{})
 const used=new Set()
 s.build={}
 for(const k of ['mill','workshop','house','barn']){
  const b=d.build[k]
  if(!b||!inRange(b.lot,0,lots.length-1)||used.has(b.lot))continue
  s.build[k]={level:count(b.level,3)||1,rot:count(b.rot,3),lot:b.lot}
  used.add(b.lot)
 }
 for(const k of ['mill','workshop'])if(!s.build[k]){
  const i=lots.findIndex((_,i)=>!used.has(i));used.add(i);s.build[k]=at(i)
 }
 s.jobs=s.jobs.map((id,i)=>inRange(d.jobs?.[i],0,jobs.length-1)?d.jobs[i]:id)
 if(Array.isArray(d.queue))s.queue=d.queue.filter(q=>q&&has(products,q.id)&&Number.isFinite(q.ready)).slice(0,3).map(q=>({id:q.id,ready:Math.min(t+40000,q.ready)}))
 s.hero=pick(heroes,d.hero,'dash')
 s.selected=pick(crops,d.selected,'wheat')
 s.owned=Object.keys(toys).filter(id=>id==='pop'||Array.isArray(d.owned)&&d.owned.includes(id))
 s.toy=s.owned.includes(d.toy)?d.toy:'pop'
 s.sound=d.sound!==false;s.seen=d.seen===true;s.view=d.view==='first'?'first':'third'
 s.quality=d.quality!==false
 return s
}
export const lacking=(s,cost)=>Object.entries(cost).find(([k,n])=>qty(s,k)<n)
export function missing(s,cost){
 const m=lacking(s,cost)
 return m?`还差 ${m[1]-qty(s,m[0])} ${names[m[0]]}`:''
}
export const buildPrice=(s,id)=>buildings[id].costs[level(s,id)]
export const recipe=(s,id)=>Object.fromEntries(Object.entries(toys[id].make||{}).map(([k,n])=>[k,Math.max(1,n-(level(s,'workshop')>1?1:0))]))
export const freeLot=(s,i,except)=>inRange(i,0,lots.length-1)&&!Object.entries(s.build).some(([k,b])=>k!==except&&b.lot===i)
export function suggest(s){
 if(s.harvest<2)return ['收获两块田','ripe',s.harvest,2]
 if(!level(s,'barn'))return ['建第一座仓库','barn',0,1]
 if(!s.delivered)return ['交一单农货','cart',0,1]
 if(s.plots.filter(Boolean).length===10)return ['开垦一块新地','soil',0,1]
 if(s.owned.length<2)return ['添一件泡泡装备','workshop',0,1]
 if(!s.cleared)return ['通关云朵牧场','portal',0,1]
 if(!level(s,'house'))return ['盖一间自己的小屋','house',0,1]
 if(!s.crafted)return ['在风车磨坊加工','mill',0,1]
 if(!s.air.trips)return ['送出第一趟空运','air',s.air.packed.length,2]
 if(s.unlocked<3)return ['通关'+lands[s.unlocked].name,'portal',s.unlocked,3]
 if(s.air.trips<flights.length)return ['点亮三处庄园风景','air',s.air.trips,flights.length]
 if(!s.starLight)return ['挂起星晶灯','air',0,1]
 if(level(s,'house')<3)return ['升级奶油小屋','house',level(s,'house'),3]
 if(s.plots.some(p=>!p))return ['开垦整座庄园','soil',s.plots.filter(Boolean).length,20]
 return ['接一单新生意','cart',s.delivered%3,3]
}
const fail=(msg)=>({ok:false,msg})
const success=(msg,more={})=>({ok:true,msg,...more})
function transact(s,price,reward,xp,msg){
 const m=missing(s,price)
 if(m)return fail(m)
 const delta=Object.keys(goods).reduce((a,k)=>a+(reward[k]||0)-(price[k]||0),0)
 if(delta>0&&occupied(s)+delta>capacity(s))return fail('装不下了，先出货或扩仓')
 for(const [k,n] of Object.entries(price))s.bag[k]=qty(s,k)-n
 for(const [k,n] of Object.entries(reward))s.bag[k]=qty(s,k)+n
 s.xp+=xp
 return success(msg,{reward,xp})
}
export function fieldVerb(s,i,t){
 const p=s.plots[i]
 return !p?'hoe':!p.crop?'seed':fullyGrown(p,t)?'sickle':waterWait(p,t)?'time':'water'
}
export function farm(s,i,t=Date.now(),selected=s.selected,expected){
 if(!inRange(i,0,s.plots.length-1)||!has(crops,selected))return fail('地块无效')
 const p=s.plots[i],verb=fieldVerb(s,i,t)
 if(expected&&expected!==verb)return fail('地块已变化')
 if(verb==='hoe'){
  const r=transact(s,landPrice(i),{},5,'开垦')
  if(r.ok)s.plots[i]={}
  return r
 }
 if(verb==='seed'){
  const c=crops[selected],wet=level(s,'house')>=2
  const r=transact(s,{coin:c.cost},{},1,'播种')
  if(r.ok)s.plots[i]={crop:selected,sown:t,ready:t+c.time*(wet?520:1000),wet,nextWater:wet?t+waterDelay:0}
  return r
 }
 if(verb==='sickle'){
  const n=crops[p.crop].yield+(level(s,'house')===3?1:0)
  const r=transact(s,{},{[p.crop]:n},4,'收获')
  if(r.ok){s.plots[i]={};s.harvest++}
  return r
 }
 if(verb==='water'){
  const previous=p.ready
  p.wet=true;p.nextWater=t+waterDelay
  p.ready=t+Math.round((p.ready-t)*.52)
  return success('浇水',{saved:Math.round((previous-p.ready)/1000)})
 }
 return fail(`${names[p.crop]} · ${seconds(p.ready,t)} 秒成熟`)
}
export function sprinkle(s,t=Date.now()){
 if(!s.build.house)return fail('先盖一间小屋')
 const watered=[]
 if(wellWait(s,t))return fail(`水井 · ${wellWait(s,t)}s`)
 for(let i=0;i<s.plots.length;i++)if(fieldVerb(s,i,t)==='water'){
  farm(s,i,t,s.selected,'water');watered.push(i)
 }
 if(!watered.length)return fail('暂时没有缺水的作物')
 s.wellReady=t+wellDelay
 return success(`浇水 × ${watered.length}`,{watered})
}
export function chop(s,i,t=Date.now()){
 if(!inRange(i,0,trees.length-1))return fail('木材')
 if(s.logs[i]>t)return fail(`再等 ${seconds(s.logs[i],t)} 秒`)
 s.logs[i]=t+32000
 return transact(s,{},{wood:3},2,'收集')
}
export function place(s,id,lot,rot=0,move=false){
 if(!has(buildings,id)||!inRange(rot,0,3)||!freeLot(s,lot,id))return fail('请换一块空地')
 if(move!==Boolean(s.build[id]))return fail('检查建筑')
 const r=transact(s,move?{}:buildPrice(s,id),{},move?0:14,move?'搬迁':'建成')
 if(r.ok)s.build[id]={lot,rot,level:level(s,id)||1}
 return r
}
export function upgrade(s,id){
 if(!has(buildings,id)||!s.build[id]||!buildPrice(s,id))return fail('已满级')
 const r=transact(s,buildPrice(s,id),{},20,'升级')
 if(r.ok)s.build[id].level++
 return r
}
export function sell(s,k,n){
 if(!has(goods,k)||!inRange(n,1,qty(s,k)))return fail('库存不足')
 return transact(s,{[k]:n},{coin:n*goods[k].value},n,'出售')
}
export function order(s,i){
 if(!inRange(i,0,s.jobs.length-1))return fail('订单无效')
 const [,,cost,coin,wood]=jobs[s.jobs[i]]
 const r=transact(s,cost,{coin,wood},12,'交货')
 if(r.ok){
  s.delivered++
  let n=(s.jobs[i]+3)%jobs.length
  while(s.jobs.includes(n))n=(n+1)%jobs.length
  s.jobs[i]=n
 }
 return r
}
export function processFood(s,k,t=Date.now()){
 if(!has(products,k))return fail('配方无效')
 if(s.queue.length>=level(s,'mill'))return fail('工位已满')
 const p=products[k],r=transact(s,p.cost,{},1,'加工中')
 if(r.ok)s.queue.push({id:k,ready:t+p.time*1000})
 return r
}
export function takeFood(s,i,t=Date.now()){
 const q=s.queue[i]
 if(!q||t<q.ready)return fail('还在加工')
 const r=transact(s,{},{[q.id]:1},6,'加工完成')
 if(r.ok){s.queue.splice(i,1);s.crafted++}
 return r
}
export function feed(s,t=Date.now()){
 if(s.coopReady)return fail(s.coopReady<=t?'先收鸡蛋':'小鸡在吃麦子')
 const r=transact(s,feedCost,{},1,'开饭啦')
 if(r.ok)s.coopReady=t+henDelay
 return r
}
export function collectEggs(s,t=Date.now()){
 if(!s.coopReady||t<s.coopReady)return fail('还没有鸡蛋')
 const r=transact(s,{},lay,5,'收蛋')
 if(r.ok)s.coopReady=0
 return r
}
export const readyToFly=s=>Object.keys(flight(s).boxes).every(id=>s.air.packed.includes(id))
export function pack(s,id,unload=false){
 const {air}=s,{boxes}=flight(s)
 if(air.ready||!has(boxes,id))return fail('这趟不能改动')
 if(air.packed.includes(id)!==unload)return fail(unload?'箱子是空的':'已经装好')
 const cargo={[id]:boxes[id]}
 const r=unload?transact(s,{},cargo,0,'取出'):transact(s,cargo,{},0,'装箱')
 if(r.ok)air.packed=unload?air.packed.filter(k=>k!==id):air.packed.concat(id)
 return r
}
export function dispatch(s,t=Date.now()){
 if(s.air.ready)return fail('已经起飞')
 if(!readyToFly(s))return fail('还有空箱')
 s.air.ready=t+flight(s).seconds*1000
 return success('出发去'+flight(s).name)
}
export function unloadFlight(s,t=Date.now()){
 const {air}=s,{coin,wood,place}=flight(s)
 if(!air.ready||t<air.ready)return fail('还没返航')
 const xp=16+air.trips%flights.length*6
 const r=transact(s,{},{coin,wood},xp,'空运抵达')
 if(r.ok){
  if(air.trips<flights.length)r.landmark=place
  s.air={trips:air.trips+1,packed:[],ready:0}
  s.trackingAir=false
 }
 return r
}
export function hangStars(s){
 if(s.starLight||s.air.trips<flights.length)return fail('先走遍三条航线')
 const r=transact(s,starLightCost,{},20,'星晶灯亮啦')
 if(r.ok)s.starLight=true
 return r
}
export function obtain(s,id,mode){
 if(!has(toys,id))return fail('找不到装备')
 if(s.owned.includes(id)){s.toy=id;return success('已装备')}
 if(!['buy','make'].includes(mode))return fail('尚未解锁')
 const r=transact(s,mode==='buy'?{coin:toys[id].buy}:recipe(s,id),{},12,'已装备')
 if(r.ok){s.toy=id;s.owned.push(id)}
 return r
}
export function enter(s,area,food){
 if(!inRange(area,0,lands.length-1)||area>s.unlocked||food&&!has(products,food))return fail('请先通关上一座岛')
 const r=transact(s,food?{[food]:1}:{},{},0,'出发')
 if(r.ok)s.runs++
 return r
}
// Consume the ephemeral ticket once. Reopening the result panel cannot yield another chest.
export function finish(s,ticket,won,elapsed){
 if(ticket.claimed||!inRange(ticket.area,0,lands.length-1))return fail('已结算')
 ticket.claimed=true
 if(!won)return success('下次再来')
 const i=ticket.area,{gem,coin}=lands[i]
 s.cleared++
 s.unlocked=Math.max(s.unlocked,i+1)
 s.record[i]=Math.min(s.record[i]||Infinity,Math.max(1,Math.round(elapsed)))
 return transact(s,{},{gem,coin,wood:4},30,'通关')
}
