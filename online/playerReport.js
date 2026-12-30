import {reportBanHours,reportThreshold,reportWindowHours} from '../shared/reportRules.js'
import {navigate} from '../gamepadMenu.js'

let active

// Si empieza la partida, el diálogo de la cola no debe bloquear los controles.
export function closePlayerReport(host){
 if(active?.host===host)active.close()
}

export function reportButton(player,userId,withText=false){
 if(!userId||!player?.id||player.id===userId)return null
 const {id:targetId,name}=player
 const button=document.createElement('button')
 button.type='button'
 button.className='reportPlayer'
 button.dataset.id=targetId
 button.title='Reportar a '+name
 button.setAttribute('aria-label',button.title)
 button.setAttribute('aria-haspopup','dialog')
 button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4q4-2 8 0t7 0v10q-3 2-7 0t-8 0"/></svg>'
 if(withText)button.append('Reportar')
 button.onclick=()=>confirmReport(button.closest('#scores,#duelQueue,#raceQueue'),userId,targetId,name)
 return button
}

function confirmReport(host,userId,targetId,name){
 if(!host||active)return
 // La lista puede cambiar de orden o incluso perder al jugador durante la confirmación.
 const dialog=document.createElement('dialog')
 active={host,close}
 dialog.id='playerReport'
 dialog.setAttribute('aria-labelledby','reportTitle')
 dialog.setAttribute('aria-describedby','reportInfo')
 dialog.innerHTML=`
  <h2 id="reportTitle">¿Reportar a <bdi></bdi>?</h2>
  <p id="reportInfo">Si ${reportThreshold} jugadores distintos lo reportan en menos de ${reportWindowHours} hora, el servidor lo expulsa y bloquea su cuenta y su IP durante ${reportBanHours} horas. Tu reporte solo cuenta una vez por hora.</p>
  <p role="status"></p>
  <div><button autofocus>Cancelar</button><button>Enviar reporte</button></div>`
 dialog.querySelector('bdi').textContent=name
 const [cancel,send]=dialog.querySelectorAll('button')
 const status=dialog.querySelector('[role=status]')
 dialog.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   navigate(dialog,e.key==='ArrowRight'?'east':'west')
  }
  if(e.repeat&&(e.code==='Enter'||e.code==='Space'))e.preventDefault()
 }
 function close(){
  active=null
  dialog.onclose=null
  dialog.close()
  dialog.remove()
  // El refresco de la lista puede haber sustituido el botón que tenía el foco.
  if(document.activeElement===document.body&&host.getClientRects().length){
   const next=[...host.querySelectorAll('.reportPlayer')].find(el=>el.dataset.id===targetId&&el.getClientRects().length)
    ||host.querySelector('.close,#duelList,#raceLeave')
   next?.focus({preventScroll:true})
  }
 }
 dialog.oncancel=e=>{e.preventDefault();close()}
 dialog.onclose=cancel.onclick=close
 send.onclick=async()=>{
  if(send.disabled)return
  send.disabled=true
  cancel.textContent='Cerrar'
  cancel.focus()
  status.textContent='Enviando reporte…'
  try{
   const response=await fetch('/api/report',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({targetId,userId}),
    signal:AbortSignal.timeout?.(12000)
   })
   const result=await response.json()
   if(response.ok&&(result.ok||result.duplicate)){
    status.textContent=result.duplicate?'Ya has reportado a este jugador en la última hora. Tu reporte anterior sigue contando.':'Reporte enviado.'
    send.hidden=true
    return
   }
   status.textContent=result.error||'No se pudo enviar el reporte.'
  }catch{
   status.textContent='No se pudo confirmar el envío. Comprueba tu conexión e inténtalo de nuevo.'
  }
  send.textContent='Reintentar'
  send.disabled=false
 }
 document.body.append(dialog)
 dialog.showModal()
}
