import {randomInt,randomUUID} from 'node:crypto'
import {Match} from './match.js'
import {MatchLog} from './matchLog.js'
import {MAX_PLAYERS,RECONNECT_MS} from '../shared/catalog.js'
import {still} from '../shared/motion.js'
import {detectDevice} from './device.js'
import {assignDuelAwards} from './rewards.js'
import {FRAME_VERSION,describeRoom,encodeFrame} from '../shared/stateFrames.js'
import {nearbyCrowd} from './nearbyCrowd.js'
import {nearBar} from './barTable.js'
import {BarVoice} from './barVoice.js'
import {KartGrid} from './kartGrid.js'
import {ActivityNotices} from './activityNotices.js'
import {OnlineRoster} from './onlineRoster.js'
import {nearSalesBoard} from '../shared/salesBoard.js'
import {nearFurnitureStall} from '../shared/streetMarket.js'

const duration=10*60*1000
const order=(a,b)=>b.kills-a.kills||a.deaths-b.deaths||a.name.localeCompare(b.name,'es')

// A room owns its sockets as well as its simulation. In particular a wound,
// shot or drop can never be sent to a different match or to the queue.
class Room{
 constructor(record,save,duel=false,publicRewards){
  this.sockets=new Map()
  this.endsAt=Infinity
  this.frame=0
  this.rosterVersion=this.version=-1
  this.match=new Match({
   record,duel,echato:!duel,history:new MatchLog(save),publicRewards,
   emit:(event,data)=>this.emit(event,data),
   tell:(id,event,...args)=>this.sockets.get(id)?.emit(event,...args)
  })
  if(duel)this.id=randomUUID()
  this.voice=new BarVoice(this.sockets,process.env,duel?'duel':'public')
 }
 emit(event,value){
  for(const s of this.sockets.values()){
   // Las bajas y el radar llegan a toda la sala. Los efectos de disparos
   // y atropellos de Echato solo se envían a jugadores cercanos.
   if(value?.bot&&!this.match.nearEchato(s.data.player))continue
   s.emit(event,value)
  }
 }
 join(socket,team,player){
  const {user,device}=socket.data
  // Al cambiar de dispositivo solo cambia quién controla al jugador.
  // No se aparca su coche ni se abre otra visita en el historial.
  const transfer=player?.connected
  const p=transfer?player:this.match.join(user,device,team,player)
  if(transfer){
   this.match.counter?.close(p)
   p.device=device
   p.input=still()
   this.match.rosterVersion++
  }else this.match.history.join(p,this.match.now)
  socket.data.room=this
  socket.data.player=p
  socket.data.ticket=randomUUID()
  this.sockets.set(p.id,socket)
  this.match.publicCoins?.connect(p,this.match.now)
  this.match.sales?.sync(p).catch(e=>console.error('No se pudieron actualizar el inventario y las ofertas',e.name))
 }
 start(sockets){
  for(let i=sockets.length-1;i>0;i--){
   const j=randomInt(i+1)
   ;[sockets[i],sockets[j]]=[sockets[j],sockets[i]]
  }
  const first=randomInt(2)
  this.match.now=Date.now()
  sockets.forEach((s,i)=>this.join(s,(i+first)%2?'red':'blue'))
  // Retain every participant's counters in the final ranking, even when
  // Match.leave removes their avatar from the simulation.
  this.members=[...this.match.players.values()]
  this.endsAt=this.match.now+duration
  for(const s of sockets)this.welcome(s)
 }
 score(now){
  const score={blue:0,red:0,remaining:Math.max(0,this.endsAt-now)}
  for(const p of this.members)score[p.team]+=p.kills
  if(this.match.activity?.notice)score.inactivity=this.match.activity.notice
  return score
 }
 result(){
  const {blue,red}=this.score(this.endsAt)
  const players=this.members.map(p=>{
   const {id,name,team,kills,deaths,avatar}=p
   return {id,name,team,kills,deaths,bestStreak:this.match.history.bestStreak(p),
    connected:this.sockets.has(id),...(avatar&&{avatar})}
  }).sort(order)
  return {blue,red,winner:blue===red?null:blue>red?'blue':'red',players,
   ...(this.match.activity?.blocked&&{rewardsBlocked:true})}
 }
 players(includeAvatar=false,showTable=true){
  const all=this.id?this.match.online:[...this.match.players.values()]
  return all.map(p=>this.match.publicState(p,includeAvatar,showTable))
 }
 // Una sola instantánea por turno. Fuera del radio del modelo basta la
 // posición del radar. Durante la caída se conserva el cuerpo de cerca.
 echatoState(){
  const m=this.match
  if(!m.echato)return {}
  const echato=m.publicState(m.echato)
  const radar=echato.dead?{}:{echatoRadar:{x:echato.x,z:echato.z}}
  return {near:{...radar,echato},far:radar}
 }
 welcome(socket){
  const serverTime=Date.now(),m=this.match
  socket.data.frames=socket.handshake.auth?.frames===FRAME_VERSION?[]:null
  const bot=this.echatoState()
  const data={serverTime,ticket:socket.data.ticket,me:m.privateState(socket.data.player,true),players:this.players(true,nearBar(socket.data.player)),
   ...(m.nearEchato(socket.data.player)?bot.near:bot.far),
   ...(!this.id&&m.wood&&{poplars:m.wood.treeChanges(serverTime),cabins:m.wood.cabins}),
   ...(!this.id&&m.boleaOwners&&{boleaOwners:m.boleaOwners,boleaListings:m.boleaListings,homes:m.homes}),
   loot:m.listLoot(),crowd:m.traffic?.snapshot()||[],cars:m.cars.map(c=>m.carState(c))}
  if(this.id){
   data.duel={id:this.id,...this.score(serverTime)}
   data.support=m.streaks.state(serverTime)
  }
  delete socket.data.wildlifeKey
  delete socket.data.baitKey
  socket.emit('welcome',data)
  this.syncSecret(socket)
 }
 // La posición solo se comunica al acercarse. No se publica en el mapa
 // ni se reenvía con cada instantánea de movimiento.
 syncSecret(socket){
  const coin=this.match.publicCoins?.hidden.current
  if(!coin)return
  const p=socket.data.player
  const near=!p.dead&&(p.x-coin.x)**2+(p.z-coin.z)**2<=18**2
  const id=near?coin.id:undefined
  if(socket.data.secretId===id)return
  socket.data.secretId=id
  socket.emit('secretCoin',near?coin:null)
 }
 tick(now,dt){
  const m=this.match
  if(!m.players.size)m.hunting?.tick(now,dt,[])
  if(!m.players.size&&m.board.phase==='lobby'&&!m.echato?.dead&&!m.wine.resumeDue(now)&&this.version===m.version&&!m.carUpdateDue(now)&&
   !m.publicCoins?.hidden.expired(now)&&![...m.loot.values()].some(l=>l.respawn||l.expires))return
  m.step(dt,now)
  if(m.inventory&&now>=(this.nextBackpackSave??0)){
   this.nextBackpackSave=now+1000
   for(const p of m.players.values())if(p.connected)m.inventory.save(p,false,true)
  }
  this.voice?.sync(now)
  if(!this.sockets.size)return
  m.history.checkpoint(now)
  if(m.version!==this.version){this.version=m.version;this.emit('loot',m.listLoot())}
  if(this.id){
   const changed=m.rosterVersion!==this.rosterVersion
   if(changed){this.rosterVersion=m.rosterVersion;this.emit('roster',m.roster())}
   const seconds=Math.ceil((this.endsAt-now)/1000)
   const stage=m.activity?.notice?.stage
   if(changed||this.seconds!==seconds||stage!==this.activityStage){
    this.activityStage=stage
    this.seconds=seconds
    this.emit('duel:score',this.score(now))
   }
  }
  // El servidor sigue simulando la partida. Una pestaña en segundo plano
  // solo necesita una actualización por segundo de posiciones y tráfico.
  this.frame++
  if(m.traffic&&this.frame%4===1){
   let crowd,observers
   for(const s of this.sockets.values()){
    if(s.data.background&&this.frame%40!==1)continue
    crowd??=m.traffic.snapshot()
    const frame=s.data.frames?nearbyCrowd(crowd,s.data.player,observers??=[...m.combatants()]):crowd
    s.volatile.emit('crowd',frame)
   }
  }
  if(this.frame%2===0){
   // Compartir una única instantánea salvo si se ve una mesa ocupada.
   const states=[],rooms=[]
   let bot
   for(const s of this.sockets.values()){
    if(s.data.background&&this.frame%40!==0)continue
    const {player:p,frames}=s.data
    if(m.hunting&&(this.frame%6===0||s.data.background))m.hunting.publish(s,p,now)
    const table=(m.barTable.taken.size||m.board.occupied)&&nearBar(p)?1:0
    const state=states[table]??={players:this.players(false,!!table),support:m.streaks?.state(now)}
    bot??=this.echatoState()
    this.syncSecret(s)
    const extra=m.nearEchato(p)?bot.near:bot.far
    if(!frames){
     s.volatile.emit('state',{me:m.privateState(p),...state,...extra})
     continue
    }
    // Con una conexión saturada no encolar posiciones ni adelantar su caché.
    if(s.conn?.transport.writable===false)continue
    const room=rooms[table]??=describeRoom(state)
    const frame=encodeFrame(frames,room,m.privateState(p),extra)
    const channel=frame.b?s:s.volatile
    channel.emit('state',frame)
   }
  }
 }
}

export function createRooms(record,save,award,publicRewards,raceAward){
 const publicRoom=new Room(record,save,false,publicRewards),duels=new Map(),queue=new Map(),clients=new Map()
 const online=new OnlineRoster(clients)
 const notices=new ActivityNotices(publicRoom,online)
 const grid=new KartGrid(raceAward,q=>notices.queueChanged('race',q))
 const transfers=new Map()
 // La plaza dura todo el duelo, aunque el personaje y su equipo ya
 // hayan salido de la simulación. La cuenta autenticada es la única llave.
 const seats=new Map(),finished=new Map()
 function duelSeat(id){
  const seat=seats.get(id)
  if(seat&&Date.now()<seat.room.endsAt)return seat
 }
 function admission(id,{mode,duelId,replace,queueOnly,activity,raceTicket}={},seat=duelSeat(id)){
  const current=clients.get(id)
  if(activity&&(!current||transfers.get(id)!==current||Date.now()>=current.data.activityUntil||
   mode!==(current.data.racing?'race':'duel')||duelId)){
   return 'La reserva de la actividad ya no está disponible.'
  }
  // La confirmación vale solo para la conexión que se mostró en el aviso.
  // Al pasar de la cola al duelo también cambia el identificador.
  if(current&&(!replace||replace!==current.data.ticket))return replace?
   'La partida de esta cuenta ha cambiado. Vuelve al menú para confirmar dónde jugar.':
   'Esta cuenta ya está jugando. Vuelve al menú para iniciar la partida aquí.'
  if(mode==='race')return grid.admission(id,raceTicket,current)
  if(mode==='duel'){
   if(current?.data.room?.id&&duelId!==current.data.room.id)return 'La cuenta ya está en otro duelo. Vuelve al menú.'
   // Otra pestaña pudo empezar un duelo mientras se cargaba la cola.
   if(seat&&queueOnly)return 'Ya tienes un duelo en curso. Pulsa Duelo por equipos para volver.'
   if(duelId){
    if(seat?.room.id===duelId)return
    if(!current&&finished.get(duelId)?.result.players.some(p=>p.id===id))return
    return 'Ya no puedes volver a ese duelo. Vuelve al menú para entrar en la cola.'
   }
   if(seat)return
   if(!queue.has(id)&&queue.size>=MAX_PLAYERS)return 'Cola completa. Vuelve en unos instantes.'
  }else if(!publicRoom.sockets.has(id)&&publicRoom.sockets.size>=MAX_PLAYERS)return 'Sala completa. Vuelve en unos instantes.'
 }
 function updateQueue(){
  notices.queueChanged('duel',queue)
  const players=[...queue.values()].map(({data:{user,ready,device}})=>({
   id:user.id,name:user.name,level:user.level,ready,device,...(user.avatar&&{avatar:user.avatar})
  }))
  for(const [myId,s] of queue)s.emit('duel:queue',{players,adminId:players[0].id,myId})
 }
 function updateAvatar(id,avatar,equippedSkins,disabledUpgrades){
  const data=clients.get(id)?.data
  if(!data)return
  data.user.avatar=avatar
  data.user.equippedSkins=equippedSkins
  if(disabledUpgrades)data.user.disabledUpgrades=disabledUpgrades
  if(data.room){
   data.room.match.setAvatar(data.player,avatar,equippedSkins)
   if(disabledUpgrades)data.room.match.setUpgrades(data.player,data.player.storeUpgrades,disabledUpgrades)
  }else if(queue.has(id))updateQueue()
 }
 function start(socket){
  if(queue.values().next().value!==socket||queue.size<2)return
  const group=[...queue.values()]
  if(!group.every(s=>s.data.ready&&s.connected))return
  const room=new Room(record,save,true)
  queue.clear()
  updateQueue()
  room.start(group)
  duels.set(room.id,room)
  for(const player of room.members)seats.set(player.id,{room,player})
 }
 // Reservar el puesto de forma síncrona. La misma cuenta lo recupera con
 // su ticket al recargar la interfaz del modo, sin perder el turno.
 function transfer(socket,kind){
  const {player,user:{id}}=socket.data
  if(player){
   publicRoom.voice.leave(socket)
   publicRoom.sockets.delete(id)
   publicRoom.match.leave(player)
   delete socket.data.room
   delete socket.data.player
  }else if(socket.data.racing){
   grid.leave(socket)
   delete socket.data.racing
  }else if(queue.delete(id))updateQueue()
  const ticket=randomUUID()
  const joinedAt=Date.now()
  Object.assign(socket.data,{ticket,ready:false,joinedAt,activityUntil:joinedAt+RECONNECT_MS})
  transfers.set(id,socket)
  if(kind==='race'){
   socket.data.racing=true
   grid.reserve(socket)
  }else{
   queue.set(id,socket)
   updateQueue()
  }
  return {kind,ticket}
 }
 function expireTransfers(now){
  for(const [id,s] of transfers){
   if(now<s.data.activityUntil)continue
   transfers.delete(id)
   clients.delete(id)
   if(s.data.racing)grid.leave(s)
   else if(queue.delete(id))updateQueue()
   if(s.connected){
    s.emit('end','Ha caducado la reserva de la actividad.')
    s.disconnect(true)
   }
  }
 }
 function enter(socket){
  const {user}=socket.data,{id}=user
  const {mode,duelId}=socket.handshake.auth||{}
  const seat=duelSeat(id)
  const reason=admission(id,socket.handshake.auth,seat)
  if(reason){socket.emit('end',reason);socket.disconnect(true);return}
  const duel=mode==='duel',racing=mode==='race'
  if(racing&&!user.kartDone){
   socket.emit('end','Consigue tu kart en El Cubillo.')
   socket.disconnect(true)
   return
  }
  if(duel&&duelId&&finished.has(duelId)){
   sendResult(socket,finished.get(duelId))
   return
  }
  const target=racing?undefined:duel?seat?.room:publicRoom
  const previous=clients.get(id)
  const oldRoom=previous?.data.room
  socket.data.device=detectDevice(socket.request.headers,socket.handshake.auth)
  // Confirmar la plaza de destino antes de cerrar la anterior. No hay
  // esperas entre la última comprobación del identificador y el cambio.
  if(target){
   target.match.now=Date.now()
   const player=oldRoom===target?previous.data.player:duel?seat.player:undefined
   try{target.join(socket,undefined,player)}
   catch(e){socket.emit('end',e.message);socket.disconnect(true);return}
  }else{
   socket.data.ticket=randomUUID()
   socket.data.ready=false
   socket.data.joinedAt=Date.now()
   if(racing)socket.data.racing=true
   else queue.set(id,socket) // Mantiene la posición y el administrador al sustituir.
  }
  transfers.delete(id)
  clients.set(id,socket)
  if(!duel)seats.delete(id)
  if(previous){
   oldRoom?.voice?.leave(previous)
   if(previous.data.racing){
    if(!racing||previous.data.race)grid.leave(previous,racing&&socket.handshake.auth.raceTicket?'transport close':undefined)
   }else if(oldRoom!==target||racing){
    if(oldRoom){
     oldRoom.sockets.delete(id)
     oldRoom.match.leave(previous.data.player)
    }else if(queue.delete(id))updateQueue()
   }
   previous.emit('end','Has iniciado la partida en otro dispositivo o en otra pestaña.')
   previous.disconnect(true)
  }
  if(!racing)grid.forfeit(id)
  // Choosing another mode after a network loss forfeits the old reservation.
  for(const room of [publicRoom,...duels.values()]){
   const p=room.match.players.get(id)
   if(room!==target&&p&&!p.connected)room.match.leave(p)
  }
  let quota=110,stamp=Date.now()
  function allow(cost){
   const t=Date.now()
   quota=Math.min(110,quota+Math.max(0,t-stamp)*.082)-cost;stamp=t
   if(quota< -100){socket.emit('end','Demasiados mensajes.');socket.disconnect(true)}
   return quota>=0&&socket.connected&&clients.get(id)===socket&&!socket.data.activityUntil
  }
  socket.on('activity:targets',reply=>{
   if(typeof reply!=='function')return
   reply(allow(6)?notices.targets(socket):{error:'Espera un momento antes de actualizar.'})
  })
  socket.on('activity:invite',(request,reply)=>{
   if(typeof reply!=='function')return
   if(!allow(10)||typeof request?.id!=='string'||typeof request.to!=='string'){
    return reply({error:'No se pudo enviar la invitación.'})
   }
   reply(notices.targets(socket,request))
  })
  socket.on('activity:dismiss',inviteId=>{
   if(allow(2)&&typeof inviteId==='string')notices.dismiss(socket,inviteId)
  })
  socket.on('activity:join',(inviteId,reply)=>{
   if(typeof reply!=='function')return
   const waiting=queue.get(id)===socket||grid.queue.get(id)===socket
   if(!allow(8)||socket.data.room!==publicRoom&&!waiting||typeof inviteId!=='string'){
    return reply({error:'No puedes unirte ahora.'})
   }
   const result=notices.accept(socket,inviteId)
   if(result.kind==='duel'||result.kind==='race')return reply(transfer(socket,result.kind))
   reply(result)
  })
  socket.on('clock',reply=>{if(typeof reply==='function'&&allow(2))reply(Date.now())})
  socket.on('seenCoto',total=>{
   if(allow(2)&&socket.data.room===publicRoom)
    publicRoom.match.publicCoins.seenCoto(socket.data.player,total)
     .catch(e=>console.error('No se pudo confirmar el aviso del coto',e.name))
  })
  // La sala se decide al iniciar la actividad. Las colas no tienen canal.
  const voice=()=>(socket.data.room??socket.data.race)?.voice
  socket.on('barSignal',payload=>{
   if(allow(.125))voice()?.relay(socket,payload,Date.now())
  })
  socket.on('voiceFrame',bytes=>{
   if(allow(.25))voice()?.frame(socket,bytes,Date.now())
  })
  socket.on('background',hidden=>{
   if(typeof hidden==='boolean'&&allow(1)){
    socket.data.background=hidden
    if(hidden)voice()?.leave(socket)
    if(hidden)socket.data.room?.match.counter?.close(socket.data.player,'El mostrador se ha cerrado.')
   }
  })
  socket.on('vega',(q,reply)=>{
   if(typeof reply!=='function')return
   const {room,player}=socket.data
   if(room!==publicRoom||!allow(q?.type==='field'?7:14)||!room.match.vega)return reply({error:'Espera un momento antes de continuar.'})
   room.match.vega(player,q,reply)
  })
  let readingSales=false
  socket.on('sales',async(q,reply)=>{
   if(typeof reply!=='function')return
   const {room,player:p}=socket.data
   const action=q?.action
   if(!allow(['mine','board','market'].includes(action)?8:18)||room!==publicRoom||!room.match.sales||
      !p||p.trading||readingSales)return reply({error:'No puedes consultar las ventas ahora. Inténtalo de nuevo.'})
   const {match}=room
   // Cada punto solo opera sobre su propio catálogo. El dueño gestiona
   // ambos desde el inventario, sin tener que acercarse al anuncio.
   const order=['buy','offer','cancel'].includes(action)
   const atBar=action==='board'||order&&q.market!==true
   const atMarket=action==='market'||action==='retail'||order&&q.market===true
   const valid=()=>socket.connected&&room.sockets.get(id)===socket&&socket.data.room===room&&
    match.players.get(id)===p&&p.connected&&!p.team&&!p.bot&&!p.dead&&!p.vehicle&&!p.cinematic&&
    !p.crossing&&!p.kartTrial&&!socket.data.activityUntil&&(!atBar||nearSalesBoard(p))&&
    (!atMarket||p.marketSeen&&nearFurnitureStall(p))
   if(atMarket&&!p.marketSeen&&nearFurnitureStall(p))return reply({error:'Habla primero con el Mueblista.'})
   if(!valid())return reply({error:atBar?'Acércate al tablón del Bar Nuevo.':atMarket?
    'Acércate al puesto de muebles del mercadillo.':'Abre el inventario a pie para gestionar tus ventas.'})
   readingSales=true
   try{
    const result=await match.sales.request(p,q,valid)
    reply(result)
    // Los precios ofrecidos son privados. Solo se anuncia a los presentes
    // el alta o la baja de una publicación en el catálogo correspondiente.
    if(!result.error&&['list','buy','accept','withdraw'].includes(action)){
     const nearby=result.market?nearFurnitureStall:nearSalesBoard
     for(const other of room.sockets.values()){
      if(other!==socket&&nearby(other.data.player))other.emit('salesBoardChanged')
     }
    }
   }catch(error){
    console.error('Error al consultar las ventas',error.name)
    reply({error:'No se pudo confirmar la operación. Revisa tus ventas y tu inventario.'})
   }finally{readingSales=false}
  })
  socket.on('store',(command,order,reply)=>{
   const {room,player}=socket.data
   if(room!==publicRoom||!allow(command==='close'?1:24)){
    if(typeof reply==='function')reply({error:'No puedes comerciar ahora.',closed:true})
    return
   }
   room.match.counter?.request(player,command,order,reply)
  })
  socket.on('disconnect',reason=>{
   if(clients.get(id)!==socket||transfers.get(id)===socket)return
   clients.delete(id)
   if(racing){grid.leave(socket,reason);return}
   if(queue.delete(id)){updateQueue();return}
   const {room,player}=socket.data
   if(!room)return
   room.voice?.leave(socket)
   room.sockets.delete(id)
   if(room.match.wine.owner===player){
    console.info('Corte durante el encargo de Echato',room.match.wine.run.phase,player.device,reason)
   }
   // Una expulsión del servidor no es una baja ni un abandono voluntario.
   // Retirar al jugador vivo sin dejar el cuerpo expuesto durante la reserva.
   if(reason==='server namespace disconnect'&&room===publicRoom&&!player.dead){
    room.match.leave(player)
   }else room.match.disconnect(player,reason)
  })
  function exit(voluntary){
   if(clients.get(id)!==socket)return
   const {room,player}=socket.data
   if(room)room.match.leave(player,voluntary)
   socket.disconnect(true)
  }
  socket.on('leave',()=>exit(true))
  socket.on('switchMode',()=>exit(false))
  for(const event of ['input','action'])socket.on(event,v=>{
   const {room,player}=socket.data
   if(!allow(event==='input'?1:2)||!room||Date.now()>=room.endsAt)return
   room.match[event](player,v)
  })
  if(racing){
   grid.enter(socket,allow)
  }else if(target){
   target.welcome(socket)
  }else{
   socket.on('duel:ready',()=>{
    if(!allow(1)||queue.get(id)!==socket||socket.data.ready)return
    socket.data.ready=true
    updateQueue()
   })
   socket.on('duel:start',()=>{if(allow(3))start(socket)})
   updateQueue()
  }
  return previous
 }
 async function settle(room,result){
  // Only the team and individual bonuses are public. Keep each receipt
  // for reconnections so a player can never collect the same prize twice.
  const prizes=new Map()
  await Promise.all(assignDuelAwards(result).map(async p=>{
   try{
    const collected=room.match.players.get(p.id).coins
    const reward=await award(room.id,p,result.winner,collected)
    prizes.set(p.id,{reward})
   }catch(error){
    console.error('No se pudo guardar la caja del duelo',room.id,error.name)
    prizes.set(p.id,{rewardError:true})
   }
  }))
  room.match.history.finish(room.endsAt,result,prizes)
  return prizes
 }
 async function sendResult(socket,{result,prizes}){
  const personal=(await prizes).get(socket.data.user.id)
  if(!socket.connected)return
  socket.emit('duel:result',personal?{...result,...personal}:result)
  socket.disconnect(true)
 }
 function tick(now,dt){
  expireTransfers(now)
  grid.tick(now)
  publicRoom.tick(now,dt)
  notices.sync(now)
  for(const [id,room] of duels){
   if(now>=room.endsAt){
    const result=room.result()
    // A brief outage at the buzzer should not cost a participant the results.
    const final={result,prizes:settle(room,result),until:now+25000}
    finished.set(id,final)
    duels.delete(id)
    for(const p of room.members)if(seats.get(p.id)?.room===room)seats.delete(p.id)
    for(const s of room.sockets.values()){
     room.voice.leave(s)
     sendResult(s,final)
    }
   }else{
    room.tick(now,dt)
    if(!room.match.players.size&&!room.members.some(p=>seats.get(p.id)?.room===room))duels.delete(id)
   }
  }
  online.sync(publicRoom,now)
  for(const [id,item] of finished)if(item.until<=now)finished.delete(id)
 }
 async function close(){
  const now=Date.now()
  for(const room of [publicRoom,...duels.values()])room.match.history.finish(now)
  const pending=[...finished.values()].map(item=>item.prizes)
  await Promise.all([publicRoom.match.publicCoins?.flush(),grid.close(),...pending])
 }
 return {clients,online,publicRoom,duels,queue,grid,duelSeat,admission,enter,tick,updateAvatar,close}
}
