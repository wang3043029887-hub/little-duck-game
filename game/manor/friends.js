import {measuringScene} from '../device-quality.mjs'
import * as T from 'three'
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js'
import {player,guestGroup,burst,screen,$} from './view.js'
import {btn} from './ui.js'
import {icon as I} from './icons.js'
import {sound,toast,popup} from './feedback.js'
import {angleDelta} from '../movement.mjs'
import * as R from './rules.mjs'
import {within} from './walk.mjs'
const profileKey='heya.profile.1',listKey='heya.friends.1'
const plainId=s=>typeof s==='string'&&/^[a-f0-9]{16}$/.test(s)
const small=(n)=>Number.isFinite(n)?within(n,-32,32):0
const nick=p=>(R.heroes[p?.avatar]?.name||'小鸭')+' '+(p?.id?.slice(-4).toUpperCase()??'')
const title=(c,s,g='cream')=>btn('net:'+c,s,s,'cta '+g)
const ico=(c,k,n,cl='mini cream')=>btn('net:'+c,n,I(k,28),cl)
const humanId=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('')
const loader=new GLTFLoader()
function disposeAvatar(p){
 p.dead=true
 if(!p.obj)return
 p.obj.traverse(m=>{
  m.geometry?.dispose()
  m.material?.map?.dispose()
  m.material?.dispose()
  m.skeleton?.dispose()
 })
 p.obj.removeFromParent();p.tag?.remove()
}
async function createAvatar(p){
 const asset=await loader.loadAsync('assets/duck.glb?v=24.2')
 if(p.dead)return
 const obj=asset.scene
 obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.material.metalness=0}})

 p.obj=obj;p.mixer=new T.AnimationMixer(obj)
 p.walk=p.mixer.clipAction(asset.animations.find(a=>a.name==='Walk'))
 p.walk.play();p.walk.weight=0
 guestGroup.add(obj);obj.scale.setScalar(1.42)
 obj.position.copy(p.target)
 p.tag=document.createElement('div');p.tag.className='guest-name'
 p.tag.textContent=nick({avatar:p.hero,id:p.id})
 $('tags').append(p.tag)
}
async function call(data,keepalive=false){
 const res=await fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:keepalive?undefined:AbortSignal.timeout(5000),keepalive})
 if(!res.headers.get('content-type')?.includes('application/json'))throw new Error('请从「启动小牙」打开联机版')
 const body=await res.json()
 if(!res.ok)throw new Error(body.error||'连接暂时中断')
 return body
}
export function createFriends(api){
 const {s}=api
 let profile=humanId(),friends={},pending=new Set(),incoming=new Set()
 try{
  profile=localStorage.getItem(profileKey)||profile
  if(!plainId(profile))profile=humanId()
  if(!measuringScene)localStorage.setItem(profileKey,profile)
  const f=JSON.parse(localStorage.getItem(listKey)||'{}')
  for(const [id,hero] of Object.entries(f))if(plainId(id)&&Object.hasOwn(R.heroes,hero))friends[id]=hero
 }catch{}
 let room=null,members=[],peers=new Map(),inFlight=false,busy=false,queue=[],after=0,nextSync=0,retries=0,backup=null,loading=false
 let lastFrame=0,buildCode='',lastList='',ready=false,mission='',notice=false,arenaBusy=false
 const guest=()=>!!room&&room.host!==room.id
 const seat=()=>Math.max(0,members.findIndex(m=>m.id===room?.id))
 const send=(kind,data={})=>{if(room&&queue.length<18)queue.push({kind,data})}
 const controls=()=>[...peers.keys()]
 const friendDB=()=>{try{localStorage.setItem(listKey,JSON.stringify(friends))}catch{}}
 const update=()=>{if(api.ui?.opened==='party')api.ui.showSheet()}
 function publish(){
  const world={build:s.build,plots:s.plots,logs:s.logs,clock:Date.now(),air:s.air,coopReady:s.coopReady,sky:R.daylight(s.sky),weather:s.weather,starLight:s.starLight}
  if(api.mode==='arena')world.game=api.arena?.snapshot?.()
  return world
 }
 function loadField(data){
  if(!data?.build||!Array.isArray(data.plots)||data.plots.length!==20)return
  const t=Date.now()
  const moment=Number.isFinite(data.clock)&&Math.abs(data.clock-t)<86400000?data.clock:t
  const snapshot=R.restore(JSON.stringify({v:1,bag:{},build:data.build,plots:data.plots,logs:data.logs,
   coopReady:data.coopReady,air:data.air,sky:data.sky,weather:data.weather,starLight:data.starLight}),moment)
  const delta=t-moment
  if(snapshot.coopReady)snapshot.coopReady+=delta
  if(snapshot.air.ready)snapshot.air.ready+=delta
  s.coopReady=snapshot.coopReady;s.air=snapshot.air;s.sky=snapshot.sky;s.weather=snapshot.weather;s.starLight=snapshot.starLight
  if(Number.isFinite(data.clock))for(const p of snapshot.plots)if(p?.crop){
   p.ready+=delta;p.sown+=delta;if(p.nextWater)p.nextWater+=delta
  }
  s.plots=snapshot.plots;s.logs=snapshot.logs;s.build=snapshot.build
  if(loading)player.position.set([.25,2.35,-1.85,-3.95][seat()],0,5.95)
  const code=JSON.stringify(snapshot.build)
  if(code!==buildCode){
   buildCode=code;api.farm.refresh()
   if(loading){loading=false;api.redraw()}
  }
 }
 async function playVisit(game){
  if(!guest()||!ready||arenaBusy)return
  if(!game){
   if(api.mode==='arena'&&api.arena?.support&&!api.arena.stats.over){api.home();ready=false;mission=''}
   return
  }
  if(!Number.isInteger(game.area)||!R.lands[game.area]||!Number.isInteger(game.wave)||game.wave<1||game.wave>3||!Array.isArray(game.mobs))return
  if(api.mode!=='arena'&&!game.over&&mission!==game.id){
   arenaBusy=true;mission=game.id
   try{await api.play(game.area,null,true)}
   finally{arenaBusy=false}
  }
  if(api.mode==='arena'&&api.arena?.support)api.arena.receive(game)
 }
 function peerInfo(p){
  const state=p.state||{}
  const hero=Object.hasOwn(R.heroes,state.hero)?state.hero:p.avatar
  let a=peers.get(p.id)
  if(a?.hero!==hero){
   if(a)disposeAvatar(a)
   a={id:p.id,target:new T.Vector3(),hero,dead:false}
   peers.set(p.id,a)
   createAvatar(a).catch(()=>{a.failed=true})
  }
  a.ready=state.ready===true
  a.where=state.map==='arena'?'arena':'farm'
  a.match=state.match;a.wave=state.wave
  a.target.set(small(state.x),within(small(state.y),0,2),small(state.z))
  a.yaw=small(state.r);a.walking=!!state.walking
  return a
 }
 function processEvents(entries){
  for(const event of entries){
   const {from,kind,data}=event
   if(from===room.id)continue
   const p=peers.get(from)
   if(!p||!data)continue
   if(kind==='play'&&guest()&&from===room.host&&data.phase==='result'&&data.id===mission&&
       api.mode==='arena'&&api.arena?.support&&!api.arena.stats.over){
    const r=api.arena.stats
    api.arena.receive({id:mission,wave:r.wave,mobs:[],hp:r.hp,max:r.max,over:true,won:data.won===true,crowns:data.crowns})
   }
   if(kind==='friend'&&data.to===room.id){
    if(pending.has(from)){
     friends[from]=p.hero;pending.delete(from);incoming.delete(from);friendDB()
     toast('已经是好友了');sound('up')
    }else if(!friends[from]){
     incoming.add(from);notice=true
     toast('收到好友邀请')
    }else if(!data.accept)send('friend',{to:from,accept:true})
    api.redraw()
   }
   if(kind==='wave'||kind==='like'||kind==='cheer'){
    const ico=kind==='wave'?'paw':kind==='like'?'heart':'party'
    popup([p.target.x,2.03,p.target.z],I(ico,38))
    burst(p.target.x,1.65,p.target.z,kind==='like'?0xff8ca1:0xffed9e,9,.65)
   }
   if(!guest()&&kind==='water'&&api.mode==='farm'&&Number.isInteger(data.i)&&s.plots[data.i]){
    if(R.fieldVerb(s,data.i,Date.now())==='water'){
     const r=R.farm(s,data.i,Date.now(),s.selected,'water')
     const [x,z]=R.fieldPos(data.i)
     if(r.ok){api.commit(r,null,true);burst(x,.6,z,0x48d9ff,16);popup([x,1,z],I('water',32))}
    }
   }
   if(!guest()&&api.mode==='arena'&&p.ready&&p.where==='arena'){
    if(kind==='shot'||kind==='skill')api.arena.assist?.(p,kind,data)
   }
  }
 }
 async function sync(){
  if(inFlight||!room)return
  inFlight=true
  const cur=room
  try{
   const p=player.position
   const state={map:api.mode,x:p.x,y:p.y,z:p.z,r:player.rotation.y,hero:s.hero,ready}
   if(api.mode==='arena'){state.match=api.arena.stats.key;state.wave=api.arena.stats.wave}
   const data=await call({op:'sync',token:cur.token,code:cur.code,state,after,events:queue.splice(0,10),world:guest()?undefined:publish()})
   if(room!==cur)return
   retries=0;members=data.players
   for(const a of members)if(a.id!==cur.id)peerInfo(a)
   for(const [id,p] of peers)if(!members.some(m=>m.id===id)){disposeAvatar(p);peers.delete(id)}
   processEvents(data.events)
   if(guest()&&data.world){
    loadField(data.world)
    playVisit(data.world.game).catch(e=>console.warn(e))
   }
   after=data.cursor
   const str=members.map(m=>m.id+m.state?.ready+m.state?.hero).join()
   if(lastList!==str){lastList=str;update()}
  }catch(e){
   if(cur===room&&++retries>=3){leave(false);toast(e.message||'房间已关闭')}
  }finally{inFlight=false}
 }
 async function connect(op){
  if(busy||room)return
  const code=$('room-code')?.value.trim()
  if(op==='join'&&!/^\d{6}$/.test(code)){toast('输入 6 位房间码');return}
  busy=true
  try{
   const res=await call({op,avatar:s.hero,profile,code})
   room=res;after=0;nextSync=0;queue=[];members=[];retries=0;ready=false;buildCode='';mission=''
   api.farm.stop()
   if(guest()){backup={plots:s.plots,logs:s.logs,build:s.build,air:s.air,coopReady:s.coopReady,sky:s.sky,weather:s.weather,starLight:s.starLight};loading=true}
   api.redraw();sound('up')
  }catch(e){toast(e.message.includes('fetch')?'连不上庄园，检查是否从启动器打开':e.message)}
  finally{busy=false}
 }
 function leave(tell=true){
  if(!room)return
  const old=room
  room=null;members=[];ready=false;notice=false;lastList=''
  for(const p of peers.values())disposeAvatar(p)
  peers.clear();pending.clear();incoming.clear()
  if(backup){
   if(api.mode==='arena')api.home()
   Object.assign(s,backup);backup=null;api.farm.stop();api.farm.refresh();api.farm.back()
  }
  if(tell)call({op:'leave',code:old.code,token:old.token},true).catch(()=>{})
  api.syncFarm()
  api.redraw()
 }
 addEventListener('pagehide',()=>leave())
 function panel(){
  notice=false
  const head=`<div class="cap">${I('friends',36)}<h2 id="heading">邻里小队</h2></div>${btn('close','关闭',I('close',32),'shut')}`
  const list=Object.entries(friends).map(([id,avatar])=>`<span class="pal">${I(avatar,29)}${nick({id,avatar})}${peers.has(id)?' ●':''}</span>`).join('')
  if(!room)return head+`<div class="paper"><div class="row">${I('friends',49)}${title('create','创建房间','lime')}</div>
    <div class="row"><input id="room-code" aria-label="房间码" placeholder="6 位房间码" maxlength="6" inputmode="numeric" autocomplete="off">${title('join','加入','sky')}</div>
    <div class="row info">2–4 人 · 同一局域网请用「局域网联机」启动</div>${list?'<div class="row">'+list+'</div>':''}</div>`
  const seats=members.map(p=>{
   const me=p.id===room.id,f=friends[p.id],k=p.id===room.host?'房主':p.state?.ready?'就绪':'访客'
   const hero=peers.get(p.id)?.hero||s.hero
   const act=me?'':f?I('heart',25):ico('friend:'+p.id,incoming.has(p.id)?'check':pending.has(p.id)?'heart':'plus',incoming.has(p.id)?'接受好友':'加好友')
   return `<div class="line friend">${I(hero,38)}<b>${nick({...p,avatar:hero})}</b><span class="badge">${k}</span>${act}</div>`
  }).join('')
  return head+`<div class="paper"><div class="row">房间码　<strong class="room-number">${room.code}</strong>${I('friends',26)}${members.length}/4</div>
  ${seats}<div class="row">${ico('wave','paw','打招呼')+ico('like','heart','喜欢')+ico('cheer','party','庆祝')}</div>
  <div class="row info">${guest()?'可帮房主浇水，准备后跟随房主进入秘境':'就绪的朋友会跟你一起进入秘境'}</div>
  <div class="row">${title('leave',guest()?'回自家':'解散')+title(guest()?'ready':'go',guest()?(ready?'取消准备':'准备支援'):'去秘境','lime')}</div></div>`
 }
 function command(op,id){
  if(op==='join'||op==='create')return connect(op)
  if(!room)return
  if(op==='leave'){api.ui.close();return leave()}
  if(op==='ready'){ready=!ready;api.redraw();return}
  if(op==='go'){api.ui.close();api.farm.go('portal');return}
  if(op==='friend'&&peers.has(id)){
   const accept=incoming.has(id)
   if(!accept&&pending.has(id))return toast('已邀请')
   send('friend',{to:id,accept})
   if(accept){friends[id]=peers.get(id).hero;friendDB();incoming.delete(id);toast('已经是好友了')}
   else{pending.add(id);toast('已邀请')}
   return update()
  }
  if(['like','cheer','wave'].includes(op)){
   send(op);api.ui.close()
   const k=op==='like'?'heart':op==='wave'?'paw':'party'
   popup([player.position.x,2,player.position.z],I(k,38))
  }
 }
 function tick(time){
  if(!room)return
  if(performance.now()>nextSync&&!inFlight){nextSync=performance.now()+119;sync()}
  const dt=Math.min(.125,time-lastFrame);lastFrame=time
  for(const a of peers.values()){
   if(!a.obj)continue
   const mesh=a.obj,p=mesh.position
   mesh.visible=a.where===api.mode
   if(!a.tag.isConnected&&!api.ui.opened)$('tags').append(a.tag)
   const d=p.distanceTo(a.target)
   if(d>5)p.copy(a.target)
   else p.lerp(a.target,1-Math.exp(-dt*12.5))
   mesh.rotation.y+=angleDelta(mesh.rotation.y,a.yaw)*(1-Math.exp(-dt*11))
   a.walk.weight+=(Number(d>.08)-a.walk.weight)*Math.min(1,dt*13);a.walk.timeScale=1.44
   a.mixer.update(dt)
   const xy=screen(p.x,p.y+1.8,p.z)
   a.tag.hidden=!mesh.visible||!xy.visible||!!api.ui.opened
   a.tag.style.transform=`translate(${xy.x}px,${xy.y}px) translate(-50%,-100%)`
  }
 }
 function visit(t){
  if(t.id==='walk')return
  if(t.id==='plot'&&R.fieldVerb(s,t.i,Date.now())==='water'){
   send('water',{i:t.i})
   const [x,z]=R.fieldPos(t.i);burst(x,.5,z,0x63dcee,16);sound('water')
  }else if(t.id==='portal')api.open('party')
  else toast('做客中 · 点嫩苗帮忙浇水')
 }
 return {tick,panel,command,send,visit,leave,controls,get notice(){return notice},get guest(){return guest()},get connected(){return !!room},
 get code(){return room?.code},get id(){return room?.id},get seat(){return seat()},get saveData(){return backup?{...s,...backup}:s},
 get host(){return room&&!guest()},get ready(){return ready},set ready(v){ready=v},get peers(){return peers}}
}
