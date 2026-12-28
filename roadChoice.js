import {atBonanza} from './shared/n322.js'
import {TITLE} from './shared/fishing.js'
import {monteroFishingNotice} from './shared/montero.js'
import {missingTackle} from './shared/tackle.js'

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
 const [cubillo,lake,cancel]=panel.querySelectorAll('button')
 function close(play=true){
  if(!panel.open)return
  panel.close()
  if(play)resume()
 }
 function choose(to){
  if(!panel.open)return
  close()
  if(atBonanza(p))travel(to)
 }
 cubillo.onclick=()=>choose('cubillo')
 lake.onclick=()=>choose('lake')
 cancel.onclick=()=>close()
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.onkeydown=e=>{
  e.stopPropagation()
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Digit1'||e.code==='Digit2')return (e.code==='Digit1'?cubillo:lake).click()
  if(!['ArrowDown','ArrowUp'].includes(e.code))return
  e.preventDefault()
  const buttons=[cubillo,lake,cancel].filter(b=>!b.disabled)
  buttons[(buttons.indexOf(document.activeElement)+(e.code==='ArrowDown'?1:-1)+buttons.length)%buttons.length].focus()
 }
 function open(){
  if(panel.open||!atBonanza(p))return
  const locked=!p.fishingDone?'Completa «'+TITLE+'» en la charca de Angelón.':monteroFishingNotice(p.vehicle,'lake')
  lake.disabled=!!locked
  lake.querySelector('span').textContent=locked||missingTackle(p)||'Playeta, pesca e hidropedales'
  enter()
  panel.showModal()
  cubillo.focus()
 }
 return {open,close}
}
