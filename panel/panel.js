import {ITEMS} from '../shared/catalog.js'
import {getSkin} from '../shared/skins.js'
import {OFFERS} from '../shared/store.js'
import {xpForLevel,MAX_LEVEL} from '../shared/levels.js'
import {killDeathRatio} from '../shared/duelAwards.js'
import {TITLE as wineTitle} from '../shared/wineInfo.js'

const by=id=>document.getElementById(id)
const modes={public:'Todos contra todos',duel:'Duelo por equipos',solo:'Individual'}
const short={public:'Todos',duel:'Duelo',solo:'Indiv.',queue:'En cola'}
import {TITLE as corderoTitle} from '../shared/corderoStory.js'
import {TITLE as flourTitle} from '../shared/harinaStory.js'
import {TITLE as huntTitle} from '../shared/huntTutorial.js'
import {TITLE as poachingTitle} from '../shared/poaching.js'
import {TITLE as ambushTitle} from '../shared/ambush.js'
import {TITLE as sphinxTitle} from '../shared/sphinx.js'
import {TITLE as fishingTitle} from '../shared/fishing.js'
import {TITLE as netTitle} from '../shared/crayfish.js'
import {TITLE as birdTitle} from '../shared/birds.js'
import {TITLE as woodTitle} from '../shared/woodLesson.js'
import {TITLE as henTitle} from '../shared/henLesson.js'
import {TITLE as builderTitle} from '../shared/builder.js'
import {kartTitle} from '../shared/kartLesson.js'
const jobs={kart:kartTitle,crayfish:netTitle,birds:birdTitle,wood:woodTitle,hens:henTitle,builder:builderTitle,nava:'Por el surco',pigs:'A todo cerdo',fishing:fishingTitle,mowing:'La primera siega',forage:'Cuatro alpacas',housing:'Tu primera ¿vivienda?',fiesta:'Que no pare la feria',wine:wineTitle,cordero:corderoTitle,harina:flourTitle,hunt:huntTitle,poaching:poachingTitle,ambush:ambushTitle,sphinx:sphinxTitle}
const medalNames={streak:'Mejor racha',ratio:'Mejor ratio de bajas',survivor:'Menos muertes',kills:'Más bajas'}
const icons=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=n=>(n??0).toLocaleString('es-ES',{maximumFractionDigits:2})
const pad=n=>String(n).padStart(2,'0')
const formatter=opts=>new Intl.DateTimeFormat('es-ES',{...opts,timeZone:'Europe/Madrid'})
const date=formatter({day:'2-digit',month:'short',year:'numeric'})
const weekday=formatter({weekday:'short',day:'2-digit'})
const time=formatter({hour:'2-digit',minute:'2-digit'})
const stamp=at=>at?date.format(at)+' · '+time.format(at):'Sin registro'
const connection=p=>p.lastSeenAt?(p.estimated?'≈ ':'')+stamp(p.lastSeenAt):'Sin registro'
const count=(n,singular,plural=singular+'s')=>num(n)+' '+(n===1?singular:plural)
const money=n=>(n>0?'+':'')+count(n,'moneda')
function playTime(ms){
 const minutes=Math.floor(ms/60000)
 if(!minutes)return ms?'<span>Menos de 1 min</span>':'0 min'
 return (minutes>=60?Math.floor(minutes/60)+' h':'')+(minutes%60?(minutes>=60?' ':'')+minutes%60+' min':'')
}
function clock(ms){
 if(!ms)return '—'
 const min=Math.floor(ms/60000)
 return (min>=60?Math.floor(min/60)+':':'')+pad(min%60)+':'+pad(Math.floor(ms/1000)%60)+','+String(Math.floor(ms%1000)).padStart(3,'0')
}
function relative(at){
 if(!at)return 'Sin registro'
 const mins=Math.floor((Date.now()-at)/60000)
 return mins<1?'Hace un momento':mins<60?'Hace '+mins+' min':mins<1440?'Hace '+Math.floor(mins/60)+' h':'Hace '+count(Math.floor(mins/1440),'día')
}
const badge=(mode,label=modes[mode])=>`<span class="mode ${mode}">${label}</span>`
const status=p=>p.online?`<span class="on">En línea · ${short[p.online]}</span>`:relative(p.lastSeenAt)
const circle=p=>`<span class="avatar tone${parseInt(p.id.slice(-2),16)%5}">${escape([...p.name].slice(0,2).join('').toUpperCase())}</span>`
const errorBox=(message,action)=>`<div class="empty" role="alert">${escape(message)} <button data-retry="${action}">Reintentar</button></div>`
const empty=message=>`<p class="empty">${message}</p>`
const stats=items=>`<div class="stats">${items.map(([name,value])=>`<div><small>${name}</small><b>${value}</b></div>`).join('')}</div>`
const rows=(headers,data)=>`<div class="scroll"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${data.join('')}</tbody></table></div>`
function pages({total,page,pageSize}){
 const last=Math.ceil(total/pageSize)
 if(last<=1)return ''
 return `<div class="pages"><button data-page="${page-1}" ${page===1?'disabled':''}>Anterior</button>Página ${page} de ${last}<button data-page="${page+1}" ${page>=last?'disabled':''}>Siguiente</button></div>`
}

const panel=by('board'),login=by('login'),modal=by('detail'),section=by('section')
const housingButtons=document.querySelectorAll('[data-housing]'),unpaid=by('unpaid')
const unpaidLabels=Array.from(unpaid.options,o=>o.text)
let housing='all'
function selectHousing(value){
 housing=value
 unpaid.hidden=value!=='unpaid'
 unpaid.value='unpaid'
 for(const button of housingButtons)button.setAttribute('aria-pressed',String(button.dataset.housing===value))
}
function housingCounts({paid,declined,pending}){
 const totals={paid,unpaid:declined+pending,declined,pending}
 for(const button of housingButtons){
  const amount=button.querySelector('b')
  if(amount)amount.textContent=num(totals[button.dataset.housing])
 }
 for(const option of unpaid.options)option.text=unpaidLabels[option.index]+' ('+num(totals[option.value])+')'
}
function payment(p){
 const info=p.housingReservation?escape(p.housingReservation.flat):p.housingStatus==='declined'?'Oferta rechazada':'Sin completar'
 return `<button class="payment ${p.housingStatus}" aria-haspopup="dialog" aria-label="Misiones de ${escape(p.name)} · Inversor Misterioso · ${p.housingReservation?'Pagado':'Sin pago'} · ${info}">
  <span>${p.housingReservation?'Pagado':'Sin pago'}</span><small>${info}</small></button>`
}
let listPage=1,selected,detailTab,historyMode,report,timer,expiry
const requests=new Map()
function closeProfile(){
 requests.get('detail')?.abort()
 if(modal.open)modal.close()
 report=selected=null
 by('profile').replaceChildren()
 section.replaceChildren()
}
function lock(message=''){
 clearTimeout(timer);clearTimeout(expiry)
 for(const controller of requests.values())controller.abort()
 requests.clear()
 closeProfile()
 panel.hidden=by('leave').hidden=true
 by('gate').hidden=login.hidden=false
 by('metrics').replaceChildren();by('ranking').replaceChildren()
 by('count').textContent=by('query').value=''
 by('notice').textContent=message
 by('mode').value='all'
 selectHousing('all')
 for(const button of housingButtons)button.querySelector('b')?.replaceChildren()
 for(const option of unpaid.options)option.text=unpaidLabels[option.index]
 visibility(false)
 by('key').value=''
 by('key').focus()
}
async function request(path,body,group){
 requests.get(group)?.abort()
 const controller=new AbortController()
 requests.set(group,controller)
 const options=body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}
 try{
  const response=await fetch('/panel/api/'+path,{...options,signal:controller.signal,cache:'no-store'})
  if(response.status===401&&!body){
   lock(panel.hidden?'':'Sesión caducada. Vuelve a entrar.')
   return
  }
  const data=await response.json()
  if(!response.ok)throw new Error(data.error||'No se pudo completar la solicitud.')
  const ms=Number(response.headers.get('X-Session-Remaining'))
  if(ms>0){
   clearTimeout(expiry)
   expiry=setTimeout(()=>lock('Sesión caducada. Vuelve a entrar.'),ms)
  }
  return data
 }catch(err){
  if(!controller.signal.aborted)throw err instanceof TypeError?new Error('No hay conexión con el servidor.'):err
 }finally{if(requests.get(group)===controller)requests.delete(group)}
}
function visibility(show){
 by('key').type=show?'text':'password'
 by('reveal').setAttribute('aria-label',show?'Ocultar clave':'Mostrar clave')
 by('reveal').setAttribute('aria-pressed',String(show))
}
by('reveal').onclick=()=>visibility(by('key').type==='password')
login.onsubmit=async e=>{
 e.preventDefault()
 const button=login.querySelector('[type=submit]')
 button.disabled=true
 by('notice').textContent='Comprobando…'
 try{
  if(await request('login',{password:by('key').value},'auth')){
   visibility(false);by('key').value=''
   await loadList(1)
  }
 }catch(err){by('notice').textContent=err.message;by('key').select()}
 finally{button.disabled=false}
}
const tabs=typeof BroadcastChannel==='function'?new BroadcastChannel('rr-panel'):null
if(tabs)tabs.onmessage=({data})=>{if(data==='logout')lock()}
by('leave').onclick=async()=>{
 lock('Cerrando sesión…')
 try{await request('logout',{},'auth');tabs?.postMessage('logout');by('notice').textContent=''}
 catch{by('notice').textContent='No se pudo cerrar la sesión en el servidor. Comprueba tu conexión.'}
}
window.addEventListener('pageshow',e=>{if(e.persisted)loadList(1)})
window.addEventListener('pagehide',()=>lock())
function headline(s){
 const cards=[['players','Jugadores',num(s.players),`<button id="live" class="on">${num(s.online)} en línea</button>`],
  ['target','Partidas',num(s.matches),'En los tres modos'],['time','Tiempo de juego',playTime(s.durationMs),'Horas acumuladas'],
  ['medal','Misiones',num(s.missions),'Completadas']]
 const options=Object.entries(s.modes)
 by('metrics').innerHTML=`<div class="cards">${cards.map(([id,text,value,note])=>
  `<div class="metric ${id}">${icons(id)}<div><small>${text}</small><b>${value}</b><div>${note}</div></div></div>`).join('')}</div>
  <div class="split"><strong>Tiempo por modo</strong><div class="stack">${options.map(([k,a])=>
   `<span class="${k}" title="${modes[k]} · ${playTime(a.durationMs).replace(/<[^>]+>/g,'')}" data-width="${a.durationMs}"></span>`).join('')}</div>
  ${options.map(([k,a])=>`<button class="legend ${k}" data-mode="${k}" aria-pressed="${by('mode').value===k}">${modes[k]} <b>${playTime(a.durationMs)}</b></button>`).join('')}</div>`
 for(const item of document.querySelectorAll('[data-width]'))item.style.flexGrow=Number(item.dataset.width)
 by('live').onclick=()=>filter('online')
}
function displayList(data){
 headline(data.summary)
 housingCounts(data.summary.housing)
 by('count').textContent=num(data.total)
 if(!data.total){
  by('ranking').innerHTML=empty(data.summary.players?'Ningún jugador coincide con estos filtros.':'Aún no hay jugadores registrados.')
  return
 }
 const list=data.players.map(p=>{
  const played=Object.keys(modes).filter(k=>p.modes[k].matches||p.online===k)
  return `<tr data-player="${p.id}">
   <td><button class="who">${circle(p)}<span><strong>${escape(p.name)}</strong><small>Nivel ${p.level} · ${num(p.xp)} XP</small></span></button></td>
   <td class="last">${status(p)}<small>${p.lastSeenAt?connection(p):''}</small></td>
   <td data-label="Partidas">${num(p.matches)}</td><td data-label="Tiempo">${playTime(p.durationMs)}</td>
   <td class="played">${played.map(k=>badge(k,short[k])).join('')||'Sin partidas'}</td>
   <td data-label="Bajas / muertes">${num(p.kills)} / ${num(p.deaths)}</td><td data-label="Misiones">${num(p.missions)}</td>
   <td class="paymentCell">${payment(p)}</td>
   <td class="open">${icons('next')}</td></tr>`
 })
 const th=(key,text)=>`<button data-sort="${key}">${text} ${by('sort').value===key?by('order').textContent:''}</button>`
 by('ranking').innerHTML=rows([th('name','Jugador'),th('lastSeenAt','Última conexión'),th('matches','Partidas'),th('durationMs','Tiempo'), 'Modos',th('kills','Bajas / muertes'),th('missions','Misiones'),'Inversor Misterioso',''],list)+pages(data)
}
async function loadList(page=1){
 clearTimeout(timer)
 listPage=page
 const query=new URLSearchParams({page,q:by('query').value.trim(),mode:by('mode').value,sort:by('sort').value,dir:by('order').textContent==='↓'?'desc':'asc'})
 if(housing!=='all')query.set('housing',housing==='unpaid'?unpaid.value:housing)
 by('reload').disabled=true
 try{
  const data=await request('players?'+query,null,'list')
  if(!data)return
  if(page>1&&!data.players.length)return loadList(1)
  by('gate').hidden=login.hidden=true
  panel.hidden=by('leave').hidden=false
  displayList(data)
  by('sync').textContent='Actualizado a las '+time.format(Date.now())
 }catch(err){
  if(panel.hidden)lock(err.message)
  else by('ranking').innerHTML=errorBox(err.message,'list')
 }finally{by('reload').disabled=false}
}
function sort(key){
 const direction=by('order')
 direction.textContent=key===by('sort').value?(direction.textContent==='↓'?'↑':'↓'):key==='name'?'↑':'↓'
 by('sort').value=key
 loadList()
}
function filter(mode){
 by('mode').value=by('mode').value===mode?'all':mode
 loadList()
}
by('query').oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>loadList(),280)}
by('mode').onchange=()=>loadList()
for(const button of housingButtons)button.onclick=()=>{selectHousing(button.dataset.housing);loadList()}
unpaid.onchange=()=>loadList()
by('sort').onchange=()=>{by('order').textContent=by('sort').value==='name'?'↑':'↓';loadList()}
by('order').onclick=()=>sort(by('sort').value)
by('reload').onclick=()=>loadList(listPage)
panel.addEventListener('click',e=>{
 const item=e.target.closest('[data-player],[data-page],[data-mode],[data-sort],[data-retry]')
 if(!item)return
 const d=item.dataset
 if(d.player)return openPlayer(d.player,e.target.closest('.paymentCell')?'missions':'summary')
 if(d.mode)return filter(d.mode)
 if(d.sort)return sort(d.sort)
 if(d.page)by('ranking').closest('section').scrollIntoView()
 loadList(Number(d.page)||listPage)
})

function overview({player:p,weapons,week}){
 const totals=stats([['Tiempo jugado',playTime(p.durationMs)],['Partidas',num(p.matches)],['Bajas / muertes',num(p.kills)+' / '+num(p.deaths)],['Ratio B/M',num(killDeathRatio(p))]])
 const cards=Object.entries(p.modes).map(([k,a])=>
  `<article><h3>${badge(k)} ${playTime(a.durationMs)}</h3>
   <div class="lines">${line('Partidas',num(a.matches))}
   ${k!=='solo'?line('Bajas / muertes',num(a.kills)+' / '+num(a.deaths))+line('Mayor racha',num(a.bestStreak)):''}
   ${k==='duel'?line('Victorias / derrotas',a.wins+' / '+a.losses)+line('Empates / abandonos',a.draws+' / '+a.abandoned):line('Misiones',a.missions)}
   ${line('Última partida',a.lastAt?stamp(a.lastAt):'—')}</div></article>`).join('')
 const labels={fall:'Caída',explosion:'Explosión',vehicle:'Atropello',airstrike:'Bombardeo',dog:'Perros',dogs:'Jauría'}
 const kills=weapons.map(w=>`<div class="weapon"><span>${escape(ITEMS[w.id]?.name??labels[w.id]??w.id)}</span><progress max="${weapons[0].kills||1}" value="${w.kills}"></progress><b>${w.kills}</b></div>`).join('')
 const max=Math.max(1,...week.map(d=>d.durationMs))
 const days=week.map(({day,durationMs,matches},i)=>
  `<div class="day"><span>${i?weekday.format(Date.parse(day)):'Hoy'}</span><span>${count(matches,'partida')}</span><progress max="${max}" value="${durationMs}"></progress><b>${durationMs&&durationMs<60000?'&lt; 1 min':playTime(durationMs)}</b></div>`).join('')
 return totals+`<h3>Actividad por modo</h3><div class="modes">${cards}</div>
  <div class="duo"><article><h3>Cuenta</h3>${line('Alta',stamp(p.createdAt))}${line(p.estimated?'Última conexión estimada':'Última conexión',connection(p))}
  ${p.device?line('Dispositivo actual',p.device==='mobile'?'Móvil':'Ordenador'):''}
  ${line('Saldo',count(p.coins,'moneda'))}${line('Día del bono diario',p.dailyStreak||'—')}
  ${line('Aspectos de armas',p.skins)}${line('Cajas compradas',p.boxesBought)}</article>
  <article><h3>Bajas por arma</h3>${kills||empty('Sin bajas registradas en el historial.')}</article></div>
  <article class="week"><h3>Últimos 7 días</h3>${days}<p class="note">El tiempo de cada partida se atribuye al día en que empezó.</p></article>
  <p class="note">Las bajas totales de la cuenta pueden incluir partidas previas al historial. El tiempo es el registrado por el servidor, con pausas descontadas en Individual.</p>`
}
const line=(key,value)=>`<div class="line"><span>${key}</span><b>${value}</b></div>`
function history(data){
 const options=['all',...Object.keys(modes)].map(k=>`<option value="${k}" ${k===historyMode?'selected':''}>${modes[k]||'Todos los modos'}</option>`).join('')
 const header=`<div class="line"><h3>Historial · ${num(data.total)}</h3><select id="historyMode" aria-label="Modo de las partidas">${options}</select></div>`
 if(!data.total)return header+empty('Sin partidas en este modo.')
 const result={win:'Victoria',loss:'Derrota',draw:'Empate',abandoned:'Abandono',active:'En juego',finished:'Terminada',interrupted:'Interrumpida',paused:'En pausa'}
 const games=data.matches.map(m=>{
  const r=m.reward,skin=getSkin(r.skinId)
  const score=m.blue!=null?'Azul '+m.blue+' – '+m.red+' Rojo':''
  const notes=[score,m.team&&('Equipo '+(m.team==='blue'?'azul':'rojo')),m.rank&&('Puesto '+m.rank+'/'+m.playerCount),...r.medals.map(k=>medalNames[k])].filter(Boolean)
  const rewards=[r.coins?money(r.coins):'',r.xp?'+'+r.xp+' XP':'',skin?escape(ITEMS[skin.weapon].name+' · '+skin.name):''].filter(Boolean).join(' · ')
  return `<article class="match"><div>${badge(m.mode)}<small>${stamp(m.startedAt)}</small></div>
   <div><b>${result[m.outcome||m.status]||'—'}</b><small>${playTime(m.durationMs)}</small></div>
   <div>${m.mode==='solo'?count(m.missions,'misión','misiones'):count(m.kills,'baja')+' · '+count(m.deaths,'muerte')}<small>${m.mode==='solo'?'Individual':('Racha de '+m.bestStreak)}</small></div>
   ${notes.length||rewards?`<p>${[notes.join(' · '),rewards].filter(Boolean).join(' · ')}</p>`:''}</article>`
 })
 return header+games.join('')+pages(data)+'<p class="note">En Todos contra todos se muestran los ingresos de cada partida. Los pagos al Inversor y los XP se detallan en Misiones.</p>'
}
function missionList({player:p,missions}){
 const home=p.housingReservation
 const reason=p.housingStatus==='declined'?'Rechazó la oferta. Puede volver a intentarlo.':'Aún no ha completado la misión.'
 const reservation=`<div class="reservation ${p.housingStatus}">${icons('house')}<div>
  <strong>Inversor Misterioso · ${home?'Reserva pagada':'Sin reserva'}</strong>
  <small>${home?'Reserva confirmada · '+escape(home.flat)+' · 100 monedas':reason}</small></div>
  ${home?'<span>'+stamp(home.at)+'</span>':''}</div>`
 const blocks=Object.entries(missions).map(([mode,group])=>`<h3>${badge(mode)}</h3>`+
  Object.entries(group).map(([kind,r])=>{
   const recent=r.recent.map(a=>{
    const notes=[a.flat&&(escape(a.flat)+(a.paid?' · Pagado':' · Oferta rechazada')),a.fined&&'Multa de Fabio',a.coins&&money(a.coins),a.xp&&('+'+a.xp+' XP')].filter(Boolean)
    return `<tr><td>${stamp(a.at)}</td><td>${clock(a.elapsed)}</td>${mode==='public'?'<td>'+notes.join(' · ')+'</td>':''}</tr>`
   })
   const bar=r.barUnlockedAt!=null?`<small>Bar Nuevo abierto · ${stamp(r.barUnlockedAt)}</small>`:''
   const state=r.runs?count(r.runs,'vez','veces'):r.eligible===false?'Bloqueada':'Pendiente'
   const label=`<b>${jobs[kind]}${bar}</b><span>${state}</span>`
   if(!r.runs)return `<article class="line dormant">${label}</article>`
   return `<details><summary>${label}${icons('next')}</summary>
    <div class="record">Récord <b>${clock(r.best)}</b> · ${stamp(r.bestAt)}</div>
    ${recent.length?rows(['Fecha','Tiempo',...(mode==='public'?['Resultado']:[])],recent):empty('No hay tiempos recientes.')}</details>`
  }).join('')).join('')
 return reservation+blocks+'<p class="note">Despliega cada misión para consultar hasta 32 tiempos recientes. En Individual solo se registran las nuevas partidas con cuenta y conexión. Los tiempos proceden del dispositivo.</p>'
}
function achievements({player:p,medals,storeUpgrades}){
 const gear=OFFERS.filter(o=>o.upgrade&&storeUpgrades.includes(o.id))
 const d=p.modes.duel,next=p.level<MAX_LEVEL?xpForLevel(p.level+1):null
 return stats([['Nivel',p.level],['Experiencia',num(p.xp)+' XP'],['Misiones',p.missions],['Medallas',p.medals]])+
  `<article><h3>${next?'Progreso al nivel '+(p.level+1):'Nivel máximo'}</h3>
  ${next?`<progress value="${p.xp-xpForLevel(p.level)}" max="${next-xpForLevel(p.level)}"></progress><small>Faltan ${num(next-p.xp)} XP para el siguiente nivel</small>`:''}
  ${line('Mejor racha de bajas',p.bestStreak)}${line('Máximo de bajas en una partida',p.bestKills)}${line('Victorias en duelo',d.wins)}
  ${line('Misiones públicas distintas',Object.values(report.missions.public).filter(m=>m.runs).length+' / '+Object.keys(report.missions.public).length)}</article>
  <h3>Medallas de duelo</h3><div class="medals">${Object.entries(medalNames).map(([k,v])=>`<div class="${medals[k]?'earned':''}">${icons('medal')}<span>${v}</span><b>${medals[k]}</b></div>`).join('')}</div>
  <p class="note">Se cuentan los méritos del jugador en duelos con premios. Una misma partida puede dar varias medallas.</p>
  <h3>Accesorios comprados · ${gear.length}</h3>
  ${gear.length?'<article>'+gear.map(o=>line(o.name+' · '+(o.shop==='estanco'?'Estanco':'Súper M'),o.info)).join('')+'</article>':empty('Sin mejoras permanentes.')}`
}
function showTab(tab){
 detailTab=tab
 for(const item of modal.querySelectorAll('[data-tab]'))item.setAttribute('aria-pressed',String(item.dataset.tab===tab))
 section.innerHTML=report?({summary:overview,matches:history,missions:missionList,achievements})[tab](report):empty('Cargando ficha…')
 section.scrollTop=0
}
async function loadDetail(page){
 const id=selected
 if(!id)return
 section.setAttribute('aria-busy','true')
 try{
  const data=await request('players/'+id+'?'+new URLSearchParams({page,mode:historyMode}),null,'detail')
  if(!data||selected!==id)return
  report=data
  const p=data.player
  by('profile').innerHTML=circle(p)+`<div><h2 id="playerName">${escape(p.name)}</h2><small>Nivel ${p.level} · ${status(p)}</small></div>`
  showTab(detailTab)
 }catch(err){section.innerHTML=errorBox(err.message,'detail')}
 finally{section.removeAttribute('aria-busy')}
}
function openPlayer(id,tab){
 selected=id
 report=null;historyMode='all'
 by('profile').innerHTML='<h2 id="playerName">Ficha del jugador</h2>'
 showTab(tab)
 modal.showModal()
 loadDetail(1)
}
by('closeProfile').onclick=closeProfile
modal.oncancel=closeProfile
modal.addEventListener('click',e=>{
 if(e.target===modal){
  const box=modal.getBoundingClientRect()
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)closeProfile()
  return
 }
 const item=e.target.closest('[data-page],[data-tab],[data-retry]')
 if(!item)return
 if(item.dataset.tab)return showTab(item.dataset.tab)
 loadDetail(Number(item.dataset.page)||1)
})
section.onchange=e=>{if(e.target.id==='historyMode'){historyMode=e.target.value;loadDetail(1)}}
loadList()
