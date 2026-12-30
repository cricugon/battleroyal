import {radioTitle,radioStation,radioMuted} from './sound.js'
import {hasCarRadio} from './carSound.js'
import {tractors} from './shared/navaShop.js'
import {bikeStats} from './shared/vespino.js'
import {huntingTrip} from './shared/poaching.js'
import {outsideTown} from './shared/perimeter.js'
import {missionVehicle} from './shared/driving.js'
import {recoverySeconds} from './shared/missionRecovery.js'
import {truckCapacity} from './shared/woodTruck.js'
import {inVega} from './shared/vega.js'

// All game modes share one prompt and dashboard. The left stick remains
// available for steering while the other thumb brakes or opens the door.
export function carHud(toggle,send=()=>{},onRecover,onResetTruck){
 const get=id=>document.getElementById(id)
 get('hud').insertAdjacentHTML('beforeend',`
  <button id="getIn" hidden aria-keyshortcuts="C">
   <kbd>C</kbd><svg viewBox="0 0 28 24" aria-hidden="true"><path d="M4 10 7 4h14l3 6M2 9l2 1h20l2-1M4 10l-1 3v6h22v-6l-1-3M5 19v2m18-2v2M6 14h3m10 0h3m-10 2h4"/></svg>Conducir
  </button>
  <button id="copilotExit" aria-keyshortcuts="C" hidden><kbd>C</kbd> Bajar <span>Copiloto</span></button>
  <div id="cockpit" hidden>
   <div class="instruments">
    <div class="velocity"><strong id="speed">0</strong><span>KM/H</span><b id="gear">N</b></div>
    <div class="speedTrack"><i id="speedBar"></i></div>
    <div id="carCondition" role="meter" aria-label="Estado del coche" aria-valuemin="0" aria-valuemax="100">
     <svg viewBox="0 0 26 20" aria-hidden="true"><path d="M4 8l3-6h12l3 6M2 7l2 1h18l2-1M4 8l-1 3v5h20v-5l-1-3M5 16v2m16-2v2M6 12h2m10 0h2"/></svg>
     <div class="conditionTrack"><i id="conditionBar"></i></div>
     <span id="conditionPct"></span>
    </div>
    <div id="carWarning" role="alert" hidden>Frena y baja del coche</div>
    <div id="copilotName" hidden></div>
    <div class="station"><svg viewBox="0 0 22 18" aria-hidden="true"><path d="M2 7v4m4-8v12m5-14v16m5-12v8m4-6v4"/></svg><span id="stationName"></span></div>
    <div id="track"></div>
   </div>
   <div class="carButtons">
    <button id="brake" aria-keyshortcuts="Space"><kbd>Espacio</kbd> Frenar</button>
    <button id="getOut" aria-keyshortcuts="C"><kbd>C</kbd> Bajar</button>
    <button id="recoverVehicle" hidden aria-keyshortcuts="R" aria-label="Desatascar vehículo" title="Frena para recolocar el vehículo en un espacio libre cercano">
     <kbd>R</kbd><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8.3 8.3 0 1 1 1 6M4 4v6h6"/></svg>
     <span>Desatascar</span>
    </button>
    <button id="resetWoodTruck" type="button" hidden aria-keyshortcuts="K" title="Recolocar el 4×4 y su remolque cerca sin perder la leña">
     <kbd>K</kbd><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>
     <span>Restablecer 4×4</span>
    </button>
   </div>
  </div>`)
 const cockpit=get('cockpit'),prompt=get('getIn'),brake=get('brake'),out=get('getOut')
 const reset=get('recoverVehicle'),caption=reset.querySelector('span'),exit=get('copilotExit')
 const rescue=get('resetWoodTruck'),rescueText=rescue.querySelector('span')
 const speed=get('speed'),gear=get('gear'),bar=get('speedBar'),title=get('track')
 const rider=get('copilotName')
 const stationName=get('stationName')
 const condition=get('carCondition'),healthBar=get('conditionBar'),pct=get('conditionPct'),warning=get('carWarning')
 const miniIcon='M5 13h9a3 3 0 0 1 0 6H5a3 3 0 0 1 0-6ZM3 12V8h4V2h7l2 7H7V8M5 16h1m4 0h1m3 0h1m1-7 4 6m0-4v7h5z'
 const pickupIcon='M5 17H2v-7h10V4h6l3 6 4 1v6h-3M9 17h9M5 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0m13 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0M12 10h9'
 const bikeIcon='M2 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0M18 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0M6 16l4-8h-4m4 0 3 8h-7m7 0 6-9m3 9-4-12h-3'
 const icons=[prompt,condition].map(el=>{
  const path=el.querySelector('path')
  return {path,base:path.getAttribute('d')}
 })
 let braking=false,previous=-1,previousScale=0,lastHealth=-1,vehicle='coche'
 prompt.onclick=out.onclick=exit.onclick=toggle
 function recover(){
  if(!cockpit.hidden&&!reset.hidden&&!reset.disabled)onRecover()
 }
 reset.onclick=recover
 function resetTruck(){
  if(rescue.hidden)return false
  if(!rescue.disabled)onResetTruck()
  return true
 }
 rescue.onclick=resetTruck
 brake.onpointerdown=e=>{
  brake.setPointerCapture(e.pointerId)
  braking=true;send()
 }
 function release(){
  if(braking){braking=false;send()}
 }
 brake.onlostpointercapture=release
 function key(button,name){
  if(button.firstElementChild.textContent!==name)button.firstElementChild.textContent=name
 }
 function paint(car,available,label,missionPrompt=false,mission,now,copilot=false,truck=null){
  if(car?.destroyed)car=null
  // En la zona de descarga el mismo botón del mando confirma la acción.
  const shortcut=(!missionPrompt&&(available||car||copilot)&&label?.('car'))||'C'
  if(copilot)key(exit,shortcut)
  if(exit.hidden===copilot){
   exit.hidden=!copilot
   document.body.classList.toggle('copilot',copilot)
  }
  if(available)key(prompt,shortcut)
  if(car){
   key(out,/ [×○□△]$/.test(shortcut)?shortcut.at(-1):shortcut)
   key(brake,label?.('brake')||'Espacio')
  }
  const choice=car||available
  const model=tractors[choice?.farmModel]
  const kind=choice?.woodTruck?'4×4 del alguacil':choice?.tractor?model?.name||'tractor':choice?.montero?'Montero':choice?.vespino?'Vespino':choice?.mower?'cortacésped':choice?.mini?'mini':choice?.pickup?'pickup':choice?.cupra?'Cupra FR':choice?.investor?'Ribera granate':choice?.crayfish?'Ribera':'coche'
  const second=available?.montero&&available.driver!=null
  const action=second?'copiloto':kind
  if(vehicle!==action){
   vehicle=action
   cockpit.classList.toggle('farmTractor',!!model)
   rider.classList.toggle('woodLoad',!!choice?.woodTruck)
   const feminine=kind==='mini'||kind==='pickup'
   const from=(feminine?'de la ':'del ')+kind
   for(const {path,base} of icons)path.setAttribute('d',kind==='Vespino'?bikeIcon:kind==='mini'?miniIcon:kind==='pickup'?pickupIcon:base)
   prompt.lastChild.textContent=second?'Subir de copiloto':kind==='coche'?'Conducir':(feminine?'Subir a la ':'Subir al ')+kind
   warning.textContent='Frena y baja '+from
   condition.setAttribute('aria-label','Estado '+from)
   previous=-1
  }
  if(prompt.hidden===!!available)prompt.hidden=!available
  if(cockpit.hidden===!!car){
   cockpit.hidden=!car
   document.body.classList.toggle('driving',!!car)
   if(!car)release()
  }
  const canRecover=!!(car?.woodTruck||(missionVehicle(car)||car?.montero&&huntingTrip(mission))&&car.id===mission?.carId)
  if(reset.hidden===canRecover)reset.hidden=!canRecover
  const canReset=!!(truck&&onResetTruck)
  if(rescue.hidden===canReset)rescue.hidden=!canReset
  if(canReset){
   // A pie el botón sigue disponible aunque no sea posible subir al coche.
   const anchor=car?reset:prompt
   if(rescue.parentElement!==anchor.parentElement)anchor.after(rescue)
   const aim=label?.('aim'),next=label?.('next')
   const pad=car?label?.('resetWoodTruck'):aim&&next&&aim+' + '+next
   key(rescue,pad||'K')
   const wait=recoverySeconds(truck,now)
   if(rescue.disabled!==!!wait)rescue.disabled=!!wait
   const text=wait?'4×4 · '+wait+' s':'Restablecer 4×4'
   if(rescueText.textContent!==text)rescueText.textContent=text
  }
  if(!car)return
  const passenger=car.investor&&!car.sphinx&&car.owner!==null?'Inversor Misterioso':car.nico?'Axel':car.rider?.name
  const detail=car.woodTruck?'Leña · '+(car.logs??0)+'/'+truckCapacity+' troncos':
   model?(Math.abs(car.speed)>1?'Frena para bajar':model.name):passenger&&'Copiloto · '+passenger
  if(rider.hidden===!!detail)rider.hidden=!detail
  if(detail&&rider.textContent!==detail)rider.textContent=detail
  if(canRecover){
   key(reset,label?.('recover')||'R')
   const wait=recoverySeconds(car,now)
   if(reset.disabled!==!!wait)reset.disabled=!!wait
   const turn=car.woodTruck&&inVega(car.x,car.z)
   const text=wait?'Espera '+wait+' s':turn?'Dar la vuelta':'Desatascar'
   const action=turn?'Dar la vuelta con el remolque':'Desatascar vehículo'
   if(reset.getAttribute('aria-label')!==action){
    reset.setAttribute('aria-label',action)
    reset.title=turn?'Frena para girar el 4×4 y el remolque':'Frena para recolocar el vehículo en un espacio libre cercano'
   }
   if(caption.textContent!==text)caption.textContent=text
  }
  const n=Math.round(Math.abs(car.speed)*3.6)
  const scale=model?34:car.vespino?bikeStats(car.bikeParts).speed:car.mower?19:car.mini?27:outsideTown(car.x,car.z)>0?(car.cupra?200:100):60
  if(previous!==n||previousScale!==scale){
   speed.textContent=n
   bar.style.transform='scaleX('+Math.min(1,n/scale)+')'
   previous=n
   previousScale=scale
  }
  const direction=n?car.speed>0?'D':'R':'N'
  if(gear.textContent!==direction)gear.textContent=direction
  const health=Math.ceil(car.integrity??100)
  if(health!==lastHealth){
   lastHealth=health
   condition.setAttribute('aria-valuenow',health)
   pct.textContent=health+'%'
   healthBar.style.transform='scaleX('+health/100+')'
   cockpit.dataset.condition=health<=25?'critical':health<=50?'damaged':'good'
   warning.hidden=health>25
  }
  const radio=hasCarRadio(car)
  if(title.hidden===radio)stationName.parentElement.hidden=title.hidden=!radio
  if(!radio)return
  const station=radioStation(car),name=station.name||'Radio Robledo'
  if(stationName.textContent!==name){
   stationName.textContent=name
   stationName.parentElement.classList.toggle('general',!!station.name)
  }
  const track=radioMuted()?'Silenciada':radioTitle(car,station)
  if(title.textContent!==track)title.textContent=track
 }
 return {paint,release,recover,resetTruck,get braking(){return braking}}
}
