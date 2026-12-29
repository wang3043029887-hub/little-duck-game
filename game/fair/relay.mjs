// Score direct actions in this window. Importing a newer save, collecting
// freight or receiving a friend's harvest must not move the relay forward.
export function relay(tier){
 const fields=2+tier*2,products=tier
 let reaped=0,milled=0,seconds=0
 const done=()=>reaped===fields&&milled===products
 return {fields,products,
  get reaped(){return reaped},get milled(){return milled},
  get done(){return done()},
  get points(){return Math.max(50,fields*160+products*200-Math.round(seconds))},
  tick(dt){if(!done()&&Number.isFinite(dt)&&dt>0)seconds+=dt},
  count(job){
   if(job==='sickle'&&reaped<fields)reaped++
   else if(job==='mill'&&milled<products)milled++
   else return false
   return true
  }
 }
}
