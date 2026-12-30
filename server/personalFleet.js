import {ground} from '../world.js'
import {missionVehicle} from '../shared/carDamage.js'
import {bikeColors,bikeParts} from '../shared/vespino.js'
import {truckCapacity} from '../shared/woodTruck.js'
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
  if(car.woodTruck)updateTrailerHeight(car)
  else restoreCargo(match,car,row)
  match.cars.push(car)
  present.add(car.id)
 }
}
