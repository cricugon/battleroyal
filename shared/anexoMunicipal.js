import earcut from 'earcut'

// Desde la plaza, seguir el entrante del edificio histórico y luego la
// azotea blanca. El retranqueo del extremo deja el giro hacia el solar.
export const anexoPts=[
 [-48.45,-898.18],[-43.33,-901.02],[-44.71,-905.08],[-42.78,-905.93],
 [-48.20,-913.82],[-52.70,-911.38],[-51.36,-909.26],[-54.28,-907.42]
]
export const anexoTop=37.05
const indices=earcut(anexoPts.flat())
export const azotea=[]
for(let i=0;i<indices.length;i+=3){
 azotea.push(indices.slice(i,i+3).map(j=>[anexoPts[j][0],anexoTop,anexoPts[j][1]]))
}

// El ala baja comparte medianera con la azotea y vierte a Barcelona.
const [,,,join,rear]=anexoPts
const street=[-39.2,-907.6],end=[-41.64,-913.75]
const inner=join.map((v,i)=>v+.72*(rear[i]-v))
export const alaBarcelona=[street,end,inner,join]
export const alero=34.55
export function alturaTejado(x,z){
 return alero+((x-street[0])*(end[1]-street[1])-(z-street[1])*(end[0]-street[0]))*.034
}
export const tejadillo=alaBarcelona.map(([x,z])=>[x,alturaTejado(x,z),z])
