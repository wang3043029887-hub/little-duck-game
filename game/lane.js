import * as T from 'three'
import {businessAt,makeShops} from './town-houses.js'
import {bend,gateZ,gateX,yaw as archYaw,scale as archScale} from './gate-path.mjs'
export {bend}
export const curb=x=>T.MathUtils.smoothstep(Math.abs(x),2.85,3.13)*.095

export function makeLane(group,shop,house){
  let seed=91
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const batch=new Map()
  const block=new T.BoxGeometry(),round=new T.SphereGeometry(1,10,7),pot=new T.CylinderGeometry(1,.84,1,20)
  function add(geo,color,x,y,z,w,h,d,yaw=0,pitch=0){
    if(!batch.has(geo))batch.set(geo,[])
    const m=new T.Object3D()
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(pitch,yaw,0);m.updateMatrix()
    batch.get(geo).push([m.matrix,color])
  }
  const shade=document.createElement('canvas')
  shade.width=shade.height=64
  const brush=shade.getContext('2d'),fade=brush.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'#2a0b07ee');fade.addColorStop(.45,'#32130099');fade.addColorStop(1,'#43160000')
  brush.fillStyle=fade;brush.fillRect(0,0,64,64)
  const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false})
  const quad=new T.PlaneGeometry()
  const shadeAt=(x,z,w,h)=>add(quad,0xffffff,x,.088,z,w,h,1,0,-Math.PI/2)
  for(const side of [-1,1]){
    for(let i=-3;i<=4;i++){
      const z=-i*6.8+(side===1?-1.8:0), boutique=i===0&&side===-1
      const model=(boutique?shop:house).scene.clone()
      const w=boutique?7.05:5.85+random()*.83
      const yaw=Math.atan2(-.262*Math.cos(z*.119),1)
      const offset=4.22+w*(boutique?.375:.456)
      model.position.set(bend(z)+side*offset*Math.cos(yaw),.05,z-side*offset*Math.sin(yaw))
      model.rotation.y=yaw+(side===1?Math.PI:0)
      model.scale.set(w,w*(boutique?1:.89+.25*random()),w)
      model.traverse(o=>{
        if(!o.isMesh)return
        const mat=o.material=o.material.clone()
        mat.metalness=0;mat.roughness=.82
        mat.color.set([0xffebe4,0xfff6ee,0xffdbbd,0xfff4d8][(i+4+side)%4])
        mat.emissiveMap=mat.map;mat.emissive.set(0x653626)
      })
      const place=businessAt(side,z)
      if(!place?.model){
        if(boutique)model.userData.destination='boutique'
        group.add(model)
        shadeAt(bend(z)+side*5.4,z,4.4,8)
      }
      for(const j of [-1,1]){
        const pz=z+j*1.99,px=bend(pz)+side*3.87
        if(pz < -28.7 || (j===1 && ['bakery','florist','post'].includes(place?.id))) continue
        shadeAt(px,pz,1.45,1.14)
        add(pot,0xc79873,px,.33,pz,.35,.49,.35)
        add(pot,0x94533b,px,.49,pz,.348,.055,.348)
        add(pot,0xf1be8d,px,.56,pz,.37,.085,.37)
        add(pot,0xb7764c,px,.116,pz,.306,.06,.306)
        const variety=(i+4)*2+(j===side?1:0)+(side===1?2:0)
        const crest=.89+.095*Math.sin(variety*4)
        for(let k=0;k<48;k++){
          const a=k*2.4,r=.32*Math.sqrt(k/48)
          add(round,[0x839032,0x65772e,0x555e22,0xb5aa42][k%4],px+r*Math.cos(a),crest-r*.74,pz+r*Math.sin(a),.105,.12,.105)
        }
        // Echo the flowers on the arch, with occasional foliage-only pots.
        if(variety%3!==0)for(let n=0;n<3;n++){
          const a=variety+n*2.09,x=px+.22*Math.cos(a),z=pz+.22*Math.sin(a)
          const y=crest+.014+.05*Math.sin(a)
          for(let k=0;k<5;k++){
            const b=k*Math.PI*.4+a
            add(round,variety%2 && n!==1?0xff9183:0xffede0,
              x+.075*Math.cos(b),y+.067*Math.sin(b),z-.036*Math.sin(b),.062,.06,.05)
          }
          add(round,0xffb733,x,y+.014,z+.04,.053,.052,.04)
        }
      }
    }
    for(let i=-84;i<65;i++){
      const z=i*.42,x=bend(z),yaw=Math.atan(-.262*Math.cos(z*.119))
      add(block,0x624f48,x+side*5.05,.01,z,4.12,.115,.46,yaw)
      for(let j=0;j<5;j++){
        add(block,[0x8e8578,0x847e70,0x938d7c,0x828177][Math.floor(random()*4)],x+side*(3.34+j*.47),.068,z,.462,.027,.413/Math.cos(yaw),yaw)
      }
      add(block,i%3?0xe0ae87:0xf3c8a0,x+side*3,.04,z,.21,.12,.411/Math.cos(yaw),yaw)
    }
  }
  // Continue the garden past the pillars so a sideways glance never sees the road end.
  for(const side of [-1,1]){
    const c=Math.cos(archYaw),s=Math.sin(archYaw)
    function shrub(color,u,y,v,r,h,d){
      add(round,color,gateX+c*side*u+s*v,y,gateZ-s*side*u+c*v,r,h,d,archYaw)
    }
    const offset=side*3.43*archScale
    shadeAt(gateX+offset*c,gateZ-offset*s,4.9,3.5)
    for(let i=0;i<9;i++){
      const u=4.36+i*.52
      const h=1.16+random()*.42
      shrub(0x56712d,u,h*.52,-.6,.88,h*.82,.85)
      shrub(0x799334,u,h,-.55,.71,h*.52,.76)
      for(let j=0;j<9;j++){
        const x=u+random()*.46-.23,y=.11+random()*h
        const z=.92-y*.65+random()*.2
        shrub([0x65772e,0x839032,0xb5aa42][j%3],x,y,z,.31,.32,.35)
        if(j%3===0){
          for(let k=0;k<5;k++){
            const a=k*Math.PI*.4
            shrub(i%2?0xffede0:0xff9183,x+.08*Math.cos(a),y+.08*Math.sin(a),z+.32,.068,.065,.05)
          }
          shrub(0xffb733,x,y,z+.365,.058,.06,.05)
        }
      }
    }
  }
  const shadeColor=new T.Color()
  for(const [geo,poses] of batch){
    const m=new T.InstancedMesh(geo,geo===quad?shadowMat:new T.MeshStandardMaterial(),poses.length)
    m.userData.fixed=true
    m.userData.foliage=geo===round
    m.userData.walkable=geo===block
    poses.forEach(([p,color],i)=>{
      m.setMatrixAt(i,p)
      if(geo!==quad)m.setColorAt(i,shadeColor.set(color))
    })
    group.add(m)
  }
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#423138';ctx.fillRect(0,0,1024,1024)
  for(let y=0;y<16;y++)for(let x=-1;x<8;x++){
    const l=x*128+(y%2)*64,t=y*64
    ctx.beginPath();ctx.roundRect(l+1,t+1,126,62,7)
    ctx.fillStyle='hsl('+(12+random()*16)+' 19% '+(40+random()*17)+'%)'
    ctx.fill();ctx.strokeStyle='#624944';ctx.stroke()
    ctx.beginPath();ctx.moveTo(l+7,t+3);ctx.lineTo(l+121,t+3);ctx.strokeStyle='#ffddb488';ctx.lineWidth=2;ctx.stroke()
  }
  const pixels=ctx.getImageData(0,0,1024,1024)
  for(let i=0;i<pixels.data.length;i+=4){
    const n=(random()-.5)*24
    for(let j=0;j<3;j++)pixels.data[i+j]+=n
  }
  ctx.putImageData(pixels,0,0)
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
  const material=new T.ShaderMaterial({
    uniforms:{tile:{value:map},hour:{value:0}},
    vertexShader:`varying vec3 p;varying vec4 clip;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=clip=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform sampler2D tile;uniform float hour;varying vec3 p;varying vec4 clip;
    void main(){
      vec2 q=p.xz/5.4;
      vec3 c=texture2D(tile,q).rgb;
      float noise=texture2D(tile,q*.216).r;
      float side=abs(p.x-2.2*sin(-p.z*.119));
      float glint=smoothstep(.45,.7,noise)*(.5+.5*sin(p.x*2.+p.z*.77));
      vec3 base=pow(c,vec3(2.2))*vec3(.93,.84,.96);
      base+=vec3(1.,.52,.16)*glint*.085;
      base*=1.-.58*smoothstep(2.44,3.,side);
      vec3 haze=vec3(.92,.51,.28);
      if(hour>0.){
        float lamps=cos((p.z-.8)*.923+sign(p.x-2.2*sin(-p.z*.119))*1.);
        float spill=smoothstep(.18,1.,lamps)*smoothstep(.65,3.3,side);
        base=base*vec3(.44,.48,.79)+vec3(.22,.103,.036)*spill;
        haze=vec3(.15,.108,.33);
      }else if(hour<0.){
        base*=vec3(1.19,1.34,1.33);
        haze=vec3(.72,.93,.99);
      }
      gl_FragColor=vec4(mix(base,haze,smoothstep(6.,46.,clip.w)*.55),1.);
      #include <colorspace_fragment>
    }`})
  const floor=new T.Mesh(new T.PlaneGeometry(30,60),material)
  floor.userData.walkable=true
  floor.name='street-floor'
  floor.rotation.x=-Math.PI/2;floor.position.z=-3;group.add(floor)
  return makeShops(group)
}
