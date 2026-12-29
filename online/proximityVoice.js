import {createBarPeers} from './barPeers.js'
import {captureVoice,decodeVoice} from './barVoiceCodec.js'
import {barVoiceOutput,isMuted} from '../audioMix.js'
import {inVoiceRange} from '../shared/voiceRange.js'

// WebRTC siempre tiene prioridad. Un oyente sin señal puede pedir respaldo
// solo para su dirección de la conversación. Los demás siguen por WebRTC.
export function createProximityVoice(socket,p,mix,error){
 const nearby=new Map()
 let local,stopCapture
 function send(packet){
  if(socket.connected)socket.emit('barSignal',packet)
 }
 function capture(){
  if(!local||![...nearby.values()].some(n=>n.listener)){
   stopCapture?.()
   stopCapture=null
   return
  }
  const output=barVoiceOutput()
  if(stopCapture||!output)return
  stopCapture=captureVoice(output.ctx,local,bytes=>{
   if(socket.connected&&!(socket.io?.engine?.writeBuffer?.length>4))socket.emit('voiceFrame',bytes)
  },()=>error('No se pudo enviar la voz de respaldo. Vuelve a activar el micro.'))
 }
 function backup(id,n,on){
  if(n.backup===on)return
  n.backup=on
  n.deadline=0
  send({to:id,backup:on})
  mix.stream(id,on?null:n.media)
 }
 const direct=createBarPeers({
  send,
  stream(id,media){
   const n=nearby.get(id)
   if(!n)return
   n.media=media
   if(n.backup){
    if(media)backup(id,n,false)
   }else mix.stream(id,media)
   if(!media)n.since=performance.now()
  },
  remoteMic(id,on){
   const n=nearby.get(id)
   if(!n)return
   n.mic=on
   n.since=performance.now()
   n.deadline=n.received=0
   if(!on){
    n.backup=false
    mix.stream(id,null)
   }
  }
 })
 function sync(data){
  for(const [id,n] of nearby)if(!data.peers.includes(id)){
   nearby.delete(id)
   mix.stream(id,null)
   if(n.listener)capture()
  }
  for(const id of data.peers)if(!nearby.has(id))nearby.set(id,{heard:0,pulse:0,ack:0,received:0,backup:false})
  direct.sync(p.id,data.peers,data.iceServers)
 }
 function mic(stream){
  local=stream
  for(const n of nearby.values()){
   n.heard=n.pulse=n.lastSpoke=0
   if(!local)n.listener=false
  }
  direct.mic(stream)
  mix.stream(p.id,stream,true)
  capture()
 }
 function tick(players,muted,level,channel){
  mix.tick(players,muted,level,channel)
  if(!nearby.size)return
  const now=performance.now(),output=barVoiceOutput()
  const listen=level&&!isMuted()&&output?.ctx.state==='running'
  const speaking=local&&p.barSpeakers.has(p.id)
  for(const [id,n] of nearby){
   if(speaking){
    n.lastSpoke=now
    if(now>=n.pulse){
     n.pulse=now+2200
     send({to:id,pulse:true})
    }
   }
   if(!n.mic)continue
   n.audible=!!(listen&&!muted.has(id)&&players.some(q=>q.id===id&&inVoiceRange(p,q,channel,channel)))
   if(!n.audible){
    if(n.backup)backup(id,n,false)
    n.deadline=0
    continue
   }
   if(p.barSpeakers.has(id)){
    n.received=now
    n.deadline=0
    if(now>=n.ack){
     n.ack=now+1800
     send({to:id,heard:true})
    }
   }else if(!n.backup&&((!n.media&&now-n.since>2700)||(n.deadline&&now>=n.deadline))){
    backup(id,n,true)
   }
  }
 }
 socket.on('barSignal',packet=>{
  const {from,backup,heard,pulse}=packet,n=nearby.get(from)
  if(!n)return
  if(backup!=null){
   n.listener=!!(local&&backup)
   capture()
  }else if(heard){
   if(local)n.heard=performance.now()
  }else if(pulse){
   // La conexión puede figurar como abierta y aun así entregar silencio.
   // Esta pista de actividad no enciende el indicador del oyente.
   const now=performance.now()
   if(n.mic&&!n.backup&&!n.deadline&&(!n.received||now-n.received>900))n.deadline=now+1300
  }else direct.receive(packet)
 })
 socket.on('voiceFrame',(id,bytes)=>{
  const n=nearby.get(id)
  if(!n?.backup||!n.mic||!n.audible)return
  const samples=decodeVoice(bytes)
  if(samples)mix.frame(id,samples)
 })
 function clear(){
  local=null
  stopCapture?.()
  stopCapture=null
  nearby.clear()
  direct.clear()
  mix.clear()
 }
 return {nearby,mic,sync,tick,clear}
}
