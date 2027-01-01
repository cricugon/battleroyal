// Casa 29. El cartel de Huertas queda a la izquierda de la puerta.
// El Montero se aparca junto al muro, orientado hacia el camino del cementerio.
export const huntHouse={x:120.24,y:26.00380544,z:-1082.68,yaw:.339}
export const monteroPark={x:123.5,y:26.09756,z:-1083.3,yaw:2.48}
export const monteroId='montero'
export const monteroReturnMs=30*60*1000
export function atHunter(p){
 return Math.hypot(p.x-huntHouse.x,p.z-huntHouse.z)<1.9&&Math.abs(p.y-huntHouse.y)<1.2
}

export function createMontero(id=monteroId){
 return {id,montero:true,car:true,seed:7,...monteroPark,
  speed:0,steer:0,driver:null,integrity:100,destroyed:false,revive:0}
}

export function canDriveMontero(car,p){
 if(p.team||p.fishing||p.harinaRoute==='river')return false
 if(p.huntPermit)return car.huntOwner!=null&&car.huntOwner===p.id
 return car.huntOwner==null&&(!!p.huntUnlocked||car.expiresAt!=null)
}

// El cliente conoce el identificador del vehículo y el servidor, el coche.
export function monteroFishingNotice(vehicle,destination){
 if(destination==='quarry'&&(vehicle?.woodTruck||vehicle?.montero||typeof vehicle==='string'&&/^(woodTruck-|montero)/.test(vehicle)))
  return 'Ve a la cantera en un coche normal o en Vespino.'
 if(vehicle?.woodTruck||typeof vehicle==='string'&&vehicle.startsWith('woodTruck-'))
  return 'El todoterreno del alguacil es para la leña. Para pescar usa otro vehículo.'
 if(!vehicle?.montero&&vehicle!==monteroId&&!(typeof vehicle==='string'&&vehicle.startsWith(monteroId+'-')))return
 return destination==='river'?'El Montero es para la caza. Ven al río en otro coche o en Vespino.':
  'El Montero es para la caza. Ve al Arquillo a pie, en otro coche o en Vespino.'
}

// El Montero avanza hacia +Z y la cámara FPS mira hacia -Z. La ventanilla
// derecha queda en -X local. Conserva la vuelta del jugador al cruzar ±π.
const halfWindow=80*Math.PI/180
export function copilotYaw(car,yaw){
 const center=car.yaw+Math.PI/2
 if(!Number.isFinite(yaw))return center
 const delta=Math.atan2(Math.sin(yaw-center),Math.cos(yaw-center))
 return yaw+(Math.max(-halfWindow,Math.min(halfWindow,delta))-delta)
}

export function copilotPitch(pitch){
 return Number.isFinite(pitch)?Math.max(-Math.PI/4,Math.min(Math.PI/4,pitch)):0
}

function localPoint(car,x,y,z){
 const s=Math.sin(car.yaw),c=Math.cos(car.yaw)
 return {x:car.x+x*c+z*s,y:car.y+y,z:car.z+z*c-x*s}
}

// El copiloto asoma la cabeza y sigue apoyado en la puerta. Las balas
// salen de la misma posición que la cámara, ya fuera de la chapa.
export function monteroSeat(car,copilot,torso=false){
 // La altura de referencia de cada plaza es la de la cabeza. Solo el
 // copiloto separa el torso del eje de la cabeza al inclinarse.
 if(copilot)return localPoint(car,torso?-.67:-.88,1.46,.11)
 return localPoint(car,.405,1.37,.07)
}

export function copilotEye(car){
 return localPoint(car,-.97,1.48,.11)
}

// Al arrimar la puerta a un muro, la ventana puede quedar tapada aunque
// la punta del arma esté ya al otro lado. Comprobar antes de gastar munición.
export function copilotWindowClear(car,rayLimit){
 const eye=copilotEye(car),dx=eye.x-car.x,dz=eye.z-car.z,len=Math.hypot(dx,dz)
 return rayLimit(car.x,eye.y,car.z,dx/len,0,dz/len,len)>=len
}
