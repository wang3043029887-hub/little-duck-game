import * as T from 'three'
import {eyewear} from './wardrobe.mjs'

// Build in a front-facing XY plane. Positive local X is the viewer's right.
// Rotate once into the duck's +X bind pose, before the Head bone animates.
const cache=new Map(), paints=new Map()
const tau=Math.PI*2
const depth=(x,y)=>.341-1.12*x*x-.35*y*y
const face=(x,y,offset=0)=>new T.Vector3(x,y,depth(x,y)+offset)
function paint(color,rough=.35,metal=0,alpha=1){
  const key=[color,rough,metal,alpha].join('/')
  if(!paints.has(key))paints.set(key,new T.MeshStandardMaterial({
    color:color??0xffffff,vertexColors:color==null,metalness:metal,roughness:rough,
    side:T.DoubleSide,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1
  }))
  return paints.get(key)
}
const unit=new T.SphereGeometry(1,18,12)
function build(id){
  const group=new T.Group()
  group.name=eyewear.find(i=>i.id===id).name
  group.position.y=.605
  group.rotation.y=Math.PI/2
  function add(geo,material){
    const mesh=new T.Mesh(geo,material)
    group.add(mesh)
    return mesh
  }
  function bead(material,x,y,z,w,h,d,angle=0){
    const mesh=add(unit,material)
    mesh.position.copy(face(x,y,z))
    mesh.scale.set(w,h,d)
    mesh.rotation.set(0,Math.atan(2.24*x),angle,'YXZ')
    return mesh
  }
  function tube(points,r,material,closed=false,n=24){
    const curve=new T.CatmullRomCurve3(points,closed)
    return add(new T.TubeGeometry(curve,n,r,9,closed),material)
  }
  function sheet(columns,rows,at,material){
    const points=[],indices=[],colors=[]
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const [p,c]=at(i/columns,j/rows)
      points.push(p.x,p.y,p.z)
      if(c)colors.push(c.r,c.g,c.b)
      if(i<columns&&j<rows){
        const a=j*(columns+1)+i,b=a+columns+1
        indices.push(a,a+1,b,b,a+1,b+1)
      }
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(points,3))
    if(colors.length)geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geom.setIndex(indices)
    geom.computeVertexNormals()
    return add(geom,material)
  }
  const gold=paint(0xe69a46,.25,.32),cream=paint(0xffedcf,.29)
  const plum=paint(0x681840,.25,.13),dark=paint(0x261e2d,.24,.16)
  const frame={kitten:cream,whisker:paint(0xfd8e89,.27,0,.87),tabby:paint(0x799ed1,.28),
    milk:cream,peach:paint(0xff9376,.22,0,.82),duckpin:paint(0xad632e,.24,.37),
    amber:paint(0x86421a,.23,.27),wings:plum,prism:dark}[id]
  const fine=id==='duckpin',amber=id==='amber',wing=id==='wings',shield=id==='prism'
  const tinted=amber||wing||shield
  const kitty=id==='kitten',heart=id==='whisker',tabby=id==='tabby'
  const square=kitty||heart
  const glint=paint(0xfff7eb,.27,0,tinted?.22:.51)
  const rim=fine?.0065:wing||tabby?.0078:kitty?.012:.0105
  for(const side of [-1,1]){
    const edge=shield?.278:wing?.271:amber?.267:.258
    const arm=amber?gold:frame
    tube([face(side*edge,.011),new T.Vector3(side*.288,.012,.215),
      new T.Vector3(side*.312,.01,.155),new T.Vector3(side*.323,0,.06),
      new T.Vector3(side*.312,-.017,-.041),new T.Vector3(side*.29,-.047,-.09)],.009,arm)
    bead(arm,side*edge,.011,.001,.02,.014,.013)
    if(shield)continue
    const cx=.149*side
    function oval(a,r=1){
      const sx=Math.cos(a),sy=Math.sin(a)
      const squash=v=>Math.sign(v)*Math.pow(Math.abs(v),square?.72:amber?.777:wing?.91:1)
      const w=wing?.117:amber?.118:id==='peach'||square?.112:.105
      const h=wing?.087:amber?.086:id==='peach'||square?.096:.103
      const x=cx+w*r*squash(sx)*(1+sy*(tinted?.063:0))
      const y=h*r*squash(sy)+(wing?.024*side*sx*r:amber?.005*side*sx*r:0)
      return [x,y]
    }
    const ring=(r,offset=0)=>Array.from({length:48},(_,i)=>face(...oval(i*tau/48,r),offset))
    tube(ring(1),rim,frame,true,56)
    if(amber)tube(ring(.941,.004),.0038,gold,true,56)
    sheet(56,6,(u,v)=>{
      const [x,y]=oval(tau*(1-u),v)
      const c=tinted?new T.Color(amber?0x1c1012:0x18121e).lerp(new T.Color(amber?0x55301a:0x51263f),Math.max(0,v*.72-y*3-.21)):null
      return [face(x,y,.007*(1-v*v)),c]
    },tinted?paint(null,.22,.11):paint(0xfffafa,.16,0,.065))
    bead(glint,cx-.038,.052,.009,.027,.009,.0014,.52)
    if(wing){
      for(let j=0;j<2;j++){
        const x=side*(.243+j*.008),y=.061-j*.051
        bead(plum,x,y,.005,.068-j*.012,.023-j*.004,.009,side*.59)
        bead(cream,x,y-.024,.017,.03-j*.003,.0065,.004,side*.465)
      }
    }
  }
  if(!shield){
    const gap=wing?.036:amber?.034:.047
    tube([face(-gap,.009),face(-gap*.5,.021),face(0,.024),face(gap*.5,.021),face(gap,.009)],
      fine?.007:.01,amber?gold:wing?dark:frame)
  }else{
    // A shallow wraparound shield and an inset iridescent band following its curvature.
    function bounds(t){
      const span=Math.sqrt(Math.max(0,1-t**6))
      const low=.011-(.023+.092*(1-Math.exp(-t*t*15)))*span
      const high=.011+(.054+.033*Math.sin(t*Math.PI*.88)**2)*span
      return [low,high]
    }
    const point=(t,v,z=0)=>{
      const [lo,hi]=bounds(t),y=lo+(hi-lo)*v
      return face(.279*t,y,z+.012*(1-t*t)*Math.sin(v*Math.PI))
    }
    sheet(70,12,(u,v)=>[point(2*u-1,v),new T.Color(0x171722).lerp(new T.Color(0x494553),.83*v*v)],paint(null,.21,.17))
    tube(Array.from({length:90},(_,i)=>point(Math.cos(i*tau/90),i<45?1:0)),.006,dark,true,92)
    const colors=[0x45b7e9,0x65fff4,0x9ef4b5,0xffdf82,0xff726d,0xc3598a].map(c=>new T.Color(c))
    sheet(60,2,(u,v)=>{
      const t=-.79+1.65*u
      const [lo,hi]=bounds(t)
      const f=u*(colors.length-1),i=Math.min(colors.length-2,Math.floor(f))
      const y=.023-.068*t+.011*(v-.5)*(1+Math.cos(u*tau)*.43)
      return [point(t,T.MathUtils.clamp((y-lo)/(hi-lo),.013,.986),.001),colors[i].clone().lerp(colors[i+1],f-i)]
    },paint(null,.34))
    bead(glint,.14,.058,.008,.041,.01,.0016,.22)
  }
  const chocolate=paint(0x5c2a19,.36)
  const pink=paint(0xff9d89,.47)
  function badge(material,vertices,x,y,z,scale,angle=0){
    const shape=new T.Shape()
    const dot=(a,b,w)=>new T.Vector2(
      scale*(a[0]*(1-w)+b[0]*w),scale*(a[1]*(1-w)+b[1]*w))
    vertices.forEach((pt,i)=>{
      const prev=vertices.at(i-1),next=vertices[(i+1)%vertices.length]
      const a=dot(pt,prev,.22),b=dot(pt,next,.22)
      if(i===0)shape.moveTo(a.x,a.y)
      else shape.lineTo(a.x,a.y)
      shape.quadraticCurveTo(pt[0]*scale,pt[1]*scale,b.x,b.y)
    })
    shape.closePath()
    const geo=new T.ExtrudeGeometry(shape,{depth:.004,bevelSegments:3,bevelSize:Math.min(scale*.14,.0038),bevelThickness:.003,curveSegments:5})
    const patch=add(geo,material)
    patch.position.copy(face(x,y,z))
    patch.rotation.set(0,Math.atan(2.24*x),angle,'YXZ')
  }
  const ear=[[-1,-.45],[.65,-.76],[1,.97],[.59,1.12],[-.29,.58]]
  if(kitty){
    for(const s of [-1,1]){
      const side=ear.map(([x,y])=>[s*x,y])
      badge(cream,side,s*.21,.093,-.006,.0485,s*.11)
      badge(pink,side,s*.217,.102,.004,.025,s*.11)
    }
  }
  if(heart){
    const heartShape=[[0,-1],[-1.1,.09],[-.97,.75],[-.57,.96],[0,.56],[.57,.96],[.97,.75],[1.1,.09]]
    badge(paint(0xffcf51),heartShape,0,.021,.009,.028)
    for(const s of [-1,1])for(const j of [-1,1]){
      bead(chocolate,.267*s,-.023+j*.015,.012,.023,.0054,.006,s*j*.2)
    }
  }
  if(tabby){
    const ginger=paint(0xee9132),stripe=paint(0x95481f)
    const x=-.215,y=.117
    for(const s of [-1,1]){
      const side=ear.map(([a,b])=>[a*s,b])
      badge(ginger,side,x+.046*s,y+.034,-.009,.021)
      badge(pink,side,x+.046*s,y+.034,.001,.012)
    }
    bead(ginger,x,y,0,.076,.043,.022,.18)
    bead(cream,x,y-.014,.017,.045,.019,.01,.14)
    for(const s of [-1,1]){
      bead(cream,x+s*.052,y-.032+s*.012,.02,.019,.018,.014)
      const ex=x+s*.026,ey=y+.006+s*.004
      tube([face(ex-.009,ey,.023),face(ex,ey+.005,.024),face(ex+.009,ey,.023)],.0025,chocolate)
      tube([face(x,y-.005,.028),face(x+s*.007,y-.01,.028),face(x+s*.012,y-.007,.028)],.0017,chocolate)
    }
    for(let j=-1;j<=1;j++)bead(stripe,x+j*.014,y+.031+j*.002,.014,.0038,.009-j*j*.003,.002,.24)
    bead(chocolate,x,y-.003,.03,.005,.0038,.003)
  }
  if(id==='milk'||kitty||heart){
    const red=paint(heart?0xd8325c:0xcd1736,.51)
    const x=kitty?.229:heart?.2:.21,y=kitty?.079:heart?.098:.093,sizing=kitty||heart?.856:1
    for(const s of [-1,1]){
      const loop=bead(red,x+s*.035*sizing,y-s*.012*sizing,.02,.044*sizing,.038*sizing,.022,-.33)
      // Round the outer lobe while gathering the fabric under the knot.
      loop.geometry=unit.clone()
      const p=loop.geometry.attributes.position
      for(let i=0;i<p.count;i++){
        const gather=.78+s*p.getX(i)*.44
        p.setY(i,p.getY(i)*gather)
        p.setZ(i,p.getZ(i)*(1-.33*Math.exp(-48*p.getY(i)**2)*(1-s*p.getX(i))))
      }
      loop.geometry.computeVertexNormals()
    }
    if(kitty){
      const vertices=Array.from({length:8},(_,i)=>{
        const r=i%2?.5:1,a=i*Math.PI/4+.25
        return [Math.cos(a)*r,Math.sin(a)*r]
      })
      badge(paint(0xffc535),vertices,x,y,.04,.024)
    }else if(heart)bead(red,x,y,.04,.016,.019,.012,-.33)
    else bead(gold,x,y,.04,.0185,.0185,.0165)
  }
  if(id==='peach'){
    const petal=paint(0xfff5df,.48),leaf=paint(0x86af66,.5)
    bead(leaf,-.264,.057,.011,.042,.018,.009,.32)
    bead(leaf,-.177,.109,.011,.035,.016,.008,.58)
    for(let i=0;i<5;i++){
      const a=i*tau/5
      bead(petal,-.221+Math.sin(a)*.031,.079+Math.cos(a)*.031,.021,.02,.027,.015,-a)
    }
    bead(paint(0xff952d),-.221,.079,.038,.018,.018,.015)
  }
  if(fine){
    const down=paint(0xffc215,.34),sun=paint(0xffd126,.36)
    bead(down,.23,.063,.015,.045,.033,.019,.12)
    bead(down,.208,.105,.018,.031,.031,.019)
    bead(down,.265,.079,.015,.025,.012,.01,.94)
    bead(sun,.238,.065,.031,.029,.016,.01,.36)
    bead(paint(0xfa6f11),.177,.1,.023,.018,.008,.009,-.12)
    bead(dark,.201,.111,.036,.0068,.0068,.0045)
  }
  return group
}
export function frameModel(id){
  if(!eyewear.some(item=>item.id===id))throw new RangeError('Unknown eyewear')
  if(!cache.has(id))cache.set(id,build(id))
  return cache.get(id).clone()
}
export function eyewearRack(duck){
  // Capture the bind pose once. Lazy creation during a blink or a head turn
  // must not change the offset of accessories relative to the eyes.
  const mount=new T.Group(),items=new Map()
  duck.updateMatrixWorld(true)
  duck.getObjectByName('Head').attach(mount)
  return id=>{
    if(id&&!items.has(id)){
      const frames=frameModel(id)
      mount.add(frames)
      items.set(id,frames)
    }
    mount.visible=!!id
    for(const [key,item] of items)item.visible=key===id
  }
}
