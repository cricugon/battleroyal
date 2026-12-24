import {by} from '../hud.js'
import {touchDevice} from '../touchDevice.js'
import {street} from '../world.js'
import {inBounds} from '../shared/perimeter.js'
import {AIR_RADIUS,AIR_DELAY,inStrike} from '../shared/streaks.js'
import {createAirstrikes} from './airstrike.js'
import {createDogs} from './dogs.js'
import {supportAudio,alertTone} from '../sound.js'

const text=(el,t)=>{if(el.textContent!==String(t))el.textContent=t}
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'
const scan=icon('<circle cx="12" cy="12" r="10"/><path d="M12 12 19 5M12 6a6 6 0 1 0 6 6"/><circle cx="12" cy="12" r="1"/>')
const jet=icon('<path fill="currentColor" stroke="none" d="M12 1q2 0 2 4v4l9 6v2l-9-3v5l3 2v2l-5-1-5 1v-2l3-2v-5l-9 3v-2l9-6V5q0-4 2-4Z"/>')
const reticle=icon('<circle cx="12" cy="12" r="7.5"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>')
const paw=icon('<g fill="currentColor" stroke="none"><ellipse cx="9" cy="5" rx="2.4" ry="3.5"/><ellipse cx="15" cy="5" rx="2.4" ry="3.5"/><ellipse cx="4" cy="10" rx="2.2" ry="3"/><ellipse cx="20" cy="10" rx="2.2" ry="3"/><path d="M5 16q7-13 14 0c3 6-1 7-7 5-6 2-10 1-7-5"/></g>')

export function createStreaks({scene,ui,dispatch,openMap,resume,message}){
 const touch=touchDevice()
 const air=createAirstrikes(scene),dogs=createDogs(scene),sound=supportAudio()
 const menu=by('mapmenu'),rival=menu.querySelector('.rival')
 const locations=by('destinations').parentElement
 locations.id='placesPanel'
 by('hud').insertAdjacentHTML('beforeend',`
  <div id="streakBar">
   <div id="streakCount" title="Bajas seguidas"><strong>0</strong><small>Racha</small></div>
   <button id="callUav" title="Activar UAV del equipo (U)" aria-label="Activar UAV del equipo" disabled>${scan}<span>3 · UAV</span></button>
   <button id="callAir" title="Elegir objetivo del ataque aéreo (B)" aria-label="Elegir objetivo del ataque aéreo" disabled>${jet}<span>5 · Aéreo</span></button>
   <div id="packState" title="La jauría sale automáticamente">${paw}<span>7 · Perros</span></div>
  </div>`)
 document.body.insertAdjacentHTML('beforeend',`
  <div id="airWarning" role="alert" hidden>${jet}<strong>¡Sal de la zona!</strong><span></span></div>`)
 locations.insertAdjacentHTML('afterbegin',`
  <div id="mapRewards" hidden>
   <button id="mapUav">${scan} Activar UAV</button>
   <button id="mapAir">${jet} Ataque aéreo</button>
  </div>`)
 locations.insertAdjacentHTML('afterend',`
  <section id="airPanel" hidden>
   <h3>${jet} Ataque aéreo</h3>
   <p>Pulsa en el mapa o mueve la mira con el mando. Solo afecta a rivales.</p>
   <div class="strikeInfo"><span>Radio <b>${AIR_RADIUS} m</b></span><span>Impacto <b>${AIR_DELAY/1000} s</b></span></div>
   <div id="targetName" aria-live="polite"></div>
   <button id="sendAir" class="primary" type="button" disabled>${reticle} Lanzar ataque</button>
   <button id="cancelAir" type="button">${icon('<use href="#closeicon"/>')} Cancelar</button>
  </section>`)
 const bar=by('streakBar'),uav=by('callUav'),strike=by('callAir'),pack=by('packState')
 const warning=by('airWarning'),panel=by('airPanel'),launch=by('sendAir'),label=by('targetName')
 const mapAir=by('mapAir'),mapUav=by('mapUav')
 let target=null,previous,seconds=0,allied=false,hostile=false
 function choose(point){
  target=point&&inBounds(point.x,point.z,0,true)?point:null
  ui.radar.target(target)
  launch.disabled=!target
  text(label,target?street(target.x,target.z):point?'Fuera del límite':'Sin objetivo')
 }
 function moveTarget(me,dx,dz,dt){
  const {x,z}=target||me
  const step=dt*185/Math.max(1,Math.hypot(dx,dz))
  const u=x+dx*step,v=z+dz*step
  if(inBounds(u,v,0,true))choose({x:u,z:v})
  else if(inBounds(u,z,0,true))choose({x:u,z})
  else if(inBounds(x,v,0,true))choose({x,z:v})
  if(target&&document.activeElement!==launch)launch.focus({preventScroll:true})
 }
 function cancel(){
  if(panel.hidden)return
  menu.classList.remove('targeting')
  locations.hidden=false;panel.hidden=true
  ui.selectTarget(null);choose(null)
 }
 function aim(){
  if(strike.disabled)return
  if(menu.hidden)openMap()
  locations.hidden=true;panel.hidden=false
  menu.classList.add('targeting')
  menu.scrollTop=0
  ui.selectTarget(choose)
  choose(null)
 }
 function activate(){
  if(!uav.disabled)dispatch({type:'uav'})
 }
 uav.onclick=mapUav.onclick=activate
 strike.onclick=mapAir.onclick=aim
 by('cancelAir').onclick=cancel
 launch.onclick=()=>{
  if(!target||launch.disabled)return
  dispatch({type:'airstrike',...target})
  cancel();resume()
 }
 function danger(me,strikes){
  let remaining=Infinity
  if(!me.dead)for(const s of strikes){
   if(s.team!==me.team&&s.remaining>0&&inStrike(me,s))remaining=Math.min(remaining,s.remaining)
  }
  const next=remaining<Infinity?Math.ceil(remaining/1000):0
  if(next){
   // A modal dialog lives above the normal page, including its alerts.
   const layer=document.querySelector('dialog[open]')||document.body
   if(warning.parentElement!==layer)layer.append(warning)
  }
  if(seconds===next)return
  seconds=next
  warning.hidden=!next
  if(next){
   text(warning.lastElementChild,'Ataque aéreo · '+next+' s')
   alertTone(true)
  }
 }
 function updateButtons(me,friendly,enemy,busy){
  bar.hidden=me.dead
  text(bar.querySelector('strong'),me.streak)
  const left=Math.ceil(me.uav/1000),ready=me.uavs>0&&!left&&!me.vehicle
  uav.disabled=!ready
  uav.classList.toggle('running',!!left)
  text(uav.lastElementChild,left?'UAV '+left+' s':ready?(touch?'Activar':'UAV · U'):'3 · UAV')
  strike.disabled=!me.airstrikes||busy||!!me.vehicle
  text(strike.lastElementChild,busy?'En vuelo':me.airstrikes?(touch?'Marcar':'Aéreo · B'):'5 · Aéreo')
  const active=friendly||enemy
  pack.classList.toggle('running',!!friendly)
  pack.classList.toggle('hostile',!!enemy&&!friendly)
  text(pack.lastElementChild,active?Math.ceil(active.remaining/1000)+' s':'7 · Perros')
  pack.title=active?(friendly?'Jauría aliada':'Jauría enemiga'):'La jauría sale automáticamente'
  mapUav.hidden=!ready;mapAir.hidden=strike.disabled
  by('mapRewards').hidden=mapUav.hidden&&mapAir.hidden
  rival.hidden=!left
  if(left)text(rival,'UAV · '+left+' s')
  if(!panel.hidden&&strike.disabled)cancel()
 }
 function effects(support,viewer){
  air.sync(support.strikes);dogs.sync(support.dogs,support.fallen)
  sound.sync(support,viewer)
 }
 function sync({me,support,serverTime}){
  const {strikes,packs}=support
  effects(support,me)
  danger(me,strikes)
  const friendly=packs.find(v=>v.team===me.team),enemy=packs.find(v=>v.team!==me.team)
  const busy=strikes.some(s=>s.team===me.team&&s.remaining>0)
  if(previous&&serverTime===undefined){
   let msg
   if(enemy&&!hostile)msg='¡Perros enemigos!'
   if(friendly&&!allied)msg='Jauría aliada desplegada'
   if(me.uav&&!previous.uav)msg='UAV aliado activo · 60 s'
   if(me.uavs>previous.uavs)msg=touch?'UAV disponible':'Pulsa U para activar el UAV'
   if(me.airstrikes>previous.airstrikes)msg=touch?'Ataque aéreo disponible':'Pulsa B para elegir el objetivo'
   if(msg){message(msg);alertTone(false)}
  }
  const key=[me.dead,me.vehicle,me.streak,me.uavs,me.airstrikes,Math.ceil(me.uav/1000),busy,
   Math.ceil((friendly?.remaining||0)/1000),Math.ceil((enemy?.remaining||0)/1000)].join('/')
  if(key!==previous?.key)updateButtons(me,friendly,enemy,busy)
  previous={key,uav:me.uav,uavs:me.uavs,airstrikes:me.airstrikes}
  allied=!!friendly;hostile=!!enemy
 }
 function reset(){
  air.reset();dogs.reset();sound.reset();cancel()
  warning.hidden=true;seconds=0;previous=null;allied=hostile=false
 }
 return {sync,effects,activate,aim,cancel,reset,moveTarget,get targeting(){return !panel.hidden},
  update(dt,p){air.update(dt,p);dogs.update(dt,p)}}
}
