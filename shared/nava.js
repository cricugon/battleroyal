import {barnHeight,barnBlocked,barnPoint,barnRay,barnYard,pigBarn} from './pigBarn.js'

// Coordenadas en metros. El camino del Cementerio entra por el oeste.
// Cada parcela queda a mano izquierda, con una rodada hasta su entrada.
export const navaEntry={x:9000,z:-4000,y:0,yaw:-Math.PI/2}
export const navaLimit=2
export const canFarmNava=(p,key)=>p.navaRented?.includes(key)||p.navaOwned?.includes(key)&&!p.navaLeased?.includes(key)

// Frente y fondo de las parcelas de secano. Una hectárea vale 1.000 monedas.
const sizes=[
 [80,125],[100,143],[95,180],[110,150],[85,140],
 [100,185],[90,155],[125,160],[85,120],[110,144],
 [80,162],[100,172],[110,165],[95,130],[90,192],
 [105,136],[120,158],[90,140],[100,153],[110,176]
]
const length=150+sizes.reduce((sum,[w])=>sum+w+6,0)
const endX=navaEntry.x+length
// Rasante con algo de ondulación. El primer tramo y la era de prácticas
// son llanos para que las ruedas de la minimoto y los aperos apoyen bien.
export function navaHeight(x,z){
 const t=x-navaEntry.x-110
 if(t<=0)return 0
 const v=z-navaEntry.z,a=Math.min(1,t/135)
 return barnHeight(x,z,a*a*(3-2*a)*(3.1*Math.sin(t/139)+1.2*Math.sin((t-v)/84)-1.9*Math.sin((v+t*.31)/120)))
}

// Enlace cúbico entre hitos del camino, [este, sur, pendiente]. El
// último tramo vira hacia el sureste en dirección a la Vega.
const knots=[[110,0,0],[360,-117,-.22],[550,-128,.03],[990,-98,.06],
 [1250,-36,.6],[1580,253,.61],[1820,382,.49],[length,584,.65]]
export function navaRoadZ(x){
 const t=x-navaEntry.x
 if(t<=110)return navaEntry.z
 for(let i=1;i<knots.length;i++){
  const [b,v,q]=knots[i]
  if(t>b)continue
  const [a,u,p]=knots[i-1],s=(t-a)/(b-a)
  return navaEntry.z+u+(v-u)*s*s*(3-2*s)+(b-a)*s*(1-s)*((1-s)*p-s*q)
 }
 return navaEntry.z+584+.65*(t-length)
}
export const navaEnd={x:endX,z:navaRoadZ(endX),y:navaHeight(endX,navaRoadZ(endX)),yaw:-Math.PI/2-Math.atan(.65)}
export const navaRoad=[]
for(let x=navaEntry.x;x<endX;x+=4)navaRoad.push([x,navaRoadZ(x)])
navaRoad.push([endX,navaEnd.z])

function parcel(id,x,south,width,depth){
 const z=south-depth,east=x+width,mid=x+width/2
 const gate={x:mid,z:south+2,y:navaHeight(mid,south+2),yaw:0}
 return {id,x,z,width,depth,area:width*depth,price:width*depth/10,gate,
  pts:[[x,z],[east,z],[east,south],[x,south]],center:[mid,z+depth/2]}
}
export const navaDemo=parcel('Jules',9020,-4007,70,63)
export const navaPlots=[]
let west=navaEntry.x+110
for(const [width,depth] of sizes){
 let front=Infinity
 for(let x=west;x<=west+width;x++)front=Math.min(front,navaRoadZ(x))
 navaPlots.push(parcel('N'+String(navaPlots.length+1).padStart(2,'0'),west,Math.floor(front)-9,width,depth))
 west+=width+6
}
export function navaPlotAt(x,z){
 if(x<navaPlots[0].x||x>=west)return
 return navaPlots.find(t=>x>=t.x&&x<t.x+t.width&&z>=t.z&&z<t.z+t.depth)
}

// La rodada puede medir decenas de metros. Su extremo junto al camino
// sigue la misma curva y el mismo ancho que el firme dibujado en nava.js.
export function navaWorkExit(plot){
 const x=plot.gate.x
 const width=Math.hypot(1,navaRoadZ(x+.5)-navaRoadZ(x-.5))
 const z=navaRoadZ(x)-3.6*width
 return {x,z,y:navaHeight(x,z),yaw:0}
}
const workExits=navaPlots.map(navaWorkExit)
// Desde la salida se puede encadenar otra labor. La protección continúa
// limitada a la tierra de la parcela, que se consulta con navaPlotAt.
export function workPlotAt(x,z){
 return navaPlotAt(x,z)??navaPlots.find((t,i)=>(t.gate.x-x)**2+(workExits[i].z-z)**2<=25)
}

// Mantener la banda de juego ligada al camino evita las zonas vacías
// que quedarían en las esquinas de un mapa rectangular.
export function inNava(x,z,margin=0){
 if(!(x>=navaEntry.x-19+margin&&x<=endX+19-margin))return false
 const offset=z-navaRoadZ(x)
 return offset>=-340+margin*1.5&&offset<=98-margin*1.5
}

// Los postes de los carteles quedan fuera de la rodada. Las encinas
// nacen en las lindes y en el monte, dejando despejada la tierra de labor.
export const navaSigns=[{x:9009,z:-3995,heading:-2.3,text:'La Nava',guide:'nava'},
 {...barnPoint(-6,-39),heading:pigBarn.yaw-1.32,text:'Granja de Josua'},
 {x:endX-12,z:navaRoadZ(endX-12)+6,heading:1.88,text:'La Vega →',guide:'nava'}]
for(const plot of [navaDemo,...navaPlots]){
 const x=plot.gate.x-4.4
 navaSigns.push({x,z:navaRoadZ(x)-6.3,heading:-.74,plot})
}
export const navaTrees=[]
function oak(x,z,r){
 if(barnYard(x,z))return
 navaTrees.push({x,z,r,y:navaHeight(x,z)})
}
oak(9016,-4016,3.8)
oak(9034,-3985,3.3)
oak(9096,-4048,3.7)
for(const [i,t] of navaPlots.entries()){
 if(i%3!==1)oak(t.x-3,t.z+t.depth*.31,2.7+.6*Math.sin(i))
 const x=t.gate.x
 oak(x+19,navaRoadZ(x+19)+18+(i*19)%58,3.6+.7*Math.sin(16*i))
 if(i%4===0)oak(x+14,navaRoadZ(x+19)+23+(i*19)%58,2.7)
 oak(x-18,t.z-13-(i*7)%27,2.8+.7*Math.cos(i))
}
const obstacles=[...navaTrees.map(t=>({...t,r:.092*t.r,h:3})),
 ...navaSigns.map(t=>({x:t.x,z:t.z,y:navaHeight(t.x,t.z),r:.11,h:2.1}))]
// El barrido de un coche realiza varias consultas por eje en cada paso.
const rows=new Map()
for(const a of obstacles){
 for(let row=Math.floor((a.x-4)/32);row<=Math.floor((a.x+4)/32);row++){
  if(!rows.has(row))rows.set(row,[])
  rows.get(row).push(a)
 }
}
export function navaBlocked(x,z,r){
 if(barnBlocked(x,z,r))return true
 const near=r>3?obstacles:rows.get(Math.floor(x/32))
 return !!near?.some(t=>(t.x-x)**2+(t.z-z)**2<(t.r+r)**2)
}
export function navaRay(x,y,z,dx,dy,dz,max){
 max=barnRay(x,y,z,dx,dy,dz,max)
 const l=dx*dx+dz*dz
 if(l>1e-10)for(const a of obstacles){
  const u=x-a.x,v=z-a.z,k=u*dx+v*dz
  const d=k*k-l*(u*u+v*v-a.r*a.r)
  if(d<0)continue
  const t=(-k-Math.sqrt(d))/l
  if(t>0&&t<max&&y+t*dy>=a.y&&y+t*dy<=a.y+a.h)max=t
 }
 // Una loma corta el disparo incluso si vuelve a salir del suelo antes
 // de alcanzar al jugador. Acotar la primera intersección.
 const below=t=>y+t*dy<navaHeight(x+t*dx,z+t*dz)
 for(let a=0;a<max;a+=1){
  let b=Math.min(max,a+1)
  if(!below(b))continue
  for(let i=0;i<8;i++){
   const m=(a+b)*.5
   if(below(m))b=m
   else a=m
  }
  return b
 }
 return max
}
