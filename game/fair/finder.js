import {visitors,bestShot,keepShot} from './visitors.mjs'
import {pic,btn,disc} from './art.js'
const stars=n=>'<span class="vf-stars" aria-label="'+n+' 星">'+[1,2,3].map(i=>'<i class="'+(n>=i?'lit':'')+'">'+pic('star')+'</i>').join('')+'</span>'
const storage=()=>localStorage
const total=visitors.length
const view=v=>bestShot(storage,v)

function snapshot(lens){
 const canvas=lens.canvas
 const small=document.createElement('canvas'),n=Math.min(canvas.width,canvas.height)
 small.width=small.height=256
 const pen=small.getContext('2d')
 pen.imageSmoothingQuality='high'
 pen.drawImage(canvas,(canvas.width-n)*.5,(canvas.height-n)*.5,n,n,0,0,256,256)
 return small.toDataURL('image/jpeg',.86)
}
export function openFinder({show,watch,exit,sfx,say,modal,direct}){
 let target,lens,mode='book',detail=false,drag=null,photo=null
 function book(){
  lens?.destroy();lens=null;mode='book'
  const list=visitors.map(view),count=list.filter(Boolean).length
  show('visitors','<div class="f-top">'+disc('leave','收起图鉴','back','Esc')+'<strong>街角访客</strong><div class="f-plate">'+pic('visitor')+count+'/'+total+'</div></div>'+
   '<div class="vf-book">'+visitors.map((v,i)=>{
    const entry=list[i]
    return btn('find-'+i,(entry?'查看照片 · ':'找一找 · ')+v.name+' · '+v.place+' · '+(entry?.stars||0)+' 星',
     '<span class="vf-icon">'+(entry?'<img src="'+entry.jpg+'" alt="">':pic(v.id))+'</span>'+
     '<b>'+v.name+'</b>'+stars(entry?.stars||0),'vf-entry',String(i+1))
   }).join('')+'</div>','[data-do="find-'+(target?.index??0)+'"]')
 }
 function openEntry(i){
  const v=visitors[i],entry=view(v)
  if(!entry)return find(i)
  target=v;photo=entry.jpg
  review(entry.stars,'最佳照片',v.place+' · '+v.pose,true)
 }
 function showHelp(){
  detail=!detail
  const info=modal.querySelector('.vf-help')
  info.hidden=!detail
  modal.querySelector('[data-do=rules]').setAttribute('aria-pressed',detail)
 }
 function find(i){
  const v=target=visitors[i]
  mode='find';detail=false;drag=null
  if(!lens)lens=watch()
  lens.position(i);lens.freeze(false)
  show('find','<div class="lot-head">'+disc('book','回到图鉴','album','Esc')+
   '<div class="lot-pos">'+disc('prev','上一个访客','left')+'<strong>'+pic(v.id)+v.name+' <small>'+v.place+'</small></strong>'+disc('after','下一个访客','right')+'</div>'+
   disc('rules','怎么玩','help','?')+'</div>'+
   '<div class="vf-surface" tabindex="-1" aria-label="拖动取景，点小动物对准"></div>'+
   '<div class="vf-ring" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div>'+
   '<section class="vf-help" hidden><b>'+v.name+' · '+v.pose+'</b><p>点小动物或拖动画面，让它落在框中央。调整远近，等它'+v.pose+'时按快门。图鉴保留星级最高的一张。</p>'+
   '<p>方向键移动，＋、－缩放，空格拍照。</p>'+btn('rules','知道了',pic('tick')+'知道了','f-chip')+'</section>'+
   '<div class="vf-tools">'+disc('far','拉远','minus','−')+btn('shoot','抓拍',pic('camera'),'snap-shoot','空格')+
   disc('near','靠近','plus','+')+'</div><div class="vf-meter" role="status"></div>','.vf-surface')
  const surface=modal.querySelector('.vf-surface'),meter=modal.querySelector('.vf-meter'),ring=modal.querySelector('.vf-ring')
  let last=-1
  lens.draw=score=>{
   const n=score.stars
   if(score.note===last||mode!=='find')return
   last=score.note;ring.dataset.stars=n
   const tip=score.note.includes('远')?'拉远':score.note.includes('近')?'拉近':'对准'
   meter.innerHTML=stars(n)+'<b>'+(n===3?v.pose:n===2?'等一等':tip)+'</b>'
  }
  surface.onpointerdown=e=>{
   if(e.button||!e.isPrimary)return
   if(detail){showHelp();return}
   surface.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,dist:0}
  }
  surface.onpointermove=e=>{
   if(!drag||!e.isPrimary)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y,edge=Math.min(innerWidth,innerHeight)
   drag.dist+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY
   lens.move(-dx/edge,-dy/edge)
  }
  surface.onlostpointercapture=()=>drag=null
  surface.onpointerup=e=>{
   if(!drag)return
   if(drag.dist<6){
    const edge=Math.min(innerWidth,innerHeight)
    lens.move((e.clientX-innerWidth/2)/edge,(e.clientY-innerHeight/2)/edge)
   }
   drag=null
  }
  surface.onwheel=e=>{e.preventDefault();lens.zoomBy(Math.exp(-e.deltaY*.001))}
 }
 function shoot(){
  if(detail)return showHelp()
  lens.render(0)
  const {stars:n,note}=lens.current
  if(!n){sfx('off');say(note);return}
  try{photo=snapshot(lens)}catch{return say('画面暂时无法保存，请再试一次')}
  const result=keepShot(storage,target,n,photo)
  sfx(result==='new'||result==='improved'?'buy':'on')
  lens.freeze(true)
  const label={new:'新访客',improved:'新纪录',kept:'已留最佳',failed:'未能存档'}[result]
  review(n,label,result==='failed'?'图鉴未更新，可先保存到电脑或手机':note)
 }
 function review(n,label,note,stored=false){
  mode=stored?'saved':'review'
  show('caught','<div class="f-top">'+disc('book','回到图鉴','album','Esc')+'<strong>'+target.name+' · '+label+'</strong>'+disc('next',stored?'下一张照片':'下一个访客','right')+'</div>'+
   '<div class="vf-printed"><img src="'+photo+'" alt="'+target.name+'的照片">'+stars(n)+'</div>'+
   '<div class="vf-advice">'+note+'</div>'+
   '<div class="f-bottom">'+btn('again','再拍一次',pic('replay')+'重拍','f-chip')+btn('savephoto','下载这张',pic('download')+'保存','f-chip')+
   (stored?btn('book','回到图鉴',pic('album')+'图鉴','f-go'):btn('next','下一只',pic('right')+'下一只','f-go'))+'</div>',
   stored?'[data-do="savephoto"]':'[data-do="again"]')
 }
 function nextPhoto(step){
  for(let i=1;i<total;i++){
   const index=(target.index+step*i+total)%total
   if(view(visitors[index]))return openEntry(index)
  }
  say('还可以收集其他访客的照片')
 }
 function perform(cmd){
  const [act,n]=cmd.split('-')
  if(act==='leave'){lens?.destroy();exit();return}
  if(act==='book')return book()
  if(act==='find')return openEntry(+n)
  if(mode==='saved'&&act==='next')return nextPhoto(1)
  if(act==='after'||act==='next')return find((target.index+1)%total)
  if(act==='prev')return find((target.index-1+total)%total)
  if(mode==='review'||mode==='saved'){
   if(act==='again')return find(target.index)
   if(act==='savephoto'){
    const a=document.createElement('a')
    a.download='麦芽街-'+target.name+'-'+Date.now()+'.jpg';a.href=photo;a.click()
   }
  }else if(mode==='find'){
   if(act==='rules')return showHelp()
   if(act==='shoot')return shoot()
   if(act==='near'||act==='far')lens.zoomBy(act==='near'?1.1:1/1.1)
  }
 }
 function cancel(){
  if(mode==='find'&&detail)return showHelp()
  if(mode==='book')return exit()
  book()
 }
 function key(code,event){
  if(code==='KeyB'){cancel();return true}
  if(mode==='book'&&/^Digit[1-6]$/.test(code)){openEntry(+code.slice(-1)-1);return true}
  if(mode==='saved'&&['ArrowLeft','ArrowRight'].includes(code)){
   if(!event.repeat)nextPhoto(code==='ArrowLeft'?-1:1)
   return true
  }
  if(mode!=='find')return false
  if(code==='Slash'){showHelp();return true}
  if(detail)return false
  if(code==='Space'||code==='Enter'){
   if(event.target.closest?.('button')?.matches(':focus-visible'))return false
   if(!event.repeat)shoot()
   return true
  }
  const movement={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[code]
  if(movement)lens.move(movement[0]*.045,movement[1]*.045)
  else if(code==='Equal'||code==='Minus')perform(code==='Equal'?'near':'far')
  else return false
  return true
 }
 if(direct!=null)find(direct)
 else book()
 return {perform,cancel,key}
}
