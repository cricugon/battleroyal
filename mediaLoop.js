// Las sesiones largas se leen por tramos sin guardar todo el PCM en memoria.
// Solo las emisiones con reloj compartido necesitan una duración común.
export function mediaLoop(ctx,bus,url,{level=1,now,periodMs,onState}){
 const player=new Audio(),volume=ctx.createGain()
 player.preload='none'
 player.loop=true
 volume.gain.value=0
 ctx.createMediaElementSource(player).connect(volume)
 volume.connect(bus)
 let wanted=false,timer,position=0,nextCheck=0,firstPlay=false
 const fade=value=>volume.gain.setTargetAtTime(value,ctx.currentTime,value ? .34 : .105)
 // La emisora avanza aunque no quede nadie dentro. El murmullo del
 // salón sí puede continuar desde el punto en que se dejó de oír.
 function tune(){
  if(!now||!wanted||player.seeking)return
  const target=now()%periodMs,diff=Math.abs(target-player.currentTime*1000)
  if(Math.min(diff,periodMs-diff)>450)player.currentTime=target/1000
  nextCheck=ctx.currentTime+8
 }
 if(now){
  player.onloadedmetadata=tune
  player.ontimeupdate=()=>{
   if(ctx.currentTime>=nextCheck&&!player.paused&&player.readyState>=2)tune()
  }
 }
 player.onplaying=()=>{
  if(!wanted)return
  // Un salto de posición puede emitir otro «playing». Con una red lenta
  // hay que dejar sonar el tramo antes de volver a corregir el desfase.
  if(firstPlay||ctx.currentTime>=nextCheck)tune()
  firstPlay=false
  onState?.('playing')
  fade(level)
 }
 function unbind(){
  document.removeEventListener('pointerup',play)
  document.removeEventListener('keydown',play)
 }
 function fail(){
  if(!wanted)return
  unbind()
  wanted=false
  pause()
  onState?.('error')
 }
 if(onState)player.onerror=fail
 function play(){
  unbind()
  if(!wanted)return
  firstPlay=true
  player.play().catch(error=>{
   // En móvil el primer play puede requerir otro gesto después de entrar.
   if(!wanted||error.name==='AbortError')return
   if(error.name==='NotAllowedError'){
    document.addEventListener('pointerup',play)
    document.addEventListener('keydown',play)
   }else if(onState)fail()
  })
 }
 function pause(){
  timer=null
  player.pause()
  // Detener también la precarga del navegador cuando deja de oírse.
  if(!url.startsWith('data:')&&player.hasAttribute('src')){
   if(!now&&player.readyState)position=player.currentTime
   player.removeAttribute('src')
   player.load()
  }
 }
 return (on,immediate)=>{
  if(on===wanted&&!(immediate&&timer))return
  wanted=on
  clearTimeout(timer)
  timer=null
  if(on){
   if(!player.hasAttribute('src')){
    player.src=url
    // Pedir directamente el tramo que suena, incluso antes de recibir
    // los metadatos. Al iniciar la reproducción se compensa la espera.
    player.currentTime=now?now()%periodMs/1000:position
   }else{
    tune()
   }
   if(player.paused)play()
   else {onState?.('playing');fade(level)}
  }else{
   unbind()
   onState?.('off')
   fade(0)
   if(immediate||player.paused)pause()
   else timer=setTimeout(pause,600)
  }
 }
}
