import {createFiestaScene} from './fiestaScene.js'
import {beacon} from './mowingField.js'
import {ground} from './world.js'
import {START,START_RADIUS,PARK,HOTEL,STOP,TURN,PRICE,canStartFiesta,isFilm} from './shared/fiesta.js'
import {fiestaMusic} from './sound.js'

const layout=`
 <section id="fiestaChoice" role="group" aria-labelledby="fineTitle" hidden>
  <div><b>Guardia Civil</b><span>Saldo <strong></strong></span></div>
  <h2 id="fineTitle">Alto en la N-322</h2>
  <p></p>
  <footer>
   <button id="fiestaReturn" type="button">Dar la vuelta</button>
   <button id="fiestaPay" type="button">Pagar ${PRICE} monedas</button>
  </footer>
 </section>`
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export function createFiestaView(scene,root,send,driverModel){
 const movie=createFiestaScene(scene,driverModel)
 const marker=beacon()
 scene.add(marker.group,marker.diamond)
 root.insertAdjacentHTML('beforeend',layout)
 const panel=root.querySelector('#fiestaChoice')
 const pay=panel.querySelector('#fiestaPay'),back=panel.querySelector('#fiestaReturn')
 const terms=panel.querySelector('p'),wallet=panel.querySelector('strong')
 function decide(buy){
  if(panel.hidden||back.disabled||buy&&pay.disabled)return
  send(buy?'fiestaPay':'fiestaReturn')
 }
 back.onclick=()=>decide(false)
 pay.onclick=()=>decide(true)
 function key(e){
  if(panel.hidden)return
  e.preventDefault()
  if(e.repeat||back.disabled)return
  if(e.code==='Enter'||e.code==='NumpadEnter')return decide(document.activeElement===pay)
  if(['Tab','ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].includes(e.code)){
   const next=e.code==='Tab'?document.activeElement===back:['ArrowDown','ArrowRight'].includes(e.code)
   ;(next&&!pay.disabled?pay:back).focus({preventScroll:true})
  }
 }
 function choice(p,m,playing){
  const open=playing&&m?.phase==='choice',first=panel.hidden
  panel.hidden=!open
  if(!open)return
  const balance=p.wallet??0,short=balance<PRICE
  back.disabled=!!m.saving
  pay.disabled=short||back.disabled
  write(wallet,String(balance))
  write(terms,m.saving?'Comprobando el pago…':m.error==='connection'?'No se ha podido confirmar el pago. Comprueba tu conexión.':
   short?'Te faltan '+(PRICE-balance)+' monedas. Puedes volver hacia la Venta Bonanza.':
   `Se descontarán ${PRICE} monedas de tu cuenta ahora. Dar la vuelta es gratis.`)
  if(first&&!back.disabled)back.focus({preventScroll:true})
 }
 function hide(){
  panel.hidden=true
  marker.group.visible=marker.diamond.visible=false
  movie.hide()
  fiestaMusic()
 }
 function paint(p,job,car,busy,playing,now){
  const m=job?.kind==='fiesta'?job:null
  choice(p,m,playing)
  p.fiestaMarker=null
  marker.group.visible=marker.diamond.visible=false
  if(!m)movie.dispose()
  if(!m&&job){hide();return}
  // Cargar la actuación al divisar la patrulla, mientras aún queda viaje.
  fiestaMusic(playing&&m?.phase==='outro'?(now-m.since)/1000:undefined,playing&&m?.warningAt!=null)
  if(m&&isFilm(m.phase))return
  if(m&&playing)movie.paint(m,p,car,now)
  else movie.hide()
  let point,kind,label,line,radius=3
  if(!m){
   point=START;kind=busy?'busy':'start';radius=START_RADIUS
  }else if(!car||p.vehicle!==m.carId||m.phase==='board'){
   point=car||PARK;kind='pickup';label='Pickup';radius=1.92
   line=car?.driver!=null&&p.vehicle!==m.carId?'Han cogido tu pickup. Recupérala para seguir.':m.phase==='board'?'Sube a la pickup marcada junto a las casetas.':'Vuelve a subir a la pickup marcada.'
  }else if(m.phase==='outbound'){
   point=HOTEL;kind='load';label='Los músicos';radius=5
   line='Sigue la N-322 hacia Albacete. Recoge al grupo en la Venta Bonanza.'
  }else if(m.phase==='return'){
   point=STOP;kind='checkpoint';label='Alto · Guardia Civil'
   line=m.warningAt!=null?'¡Alto! Acércate a la patrulla en la avenida del Ayuntamiento.':'Vuelve al ferial por la N-322. Entra por la avenida del Ayuntamiento.'
  }else if(m.phase==='detour'){
   point=TURN;kind='turn';label='Hacia la Venta'
   line='Control cerrado. Sigue por la N-322 hacia la Venta hasta que te avise Rafa.'
  }else{
   point=PARK;kind='dump';label='Casetas';radius=5
   line=m.clearAt!=null&&now-m.clearAt<9200?'Da media vuelta por la derecha y regresa al ferial.':
    'Lleva a los músicos y su equipo a las casetas del ferial.'
  }
  const gap=distance(p,point)
  p.fiestaMarker={x:point.x,z:point.z,kind,label,mission:'fiesta'}
  if(playing&&gap<175){
   marker.group.visible=true
   marker.diamond.visible=gap>radius
   marker.update({...point,y:point.y??ground(point.x,point.z)},kind,now,radius)
  }
  return {point,line,near:!m&&canStartFiesta(p)}
 }
 return {movie,paint,hide,key}
}
