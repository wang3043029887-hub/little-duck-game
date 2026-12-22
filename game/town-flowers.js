import * as T from 'three'

// Flowers face local +Z. The same closed, smoothly shaded surfaces are visible
// through a complete turn of the bouquet, including the undersides of the petals.
const {sin,cos,sqrt,pow,PI,abs}=Math
const tau=2*PI, V=(...xyz)=>new T.Vector3(...xyz)
const palette=new Map()
function colour(hex){
  if(!palette.has(hex))palette.set(hex,new T.Color(hex))
  return palette.get(hex)
}
const mix=(a,b,f)=>a.clone().lerp(b,T.MathUtils.clamp(f,0,1))
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:0})
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const ring=(a,r,z)=>V(cos(a)*r,sin(a)*r,z)

// Join consecutive oval sections with a welded seam and a single vertex
// at each tip. Winding is tangent around the section, then along the axis.
function sculpture(){
  const xyz=[],rgb=[],index=[]
  function point(p,c,shade=1){
    xyz.push(p.x,p.y,p.z)
    rgb.push(c.r*shade,c.g*shade,c.b*shade)
  }
  function loft(length,sides,sample,loop=false){
    const first=xyz.length/3
    let last
    for(let i=0;i<=length;i++){
      const tip=!loop&&(i===0||i===length),join=loop&&i===length
      const start=join?first:xyz.length/3,t=loop?i/length:.5-.5*cos(PI*i/length)
      if(!join)for(let j=0;j<(tip?1:sides);j++){
        const a=tau*j/sides
        sample(t,cos(a),sin(a),a,point)
      }
      if(i)for(let j=0;j<sides;j++){
        const next=(j+1)%sides
        const a=!loop&&i===1?last:last+j,b=!loop&&i===1?last:last+next
        const c=tip?start:start+j,d=tip?start:start+next
        if(loop||i>1)index.push(a,b,c)
        if(!tip)index.push(b,d,c)
      }
      last=start
    }
  }
  function mesh(name){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(index)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const m=new T.Mesh(g,paint)
    m.name=name
    return m
  }
  return {loft,mesh}
}
function ellipsoid(s,p,r,h,base,top,steps=6,sides=9){
  s.loft(steps,sides,(t,u,v,a,add)=>{
    const w=2*r*sqrt(t*(1-t))
    add(V(p.x+u*w,p.y+v*w,p.z+h*(2*t-1)),mix(base,top,t))
  })
}
function axisFrame(axis){
  const side=abs(axis.x)<.93?V(1,0,0):V(0,1,0)
  side.addScaledVector(axis,-side.dot(axis)).normalize()
  return [side,V().crossVectors(axis,side)]
}
function stalk(s,curve,radius,base,tip,steps=16,sides=10,shadeAt=null){
  // Carry the normal along the bend so the bell's hook never flips over.
  let u=axisFrame(curve.getTangent(0))[0],v,p,r,c
  s.loft(steps,sides,(t,x,y,a,add)=>{
    if(!a){
      const dir=curve.getTangent(t)
      u.addScaledVector(dir,-u.dot(dir)).normalize()
      v=V().crossVectors(dir,u)
      p=curve.getPoint(t)
      r=t===0||t===1?0:radius*(1-.23*t)
      c=shadeAt?shadeAt(t):mix(base,tip,ease(t,0,.84))
    }
    add(p.clone().addScaledVector(u,x*r).addScaledVector(v,y*r),c,.92+.08*x)
  })
}

// A ribbed green cup joins the corolla to the pedicel, even from behind.
function calyx(s,z,r,count,reach){
  const low=colour(0x417547),gold=colour(0x9db945)
  ellipsoid(s,V(0,0,z),r,.145,low,colour(0x7ba243),8,20)
  for(let i=0;i<count;i++){
    const angle=tau*i/count+.17
    s.loft(9,10,(t,u,v,a,add)=>{
      const w=pow(sin(PI*t),.78)*(1-.42*t)
      const b=angle+.21*t
      const pos=ring(b,r*.42+reach*t+.085*sin(PI*t),z-.063+.22*t-.065*sin(PI*t))
      pos.addScaledVector(ring(b+PI/2,1,0),u*w*.145)
      pos.z+=w*(.032*v+.037*u*u)
      add(pos,mix(low,gold,t),1-.15*u*u)
    })
  }
}

function daisy(s){
  calyx(s,-.119,.218,8,.365)
  // Shallow spoon-shaped rays with a recessed midrib and a soft tip notch.
  for(let layer=0;layer<2;layer++){
    const n=9
    for(let i=0;i<n;i++){
      const phase=i*2.399+layer
      const angle=tau*(i+(layer?.07:.56))/n+.015*sin(phase)
      const length=(layer?.836:.665)+.047*sin(phase+.6)
      const root=colour(layer?0xe3a74c:0xce9140)
      const tip=colour(layer?0xfff9ed:0xffedce)
      s.loft(16,18,(t,u,v,a,add)=>{
        const w=pow(sin(PI*t),.51)
        const x=(.16+length*t)*(layer?.329:.283)*pow(sin(PI*t),.493)*u
        const b=angle+.021*t*sin(phase)
        const z=(layer?.048:-.111)+.062*sin(PI*t)+(.103+.039*cos(phase))*t*t
          +w*(.054*v+.043*u*u-.011*cos(u*2*PI))+.09*x*cos(phase)
        const d=.16+length*t-.018*ease(t,.88,1)*Math.exp(-180*x*x)
        const pos=V(d*cos(b)-x*sin(b),d*sin(b)+x*cos(b),z)
        const c=mix(root,tip,ease(t,0,.62))
        add(pos,c,(layer?1:.848)*(1-.087*(1-v)-.052*w*cos(u*2*PI)))
      })
    }
  }
  const amber=colour(0xc67612),honey=colour(0xffb92d),lemon=colour(0xffdc62)
  ellipsoid(s,V(0,0,.086),.354,.203,amber,honey,12,28)
  // Packing florets on a golden-angle spiral gives an irregular domed disc.
  for(let i=0;i<55;i++){
    const r=.318*sqrt((i+.38)/55),b=i*2.399963
    const z=.079+.202*sqrt(1-(r/.354)**2)
    const top=mix(lemon,honey,r*2+.2*sin(i*1.7))
    ellipsoid(s,ring(b,r,z),.038+.003*cos(i),.031,mix(amber,honey,.29),top,5,7)
  }
}

function stamens(s,bell){
  const amber=colour(0xe48216),pollen=colour(0xffd254),tips=colour(0xffec9e)
  const n=bell?5:6,h=bell?.688:.615
  for(let i=0;i<n;i++){
    const a=tau*i/n+.36,b=a+.25
    const end=ring(b,bell?.23:.26,h-.07+.067*cos(3*i))
    const curl=new T.CubicBezierCurve3(ring(a,.1,-.54),ring(a,.19,-.1),ring(b,.115,h-.255),end)
    stalk(s,curl,bell?.025:.033,amber,tips,9,7)
    ellipsoid(s,end,.061,.095,amber,pollen,7,9)
  }
  const tip=V(.026,-.014,h+.094)
  stalk(s,new T.CubicBezierCurve3(V(0,0,-.6),V(0,0,0),V(-.05,0,.31),tip),
    bell?.04:.062,colour(bell?0xe3a64a:0x95af4a),tips,10)
  for(let i=0;i<3;i++)ellipsoid(s,ring(i*tau/3,.051,0).add(tip),.059,.064,honeyGold,tips)
}
const honeyGold=colour(0xe69a26)

function tulip(s){
  calyx(s,-.885,.216,5,.289)
  // Two offset whorls. Each petal wraps around the cup, thins at its
  // folded edge and curls outward near its own asymmetrical lip.
  for(let layer=0;layer<2;layer++){
    for(let i=0;i<3;i++){
      const b=tau*i/3+layer*PI/3+.23,phase=i*1.83+layer
      const root=colour(layer?0xf49158:0xd64758)
      const core=colour(layer?0xf34661:0xe7436a)
      const tip=colour(layer?0xff9a98:0xff888b)
      s.loft(28,24,(t,u,v,a,add)=>{
        const w=sqrt((1-pow(1-t,14))*(1-pow(t,4)))
        const turn=b+.105*t+.023*sin(phase)*t+u*w*1.012
        const edge=ease(abs(u),.64,1)*w
        const lip=ease(t,.72,1)
        // Both layers follow a common height envelope. Varying the petal
        // lengths without changing this radius keeps inner tips inside.
        const q=(1-layer*.062+.016*cos(phase))*t-.041*u*w*t+.025*lip*sin(2*turn)
        const belly=sqrt(1-pow(Math.max(0,1-q/.46),2.3))
        const neck=ease(q,.46,1)
        const r=.099+(.506+.114*layer)*belly-.163*neck+.067*ease(q,.86,1)
          +.016*edge-.036*w*v+.007*w*cos(u*PI*4)
        const pos=ring(turn,r,1.95*q-.949)
        const c=mix(mix(root,core,ease(t,.025,.52)),tip,.88*ease(t,.46,1))
        c.lerp(colour(0xffcfaa),.35*edge+.15*lip)
        add(pos,c,(.85+.15*layer+.106*lip)*(1-.05*v+.055*w*cos(u*PI*4)))
      })
    }
  }
  stamens(s,false)
}

function bellflower(s){
  calyx(s,-.76,.217,5,.282)
  // One continuous bell wall. Follow the outside up to a five-pointed,
  // rolled rim, curl over the rounded edge and return down the throat.
  const ink=colour(0x553da5),blue=colour(0x8066d3),lilac=colour(0xb796ee)
  const pearl=colour(0xf1dfff)
  s.loft(44,100,(t,x,y,a,add)=>{
    const outer=t<=.5
    const lift=sin(PI*t)
    const wave=.5+.5*cos(5*a+.32*lift)
    const lobe=pow(wave,1.7)
    const lip=ease(lift,.58,1)
    const angle=PI*.5*T.MathUtils.clamp(cos(PI*t)*2.91,-1,1)
    const side=sin(angle),edge=cos(angle)
    const r=(.484*sqrt(lift)+.158*sin(PI*lift)+lip*(.258+.192*lobe)
      +.039*wave*sin(PI*lift)+.043*side*sqrt(lift))
    const z=-.834+1.31*lift+lip*(.259*lobe-.102)+.046*edge-.023*side
    const body=mix(outer?blue:ink,lilac,.71*lift+.23*wave)
    body.lerp(pearl,.17*lip+.56*edge)
    add(V(r*x,r*y,z),body,.814+.2*wave+.05*cos(10*a+.4*lift))
  })
  stamens(s,true)
}

// Cache only the three immutable heads. The table can dispose every rebuilt
// stem and bow without invalidating copies in the other rooms.
const heads=[]
const sculptHead=[daisy,tulip,bellflower]
const names=['daisy','tulip','bellflower']
function head(kind){
  if(!heads[kind]){
    const s=sculpture()
    sculptHead[kind](s)
    const m=s.mesh(names[kind])
    m.userData.sharedTownModel=true
    heads[kind]=m
  }
  return heads[kind].clone()
}

function blade(s,root,offset,kind,width,bend,twist,tone){
  const lime=colour(0xbed76a)
  const dark=colour([0x3c6e43,0x307350,0x356749][kind])
  const green=colour([0x83b452,0x67b27b,0x7cba6a][kind])
  const end=root.clone().add(offset)
  const from=root.clone().addScaledVector(offset,.34)
  const near=root.clone().addScaledVector(offset,.68)
  from.y+=.02
  near.y+=bend
  near.z+=.096
  const path=new T.CubicBezierCurve3(root,from,near,end)
  let centre,side,face,w,c
  s.loft(26,24,(t,u,v,a,add)=>{
    if(!a){
      centre=path.getPoint(t)
      const dir=path.getTangent(t)
      side=dir.clone().cross(V(0,.48,1)).normalize().applyAxisAngle(dir,(t-.34)*twist)
      face=V().crossVectors(side,dir)
      w=pow(sin(PI*t),kind===1?.713:.917)*(1.28-.56*t)
      c=mix(dark,green,.15+.85*ease(t,0,.92)).lerp(lime,t*t*.51)
    }
    const rib=Math.exp(-46*u*u)
    const vein=pow(.5+.5*cos(PI*9*(t-.178*abs(u))),5)*w
    const pos=centre.clone().addScaledVector(side,width*w*u*(1+.023*vein))
    pos.addScaledVector(face,w*(.043*u*u-.022*v+.014*rib+.004*vein))
    add(pos,mix(c,lime,.48*rib+.205*vein),tone*(1-.084*v-.095*u))
  })
}

// [x, y, z, scale, roll]. High flowers sit behind the low front pair.
// The outer flowers fan away from the centre. Keep the first flower
// centred in a one-stem arrangement, including the duck's default vase.
const slots=[
  [.012,2.128,.112,1,.075],
  [-.657,1.933,-.088,.971,-.21],
  [.658,2.041,-.017,.948,.262],
  [-.35,1.607,.481,.924,-.427],
  [.353,1.636,.44,.958,.292],
  [-.323,2.519,-.43,.918,.417],
  [.385,2.376,-.482,.974,-.143]
]
function arrange(i,count,kind){
  let [x,y,z,scale,roll]=slots[i]
  if(count===1){x=kind===2?.094:.03;y=2.048;z=.026;scale=1.174}
  if(count===2){x=i===0?.31:-.355;y=i===0?2.16:1.885;scale*=1.082}
  if(count===3){x*=.98;y+=i===0?.123:-.045;scale*=1.028}
  if(count===4&&i===3)x=-.114
  if(count<6&&count>=3&&i<3)y+=.033
  const sign=x<0?-1:1
  const axis=[
    V(.81*x+.048,.387+.246*sin(3.84*i-.42),1),
    V(.355*x+sign*.062,1,.113+.11*cos(i*1.7)),
    V(x*.747-.077,-.464-.146*sin(2.67*i+.41),1)
  ][kind].normalize()
  const radius=[.354,.351,.378][kind]*scale
  const flower=head(kind)
  flower.position.set(x,y,z)
  const [right,up]=axisFrame(axis)
  flower.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,axis))
  flower.rotateZ(roll+.233*i)
  flower.scale.setScalar(radius)
  return {flower,axis,radius,sign}
}

function stem(s,part,i,kind,count){
  const {flower,axis,radius,sign}=part
  const {x,y,z}=flower.position
  const hook=kind===2
  const low=i===3||i===4,outer=i===1||i===2,back=i>=5
  // Separate the cut stems inside the measured 0.24 inner neck radius.
  // Fan out only above the ceramic lip at y=0.93.
  const neck=V(x*.191,.885,z*.253-.019)
  const foot=V(neck.x*.72,.562,neck.z*.72)
  const tip=flower.position.clone().addScaledVector(axis,-radius*[.133,.881,.777][kind])
  const lower=neck.clone().add(V(neck.x*.28,.216,neck.z*.29))
  const upper=tip.clone().addScaledVector(axis,hook?-.258:-.175)
  if(count===1){
    lower.x-=hook?.271:.12
    lower.y+=.096
    upper.x+=hook?-.22:.081
  }else{
    lower.x+=.052*sin(1.7*i+.9)
    upper.x-=.074*cos(2*i+.64)
  }
  if(hook){
    upper.y+=low?.085:.245
    upper.x+=outer?sign*.199:-sign*.084
    if(low||outer)upper.z+=.144
  }else if(kind===0)upper.y-=.197
  const curve=new T.CubicBezierCurve3(neck,lower,upper,tip)
  const bottom=new T.CubicBezierCurve3(foot,foot.clone().lerp(neck,.46),
    neck.clone().addScaledVector(V().subVectors(lower,neck),-.29),neck)
  const shade=colour(0x284633),olive=colour(0x568339)
  // Join the two tangential curves in one tube. Keep the darker section
  // below the rim and a continuous highlight all the way to the sepals.
  const path={
    getPoint:t=>t<.225?bottom.getPoint(t/.225):curve.getPoint((t-.225)/.775),
    getTangent:t=>t<.225?bottom.getTangent(t/.225):curve.getTangent((t-.225)/.775)
  }
  stalk(s,path,.031,shade,olive,30,12,t=>
    mix(mix(shade,olive,ease(t,.109,.362)),colour(0x92ac4f),ease(t,.31,.933)))

  // One tall lance or folded oval and a shorter leaf on the opposite side.
  const reach=count===1?.576:outer?.695:low?.473:.418
  const side=i===0&&count!==2?-1:sign
  const h=Math.min(y-.975,kind===1?.93:.83)*(count===2?.58:1)
  const p=curve.getPoint(outer?.145:.196)
  const extend=count===1?.439:outer?(hook?.36:.49):low?.454:back?.524:.75
  const leafZ=back?-.255:low&&kind===1?-.038:.064+z*.17
  blade(s,p,V(side*reach,h*extend,leafZ),kind,
    kind===1?.143:.129,outer&&hook?.128:outer||count===1?.244:.133,1.023*side,outer?1.093:.977)
  const q=curve.getPoint(low?.107:hook?.227:.314)
  const lift=count===1?(hook?.358:.626):low?.538:.386
  blade(s,q,V(-side*reach*.824,h*lift,i%2?.124:-.095),
    kind,kind===1?.121:.104,.091,-side*.895,.951)
  if(back){
    // Finer back leaves break up the gaps between the tall stems.
    blade(s,curve.getPoint(.346),V(side*.19,hook?.385:.473,-.366),
      kind,.106,.085,-side*.76,.9)
  }
}

// The fabric follows the narrow waist below the lip, leaving the ceramic
// flower relief visible between the two ribbon ends.
function bow(s,hex){
  const satin=colour(hex)
  const trim=mix(satin,colour(0xffebbb),.38)
  const centre=V(0,.767,.337)
  // A closed annulus around the neck, with the hollow mouth left clear.
  s.loft(52,20,(t,u,v,a,add)=>{
    const y=Math.sign(v)*pow(abs(v),.42)
    const r=.295+.021*y*y+.012*Math.sign(u)*pow(abs(u),.52)
    add(V(r*cos(tau*t),.763+.047*y,r*sin(tau*t)+.004),
      mix(satin,trim,ease(abs(y),.87,.99)),.87+.069*u)
  },true)
  for(const sign of [-1,1]){
    const loop=new T.CatmullRomCurve3([
      centre,V(.139*sign,.811,.392),V(.278*sign,.849,.337),
      V(.316*sign,.855,.264),V(.273*sign,.822,.224),
      V(.159*sign,.775,.259),centre
    ])
    let mid,w,n
    s.loft(24,16,(t,u,v,a,add)=>{
      if(!a){
        mid=loop.getPoint(t)
        const tangent=loop.getTangent(t)
        w=V(0,1,0).addScaledVector(tangent,-tangent.y).normalize().applyAxisAngle(tangent,sign*(.25-.67*t))
        n=V().crossVectors(tangent,w)
      }
      const stretch=pow(sin(PI*t),.61)
      const p=mid.clone().addScaledVector(w,u*.106*stretch)
      p.addScaledVector(n,(.016*v+.025*(u*u-.5))*stretch)
      add(p,mix(satin,trim,ease(abs(u),.82,1)),.73+.36*sin(t*PI)+.09*v)
    })
    s.loft(18,16,(t,u,v,a,add)=>{
      const w=ease(t,0,.195)*(1-ease(t,.937,1))
      const x=sign*(.057+.159*t)+u*.064*w
      const y=.765-.201*t-.041*abs(u)*w*t*t
      const z=.339+.115*t-.037*sin(PI*t)+w*(.015*v-.014*u*u)
      add(V(x,y,z),mix(satin,trim,ease(abs(u),.78,1)),.86+.148*t)
    })
  }
  ellipsoid(s,V(0,.768,.383),.098,.079,satin,mix(satin,trim,.213),10,18)
  ellipsoid(s,V(0,.774,.451),.044,.031,colour(0xbf691b),colour(0xffda75),9,16)
}

export function flowerArrangement(stems,ribbonColour){
  const group=new T.Group()
  group.name='florist-arrangement'
  if(!stems.length)return group
  const details=sculpture()
  for(const [i,kind] of stems.entries()){
    const part=arrange(i,stems.length,kind)
    stem(details,part,i,kind,stems.length)
    group.add(part.flower)
  }
  if(ribbonColour!==undefined)bow(details,ribbonColour)
  group.add(details.mesh('foliage'))
  return group
}
