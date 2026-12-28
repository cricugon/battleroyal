import {maxRacers,raceLaps,racePrizes} from '../shared/kartGrid.js'
import {coinIcon} from './coinIcon.js'

// Croquis de Correos, Huertas y Mayor. La portada no necesita cargar la física ni el mapa 3D.
const town=`<svg class="rqMap" viewBox="-58 -14 250 235" aria-label="Circuito urbano de Robledo, con salida en la fuente" role="img">
 <path d="M98 206L103 169Q103 162 106 154L110 140L115 98L123 44Q125 36 118 34L106 30Q100 27 96 21L85 3Q82 -2 78 1L70 10L45 31L28 52Q24 58 22 64L1 98Q-3 105 3 114L27 140L64 181L90 207Q97 215 98 206Z"/>
 <path d="m108 115 7-7 6 9M12 61l2 11 11-2m24 98 11 1-1-11"/>
 <circle cx="98" cy="206" r="6"/>
 <text x="114" y="211">META</text><text x="126" y="96">Correos</text>
 <text x="-28" y="35">Huertas</text><text x="-14" y="159">Mayor</text>
</svg>`

function createQueue(leave,start){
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
   <button id="raceStart" disabled>Empezar carrera</button>
  </footer>`
 document.body.append(queue)
 const launch=queue.querySelector('#raceStart'),info=queue.querySelector('footer p')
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
  if(ready&&document.activeElement!==queue.querySelector('#raceLeave'))launch.focus({preventScroll:true})
 }
 function notice(message){
  info.textContent=message
  launch.disabled=!ready
 }
 return {update,notice,close(){queue.close();queue.remove()}}
}

// Mantener el socket autenticado mientras se descarga el juego y hasta la salida.
export async function waitForRace(socket){
 let view,load,failed,disconnected
 try{
  return await new Promise((resolve,reject)=>{
   failed=reason=>reject(new Error(reason?.message||reason))
   disconnected=()=>failed('Se ha perdido la conexión con la cola de la carrera.')
   view=createQueue(()=>{socket.emit('leave');resolve(null)},()=>socket.emit('race:start'))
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
