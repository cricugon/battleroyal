import {BONANZA_Y} from './bonanza.js'

// Origen en la esquina de la terraza más próxima a la gasolinera. El eje
// horizontal recorre la fachada hacia Robledo y el fondo queda en Z negativa.
export const ventaDX=-.08978372,ventaDZ=.99596129
export const ventaPoint=(u,v)=>[-10.3092+u*ventaDX-v*ventaDZ,-2366.1604+u*ventaDZ+v*ventaDX]
export function ventaWorld([u,h,v]){
 const [x,z]=ventaPoint(u,v)
 return [x,BONANZA_Y+h,z]
}

export const galeria=26.6
export const ventaPlan=[
 [.45,-4.85],[29.6,-4.85],[29.6,-33.8],[21.65,-33.8],
 [21.65,-14.2],[14.67,-14.2],[14.67,-40.64],[.45,-40.64]
]
const gallery=[[.45,0],[galeria,0],[galeria,-4.85]]
export const ventaOutline=[...gallery,...ventaPlan.slice(1)].map(p=>ventaPoint(...p))
export const pilares=[
 ...Array.from({length:6},(_,i)=>[34.43,-.39-6*i]),
 [30.59,-.39],[galeria+.14,-.39],...Array.from({length:6},(_,i)=>[.45+5.23*i,.085])
]
export const bolardos=Array.from({length:22},(_,i)=>[.41+i*1.445,.59])
export const macetas=[[27.41,-.49],[30.26,-4.14]]
export const refrescos=[27.35,-4.36]

// La cubierta de la galería gira en la esquina y continúa sobre las plazas
// del lateral. Las habitaciones rodean el patio con dos alas de distinto ancho.
// La primera arista de cada faldón sigue las hileras de tejas.
const eave=7.12
export const ventaRoofs=[]
function hip(a,b,c,d,first,last){
 ventaRoofs.push([a,b,last,first],[b,c,last],[c,d,first,last],[d,a,first])
}
hip([.17,eave,-4.59],[29.88,eave,-4.59],[29.88,eave,-14.41],[.17,eave,-14.41],
 [5.08,8.48,-9.5],[24.97,8.48,-9.5])
hip([.17,eave,-14.41],[14.95,eave,-14.41],[14.95,eave,-40.92],[.17,eave,-40.92],
 [7.56,9.12,-20.56],[7.56,9.12,-34.77])
hip([21.37,eave,-14.41],[29.88,eave,-14.41],[29.88,eave,-34.08],[21.37,eave,-34.08],
 [25.625,8.27,-18.54],[25.625,8.27,-29.95])
export const ventaPorch=[
 [[0,2.95,.36],[34.8,2.95,.36],[29.6,4.23,-4.85],[.45,4.23,-4.85]],
 [[34.8,2.95,.36],[34.8,2.95,-30.99],[29.6,4.23,-30.99],[29.6,4.23,-4.85]]
]
export const laterales=[.45,galeria].map(x=>[[x,2.91,0],[x,2.91,-4.85],[x,4.13,-4.85]])

export function ventaObstacles({solid,face,solidFootprint}){
 solidFootprint?.(ventaOutline)
 for(const [points,r,h] of [[pilares,.088,3.04],[bolardos,.062,.64],[macetas,.29,.58],[[refrescos],.50,1.98]]){
  for(const [u,v] of points){
   const [x,z]=ventaPoint(u,v)
   solid?.(x,z,r)
   if(face)for(const d of [1,-1]){
    face([[u-r,0,v-r*d],[u+r,0,v+r*d],[u+r,h,v+r*d],[u-r,h,v-r*d]].map(ventaWorld))
   }
  }
 }
 if(!face)return
 function walls(points,h){
  for(const [i,[u,v]] of points.entries()){
   const [x,z]=points[(i+1)%points.length]
   face([[u,-.28,v],[x,-.28,z],[x,h,z],[u,h,v]].map(ventaWorld))
  }
 }
 walls(ventaPlan,eave)
 walls([...gallery,ventaPlan[0]],2.96)
 for(const panel of [...ventaRoofs,...ventaPorch,...laterales])face(panel.map(ventaWorld))
}
