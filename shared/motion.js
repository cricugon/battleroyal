import {moveStep,floorY} from './physics.js'
import {advanceVault} from './vault.js'
export function integrate(p,input,dt,occupied){
 if(p.vault)return advanceVault(p,dt)
 const {right,forward,yaw}=input,s=Math.sin(yaw),c=Math.cos(yaw)
 const speed=(input.aim?2.16:input.run&&forward>0?7:3.95)/Math.max(1,Math.hypot(right,forward))
 const ease=1-Math.exp(-15*dt)
 p.vx+=((right*c-forward*s)*speed-p.vx)*ease
 p.vz+=((-forward*c-right*s)*speed-p.vz)*ease
 moveStep(p,p.vx*dt,p.vz*dt,occupied)
 p.jump=Math.max(0,p.jump+p.vy*dt-7.9*dt*dt)
 p.vy=p.jump>0?p.vy-15.8*dt:0
 if(p.tunnel&&p.jump>.39){p.jump=.39;p.vy=0}
 p.y=floorY(p)+p.jump
}
export const still=()=>({right:0,forward:0,yaw:0,pitch:0,aim:false,run:false,firing:false})
