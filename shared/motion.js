import {moveStep,floorY} from './physics.js'
import {advanceVault} from './vault.js'
import {nearSite,siteCeiling} from './obra.js'
import {drum,soffit} from './balconZapateros.js'
import {PLAYER_HEIGHT} from './catalog.js'

// 12.5 m/s equivale a unos cinco metros de caída libre con esta gravedad.
// Los saltos normales y el descenso por los tramos no son mortales.
export function advanceHeight(p,dt){
 const floor=floorY(p)
 const falling=p.vy<0
 let jump=p.jump+p.vy*dt-7.9*dt*dt
 p.vy-=15.8*dt
 if(jump>0&&nearSite(p.x,p.z)&&!falling){
  const cap=siteCeiling(p.x,p.z,floor+p.jump)-floor
  if(jump>cap){jump=cap;p.vy=0}
 }
 // Si otro jugador ocupa el balcón, el salto en el sitio tiene techo.
 const limit=p.deck===drum.top?soffit-drum.top-PLAYER_HEIGHT:p.tunnel?.39:Infinity
 if(jump>limit){jump=limit;p.vy=0}
 const fatal=jump<=0&&falling&&p.vy<=-12.5
 p.jump=Math.max(0,jump)
 if(!p.jump)p.vy=0
 p.y=floor+p.jump
 return fatal
}
export function integrate(p,input,dt,occupied){
 if(p.vault)return advanceVault(p,dt)
 const {right,forward,yaw}=input,s=Math.sin(yaw),c=Math.cos(yaw)
 const speed=(input.aim?2.16:input.run&&forward>0?7:3.95)/Math.max(1,Math.hypot(right,forward))
 const ease=1-Math.exp(-15*dt)
 p.vx+=((right*c-forward*s)*speed-p.vx)*ease
 p.vz+=((-forward*c-right*s)*speed-p.vz)*ease
 moveStep(p,p.vx*dt,p.vz*dt,occupied)
 return advanceHeight(p,dt)
}
export const still=()=>({right:0,forward:0,yaw:0,pitch:0,aim:false,run:false,firing:false})
