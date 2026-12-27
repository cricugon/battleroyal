import {crops} from '../shared/farming.js'
import {navigate} from '../gamepadMenu.js'
import {coinIcon} from './coinIcon.js'

function details(el,plot){
 const seeds=Object.entries(plot.seeds).filter(([,n])=>n>0)
 el.innerHTML=`<span><strong></strong><small></small></span>
  <b>${coinIcon}<span></span></b><small>Semillas que recuperas</small><span></span>`
 el.querySelector('strong').textContent=plot.id
 el.querySelector('small').textContent=plot.area.toLocaleString('es-ES')+' m²'
 el.querySelector('b span').textContent=plot.price.toLocaleString('es-ES')+(plot.price===1?' moneda':' monedas')
 el.lastElementChild.textContent=seeds.map(([key,n])=>crops[key].name+' × '+n).join(' · ')||'Ninguna'
}

export function choosePlotReturn({plots},request){
 const dialog=document.createElement('dialog')
 dialog.id='plotReturn'
 dialog.setAttribute('aria-labelledby','returnTitle')
 dialog.setAttribute('aria-describedby','returnInfo')
 dialog.innerHTML=`<div class="eyebrow"><i></i><i></i><i></i><span>Todos contra todos · La Vega</span></div>
  <h2 id="returnTitle"></h2><p id="returnInfo" aria-live="polite"></p>
  <div class="returnPlots"></div><div class="returnSummary" hidden></div>
  <div class="actions">
   <button data-menu>Volver al menú</button>
   <button data-change hidden>Elegir otra</button>
   <button data-confirm class="primary" hidden>Confirmar y entrar</button>
  </div>`
 const get=s=>dialog.querySelector(s)
 const list=get('.returnPlots'),summary=get('.returnSummary'),change=get('[data-change]'),confirm=get('[data-confirm]')
 let selected,sending=false,receipt,error
 function show(plot){
  selected=plot
  list.hidden=!!plot
  summary.hidden=change.hidden=confirm.hidden=!plot
  get('h2').textContent=plot?'¿Devolver la huerta '+plot.id+'?':'Elige una huerta para devolver'
  get('p').textContent=plot?
   'La parcela quedará libre y se retirarán todos sus cultivos. Esta devolución es definitiva.':
   'El límite es de dos huertas por jugador. Para entrar, devuelve una al Ayuntamiento. Recuperarás su precio de coste y las semillas plantadas.'
  if(plot)details(summary,plot)
  dialog.scrollTop=0
 }
 for(const plot of plots){
  const b=document.createElement('button')
  b.dataset.plot=plot.id
  details(b,plot)
  b.onclick=()=>{show(plot);change.focus()}
  list.append(b)
 }
 show()
 get('[data-menu]').onclick=()=>dialog.close()
 change.onclick=()=>{
  const previous=list.children[plots.indexOf(selected)]
  show()
  previous.focus()
 }
 dialog.onkeydown=e=>{
  const direction={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}[e.key]
  if(direction){e.preventDefault();navigate(dialog,direction)}
  if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()
 }
 dialog.oncancel=e=>{if(sending)e.preventDefault()}
 confirm.onclick=async()=>{
  if(!selected||sending)return
  sending=true
  for(const button of dialog.querySelectorAll('button'))button.disabled=true
  confirm.textContent='Devolviendo…'
  try{
   receipt=await request('plot-return',{plot:selected.id,rev:selected.rev})
   if(receipt?.plot!==selected.id)throw new Error('No se pudo confirmar la devolución. Vuelve a consultar tus huertas.')
  }catch(e){error=e}
  dialog.close()
 }
 document.body.append(dialog)
 return new Promise((resolve,reject)=>{
  dialog.onclose=()=>{
   dialog.remove()
   if(error)reject(error)
   else resolve(receipt)
  }
  dialog.showModal()
 })
}
