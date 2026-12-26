import {coinIcon} from './online/coinIcon.js'

const key='robledo-misiones-monedas-v1'
let readAsGuest=false

function showNotice(){
 const dialog=document.createElement('dialog')
 dialog.id='missionNotice'
 dialog.setAttribute('aria-labelledby','noticeMode noticeTitle')
 dialog.setAttribute('aria-describedby','noticeReward noticeRisk')
 dialog.innerHTML=`
  <form method="dialog">
   <div id="noticeMode">${coinIcon} Todos contra todos</div>
   <h2 id="noticeTitle">Gana monedas con las misiones</h2>
   <p id="noticeReward">En <strong>Todos contra todos</strong> puedes hacer las mismas misiones que en Individual y, además, ganar monedas como recompensa. Úsalas para conseguir mejoras y comprar en las tiendas del juego.</p>
   <p id="noticeRisk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z M12 9v5m0 3v.1"/></svg>
    <span>Compartes el servidor con otros jugadores. <strong>Pueden atacarte</strong> mientras haces las misiones.</span>
   </p>
   <button class="primary" autofocus>Entendido</button>
  </form>`
 // En Individual, Intro y Escape también controlan el juego de fondo.
 dialog.onkeydown=e=>e.stopPropagation()
 document.body.append(dialog)
 return new Promise(resolve=>{
  dialog.onclose=()=>{dialog.remove();resolve()}
  dialog.showModal()
 })
}

export async function missionNotice(user){
 // Si acaba de leerlo en la portada, conservar esa lectura al iniciar
 // sesión. Una segunda cuenta en el mismo navegador tiene su propio aviso.
 const seenHere=readAsGuest
 readAsGuest=false
 if(user?.missionNoticeSeen)return
 const localKey=user?key+':'+user.id:key
 let seen=false
 try{seen=localStorage.getItem(localKey)==='1'}catch{}
 if(!seen){
  if(!seenHere)await showNotice()
  readAsGuest=!user
  try{localStorage.setItem(localKey,'1')}catch{}
 }
 if(user){
  // El acceso al juego no depende de la escritura. Si falla, el siguiente
  // inicio en este navegador vuelve a sincronizar la lectura con la cuenta.
  fetch('/api/mission-notice',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({userId:user.id}),keepalive:true}).catch(()=>{})
 }
}
