import {roads} from './world.js'
import {PARK} from './shared/harina.js'
import {ROUTE,ALCARAZ} from './shared/povedilla.js'
import {path} from './streetMap.js'

// Seguir la avenida hasta la nacional para no mandar el Cupra por las
// callejas. La misma polilínea sirve para guiar el regreso por Alcaraz.
export const way=[[PARK.x,PARK.z],...roads[43].pts,...roads[29].pts.slice(9),...roads[59].pts.slice(1,7),...ROUTE]

// Medir sobre el trazado para que el contador no atraviese los campos
// en diagonal al acercarse al cruce de la CM-3208.
let total=0
const segments=[]
for(let i=1;i<way.length;i++){
 const [x,z]=way[i-1],dx=way[i][0]-x,dz=way[i][1]-z,len=Math.hypot(dx,dz)
 if(!len)continue
 segments.push({x,z,dx,dz,len,from:total})
 total+=len
}
const stop=segments.find(s=>s.x===ALCARAZ.x&&s.z===ALCARAZ.z).from
export function routeMetres(p,phase){
 let best=Infinity,at=0
 for(const {x,z,dx,dz,len,from} of segments){
  const u=p.x-x,v=p.z-z
  const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(len*len)))
  const d=(u-dx*t)**2+(v-dz*t)**2
  if(d<best){best=d;at=from+t*len}
 }
 const destination=phase==='outbound'?total:phase==='return'?stop:0
 return Math.abs(destination-at)+Math.sqrt(best)
}

export function drawHarinaRoute(g,marker,width){
 if(marker?.route)path(g,way,null,'#09c5ad',width,false)
}
