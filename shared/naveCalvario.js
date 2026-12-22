// La huella catastral incluye la nave de Mayor y el cobertizo adosado.
// La cubierta a dos aguas, el faldón adosado y el rellano usan cotas del mapa.
import data from '../data.json'
import {gate,fence} from './calvario.js'

const [a,b,c,d]=data.houses[280].pts
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
const high=([x,z],h)=>[x,h,z]
const xz=([x,,z])=>[x,z]
const roof=(p,q)=>[
 high(p,54.84),high(mix(p,q,.283),55.84),high(mix(p,q,.566),54.84),
 high(mix(p,q,.566),53.92),high(q,53.01)
]
export const front=roof(a,b),rear=roof(d,c)
export const slopes=[0,1,2,3].map(i=>[front[i],front[i+1],rear[i+1],rear[i]])
const curtain=([x,y,z],[u,v,w])=>[[x,46,z],[u,46,w],[u,v,w],[x,y,z]]
const end=points=>[0,1,3].map(i=>curtain(points[i],points[i+1]))
export const facades=[...end(front),...end(rear),curtain(rear[0],front[0]),curtain(front[4],rear[4])]

// El corte de roca gira en la esquina y desaparece al coronar la cuesta.
// La superficie superior baja hasta la tierra de la era por el lado sur.
const bend=[125.33,48.56,-733.24],back=[140.48,49.29,-739.01]
const side=(z,y)=>high(mix(d,a,(z-d[1])/(a[1]-d[1])),y)
const bank=[
 [[124.81,48.64,-728.32],high(d,48.66)],
 [[125.08,48.84,-722.5],side(-722.5,48.93)],
 [[125.25,48.94,-718],side(-718,49.12)],
 [[125.5,48.77,-714],side(-714,49.18)],
 [[125.63,48.76,-709.8],side(-709.8,49.17)],
 [[125.76,48.86,-706.22],high(a,49.01)]
]
const [elbow,corner]=bank[0],far=high(c,49.39)
export const shelf=[[bend,back,corner],[back,far,corner],[bend,corner,elbow]]
for(let i=1;i<bank.length;i++){
 const [u,v]=bank[i-1],[p,q]=bank[i]
 shelf.push([u,v,q],[u,q,p])
}
export const edge=[back,bend,...bank.map(row=>row[0]),bank.at(-1)[1]]
export const returns=[back,far]
export const crowns=[51.87,51.87,50.72,51.25]
export const grilleTop=51.66

// Interpolar en los mismos triángulos que dibuja el cliente, conservando
// la rasante de las dos calles al pie del muro.
export function naveGround(x,z,y){
 if(x<124.81||x>141.9||z< -739.01||z> -706.22)return y
 for(const [[a,h,b],[u,j,v],[c,k,d]] of shelf){
  const det=(u-a)*(d-b)-(c-a)*(v-b)
  const s=((x-a)*(d-b)-(z-b)*(c-a))/det,t=((z-b)*(u-a)-(x-a)*(v-b))/det
  if(s>=-1e-8&&t>=-1e-8&&s+t<=1.00000001)return Math.max(y,h+s*(j-h)+t*(k-h))
 }
 return y
}

export function naveObstacles({face,barrier}){
 // El movimiento contra el edificio ya usa la huella 280.
 if(face)for(const panel of [...facades,...slopes,...shelf])face(panel)
 function wall(p,q,r){
  if(r)barrier(xz(p),xz(q),r)
  if(face)face(curtain(p,q))
 }
 for(let i=1;i<edge.length;i++)wall(edge[i-1],edge[i],i<=5?.073:0)
 wall(high(xz(back),51.14),high(c,51.14),.125)
 wall(high(gate[0],grilleTop),high(gate[1],grilleTop),.095)
 for(let i=0;i<crowns.length;i++)wall(high(fence[i],crowns[i]),high(fence[i+1],crowns[i]),.147)
}
