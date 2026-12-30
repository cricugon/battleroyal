import {pigArt} from './pigArt.js'
import {pigTasks} from './shared/josua.js'
import {areaLabel} from './shared/pigVisit.js'
import {PEN_PRICE,PIG_PRICE,PIG_LIMIT,PIG_AREA,CARE_DONE} from './shared/pigCare.js'

const money=n=>n.toLocaleString('es-ES',{useGrouping:'always'})+' monedas'
export function pigShop(offer,p,{panel,request,finish,status,active,refresh}){
 const body=panel(offer?'Un corral para ti':'Mis gorrinos','La Nava · Josua')
 body.className='pigShop'
 body.closest('dialog').querySelector('[data-help]').hidden=true
 const one=q=>body.querySelector(q)
 let busy=false
 function render(farm,coins,note,error){
  const count=farm?.count??0,space=PIG_LIMIT-count
  const unfinished=farm&&count&&farm.mask!==CARE_DONE
  const total=areaLabel(PIG_AREA*count)
  const warning=farm?.missed===3?'¡Atiéndelos hoy! Llevan tres días enteros sin cuidados.':
   farm?.missed?'Días completos sin atenderlos · '+farm.missed:
   count?unfinished?'Completa las cuatro faenas antes de medianoche.':'Ya están atendidos. Vuelve mañana.':'Compra los animales que quieras criar.'
  body.innerHTML=`
   <div class="pgIntro">${pigArt}<div>
   <small>${offer?'Pago único':'Corral '+farm.id+' · '+count+' de '+PIG_LIMIT}</small>
   <h3>${offer?money(PEN_PRICE):total+' al día'}</h3>
   <p>${offer?'Para hasta 20 gorrinos. Cada uno se compra aparte por 500 monedas.':'Purín en tus reservas · '+areaLabel(farm.stock)}</p>
   </div></div>
   ${offer?`<p>Josua pone el pienso, el agua y los útiles. Tú haces las cuatro faenas y recibes purín para <b>0,2 ha por gorrino</b> ese día.</p>`:
    `<p class="${farm.missed?'pgWarning':''}">${warning}</p>`}
   <div class="pgTasks">${pigTasks.map(({label},i)=>{
    const done=farm?.mask&(1<<i)
    return '<span class="'+(done?'done':'')+'"><i>'+(done?'✓':i+1)+'</i>'+label+'</span>'
   }).join('')}</div>
   ${offer?`<p class="pgWarning">Sin cuidados no hay purín. Tras cuatro días completos seguidos sin atenderlos, mueren.</p>
    <div class="pgRow"><button data-decline>Ahora no</button><button class="vgPrimary" data-accept>Comprar · 3.000</button></div>`:
    space?`<div class="pgRow"><b>500 por gorrino</b>
    <div class="pgStepper"><button aria-label="Quitar uno" data-minus>−</button><strong aria-live="polite"></strong><button aria-label="Añadir uno" data-plus>+</button></div>
    <button data-max>Máximo</button></div>
    <button class="vgPrimary" data-buy></button>`:'<button data-back class="vgPrimary">Corral completo · Volver</button>'}`
  if(offer){
   one('[data-decline]').onclick=()=>submit('decline')
   one('[data-accept]').onclick=()=>submit('accept')
  }else if(space){
   let quantity=1
   const buy=one('[data-buy]'),plus=one('[data-plus]'),minus=one('[data-minus]'),max=one('[data-max]')
   function select(n){
    quantity=Math.max(1,Math.min(space,n))
    one('.pgStepper strong').textContent=quantity
    minus.disabled=quantity===1
    plus.disabled=quantity===space
    max.disabled=quantity===space
    buy.textContent='Comprar '+quantity+(quantity===1?' gorrino':' gorrinos')+' · '+money(PIG_PRICE*quantity)
    buy.disabled=PIG_PRICE*quantity>coins
   }
   minus.onclick=()=>select(quantity-1)
   plus.onclick=()=>select(quantity+1)
   max.onclick=()=>select(Math.min(space,Math.floor(coins/PIG_PRICE)))
   buy.onclick=()=>submit('buy',{quantity,rev:farm.rev})
   select(1)
  }else one('[data-back]').onclick=()=>finish()
  const hint=offer?'Si lo dejas para otro día, podrás repetir la lección.':!space?'Ya tienes los 20 gorrinos.':
   coins<PIG_PRICE?'Te faltan monedas para comprar otro gorrino.':
   farm.mask?'Al ampliar el lote, repite las faenas. Solo producen los nuevos.':'El agua y el pienso son gratis.'
  status('Saldo · '+money(coins)+'   ·   '+(note||hint),error)
 }
 async function submit(op,args={}){
  if(busy)return
  body.inert=busy=true
  status(op==='info'?'Consultando tu corral…':'Confirmando con Josua…')
  try{
   const r=await request({type:'pigTrade',op,...args})
   if(r.farm)refresh(r.farm)
   if(!active())return
   if(r.declined||op==='accept'&&r.farm)return finish()
   if(r.error&&!r.farm)return status(r.error,true)
   if(!r.farm)return status('Vuelve a hablar con Josua para consultar tu corral.',true)
   render(r.farm,r.coins,r.error||(op==='buy'?'Compra hecha. Ve al corral '+r.farm.id+' para atenderlos.':''),!!r.error)
  }catch{if(active())status('Sin respuesta. Vuelve a consultar a Josua antes de repetir.',true)}
  finally{body.inert=busy=false}
 }
 if(offer)render(null,p.wallet??0)
 else submit('info')
}
