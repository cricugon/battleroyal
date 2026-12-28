import {detectDevice} from './device.js'

// La ficha pública nunca incluye posición, inventario ni datos de sesión.
// Los equipos se muestran solo en el marcador propio de cada duelo.
export function rosterPlayer(p,mode){
 const {id,name,device,joinedAt,avatar,kills,deaths}=p
 return {id,name,level:p.level??1,device,joinedAt,memberSince:p.memberSince??null,
  ...(mode?{mode}:p.team&&{team:p.team}),...(avatar&&{avatar}),
  kills,deaths,totalKills:p.priorKills+kills,totalDeaths:p.priorDeaths+deaths}
}

function profile(user,device,joinedAt,mode){
 const {id,name,level,memberSince,avatar,kills=0,deaths=0}=user
 return rosterPlayer({id,name,level,device,joinedAt,memberSince,avatar,
  kills:0,deaths:0,priorKills:kills,priorDeaths:deaths},mode)
}

function activity({room,player,racing,race}){
 if(racing)return race?'Carrera de karts':'Cola de karts'
 if(!room)return 'Cola de duelo'
 if(room.id)return 'Duelo por equipos'
 const {board}=room.match
 if(player.boardSeat!=null&&board.queue.includes(player.boardSeat)){
  const game=board.game==='brisca'?'Brisca':'Dominó'
  if(board.phase==='lobby')return 'Cola de '+game.toLowerCase()
  if(board.phase!=='finished')return game
 }
 return 'Todos contra todos'
}

export class OnlineRoster{
 constructor(clients){
  this.clients=clients
  this.individual=new Map()
  this.trials=new Map()
  this.nextSync=0
 }
 // Individual y Contrarreloj solo usan HTTP. Su actividad caduca aunque
 // se pierda el mensaje de salida al cerrar una pestaña.
 heartbeat({user,headers,key,session,mode,now,ttl}){
  // Puede haber varias pestañas de Individual. En cambio, al volver a
  // la meta la nueva tanda sustituye a la anterior para toda la cuenta.
  const solo=mode==='Individual',entries=solo?this.individual:this.trials
  const id=solo?user.id+':'+session:user.id,prev=entries.get(id)
  if(!ttl){
   if(prev?.session===session)entries.delete(id)
   return
  }
  const joinedAt=prev?.session===session?prev.player.joinedAt:now
  const player=profile(user,detectDevice(headers),joinedAt,mode)
  entries.set(id,{player,key,session,until:now+ttl})
 }
 revoke(key){
  for(const entries of [this.individual,this.trials]){
   for(const [id,entry] of entries)if(entry.key===key)entries.delete(id)
  }
 }
 members(now=Date.now()){
  // En caso de coincidencia prevalece la conexión multijugador. Una
  // reserva durante la recarga conserva su plaza, pero no su conexión.
  const live=new Map()
  for(const entries of [this.individual,this.trials]){
   for(const {player,until} of entries.values())if(until>now)live.set(player.id,{row:player})
  }
  for(const [id,socket] of this.clients)if(socket.connected)live.set(id,{socket})
  return live
 }
 snapshot(now=Date.now()){
  const players=[]
  for(const {row,socket} of this.members(now).values()){
   if(row){players.push(row);continue}
   const {player,user,device,joinedAt}=socket.data,mode=activity(socket.data)
   players.push(player?rosterPlayer(player,mode):profile(user,device,joinedAt,mode))
  }
  return {serverTime:now,players}
 }
 sync(room,now){
  const version=room.match.rosterVersion
  if(now<this.nextSync&&version===this.version)return
  this.nextSync=now+250
  for(const entries of [this.individual,this.trials]){
   for(const [id,entry] of entries)if(entry.until<=now)entries.delete(id)
  }
  const changed=version!==this.version
  this.version=version
  if(!room.sockets.size)return
  const data=this.snapshot(now),key=JSON.stringify(data.players)
  // También reenviar en una reconexión con los mismos datos de perfil.
  if(changed||this.last!==key)room.emit('roster',data)
  this.last=key
 }
}
