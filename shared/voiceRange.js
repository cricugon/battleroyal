// Distancia en metros, incluida la altura entre plantas.
export const voiceRadius=16
export function voiceDistanceSq(a,b){
 return (a.x-b.x)**2+((a.y??0)-(b.y??0))**2+(a.z-b.z)**2
}
export function inVoiceRange(a,b){
 return voiceDistanceSq(a,b)<voiceRadius**2
}
