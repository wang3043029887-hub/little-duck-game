import * as T from 'three'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'

const collection=[
  ['bakery','麦芽烘焙屋'],['florist','芽芽花房'],['post-office','风铃邮局'],['duck-home','小鸭的家'],
  ['pastry-case','草莓点心柜'],['flower-cart','雏菊花车'],['mailbox','红果邮筒'],['bench','蜂蜜长椅'],['streetlamp','铃兰街灯'],
  ['oven','奶油小烤箱'],['cake-stand','奶油裱花台'],['bowl','麦穗搅拌碗'],['spoon','蜂蜜搅拌勺'],
  ['vase','奶白花瓶'],['teacup','小鸭茶杯']
]
const $=id=>document.getElementById(id)
const view=$('view'),status=$('status'),spin=$('spin')
const loader=new GLTFLoader()
const renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:true})
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,16)
const object=new T.Group()
const key=new T.DirectionalLight(0xfff2dd,2.02)
key.position.set(3,6,4)
const rim=new T.DirectionalLight(0xffedcb,1.54)
rim.position.set(-3,3,-5)
scene.add(object,new T.HemisphereLight(0xfffdf8,0xffddc7,1.94),key,rim)

// A small contact shadow on the display surface, independent of the GLB material.
const sheet=document.createElement('canvas')
sheet.width=sheet.height=128
const ctx=sheet.getContext('2d')
const feather=ctx.createRadialGradient(64,64,0,64,64,64)
feather.addColorStop(0,'#402311e8')
feather.addColorStop(.44,'#5633158a')
feather.addColorStop(.84,'#86652c21')
feather.addColorStop(1,'#86652c00')
ctx.fillStyle=feather
ctx.fillRect(0,0,128,128)
const shadow=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
  map:new T.CanvasTexture(sheet),transparent:true,depthWrite:false,opacity:.56
}))
shadow.rotation.x=-Math.PI/2
object.add(shadow)
let current=-1,request=0,model=null,rotation=0,tilt=0,zoom=1,animation=0
const limit=T.MathUtils.clamp
const tiles=collection.map(([,title],i)=>{
  const tile=document.createElement('button')
  tile.className='item'
  const thumb=document.createElement('b')
  thumb.style.backgroundPosition=(i%3*50)+'% '+(Math.floor(i/3)*25)+'%'
  tile.append(thumb,title)
  tile.onclick=()=>{
    select(i)
    if(matchMedia('(max-width:870px)').matches)window.scrollTo({top:0,behavior:'instant'})
  }
  $('items').append(tile)
  return tile
})
$('counter').textContent=collection.length+' 件'
function draw(){
  if(!model)return
  object.rotation.y=rotation
  camera.position.set(0,4*Math.sin(tilt),4*Math.cos(tilt))
  camera.lookAt(0,0,0)
  camera.zoom=zoom
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
}
function resize(){
  const w=view.clientWidth,h=view.clientHeight
  if(!w || !h)return
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
  renderer.setSize(w,h,false)
  const span=.72*Math.max(1,h/w)
  camera.top=span
  camera.bottom=-span
  camera.left=-span*w/h
  camera.right=-camera.left
  draw()
}
new ResizeObserver(resize).observe(view)
resize()
function autoplay(active){
  cancelAnimationFrame(animation)
  spin.setAttribute('aria-pressed',active)
  spin.title=active?'停止旋转':'自动旋转'
  spin.setAttribute('aria-label',spin.title)
  if(!active)return
  let then=performance.now()
  const tick=t=>{
    rotation+=Math.min(t-then,60)*.00048
    then=t
    draw()
    animation=requestAnimationFrame(tick)
  }
  animation=requestAnimationFrame(tick)
}
function reset(){
  autoplay(false)
  rotation=current===12?-.135:-.29
  tilt=current===11||current===10||current===14?.405:current===12?.081:.194
  zoom=1
  draw()
}
function dispose(node){
  node.traverse(part=>{
    if(!part.isMesh)return
    part.geometry.dispose()
    const map=part.material.map
    map?.dispose()
    map?.image?.close?.()
    part.material.dispose()
  })
}
async function select(i){
  current=(i+collection.length)%collection.length
  const count=++request
  const [id,title]=collection[current]
  const url='assets/town/'+id+'.glb'
  history.replaceState(null,'','#'+id)
  tiles.forEach((tile,j)=>tile.setAttribute('aria-pressed',j===current))
  delete document.documentElement.dataset.loaded
  $('category').textContent=current<4?'沿街房屋':current<9?'街道摆件':current<13?'烘焙用具':'家居摆件'
  $('number').textContent=String(current+1).padStart(2,'0')
  $('title').textContent=title
  $('spec').textContent=''
  $('download').href=url
  $('download').download=id+'.glb'
  status.textContent='模型加载中…'
  status.hidden=false
  autoplay(false)
  if(model){object.remove(model);dispose(model);model=null;renderer.clear()}
  try{
    const res=await fetch(url)
    if(!res.ok)throw Error(res.statusText)
    const bytes=await res.arrayBuffer()
    if(count!==request)return
    const {scene:mesh}=await loader.parseAsync(bytes,'')
    if(count!==request){dispose(mesh);return}
    model=mesh
    const box=new T.Box3().setFromObject(mesh,true)
    const size=box.getSize(new T.Vector3())
    const scale=1/Math.max(size.x,size.y,size.z)
    mesh.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale)
    mesh.scale.setScalar(scale)
    object.add(mesh)
    shadow.position.y=-size.y*scale/2-.001
    shadow.scale.set(Math.max(.315,size.x*scale*1.54),Math.max(.29,size.z*scale*1.47),1)
    let pixels=0,triangles=0
    mesh.traverse(part=>{
      if(!part.isMesh)return
      const g=part.geometry,m=part.material
      triangles+=(g.index?.count??g.attributes.position.count)/3
      if(m.map){
        pixels=Math.max(pixels,m.map.image.width)
        m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
        m.emissiveMap=m.map
        m.emissive.set(0x473830)
      }
    })
    $('spec').textContent=pixels+' px 贴图  ·  '+triangles.toLocaleString('zh-CN')+' 面  ·  '+(bytes.byteLength/1e6).toFixed(2)+' MB'
    reset()
    status.hidden=true
    document.documentElement.dataset.loaded=current
  }catch(e){
    if(count!==request)return
    status.textContent='加载失败，点模型缩略图重试'
    console.warn(title,e)
  }
}
const touches=new Map()
function span(){
  const [a,b]=touches.values()
  return Math.hypot(a.x-b.x,a.y-b.y)
}
function zoomBy(multiplier){
  zoom=limit(zoom*multiplier,.63,3.5)
  draw()
}
view.onpointerdown=e=>{
  if(e.button!==0)return
  autoplay(false)
  view.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,e)
}
view.onpointermove=e=>{
  const prev=touches.get(e.pointerId)
  if(!prev)return
  if(touches.size===2){
    const last=span()
    touches.set(e.pointerId,e)
    if(last>2)zoomBy(span()/last)
    return
  }
  const unit=4/Math.min(view.clientWidth,view.clientHeight)
  rotation+=(e.x-prev.x)*unit
  tilt=limit(tilt+(e.y-prev.y)*unit,-1.42,1.42)
  touches.set(e.pointerId,e)
  draw()
}
view.onlostpointercapture=view.onpointercancel=view.onpointerup=e=>touches.delete(e.pointerId)
view.addEventListener('wheel',e=>{
  e.preventDefault()
  zoomBy(Math.exp(-limit(e.deltaY*(e.deltaMode?16:1),-180,180)*.00155))
},{passive:false})
$('prev').onclick=()=>select(current-1)
$('next').onclick=()=>select(current+1)
$('reset').onclick=reset
spin.onclick=()=>autoplay(spin.getAttribute('aria-pressed')!=='true')
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='ArrowLeft')select(current-1)
  if(e.key==='ArrowRight')select(current+1)
  if(e.code==='KeyR')reset()
  if(e.target===view && ['+','=','-'].includes(e.key))zoomBy(e.key==='-'?.88:1.14)
})
select(Math.max(0,collection.findIndex(([id])=>id===location.hash.slice(1))))
