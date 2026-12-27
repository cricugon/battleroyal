import {inVega} from './vega.js'

// Distancia de escucha compartida por el servidor, WebRTC y el respaldo.
// En la Vega se conversa a pleno volumen, solo entre quienes están allí.
export const voiceRadius=16
export function voiceDistanceSq(a,b){
 const here=inVega(a.x,a.z),there=inVega(b.x,b.z)
 if(here||there)return here&&there?0:Infinity
 return (a.x-b.x)**2+((a.y??0)-(b.y??0))**2+(a.z-b.z)**2
}
export function inVoiceRange(a,b){
 return voiceDistanceSq(a,b)<voiceRadius**2
}
