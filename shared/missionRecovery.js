import {ground} from '../world.js'
import {recoverMissionVehicle,recoverySpace} from './driving.js'
import {LIMIT_MS} from './forage.js'
import {LIMIT_MS as fiestaLimit,STOP} from './fiesta.js'

const delay=5000
const retryAt=new WeakMap()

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

// En ambos modos se conserva la misma máquina, incluidos el daño y la carga.
// El conductor y la misión los valida la simulación que recibe la acción.
export function recoverVehicle(mission,car,now,cars,actors){
 if(!car||car.id!==mission?.carId||car.destroyed||!(car.mini||car.mower||car.pickup)||
    ['intro','outro','done'].includes(mission.phase))return 'Vehículo no disponible'
 if(mission.kind==='forage'&&now-mission.started>=LIMIT_MS)return 'Tiempo agotado'
 if(car.pickup){
  if(mission.kind!=='fiesta'||!['board','outbound','return','detour','fair'].includes(mission.phase))return 'Vehículo no disponible'
  if(now-mission.started>=fiestaLimit)return 'Tiempo agotado'
 }
 if(Math.abs(car.speed)>1)return 'Frena para desatascar'
 if(recoverySeconds(car,now))return 'Espera para volver a desatascar'
 // Limitar también los sondeos cuando todos los huecos están ocupados.
 const noSpace='No hay espacio libre cerca'
 if(now<retryAt.get(car))return noSpace
 retryAt.set(car,now+750)
 if(!recoverMissionVehicle(car,cars,actors))return noSpace
 car.recoveredAt=now
}
