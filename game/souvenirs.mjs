// Solo records and co-op records stay independent. Only the display case
// combines them: each island contributes exactly one physical keepsake.
import {trialKey,readLog,elites,difficulties} from './hammer/trials.mjs'

export const pairKey='little-duck-pair-medals-v1'
const keys=elites.flatMap(({id})=>difficulties.map((_,level)=>id+'-'+level))
const matchId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{8,64}$/.test(id)
const keep=32
export function readPair(raw){
 let doc
 try{doc=JSON.parse(raw)}catch{}
 const bests={}
 for(const key of keys){
  const score=doc?.bests?.[key]
  if(Number.isSafeInteger(score)&&score>0&&score<=864000)bests[key]=score
 }
 // Match ids are random round receipts, not authentication or room data.
 const recent=Array.isArray(doc?.recent)?[...new Set(doc.recent.filter(matchId))].slice(-keep):[]
 return {bests,recent}
}

export function souvenirIds(solo,pair){
 return elites.filter(({id})=>difficulties.some((_,level)=>
  !!solo?.medals?.[id+'-elite-'+level]||!!pair?.bests?.[id+'-'+level]
 )).map(item=>item.id)
}
// The destination must independently verify ownership. This route only
// selects a previously saved keepsake, and never awards a win.
export function shelfRoute(stage){
 const id=Number.isInteger(stage)?elites[stage]?.id:null
 return 'index.html?visit=home'+(id?'&keepsake='+id:'')
}
export function ownedSouvenirs(storage){
 try{
  const db=storage??localStorage
  return souvenirIds(readLog(db.getItem(trialKey)),readPair(db.getItem(pairKey)))
 }catch{return []}
}

export function awardPair(result,storage){
 const {id,stage,level,seconds}=result||{}
 if(!matchId(id)||!Number.isInteger(stage)||!elites[stage]||
    !Number.isInteger(level)||!difficulties[level]||!Number.isFinite(seconds)||
    seconds<=0||seconds>86400)return {ok:false}
 try{
  const db=storage??localStorage
  const log=readPair(db.getItem(pairKey))
  if(log.recent.includes(id))return {ok:true,duplicate:true}
  const key=elites[stage].id+'-'+level
  // Minimum time and ownership are idempotent even after older receipts expire.
  const tenths=Math.max(1,Math.round(seconds*10))
  log.bests[key]=Math.min(tenths,log.bests[key]??Infinity)
  log.recent=[...log.recent.slice(1-keep),id]
  const value=JSON.stringify(log)
  db.setItem(pairKey,value)
  if(db.getItem(pairKey)!==value)return {ok:false}
  return {ok:true,duplicate:false}
 }catch{return {ok:false}}
}
