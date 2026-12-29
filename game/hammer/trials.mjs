// All worlds, weapons and records here belong to the local star-hammer trial.
// Nothing consumes the estate's inventory or alters adventure progression.
export const stages=[
 {id:'oak',name:'蜜风果园',boss:'橡果大王',tip:'沿着箭头冲锋时往两侧闪。它撞停后，留一锤敲开栗壳。',
  hp:935,guard:91,tint:'#427c6e',light:'#b0e9af',waves:[['bud','bud'],['bud','ram','bud']],
  plans:[['rush','pound','seeds','pound'],['double','seeds','quake','rush','pound']]},
 {id:'coral',name:'桃霞浅湾',boss:'蜜桃蟹将',tip:'躲开大钳夹出的两条直线。波纹扩开时迎着它闪，能钻回蟹将身边。',
  hp:1130,guard:111,tint:'#466f84',light:'#ffb0a0',waves:[['bud','bee','bud'],['bee','ram','bud','bee']],
  plans:[['pinch','quake','pound','rush'],['claws','pinch','ripple','rush','pound']]},
 {id:'luna',name:'月灯云顶',boss:'月冕夜枭',tip:'落星会追着脚步依次落下。避开最后一颗再反打，留意半血后的第二道波纹。',
  hp:1370,guard:133,tint:'#68638f',light:'#d6b9ff',waves:[['ram','bee','bud'],['ram','ram','bud','bee']],
  plans:[['rain','rush','quake','fan'],['rain','double','ripple','fan','pound']]}
]
// Optional one-on-one encounters. Old island, drill and relay tuning is independent.
export const elites=[
 {id:'lily',boss:'铃兰卫士',hp:715,guard:89,r:.824,
  tip:'花心先落，外圈的花瓣慢半拍。先走出中心的小圆，再往圆心闪回来。',
  plans:[['bloom','vine','pound','rush'],['vine','bloom','quake','pound']]},
 {id:'tide',boss:'潮汐蜂后',hp:835,guard:107,r:.797,
  tip:'浪线会错开两次。站进第一排的空隙，等它过去再往旁边走半格。',
  plans:[['tide','surge','rush','pound'],['surge','tide','fan','quake']]},
 {id:'aries',boss:'星环角兽',hp:982,guard:119,r:.898,
  tip:'两次十字星轨相差半个直角。斜着离开交点，再走回第一道线。',
  plans:[['axes','orbit','rush','pound'],['orbit','axes','double','pound']]}
]
export const opponent=(stage,mode)=>mode==='elite'?elites[stage]:stages[stage]
export const difficulties=[
 {name:'轻松',hp:9,life:.78,tell:1.35,rest:1.2,damage:1},
 {name:'标准',hp:7,life:1,tell:1,rest:1,damage:1},
 {name:'高手',hp:6,life:1.24,tell:.86,rest:.86,damage:1}
]
export const styles=[['journey','闯关'],['boss','首领'],['elite','精英'],['relay','连战'],['drill','练习']]
export const restHearts=[2,1,0]
export const drills=[['coach','陪练'],['still','木桩'],['phase','半血']]
export const lessons=[
 {id:'sweep',name:'回旋',keys:['light','light','light']},
 {id:'rush',name:'追击',keys:['light','heavy']},
 {id:'nova',name:'星落',keys:['light','light','heavy']},
 {id:'counter',name:'闪击',keys:['dash','light']},
 {id:'comet',name:'彗星锤',keys:['comet']}
]
export const gifts=[
 {id:'strong',name:'重锤',hint:'重击与回旋伤害 +45%'},
 {id:'pie',name:'果派',hint:'多两颗心，立刻补满'},
 {id:'feather',name:'轻羽',hint:'闪避恢复快 35%，反击时间延长'},
 {id:'star',name:'星火',hint:'星能立刻充满，积攒速度翻倍'},
 {id:'shock',name:'破甲',hint:'失衡积累翻倍，破绽多一秒'},
 {id:'bell',name:'回响',hint:'每次完美闪避回一颗心'}
]
export const finishes=[
 ['暖阳',0xffb22b,0xd64f36],['嫩叶',0x75e1aa,0x167b73],['蜜桃',0xff95a3,0xce486d],['月光',0xb3adff,0x574593],
 ['极光',0x70f0df,0x904ce0],['星珀',0xffbc62,0x305d69]
]
export const trialKey='little-duck-hammer-v1'
export const stageKey=(index,mode,level)=>mode==='relay'?'relay-'+level:opponent(index,mode).id+'-'+mode+'-'+level
const modes=['journey','boss','relay','elite']
export const eliteCount=log=>elites.filter(({id})=>Object.keys(log.medals).some(k=>k.startsWith(id+'-elite-'))).length
const bounded=(value,limit=999999)=>Number.isSafeInteger(value)&&value>=0?Math.min(limit,value):0
export function readLog(raw){
 let json
 try{json=JSON.parse(raw)}catch{}
 const log={medals:{},paint:0}
 for(const [i] of stages.entries())for(const mode of modes)for(const [d] of difficulties.entries()){
  if(mode==='relay'&&i)continue
  const key=stageKey(i,mode,d),r=json?.medals?.[key]
  if(!r||!bounded(r.tenths)||!bounded(r.wins))continue
  log.medals[key]={wins:bounded(r.wins),tenths:bounded(r.tenths),chain:bounded(r.chain),perfect:bounded(r.perfect)}
 }
 const paint=bounded(json?.paint)
 if(canUse(log,paint))log.paint=paint
 return log
}
export function canUse(log,paint){
 if(paint===0)return true
 if(!Number.isInteger(paint)||paint<1||paint>=finishes.length)return false
 if(paint===5)return eliteCount(log)===elites.length
 return Object.keys(log.medals).some(k=>k.startsWith('relay-')||!!stages[paint-1]&&k.startsWith(stages[paint-1].id+'-'))
}
export function stars(result){
 return result?1+Number(result.chain>=8)+Number(result.perfect>0):0
}
export function record(log,outcome){
 const {stage,level,mode,won,seconds,chain,perfect}=outcome
 if(!won||!stages[stage]||!difficulties[level]||!modes.includes(mode)||!Number.isFinite(seconds)||seconds<0)return
 const key=stageKey(stage,mode,level),old=log.medals[key],tenths=Math.max(1,bounded(Math.round(seconds*10)))
 if(mode==='relay'&&stage!==stages.length-1)return
 const color=mode==='elite'?5:mode==='relay'?4:stage+1
 const locked=!canUse(log,color)
 const next=log.medals[key]={
  wins:bounded((old?.wins||0)+1),tenths:Math.min(old?.tenths??Infinity,tenths),
  chain:Math.max(old?.chain||0,bounded(chain)),perfect:Math.max(old?.perfect||0,bounded(perfect))
 }
 return {next,faster:!!old&&tenths<old.tenths,unlocked:locked&&canUse(log,color),color,eliteWins:eliteCount(log)}
}
export function trialBook(access=()=>localStorage){
 let current
 const read=()=>readLog(access().getItem(trialKey))
 function refresh(){try{current=read()}catch{current??=readLog(null)}}
 function update(edit){
  try{
   const next=read(),result=edit(next)
   if(!result)return null
   access().setItem(trialKey,JSON.stringify(next))
   current=next
   return result
  }catch{return null}
 }
 refresh()
 return {get data(){return current},refresh,win:outcome=>update(log=>record(log,outcome)),
  paint:id=>update(log=>{if(!canUse(log,id))return false;log.paint=id;return true})}
}
