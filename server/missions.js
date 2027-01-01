import * as river from '../shared/crayfish.js'
import {crayfishRecord} from '../shared/captures.js'
import {distance,load} from '../shared/catalog.js'
import {repairCar} from '../shared/carDamage.js'
import {carBlocks,missionVehicle} from '../shared/driving.js'
import {recoverVehicle,turnPickup,turnCupra,stationExit} from '../shared/missionRecovery.js'
import {canMove,floorY} from '../shared/physics.js'
import {blocked,ground} from '../world.js'
import {inBounds} from '../shared/perimeter.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'
import * as field from '../shared/mowing.js'
import * as stables from '../shared/forage.js'
import * as fair from '../shared/fiesta.js'
import * as lamb from '../shared/cordero.js'
import * as flour from '../shared/harina.js'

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

export const fiesta={
 kind:'fiesta',vehicle:'pickup',start:fair.START,radius:fair.START_RADIUS,limit:fair.LIMIT_MS,
 canStart:fair.canStartFiesta,begin:fair.beginFiesta,skip:fair.skipFiesta,
 advance:fair.advanceFiesta,create:fair.createPickup,turn:turnPickup,
 busy:'Fabio ya ha mandado a alguien a la Venta',blocked:'Vuelve a las casetas cuando esté libre la zona de inicio',
 full:'No hay sitio para la pickup. Vuelve a intentarlo.',wreck:'Pickup destruida.',
 clearance:fair.CLEARANCE,pitch:-.04,
 *parking(){
  for(const {x,z} of fair.parking()){
   if(inBounds(x,z,this.clearance)&&!blocked(x,z,this.clearance))yield {x,z,y:ground(x,z)}
  }
 }
}

export const cordero={
 kind:'cordero',vehicle:'pickup',prefix:'pickup-cordero',start:lamb.START,radius:lamb.START_RADIUS,
 canStart:p=>p.corderoEligible&&lamb.canStartCordero(p),begin:lamb.beginCordero,skip:lamb.skipCordero,
 advance:lamb.advanceCordero,create:lamb.createPickup,
 busy:'Fabio ya ha mandado a alguien a por el cordero',blocked:'Vuelve a la pista cuando esté libre el paseo',
 full:'No hay sitio para la pickup. Vuelve a intentarlo.',wreck:'Pickup destruida.',
 clearance:lamb.CLEARANCE,pitch:-.04,
 *parking(){
  for(const {x,z} of lamb.parking()){
   if(inBounds(x,z,this.clearance)&&!blocked(x,z,this.clearance))yield {x,z,y:ground(x,z)}
  }
 }
}

export const crayfish={
 kind:'crayfish',vehicle:'crayfish',start:river.START,radius:2.4,
 canStart:river.canStart,begin:river.begin,skip:river.skip,advance:river.advance,create:river.createCar,
 busy:'Axel está enseñando a otro pescador',blocked:'Vuelve a la charca de Angelón',
 full:'No hay sitio para aparcar junto al parque. Vuelve a intentarlo.',clearance:river.CLEARANCE,pitch:-.04,
 *parking(){
  for(const spot of river.parking()){
   const {x,z}=spot
   if(inBounds(x,z,this.clearance)&&!blocked(x,z,this.clearance))yield {...spot,y:ground(x,z)}
  }
 }
}

export const harina={
 kind:'harina',vehicle:'cupra',start:flour.START,radius:flour.START_RADIUS,checkpoint:flour.CHECKPOINT,
 canStart:flour.canStartHarina,begin:flour.beginHarina,skip:flour.skipHarina,
 advance:flour.advanceHarina,create:flour.createCupra,turn:turnCupra,
 busy:'El cura ya ha prestado el Cupra',blocked:'Vuelve al altar cuando haya sitio',
 full:'No hay sitio para el Cupra. Vuelve a intentarlo.',clearance:flour.CLEARANCE,pitch:-.04,
 *parking(checkpoint){
  for(const spot of flour.parking(checkpoint)){
   const {x,z}=spot
   if(inBounds(x,z,this.clearance,false,checkpoint)&&!blocked(x,z,this.clearance))yield {...spot,y:ground(x,z)}
  }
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

export function handleNet(match,p,run,request){
 const event=river.act(run,p,match.now,request,load(p))
 if(event==='full')match.notice(p,'Mochila llena · Haz sitio y recoge de nuevo')
 if(event==='film'){
  if(run.kind==='river'&&run.motion?.type==='lift'){
   match.capture?.(p,crayfishRecord(run.motion.count,false,match.now))
   match.publicCoins?.work?.(p,'crayfish',run.motion.count)
  }
  freeze(p)
 }
}

export function freeze(p){
 resetStance(p)
 Object.assign(p,{cinematic:true,input:still(),vx:0,vz:0,reloadAt:0})
}

// Tanto los encargos por turnos como las lecciones individuales dejan
// el vehículo en la sala dos minutos tras una baja, aunque el dueño se vaya.
export class MissionCars{
 constructor(match){
  this.match=match
  this.abandoned=new Set()
 }
 recover(p,run,car){
  const m=this.match
  if(!car||p.vehicle!==car||car.driver!==p.id)return
  const error=recoverVehicle(run,car,m.now,m.cars,m.occupants(),m.homes)
  if(error)return m.notice(p,error)
  p.input=still()
  m.seat(p,car)
  m.notice(p,'Vehículo recolocado')
 }
 remove(car){
  const m=this.match,driver=m.players.get(car.driver)
  this.abandoned.delete(car)
  const index=m.cars.indexOf(car)
  if(index<0)return
  if(driver?.vehicle===car)m.park(driver,true)
  // El Montero público recupera su plaza cuando se despeje. Los que
  // se prestaron solo para el encargo sí se retiran de la sala.
  if(car===m.montero){
   delete car.expiresAt
   car.returnAt=m.now
   m.emit('parked',m.carState(car))
   return
  }
  m.cars.splice(index,1)
  m.emit('parked',{id:car.id,[car.montero?'montero':missionVehicle(car)]:true,removed:true})
 }
 abandon(car){
  const m=this.match
  car.owner=null
  car.expiresAt=m.now+abandonedMs
  this.abandoned.add(car)
  m.emit('parked',m.carState(car))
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
 }
}

// Una sola reserva por misión y sala. El dueño y el vehículo son referencias
// del servidor, nunca identificadores o posiciones enviados por el cliente.
export class VehicleMission{
 constructor(match,rules){
  this.match=match
  this.rules=rules
  this.serial=0
  if(rules===crayfish)this.saving=new Set()
 }
 start(p,started){
  const {match:m,rules}=this
  if(m.duel||p.team||p.bot||m.missionFor(p)||this.saving?.has(p.id)||!rules.canStart(p))return
  if(m.blessed(p))return m.warnBlessed(p)
  if(this.owner)return m.notice(p,rules.busy)
  this.owner=p
  this.run=rules.begin(m.now,(rules.prefix??rules.vehicle)+'-'+ ++this.serial,started)
  if(rules===harina)p.harinaRoute=true
  if(rules===crayfish)p.harinaRoute='river'
  freeze(p)
 }
 act(p,phase){
  const {match:m,run,car}=this
  if(p!==this.owner)return
  if(this.rules===crayfish)return handleNet(m,p,run,phase)
  if(this.rules!==cordero||phase!==run.phase)return
  const before=car?.fill
  if(!lamb.act(run,m.now,p,car))return
  if(run.actionAt!=null)freeze(p)
  if(before!==car.fill)m.emit('parked',m.carState(car))
 }
 skip(p){
  if(p===this.owner)this.rules.skip(this.run)
 }
 answer(p,index){
  if(this.rules===harina&&p===this.owner&&this.car&&p.vehicle===this.car&&this.car.driver===p.id)
   flour.answer(this.run,index,this.match.now)
 }
 choose(p,pay){
  const {match:m,run,car}=this
  if(p!==this.owner||this.rules!==fiesta||run.phase!=='choice'||run.saving||
   !car||p.vehicle!==car||car.driver!==p.id||m.now-run.started>=fair.LIMIT_MS)return
  if(!pay)return fair.decide(run,m.now,false)
  if(!(p.wallet>=fair.PRICE)){run.error='funds';return}
  if(!m.publicCoins){run.error='connection';return}
  run.saving=true
  m.publicCoins.fine(p,run,result=>{
   if(run!==this.run)return
   delete run.saving
   if(!result?.paid){run.error=result?.error||'connection';return}
   fair.decide(run,m.now,true)
  })
 }
 recover(p){
  if(p===this.owner)this.match.missionCars.recover(p,this.run,this.car)
 }
 load(p){
  if(p===this.owner&&this.car&&p.vehicle===this.car)this.rules.load(this.run,this.match.now,this.car)
 }
 unload(p){
  if(p!==this.owner||!this.car||p.vehicle!==this.car)return
  // Retirar la mini y proteger al jugador en la misma acción de entrega.
  if(this.rules.unload(this.run,this.match.now,this.car)&&this.run.phase==='outro')this.step()
 }
 abandon(car){
  const m=this.match
  if(car.cupra||car.crayfish){
   delete car.nico
   // El siguiente conductor puede usar el coche pero no salir al sur.
   delete car.harinaRoute
   if(!inBounds(car.x,car.z,this.rules.clearance)){
    const spot=this.freeSpot(false)
    if(!spot)return m.missionCars.remove(car)
    Object.assign(car,spot)
   }
  }
  if(car.pickup||car.cupra){
   car.fill=0
   delete car.stopZ
  }
  m.missionCars.abandon(car)
 }
 release(p,killed=false){
  if(this.owner!==p)return
  const car=this.car,m=this.match
  if(killed){
   p.retryMission={kind:this.rules.kind,started:this.run.started,...(this.run.paid&&{paid:true})}
   if(this.rules.checkpoint&&this.run.checkpoint)p.retryMission.checkpoint=true
   if(car?.pickup&&car.destroyed){
    p.retryMission.wreck=true
    m.missionCars.remove(car)
   }else if(car)this.abandon(car)
  }else if(car)m.missionCars.remove(car)
  if(this.rules===harina||this.rules===crayfish){
   delete p.harinaRoute
   if(!killed&&!inBounds(p.x,p.z,.35)){
    if(p.vehicle)m.park(p,true)
    Object.assign(p,this.rules===crayfish?river.START:stationExit(m.cars,m.occupants()),{jump:0,vy:0,vx:0,vz:0,vault:null,deck:null,tunnel:false,input:still()})
   }
  }
  this.owner=this.car=this.run=null
  p.cinematic=false
 }
 timeout(p){
  this.release(p)
  this.match.tell(p.id,'missionResult',{kind:this.rules.kind,timeout:true})
 }
 restart(p,started){
  const {match:m,rules}=this
  const {paid,wreck,checkpoint}=p.retryMission??{}
  delete p.retryMission
  if(rules.limit&&m.now-started>=rules.limit)return this.timeout(p)
  if(this.owner)return m.notice(p,rules.busy)
  // El punto de inicio puede estar ocupado por una máquina abandonada.
  const actors=m.occupants()
  const start=checkpoint?rules.checkpoint:rules.start
  for(let i=0;i<=8;i++){
   const offset=i?rules.radius-.1:0
   const point={x:start.x+offset*Math.cos(i*Math.PI/4),z:start.z+offset*Math.sin(i*Math.PI/4)}
   if(!canMove({harinaRoute:checkpoint},point.x,point.z)||m.carAt(point.x,point.z)||actors.some(a=>a!==p&&distance(a,point)<(a.car?3:1)))continue
   if(p.vehicle)m.park(p,true)
   Object.assign(p,start,point,{y:floorY(point),jump:0,vy:0,vault:null,deck:null,tunnel:false})
   if(checkpoint){
    p.harinaRoute=true
    this.owner=p
    this.run=rules.begin(m.now,rules.vehicle+'-'+ ++this.serial,started,true)
    return this.spawn()
   }
   this.start(p,started)
   if(this.owner===p&&paid)this.run.paid=true
   if(wreck)this.skip(p)
   return
  }
  m.notice(p,rules.blocked)
 }
 freeSpot(checkpoint){
  const {match:m,rules}=this,actors=m.occupants()
  for(const point of rules.parking(checkpoint)){
   if(carBlocks(m.cars,point.x,point.z,rules.clearance)||actors.some(a=>distance(a,point)<rules.clearance+(a.car?2.45:.34)))continue
   return point
  }
 }
 spawn(){
  const {match:m,owner:p,rules}=this
  // Varias bajas seguidas pueden dejar máquinas en la zona de entrega.
  const point=this.freeSpot(this.run.checkpoint)
  if(point){
   this.car={...rules.create(this.run.carId,this.run.checkpoint),...point,owner:p.id}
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
 finishCrayfish(p,run,elapsed){
  const m=this.match,at=m.now,life=p.life
  // Mantener la escena hasta confirmar la cuenta. Un reenvío del final
  // o una reconexión no deben entregar dos veces la red de la lección.
  this.saving.add(p.id)
  const finish=reward=>{
   this.saving.delete(p.id)
   if(reward&&!reward.error){
    if(m.players.get(p.id)===p&&!p.dead&&p.life===life)river.collect(p,run.catchCount)
    m.capture?.(p,crayfishRecord(run.catchCount,true,at))
   }
   if(this.run!==run)return
   this.release(p)
   if(!reward||reward.error)return m.notice(p,reward?.error==='completed'?
    'Ya completaste la lección de Axel. Puedes ir al río por libre.':'No se pudo guardar la lección. Vuelve a intentarlo en la charca.')
   if(m.publicCoins)m.tell(p.id,'missionResult',{...reward,kind:'crayfish',catchCount:run.catchCount})
  }
  if(m.publicCoins)m.publicCoins.mission(p,elapsed,'crayfish',false,finish)
  else{p.crayfishDone=true;finish({})}
 }
 step(){
  const {match:m,owner:p,run,car,rules}=this
  if(!p||this.saving?.has(p.id))return
  if(rules===fiesta&&car&&run.phase!=='arrest'&&m.now-run.started>=fair.LIMIT_MS)return this.timeout(p)
  if(car?.destroyed&&rules===fiesta){
   // La pickup vacía o robada puede explotar lejos del participante.
   // Retirar esa unidad y volver al aparcamiento con el mismo reloj.
   m.missionCars.remove(car)
   this.car=null
   this.run=fair.beginFiesta(m.now,'pickup-'+ ++this.serial,run.started)
   if(run.paid)this.run.paid=true
   this.run.phase='board'
   this.spawn()
   if(this.car)m.notice(p,'Pickup destruida. Recoge otra en el ferial.')
   return
  }
  if(car?.destroyed){
   this.release(p)
   m.notice(p,rules.wreck+' La misión vuelve a empezar.')
   this.restart(p,run.started)
   return
  }
  const before=car?.fill
  const passenger=car?.nico
  const event=rules.advance(run,m.now,car,!!car&&p.vehicle===car,p)
  if(car?.crayfish&&passenger!==car.nico)m.emit('parked',m.carState(car))
  if(car?.cordero&&car.driver==null&&car.fill!==before)m.emit('parked',m.carState(car))
  switch(event){
   case 'bite':
    if(!(p.shieldUntil>m.now)&&p.hp>1){
     const damage=Math.min(p.hp-1,lamb.BITE_DAMAGE)
     p.hp-=damage
     m.tell(p.id,'wound',{by:'Perro pastor',damage})
    }
    break
   case 'failed':
    this.release(p)
    m.tell(p.id,'missionResult',{kind:rules.kind,failed:true,reason:run.reason})
    break
   case 'timeout':return this.timeout(p)
   case 'arrested':
    this.release(p)
    Object.assign(p,stationExit(m.cars,m.occupants()))
    m.tell(p.id,'missionResult',{kind:rules.kind,arrested:true})
    break
   case 'spawn':return this.spawn()
   case 'film':
    freeze(p)
    break
   case 'turn':
    rules.turn(car,m.cars,m.occupants())
    m.seat(p,car)
    // Continúa con la misma salida que al terminar cualquier otro plano.
   case 'resume':
    p.cinematic=false
    p.input=still()
    break
   case 'outro':
    m.missionCars.remove(car)
    this.car=null
    freeze(p)
    break
   case 'complete':
    const elapsed=(run.deliveredAt??m.now)-run.started
    if(rules===crayfish)return this.finishCrayfish(p,run,elapsed)
    this.release(p)
    if(rules===harina)m.bless(p)
    m.publicCoins?.mission(p,elapsed,rules.kind,!!run.fined)
    break
  }
 }
}
