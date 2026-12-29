// Sound is one preference across the opening, town, hillside and manor.
// Keep the switch usable in a private window even if persistence is denied.
export const muteKey='duck-muted'
let temporaryMute
export function isMuted(fallback=false){
 if(temporaryMute!==undefined)return temporaryMute
 try{
  const saved=localStorage.getItem(muteKey)
  if(saved!==null)return saved==='yes'
 }catch{}
 return fallback
}
export function setMuted(value){
 try{
  localStorage.setItem(muteKey,value?'yes':'no')
  temporaryMute=undefined
 }catch{temporaryMute=value}
}
