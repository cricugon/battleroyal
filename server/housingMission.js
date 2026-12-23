import {START,PRICE,beginHousing,advanceHousing,canStartHousing,changePhase,isFilm,skipHousing} from '../shared/housing.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'

const busy='El Inversor Misterioso está atendiendo a otro jugador.'

// El inversor existe solo en la escena de cada cliente. No hay un actor en
// las listas de impactos, ni un piso que otro jugador pueda quitarle.
export class HousingMission{
 constructor(match){
  this.match=match
  this.owner=null
  this.saving=new Set()
 }
 start(p){
  const m=this.match
  if(p.team||p.bot||m.missionFor(p)||this.saving.has(p.id)||!canStartHousing(p))return
  if(this.owner)return m.notice(p,busy)
  this.owner=p
  p.housing=beginHousing(m.now)
  this.freeze(p)
 }
 restart(p){
  delete p.retryMission
  if(p.housingReserved)return
  if(this.owner)return this.match.notice(p,busy)
  Object.assign(p,START,{deck:null,tunnel:false,jump:0,vy:0,vault:null})
  this.start(p)
 }
 freeze(p){
  resetStance(p)
  Object.assign(p,{cinematic:true,input:still(),vx:0,vz:0,reloadAt:0})
 }
 skip(p){skipHousing(p.housing)}
 choose(p,pay){
  const run=p.housing
  if(run?.phase!=='choice')return
  if(pay&&!(p.wallet>=PRICE)){
   run.error='funds'
   return
  }
  changePhase(run,pay?'accept':'decline',this.match.now)
  this.freeze(p)
 }
 release(p,killed=false){
  if(this.owner!==p)return
  this.owner=null
  if(killed)p.retryMission={kind:'housing'}
  delete p.housing
  p.cinematic=false
 }
 step(){
  const p=this.owner
  if(!p)return
  const run=p.housing,previous=run.phase
  const decision=advanceHousing(run,this.match.now,p)
  if(decision)return this.finish(p,run,decision==='pay')
  if(previous===run.phase)return
  if(isFilm(run.phase))return this.freeze(p)
  // Durante la elección no se puede disparar ni conseguir invulnerabilidad.
  p.cinematic=false
  if(run.phase==='climb'){
   p.yaw=-1.52
   p.pitch=-.04
  }
 }
 finish(p,run,pay){
  const m=this.match
  this.saving.add(p.id)
  const confirm=result=>{
   this.saving.delete(p.id)
   const current=m.players.get(p.id)
   if(current){
    if(result?.wallet!=null)current.wallet=result.wallet
    if(result?.level!=null&&current.level!==result.level){
     current.level=result.level
     m.rosterVersion++
    }
    if(result?.paid||result?.error==='reserved')current.housingReserved=true
   }
   if(p.housing!==run)return
   if(!result||result.error){
    if(result?.error==='reserved'){
     this.release(p)
     return m.notice(p,'Ya tienes una vivienda reservada.')
    }
    changePhase(run,'choice',m.now)
    run.error=result?.error||'connection'
    p.cinematic=false
    return
   }
   this.release(p)
   m.tell(p.id,'missionResult',result)
  }
  const elapsed=m.now-run.started
  if(m.publicCoins)m.publicCoins.housing(p,elapsed,run.flat,pay,confirm)
  else confirm(pay?{error:'connection'}:{kind:'housing',paid:false,flat:run.flat,elapsed})
 }
}
