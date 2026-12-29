import {driveHz} from './kartDrive.js'

// Solo la contrarreloj. La repetición usa los mismos mandos y la misma
// física. Guardamos el estado necesario para cortar la deriva numérica
// entre motores de JS, sin tocar la trayectoria que ve el piloto.
export const poseInterval=driveHz*3
export function lapPose(k,finish=false){
 const {x,z,yaw,pitch,speed,steer,side,spin,wheelspin,gas,distance,progress,index,ticks}=k
 // Solo la fracción del último paso que queda al otro lado de meta.
 const fraction=finish?Math.max(0,Math.min(1,ticks-k.startMs*driveHz/1000)):undefined
 return {x,z,yaw,pitch,speed,steer,side,spin,wheelspin,gas,distance,progress,index,ticks,...(finish&&{fraction})}
}
