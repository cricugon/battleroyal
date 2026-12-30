import {maxRacers,raceLaps,racePrizes} from '../shared/kartGrid.js'
import {coinIcon} from './coinIcon.js'
import {createQueueInvites,inviteLabel} from './queueInvites.js'
import {reportButton,closePlayerReport} from './playerReport.js'

// Croquis a escala de tracks.town (x, z + 1045) sin cargar la física ni el mapa 3D en la portada.
const town=`<svg class="rqMap" viewBox="-134 -10 328 232" role="img"
 aria-label="Salida en la fuente. Correos, avenida del Ayuntamiento, Huertas, Barcelona, rotonda de la plaza por la derecha, Zapateros y subida por Mayor hasta la fuente.">
 <path d="M98 206L103 169Q103 162 106 154L110 140L115 98L123 44Q125 36 118 34L106 30Q100 27 96 21L85 3Q82 -2 78 1L70 10L45 31L28 52Q24 58 22 64L1 98Q-1 104 -6 106L-41 117Q-48 119 -43 125L-41 127L-34 144Q-33 148 -40 155A6.5 6.5 0 0 0 -35 165.5Q-28 165 -21 164L-8 160L10 148L22 142Q26 139 30 144L60 177L67 181L90 207Q97 215 98 206Z"/>
 <path d="M105 114L113 107L119 116M17 59L20 69L30 66M-19 103L-24 112L-15 117M-47 132L-37 137L-33 127M-1 146L9 149L6 159M52 178L63 179L64 168"/>
 <circle cx="98" cy="206" r="6"/>
 <circle cx="-35.2" cy="159.2" r="2.5"/>
 <text x="112" y="211">META</text><text x="126" y="96">Correos</text>
 <text x="17" y="49" text-anchor="end">Huertas</text><text x="-54" y="135" text-anchor="end">Barcelona</text>
 <text x="-59" y="189">Plaza</text><text x="-4" y="128">Zapateros</text>
 <text x="3" y="195">Mayor</text>
</svg>`

function createQueue(socket,leave,start){
 const queue=document.createElement('dialog')
 queue.id='raceQueue'
 queue.setAttribute('aria-labelledby','raceTitle')
 queue.innerHTML=`
  <header>
   <div class="duelTag">Circuito de Robledo</div>
   <h2 id="raceTitle" tabindex="-1" autofocus>Carrera de karts</h2>
   <p>${raceLaps} vueltas <span>·</span> De 2 a ${maxRacers} pilotos</p>
   ${town}
   <div class="rqPodium">
    <h3>Premios <small></small></h3>
    <div>${[1,2,3].map(n=>`<span>${n}.º ${coinIcon}<b></b></span>`).join('')}</div>
   </div>
  </header>
  <section>
   <h3>Pilotos en cola <span id="raceCount"></span></h3>
   <ol id="raceList">${Array.from({length:maxRacers},(_,i)=>`<li><em>0${i+1}</em><b dir="auto"></b><small>Tú</small><strong>Admin</strong></li>`).join('')}</ol>
  </section>
  <footer>
   <p role="status"></p>
   <button id="raceLeave">Salir de la cola</button>
   <button id="raceInvite" aria-haspopup="dialog">${inviteLabel}</button>
   <button id="raceStart" disabled>Empezar carrera</button>
  </footer>`
 document.body.append(queue)
 const launch=queue.querySelector('#raceStart'),info=queue.querySelector('footer p')
 const invite=queue.querySelector('#raceInvite'),invites=createQueueInvites(socket)
 invite.onclick=()=>invites.open('race')
 const places=queue.querySelectorAll('li'),prizes=queue.querySelectorAll('.rqPodium b')
 let ready=false
 queue.oncancel=e=>{e.preventDefault();leave()}
 queue.querySelector('#raceLeave').onclick=leave
 launch.onclick=()=>{
  launch.disabled=true
  info.textContent='Preparando la salida…'
  start()
 }
 function update({myId,players,admin}){
  const n=players.length,host=admin===myId
  queue.querySelector('#raceCount').textContent=n+' / '+maxRacers
  places.forEach((seat,i)=>{
   const p=players[i]
   seat.classList.toggle('rqFree',!p)
   seat.classList.toggle('rqYou',p?.id===myId)
   seat.querySelector('b').textContent=p?.name??'Libre'
   seat.querySelector('small').hidden=p?.id!==myId
   seat.querySelector('strong').hidden=p?.id!==admin
   const previous=seat.querySelector('.reportPlayer')
   if(previous?.dataset.id!==p?.id){
    previous?.remove()
    const report=reportButton(p,myId)
    if(report)seat.append(report)
   }
  })
  const amounts=racePrizes(Math.max(2,n))
  queue.querySelector('.rqPodium small').textContent=n<2?'Con 2 pilotos':'Con '+n+' pilotos'
  prizes.forEach((value,i)=>{value.textContent=amounts[i]??'—'})
  info.textContent=n<2?'Falta otro piloto para poder empezar.':host?'Tú decides cuándo dar la salida.':'El administrador dará la salida.'
  ready=host&&n>=2
  launch.hidden=!host
  launch.disabled=!ready
  if(!queue.open){
   document.body.classList.remove('loading')
   queue.showModal()
  }
  if(ready&&!invites.visible&&document.activeElement===queue.querySelector('#raceTitle'))launch.focus({preventScroll:true})
 }
 function notice(message){
  info.textContent=message
  launch.disabled=!ready
 }
 return {update,notice,close(){closePlayerReport(queue);invites.close();queue.close();queue.remove()}}
}

// Mantener el socket autenticado mientras se descarga el juego y hasta la salida.
export async function waitForRace(socket){
 let view,load,failed,disconnected
 try{
  return await new Promise((resolve,reject)=>{
   failed=reason=>reject(new Error(reason?.message||reason))
   disconnected=()=>failed('Se ha perdido la conexión con la cola de la carrera.')
   view=createQueue(socket,()=>{socket.emit('leave');resolve(null)},()=>socket.emit('race:start'))
   function preload(){
    return load??=import('./game.js').catch(()=>failed('No se pudo cargar el circuito. Vuelve a intentarlo.'))
   }
   socket.on('race:queue',data=>{view.update(data);preload()})
   socket.on('race:notice',view.notice)
   socket.once('connect_error',failed)
   socket.once('end',failed)
   socket.once('disconnect',disconnected)
   socket.once('race:prepare',async()=>{
    document.getElementById('message').textContent='Preparando la parrilla de salida…'
    document.body.classList.add('loading')
    view.close()
    resolve((await preload())?.circuit)
   })
   socket.connect()
  })
 }finally{
  socket.off('race:queue')
  socket.off('race:notice')
  socket.off('race:prepare')
  socket.off('connect_error',failed)
  socket.off('end',failed)
  socket.off('disconnect',disconnected)
  view?.close()
 }
}
