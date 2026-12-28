import * as T from 'three'
import {kartModel} from './kartModel.js'
import {parts,slots,attributes,installed,kartStats,kartPart} from './shared/kartParts.js'
import {navigate} from './gamepadMenu.js'

const categories=[
 ['motor','Mecánica',['engine','ratio','brakes','tire','steering']],
 ['body','Chasis',['wing','side','nose','rim','wheel']],
 ['brush','Diseño',['paint','accent','livery','plate']]
]
const symbols={
 motor:'M6 4h8m-4 0v3M5 8h10l2 3h4v7h-5l-2 2H7l-4-4V9h2Zm-4 2v6m4-4H2m10-2-2 4h3l-2 4',
 body:'M4 13h16l-3-7H7zm0 0-2 2v4h20v-4l-2-2M5 19v2m14-2v2M5 16h2m10 0h2M4 10H2m20 0h-2',
 brush:'m14 4 6 6-7 7-6-6Zm3 3 3-3m-9 11L7 19l-4 2 2-4 4-4',
 clock:'M12 6a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0 4v4l3 2M9 2h6m-3 0v4m7 1 2-2',
 race:'M4 22V4q4-3 8-1t8-1v11q-4 3-8 1t-8 1m5-12v10m6-9v11M4 9q4-3 8-1t8-1',
 close:'m6 6 12 12M6 18 18 6',
 check:'m4 12 5 5L20 6',
 spin:'M6 7a10 5 0 1 0 6-1m0 0-3-3m3 3-3 3',
 pause:'M9 6v12m6-12v12',
 tool:'M13 8a5 5 0 0 1 6-6l-3 3 3 3 3-3a5 5 0 0 1-7 6L6 21a2 2 0 0 1-3-3L13 8Z'
}
const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[id]+'"/></svg>'
const cash=n=>'<span class="kgCash"><i aria-hidden="true">R</i><span>'+n+'</span></span>'
const tint=n=>'#'+n.toString(16).padStart(6,'0')
const deltaLabel=n=>(n>0?'+':'')+n+'%'
const relative=(a,b)=>Math.round((a-b)*100)
const measured=(profile,choice)=>kartStats({...profile.equipped,[choice.slot]:choice.id})
const title=slot=>slots[slot]
function preview(node,spin){
 const view=new T.WebGLRenderer({antialias:true,alpha:true})
 view.domElement.setAttribute('aria-hidden','true')
 node.prepend(view.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.05,30)
 scene.add(new T.HemisphereLight(0xfffaf2,0xacbbdf,1.7))
 for(const [color,power,x,y,z] of [[0xfff8ec,2.4,4,5,-3],[0xc1e1ff,3.8,-4,4,3],[0x82adff,1.35,0,1,-3]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z)
  scene.add(light)
 }
 const shade=document.createElement('canvas')
 shade.width=shade.height=256
 const ctx=shade.getContext('2d')
 const fill=ctx.createRadialGradient(128,128,56,128,128,128)
 fill.addColorStop(0,'#000d')
 fill.addColorStop(.63,'#0007')
 fill.addColorStop(1,'#0000')
 ctx.fillStyle=fill
 ctx.fillRect(0,0,256,256)
 const shadow=new T.Mesh(new T.PlaneGeometry(2.23,2.71),new T.MeshBasicMaterial({
  transparent:true,map:new T.CanvasTexture(shade),depthWrite:false
 }))
 shadow.rotation.x=-Math.PI/2
 shadow.position.y=-.003
 let model,id,angle=.73,pitch=.38,drag,last=0,dirty=true
 let rolling=!matchMedia('(prefers-reduced-motion: reduce)').matches
 function turnButton(){
  spin.innerHTML=icon(rolling?'pause':'spin')
  spin.title=rolling?'Pausar giro':'Girar kart'
  spin.setAttribute('aria-label',spin.title)
 }
 spin.onclick=()=>{rolling=!rolling;turnButton()}
 turnButton()
 node.onpointerdown=e=>{
  if(e.target!==view.domElement)return
  node.setPointerCapture(e.pointerId)
  rolling=false
  turnButton()
  drag=e
 }
 node.onpointermove=e=>{
  if(e.pointerId!==drag?.pointerId)return
  angle+=(e.clientX-drag.clientX)*.013
  pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.clientY)*.008,.07,1.12)
  drag=e
  dirty=true
 }
 node.onlostpointercapture=()=>{drag=null}
 const layout=new ResizeObserver(()=>{dirty=true})
 layout.observe(node)
 function frame(now){
  id=requestAnimationFrame(frame)
  if(!model||document.hidden||!dirty&&(!rolling||now-last<32)||document.getElementById('kartTimes'))return
  const w=node.clientWidth,h=node.clientHeight
  if(!w||!h)return
  const ratio=Math.min(1.7,devicePixelRatio||1)
  const width=Math.round(w*ratio),height=Math.round(h*ratio)
  if(view.domElement.width!==width||view.domElement.height!==height)view.setSize(width,height,false)
  camera.aspect=w/h
  const distance=Math.max(3+pitch*1.1,5.25/camera.aspect)
  camera.position.set(0,.3+distance*Math.sin(pitch),-distance*Math.cos(pitch))
  camera.lookAt(0,.3,0)
  camera.updateProjectionMatrix()
  if(rolling)angle+=Math.min(60,now-last)*.00031
  model.rotation.y=angle
  view.render(scene,camera)
  last=now
  dirty=false
 }
 id=requestAnimationFrame(frame)
 return {
  change(equipped){
   shadow.removeFromParent()
   model?.userData.dispose()
   model=kartModel(equipped)
   model.add(shadow)
   scene.add(model)
   dirty=true
  },
  dispose(){
   cancelAnimationFrame(id)
   layout.disconnect()
   model?.userData.dispose()
   view.dispose()
   view.forceContextLoss()
  }
 }
}

function diagnostics(profile,choice){
 const current=kartStats(profile.equipped)
 const next=measured(profile,choice)
 return Object.entries(attributes).map(([key,label])=>{
  const diff=relative(next[key],current[key]),base=relative(next[key],1)
  const fraction=n=>T.MathUtils.clamp((n-.5)*100,1,99)
  const to=fraction(next[key]),from=fraction(current[key])
  const pos='left:'+Math.min(from,to)+'%;width:'+Math.abs(to-from)+'%'
  return '<div class="kgGauge"><span>'+label+'</span>'+
   '<strong>'+(base?deltaLabel(base):'Serie')+'</strong>'+
   '<i><b style="width:'+to+'%"></b><em class="'+(diff<0?'kgNeg':'kgPos')+'" style="'+pos+'"></em></i></div>'
 }).join('')
}
function summary(profile,choice){
 const now=kartStats(profile.equipped),then=measured(profile,choice)
 return Object.entries(attributes).map(([key,name])=>{
  const diff=relative(then[key],now[key])
  return diff?'<span class="'+(diff>0?'kgPos':'kgNeg')+'">'+name+' '+deltaLabel(diff)+'</span>':''
 }).join('')
}

// El servidor decide el precio, la propiedad y el saldo. Cambiar la vista
// previa no envía pedidos y la compra incorpora una sola pieza cada vez.
export function openGarage({profile,trade,onClose,onTimes,onDrive}){
 const dialog=document.createElement('dialog')
 dialog.id='kartGarage'
 dialog.setAttribute('aria-label','Taller García González')
 dialog.innerHTML=`
 <header>
  <div class="kgBrand"><strong>G<i>G</i></strong><div><span>Taller de karts</span>García González</div></div>
  <span class="kgBalance"></span>
  <button data-action="times" aria-label="Tiempos">${icon('clock')}<span>Tiempos</span></button>
  <button data-action="drive" class="kgRace">${icon('race')}Circuito</button>
  <button data-action="close" aria-label="Salir del taller">${icon('close')}</button>
 </header>
 <main>
  <section class="kgShowcase">
   <div class="kgStage">
    <div class="kgTag"><span>El Cubillo</span><strong></strong></div>
    <div class="kgCaption"><span>Arrastra para girar</span><button class="kgSpin"></button></div>
   </div>
   <div class="kgSheet">
    <div class="kgHeading">Rendimiento <span>Respecto al kart de serie</span></div>
    <div class="kgMeasures"></div>
   </div>
  </section>
  <section class="kgOptions">
   <nav aria-label="Grupos de piezas">${categories.map(([sym,label],i)=>
     '<button data-category="'+i+'">'+icon(sym)+label+'</button>').join('')}</nav>
   <div class="kgSlots"></div>
   <div class="kgChoices smList"></div>
   <div class="kgCheckout">
    <strong></strong>
    <div class="kgImpact"></div>
    <div class="kgFeedback" role="status"></div>
    <button class="kgBuy"></button>
   </div>
  </section>
 </main>`
 document.body.append(dialog)
 const el=q=>dialog.querySelector(q),opts=el('.kgChoices'),buy=el('.kgBuy'),msg=el('.kgFeedback')
 const viewport=preview(el('.kgStage'),el('.kgSpin'))
 const reveal=()=>opts.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
 const resize=new ResizeObserver(reveal)
 resize.observe(opts)
 let group=0,slot='engine',choice,pending=false,closed=false
 const mounted=()=>installed(profile.equipped,slot)
 const owned=part=>part.price===0||profile.owned.includes(part.id)
 function drawSelection(part){
  choice=part
  const current=mounted().id===part.id,order=!owned(part)
  for(const item of opts.children)item.setAttribute('aria-pressed',String(item.dataset.part===choice.id))
  const config={...profile.equipped,[slot]:part.id}
  viewport.change(config)
  el('.kgMeasures').innerHTML=diagnostics(profile,choice)
  el('.kgTag strong').textContent='Kart '+installed(config,'plate').number
  el('.kgCheckout strong').textContent=choice.name
  el('.kgImpact').innerHTML=current?'Pieza montada':summary(profile,choice)||'Solo cambia el aspecto'
  msg.textContent=''
  buy.disabled=current||order&&profile.coins<part.price||pending
  if(current)buy.innerHTML=icon('check')+'En uso'
  else if(!order)buy.innerHTML=icon('tool')+'Montar'
  else if(buy.disabled)buy.innerHTML='Te faltan '+cash(part.price-profile.coins)
  else buy.innerHTML='Comprar y montar '+cash(part.price)
  reveal()
 }
 function chooseSlot(name){
  slot=name
  for(const tab of el('.kgSlots').children)tab.setAttribute('aria-pressed',String(tab.dataset.slot===name))
  const compact=['plate','paint','accent'].includes(slot)
  opts.classList.toggle('kgSwatches',compact)
  opts.innerHTML=parts.filter(p=>p.slot===slot).map(p=>{
   const equipped=p.id===mounted().id
   const tag=equipped?icon('check'):owned(p)?'En caja':cash(p.price)
   const hint=summary(profile,p)
   const label=p.name+' · '+(equipped?'En uso':owned(p)?'En caja':p.price+' monedas')
   const color=p.color!=null?'<i style="background:'+tint(p.color)+'"></i>':''
   const face=compact?color||'<b>'+p.number+'</b>':'<div>'+p.name+
    '<small>'+(hint||(!p.price?'De serie':'Solo cambia el aspecto'))+'</small></div>'
   return '<button data-part="'+p.id+'" title="'+label+'" aria-label="'+label+'">'+
    face+'<span class="kgTagPrice">'+tag+'</span></button>'
  }).join('')
  drawSelection(mounted())
 }
 function showCategory(i){
  group=i
  for(const tab of el('nav').children)tab.setAttribute('aria-pressed',String(Number(tab.dataset.category)===i))
  const names=categories[group][2]
  el('.kgSlots').innerHTML=names.map(s=>'<button data-slot="'+s+'">'+title(s)+'</button>').join('')
  chooseSlot(names[0])
 }
 function dispose(){
  if(closed)return
  closed=true
  resize.disconnect()
  viewport.dispose()
  dialog.close()
  dialog.remove()
 }
 function close(fn){
  if(closed||pending)return
  dispose()
  fn?.()
 }
 async function purchase(){
  if(pending||buy.disabled)return
  const selected=choice
  pending=true
  dialog.setAttribute('aria-busy','true')
  buy.disabled=true
  buy.textContent='Montando…'
  let message=''
  try{
   const next=await trade({id:selected.id,version:profile.version})
   if(next?.owned&&next?.equipped){
    profile=next
    el('.kgBalance').innerHTML=cash(profile.coins)
   }
   message=next?.error||''
  }catch{
   message='No se pudo confirmar. Vuelve a abrir el taller para comprobarlo.'
  }finally{
   pending=false
   if(!closed){
    dialog.removeAttribute('aria-busy')
    chooseSlot(slot)
    if(message)drawSelection(selected)
    msg.textContent=message
    opts.querySelector('[aria-pressed=true]').focus()
   }
  }
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();close(onClose)})
 dialog.addEventListener('close',()=>close(onClose))
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation()
  const key={ArrowLeft:'west',ArrowRight:'east',ArrowUp:'up',ArrowDown:'down',
   KeyQ:'pagePrev',KeyE:'pageNext',PageUp:'pagePrev',PageDown:'pageNext'}[e.code]
  if(key){
   e.preventDefault()
   if(!pending)navigate(dialog,key)
  }
 })
 dialog.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn||pending)return
  const {category,slot,part,action}=btn.dataset
  if(category)showCategory(+category)
  if(slot)chooseSlot(slot)
  if(part)drawSelection(kartPart(part))
  if(action==='times')onTimes?.()
  if(action==='drive')close(onDrive)
  if(action==='close')close(onClose)
 }
 buy.onclick=purchase
 dialog.showModal()
 el('.kgBalance').innerHTML=cash(profile.coins)
 showCategory(0)
 opts.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 return dispose
}
