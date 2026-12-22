import * as T from 'three'
import {makeFishing} from './wild-fishing.js?v=1'
import {poolRadius} from './wild-trails.mjs?v=1'

export const center = x=>-12+.65*Math.sin(x*.39)
export function createRiver(scene,player,onCatch,onCruise){
  const angling=makeFishing(onCatch)
  const hint=document.createElement('div')
  hint.className='river-hud'
  hint.hidden=true
  hint.setAttribute('aria-live','polite')
  document.body.append(hint)
  const icons={
    paddle:'<path stroke="#754528" stroke-width="5" d="M8 24 26 6m-2-2 4 4"/><path stroke="#ffc15a" d="M8 24 26 6m-2-2 4 4"/><path fill="#ffac32" d="M3 24l6-8 5-1 3 3-1 5-8 6z"/><path stroke="#fff1ac" d="m8 23 3-4"/>',
    float:'<path d="M18 12 21 3M12 26l-1 3"/><g transform="rotate(19 16 17)"><ellipse cx="16" cy="17" rx="8" ry="10" fill="white"/><path fill="#ff7660" d="M8 17a8 10 0 0 1 16 0Z"/><path stroke="white" d="m12 13 2-2"/></g><path stroke="#39aac0" d="M2 25q4 3 8 0m9 1q5 3 10-1"/>',
    anchor:'<g stroke="#25585c" fill="#75d4df"><circle cx="16" cy="7" r="4"/><path stroke-width="4" d="M16 12v15m-7-12h14M4 20q12 17 24 0"/><path stroke="#84dbe2" d="M16 12v15m-7-12h14M4 20q12 17 24 0"/><path d="m3 24 1-6 6 2m12 0 6-2 1 6"/></g>'
  }
  function item(icon,label,key){
    const action=key==='E'||key==='F'
    const el=document.createElement(action?'button':'span')
    el.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="#74432c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[icon]+'</svg>'
    el.title=label
    if(key)el.setAttribute('aria-label',label+' '+key)
    if(key||icon==='anchor')el.append(label.slice(0,2))
    if(key){
      const cap=document.createElement('kbd')
      cap.textContent=key
      el.append(cap)
    }
    if(action)el.onclick=()=>{interact('Key'+key);el.blur()}
    return el
  }
  // Keep the same four keycaps when the bridge changes the other actions.
  const paddle=item('paddle','划船')
  const pad=document.createElement('span')
  pad.className='river-pad'
  pad.setAttribute('aria-label','W A S D 或方向键')
  let touch=null
  function dropPaddle(){touch=null}
  const caps=Array.from('WASD',(letter,i)=>{
    const key=document.createElement('button')
    key.type='button'
    key.setAttribute('aria-label',['向前划','向左划','向后划','向右划'][i])
    key.textContent=letter
    key.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return
      key.setPointerCapture(e.pointerId)
      touch={key,until:Infinity}
    }
    key.onpointercancel=key.onlostpointercapture=()=>{if(touch?.key===key&&touch.until===Infinity)dropPaddle()}
    key.onpointerup=()=>{if(touch?.key===key)touch.until=performance.now()+90}
    key.onclick=e=>{
      if(e.detail===0)touch={key,until:performance.now()+290}
      key.blur()
    }
    pad.append(key)
    return key
  })
  addEventListener('blur',dropPaddle)
  function paddleInput(input){
    if(!touch)return
    if(!boating||angling.active||hint.hidden||performance.now()>touch.until){dropPaddle();return}
    if(input.x||input.z)return
    const i=caps.indexOf(touch.key)
    input.x=[0,-1,0,1][i]
    input.z=[-1,0,1,0][i]
    input.gait='Walk'
  }
  paddle.append(pad)
  let lastX=0,lastZ=0
  function showDirection({x,z}){
    if(x===lastX && z===lastZ)return
    lastX=x
    lastZ=z
    caps[0].classList.toggle('down',z<0)
    caps[1].classList.toggle('down',x<0)
    caps[2].classList.toggle('down',z>0)
    caps[3].classList.toggle('down',x>0)
  }
  function renderHint(state){
    if(hint.dataset.state===state)return
    const previous=hint.dataset.state
    hint.dataset.state=state
    const fishing=()=>item('float','钓鱼','F')
    // Don't disconnect a held key while crossing the bridge.
    if(['row','bridge'].includes(state)&&['row','bridge'].includes(previous)){
      hint.lastElementChild.replaceWith(state==='row'?item('anchor','靠岸','E'):item('anchor','过桥后靠岸'))
      return
    }
    switch(state){
      case 'row': hint.replaceChildren(paddle,fishing(),item('anchor','靠岸','E'));break
      case 'board': hint.replaceChildren(item('paddle','上船','E'),fishing());break
      case 'bank': hint.replaceChildren(fishing());break
      case 'bridge': hint.replaceChildren(paddle,fishing(),item('anchor','过桥后靠岸'));break
    }
  }
  const group=new T.Group()
  scene.add(group)
  const strip=new T.PlaneGeometry(144,4.6,288,1)
  strip.rotateX(-Math.PI/2)
  const water=new T.Mesh(strip,new T.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`varying vec2 river;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        river=vec2(p.x,position.z);
        p.z+=-12.+.65*sin(p.x*.39);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`varying vec2 river;
      uniform float time;
      void main(){
        float x=river.x,z=river.y;
        float wave=sin(z*18.+sin(x*2.+time)*1.2+time);
        float foam=smoothstep(.94,1.,wave)*smoothstep(.5,.95,sin(x*3.-time+z*5.));
        vec3 col=mix(vec3(.038,.39,.56),vec3(.24,.78,.68),smoothstep(.2,2.3,abs(z)));
        col+=foam*.34+.025*wave+smoothstep(2.17,2.3,abs(z))*.38;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  water.frustumCulled=false
  scene.add(water)
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,20,14)
  const materials=new Map()
  function part(parent,shape,color,x,y,z,w,h,d){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}))
    const mesh=new T.Mesh(shape,materials.get(color))
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    mesh.castShadow=true
    mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
  const bridgeX=.9,bridgeZ=center(bridgeX)
  function height(z){return .29*Math.max(0,1-((z-bridgeZ)/2.95)**2)}
  // Opposing leaves pivot at the banks. Opening depends on distance, so reversing is safe.
  const leaves=[]
  for(const bank of [-1,1]){
    const leaf=new T.Group()
    leaf.position.set(bridgeX,0,bridgeZ+bank*2.95)
    group.add(leaf)
    for(let i=0;i<10;i++){
      const z=-bank*(i+.5)*.295
      part(leaf,cube,i%2?0xb77342:0xd4945f,0,height(leaf.position.z+z)-.05,z,2.04,.13,.289)
    }
    for(const side of [-1,1]){
      for(const distance of [.22,1.52,2.82]){
        part(leaf,cube,0x824023,side,.31,-bank*distance,.14,.78,.14)
        part(leaf,ball,0xf0b360,side,.72,-bank*distance,.11,.09,.11)
      }
      part(leaf,cube,0xaa5331,side,.58,-bank*1.5,.11,.12,2.78)
    }
    // Bounds in hinge coordinates stay valid at every angle of the drawbridge.
    const bounds=new T.Box3().setFromObject(leaf)
    bounds.translate(leaf.position.clone().negate()).expandByScalar(.44)
    leaves.push({leaf,bank,bounds,paint:[...materials.values()],opacity:1})
    materials.clear() // Each half fades independently of the other half and the boat.
  }

  const sight=new T.Ray(),hit=new T.Vector3(),inverse=new T.Matrix4()
  function clearView(eye,focus,dt){
    for(const side of leaves){
      const {leaf,bounds}=side
      let blocked=false
      if(boating && Math.abs(p.x-bridgeX)<4.6){
        leaf.updateWorldMatrix(true,false)
        inverse.copy(leaf.matrixWorld).invert()
        sight.origin.copy(focus).applyMatrix4(inverse)
        sight.direction.copy(eye).applyMatrix4(inverse).sub(sight.origin)
        const lengthSq=sight.direction.lengthSq()
        sight.direction.normalize()
        blocked=sight.intersectBox(bounds,hit)!==null && hit.distanceToSquared(sight.origin)<lengthSq
      }
      const opacity=T.MathUtils.clamp(side.opacity+dt*(blocked?-10:6),0,1)
      if(opacity===side.opacity)continue
      side.opacity=opacity
      leaf.visible=opacity>0
      for(const mat of side.paint){
        mat.transparent=opacity<1
        mat.opacity=opacity
        mat.depthWrite=opacity===1
      }
    }
  }
  function bridgeHeight(x,z){
    if(Math.abs(x-bridgeX)>.99 || Math.abs(z-bridgeZ)>2.95)return -.045
    const plank=(Math.floor(Math.abs(z-bridgeZ)/.295)+.5)*.295
    return height(bridgeZ+plank)+.015
  }
  for(let i=0;i<88;i++){
    const x=Math.sin(i*13.57)*17
    if(Math.abs(x-bridgeX)<1.3||Math.abs(x+2)<1)continue
    const z=center(x)+(i%2?1:-1)*(2.28+.13*Math.sin(i))
    part(group,ball,i%3?0xaaa995:0xd8c5a7,x,.01,z,.14+.12*Math.cos(i),.11,.17)
  }
  const boat=new T.Group()
  group.add(boat)
  const yellow=0xffc528
  part(boat,ball,yellow,0,.13,0,1,.28,.59)
  part(boat,ball,0xffedbd,0,.305,0,.78,.13,.513)
  part(boat,ball,0xce7842,0,.345,0,.664,.102,.425)
  part(boat,ball,0xffcd41,-.83,.33,0,.2,.15,.195).rotation.z=-.64
  // Keep the bow below the passenger's face, even at water level.
  part(boat,ball,yellow,.82,.465,0,.32,.305,.32)
  part(boat,ball,0xff761c,1.09,.42,0,.21,.082,.19)
  for(const sign of [-1,1]){
    part(boat,ball,0x271b20,.96,.54,sign*.265,.044,.057,.042)
    part(boat,ball,0xfffbcd,.987,.559,sign*.293,.013,.014,.013)
    part(boat,ball,0xff9370,.907,.455,sign*.303,.061,.03,.019)
    part(boat,ball,0xffe661,-.08,.25,sign*.49,.5,.17,.13)
  }
  const p=player.position
  let boating=false,previous=3,launchX=null
  function dock(){
    dropPaddle()
    boating=false
    launchX=null
    boat.rotation.y=0
    boat.position.set(-2,0,center(-2)+1.31)
    angling.reset()
    previous=3
  }
  dock()
  function startAfloat(){
    dock()
    p.set(5.5,.39,center(5.5))
    launchX=p.x
    player.rotation.y=0
    boating=true
  }
  function atPond(){return poolRadius(p.x,p.z)<1.53}
  function canFish(){return boating || Math.abs(p.z-center(p.x))<3.25 || atPond()}
  function canBoard(){return Math.hypot(p.x-boat.position.x,p.z-boat.position.z)<2.45}
  function interact(code){
    if(code==='KeyF' && canFish()){angling.interact(atPond());return}
    if(code!=='KeyE'||angling.active)return
    if(boating){
      if(Math.abs(p.x-bridgeX)<2.55)return
      p.z=center(p.x)+2.72
      boat.position.set(p.x,0,center(p.x)+1.31)
      boating=false
      previous=3
    }else if(canBoard()){
      p.copy(boat.position)
      launchX=p.x
      boating=true
    }
  }
  function update(time,blocked,input,dt){
    water.position.x=Math.round(p.x/16)*16
    water.material.uniforms.time.value=time
    let offset=p.z-center(p.x)
    if(boating){
      if(launchX!==null&&Math.abs(p.x-launchX)>=3){launchX=null;onCruise?.()}
      const channel=1.55-.62*(1-T.MathUtils.smoothstep(Math.abs(p.x-bridgeX),2.5,4.5))
      p.z=center(p.x)+T.MathUtils.clamp(offset,-channel,channel)
      boat.rotation.y=player.rotation.y
      boat.position.set(p.x,.028*Math.sin(time*3),p.z)
      p.y=boat.position.y+.39
    }else{
      if(Math.abs(offset)<2.43 && Math.abs(p.x-bridgeX)>.81){
        if(Math.abs(previous)<2.429)p.x=bridgeX+Math.sign(p.x-bridgeX)*.81
        else p.z=center(p.x)+Math.sign(previous)*2.435
      }
      p.y=Math.abs(p.x-bridgeX)<.97?height(p.z):0
    }
    const opening=boating ? 1-T.MathUtils.smoothstep(Math.abs(p.x-bridgeX),1.65,2.81) : 0
    for(const {leaf,bank} of leaves)leaf.rotation.x=bank*opening*1.44
    offset=p.z-center(p.x)
    previous=offset
    const near=canFish()
    angling.update(dt,blocked,near)
    hint.hidden=blocked||!near||angling.panel||angling.active
    if(boating&&!hint.hidden)showDirection(input)
    if(!hint.hidden)renderHint(boating?(Math.abs(p.x-bridgeX)<2.55?'bridge':'row'):canBoard()?'board':'bank')
  }
  return {update,interact,paddleInput,canFish,poseMode:angling.poseMode,dock,startAfloat,clearView,bridgeHeight,
    releaseLine:angling.release,cancelFishing:angling.reset,
    get boating(){return boating},get fishing(){return angling.active},
    get bite(){return angling.bite},get motion(){return angling.motion}}
}
