// Casa 29. El cartel de Huertas queda a la izquierda de la puerta.
// El Montero se aparca junto al muro, orientado hacia el camino del cementerio.
export const huntHouse={x:120.24,y:26.00380544,z:-1082.68,yaw:.339}
export const monteroPark={x:123.5,y:26.09756,z:-1083.3,yaw:2.48}
export const monteroId='montero'
export const monteroReturnMs=30*60*1000
export function atHunter(p){
 return Math.hypot(p.x-huntHouse.x,p.z-huntHouse.z)<1.9&&Math.abs(p.y-huntHouse.y)<1.2
}

export function createMontero(){
 return {id:monteroId,montero:true,car:true,seed:7,...monteroPark,
  speed:0,steer:0,driver:null,integrity:100,destroyed:false,revive:0}
}

export function canDriveMontero(car,p){
 return !p.team&&!!(p.huntUnlocked||p.huntPermit)&&(car.huntOwner==null||car.huntOwner===p.id)
}
