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

export function boleaBoard(body,{account,money,status,send,active,enqueue}){
 let data,plot,queued=false
 const get=s=>body.querySelector(s)
 function draw(){
  body.innerHTML=`<div class="blBoard">
   <div class="blLegend">
    <span data-state="free"></span><span data-state="sold">Vendido</span><span data-state="own"></span>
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
   if(shape)select(lots.get(shape.dataset.parcel))
  }
  const buttons=get('.blGrid').children
  for(const [i,b] of [...buttons].entries()){
   b.onclick=()=>select(ordered[i])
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
 function update(r,bought){
  const before=data
  data=r
  if(!plot){
   draw()
   plot=boleaPlots.find(t=>data.owned.includes(t.id))||boleaPlots.find(t=>!data.owners[t.id])||boleaPlots[0]
  }
  const {owners,owned,coins}=data
  get('.blLegend [data-state=free]').textContent='En venta '+(lots.size-Object.keys(owners).length)
  get('.blLegend [data-state=own]').textContent='Tuyos '+owned.length
  get('.blLegend b').textContent='Saldo · '+money(coins)
  for(const t of boleaPlots){
   const {id,price}=t
   const b=get('[data-solar='+id+']'),shape=get('[data-parcel='+id+']')
   const mine=owned.includes(id),owner=owners[id]
   b.dataset.state=shape.dataset.state=mine?'own':owner?'sold':'free'
   b.lastElementChild.textContent=mine?'Tuyo':owner?'Vendido':number(price)
   b.setAttribute('aria-label','Solar '+id+', '+area(t)+', '+(mine?'tuyo':owner?'de '+owner:money(price)))
  }
  const changed=before&&before.owners[plot.id]!==owners[plot.id]
  if(!before||changed||coins!==before.coins||bought||r.error){
   select(plot)
   if(bought)status('Compra registrada. El solar '+plot.id+' ya es tuyo. Por ahora no se puede construir ni revender.')
   else if(changed)status('Ya se ha vendido el solar '+plot.id+'. Elige otro en el plano.',true)
  }
 }
 function select(t,confirm=false){
  plot=t
  const mine=data.owned.includes(t.id),owner=data.owners[t.id],canBuy=!owner&&account()&&data.coins>=t.price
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
   <div><small>${owner?'Precio municipal':money(rate)+' / m²'}</small><b>${money(t.price)}</b></div>
   ${owner?'':confirm?`<div class="blActions"><button data-cancel-lot>Cancelar</button>
    <button class="vgPrimary" data-confirm-lot>Confirmar compra</button></div>`:
    `<button class="vgPrimary" data-buy-lot ${canBuy?'':'disabled'}>Comprar</button>`}`
  detail.querySelector('small').textContent=mine?'De tu propiedad':owner?'Propietario · '+owner:'En venta'
  let hint='Acceso desde la calle de la Bolea. Por ahora no se puede construir ni revender.'
  if(owner){
   if(!mine)hint='Este solar ya tiene dueño. Elige otro en el plano.'
  }else if(confirm){
   get('[data-cancel-lot]').onclick=()=>{select(t);get('[data-buy-lot]').focus()}
   get('[data-confirm-lot]').onclick=()=>save(t)
   hint='¿Comprar el solar '+t.id+' por '+money(t.price)+'? Te quedarán '+money(data.coins-t.price)+'.'
   get('[data-cancel-lot]').focus()
  }else{
   get('[data-buy-lot]').onclick=()=>select(t,true)
   const missing=t.price-data.coins
   if(!account())hint='Inicia sesión para comprar un solar.'
   else if(missing>0)hint=(missing===1?'Te falta ':'Te faltan ')+money(missing)+'. Por ahora no se puede construir ni revender.'
  }
  status(hint)
  if(confirm)detail.scrollIntoView({block:'nearest'})
 }
 function save(buy){
  if(buy){
   if(body.inert)return
   body.inert=true
   status('Registrando la compra…')
  }else{
   if(queued)return
   queued=true
  }
  enqueue(async()=>{
   if(!active())return
   if(!buy)queued=false
   try{
    if(buy&&data.owners[buy.id])return
    const r=await send(buy?{type:'buyLot',plot:buy.id,price:buy.price}:{type:'lots'})
    if(!active())return
    if(r.owners)update(r,buy&&!r.error)
    if(r.error)status(r.error,true)
   }catch{
    if(active())status('No se pudo confirmar. Vuelve a consultar los solares.',true)
   }finally{
    if(active()&&buy){
     body.inert=false
     get('.blGrid [aria-pressed=true]')?.focus({preventScroll:true})
    }
   }
  })
 }
 return ()=>save()
}
