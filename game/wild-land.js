import * as T from 'three'
import {elevation,paths,clamp} from './wild-trails.mjs?v=1'

// Paint the trail into the turf and the scanned grass with the same world-space UVs.
// Green holds soft contact shadows, visible even beyond the moving shadow camera.
export function landscape(scene,park,lawn,viewDepth){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1536
  const ctx=canvas.getContext('2d')
  ctx.scale(16,16)
  ctx.translate(48,64)
  ctx.fillStyle='black'
  ctx.fillRect(-48,-64,96,96)
  ctx.lineCap=ctx.lineJoin='round'
  ctx.globalCompositeOperation='lighten'
  for(const [i,line] of paths.entries()){
    ctx.beginPath()
    for(const [x,z] of line)ctx.lineTo(x,z)
    for(let j=6;j>=0;j--){
      ctx.lineWidth=(i<2?1.86:1.5)+j*.14
      ctx.strokeStyle='rgb('+Math.round(247*(1-j/7)**1.6)+',0,0)'
      ctx.stroke()
    }
  }
  ctx.globalCompositeOperation='lighter'
  function shade(x,z,r,amount=.48){
    const g=ctx.createRadialGradient(x,z,0,x,z,r)
    g.addColorStop(0,'rgba(0,255,0,'+amount+')')
    g.addColorStop(.64,'rgba(0,255,0,'+amount*.39+')')
    g.addColorStop(1,'rgba(0,255,0,0)')
    ctx.fillStyle=g
    ctx.fillRect(x-r,z-r,2*r,2*r)
  }
  const trailMap=new T.CanvasTexture(canvas)
  trailMap.flipY=false
  lawn.colorSpace=T.SRGBColorSpace
  lawn.wrapS=lawn.wrapT=T.MirroredRepeatWrapping
  lawn.anisotropy=8
  function cover(material,isPark){
    material.onBeforeCompile=shader=>{
      shader.uniforms.lawn={value:lawn}
      shader.uniforms.trailMap={value:trailMap}
      shader.vertexShader='varying vec3 terrainPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nterrainPos=(modelMatrix*vec4(position,1.)).xyz;')
      shader.fragmentShader='varying vec3 terrainPos; uniform sampler2D lawn,trailMap;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 p=terrainPos.xz;
        vec3 fine=texture2D(lawn,p/4.6).rgb;
        vec3 coarse=texture2D(lawn,p.yx/11.).rgb;
        float cloud=.5+.25*sin(.54*p.x+.31*p.y)+.25*sin(.72*p.y-.18*p.x);
        vec3 turf=mix(fine,coarse,.34)*mix(vec3(1.15,.93,1.37),vec3(1.94,1.14,1.05),cloud);
        float pink=1.-smoothstep(3.,12.,distance(p,vec2(-18.,-28.)));
        turf=mix(turf,vec3(.72,.60,.18),pink*.41);
        vec2 bend=.08*sin(p.yx*4.)+.06*sin(p.yx*9.)+.72*(fine.rg-vec2(.16,.48));
        vec2 paint=texture2D(trailMap,(p+vec2(48.,64.)+bend)/96.).rg;
        float path=paint.r*(1.-smoothstep(-3.,.12,p.y))*(.9+fine.r*.39);
        vec3 earth=vec3(.84,.535,.224)*(.86+fine.g*.27+coarse.r*.24);
        turf=mix(turf,earth,clamp(path,0.,1.));
        turf*=1.-paint.g*vec3(.73,.62,.40);
        float mask=${isPark?'(1.-smoothstep(.085,.21,terrainPos.y))*smoothstep(.01,.09,diffuseColor.g-diffuseColor.b)':'1.'};
        diffuseColor.rgb=mix(diffuseColor.rgb,turf,mask);
      `)
    }
    material.customProgramCacheKey=()=>isPark?'park-trail':'outer-trail'
  }
  const grass=new T.MeshStandardMaterial()
  cover(grass,false)
  park.traverse(o=>{
    if(!o.isMesh)return
    cover(o.material,true)
    seeThrough(o.material,viewDepth,true)
  })
  const ring = new T.Shape()
  ring.moveTo(-8,-8).lineTo(-8,8).lineTo(8,8).lineTo(8,-8).closePath()
  const opening=new T.Path()
  opening.moveTo(-7.45,-7.45).lineTo(7.45,-7.45).lineTo(7.45,7.45).lineTo(-7.45,7.45).closePath()
  ring.holes.push(opening)
  const edge=new T.Mesh(new T.ShapeGeometry(ring),grass)
  edge.rotation.x=-Math.PI/2
  edge.position.y=-.045
  edge.receiveShadow=true
  // The scan has no turf under the roots when the trunk fades out.
  const roots=new T.Mesh(new T.PlaneGeometry(6.6,4).rotateX(-Math.PI/2),grass)
  roots.position.set(4.4,-.049,-3.6)
  roots.scale.set(1.04,1,1.65)
  roots.receiveShadow=true
  scene.add(edge,roots)

  function tile(x,z){
    const geo=new T.PlaneGeometry(16,16,32,32).rotateX(-Math.PI/2)
    const {position,normal}=geo.attributes
    const n=new T.Vector3()
    for(let i=0;i<position.count;i++){
      const a=x+position.getX(i),b=z+position.getZ(i)
      position.setY(i,elevation(a,b))
      n.set(elevation(a-.25,b)-elevation(a+.25,b),.5,elevation(a,b-.25)-elevation(a,b+.25)).normalize()
      normal.setXYZ(i,n.x,n.y,n.z)
    }
    const mesh=new T.Mesh(geo,grass)
    mesh.receiveShadow=true
    return mesh
  }
  return {shade,tile}
}

// Open only the section of foliage between the camera and the duck. The original
// park packs turf and tree in a single mesh, so keep every fragment at ground level.
export function seeThrough(material,depth,park=false){
  const prepare=material.onBeforeCompile
  material.onBeforeCompile=shader=>{
    prepare.call(material,shader)
    shader.uniforms.duckDepth=depth
    shader.fragmentShader='uniform float duckDepth;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if(vViewPosition.z<duckDepth-.12 ${park?'&& terrainPos.y>.22':''}){
        vec2 ray=vViewPosition.xy*duckDepth/vViewPosition.z;
        float r=length((ray-vec2(0.,.44))*vec2(1.,.78));
        float edge=smoothstep(.64,.92,r)*smoothstep(.33,1.,vViewPosition.z);
        if(edge<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
      }
    `)
  }
}

// Concentric ridges overlap in depth. The distant snow line is wavy so individual
// rounded peaks catch the light above a lower range of green foothills.
export function horizon(scene){
  const group=new T.Group()
  scene.add(group)
  function ridge(distance,base,top,foot,dark,light,snow=false){
    const segments=640,rows=24
    const geo=new T.PlaneGeometry(1,1,segments,rows)
    const pos=geo.attributes.position, colors=[]
    const shade=new T.Color(dark),sun=new T.Color(light),haze=new T.Color(foot)
    const c=new T.Color(),ice=new T.Color(),warm=new T.Color(0xfff4e0)
    for(let i=0;i<pos.count;i++){
      const a=Math.PI*2*pos.getX(i), t=pos.getY(i)+.5
      const h=top(a),slope=(top(a+.01)-top(a-.01))/(distance*.02)
      const y=base+(h-base)*(1-(1-t)**1.65)
      const r=distance-(1-t)*19+2.3*Math.cos(15*a+2*t)+1.6*Math.sin(24*a-t*3)+.85*Math.sin(a*53-t*4)
      pos.setXYZ(i,Math.sin(a)*r,y,-Math.cos(a)*r)
      const lit=clamp(.43-.48*slope*Math.cos(a-.35)+.12*Math.cos(a*29+t*3)+.12*Math.sin(a*17-t*6))
      c.copy(shade).lerp(sun,lit)
      if(snow){
        const line=26+1.3*Math.sin(a*49)+.67*Math.sin(a*82)+.6*Math.sin(127*a)
        ice.set(0xc6e3f7).lerp(warm,lit)
        c.lerp(ice,clamp((y-line)*1.8))
      }
      c.lerp(haze,(1-t)**1.1)
      colors.push(c.r,c.g,c.b)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,fog:false}))
    group.add(mesh)
  }
  ridge(163,-4,a=>23+6*Math.cos(10*a+2)+5*Math.cos(17*a-1)+2.5*Math.cos(31*a)+.92*Math.sin(67*a)+.39*Math.sin(123*a),
    0xffe6c5,0x83abd9,0xc5d7f1,true)
  ridge(126,-5,a=>15+4*Math.sin(13*a+1)+3*Math.sin(18*a)+1.5*Math.cos(37*a),
    0xffecc7,0x659fb8,0xa8d6cb)
  const near=a=>7.2+2.6*Math.cos(12*a)+1.6*Math.sin(21*a)+1.1*Math.sin(29*a)+.28*Math.cos(54*a)
  ridge(94,-6,near,0xbadaba,0x70ae94,0xc4de87)
  // Little copses along the lower skyline give a sense of the size of the valley.
  const shape=new T.SphereGeometry(1,7,8)
  const pos=shape.attributes.position
  for(let i=0;i<pos.count;i++){
    const s=1-pos.getY(i)*.45
    pos.setXYZ(i,pos.getX(i)*s,pos.getY(i),pos.getZ(i)*s)
  }
  const grove=new T.InstancedMesh(shape,new T.MeshBasicMaterial({fog:false}),234)
  const pose=new T.Object3D()
  for(let i=0;i<grove.count;i++){
    const a=Math.floor(i/3)*.08055+.015*(i%3)+.018*Math.sin(i*2)
    const h=1.18+.58*Math.cos(i*1.8)+.4*Math.sin(a*11)
    const r=91+2.3*Math.cos(15*a+2)+1.6*Math.sin(24*a-3)+.85*Math.sin(a*53-4)
    pose.position.set(r*Math.sin(a),near(a)+.32*h-.32,-r*Math.cos(a))
    pose.scale.set(.38+h*.19,h,.5)
    pose.updateMatrix()
    grove.setMatrixAt(i,pose.matrix)
    grove.setColorAt(i,new T.Color([0x7eb399,0x8dbf98,0x87b999][i%3]))
  }
  group.add(grove)
  return eye=>group.position.set(eye.x,0,eye.z)
}
