import {createRestartBanner} from './restartBanner.js'

// La portada y las partidas multijugador comparten el mismo documento.
// Individual abre su propio canal solo cuando se sirve desde la web.
export function watchRestartNotice(){
 if(!['https:','http:'].includes(location.protocol))return
 const banner=createRestartBanner()
 const url='/api/restart-notice'
 let stream,timer,request
 function stopPolling(){
  clearInterval(timer)
  timer=null
  request?.abort()
  request=null
 }
 async function refresh(){
  if(request)return
  const controller=request=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),6000)
  try{
   const res=await fetch(url,{cache:'no-store',signal:controller.signal})
   if(!res.ok)return
   const {active}=await res.json()
   if(request===controller&&typeof active==='boolean')banner.set(active)
  }catch{
   // Un corte de red no equivale a retirar el aviso.
  }finally{
   clearTimeout(timeout)
   if(request===controller)request=null
  }
 }
 function fallback(){
  if(timer)return
  timer=setInterval(refresh,5000)
  refresh()
 }
 function connect(){
  if(stream||timer)return
  if(!window.EventSource)return fallback()
  stream=new EventSource(url+'/events')
  stream.onmessage=event=>{
   stopPolling()
   banner.set(JSON.parse(event.data).active)
  }
  stream.onerror=fallback
 }
 function disconnect(){
  stream?.close()
  stream=null
  stopPolling()
 }
 window.addEventListener('pagehide',disconnect)
 window.addEventListener('pageshow',connect)
 connect()
}
