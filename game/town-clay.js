import * as T from 'three'

// Assemble small sculpted pieces into a single indexed, vertex-coloured mesh.
// Shared templates stay on the CPU. Only the finished models reach WebGL.
const sphere=new T.SphereGeometry(1,14,10)
const small=new T.SphereGeometry(1,8,6)
const pipe=new T.CylinderGeometry(1,1,1,16)
const flat=new T.CylinderGeometry(1,1,1,48)
const curve=new T.BoxGeometry(1,1,1,5,5,5)
const rings=new Map()
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.69,metalness:.025})
const X=new T.Vector3(),N=new T.Vector3(),white=new T.Color()
const up=new T.Vector3(0,1,0)
const origin=new T.Matrix4()
const orient=(x,y,z,ry=0,rx=0,rz=0)=>new T.Matrix4().makeRotationFromEuler(
  new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z)

export function clay(){
  const vertices=[],normals=[],colors=[],indices=[]
  function tools(frame){
    function add(geo,c,x,y,z,sx=1,sy=1,sz=1,ry=0,rx=0,rz=0,edge=0){
      const mat=frame.clone().multiply(orient(x,y,z,ry,rx,rz))
      if(!edge)mat.scale(X.set(sx,sy,sz))
      const normal=new T.Matrix3().getNormalMatrix(mat)
      const start=vertices.length/3
      const {position:p,normal:n}=geo.attributes
      const color=white.set(c)
      for(let i=0;i<p.count;i++){
        X.fromBufferAttribute(p,i)
        N.fromBufferAttribute(n,i)
        if(edge){
          // Remap the subdivided box faces onto rounded edges, retaining wide flats.
          const a=X.x,b=X.y,d=X.z
          N.set(Math.sign(a)*Math.max(0,(Math.abs(a)-.1)*2.5),
            Math.sign(b)*Math.max(0,(Math.abs(b)-.1)*2.5),
            Math.sign(d)*Math.max(0,(Math.abs(d)-.1)*2.5)).normalize()
          X.set(Math.sign(a)*(sx/2-edge),Math.sign(b)*(sy/2-edge),
            Math.sign(d)*(sz/2-edge)).addScaledVector(N,edge)
        }
        let shade=1-.19*Math.max(0,-N.y)
        if(c===0xffba4d || c===0xffde74)shade*=1.33+.97*(1-Math.min(1,X.x**2+X.y**2))
        X.applyMatrix4(mat)
        N.applyNormalMatrix(normal)
        vertices.push(X.x,X.y,X.z)
        normals.push(N.x,N.y,N.z)
        colors.push(color.r*shade,color.g*shade,color.b*shade)
      }
      for(const idx of geo.index.array)indices.push(start+idx)
    }
    function lathe(c,profile,y=0,r=1,x=0,z=0,steps=48){
      const geo=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),steps)
      add(geo,c,x,y,z,r,r,r)
    }
    function ball(c,x,y,z,w,h=w,d=w,rz=0,rx=0,ry=0){
      add(sphere,c,x,y,z,w,h,d,ry,rx,rz)
    }
    function bead(c,x,y,z,r){add(small,c,x,y,z,r,r,r)}
    function box(c,x,y,z,w,h,d,r=.04,rz=0,rx=0,ry=0){
      add(curve,c,x,y,z,w,h,d,ry,rx,rz,Math.min(r,w*.48,h*.48,d*.48))
    }
    function cylinder(c,x,y,z,r,h,rx=0,rz=0){
      add(r>.29?flat:pipe,c,x,y,z,r,h,r,0,rx,rz)
    }
    function bar(c,from,to,r){
      const a=new T.Vector3(...from),b=new T.Vector3(...to),v=b.clone().sub(a)
      const q=new T.Quaternion().setFromUnitVectors(up,v.clone().normalize())
      const e=new T.Euler().setFromQuaternion(q,'YXZ')
      a.lerp(b,.5)
      add(pipe,c,a.x,a.y,a.z,r,v.length(),r,e.y,e.x,e.z)
    }
    function ring(c,x,y,z,r,t,rx=0,ry=0,rz=0){
      const ratio=Math.round(t/r*100)/100
      if(!rings.has(ratio))rings.set(ratio,new T.TorusGeometry(1,ratio,8,36))
      add(rings.get(ratio),c,x,y,z,r,r,r,ry,rx,rz)
    }
    function at(x,y,z,ry=0,rx=0,rz=0,s=1){
      return tools(frame.clone().multiply(orient(x,y,z,ry,rx,rz)).scale(X.setScalar(s)))
    }
    return {ball,bead,box,cylinder,bar,ring,at,lathe,add}
  }
  function mesh(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices)
    g.computeBoundingSphere()
    return new T.Mesh(g,paint)
  }
  return {...tools(origin),mesh}
}

export function bloom(k,kind=0,size=1){
  const {ball,bead}=k.at(0,0,0,0,0,0,size)
  if(kind===1){
    ball(0xea6867,0,0,0,.73,.96,.61)
    for(const sign of [-1,1])ball(0xff9583,sign*.38,.03,.27,.44,.95,.38,-sign*.27)
    ball(0xffad98,0,-.25,.53,.52,.66,.28,.38)
  }else if(kind===2){
    // A hanging campanula with a curled, five-lobed lip.
    const bell=k.at(0,0,0,0,-.93,.25,size)
    bell.lathe(0x9679df,[[0,-.12],[.59,-.46],[.79,-.56],[.81,-.46],[.57,-.02],[.48,.42],[.24,.61],[0,.66]],0,1,0,0,16)
    for(let i=0;i<5;i++){
      const bud=bell.at(0,0,0,i*Math.PI*.4)
      bud.ball(0xcdb5ff,0,-.47,.62,.435,.245,.238,0,-.51)
      bud.ball(0x659949,0,.5,.245,.149,.266,.119,0,-.59)
    }
    bell.cylinder(0xffdb84,0,-.41,0,.052,.8)
    bell.bead(0xffce61,0,-.825,0,.163)
  }else{
    const n=7
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n
      ball(0xfff9de,-.54*Math.sin(a),.54*Math.cos(a),0,.37,.56,.29,a,.16)
    }
    bead(0xffb72d,0,0,.24,.45)
  }
}

export function sprig(k,kind=0){
  k.bar(0x3b8144,[0,0,0],[0,1.02,0],.034)
  k.ball(0x6da748,-.14,.42,.03,.09,.23,.06,.72)
  k.ball(0x508b46,.13,.58,-.02,.09,.22,.06,-.72)
  bloom(k.at(0,1.02,0,0,-.25),kind,.27)
}

// Soft grounding on counters and pavements. Keep its centre visible through a glass lip.
let shadowTexture
export function softShadow(w,d,opacity=.38){
  if(!shadowTexture){
    const c=document.createElement('canvas')
    c.width=c.height=96
    const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(48,48,0,48,48,48)
    gradient.addColorStop(0,'#49190eff')
    gradient.addColorStop(.47,'#521e11ba')
    gradient.addColorStop(.8,'#65281549')
    gradient.addColorStop(1,'#6d290b00')
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,96,96)
    shadowTexture=new T.CanvasTexture(c)
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
    map:shadowTexture,transparent:true,depthWrite:false,opacity
  }))
  mesh.rotation.x=-Math.PI/2
  mesh.position.y=.003
  return mesh
}
