import {showPersonalInvite,clearPersonalInvites,removePersonalInvite} from './personalInvite.js'

// Ni los invitados ni la copia descargada abren este canal. La sesión de
// partida viaja en la URL y la cookie de autenticación solo en la cabecera.
export function createActivityInbox(host=window,show=showPersonalInvite){
 let source,session
 function close(){
  if(!source)return
  source.close()
  source=null
  clearPersonalInvites()
 }
 function open(id){
  if(!id||!host.EventSource||host.location?.protocol==='file:')return
  if(source&&session===id&&source.readyState!==2)return
  close()
  try{
   const next=new host.EventSource('/api/activity/inbox?session='+encodeURIComponent(id))
   source=next
   session=id
   next.onmessage=e=>{
    if(source!==next)return
    const offer=JSON.parse(e.data)
    if(offer.withdraw)removePersonalInvite(offer.withdraw)
    else show(offer)
   }
   next.addEventListener('stop',()=>{if(source===next)close()})
  }catch{close()} // Un fallo de red no impide jugar.
 }
 return {open,close}
}

// El servidor ya registra la tanda al iniciarla o al pulsar Meta. Al
// reanudarla esperamos la confirmación del latido antes de volver a escuchar.
export function createKartPresence(session,signal,host=window){
 const inbox=createActivityInbox(host)
 let seq=0,timer,closed=false
 function presence(active){
  const id=session,number=++seq
  host.fetch('/api/kart',{method:'POST',keepalive:!active,
   headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'presence',session,seq:number,active})
  }).then(r=>{
   if(number!==seq||session!==id||!active)return
   if(r.ok)inbox.open(session)
   else if(r.status===401)inbox.close()
  }).catch(()=>{})
 }
 function pause(){
  if(timer==null)return
  host.clearInterval(timer)
  timer=null
  inbox.close()
  presence(false)
 }
 function resume(registered=false){
  if(timer!=null||closed||host.document.hidden)return
  if(registered)inbox.open(session)
  else presence(true)
  timer=host.setInterval(()=>presence(true),15000)
 }
 function reset(id){
  session=id
  if(closed||host.document.hidden)presence(false)
  else if(timer!=null)inbox.open(session)
  else resume(true)
 }
 function close(){closed=true;pause()}
 host.document.addEventListener('visibilitychange',()=>host.document.hidden?pause():resume(),{signal})
 host.addEventListener('pagehide',pause,{signal})
 host.addEventListener('pageshow',e=>{if(e.persisted)resume()},{signal})
 signal.addEventListener('abort',close)
 reset(session)
 return {reset,close}
}
