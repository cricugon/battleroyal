import {START,START_RADIUS,atHome,atAntonio,isFilm,duration,response} from '../shared/wine.js'
import {barPoint,insideBar} from '../shared/barNuevo.js'
import {counterAt} from '../shared/shops.js'
import {canMove,floorY} from '../shared/physics.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'
import {RESPAWN} from '../shared/catalog.js'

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
  if(user.barAccess||p.wineDone)p.barAccess=true
  p.wineEligible=!p.wineDone&&!!(p.wineEligible||user.wineEligible)
 }
 start(p){
  const m=this.match
  if(m.duel||p.team||p.bot||!p.wineEligible||p.wineDone||this.saving.has(p.id)||m.missionFor(p)||!atHome(p))return
  if(this.owner)return m.notice(p,busy)
  this.owner=p
  this.run={kind:'wine',started:m.now,super:false,estanco:false,quiz:0}
  // El Echato de la escena no es un combatiente. Retiramos el único bot
  // de la sala, incluido su radar, sin generar una baja ni soltar botín.
  if(m.echato){
   this.bot=m.echato
   m.echato=m.echatoAI=null
  }
  this.phase('intro')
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
  if(p.barTrapped){
   delete p.barTrapped
   // Puede haber un vehículo aparcado en paralelo justo delante del bar.
   exit:for(const z of [1.3,2.7,4.1])for(const x of [0,1,-1,2,-2]){
    const q=barPoint(x,z)
    if(canMove(p,q.x,q.z)&&!this.match.carAt(q.x,q.z)){
     place(p,q)
     break exit
    }
   }
  }
  p.cinematic=false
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
 phase(next){
  const {owner:p,run}=this
  run.phase=next
  run.since=this.match.now
  this.skipped=false
  delete run.index
  p.cinematic=isFilm(next)||next==='choice'||next==='saving'||next==='unlocking'
  if(p.cinematic){
   resetStance(p)
   Object.assign(p,{input:still(),vx:0,vz:0,reloadAt:0})
  }
 }
 skip(p){
  if(p===this.owner&&isFilm(this.run.phase))this.skipped=true
 }
 talk(p){
  if(p!==this.owner)return
  const {match:m,run}=this
  switch(run.phase){
   case 'shops':{
    const shop=counterAt(p)
    if(!shop||run[shop])return
    if(m.counter?.busy(p))return m.notice(p,'Tendero ocupado')
    return this.phase(shop)
   }
   case 'unlockFailed':return this.unlock()
   case 'talk':if(atAntonio(p))this.phase('housing');break
   case 'return':if(atHome(p))this.phase('outro');break
  }
 }
 answer(p,quiz,index){
  const run=this.run
  if(this.owner!==p||run.phase!=='choice'||run.quiz!==quiz||!Number.isInteger(index))return
  const next=response(quiz,index)
  if(!next)return
  if(next==='mini'||next==='fair')run.quiz++
  this.phase(next)
  run.index=index
 }
 step(){
  const {owner:p,run,match:m}=this
  if(!p)return this.resume()
  if(run.phase==='bar'&&insideBar(p)){
   p.barTrapped=true
   if(p.smoke||p.vault)return
   place(p,barPoint(0,-.8))
   return this.phase('panorama')
  }
  if(!isFilm(run.phase)||!this.skipped&&m.now-run.since<duration(run.phase))return
  switch(run.phase){
   case 'intro':return this.phase(p.barAccess?'bar':'shops')
   case 'super':case 'estanco':
    run[run.phase]=true
    return run.super&&run.estanco?this.unlock():this.phase('shops')
   case 'panorama':return this.phase('talk')
   case 'housing':case 'mini':case 'fair':
   case 'housingWrong':case 'miniWrong':case 'fairWrong':return this.phase('choice')
   case 'serve':
    delete p.barTrapped
    return this.phase('return')
   case 'outro':return this.finish()
  }
 }
 unlock(){
  const {owner:p,match:m,run}=this
  this.phase('unlocking')
  const confirm=result=>{
   const current=m.players.get(p.id)
   if(current&&result?.barAccess)current.barAccess=true
   if(run!==this.run)return
   if(!result?.barAccess){
    this.phase('unlockFailed')
    return m.notice(p,'No se pudo confirmar el acceso al Bar Nuevo. Inténtalo otra vez.')
   }
   this.phase('bar')
  }
  if(m.publicCoins)m.publicCoins.unlockBar(p,confirm)
  else confirm()
 }
 finish(){
  const {owner:p,match:m,run}=this
  this.phase('saving')
  this.saving.add(p.id)
  const confirm=result=>{
   this.saving.delete(p.id)
   const current=m.players.get(p.id)
   const done=result?.kind==='wine'&&!result.error
   if(done)this.restUntil=m.now+restMs
   if(current&&(done||result?.error==='completed')){
    this.sync(current,{wineDone:true})
    if(result.wallet!=null)current.wallet=result.wallet
    if(result.level!=null&&current.level!==result.level){
     current.level=result.level
     m.rosterVersion++
    }
   }
   if(run!==this.run)return this.resume()
   if(!done&&result?.error!=='completed'){
    this.phase('return')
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
