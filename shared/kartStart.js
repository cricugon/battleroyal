import {driveHz,driveKart,resetKart,tracks} from './kartDrive.js'

// El puesto de salida está detrás de la línea. Al pasar por primera vez
// sobre ella el progreso pasa por cero y aún quedan todas las vueltas.
function align(k,offset){
 const p=tracks.town.points[k.index],c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 const d=k.distance-p.s
 Object.assign(k,{x:p.x+d*p.dx+offset*c,z:p.z+d*p.dz-offset*s,y:p.y+d*p.slope+p.bank*offset,
  pitch:Math.atan(p.slope),roll:Math.atan(p.bank),yaw:p.yaw,offset,
  speed:0,steer:0,side:0,slip:0,wheelspin:0,gas:0,spin:0,crash:0,wrongWay:false})
}
export function gridKart(slot){
 const {length,points}=tracks.town,k=resetKart()
 // En el interior de la horquilla se acorta la distancia entre las dos
 // últimas filas. Retrasar la cuarta deja las defensas separadas.
 k.progress=-.25-2.65*Math.floor(slot/2)-(slot>=6?1.4:0)
 k.distance=length+k.progress
 k.index=points.findLastIndex(p=>p.s<=k.distance)
 align(k,(slot%2?1:-1)*Math.min(.82,points[k.index].half-.76))
 return k
}

// Recuperar conserva la distancia y los controles. El reloj sigue corriendo.
export const realign=65536
export function raceStep(k,stats,input){
 if(input===realign){
  // Un empujón puede haber cambiado de tramo antes de que el reloj
  // contabilice su distancia, incluso del último al primero por meta.
  k.index=tracks.town.points.findLastIndex(p=>p.s<=k.distance)
  align(k,0)
  input=0
 }
 return driveKart(k,tracks.town,stats,input)
}
export const raceTick=(now,start)=>Math.max(0,Math.floor((now-start)*driveHz/1000))
