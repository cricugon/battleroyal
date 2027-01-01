import {rentActions,rentChanged,rentLegend,rentLabel,rentSuccess} from './rentBoard.js'

const number=n=>n.toLocaleString('es-ES')

// El plano, los precios y el cupo son propios de cada registro. Las
// confirmaciones y la navegación del tablón funcionan igual en ambos.
export function parcelBoard(body,{account,money,status,send,active,enqueue,label},layout){
 const {plots,ordered=plots,plan,area,limit,unitPrice,readType,buyType,listType,title,sold,mine:own,group}=layout
 const lots=new Map(plots.map(t=>[t.id,t]))
 let data,plot,queued=false
 const get=s=>body.querySelector(s)
 function draw(){
  body.innerHTML=`<div class="blBoard">
   <div class="blLegend">
    <span data-state="free"></span><span data-state="sale"></span>
    <span data-state="sold">${sold}</span><span data-state="own"></span>
    ${layout.rent?'<span data-state="rent"></span>':''}
    <b></b>
   </div>
   <div class="blMap">${plan()}</div>
   <div class="blGrid" role="group" aria-label="${group} y precios en monedas">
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
   plot=plots.find(t=>data.owned.includes(t.id)||data.rents?.[t.id]?.mine)||plots.find(t=>!data.owners[t.id]||data.listings?.[t.id]||data.rents?.[t.id]&&!data.rents[t.id].tenant)||plots[0]
  }
  const {owners,owned,coins,listings={}}=data
  get('.blLegend [data-state=free]').textContent='Municipales '+(lots.size-Object.keys(owners).length)
  get('.blLegend [data-state=sale]').textContent='Particulares '+Object.keys(listings).length
  get('.blLegend [data-state=own]').textContent=own+(limit>1||owned.length>1?'s':'')+' '+owned.length+(owned.length>limit?'':'/'+limit)
  if(layout.rent)get('.blLegend [data-state=rent]').textContent=rentLegend(data.rents)
  get('.blLegend b').textContent='Saldo · '+money(coins)
  for(const t of plots){
   const {id}=t,ad=listings[id]
   const b=get('[data-solar='+id+']'),shape=get('[data-parcel='+id+']')
   const mine=owned.includes(id),owner=owners[id],rent=data.rents?.[id]
   b.dataset.state=shape.dataset.state=mine?'own':rent?.mine?'rented':rent&&!rent.tenant?'rent':ad?'sale':owner?'sold':'free'
   b.lastElementChild.textContent=rent?rentLabel(rent):mine?(ad?'Anuncio':own):ad?number(ad.price):owner?sold:number(t.price)
   const who=mine?own.toLowerCase():owner?'de '+owner:'municipal'
   const price=rent?', '+rentLabel(rent):ad?', en venta por '+money(ad.price):owner?'':', '+money(t.price)
   b.setAttribute('aria-label',title+' '+id+', '+area(t)+', '+who+price)
  }
  // Mantener el precio que se está escribiendo si se actualiza otra oferta.
  // Invalidar también una oferta retirada y publicada de nuevo al mismo precio.
  const id=plot.id,old=before?.listings?.[id],ad=listings[id]
  const changed=before&&(before.owners[id]!==owners[id]||before.owned.includes(id)!==owned.includes(id)||
   old?.id!==ad?.id||old?.price!==ad?.price||rentChanged(before.rents?.[id],data.rents?.[id]))
  if(!before||reset||changed||!owned.includes(id)&&(coins!==before.coins||owned.length!==before.owned.length)){
   const hadFocus=get('aside').contains(document.activeElement)
   select(plot)
   if(hadFocus)get('.blGrid [aria-pressed=true]').focus({preventScroll:true})
   if(changed&&!reset)status('Ha cambiado la oferta de '+id+'. Revisa la ficha antes de continuar.',true)
  }
 }
 function select(t,mode=''){
  plot=t
  const mine=data.owned.includes(t.id),owner=data.owners[t.id],ad=data.listings?.[t.id]
  const price=ad?.price??t.price,full=data.owned.length>=limit
  for(const b of get('.blGrid').children){
   const selected=b.dataset.solar===t.id
   b.setAttribute('aria-pressed',selected)
   b.tabIndex=selected?0:-1
  }
  get('.blMap .chosen')?.classList.remove('chosen')
  get('[data-parcel='+t.id+']').classList.add('chosen')
  const detail=get('aside')
  const renting=layout.rent&&account()&&(data.rents?.[t.id]||mode==='offerRent')
  detail.innerHTML=`<div><small></small><h3>${title} ${t.id} · ${area(t)}</h3>
   <span>${number(t.width)} m de frente × ${number(t.depth)} m de fondo</span></div>
   ${renting?'':`<div><small>${ad?'Precio del anuncio':owner?'Precio municipal':unitPrice}</small><b>${money(price)}</b></div>`}
   <div class="blActions"></div>`
  detail.querySelector('small').textContent=mine?'De tu propiedad':owner?(ad?'Vende · ':'Propietario · ')+owner:'Ayuntamiento'
  const building=data.buildings?.[t.id]
  if(building){
   const line=document.createElement('span')
   line.textContent='Casa de nivel '+building.level+' · '+building.count+(building.count===1?' mueble':' muebles')
   detail.firstElementChild.append(line)
  }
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
  if(!account())hint='Inicia sesión para comprar o vender.'
  else if(renting)hint=rentActions({data,plot:t.id,maxDaily:t.price,mode,actions,button,status,label,money,save,select:m=>select(t,m),refresh:()=>save({type:readType},true)})
  else if(mine){
   if(mode==='edit'){
    edit(actions,button,ad,n=>order(listType,n))
    cancel()
    hint='Elige un precio en monedas enteras. '+layout.saleHelp
   }else if(mode==='withdraw'){
    cancel().focus()
    button('withdrawLot','Confirmar retirada',()=>order(listType,null),true)
    hint='¿Retirar el anuncio de '+t.id+'? Conservarás la propiedad.'
   }else{
    button('sellLot',ad?'Cambiar precio':'Poner en venta',()=>select(t,'edit'),true)
    if(ad)button('removeLot','Retirar anuncio',()=>select(t,'withdraw'))
    else if(layout.rent)button('offerRent','Poner a rento',()=>select(t,'offerRent'))
    hint=ad?layout.adHelp:layout.ownerHelp
   }
  }else if(owner&&!ad)hint=t.id+' no está en venta. Consulta las ofertas del plano.'
  else if(mode==='buy'){
   cancel().focus()
   button('confirmLot','Confirmar compra',()=>order(buyType,price),true)
   hint='¿Comprar '+t.id+' por '+money(price)+'? Te quedarán '+money(data.coins-price)+'.'+(ad&&layout.transferHelp?' '+layout.transferHelp:'')
  }else{
   const missing=price-data.coins
   button(buyType,'Comprar',()=>select(t,'buy'),true).disabled=full||missing>0
   hint=full?layout.limitHelp(data.owned.length):
    missing>0?(missing===1?'Te falta ':'Te faltan ')+money(missing)+'.':
    layout.buyHelp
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
 function save(q,refresh=false){
  const read=q.type===readType,controls=get('.blActions')
  if(read?queued:body.inert)return
  if(read)queued=true
  else body.inert=true
  enqueue(async()=>{
   if(!active())return
   try{
    if(read)queued=false
    else{
     if(!controls.isConnected)return
     status(q.type===buyType?'Registrando la compra…':'Actualizando el tablón…')
    }
    const r=await send(q)
    if(!active())return
    if(r.owners)update(r,refresh||!read&&!r.error)
    if(r.error)return status(r.error,true)
    if(q.type===buyType)status('Compra registrada. '+q.plot+' ya es de tu propiedad.')
    if(q.type==='rent')status(rentSuccess(q))
    if(q.type===listType)status(q.price===null?'Anuncio retirado. Conservas '+q.plot+'.':
     'Has anunciado '+q.plot+' por '+money(q.price)+'. Conservas la propiedad hasta que se venda.')
   }catch{
    if(active())status('No se pudo confirmar. Vuelve a consultar el tablón.',true)
   }finally{
    if(active()&&!read){
     body.inert=false
     get('.blGrid [aria-pressed=true]')?.focus({preventScroll:true})
    }
   }
  })
 }
 return ()=>save({type:readType})
}
