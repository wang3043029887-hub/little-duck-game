// A scene's dependencies may fail before its own loading UI can run.
// Keep retry accessible without looping or clearing the player's storage.
export async function startScene(load,name,selector){
 try{await load()}
 catch(error){
  console.error(error)
  const graphics=/webgl|graphics context/i.test(error?.message||'')
  const cover=document.querySelector(selector)||document.body.appendChild(document.createElement('div'))
  cover.classList.remove("arrival")
  cover.hidden=false
  cover.style.cssText='display:grid;position:fixed;z-index:99999;inset:0;width:auto;height:auto;transform:none;place-content:center;justify-items:center;gap:14px;background:#fff3d7;color:#53331f;text-align:center;padding:22px;border-radius:0'
  cover.setAttribute('role','alert')
  cover.removeAttribute('aria-label')
  const title=document.createElement('strong'),detail=document.createElement('div'),retry=document.createElement('button')
  title.textContent=name+'还没加载好'
  detail.textContent=location.protocol==='file:'?'请从「启动小牙.cmd」进入游戏':graphics?
    '浏览器未能开启 3D 画面。请开启硬件加速，或换用支持 WebGL 2 的浏览器。':
    '请确认启动小牙的窗口仍在运行，再试一次。'
  retry.type='button'
  retry.textContent='重试'
  retry.style.cssText='display:block;position:static;cursor:pointer;border:2px solid #fff;border-radius:22px;background:#ffcb57;padding:10px 28px;font:inherit;font-weight:bold;color:inherit'
  retry.onclick=()=>location.reload()
  cover.replaceChildren(title,detail,retry)
  retry.focus()
 }
}

// Count actual resource groups, reserving one final step for scene assembly.
// Once the scene can draw it removes its own cover, without a timer.
export function sceneAssets(tasks){
 const bar=document.querySelector('.arrival progress')
 if(!bar)return Promise.all(tasks)
 bar.max=tasks.length+1
 bar.value=0
 return Promise.all(tasks.map(async task=>{
  const result=await task
  bar.value++
  return result
 }))
}
