import {icon} from './town-icons.js'
import {toppings,maxToppings,canPlace} from './town-life.mjs'
import {hasTopping} from './outing.mjs'
import {creams,tips,maxPipes,canPipe,clearOfPipes,movable,wreath,pipingStroke,clampSurface,cakeHistory,faceOf,pipePose,validFace,resizeCake} from './cake-design.mjs'
import {sound} from './sound.js'

const paint=id=>icon(id,true)
const modes=[['base','layers','蛋糕'],['things','berry','装饰'],['pipe','bagtip','裱花']]
const fruits=['berry','blueberry','cream','daisy','duck','peach','chime','fish']
const flavors=['cream','berry','cocoa','matcha']
const nozzles=['rosette','shell','rose']
const color=n=>'#'+creams[n].color.toString(16).padStart(6,'0')
const hints={
  base:'选择层数和奶油，再点上方草莓或裱花袋。左右拖动空白处转动蛋糕。',
  things:'选好糖饰点在蛋糕上，按住已有装饰拖动。拖空白处转盘，右侧可切换俯视。',
  pipe:'选顶面、各层或底边。点按挤花，拖动挤一排。拖空白处转盘，一圈只装饰所选位置。'
}
const cap=(action,label,content,selected,style='')=>'<button data-action="'+action+'" class="'+style+
  '" aria-label="'+label+'" title="'+label+'"'+(selected==null?'':' aria-pressed="'+selected+'"')+'>'+content+'</button>'
const crossSection=count=>'<svg viewBox="0 0 38 38" aria-hidden="true" stroke="#854827" stroke-width="1.4" stroke-linejoin="round">'+
  Array.from({length:count},(_,i)=>'<rect x="4" y="'+(27-i*9)+'" width="30" height="8" rx="3" fill="#eea35c"/>'+
    '<rect x="4" y="'+(24-i*9)+'" width="30" height="4" rx="2" fill="var(--cream)"/>').join('')+'</svg>'
const inside=p=>!!p&&(faceOf(p)!=='top'||Math.hypot(p.x,p.z)<1.07)
const centerOf=p=>faceOf(p)==='top'?clampSurface(p,.89):p
const twist='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10a13 7 0 1 1-3 9m0 0 4 6m-4-6 7 1"/><ellipse cx="16" cy="13" rx="7" ry="3" fill="#ffc252"/></svg>'
function bandIcon(face,n){
  const stripe=i=>i===face?'#e25750':'#f7c483'
  const band=18/n
  let svg='<svg viewBox="0 0 34 34" aria-hidden="true" stroke="#874624" stroke-width="1.25">'
  for(let i=1;i<=n;i++)svg+='<rect x="4" y="'+(26-band*i)+'" width="26" height="'+band+'" rx="2.1" fill="'+stripe(i)+'"/>'
  return svg+'<ellipse cx="17" cy="8" rx="13" ry="4.3" fill="'+(face==='top'?'#e25750':'#fff6d4')+'"/>'+
    '<rect x="2" y="25" width="30" height="5" rx="2.5" fill="'+(face==='foot'?'#e25750':'#fff6d4')+'"/></svg>'
}
function targets(layers,current){
  const sides=['top',...Array.from({length:layers},(_,i)=>layers-i),'foot']
  return '<div class="icing-bands" role="group" aria-label="裱花位置">'+sides.map(f=>{
    const name=f==='top'?'顶面':f==='foot'?'底边':'第 '+f+' 层侧面'
    const label=f==='top'?'顶':f==='foot'?'底':f
    return cap('face-'+f,name+'裱花',bandIcon(f,layers)+'<span>'+label+'</span>',current===f,'icing-band')
  }).join('')+cap('twist','转动蛋糕',twist,null,'twist')+'</div>'
}

export function decorator({ui,table,cake,book,panel,say,persist,firstKind,firstTools}){
  const history=cakeHistory(firstTools)
  let mode=firstTools?.mode??(cake.placed.length?'things':cake.piping.length?'pipe':'base')
  let kind=firstKind,tip=firstTools?.tip??0,shade=firstTools?.shade??cake.cream
  let erase=false,top=firstTools?.top??false,gesture=null
  let face=firstTools?.face??'top'
  const current=()=>mode==='pipe'?face:'top'
  const probe=()=>current()==='top'&&!top?'auto':current()
  table.icingView(current(),top,firstTools?.yaw)
  const saveTools=()=>persist(kind,{mode,tip,shade,top,face,yaw:table.yaw,...history.checkpoint()})
  const get=id=>ui.querySelector('[data-action="'+id+'"]')
  const occupied=()=>cake.placed.length+cake.piping.length
  function menu(){
    if(!validFace(face,cake.layers))face='top'
    if(current()!=='top')top=false
    table.icingView(current(),top)
    const tabs=modes.map(([id,image,name])=>cap('tab-'+id,name,paint(image)+'<span>'+name+'</span>',id===mode,'cake-tab')).join('')
    const choices=[]
    if(mode==='base'){
      for(const n of [1,2,3])choices.push(cap('layers-'+n,n+' 层蛋糕胚',
        crossSection(n)+'<small>'+n+'</small>',cake.layers===n,'ingredient layer-pick'))
    }
    if(mode==='pipe')tips.forEach((t,i)=>choices.push(cap('nozzle-'+i,t.name+'花嘴',paint(nozzles[i])+'<small>'+t.name+'</small>',tip===i,'ingredient nozzle')))
    if(mode==='things'){
      toppings.forEach((name,i)=>{
        if(hasTopping(book.data,i))choices.push(cap('topping-'+i,name,paint(fruits[i]),kind===i,'ingredient'))
      })
    }else{
      choices.push('<i></i>')
      creams.forEach((c,i)=>{
        const contents='<span class="icing-spot" style="--tint:'+color(i)+'">'+paint(flavors[i])+'</span>'
        choices.push(cap('cream-'+i,c.name+(mode==='base'?'奶油':'裱花'),contents,
          (mode==='base'?cake.cream:shade)===i,'ingredient palette'))
      })
    }
    const tools=cap('undo','撤回',icon('undo'))+cap('redo','重做',icon('redo'))+
      cap('erase','擦除装饰',paint('erase'),erase)+
      (mode==='pipe'?cap('ring','裱花一圈',paint('wreath')+'一圈'):mode==='things'?cap('sprinkle','帮我放一颗',paint('dropper')):'')+
      cap('finish','装饰好了',icon('tick')+'完成',null,'room-cta')
    const view=cap('overhead',top?'侧看':'俯看',paint(top?'cake':'topview'),top,'top-view')+(mode==='pipe'?targets(cake.layers,face):'')
    ui.style.setProperty('--cream',color(mode==='pipe'?shade:cake.cream))
    ui.dataset.cakeMode=mode
    const focus=ui.contains(document.activeElement)&&document.activeElement.dataset.action
    panel('给蛋糕添点可爱',erase?(mode==='pipe'?'点按或划过要擦掉的奶油。不会擦掉糖饰。':'点想取下的装饰，或再点橡皮退出擦除。'):hints[mode],
      choices.join(''),tools,view,tabs)
    update()
    if(focus)get(focus)?.focus({preventScroll:true})
  }
  function update(){
    get('undo').disabled=!history.prev&&!occupied()
    get('redo').disabled=!history.next
    get('erase').disabled=!(mode==='pipe'?cake.piping.length:occupied())&&!erase
    if(get('sprinkle'))get('sprinkle').disabled=cake.placed.length>=maxToppings
    if(get('ring'))get('ring').disabled=cake.piping.length>=maxPipes
  }
  function redraw(){table.show('cake',cake,true)}
  function changed(before,sfx='on',rebuild=true,renderMenu=false){
    if(before)history.keep(before)
    if(rebuild)redraw()
    if(renderMenu)menu()
    else update()
    saveTools()
    if(sfx)sound(sfx)
  }
  function addOne(point){
    if(!inside(point)){say('点在奶油上');return}
    const piece={kind,...clampSurface(point)}
    if(!canPlace(cake.placed,piece)||!clearOfPipes(cake,piece)){
      say(cake.placed.length>=maxToppings?'摆满啦':'换个位置')
      return
    }
    const before=structuredClone(cake)
    cake.placed.push(piece)
    table.place(piece)
    changed(before,'on',false)
  }
  function sprinkle(){
    for(const [count,r] of [[1,0],[9,.724],[7,.378],[20,.855],[9,.526]]){
      for(let i=0;i<count;i++){
        const a=i*2*Math.PI/count+.26
        const p={kind,x:Math.sin(a)*r,z:Math.cos(a)*r}
        if(canPlace(cake.placed,p)&&clearOfPipes(cake,p)){addOne(p);return}
      }
    }
    say('换个位置')
  }
  function flowerRing(){
    if(erase){erase=false;menu()}
    const pattern=wreath(cake,tip,shade,face)
    if(!pattern.length){say(cake.piping.length>=maxPipes?'摆满啦':'这一圈满啦');return}
    const before=structuredClone(cake)
    for(const flower of pattern){
      cake.piping.push(flower)
      table.place(flower,'piping')
    }
    changed(before,'petal',false)
  }
  function rewind(forward){
    abort()
    if(forward&&!history.next||!forward&&!history.prev&&!occupied())return
    if(!forward&&!history.prev){
      // A restored draft can be edited even when its in-memory undo stack is gone.
      const base=structuredClone(cake)
      ;(base.piping.length?base.piping:base.placed).pop()
      history.keep(base)
    }
    Object.assign(cake,forward?history.forward(cake):history.back(cake))
    if(mode==='base')shade=cake.cream
    erase=false
    changed(null,'off',true,true)
  }
  function click(b){
    const [action,value]=b.dataset.action.split('-'),index=Number(value)
    if(['help','exit','finish'].includes(action))return false
    abort()
    if(action==='undo'||action==='redo'){rewind(action==='redo');return true}
    if(action==='ring'){flowerRing();return true}
    if(action==='sprinkle'){sprinkle();return true}
    if(action==='erase')erase=!erase
    else if(!['face','overhead','twist'].includes(action))erase=false
    if(action==='face'){
      face=value==='top'||value==='foot'?value:index
      top=false
    }
    if(action==='twist')table.spin(Math.PI/4)
    if(action==='overhead'){
      top=!top
      if(mode==='pipe')face='top'
    }
    if(action==='tab')mode=value
    if(action==='topping')kind=index
    if(action==='nozzle')tip=index
    if(action==='cream'||action==='layers'){
      if(action==='cream')shade=index
      if(mode==='base'&&cake[action]!==index){
        const before=structuredClone(cake)
        if(action==='layers'){
          if(!resizeCake(cake,index)){say('先腾出侧面');return true}
        }else cake.cream=index
        changed(before,'coin',true,true)
        return true
      }
    }
    menu()
    saveTools()
    sound('on')
    return true
  }
  function pipe(point){
    const batch=gesture.stroke(point)
    // The first shell points along the first real movement, even at low frame rates.
    if(gesture.first && batch.length){
      const ref=gesture.first, first=cake.piping[ref.index]
      first.turn=batch[0].turn
      table.shift(ref,first,false)
      gesture.first=null
    }
    let placed=false
    for(const p of batch){
      if(!canPipe(cake,p))continue
      if(!gesture.moved&&p.kind===1)gesture.first={layer:'piping',index:cake.piping.length}
      cake.piping.push(p)
      table.place(p,'piping')
      gesture.changed=true
      placed=true
    }
    if(inside(point))table.mark(centerOf(point),!batch.length||placed,shade,true)
    else table.mark(null)
    if(placed)update()
  }
  function scrub(e){
    const g=gesture
    const onlyPipes=mode==='pipe'
    const p=onlyPipes?table.point(e,g.face):null
    let ref=table.pick(e,onlyPipes?g.face:'top',onlyPipes)
    // A small tolerance makes the unfilled spaces between rose petals erasable.
    if(onlyPipes&&!ref&&p){
      const hit=pipePose(p,cake.layers)
      let best=.109
      cake.piping.forEach((piece,index)=>{
        if(faceOf(piece)!==g.face||g.removed.piping.has(index))return
        const q=pipePose(piece,cake.layers)
        const d=Math.hypot(hit.x-q.x,hit.y-q.y,hit.z-q.z)
        if(d<best){best=d;ref={layer:'piping',index}}
      })
    }
    if(p)table.mark(p,false)
    if(!ref||g.removed[ref.layer].has(ref.index))return
    g.removed[ref.layer].add(ref.index)
    table.hide(ref)
    g.changed=true
  }
  function down(e){
    if(gesture||!e.isPrimary||e.button!==0)return
    const paint=mode==='pipe'
    const p=table.point(e,paint?probe():'top')
    const ref=paint?null:table.pick(e,'top')
    // Pipe through the projection of an existing decoration. Sampling continues
    // past any occupied spot instead of grabbing a strawberry or moving the duck.
    const tool=erase?'erase':ref?'move':!inside(p)?'turn':paint?'pipe':mode==='things'?'drop':'turn'
    const chosen=paint&&p?faceOf(p):current()
    gesture={id:e.pointerId,tool,ref,p,x:e.clientX,y:e.clientY,lastX:e.clientX,changed:false,
      before:structuredClone(cake),moved:false,face:chosen}
    if(tool==='pipe'){gesture.stroke=pipingStroke(tip,shade);pipe(p)}
    if(tool==='erase'){
      gesture.removed={placed:new Set(),piping:new Set()}
      scrub(e)
    }
    if(tool==='move'&&ref){
      const item=cake[ref.layer][ref.index]
      table.shift(ref,item,true)
      table.mark(item)
    }
  }
  function move(e){
    if(!gesture){
      if(e.pointerType==='touch')return
      if(mode!=='pipe'){table.mark(null);return}
      const point=table.point(e,probe())
      if(!inside(point)){table.mark(null);return}
      const center=centerOf(point)
      if(erase)table.mark(center,false)
      else table.mark(center,canPipe(cake,{...center,kind:tip,cream:shade,turn:0}),shade)
      return
    }
    if(gesture.id!==e.pointerId)return
    const g=gesture
    const dx=e.clientX-g.lastX
    g.lastX=e.clientX
    g.moved ||= Math.hypot(e.clientX-g.x,e.clientY-g.y)>4
    if(!g.moved)return
    if(g.tool==='turn'){table.spin(dx*6/Math.min(innerWidth,innerHeight));return}
    if(g.tool==='erase'){scrub(e);return}
    const p=table.point(e,g.face)
    if(g.tool==='pipe'){pipe(p);return}
    if(!p)return
    if(g.tool==='move'&&g.p){
      const {layer,index}=g.ref,start=g.before[layer][index]
      const at={x:start.x+p.x-g.p.x,z:start.z+p.z-g.p.z}
      const m=movable(cake,g.ref,at)
      if(m){
        cake[layer][index]=m
        g.changed=Math.hypot(m.x-start.x,m.z-start.z)>.00001
        table.shift(g.ref,m,true)
      }
      table.mark(clampSurface(at),!!m)
    }
  }
  function up(e){
    if(gesture?.id!==e.pointerId)return
    move(e)
    const g=gesture
    gesture=null
    table.mark(null)
    if(g.tool==='turn'){if(g.moved)saveTools();return}
    if(g.tool==='drop'){addOne(table.point(e));return}
    if(g.tool==='erase'){
      if(!g.changed)return
      for(const layer of ['piping','placed']){
        cake[layer]=cake[layer].filter((_,i)=>!g.removed[layer].has(i))
      }
      if(!(mode==='pipe'?cake.piping.length:occupied()))erase=false
      changed(g.before,'off',true,true)
      return
    }
    if(g.tool==='move'){
      table.shift(g.ref,cake[g.ref.layer][g.ref.index],false)
      if(!g.moved&&mode==='things'&&g.ref.layer==='placed'){kind=cake.placed[g.ref.index].kind;menu();saveTools()}
    }
    if(g.changed){
      const switchFace=g.tool==='pipe'&&face!==g.face
      if(switchFace)face=g.face
      changed(g.before,g.tool==='pipe'?'petal':'on',false,switchFace)
    }else if(g.tool==='pipe')say(cake.piping.length>=maxPipes?'摆满啦':'换个位置')
  }
  function abort(event){
    if(event&&gesture&&event.pointerId!==gesture.id)return
    table.mark(null)
    if(!gesture)return
    Object.assign(cake,gesture.before)
    gesture=null
    redraw()
    update()
  }
  function key(e){
    if((e.ctrlKey||e.metaKey)&&['KeyZ','KeyY'].includes(e.code)){
      e.preventDefault();rewind(e.code==='KeyY'||e.shiftKey);return
    }
    if(e.code==='KeyV')get('overhead').click()
    if(mode==='pipe'&&['ArrowLeft','ArrowRight'].includes(e.code)&&!gesture){
      e.preventDefault()
      table.spin(e.code==='ArrowLeft'?-Math.PI/9:Math.PI/9)
      saveTools()
    }
    if(e.code==='Space'&&!e.target.closest('button')){
      e.preventDefault()
      if(mode==='pipe')get('ring').click()
      else if(mode==='things')get('sprinkle').click()
    }
  }
  menu()
  return {click,down,move,up,abort,key,stable:()=>gesture?.before??cake,leave:()=>{if(!gesture)table.mark(null)}}
}
