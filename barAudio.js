import {mediaLoop} from './mediaLoop.js'

// Duración común de bar-pop.mp3 en ms. El redondeo de cada decodificador
// no debe acumularse desde el origen del reloj de las radios.
const sessionMs=2741499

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
   if(on)playing[key]??=mediaLoop(ctx,output,tracks[key],{
    level:levels[key],now:key==='radio'?now:null,periodMs:sessionMs
   })
   playing[key]?.(on,immediate)
  }
 }
}
