import {shuffled} from './rules.mjs'
import {pic,portrait,btn,names} from './art.js'
import {bend} from '../gate-path.mjs'
import {clay,softShadow} from '../town-clay.js'

export const stamps=['bow','cherry','shell','heart','crown','flower','star','berry','spectacles']
const palette=['#ec7666','#57c2a5','#8595dc','#f3b548','#79c4fa','#da8ece','#a2ce58']
const hideouts=[
 [-3.05,1.22,'绒绒身后，找找衣铺的门口'],[3.16,.32,'小窝前有一盆花'],[-2.92,-3.7,'衣铺和长椅之间'],
 [2.91,-6.3,'麦麦和面包香之间'],[-3.1,-7.61,'蜂蜜长椅的另一头'],[3.12,-10.57,'烘焙屋后面的花盆'],
 [-3.11,-12.76,'花房前的石阶'],[3,-15.92,'正对花房的街边'],[-2.98,-18.81,'小猫梨梨背后'],
 [3.1,-21.18,'邮局的台阶旁'],[-2.94,-23.45,'邮局对面的矮花丛'],[2.95,-26.55,'拱门前最后一个弯道']
]
const label=i=>['红','绿','紫','橙','蓝','粉','青'][i]+'彩蛋'
const dist=(p,to)=>Math.hypot(p.x-bend(to.z)-to.x,p.z-to.z)
function egg(i){
 const k=clay(),c=palette[i],gold=0xffcf5e,white=0xfff6d6
 k.lathe(c,[[0,-.28],[.11,-.265],[.184,-.218],[.221,-.142],[.231,-.052],[.21,.059],[.17,.16],[.107,.25],[.046,.284],[0,.291]])
 for(const s of [-1,1])k.ring(white,0,-.06+s*.086,0,.224,.015,Math.PI/2)
 k.ring(0xffbc55,0,-.069,0,.229,.014,Math.PI/2)
 for(let j=0;j<9;j++){
  const p=k.at(0,0,0,j*2*Math.PI/9)
  p.box(j%2?gold:white,0,-.057,.231,.083,.083,.018,.012,.785)
  p.bead(white,0,.115,.193,.02)
 }
 for(const dir of [-1,1])k.ball(0x78b752,dir*.067,.307,0,.045,.087,.032,-dir*1.02)
 k.bead(0xf48b5c,0,.296,.025,.035)
 const model=k.mesh()
 model.userData.egg=i
 return model
}

function treasure({tier,live,meter,sfx,say,end,slow},{street,position,walk}){
 const count=[3,5,7][tier]
 const spots=shuffled(hideouts).slice(0,count).map(([x,z,clue],i)=>{
  const model=egg(i),shadow=softShadow(.74,.49,.65)
  model.position.set(bend(z)+x,.438,z)
  shadow.position.set(model.position.x,.103,z)
  street.add(model,shadow)
  return {x,z,clue,i,model,shadow,found:false}
 })
 let collected=0,tip=null,near=null,time=0,guides=0
 const buttons=spots.map((a,i)=>btn('egg-'+i,label(i),'<span style="--egg:'+palette[i]+'">'+pic('seek')+'</span>','f-egg',i+1))
 live.innerHTML='<div class="f-prizes">'+buttons.join('')+'</div><div class="f-clue"></div>'
 const tray=live.firstElementChild,clue=live.lastElementChild
 function draw(){
  meter.textContent=collected+' / '+count
  for(const spot of spots){
   const el=tray.children[spot.i]
   el.disabled=spot.found;el.setAttribute('aria-pressed',spot===tip)
   el.onclick=()=>reveal(spot)
   if(spot.found)el.innerHTML=pic('tick')
  }
  if(near){
   clue.innerHTML=btn('collect','拾取'+label(near.i),pic('hand')+'拾取','f-pick','E')
   clue.firstElementChild.onclick=()=>pick(near)
  }else if(tip){
   clue.innerHTML=btn('hint-walk',tip.clue+'，走到附近',pic('walk')+tip.clue,'f-pick')
   clue.firstElementChild.onclick=()=>guide(tip)
  }else clue.replaceChildren()
 }
 function reveal(spot){
  if(!spot||spot.found)return
  if(spot===near)return pick(spot)
  if(spot===tip)return guide(spot)
  tip=spot;sfx('on');draw()
  if(near)say(tip.clue)
 }
 function guide(spot){
  if(!spot||spot.found)return
  if(!spot.used){spot.used=true;guides++}
  walk({x:spot.x-Math.sign(spot.x)*.65,z:spot.z+.52})
 }
 function pick(spot){
  if(!spot||spot.found)return
  if(dist(position,spot)>1.86){tip=spot;guide(spot);draw();return}
  walk(null);spot.found=true;collected++;spot.model.removeFromParent();spot.shadow.removeFromParent()
  sfx('coin');near=null;tip=null;draw()
  if(count===collected)end(Math.max(10,200*count-20*guides-Math.round(time)))
 }
 draw()
 return {
  touch(i){pick(spots[i])},
  key(code,e){
   const numeric=/^Digit[1-7]$/.test(code)
   if(!numeric&&code!=='KeyE')return false
   if(!e.repeat){
    if(numeric)reveal(spots[+code.at(-1)-1])
    else if(near)pick(near)
    else if(tip)guide(tip)
    else say('点一枚彩蛋看线索')
   }
   return true
  },
  step(dt){
   time+=dt
   const next=spots.find(a=>!a.found&&dist(position,a)<1.6)||null
   if(next!==near){near=next;draw()}
   for(const e of spots)if(!e.found&&!slow){
    const signal=e===tip&&e.used||e===near
    e.model.rotation.y=time*(signal?2.7:.43)
    e.model.position.y=.426+(.5+.5*Math.sin(time*3+e.i))*(signal?.165:.05)
   }
  },
  destroy(){
   walk(null)
   for(const s of spots){
    s.model.removeFromParent();s.model.geometry.dispose()
    s.shadow.removeFromParent();s.shadow.geometry.dispose();s.shadow.material.dispose()
   }
  }
 }
}

function post({tier,live,meter,say,end,sfx},{locals,position,walk}){
 const total=[2,3,6][tier],n=Math.min(3,total)
 let bags=[],addresses=[],served=0,time=0,misses=0,chosen=null,round=0
 function load(){
  round++
  bags=shuffled(stamps).slice(0,n+tier)
  addresses=shuffled(locals.goals).slice(0,n).map((to,i)=>({to,seal:bags[i],done:false}))
  bags=shuffled(bags)
 }
 function ask(a){
  if(!a||a.done)return
  if(dist(position,a.to)>1.06){chosen=null;draw();walk(a.to);return}
  walk(null);chosen=a;sfx('hello');draw()
 }
 function deliver(key){
  if(!chosen||!key)return
  if(dist(position,chosen.to)>1.56){chosen=null;draw();return}
  if(chosen.seal!==key){misses++;say('我在等有'+names[chosen.seal]+'的那一封。');sfx('off');return}
  chosen.done=true;chosen=null;served++
  bags=bags.filter(v=>v!==key)
  sfx('coin')
  if(served===total)return end(Math.max(10,total*200-Math.round(time)-misses*25))
  if(served===n){load();say('第二袋信到了')}
  draw()
 }
 function draw(){
  meter.textContent=(tier===2?'第 '+round+' 袋 · ':'')+served+' / '+total
  if(!chosen){
   live.innerHTML=addresses.map(({to})=>btn('friend-'+to.who,'去找'+to.name,portrait(to.who), 'f-friend')).join('')
   addresses.forEach((a,i)=>{
    const el=live.children[i];el.disabled=a.done
    if(a.done)el.insertAdjacentHTML('beforeend',pic('tick'))
    el.onclick=()=>ask(a)
   })
  }else{
   live.innerHTML='<span class="f-ask" role="status" aria-label="'+chosen.to.name+'要'+names[chosen.seal]+'的信">'+portrait(chosen.to.who)+pic(chosen.seal)+'</span>'+
    bags.map((seal,i)=>btn('letter-'+seal,names[seal]+'信',pic('letter')+pic(seal),'f-letter',i+1)).join('')
   bags.forEach((seal,i)=>live.children[i+1].onclick=()=>deliver(seal))
  }
 }
 function meet(to){
  const a=addresses.find(x=>x.to===to)
  if(!a||a.done){say('这位邻居的信已送齐');return}
  ask(a)
 }
 load();draw()
 return {
  meet,
  key(code,e){
   if(/^Digit[1-5]$/.test(code)){
    const i=+code.at(-1)-1
    if(!e.repeat){if(chosen)deliver(bags[i]);else ask(addresses[i])}
   }else if(code==='KeyE'){
    if(!e.repeat){
     if(chosen)say('选带有'+names[chosen.seal]+'的信')
     else ask(addresses.filter(a=>!a.done).sort((a,b)=>dist(position,a.to)-dist(position,b.to))[0])
    }
   }else return false
   return true
  },
  step(dt){
   time+=dt
   if(chosen&&dist(position,chosen.to)>1.56){chosen=null;draw()}
  },
  destroy(){walk(null)}
 }
}

export const errands=(ctx,env)=>ctx.id==='mail'?post(ctx,env):treasure(ctx,env)
