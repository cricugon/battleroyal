import {MAX_PLAYERS} from '../shared/catalog.js'
import {coinBreakdown,medalText} from '../shared/duelAwards.js'
import {portrait} from './portrait.js'
import {showReward} from './reward.js'
import {coinIcon} from './coinIcon.js'
import {experienceSummary} from './experience.js'
import {createQueueInvites,inviteLabel} from './queueInvites.js'
import {reportButton,closePlayerReport} from './playerReport.js'

const by=id=>document.getElementById(id)
const teams={blue:'Azul',red:'Rojo'}
const two=n=>String(n).padStart(2,'0')
const text=(el,value)=>{if(el.textContent!==String(value))el.textContent=value}
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>'
const computer=icon('<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/>')
const mobile=icon('<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18.5h2"/>')

function playerRow(p,index,myId){
 const row=document.createElement('li')
 row.innerHTML='<span class="duelPlace"></span><span class="portrait" aria-hidden="true"></span>'+
  '<span class="duelIdentity"><span><b dir="auto"></b><small>Tú</small></span><span class="duelMeta"></span></span>'
 row.querySelector('.duelPlace').textContent=index+1
 portrait(row.querySelector('.portrait'),p)
 row.querySelector('b').textContent=p.name
 row.querySelector('small').hidden=p.id!==myId
 row.classList.toggle('duelSelf',p.id===myId)
 return row
}

function waitingRow(p,index,myId,adminId){
 const row=playerRow(p,index,myId)
 const device=row.querySelector('.duelMeta')
 device.innerHTML=(p.device==='mobile'?mobile+'Móvil':computer+'PC')+' · Nv. '+(p.level??1)
 if(p.id===adminId)device.insertAdjacentHTML('beforeend','<strong>Admin</strong>')
 const status=document.createElement('span')
 status.className=p.ready?'duelReady':'duelLoading'
 status.textContent=p.ready?'Listo':'Cargando mapa'
 row.append(status)
 const report=reportButton(p,myId)
 if(report)row.append(report)
 return row
}

function resultRow(p,index,myId,withAwards){
 const row=playerRow(p,index,myId)
 row.dataset.team=p.team
 const {awards}=p
 const teamBonus=awards?' · Equipo +'+awards.team:''
 row.querySelector('.duelMeta').textContent=teams[p.team]+(p.connected===false?' · Desconectado':teamBonus)
 for(const [key,value] of [['duelKills',p.kills],['duelDeaths',p.deaths]]){
  const stat=document.createElement('span')
  stat.className=key
  stat.textContent=value
  row.append(stat)
 }
 if(withAwards){
  const total=document.createElement('span')
  total.className='duelBonus'
  if(awards){
   total.innerHTML=coinIcon
   total.append('+'+awards.total)
   total.setAttribute('aria-label',awards.total+(awards.total===1?' moneda de premio':' monedas de premio'))
  }else total.textContent='—'
  row.append(total)
 }
 if(awards?.medals.length){
  const badges=document.createElement('span')
  badges.className='duelMedals'
  for(const key of awards.medals){
   const badge=document.createElement('span')
   badge.textContent=medalText(key,p)
   badges.append(badge)
  }
  row.append(badges)
 }
 return row
}

export function createDuelUI({socket,start,leave,home}){
 document.body.insertAdjacentHTML('beforeend',`
  <section id="duelQueue" class="duelScreen" hidden aria-labelledby="duelTitle">
   <div class="duelCard">
    <header>
     <div class="duelTag">Robledo Royale · Multijugador</div>
     <h2 id="duelTitle">Duelo por equipos</h2>
     <p>Gana el equipo que consiga más bajas.</p>
     <div class="duelRules">
      <span>${icon('<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>')}10 minutos</span>
      <span>${icon('<path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-3m4-6c2-2 2-3 4-3h3m-3-3 3 3-3 3"/>')}Equipos al azar</span>
      <span>${icon('<path d="M12 2 3 6v5q1 7 9 11 8-4 9-11V6Z M8 12l3 3 5-6"/>')}Sin fuego amigo</span>
      <span>${icon('<path d="M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8C1-1 1 8 7 8M12 8c11-9 11 0 5 0"/>')}XP, caja y monedas si terminan al menos 2 por equipo</span>
      <span>${coinIcon}Recoge monedas al pasar. Si mueres, sueltas todas y una más.</span>
     </div>
     <p class="duelPerks">Sin morir · 3 bajas para UAV, 5 para ataque aéreo y 7 para soltar la jauría.</p>
    </header>
    <div class="duelBoard">
     <h3>Jugadores en cola <span id="duelCount"></span></h3>
     <ol id="duelList" aria-label="Jugadores en cola" tabindex="0"></ol>
    </div>
    <footer>
     <p id="duelHint" role="status"></p>
     <div class="duelButtons">
      <button id="duelStart" disabled>Empezar</button>
      <button id="duelInvite" aria-haspopup="dialog" hidden>${inviteLabel}</button>
      <button id="duelLeave">Salir de la cola</button>
     </div>
    </footer>
   </div>
  </section>
  <section id="duelResult" class="duelScreen" hidden aria-labelledby="duelWinner">
   <div class="duelCard">
    <header>
     <div class="duelTag">Duelo por equipos · Final</div>
     <h2 id="duelWinner"></h2>
     <div id="duelTotal">
      <span data-team="blue">Azul <b></b></span>
      <span data-team="red">Rojo <b></b></span>
     </div>
     <p class="duelSummary">
      <span id="duelPosition"></span>
      <span id="duelPayout" hidden>${coinIcon}<b></b></span>
      <span id="duelBreakdown" hidden></span>
     </p>
     <div id="duelXp" aria-live="polite"></div>
     <div id="duelReward" aria-live="polite" aria-atomic="true"></div>
    </header>
    <div class="duelBoard">
     <h3>Clasificación <span>Bajas</span><span>Muertes</span><span id="duelBonusHead" hidden>Premios</span></h3>
     <ol id="duelRanking" aria-label="Clasificación individual" tabindex="0"></ol>
    </div>
    <footer>
     <p id="duelReturn"></p>
     <button id="duelHome">Volver al menú</button>
    </footer>
   </div>
  </section>
  <div id="duelActivity" hidden>
   <div role="status" aria-atomic="true"><strong></strong><span></span></div>
   <b role="timer" aria-label="Tiempo hasta la segunda comprobación"></b>
   <small>Sin premios por inactividad</small>
  </div>`)
 const hud=by('hud')
 hud.insertAdjacentHTML('beforeend',`
  <div id="duelHud" hidden>
   <span data-team="blue"><span>Azul<small> · Tú</small></span><b id="duelBlue"></b></span>
   <span id="duelTime" role="timer" aria-label="Tiempo restante"></span>
   <span data-team="red"><b id="duelRed"></b><span>Rojo<small> · Tú</small></span></span>
  </div>`)
 const waiting=by('duelQueue'),results=by('duelResult'),board=by('duelHud')
 const blue=by('duelBlue'),red=by('duelRed'),time=by('duelTime')
 const list=by('duelList'),begin=by('duelStart'),hint=by('duelHint')
 const invites=createQueueInvites(socket)
 by('duelInvite').hidden=!socket
 by('duelInvite').onclick=()=>invites.open('duel')
 const activity=by('duelActivity'),checkTime=activity.querySelector('b')
 let timer,clearReward,activityTimer
 function resetActivity(){
  clearTimeout(activityTimer)
  activity.hidden=true
  activity.classList.remove('compact')
  delete activity.dataset.stage
 }
 function activityNotice(report){
  const previous=activity.dataset.stage
  const stage=report?.stage??(previous==='warning'?'recovered':null)
  if(!stage)return
  // The server sends a fresh countdown with each score. Keep the timer
  // outside the live region so a screen reader only announces changes.
  const title=activity.querySelector('strong'),detail=activity.querySelector('span')
  if(stage==='warning'){
   text(checkTime,report.paused?'En pausa':Math.ceil(report.remaining/1000)+' s')
   text(title,'Aviso 1 · '+(report.paused?'Inactividad':report.inactive+'/'+report.total+' inactivos'))
  }
  if(previous===stage)return
  resetActivity()
  activity.dataset.stage=stage
  checkTime.hidden=stage!=='warning'
  activity.hidden=false
  if(stage==='warning'){
   text(detail,'Si sigue así, no habrá XP, cajas ni monedas.')
  }else if(stage==='blocked'){
   text(title,'Aviso 2 · Inactividad')
   text(detail,'Nadie recibirá XP, cajas ni monedas.')
   activityTimer=setTimeout(()=>activity.classList.add('compact'),9000)
  }else{
   text(title,'Aviso retirado')
   text(detail,'Se ha recuperado la actividad.')
   activityTimer=setTimeout(resetActivity,5000)
  }
 }
 function hide(){
  closePlayerReport(waiting)
  invites.close()
  clearTimeout(timer)
  resetActivity()
  clearReward?.()
  clearReward=null
  waiting.hidden=results.hidden=board.hidden=true
  hud.classList.remove('duelActive')
 }
 function queue({players,adminId},myId){
  if(waiting.hidden){hide();waiting.hidden=false}
  const admin=myId===adminId
  const ready=players.every(p=>p.ready)
  const scroll=list.scrollTop,focus=list.contains(document.activeElement)&&document.activeElement.dataset.id
  list.replaceChildren(...players.map((p,i)=>waitingRow(p,i,myId,adminId)))
  list.scrollTop=scroll
  if(focus){
   const index=players.findIndex(p=>p.id===focus)
   const next=list.children[index]?.querySelector('.reportPlayer')||list
   next.focus({preventScroll:true})
  }
  text(by('duelCount'),players.length+' / '+MAX_PLAYERS)
  begin.hidden=!admin
  begin.disabled=!admin||players.length<2||!ready
  if(players.length<2)text(hint,'Eres el administrador. Falta otro jugador para empezar.')
  else if(!ready)text(hint,'Esperando a que todos carguen el mapa…')
  else if(admin)text(hint,'Puedes empezar ya o esperar a más jugadores.')
  else text(hint,'Todos listos. El administrador puede iniciar el duelo.')
 }
 function play(team){
  hide()
  for(const label of board.querySelectorAll('[data-team]'))label.querySelector('small').hidden=label.dataset.team!==team
  hud.classList.add('duelActive')
  board.hidden=false
 }
 function score(data){
  const seconds=Math.max(0,Math.ceil(data.remaining/1000))
  text(blue,data.blue)
  text(red,data.red)
  text(time,two(Math.floor(seconds/60))+':'+two(seconds%60))
  activityNotice(data.inactivity)
 }
 function finish(data,myId){
  hide()
  const {winner,players:ranked}=data
  const index=ranked.findIndex(p=>p.id===myId)
  const title=by('duelWinner')
  title.dataset.team=winner||''
  title.textContent=winner?'Gana el equipo '+teams[winner].toLowerCase():'Empate'
  for(const label of by('duelTotal').children)label.querySelector('b').textContent=data[label.dataset.team]
  by('duelPosition').textContent=index<0?'':'Equipo '+teams[ranked[index].team]+' · Puesto '+(index+1)+' de '+ranked.length
  const payout=by('duelPayout'),breakdown=by('duelBreakdown')
  const {coins,collected,awards}=data.reward||{}
  payout.hidden=!Number.isInteger(coins)
  if(!payout.hidden){
   text(payout.querySelector('b'),'+'+coins+(coins===1?' moneda':' monedas'))
   payout.title=coins?'Monedas añadidas a tu saldo':'Has terminado sin monedas encima'
  }
  breakdown.hidden=payout.hidden||!awards||!Number.isInteger(collected)
  if(!breakdown.hidden)text(breakdown,coinBreakdown(data.reward))
  by('duelXp').replaceChildren(...(data.reward?.xp?[experienceSummary(data.reward.xp)]:[]))
  const withAwards=ranked.some(p=>p.awards)
  by('duelBonusHead').hidden=!withAwards
  results.classList.toggle('withAwards',withAwards)
  by('duelRanking').replaceChildren(...ranked.map((p,i)=>resultRow(p,i,myId,withAwards)))
  clearReward=showReward(by('duelReward'),data,ranked[index])
  results.classList.toggle('hasReward',!!clearReward)
  results.hidden=false
  results.scrollTop=by('duelRanking').scrollTop=0
  // Use a deadline so background tab throttling cannot extend the countdown.
  const end=performance.now()+(clearReward?22000:15000)
  function countdown(){
   const left=end-performance.now()
   if(left<=0)return returnHome()
   text(by('duelReturn'),'Regreso automático en '+Math.ceil(left/1000)+' s')
   timer=setTimeout(countdown,Math.min(left,1000))
  }
  countdown()
 }
 function returnHome(){
  if(results.hidden)return
  hide()
  home()
 }
 by('duelHome').onclick=returnHome
 begin.onclick=()=>start()
 by('duelLeave').onclick=()=>{invites.close();leave()}
 return {queue,play,score,finish,hide}
}
