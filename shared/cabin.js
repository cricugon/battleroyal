import {furniture,furnitureLocal,turnVector} from './furniture.js'
import {coopCenter,coopPass,coopRay,inCoop} from './coop.js'
import {publicBirds,atAviary,aviaryRay} from './aviary.js'
import {floorSlots,roomSizes,wallSlots,publicRoom} from './taxidermy.js'

// Coordenadas locales en metros respecto al centro de la huella de 5 × 5.
// La puerta está en el centro de la fachada frontal (+Z local).
export const CABIN={
 halfX:4.75,halfZ:4.35,door:2.2,wall:.2,top:3.22,rise:2.46,doorHeight:2.53,
 windowWidth:1.62,sill:.92,head:2.3,frontWindow:3.38,postZ:5.05,posts:[-4.59,-2.36,2.36,4.59]
}
export const cabinSurfaces={table:roomSizes.table.height,shelf:.865,showcase:.451}

// Los visitantes ven el plumaje de las aves y la decoración de la cabaña.
// Los identificadores y la tasación de cada ejemplar son privados.
export function cabinLocations(plot,farm,cellSize){
 const {cols,rows}=furniture.cabin
 const result=[]
 for(const {cell,kind,count,mask,eggs,rot,birds,room} of farm?.furniture??[]){
  if(kind==='cabin')result.push({cell,...(rot&&{rot}),x:plot.x+(cell%plot.cols+cols/2)*cellSize,z:plot.z+(Math.floor(cell/plot.cols)+rows/2)*cellSize,
   ...(room&&{room:publicRoom(room)})})
  if(kind==='coop')result.push({...coopCenter(plot,{cell,rot}),count:count??0,mask:mask??0,eggs:eggs??0})
  if(kind==='aviary')result.push({kind,cell,rot:rot??0,x:plot.x+(cell%plot.cols+.5)*cellSize,
   z:plot.z+(Math.floor(cell/plot.cols)+.5)*cellSize,
   birds:publicBirds(birds)})
 }
 return result
}

const {halfX:X,halfZ:Z,door,wall,top,rise,doorHeight,windowWidth,sill,head,frontWindow,postZ,posts}=CABIN
export function inCabin(buildings,x,z){
 return buildings?.some(b=>b.kind==='coop'?inCoop(b,{x,z}):insideCabin(b,x,z))??false
}
export function insideCabin(b,x,z,inset=0){
 if(b.kind)return false
 const pos=furnitureLocal(b,x,z)
 return Math.abs(pos.x)<X-inset&&Math.abs(pos.z)<Z-inset
}

function blocked(x,z,r){
 const u=Math.abs(x),t=wall/2+r
 if(u>X+t||z< -Z-t||z>postZ+.08+r)return false
 if(u>=X-t&&z<=Z+t||z<=-Z+t||Math.abs(z-Z)<=t&&u>=door/2-r)return true
 return Math.abs(z-postZ)<r+.08&&posts.some(a=>Math.abs(x-a)<r+.08)
}

// Los seis puestos de suelo miran al pasillo central. Comprobar cada
// mueble por separado permite salir si alguien lo coloca encima de otro
// jugador sin dejar que este cruce otros muebles ni ninguna pared.
function roomPass(room,x,z,fromX,fromZ,r){
 for(const [i,item] of room.floor.entries()){
  if(!item)continue
  const {width,depth}=roomSizes[item.kind],slot=floorSlots[i]
  const hx=depth/2+r,hz=width/2+r
  if(Math.abs(x-slot.x)<hx&&Math.abs(z-slot.z)<hz&&
   (Math.abs(fromX-slot.x)>=hx||Math.abs(fromZ-slot.z)>=hz))return false
 }
 for(const [i,t] of room.walls.entries()){
  if(!t)continue
  const slot=wallSlots[i],side=Math.abs(slot.yaw)===Math.PI/2
  const depth=t.species==='lynx'?.37:.69
  const hx=(side?depth:.25)+r,hz=(side?.25:depth)+r
  if(Math.abs(x-slot.x)<hx&&Math.abs(z-slot.z)<hz&&
   (Math.abs(fromX-slot.x)>=hx||Math.abs(fromZ-slot.z)>=hz))return false
 }
 return true
}

// Solo se interceptan los tableros y los respaldos macizos. Se puede
// ver entre estantes, por debajo de una mesa y a través de los cristales.
function roomRay(room,x,y,z,dx,dy,dz,limit){
 const ground=.072
 for(const [i,item] of room.floor.entries()){
  if(!item)continue
  const {kind}=item,slot=floorSlots[i]
  const {width,depth,height}=roomSizes[kind]
  const u=x-slot.x,v=z-slot.z,h=y-ground
  if(Math.abs(u)>limit+depth/2||Math.abs(v)>limit+width/2)continue
  if(dy){
   for(const level of [height,cabinSurfaces[kind]]){
    const t=(level-h)/dy
    if(t>0&&t<limit&&Math.abs(u+t*dx)<=depth/2&&Math.abs(v+t*dz)<=width/2)limit=t
   }
  }
  if(!dx||kind==='table')continue
  const side=Math.sign(slot.x)
  for(const s of [-1,1]){
   const t=(s*side*(depth/2-.032)-u)/dx
   if(t<=0||t>=limit||Math.abs(v+t*dz)>width/2)continue
   const y=h+t*dy
   if(y>=.12&&y<=(kind==='shelf'?.305:cabinSurfaces[kind])||
    kind==='shelf'&&s>0&&y>=cabinSurfaces.shelf&&y<=height)limit=t
  }
 }
 return limit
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
  const {x:u,z:v}=furnitureLocal(b,x,z),from=furnitureLocal(b,p.x,p.z)
  if(b.room&&Math.abs(u)<X&&Math.abs(v)<Z&&!roomPass(b.room,u,v,from.x,from.z,r))return false
  if(!blocked(u,v,r))continue
  // Si alguien mueve la casa mientras otro jugador está sobre la nueva
  // línea de pared, puede salir de ella sin quedar atrapado.
  if(!blocked(from.x,from.z,r))return false
 }
 return true
}

// La puerta y los huecos de las ventanas dejan pasar la línea de visión.
// Las dos aguas del tejado y los hastiales cubren el resto del interior.
export function cabinRay(cabins,x,y,z,vx,dy,vz,limit){
 if(!cabins)return limit
 const slope=rise/X
 for(const list of Object.values(cabins))for(const b of list){
  if(b.kind==='aviary'){
   limit=aviaryRay(b,x,y,z,vx,dy,vz,limit)
   continue
  }
  if(b.kind==='coop'){
   limit=coopRay(b,x,y,z,vx,dy,vz,limit)
   continue
  }
  const {x:u,z:v}=furnitureLocal(b,x,z)
  const {x:dx,z:dz}=turnVector(vx,vz,-(b.rot??0))
  if(Math.abs(u)>X+limit||Math.abs(v)>Z+limit||Math.abs(u*dz-v*dx)>7)continue
  if(b.room)limit=roomRay(b.room,u,y,v,dx,dy,dz,limit)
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
