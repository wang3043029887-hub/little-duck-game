import {validGift,toppings} from './town-life.mjs'
import {hasTopping,unlocked} from './outing.mjs'
import {creams,tips,validFace,faceFromBand,wrap} from './cake-design.mjs'

// Each workbench has its own drawer, independent of gifts that can be posted.
export const draftKey=room=>'little-duck-draft-v1-'+room
export function readDraft(room,raw,book){
  let d
  try{d=JSON.parse(raw)}catch{return null}
  if(!validGift(d?.work))return null
  if(room==='bakery'&&d.work.type==='cake'&&['mix','bake','cake'].includes(d.step)){
    if(!Number.isFinite(d.mix)||d.mix<0||d.mix>1)return null
    if(d.step!=='mix'&&d.mix!==1 || d.step!=='cake'&&(d.work.placed.length||d.work.piping?.length))return null
    const canUse=i=>Number.isInteger(i)&&i>=0&&i<toppings.length&&hasTopping(book,i)
    if(!d.work.placed.every(p=>canUse(p.kind)))return null
    const draft={work:d.work,step:d.step,kind:canUse(d.kind)?d.kind:0,mix:d.mix}
    const t=d.tools
    if(d.step==='cake'&&t&&['base','things','pipe'].includes(t.mode)&&
       Number.isInteger(t.shade)&&creams[t.shade]&&Number.isInteger(t.tip)&&tips[t.tip]&&typeof t.top==='boolean'){
      draft.tools={mode:t.mode,shade:t.shade,tip:t.tip,top:t.top}
      const face=t.face??faceFromBand(t.band)
      if(validFace(face,d.work.layers))draft.tools.face=face
      if(Number.isFinite(t.yaw)&&Math.abs(t.yaw)<=Math.PI+1e-6)draft.tools.yaw=t.yaw
      else if(Number.isFinite(t.turn))draft.tools.yaw=wrap(t.turn)
      for(const key of ['before','after']){
        const saved=t[key]
        if(saved?.type==='cake'&&saved.flavor===d.work.flavor&&validGift(saved)&&
           saved.placed.every(p=>canUse(p.kind)))draft.tools[key]=saved
      }
    }
    return draft
  }
  if(room==='florist'&&d.work.type==='flowers'&&['flowers','tie'].includes(d.step)){
    if(d.work.ribbon===3&&!unlocked(book,'pond'))d.work.ribbon=0
    return {work:d.work,step:d.step}
  }
  return null
}
