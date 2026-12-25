import {meshHeight} from '../world.js'
import {beamProfile,highwayPoint} from './guardrail.js'
import {approachN322,extraShoulder,layBy,roadX} from './bonanza.js'
import {junction} from './cementerio.js'

// El camino cruza el arcén en diagonal, algo después del cruce de los ejes.
const halfWidth=4.9,crossing=Math.round(-junction[1]+halfWidth*.28)
export const opening=[crossing-8,crossing+8]

// Estaciones de los postes. Incluir los quiebros tanto de la carretera
// como del apartadero para no cortar las esquinas con una línea recta.
function stations(start,end,side,join){
 const breaks=approachN322.map(([,z])=>-z)
 if(side>0)breaks.push(...layBy)
 const points=[]
 let m=start
 for(const to of [...breaks.filter(t=>t>start&&t<end).sort((a,b)=>a-b),end]){
  const n=Math.ceil((to-m)/3.8)
  for(let i=0;i<n;i++){
   const at=m+(to-m)*i/n
   points.push([roadX(-at)+side*halfWidth+(side>0?extraShoulder(at):0),-at])
  }
  m=to
 }
 points.push([roadX(-end)+side*halfWidth,-end])
 if(join)points[0]=join
 return points
}

// La barrera de movimiento ocupa todo el tramo. Para disparos se usan
// las mismas cuatro caras que en pantalla y los postes, dejando aire bajo
// el metal incluso donde el terreno de la Venta desciende por debajo de Y=0.
export function bonanzaRails({barrier,face,post}){
 const join=highwayPoint(-300,-4.94)
 for(const [side,start,end,link] of [
  [-1,-approachN322[0][1],2394],
  [1,-join[1],opening[0],join],
  [1,opening[1],2265]
 ]){
  const points=stations(start,end,side,link)
  let prev
  for(const [i,[x,z]] of points.entries()){
   const [a,b]=points[i-1]??points[i],[c,d]=points[i+1]??points[i]
   const scale=-side/Math.hypot(c-a,d-b),dx=(c-a)*scale,dz=(d-b)*scale
   const tip=i===points.length-1||!i&&!link
   const y=meshHeight(x,z),top=y+(tip?.08:.8)
   const profile=beamProfile.map(([h,w])=>[x-dz*w,top+h,z+dx*w])
   if(i){
    barrier(points[i-1],points[i],.091)
    for(let k=1;k<profile.length;k++)
     face([prev[k-1],profile[k-1],profile[k],prev[k]],k%2?0xbcc5c7:0x909a9e)
   }
   if(!tip&&(i||!link))post(x+dz*.053,y,z-dx*.053,dx,dz,i%3===1||i===points.length-2)
   prev=profile
  }
 }
}
