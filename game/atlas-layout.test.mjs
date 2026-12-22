import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {W,H,stops,plot,roadX,roadY,pinPosition,track,route} from './atlas-layout.mjs'
import {places} from './town-life.mjs'
import {gateZ,bend} from './gate-path.mjs'

const overlap=(a,b)=>a.x<b.x+b.w&&a.y<b.y+b.h&&a.x+a.w>b.x&&a.y+a.h>b.y
const areas=places.map(p=>plot(p.id))
test('七个地点在图内，地点、标题与关闭区分别留白',()=>{
  assert.deepEqual(Object.keys(stops).sort(),places.map(p=>p.id).sort())
  const regions=[...areas,{x:13,y:12,w:131,h:68},{x:400,y:5,w:76,h:72}]
  regions.forEach((rect,i)=>{
    assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.w<=W&&rect.y+rect.h<=H)
    for(const other of regions.slice(i+1))assert.ok(!overlap(rect,other))
  })
})
test('地图上每个地标只绘制一个对应的模型，点击区包含模型和标签',()=>{
  const css=readFileSync(new URL('./town-atlas.css',import.meta.url),'utf8')
  assert.match(css,/grid-template-rows:minmax\(0,1fr\) 24%/)
  for(const [width,height] of [[1055,1261],[1280,720],[390,844],[320,568],[667,320],[854,390]]){
    const size=Math.min(572,width*.94,height*.82)
    const scale=(size-16)/W
    for(const p of places){
      const r=plot(p.id)
      assert.ok(Math.min(r.w,r.h)*scale>35)
      const isGate=p.id==='gate'
      const art={...r,w:r.w*(isGate?.52:1),h:r.h*(isGate?1:.73)}
      const sign={...r,x:r.x+r.w*(isGate?.55:0),y:r.y+r.h*(isGate?0:.76),
        w:r.w*(isGate?.45:1),h:r.h*(isGate?.36:.24)}
      assert.ok(!overlap(art,sign))
      assert.ok(sign.h*scale>=12)
    }
  }
})
test('沿街两侧与拱门前的定位点不会盖住任何地点，路线能连接所有设施',()=>{
  let y=-1
  for(let z=gateZ;z<=13;z+=.1){
    assert.ok(roadY(z)>=y)
    y=roadY(z)
    for(const side of [-3.34,0,3.34]){
      const p={x:bend(z)+side,z},at=pinPosition(p)
      assert.ok(Math.abs(at.x-roadX(z))<=11)
      const duck={x:at.x-18,y:at.y-23,w:36,h:43}
      assert.ok(!areas.some(r=>overlap(r,duck)))
    }
  }
  for(const p of places){
    assert.equal(roadY(p.z),stops[p.id].dock)
    assert.ok(route(p,p).startsWith('M'))
    assert.doesNotMatch(route(p,p),/NaN|undefined/)
  }
  assert.doesNotMatch(track(gateZ,13),/NaN/)
})
