import * as T from 'three'
import {buildingModel} from './farm-art.js'
import {toyModel,enemyModel} from './party-art.js'
import {toys,buildings} from './rules.mjs'
const pics=new Map()
let renderer
export function art(id,level=1){
 const key=id+'-'+level
 if(!pics.has(key)){
  renderer??=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(340,256,false)
  const scene=new T.Scene()
  const sun=new T.DirectionalLight(0xfff1d5,2.18);sun.position.set(-4,6,4)
  scene.add(sun,new T.HemisphereLight(0xfffaff,0xffd4b6,1.92))
  const obj=toys[id]?toyModel(id):buildings[id]?buildingModel(id,level):enemyModel(id)
  obj.rotation.y=toys[id]?1.96:-.45
  obj.rotation.x=toys[id]?.41:.32
  if(toys[id])obj.rotation.z=.18
  scene.add(obj)
  const box=new T.Box3().setFromObject(obj,true)
  obj.position.sub(box.getCenter(new T.Vector3()))
  const d=box.getSize(new T.Vector3())
  const h=Math.max(d.y,d.x/1.328)*.535
  const cam=new T.OrthographicCamera(-h*1.328,h*1.328,h,-h,.01,100);cam.position.z=15
  renderer.render(scene,cam)
  pics.set(key,renderer.domElement.toDataURL('image/png'))
 }
 return `<img draggable="false" alt="" class="art" src="${pics.get(key)}">`
}
