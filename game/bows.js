import * as T from 'three'
import {save} from './world.js'

export function hairBow(model){
  const bow=new T.Group()
  bow.name='Black satin bow'
  const satin=new T.MeshStandardMaterial({color:0x22202b,roughness:.37,side:T.DoubleSide})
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

export function fittingRoom(scene,bow,specs,{shop,arch,seat}){
  const room=new T.Group()
  scene.add(room)
  room.visible=false
  function disc(parent,r,h,y,color){
    const part=new T.Mesh(new T.CylinderGeometry(r,r,h,64),new T.MeshStandardMaterial({color}))
    part.position.y=y
    parent.add(part)
  }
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
    map.offset.set(left,bottom)
    map.repeat.set(width,height)
    return map
  }
  const wall=panel(crop(.734,0,.24,1),3.5)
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
  const displays=[bow,specs].map((item,i)=>{
    const stand=new T.Group()
    const copy=item.clone()
    copy.visible=true
    copy.position.set(0,0,0)
    copy.rotation.set(0,-Math.PI/2,0)
    copy.scale.setScalar(i?.23:.45)
    copy.updateMatrixWorld(true)
    const box=new T.Box3().setFromObject(copy,true)
    copy.position.sub(box.getCenter(new T.Vector3()))
    copy.position.y+=box.getSize(new T.Vector3()).y/2+.016
    stand.add(copy)
    disc(stand,.074,.012,.006,0xa65429)
    disc(stand,.075,.004,.013,0xffbe62)
    room.add(stand)
    return stand
  })
  return {room,layout(h,aspect,player){
    const portrait=aspect<=1
    const width=Math.min(portrait?1.02:.57,.79/aspect)
    const height=Math.min(portrait?.72:.86,width*aspect*1.18)
    const x=portrait?.5:Math.min(.303,.48-width*.375)
    const base=portrait?.76:.823
    const scale=Math.min(.405,height*.48,width*aspect*.58)
    room.scale.setScalar(h)
    const cover=portrait?1:.474
    wall(cover/2,.5,cover,1,aspect,h)
    floor(.5,.914,1,.172,aspect,h)
    curtain(x+.014*width,base-.45*height,width,height,aspect,h)
    baseShadow(x,base+.076*height,width*.8,height*.116,aspect,h)
    cushion(x,base,width*.84,height*.31,aspect,h)
    footShadow(x,base-.076*height,scale*.74/aspect,scale*.092,aspect,h)
    player.scale.setScalar(h*scale)
    player.position.set((x-.5)*h*aspect,(.5-base+.088*height)*h,0)
    displays.forEach((d,i)=>{
      d.visible=!portrait
      d.position.set(.08*aspect,i?.061:.182,0)
      d.scale.setScalar(Math.min(1,aspect*.93))
    })
  }}
}
