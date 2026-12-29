// Pockets between two shop fronts. Only the nearer lamp on the same side
// is replaced and can come back when a player clears a slot.
export const lots=[
 ['小窝前',1,1.6],['面包巷',1,-5.2],['长椅旁',-1,-10.2],['麦穗路',1,-12],
 ['花房外',-1,-17],['风铃街',1,-18.8],['邮局对街',-1,-23.8],['拱门边',1,-25.6]
].map(([name,side,z],index)=>({index,name,side,z}))
export const trinkets=[
 ['whirl','风车','花田风车',0],['tea','茶桌','草莓下午茶',2],['float','气球','云朵气球架',6],
 ['books','书屋','小兔借书亭',10],['soda','橘摊','橘子汽水摊',14],['spring','鸭泉','小鸭喷泉',20],
 ['luna','月灯','弯月许愿灯',27],['round','木马','森林旋转木马',34],['ferris','星轮','星光摩天轮',42]
].map(([id,title,name,need])=>({id,title,name,need}))
export const paints=[
 ['薄荷',0x32bca7,0x206c6d],['珊瑚',0xf9786a,0xb23846],['蜂蜜',0xffbf44,0xc76530],
 ['蓝莓',0x80b7fc,0x4852a3],['紫藤',0xbc91ed,0x854b94]
]
export const trinket=id=>trinkets.find(t=>t.id===id)
export const turns=8
export const sameLot=(a,b)=>a?.id===b?.id&&a?.paint===b?.paint&&a?.turn===b?.turn
const below=(n,end)=>Number.isInteger(n)&&n>=0&&n<end
export function readLot(item,stars){
 if(!(trinket(item?.id)?.need<=stars))return null
 return {id:item.id,paint:below(item.paint,paints.length)?item.paint:0,turn:below(item.turn,turns)?item.turn:0}
}
export function readLots(raw,stars){
 return lots.map(({index})=>raw===undefined&&index===1?{id:'whirl',paint:0,turn:0}:readLot(raw?.[index],stars))
}
// Store only edited locations. Concurrent scores or arrangements elsewhere
// survive a save. Refuse an overlapping edit until its owner has reloaded.
export function putLots(s,original,draft,stars){
 if(![original,draft].every(a=>Array.isArray(a)&&a.length===lots.length))return null
 const changed=lots.filter(({index:i})=>!sameLot(original[i],draft[i]))
 for(const {index:i} of changed){
  if(!sameLot(s.lots[i],original[i])&&!sameLot(s.lots[i],draft[i]))return null
  if(draft[i]!==null&&!sameLot(draft[i],readLot(draft[i],stars)))return null
 }
 for(const {index:i} of changed)s.lots[i]=readLot(draft[i],stars)
 // The original street stays an option. Entering it only hides the layout.
 if(s.scene==='classic'&&changed.length&&s.lots.some(Boolean))s.scene='flags'
 return true
}
