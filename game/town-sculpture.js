import * as T from 'three'

const {sin,cos,PI}=Math,tau=2*PI
const palette=new Map()
export function colour(hex){
  if(!palette.has(hex))palette.set(hex,new T.Color(hex))
  return palette.get(hex)
}
export const mix=(a,b,f)=>a.clone().lerp(b,T.MathUtils.clamp(f,0,1))
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:0})

// Join consecutive oval sections with a welded seam and a single vertex
// at each tip. Winding is tangent around the section, then along the axis.
export function sculpture(material=paint){
  const xyz=[],rgb=[],index=[]
  function point(p,c,shade=1){
    xyz.push(p.x,p.y,p.z)
    rgb.push(c.r*shade,c.g*shade,c.b*shade)
  }
  function loft(length,sides,sample,loop=false){
    const first=xyz.length/3
    let last
    for(let i=0;i<=length;i++){
      const tip=!loop&&(i===0||i===length),join=loop&&i===length
      const start=join?first:xyz.length/3,t=loop?i/length:.5-.5*cos(PI*i/length)
      if(!join)for(let j=0;j<(tip?1:sides);j++){
        const a=tau*j/sides
        sample(t,cos(a),sin(a),a,point)
      }
      if(i)for(let j=0;j<sides;j++){
        const next=(j+1)%sides
        const a=!loop&&i===1?last:last+j,b=!loop&&i===1?last:last+next
        const c=tip?start:start+j,d=tip?start:start+next
        if(loop||i>1)index.push(a,b,c)
        if(!tip)index.push(b,d,c)
      }
      last=start
    }
  }
  function geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(index)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  function mesh(name){
    const m=new T.Mesh(geometry(),material)
    m.name=name
    return m
  }
  return {loft,geometry,mesh}
}
