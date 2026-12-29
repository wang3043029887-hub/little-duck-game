import {shuffled} from './rules.mjs'

const range=n=>Array.from({length:n},(_,i)=>i)
const withControls=(state,controls)=>Object.defineProperties(state,Object.getOwnPropertyDescriptors(controls))
export const swatches=['bow','spectacles','wreath','shell','heart','flower','crown','star','berry','cherry']
export function makePairs(tier,random=Math.random){
 const count=[3,6,8][tier],kinds=shuffled(swatches,random).slice(0,count)
 const s={cards:shuffled([...kinds,...kinds],random),turned:[],matched:new Set(),combos:0,best:0,turns:0,delay:0}
 return withControls(s,{
  get done(){return s.matched.size===s.cards.length},
  get points(){return Math.max(10,100*count-15*(s.turns-count)+10*s.best)},
  tap(i){
   if(!s.cards[i]||s.delay||s.turned.includes(i)||s.matched.has(i))return
   s.turned.push(i)
   if(s.turned.length===1)return 'flip'
   s.turns++
   if(s.cards[s.turned[0]]!==s.cards[i]){
    s.delay=.89;s.combos=0;return 'miss'
   }
   s.best=Math.max(++s.combos,s.best)
   for(const j of s.turned)s.matched.add(j)
   s.turned=[]
   return 'pair'
  },
  tick(dt){
   if(!s.delay)return
   s.delay=Math.max(0,s.delay-dt)
   if(!s.delay){s.turned=[];return true}
  }
 })
}

// N,E,S,W are the four bits. Build the planted garden first, then independently
// turn its pieces. Fixed root and flower ends are never rotated.
export const ends=[1,2,4,8]
export const spin=(mask,n=1)=>{
 n=(n%4+4)%4
 return ((mask<<n)|(mask>>(4-n)))&15
}
export const neighbor=(i,d,n)=>{
 const j=i+[-n,1,n,-1][d]
 return j>=0&&j<n*n&&(!(d%2)||Math.floor(j/n)===Math.floor(i/n))?j:-1
}
export function wetTiles(tiles,n,start){
 const wet=new Set([start])
 for(const i of wet)for(let d=0;d<4;d++){
  const j=neighbor(i,d,n)
  if(j>=0&&(tiles[i]&ends[d])&&(tiles[j]&ends[(d+2)%4]))wet.add(j)
 }
 return wet
}
function waterTree(n,wanted,random){
 const root=(n>>1)*n
 function plant(random){
  const grid=range(n*n).map(()=>0),seen=new Set(),order=[]
  function visit(i){
   seen.add(i);order.push(i)
   for(const d of shuffled(range(4),random)){
    const j=neighbor(i,d,n)
    if(j===-1||seen.has(j))continue
    grid[i]|=ends[d];grid[j]|=ends[(d+2)%4];visit(j)
   }
  }
  visit(root)
  const tips=order.filter(i=>i!==root&&ends.includes(grid[i]))
  return {root,grid,tips,order}
 }
 // The fallback keeps generation bounded even for a constant random function.
 let seed=13
 for(let k=0;k<160;k++){
  const t=plant(k<22?random:()=>((seed=seed*16807%2147483647)/2147483647))
  if(t.tips.length===wanted)return t
 }
 throw Error('No matching garden')
}
export function makePipes(tier,random=Math.random){
 const n=tier+3,{root,grid,tips,order}=waterTree(n,tier+2,random)
 const locked=i=>root===i||tips.includes(i)||grid[i]===15
 const adjustable=order.filter(i=>!locked(i))
 const s={n,root,tips,answer:grid,moves:0,helps:0,history:[]}
 s.tiles=grid.map((a,i)=>locked(i)?a:spin(a,Math.floor(random()*4)))
 function refresh(){s.wet=wetTiles(s.tiles,n,root)}
 refresh()
 // Never present a solved board. Choose a guaranteed disconnect close to the source.
 const first=adjustable[0]
 for(let k=0;k<4&&(tips.every(i=>s.wet.has(i))||s.tiles[first]===grid[first]);k++){
  s.tiles[first]=spin(s.tiles[first]);refresh()
 }
 if(tips.every(i=>s.wet.has(i))){
  const i=adjustable.find(i=>ends.some((_,d)=>neighbor(i,d,n)===root))
  if(i!=null){s.tiles[i]=spin(grid[i],2);if(s.tiles[i]===grid[i])s.tiles[i]=spin(grid[i]);refresh()}
 }
 const changes=adjustable.filter(i=>s.tiles[i]!==grid[i])
 for(const i of adjustable)if(changes.length<n-1&&!changes.includes(i)){
  s.tiles[i]=spin(grid[i]);changes.push(i)
 }
 refresh()
 if(tips.every(i=>s.wet.has(i)))for(const i of adjustable){
  const d=ends.findIndex((_,d)=>neighbor(i,d,n)===root)
  if(d>=0&&(grid[i]&ends[d])){
   while(s.tiles[i]&ends[d])s.tiles[i]=spin(s.tiles[i])
   refresh();break
  }
 }
 return withControls(s,{
  locked,
  get count(){return tips.filter(i=>s.wet.has(i)).length},
  get done(){return s.count===tips.length},
  get points(){return Math.max(10,n*200-s.moves*5-s.helps*20)},
  turn(i,dir=1){
   if(!Number.isInteger(i)||!grid[i]||locked(i)||s.done||Math.abs(dir)!==1)return false
   s.history.push([i,s.tiles[i]])
   s.tiles[i]=spin(s.tiles[i],dir);s.moves++;refresh();return true
  },
  undo(){
   if(!s.history.length||s.done)return false
   const [i,v]=s.history.pop()
   s.tiles[i]=v;refresh();return true
  },
  clue(){s.helps++;return adjustable.find(i=>s.tiles[i]!==grid[i])}
 })
}

// Each letter describes one box in a completed drawer. Mirroring the compartment,
// reordering its contents and turning each piece yields a fresh, solvable tray.
const layouts=[
 ['aab/acb/ccb','aab/cbb/ccd','aab/acc/ddc','abb/acc/adc'],
 ['aabb/accb/dcee/ddde','aabb/caab/ccdd/eeed','aaab/ccbb/cdde/ceee','aabb/aabd/ccdd/ceed'],
 ['aabbb/acdbe/ccdde/ffgee/fgggh','aaabb/acbbi/ccddi/effdg/eeffg','aabbb/cadbe/ccdde/fcgge/ffggh','aabcc/dabbc/ddeef/ggeff/ghhhf']
]
export const normal=shape=>{
 const x=Math.min(...shape.map(p=>p[0])),z=Math.min(...shape.map(p=>p[1]))
 return shape.map(([a,b])=>[a-x,b-z]).sort(([a,b],[x,z])=>b-z||a-x)
}
export const rotated=shape=>normal(shape.map(([x,z])=>[-z,x]))
export const like=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function makeDrawer(tier,random=Math.random){
 const n=tier+3,rows=shuffled(layouts[tier],random)[0].split('/')
 const groups=new Map(),invert=random()<.5,flip=random()<.5
 rows.forEach((row,z)=>[...row].forEach((key,x)=>{
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push([invert?n-1-x:x,flip?n-1-z:z])
 }))
 const pieces=shuffled([...groups.values()],random).map((pts,i)=>{
  const answer=normal(pts),x=Math.min(...pts.map(p=>p[0])),z=Math.min(...pts.map(p=>p[1]))
  let cells=answer
  for(let k=Math.floor(random()*4);k>0;k--)cells=rotated(cells)
  return {i,answer,x,z,cells,at:null}
 })
 const s={pieces,n,pick:0,board:range(n*n).map(()=>-1),moves:0,helps:0,history:[]}
 const snap=()=>s.history.push({pick:s.pick,pieces:pieces.map(({cells,at})=>({cells,at}))})
 const refresh=()=>{
  s.board.fill(-1)
  for(const p of pieces)if(p.at)for(const [x,z] of p.cells)s.board[(p.at[1]+z)*n+p.at[0]+x]=p.i
 }
 function fits(p,x,z){
  return Number.isInteger(x)&&Number.isInteger(z)&&p.cells.every(([a,b])=>x+a>=0&&x+a<n&&z+b>=0&&z+b<n&&[-1,p.i].includes(s.board[(z+b)*n+x+a]))
 }
 return withControls(s,{
  get done(){return s.board.every(i=>i>=0)},
  get count(){return pieces.filter(p=>p.at).length},
  get points(){return Math.max(10,n*190-s.moves*6-s.helps*40)},
  fits,
  select(i){if(!pieces[i])return false;s.pick=i;return true},
  place(x,z){
   const p=pieces[s.pick]
   if(!p||!fits(p,x,z)||s.done)return false
   snap();p.at=[x,z];refresh();s.moves++
   s.pick=pieces.find(q=>!q.at)?.i??-1
   return true
  },
  take(i){
   if(!pieces[i]?.at||s.done)return false
   snap();pieces[i].at=null;s.pick=i;refresh();return true
  },
  rotate(){
   const p=pieces[s.pick]
   if(!p||s.done)return
   snap();p.at=null;p.cells=rotated(p.cells);refresh()
  },
  undo(){
   if(!s.history.length||s.done)return false
   const old=s.history.pop();s.pick=old.pick
   pieces.forEach((p,i)=>Object.assign(p,old.pieces[i]))
   refresh();return true
  },
  // Clear only boxes blocking the example, so a hint never creates an overlap.
  clue(){
   const p=pieces.find(q=>!q.at||q.x!==q.at[0]||q.z!==q.at[1]||!like(q.cells,q.answer))
   if(!p||s.done)return
   snap();s.helps++
   for(const [x,z] of p.answer){
    const j=s.board[(z+p.z)*n+x+p.x]
    if(j>=0)pieces[j].at=null
   }
   s.pick=p.i;p.at=null;p.cells=p.answer
   refresh();return [p.x,p.z]
  }
 })
}
