import {atBonanza} from './shared/n322.js'
import {TITLE} from './shared/fishing.js'
import {monteroFishingNotice} from './shared/montero.js'
import {missingTackle} from './shared/tackle.js'
import {atQuarryGate} from './shared/quarry.js'

// El aviso en carretera no frena el vehículo. Solo abrimos la elección
// al confirmar y el viaje se valida de nuevo con la posición actual.
export function roadChoice(p,enter,resume,travel){
 const panel=document.createElement('dialog')
 panel.id='n322Choice'
 panel.setAttribute('aria-labelledby','n322Destination')
 panel.innerHTML=`<small>Venta Bonanza · N-322</small><h2 id="n322Destination">¿Adónde quieres ir?</h2>
  <button data-to="cubillo"><kbd>1</kbd><b>El Cubillo</b><span>Hostal La Vega y Taller García González</span></button>
  <button data-to="lake"><kbd>2</kbd><b>Laguna del Arquillo</b><span></span></button>
  <button data-close>Seguir en Robledo</button>`
 document.body.append(panel)
 const [first,second,cancel]=panel.querySelectorAll('button')
 function option(button,to,title,detail,disabled=false){
  button.dataset.to=to
  button.disabled=disabled
  button.querySelector('b').textContent=title
  button.querySelector('span').textContent=detail
 }
 function close(play=true){
  if(!panel.open)return
  panel.close()
  if(play)resume()
 }
 function choose(to){
  if(!panel.open)return
  close()
  if(to==='river'||to==='quarry'){
   if(p.quarryAccess&&atQuarryGate(p))travel(to)
  }else if(atBonanza(p))travel(to)
 }
 first.onclick=()=>choose(first.dataset.to)
 second.onclick=()=>choose(second.dataset.to)
 cancel.onclick=()=>close()
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.onkeydown=e=>{
  e.stopPropagation()
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Digit1'||e.code==='Digit2')return (e.code==='Digit1'?first:second).click()
  if(!['ArrowDown','ArrowUp'].includes(e.code))return
  e.preventDefault()
  const buttons=[first,second,cancel].filter(b=>!b.disabled)
  buttons[(buttons.indexOf(document.activeElement)+(e.code==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus()
 }
 function open(){
  if(panel.open)return
  if(p.quarryAccess&&atQuarryGate(p)){
   panel.querySelector('small').textContent='Hacia Alcaraz · N-322'
   option(first,'quarry','Cantera de El Horcajo',p.pickaxe?'Pica piedra y guárdala en tu inventario':'Compra el pico en Súper M o el estanco')
   option(second,'river','Ir al río a pescar',p.crayfishDone?'Desvío de Villanueva de la Fuente':'Completa «El rey del río» con Axel.',!p.crayfishDone)
  }else if(atBonanza(p)){
   panel.querySelector('small').textContent='Venta Bonanza · N-322'
   option(first,'cubillo','El Cubillo','Hostal La Vega y Taller García González')
   const locked=!p.fishingDone?'Completa «'+TITLE+'» en la charca de Angelón.':monteroFishingNotice(p.vehicle,'lake')
   option(second,'lake','Laguna del Arquillo',locked||missingTackle(p)||'Playeta, pesca e hidropedales',!!locked)
  }else return
  enter()
  panel.showModal()
  first.focus()
 }
 return {open,close}
}
