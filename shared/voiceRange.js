import {voiceZone} from './voiceZones.js'

// Distancia de escucha compartida por el servidor, WebRTC y el respaldo.
// En Robledo ambos canales son null. Cada exterior tiene su propio canal.
// Duelos y carreras pasan el canal de su sala, sin consultar coordenadas.
export const voiceRadius=16
export function voiceDistanceSq(a,b,here=voiceZone(a),there=voiceZone(b)){
 if(here||there)return here===there?0:Infinity
 return (a.x-b.x)**2+((a.y??0)-(b.y??0))**2+(a.z-b.z)**2
}
export function inVoiceRange(a,b,here,there){
 return voiceDistanceSq(a,b,here,there)<voiceRadius**2
}
