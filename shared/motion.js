import {moveStep,floorY,proneRoom,backSlope} from './physics.js'
import {advanceVault} from './vault.js'
import {nearSite,siteCeiling} from './obra.js'
import {drum,soffit} from './balconZapateros.js'
import {PLAYER_HEIGHT} from './catalog.js'
import {advanceStance,lowered,stanceSpeed} from './stance.js'
import {storeCeiling} from './superM.js'
import {estancoCeiling} from './estanco.js'
import {hallCeiling} from './townHall.js'
import {barCeiling} from './barNuevo.js'
import {churchCeiling} from './church.js'

export function toggleStance(p,type,occupied,roam=false){
 if(p.dead||p.vehicle||p.vault||p.jump||p.vy)return
 if(type!=='crouch'&&type!=='prone')return
 // El toque corto levanta desde ambas posturas. Mantener el botón
 // vuelve a pedir la posición tumbada, incluso si ya estaba en el suelo.
 const target=type==='prone'?'prone':p.stance==='stand'?'crouch':'stand'
 if(target===p.stance)return
 if(target==='prone'&&!proneRoom(p,p.x,p.z,occupied,roam))return 'Necesitas espacio detrás para tumbarte'
 p.stance=target
}

export function updateStance(p,dt,occupied,roam=false){
 // Al girar junto a una pared se recogen las piernas sin bloquear la vista.
 if(p.stance==='prone'&&!proneRoom(p,p.x,p.z,occupied,roam))p.stance='crouch'
 advanceStance(p,dt)
}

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
 const limit=p.deck===drum.top?soffit-drum.top-PLAYER_HEIGHT:p.tunnel?.39:Math.min(storeCeiling(p),estancoCeiling(p),hallCeiling(p),barCeiling(p),churchCeiling(p))-PLAYER_HEIGHT
 if(jump>limit){jump=limit;p.vy=0}
 const fatal=jump<=0&&falling&&p.vy<=-12.5
 p.jump=Math.max(0,jump)
 if(!p.jump)p.vy=0
 p.y=floor+p.jump
 p.backSlope=backSlope(p,floor)
 return fatal
}
export function integrate(p,input,dt,occupied){
 if(p.vault)return advanceVault(p,dt)
 updateStance(p,dt,occupied)
 const {right,forward,yaw}=input,s=Math.sin(yaw),c=Math.cos(yaw)
 const run=input.run&&forward>0&&!lowered(p)
 const speed=(input.aim?2.16:run?7:3.95)*stanceSpeed(p)/Math.max(1,Math.hypot(right,forward))
 const ease=1-Math.exp(-15*dt)
 p.vx+=((right*c-forward*s)*speed-p.vx)*ease
 p.vz+=((-forward*c-right*s)*speed-p.vz)*ease
 moveStep(p,p.vx*dt,p.vz*dt,occupied)
 return advanceHeight(p,dt)
}
export const still=()=>({right:0,forward:0,yaw:0,pitch:0,aim:false,run:false,firing:false})
