import * as rod from '../shared/fishing.js'
import {fishRecord} from '../shared/captures.js'
import {docks,beach,inWater,onBeach} from '../shared/arquillo.js'
import {resetStance} from '../shared/stance.js'
import {still} from '../shared/motion.js'
import {carBlocks,missionVehicle,recoverySpace,spawnInvestorCar} from '../shared/driving.js'
import {roadX} from '../shared/bonanza.js'
import {inCubillo} from '../shared/cubillo.js'
import {east} from '../shared/n322.js'
import {monteroFishingNotice} from '../shared/montero.js'
import {ground} from '../world.js'
import {removeWeapon} from './weaponSlots.js'

function settle(p){
 resetStance(p)
 p.input=still()
 p.reloadAt=0
 p.tunnel=false
}

function solo(run){
 delete run.mate
 delete run.passenger
 delete run.mateFishing
 run.speed=0
}

// Si otra embarcación o un coche ocupan el lugar guardado, buscar sitio
// en la misma superficie sin desplazar a los jugadores que siguen allí.
function nearby(x,z,step,free){
 if(free(x,z))return {x,z}
 for(let r=step;r<=step*5;r+=step)for(let i=0;i<16;i++){
  const u=x+r*Math.cos(i*Math.PI/8),v=z+r*Math.sin(i*Math.PI/8)
  if(free(u,v))return {x:u,z:v}
 }
}

// Alguien puede haber aparcado o detenido su coche en el punto de partida.
function roadReturn(m,trip){
 const {car}=trip
 if(!car)return trip
 const actors=m.occupants()
 const clear=at=>recoverySpace({...car,...at,yaw:at.yaw+Math.PI},m.cars,actors)
 if(clear({x:trip.x,y:trip.y,z:trip.z,yaw:trip.yaw}))return trip
 if(inCubillo(trip.x,trip.z)){
  for(let x=east.x;x>east.x-95;x-=5)for(const dz of [-3,3,0]){
   const at={x,z:east.z+dz,y:0,yaw:Math.PI/2}
   if(clear(at))return {...at,car}
  }
  return
 }
 for(let z=rod.GATE.z;z<rod.GATE.z+100;z+=5){
  for(const delta of [-2.65,2.65,0]){
   const x=roadX(z)+delta
   const at={x,z,y:ground(x,z),yaw:Math.PI}
   if(clear(at))return {...at,car}
  }
 }
}

export class Fishing{
 constructor(match){
  this.match=match
  this.serial=0
  this.returnSeats=new WeakMap()
 }
 location(p){
  if(!p.lakeTrip||p.dead||p.team||p.bot||p.fishing&&p.fishing.kind!=='angling')return
  const {x,y,z,yaw}=p.lakeTrip,boat=p.fishing
  // El lance, la picada y la captura nunca se reconstruyen a partir
  // de la posición. El aparcamiento se busca por dueño al reanudar.
  return {kind:'lake',origin:{x,y,z,yaw},x:p.x,y:0,z:p.z,yaw:boat?.yaw??p.yaw,pitch:boat?0:p.pitch,
   ...(boat&&{dock:boat.dock,...(boat.mate&&{mate:boat.mate})})}
 }
 resume(p,at){
  const m=this.match
  if(at?.kind!=='lake'||!at.origin||!p.fishingDone||p.dead||p.team||p.bot||p.vehicle||m.missionFor(p))return false
  const {origin,x,z,yaw,pitch,dock}=at
  if(![x,z,yaw,pitch,origin.x,origin.z,origin.yaw].every(Number.isFinite)||!rod.atLakeAccess(origin))return false
  const boat=dock!=null
  if(boat?(!Number.isInteger(dock)||!docks[dock]||!inWater(x,z,1.8)):!onBeach(x,z))return false
  p.lakeTrip={x:origin.x,z:origin.z,y:ground(origin.x,origin.z),yaw:origin.yaw}
  const car=m.cars.find(c=>c.lakeOwner===p.id&&(c.vespino||c.tripUntil>m.now))
  if(car){
   Object.assign(p.lakeTrip,{car,slot:car.lakeSlot})
   delete car.tripUntil
   delete car.lakeSlot
   delete car.lakeOrigin
  }
  settle(p)
  if(boat){
   const pilots=[...m.players.values()].filter(q=>q.connected&&q.fishing?.kind==='angling'&&!q.fishing.passenger)
   // Si salieron los dos, solo quien salió primero tenía todavía pareja
   // al guardar la posición. Se pueden reconectar en cualquier orden.
   const pilot=pilots.find(q=>(q.id===at.mate||this.returnSeats.get(q.fishing)===p.id)&&
    !q.fishing.mate&&Math.hypot(q.x-x,q.z-z)<3)
   if(pilot){
    p.fishing=rod.board(m.now,dock)
    this.pair(p,pilot)
    return true
   }
   const spot=nearby(x,z,3.2,(u,v)=>inWater(u,v,1.8)&&pilots.every(q=>Math.hypot(q.x-u,q.z-v)>=3))
   if(spot){
    p.fishing={...rod.board(m.now,dock),...spot,yaw}
    if(at.mate)this.returnSeats.set(p.fishing,at.mate)
    rod.place(p,p.fishing)
    return true
   }
  }
  const spot=boat?beach:nearby(x,z,1,(u,v)=>onBeach(u,v)&&!m.carAt(u,v))??beach
  rod.place(p,{...spot,y:0,yaw})
  p.pitch=Math.max(-1.45,Math.min(1.45,pitch))
  return true
 }
 board(p){
  const m=this.match,dock=rod.nearestDock(p)
  if(dock<0)return
  const pilot=rod.dockCrew(m.players.values(),dock)
  if(pilot?.fishing.mate)return m.notice(p,'Ese hidropedal ya lleva a dos. Prueba en otro pantalán.')
  settle(p)
  p.fishing=rod.board(m.now,dock)
  if(!pilot)return rod.place(p,p.fishing)
  this.pair(p,pilot)
 }
 pair(p,pilot){
  this.returnSeats.delete(pilot.fishing)
  pilot.fishing.mate=p.id
  Object.assign(p.fishing,{mate:pilot.id,passenger:true,dock:pilot.fishing.dock})
  this.syncCrew(p)
  this.match.notice(pilot,'Ha subido '+p.name+'. Tú llevas el timón.')
  this.match.notice(p,'Compartes hidropedal con '+pilot.name+'. Puedes pescar con tu caña.')
 }
 // Cada plaza tiene su propio lance, reloj de picada y mochila. Solo el
 // piloto integra el movimiento, sea cual sea el orden del turno del servidor.
 syncCrew(p){
  const run=p.fishing
  if(!run.mate)return
  const other=this.match.players.get(run.mate)
  if(other?.fishing?.mate!==p.id)return solo(run)
  const pilot=run.passenger?other:p,passenger=run.passenger?p:other
  const a=pilot.fishing,b=passenger.fishing
  a.mateFishing=b.phase!=='boat'
  b.mateFishing=a.phase!=='boat'
  if(a.mateFishing||b.mateFishing)a.speed=0
  Object.assign(b,{x:a.x,y:a.y,z:a.z,yaw:a.yaw,speed:a.speed})
  rod.place(passenger,b)
 }
 unpair(p){
  if(!p.fishing?.mate)return
  const other=this.match.players.get(p.fishing.mate)
  if(other?.fishing?.mate!==p.id)return
  solo(other.fishing)
  settle(other)
  this.match.notice(other,'Te has quedado al timón del hidropedal.')
 }
 act(p,v){
  const m=this.match
  if(p.team||p.bot||p.vegaBusy||p.hunt||p.savingFish||p.cinematic||p.jump||p.barSeat!=null||p.boardSeat!=null)return
  if(p.fishing){
   if(v.type==='missionCancel'&&p.fishing.kind==='fishing')return this.release(p)
   if(v.type!=='fishingAct')return
   const before=p.fishing.phase
   if(before==='space'){
    let angle=p.yaw
    rod.chooseCatch(p.fishing,m.now,p,v,row=>{
     if(row.slot!=null)removeWeapon(p,row.slot)
     m.addLoot(m.dropPoint(p,angle+=2.4),row.item,row.count,row.mag,false,row.lot)
    })
    if(p.fishing.phase==='space')return
   }else if(rod.fishAction(p.fishing,m.now,p,v.phase)==='dock'){
    const d=docks[rod.dockAt(p.fishing)]
    this.unpair(p)
    delete p.fishing
    rod.place(p,{...beach,x:d.x,yaw:0})
    settle(p)
    return
   }
   this.syncCrew(p)
   if((before==='reel'||before==='space')&&p.fishing.phase==='catch'){
    m.capture?.(p,fishRecord(p.fishing,m.now))
    if(p.fishing.kind==='angling'&&!p.fishing.released)m.publicCoins?.work?.(p,'fish')
   }
   p.cinematic=rod.fishingFilm(p.fishing)
   return
  }
  if(p.lakeTrip){
   if(v.type==='lakeExit'&&rod.canLeave(p))return this.depart(p)
   if(v.type==='lakeBoard')return this.board(p)
   return
  }
  if(m.missionFor(p))return
  if(v.type==='fishingStart'&&rod.canLearn(p)){
   if(m.blessed(p))return m.warnBlessed(p)
   return this.restart(p)
  }
  if(v.type!=='lakeTravel'||!p.fishingDone||!rod.atLakeAccess(p))return
  const car=p.vehicle
  const warning=monteroFishingNotice(car,'lake')
  if(warning)return m.notice(p,warning)
  if(car&&(car.copilot!=null||missionVehicle(car)))return m.notice(p,'Aparca primero y viaja a pie.')
  const used=new Set([...m.players.values()].filter(q=>q.lakeTrip?.car).map(q=>q.lakeTrip.slot))
  for(const c of m.cars)if(c.lakeOwner&&c.lakeSlot!=null)used.add(c.lakeSlot)
  let slot=0
  while(used.has(slot))slot++
  p.lakeTrip=rod.arrive(p,car,slot)
  settle(p)
  if(car)m.emit('parked',m.carState(car))
 }
 releaseParking(car,now){
  const at=roadReturn(this.match,{...car.lakeOrigin,car})??car.lakeOrigin
  Object.assign(car,{x:at.x,y:at.y,z:at.z,yaw:at.yaw+Math.PI,speed:0,steer:0})
  delete car.lakeOwner
  delete car.lakeSlot
  delete car.lakeOrigin
  if(!car.vespino)car.returnAt=now
  this.match.emit('parked',this.match.carState(car))
 }
 depart(p,leaving=false){
  const m=this.match,{car}=p.lakeTrip
  const at=roadReturn(m,p.lakeTrip)
  if(!at&&!leaving)return m.notice(p,'Hay atasco en la nacional. Inténtalo en un momento.')
  this.unpair(p)
  delete p.fishing
  rod.depart(p,at??p.lakeTrip)
  delete p.lakeTrip
  settle(p)
  if(!car){
   const obstacle=m.cars.find(c=>carBlocks([c],p.x,p.z))
   if(obstacle)Object.assign(p,m.safeDoor(obstacle))
  }else{
   m.mount(p,car)
   if(leaving&&p.vehicle)m.park(p,true)
   else m.emit('parked',m.carState(car))
  }
 }
 restart(p){
  delete p.retryMission
  settle(p)
  p.fishing=rod.learn(this.match.now,!!p.housingReserved)
  p.cinematic=true
  rod.place(p,p.fishing)
 }
 spawn(p){
  const m=this.match
  const car=spawnInvestorCar('investor-'+ ++this.serial,m.cars,m.occupants())
  if(!car){
   this.release(p)
   return m.notice(p,'No hay sitio para aparcar junto al parque. Vuelve a intentarlo.')
  }
  car.owner=p.id
  p.fishing.carId=p.investorCarId=car.id
  m.cars.push(car)
  m.emit('parked',m.carState(car))
  settle(p)
  p.cinematic=false
  p.yaw=Math.atan2(p.x-car.x,p.z-car.z)
  p.pitch=-.04
 }
 car(p){
  return this.match.cars.find(c=>c.id===p.fishing.carId&&c.investor&&c.owner===p.id)
 }
 recover(p){
  if(rod.drivingLesson(p.fishing))this.match.missionCars.recover(p,p.fishing,this.car(p))
 }
 skip(p){this.step(p,0,true)}
 step(p,dt,skip=false){
  const m=this.match,run=p.fishing
  let event
  if(rod.drivingLesson(run)){
   const car=this.car(p)
   if(!car)return this.release(p)
   if(!rod.driveLesson(run,m.now,car,p.vehicle===car&&car.driver===p.id))return
   delete p.investorCarId
   m.missionCars.remove(car)
   settle(p)
  }else{
   event=rod.stepFishing(run,m.now,p,dt,m.now-p.lastInput>400?{}:p.input,skip)
   if(event==='spawn')return this.spawn(p)
  }
  rod.place(p,run)
  this.syncCrew(p)
  p.cinematic=rod.fishingFilm(run)
  if(event!=='done')return
  delete p.fishing
  p.cinematic=false
  settle(p)
  if(m.publicCoins){
   p.savingFish=true
   m.publicCoins.mission(p,Math.max(1,m.now-run.started),'fishing')
  }else p.fishingDone=true
 }
 release(p,death=false){
  if(p.lakeTrip){
   if(!death)return this.depart(p,true)
   // El vehículo se devuelve a la N-322, pero el cuerpo y el botín se
   // quedan donde cayó el jugador, también en mitad de la laguna.
   const {x,z,yaw}=p
   this.depart(p,true)
   rod.place(p,{x,z,y:0,yaw})
   return
  }
  const run=p.fishing
  if(!run)return
  if(rod.drivingLesson(run)){
   delete p.investorCarId
   const car=this.car(p)
   if(car){
    if(death)this.match.missionCars.abandon(car)
    else this.match.missionCars.remove(car)
   }
  }
  if(death)p.retryMission={kind:'fishing'}
  else if(run.lake)rod.place(p,rod.START)
  delete p.fishing
  p.cinematic=false
  if(!rod.drivingLesson(run))settle(p)
 }
}
