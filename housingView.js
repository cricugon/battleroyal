import {createHousingField} from './housingField.js'
import {createHousingScene} from './housingScene.js'
import {createSphinxScene} from './sphinxScene.js'
import {TITLE as sphinxTitle,PRICE as extra,RADIUS,destination,arrived} from './shared/sphinx.js'
import {dialogue as sphinxDialogue} from './shared/sphinxDialogue.js'
import {TITLE,PRICE,START,ROOF,dialogue,canStartHousing,atPatio,inConversation,isFilm} from './shared/housing.js'

const layout=`
 <section id="housingChoice" role="group" aria-labelledby="housingFlat" hidden>
  <div class="offerTop"><b>Reserva de vivienda</b><span>Saldo <strong></strong></span></div>
  <h2 id="housingFlat"></h2>
  <p id="housingTerms"></p>
  <div class="offerButtons">
   <button id="housingReject" type="button">Rechazar oferta</button>
   <button id="housingPay" type="button" aria-describedby="housingTerms">
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>
    <span>Pagar ${PRICE} monedas</span>
   </button>
  </div>
 </section>`
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}

export function createHousingView(scene,root,send,driverModel){
 const field=createHousingField(scene),movie=createHousingScene(scene)
 let sphinxMovie,second=false
 root.insertAdjacentHTML('beforeend',layout)
 const panel=root.querySelector('#housingChoice')
 const pay=panel.querySelector('#housingPay'),reject=panel.querySelector('#housingReject')
 const balance=panel.querySelector('strong'),home=panel.querySelector('h2'),terms=panel.querySelector('p')
 const buttons=panel.querySelector('.offerButtons')
 function decide(buy){
  if(panel.hidden||buttons.hidden||buy&&pay.disabled)return
  send((second?'sphinx':'housing')+(buy?'Pay':'Reject'))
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
  sphinxMovie?.hide()
 }
 function paint(p,m,playing,now,car){
  second=m?.kind==='sphinx'||!m&&p.sphinxReady
  const active=m?.kind==='housing'||m?.kind==='sphinx'
  const facing=active&&inConversation(m.phase)
  const film=active&&(facing||(second?!!sphinxDialogue[m.phase]:isFilm(m.phase)))
  const offer=playing&&facing
  const opening=panel.hidden&&offer
  panel.hidden=!offer
  if(offer){
   const price=second?extra:PRICE,wallet=p.wallet??0,short=wallet<price
   const amount=second?'1.000':String(PRICE)
   buttons.hidden=m.phase==='saving'
   pay.disabled=short
   write(panel.querySelector('.offerTop b'),second?'Aportación a la obra':'Reserva de vivienda')
   write(pay.querySelector('span'),'Pagar '+amount+' monedas')
   write(reject,second?'No pagar':'Rechazar oferta')
   write(balance,String(wallet))
   write(home,second?'¿1.000 monedas más?':m.flat[0].toUpperCase()+m.flat.slice(1))
   write(terms,buttons.hidden?'Guardando tu decisión…':
    m.error==='connection'?'No se pudo confirmar la operación. Vuelve a intentarlo.':
    short?'Te faltan '+(price-wallet)+' monedas para '+(second?'pagar':'reservar')+'. Puedes volver más adelante.':
    second?'El ático se lo queda él. Tu reserva del '+m.flat+' sigue en pie decidas lo que decidas. Si pagas, se descontarán 1.000 monedas al terminar.':
    'Al terminar pagarás '+PRICE+' monedas y la reserva será definitiva.')
   if(opening&&!buttons.hidden)reject.focus({preventScroll:true})
  }
  if(!film||second)movie.hide()
  if(!film||!second)sphinxMovie?.hide()
  if(second){
   p.housingMarker=null
   if(film){
    field.hide()
    sphinxMovie??=createSphinxScene(scene,driverModel)
    const age=Math.max(0,(now-m.since)/1000)
    const line=sphinxDialogue[m.phase]?.find(row=>age<row[1])
    return {film,facing,title:sphinxTitle,where:m.phase==='load'?'Súper M · Huertas 16':'Mayor 31',
     view:sphinxMovie.update(m.phase,age),row:line&&[...line.slice(0,3),line[3].replace('{vivienda}',m.flat)]}
   }
   const driving=active&&car&&p.vehicle===m.carId
   const pickup=m?.phase==='pickup'
   const point=!m?START:driving?destination(m.phase):car
   const kind=!m?p.housingBusy?'busy':'start':!driving?'mini':pickup?'load':'dump'
   const label=!m?p.housingBusy?'Misión ocupada':sphinxTitle:!driving?'Ribera granate':pickup?'Súper M · Huertas 16':'Casa del Inversor'
   const distance=point?Math.hypot(p.x-point.x,p.z-point.z):Infinity
   if(point)p.housingMarker={x:point.x,z:point.z,kind,label,mission:'sphinx'}
   field.paint(distance<160?point:null,kind,now,driving?RADIUS:undefined)
   if(!m)return atPatio(p)?{near:true,second,title:sphinxTitle}:{}
   const here=driving&&distance<=RADIUS
   const ready=driving&&arrived(car,point)
   const goal=!driving?'Sube al Ribera granate marcado':pickup?'Aparca delante de Súper M en Huertas, 16':'Sube la esfinge a la fuente junto a Mayor, 31'
   const prompt=pickup?'Cargar la esfinge':'Entregar la esfinge'
   return {title:sphinxTitle,line:ready?pickup?'Ayuda al Tendero a meter la esfinge en el maletero.':'El Inversor te espera junto a la fuente.':
    here?'Frena dentro del círculo.':goal+(point?' · '+Math.round(distance)+' m':'.'),action:ready?'sphinxAct':null,prompt}
  }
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
