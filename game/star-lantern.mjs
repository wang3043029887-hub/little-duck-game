// The lantern remembers a favourite, never a second copy of the player's achievements.
import {bookKey,getBook} from './outing.mjs'
import {lifeKey} from './town-life.mjs'
import {fairKey,readFair,earned} from './fair/rules.mjs'
import {slot,restore} from './manor/rules.mjs'
import {trialKey,readLog} from './hammer/trials.mjs'
import {pairKey,readPair} from './souvenirs.mjs'

export const lanternKey='little-duck-lantern-v1'
export const lanternSources=[lanternKey,bookKey,lifeKey,fairKey,slot,trialKey,pairKey]
export const charms=[
 {id:'bloom',name:'花蜜',route:'flowers',place:'花房',goal:'扎一束花，或做一个蛋糕',line:'把花房和烤箱里的香气藏进灯里。',color:0xdf837a,shade:0x9d4850},
 {id:'fish',name:'游鱼',route:'swing',place:'秋千',goal:'在草坪或山野盖一枚章',line:'小河的波纹爬上了屋檐。',color:0x63b3c1,shade:0x315d82},
 {id:'grain',name:'麦穗',route:'manor',place:'庄园',goal:'在单人庄园收一次庄稼',line:'一穗麦子把田里的阳光带回家。',color:0xe4a955,shade:0x925135},
 {id:'kite',name:'纸鸢',route:'fair',place:'游园',goal:'在游园会赢得一张星票',line:'风还留着游园会的笑声。',color:0x9f92cb,shade:0x604b83},
 {id:'hammer',name:'星锤',route:'hammer',place:'星锤',goal:'赢一场星锤试炼，练习场除外',line:'最后一锤，敲落一颗小星星。',color:0x779acc,shade:0x3a4778},
 {id:'letter',name:'飞信',route:'mail',place:'邮局',goal:'给邻居寄出蛋糕或花束',line:'一封带着体温的回信到了。',color:0x81b897,shade:0x386857}
]
export const charm=id=>charms.find(item=>item.id===id)
export function earnedCharms(book,manor,fair,hammer,pair){
 const tests={
  bloom:book.stamps.some(id=>id==='flowers'||id==='cake'),
  fish:book.stamps.some(id=>['swing','boat','fish','peach','pond','bells'].includes(id)),
  grain:manor.harvest>0,kite:earned(fair)>0,hammer:Object.keys(hammer.medals).length>0||Object.keys(pair?.bests||{}).length>0,
  letter:book.stamps.includes('mail')
 }
 return charms.filter(item=>tests[item.id]).map(item=>item.id)
}
export function readLantern(raw,owned=charms.map(c=>c.id)){
 let pref
 try{pref=JSON.parse(raw)}catch{}
 const pick=owned.includes(pref?.pick)?pref.pick:''
 const seen=owned.filter(id=>Array.isArray(pref?.seen)&&pref.seen.includes(id))
 return {pick,seen}
}
export function lanternState(book=getBook(),storage=()=>localStorage){
 const raw=key=>{try{return storage().getItem(key)}catch{return null}}
 const owned=earnedCharms(book,restore(raw(slot)),readFair(raw(fairKey)),readLog(raw(trialKey)),readPair(raw(pairKey)))
 const {pick,seen}=readLantern(raw(lanternKey),owned)
 return {owned,pick:pick||owned[0]||'',fresh:owned.find(id=>!seen.includes(id))||''}
}
export function hangCharm(book,id,storage=()=>localStorage){
 const state=lanternState(book,storage)
 if(id && !state.owned.includes(id))return false
 try{
  const db=storage(),current=readLantern(db.getItem(lanternKey))
  const seen=charms.map(c=>c.id).filter(k=>state.owned.includes(k)||current.seen.includes(k))
  const next=JSON.stringify({pick:id||current.pick,seen})
  if(next!==db.getItem(lanternKey))db.setItem(lanternKey,next)
  return true
 }catch{return false}
}
