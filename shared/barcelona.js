import {anexoPts} from './anexoMunicipal.js'

// Desplazar el alcorque hacia la plaza para despejar el paso peatonal.
export const passageTree=[-52.86,-901.99]

// La huella 110 reunía la cochera de la plaza y la casa de Barcelona.
// Conservar la primera con tejado propio y dejar libre el paso al otro lado.
export const garagePlot=110
const garage=[[-55.30,-909.03],[-52.15,-904.04],[-48.79,-906.21],[-51.94,-911.2]]
const [a,b,c,d]=garage.map(p=>[...p,0])
const r=[-53.08,-909.27,1],s=[-51.03,-905.97,1]
export const plazaGarage={
 pts:garage,ctr:[-52.045,-907.62],area:23.6,edges:[0,0,0,-1],
 roof:[[a,b,s],[a,s,r],[b,c,s],[c,d,r],[c,r,s],[d,a,r]]
}

// Lado interior de la curva. Los extremos enlazan con las fachadas existentes.
export const barcelonaCurb=[[-39.2,-907.6]]
for(let n=0;n<=10;n++){
 const t=n/10,u=1-t
 barcelonaCurb.push([-42.65*u*u-2*45.45*u*t-51*t*t,-916.29*u*u-2*923.37*u*t-923.55*t*t])
}
barcelonaCurb.push([-55.63,-923.69])
export const bendAsphalt=[...barcelonaCurb,[-56.79,-926.24],[-55.43,-929.14],[-47.72,-928.38],[-47.39,-927.77],[-43.89,-928.54],
 [-40.63,-926.39],[-37.04,-915.08],[-34.81,-909.48]]
export const solarBarcelona=[...barcelonaCurb,[-58.49,-921.84],[-55.34,-916.54],garage[3],garage[2],anexoPts[3],anexoPts[2],[-42.78,-905.93]]
export const plazaPass=[garage[1],garage[2],anexoPts[3],anexoPts[0]]

export function curveBarcelona(roads){
 const join=[-47.73,-925.8],huertas=roads[22],barcelona=roads[23]
 roads[22]={...huertas,pts:huertas.pts.map((p,i)=>i===8?join:p)}
 roads[23]={...barcelona,pts:[join,[-45.86,-925.47],[-44.36,-924.71],[-43.12,-923.34],[-42.13,-921.42],...barcelona.pts.slice(1)]}
}
