import {ITEMS} from '../shared/catalog.js'
import {coinBreakdown,killDeathRatio,medalText} from '../shared/duelAwards.js'
import {getSkin,TIERS} from '../shared/skins.js'
import {skinIcon} from './skinIcon.js'
import {coinIcon} from './coinIcon.js'
import {experienceSummary} from './experience.js'

const modes={all:'Todas',public:'Todos contra todos',duel:'Duelo por equipos'}
const labels={win:'Victoria',loss:'Derrota',draw:'Empate',active:'En curso',finished:'Finalizada',abandoned:'Abandono',interrupted:'Interrumpida'}
const teamName={blue:'Azul',red:'Rojo'}
const date=new Intl.DateTimeFormat('es-ES',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
const number=n=>n.toLocaleString('es-ES',{maximumFractionDigits:2})
const ratio=m=>number(killDeathRatio(m))
const weapon=id=>ITEMS[id]?.name||({dogs:'Perros',airstrike:'Ataque aéreo',vehicle:'Atropello',fall:'Caída',explosion:'Explosión de coche'})[id]||id
function clock(ms){
 const s=Math.floor(ms/1000),pad=n=>String(n).padStart(2,'0')
 return (s>=3600?Math.floor(s/3600)+':':'')+pad(Math.floor(s/60)%60)+':'+pad(s%60)
}
function node(tag,cls,...children){
 const el=document.createElement(tag)
 if(cls)el.className=cls
 el.append(...children)
 return el
}
const span=(cls,...content)=>node('span',cls,...content)
const heading=text=>node('h3','',text)
function button(cls,action,...children){
 const el=node('button',cls,...children)
 el.type='button'
 el.onclick=action
 return el
}
function stat(label,value){
 return span('histStat',node('b','',value),node('small','',label))
}
function summary({total,summary:s},mode){
 const box=node('section','histSummary',
  node('div','histStats',stat('Partidas',number(total)),stat('Bajas',number(s.kills)),stat('Muertes',number(s.deaths)),stat('B/M',ratio(s))),
  node('div','histRecords',stat('Mejor racha',s.bestStreak),stat('Máx. bajas en una partida',s.bestKills),stat('Tiempo jugado',clock(s.durationMs))))
 if(mode!=='public'&&(mode==='duel'||s.wins+s.losses+s.draws)){
  box.append(node('div','histDuels',span('win','Victorias '+s.wins),span('loss','Derrotas '+s.losses),span('draw','Empates '+s.draws)))
 }
 return box
}
function result(m){
 const status=m.outcome||m.status
 const badge=span('histResult',span('histBadge '+status,labels[status]))
 if(m.rank){
  const score=span('histScore',span('blue',m.blue),' – ',span('red',m.red))
  score.setAttribute('aria-label','Azul '+m.blue+', rojo '+m.red)
  badge.append(score)
 }
 return badge
}
function matchHeader(m){
 const s=Math.floor(m.durationMs/1000)
 const elapsed=[Math.floor(s/3600),Math.floor(s/60)%60,s%60]
  .map((n,i)=>n?n+[' h',' min',' s'][i]:'').filter(Boolean).join(' ')||'0 s'
 return span('histMode',span('',modes[m.mode]),node('small','',date.format(m.startedAt)+' · '+elapsed))
}
function matchRow(m,open){
 const row=button('histRow',()=>open(m.id,row),matchHeader(m),result(m),stat('Bajas',m.kills),stat('Muertes',m.deaths),span('histArrow','›'))
 row.dataset.mode=m.mode
 return row
}
function coinsLabel(amount,compact=false){
 const coin=span('')
 coin.innerHTML=coinIcon
 const text='+'+amount,full=text+(amount===1?' moneda':' monedas')
 const label=span(compact?'histBonus':'histCoins',coin,compact?text:full)
 if(compact)label.setAttribute('aria-label',full)
 return label
}
function awardCell(p){
 const {awards}=p
 if(!awards)return node('td','histAward','—')
 const parts=['Equipo +'+awards.team,...awards.medals.map(key=>medalText(key,p))]
 const details=span('histAwardParts',...parts.map(part=>span('',part)))
 return node('td','histAward',span('histAwardLine',coinsLabel(awards.total,true),details))
}
function ranking(m){
 const prizes=m.ranking.some(p=>p.awards)
 const table=node('table',prizes?'histRanking histWithAwards':'histRanking')
 const head=table.createTHead().insertRow()
 for(const label of ['#','Jugador','Equipo','Bajas','Muertes'])head.append(node('th','',label))
 if(prizes)head.append(node('th','histAward','Premios'))
 const body=table.createTBody()
 m.ranking.forEach((p,i)=>{
  const row=body.insertRow()
  if(p.self)row.className='histSelf'
  row.append(node('td','',i+1),node('td','',p.name+(p.self?' (tú)':'')),node('td',p.team,teamName[p.team]),node('td','',p.kills),node('td','',p.deaths))
  if(prizes)row.append(awardCell(p))
 })
 return table
}
function detail(m){
 const sheet=node('section','histDetail',node('div','histIntro',matchHeader(m),result(m)))
 if(m.team){
  sheet.append(node('p','histTeam',span(m.team,'Equipo '+teamName[m.team]),m.rank?' · Puesto '+m.rank+' de '+m.playerCount:''))
 }
 sheet.append(node('div','histStats',stat('Bajas',m.kills),stat('Muertes',m.deaths),stat('B/M',ratio(m)),stat('Mejor racha',m.bestStreak)))
 if(m.publicCoins){
  const {daily=0,kill=0,echato=0,secret=0,mission=0}=m.publicCoins
  const parts=[daily&&'Entrada diaria +'+daily,kill&&'Bajas +'+kill,echato&&'Echato +'+echato,secret&&'Secretas +'+secret,mission&&'Misiones +'+mission]
  sheet.append(node('div','histPublicCoins',coinsLabel(daily+kill+echato+secret+mission),span('histSplit',parts.filter(Boolean).join(' · '))))
 }
 if(m.reward?.xp)sheet.append(experienceSummary(m.reward.xp))
 const skin=getSkin(m.reward?.skinId)
 if(skin){
  const tier=TIERS[skin.tier],art=span('')
  art.innerHTML=skinIcon(skin.weapon,skin.id)
  const {duplicate,copies,coins,collected,awards}=m.reward
  const description=span('',node('small','','Caja '+tier.name.toLowerCase()),
   node('b','',weapon(skin.weapon)+' · '+skin.name))
  if(duplicate)description.append(span('histRepeat','Repetida'+(copies?' · '+copies+' copias tras el duelo':'')))
  const prize=node('div','histPrize',art,description)
  if(Number.isInteger(coins)){
   const payout=span('histPayout',coinsLabel(coins))
   if(awards&&Number.isInteger(collected)){
    payout.append(span('histSplit',coinBreakdown(m.reward)))
   }
   prize.append(payout)
  }
  prize.style.setProperty('--case',tier.color)
  sheet.append(prize)
 }else if(m.mode==='duel'&&m.rewardsBlocked===true){
  sheet.append(node('p','histBlocked',node('strong','','Sin premios por inactividad'),
   'La clasificación se mantiene. Ningún jugador recibió XP, caja ni monedas.'))
 }
 if(m.ranking)sheet.append(heading('Clasificación final'),ranking(m))
 if(m.kills){
  sheet.append(heading('Bajas por arma y apoyo'))
  for(const [id,count] of Object.entries(m.weaponKills).sort((a,b)=>b[1]-a[1])){
   const bar=node('div','histBar',span(''))
   bar.firstChild.style.width=count/m.kills*100+'%'
   sheet.append(node('div','histWeapon',weapon(id),bar,node('b','',count)))
  }
 }
 sheet.append(heading('Registro de combate'))
 if(!m.events.length)sheet.append(node('p','histNote','Sin bajas ni muertes en esta partida.'))
 if(m.events.length<m.kills+m.deaths)sheet.append(node('p','histNote','Se muestran los últimos '+m.events.length+' eventos. Los totales incluyen toda la partida.'))
 const events=node('ol','histTimeline')
 for(const e of m.events){
  const kill=e.kind==='kill'
  const text=e.weapon==='fall'?span('loss','Caída mortal')
   :e.weapon==='explosion'&&!e.name?span('loss','Accidente de tráfico')
   :span('',span(kill?'win':'loss',kill?'Eliminaste a ':'Te eliminó '),e.name)
  if(e.at>m.durationMs)text.append(node('small','','Tras tu salida'))
  events.append(node('li','',span('',clock(e.at)),text,span('',weapon(e.weapon))))
 }
 sheet.append(events)
 return sheet
}
export function openHistory(name,request){
 const dialog=node('dialog')
 dialog.id='matchHistory'
 dialog.setAttribute('aria-labelledby','histTitle')
 dialog.innerHTML=`
  <header>
   <button type="button" class="histBack" aria-label="Volver al historial" hidden><svg viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>
   <div><small>MI PERFIL &nbsp; / &nbsp; <bdi></bdi></small><h2 id="histTitle">Historial de partidas</h2></div>
   <button type="button" class="histClose" aria-label="Cerrar historial"><svg viewBox="0 0 24 24"><path d="m5 5 14 14m0-14L5 19"/></svg></button>
  </header>
  <nav aria-label="Filtrar por modo"></nav>
  <div class="histScroll" tabindex="0"></div>`
 const one=q=>dialog.querySelector(q),nav=one('nav'),body=one('.histScroll'),back=one('.histBack')
 one('bdi').textContent=name
 one('.histClose').onclick=()=>dialog.close()
 document.body.append(dialog)
 dialog.onclose=()=>dialog.remove()
 let mode='all',version=0
 function layout(isDetail){
  one('h2').textContent=isDetail?'Detalle de partida':'Historial de partidas'
  nav.hidden=isDetail
  back.hidden=!isDetail
  body.scrollTop=0
 }
 async function load(path,show){
  const current=++version
  body.replaceChildren(node('p','histMessage','Cargando…'))
  body.setAttribute('aria-busy','true')
  try{
   const data=await request('history'+path)
   if(current===version&&dialog.open)show(data)
  }catch(e){
   if(current!==version)return
   const message=node('p','histMessage',e.message==='Failed to fetch'?'Sin conexión con el servidor.':e.message)
   message.setAttribute('role','alert')
   message.append(button('histRetry',()=>load(path,show),'Reintentar'))
   body.replaceChildren(message)
  }finally{if(current===version)body.removeAttribute('aria-busy')}
 }
 function open(id,trigger){
  const list=body.firstChild,scroll=body.scrollTop
  layout(true)
  back.focus()
  back.onclick=()=>{
   version++
   layout(false)
   body.removeAttribute('aria-busy')
   body.replaceChildren(list)
   body.scrollTop=scroll
   trigger.focus({preventScroll:true})
  }
  load('/'+encodeURIComponent(id),({match})=>body.replaceChildren(detail(match)))
 }
 function loadPage(page=1){
  layout(false)
  for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
  load('?mode='+mode+'&page='+page,data=>{
   if(!data.total){
    const text=mode==='duel'?'Los duelos se registran cuando empieza la partida. La espera en cola no cuenta.':
     mode==='public'?'Cada visita a la sala pública se guarda como una partida.':
     'Aquí aparecerán tus próximas partidas de Todos contra todos y Duelo por equipos. Los totales anteriores se conservan en tu perfil.'
    body.replaceChildren(node('div','histMessage',heading('Aún no hay partidas'),text))
    return
   }
   const list=node('div','histList',summary(data,mode),heading('Partidas recientes'))
   for(const m of data.matches)list.append(matchRow(m,open))
   const pages=Math.ceil(data.total/data.pageSize)
   if(pages>1){
    const go=n=>{body.focus();loadPage(n)}
    const prev=button('histPrev',()=>go(page-1),'‹ Anterior'),next=button('histNext',()=>go(page+1),'Siguiente ›')
    prev.disabled=page===1;next.disabled=page===pages
    list.append(node('div','histPages',prev,'Página '+page+' de '+pages,next))
   }
   list.append(node('p','histNote','Los récords se calculan con las partidas guardadas. Los totales de tu perfil también incluyen las anteriores.'))
   body.replaceChildren(list)
   if(body.matches('.padFocus:focus'))body.querySelector('.histRow')?.focus()
  })
 }
 for(const [key,label] of Object.entries(modes)){
  const b=button('',()=>{mode=key;loadPage()},label)
  b.dataset.mode=key
  nav.append(b)
 }
 dialog.showModal()
 loadPage()
}
