import {createCars,garageBlocked,missionVehicle,restoreCars} from '../shared/driving.js'
import {createMontero,monteroReturnMs} from '../shared/montero.js'

export const abandonedCarMs=120000

// Al actualizar el mapa, cada plaza que nadie ha usado sigue la posición
// nueva. Nunca se crean coches a partir de datos guardados de otra versión.
let homes
function publicCar(car){
 if(car.owner!=null||car.huntOwner!=null||car.expiresAt!=null||
  car.vespino||car.woodTruck||missionVehicle(car))return false
 homes??=new Map([...createCars(),createMontero()].map(c=>[c.id,c]))
 return homes.has(car.id)
}

// En la laguna la carretera de vuelta se guarda en el jugador. Mientras
// vuelve a entrar, esos datos solo están en el vehículo recuperado.
export function tripState(match,car){
 const visit={}
 if(car.lakeOwner!=null){
  const trip=match.players.get(car.lakeOwner)?.lakeTrip
  const origin=trip?.car===car?trip:car.lakeOrigin
  if(origin){
   const {x,y,z,yaw}=origin
   visit.lakeOwner=car.lakeOwner
   visit.lakeOrigin={x,y,z,yaw}
   visit.lakeSlot=origin.slot??car.lakeSlot??0
  }
 }else if(car.riverOwner!=null){
  visit.riverOwner=car.riverOwner
  visit.harinaRoute=car.harinaRoute==='quarry'?'quarry':'river'
 }
 if(car.tripUntil!=null)visit.tripUntil=car.tripUntil
 return visit
}

export function cargoState(car){
 if(!car.cargo)return {}
 const row={cargo:structuredClone(car.cargo)}
 if(car.extraCargo?.length)row.extraCargo=structuredClone(car.extraCargo)
 if(car.cargoClaim!=null)row.cargoClaim=car.cargoClaim
 return row
}

export function restoreCargo(match,car,row){
 if(!row.cargo)return
 // Los identificadores de fauna vuelven a empezar en cada servidor.
 const restoreAnimal=a=>({...structuredClone(a),id:match.hunting.wild.nextId()})
 car.cargo=restoreAnimal(row.cargo)
 if(car.montero&&row.extraCargo?.length)car.extraCargo=row.extraCargo.slice(0,2).map(restoreAnimal)
 if(row.cargoClaim!=null)car.cargoClaim=row.cargoClaim
}

export function publicFleet(match,now=match.now){
 const rows=[]
 if(match.duel)return rows
 for(const car of match.cars){
  if(!publicCar(car))continue
  const {id,x,y,z,yaw,integrity,destroyed,radioStartedAt,farmer}=car
  const home=homes.get(id),trip=tripState(match,car)
  let {returnAt}=car
  if(!destroyed&&trip.riverOwner==null&&trip.lakeOwner==null&&returnAt==null){
   if(car.driver!=null||car.copilot!=null){
    // Si hay alguien al volante se simula aparcar en este instante, sin
    // renovar jamás el plazo de un coche que ya se había dejado aparcado.
    returnAt=now+(car.montero?monteroReturnMs:abandonedCarMs)
   }else if(x===home.x&&z===home.z&&yaw===home.yaw&&integrity===100&&!car.cargo&&radioStartedAt==null)continue
  }
  const row={id,x,y,z,yaw,integrity,...trip,...cargoState(car)}
  if(returnAt!=null)row.returnAt=returnAt
  if(farmer!=null)row.farmer=farmer
  if(radioStartedAt!=null)row.radioStartedAt=radioStartedAt
  if(destroyed)row.reviveAt=now+Math.ceil(car.revive*1000)
  rows.push(row)
 }
 return rows
}

export function applyPublicFleet(match,rows,now=match.now){
 if(match.duel||!Array.isArray(rows))return
 const byId=new Map(rows.map(row=>[row.id,row]))
 for(const car of match.cars){
  const row=byId.get(car.id)
  if(!row||!publicCar(car)||car.driver!=null||car.copilot!=null)continue
  const {x,y,z,yaw,integrity,reviveAt}=row
  if(![x,y,z,yaw,integrity].every(Number.isFinite))continue
  Object.assign(car,{x,y,z,yaw,integrity,...tripState(match,row)})
  for(const key of ['returnAt','radioStartedAt','farmer'])if(row[key]!=null)car[key]=row[key]
  // Entre dos arranques puede haber cambiado la planta baja. Solo un
  // coche que ya no cabe adelanta su vuelta a la plaza de origen.
  if(garageBlocked(car,match.homes,x,z,yaw,null,true))car.returnAt=now
  if(reviveAt!=null){
   car.destroyed=true
   car.revive=Math.max(0,(reviveAt-now)/1000)
  }
  restoreCargo(match,car,row)
 }
 // Comprobar todas las plazas a la vez. Si alguien tapa una de ellas,
 // restoreCars respeta el obstáculo y programa el siguiente intento.
 restoreCars(match.cars,match.occupants(),0,null,now)
}
