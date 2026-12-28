import {randomInt,randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {maxRacers,raceLaps,racePrizes} from '../shared/kartGrid.js'
import {gridKart,raceTick,raceStep,realign} from '../shared/kartStart.js'
import {kartStats} from '../shared/kartParts.js'

// Una sola operación para el saldo y el justificante, incluso al reintentar
// tras un fallo de red. El cliente no elige ni el importe ni la posición.
export function raceRewards(users){
 return async(id,result)=>{
  const query={_id:new ObjectId(id),'kart.results.race':{$ne:result.race}}
  const change={$push:{'kart.results':{$each:[result],$slice:-100}},$inc:{coins:result.coins}}
  for(let i=0;;i++){
   try{
    await users.updateOne(query,change)
    return
   }catch(e){if(i===2)throw e}
  }
 }
}
const bufferMs=350
const order=(a,b)=>a.finished||b.finished?(a.position||Infinity)-(b.position||Infinity):
 Number(a.left)-Number(b.left)||b.k.lap-a.k.lap||b.k.progress-a.k.progress
const pilot=s=>({id:s.data.user.id,name:s.data.user.name})
const identify=s=>s.data.ticket=randomUUID()

// Para dibujar rivales sí se aprovechan los mandos ya en tránsito. La
// clasificación usa exclusivamente el estado confirmado del mismo instante.
function preview(p,tick){
 if(p.finished||p.left)return p.k
 const k={...p.k}
 let last=0
 while(k.ticks<tick&&k.ticks<p.k.ticks+25){
  const command=p.inputs.get(k.ticks)
  raceStep(k,p.stats,command??last)
  if(command!=null)last=command===realign?0:command
 }
 return k
}

class Race{
 constructor(grid,sockets,now){
  this.grid=grid
  this.id=randomUUID()
  this.sockets=new Map()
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
 leave(s){
  const {id}=pilot(s)
  if(!this.sockets.delete(id))return
  const p=s.data.driver
  if(p){
   p.left=true
   if(!this.over&&Date.now()<this.start){
    this.participants=this.sockets.size
    this.prizes=racePrizes(this.participants)
    if(this.participants<2)this.abort('Se ha cancelado la salida. Queda un solo piloto.')
   }
  }
  if(!this.sockets.size)this.grid.races.delete(this)
  else if(!this.drivers)this.tryStart(Date.now())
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
    left:false,finished:0,coins:0,best:0}
  })
  const players=this.drivers.map(p=>p.player)
  all.forEach((s,slot)=>s.emit('race:grid',{slot,players,start:this.start,now}))
 }
 abort(reason){
  this.grid.races.delete(this)
  const sockets=[...this.sockets.values()]
  this.sockets.clear()
  for(const s of sockets){s.emit('end',reason);s.disconnect(true)}
 }
 controls(p,packet,now){
  if(!p||p.finished||this.over||now<this.start||!Array.isArray(packet)||packet.length<2||packet.length>31)return
  const from=packet[0],end=from+packet.length-1
  if(!Number.isSafeInteger(from)||from<0||end>raceTick(now+120,this.start)||end<=this.tick)return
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
  await Promise.all(this.drivers.map(p=>p.payment))
  const rows=this.drivers.slice().sort(order).map(p=>({slot:p.slot,ms:p.finished,coins:p.coins,
   best:p.best,lap:p.k.lap,error:p.error}))
  this.emit('race:result',rows)
  this.grid.races.delete(this)
  for(const s of [...this.sockets.values()])s.disconnect(true)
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
  if(now<this.start)return
  // Avance simultáneo con un pequeño margen para recibir los mandos de
  // móviles. Posiciones, pasos por meta y orden de llegada salen de aquí.
  const goal=Math.min(this.tick+60,raceTick(Math.min(now-bufferMs,this.ends),this.start))
  while(this.tick<goal){
   const line=[]
   for(const p of this.drivers){
    if(p.finished||p.left)continue
    const input=p.inputs.get(this.tick)
    if(input==null)p.needsSync=true
    p.inputs.delete(this.tick)
    const lap=raceStep(p.k,p.stats,input??0)
    if(lap){
     p.best=Math.min(p.best||Infinity,lap)
     if(p.k.lap===raceLaps){
      p.finished=Math.round(p.k.startMs)
      line.push(p)
     }
    }
   }
   for(const p of line.sort((a,b)=>a.k.startMs-b.k.startMs))this.pay(p,now)
   this.tick++
  }
  // Corregir también el último paquete perdido tras una ráfaga tardía.
  for(const p of this.drivers)if(p.needsSync&&now>=(p.correctAfter||0)&&!p.left&&!p.finished){
   p.needsSync=false
   p.correctAfter=now+400
   this.sockets.get(p.player.id)?.emit('race:sync',p.k)
  }
  if(now-this.lastFrame>=95||this.finished!==this.lastFinish){
   this.lastFrame=now
   this.lastFinish=this.finished
   const rows=this.drivers.slice().sort(order).map(p=>{
    const k=preview(p,raceTick(now,this.start))
    return [p.slot,Math.round(k.x*100),Math.round(k.y*100),Math.round(k.z*100),
     Math.round(k.yaw*1000),Math.round(k.steer*100),Math.round(k.speed*10),
     p.k.lap,p.finished||(p.left?-1:0),Math.round(k.pitch*1000),Math.round(k.roll*1000)]
   })
   for(const s of this.sockets.values())s.volatile.emit('race:frame',rows)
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
  this.races=new Set()
  this.pending=new Set()
 }
 track(task){
  this.pending.add(task)
  task.finally(()=>this.pending.delete(task))
 }
 admission(id){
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
 enter(s,allow){
  this.reserve(s)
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
   if(typeof reply==='function'&&s.data.driver&&allow(6))reply(s.data.driver.k)
  })
 }
 leave(s){
  const {id}=pilot(s)
  if(this.queue.get(id)===s){this.queue.delete(id);this.publish()}
  s.data.race?.leave(s)
 }
 tick(now){
  for(const race of this.races)race.update(now)
 }
 async close(){
  await Promise.all([...this.pending,...[...this.races].flatMap(r=>r.drivers?.map(p=>p.payment)??[])])
 }
}
