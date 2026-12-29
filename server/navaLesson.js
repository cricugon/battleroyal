import {freeze} from './missions.js'
import {atJules,near,workSteps,enterPhase,julesFilms,newTrip,nextStep,parkTractor,stopAtField} from '../shared/jules.js'
import {inNava,navaDemo} from '../shared/nava.js'
import {julesStart} from '../shared/julesYard.js'
import {ground} from '../world.js'
import {still} from '../shared/motion.js'

const driving=p=>!!p.navaCar&&p.vehicle===p.navaCar&&p.navaCar.driver===p.id
function place(p,point){
 Object.assign(p,point,{y:ground(point.x,point.z),deck:null,tunnel:false,jump:0,vy:0,vx:0,vz:0,vault:null,pitch:0,input:still()})
}
export class NavaLesson{
 constructor(match){
  this.match=match
  this.serial=0
 }
 sync(p,user){
  if(p.team||p.bot)return
  if(user.navaUnlocked)p.navaUnlocked=true
  if(user.vegaVisited||user.vegaOwned?.length||user.huntUnlocked||user.woodDone||p.navaUnlocked)p.vegaVisited=true
  if(user.navaOwned)p.navaOwned=user.navaOwned
 }
 start(p,started){
  const m=this.match
  if(p.navaUnlocked||m.publicCoins?.savingNava?.has(p.id))return
  if(!atJules(p)||!p.connected||p.trading||p.vegaBusy||p.cinematic||p.kartTrial||p.hunt||p.swing||m.missionFor(p))return
  if(!p.vegaVisited)return m.notice(p,'Visita primero la Vega por el camino del cementerio.')
  if(m.blessed(p))return m.warnBlessed(p)
  const car=parkTractor('tractor-'+ ++this.serial,m.cars,m.occupants())
  if(!car)return m.notice(p,'No hay sitio para sacar el tractor. Deja libre la explanada.')
  car.owner=p.id
  p.navaCar=car
  m.cars.push(car)
  m.emit('parked',m.carState(car))
  p.navaRun=newTrip(car,m.now,started)
  freeze(p)
 }
 skip(p){
  if(julesFilms[p.navaRun?.phase])p.navaRun.skip=true
 }
 canTravel(p,to){
  return to==='nava'&&p.navaRun?.phase==='travel'&&driving(p)
 }
 recover(p){
  if(driving(p))this.match.missionCars.recover(p,p.navaRun,p.navaCar)
 }
 act(p,phase){
  if(!p.navaRun||phase!==p.navaRun.phase||!workSteps[phase]||p.vehicle||p.jump||p.vault||p.trading||
   !near(p,navaDemo.gate,5))return
  this.change(p,workSteps[phase])
 }
 change(p,phase){
  const m=this.match,run=p.navaRun,car=p.navaCar
  if(phase==='done'){
   const elapsed=Math.max(1,m.now-run.started)
   this.release(p,false,true)
   if(m.publicCoins)m.publicCoins.mission(p,elapsed,'nava')
   else p.navaUnlocked=true
   return
  }
  if(phase==='arrival'){
   car.speed=car.steer=0
   m.park(p,true)
   place(p,navaDemo.gate)
   stopAtField(car,m.cars,m.occupants())
   m.emit('parked',m.carState(car))
  }
  enterPhase(run,phase,m.now)
  if(julesFilms[phase])freeze(p)
  else{
   p.cinematic=false
   if(phase==='travel')p.yaw=Math.atan2(p.x-car.x,p.z-car.z)
   if(workSteps[phase])place(p,navaDemo.gate)
  }
 }
 step(p){
  const run=p.navaRun
  if(run.phase==='travel'&&driving(p)&&inNava(p.x,p.z))return this.change(p,'drive')
  const phase=nextStep(run,this.match.now,driving(p),p.navaCar)
  if(phase)this.change(p,phase)
 }
 release(p,death=false,finished=false){
  if(!p.navaRun)return
  const m=this.match,car=p.navaCar
  if(p.vehicle===car)m.park(p,true)
  if(death){
   p.retryMission={kind:'nava',started:p.navaRun.started}
   m.missionCars.abandon(car)
  }else{
   m.missionCars.remove(car)
   if(!finished&&!p.navaUnlocked&&inNava(p.x,p.z))place(p,julesStart)
  }
  delete p.navaCar
  delete p.navaRun
  p.cinematic=false
 }
 restart(p,started){
  delete p.retryMission
  if(p.navaUnlocked||this.match.publicCoins?.savingNava?.has(p.id))return
  place(p,julesStart)
  this.start(p,started)
 }
}
