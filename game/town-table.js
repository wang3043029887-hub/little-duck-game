import * as T from 'three'
import {softShadow} from './town-clay.js'
import {prepareRoom} from './town-models.js'
import {mixing,baking,tea,bouquet,cake,mat} from './town-crafts.js'
import {pipingBag} from './town-icing.js'
import {pipePose,faceOf,wallPoint,wrap} from './cake-design.mjs'
import {createDisplay} from './home-display.js'

function release(node){
  if(node.userData.sharedTownModel)return
  for(const child of node.children)release(child)
  if(node.isMesh){
    node.geometry.dispose()
    if(node.material.transparent)node.material.dispose()
  }
}

// The worktop is a true 3D scene. Keep the same duck, outfit, renderer and sound
// settings as the street. The four backdrops only furnish the space behind it.
export function createTable(renderer,canvas,duck,motion){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,2,-2,.01,40)
  const warm=new T.DirectionalLight(0xffebca,2.08)
  warm.position.set(-4,6,3)
  const rim=new T.DirectionalLight(0xffce86,1.76)
  rim.position.set(3,3,-5)
  const board=new T.Group(),friend=new T.Group()
  const shade=softShadow(1.22,.94,.56)
  const feet=new T.Group()
  for(const side of [-1,1]){
    const contact=softShadow(.51,.354,.76)
    contact.position.set(.052,.004,side*.113)
    feet.add(contact)
  }
  friend.add(shade,feet)
  scene.add(board,friend,warm,rim,new T.HemisphereLight(0xfffaf4,0xffceb0,1.77))
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const backgrounds=new Map(),loader=new T.TextureLoader()
  const ray=new T.Raycaster(),plane=new T.Plane(),hit=new T.Vector3()
  const up=new T.Vector3(0,1,0)
  const cursor=new T.Group()
  const rimMark=new T.Mesh(new T.TorusGeometry(.125,.009,7,36),
    new T.MeshBasicMaterial({color:0xfff9cb,transparent:true,opacity:.94,depthTest:false,depthWrite:false}))
  rimMark.rotation.x=Math.PI/2
  rimMark.renderOrder=40
  cursor.add(rimMark)
  cursor.visible=false
  let overhead=false,bag,shadeIndex=-1,face='top',display
  const localRay=new T.Ray(),inverse=new T.Matrix4()
  let last=null,room='',mode='',active,baseScale=1,elapsed=0,pulse,angle=0,turn=0
  function enter(id){
    room=id
    prepareRoom(id)
    if(!backgrounds.has(id)){
      const texture=loader.load('assets/town/'+id+'-room.png',()=>{
        if(room===id)scene.background=texture
      })
      texture.colorSpace=T.SRGBColorSpace
      backgrounds.set(id,texture)
    }
    const bg=backgrounds.get(id)
    scene.background=bg.image?bg:new T.Color(0xffdca0)
    last={parent:duck.parent,position:duck.position.clone(),rotation:duck.rotation.clone(),scale:duck.scale.clone()}
    friend.add(duck)
    duck.position.set(0,0,0)
    duck.rotation.set(0,-1.196,0)
    duck.scale.setScalar(1)
    motion.enter()
  }
  function clear(){
    cursor.removeFromParent()
    cursor.visible=false
    release(board)
    board.clear()
    pulse=null
    active=null
    display=null
  }
  function leave(){
    clear()
    motion.leave()
    last.parent.add(duck)
    duck.position.copy(last.position)
    duck.rotation.copy(last.rotation)
    duck.scale.copy(last.scale)
    last=null
    room=''
  }
  function add(group,x,y,z,scale=1){
    board.add(group)
    group.position.set(x,y,z)
    group.scale.setScalar(scale)
    return group
  }
  function show(type,data,sameView=false){
    const yaw=sameView?turn:data?.type==='cake'?data.rotation??0:0
    clear()
    mode=type
    elapsed=angle=0
    turn=yaw
    if(!sameView){overhead=false;face='top'}
    baseScale=1
    if(type==='mix'){
      active=mixing(data.flavor)
      active.stir(0)
    }else if(type==='bake'){
      active=baking(data.flavor)
      baseScale=.79
    }else if(type==='cake' || type==='display'){
      active=cake(data)
    }else if(type==='flowers' || type==='tie'){
      active={group:bouquet(data,type==='tie')}
      baseScale=.752
    }else if(type==='letter'){
      active=data?.type==='cake'?cake(data):{group:data?bouquet(data):tea()}
      baseScale=data?.type==='cake'?.812:.748
    }else if(type==='shelf'){
      display=createDisplay(board,camera,renderer,canvas,data,reduced)
    }else if(type==='home'){
      const cloth=add(mat(data.mat),0,.015,0)
      cloth.scale.set(2.92,1,1.04)
      if(data.cake)add(cake(data.cake).group,.2,.044,.094,.816)
      else add(tea(),.195,.039,.079,1.01)
      if(data.flowers)add(bouquet(data.flowers),1.907,.048,-.191,.697)
      else add(bouquet({stems:[0],ribbon:0},false),1.847,.053,-.192,.736)
    }
    if(active){
      add(active.group,0,.025,0,baseScale)
      active.group.rotation.y=turn
      if(mode==='cake')active.group.add(cursor)
    }
    layout()
    return display
  }
  function layout(){
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight)
    const narrow=aspect<1.04
    const isHome=mode==='home'||mode==='shelf',letter=mode==='letter'
    const compact=canvas.clientHeight<590
    const side=mode==='cake'&&face!=='top'
    const sideRail=side&&(aspect>.8||canvas.clientHeight<530)
    const gutter=sideRail?(canvas.clientWidth<=700?68:104)/Math.max(1,canvas.clientWidth):0
    const sideWidth=sideRail?2.96/Math.max(.55,1-gutter):3.28
    const highView=overhead&&mode==='cake'
    const elevation=display?(display.focused?.218:.173):mode==='cake'?(overhead?1.407:side?.136:.635):mode==='mix'?.458:mode==='bake'?.173:isHome?.24:.362
    const frame=display?.frame(canvas.clientWidth,canvas.clientHeight,elevation)
    const height=frame?frame.height:side?Math.max(compact?3.69:3.31,sideWidth/aspect):
      Math.max(compact?(highView?5.72:4.94):highView?4.59:4.43,(isHome?6.36:3.36)/aspect)
    const width=height*aspect
    let aim=frame?frame.aim:height*(narrow?(isHome?.081:.117):mode==='cake'?.116:compact?.11:.164)/Math.cos(elevation)
    if(mode==='cake')aim=overhead?active.top-height*(compact?.104:narrow?.038:.071)/Math.cos(elevation):aim+(active.top-1.45)*.72
    if(side)aim=(active.top+active.bottom)*.5-height*(compact?.092:.052)
    camera.top=height/2
    camera.bottom=-height/2
    camera.left=-width/2
    camera.right=width/2
    camera.position.set(0,aim+Math.sin(elevation)*9,Math.cos(elevation)*9)
    camera.lookAt(0,aim,0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const texture=scene.background
    if(texture?.isTexture && texture.image){
      const ratio=texture.image.width/texture.image.height
      texture.repeat.set(Math.min(1,aspect/ratio),Math.min(1,ratio/aspect))
      texture.offset.set(.5-texture.repeat.x/2,.45*(1-texture.repeat.y))
    }
    friend.visible=isHome || (!letter && width>4.89 && !overhead&&!side)
    friend.scale.setScalar(isHome?1.864:Math.min(1.746,width*.247))
    friend.position.set(isHome?-1.715:Math.max(-2.19,-width*.314),isHome?.025:.008,-.085)
    if(display){
      friend.visible=!display.focused
      friend.scale.setScalar(1.63)
      friend.position.set(-2.11,.047,.79)
    }
    duck.rotation.y=isHome?-1.349:-1.151
    feet.rotation.y=duck.rotation.y
    board.visible=!letter || !narrow
    board.position.set(letter?-width*.258:!friend.visible||isHome?0:Math.min(.29,width*.039),0,0)
    if(sideRail)board.position.x=Math.min(0,width*(.5-gutter)-1.455)
  }
  function render(dt){
    elapsed+=dt
    layout()
    motion.update(dt)
    display?.render(dt)
    if(active){
      if(mode==='mix')active.stir(angle)
      if(mode==='bake')active.rise(Math.min(1,elapsed/1.7))
      const drift=['display','tie','letter'].includes(mode) && !reduced.matches
      active.group.rotation.y=turn+(drift?Math.sin(elapsed*.75)*.16:0)
    }
    if(pulse){
      const t=Math.min(1,(elapsed-pulse.start)/.34)
      pulse.item.position.y=pulse.rest+(1-t)**3*.39
      pulse.item.scale.setScalar(1+Math.sin(t*Math.PI*2)*(1-t)*.18)
      if(t===1)pulse=null
    }
    renderer.render(scene,camera)
  }
  function aimRay(event){
    const rect=canvas.getBoundingClientRect()
    const ndc={x:(event.clientX-rect.left)*2/rect.width-1,y:1-(event.clientY-rect.top)*2/rect.height}
    ray.setFromCamera(ndc,camera)
  }
  function point(event,target='top'){
    const group=active?.group
    if(!group)return null
    group.updateWorldMatrix(true,false)
    aimRay(event)
    if(mode==='cake'&&target!=='top'){
      inverse.copy(group.matrixWorld).invert()
      localRay.copy(ray.ray).applyMatrix4(inverse)
      localRay.origin.y-=active.bottom
      if(target==='auto'){
        const t=(active.top-active.bottom-localRay.origin.y)/localRay.direction.y
        const cap=localRay.at(t,hit)
        if(Math.hypot(cap.x,cap.z)<=1.02)return {x:cap.x,z:cap.z}
      }
      return wallPoint(localRay.origin,localRay.direction,active.layers,target)
    }
    const h=group.localToWorld(hit.set(0,mode==='cake'?active.top:.937,0)).y
    plane.set(up,-h)
    if(!ray.ray.intersectPlane(plane,hit))return null
    const {x,z}=group.worldToLocal(hit)
    return {x,z}
  }
  function settle(){
    if(pulse){
      pulse.item.position.y=pulse.rest
      pulse.item.scale.setScalar(1)
      pulse=null
    }
  }
  function place(p,layer='placed'){
    settle()
    const item=active.place(p,layer)
    if(layer==='placed'&&!reduced.matches)pulse={item,start:elapsed,rest:item.position.y}
  }
  function mark(point,valid=true,index=null,press=false){
    cursor.visible=mode==='cake'&&!!point
    if(!cursor.visible)return
    const pose=pipePose(point,active.layers),side=faceOf(point)!=='top'
    cursor.position.set(pose.x,active.bottom+pose.y,pose.z)
    cursor.rotation.set(pose.tilt,side?pose.yaw:-turn,0,'YXZ')
    cursor.translateY(.016)
    rimMark.scale.setScalar(pose.scale)
    rimMark.material.color.set(valid?0xfff9d7:0xe44536)
    if(index!==null&&shadeIndex!==index){
      if(bag){cursor.remove(bag);release(bag)}
      bag=pipingBag(index)
      cursor.add(bag)
      shadeIndex=index
    }
    if(bag){
      bag.visible=index!==null
      bag.rotation.set(side?-1.15:-.34,0,side?-.52:-.62)
      bag.position.y=press?.075:.165
      bag.scale.setScalar((press?.915:1)*(side?.81:1))
    }
  }
  return {enter,leave,show,point,place,render,mark,
    pick(event,face=null,onlyPipes=false){
      if(mode!=='cake')return null
      aimRay(event)
      return active.hit(ray,face,onlyPipes)
    },
    hide(ref){settle();active.hide(ref)},
    shift(ref,p,lift){settle();active.shift(ref,p,lift)},
    icingView(target,on,yaw){
      face=target
      overhead=face==='top'&&on
      if(Number.isFinite(yaw))turn=wrap(yaw)
      active.group.rotation.y=turn
      mark(null)
      layout()
    },
    get yaw(){return wrap(turn)},
    stir(value){angle=value},
    spin(delta){
      if(mode!=='cake'){turn+=delta;return}
      turn=wrap(turn+delta)
      active.group.rotation.y=turn
      mark(null)
    },
    react(){motion.react(true)}
  }
}
