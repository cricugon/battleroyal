import {coinIcon} from './online/coinIcon.js'

const key='robledo-misiones-monedas-v1'
let readAsGuest=false

function showNotice(id,content){
 const dialog=document.createElement('dialog')
 dialog.id=id
 dialog.setAttribute('aria-labelledby','noticeMode noticeTitle')
 dialog.setAttribute('aria-describedby','noticeReward noticeRisk')
 dialog.innerHTML=`
  <form method="dialog">
   ${content}
   <button class="primary" autofocus>Entendido</button>
  </form>`
 // En Individual, Intro y Escape también controlan el juego de fondo.
 dialog.onkeydown=e=>e.stopPropagation()
 document.body.append(dialog)
 return new Promise(resolve=>{
  dialog.onclose=()=>{dialog.remove();resolve()}
  dialog.showModal()
  dialog.scrollTop=0
 })
}

// Si la escritura falla, se reintenta en el siguiente inicio sin bloquear el juego.
function remember(user,path){
 fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({userId:user.id}),keepalive:true}).catch(()=>{})
}

export async function updateNotice(user){
 if(!user||user.updateNoticeSeen)return
 const localKey='robledo-actualizaciones-v1:'+user.id
 let seen=false
 try{seen=localStorage.getItem(localKey)==='1'}catch{}
 if(!seen){
  await showNotice('updateNotice',`
   <div id="noticeMode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.2 7M3 5v6h6M12 7v5l3 2"/></svg> Actualizaciones</div>
   <h2 id="noticeTitle">Cuando veas el aviso de reinicio</h2>
   <p id="noticeReward">Actualizamos el servidor a menudo con mejoras y nuevas misiones. Si ves el aviso arriba, <strong>espera para empezar una misión</strong>. El reinicio puede desconectarte a mitad de partida.</p>
   <p id="noticeRisk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6V5a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1M4 20V10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM8 14h8m-2 0v3"/></svg>
    <span><strong>Conservas la mochila y el progreso guardado.</strong> En Todos contra todos vuelves al mismo sitio si sigues con vida. <strong>Cambiar de modo</strong> conserva la carga. Si pulsas <strong>Salir</strong>, la pierdes.</span>
   </p>`)
  try{localStorage.setItem(localKey,'1')}catch{}
 }
 user.updateNoticeSeen=true
 remember(user,'update-notice')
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
  if(!seenHere)await showNotice('missionNotice',`
   <div id="noticeMode">${coinIcon} Todos contra todos</div>
   <h2 id="noticeTitle">Gana monedas con las misiones</h2>
   <p id="noticeReward">En <strong>Todos contra todos</strong> puedes hacer las mismas misiones que en Individual y, además, ganar monedas como recompensa. Úsalas para conseguir mejoras y comprar en las tiendas del juego.</p>
   <p id="noticeRisk"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z M12 9v5m0 3v.1"/></svg>
    <span>Compartes el servidor con otros jugadores. <strong>Pueden atacarte</strong> mientras haces las misiones.</span>
   </p>`)
  readAsGuest=!user
  try{localStorage.setItem(localKey,'1')}catch{}
 }
 if(user)remember(user,'mission-notice')
}
