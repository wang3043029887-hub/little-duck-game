import * as T from 'three'
import {townModel} from './town-models.js'
import {cottagePreview,propPreview} from './town-houses.js'

// Use the street's existing meshes, lights and textures. Render the seven
// miniatures once per visit, without adding a WebGL context or changing the main camera.
export function miniatures({renderer,gate,boutique},buttons){
  const w=384,h=306
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,90)
  camera.position.z=25
  const key=new T.DirectionalLight(0xffebca,2.12)
  key.position.set(-4,6,4)
  scene.add(key,new T.HemisphereLight(0xfffaf0,0xffccac,1.92))
  // Supersample in one colour buffer. A multisample target may re-bind the
  // resolved framebuffer for readPixels and keep returning its first resolve.
  const target=new T.WebGLRenderTarget(w,h,{samples:0})
  target.texture.colorSpace=T.SRGBColorSpace
  const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
  const clear=renderer.getClearColor(new T.Color())
  const pixels=new Uint8Array(w*h*4)
  try{
    renderer.setRenderTarget(target)
    renderer.setClearColor(0,0)
    for(const [door,button] of buttons){
      const {id,model,x}=door
      const pose=new T.Group()
      const item=id==='gate'?gate.clone():id==='boutique'?boutique.clone():
        id==='bench'?townModel(id,()=>propPreview(id)):townModel(model,()=>cottagePreview(id))
      const frame=new T.Group()
      frame.add(item)
      if(id==='boutique')frame.rotation.y=-Math.PI/2
      pose.add(frame)
      pose.rotation.set(id==='gate'?.06:.255,-Math.sign(x)*.29,0)
      scene.add(pose)
      const bounds=new T.Box3().setFromObject(pose,true)
      const size=bounds.getSize(new T.Vector3())
      pose.position.sub(bounds.getCenter(new T.Vector3()))
      const half=Math.max(size.x*h/w,size.y)*.523
      camera.left=-half*w/h
      camera.right=-camera.left
      camera.top=half
      camera.bottom=-half
      camera.updateProjectionMatrix()
      renderer.clear()
      renderer.render(scene,camera)
      renderer.setRenderTarget(previous)
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
      renderer.setRenderTarget(target)
      scene.remove(pose)
      const preview=document.createElement('canvas')
      preview.width=w
      preview.height=h
      preview.setAttribute('aria-hidden','true')
      const context=preview.getContext('2d')
      const image=context.createImageData(w,h)
      for(let row=0;row<h;row++){
        const from=(h-1-row)*w*4
        image.data.set(pixels.subarray(from,from+w*4),row*w*4)
      }
      context.putImageData(image,0,0)
      button.querySelector('.atlas-model').replaceChildren(preview)
    }
  }finally{
    renderer.setRenderTarget(previous)
    renderer.setClearColor(clear,alpha)
    target.dispose()
  }
}
