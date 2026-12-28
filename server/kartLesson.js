import {driveHz,driveKart,resetKart,tracks} from '../shared/kartDrive.js'
import {kartStats} from '../shared/kartParts.js'
import {atMechanic,counter,films,trialLaps,trialLimit} from '../shared/kartLesson.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'

const stats=kartStats({})
const place=(p,{x,y,z,yaw,pitch=0})=>Object.assign(p,{x,y,z,yaw,pitch,vx:0,vy:0,vz:0,input:still(),jump:0})
// La prueba comparte simulación con el circuito. El cliente solo manda
// pedales y volante. Los pasos de control y las vueltas los cuenta la sala.
export class KartLesson{
 constructor(match){this.match=match}
 start(p){
  const m=this.match
  if(p.team||p.bot||p.kartDone||p.savingKart||!atMechanic(p)||p.jump||p.hunt||p.vegaBusy||p.cinematic||m.missionFor(p))return
  if(m.blessed(p))return m.warnBlessed(p)
  if(this.owner)return m.notice(p,'Hay otro piloto probando el kart')
  this.owner=p
  this.started=m.now
  p.reloadAt=0
  resetStance(p)
  this.phase(p,'intro')
 }
 phase(p,phase){
  const since=this.match.now
  p.kartTrial={phase,since,deadline:this.started+trialLimit}
  p.cinematic=phase!=='drive'
  if(p.cinematic)place(p,counter)
  else{
   this.kart=resetKart(tracks.trial)
   place(p,this.kart)
  }
 }
 act(p,v){
  if(v.type==='missionCancel')return this.release(p)
  if(p.cinematic){
   if(v.type==='missionSkip'&&v.phase===p.kartTrial.phase)this.skip(p)
   return
  }
  if(v.type==='kartReset'){
   if(this.match.now-p.kartTrial.since>=500)this.phase(p,'drive')
   return
  }
  const k=this.kart,run=p.kartTrial
  if(v.type!=='kartInput'||v.since!==run.since)return
  const samples=v.samples
  if(!Array.isArray(samples)||!samples.length||samples.length>30||samples.some(i=>!Number.isInteger(i)||i<0||i>65535))return
  if(k.ticks!==v.start||k.ticks+samples.length>(this.match.now-run.since+600)*driveHz/1000){
   this.match.tell(p.id,'kartSync',{since:run.since,kart:{...k}})
   return
  }
  for(const sample of samples){
   if(driveKart(k,tracks.trial,stats,sample)&&k.lap===trialLaps)return this.phase(p,'outro')
  }
  place(p,k)
 }
 step(p){
  const {phase,since}=p.kartTrial
  if(p.cinematic&&this.match.now-since>=films[phase].duration)this.skip(p)
  else if(!p.cinematic&&this.match.now>=p.kartTrial.deadline){
   this.release(p)
   this.match.notice(p,'Prueba terminada. Vuelve a hablar con el mecánico.')
  }
 }
 skip(p){
  if(p!==this.owner)return
  if(p.kartTrial.phase==='intro')return this.phase(p,'drive')
  if(p.kartTrial.phase!=='outro')return
  const m=this.match,elapsed=m.now-this.started
  this.release(p)
  p.savingKart=true
  m.publicCoins.mission(p,elapsed,'kart',false)
 }
 release(p,killed=false){
  if(p!==this.owner)return
  if(!killed)place(p,counter)
  this.owner=this.kart=null
  delete p.kartTrial
  p.cinematic=false
 }
}
