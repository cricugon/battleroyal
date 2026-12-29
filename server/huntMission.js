import {canStartHunt,HUNT_STOP,HUNT_DEER,huntFilms} from '../shared/huntTutorial.js'
import {HUNT_BOAR,poachingFilms} from '../shared/poaching.js'
import {AMBUSH_WAIT,BAIT,TOWER,ambushFilms} from '../shared/ambush.js'
import {onHuntTower} from '../shared/huntTowers.js'
import {huntHouse,monteroPark,monteroId,createMontero} from '../shared/montero.js'
import {distance} from '../shared/catalog.js'
import {recoverySpace,recoverMissionVehicle} from '../shared/driving.js'
import {recoverySeconds} from '../shared/missionRecovery.js'
import {carcassMs,carrionMs} from '../shared/wildlife.js'
import {inVega,vegaHeight,trailHeads,trailZ} from '../shared/vega.js'
import {inCubillo} from '../shared/cubillo.js'
import {outsideTown} from '../shared/perimeter.js'
import {roadX} from '../shared/bonanza.js'
import {ground} from '../world.js'
import {canMove} from '../shared/physics.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'

const busy='El Cazador ya está enseñando a otro vecino.'
const shotSpot={x:HUNT_STOP.x+3,y:0,z:trailZ(trailHeads[0],HUNT_STOP.x+3)}
const duration=run=>(run.kind==='ambush'?ambushFilms:run.kind==='poaching'?poachingFilms:huntFilms)[run.phase]
const quarry=run=>run.kind==='poaching'?HUNT_BOAR:HUNT_DEER
const crouched=p=>p.stance==='crouch'&&!p.jump&&!p.vault&&!p.vehicle
const inTower=p=>distance(p,TOWER)<2.4&&p.deck!=null&&onHuntTower(p,true)&&!p.jump&&!p.vault

function location({x,z}){
 if(inVega(x,z))return 'La Vega'
 if(inCubillo(x,z))return 'El Cubillo'
 if(z< -2250)return 'Venta Bonanza'
 if(!outsideTown(x,z))return 'Robledo'
 return Math.abs(x-roadX(z))<15?'N-322':'Camino del cementerio'
}

function monteroStatus(car){
 if(car.huntOwner!=null)return 'reservado'
 if(car.driver!=null||car.copilot!=null||car.lakeOwner||car.riverOwner!=null)return 'en uso'
 if(car.expiresAt!=null)return 'prestado'
 if(car.cargo)return 'con carga'
 if(distance(car,monteroPark)>5)return 'aparcado'
}

// Dos coches pueden coincidir frente al cuartel. Dejar libre la plaza
// habitual para la vuelta del primero y comprobar también la salida.
function loanMontero(m,id){
 const car=createMontero(id),actors=m.occupants()
 const {x,z,yaw}=monteroPark,c=Math.cos(yaw),s=Math.sin(yaw)
 for(const [ahead,side] of [[0,-3.3],[0,-7.2],[0,0],[8,0],[8,-3.3],[8,-7.2],[15,0],[15,-7.2]]){
  car.x=x+ahead*s+side*c
  car.z=z+ahead*c-side*s
  car.y=ground(car.x,car.z)
  if(!recoverySpace(car,m.cars,actors))continue
  m.cars.push(car)
  return car
 }
}

// La Vega no pertenece al polígono del casco. Probar allí la huella real
// del coche en ambos márgenes sin atravesar la valla ni saltar de tramo.
function recoverOnTrack(car,phase,cars,actors){
 const yaw=phase==='return'?0:Math.PI
 for(const dz of [0,-2,2,-4,4,-6,6])for(const side of [0,-1.7,1.7]){
  const at={x:HUNT_STOP.x+side,y:0,z:car.z+dz,yaw,speed:0,steer:0}
  const d=distance(car,at)
  if(d<1||d>7||phase==='leave'&&distance(at,HUNT_STOP)>7)continue
  if(!recoverySpace({...car,...at},cars,actors))continue
  Object.assign(car,at)
  return true
 }
 return false
}

export class HuntMission{
 constructor(match){
  this.match=match
  this.serial=0
  this.owner=this.run=this.car=this.deer=this.loaned=null
 }
 snapshot(p){
  if(p===this.owner){
   const mission={...this.run}
   if(mission.phase==='place')mission.canPlace=this.canPlace(p)
   return {mission}
  }
  if(!p.huntEligible&&!p.huntUnlocked)return
  const state=this.owner||this.match.publicCoins?.savingAmbush?.has(p.id)?{huntBusy:true}:null
  if(p.dead||p.vehicle||p.hunt||distance(p,monteroPark)>6)return state
  const car=this.match.montero,status=monteroStatus(car)
  if(!status)return state
  return {...state,monteroNotice:'Montero '+status+' · '+location(car)}
 }
 start(p,started,kind='hunt'){
  const m=this.match
  if(m.publicCoins?.savingHunts?.has(p.id)||m.publicCoins?.savingAmbush?.has(p.id))return
  if(m.duel||p.bot||!p.connected||p.trading||p.smoke||p.cinematic||p.vegaBusy||m.missionFor(p)||!canStartHunt(p,kind))return
  if(m.blessed(p))return m.warnBlessed(p)
  if(this.owner)return m.notice(p,busy)
  const car=monteroStatus(m.montero)?loanMontero(m,monteroId+'-'+ ++this.serial):m.montero
  if(!car)return m.notice(p,'Hay que despejar el aparcamiento del Montero.')
  delete car.radioStartedAt
  delete car.returnAt
  delete car.farmer
  car.huntOwner=p.id
  car.passenger=false
  this.owner=p
  this.car=car
  this.run={kind,carId:car.id,started:started??m.now}
  p.huntPermit=true
  this.phase('intro')
  this.publish()
 }
 publish(){
  this.match.emit('parked',this.match.carState(this.car))
 }
 phase(phase){
  const {run,owner:p,match:m}=this
  if(phase!=='shoot')this.restoreWeapon()
  run.phase=phase
  run.since=m.now
  p.cinematic=duration(run)!=null
  if(p.cinematic){
   resetStance(p)
   Object.assign(p,{input:still(),vx:0,vz:0,reloadAt:0})
   this.car.speed=this.car.steer=0
  }
 }
 skip(p){
  if(this.owner===p&&duration(this.run))this.run.since=this.match.now-duration(this.run)
 }
 driving(p){
  return this.owner===p&&p.vehicle===this.car&&this.car.driver===p.id
 }
 canTravel(p,to){
  if(!this.driving(p))return false
  if(to==='vega')return this.run.phase==='travel'
  return to==='town'&&this.run.phase==='return'&&this.readyToReturn()
 }
 readyToReturn(){
  return this.run.kind==='hunt'?this.car.cargo?.id===this.run.deerId:!!this.run.observed
 }
 canPlace(p){
  return this.owner===p&&this.run.kind==='ambush'&&this.run.phase==='place'&&
   !p.vehicle&&!p.dead&&!p.jump&&!p.vault&&!p.crossing&&p.deck==null&&!p.hunt&&
   distance(p,BAIT)<=1.8&&Math.abs(p.y-vegaHeight(p.x,p.z))<.25
 }
 placeSample(p,id){
  // El préstamo nunca entra en la mochila persistente. El ciervo de
  // la escena tampoco ocupa un turno ni deja una pieza en el mundo.
  if(id!=='deerBait'||!this.canPlace(p))return
  this.phase('bait')
 }
 recover(p){
  if(!this.driving(p)||p.cinematic)return
  const {match:m,car,run}=this
  if(Math.abs(car.speed)>1)return m.notice(p,'Frena para desatascar')
  if(recoverySeconds(car,m.now))return m.notice(p,'Espera para volver a desatascar')
  if(m.now<this.tryAgain)return
  this.tryAgain=m.now+750
  const actors=m.occupants()
  const moved=inVega(car.x,car.z)?recoverOnTrack(car,run.phase,m.cars,actors):recoverMissionVehicle(car,m.cars,actors)
  if(!moved)return m.notice(p,'No hay espacio libre cerca')
  car.recoveredAt=m.now
  p.input=still()
  m.seat(p,car)
  m.notice(p,'Montero recolocado')
 }
 canHandle(p,action,id){
  const {run,car}=this
  if(!run)return true
  if(p!==this.owner)return id!==car.id&&id!==run.deerId
  if(run.kind!=='hunt')return false
  if(action==='take')return run.phase==='take'&&id===run.deerId&&this.deer?.dead
  return action==='load'&&run.phase==='load'&&id===car.id&&p.hunt?.animal.id===run.deerId&&!car.cargo
 }
 canHit(p,a){
  if(this.owner===p&&this.run.kind!=='hunt'&&a!==this.deer)return false
  if(this.owner===p&&this.loaned&&a!==this.deer)return false
  if(!a.locked)return true
  return p===this.owner&&a===this.deer&&this.run.phase==='shoot'&&this.inPosition(p)
 }
 inPosition(p){
  return crouched(p)&&distance(p,this.run.shot)<=5
 }
 arm(p){
  // El préstamo incluye los cartuchos, aunque se llegue con armas propias.
  if(!this.loaned){
   this.loaned={original:p.weapons[0],slot:p.slot,holstered:p.holstered}
   p.weapons[0]={id:'shotgun',mag:3}
   this.match.notice(p,'El Cazador te presta su escopeta para este tiro.')
  }
  p.slot=0
  p.holstered=false
  p.reloadAt=0
 }
 restoreWeapon(){
  if(!this.loaned)return
  const {owner:p,loaned}=this
  p.weapons[0]=loaned.original
  p.slot=loaned.slot
  p.holstered=loaned.holstered
  p.reloadAt=0
  this.loaned=null
 }
 // No se repite el viaje ni la presentación del cazador si se escapa.
 // Con una herida leve aún queda tiempo de rematar antes de repetir.
 fired(p,hits){
  if(this.owner!==p)return
  if(this.run.phase==='crouch'&&distance(p,this.deer)<24)return this.flee()
  if(this.run.phase!=='shoot'||!this.inPosition(p))return
  if(hits.has(this.deer)&&this.deer.dead){
   delete this.run.retryAt
   if(this.run.kind==='poaching'){
    const {x,y,z,yaw,deadAt}=this.deer
    this.run.bait={x,y,z,yaw}
    this.run.watchAt=deadAt+carrionMs
    p.input.aim=p.input.firing=false
    this.phase('wait')
    return
   }
   this.phase('take')
   return
  }
  this.flee()
 }
 flee(){
  if(this.run.retryAt)return
  this.deer.state='run'
  this.run.retryAt=this.match.now+2200
  this.match.notice(this.owner,'¡Se escapa! Si se pierde, repetirás desde el puesto de tiro.')
 }
 shootingPoint(){
  const {carAt}=this.match
  for(const dz of [0,-1,-2,1,-3,2,3]){
   const at={...shotSpot,z:shotSpot.z+dz}
   if(!carAt(at.x,at.z)&&canMove(at,at.x,at.z))return at
  }
  return {...shotSpot}
 }
 retry(){
  const {run,owner:p,deer}=this
  run.retries=(run.retries??0)+1
  delete run.retryAt
  delete deer.deadAt
  Object.assign(deer,quarry(run),{dead:false,damage:0,hp:100,state:'idle',speed:0,head:0})
  if(p.vehicle||p.vault)return this.phase('crouch')
  run.shot=this.shootingPoint()
  const yaw=Math.atan2(run.shot.x-deer.x,run.shot.z-deer.z)
  const pitch=Math.atan2(deer.y+(deer.species==='boar'?.56:.92)*deer.size-.96,distance(run.shot,deer))
  Object.assign(p,run.shot,{yaw,pitch,stance:'crouch',posture:1,vx:0,vy:0,vz:0,jump:0,input:still(),reloadAt:0})
  if(this.loaned)p.weapons[0].mag=3
  this.arm(p)
  this.phase('shoot')
 }
 chase(now,dt){
  const {deer,run}=this
  if(now>=run.retryAt)return this.retry()
  const speed=deer.hp<100?3:5
  const x=deer.x+speed*dt,z=trailZ(trailHeads[0],x)
  Object.assign(deer,{x,z,y:vegaHeight(x,z),speed,yaw:Math.atan2(x-deer.x,z-deer.z)})
 }
 step(now,dt){
  const {owner:p,run,match:m,car}=this
  if(!p)return
  const driving=this.driving(p)
  if(duration(run)&&now-run.since<duration(run))return
  switch(run.phase){
   case 'intro':
    car.passenger=true
    this.publish()
    p.yaw=Math.atan2(p.x-car.x,p.z-car.z)
    p.pitch=-.05
    return this.phase('mount')
   case 'mount':
    if(driving)this.phase('travel')
    return
   case 'travel':
    if(!inVega(car.x,car.z)||!inVega(p.x,p.z))return
    if(run.kind==='ambush')return this.phase('arrival')
    this.deer=m.hunting.wild.reserveDeer(quarry(run),[...m.players.values()])
    if(!this.deer)return
    run.deerId=this.deer.id
    return this.phase('arrival')
   case 'arrival':return this.phase('drive')
   case 'drive':
    if(driving&&distance(car,HUNT_STOP)<5)this.phase('leave')
    return
   case 'leave':
    if(distance(car,HUNT_STOP)>7)return this.phase('drive')
    if(!p.vehicle){
     if(run.kind==='ambush'){
      car.passenger=false
      this.publish()
      return this.phase('place')
     }
     run.shot=this.shootingPoint()
     this.phase('crouch')
    }
    return
   case 'bait':
    p.yaw=Math.atan2(p.x-TOWER.x,p.z-TOWER.entryZ)
    p.pitch=.18
    run.waitLeft=AMBUSH_WAIT
    return this.phase('climb')
   case 'climb':
    if(inTower(p)){
     run.watchAt=now+run.waitLeft
     return this.phase('wait')
    }
    return
   case 'crouch':
   case 'shoot':
    if(run.retryAt)return this.chase(now,dt)
    if(distance(car,HUNT_STOP)>7)return this.phase('drive')
    if(distance(p,this.deer)<9)return this.flee()
    if(this.inPosition(p)){
     if(run.phase!=='shoot')this.phase('shoot')
     this.arm(p)
    }else if(run.phase==='shoot')this.phase('crouch')
    return
   case 'wait':
    if(run.kind==='ambush'){
     // La cuenta solo corre en el piso de T1. Se puede bajar y volver
     // sin repetir el cebado ni perder la llegada del ciervo.
     if(!inTower(p)){
      run.waitLeft=Math.max(0,run.watchAt-now)
      delete run.watchAt
      return this.phase('climb')
     }
     if(now>=run.watchAt)return this.phase('watch')
     return
    }
    // Tiempo real desde la baja. El escondite sigue siendo jugable y
    // el grupo de observación no se puede espantar desde otra partida.
    if(now<run.watchAt||!this.inPosition(p)||p.vault)return
    m.hunting.wild.releaseDeer(this.deer)
    return this.phase('watch')
   case 'watch':
    run.observed=true
    if(run.kind==='ambush'){
     car.passenger=true
     this.publish()
    }
    return this.phase('return')
   case 'take':
    if(p.hunt?.animal.id===run.deerId){
     m.hunting.wild.releaseDeer(this.deer)
     return this.phase('load')
    }
    if(now-this.deer.deadAt>=carcassMs)this.retry()
    return
   case 'load':
    if(car.cargo?.id===run.deerId)this.phase('return')
    return
   case 'return':
    if(driving&&!inVega(car.x,car.z))this.phase('home')
    return
   case 'home':
    if(driving&&this.readyToReturn()&&distance(car,monteroPark)<6){
     run.deliveredAt=now
     this.phase('outro')
    }
    return
   case 'outro':
    this.release(p)
    if(m.publicCoins)m.publicCoins.mission(p,run.deliveredAt-run.started,run.kind)
    else if(run.kind==='ambush')p.ambushUnlocked=true
    else if(run.kind==='poaching')p.poachingUnlocked=true
    else p.huntUnlocked=true
  }
 }
 release(p,death=false){
  if(this.owner!==p)return
  const {match:m,car,run}=this
  this.restoreWeapon()
  if(run.deerId!=null){
   m.hunting.wild.releaseDeer(this.deer)
   m.hunting.drops.delete(run.deerId)
   if(p.hunt?.animal.id===run.deerId)delete p.hunt
   if(car.cargo?.id===run.deerId)delete car.cargo
  }
  if(p.vehicle===car)m.park(p,true)
  delete p.huntPermit
  delete car.huntOwner
  delete car.passenger
  delete car.radioStartedAt
  p.cinematic=false
  if(death){
   p.retryMission={kind:'huntMission',started:run.started,lesson:run.kind}
   m.missionCars.abandon(car)
  }else if(car!==m.montero)m.missionCars.remove(car)
  else{
   car.returnAt=m.now
   this.publish()
  }
  this.owner=this.run=this.deer=this.car=null
 }
 restart(p,started){
  const lesson=p.retryMission?.lesson
  delete p.retryMission
  if(this.owner)return this.match.notice(p,busy)
  if(this.match.carAt(huntHouse.x,huntHouse.z))return this.match.notice(p,'La puerta está ocupada. Vuelve cuando esté libre.')
  Object.assign(p,huntHouse,{jump:0,vy:0,vault:null,deck:null,tunnel:false})
  this.start(p,started,lesson)
 }
}
