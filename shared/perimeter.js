import {approachN322,roadX} from './bonanza.js'
import {offsetLane} from './cementerio.js'
import {southBounds,riverBounds,quarryBounds} from './povedilla.js'

// El duelo conserva el polígono convexo original del pueblo.
export const DUEL_BOUNDS = [
  [109,-1242], [-214,-1194], [-235,-1181], [-274,-1124],
  [-321,-1001], [-337,-922], [-323,-811], [-264,-714],
  [-248,-702], [88,-546], [249,-617],
  [264,-630], [322,-719], [327,-739], [322,-802],
  [174,-1213], [154,-1233]
]
const planes = DUEL_BOUNDS.map(([x,z],i)=>{
  const [u,v] = DUEL_BOUNDS[(i+1)%DUEL_BOUNDS.length]
  const len = Math.hypot(u-x,v-z)
  return [x,z,(v-z)/len,(x-u)/len]
})

// Distancia que se ha rebasado el borde del casco urbano. Es cero dentro
// del pueblo. La misma referencia sirve en la nacional y en los caminos.
export function outsideTown(x,z){
 let distance=0
 for(const [a,b,nx,nz] of planes)distance=Math.max(distance,(a-x)*nx+(b-z)*nz)
 return distance
}

// El recorrido de la sala pública forma un anillo. Su borde interior
// mantiene fuera de juego los bancales entre la N-322 y el cementerio.
const bends=approachN322.filter(([,z])=>z< -1242&&z> -2250)
const side=offset=>bends.map(([x,z])=>[x+offset,z])
const east=side(14)
const border=z=>[roadX(z)+14,z]
const inner=offsetLane(-10.5)
// Rodear la pequeña explanada arbolada hasta la tapia, sin abrir el bancal.
inner.splice(5,2,[205,-1422],[216,-1449.6],[238.2,-1451])
// Ensanchar solo el prado junto al camino, al pasar la tapia del cementerio.
// La aproximación a pie y el rebaño quedan en la misma zona en ambos modos.
inner.splice(10,2,[279,-1541],[277,-1563],[293,-1574],[313,-1570])
const fields=[
 [174,-1213],[154,-1233],[112,-1241.4],...east.filter(([,z])=>z> -1844),
 border(-1844),...inner.slice(2,-1).reverse()
]
export const BOUNDS=[
 [82,-1242+27*48/323],...DUEL_BOUNDS.slice(1,-2),[191,-1213+17*411/148],
 ...offsetLane(10.5).slice(1,-1),border(-1866),
 ...east.filter(([,z])=>z< -1866),border(-2250),[-13,-2271],[23,-2281],[48,-2306],
 [67,-2355],[75,-2394],[95,-2435],[83,-2462],[43,-2466],[36,-2486],
 [-51,-2486],[-60,-2436],[-65,-2415],[-63,-2320],[roadX(-2250)-14,-2250],
 ...side(-14).reverse()
]
// No modificar BOUNDS al iniciar el encargo. Todos los jugadores de la
// sala comparten esta geometría, pero solo el participante cruza la salida.
export const HARINA_BOUNDS=[...BOUNDS.slice(0,6),...southBounds,...BOUNDS.slice(7)]
export const RIVER_BOUNDS=[...BOUNDS.slice(0,6),...riverBounds,...BOUNDS.slice(7)]
export const QUARRY_BOUNDS=[...BOUNDS.slice(0,6),...quarryBounds,...BOUNDS.slice(7)]
export function boundsFor(duel,harinaRoute=false){return duel?DUEL_BOUNDS:harinaRoute==='quarry'?QUARRY_BOUNDS:harinaRoute==='river'?RIVER_BOUNDS:harinaRoute?HARINA_BOUNDS:BOUNDS}
export const rings=bounds=>bounds===BOUNDS||bounds===HARINA_BOUNDS||bounds===RIVER_BOUNDS||bounds===QUARRY_BOUNDS?[bounds,fields]:[bounds]

function indexBounds(bounds){
 const edges=rings(bounds).flatMap(ring=>ring.map(([x,z],i)=>{
  const [u,v]=ring[(i+1)%ring.length],dx=u-x,dz=v-z
  return {x,z,dx,dz,low:Math.min(z,v),high:Math.max(z,v),inv:1/(dx*dx+dz*dz)}
 }))
 // Cada consulta del movimiento y de los tiros suele recorrer 2-4 segmentos.
 const rows=new Map()
 for(const e of edges)for(let k=Math.floor(e.low/32);k<=Math.floor(e.high/32);k++){
  if(!rows.has(k))rows.set(k,[])
  rows.get(k).push(e)
 }
 return {rows,edges}
}
const flourIndex=indexBounds(HARINA_BOUNDS),riverIndex=indexBounds(RIVER_BOUNDS),quarryIndex=indexBounds(QUARRY_BOUNDS)
export function inBounds(x,z,margin=0,duel=false,harinaRoute=false){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(margin))return false
 // El caso más habitual no necesita comprobar la prolongación ni sus entrantes.
 if(duel||z>=-1165+margin&&(!harinaRoute||x> -302+margin&&z< -550-margin)){
  for(const [a,b,nx,nz] of planes)if((x-a)*nx+(z-b)*nz<margin-1e-8)return false
  return true
 }
 if(z< -2486+margin||z>2013-margin||x< -1592||x>425)return false
 // El polígono es cóncavo. Contar cruces en la horizontal y comprobar la
 // distancia real al segmento, incluidos sus extremos en curvas y accesos.
 let inside=false
 const clearance=Math.max(0,margin-1e-8)
 const {rows,edges}=harinaRoute==='quarry'?quarryIndex:harinaRoute==='river'?riverIndex:flourIndex
 const candidates=Math.floor((z-margin)/32)===Math.floor((z+margin)/32)?rows.get(Math.floor(z/32)):edges
 if(!candidates)return false
 for(const {x:a,z:b,dx,dz,low,high,inv} of candidates){
  if(z<low-margin||z>high+margin)continue
  if(z>=low&&z<high&&x<a+(z-b)*dx/dz)inside=!inside
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)*inv))
  const d2=(x-a-t*dx)**2+(z-b-t*dz)**2
  if(d2<clearance*clearance)return false
  if(d2<1e-16)return true
 }
 return inside
}

export function inSoloBounds(x,z,margin=0,harinaRoute=false){
 return x>=-632+margin&&x<=645-margin&&z>=-1640+margin&&z<=-288-margin||
  (z< -1600||harinaRoute&&z>=-310)&&inBounds(x,z,margin,false,harinaRoute)
}
