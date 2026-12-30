import {woodPrice} from './shared/woodBuyer.js'
import {woodRate} from './shared/woodSale.js'

export function woodOfferPanel(body,wood,{request,status,finish,active}){
 const {logs=0,rev}=wood??{}
 body.className='woodOffer'
 body.innerHTML=`<p><b>${logs} ${logs===1?'tronco':'troncos'}</b> disponibles · ${woodRate}</p>
 <form>
  <div>
   <button type="button" data-less aria-label="Quitar un tronco">−</button>
   <input type="number" aria-label="Troncos para vender" inputmode="numeric" min="1" max="${logs}" value="1" required>
   <button type="button" data-more aria-label="Añadir un tronco">+</button>
   <button type="button" data-all>Todo</button>
  </div>
  <button type="button" data-back>Cancelar</button>
  <button type="submit" class="vgPrimary"></button>
 </form>`
 const form=body.querySelector('form')
 if(!logs){
  form.remove()
  status('No llevas leña. Puedes traerla de las choperas de la Vega o sacarla de tus muebles.')
  return
 }
 const pick=s=>form.querySelector(s)
 const input=pick('input'),submit=pick('[type=submit]')
 const less=pick('[data-less]'),more=pick('[data-more]'),all=pick('[data-all]')
 let busy=false
 function show(){
  const n=input.valueAsNumber,ok=input.validity.valid
  less.disabled=busy||!ok||n<=1
  more.disabled=all.disabled=busy||n===logs
  submit.disabled=busy||!ok
  const amount=n*woodPrice
  submit.textContent=ok?'Vender · +'+amount+(amount===1?' moneda':' monedas'):'Vender'
  status(busy?'Contando los troncos…':ok?'Solo vendes la leña que llevas encima.':'Elige entre 1 y '+logs+'.',!ok)
 }
 input.oninput=show
 less.onclick=()=>{input.stepDown();show()}
 more.onclick=()=>{input.value=Math.min(logs,(input.valueAsNumber||0)+1);show()}
 all.onclick=()=>{input.value=logs;show()}
 pick('[data-back]').onclick=()=>finish()
 form.onsubmit=async e=>{
  e.preventDefault()
  if(busy||!input.validity.valid)return
  const count=input.valueAsNumber
  busy=true
  show()
  input.disabled=true
  try{
   const r=await request({type:'woodSale',op:'sell',count,rev})
   if(!active())return
   if(!r.error)return finish()
   status(r.error,true)
  }catch{if(active())status('Revisa la leña y el extracto antes de volver a vender.',true)}
 }
 show()
}
