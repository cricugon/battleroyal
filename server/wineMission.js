import {START,START_RADIUS,atHome,isFilm} from '../shared/wine.js'
import {WineRun,leaveWine} from '../shared/wineRun.js'
import {barPoint} from '../shared/barNuevo.js'
import {canMove,floorY} from '../shared/physics.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'
import {RECONNECT_MS,RESPAWN} from '../shared/catalog.js'

const restMs=5*60*1000
const busy='Echato ya ha mandado a alguien a por vino.'

function place(p,point){
 resetStance(p)
 Object.assign(p,point,{y:floorY(point),pitch:0,jump:0,vy:0,vx:0,vz:0,input:still(),vault:null,deck:null,tunnel:false})
}

export class WineMission{
 constructor(match){
  this.match=match
  this.owner=this.run=null
  this.saving=new Set()
  this.restUntil=0
 }
 sync(p,user){
  if(this.match.duel||p.team)return
  // Una confirmación en curso puede haberse adelantado a la reconexión.
  if(user.wineDone)p.wineDone=true
  if(p.wineDone)p.barAccess=true
  p.wineEligible=!p.wineDone&&!!(p.wineEligible||user.wineEligible)
 }
 start(p){
  const m=this.match
  if(m.duel||p.team||p.bot||!p.wineEligible||p.wineDone||this.saving.has(p.id)||m.missionFor(p)||!atHome(p))return
  if(this.owner)return m.notice(p,busy)
  this.begin(p,new WineRun(m.now))
 }
 begin(p,run){
  const m=this.match
  this.owner=p
  this.run=run
  // El Echato de la escena no es un combatiente. Retiramos el único bot
  // de la sala, incluido su radar, sin generar una baja ni soltar botín.
  if(m.echato){
   this.bot=m.echato
   m.echato=m.echatoAI=null
  }
  this.syncPhase()
 }
 reconnect(p){
  if(p!==this.owner)return
  const gap=this.match.now-p.leftAt
  if(gap>=RECONNECT_MS||p.wineDone)return this.release(p)
  // El reloj del encargo sigue corriendo, pero el diálogo espera al jugador.
  this.run.since+=gap
  this.checkpoint()
 }
 checkpoint(){
  const {owner:p,match:m,run}=this
  if(!this.recovery||!run||run.phase==='saving')return
  const {x,z,yaw}=p
  const spot=p.deck==null&&!p.tunnel&&!p.vehicle&&!p.vault?{x,z,yaw}:null
  this.recovery.save(p.id,{run:{...run},spot,at:m.now})
  this.nextSave=m.now+10000
 }
 restore(p,data){
  const {match:m}=this
  if(!this.recovery?.valid(data,m.now)||this.owner||!p.wineEligible||m.duel||p.team)return
  const {run:saved,spot,at}=data
  if(!isFilm(saved.phase)&&!['shops','bar','talk','choice','return'].includes(saved.phase))return
  const run=Object.assign(new WineRun(saved.started),saved)
  run.since+=m.now-at
  // Solo el estado guardado por el servidor acredita las dos negativas.
  p.barAccess=run.super&&run.estanco
  if(p.barAccess&&!['bar','return','outro'].includes(run.phase)){
   p.barTrapped=true
   place(p,barPoint(0,run.phase==='panorama'||run.phase==='talk'?-.8:-3.55))
  }else if(spot&&canMove({...p,...spot},spot.x,spot.z)&&!m.carAt(spot.x,spot.z)){
   place(p,spot)
  }else if(run.phase==='intro'||run.phase==='outro')place(p,START)
  this.begin(p,run)
 }
 resumeDue(now){
  return !!this.bot&&!this.owner&&!this.saving.size&&now>=this.restUntil
 }
 resume(){
  if(!this.resumeDue(this.match.now))return
  this.match.echato=this.bot
  this.bot=null
  this.match.spawnEchato()
 }
 release(p,killed=false){
  if(p!==this.owner)return
  if(killed){
   p.retryMission={kind:'wine'}
   this.restUntil=Math.max(this.restUntil,this.match.now+RESPAWN)
  }
  const exit=leaveWine(p,(x,z)=>canMove(p,x,z)&&!this.match.carAt(x,z))
  if(exit)place(p,exit)
  p.cinematic=false
  this.recovery?.clear(p.id)
  this.owner=this.run=null
  this.resume()
 }
 restart(p){
  delete p.retryMission
  if(this.owner)return this.match.notice(p,busy)
  for(let i=0;i<=8;i++){
   const r=i?START_RADIUS-.1:0
   const x=START.x+r*Math.cos(i*.79),z=START.z+r*Math.sin(i*.79)
   if(!canMove(p,x,z)||this.match.carAt(x,z))continue
   place(p,{x,z,yaw:START.yaw})
   this.start(p)
   return
  }
  this.match.notice(p,'Vuelve a Cubillico cuando esté libre la puerta.')
 }
 syncPhase(){
  const p=this.owner
  this.checkpoint()
  p.cinematic=this.run.cinematic
  if(p.cinematic){
   resetStance(p)
   Object.assign(p,{input:still(),vx:0,vz:0,reloadAt:0})
  }
 }
 skip(p){
  if(p===this.owner)this.run.skip()
 }
 talk(p){
  if(p!==this.owner)return
  if(this.run.phase==='shops'&&this.match.counter?.busy(p))return this.match.notice(p,'Tendero ocupado')
  if(this.run.talk(p,this.match.now))this.syncPhase()
 }
 answer(p,quiz,index){
  if(p===this.owner&&this.run.answer(quiz,index,this.match.now))this.syncPhase()
 }
 step(){
  const p=this.owner
  if(!p)return this.resume()
  if(!p.connected)return
  if(this.match.now>=this.nextSave)this.checkpoint()
  const phase=this.run.step(p,this.match.now)
  if(!phase)return
  if(phase==='panorama')place(p,barPoint(0,-.8))
  this.syncPhase()
  if(phase==='saving')this.finish()
 }
 finish(){
  const {owner:p,match:m,run}=this
  this.saving.add(p.id)
  const confirm=result=>{
   this.saving.delete(p.id)
   const current=m.players.get(p.id)
   const done=result?.kind==='wine'&&!result.error
   if(done)this.restUntil=m.now+restMs
   if(current&&(done||result?.error==='completed')){
    this.sync(current,{wineDone:true})
    // Esta entrega ya ha comprobado en el servidor las cuatro previas.
    current.corderoEligible=true
    if(result.wallet!=null)current.wallet=result.wallet
    if(result.level!=null&&current.level!==result.level){
     current.level=result.level
     m.rosterVersion++
    }
   }
   if(run!==this.run)return this.resume()
   if(!done&&result?.error!=='completed'){
    run.to('return',m.now)
    this.syncPhase()
    return m.notice(p,'No se pudo confirmar la entrega. Vuelve a hablar con Echato.')
   }
   this.release(p)
   if(done)m.tell(p.id,'missionResult',result)
   else m.notice(p,'Ya entregaste la arroba a Echato.')
  }
  if(m.publicCoins)m.publicCoins.wine(p,m.now-run.started,confirm)
  else confirm()
 }
}
