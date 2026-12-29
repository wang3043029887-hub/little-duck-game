import * as T from 'three'
import {clay,softShadow,bloom} from './town-clay.js'
import {bend} from './gate-path.mjs'
import {icon,portrait} from './town-icons.js'
import {flavors,blooms,neighbors,wishes,ribbonColors,memoryLine,favorite} from './town-life.mjs'
import {sound} from './sound.js'
import {restore as manorSave,slot as manorKey} from './manor/rules.mjs'

const {sin}=Math
const spots=[[-2.38,2.17],[2.42,-5.38],[-2.51,-17.72]]
const fur=[0xfff0da,0xc27d45,0xffb044]
const jacket=[0xe95963,0x248074,0x528abf]
const brown=0x512e26,cream=0xfff1ce,rose=0xff837e
const treatIcons=['honey','berry','cocoa']
const stemIcons=['daisy','tulip','violet']
const art=id=>icon(id,true)

function makeFriend(i){
 const root=new T.Group(),body=clay(),head=clay(),arm=clay()
 const bunny=i===0,bear=i===1,main=fur[i],cloth=jacket[i]
 const pad=softShadow(.97,.64,.58)
 root.add(pad)
 body.ball(cloth,0,.344,0,.229,.247,.196)
 body.ball(cream,0,.302,.121,.158,.173,.099)
 body.ring(cloth,0,.229,0,.196,.031,Math.PI/2)
 for(const s of [-1,1]){
  body.ball(main,s*.112,.102,.044,.096,.102,.132)
  body.ball(cream,s*.11,.082,.129,.074,.054,.048)
  if(bunny){
   head.ball(main,s*.136,.259,0,.102,.229,.072,-s*.166)
   head.ball(0xff9f96,s*.146,.291,.053,.057,.151,.029,-s*.166)
  }else if(bear){
   head.ball(main,s*.231,.162,.022,.123,.129,.086)
   head.ball(0x88482b,s*.231,.175,.086,.071,.074,.035)
  }else{
   const ear=head.at(.202*s,.179,.028,0,0,-s*.39)
   ear.add(new T.ConeGeometry(1,1,10),main,0,.04,0,.142,.276,.094)
   ear.add(new T.ConeGeometry(1,1,10),0xff8668,0,.033,.037,.096,.185,.057)
  }
 }
 head.ball(main,0,0,0,.334,.267,.274)
 head.ball(bear?0xffd699:cream,0,-.081,.208,.165,.104,.084)
 for(const s of [-1,1]){
  const eye=head.at(s*.129,.014,.247,s*.36)
  eye.ball(0x301a20,0,0,0,.027,.038,.024)
  eye.bead(0xfffefa,-.005,.014,.022,.008)
  eye.ball(rose,s*.063,-.057,-.018,.047,.024,.016)
  if(i===2)for(let j=0;j<2;j++)eye.bar(brown,[s*.086,-.052-j*.033,-.04],[s*.209,-.043-j*.061,-.06],.006)
  head.bar(brown,[0,-.077,.287],[s*.029,-.094,.287],.007)
  head.bar(brown,[s*.029,-.094,.287],[s*.046,-.081,.283],.007)
  body.ball(cream,s*.069,.478,.178,.091,.07,.047,s*.153)
 }
 head.ball(bunny?0xd6615f:brown,0,-.046,.296,.035,.024,.023)
 head.bar(brown,[0,-.051,.291],[0,-.079,.292],.0085)
 if(bunny){
  const bow=head.at(.186,.201,.133,0,0,-.25)
  for(const s of [-1,1])bow.ball(0xf95264,s*.069,0,0,.077,.067,.046,-s*.34)
  bow.bead(0xffd352,0,0,.039,.044)
 }else if(bear){
  head.ball(0x198175,0,.229,-.005,.247,.087,.207)
  head.ball(0x3baf8e,0,.257,.038,.201,.067,.17)
  head.bead(0xffc452,0,.324,0,.028)
 }else{
  for(let j=-1;j<=1;j++)head.ball(0xd76f31,j*.064,.169,.193-Math.abs(j)*.011,.017,.051,.023,j*.19,-.64)
  body.ball(0xcc4d44,0,.469,.179,.19,.056,.059)
 }
 body.bead(0xffc549,0,.447,.219,.041)
 body.ball(cloth,-.202,.36,.06,.093,.142,.101,.4)
 body.ball(main,-.218,.291,.137,.084,.084,.094)
 arm.ball(cloth,0,-.052,.01,.098,.146,.093)
 arm.ball(main,0,-.172,.023,.084,.087,.082)
 const face=head.mesh(),sleeve=arm.mesh(),torso=body.mesh()
 face.position.y=.707;sleeve.position.set(.192,.421,.035)
 root.add(torso,face,sleeve)
 return {root,face,sleeve,torso,letter:null,token:null}
}

function thankYou(gift){
 const k=clay()
 if(gift.type==='flowers'){
  const stems=gift.stems.slice(0,3)
  stems.forEach((kind,index)=>{
   const angle=(index-(stems.length-1)/2)*.72
   const b=k.at(0,0,0,0,0,angle)
   b.cylinder(0x428339,0,.064,0,.011,.25)
   bloom(b.at(0,.201,0),kind,.064)
  })
  for(const sign of [-1,1])k.ball(ribbonColors[gift.ribbon],sign*.033,0,0,.043,.033,.021,-sign*.41)
 }else{
  k.cylinder(cream,0,-.024,0,.127,.029)
  k.cylinder(flavors[gift.flavor].sponge,0,.033,0,.101,.088)
  k.cylinder(flavors[gift.flavor].cream,0,.082,0,.106,.042)
  k.ball(0xf24b47,0,.132,0,.052,.048,.051)
 }
 return k.mesh()
}

export function createNeighbors(street,workrooms,onTrip){
 const limited=matchMedia('(prefers-reduced-motion: reduce)')
 const friends=neighbors.map((n,i)=>{
  const [x,z]=spots[i],f=makeFriend(i)
  f.root.position.set(bend(z)+x,0,z)
  f.root.name=n.name
  f.goal={id:'neighbor',name:n.name,who:i,x:x-Math.sign(x)*.89,z:z+.23}
  f.root.userData.neighbor=f.goal
  f.root.rotation.y=-Math.sign(x)*.49
  street.add(f.root)
  return f
 })
 let elapsed=0,trips=0,freight,loading
 const arrival=[
  [2,'风铃湾来的玉米汽水冒着泡，像一串小纽扣。'],
  [1,'麦穗街的面包篮到了！我想给胡萝卜抹一点蜂蜜。'],
  [3,'蜜桃谷来的草莓酱，我要留一勺给河边的野餐。']
 ]
 function deliveries(){
  let raw
  try{raw=localStorage.getItem(manorKey)}catch{return}
  trips=raw?manorSave(raw).air.trips:0
  if(freight)return freight.sync(trips)
  if(!trips||loading)return
  loading=import('./town-freight.js').then(({makeFreight})=>{
   freight=makeFreight(street,friends,spots)
   freight.sync(trips)
  }).catch(()=>{loading=null})
 }
 deliveries()
 addEventListener('storage',e=>{if(!e.key||e.key===manorKey)deliveries()})
 addEventListener('pageshow',e=>{if(e.persisted)deliveries()})
 const dialog=document.createElement('dialog')
 dialog.id='neighbor'
 dialog.setAttribute('aria-labelledby','friend-name')
 document.body.append(dialog)
 const letters=i=>workrooms.life.letters.filter(l=>l.to===i)
 const face=new T.Vector3(),base=new T.Vector3()
 function silhouettes(camera){
  const result=[]
  for(const f of friends){
   base.copy(f.root.position).project(camera)
   face.copy(f.root.position);face.y=f.face.position.y;face.project(camera)
   if(face.z>1||face.z< -1||Math.abs(face.x)>1.27)continue
   const head=(base.y-face.y)*-.5*innerHeight
   result.push({x:(face.x+1)*innerWidth*.5,y:(1-face.y)*innerHeight*.5,
    w:head*.53+29,h:head*(f.goal.who===0?.76:.59)+31})
  }
  return result
 }
 function welcome({who:i}){
  const previous=letters(i),last=previous[0]
  const w=wishes[i],n=neighbors[i],life=workrooms.life
  const [first,line]=arrival[i]
  const greeting=(last?memoryLine(last):w.hello)+(trips>=first?'<br>'+line:'')
  const option=(place,id,word,label)=>'<button data-trip="'+place+'" aria-label="'+label+'" title="'+label+'">'+art(id)+word+'</button>'
  const status=previous.length?'<small aria-label="'+previous.length+' 封回信">'+art('letter')+previous.length+'</small>':''
  const post=life.cake||life.flowers?option('post','letter','寄信','去邮局送礼'):''
  dialog.innerHTML='<div class="speech"><header>'+portrait(i)+'<strong id="friend-name">'+n.name+'</strong>'+status+
    '<button class="bye" aria-label="告别" title="告别">'+icon('back')+'</button></header>'+
    '<p>'+greeting+'</p><footer>'+art('heart')+
    option('bakery',treatIcons[w.flavor],'烘焙','去做'+flavors[w.flavor].name+'蛋糕')+
    option('florist',stemIcons[w.stem],'选花','去挑'+blooms[w.stem])+post+'</footer></div>'
  dialog.onclick=e=>{
   const button=e.target.closest('button')
   if(!button&&e.target!==dialog)return
   const place=button?.dataset.trip
   dialog.close()
   if(place){
    const type=place==='bakery'?'cake':place==='florist'?'flowers':life.cake&&favorite(i,life.cake)?'cake':'flowers'
    workrooms.prepareGift(i,type)
    onTrip(place)
   }
  }
  dialog.showModal()
  sound('hello')
 }
 function sorted(point){
  const d=f=>f.root.position.distanceToSquared(point)
  return [...friends].sort((a,b)=>d(a)-d(b))
 }
 function update(dt,point){
  elapsed+=dt
  const time=limited.matches?0:elapsed
  freight?.tick(time)
  for(const [index,f] of friends.entries()){
   const {root,face,sleeve}=f,position=root.position
   const dx=point.x-position.x,dz=point.z-position.z
   const distance=Math.hypot(dx,dz)
   const lean=T.MathUtils.clamp(1-(distance-1.75)/2.75,0,1)
   const target=Math.atan2(dx,dz)
   const rest=-Math.sign(spots[index][0])*.49
   const turn=rest+(T.MathUtils.clamp(target,-1.35,1.35)-rest)*lean
   root.rotation.y+=(turn-root.rotation.y)*(1-Math.exp(-dt*5.2))
   if(distance>17)continue
   const phase=time*2.4+index*1.8
   const breath=.012*sin(phase)
   face.position.y=.707+breath
   face.rotation.z=.082*sin(phase*.66)
   face.rotation.x=-.069+lean*.116
   sleeve.rotation.z=.36+lean*(1.9+.28*sin(phase*3.8))
   const letter=workrooms.life.letters.find(l=>l.to===index)
   if(letter!==f.letter){
    f.letter=letter
    if(f.token){f.token.removeFromParent();f.token.geometry.dispose();f.token=null}
    if(letter){
     f.token=thankYou(letter.gift);root.add(f.token)
     f.token.position.set(-.217,.347,.251)
    }
   }
  }
 }
 return {update,welcome,silhouettes,cast:friends,goals:friends.map(f=>f.goal),closest:p=>sorted(p)[0].goal,
  near(p){return friends.find(f=>p.distanceToSquared(f.root.position)<1.48**2)?.goal},
  get open(){return dialog.open}}
}
