import {canMove,floorY} from '../shared/physics.js'
import {inLake} from '../shared/arquillo.js'
import {free as riverVisit} from '../shared/crayfish.js'
import {insideBar} from '../shared/barNuevo.js'
import {inBounds} from '../shared/perimeter.js'
import {plotAt} from '../shared/vega.js'
import {inNava} from '../shared/nava.js'
import {cabinPass} from '../shared/cabin.js'
import {settleVault} from '../shared/vault.js'

// Los viajes devuelven el vehículo al soltarlo. Conservar antes el punto
// del viajero, sin reclamar el coche de otra persona al volver.
export function rememberTrip(match,p){
 if(p.dead||p.team||p.returnSpot)return
 if(p.lakeTrip||p.riverTrip)p.returnSpot=playerLocation(match,p)
}

export function playerLocation(match,p){
 if(p.dead)return null
 if(p.returnSpot)return p.returnSpot
 if(p.lakeTrip)return match.fishing.location(p)
 if(p.vault){
  p={...p}
  settleVault(p,p.vault.elapsed>=p.vault.duration/2)
 }
 const {x,z,yaw,pitch,deck,tunnel}=p
 // No reanudar una escena del Inversor o una vuelta en el circuito como
 // si fuera una visita libre. Al salir se guarda el punto tras la limpieza.
 if(inLake(x,z)||p.kartTrial)return null
 return {x,z,yaw,pitch,deck,tunnel,...(p.riverTrip&&{kind:'river'})}
}

export function resumeLocation(match,p,spot){
 if(!spot||p.dead||p.team||![spot.x,spot.z,spot.yaw].every(Number.isFinite))return
 if(spot.kind==='lake')return match.fishing.resume(p,spot)
 if(inNava(spot.x,spot.z)&&!p.navaUnlocked)return
 const river=spot.kind==='river'
 if(river&&(!p.crayfishDone||!inBounds(spot.x,spot.z,0,false,'river')))return
 const {yaw,deck=null,tunnel=false}=spot
 const candidate={...p,deck,tunnel,harinaRoute:river?'river':false,jump:0}
 // Comprobar el piso y los accesos actuales. Un coche puede haberse
 // aparcado en el punto o el dueño puede haber movido su cabaña.
 for(let ring=0;ring<=20;ring++)for(let i=0;i<(ring?16:1);i++){
  const x=spot.x+ring*.5*Math.cos(i*Math.PI/8),z=spot.z+ring*.5*Math.sin(i*Math.PI/8)
  candidate.x=x
  candidate.z=z
  candidate.y=floorY(candidate)
  if(!candidate.barAccess&&insideBar(candidate))continue
  const plot=plotAt(x,z)
  if(plot&&!cabinPass({x:0,z:0},p.cabins?.[plot.id],x,z,.36))continue
  if(!canMove(candidate,x,z)||deck==null&&!tunnel&&match.carAt(x,z))continue
  const y=candidate.y
  if(!Number.isFinite(y))continue
  Object.assign(p,{x,y,z,yaw,pitch:spot.pitch??0,deck,tunnel})
  if(river){
   p.harinaRoute='river'
   p.riverTrip=riverVisit(match.now,null)
  }
  return true
 }
}
