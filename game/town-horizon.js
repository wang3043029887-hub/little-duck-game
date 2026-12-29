import * as T from 'three'
import {makeMill} from './town-mill.js'
import {bend} from './gate-path.mjs'

// Only the high sky follows the camera. Directions are fixed in the world, so
// looking around moves the clouds, but walking doesn't pull them any closer.
function cloudDome(texture){
  const sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{clouds:{value:texture},hour:{value:0}},
    vertexShader:`varying vec3 direction;
      void main(){
        direction=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`varying vec3 direction;
      uniform sampler2D clouds;
      uniform float hour;
      float noise2(vec2 p){
        return fract(sin(dot(p,vec2(18.24,91.82)))*8401.343);
      }
      void main(){
        vec3 d=normalize(direction);
        vec2 uv=vec2(.5+atan(d.x,-d.z)/2.32,asin(d.y)/.70);
        vec3 sky=texture2D(clouds,uv).rgb;
        // Pale lavender above the roofs, keeping the low amber light clear.
        sky=mix(sky,vec3(.665,.68,.76),.34*smoothstep(.04,.23,d.y));
        sky=mix(sky,vec3(.23,.22,.48),smoothstep(.81,1.45,uv.y));
        if(hour<0.){
          float high=smoothstep(.0,.33,d.y);
          vec3 noon=mix(vec3(.71,.9,.98),vec3(.085,.47,.87),high);
          float cloudsOnly=smoothstep(.48,.82,sky.r);
          sky=mix(noon,vec3(1.,.99,.89),cloudsOnly*.34);
        }else if(hour>0.){
          vec3 night=mix(vec3(.158,.161,.36),vec3(.015,.027,.115),smoothstep(.0,.44,d.y));
          night+=vec3(.055,.043,.084)*sky;
          vec2 skyUV=vec2(atan(d.x,-d.z),asin(d.y))*49.;
          vec2 id=floor(skyUV);
          float star=noise2(id);
          vec2 offset=vec2(noise2(id+3.24),noise2(id+7.61))*.64+.18;
          float r=length(fract(skyUV)-offset);
          float strength=step(.82,star)*smoothstep(.05,.19,d.y);
          night+=vec3(.83,.78,.52)*strength*(1.-smoothstep(.01,.035+.057*star,r));
          float moon=distance(d,normalize(vec3(-.102,.182,-1.)));
          sky=mix(night,vec3(1.,.91,.63),1.-smoothstep(.040,.042,moon))+
            vec3(.27,.21,.14)*exp(-moon*16.);
        }
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=100
  return sky
}

// Each range is a curved slope in world space with its own sunlit crest.
// The warmer, low-contrast foot disappears into the haze of the next valley.
function ridge(group,distance,height,base,shade,sun){
  const geo=new T.PlaneGeometry(280,1,320,12)
  const pos=geo.attributes.position,colors=[]
  const low=new T.Color(base),cool=new T.Color(shade),warm=new T.Color(sun)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),t=pos.getY(i)+.5
    const top=height(x),slope=height(x+.5)-height(x-.5)
    const relief=3*Math.sin(x*.17)+1.7*Math.sin(.37*x)
    pos.setXYZ(i,x,-3+(top+3)*(2*t-t*t),-distance+relief+(1-t)*Math.min(18,distance-39))
    const light=T.MathUtils.clamp(.32-.5*slope+.1*Math.cos(x*.23),0,1)
    const c=low.clone().lerp(cool.clone().lerp(warm,light),t**.84)
    colors.push(c.r,c.g,c.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  group.add(new T.Mesh(geo,new T.MeshBasicMaterial({fog:false,vertexColors:true})))
}

function foothills(group){
  const far=x=>17+4.4*Math.sin(.094*x-1.4)+2.2*Math.sin(.22*x+.9)
    +5.7*Math.exp(-((x+28)**2)/152)
    +1.1*Math.sin(.42*x)+.6*Math.sin(.84*x)+.3*Math.sin(1.71*x)
  const mid=x=>12.4+2.2*Math.cos(x*.14+2.6)+1.3*Math.sin(.3*x)+.36*Math.cos(.77*x)
  const near=x=>4.3+1.12*Math.sin(x*.2-1)+.45*Math.sin(.43*x)+1.55*Math.cos(.08*x)
  ridge(group,115,far,0xffdec9,0xb6a0ac,0xf9c1a2)
  ridge(group,83,mid,0xffd4ab,0xa08b86,0xeebb89)
  ridge(group,61,near,0xd6a46c,0x93844f,0xffce73)
  ridge(group,46,x=>1.8+.6*Math.sin(x*.51),0xa87a4b,0x827c38,0xffbf58)

  // Small groups of tapered poplars pick out the ridgeline at the back of town.
  const shape=new T.SphereGeometry(1,9,10)
  const pos=shape.attributes.position
  for(let i=0;i<pos.count;i++){
    const s=1-pos.getY(i)*.47
    pos.setXYZ(i,pos.getX(i)*s,pos.getY(i),pos.getZ(i)*s)
  }
  shape.computeVertexNormals()
  const poplars=new T.InstancedMesh(shape,new T.MeshLambertMaterial({fog:false}),60)
  poplars.userData.fixed=true
  const pose=new T.Object3D()
  for(let i=0;i<poplars.count;i++){
    const x=6.7*(Math.floor(i/3)-10)+1.2*(i%3)+2*Math.sin(Math.floor(i/3)*1.78)
    const h=2.7+1.1*Math.sin(i*2.1)
    pose.scale.set(.5,h*.63,.55)
    pose.position.set(x,near(x)+h*.14,-61+3*Math.sin(x*.17)+1.7*Math.sin(.37*x))
    pose.rotation.z=.06*Math.cos(i)
    pose.updateMatrix()
    poplars.setMatrixAt(i,pose.matrix)
    poplars.setColorAt(i,new T.Color([0xc3ab8a,0xb3a387,0xcfbb7b][i%3]))
  }
  group.add(poplars)
}

// Reuse one textured model for each family, preserving baked shading and
// varying scale, aspect, tint and rotation without duplicating the textures.
function instances(group,source,placements,tints){
  const mesh=source.getObjectByProperty('isMesh',true)
  const mat=new T.MeshLambertMaterial({map:mesh.material.map})
  mat.emissiveMap=mat.map
  mat.emissive.set(0x564638)
  const batch=new T.InstancedMesh(mesh.geometry,mat,placements.length)
  batch.userData.fixed=true
  const pose=new T.Object3D()
  placements.forEach(([x,y,z,height,width,yaw],i)=>{
    pose.position.set(x,y,z)
    pose.rotation.y=yaw
    pose.scale.set(width,height,width)
    pose.updateMatrix()
    batch.setMatrixAt(i,pose.matrix)
    batch.setColorAt(i,new T.Color(tints[i%tints.length]))
  })
  group.add(batch)
}

// Side views from a shop entrance used to see the end of the road plane.
// Two instance batches form the yards, with a continuous belt of low hills
// beyond them. The distant trees share the town's existing textured mesh.
function backyards(group){
  const wood=[],leaves=[],trees=[],matrix=new T.Object3D(),color=new T.Color()
  for(const side of [-1,1]){
    for(let i=-6;i<=6;i++){
      const z=i*6.6
      leaves.push([0x87a55e,side*(20+Math.sin(i)*3),-.7,z,10,4+.83*Math.sin(i*2+side),8])
      leaves.push([0x749264,side*(35+Math.cos(i)*6),-2,z,14,9+3*Math.cos(i*1.7),11])
      if(i<=3&&(i+side)%3!==0)trees.push([side*(13+Math.cos(i*2)*2),0,z+1.85,5.4+.6*Math.sin(i),4.8,i*2])
    }
    for(let i=0;i<45;i++){
      const z=10-i*.98,x=bend(z)
      wood.push([0x81a54e,x+side*9.14,.004,z,7.52,.125,1.02])
      const y=.91+.13*Math.cos(i*2.4)
      leaves.push([[0x729a39,0x8da745,0x5b883d][i%3],x+side*7.53,.75,z,1.18,y,1.1])
      leaves.push([i%2?0x487646:0x7e992d,x+side*9.4,1.09,z,1.32,1.6+.6*Math.sin(i),1.34])
      for(let j=0;j<3;j++){
        const d=z+j*.327,p=bend(d)+side*5.94,h=.74+.078*Math.sin(i*2+j)
        wood.push([j%2?0xd28649:0xcb7540,p,h/2,d,.116,h,.257])
        leaves.push([0xe6a663,p,h,d,.058,.115,.131])
        for(const a of [.255,.54])wood.push([0x995332,p+side*.076,a,d,.078,.107,.37])
        const b=p+side*.55
        leaves.push([j%2?0x7fa342:0x448647,b,.614,d,.53,.467+.08*Math.cos(i+j),.455])
        if((i+j)%3!==2)leaves.push([[0xffdf9a,0xff8ba0,0xffda64][(i+j*2)%3],b-.36*side,.92+.098*Math.sin(i),d,.112,.104,.099])
      }
    }
  }
  for(const [geo,data] of [[new T.BoxGeometry(),wood],[new T.SphereGeometry(1,8,6),leaves]]){
    const batch=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),data.length)
    batch.userData.fixed=true
    batch.userData.foliage=data===leaves
    data.forEach(([c,x,y,z,w,h,d],i)=>{
      matrix.position.set(x,y,z)
      matrix.scale.set(w,h,d)
      matrix.updateMatrix()
      batch.setMatrixAt(i,matrix.matrix);batch.setColorAt(i,color.set(c))
    })
    group.add(batch)
  }
  return trees
}
export function makeHorizon(group,sky,cottage,tree){
  const dome=cloudDome(sky),backdrop=new T.Group()
  group.add(dome,backdrop)
  group=backdrop
  foothills(group)
  instances(group,cottage,[
    [-22,1,-40,7.6,6.4,-1.4],[-15,1,-44,6.6,5.4,-1.5],
    [-10,1.3,-48,8.2,5.6,-.98],[-4,.4,-44,5.8,5.4,-1.27],
    [3,.9,-46,6.6,6.2,-1.98],[9,0,-44,5.7,5.7,-1.9],
    [16,1,-47,7,6.1,-1.38],[22,1,-46,6.2,6,-1.5]
  ],[0xffeabc,0xffcebc,0xffefeb])
  instances(group,tree,[
    [-9.05,0,-34,5.55,4.38,-.7],[5.45,0,-35.6,4.18,3.82,1.42],
    [-5,.1,-40,4.45,4.2,1.4],[12.6,0,-40,6.86,5.7,-1.2],
    [-14.4,0,-36,6.4,4.7,1.42],[17,0,-37,6.7,5.5,.1],
    [-17,1,-50,7.7,6.5,.45],[5.8,1,-51,5.8,5.1,2.15],
    [-11.8,0,-22,7.3,6.45,1.5],[12.8,0,-18,6.88,5.4,.3],
    [-10,0,-8,7.25,5.5,2.9],[12.1,0,-4,7.7,5.7,-.75],
    [-12,0,5,7.1,5.2,1.2],[10.5,0,11,6.9,5.3,.9],
    ...backyards(group)
  ],[0xd9f287,0xffde72,0xb8ef98,0xf8fa86,0xffb355])
  const spin=makeMill(group,11,3.75,-58)
  spin.light=id=>{
    dome.material.uniforms.hour.value=id==='day'?-1:id==='night'?1:0
    for(const child of group.children)if(child.material?.isMeshBasicMaterial){
      child.material.color.set(id==='night'?0x626ba5:id==='day'?0xe2faff:0xffffff)
    }
  }
  return spin
}
