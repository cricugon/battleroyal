import {canSit,consume,seats,standPoint} from '../shared/barMenu.js'
import {boardDrinks,boardSips,drinkBalance} from '../shared/boardTable.js'
import {insideBar} from '../shared/barNuevo.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'
import {validBarOrder} from './barRequest.js'

// Tanto la mesa como la pareja de guardias quedan a la vista desde la puerta.
export const nearBar=p=>(p.x-seats[0].x)**2+(p.z-seats[0].z)**2<24**2

export function placeAtTable(p,point){
 resetStance(p)
 Object.assign(p,point,{input:still(),vx:0,vz:0,vy:0,jump:0,reloadAt:0,recoil:null})
}

export class BarTable{
 constructor(match){
  this.match=match
  this.taken=new Set()
 }
 sit(p,seat){
  const m=this.match
  if(m.duel||p.team||p.bot||!p.barAccess||!canSit(p)||!Number.isInteger(seat)||!seats[seat])return
  if(m.wine.owner===p&&m.wine.run.phase==='bar')return // Falta el barrido de entrada.
  if(this.taken.has(seat))return m.notice(p,'Esa silla ya está ocupada.')
  this.taken.add(seat)
  placeAtTable(p,seats[seat])
  p.barSeat=seat
 }
 release(p){
  if(p.barSeat==null)return
  this.taken.delete(p.barSeat)
  delete p.barSeat
  if(insideBar(p))placeAtTable(p,standPoint(p))
  // El pedido pertenece al jugador, no a la silla. Si se levanta o pierde
  // la conexión lo recupera al volver a sentarse durante esta partida.
 }
 action(p,v){
  const m=this.match
  if(v.type==='missionCancel'){
   const mission=m.missionFor(p)
   if(mission)this.release(p)
   return mission?.release(p)
  }
  if(v.type==='barStand'){
   if(p.barPending)return m.notice(p,'Espera a que termine el pedido.')
   return this.release(p)
  }
  if(!p.barAccess||!insideBar(p))return
  if(v.type==='barOrder')return this.order(p,v.item,v.request)
  if(v.type==='barEat'&&p.barItem){
   consume(p,p.barItem)
   delete p.barItem
  }
 }
 order(p,item,request,round=false){
  const m=this.match,store=m.counter?.store,board=p.boardSeat!=null
  if(p.barPending||round&&!board)return
  if(!round&&(board?p.boardDrink:p.barItem))return
  if(!validBarOrder(item,request,board))return m.notice(p,'Pedido no válido.')
  // Guardar las personas, no los números de silla. Si alguien sale durante
  // el cobro, su vaso le seguirá perteneciendo aunque otro ocupe su sitio.
  const guests=round?m.board.seats.filter(Boolean):[p]
  const version=round&&m.board.drinkVersion
  if(round&&guests.some(q=>q.barPending))return m.notice(p,'Espera a que se sirva el pedido pendiente de la mesa.')
  const total=board?boardDrinks[item].price*guests.length:0
  if(board&&drinkBalance(m.board,p.boardSeat,p.wallet)<total){
   return m.notice(p,'No tienes suficientes monedas disponibles.')
  }
  if(!store?.barOrder||!m.publicCoins)return m.notice(p,'No se puede pedir en este momento.')
  const token=request.replaceAll('-','').toLowerCase()
  if(p.barReceipts?.has(token))return
  for(const q of guests)q.barPending=true
  let started=false
  m.publicCoins.credit(p,'bar',async()=>{
   // Puede haber otro abono en cola. Solo empezar el cobro si sigue aquí.
   // Un reintento de la misma escritura debe utilizar el mismo recibo.
   if(!started&&(!p.connected||(board?p.boardSeat:p.barSeat)==null||!insideBar(p)||!p.barAccess)){
    return {coins:p.wallet,day:p.dailyStreak,reward:{error:'Pedido cancelado.'}}
   }
   if(!started&&round&&m.board.drinkVersion!==version){
    return {coins:p.wallet,day:p.dailyStreak,reward:{error:'Ha cambiado la mesa. Ronda cancelada sin cobro.'}}
   }
   const retry=started
   started=true
   const result=await store.barOrder(p.id,item,token,board,guests.length)
   const error=result.error||result.repeated&&!retry&&'Ese pedido ya está servido.'
   return {coins:result.coins,day:p.dailyStreak,reward:{error}}
  },result=>{
   for(const q of guests)delete q.barPending
   if(!result||result.error){
    if(p.connected&&m.players.get(p.id)===p)m.notice(p,result?.error||'No se pudo confirmar el pedido.')
    return
   }
   // Evitar también el viaje a la base de datos si se reenvía una acción.
   const receipts=p.barReceipts??=new Set()
   receipts.add(token)
   if(receipts.size>64)receipts.delete(receipts.values().next().value)
   if(!board){p.barItem=item;return}
   m.board.drinkVersion++
   for(const q of guests){
    q.boardDrink={item,sips:boardSips}
    if(round&&q.connected&&m.players.get(q.id)===q){
     m.notice(q,q===p?'Has invitado a la mesa · '+total+' monedas':'¡'+p.name+' invita a una ronda! · '+boardDrinks[item].name)
    }
   }
  })
 }
}
