import {furniture} from './furniture.js'
import {coopCenter,coopPass,coopRay,inCoop} from './coop.js'
import {publicBirds,atAviary,aviaryRay} from './aviary.js'

// Coordenadas locales en metros respecto al centro de la huella de 5 × 5.
// La puerta está en el centro de la fachada sur (+Z).
export const CABIN={
 halfX:4.75,halfZ:4.35,door:2.2,wall:.2,top:3.22,rise:2.46,doorHeight:2.53,
 windowWidth:1.62,sill:.92,head:2.3,frontWindow:3.38,postZ:5.05,posts:[-4.59,-2.36,2.36,4.59]
}

// Los visitantes ven el plumaje y tamaño de los pájaros expuestos.
// El identificador y la tasación de cada ejemplar son privados.
export function cabinLocations(plot,farm,cellSize){
 const {cols,rows}=furniture.cabin
 const result=[]
 for(const {cell,kind,count,mask,eggs,rot,birds} of farm?.furniture??[]){
  if(kind==='cabin')result.push({cell,x:plot.x+(cell%plot.cols+cols/2)*cellSize,z:plot.z+(Math.floor(cell/plot.cols)+rows/2)*cellSize})
  if(kind==='coop')result.push({...coopCenter(plot,{cell}),count:count??0,mask:mask??0,eggs:eggs??0})
  if(kind==='aviary')result.push({kind,cell,rot:rot??0,x:plot.x+(cell%plot.cols+.5)*cellSize,
   z:plot.z+(Math.floor(cell/plot.cols)+.5)*cellSize,
   birds:publicBirds(birds)})
 }
 return result
}

const {halfX:X,halfZ:Z,door,wall,top,rise,doorHeight,windowWidth,sill,head,frontWindow,postZ,posts}=CABIN
export function inCabin(buildings,x,z){
 return buildings?.some(b=>b.kind==='coop'?inCoop(b,{x,z}):b.kind!=='aviary'&&Math.abs(x-b.x)<X&&Math.abs(z-b.z)<Z)??false
}

function blocked(x,z,r){
 const u=Math.abs(x),t=wall/2+r
 if(u>X+t||z< -Z-t||z>postZ+.08+r)return false
 if(u>=X-t&&z<=Z+t||z<=-Z+t||Math.abs(z-Z)<=t&&u>=door/2-r)return true
 return Math.abs(z-postZ)<r+.08&&posts.some(a=>Math.abs(x-a)<r+.08)
}

export function cabinPass(p,buildings,x,z,r){
 if(!buildings)return true
 for(const b of buildings){
  if(b.kind==='aviary'){
   if(atAviary(b,x,z,r)&&!atAviary(b,p.x,p.z,r))return false
   continue
  }
  if(b.kind==='coop'){
   if(!coopPass(p,b,x,z,r))return false
   continue
  }
  if(!blocked(x-b.x,z-b.z,r))continue
  // Si alguien mueve la casa mientras otro jugador está sobre la nueva
  // línea de pared, puede salir de ella sin quedar atrapado.
  if(!blocked(p.x-b.x,p.z-b.z,r))return false
 }
 return true
}

// La puerta y los huecos de las ventanas dejan pasar la línea de visión.
// Las dos aguas del tejado y los hastiales cubren el resto del interior.
export function cabinRay(cabins,x,y,z,dx,dy,dz,limit){
 if(!cabins)return limit
 const slope=rise/X
 for(const list of Object.values(cabins))for(const b of list){
  if(b.kind==='aviary'){
   limit=aviaryRay(b,x,y,z,dx,dy,dz,limit)
   continue
  }
  if(b.kind==='coop'){
   limit=coopRay(b,x,y,z,dx,dy,dz,limit)
   continue
  }
  const u=x-b.x,v=z-b.z
  if(Math.abs(u)>X+limit||Math.abs(v)>Z+limit||Math.abs(u*dz-v*dx)>7)continue
  for(const s of [-1,1]){
   if(dx){
    const t=(s*X-u)/dx,w=Math.abs(v+t*dz),h=y+t*dy
    if(t>0&&t<limit&&w<=Z&&h>=0&&h<=top&&!windowGap(w,h,Z*.52))limit=t
   }
   if(dz){
    const t=(s*Z-v)/dz,w=Math.abs(u+t*dx),h=y+t*dy
    if(t>0&&t<limit&&w<=X&&h>=0&&h<=top+rise-w*slope&&
     !(s>0&&w<door/2&&h<doorHeight)&&!windowGap(w,h,s>0?frontWindow:X*.52))limit=t
   }
   const denom=dy+s*slope*dx
   if(!denom)continue
   const t=(top+rise-y-s*slope*u)/denom,w=s*(u+t*dx)
   if(t>0&&t<limit&&w>=0&&w<=X&&Math.abs(v+t*dz)<=Z)limit=t
  }
 }
 return limit
}

function windowGap(w,h,center){
 return h>sill+.06&&h<head-.06&&Math.abs(w-center)<windowWidth/2-.06
}
