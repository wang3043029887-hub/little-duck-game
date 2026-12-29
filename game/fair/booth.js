import * as T from 'three'
import {clay,softShadow} from '../town-clay.js'
import {pic,disc,btn} from './art.js'
import {cream,gold,wood,red,aqua,colors,toy,star,pinwheel,ticker} from './models.js'
import {clamp,bubbleGame,hoopGame,hoopRadius,pegHeight,airtime,flightPoint} from './arcade.mjs'

const PI=Math.PI
let renderer
function stand(k,throwing){
 const blue=0x397690,pink=0xc24850
 if(throwing){
  // A shallow velvet tray with a raised timber frame and brass inlay.
  k.box(wood,0,-.186,0,6.45,.36,3.99,.1)
  k.box(gold,0,-.108,0,6.49,.083,4,.03)
  k.box(0x4fa699,0,-.033,0,6.26,.064,3.84,.025)
  for(const d of [-1,1]){
   k.box(0xdf8647,d*3.17,.024,0,.126,.18,4,.049)
   k.box(0xf3ac64,0,.024,d*1.935,6.32,.18,.123,.047)
   k.box(0xffd584,0,.11,d*1.94,6.22,.015,.049,.006)
   for(let j=-8;j<=8;j++)k.bead(j%2?cream:gold,j*.356,.025,d*1.727,.045)
  }
  for(let j=-4;j<=4;j++)k.box(0x60b7a3,j*.71,.005,0,.345,.012,3.21,.003)
  k.box(cream,0,.018,0,5.89,.012,.032,.003)
 }else{
  k.box(wood,0,0,-.64,6.84,4.24,.21,.094)
  k.box(blue,0,0,-.5,6.66,4.07,.114,.047)
  for(let j=-5;j<=5;j++){
   k.box(j%2?0x5facc1:0x74bdc9,j*.59,0,-.425,.59,3.84,.046,.019)
   k.box(j%2?pink:cream,j*.59,1.86,-.094,.59,.31,.51,.043)
   k.ball(j%2?red:cream,j*.59,1.74,.096,.295,.187,.122)
   k.bead(0xffde74,j*.59,1.734,.203,.046)
  }
  for(const y of [0,-1.59]){
   k.box(wood,0,y,-.24,6.55,.154,.23,.038)
   k.box(gold,0,y+.054,-.099,6.54,.038,.06,.024)
   for(let i=-9;i<=9;i++)k.bead(0xffea93,i*.339,y-.02,-.121,.03)
  }
  for(const x of [-3.24,3.24])k.box(0xed9b59,x,0,-.18,.18,3.71,.71,.04)
  k.box(0xde704c,0,-1.877,-.209,6.53,.42,.56,.063)
  for(let j=-6;j<=6;j++)star(k.at(j*.468,-1.85,.1,0,0,j*.057),0xffd573,.117)
 }
}
function peg(p){
 const k=clay(),c=colors[p.kind]
 k.cylinder(wood,0,.041,0,.353,.07)
 k.cylinder(c,0,.096,0,.322,.071)
 k.cylinder(cream,0,.136,0,.272,.026)
 k.ring(gold,0,.131,0,.308,.016,PI/2)
 k.cylinder(c,0,.231,0,.079,.193)
 toy(k.at(0,.324,0,0,-.36,0,.313),p.kind)
 return k.mesh()
}
function target(friend){
 const k=clay()
 k.box(0xe6ae68,0,-.45,-.184,.133,.55,.082,.036)
 k.cylinder(friend?0x337c88:0xa8383b,0,0,-.086,.455,.165,PI/2)
 k.cylinder(friend?0x69ccb5:red,0,0,.003,.414,.057,PI/2)
 k.cylinder(cream,0,0,.035,.344,.024,PI/2)
 k.ring(0xffca6e,0,0,.063,.363,.014)
 if(friend)toy(k.at(0,0,.104,0,0,0,.402),0)
 else{
  star(k.at(0,0,.082),0xdc561f,.305)
  star(k.at(0,.01,.128),gold,.253)
  k.bead(0xfff0ac,-.015,.026,.156,.039)
 }
 return k.mesh()
}
function focusMark(throwing){
 const k=clay()
 if(throwing){
  k.ring(cream,0,0,0,hoopRadius,.024,PI/2)
  k.ring(0xffbf31,0,0,0,hoopRadius+.033,.016,PI/2)
 }else k.ring(cream,0,0,0,.186,.022)
 for(const d of [-1,1]){
  const gap=throwing?.076:.087
  k.bar(0x1c544e,[d*.048,0,0],[d*(gap+.138),0,0],.025)
  k.bar(0xfff7ce,[d*.05,.016,.016],[d*(gap+.13),.016,.016],.016)
  if(throwing)k.bar(cream,[0,.019,d*.053],[0,.019,d*.2],.019)
  else k.bar(cream,[0,d*.05,0],[0,d*.23,0],.022)
 }
 return k.mesh()
}
function ring(){
 const k=clay()
 k.ring(0xff8c25,0,0,0,hoopRadius,.058,PI/2)
 for(let i=0;i<10;i++){
  const a=i*PI/5
  k.ball(i%2?cream:0xe53a56,hoopRadius*Math.cos(a),0,hoopRadius*Math.sin(a),.068,.063,.095,0,0,-a)
 }
 return k.mesh()
}
function garland(k){
 // The roof is above the targets in projection, not part of the hit test.
 for(let i=-6;i<=6;i++){
  const x=i*.484,c=i%2?cream:red
  k.box(c,x,1,-2.23,.49,.24,.44,.056,0,.31)
  k.ball(c,x,.925,-2.033,.242,.16,.085)
  k.bead(0xffd856,x,.917,-1.923,.045)
 }
 for(const d of [-1,1]){
  k.cylinder(wood,d*3.036,.434,-1.93,.07,1.244)
  k.cylinder(gold,d*3.036,.55,-1.93,.089,.15)
  ticker(k,d*3.023,.907,-2.06,12)
 }
}
function guide(scene,s){
 const dots=new T.InstancedMesh(new T.SphereGeometry(.029,8,6),new T.MeshBasicMaterial({color:0xfff6c1}),14)
 const k=clay(),pose=new T.Matrix4()
 star(k.at(0,0,0,0,-.862),wood,.154)
 star(k.at(0,.017,.014,0,-.862),0xffde74,.117)
 const mark=k.mesh()
 dots.frustumCulled=false
 scene.add(dots,mark)
 return (v,show)=>{
  dots.visible=show&&!s.flying
  mark.visible=false
  if(!dots.visible)return
  const seconds=airtime(v.z)
  for(let i=0;i<dots.count;i++){
   const [x,y,z]=flightPoint(v.x,v.z,seconds,i/dots.count)
   dots.setMatrixAt(i,pose.makeTranslation(x,y,z))
  }
  dots.instanceMatrix.needsUpdate=true
  let reach=1.14
  for(const p of s.pegs)if(!p.ring){
   const x=s.at(p,s.time+seconds),r=Math.hypot(x-v.x,p.z-v.z)
   if(r<reach){reach=r;mark.visible=true;mark.position.set(x,pegHeight+.122,p.z)}
  }
 }
}
function buildScene(s,throwing,slow){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.5,3.5,2.2,-2.2,.05,55)
 const sun=new T.DirectionalLight(0xfff2d6,2.12)
 sun.position.set(-3,6,5)
 scene.add(sun,new T.HemisphereLight(0xfffcf1,0xffd0b8,2.02))
 const k=clay()
 stand(k,throwing)
 if(throwing)garland(k)
 scene.add(k.mesh())
 const pins=[]
 if(!throwing){
  for(const d of [-1,1]){
   const wheel=pinwheel()
   wheel.position.set(d*3.17,1.792,.371)
   pins.push(wheel);scene.add(wheel)
  }
 }
 if(throwing){camera.position.set(0,8.8,7);camera.lookAt(0,.6,0)}
 else{camera.position.set(0,0,10);camera.lookAt(0,0,0)}
 camera.updateMatrixWorld()
 const reticle=focusMark(throwing)
 scene.add(reticle)
 const objects=throwing?s.pegs:s.boards
 const dolls=objects.map(p=>{
  const model=throwing?peg(p):target(p.friend)
  const shade=softShadow(1.21,.84,.68)
  if(!throwing){shade.rotation.x=0;shade.scale.set(1.08,1.7,1)}
  const prize=throwing?ring():null
  if(prize)scene.add(prize)
  scene.add(model,shade)
  return {p,model,shade,prize}
 })
 const flight=throwing?ring():null
 const preview=throwing?guide(scene,s):null
 if(flight)scene.add(flight)
 const dust=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial(),18)
 dust.frustumCulled=false
 for(let i=0;i<dust.count;i++)dust.setColorAt(i,new T.Color([0xffdd51,0xffffe9,0x72fff7][i%3]))
 scene.add(dust)
 let spark=0,time=0
 const center=new T.Vector3(),pose=new T.Object3D()
 function pop(v){
  center.copy(v)
  spark=.55
 }
 function render(dt,v,aiming=false){
  time+=dt
  if(!slow)for(const pin of pins)pin.rotation.z=time
  for(const {p,model,shade,prize} of dolls){
   if(throwing){
    const x=s.at(p)
    model.position.set(x,.01,p.z)
    if(!slow)model.rotation.z=.025*Math.sin(time*2.83+p.phase)
    shade.position.set(x,.022,p.z)
    prize.visible=p.ring
    if(prize.visible)prize.position.set(x,.141,p.z)
   }else{
    const [x,y]=s.at(p)
    model.position.set(x,y,0);shade.position.set(x+.038,y-.073,-.385)
    model.rotation.z=.13*Math.cos(time*2.3+p.phase)
    model.visible=shade.visible=p.wait<.15
    if(model.visible)model.scale.setScalar(1-p.wait/.15)
   }
  }
  reticle.position.copy(v)
  if(throwing){
   preview(v,aiming)
   flight.visible=!!s.flying
   if(s.flying){
    const [x,y,z,a]=s.position()
    flight.position.set(x,y,z);flight.rotation.set(.32*(1-a),a*5.5,.23*Math.sin(a*PI))
    reticle.visible=false
   }else reticle.visible=true
  }
  spark=Math.max(0,spark-dt)
  dust.visible=spark>0
  if(dust.visible){
   const f=1-spark/.55
   for(let i=0;i<dust.count;i++){
    const a=i*2.395,r=(.24+f*.48)*(i%2?.86:1.2)
    pose.position.set(center.x+Math.cos(a)*r,center.y+Math.sin(a)*r+Math.sin(f*PI)*.38,center.z+.24+Math.cos(a*2)*.22)
    pose.scale.setScalar((1-f)*.064);pose.updateMatrix();dust.setMatrixAt(i,pose.matrix)
   }
   dust.instanceMatrix.needsUpdate=true
  }
  renderer.render(scene,camera)
 }
 function dispose(){
  const done=new Set()
  scene.traverse(obj=>{
   if(!obj.isMesh)return
   if(!done.has(obj.geometry))obj.geometry.dispose()
   done.add(obj.geometry)
   if(obj.isInstancedMesh)obj.dispose()
   if(!obj.material.vertexColors)obj.material.dispose()
  })
  scene.clear();renderer.renderLists.dispose()
 }
 return {camera,pop,render,dispose}
}

export function makeBooth({id,tier,board,stats,tools,sfx,say,end,slow}){
 const throwing=id==='toss'
 const s=throwing?hoopGame(tier,Math.random,slow):bubbleGame(tier,Math.random,slow)
 const v=new T.Vector3(0,throwing?pegHeight:0,throwing?.71:.44)
 renderer??=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label',throwing?'瞄准玩具松手套圈，方向键瞄准，空格投出':'瞄准星星发射，放过小鸭。方向键瞄准，空格发射')
 canvas.setAttribute('role','application')
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair'
 board.replaceChildren(canvas)
 const rig=buildScene(s,throwing,slow),camera=rig.camera
 const plane=throwing?new T.Plane(new T.Vector3(0,1,0),-pegHeight):new T.Plane(new T.Vector3(0,0,1),-.44)
 const ray=new T.Raycaster(),pt=new T.Vector3()
 function resize(){
  const w=board.clientWidth,h=board.clientHeight
  if(!w||!h)return
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(w,h,false)
  const height=Math.max(throwing?4.37:4.58,7.05*h/w),width=height*w/h
  camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2
  camera.updateProjectionMatrix()
  rig.render(0,v)
 }
 const observer=new ResizeObserver(resize)
 observer.observe(board);resize()
 let drag=null,usingKeys=false
 const held=new Set()
 function tally(){
  stats.innerHTML=pic(throwing?'toss':'targets')+'<b>'+s.hits+' / '+s.goal+'</b>'
  tools.firstElementChild.innerHTML='余 '+s.left+(throwing?' 圈':' 发')
  tools.lastElementChild.textContent=s.combo+' 连中'
 }
 function feedback(result){
  if(!result)return
  const hit=result==='hit'||result==='center'
  if(hit){rig.pop(v);sfx('coin')}
  else sfx('off')
  if(!s.ended){
   if(result==='duck')say('放过小鸭，瞄准星星')
   else if(result==='center')say('正中星心！')
   else if(result==='miss')say(throwing?'差一点，看看落点':'再试试')
  }
  tally()
  if(s.ended)end(s.points,s.won)
 }
 function fire(){
  usingKeys=false
  if(throwing){
   if(s.fire(v.x,v.z)){tally();sfx('on')}
  }else feedback(s.fire(v.x,v.y))
 }
 function center(){v.set(0,throwing?pegHeight:0,throwing?.71:.44)}
 function move(x,y){
  if(throwing&&s.flying)return
  v.x=clamp(x,-2.68,2.68)
  if(throwing)v.z=clamp(y,-1.52,1.52)
  else v.y=clamp(y,-1.35,1.35)
 }
 function aim(e){
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
  ray.ray.intersectPlane(plane,pt)
  move(pt.x,throwing?pt.z:pt.y)
  return Math.abs(pt.x)<=3.26&&Math.abs(throwing?pt.z:pt.y)<1.92
 }
 canvas.onpointerdown=e=>{
  if(e.button||!e.isPrimary||s.ended||s.flying)return
  if(!aim(e))return
  board.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);drag=e.pointerId;usingKeys=false
 }
 canvas.onpointermove=e=>{if(e.pointerType==='mouse'||drag===e.pointerId)aim(e)}
 canvas.onpointerup=e=>{
  if(drag!==e.pointerId)return
  drag=null
  if(aim(e))fire()
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
 tools.innerHTML='<b></b>'+disc('center','回正','aim','R')+btn('throw',throwing?'投圈':'发射',pic(throwing?'toss':'targets')+(throwing?'投圈':'发射'),'f-chip','空格')+'<b></b>'
 tools.children[1].onclick=()=>{center();board.focus()}
 tools.children[2].onclick=()=>{fire();board.focus()}
 tally()
 function nudge(dt){
  if(!held.size)return
  const sign=(l,r)=>Number(held.has(r))-Number(held.has(l))
  move(v.x+dt*sign('ArrowLeft','ArrowRight'),(throwing?v.z:v.y)+dt*(throwing?1:-1)*sign('ArrowUp','ArrowDown'))
 }
 return {
  key(code,event){
   if(code==='Space'||code==='Enter')fire()
   else if(code==='KeyR')center()
   else if(code.startsWith('Arrow')){
    usingKeys=true;held.add(code);if(!event.repeat)nudge(.095)
   }else return false
   return true
  },
  up(code){held.delete(code)},
  settle(dt){rig.render(dt,v)},
  tick(dt){
   nudge(dt*1.89)
   const result=s.tick(dt)
   rig.render(dt,v,drag!==null||usingKeys)
   if(result)feedback(result)
  },
  blur(){held.clear();drag=null},
  pause(){held.clear();drag=null},
  destroy(){
   observer.disconnect()
   canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null
   rig.dispose();canvas.remove()
  }
 }
}
