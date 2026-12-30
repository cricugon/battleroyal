import {ground} from '../world.js'
import {recoverySpace,recoverMissionVehicle} from '../shared/driving.js'
import {still} from '../shared/motion.js'
import {recoverySeconds} from '../shared/missionRecovery.js'
import {inVega,vegaEntry,frontage,roadEdge,onVegaTrack} from '../shared/vega.js'
import {inNava} from '../shared/nava.js'
import {inCubillo} from '../shared/cubillo.js'
import {truckCapacity,truckFor,truckAtBuyer,trailerPoint} from '../shared/woodTruck.js'

export function updateTrailerHeight(car){
 const {x,z}=trailerPoint(car)
 car.trailerY=ground(x,z)
}

export const truckInTown=({x,z})=>!inVega(x,z)&&!inNava(x,z)&&!inCubillo(x,z)

// El morro mira hacia Milagros. Se comprueba también el sitio para
// salir, dar marcha atrás y abrir la puerta sin pisar el turismo rojo.
function* boleaSpaces(){
 const yaw=1.004-Math.PI,s=Math.sin(yaw),c=Math.cos(yaw)
 for(const [d,w] of [[8.5,2.35],[17.5,2.25],[8,0],[16,0],[1,-.8],[-6,-.6]]){
  yield {x:-95.08+d*s-w*c,z:-744.39+d*c+w*s,yaw}
 }
}

function* vegaSpaces(){
 for(const d of [4,14,24,34])for(const offset of [1.95,-1.8,0]){
  yield {x:vegaEntry.x+offset,z:vegaEntry.z-d,yaw:Math.PI}
 }
}

function place(m,car,spaces){
 const actors=m.occupants()
 for(const {x,z,yaw} of spaces){
  const at={x,z,y:ground(x,z),yaw,trailerYaw:yaw,speed:0,steer:0}
  if(!recoverySpace({...car,...at},m.cars,actors))continue
  Object.assign(car,at)
  updateTrailerHeight(car)
  return true
 }
 return false
}

// Solo desde el aparcamiento del servidor. Una orden antigua no puede
// alcanzar a otro conductor ni deshacer una maniobra posterior del dueño.
export function rescueTruck(m,away,{owner,from,to,at}){
 if(!owner||![from?.x,from?.z,to?.x,to?.z,at].every(Number.isFinite)||
    Math.abs(Date.now()-at)>30*60000||!inVega(from.x,from.z)||!inVega(to.x,to.z)||
    Math.hypot(to.x-from.x,to.z-from.z)>20||to.x<frontage||!onVegaTrack(to.x,to.z))return
 const visible=truckFor(m.cars,owner),car=visible??truckFor(away.get(owner)??[],owner)
 if(!car||car.driver!=null||car.copilot!=null||car.x!==from.x||car.z!==from.z)return
 // También se comprueba la salida con el carro enganchado si el dueño
 // está desconectado. Su vehículo seguirá guardado hasta que vuelva.
 if(!place(m,car,[{x:to.x,z:to.z,yaw:0}]))return
 if(visible)m.emit('parked',m.carState(car))
}

function provide(m,p,car,inTown){
 const truck=car??{id:'woodTruck-'+p.id,woodTruck:true,car:true,owner:p.id,driver:null,
  seed:7,integrity:100,destroyed:false,revive:0}
 if(!place(m,truck,inTown?boleaSpaces():vegaSpaces())){
  return {error:inTown?'No hay sitio para el todoterreno y el carro en la Bolea.':'La entrada de la Vega está ocupada. Inténtalo en un momento.'}
 }
 truck.logs=Math.min(truckCapacity,p.wood?.trailer??0)
 if(!car)m.cars.push(truck)
 m.emit('parked',m.carState(truck))
 return {car:truck}
}

export function restoreTruck(m,p){
 if(!p.wood?.trailer||p.team||m.duel)return {}
 const car=truckFor(m.cars,p.id)
 return car?{car}:provide(m,p,null,p.wood.inTown===true)
}

export function loanTruck(m,p){
 if(p.team||p.vehicle||m.duel)return {error:'Pide el todoterreno a pie.'}
 const car=truckFor(m.cars,p.id)
 if(car?.driver!=null)return {error:'El todoterreno está en uso.'}
 if(car&&truckAtBuyer(car))return {car}
 if(p.wood?.trailer){
  if(car)return {error:'Tu remolque lleva leña. Tráelo conduciendo hasta la Bolea.'}
  return restoreTruck(m,p)
 }
 return provide(m,p,car,true)
}

export function returnTruck(m,p){
 const car=truckFor(m.cars,p.id)
 if(!car||car.driver!=null)return {error:'Aparca antes de devolver el todoterreno.'}
 m.cars.splice(m.cars.indexOf(car),1)
 m.emit('parked',{id:car.id,woodTruck:true,removed:true})
 return {returned:true}
}

// La pista es demasiado estrecha para doblar con el carro. Se invierte
// el conjunto en la misma sección de camino, mirando también el arcén.
function* turnSpaces(car){
 if(car.x<frontage||car.x>roadEdge(car.z)){
  // Entre árboles se invierte el conjunto en su mismo pasillo. No se
  // salta al camino atravesando el arbolado o el talud.
  const axle=trailerPoint(car),yaw=Math.atan2(axle.x-car.x,axle.z-car.z)
  for(const d of [0,-1,1,-2,2]){
   yield {x:axle.x+d*Math.sin(yaw),z:axle.z+d*Math.cos(yaw),yaw}
  }
  return
 }
 const yaw=Math.cos(car.yaw)<0?0:Math.PI,c=Math.cos(yaw)
 for(const dz of [4.5,2,0,-2,-4,6])for(const x of [car.x,vegaEntry.x,vegaEntry.x-1.9,vegaEntry.x+1.9]){
  yield {x,z:car.z+dz*c,yaw}
 }
}

export function turnTruck(m,p){
 const car=truckFor(m.cars,p.id)
 if(!car||p.vehicle!==car||car.driver!==p.id||m.duel||p.dead||p.trading||p.cinematic||m.missionFor(p))
  return {error:'Sube al todoterreno para maniobrar.'}
 if(Math.abs(car.speed)>1)return {error:'Frena antes de maniobrar.'}
 if(recoverySeconds(car,m.now))return {error:'Espera unos segundos antes de maniobrar.'}
 if(inVega(car.x,car.z)){
  if(!place(m,car,turnSpaces(car)))return {error:'No hay sitio para dar la vuelta. Busca un claro.'}
 }else if(!recoverMissionVehicle(car,m.cars,m.occupants()))return {error:'No hay sitio para maniobrar.'}
 car.recoveredAt=m.now
 p.input=still()
 m.seat(p,car)
 m.emit('parked',m.carState(car))
 return {car}
}
