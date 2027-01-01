import {ground} from '../world.js'
import {missionVehicle} from '../shared/carDamage.js'
import {bikeColors,bikeParts} from '../shared/vespino.js'
import {truckCapacity,trailerPoint} from '../shared/woodTruck.js'
import {buildingAt,worldPoint} from '../shared/homes.js'
import {garageBlocked,recoverySpace} from '../shared/driving.js'
import {updateTrailerHeight} from './woodTruck.js'
import {tripState,cargoState,restoreCargo} from './parkedFleet.js'

// Un mismo vecino puede tener su moto y el préstamo del alguacil. Los
// identificadores coinciden con los que se usan para pedirlos y devolverlos.
function personalState(match,c){
 if(!c||missionVehicle(c)||!c.owner||typeof c.owner!=='string')return
 const {owner,x,z,yaw}=c
 if(![x,z,yaw].every(Number.isFinite))return
 const state={owner,x,z,yaw,y:Number.isFinite(c.y)?c.y:ground(x,z)}
 for(const key of ['recoveredAt','returnAt','radioStartedAt']){
  if(Number.isFinite(c[key]))state[key]=c[key]
 }
 if(c.woodTruck)return {...state,id:'woodTruck-'+owner,woodTruck:true,
  logs:Number.isSafeInteger(c.logs)?Math.max(0,Math.min(truckCapacity,c.logs)):0,
  trailerYaw:Number.isFinite(c.trailerYaw)?c.trailerYaw:yaw}
 if(!Object.hasOwn(bikeColors,c.vespino))return
 const parts=Array.isArray(c.bikeParts)?c.bikeParts.filter(id=>Object.hasOwn(bikeParts,id)):[]
 return {...state,id:'vespino-'+owner,vespino:c.vespino,bikeParts:parts,...tripState(match,c)}
}

export function personalFleet(match,now){
 const rows=[]
 if(match.duel)return rows
 for(const car of match.cars){
  if(!car.woodTruck&&!car.vespino)continue
  const state=personalState(match,car)
  if(state)rows.push(state.vespino?{...state,...cargoState(car)}:state)
 }
 return rows
}

// Un vehículo particular no se vende con la casa. Si se transmitió la
// escritura mientras estaba aparcado, buscar sitio en la misma calle.
export function clearPrivateGarage(match,car,owned,sold){
 if(!match.homes||!car.woodTruck&&!car.vespino)return false
 const trailer=car.woodTruck&&trailerPoint(car)
 const hit=buildingAt(match.homes,car.x,car.z,.4)||(trailer&&buildingAt(match.homes,trailer.x,trailer.z,.4))
 if(!hit||sold&&hit.plot.id!==sold)return false
 if(owned?.includes(hit.plot.id)&&!garageBlocked(car,match.homes,car.x,car.z,car.yaw,null,true)&&
    (!trailer||!garageBlocked({trailerBody:true},match.homes,trailer.x,trailer.z,car.trailerYaw,null,true)))return false
 for(const x of [0,4,-4,9,-9,14,-14])for(const side of [-1,1]){
  const pt=worldPoint(hit.plot,x,8+side*1.6),yaw=pt.yaw+side*Math.PI/2
  const pose={...pt,y:ground(pt.x,pt.z),yaw,...(trailer&&{trailerYaw:yaw}),speed:0,steer:0}
  if(!recoverySpace({...car,...pose},match.cars,match.occupants(),match.homes))continue
  Object.assign(car,pose)
  if(trailer)updateTrailerHeight(car)
  return true
 }
 return false
}

// La carga de madera se contrasta con wood.trailer en la cuenta antes
// de entrar aquí. El enganche mantiene su ángulo incluso si se paró en curva.
export function applyPersonalFleet(match,rows,now){
 if(match.duel||!Array.isArray(rows))return
 const present=new Set(match.cars.map(c=>c.id))
 for(const row of rows){
  const state=personalState(match,row)
  if(!state||present.has(state.id))continue
  const car={...state,car:true,seed:state.woodTruck?7:0,speed:0,steer:0,driver:null,
   integrity:100,destroyed:false,revive:0}
  clearPrivateGarage(match,car,row.homePlots)
  if(car.woodTruck)updateTrailerHeight(car)
  else restoreCargo(match,car,row)
  match.cars.push(car)
  present.add(car.id)
 }
}
