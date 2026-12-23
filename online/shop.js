import {TIERS,SKINS,getSkin} from '../shared/skins.js'
import {ITEMS} from '../shared/catalog.js'
import {crate} from './reward.js'
import {skinIcon} from './skinIcon.js'
import {coinIcon} from './coinIcon.js'

const money=n=>n.toLocaleString('es-ES')+(n===1?' moneda':' monedas')
const orderId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')

function card({name,price,color},tier){
 return `<button type="button" class="shopCard" data-tier="${tier}" style="--tier:${color}" aria-pressed="false">
  <span class="shopArt">${crate(tier)}</span>
  <span class="shopName">${name}</span>
  <span class="shopProgress"></span>
  <span class="shopPrice" aria-label="${money(price)}">${coinIcon}${price}</span>
 </button>`
}

export function openShop(user,request,profile,wardrobe){
 const dialog=document.createElement('dialog')
 dialog.id='shopDialog'
 dialog.setAttribute('aria-labelledby','shopTitle')
 dialog.innerHTML=`
  <header>
   <div><small>Robledo Royale &nbsp; / &nbsp; Arsenal</small><h2 id="shopTitle">Tienda de cajas</h2></div>
   <div class="shopWallet">${coinIcon}<b></b></div>
   <button type="button" class="shopClose" aria-label="Cerrar tienda"><svg aria-hidden="true"><use href="#closeicon"/></svg></button>
  </header>
  <section class="shopCatalog">
   <p>Cada caja da una skin aleatoria de su rareza. Las repetidas se acumulan.</p>
   <div class="shopCards" role="group" aria-label="Nivel de la caja">${TIERS.map(card).join('')}</div>
   <div class="shopCheckout">
    <div role="status"><h3></h3><span></span></div>
    <button type="button" id="shopBuy"></button>
   </div>
   <p class="shopError" role="alert" hidden></p>
   <footer>${coinIcon}<span><b>Todos contra todos</b>
    Gana 1 moneda diaria y 1 por baja (una por rival y hora, sin límite con Echato). Suma 1 extra el día 3 de racha y 3 el día 7. Busca monedas secretas. Las conservas todas al morir.</span>
    <span><b>Duelo por equipos · Mínimo 2 por equipo</b>
    Al morir dejas una moneda y las que llevabas. Recógelas a pie y conserva las que lleves al final.</span></footer>
  </section>
  <section class="shopResult" hidden></section>`
 const one=q=>dialog.querySelector(q)
 const catalog=one('.shopCatalog'),result=one('.shopResult')
 const close=one('.shopClose'),buy=one('#shopBuy'),error=one('.shopError')
 const cards=[...one('.shopCards').children]
 let tier=0,pending=false,order,timer
 document.body.append(dialog)

 function balance(){
  const coins=user.coins||0
  one('.shopWallet b').textContent=coins.toLocaleString('es-ES')
  one('.shopWallet').setAttribute('aria-label','Saldo de '+money(coins))
  const owned=new Set(user.ownedSkins)
  for(const [index,card] of cards.entries()){
   const pool=SKINS.filter(s=>s.tier===index),count=pool.filter(s=>owned.has(s.id)).length
   card.querySelector('.shopProgress').textContent=count+' / '+pool.length+' skins'
  }
 }
 function select(index){
  tier=index
  const {name,price,color}=TIERS[tier]
  const remaining=(user.coins||0)-price
  dialog.style.setProperty('--selected',color)
  for(const [i,card] of cards.entries())card.setAttribute('aria-pressed',String(i===tier))
  one('.shopCheckout h3').textContent='Caja '+name.toLowerCase()
  one('.shopCheckout span').textContent=remaining<0?
   (remaining===-1?'Te falta ':'Te faltan ')+money(-remaining):'Saldo tras la compra · '+money(remaining)
  buy.disabled=remaining<0
  buy.innerHTML='Comprar y abrir '+coinIcon+price
 }
 function showCatalog(){
  error.hidden=result.hidden=true
  catalog.hidden=false
  result.replaceChildren()
  select(tier)
  cards[tier].focus()
 }
 for(const [index,card] of cards.entries()){
  card.onclick=()=>{
   error.hidden=true
   select(index)
  }
 }
 function showPrize({skinId,duplicate,copies}){
  const skin=getSkin(skinId)
  const reveal=()=>{
   clearTimeout(timer)
   result.innerHTML=`<div class="shopReveal" role="status">
    <h3>Caja ${TIERS[tier].name.toLowerCase()}</h3>
    <div class="shopSkin">${skinIcon(skin.weapon,skin.id)}</div>
    <div class="shopItem">${ITEMS[skin.weapon].name} <strong>${skin.name}</strong></div>
    <p>${duplicate?'Skin repetida · '+copies+' copias en tu colección':'Nueva skin guardada en tu colección'}</p>
   </div>
   <div class="shopActions">
    <button type="button" id="shopAgain">Volver a la tienda</button>
    <button type="button" id="shopWardrobe">Ver en vestuario</button>
   </div>`
   one('#shopAgain').onclick=showCatalog
   one('#shopWardrobe').onclick=()=>{dialog.close();wardrobe(skinId)}
   one('#shopWardrobe').focus()
  }
  catalog.hidden=true
  result.hidden=false
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return reveal()
  result.innerHTML=`<div class="shopOpening" role="status">
    <h3>Abriendo caja ${TIERS[tier].name.toLowerCase()}</h3>
    ${crate(tier)}
   </div><button type="button" id="shopSkip">Saltar animación</button>`
  one('#shopSkip').onclick=reveal
  one('#shopSkip').focus()
  timer=setTimeout(reveal,1850)
 }
 function lock(value){
  pending=value
  close.disabled=buy.disabled=value
  for(const card of cards)card.disabled=value
 }
 buy.onclick=async()=>{
  if(pending||buy.disabled)return
  error.hidden=true
  lock(true)
  buy.textContent='Abriendo…'
  // Preserve the request on lost replies so a retry cannot charge twice.
  const version=user.shopVersion||0
  if(order?.tier!==tier||order.version!==version)order={tier,version,orderId:orderId()}
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),12000)
  try{
   const data=await request('shop',order,controller.signal)
   order=null
   user=data.user
   profile(user)
   balance()
   lock(false)
   showPrize(data.reward)
  }catch(e){
   const rejected=e.status>=400&&e.status<500
   if(rejected){
    order=null
    try{
     const fresh=await request('me',null,controller.signal)
     profile(fresh.user)
     if(!fresh.user){dialog.close();return}
     user=fresh.user
     balance()
    }catch{}
   }
   lock(false)
   select(tier)
   error.textContent=rejected?e.message:'No se pudo confirmar la compra. Vuelve a intentarlo con la misma caja.'
   if(!rejected)buy.textContent='Reintentar compra'
   error.hidden=false
  }finally{clearTimeout(timeout)}
 }
 close.onclick=()=>dialog.close()
 dialog.oncancel=e=>{if(pending)e.preventDefault()}
 dialog.onclose=()=>{clearTimeout(timer);dialog.remove()}
 balance()
 select(tier)
 cards[tier].autofocus=true
 dialog.showModal()
}
