import * as T from 'three'

// Local +Z is the face of each ornament. Bake its transforms and paint into
// one indexed mesh. Instances share immutable geometry, never tint or pose.
const pi=Math.PI, tau=2*pi, sides=[-1,1]
const cream=0xfff8e2, snow=0xfaffff, ink=0x342048, rose=0xff7593
const brass=[0xd76922,0xffce51], honey=[0xffa333,0xffed88]
const lagoon=[0x17518d,0x3fe1df], mint=[0x29bdab,0xa5ffe4]
const library=new Map()

function workshop(){
  const positions=[], normals=[], colors=[], indices=[]
  function frame(matrix){
    function at(x,y,z,yaw=0,pitch=0,roll=0,scale=1){
      const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'))
      return frame(matrix.clone().multiply(m.setPosition(x,y,z).scale(new T.Vector3().setScalar(scale))))
    }
    function add(g,paint){
      const offset=positions.length/3, p=g.attributes.position
      if(typeof paint==='function'){
        for(let i=0;i<p.count;i++)paint(p.getX(i),p.getY(i),p.getZ(i)).toArray(colors,colors.length)
      }else{
        const fade=Array.isArray(paint)
        const a=new T.Color(fade?paint[0]:paint), b=fade?new T.Color(paint[1]):a
        const c=new T.Color()
        if(fade)g.computeBoundingBox()
        const box=g.boundingBox
        for(let i=0;i<p.count;i++){
          const t=fade?(p.getY(i)-box.min.y)/(box.max.y-box.min.y||1):0
          c.lerpColors(a,b,t).toArray(colors,colors.length)
        }
      }
      g.applyMatrix4(matrix)
      for(const n of p.array)positions.push(n)
      for(const n of g.attributes.normal.array)normals.push(n)
      if(g.index)for(const i of g.index.array)indices.push(offset+i)
      else for(let i=0;i<p.count;i++)indices.push(offset+i)
    }
    function ball(c,x,y,z,w,h=w,d=w,tilt=0,n=14){
      const g=new T.SphereGeometry(1,n,Math.ceil(n*.61))
      add(g.scale(w,h,d).rotateZ(tilt).translate(x,y,z),c)
    }
    function ring(c,x,y,z,r,t,stretch=1,n=32){
      add(new T.TorusGeometry(r,t,8,n).scale(1,stretch,1).translate(x,y,z),c)
    }
    function line(c,t,points,steps=12,closed=false){
      const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed)
      add(new T.TubeGeometry(path,steps,t,7,closed),c)
    }
    function star(c,x,y,z,r,count=5,turn=0){
      const shape=new T.Shape()
      for(let i=0;i<2*count;i++){
        const a=turn+pi/2+i*pi/count, l=r*(i%2 ? .44:.78)
        shape[i?'lineTo':'moveTo'](l*Math.cos(a),l*Math.sin(a))
      }
      shape.closePath()
      const geo=new T.ExtrudeGeometry(shape,{depth:r*.22,bevelThickness:r*.15,bevelSize:r*.09,bevelSegments:3})
      add(geo.translate(x,y,z-.11*r),c)
    }
    return {at,add,ball,ring,line,star}
  }
  function finish(){
    const g=new T.BufferGeometry()
    for(const [key,data] of [['position',positions],['normal',normals],['color',colors]]){
      g.setAttribute(key,new T.Float32BufferAttribute(data,3))
    }
    g.setIndex(indices)
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
  return {...frame(new T.Matrix4()),finish}
}

function model(name,draw,roughness=.43){
  if(!library.has(name)){
    const art=workshop()
    draw(art)
    library.set(name,art.finish())
  }
  const root=new T.Group()
  root.name=name
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness})
  const mesh=new T.Mesh(library.get(name),material)
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  return root
}

function wing(a,s,size,top=snow){
  for(let i=0;i<3;i++){
    const l=size*(.62-.092*i)
    a.ball([0x8fc9eb,top],s*size*(.43-.04*i),size*(.45-.28*i),i*.032*size,
      l,.17*size,.14*size,s*(.84-.31*i),12)
  }
  a.ball(cream,0,0,.04*size,.31*size,.3*size,.18*size)
}


// The palm rests at (0,0,0) inside a loop of candy. Faces point down -Z.
function bubble(a,x,y,z,r,c=mint){
  a.ball(c,x,y,z,r,r,r,0,16)
  a.ball(snow,x-r*.39,y+r*.5,z+r*.76,r*.21,r*.11,r*.055,.59,10)
  a.ball(cream,x-r*.08,y+r*.65,z+r*.77,r*.07,r*.07,r*.07,0,8)
}

function candyLoop(a,c,r){
  const handle=a.at(0,0,-.012,pi/2)
  handle.ring(c,0,0,0,r,r*.31,1.32)
  handle.ring(honey,0,0,0,r*.8,r*.12,1.32)
}

function toyEyes(a,offset,r){
  for(const s of sides){
    a.ball(ink,s*offset,0,0,r,r*1.29,r)
    a.ball(snow,s*offset-r*.23,r*.46,r*.84,r*.32)
    a.ball(rose,s*(offset+r*.72),-r*1.27,-r*.47,r*.8,r*.39,r*.5)
  }
}

function pop(a){
  candyLoop(a,lagoon,.068)
  a.ball([0x26a6da,0x86faf7],0,.166,-.075,.132,.109,.156,0,22)
  a.ball(honey,0,.193,-.22,.144,.14,.146,0,24)
  toyEyes(a.at(0,.216,-.341,pi),.073,.017)
  for(const s of sides){
    a.ball(cream,s*.129,.177,-.085,.036,.056,.085)
    a.at(.162*s,.177,-.086,s*pi/2).star(honey,0,0,0,.033,4)
    a.ball(0x813e36,s*.023,.183,-.408,.007,.003,.009)
  }
  a.ball(0xf58037,0,.137,-.368,.086,.027,.062)
  a.ball([0xf97a32,0xffb440],0,.162,-.371,.094,.025,.073)
  a.ring(mint,0,.15,-.432,.036,.009,.64)
  // A turquoise teardrop crest and reflected pinlights read from above.
  const drop=a.at(0,.358,-.202,0,.36)
  const g=new T.SphereGeometry(1,18,14), p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const h=p.getY(i), w=.05*(1-.59*h)
    p.setXYZ(i,p.getX(i)*w,h*.083,p.getZ(i)*w+.023*h*h)
  }
  g.computeVertexNormals()
  drop.add(g,lagoon)
  drop.ball(snow,-.023,.005,.043,.009,.017,.006)
  bubble(a,0,.202,.062,.047)
}

function soda(a){
  candyLoop(a,0xff795d,.085)
  const tail=a.at(0,.21,.083,pi/2,.84)
  for(const s of sides){
    tail.ball([0xf04568,0xffbd70],-.026,s*.061,0,.123,.059,.041,-s*.58,18)
    tail.ball(cream,-.061,s*.081,.033,.048,.012,.009,-s*.58)
  }
  a.ball([0x1d81be,0x49ead1],0,.208,-.132,.148,.159,.256,0,24)
  a.ball(cream,0,.147,-.17,.14,.102,.196,0,18)
  a.ball([0x209eba,0x7af6cb],0,.224,-.298,.172,.163,.161,0,24)
  toyEyes(a.at(0,.254,-.428,pi),.093,.02)
  a.ball(0xf35465,0,.205,-.451,.102,.084,.052)
  a.ring([0xff594b,0xffbc72],0,.204,-.477,.069,.023,1.04)
  bubble(a,0,.205,-.47,.054)
  for(const s of sides){
    const side=a.at(.144*s,.213,-.146,s*pi/2)
    side.ball([0xf65461,0xffb05c],-.022*s,0,0,.114,.061,.04,s*.31)
    side.ball(cream,-.02*s,0,.036,.06,.011,.007,s*.31)
    side.ball(honey,.061*s,.03,.035,.026)
  }
  for(let i=0;i<3;i++){
    const z=-.24+i*.1, y=.404-i*.017, r=.064-i*.01
    bubble(a,0,y,z,r,i%2?lagoon:honey)
  }
  a.ring(honey,0,.21,.071,.066,.017)
}

function starToy(a){
  candyLoop(a,[0x6a4dca,0xe580dc],.092)
  const grape=[0x5331ae,0xc98aff]
  a.ball(grape,0,.233,-.158,.182,.18,.285,0,28)
  a.ball([0x6437bd,0x9183fc],0,.246,-.389,.203,.193,.204,0,24)
  const orbit=a.at(0,.239,-.36,.16,1.33,.42)
  orbit.ring(brass,0,0,0,.252,.018,1.1,48)
  bubble(orbit,-.25,0,0,.04)
  orbit.star(cream,.225,.119,0,.059,5,.42)
  for(const s of sides){
    wing(a.at(.15*s,.241,-.096,-s*.54),s,.197)
    a.at(.168*s,.25,-.153,s*pi/2).star(honey,0,0,.009,.066,4)
  }
  const sun=a.at(0,.25,-.567,pi)
  sun.star(brass,0,0,0,.226)
  sun.star(honey,0,0,.031,.185)
  sun.ball([0xf86998,0xffcf7a],0,0,.07,.102,.102,.05)
  sun.ring(cream,0,0,.099,.071,.015)
  bubble(sun,0,0,.099,.049)
  // The smaller raised sweet is the recognizable reverse of the big star.
  const sweet=a.at(0,.29,.078,0,-.34)
  sweet.star(brass,0,0,0,.153)
  sweet.star(honey,0,0,.021,.122)
  sweet.ball(0xfd7e99,0,0,.046,.041,.041,.018)
  sweet.star(cream,0,0,.066,.029,4)
  a.at(0,.431,-.325,0,-1.44).star(cream,0,0,0,.072,4)
}

export function toyModel(id){
  if(id==='soda')return model('Soda',soda,.32)
  if(id==='star')return model('Star',starToy,.3)
  return model('Pop',pop,.32)
}

// Enemies use a common little candy face, with separate silhouettes and moods.
function face(a,r,mood){
  const king=mood==='king', happy=mood==='hopper'
  for(const s of sides){
    const x=r*s*.42
    a.ball(ink,x,0,0,r*.129,r*.172,r*.098,-s*.08)
    a.ball(cream,x-r*.035,r*.066,r*.086,r*.05,r*.05,r*.028,0,10)
    a.ball(0xa392f2,x+r*.046,-r*.068,r*.081,r*.024,r*.024,r*.018,0,8)
    a.ball(happy?0xef4e77:rose,s*r*.66,-r*.204,-r*.091,r*.133,r*.063,r*.067,s*.13)
    if(!happy)a.ball(king?cream:ink,x,r*.241,0,r*(king ? .256:.12),r*(king ? .074:.037),r*.052,s*.37)
  }
  if(happy){
    a.ball(ink,0,-r*.161,r*.078,r*.148,r*.123,r*.041)
    a.ball(0xff8085,0,-r*.22,r*.105,r*.096,r*.057,r*.018)
  }else{
    a.line(ink,r*.027,[[-r*.16,-r*.158,r*.074],[0,-r*.093,r*.09],[r*.16,-r*.158,r*.074]])
    if(!king)a.ball(cream,r*.086,-r*.17,r*.077,r*.038,r*.061,r*.023,.2)
  }
}

function cloud(a,king){
  const lilac=king?[0x49217f,0xb780ff]:[0x7838bf,0xda9fff]
  const light=king?[0x6743ad,0xe1baff]:[0x9950d7,0xf3bfff]
  for(const s of sides){
    a.ball(lilac,.21*s,.102,.033,.133,.102,.148)
    a.ball(light,.255*s,.554,-.059,.258,.263,.287,0,18)
    a.ball(lilac,.366*s,.372,.02,.234,.218,.25,0,18)
    a.ball(light,.335*s,.264,.21,.144,.129,.149)
  }
  a.ball(lilac,0,.459,.02,.441,.407,.424,0,24)
  a.ball(light,-.074,king ? .717:.751,-.088,.276,.214,.256,0,18)
  if(!king){
    a.ball(light,.066,.925,-.058,.142,.133,.139)
    a.ball(light,.17,1.046,-.061,.055,.054,.055)
    a.at(-.21,.738,.276,-.49,-.76).star(honey,0,0,0,.092,4,.24)
  }
  face(a.at(0,.473,.397),.428,king?'king':'puff')
}

function hopper(a){
  const jelly=[0xf24687,0xffb3bd]
  for(const s of sides){
    a.ball([0xe83776,0xff8c95],.282*s,.105,.104,.22,.105,.222)
    a.ball(jelly,.482*s,.383,.019,.168,.149,.155,s*.39)
    const ear=a.at(.165*s,.909,0,0,s*.19,-s*.37)
    ear.ball(jelly,0,.193,0,.122,.342,.118,0,18)
    ear.ball([0xff8276,0xffebc3],0,.225,.081,.073,.246,.042)
    ear.ball(cream,-.046,.418,.081,.022,.045,.011)
  }
  // Flared sides and a softly scalloped foot like jelly out of a mould.
  const g=new T.SphereGeometry(1,36,22), p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i), t=Math.atan2(z,x)
    const r=(1-.22*y)*(1+.038*Math.cos(8*t)*(1-y))
    p.setXYZ(i,x*.534*r,.598+.48*y,z*.474*r)
  }
  g.computeVertexNormals()
  a.add(g,jelly)
  face(a.at(0,.581,.433),.506,'hopper')
  a.ball(cream,-.252,.914,.254,.097,.043,.024,.57)
  a.ball(snow,-.131,.987,.24,.028)
  a.star(honey,.212,.949,.25,.083,5,.3)
}

function king(a){
  const royal=a.at(0,0,0,0,0,0,2.5)
  cloud(royal,true)
  for(const s of sides){
    royal.ball([0xddc0ff,cream],s*.132,.338,.441,.162,.059,.057,s*.16)
    royal.ball(cream,s*.25,.378,.435,.059,.044,.045,s*.68)
  }
  royal.star(honey,0,.204,.361,.078,4)
  // A hollow, scalloped crown with rounded gold tips, visible from overhead.
  const crown=royal.at(0,.798,-.005,.08,-.075,-.085)
  const profile=[[.282,0],[.3,.012],[.338,.197],[.305,.197],[.264,.018],[.282,0]]
  const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),60)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const t=Math.atan2(p.getX(i),p.getZ(i))
    if(p.getY(i)>.1)p.setY(i,.114+.096*Math.pow(.5+.5*Math.cos(6*t),2))
  }
  g.computeVertexNormals()
  crown.add(g,honey)
  crown.at(0,.027,0,0,pi/2).ring(brass,0,0,0,.287,.027,1,40)
  for(let i=0;i<6;i++){
    const panel=crown.at(0,0,0,i*tau/6)
    panel.ball(honey,0,.21,.32,.038)
    panel.ball(brass,0,.104,.317,.052,.067,.027)
    panel.ball(i%2?lagoon:[0xc62f72,0xff82ad],0,.104,.338,.036,.051,.023)
  }
}

export function enemyModel(id){
  if(id==='hopper')return model('Hopper',hopper,.31)
  if(id==='king')return model('King',king)
  return model('Puff',a=>cloud(a,false))
}

// The circular inset has its own origin. Its rim remains under the frame at
// every rotation. Colours are sampled in polar coordinates, with no textures.
const portalY=2.37, aperture=1.88
function vortex(a){
  const n=120, bands=54, xyz=[0,0,0], index=[]
  for(let j=1;j<=bands;j++){
    const start=1+(j-1)*n, r=aperture*j/bands
    for(let i=0;i<n;i++){
      const t=tau*i/n+.107*j
      xyz.push(r*Math.cos(t),r*Math.sin(t),0)
      const b=start+i, c=start+(i+1)%n
      if(j===1)index.push(0,b,c)
      else index.push(b-n,b,c,c,c-n,b-n)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setIndex(index)
  g.computeVertexNormals()
  const dusk=new T.Color(0x322477), iris=new T.Color(0x9052ef), blue=new T.Color(0x479afa)
  const ice=new T.Color(0x76fff4), pearl=new T.Color(0xfffbe8)
  a.add(g,(x,y)=>{
    const r=Math.hypot(x,y)/aperture, t=Math.atan2(y,x)
    const arm=3*t-17.33*r+.47*Math.sin(2*t+3*r)
    const wave=.5+.5*Math.cos(arm)
    const streak=Math.pow(.5+.5*Math.cos(2*arm+.92),7)
    return dusk.clone().lerp(iris,.54+.39*Math.sin(t+6*r))
      .lerp(blue,.67*wave).lerp(ice,.7*wave**4+.16*streak)
      .lerp(ice,Math.exp(-16*r*r)).lerp(pearl,Math.exp(-76*r*r))
  })
  // Flat four-point glints share the same opaque draw as the whirlpool.
  for(let i=1;i<=58;i++){
    const t=i*2.39996, r=.22+1.49*Math.sqrt(i/58)
    const size=i%6===0 ? .076:i%3===0 ? .034:.015
    const points=[0,1,2,3,4,5,6,7].map(k=>{
      const l=k%2 ? .26*size:size
      return new T.Vector2(l*Math.cos(k*pi/4),l*1.4*Math.sin(k*pi/4))
    })
    a.add(new T.ShapeGeometry(new T.Shape(points)).rotateZ(t).translate(r*Math.cos(t),r*Math.sin(t),.006),
      i%4?0xf4ffff:0xffefa1)
  }
}

function gate(a){
  const violet=[0x5333a7,0xb38afa], shell=[0x8fc9ff,0xefffff]
  const ring=a.at(0,portalY,0)
  ring.ring(violet,0,0,0,1.938,.193,1,88)
  ring.ring(lagoon,0,0,.08,1.948,.158,1,88)
  ring.ring(mint,0,0,.181,1.856,.065,1,88)
  ring.ring(0xd5fff1,0,0,.22,1.829,.028,1,88)
  ring.ring(0xaf94ff,0,0,.174,2.057,.038,1,88)
  for(let i=1;i<32;i++){
    const bead=ring.at(0,0,0,0,0,i*tau/32)
    if(i%4===0){
      bead.ball(violet,0,1.969,.19,.168,.178,.108,0,16)
      bead.star(i%8?cream:honey,0,1.967,.296,.119,4)
    }else bead.ball(i%2?0x9cfdec:cream,0,1.973,.235,i%2 ? .026:.045)
  }
  for(const s of sides){
    a.ball(violet,s*1.18,.145,.008,.795,.145,.51,0,24)
    a.ball(shell,s*1.164,.386,.063,.429,.33,.41,0,18)
    a.ball(mint,s*1.504,.565,.02,.386,.469,.366,0,20)
    a.ball(shell,s*1.78,.34,.15,.366,.263,.299,0,18)
    a.ball(shell,s*1.475,.338,.27,.335,.277,.289,0,18)
    a.star(honey,s*1.47,.416,.552,.159,5,-s*.32)
    bubble(a,s*1.882,.947,.089,.13)
    wing(a.at(.22*s,4.354,.17,0,0,-s*.27),s,.735)
  }
  a.ball(violet,0,4.461,.204,.398,.388,.156,0,24)
  a.ring(mint,0,4.461,.311,.324,.049)
  a.star(brass,0,4.511,.343,.54)
  a.star(honey,0,4.511,.4,.443)
  a.star(cream,0,4.513,.466,.245,4)
}

export function portalModel(){
  const root=model('Portal',gate)
  if(!library.has('Swirl')){
    const art=workshop()
    vortex(art)
    library.set('Swirl',art.finish())
  }
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  const swirl=new T.Mesh(library.get('Swirl'),paint)
  swirl.name='Swirl'
  swirl.position.y=portalY
  root.add(swirl)
  return root
}
