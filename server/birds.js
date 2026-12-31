import {randomUUID} from 'node:crypto'
import {START,LESSON,WAIT_VIEW,TREE_VIEW} from '../shared/birdSite.js'
import {atAxel,begin,lessonAct,isFilm,advance,makeStick,usable,freeCages,sale,distance,describe,
 birdFlight,canFreeBird,FLIGHT,LOOT_MS} from '../shared/birds.js'
import {birdZone,spotFor} from '../shared/birdGround.js'
import {birdGear} from '../shared/tackle.js'
import {birdWait} from '../shared/birdSales.js'
import {birdRecord} from '../shared/captures.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'

const busy='Axel está enseñando a otro jugador.'
function pose(p){
 const run=p.birdRun
 p.cinematic=isFilm(run)
 resetStance(p)
 Object.assign(p,{input:still(),vx:0,vz:0,reloadAt:0})
 if(run.phase==='wait')Object.assign(p,WAIT_VIEW)
 const look=run.phase==='setup'?LESSON:run.phase==='return'?START:null
 if(look){
  p.yaw=Math.atan2(p.x-look.x,p.z-look.z)
  p.pitch=-.1
 }
}

export class Birds{
 constructor(match){
  this.match=match
  this.sticks=new Map()
  this.pending=new Set()
 }

 sync(p,user){
  if(p.team||p.bot)return
  if(p.crayfishDone&&user.birdsDone){
   p.birdsDone=true
   p.birdGear=birdGear(user.birdGear)
   p.birdSellAt=user.birdSellAt
  }
  for(const s of this.sticks.values())if(s.owner===p.id)delete s.expires
 }
 count(id){
  let n=0
  for(const s of this.sticks.values())if(s.owner===id)n++
  return n
 }
 start(p){
  const m=this.match
  if(p.birdsDone||!atAxel(p)||p.birdGear?.birds.length||this.pending.has(p.id)||m.missionFor(p))return
  if(this.owner&&this.owner!==p)return m.notice(p,busy)
  this.owner=p
  p.birdRun=begin(m.now)
  pose(p)
 }
 restart(p){
  delete p.retryMission
  Object.assign(p,START,{deck:null,tunnel:false,jump:0,vy:0,vault:null,pitch:0})
  this.start(p)
 }
 skip(p){
  if(isFilm(p.birdRun))p.birdRun.skip=true
 }
 fly(p,bird,stick){
  const m=this.match
  const flight=birdFlight(bird,stick?'stick':'cage',stick??p,m.now)
  for(const viewer of m.players.values()){
   if(viewer.connected&&!viewer.bot&&distance(viewer,flight)<=55)m.tell(viewer.id,'birdFlight',flight)
  }
  if(p.connected)m.notice(p,bird.name+' en libertad · Jaula libre')
 }
 act(p,v){
  const m=this.match
  if(p.team||p.bot||this.pending.has(p.id))return
  if(p.birdRun){
   if(v.op==='lesson'&&this.owner===p&&lessonAct(p.birdRun,p,m.now,v.phase))pose(p)
   return
  }
  if(m.missionFor(p)||!p.crayfishDone)return
  if(v.op==='start')return this.start(p)
  if(!p.birdsDone||!m.publicCoins)return
  const gear=p.birdGear,placed=this.count(p.id)
  if(v.op==='sell'){
   const bird=gear?.birds[0]
   if(!bird||v.id!==bird.id||!atAxel(p))return
   if(p.birdSellAt>m.now)return m.notice(p,birdWait(p,m.now))
   const life=p.life
   this.trade(p,'sell',bird,()=>{
    m.publicCoins.work?.(p,'sellBird')
    if(p.connected&&!p.dead&&life===p.life&&atAxel(p)&&!m.missionFor(p)&&!p.cinematic){
     p.birdRun=sale(m.now,bird)
     pose(p)
    }else if(p.connected)m.notice(p,'Axel · +'+bird.price+' monedas')
   })
  }else if(v.op==='release'){
   const bird=gear?.birds.find(b=>b.id===v.id)
   if(!bird||p.vehicle)return
   this.trade(p,'release',bird,()=>this.fly(p,bird))
  }else if(v.op==='free'){
   const s=this.sticks.get(v.id)
   if(!s||!canFreeBird(p,{...s,mine:s.owner===p.id},m.now))return
   // El cebo se cobró al colocar el palo. Retirarlo de inmediato evita
   // que un segundo botón llegue a enjaular el mismo pájaro.
   this.sticks.delete(s.id)
   this.fly(p,s.bird,s)
  }else if(v.op==='place'){
   if(!gear?.bait||freeCages(gear,placed)<=0)return
   const spot=spotFor(p,[...this.sticks.values()])
   if(!spot)return m.notice(p,'Busca tierra libre y separa los palos.')
   // Reservar el sitio mientras se confirma el gasto. Una baja durante
   // esa operación también libera el palo, aunque aún no haya picado.
   const s={...makeStick(spot,m.now,randomUUID(),birdZone(p)),owner:p.id,busy:true}
   this.sticks.set(s.id,s)
   this.trade(p,'bait',null,()=>{
    s.busy=false
    if(p.connected&&!p.dead)m.notice(p,'Palo cebado · Mira el minimapa cuando pique.')
   },()=>this.sticks.delete(s.id))
  }else if(v.op==='take'){
   const s=this.sticks.get(v.id)
   if(!s||!usable(p,gear,{...s,mine:s.owner===p.id,loot:s.owner===null},placed,m.now))return
   const loot=s.owner===null
   // La reserva es por palo además de por cuenta. Dos personas pueden
   // pulsar a la vez al encontrar una captura que se ha quedado libre.
   s.busy=true
   this.trade(p,'catch',s.bird,()=>{
    this.sticks.delete(s.id)
    m.capture?.(p,birdRecord(s.bird,loot,m.now))
    if(!loot)m.publicCoins.work?.(p,'bird')
    if(p.connected)m.notice(p,describe(s.bird)+' · '+s.bird.price+' monedas · Enjaulado')
   },()=>{s.busy=false})
  }
 }
 trade(p,kind,bird,success,rollback){
  this.pending.add(p.id)
  this.match.publicCoins.birdAction(p,kind,bird,result=>{
   this.pending.delete(p.id)
   if(!result||result.error){
    rollback?.()
    if(p.connected)this.match.notice(p,result?.error||'No se pudo guardar la operación.')
    return
   }
   success()
  })
 }
 leave(p,death=false){
  if(!death&&this.owner===p)this.owner=null
  for(const s of this.sticks.values())if(s.owner===p.id){
   if(death)s.owner=null
   s.expires=Math.max(this.match.now,s.readyAt)+LOOT_MS
  }
 }
 release(p,death=false){
  if(!p.birdRun)return
  if(this.owner===p){
   // Conservar el turno durante la reaparición. Una desconexión sí lo libera.
   if(death)p.retryMission={kind:'birds'}
   else this.owner=null
  }
  delete p.birdRun
  p.cinematic=false
 }
 finish(p){
  const m=this.match,run=p.birdRun
  this.release(p)
  Object.assign(p,TREE_VIEW)
  if(run.kind==='birdSale')return m.notice(p,run.bird.name+' · +'+run.bird.price+' monedas · '+(birdWait(p,m.now)||'Jaula libre'))
  const elapsed=Math.max(1,m.now-run.started)
  this.pending.add(p.id)
  const confirm=result=>{
   this.pending.delete(p.id)
   if(result&&!result.error)m.capture?.(p,birdRecord(run.bird,false,m.now,true))
   if(p.connected)m.tell(p.id,'missionResult',{elapsed,...(result??{error:true}),kind:'birds'})
  }
  if(m.publicCoins)m.publicCoins.mission(p,elapsed,'birds',false,confirm)
  else confirm()
 }
 step(){
  const m=this.match
  for(const p of m.players.values())if(p.birdRun){
   const event=advance(p.birdRun,m.now)
   if(event==='finish')this.finish(p)
   else if(event)pose(p)
  }
  for(const s of this.sticks.values()){
   if(s.busy)continue
   if(s.expires&&m.now>=s.expires){this.sticks.delete(s.id);continue}
   if(!s.notified&&m.now>=s.readyAt){
    const owner=m.players.get(s.owner)
    if(owner?.connected){
     s.notified=true
     m.notice(owner,'Ha picado un pájaro · Vuelve al palo marcado.')
    }
   }
  }
 }
 snapshot(p){
  if(p.team||p.bot)return
  const state={}
  if(p.birdRun)state.mission={...p.birdRun}
  else if(p.crayfishDone&&!p.birdsDone&&this.owner)state.birdsBusy=true
  if(this.pending.has(p.id))state.birdsPending=true
  if(p.birdsDone){
   state.birdsDone=true
   state.birdGear=p.birdGear
   if(p.saleOffers)state.saleOffers=p.saleOffers
   if(p.birdSellAt>this.match.now)state.birdSellAt=p.birdSellAt
  }
  for(const s of this.sticks.values()){
   const mine=s.owner===p.id
   if(!mine&&distance(s,p)>55)continue
   const {id,x,y,z,yaw,since,readyAt,bird}=s
   const entry={id,x,y,z,yaw,since,readyAt,mine,loot:s.owner===null,busy:s.busy}
   if(entry.loot)entry.expires=s.expires
   if(this.match.now>=readyAt-FLIGHT)entry.bird=bird
   ;(state.birdSticks??=[]).push(entry)
  }
  return state
 }
}
