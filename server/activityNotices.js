import {randomUUID} from 'node:crypto'
import {MAX_PLAYERS} from '../shared/catalog.js'
import {maxRacers} from '../shared/kartGrid.js'

const duration=18000

// Cada cola conserva su aviso hasta que se vacía o empieza la partida.
// Un relevo del organizador o una nueva incorporación no reinician el plazo.
export class ActivityNotices{
 constructor(room){
  this.room=room
  this.open=new Map()
  this.nextSync=0
 }
 queueChanged(kind,queue,now=Date.now()){
  if(!queue.size)this.open.delete(kind)
  else if(!this.open.has(kind)){
   this.open.set(kind,{id:randomUUID(),kind,queue,until:now+duration})
  }
  this.nextSync=0
 }
 activities(now){
  const board=this.room.match.board
  const table=this.open.get('table')
  if(board.phase!=='lobby'||!board.inviteId)this.open.delete('table')
  else if(table?.id!==board.inviteId){
   this.open.set('table',{id:board.inviteId,kind:board.game,until:now+duration})
  }
  const result=[]
  for(const {id,kind,queue,until} of this.open.values()){
   if(now>=until)continue
   const max=queue?kind==='race'?maxRacers:MAX_PLAYERS:board.seats.length
   const count=queue?queue.size:board.queue.length
   if(!count||count>=max||!queue&&!board.seats.includes(null))continue
   const host=queue?queue.values().next().value.data.user:board.seats[board.admin]
   result.push({id,kind,host:host.name,count,max,stake:queue?0:board.stake,until})
  }
  return result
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
 sync(now){
  if(now<this.nextSync)return
  this.nextSync=now+200
  const offers=this.activities(now)
  for(const socket of this.room.sockets.values()){
   const {player:p}=socket.data
   if(!offers.length&&!socket.data.notices)continue
   const visible=[]
   for(const offer of offers){
    if(p.boardSeat!=null&&this.room.match.board.inviteId===offer.id)continue
    const reason=this.reason(p,offer.kind)
    visible.push({...offer,eligible:!reason,reason})
   }
   const key=visible.length?JSON.stringify(visible):undefined
   if(socket.data.notices===key)continue
   socket.data.notices=key
   socket.emit('activity:notices',visible.map(({until,...row})=>({...row,remaining:until-now})))
  }
 }
 // El cliente solo elige el aviso. Volver a consultar plaza, partida,
 // apuesta y requisitos justo antes de mover al jugador.
 accept(socket,id,now=Date.now()){
  const {player:p}=socket.data
  const offer=this.activities(now).find(a=>a.id===id)
  if(!offer)return {error:'La invitación ha caducado o ya no quedan plazas.'}
  const {kind}=offer,reason=this.reason(p,kind)
  if(reason)return {error:reason}
  if(kind==='brisca'||kind==='domino'){
   if(!this.room.match.board.acceptInvite(p))return {error:'Ya no puedes sentarte en esa mesa.'}
  }
  this.nextSync=0
  return {kind}
 }
}
