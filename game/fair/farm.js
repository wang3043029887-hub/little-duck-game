import {createFair} from './hub.js'
import {relay} from './relay.mjs'
import {icon} from '../manor/icons.js'
import {toast,sound} from '../manor/feedback.js'

export function farmFair(api){
 const canPlay=()=>api.mode==='farm'&&!api.net?.connected&&!api.farm.planning&&!api.photo.active
 const available=()=>canPlay()&&!api.ui?.opened
 const hub=createFair({
  zone:'farm',
  canOpen:available,canPause:available,
  leave(){api.save();return true},
  freeze(on){api.reset();if(on)api.farm.stop()},
  sfx:key=>sound(({off:'no',on:'pop',buy:'finish'})[key]||key),
  world({tier,meter,end}){
   if(!canPlay())return
   const s=relay(tier)
   function draw(){
    meter.innerHTML=icon('sickle',27)+s.reaped+'/'+s.fields+
     (s.products?icon('mill',27)+s.milled+'/'+s.products:'')
    meter.setAttribute('aria-label','收获 '+s.reaped+' / '+s.fields+'，领取成品 '+s.milled+' / '+s.products)
   }
   draw()
   return {count(job){
    if(!canPlay()||!s.count(job))return
    draw()
    if(s.done){
     api.farm.stop()
     if(api.ui.opened)api.ui.close()
     end(s.points)
    }
   },step(dt){s.tick(dt)}}
  }
 })
 const toggle=document.getElementById('fair-open')
 return {
  invite:hub.invite,
  seat(id){
   if(!canPlay()||hub.active)return
   if(api.ui.opened)api.ui.close()
   hub.offer(id)
  },
  busy(){
   if(!hub.active)return false
   toast('在丰收接力中，点暂停可退出本轮')
   return true
  },
  get open(){return hub.open},get active(){return hub.active},get run(){return hub.run},
  tick(dt){
   const hide=!canPlay()||!!hub.active
   if(toggle.hidden!==hide)toggle.hidden=hide
   hub.run?.step(dt)
  }
 }
}
