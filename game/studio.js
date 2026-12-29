import {createAlbum} from './wild-album.js'
// The sky is CSS behind a transparent WebGL canvas. Copy both layers in
// the render callback, before WebGL clears its buffer. No desktop or mic.
function makeFrame(source,sky,video){
  const frame=document.createElement('canvas')
  const scale=Math.min(1,1920/Math.max(source.width,source.height))
  frame.width=video ? Math.max(2,2*Math.floor(source.width*scale/2)) : source.width
  frame.height=video ? Math.max(2,2*Math.floor(source.height*scale/2)) : source.height
  const ctx=frame.getContext('2d',{alpha:false})
  const {width,height}=frame
  function draw(skyHeight){
    const fit=Math.max(width/source.width,height/source.height)
    const w=fit*source.width,h=fit*source.height,x=(width-w)/2,y=(height-h)/2
    ctx.fillStyle='#b5e7ff'
    ctx.fillRect(0,0,width,height)
    if(sky.naturalWidth)ctx.drawImage(sky,x,y,w,h*skyHeight)
    ctx.drawImage(source,x,y,w,h)
  }
  return {frame,draw}
}

export function createStudio(canvas,actions){
  const $=id=>document.getElementById(id)
  const panel=$('studio'),review=$('review'),record=$('record'),timer=$('rec-time')
  const photo=review.querySelector('img'),video=review.querySelector('video')
  const sky=new Image()
  sky.src='./assets/sky.png'
  let lastURL,noticeTimer,requestPhoto=false,processing=false,session=null
  let orbitStart=null,angle=0,restoreView=null
  const album=createAlbum({
    pause(){stopOrbit();actions.release()},
    walk(id){
      const blocked=actions.visit(id)
      if(!blocked)toggle()
      return blocked
    }
  })
  function notify(message){
    clearTimeout(noticeTimer)
    $('notice').hidden=false
    $('notice').textContent=message
    noticeTimer=setTimeout(()=>$('notice').hidden=true,3500)
  }
  function stopOrbit(){
    orbitStart=null
    restoreView=null
    $('circle').setAttribute('aria-pressed','false')
    $('circle').querySelector('span').textContent='自动'
  }
  function toggleOrbit(){
    if(orbitStart!==null){stopOrbit();return}
    restoreView=actions.unlock()
    orbitStart=performance.now()
    angle=0
    $('circle').setAttribute('aria-pressed','true')
    $('circle').querySelector('span').textContent='暂停'
  }
  function advance(){
    if(orbitStart===null || review.open)return
    const t=Math.min(1,(performance.now()-orbitStart)/8000)
    const next=2*Math.PI*t*t*(3-2*t)
    actions.rotate(next-angle)
    angle=next
    if(t>=1){restoreView();stopOrbit()}
  }
  function toggle(){
    if(processing || review.open)return
    if(session){stopRecording();return}
    const on=panel.hidden
    panel.hidden=!on
    document.body.classList.toggle('shooting',on)
    stopOrbit()
    $('notice').hidden=true
    if(parent!==window)parent.postMessage({type:'heya-studio',active:on},location.origin)
    actions.enter(on)
  }
  function reviewShot(){
    if(!lastURL || review.open)return
    stopOrbit()
    actions.release()
    review.showModal()
  }
  function present(blob,isVideo,butterfly=-1){
    processing=false
    if(!blob?.size){notify('未能生成画面，请再试一次');return}
    if(lastURL)URL.revokeObjectURL(lastURL)
    lastURL=URL.createObjectURL(blob)
    photo.hidden=isVideo
    video.hidden=!isVideo
    if(isVideo)video.src=lastURL
    else photo.src=lastURL
    const link=$('save-shot')
    const suffix=isVideo?(blob.type.includes('mp4')?'mp4':'webm'):'png'
    link.href=lastURL
    link.download='小牙-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+suffix
    link.setAttribute('aria-label',isVideo?'保存视频':'保存照片')
    link.title=link.getAttribute('aria-label')
    $('album').disabled=false
    album.present(isVideo?-1:butterfly)
    reviewShot()
  }
  function snap(){
    if(processing || session || review.open)return
    requestPhoto=processing=true
  }
  function setRecordUI(on){
    album.recording(on)
    record.classList.toggle('live',on)
    record.querySelector('span').textContent=on?'停止':'录像'
    record.title=on?'停止录像 (V)':'录制游戏画面 (V)'
    timer.hidden=!on
    timer.textContent='00:00'
    $('shoot-hint').hidden=on
    $('shutter').disabled=on
    $('album').disabled=on || !lastURL
    $('leave').title=on?'停止并预览':'退出拍摄 (Esc)'
  }
  function stopRecording(){
    if(!session || processing)return
    processing=true
    record.disabled=true
    if(session.recorder.state!=='inactive')session.recorder.stop()
  }
  function toggleRecording(){
    if(processing || review.open)return
    if(session){stopRecording();return}
    let stream
    try{
      const {frame,draw}=makeFrame(canvas,sky,true)
      stream=frame.captureStream(30)
      const chunks=[]
      const types=['video/mp4;codecs=avc1.42E028','video/mp4','video/webm;codecs=vp8','video/webm','']
      let recorder
      for(const mimeType of types){
        if(mimeType && !MediaRecorder.isTypeSupported(mimeType))continue
        try{
          recorder=new MediaRecorder(stream,mimeType?{mimeType,videoBitsPerSecond:6500000}:{})
          recorder.start(1000)
          break
        }catch{recorder=null}
      }
      if(!recorder)throw Error('No video encoder')
      let failed=false
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      recorder.onerror=()=>{failed=true}
      recorder.onstop=()=>{
        stream.getTracks().forEach(track=>track.stop())
        session=null
        processing=false
        record.disabled=false
        setRecordUI(false)
        if(failed || !chunks.length){notify('录像未完成，请尝试用 Chrome 打开游戏');return}
        present(new Blob(chunks,{type:recorder.mimeType||chunks[0].type}),true)
      }
      session={draw,recorder,start:performance.now(),last:-Infinity}
      setRecordUI(true)
    }catch{
      stream?.getTracks().forEach(track=>track.stop())
      notify('当前浏览器无法录像，请尝试用 Chrome 打开游戏')
    }
  }
  function afterRender(skyHeight){
    if(panel.hidden)return
    const butterfly=actions.focused()
    album.update(butterfly)
    const pose=$('pose')
    pose.hidden=!actions.canFish()
    const label=actions.fishing()?'收竿 F':'钓鱼 F'
    if(pose.textContent!==label)pose.textContent=label
    if(requestPhoto){
      requestPhoto=false
      try{
        const {frame,draw}=makeFrame(canvas,sky,false)
        draw(skyHeight)
        frame.toBlob(blob=>present(blob,false,butterfly),'image/png')
      }catch{processing=false;notify('照片生成失败，请重试')}
    }
    if(!session || processing)return
    const elapsed=performance.now()-session.start
    if(elapsed-session.last < 1000/30-1)return
    session.last=elapsed
    session.draw(skyHeight)
    const seconds=Math.floor(elapsed/1000)
    const display=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
    if(timer.textContent!==display)timer.textContent=display
  }

  $('camera').disabled=false
  $('camera').onclick=toggle
  $('leave').onclick=toggle
  $('circle').onclick=toggleOrbit
  $('face').onclick=()=>{stopOrbit();actions.face()}
  $('shutter').onclick=snap
  $('album').onclick=reviewShot
  $('pose').onclick=actions.fish
  record.onclick=toggleRecording
  $('again').onclick=()=>review.close()
  review.onclose=()=>{video.pause();document.activeElement?.blur()}
  panel.addEventListener('click',e=>{if(e.detail)e.target.closest('button')?.blur()})
  function key(e){
    if(review.open||album.open)return true
    if(e.ctrlKey||e.metaKey||e.altKey)return false
    if(e.code==='KeyC' || (!panel.hidden && e.code==='Escape')){
      if(!e.repeat)toggle()
      return true
    }
    if(panel.hidden)return false
    if(e.code==='KeyB'&&!session&&!processing){if(!e.repeat)album.show();return true}
    if(e.code==='KeyP'||e.code==='KeyV'){
      if(!e.repeat)(e.code==='KeyP'?snap:toggleRecording)()
      return true
    }
    if(e.code==='KeyR'){
      if(!e.repeat){stopOrbit();actions.face()}
      return true
    }
    return false
  }
  return {advance,afterRender,stopOrbit,key,get active(){return !panel.hidden}}
}
