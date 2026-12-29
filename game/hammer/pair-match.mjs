import {createDuel,kit} from './duel.mjs'
import {newId} from './pair-room.mjs'
import {elites,difficulties} from './trials.mjs'
import {clamp} from './patterns.mjs'

const blank=()=>({x:0,z:0,light:false})
const vector=value=>Number.isFinite(value)?clamp(value,-1,1):0
const held=v=>({x:vector(v?.x),z:vector(v?.z),light:v?.light===true})
const keys=['light','heavy','dash','comet']
const finished=s=>s?.phase==='win'||s?.phase==='lose'
const slot=n=>Number.isInteger(n)&&n>=0&&n<=2
const matchId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
const counter=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000
const actor=p=>p&&[p.x,p.z,p.hp,p.max,p.dx,p.dz].every(Number.isFinite)&&p.max>0&&p.max<4000&&p.hp>=0&&p.hp<=p.max
const player=(p,n)=>actor(p)&&p.slot===n&&p.max<=9&&(!p.dash||p.dodge)&&
 (!p.attack||Object.hasOwn(kit,p.attack.id)&&p.attack.dir&&p.attack.move)&&
 [p.hits,p.peak,p.perfect,p.rescues].every(counter)
export function isRoomWorld(w){
 if(!w||w.v!==1||!matchId(w.id)||!slot(w.stage)||!slot(w.level)||!Array.isArray(w.fx)||
   !Number.isSafeInteger(w.ack)||!Number.isFinite(w.countdown))return false
 const s=w.fight
 return !s||s.mode==='elite'&&s.stage===w.stage&&s.level===w.level&&s.wave===2&&
  player(s.p,0)&&player(s.mate,1)&&Array.isArray(s.picks)&&Array.isArray(s.foes)&&s.foes.length<=1&&
  s.foes.every(f=>actor(f)&&f.kind===elites[w.stage].id)&&Array.isArray(s.marks)&&s.marks.length<40&&
  [s.links,s.broken,s.hits,s.kills].every(counter)&&s.marks.every(h=>h&&['line','wave','disk'].includes(h.type)&&Number.isFinite(h.r))&&
  Number.isFinite(s.elapsed)&&s.elapsed>=0&&['play','cleared','defeat','win','lose'].includes(s.phase)&&
  (s.phase!=='win'||s.foes.length===0&&s.kills===1&&s.elapsed>0&&s.hits>0)
}
export const bestKey=w=>elites[w.stage].id+'-'+w.level
export const difficulty=w=>difficulties[w.level].name

// world is only sent by the host. The partner sends held directions and a
// short, numbered list of button presses until the host acknowledges them.
// Both local views expose their own duck as p, so the solo controller and HUD
// can keep using the same coordinate system and timing rules.
export class PairMatch{
 constructor(identity,settings,effect=()=>{}){
  this.host=identity.id===identity.host
  this.id=identity.id
  this.effect=effect
  this.beat=0;this.lastPulse=-1;this.seen=performance.now()
  this.peerId='';this.peer=null;this.notice=''
  this.world=null;this.duel=null
  this.away=false;this.lost=false;this.netWait=false
  this.clear()
  if(this.host&&settings)this.choose(settings.stage,settings.level)
 }
 clear(){
  this.duel=null;this.ready=false;this.paused=false;this.again=false
  this.committed=false;this.serial=0;this.lastFx=0;this.taps=[]
  this.neutral=true;this.blend=null
 }
 choose(stage,level){
  if(!this.host||!slot(stage)||!slot(level))return
  this.clear()
  this.world={v:1,id:newId(),stage,level,guest:this.peerId,fight:null,fx:[],ack:0,countdown:0,hold:false}
 }
 get state(){return this.world?.fight}
 get done(){return finished(this.state)}
 get peerHere(){return !!this.peerId&&!this.netWait}
 get same(){return !!this.world&&this.peer?.match===this.world.id}
 get peerReady(){return this.same&&this.peer.ready===true}
 get next(){return this.same&&this.peer.again===true}
 get needsDelivery(){
  return this.host&&this.done&&this.state.phase==='win'&&this.peerId===this.world.guest&&!!this.peerId&&
    !(this.same&&this.peer.received===true)
 }
 get waiting(){
  if(this.lost)return 'offline'
  if(this.netWait)return 'peer'
  if(this.state&&!this.done){
   if(this.paused)return 'pause'
   if(this.away)return 'away'
   if(!this.same||!this.peer?.playing)return 'joining'
   if(this.peer.paused)return 'paused'
   if(this.peer.away)return 'hidden'
   if(!this.host&&this.world.hold)return 'joining'
  }
  return ''
 }
 get driving(){
  return !!this.state&&!this.waiting&&this.state.phase==='play'&&!this.world.countdown
 }
 get mine(){return this.host?this.state?.p:this.state?.mate}
 get outcome(){
  const {id,stage,level,fight:s}=this.world
  return {id,stage,level,seconds:s.elapsed}
 }
 resetInput(){
  this.taps.length=0
  this.duel?.release()
  this.neutral=true
 }
 tap(kind,v){
  if(!this.driving||!this.mine.hp||!keys.includes(kind))return
  if(this.host)this.duel.ready(kind,v)
  else{
   this.taps.push([++this.serial,kind,vector(v.x),vector(v.z)])
   if(this.taps.length>8)this.taps.shift()
  }
 }
 packet(input){
  const w=this.world,play=this.driving
  const state={n:++this.beat,match:w?.id||'',playing:!!this.state,ready:this.ready,paused:this.paused,
   away:this.away,again:this.again,received:this.done&&this.committed,move:play?held(input):blank(),taps:play?this.taps:[]}
  // First sync after a refresh must read the last world before writing again.
  return this.host&&w?{state,world:w}:{state}
 }
 signal(e){
  this.effect(e)
  if(e.type!=='puff'&&e.type!=='wave'){
   this.world.fx.push({...e,seq:++this.lastFx})
   if(this.world.fx.length>12)this.world.fx.shift()
  }
 }
 start(snapshot){
  const w=this.world
  this.duel=createDuel({pair:true,mode:'elite',stage:w.stage,level:w.level,snapshot,event:e=>this.signal(e)})
  w.fight=this.duel.state
  w.countdown=finished(snapshot)?0:snapshot?1.5:2.4
  w.hold=!this.done
  this.resetInput()
 }
 syncGuest(incoming,now){
  if(!isRoomWorld(incoming))return
  if(incoming.guest&&incoming.guest!==this.id)return
  const old=this.world
  if(old?.id!==incoming.id){
   this.clear()
   this.serial=incoming.ack
   if(incoming.fight)this.lastFx=incoming.fx.at(-1)?.seq||0
  }else if(old.fight&&incoming.fight&&!this.waiting&&!this.done){
   this.blend={from:old.fight,at:now,duration:clamp(now-this.lastUpdate,24,95)}
  }
  this.lastUpdate=now
  this.world=incoming
  this.committed=this.done
  this.taps=this.taps.filter(([seq])=>seq>incoming.ack)
  for(const e of incoming.fx)if(e&&e.seq>this.lastFx){
   this.lastFx=e.seq
   this.effect(e)
  }
 }
 syncHost(incoming){
  if(!this.world){
   if(!isRoomWorld(incoming)){this.choose(0,1);return}
   this.world=incoming
   this.lastFx=incoming.fx.at(-1)?.seq||0
   if(incoming.fight)this.start(incoming.fight)
   if(incoming.guest&&incoming.guest!==this.peerId&&!this.done){
    this.notice='队友已离开，等待新伙伴'
    this.choose(incoming.stage,incoming.level)
   }
  }
  const w=this.world
  if(this.done){
   if(incoming?.id===w.id&&finished(incoming.fight))this.committed=true
   if(this.again&&(this.next||!this.peerId||this.peerId!==w.guest))this.choose(w.stage,w.level)
   return
  }
  if(!this.state){
   w.guest=this.peerId
   if(this.ready&&this.peerReady&&this.peerHere&&!this.away&&!this.peer.away)this.start()
   return
  }
  if(!this.same||!this.peer.playing)return
  if(Array.isArray(this.peer.taps))for(const tap of this.peer.taps.slice(-8)){
   if(!Array.isArray(tap))continue
   const [seq,kind,x,z]=tap
   if(!Number.isSafeInteger(seq)||seq<=w.ack||!keys.includes(kind))continue
   w.ack=seq
   if(this.driving)this.duel.ready(kind,{x:vector(x),z:vector(z)},1)
  }
  this.neutral=!this.driving
 }
 accept({world,players},now=performance.now()){
  const friend=players.find(q=>q.id!==this.id)
  const id=friend?.id||''
  if(this.host&&this.peerId&&id!==this.peerId&&this.world){
   if(!this.done)this.choose(this.world.stage,this.world.level)
   this.notice='队友已离开，等待新伙伴'
  }
  if(id&&id!==this.peerId)this.notice=''
  const other=friend?.state||{}
  if(id!==this.peerId||other.n!==this.lastPulse){
   this.seen=now;this.lastPulse=other.n
   this.netWait=false
  }
  this.peer=other
  this.peerId=id
  if(this.host)this.syncHost(world)
  else this.syncGuest(world,now)
 }
 tick(dt,input,lost,now=performance.now()){
  this.lost=lost
  this.netWait=!!this.peerId&&now-this.seen>1600
  if(!this.host||!this.state||this.done)return
  const w=this.world
  if(this.waiting){
   if(!w.hold){
    w.countdown=Math.max(w.countdown,1.2)
    this.resetInput()
   }
   w.hold=true
   return
  }
  w.hold=false
  if(w.countdown>0){
   w.countdown=Math.max(0,w.countdown-dt)
   return
  }
  this.duel.step(dt,input,this.neutral?blank():held(this.peer.move))
 }
 view(now=performance.now()){
  const s=this.state
  if(!s||this.host)return s
  const b=this.blend,t=b?(now-b.at)/b.duration:1
  if(!b||t>=1||t<0||this.done||this.waiting)return {...s,p:s.mate,mate:s.p}
  const smooth=(a,p)=>!a||p.dash||a.dash?p:{...p,x:a.x+(p.x-a.x)*t,z:a.z+(p.z-a.z)*t}
  return {...s,p:smooth(b.from.mate,s.mate),mate:smooth(b.from.p,s.p),
   foes:s.foes.map(f=>smooth(b.from.foes[0],f))}
 }
}
