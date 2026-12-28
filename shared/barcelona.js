import {anexoPts,alaBarcelona} from './anexoMunicipal.js'

// Desplazar el alcorque hacia la plaza para despejar el paso peatonal.
export const passageTree=[-52.86,-901.99]

// La antigua parcela incluye parte del Ayuntamiento. En las dos casas
// de teja oscura, quitar solo la franja hundida que tapaba el paso.
export const solarPlot=110
export const partyLine=[[-55.30,-909.03],[-53.86,-909.96],[-57.26,-915.39],[-60.41,-920.71]]
const corners=new Map([
 ['-51.94,-911.2',partyLine[1]],['-55.34,-916.54',partyLine[2]],['-58.49,-921.84',partyLine[3]],
 // Acortar también los caballetes para que no vuelen sobre el paso.
 ['-54.53,-911.77',[-56.45,-910.59]],['-55.94,-913.99',[-57.86,-912.81]],
 ['-59.3,-917.54',[-61.22,-916.36]],['-59.51,-917.89',[-61.43,-916.71]]
])
export function medianera([x,z,...rest]){
 const p=corners.get(x+','+z)??[x,z]
 return [...p,...rest]
}

// El bordillo sale del ala baja y enlaza con la diagonal gris de Huertas.
const [street,end,inner]=alaBarcelona
export const barcelonaCurb=[street,end]
for(let n=1;n<=10;n++){
 const t=n/10,u=1-t
 barcelonaCurb.push([end[0]*u*u-2*43.74*u*t-46.69*t*t,end[1]*u*u-2*919.15*u*t-919.99*t*t])
}
export const fenceCorner=[-56.93,-922.87]
barcelonaCurb.push(fenceCorner)
export const bendAsphalt=[...barcelonaCurb,[-57.2,-926.31],[-55.43,-929.14],[-47.72,-928.38],[-47.39,-927.77],[-43.89,-928.54],
 [-40.63,-926.39],[-37.04,-915.08],[-34.81,-909.48]]
// El adoquín dobla dos veces entre las medianeras, con unos 1,70 m
// libres en el último tramo. La tierra empieza al salir de la esquina.
const [,,,,rear,exit,turn,gate]=anexoPts
const mouth=[-54.16,-910.44]
export const plazaPass=[gate,turn,exit,mouth,partyLine[1],partyLine[0]]
export const solarBarcelona=[...barcelonaCurb.slice(1),partyLine[3],partyLine[2],mouth,exit,rear,inner]

export function curveBarcelona(roads){
 const join=[-47.73,-924.58],huertas=roads[22],barcelona=roads[23]
 roads[22]={...huertas,pts:huertas.pts.map((p,i)=>i===8?join:p)}
 roads[23]={...barcelona,pts:[join,[-45.86,-924.04],[-44.36,-923.19],[-43.12,-921.89],[-42.13,-920.36],...barcelona.pts.slice(1)]}
}
