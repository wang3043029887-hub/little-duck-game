import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {distantIndices} from '../game/street-mesh.mjs'

const names=['meadow-arch','town/flower-cart','town/post-office','town/florist','town/bakery','town/duck-home','town/bench','town/mailbox','town/pastry-case','town/streetlamp']
function model(name){
 const array=fs.readFileSync(new URL('../game/assets/'+name+'.glb',import.meta.url))
 const size=array.readUInt32LE(12)
 const gltf=JSON.parse(array.toString('utf8',20,20+size))
 const get=i=>{
  const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView]
  const Type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType]
  if(v.byteStride)throw Error(name+' stride')
  return new Type(array.buffer,array.byteOffset+28+size+(v.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC2:2,VEC3:3}[a.type]))
 }
 const p=gltf.meshes[0].primitives[0],a=p.attributes,h=gltf.accessors[a.POSITION]
 return {indices:get(p.indices),pos:get(a.POSITION),uv:get(a.TEXCOORD_0),norm:get(a.NORMAL),span:Math.max(...h.max.map((m,i)=>m-h.min[i]))}
}

function edges(indices,count){
 const map=new Map()
 let bad=0
 for(let i=0;i<indices.length;i++){
  const a=indices[i],b=indices[i%3===2?i-2:i+1]
  if(a===b||a>=count)bad++
  const key=Math.min(a,b)*count+Math.max(a,b)
  map.set(key,(map.get(key)||0)+1)
 }
 const bounds=[]
 const many=[]
 for(const [k,n] of map)if(n===1)bounds.push(k);else if(n>2)many.push(k)
 return {bad,many:many.sort((x,y)=>x-y),bounds:bounds.sort((x,y)=>x-y)}
}

for(const name of names)test('Distance mesh preserves all open seams, material edges and source data in '+name,()=>{
 const source=model(name),vertices=source.pos.length/3
 const old=source.indices.slice(),low=distantIndices(source)
 assert.deepEqual(old,source.indices)
 assert.equal(low.length%3,0)
 assert(low.length>0&&low.length<old.length*.8)
 assert.equal(low.constructor,old.constructor)
 const expected=edges(old,vertices)
 const actual=edges(low,vertices)
 assert.equal(actual.bad,0)
 assert.deepEqual(actual.many,expected.many)
 assert.deepEqual(actual.bounds,expected.bounds)
})
test('A small, open piece of trim keeps all four border vertices even when the edges are very short',()=>{
 const indices=new Uint16Array([0,1,2,1,3,2])
 const pos=new Float32Array([0,0,0,1,0,0,0,1,0,1,1,0])
 const uv=new Float32Array([0,0,.01,0,0,.01,.01,.01])
 const norm=new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1])
 assert.deepEqual(distantIndices({indices,pos,norm,uv,span:1000}),indices)
})
