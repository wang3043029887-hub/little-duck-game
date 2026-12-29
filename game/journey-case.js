import {icon} from './town-icons.js'
import {icon as farm} from './manor/icons.js'
import {pic as fair} from './fair/art.js'
import {pic as combat} from './hammer/art.js'
import {maxFileBytes,previousKey,saveJourney,parseJourney,describeJourney,reviewJourney} from './journey-file.mjs'

const paint=id=>icon(id,true)
const metrics=[
 ['stamps','印章',paint('book')],['pins','星灯',paint('lantern')],['closet','衣橱',paint('spectacles')],
 ['harvest','收获',paint('grain')],['tickets','星票',fair('ticket')],['wins','单人',combat('hammer',28),'单人试炼获胜次数'],
 ['coins','金币',farm('coin',28)],['letters','回信',paint('letter')],['photos','照片',paint('camera')],
 ['pairs','双人',combat('flags',28),'双人通关的关卡数，每个难度分开计数'],
 ['keepsakes','藏品',paint('star'),'获得的三岛纪念品数'],
 ['placed','陈列',paint('home'),'摆出的自制作品和纪念品数']
]
function totals(here,there){
 return '<div class="trip-totals">'+metrics.map(([id,title,image,hint])=>{
  const diff=there?'<i>'+icon('right')+'</i><strong>'+there[id]+'</strong>':''
  return '<div data-total="'+id+'"'+(hint?' title="'+hint+'"':'')+'>'+image+'<span>'+title+'</span><b>'+here[id]+'</b>'+diff+'</div>'
 }).join('')+'</div>'
}
const prefix='<div class="notebook journey"><div class="journey-top">'+
 '<button data-retreat aria-label="返回手帐" title="返回手帐">'+icon('back')+'</button>'+
 '<h1 id="book-title">'+paint('suitcase')+'旅行箱</h1>'+
 '<button data-close aria-label="收起手帐" title="收起手帐 (Esc)">'+icon('close')+'</button></div>'
const tail='<div role="status" class="journey-info" aria-live="polite"></div></div>'
function download(){
 const file=saveJourney(localStorage)
 const saved=parseJourney(file)
 const link=document.createElement('a')
 const name=new Date(saved.savedAt).toISOString().replace(/\D/g,'').slice(0,14)
 const url=URL.createObjectURL(new Blob([file],{type:'application/json'}))
 link.href=url;link.download='小牙存档-'+name+'.json'
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function openCase(panel,back){
 const find=s=>panel.querySelector(s)
 function report(text,problem=false){
  const info=find('.journey-info')
  if(!info)return
  info.classList.toggle('problem',problem)
  info.textContent=text
 }
 function problem(e){report(e instanceof DOMException?'浏览器不允许读取文件或存储进度。':e.message,true)}
 function draw(html,returnTo){
  panel.innerHTML=prefix+html+tail
  panel.scrollTop=0
  find('[data-retreat]').onclick=returnTo
  find('[data-retreat]').focus({preventScroll:true})
 }
 function main(){
  let here,available=false
  try{here=describeJourney(parseJourney(saveJourney(localStorage)))}catch{}
  try{available=!!sessionStorage.getItem(previousKey)}catch{}
  draw('<div class="journey-page"><h2>本机进度</h2>'+
   (here?totals(here):'<p>请检查浏览器是否允许本地存储。</p>')+
   '<p>带走单人进度、双人最佳用时、收藏摆放、草稿和相册。好友与联机身份留在原设备。</p></div>'+
   '<div class="journey-actions"><button data-export title="保存到这台设备">'+icon('download')+'导出</button>'+
   '<button data-import title="选择小牙存档文件">'+icon('upload')+'导入</button>'+
   (available?'<button data-previous title="查看此标签页替换前的进度">'+icon('undo')+'上一次</button>':'')+
   '<input hidden type="file" aria-label="选择小牙存档文件" data-file accept=".json,application/json"></div>',back)
  find('[data-export]').onclick=()=>{
   try{download();report('请在浏览器的下载列表里查看存档文件。')}
   catch(e){problem(e)}
  }
  const input=find('[data-file]')
  find('[data-import]').onclick=()=>{input.value='';input.click()}
  input.onchange=async()=>{
   const file=input.files[0]
   if(!file)return
   if(file.size>maxFileBytes){report('文件太大，请选择旅行箱导出的小牙存档。',true);return}
   try{
    const text=await file.text()
    if(input.isConnected&&panel.open&&input.files[0]===file)preview(text,false)
   }catch(e){if(input.isConnected)problem(e)}
  }
  if(available)find('[data-previous]').onclick=()=>{
   try{preview(sessionStorage.getItem(previousKey),true)}catch(e){problem(e)}
  }
 }
 function preview(text,undo){
  const review=reviewJourney(text,localStorage,sessionStorage)
  const time=new Date(review.savedAt).toLocaleString('zh-CN',{hour12:false})
  draw('<div class="journey-page"><div class="journey-pair"><h2>本机 '+icon('right')+(undo?'上一次':'文件')+'</h2><time>'+time+'</time></div>'+
    totals(review.local,review.incoming)+
    '<p class="journey-alert">确认后替换本机进度、双人纪录、收藏摆放、手作和照片。关闭此标签页前，可从“上一次”恢复。</p></div>'+
    '<div class="journey-actions"><button data-cancel>取消</button>'+
    '<button data-replace>'+icon('tick')+(undo?'恢复上一次':'确认替换')+'</button></div>',main)
  find('[data-cancel]').onclick=main
  const apply=find('[data-replace]')
  apply.onclick=()=>{
   apply.disabled=true
   try{
    review.apply()
    location.replace('index.html?journey='+(undo?'undo':'import'))
   }catch(e){problem(e)}
  }
  find('[data-cancel]').focus({preventScroll:true})
 }
 main()
}
