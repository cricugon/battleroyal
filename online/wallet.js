import {coinIcon} from './coinIcon.js'

const filters={all:'Todos',income:'Ingresos',expense:'Gastos'}
const periods={all:'Desde siempre',today:'Hoy',week:'Últimos 7 días',month:'Últimos 30 días',year:'Este año',legacy:'Anteriores al registro'}
const empty={all:'No hay movimientos',income:'No hay ingresos',expense:'No hay gastos'}
const money=new Intl.NumberFormat('es-ES',{useGrouping:'always'})
const timeZone='Europe/Madrid'
const date=new Intl.DateTimeFormat('es-ES',{timeZone,day:'2-digit',month:'short',year:'numeric'})
const hour=new Intl.DateTimeFormat('es-ES',{timeZone,hour:'2-digit',minute:'2-digit'})
const sign=n=>(n<0?'−':'+')+money.format(Math.abs(n))

export function walletNote({opening,partial,since,recovered}){
 if(!partial&&!opening)return ''
 const start=Number.isSafeInteger(since)&&since>0&&since<=8640000000000000?
  'Registro completo desde el '+date.format(since)+' a las '+hour.format(since):''
 const amount=opening==null?'':money.format(opening)+(Math.abs(opening)===1?' moneda':' monedas')
 const first=start?start+(amount?', con '+amount:'')+'.':amount?'Saldo al inicio del registro reciente · '+amount+'.':''
 if(!partial)return first
 const past=recovered===0?'No se conservan movimientos anteriores.':
  recovered===1?'De antes solo se pudo recuperar un movimiento.':
  Number.isSafeInteger(recovered)?'De antes solo se pudieron recuperar '+money.format(recovered)+' movimientos.':
  'Solo se muestran los movimientos anteriores que se han podido recuperar.'
 return [first,past].filter(Boolean).join(' ')
}

// El servidor identifica al titular por la sesión. Si cambió en otra
// pestaña, descartar la respuesta antes de mostrar saldos o conceptos.
export async function walletPage(request,userId,filter,page,signal,period='all'){
 if(!userId||typeof filter!=='string'||!Object.hasOwn(filters,filter)||typeof period!=='string'||!Object.hasOwn(periods,period)||
  !Number.isSafeInteger(page)||page<1||page>999999999)throw new Error('Consulta no válida')
 const data=await request('wallet?filter='+filter+'&page='+page+'&period='+period,undefined,signal)
 if(data.userId!==userId)throw Object.assign(new Error('Sesión cambiada'),{status:401})
 return data
}

function el(tag,cls='',text){
 const node=document.createElement(tag)
 if(cls)node.className=cls
 if(text!=null)node.textContent=text
 return node
}

function movement({at,label,amount,balance,legacy}){
 const row=el('tr',amount>0?'waIncome':'waExpense')
 const when=el('td','waDate'),time=el('time')
 time.dateTime=new Date(at).toISOString()
 time.append(date.format(at),el('span','',hour.format(at)))
 when.append(time)
 const what=el('td','waWhat',label)
 if(legacy)what.append(el('small','','Recuperado'))
 const after=el('td','waAfter',balance==null?'—':money.format(balance))
 if(balance==null)after.setAttribute('aria-label','Saldo de entonces desconocido')
 row.append(when,what,el('td','waDelta',sign(amount)),after)
 return row
}

export function openWallet(user,request,{dismiss,onBalance,carried=null}={}){
 const dialog=el('dialog')
 dialog.id='walletHistory'
 dialog.setAttribute('aria-labelledby','waTitle')
 dialog.innerHTML=`
  <header>
   <div><small>MI CUENTA · <bdi></bdi></small><h2 id="waTitle">Extracto de monedas</h2></div>
   <button type="button" class="waRefresh" aria-label="Actualizar extracto" title="Actualizar extracto">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 9a8.6 8.6 0 1 0 .4 5M20 4v5h-5"/></svg>
   </button>
   <button type="button" class="waClose" aria-label="Cerrar extracto" title="Cerrar extracto">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14m0-14L5 19"/></svg>
   </button>
  </header>
  <div class="waTotals">
   <div><span>Saldo actual</span><strong>${coinIcon}<b></b></strong></div>
   <div class="waIncome"><span>Ingresos</span><strong></strong></div>
   <div class="waExpense"><span>Gastos</span><strong></strong></div>
  </div>
  <nav aria-label="Filtrar movimientos">
   ${Object.entries(filters).map(([key,title])=>`<button type="button" data-filter="${key}">${title}</button>`).join('')}
   <select class="waPeriod" aria-label="Periodo del extracto">
    ${Object.entries(periods).filter(([key])=>key!=='legacy').map(([key,title])=>`<option value="${key}">${title}</option>`).join('')}
   </select>
  </nav>
  <div class="waScroll" tabindex="0" aria-label="Movimientos de monedas">
   <div class="waScope"><span role="status"></span><span>Totales de todas las páginas · Hora de Madrid</span></div>
   <p class="waDuel" hidden></p>
   <p class="waNote" hidden></p>
   <div class="waList"></div>
  </div>
  <footer hidden>
   <button type="button" class="waFirst" title="Primera página (Inicio)" aria-label="Más recientes, primera página">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14m14-14-9 7 9 7"/></svg><b>Más recientes</b><b class="waShort">Primera</b>
   </button>
   <button type="button" class="waPrev" aria-label="Página anterior" title="Página anterior (Re Pág)">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
   </button>
   <span aria-live="polite"></span>
   <button type="button" class="waNext" aria-label="Página siguiente" title="Página siguiente (Av Pág)">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
   </button>
   <button type="button" class="waLast" title="Última página (Fin)" aria-label="Más antiguos, última página">
    <b>Más antiguos</b><b class="waShort">Última</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v14M5 5l9 7-9 7"/></svg>
   </button>
  </footer>`
 const one=q=>dialog.querySelector(q)
 const tabs=[...dialog.querySelectorAll('nav button')],count=one('.waScope span'),scroll=one('.waScroll')
 const period=one('.waPeriod')
 const note=one('.waNote'),list=one('.waList'),footer=one('footer')
 const first=one('.waFirst'),prev=one('.waPrev'),next=one('.waNext'),last=one('.waLast')
 const totals=[one('.waTotals b'),one('.waIncome strong'),one('.waExpense strong')]
 one('bdi').textContent=user.name
 if(carried!=null){
  one('.waDuel').hidden=false
  one('.waDuel').textContent='Duelo · Llevas '+money.format(carried)+(carried===1?' moneda encima.':' monedas encima.')+' Si el duelo da premios, al terminar se sumarán las que conserves.'
 }
 let active,filter='all',page=1,lastPage=1
 function close(){
  active?.abort()
  dialog.close()
  dialog.remove()
 }
 function leave(e){
  if(!dialog.open)return
  close()
  dismiss?.(e)
 }
 function paint(data){
  const {balance,income,expense,total,items,pages}=data
  const body=el('table')
  body.innerHTML='<thead><tr><th>Fecha y hora</th><th>Concepto</th><th>Importe</th><th>Saldo</th></tr></thead>'
  body.createTBody().append(...items.map(movement))
  const reason=period.value==='all'?' registrados.':period.value==='legacy'?' recuperados de antes del registro.':' en el periodo elegido.'
  list.replaceChildren(items.length?body:el('p','waMessage',empty[filter]+reason))
  if(data.partial&&!period.querySelector('[value=legacy]'))period.add(new Option(periods.legacy,'legacy'))
  totals[0].textContent=money.format(balance)
  totals[1].textContent=income?sign(income):'0'
  totals[2].textContent=expense?sign(-expense):'0'
  note.textContent=walletNote(data)
  note.hidden=!note.textContent
  count.textContent=money.format(total)+(total===1?' movimiento':' movimientos')
  page=data.page
  lastPage=pages
  footer.hidden=pages<=1
  first.disabled=prev.disabled=page<=1
  last.disabled=next.disabled=page>=pages
  footer.querySelector('span').textContent='Página '+page+' de '+pages
  onBalance?.(balance)
 }
 async function load(kind,n){
  active?.abort()
  const controller=active=new AbortController()
  filter=kind
  page=n
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.filter===kind))
  if(footer.contains(document.activeElement)||list.contains(document.activeElement))scroll.focus({preventScroll:true})
  scroll.scrollTop=0
  footer.hidden=note.hidden=true
  count.textContent=''
  for(const el of totals)el.textContent='—'
  list.setAttribute('aria-busy','true')
  list.replaceChildren(el('p','waMessage','Cargando movimientos…'))
  try{
   const data=await walletPage(request,user.id,kind,n,controller.signal,period.value)
   if(!controller.signal.aborted&&dialog.open)paint(data)
  }catch(error){
   if(controller.signal.aborted||!dialog.open)return
   const message=el('p','waMessage',error.status===401||error.status===403?
    'Tu sesión ha cambiado. Vuelve a iniciar sesión para consultar el extracto.':'No se pudo cargar el extracto.')
   const retry=el('button','','Reintentar')
   retry.type='button'
   retry.onclick=()=>load(kind,n)
   message.setAttribute('role','alert')
   message.append(retry)
   list.replaceChildren(message)
  }finally{if(!controller.signal.aborted)list.removeAttribute('aria-busy')}
 }
 for(const tab of tabs)tab.onclick=()=>{if(tab.dataset.filter!==filter)load(tab.dataset.filter,1)}
 period.onchange=()=>load(filter,1)
 first.onclick=()=>load(filter,1)
 prev.onclick=()=>load(filter,page-1)
 next.onclick=()=>load(filter,page+1)
 last.onclick=()=>load(filter,lastPage)
 one('.waRefresh').onclick=()=>load(filter,1)
 one('.waClose').onclick=leave
 dialog.oncancel=e=>{e.preventDefault();leave(e)}
 dialog.onclose=()=>{active?.abort();dialog.remove()}
 dialog.onclick=e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)leave(e)
 }
 dialog.onkeyup=e=>e.stopPropagation()
 dialog.onkeydown=e=>{
  e.stopPropagation()
  if(e.altKey||e.ctrlKey||e.metaKey||e.target===period)return
  if(e.code==='KeyL'||e.code==='KeyP'){
   e.preventDefault()
   if(!e.repeat)leave(e)
  }else if(['Home','End','PageUp','PageDown'].includes(e.key)){
   e.preventDefault()
   if(!footer.hidden)({Home:first,End:last,PageUp:prev,PageDown:next})[e.key].click()
  }else if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&tabs.includes(e.target)){
   e.preventDefault()
   const tab=tabs[(tabs.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length]
   tab.focus()
   tab.click()
  }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   scroll.scrollTop+=e.key==='ArrowDown'?54:-54
  }
 }
 document.body.append(dialog)
 dialog.showModal()
 load('all',1)
 tabs[0].focus()
 return {close}
}
