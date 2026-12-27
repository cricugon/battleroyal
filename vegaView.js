import {plots,inVega,plotAt,frontage} from './shared/vega.js'
import {atBikePark,atEntry,atTurn,gateHere} from './shared/vegaTravel.js'
import {isAtNotice} from './shared/townHall.js'
import {createVega,addVegaSign} from './vega.js'
import {atlas,hectares} from './vegaMap.js'
import {fieldView,manual} from './vegaField.js'
import {createVegaHands} from './vegaHands.js'
import {touchDevice} from './touchDevice.js'

const paintName={red:'rojo',blue:'azul',black:'negro'}
const giftInfo=color=>'Tu Vespino '+paintName[color]+' te espera frente al cuartel, en la salida de Huertas.'
export function createVegaView(p,{scene,camera,send,account,enter,resume,message,label}){
 const prompt=document.createElement('button'),dialog=document.createElement('dialog'),book=document.createElement('dialog')
 prompt.id='vegaPrompt';prompt.hidden=true
 document.getElementById('hud').append(prompt)
 dialog.id='vegaPanel';book.id='vegaBook'
 dialog.className=book.className='vgWindow'
 document.body.append(dialog,book)
 const read=()=>{
  book.innerHTML='<header><h2>Manual de la huerta</h2><button aria-label="Cerrar manual">✕</button></header>'+manual(trial,touch)
  book.querySelector('button').onclick=()=>book.close()
  book.showModal()
  book.querySelector('article').focus()
 }
 const help=document.createElement('button')
 help.textContent='Huertas'
 help.onclick=read
 document.querySelector('#pausemenu .footmenu')?.prepend(help)
 addVegaSign(scene)
 const touch=touchDevice(),farms={},stamps={}
 let zone,owners={},offset=0,local=false,next=0,lastZ=0,loading=false,trial=false
 let context,working,field,hands,serial=0,arrived,pending=false
 const now=()=>Date.now()+offset
 async function request(q){
  const r=await send(q)
  if(r.now)offset=r.now-Date.now()
  if(r.farmTest)trial=true
  if(r.owners)owners=r.owners
  if(r.owned)p.vegaOwned=r.owned
  return r
 }
 function finish(restore=true){
  if(!restore)stow()
  if(!dialog.open)return
  serial++
  if(book.open)book.close()
  dialog.close()
  if(restore)resume()
 }
 dialog.oncancel=e=>{e.preventDefault();finish()}
 function panel(title,tag){
  enter()
  dialog.innerHTML=`<header><div><small>${tag}</small><h2>${title}</h2></div>
  <button data-help>Manual</button><button data-exit aria-label="Cerrar">✕</button></header>
  <section></section><output role="status">Consultando las huertas…</output>`
  dialog.querySelector('[data-help]').onclick=read
  dialog.querySelector('[data-exit]').onclick=()=>finish()
  dialog.showModal()
  return dialog.querySelector('section')
 }
 function status(txt,err=false){
  const out=dialog.querySelector('output')
  out.textContent=txt;out.classList.toggle('vgError',err)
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
   message(to==='town'?'Robledo · Camino del cementerio':to==='vega'?'Huertas a la izquierda · Voz en toda la Vega':'Huerta '+to)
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
 async function board(town,atGate){
  const body=panel(town?'Huertas en venta':'Vega del Cubillo',town?'Ayuntamiento de Robledo':'Camino de las huertas')
  const id=++serial
  let data,plot=atGate||plots.find(t=>p.vegaOwned?.includes(t.id))||plots[0]
  function select(t,confirm=false){
   plot=t
   const owned=data.owned.includes(t.id),owner=owners[t.id]
   const detail=body.querySelector('aside')
   for(const b of body.querySelectorAll('[data-lot]'))b.setAttribute('aria-pressed',String(b.dataset.lot===t.id))
   const lot=body.querySelector('[data-lot="'+t.id+'"]')
   lot.scrollIntoView({block:'nearest',inline:'center'})
   const free=town&&data.farmTest&&!data.testPlot&&!owner
   const price=free?0:t.price,canBuy=town&&account()&&!owner&&data.coins>=price
   const testPlot=data.testPlot===t.id
   detail.innerHTML=`<div><small>Parcela ${t.id}</small><h3>${hectares(t)}</h3>
   <span>${t.area.toLocaleString('es-ES')} m² · ${t.area/6.25} casillas</span><p></p></div>
   <div><b>${free||testPlot?'Gratis · Pruebas':price+' monedas'}</b>
   ${town?`<button class="vgPrimary" data-buy ${canBuy?'':'disabled'}>${owned?'Tuya':owner?'Vendida':confirm?'Confirmar compra':free?'Comprar gratis':'Comprar'}</button>`:
    owned&&atEntry(p)?'<button class="vgPrimary" data-go>Ir a mi puerta</button>':''}
   ${confirm?'<button data-cancel>Cancelar</button>':''}
   ${!town&&(atEntry(p)||data.owned.includes(atGate?.id))?'<button data-return>Volver a Robledo</button>':''}</div>`
   detail.querySelector('p').textContent=testPlot?'Tu huerta de prueba':owned?'En propiedad':owner?'De '+owner:'Libre'
   const buy=detail.querySelector('[data-buy]')
   if(buy)buy.onclick=async()=>{
    if(!canBuy||pending)return
    if(!confirm)return select(t,true)
    pending=true;buy.disabled=true
    status('Registrando la compra…')
    try{
     const r=await request({type:'buy',plot:t.id,price})
     if(id!==serial)return
     if(r.owners){data=r;paint()}
     if(r.error)return status(r.error,true)
     status(free?'Huerta de prueba registrada. '+(r.gift?giftInfo(r.vespino):'Recoge los aperos y semillas gratis en las tiendas.'):
      r.gift?'¡Tu primera huerta! '+giftInfo(r.vespino):'Ya es tuya. Sigue el ramal derecho de la bajada al cementerio hasta la Vega.')
    }catch{status('Cierra y vuelve a consultar el tablón para comprobar la compra.',true)}
    finally{pending=false}
   }
   if(confirm)detail.querySelector('[data-cancel]').onclick=()=>select(t)
   const go=detail.querySelector('[data-go]'),back=detail.querySelector('[data-return]')
   if(go)go.onclick=()=>travel(t.id)
   if(back)back.onclick=()=>travel('town')
   status(!account()?'Inicia sesión para comprar y cultivar.':
    free?(confirm?'Será tu única parcela de prueba. La elección es permanente y no gastarás monedas.':'Elige una parcela gratis para probar cultivos. En las tiendas, busca la sección Huerta.'):
    testPlot?'Aperos y semillas gratis en las tiendas. Dentro puedes avanzar un día cada vez. Las ventas se simulan.':
    !town?'Las huertas se compran en el despacho de la derecha del Ayuntamiento.':
    confirm?'La compra es permanente. Te quedarán '+(data.coins-t.price)+' monedas.':
    owned&&data.vespino?giftInfo(data.vespino):owner?'Elige otra parcela en el plano.':
    canBuy?data.owned.length?'Solo tú podrás entrar y cultivar esta huerta.':'Con tu primera huerta te regalamos un Vespino clásico.':'Te faltan '+(t.price-data.coins)+' monedas.',confirm)
  }
  function paint(){
   body.innerHTML=`<div class="vgBoard">
    <div class="vgLegend"><span>Libre</span><span>Vendida</span><span>Tuya</span><b>${data.coins} monedas</b></div>
    ${atlas(p,owners,data.owned)}
    <div class="vgIds">${plots.map(t=>`<button data-lot="${t.id}" class="${data.owned.includes(t.id)?'own':owners[t.id]?'sold':'free'}">${t.id}</button>`).join('')}</div>
    <aside></aside></div>`
   for(const b of body.querySelectorAll('[data-lot]'))b.onclick=()=>{if(!pending)select(plots.find(t=>t.id===b.dataset.lot))}
   select(plot)
  }
  try{
   data=await request({type:'list'})
   if(id!==serial)return
   if(data.error)return status(data.error,true)
   if(data.farmTest&&!atGate)plot=plots.find(t=>data.testPlot?t.id===data.testPlot:!owners[t.id])||plot
   paint()
  }catch{if(id===serial)status('No se ha podido consultar el registro.',true)}
 }
 function stow(){
  working=null
  field?.dispose()
  field=null
 }
 async function work(t){
  if(working)return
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
  }catch{failed('No se pudo leer tu huerta. Vuelve a entrar.')}
 }
 function control(k){
  if(!working||dialog.open)return false
  if(field)return field.control(k)
  return ['fire','KeyE','car','pickup'].includes(k)
 }
 function act(){
  if(control("KeyE"))return true
  if(!context||dialog.open)return false
  if(context==='bike'){collect();return true}
  if(context==='town')board(true)
  else if(context==='vega')travel('vega')
  else if(context==='field')work(plotAt(p.x,p.z))
  else board(false,gateHere(p))
  return true
 }
 prompt.onclick=act
 async function refresh(){
  loading=true;lastZ=p.z;next=now()+9500
  try{
   const r=await request({type:'near',z:p.z,known:stamps})
   for(const [id,farm] of Object.entries(r.farms??{})){
    if(id===working?.id)continue
    farms[id]=farm;owners[id]=farm.owner;stamps[id]=r.stamps[id]
   }
  }catch{next=now()+3500}
  finally{loading=false}
 }
 function paint(enabled,mission,position=p){
  const here=inVega(p.x,p.z),t=here&&plotAt(p.x,p.z),owned=p.vegaOwned??[]
  if(working&&(working.id!==t?.id||!owned.includes(t.id)))stow()
  field?.update(enabled&&!dialog.open)
  if(here){
   zone??=createVega(scene)
   zone.update(p,owned,farms,now(),owners)
   if(!working&&!loading&&(now()>=next||Math.abs(lastZ-p.z)>76))refresh()
  }else if(local)zone.hide()
  local=here
  if(!t)arrived=null
  let text=''
  context=null
  if(enabled&&!dialog.open){
   if(!p.vehicle&&atBikePark(p)){context='bike';text='Recoger mi Vespino'}
   else if(isAtNotice(p)){context='town';text='Tablón · Comprar huertas'}
   else if(atTurn(p)&&!mission){
    context='vega'
    text=p.vehicle?'¿Ir a la Vega con tu vehículo?':'¿Ir a la Vega?'
   }else if(here){
    if(t&&owned.includes(t.id)){
     if(!working&&position.x<frontage-.4&&plotAt(position.x,position.z)===t){
      if(arrived!==t&&!loading){arrived=t;work(t)}
      else if(arrived===t){context='field';text='Sacar aperos · Huerta '+t.id}
     }
    }else if(atEntry(p)){context='entry';text='Mis huertas · Volver a Robledo'}
    else{
     const gate=gateHere(p)
     if(gate){
      context='gate'
      text=gate.id+' · '+(owned.includes(gate.id)?'Tu huerta':owners[gate.id]||'En venta')+' · Plano'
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
 return {act,paint,finish,control,get working(){return !!working},showMap(){board(false,gateHere(p))},get open(){return dialog.open}}
}
