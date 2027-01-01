import {plots,inVega,plotAt,frontage,plotLimit} from './shared/vega.js'
import {insideCabin,inCabin} from './shared/cabin.js'
import {huntingTrip} from './shared/poaching.js'
import {atEntry,atTurn,atFarEnd,gateHere,atNava,atNavaEnd} from './shared/vegaTravel.js'
import {bikeParkAt} from './shared/bikeParks.js'
import {inNava,workPlotAt,canFarmNava} from './shared/nava.js'
import {passMs} from './shared/navaCrops.js'
import {destinations,workSecano} from './navaPanel.js'
import {lotById,onLot} from './shared/homes.js'
import {homePanel} from './online/homePanel.js'
import {homeDoor} from './online/homeDoor.js'
import {julesShop} from './julesShop.js'
import {nearPigBarn} from './shared/pigBarn.js'
import {henShop} from './henShop.js'
import {createCoopVisit} from './henView.js'
import {pigShop} from './pigShop.js'
import {bikeShop} from './bikeShop.js'
import {atWoodBuyer} from './shared/woodBuyer.js'
import {atTrailer,truckCapacity,truckFor} from './shared/woodTruck.js'
import {onFoot} from './shared/birds.js'
import {woodOfferPanel} from './woodOfferPanel.js'
import {bikeColors,canSeeBikeShop,atBikeShop} from './shared/vespino.js'
import {isAtNotice} from './shared/townHall.js'
import {createVega,addVegaSign} from './vega.js'
import {inCubillo,atCubilloExit} from './shared/cubillo.js'
import {addCubillo} from './cubillo.js'
import {atlas,hectares,cubilloMap} from './vegaMap.js'
import {boleaBoard} from './boleaBoard.js'
import {navaBoard} from './navaBoard.js'
import {rentActions,rentChanged,rentLegend,rentLabel,rentSuccess,canFarmVega} from './rentBoard.js'
import {fieldView,manual} from './vegaField.js'
import {atFieldPost} from './fieldPosts.js'
import {fillGuide,navaManual} from './fieldGuide.js'
import {createVegaHands} from './vegaHands.js'
import {touchDevice} from './touchDevice.js'
import {createWoodWorkshop} from './online/wood.js'
import {createTrophyCard} from './online/trophyCard.js'
import {nearbyPieces} from './online/woodPlan.js'
import {furniture} from './shared/woodStore.js'

const paintName=Object.fromEntries(Object.entries(bikeColors).map(([id,c])=>[id,c.name.toLowerCase()]))
const giftInfo=color=>'Recoge tu Vespino '+paintName[color]+' en cualquier «P · Vespino» de Robledo, la Vega, la Nava o El Cubillo.'
const money=n=>n.toLocaleString('es-ES')+(n===1?' moneda':' monedas')
export function createVegaView(p,{scene,camera,cars,dispatch,send,account,enter,resume,message,label}){
 const prompt=document.createElement('button'),dialog=document.createElement('dialog'),book=document.createElement('dialog')
 prompt.id='vegaPrompt';prompt.hidden=true
 const hud=document.getElementById('hud')
 hud.append(prompt)
 const trophyCard=createTrophyCard(hud)
 dialog.id='vegaPanel';book.id='vegaBook'
 dialog.setAttribute('aria-labelledby','vgPanelTitle')
 dialog.className=book.className='vgWindow'
 document.body.append(dialog,book)
 const read=nava=>{
  book.innerHTML='<header><h2>Guía de la '+(nava?'Nava':'Vega')+'</h2><button aria-label="Cerrar manual">✕</button></header><section></section>'
  fillGuide(book.querySelector('section'),nava?navaManual():manual())
  book.querySelector('button').onclick=()=>book.close()
  book.showModal()
  book.querySelector('article').focus()
 }
 const help=document.createElement('button')
 help.textContent='Huertas'
 help.onclick=()=>read(false)
 document.querySelector('#pausemenu .footmenu')?.prepend(help)
 addVegaSign(scene)
 const touch=touchDevice(),farms={},stamps={}
 let zone,garage,owners={},offset=0,local=false,next=0,lastZ=0,loading=false
 let context,working,field,hands,serial=0,pending=false,reloadBoard,reloadLots,reloadNava,market=Promise.resolve()
 const workshop=createWoodWorkshop(p,{request,enter,resume,message,tools:work,changed(id,farm,owner){
  farms[id]={...farm,owner:owner??farm.owner??owners[id]}
  delete stamps[id]
  next=0
 }})
 function workbench(me,section){
  stow()
  workshop.workbench(me,section)
 }
 const now=()=>Date.now()+offset
 const visit=createCoopVisit(p,{request,message,now})
 const door=homeDoor(p,{dialog,panel,finish,message,request,status})
 async function request(q){
  const r=await send(q)
  if(r.now)offset=r.now-Date.now()
  if(r.owners)owners={...r.owners}
  if(r.owned)p.vegaOwned=r.owned
  return r
 }
 let disposeBike,disposeHouse
 function finish(restore=true){
  if(!restore)stow()
  if(workshop.open)return workshop.finish(restore)
  if(!dialog.open)return
  disposeBike?.()
  disposeBike=null
  disposeHouse?.()
  disposeHouse=null
  serial++
  reloadBoard=reloadLots=reloadNava=null
  if(book.open)book.close()
  dialog.close()
  if(restore)resume()
 }
 dialog.oncancel=e=>{e.preventDefault();finish()}
 function panel(title,tag,tab){
  if(!dialog.open)enter()
  reloadBoard=reloadLots=reloadNava=null
  const lots=tab==='lots',nava=tab==='nava'
  dialog.innerHTML=`<header><div><small>${tag}</small><h2 id="vgPanelTitle">${title}</h2></div>
  ${tab?`<nav class="vgTabs" aria-label="Tablón municipal">
   <button data-huertas aria-pressed="${!lots&&!nava}">Huertas<span> · Vega</span></button>
   <button data-solares aria-pressed="${lots}">Solares<span> · Bolea</span></button>
   ${p.navaUnlocked?`<button data-nava aria-pressed="${nava}">La Nava<span> · Secano</span></button>`:''}
  </nav>`:''}
  <button data-help ${lots?'hidden':''}>Manual</button><button data-exit aria-label="Cerrar">✕</button></header>
  <section></section><output role="status">${lots?'Consultando los solares…':nava?'Consultando las parcelas de secano…':'Consultando las huertas…'}</output>`
  if(tab){
   dialog.querySelector('[data-huertas]').onclick=()=>{if(lots||nava)board(true)}
   dialog.querySelector('[data-solares]').onclick=()=>{if(!lots)parcels(false)}
   if(p.navaUnlocked)dialog.querySelector('[data-nava]').onclick=()=>{if(!nava)parcels(true)}
  }
  dialog.querySelector('[data-help]').onclick=()=>read(nava)
  dialog.querySelector('[data-exit]').onclick=()=>finish()
  if(!dialog.open)dialog.showModal()
  else dialog.querySelector('.vgTabs [aria-pressed=true]')?.focus()
  return dialog.querySelector('section')
 }
 function status(txt,err=false){
  const out=dialog.querySelector('output')
  out.textContent=txt;out.classList.toggle('vgError',err)
 }
 function shopAtHen(){
  if(dialog.open||!p.hensDone)return
  const body=panel('Gallinas de Axel','Parque de Angelón'),id=++serial
  henShop(body,p,{request,status,active:()=>dialog.open&&serial===id,now,leave:action=>{finish();dispatch(action)}})
 }
 function shopAtJules(){
  if(dialog.open||!p.navaUnlocked)return
  const body=panel('Tienda de Jules','Cubillico · La Nava'),id=++serial
  dialog.querySelector('[data-help]').hidden=true
  julesShop(body,p,{request,status,active:()=>serial===id})
 }
 let yardAt=0,readingPens=false,lastRev
 function refreshPen(farm){
  if(!farm)return
  const pens=p.pigPens??=[],pen=pens.find(t=>t.id===farm.id)
  if(pen)Object.assign(pen,{count:farm.count,mask:farm.mask})
  else p.pigPens=[...pens,{id:farm.id,count:farm.count,mask:farm.mask,owner:'Tu corral'}]
 }
 function readPens(){
  if(!nearPigBarn(p.x,p.z)){
   yardAt=0
   return
  }
  if(p.pigFarm&&p.pigFarm.rev!==lastRev){
   lastRev=p.pigFarm.rev
   refreshPen(p.pigFarm)
  }
  if(readingPens||now()<yardAt)return
  readingPens=true
  yardAt=now()+8000
  request({type:'pigYard'}).then(r=>{
   if(!r.pens){yardAt=now()+2000;return}
   p.pigPens=r.pens
   refreshPen(p.pigFarm)
  }).catch(()=>{yardAt=now()+2500}).finally(()=>{readingPens=false})
 }
 function shopAtPig(offer=false){
  if(dialog.open||pending||p.dead)return
  const id=serial
  pigShop(offer,p,{panel,request,finish,status,active:()=>dialog.open&&serial===id,refresh:refreshPen})
 }
 async function talkWood(){
  if(pending)return
  pending=true
  try{
   const r=await request({type:'woodSale',op:'talk'})
   if(r.error)message(r.error)
  }catch{message('No se pudo hablar con el alguacil. Vuelve a intentarlo.')}
  finally{pending=false}
 }
 function sellWood(atCart=false){
  if(dialog.open||!onFoot(p))return
  const truck=truckFor(cars,p.id)
  if(!(atCart?atTrailer(p,truck):atWoodBuyer(p)))return
  const body=atCart?panel('Mover leña','4×4 del alguacil'):panel('Leña y remolque','Alguacil · Calle Bolea')
  const id=++serial
  dialog.querySelector('[data-help]').hidden=true
  woodOfferPanel(body,p,{truck,atCart,request,status,finish,message,active:()=>dialog.open&&serial===id})
 }
 async function shopAtBike(){
  if(pending||dialog.open||!canSeeBikeShop(p))return
  pending=true
  const id=serial
  try{
   const initial=await request({type:'bikeShop'})
   if(initial.intro||serial!==id||dialog.open||p.dead||!canSeeBikeShop(p))return
   if(initial.error)return message(initial.error)
   if(!atBikeShop(p))return
   const body=panel('Taller de Vespino','Cubillico · Cristóbal, hijo de Jules')
   dialog.querySelector('[data-help]').hidden=true
   disposeBike=bikeShop(body,initial,{request,status,finish,message})
  }catch{message('No se pudo abrir el taller del Vespino. Vuelve a intentarlo.')}
  finally{pending=false}
 }
 async function travel(to){
  if(pending)return
  pending=true
  try{
   const r=await request({type:'travel',to})
   if(r.error)return dialog.open?status(r.error,true):message(r.error)
   if(r.point){
    // Al cerrar el diálogo se manda la orientación al servidor antes
    // de que llegue la siguiente instantánea de movimiento.
    p.yaw=r.point.yaw;p.pitch=0
   }
   finish()
   next=0
   message(to==='nava'||to==='navaEnd'?'La Nava · Estás a salvo en tus parcelas y dentro de las naves de Josua':to==='cubillo'?'El Cubillo · Taller García González junto al hostal':to==='bonanza'?'Venta Bonanza · N-322 hacia Robledo':to==='vegaEnd'?'Vega del Cubillo · Camino a Robledo':to==='town'?'Robledo · Camino del cementerio':to==='vega'?'Huertas a la izquierda · Voz en toda la Vega':'Huerta '+to)
  }catch{message('No se pudo confirmar el viaje. Vuelve a intentarlo.')}
  finally{pending=false}
 }
 async function collect(){
  if(pending)return
  pending=true
  try{
   const r=await request({type:'bike'})
   message(r.error||'Vespino '+paintName[r.vespino]+' · Solo tú puedes conducirlo')
  }catch{message('No se pudo confirmar la recogida.')}
  finally{pending=false}
 }
 function parcels(nava){
  const body=panel(nava?'Secano de La Nava':'Calle de la Bolea','Ayuntamiento de Robledo',nava?'nava':'lots')
  const id=++serial
  // Un único turno por jugador en el tablón. Cada registro conserva su
  // propio plano y sus titulares, sin sobrescribir las huertas del personaje.
  const reload=(nava?navaBoard:boleaBoard)(body,{account,money,status,send,label,active:()=>serial===id,
   enqueue:task=>{market=market.then(task)}})
  if(nava)reloadNava=reload
  else reloadLots=reload
  reload()
 }
 function board(town,atGate){
  const body=panel(town?'Tablón de huertas':'Vega del Cubillo',town?'Ayuntamiento de Robledo':'Camino de las huertas',town&&'farms')
  const id=++serial
  let data,plot,detail,queued=false
  const get=s=>body.querySelector(s)
  function draw(){
   plot=atGate||plots.find(t=>data.owned.includes(t.id)||data.rents?.[t.id]?.mine)||plots[0]
   body.innerHTML=`<div class="vgBoard">
    <div class="vgLegend"><span>Libre</span><span>Con dueño</span><span>En venta</span><span data-own></span><span data-rents></span><b></b></div>
    ${atlas(p)}
    <div class="vgIds">${plots.map(t=>`<button data-lot="${t.id}">${t.id}</button>`).join('')}</div>
    <aside></aside></div>`
   detail=get('aside')
   for(const b of body.querySelectorAll('[data-lot]')){
    const i=plots.findIndex(t=>t.id===b.dataset.lot)
    b.onclick=()=>{
     select(plots[i])
     detail.scrollIntoView({block:'nearest'})
    }
    b.onkeydown=e=>{
     const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key]
     if(!step)return
     e.preventDefault()
     const t=plots[(i+step+plots.length)%plots.length]
     select(t)
     get('.vgIds [aria-pressed=true]').focus()
    }
   }
  }
  function update(r,reset=false){
   const old=data
   data=r
   if(!old)draw()
   get('.vgLegend [data-own]').textContent='Tuyas '+data.owned.length+'/'+plotLimit
   get('.vgLegend [data-rents]').textContent=rentLegend(data.rents)
   get('.vgLegend b').textContent=money(data.coins)
   for(const b of body.querySelectorAll('[data-lot]')){
    const key=b.dataset.lot,own=data.owned.includes(key),owner=data.owners[key],ad=data.listings[key]
    const rent=data.rents?.[key]
    b.classList.toggle('own',own)
    b.classList.toggle('rent',!!rent&&!rent.tenant)
    b.classList.toggle('rented',!!rent?.mine)
    b.classList.toggle('sold',!!owner&&!own&&!ad&&!rent?.mine)
    b.classList.toggle('sale',!!ad)
    const who=own?'tuya':owner?'de '+owner:'libre'
    b.setAttribute('aria-label','Parcela '+key+', '+who+(ad?', en venta por '+money(ad.price):rent?', '+rentLabel(rent):''))
   }
   // Una actualización de otra parcela no debe borrar el precio que se está
   // escribiendo ni sustituir el anuncio que el comprador está confirmando.
   const k=plot.id,ad=data.listings[k],before=old?.listings[k]
   const changed=old&&(old.owners[k]!==data.owners[k]||before?.id!==ad?.id||before?.price!==ad?.price||
    rentChanged(old.rents?.[k],data.rents?.[k]))
   if(!old||reset||changed||!data.owned.includes(k)&&(old.coins!==data.coins||old.owned.length!==data.owned.length)){
    select(plot)
    if(changed&&!reset)status('La parcela '+k+' ha cambiado. Revisa los nuevos datos.',true)
   }
  }
  function center(){
   const map=get('.vgScroll'),box=get('.vgLot[aria-pressed=true]').getBoundingClientRect()
   map.scrollLeft+=box.left+box.width/2-map.getBoundingClientRect().left-map.clientWidth/2
  }
  function select(t,mode=''){
   plot=t
   const owned=data.owned.includes(t.id),owner=data.owners[t.id],ad=data.listings[t.id]
   const rent=data.rents?.[t.id]
   const price=ad?.price??t.price,full=data.owned.length>=plotLimit
   const canBuy=account()&&!full&&data.coins>=price
   const active=detail.contains(document.activeElement)
   for(const b of body.querySelectorAll('[data-lot]')){
    const selected=b.dataset.lot===t.id
    b.setAttribute('aria-pressed',String(selected))
    if(!b.classList.contains('vgLot'))b.tabIndex=selected?0:-1
   }
   detail.innerHTML=`<div><small>Parcela ${t.id}</small><h3>${hectares(t)}</h3>
    <span>${t.area.toLocaleString('es-ES')} m² · ${t.area/6.25} casillas</span><p></p></div>
    <div>${!owner||ad?`<b>${money(price)}</b>`:''}</div>`
   detail.querySelector('p').textContent=(owned?'Tuya':owner?'De '+owner:'Libre')+(ad?' · En venta':rent?' · '+rentLabel(rent):'')
   const actions=detail.lastElementChild
   function button(key,title,click,primary=false){
    const b=document.createElement('button')
    b.dataset[key]='';b.textContent=title;b.onclick=click
    if(primary)b.className='vgPrimary'
    actions.append(b)
    return b
   }
   const renting=town&&account()&&(rent||mode==='offerRent')
   let hint
   if(!town){
    if((owned||rent?.mine)&&atEntry(p))button('go','Ir a mi puerta',()=>travel(t.id),true)
    if(p.navaUnlocked&&atEntry(p))button('navaEnd','Ir a la Nava',()=>travel('navaEnd'))
    if(atEntry(p)||data.owned.includes(atGate?.id)||data.rents?.[atGate?.id]?.mine)button('return','Volver a Robledo',()=>travel('town'))
    hint='Para comprar, vender o gestionar un rento, ve al despacho de la derecha del Ayuntamiento.'
   }else if(!account())hint='Inicia sesión para comprar, vender, alquilar y cultivar.'
   else if(renting){
    hint=rentActions({data,plot:t.id,maxDaily:t.price,mode,actions,button,status,label,money,save,select:m=>select(t,m),refresh:()=>save({type:'list'},true)})
   }else if(owned){
    const list=price=>save({type:'listSale',plot:t.id,price,listing:ad?.id})
    if(mode==='edit'){
     actions.innerHTML=`<label>Precio en monedas<input inputmode="numeric" autocomplete="off" data-price value="${ad?.price??''}"></label>
      <button data-keys aria-expanded="false">Teclado</button>
      <div class="vgKeys" hidden>${[1,2,3,4,5,6,7,8,9,0,'⌫','Borrar'].map(key=>`<button>${key}</button>`).join('')}</div>`
     const input=get('[data-price]'),toggle=get('[data-keys]'),keys=get('.vgKeys')
     for(const b of keys.children)b.onclick=()=>{
      const key=b.textContent
      input.value=key==='Borrar'?'':key==='⌫'?input.value.slice(0,-1):input.value+key
     }
     toggle.onclick=()=>{
      keys.hidden=!keys.hidden
      toggle.setAttribute('aria-expanded',String(!keys.hidden))
      if(!keys.hidden)keys.firstElementChild.focus()
      center()
      detail.scrollIntoView({block:'nearest'})
     }
     const publish=button('publish',ad?'Guardar precio':'Publicar anuncio',()=>{
      const n=Number(input.value)
      if(!/^\d+$/.test(input.value)||!Number.isSafeInteger(n)||n<1)return status('Escribe un precio entero desde 1 moneda hasta '+money(Number.MAX_SAFE_INTEGER)+'.',true)
      if(n===ad?.price)return status('La huerta ya está en venta a ese precio.',true)
      list(n)
     },true)
     input.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat)publish.click()}
     if(label('accept'))toggle.click()
     else input.select()
     hint='La venta incluye cultivos y regueras. Se cierra el riego y conservas tu Vespino.'
    }else if(mode==='withdraw'){
     button('withdraw','Confirmar retirada',()=>list(null),true)
     hint='¿Retirar el anuncio de '+t.id+'? La huerta seguirá siendo tuya.'
    }else{
     button('sell',ad?'Cambiar precio':'Poner en venta',()=>select(t,'edit'),true)
     if(ad)button('remove','Retirar anuncio',()=>select(t,'withdraw'))
     else button('offerRent','Poner a rento',()=>select(t,'offerRent'))
     hint=ad?'Hasta que alguien la compre, puedes seguir cultivándola y cuenta para el límite de '+plotLimit+' huertas.':data.vespino?giftInfo(data.vespino):'Tú eliges a qué precio ponerla en venta.'
    }
   }else if(owner&&!ad)hint='Esta huerta no está en venta. Elige otra en el plano.'
   else if(mode==='buy'){
    button('buy','Confirmar compra',()=>save({type:'buy',plot:t.id,price,...(ad&&{listing:ad.id})}),true)
    hint='¿Comprar '+t.id+' por '+money(price)+'? Te quedarán '+money(data.coins-price)+'.'+(ad?' Incluye los cultivos y las regueras. Se cierra el riego.':'')
   }else{
    button('buy','Comprar',()=>select(t,'buy'),true).disabled=!canBuy
    hint=full?'Ya tienes el máximo de '+plotLimit+' huertas. Las anunciadas cuentan hasta que se vendan.':
     !canBuy?'Te falta'+(price-data.coins===1?'':'n')+' '+money(price-data.coins)+'.':
     !data.vespino?'Con tu primera huerta te regalamos un Vespino clásico.':'Todos podrán visitarla. Solo tú podrás cultivarla.'
   }
   if(mode&&!renting)button('cancel','Cancelar',()=>select(t))
   if(mode!=='edit'&&(!mode||!renting)&&(mode||active))(actions.querySelector('button:enabled')||get('.vgIds [aria-pressed=true]')).focus()
   status(hint)
   center()
   if(mode)detail.scrollIntoView({block:'nearest'})
  }
  // El servidor admite una solicitud por jugador. Agrupar avisos y
  // descartar una confirmación si se renovó su ficha mientras esperaba.
  function save(q,refresh=false){
   const read=q.type==='list',controls=detail?.lastElementChild
   if(read?queued:body.inert)return
   if(read)queued=true
   else body.inert=true
   market=market.then(async()=>{
    if(id!==serial)return
    try{
     if(read)queued=false
     else{
      if(!controls.isConnected)return
      status(q.type==='buy'?'Registrando la compra…':'Actualizando el tablón…')
     }
     const r=await request(q)
     if(id!==serial)return
     if(r.owners)update(r,refresh||!read&&!r.error)
     if(r.error)return status(r.error,true)
     if(q.type==='buy')status(r.gift?'¡Tu primera huerta! '+giftInfo(r.vespino):'Ya es tuya. Sigue el ramal derecho de la bajada al cementerio hasta la Vega.')
     if(q.type==='listSale')status(q.price===null?'Anuncio retirado. La huerta sigue siendo tuya.':q.plot+' en venta por '+money(q.price)+'. Sigue siendo tuya hasta que alguien la compre.')
     if(q.type==='rent')status(rentSuccess(q))
    }catch{if(id===serial)status(read?'No se ha podido consultar el registro.':'No se pudo confirmar. Vuelve a consultar el tablón.',true)}
    finally{
     if(!read&&id===serial){
      body.inert=false
      get('.vgIds [aria-pressed=true]')?.focus()
     }
    }
   })
  }
  reloadBoard=()=>save({type:'list'})
  reloadBoard()
 }
 function stow(){
  working=null
  field?.dispose()
  field=null
 }
 function marketChanged({plot,owner}={}){
  if(workshop.open&&workshop.plot===plot)workshop.finish()
  if(owner===null){
   if(working?.id===plot)stow()
   delete farms[plot]
   delete owners[plot]
   delete stamps[plot]
   next=0
  }else if(owner){
   if(working?.id===plot)stow()
   owners[plot]=owner
   if(farms[plot])farms[plot]={...farms[plot],owner,water:null}
   delete stamps[plot]
   next=0
  }
  reloadBoard?.()
 }
 async function work(t){
  if(working||!t||!canFarmVega(p,t.id)||p.hunt||p.huntFocus)return
  const token=working={id:t.id}
  const failed=msg=>{
   if(working!==token)return
   stow();message(msg)
  }
  try{
   const data=await request({type:'field',plot:t.id})
   if(working!==token)return
   if(!data.farm)return failed(data.error||'No se pudo leer la huerta.')
   if(!camera.parent)scene.add(camera)
   hands??=createVegaHands(camera)
   const changed=f=>{farms[t.id]={...f,owner:data.owner};delete stamps[t.id]}
   changed(data.farm)
   field=fieldView(p,t,data,{request,now,changed,zone,hands,touch,stop:stow,label})
  }catch{failed('No se pudo leer tu huerta. Vuelve a intentarlo.')}
 }
 function control(k){
  if(!working||dialog.open)return false
  if(field)return field.control(k)
  return ['fire','KeyE','car','pickup'].includes(k)
 }
 function act(){
  if(control("KeyE"))return true
  if(!context||dialog.open||workshop.open)return false
  if(context.door){
   door.act(context.door)
   return true
  }
  if(context.house){
   disposeHouse=homePanel(context.house,p,{panel,status,request,finish,message})
   return true
  }
  if(context.guide){
   const nava=context.guide==='nava'
   const body=panel('Guía de la '+(nava?'Nava':'Vega'),'Ayuntamiento de Robledo')
   dialog.querySelector('[data-help]').hidden=true
   fillGuide(body,nava?navaManual():manual())
   status('Todos contra todos · Puedes gestionar el rento en el tablón del Ayuntamiento.')
   body.querySelector('article').focus()
   return true
  }
  if(context==='coop'){visit.act();return true}
  if(context.cabin){
   workshop.decorate(context.plot,context.cabin.cell)
   return true
  }
  if(context.pieces){
   workshop.store(context.plot,context.pieces)
   return true
  }
  if(context==='bike'){collect();return true}
  if(context==='woodSale'){talkWood();return true}
  if(context==='trailer'){sellWood(true);return true}
  if(context==='town')board(true)
  else if(context==='route'){
   destinations(panel('Elige destino','Camino del cementerio'),p,travel)
   status('En el extremo de la Nava también puedes pasar a la Vega.')
  }
  else if(context==='nava')travel('nava')
  else if(context.secano)workSecano(context.secano,p,{panel,request,finish,status,message,now,travel})
  else if(context==='vega')travel('vega')
  else if(context==='return')travel('town')
  else if(context==='cubillo'||context==='vegaEnd')travel(context)
  else if(context==='field')work(plotAt(p.x,p.z))
  else board(false,gateHere(p))
  return true
 }
 prompt.onclick=act
 async function refresh(){
  loading=true;lastZ=p.z;next=now()+9500
  try{
   const r=await request({type:'near',z:p.z,known:stamps})
   if(!next)return // Se ha vendido una parcela mientras llegaba la respuesta.
   for(const [id,farm] of Object.entries(r.farms??{})){
    if(id===working?.id)continue
    farms[id]=farm;owners[id]=farm.owner;stamps[id]=r.stamps[id]
   }
  }catch{next=now()+3500}
  finally{loading=false}
 }
 let wasNava=false,terrainAt=0
 function paint(enabled,mission,position=p,visitors=[]){
  door.update()
  if(mission?.kind!=='pigs'||!['intro','finish','task'].includes(mission.phase))readPens()
  if(disposeBike&&!canSeeBikeShop(p)){
   finish()
   message('Para volver al taller necesitas una huerta de la Vega y tu Vespino.')
  }
  const secano=inNava(p.x,p.z),parcel=secano&&workPlotAt(p.x,p.z)
  if(secano&&(!wasNava||now()>=terrainAt)){
   terrainAt=now()+60000
   request({type:'navaTerrain'}).then(r=>{
    if(r.fields)p.navaFields=r.fields
    else terrainAt=now()+2500
   }).catch(()=>{terrainAt=now()+2500})
  }
  wasNava=secano
  const here=inVega(p.x,p.z),t=here&&plotAt(p.x,p.z),owned=p.vegaOwned??[]
  if(working&&(working.id!==t?.id||!canFarmVega(p,t.id)||p.hunt))stow()
  field?.update(enabled&&!dialog.open)
  if(here){
   zone??=createVega(scene)
   zone.update(p,visitors,farms,now(),owners)
   if(!working&&!loading&&(now()>=next||Math.abs(lastZ-p.z)>76))refresh()
  }else if(local)zone.hide()
  local=here
  if(inCubillo(p.x,p.z)){
   garage??=addCubillo(scene)
   garage.update(p,now())
  }else if(garage)garage.hide()
  let text=''
  context=null
  const free=enabled&&!dialog.open&&!workshop.open
  const cabin=free&&t&&!working&&!mission&&!p.hunt&&!p.huntFocus&&!p.vehicle&&p.cabins?.[t.id]?.find(b=>
   insideCabin(b,position.x,position.z,.15))
  // Las visitas pueden leer la placa. El control de decoración sigue reservado al dueño.
  trophyCard(cabin,position,p.yaw)
  const coopAction=visit.paint(free&&!mission&&!working&&!p.vehicle&&!p.hunt&&!p.huntFocus&&t&&owned.includes(t.id)?t.id:null,position)
  if(free){
   const guide=(here||secano)&&!mission&&!working&&atFieldPost(p)
   const truck=!mission&&!working&&onFoot(p)&&truckFor(cars,p.id)
   const lot=!mission&&p.homePlot&&p.builderDone&&!p.vehicle&&lotById(p.homePlot)
   const call=!mission&&door.prompt()
   if(call){
    context={door:call}
    text=call.text
   }else if(lot&&onLot(p,lot)){
    context={house:lot}
    text=p.homes?.[lot.id]?'Mi casa · Obras y decoración':'Construir mi casa · '+lot.id
   }else if(mission?.kind==='nava'){
    if(mission.phase==='travel'&&p.vehicle===mission.carId&&atTurn(p)){
     context='nava';text='Ir a la Nava con Jules'
    }
   }else if(huntingTrip(mission)||mission?.kind==='wood'||mission?.kind==='hens'){
    const guest=huntingTrip(mission)?'el Cazador':'Axel'
    if(p.vehicle===mission.carId&&mission.phase==='travel'&&atTurn(p)){
     context='vega';text='Ir a la Vega con '+guest
    }else if(p.vehicle===mission.carId&&mission.phase==='return'&&atEntry(p)){
     context='return';text='Volver a Robledo con '+guest
    }
   }else if(!mission&&atWoodBuyer(p)&&onFoot(p)){context='woodSale';text='Alguacil · Leña y remolque'}
   else if(truck&&atTrailer(p,truck)){
    context='trailer'
    text='Mover leña · Carro '+(p.wood?.trailer??0)+'/'+truckCapacity
   }else if(guide){
    context={guide}
    text='Leer guía de la '+(guide==='nava'?'Nava':'Vega')
   }else if(!p.vehicle&&bikeParkAt(p)){context='bike';text='Recoger mi Vespino'}
   else if(!mission&&secano){
    if(atNava(p)){context='return';text='Volver a Robledo'}
    else if(atNavaEnd(p)){context='vega';text='Continuar a la Vega'}
    else if(parcel&&!p.vehicle&&!p.farmPass&&canFarmNava(p,parcel.id)&&p.navaFields?.[parcel.id]){
     const f=p.navaFields[parcel.id]
     if(!f.tool||now()>=f.since+passMs(f)){
      context={secano:parcel};text=(p.navaRented?.includes(parcel.id)?'Trabajar a rento':'Trabajar mi parcela')+' · '+parcel.id
     }
    }
   }else if(isAtNotice(p)){context='town';text=p.navaUnlocked?'Tablón · Huertas, solares y secano':'Tablón · Huertas y solares'}
   else if(atTurn(p)&&!mission){
    context=p.navaUnlocked?'route':'vega'
    text=p.navaUnlocked?'Elegir destino · La Nava o la Vega':p.vehicle?'¿Ir a la Vega con tu vehículo?':'¿Ir a la Vega?'
   }else if(!mission&&atFarEnd(p)){
    context='cubillo';text=p.vehicle?'¿Ir a El Cubillo con tu vehículo?':'¿Ir a El Cubillo?'
   }else if(!mission&&atCubilloExit(p)){
    context='vegaEnd';text=p.vehicle?'¿Volver a la Vega con tu vehículo?':'¿Volver a la Vega?'
   }else if(here&&!p.huntFocus){
    if(t&&canFarmVega(p,t.id)){
     const renting=p.vegaRented?.includes(t.id)
     if(!renting&&cabin){
      context={plot:t,cabin};text='Decorar cabaña · '+t.id
     }else if(coopAction){
      context='coop';text=coopAction
     }else if(!working&&!p.hunt&&position.x<frontage-.4&&plotAt(position.x,position.z)===t&&!inCabin(p.cabins?.[t.id],position.x,position.z)){
      const pieces=!renting&&!mission&&farms[t.id]?.furniture?.length&&nearbyPieces(position,t,farms[t.id])
      if(pieces?.length){
       context={plot:t,pieces}
       text='Abrir '+furniture[pieces[0].kind].name.toLowerCase()+' · '+t.id
      }else{
       context='field';text='Sacar aperos · '+(renting?'Rento ':'Huerta ')+t.id
      }
     }
    }else if(atEntry(p)){context='entry';text=p.navaUnlocked?'Mis huertas · Robledo · La Nava':'Mis huertas · Volver a Robledo'}
    else{
     const gate=gateHere(p)
     if(gate){
      context='gate'
      text=gate.id+' · '+(p.vegaRented?.includes(gate.id)?'Tu rento':p.vegaLeased?.includes(gate.id)?'A rento':owned.includes(gate.id)?'Tu huerta':owners[gate.id]||'En venta')+' · Plano'
     }
    }
   }
  }
  prompt.hidden=!text||dialog.open
  if(text){
   const key=label(p.vehicle?'recover':'pickup')||(touch?'':'E')
   const caption=(key?key+' · ':'')+text
   if(prompt.textContent!==caption)prompt.textContent=caption
  }
 }
 function showMap(){
  if(!inCubillo(p.x,p.z))return board(false,gateHere(p))
  const body=panel('El Cubillo','N-322 · km 292')
  const map=document.createElement('canvas')
  map.width=1260;map.height=744;map.style.cssText='width:100%;height:100%;object-fit:contain'
  body.append(map)
  const g=map.getContext('2d')
  g.scale(6,6);g.translate(105,59)
  cubilloMap(g,p)
  status('N-322 hacia Robledo o hacia Albacete para ir al Arquillo. Frente al taller se vuelve a la Vega.')
 }
 return {act,paint,finish,travel,control,shopAtHen,shopAtJules,shopAtBike,shopAtPig,sellWood,marketChanged,lotsChanged:()=>reloadLots?.(),navaChanged:()=>reloadNava?.(),showMap,workbench,get working(){return !!working},get prompted(){return !!context},get open(){return dialog.open||workshop.open}}
}
