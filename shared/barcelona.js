import {anexoPts} from './anexoMunicipal.js'

// Desplazar el alcorque hacia la plaza para despejar el paso peatonal.
export const passageTree=[-52.86,-901.99]

// El mismo solar abarca las dos cubiertas claras. La línea quebrada
// sigue las medianeras de las dos casas vecinas de teja oscura.
export const solarPlot=110
export const partyLine=[[-55.30,-909.03],[-51.94,-911.2],[-55.34,-916.54],[-58.49,-921.84]]

// Lado interior de la curva. Los extremos enlazan con las fachadas existentes.
export const barcelonaCurb=[[-39.2,-907.6]]
for(let n=0;n<=10;n++){
 const t=n/10,u=1-t
 barcelonaCurb.push([-42.65*u*u-2*45.45*u*t-51*t*t,-916.29*u*u-2*923.37*u*t-923.55*t*t])
}
barcelonaCurb.push([-55.63,-923.69])
export const bendAsphalt=[...barcelonaCurb,[-56.79,-926.24],[-55.43,-929.14],[-47.72,-928.38],[-47.39,-927.77],[-43.89,-928.54],
 [-40.63,-926.39],[-37.04,-915.08],[-34.81,-909.48]]
// Reservar dos metros de adoquín junto al portón al abrir el solar a la plaza.
const plazaEdge=[-52.15,-904.04],corner=[-50.30,-905.23],terrace=[-49.20,-903.09]
export const plazaPass=[plazaEdge,corner,terrace,anexoPts[3],anexoPts[0]]
export const solarBarcelona=[...barcelonaCurb,...partyLine.slice().reverse(),plazaEdge,corner,terrace,anexoPts[2],[-42.78,-905.93]]

export function curveBarcelona(roads){
 const join=[-47.73,-925.8],huertas=roads[22],barcelona=roads[23]
 roads[22]={...huertas,pts:huertas.pts.map((p,i)=>i===8?join:p)}
 roads[23]={...barcelona,pts:[join,[-45.86,-925.47],[-44.36,-924.71],[-43.12,-923.34],[-42.13,-921.42],...barcelona.pts.slice(1)]}
}
