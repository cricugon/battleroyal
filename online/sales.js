import {coinIcon} from './coinIcon.js'
import {cageIcon,birdPortrait} from '../birdIcon.js'
import {describe} from '../shared/birds.js'
import {furniture,furniturePrice} from '../shared/furniture.js'
import {illustration} from './woodArt.js'
import {navigate} from '../gamepadMenu.js'

const number=new Intl.NumberFormat('es-ES',{useGrouping:'always'})
const money=n=>number.format(n)+(n===1?' moneda':' monedas')
const titles={mine:'Mis ventas',board:'Tablón de ventas',market:'Mercadillo',retail:'Comprar',list:'Poner en venta',buy:'Comprar',
 offer:'Hacer oferta',cancel:'Cancelar oferta',withdraw:'Retirar de la venta',accept:'Aceptar oferta',reject:'Rechazar oferta'}
const directions={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}

function el(tag,cls='',text){
 const node=document.createElement(tag)
 node.className=cls
 if(text!=null)node.textContent=text
 return node
}

function price(n){
 const node=el('strong','slPrice')
 node.innerHTML=coinIcon
 node.append(number.format(n))
 node.setAttribute('aria-label',money(n))
 return node
}

function details({bird,kind,seller,mine,price:amount}){
 const row=el('div',kind?'slBird slFurniture':'slBird'),info=el('div')
 const art=el('div','slArt')
 if(kind){
  const {name,cols,rows,indoor,level,cost}=furniture[kind]
  art.innerHTML=illustration(kind)
  info.append(el('h3','',name),el('p','',indoor?'Interior de casa o cabaña':'Huerta · '+cols+' × '+rows+(cols*rows===1?' casilla':' casillas')),
   el('small','','Fabricación · Nivel '+level+' · '+cost+' de leña'))
 }else{
  art.innerHTML=birdPortrait(bird)
  info.append(el('h3','',bird.name),el('p','',bird.color+' · '+bird.size))
 }
 if(seller)info.append(el('small','',mine?'Tu anuncio':'Vende '+seller))
 row.append(art,info)
 if(amount)row.append(price(amount))
 return row
}

export function saleRequest(op,item,offer,amount){
 const q={action:op}
 if(op==='list'||op==='retail'){
  if(item.kind)q.kind=item.kind
  else q.birdId=item.bird.id
 }else{
  q.listing=item.id
  if(item.kind&&['offer','buy','cancel'].includes(op))q.market=true
 }
 if(offer)q.offer=offer.id
 if(op==='buy'||op==='retail')q.price=item.price
 if(op==='list'||op==='offer')q.price=amount
 return q
}

export function createSales(root,request,close){
 root.tabIndex=-1
 root.setAttribute('role','dialog')
 root.setAttribute('aria-modal','true')
 root.setAttribute('aria-labelledby','salesTitle')
 root.innerHTML=`
 <section class="slPanel">
  <header>
   <div><small></small><h2 id="salesTitle"></h2></div>
   <button type="button" class="slRefresh" aria-label="Actualizar anuncios" title="Actualizar anuncios">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 9a8.6 8.6 0 1 0 .4 5M20 4v5h-5"/></svg>
   </button>
   <button type="button" class="slClose" aria-label="Cerrar" title="Cerrar">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14m0-14L5 19"/></svg>
   </button>
  </header>
  <div class="slMeta" hidden></div>
  <div class="salesScroll">
   <div class="slList"></div>
   <form hidden novalidate>
    <div class="slOrder"><div class="slPreview"></div><p></p></div>
    <div class="slFields">
     <div class="slAmount">
      <label for="salesAmount"></label>
      <div>
       <button type="button" aria-label="Restar una moneda">−</button>
       <input id="salesAmount" type="text" inputmode="numeric" autocomplete="off" aria-describedby="salesHint">
       <button type="button" aria-label="Sumar una moneda">+</button>
      </div>
     </div>
     <small id="salesHint"></small>
     <div class="slActions">
      <button type="button" class="slBack">Volver</button>
      <button type="submit" class="slPrimary"></button>
     </div>
    </div>
   </form>
  </div>
  <output role="status"></output>
 </section>`
 const find=q=>root.querySelector(q)
 const heading=find('h2'),reload=find('.slRefresh'),exit=find('.slClose'),status=find('output')
 const list=find('.slList'),meta=find('.slMeta'),scroll=find('.salesScroll'),form=find('form')
 const input=find('input'),amount=find('.slAmount'),submit=find('[type=submit]')
 let version=0,view,snapshot,editing,origin,offset,busy=false,dirty=false

 function tell(text='',error=false){
  status.textContent=text
  status.classList.toggle('slError',error)
 }
 function title(name){
  find('header small').textContent=view==='market'?'El Mueblista':view==='board'?'Bar Nuevo':'Inventario'
  heading.textContent=titles[name]
  reload.hidden=list.hidden=!!editing
  meta.hidden=!!editing||!snapshot
  form.hidden=!editing
 }
 function action(item,op,primary=false,offer){
  const btn=el('button',primary?'slPrimary':'',op==='offer'&&item.myOffer?'Cambiar oferta':titles[op])
  btn.type='button'
  btn.dataset.sale=op
  btn.dataset.target=offer?.id??item.id??item.kind
  const label=item.kind?furniture[item.kind].name:describe(item.bird)
  btn.setAttribute('aria-label',[btn.textContent,label,offer?.buyer||item.seller,money(offer?.price??item.price)].filter(Boolean).join(' · '))
  btn.onclick=()=>{if(!busy)edit(op,item,offer,btn)}
  return btn
 }
 function card(item,retail=false){
  const market=view==='market',needsCage=!item.kind&&snapshot.free<1
  const row=market?el('div','slVendor'):el('article'),buttons=el('div','slActions')
  if(market){
   const who=el('div','slBuyer')
   who.append(el('bdi','',item.mine?'Tu anuncio':item.seller),price(item.price))
   row.append(who)
   if(retail)row.classList.add('slRetail')
  }else{
   if(view==='mine'||item.mine||item.myOffer)row.className='slWide'
   row.append(details(item))
  }
  if(view==='mine'){
   const withdraw=action(item,'withdraw')
   withdraw.disabled=needsCage
   buttons.append(el('span','',item.offers?.length?'Ofertas recibidas':'Sin ofertas'),withdraw)
   row.append(buttons)
   for(const bid of item.offers??[]){
    const offer=el('div','slBid'),who=el('div','slBuyer')
    who.append(el('bdi','',bid.buyer),price(bid.price))
    offer.append(who,action(item,'reject',false,bid),action(item,'accept',true,bid))
    row.append(offer)
   }
  }else if(item.mine){
   row.append(el('p','slOwn','Gestiona este anuncio en Inventario → Mis ventas.'))
  }else{
   if(item.myOffer){
    const offered=el('div','slOwn slActions')
    offered.append(el('span','','Tu oferta · '+money(item.myOffer.price)),action(item,'cancel',false,item.myOffer))
    row.append(offered)
   }
   if(!retail&&item.price>1){
    const bid=action(item,'offer')
    bid.disabled=needsCage||snapshot.coins<1
    buttons.append(bid)
   }
   const buy=action(item,retail?'retail':'buy',true)
   buy.disabled=needsCage||snapshot.coins<item.price
   if(snapshot.coins<item.price)buy.title='Saldo insuficiente'
   buttons.append(buy)
   row.append(buttons)
  }
  return row
 }
 function marketCatalogue(){
  const {listings,wood}=snapshot
  list.append(el('p','slIntro','Compra a cualquier nivel, sin mesa de trabajo. Para vender, elige un mueble del inventario.'))
  for(const kind of Object.keys(furniture)){
   const group=el('article','slWide slPiece')
   group.dataset.kind=kind
   const header=details({kind})
   header.append(el('span','slStock','En inventario × '+(wood?.[kind]??0)))
   group.append(header,card({kind,seller:'El Mueblista',price:furniturePrice(kind)},true))
   const ads=listings.filter(ad=>ad.kind===kind).sort((a,b)=>a.price-b.price)
   for(const ad of ads)group.append(card(ad))
   list.append(group)
  }
 }
 function render(){
  const {listings,free,coins}=snapshot
  const mine=view==='mine'
  title(view)
  const birds=view==='board'||listings.some(item=>item.bird)
  meta.replaceChildren()
  if(view==='market')meta.append(el('span','',Object.keys(furniture).length+' muebles'))
  meta.append(el('span','',listings.length+(listings.length===1?' anuncio':' anuncios')))
  if(birds)meta.append(el('span','',free+(free===1?' jaula libre':' jaulas libres')))
  meta.append(price(coins))
  list.replaceChildren()
  if(view==='market')return marketCatalogue()
  if(birds&&snapshot.birdsDone===false)list.append(el('p','slWarn','Completa «Más vale pájaro en mano» con Axel para comerciar con aves.'))
  if(!listings.length){
   const empty=el('div','slEmpty')
   if(!mine)empty.innerHTML=cageIcon
   empty.append(el('h3','',mine?'No tienes anuncios':'Todavía no hay anuncios'),
    el('p','','Pulsa «Poner en venta» en '+(mine?'un mueble o una jaula':'una jaula')+' de tu inventario.'))
   list.append(empty)
  }else{
   if(birds&&free<1&&snapshot.birdsDone!==false)list.append(el('p','slWarn',mine?'Necesitas una jaula libre para retirar un pájaro.':
    'Necesitas una jaula libre para comprar o hacer una oferta.'))
   for(const item of listings)list.append(card(item))
  }
 }

 function edit(op,item,offer,button){
  editing={op,item,offer}
  origin=button
  offset=scroll.scrollTop
  title(op)
  tell()
  find('.slPreview').replaceChildren(details(item))
  amount.hidden=op!=='list'&&op!=='offer'
  input.disabled=amount.hidden
  submit.textContent=op==='list'?'Publicar anuncio':op==='offer'?'Enviar oferta':'Confirmar'
  const hint=find('#salesHint')
  hint.textContent=''
  let message
  if(op==='list'){
   const base=item.kind?furniturePrice(item.kind):item.bird.price
   message=(item.kind?'Se apartará una unidad de tu inventario.':'El pájaro dejará libre su jaula.')+
    ' Si alguien paga tu precio, la venta será automática.'
   hint.textContent=(item.kind?'En el puesto cuesta ':'Axel paga ')+money(base)+'. Revisa las ofertas o retira el anuncio en Mis ventas.'
   find('label').textContent='Precio de venta en monedas'
   input.value=base
  }else if(op==='offer'){
   message='El vendedor podrá aceptar o rechazar tu oferta. No se reservan monedas'+(item.kind?'.':' ni jaulas.')
   const max=limit()
   hint.textContent='Puedes ofrecer hasta '+money(max)+'. Al cerrar la venta necesitarás saldo'+(item.kind?'.':' y una jaula libre.')
   find('label').textContent='Tu oferta en monedas'
   input.value=Math.min(item.myOffer?.price??max,max)
  }else if(op==='buy'||op==='retail'){
   message='¿Comprar por '+money(item.price)+'? '+(item.kind?'Recibirás una unidad en tu inventario.':'El pájaro ocupará una jaula.')
   hint.textContent='Saldo tras la compra · '+money(snapshot.coins-item.price)
  }else if(op==='withdraw')message='¿Retirar el anuncio? '+(item.kind?'El mueble volverá al inventario':'El pájaro volverá a una jaula')+' y se cancelarán las ofertas.'
  else if(op==='cancel')message='¿Cancelar tu oferta de '+money(offer.price)+'?'
  else message='¿'+(op==='accept'?'Vender a '+offer.buyer+' por '+money(offer.price):'Rechazar la oferta de '+money(offer.price)+' de '+offer.buyer)+'?'
  find('.slOrder>p').textContent=message
  scroll.scrollTop=0
  if(amount.hidden)find('.slBack').focus({preventScroll:true})
  else{input.focus();input.select()}
 }
 function limit(){
  return editing.op==='offer'?Math.min(editing.item.price-1,snapshot.coins):Number.MAX_SAFE_INTEGER
 }
 for(const [index,step] of amount.querySelectorAll('button').entries()){
  step.onclick=()=>{input.value=Math.max(1,Math.min(limit(),(Number(input.value)||0)+(index?1:-1)))}
 }
 form.onsubmit=e=>{
  e.preventDefault()
  if(!editing||busy)return
  const {op,item,offer}=editing
  const n=Number(input.value)
  if(!amount.hidden){
   if(!/^\d+$/.test(input.value)||!Number.isSafeInteger(n)||n<1||n>limit()){
    tell(op==='offer'?'Escribe un número entero entre 1 y '+number.format(limit())+'.':'Escribe un precio válido en monedas enteras, como mínimo 1.',true)
    input.focus()
    input.select()
    return
   }
  }
  run(saleRequest(op,item,offer,n))
 }
 async function run(q){
  const current=version
  busy=true
  submit.disabled=reload.disabled=true
  tell(editing?'Guardando…':'Actualizando…')
  let result
  try{result=await request(q)}
  catch{result={error:'No se pudo confirmar la operación. Actualiza los anuncios para comprobarlo.'}}
  if(current!==version)return
  busy=false
  submit.disabled=reload.disabled=false
  if(result.error){
   tell(result.error,true)
   if(!root.contains(document.activeElement))(editing?find('.slBack'):reload).focus()
   return
  }
  const position=editing?offset:scroll.scrollTop
  const focused=document.activeElement
  if(view==='sell')view='mine'
  editing=origin=null
  snapshot=result
  render()
  scroll.scrollTop=position
  tell(result.message)
  if(form.contains(focused)||!root.contains(document.activeElement)){
   const next=focused?.dataset.sale&&[...list.querySelectorAll('[data-sale]')].find(btn=>
    btn.dataset.sale===focused.dataset.sale&&btn.dataset.target===focused.dataset.target&&!btn.disabled)
   const target=next||reload
   target.focus({preventScroll:true})
  }
  if(dirty)refresh()
 }
 function refresh(){
  if(root.hidden||!view)return
  // Un aviso no debe sustituir la oferta que se está confirmando o editando.
  if(editing||busy){dirty=true;return}
  dirty=false
  return run({action:view})
 }
 function back(){
  if(!editing||view==='sell')return close()
  if(busy)return
  editing=null
  title(view)
  tell()
  scroll.scrollTop=offset
  origin.focus({preventScroll:true})
  if(dirty)refresh()
 }
 function hide(){
  version++
  root.hidden=true
  view=snapshot=editing=origin=null
  list.replaceChildren()
  busy=dirty=submit.disabled=reload.disabled=false
 }
 function open(next,item){
  hide()
  view=next
  root.hidden=false
  scroll.scrollTop=0
  if(view==='sell')return edit('list',item.kind?item:{bird:item})
  title(view)
  exit.focus({preventScroll:true})
  return refresh()
 }
 reload.onclick=refresh
 exit.onclick=close
 find('.slBack').onclick=back
 root.onkeydown=e=>{
  e.stopPropagation()
  if(e.code==='Escape'||e.code==='KeyI'||e.code==='KeyP'){
   e.preventDefault()
   if(!e.repeat)back()
  }else if(e.key==='Tab'){
   const items=[...root.querySelectorAll('button:enabled,input:enabled')].filter(n=>!n.closest('[hidden]'))
   if(e.target===(e.shiftKey?items[0]:items.at(-1))){
    e.preventDefault()
    const next=e.shiftKey?items.at(-1):items[0]
    next.focus()
   }
  }else if(e.key==='PageUp'||e.key==='PageDown'){
   e.preventDefault()
   scroll.scrollTop+=(e.key==='PageUp'?-1:1)*scroll.clientHeight*.85
  }else if(directions[e.key]&&!(e.target===input&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))){
   e.preventDefault()
   navigate(root,directions[e.key])
  }else if(e.repeat&&(e.key==='Enter'||e.code==='Space'))e.preventDefault()
 }
 return {open,hide,refresh,back}
}
