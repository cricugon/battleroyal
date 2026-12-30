import {portrait} from './portrait.js'
import {reportButton,closePlayerReport} from './playerReport.js'

const by=id=>document.getElementById(id)
const month=new Intl.DateTimeFormat('es-ES',{month:'long',year:'numeric',timeZone:'UTC'})
const ratio=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2})
const teamNames={blue:'Azul',red:'Rojo'}
const activity=p=>p.team?'Equipo '+teamNames[p.team]:p.mode
const devices={
 mobile:'<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18.5h2"/>',
 pc:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/>'
}
function device(el,type){
 const mobile=type==='mobile'
 el.dataset.device=mobile?'mobile':'pc'
 el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+devices[el.dataset.device]+'</svg>'+(mobile?'Móvil':'PC')
}
function row(p,rank,myId){
 const self=p.id===myId
 const button=document.createElement('button')
 button.className='rosterRow'
 button.dataset.id=p.id
 button.innerHTML='<span class="place"></span><span class="playerCell"><span class="portrait" aria-hidden="true"></span>'+
  '<span class="playerText"><span class="playerLine"><b dir="auto"></b><small>Tú</small></span><span class="playerMeta"><span class="device"></span></span></span></span>'+
  '<span class="rosterKills"></span><span class="rosterDeaths"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>'
 button.querySelector('.place').textContent=rank
 button.querySelector('b').textContent=p.name
 button.querySelector('small').hidden=!self
 button.querySelector('.rosterKills').textContent=p.kills
 button.querySelector('.rosterDeaths').textContent=p.deaths
 portrait(button.querySelector('.portrait'),p)
 const line=button.querySelector('.device')
 device(line,p.device)
 if(p.team||p.mode){
  const badge=document.createElement('span')
  if(p.team)badge.dataset.team=p.team
  else badge.className='playerMode'
  badge.textContent=p.team?teamNames[p.team]:p.mode
  line.after(badge)
 }
 button.title='Ver perfil de '+p.name+' · Nivel '+(p.level??1)+(p.team||p.mode?' · '+activity(p):'')
 button.setAttribute('aria-label',button.title+(self?' (tú)':'')+', '+(p.device==='mobile'?'móvil':'PC')+', '+p.kills+' bajas, '+p.deaths+' muertes')
 button.setAttribute('aria-controls','playerProfile')
 const entry=document.createElement('div')
 entry.className='rosterEntry'
 entry.append(button)
 const report=reportButton(p,myId)
 if(report)entry.append(report)
 return entry
}
function stats(prefix,kills,deaths){
 by(prefix+'Kills').textContent=kills
 by(prefix+'Deaths').textContent=deaths
 by(prefix+'Ratio').textContent=ratio.format(kills/Math.max(1,deaths))
}

// Used by the signed-in lobby and the live match. A selected player is
// tracked by account, never by position in a changing ranking.
export function openRoster(myId,dismiss){
 const dialog=by('scores'),rows=by('rows'),body=by('rosterBody'),back=by('profileBack')
 const title=dialog.querySelector('.rosterTop .rosterTag'),profile=dialog.querySelector('.profileCover .rosterTag')
 const message=by('rosterMessage'),count=by('rosterCount'),hint=by('rosterHint')
 const publicTitle=title.textContent,help='Selecciona un jugador para ver su perfil o pulsa la bandera para reportar.'
 let players=[],selected,clockOffset=0,closed=false,key,profileReport
 function empty(text){
  players=[];selected=null;key=null
  profileReport?.remove()
  profileReport=null
  rows.replaceChildren()
  dialog.classList.remove('showProfile','duelRoster')
  title.textContent=publicTitle
  body.hidden=true;message.hidden=false;message.textContent=text
  count.hidden=true;hint.hidden=true
 }
 function tick(){
  if(!selected)return
  const sec=Math.max(0,Math.floor((performance.now()+clockOffset-selected.joinedAt)/1000))
  const h=Math.floor(sec/3600),m=Math.floor(sec/60)%60,s=sec%60
  const elapsed=h?h+' h '+m+' min':m?m+' min '+s+' s':s+' s'
  by('profileTime').textContent=elapsed+(selected.team?' en sala':' en línea')
 }
 function select(id,expand){
  selected=players.find(p=>p.id===id)
  const rank=players.indexOf(selected)+1
  for(const button of rows.querySelectorAll('.rosterRow'))button.setAttribute('aria-pressed',String(button.dataset.id===id))
  const {name,device:type,kills,deaths,totalKills,totalDeaths,memberSince,team}=selected
  profile.dataset.team=team||''
  profile.textContent=(activity(selected)||'Perfil de jugador')+' · Nivel '+(selected.level??1)
  by('profileName').textContent=name
  device(by('profileDevice'),type)
  portrait(dialog.querySelector('.profileCover .portrait'),selected)
  by('profileRank').textContent='Puesto '+rank+' de '+players.length
  stats('session',kills,deaths)
  stats('total',totalKills,totalDeaths)
  by('memberSince').textContent=memberSince?'Miembro desde '+month.format(new Date(memberSince+'-01T00:00:00Z')):''
  if(profileReport?.dataset.id!==id){
   profileReport?.remove()
   profileReport=reportButton(selected,myId,true)
   if(profileReport)by('memberSince').after(profileReport)
  }
  tick()
  if(expand){
   hint.textContent=help
   dialog.classList.add('showProfile')
   if(back.offsetWidth)back.focus({preventScroll:true})
  }
 }
 function update(data){
  if(closed)return
  clockOffset=data.serverTime-performance.now()
  const next=JSON.stringify(data.players)
  if(next===key)return
  if(!data.players.length){
   empty('No hay jugadores en línea.');count.textContent='0 en línea';count.hidden=false
   return
  }
  key=next
  const active=document.activeElement,focus=rows.contains(active)&&active.dataset.id,scroll=rows.scrollTop
  players=[...data.players].sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths||a.name.localeCompare(b.name,'es'))
  const current=players.find(p=>p.id===selected?.id)
  const left=selected&&!current
  if(left)dialog.classList.remove('showProfile')
  const duel=!!players[0].team
  dialog.classList.toggle('duelRoster',duel)
  title.textContent=duel?'Duelo por equipos':publicTitle
  count.textContent=players.length+' en línea'
  count.hidden=false;hint.hidden=false;body.hidden=false;message.hidden=true
  hint.textContent=left?selected.name+(duel?' ha salido de la sala.':' se ha desconectado.'):help
  rows.replaceChildren(...players.map((p,i)=>row(p,i+1,myId)))
  select((current||players.find(p=>p.id===myId)||players[0]).id,false)
  rows.scrollTop=scroll
  if(focus||left&&dialog.contains(active)){
   const entry=rows.children[Math.max(0,players.findIndex(p=>p.id===focus))]
   const next=active.matches('.reportPlayer')&&entry.querySelector('.reportPlayer')||entry.firstElementChild
   next.focus({preventScroll:true})
  }
 }
 function list(){
  dialog.classList.remove('showProfile')
  rows.querySelector('[aria-pressed=true]')?.focus()
 }
 empty('Consultando jugadores…')
 dialog.querySelector('.close').onclick=dismiss
 back.onclick=list
 rows.onclick=e=>{
  const button=e.target.closest('.rosterRow')
  if(button)select(button.dataset.id,true)
 }
 dialog.onclick=e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
 }
 dialog.oncancel=e=>{
  e.preventDefault()
  if(back.offsetWidth)list()
  else dismiss()
 }
 dialog.onkeydown=e=>{
  if(!players.length||back.offsetWidth)return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.target.closest('.rosterEntry')?.querySelector(e.key==='ArrowRight'?'.reportPlayer':'.rosterRow')?.focus()
   return
  }
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return
  e.preventDefault()
  const i=players.findIndex(p=>p.id===(e.target.dataset.id||selected.id))
  const next={Home:0,End:players.length-1,ArrowDown:i+1,ArrowUp:i-1}[e.key]
  const index=Math.max(0,Math.min(players.length-1,next))
  rows.children[index].firstElementChild.focus()
  select(players[index].id,false)
 }
 dialog.showModal()
 const timer=setInterval(tick,1000)
 return {update,dismiss,error(text){if(!closed)empty(text)},close(){
  closed=true;clearInterval(timer)
  closePlayerReport(dialog)
  dialog.close()
  rows.onclick=dialog.onclick=dialog.oncancel=dialog.onkeydown=back.onclick=dialog.querySelector('.close').onclick=null
  empty('')
 }}
}
