import {bar,court} from '../sportsGround.js'

// La calle baja junto al lado oeste de los vestuarios. El paseo inferior
// sigue el eje de la pista, con su entrada entre los dos bancos de obra.
const point=(p,u,v)=>[p.x+u*p.dx-v*p.dz,p.z+u*p.dz+v*p.dx]
export const viverosTrees=[
 [20.24,-13.02,3.54],[13.46,-13.15,3.96],[5.16,-12.82,3.49],
 [-.53,-12.72,4.38],[-6.74,-13.46,3.72],[-14,-13.06,4.12],
 [-19.47,-13.15,3.76],[-23.44,-13.9,3.69],
 [14.46,-20.4,3.86],[7.64,-19.88,3.89],[1.54,-21.06,3.93],
 [-3.63,-20.39,3.27],[-14,-20.17,4.41],[-20.76,-21.54,4.12],
 [-27.71,-18.48,4.07],[-27.19,-10.65,4.87]
].map(([u,v,r])=>[...point(court,u,v),r,true,false])

export const roofEdge=[[4.91,-21.58],[4.9,-24.76],[-7.38,-24.64],[-9.42,-22.85],[-9.36,-8.87],[4.98,-8.98]]
export const roofTop=3.08
export const seats=[[-court.L,16.9],[19.21,court.L]]
export const meter=[5.35,-25.23]
export const bin=[21.98,-12.81]
export const canopy=[[-8.67,-2.61],[-8.67,-.41]]
export const beds=[[-10.31,-7.03,1.74],[-10.59,-5.27,1.62],[-10.47,-3.94,1.31]]
export const gate=[[-7.04,10.03],[-7.04,12.54]]

export function viverosObstacles({barrier,solid,face,ground}){
 const at=(u,v)=>point(bar,u,v)
 const side=(u,v)=>point(court,u,v)
 const pt=([x,z],h)=>[x,h,z]
 function panel(a,b,h){
  if(face)face([pt(a,h-6),pt(b,h-6),pt(b,h),pt(a,h)])
 }
 for(const [a,b] of seats){
  const outer=-court.W-.71
  const p=side(a,outer),q=side(b,outer),h=court.y+.69
  barrier(p,q,.096)
  for(const u of [a,b])barrier(side(u,outer),side(u,-court.W),.085)
  if(face){
   panel(p,q,h)
   face([pt(p,h),pt(q,h),pt(side(b,-court.W),h),pt(side(a,-court.W),h)])
  }
 }
 const [a,b]=gate.map(p=>at(...p))
 barrier(a,b,.078)
 panel(a,b,bar.y+1.77)
 for(const [u,v] of beds)solid(...at(u,v),.52)
 for(const [p,r,h] of [[at(...meter),.424,5.6],[side(...bin),.27,.77],...canopy.map(p=>[at(...p),.089,2.69])]){
  solid(...p,r)
  if(face){
   const H=ground(...p)+h
   for(const [dx,dz] of [[r,0],[0,r]])panel([p[0]-dx,p[1]-dz],[p[0]+dx,p[1]+dz],H)
  }
 }
 if(!face)return
 // Las huellas 378 y 364 ya están registradas para el movimiento.
 // Sustituimos el volumen alto de la antigua malla por las dos cubiertas.
 function roof(points,u,v,h){
  const center=pt(at(u,v),h)
  for(let i=0;i<points.length;i++){
   const a=at(...points[i]),b=at(...points[(i+1)%points.length])
   panel(a,b,h)
   face([pt(a,h),pt(b,h),center])
  }
 }
 roof(roofEdge,-1,-16,bar.y+.046+roofTop)
 roof([[4.95,-21.54],[10.86,-21.54],[10.86,-12.79],[4.95,-12.79]],7.91,-17.16,bar.y+3.01)
}
