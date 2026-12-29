import {randomUUID} from 'node:crypto'
import {boardSeats,boardStandPoint,canSitBoard,stakes,sipping} from '../shared/boardTable.js'
import {barPoint,barUnlocked,insideBar} from '../shared/barNuevo.js'
import {shopAt} from '../shared/shops.js'
import {canMove,floorY} from '../shared/physics.js'
import {createGame,play,forfeit,leadingSeats} from '../shared/boardGames.js'
import {placeAtTable} from './barTable.js'
import {canKnock} from '../shared/boardKnocks.js'
import {BoardKnocks} from './boardKnocks.js'

const idleMs=90000,turnMs=45000,resultMs=10000

function outsideBar(m,p){
 // Primero la acera, a los dos lados de la puerta. Evitar coches y a
 // quienes ya han salido, también si se desconectan durante la bronca.
 const people=m.occupants()
 let fallback
 for(let z=1.3;z<12;z+=1.3)for(const x of [-1.2,1.2,-2.4,2.4,0,-3.6,3.6]){
  const q=barPoint(x,z)
  if(!canMove(p,q.x,q.z)||m.carAt(q.x,q.z))continue
  fallback??=q
  if(people.every(other=>Math.hypot(q.x-other.x,q.z-other.z)>.8)){
   q.yaw+=Math.atan2(x,z)
   return q
  }
 }
 return fallback??barPoint(0,1.3)
}

// La cola fija quién organiza y el orden en que pasan los turnos. Durante una partida
// cada número identifica siempre el mismo sitio, aunque alguien se marche.
export class BoardTable{
 constructor(match){
  this.match=match
  this.seats=boardSeats.map(()=>null)
  // Una invitación solo vale para la mesa y las copas que se confirmaron.
  this.drinkVersion=0
  this.idle=[]
  this.reset()
 }
 reset(){
  this.phase='lobby'
  this.inviteId=null
  this.visit=null
  this.knocks=new BoardKnocks()
  this.queue=[]
  this.game=this.state=this.round=this.players=this.names=null
  this.stake=this.due=this.readyAt=this.until=0
  this.seats.forEach((p,i)=>{if(p)this.idle[i]=this.match.now+idleMs})
 }
 get occupied(){return this.seats.some(Boolean)}
 get admin(){return this.queue[0]??null}
 notice(text){
  for(const p of this.seats)if(p)this.match.notice(p,text)
 }
 sit(p,seat){
  const m=this.match
  if(this.shutdown||m.duel||p.team||p.bot||!p.barAccess||!canSitBoard(p)||!Number.isInteger(seat)||!boardSeats[seat])return
  if(m.wine.owner===p&&m.wine.run.phase==='bar')return
  if(this.phase!=='lobby')return m.notice(p,'Espera a que termine la partida.')
  if(this.seats[seat])return m.notice(p,'Esa silla ya está ocupada.')
  this.takeSeat(p,seat)
 }
 takeSeat(p,seat){
  this.seats[seat]=p
  this.drinkVersion++
  this.idle[seat]=this.match.now+idleMs
  p.boardSeat=seat
  placeAtTable(p,boardSeats[seat])
 }
 inviteReason(p){
  const m=this.match
  if(this.shutdown||this.phase!=='lobby'||!this.inviteId)return 'Mesa no disponible'
  if(m.duel||!p?.connected||p.bot||p.team||m.players.get(p.id)!==p)return 'Solo en Todos contra todos'
  if(p.boardSeat!=null)return 'Ya estás en la mesa'
  if(!this.seats.includes(null))return 'Mesa llena'
  if(p.dead)return 'Espera a reaparecer'
  // Las dos negativas de las tiendas solo abren el bar para el encargo de Echato.
  if(!p.wineDone||!barUnlocked(p))return 'Desbloquea el bar'
  if(p.vehicle||p.copilot)return 'Baja del vehículo'
  if(p.vegaBusy||p.lakeTrip||p.riverTrip)return 'Termina tu viaje'
  if(p.trading||shopAt(p))return 'Sal de la tienda'
  if(p.barPending||m.publicCoins?.pending.has(p.id))return 'Saldo pendiente'
  if(p.barSeat!=null)return 'Levántate de la mesa de tapas'
  if(m.missionFor(p)||p.retryMission)return 'Termina tu misión'
  if(p.cinematic||p.smoke||p.hunt||p.jump||p.vy||p.vault)return 'Termina la acción actual'
  if(this.stake&&!(p.wallet>=this.stake))return 'Faltan monedas'
  return ''
 }
 acceptInvite(p){
  if(this.inviteReason(p))return false
  // El origen puede ser una cornisa o el túnel. La silla ya fija la cota del bar.
  p.deck=null
  p.tunnel=false
  this.takeSeat(p,this.seats.indexOf(null))
  this.join(p,this)
  return true
 }
 release(p){
  const seat=p.boardSeat
  if(seat==null||this.seats[seat]!==p)return
  const expelled=this.visit?.expel&&this.queue.includes(seat)
  if(!expelled)this.leave(seat)
  this.seats[seat]=null
  this.drinkVersion++
  delete p.boardSeat
  if(p.boardDrink?.sips===0)delete p.boardDrink
  if(expelled){
   const m=this.match
   // Quien espera la charla del vino conserva el pase para volver a entrar.
   if(m.wine.owner===p&&m.wine.run.phase==='talk'){
    delete p.barTrapped
    m.wine.run.to('bar',m.now)
   }
   const q=outsideBar(m,p)
   placeAtTable(p,{...q,y:floorY(q),pitch:0})
  }else if(insideBar(p))placeAtTable(p,boardStandPoint(p))
 }
 action(p,v){
  const seat=p.boardSeat
  if(this.shutdown||this.seats[seat]!==p)return
  if(this.visit&&this.queue.includes(seat))return
  if(v.type==='boardStand')return this.release(p)
  if(v.type==='missionCancel'){
   const mission=this.match.missionFor(p)
   if(mission)this.release(p)
   return mission?.release(p)
  }
  if(v.type==='boardLeave')return this.leave(seat)
  if(!p.barAccess||!insideBar(p))return
  if(v.type==='boardOrder')return this.match.barTable.order(p,v.item,v.request)
  if(v.type==='boardRound'){
   if(v.version!==this.drinkVersion||this.seats.filter(Boolean).length<2){
    return this.match.notice(p,'Ha cambiado la mesa. Revisa la ronda antes de invitar.')
   }
   return this.match.barTable.order(p,v.item,v.request,true)
  }
  if(v.type==='boardSip'){
   const drink=p.boardDrink,now=this.match.now
   if(p.barPending||!drink?.sips||drink.sips!==v.sips||sipping(drink,now))return
   p.boardDrink={item:drink.item,sips:drink.sips-1,sipAt:now}
   return
  }
  if(v.type==='boardMove')return this.move(seat,v)
  if(v.type==='boardKnock'&&v.round===this.round&&canKnock(this,seat,this.match.now)){
   const visit=this.knocks.add(seat,this.match.now)
   if(visit)this.pauseForKeeper(visit,seat)
   return
  }
  if(this.phase!=='lobby')return
  if(v.type==='boardJoin')return this.join(p,v)
  if(v.type==='boardStart'&&seat===this.admin&&this.queue.length>=2)this.start()
 }
 join(p,{game,stake}){
  const m=this.match,seat=p.boardSeat
  if(this.queue.includes(seat))return
  if((game!=='brisca'&&game!=='domino')||!stakes.includes(stake))return
  if(this.queue.length&&(this.game!==game||this.stake!==stake)){
   return m.notice(p,'Revisa el juego y las monedas que propone la mesa.')
  }
  if(stake&&p.barPending)return m.notice(p,'Espera a que se confirme el pedido para apostar.')
  if(stake>0&&!(p.wallet>=stake))return m.notice(p,'No tienes suficientes monedas para esta partida.')
  if(!this.queue.length)this.inviteId=randomUUID()
  this.game=game
  this.stake=stake
  this.queue.push(seat)
  this.idle[seat]=0
  if(this.queue.length===2)this.due=m.now+idleMs
 }
 leave(seat){
  const index=this.queue.indexOf(seat)
  if(this.shutdown||index<0||this.phase==='paying'||this.phase==='finished')return
  if(this.phase==='playing'){
   const g=this.state,previous=g.turn
   if(!forfeit(g,seat))return
   this.queue.splice(index,1)
   if(g.winner!=null)this.finish()
   else if(previous!==g.turn||g.last?.trick)this.nextTurn()
   return
  }
  this.queue.splice(index,1)
  this.idle[seat]=this.match.now+idleMs
  // Si alguien se marcha durante el cargo, se devuelve el importe a
  // todos. No se reparten cartas hasta confirmar el grupo completo.
  if(this.phase==='starting')return
  if(!this.queue.length)this.reset()
  else if(this.queue.length===1)this.due=0
  else if(index===0)this.due=this.match.now+idleMs
 }
 async start(){
  const m=this.match,store=m.counter?.store
  if(this.stake&&(!m.publicCoins?.board||!store?.boardStart||!store?.boardFinish)){
   return this.notice('Ahora mismo solo se puede jugar sin monedas.')
  }
  this.phase='starting'
  this.due=0
  this.round=randomUUID()
  this.players=this.queue.map(seat=>this.seats[seat].id)
  this.names=Object.fromEntries(this.queue.map(i=>[i,this.seats[i].name]))
  if(this.stake){
   let result
   try{
    result=await m.publicCoins.board(this.players,()=>store.boardStart(this.round,this.players,this.stake,this.game))
   }catch{
    if(!this.shutdown)return this.finish('No se pudo confirmar el cobro.')
    return
   }
   if(this.shutdown)return
   if(result.error){
    this.notice(result.error)
    return this.reset()
   }
   if(this.queue.length!==this.players.length)return this.finish('Alguien ha dejado la mesa antes del reparto.')
  }
  this.state=createGame(this.game,[...this.queue])
  this.phase='playing'
  this.nextTurn()
 }
 nextTurn(){
  this.readyAt=Math.max(this.match.now,this.visit?.until??0)+(this.state.last?.trick?1500:0)
  this.due=this.readyAt+turnMs
 }
 pauseForKeeper(visit,seat){
  this.visit=visit
  const delay=visit.until-this.match.now
  this.due+=delay
  if(this.readyAt>this.match.now)this.readyAt+=delay
  if(!visit.expel)return
  // Fijar el reparto y empezar el abono al aceptar el último golpe.
  // Salir del servidor durante la escena no altera los beneficiarios.
  const i=this.queue.indexOf(seat),offender=this.seats[seat]
  visit.by=offender.name
  if(this.stake){
   const leaders=leadingSeats(this.state)
   const others=this.queue.slice(i+1).concat(this.queue.slice(0,i))
   const eligible=others.filter(s=>leaders.includes(s))
   // Solo se reparte entre todos los demás si el líder causó la expulsión.
   // El orden desde la silla siguiente decide las monedas indivisibles.
   visit.leader=leaders.length===1?leaders[0]:null
   visit.paid=eligible.length?eligible:others
   this.pay({offender:offender.id,recipients:visit.paid.map(s=>this.seats[s].id)})
  }
 }
 move(seat,v){
  const g=this.state,now=this.match.now
  if(this.visit||this.phase!=='playing'||g.turn!==seat||now<this.readyAt||now>=this.due||
     v.round!==this.round||v.serial!==g.serial)return
  if(!play(g,seat,{move:v.move,piece:v.piece,side:v.side}))return
  if(g.winner!=null)this.finish()
  else this.nextTurn()
 }
 async pay(decision){
  const {match:m,players,round}=this
  let error
  try{
   const result=await m.publicCoins.board(players,()=>m.counter.store.boardFinish(round,decision))
   error=result.error
  }catch{
   error='Pendiente de confirmar el saldo de la partida.'
  }
  if(error)for(const id of players){
   const p=m.players.get(id)
   if(p?.connected)m.notice(p,error)
  }
 }
 async finish(cancel){
  this.phase='paying'
  this.due=this.readyAt=0
  if(this.stake){
   const winner=cancel?null:this.players[this.state.order.indexOf(this.state.winner)]
   await this.pay(winner)
  }
  if(cancel){
   this.notice(cancel)
   return this.reset()
  }
  this.phase='finished'
  this.until=Math.max(this.match.now,this.visit?.until??0)+resultMs
 }
 step(){
  if(this.shutdown)return
  const now=this.match.now
  // El último trago también se ve antes de retirar el vaso.
  for(const p of this.seats){
   if(p?.boardDrink?.sips===0&&!sipping(p.boardDrink,now))delete p.boardDrink
  }
  if(this.visit){
   if(now<this.visit.until)return
   if(this.visit.expel){
    for(const seat of this.queue)if(this.seats[seat])this.release(this.seats[seat])
    return this.reset()
   }
   this.visit=null
  }
  if(this.phase==='finished'&&now>=this.until)return this.reset()
  if(this.phase==='playing'&&now>=this.due){
   const p=this.seats[this.state.turn]
   this.match.notice(p,'Se acabó tu turno. Has perdido la partida.')
   return this.release(p)
  }
  if(this.phase!=='lobby'&&this.phase!=='playing')return
  for(const [seat,p] of this.seats.entries()){
   if(!p)continue
   const due=this.phase==='lobby'&&seat===this.admin?this.due:this.idle[seat]
   if(due&&now>=due){
    this.match.notice(p,'Has dejado libre la silla por inactividad.')
    this.release(p)
   }
  }
 }
 snapshot(p){
  if(!p.barAccess||!insideBar(p))return
  const {phase,round,game,stake,due,readyAt,until,admin}=this
  const seats=this.seats.map((q,i)=>q&&{id:q.id,name:q.name,due:this.idle[i],...(q.boardDrink&&{drink:q.boardDrink})})
  const pot=stake*(this.players?.length??this.queue.length)
  let state=null
  if(this.state){
   const g=this.state
   state={...g,stock:g.stock.length}
   // Se puede seguir la partida desde la barra. Quien todavía compite
   // solo conoce el número de cartas o fichas de sus rivales.
   if(phase==='playing'&&this.queue.includes(p.boardSeat)){
    state.hands={}
    for(const seat of g.order){
     const hand=g.hands[seat]
     state.hands[seat]=seat===p.boardSeat?hand:hand.map(()=>-1)
    }
    // Los tantos de dominó desvelarían las fichas que se roban. La salida
    // obligatoria también es privada hasta que se coloca la primera ficha.
    if(g.game==='domino'){
     state.scores={[p.boardSeat]:g.scores[p.boardSeat]}
     if(!g.chain.length&&p.boardSeat!==g.turn)delete state.first
    }
    if(g.last?.kind==='draw'&&g.last.seat!==p.boardSeat){
     state.last={...g.last}
     delete state.last.piece
    }
   }
  }
  const knocks=this.knocks.snapshot(this.match.now)
  return {phase,round,game,stake,due,readyAt,until,admin,seats,drinkVersion:this.drinkVersion,queue:[...this.queue],pot,state,
   ...(this.visit&&{visit:this.visit}),
   ...(knocks&&{knocks}),...(state&&this.seats.some((s,i)=>!s&&this.names[i])&&{names:this.names})}
 }
}
