import {freePosition,ground} from '../world.js'
import {carBlocks,missionVehicle,recoverMissionVehicle,recoverySpace} from './driving.js'
import {POVEDILLA} from './povedilla.js'
import {floorY} from './physics.js'
import {LIMIT_MS} from './forage.js'
import {LIMIT_MS as fiestaLimit,STOP} from './fiesta.js'
import {handsBusy,isFilm as corderoFilm} from './cordero.js'

const delay=5000
const retryAt=new WeakMap()

// En la acera de Correos, delante de la verja. Si hay alguien esperando
// a la salida, buscar hueco del mismo lado de la verja en ambos modos.
export function stationExit(cars,actors){
 const [x,z]=freePosition(127.2,-1042.55,false,(u,v)=>
  u<128.6+.358*(v+1042.55)&&!carBlocks(cars,u,v,.8)&&
  !actors.some(a=>!a.dead&&Math.hypot(u-a.x,v-a.z)<(a.car?3:1)))
 return {x,z,y:floorY({x,z}),yaw:1.91,pitch:-.08}
}

// Sentido de la N-322 hacia la Venta. Probar huecos en el carril derecho
// y conservar la misma pickup, los pasajeros, el daño y el reloj.
export function turnPickup(car,cars,actors){
 const yaw=STOP.yaw+Math.PI,s=Math.sin(yaw),c=Math.cos(yaw)
 // El origen de la escena queda unos 60 cm a la izquierda del eje.
 const lane=1.5+.6
 car.speed=car.steer=0
 for(const d of [18,12,24,30,36]){
  const x=STOP.x+s*d-c*lane,z=STOP.z+c*d+s*lane
  const pose={x,z,y:ground(x,z),yaw}
  if(!recoverySpace({...car,...pose},cars,actors))continue
  Object.assign(car,pose)
  return
 }
 // Si toda la fila está ocupada, el giro de 180° cabe en la misma huella.
 car.yaw+=Math.PI
}

export function recoverySeconds(car,now){
 return car.recoveredAt==null?0:Math.max(0,Math.ceil((car.recoveredAt+delay-now)/1000))
}
// Al salir de la parroquia, dejar el Cupra apuntando al cruce y evitar
// ocupar el sitio de otro coche o de un peatón que ha seguido al jugador.
export function turnCupra(car,cars,actors){
 for(const d of [6,12,18,24,30]){
  const pose={...POVEDILLA,x:POVEDILLA.x+d}
  pose.y=ground(pose.x,pose.z)
  if(!recoverySpace({...car,...pose},cars,actors))continue
  Object.assign(car,pose)
  return
 }
 car.yaw+=Math.PI
}

// En ambos modos se conserva la misma máquina, incluidos el daño y la carga.
// El conductor y la misión los valida la simulación que recibe la acción.
export function recoverVehicle(mission,car,now,cars,actors,homes){
 if(!missionVehicle(car)||car.id!==mission?.carId||car.destroyed||
    ['intro','outro','done'].includes(mission.phase))return 'Vehículo no disponible'
 if(mission.kind==='forage'&&now-mission.started>=LIMIT_MS)return 'Tiempo agotado'
 if(car.cupra){
  if(mission.kind!=='harina'||!['board','outbound','return','home'].includes(mission.phase))return 'Vehículo no disponible'
 }else if(car.cordero){
  if(mission.kind!=='cordero'||handsBusy(mission)||corderoFilm(mission.phase))return 'Vehículo no disponible'
 }else if(car.pickup){
  if(mission.kind!=='fiesta'||!['board','outbound','return','detour','fair'].includes(mission.phase))return 'Vehículo no disponible'
  if(now-mission.started>=fiestaLimit)return 'Tiempo agotado'
 }
 if(Math.abs(car.speed)>1)return 'Frena para desatascar'
 if(recoverySeconds(car,now))return 'Espera para volver a desatascar'
 // Limitar también los sondeos cuando todos los huecos están ocupados.
 const noSpace='No hay espacio libre cerca'
 if(now<retryAt.get(car))return noSpace
 retryAt.set(car,now+750)
 if(!recoverMissionVehicle(car,cars,actors,homes))return noSpace
 car.recoveredAt=now
}
