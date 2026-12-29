// Credentials never travel in a game URL, a replay or a save. A new invitation
// opens without an opener, so even two windows on the same PC get separate IDs.
export const roomKey='little-duck-hammer-session-v1'
export const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
export const validCode=code=>typeof code==='string'&&/^\d{6}$/.test(code)
export function forgetRoom(){
 try{sessionStorage.removeItem(roomKey)}catch{}
}
export function rememberRoom({code,id,token,host}){
 try{sessionStorage.setItem(roomKey,JSON.stringify({code,id,token,host,at:Date.now()}))}catch{}
}
export function savedRoom(){
 let doc
 try{doc=JSON.parse(sessionStorage.getItem(roomKey))}catch{}
 if(!doc)return null
 const {code,id,host,token,at}=doc
 if(validCode(code)&&[id,host].every(v=>typeof v==='string'&&/^[0-9a-f]{16}$/.test(v))&&
    typeof token==='string'&&/^[a-zA-Z0-9_-]{20,80}$/.test(token)&&Number.isFinite(at)&&
    Date.now()-at>=0&&Date.now()-at<60000)return {code,id,host,token}
 forgetRoom()
 return null
}

async function request(data,timeout){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout)
 try{
  const response=await fetch('/api/room',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({game:'hammer',...data}),signal:controller.signal,keepalive:data.op==='leave'})
  const result=await response.json()
  if(!response.ok)throw Object.assign(Error(result.error||'房间连接失败'),{status:response.status})
  return result
 }finally{clearTimeout(timer)}
}
export const enterRoom=code=>request({op:code?'join':'create',code:code||undefined,avatar:code?'frost':'dash',profile:newId()},5500)
export const leaveRoom=({code,token})=>request({op:'leave',code,token},2500).catch(()=>{})

// No parallel writes. In particular a slow reply cannot overwrite newer input
// or roll back a completed battle. Input changes can wake a sleeping poll.
export function connect(identity,{packet,accept,failed,playing}){
 const {code,token}=identity
 let closed=false,busy=false,again=false,timer=0,cursor=0,lastSave=0
 let lastOK=performance.now(),misses=0
 function schedule(ms=0){
  if(closed)return
  if(busy){again=true;return}
  clearTimeout(timer)
  timer=setTimeout(sync,ms)
 }
 function stop(){
  closed=true
  clearTimeout(timer)
 }
 async function sync(){
  if(closed||busy)return
  busy=true
  const start=performance.now()
  let retry=0
  try{
   const res=await request({op:'sync',code,token,after:cursor,...packet()},1950)
   if(closed)return
   lastOK=performance.now();misses=0
   cursor=res.cursor
   if(!lastSave||lastOK-lastSave>2400){rememberRoom(identity);lastSave=lastOK}
   accept(res)
  }catch(err){
   if(closed)return
   // If the machine has just woken up, try one fresh request before deciding
   // the room expired. The server may still have a valid room snapshot.
   misses++
   if(err.status&&err.status!==408&&err.status<500||misses>=2&&performance.now()-lastOK>=48000){
    stop()
    failed(err.status===404?'房间已解散或过期':err.status===403?'已离开房间，请重新加入':
     err.status?'连接中断，请重新组队':'断线时间过长，请重新组队')
    return
   }
   retry=440
  }finally{
   busy=false
   // A leave/expiry can clear the consumer during any outstanding request.
   if(!closed)schedule(retry||Math.max(8,(again?30:playing()?65:245)-(performance.now()-start)))
   again=false
  }
 }
 rememberRoom(identity)
 schedule()
 return {stop,wake:()=>schedule(),get lost(){return performance.now()-lastOK>1500}}
}
