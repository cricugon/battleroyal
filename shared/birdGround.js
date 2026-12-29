import {inside,ground,blocked} from '../world.js'
import {meadow,rim} from './charca.js'
import {canMoveVega,inVega} from './vega.js'
import {START} from './birdSite.js'
import {distance,onFoot} from './birds.js'

export function birdZone(p){
 if(inVega(p.x,p.z))return 'vega'
 if(p.x> -254&&p.x< -180&&p.z> -1113&&p.z< -1047&&inside(p.x,p.z,meadow)&&!inside(p.x,p.z,rim))return 'park'
}

// El palo se deja en tierra delante de los pies. Posición y orientación
// salen del jugador que está en la sala, nunca de lo indicado por el cliente.
export function spotFor(p,sticks){
 if(!onFoot(p)||distance(p,START)<3)return
 const zone=birdZone(p)
 if(!zone)return
 const {yaw}=p
 const x=p.x-Math.sin(yaw)*.92,z=p.z-Math.cos(yaw)*.92,y=ground(x,z)
 if(birdZone({x,z})!==zone||Math.abs(p.y-y)>.6||!Number.isFinite(y))return
 if(zone==='vega'?!canMoveVega(p,x,z):blocked(x,z,.37))return
 const spot={x,y,z,yaw}
 if(distance(START,spot)<2.6||sticks.some(s=>distance(spot,s)<2.8))return
 return spot
}
