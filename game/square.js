import * as T from 'three'

export function makeSquare(plaza,street){
  // The skyline ends at the curb. Only the paving repeats under the player.
  function panel(x,w,u0,u1){
    const geo=new T.PlaneGeometry(w,6.8)
    const uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,T.MathUtils.lerp(u0,u1,uv.getX(i)),.416+.584*uv.getY(i))
    const wall=new T.Mesh(geo,new T.MeshBasicMaterial({map:street}))
    wall.position.set(x,3.4,-5.6)
    plaza.add(wall)
  }
  panel(0,25,0,1)
  panel(-32.5,40,.65,0)
  panel(32.5,40,1,.957)
  const tile=document.createElement('canvas')
  tile.width=1152;tile.height=288
  const img=street.image
  tile.getContext('2d').drawImage(img,img.width*.15,img.height*.63,img.width*.7,img.height*.29,0,0,1152,288)
  const bricks=new T.CanvasTexture(tile)
  bricks.colorSpace=T.SRGBColorSpace
  bricks.wrapS=bricks.wrapT=T.MirroredRepeatWrapping
  bricks.repeat.set(10,8)
  bricks.anisotropy=8
  const floor=new T.Mesh(new T.PlaneGeometry(100,36),new T.MeshBasicMaterial({map:bricks}))
  floor.rotation.x=-Math.PI/2
  floor.position.set(0,0,12)
  plaza.add(floor)
  const materials=new Map()
  function box(x,y,z,w,h,d,color){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}))
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),materials.get(color))
    mesh.position.set(x,y,z)
    plaza.add(mesh)
    return mesh
  }
  const shade=document.createElement('canvas')
  shade.width=shade.height=128
  const ctx=shade.getContext('2d'), gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'#381403ee');gradient.addColorStop(.7,'#481902ac');gradient.addColorStop(1,'#48190200')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false})
  function contact(x,z,w,d){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,d),mat)
    mesh.rotation.x=-Math.PI/2
    mesh.position.set(x,.008,z)
    plaza.add(mesh)
  }
  for(const [x,w] of [[-4.55,7.25],[1.36,5.1]]){
    contact(x,-1.65,w*1.32,5.3)
    box(x,-.09,-2.45,w,.16,5.4,0xb78058)
  }
  // Low sandstone edging sits flush with the walking surface.
  for(let i=-28;i<7;i++){
    const x=i*.58+.29
    box(x,.014,.225,.573,.028,.38,i%3===0?0xdba87c:0xecc399)
  }
  // Rows of small townhouses frame the pedestrian square.
  for(const [i,x] of [-18.6,-14.6,-10.6,12.7,16.7,20.7].entries()){
    const h=[4.4,5.6,3.7,4.6,5.3,3.8][i],z=-1.1-(i%3)*.45
    box(x,h/2,z-1.6,3.94,h,3.2,[0xffc787,0xffdaab,0xf1a181][i%3])
    box(x,.18,z,4,.36,.22,0xc88861)
    for(const side of [-1,1]){
      const roof=box(x+side,h+.56,z-1.6,2.54,.2,3.65,i%2?0x38797a:0xa84635)
      roof.rotation.z=-side*.54
    }
    box(x,h,z-1.6,4.08,.18,3.34,0x773f2e)
    box(x,2.33,z-1.6,4.04,.12,3.3,0xffdda8)
    for(const side of [-1,1]){
      box(x+side*1.88,h*.5,z,.18,h,.16,0x975330)
      box(x+side,h+.56,z+.21,2.54,.12,.15,0x6e3523).rotation.z=-side*.54
      for(const y of [1.35,h-.85]){
        box(x+side*1.98,y,z-1.5,.1,1.24,1.08,0x723920)
        box(x+side*2.04,y,z-1.5,.05,1,.88,0xffbf48)
        box(x+side*2.07,y,z-1.5,.06,1,.07,0x723920)
        box(x+side*2.07,y,z-1.5,.06,.07,1,0x723920)
      }
    }
    const gable=new T.CylinderGeometry(1,1,3.3,3)
    const front=new T.Mesh(gable,materials.get(0xffc787))
    front.rotation.x=-Math.PI/2
    front.scale.set(2.28,1, .86)
    front.position.set(x,h+.39,z-1.6)
    plaza.add(front)
    box(x,1,z,1.1,2,.2,0x864127)
    box(x,.06,z+.2,1.42,.12,.52,0xe8be8b)
    for(const dx of [-1.22,1.22])for(const y of [1.35,h-.85]){
      box(x+dx,y,z,.94,1.2,.15,0x783e2a)
      box(x+dx,y,z+.085,.8,1.06,.04,0xffc455)
      box(x+dx,y,z+.11,.06,1.08,.05,0x743a28)
      box(x+dx,y,z+.11,.84,.06,.05,0x743a28)
      box(x+dx,y-.6,z+.1,1.12,.11,.32,0xffdda8)
    }
    contact(x,z,6,2)
  }
}
