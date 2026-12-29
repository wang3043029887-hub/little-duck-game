import * as T from 'three'
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js'

// All meshes are Y-up, with the front aligned to +Z. The scene supplies
// the street turn, table position, animation and interaction target.
export const models = {
  bakery:       {file:'bakery.glb',width:5.82,street:true},
  florist:      {file:'florist.glb',width:5.86,street:true},
  'post-office':{file:'post-office.glb',width:5.9,street:true},
  'duck-home':  {file:'duck-home.glb',width:5.72,street:true},
  'pastry-case':{file:'pastry-case.glb',width:1.27,street:true},
  'flower-cart':{file:'flower-cart.glb',width:1.79,street:true},
  mailbox:      {file:'mailbox.glb',width:.81,street:true},
  bench:        {file:'bench.glb',width:2.18,height:1.29,depth:1.03,street:true},
  streetlamp:   {file:'streetlamp.glb',width:.84,street:true},
  oven:         {file:'oven.glb',width:2.56,height:2.42,depth:2.25},
  'cake-stand': {file:'cake-stand.glb',width:2.66,height:.72},
  bowl:         {file:'bowl.glb',width:2.44,height:1.29},
  spoon:        {file:'spoon.glb',width:.555,height:1.78},
  vase:         {file:'vase.glb',width:.97,height:.93},
  teacup:       {file:'teacup.glb',width:1.62}
}

const pending=new Map()
const ready=new Map()
const rooms=new Map([
  ['bakery',['bowl','spoon','oven','cake-stand']],['florist',['vase']],
  ['post',['teacup','vase','cake-stand']],['home',['teacup','vase','cake-stand']]
])
export function fitModel(mesh,{width,yaw=0,height,depth}){
  const root=new T.Group()
  root.add(mesh)
  root.rotation.y=T.MathUtils.degToRad(yaw)
  const bounds=new T.Box3().setFromObject(root,true)
  const size=bounds.getSize(new T.Vector3())
  if(!(size.x>0 && size.y>0 && size.z>0 && Number.isFinite(size.length())))throw Error('模型尺寸无效')
  const center=bounds.getCenter(new T.Vector3())
  const fit=new T.Group()
  root.position.set(-center.x,-bounds.min.y,-center.z)
  fit.add(root)
  fit.scale.set(width/size.x,height?height/size.y:width/size.x,depth?depth/size.z:width/size.x)
  return fit
}

function load(id){
  const spec=models[id]
  if(!pending.has(id)){
    const task=new GLTFLoader().loadAsync('assets/town/'+spec.file)
      .then(({scene})=>{
        const fit=fitModel(scene,spec)
        fit.userData.sharedTownModel=true
        scene.traverse(o=>{
          if(!o.isMesh)return
          if(spec.street)o.userData.streetExterior=true
          const m=o.material
          if(m.map){
            m.map.anisotropy=4
            // Lift the shadowed side without washing out the hand-painted details.
            m.emissiveMap=m.map
            m.emissive.set(spec.street ? 0x715445 : 0x44342a)
            if(id==='streetlamp')m.emissive.set(0xb78b55)
          }
        })
        ready.set(id,fit)
        return fit
      })
      .catch(error=>{console.warn('使用备用造型',id,error);return null})
    pending.set(id,task)
  }
  return pending.get(id)
}
export function prepareStreet(){
  return Promise.all(Object.keys(models).filter(id=>models[id].street).map(load))
}
export function prepareRoom(room){
  return Promise.all((rooms.get(room)||[]).map(load))
}
export function townModel(id,makePreview){
  const group=new T.Group()
  group.name=id
  if(ready.has(id))group.add(ready.get(id).clone(true))
  else{
    const preview=makePreview()
    // Keep the contact surfaces at the same height if the GLB is still loading.
    if(id==='bench')preview.scale.set(1,.51/.4515,1.38)
    if(id==='cake-stand')preview.scale.y=.72/.49
    if(id==='bowl'){preview.scale.y=1.125;preview.position.x=-.049}
    if(id==='spoon')preview.rotation.z=-.145
    group.add(preview)
    if(models[id]?.file)load(id).then(fit=>{
      if(!fit || !group.children.includes(preview))return
      group.remove(preview)
      preview.geometry.dispose()
      group.add(fit.clone(true))
    })
  }
  return group
}
