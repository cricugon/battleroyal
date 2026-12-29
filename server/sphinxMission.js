import {atPatio,changePhase,START} from '../shared/housing.js'
import {available,arrived,destination,PRICE,HOME} from '../shared/sphinx.js'
import {duration} from '../shared/sphinxDialogue.js'
import {spawnInvestorCar} from '../shared/driving.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'

// Alternativas sobre el eje de Correos si otro vehículo ocupa la fuente.
const parking=[HOME,{x:99.72,z:-845.36,yaw:2.95},{x:101.01,z:-852.57,yaw:2.98},
 {x:92.78,z:-833.53,yaw:.90}]
const busy='El Inversor Misterioso está atendiendo a otro jugador.'

function patio(p){
 Object.assign(p,START,{deck:null,tunnel:false,jump:0,vy:0,vault:null,pitch:0})
}

export class SphinxMission{
 constructor(match){
  this.match=match
  this.serial=0
  this.saving=new Set()
 }
 eligible(p){
  return !p.team&&!p.bot&&!this.saving.has(p.id)&&available(p.housingReservation,p.sphinxPaid,this.match.now)
 }
 start(p){
  const m=this.match
  if(!this.eligible(p)||m.missionFor(p)||!atPatio(p))return
  if(m.blessed(p))return m.warnBlessed(p)
  if(this.owner||m.housing.owner)return m.notice(p,busy)
  this.owner=p
  this.run={kind:'sphinx',started:m.now,flat:p.housingReservation.flat}
  this.phase('intro')
 }
 restart(p){
  delete p.retryMission
  if(!this.eligible(p))return
  if(this.owner||this.match.housing.owner)return this.match.notice(p,busy)
  patio(p)
  this.start(p)
 }
 phase(phase){
  const p=this.owner
  changePhase(this.run,phase,this.match.now)
  resetStance(p)
  Object.assign(p,{input:still(),vx:0,vz:0,reloadAt:0,cinematic:!destination(phase)&&phase!=='choice'})
 }
 spawn(){
  const m=this.match,p=this.owner
  const car=spawnInvestorCar('sphinx-'+ ++this.serial,m.cars,m.occupants(),parking)
  if(!car){
   this.release(p)
   return m.notice(p,'No queda sitio junto a la fuente. Vuelve cuando se despeje la calle.')
  }
  Object.assign(car,{sphinx:true,sphinxLoaded:false,owner:p.id})
  this.car=car
  this.run.carId=p.investorCarId=car.id
  m.cars.push(car)
  m.emit('parked',m.carState(car))
  this.phase('pickup')
  p.yaw=Math.atan2(p.x-car.x,p.z-car.z)
  p.pitch=-.05
 }
 recover(p){
  if(this.owner===p&&destination(this.run.phase))this.match.missionCars.recover(p,this.run,this.car)
 }
 act(p,phase){
  const {car,run,match:m}=this
  if(p!==this.owner||!car||phase!==run.phase||p.vehicle!==car||car.driver!==p.id||
   car.owner!==p.id||!arrived(car,destination(phase)))return
  car.speed=car.steer=0
  if(phase==='pickup'){
   this.phase('load')
  }else if(car.sphinxLoaded){
   m.missionCars.remove(car)
   this.car=null
   delete p.investorCarId
   delete run.carId
   patio(p)
   this.phase('offer')
  }
 }
 choose(p,pay){
  if(p!==this.owner||this.run.phase!=='choice')return
  if(pay&&!(p.wallet>=PRICE)){
   this.run.error='funds'
   return
  }
  this.phase(pay?'accept':'decline')
 }
 skip(p){
  if(p===this.owner&&duration(this.run.phase))this.run.skip=true
 }
 step(){
  const {owner:p,match:m,run}=this
  if(!p)return
  const ms=duration(run.phase)
  if(!ms||!run.skip&&m.now-run.since<ms)return
  switch(run.phase){
   case 'intro':return this.spawn()
   case 'load':
    this.car.sphinxLoaded=true
    m.emit('parked',m.carState(this.car))
    return this.phase('return')
   case 'offer':return this.phase('choice')
   case 'accept':case 'decline':return this.finish(p,run,run.phase==='accept')
  }
 }
 finish(p,run,pay){
  const m=this.match
  this.phase('saving')
  this.saving.add(p.id)
  const confirm=result=>{
   this.saving.delete(p.id)
   if(this.run!==run)return
   if(!result||result.error){
    if(result?.error==='completed'||result?.error==='locked'){
     this.release(p)
     return m.notice(p,result.error==='completed'?'Ya hiciste la aportación.':'La reserva aún no está disponible.')
    }
    this.phase('choice')
    run.error=result?.error||'connection'
    return
   }
   this.release(p)
   m.tell(p.id,'missionResult',result)
  }
  if(m.publicCoins)m.publicCoins.sphinx(p,Math.max(1,m.now-run.started),pay,confirm)
  else confirm()
 }
 release(p,death=false){
  if(p!==this.owner)return
  if(this.car){
   if(death)this.match.missionCars.abandon(this.car)
   else this.match.missionCars.remove(this.car)
  }
  if(death)p.retryMission={kind:'sphinx'}
  delete p.investorCarId
  this.car=this.owner=this.run=null
  p.cinematic=false
 }
 snapshot(p){
  if(p===this.owner)return {mission:{...this.run}}
  if(this.eligible(p))return {sphinxReady:true,...(this.owner||this.match.housing.owner?{housingBusy:true}:{})}
 }
}
