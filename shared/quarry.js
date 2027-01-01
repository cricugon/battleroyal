import {RIVER_GATE} from './river.js'

// Derecho en sentido Alcaraz. La piedra se corta a lo largo del frente
// occidental para que puedan trabajar varios vecinos al mismo tiempo.
export const quarry={x:-516,y:30.58,z:264,yaw:Math.PI/2}
export const quarryTurn={x:-473.4,z:264}
export const stoneCart={x:-513,y:quarry.y,z:268}
export const quarryRoad=[[quarryTurn.x,quarryTurn.z],[-480,264],[-491,264],[-505,264]]
export const inQuarry=(x,z)=>x< -481&&x> -522&&Math.abs(z-quarry.z)<12
export const atQuarryGate=p=>!p.team&&!p.copilot&&Math.abs(p.y-RIVER_GATE.y)<2.2&&
 Math.hypot(p.x-RIVER_GATE.x,p.z-RIVER_GATE.z)<=15
export const atRock=p=>!p.team&&!p.vehicle&&!p.cinematic&&!p.jump&&!p.vault&&!p.smoke&&
 Math.abs(p.y-quarry.y)<.45&&p.x> -517&&p.x< -515.4&&Math.abs(p.z-quarry.z)<4.2
export const facingRock=p=>Math.sin(p.yaw)>.69&&Math.abs(p.pitch??0)<.94
export const pickTarget=z=>({x:-517.16,y:quarry.y,z})

export function quarryGround(x,z,y){
 if(x> -479||x< -555||z<222||z>306)return y
 const t=Math.max(0,Math.min(1,(-479-x)/16,(x+555)/20,(42-Math.abs(z-264))/24))
 return y+(quarry.y-y)*t*t*(3-2*t)
}

// Huellas comunes a los vehículos, el jugador y las trazas de disparos.
function rock(x,z,w,d,h){
 return {x,z,h,pts:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w/2,z+v*d/2])}
}
export const quarrySolids=[
 rock(-522,264,10,26,8.7),rock(-507,252,20,3,5.3),rock(-507,276,20,3,5.3),
 rock(stoneCart.x,stoneCart.z,2.52,1.66,1.18),
 rock(-513,272.5,2.09,2.09,2.8),rock(-508.8,272.5,7.89,1.2,2.77),
 rock(-501,256,3.54,2.58,2.25),rock(-503,272,4,3.1,1.78)
]
