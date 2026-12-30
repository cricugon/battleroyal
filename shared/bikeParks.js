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
export const bikeParks=[
 park(134.9,-1076.3,-2.37),   // Salida de Huertas, frente al cuartel
 park(-173.6,-876.1,.77),     // Farmacia, entre la N-322 y el ramal de Nueva
 park(22,-925.4,-.8),         // Solar de Mayor con Zapateros
 park(61.87,-1150.79,-2.171)  // N-322, entre el vado y el paseo bajo la biblioteca
]

export const bikeParkAt=p=>bikeParks.find(q=>Math.hypot(p.x-q.x,p.z-q.z)<=4.6)

export function onBikePavement(x,z,margin=0){
 const q=bikeParkAt({x,z})
 if(!q)return false
 const dx=x-q.x,dz=z-q.z,c=Math.cos(q.yaw),s=Math.sin(q.yaw)
 return Math.abs(dx*c-dz*s)<=q.width/2+margin&&Math.abs(dx*s+dz*c)<=pavementDepth/2+margin
}
