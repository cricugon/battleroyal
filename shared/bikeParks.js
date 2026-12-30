import {vegaEntry,vegaEnd} from './vega.js'
import {navaEntry,navaEnd,navaRoadZ} from './nava.js'
import {cubillo} from './cubillo.js'

// La moto sale en el sentido del eje local +Z, hacia la calle.
const bayWidth=1.35
export const pavementDepth=2.95
export const pavementHeight=.035
function park(x,z,yaw){
 const spaces=[0,1,-1,2,-2].map(i=>({
  x:x+i*bayWidth*Math.cos(yaw),z:z-i*bayWidth*Math.sin(yaw),yaw
 }))
 return {x,z,yaw,spaces,width:spaces.length*bayWidth+.2}
}
export const townBikeParks=[
 park(134.9,-1076.3,-2.37),   // Salida de Huertas, frente al cuartel
 park(-173.6,-876.1,.77),     // Farmacia, entre la N-322 y el ramal de Nueva
 park(22,-925.4,-.8),         // Solar de Mayor con Zapateros
 park(61.87,-1150.79,-2.171)  // N-322, entre el vado y el paseo bajo la biblioteca
]

// En la Vega se aprovechan los dos ensanches del camino, al pie del monte.
// La moto sale hacia la rodada, dejando libre la llegada del viaje rápido.
export const vegaBikeParks=[
 park(vegaEntry.x+3.94,vegaEntry.z-15.5,-Math.PI/2),
 park(vegaEntry.x+3.94,vegaEnd+15.5,-Math.PI/2)
]
// La segunda fila de plazas sigue la curva de la carretera, enfrente de
// la granja de Josua y al otro lado del cartel de la Vega.
export const navaBikeParks=[
 park(navaEntry.x+12,navaEntry.z-7.8,0),
 park(navaEnd.x-11,navaRoadZ(navaEnd.x-11)-9.8,navaEnd.yaw+Math.PI/2)
]
// Explanada de grava al sur de la N-322, junto a cada acceso.
export const cubilloBikeParks=[18,-74,74].map(dx=>park(cubillo.x+dx,cubillo.z+46,Math.PI))
export const bikeParks=[...townBikeParks,...vegaBikeParks,...navaBikeParks,...cubilloBikeParks]

export const bikeParkAt=p=>bikeParks.find(q=>(p.x-q.x)**2+(p.z-q.z)**2<=4.6**2)

export function onBikePavement(x,z,margin=0){
 const q=bikeParkAt({x,z})
 if(!q)return false
 const dx=x-q.x,dz=z-q.z,c=Math.cos(q.yaw),s=Math.sin(q.yaw)
 return Math.abs(dx*c-dz*s)<=q.width/2+margin&&Math.abs(dx*s+dz*c)<=pavementDepth/2+margin
}
