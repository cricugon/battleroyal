import {henArt} from './henArt.js'
import {reportThreshold,reportWindowHours,reportBanHours} from './shared/reportRules.js'

const key='robledo-guia-misiones-v1'
const guestReceipt=key+':pendiente'
let readAsGuest=false

function showNotice(id,content,actions='<button class="primary" autofocus>Entendido</button>'){
 const dialog=document.createElement('dialog')
 dialog.id=id
 dialog.setAttribute('aria-labelledby','noticeMode noticeTitle')
 dialog.setAttribute('aria-describedby','noticeReward noticeRisk')
 dialog.innerHTML=`<form method="dialog">${content}${actions}</form>`
 // En Individual, Intro y Escape también controlan el juego de fondo.
 dialog.onkeydown=dialog.onkeyup=e=>e.stopPropagation()
 document.body.append(dialog)
 return new Promise(resolve=>{
  dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue)}
  dialog.showModal()
  dialog.scrollTop=0
 })
}

// Si la escritura falla, se reintenta en el siguiente inicio sin bloquear el juego.
function remember(user,path){
 fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({userId:user.id}),keepalive:true}).catch(()=>{})
}

async function accountNotice(user,id,key,path,content){
 const field=id+'Seen'
 if(!user||user[field])return
 const localKey=key+':'+user.id
 let seen=false
 try{seen=localStorage.getItem(localKey)==='1'}catch{}
 if(!seen){
  if(typeof content==='function')await new Promise(content)
  else await showNotice(id,content)
  try{localStorage.setItem(localKey,'1')}catch{}
 }
 user[field]=true
 remember(user,path)
}

export function updateNotice(user){
 return accountNotice(user,'updateNotice','robledo-actualizaciones-v1','update-notice',`
   <div id="noticeMode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.2 7M3 5v6h6M12 7v5l3 2"/></svg> Actualizaciones</div>
   <h2 id="noticeTitle">Cuando veas el aviso de reinicio</h2>
   <p id="noticeReward">Añadimos mejoras y misiones a menudo. Si ves el aviso, <strong>espera para empezar una misión</strong>. El reinicio puede interrumpirla.</p>
   <p id="noticeRisk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6V5a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1M4 20V10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM8 14h8m-2 0v3"/></svg>
    <span>En Todos contra todos vuelves al mismo sitio si sigues con vida. Guardamos tu progreso, mochila, vehículos de uso libre y carga. Los plazos siguen corriendo. <strong>Cambiar de modo</strong> conserva la mochila. <strong>Salir</strong> la vacía.</span>
   </p>`)
}

// Completar cada aviso, incluida la guía opcional, antes de abrir el siguiente.
export async function lobbyNotices(user,openGuide,showSalesIntro){
 await missionNotice(user,openGuide)
 if(!user)return
 await updateNotice(user)
 const hours=n=>n+' '+(n===1?'hora':'horas')
 await accountNotice(user,'reportNotice','robledo-convivencia-v1','report-notice',`
  <div id="noticeMode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3.5 5.5V11c0 5 4 9 8.5 11 4.5-2 8.5-6 8.5-11V5.5Z M8.5 11.5l2.5 2.6 4.8-5.3"/></svg>Convivencia</div>
  <h2 id="noticeTitle">Cómo reportar a un jugador</h2>
  <div id="noticeReward">
   <p>En la lista de <strong>jugadores en línea</strong>, pulsa la bandera de <strong>Reportar</strong>. Comprueba el nombre y confirma con <strong>Enviar reporte</strong>.</p>
   <div class="noticeRule">
    <p>Si <strong>${reportThreshold} jugadores distintos</strong> reportan a la misma persona en <strong>menos de ${hours(reportWindowHours)}</strong>, el servidor la expulsa.</p>
    <p>Su cuenta y su IP quedan bloqueadas durante <strong>${hours(reportBanHours)}</strong>. Hasta entonces, ninguna otra cuenta podrá entrar desde esa IP.</p>
   </div>
  </div>
  <p id="noticeRisk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3m0 1q4-3 8-1t7 0v10q-3 2-7 0t-8 1"/></svg>
   <span>Usa los reportes para denunciar acoso, insultos o trampas. No reportes por pique.</span>
  </p>`)
 await accountNotice(user,'rentNotice','robledo-rento-v1','rent-notice',`
  <div id="noticeMode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 18v-6a9 9 0 0 1 9-9q0 9-9 9M12 15Q3 15 3 6q9 0 9 9M2 21q10-6 20 0"/></svg>Todos contra todos</div>
  <h2 id="noticeTitle">Parcelas a rento en la Vega y la Nava</h2>
  <div id="noticeReward">
   <p>Ofrece tierras o alquila sin límite en el <strong>tablón del Ayuntamiento</strong>. El dueño fija un porcentaje de cada venta de la cosecha y puede añadir una cuota cada <strong>24 horas</strong>.</p>
   <div class="noticeRule">
    <p>La cuota se cobra incluso sin conexión. Si te falta saldo, quedas en negativo. Si vuelve a faltarte en el siguiente cobro, <strong>pierdes el rento y los cultivos</strong>.</p>
    <p>Si el dueño cancela, debe pagarte la semilla más una parte del precio de venta según el avance del cultivo.</p>
   </div>
  </div>
  <p id="noticeRisk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h18v13H3zM7 16v5m10-5v5M12 7v.1m0 3v2"/></svg>
   <span>Consulta las guías completas a pie en los carteles de entrada de ambas zonas.</span>
  </p>`)
 if(showSalesIntro)await accountNotice(user,'salesIntro','robledo-ventas-bar-v1','sales-intro',showSalesIntro)
}

export async function missionNotice(user,openGuide){
 // Si leyó la invitación en Individual y vuelve a la portada en esta
 // pestaña, la lectura corresponde solo a la primera cuenta que entre.
 let seenHere=false
 if(user){
  seenHere=readAsGuest
  readAsGuest=false
  try{
   seenHere ||= sessionStorage.getItem(guestReceipt)==='1'
   sessionStorage.removeItem(guestReceipt)
  }catch{}
 }
 if(user?.missionGuideSeen)return
 const localKey=user?key+':'+user.id:key
 let seen=false,action
 try{seen=localStorage.getItem(localKey)==='1'}catch{}
 if(!seen){
  if(!seenHere)action=await showNotice('missionNotice',`
   <header>
    ${henArt}
    <div id="noticeMode">Todos contra todos</div>
    <h2 id="noticeTitle">Sigue la historia<br> de Robledo</h2>
   </header>
   <div id="noticeReward">
    <p>En Individual te pierdes muchas misiones y actividades. Prueba <strong>Todos contra todos</strong> y gana monedas y experiencia mientras avanzas.</p>
    <p>Cultiva huertas en la Vega, conduce un tractor en la Nava y cría gallinas y cerdos. También puedes pescar, capturar cangrejos, cazar, fabricar muebles y competir en karts.</p>
    <p>Para desbloquearlo todo, <strong>completa cada misión al menos una vez en Todos contra todos</strong>. Algunas solo aparecen al completar otras.</p>
    <p class="noticeGuide">Abre <strong>Misiones</strong> en el menú de inicio para ver la lista completa con los requisitos, premios y desbloqueos de cada misión.</p>
   </div>
   <p id="noticeRisk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z M12 9v5m0 3v.1"/></svg>
    <span>Otros jugadores pueden atacarte durante las misiones.</span>
   </p>`,`<footer>
    <button autofocus>Continuar</button>
    <button class="primary" value="missions" aria-haspopup="dialog">Ver misiones<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3m0 1q4-3 8-1t7 0v10q-3 2-7 0t-8 1"/></svg></button>
   </footer>`)
  if(!user){
   try{sessionStorage.setItem(guestReceipt,'1')}catch{readAsGuest=true}
  }
  try{localStorage.setItem(localKey,'1')}catch{}
 }
 if(user){
  user.missionGuideSeen=true
  remember(user,'mission-guide-notice')
 }
 if(action==='missions'){
  const guide=openGuide()
  // La consulta de la guía debe terminar antes de entrar al juego o mostrar el aviso de reinicio.
  await new Promise(resolve=>guide.addEventListener('close',resolve,{once:true}))
 }
}
