// All distances are world units. Negative Z is the far side of the wooden bridge.
export const stops = {
  lawn: {name:'午后草坪',x:.9,z:2.2},
  swing: {name:'花朵秋千',x:-4.9,z:-.8},
  bank: {name:'钓鱼湾',x:-3.5,z:-9.65},
  bridge: {name:'鸭鸭桥',x:.9,z:-11.78},
  grove: {name:'桃花谷',x:-18,z:-28},
  pool: {name:'听泉潭',x:19,z:-25.5},
  peak: {name:'风铃山',x:.9,z:-46}
}

const fork=[.9,-19], summit=[.9,-46]
const lines=[
  [[.9,2.2],[.9,-1],[.5,-4.6],[.9,-8.8],[.9,-11.78],[.9,-15],fork],
  [fork,[1.1,-21],[2.2,-25],[-.45,-32],[1.9,-39],summit],
  [fork,[-5,-20],[-10,-24],[-16,-25],[-18,-28],[-17,-33],[-12,-36],[-9,-41],[-5,-45],summit],
  [fork,[8,-20],[12,-23],[19,-25.5],[24,-26],[26,-31],[23,-37],[16,-39],[10,-44],summit]
]
export const paths=lines.map(points=>{
  const result=[points[0]]
  for(let i=0;i<points.length-1;i++){
    const a=points[i-1]||points[i], b=points[i], c=points[i+1], d=points[i+2]||c
    const steps=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*2)
    for(let j=1;j<=steps;j++){
      const t=j/steps
      result.push([0,1].map(k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])))))
    }
  }
  return result
})
const trail=paths.flat()
export function onTrail(x,z,r){
  return trail.some(([a,b])=>Math.abs(a-x)<r && (x-a)**2+(z-b)**2<r*r)
}
export const clamp=t=>Math.max(0,Math.min(1,t))
export function smooth(a,b,x){
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}

export function poolRadius(x,z){
  return Math.hypot((x-19)/5,(z+30.5)/3.9)
}
function hill(x,z,w,d){
  const t=Math.max(0,1-(x/w)**2-(z/d)**2)
  return t*t
}
export function elevation(x,z){
  // Level shoulders on both sides of the winding river and around the original park.
  const north=smooth(15,24,-z)
  const south=smooth(-8,2,z)*smooth(8,21,Math.max(Math.abs(x),z))
  if(!north&&!south)return -.045
  const rolling=1.28+.64*Math.sin(x*.17+z*.13)+.67*Math.cos(z*.27-x*.08)+.22*Math.sin(x*.41)
  if(south)return -.045+south*(rolling+4.6*hill(x+22,z-24,22,18)+5.8*hill(x-18,z-31,17,22))
  const ridge=8.1*hill(x-1,z+47,24,26)+3.8*hill(x+24,z+41,16,12)
    +5.5*hill(x-29,z+45,20,13)+4.5*hill(x+32,z+25,13,13)+3.5*hill(x-38,z+24,15,18)
  const rise=rolling*(.28+.72*smooth(4,22,Math.abs(x)))+ridge
  // The shallow pool is walkable. The spring above it rises continuously out of the hillside.
  const basin=1-smooth(.9,1.65,poolRadius(x,z))
  const spring=3.75*hill(x-19,z+36.3,6.4,5.5)*smooth(32.6,34.9,-z)
  return -.045+north*(rise*(1-basin)+basin*(.82+.29*smooth(.79,1.13,poolRadius(x,z)))+spring)
}

// Interpolate the exact two faces of each half-unit grid square, including the diagonal.
export function hillside(x,z){
  const a=Math.floor(2*x)*.5,b=Math.floor(2*z)*.5, u=2*(x-a),v=2*(z-b)
  const s=elevation(a+.5,b),t=elevation(a,b+.5)
  return u+v<=1 ? s*u+t*v+elevation(a,b)*(1-u-v) :
    s*(1-v)+t*(1-u)+elevation(a+.5,b+.5)*(u+v-1)
}

export function locationName(x,z){
  if(Math.hypot(x+4.9,z+2.1)<2.4)return stops.swing.name
  if(Math.hypot(x+3.5,z+9.65)<1.65)return stops.bank.name
  if(Math.abs(z+12)<3.4)return Math.abs(x-.9)<1.5?stops.bridge.name:'小鸭河'
  if(z>-12)return stops.lawn.name
  if((x+18)**2+(z+28)**2<92)return stops.grove.name
  if(poolRadius(x,z)<2.25)return stops.pool.name
  if((x-1)**2+(z+46)**2<78)return stops.peak.name
  return '山间小径'
}

export function makeWalks(center){
  const solids=[]
  function block(x,z,r){
    solids.push({x,z,r})
    costs=null
  }
  function slide(p){
    for(const {x,z,r} of solids){
      const dx=p.x-x, dz=p.z-z
      if(Math.abs(dx)>r || Math.abs(dz)>r)continue
      const d=Math.hypot(dx,dz)
      if(d<r){
        p.x=x+(d?dx/d:1)*r
        p.z=z+(d?dz/d:0)*r
      }
    }
  }
  // Routing uses the same bridge, trunks and boulders as manual movement.
  // Cache the central walking grid. Outside it the open banks lead back to the trails.
  const step=.5, left=-39,top=-55,width=161,height=159
  const point=k=>[left+step*(k%width),top+step*Math.floor(k/width)]
  const id=(x,z)=>Math.round((x-left)/step)+Math.round((z-top)/step)*width
  let costs
  function build(){
    costs=new Float32Array(width*height).fill(2.6)
    function paint(x,z,r,cost){
      const a=id(x,z),m=Math.ceil(r/step)
      for(let i=-m;i<=m;i++)for(let j=-m;j<=m;j++){
        const k=a+i*width+j
        if(k<0||k>=costs.length)continue
        const [u,v]=point(k)
        if((u-x)**2+(v-z)**2<r*r)costs[k]=Math.min(costs[k],cost)
      }
    }
    for(const [x,z] of trail){
      paint(x,z,1.12,1.25)
      paint(x,z,.47,1)
    }
    for(const {x,z,r} of solids)paint(x,z,r+.36,0)
    for(let k=0;k<costs.length;k++){
      const [x,z]=point(k)
      if(Math.abs(z-center(x))<2.81 && Math.abs(x-.9)>.35)costs[k]=0
    }
  }
  function route(p,stop){
    if(!costs)build()
    const x=Math.max(-37,Math.min(37,p.x)), z=Math.max(-53,Math.min(21,p.z))
    let start=id(x,z), best=Infinity
    if(!costs[start]){
      for(let k=0;k<costs.length;k++)if(costs[k]){
        const [a,b]=point(k)
        const d=(x-a)**2+(z-b)**2
        if(d<best){best=d;start=k}
      }
    }
    const end=id(stop.x,stop.z), prev=new Int32Array(costs.length).fill(-1)
    const dist=new Float64Array(costs.length).fill(Infinity)
    dist[start]=0
    const queue=[start]
    // Small eight-way grid with positive edge lengths. Prefer the flower-lined paths.
    for(let i=0;i<queue.length;i++){
      const k=queue[i]
      for(const u of [-1,0,1])for(const v of [-width,0,width]){
        const n=k+u+v
        if(!costs[n] || !costs[k+u] || !costs[k+v] || Math.abs(n%width-k%width)>1)continue
        const score=dist[k]+costs[n]*(u&&v?Math.SQRT2:1)
        if(score>=dist[n] || score>=dist[end])continue
        dist[n]=score
        prev[n]=k
        queue.push(n)
      }
    }
    if(!Number.isFinite(dist[end]))return []
    const waypoints=[]
    for(let k=end;k!==-1;k=prev[k])waypoints.push(point(k))
    waypoints.reverse()
    waypoints.push([stop.x,stop.z])
    return waypoints
  }
  return {block,slide,route}
}
