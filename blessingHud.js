import {blessingTime} from './shared/blessing.js'

// Ocupa el hueco del arma. El reloj usa la misma fecha de fin que las
// acciones y continúa aunque el jugador abra el mapa o pierda el foco.
export function createBlessingHud(){
 const hud=document.getElementById('hud')
 const badge=document.createElement('div')
 badge.id='blessing'
 badge.hidden=true
 badge.innerHTML=`<svg viewBox="0 0 32 36" aria-hidden="true">
  <ellipse cx="16" cy="5" rx="12" ry="3.5"/>
  <path d="M16 13v19M9 19h14" stroke-width="4"/>
 </svg><div>Bendecido<small>Sin atacar ni conducir</small></div><time></time>`
 hud.append(badge)
 const time=badge.lastElementChild
 let last
 function paint(ms,visible){
  const active=ms>0&&visible
  if(active===badge.hidden){
   badge.hidden=!active
   document.body.classList.toggle('blessed',active)
  }
  const seconds=Math.ceil(ms/1000)
  if(active&&last!==seconds){
   time.textContent=blessingTime(ms)
   last=seconds
  }
 }
 return {paint}
}
