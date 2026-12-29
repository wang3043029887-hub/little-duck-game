import {readLots,putLots,trinkets} from './lots.mjs'
// Each star belongs to one activity and one difficulty. Scores are personal bests,
// never a balance to spend. This state is independent of gifts, outfits and land.
export const fairKey='little-duck-fair-v1'
export const zones={town:'小镇',wild:'山野',farm:'庄园'}
export const levels=['轻松','熟手','高手']
export const games=[
 ['pairs','town','boutique','翻牌','绒绒的试衣盒','两张相同的饰品放在一起。翻错了也没关系，记住它们的位置。','方向键选牌，空格翻开。',['找齐 3 对','找齐 6 对','找齐 8 对']],
 ['drawer','town','home','收纳','小窝百宝屉','把所有盒子放进抽屉。可以转动、拖放，也能先点盒子，再点它左上方要放的位置。','数字键选盒，R 旋转，方向键移动，空格放下，Z 撤回。',['填满 3 × 3','填满 4 × 4','填满 5 × 5']],
 ['toss','town','bench','套圈','蜂蜜套圈摊','按住看弧线，拖动瞄准。金色小星标出落圈时玩具的位置，松手投圈。后排得分更高。','方向键瞄准，空格投圈。点靶心可回正。',['6 圈套中 2 个','6 圈套中 3 个','7 圈套中 4 个']],
 ['stove','town','bakery','松饼','麦麦的松饼摊','点锅倒面糊。指针进入绿区就翻面，再到绿区就装盘。选中客人想要的酱，再点熟饼交给他。','数字键操作锅，Q、W、E 选酱。等候中的客人不会离开。',['做好 2 份','双锅做好 4 份','三锅做好 6 份']],
 ['pipes','town','florist','引水','芽芽的水花园','从水滴出发，点水管旋转，让水流到每一朵花。接通的管子会变蓝。','方向键选管，空格顺转，R 逆转，Z 撤回。',['浇开 2 朵','浇开 3 朵','浇开 4 朵']],
 ['mail','town','post','送信','梨梨的小邮差','点上方头像走到邻居旁。看信封上的图案，挑出对方想要的那封信。可以自己安排路线。','数字键选邻居或信件。靠近时按 E 也能送。',['送到 2 封','送到 3 封','分两轮送 6 封']],
 ['seek','town','gate','寻宝','藏在麦芽街','找出藏在街边的彩蛋。点实物，或走到它旁边。点上方的图案可以看提示、去附近找。','方向键走，E 拾取，数字键看线索。',['找 3 枚','找 5 枚','找 7 枚']],
 ['slalom','wild','bank','穿门','小鸭船过彩门','沿河划船，穿过有星星的彩门。看上方箭头调整位置，错过可以倒划。','W 前进，S 后退，A、D 左右划。',['穿过 3 道门','穿过 5 道门','穿过 7 道门']],
 ['angler','wild','bank','鱼赛','鱼篓大丰收','等浮漂下沉再拉竿。按住收线，松开缓线，让指针留在绿区。钓到的鱼照常进图鉴。','F 抛竿，再按住或松开 F 控线。',['钓起 1 条','累计 45 厘米','累计 90 厘米']],
 ['swing','wild','swing','秋千','乘风小高手','小牙荡回低处时蹬一下，连着在绿区蹬腿。点早了，连击会重新开始。','空格蹬腿，等指针回来再按。',['连着 3 次','连着 5 次','连着 8 次']],
 ['petals','wild','grove','接花','追着花瓣跑','看花朵的落点，把花篮移过去。后面会有更快的落花。','按 1、2、3 或左右键换位置。',['接 5 朵','接 8 朵','接 12 朵']],
 ['echo','wild','peak','风铃','山风回声','记住亮起的次序，再依次敲响风铃。想再听一遍，点重播。','按 1、2、3 敲风铃。',['记住 3、4 声','记住 4、5、6 声','记住 5、6、7、8 声']],
 ['harvest','farm','farm','丰收','丰收接力','亲自收获作物、取回磨坊成品。只记这一轮的劳作，不扣库存。','点镰刀收获，点磨坊加工。',['收获 2 块田','收获 4 块田，取 1 份成品','收获 6 块田，取 2 份成品']],
 ['targets','farm','portal','靶场','泡泡飞靶场','把泡泡打在星靶上，放过小鸭。连续命中有加分，漏掉的靶子会补上。','鼠标点靶。方向键瞄准，空格发射。',['8 发中 4 次','12 发中 7 次','16 发中 11 次']]
].map(([id,zone,place,short,name,help,keys,goals],i)=>({id,zone,place,short,name,help,keys,goals,index:i}))
export const activity=id=>games.find(g=>g.id===id)
export const scenes=[['classic','原街',0],['flags','彩旗',0],['bloom','花雨',1],['glow','流萤',3],['snow','初雪',5],['stars','星河',9]]
export const rewards=[...scenes.filter(([, ,n])=>n),...trinkets.filter(t=>t.need).map(t=>[t.id,t.title,t.need])].sort((a,b)=>a[2]-b[2])
export const skies=[['day','晴昼'],['evening','晚霞'],['night','星夜'],['auto','自动']]
export function daylight(id,hour=new Date().getHours()){
 if(id!=='auto')return id
 return hour<6||hour>=20?'night':hour>=17?'evening':'day'
}
export const capped=n=>Number.isSafeInteger(n)&&n>0?Math.min(n,999999):0
export const medals=(s,id)=>s.best[id]?.filter(Boolean).length||0
export const earned=s=>games.reduce((a,g)=>a+medals(s,g.id),0)
export const complete=s=>games.filter(g=>medals(s,g.id)===3).length
// The itinerary is a view over the player's wins, so old games count,
// accomplishments can overlap and nobody has to pick a quest before playing.
export const trails=[
 ['丝带','风里的丝带','bow',['pairs','swing','targets'],'#b64859','#ffadb2'],
 ['果篮','满满一筐','berry',['drawer','petals','harvest'],'#398259','#9ddd85'],
 ['远航','船长的圈圈','boat',['toss','slalom','targets'],'#27789b','#7ed6ed'],
 ['午茶','蜂蜜小厨房','stove',['stove','angler','harvest'],'#bc602d','#ffb756'],
 ['花园','花开有声','flower',['pipes','echo','harvest'],'#975388','#dfabe4'],
 ['鱼信','小河来信','letter',['mail','angler','targets'],'#367e80','#83d4c8'],
 ['星光','树梢下的星','stars',['seek','swing','harvest'],'#6053a4','#b3acf8']
].map(([title,name,icon,ids,color,tint],index)=>({title,name,icon,ids,color,tint,index}))
export const trailCount=(s,t)=>t.ids.filter(id=>medals(s,id)).length
export const stamped=(s,t)=>trailCount(s,t)===t.ids.length
export const stamps=s=>trails.filter(t=>stamped(s,t))
export const suggestedTrail=s=>trails.filter(t=>!stamped(s,t)).sort((a,b)=>trailCount(s,b)-trailCount(s,a))[0]||trails[0]
export function readFair(raw){
 let data
 try{data=JSON.parse(raw)}catch{}
 const s={best:{},sky:'evening',scene:'flags',runs:0}
 for(const {id} of games){
  const row=data?.best?.[id]
  if(Array.isArray(row))s.best[id]=[0,1,2].map(i=>capped(row[i]))
 }
 s.runs=capped(data?.runs)
 if(skies.some(([id])=>id===data?.sky))s.sky=data.sky
 if(scenes.some(([id,,limit])=>id===data?.scene&&earned(s)>=limit))s.scene=data.scene
 s.lots=readLots(data?.lots,earned(s))
 return s
}
export function scoreRound(s,id,tier,value){
 if(!activity(id)||![0,1,2].includes(tier)||!capped(value))return null
 const row=s.best[id]??=[0,0,0],before=row[tier]
 row[tier]=Math.max(before,capped(value))
 s.runs=capped(s.runs+1)
 return {first:before===0,improved:row[tier]>before,before,now:row[tier],total:earned(s)}
}
export function shuffled(items,rng=Math.random){
 const a=[...items]
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export function parseInvite(raw){
 if(typeof raw!=='string')return
 const [id,level,extra]=raw.split('.')
 if(activity(id)&&['0','1','2'].includes(level)&&extra===undefined)return {id,tier:+level}
}
export function fairStore(storage,onChange=()=>{}){
 let state
 function latest(){try{return readFair(storage().getItem(fairKey))}catch{return readFair(null)}}
 function sync(){state=latest();onChange(state)}
 state=latest()
 function write(change){
  try{
   const db=storage(),next=readFair(db.getItem(fairKey))
   const outcome=change(next)
   if(!outcome)return null
   db.setItem(fairKey,JSON.stringify(next))
   state=next
   onChange(state)
   return outcome
  }catch{return null}
 }
 return {get data(){return state},sync,
  set(k,v){return write(s=>{
   if(k==='sky'&&skies.some(([id])=>id===v))s.sky=v
   else if(k==='scene'&&scenes.some(([id,,n])=>id===v&&earned(s)>=n))s.scene=v
   else return false
   return true
  })},
  place(original,draft){return write(s=>putLots(s,original,draft,earned(s)))},
  finish(id,tier,points){return write(s=>scoreRound(s,id,tier,points))}
 }
}
