import {distance} from '../shared/catalog.js'
import {repairCar} from '../shared/carDamage.js'
import {carBlocks} from '../shared/driving.js'
import {recoverVehicle} from '../shared/missionRecovery.js'
import {canMove,floorY} from '../shared/physics.js'
import {blocked,ground} from '../world.js'
import {inBounds} from '../shared/perimeter.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'
import * as field from '../shared/mowing.js'
import * as stables from '../shared/forage.js'

const abandonedMs=120000

export const mowing={
 kind:'mowing',vehicle:'mower',start:field.START,radius:field.START_RADIUS,
 canStart:field.canStartMowing,begin:field.beginMowing,skip:field.skipMowingScene,
 advance:field.advanceMowing,create:field.createMower,unload:field.unloadMowing,
 busy:'El campo ya está ocupado',blocked:'Vuelve al campo cuando esté libre la zona de inicio',
 full:'No hay sitio para el cortacésped. Vuelve a intentarlo.',wreck:'Cortacésped destruido.',
 clearance:1.56,pitch:-.18,
 *parking(){
  for(let u=-16;u<=16;u+=4)for(let v=10;v>=-14;v-=3)yield field.fieldPoint(u,v)
 }
}

export const forage={
 kind:'forage',vehicle:'mini',start:stables.START,radius:stables.START_RADIUS,limit:stables.LIMIT_MS,
 canStart:stables.canStartForage,begin:stables.beginForage,skip:stables.skipForageScene,
 advance:stables.advanceForage,create:stables.createMini,load:stables.loadForage,unload:stables.unloadForage,
 busy:'Otro jugador está llevando el forraje',blocked:'Vuelve a las cuadras cuando esté libre la puerta',
 full:'No hay sitio para la mini. Vuelve a intentarlo.',wreck:'Mini destruida.',
 clearance:stables.MINI_CLEARANCE,pitch:-.04,
 *parking(){
  for(const {x,z} of stables.miniSpots()){
   if(inBounds(x,z,this.clearance)&&!blocked(x,z,this.clearance))yield {x,z,y:ground(x,z)}
  }
 }
}

function freeze(p){
 resetStance(p)
 Object.assign(p,{cinematic:true,input:still(),vx:0,vz:0,reloadAt:0})
}

// Una sola reserva por misión y sala. El dueño y el vehículo son referencias
// del servidor, nunca identificadores o posiciones enviados por el cliente.
export class VehicleMission{
 constructor(match,rules){
  this.match=match
  this.rules=rules
  this.serial=0
  this.abandoned=new Set()
 }
 start(p,started){
  const {match:m,rules}=this
  if(p.team||p.bot||m.missionFor(p)||!rules.canStart(p))return
  if(this.owner)return m.notice(p,rules.busy)
  this.owner=p
  this.run=rules.begin(m.now,rules.vehicle+'-'+ ++this.serial,started)
  freeze(p)
 }
 skip(p){
  if(p===this.owner)this.rules.skip(this.run)
 }
 recover(p){
  const {match:m,car}=this
  if(p!==this.owner||!car||p.vehicle!==car||car.driver!==p.id)return
  const error=recoverVehicle(this.run,car,m.now,m.cars,m.occupants())
  if(error)return m.notice(p,error)
  p.input=still()
  m.seat(p,car)
  m.notice(p,'Vehículo recolocado')
 }
 load(p){
  if(p===this.owner&&this.car&&p.vehicle===this.car)this.rules.load(this.run,this.match.now,this.car)
 }
 unload(p){
  if(p!==this.owner||!this.car||p.vehicle!==this.car)return
  // Retirar la mini y proteger al jugador en la misma acción de entrega.
  if(this.rules.unload(this.run,this.match.now,this.car)&&this.run.phase==='outro')this.step(0)
 }
 remove(car){
  const m=this.match,driver=m.players.get(car.driver)
  if(driver?.vehicle===car)m.park(driver,true)
  this.abandoned.delete(car)
  m.cars.splice(m.cars.indexOf(car),1)
  m.emit('parked',{id:car.id,[this.rules.vehicle]:true,removed:true})
 }
 release(p,killed=false){
  if(this.owner!==p)return
  const car=this.car,m=this.match
  if(killed){
   p.retryMission={kind:this.rules.kind,started:this.run.started}
   if(car){
    car.owner=null
    car.expiresAt=m.now+abandonedMs
    this.abandoned.add(car)
    m.emit('parked',m.carState(car))
   }
  }else if(car)this.remove(car)
  this.owner=this.car=this.run=null
  p.cinematic=false
 }
 timeout(p){
  this.release(p)
  this.match.tell(p.id,'missionResult',{kind:this.rules.kind,timeout:true})
 }
 restart(p,started){
  const {match:m,rules}=this
  delete p.retryMission
  if(rules.limit&&m.now-started>=rules.limit)return this.timeout(p)
  if(this.owner)return m.notice(p,rules.busy)
  // El punto de inicio puede estar ocupado por una máquina abandonada.
  const actors=m.occupants()
  for(let i=0;i<=8;i++){
   const offset=i?rules.radius-.1:0
   const point={x:rules.start.x+offset*Math.cos(i*Math.PI/4),z:rules.start.z+offset*Math.sin(i*Math.PI/4)}
   if(!canMove({},point.x,point.z)||m.carAt(point.x,point.z)||actors.some(a=>a!==p&&distance(a,point)<(a.car?3:1)))continue
   if(p.vehicle)m.park(p,true)
   Object.assign(p,rules.start,point,{y:floorY(point),jump:0,vy:0,vault:null,deck:null,tunnel:false})
   this.start(p,started)
   return
  }
  m.notice(p,rules.blocked)
 }
 spawn(){
  const {match:m,owner:p,rules}=this,actors=m.occupants()
  // Varias bajas seguidas pueden dejar máquinas en la zona de entrega.
  for(const point of rules.parking()){
   if(carBlocks(m.cars,point.x,point.z,rules.clearance)||actors.some(a=>distance(a,point)<rules.clearance+(a.car?2.45:.34)))continue
   this.car={...rules.create(this.run.carId),...point,owner:p.id}
   m.cars.push(this.car)
   m.emit('parked',m.carState(this.car))
   p.yaw=Math.atan2(p.x-point.x,p.z-point.z)
   p.pitch=rules.pitch
   p.cinematic=false
   return
  }
  this.release(p)
  m.notice(p,rules.full)
 }
 step(dt){
  const m=this.match
  for(const car of this.abandoned){
   // El plazo no se renueva al subir o bajar. Si estalló en la baja,
   // respeta primero el tiempo habitual de los restos del vehículo.
   if(m.now>=car.expiresAt)this.remove(car)
   else if(car.destroyed&&(car.revive-=dt)<=0){
    repairCar(car)
    m.emit('parked',m.carState(car))
   }
  }
  const {owner:p,run,car,rules}=this
  if(!p)return
  if(car?.destroyed){
   this.release(p)
   m.notice(p,rules.wreck+' La misión vuelve a empezar.')
   this.restart(p,run.started)
   return
  }
  switch(rules.advance(run,m.now,car,!!car&&p.vehicle===car,p)){
   case 'timeout':return this.timeout(p)
   case 'spawn':return this.spawn()
   case 'outro':
    this.remove(car)
    this.car=null
    freeze(p)
    break
   case 'complete':
    this.release(p)
    m.publicCoins?.mission(p,(run.deliveredAt??m.now)-run.started,rules.kind)
    break
  }
 }
}
