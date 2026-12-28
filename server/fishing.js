import * as rod from '../shared/fishing.js'
import {fishRecord} from '../shared/captures.js'
import {docks,beach} from '../shared/arquillo.js'
import {resetStance} from '../shared/stance.js'
import {still} from '../shared/motion.js'
import {carBlocks,missionVehicle,recoverySpace,spawnInvestorCar} from '../shared/driving.js'
import {roadX} from '../shared/bonanza.js'
import {inCubillo} from '../shared/cubillo.js'
import {east} from '../shared/n322.js'
import {monteroFishingNotice} from '../shared/montero.js'
import {ground} from '../world.js'

function settle(p){
 resetStance(p)
 p.input=still()
 p.reloadAt=0
 p.tunnel=false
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
 }
 act(p,v){
  const m=this.match
  if(p.team||p.bot||p.vegaBusy||p.hunt||p.savingFish||p.cinematic||p.jump||p.barSeat!=null||p.boardSeat!=null)return
  if(p.fishing){
   if(v.type==='missionCancel'&&p.fishing.kind==='fishing')return this.release(p)
   if(v.type!=='fishingAct')return
   const before=p.fishing.phase
   if(rod.fishAction(p.fishing,m.now,p,v.phase)==='dock'){
    const d=docks[rod.dockAt(p.fishing)]
    delete p.fishing
    rod.place(p,{...beach,x:d.x,yaw:0})
    settle(p)
   }else{
    if(before==='reel'&&p.fishing.phase==='catch')m.capture?.(p,fishRecord(p.fishing,m.now))
    p.cinematic=rod.fishingFilm(p.fishing)
   }
   return
  }
  if(p.lakeTrip){
   if(v.type==='lakeExit'&&rod.canLeave(p))return this.depart(p)
   if(v.type==='lakeBoard'){
    const dock=rod.nearestDock(p)
    if(dock<0)return
    p.fishing=rod.board(m.now,dock)
    settle(p)
    rod.place(p,p.fishing)
   }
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
  let slot=0
  while(used.has(slot))slot++
  p.lakeTrip=rod.arrive(p,car,slot)
  settle(p)
  if(car)m.emit('parked',m.carState(car))
 }
 depart(p,leaving=false){
  const m=this.match,{car}=p.lakeTrip
  const at=roadReturn(m,p.lakeTrip)
  if(!at&&!leaving)return m.notice(p,'Hay atasco en la nacional. Inténtalo en un momento.')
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
