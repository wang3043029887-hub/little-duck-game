import * as T from 'three'
import {cake,bouquet,tea,mat} from './town-crafts.js'
import {prepareRoom} from './town-models.js'
import {keepsake,sockets,sideboard,selection} from './home-models.js'
import {shelfIds,steps} from './home-shelf.mjs'

const sculptures=new Map()
const turn=Math.PI*2/steps
const angle=delta=>Math.atan2(Math.sin(delta),Math.cos(delta))
function make(id,state){
  if(id==='cake')return state.cake?cake(state.cake).group:tea()
  if(id==='flowers')return state.flowers?bouquet(state.flowers):bouquet({stems:[0],ribbon:0},false)
  if(!sculptures.has(id)){
    const model=keepsake(id)
    model.userData.sharedTownModel=true
    sculptures.set(id,model)
  }
  return sculptures.get(id).clone()
}

// Measure the actual solid geometry. Ground shadows must never shrink a model.
// Use radial clearance so rotating an asymmetric bouquet cannot hit its neighbour.
function bounds(node){
  const box=new T.Box3(),v=new T.Vector3()
  let radius=0
  node.updateWorldMatrix(true,true)
  node.traverse(m=>{
    if(!m.isMesh||m.material.transparent)return
    const attr=m.geometry.attributes.position
    for(let i=0;i<attr.count;i++){
      v.fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld)
      box.expandByPoint(v)
      radius=Math.max(radius,v.x*v.x+v.z*v.z)
    }
  })
  return {box,radius:Math.sqrt(radius),height:box.max.y-box.min.y}
}

// Use one small buffer of the existing renderer, once per edit session. The
// previews include the player's actual frosting, ribbon, pose and flower mix.
function previews(renderer,models,ui){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,40)
  const light=new T.DirectionalLight(0xfff4df,2.32)
  light.position.set(-4,6,4)
  camera.position.z=9
  scene.add(light,new T.HemisphereLight(0xfff9e7,0xffceaa,1.93))
  const n=144,pixels=new Uint8Array(n*n*4)
  const target=new T.WebGLRenderTarget(n,n,{samples:0})
  target.texture.colorSpace=T.SRGBColorSpace
  const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),color=renderer.getClearColor(new T.Color())
  try{
    renderer.setClearColor(0,0)
    const pose=new T.Group()
    scene.add(pose)
    for(const [id,{art,holder}] of models){
      const tile=ui.querySelector('[data-action="pick-'+id+'"] canvas')
      pose.position.set(0,0,0)
      pose.rotation.set(id==='cake'?.35:.13,-.14,0)
      pose.add(art)
      try{
        const {box}=bounds(pose)
        pose.position.sub(box.getCenter(new T.Vector3()))
        const size=box.getSize(new T.Vector3())
        const r=Math.max(size.x,size.y)*.53
        camera.top=camera.right=r
        camera.bottom=camera.left=-r
        camera.updateProjectionMatrix()
        renderer.setRenderTarget(target)
        renderer.clear()
        renderer.render(scene,camera)
        renderer.setRenderTarget(prev)
        renderer.readRenderTargetPixels(target,0,0,n,n,pixels)
        tile.width=tile.height=n
        const ctx=tile.getContext('2d'),image=ctx.createImageData(n,n)
        for(let y=0;y<n;y++)image.data.set(pixels.subarray(y*n*4,(y+1)*n*4),(n-1-y)*n*4)
        ctx.putImageData(image,0,0)
      }finally{holder.add(art)}
    }
  }finally{
    renderer.setRenderTarget(prev)
    renderer.setClearColor(color,alpha)
    target.dispose()
  }
}

export function createDisplay(board,camera,renderer,canvas,{state,owned,layout,editing},reduced){
  const models=new Map(),rack=sideboard(),cloth=mat(state.mat)
  const marker=selection(),drop=selection()
  const props=new T.Group()
  props.add(rack,marker,drop)
  board.add(props,cloth)
  cloth.position.set(0,.021,.79)
  cloth.scale.set(3.17,1,1.08)
  drop.scale.setScalar(.71)
  let selected=null,focus=false,hover=null,time=0,twist=0
  const base={lily:.135,tide:0,aries:-.135,cake:0,flowers:0}
  for(const id of shelfIds){
    const unlocked=id==='flowers'||id==='cake'||owned.includes(id)
    if(!editing&&!unlocked)continue
    const art=make(id,state),holder=new T.Group()
    holder.add(art)
    board.add(holder)
    const model={holder,art,unlocked}
    models.set(id,model)
    fit(model)
    holder.rotation.y=base[id]+layout[id].turn*turn
  }
  function fit(model){
    const {height,radius}=bounds(model.art)
    model.scale=Math.min(1.55/height,.868/radius)
  }
  function render(dt){
    time+=dt
    const ease=reduced.matches||!dt?1:1-Math.exp(-dt*16)
    const pulse=reduced.matches?1:1+.027*Math.sin(time*4)
    const pick=layout[selected]
    props.visible=!focus
    marker.visible=!!pick&&!pick.hidden
    if(marker.visible){
      marker.position.set(...sockets[pick.slot])
      marker.position.y+=.015
      marker.scale.setScalar(pulse)
    }
    drop.visible=hover!==null&&hover!==pick?.slot
    if(drop.visible){
      drop.position.set(...sockets[hover])
      drop.position.y+=.045
    }
    for(const [id,{holder,unlocked,scale}] of models){
      const p=layout[id]
      holder.visible=unlocked&&!p.hidden&&(!focus||id===selected)
      if(!holder.visible)continue
      if(focus)holder.position.set(0,.05,.79)
      else holder.position.set(...sockets[p.slot])
      const dest=base[id]+p.turn*turn+(id===selected?twist:0)
      const diff=angle(dest-holder.rotation.y)
      holder.rotation.y+=diff*ease
      const factor=scale*p.size/100
      holder.scale.setScalar(holder.scale.x+(factor-holder.scale.x)*ease)
    }
  }
  render(0)
  // aim is the height of the orthographic look-at point. Fit the projection
  // between the title and the real tool rows, also after a phone is rotated.
  function frame(width,height,elevation){
    const top=height<500?57:height<640?69:82
    const menu=document.querySelector('#workroom .work-menu')
    const hint=menu?.querySelector('.room-sub')
    const bottom=Math.min(menu?.getBoundingClientRect().top??height*.8,
      hint&&!hint.hidden?hint.getBoundingClientRect().top:height)-(height<500?5:11)
    const span=focus?2.19:4.26
    const scale=Math.min(width/(focus?2.53:7.08),Math.max(84,bottom-top)/span)
    const ground=Math.min(bottom-.41*scale,Math.max(top+(span-.41)*scale,height*(width<height?.64:.72)))
    return {height:height/scale,aim:(ground-height/2)/scale/Math.cos(elevation)}
  }
  const v=new T.Vector3()
  function slotAt(event){
    if(focus)return layout[selected].slot
    const rect=canvas.getBoundingClientRect()
    const x=event.clientX-rect.left,y=event.clientY-rect.top
    if(x<0||x>rect.width||y<0||y>rect.height)return null
    const scale=rect.width/(camera.right-camera.left)
    const index=sockets.findIndex(([sx,sy,sz])=>{
      v.set(sx,sy+.66,sz).project(camera)
      const dx=(x-(v.x+1)*.5*rect.width)/scale,dy=(y-(1-v.y)*.5*rect.height)/scale
      return Math.abs(dx)<1.05&&dy>-.99&&dy<.96
    })
    return index<0?null:index
  }
  return {frame,render,slotAt,
    get focused(){return focus},
    update(next,id,zoom=false){
      layout=next
      selected=id
      focus=zoom&&!next[id].hidden
      hover=null
      twist=0
    },
    drag(slot,yaw=0){hover=slot;twist=yaw},
    async thumbnails(ui){
      await prepareRoom('home')
      if(!props.parent||!ui.querySelector('[data-action="pick-cake"]'))return
      previews(renderer,models,ui)
    }
  }
}
