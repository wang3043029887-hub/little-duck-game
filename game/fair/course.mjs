import {clamp} from './arcade.mjs'

export const launchX=-2.45
// Coordinates follow the river bend. Positive lateral motion is to the
// paddler's right. Detect contact along each swept segment, including reverse.
export function makeCourse(tier,random=Math.random){
 const difficulty=[.71,.59,.45][tier],spacing=[5.1,4.7,4.18][tier],goal=3+tier*2
 let count=0,t=0,distance=0,side=0,speed=0,slide=0,miss=0,offset=0
 const sign=random()<.5?1:-1
 const gates=Array.from({length:goal},(_,i)=>({
  d:spacing*(i+1),side:i===0?0:(i%2?sign:-sign)*(.77+random()*.22),width:difficulty
 }))
 const ahead=()=>gates[count]
 const dx=()=>ahead()?ahead().d-distance:0
 const dy=()=>ahead()?ahead().side-side:0
 const tick=(dt,{x,z})=>{
  if(!ahead()||!(dt>0&&dt<=.25))return
  const prev=distance,oldSide=side
  speed+=(-z*(3.76+tier*.46)-speed)*(1-Math.exp(-8*dt))
  slide+=(x*2.21-slide)*(1-Math.exp(-12*dt))
  if(Math.abs(speed)+Math.abs(slide)>.001||t)t+=dt
  distance=clamp(distance+dt*speed,0,ahead().d+1.25)
  side=clamp(side+dt*slide,-1.49,1.49)
  const hit=prev===distance?0:clamp((ahead().d-prev)/(distance-prev),0,1)
  const error=Math.abs(ahead().side-(oldSide+(side-oldSide)*hit))
  const crossing=(prev-ahead().d)*(distance-ahead().d)<=0&&prev!==distance
  if(crossing&&error<=difficulty||Math.abs(dx())<.14&&Math.abs(dy())<=difficulty){
   offset+=Math.min(error,Math.abs(dy()))
   count++
   return 'gate'
  }
  if(crossing&&!ahead().missed){
   ahead().missed=true;miss++;return 'miss'
  }
 }
 return {gates,goal,tick,get done(){return count>=goal},get count(){return count},
  get time(){return t},get x(){return launchX-distance},get side(){return side},get drift(){return slide},
  get steer(){return Math.abs(dy())>difficulty*.78?Math.sign(dy()):0},
  get reverse(){return dx()<-.13},
  get points(){return Math.max(10,Math.round(300*goal-3*t-48*miss-35*offset))}}
}
