import {createHmac} from 'node:crypto'
import {inVoiceRange} from '../shared/voiceRange.js'
import {voiceZone} from '../shared/voiceZones.js'

// Primero se intenta conectar a los navegadores. Solo si un oyente del canal
// lo solicita se reenvían tramas de voz, sin almacenarlas ni decodificarlas.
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

// Construir un mensaje nuevo sin aceptar un remitente, pistas de vídeo,
// canales de datos ni campos auxiliares enviados por el cliente.
function signal(v){
 if(Object.keys(v).length!==2)return
 if(typeof v.mic==='boolean')return {mic:v.mic}
 if(typeof v.backup==='boolean')return {backup:v.backup}
 if(v.pulse===true)return {pulse:true}
 if(v.heard===true)return {heard:true}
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

function unlink(member,id){
 member.peers.delete(id)
 member.limits.delete(id)
 member.sending.delete(id)
 member.listeners.delete(id)
 member.changed=true
}

// Hay una instancia por partida. Los equipos comparten la voz de su duelo.
export class BarVoice{
 constructor(sockets,env=process.env,mode='public'){
  this.sockets=sockets
  this.channel=mode==='duel'||mode==='race'?mode:undefined
  this.ice=iceConfig(env)
  this.members=new Map()
  this.refreshInterval=env.BAR_TURN_SECRET&&env.BAR_TURN_URLS?renewAfter:Infinity
 }
 id(socket){
  return this.channel==='race'?socket.data.user.id:socket.data.player?.id
 }
 eligible(socket){
  const {player:p,background,driver}=socket.data
  if(!socket.connected||background)return false
  if(this.channel==='race')return !!driver&&!driver.left
  return p?.connected&&!p.bot&&(!p.dead||this.channel==='duel')
 }
 leave(socket){
  const id=this.id(socket)
  if(this.members.get(id)?.socket!==socket)return
  this.members.delete(id)
  if(socket.connected)socket.emit('voiceRange',{inside:false})
  for(const other of this.members.values())if(other.peers.has(id))unlink(other,id)
 }
 sync(now){
  for(const [id,m] of this.members){
   if(this.sockets.get(id)!==m.socket||!this.eligible(m.socket))this.leave(m.socket)
  }
  // Anunciar las bajas antes de reutilizar un id tras cambiar de dispositivo.
  for(const [id,m] of this.members)if(m.changed)this.announce(id,m,now)
  for(const [id,socket] of this.sockets){
   if(!this.members.has(id)&&this.eligible(socket)){
    this.members.set(id,{socket,limits:new Map(),peers:new Set(),sending:new Set(),listeners:new Set(),renew:0,next:0})
   }
  }
  // Calcular el paraje una vez por jugador, en vez de por cada pareja.
  for(const m of this.members.values())m.zone=this.channel??voiceZone(m.socket.data.player)
  for(const [id,m] of this.members){
   for(const [other,n] of this.members){
    if(id===other)continue
    const known=m.peers.has(other)
    const near=inVoiceRange(m.socket.data.player,n.socket.data.player,m.zone,n.zone)
    if(known&&!near)unlink(m,other)
    if(!known&&near){
     m.peers.add(other)
     m.changed=true
    }
   }
   if(m.changed||now>=m.renew)this.announce(id,m,now)
  }
 }
 announce(id,m,now){
  const refresh=now>=m.renew
  if(refresh)m.renew=now+this.refreshInterval
  m.socket.emit('voiceRange',{inside:true,peers:[...m.peers],...(refresh&&{iceServers:this.ice(id,now)})})
  m.changed=false
 }
 pair(source,id){
  const target=this.members.get(id)
  // Un viaje puede haber cambiado la zona desde la última sincronización.
  if(source.peers.has(id)&&target&&this.sockets.get(id)===target.socket&&this.eligible(target.socket)&&
     inVoiceRange(source.socket.data.player,target.socket.data.player,this.channel,this.channel))return target
 }
 relay(socket,v,now){
  const from=this.id(socket),to=v?.to
  const source=this.members.get(from)
  if(source?.socket!==socket||this.sockets.get(from)!==socket||!this.eligible(socket))return
  const target=this.pair(source,to)
  if(!target)return
  const data=signal(v)
  if(!data)return
  // Cada pareja tiene su propio presupuesto para la negociación inicial
  // y el goteo de candidatos ICE, sin saturar a otro jugador con reinicios.
  const cost=data.description||data.reset?2400:300
  const due=Math.max(source.limits.get(to)??0,now)+cost
  if(due>now+12000)return
  source.limits.set(to,due)
  if(data.mic===true)source.sending.add(to)
  if(data.mic===false){
   source.sending.delete(to)
   source.listeners.delete(to)
  }
  if(data.pulse&&!source.sending.has(to))return
  if(data.heard||data.backup!=null){
   if(!target.sending.has(from))return
   if(data.backup===true)target.listeners.add(from)
   if(data.backup===false)target.listeners.delete(from)
  }
  target.socket.emit('barSignal',{from,...data})
 }
 frame(socket,bytes,now){
  const from=this.id(socket),source=this.members.get(from)
  if(source?.socket!==socket||!source.listeners.size||this.sockets.get(from)!==socket||!this.eligible(socket))return
  // 60 ms de voz mono a 12 kHz (IMA ADPCM). Dejar margen para cuatro
  // bloques juntos por irregularidades de red, sin acumular una cola.
  if(!Buffer.isBuffer(bytes)||bytes.length!==364||bytes[2]>88||bytes[3]!==0||source.next>now+180)return
  source.next=Math.max(source.next,now)+60
  for(const id of source.listeners){
   const peer=this.pair(source,id)?.socket
   if(!peer||peer.conn?.writeBuffer?.length>4)continue
   peer.emit('voiceFrame',from,bytes)
  }
 }
}
