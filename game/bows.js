import * as T from 'three'
import {save} from './world.js'

export function hairBow(model,color=0x22202b){
  const bow=new T.Group()
  bow.name='Black satin bow'
  const satin=new T.MeshStandardMaterial({color,roughness:.37,side:T.DoubleSide})
  // Tapered, pleated loops with a rounded outer fold. Local X faces forward.
  for(const side of [-1,1]){
    const geo=new T.SphereGeometry(1,48,32)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const t=(p.getY(i)+1)/2
      const h=p.getZ(i)
      const fold=1-.56*Math.exp(-25*h*h)*(1-t)
      const depth=p.getX(i)*(.025+.025*t)*fold
      p.setXYZ(i,depth-.028*t*t,h*(.029+.077*t)+.012*t,side*(.006+.147*t))
    }
    geo.computeVertexNormals()
    bow.add(new T.Mesh(geo,satin))
  }
  const knot=new T.Mesh(new T.SphereGeometry(1,32,20),satin)
  knot.scale.set(.042,.043,.031)
  knot.position.x=.013
  bow.add(knot)
  bow.position.set(.086,.857,-.007)
  bow.rotation.z=.34
  model.updateMatrixWorld(true)
  model.getObjectByName('Head').attach(bow)
  bow.visible=!!save.bowOn
  return bow
}

export function fittingRoom(scene){
  // These three large images belong to the fitting room alone. The
  // merchandise stays usable on the plain wall if any one image is missing.
  const blank=document.createElement('canvas')
  blank.width=blank.height=2
  const wallArt=document.createElement('canvas')
  wallArt.width=wallArt.height=128
  const paint=wallArt.getContext('2d')
  const wash=paint.createLinearGradient(0,0,0,128)
  wash.addColorStop(0,'#925340');wash.addColorStop(.82,'#f2bb8c')
  wash.addColorStop(.83,'#b36e50');wash.addColorStop(1,'#eec491')
  paint.fillStyle=wash;paint.fillRect(0,0,128,128)
  const shop=new T.CanvasTexture(wallArt),arch=new T.CanvasTexture(blank),seat=new T.CanvasTexture(blank)
  for(const tex of [shop,arch,seat])tex.colorSpace=T.SRGBColorSpace
  const walls=[shop]
  const loader=new T.ImageLoader()
  const pending=new Set()
  function loadScenery(){
    for(const [id,targets] of [['fitting',walls],['fitting-arch',[arch]],['fitting-seat',[seat]]]){
      if(pending.has(id))continue
      pending.add(id)
      loader.load('assets/'+id+'.png',image=>{
        // Three allocates immutable texture storage on the first frame.
        // Release every crop sharing the small placeholder before resizing.
        for(const tex of targets)tex.dispose()
        for(const tex of targets){tex.image=image;tex.needsUpdate=true}
      },undefined,()=>pending.delete(id))
    }
  }
  const room=new T.Group()
  scene.add(room)
  room.visible=false
  // Match the arch, upholstered seat and the real-time duck in screen space.
  // Keep all the scenery inside the room so it disappears on the street.
  const plane=new T.PlaneGeometry(1,1)
  function panel(map,depth){
    const mesh=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    room.add(mesh)
    return (x,y,w,h,aspect,viewHeight)=>{
      const unit=1+depth/5
      mesh.scale.set(w*aspect*unit,h*unit,1)
      mesh.position.set((x-.5)*aspect*unit,(.5-y)*unit,-depth/viewHeight)
    }
  }
  // Use the empty wall and floor of the original room behind the new pieces.
  function crop(left,bottom,width,height){
    const map=shop.clone()
    walls.push(map)
    map.offset.set(left,bottom)
    map.repeat.set(width,height)
    return map
  }
  const wall=panel(crop(.734,0,.24,1),3.5)
  const rightWall=panel(crop(.974,0,-.24,1),3.5)
  const floor=panel(crop(.54,0,.46,.172),3.3)
  const curtain=panel(arch,3)
  const cushion=panel(seat,2.5)
  const shade=document.createElement('canvas')
  shade.width=shade.height=96
  const ctx=shade.getContext('2d')
  const fade=ctx.createRadialGradient(48,48,0,48,48,48)
  fade.addColorStop(0,'#5d2108aa')
  fade.addColorStop(.55,'#5d210870')
  fade.addColorStop(1,'#5d210800')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,96,96)
  const softShadow=new T.CanvasTexture(shade)
  softShadow.colorSpace=T.SRGBColorSpace
  const baseShadow=panel(softShadow,2.7)
  const footShadow=panel(softShadow,2.2)
  const cabinetShadow=panel(softShadow,2.1)
  const wallShadow=panel(softShadow,2.9)
  return {room,shop,loadScenery,layout(h,aspect,player){
    const width=innerWidth,height=innerHeight
    const box=room.userData.caseLayout
    const {portrait}=box
    const top=(box.bottom-box.height)/height
    const base=portrait?top*.82:.823
    const w=Math.min(portrait?1.02:.49,(portrait?base*1.1:.79)/aspect)
    const heightLimit=Math.min(portrait?base*1.04:.86,w*aspect*1.18)
    const x=portrait?.5:.266
    const scale=Math.min(.405,heightLimit*.48,w*aspect*.58)
    room.scale.setScalar(h)
    // Only use the blank bay of fitting.png. Both old shelves stay outside the crop.
    wall(portrait?.5:.25,.5,portrait?1:.501,1,aspect,h)
    rightWall(.75,.5,portrait?0:.501,1,aspect,h)
    cabinetShadow(box.x/width,box.bottom/height-.01,box.width*1.38/width,box.height*.155/height,aspect,h)
    wallShadow(box.x/width,(box.bottom-box.height*.45)/height,box.width*1.55/width,box.height*1.54/height,aspect,h)
    floor(.5,.914,1,.172,aspect,h)
    curtain(x+.014*w,base-.45*heightLimit,w,heightLimit,aspect,h)
    baseShadow(x,base+.076*heightLimit,w*.8,heightLimit*.116,aspect,h)
    cushion(x,base,w*.84,heightLimit*.31,aspect,h)
    footShadow(x,base-.076*heightLimit,scale*.74/aspect,scale*.092,aspect,h)
    player.scale.setScalar(h*scale)
    player.position.set((x-.5)*h*aspect,(.5-base+.088*heightLimit)*h,0)
  }}
}
