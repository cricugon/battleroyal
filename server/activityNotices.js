import {randomUUID} from 'node:crypto'
import {MAX_PLAYERS} from '../shared/catalog.js'
import {maxRacers} from '../shared/kartGrid.js'

const duration=18000
const unavailable='Esta cola ya no está disponible.'

// El turno pertenece a la cola. Las invitaciones sobreviven a los cambios
// de organizador, de dispositivo y de aforo hasta que empiece o se vacíe.
function event(kind,id,queue){
 return {id,kind,queue,recipients:new Map(),pending:new Set()}
}

export class ActivityNotices{
 constructor(room,online){
  this.room=room
  this.online=online
  this.open=new Map()
  this.nextSync=0
 }
 withdraw(entry,now=Date.now()){
  if(!entry||entry.full)return
  entry.full=true
  entry.pending.clear()
  for(const [id,receipt] of entry.recipients){
   if(receipt.closed||receipt.until<=now)continue
   receipt.until=0
   if(!receipt.external)continue
   const socket=this.online.clients.get(id)
   if(socket?.connected)socket.emit('activity:withdraw',entry.id)
   else this.online.deliverInvite(id,{withdraw:entry.id},now)
  }
 }
 queueChanged(kind,queue){
  if(!queue.size){
   this.withdraw(this.open.get(kind))
   this.open.delete(kind)
  }else if(!this.open.has(kind))this.open.set(kind,event(kind,randomUUID(),queue))
  this.nextSync=0
 }
 refreshTable(){
  const board=this.room.match.board
  const table=this.open.get('table')
  if(table&&(board.phase!=='lobby'||table.id!==board.inviteId)){
   this.withdraw(table)
   this.open.delete('table')
  }
  if(board.phase==='lobby'&&board.inviteId&&!this.open.has('table')){
   this.open.set('table',event(board.game,board.inviteId))
  }
 }
 details({id,kind,queue}){
  const board=this.room.match.board
  const max=queue?kind==='race'?maxRacers:MAX_PLAYERS:board.seats.length
  const count=queue?queue.size:board.queue.length
  if(!count||count>=max||!queue&&!board.seats.includes(null))return
  const host=queue?queue.values().next().value.data.user:board.seats[board.admin]
  return {id,kind,host:host.name,count,max,stake:queue?0:board.stake}
 }
 membership(socket){
  this.refreshTable()
  const {user,room,player}=socket.data
  for(const entry of this.open.values()){
   if(entry.queue){
    if(entry.queue.get(user.id)===socket)return entry
   }else if(room===this.room&&this.room.match.board.queue.includes(player.boardSeat))return entry
  }
 }
 targets(socket,request,now=Date.now()){
  const entry=this.membership(socket)
  if(!entry||request&&entry.id!==request.id)return {error:unavailable}
  const {id,kind,queue,recipients}=entry,board=this.room.match.board
  const details=this.details(entry)
  if(request&&!details)return {error:'Ya no hay plazas libres.'}
  const players=[]
  let sent=0,found=false
  for(const {id:to,name,mode} of this.online.snapshot(now).players){
   if(queue?queue.has(to):board.seats.some(p=>p?.id===to))continue
   const previous=recipients.get(to)
   let invited=!!(previous?.inviter||previous?.closed)
   if(request&&(request.to==='*'||request.to===to)){
    found=true
    if(!invited){
     // El aviso general que ya está en pantalla se personaliza en su sitio.
     const until=previous?.until>now?previous.until:now+duration
     recipients.set(to,{inviter:socket.data.user.name,until})
     entry.pending.add(to)
     invited=true
     sent++
    }
   }
   players.push({id:to,name,mode,invited})
  }
  if(request&&request.to!=='*'&&!found)return {error:'Ese jugador no está disponible.'}
  if(sent){
   this.nextSync=0
   this.sync(now)
  }
  return {id,kind,players,full:!details,...(request&&{sent})}
 }
 reason(p,kind){
  const m=this.room.match
  if(kind==='brisca'||kind==='domino')return m.board.inviteReason(p)
  if(kind==='race'&&!p.kartDone)return 'Consigue el kart en El Cubillo'
  if(p.dead)return 'Espera a reaparecer'
  if(p.cinematic||m.missionFor(p)||p.retryMission)return 'Termina tu misión'
  if(p.boardSeat!=null||p.barSeat!=null)return 'Levántate de la mesa'
  if(p.barPending||p.trading||p.vegaBusy)return 'Termina la operación pendiente'
  return ''
 }
 // Los avisos generales solo se muestran en el mundo abierto. En otra
 // partida se recibe únicamente la invitación dirigida a esa cuenta.
 deliver(entry,offer,now){
  for(const id of entry.pending){
   const receipt=entry.recipients.get(id)
   const {until,inviter}=receipt
   if(until<=now||receipt.closed){
    entry.pending.delete(id)
    receipt.closed=true
    continue
   }
   const socket=this.online.clients.get(id)
   if(socket?.connected&&socket.data.activityUntil)continue
   const data={...offer,inviter,remaining:until-now}
   if(socket?.connected){
    const {room,player,user}=socket.data
    receipt.connection=socket.id
    if(room!==this.room||player.boardSeat!=null){
     // Desde la otra cola de la portada se puede cambiar de turno
     // sin abandonar una partida en marcha.
     const eligible=!room&&!socket.data.race&&!!entry.queue&&
      (entry.kind!=='race'||!!user.kartDone)
     socket.emit('activity:personal',{...data,eligible})
     receipt.external=true
    }
   }else{
    if(!this.online.deliverInvite(id,data,now))continue
    receipt.external=true
   }
   entry.pending.delete(id)
  }
 }
 sync(now){
  if(now<this.nextSync)return
  this.nextSync=now+200
  this.refreshTable()
  const offers=[]
  for(const entry of this.open.values()){
   const offer=this.details(entry)
   if(!offer){this.withdraw(entry,now);continue}
   entry.full=false
   if(entry.pending.size)this.deliver(entry,offer,now)
   offers.push({entry,offer})
  }
  for(const socket of this.room.sockets.values()){
   const {player:p}=socket.data
   if(!offers.length&&!socket.data.notices)continue
   const visible=[]
   for(const {entry,offer} of offers){
    if(p.boardSeat!=null&&this.room.match.board.inviteId===offer.id)continue
    // El primer aviso de cada cuenta dura 18 s, también si se conecta
    // con la cola ya abierta. Solo una invitación personal puede seguirlo.
    let receipt=entry.recipients.get(p.id)
    if(!receipt){
     receipt={until:now+duration}
     entry.recipients.set(p.id,receipt)
    }
    const {until,inviter}=receipt
    if(receipt.closed||receipt.external||until<=now||receipt.connection&&receipt.connection!==socket.id)continue
    const reason=this.reason(p,offer.kind)
    visible.push({...offer,until,...(inviter&&{inviter}),eligible:!reason,reason})
   }
   const key=visible.length?JSON.stringify(visible):undefined
   if(socket.data.notices===key)continue
   socket.data.notices=key
   socket.emit('activity:notices',visible.map(({until,...row})=>({...row,remaining:until-now})))
  }
 }
 dismiss(socket,id){
  const entry=[...this.open.values()].find(e=>e.id===id)
  const receipt=entry?.recipients.get(socket.data.user.id)
  if(receipt)receipt.closed=true
 }
 // No basta con conocer el id de la cola. Verificar el destinatario, la
 // vigencia y todos los requisitos justo antes de mover al jugador.
 accept(socket,id,now=Date.now()){
  this.refreshTable()
  const {user,player:p}=socket.data
  const entry=[...this.open.values()].find(e=>e.id===id)
  const receipt=entry?.recipients.get(user?.id??p?.id)
  if(!receipt||receipt.closed||now>=receipt.until||receipt.connection&&receipt.connection!==socket.id||!this.details(entry)){
   return {error:'La invitación ha caducado o ya no quedan plazas.'}
  }
  const {kind,queue}=entry
  if(!p){
   if(!receipt.external||!receipt.inviter||!queue||queue.has(user.id)||socket.data.race||
    kind==='race'&&!user.kartDone)return {error:'No puedes cambiar a esta cola.'}
  }else{
   const reason=this.reason(p,kind)
   if(reason)return {error:reason}
   if(!queue&&!this.room.match.board.acceptInvite(p))return {error:'Ya no puedes sentarte en esa mesa.'}
  }
  receipt.closed=true
  this.nextSync=0
  return {kind}
 }
}
