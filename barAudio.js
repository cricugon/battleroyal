// Duración común de bar-pop.mp3 en ms. El redondeo de cada decodificador
// no debe acumularse desde el origen del reloj de las radios.
const sessionMs=2741499

// La sesión ocuparía cerca de 1 GB decodificada en un AudioBuffer.
// Los reproductores nativos leen por tramos y usan el mezclador del juego.
function loop(ctx,bus,url,level,now){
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
  const target=now()%sessionMs,diff=Math.abs(target-player.currentTime*1000)
  if(Math.min(diff,sessionMs-diff)>450)player.currentTime=target/1000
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
  fade(level)
 }
 function unbind(){
  document.removeEventListener('pointerup',play)
  document.removeEventListener('keydown',play)
 }
 function play(){
  unbind()
  if(!wanted)return
  firstPlay=true
  player.play().catch(error=>{
   // En móvil el primer play puede requerir otro gesto después de entrar.
   if(wanted&&error.name==='NotAllowedError'){
    document.addEventListener('pointerup',play)
    document.addEventListener('keydown',play)
   }
  })
 }
 function pause(){
  timer=null
  player.pause()
  // Detener también la precarga del navegador al abandonar el salón.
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
    player.currentTime=now?now()%sessionMs/1000:position
   }else{
    tune()
   }
   if(player.paused)play()
   else fade(level)
  }else{
   unbind()
   fade(0)
   if(immediate||player.paused)pause()
   else timer=setTimeout(pause,600)
  }
 }
}

export function createBarAudio(ctx,buses,tracks,now=Date.now){
 // Con los ajustes por defecto las voces quedan unos 6 dB por debajo del pop.
 const levels={radio:.31,ambience:.11},playing={}
 let inRoom=false
 return function update(inside,muted,immediate=false){
  if(inside!==inRoom){
   inRoom=inside
   buses.guitar.gain.setTargetAtTime(inside?0:1,ctx.currentTime,.25)
  }
  for(const key of ['radio','ambience']){
   const on=inside&&!muted(key)
   const output=key==='radio'?buses.barMusic:buses.ambience
   if(on)playing[key]??=loop(ctx,output,tracks[key],levels[key],key==='radio'?now:null)
   playing[key]?.(on,immediate)
  }
 }
}
