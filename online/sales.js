import {coinIcon} from './coinIcon.js'
import {cageIcon,birdPortrait} from '../birdIcon.js'
import {describe} from '../shared/birds.js'
import {navigate} from '../gamepadMenu.js'

const number=new Intl.NumberFormat('es-ES',{useGrouping:'always'})
const money=n=>number.format(n)+(n===1?' moneda':' monedas')
const titles={mine:'Mis ventas',board:'Tablón de ventas',list:'Poner en venta',buy:'Comprar',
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

function details({bird,seller,mine,price:amount}){
 const row=el('div','slBird'),info=el('div')
 const art=el('div','slArt')
 art.innerHTML=birdPortrait(bird)
 info.append(el('h3','',bird.name),el('p','',bird.color+' · '+bird.size))
 if(seller)info.append(el('small','',mine?'Tu anuncio':'Vende '+seller))
 row.append(art,info)
 if(amount)row.append(price(amount))
 return row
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
  find('header small').textContent=view==='board'?'Bar Nuevo':'Inventario'
  heading.textContent=titles[name]
  reload.hidden=list.hidden=!!editing
  meta.hidden=!!editing||!snapshot
  form.hidden=!editing
 }
 function action(item,op,primary=false,offer){
  const btn=el('button',primary?'slPrimary':'',op==='offer'&&item.myOffer?'Cambiar oferta':titles[op])
  btn.type='button'
  btn.dataset.sale=op
  btn.dataset.target=offer?.id??item.id
  btn.setAttribute('aria-label',[btn.textContent,describe(item.bird),offer?.buyer].filter(Boolean).join(' · '))
  btn.onclick=()=>{if(!busy)edit(op,item,offer,btn)}
  return btn
 }
 function card(item){
  const row=el('article'),buttons=el('div','slActions')
  if(view==='mine'||item.mine||item.myOffer)row.className='slWide'
  row.append(details(item))
  if(view==='mine'){
   const withdraw=action(item,'withdraw')
   withdraw.disabled=snapshot.free<1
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
   if(item.price>1){
    const bid=action(item,'offer')
    bid.disabled=snapshot.free<1||snapshot.coins<1
    buttons.append(bid)
   }
   const buy=action(item,'buy',true)
   buy.disabled=snapshot.free<1||snapshot.coins<item.price
   if(snapshot.coins<item.price)buy.title='Saldo insuficiente'
   buttons.append(buy)
   row.append(buttons)
  }
  return row
 }
 function render(){
  const {listings,free,coins}=snapshot
  const mine=view==='mine'
  title(view)
  meta.replaceChildren(el('span','',listings.length+(listings.length===1?' anuncio':' anuncios')),
   el('span','',free+(free===1?' jaula libre':' jaulas libres')),price(coins))
  list.replaceChildren()
  if(snapshot.birdsDone===false)list.append(el('p','slWarn','Completa «Más vale pájaro en mano» con Axel para comerciar con aves.'))
  if(!listings.length){
   const empty=el('div','slEmpty')
   empty.innerHTML=cageIcon
   empty.append(el('h3','',mine?'No tienes pájaros en venta':'Todavía no hay anuncios'),
    el('p','','Para publicar un anuncio, pulsa «Poner en venta» en una jaula de tu inventario.'))
   list.append(empty)
  }else{
   if(free<1&&snapshot.birdsDone!==false)list.append(el('p','slWarn',mine?'Necesitas una jaula libre para retirar un pájaro.':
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
   message='El pájaro dejará libre su jaula. Si alguien paga tu precio, la venta será automática.'
   hint.textContent='Axel paga '+money(item.bird.price)+'. Revisa las ofertas o retira el anuncio en Mis ventas.'
   find('label').textContent='Precio de venta en monedas'
   input.value=item.bird.price
  }else if(op==='offer'){
   message='El vendedor podrá aceptar o rechazar tu oferta. No se reservan monedas ni jaulas.'
   const max=limit()
   hint.textContent='Puedes ofrecer hasta '+money(max)+'. Al cerrar la venta necesitarás saldo y una jaula libre.'
   find('label').textContent='Tu oferta en monedas'
   input.value=Math.min(item.myOffer?.price??max,max)
  }else if(op==='buy'){
   message='¿Comprar por '+money(item.price)+'? El pájaro ocupará una jaula.'
   hint.textContent='Saldo tras la compra · '+money(snapshot.coins-item.price)
  }else if(op==='withdraw')message='¿Retirar el anuncio? El pájaro volverá a una jaula y se cancelarán las ofertas.'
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
  const q={action:op}
  if(op==='list')q.birdId=item.bird.id
  else q.listing=item.id
  if(offer)q.offer=offer.id
  if(op==='buy')q.price=item.price
  if(!amount.hidden){
   const n=Number(input.value)
   if(!/^\d+$/.test(input.value)||!Number.isSafeInteger(n)||n<1||n>limit()){
    tell(op==='offer'?'Escribe un número entero entre 1 y '+number.format(limit())+'.':'Escribe un precio válido en monedas enteras, como mínimo 1.',true)
    input.focus()
    input.select()
    return
   }
   q.price=n
  }
  run(q)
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
 function open(next,bird){
  hide()
  view=next
  root.hidden=false
  scroll.scrollTop=0
  if(view==='sell')return edit('list',{bird})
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
