import {fishTypes} from './wild-play.mjs?v=1'
import {readLife,lifeKey} from './town-life.mjs'

// Chapters are independent. The book is a set of invitations, never an unlock gate.
export const chapters=[
  {id:'town',name:'小镇',title:'麦芽街的晚霞',line:'一口甜甜的蛋糕，一束花，还有一封回信。',tasks:[
    {id:'cake',place:'bakery',name:'烤一只小蛋糕',note:'在烘焙屋拌面糊、烘烤，再完成装饰。',icon:'berry'},
    {id:'flowers',place:'florist',name:'扎一束花',note:'到花房选花，给花束系上喜欢的丝带。',icon:'tulip'},
    {id:'mail',place:'post',name:'给邻居捎一份礼物',note:'把蛋糕或花束寄出去，读一读回信。',icon:'letter'}]},
  {id:'river',name:'草坪',title:'小鸭河的午后',line:'荡到风里，划过小桥，看水里一闪一闪的鳞。',tasks:[
    {id:'swing',place:'swing',name:'把秋千荡高一点',note:'E 坐上秋千，指针回到绿区时蹬腿 3 次。',icon:'swing'},
    {id:'boat',place:'bank',name:'坐小鸭船兜风',note:'在钓鱼湾按 E 上船，沿河划出 3 米。',icon:'boat'},
    {id:'fish',place:'bank',name:'和小河的鱼打招呼',note:'在河边按 F 抛竿，收放鱼线钓到一条鱼。',icon:'fish'}]},
  {id:'hill',name:'山野',title:'山巅的风铃',line:'带回一瓣桃花、一抹湖蓝，还有山顶的风。',tasks:[
    {id:'peach',place:'grove',name:'接住桃花雨',note:'到桃花谷移动花篮，接住 5 朵桃花。',icon:'peach',prize:'桃花糖'},
    {id:'pond',place:'pool',name:'寻找山泉里的鱼',note:'到听泉潭按 F，钓起一条山里的鱼。',icon:'drop',prize:'晴空蓝丝带'},
    {id:'bells',place:'peak',name:'和山风合奏',note:'在风铃山听一段旋律，按亮起的顺序敲响风铃。',icon:'chime',prize:'风铃糖'}]}
]
export const tasks=chapters.flatMap(c=>c.tasks)
export const taskFor=id=>tasks.find(t=>t.id===id)
export const taskPage=id=>chapters.findIndex(c=>c.tasks.some(t=>t.id===id))
export const bookKey='little-duck-outing-v1'
export const unlocked=(state,id)=>state.stamps.includes(id)
export const chapterDone=(state,index)=>!!chapters[index]?.tasks.every(t=>unlocked(state,t.id))
export const nextPage=state=>Math.max(0,chapters.findIndex((c,i)=>!chapterDone(state,i)))
export const allDone=state=>tasks.every(t=>unlocked(state,t.id))
export const matChoices=state=>chapterDone(state,0)?4:3
export const hasTopping=(state,k)=>k<5 || (k===5&&unlocked(state,'peach')) ||
  (k===6&&unlocked(state,'bells')) || (k===7&&chapterDone(state,1))
export function readBook(raw,life){
  let src
  try{src=JSON.parse(raw)}catch{}
  const data={stamps:[],fish:[],swings:0,bestStreak:0,petals:0,songs:0,seen:false}
  if(Array.isArray(src?.stamps))data.stamps=tasks.map(t=>t.id).filter(id=>src.stamps.includes(id))
  const count=n=>Number.isSafeInteger(n)&&n>0?Math.min(999999,n):0
  for(const k of ['swings','bestStreak','petals','songs'])data[k]=count(src?.[k])
  data.seen=src?.seen===true
  data.fish=fishTypes.map((f,i)=>{
    const record=src?.fish?.[i],best=count(record?.best)
    return best>=f.size&&best<=f.size+12 && count(record?.count)?
      {count:count(record.count),best}:{count:0,best:0}
  })
  if(life){
    // Recognise work done in earlier local versions, even the gifts already sent.
    const gifts=[life.cake,life.flowers,...life.extras,...life.letters.map(l=>l.gift)]
    for(const type of ['cake','flowers'])if(gifts.some(g=>g?.type===type))stamp(data,type)
    if(life.letters.length)stamp(data,'mail')
  }
  data.star=src?.star===true && allDone(data)
  return data
}
export function stamp(data,id){
  const entry=taskFor(id)
  if(!entry||unlocked(data,id))return null
  data.stamps.push(id)
  const index=taskPage(id),finished=chapterDone(data,index)
  const prize=entry.prize||(finished?['蜂蜜格桌垫','小鱼糖',''][index]:'')
  return {entry,index,finished,prize,full:allDone(data)}
}
export function record(data,id,info={}){
  if(id==='swing'){
    data.swings++
    data.bestStreak=Math.max(data.bestStreak,Math.max(0,Math.trunc(info.streak)||0))
    if(data.swings<3)return null
  }else if(id==='fish'||id==='pond'){
    const index=fishTypes.findIndex(f=>f.name===info.name)
    const type=fishTypes[index]
    if(!type || !Number.isInteger(info.length) || info.length<type.size || info.length>type.size+12)return null
    id=index<2?'fish':'pond'
    const item=data.fish[index]
    item.count++
    item.best=Math.max(item.best,info.length)
  }else if(id==='peach'){
    data.petals=Math.min(5,data.petals+1)
    if(data.petals<5)return null
  }else if(id==='bells')data.songs++
  return stamp(data,id)
}

export function getBook(){
  try{return readBook(localStorage.getItem(bookKey),readLife(localStorage.getItem(lifeKey)))}
  catch{return readBook(null)}
}
export function storeBook(data){
  try{localStorage.setItem(bookKey,JSON.stringify(data));return true}
  catch{return false}
}
