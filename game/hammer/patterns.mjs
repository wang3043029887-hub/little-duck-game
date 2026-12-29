// X/Z are ground coordinates. Warnings and damage share the exact footprint,
// including the empty middle of a wave and the rounded ends of a charge.
export const radius=8.6
export const len=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function face(x,z,defaultX=0,defaultZ=1){
 const d=Math.hypot(x,z)
 return d<.00001?{x:defaultX,z:defaultZ}:{x:x/d,z:z/d}
}
export function across(a,b){
 const d=face(b.x-a.x,b.z-a.z)
 return {x:d.z,z:-d.x}
}
export function keep(p,edge=radius-p.r){
 const d=Math.hypot(p.x,p.z)
 if(d>edge){p.x*=edge/d;p.z*=edge/d}
 return p
}
export function inside(h,p,margin=0){
 const x=p.x-h.x,z=p.z-h.z,r=h.r+margin
 if(h.type==='line'){
  const a=clamp(x*h.dx+z*h.dz,0,h.length)
  return Math.hypot(x-h.dx*a,z-h.dz*a)<=r
 }
 if(h.type==='wave')return Math.abs(Math.hypot(x,z)-h.front)<=r
 return Math.hypot(x,z)<=r
}
export const names={rush:'冲锋',double:'二连冲',pound:'震地',quake:'冲击波',pinch:'双钳',claws:'夹击',
 bloom:'花绽',vine:'藤路',tide:'错潮',surge:'浪珠',axes:'十字星轨',orbit:'环星',
 seeds:'栗雨',rain:'落星',fan:'月羽',ripple:'双重波',shot:'蜜弹',jab:'顶撞',drill:'练习'}
export function plan(move,enemy,player,tell,round){
 const x=enemy.x,z=enemy.z,d=face(player.x-x,player.z-z)
 const out=[]
 function disk(cx,cz,r,delay=0,wind=.79){
  out.push({type:'disk',x:cx,z:cz,r,delay:delay*tell,wind:wind*tell})
 }
 function stripe(cx,cz,dx,dz,r,delay=0,wind=.85,charge=false){
  const dot=cx*dx+cz*dz
  const bound=radius-(charge?enemy.r:.03)
  let reach=Math.max(0,-dot+Math.sqrt(Math.max(0,dot*dot+bound**2-cx**2-cz**2)))
  if(charge&&!enemy.boss)reach=Math.min(reach,len(enemy,player)+1.75)
  out.push({type:'line',x:cx,z:cz,r,dx,dz,length:reach,charge,delay:delay*tell,wind:wind*tell})
 }
 function wave(delay){
  out.push({type:'wave',x,z,r:.29,front:.42,speed:6.2+round*.4,delay:delay*tell,wind:.72*tell})
 }
 // A chord is clipped to the arena, including at the far side of a dodge.
 function chord(cx,cz,dx,dz,r,delay=0,wind=.88){
  const along=cx*dx+cz*dz,perp=cx*dz-cz*dx
  const bound=radius-.03
  if(Math.abs(perp)>=bound)return
  const back=along+Math.sqrt(bound*bound-perp*perp)
  stripe(cx-back*dx,cz-back*dz,dx,dz,r,delay,wind)
 }
 switch(move){
  case 'bloom':{
   // The centre goes first. Stepping back into it avoids the petals.
   disk(player.x,player.z,1.24,0,.92)
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3+.37*round
    const cx=player.x+2.44*Math.sin(a),cz=player.z+2.44*Math.cos(a)
    if(Math.hypot(cx,cz)<radius+.68)disk(cx,cz,1.02,.61,.86)
   }
   break
  }
  case 'vine':{
   const n=Math.min(7,Math.ceil(len(enemy,player)/1.34)+2)
   for(let i=0;i<n;i++){
    const step=.5+i*1.34,cx=x+d.x*step,cz=z+d.z*step
    if(Math.hypot(cx,cz)>radius+.19)break
    disk(cx,cz,1.02,i*.145,.69)
   }
   break
  }
  case 'tide':
   for(let row=0;row<2;row++)for(let j=-1;j<=1;j++){
    const offset=2.66*j+(row?(round?-1.33:1.33):0)
    chord(player.x+d.z*offset,player.z-d.x*offset,d.x,d.z,.61,row*.76,.89)
   }
   break
  case 'surge':
   wave(0)
   disk(player.x,player.z,1.32,.61,.85);out.at(-1).follow=true
   break
  case 'axes':
   for(let i=0;i<4;i++){
    const a=i*Math.PI/4+round*.28
    chord(player.x,player.z,Math.cos(a),Math.sin(a),.61,i%2*.77,.91)
   }
   break
  case 'orbit':
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3+round*.351
    const cx=x+Math.sin(a)*2.36,cz=z+Math.cos(a)*2.36
    if(Math.hypot(cx,cz)<radius+.42)disk(cx,cz,1.18,(i%2)*.405,.72)
   }
   disk(x,z,1.62,.83,.76)
   break
  case 'jab':disk(x+d.x*.71,z+d.z*.71,1.1,0,.62);break
  case 'shot':disk(player.x,player.z,1.13,0,.96);break
  case 'pound':disk(x,z,3.03,0,.91);break
  case 'rush':case 'double':
   stripe(x,z,d.x,d.z,enemy.boss?Math.min(.91,enemy.r):.57,0,enemy.boss?.84:.74,true)
   break
  case 'ripple':wave(1.16);wave(0);break
  case 'quake':wave(0);break
  case 'seeds':
   disk(player.x,player.z,1.43)
   for(let i=0;i<4;i++){
    const a=i*Math.PI*.5+round*.84
    const p=keep({x:player.x+2.85*Math.sin(a),z:player.z+2.85*Math.cos(a)},radius-.6)
    disk(p.x,p.z,1.17,.4)
   }
   break
  case 'rain':
   // Subsequent targets are sampled once when their own warnings appear.
   for(let j=0;j<3+round;j++){
    disk(player.x,player.z,1.24,j*.45,.81)
    out.at(-1).follow=true
   }
   break
  case 'claws':case 'pinch':{
   const side=across(enemy,player)
   for(const s of [-1,1]){
    const px=player.x+s*.87*side.x,pz=player.z+s*.87*side.z
    const along=px*d.x+pz*d.z
    const back=along+Math.sqrt(Math.max(0,radius*radius-(px*d.z-pz*d.x)**2))
    stripe(px-back*d.x,pz-back*d.z,d.x,d.z,.94)
   }
   if(move==='claws')disk(x,z,2.46,.66)
   break
  }
  case 'fan':
   for(const a of [-.71,0,.71]){
    const c=Math.cos(a),s=Math.sin(a)
    stripe(x,z,d.x*c+d.z*s,d.z*c-d.x*s,.6,0,.96)
   }
   break
 }
 return out
}
