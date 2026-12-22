import * as T from 'three'
import {clay,bloom,softShadow} from './town-clay.js'
import {flavors,ribbonColors} from './town-life.mjs'
import {townModel} from './town-models.js'
import {flowerArrangement} from './town-flowers.js'

const cream=0xfff4dc,gold=0xe7a745,mint=0x6aa993,oak=0xbe6a35
const pi=Math.PI,half=pi/2,tau=pi*2
const sides=[-1,1]
const plateHeight=.72
import {creams,icingOf,surfaceHeight,faceOf} from './cake-design.mjs'
import {puff,setPuff} from './town-icing.js'

function wheat(k){
  k.bar(gold,[-.196,-.163,0],[.16,.127,0],.019)
  for(let i=0;i<3;i++){
    const a=i*.102-.087
    k.ball(gold,a-.006,a+.067,.016,.039,.079,.024,-.26)
    k.ball(gold,a+.081,a-.037,.016,.072,.035,.024,.2)
  }
}
function bowl(k){
  k.lathe(0xcf8650,[[0,0],[.47,0],[.52,.055],[.516,.108],[0,.124]])
  k.lathe(mint,[[0,.075],[.474,.075],[.661,.154],[.875,.304],[1.008,.473],
    [1.122,.716],[1.193,.981],[1.203,1.073],[1.124,1.08],[1.027,.788],[0,.21]])
  k.ring(cream,0,1.067,0,1.162,.065,half)
  k.ring(gold,0,.97,0,1.193,.018,half)
  wheat(k.at(0,.595,1.096,0,-.395,0,1.1))
}
function spoon(k){
  k.ball(0xd48846,0,.265,0,.218,.318,.076)
  k.cylinder(0xd38845,0,1.052,0,.068,1.26)
  k.cylinder(mint,0,1.496,0,.079,.425)
  k.cylinder(gold,0,1.302,0,.083,.048)
  k.bead(mint,0,1.699,0,.081)
  wheat(k.at(0,1.497,.069,0,0,.754,.355))
}
function stand(k){
  k.lathe(mint,[[0,.019],[.673,.019],[.715,.067],[.7,.112],[.525,.172],
    [.392,.245],[.341,.333],[.465,.393],[0,.398]])
  k.ring(gold,0,.048,0,.68,.034,half)
  k.lathe(cream,[[0,.36],[1.177,.36],[1.29,.377],[1.354,.423],[1.328,.475],[1.257,.49],[0,.49]],0,1,0,0,72)
  k.ring(gold,0,.423,0,1.355,.018,half)
}
function oven(k){
  for(const s of sides){
    for(const j of sides)k.box(0x88412a,1.017*s,.129,j*.52,.321,.248,.313,.07)
  }
  k.box(0xffdb99,0,1.266,0,2.7,2.3,1.57,.267)
  k.box(0xff8d64,0,.992,.77,2.32,1.514,.188,.092)
  k.box(0x682d21,0,.875,.876,2.048,1.076,.069,.034)
  k.box(0x914221,0,.871,.914,1.943,.976,.048,.023)
  k.box(gold,0,1.534,1.016,1.683,.109,.107,.051)
  for(const s of sides){
    k.cylinder(0x9e622e,s*.757,1.534,.94,.095,.235,half)
    k.cylinder(0xbf7433,s*.588,2.01,.79,.187,.14,half)
    k.cylinder(mint,s*.588,2.01,.888,.161,.14,half)
    k.box(cream,s*.588,2.071,.965,.037,.126,.022,.012,.51)
  }
  k.bead(0xfa513b,0,2.014,.789,.062)
  k.ring(gold,0,2.014,.809,.066,.021)
}
function vase(k){
  k.lathe(cream,[[0,0],[.33,0],[.38,.048],[.46,.17],[.481,.34],[.426,.526],
    [.311,.67],[.301,.831],[.35,.865],[.27,.87],[.24,.763],[0,.127]])
  k.lathe(mint,[[.292,.702],[.316,.714],[.317,.826],[.325,.874],[.264,.872],[.247,.731]])
  k.cylinder(0x235547,0,.797,0,.272,.018)
  k.ring(gold,0,.064,0,.385,.018,half)
  k.ring(mint,0,.859,0,.328,.045,half)
  bloom(k.at(0,.354,.468),0,.125)
  for(const s of sides)k.ball(0x749559,s*.16,.291,.452,.076,.038,.033,s*.48)
}
function cup(k){
  k.lathe(cream,[[0,0],[.41,0],[.71,.062],[.817,.126],[.783,.156],[.578,.09],[0,.068]])
  k.ring(mint,0,.128,0,.774,.027,half)
  k.ring(gold,0,.099,0,.575,.012,half)
  k.lathe(0xffde97,[[0,.071],[.31,.071],[.374,.14],[.466,.294],[.512,.629],
    [.495,.668],[.458,.648],[.41,.282],[0,.134]])
  k.ring(gold,0,.649,0,.497,.019,half)
  k.ring(0xffdc95,.521,.409,0,.178,.055)
  k.cylinder(0xab5d25,0,.585,0,.467,.019)
  k.ball(0xffb928,0,.346,.476,.144,.097,.046)
  k.bead(0xffb928,-.081,.443,.499,.084)
  k.bead(0x49231b,-.097,.46,.579,.015)
  k.ball(0xf36a25,-.174,.428,.525,.054,.02,.042)
}
const preview={bowl,spoon,oven,'cake-stand':stand,vase,teacup:cup}
export function utensilPreview(id){
  const k=clay()
  preview[id](k)
  return k.mesh()
}
function utensil(id){
  return townModel(id,()=>utensilPreview(id))
}

export function mixing(flavor){
  const group=new T.Group()
  const k=clay()
  const f=flavors[flavor]
  k.lathe(f.mix,[[0,.612],[.891,.64],[1.097,.865],[1.09,.898],[.911,.92],
    [.619,.951],[.413,.972],[.201,.982],[0,.984]],0,1,0,0,72)
  k.ring(f.cream,0,.958,0,.526,.024,half)
  for(let j=0;j<11;j++){
    const a=j*2.4,r=.351+(j%4)*.149
    k.ball(f.cream,r*Math.cos(a),.957-(r-.5)*.127,r*Math.sin(a),.044,.019,.044)
  }
  const batter=k.mesh(),stick=utensil('spoon')
  batter.scale.set(.982,1,.966)
  batter.position.set(-.049,.125,.01)
  group.add(softShadow(2.916,2.18),utensil('bowl'),batter,stick)
  return {group,stir(a){
    batter.rotation.y=-a
    stick.position.set(Math.sin(a)*.43,.673,Math.cos(a)*.359)
    stick.rotation.set(.247*Math.cos(a),-.226*Math.sin(a),-.235-.169*Math.sin(a))
  }}
}
export function baking(flavor){
  const group=new T.Group()
  const appliance=utensil('oven')
  group.add(softShadow(4.44,3.15,.55),appliance)
  const k=clay()
  k.cylinder(0x5e271b,0,.088,0,.742,.171)
  k.cylinder(0xb8622d,0,.14,0,.699,.132)
  k.ball(flavors[flavor].sponge,0,.28,0,.675,.292,.675)
  const loaf=k.mesh()
  // The textured oven has a recessed rack. The fallback has a flat glass panel.
  const light=new T.Mesh(new T.PlaneGeometry(1.53,.7),new T.MeshBasicMaterial({
    transparent:true,color:0xffb037,depthWrite:false,opacity:.08,blending:T.AdditiveBlending
  }))
  group.add(loaf,light)
  return {group,rise(t){
    if(appliance.children[0].userData.sharedTownModel){
      loaf.scale.set(.9,.22+.476*t,.407)
      loaf.position.set(0,.925,.449)
      light.position.set(0,1.071,.79)
    }else{
      loaf.scale.set(1,.32+.74*t,.166)
      loaf.position.set(0,.549,.988)
      light.position.set(0,.87,1.15)
    }
    light.material.opacity=.054+.117*Math.sin(Math.PI*t)
  }}
}
function strawberry(k){
  k.lathe(0xeb473d,[[0,0],[.06,.006],[.112,.064],[.137,.157],[.118,.232],[.055,.267],[0,.272]],0,1,0,0,18)
  for(let i=0;i<5;i++){
    const a=i*tau/5
    k.at(0,0,0,a).ball(0x54853c,0,.26,.056,.035,.017,.086,0,.31)
  }
  k.bar(0x4b8440,[0,.247,0],[.032,.31,0],.014)
  for(let i=0;i<12;i++){
    const a=i*2.39
    const y=.065+i*.0135,r=.137-3.5*(y-.153)**2
    k.ball(0xffd782,r*Math.cos(a),y,r*Math.sin(a),.008,.014,.008)
  }
}
function blueberries(k){
  for(const [x,y,z] of [[-.06,.085,.03],[.075,.084,.011],[-.013,.153,-.078]]){
    k.bead(0x5158a2,x,y,z,.087)
    k.ring(0x332f60,x,y+.082,z,.028,.009,half)
    k.bead(0xada9e3,x-.047,y+.058,z+.044,.014)
  }
  k.ball(0x7ea140,.103,.122,-.09,.05,.024,.109,0,.35,-.67)
}
function dollop(k){
  k.ball(cream,0,.057,0,.129,.061,.129)
  for(let i=0;i<6;i++){
    const a=i*tau/6
    const p=k.at(0,0,0,a)
    p.ball(cream,0,.088,.06,.064,.1,.07,-.43,.062)
    p.ball(cream,.025,.153,.028,.042,.076,.053,-.465)
  }
  k.ball(cream,.027,.196,0,.035,.064,.034,-.631)
}
function chick(k){
  k.ball(0xffc331,0,.089,0,.164,.115,.129)
  k.ball(0xffc837,0,.24,0,.161,.152,.147)
  k.ball(0xff861f,0,.206,.136,.076,.029,.047)
  k.ball(0xffc332,-.024,.387,0,.031,.064,.023,.42)
  for(const s of sides){
    k.ball(0x40231f,s*.069,.253,.129,.016,.025,.014)
    k.ball(0xff8a6a,s*.101,.217,.105,.021,.01,.011)
    k.ball(0xffb31a,s*.146,.083,0,.036,.057,.081,s*.414)
  }
}
export function topping(kind){
  const k=clay()
  if(kind===0)strawberry(k)
  if(kind===1)blueberries(k)
  if(kind===2)dollop(k)
  if(kind===3)bloom(k.at(0,.042,0,0,-1.293),0,.142)
  if(kind===4)chick(k)
  if(kind===5){
    for(let i=0;i<5;i++){
      const p=k.at(0,0,0,tau*i/5)
      for(const s of sides)p.ball(0xff9aab,s*.029,.04,.089,.046,.035,.071,s*.18,.06,s*.21)
      p.bead(0xffdf7b,0,.079,.04,.015)
    }
    k.bead(0xffbc33,0,.056,0,.042)
  }
  if(kind===6){
    k.lathe(0x64c3ba,[[0,.013],[.153,.013],[.141,.052],[.117,.089],[.112,.158],[.079,.204],[0,.22]],0,1,0,0,24)
    k.ring(gold,0,.028,0,.144,.016,half)
    k.ring(gold,0,.234,0,.034,.014)
    k.ball(cream,-.058,.147,.09,.018,.033,.014,-.52)
    k.bead(0xffec9c,.044,.104,.11,.024)
  }
  if(kind===7){
    k.ball(0xff9657,-.019,.101,0,.151,.102,.094)
    for(const s of sides){
      k.ball(0xff6d42,.129,.1+s*.043,0,.084,.038,.03,s*.594)
      k.bead(0x562d20,-.101,.114,.075*s,.017)
      k.ball(0xffedac,.012,.109,.086*s,.023,.065,.018,.35)
    }
  }
  return k.mesh()
}
export function cakeBase(flavor,layers=2,icingIndex=icingOf({flavor})){
  const f=flavors[flavor],k=clay()
  const {color:icing,edge}=creams[icingIndex]
  const top=surfaceHeight(layers)
  for(let i=0;i<layers;i++){
    const bottom=.003+i*.322
    k.lathe(f.sponge,[[0,bottom],[.933,bottom],[.991,bottom+.034],[1,bottom+.211],
      [.977,bottom+.249],[.908,bottom+.272],[0,bottom+.272]],0,1,0,0,72)
    if(i<layers-1){
      k.cylinder(icing,0,bottom+.291,0,.984,.094)
      k.ring(icing,0,bottom+.284,0,.974,.053,half)
      k.ring(edge,0,bottom+.333,0,.984,.016,half)
    }
  }
  k.lathe(icing,[[0,top-.18],[.948,top-.18],[1.024,top-.151],[1.041,top-.093],
    [1.018,top-.031],[.936,top],[0,top]],0,1,0,0,72)
  for(let i=0;i<20;i++){
    const a=i*tau/20
    const p=k.at(0,0,0,a)
    p.ball(icing,0,top-.158,.974,.174,.081+(i%3)*.024,.072)
    p.ball(icing,0,.025,1.007,.166,.043,.059)
  }
  return k.mesh()
}
export function cake(gift){
  const group=new T.Group(),surface=new T.Group()
  const layers=gift.layers??2
  group.rotation.y=gift.rotation??0
  const base=cakeBase(gift.flavor,gift.layers??2,icingOf(gift))
  base.position.y=plateHeight
  surface.position.y=plateHeight+surfaceHeight(gift.layers)
  const shadows=new T.Group(),placed=new T.Group(),piping=new T.Group()
  surface.add(shadows,piping,placed)
  group.add(softShadow(3.18,2.32,.49),utensil('cake-stand'),base,surface)
  const groups={placed,piping}
  function setPosition(mesh,p){
    mesh.position.set(p.x,-.002,p.z)
    mesh.userData.shade?.position.set(p.x,.003,p.z)
  }
  function place(piece,layer='placed'){
    const {kind,x,z}=piece
    const decor=layer==='piping'?puff(piece,layers):topping(kind)
    if(layer==='placed'){
      decor.rotation.y=kind===4?-.17:Math.sin(z*4+x)*.484
      const shade=softShadow(.435,.403,.285)
      decor.userData.shade=shade
      shadows.add(shade)
      setPosition(decor,piece)
    }
    decor.userData.face=faceOf(piece)
    decor.userData.layer=layer
    decor.userData.itemIndex=groups[layer].children.length
    groups[layer].add(decor)
    return decor
  }
  for(const p of gift.placed)place(p)
  for(const p of gift.piping??[])place(p,'piping')
  return {group,place,top:surface.position.y,bottom:plateHeight,layers,
    hit(ray,face=null,onlyPipes=false){
      group.updateWorldMatrix(true,true)
      const surfaces=onlyPipes?[piping]:[placed,piping]
      const front=ray.intersectObject(base,false)[0]?.distance??Infinity
      const obj=ray.intersectObjects(surfaces,true).find(({distance,object:m})=>
        m.visible&&distance<front+.015&&(face===null||m.userData.face===face))?.object
      return obj?{layer:obj.userData.layer,index:obj.userData.itemIndex}:null
    },
    hide(ref){
      const mesh=groups[ref.layer].children[ref.index]
      mesh.visible=false
      if(mesh.userData.shade)mesh.userData.shade.visible=false
    },
    shift(ref,p,lift=false){
      const mesh=groups[ref.layer].children[ref.index]
      if(ref.layer==='piping')return setPuff(mesh,p,layers,lift)
      setPosition(mesh,p)
      if(lift)mesh.position.y+=.064
    }
  }
}

export function bouquet({stems,ribbon},tied=true){
  const group=new T.Group()
  group.add(softShadow(2.214,1.498,.412),utensil('vase'))
  if(stems.length)group.add(flowerArrangement(stems,tied?ribbonColors[ribbon]:undefined))
  return group
}
export function tea(){
  const group=new T.Group()
  group.add(softShadow(2.237,1.905,.46),utensil('teacup'))
  return group
}
export function mat(index){
  const k=clay(),c=[0xfaf0cd,0x96cabe,0xf4afa1,0xffda82][index]
  k.cylinder(c,0,0,0,1,.013)
  if(index===3){
    // Woven gingham with small scallops along the hem.
    for(let i=-10;i<=10;i++){
      const a=i*.084
      k.box(0xffb461,a,.007,0,.035,.002,2*Math.sqrt(.83-a*a),.0006)
    }
    for(let j=-4;j<=4;j++){
      const b=j*.202
      k.box(0xffefaa,0,.009,b,2*Math.sqrt(.83-b*b),.002,.075,.0006)
    }
  }
  k.ring(cream,0,.007,0,.921,.009,half)
  for(let i=0;i<48;i++){
    const p=k.at(0,0,0,tau*i/48)
    p.ball(c,0,-.001,.982,.079,.007,.076)
    p.bead(cream,0,.003,.967,.014)
  }
  return k.mesh()
}
