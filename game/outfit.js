import * as T from 'three'
import {hairBow} from './bows.js'
import {save,glasses} from './world.js'
import {morningStar} from './morning-star.js'
import {bloom,clay} from './town-clay.js'
import {outfit,article} from './wardrobe.mjs'
import {eyewearRack} from './eyewear.js'

function daisy(duck){
  const k=clay()
  k.ball(0x65a255,.036,-.044,-.013,.047,.02,.013,.34)
  bloom(k,0,.075)
  const pin=k.mesh()
  pin.name='雏菊发卡'
  pin.position.set(.14,.752,-.18)
  pin.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(.63,.62,-.46).normalize())
  duck.updateMatrixWorld(true)
  duck.getObjectByName('Head').attach(pin)
  return pin
}
export function accessories(duck){
  const meshes={bow:hairBow(duck),specs:glasses(duck),star:morningStar(duck),daisy:daisy(duck),
    poppy:hairBow(duck,0xe93851),mint:glasses(duck,0x248579)}
  meshes.poppy.name='莓果蝴蝶结'
  meshes.mint.name='薄荷圆框眼镜'
  const frames=eyewearRack(duck)
  function apply(book,preview){
    const visible=outfit(save,book,preview)
    for(const [key,item] of Object.entries(meshes))item.visible=visible.includes(key)
    frames(visible.find(id=>article(id).frame))
  }
  apply({stamps:[]})
  return {...meshes,apply}
}
