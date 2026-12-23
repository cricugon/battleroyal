import {distance} from '../shared/catalog.js'
import {repairCar} from '../shared/carDamage.js'
import {carBlocks} from '../shared/driving.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'
import {START,START_RADIUS,fieldPoint,canStartMowing,beginMowing,createMower,advanceMowing,unloadMowing,skipMowingScene} from '../shared/mowing.js'

const abandonedMs=120000

function freeze(p){
 resetStance(p)
 Object.assign(p,{cinematic:true,input:still(),vx:0,vz:0,reloadAt:0})
}

// Una sola reserva por sala pública. El dueño y el vehículo son referencias
// del servidor, nunca identificadores o posiciones enviados por el cliente.
export class MowingMission{
 constructor(match){
  this.match=match
  this.serial=0
  this.abandoned=new Set()
 }
 start(p){
  const m=this.match
  if(p.team||p.bot||!canStartMowing(p))return
  if(this.owner)return m.notice(p,'El campo ya está ocupado')
  this.owner=p
  this.run=beginMowing(m.now,'mower-'+ ++this.serial)
  freeze(p)
 }
 skip(p){
  if(p===this.owner)skipMowingScene(this.run,this.match.now)
 }
 unload(p){
  if(p===this.owner&&this.car&&p.vehicle===this.car)unloadMowing(this.run,this.match.now,this.car)
 }
 remove(car){
  const m=this.match,driver=m.players.get(car.driver)
  if(driver?.vehicle===car)m.park(driver,true)
  this.abandoned.delete(car)
  m.cars.splice(m.cars.indexOf(car),1)
  m.emit('parked',{id:car.id,mower:true,removed:true})
 }
 release(p,killed=false){
  if(this.owner!==p)return
  const car=this.car,m=this.match
  if(killed){
   p.retryMowing=true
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
 restart(p){
  const m=this.match
  delete p.retryMowing
  if(this.owner)return m.notice(p,'Otro jugador ha empezado la misión del campo')
  // El punto de inicio puede estar ocupado por una máquina abandonada.
  const actors=m.occupants()
  for(let i=0;i<=8;i++){
   const offset=i?START_RADIUS-.1:0
   const point={x:START.x+offset*Math.cos(i*Math.PI/4),z:START.z+offset*Math.sin(i*Math.PI/4)}
   if(m.carAt(point.x,point.z)||actors.some(a=>a!==p&&distance(a,point)<(a.car?3:1)))continue
   if(p.vehicle)m.park(p,true)
   Object.assign(p,START,point,{jump:0,vy:0,vault:null,deck:null,tunnel:false})
   this.start(p)
   return
  }
  m.notice(p,'Vuelve al campo cuando esté libre la zona de inicio')
 }
 spawn(){
  const m=this.match,p=this.owner,actors=m.occupants()
  // Varias bajas seguidas pueden dejar máquinas en la zona de entrega.
  for(let u=-16;u<=16;u+=4)for(let v=10;v>=-14;v-=3){
   const point=fieldPoint(u,v)
   if(carBlocks(m.cars,point.x,point.z,1.56)||actors.some(a=>distance(a,point)<(a.car?4:1.9)))continue
   this.car={...createMower(this.run.carId),...point,owner:p.id}
   m.cars.push(this.car)
   m.emit('parked',m.carState(this.car))
   p.yaw=Math.atan2(p.x-point.x,p.z-point.z)
   p.pitch=-.18
   p.cinematic=false
   return
  }
  this.release(p)
  m.notice(p,'No hay sitio para el cortacésped. Vuelve a intentarlo.')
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
  const {owner:p,run,car}=this
  if(!p)return
  if(car?.destroyed){
   this.release(p)
   m.notice(p,'Cortacésped destruido. La misión vuelve a empezar.')
   this.restart(p)
   return
  }
  switch(advanceMowing(run,m.now,car,!!car&&p.vehicle===car)){
   case 'spawn':return this.spawn()
   case 'outro':
    this.remove(car)
    this.car=null
    freeze(p)
    break
   case 'reward':
    this.release(p)
    m.publicCoins?.mowing(p,m.now-run.started)
    break
  }
 }
}
