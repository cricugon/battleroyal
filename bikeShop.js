import * as T from 'three'
import {makeVespino} from './vespinoModel.js'
import {bikeColors,bikeParts,bikeStats,bikeOrder} from './shared/vespino.js'
import {navigate} from './gamepadMenu.js'
import {coinIcon} from './online/coinIcon.js'

const tabs={motor:'Motor',handling:'Manejo',style:'Aspecto',paint:'Pintura'}
const arrows={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}
const metrics={accel:'Aceleración',handling:'Manejo',braking:'Frenada'}
const number=new Intl.NumberFormat('es-ES',{useGrouping:'always'})
const cash=n=>'<span class="bsCoin">'+coinIcon+number.format(n)+'</span>'
const tint=id=>'#'+bikeColors[id].hex.toString(16).padStart(6,'0')
const full=bikeStats(Object.keys(bikeParts))

// El visor usa la misma moto que sale a la calle, sin modificar la que
// tiene el jugador. Solo redibujamos al girar, cambiar una pieza o redimensionar.
function showroom(stage,garage){
 const canvas=stage.querySelector('canvas')
 let renderer
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}catch{
  // Si el móvil no concede otro contexto, mantener las compras y el color.
  stage.classList.add('bsFlat')
  return {paint:g=>stage.style.setProperty('--swatch',tint(g.color)),dispose(){}}
 }
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,18)
 const bike=makeVespino(garage.color,garage.installed)
 scene.add(bike,new T.HemisphereLight(0xfff9f0,0xd7d5c7,2))
 for(const [color,power,x,y,z] of [[0xfff1de,2.1,-4,5,4],[0xd8f4ff,2.7,3,3,-4],[0xffe9bd,.8,0,1.8,5]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z)
  scene.add(light)
 }
 const shade=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;void main(){float a=1.-smoothstep(.0,.5,length(p-.5));gl_FragColor=vec4(.04,.1,.11,.44*a);}'
 }))
 shade.scale.set(1.34,1,2.56)
 bike.add(shade)
 for(const z of [-.55,.55]){
  const wheel=shade.clone()
  wheel.scale.set(.32,1,.65)
  wheel.position.z=z
  bike.add(wheel)
 }
 camera.position.set(-5,1.61,0)
 camera.lookAt(0,.61,0)
 bike.rotation.y=-.47
 let drag
 function draw(){
  renderer.render(scene,camera)
 }
 function fit(){
  const {clientWidth:w,clientHeight:h}=canvas
  if(!w||!h)return
  const aspect=w/h,r=Math.max(.82,1.05/aspect)
  Object.assign(camera,{top:r,bottom:-r,left:-r*aspect,right:r*aspect})
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  renderer.setSize(w,h,false)
  draw()
 }
 const resize=new ResizeObserver(fit)
 resize.observe(canvas)
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,angle:bike.rotation.y}
 }
 canvas.onpointermove=e=>{
  if(!drag||!canvas.hasPointerCapture(e.pointerId))return
  bike.rotation.y=drag.angle+(e.clientX-drag.x)*Math.PI*2/canvas.clientWidth
  draw()
 }
 canvas.onlostpointercapture=()=>{drag=null}
 for(const btn of stage.querySelectorAll('[data-spin]'))btn.onclick=()=>{
  bike.rotation.y+=btn.dataset.spin==='left'?-.42:.42
  draw()
 }
 return {
  paint(g){bike.userData.paint(g.color,g.installed);draw()},
  dispose(){
   resize.disconnect()
   shade.geometry.dispose();shade.material.dispose()
   bike.userData.dispose()
   renderer.dispose();renderer.forceContextLoss()
  }
 }
}

function gauges(current,preview){
 const base=bikeStats(current.installed),next=bikeStats(preview.installed)
 const delta=(old,n)=>old===n?'':' <em class="'+(n>old?'bsUp':'bsDown')+'">'+(n>old?'+':'')+(n-old)+'</em>'
 const rows=Object.entries(metrics).map(([id,name])=>{
  const now=Math.round(100*(base[id]-1)),after=Math.round(100*(next[id]-1))
  const width=n=>100*n/full[id]+'%'
  return `<div class="bsMetric"><span>${name}</span><b>${after?'+'+after+' %':'Serie'}</b>
   <div><i style="width:${width(next[id])}" class="${now>after?'bsDown':now<after?'bsUp':''}"></i></div></div>`
 }).join('')
 return `<div class="bsSpeed"><small>Velocidad punta</small><strong>${next.speed}</strong> km/h ${delta(base.speed,next.speed)}</div>
  <div class="bsMetrics">${rows}</div>`
}

export function bikeShop(body,initial,{request,status}){
 const dialog=body.closest('dialog'),exit=dialog.querySelector('[data-exit]')
 body.className='bikeShop'
 const wallet=document.createElement('div')
 wallet.className='bsWallet'
 exit.before(wallet)
 body.innerHTML=`<div class="bsLeft">
  <div class="bsStage">
   <canvas aria-label="Vista de la moto. Arrastra para girar"></canvas>
   <div class="bsModel"></div>
   <div class="bsRotate"><button data-spin="left" aria-label="Girar a la izquierda">‹</button><span>360°</span><button data-spin="right" aria-label="Girar a la derecha">›</button></div>
  </div>
  <div class="bsStats"></div>
 </div>
 <div class="bsRight">
  <nav aria-label="Personalización">${Object.entries(tabs).map(([key,title])=>'<button data-tab="'+key+'">'+title+'</button>').join('')}</nav>
  <div class="bsOptions jsScroll"></div>
  <div class="bsCheckout"></div>
 </div>`
 const get=s=>body.querySelector(s)
 const list=get('.bsOptions'),checkout=get('.bsCheckout'),nav=get('nav')
 const events=new AbortController(),{signal}=events
 const alive=()=>!signal.aborted&&dialog.open&&body.isConnected
 let tab='motor',garage,coins,view,selected,busy=false
 function cleanup(){
  if(signal.aborted)return
  events.abort()
  view?.dispose()
  wallet.remove()
 }
 dialog.addEventListener('close',cleanup,{once:true,signal})
 dialog.addEventListener('cancel',e=>{
  if(!alive()||!selected||busy)return
  e.preventDefault()
  e.stopImmediatePropagation()
  reset(selected)
 },{capture:true,signal})
 dialog.addEventListener('keydown',e=>{
  if(!alive()||!arrows[e.key])return
  e.preventDefault()
  navigate(dialog,arrows[e.key])
 },{signal})
 function focus(button){
  button?.focus({preventScroll:true})
  button?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function preview(g){
  view.paint(g)
  get('.bsModel').innerHTML='<b>'+(selected?'Vista previa':'Tu Vespino')+'</b><span>'+bikeColors[g.color].name+'</span>'
  get('.bsStats').innerHTML=gauges(garage,g)
 }
 function reset(id){
  selected=null
  for(const btn of list.children)btn.setAttribute('aria-pressed','false')
  preview(garage)
  checkout.innerHTML='<strong>'+(tab==='paint'?'Elige un color para probarlo':'Elige una pieza para probarla')+'</strong><span>Solo pagas al confirmar la compra.</span>'
  status('Lo que ya tengas se puede cambiar gratis.')
  if(id)focus(get('[data-item="'+id+'"]'))
 }
 function choose(id){
  if(selected===id)return reset(id)
  const paint=tab==='paint',product=(paint?bikeColors:bikeParts)[id]
  const action=paint?'paint':garage.installed.includes(id)?'remove':'install'
  const order={item:id,action,rev:garage.rev}
  const quote=bikeOrder(garage,order)
  if(quote.error)return status(quote.error,true)
  selected=id
  for(const btn of list.children)btn.setAttribute('aria-pressed',String(btn.dataset.item===id))
  preview(quote.garage)
  const cost=-quote.amount,missing=cost>0&&coins<cost
  const label=cost?'Confirmar compra':paint?'Pintar':action==='remove'?'Quitar pieza':'Montar pieza'
  checkout.innerHTML=`<div class="bsBill"><strong>${product.name}</strong>${cost?cash(cost):'<span>Gratis</span>'}</div>
   <div class="bsActions"><button data-cancel>Volver</button><button data-confirm ${missing?'disabled':''}>${label}</button></div>`
  get('[data-cancel]').onclick=()=>reset(id)
  get('[data-confirm]').onclick=()=>trade(order)
  const short=cost-coins
  status(missing?short===1?'Te falta una moneda.':'Te faltan '+number.format(short)+' monedas.':cost?
   (paint?'Pintura incluida':'Montaje incluido')+' · Saldo final de '+number.format(coins-cost)+(coins-cost===1?' moneda.':' monedas.'):
   action==='remove'?'Puedes volver a montarla gratis.':'Puedes cambiarlo sin coste.',missing)
  focus(get('[data-cancel]'))
 }

 function show(tabId,returnTo){
  tab=tabId
  for(const btn of nav.children)btn.setAttribute('aria-pressed',String(btn.dataset.tab===tab))
  const paint=tab==='paint'
  list.classList.toggle('bsPaint',paint)
  list.innerHTML=Object.entries(paint?bikeColors:bikeParts).filter(([,p])=>paint||p.category===tab).map(([id,p])=>{
   const equipped=paint?garage.color===id:garage.installed.includes(id)
   const owned=(paint?garage.colors:garage.parts).includes(id)
   const price=equipped?'<span class="bsMounted">✓ En uso</span>':owned?'<span class="bsOwned">En propiedad</span>':cash(p.price)
   return `<button data-item="${id}" ${paint&&equipped?'disabled':''}>
    ${paint?'<i style="background-color:'+tint(id)+'"></i>':''}
    <span><strong>${p.name}</strong>${paint?'':'<span>'+p.description+'</span>'}</span>${price}</button>`
  }).join('')
  for(const btn of list.children)btn.onclick=()=>choose(btn.dataset.item)
  reset()
  const active=get('[data-item="'+returnTo+'"]:enabled')||get('nav [aria-pressed=true]')
  focus(active)
 }
 for(const btn of nav.children)btn.onclick=()=>show(btn.dataset.tab)
 function update(r,order){
  if(!r?.garage){
   selected=null
   nav.inert=list.inert=true
   checkout.innerHTML='<button data-update>Consultar de nuevo</button>'
   get('[data-update]').onclick=()=>trade()
   focus(get('[data-update]'))
   return status(r?.error||'Sin respuesta del taller. Consulta tu moto antes de repetir.',true)
  }
  nav.inert=list.inert=false
  garage=r.garage;coins=r.coins
  wallet.innerHTML=cash(coins)
  wallet.setAttribute('aria-label','Saldo · '+number.format(coins)+' monedas')
  view??=showroom(get('.bsStage'),garage)
  show(tab,order?.item)
  if(r.error)return status(r.error,true)
  if(order){
   const paint=order.action==='paint',name=(paint?bikeColors:bikeParts)[order.item].name
   const result=paint?'Moto pintada':order.action==='remove'?'Pieza guardada':'Pieza montada'
   status(result+' · '+name+(r.amount?' · Pagaste '+number.format(-r.amount)+' monedas.':''))
  }
 }
 async function trade(order){
  if(busy||!alive())return
  body.inert=busy=true
  status('Consultando el taller…')
  let result
  try{result=await request({type:'bikeShop',...order})}catch{}
  if(!alive())return
  body.inert=busy=false
  update(result,order)
 }
 update(initial)
 return cleanup
}
