import {isMuted} from '../preferences.mjs'

// Short, unpitched brush swishes and damped impacts. Respect the main game's
// mute switch and only start an audio context from a player's interaction.
let ctx,noise
export function unlock(){
 if(isMuted()||!window.AudioContext)return
 try{
  if(!ctx){
   ctx=new AudioContext()
   noise=ctx.createBuffer(1,Math.ceil(.51*ctx.sampleRate),ctx.sampleRate)
   const values=noise.getChannelData(0)
   for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
}
function hiss(from,to,duration,volume,q=1){
 const node=ctx.createBufferSource(),g=ctx.createGain(),band=ctx.createBiquadFilter(),now=ctx.currentTime
 node.buffer=noise
 band.type='bandpass';band.Q.value=q
 band.frequency.setValueAtTime(from,now);band.frequency.exponentialRampToValueAtTime(to,now+duration)
 g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(volume,now+duration*.136)
 g.gain.exponentialRampToValueAtTime(.0001,now+duration)
 node.connect(band).connect(g).connect(ctx.destination)
 node.start(now);node.stop(now+duration)
}
function knock(power,life,level){
 const body=ctx.createOscillator(),amp=ctx.createGain(),now=ctx.currentTime
 body.frequency.setValueAtTime(power,now)
 body.frequency.exponentialRampToValueAtTime(46,now+life)
 amp.gain.setValueAtTime(.0001,now)
 amp.gain.linearRampToValueAtTime(level,now+.004)
 amp.gain.exponentialRampToValueAtTime(.0001,now+life)
 body.connect(amp).connect(ctx.destination)
 body.start();body.stop(now+life+.01)
}
export function sound(e){
 if(!ctx||isMuted()||ctx.state!=='running')return
 switch(e.type){
  case 'tap':knock(612,.075,.072);break
  case 'swing':hiss(2610,270,.17,.116);break
  case 'dash':hiss(890,3240,.26,.13);break
  case 'perfect':hiss(630,7480,.447,.243,5);break
  case 'impact':
   if(e.n){
    const small=e.id==='tap'||e.id==='back'
    hiss(4100,240,small?.108:.25,.19)
    knock(small?396:195,small?.13:.269,small?.136:.201)
   }
   break
  case 'hurt':knock(224,.295,.197);hiss(1010,229,.31,.23);break
  case 'break':hiss(8210,724,.409,.29);break
  case 'blow':case 'waveHit':knock(152,.221,.098);break
  case 'win':case 'pop':knock(463,.142,.069);hiss(1400,4300,.26,.07);break
  case 'lose':knock(265,.46,.14);break
 }
}
