import * as T from 'three'
import * as R from './rules.mjs'
import {clay} from '../town-clay.js'
import {makePath,within,dist,bounds} from './walk.mjs'
import {plotModel,buildingModel,lightWindows} from './farm-art.js'
import {farmLand,setAt,shade} from './land.js'
import {createHarbor} from './harbor.js'
import {createScenery} from './scenery.js'
import {createWeather} from './weather.js'
import {player,camera,canvas,scene,scenery as root,gesture,burst,fov,screen,resetPose,farmLight} from './view.js'
import {cameraMovement,facingAngle,angleDelta} from '../movement.mjs'
import {dragAngles} from '../controls.mjs?v=11'
const {sin,cos,PI}=Math
const field=R.fieldPos
const cursor=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0)
const mouse=new T.Vector2(),pt=new T.Vector3(),box=new T.Box3(),camPt=new T.Vector3()
const look=new T.Vector3()
function stamp(color,thick=.04){
 const points=[]
 for(let j=0;j<=4;j++)for(let k=0;k<=8;k++){
  const a=(j*.5+k/16)*PI
  points.push(new T.Vector3((j%4===0||j%4===3?.75:-.75)+.18*cos(a),0,(j%4<2?.75:-.75)+.18*sin(a)))
  if(j===4)break
 }
 const g=new T.TubeGeometry(new T.CatmullRomCurve3(points,false,'centripetal'),64,thick,5)
 return new T.Mesh(g,new T.MeshBasicMaterial({color,depthTest:false,transparent:true,opacity:.92}))
}
function rake(water){
 const k=clay()
 if(water){
  k.cylinder(0x4eb9d9,.07,0,0,.14,.26)
  k.ring(0x235478,-.08,.02,0,.09,.025)
  k.bar(0x67c4e2,[.12,-.05,0],[.38,.11,0],.042)
  k.bar(0xf6bd42,[.35,.08,0],[.42,.14,0],.074)
 }else{
  k.bar(0x97542a,[-.14,0,0],[.51,0,0],.028)
  k.box(0x8aa6a2,.48,-.083,0,.064,.21,.255,.023,-.24)
  k.cylinder(0xffbf43,.48,0,0,.052,.1)
 }
 return k.mesh()
}
const tileColors={hoe:0xf3c378,seed:0xadce48,sickle:0xffd951,water:0x6bddfd}
const toArea=[.25,5.88]
export function createFarm(s,api){
 const land=farmLand(root)
 const harbor=createHarbor(root)
 const decorate=createScenery(root)
 const weather=createWeather(root,land.shrub)
 let walk=makePath(s)
 const homes={},plots=[],moves=[],highlights=[],targets=[],spots=[],tweens=[]
 const markers=new T.InstancedMesh(new T.CylinderGeometry(.063,.069,.185,7),new T.MeshLambertMaterial({color:0xc28244}),s.plots.length*4)
 markers.name='plot-posts'
 let emptyMask=-1
 let overview=false,placement=null,ghost,hover=null,turn,yaw=.22,angle=.665,zoom=18.8,distance=zoom,orbit=angle
 let destination=null,facing=null,current=null,nearby=null,wave=0,space=0,clock=0
 const pickRing=stamp(0xfffdb6)
 pickRing.visible=false;pickRing.renderOrder=4;root.add(pickRing)
 const pointer=new T.Mesh(new T.RingGeometry(.24,.34,36),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.77,side:T.DoubleSide}))
 pointer.rotation.x=-PI/2;pointer.visible=false;root.add(pointer)
 const tools={water:rake(true),hoe:rake(false)}
 player.position.set(toArea[0],0,toArea[1]);player.scale.setScalar(1.46)
 player.rotation.y=-1.28
 function setup(){
  root.add(markers)
  for(let j=0;j<20;j++){
   const [x,z]=field(j)
   const t=stamp(0xfff99e,.027);t.visible=false;t.renderOrder=3
   setAt(root,t,x,z,.245)
   highlights.push(t)
  }
  for(let i=0;i<R.lots.length;i++){
   const [x,z]=R.lots[i]
   const a=stamp(0xfff4a1,.024)
   a.visible=false;a.renderOrder=2;setAt(root,a,x,z,.05,0,2.68);spots.push(a)
  }
 }
 function updateBuild(){
  for(const id of Object.keys(R.buildings)){
   const b=s.build[id]
   if(!b){homes[id]?.removeFromParent();delete homes[id];continue}
   const [x,z]=R.lots[b.lot]
   if(homes[id]&&homes[id].userData.hash===JSON.stringify(b))continue
   homes[id]?.removeFromParent()
   const obj=buildingModel(id,b.level)
   shade(obj,0,0,6.1,5.65)
   setAt(root,obj,x,z,0,b.rot*PI/2)
   obj.userData.hash=JSON.stringify(b)
   homes[id]=obj
  }
  walk=makePath(s)
  const p=pos()
  if(!walk.clear(...p)){const [x,z]=walk.nearest(p);player.position.set(x,0,z);look.set(x,.7,z)}
  targets.length=0
  for(const [id,b] of Object.entries(s.build)){
   const [x,z]=R.lots[b.lot]
   targets.push({id,pos:[x,z],dest:[x+sin(b.rot*PI/2)*2.96,z+cos(b.rot*PI/2)*2.96],w:2.37,d:2.13,h:3.85,model:homes[id]})
  }
  targets.push({id:'portal',pos:R.portal,dest:[R.portal[0],R.portal[1]+1.64],w:2.08,d:.62,h:4.62,model:land.arch},
   {id:'air',pos:R.airfield,dest:[R.airfield[0]+1.62,R.airfield[1]],w:1.22,d:1.04,h:4.26,model:harbor.air},
   {id:'coop',pos:R.henhouse,dest:[R.henhouse[0]+1.93,R.henhouse[1]],w:1.44,d:1.01,h:1.68,model:harbor.coop},
   {id:'cart',pos:R.wagon,dest:[R.wagon[0]-.2,R.wagon[1]+1.34],w:1.09,d:.73,h:1.92,model:land.cart},
   {id:'well',pos:R.well,dest:[R.well[0]+1.1,R.well[1]],w:.74,d:.66,h:1.74,model:land.spring},
   {id:'wild',pos:R.wild,dest:[R.wild[0]+.55,R.wild[1]+.55],w:.92,d:.7,h:2,model:land.trail})
  R.trees.forEach(([x,z],i)=>targets.push({id:'tree',i,pos:[x,z],dest:[x+(x>=0?-1:1)*1.1,z],w:1.12,d:1,h:3.12,model:land.shrub[i]}))
 }
 function updateFields(now=Date.now()){
  let mask=0
  for(let i=0;i<s.plots.length;i++){
   const p=s.plots[i],st=R.stage(p,now),hash=p?[st,p.crop,p.wet].join():''
   if(!p)mask|=1<<i
   if(plots[i]?.userData.hash===hash)continue
   if(plots[i])plots[i].removeFromParent()
   if(!p){plots[i]=null;continue}
   const obj=plotModel(st,p.crop,!!p.wet)
   setAt(root,obj,...field(i));obj.userData.hash=hash
   if(plots[i])grow(obj,.34)
   plots[i]=obj
  }
  // Rebuild the batch only on land expansion or switching to a visitor's farm.
  if(mask===emptyMask)return
  emptyMask=mask
  const pose=new T.Matrix4()
  let n=0
  for(let i=0;i<s.plots.length;i++)if(mask&(1<<i)){
   const [x,z]=field(i)
   for(const sign of [-1,1])for(const side of [-1,1])
    markers.setMatrixAt(n++,pose.makeTranslation(x+.79*sign,.078,z+.79*side))
  }
  markers.count=n;markers.visible=n>0
  markers.instanceMatrix.needsUpdate=true
  if(n)markers.computeBoundingSphere()
 }
 function grow(obj,time=.55){tweens.push({obj,start:clock,time})}
 function pos(){return [player.position.x,player.position.z]}
 let recentering=false,postcard=null
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function showcase(x,z,y,reach,pitch=.46){
  if(!reduced.matches&&!overview&&!placement)postcard={x,z,y,reach,pitch,until:clock+2.25}
 }
 function resetCam(instant=false){
  overview=false;postcard=null;angle=.665;zoom=18.8
  recentering=!instant
  if(instant)yaw=.22
 }
 function pan(delta){
  if(!delta||placement)return
  recentering=false;postcard=null;overview=false;yaw+=delta
 }
 function drag(dx,dy){
  if(placement)return
  const delta=dragAngles(dx,dy,innerWidth,innerHeight)
  recentering=false;postcard=null;overview=false;yaw+=delta.yaw
  angle=orbit=within(orbit+delta.pitch,.18,1.31)
 }
 function wheel(delta){postcard=null;overview=false;zoom=within(zoom+delta,4.4,27)}
 function cameraStep(dt,instant=false){
  const placing=!!placement||overview,aspect=camera.aspect,small=aspect<.86
  const pitch=placing?(overview&&!placement ? .96 : 1.1):(postcard?.pitch??angle)
  const portrait=small?Math.min(postcard?2.05:1.55,.98/aspect):1
  const target=placing?Math.max(29.3,36/Math.max(.3,aspect)):(postcard?.reach??zoom)*portrait
  const k=instant?1:1-Math.exp(-dt*6.8)
  orbit+=(pitch-orbit)*k;distance+=(target-distance)*k
  scene.fog.near=Math.max(22,distance+3)
  scene.fog.far=scene.fog.near+44
  let ahead=0
  if(placing)camPt.set(-.9,0,-1.4)
  else if(postcard)camPt.set(postcard.x,postcard.y,postcard.z)
  else{
   const focus=Math.min(3.95,distance*.199)
   const x=player.position.x,z=player.position.z
   // Keep some of the central green in view when the duck reaches the perimeter.
   const mix=within((distance-6)/10,0,1)
   const atX=within(-x*.46-.62,-focus,focus),atZ=within(-z*.66,-focus,focus)
   camPt.set(x+atX*mix,.66,z+atZ*mix)
   ahead=focus*(1-mix)
  }
  // Ease the follow position only. Rotate its offset with the view so a
  // close-up stays centred when the player lets go of the mouse.
  look.lerp(camPt,instant?1:1-Math.exp(-dt*9))
  const a=placing?0:yaw
  camPt.set(look.x-ahead*sin(a),look.y,look.z-ahead*cos(a))
  camera.position.set(camPt.x+distance*cos(orbit)*sin(a),camPt.y+distance*sin(orbit),camPt.z+distance*cos(orbit)*cos(a))
  camera.lookAt(camPt);fov(placing?48:46)
  camera.updateMatrixWorld(true)
  // Preserve visibility when the duck crosses behind a barn or tree.
  const p=pos()
  for(const t of targets){
   if(!t.model||t.h<2.1)continue
   const vx=t.pos[0]-p[0],vz=t.pos[1]-p[1]
   const z=vx*sin(a)+vz*cos(a),x=vx*cos(a)-vz*sin(a)
   const hide=!placing&&z>.35&&z<distance*cos(orbit)+1&&Math.abs(x)<t.w*1.14&&z*Math.tan(orbit)+.8<t.h+t.d*Math.tan(orbit)
   const hidden=!!placement&&placement.id===t.id
   if(t.hidden===hide&&t.model.visible===!hidden)continue
   t.model.visible=!hidden;t.hidden=hide
   t.model.traverse(o=>{
    if(!o.isMesh||o.material===undefined)return
    if(!o.userData.opaque)o.userData.opaque=o.material
    if(hide&&!o.userData.faded){
     const m=o.material.clone();m.opacity=.2;m.transparent=true;m.depthWrite=false;o.userData.faded=m
    }
    o.material=hide?o.userData.faded:o.userData.opaque
   })
  }
 }
 function slotAt(x,z){
  const a=Math.round((x+6)/2),b=Math.round((z+3)/2)
  return a>=0&&a<5&&b>=0&&b<4?a+5*b:-1
 }
 function pick(x,y){
  mouse.set(2*x/innerWidth-1,1-2*y/innerHeight);cursor.setFromCamera(mouse,camera)
  const ray=cursor.ray
  if(!ray.intersectPlane(floor,pt))return null
  const ground=[pt.x,pt.z]
  if(placement){
   const i=R.lots.findIndex(p=>Math.abs(p[0]-ground[0])<2.65&&Math.abs(p[1]-ground[1])<2.69)
   return i<0?null:{id:'lot',i}
  }
  let best=Infinity,hit
  for(const t of targets){
   if(t.hidden)continue
   const [x,z]=t.pos
   box.min.set(x-t.w,0,z-t.d);box.max.set(x+t.w,t.h,z+t.d)
   if(ray.intersectBox(box,pt)&&pt.distanceTo(ray.origin)<best){
    best=pt.distanceTo(ray.origin);hit=t
   }
  }
  if(hit)return hit
  const i=slotAt(...ground)
  if(i>=0)return {id:'plot',i,pos:field(i)}
  if(ground[1]>13.6&&Math.abs(ground[0]-1.6)<1.65)return {id:'town',pos:[1.55,13.9]}
  return {id:'walk',pos:[within(ground[0],bounds[0],bounds[1]),within(ground[1],bounds[2],bounds[3])]}
 }
 function hoverAt(x,y){
  hover=pick(x,y)
  canvas.style.cursor=hover&&hover.id!=='walk'?'pointer':'grab'
  if(hover?.id==='plot'){
   const [x,z]=hover.pos;pickRing.position.set(x,.27,z);pickRing.visible=true
  }else pickRing.visible=false
  return hover
 }
 function stop(){
  postcard=null
  moves.length=0;current=null;destination=null;pointer.visible=false;pickRing.visible=false
  for(const m of highlights)m.visible=false
 }
 function enqueue(t,append=false){
  if(!t)return
  if(t.id==='lot'){preview(t.i);return}
  if(!append)stop()
  if(t.id==='plot'){
   if(moves.some(p=>p.id==='plot'&&p.i===t.i)||current?.id==='plot'&&current.i===t.i)return
   const verb=R.fieldVerb(s,t.i,Date.now())
   if(!api.net?.guest&&verb==='hoe'&&Object.keys(R.landPrice(t.i)).length&&!t.approved){
    if(!append)api.open('expand',t.i)
    return
   }
   t={...t,verb,seed:s.selected};highlights[t.i].visible=true
  }
  moves.push(t)
  if(!current)next()
 }
 function next(){
  current=moves.shift()
  if(!current){pointer.visible=false;destination=null;return}
  const p=pos();let goal=current.dest||current.pos
  if(current.id==='plot'){
   const d=dist(p,goal),k=Math.min(.92/Math.max(.001,d),1)
   goal=[goal[0]+(p[0]-goal[0])*k,goal[1]+(p[1]-goal[1])*k]
  }
  if(current.id==='tree'){
   const d=dist(p,current.pos),k=1.08/Math.max(.001,d)
   goal=[current.pos[0]+(p[0]-current.pos[0])*k,current.pos[1]+(p[1]-current.pos[1])*k]
  }
  destination=walk.route(p,goal)
  if(destination.length)pointer.position.set(destination.at(-1)[0],.064,destination.at(-1)[1])
  pointer.visible=current.id!=='plot'
 }
 function arrive(){
  const a=current
  if(!a)return
  const [x,z]=a.pos
  turn=facingAngle({x:x-player.position.x,z:z-player.position.z})
  if(api.net?.guest){
   if(a.id==='plot')highlights[a.i].visible=false
   api.net.visit(a)
  }else if(a.id==='plot'){
   highlights[a.i].visible=false
   const res=R.farm(s,a.i,Date.now(),a.seed,a.verb)
   if(res.ok){
    burst(x,.43,z,tileColors[a.verb],a.verb==='sickle'?22:12)
    gesture(a.verb,tools[a.verb])
    api.sound(a.verb)
    updateFields()
    if(a.verb==='hoe'&&plots[a.i])grow(plots[a.i])
    space=.29
   }
   api.commit(res,[x,1.1,z],true)
   if(res.ok&&a.verb==='sickle')api.fair?.run?.count('sickle')
  }else if(a.id==='tree'){
   const res=R.chop(s,a.i)
   if(res.ok){wave=clock;land.shrub[a.i].userData.bump=clock;burst(x,1.45,z,[0x79ca51,0xffc146,0x9b643e],17);gesture('tree');api.sound('hoe')}
   api.commit(res,[x,1.8,z])
  }else if(a.id==='well'){
   if(s.build.house)waterAll()
   else api.open('build','house')
  }else if(a.id==='wild'||a.id==='town')api.travel(a.id)
  else if(a.id!=='walk')api.open(a.id)
  current=null;next()
 }
 function waterAll(){
  const res=R.sprinkle(s)
  if(res.ok){
   for(const i of res.watered)burst(field(i)[0],.66,field(i)[1],0x58dbff,13)
   updateFields();api.sound('water')
  }
  return api.commit(res,null,true)
 }
 function plan(id){
  if(api.fair?.busy())return
  overview=false
  stop()
  const move=!!s.build[id]
  const i=move?s.build[id].lot:R.freeLot(s,id==='house'?2:0)?id==='house'?2:0:R.lots.findIndex((_,i)=>R.freeLot(s,i))
  ghost=buildingModel(id,R.level(s,id)||1)
  root.add(ghost)
  placement={id,i,rot:s.build[id]?.rot||0,move}
  preview(i)
  cameraStep(.01,true)
 }
 function preview(i=placement.i){
  if(!placement||!R.freeLot(s,i,placement.id))return api.toast('这里已经有建筑了')
  placement.i=i
  const [x,z]=R.lots[i]
  ghost.position.set(x,.03,z);ghost.rotation.y=placement.rot*PI/2
  spots.forEach((m,j)=>{
   m.visible=R.freeLot(s,j,placement.id)
   m.material.color.set(j===i?0x46ecac:0xffffeb)
  })
  api.redraw()
 }
 function endPlan(ok){
  if(!placement)return
  const {i,id,rot,move}=placement
  if(ok){
   const res=R.place(s,id,i,rot,move)
   if(!res.ok){api.commit(res);return}
   api.commit(res);api.sound('build')
  }
  ghost?.removeFromParent();placement=null;ghost=null
  for(const o of spots)o.visible=false
  const placed=s.build[id]
  api.syncFarm()
  if(s.build[id]!==placed)return
  updateBuild()
  if(ok){
   const [x,z]=R.lots[i]
   grow(homes[id])
   for(const j of [-1,1])burst(x+1.6*j,.65,z+1.8,[0xffb136,0xffefcf,0xb6e754],25)
   const t=targets.find(t=>t.id===id)
   enqueue({id:'walk',pos:t.dest})
  }
  api.redraw()
 }
 function go(id,approved=false){
  const t=Date.now()
  if(typeof id==='number')return enqueue({id:'plot',i:id,pos:field(id),approved})
  if(id==='ripe'||id==='soil'){
   const i=s.plots.findIndex((p,i)=>id==='ripe'?R.fullyGrown(p,t):!p&&!Object.keys(R.landPrice(i)).length)
   if(i>=0)return go(i)
   const alt=s.plots.findIndex(p=>id==='ripe'?!p?.crop&&p:!p)
   if(alt>=0)return go(alt)
   api.toast('稍等作物成熟');return
  }
  if(id==='wood'){
   const free=targets.filter(t=>t.id==='tree'&&s.logs[t.i]<=Date.now())
   if(!free.length)return api.toast('稍等树枝再生')
   return enqueue(free.sort((a,b)=>dist(a.pos,pos())-dist(b.pos,pos()))[0])
  }
  const a=targets.find(a=>a.id===id)
  if(a)return enqueue(a)
  if(R.buildings[id])api.open('build',id)
 }
 function closest(){
  const [x,z]=pos()
  let best=1.88,t=null
  for(const a of targets){
   const d=dist(a.dest,[x,z])+.34
   if(d<best){best=d;t=a}
  }
  for(let i=0;i<20;i++){
   const [a,b]=field(i),dx=a-x,dz=b-z
   const d=Math.hypot(dx,dz)
   if(d>2.05)continue
   const f=dx*cos(player.rotation.y)-dz*sin(player.rotation.y)
   const w=d-.34*f+(R.waterWait(s.plots[i],Date.now())?.8:0)
   if(w<best){best=w;t={id:'plot',pos:[a,b],i}}
  }
  if(z>12.55&&Math.abs(x-1.55)<1.95)t={id:'town',pos:[1.55,13.9]}
  return t
 }
 let last=0,comingHome=0
 function step(dt,time,input,blocked){
  clock=time
  if(recentering){
   const delta=angleDelta(yaw,.22)
   if(Math.abs(delta)<.0005){yaw=.22;recentering=false}
   else yaw+=delta*(1-Math.exp(-dt*11))
  }
  const now=Date.now()
  if(time-last>.22){updateFields(now);last=time}
  const mode=R.daylight(s.sky)
  farmLight(mode,s.weather)
  for(const home of Object.values(homes))if(home.userData.lit!==mode){
   lightWindows(home,mode)
   home.userData.lit=mode
  }
  if(postcard&&(time>postcard.until||input.x||input.z||blocked||current))postcard=null
  land.animate(time,mode,s.weather)
  weather(s.weather,time,s.quality)
  harbor.animate(s,time,now)
  decorate(s,time,mode)
  const rotor=homes.mill?.getObjectByName('Rotor')
  if(rotor)rotor.rotation.z=time*(s.queue.length?1.9:.72)
  for(const tree of land.shrub){
   const t=time-(tree.userData.bump??-2)
   if(t<1.2)tree.rotation.z=.14*sin(t*25)*Math.exp(-4*t)
  }
  for(let i=tweens.length-1;i>=0;i--){
   const {obj,start,time:len}=tweens[i]
   const k=within((time-start)/len,0,1)
   obj.scale.y=.63+.37*(1+2.65*(k-1)**3+1.65*(k-1)**2)
   if(k===1)tweens.splice(i,1)
  }
  let speed=0
  facing=turn
  space=Math.max(0,space-dt)
  const p=player.position
  if(!blocked&&!placement){
   if(input.x||input.z){
    if(current)stop()
    const dir=cameraMovement(input,overview?0:yaw),dx=dir.x,dz=dir.z
    speed=input.fast?6.9:4.28
    const n=Math.max(1,Math.ceil(speed*dt/.16))
    for(let j=0;j<n;j++){
     const x=p.x+dx*speed*dt/n,z=p.z+dz*speed*dt/n
     if(walk.clear(x,p.z))p.x=x
     if(walk.clear(p.x,z))p.z=z
    }
    turn=facing=facingAngle(dir)
   }else if(current&&space<=0){
    if(!destination?.length)arrive()
    else{
     const [x,z]=destination[0],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
     speed=d>.08?5.3:0
     const k=Math.min(1,5.3*dt/Math.max(d,.001))
     p.x+=dx*k;p.z+=dz*k
     if(speed)turn=facing=facingAngle({x:dx,z:dz})
     if(k===1){destination.shift();if(!destination.length)arrive()}
    }
   }
   nearby=closest()
   if(dist(pos(),[...R.portal])<1.05&&!blocked&&time>comingHome&&!current&&!api.photo?.active&&!api.fair?.active){
    comingHome=time+3;stop();api.open('portal')
   }
  }
  pointer.scale.setScalar(1+.12*sin(time*6))
  cameraStep(dt)
  const idx=slotAt(p.x,p.z),ground=idx>=0&&s.plots[idx] ? .235 : 0
  return {speed,dir:facing,ground}
 }
 function back(){
  stop();resetPose();player.position.set(R.portal[0],0,R.portal[1]+3.9);player.rotation.y=-1.72
  player.scale.setScalar(1.46);turn=null;comingHome=clock+2;resetCam(true);cameraStep(0,true)
 }
 setup();updateFields();updateBuild();cameraStep(.01,true)
 return {step,go,waterAll,hoverAt,pick,enqueue,stop,drag,wheel,plan,endPlan,preview,near:()=>nearby,
  interact:()=>{if(!current&&nearby)enqueue(nearby)},refresh:()=>{updateBuild();updateFields()},back,
  watchFlight:()=>showcase(...R.airfield,2.78,9.6),
  showLandmark(i){
   // The orchard sits behind a building lot. Look down past its roof.
   showcase(...[[0,0,0,18],[.6,4.78,.94,12],[1.55,13.77,1.28,10],[9.12,-6.12,1.38,9.6,.95],[3.15,-8.15,2,11]][i])
  },
  rotate:()=>{if(placement){placement.rot=(placement.rot+1)%4;preview()}},
  get planning(){return placement},get busy(){return !!current},get hover(){return hover},get showcasing(){return !!postcard},
  get targets(){return targets},get heading(){return yaw},get moving(){return moves.length+Number(!!current)},
  resetCam,overview(){postcard=null;overview=!overview;recentering=false;if(overview)yaw=0;cameraStep(.01,true)},hideHover(){hover=null;pickRing.visible=false},
  angle:pan,
  setZoom(n){zoom=n},
  focus(i){preview(i)},
  rebuild(id){updateBuild();grow(homes[id])}
 }
}
