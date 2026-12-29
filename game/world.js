import {measuringScene} from './device-quality.mjs'
import {sound} from './sound.js'
import * as T from 'three'

import {walletKey as key,wallet} from './wallet.mjs'

let raw
try{raw=localStorage.getItem(key)}catch{}
export const save=wallet(raw)
function balance(){
  const counter=document.querySelector('#balance')
  if(counter)counter.textContent=save.coins
}
export function persist(next=save){
  try{if(!measuringScene)localStorage.setItem(key,JSON.stringify(next))}
  catch{balance();return false}
  if(next!==save)Object.assign(save,next)
  balance()
  return true
}
function refresh(raw){
  const next=wallet(raw)
  for(const k of Object.keys(save))if(!(k in next))delete save[k]
  Object.assign(save,next)
  const balance=document.querySelector('#balance')
  if(balance)balance.textContent=save.coins
  dispatchEvent(new Event('outfit-change'))
}
addEventListener('storage',e=>{if(e.key===key)refresh(e.newValue)})
addEventListener('pageshow',e=>{if(e.persisted)try{refresh(localStorage.getItem(key))}catch{}})
export function glasses(model,color=0x46202b){
  const frames = new T.Group()
  const brown = new T.MeshStandardMaterial({color,roughness:.34})
  const gold = new T.MeshStandardMaterial({color:0xffbd50})
  function part(geometry,material,x,y,z){
    const mesh = new T.Mesh(geometry,material)
    mesh.position.set(x,y,z)
    frames.add(mesh)
    return mesh
  }
  for(const side of [-1,1]){
    const ring = part(new T.TorusGeometry(.106,.012,10,48),brown,.308,.611,.15*side)
    ring.rotation.y = Math.PI/2-side*.27
    part(new T.BoxGeometry(.32,.018,.019),brown,.138,.616,.293*side).rotation.y = side*.22
    part(new T.SphereGeometry(.018,12,8),gold,.284,.617,.256*side)
  }
  part(new T.BoxGeometry(.019,.016,.095),gold,.34,.626,0)
  model.updateMatrixWorld(true)
  model.getObjectByName('Head').attach(frames)
  frames.visible = save.wearing
  return frames
}

const spots = [[.55,1],[1.23,-.4],[.52,-1.8],[-.5,-2.7],[-2,-3],[2.4,2],[3.8,2],[5.25,1],[6.85,-.25]]
export const grassPicked=()=>spots.every((_,i)=>save.found.includes(i))
export function placeCoins(scene,player){
  const active = []
  const face = new T.TextureLoader().load('assets/duck-coin.png')
  face.colorSpace = T.SRGBColorSpace
  face.repeat.set(.407,.411)
  face.offset.set(.296,.563)
  const gold = new T.MeshStandardMaterial({color:0xffd65a,emissive:0x805007,metalness:.18,roughness:.33})
  // Preserve the stamped duck and let the relief catch the light without darkening the face.
  const stamp = new T.MeshBasicMaterial({map:face})
  stamp.onBeforeCompile = shader=>{
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float value = dot(diffuseColor.rgb, vec3(.35,.55,.10));
      vec3 gold = mix(vec3(.71,.31,.025), vec3(1.,.77,.15), smoothstep(.07,.54,value));
      diffuseColor.rgb = mix(gold,vec3(1.,.97,.67),smoothstep(.57,.92,value));
    `)
  }
  const highlight = new T.MeshBasicMaterial({color:0xffed92})
  const model = new T.Group()
  const disc = new T.Mesh(new T.CylinderGeometry(.21,.21,.065,56),gold)
  disc.rotation.x = Math.PI/2
  model.add(disc)
  for(const side of [-1,1]){
    const medal = new T.Mesh(new T.CircleGeometry(.2,48),stamp)
    medal.position.z = side*.034
    medal.rotation.y = side<0?Math.PI:0
    const rim = new T.Mesh(new T.TorusGeometry(.201,.012,8,48),highlight)
    rim.position.z = side*.033
    model.add(medal,rim)
  }
  const ridge = new T.BoxGeometry(.015,.021,.054)
  for(let i=0;i<32;i++){
    const edge = new T.Mesh(ridge,gold)
    edge.rotation.z=i*Math.PI/16
    edge.position.set(.209*Math.cos(edge.rotation.z),.209*Math.sin(edge.rotation.z),0)
    model.add(edge)
  }
  for(const [id,[x,z]] of spots.entries()){
    if(save.found.includes(id)) continue
    const coin = model.clone()
    coin.position.set(x,.34,z)
    scene.add(coin)
    active.push({coin,id})
  }
  return time=>{
    for(let i=active.length-1;i>=0;i--){
      const {coin,id} = active[i]
      coin.rotation.y = .65*Math.sin(time*2+id)
      coin.position.y = .35+.05*Math.sin(time*3+id)
      const taken=save.found.includes(id)
      if(taken||player.position.distanceTo(coin.position)<.66){
        scene.remove(coin)
        active.splice(i,1)
        if(taken)continue
        save.found.push(id)
        sound('coin')
        save.coins++
        persist()
      }
    }
  }
}
