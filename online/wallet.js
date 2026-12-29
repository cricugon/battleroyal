import {coinIcon} from './coinIcon.js'

const filters={all:'Todos',income:'Ingresos',expense:'Gastos'}
const empty={all:'Todavía no hay movimientos en tu cuenta.',income:'Todavía no tienes ingresos registrados.',expense:'Todavía no tienes gastos registrados.'}
const money=new Intl.NumberFormat('es-ES',{useGrouping:'always'})
const date=new Intl.DateTimeFormat('es-ES',{day:'2-digit',month:'short',year:'numeric'})
const hour=new Intl.DateTimeFormat('es-ES',{hour:'2-digit',minute:'2-digit'})
const sign=n=>(n<0?'−':'+')+money.format(Math.abs(n))

export function walletNote({opening,partial,since}){
 if(!partial&&!opening)return ''
 const start=Number.isSafeInteger(since)&&since>0&&since<=8640000000000000?
  'Registro completo desde el '+date.format(since)+' a las '+hour.format(since):''
 const amount=opening==null?'':money.format(opening)+(Math.abs(opening)===1?' moneda':' monedas')
 const first=start?start+(amount?', con '+amount:'')+'.':amount?'Saldo al inicio del registro reciente · '+amount+'.':''
 return [first,partial?'Los totales incluyen los movimientos anteriores que se han podido recuperar.':''].filter(Boolean).join(' ')
}

// El servidor identifica al titular por la sesión. Si cambió en otra
// pestaña, descartar la respuesta antes de mostrar saldos o conceptos.
export async function walletPage(request,userId,filter,page,signal){
 if(!userId||typeof filter!=='string'||!Object.hasOwn(filters,filter)||!Number.isSafeInteger(page)||page<1||page>999999999)throw new Error('Consulta no válida')
 const data=await request('wallet?filter='+filter+'&page='+page,undefined,signal)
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
   <span role="status"></span>
  </nav>
  <div class="waScroll" tabindex="0" aria-label="Movimientos de monedas">
   <p class="waDuel" hidden></p>
   <p class="waNote" hidden></p>
   <div class="waList"></div>
  </div>
  <footer hidden><button type="button">‹ Anterior</button><span aria-live="polite"></span><button type="button">Siguiente ›</button></footer>`
 const one=q=>dialog.querySelector(q)
 const tabs=[...dialog.querySelectorAll('nav button')],count=one('nav span'),scroll=one('.waScroll')
 const note=one('.waNote'),list=one('.waList'),footer=one('footer')
 const prev=footer.firstElementChild,next=footer.lastElementChild
 const totals=[one('.waTotals b'),one('.waIncome strong'),one('.waExpense strong')]
 one('bdi').textContent=user.name
 if(carried!=null){
  one('.waDuel').hidden=false
  one('.waDuel').textContent='Duelo · Llevas '+money.format(carried)+(carried===1?' moneda encima.':' monedas encima.')+' Si el duelo da premios, al terminar se sumarán las que conserves.'
 }
 let active,filter='all',page=1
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
  list.replaceChildren(items.length?body:el('p','waMessage',empty[filter]))
  totals[0].textContent=money.format(balance)
  totals[1].textContent=income?sign(income):'0'
  totals[2].textContent=expense?sign(-expense):'0'
  note.textContent=walletNote(data)
  note.hidden=!note.textContent
  count.textContent=money.format(total)+(total===1?' movimiento':' movimientos')
  page=data.page
  footer.hidden=pages<=1
  prev.disabled=page<=1
  next.disabled=page>=pages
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
   const data=await walletPage(request,user.id,kind,n,controller.signal)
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
 prev.onclick=()=>load(filter,page-1)
 next.onclick=()=>load(filter,page+1)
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
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='KeyL'||e.code==='KeyP'){
   e.preventDefault()
   if(!e.repeat)leave(e)
  }else if(e.key==='PageUp'||e.key==='PageDown'){
   e.preventDefault()
   if(!footer.hidden)(e.key==='PageUp'?prev:next).click()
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
