import {BONANZA_Y,roadX} from './bonanza.js'
import {cubillo} from './cubillo.js'

// Las coordenadas de la puerta del Bonanza también disparan la escena
// del Ribera. En viajes libres se llega un poco más allá del aviso.
export const bonanzaGate={x:roadX(-2479),z:-2479,y:BONANZA_Y,yaw:Math.PI}
export const atBonanza=p=>Math.hypot(p.x-bonanzaGate.x,p.z-bonanzaGate.z)<12&&!p.team&&!p.copilot
export const west={x:cubillo.x-91,y:0,z:cubillo.z+31}
export const east={x:cubillo.x+91,y:0,z:cubillo.z+31}
const edge=(p,point)=>!p.team&&!p.copilot&&Math.abs(p.x-point.x)<9&&Math.abs(p.z-point.z)<7.5
export const atRobledoExit=p=>edge(p,west)
export const atArquilloExit=p=>edge(p,east)
const cubilloArrival={x:cubillo.x-74,y:0,z:cubillo.z+34,yaw:-Math.PI/2}
const bonanzaArrival={x:roadX(-2462)-2.5,y:BONANZA_Y,z:-2462,yaw:Math.PI-.066}
export function highwayPoint(p,to){
 if(p.dead||p.jump||p.vault||p.smoke||p.cinematic||p.deck!=null)return
 if(to==='cubillo'&&atBonanza(p))return cubilloArrival
 if(to==='bonanza'&&atRobledoExit(p))return bonanzaArrival
}

// La cámara mira hacia -Z y el morro hacia +Z. Ensaya primero el
// carril de llegada, luego los laterales y finalmente unos metros más allá.
export function* roadSpaces(point){
 const yaw=point.yaw+Math.PI,s=Math.sin(yaw),c=Math.cos(yaw)
 for(const d of [0,2.4,5,8,11])for(const w of [0,2.2,-2.2]){
  yield {x:point.x+d*s+w*c,z:point.z+d*c-w*s,yaw}
 }
}
