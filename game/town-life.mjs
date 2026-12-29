import {bend,gateZ,localGate} from './gate-path.mjs'
import {validDesign,creams} from './cake-design.mjs'
export const shortPlace={boutique:'衣铺',home:'小窝',bench:'长椅',bakery:'烘焙',florist:'花房',post:'邮局',gate:'草坪'}

// A door's X is measured from the centre of the winding street, like a click target.
export const places = [
  {id:'boutique',name:'蝴蝶结衣铺',x:-3.22,z:0},
  {id:'home',name:'小鸭的家',x:3.22,z:-1.8,model:'duck-home'},
  {id:'bench',name:'蜂蜜长椅',x:-3.22,z:-6.8},
  {id:'bakery',name:'麦芽烘焙屋',x:3.22,z:-8.6,model:'bakery'},
  {id:'florist',name:'芽芽花房',x:-3.22,z:-13.6,model:'florist'},
  {id:'post',name:'风铃邮局',x:3.22,z:-22.2,model:'post-office'},
  {id:'gate',name:'草坪',x:0,z:gateZ}
]
export function nearby(doors,{x,z}){
  return doors.find(door=>door.id==='gate' ? localGate(x,z).depth<=3.25 :
    Math.hypot(x-bend(door.z)-door.x,z-door.z)<1.24)
}
export const flavors = [
  {name:'蜂蜜',sponge:0xed9b44,cream:0xfff2ce,mix:0xffdb89},
  {name:'草莓',sponge:0xe79874,cream:0xffc5ce,mix:0xffb3a2},
  {name:'可可',sponge:0x904a35,cream:0xd69976,mix:0xb5744d}
]
export const toppings = ['草莓','蓝莓','奶油','小雏菊','小鸭','桃花糖','风铃糖','小鱼糖']
export const blooms = ['雏菊','郁金香','风铃草']
export const ribbons = ['珊瑚红','湖水绿','蜂蜜黄','晴空蓝']
export const ribbonColors = [0xe4595e,0x339b8b,0xe89e2b,0x579ae3]
export const neighbors = [
  {name:'小兔绒绒',mark:'蝴蝶结',place:'衣铺',note:'今天给最后一颗扣子也缝上了。',cake:'我把蛋糕切成小小的两块，\n给晚一点下班的刺猬也留了一块。',flowers:'花束放在了试衣镜旁边。\n客人们都想要一条花朵色的裙子。'},
  {name:'小熊麦麦',mark:'麦穗',place:'风车旁',note:'山坡上的风，吹了一整天。',cake:'我坐在风车底下，慢慢吃完了。\n最后一口，刚好配上今天的晚霞。',flowers:'花儿在窗台上轻轻摇。\n明天第一袋新磨的面粉，给你留着。'},
  {name:'小猫梨梨',mark:'小鱼',place:'小桥边',note:'今天的小河亮晶晶的。',cake:'原来等鱼上钩的时候，\n也能过一个甜甜的下午。',flowers:'我把花插进了蓝色的小水壶。\n连岸边的蝴蝶都跟着我回了家。'}
]
export const messages=['今天也辛苦啦！','想把好心情分给你。','下次一起去散步吧！']
// Preferences are clues, never a gate. Every existing gift is still welcome.
export const wishes=[
  {flavor:1,stem:1,hello:'我今天缝了一条小裙子，颜色像草莓。你喜欢什么颜色呀？'},
  {flavor:0,stem:0,hello:'我把新磨的面粉送到了烘焙屋。猜猜我最爱哪种蛋糕？'},
  {flavor:2,stem:2,hello:'桥边的风铃草开了。等会儿要不要一起去看鱼？'}
]
export function favorite(to,gift){
  const w=wishes[to]
  return !!w&&(gift.type==='cake'?gift.flavor===w.flavor:gift.stems.includes(w.stem))
}
export function memoryLine({to,gift}){
  if(gift.type==='flowers'){
    if(favorite(to,gift))return ['那枝郁金香，正像一条小裙子。','我把雏菊画在了面粉袋上。','风铃草的颜色，和河水一样好看。'][to]
    return '那条'+ribbons[gift.ribbon]+'丝带，我还留着呢。'
  }
  if(favorite(to,gift))return ['我最爱草莓味，你怎么知道的？','蜂蜜和新麦子，果然是绝配！','可可蛋糕的香味，连小鱼都闻到了。'][to]
  if(gift.placed.length)return '蛋糕上的'+toppings[gift.placed[0].kind]+'，我留到了最后。'
  return flavors[gift.flavor].name+'蛋糕的香气，到现在还记得。'
}
export const lifeKey='little-duck-town-life-v1'
export const maxToppings=16, maxBlooms=7
const validIndex=(i,list)=>Number.isInteger(i)&&i>=0&&i<list.length
export function canPlace(placed,{kind,x,z}){
  return placed.length<maxToppings && Number.isFinite(x) && Number.isFinite(z) &&
    validIndex(kind,toppings) && x*x+z*z<=.86**2+1e-6 &&
    placed.every(p=>Math.hypot(p.x-x,p.z-z)>=.235)
}
export function validGift(g){
  if(!g || typeof g!=='object')return false
  if(g.type==='flowers')return validIndex(g.ribbon,ribbons) && Array.isArray(g.stems) &&
    g.stems.length>0 && g.stems.length<=maxBlooms && g.stems.every(i=>validIndex(i,blooms))
  if(g.type!=='cake'||!validIndex(g.flavor,flavors)||!Array.isArray(g.placed)||g.placed.length>maxToppings)return false
  return g.placed.every((p,i)=>p && canPlace(g.placed.slice(0,i),p))&&validDesign(g)
}
function validLetter(l){
  return l && validIndex(l.to,neighbors) && validIndex(l.msg,messages) && validGift(l.gift)
}
// Keep crafts separate from coins and equipment. Each item on the table is the
// latest of its kind. A letter keeps the exact finished design sent with it.
export function readLife(raw){
  let data
  try{data=JSON.parse(raw)}catch{}
  const state={cake:null,flowers:null,extras:[],letters:[],mat:0}
  for(const type of ['cake','flowers']){
    if(data?.[type]?.type===type && validGift(data[type]))state[type]=data[type]
  }
  if(Array.isArray(data?.letters))state.letters=data.letters.filter(validLetter).slice(0,24)
  if(Array.isArray(data?.extras))state.extras=data.extras.filter(validGift).slice(0,24)
  if([0,1,2,3].includes(data?.mat))state.mat=data.mat
  return state
}
export function finishGift(state,gift){
  if(!validGift(gift))return false
  if(state[gift.type])state.extras=[state[gift.type],...state.extras].slice(0,24)
  state[gift.type]=structuredClone(gift)
  return true
}
export function deliver(state,type,to,msg){
  if(!['flowers','cake'].includes(type)||!state[type])return null
  const letter={to,msg,gift:state[type]}
  if(!validLetter(letter))return null
  state.letters=[letter,...state.letters].slice(0,24)
  const idx=state.extras.findIndex(g=>g.type===type)
  state[type]=idx<0?null:state.extras.splice(idx,1)[0]
  return letter
}
export function giftName(gift){
  if(gift.type==='cake')return gift.layers&&gift.cream!==undefined?
    gift.layers+' 层'+flavors[gift.flavor].name+'蛋糕 · '+creams[gift.cream].name+'奶油':
    flavors[gift.flavor].name+'小蛋糕'
  return gift.stems.every(i=>i===gift.stems[0])?blooms[gift.stems[0]]+'花束':'缤纷花束'
}
export function cycleGift(state,type){
  if(!['cake','flowers'].includes(type)||!state[type])return false
  const idx=state.extras.findIndex(g=>g.type===type)
  if(idx<0)return false
  state.extras.push(state[type])
  state[type]=state.extras.splice(idx,1)[0]
  return true
}
