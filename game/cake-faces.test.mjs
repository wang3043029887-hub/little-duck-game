import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {freshCake,completeCake,pipingStroke,wreath,canPipe,validDesign,wallPoint,sidePoint,pipePose,wrap,faceOf,cakeHistory,resizeCake,clearOfPipes,tips,creams,layerHeight,surfaceHeight,maxPipes} from './cake-design.mjs'
import {finishGift,validGift,readLife,deliver} from './town-life.mjs'
import {readDraft} from './town-drafts.mjs'
import {readBook} from './outing.mjs'
const three=new URL('./vendor/three.module.min.js',import.meta.url).href
registerHooks({resolve(id,ctx,next){return id==='three'?{url:three,shortCircuit:true}:next(id,ctx)}})
const T=await import('three')
const {puff}=await import('./town-icing.js')
const {cake:makeModel}=await import('./town-crafts.js')
const tau=Math.PI*2
const approx=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b)
const fruits=[{kind:4,x:0,z:.48},{kind:2,x:.3,z:0},{kind:0,x:0,z:.85}]
function filled(kind=1,layers=3){
  const c={...freshCake(),layers,placed:structuredClone(fruits)}
  for(const face of ['top',...Array.from({length:layers},(_,i)=>i+1),'foot']){
    const ring=wreath(c,kind,c.piping.length%4,face)
    assert.ok(ring.length>13,face+': '+ring.length)
    c.piping.push(...ring)
  }
  return c
}
test('所有花嘴可以在三层侧面与最底边各裱完整一圈，草莓和小鸭只占自己的位置',()=>{
  for(let tip=0;tip<tips.length;tip++)for(let layers=1;layers<=3;layers++){
    const cake=filled(tip,layers)
    assert.ok(validGift(cake))
    assert.ok(cake.piping.length<maxPipes)
    assert.deepEqual(cake.placed,fruits)
    for(const face of ['foot',...Array.from({length:layers},(_,i)=>i+1)]){
      const ring=cake.piping.filter(p=>faceOf(p)===face)
      const angles=ring.map(p=>p.a).sort((a,b)=>a-b)
      angles.forEach((a,i)=>approx(wrap(angles[(i+1)%angles.length]-a),tau/angles.length))
      assert.equal(wreath(cake,tip,3,face).length,0)
    }
  }
})
test('顶层挤一笔穿过水果投影，两边继续落花，水果不移位',()=>{
  const c=freshCake(),sample=pipingStroke(0,3)
  c.placed.push({kind:4,x:0,z:0})
  const batch=[...sample({x:-.86,z:0}),...sample({x:.86,z:0})]
  for(const p of batch)if(canPipe(c,p))c.piping.push(p)
  assert.ok(c.piping.length>5&&c.piping.length<batch.length)
  assert.ok(c.piping.at(0).x<-.6&&c.piping.at(-1).x>.6&&validGift(c))
  assert.deepEqual(c.placed,[{kind:4,x:0,z:0}])
  const side={...c,piping:wreath(c,1,0,'foot')}
  assert.ok(clearOfPipes(side,{kind:0,x:0,z:.85}))
})
test('点击解析只选朝向玩家的墙面，倾斜、转盘、最底边都能定位',()=>{
  for(const yaw of [0,1.2,3.14,-2.71]){
    const x=Math.sin(yaw),z=Math.cos(yaw)
    const d={x:-x,y:0,z:-z}
    for(const [y,face] of [[.01,'foot'],[.18,1],[.43,2],[.77,3]]){
      const point=wallPoint({x:x*5,y,z:z*5},d,3)
      assert.equal(point.face,face)
      approx(wrap(point.a-yaw),0)
      approx(pipePose(point,3).y,face==='foot'?.052:y)
    }
  }
  assert.equal(wallPoint({x:0,y:0,z:4},{x:0,y:-1,z:0},3),null)
  assert.equal(wallPoint({x:2,y:0,z:4},{x:0,y:0,z:-1},3),null)
  assert.equal(wallPoint({x:0,y:1.8,z:4},{x:0,y:0,z:-1},3),null)
  const p=wallPoint({x:0,y:1.04,z:4},{x:0,y:-.2,z:-1},3)
  assert.equal(p.face,2)
})
test('绕背面 ±π 处接缝只走短弧，慢拖、快拖和手指抬起再落下花距一致',()=>{
  for(const f of [1,2,3,'foot'])for(let k=0;k<tips.length;k++){
    const start=Math.PI-.62,end=Math.PI+.65
    const run=n=>{
      const sample=pipingStroke(k,2),result=[]
      for(let i=0;i<=n;i++){
        const t=i/n
        const y=f==='foot'?.05:layerHeight*(f-1)+.13+t*.133
        result.push(...sample(sidePoint(start+(end-start)*t,y,f,3)))
      }
      assert.deepEqual(sample(null),[])
      assert.equal(sample(sidePoint(.7,.33,f,3)).length,1)
      return result
    }
    const slow=run(120),fast=run(1)
    assert.equal(fast.length,slow.length)
    assert.ok(slow.length>=6&&slow.length<14)
    slow.forEach((p,i)=>{
      approx(wrap(p.a-fast[i].a),0)
      if(f!=='foot')approx(p.v,fast[i].v)
      approx(p.turn,fast[i].turn)
    })
    assert.ok(validDesign({layers:3,placed:[],piping:slow}))
  }
})
test('奶油法线从正面向外，底边斜向上，顶面保持朝上，全部单体有实际厚度',()=>{
  for(let tip=0;tip<tips.length;tip++)for(let cream=0;cream<creams.length;cream++){
    const c=filled(tip)
    for(const piece of c.piping){
      const mesh=puff({...piece,cream},3)
      const p=pipePose(piece,3)
      const norm=new T.Vector3(0,1,0).applyQuaternion(mesh.quaternion)
      approx(mesh.position.x,p.x)
      approx(mesh.position.y,p.y-surfaceHeight(3))
      approx(mesh.position.z,p.z)
      approx(norm.y,Math.cos(p.tilt))
      if(piece.face)assert.ok(norm.x*p.x+norm.z*p.z>.7)
      if(piece.face==='foot')assert.ok(norm.y>.5&&norm.y<.88)
    }
  }
})
test('减少层数不丢奶油，冲突回退，顶面和底边独立，撤销和重做保留位置',()=>{
  const c={...freshCake(),layers:3}
  c.piping=[...wreath(c,0,3,3),...wreath(c,1,2,'foot')]
  const before=structuredClone(c),h=cakeHistory()
  h.keep(c)
  assert.ok(resizeCake(c,2))
  assert.equal(c.piping.length,before.piping.length)
  assert.ok(validGift(c))
  assert.deepEqual(h.back(c),before)
  assert.deepEqual(h.forward(before),c)
  const dense=filled(2)
  const intact=structuredClone(dense)
  const ok=resizeCake(dense,1)
  if(!ok)assert.deepEqual(dense,intact)
  assert.equal(dense.piping.length,intact.piping.length)
  assert.ok(validGift(dense))
})
test('重开草稿、撤回、完成、陈列、送礼与回信，三维花色、方位完全一致',async t=>{
  // Only shadow canvas and stand loading need browser facilities. The cake,
  // decorations, materials and complete world transforms are real Three.js.
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
  })})}
  t.after(()=>{delete globalThis.document})
  const {models}=await import('./town-models.js')
  const stand=models['cake-stand']
  models['cake-stand']={...stand,file:null}
  t.after(()=>{models['cake-stand']=stand})
  const c=filled(0)
  c.rotation=-2.15
  const tools={mode:'pipe',top:false,tip:2,shade:3,face:'foot',yaw:c.rotation,before:{...c,piping:c.piping.filter(p=>p.face!=='foot')}}
  const draft=readDraft('bakery',JSON.stringify({work:c,mix:1,step:'cake',kind:0,tools}),readBook(null))
  assert.deepEqual(draft.work,c)
  assert.deepEqual(draft.tools,tools)
  const history=cakeHistory(draft.tools)
  const prev=history.back(c)
  assert.ok(prev.piping.length<c.piping.length)
  assert.deepEqual(history.forward(prev),c)
  const life=readLife(null)
  assert.ok(finishGift(life,c))
  const home=readLife(JSON.stringify(life)).cake
  assert.deepEqual(home,c)
  assert.ok(deliver(life,'cake',0,2))
  const letter=readLife(JSON.stringify(life)).letters[0].gift
  assert.deepEqual(letter,c)
  const signature=data=>{
    const model=makeModel(data)
    model.group.updateMatrixWorld(true)
    const result=[]
    model.group.traverse(m=>{
      if(m.userData.layer==='piping')result.push([m.material.color.getHex(),...m.matrixWorld.elements])
    })
    assert.equal(result.length,data.piping.length)
    return result
  }
  assert.deepEqual(signature(letter),signature(home))
  assert.deepEqual(signature(c),signature(home))
})
test('旧顶面存档、无工具草稿照常使用，拦截损坏的层高、角度和位置',()=>{
  const old={type:'cake',placed:[],flavor:1,piping:[{kind:0,turn:0,cream:1,x:.7,z:0}]}
  assert.ok(validGift(old)&&validGift(completeCake(old)))
  const p={kind:0,turn:0,cream:1,face:2,a:1,v:.4}
  for(const bad of [{face:3},{face:0},{face:'3'},{face:1.5},{v:-.1},{v:1.1},{a:NaN},{a:4},{face:'base'},{face:null},{cream:-1}]){
    assert.equal(validGift({...old,piping:[{...p,...bad}]}),false)
  }
  assert.equal(validGift({...old,rotation:999}),false)
  assert.equal(validGift({...old,piping:[p,p]}),false)
  const test=readDraft('bakery',JSON.stringify({work:old,mix:1,step:'cake',kind:4,tools:{mode:'pipe',top:true,tip:1,shade:0,face:3,yaw:9}}),readBook(null))
  assert.equal(test.tools.face,undefined)
  assert.equal(test.tools.yaw,undefined)
})
test('完整版 2026.12.16.2 的侧花、底边、工具和撤销快照不丢失，也能继续挤花',()=>{
  const old={...freshCake(),layers:3}
  for(let band=0;band<=3;band++){
    const r=band===0?1.079:.993
    for(let i=0;i<28;i++){
      const a=i*tau/28
      old.piping.push({kind:2,cream:band,turn:Math.PI/2,band,x:r*Math.sin(a),z:r*Math.cos(a),offset:band===0?0:-.046})
    }
  }
  assert.ok(validGift(old))
  assert.equal(faceOf(old.piping[0]),'foot')
  assert.equal(faceOf(old.piping.at(-1)),3)
  approx(pipePose(old.piping[0],3).tilt,.39)
  approx(pipePose(old.piping[28],3).y,.094)
  const tools={mode:'pipe',top:false,tip:2,shade:3,band:0,turn:5,before:old}
  const d=readDraft('bakery',JSON.stringify({step:'cake',mix:1,work:old,tools}),readBook(null))
  const saved=JSON.parse(JSON.stringify(old))
  assert.deepEqual(d.work,saved)
  assert.deepEqual(d.tools.before,saved)
  assert.equal(d.tools.face,'foot')
  approx(d.tools.yaw,wrap(5))
  const home=readLife(JSON.stringify({cake:old,extras:[old],letters:[{gift:old,to:1,msg:0}]}))
  assert.deepEqual(home.cake,saved)
  assert.deepEqual(home.extras[0],saved)
  assert.deepEqual(home.letters[0].gift,saved)
  const more=wreath(d.work,0,1,'top')
  assert.equal(more.length,tips[0].count)
  d.work.piping.push(...more)
  assert.ok(validGift(d.work))
  for(const x of [{band:4},{band:null},{band:'1'},{z:8},{offset:1},{offset:.001},{face:'foot'}]){
    assert.equal(validGift({...old,piping:[{...old.piping[0],...x}]}),false)
  }
})
