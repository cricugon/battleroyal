import {tuneRadio} from './carSound.js'
import {PERFORMANCE_AT,OUTRO_SECONDS} from './shared/fiesta.js'
import {partySeconds} from './shared/corderoStory.js'

// La Amapola en Robledo. Segundos de la toma y refuerzo en dB mientras
// canta el público. Las dos frases que ya sobresalen necesitan menos.
export const charangaMix={
 at:0,end:partySeconds,gain:.32,
 boost:[
  [31.45,0],[31.85,9.5],[41.9,9.5],[42.8,8],
  [49.1,8],[49.72,3.5],[50.75,3.5],[52.3,5.5],[53.9,5.5],
  [54.7,9],[57.9,9],[58.5,5],[59.25,5],[60,8],
  [72.5,8],[72.91,0]
 ]
}

// Programar las rampas en el reloj del audio una sola vez. Si se reanuda
// en mitad de una rampa, empezar por el nivel que corresponde a ese instante.
function scheduleBoost(param,gain,boost,when,offset){
 let prev=0,db=0
 for(const [second,next] of boost){
  if(second>offset){
   if(prev<=offset){
    const level=db+(next-db)*(offset-prev)/(second-prev)
    param.setValueAtTime(gain*10**(level/20),when)
   }
   param.exponentialRampToValueAtTime(gain*10**(next/20),when+(second-offset))
  }
  prev=second
  db=next
 }
}

// Una sola toma por escena. El servidor y la partida individual ya marcan
// la hora de entrega, por lo que no hace falta enviar eventos de sonido.
export function createFiestaAudio(ctx,buses,url,{at=PERFORMANCE_AT,end=OUTRO_SECONDS,gain=2,boost}={}){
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
  if(boost)scheduleBoost(volume.gain,gain,boost,when,offset)
  source.connect(volume).connect(buses.radio)
  buses.guitar.gain.setTargetAtTime(0,t,.15)
  source.start(when,offset)
 }
}
