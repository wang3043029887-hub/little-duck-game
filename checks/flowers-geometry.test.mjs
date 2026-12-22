import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'

const three=new URL('../game/vendor/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:three,shortCircuit:true}:next(id,ctx)
}})
const T=await import('three')
const {flowerArrangement}=await import('../game/town-flowers.js')
const {ribbonColors,maxBlooms,validGift,finishGift,readLife,deliver}=await import('../game/town-life.mjs')
const names=['daisy','tulip','bellflower']
const mix=[0,1,2,2,0,0,1]
const sample=flowerArrangement(mix,ribbonColors[0])
const getLeaves=group=>group.getObjectByName('foliage').geometry
const array=geometry=>geometry.attributes.position.array

function manifold(mesh){
  const g=mesh.geometry
  const attrs=g.attributes
  for(const key of ['position','color','normal']){
    assert.equal(attrs[key].count,attrs.position.count)
    assert.ok(attrs[key].array.every(Number.isFinite))
  }
  const n=new T.Vector3()
  for(let i=0;i<attrs.normal.count;i++){
    n.fromBufferAttribute(attrs.normal,i)
    assert.ok(Math.abs(n.length()-1)<.0001,'bad vertex normal at '+i)
  }
  const edges=new Map(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3()
  let volume=0
  const count=attrs.position.count
  function edge(a,b){
    const k=Math.min(a,b)*count+Math.max(a,b)
    if(edges.has(k)){assert.equal(edges.get(k),b,'paired edges must have opposite directions');edges.delete(k)}
    else edges.set(k,a)
  }
  const ix=g.index.array
  assert.ok(ix.every(i=>i<count))
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2]
    x.fromBufferAttribute(attrs.position,a)
    y.fromBufferAttribute(attrs.position,b).sub(x)
    z.fromBufferAttribute(attrs.position,c).sub(x)
    y.cross(z)
    assert.ok(y.lengthSq()>1e-25,'collapsed face '+i/3)
    volume+=x.dot(y)/6
    edge(a,b);edge(b,c);edge(c,a)
  }
  assert.equal(edges.size,0,'surface has a boundary')
  assert.ok(volume>0,'reversed normals')
  console.log(mesh.name,count,'vertices',ix.length/3,'triangles')
}
for(const name of [...names,'foliage'])test(name+' has sealed edges, finite unit normals and valid faces',()=>{
  manifold(sample.getObjectByName(name))
})

test('a fresh vase, one to seven stems, and the four existing ribbon colours',()=>{
  assert.equal(maxBlooms,7)
  assert.equal(flowerArrangement([]).children.length,0)
  assert.equal(ribbonColors.length,4)
  const untied=getLeaves(flowerArrangement(mix))
  for(const c of ribbonColors){
    const tied=getLeaves(flowerArrangement(mix,c))
    assert.ok(tied.index.count>untied.index.count)
    assert.deepEqual(array(tied).subarray(0,array(untied).length),array(untied))
  }
  for(let count=1;count<=7;count++)for(let k=0;k<3;k++){
    const order=Array(count).fill(k)
    const flowers=flowerArrangement(order,ribbonColors[k])
    assert.equal(flowers.children.length,count+1)
    const heads=flowers.children.slice(0,count)
    for(const head of heads){
      assert.equal(head.name,names[k])
      assert.ok(head.userData.sharedTownModel)
      assert.equal(head.geometry,sample.getObjectByName(names[k]).geometry)
    }
    const b=new T.Box3().setFromObject(flowers,true)
    assert.ok(b.min.y>.5&&b.max.y<2.985,'height fits the worktop camera')
    assert.ok(b.min.x> -1.21 && b.max.x<1.21,'fits the space beside the cake')
    assert.ok(heads.reduce((n,m)=>n+m.geometry.index.count/3,0)+getLeaves(flowers).index.count/3<160000)
  }
})
test('stems pass through the ceramic opening and the ribbon never plugs the vase',()=>{
  for(const k of [0,1,2])for(let count=1;count<=7;count++){
    const stems=Array(count).fill(k)
    const pos=array(getLeaves(flowerArrangement(stems)))
    let n=0
    for(let i=0;i<pos.length;i+=3){
      if(pos[i+1]<.66||pos[i+1]>.932)continue
      n++
      assert.ok(Math.hypot(pos[i],pos[i+2])<.233,'stem outside rim, species '+k+' count '+count)
    }
    assert.ok(n>=count*12)
  }
  const start=array(getLeaves(flowerArrangement(mix))).length
  const pos=array(getLeaves(sample))
  for(let i=start;i<pos.length;i+=3)assert.ok(Math.hypot(pos[i],pos[i+2])>.248,'ribbon across the opening')
})
test('same arrangement after making, saving, opening a gift and reading its reply',()=>{
  const gift={type:'flowers',stems:mix,ribbon:3}
  assert.ok(validGift(gift))
  const state=readLife(null)
  assert.ok(finishGift(state,gift))
  const home=readLife(JSON.stringify(state))
  assert.deepEqual(home.flowers,gift)
  const letter=deliver(home,'flowers',0,0)
  assert.deepEqual(letter.gift,gift)
  const received=readLife(JSON.stringify(home)).letters[0].gift
  const other=flowerArrangement(received.stems,ribbonColors[received.ribbon])
  assert.deepEqual(array(getLeaves(other)),array(getLeaves(sample)))
  assert.notDeepEqual(getLeaves(other).attributes.color.array,getLeaves(sample).attributes.color.array)
  for(const [i,k] of mix.entries()){
    assert.equal(other.children[i].name,names[k])
    assert.ok(other.children[i].position.equals(sample.children[i].position))
    assert.ok(other.children[i].quaternion.equals(sample.children[i].quaternion))
  }
})
