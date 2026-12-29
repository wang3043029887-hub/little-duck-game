// Personal progress only. Room identity, party state, friends, device settings and
// unrelated browser entries never cross the boundary of the travel case.
import {wallet,walletKey} from './wallet.mjs'
import {rack,lookAt,rails} from './wardrobe.mjs'
import {lifeKey,readLife} from './town-life.mjs'
import {bookKey,readBook,tasks} from './outing.mjs'
import {readDraft,draftKey} from './town-drafts.mjs'
import {slot,restore} from './manor/rules.mjs'
import {fairKey,readFair,earned} from './fair/rules.mjs'
import {trialKey,readLog} from './hammer/trials.mjs'
import {pairKey,readPair,souvenirIds} from './souvenirs.mjs'
import {shelfKey,readShelf} from './home-shelf.mjs'
import {lanternKey,readLantern,earnedCharms} from './star-lantern.mjs'
import {visitors,photoKey,validShot} from './fair/visitors.mjs'
import {species,butterflyKey,validButterfly} from './butterfly-photos.mjs'

const butterfly=species.map((_,i)=>butterflyKey(i))
const photos=visitors.map(photoKey)
const workrooms=['bakery','florist']
const keys=[walletKey,bookKey,lifeKey,...workrooms.map(draftKey),slot,fairKey,trialKey,pairKey,shelfKey,lanternKey,...photos,...butterfly]
const family='little-duck-game'
export const previousKey='heya.journey.previous.v1'
export const maxFileBytes=6*1024*1024
const fail=message=>{throw new Error(message)}
const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
const json=raw=>{try{return JSON.parse(raw)}catch{return null}}
const take=(obj,props)=>Object.fromEntries(props.filter(k=>Object.hasOwn(obj,k)).map(k=>[k,obj[k]]))
const equal=(a,b)=>{
 if(a===b)return true
 if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>equal(v,b[i]))
 return object(a)&&object(b)&&Object.keys(a).length===Object.keys(b).length&&
  Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]))
}
function cleanGift(g){
 if(!g)return null
 if(g.type==='flowers')return take(g,['type','ribbon','stems'])
 const cake=take(g,['type','flavor','layers','cream','rotation'])
 cake.placed=g.placed.map(p=>take(p,['kind','x','z']))
 // Keep the original coordinate format of each pipe, including the legacy
 // bands. Only export fields that can be used by this particular surface.
 if(g.piping)cake.piping=g.piping.map(p=>{
  const point=p.band!==undefined?['band','x','z','offset']:
   p.face==='foot'?['a']:Number.isInteger(p.face)?['a','v']:['x','z']
  const pipe=take(p,['kind','cream','turn','face',...point])
  if(!Number.isFinite(pipe.offset))delete pipe.offset
  return pipe
 })
 return cake
}
function cleanWallet(raw,book){
 const w=wallet(raw)
 const next={coins:w.coins,found:[...new Set(w.found.filter(x=>Number.isInteger(x)&&x>=0&&x<9))]}
 for(const item of rack){
  if(!item.owned||w[item.owned]!==true)continue
  next[item.owned]=true
  next[item.on]=w[item.on]===true
 }
 if(Array.isArray(w.looks))next.looks=[0,1,2].map(i=>lookAt(w,book,i))
 return next
}
function normalize(raw,at){
 const life=readLife(raw[lifeKey]),book=readBook(raw[bookKey],life)
 book.stamps=tasks.map(t=>t.id).filter(id=>book.stamps.includes(id))
 const out={[walletKey]:cleanWallet(raw[walletKey],book),[bookKey]:book}
 if(raw[lifeKey]!=null)out[lifeKey]={
  cake:cleanGift(life.cake),flowers:cleanGift(life.flowers),mat:life.mat,
  extras:life.extras.map(cleanGift),letters:life.letters.map(({to,msg,gift})=>({to,msg,gift:cleanGift(gift)}))
 }
 for(const room of workrooms){
  const key=draftKey(room),draft=readDraft(room,raw[key],book)
  if(!draft)continue
  draft.work=cleanGift(draft.work)
  for(const k of ['before','after'])if(draft.tools?.[k])draft.tools[k]=cleanGift(draft.tools[k])
  out[key]=draft
 }
 const manor=restore(raw[slot],at),fair=readFair(raw[fairKey]),trials=readLog(raw[trialKey])
 if(raw[slot]!=null)out[slot]=manor
 if(raw[fairKey]!=null)out[fairKey]=fair
 if(raw[trialKey]!=null)out[trialKey]=trials
 // Transfer only best co-op times. Round ids, credentials and quality options stay local.
 if(raw[pairKey]!=null)out[pairKey]={bests:readPair(raw[pairKey]).bests}
 if(raw[shelfKey]!=null)out[shelfKey]=readShelf(raw[shelfKey])
 if(raw[lanternKey]!=null)out[lanternKey]=readLantern(raw[lanternKey],earnedCharms(book,manor,fair,trials,out[pairKey]))
 for(const key of photos){
  const photo=json(raw[key])
  if(validShot(photo))out[key]=take(photo,['stars','jpg'])
 }
 for(const key of butterfly)if(validButterfly(raw[key]))out[key]=raw[key]
 return out
}
function read(db){
 const raw={}
 try{for(const key of keys)raw[key]=db.getItem(key)}
 catch{fail('浏览器无法读取本机进度。')}
 return raw
}
function encode(data){
 const raw={}
 for(const key of keys)raw[key]=data[key]==null?null:butterfly.includes(key)?data[key]:JSON.stringify(data[key])
 return raw
}
function pack(raw,savedAt){
 return {game:family,version:1,savedAt,data:normalize(raw,savedAt)}
}
export function saveJourney(db,at=Date.now()){
 return JSON.stringify(pack(read(db),at))
}
export function parseJourney(text){
 if(typeof text!=='string'||text.length>maxFileBytes)fail('存档太大，请选择小牙导出的文件。')
 const doc=json(text)
 if(doc?.game!==family||!object(doc.data))fail('请选一个从小牙手帐导出的存档。')
 if(doc.version!==1)fail('这个存档版本在当前游戏里还打不开。')
 if(!Number.isSafeInteger(doc.savedAt)||doc.savedAt<0||doc.savedAt>8640000000000000||
  !object(doc.data[walletKey])||!object(doc.data[bookKey])||
  !Object.keys(doc.data).every(k=>keys.includes(k)))fail('文件不完整，或包含不属于小牙的内容。')
 const life=doc.data[lifeKey]
 if(life&&(life.letters?.length>24||life.extras?.length>24))fail('礼物或信件数量超过上限。')
 // Re-run the same readers the game uses, at the instant of export. An import
 // is only accepted if no field has to be discarded or repaired.
 try{
  const result=pack(encode(doc.data),doc.savedAt)
  if(equal(doc,result))return result
 }catch{}
 fail('存档内容有误，请在原设备重新导出。')
}
export function describeJourney({data:d}){
 const b=d[bookKey],w=d[walletKey],m=d[slot]||restore(null),f=d[fairKey]||readFair(null),h=d[trialKey]||readLog(null)
 const pair=d[pairKey]||readPair(null),shelf=d[shelfKey]||readShelf(null)
 const trophies=souvenirIds(h,pair),available=[...trophies,...['cake','flowers'].filter(id=>d[lifeKey]?.[id])]
 return {
  coins:w.coins,closet:rails(w,b).closet.length,stamps:b.stamps.length,
  harvest:m.harvest,letters:d[lifeKey]?.letters.length||0,tickets:earned(f),
  wins:Object.values(h.medals).reduce((total,r)=>total+r.wins,0),
  photos:[...photos,...butterfly].filter(k=>d[k]!=null).length,
  pins:earnedCharms(b,m,f,h,pair).length,
  pairs:Object.keys(pair.bests).length,keepsakes:trophies.length,placed:available.filter(id=>!shelf[id].hidden).length
 }
}
const matching=(a,b)=>keys.every(k=>a[k]===b[k])
// Release space before growing records, both when applying a file and on rollback.
function write(db,from,to){
 const delta=k=>(to[k]?.length||0)-(from[k]?.length||0)
 const edits=keys.filter(k=>from[k]!==to[k]).sort((a,b)=>delta(a)-delta(b))
 for(const k of edits){
  if(to[k]===null)db.removeItem(k)
  else db.setItem(k,to[k])
 }
 if(!matching(read(db),to))throw Error('read back')
}
export function reviewJourney(file,db,session){
 const imported=parseJourney(file),next=encode(imported.data)
 const last=read(db),before=pack(last,Date.now())
 const backup=JSON.stringify(before)
 parseJourney(backup)
 return {local:describeJourney(before),incoming:describeJourney(imported),savedAt:imported.savedAt,
  apply(){
   if(!matching(read(db),last))fail('本机进度刚有变化，请重新选择存档。')
   // Keep one undo in this tab. Never start overwriting if its copy cannot fit.
   let previous
   try{
    previous=session.getItem(previousKey)
    session.setItem(previousKey,backup)
    if(session.getItem(previousKey)!==backup)throw Error('read back')
   }catch{fail('无法保留本机备份，未替换进度。')}
   try{write(db,last,next)}
   catch{
    try{write(db,read(db),last)}
    catch{fail('写入中断，请从本页的“上一次”恢复进度。')}
    try{
     if(previous===null)session.removeItem(previousKey)
     else session.setItem(previousKey,previous)
    }catch{}
    fail('存储空间不足或写入失败，原来的进度已保留。')
   }
  }}
}
