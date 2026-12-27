export function createBarMicrophone(change){
 let pending=null,local=null
 function stop(reason=''){
  pending=null
  const stream=local
  local=null
  if(stream)for(const track of stream.getTracks())track.stop()
  change(null,false,reason)
 }
 async function toggle(){
  if(local||pending)return stop()
  const capture=navigator.mediaDevices
  if(!capture?.getUserMedia)return stop(globalThis.isSecureContext?
   'El navegador no permite usar el micrófono.':'Abre el juego con HTTPS para usar el micrófono.')
  const ticket=pending={}
  change(null,true,'')
  try{
   const stream=await capture.getUserMedia({video:false,audio:{
    channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true
   }})
   // El usuario puede haber salido (e incluso vuelto a entrar) mientras
   // el navegador esperaba el permiso. Nunca reactivar una petición vieja.
   if(ticket!==pending){
    for(const track of stream.getTracks())track.stop()
    return
   }
   pending=null
   local=stream
   if(document.hidden||!document.hasFocus())return stop()
   const track=stream.getAudioTracks()[0]
   const ended=()=>{if(local===stream)stop('El micrófono se ha desconectado.')}
   if(!track||track.readyState==='ended')return ended()
   track.addEventListener('ended',ended,{once:true})
   change(stream,false,'')
  }catch(error){
   if(ticket!==pending)return
   stop(error.name==='NotAllowedError'?'Permite el micrófono en los ajustes de este sitio y vuelve a intentarlo.':
    error.name==='NotFoundError'?'No hay ningún micrófono conectado.':'No se puede usar el micrófono. Comprueba si está ocupado.')
  }
 }
 // Una baja o un cambio de pestaña interrumpen la transmisión, pero no
 // cambian la elección del jugador ni piden otro permiso al volver.
 function suspend(){
  if(pending)stop()
  if(local)local.getAudioTracks()[0].enabled=false
 }
 function resume(){
  if(!local||document.hidden)return
  const track=local.getAudioTracks()[0]
  if(track.readyState==='ended')return stop('El micrófono se ha desconectado.')
  track.enabled=true
  change(local,false,'')
 }
 return {toggle,stop,suspend,resume,get pending(){return !!pending},get on(){return !!local}}
}
