import {cereals,fertilizers,tractors,tools,supplies,shopOrder,stockLimit,orderLimit} from './shared/navaShop.js'
import {navaPlots,canFarmNava} from './shared/nava.js'
import {yieldQuote} from './shared/navaCrops.js'
import {coinIcon} from './online/coinIcon.js'
import {navigate} from './gamepadMenu.js'
import {previewMachines,sack} from './julesShopArt.js'

const catalog={...tractors,...tools,...supplies}
const shelves=[
 ['tractors','Tractores',tractors,'Todos admiten los mismos aperos. Jules te compra los tractores por la mitad. En el tablón eliges tú el precio.'],
 ['tools','Aperos',tools,'Necesitas arado, sembradora y segadora. Para abonar, elige entre la cuba de purín y el esparcidor de gallinaza.'],
 ['seeds','Semillas',cereals,'El beneficio por hectárea descuenta la semilla y el abono. Elige la superficie al comprar.'],
 ['feed','Abonos',fertilizers,'Abona una vez entre la siembra y la maduración. Sin abonar recibes la mitad del beneficio de usar purín.'],
 ['board','Tablón',null,'Puedes seguir usando el tractor mientras esté anunciado. Solo se traspasa el tractor. Los aperos se quedan contigo.']
]
const number=new Intl.NumberFormat('es-ES',{useGrouping:'always',maximumFractionDigits:4})
const ha=area=>number.format(area/10000)+' ha'
const money=n=>number.format(n)+(n===1?' moneda':' monedas')
const cash=n=>'<span class="jsCash" aria-label="'+money(n)+'">'+coinIcon+number.format(n)+'</span>'
const buyback=id=>Math.floor(tractors[id].price/2)
const shortfall=amount=>(amount===1?'Te falta ':'Te faltan ')+money(amount)+'.'
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}
const profit=(id,feed)=>number.format(yieldQuote({area:10000},id,feed).net)
const art=id=>'<div class="jsArt" aria-hidden="true">'+(supplies[id]?sack(id):
 '<div data-machine="'+id+'"><svg viewBox="0 0 24 24"><path d="M4 13V4h9v5l8 3v4h-1M2 4h13m-4 14h4M7 4v5h6M5 11a5 5 0 1 1 0 10 5 5 0 0 1 0-10m13 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6"/></svg></div>')+'</div>'

// Los sacos son intercambiables entre parcelas. Los atajos para completar
// descuentan el stock ya pagado, incluso si sobran sólo unos metros.
function coverage(player,stock){
 const plots=navaPlots.filter(plot=>canFarmNava(player,plot.id))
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
 if(tractors[id]){
  const mode=item.manual?(item.radio?'Manual con radio':'Manual'):'Automático'
  return `<div class="jsFacts"><b>${item.hp} CV</b><span>${mode}</span></div>`
 }
 if(c)return `<div class="jsFacts"><b>${c.minutes/60} h</b><span>+${profit(id,'pig')} / ha con purín</span></div>`
 if(abono){
  const has=gear.tools.includes(abono.tool)
  return `<div class="jsFacts"><b>${has?'Tienes':'Necesitas'}</b><span>${tools[abono.tool].name}</span></div>`
 }
 return ''
}

function summary(id){
 const product=catalog[id]
 if(cereals[id])return '+'+profit(id,'poultry')+' / ha con gallinaza y +'+profit(id,'none')+' / ha sin abonar.'
 if(id==='pig')return 'Duplica el beneficio de dejar la parcela sin abonar.'
 if(id==='poultry'){
  const {pig,poultry}=fertilizers
  const gain=(poultry.bonus-poultry.cost)-(pig.bonus-pig.cost)
  return 'Ganas '+money(gain)+' más por hectárea que con purín.'
 }
 return product.description
}

export function julesShop(body,p,{request,status,active}){
 const dialog=body.closest('dialog')
 body.className='julesShop'
 const exit=dialog.querySelector('[data-exit]')
 exit.insertAdjacentHTML('beforebegin','<div class="jsWallet"></div>')
 const wallet=dialog.querySelector('.jsWallet')
 const alive=()=>active()&&body.isConnected&&dialog.open
 let gear,coins,tab=shelves[0],back,busy=false,listings=[]
 const get=sel=>body.querySelector(sel)
 const mine=id=>listings.find(a=>a.mine&&a.item===id)
 const reveal=el=>{el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})}

 // Conservar los botones nativos para Tab, el gesto táctil y la cruceta.
 // En el detalle, Atrás regresa a la misma ficha sin salir del comercio.
 const events=new AbortController()
 dialog.addEventListener('close',()=>events.abort(),{once:true})
 dialog.addEventListener('cancel',e=>{
  if(!alive()||!back||busy)return
  e.preventDefault()
  e.stopImmediatePropagation()
  back()
 },{capture:true,signal:events.signal})
 dialog.addEventListener('keydown',e=>{
  if(!alive()||!keys[e.key]||e.target.matches('select,input'))return
  e.preventDefault()
  navigate(dialog,keys[e.key])
 },{signal:events.signal})

 async function trade(order){
  if(busy||!alive())return
  busy=true
  body.inert=true
  status(order?'Confirmando con Jules…':tab[0]==='board'?'Consultando el tablón…':'Consultando tu equipo…')
  let r
  try{r=await request({type:'navaShop',...order})}
  catch{r={error:'Sin respuesta de Jules. Consulta tu equipo antes de repetir la operación.'}}
  if(!alive())return
  busy=body.inert=false
  if(!r?.gear){
   back=null
   body.innerHTML='<button data-update>Consultar de nuevo</button>'
   get('[data-update]').onclick=()=>trade()
   status(r?.error||'No se pudo consultar la tienda.',true)
   return
  }
  gear=r.gear
  coins=r.coins
  listings=r.listings??[]
  wallet.innerHTML=cash(coins)
  wallet.title='Tu saldo · '+money(coins)
  shelf(tab,order?.item)
  if(r.error)return status(r.error,true)
  if(order){
   const name=catalog[order.item].name
   if(order.action==='list')return status(name+' · Anunciado en el tablón por '+money(order.price)+'.')
   if(order.action==='unlist')return status('Anuncio retirado. Conservas el '+name+'.')
   if(order.action==='sell')return status(name+' · Jules te ha pagado '+money(r.amount)+'.'+
    (gear.selected?' Tractor seleccionado · '+tractors[gear.selected].name:' Ya no tienes tractor.'))
   const info=order.area?' · Reservas para '+ha(gear.stock[order.item]):tractors[order.item]?' · Tractor seleccionado':' · En tu equipo'
   status(name+info+(r.amount?' · Pagaste '+money(-r.amount):''))
  }
 }

 function card(id){
  const product=catalog[id],selected=gear.selected===id,owned=gear.tractors.includes(id),stock=gear.stock[id]||0
  const kept=gear.tools.includes(id),supply=supplies[id]
  const ad=owned&&mine(id)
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
   <div class="jsBuy">${owned?`<button data-manage="${id}" aria-label="${ad?'Mi anuncio':'Vender'} · ${product.name}">${ad?'Mi anuncio':'Vender'}</button>`:cash(product.price)}${supply?'<span>/ ha</span>':''}
    <button data-item="${id}" aria-label="${action} · ${product.name}" ${disabled?'disabled':''}>${action}</button>
   </div></div></article>`
 }

 function shelf(next,returnTo){
  const [key,,list,hint]=next
  tab=next
  back=null
  body.innerHTML=`<nav aria-label="Secciones de la tienda">${shelves.map(([id,name])=>
   '<button data-shelf="'+id+'" aria-pressed="'+(id===key)+'">'+name+'</button>').join('')}</nav>
   ${list?`<div class="jsProducts jsScroll" data-group="${key}">${Object.keys(list).map(card).join('')}</div>`:board()}`
  for(const [i,b] of get('nav').querySelectorAll('button').entries())b.onclick=()=>{
   tab=shelves[i]
   if(tab[0]==='board')return trade()
   shelf(tab)
  }
  if(!list)bindBoard()
  for(const b of body.querySelectorAll('[data-manage]'))b.onclick=()=>manage(b.dataset.manage)
  for(const b of body.querySelectorAll('[data-item]')){
   const id=b.dataset.item
   b.onclick=()=>gear.tractors.includes(id)?trade({action:'select',item:id,rev:gear.rev}):checkout(id)
  }
  previewMachines(body,key==='tractors'||key==='board')
  status(hint)
  const target=returnTo&&get('[data-item="'+returnTo+'"]:enabled,[data-manage="'+returnTo+'"]')
  reveal(target||get('[aria-pressed=true]'))
  if(returnTo&&!target)get('[data-item="'+returnTo+'"]')?.closest('article').scrollIntoView({block:'nearest'})
 }

 function board(){
  const owned=gear.tractors.map(id=>{
   const ad=mine(id)
   return `<button data-manage="${id}">${tractors[id].name}
    ${ad?'<span>Tu anuncio '+cash(ad.price)+'</span>':'<span>Poner en venta</span>'}</button>`
  })
  return `<div class="jsBoard jsScroll">
   <div class="jsBoardHead"><h3>Tablón de Jules</h3><button data-refresh>Actualizar</button></div>
   ${owned.length?'<div class="jsOwned">'+owned.join('')+'</div>':''}
   <small>Tractores de otros jugadores</small><div class="jsListings"></div>
  </div>`
 }

 function bindBoard(){
  get('[data-refresh]').onclick=()=>trade()
  const container=get('.jsListings')
  const others=listings.filter(ad=>!ad.mine)
  if(!others.length)container.innerHTML='<p>Aún no hay tractores de otros jugadores a la venta.</p>'
  for(const ad of others){
   const id=ad.item,owned=gear.tractors.includes(id),row=document.createElement('article')
   row.innerHTML=`${art(id)}
    <div><h3>${tractors[id].name}</h3>${detail(id,gear)}<div class="jsSeller"></div></div>
    <div class="jsBuy">${cash(ad.price)}<button data-buy-used="${id}" ${owned?'disabled':''}>${owned?'Ya lo tienes':'Comprar'}</button></div>`
   row.querySelector('.jsSeller').textContent='Vende · '+ad.seller
   const buy=row.querySelector('button')
   buy.setAttribute('aria-label',buy.textContent+' · '+tractors[id].name+' · '+ad.seller+' · '+money(ad.price))
   buy.onclick=()=>transfer(id,'buyUsed',ad)
   container.append(row)
  }
 }

 function tractorPage(id,title,content,previous){
  back=previous
  body.innerHTML=`<div class="jsCheckout jsScroll">
   <div class="jsSummary jsTransfer">${art(id)}<div>
    <small>${title}</small><h3>${tractors[id].name}</h3>${detail(id,gear)}
    ${content}
   </div></div></div>`
  previewMachines(body,true)
  get('[data-cancel]').onclick=back
 }

 function manage(id){
  const ad=mine(id)
  tractorPage(id,'Tu tractor',`
   <div class="jsChoices">
    <button data-sell>Vender a Jules ${cash(buyback(id))}</button>
    <button data-list>${ad?'Cambiar precio '+cash(ad.price):'Anunciar en el tablón'}</button>
    ${ad?'<button data-unlist>Retirar anuncio</button>':''}
    <button data-cancel>Volver</button>
   </div>`,()=>shelf(tab,id))
  status('Jules paga la mitad. En el tablón eliges el precio y esperas a un comprador.')
  get('[data-sell]').onclick=()=>transfer(id,'sell',ad)
  get('[data-list]').onclick=()=>advertise(id,ad)
  if(ad)get('[data-unlist]').onclick=()=>transfer(id,'unlist',ad)
  reveal(get('[data-list]'))
 }

 function transfer(id,action,ad){
  const sell=action==='sell',withdraw=action==='unlist'
  const title=sell?'Venta a Jules':withdraw?'Retirar anuncio':'Compra en el tablón'
  const price=sell?buyback(id):ad.price
  const after=sell?coins+price:coins-price
  const missing=!withdraw&&!sell&&after<0
  const label=sell?'Confirmar venta a Jules':withdraw?'Retirar anuncio':'Confirmar compra'
  const bill=withdraw?'':`<div class="jsBill"><div>${sell?'Cobras':'Pagas'} ${cash(price)}</div><div>Saldo final ${cash(after)}</div></div>`
  tractorPage(id,title,`
   <div class="jsStock"></div>${bill}
   <div class="jsActions"><button data-cancel>Volver</button><button data-confirm>${label}</button></div>`,
   sell||withdraw?()=>manage(id):()=>shelf(tab))
  get('.jsStock').textContent=sell?'Precio de tienda · '+money(tractors[id].price)+(ad?' · Se retirará tu anuncio.':''):
   withdraw?'Retirarás el anuncio de '+money(price)+'. El tractor seguirá siendo tuyo.':
   'Vende · '+ad.seller+' · Nuevo en tienda por '+money(tractors[id].price)+'.'
  status(missing?shortfall(-after):withdraw?'Nadie podrá comprarlo hasta que vuelvas a anunciarlo.':
   sell?'Vendes solo el tractor y conservas todos tus aperos.':tractors[id].description,missing)
  get('[data-confirm]').disabled=missing
  get('[data-confirm]').onclick=()=>trade({action,item:id,rev:gear.rev,...(!sell&&{listing:ad.id}),...(action==='buyUsed'&&{price})})
  reveal(get('[data-cancel]'))
 }

 function advertise(id,ad){
  const title=ad?'Cambiar precio':'Anunciar en el tablón'
  tractorPage(id,title,`
   <div class="jsStock">Nuevo en tienda · ${money(tractors[id].price)}</div>
   <div class="jsAsk"><label>Precio en monedas<input inputmode="numeric" autocomplete="off" data-price></label>
    <button data-keys aria-expanded="false">Teclado</button></div>
   <div class="vgKeys" hidden>${[1,2,3,4,5,6,7,8,9,0,'⌫','Borrar'].map(key=>`<button>${key}</button>`).join('')}</div>
   <div class="jsActions"><button data-cancel>Volver</button><button data-confirm>${ad?'Guardar precio':'Publicar anuncio'}</button></div>`,()=>manage(id))
  const input=get('[data-price]'),confirm=get('[data-confirm]'),keys=get('.vgKeys'),toggle=get('[data-keys]')
  function check(){
   const price=Number(input.value)
   const error=!/^\d+$/.test(input.value)||!Number.isSafeInteger(price)||price<1?'Escribe un número entero de monedas mayor que cero.':
    price===ad?.price?'Ese es el precio actual de tu anuncio.':''
   status(error||'Si alguien lo compra, cobrarás '+money(price)+'. Hasta entonces puedes seguir usándolo.',!!input.value&&!!error&&price!==ad?.price)
   confirm.disabled=!!error
   confirm.onclick=()=>trade({action:'list',item:id,price,rev:gear.rev,...(ad&&{listing:ad.id})})
  }
  input.value=ad?.price??''
  input.oninput=check
  input.onkeydown=e=>{
   if(e.key!=='Enter')return
   e.preventDefault()
   if(!e.repeat)confirm.click()
  }
  for(const b of keys.children)b.onclick=()=>{
   const key=b.textContent
   input.value=key==='Borrar'?'':key==='⌫'?input.value.slice(0,-1):input.value+key
   check()
  }
  toggle.onclick=()=>{
   keys.hidden=!keys.hidden
   toggle.setAttribute('aria-expanded',String(!keys.hidden))
   if(!keys.hidden)reveal(keys.firstElementChild)
  }
  check()
  reveal(input)
  input.select()
 }

 function checkout(id){
  const product=catalog[id],stock=gear.stock[id]||0
  back=()=>shelf(tab,id)
  const supply=supplies[id]
  const subtitle=tractors[id]?product.description:
   tools[id]?'Lo conservarás para todos tus tractores.':'Tienes para '+ha(stock)+' · Máximo '+ha(stockLimit)
  const options=supply?coverage(p,stock).map(([m,title])=>'<option value="'+m+'">'+title+'</option>').join(''):''
  body.innerHTML=`<div class="jsCheckout jsScroll">
   <div class="jsSummary">${art(id)}<div>
    <small>Confirmar compra</small><h3>${product.name}</h3>${tractors[id]?detail(id,gear):`<p>${product.description}</p>`}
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
   const error=r.error||(coins<cost?shortfall(cost-coins):'')
   confirm.disabled=!!error
   get('.jsBill').innerHTML=r.error?'':`<div>Total ${cash(cost)}</div><div>Saldo tras la compra ${cash(coins-cost)}</div>`
   status(error||(supply?'Con esta compra tendrás para '+ha(r.gear.stock[id])+'.':
    tractors[id]?'Quedará seleccionado para tu próxima labor. Los aperos se compran aparte.':'Comprueba el total antes de confirmar.'),!!error)
   confirm.onclick=()=>trade(q)
  }
  cancel.onclick=back
  if(area)area.onchange=quote
  quote()
  reveal(area||cancel)
 }
 return trade()
}
