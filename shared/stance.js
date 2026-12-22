import {EYE_HEIGHT,PLAYER_HEIGHT} from './catalog.js'

// La posición del jugador sigue siendo el apoyo en el suelo. La postura
// recorre dos tramos continuos, también si se invierte a mitad del gesto.
export const stanceLevel=stance=>stance==='prone'?2:stance==='crouch'?1:0
export const posture=p=>p.posture??stanceLevel(p.stance)
export const lowered=p=>stanceLevel(p.stance)>0||posture(p)>0
function interpolate(t,a,b,c){
 if(t===0)return a
 if(t===1)return b
 if(t===2)return c
 return t<1?a+(b-a)*t:b+(c-b)*(t-1)
}
export const eyeHeight=p=>interpolate(posture(p),EYE_HEIGHT,.96,.36)
export const bodyHeight=p=>interpolate(posture(p),PLAYER_HEIGHT,1.17,.55)
export const stanceSpeed=p=>interpolate(posture(p),1,.55,.24)
export const proneLength=1.55

export function resetStance(p){
 p.stance='stand'
 p.posture=0
 p.backSlope=0
}
export function advanceStance(p,dt){
 const t=posture(p),goal=stanceLevel(p.stance),step=dt*5
 p.posture=t<goal?Math.min(goal,t+step):Math.max(goal,t-step)
}

// El primer salto desde el suelo sirve para incorporarse. Durante la
// transición no se permite iniciar un salto ni un agarre a una cornisa.
export function standForJump(p){
 if(!lowered(p))return false
 p.stance='stand'
 return true
}
