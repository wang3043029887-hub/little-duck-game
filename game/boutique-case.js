import * as T from 'three'
import {clay} from './town-clay.js'
import {frameModel} from './eyewear.js'
import {article,eyewear} from './wardrobe.mjs'

// Model space is in millimetres. The floor is y=0 and the glass faces +Z.
// HTML controls share this layout and sit on the front plane, z=0.
export const columns=3, pitch=168, shelfHeight=142
export function dimensions(compact=false,remaining=Infinity){
  const tiers=compact?2:3
  const rows=Math.min(tiers-1,Math.ceil(remaining/columns))
  const closetRows=tiers-rows
  const closet=83,closetHeader=closet+closetRows*shelfHeight+25
  const store=closetHeader+27
  const storeHeader=rows?store+rows*shelfHeight+25:closetHeader
  return {rows,closetRows,store,closet,storeHeader,closetHeader,height:storeHeader+70}
}
export function caseLayout(w,h,remaining=Infinity){
  const portrait=w<=h
  const maxWidth=portrait?w*.963:w*.477
  const maxHeight=portrait?h*.493:h*.842
  const compact=Math.min(maxWidth,maxHeight*600/dimensions().height)<(portrait?376:350)
  const dim=dimensions(compact,remaining)
  const scale=Math.min(maxWidth/600,maxHeight/dim.height)
  const x=portrait?w*.5:w*.735
  const bottom=portrait?h*.976:h*.895
  // Mirror camera has a 32-degree vertical field of view. Projecting the
  // brass front and the padded stands separately keeps small taps accurate.
  const project=z=>1/(1-2*Math.tan(16*Math.PI/180)*scale*z/h)
  return {...dim,portrait,compact,scale,x,bottom,width:600*scale,height:dim.height*scale,
    headerDepth:project(30),shelfDepth:project(-45)}
}

const walnut=0x662e1e, oak=0xac572c, edge=0xe18b42, deep=0x451c18
const brass=0xe3993a, gold=0xffca68, pearl=0xffeac1, moss=0x24635e, wine=0x8d2538
const tau=2*Math.PI
const materials=new Map()
function surface(id,width,height,sample,alpha=false){
  if(materials.has(id))return materials.get(id)
  const data=new Uint8Array(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const color=sample(x/width,y/height)
    const i=(y*width+x)*4
    for(let j=0;j<4;j++)data[i+j]=Math.round(Math.min(255,Math.max(0,color[j]??255)))
  }
  const map=new T.DataTexture(data,width,height)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  const mat=new T.MeshBasicMaterial({map,transparent:alpha,depthWrite:!alpha})
  materials.set(id,mat)
  return mat
}
const square=new T.PlaneGeometry()
function panel(parent,mat,x,y,z,w,h,order=0){
  const mesh=new T.Mesh(square,mat)
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,1)
  mesh.renderOrder=order
  parent.add(mesh)
  return mesh
}
function timber(parts){
  const mesh=parts.mesh()
  const {position:p}=mesh.geometry.attributes
  const uv=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const vertical=Math.abs(x)>249&&z>-100
    uv.push((vertical?y:x)/220,(vertical?x:y)/105+z/250)
  }
  mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const {map}=surface('grain',256,128,(u,v)=>{
    const wave=tau*(v*21+.33*Math.sin(tau*u)+.21*Math.cos(tau*(3*u+v)))
    const m=238+7*Math.sin(wave)+5*Math.sin(2*wave)+4*Math.cos(wave*3+u*6*tau)
    return [m,m,m]
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  mesh.material=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.49})
  mesh.name='胡桃木框 · 圆角线脚'
  return mesh
}
function lining(owned){
  return surface(owned?'closet':'showroom',512,128,(u,v)=>{
    const x=u*3,dx=x%1-.5
    const soft=Math.exp(-dx*dx*9-(v-.6)**2*3)
    const fade=Math.min(1,Math.min(u,1-u)*21,Math.min(v,1-v)*6)
    const spot=Math.exp(-dx*dx/(.025+(1-v)*.17)-(1-v)*2.8)
    const seam=Math.max(0,Math.cos(tau*(x*4+v*3)),Math.cos(tau*(x*4-v*3)))**28
    const b=.61+.26*fade+.34*soft-.056*seam+.016*Math.sin(x*772)
    const [r,g,blue]=owned?[157,72,81]:[45,106,112]
    return [r*b+102*spot,g*b+78*spot,blue*b+36*spot]
  })
}
function glass(){
  return surface('crystal',512,128,(u,v)=>{
    const d=u-v*.128
    const edge=Math.min(u,1-u,v*.27,(1-v)*.27)
    const reflection=(d>.033&&d<.087)||(d>.104&&d<.115)||(d>.678&&d<.767)||(d>.784&&d<.802)
    const shine=reflection?9+30*v:0
    const rim=edge<.004?107:edge<.012?25:0
    return [208+45*v,244,255,7+shine+rim+12*v**4]
  },true)
}
function shadow(){
  return surface('shadow',96,96,(u,v)=>[39,8,12,73*Math.max(0,1-4*((u-.5)**2+(v-.5)**2))**1.5],true)
}
function light(){
  return surface('glow',64,32,(u,v)=>[255,217,117,119*Math.max(0,1-4*((u-.5)**2+(v-.5)**2))**2],true)
}
function frame(dim){
  const root=new T.Group(),k=clay(),trim=clay()
  const top=dim.storeHeader+24
  // Stepped plinth, bun feet, drawers and recessed pulls.
  for(const s of [-1,1]){
    for(const z of [-19,-104]){
      k.ball(walnut,s*249,18,z,24,18,22)
      trim.cylinder(brass,s*249,10,z,21,5)
    }
    k.box(walnut,s*132,51,-45,265,53,103,6)
    k.box(oak,s*132,50,8,251,38,12,6)
    k.box(walnut,s*132,50,14,232,26,6,3)
    k.box(oak,s*132,50,17,226,22,5,2)
    trim.ball(brass,s*132,50,22,23,10,3)
    trim.ball(gold,s*132,50,29,11,8,9)
  }
  k.box(deep,0,23,-51,579,14,136,6)
  k.box(oak,0,29,-51,584,11,139,5)
  trim.box(brass,0,34,-51,578,4,135,2)
  k.box(walnut,0,(top+68)/2,-120,551,top-68,15,5)
  for(const s of [-1,1]){
    const x=s*269,y=(top+68)/2
    k.box(walnut,x,y,-55,34,top-64,132,8)
    k.box(oak,x,y,9,28,top-67,18,7)
    k.box(edge,x,y,18,6,top-67,3,1)
    trim.box(brass,s*254,y,9,4,top-68,8,1.9)
    for(const level of new Set([84,dim.closetHeader,dim.storeHeader])){
      k.box(walnut,x,level,11,43,37,19,5)
      trim.box(brass,x,level,20,38,25,6,2)
      k.box(oak,x,level,23,34,20,6,3)
      trim.ball(gold,x,level,26,6,6,4)
    }
    trim.ball(brass,x,top+11,-46,12,14,12)
    trim.ball(gold,x,top+21,-46,7,7,7)
  }
  for(const [y,owned] of [[dim.storeHeader,false],[dim.closetHeader,true]]){
    if(!owned&&!dim.rows)continue
    k.box(deep,0,y,-52,541,51,130,6)
    k.box(oak,0,y,12,520,44,11,5)
    k.box(walnut,0,y,18,496,33,6,3)
    for(const s of [-1,1]){
      trim.box(brass,0,y+s*19,16,503,3,4,1)
      for(const i of [0,1,2]){
        trim.ball(i===1?gold:brass,s*(132+i*15),y,22,6,4,3,i%2?.4:-.4)
      }
    }
    trim.box(brass,0,y,19,213,43,13,6)
    trim.box(gold,0,y,24,201,39,10,5)
    trim.box(owned?moss:wine,0,y,28,194,34,8,4)
  }
  // Raised curved crown and paired filigree leaves.
  k.box(walnut,0,top,-50,584,14,138,6)
  k.box(edge,0,top+7,-50,591,9,143,4)
  k.box(oak,0,top+14,-51,595,10,145,5)
  trim.box(gold,0,top+10,20,582,2.4,5,1)
  k.ball(walnut,0,top+15,-6,178,29,24)
  k.ball(oak,0,top+16,1,166,25,21)
  for(const s of [-1,1]){
    const b=trim.at(s*22,top+29,24,0,0,s*.18)
    b.ball(brass,0,0,0,25,17,10)
    b.ball(wine,0,0,5,23,15,9)
    b.ball(0xe33b49,0,4,9,21,9,6,s*.15)
    b.ball(0xb31b36,0,-5,10,20,7,6,-s*.23)
    b.ball(gold,0,-9,14,20,1.6,1.7,-s*.25)
    for(let i=0;i<4;i++){
      trim.ball(i===0?gold:brass,s*(53+20*i),top+24-i*1.4,21,13-i,4.5-i*.6,4,-s*.37)
    }
  }
  trim.ball(brass,0,top+28,34,13,14,10)
  trim.ball(gold,0,top+28,36,10,11,10)
  const shelves=[
    ...Array.from({length:dim.closetRows},(_,i)=>[dim.closet+i*shelfHeight,true]),
    ...Array.from({length:dim.rows},(_,i)=>[dim.store+i*shelfHeight,false])
  ]
  for(const [y,owned] of shelves){
    k.box(deep,0,y-6,-51,545,19,128,4)
    k.box(oak,0,y-2,-50,552,15,135,5)
    trim.box(gold,0,y+5,10,515,3,6,1.4)
    k.box(walnut,0,y+5,-55,510,5,113,2)
    panel(root,lining(owned),0,y+70,-111,513,140)
    const pane=panel(root,glass(),0,y+72,3,503,134,5)
    pane.name=owned?'衣橱 · 玻璃':'试戴 · 玻璃'
    for(const x of [-pitch,0,pitch]){
      trim.ball(brass,x,y+127,-55,27,7,14)
      trim.ball(0xfff5c2,x,y+124,-55,21,5.5,12)
      panel(root,light(),x,y+123,-37,127,38,2)
    }
  }
  const fittings=trim.mesh()
  fittings.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.14})
  fittings.name='黄铜镶边 · 蝶结顶饰'
  root.add(timber(k),fittings)
  root.name='小牙衣铺 · 玻璃展柜'
  return root
}

function pedestal(owned){
  const k=clay()
  k.lathe(walnut,[[0,0],[62,0],[67,3],[67,8],[63,12],[0,12]])
  k.cylinder(brass,0,9,0,66,4)
  k.cylinder(gold,0,12,0,63,3)
  k.ball(owned?0x8eccc1:0xffd9a3,0,14,0,61,10,56)
  const mesh=k.mesh()
  mesh.scale.z=.64
  mesh.rotation.x=.17
  return mesh
}
function hanger(){
  const k=clay()
  const path=[[-8,81],[-9,86],[-6,91],[0,93],[6,91],[9,86],[7,81],[0,75],[0,68]]
  for(const s of [-1,1]){
    k.bar(edge,[0,68,0],[s*45,42,0],5)
    k.ball(brass,s*45,42,0,6,6,5)
  }
  k.bar(brass,[-45,42,0],[45,42,0],3)
  for(let j=1;j<path.length;j++)k.bar(gold,[...path[j-1],0],[...path[j],0],2.8)
  k.ball(gold,0,68,0,6,6,6)
  k.bar(brass,[0,86,-58],[0,86,1],4)
  k.ball(gold,0,86,1,6,6,5)
  return k.mesh()
}

function miniature(item,models){
  // Reset the bind-pose transform on a clone. Never reparent or adjust the
  // player's accessory, even while the duck is turning or trying on a frame.
  const mesh=item.frame?frameModel(item.id):models[item.id].clone()
  mesh.visible=true
  mesh.position.set(0,0,0)
  mesh.scale.setScalar(1)
  mesh.rotation.set(0,item.frame||item.slot==='flower'||item.slot==='star'?0:-Math.PI/2,0)
  // Thin wires can fall below one physical pixel on a phone. Reinforce only
  // the curved rims on the display copy, keeping their original centrelines.
  if(item.frame)mesh.traverse(part=>{
    const g=part.geometry
    if(g?.type!=='TubeGeometry'||!g.parameters.closed||g.parameters.radius>=.011)return
    const extra=Math.min(.003,.011-g.parameters.radius)
    part.geometry=g.clone()
    const {position,normal}=part.geometry.attributes
    for(let i=0;i<position.array.length;i++)position.array[i]+=extra*normal.array[i]
    part.geometry.computeBoundingSphere()
    part.material=part.material.clone()
    part.material.emissive.copy(part.material.color).multiplyScalar(.22)
  })
  const box=new T.Box3().setFromObject(mesh,true)
  const size=box.getSize(new T.Vector3())
  mesh.position.sub(box.getCenter(new T.Vector3()))
  const centered=new T.Group()
  centered.add(mesh)
  const scale=Math.min(136/size.x,69/size.y)
  centered.scale.set(scale,scale,Math.min(scale,84/size.z))
  centered.name=item.name
  return centered
}

// Standalone API: add showcaseModel() to a lit Three.js scene, with the
// camera facing -Z. No game state, WebGL context or DOM is needed to build it.
export function createShowcase(models={},compact=false,remaining=Infinity){
  const dim=dimensions(compact,remaining),group=frame(dim),items=new Map()
  const stands=[pedestal(false),pedestal(true)],hook=hanger()
  const cells=[]
  const selected=new T.Mesh(new T.TorusGeometry(62,3.7,8,48),new T.MeshBasicMaterial({color:0xffe881}))
  selected.rotation.x=Math.PI/2-.17
  selected.scale.y=.65
  for(const id of ['store','closet']){
    const owned=id==='closet'
    const rows=owned?dim.closetRows:dim.rows
    for(let i=0;i<rows*columns;i++){
      const mount=new T.Group()
      const row=rows-1-Math.floor(i/columns)
      mount.position.set((i%columns-1)*pitch,dim[id]+row*shelfHeight,-52)
      const stand=stands[+owned].clone(),ring=selected.clone(),empty=hook.clone(),pivot=new T.Group()
      const shade=panel(mount,shadow(),0,58,-56,155,85,1)
      stand.position.y=10
      ring.position.y=22
      const glint=panel(mount,light(),0,64,-44,180,135,1)
      mount.add(stand,ring,pivot,empty)
      group.add(mount)
      cells.push({id,i,mount,pivot,ring,stand,empty,shade,glint})
    }
  }
  function pose(cell){
    const {pivot,lift}=cell
    pivot.scale.setScalar(cell.size+lift*.055)
    pivot.position.set(0,68+9*lift,7)
    pivot.rotation.set(.083,-.137+.13*lift,0,'YXZ')
  }
  function update(dt){
    for(const cell of cells){
      if(!cell.key||cell.lift===cell.goal)continue
      cell.lift=T.MathUtils.damp(cell.lift,cell.goal,19,dt)
      if(Math.abs(cell.lift-cell.goal)<.002)cell.lift=cell.goal
      pose(cell)
    }
  }
  function setItems(lists,active=[],hover=null,animate=false){
    for(const cell of cells){
      const {id,i,pivot,stand,ring,empty,shade,glint}=cell
      const key=lists[id][i]
      const item=article(key)
      stand.visible=shade.visible=!!item
      empty.visible=!item&&id==='closet'
      ring.visible=glint.visible=!!key&&active.includes(key)
      cell.goal=ring.visible?1:(key && key===hover ? .65 : 0)
      if(!animate||cell.key!==key)cell.lift=cell.goal
      if(cell.key!==key){
        cell.key=key
        pivot.clear()
        if(item){
          if(!items.has(key))items.set(key,miniature(item,models))
          pivot.add(items.get(key))
        }
      }
      if(item){
        cell.size=item.slot==='eyes'?1.03:1
        pose(cell)
      }
    }
  }
  return {group,setItems,update}
}
export function showcaseModel(compact=false){
  const cabinet=createShowcase({},compact)
  cabinet.setItems({store:eyewear.slice(0,compact?3:6).map(i=>i.id),closet:eyewear.slice(6).map(i=>i.id)})
  return cabinet.group
}
