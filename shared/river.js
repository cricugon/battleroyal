// La conducción comparte el mismo límite en ambos modos aunque en
// Individual a pie se pueda llegar más al sur sin iniciar el viaje.
export const RIVER_GATE={x:-309.38,y:38.11,z:-807,yaw:1.972}
export const RIVER_ENTRY={x:-332.04,y:39.08,z:-796,yaw:2.077}
export const RIVER_RETURN={...RIVER_GATE,yaw:RIVER_GATE.yaw-Math.PI}

export const RIVER_TURN={x:-490,y:12.81,z:1830,yaw:Math.PI/2}
export const RIVER_PARK={x:-700,y:3,z:1790,yaw:Math.PI/2}
export const RIVER_SPOTS=[1785,1790,1795].map(z=>({x:-713,y:3,z,yaw:Math.PI/2}))
export const RIVER_WATER=2.86
export const RIVER_ROAD=[
 [RIVER_TURN.x,RIVER_TURN.z],[-525,1830],[-546,1829],[-567,1825],
 [-603,1806],[-631,1795],[-653,1791],[-674,1790],[RIVER_PARK.x,RIVER_PARK.z]
]
// La lámina de agua y las dos márgenes siguen el mismo cauce. En la
// gravera de los tres puestos la orilla se endereza y queda a ras de pie.
export function streamX(z){
 const dz=z-RIVER_PARK.z,away=Math.max(0,Math.abs(dz)-14)
 return -718+Math.sign(dz)*8*(1-Math.cos(away*.091))
}
export function onRiverRoad(x,z,margin=0){
 if(x> -499||x< -714-margin||z<1772-margin||z>1844+margin)return false
 if(x< -674)return Math.abs(z-1790)<16+margin
 return Math.abs(z-riverZ(x))<9+margin
}
function riverZ(x){
 for(let i=1;i<RIVER_ROAD.length;i++){
  const [a,b]=RIVER_ROAD[i-1],[u,v]=RIVER_ROAD[i]
  if(x>=u)return b+(v-b)*(x-a)/(u-a)
 }
 return RIVER_PARK.z
}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function riverGround(x,z,base){
 if(x> -500||x< -807||z<1610||z>1950)return base
 const approach=smooth((-x-500)/20)*smooth((x+807)/58)
 const dz=Math.abs(z-riverZ(x))
 const valley=smooth((-x-628)/55)
 const weight=approach*smooth(1-(dz-13-24*valley)/(54+valley*77))
 if(!weight)return base
 const grade=RIVER_TURN.y-(RIVER_TURN.y-RIVER_PARK.y)*smooth((-x-515)/158)
 const dx=x-streamX(z)
 const meander=dx<0?1:smooth((dz-9)/7)
 const bank=Math.abs(dx)+meander*(.64*Math.sin(z*.46)+.34*Math.sin(z*1.14))
 const bed=1.42*(1-smooth((bank-2.35)/2.15))
 const rise=smooth((dz-20)/35)*smooth((bank-5)/19)*3.2
 return base+(grade-bed+rise-base)*weight
}
