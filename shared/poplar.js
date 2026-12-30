import {groves,vegaHeight,inVega} from './vega.js'
import planting from '../geo/vegaSenda.json' with {type:'json'}

// Identificadores estables por chopera, fila y columna desde la orilla.
export const poplars=groves.flatMap(g=>g.trees)
export const REGROW=24*60*60*1000
export const CHOP_MS=1200,HIT_MS=600
export const SAW_MS=2550,SAW_HIT_MS=1900
export const HITS_PER_TREE=10
export const treeLimit=tree=>tree.limit??HITS_PER_TREE

// Las coordenadas, el radio de copa y el tipo proceden del arbolado
// original de la senda. El orden es persistente: añadir al final para
// mantener los recibos de tala aunque cambien las rocas o las hierbas.
export const trailTrees=planting.map(([x,z,r,type,detail],i)=>({
 id:poplars.length+i,x,y:vegaHeight(x,z),z,r,type,detail:!!detail,
 limit:5+Math.max(0,Math.min(5,Math.floor((r-1.3)*6/2.9)))
}))
export const woodTrees=poplars.concat(trailTrees)

// Cada casilla de dos metros apunta solo a troncos a su alcance. El
// índice es inmutable y compartido por los jugadores. Un rebrote no
// necesita modificarlo, ni hay un temporizador por árbol.
const reach=1.7,nearby=new Map()
const cell=x=>Math.floor(x/2)
const key=(i,j)=>i*8192+j
for(const tree of woodTrees){
 for(let i=cell(tree.x-reach);i<=cell(tree.x+reach);i++){
  for(let j=cell(tree.z-reach);j<=cell(tree.z+reach);j++){
   const k=key(i,j)
   if(!nearby.has(k))nearby.set(k,[])
   nearby.get(k).push(tree)
  }
 }
}
export const nearbyTrees=(x,z)=>nearby.get(key(cell(x),cell(z)))
// El reloj de crecimiento empieza con la caída. Un tajo parcial puede
// conservarse indefinidamente, aunque solo quede una unidad de leña.
export function treeHits(state,now){
 const hits=state?.hits??0
 return hits>=(state?.limit??HITS_PER_TREE)&&now-state.at>=REGROW?0:hits
}
export const felled=(state,now)=>treeHits(state,now)>=(state?.limit??HITS_PER_TREE)
const regrowth=['stump','sprout','young','growing']
export function poplarStage(state,now){
 if(!felled(state,now))return 'mature'
 const age=Math.max(0,now-(state.at??now))
 return regrowth[Math.floor(age*regrowth.length/REGROW)]
}

// Las dos copias de la lección ocultan solo esos troncos al alumno.
// Los eventos de otros jugadores siguen actualizando la chopera pública.
export function visiblePoplars(trees,run){
 return run?.practice?Object.assign(Object.create(trees??null),run.practice):trees
}

// El frente de la cámara es -Z. Cerca de la corteza el tronco ocupa
// más pantalla y conviene permitir un pequeño margen extra al apuntar.
export function nearPoplar(p,trees,now,onlyPoplars=false){
 if(p.vehicle||p.team||p.dead||p.bot||!inVega(p.x,p.z)||!Number.isFinite(p.y)||!Number.isFinite(p.yaw))return
 const rows=nearbyTrees(p.x,p.z)
 if(!rows)return
 const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw)
 let best,score=Infinity
 for(const tree of rows){
  if(onlyPoplars&&tree.limit!=null||Math.abs(p.y-tree.y)>.6)continue
  const dx=tree.x-p.x,dz=tree.z-p.z,d2=dx*dx+dz*dz
  if(d2>reach*reach||d2<.2**2)continue
  const d=Math.sqrt(d2),aim=(dx*fx+dz*fz)/d
  if(aim<(d<1?.69:.81)||felled(trees?.[tree.id],now))continue
  const cost=d+2*(1-aim)
  if(cost<score){score=cost;best=tree}
 }
 return best
}
