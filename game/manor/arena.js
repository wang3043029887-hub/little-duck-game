import * as T from 'three'
import {btn} from './ui.js'
import {icon as I} from './icons.js'
import {art} from './catalog.js'
import {toyModel,enemyModel} from './party-art.js'
import {getIsland} from './islands.js'
import {crownQuest} from './crown.js'
import {insideCrown,helperAtCrown,crownPoint,impactIn,stormRadius,waveReach,waveSpeed} from './team.mjs'
import {shade,setAt} from './land.js'
import * as R from './rules.mjs'
import {within} from './walk.mjs'
import {cameraMovement,angleDelta} from '../movement.mjs'
import {turnSpeed} from '../controls.mjs?v=11'
import {sound,popup,toast,rewardRow} from './feedback.js'
import {player,camera,battlefield as root,canvas,$,screen,burst,lighting,fov,jump} from './view.js'
const {sin,cos,PI}=Math,TAU=PI*2
const perks={
 burst:['star','绽放','泡泡波及周围果冻'],
 quicker:['soda','加速','泡泡节奏 +30%'],
 big:['pop','大泡泡','泡泡威力 +35%'],
 care:['heart','加餐','回复 4 点，体力上限 +2'],
 energy:['gem','满格','大招能量充满'],
 trip:['frost','糖霜','命中附带减速']
}
const material=new Map(),ringGeo=new T.RingGeometry(.94,1,64),spotGeo=new T.CircleGeometry(1,64)
const bubbleGeo=new T.SphereGeometry(1,14,10)
function color(c){
 if(!material.has(c))material.set(c,new T.MeshStandardMaterial({color:c,roughness:.14,metalness:.035,emissive:c,emissiveIntensity:.45}))
 return material.get(c)
}
function floorRing(parent,c,opacity=.85,solid=false){
 const part=new T.Mesh(solid?spotGeo:ringGeo,new T.MeshBasicMaterial({color:c,opacity,transparent:true,depthWrite:false,side:T.DoubleSide}))
 part.rotation.x=-PI/2;parent.add(part);return part
}
const facing=new T.Vector3(),right=new T.Vector3(),aimVec=new T.Vector3(),aimAt=new T.Vector3(),center=new T.Vector3()
const pos=player.position
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const polar=(r,a)=>new T.Vector3(r*sin(a),0,r*cos(a))
function limit(p,m=12.95){
 const l=Math.hypot(p.x,p.z)
 if(l>m){p.x*=m/l;p.z*=m/l}
}
const element=(cmd,id,name,cl,extra='')=>btn(cmd,name,I(id,32)+extra,cl)
const pill=(cmd,id,name,cl='lime')=>btn(cmd,name,I(id,24)+name,'cta '+cl)
function dialog(id,name,html){
 return `<div class="cap">${I(id,37)}<h2 id="heading">${name}</h2></div><div class="paper">${html}</div>`
}
const mobile=matchMedia('(pointer:coarse)').matches
export function createArena(s,api){
 const group=new T.Group()
 root.add(group)
 const crown=crownQuest(group)
 const toys={},foes=[],beads=[],pulses=[],fields=[],explosions=[],warning=[]
 const pointer=new T.Vector2(),ray=new T.Raycaster()
 let toy,island,run,focus,active=false,fire=false,zoom=false,locked=false,holding=0,zoomMag=0,first=false,aimTimer=0
 let yaw=0,pitch=-.11,moving=0,stamp=0,nerve=0,flash=0,blink=0,lastX=0,lastY=0
 function start(area,food,support=false){
  clearRound()
  active=true
  lighting(area)
  island=getIsland(area)
  first=s.view==='first'
  player.scale.setScalar(1.42)
  player.rotation.y=PI/2
  const n=food==='bread'?12:10
  run={area,food,level:R.lands[area],wave:1,hp:n,max:n,time:0,cool:0,special:food==='soda'?100:28,support,key:Date.now(),waiting:false,
   damage:R.level(s,'workshop')===3?1.15:1,rate:1,perks:[],pulse:0,balls:0,hits:0,won:false,
   inv:1.6,wait:0,elapsed:0,rarity:0,storm:5,kills:0,revive:0,over:false,crowns:[]}
  document.body.classList.add('combat')
  equip(s.toy)
  nextWave()
 }
 function nextWave(){
  pos.set(run.support?[0,2.8,-2.8,4.9][api.net.seat]:0,0,7.2);pointer.set(0,0);yaw=0;pitch=first?-.065:-.155
  run.inv=1.45;run.elapsed=0;run.delay=1.2
  run.storm=4
  const pack=[
   [['puff',0,-3.7],['puff',-3.9,-1],['hopper',4.25,-2.45]],
   [['hopper',-4,-2],['hopper',4,-2],['puff',0,-5.6],['puff',-6,2],['puff',6,2]],
   [['king',0,-4.25],['hopper',-5,-.4],['puff',5,-1]]
  ][run.wave-1]
  if(run.area===2&&run.wave===3){pack[0][1]=-3.5;pack.push(['king',3.5,-4.25])}
  if(run.area>0&&run.wave<3)pack.push(['puff',1.9,-7.3])
  pack.forEach(([id,x,z],i)=>spawn(id,x,z,i))
  follow(0,true)
  sound('wave')
 }
 function spawn(id,x,z,i,small=false){
  const boss=id==='king',jumper=id==='hopper',size=small?.66:1
  const body=enemyModel(id);setAt(group,body,x,z,0,0,size)
  const rad=(boss?1.54:jumper?.72:.69)*size
  const groupScale=api.net?.host?1+.45*[...api.net.peers.values()].filter(p=>p.ready).length:1
  const hp=Math.ceil((boss?510:small?32:jumper?85:64)*run.level.scale*groupScale)
  const mesh=body.children[0]
  const shadeDisc=shade(group,x,z,rad*2.8,rad*2.35)
  const e={id,boss,jumper,small,body,mesh,mat:mesh.material,hp,max:hp,size,rad,shadeDisc,
   speed:(boss?.82:jumper?1.32:1.52)*(1+.13*run.area),phase:i*2.038,stun:0,slow:0,hurt:0,cool:1.48+i*.47,jump:0,
   p:body.position,tag:null,dead:false,aim:null,spawn:0}
  foes.push(e)
  makeTag(e);return e
 }
 function makeTag(e){
  e.tag?.remove()
  const t=document.createElement('div')
  t.className='enemy'+(e.boss?' big':'')
  t.innerHTML='<i></i>'
  $('tags').append(t);e.tag=t
 }
 function equip(id){
  if(!s.owned.includes(id))return
  if(toy)toy.removeFromParent()
  toy=toys[id]??=toyModel(id)
  s.toy=id
  if(run)run.wait=0
  release();api.save()
 }
 function follow(dt,instant=false){
  const p=run,ads=zoom?1:0
  zoomMag=instant?ads:zoomMag+(ads-zoomMag)*(1-Math.exp(-dt*18))
  const fps=first||zoom
  const z=first?0:4.2*(1-zoomMag)
  const f=R.toys[s.toy]
  let base=first?73:64
  if(camera.aspect<1)base+=9
  const mag=1+(f.zoom-1)*zoomMag
  fov(base/mag)
  facing.set(-sin(yaw),0,-cos(yaw));right.set(cos(yaw),0,-sin(yaw))
  camera.position.copy(pos).addScaledVector(facing,-z).addScaledVector(right,z*.235)
  camera.position.y+=1.06+z*.398
  camera.rotation.set(pitch,yaw,0,'YXZ')
  camera.updateMatrixWorld(true)
  player.rotation.y=yaw+PI/2
  player.visible=!fps
  if(toy){
   const up=fps?camera:player
   if(toy.parent!==up)up.add(toy)
   toy.visible=!zoom
   if(fps){
    toy.rotation.set(.035,.08,0)
    toy.position.set(Math.min(camera.aspect*.32,.38),-.362+.009*sin(stamp*8),-.634+nerve*.035)
    toy.scale.setScalar(.72)
   }else{
    toy.scale.setScalar(1.04)
    toy.rotation.set(0,-PI/2,-.07)
    toy.position.set(.27-nerve*.04,.268+.018*sin(stamp*9),.395)
   }
  }
 }
 function getAim(){
  ray.setFromCamera(pointer,camera)
  const {direction,origin}=ray.ray
  let nearest=Infinity,pick=null
  for(const e of foes){
   if(e.dead)continue
   center.copy(e.p);center.y+=e.rad*.87
   const along=aimVec.copy(center).sub(origin).dot(direction)
   if(along<.01)continue
   const off=ray.ray.distanceToPoint(center)
   const tolerance=e.rad*1.11+Math.min(.35,along*.016)
   if(off<tolerance&&along<nearest){nearest=along;pick=e}
  }
  if(!pick&&mobile){
   let best=.88
   for(const e of foes){
    if(e.dead)continue
    center.copy(e.p);center.y+=e.rad
    const d=aimVec.copy(center).sub(origin).normalize().dot(direction)
    if(d>best){best=d;pick=e}
   }
  }
  return pick
 }
 function pop(charge=1){
  if(!active||run.over||run.wait>0||api.ui.opened||run.waiting)return
  const id=s.toy,t=R.toys[id]
  const pick=getAim()
  if(pick){aimAt.copy(pick.p);aimAt.y+=pick.rad*.9}
  else ray.ray.at(25,aimAt)
  const origin=pos.clone().addScaledVector(right,.46).addScaledVector(facing,.67)
  origin.y+=.75
  if(first||zoom){origin.copy(camera.position).addScaledVector(facing,.78).addScaledVector(right,.13);origin.y-=.14}
  const power=t.power*run.damage*(id==='star'?.25+.75*charge:1)
  if(run.support)api.net.send('shot',{wave:run.wave,target:foes.indexOf(pick),toy:id,charge,id:run.key})
  let radius=id==='star'?1.2+1.4*charge:run.perks.includes('burst')?1.6:0
  bead(origin,aimAt.clone(),power,t.color,id==='soda'?.112:.182+.054*charge,pick,radius)
  nerve=1;run.balls++;run.wait=t.wait/run.rate
  sound(id)
 }
 function bead(from,to,power,c,r,target,radius){
  const m=new T.Mesh(bubbleGeo,color(c));m.scale.setScalar(r);m.position.copy(from);group.add(m)
  const path=to.clone().sub(from).normalize()
  beads.push({m,path,to,c,power,radius,target,r,age:0})
 }
 function castRing(p,c,r,life=.45){
  const m=floorRing(group,c)
  m.position.set(p.x,.056,p.z);pulses.push({m,r,life,ttl:life})
 }
 function destroy(part){
  if(!part)return
  part.removeFromParent()
  if(part.geometry===ringGeo||part.geometry===spotGeo)part.material.dispose()
 }
 function hurt(e,damage,energy=true){
  if(e.dead)return
  if(run.support){
   if(energy)run.special=Math.min(100,run.special+Math.min(18,damage*.26))
   flash=.1;burst(e.p.x,e.p.y+.5,e.p.z,0xffe39e,4)
   return
  }
  if(crown.foe===e){
   burst(e.p.x,e.p.y+e.rad,e.p.z,0xffe978,4,.55)
   return
  }
  const n=Math.round(damage)
  e.hp-=n;e.hurt=.14
  if(e.boss&&!e.crownLost&&e.hp<=e.max*.56){
   e.hp=Math.ceil(e.max*.56)
   crown.start(e)
  }
  if(energy){run.special=Math.min(100,run.special+Math.min(20,n*.32));run.hits++}
  if(s.hero==='frost'||run.perks.includes('trip'))e.slow=1.12
  flash=.125
  if(s.toy!=='soda'||e.hp<=0||run.hits%2===0)popup([e.p.x,e.p.y+e.rad*2.1,e.p.z],String(n),true)
  burst(e.p.x,e.p.y+e.rad,e.p.z,[0xffffbf,0xffae5f],5,.62)
  if(e.hp<=0){
   e.dead=true;run.kills++
   burst(e.p.x,e.p.y+e.rad,e.p.z,[0xffe97d,0xf39ed8,0xa9ecff],22,1.12)
   e.tag?.remove();e.body.removeFromParent();e.mat.dispose()
   destroy(e.shadeDisc);destroy(e.aim?.m)
   if(e.jumper&&!e.small&&run.area===1){
    for(const k of [-1,1])spawn('puff',e.p.x+k*.83,e.p.z,e.phase+k,true)
   }
   sound('hit')
  }
 }
 function take(n=1){
  if(run.inv>0||run.over)return
  run.hp=Math.max(0,run.hp-n);run.inv=1.28;blink=.4
  run.special=Math.min(100,run.special+9)
  sound('bump')
  if(!run.hp)finish(false)
 }
 function skill(ult){
  if(!active||run.over||api.ui.opened||run.waiting)return
  if(ult&&run.special<100||!ult&&run.cool>0)return
  if(ult)run.special=0
  else run.cool=R.heroes[s.hero].cd*(run.food==='jam'?.72:1)
  const id=s.hero
  if(run.support){run.contributed=true;api.net.send('skill',{wave:run.wave,id:run.key,ult})}
  sound('up')
  if(id==='dash'){
   if(ult){run.pulse=3;run.nextPulse=0;run.inv=Math.max(run.inv,2)}
   else{
    run.dash=.28;run.touched=new Set();run.direction=facing.clone()
    run.inv=Math.max(run.inv,.65)
    castRing(pos,0xffe04e,2)
   }
  }else if(id==='bloom'){
   const m=floorRing(group,ult?0xffdf51:0x72e98e,.42,true)
   m.position.copy(pos);m.position.y=.052;m.scale.setScalar(ult?1.1:3.8)
   const plant=new T.Group()
   if(ult){
    const flower=(x,y,z,c,r)=>{const b=new T.Mesh(bubbleGeo,color(c));b.position.set(x,y,z);b.scale.setScalar(r);plant.add(b)}
    for(let i=0;i<9;i++)flower(cos(i*TAU/9)*.39,1.32+sin(i*TAU/9)*.39,0,0xffd446,.22)
    flower(0,1.32,0,0xa86540,.325)
    for(let i=0;i<6;i++)flower(0,i*.19,0,0x64c46a,.114)
    plant.position.copy(m.position);group.add(plant)
   }else castRing(pos,0xacff98,3.8)
   fields.push({m,plant,ult,ttl:ult?8:4.15,cool:0})
  }else{
   castRing(pos,0x90ecff,ult?25:5.35,.68)
   for(const e of foes.slice())if(!e.dead&&(ult||dist(pos,e.p)<5.35)){
    e.stun=ult?4:2.32
    e.slow=1.55
    hurt(e,ult?114:39,!ult)
    burst(e.p.x,2,e.p.z,[0x9ee2ff,0xfdfbff],16)
   }
  }
 }
 function hop(e,t,dt){
  if(crown.foe===e){
   if(e.aim){destroy(e.aim.m);e.aim=null}
   e.p.y=.16+.14*sin(t*4)
   e.storm=(e.storm??.78)-dt
   if(e.storm<=0){
    e.storm=1.95
    const m=floorRing(group,0xea624d,.68,true)
    m.position.set(pos.x,.032,pos.z);m.scale.setScalar(stormRadius)
    explosions.push({m,ttl:1.5})
   }
   return
  }
  if(e.stun>0){e.stun-=dt;return}
  const p=e.p,d=dist(pos,p)
  const a=Math.atan2(pos.x-p.x,pos.z-p.z)
  e.body.rotation.y=a
  if(e.aim){
   const j=e.aim;j.ttl-=dt
   const k=within(1-j.ttl/j.duration,0,1)
   j.m.material.opacity=.55+.4*sin(8*k)
   if(k<.44){e.body.scale.y=e.size*(1-.34*sin(k/.44*PI))}
   else{
    const f=(k-.44)/.56
    p.lerpVectors(j.origin,j.to,f)
    p.y=sin(f*PI)*(e.boss?3.2:2.4)
   }
   if(k>=1){
    destroy(j.m);e.aim=null;p.y=0
    burst(p.x,.15,p.z,[0xf2b286,0xff85a9],14)
    if(dist(pos,p)<j.r&&pos.y<.52)take(e.boss?2:1)
    if(e.boss||run.area===1){
     const m=floorRing(group,0xff6656,.84);m.position.set(p.x,.11,p.z)
     warning.push({m,r:.02,hit:false})
    }
   }
   return
  }
  if(run.elapsed<run.delay||run.over)return
  const rate=e.slow>0?.5:1
  e.cool-=dt*rate
  if((e.boss||e.jumper)&&e.cool<=0){
   const r=e.boss?2.42:1.57
   const to=pos.clone();to.y=0
   limit(to,e.boss?11.3:12.55)
   const m=floorRing(group,0xff634a,.67,true)
   m.position.set(to.x,.035,to.z);m.scale.setScalar(r)
   const duration=e.boss?1.68:1.32
   e.aim={to,m,origin:p.clone(),r,ttl:duration,duration}
   e.cool=e.boss?2.5:3.08
  }else{
   const turn=a+Math.min(d*.08,.47)*sin(t*1.6+e.phase)
   if(d>e.rad+.52){
    const step=dt*e.speed*rate
    p.x+=sin(turn)*step;p.z+=cos(turn)*step
   }else if(pos.y<.58)take(1)
   for(const other of foes)if(other!==e&&!other.dead){
    const len=dist(p,other.p),min=other.rad+e.rad
    if(len<min&&len>.001){
     const k=(min-len)*Math.min(.6,dt*4.2)/len
     p.x+=(p.x-other.p.x)*k;p.z+=(p.z-other.p.z)*k
    }
   }
   limit(p,13.35)
   p.y=Math.abs(sin(t*3.7+e.phase))*(e.boss?.08:.17)
  }
 }
 function tickEffects(dt){
  const p=run
  if(p.pulse>0&&(p.nextPulse-=dt)<=0){
   p.pulse--;p.nextPulse=.45
   castRing(pos,0xffdd38,12,.6)
   for(let i=0;i<16;i++){
    const v=polar(10,TAU*i/16+stamp).add(pos);v.y+=1.1
    const a=pos.clone();a.y+=.92
    bead(a,v,2,0xffcc44,.13,null,0)
   }
   for(const e of foes.slice())if(dist(pos,e.p)<12)hurt(e,45,false)
  }
  for(let i=fields.length-1;i>=0;i--){
   const f=fields[i];f.ttl-=dt;f.cool-=dt
   if(f.ttl<=0){destroy(f.m);f.plant.removeFromParent();fields.splice(i,1);continue}
   if(f.ult)f.plant.rotation.y=Math.atan2(camera.position.x-f.plant.position.x,camera.position.z-f.plant.position.z)
   if(f.cool<=0){
    if(!f.ult){
     if(dist(f.m.position,pos)<3.8){
      p.hp=Math.min(p.max,p.hp+1)
      burst(pos.x,.63,pos.z,0x8cffab,7)
     }
     f.cool=1.37
    }else{
     const target=foes.filter(e=>!e.dead).sort((a,b)=>dist(pos,a.p)-dist(pos,b.p))[0]
     if(target){
      const origin=f.m.position.clone();origin.y=1.33
      bead(origin,target.p.clone(),19,0xffc940,.14,target,.6)
     }
     f.cool=.39
    }
   }
  }
  for(let i=warning.length-1;i>=0;i--){
   const w=warning[i]
   w.r+=dt*waveSpeed;w.m.scale.setScalar(w.r)
   if(!w.hit&&Math.abs(dist(pos,w.m.position)-w.r)<.4&&pos.y<.25){w.hit=true;take(1)}
   if(w.r>waveReach){destroy(w.m);warning.splice(i,1)}
  }
  for(let i=explosions.length-1;i>=0;i--){
   const x=explosions[i]
   x.ttl-=dt;x.m.material.opacity=.58+.22*cos(x.ttl*11)
   if(x.ttl<=0){
    const a=x.m.position
    if(dist(a,pos)<stormRadius&&pos.y<.45)take(1)
    castRing(a,0xff7989,2.36);burst(a.x,.26,a.z,[0xffbb4f,0xfebaee],16)
    destroy(x.m);explosions.splice(i,1)
   }
  }
  for(let i=pulses.length-1;i>=0;i--){
   const w=pulses[i];w.ttl-=dt
   w.m.scale.setScalar(w.r*(1-w.ttl/w.life));w.m.material.opacity=Math.max(0,w.ttl/w.life)
   if(w.ttl<=0){destroy(w.m);pulses.splice(i,1)}
  }
  for(let i=beads.length-1;i>=0;i--){
   const b=beads[i],a=b.m.position
   b.age+=dt
   if(b.target&&!b.target.dead){
    b.to.copy(b.target.p);b.to.y+=b.target.rad*.91
    b.path.copy(b.to).sub(a).normalize()
   }
   const step=dt*29.5,d=a.distanceTo(b.to)
   const before=a.clone()
   a.addScaledVector(b.path,Math.min(step,d))
   const ray=new T.Line3(before,a)
   let picked=null
   for(const e of foes)if(!e.dead){
    center.copy(e.p);center.y+=e.rad*.9
    ray.closestPointToPoint(center,true,aimVec)
    if(center.distanceToSquared(aimVec)<(e.rad+b.r)**2){picked=e;break}
   }
   if(picked||d<step+.01||a.y<0||b.age>1.32){
    if(picked)hurt(picked,b.power)
    if(b.radius&&b.age<=1.32){
     castRing(a,0xfabcff,b.radius)
     for(const e of foes.slice())if(!e.dead&&e!==picked&&dist(e.p,a)<b.radius+e.rad)hurt(e,b.power*.6)
    }
    destroy(b.m);beads.splice(i,1)
   }
  }
 }
 function clearRound(){
  crown.hide()
  for(const e of foes){
   e.tag?.remove();e.body.removeFromParent();e.mat.dispose();destroy(e.shadeDisc);destroy(e.aim?.m)
  }
  for(const x of [...pulses,...warning,...beads,...explosions,...fields]){destroy(x.m);x.plant?.removeFromParent()}
  for(const q of [foes,pulses,warning,beads,explosions,fields])q.length=0
  release()
 }
 function finish(won){
  if(run.over)return
  run.over=true;run.won=won
  const r=R.finish(s,run,won,run.time)
  run.reward=r.reward||{}
  if(api.net?.host)api.net.send('play',{phase:'result',id:run.key,won,crowns:run.crowns})
  api.save();release()
  if(won)sound('finish')
  api.open('prize')
 }
 function choose(id){
  if(!run.options?.includes(id))return
  run.options=null;run.perks.push(id)
  if(id==='energy')run.special=100
  if(id==='care'){run.max+=2;run.hp=Math.min(run.max,run.hp+4)}
  if(id==='big')run.damage*=1.35
  if(id==='quicker')run.rate*=1.3
  if(s.hero==='bloom')run.hp=Math.min(run.max,run.hp+2)
  run.wave++;run.cool=0;run.pulse=0;run.wait=0;run.dash=0
  clearRound();api.ui.close();nextWave();api.redraw()
 }
 function step(dt,time,input,paused){
  const p=run
  stamp=time
  if(paused||p.over||p.waiting)return {speed:0,dir:null,ground:0,first:first||zoom}
  p.time+=dt;p.elapsed+=dt;p.inv=Math.max(0,p.inv-dt)
  p.wait=Math.max(0,p.wait-dt);p.cool=Math.max(0,p.cool-dt)
  nerve=Math.max(0,nerve-dt*6.7)
  blink=Math.max(0,blink-dt);flash=Math.max(0,flash-dt)
  if(!p.support&&run.area===2&&(p.storm-=dt)<=0){
   p.storm=4.1
   for(const j of [-1,0,1]){
    const m=floorRing(group,0xe75192,.76,true)
    m.position.set(pos.x+cos(yaw)*j*3.7,.03,pos.z-sin(yaw)*j*3.7);m.scale.setScalar(stormRadius)
    explosions.push({m,ttl:1.72})
   }
  }
  const dx=Number(input.x),dz=Number(input.z)
  if(dx||dz)crown.cancel()
  const speed=(s.hero==='dash'?6.15:5.34)*(zoom?.68:1)
  moving=Math.hypot(dx,dz)
  if(p.dash>0){
   p.dash-=dt
   pos.addScaledVector(p.direction,dt*18);burst(pos.x,.6,pos.z,0xffd451,3,.6)
   for(const e of foes)if(!e.dead&&dist(pos,e.p)<e.rad+2.4&&!p.touched.has(e)){
    p.touched.add(e);hurt(e,47)
    e.p.addScaledVector(p.direction,1.5);limit(e.p,12)
   }
  }else if(crown.goal){
   const v=crown.goal.clone().sub(pos);v.y=0
   const length=v.length()
   pos.addScaledVector(v.normalize(),Math.min(length,speed*dt));moving=length>.05?1:0
  }else{
   const v=cameraMovement(input,yaw)
   pos.x+=v.x*speed*dt;pos.z+=v.z*speed*dt
  }
  limit(pos)
  if(crown.foe){
   crown.update(time)
   if(!p.support){
    const mine=insideCrown(pos,crown.at)
    const helper=mine?null:helperAtCrown(api.net?.peers,p,crown.at)
    if(mine||helper){
     p.crowns.push(helper||api.net?.id||'solo')
     recoverCrown(mine)
    }
   }
  }
  follow(dt)
  focus=getAim()
  if(fire){
   holding+=dt
   if(s.toy==='soda')pop()
  }
  island.tick(time)
  for(const e of foes)if(!e.dead){
   e.hurt=Math.max(0,e.hurt-dt);e.slow=Math.max(0,e.slow-dt)
   e.mat.emissive.set(e.hurt>0?0xffc264:e.shielded?0xffd452:e.stun>0?0x45bfee:e.slow>0?0x235881:0)
   e.body.scale.y=e.size*(1+.042*sin(time*5+e.phase))
   e.shadeDisc.position.set(e.p.x,.024,e.p.z)
   if(!p.support)hop(e,time,dt)
   else if(e.to){e.p.lerp(e.to,Math.min(1,dt*15));e.stun=Math.max(0,e.stun-dt)}
  }
  if(!p.over)tickEffects(dt)
  if(!p.support&&!p.over&&foes.length&&foes.every(e=>e.dead)){
   if(p.wave===3)finish(true)
   else{
    p.options=(p.wave===1?['burst','quicker','care']:['big','energy','trip'])
    api.open('perk')
   }
  }
  return {speed:speed*moving,dir:yaw+PI/2,ground:0,first:first||zoom}
 }
 function recoverCrown(mine){
  const boss=crown.foe
  run.special=100
  if(mine&&boss){
   yaw=Math.atan2(pos.x-boss.p.x,pos.z-boss.p.z)
   pitch=first?-.015:-.18
   release();pointer.set(0,0)
  }
  if(!mine)toast('队友夺冠 · 大招已满')
  crown.recover()
 }
 function orient(dx,dy){
  const sensitivity=turnSpeed*(mobile?.005:.0032)/(1+zoomMag*1.5)
  yaw-=dx*sensitivity;pitch=within(pitch-dy*sensitivity,-1.03,.67)
 }
 function scope(on){
  if(on===zoom)return
  if(on){
   const e=getAim()
   if(e){
    const d=e.p.clone().sub(pos);d.y+=e.rad*.91-1.06
    yaw=Math.atan2(-d.x,-d.z);pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
   }else{
    const dir=ray.ray.direction
    yaw=Math.atan2(-dir.x,-dir.z);pitch=Math.asin(within(dir.y,-.84,.58))
   }
   pointer.set(0,0)
  }else if(!first){pitch=within(pitch,-.48,-.11)}
  zoom=on
 }
 function beginFire(){
  fire=true;holding=0
  if(s.toy!=='star')pop()
 }
 function endFire(){
  if(s.toy==='star'&&fire)pop(within(holding/.8,0,1))
  fire=false;holding=0
 }
 function pointerDown(e){
  lastX=e.clientX;lastY=e.clientY
  if(!locked&&!zoom&&!mobile)pointer.set(2*lastX/innerWidth-1,1-2*lastY/innerHeight)
  if(e.pointerType==='mouse')return
  if(e.button===2)scope(true)
  else if(e.button===0&&e.pointerType!=='touch')beginFire()
 }
 // Pointer events bracket the entire gesture. Mouse events also report the
 // second button in a chord, so holding the lens never swallows a bubble.
 canvas.addEventListener('mousedown',e=>{
  if(!active||run.over||api.ui.opened||e.sourceCapabilities?.firesTouchEvents)return
  if(e.button===2)scope(true)
  if(e.button===0)beginFire()
  if(e.button===1)e.preventDefault()
 })
 window.addEventListener('mouseup',e=>{
  if(!active||api.ui.opened||e.sourceCapabilities?.firesTouchEvents)return
  if(e.button===2)scope(false)
  if(e.button===0&&fire)endFire()
 })
 function pointerMove(e,drag){
  if(locked)orient(e.movementX,e.movementY)
  else if(zoom||e.pointerType==='touch'){
   if(drag||zoom&&e.pointerType==='mouse')orient(e.clientX-lastX,e.clientY-lastY)
  }else if(drag&&e.buttons===4)orient(e.movementX,e.movementY)
  else pointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
  lastX=e.clientX;lastY=e.clientY
 }
 function pointerUp(e){
  if(e.pointerType==='mouse')return
  if(e.button===2)scope(false)
  if(e.button===0)endFire()
 }
 function release(){fire=false;holding=0;zoom=false}
 function pause(){
  if(!active||api.ui.opened||run.over)return
  release();api.open('pause')
 }
 function escape(id){if(id==='pause')api.ui.close()}
 function stop(){
  active=false
  clearRound()
  if(island)island.root.visible=false
  if(document.pointerLockElement)document.exitPointerLock()
  document.body.classList.remove('combat')
  toy?.removeFromParent()
  $('tags').innerHTML=''
  $('tags').hidden=false
  canvas.style.cursor='grab'
 }
 function switchView(){
  release();first=!first
  s.view=first?'first':'third';api.save()
  pitch=first?-.058:-.16
 }
 function lock(){
  if(document.pointerLockElement)return document.exitPointerLock()
  if(!canvas.requestPointerLock)return
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
 document.addEventListener('pointerlockchange',()=>{
  locked=document.pointerLockElement===canvas
  pointer.set(0,0);release()
 })
 function key(code){
  if(code==='KeyC')crown.follow()
  if(code==='KeyV')switchView()
  if(code==='KeyE')skill(false)
  if(code==='KeyQ')skill(true)
  if(code==='Space')jump()
  if(code==='KeyF')lock()
  if(code==='KeyZ')scope(!zoom)
  if(/^Digit[123]$/.test(code))command('swap',Object.keys(R.toys)[+code[5]-1])
 }
 function hud(){
  const h=R.heroes[s.hero]
  $('tags').hidden=false
  canvas.style.cursor='none'
  for(const e of foes)if(!e.dead)makeTag(e)
  const kit=Object.keys(R.toys).map((id,i)=>s.owned.includes(id)?
   element('swap:'+id,id,R.toys[id].name,'choice-kit '+(s.toy===id?'equipped':''),`<b>${i+1}</b>`):'').join('')
  $('hud').innerHTML=`<div id="flinch"></div><div id="glass"></div><div id="cross"><i></i></div><div id="compass"></div>
   <div class="arena-health"><img src="manor/xiaoya.png" class="original-duck" alt="" draggable="false"><div><span id="hearts"></span><div class="charge"><i id="charge"></i></div></div></div>
   <div class="wavebox">${I('portal',29)} ${run.wave} / 3 <span></span> ${I('paw',25)} <b id="left"></b></div>
   <div id="host-pause" role="status" hidden>等房主继续</div>
   <button id="dodge" data-do="leap" aria-label="跳过落点或波纹 [空格]" aria-keyshortcuts="Space" hidden><b>跳</b></button>
   <div class="top-right">${element('perspective','rotate','切换视角 [V]','mini glass')+element('pause','settings','暂停 [Esc]','mini glass')}</div>
   <div class="equipment">${kit}</div>
   <div class="tech">${element('skill',s.hero,h.skill+' [E] · '+h.desc,'orb skill','<b>E</b>')+element('ult','star',h.ult+' [Q] · '+h.big,'orb ult','<b>Q</b>')+element('zoom','lens','切换开镜 [Z]','orb zoom','<b>Z</b>')+element('leap','paw','跳跃 [空格]','orb leap')+element('emit',s.toy,'释放泡泡','orb emit')}</div>
   <div id="fight-hint">${mobile?'滑动转向 · 轻点泡泡':'左键泡泡　右键开镜　中键拖动转向　F 锁定鼠标'}</div>`
  const emit=$('hud').querySelector('.emit')
  emit.onpointerdown=e=>{emit.setPointerCapture(e.pointerId);beginFire()}
  emit.onpointerup=emit.onpointercancel=endFire
  lastHp=''
 }
 let lastHp='',lastEdge=0
 function tickUI(){
  if(!run||!active)return
  const p=run
  $('tags').hidden=!!api.ui.opened
  const hp=p.hp+'/'+p.max
  if(hp!==lastHp){
   $('hearts').innerHTML=Array.from({length:p.max},(_,i)=>`<i style="opacity:${p.hp>i?1:.23}">${I('heart',20)}</i>`).join('')
   lastHp=hp
  }
  const alive=foes.filter(e=>!e.dead)
  $('left').textContent=alive.length
  $('charge').style.width=p.special+'%'
  const a=$('hud').querySelector('.skill'),u=$('hud').querySelector('.ult')
  a.classList.toggle('cooling',p.cool>0)
  a.querySelector('b').textContent=p.cool>0?Math.ceil(p.cool)+'s':'E'
  u.classList.toggle('cooling',p.special<100)
  u.querySelector('b').textContent=p.special<100?Math.floor(p.special)+'%':'Q'
  u.classList.toggle('charged',p.special>=100)
  const cross=$('cross')
  cross.style.left=50*(1+pointer.x)+'%';cross.style.top=50*(1-pointer.y)+'%'
  cross.className=(focus?'found ':'')+(flash>0?'hit ':'')+(holding>.76?'ready':'')
  cross.style.setProperty('--fill',Math.min(360,holding*450)+'deg')
  cross.classList.toggle('charging',fire&&s.toy==='star')
  $('glass').style.opacity=zoomMag>.03?String(zoomMag):'0'
  $('flinch').style.opacity=String(blink*1.6)
  $('host-pause').hidden=!p.waiting||p.over||!!api.ui.opened
  const dodge=$('dodge')
  const eta=p.support||p.over||api.ui.opened?Infinity:impactIn(pos,p.inv,foes,explosions,warning)
  dodge.hidden=eta>.93
  if(!dodge.hidden){
   dodge.style.setProperty('--soon',Math.round((1-eta/.93)*360)+'deg')
   dodge.classList.toggle('now',eta<=.415)
   dodge.firstChild.textContent=eta<=.415?'跳':'!'
  }
  $('fight-hint').hidden=p.time>6||zoom||!dodge.hidden||p.waiting
  const invis=[]
  for(const e of alive){
   const a=screen(e.p.x,e.p.y+e.rad*2.1+.16,e.p.z)
   const visible=a.visible&&a.x>8&&a.x<innerWidth-8&&a.y>0
   e.tag.hidden=!visible
   if(!visible)invis.push(e)
   else{
    e.tag.style.transform=`translate(${a.x}px,${a.y}px) translate(-50%,-100%)`
    e.tag.firstChild.style.width=100*e.hp/e.max+'%'
   }
  }
  const arrow=$('compass')
  arrow.hidden=!invis.length
  if(invis.length){
   const e=invis.sort((a,b)=>dist(a.p,pos)-dist(b.p,pos))[0]
   const a=angleDelta(yaw,Math.atan2(pos.x-e.p.x,pos.z-e.p.z))
   arrow.style.transform=`translate(-50%,-50%) rotate(${-a}rad) translateY(-29vmin)`
  }
 }
 function sheet(id){
  const p=run
  if(id==='perk'){
   const list=p.options.map(k=>{
    const [i,name,note]=perks[k]
    return btn('perk:'+k,name,I(i,54)+`<b>${name}</b><span class="info">${note}</span>`,'order boost')
   }).join('')
   return dialog('star','选一个强化',`<div class="orders">${list}</div>`)
  }
  if(id==='pause')return dialog('settings','稍歇一会儿',`<div class="facts">
   <div class="help-row">${I('pop',32)}<b>泡泡</b><span>左键释放，右键开镜。星星镜按住蓄力</span></div>
   <div class="help-row">${I(s.hero,32)}<b>技能</b><span>E　${R.heroes[s.hero].skill}　　Q　${R.heroes[s.hero].ult}</span></div>
    <div class="help-row">${I('paw',32)}<b>闪避</b><span>跑出红圈，或在「跳」亮起时轻点、按空格</span></div>
    <div class="help-row">${I('trophy',32)}<b>夺冠</b><span>全队都能跑进金圈破盾。点王冠或按 C 追上它</span></div>
   <div class="help-row">${I('rotate',32)}<b>视角</b><span>按住中键拖动转向，F 锁定或释放鼠标，V 切换视角</span></div></div>
   <label class="turn-speed"></label>
   <div class="row">${pill('home','house','回庄园','cream')+pill('resume','check','继续')}</div>`)
  if(id==='prize'&&p.support)return dialog('party',p.won?'支援成功':'本次结束','<div class="row rewards">'+rewardRow(p.reward)+'</div><div class="row">'+pill('home','house','回庄园')+'</div>')
  if(id==='prize')return dialog(p.won?'trophy':'heart',p.won?'通关啦':'再接再厉',`<div class="detail"><div class="showroom area${p.area}">${art(p.won?'king':'puff')}</div>
   <div class="spec"><h3>${p.level.name}</h3>
   <div class="row">${I('paw',26)} × ${p.kills}　${Math.ceil(p.time)}s</div>
   ${p.won?'<div class="row rewards">'+rewardRow(p.reward)+'</div>':'<p>试着跳过波纹，离开红圈。</p>'}
   </div></div><div class="row">${pill('again','rotate','再来','cream')+pill('home','house','回庄园')}</div>`)
 }
 function command(op,k){
  switch(op){
   case 'resume':api.ui.close();return
   case 'home':api.home();return
   case 'again':{
    const i=run.area
    api.ui.close();stop();R.enter(s,i);start(i,'');api.redraw();return
   }
   case 'perk':return choose(k)
   case 'swap':if(s.owned.includes(k)){equip(k);hud()}return
   case 'zoom':scope(!zoom);return
   case 'pause':pause();return
   case 'skill':return skill(false)
   case 'ult':return skill(true)
   case 'leap':return jump()
   case 'follow':return crown.follow()
   case 'perspective':switchView();return
  }
 }
 // Room owner simulates the monsters. Helpers see interpolated snapshots and
 // can contribute bubbles or a hero skill, never an arbitrary damage command.
 function snapshot(){
  if(!run||!active||run.support)return null
  return {area:run.area,id:run.key,wave:run.wave,time:run.time,hp:run.hp,max:run.max,kills:run.kills,
    waiting:!!api.ui.opened,over:run.over,won:run.won,shield:foes.indexOf(crown.foe),
     crown:crown.foe?[crown.at.x,crown.at.z]:null,crowns:run.crowns,
    mobs:foes.map(e=>[e.id,e.p.x,e.p.y,e.p.z,e.body.rotation.y,e.hp,e.max,e.small])}
 }
 function receive(w){
  if(!run.support||run.over||!active||!Array.isArray(w.mobs)||w.mobs.length>28||!Number.isSafeInteger(w.id))return
  if(run.synced&&w.id!==run.key)return
  if(!w.mobs.every(a=>Array.isArray(a)&&a.length>=7&&['puff','hopper','king'].includes(a[0])&&a.slice(1,7).every(n=>Number.isFinite(n)&&Math.abs(n)<10000)&&a[6]>0))return
  if(w.wave!==run.wave||!run.synced){
   clearRound();run.wave=w.wave;run.synced=true;run.key=w.id;run.cool=0
   pos.set([0,2.8,-2.8,4.9][api.net.seat],0,7.2);yaw=0;pitch=first?-.065:-.155
   api.redraw()
  }
  run.waiting=!!w.waiting;run.hp=within(Number(w.hp)||0,0,14);run.max=within(Number(w.max)||10,1,14)
  if(Array.isArray(w.crowns)&&w.crowns.length<=2&&w.crowns.length>run.crowns.length&&w.crowns.every(n=>typeof n==='string'&&n.length<=16)){
   const mine=w.crowns.slice(run.crowns.length).includes(api.net.id)
   run.crowns=w.crowns.slice()
   if(mine)run.contributed=true
   recoverCrown(mine)
  }
  if(w.over){
   crown.hide()
   run.over=true;run.won=w.won===true
   run.reward={}
   if(run.won&&(run.balls||run.contributed)){
    run.reward={coin:16,gem:1}
    s.bag.coin+=16;s.bag.gem++;s.xp+=10
    api.save()
   }
   api.open('prize')
   return
  }
  w.mobs.forEach(([id,x,y,z,rot,hp,max,small],i)=>{
   const e=foes[i]||spawn(id,x,z,i,!!small)
   e.shielded=w.shield===i
   e.to=new T.Vector3(x,y,z)
   e.body.rotation.y=rot
   e.hp=hp;e.max=max
   if(!e.dead&&hp<=0){
    e.dead=true;e.body.visible=false;e.shadeDisc.visible=false;e.tag?.remove()
    burst(x,y+.7,z,[0xffdb7c,0xfff5be],12)
   }
  })
  const boss=Number.isInteger(w.shield)&&foes[w.shield]
  if(crown.foe&&crown.foe!==boss)crown.hide()
  if(boss?.boss&&!boss.dead&&crownPoint(w.crown))crown.start(boss,w.crown)
 }
 function assist(p,kind,data){
  if(run.support||!active||run.over||api.ui.opened||data.id!==run.key||data.wave!==run.wave)return
  if(p.round!==run.key){p.round=run.key;p.wait=p.skillWait=p.ultWait=0}
  const at=p.target.clone();limit(at)
  if(kind==='shot'){
   if(!Object.hasOwn(R.toys,data.toy)||!Number.isInteger(data.target)||run.time<(p.wait||0))return
   const target=foes[data.target],toy=R.toys[data.toy]
   if(!target||target.dead)return
   p.wait=run.time+toy.wait*.75
   const damage=toy.power*(data.toy==='star'?.25+.75*within(Number(data.charge)||0,0,1):1)
   at.y+=1
   bead(at,target.p.clone(),damage,toy.color,.16,target,data.toy==='star'?1.9:0)
  }else if(kind==='skill'){
   const special=data.ult===true,key=special?'ultWait':'skillWait'
   if(run.time<(p[key]||0))return
   p[key]=run.time+(special?7:R.heroes[p.hero].cd*.75)
   const color=p.hero==='dash'?0xffd644:p.hero==='frost'?0x60dfff:0x61ffa7
   castRing(at,color,special?13:5)
   if(p.hero==='bloom')run.hp=Math.min(run.max,run.hp+(special?4:2))
   for(const e of foes.slice())if(!e.dead&&(special||dist(e.p,at)<5.5)){
    if(p.hero==='frost')e.stun=2.3
    hurt(e,special?79:27,false)
   }
  }
 }
 return {snapshot,assist,receive,get support(){return !!run?.support},step,start,stop,pause,release,hud,command,escape,key,pointerDown,pointerMove,pointerUp,tickUI,sheet,
 get stats(){return run},get enemies(){return foes},get zoomed(){return zoom}}
}
