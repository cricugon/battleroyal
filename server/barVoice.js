import {createHmac} from 'node:crypto'
import {insideBar} from '../shared/barNuevo.js'

// Los navegadores intercambian el sonido. Solo viajan por la sala el
// listado de interlocutores y los datos para abrir cada conexión de voz.
const urls=(list,pattern)=>list?.split(',').map(s=>s.trim()).filter(s=>pattern.test(s))??[]
const renewAfter=55*60*1000
function iceConfig(env){
 const stun=urls(env.BAR_STUN_URLS??'stun:stun.l.google.com:19302',/^stun:[^\s/?@]+$/)
 const turn=urls(env.BAR_TURN_URLS,/^turns?:[^\s/?@]+(?:\?transport=(?:tcp|udp))?$/)
 const secret=env.BAR_TURN_SECRET
 return (id,now)=>{
  const servers=stun.length?[{urls:stun}]:[]
  if(turn.length){
   // TURN REST (coturn). Cada jugador recibe una clave temporal, nunca
   // el secreto de firma del servidor. Se renueva en visitas largas.
   const username=secret?Math.floor(now/1000)+3600+':'+id:env.BAR_TURN_USERNAME
   const credential=secret?createHmac('sha1',secret).update(username).digest('base64'):env.BAR_TURN_CREDENTIAL
   if(username&&credential)servers.push({urls:turn,username,credential})
  }
  return servers
 }
}

function eligible(socket){
 const {player:p,background}=socket.data
 return socket.connected&&!background&&p?.connected&&p.barAccess===true&&!p.bot&&!p.team&&!p.dead&&!p.cinematic&&insideBar(p)
}

// Construir un mensaje nuevo sin aceptar un remitente, pistas de vídeo,
// canales de datos ni campos auxiliares enviados por el cliente.
function signal(v){
 if(Object.keys(v).length!==2)return
 if(typeof v.mic==='boolean')return {mic:v.mic}
 if(v.reset===true)return {reset:true}
 if(v.description){
  const {type,sdp}=v.description
  if(type!=='offer'&&type!=='answer')return
  if(typeof sdp!=='string'||Buffer.byteLength(sdp)>6144||!/^v=0\r?\n/.test(sdp)||
   !/^m=audio /m.test(sdp)||sdp.match(/^m=/gm).length!==1)return
  return {description:{type,sdp}}
 }
 if(v.candidate===null)return {candidate:null}
 if(v.candidate){
  const {candidate,sdpMid,sdpMLineIndex,usernameFragment}=v.candidate
  if(typeof candidate!=='string'||candidate.length>1024||candidate&&!/^candidate:[^\r\n]+$/.test(candidate))return
  if(sdpMLineIndex!=null&&sdpMLineIndex!==0)return
  if(sdpMid!=null&&(typeof sdpMid!=='string'||sdpMid.length>64))return
  if(usernameFragment!=null&&(typeof usernameFragment!=='string'||usernameFragment.length>256))return
  return {candidate:{candidate,sdpMid,sdpMLineIndex,usernameFragment}}
 }
}

export class BarVoice{
 constructor(sockets,env=process.env){
  this.sockets=sockets
  this.ice=iceConfig(env)
  this.members=new Map()
  this.refreshInterval=env.BAR_TURN_SECRET&&env.BAR_TURN_URLS?renewAfter:Infinity
  this.renew=Infinity
  this.changed=false
 }
 leave(socket){
  const id=socket.data.player?.id
  if(this.members.get(id)?.socket!==socket)return
  this.members.delete(id)
  if(socket.connected)socket.emit('barVoice',{inside:false})
  for(const other of this.members.values())other.limits.delete(id)
  this.changed=true
 }
 sync(now){
  for(const [id,member] of this.members){
   if(this.sockets.get(id)!==member.socket||!eligible(member.socket))this.leave(member.socket)
  }
  // Anunciar las bajas antes de reutilizar un id tras cambiar de equipo
  // o de pestaña. Los demás cierran la conexión con el dispositivo viejo.
  if(this.changed)this.announce(now)
  for(const [id,socket] of this.sockets){
   if(!this.members.has(id)&&eligible(socket)){
    this.members.set(id,{socket,limits:new Map(),renew:0})
    this.changed=true
   }
  }
  if(this.changed||now>=this.renew)this.announce(now)
 }
 announce(now){
  const ids=[...this.members.keys()]
  this.renew=Infinity
  for(const [id,member] of this.members){
   const refresh=now>=member.renew
   if(refresh)member.renew=now+this.refreshInterval
   this.renew=Math.min(this.renew,member.renew)
   if(this.changed||refresh)member.socket.emit('barVoice',{inside:true,peers:ids.filter(i=>i!==id),
    ...(refresh&&{iceServers:this.ice(id,now)})})
  }
  this.changed=false
 }
 relay(socket,v,now){
  const from=socket.data.player.id,to=v?.to
  const source=this.members.get(from),target=this.members.get(to)
  if(!target||target===source||source?.socket!==socket||this.sockets.get(from)!==socket||
   this.sockets.get(to)!==target.socket||!eligible(socket)||!eligible(target.socket))return
  const data=signal(v)
  if(!data)return
  // Cada pareja tiene su propio presupuesto para la negociación inicial
  // y el goteo de candidatos ICE, sin saturar a otro jugador con reinicios.
  const cost=data.description||data.reset?2400:300
  const due=Math.max(source.limits.get(to)??0,now)+cost
  if(due>now+12000)return
  source.limits.set(to,due)
  target.socket.emit('barSignal',{from,...data})
 }
}
