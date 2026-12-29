import {cereals,fertilizers,tractors,tools,supplies,shopOrder,stockLimit,orderLimit} from './shared/navaShop.js'
import {navaPlots} from './shared/nava.js'
import {yieldQuote} from './shared/navaCrops.js'
import {coinIcon} from './online/coinIcon.js'
import {navigate} from './gamepadMenu.js'
import {previewMachines,sack} from './julesShopArt.js'

const catalog={...tractors,...tools,...supplies}
const shelves=[
 ['tractors','Tractores',tractors,'El tractor seleccionado hace las labores en tus parcelas de la Nava. Todos admiten los mismos aperos.'],
 ['tools','Aperos',tools,'Necesitas arado, sembradora y segadora. Para abonar, elige entre la cuba de purín y el esparcidor de gallinaza.'],
 ['seeds','Semillas',cereals,'El beneficio por hectárea descuenta la semilla y el abono. Elige la superficie al comprar.'],
 ['feed','Abonos',fertilizers,'Abona una vez entre la siembra y la maduración. Sin abonar recibes la mitad del beneficio de usar purín.']
]
const number=new Intl.NumberFormat('es-ES',{useGrouping:'always',maximumFractionDigits:4})
const ha=area=>number.format(area/10000)+' ha'
const money=n=>number.format(n)+(n===1?' moneda':' monedas')
const cash=n=>'<span class="jsCash" aria-label="'+money(n)+'">'+coinIcon+number.format(n)+'</span>'
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}
const profit=(id,feed)=>number.format(yieldQuote({area:10000},id,feed).net)
const art=id=>'<div class="jsArt" aria-hidden="true">'+(supplies[id]?sack(id):
 '<div data-machine="'+id+'"><svg viewBox="0 0 24 24"><path d="M4 13V4h9v5l8 3v4h-1M2 4h13m-4 14h4M7 4v5h6M5 11a5 5 0 1 1 0 10 5 5 0 0 1 0-10m13 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6"/></svg></div>')+'</div>'

// Los sacos son intercambiables entre parcelas. Los atajos para completar
// descuentan el stock ya pagado, incluso si sobran sólo unos metros.
function coverage(owned,stock){
 const plots=navaPlots.filter(plot=>owned?.includes(plot.id))
 if(plots.length>1)plots.push({id:'Mis parcelas',area:plots.reduce((sum,t)=>sum+t.area,0)})
 const choices=new Map()
 for(const {id,area} of plots){
  if(stock&&stock<area)choices.set(area-stock,'Completar '+id+' · '+ha(area-stock))
  choices.set(area,id+' · '+ha(area))
 }
 for(const area of [5000,10000,20000,orderLimit])if(!choices.has(area))choices.set(area,ha(area))
 const room=stockLimit-stock
 if(room>0&&room<orderLimit&&!choices.has(room))choices.set(room,'Llenar almacén · '+ha(room))
 return [...choices]
}

function detail(id,gear){
 const item=catalog[id],c=cereals[id],abono=fertilizers[id]
 if(tractors[id])return `<div class="jsFacts"><b>${item.hp} CV</b><span>${item.passMs/1000} s por pasada</span></div>`
 if(c)return `<div class="jsFacts"><b>${c.minutes/60} h</b><span>+${profit(id,'pig')} / ha con purín</span></div>`
 if(abono){
  const has=gear.tools.includes(abono.tool)
  return `<div class="jsFacts"><b>${has?'Tienes':'Necesitas'}</b><span>${tools[abono.tool].name}</span></div>`
 }
 return ''
}

function summary(id){
 const product=catalog[id]
 if(tractors[id])return product.description.replace(/\. .*/,'.')
 if(cereals[id])return '+'+profit(id,'poultry')+' / ha con gallinaza y +'+profit(id,'none')+' / ha sin abonar.'
 if(id==='pig')return 'Duplica el beneficio de dejar la parcela sin abonar.'
 if(id==='poultry'){
  const {pig,poultry}=fertilizers
  const gain=(poultry.bonus-poultry.cost)-(pig.bonus-pig.cost)
  return 'Ganas '+money(gain)+' más por hectárea que con purín.'
 }
 return product.description
}

export function julesShop(body,p,{request,status,active,repeat}){
 const dialog=body.closest('dialog')
 body.className='julesShop'
 const exit=dialog.querySelector('[data-exit]')
 exit.insertAdjacentHTML('beforebegin','<button data-repeat title="Repetir Por el surco" aria-label="Repetir misión Por el surco">Repetir <span>misión</span></button><div class="jsWallet"></div>')
 const again=dialog.querySelector('[data-repeat]'),wallet=dialog.querySelector('.jsWallet')
 const alive=()=>active()&&body.isConnected&&dialog.open
 let gear,coins,tab=shelves[0],item,busy=false
 const get=sel=>body.querySelector(sel)
 const reveal=el=>{el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})}
 again.onclick=()=>{if(!busy)repeat()}

 // Conservar los botones nativos para Tab, el gesto táctil y la cruceta.
 // En el detalle, Atrás regresa a la misma ficha sin salir del comercio.
 const events=new AbortController()
 dialog.addEventListener('close',()=>events.abort(),{once:true})
 dialog.addEventListener('cancel',e=>{
  if(!alive()||!item||busy)return
  e.preventDefault()
  e.stopImmediatePropagation()
  shelf(tab,item)
 },{capture:true,signal:events.signal})
 dialog.addEventListener('keydown',e=>{
  if(!alive()||!keys[e.key]||e.target.matches('select'))return
  e.preventDefault()
  navigate(dialog,keys[e.key])
 },{signal:events.signal})

 async function trade(order){
  if(busy||!alive())return
  busy=true
  body.inert=again.disabled=true
  status(order?'Confirmando con Jules…':'Consultando tu equipo…')
  let r
  try{r=await request({type:'navaShop',...order})}
  catch{r={error:'Sin respuesta de Jules. Consulta tu equipo antes de volver a comprar.'}}
  if(!alive())return
  busy=body.inert=again.disabled=false
  if(!r?.gear){
   item=null
   again.hidden=false
   body.innerHTML='<button data-update>Consultar de nuevo</button>'
   get('[data-update]').onclick=()=>trade()
   status(r?.error||'No se pudo consultar la tienda.',true)
   return
  }
  gear=r.gear
  coins=r.coins
  wallet.innerHTML=cash(coins)
  wallet.title='Tu saldo · '+money(coins)
  shelf(tab,order?.item)
  if(r.error)return status(r.error,true)
  if(order){
   const name=catalog[order.item].name
   const info=order.area?' · Reservas para '+ha(gear.stock[order.item]):tractors[order.item]?' · Tractor seleccionado':' · En tu equipo'
   status(name+info+(r.amount?' · Pagaste '+money(-r.amount):''))
  }
 }

 function card(id){
  const product=catalog[id],selected=gear.selected===id,owned=gear.tractors.includes(id),stock=gear.stock[id]||0
  const kept=gear.tools.includes(id),supply=supplies[id]
  const tag=selected?'Seleccionado':kept||owned?'En propiedad':supply?'Tienes '+ha(stock):''
  const disabled=selected||kept||stock>=stockLimit
  const action=selected?'En uso':owned?'Seleccionar':kept?'Comprado':disabled?'Almacén lleno':supply?'Elegir cantidad':'Comprar'
  return `<article class="jsProduct${selected?' jsSelected':''}">
   <div class="jsVisual">${art(id)}
   ${tag?'<div class="jsTag">'+tag+'</div>':''}</div>
   <div class="jsInfo">
   <h3>${product.name}</h3>
   ${detail(id,gear)}
   <p>${summary(id)}</p>
   <div class="jsBuy">${cash(product.price)}${supply?'<span>/ ha</span>':''}
    <button data-item="${id}" aria-label="${action} · ${product.name}" ${disabled?'disabled':''}>${action}</button>
   </div></div></article>`
 }

 function shelf(next,returnTo){
  const [key,,list,hint]=next
  tab=next
  item=null
  again.hidden=false
  body.innerHTML=`<nav aria-label="Secciones de la tienda">${shelves.map(([id,name])=>
   '<button data-shelf="'+id+'" aria-pressed="'+(id===key)+'">'+name+'</button>').join('')}</nav>
   <div class="jsProducts jsScroll" data-group="${key}">${Object.keys(list).map(card).join('')}</div>`
  for(const [i,b] of get('nav').querySelectorAll('button').entries())b.onclick=()=>shelf(shelves[i])
  for(const b of body.querySelectorAll('[data-item]')){
   const id=b.dataset.item
   b.onclick=()=>gear.tractors.includes(id)?trade({action:'select',item:id,rev:gear.rev}):checkout(id)
  }
  previewMachines(body,key==='tractors')
  status(hint)
  const back=returnTo&&get('[data-item="'+returnTo+'"]')
  if(back?.disabled)back.closest('article').scrollIntoView({block:'nearest'})
  reveal(back&&!back.disabled?back:get('[aria-pressed=true]'))
 }

 function checkout(id){
  const product=catalog[id],stock=gear.stock[id]||0
  item=id
  again.hidden=true
  const supply=supplies[id]
  const subtitle=tractors[id]?'Lo dejarás seleccionado para tus próximas labores.':
   tools[id]?'Lo conservarás para todos tus tractores.':'Tienes para '+ha(stock)+' · Máximo '+ha(stockLimit)
  const options=supply?coverage(p.navaOwned,stock).map(([m,title])=>'<option value="'+m+'">'+title+'</option>').join(''):''
  body.innerHTML=`<div class="jsCheckout jsScroll">
   <div class="jsSummary">${art(id)}<div>
    <small>Confirmar compra</small><h3>${product.name}</h3><p>${product.description}</p>
    ${supply?'<label>Comprar para<select data-area>'+options+'</select></label>':''}
    <div class="jsStock">${subtitle}</div>
    <div class="jsBill"></div>
    <div class="jsActions"><button data-cancel>Volver</button><button data-confirm>Confirmar compra</button></div>
   </div></div></div>`
  previewMachines(body,!!tractors[id])
  const area=get('[data-area]'),confirm=get('[data-confirm]'),cancel=get('[data-cancel]')
  const quote=()=>{
   const q={action:'buy',item:id,rev:gear.rev,...(supply&&{area:Number(area.value)})}
   const r=shopOrder(gear,q),cost=-r.amount
   const error=r.error||(coins<cost?'Te faltan '+money(cost-coins)+'.':'')
   confirm.disabled=!!error
   get('.jsBill').innerHTML=r.error?'':`<div>Total ${cash(cost)}</div><div>Saldo tras la compra ${cash(coins-cost)}</div>`
   status(error||(supply?'Con esta compra tendrás para '+ha(r.gear.stock[id])+'.':'Comprueba el total antes de confirmar.'),!!error)
   confirm.onclick=()=>trade(q)
  }
  cancel.onclick=()=>shelf(tab,id)
  if(area)area.onchange=quote
  quote()
  reveal(area||cancel)
 }
 return trade()
}
