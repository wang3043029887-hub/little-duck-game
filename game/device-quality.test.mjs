import test from 'node:test'
import assert from 'node:assert/strict'
import {createQuality,qualityKey} from './device-quality.mjs'

function fixture({scene='town',cap=2,w=390,h=844,dpr=3,coarse=true,mode='auto',blocked=false}={}){
  let listeners=0
  function events(props={}){
    const handlers=new Map()
    return Object.assign(props,{
      addEventListener(k,f){if(!handlers.has(k))handlers.set(k,new Set());handlers.get(k).add(f);listeners++},
      removeEventListener(k,f){if(handlers.get(k)?.delete(f))listeners--},
      emit(k,props={}){for(const f of handlers.get(k)??[])f(props)}
    })
  }
  const doc=events({hidden:false})
  const view=events({document:doc,innerWidth:w,innerHeight:h,devicePixelRatio:dpr,
    matchMedia:q=>({matches:coarse&&q.includes('coarse')}),
    localStorage:{getItem(k){assert.equal(k,'little-duck-quality-v1');if(blocked)throw Error();return mode}}
  })
  doc.defaultView=view
  const canvas=events({ownerDocument:doc,dataset:{}})
  const calls=[]
  const q=createQuality({domElement:canvas,setPixelRatio:value=>calls.push(value)},scene)
  let now=0
  function run(ms,dt=16){
    const end=now+ms
    while(now<end){now+=dt;q.tick(now)}
  }
  q.resize(cap)
  q.tick(now)
  return {view,doc,canvas,q,calls,run,mode:v=>{mode=v},get listeners(){return listeners},
    get ratio(){return calls.at(-1)},get level(){return +canvas.dataset.qualityLevel},
    select(detail){view.emit('heya-quality',{detail});run(16)}}
}

test('高 DPR 竖屏和横屏遵守预算，四个场景清晰模式保留原上限',()=>{
  for(const [scene,cap] of [['town',2],['wild',1.6],['manor',1.6],['hammer',1.55]]){
    const m=fixture({scene,cap})
    assert.equal(m.ratio,1.35)
    assert.ok(Math.floor(390*m.ratio)*Math.floor(844*m.ratio)<=600000)
    assert.equal(m.canvas.dataset.qualityScene,scene)
    Object.assign(m.view,{innerWidth:844,innerHeight:390})
    for(let i=0;i<10;i++)m.q.resize(cap)
    assert.deepEqual(m.calls,[1.35])
    m.select('clear')
    m.run(9000,60)
    assert.equal(m.ratio,cap)
    m.select('eco')
    m.run(10000)
    assert.equal(m.ratio,.9)
    m.select('auto')
    assert.equal(m.ratio,1.35)
    assert.equal(m.level,0)
  }
})

test('自动模式保留桌面原始比例，DPR 和庄园轻量上限可动态变化',()=>{
  const m=fixture({w:1440,h:900,coarse:false})
  m.run(12000,66)
  assert.deepEqual(m.calls,[2])
  m.view.devicePixelRatio=1.25
  m.q.resize(1.6)
  assert.equal(m.ratio,1.25)
  m.q.resize(1)
  m.select('clear')
  assert.equal(m.ratio,1)
  m.view.devicePixelRatio=.8
  m.q.resize(1)
  m.select('auto')
  m.select('eco')
  assert.equal(m.ratio,.8)
})

test('持续负载逐档下降，稳定中段保档，输入中不回升，空闲逐档恢复',()=>{
  const m=fixture()
  m.run(2000,40)
  assert.equal(m.level,0)
  m.run(1000,40)
  assert.equal(m.level,1)
  m.run(7000,25)
  assert.equal(m.level,1)
  m.run(10000,60)
  assert.equal(m.level,2)
  m.view.emit('keydown',{code:'ArrowUp'})
  m.run(8000)
  m.view.emit('keyup',{code:'ArrowUp'})
  m.view.emit('pointerdown',{pointerId:1})
  m.run(8000)
  assert.equal(m.level,2)
  m.view.emit('pointercancel',{pointerId:1})
  m.run(4500)
  assert.equal(m.level,2)
  m.run(2000)
  assert.equal(m.level,1)
  m.run(6500)
  assert.deepEqual(m.calls,[1.35,1.1,.9,1.1,1.35])
})

test('着色器卡顿、停帧、切换标签和恢复不会算作持续慢帧',()=>{
  const m=fixture()
  for(let i=0;i<10;i++){m.run(960);m.run(360,360)}
  m.run(1500,50)
  m.run(7000,7000)
  m.run(1400,50)
  m.doc.hidden=true
  m.doc.emit('visibilitychange')
  m.run(15000,100)
  m.doc.hidden=false
  m.doc.emit('visibilitychange')
  m.run(1700,50)
  m.run(4500)
  assert.deepEqual(m.calls,[1.35])
})

test('持续每帧超过半秒仍能降档，WebGL 暂时丢失期间不升档',()=>{
  const m=fixture()
  m.run(8000,850)
  assert.equal(m.level,1)
  m.canvas.emit('webglcontextlost')
  m.run(14000)
  assert.equal(m.level,1)
  m.canvas.emit('webglcontextrestored')
  m.run(6800)
  assert.deepEqual(m.calls,[1.35,1.1,1.35])
})

test('设置在下一次绘制时应用，支持跨标签、清空、旧值和不可写存储',()=>{
  const m=fixture({mode:'legacy'})
  assert.equal(m.canvas.dataset.qualityMode,'auto')
  m.view.emit('storage',{key:'unrelated',newValue:'eco'})
  m.run(16)
  assert.equal(m.ratio,1.35)
  m.view.emit('storage',{key:qualityKey,newValue:'clear'})
  assert.equal(m.ratio,1.35)
  m.run(16)
  assert.equal(m.ratio,2)
  m.mode(null)
  m.view.emit('storage',{key:null})
  m.run(16)
  assert.equal(m.ratio,1.35)
  m.mode('eco')
  m.select()
  assert.equal(m.ratio,.9)
  m.select({mode:'auto'})
  assert.equal(m.ratio,1.35)
  const n=fixture({blocked:true})
  assert.equal(n.ratio,1.35)
  n.select('clear')
  assert.equal(n.ratio,2)
})

test('往返缓存保留控制器，离开或销毁后停止响应并解除所有监听',()=>{
  const m=fixture()
  m.view.emit('pagehide',{persisted:true})
  m.mode('eco')
  m.view.emit('pageshow',{persisted:true})
  m.run(16)
  assert.equal(m.ratio,.9)
  assert.ok(m.listeners>0)
  m.view.emit('pagehide',{persisted:false})
  m.q.dispose()
  m.select('clear')
  m.q.resize(1.6)
  assert.equal(m.listeners,0)
  assert.equal(m.ratio,.9)
})
