import {shuffled} from './rules.mjs'
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const sauces=['蜂蜜','草莓','可可']
export function griddle(tier,random=Math.random,slow=false){
 const count=[2,4,6][tier],orders=[]
 while(orders.length<count){
  const round=shuffled([0,1,2],random)
  if(orders.at(-1)===round[0])round.reverse()
  orders.push(...round)
 }
 const seconds=([5,4.15,3.48][tier])*(slow?1.25:1)
 const pans=Array.from({length:tier+1},()=>({stage:0,t:0,quality:0}))
 let served=0,combo=0,points=0,misses=0,topping=0
 const band=.4-tier*.05
 const ready=p=>Math.abs(p.t-.6)<=band/2+1e-6
 function clear(p){p.stage=0;p.t=0;p.quality=0}
 function burn(p){clear(p);misses++;combo=0;return 'burn'}
 return {pans,count,seconds,orders,band,ready,
  get topping(){return topping},get order(){return orders[served]},get served(){return served},
  get done(){return served===count},get misses(){return misses},get combo(){return combo},
  get points(){return Math.max(1,points-misses*8)},
  pick(i){if([0,1,2].includes(i))topping=i},
  tap(i){
   const p=pans[i]
   if(!p||served===count)return
   if(!p.stage){p.stage=1;return 'pour'}
   if(p.stage===3){
    if(topping!==orders[served])return 'sauce'
    combo++;points+=90+p.quality*4+10*combo
    clear(p);served++;return 'serve'
   }
   if(!ready(p))return p.t<.6?'wait':burn(p)
   p.quality+=Math.round(10*(1-Math.min(1,Math.abs(.6-p.t)*2/band)))
   p.stage++;p.t=0
   return p.stage===2?'flip':'plate'
  },
  tick(dt){
   if(served===count)return []
   const burnt=[]
   pans.forEach((p,i)=>{
    if(p.stage!==1&&p.stage!==2)return
    p.t+=dt/seconds
    if(p.t>=1){burn(p);burnt.push(i)}
   })
   return burnt
  }
 }
}

// A thrown hoop crosses the top of a peg on its descending arc. Contact is
// evaluated at that instant, independent of how often the screen is redrawn.
export const pegHeight=.49
export const hoopRadius=.43
export const tossSeconds=.82
export const airtime=z=>tossSeconds*(.8+clamp((3-z)/5,.2,1)*.35)
export function flightPoint(x,z,flight,a){
 return [x*a,1.04*(1-a)+pegHeight*a+4*(.66+flight)*a*(1-a),2.7+(z-2.7)*a,a]
}
export function hoopGame(tier,random=Math.random,slow=false){
 const total=[6,6,7][tier],goal=tier+2
 const kinds=shuffled([0,1,2,3,4,5],random)
 const pegs=kinds.map((kind,i)=>({kind,x:(i%3-1)*1.78,z:(Math.floor(i/3)-.5)*1.42,
  phase:random()*Math.PI*2,value:i<3?150:100,ring:false}))
 let t=0,flying=null,left=total,hits=0,points=0,combo=0,locked=0
 const at=(p,time=t)=>p.x+(.32*tier)*(slow?.65:1)*Math.sin(p.phase+time*(.94+.26*tier))
 const ended=()=>!flying&&!left||hits>=goal
 return {pegs,total,goal,at,
  get time(){return t},get flying(){return flying},get left(){return left},get hits(){return hits},get points(){return points+left*30},
  get ended(){return ended()},get won(){return hits>=goal},get combo(){return combo},
  fire(x,z){
   if(flying||locked>0||ended()||!Number.isFinite(x)||!Number.isFinite(z))return false
   z=clamp(z,-1.52,1.52)
   flying={x:clamp(x,-2.68,2.68),z,flight:airtime(z),start:t}
   left--
   return true
  },
  position(){
   if(!flying)return null
   const {x,z,flight,start}=flying
   const a=clamp((t-start)/flight,0,1)
   return flightPoint(x,z,flight,a)
  },
  tick(dt){
   t+=dt;locked=Math.max(0,locked-dt)
   if(!flying||t<flying.start+flying.flight)return
   const {x,z,start,flight}=flying
   const peg=pegs.find(p=>!p.ring&&Math.hypot(at(p,start+flight)-x,p.z-z)<hoopRadius-.105)
   flying=null;locked=.22
   if(!peg){combo=0;return 'miss'}
   peg.ring=true;hits++;points+=peg.value+20*combo++
   return 'hit'
  }
 }
}

export function bubbleGame(tier,rng=Math.random,slow=false){
 const goal=[4,7,11][tier],total=[8,12,16][tier]
 const pattern=shuffled([0,1,2,3,4,5],rng)
 let t=0,left=total,hits=0,points=0,combo=0
 const boards=pattern.map((slot,i)=>({
  i,x:(slot%3-1)*1.94,y:slot<3?.76:-.77,z:0,
  phase:rng()*Math.PI*2,friend:i>=(tier===2?4:5),wait:0
 }))
 const at=(p,time=t)=>{
  const f=(slow?.7:1)*time
  return [p.x+Math.sin(f*(1+tier*.65)+p.phase)*(.21+.21*tier),
   p.y+.26*Math.cos(f*(1.9+tier*.46)+p.phase),p.z]
 }
 const ended=()=>!left||hits>=goal
 return {goal,total,boards,at,get left(){return left},get hits(){return hits},get ended(){return ended()},
  get won(){return hits>=goal},get points(){return Math.max(0,points+left*10)},get combo(){return combo},
  tick(dt){
   t+=dt
   for(const p of boards)p.wait=Math.max(0,p.wait-dt)
  },
  fire(x,y){
   if(ended()||!Number.isFinite(x)||!Number.isFinite(y))return
   left--
   const near=boards.map(p=>{const [a,b]=at(p);return {p,r:Math.hypot(x-a,y-b)}})
    .filter(v=>v.p.wait<=0&&v.r<=.47).sort((a,b)=>a.r-b.r)[0]
   if(!near||near.p.friend){
    combo=0
    if(near){points=Math.max(0,points-30);return 'duck'}
    return 'miss'
   }
   near.p.wait=.92
   hits++;combo++
   points+=(near.r<.17?165:100)+10*Math.min(combo,8)
   return near.r<.17?'center':'hit'
  }
 }
}
