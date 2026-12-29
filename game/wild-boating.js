import * as T from 'three'
import {carve,mould,tendril} from './wild-craft.js'

const {PI,sqrt}=Math
const board=new T.BoxGeometry(1,1,1,3,3,3)
const plank=board.attributes.position.array
for(let i=0;i<plank.length;i++)if(Math.abs(plank[i])<.3)plank[i]=Math.sign(plank[i])*.1

export function bridgeHalf(leaf,bank,height){
  const k=carve(leaf,'拱桥 · '+(bank>0?'南岸':'北岸'))
  for(let i=0;i<10;i++){
    const z=-bank*(i+.5)*.295
    // The top of each board is also the walkable height sampled by bridgeHeight.
    k.add(board,[0xbc835b,0xd79e6b,0xcb9061][i%3],0,height(z)-.05,z,2.04,.13,.289,0,0,0,.019)
  }
  const dark=0x91563b,wood=0xb77246,gold=0xe2a956
  for(const s of [-1,1]){
    const x=s*.99
    let prev
    for(const t of [.22,1.52,2.82]){
      const z=-bank*t,deck=height(z),cap=.58+.46*deck
      const post=k.at(x,cap,z)
      post.add(board,dark,0,-cap/2-.075,0,.153,cap+.01,.153,0,0,0,.018)
      post.add(board,wood,0,-.082,0,.193,.069,.193,0,0,0,.016)
      post.lathe(gold,[[0,-.05],[.105,-.05],[.11,-.04],[.109,.006],[.093,.017],
        [.087,.048],[.047,.083],[0,.092]],0,1,0,0,16)
      k.cylinder(gold,x+s*.078,cap-.163,z,.034,.015,0,PI/2)
      if(prev){
        const rail=(c,y,r)=>k.bar(c,[x,prev.cap-y,prev.z],[x,cap-y,z],r)
        rail(wood,.161,.059)
        rail(gold,.107,.018)
        k.bar(dark,[x,prev.deck-.04,prev.z],[x,deck-.04,z],.086)
      }
      prev={z,cap,deck}
    }
  }
  return k.finish()
}

export function bankStones(group,center){
  const k=carve(group,'河滩卵石')
  const banks=[[],[]]
  const pebble=mould(10,6,(x,y,z)=>[x*(1-.14*y),y+.11*x*z,z*(1-.17*x)])
  for(let i=0;i<88;i++){
    const x=Math.sin(i*13.57)*17
    if(Math.abs(x-.9)<1.3||Math.abs(x+2)<1)continue
    if(banks[i%2].some(u=>Math.abs(x-u)<.19))continue
    banks[i%2].push(x)
    const z=center(x)+(i%2?1:-1)*(2.28+.13*Math.sin(i))
    k.add(pebble,[0xd8c5a7,0xaaa995,0xb6b3a2,0x9b9e8d][i%4],x,.01,z,
      .14+.12*Math.cos(i),.11,.17,.42*Math.sin(x))
  }
  k.finish()
}

export function duckBoat(boat,time){
  const k=carve(boat,'小鸭船 · 木甲板和羽翼船舷',.51)
  const egg=0xffcd54,butter=0xffe189,ivory=0xffefc2
  // Elliptical hull, rolled gunwale and inset slatted floor all follow one
  // section. Keep the bow low enough for the passenger to see across it.
  function shell(color,profile){
    const part=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),48)
    k.add(part,color,0,0,0,1,1,.59)
  }
  shell(0xd68140,[[0,-.187],[.68,-.144],[.889,-.011],[.951,.071],[.979,.117]])
  shell(egg,[[.968,.103],[.994,.151],[1,.201],[.982,.263],[.918,.326],[.849,.372]])
  shell(ivory,[[.976,.11],[.988,.122],[.992,.139],[.99,.149]])
  shell(0xe09a4d,[[.897,.34],[.907,.354],[.899,.373],[.878,.381]])
  shell(ivory,[[.878,.363],[.894,.387],[.882,.412],[.845,.438],[.781,.452],[.714,.445],[.683,.42],[.68,.39]])
  shell(0xc18151,[[0,.389],[.71,.389],[.71,.434],[0,.434]])
  for(const z of [-.266,-.089,.089,.266]){
    const x=.699*sqrt(1-(z/.411)**2)
    k.bar(0x9f623d,[-x,.434,z],[x,.434,z],.005)
  }
  const tail=mould(14,8,(x,y,z)=>[x*(1-.28*y),y,z])
  for(const d of [-1,1]){
    const relief=(x,y,z)=>[x,y*(.9+.28*x)+.43*x*x,z+d*.68*(x-x*x)]
    const wing=mould(22,12,relief)
    k.add(wing,0xe9a13f,-.11,.23,d*.523,.473,.151,.112)
    k.add(wing,butter,-.11,.245,d*.538,.462,.14,.119)
    for(let n=-1;n<=1;n++){
      const feather=[]
      for(let j=0;j<6;j++){
        const u=-.03-.11*j-.074*n,v=.29*n+.014*j
        const [a,b,c]=relief(u,v,d*sqrt(1-u*u-v*v))
        feather.push([-.11+.462*a,.245+.14*b,d*.538+.119*c])
      }
      tendril(k,0xffefbb,feather,.012,8,6)
    }
    k.add(tail,egg,-.879,.353,d*.106,.103,.205,.106,0,d*.42,.78)
  }
  k.add(tail,butter,-.898,.379,0,.106,.22,.115,0,0,.86)

  const head=mould(28,17,(x,y,z)=>[x*(1-.09*y),y,z*(1-.14*y)])
  k.add(head,egg,.835,.49,0,.298,.281,.304)
  k.ball(egg,.771,.764,.017,.064,.092,.063,.72)
  k.ball(0xffd773,.843,.775,-.014,.066,.087,.053,.32)
  k.ball(0xe46d39,1.143,.418,0,.133,.05,.134,-.09)
  k.ball(0x9d4e35,1.142,.435,0,.146,.024,.139)
  k.ball(0xff9343,1.126,.46,0,.173,.059,.154,-.09)
  for(const d of [-1,1]){
    k.ball(0xb56739,1.177,.507,d*.051,.014,.006,.009,-.22)
    k.ball(0x332633,.966,.544,d*.254,.046,.051,.041)
    k.bead(0xfffae6,.981,.563,d*.287,.014)
    k.ball(0xf58f78,.941,.459,d*.288,.057,.028,.015,.012,0,d*.342)
  }
  k.finish()
  // Pin the contact shadow and the thin ripple to the waterline while the
  // hull bobs. They rotate with the boat and never follow it onto the bank.
  const wake=new T.Mesh(new T.PlaneGeometry(2.8,1.76).rotateX(-PI/2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time},
    vertexShader:`varying vec2 p;
      void main(){
        p=position.xz;
        vec4 world=modelMatrix*vec4(position,1.);
        world.y=.006;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`varying vec2 p; uniform float time;
      void main(){
        float r=length(p*vec2(1.,1.69));
        float shade=.33*(1.-smoothstep(.91,1.12,r));
        float ripple=1.-smoothstep(.005,.026,abs(r-1.092-.028*sin(time*3.+p.x*11.)));
        ripple*=smoothstep(-.25,.61,sin(19.*p.x+2.*time+7.*p.y));
        float line=ripple*.72;
        gl_FragColor=vec4(mix(vec3(.01,.17,.23),vec3(.89,1.,.98),line),max(shade,line));
        #include <colorspace_fragment>
      }`
  }))
  boat.add(wake)
}
