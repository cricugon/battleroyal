import data from '../data.json'
import {edge} from './roofEdge.js'

// Las tres casas comparten una parcela. AB es la medianera de dos plantas,
// BCD sigue la curva de Correos y EA da al callejón de Vera Cruz.
const [A,B,C,D,E]=data.houses[206].pts
const split=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const front=[B,C,split(C,D,.41),D],back=[A,split(A,E,.32),split(A,E,.62),E]
const ridge=front.map((p,i)=>split(p,back[i],.47))
const heights=[39.02,38.8,38.58],peaks=[40.12,39.99,39.77,39.19]
export const correosDeck=38.18 // alero trasero, referencia común a los seis faldones
export const correosFronts=heights.map((top,i)=>({...edge(front[i],front[i+1]),top}))
export const streetEdges=[edge(B,C),edge(C,D),edge(D,E),edge(E,A)]
const party=edge(A,B)
export const chimney={x:105.54,z:-910.81,top:40.76}
export function withinCorreos(x,z){
 return party.gap(x,z)<=-.46&&streetEdges.every(e=>e.gap(x,z)<=-.34)&&
  (Math.abs(x-chimney.x)>.61||Math.abs(z-chimney.z)>.61)
}

// Los remates entre cubiertas y el hastial de la esquina también paran disparos.
const walls=[[A,B,correosDeck],[B,C,heights[0]],[C,front[2],heights[1]],
 [D,E,correosDeck],[E,A,correosDeck],[front[2],D,heights[2],'correos']]
const tiles=[],gables=[],lift=([x,z],h)=>[x,h,z]
export const ridges=[]
for(let i=0;i<3;i++){
 const cross=j=>[lift(front[j],heights[i]),lift(ridge[j],peaks[j]-.16*i),lift(back[j],correosDeck)]
 const [a,b,c]=cross(i),[d,e,f]=cross(i+1)
 ridges.push([b,e])
 tiles.push([a,d,e],[a,e,b],[b,e,f],[b,f,c])
 if(i){
  const prev=ridges[i-1][1]
  gables.push([a,lift(front[i],heights[i-1]),prev,b],[b,prev,c])
 }
 if(i===2)gables.push([lift(D,correosDeck),d,e,f])
}
const flue=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
 [chimney.x+.26*u,chimney.top,chimney.z+.26*v])
for(let i=0;i<4;i++){
 const a=flue[i],b=flue[(i+1)%4]
 gables.push([[a[0],39,a[2]],[b[0],39,b[2]],b,a])
}
gables.push(flue)
export const correosShell={walls,tiles,gables}

// Interpolar los mismos triángulos que se ven y se usan en la cobertura.
export function correosY(x,z){
 for(const [[a,h,b],[c,k,d],[e,l,f]] of tiles){
  const det=(c-a)*(f-b)-(d-b)*(e-a)
  const u=((x-a)*(f-b)-(z-b)*(e-a))/det
  const v=((z-b)*(c-a)-(x-a)*(d-b))/det
  if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)return h+(k-h)*u+(l-h)*v
 }
 return correosDeck
}
