import * as T from 'three'
import {sculpture,colour,mix} from './town-sculpture.js'
import {layerHeight,surfaceHeight} from './cake-design.mjs'

// Each kind is one closed, vertex-coloured ornament. The local seat is y = 0.
// Keep the original footprints so old cakes and their hit targets still agree.
const {sin,cos,sqrt,PI,abs,pow}=Math,tau=2*PI
const V=(...p)=>new T.Vector3(...p),sides=[-1,1]
const turn=(x,y=0,z=0)=>new T.Euler(x,y,z,'YXZ')
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const oval=t=>2*sqrt(t*(1-t))
const light=colour(0xfff9e8),gold=colour(0xffbe43),honey=colour(0xca6923)
const cocoa=colour(0x321e29),ink=colour(0x180f1c)

function bead(s,p,w,h,d,base,tip,rows=6,around=10,rotation){
  s.loft(rows,around,(t,u,v,a,add)=>{
    const r=oval(t),q=V(v*r*w,(2*t-1)*h,u*r*d)
    if(rotation)q.applyEuler(rotation)
    add(q.add(p),mix(base,tip,t))
  })
}

// A pointed, folded leaf. The midrib bends with the rest of the blade.
function leaf(s,root,yaw,length,width,rise,bend){
  const deep=colour(0x306345),lime=colour(0x9ec655),vein=colour(0xbdd669)
  s.loft(8,12,(t,u,v,a,add)=>{
    const w=oval(t)*(1.34-.79*t),rib=pow(1-abs(u),3)
    const fold=(.0035*rib+.008*u*u)*oval(t)+.0095*v
    const p=V(u*w*width,rise*t+bend*sin(t*PI)+w*fold,length*t)
    const c=mix(deep,lime,t*.91).lerp(vein,.105*t+.41*rib*ease(t,0,.44))
    add(p.applyEuler(turn(0,yaw)).add(root),c,.81+.22*v)
  })
}

function strawberry(s){
  const pink=colour(0xff937c),red=colour(0xe23a4e),ruby=colour(0xb52544)
  const rows=20,around=40,pips=[]
  const radius=t=>.133*oval(t)*(.776+.416*t)
  s.loft(rows,around,(t,u,v,a,add)=>{
    // Alternate rows of pips are embedded in indentations on the berry itself.
    const row=Math.round(Math.acos(1-2*t)*rows/PI),col=Math.round(a*around/tau)
    const seeded=row>=5&&row<=14&&(row-5)%3===0&&(col+2*(row%2))%5===0
    const r=radius(t)*(1+.019*cos(5*a)*t)-.006*Number(seeded)
    const p=V(v*r+.013*(t-.5),.275*t-.016*ease(t,.942,1),u*r)
    const c=mix(pink,red,ease(t,0,.46)).lerp(ruby,.55*ease(t,.44,.94))
    add(p,c,seeded?.56:1-.19*ease(t,.81,1))
    if(seeded){
      const pitch=Math.atan((radius(t+.001)-radius(t-.001))/.00055)
      pips.push({p:p.add(V(v*.004,0,u*.004)),tilt:turn(pitch,a)})
    }
  })
  for(const {p,tilt} of pips)bead(s,p,.0069,.0113,.0047,gold,light,4,7,tilt)
  for(let i=0;i<6;i++){
    leaf(s,V(.005,.262,0),i*tau/6+.14,.115+.011*cos(i*5),.036,-.042+.009*sin(i*2),.019)
  }
  s.loft(7,10,(t,u,v,a,add)=>{
    const r=.015*pow(oval(t),.53)
    add(V(.005+.033*t*t+v*r,.25+.068*t,u*r-.015*t),mix(colour(0x396237),colour(0x9ebe4e),t))
  })
}

function blueberries(s){
  const shade=colour(0x342e62),blue=colour(0x5253a1),bloom=colour(0x9faee0)
  for(const [x,y,z,tilt,roll] of [[-.064,.083,.031,.31,.36],[.073,.079,.014,.22,-.34],[-.012,.155,-.077,.05,.16]]){
    const rot=turn(tilt,0,roll),centre=V(x,y,z)
    // Star-shaped lips close into a dark hollow, even from straight above.
    s.loft(15,25,(t,u,v,a,add)=>{
      const lip=ease(t,.891,.957),inside=ease(t,.956,.998)
      const star=.5+.5*cos(5*a),r=.085*oval(t)*(1+.181*lip*star)
      const height=.082*(2*t-1)+lip*(.001+.007*star)-inside*(.026+.007*star)
      const c=mix(shade,blue,ease(t,0,.48)).lerp(bloom,.52*ease(t,.37,.88)).lerp(shade,.82*lip)
      add(V(v*r,height,u*r).applyEuler(rot).add(centre),c,1-.54*inside)
    })
  }
  leaf(s,V(.042,.135,-.04),2.384,.17,.045,.07,.01)
}

function cream(s){
  // A single continuous spiral with a rolled lip and a soft, lifted tip.
  const vanilla=colour(0xffe5b9)
  s.loft(44,30,(t,u,v,a,add)=>{
    const phase=a-tau*2.64*t,crest=cos(phase),peak=pow(t,6)
    const w=pow(1-t,.559)*pow(ease(t,0,.156),.365)
    const r=.123*w*(1+.162*crest-.044*cos(2*phase))*(1-.33*peak)
    const y=.265*t-.007*w*sin(phase)
    add(V(r*v+.047*peak,y,r*u-.026*peak),mix(vanilla,light,.42+.44*t+.19*crest),
      .941+.086*crest)
  })
}

function sugarFlower(s,peach){
  const count=peach?5:8
  const root=colour(peach?0xd95371:0xda8c42),end=colour(peach?0xffb6c0:0xfff9e9)
  for(let i=0;i<count;i++){
    const angle=tau*i/count+.25,rot=turn(0,angle)
    s.loft(10,peach?16:12,(t,u,v,a,add)=>{
      const w=pow(oval(t),.93)*(.74+.61*t)
      const tip=peach?.016*ease(t,.52,1)*Math.exp(-12*w*w*u*u):0
      const rise=.02+t*t*(.043+.008*sin(i*4))
      const p=V(w*u*(peach?.071:.038),rise+w*(.024*v+.021*w*u*u),.151*t-tip)
      add(p.applyEuler(rot),mix(root,end,ease(t,0,.68)),.91+.12*v+.083*u)
    })
  }
  bead(s,V(0,.04,0),.057,.044,.057,honey,gold,7,14)
  const dots=peach?7:11
  for(let i=0;i<dots;i++){
    const a=tau*i/dots,r=peach?.044:.036
    bead(s,V(r*sin(a),.069,r*cos(a)),.012,peach?.023:.011,.012,gold,colour(0xffdf80),4,6)
  }
  if(!peach)for(let i=0;i<4;i++){
    const a=tau*i/4
    bead(s,V(.014*sin(a),.081,.014*cos(a)),.011,.009,.011,gold,colour(0xffdf80),4,6)
  }
}

function duck(s){
  const apricot=colour(0xee942b),yellow=colour(0xffda53),orange=colour(0xff8a30)
  const nose=colour(0xad4628),blush=colour(0xf37955)
  bead(s,V(0,.104,0),.145,.104,.124,apricot,yellow,10,18)
  bead(s,V(0,.254,0),.159,.144,.143,colour(0xf1a331),yellow,16,24)
  // Raise the eyes and bill a little to meet the player's three-quarter view.
  bead(s,V(0,.224,.15),.056,.018,.034,nose,orange,6,14)
  bead(s,V(0,.245,.149),.072,.022,.048,honey,orange,7,16)
  for(const sign of sides){
    bead(s,V(sign*.013,.264,.169),.005,.003,.006,nose,honey,4,6)
    bead(s,V(sign*.063,.283,.128),.026,.029,.017,cocoa,ink,8,12,turn(-.18,sign*.34))
    bead(s,V(sign*.063-.006,.296,.141),.007,.007,.005,light,light,4,7)
    bead(s,V(sign*.106,.245,.105),.029,.016,.009,blush,colour(0xff9971),5,10,turn(0,sign*.753))
    bead(s,V(sign*.139,.114,-.006),.035,.055,.078,apricot,yellow,7,10,turn(-.25,0,sign*.46))
    bead(s,V(sign*.061,.021,.068),.05,.021,.053,honey,orange,6,10)
  }
  bead(s,V(-.019,.399,-.003),.025,.052,.02,apricot,yellow,6,10,turn(-.27,0,-.48))
  bead(s,V(.025,.396,-.01),.023,.043,.02,apricot,yellow,6,10,turn(-.27,0,-.89))
}

function bell(s){
  const mint=colour(0x84d8be),pool=colour(0x257f7c)
  s.loft(15,24,(t,u,v,a,add)=>{
    const foot=pow(ease(t,0,.022),.215),r=foot*(.103+.047*pow(1-t,4))*sqrt(1-pow(t,4))
    add(V(v*r,.001+.217*t,u*r),mix(pool,mint,ease(t,.08,.89)),.96+.037*cos(a*8))
  })
  // Two rolled rims and an upright loop.
  for(const [radius,y,w] of [[.142,.018,.016],[.117,.067,.005]]){
    s.loft(24,8,(t,u,v,a,add)=>{
      const r=radius+w*v
      add(V(r*sin(t*tau),y+w*u,r*cos(t*tau)),mix(honey,gold,.57+.46*u))
    },true)
  }
  s.loft(18,8,(t,u,v,a,add)=>{
    const r=.034+.012*u
    add(V(r*cos(t*tau),.229+r*sin(t*tau),-.012*v),mix(honey,gold,.65+.35*u))
  },true)
  for(let i=0;i<5;i++){
    const a=tau*i/5
    bead(s,V(.025*sin(a),.134+.025*cos(a),.101-.003*cos(a)),.012,.019,.01,
      colour(0xffdb96),light,5,8,turn(-.19,0,-a))
  }
  bead(s,V(0,.134,.113),.015,.015,.012,honey,gold,5,8)
}

function fish(s){
  const tangerine=colour(0xff9853),coral=colour(0xea5c43),pearl=colour(0xffebad)
  s.loft(18,16,(t,u,v,a,add)=>{
    const w=oval(t)*(1.26-.59*t),stripe=1-ease(abs(t-.575+.06*u),.042,.134)
    const c=mix(tangerine,coral,.47+.35*u).lerp(pearl,stripe)
    add(V(-.173+.282*t,.099+.094*w*u,.09*w*v),c,.95-.07*u)
  })
  for(const sign of sides){
    // The paired tail lobes curl in opposite directions and meet at the root.
    s.loft(8,10,(t,u,v,a,add)=>{
      const w=oval(t),lift=.081*t+.015*sin(t*PI)
      const p=V(.061+.131*t,.099+sign*lift+.037*w*u,.02*v*w+.022*t*t*sign)
      add(p,mix(coral,tangerine,t),.94+.11*u)
    })
    bead(s,V(.025,.084,.074*sign),.039,.02,.013,coral,tangerine,6,8,turn(0,.28*sign,.37))
    bead(s,V(-.102,.12,.085*sign),.018,.021,.011,cocoa,ink,6,10,turn(0,-.35*sign))
    bead(s,V(-.107,.129,.094*sign),.005,.005,.004,light,light,4,6)
    bead(s,V(-.085,.085,.091*sign),.021,.01,.008,coral,colour(0xff9a77),5,8)
  }
}

const glazes=[.375,.515,.64,.631,.47,.6,.395,.49].map(roughness=>
  new T.MeshStandardMaterial({vertexColors:true,roughness}))
const designs=[strawberry,blueberries,cream,s=>sugarFlower(s,false),duck,s=>sugarFlower(s,true),bell,fish]
const models=new Map()
export function topping(kind){
  if(!models.has(kind)){
    const s=sculpture(glazes[kind])
    designs[kind](s)
    const mesh=s.mesh('topping-'+kind)
    mesh.userData.sharedTownModel=true
    models.set(kind,mesh)
  }
  // Placement, visibility, shadow and hit metadata belong to each individual.
  return models.get(kind).clone(false)
}

// Keep the original cake, layering and piping heights. These curved profiles
// replace separate balls around the perimeter with one flowing ganache cap.
export function bakedLayers(sponge,glaze,layers){
  const s=sculpture(),top=surfaceHeight(layers)
  const crumb=colour(sponge),frost=colour(glaze.color),edge=colour(glaze.edge)
  // Each row gives radius, height, and the amount of the lower scallop it follows.
  function spin(rows,around,sample){
    const n=rows.length-1
    s.loft(n,around,(t,u,v,a,add)=>{
      const i=Math.round(Math.acos(1-2*t)*n/PI)
      sample(...rows[i],a,(r,y,c,k)=>add(V(v*r,y,u*r),c,k))
    })
  }
  for(let i=0;i<layers;i++){
    const base=i*layerHeight
    spin([
      [0,.003],[.923,.003],[.975,.012],[.993,.035],
      [.998,.078],[.996,.128],[.998,.183],[.995,.224],
      [.978,.251],[.945,.272],[0,.272]
    ],72,(r,y,a,put)=>{
      const wave=sin(9*a+i+26*y)*cos(14*a-15*y)
      const toast=pow(abs(y-.142)*7,2),detail=wave*.021+.039*sin(31*a+79*y+wave*7)
      put(r*(1+.0025*wave),base+y,crumb,.981-.253*toast+detail)
    })
    if(i===layers-1)break
    spin([
      [0,.244,.35],[.981,.246,.26],[1.023,.259,.09],
      [1.032,.279,.015],[1.025,.298,0],[1.01,.307,.19],[1.013,.317,.23],
      [1.005,.334,.06],[0,.346,.25]
    ],60,(r,y,shade,a,put)=>{
      put(r,base+y+.004*sin(7*a+i),mix(frost,edge,shade))
    })
  }
  spin([
    [0,-.16,0],[.947,-.16,.88],[.994,-.169,1],[1.007,-.164,1],
    [1.021,-.153,.868],[1.035,-.129,.568],[1.041,-.099,.189],
    [1.039,-.069,0],[1.024,-.033,0],[.995,-.011,0],[.963,-.002,0],[.924,0,0],[0,0,0]
  ],208,(r,y,pull,a,put)=>{
    const wave=.5+.5*cos(16*a+.35*sin(6*a))
    const drip=wave*(.064+.024*cos(7*a)+.018*sin(5*a))
    put(r+.007*wave*pull,top+y-pull*drip,mix(frost,edge,.32*pull),1-.051*pull)
  })
  // A fluted shell border resting at the foot. Leave space for the player's
  // separate, editable bottom row of icing along the original circular track.
  for(let i=0;i<24;i++){
    s.loft(9,14,(t,u,v,a,add)=>{
      const arc=tau*(i+1.22*t)/24,fold=cos(6*a+1.23*t)
      const w=pow(oval(t),.82)*(1.435-1.091*t)*(1+.126*fold)
      const r=1.013+.051*w*v,y=.036+.035*w*u
      add(V(r*sin(arc),y,r*cos(arc)),mix(frost,edge,.092*(1-u)),.937+.083*fold+.067*u)
    })
  }
  return s.mesh('cake-layers')
}
