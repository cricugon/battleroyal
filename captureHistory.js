import {fishNames} from './shared/fish.js'
import {speciesName,illegalGame,smallGame,condition} from './shared/hunting.js'
import {readSoloCaptures,SOLO_CAPTURE_LIMIT} from './solo/captures.js'

const labels={all:'Todas',fish:'Peces',crayfish:'Cangrejos',hunt:'Caza',birds:'Pájaros'}
const locations={carp:'Charca de Angelón',crayfish:'Río de Villanueva'}
const zones={head:'Cabeza',torso:'Pecho',belly:'Vientre',legs:'Patas',wings:'Ala'}
const date=new Intl.DateTimeFormat('es-ES',{day:'2-digit',month:'short',year:'numeric'})
const hour=new Intl.DateTimeFormat('es-ES',{hour:'2-digit',minute:'2-digit'})
const number=n=>n.toLocaleString('es-ES')
const mass=n=>n<1?number(Math.round(n*1000))+' g':number(n)+' kg'
const scale=n=>number(Math.round(n*100))+' %'

// Pictogramas de las fichas y los filtros. Los textos variables se escriben siempre como texto.
const paths={
 rabbit:'M12 17Q4-1 11 2q4 1 6 12h4Q24 1 28 2t-2 15q8 11-7 13-15-2-7-13zm3 3h.1m8 0h.1M17 25h4l-2 2zM12 25 6 24m20 1 6-1',
 pigeon:'M3 19l8-1 9-7 3-5q4-5 8 1l4 2-4 1q-2 3-1 7-1 10-17 7l-9-1zM8 21l10-6 7 1-7 5zm20-13h.1m-9 17-2 4m6-4-1 4',
 partridge:'M4 13l6 2 10-4q3-10 10-6l4 4-4 1q5 14-8 15H12L5 20zM10 18l10-5q8 4 2 7l-9 1zm18-11h.1M15 25l-1 4m7-4v4',
 lynx:'M9 10 7 3l8 5a14 14 0 0 1 8 0l8-5-2 7 3 6-4 1 3 4-8 6-4 1-4-1-8-6 3-4-4-1zM7 3 6 1M31 3l1-2M12 14l4 2m10-2-4 2m-5 4h4l-2 2zM19 22v2m-4 0q4 2 8 0',
 vulture:'M6 26q6-5 6-14t9-9q8 0 8 7l5 4q2 3-2 6l-1-3-7-2q-4 1-2 8l5 3-5 3-4-2-5 3zM23 9h1m-13 9q4 5 10 2m7-9-3 4',
 fish:'M3 16Q14 2 28 16Q14 30 3 16ZM28 16l8-6v12zM12 10q5 6 0 12M9 15h.5M14 9l7-5 2 7M15 23l4 4 2-5',
 crayfish:'M15 14q4-5 8 0l-1 10-3 3-3-3zM16 19h6m-6 4h6M19 27l-5 3h10zM15 15 9 10Q2 8 6 2l3 5 3-3q3 6-3 6M23 15l6-5q7-2 3-8l-3 5-3-3q-3 6 3 6M15 17l-5-2-3 3m9 3-5-1-2 4m14-7 5-2 3 3m-9 3 5-1 2 4M18 11l-2-8m4 8 2-8',
 deer:'M14 14q5-4 10 0l-1 9-4 6-4-6zM14 16q-3-6-10-4 3 6 10 6M24 16q3-6 10-4-3 6-10 6M16 12 9 6V2M24 10l5-4V2M10 7 4 5 3 2M28 7l6-2 1-3M16 12l-1-8m7 8 1-8M17 19h.1m3.8 0h.1M18 25h2',
 boar:'M6 17 10 8l12-3 7 10 7 2-2 7H20L9 28M15 11 12 3l8 3m5 10h.2M28 23q4 0 4-5-4 4-7 3M5 11l6-6'
}
function icon(kind){
 if(kind==='birds')kind='pigeon'
 return '<svg viewBox="0 0 38 32" aria-hidden="true"><path d="'+paths[kind]+'"/></svg>'
}
function el(tag,cls='',text){
 const node=document.createElement(tag)
 node.className=cls
 if(text!=null)node.textContent=text
 return node
}

function entry(row,local){
 const {kind,species,tutorial}=row
 const name=kind==='fish'?fishNames[species]||'Pez':
  kind==='hunt'?speciesName(row):kind==='birds'?row.name+' '+row.color:'Cangrejo de río'
 const li=el('li','capItem')
 li.dataset.kind=kind
 const image=el('span','capIcon')
 image.innerHTML=icon(kind==='hunt'?species:kind)
 const details=el('div','capDetails'),title=el('h3','',name)
 if(tutorial)title.append(el('small','','Tutorial'))
 const place=kind==='hunt'?'La Vega':locations[species]||'Laguna del Arquillo'
 const tags=[place]
 let measure,extra
 if(kind==='birds'){
  tags[0]=['perdiz','torcaz'].includes(species)?'La Vega':'Parque de Angelón'
  if(row.loot)title.append(el('small','','Botín'))
  if(row.rare)title.append(el('small','','Excepcional'))
  measure='Tamaño '+row.size
  if(!local&&!tutorial)extra='Valor · '+number(row.price)+' monedas'
 }else if(kind==='hunt'){
  const antlers=row.points?row.points+(row.points===1?' punta por asta':' puntas por asta'):'Sin cuernas'
  if(row.plot)tags[0]+=' · '+row.plot
  tags.push(smallGame(row)?'Caza menor':illegalGame(row)?'Caza ilegal':species==='deer'?antlers:'Colmillos de talla '+row.points,zones[row.zone])
  measure='Talla '+scale(row.size)
  extra=condition(row)
 }else if(kind==='fish'){
  measure=mass(row.weight)
  if(row.released)extra='Devuelto al agua'
  else if(!local)extra=number(row.price)+' monedas'
 }else{
  measure=number(row.count)+' en una red'
  extra=mass(row.weight)
 }
 details.append(title,el('p','',tags.filter(Boolean).join(' · ')))
 const metric=el('div','capMetric'),stamp=el('time')
 metric.append(el('strong','',measure))
 if(extra)metric.append(el('small','',extra))
 stamp.dateTime=new Date(row.at).toISOString()
 stamp.append(date.format(row.at),el('small','',hour.format(row.at)))
 li.append(image,details,metric,stamp)
 return li
}

const noRows={
 all:'Aquí aparecerán tus próximas capturas. Se guardan aunque luego las vendas o las sueltes.',
 fish:'Aprende a pescar en la charca de Angelón y prueba suerte en el Arquillo.',
 crayfish:'Cada vez que saques una cangrejera, verás aquí el lote completo.',
 birds:'Tras «El rey del río», busca a Axel en el parque de Angelón.',
 hunt:'Aquí aparecerán los animales que abatas en la Vega.'
}
export function openCaptures(user,request){
 const dialog=el('dialog')
 dialog.id='captureHistory'
 dialog.setAttribute('aria-labelledby','capTitle')
 dialog.innerHTML=`
  <header>
   <div><small>MI PERFIL · <bdi></bdi></small><h2 id="capTitle">Mis capturas</h2></div>
   <button type="button" class="capClose" aria-label="Cerrar capturas"><svg viewBox="0 0 24 24"><path d="m5 5 14 14m0-14L5 19"/></svg></button>
  </header>
  <nav aria-label="Modo de juego">
   <button type="button">Todos contra todos</button><button type="button">Individual</button>
  </nav>
  <div class="capScroll" tabindex="0" aria-label="Historial de capturas">
   <div class="capFilters" role="group" aria-label="Filtrar por actividad"></div>
   <div class="capHeading"><h3 aria-live="polite"></h3><button type="button" data-kind="all">Ver todas</button></div>
   <div class="capList"></div>
  </div>
  <footer hidden><button type="button">‹ Anterior</button><span></span><button type="button">Siguiente ›</button></footer>`
 const one=q=>dialog.querySelector(q),nav=one('nav'),scroll=one('.capScroll'),filters=one('.capFilters')
 const body=one('.capList'),footer=one('footer'),clear=one('[data-kind=all]')
 const prev=footer.firstElementChild,next=footer.lastElementChild
 one('bdi').textContent=user?.name||'Individual'
 one('.capClose').onclick=()=>dialog.close()
 nav.hidden=!request
 let local=!request,kind='all',page=1,active
 for(const key of ['fish','crayfish','birds','hunt']){
  const b=el('button')
  b.type='button'
  b.dataset.kind=key
  b.innerHTML=icon(key==='hunt'?'deer':key)+'<span>'+labels[key]+'</span><strong>–</strong><small></small>'
  b.onclick=()=>{kind=kind===key?'all':key;load()}
  filters.append(b)
 }
 function updateFilters(s){
  const best={fish:s.bestFish&&mass(s.bestFish),hunt:s.bestHunt&&scale(s.bestHunt),crayfish:s.bestCrayfish&&s.bestCrayfish+' por red'}
  for(const b of filters.children){
   const key=b.dataset.kind
   b.querySelector('strong').textContent=number(s[key]??0)
   b.querySelector('small').textContent=key==='birds'&&s.birds?
    'Excepcionales · '+number(s.rareBirds):best[key]?'Récord · '+best[key]:'Sin capturas'
  }
 }
 function paint(data){
  const {captures,total,summary,pageSize}=data
  updateFilters(summary)
  const pages=Math.ceil(total/pageSize)
  one('.capHeading h3').textContent=(kind==='all'?'Todas las capturas':labels[kind])+' · '+number(total)+(total===1?' registro':' registros')
  body.replaceChildren()
  if(total){
   const rows=el('ol')
   for(const row of captures)rows.append(entry(row,local))
   body.append(rows)
  }else body.append(el('p','capNotice',noRows[kind]))
  if(local)body.append(el('p','capNote','Individual guarda los últimos '+SOLO_CAPTURE_LIMIT+' registros en este dispositivo y conserva tus totales y récords.'))
  else if(captures.some(r=>r.kind==='hunt'))body.append(el('p','capNote','En caza, el 100 % corresponde al tamaño normal de cada especie. El impacto indicado es el último.'))
  if(pages>1){
   footer.querySelector('span').textContent='Página '+page+' de '+pages
   prev.disabled=page<=1
   next.disabled=page>=pages
   footer.hidden=false
  }
 }
 async function load(n=1){
  active?.abort()
  const controller=active=new AbortController()
  page=n
  for(const [i,b] of [...nav.children].entries())b.setAttribute('aria-pressed',String(local===(i===1)))
  for(const b of filters.children){
   b.hidden=local&&b.dataset.kind==='hunt'
   b.setAttribute('aria-pressed',String(b.dataset.kind===kind))
  }
  clear.hidden=kind==='all'
  scroll.scrollTop=0
  footer.hidden=true
  one('.capHeading h3').textContent=labels[kind]
  body.setAttribute('aria-busy','true')
  body.replaceChildren(el('p','capNotice','Cargando capturas…'))
  try{
   const data=local?readSoloCaptures(user?.id,kind,n):await request('history/captures?kind='+kind+'&page='+n,undefined,controller.signal)
   if(!controller.signal.aborted)paint(data)
  }catch{
   if(controller.signal.aborted)return
   const message=el('p','capNotice','No se han podido cargar tus capturas.')
   const retry=el('button','','Reintentar')
   message.setAttribute('role','alert')
   retry.onclick=()=>{scroll.focus();load(n)}
   message.append(retry)
   body.replaceChildren(message)
  }finally{if(!controller.signal.aborted)body.removeAttribute('aria-busy')}
 }
 for(const [i,b] of [...nav.children].entries())b.onclick=()=>{
  local=i===1
  kind='all'
  for(const b of filters.children){
   b.querySelector('strong').textContent='–'
   b.querySelector('small').textContent=''
  }
  load()
 }
 clear.onclick=()=>{kind='all';scroll.focus();load()}
 function change(step){
  if(footer.hidden||(step<0?prev:next).disabled)return
  scroll.focus({preventScroll:true})
  load(page+step)
 }
 prev.onclick=()=>change(-1)
 next.onclick=()=>change(1)
 dialog.onkeydown=e=>{
  e.stopPropagation()
  if(['PageUp','PageDown'].includes(e.key)&&!footer.hidden){
   e.preventDefault()
   change(e.key==='PageUp'?-1:1)
  }
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  const group=e.target.closest('nav,.capFilters')
  if(!group)return
  e.preventDefault()
  const options=[...group.children].filter(b=>!b.hidden)
  const b=options[(options.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)+options.length)%options.length]
  b.focus()
  if(b.getAttribute('aria-pressed')!=='true')b.click()
 }
 dialog.onkeyup=e=>e.stopPropagation()
 dialog.onclose=()=>{active?.abort();dialog.remove()}
 document.body.append(dialog)
 dialog.showModal()
 load()
 const initial=request?nav.firstElementChild:filters.firstElementChild
 initial.focus()
}
