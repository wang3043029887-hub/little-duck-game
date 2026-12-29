import {allDone} from './outing.mjs'

// All frames share one slot. The preview is never serialized in a save.
export const eyewear=[
  ['kitten','奶油猫耳',2,'#fff0c9'],
  ['whisker','桃心胡须',2,'#ffa499'],
  ['tabby','橘猫趴趴',2,'#78a1c2'],
  ['milk','奶糖红结',2,'#ffebcd'],
  ['peach','蜜桃花瓣',2,'#f89680'],
  ['duckpin','黄鸭金扣',1,'#b46e37'],
  ['prism','流光一体镜',3,'#24303c'],
  ['amber','琥珀双片',2,'#d08236'],
  ['wings','羽翼墨镜',3,'#7b2557']
].map(([id,name,price,color])=>({id,name,price,color,slot:'eyes',owned:id+'Owned',on:id+'On',frame:true}))

// Keep the two historical wallet keys so outfits also survive older saves.
export const rack=[
  ...eyewear,
  {id:'bow',name:'黑缎蝴蝶结',slot:'bow',price:3,owned:'bowOwned',on:'bowOn',color:'#2c2533'},
  {id:'specs',name:'可可圆框眼镜',slot:'eyes',price:3,owned:'owned',on:'wearing',color:'#63363c'},
  {id:'poppy',name:'莓果蝴蝶结',slot:'bow',price:2,owned:'poppyOwned',on:'poppyOn',color:'#e94659'},
  {id:'daisy',name:'雏菊发卡',slot:'flower',price:2,owned:'daisyOwned',on:'daisyOn'},
  {id:'mint',name:'薄荷圆框眼镜',slot:'eyes',price:2,owned:'mintOwned',on:'mintOn',color:'#218f87'},
  {id:'star',name:'晨星发夹',slot:'star'}
]
export const article=id=>rack.find(item=>item.id===id)
export function owns(item,wallet,book){
  return item.id==='star'?allDone(book):wallet[item.owned]===true
}
export function rails(wallet,book){
  return {
    store:rack.filter(item=>item.price&&!owns(item,wallet,book)),
    closet:rack.filter(item=>owns(item,wallet,book))
  }
}
export function isWorn(item,wallet,book){
  return owns(item,wallet,book)&&(item.id==='star'?book.star:wallet[item.on]===true)
}
export function outfit(wallet,book,preview){
  const trying=article(preview)
  const trial=trying?.price&&!owns(trying,wallet,book)?trying:null
  return rack.filter(item=>trial?.slot===item.slot?trial===item:isWorn(item,wallet,book)).map(item=>item.id)
}
export function toggleWear(id,wallet,book){
  const item=article(id)
  if(!item||!owns(item,wallet,book))return false
  if(id==='star'){book.star=!book.star;return true}
  const enabled=!isWorn(item,wallet,book)
  for(const other of rack)if(other.slot===item.slot)wallet[other.on]=other===item&&enabled
  return true
}
export function purchase(id,wallet,book){
  const item=article(id)
  if(!item?.price||owns(item,wallet,book)||!Number.isSafeInteger(wallet.coins)||wallet.coins<item.price)return false
  wallet.coins-=item.price
  wallet[item.owned]=true
  wallet[item.on]=false
  return toggleWear(id,wallet,book)
}

// Outfit cards hold IDs only. Reading one can never unlock an item or
// purchase a trial. A legacy wallet simply has three empty slots.
export function lookAt(wallet,book,index){
  if(!Number.isInteger(index)||index<0||index>2)return null
  const ids=wallet.looks?.[index]
  if(!Array.isArray(ids)||ids.length>4)return null
  const slots=new Set()
  for(const id of ids){
    const item=article(id)
    if(!item||!owns(item,wallet,book)||slots.has(item.slot))return null
    slots.add(item.slot)
  }
  return [...ids]
}
export function saveLook(wallet,book,index){
  if(!Number.isInteger(index)||index<0||index>2)return false
  const looks=Array.from({length:3},(_,i)=>lookAt(wallet,book,i))
  looks[index]=outfit(wallet,book)
  wallet.looks=looks
  return true
}
export function wearLook(wallet,book,index){
  const ids=lookAt(wallet,book,index)
  if(!ids)return false
  for(const item of rack){
    if(item.id==='star')book.star=ids.includes('star')
    else if(owns(item,wallet,book))wallet[item.on]=ids.includes(item.id)
  }
  return true
}
