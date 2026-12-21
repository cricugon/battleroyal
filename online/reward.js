import {ITEMS} from '../shared/catalog.js'
import {getSkin,TIERS} from '../shared/skins.js'
import {skinIcon} from './skinIcon.js'

// A case has a separate lid and catches, so only the selected case opens.
export function crate(index){
 const stars=Array.from({length:index+1},(_,i)=>
  `<path transform="translate(${70+(i-index/2)*12} 57)" d="m0-5 1.5 3.4 3.9.4-2.9 2.6.8 3.7L0 3.2l-3.3 1.9.8-3.7-2.9-2.6 3.9-.4Z"/>`).join('')
 return `<svg class="rewardCase" viewBox="0 0 140 92" aria-hidden="true">
  <ellipse cx="70" cy="83" rx="66" ry="6" fill="#02070a" opacity=".6"/>
  <path fill="currentColor" d="M7 32h126l-3 45-6 6H16l-6-6Z"/>
  <path fill="#060f1b" opacity=".46" d="M7 32h126l-3 45-6 6H16l-6-6Z"/>
  <path fill="#0b1620" d="M7 32h126v8H7zm5 40h116v7H12zM35 51l6-6h58l6 6v11l-6 6H41l-6-6Z"/>
  <path d="M12 43h8v27h-7zm116 0h-8v27h7zM38 43h64v2H38zm0 25h64v2H38z" fill="currentColor" opacity=".67"/>
  <path fill="#060f1b" d="M21 36h12v47H21zm86 0h12v47h-12z"/>
  <path fill="#415363" d="M24 37h6v37h-6zm86 0h6v37h-6z"/>
  <path fill="#a2afb8" d="M18 72h17v6H18zm87 0h17v6h-17z"/>
  <g fill="currentColor">${stars}</g>
  <g class="caseLid">
   <path fill="currentColor" d="M5 36V21l12-12h106l12 12v15Z"/>
   <path fill="#fff" opacity=".34" d="M5 21 17 9h106l12 12Z"/>
   <path fill="#0b1620" d="M5 36V21h130v15ZM43 19l7-9h40l7 9Z"/>
   <path fill="currentColor" d="M34 24h72v8H34zM9 24h10v8H9zm112 0h10v8h-10z"/>
   <path fill="#384957" d="M20 21 29 9h11l-6 12v17H20zm100 0-9-12h-11l6 12v17h14Z"/>
   <path fill="#e1e9ee" d="M22 27h10v19H22zm86 0h10v19h-10z"/>
   <path fill="#42515c" d="M24 31h6v9h-6zm86 0h6v9h-6z"/>
   <path fill="#07101b" d="M48 22h44v8H48z"/><path fill="#87949c" d="M52 22h36v4H52z"/>
  </g>
 </svg>`
}

function reel(tier){
 // Decorative only. The server has already awarded this account its skin.
 const before=[2,0,1,3,0,2,4,0,1,2,0,3,1,0,2,1]
 const boxes=[...before,tier,0,2].map((level,i)=>
  `<div class="rewardBox${i===before.length?' chosenCase':''}" style="color:${TIERS[level].color}">
    ${crate(level)}<span>${TIERS[level].name}</span></div>`).join('')
 return `<div class="caseWindow" aria-hidden="true">
   <div class="caseTrack" style="--stop:${-100*before.length-50}%">${boxes}</div>
  </div>`
}

const percent=n=>n.toLocaleString('es-ES',{maximumFractionDigits:2})+' %'
function oddsPanel(odds,winner,player){
 const result=!winner?'Empate':winner===player.team?'Victoria':'Derrota'
 const rows=TIERS.map(({name,color},i)=>
  `<div style="color:${color}">${name}<span><i style="width:${odds[i]}%"></i></span>${percent(odds[i])}</div>`)
 return `<div id="rewardOdds" hidden>
  <strong>${result} · ${player.kills} ${player.kills===1?'baja':'bajas'} · ${player.deaths} ${player.deaths===1?'muerte':'muertes'}</strong>
  ${rows.join('')}</div>`
}

export function showReward(panel,{reward,rewardError,winner,rewardsBlocked},player){
 const skin=getSkin(reward?.skinId)
 if(!skin){
  panel.innerHTML='<p></p>'
  panel.firstChild.textContent=rewardsBlocked?'Sin caja ni monedas para ningún jugador. La inactividad continuó tras el primer aviso.'
   :rewardError||reward?'No se pudo recuperar tu recompensa.'
   :'Sin caja ni monedas. Deben seguir conectados al menos dos jugadores por equipo al terminar.'
  return null
 }
 const {tier,duplicate,copies,odds}=reward
 const hint=duplicate?'Repetida'+(copies?' · Ya tienes '+copies+' copias':''):'Guardada en tu colección · Avatar y armas'
 const level=TIERS[tier]
 panel.style.setProperty('--rarity',level.color)
 let timer
 function reveal(){
  clearTimeout(timer)
  const focus=panel.contains(document.activeElement)
  panel.innerHTML=`<div class="rewardPrize">
   <div class="rewardTitle">
    <span>${crate(tier)}Caja ${level.name.toLowerCase()}</span><span hidden>Tus probabilidades</span>
    <button type="button" aria-controls="rewardOdds" aria-expanded="false">
     <span>${percent(odds[tier])} <i aria-hidden="true">i</i></span><span hidden>Ver skin</span>
    </button>
   </div>
   <div class="rewardFinish">
    <div class="rewardArt" aria-hidden="true">${skinIcon(skin.weapon,skin.id)}</div>
    <div class="rewardName">${ITEMS[skin.weapon].name} <b>${skin.name}</b></div>
    <div class="rewardHint">${hint}</div>
   </div>
   ${oddsPanel(odds,winner,player)}
  </div>`
  const toggle=panel.querySelector('button'),details=panel.querySelector('#rewardOdds')
  const label='Ver probabilidades por caja según tu resultado, bajas y muertes'
  toggle.title=label
  toggle.setAttribute('aria-label',label)
  toggle.onclick=()=>{
   details.hidden=!details.hidden
   panel.querySelector('.rewardFinish').hidden=!details.hidden
   for(const el of panel.querySelectorAll('.rewardTitle span'))el.hidden=!el.hidden
   toggle.setAttribute('aria-expanded',String(!details.hidden))
   toggle.setAttribute('aria-label',details.hidden?label:'Ver skin')
   toggle.title=toggle.getAttribute('aria-label')
  }
  if(focus)toggle.focus({preventScroll:true})
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)reveal()
 else{
  panel.innerHTML=`<div class="rewardDraw">
    <div class="rewardTitle">Sorteando tu caja <button type="button">Saltar animación</button></div>
    ${reel(tier)}
   </div>`
  panel.querySelector('button').onclick=reveal
  timer=setTimeout(reveal,4100)
 }
 return ()=>{clearTimeout(timer);panel.replaceChildren()}
}
