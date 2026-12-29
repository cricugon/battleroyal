import {FLATS} from './housing.js'

export const TITLE='A peso de oro'
export const PRICE=1000
export const WAIT=24*60*60*1000
// El portón queda frente al umbral de Huertas 16. En Mayor el Ribera
// espera junto a la fuente, al otro lado del muro del patio.
export const SHOP={x:9.497,y:26.991,z:-961.033,yaw:2.596707}
export const HOME={x:98.27,y:38.797,z:-838.70,yaw:2.91}
export const RADIUS=5

export function available(reservation,paid,now){
 return !paid&&FLATS.includes(reservation?.flat)&&Number.isFinite(reservation.at)&&
  (reservation.mode==null||reservation.mode==='public')&&now>=reservation.at+WAIT
}

export function destination(phase){
 if(phase==='pickup')return SHOP
 if(phase==='return')return HOME
}
export function arrived(car,point){
 return car&&point&&Math.hypot(car.x-point.x,car.z-point.z)<=RADIUS&&Math.abs(car.y-point.y)<2&&Math.abs(car.speed)<1
}
