import {STORES as stores,offersFor,tradeError} from './shared/store.js'
import {ITEMS,CAPACITY} from './shared/catalog.js'
import {touchDevice} from './touchDevice.js'
import {nearStore,storeLocal} from './shared/superM.js'
import {nearEstanco,estancoLocal} from './shared/estanco.js'
import {shopAt,counterAt} from './shared/shops.js'
import {barLockedNotice,insideBar} from './shared/barNuevo.js'
import {itemIcon} from './online/bag.js'
import {coinIcon} from './online/coinIcon.js'
import {storeDialogue} from './storeDialogue.js'

const tabs={buy:'Comprar',upgrade:'Mejoras',sell:'Vender'}
const sections={ammo:'Munición',care:'Curas y blindaje',special:'Especiales',upgrade:'Accesorios permanentes'}
const money=n=>n+(n===1?' moneda':' monedas')
const quantity=(o,sell)=>sell?o.sellCount:o.count
const cost=(o,sell)=>sell?o.sellPrice:o.price
const kilos=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2})
const name=(o,sell)=>o.name+(quantity(o,sell)>1?' × '+quantity(o,sell):'')
const glyph=o=>itemIcon(o.weapon||o.item)
function door(p){
 if(p.deck!=null||p.vehicle)return
 const shop=nearStore(p.x,p.z)?'super':nearEstanco(p.x,p.z)?'estanco':null
 if(!shop)return
 const {x,z}=shop==='super'?storeLocal(p):estancoLocal(p)
 if(Math.abs(x)<1.9&&z>=0&&z<2.8)return shop
}

export function createStoreView({solo=false,duel=false,account,enter,resume,message,exchange,release,label}){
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
 <div class="smBody"><div class="smList"></div><aside>
  <div class="smCard"></div><p class="smMsg" role="status"></p><button class="smPay"></button>
 </aside></div>`
 document.body.append(dialog)
 const el=q=>dialog.querySelector(q),pay=el('.smPay'),list=el('.smList'),msg=el('.smMsg')
 const rows=new Map()
 let data,tab,selected,atTill=false,busy=false,pending=false,serial=0
 let visiting=false,greeting='',speechTimer
 function say(text){
  clearTimeout(speechTimer)
  speech.hidden=!text
  if(!text)return
  speech.querySelector('span').textContent=text
  speechTimer=setTimeout(()=>speech.hidden=true,5500)
 }
 const selling=()=>tab==='sell'
 const has=o=>o.upgrade&&data.storeUpgrades?.includes(o.id)
 function reason(o){
  if(data.guest)return 'Inicia sesión con tu cuenta para comprar mejoras.'
  return tradeError(data,o,selling())
 }
 function describe(){
  if(!data||!selected)return
  const o=selected,sell=selling(),price=cost(o,sell),owned=has(o)
  const issue=reason(o)
  const sub=owned?(data.disabledUpgrades?.includes(o.id)?'Sin equipar':'En uso')+' · Avatar y armas → Armas → Accesorios':
   o.upgrade?'Se equipa al comprar. Puedes quitarlo y volver a equiparlo gratis.':
   'En la mochila · '+(data.bag?.[o.item]||0)+' uds. · '+kilos.format(ITEMS[o.item].weight*quantity(o,sell))+' kg por lote'
  const note=o.upgrade?'Permanente':sell?'Venta por lote':o.shop==='estanco'?'Solo en el estanco':o.shop?'Solo en '+stores[o.shop].name:'Consumible'
  el('.smCard').innerHTML=`<div class="smPreview">${glyph(o)}</div><small>${note}</small>
   <h3>${name(o,sell)}</h3><p>${o.info}</p><p class="smSub">${sub}</p>`
  msg.textContent=issue||''
  pay.disabled=pending||!!issue
  pay.textContent=owned?'En propiedad':(sell?'Vender por ':'Comprar por ')+money(price)
  for(const [item,row] of rows){
   row.setAttribute('aria-pressed',String(item===o))
   row.classList.toggle('smOwned',!!has(item))
   row.querySelector('strong').innerHTML=has(item)?'En propiedad':cost(item,sell)+coinIcon
   if(sell)row.querySelector('small').textContent='Disponibles · '+(data.bag?.[item.item]||0)
  }
  el('.smPurse b').textContent=data.guest?'Invitado':money(data.coins)
  el('.smWeight').textContent=solo?'Individual':kilos.format(data.weight)+' / '+CAPACITY+' kg'
 }
 function choose(o){
  if(pending)return
  selected=o
  describe()
 }
 function category(next){
  if(pending||!data)return
  tab=next
  for(const b of dialog.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
  const sell=selling()
  const items=offersFor(shop).filter(o=>sell?o.sellCount:tab==='upgrade'?o.upgrade:!o.upgrade)
  list.replaceChildren()
  rows.clear()
  const info=document.createElement('p')
  info.textContent=solo?'En Individual tienes munición ilimitada. Solo puedes comprar mejoras permanentes.':
   sell?'El tendero paga una moneda por dos lotes. Solo cuenta la reserva de la mochila.':
   tab==='buy'?'Los consumibles van a la mochila. Los pierdes si mueres o sales de la partida.':
   'Pagas una vez por arma. Elige qué llevar en Avatar y armas → Armas → Accesorios.'
  list.append(info)
  let group
  for(const o of items){
   if(group!==o.group){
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
    msg.textContent=result.error||(order.sell?'Vendido · +':'Comprado · −')+money(cost(selected,order.sell))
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
 pay.onclick=()=>{
  if(pending||!data||reason(selected))return
  request({id:selected.id,sell:selling(),version:data.storeVersion,...(selected.upgrade&&{quote:selected.price})})
 }
 el('.smExit').onclick=()=>finish()
 dialog.oncancel=e=>{e.preventDefault();finish()}
 dialog.onkeydown=e=>{
  if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault()
 }
 talk.onclick=act
 function paint(p,enabled,occupied=false,mission){
  const lockedBar=enabled&&barLockedNotice(p)
  const notice=lockedBar&&(solo||duel)?'Disponible solo en Todos contra todos':lockedBar
  if(locked.hidden===!!notice)locked.hidden=!notice
  if(notice&&requirement.textContent!==notice)requirement.textContent=notice
  const location=!duel&&shopAt(p),inside=!!location,bar=insideBar(p)
  const requestWine=inside&&mission?.kind==='wine'&&mission.phase==='shops'&&!mission[location]
  document.body.classList.toggle('inStore',inside||bar)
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
  hint.hidden=!enabled||!inside&&!closed&&!bar
  if(hint.hidden)return inside||bar
  const title=bar?'Bar Nuevo · Zona segura':closed?stores[closed].name+' · Cerrado en duelo':busy?'Zona segura · Tendero ocupado':stores[shop].name+' · Zona segura'
  if(safe.textContent!==title)safe.textContent=title
  talk.hidden=!atTill||busy
  if(!talk.hidden){
   const key=label('pickup')||(touch?'':'E')
   const text=(key?key+' · ':'')+'Hablar con el '+stores[shop].seller.toLowerCase()
   if(talk.textContent!==text)talk.textContent=text
  }
  return inside||bar
 }
 return {paint,act,finish,get speaking(){return dialog.open||!speech.hidden}}
}
