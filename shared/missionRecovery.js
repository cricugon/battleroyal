import {recoverMissionVehicle} from './driving.js'
import {LIMIT_MS} from './forage.js'
import {LIMIT_MS as fiestaLimit} from './fiesta.js'

const delay=5000
const retryAt=new WeakMap()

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
