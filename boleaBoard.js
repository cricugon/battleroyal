import {boleaPlots,boleaStreets,boleaTurn,boleaRoad,roadWidth,rate} from './shared/boleaPlots.js'
import {builtPlots,roads} from './world.js'

const number=n=>n.toLocaleString('es-ES')
const area=t=>number(t.area)+' m²'
const lots=new Map(boleaPlots.map(t=>[t.id,t]))
// Mantener en las dos filas del selector el mismo orden que en el plano.
const row=north=>boleaPlots.filter(t=>(t.center[1]<t.entry[1])===north)
const ordered=[...row(true),...row(false)]

function plan(){
 const line=pts=>pts.map(p=>p.join(',')).join(' ')
 const road=pts=>`<polyline points="${line(pts)}"/>`
 const {x,z,r}=boleaTurn
 const near=([x,z])=>x>-370&&x<220&&z>-845&&z<-515
 const houses=builtPlots.filter(([,h])=>h.pts.some(near))
 const streets=roads.filter(r=>r.pts.some(near))
 const shapes=boleaPlots.map(({id,pts,center:[cx,cz],entry:[ex,ez]})=>
  `<g data-parcel="${id}"><polygon points="${line(pts)}"/>
   <circle cx="${ex}" cy="${ez}" r=".85"/>
   <text x="${cx}" y="${cz+1.85}">${id}</text></g>`).join('')
 return `<svg viewBox="-198 -747 234 132" aria-hidden="true">
  <g fill="#52695c" stroke="#92a68d" stroke-width=".45">
   ${houses.map(([,h])=>`<polygon points="${line(h.pts)}"/>`).join('')}
  </g>
  <g fill="none" stroke="#788367" stroke-width="4">
   ${streets.map(t=>road(t.pts)).join('')}
  </g>
  <g fill="none" stroke="#c6b895" stroke-width="${roadWidth}">
   ${boleaStreets.map(road).join('')}
   <circle cx="${x}" cy="${z}" r="${r}" fill="#c6b895" stroke="none"/>
  </g>
  <path id="blStreet" d="M${line([...boleaRoad].reverse())}" stroke="#142a30" stroke-width="6.8"/>
  <text fill="#d2e8dd" font-size="5" letter-spacing=".48" dy="1.7">
   <textPath href="#blStreet" startOffset="50%">CALLE DE LA BOLEA</textPath>
  </text>
  <path d="M-183 -627v2h20v-2" stroke="#d2e8dd" stroke-width=".7"/>
  <text x="-173" y="-628" fill="#d2e8dd" font-size="5">20 m</text>
  ${shapes}
 </svg><span class="blNorth" aria-hidden="true">N</span>`
}

export function boleaBoard(body,{account,money,status,send,active,enqueue,label}){
 let data,plot,queued=false
 const get=s=>body.querySelector(s)
 function draw(){
  body.innerHTML=`<div class="blBoard">
   <div class="blLegend">
    <span data-state="free"></span><span data-state="sale"></span>
    <span data-state="sold">Vendido</span><span data-state="own"></span>
    <b></b>
   </div>
   <div class="blMap">${plan()}</div>
   <div class="blGrid" role="group" aria-label="Solares y precios en monedas">
    ${ordered.map(t=>`<button data-solar="${t.id}"><strong>${t.id}</strong><span>${number(t.price)}</span></button>`).join('')}
   </div>
   <aside aria-live="polite"></aside>
  </div>`
  get('.blMap').onclick=e=>{
   const shape=e.target.closest('[data-parcel]')
   if(shape)choose(lots.get(shape.dataset.parcel))
  }
  const buttons=get('.blGrid').children
  for(const [i,b] of [...buttons].entries()){
   b.onclick=()=>choose(ordered[i])
   b.onkeydown=e=>{
    const cols=getComputedStyle(b.parentNode).gridTemplateColumns.split(' ').length
    const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:cols,ArrowUp:-cols}[e.key]
    if(!step)return
    e.preventDefault()
    const n=(i+step+buttons.length)%buttons.length
    select(ordered[n])
    buttons[n].focus()
   }
  }
 }
 function choose(t){
  select(t)
  get('aside').scrollIntoView({block:'nearest'})
 }
 function update(r,reset){
  const before=data
  data=r
  if(!plot){
   draw()
   plot=boleaPlots.find(t=>data.owned.includes(t.id))||boleaPlots.find(t=>!data.owners[t.id]||data.listings?.[t.id])||boleaPlots[0]
  }
  const {owners,owned,coins,listings={}}=data
  get('.blLegend [data-state=free]').textContent='Municipales '+(lots.size-Object.keys(owners).length)
  get('.blLegend [data-state=sale]').textContent='Particulares '+Object.keys(listings).length
  get('.blLegend [data-state=own]').textContent=owned.length>1?'Tuyos '+owned.length:'Tuyo '+owned.length+'/1'
  get('.blLegend b').textContent='Saldo · '+money(coins)
  for(const t of boleaPlots){
   const {id}=t,ad=listings[id]
   const b=get('[data-solar='+id+']'),shape=get('[data-parcel='+id+']')
   const mine=owned.includes(id),owner=owners[id]
   b.dataset.state=shape.dataset.state=mine?'own':ad?'sale':owner?'sold':'free'
   b.lastElementChild.textContent=mine?(ad?'Anuncio':'Tuyo'):ad?number(ad.price):owner?'Vendido':number(t.price)
   const who=mine?'tuyo':owner?'de '+owner:'municipal'
   const price=ad?', en venta por '+money(ad.price):owner?'':', '+money(t.price)
   b.setAttribute('aria-label','Solar '+id+', '+area(t)+', '+who+price)
  }
  // Mantener el precio que se está escribiendo si se actualiza otro solar.
  // Invalidar también una oferta retirada y publicada de nuevo al mismo precio.
  const id=plot.id,old=before?.listings?.[id],ad=listings[id]
  const changed=before&&(before.owners[id]!==owners[id]||before.owned.includes(id)!==owned.includes(id)||
   old?.id!==ad?.id||old?.price!==ad?.price)
  if(!before||reset||changed||!owned.includes(id)&&(coins!==before.coins||owned.length!==before.owned.length)){
   const hadFocus=get('aside').contains(document.activeElement)
   select(plot)
   if(hadFocus)get('.blGrid [aria-pressed=true]').focus({preventScroll:true})
   if(changed&&!reset)status('Ha cambiado el solar '+id+'. Revisa la ficha antes de continuar.',true)
  }
 }
 function select(t,mode=''){
  plot=t
  const mine=data.owned.includes(t.id),owner=data.owners[t.id],ad=data.listings?.[t.id]
  const price=ad?.price??t.price,full=data.owned.length>0
  for(const b of get('.blGrid').children){
   const selected=b.dataset.solar===t.id
   b.setAttribute('aria-pressed',selected)
   b.tabIndex=selected?0:-1
  }
  get('.blMap .chosen')?.classList.remove('chosen')
  get('[data-parcel='+t.id+']').classList.add('chosen')
  const detail=get('aside')
  detail.innerHTML=`<div><small></small><h3>Solar ${t.id} · ${area(t)}</h3>
   <span>${number(t.width)} m de frente × ${number(t.depth)} m de fondo</span></div>
   <div><small>${ad?'Precio del anuncio':owner?'Precio municipal':money(rate)+' / m²'}</small><b>${money(price)}</b></div>
   <div class="blActions"></div>`
  detail.querySelector('small').textContent=mine?'De tu propiedad':owner?(ad?'Vende · ':'Propietario · ')+owner:'Ayuntamiento'
  const actions=get('.blActions')
  function button(key,title,click,primary=false){
   const b=document.createElement('button')
   b.dataset[key]='';b.textContent=title;b.onclick=click
   if(primary)b.className='vgPrimary'
   actions.append(b)
   return b
  }
  const order=(type,price)=>save({type,plot:t.id,price,...(ad&&{listing:ad.id})})
  const cancel=()=>button('cancelLot','Cancelar',()=>{
   select(t)
   get('.blActions button')?.focus()
  })
  let hint
  if(!account())hint='Inicia sesión para comprar o vender un solar.'
  else if(mine){
   if(mode==='edit'){
    edit(actions,button,ad,n=>order('listLot',n))
    cancel()
    hint='Elige un precio en monedas enteras. El solar sigue siendo tuyo hasta que lo compren.'
   }else if(mode==='withdraw'){
    cancel().focus()
    button('withdrawLot','Confirmar retirada',()=>order('listLot',null),true)
    hint='¿Retirar el anuncio de '+t.id+'? Conservarás el solar.'
   }else{
    button('sellLot',ad?'Cambiar precio':'Poner en venta',()=>select(t,'edit'),true)
    if(ad)button('removeLot','Retirar anuncio',()=>select(t,'withdraw'))
    hint=ad?'Tu anuncio sigue activo. El solar cuenta para el límite hasta que se venda.':
     'Puedes vender este solar a otro jugador. Solo puedes tener un solar a la vez.'
   }
  }else if(owner&&!ad)hint='Este solar no está en venta. Elige otro en el plano.'
  else if(mode==='buy'){
   cancel().focus()
   button('confirmLot','Confirmar compra',()=>order('buyLot',price),true)
   hint='¿Comprar '+t.id+' por '+money(price)+'? Te quedarán '+money(data.coins-price)+'.'
  }else{
   const missing=price-data.coins
   button('buyLot','Comprar',()=>select(t,'buy'),true).disabled=full||missing>0
   hint=full?'El límite es un solar por jugador. Vende '+(data.owned.length>1?'los tuyos':'el tuyo')+' antes de comprar otro.':
    missing>0?(missing===1?'Te falta ':'Te faltan ')+money(missing)+'.':
    'Un solar por jugador. Podrás revenderlo aquí. Por ahora no se puede construir.'
  }
  status(hint)
  if(mode)detail.scrollIntoView({block:'nearest'})
 }
 function edit(actions,button,ad,publish){
  actions.innerHTML=`<label>Precio<input data-lot-price aria-label="Precio en monedas" inputmode="numeric" autocomplete="off"></label>
   <button data-lot-keys aria-expanded="false">Teclado</button>
   <div class="vgKeys" hidden>${[1,2,3,4,5,6,7,8,9,0,'⌫','Borrar'].map(key=>`<button>${key}</button>`).join('')}</div>`
  const input=get('[data-lot-price]'),toggle=get('[data-lot-keys]'),keys=get('.vgKeys')
  input.value=ad?.price??''
  for(const b of keys.children)b.onclick=()=>{
   const key=b.textContent
   input.value=key==='Borrar'?'':key==='⌫'?input.value.slice(0,-1):input.value+key
  }
  toggle.onclick=()=>{
   keys.hidden=!keys.hidden
   toggle.setAttribute('aria-expanded',String(!keys.hidden))
   if(!keys.hidden)keys.firstElementChild.focus()
   actions.scrollIntoView({block:'nearest'})
  }
  const submit=button('publishLot',ad?'Guardar precio':'Publicar anuncio',()=>{
   const n=Number(input.value)
   if(!/^\d+$/.test(input.value)||!Number.isSafeInteger(n)||n<1)return status('Escribe un número entero de monedas mayor que cero.',true)
   if(n===ad?.price)return status('Ya lo tienes anunciado a ese precio.',true)
   publish(n)
  },true)
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat)submit.click()}
  if(label?.('accept'))toggle.click()
  else input.select()
 }
 function save(q){
  const read=q.type==='lots',controls=get('.blActions')
  if(read?queued:body.inert)return
  if(read)queued=true
  else body.inert=true
  enqueue(async()=>{
   if(!active())return
   try{
    if(read)queued=false
    else{
     if(!controls.isConnected)return
     status(q.type==='buyLot'?'Registrando la compra…':'Actualizando el tablón…')
    }
    const r=await send(q)
    if(!active())return
    if(r.owners)update(r,!read&&!r.error)
    if(r.error)return status(r.error,true)
    if(q.type==='buyLot')status('Compra registrada. El solar '+q.plot+' ya es tuyo.')
    if(q.type==='listLot')status(q.price===null?'Anuncio retirado. Conservas el solar '+q.plot+'.':
     'Has anunciado '+q.plot+' por '+money(q.price)+'. Sigue siendo tuyo hasta que lo compren.')
   }catch{
    if(active())status('No se pudo confirmar. Vuelve a consultar los solares.',true)
   }finally{
    if(active()&&!read){
     body.inert=false
     get('.blGrid [aria-pressed=true]')?.focus({preventScroll:true})
    }
   }
  })
 }
 return ()=>save({type:'lots'})
}
