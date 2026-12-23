import {createHousingField} from './housingField.js'
import {createHousingScene} from './housingScene.js'
import {TITLE,PRICE,START,ROOF,dialogue,canStartHousing,inConversation,isFilm} from './shared/housing.js'

const layout=`
 <section id="housingChoice" role="group" aria-labelledby="housingFlat" hidden>
  <div class="offerTop"><b>Reserva de vivienda</b><span>Saldo <strong></strong></span></div>
  <h2 id="housingFlat"></h2>
  <p id="housingTerms"></p>
  <div class="offerButtons">
   <button id="housingReject" type="button">Rechazar oferta</button>
   <button id="housingPay" type="button" aria-describedby="housingTerms">
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>
    Pagar ${PRICE} monedas
   </button>
  </div>
 </section>`
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}

export function createHousingView(scene,root,send){
 const field=createHousingField(scene),movie=createHousingScene(scene)
 root.insertAdjacentHTML('beforeend',layout)
 const panel=root.querySelector('#housingChoice')
 const pay=panel.querySelector('#housingPay'),reject=panel.querySelector('#housingReject')
 const balance=panel.querySelector('strong'),home=panel.querySelector('h2'),terms=panel.querySelector('p')
 const buttons=panel.querySelector('.offerButtons')
 function decide(buy){
  if(panel.hidden||buttons.hidden||buy&&pay.disabled)return
  send(buy?'housingPay':'housingReject')
 }
 reject.onclick=()=>decide(false)
 pay.onclick=()=>decide(true)
 function key(e){
  const k=e.code
  if(!['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','NumpadEnter','Space'].includes(k))return
  e.preventDefault()
  if(panel.hidden||buttons.hidden||e.repeat)return
  const toPay=k==='ArrowRight'||k==='ArrowDown'||k==='Tab'&&document.activeElement===reject
  if(k==='Enter'||k==='NumpadEnter')return decide(document.activeElement===pay)
  if(k!=='Space')(toPay&&!pay.disabled?pay:reject).focus({preventScroll:true})
 }
 function hide(){
  panel.hidden=true
  field.hide()
  movie.hide()
 }
 function paint(p,m,playing,now){
  const active=m?.kind==='housing'
  const facing=active&&inConversation(m.phase)
  const film=active&&(facing||isFilm(m.phase))
  const offer=playing&&facing
  const opening=panel.hidden&&offer
  panel.hidden=!offer
  if(offer){
   const wallet=p.wallet??0,short=wallet<PRICE
   buttons.hidden=m.phase==='saving'
   pay.disabled=short
   write(balance,String(wallet))
   write(home,m.flat[0].toUpperCase()+m.flat.slice(1))
   write(terms,buttons.hidden?'Guardando tu decisión…':
    m.error==='connection'?'No se pudo confirmar la operación. Vuelve a intentarlo.':
    short?'Te faltan '+(PRICE-wallet)+' monedas para reservar. Puedes volver más adelante.':
    'Al terminar pagarás '+PRICE+' monedas y la reserva será definitiva.')
   if(opening&&!buttons.hidden)reject.focus({preventScroll:true})
  }
  if(!film)movie.hide()
  let point,kind
  if(!m&&!p.housingReserved){
   point=START
   kind=p.housingBusy?'busy':'start'
  }else if(active&&!film){
   kind=m.phase==='climb'?'roof':'return'
   point=kind==='roof'?ROOF:START
  }
  p.housingMarker=point?{...point,kind,mission:'housing'}:null
  field.paint(point&&Math.hypot(p.x-point.x,p.z-point.z)<160?point:null,kind,now)
  return {film,facing,near:!m&&canStartHousing(p)}
 }
 return {movie,dialogue,title:TITLE,paint,key,hide}
}
