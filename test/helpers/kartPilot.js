import {packDrive} from '../../shared/kartDrive.js'

// Sigue el eje con volante, acelerador y freno. No recoloca el kart, avanza
// puertas ni escribe tiempos. Se usa también para validar la repetición.
export function kartPilot(k,track,stats={}){
 const {points}=track,dir=(i)=>points[(k.index+i+points.length)%points.length]
 const v=Math.max(0,k.speed)
 let target=15,aim,d=0
 for(let i=0;d<32;i++){
  const p=dir(i),a=dir(i-2),b=dir(i+2)
  const bend=Math.abs(Math.sin(b.yaw-a.yaw))/(a.len+dir(i-1).len+p.len+dir(i+1).len)
  target=Math.min(target,Math.sqrt(4.7/(bend+.0001)+9*Math.max(0,d-3)))
  if(!aim&&d>1.3+v*.39)aim=p
  d+=p.len
 }
 const x=aim.x-k.x,z=aim.z-k.z
 const across=Math.cos(k.yaw)*x-Math.sin(k.yaw)*z
 const angle=Math.atan2(2*1.16*across,x*x+z*z)
 const steer=(angle-.045*k.spin-.18*k.slip)*(1+(v/10.5)**1.85)/(.605*(stats.turn??1))
 return packDrive((target-v)*.55+.18,steer,(v-target)*.5)
}
