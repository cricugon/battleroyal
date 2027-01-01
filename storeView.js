import {STORES as stores,offersFor,tradeError,isUpgrade,ownsUpgrade} from './shared/store.js'
import {MAX_TRAPS,MAX_CAGES,crayfishOffer,tackleOffers,tackleError} from './shared/tackle.js'
import {cageIcon} from './birdIcon.js'
import {homeAt} from './shared/homes.js'
import {axeOffer,chainsawOffer,pickaxeOffer,farmOffers,farmSizes,feedOffer,feedSizes,eggOffer,farmTradeError} from './shared/farmStock.js'
import {crops} from './shared/farming.js'
import {huntSaleNote} from './shared/hunting.js'
import {baitOffers} from './shared/huntBait.js'
import {ITEMS,bagCapacity,baitRequirement} from './shared/catalog.js'
import {touchDevice} from './touchDevice.js'
import {nearStore,storeLocal} from './shared/superM.js'
import {nearEstanco,estancoLocal} from './shared/estanco.js'
import {shopAt,counterAt} from './shared/shops.js'
import {inVega,plotAt} from './shared/vega.js'
import {inPigBarn} from './shared/pigBarn.js'
import {insideHall} from './shared/townHall.js'
import {barLockedNotice,insideBar} from './shared/barNuevo.js'
import {cotoNote,itemIcon} from './online/bag.js'
import {coinIcon} from './online/coinIcon.js'
import {storeDialogue} from './storeDialogue.js'

const farmGroups={tools:'Herramientas',seeds:'Semillas',produce:'Vender cosecha',hens:'Gallinas'}
const cuttingOffers=[axeOffer,chainsawOffer]
const sections={ammo:'Munición',care:'Curas y blindaje',special:'Especiales',pack:'Equipamiento',upgrade:'Accesorios de armas',hunt:'Caza de la Vega',lures:'Cebos de caza',fish:'Pesca',birds:'Aves',tools:'Herramientas',hens:'Gallinas'}
const money=n=>n+(n===1?' moneda':' monedas')
const quantity=(o,sell)=>o.farm?1:sell?o.sellCount:o.count
const cost=(o,sell)=>o.farm?o.price:sell?o.sellPrice:o.price
const kilos=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2})
const name=(o,sell)=>o.name+(quantity(o,sell)>1?' × '+quantity(o,sell):'')
const farmIcons={
 feed:'M9 6 7 2l5 1 5-1-2 4H9Zm0 1C4 10 2 17 5 21h14c3-4 1-11-4-14M12 19v-7m0 4-3-2m3 0 3-2m-3 6 3-2m-3-3-2-2',
 eggs:'M5 15C5 9 9 2 12 2s7 7 7 13a7 7 0 0 1-14 0ZM8 14l1-4',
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
const glueIcon=`<svg viewBox="0 0 64 64" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
 <path d="M5 54 46 12l8 6L12 61Z" fill="#aa6234" stroke="#542f17" stroke-width="2"/>
 <path d="m9 54 31-31M25 42l8-8" stroke="#dda15d" stroke-width="2.5"/>
 <path d="M25 29 44 10q5-4 12 3 6 6 0 11l-4 4v7c0 6-7 6-7 0v-1l-6 6v8c0 6-7 6-7 0V37q-12 0-7-8Z"
  fill="#e4981b" stroke="#944b0e" stroke-width="2"/>
 <path d="M30 30 47 13M49 32v3M35 44v3" stroke="#ffe8a0" stroke-width="2.5"/>
 <g fill="#ffe26d" stroke="#b06419"><ellipse cx="39" cy="9" rx="3" ry="5"/>
 <ellipse cx="51" cy="8" rx="5" ry="3"/><ellipse cx="54" cy="19" rx="3" ry="4"/><circle cx="41" cy="25" r="3"/></g>
</svg>`
const glyph=o=>cuttingOffers.includes(o)||o===pickaxeOffer?itemIcon(o.item):o.id==='birdCage'?cageIcon:o.id==='birdBait'?glueIcon:o.hunt?itemIcon('knife'):o.farm?'<svg class="smPlant" viewBox="0 0 24 24" aria-hidden="true"><path d="'+
 farmIcons[o.item]+'"/></svg>':itemIcon(o.weapon||o.item)
function tackleNote(data,o){
 if(o.id==='birdCage')return 'Jaulas · '+(data.birdGear?.cages??0)+' / '+MAX_CAGES+' · Ocupadas · '+(data.birdGear?.birds.length??0)
 if(o.id==='birdBait')return 'Porciones de liga · '+(data.birdGear?.bait??0)
 if(o.id==='trap')return 'Cangrejeras · '+(data.traps??0)+' / '+MAX_TRAPS
 if(o.id==='liver')return 'Porciones de hígado · '+(data.liver??0)
 const n=data.bait??0
 return n===0?'Sin cebos':n===1?'Te queda 1 cebo':'Te quedan '+n+' cebos'
}
function stockNote(data,o){
 if(o===pickaxeOffer)return 'Permanente · Se equipa al picar. El remolque guarda la piedra en tu inventario sin ocupar peso.'
 if(o.group==='hens'){
  const feed=data.henStock?.feed??0
  return o.sell?'Lote completo · '+money(o.price):'Pienso guardado · '+feed+(feed===1?' ración':' raciones')
 }
 if(cuttingOffers.includes(o))return 'Permanente · No necesitas huerta. '+(cuttingOffers.some(other=>other!==o&&data.farmStock?.tools?.[other.item])?
  'Equípala en el inventario.':'Se equipa automáticamente.')
 if(o.group==='tools')return 'Se conserva en tu cuenta y puedes usarla en todas tus parcelas.'
 const n=data.farmStock?.[o.group]?.[o.item]??0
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
  ${canFarm?`<div class="smBatch" hidden aria-label="Cantidad">${feedSizes.map(n=>'<button data-batch="'+n+'">× '+n+'</button>').join('')}</div>`:''}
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
 const selling=(o=selected)=>o?.farm?o.sell:tab==='sell'
 const has=o=>o===pickaxeOffer?data.pickaxe:o.id==='birdCage'?data.birdGear?.cages>=MAX_CAGES:o.id==='trap'?data.traps>=MAX_TRAPS:
  o.id==='fishingRod'?data.fishingRod:o.group==='tools'?data.farmStock?.tools?.[o.item]:ownsUpgrade(data,o)
 function reason(o){
  if(o.tackle)return tackleError(data,o)
  if(data.guest)return 'Inicia sesión con tu cuenta para comerciar.'
  if(o===pickaxeOffer&&data.pickaxe)return 'Ya tienes el pico de cantera.'
  if(o.hunt||o.fish)return null
  if(o.group==='hens')return !o.sell&&data.coins<batch*o.price?'No tienes suficientes monedas.':null
  if(o.group==='lures'){
   const locked=baitRequirement(data,o.id)
   if(locked)return locked
  }
  if(cuttingOffers.includes(o)&&!data.woodDone)return 'Completa «Más madera» con Axel para comprar '+(o===axeOffer?'el hacha.':'la motosierra.')
  if(o.farm)return farmTradeError(data.farmStock,data.coins,o,batch)
  return tradeError(data,o,selling(o))
 }
 function describe(){
  if(!data||!selected)return
  const o=selected,sell=selling(),price=cost(o,sell)*batch,owned=has(o)
  const rent=o.group==='produce'?data.rentFees?.[o.item]?.[batch]??0:0
  const issue=reason(o)
  const sub=o.id==='bigBag'?(owned?'Equipada':'Se equipa al comprar')+' · La conservas aunque mueras o cambies de modo.':
   o.tackle?tackleNote(data,o)+(ITEMS[o.id]?.type==='bait'?' · '+kilos.format(ITEMS[o.id].weight*o.count)+' kg por lote':''):
   o.fish||o.part==='small'?'Venta por pieza, sin límite por hora.':o.hunt?'Lote de caza · Venta por separado':
   o.farm?stockNote(data,o):owned?(data.disabledUpgrades?.includes(o.id)?'Sin equipar':'En uso')+' · Avatar y armas → Armas → Accesorios':
   o.upgrade?'Se equipa al comprar. Puedes quitarlo y volver a equiparlo gratis.':
   'En la mochila · '+(data.bag?.[o.item]||0)+' uds. · '+kilos.format(ITEMS[o.item].weight*quantity(o,sell))+' kg por lote'
  const note=o.tackle&&data.soloPractice?'Práctica · Individual':o.fish?'Pesca':o.farm?farmGroups[o.group]:
   isUpgrade(o)||o.id==='fishingRod'||o.id==='trap'||o.id==='birdCage'?'Permanente':sell?'Venta por lote':o.shop==='estanco'?'Solo en el estanco':o.shop?'Solo en '+stores[o.shop].name:'Consumible'
  const cut=o.group==='seeds'?crops[o.item]:null
  const yieldInfo=cut?' · '+cut.yield+' uds. por cosecha a '+money(cut.sell)+' cada una.':''
  el('.smCard').innerHTML=`<div class="smPreview">${glyph(o)}</div><small>${note}</small>
   <h3>${name(o,sell)}</h3><p>${o.info}${yieldInfo}</p><p class="smSub">${sub}</p>`
  if(o.hunt&&o.fee)el('.smSub').textContent=cotoNote(o)
  if(rent)el('.smSub').textContent=sub+' · Rento −'+money(rent)
  if(canFarm)el('.smBatch').hidden=!o.farm||o.group==='tools'||o.id==='henEggs'
  for(const b of dialog.querySelectorAll('[data-batch]')){
   b.hidden=o!==feedOffer&&!farmSizes.includes(+b.dataset.batch)
   b.setAttribute('aria-pressed',String(+b.dataset.batch===batch))
  }
  msg.textContent=issue||''
  pay.disabled=pending||!!issue
  pay.textContent=owned?'En propiedad':o.tackle&&data.soloPractice?'Recoger gratis':
   (sell?'Vender':'Comprar')+(batch>1?' '+batch:'')+' por '+money(price-rent)
  for(const [item,row] of rows){
   row.setAttribute('aria-pressed',String(item===o))
   row.classList.toggle('smOwned',!!has(item))
   row.querySelector('strong').innerHTML=has(item)?'En propiedad':item.tackle&&data.soloPractice?'Gratis':cost(item,sell)+coinIcon
   if(item.tackle&&item.id!=='fishingRod')row.querySelector('small').textContent=tackleNote(data,item)
   if(item.farm&&item.group!=='tools')row.querySelector('small').textContent=stockNote(data,item)
   else if(sell&&!item.hunt&&!item.fish)row.querySelector('small').textContent='Disponibles · '+(data.bag?.[item.item]||0)
  }
  el('.smPurse b').textContent=data.guest?'Invitado':money(data.coins)
  el('.smWeight').textContent=cuttingOffers.includes(o)||o===pickaxeOffer?'Sin peso':o.farm?'Almacén':o.group==='birds'?'Sin peso':kilos.format(data.weight)+' / '+bagCapacity(data)+' kg'
 }
 function choose(o){
  if(pending)return
  if(selected===feedOffer&&o!==selected)batch=1
  selected=o
  describe()
 }
 function category(next,groupName='tools'){
  if(pending||!data||!Object.hasOwn(tabs,next))return
  tab=next
  batch=1
  farmGroup=groupName
  const farm=tab==='farm'
  if(canFarm){
   el('.smFarmTabs').hidden=!farm
   el('[data-farm=hens]').hidden=!data.hensDone
  }
  for(const b of dialog.querySelectorAll('[data-farm]'))b.setAttribute('aria-pressed',String(b.dataset.farm===farmGroup))
  for(const b of dialog.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
  const sell=tab==='sell'||farm&&farmGroup==='produce'
  const items=solo&&tab==='buy'?[]:farm?farmOffers.filter(o=>o.group===farmGroup):
   offersFor(shop).filter(o=>sell?o.sellCount:tab==='upgrade'?isUpgrade(o):!isUpgrade(o))
  if(tab==='buy')items.unshift(...tackleOffers.filter(o=>o.group==='birds'?data.birdsDone:o.river?data.crayfishDone:data.fishingDone))
  if(tab==='buy'&&!solo)items.unshift(...baitOffers)
  if(tab==='buy'&&canFarm&&data.woodDone)items.unshift(...cuttingOffers.filter(o=>!has(o)))
  if(tab==='buy'&&canFarm&&!data.pickaxe)items.unshift(pickaxeOffer)
  if(tab==='sell'&&data.game)items.unshift(...data.game)
  if(tab==='sell'&&data.fish)items.unshift(...data.fish)
  const riverLot=tab==='sell'&&crayfishOffer(data)
  if(riverLot)items.unshift(riverLot)
  const poultry=farm&&farmGroup==='hens',eggs=canFarm&&eggOffer(data)
  if(canFarm&&data.hensDone&&(tab==='buy'||poultry))items.unshift(feedOffer)
  if(eggs&&(tab==='sell'||poultry))items.unshift(eggs)
  list.replaceChildren()
  rows.clear()
  const info=document.createElement('p')
  info.textContent=poultry?'Compra pienso por raciones. Recoge los huevos en el gallinero y trae aquí el lote para venderlo.':
   farm?(sell?'Precio por unidad. Se venden primero los frutos a rento. El botón muestra lo que cobras tras descontar la comisión.':
   farmGroup==='seeds'?'Precio por semilla. Cada una ocupa una casilla de tierra labrada.':
   'Compra cada herramienta una sola vez. Las conservas aunque mueras o salgas de la partida.'):
   solo&&tab==='buy'&&data.birdsDone?'Material de pesca y aves gratis en Individual. Axel recoge las aves sin pagar monedas.':
   solo&&tab==='buy'?'Material de pesca para practicar gratis en Individual.':
   solo?'Con tu cuenta puedes ampliar la mochila y mejorar tus armas también en Individual.':
   sell&&data.game?.length?'Caza menor entera sin límite. Para el despiece, '+huntSaleNote.toLowerCase()+'. Los lotes de un animal cuentan juntos.':
   riverLot?'Compramos peces por pieza y cangrejos en un solo lote, sin límite por hora.':
   sell&&data.fish?.length?'Elige un pez para venderlo entero. Su precio depende de la especie y el peso.':
   sell?'Compramos peces, '+(data.hensDone?'huevos, ':'')+'caza menor entera, despiece de caza mayor y lotes de munición.':
   tab==='buy'&&data.hensDone?'El pienso y los huevos se guardan en tu cuenta. También los encuentras en Huerta → Gallinas. Solo Axel compra los pájaros.':
   tab==='buy'&&data.birdsDone?'Conservas '+(data.woodDone?'el hacha, la motosierra, ':'')+'la caña, las cangrejeras, las jaulas, las aves y la liga aunque mueras o salgas. Solo Axel compra los pájaros.':
   tab==='buy'&&data.crayfishDone?'Conservas la caña y las cangrejeras. Si mueres o sales, pierdes los consumibles.':
   tab==='buy'&&data.fishingDone?'Conservas la caña. Si mueres o sales, pierdes los consumibles de la mochila.':
   tab==='buy'?'Los consumibles van a la mochila. Los pierdes si mueres o sales de la partida.':
   'Pagas una sola vez. La mochila se equipa sola. Cambia los accesorios en Avatar y armas → Armas → Accesorios.'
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
   if(o.hunt&&o.fee)b.querySelector('small').textContent=cotoNote(o)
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
    if(solo)el('[data-tab=buy]').disabled=!data.fishingDone
    category(solo&&!data.fishingDone?'upgrade':'buy')
    if(!touch||label('pickup'))rows.get(selected)?.focus()
   }
   else{
    const rent=result.rentFee??0,price=cost(selected,order.sell)*batch-rent,fee=selected.hunt&&selected.fee
    if(selected.id==='henEggs')category(tab,farmGroup)
    else if(selected.fish||selected.id==='crayfish'||selected.hunt&&!result.huntWaitMs)category('sell')
    else describe()
    msg.textContent=result.error||(selected.tackle&&result.soloPractice?'Material recogido.':
     (order.sell?'Vendido · +':'Comprado · −')+money(price)+(fee?' · Coto −'+fee:rent?' · Rento −'+rent:''))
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
   ...(selected.farm&&{count:selected.id==='henEggs'?selected.count:batch}),
   ...((isUpgrade(selected)||selected.id==='henEggs')&&{quote:selected.price})})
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
  const barn=inPigBarn(p.x,p.z)
  const house=homeAt(p)
  hint.classList.toggle('homeSafe',!!house)
  const protectedArea=inside||bar||hall||barn||!!house
  const plot=vega&&plotAt(p.x,p.z)?.id
  const owner=plot&&p.vegaOwned?.includes(plot),tenant=plot&&p.vegaRented?.includes(plot)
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
  hint.hidden=!enabled||!protectedArea&&!closed&&!owner&&!tenant
  if(hint.hidden)return protectedArea
  const title=house?'Casa '+house.plot.id+' · Zona segura':barn?'Granja de Josua · Zona segura':tenant?'Huerta a rento · Estás protegido':owner?'Tu huerta · Estás protegido':hall?'Ayuntamiento · Zona segura':bar?'Bar Nuevo · Zona segura':closed?stores[closed].name+' · Cerrado en duelo':busy?'Zona segura · Tendero ocupado':stores[shop].name+' · Zona segura'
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
