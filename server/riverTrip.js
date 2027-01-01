import * as river from '../shared/crayfish.js'
import {carBlocks,missionVehicle,recoverySpace} from '../shared/driving.js'
import {monteroFishingNotice} from '../shared/montero.js'
import {ground} from '../world.js'
import {still} from '../shared/motion.js'
import {handleNet} from './missions.js'
import {RIVER_RETURN,RIVER_ENTRY,RIVER_SPOTS} from '../shared/river.js'
import {atQuarryGate} from '../shared/quarry.js'

// Dos vecinos pueden salir a pescar simultáneamente. Dejar hueco también
// para arrancar y para bajar del coche si ya hay alguien en la curva.
function roadSpace(m,c,entering){
 const start=entering?RIVER_ENTRY:RIVER_RETURN
 const actors=m.occupants()
 for(const d of [0,7,14,21,28,35]){
  const x=start.x-d*Math.sin(start.yaw),z=start.z-d*Math.cos(start.yaw)
  const at=d?{x,z,y:ground(x,z),yaw:start.yaw}:start
  const probe={...c}
  river.onRoad(probe,entering,at)
  if(recoverySpace(probe,m.cars,actors))return at
 }
}

// Axel enseña por turnos. Las salidas posteriores son independientes
// y cada visitante conserva su vehículo y sus tres puestos de pesca.
export class RiverTrip{
 constructor(match){this.match=match}
 releaseParking(car,now){
  delete car.riverOwner
  river.onRoad(car,false,roadSpace(this.match,car,false))
  if(!car.vespino&&!car.destroyed)car.returnAt=now
  this.match.emit('parked',this.match.carState(car))
 }
 start(p,quarry=false){
  const m=this.match,c=p.vehicle
  if(m.duel||p.bot||m.missionFor(p)||!(quarry?atQuarryGate(p):river.atGate(p)))return
  const warning=monteroFishingNotice(c,quarry?'quarry':'river')
  if(warning)return m.notice(p,warning)
  if(!c||missionVehicle(c)||c.driver!==p.id||c.copilot!=null||c.huntOwner!=null)
   return m.notice(p,'Ven conduciendo un vehículo libre y sin copiloto.')
  const at=roadSpace(m,c,true)
  if(!at)return m.notice(p,'Hay atasco en la nacional. Inténtalo en un momento.')
  p.riverTrip=river.free(m.now,c.id)
  c.riverOwner=p.id
  p.harinaRoute='river'
  river.onRoad(c,true,at)
  if(quarry){
   p.riverTrip.quarry=true
   c.harinaRoute=p.harinaRoute='quarry'
  }
  this.sync(p,c)
 }
 sync(p,c){
  p.input=still()
  if(p.vehicle===c)this.match.seat(p,c)
  this.match.emit('parked',this.match.carState(c))
 }
 // La salida y la reanudación ya exigen la lección de Axel para el río.
 // La visita corta, aunque se tenga red, no permite pescar.
 act(p,v){if(!p.riverTrip.quarry)handleNet(this.match,p,p.riverTrip,v)}
 skip(p){river.skip(p.riverTrip)}
 step(p){
  const run=p.riverTrip
  if(river.backInTown(p))return this.release(p,false,true)
  if(river.advance(run,this.match.now)==='resume'){
   p.cinematic=false
   p.input=still()
  }
 }
 release(p,killed=false,returned=false){
  const m=this.match,run=p.riverTrip,c=m.cars.find(c=>c.id===run.carId)
  // Solo las capturas que ya tenía cada red al morir. Al levantar una
  // red se vacía su puesto y los cangrejos pasan al botín de la mochila.
  if(killed)for(const [i,net] of run.nets.entries()){
   if(!net||river.readyIn(run,i,m.now))continue
   m.addLoot(RIVER_SPOTS[i],'crayfish',river.catchCount(m.now-net.since,net.luck))
  }
  delete p.riverTrip
  if(p.swing?.pickaxe)delete p.swing
  delete p.harinaRoute
  p.cinematic=false
  if(c){
   delete c.riverOwner
   delete c.harinaRoute
   if(!returned||p.vehicle!==c)river.onRoad(c,false,roadSpace(m,c,false))
   if(!p.vehicle&&!c.vespino&&!c.destroyed)c.returnAt=m.now+120000
   this.sync(p,c)
  }
  if(!p.vehicle&&!returned&&!killed){
   const obstacle=c??m.cars.find(car=>carBlocks([car],RIVER_RETURN.x,RIVER_RETURN.z))
   const to=obstacle?m.safeDoor(obstacle):RIVER_RETURN
   Object.assign(p,to,{yaw:RIVER_RETURN.yaw,jump:0,vy:0,vx:0,vz:0,vault:null,deck:null,tunnel:false,input:still()})
  }
 }
}
