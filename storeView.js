import {STORES as stores,offersFor,tradeError} from './shared/store.js'
import {farmOffers,farmSizes,farmTradeError} from './shared/farmStock.js'
import {crops} from './shared/farming.js'
import {ITEMS,CAPACITY} from './shared/catalog.js'
import {touchDevice} from './touchDevice.js'
import {nearStore,storeLocal} from './shared/superM.js'
import {nearEstanco,estancoLocal} from './shared/estanco.js'
import {shopAt,counterAt} from './shared/shops.js'
import {inVega} from './shared/vega.js'
import {insideHall} from './shared/townHall.js'
import {barLockedNotice,insideBar} from './shared/barNuevo.js'
import {itemIcon} from './online/bag.js'
import {coinIcon} from './online/coinIcon.js'
import {storeDialogue} from './storeDialogue.js'

const farmGroups={tools:'Herramientas',seeds:'Semillas',produce:'Vender cosecha'}
const sections={ammo:'Munición',care:'Curas y blindaje',special:'Especiales',upgrade:'Accesorios permanentes'}
const money=n=>n+(n===1?' moneda':' monedas')
const quantity=(o,sell)=>o.farm?1:sell?o.sellCount:o.count
const cost=(o,sell)=>o.farm?o.price:sell?o.sellPrice:o.price
const kilos=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2})
const name=(o,sell)=>o.name+(quantity(o,sell)>1?' × '+quantity(o,sell):'')
const farmIcons={
 hoe:'M3 21 18 2m-5 5 8 5-4 5-7-6',
 sickle:'M3 19 8 14l2 2-5 5ZM9 15C24 13 19 4 11 3c15-1 14 17-2 14',
 shovel:'m7 11 6 6-4 4-6 .1.1-6ZM10 14 18 6m-2-2 2-2 4 4-2 2z',
 can:'M4 10h11v10H4zM5 10c0-9 10-9 10 0M4 12c-4 0-4 6 0 6m11-3 5-6 2 2-7 8m4-11 4 4',
 beans:'M3 21C3 10 8 2 21 3 19 14 14 20 3 21ZM8 15v.1M12 11v.1M16 7v.1',
 lettuce:'M12 21C6 21 2 17 2 12q-1-6 5-6 5-8 10 0 6 0 5 6c0 5-4 9-10 9Zm0 0q1-9 6-10m-6 8q-2-6-6-7m6 3-1-7',
 cucumber:'M19 3C10 2 3 10 3 18c0 4 6 5 7 0q1-6 9-8c4-1 3-7 0-7ZM7 15l.3-.6m3-4 .4-.5m4-3 .5-.2',
 potato:'M6 21C0 18 2 7 9 6c4 0 4-4 9-3s5 12-3 16q-5 4-9 2ZM7 15v.1m3-5v.1m6-2v.1m-2 7v.1',
 zucchini:'M17 7C15 5 11 7 9 10L4 14c-5 5 1 11 6 6l4-5c3-2 5-6 3-8Zm-1-1 1-4 5 5-4 1M7 17l6-6',
 tomato:'M12 7C0 1-2 23 12 21 26 23 24 1 12 7ZM7 4l5 3 5-3m-8 6 3-3 3 3M12 7l1-5M6 13l1-2',
 melon:'M3 16C-1 7 15-2 21 8s-13 18-18 8ZM4 18C7 8 15 5 19 6M5 19q13-2 15-12M3 16l-1-3',
 watermelon:'M2 9h20C21 24 3 24 2 9ZM3 11c3 8 15 8 18 0M8 12v.1m4 1v.1m4-1v.1'
}
const glyph=o=>o.farm?'<svg class="smPlant" viewBox="0 0 24 24" aria-hidden="true"><path d="'+
 farmIcons[o.item]+'"/></svg>':itemIcon(o.weapon||o.item)
function stockNote(data,o){
 if(o.group==='tools')return data.farmTest?'Se guarda en tu almacén de pruebas.':'Se conserva en tu cuenta y puedes usarla en todas tus parcelas.'
 const n=data.farmStock?.[o.group]?.[o.item]??0
 if(data.farmTest)return n===1?'1 unidad disponible':n+' unidades disponibles'
 return (o.sell?'Para vender':'Para sembrar')+' · '+n+' uds. en el almacén'
}
function door(p){
 if(p.deck!=null||p.vehicle)return
 const shop=nearStore(p.x,p.z)?'super':nearEstanco(p.x,p.z)?'estanco':null
 if(!shop)return
 const {x,z}=shop==='super'?storeLocal(p):estancoLocal(p)
 if(Math.abs(x)<1.9&&z>=0&&z<2.8)return shop
}

export function createStoreView({solo=false,duel=false,account,enter,resume,message,exchange,release,label}){
 const canFarm=!solo&&!duel
 const tabs={buy:'Comprar',upgrade:'Mejoras',sell:'Vender',...(canFarm&&{farm:'Huerta'})}
 const touch=touchDevice()
 const greetings={super:storeDialogue(account),estanco:storeDialogue(account,Math.random,'estanco')}
 let shop='super'
 const phrase=kind=>greetings[shop](kind)
 const speech=document.createElement('p')
 speech.className='smSpeech'
 speech.hidden=true
 speech.setAttribute('role','status')
 const speechMarkup='<b>Tendero</b> <span></span>'
 speech.innerHTML=speechMarkup
 const hint=document.createElement('div')
 hint.id='storeHint'
 hint.hidden=true
 hint.innerHTML='<span>'+itemIcon('shield')+'<b></b></span><button></button>'
 const locked=document.createElement('div')
 locked.id='barClosedHint'
 locked.hidden=true
 locked.setAttribute('role','status')
 locked.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 4v4"/>
 </svg><div><b>Bar Nuevo · Cerrado</b><span></span></div>`
 const requirement=locked.querySelector('span')
 document.getElementById('hud').append(hint,speech,locked)
 const safe=hint.querySelector('b'),talk=hint.querySelector('button')
 const dialog=document.createElement('dialog')
 dialog.id='market'
 dialog.setAttribute('aria-labelledby','marketTitle')
 dialog.innerHTML=`
 <header><div class="smBrand"><b>M</b></div><div><h2 id="marketTitle">Súper M</h2><small>Calle Huertas · Robledo</small></div>
  <div class="smPurse">${coinIcon}<b></b></div><button class="smExit" aria-label="Salir de la tienda">${itemIcon('cross')}</button></header>
 <p class="smSpeech" role="status">${speechMarkup}</p>
 <nav aria-label="Mostrador">${Object.entries(tabs).map(([k,t])=>'<button data-tab="'+k+'">'+t+'</button>').join('')}
 <span class="smWeight"></span></nav>
 <div class="smBody"><div class="smCatalog">
  ${canFarm?`<div class="smFarmTabs" hidden>${Object.entries(farmGroups).map(([k,t])=>'<button data-farm="'+k+'">'+t+'</button>').join('')}</div>`:''}
  <div class="smList"></div></div><aside>
  <div class="smCard"></div>
  ${canFarm?`<div class="smBatch" hidden aria-label="Cantidad">${farmSizes.map(n=>'<button data-batch="'+n+'">× '+n+'</button>').join('')}</div>`:''}
  <p class="smMsg" role="status"></p><button class="smPay"></button>
 </aside></div>`
 document.body.append(dialog)
 const el=q=>dialog.querySelector(q),pay=el('.smPay'),list=el('.smList'),msg=el('.smMsg')
 const rows=new Map()
 let data,tab,selected,atTill=false,busy=false,pending=false,serial=0
 let farmGroup='tools',batch=1
 let visiting=false,greeting='',speechTimer
 function say(text){
  clearTimeout(speechTimer)
  speech.hidden=!text
  if(!text)return
  speech.querySelector('span').textContent=text
  speechTimer=setTimeout(()=>speech.hidden=true,5500)
 }
 const selling=()=>tab==='sell'||tab==='farm'&&farmGroup==='produce'
 const has=o=>o.group==='tools'?data.farmStock?.tools?.[o.item]:o.upgrade&&data.storeUpgrades?.includes(o.id)
 function reason(o){
  if(data.guest)return 'Inicia sesión con tu cuenta para comerciar.'
  if(o.farm)return farmTradeError(data.farmStock,data.farmTest?Infinity:data.coins,o,batch)
  return tradeError(data,o,selling())
 }
 function describe(){
  if(!data||!selected)return
  const o=selected,sell=selling(),price=cost(o,sell)*batch,owned=has(o)
  const trial=o.farm&&data.farmTest
  const issue=reason(o)
  const sub=o.farm?stockNote(data,o):owned?(data.disabledUpgrades?.includes(o.id)?'Sin equipar':'En uso')+' · Avatar y armas → Armas → Accesorios':
   o.upgrade?'Se equipa al comprar. Puedes quitarlo y volver a equiparlo gratis.':
   'En la mochila · '+(data.bag?.[o.item]||0)+' uds. · '+kilos.format(ITEMS[o.item].weight*quantity(o,sell))+' kg por lote'
  const note=o.farm?farmGroups[o.group]:o.upgrade?'Permanente':sell?'Venta por lote':o.shop==='estanco'?'Solo en el estanco':o.shop?'Solo en '+stores[o.shop].name:'Consumible'
  const cut=o.group==='seeds'?crops[o.item]:null
  const yieldInfo=cut?' · '+cut.yield+' uds. por cosecha a '+money(cut.sell)+' cada una.':''
  const info=trial&&sell?'Valor real · '+batch+' × '+o.price+' = '+money(price):o.info+yieldInfo
  el('.smCard').innerHTML=`<div class="smPreview">${glyph(o)}</div><small>${note}</small>
   <h3>${name(o,sell)}${trial?'<span class="smTrial">Pruebas</span>':''}</h3><p>${info}</p><p class="smSub">${sub}</p>`
  if(canFarm)el('.smBatch').hidden=!o.farm||o.group==='tools'
  for(const b of dialog.querySelectorAll('[data-batch]'))b.setAttribute('aria-pressed',String(+b.dataset.batch===batch))
  msg.textContent=issue||''
  pay.disabled=pending||!!issue
  pay.textContent=owned?'En propiedad':trial?
   (sell?'Simular venta × '+batch+' · 0 monedas':'Obtener × '+batch+' gratis'):
   (sell?'Vender':'Comprar')+(batch>1?' '+batch:'')+' por '+money(price)
  for(const [item,row] of rows){
   row.setAttribute('aria-pressed',String(item===o))
   row.classList.toggle('smOwned',!!has(item))
   row.querySelector('strong').innerHTML=has(item)?'En propiedad':trial&&!sell?'Gratis':cost(item,sell)+coinIcon
   if(item.farm&&item.group!=='tools')row.querySelector('small').textContent=stockNote(data,item)
   else if(sell)row.querySelector('small').textContent='Disponibles · '+(data.bag?.[item.item]||0)
  }
  el('.smPurse b').textContent=data.guest?'Invitado':money(data.coins)
  el('.smWeight').textContent=trial?'Almacén de pruebas':o.farm?'Almacén':solo?'Individual':kilos.format(data.weight)+' / '+CAPACITY+' kg'
 }
 function choose(o){
  if(pending)return
  selected=o
  describe()
 }
 function category(next,groupName='tools'){
  if(pending||!data||!Object.hasOwn(tabs,next))return
  tab=next
  batch=1
  farmGroup=groupName
  const farm=tab==='farm'
  if(canFarm)el('.smFarmTabs').hidden=!farm
  for(const b of dialog.querySelectorAll('[data-farm]'))b.setAttribute('aria-pressed',String(b.dataset.farm===farmGroup))
  for(const b of dialog.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
  const sell=selling()
  const items=farm?farmOffers.filter(o=>o.group===farmGroup):
   offersFor(shop).filter(o=>sell?o.sellCount:tab==='upgrade'?o.upgrade:!o.upgrade)
  list.replaceChildren()
  rows.clear()
  const info=document.createElement('p')
  info.textContent=farm&&data.farmTest?(sell?'Precios reales por unidad. La venta retira los frutos de prueba sin abonar monedas.':
   'Herramientas y semillas gratis en el almacén de pruebas. Tu almacén habitual se conserva.'):
   farm?(sell?'Precio por unidad. Solo puedes vender lo que hayas recogido en la Vega.':
   farmGroup==='seeds'?'Precio por semilla. Cada una ocupa una casilla de tierra labrada.':
   'Compra una vez. Los aperos y la cosecha se guardan en tu cuenta, fuera de la mochila.'):
   solo?'En Individual puedes comprar mejoras permanentes para tus armas.':
   sell?'El tendero paga una moneda por dos lotes. Solo cuenta la reserva de la mochila.':
   tab==='buy'?'Los consumibles van a la mochila. Los pierdes si mueres o sales de la partida.':
   'Pagas una vez por arma. Elige qué llevar en Avatar y armas → Armas → Accesorios.'
  list.append(info)
  let group
  for(const o of items){
   if(!farm&&group!==o.group){
    group=o.group
    const h=document.createElement('h3')
    h.textContent=sections[group]
    list.append(h)
   }
   const b=document.createElement('button')
   b.dataset.offer=o.id
   b.innerHTML=`<span>${glyph(o)}</span><div><b>${name(o,sell)}</b><small>${o.info}</small></div><strong></strong>`
   b.onclick=e=>{
    choose(o)
    if(!e.detail&&!pay.disabled)pay.focus()
   }
   list.append(b)
   rows.set(o,b)
  }
  choose(items.find(o=>!reason(o))??items[0])
  list.scrollTop=0
 }
 function finish(notice,restore=true){
  if(!dialog.open)return
  serial++
  dialog.close()
  release?.()
  if(data&&restore&&!notice)say(phrase('bye'))
  if(restore)resume()
  if(notice)message(notice)
 }
 async function request(order){
  const current=++serial
  pending=true
  pay.disabled=true
  msg.textContent=order?'Confirmando operación…':'Consultando tu saldo…'
  try{
   const result=await exchange(order,shop)
   if(current!==serial)return
   if(result.closed||result.coins==null)return finish(result.error||'El tendero no está disponible.')
   if(result.shop&&result.shop!==shop)return finish('Vuelve a acercarte al mostrador.')
   data=result
   pending=false
   if(!order){
    el('.smSpeech span').textContent=(greeting||phrase('hello'))+' '+phrase('offer')
    greeting=''
    category(solo?'upgrade':'buy')
    if(!touch||label('pickup'))rows.get(selected)?.focus()
   }
   else{
    describe()
    if(selected.farm&&result.farmTest){
     msg.textContent=result.error||(order.sell?'Venta simulada × '+batch+' · Sin abono':'Añadido × '+batch+' · Gratis')
    }else msg.textContent=result.error||(order.sell?'Vendido · +':'Comprado · −')+money(cost(selected,order.sell)*batch)
    if(pay.disabled)rows.get(selected)?.focus({preventScroll:true})
   }
  }catch{
   if(current===serial)finish('No se pudo confirmar. Comprueba tu saldo y tu inventario.')
  }
 }
 function act(){
  if(!atTill||dialog.open)return false
  if(busy){message('Tendero ocupado');return true}
  enter()
  say('')
  const {name,address,seller,initial}=stores[shop]
  dialog.dataset.shop=shop
  el('.smBrand b').textContent=initial
  el('#marketTitle').textContent=name
  el('header small').textContent=address+' · Robledo'
  el('.smSpeech b').textContent=seller
  el('.smSpeech span').textContent=''
  list.replaceChildren()
  if(canFarm)el('.smFarmTabs').hidden=el('.smBatch').hidden=true
  el('.smCard').replaceChildren()
  el('.smPurse b').textContent='…'
  el('.smWeight').textContent=''
  data=selected=null
  pay.textContent='Espera…'
  dialog.showModal()
  request()
  return true
 }
 for(const b of dialog.querySelectorAll('[data-tab]')){
  b.disabled=solo&&b.dataset.tab!=='upgrade'
  b.onclick=()=>category(b.dataset.tab)
 }
 for(const b of dialog.querySelectorAll('[data-farm]'))b.onclick=()=>category('farm',b.dataset.farm)
 for(const b of dialog.querySelectorAll('[data-batch]'))b.onclick=()=>{
  if(pending)return
  batch=+b.dataset.batch
  describe()
 }
 pay.onclick=()=>{
  if(pending||!data||reason(selected))return
  request({id:selected.id,sell:selling(),version:data.storeVersion,
   ...(selected.farm&&{count:batch}),...(selected.upgrade&&{quote:selected.price})})
 }
 el('.smExit').onclick=()=>finish()
 dialog.oncancel=e=>{e.preventDefault();finish()}
 dialog.onkeydown=e=>{
  if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault()
 }
 talk.onclick=act
 function paint(p,enabled,occupied=false,mission){
  const lockedBar=enabled&&barLockedNotice(p)
  const notice=lockedBar&&duel?'Cerrado en Duelo por equipos':lockedBar
  if(locked.hidden===!!notice)locked.hidden=!notice
  if(notice&&requirement.textContent!==notice)requirement.textContent=notice
  const location=!duel&&shopAt(p),inside=!!location,bar=insideBar(p),hall=!duel&&insideHall(p)
  const vega=canFarm&&inVega(p.x,p.z)
  const protectedArea=inside||bar||hall||vega
  const requestWine=inside&&mission?.kind==='wine'&&mission.phase==='shops'&&!mission[location]
  document.body.classList.toggle('inStore',protectedArea)
  document.body.classList.toggle('inVega',vega)
  busy=occupied
  // Saluda a cada visitante aunque haya cola. Solo ofrece productos a
  // quien obtiene turno, y no se despide dos veces al salir.
  if(inside&&enabled&&(!visiting||location!==shop)){
   shop=location
   speech.querySelector('b').textContent=stores[shop].seller
   visiting=true
   greeting=requestWine?'':phrase('hello')
   say(greeting)
  }else if(!inside&&visiting){
   visiting=false
   if(greeting&&speech.hidden&&enabled&&door(p))say(phrase('bye'))
   greeting=''
  }
  atTill=enabled&&inside&&!requestWine&&counterAt(p)===shop
  const closed=duel&&door(p)
  hint.hidden=!enabled||!protectedArea&&!closed
  if(hint.hidden)return protectedArea
  const title=vega?'La Vega · Zona segura':hall?'Ayuntamiento · Zona segura':bar?'Bar Nuevo · Zona segura':closed?stores[closed].name+' · Cerrado en duelo':busy?'Zona segura · Tendero ocupado':stores[shop].name+' · Zona segura'
  if(safe.textContent!==title)safe.textContent=title
  talk.hidden=!atTill||busy
  if(!talk.hidden){
   const key=label('pickup')||(touch?'':'E')
   const text=(key?key+' · ':'')+'Hablar con el '+stores[shop].seller.toLowerCase()
   if(talk.textContent!==text)talk.textContent=text
  }
  return protectedArea
 }
 return {paint,act,finish,get speaking(){return dialog.open||!speech.hidden}}
}
