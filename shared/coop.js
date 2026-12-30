import {cellSize} from './vega.js'
import {footprintSize,furnitureLocal,turnVector} from './furniture.js'

// Origen en el centro de las seis casillas. La valla frontal deja un paso
// de 1,10 m junto a la linde aunque la última fila llegue hasta el borde.
export const COOP={
 halfX:2.13,back:-3.29,front:-.45,gate:2.65,door:1.8,wall:.14,
 doorHeight:2.18,top:2.39,rise:.95,roofX:2.43,roofBack:-3.62,roofFront:-.08
}
export const coopTasks=[{x:-1.15,z:1.55},{x:1.15,z:1.55},{x:0,z:-2.05}]
export function coopTask(b,index){
 const point=coopTasks[index]
 if(!point)return
 const {x,z}=turnVector(point.x,point.z,b.rot)
 return {x:b.x+x,y:0,z:b.z+z}
}
export function coopCenter(plot,{cell,rot}){
 const {cols,rows}=footprintSize('coop',rot)
 return {kind:'coop',cell,...(rot&&{rot}),x:plot.x+(cell%plot.cols+cols/2)*cellSize,
  z:plot.z+(Math.floor(cell/plot.cols)+rows/2)*cellSize}
}

const {halfX:X,back,front,gate,door,wall,doorHeight,top,rise,roofX,roofBack,roofFront}=COOP
export function inCoop(b,p){
 const {x,z}=furnitureLocal(b,p.x,p.z)
 return Math.abs(x)<X&&z>back&&z<gate
}
function blocked(x,z,r){
 const side=Math.abs(x),t=wall/2+r
 if(side>X+t||z<back-t||z>gate+t)return false
 return side>X-t||z<back+t||side>door/2-r&&(Math.abs(z-front)<t||z>gate-t)||
  side>1.61-r&&Math.abs(z-1.55)<.61+r||z<back+.61+r
}
// Quien ya ocupaba una pared o un ponedero al moverlo puede salir.
export function coopPass(p,b,x,z,r=.36){
 const to=furnitureLocal(b,x,z)
 if(!blocked(to.x,to.z,r))return true
 const from=furnitureLocal(b,p.x,p.z)
 return blocked(from.x,from.z,r)
}

const slope=rise/X
export function coopRoofY(x,z){
 if(Math.abs(x)<=roofX&&z>=roofBack&&z<=roofFront)return top+rise+.09-Math.abs(x)*slope
}

// La malla del patio no da cobertura, pero sí la caseta. El vano permite
// ver las aves y el patio a través de la puerta, igual que en el modelo.
export function coopRay(b,x,y,z,vx,dy,vz,limit){
 const {x:u,z:v}=furnitureLocal(b,x,z)
 const {x:dx,z:dz}=turnVector(vx,vz,-(b.rot??0))
 if(Math.abs(u)>roofX+limit||Math.abs(v)>4+limit||Math.abs(u*dz-v*dx)>4.4)return limit
 for(const s of [-1,1]){
  if(dx){
   const t=(s*X-u)/dx,w=v+t*dz,h=y+t*dy
   if(t>0&&t<limit&&w>=back&&w<=front&&h>=0&&h<=top)limit=t
  }
  if(dz){
   const t=((s>0?front:back)-v)/dz,w=Math.abs(u+t*dx),h=y+t*dy
   if(t>0&&t<limit&&w<=X&&h>=0&&h<=top+rise-w*slope&&
    !(s>0&&w<door/2&&h<doorHeight))limit=t
  }
  const denom=dy+s*slope*dx
  if(!denom)continue
  const t=(top+rise+.09-y-s*slope*u)/denom,w=s*(u+t*dx),a=v+t*dz
  if(t>0&&t<limit&&w>=0&&w<=roofX&&a>=roofBack&&a<=roofFront)limit=t
 }
 return limit
}
