import {bagCapacity} from './shared/catalog.js'
import {woodBuyer,woodPrice} from './shared/woodBuyer.js'
import {woodRate} from './shared/woodSale.js'
import {truckAtBuyer,truckCapacity} from './shared/woodTruck.js'
import {inVega,plots,vegaEntry} from './shared/vega.js'
import {inNava} from './shared/nava.js'
import {inCubillo} from './shared/cubillo.js'

const logs=n=>n+(n===1?' tronco':' troncos')
const price=n=>'+'+n*woodPrice+(n*woodPrice===1?' moneda':' monedas')

export function woodTransfer(p){
 const bag=p.wood?.logs??0,cart=p.wood?.trailer??0
 // El peso de la mochila ya incluye la leña que llevas encima.
 const free=Math.max(0,Math.floor(bagCapacity(p)-(p.weight??bag)+.0001))
 return {load:Math.min(bag,truckCapacity-cart),unload:Math.min(cart,free)}
}

function place(truck){
 const {x,z}=truck
 if(inVega(x,z)){
  if(Math.hypot(x-vegaEntry.x,z-vegaEntry.z)<38)return 'en la entrada de la Vega'
  const nearest=plots.reduce((a,b)=>Math.abs(a.gate.z-z)<Math.abs(b.gate.z-z)?a:b)
  return 'en la Vega, cerca de '+nearest.id
 }
 if(inNava(x,z))return 'en la Nava'
 if(inCubillo(x,z))return 'en El Cubillo'
 return 'a '+Math.round(Math.hypot(x-woodBuyer.x,z-woodBuyer.z))+' m de casa'
}

function cargo(cart){
 return `<div class="woodCargo">
  <svg viewBox="0 0 74 50" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">
   <path d="M2 36h58l8-5h5m-61 5-4-15h50l-5 15zM9 28h46M19 21v15m25-15v15"/>
   <path d="M15 20a6 6 0 1 1 12 0 6 6 0 1 1 12 0 6 6 0 1 1 12 0M21 11a6 6 0 1 1 12 0 6 6 0 1 1 12 0"/>
   <circle cx="32" cy="39" r="8" fill="#162927"/><circle cx="32" cy="39" r="1.5"/>
  </svg>
  <div><p>Remolque <b>${cart} / ${truckCapacity} troncos</b></p>
  <progress aria-label="Troncos en el remolque" max="${truckCapacity}" value="${cart}"></progress></div>
 </div>`
}

function option(op,label,primary=false,disabled=false){
 return `<button type="button" data-op="${op}"${primary?' class="vgPrimary"':''}${disabled?' disabled':''}>${label}</button>`
}

export function woodOfferPanel(body,p,options){
 const {truck,atCart,request,status,finish,message,active}=options
 const {logs:bag=0,trailer:cart=0,rev=0}=p.wood??{}
 body.className='woodOffer'
 let actions='',hint
 if(atCart){
  const {load,unload}=woodTransfer(p)
  actions=`<p>Mochila · <b>${logs(bag)}</b></p><div class="woodMove">`+
   option('load',load?'Cargar '+logs(load):'Cargar',!!load,!load)+
   option('unload',unload?'Descargar '+logs(unload):'Descargar',!load&&!!unload,!unload)+'</div>'
  hint=cart===truckCapacity?'Remolque lleno. Puedes vender la carga en la Bolea.':
   !bag&&!cart?'Corta leña en la Vega y vuelve al remolque para cargarla.':
   cart&&!unload?'Para descargar, deja al menos 1 kg libre en la mochila.':
   inVega(truck.x,truck.z)?'Al volante, frena y pulsa «Dar la vuelta» para regresar por el camino.':
   'Puedes vender la carga sin descargarla en casa del alguacil.'
 }else if(!truck){
  actions=option('borrow',cart?'Recuperar el 4×4 y el remolque':'Pedir 4×4 con remolque · Gratis',true)
  hint=cart?'La carga está guardada. Recupera el 4×4 '+(p.wood.inTown?'junto a la casa.':'en la entrada de la Vega.'):
   'Carga la leña a pie junto al carro. Para venderla, aparca a menos de 20 m de la puerta.'
 }else if(!truckAtBuyer(truck)){
  actions=cart?'':option('borrow','Traer el 4×4 vacío hasta aquí',true)
  hint='El 4×4 está '+place(truck)+'. '+(cart?'Tráelo a menos de 20 m de la puerta para vender la carga.':'Puedes pedirlo aquí porque está vacío.')
 }else if(cart){
  actions=option('sellTrailer','Vender carga del carro · '+price(cart),true)
  hint='Puedes vender toda la carga del carro sin descargarla. Devuelve el 4×4 con el carro vacío.'
 }else{
  actions=option('return','Devolver 4×4 y remolque')
  hint='Carga la leña a pie junto al carro. Aparca a menos de 20 m para venderla aquí.'
 }
 body.innerHTML=`<div class="woodRig">${cargo(cart)}${actions}</div>`+(atCart?'':`
 <div class="woodBag">
  <p>Mochila · <b>${logs(bag)}</b> · ${woodRate}</p>
  ${bag?`<form>
   <div>
    <button type="button" data-less aria-label="Quitar un tronco">−</button>
    <input type="number" aria-label="Troncos para vender" inputmode="numeric" min="1" max="${bag}" value="1" required>
    <button type="button" data-more aria-label="Añadir un tronco">+</button>
    <button type="button" data-all>Todo</button>
   </div>
   <button type="button" data-back>Cancelar</button>
   <button type="submit" class="vgPrimary"></button>
  </form>`:''}
 </div>`)
 status(hint)
 let busy=false
 async function run(op,count){
  if(busy)return
  busy=true
  body.inert=true
  status(op==='sell'||op==='sellTrailer'?'Contando los troncos…':'Un momento…')
  try{
   const r=await request({type:'woodSale',op,rev,...(count&&{count})})
   if(!active())return
   if(r.wood&&r.wood.rev>=(p.wood?.rev??0))p.wood=r.wood
   if(r.error){
    if(p.wood?.rev!==rev)woodOfferPanel(body,p,options)
    return status(r.error,true)
   }
   finish()
   if(r.message)message(r.message)
  }catch{
   if(active())status('No se pudo confirmar. Revisa la carga y la mochila antes de repetir.',true)
  }finally{
   body.inert=false
   busy=false
  }
 }
 for(const button of body.querySelectorAll('[data-op]'))button.onclick=()=>run(button.dataset.op)
 if(atCart)body.querySelector('[data-op]:enabled')?.focus()
 const form=body.querySelector('form')
 if(!form)return
 const pick=s=>form.querySelector(s)
 const input=pick('input'),submit=pick('[type=submit]')
 const less=pick('[data-less]'),more=pick('[data-more]'),all=pick('[data-all]')
 function show(){
  const n=input.valueAsNumber,ok=input.validity.valid
  less.disabled=!ok||n<=1
  more.disabled=!ok||n>=bag
  all.disabled=n===bag
  submit.disabled=!ok
  submit.textContent=ok?'Vender · '+price(n):'Vender leña'
  status(ok?hint:'Elige entre 1 y '+bag+'.',!ok)
 }
 input.oninput=show
 less.onclick=()=>{input.stepDown();show()}
 more.onclick=()=>{input.stepUp();show()}
 all.onclick=()=>{input.value=bag;show()}
 pick('[data-back]').onclick=()=>finish()
 form.onsubmit=e=>{
  e.preventDefault()
  if(input.validity.valid)run('sell',input.valueAsNumber)
 }
 show()
}
