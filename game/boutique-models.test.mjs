import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {eyewear,rails,outfit,purchase,toggleWear,rack} from './wardrobe.mjs'
import {frameIcon} from './frame-icons.js'
import {readBook,tasks} from './outing.mjs'
import {freshCake,creams,tips,wreath,validDesign} from './cake-design.mjs'
const three=new URL('./vendor/three.module.min.js',import.meta.url).href
registerHooks({resolve(specifier,context,next){
  return specifier==='three'?{url:three,shortCircuit:true}:next(specifier,context)
}})
const {frameModel,eyewearRack}=await import('./eyewear.js')
const {pipingBag,puff}=await import('./town-icing.js')
const T=await import('three')
const geometryValid=group=>{
  let count=0
  group.traverse(mesh=>{
    if(!mesh.isMesh)return
    const g=mesh.geometry
    count++
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
    if(g.index)assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
    assert.ok(g.attributes.position.count>=3)
    assert.ok(mesh.material.color)
  })
  assert.ok(count>0)
}
test('猫耳、日常、墨镜均为独立的原创饰品，每款可辨认、可试戴、可收藏',()=>{
  const b=readBook(JSON.stringify({stamps:tasks.map(t=>t.id),star:true}))
  const save={coins:99,owned:true,wearing:true,bowOwned:true,bowOn:true}
  const icons=new Set()
  assert.equal(eyewear.length,9)
  for(const frame of eyewear){
    const before=structuredClone(save)
    assert.deepEqual(outfit(save,b,frame.id),[frame.id,'bow','star'])
    assert.deepEqual(save,before)
    icons.add(frameIcon(frame.id,frame.color))
    assert.equal(purchase(frame.id,save,b),true)
    assert.equal(save.coins,before.coins-frame.price)
    assert.equal(purchase(frame.id,save,b),false)
    const reloaded=JSON.parse(JSON.stringify(save))
    assert.deepEqual(outfit(reloaded,b),[frame.id,'bow','star'])
    assert.ok(!rails(save,b).store.includes(frame))
    assert.ok(rails(save,b).closet.includes(frame))
  }
  assert.equal(icons.size,eyewear.length)
  for(const i of eyewear)assert.ok(toggleWear(i.id,save,b))
  assert.deepEqual(outfit(save,b),['wings','bow','star'])
  assert.equal(new Set(rack.map(i=>i.id)).size,rack.length)
  assert.deepEqual(outfit({coins:1},readBook(null)),[])
})
test('每副眼镜均为真立体，保持镜架尺寸和正面朝向',()=>{
  for(const frame of eyewear){
    const group=frameModel(frame.id)
    assert.equal(group.name,frame.name)
    geometryValid(group)
    const box=new T.Box3().setFromObject(group,true)
    assert.ok(box.max.x>.32&&box.max.x<.39,frame.name)
    assert.ok(box.min.y>.465&&box.max.y<.8,frame.name)
    assert.ok(box.min.z<-.282&&box.max.z>.282)
    assert.ok(box.max.z<.35&&box.min.z>-.35)
    group.visible=false
    assert.equal(frameModel(frame.id).visible,true)
  }
})
test('延迟试戴跟随头骨，转头和缩放时不漂移，换镜和取消后无残影',()=>{
  const root=new T.Group(),head=new T.Bone()
  head.name='Head'
  head.position.set(0,.54,.01)
  root.add(head)
  const choose=eyewearRack(root)
  choose()
  const mount=head.children[0]
  assert.equal(mount.visible,false)
  root.scale.setScalar(3)
  root.position.y=1
  head.rotation.y=.4
  choose('kitten')
  const first=mount.children[0]
  root.updateMatrixWorld(true)
  head.rotation.y=-.7
  choose('amber')
  root.updateMatrixWorld(true)
  assert.ok(first.matrixWorld.equals(mount.children[1].matrixWorld))
  assert.equal(first.visible,false)
  assert.equal(mount.children[1].visible,true)
  choose('kitten')
  assert.equal(mount.children.length,2)
  choose()
  assert.ok(!mount.visible&&mount.children.every(n=>!n.visible))
})
test('三种花嘴、四种奶油及裱花袋均能生成有厚度的几何，并且可重用',()=>{
  for(const [cream] of creams.entries()){
    geometryValid(pipingBag(cream))
    for(const [kind] of tips.entries()){
      const c=freshCake()
      c.piping=wreath(c,kind,cream)
      assert.ok(validDesign(c))
      const a=puff(c.piping[0]),b=puff(c.piping[1])
      geometryValid(a)
      assert.equal(a.geometry,b.geometry)
      assert.notEqual(a,b)
      a.geometry.computeBoundingBox()
      const box=a.geometry.boundingBox
      assert.ok(box.max.y>.06&&box.min.y<.03)
    }
  }
})
