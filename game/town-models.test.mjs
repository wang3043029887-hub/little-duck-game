import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'

// Resolve the same local Three.js that index.html imports in the browser.
const three=new URL('./vendor/three.module.min.js',import.meta.url).href
registerHooks({resolve(specifier,context,next){
  return specifier==='three'?{url:three,shortCircuit:true}:next(specifier,context)
}})
const {models,fitModel,prepareRoom}=await import('./town-models.js')
const {places}=await import('./town-life.mjs')
const T=await import('three')
function readModel(file){
  const data=readFileSync(new URL('./assets/town/'+file,import.meta.url))
  assert.equal(data.toString('ascii',0,4),'glTF')
  assert.equal(data.readUInt32LE(4),2)
  assert.equal(data.readUInt32LE(8),data.length)
  assert.equal(data.toString('ascii',16,20),'JSON')
  const offset=20+data.readUInt32LE(12)
  const doc=JSON.parse(data.toString('utf8',20,offset))
  assert.equal(data.readUInt32LE(offset+4),0x004e4942)
  const bin=data.subarray(offset+8)
  assert.equal(data.readUInt32LE(offset),bin.length)
  assert.ok(bin.length>=doc.buffers[0].byteLength)
  return {doc,bin}
}

test('房屋、街边摆件及房间用具都能在本地独立读取',async()=>{
  assert.equal(Object.keys(models).length,15)
  for(const place of places.filter(p=>p.model))assert.ok(models[place.model].street)
  assert.equal(Object.values(models).filter(spec=>spec.street).length,9)
  assert.deepEqual(await prepareRoom('constructor'),[])
  assert.deepEqual(await prepareRoom('bench'),[])
})
for(const [id,spec] of Object.entries(models)){
  test(id+' 有内嵌贴图、法线、UV 和落地的几何体',()=>{
    assert.equal(spec.file,id+'.glb')
    const {doc,bin}=readModel(spec.file)
    assert.ok(doc.buffers.every(buffer=>!buffer.uri))
    assert.ok(!doc.extensionsRequired?.length)
    for(const view of doc.bufferViews)assert.ok((view.byteOffset||0)+view.byteLength<=bin.length)
    const p=doc.meshes[0].primitives[0],a=p.attributes
    const pos=doc.accessors[a.POSITION]
    assert.equal(doc.accessors[a.NORMAL].count,pos.count)
    assert.equal(doc.accessors[a.TEXCOORD_0].count,pos.count)
    assert.equal(doc.accessors[p.indices].count%3,0)
    assert.ok(doc.accessors[p.indices].count>0)
    const texture=doc.materials[p.material].pbrMetallicRoughness.baseColorTexture
    const image=doc.images[doc.textures[texture.index].source]
    assert.ok(!image.uri)
    assert.equal(image.mimeType,'image/jpeg')
    const view=doc.bufferViews[image.bufferView]
    assert.equal(bin.readUInt16BE(view.byteOffset||0),0xffd8)
    assert.ok(Math.abs(pos.min[1])<.0001)
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute([...pos.min,...pos.max],3))
    const fit=fitModel(new T.Mesh(geom),spec)
    const box=new T.Box3().setFromObject(fit,true),center=box.getCenter(new T.Vector3())
    assert.ok(Math.abs(box.min.y)+Math.abs(center.x)+Math.abs(center.z)<.0001)
    const size=box.getSize(new T.Vector3())
    assert.ok(Math.abs(size.x-spec.width)<.0001)
    if(spec.height)assert.ok(Math.abs(size.y-spec.height)<.0001)
    if(spec.depth)assert.ok(Math.abs(size.z-spec.depth)<.0001)
  })
}
