// La sesión ocuparía cerca de 1 GB decodificada en un AudioBuffer.
// Los reproductores nativos leen por tramos y usan el mezclador del juego.
function loop(ctx,bus,url,level){
 const player=new Audio(),volume=ctx.createGain()
 player.preload='none'
 player.loop=true
 volume.gain.value=0
 ctx.createMediaElementSource(player).connect(volume)
 volume.connect(bus)
 let wanted=false,timer,position=0
 const fade=value=>volume.gain.setTargetAtTime(value,ctx.currentTime,value ? .34 : .105)
 player.onplaying=()=>{if(wanted)fade(level)}
 function unbind(){
  document.removeEventListener('pointerup',play)
  document.removeEventListener('keydown',play)
 }
 function play(){
  unbind()
  if(!wanted)return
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
   if(player.readyState)position=player.currentTime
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
    if(position)player.currentTime=position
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

export function createBarAudio(ctx,buses,tracks){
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
   if(on)playing[key]??=loop(ctx,buses[key],tracks[key],levels[key])
   playing[key]?.(on,immediate)
  }
 }
}
