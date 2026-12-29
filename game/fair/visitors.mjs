// The best six small JPEGs live apart from progression and player inventories.
// Never trust an arbitrary URL or data type when loading a browser profile.
const shelf='little-duck-visitors-v1'
export const visitors=[
 ['pip','蓝雀','小窝门前','振翅',3.87,.19,1.001,.47,1.3],
 ['nut','松鼠','蜂蜜长椅','捧起松果',-4.135,-6.203,.536,.65,1.68],
 ['muffin','奶猫','面包柜顶','伸懒腰',4.35,-6.66,1.512,.57,1.83],
 ['buzz','蜜蜂','花房小车','悬停采蜜',-4.03,-11.66,1.62,.44,1.49],
 ['chestnut','刺猬','花房后巷','抬头闻花',-3.34,-15.29,.092,.412,1.36],
 ['hoot','小鸮','风铃邮筒','歪头',4.16,-20.26,1.463,.563,1.83]
].map(([id,name,place,pose,x,z,y,height,range],i)=>({id,name,place,pose,x,z,y,height,range,index:i}))
export const limit=(v,a,b)=>Math.max(a,Math.min(v,b))
export function rateShot(dx,dy,size,posing){
 if(![dx,dy,size].every(Number.isFinite))return {stars:0,note:'请对准小动物'}
 const d=Math.hypot(dx,dy)
 if(d>.164)return {stars:0,note:'点小动物，移到取景框中央'}
 if(size<.106)return {stars:0,note:'试着拉近一点'}
 if(size>.73)return {stars:0,note:'拉远一点，拍下全身'}
 if(d>.085)return {stars:1,note:'再往中间一点'}
 if(size<.34||size>.58)return {stars:1,note:size<.34?'再靠近一点':'拉远一点'}
 return posing?{stars:3,note:'精彩一瞬'}:{stars:2,note:'等一个特别动作'}
}
export const photoKey=v=>shelf+'-'+v.id
export function validShot(data){
 return [1,2,3].includes(data?.stars)&&typeof data?.jpg==='string'&&data.jpg.length<120000&&
  /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data.jpg)
}
export function bestShot(storage,v){
 try{
  const item=JSON.parse(storage().getItem(photoKey(v)))
  if(validShot(item))return {stars:item.stars,jpg:item.jpg}
 }catch{}
 return null
}
export function keepShot(storage,v,stars,jpg){
 if(!visitors.includes(v)||!validShot({stars,jpg}))return 'failed'
 const prev=bestShot(storage,v)
 if(prev&&prev.stars>=stars)return 'kept'
 try{
  storage().setItem(photoKey(v),JSON.stringify({stars,jpg}))
  return prev?'improved':'new'
 }catch{return 'failed'}
}
