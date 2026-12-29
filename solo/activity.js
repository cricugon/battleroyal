import {createActivityInbox} from '../online/activityInbox.js'

// Solo se instala tras identificar la cuenta en /api/me. El archivo descargado
// y las partidas de invitados conservan únicamente sus marcas locales.
export function createSoloActivity(userId,host=window){
 const inbox=createActivityInbox(host)
 let id,seq,timer,attempt,disabled=!userId||host.location?.protocol==='file:'
 function send(event,extra){
  if(disabled||!id)return
  const session=id,number=++seq
  const body=JSON.stringify({userId,id,seq:number,event,...extra})
  host.fetch('/api/solo/activity',{
   method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true
  }).then(r=>{
   // Otra pestaña puede haber cambiado la cuenta durante esta partida.
   if(r.status===401||r.status===403){
    disabled=true
    stop()
   }else if(r.status===204&&timer!=null&&id===session&&number===seq)inbox.open(session)
  }).catch(()=>{}) // La simulación y el historial local no requieren red.
 }
 function stop(){
  inbox.close()
  host.clearInterval(timer)
  timer=null
 }
 function play(){
  if(disabled||timer!=null)return
  if(!id){
   id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
   seq=0
  }
  send('play')
  timer=host.setInterval(()=>send('tick'),60000)
 }
 function pause(){
  if(timer==null)return
  stop()
  send('pause')
 }
 function finish(){
  stop()
  send('finish')
  id=null
 }
 host.addEventListener('pagehide',e=>e.persisted?pause():finish())
 return {play,pause,finish,
  begin(kind){send('mission',{kind});attempt=seq},
  async fine(){
   const response=await host.fetch('/api/solo/activity/fine',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id,userId,attempt}),signal:AbortSignal.timeout(10000)
   })
   if(response.ok)return response.json()
   return {error:'connection'}
  },
  complete:(kind,elapsed)=>send('complete',{kind,elapsed})
 }
}
