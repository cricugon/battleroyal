import {furnitureLocal,turnVector} from './furniture.js'

export const AVIARY_CAPACITY=3

export function publicBirds(birds){
 return (birds??[]).slice(0,AVIARY_CAPACITY).map(({species,color,size})=>({species,color,size}))
}

// El banco y los postes ocupan la franja central de la casilla. Las dos
// aguas del tejadillo sobresalen por delante y por detrás de las jaulas.
export const AVIARY={halfX:1.115,halfZ:.375,roofX:1.205,roofZ:.74,peak:2.54,rise:.35}
const {halfX,halfZ,roofX,roofZ,peak,rise}=AVIARY
const slope=rise/roofZ

export function atAviary(b,x,z,r=0){
 const local=furnitureLocal(b,x,z)
 return Math.abs(local.x)<halfX+r&&Math.abs(local.z)<halfZ+r
}

export function aviaryRoofY(x,z,rot){
 const u=Math.abs(rot%2?z:x),v=Math.abs(rot%2?x:z)
 if(u<=roofX&&v<=roofZ)return peak-slope*v
}

// Los huecos entre los barrotes dejan ver a través de la estructura.
export function aviaryRay(b,x,y,z,dx,dy,dz,limit){
 const {x:u,z:v}=furnitureLocal(b,x,z)
 if(Math.abs(u)>limit+roofX||Math.abs(v)>limit+roofZ)return limit
 const {x:du,z:dv}=turnVector(dx,dz,-(b.rot??0))
 for(const side of [-1,1]){
  const denom=dy+side*slope*dv
  if(!denom)continue
  const t=(peak-y-side*slope*v)/denom,w=side*(v+t*dv)
  if(t>0&&t<limit&&w>=0&&w<=roofZ&&Math.abs(u+t*du)<=roofX)limit=t
 }
 return limit
}
