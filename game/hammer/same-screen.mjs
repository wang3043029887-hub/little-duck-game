// One keyboard drives the two existing combatants in one simulation. This
// mode never creates a room or needs a second browser window.
import {createDuel} from './duel.mjs'
import {newId} from './pair-room.mjs'

export const seats=[
 {left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',light:'KeyF',heavy:'KeyG',comet:'KeyH',dash:'Space'},
 {left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',light:'KeyJ',heavy:'KeyK',comet:'KeyL',dash:'Enter'}
]
const bindings=new Map()
seats.forEach((map,slot)=>{
 for(const [action,code] of Object.entries(map))bindings.set(code,{slot,action})
})
bindings.set('NumpadEnter',bindings.get('Enter'))
const attacks=new Set(['light','heavy','comet','dash'])
export const startSeat=code=>code==='KeyF'?0:code==='KeyJ'?1:-1

export class SameScreen{
 constructor({stage,level},event){
  this.local=true
  this.host=true
  this.duel=createDuel({stage,level,mode:'elite',pair:true,event})
  this.world={stage,level,id:newId(),fight:this.duel.state,countdown:2.4}
  this.held=new Set()
  this.paused=false
 }
 get state(){return this.world.fight}
 get mine(){return this.state.p}
 get done(){return this.state.phase==='win'||this.state.phase==='lose'}
 get committed(){return this.done}
 get waiting(){return this.paused?'pause':''}
 get driving(){return !this.paused&&!this.world.countdown&&this.state.phase==='play'}
 get outcome(){
  const {id,stage,level,fight}=this.world
  return {id,stage,level,seconds:fight.elapsed}
 }
 view(){return this.state}
 resetInput(){
  this.held.clear()
  this.duel.release()
 }
 read(slot,pointer){
  const map=seats[slot],pressed=key=>this.held.has(map[key])
  const x=Number(pressed('right'))-Number(pressed('left'))+(pointer?.x||0)
  const z=Number(pressed('down'))-Number(pressed('up'))+(pointer?.z||0)
  const norm=Math.max(1,Math.hypot(x,z))
  return {x:x/norm,z:z/norm,light:pressed('light')||!!pointer?.light}
 }
 keyboard(code,down,repeat=false){
  const input=bindings.get(code)
  if(!input)return false
  if(!down){this.held.delete(code);return true}
  if(repeat||this.held.has(code)||this.done||this.paused)return true
  this.held.add(code)
  if(this.driving&&attacks.has(input.action)){
   this.duel.ready(input.action,this.read(input.slot),input.slot)
  }
  return true
 }
 tap(kind,input){
  if(this.driving)this.duel.ready(kind,this.read(0,input),0)
 }
 tick(dt,pointer){
  if(this.paused||this.done)return
  const w=this.world
  if(w.countdown>0){w.countdown=Math.max(0,w.countdown-dt);return}
  this.duel.step(dt,this.read(0,pointer),this.read(1))
 }
}
