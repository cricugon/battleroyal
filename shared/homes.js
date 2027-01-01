import {boleaPlots} from './boleaPlots.js'
import {furniture} from './furniture.js'

// La referencia es la puerta, incluso al ganar metros al fondo y a los lados.
// La numeración de siete columnas evita mover los muebles en las ampliaciones.
export const TILE=1.65
const steps=[
 ['Casa de piedra',  'Salón y dormitorio con cubierta de madera',4,400,500,10000],
 ['Casa de labor',   'Más fondo y una segunda estancia',5,480,620,12000],
 ['Porche de madera','Entrada cubierta y vigas vistas',5,550,740,14000],
 ['Bodega',          'Sótano y una crujía más al fondo',6,630,880,16000],
 ['Dos alas',        'Se ensanchan la casa y el sótano',6,720,1020,18000],
 ['Primera planta',  'Un nuevo piso para amueblar',6,820,1200,20000],
 ['El mirador',      'Balcón a la calle y más habitaciones',7,940,1400,22000],
 ['La cochera',      'Garaje con entrada desde la calle',7,1080,1630,25000],
 ['Gran galería',    'Balcón ampliado y más fondo en cada planta',8,1240,1900,29000],
 ['La casona',       'Segunda planta y remate de la cubierta',8,1450,2250,34000]
]
export const homePlans=steps.map(([name,detail,rows,wood,stone,price],i)=>{
 const level=i+1,cols=level>=5?7:5
 const floors=[...(level>=4?[-1]:[]),0,...(level>=6?[1]:[]),...(level>=10?[2]:[])]
 const rooms=(rows>=7?4:rows>=5?3:2)*floors.length
 return {level,name,detail,cols,rows,wood,stone,price,rooms,width:cols*TILE,depth:rows*TILE,
  floors,garage:level>=8,balcony:level>=7}
})
export const homePlan=level=>homePlans[level-1]
export const homeKinds=Object.keys(furniture).filter(key=>furniture[key].indoor)
export function homeCell(cell){
 const col=cell%7-3,row=Math.floor(cell/7)
 return {x:col*TILE,z:-(row+.5)*TILE,col,row}
}
export const garageCell=(level,floor,col,row)=>level>=8&&floor===0&&col>0&&row<3
export function cellError(level,floor,cell){
 const spec=homePlan(level)
 if(!spec?.floors.includes(floor)||!Number.isInteger(cell))return 'Elige una casilla de tu casa.'
 const {col,row}=homeCell(cell)
 if(row<0||row>=spec.rows||Math.abs(col)>spec.cols/2)return 'La casilla queda fuera de esta planta.'
 if(col===0)return 'Deja libre el pasillo central.'
 if(garageCell(level,floor,col,row))return 'Deja libre el garaje.'
 return null
}
export function homeFrame(plot){
 const {dx,dz}=plot.sign
 return {x:plot.entry[0]+4*dz,z:plot.entry[1]-4*dx,yaw:Math.atan2(-dz,dx)}
}
export function localPoint(plot,x,z){
 const origin=frames[plot.id],dx=x-origin.x,dz=z-origin.z
 return {x:dx*plot.sign.dx+dz*plot.sign.dz,z:dz*plot.sign.dx-dx*plot.sign.dz}
}
export function worldPoint(plot,x,z){
 const f=frames[plot.id]
 return {x:f.x+x*plot.sign.dx-z*plot.sign.dz,z:f.z+x*plot.sign.dz+z*plot.sign.dx,yaw:f.yaw}
}
const frames=Object.fromEntries(boleaPlots.map(p=>[p.id,homeFrame(p)]))
export const lotById=id=>boleaPlots.find(t=>t.id===id)
export function onLot(p,plot){
 if(!plot||!p)return false
 const {x,z}=localPoint(plot,p.x,p.z)
 return Math.abs(x)<plot.width/2&&z<=4&&z>4-plot.depth
}
export function insideHome(p,plot,level){
 const plan=homePlan(level)
 if(!plan||!plot)return false
 const {x,z}=localPoint(plot,p.x,p.z)
 return Math.abs(x)<plan.width/2&&z<=0&&z>=-plan.depth
}
export function homeWalls(level,floor){
 const {width,rows,depth,garage}=homePlan(level),end=width/2,a=TILE/2
 const walls=[]
 // Las habitaciones del fondo comunican por el eje que va de la puerta al fondo.
 for(const side of [-1,1]){
  const bay=side===1&&garage&&floor===0
  if(rows>=5||side<0)walls.push([side*a,-TILE*3,side*end,-TILE*3])
  if(rows>=7)walls.push([side*a,-TILE*5,side*end,-TILE*5])
  if(bay)walls.push([a,0,a,-TILE*2])
 }
 if(rows>=5)walls.push([a,-depth,a,-depth+TILE*.6])
 return walls
}
export function barriers(level,floor){
 const spec=homePlan(level),a=spec.width/2,d=-spec.depth,garage=floor===0&&spec.garage
 return [[-a,0,-.9,0],...(!garage?[[.9,0,a,0]]:[]),[-a,d,a,d],[-a,0,-a,d],[a,0,a,d],...homeWalls(level,floor)]
}
const walls=homePlans.map(({level})=>[barriers(level,0),barriers(level,1)])
export function nearEstate(x,z){return x>-182&&x<28&&z>-739&&z< -606}
export function buildingAt(homes,x,z,margin=0){
 if(!homes||!nearEstate(x,z))return
 for(const plot of boleaPlots){
  const home=homes[plot.id]
  if(!home||Math.abs(x-plot.entry[0])>14)continue
  const at=localPoint(plot,x,z),plan=homePlan(home.level)
  if(Math.abs(at.x)<plan.width/2+margin&&at.z<margin&&at.z> -plan.depth-margin)return {plot,home,...at}
 }
}
export const mayEnterHome=(p,id)=>p?.homePlot===id||p?.homePlots?.includes(id)||p?.homeVisit===id
export const homeAt=p=>p?.homes&&buildingAt(p.homes,p.x,p.z)
export function doorAt(p){
 if(!p?.homes||!nearEstate(p.x,p.z))return
 for(const plot of boleaPlots){
  if(!p.homes[plot.id]||Math.abs(p.x-plot.entry[0])>6)continue
  const {x,z}=localPoint(plot,p.x,p.z)
  if(z>=0&&z<=2.25&&Math.abs(x)<=1.4)return plot
 }
}
function nearWall(x,z,[x1,z1,x2,z2],r){
 const u=Math.max(Math.min(x1,x2)-x,0,x-Math.max(x1,x2))
 const v=Math.max(Math.min(z1,z2)-z,0,z-Math.max(z1,z2))
 return u*u+v*v<r*r
}
export function houseBlocked(homes,x,z,r,floor=0,from){
 const hit=buildingAt(homes,x,z,r+.16)
 if(!hit)return false
 const {home,plot}=hit,prev=from&&localPoint(plot,from.x,from.z)
 // Puerta y cochera comparten el permiso. Sin actor se comprueba solo la geometría.
 // Al salir a pie se pierde el permiso justo en el umbral. Desde ahí
 // permite seguir alejándose de la puerta, aunque todavía la roce.
 if(from&&!mayEnterHome(from,plot.id)&&hit.z<r+.08&&
    (hit.z<0||hit.z<=prev.z))return true
 for(const wall of walls[home.level-1][floor?1:0]){
  if(nearWall(hit.x,hit.z,wall,r+.105)&&(!prev||!nearWall(prev.x,prev.z,wall,r+.105)))return true
 }
 for(const item of home.items){
  if(item.floor!==floor)continue
  const pos=homeCell(item.cell),w=item.rot%2?.46:.73,d=item.rot%2?.73:.46
  if(Math.abs(hit.x-pos.x)<w+r&&Math.abs(hit.z-pos.z)<d+r&&
   (!prev||Math.abs(prev.x-pos.x)>=w+r||Math.abs(prev.z-pos.z)>=d+r))return true
 }
 return false
}
