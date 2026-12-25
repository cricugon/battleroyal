import {tuneRadio} from './carSound.js'
import {PERFORMANCE_AT,OUTRO_SECONDS} from './shared/fiesta.js'

// Una sola toma por escena. El servidor y la partida individual ya marcan
// la hora de entrega, por lo que no hace falta enviar eventos de sonido.
export function createFiestaAudio(ctx,buses,url,{at=PERFORMANCE_AT,end=OUTRO_SECONDS,gain=2}={}){
 const track={url}
 let source,start
 function stop(){
  if(!source)return
  source.stop()
  source=null
  buses.guitar.gain.setTargetAtTime(1,ctx.currentTime,.25)
 }
 return function cue(age,preload=false){
  if((preload||age!=null)&&!track.buffer)tuneRadio(ctx,track)
  if(age==null||age>=end||!track.buffer)return stop()
  const t=ctx.currentTime,elapsed=age-at
  // Programar el inicio durante la descarga, incluso con pocos fotogramas.
  // Al reanudar una sesión en línea el reloj puede haber avanzado.
  if(source&&Math.abs(t-start-elapsed)<.6)return
  stop()
  if(elapsed>=track.buffer.duration)return
  const offset=elapsed>.5?elapsed:0
  const when=t+Math.max(0,-elapsed)
  start=when-offset
  source=ctx.createBufferSource()
  source.buffer=track.buffer
  const volume=ctx.createGain()
  volume.gain.value=gain
  source.connect(volume).connect(buses.radio)
  buses.guitar.gain.setTargetAtTime(0,t,.15)
  source.start(when,offset)
 }
}
