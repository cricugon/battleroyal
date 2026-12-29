import {randomInt,randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {maxRacers,racePrizes} from '../shared/kartGrid.js'
import {gridKart,raceTick,realign} from '../shared/kartStart.js'
import {driveHz,tracks} from '../shared/kartDrive.js'
import {stepField} from '../shared/kartField.js'
import {kartStats} from '../shared/kartParts.js'
import {annotate,raceLabel} from './wallet.js'
import {BarVoice} from './barVoice.js'

// Una sola operación para el saldo y el justificante, incluso al reintentar
// tras un fallo de red. El cliente no elige ni el importe ni la posición.
export function raceRewards(users){
 return async(id,result)=>{
  const query={_id:new ObjectId(id),'kart.results.race':{$ne:result.race}}
  const change={$push:{'kart.results':{$each:[result],$slice:-100}},$inc:{coins:result.coins}}
  annotate(change,raceLabel(result),result.coins,result.at)
  for(let i=0;;i++){
   try{
    await users.updateOne(query,change)
    return
   }catch(e){if(i===2)throw e}
  }
 }
}
const bufferMs=100,graceMs=550
const order=(a,b)=>a.finished||b.finished?(a.position||Infinity)-(b.position||Infinity):
 Number(a.left)-Number(b.left)||b.k.lap-a.k.lap||b.k.progress-a.k.progress
const pilot=s=>({id:s.data.user.id,name:s.data.user.name})
const identify=s=>s.data.ticket=randomUUID()

// Un registro por paso oficial, desde la salida hasta la última meta.
// Conservamos también las vueltas anteriores para comparar a los doblados.
const {gates}=tracks.town
function recordPass({k,splits},from){
 const gate=k.next-1,index=k.lap*gates.length+gate
 if(index<splits.length)return
 if(!gate&&k.lap){
  splits[index]=Math.round(k.startMs)
  return
 }
 const at=gates[gate].s
 if(from<at&&k.progress>=at){
  const fraction=(at-from)/(k.progress-from)
  splits[index]=Math.round((k.ticks-1+fraction)*1000/driveHz)
 }
}

function interval(ahead,driver){
 if(!ahead||driver.left&&!driver.finished)return null
 const i=Math.min(ahead.splits.length,driver.splits.length)-1
 if(i<0)return null
 const ms=driver.splits[i]-ahead.splits[i]
 // Si han intercambiado puestos, esperar al siguiente control común.
 return ms>=0?ms:null
}

class Race{
 constructor(grid,sockets,now){
  this.grid=grid
  this.id=randomUUID()
  this.sockets=new Map()
  this.voice=new BarVoice(this.sockets,process.env,'race')
  this.loadUntil=now+90000
  this.tick=0
  this.lastFrame=0
  this.finished=0
  for(const s of sockets){
   const {id}=pilot(s)
   this.sockets.set(id,s)
   identify(s)
   s.data.race=this
   s.emit('race:prepare')
  }
 }
 emit(name,data){
  for(const s of this.sockets.values())s.emit(name,data)
 }
 leave(s,now=Date.now()){
  const {id}=pilot(s)
  if(this.sockets.get(id)!==s)return
  this.sockets.delete(id)
  const p=s.data.driver
  if(p){
   p.left=true
   if(!this.over&&now<this.start){
    this.participants=this.sockets.size
    this.prizes=racePrizes(this.participants)
    if(this.participants<2)this.abort('Se ha cancelado la salida. Queda un solo piloto.')
   }
  }
  if(!this.sockets.size&&!this.drivers?.some(p=>p.until))this.grid.races.delete(this)
  else if(!this.drivers)this.tryStart(now)
 }
 tryStart(now){
  if(this.drivers||!this.sockets.size)return
  const all=[...this.sockets.values()]
  if(all.length<2){
   this.abort('No quedan dos pilotos para dar la salida.')
   return
  }
  if(!all.every(s=>s.data.trackReady))return
  for(let i=all.length-1;i>0;i--){
   const j=randomInt(i+1)
   ;[all[i],all[j]]=[all[j],all[i]]
  }
  this.start=now+4000
  this.ends=this.start+30*60*1000
  this.participants=all.length
  this.prizes=racePrizes(this.participants)
  this.drivers=all.map((s,slot)=>{
   const {kartParts:equipped,avatar}=s.data.user
   const player={...pilot(s),equipped,avatar}
   return s.data.driver={player,slot,k:gridKart(slot),stats:kartStats(equipped),inputs:new Map(),
    left:false,finished:0,coins:0,best:0,last:0,gap:0,splits:[]}
  })
  const players=this.drivers.map(p=>p.player)
  all.forEach((s,slot)=>s.emit('race:grid',{slot,players,start:this.start,now,ticket:s.data.ticket}))
 }
 abort(reason){
  this.grid.races.delete(this)
  const sockets=[...this.sockets.values()]
  this.sockets.clear()
  for(const s of sockets){s.emit('end',reason);s.disconnect(true)}
 }
 controls(p,packet,now){
  if(!p||p.left||p.finished||this.over||now<this.start||!Array.isArray(packet)||packet.length<2||packet.length>61)return
  const from=packet[0]
  if(!Number.isSafeInteger(from)||from<0)return
  const end=Math.min(from+packet.length-1,raceTick(now+300,this.start))
  // Después de un corte el reloj puede haberse adelantado a los mandos
  // de un móvil con latencia. Volver a abrir el margen de recepción, o
  // todos los paquetes posteriores llegarían tarde también.
  if(p.gap&&end<=this.tick&&end>raceTick(now-graceMs,this.start))p.wait=true
  for(let i=Math.max(from,this.tick);i<end;i++){
   const input=packet[1+i-from]
   if(Number.isInteger(input)&&input>=0&&input<=realign&&!p.inputs.has(i))p.inputs.set(i,input)
  }
 }
 pay(p,now){
  const position=++this.finished,coins=this.prizes[position-1]??0
  p.position=position
  const id=p.player.id
  p.payment=this.grid.award(id,{race:this.id,at:now,position,participants:this.participants,
   ms:p.finished,best:p.best,coins}).then(()=>{
   p.paid=true
   p.coins=coins
   this.sockets.get(id)?.emit('race:prize',{position,coins})
  }).catch(err=>{
   console.error('Error al guardar la carrera',this.id,err.name)
   p.error=true
   this.sockets.get(id)?.emit('race:prize',{position,error:true})
  })
 }
 async finish(){
  this.over=true
  for(const p of this.drivers)if(p.until)this.grid.forfeit(p.player.id)
  await Promise.all(this.drivers.map(p=>p.payment))
  const rows=this.drivers.slice().sort(order).map(p=>({slot:p.slot,ms:p.finished,coins:p.coins,
   best:p.best,lap:p.k.lap,error:p.error}))
  this.emit('race:result',rows)
  this.grid.races.delete(this)
  for(const s of [...this.sockets.values()])s.disconnect(true)
 }
 frame(now){
  const limit=Math.min(36,raceTick(now,this.start)-this.tick)
  const rows=this.drivers.slice().sort(order).map((driver,i,ordered)=>{
   const {slot,k,last,gap,inputs,finished,left}=driver
   const pending=[]
   if(!finished&&!left)for(let i=0;i<limit;i++){
    const cmd=inputs.get(this.tick+i)
    if(cmd!=null)pending[i]=cmd
   }
   return {slot,k:{...k},last,gap,inputs:pending,finished,left,intervalMs:interval(ordered[i-1],driver)}
  })
  return {now,tick:this.tick,rows}
 }
 update(now){
  if(this.over)return
  if(!this.drivers){
   if(now>=this.loadUntil){
    for(const s of [...this.sockets.values()])if(!s.data.trackReady){
     s.emit('end','Ha caducado la espera para cargar el circuito.')
     s.disconnect(true)
    }
   }
   return
  }
  // Desde la parrilla hasta el resultado, incluso para quienes ya han llegado.
  this.voice.sync(now)
  if(now<this.start)return
  // En condiciones normales basta un margen corto. Si falta un paquete,
  // darle tiempo a llegar repetido antes de simular ese paso. Agotado el
  // margen, un piloto sin señal no frena el reloj de todos los demás.
  const goal=Math.min(this.tick+60,raceTick(Math.min(now-bufferMs,this.ends),this.start))
  const expired=raceTick(now-graceMs,this.start)
  let lap=false
  while(this.tick<goal){
   if(this.tick>=expired&&this.drivers.some(p=>
    !p.finished&&!p.left&&!p.until&&(!p.gap||p.wait)&&!p.inputs.has(this.tick)))break
   const {crossed,arrivals}=stepField(this.drivers,p=>{
    const input=p.inputs.get(this.tick)
    p.wait=false
    p.inputs.delete(this.tick)
    return input
   },recordPass)
   lap||=crossed
   for(const p of arrivals.sort((a,b)=>a.k.startMs-b.k.startMs))this.pay(p,now)
   this.tick++
  }
  if(now-this.lastFrame>=95||lap){
   this.lastFrame=now
   const frame=this.frame(now)
   // Las vueltas y al menos una referencia por segundo van en canal fiable.
   const reliable=lap||!this.lastReliable||now-this.lastReliable>=1000
   if(reliable)this.lastReliable=now
   for(const s of this.sockets.values())(reliable?s:s.volatile).emit('race:frame',frame)
  }
  if(this.tick>=raceTick(this.ends,this.start)||this.drivers.every(p=>p.left||p.finished)){
   this.grid.track(this.finish())
  }
 }
}

export class KartGrid{
 constructor(award,onQueue=()=>{}){
  this.award=award
  this.onQueue=onQueue
  this.queue=new Map()
  this.paused=new Map()
  this.races=new Set()
  this.pending=new Set()
 }
 track(task){
  this.pending.add(task)
  task.finally(()=>this.pending.delete(task))
 }
 admission(id,ticket,current){
  if(ticket){
   const saved=this.paused.get(id)
   if(saved?.ticket===ticket&&saved.driver.until>Date.now())return
   if(current?.data.ticket===ticket&&current.data.driver&&!current.data.race.over)return
   return 'Ya no se puede retomar esta carrera.'
  }
  if(!this.queue.has(id)&&this.queue.size>=maxRacers)return 'La parrilla está completa. Espera a la siguiente carrera.'
 }
 publish(){
  this.onQueue(this.queue)
  const players=[...this.queue.values()].map(pilot)
  for(const [myId,s] of this.queue)s.emit('race:queue',{players,myId,admin:players[0].id})
 }
 reserve(s){
  const {id}=pilot(s)
  this.queue.set(id,s)
  this.publish()
 }
 forfeit(id){
  const saved=this.paused.get(id)
  if(!saved)return
  this.paused.delete(id)
  saved.driver.until=0
  saved.driver.left=true
 }
 enter(s,allow){
  const id=pilot(s).id
  const saved=this.paused.get(id)
  if(saved&&saved.ticket===s.handshake?.auth?.raceTicket){
   this.paused.delete(id)
   const {driver,race,ticket}=saved
   driver.until=0
   Object.assign(s.data,{race,driver,ticket,trackReady:true})
   race.sockets.set(id,s)
   s.emit('race:frame',race.frame(Date.now()))
   if(driver.paid||driver.error)s.emit('race:prize',{position:driver.position,coins:driver.coins,error:driver.error})
  }else{
   this.forfeit(id)
   this.reserve(s)
  }
  s.on('race:start',()=>{
   if(!allow(4)||this.queue.values().next().value!==s)return
   if(this.queue.size<2){s.emit('race:notice','Hace falta otro piloto.');return}
   const group=[...this.queue.values()]
   if(group.some(p=>p.data.activityUntil)){s.emit('race:notice','Espera a que entren los pilotos que se han unido.');return}
   this.queue.clear()
   this.publish()
   this.races.add(new Race(this,group,Date.now()))
  })
  s.on('race:ready',()=>{
   if(!allow(2)||!s.data.race||s.data.trackReady)return
   s.data.trackReady=true
   s.data.race.tryStart(Date.now())
  })
  s.on('race:input',packet=>{if(allow(1))s.data.race?.controls(s.data.driver,packet,Date.now())})
  s.on('race:resume',reply=>{
   if(typeof reply==='function'&&s.data.driver&&allow(6))reply(s.data.race.frame(Date.now()))
  })
 }
 leave(s,reason,now=Date.now()){
  const {id}=pilot(s)
  const {race,driver,ticket}=s.data
  race?.voice.leave(s)
  if(driver&&race.sockets.get(id)===s&&!race.over&&now>=race.start&&
   ['transport close','transport error','ping timeout'].includes(reason)){
   race.sockets.delete(id)
   driver.until=now+15000
   this.paused.set(id,{driver,race,ticket})
   return
  }
  if(this.queue.get(id)===s){this.queue.delete(id);this.publish()}
  s.data.race?.leave(s,now)
 }
 tick(now){
  for(const [id,p] of this.paused)if(now>=p.driver.until)this.forfeit(id)
  for(const race of this.races)race.update(now)
 }
 async close(){
  await Promise.all([...this.pending,...[...this.races].flatMap(r=>r.drivers?.map(p=>p.payment)??[])])
 }
}
