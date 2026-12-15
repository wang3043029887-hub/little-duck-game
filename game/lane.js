import * as T from 'three'
export const bend=z=>2.2*Math.sin(-z*.119)
export const curb=x=>T.MathUtils.smoothstep(Math.abs(x),2.85,3.13)*.095

export function makeLane(group,shop,house,garden){
  let seed=91
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const batch=new Map()
  const block=new T.BoxGeometry(),round=new T.SphereGeometry(1,10,7),pot=new T.CylinderGeometry(1,.84,1,20)
  function add(geo,color,x,y,z,w,h,d,yaw=0){
    const key=geo.id+':'+color
    if(!batch.has(key))batch.set(key,{geo,color,poses:[]})
    const m=new T.Object3D()
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=yaw;m.updateMatrix()
    batch.get(key).poses.push(m.matrix)
  }
  const shade=document.createElement('canvas')
  shade.width=shade.height=64
  const brush=shade.getContext('2d'),fade=brush.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'#2a0b07ee');fade.addColorStop(.45,'#32130099');fade.addColorStop(1,'#43160000')
  brush.fillStyle=fade;brush.fillRect(0,0,64,64)
  const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false})
  const quad=new T.PlaneGeometry()
  function shadeAt(x,z,w,h){
    const m=new T.Mesh(quad,shadowMat)
    m.position.set(x,.088,z);m.rotation.x=-Math.PI/2;m.scale.set(w,h,1)
    group.add(m)
  }
  for(const side of [-1,1]){
    for(let i=-3;i<=5;i++){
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
      group.add(model);shadeAt(bend(z)+side*5.4,z,4.4,8)
      for(const j of [-1,1]){
        const pz=z+j*1.99,px=bend(pz)+side*3.87
        shadeAt(px,pz,1.45,1.14)
        add(pot,0xc79873,px,.33,pz,.35,.49,.35)
        add(pot,0xf1be8d,px,.56,pz,.37,.085,.37)
        for(let k=0;k<48;k++){
          const a=k*2.4,r=.32*Math.sqrt(k/48)
          add(round,[0x839032,0x65772e,0x555e22,0xb5aa42][k%4],px+r*Math.cos(a),.86-r*.74,pz+r*Math.sin(a),.105,.12,.105)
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
  for(const {geo,color,poses} of batch.values()){
    const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color}),poses.length)
    poses.forEach((p,i)=>m.setMatrixAt(i,p));group.add(m)
  }
  const arch=new T.Shape()
  arch.moveTo(-6,0);arch.lineTo(-6,4.6);arch.lineTo(-4.7,4.6)
  arch.lineTo(-4.7,5.75);arch.lineTo(-3.6,5.75);arch.lineTo(-3.6,5.1)
  arch.quadraticCurveTo(0,7.65,3.6,5.1)
  arch.lineTo(3.6,5.75);arch.lineTo(4.7,5.75);arch.lineTo(4.7,4.6)
  arch.lineTo(6,4.6);arch.lineTo(6,0)
  const gate=new T.ShapeGeometry(arch),uv=gate.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,.81+.031*uv.getX(i),.416+.055*uv.getY(i))
  const portal=new T.Mesh(gate,new T.MeshBasicMaterial({map:garden}))
  portal.position.set(bend(-31),0,-31)
  group.add(portal)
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
    uniforms:{tile:{value:map}},
    vertexShader:`varying vec3 p;varying vec4 clip;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=clip=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform sampler2D tile;varying vec3 p;varying vec4 clip;
    void main(){
      vec2 q=p.xz/5.4;
      vec3 c=texture2D(tile,q).rgb;
      float noise=texture2D(tile,q*.216).r;
      float side=abs(p.x-2.2*sin(-p.z*.119));
      float glint=smoothstep(.45,.7,noise)*(.5+.5*sin(p.x*2.+p.z*.77));
      vec3 base=pow(c,vec3(2.2))*vec3(.93,.84,.96);
      base+=vec3(1.,.52,.16)*glint*.085;
      base*=1.-.58*smoothstep(2.44,3.,side);
      gl_FragColor=vec4(mix(base,vec3(.92,.51,.28),smoothstep(6.,46.,clip.w)*.55),1.);
      #include <colorspace_fragment>
    }`})
  const floor=new T.Mesh(new T.PlaneGeometry(30,60),material)
  floor.rotation.x=-Math.PI/2;floor.position.z=-3;group.add(floor)
}
