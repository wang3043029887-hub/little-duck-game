import test from 'node:test'
import assert from 'node:assert/strict'
import {measureFrames} from './phone-check.mjs'
import {phoneAddress,phoneCode} from './phone-code.mjs'
const canvas={width:777,height:498,dataset:{qualityMode:'auto',qualityLevel:'1'}}
test('LAN card encodes only the current local phone landing route, never a room credential',()=>{
 for(const base of ['http://192.168.255.253:52993','http://172.16.1.1:52993','http://10.1.10.1:5199']){
  const {link,modules}=phoneCode(base+'/hammer.html?code=123456#secret')
  assert.equal(link,base+'/phone.html')
  assert.equal(modules.length,29)
  assert(modules.every(row=>row.length===29&&row.every(p=>p===0||p===1)))
  assert.equal(modules[0].slice(0,8).join(''),'11111110')
 }
 for(const host of ['http://127.0.0.1:52992','http://0.0.0.0','http://localhost','http://172.32.200.1',
  'http://192.169.2.1','http://192.168.2.1.invalid','file:///phone.html','http://u:p@10.0.0.5','http://10.1.1.555','xyz']){
  assert.equal(phoneAddress(host),null)
  assert.equal(phoneCode(host),null)
 }
})
test('Startup time and background pauses never become slow frames, actual resize is recorded',()=>{
 const m=measureFrames({warmup:50,duration:100})
 assert(m.next(302,canvas).warming)
 m.next(355,canvas)
 m.next(399,canvas)
 m.reset()
 assert(m.next(12000,canvas).warming)
 let result
 for(let i=0;i<=5;i++)result=m.next(12050+i*20,{...canvas,width:i<3?777:590})
 assert(result.done)
 const {p95,avg,frames,slow,w,changes,level}=result.stats
 assert.deepEqual({p95,avg,frames,slow,w,changes,level},{p95:20,avg:50,frames:5,slow:0,w:590,changes:1,level:1})
 assert.equal(m.next(15000,canvas),undefined)
})
test('Visible stalls lower measured frame rate and count as slow frames',()=>{
 const m=measureFrames({warmup:0,duration:1000})
 for(const t of [0,0,20,40,60])m.next(t,canvas)
 const result=m.next(1000,canvas).stats
 assert.equal(result.avg,4)
 assert.equal(result.slow,1)
 assert.equal(result.p95,940)
})
