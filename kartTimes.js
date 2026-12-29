import {attributes,slots,installed,kartStats} from './shared/kartParts.js'
import {navigate} from './gamepadMenu.js'

export async function kartRequest(q){
 const timed=q.op==='lap'||q.op==='start',body=JSON.stringify(q)
 const res=await fetch('/api/kart',{method:'POST',headers:{'Content-Type':'application/json'},body,
  keepalive:q.op==='lap'&&body.length<60000,
  ...(timed&&{signal:AbortSignal.timeout(8000)})})
 const data=await res.json().catch(()=>null)
 if(!res.ok||!data)throw Object.assign(Error(data?.error||'No se pudo conectar con el circuito.'),{status:res.status})
 return data
}

// Conservar cada vuelta hasta recibir su confirmación. Un corte mientras
// se guarda la primera no obliga a parar ni a enviar la segunda antes.
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
export function lapQueue(report,send=kartRequest,wait=delay){
 let tail=Promise.resolve(),closed=false
 async function save(op){
  let backoff=500
  while(!closed){
   let r
   try{r=await send(op)}
   catch(e){
    if(e.status>=400&&e.status<500&&![408,425,429].includes(e.status))r={error:e.message}
   }
   if(closed)return
   if(r?.seq===op.seq&&Number.isFinite(r.ms)){
    report((r.record?'Récord personal  ':'Vuelta '+r.seq+'  ')+formatTime(r.ms)+'  ·  Mejor '+formatTime(r.best))
    return
   }
   if(r?.error&&!r.retry){
    report('Vuelta '+op.seq+' sin registrar · '+r.error)
    return
   }
   if(backoff===500)report('Guardando vuelta '+op.seq+'… Puedes seguir conduciendo.')
   await wait(Math.max(backoff,r?.retry||0))
   backoff=Math.min(backoff*2,8000)
  }
 }
 return {
  push(op){tail=tail.then(()=>save(op))},
  // Salir, volver a Meta y abrir los tiempos no dependen de recuperar la red.
  settle(){
   let timer
   const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(false),1200)})
   return Promise.race([tail.then(()=>true),timeout]).finally(()=>clearTimeout(timer))
  },
  close(){closed=true}
 }
}

export function formatTime(ms){
 if(!Number.isFinite(ms)||ms<0)return '--:--.---'
 const n=Math.floor(ms)
 const pad=(v,length=2)=>String(v).padStart(length,'0')
 return pad(Math.floor(n/60000))+':'+pad(Math.floor(n/1000)%60)+'.'+pad(n%1000,3)
}

const date=new Intl.DateTimeFormat('es-ES',{dateStyle:'short',timeStyle:'short'})
const hex=color=>'#'+color.toString(16).padStart(6,'0')
const views={best:'Por piloto',mine:'Mis vueltas',all:'Todas'}
function setup(equipped){
 const stats=kartStats(equipped)
 const details=document.createElement('section')
 details.className='ktParts'
 const items=Object.entries(slots).map(([key,title])=>{
  const part=installed(equipped,key)
  const tint=part.color==null?'':'<i style="background:'+hex(part.color)+'"></i>'
  return '<div><dt>'+title+'</dt><dd>'+tint+part.name+'</dd></div>'
 })
 const gauges=Object.entries(attributes).map(([key,title])=>{
  const pct=Math.round((stats[key]-1)*100)
  const diff=pct?(pct>0?'+':'')+pct+'%':'Serie'
  return '<span>'+title+' <b class="'+(pct>0?'ktFaster':pct<0?'ktSlower':'')+'">'+diff+'</b></span>'
 })
 details.innerHTML='<h3>Montaje de esta vuelta</h3><dl>'+items.join('')+'</dl><div>'+gauges.join('')+'</div>'
 return details
}

function lapRow({ms,at,name,me,equipped},pos,best){
 const row=document.createElement('li'),button=document.createElement('button')
 const diff=ms-best
 button.className='ktLap'+(me?' ktMe':'')
 button.setAttribute('aria-expanded','false')
 button.innerHTML='<span class="ktRank"></span><span class="ktPilot"><b></b><small></small></span>'+
  '<span class="ktNumber"></span><time></time><span class="ktDelta"></span>'+
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
 button.querySelector('.ktRank').textContent=pos||'·'
 button.querySelector('.ktPilot b').textContent=name+(me?' · Tú':'')
 button.querySelector('small').textContent=date.format(at)
 const number=button.querySelector('.ktNumber')
 number.textContent=installed(equipped,'plate').number
 number.style.borderColor=hex(installed(equipped,'accent').color)
 number.style.background=hex(installed(equipped,'paint').color)
 button.querySelector('time').textContent=formatTime(ms)
 const delta=button.querySelector('.ktDelta')
 if(best){
  if(diff)delta.classList.add(diff<0?'ktFaster':'ktSlower')
  delta.textContent=diff?(diff>0?'+':'')+(diff/1000).toFixed(3)+' s':'Igual'
 }else delta.textContent='—'
 row.append(button)
 button.onclick=()=>{
  const expand=!row.querySelector('section')
  button.setAttribute('aria-expanded',String(expand))
  if(expand){
   row.append(setup(equipped))
   row.scrollIntoView({block:'nearest'})
  }else row.lastChild.remove()
 }
 return row
}

export function openTimes(onClose){
 const dialog=document.createElement('dialog')
 dialog.id='kartTimes'
 dialog.className='ktTimes'
 dialog.setAttribute('aria-label','Tiempos de Circuito')
 dialog.innerHTML='<header><h2><small>Circuito de Robledo</small>Clasificación</h2>'+
  '<div><small>Tu récord</small><strong></strong></div>'+
  '<button aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button></header>'+
  '<nav aria-label="Orden de vueltas">'+Object.entries(views).map(([key,title])=>
   '<button data-view="'+key+'">'+title+'</button>').join('')+'</nav>'+
  '<div class="ktHead"><span></span><span>Piloto</span><span>Kart</span><span>Vuelta</span><span>Dif. contigo</span></div>'+
  '<div class="ktBody histScroll"><ol></ol><p role="status"></p></div>'+
  '<footer class="histPages"><button class="histPrev">‹ Anterior</button><span></span><button class="histNext">Siguiente ›</button></footer>'
 document.body.append(dialog)
 const el=q=>dialog.querySelector(q),list=el('ol'),msg=el('p')
 const prev=el('.histPrev'),next=el('.histNext')
 let view='best',page=0,token=0,closed=false
 async function load(focusRows=false){
  const request=++token
  for(const tab of el('nav').children)tab.setAttribute('aria-pressed',String(tab.dataset.view===view))
  el('.ktHead span').textContent=view==='mine'?'':'N.º'
  el('footer span').textContent='Pág. '+(page+1)
  el('.ktBody').setAttribute('aria-busy','true')
  list.replaceChildren()
  msg.textContent='Cargando vueltas…'
  next.disabled=prev.disabled=true
  el('nav [aria-pressed=true]').focus({preventScroll:true})
  try{
   const data=await kartRequest({op:'times',view,page})
   if(closed||request!==token)return
   if(data.error)throw Error(data.error)
   el('header strong').textContent=formatTime(data.best)
   for(const [index,row] of data.rows.entries()){
    list.append(lapRow(row,view==='mine'?0:page*10+index+1,data.best))
   }
   if(focusRows===true)el('.ktLap')?.focus({preventScroll:true})
   next.disabled=!data.more
   msg.textContent=data.rows.length?'':view==='mine'?'Aún no has completado ninguna vuelta.':'Todavía no hay vueltas registradas.'
  }catch(error){
   if(closed||request!==token)return
   msg.textContent=error.message
   const retry=document.createElement('button')
   retry.textContent='Reintentar'
   retry.onclick=load
   msg.append(retry)
  }finally{
   if(request===token&&!closed){
    el('.ktBody').removeAttribute('aria-busy')
    prev.disabled=!page
   }
  }
 }
 for(const tab of el('nav').children)tab.onclick=()=>{view=tab.dataset.view;page=0;load()}
 prev.onclick=()=>{page--;load(true)}
 next.onclick=()=>{page++;load(true)}
 function close(){
  if(closed)return
  closed=true
  dialog.close()
  dialog.remove()
  onClose?.()
 }
 el('header button').onclick=close
 dialog.addEventListener('close',close)
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation()
  const key={ArrowLeft:'west',ArrowRight:'east',ArrowUp:'up',ArrowDown:'down',
   KeyQ:'pagePrev',KeyE:'pageNext',PageUp:'pagePrev',PageDown:'pageNext'}[e.code]
  if(key){
   e.preventDefault()
   navigate(dialog,key)
  }
 })
 dialog.showModal()
 el('header strong').textContent=formatTime()
 load()
 return close
}
