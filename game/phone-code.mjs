// This card encodes only the address of our private IPv4 game server.
// QR version 3, byte mode, level M: 44 payload codewords and 26 parity bytes.
export function phoneAddress(origin){
 try{
  const url=new URL(origin)
  if(url.protocol!=='http:'||url.username||url.password)return null
  const parts=url.hostname.split('.')
  if(parts.length!==4||!parts.every(s=>/^\d{1,3}$/.test(s)&&Number(s)<256))return null
  const [a,b]=parts.map(Number)
  if(a!==10&&!(a===172&&b>=16&&b<=31)&&!(a===192&&b===168))return null
  return url.origin+'/phone.html'
 }catch{return null}
}

const size=29
function multiply(x,y){
 let result=0
 while(y){
  if(y&1)result^=x
  x=(x<<1)^((x&128)?0x11d:0)
  y>>=1
 }
 return result
}
function words(value){
 const bytes=new TextEncoder().encode(value)
 if(bytes.length>42)throw Error('请使用启动器给出的本机地址')
 const payload=[0x40|bytes.length>>4]
 let last=bytes.length<<4
 for(const b of bytes){payload.push((last&240)|b>>4);last=b<<4}
 payload.push(last&240)
 for(let i=0;payload.length<44;i++)payload.push(i%2?17:236)
 let poly=[1]
 for(let i=0,r=1;i<26;i++,r=multiply(r,2)){
  const result=[...poly,0]
  for(let j=0;j<poly.length;j++)result[j+1]^=multiply(poly[j],r)
  poly=result
 }
 const parity=Array(26).fill(0)
 for(const b of payload){
  const top=parity.shift()^b
  parity.push(0)
  for(let i=0;i<26;i++)parity[i]^=multiply(top,poly[i+1])
 }
 return payload.concat(parity)
}
const masks=[
 (x,y)=>(x+y)%2===0,(_,y)=>y%2===0,x=>x%3===0,(x,y)=>(x+y)%3===0,
 (x,y)=>(Math.floor(y/2)+Math.floor(x/3))%2===0,
 (x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>(x*y%3+(x+y)%2)%2===0
]
function render(data,mask){
 const m=Array.from({length:size},()=>Array(size).fill(-1))
 const mark=(x,y,v)=>{if(x>=0&&y>=0&&x<size&&y<size)m[y][x]=Number(v)}
 for(const [col,row] of [[3,3],[size-4,3],[3,size-4],[22,22]]){
  const align=col===22,side=align?2:4
  for(let j=-side;j<=side;j++)for(let i=-side;i<=side;i++){
   const d=Math.max(Math.abs(i),Math.abs(j))
   mark(col+i,row+j,align?d!==1:d!==4&&d!==2)
  }
 }
 for(let i=8;i<size-8;i++){
  mark(6,i,i%2===0)
  mark(i,6,i%2===0)
 }
 const format=[0x5412,0x5125,0x5e7c,0x5b4b,0x45f9,0x40ce,0x4f97,0x4aa0][mask]
 for(let i=0;i<15;i++){
  const bit=format>>i&1
  mark(8,i<6?i:i<8?i+1:size-15+i,bit)
  mark(i<8?size-1-i:i===8?7:14-i,8,bit)
 }
 mark(8,size-8,1)
 let index=0,up=true
 for(let right=size-1;right>0;right-=2,up=!up){
  if(right===6)right--
  for(let row=0;row<size;row++){
   const y=up?size-1-row:row
   for(let x=right;x>=right-1;x--){
    if(m[y][x]!==-1)continue
    const v=(data[index>>3]>>(7-index%8))&1
    mark(x,y,v^Number(masks[mask](x,y)))
    index++
   }
  }
 }
 return m
}
function cost(m){
 let points=0,count=0
 for(let y=0;y<size;y++){
  for(const line of [m[y],m.map(row=>row[y])]){
   const s=line.join('')
   for(const match of s.matchAll(/1{5,}|0{5,}/g))points+=match[0].length-2
   for(const _ of s.matchAll(/(?=10111010000|00001011101)/g))points+=40
  }
  for(let x=0;x<size;x++){
   const v=m[y][x]
   count+=v
   if(x&&y&&m[y-1][x]===v&&m[y][x-1]===v&&m[y-1][x-1]===v)points+=3
  }
 }
 return points+10*Math.floor(Math.abs(count*20/(size*size)-10))
}
export function phoneCode(origin){
 const link=phoneAddress(origin)
 if(!link)return null
 const data=words(link)
 let best=Infinity,modules
 for(let id=0;id<8;id++){
  const matrix=render(data,id),score=cost(matrix)
  if(score<best){best=score;modules=matrix}
 }
 return {link,modules}
}
export function showPhoneCode(svg,origin){
 const code=phoneCode(origin)
 if(!code)return null
 const path=document.createElementNS('http://www.w3.org/2000/svg','path')
 const commands=[]
 code.modules.forEach((row,y)=>row.forEach((v,x)=>{if(v)commands.push('M'+(x+4)+' '+(y+4)+'h1v1h-1z')}))
 path.setAttribute('d',commands.join(''))
 svg.setAttribute('viewBox','0 0 37 37')
 svg.setAttribute('shape-rendering','crispEdges')
 svg.replaceChildren(path)
 return code.link
}
