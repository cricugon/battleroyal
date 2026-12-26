// Una sola pista de voz en cada sentido. La preferencia Opus se anuncia al
// otro extremo. El navegador conserva su propia descripción sin modificar.
const bitrate=24000
function voiceDescription({type,sdp}){
 const pt=/^a=rtpmap:(\d+) opus\//im.exec(sdp)?.[1]
 if(pt){
  const fmtp='a=fmtp:'+pt+' '
  const lines=sdp.split('\r\n'),i=lines.findIndex(line=>line.startsWith(fmtp))
  const options=i<0?[]:lines[i].slice(fmtp.length).split(';').filter(x=>!/^\s*(usedtx|stereo|maxaveragebitrate)=/i.test(x))
  options.push('usedtx=1','stereo=0','maxaveragebitrate='+bitrate)
  const at=i<0?lines.findIndex(line=>line.startsWith('a=rtpmap:'+pt+' '))+1:i
  lines.splice(at,i<0?0:1,fmtp+options.join(';'))
  sdp=lines.join('\r\n')
 }
 return {type,sdp}
}

export function createBarPeers({send,stream,remoteMic,disconnected}){
 const peers=new Map()
 let self,iceServers=[],local=null
 const active=p=>peers.get(p.id)===p
 function publish(p){
  const audio=p.mic&&p.connected?p.audio:null
  if(p.output!==audio){
   p.output=audio
   stream(p.id,audio)
  }
 }
 function close(p){
  clearTimeout(p.timer)
  p.timer=null
  const pc=p.pc
  p.pc=p.sender=p.audio=null
  p.connected=false
  p.queue=[]
  p.receiving=false
  if(pc){
   pc.ontrack=pc.onicecandidate=pc.onconnectionstatechange=null
   pc.close()
  }
  publish(p)
 }
 function remove(p){
  peers.delete(p.id)
  close(p)
  if(p.mic)remoteMic?.(p.id,false)
 }
 function clear(){
  for(const p of peers.values())remove(p)
  self=local=null
  iceServers=[]
 }
 // Un extremo inicia siempre. El otro espera la oferta aunque los dos
 // enciendan el micrófono en el mismo instante, evitando ofertas cruzadas.
 function start(p){
  if(typeof RTCPeerConnection!=='function'||!active(p)||p.pc||p.timer||p.failed||(!local&&!p.mic))return
  if(p.caller)negotiate(p)
  else p.timer=setTimeout(()=>retry(p),20000)
 }
 function retry(p,notify=true){
  if(!active(p)||p.failed)return
  close(p)
  if(notify)send({to:p.id,reset:true})
  if(!local&&!p.mic)return
  if(++p.failures>2){
   p.failed=true
   disconnected?.(p.id)
   return
  }
  p.timer=setTimeout(()=>{
   p.timer=null
   if(local)send({to:p.id,mic:true})
   start(p)
  },1000*p.failures)
 }
 function attach(p){
  const pc=p.pc
  p.sender.replaceTrack(local).catch(()=>{if(pc===p.pc)retry(p)})
 }
 function open(p){
  const pc=p.pc=new RTCPeerConnection({iceServers})
  clearTimeout(p.timer)
  p.timer=setTimeout(()=>retry(p),16000)
  pc.onicecandidate=({candidate})=>{
   if(p.pc===pc&&candidate?.candidate)send({to:p.id,candidate:candidate.toJSON()})
  }
  pc.ontrack=({track})=>{
   if(p.pc!==pc||track.kind!=='audio')return
   p.audio=new MediaStream([track])
   publish(p)
  }
  pc.onconnectionstatechange=()=>{
   if(p.pc!==pc)return
   const state=pc.connectionState
   if(state==='failed')return retry(p)
   if(state==='connected'){
    clearTimeout(p.timer)
    p.timer=null
    p.connected=true
    p.failures=0
    publish(p)
   }else if(state==='disconnected'){
    p.connected=false
    publish(p)
    clearTimeout(p.timer)
    p.timer=setTimeout(()=>retry(p),6000)
   }
  }
  return pc
 }
 // ICE puede llegar durante setRemoteDescription. Una dirección obsoleta
 // de un intento anterior no debe cerrar la conexión nueva.
 function add(pc,candidate){
  pc.addIceCandidate(candidate).catch(()=>{})
 }
 async function negotiate(p,description){
  let pc=p.pc
  try{
   pc??=open(p)
   if(description){
    p.receiving=true
    await pc.setRemoteDescription(description)
    if(p.pc!==pc)return
    for(const c of p.queue)add(pc,c)
    p.queue=[]
   }
   if(!description){
    pc.addTransceiver('audio',{direction:'sendrecv'})
   }else if(description.type==='offer'){
    pc.getTransceivers()[0].direction='sendrecv'
   }
   if(description?.type!=='answer'){
    const sdp=description?await pc.createAnswer():await pc.createOffer()
    if(p.pc!==pc)return
    await pc.setLocalDescription(sdp)
    if(p.pc!==pc)return
    send({to:p.id,description:voiceDescription(pc.localDescription)})
   }
   if(!description)return
   const sender=p.sender=pc.getTransceivers()[0].sender
   attach(p)
   // Algunos navegadores solo admiten el límite anunciado en SDP.
   const opts=sender.getParameters?.()
   if(opts?.encodings?.length){
    opts.encodings[0].maxBitrate=bitrate
    sender.setParameters(opts).catch(()=>{})
   }
  }catch{
   if(p.pc===pc)retry(p)
  }
 }
 function receive({from,description,candidate,mic,reset}){
  const p=peers.get(from)
  if(!p)return
  if(typeof mic==='boolean'){
   if(p.mic===mic)return
   p.mic=mic
   remoteMic?.(from,mic)
   publish(p)
   if(mic){
    if(p.failed){p.failed=false;p.failures=0}
    start(p)
   }
  }else if(reset){
   if(p.pc)retry(p,false)
  }else if(candidate){
   if(p.pc?.remoteDescription)add(p.pc,candidate)
   else if(p.queue.length<32)p.queue.push(candidate)
  }else if(description&&typeof RTCPeerConnection==='function'&&!p.failed&&!p.receiving&&(local||p.mic)){
   const expected=p.caller?'answer':'offer'
   if(description.type!==expected||!!p.pc!==p.caller)return
   negotiate(p,description)
  }
 }
 function sync(selfId,peerIds,servers){
  if(self&&self!==selfId)clear()
  self=selfId
  if(servers)iceServers=servers
  const next=new Set(peerIds)
  for(const p of peers.values())if(!next.has(p.id))remove(p)
  for(const id of next){
   if(id===self||peers.has(id))continue
   const p={id,caller:self<id,pc:null,queue:[],failures:0,mic:false,audio:null,output:null}
   peers.set(id,p)
   if(local)send({to:id,mic:true})
   start(p)
  }
 }
 function mic(media){
  const track=media?.getAudioTracks()[0]??null
  if(track===local)return
  local=track
  for(const p of peers.values()){
   send({to:p.id,mic:!!local})
   if(p.sender)attach(p)
   else{
    if(p.failed){p.failed=false;p.failures=0}
    start(p)
   }
  }
 }
 return {sync,mic,receive,clear}
}
