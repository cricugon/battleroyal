import data from '../data.json'
import {lip} from './rejaZapateros.js'

// Las dos fachadas dan a Zapateros y al acceso a la plaza. Las otras
// dos aristas son medianeras. Distancia positiva hacia la calle.
const [D,A,B,C]=data.houses[224].pts
function edge([x,z],[X,Z]){
 const length=Math.hypot(X-x,Z-z),dx=(X-x)/length,dz=(Z-z)/length
 return {
  length,dx,dz,
  gap:(a,b)=>(b-z)*dx-(a-x)*dz,
  point:(u,d)=>[x+dx*u-dz*d,z+dz*u+dx*d],
  along:(a,b)=>(a-x)*dx+(b-z)*dz
 }
}
const front=edge(A,B),plaza=edge(B,C),left=edge(D,A),back=edge(C,D)
export const openEdges=[front,plaza]
export const partyEdges=[left,back]
export function withinRoof(x,z){
 return front.gap(x,z)<=-.34&&plaza.gap(x,z)<=-.34&&
  left.gap(x,z)<=-.55&&back.gap(x,z)<=-.55
}

// Dos faldones de teja de poca pendiente. La limatesa nace en B y
// acaba donde ambos planos cortan la medianera del fondo a igual cota.
export const roofY=(x,z)=>lip.top-.166*Math.max(front.gap(x,z),plaza.gap(x,z))
const split=([x,z])=>plaza.gap(x,z)-front.gap(x,z)
const P=back.point(back.length*split(C)/(split(C)-split(D)),0)
export const hip=edge(B,P)
export function roofShell(walls){
 const lift=([x,z])=>[x,roofY(x,z),z]
 const tiles=[[A,B,P],[P,D,A],[B,C,P]].map(t=>t.map(lift))
 const gables=[]
 // Los muros se levantan hacia dentro, sin modificar los solares vecinos.
 for(const side of partyEdges){
  const end=side.length
  const corner=(u,d,y)=>{
   const [x,z]=side.point(u,d)
   return [x,y,z]
  }
  const h=side===left?36.56:37.44,H=37.63
  const p=corner(0,0,side===left?H:h),q=corner(end,0,side===left?h:H)
  const r=corner(end,-.18,q[1]),s=corner(0,-.18,p[1])
  const base=([x,,z])=>[x,lip.top-.015,z]
  for(const [a,b] of [[p,q],[q,r],[r,s],[s,p]])gables.push([base(a),base(b),b,a])
  gables.push([p,q,r,s])
 }
 return {walls,tiles,gables}
}
