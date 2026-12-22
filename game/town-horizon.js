import * as T from 'three'
import {makeMill} from './town-mill.js'

// Only the high sky follows the camera. Directions are fixed in the world, so
// looking around moves the clouds, but walking doesn't pull them any closer.
function cloudDome(texture){
  const sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{clouds:{value:texture}},
    vertexShader:`varying vec3 direction;
      void main(){
        direction=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`varying vec3 direction;
      uniform sampler2D clouds;
      void main(){
        vec3 d=normalize(direction);
        vec2 uv=vec2(.5+atan(d.x,-d.z)/2.32,asin(d.y)/.70);
        vec3 sky=texture2D(clouds,uv).rgb;
        // Pale lavender above the roofs, keeping the low amber light clear.
        sky=mix(sky,vec3(.665,.68,.76),.34*smoothstep(.04,.23,d.y));
        sky=mix(sky,vec3(.23,.22,.48),smoothstep(.81,1.45,uv.y));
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

export function makeHorizon(group,sky,cottage,tree){
  group.add(cloudDome(sky))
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
    [-12,0,5,7.1,5.2,1.2],[10.5,0,11,6.9,5.3,.9]
  ],[0xd9f287,0xffde72,0xb8ef98,0xf8fa86,0xffb355])
  return makeMill(group,11,3.75,-58)
}
