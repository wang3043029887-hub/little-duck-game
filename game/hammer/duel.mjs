import {stages,opponent,difficulties,gifts,lessons,restHearts} from './trials.mjs'
import {radius,face,len,keep,clamp,plan,inside} from './patterns.mjs'

// Attack timing lives in simulation seconds. "at" is the contact frame used
// by both the hit test and the animation. A swing can only land once.
export const kit={
 tap:{name:'横敲',time:.31,at:.118,power:15,break:6,reach:1.63,arc:1.36,step:.45},
 back:{name:'反手',time:.326,at:.126,power:18,break:7,reach:1.77,arc:1.53,step:.42},
 sweep:{name:'旋风',time:.49,at:.195,power:31,break:15,reach:2.05,arc:Math.PI,step:.31},
 crush:{name:'重锤',time:.67,at:.355,power:40,break:19,reach:2.02,arc:1.12,step:.55,heavy:true},
 rush:{name:'追击',time:.56,at:.237,power:46,break:23,reach:1.87,arc:1.43,step:1.53,heavy:true},
 nova:{name:'星落',time:.634,at:.315,power:67,break:31,reach:2.59,arc:Math.PI,step:.71,heavy:true},
 counter:{name:'闪击',time:.363,at:.139,power:64,break:36,reach:2.17,arc:Math.PI,step:2.25,heavy:true},
 comet:{name:'彗星锤',time:.875,at:.46,power:136,break:42,reach:4.33,arc:Math.PI,step:1.15,heavy:true}
}
export const foes={
 log:{hp:240,r:.46,speed:0,reach:0},
 bud:{hp:69,r:.43,speed:1.64,reach:1.47,move:'jab'},
 bee:{hp:58,r:.435,speed:1.25,reach:4.79,move:'shot'},
 ram:{hp:93,r:.51,speed:1.79,reach:4.8,move:'rush'}
}
const tick=(obj,key,dt)=>obj[key]=Math.max(0,obj[key]-dt)
const temp=(actor,dx,dz,n)=>{actor.x+=dx*n;actor.z+=dz*n;keep(actor)}
function moveTo(p,target,amount){
 const d=len(p,target)
 if(d<.0001)return
 temp(p,(target.x-p.x)/d,(target.z-p.z)/d,Math.min(amount,d))
}
const zero={x:0,z:0}
const rollSeconds=.295,perfectTail=.081,originMargin=.1
const canDash=({phase,p})=>phase==='play'&&p.hp>0&&!p.roll&&!p.stiff&&p.attack?.id!=='comet'
// A coach jab is fixed to the floor. Allow one simulation step for the
// contact frame so rolling on the first visible cue is already precise.
export function coachDodgeCue(s){
 if(s.mode!=='drill'||s.practice!=='coach'||!canDash(s)||s.p.counter||s.slow)return false
 return s.marks.some(h=>{
  const left=h.wind-h.elapsed
  return !h.done&&!h.used&&h.elapsed>=0&&left>0&&left<rollSeconds-perfectTail-1/120&&inside(h,s.p,originMargin)
 })
}
const assist=(p,enemy)=>len(p,enemy)-enemy.r
const recoil=(to,from,n)=>{
 const v=face(to.x-from.x,to.z-from.z)
 to.vx=v.x*n;to.vz=v.z*n
}
function drift(actor,dt){
 if(Math.abs(actor.vx)+Math.abs(actor.vz)<.03)return
 temp(actor,actor.vx,actor.vz,dt)
 const s=Math.exp(-13*dt)
 actor.vx*=s;actor.vz*=s
}
function actor(x,z,hp,r){
 return {x,z,hp,r,max:hp,vx:0,vz:0,dx:0,dz:1,flash:0,speed:0}
}
function split(a,b,min,weight){
 const d=len(a,b)
 if(d>=min)return
 const dir=face(a.x-b.x,a.z-b.z)
 temp(a,dir.x,dir.z,(min-d)*weight)
 temp(b,-dir.x,-dir.z,(min-d)*(1-weight))
}
export function createDuel({stage=0,level=1,mode='journey',practice='coach',event=()=>{},pair=false,snapshot=null}={}){
 pair=pair&&mode==='elite'
 const relay=mode==='relay',drill=mode==='drill',rehearse=drill&&practice==='phase'
 if(relay)stage=0
 let land=opponent(stage,mode)
 const still=drill&&practice==='still',diff=difficulties[drill?rehearse?1:0:level]
 const duck=slot=>({...actor(0,2.45,diff.hp,.405),attack:null,link:0,buffer:null,follow:0,chain:0,combo:0,
  charge:0,invulnerable:0,stiff:0,dash:0,roll:0,counter:0,trail:0,dodge:null,
  ...(pair?{slot,hits:0,peak:0,perfect:0,rescues:0,revive:0}:{})})
 const p=duck(0),team=pair?[p,duck(1)]:[p]
 const state={mode,stage,level,practice,learned:[],p,foes:[],marks:[],wave:mode==='boss'||mode==='elite'||rehearse||relay?2:0,phase:'play',delay:0,
  slow:0,freeze:0,elapsed:0,picks:[],peak:0,perfect:0,broken:0,hits:0,kills:0,hurt:0,choices:[]}
 if(pair)Object.assign(state,{mate:team[1],linker:-1,linkTime:0,linkRest:0,links:0})
 const boon=id=>state.picks.includes(id)
 let nextId=0,token=0
 const signal=(type,data={},who)=>event({type,...data,...(pair&&who?{slot:who.slot}:{})})
 function spawn(kind,x,z,i=0){
  const boss=!foes[kind],props=boss?land:foes[kind]
  const hp=drill&&!boss?240:Math.round(props.hp*diff.life*(pair?2.32:boss&&mode==='journey'?1.42:1))
  const e={...actor(x,z,hp,props.r??.956),kind,id:++nextId,boss,delay:.44+i*.32,turn:0,
   wind:0,wait:0,pattern:0,second:false,stageTime:0,move:'',recover:0,big:0,stun:0,brake:0,
   guard:0,limit:boss?land.guard:0,locked:0,slide:null,pair:false}
  if(pair){e.limit=Math.round(land.guard*1.85);e.target=0}
  state.foes.push(e)
  return e
 }
 function wave(){
  state.phase='play'
  state.foes.length=state.marks.length=0
  p.x=0;p.z=state.wave===2?2.14:2.65;p.dx=0;p.dz=-1;p.vx=p.vz=0
  p.attack=p.buffer=p.dodge=null
  p.chain=p.combo=p.link=p.follow=p.roll=p.dash=p.stiff=p.counter=p.invulnerable=p.flash=p.speed=0
  state.freeze=state.slow=0
  if(pair){
   p.x=-1.09
   Object.assign(team[1],{x:1.09,z:p.z,dz:-1})
  }
  if(rehearse){
   const rival=spawn(land.id,0,-1.3)
   rival.second=true;rival.hp=Math.floor(rival.max/2)
  }
  else if(drill)spawn(still?'log':'bud',0,still?.98:-.32)
  else if(state.wave===2)spawn(land.id,0,-1.3)
  else{
   const group=land.waves[state.wave]
   const points=[[-.82,.12],[1.87,-1.56],[-2.58,-2.48],[.55,-3.93]]
   group.forEach((kind,i)=>spawn(kind,...points[i],i))
  }
  signal('wave',{n:state.wave,stage})
 }
 function result(){
  return {stage,level,mode:pair?'pair':mode,seconds:state.elapsed,won:state.phase==='win',chain:state.peak,
   perfect:state.perfect,kills:state.kills,broken:state.broken,hits:state.hits,hurt:state.hurt}
 }
 function pick(id){
  if(state.phase!=='choose'||!state.choices.includes(id))return false
  state.picks.push(id)
  if(id==='pie'){p.max+=2;p.hp=p.max}
  else p.hp=Math.min(p.max,p.hp+1)
  if(id==='star')p.charge=100
  state.wave++
  wave()
  return true
 }
 function clear(){
  p.attack=p.buffer=null
  p.speed=0
  if(relay&&state.phase==='cleared'&&stage<stages.length-1){
   p.hp=Math.min(p.max,p.hp+restHearts[level])
   state.stage=++stage
   land=stages[stage]
   wave()
   return
  }
  if(state.phase==='defeat'||state.wave===2){
   state.phase=state.phase==='defeat'?'lose':'win'
   signal(state.phase)
   return
  }
  state.choices=gifts.slice(state.wave*3,state.wave*3+3).map(v=>v.id)
  state.phase='choose'
  signal('choose')
 }
 function nearest(p,dir=zero){
  let closest,best=Infinity
  for(const e of state.foes){
   if(e.hp<=0)continue
   const dist=assist(p,e)
   const target=face(e.x-p.x,e.z-p.z)
   const cost=dist-.73*(dir.x*target.x+dir.z*target.z)
   if(cost<best){best=cost;closest=e}
  }
  return closest
 }
 function resetChain(p){
  p.combo=p.chain=p.link=p.follow=0
 }
 function dash(p,input){
  if(!canDash({phase:state.phase,p}))return false
  const dir=face(input.x,input.z,-p.dx,-p.dz)
  // At the rim a neutral hop sidesteps, avoiding a roll straight into the rail.
  if(!input.x&&!input.z&&Math.hypot(p.x+dir.x*1.55,p.z+dir.z*1.55)>radius-p.r){
   const a=face(-p.x,-p.z)
   dir.x=a.x*.6-a.z*.8;dir.z=a.z*.6+a.x*.8
  }
  p.dodge={x:p.x,z:p.z,dx:dir.x,dz:dir.z,perfect:false}
  p.dash=rollSeconds;p.roll=boon('feather')?.56:.864;p.invulnerable=Math.max(.293,p.invulnerable)
  p.attack=p.buffer=null;p.vx=p.vz=0
  signal('dash',{x:p.x,z:p.z},p)
  return true
 }
 function perfect(p){
  if(!p.dodge||p.dodge.perfect||p.dash<=perfectTail)return
  p.dodge.perfect=true
  p.counter=boon('feather')?1.84:1.13
  p.roll=Math.min(.31,p.roll);p.invulnerable=Math.max(.43,p.invulnerable)
  p.charge=Math.min(100,p.charge+21)
  state.slow=.47;state.perfect++
  if(boon('bell'))p.hp=Math.min(p.max,p.hp+1)
  if(pair)p.perfect++
  signal('perfect',{x:p.x,z:p.z},p)
 }
 function hurt(h,p){
  if(!p.hp||(pair?h.mask&(1<<p.slot):h.used))return
  // Remember the initial position during the precise part of a dodge. A roll
  // clear of the hitbox counts only if this hit would have landed there.
  const danger=inside(h,p,.105)
  if(!danger&&!(p.dash>perfectTail&&inside(h,p.dodge,originMargin)))return
  if(pair)h.mask|=1<<p.slot
  else h.used=true
  if(p.invulnerable>0){perfect(p);return}
  if(!danger)return
  if(!drill)p.hp=Math.max(0,p.hp-diff.damage)
  p.flash=.27;p.invulnerable=1.08;p.stiff=.205
  p.attack=p.buffer=null
  resetChain(p)
  state.hurt++
  recoil(p,h,7)
  signal('hurt',{x:p.x,z:p.z,hp:p.hp},p)
  state.freeze=.07
  if(!p.hp){
   p.speed=0
   if(pair){
    p.vx=p.vz=p.dash=p.roll=p.stiff=p.counter=0
    if(team.some(q=>q.hp)){
     signal('down',{x:p.x,z:p.z},p)
     return
    }
   }
   state.phase='defeat'
   state.delay=.68
  }
 }
 function ready(key,input=zero,slot=0){
  const p=team[slot]
  if(state.phase!=='play'||!p?.hp)return false
  if(key==='dash')return dash(p,input)
  if(!['light','heavy','comet'].includes(key))return false
  if(key==='comet'&&p.charge<100){signal('empty',{},p);return false}
  // One buffered move, never a queue of stale attacks after a pause or dodge.
  // Pressing L when a hit lights the star must outlast that swing's recovery.
  const recovery=key==='comet'&&p.attack?.hit?p.attack.move.time-p.attack.time:0
  p.buffer={key,ttl:Math.max(.235,p.dash+.045,recovery+.03)}
  return true
 }
 function swing(p,key,input){
  if(key==='comet'&&p.charge<100)return
  const id=key==='comet'?'comet':p.counter>0?'counter':
    key==='heavy'?['crush','rush','nova'][p.link]:['tap','back','sweep'][p.link]
  const move=kit[id],target=nearest(p,input)
  const close=target&&assist(p,target)<move.reach+move.step+1.16
  const dir=close?face(target.x-p.x,target.z-p.z,p.dx,p.dz):face(input.x,input.z,p.dx,p.dz)
  p.dx=dir.x;p.dz=dir.z
  if(id==='counter'){p.counter=0;p.invulnerable=Math.max(p.invulnerable,.32)}
  if(id==='comet'){p.charge=0;p.invulnerable=move.time+.08}
  p.attack={id,time:0,dir,hit:false,move,travel:close?clamp(assist(p,target)-.54,0,move.step):move.step}
  p.link=p.follow=0
  signal('swing',{id,x:p.x,z:p.z,dir},p)
 }
 function cancelEnemy(e){
  state.marks=state.marks.filter(m=>m.owner!==e.id||m.done)
  e.wind=e.wait=e.recover=0
  e.slide=null;e.pair=false
 }
 // A linked blow needs two distinct players. The first hit gives the partner
 // two seconds to answer. A miss or a second swing by the same player cannot
 // trigger or indefinitely extend it.
 function link(p,e){
  if(!pair||state.linkRest||!team[1-p.slot].hp)return false
  if(!state.linkTime){
   state.linker=p.slot
   state.linkTime=2
   signal('offer',{x:p.x,z:p.z},p)
   return false
  }
  if(state.linker===p.slot)return false
  state.links++
  state.linker=-1;state.linkTime=0;state.linkRest=3.6
  for(const q of team)q.charge=Math.min(100,q.charge+12)
  signal('link',{x:e.x,z:e.z},p)
  return true
 }
 function rescue(dt){
  const fallen=team.find(q=>!q.hp)
  if(!fallen)return
  const friend=team[1-fallen.slot]
  if(!friend.hp)return
  fallen.revive=clamp(fallen.revive+(len(friend,fallen)<=1.94?dt/1.15:-dt*1.5),0,1)
  if(fallen.revive<1)return
  friend.rescues++
  fallen.hp=3;fallen.revive=0;fallen.invulnerable=1.85
  friend.invulnerable=Math.max(friend.invulnerable,.91)
  signal('rescue',{x:fallen.x,z:fallen.z},fallen)
 }
 function strike(p,a){
  a.hit=true
  const {move,id,dir}=a
  let n=0
  for(const e of state.foes){
   if(e.hp<=0||assist(p,e)>move.reach)continue
   const v=face(e.x-p.x,e.z-p.z)
   if(dir.x*v.x+dir.z*v.z<Math.cos(move.arc)-1e-6&&len(p,e)>e.r+.37)continue
   const boost=boon('strong')&&(move.heavy||id==='sweep')
   const linked=move.heavy&&link(p,e)
   const power=Math.round((move.power*(boost?1.45:1)+(linked?48:0))*(e.stun>0?1.6:e.stageTime>0?.5:1))
   e.hp=Math.max(0,e.hp-power);e.flash=.135
   if(drill&&!e.hp)e.hp=rehearse?Math.floor(e.max/2):e.max
   n++;state.hits++
   if(pair)p.hits++
   p.charge=Math.min(100,p.charge+(id==='comet'?0:boon('star')?18:9))
   signal('hit',{x:e.x,z:e.z,y:e.boss?2.24:1.32,n:power,id,big:move.heavy||e.stun>0},p)
   if(!e.hp){
    cancelEnemy(e);state.kills++
    signal('pop',{x:e.x,z:e.z,boss:e.boss,id:e.id})
    continue
   }
   if(!e.boss){
    if(!still)recoil(e,p,move.heavy?7:2.3)
    if(move.heavy&&!drill&&!e.slide&&!e.brake){
     cancelEnemy(e);e.delay=.43;e.brake=.9
    }
   }else if(!e.second&&e.hp<=e.max*.5){
    cancelEnemy(e)
    e.second=true;e.stageTime=1.05;e.delay=0;e.pattern=0
    e.stun=0;e.locked=1.4
    signal('second',{x:e.x,z:e.z})
   }else if(!e.locked&&!e.stun){
    e.guard+=move.break*(boon('shock')?2:1)+(linked?18:0)
    if(e.guard>=e.limit){
     cancelEnemy(e)
     e.guard=0;e.stun=boon('shock')?2.82:1.82;e.locked=e.stun+1.8;e.delay=.16
     state.broken++
     signal('break',{x:e.x,z:e.z})
    }
   }
  }
  if(n){
   if(drill&&practice==='coach'&&lessons.some(l=>l.id===id)&&!state.learned.includes(id)){
    state.learned.push(id)
    signal('learn',{id,complete:state.learned.length===lessons.length})
   }
   p.chain+=n;p.combo=1.86
   if(pair)p.peak=Math.max(p.chain,p.peak)
   state.peak=Math.max(p.chain,state.peak)
   p.link=id==='tap'?1:id==='back'?2:0
   p.follow=p.link?.8:0
   state.freeze=Math.max(state.freeze,id==='comet'?.107:move.heavy?.075:.042)
  }
  signal('impact',{x:p.x,z:p.z,id,n,dir},p)
 }
 function playerStep(p,dt,input){
  for(const k of ['flash','invulnerable','roll','stiff','counter'])tick(p,k,dt)
  if(!tick(p,'combo',dt))p.chain=0
  if(!tick(p,'follow',dt))p.link=0
  const length=Math.hypot(input.x,input.z)
  p.speed=0
  drift(p,dt)
  if(p.dash){
   const {dx,dz}=p.dodge
   const t=p.dash/rollSeconds
   tick(p,'dash',dt)
   temp(p,dx,dz,2.51*(t*t-(p.dash/rollSeconds)**2))
   p.trail-=dt
   if(p.trail<=0){signal('puff',{x:p.x,z:p.z,perfect:p.dodge.perfect});p.trail=.043}
  }else if(!p.stiff){
   if(!p.attack){
    const inputKey=p.buffer?.key||(input.light?'light':'')
    if(inputKey)swing(p,inputKey,input)
    p.buffer=null
   }
   if(p.attack){
    const a=p.attack
    const end=a.time+dt
    const advance=t=>Math.sin(Math.min(1,t/a.move.at)*Math.PI/2)
    temp(p,a.dir.x,a.dir.z,a.travel*(advance(end)-advance(a.time)))
    a.time=end
    if(!a.hit&&end>=a.move.at)strike(p,a)
    if(end>=a.move.time)p.attack=null
   }
   if(length){
    p.speed=Math.min(1,length)*(p.attack?1.42:4.5)
    if(!p.attack){p.dx=input.x/length;p.dz=input.z/length}
    temp(p,input.x/length,input.z/length,p.speed*dt)
   }
  }
  if(p.buffer&&!tick(p.buffer,'ttl',dt))p.buffer=null
 }
 function prepare(e,move,p){
  const pace=diff.tell*(e.second?.91:1)
  const hazards=plan(move,e,p,pace,+e.second)
  e.move=move;e.turn=++token;e.wind=0;e.recover=0
  for(const h of hazards){
   h.move=move;h.owner=e.id;h.turn=e.turn;h.id=++token;h.elapsed=-h.delay;h.done=false;h.used=false
   if(pair){h.target=p.slot;h.mask=0}
   state.marks.push(h)
   e.wind=Math.max(e.wind,h.wind+h.delay)
  }
  e.wait=e.wind
  if(pair)e.target=1-p.slot
  signal('warn',{move,x:e.x,z:e.z,boss:e.boss})
 }
 function enemyStep(e,dt){
  tick(e,'flash',dt);tick(e,'locked',dt);tick(e,'brake',dt)
  e.speed=0
  if(still)return
  drift(e,dt)
  if(e.stun>0){tick(e,'stun',dt);return}
  if(e.stageTime>0){tick(e,'stageTime',dt);return}
  if(e.slide){
   const h=e.slide
   const t=Math.min(1,(h.elapsed-h.wind)/h.duration)
   e.x=h.x+h.dx*h.length*t;e.z=h.z+h.dz*h.length*t
   keep(e)
   if(t>=1)e.slide=null
   return
  }
  if(e.wait>0){
   if(!tick(e,'wait',dt)){
    const rest=(e.boss?(e.second?.56:.74):drill?.91:e.kind==='ram'?1.54:1.05)*diff.rest
    if(e.move==='double')e.pair=true
    e.recover=e.pair?.14:rest
   }
   return
  }
  if(e.recover>0){tick(e,'recover',dt);return}
  const p=pair&&team[e.target].hp?team[e.target]:team.find(q=>q.hp)
  if(!p)return
  const dir=face(p.x-e.x,p.z-e.z)
  e.dx=dir.x;e.dz=dir.z
  if(tick(e,'delay',dt))return
  const setting=foes[e.kind]
  let next=setting?.move,reach=setting?.reach
  if(e.boss){
   const order=land.plans[+e.second]
   next=e.pair?'rush':order[e.pattern%order.length]
   reach=next==='pound'?2.38:next==='claws'?3.7:['quake','ripple','surge','orbit'].includes(next)?4.15:7.18
  }
  if(len(e,p)>reach&&!e.pair){
   e.speed=e.boss?(e.second?2.62:2.2):setting.speed
   moveTo(e,p,e.speed*dt)
  }else{
   if(!e.pair)e.pattern++
   e.pair=false
   prepare(e,next,p)
  }
 }
 function resolve(h,dt){
  const before=h.elapsed
  h.elapsed+=dt
  if(h.done)return
  if(h.elapsed<0)return
  if(h.follow&&!h.aimed){
   const target=team[h.target]?.hp?team[h.target]:team.find(q=>q.hp)||p
   h.x=target.x;h.z=target.z;h.aimed=true
  }
  if(h.elapsed<h.wind)return
  if(before<h.wind){
   signal(h.type==='wave'?'waveHit':'blow',{shape:h.type,x:h.x,z:h.z,r:h.r,charge:h.charge})
   if(h.charge){
    const e=state.foes.find(e=>e.id===h.owner)
    h.duration=Math.max(.165,h.length/13.7)
    if(e)e.slide=h
   }
  }
  if(h.type==='wave'){
   h.front=.42+(h.elapsed-h.wind)*h.speed
   for(const q of team)hurt(h,q)
   h.done=h.front>radius+Math.hypot(h.x,h.z)+.38
  }else if(h.charge){
   const t=clamp((h.elapsed-h.wind)/h.duration,0,1)
   const contact={...h,type:'disk',x:h.x+h.dx*h.length*t,z:h.z+h.dz*h.length*t}
   for(const q of team)hurt(contact,q)
   if(pair)h.mask=contact.mask
   h.used=contact.used
   h.done=t>=1
  }else{
   for(const q of team)hurt(h,q)
   h.done=true
  }
  if(h.done)h.end=h.elapsed
 }
 function frame(dt,input,other){
  if(state.phase==='play')state.elapsed+=dt
  if(state.freeze>0){tick(state,'freeze',dt);return}
  if(state.phase==='cleared'||state.phase==='defeat'){
   if(state.phase==='cleared')for(const q of team)q.attack=null
   if(!tick(state,'delay',dt))clear()
   return
  }
  if(state.phase!=='play')return
  const enemyTime=dt*(state.slow>0?.22:1)
  tick(state,'slow',dt)
  if(pair){
   tick(state,'linkRest',dt)
   if(!tick(state,'linkTime',dt))state.linker=-1
  }
  if(p.hp)playerStep(p,dt,input)
  if(pair&&team[1].hp)playerStep(team[1],dt,other)
  if(state.foes.some(e=>!e.hp))state.foes=state.foes.filter(e=>e.hp)
  if(!state.foes.length){
   state.marks.length=0
   state.phase='cleared';state.delay=state.wave===2?1.04:.53
   for(const q of team)q.speed=q.stiff=q.counter=q.invulnerable=q.flash=0
   state.slow=0
   return
  }
  for(const e of state.foes)enemyStep(e,enemyTime)
  for(const h of state.marks){
   resolve(h,enemyTime)
   if(state.phase==='defeat')break
  }
  state.marks=state.marks.filter(h=>!h.done||h.elapsed-h.end<.223)
  // A rolling duck can pass through enemies. Pin a telegraph's origin to the
  // floor so a sprinting opponent cannot drag an announced attack sideways.
  for(let i=0;i<state.foes.length;i++){
   const e=state.foes[i]
   for(const q of team)if(q.hp&&!q.dash&&!e.slide)split(q,e,e.r+q.r,e.boss||e.wait||still?1:.61)
   for(let j=i+1;j<state.foes.length;j++){
    const f=state.foes[j]
    if(e.slide||f.slide||e.wait&&f.wait)continue
    split(e,f,e.r+f.r+.06,e.wait?0:f.wait?1:.5)
   }
  }
  if(pair){
   if(p.hp&&team[1].hp&&!p.dash&&!team[1].dash)split(p,team[1],1.05,.5)
   else if(state.phase==='play')rescue(dt)
  }
 }
 function step(dt,input=zero,other=zero){
  // Keep charges and the narrow invulnerability window consistent on slow devices.
  if(!Number.isFinite(dt)||dt<=0)return
  dt=Math.min(dt,.12)
  const ticks=Math.ceil(dt*120)
  for(let i=0;i<ticks;i++)frame(dt/ticks,input,other)
 }
 // After a tab reload the host recovers its last published world. Rebind the
 // moving charge to its actual warning; JSON cannot preserve that alias.
 if(pair&&snapshot){
  const saved=structuredClone(snapshot)
  Object.assign(p,saved.p);Object.assign(team[1],saved.mate)
  Object.assign(state,saved,{p,mate:team[1]})
  nextId=Math.max(0,...state.foes.map(e=>e.id))
  token=Math.max(0,...state.marks.map(h=>h.id),...state.foes.map(e=>e.turn))
  for(const e of state.foes)if(e.slide)e.slide=state.marks.find(h=>h.id===e.slide.id)||null
 }else wave()
 return {state,ready,step,pick,result,release(){for(const q of team)q.buffer=null}}
}
